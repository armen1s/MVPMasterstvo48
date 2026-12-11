"""Точка входа FastAPI-приложения «Мастерство 48»."""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from masterstvo48.api.routers import auth, cabinet, internal, public
from masterstvo48.config import get_settings
from masterstvo48.db.base import Base
from masterstvo48.db.session import get_engine, get_sessionmaker
from masterstvo48.seed import seed_if_empty

# Импорт моделей для регистрации metadata.
from masterstvo48 import models  # noqa: F401


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Инициализация БД и демо-данных при старте.

    Args:
        app: Приложение FastAPI.

    Yields:
        Управление жизненным циклом.
    """
    settings = get_settings()
    Path(settings.storage_local_path).mkdir(parents=True, exist_ok=True)
    Path(settings.sed_export_path).mkdir(parents=True, exist_ok=True)

    async with get_engine().begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with get_sessionmaker()() as db:
        await seed_if_empty(db)

    yield


def create_app() -> FastAPI:
    """Создаёт экземпляр FastAPI-приложения.

    Returns:
        Настроенное приложение.
    """
    settings = get_settings()
    app = FastAPI(
        title="Мастерство 48 API",
        version="0.1.0",
        description="Единая система наград, профконкурсов и отраслевого рейтинга специалистов (МПИН ЛО).",
        lifespan=lifespan,
    )

    origins = settings.cors_origin_list()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins if settings.environment == "prod" else ["*"],
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(public.router)
    app.include_router(cabinet.router)
    app.include_router(internal.router)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        """Проверка состояния сервиса.

        Returns:
            Статус ok.
        """
        return {"status": "ok"}

    # Раздача локального хранилища (для dev/demo).
    storage_dir = Path(settings.storage_local_path)
    storage_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/storage", StaticFiles(directory=str(storage_dir)), name="storage")

    # Раздача собранного фронтенда (если есть сборка).
    candidates = [
        Path(__file__).resolve().parents[3] / "frontend" / "dist",
        Path(__file__).resolve().parents[2] / "frontend" / "dist",
        Path.cwd() / "frontend" / "dist",
        Path("/app/frontend/dist"),
    ]
    frontend_dist = next((p for p in candidates if p.exists()), candidates[0])
    if frontend_dist.exists():
        from fastapi.responses import FileResponse

        assets_dir = frontend_dist / "assets"
        if assets_dir.exists():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

        @app.get("/{full_path:path}")
        async def spa_fallback(full_path: str):  # noqa: ANN202
            """Отдаёт SPA для клиентских маршрутов."""
            if full_path.startswith("api/") or full_path.startswith("storage/"):
                from fastapi import HTTPException
                raise HTTPException(status_code=404, detail="Not found")
            candidate = frontend_dist / full_path
            if full_path and candidate.exists() and candidate.is_file():
                return FileResponse(candidate)
            return FileResponse(frontend_dist / "index.html")

    return app


app = create_app()
