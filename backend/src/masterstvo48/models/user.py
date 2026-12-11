"""Модель учётной записи пользователя."""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from masterstvo48.db.base import Base
from masterstvo48.domain.enums import UserRole

if TYPE_CHECKING:
    from masterstvo48.models.enterprise import Enterprise


class UserAccount(Base):
    """Учётная запись пользователя.

    Attributes:
        id: Идентификатор.
        login: Логин (уникальный).
        password_hash: Хэш пароля.
        full_name: ФИО пользователя.
        email: Email (опционально).
        phone: Телефон (опционально).
        position_title: Должность.
        role: Роль в системе.
        enterprise_id: Связь с организацией (для внешних заявителей).
        is_active: Активен ли аккаунт.
        is_approved: Подтверждён ли доступ (для заявителей).
        permissions_json: Доп. права (JSON-строка/словарь через SQLAlchemy JSON).
        created_at: Дата создания.
        updated_at: Дата обновления.
    """

    __tablename__ = "user_accounts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    login: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(64), nullable=True)
    position_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), nullable=False, index=True)
    enterprise_id: Mapped[int | None] = mapped_column(
        ForeignKey("enterprises.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_approved: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    permissions_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    enterprise: Mapped[Enterprise | None] = relationship("Enterprise", back_populates="users")
