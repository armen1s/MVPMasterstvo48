"""Утилиты безопасности: хэширование паролей и JWT-токены."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext

from masterstvo48.config import get_settings

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")
ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    """Хэширует пароль.

    Args:
        password: Пароль в открытом виде.

    Returns:
        Хэш пароля.
    """
    return pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    """Проверяет пароль по хэшу.

    Args:
        password: Введённый пароль.
        password_hash: Сохранённый хэш.

    Returns:
        True, если пароль верный.
    """
    return pwd_context.verify(password, password_hash)


def create_access_token(subject: str | int, extra: dict[str, Any] | None = None) -> str:
    """Создаёт JWT access-токен.

    Args:
        subject: Идентификатор пользователя.
        extra: Дополнительные поля payload.

    Returns:
        Подписанный JWT.
    """
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=settings.access_token_expire_minutes)
    payload: dict[str, Any] = {
        "sub": str(subject),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
        "type": "access",
    }
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any] | None:
    """Декодирует и проверяет JWT-токен.

    Args:
        token: JWT.

    Returns:
        Payload или None, если токен невалиден.
    """
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])
    except JWTError:
        return None
    if payload.get("type") != "access":
        return None
    return payload
