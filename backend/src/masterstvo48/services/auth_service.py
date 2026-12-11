"""Сервис авторизации и регистрации пользователей."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from masterstvo48.domain.enums import UserRole
from masterstvo48.domain.labels import ROLE_LABELS
from masterstvo48.models.enterprise import Enterprise
from masterstvo48.models.user import UserAccount
from masterstvo48.schemas.auth import RegisterRequest, UserOut
from masterstvo48.services.security import hash_password, verify_password


EXTERNAL_ROLES = {UserRole.HR_PLANT, UserRole.SPO, UserRole.SELF_EMPLOYED}


async def authenticate_user(db: AsyncSession, login: str, password: str) -> UserAccount | None:
    """Проверяет логин и пароль.

    Args:
        db: Сессия БД.
        login: Логин.
        password: Пароль.

    Returns:
        Пользователь или None.
    """
    result = await db.execute(
        select(UserAccount).options(selectinload(UserAccount.enterprise)).where(UserAccount.login == login)
    )
    user = result.scalar_one_or_none()
    if user is None:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user


async def register_external_user(db: AsyncSession, payload: RegisterRequest) -> UserAccount:
    """Регистрирует внешнего заявителя.

    Для MVP доступ активируется сразу (чтобы не блокировать демонстрацию),
    но модель поддерживает флаг подтверждения.

    Args:
        db: Сессия БД.
        payload: Данные регистрации.

    Returns:
        Созданный пользователь.

    Raises:
        ValueError: При некорректных данных или конфликте логина.
    """
    if payload.role not in EXTERNAL_ROLES:
        raise ValueError("Самостоятельная регистрация доступна только для внешних заявителей.")

    exists = await db.execute(select(UserAccount).where(UserAccount.login == payload.login))
    if exists.scalar_one_or_none() is not None:
        raise ValueError("Пользователь с таким логином уже существует.")

    enterprise = None
    if payload.inn:
        enterprise = (
            await db.execute(select(Enterprise).where(Enterprise.inn == payload.inn))
        ).scalar_one_or_none()

    if enterprise is None:
        enterprise = Enterprise(
            org_type="Организация",
            full_name=payload.enterprise_name.strip(),
            inn=(payload.inn or "").strip() or None,
            contact_person=payload.full_name.strip(),
            contact_email=payload.email,
            contact_phone=payload.phone,
        )
        db.add(enterprise)
        await db.flush()

    user = UserAccount(
        login=payload.login.strip(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        email=payload.email,
        phone=payload.phone,
        position_title=payload.position_title,
        role=payload.role,
        enterprise_id=enterprise.id,
        is_active=True,
        is_approved=True,  # MVP: сразу активен; в проде — подтверждение МПИН.
    )
    db.add(user)
    await db.commit()
    result = await db.execute(
        select(UserAccount).options(selectinload(UserAccount.enterprise)).where(UserAccount.id == user.id)
    )
    return result.scalar_one()


def user_to_out(user: UserAccount) -> UserOut:
    """Преобразует ORM-пользователя в схему ответа.

    Args:
        user: ORM-модель пользователя.

    Returns:
        Схема UserOut.
    """
    return UserOut(
        id=user.id,
        login=user.login,
        full_name=user.full_name,
        email=user.email,
        phone=user.phone,
        position_title=user.position_title,
        role=user.role,
        role_label=ROLE_LABELS.get(user.role, user.role.value),
        enterprise_id=user.enterprise_id,
        enterprise_name=user.enterprise.full_name if user.enterprise else None,
        is_active=user.is_active,
        is_approved=user.is_approved,
    )
