"""Схемы заявок (представлений) и связанных данных."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, Field

from masterstvo48.domain.enums import ApplicationFlow, ApplicationStatus, AwardType, DocumentType
from masterstvo48.schemas.common import ORMModel


class TenureRecordIn(BaseModel):
    """Период стажа для сохранения."""

    organization_name: str = Field(min_length=1, max_length=500)
    position_title: str | None = None
    start_date: date
    end_date: date | None = None
    is_industry: bool = True


class TenureRecordOut(ORMModel):
    """Период стажа."""

    id: int
    organization_name: str
    position_title: str | None = None
    start_date: date
    end_date: date | None = None
    is_industry: bool
    confidence: float | None = None
    verified_by_human: bool


class FileOut(ORMModel):
    """Метаданные файла."""

    id: int
    doc_type: DocumentType
    original_name: str
    content_type: str | None = None
    size_bytes: int | None = None
    created_at: datetime


class StatusHistoryOut(ORMModel):
    """Запись истории статуса."""

    id: int
    from_status: ApplicationStatus | None = None
    to_status: ApplicationStatus
    changed_by_user_id: int | None = None
    comment: str | None = None
    created_at: datetime


class ApplicationCreate(BaseModel):
    """Создание/сохранение черновика заявки."""

    flow: ApplicationFlow
    specialist_id: int | None = None
    full_name: str | None = Field(default=None, max_length=255)
    birth_date: date | None = None
    profession: str | None = None
    qualification_grade: int | None = Field(default=None, ge=0, le=8)
    position_title: str | None = None
    is_mentor: bool = False
    apprentices_count: int = Field(default=0, ge=0, le=999)
    last_award_year: int | None = Field(default=None, ge=1950, le=2100)
    award_type: AwardType | None = None
    contest_nomination_id: int | None = None
    petition_number: str | None = None
    petition_date: date | None = None
    achievements_text: str | None = None
    consent_pd: bool = False
    tenure_records: list[TenureRecordIn] = Field(default_factory=list)


class ApplicationUpdate(ApplicationCreate):
    """Обновление черновика заявки."""

    pass


class StatusChangeRequest(BaseModel):
    """Запрос на смену статуса."""

    status: ApplicationStatus
    comment: str | None = None
    act_number: str | None = None
    act_date: date | None = None


class PrecheckResult(BaseModel):
    """Результат предпроверки заявки."""

    can_submit: bool
    quota_ok: bool
    tenure_ok: bool
    interval_ok: bool
    docs_ok: bool
    consent_ok: bool
    messages: list[str]
    tenure_years: float
    required_tenure_years: int | None = None


class ApplicationOut(ORMModel):
    """Заявка (детальная)."""

    id: int
    public_number: str
    flow: ApplicationFlow
    status: ApplicationStatus
    status_label: str | None = None
    enterprise_id: int | None = None
    enterprise_name: str | None = None
    specialist_id: int | None = None
    specialist_name: str | None = None
    specialist_birth_date: date | None = None
    profession_title: str | None = None
    qualification_grade: int | None = None
    position_title: str | None = None
    is_mentor: bool = False
    apprentices_count: int = 0
    last_award_year: int | None = None
    award_type: AwardType | None = None
    award_type_label: str | None = None
    contest_nomination_id: int | None = None
    contest_nomination_title: str | None = None
    petition_number: str | None = None
    petition_date: date | None = None
    achievements_text: str | None = None
    consent_pd: bool
    quota_ok: bool | None = None
    interval_ok: bool | None = None
    tenure_ok: bool | None = None
    tenure_summary_years: float | None = None
    ai_brief_text: str | None = None
    ai_brief_flags: str | None = None
    act_number: str | None = None
    act_date: date | None = None
    rejection_reason: str | None = None
    created_at: datetime
    updated_at: datetime
    submitted_at: datetime | None = None
    tenure_records: list[TenureRecordOut] = Field(default_factory=list)
    files: list[FileOut] = Field(default_factory=list)
    status_history: list[StatusHistoryOut] = Field(default_factory=list)


class ApplicationListOut(ORMModel):
    """Заявка в списке."""

    id: int
    public_number: str
    flow: ApplicationFlow
    status: ApplicationStatus
    status_label: str | None = None
    enterprise_name: str | None = None
    specialist_name: str | None = None
    profession_title: str | None = None
    award_type: AwardType | None = None
    award_type_label: str | None = None
    contest_nomination_title: str | None = None
    created_at: datetime
    updated_at: datetime
    submitted_at: datetime | None = None
