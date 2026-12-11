"""Сервис заявок/представлений (основной бизнес-поток)."""

from __future__ import annotations

import json
from datetime import date, datetime, timezone
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from masterstvo48.domain.enums import ApplicationFlow, ApplicationStatus, AwardType
from masterstvo48.domain.labels import AWARD_TYPE_LABELS, STATUS_LABELS
from masterstvo48.domain.rules.quota import check_quota
from masterstvo48.domain.rules.status_machine import assert_transition, can_transition
from masterstvo48.domain.rules.tenure import (
    TenurePeriod,
    calculate_tenure,
    check_award_norms,
    required_tenure_years,
)
from masterstvo48.models.award import AwardApplication, AwardRegistryRecord, StatusHistory
from masterstvo48.models.contest import ContestEntry, ContestNomination
from masterstvo48.models.document import StoredFile
from masterstvo48.models.enterprise import Enterprise
from masterstvo48.models.specialist import Profession, Specialist, WorkTenureRecord
from masterstvo48.models.user import UserAccount
from masterstvo48.schemas.application import (
    ApplicationCreate,
    ApplicationListOut,
    ApplicationOut,
    ApplicationUpdate,
    FileOut,
    PrecheckResult,
    StatusHistoryOut,
    TenureRecordOut,
)


def _next_public_number(seq: int, flow: ApplicationFlow) -> str:
    """Формирует публичный номер заявки.

    Args:
        seq: Порядковый номер.
        flow: Поток заявки.

    Returns:
        Публичный номер.
    """
    prefix = "REQ"
    year = datetime.now(timezone.utc).year
    return f"{prefix}-{year}-{seq:04d}"


async def _get_or_create_profession(db: AsyncSession, title: str | None) -> Profession | None:
    """Находит или создаёт профессию по названию.

    Args:
        db: Сессия БД.
        title: Название профессии.

    Returns:
        Профессия или None.
    """
    if not title or not title.strip():
        return None
    name = title.strip()
    result = await db.execute(select(Profession).where(Profession.title == name))
    prof = result.scalar_one_or_none()
    if prof:
        return prof
    prof = Profession(title=name)
    db.add(prof)
    await db.flush()
    return prof


async def _resolve_specialist(
    db: AsyncSession,
    *,
    payload: ApplicationCreate | ApplicationUpdate,
    enterprise_id: int | None,
) -> Specialist | None:
    """Находит или создаёт специалиста.

    Args:
        db: Сессия БД.
        payload: Данные заявки.
        enterprise_id: Организация.

    Returns:
        Специалист или None.
    """
    if payload.specialist_id:
        res = await db.execute(
            select(Specialist)
            .options(selectinload(Specialist.profession))
            .where(Specialist.id == payload.specialist_id)
        )
        specialist = res.scalar_one_or_none()
        if specialist is None:
            raise ValueError("Выбранный специалист не найден.")
        # Обновляем данные, если переданы
        if payload.full_name:
            specialist.full_name = payload.full_name.strip()
        if payload.birth_date:
            specialist.birth_date = payload.birth_date
        if payload.qualification_grade is not None:
            specialist.qualification_grade = payload.qualification_grade
        if payload.position_title is not None:
            specialist.position_title = payload.position_title
        specialist.is_mentor = payload.is_mentor
        specialist.apprentices_count = payload.apprentices_count
        if payload.last_award_year is not None:
            specialist.last_award_year = payload.last_award_year
        prof = await _get_or_create_profession(db, payload.profession)
        if prof is not None:
            specialist.profession_id = prof.id
        await db.flush()
        return specialist

    if not payload.full_name:
        return None

    specialist = Specialist(
        enterprise_id=enterprise_id,
        full_name=payload.full_name.strip(),
        birth_date=payload.birth_date,
        qualification_grade=payload.qualification_grade,
        position_title=payload.position_title,
        is_mentor=payload.is_mentor,
        apprentices_count=payload.apprentices_count,
        last_award_year=payload.last_award_year,
    )
    prof = await _get_or_create_profession(db, payload.profession)
    if prof is not None:
        specialist.profession_id = prof.id
    db.add(specialist)
    await db.flush()
    return specialist


async def _replace_tenure_records(
    db: AsyncSession,
    *,
    application_id: int,
    specialist_id: int | None,
    records: list[Any],
) -> None:
    """Заменяет записи стажа для заявки.

    Args:
        db: Сессия БД.
        application_id: ID заявки.
        specialist_id: ID специалиста.
        records: Список записей стажа.
    """
    existing = await db.execute(
        select(WorkTenureRecord).where(WorkTenureRecord.application_id == application_id)
    )
    for row in existing.scalars().all():
        await db.delete(row)
    for rec in records:
        db.add(
            WorkTenureRecord(
                application_id=application_id,
                specialist_id=specialist_id,
                organization_name=rec.organization_name.strip(),
                position_title=(rec.position_title or "").strip() or None,
                start_date=rec.start_date,
                end_date=rec.end_date,
                is_industry=rec.is_industry,
                verified_by_human=False,
            )
        )


async def _compute_precheck(db: AsyncSession, app: AwardApplication) -> PrecheckResult:
    """Вычисляет предпроверку заявки.

    Args:
        db: Сессия БД.
        app: Заявка.

    Returns:
        Результат предпроверки.
    """
    messages: list[str] = []

    # Квота
    quota_ok = True
    if app.flow == ApplicationFlow.AWARD and app.enterprise_id:
        ent = (await db.execute(select(Enterprise).where(Enterprise.id == app.enterprise_id))).scalar_one_or_none()
        if ent:
            quota_res = check_quota(ent.annual_award_quota, ent.used_award_quota_current_year)
            quota_ok = quota_res.allowed
            messages.append(quota_res.message)
        else:
            quota_ok = False
            messages.append("Организация не найдена.")
    else:
        messages.append("Для конкурсной заявки проверка квоты не требуется.")

    # Стаж
    tenure_rows = (
        await db.execute(select(WorkTenureRecord).where(WorkTenureRecord.application_id == app.id))
    ).scalars().all()
    periods = [
        TenurePeriod(
            start_date=r.start_date,
            end_date=r.end_date,
            organization_name=r.organization_name,
            position_title=r.position_title or "",
            is_industry=r.is_industry,
        )
        for r in tenure_rows
    ]
    summary = calculate_tenure(periods)
    messages.extend(summary.warnings)

    tenure_ok = True
    interval_ok = True
    required_years: int | None = None

    if app.flow == ApplicationFlow.AWARD:
        if app.award_type is None:
            tenure_ok = False
            interval_ok = False
            messages.append("Не выбран вид награды.")
        else:
            specialist = None
            if app.specialist_id:
                specialist = (await db.execute(select(Specialist).where(Specialist.id == app.specialist_id))).scalar_one_or_none()
            last_award_year = specialist.last_award_year if specialist else None
            norms = check_award_norms(
                award_type=app.award_type,
                industry_years=summary.industry_years,
                last_award_year=last_award_year,
            )
            tenure_ok = norms.tenure_ok
            interval_ok = norms.interval_ok
            required_years = norms.required_years
            messages.extend(norms.messages)
    else:
        messages.append(f"Отраслевой стаж рассчитан: {summary.industry_years:.2f} лет.")

    docs_ok = True
    consent_ok = bool(app.consent_pd)
    if not consent_ok:
        messages.append("Не подтверждено согласие на обработку персональных данных.")
    if not app.achievements_text or len(app.achievements_text.strip()) < 10:
        messages.append("Заполните описание производственных достижений.")
        # Не блокируем жёстко, но помечаем
    if not app.petition_number:
        messages.append("Укажите номер письма-ходатайства / заявки.")

    can_submit = quota_ok and tenure_ok and interval_ok and consent_ok and bool(app.specialist_id)
    if not app.specialist_id:
        messages.append("Не указан кандидат.")
    if can_submit:
        messages.insert(0, "Предпроверка пройдена: заявку можно отправить.")

    return PrecheckResult(
        can_submit=can_submit,
        quota_ok=quota_ok,
        tenure_ok=tenure_ok,
        interval_ok=interval_ok,
        docs_ok=docs_ok,
        consent_ok=consent_ok,
        messages=messages,
        tenure_years=summary.industry_years,
        required_tenure_years=required_years,
    )


def _status_label(status: ApplicationStatus) -> str:
    return STATUS_LABELS.get(status, status.value)


def _award_label(award_type: AwardType | None) -> str | None:
    if award_type is None:
        return None
    return AWARD_TYPE_LABELS.get(award_type, award_type.value)


async def _load_application(db: AsyncSession, app_id: int) -> AwardApplication | None:
    """Загружает заявку со связанными сущностями.

    Args:
        db: Сессия БД.
        app_id: ID заявки.

    Returns:
        Заявка или None.
    """
    result = await db.execute(
        select(AwardApplication)
        .options(
            selectinload(AwardApplication.enterprise),
            selectinload(AwardApplication.specialist).selectinload(Specialist.profession),
            selectinload(AwardApplication.status_history),
        )
        .where(AwardApplication.id == app_id)
    )
    return result.scalar_one_or_none()


async def application_to_out(db: AsyncSession, app: AwardApplication) -> ApplicationOut:
    """Преобразует заявку в детальную схему.

    Args:
        db: Сессия БД.
        app: Заявка.

    Returns:
        Схема ApplicationOut.
    """
    tenure_rows = (
        await db.execute(
            select(WorkTenureRecord)
            .where(WorkTenureRecord.application_id == app.id)
            .order_by(WorkTenureRecord.start_date)
        )
    ).scalars().all()
    files = (
        await db.execute(
            select(StoredFile).where(StoredFile.application_id == app.id).order_by(StoredFile.created_at.desc())
        )
    ).scalars().all()

    nomination_title = None
    if app.contest_nomination_id:
        nom = (await db.execute(select(ContestNomination).where(ContestNomination.id == app.contest_nomination_id))).scalar_one_or_none()
        nomination_title = nom.title if nom else None

    specialist = app.specialist
    profession_title = None
    qualification_grade = None
    position_title = None
    is_mentor = False
    apprentices_count = 0
    last_award_year = None
    specialist_birth_date = None
    if specialist:
        profession_title = specialist.profession.title if specialist.profession else None
        qualification_grade = specialist.qualification_grade
        position_title = specialist.position_title
        is_mentor = specialist.is_mentor
        apprentices_count = specialist.apprentices_count
        last_award_year = specialist.last_award_year
        specialist_birth_date = specialist.birth_date

    return ApplicationOut(
        id=app.id,
        public_number=app.public_number,
        flow=app.flow,
        status=app.status,
        status_label=_status_label(app.status),
        enterprise_id=app.enterprise_id,
        enterprise_name=app.enterprise.full_name if app.enterprise else None,
        specialist_id=app.specialist_id,
        specialist_name=specialist.full_name if specialist else None,
        specialist_birth_date=specialist_birth_date,
        profession_title=profession_title,
        qualification_grade=qualification_grade,
        position_title=position_title,
        is_mentor=is_mentor,
        apprentices_count=apprentices_count,
        last_award_year=last_award_year,
        award_type=app.award_type,
        award_type_label=_award_label(app.award_type),
        contest_nomination_id=app.contest_nomination_id,
        contest_nomination_title=nomination_title,
        petition_number=app.petition_number,
        petition_date=app.petition_date,
        achievements_text=app.achievements_text,
        consent_pd=app.consent_pd,
        quota_ok=app.quota_ok,
        interval_ok=app.interval_ok,
        tenure_ok=app.tenure_ok,
        tenure_summary_years=app.tenure_summary_years,
        ai_brief_text=app.ai_brief_text,
        ai_brief_flags=app.ai_brief_flags,
        act_number=app.act_number,
        act_date=app.act_date,
        rejection_reason=app.rejection_reason,
        created_at=app.created_at,
        updated_at=app.updated_at,
        submitted_at=app.submitted_at,
        tenure_records=[
            TenureRecordOut(
                id=r.id,
                organization_name=r.organization_name,
                position_title=r.position_title,
                start_date=r.start_date,
                end_date=r.end_date,
                is_industry=r.is_industry,
                confidence=r.confidence,
                verified_by_human=r.verified_by_human,
            )
            for r in tenure_rows
        ],
        files=[
            FileOut(
                id=f.id,
                doc_type=f.doc_type,
                original_name=f.original_name,
                content_type=f.content_type,
                size_bytes=f.size_bytes,
                created_at=f.created_at,
            )
            for f in files
        ],
        status_history=[
            StatusHistoryOut(
                id=h.id,
                from_status=h.from_status,
                to_status=h.to_status,
                changed_by_user_id=h.changed_by_user_id,
                comment=h.comment,
                created_at=h.created_at,
            )
            for h in sorted(app.status_history, key=lambda x: x.created_at, reverse=True)
        ],
    )


async def create_application(
    db: AsyncSession,
    *,
    payload: ApplicationCreate,
    actor: UserAccount,
) -> AwardApplication:
    """Создаёт черновик заявки.

    Args:
        db: Сессия БД.
        payload: Данные заявки.
        actor: Текущий пользователь.

    Returns:
        Созданная заявка.
    """
    from masterstvo48.domain.enums import UserRole
    if not actor.enterprise_id and actor.role not in {UserRole.MPIN_MANAGER, UserRole.MPIN_SPECIALIST, UserRole.ADMIN}:
        raise ValueError("Пользователь не привязан к организации.")

    enterprise_id = actor.enterprise_id
    specialist = await _resolve_specialist(db, payload=payload, enterprise_id=enterprise_id)

    # sequence
    max_id = (await db.execute(select(func.max(AwardApplication.id)))).scalar() or 0
    public_number = _next_public_number(max_id + 1 + 4000, payload.flow)

    app = AwardApplication(
        public_number=public_number,
        flow=payload.flow,
        status=ApplicationStatus.DRAFT,
        enterprise_id=enterprise_id,
        specialist_id=specialist.id if specialist else None,
        created_by_user_id=actor.id,
        award_type=payload.award_type,
        contest_nomination_id=payload.contest_nomination_id,
        petition_number=payload.petition_number,
        petition_date=payload.petition_date,
        achievements_text=payload.achievements_text,
        consent_pd=payload.consent_pd,
    )
    db.add(app)
    await db.flush()

    await _replace_tenure_records(
        db,
        application_id=app.id,
        specialist_id=app.specialist_id,
        records=payload.tenure_records,
    )

    db.add(StatusHistory(application_id=app.id, from_status=None, to_status=ApplicationStatus.DRAFT, changed_by_user_id=actor.id, comment="Создан черновик заявки."))
    await db.commit()
    reloaded = await _load_application(db, app.id)
    assert reloaded is not None
    return reloaded


async def update_application(
    db: AsyncSession,
    *,
    app_id: int,
    payload: ApplicationUpdate,
    actor: UserAccount,
) -> AwardApplication:
    """Обновляет черновик заявки.

    Args:
        db: Сессия БД.
        app_id: ID заявки.
        payload: Данные.
        actor: Пользователь.

    Returns:
        Обновлённая заявка.

    Raises:
        ValueError: Если редактирование недоступно.
    """
    app = await _load_application(db, app_id)
    if app is None:
        raise ValueError("Заявка не найдена.")
    from masterstvo48.domain.enums import UserRole
    if actor.enterprise_id and app.enterprise_id != actor.enterprise_id and actor.role not in {UserRole.ADMIN, UserRole.MPIN_MANAGER, UserRole.MPIN_SPECIALIST}:
        raise ValueError("Нет доступа к этой заявке.")
    if app.status not in {ApplicationStatus.DRAFT, ApplicationStatus.PRECHECK_FAILED, ApplicationStatus.RETURNED}:
        raise ValueError("Редактирование доступно только для черновика или заявки на доработке.")

    specialist = await _resolve_specialist(db, payload=payload, enterprise_id=app.enterprise_id)
    app.specialist_id = specialist.id if specialist else app.specialist_id
    app.award_type = payload.award_type
    app.contest_nomination_id = payload.contest_nomination_id
    app.petition_number = payload.petition_number
    app.petition_date = payload.petition_date
    app.achievements_text = payload.achievements_text
    app.consent_pd = payload.consent_pd
    await _replace_tenure_records(db, application_id=app.id, specialist_id=app.specialist_id, records=payload.tenure_records)
    await db.commit()
    reloaded = await _load_application(db, app.id)
    assert reloaded is not None
    return reloaded


async def precheck_application(db: AsyncSession, app_id: int) -> PrecheckResult:
    """Выполняет предпроверку заявки.

    Args:
        db: Сессия БД.
        app_id: ID заявки.

    Returns:
        Результат проверки.

    Raises:
        ValueError: Если заявка не найдена.
    """
    app = await _load_application(db, app_id)
    if app is None:
        raise ValueError("Заявка не найдена.")
    result = await _compute_precheck(db, app)
    # Сохраняем флаги
    app.quota_ok = result.quota_ok
    app.tenure_ok = result.tenure_ok
    app.interval_ok = result.interval_ok
    app.tenure_summary_years = result.tenure_years
    if not result.can_submit and app.status == ApplicationStatus.DRAFT:
        app.status = ApplicationStatus.PRECHECK_FAILED
        db.add(StatusHistory(application_id=app.id, from_status=ApplicationStatus.DRAFT, to_status=ApplicationStatus.PRECHECK_FAILED, comment="Предпроверка выявила замечания."))
    await db.commit()
    return result


async def submit_application(db: AsyncSession, *, app_id: int, actor: UserAccount) -> tuple[AwardApplication, PrecheckResult]:
    """Отправляет заявку в МПИН после предпроверки.

    Args:
        db: Сессия БД.
        app_id: ID заявки.
        actor: Пользователь.

    Returns:
        Заявка и результат проверки.

    Raises:
        ValueError: При невозможности отправки.
    """
    app = await _load_application(db, app_id)
    if app is None:
        raise ValueError("Заявка не найдена.")
    from masterstvo48.domain.enums import UserRole
    if actor.enterprise_id and app.enterprise_id != actor.enterprise_id and actor.role not in {UserRole.ADMIN, UserRole.MPIN_MANAGER, UserRole.MPIN_SPECIALIST}:
        raise ValueError("Нет доступа к этой заявке.")
    if app.status not in {ApplicationStatus.DRAFT, ApplicationStatus.PRECHECK_FAILED, ApplicationStatus.RETURNED}:
        raise ValueError("Отправить можно только черновик или заявку после доработки.")

    check = await _compute_precheck(db, app)
    app.quota_ok = check.quota_ok
    app.tenure_ok = check.tenure_ok
    app.interval_ok = check.interval_ok
    app.tenure_summary_years = check.tenure_years
    if not check.can_submit:
        app.status = ApplicationStatus.PRECHECK_FAILED
        db.add(StatusHistory(application_id=app.id, from_status=app.status, to_status=ApplicationStatus.PRECHECK_FAILED, changed_by_user_id=actor.id, comment="Отправка заблокирована: не пройдена предпроверка."))
        await db.commit()
        reloaded = await _load_application(db, app.id)
        assert reloaded is not None
        return reloaded, check

    from_status = app.status
    app.status = ApplicationStatus.SUBMITTED
    app.submitted_at = datetime.now(timezone.utc)
    db.add(StatusHistory(application_id=app.id, from_status=from_status, to_status=ApplicationStatus.SUBMITTED, changed_by_user_id=actor.id, comment="Заявка отправлена в МПИН."))

    # Если это награда и квота прошла — резервируем квоту (упрощённо)
    if app.flow == ApplicationFlow.AWARD and app.enterprise_id:
        ent = (await db.execute(select(Enterprise).where(Enterprise.id == app.enterprise_id))).scalar_one_or_none()
        if ent:
            ent.used_award_quota_current_year = min(ent.annual_award_quota, ent.used_award_quota_current_year + 1)

    await db.commit()
    reloaded = await _load_application(db, app_id)
    assert reloaded is not None
    return reloaded, check


async def change_status(
    db: AsyncSession,
    *,
    app_id: int,
    target: ApplicationStatus,
    actor: UserAccount,
    comment: str | None = None,
    act_number: str | None = None,
    act_date: date | None = None,
) -> AwardApplication:
    """Меняет статус заявки с проверкой перехода.

    Args:
        db: Сессия БД.
        app_id: ID заявки.
        target: Целевой статус.
        actor: Пользователь.
        comment: Комментарий.
        act_number: Номер акта (для финализации).
        act_date: Дата акта.

    Returns:
        Обновлённая заявка.

    Raises:
        ValueError: При недопустимом переходе.
    """
    app = await _load_application(db, app_id)
    if app is None:
        raise ValueError("Заявка не найдена.")
    assert_transition(app.flow, app.status, target)

    from_status = app.status
    app.status = target
    if comment:
        if target == ApplicationStatus.RETURNED:
            app.rejection_reason = comment
        # иначе просто пишем в историю
    if act_number:
        app.act_number = act_number
    if act_date:
        app.act_date = act_date

    db.add(StatusHistory(application_id=app.id, from_status=from_status, to_status=target, changed_by_user_id=actor.id, comment=comment))

    # При подписании акта — создаём запись в реестре
    if target == ApplicationStatus.ACT_SIGNED:
        existing = (await db.execute(select(AwardRegistryRecord).where(AwardRegistryRecord.application_id == app.id))).scalar_one_or_none()
        if existing is None:
            db.add(AwardRegistryRecord(
                application_id=app.id,
                specialist_id=app.specialist_id,
                enterprise_id=app.enterprise_id,
                award_type=app.award_type,
                act_number=app.act_number,
                act_date=app.act_date or date.today(),
            ))
        # Обновляем last_award_year у специалиста
        if app.specialist_id and app.award_type:
            spec = (await db.execute(select(Specialist).where(Specialist.id == app.specialist_id))).scalar_one_or_none()
            if spec:
                spec.last_award_year = (app.act_date or date.today()).year

    await db.commit()
    reloaded = await _load_application(db, app_id)
    assert reloaded is not None
    return reloaded


async def list_applications(
    db: AsyncSession,
    *,
    enterprise_id: int | None = None,
    flow: ApplicationFlow | None = None,
    status: ApplicationStatus | None = None,
    q: str | None = None,
    limit: int = 200,
) -> list[AwardApplication]:
    """Возвращает список заявок.

    Args:
        db: Сессия БД.
        enterprise_id: Фильтр по организации.
        flow: Фильтр по потоку.
        status: Фильтр по статусу.
        q: Поисковая строка.
        limit: Лимит.

    Returns:
        Список заявок.
    """
    stmt = (
        select(AwardApplication)
        .options(
            selectinload(AwardApplication.enterprise),
            selectinload(AwardApplication.specialist).selectinload(Specialist.profession),
            selectinload(AwardApplication.status_history),
        )
        .order_by(AwardApplication.updated_at.desc())
        .limit(limit)
    )
    if enterprise_id is not None:
        stmt = stmt.where(AwardApplication.enterprise_id == enterprise_id)
    if flow is not None:
        stmt = stmt.where(AwardApplication.flow == flow)
    if status is not None:
        stmt = stmt.where(AwardApplication.status == status)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.join(Specialist, Specialist.id == AwardApplication.specialist_id, isouter=True).where(
            (AwardApplication.public_number.ilike(like)) | (Specialist.full_name.ilike(like))
        )
    result = await db.execute(stmt)
    return list(result.scalars().unique().all())


async def get_application(db: AsyncSession, app_id: int) -> AwardApplication | None:
    """Возвращает заявку по ID.

    Args:
        db: Сессия БД.
        app_id: ID.

    Returns:
        Заявка или None.
    """
    return await _load_application(db, app_id)


def application_to_list_out(app: AwardApplication, nomination_title: str | None = None) -> ApplicationListOut:
    """Преобразует заявку в элемент списка.

    Args:
        app: Заявка.
        nomination_title: Название номинации (если известно).

    Returns:
        Схема списка.
    """
    specialist = app.specialist
    return ApplicationListOut(
        id=app.id,
        public_number=app.public_number,
        flow=app.flow,
        status=app.status,
        status_label=_status_label(app.status),
        enterprise_name=app.enterprise.full_name if app.enterprise else None,
        specialist_name=specialist.full_name if specialist else None,
        profession_title=specialist.profession.title if specialist and specialist.profession else None,
        award_type=app.award_type,
        award_type_label=_award_label(app.award_type),
        contest_nomination_title=nomination_title,
        created_at=app.created_at,
        updated_at=app.updated_at,
        submitted_at=app.submitted_at,
    )
