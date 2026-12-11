"""Хранилище файлов (локальное / S3-совместимое).

В MVP по умолчанию используется локальная папка. Интерфейс позволяет
переключить на S3/MinIO без изменения бизнес-логики.
"""

from __future__ import annotations

import uuid
from pathlib import Path

from fastapi import UploadFile

from masterstvo48.config import get_settings


async def save_upload(file: UploadFile, *, subdir: str = "misc") -> dict[str, object]:
    """Сохраняет загруженный файл в локальное хранилище.

    Args:
        file: Загруженный файл.
        subdir: Подпапка.

    Returns:
        Словарь с ключом и размером.
    """
    settings = get_settings()
    root = settings.storage_path
    safe_name = Path(file.filename or "file").name
    key = f"{subdir}/{uuid.uuid4().hex}_{safe_name}"
    target = root / key
    target.parent.mkdir(parents=True, exist_ok=True)

    size = 0
    with target.open("wb") as f:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            f.write(chunk)
            size += len(chunk)

    return {"key": key, "size_bytes": size, "path": str(target)}


def resolve_storage_path(key: str) -> Path:
    """Возвращает абсолютный путь к файлу в локальном хранилище.

    Args:
        key: Ключ файла.

    Returns:
        Абсолютный путь.
    """
    settings = get_settings()
    return settings.storage_path / key
