"""Модели конкурсов «Лучший по профессии»."""

from __future__ import annotations

from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import Date, DateTime, Enum, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from masterstvo48.db.base import Base
from masterstvo48.domain.enums import ContestStatus, ParticipantCategory

if TYPE_CHECKING:
    from masterstvo48.models.specialist import Specialist, Profession
    from masterstvo48.models.enterprise import Enterprise
    from masterstvo48.models.award import AwardApplication


class ContestNomination(Base):
    """Номинация конкурса (профессия + год/кампания).

    Attributes:
        id: Идентификатор.
        profession_id: Профессия.
        title: Название номинации.
        contest_year: Год проведения.
        venue: Площадка проведения.
        deadline_date: Дедлайн приёма заявок.
        participant_categories: Категории участников (строка через запятую для простоты).
        status: Статус номинации.
        weight_theory: Вес теории.
        weight_practice: Вес практики.
        weight_portfolio: Вес портфолио.
    """

    __tablename__ = "contest_nominations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    profession_id: Mapped[int | None] = mapped_column(
        ForeignKey("professions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    contest_year: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    venue: Mapped[str | None] = mapped_column(String(500), nullable=True)
    deadline_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    participant_categories: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[ContestStatus] = mapped_column(
        Enum(ContestStatus),
        default=ContestStatus.OPEN,
        nullable=False,
        index=True,
    )
    weight_theory: Mapped[float] = mapped_column(Float, default=0.30, nullable=False)
    weight_practice: Mapped[float] = mapped_column(Float, default=0.50, nullable=False)
    weight_portfolio: Mapped[float] = mapped_column(Float, default=0.20, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    profession: Mapped[Profession | None] = relationship("Profession")
    entries: Mapped[list[ContestEntry]] = relationship("ContestEntry", back_populates="nomination")


class ContestEntry(Base):
    """Заявка/участие специалиста в конкурсной номинации.

    Attributes:
        id: Идентификатор.
        nomination_id: Номинация.
        specialist_id: Специалист.
        enterprise_id: Предприятие.
        application_id: Связанная заявка (поток CONTEST).
        participant_category: Категория участника.
        status: Статус участия.
        final_score: Итоговый балл.
        place_rank: Место.
        created_at: Дата создания.
    """

    __tablename__ = "contest_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nomination_id: Mapped[int] = mapped_column(
        ForeignKey("contest_nominations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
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
    application_id: Mapped[int | None] = mapped_column(
        ForeignKey("award_applications.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    participant_category: Mapped[ParticipantCategory] = mapped_column(
        Enum(ParticipantCategory),
        default=ParticipantCategory.ENTERPRISE_EMPLOYEE,
        nullable=False,
    )
    status: Mapped[str] = mapped_column(String(32), default="REGISTERED", nullable=False)
    final_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    place_rank: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    nomination: Mapped[ContestNomination] = relationship("ContestNomination", back_populates="entries")
    specialist: Mapped[Specialist | None] = relationship("Specialist", back_populates="contest_entries")
    enterprise: Mapped[Enterprise | None] = relationship("Enterprise")
    application: Mapped[AwardApplication | None] = relationship("AwardApplication")
    scores: Mapped[list[JuryScore]] = relationship(
        "JuryScore",
        back_populates="entry",
        cascade="all, delete-orphan",
    )


class JuryScore(Base):
    """Оценка члена жюри по этапу.

    Attributes:
        id: Идентификатор.
        entry_id: Запись участия.
        jury_user_id: Пользователь-жюри.
        stage_name: Название этапа.
        theory_points: Баллы за теорию.
        practice_points: Баллы за практику.
        portfolio_points: Баллы за портфолио.
        comment: Комментарий.
    """

    __tablename__ = "jury_scores"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    entry_id: Mapped[int] = mapped_column(
        ForeignKey("contest_entries.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    jury_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("user_accounts.id", ondelete="SET NULL"),
        nullable=True,
    )
    stage_name: Mapped[str] = mapped_column(String(255), default="Итоговая оценка", nullable=False)
    theory_points: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    practice_points: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    portfolio_points: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    entry: Mapped[ContestEntry] = relationship("ContestEntry", back_populates="scores")
