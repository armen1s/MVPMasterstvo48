"""Модели специалиста и записей трудового стажа."""

from __future__ import annotations

from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from masterstvo48.db.base import Base

if TYPE_CHECKING:
    from masterstvo48.models.enterprise import Enterprise
    from masterstvo48.models.award import AwardApplication
    from masterstvo48.models.contest import ContestEntry


class Profession(Base):
    """Справочник профессий/номинаций.

    Attributes:
        id: Идентификатор.
        title: Название профессии.
        code: Код (опционально).
        industry_group: Отраслевая группа.
        is_active: Активна ли профессия.
    """

    __tablename__ = "professions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    code: Mapped[str | None] = mapped_column(String(64), nullable=True)
    industry_group: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Specialist(Base):
    """Цифровой паспорт специалиста / наставника.

    Attributes:
        id: Идентификатор.
        enterprise_id: Предприятие (основное место работы).
        profession_id: Основная профессия.
        full_name: ФИО.
        birth_date: Дата рождения.
        sex: Пол.
        qualification_grade: Разряд.
        position_title: Должность/участок.
        is_mentor: Является наставником.
        apprentices_count: Количество подготовленных учеников.
        achievements_count: Количество подтверждённых достижений.
        last_award_year: Год последней региональной награды.
        notes: Примечания.
        created_at: Дата создания.
    """

    __tablename__ = "specialists"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    enterprise_id: Mapped[int | None] = mapped_column(
        ForeignKey("enterprises.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    profession_id: Mapped[int | None] = mapped_column(
        ForeignKey("professions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    full_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    birth_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    sex: Mapped[str | None] = mapped_column(String(16), nullable=True)
    qualification_grade: Mapped[int | None] = mapped_column(Integer, nullable=True)
    position_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_mentor: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    apprentices_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    achievements_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    last_award_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    enterprise: Mapped[Enterprise | None] = relationship("Enterprise", back_populates="specialists")
    profession: Mapped[Profession | None] = relationship("Profession")
    tenure_records: Mapped[list[WorkTenureRecord]] = relationship(
        "WorkTenureRecord",
        back_populates="specialist",
        cascade="all, delete-orphan",
        order_by="WorkTenureRecord.start_date",
    )
    applications: Mapped[list[AwardApplication]] = relationship(
        "AwardApplication",
        back_populates="specialist",
    )
    contest_entries: Mapped[list[ContestEntry]] = relationship(
        "ContestEntry",
        back_populates="specialist",
    )


class WorkTenureRecord(Base):
    """Запись о периоде трудового стажа.

    Attributes:
        id: Идентификатор.
        specialist_id: Специалист.
        application_id: Заявка (если запись привязана к конкретной заявке).
        organization_name: Организация.
        position_title: Должность.
        start_date: Дата начала.
        end_date: Дата окончания (None = по настоящее время).
        is_industry: Отраслевой стаж.
        source_file_id: Файл-источник (скан/выписка).
        source_page: Страница источника.
        confidence: Уверенность извлечения (0..1), если заполнено агентом.
        verified_by_human: Подтверждено человеком.
        created_at: Дата создания.
    """

    __tablename__ = "work_tenure_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    specialist_id: Mapped[int | None] = mapped_column(
        ForeignKey("specialists.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    application_id: Mapped[int | None] = mapped_column(
        ForeignKey("award_applications.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    organization_name: Mapped[str] = mapped_column(String(500), nullable=False)
    position_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_industry: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    source_file_id: Mapped[int | None] = mapped_column(
        ForeignKey("stored_files.id", ondelete="SET NULL"),
        nullable=True,
    )
    source_page: Mapped[int | None] = mapped_column(Integer, nullable=True)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    verified_by_human: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    specialist: Mapped[Specialist | None] = relationship("Specialist", back_populates="tenure_records")
