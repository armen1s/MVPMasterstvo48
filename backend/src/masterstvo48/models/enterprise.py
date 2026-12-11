"""Модель предприятия/организации заявителя."""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from masterstvo48.db.base import Base

if TYPE_CHECKING:
    from masterstvo48.models.user import UserAccount
    from masterstvo48.models.specialist import Specialist
    from masterstvo48.models.award import AwardApplication


class Enterprise(Base):
    """Карточка предприятия/организации.

    Attributes:
        id: Идентификатор.
        org_type: Тип организации (ПАО/АО/ООО/ИП/СПО и т.д.).
        full_name: Полное наименование.
        short_name: Краткое наименование.
        inn: ИНН.
        ogrn: ОГРН.
        okved: ОКВЭД / отрасль.
        headcount_staff: Среднесписочная численность.
        annual_award_quota: Годовая квота представлений.
        used_award_quota_current_year: Использованная квота за текущий год.
        address: Адрес.
        contact_person: Контактное лицо.
        contact_email: Email.
        contact_phone: Телефон.
        created_at: Дата создания.
    """

    __tablename__ = "enterprises"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    org_type: Mapped[str | None] = mapped_column(String(32), nullable=True)
    full_name: Mapped[str] = mapped_column(String(500), nullable=False, index=True)
    short_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    inn: Mapped[str | None] = mapped_column(String(12), nullable=True, index=True)
    ogrn: Mapped[str | None] = mapped_column(String(15), nullable=True)
    okved: Mapped[str | None] = mapped_column(String(255), nullable=True)
    headcount_staff: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    annual_award_quota: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    used_award_quota_current_year: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    address: Mapped[str | None] = mapped_column(String(500), nullable=True)
    contact_person: Mapped[str | None] = mapped_column(String(255), nullable=True)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    contact_phone: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    users: Mapped[list[UserAccount]] = relationship("UserAccount", back_populates="enterprise")
    specialists: Mapped[list[Specialist]] = relationship("Specialist", back_populates="enterprise")
    applications: Mapped[list[AwardApplication]] = relationship(
        "AwardApplication",
        back_populates="enterprise",
    )
