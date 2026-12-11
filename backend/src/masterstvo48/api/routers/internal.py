"""Роутер внутреннего контура (МПИН / комиссия / УпрГосслужбы)."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from masterstvo48.api.deps import DbSession, InternalManagers, InternalStaff
from masterstvo48.domain.enums import ApplicationFlow, ApplicationStatus, UserRole
from masterstvo48.domain.labels import ROLE_LABELS, STATUS_LABELS
from masterstvo48.domain.rules.quota import recommend_quota_by_headcount
from masterstvo48.models.award import AwardApplication, AwardRegistryRecord
from masterstvo48.models.contest import ContestEntry, ContestNomination, JuryScore
from masterstvo48.models.enterprise import Enterprise
from masterstvo48.models.specialist import Specialist
from masterstvo48.models.user import UserAccount
from masterstvo48.schemas.application import PrecheckResult, StatusChangeRequest
from masterstvo48.services.application_service import (
    application_to_out,
    change_status,
    get_application,
    list_applications,
    precheck_application,
)
from masterstvo48.services.rating_service import calculate_public_rating
from masterstvo48.ai.agent3_brief.chain import generate_candidate_brief
from masterstvo48.ai.agent1_tenure.graph import extract_tenure_from_text
from masterstvo48.ai.agent4_analytics.chain import generate_analytics_summary
from masterstvo48.integrations.sed_package import build_sed_package

router = APIRouter(prefix="/api/internal", tags=["internal"])


@router.get("/applications")
async def internal_applications(
    user: InternalStaff,
    db: DbSession,
    flow: ApplicationFlow | None = Query(default=None),
    status: ApplicationStatus | None = Query(default=None),
    q: str | None = Query(default=None),
) -> list[dict]:
    """Список заявок для внутреннего контура.

    Args:
        user: Сотрудник.
        db: Сессия БД.
        flow: Фильтр по потоку.
        status: Фильтр по статусу.
        q: Поиск.

    Returns:
        Список заявок.
    """
    apps = await list_applications(db, flow=flow, status=status, q=q)
    out = []
    for app in apps:
        out.append((await application_to_out(db, app)).model_dump(mode="json"))
    return out


@router.get("/applications/{app_id}")
async def internal_application_detail(app_id: int, user: InternalStaff, db: DbSession) -> dict:
    """Детальная карточка заявки.

    Args:
        app_id: ID.
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Заявка.
    """
    app = await get_application(db, app_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    return (await application_to_out(db, app)).model_dump(mode="json")


@router.post("/applications/{app_id}/precheck")
async def internal_precheck(app_id: int, user: InternalStaff, db: DbSession) -> PrecheckResult:
    """Пересчитать предпроверку заявки.

    Args:
        app_id: ID.
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Результат проверки.
    """
    try:
        return await precheck_application(db, app_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.patch("/applications/{app_id}/status")
async def internal_change_status(
    app_id: int,
    payload: StatusChangeRequest,
    user: InternalStaff,
    db: DbSession,
) -> dict:
    """Смена статуса заявки.

    Args:
        app_id: ID.
        payload: Новый статус и комментарий.
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Обновлённая заявка.
    """
    try:
        app = await change_status(
            db,
            app_id=app_id,
            target=payload.status,
            actor=user,
            comment=payload.comment,
            act_number=payload.act_number,
            act_date=payload.act_date,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return (await application_to_out(db, app)).model_dump(mode="json")


@router.post("/applications/{app_id}/brief")
async def internal_generate_brief(app_id: int, user: InternalStaff, db: DbSession) -> dict:
    """Генерирует краткое заключение по кандидату (Агент 3).

    Args:
        app_id: ID заявки.
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Обновлённая заявка с заключением.
    """
    app = await get_application(db, app_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    out = await application_to_out(db, app)
    brief = await generate_candidate_brief(out.model_dump(mode="json"))
    app.ai_brief_text = brief["text"]
    app.ai_brief_flags = brief["flags_json"]
    await db.commit()
    refreshed = await get_application(db, app_id)
    assert refreshed is not None
    return (await application_to_out(db, refreshed)).model_dump(mode="json")


@router.post("/applications/{app_id}/tenure/extract")
async def internal_extract_tenure(app_id: int, user: InternalStaff, db: DbSession) -> dict:
    """Извлекает/нормализует стаж по документам заявки (Агент 1).

    Args:
        app_id: ID заявки.
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Результат извлечения и обновлённая заявка.
    """
    app = await get_application(db, app_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    result = await extract_tenure_from_text(db, app)
    refreshed = await get_application(db, app_id)
    assert refreshed is not None
    out = await application_to_out(db, refreshed)
    return {"extraction": result, "application": out.model_dump(mode="json")}


@router.post("/applications/{app_id}/sed-export")
async def internal_sed_export(app_id: int, user: InternalStaff, db: DbSession) -> dict:
    """Формирует пакет выгрузки для СЭД «ДЕЛО».

    Args:
        app_id: ID заявки.
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Информация о пакете.
    """
    app = await get_application(db, app_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    out = await application_to_out(db, app)
    package = await build_sed_package(db, app=app, app_data=out.model_dump(mode="json"), actor=user)
    # Переводим в статус "Выгружено в СЭД", если переход допустим.
    refreshed = await get_application(db, app_id)
    assert refreshed is not None
    try:
        if refreshed.status != ApplicationStatus.SENT_TO_SED:
            refreshed = await change_status(
                db,
                app_id=app_id,
                target=ApplicationStatus.SENT_TO_SED,
                actor=user,
                comment="Сформирован пакет выгрузки для СЭД «ДЕЛО».",
            )
    except ValueError:
        # Если переход недопустим, пакет всё равно сформирован.
        refreshed = await get_application(db, app_id)
        assert refreshed is not None
    return {"package": package, "application": (await application_to_out(db, refreshed)).model_dump(mode="json")}


@router.get("/ratings")
async def internal_ratings(db: DbSession, profession: str | None = Query(default=None)) -> list[dict]:
    """Внутренний рейтинг специалистов (с компонентами).

    Args:
        db: Сессия БД.
        profession: Фильтр по профессии.

    Returns:
        Рейтинг.
    """
    return await calculate_public_rating(db, profession_title=profession)


@router.get("/enterprises")
async def internal_enterprises(user: InternalStaff, db: DbSession) -> list[dict]:
    """Список предприятий.

    Args:
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Предприятия.
    """
    rows = (await db.execute(select(Enterprise).order_by(Enterprise.full_name))).scalars().all()
    result = []
    for e in rows:
        result.append(
            {
                "id": e.id,
                "org_type": e.org_type,
                "full_name": e.full_name,
                "short_name": e.short_name,
                "inn": e.inn,
                "ogrn": e.ogrn,
                "okved": e.okved,
                "headcount_staff": e.headcount_staff,
                "annual_award_quota": e.annual_award_quota,
                "used_award_quota_current_year": e.used_award_quota_current_year,
                "remaining_quota": max(e.annual_award_quota - e.used_award_quota_current_year, 0),
                "recommended_quota": recommend_quota_by_headcount(e.headcount_staff),
                "address": e.address,
                "contact_person": e.contact_person,
                "contact_email": e.contact_email,
                "contact_phone": e.contact_phone,
            }
        )
    return result


@router.put("/enterprises/{enterprise_id}")
async def update_enterprise(enterprise_id: int, payload: dict, user: InternalManagers, db: DbSession) -> dict:
    """Обновляет карточку предприятия (в т.ч. квоту).

    Args:
        enterprise_id: ID.
        payload: Поля для обновления.
        user: Руководитель/специалист МПИН.
        db: Сессия БД.

    Returns:
        Обновлённое предприятие.
    """
    ent = (await db.execute(select(Enterprise).where(Enterprise.id == enterprise_id))).scalar_one_or_none()
    if ent is None:
        raise HTTPException(status_code=404, detail="Предприятие не найдено.")
    for field in ["org_type", "full_name", "short_name", "inn", "ogrn", "okved", "address", "contact_person", "contact_email", "contact_phone"]:
        if field in payload and payload[field] is not None:
            setattr(ent, field, payload[field])
    for field in ["headcount_staff", "annual_award_quota", "used_award_quota_current_year"]:
        if field in payload and payload[field] is not None:
            setattr(ent, field, int(payload[field]))
    await db.commit()
    await db.refresh(ent)
    return {"id": ent.id, "full_name": ent.full_name, "annual_award_quota": ent.annual_award_quota}


@router.get("/dashboard")
async def dashboard(user: InternalStaff, db: DbSession) -> dict:
    """Сводка для мониторинга.

    Args:
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Метрики.
    """
    total = (await db.execute(select(func.count()).select_from(AwardApplication))).scalar_one()
    by_status_rows = (await db.execute(select(AwardApplication.status, func.count()).group_by(AwardApplication.status))).all()
    by_flow_rows = (await db.execute(select(AwardApplication.flow, func.count()).group_by(AwardApplication.flow))).all()
    registry_count = (await db.execute(select(func.count()).select_from(AwardRegistryRecord))).scalar_one()
    enterprises_count = (await db.execute(select(func.count()).select_from(Enterprise))).scalar_one()

    by_status = {str(status.value): count for status, count in by_status_rows}
    by_flow = {str(flow.value): count for flow, count in by_flow_rows}

    # Среднее время по завершённым (грубая оценка)
    return {
        "total_applications": total,
        "by_status": by_status,
        "by_flow": by_flow,
        "registry_count": registry_count,
        "enterprises_count": enterprises_count,
        "labels": {k: STATUS_LABELS.get(ApplicationStatus(k), k) for k in by_status.keys()},
    }


@router.get("/registry")
async def registry(user: InternalStaff, db: DbSession) -> list[dict]:
    """Реестр награждённых.

    Args:
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Записи реестра.
    """
    rows = (
        await db.execute(
            select(AwardRegistryRecord)
            .order_by(AwardRegistryRecord.act_date.desc().nullslast(), AwardRegistryRecord.id.desc())
        )
    ).scalars().all()

    result = []
    for r in rows:
        specialist = (await db.execute(select(Specialist).options(selectinload(Specialist.profession), selectinload(Specialist.enterprise)).where(Specialist.id == r.specialist_id))).scalar_one_or_none() if r.specialist_id else None
        enterprise = (await db.execute(select(Enterprise).where(Enterprise.id == r.enterprise_id))).scalar_one_or_none() if r.enterprise_id else None
        result.append({
            "id": r.id,
            "application_id": r.application_id,
            "specialist_name": specialist.full_name if specialist else None,
            "profession": specialist.profession.title if specialist and specialist.profession else None,
            "enterprise_name": enterprise.full_name if enterprise else None,
            "award_type": r.award_type.value if r.award_type else None,
            "act_number": r.act_number,
            "act_date": r.act_date.isoformat() if r.act_date else None,
        })
    return result


@router.get("/users")
async def list_users(user: InternalManagers, db: DbSession) -> list[dict]:
    """Список пользователей (для администрирования).

    Args:
        user: Менеджер/админ.
        db: Сессия БД.

    Returns:
        Пользователи.
    """
    rows = (await db.execute(select(UserAccount).options(selectinload(UserAccount.enterprise)).order_by(UserAccount.created_at.desc()))).scalars().all()
    return [
        {
            "id": u.id,
            "login": u.login,
            "full_name": u.full_name,
            "role": u.role.value,
            "role_label": ROLE_LABELS.get(u.role, u.role.value),
            "enterprise_name": u.enterprise.full_name if u.enterprise else None,
            "is_active": u.is_active,
            "is_approved": u.is_approved,
        }
        for u in rows
    ]


@router.patch("/users/{user_id}/approve")
async def approve_user(user_id: int, user: InternalManagers, db: DbSession) -> dict:
    """Подтверждает доступ пользователя.

    Args:
        user_id: ID пользователя.
        user: Менеджер.
        db: Сессия БД.

    Returns:
        Результат.
    """
    target = (await db.execute(select(UserAccount).where(UserAccount.id == user_id))).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=404, detail="Пользователь не найден.")
    target.is_approved = True
    target.is_active = True
    await db.commit()
    return {"ok": True}


@router.get("/nominations")
async def internal_nominations(db: DbSession) -> list[dict]:
    """Список номинаций конкурса.

    Args:
        db: Сессия БД.

    Returns:
        Номинации.
    """
    rows = (await db.execute(select(ContestNomination).options(selectinload(ContestNomination.profession)).order_by(ContestNomination.contest_year.desc(), ContestNomination.title))).scalars().all()
    return [
        {
            "id": n.id,
            "title": n.title,
            "profession": n.profession.title if n.profession else None,
            "contest_year": n.contest_year,
            "venue": n.venue,
            "deadline_date": n.deadline_date.isoformat() if n.deadline_date else None,
            "status": n.status.value,
        }
        for n in rows
    ]

@router.get("/analytics")
async def internal_analytics(user: InternalStaff, db: DbSession) -> dict:
    """Кадровая аналитика (Агент 4).

    Args:
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Аналитическая сводка.
    """
    return await generate_analytics_summary(db)

