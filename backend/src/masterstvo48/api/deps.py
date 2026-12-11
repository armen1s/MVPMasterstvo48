"""Зависимости FastAPI (БД, текущий пользователь, права доступа)."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from masterstvo48.db.session import get_db
from masterstvo48.domain.enums import UserRole
from masterstvo48.models.user import UserAccount
from masterstvo48.services.security import decode_access_token

DbSession = Annotated[AsyncSession, Depends(get_db)]


async def get_current_user(
    db: DbSession,
    authorization: Annotated[str | None, Header()] = None,
) -> UserAccount:
    """Возвращает текущего авторизованного пользователя.

    Args:
        db: Сессия БД.
        authorization: Заголовок Authorization.

    Returns:
        Учётная запись пользователя.

    Raises:
        HTTPException: Если токен отсутствует или невалиден.
    """
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Требуется авторизация.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not authorization or not authorization.lower().startswith("bearer "):
        raise credentials_error
    token = authorization.split(" ", 1)[1].strip()
    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        raise credentials_error
    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError):
        raise credentials_error

    result = await db.execute(
        select(UserAccount)
        .options(selectinload(UserAccount.enterprise))
        .where(UserAccount.id == user_id)
    )
    user = result.scalar_one_or_none()
    if user is None or not user.is_active:
        raise credentials_error
    if not user.is_approved:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Доступ ещё не подтверждён администратором.",
        )
    return user


CurrentUser = Annotated[UserAccount, Depends(get_current_user)]


def require_roles(*roles: UserRole):
    """Создаёт зависимость проверки роли.

    Args:
        *roles: Разрешённые роли.

    Returns:
        Зависимость FastAPI.
    """

    async def _dep(user: CurrentUser) -> UserAccount:
        if user.role == UserRole.ADMIN:
            return user
        if user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Недостаточно прав для выполнения действия.",
            )
        return user

    return _dep


# Часто используемые наборы ролей.
InternalStaff = Annotated[
    UserAccount,
    Depends(require_roles(UserRole.MPIN_SPECIALIST, UserRole.MPIN_MANAGER, UserRole.UGS, UserRole.ADMIN)),
]
InternalManagers = Annotated[
    UserAccount,
    Depends(require_roles(UserRole.MPIN_SPECIALIST, UserRole.MPIN_MANAGER, UserRole.ADMIN)),
]
JuryOrStaff = Annotated[
    UserAccount,
    Depends(require_roles(UserRole.JURY, UserRole.MPIN_SPECIALIST, UserRole.MPIN_MANAGER, UserRole.ADMIN)),
]
ExternalApplicant = Annotated[
    UserAccount,
    Depends(require_roles(UserRole.HR_PLANT, UserRole.SPO, UserRole.SELF_EMPLOYED, UserRole.ADMIN)),
]
AnyAuthed = CurrentUser
