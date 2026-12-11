"""Конфигурация приложения.

Настройки читаются из переменных окружения (и файла .env при наличии).
Значения по умолчанию позволяют запустить проект локально без внешней инфраструктуры.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Настройки сервиса «Мастерство 48».

    Attributes:
        app_name: Отображаемое имя сервиса (для служебных целей).
        environment: Режим запуска (local/dev/prod).
        debug: Включение режима отладки.
        secret_key: Секрет для подписи токенов.
        access_token_expire_minutes: Срок жизни access-токена в минутах.
        database_url: URL подключения к БД (SQLite по умолчанию, PostgreSQL в контуре).
        storage_backend: Тип хранилища файлов (local/s3).
        storage_local_path: Локальная папка для файлов (при storage_backend=local).
        s3_endpoint_url: Endpoint S3-совместимого хранилища.
        s3_bucket: Имя бакета.
        s3_access_key: Ключ доступа S3.
        s3_secret_key: Секрет S3.
        s3_region: Регион S3.
        ai_provider: Режим AI-провайдера (fallback/local_model).
        cors_origins: Разрешённые Origin для CORS.
        frontend_base_url: Базовый URL фронтенда (для ссылок в письмах/пакетах).
        sed_export_path: Папка для сформированных пакетов выгрузки СЭД.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "Мастерство 48"
    environment: Literal["local", "dev", "prod"] = "local"
    debug: bool = True
    secret_key: str = Field(
        default="dev-secret-change-in-production-masterstvo48",
        min_length=16,
    )
    access_token_expire_minutes: int = 60 * 8

    database_url: str = "sqlite+aiosqlite:///./masterstvo48.db"

    storage_backend: Literal["local", "s3"] = "local"
    storage_local_path: str = "./storage"
    s3_endpoint_url: str = "http://localhost:9000"
    s3_bucket: str = "masterstvo48"
    s3_access_key: str = "minioadmin"
    s3_secret_key: str = "minioadmin"
    s3_region: str = "ru-central-1"

    ai_provider: Literal["fallback", "local_model"] = "fallback"

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"
    frontend_base_url: str = "http://localhost:5173"
    sed_export_path: str = "./storage/sed_packages"

    def cors_origin_list(self) -> list[str]:
        """Возвращает список Origin для CORS.

        Returns:
            Список разрешённых origin.
        """
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]

    @property
    def storage_path(self) -> Path:
        """Возвращает абсолютный путь к локальному хранилищу.

        Returns:
            Путь к папке хранилища.
        """
        path = Path(self.storage_local_path)
        if not path.is_absolute():
            path = Path.cwd() / path
        return path

    @property
    def sed_export_dir(self) -> Path:
        """Возвращает путь к папке выгрузок СЭД.

        Returns:
            Путь к папке выгрузок.
        """
        path = Path(self.sed_export_path)
        if not path.is_absolute():
            path = Path.cwd() / path
        return path


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Возвращает кэшированный экземпляр настроек.

    Returns:
        Объект настроек.
    """
    return Settings()
