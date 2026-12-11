"""Создание engine и сессий SQLAlchemy."""

from __future__ import annotations

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine

from masterstvo48.config import get_settings

_engine: AsyncEngine | None = None
_session_local: async_sessionmaker[AsyncSession] | None = None


def get_engine() -> AsyncEngine:
    """Возвращает (и при необходимости создаёт) async engine.

    Returns:
        AsyncEngine SQLAlchemy.
    """
    global _engine
    if _engine is None:
        settings = get_settings()
        kwargs: dict = {
            "echo": False,
            "future": True,
        }
        if settings.database_url.startswith("sqlite"):
            kwargs["connect_args"] = {"check_same_thread": False}
        _engine = create_async_engine(settings.database_url, **kwargs)
    return _engine


def get_sessionmaker() -> async_sessionmaker[AsyncSession]:
    """Возвращает фабрику сессий.

    Returns:
        async_sessionmaker.
    """
    global _session_local
    if _session_local is None:
        _session_local = async_sessionmaker(get_engine(), expire_on_commit=False, class_=AsyncSession)
    return _session_local


def reset_engine() -> None:
    """Сбрасывает engine/sessionmaker (для тестов)."""
    global _engine, _session_local
    _engine = None
    _session_local = None


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Зависимость FastAPI: выдаёт сессию БД.

    Yields:
        Асинхронная сессия SQLAlchemy.
    """
    session_factory = get_sessionmaker()
    async with session_factory() as session:
        yield session
