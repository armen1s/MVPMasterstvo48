"""Модели заявок на награду/конкурс и реестра награждённых."""

from __future__ import annotations

from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, DateTime, Enum, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from masterstvo48.db.base import Base
from masterstvo48.domain.enums import ApplicationFlow, ApplicationStatus, AwardType

if TYPE_CHECKING:
    from masterstvo48.models.enterprise import Enterprise
    from masterstvo48.models.specialist import Specialist
    from masterstvo48.models.user import UserAccount


class AwardApplication(Base):
    """Заявка (наградное представление или заявка на конкурс).

    Единая сущность для двух потоков, различаемых полем `flow`.

    Attributes:
        id: Идентификатор.
        public_number: Публичный номер заявки (REQ-YYYY-XXXX).
        flow: Поток (награда/конкурс).
        status: Текущий статус.
        enterprise_id: Организация-заявитель.
        specialist_id: Специалист/кандидат.
        created_by_user_id: Кто создал заявку.
        award_type: Вид награды (для AWARD).
        contest_nomination_id: Номинация конкурса (для CONTEST).
        petition_number: Номер исходящего письма/ходатайства.
        petition_date: Дата ходатайства.
        achievements_text: Описание достижений.
        consent_pd: Согласие на ПДн подтверждено.
        quota_ok: Проверка квоты пройдена.
        interval_ok: Проверка интервала пройдена.
        tenure_ok: Проверка стажа пройдена.
        tenure_summary_years: Подтверждённый отраслевой стаж (лет).
        ai_brief_text: Краткое заключение (результат агента 3 / ручное).
        ai_brief_flags: Флаги светофора (JSON-строка).
        sed_package_id: Связанный пакет СЭД.
        act_number: Номер акта/протокола.
        act_date: Дата акта.
        rejection_reason: Причина возврата/отклонения.
        created_at: Дата создания.
        updated_at: Дата обновления.
        submitted_at: Дата отправки.
    """

    __tablename__ = "award_applications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    public_number: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    flow: Mapped[ApplicationFlow] = mapped_column(Enum(ApplicationFlow), nullable=False, index=True)
    status: Mapped[ApplicationStatus] = mapped_column(
        Enum(ApplicationStatus),
        default=ApplicationStatus.DRAFT,
        nullable=False,
        index=True,
    )

    enterprise_id: Mapped[int | None] = mapped_column(
        ForeignKey("enterprises.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    specialist_id: Mapped[int | None] = mapped_column(
        ForeignKey("specialists.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("user_accounts.id", ondelete="SET NULL"),
        nullable=True,
    )

    award_type: Mapped[AwardType | None] = mapped_column(Enum(AwardType), nullable=True)
    contest_nomination_id: Mapped[int | None] = mapped_column(
        ForeignKey("contest_nominations.id", ondelete="SET NULL"),
        nullable=True,
    )

    petition_number: Mapped[str | None] = mapped_column(String(255), nullable=True)
    petition_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    achievements_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    consent_pd: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    quota_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    interval_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    tenure_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    tenure_summary_years: Mapped[float | None] = mapped_column(Float, nullable=True)

    ai_brief_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_brief_flags: Mapped[str | None] = mapped_column(Text, nullable=True)

    sed_package_id: Mapped[int | None] = mapped_column(
        ForeignKey("sed_export_packages.id", ondelete="SET NULL"),
        nullable=True,
    )
    act_number: Mapped[str | None] = mapped_column(String(128), nullable=True)
    act_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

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
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    enterprise: Mapped[Enterprise | None] = relationship("Enterprise", back_populates="applications")
    specialist: Mapped[Specialist | None] = relationship("Specialist", back_populates="applications")
    created_by: Mapped[UserAccount | None] = relationship("UserAccount", foreign_keys=[created_by_user_id])
    status_history: Mapped[list[StatusHistory]] = relationship(
        "StatusHistory",
        back_populates="application",
        cascade="all, delete-orphan",
        order_by="StatusHistory.created_at.desc()",
    )


class AwardRegistryRecord(Base):
    """Запись реестра награждённых.

    Attributes:
        id: Идентификатор.
        application_id: Исходная заявка.
        specialist_id: Специалист.
        enterprise_id: Предприятие.
        award_type: Вид награды.
        act_number: Номер акта.
        act_date: Дата акта.
        extract_file_key: Ключ файла выписки в хранилище.
        created_at: Дата внесения.
    """

    __tablename__ = "award_registry_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    application_id: Mapped[int | None] = mapped_column(
        ForeignKey("award_applications.id", ondelete="SET NULL"),
        nullable=True,
        unique=True,
    )
    specialist_id: Mapped[int | None] = mapped_column(
        ForeignKey("specialists.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    enterprise_id: Mapped[int | None] = mapped_column(
        ForeignKey("enterprises.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    award_type: Mapped[AwardType | None] = mapped_column(Enum(AwardType), nullable=True)
    act_number: Mapped[str | None] = mapped_column(String(128), nullable=True)
    act_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    extract_file_key: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )


class StatusHistory(Base):
    """История переходов статусов заявки.

    Attributes:
        id: Идентификатор.
        application_id: Заявка.
        from_status: Предыдущий статус.
        to_status: Новый статус.
        changed_by_user_id: Кто изменил.
        comment: Комментарий.
        created_at: Время изменения.
    """

    __tablename__ = "status_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    application_id: Mapped[int] = mapped_column(
        ForeignKey("award_applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    from_status: Mapped[ApplicationStatus | None] = mapped_column(Enum(ApplicationStatus), nullable=True)
    to_status: Mapped[ApplicationStatus] = mapped_column(Enum(ApplicationStatus), nullable=False)
    changed_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("user_accounts.id", ondelete="SET NULL"),
        nullable=True,
    )
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    application: Mapped[AwardApplication] = relationship("AwardApplication", back_populates="status_history")
