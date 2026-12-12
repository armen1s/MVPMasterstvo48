"""Роутер внутреннего контура (МПИН / комиссия / УпрГосслужбы)."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, File, HTTPException, Query, UploadFile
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
from masterstvo48.integrations.storage import resolve_storage_path
from masterstvo48.models.document import StoredFile
from fastapi.responses import FileResponse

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



@router.post("/enterprises/import")
async def import_enterprises(user: InternalManagers, db: DbSession, file: UploadFile = File(...)) -> dict:
    """Импорт предприятий из CSV/XLSX.

    Args:
        file: Загруженный файл CSV или XLSX.
        user: Руководитель/специалист МПИН.
        db: Сессия БД.

    Returns:
        Результат импорта.
    """
    from fastapi import UploadFile as _UploadFile
    filename = (file.filename or "").lower()
    content = await file.read()
    rows: list[dict[str, str]] = []

    def norm_key(k: str) -> str:
        k = (k or "").strip().lower().replace("\ufeff", "")
        aliases = {
            "наименование": "full_name",
            "полное наименование": "full_name",
            "полное_наименование": "full_name",
            "full_name": "full_name",
            "name": "full_name",
            "краткое наименование": "short_name",
            "краткое_наименование": "short_name",
            "short_name": "short_name",
            "инн": "inn",
            "inn": "inn",
            "огрн": "ogrn",
            "ogrn": "ogrn",
            "оквэд": "okved",
            "okved": "okved",
            "адрес": "address",
            "address": "address",
            "штат": "headcount_staff",
            "численность": "headcount_staff",
            "headcount": "headcount_staff",
            "headcount_staff": "headcount_staff",
            "квота": "annual_award_quota",
            "annual_award_quota": "annual_award_quota",
            "использовано": "used_award_quota_current_year",
            "used_award_quota_current_year": "used_award_quota_current_year",
            "контактное лицо": "contact_person",
            "contact_person": "contact_person",
            "email": "contact_email",
            "e-mail": "contact_email",
            "contact_email": "contact_email",
            "телефон": "contact_phone",
            "contact_phone": "contact_phone",
        }
        return aliases.get(k, k)

    if filename.endswith(".xlsx"):
        import io
        from openpyxl import load_workbook
        wb = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        ws = wb.active
        headers: list[str] = []
        for i, row in enumerate(ws.iter_rows(values_only=True)):
            values = ["" if v is None else str(v).strip() for v in row]
            if i == 0:
                headers = [norm_key(v) for v in values]
                continue
            if not any(values):
                continue
            rows.append({headers[j]: values[j] for j in range(min(len(headers), len(values)))})
    elif filename.endswith(".csv"):
        import csv
        import io
        text = None
        for enc in ("utf-8-sig", "utf-8", "cp1251"):
            try:
                text = content.decode(enc)
                break
            except Exception:
                continue
        if text is None:
            text = content.decode("utf-8", errors="ignore")
        # detect delimiter
        sample = text[:2000]
        delimiter = ";" if sample.count(";") >= sample.count(",") else ","
        reader = csv.DictReader(io.StringIO(text), delimiter=delimiter)
        for row in reader:
            rows.append({norm_key(k): (v or "").strip() for k, v in row.items()})
    else:
        raise HTTPException(status_code=400, detail="Поддерживаются файлы CSV или XLSX.")

    created = 0
    updated = 0
    skipped = 0
    for row in rows:
        full_name = (row.get("full_name") or "").strip()
        inn = (row.get("inn") or "").strip() or None
        if not full_name and not inn:
            skipped += 1
            continue
        existing = None
        if inn:
            existing = (await db.execute(select(Enterprise).where(Enterprise.inn == inn))).scalar_one_or_none()
        if existing is None and full_name:
            existing = (await db.execute(select(Enterprise).where(Enterprise.full_name == full_name))).scalar_one_or_none()
        if existing is None:
            existing = Enterprise(full_name=full_name or f"Предприятие ИНН {inn}", inn=inn)
            db.add(existing)
            created += 1
        else:
            updated += 1
        existing.full_name = full_name or existing.full_name
        existing.short_name = (row.get("short_name") or "").strip() or existing.short_name
        existing.inn = inn or existing.inn
        existing.ogrn = (row.get("ogrn") or "").strip() or existing.ogrn
        existing.okved = (row.get("okved") or "").strip() or existing.okved
        existing.address = (row.get("address") or "").strip() or existing.address
        existing.contact_person = (row.get("contact_person") or "").strip() or existing.contact_person
        existing.contact_email = (row.get("contact_email") or "").strip() or existing.contact_email
        existing.contact_phone = (row.get("contact_phone") or "").strip() or existing.contact_phone
        def _int(name: str, default: int | None = None) -> int | None:
            v = (row.get(name) or "").strip().replace(" ", "")
            if v == "":
                return default
            try:
                return int(float(v))
            except Exception:
                return default
        hs = _int("headcount_staff")
        if hs is not None:
            existing.headcount_staff = hs
        q = _int("annual_award_quota")
        if q is not None:
            existing.annual_award_quota = q
        u = _int("used_award_quota_current_year")
        if u is not None:
            existing.used_award_quota_current_year = u

    await db.commit()
    return {"created": created, "updated": updated, "skipped": skipped, "total_rows": len(rows)}
@router.post("/enterprises")
async def create_enterprise(payload: dict, user: InternalManagers, db: DbSession) -> dict:
    """Создаёт предприятие.

    Args:
        payload: Поля предприятия.
        user: Руководитель/специалист МПИН.
        db: Сессия БД.

    Returns:
        Созданное предприятие.
    """
    ent = Enterprise(
        org_type=str(payload.get("org_type") or "enterprise"),
        full_name=str(payload.get("full_name") or "").strip() or "Новое предприятие",
        short_name=(str(payload.get("short_name") or "").strip() or None),
        inn=(str(payload.get("inn") or "").strip() or None),
        ogrn=(str(payload.get("ogrn") or "").strip() or None),
        okved=(str(payload.get("okved") or "").strip() or None),
        address=(str(payload.get("address") or "").strip() or None),
        contact_person=(str(payload.get("contact_person") or "").strip() or None),
        contact_email=(str(payload.get("contact_email") or "").strip() or None),
        contact_phone=(str(payload.get("contact_phone") or "").strip() or None),
        headcount_staff=int(payload.get("headcount_staff") or 0),
        annual_award_quota=int(payload.get("annual_award_quota") or 0),
        used_award_quota_current_year=int(payload.get("used_award_quota_current_year") or 0),
    )
    db.add(ent)
    await db.commit()
    await db.refresh(ent)
    return {"id": ent.id, "full_name": ent.full_name}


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

    by_status_map = {str(status.value): count for status, count in by_status_rows}
    by_flow = {str(flow.value): count for flow, count in by_flow_rows}

    # Свод по предприятиям (количество заявок)
    ent_rows = (
        await db.execute(
            select(Enterprise.short_name, Enterprise.full_name, func.count(AwardApplication.id))
            .join(AwardApplication, AwardApplication.enterprise_id == Enterprise.id)
            .group_by(Enterprise.id, Enterprise.short_name, Enterprise.full_name)
            .order_by(func.count(AwardApplication.id).desc())
        )
    ).all()
    by_enterprise = [
        {"enterprise_name": (short or full or "—"), "count": count}
        for short, full, count in ent_rows
    ]

    def _sum(*codes: str) -> int:
        return sum(int(by_status_map.get(code, 0)) for code in codes)

    in_review = _sum("SUBMITTED", "UNDER_REVIEW", "NEEDS_INFO")
    in_sed = _sum("APPROVED_FOR_SED", "SENT_TO_SED")
    signed = _sum("ACT_SIGNED", "REGISTERED")
    returned = _sum("RETURNED")
    awarded = signed

    status_list = [
        {
            "status": code,
            "label": STATUS_LABELS.get(ApplicationStatus(code), code),
            "count": count,
        }
        for code, count in by_status_map.items()
    ]
    status_list.sort(key=lambda x: x["count"], reverse=True)

    # По типам наград
    from masterstvo48.domain.enums import AwardType
    from masterstvo48.domain.labels import AWARD_TYPE_LABELS
    award_rows = (
        await db.execute(
            select(AwardApplication.award_type, func.count())
            .where(AwardApplication.award_type.is_not(None))
            .group_by(AwardApplication.award_type)
        )
    ).all()
    by_award_type = [
        {"award_type": at.value, "label": AWARD_TYPE_LABELS.get(at, at.value), "count": count}
        for at, count in award_rows
    ]
    by_award_type.sort(key=lambda x: x["count"], reverse=True)

    # План по квотам
    quota_rows = (
        await db.execute(
            select(
                Enterprise.short_name,
                Enterprise.full_name,
                Enterprise.headcount_staff,
                Enterprise.annual_award_quota,
                Enterprise.used_award_quota_current_year,
            ).order_by(Enterprise.full_name)
        )
    ).all()
    quota_plan = [
        {
            "enterprise_name": short or full or "—",
            "headcount_staff": headcount,
            "annual_award_quota": quota,
            "used_award_quota_current_year": used,
            "remaining_quota": max((quota or 0) - (used or 0), 0),
        }
        for short, full, headcount, quota, used in quota_rows
    ]

    return {
        "total_applications": total,
        "by_status": status_list,
        "by_status_map": by_status_map,
        "by_flow": by_flow,
        "by_enterprise": by_enterprise,
        "by_award_type": by_award_type,
        "quota_plan": quota_plan,
        "registry_count": registry_count,
        "enterprises_count": enterprises_count,
        "in_review": in_review,
        "in_sed": in_sed,
        "signed": signed,
        "returned": returned,
        "awarded": awarded,
        "labels": {k: STATUS_LABELS.get(ApplicationStatus(k), k) for k in by_status_map.keys()},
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
        app = (await db.execute(select(AwardApplication).where(AwardApplication.id == r.application_id))).scalar_one_or_none() if r.application_id else None
        award_type_label = None
        if r.award_type:
            from masterstvo48.domain.labels import AWARD_TYPE_LABELS
            award_type_label = AWARD_TYPE_LABELS.get(r.award_type, r.award_type.value)
        result.append({
            "id": r.id,
            "application_id": r.application_id,
            "public_number": app.public_number if app else None,
            "specialist_name": specialist.full_name if specialist else None,
            "profession": specialist.profession.title if specialist and specialist.profession else None,
            "enterprise_name": (enterprise.short_name or enterprise.full_name) if enterprise else None,
            "award_type": r.award_type.value if r.award_type else None,
            "award_type_label": award_type_label,
            "act_number": r.act_number,
            "act_date": r.act_date.isoformat() if r.act_date else None,
            "award_year": r.act_date.year if r.act_date else (r.created_at.year if r.created_at else None),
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



@router.get("/files/{file_id}")
async def download_internal_file(file_id: int, user: InternalStaff, db: DbSession):
    """Скачивание/просмотр файла заявки (внутренний контур).

    Args:
        file_id: ID файла.
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        Файл.
    """
    row = (await db.execute(select(StoredFile).where(StoredFile.id == file_id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Файл не найден.")
    path = resolve_storage_path(row.storage_key)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Файл отсутствует в хранилище.")
    return FileResponse(path=str(path), filename=row.original_name, media_type=row.content_type or "application/octet-stream")


@router.get("/applications/{app_id}/extract")
async def download_internal_extract(app_id: int, user: InternalStaff, db: DbSession):
    """Формирует и отдаёт выписку по заявке (PDF).

    Args:
        app_id: ID заявки.
        user: Сотрудник.
        db: Сессия БД.

    Returns:
        PDF-файл.
    """
    app = await get_application(db, app_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    from masterstvo48.services.document_service import build_application_extract_pdf
    out = await application_to_out(db, app)
    pdf_path, filename = build_application_extract_pdf(out.model_dump(mode="json"))
    return FileResponse(path=str(pdf_path), filename=filename, media_type="application/pdf")


# --- Интеграции и привязка учётных записей ---

@router.get("/integrations")
async def list_integrations(user: InternalManagers, db: DbSession) -> list[dict]:
    """Список настроек интеграций.

    Args:
        user: Руководитель/специалист МПИН.
        db: Сессия БД.

    Returns:
        Настройки интеграций.
    """
    from masterstvo48.models.integration import IntegrationSetting

    defaults = [
        ("sfr", "СФР / СТД-Р (сведения о стаже)"),
        ("sed", "СЭД «ДЕЛО» (выгрузка документов)"),
        ("onec", "1С:ЗУП / Кадры (кадровые данные)"),
        ("email", "Почтовые уведомления"),
    ]
    existing = {(r.key): r for r in (await db.execute(select(IntegrationSetting))).scalars().all()}
    changed = False
    for key, name in defaults:
        if key not in existing:
            row = IntegrationSetting(key=key, name=name, enabled=False)
            db.add(row)
            existing[key] = row
            changed = True
    if changed:
        await db.commit()
        for row in existing.values():
            await db.refresh(row)

    rows = list(existing.values())
    rows.sort(key=lambda r: r.id)
    return [
        {
            "id": r.id,
            "key": r.key,
            "name": r.name,
            "enabled": r.enabled,
            "endpoint_url": r.endpoint_url,
            "auth_type": r.auth_type,
            "settings_json": r.settings_json,
            "updated_at": r.updated_at.isoformat() if r.updated_at else None,
        }
        for r in rows
    ]


@router.put("/integrations/{key}")
async def upsert_integration(key: str, payload: dict, user: InternalManagers, db: DbSession) -> dict:
    """Создаёт/обновляет настройку интеграции.

    Args:
        key: Ключ интеграции.
        payload: Поля.
        user: Руководитель/специалист МПИН.
        db: Сессия БД.

    Returns:
        Настройка.
    """
    from masterstvo48.models.integration import IntegrationSetting

    row = (await db.execute(select(IntegrationSetting).where(IntegrationSetting.key == key))).scalar_one_or_none()
    if row is None:
        row = IntegrationSetting(key=key, name=str(payload.get("name") or key))
        db.add(row)
    if "name" in payload and payload["name"]:
        row.name = str(payload["name"])
    if "enabled" in payload:
        row.enabled = bool(payload["enabled"])
    if "endpoint_url" in payload:
        row.endpoint_url = (str(payload["endpoint_url"]).strip() or None)
    if "auth_type" in payload:
        row.auth_type = (str(payload["auth_type"]).strip() or None)
    if "settings_json" in payload:
        row.settings_json = payload["settings_json"]
    await db.commit()
    await db.refresh(row)
    return {"id": row.id, "key": row.key, "name": row.name, "enabled": row.enabled, "endpoint_url": row.endpoint_url, "auth_type": row.auth_type, "settings_json": row.settings_json}


@router.get("/account-links")
async def list_account_links(user: InternalManagers, db: DbSession) -> list[dict]:
    """Список запросов на привязку учётных записей.

    Args:
        user: Руководитель/специалист МПИН.
        db: Сессия БД.

    Returns:
        Запросы.
    """
    from masterstvo48.models.integration import AccountLinkRequest

    rows = (await db.execute(select(AccountLinkRequest).order_by(AccountLinkRequest.created_at.desc()))).scalars().all()
    result = []
    for r in rows:
        ent = (await db.execute(select(Enterprise).where(Enterprise.id == r.enterprise_id))).scalar_one_or_none() if r.enterprise_id else None
        result.append({
            "id": r.id,
            "enterprise_id": r.enterprise_id,
            "enterprise_name": ent.full_name if ent else None,
            "full_name": r.full_name,
            "login": r.login,
            "email": r.email,
            "status": r.status,
            "comment": r.comment,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "processed_at": r.processed_at.isoformat() if r.processed_at else None,
        })
    return result


@router.post("/account-links")
async def create_account_link(payload: dict, user: InternalManagers, db: DbSession) -> dict:
    """Создаёт запрос на привязку учётной записи.

    Args:
        payload: Данные запроса.
        user: Руководитель/специалист МПИН.
        db: Сессия БД.

    Returns:
        Созданный запрос.
    """
    from masterstvo48.models.integration import AccountLinkRequest

    row = AccountLinkRequest(
        enterprise_id=payload.get("enterprise_id"),
        full_name=str(payload.get("full_name") or "").strip() or "Пользователь",
        login=(str(payload.get("login") or "").strip() or None),
        email=(str(payload.get("email") or "").strip() or None),
        status="PENDING",
        comment=(str(payload.get("comment") or "").strip() or None),
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return {"id": row.id, "status": row.status}


@router.patch("/account-links/{link_id}")
async def update_account_link(link_id: int, payload: dict, user: InternalManagers, db: DbSession) -> dict:
    """Обновляет статус запроса на привязку.

    Args:
        link_id: ID запроса.
        payload: Новый статус.
        user: Руководитель/специалист МПИН.
        db: Сессия БД.

    Returns:
        Обновлённый запрос.
    """
    from masterstvo48.models.integration import AccountLinkRequest
    from datetime import datetime as _dt

    row = (await db.execute(select(AccountLinkRequest).where(AccountLinkRequest.id == link_id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Запрос не найден.")
    status = str(payload.get("status") or "").upper()
    if status not in {"PENDING", "APPROVED", "REJECTED"}:
        raise HTTPException(status_code=400, detail="Недопустимый статус.")
    row.status = status
    if "comment" in payload:
        row.comment = (str(payload.get("comment") or "").strip() or None)
    row.processed_at = _dt.utcnow() if status in {"APPROVED", "REJECTED"} else None
    await db.commit()
    await db.refresh(row)
    return {"id": row.id, "status": row.status}
