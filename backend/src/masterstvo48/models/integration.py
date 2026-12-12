"""Модели настроек интеграций и привязки учётных записей."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from masterstvo48.db.base import Base


class IntegrationSetting(Base):
    """Настройка внешнего подключения.

    Attributes:
        id: Идентификатор.
        key: Ключ интеграции (sfr, sed, onec, email).
        name: Название.
        enabled: Включено.
        endpoint_url: URL/endpoint.
        auth_type: Тип авторизации.
        settings_json: Доп. настройки (JSON-строка).
        updated_at: Дата обновления.
    """

    __tablename__ = "integration_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    key: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    endpoint_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    auth_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    settings_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


class AccountLinkRequest(Base):
    """Запрос на привязку учётной записи к организации.

    Attributes:
        id: Идентификатор.
        enterprise_id: Предприятие.
        full_name: ФИО пользователя.
        login: Логин/контакт.
        email: Email.
        status: Статус (PENDING/APPROVED/REJECTED).
        comment: Комментарий.
        created_at: Дата создания.
        processed_at: Дата обработки.
    """

    __tablename__ = "account_link_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    enterprise_id: Mapped[int | None] = mapped_column(ForeignKey("enterprises.id", ondelete="SET NULL"), nullable=True, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    login: Mapped[str | None] = mapped_column(String(255), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(32), default="PENDING", nullable=False, index=True)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
