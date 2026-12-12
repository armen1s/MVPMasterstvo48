"""Роутер внешнего личного кабинета заявителя."""

from __future__ import annotations

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from masterstvo48.api.deps import DbSession, ExternalApplicant
from masterstvo48.domain.enums import ContestStatus, DocumentType
from masterstvo48.domain.labels import CONTEST_STATUS_LABELS
from masterstvo48.domain.rules.quota import check_quota, recommend_quota_by_headcount
from masterstvo48.models.contest import ContestNomination
from masterstvo48.models.document import StoredFile
from masterstvo48.models.enterprise import Enterprise
from masterstvo48.models.specialist import Specialist
from masterstvo48.schemas.application import ApplicationCreate, ApplicationOut, ApplicationUpdate, PrecheckResult
from masterstvo48.services.application_service import (
    application_to_out,
    create_application,
    get_application,
    list_applications,
    precheck_application,
    submit_application,
    update_application,
)
from masterstvo48.services.rating_service import calculate_public_rating
from masterstvo48.integrations.storage import resolve_storage_path, save_upload
from fastapi.responses import FileResponse

router = APIRouter(prefix="/api/cabinet", tags=["cabinet"])


@router.get("/profile")
async def my_profile(user: ExternalApplicant, db: DbSession) -> dict:
    """Профиль организации заявителя.

    Args:
        user: Текущий пользователь.
        db: Сессия БД.

    Returns:
        Данные профиля и квоты.
    """
    if not user.enterprise_id:
        return {"user": {"full_name": user.full_name, "login": user.login}, "enterprise": None}
    ent = (await db.execute(select(Enterprise).where(Enterprise.id == user.enterprise_id))).scalar_one_or_none()
    if ent is None:
        return {"user": {"full_name": user.full_name, "login": user.login}, "enterprise": None}
    quota = check_quota(ent.annual_award_quota, ent.used_award_quota_current_year)
    return {
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "login": user.login,
            "role": user.role.value,
        },
        "enterprise": {
            "id": ent.id,
            "full_name": ent.full_name,
            "short_name": ent.short_name,
            "inn": ent.inn,
            "ogrn": ent.ogrn,
            "okved": ent.okved,
            "headcount_staff": ent.headcount_staff,
            "annual_award_quota": ent.annual_award_quota,
            "used_award_quota_current_year": ent.used_award_quota_current_year,
            "remaining_quota": quota.remaining_quota,
            "recommended_quota": recommend_quota_by_headcount(ent.headcount_staff),
            "address": ent.address,
            "contact_person": ent.contact_person,
            "contact_email": ent.contact_email,
            "contact_phone": ent.contact_phone,
        },
    }


@router.get("/applications")
async def my_applications(user: ExternalApplicant, db: DbSession) -> list[dict]:
    """Список заявок организации.

    Args:
        user: Текущий пользователь.
        db: Сессия БД.

    Returns:
        Список заявок.
    """
    apps = await list_applications(db, enterprise_id=user.enterprise_id)
    result = []
    for app in apps:
        out = await application_to_out(db, app)
        result.append(out.model_dump(mode="json"))
    return result


@router.post("/applications", status_code=status.HTTP_201_CREATED)
async def create_my_application(payload: ApplicationCreate, user: ExternalApplicant, db: DbSession) -> dict:
    """Создаёт черновик заявки.

    Args:
        payload: Данные заявки.
        user: Пользователь.
        db: Сессия БД.

    Returns:
        Созданная заявка.
    """
    try:
        app = await create_application(db, payload=payload, actor=user)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    out = await application_to_out(db, app)
    return out.model_dump(mode="json")


@router.get("/applications/{app_id}")
async def get_my_application(app_id: int, user: ExternalApplicant, db: DbSession) -> dict:
    """Возвращает заявку организации.

    Args:
        app_id: ID заявки.
        user: Пользователь.
        db: Сессия БД.

    Returns:
        Заявка.
    """
    app = await get_application(db, app_id)
    if app is None or (user.enterprise_id and app.enterprise_id != user.enterprise_id):
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    out = await application_to_out(db, app)
    return out.model_dump(mode="json")


@router.put("/applications/{app_id}")
async def update_my_application(app_id: int, payload: ApplicationUpdate, user: ExternalApplicant, db: DbSession) -> dict:
    """Обновляет черновик заявки.

    Args:
        app_id: ID.
        payload: Данные.
        user: Пользователь.
        db: Сессия БД.

    Returns:
        Обновлённая заявка.
    """
    try:
        app = await update_application(db, app_id=app_id, payload=payload, actor=user)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    out = await application_to_out(db, app)
    return out.model_dump(mode="json")


@router.post("/applications/{app_id}/precheck")
async def precheck_my_application(app_id: int, user: ExternalApplicant, db: DbSession) -> PrecheckResult:
    """Предпроверка заявки.

    Args:
        app_id: ID.
        user: Пользователь.
        db: Сессия БД.

    Returns:
        Результат предпроверки.
    """
    app = await get_application(db, app_id)
    if app is None or (user.enterprise_id and app.enterprise_id != user.enterprise_id):
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    try:
        return await precheck_application(db, app_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/applications/{app_id}/submit")
async def submit_my_application(app_id: int, user: ExternalApplicant, db: DbSession) -> dict:
    """Отправляет заявку в МПИН.

    Args:
        app_id: ID.
        user: Пользователь.
        db: Сессия БД.

    Returns:
        Заявка и результат проверки.
    """
    try:
        app, check = await submit_application(db, app_id=app_id, actor=user)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    out = await application_to_out(db, app)
    return {"application": out.model_dump(mode="json"), "precheck": check.model_dump(mode="json")}


@router.post("/applications/{app_id}/files", status_code=status.HTTP_201_CREATED)
async def upload_file(
    app_id: int,
    user: ExternalApplicant,
    db: DbSession,
    file: UploadFile = File(...),
    doc_type: DocumentType = Form(default=DocumentType.OTHER),
) -> dict:
    """Загружает файл в заявку.

    Args:
        app_id: ID заявки.
        user: Пользователь.
        db: Сессия БД.
        file: Файл.
        doc_type: Тип документа.

    Returns:
        Метаданные файла.
    """
    app = await get_application(db, app_id)
    if app is None or (user.enterprise_id and app.enterprise_id != user.enterprise_id):
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    stored = await save_upload(file, subdir=f"applications/{app_id}")
    row = StoredFile(
        application_id=app_id,
        specialist_id=app.specialist_id,
        doc_type=doc_type,
        original_name=file.filename or "document",
        storage_key=stored["key"],
        content_type=file.content_type,
        size_bytes=stored["size_bytes"],
        uploaded_by_user_id=user.id,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return {
        "id": row.id,
        "doc_type": row.doc_type.value,
        "original_name": row.original_name,
        "content_type": row.content_type,
        "size_bytes": row.size_bytes,
    }


@router.get("/specialists")
async def my_specialists(user: ExternalApplicant, db: DbSession) -> list[dict]:
    """Список специалистов организации (для предзаполнения).

    Args:
        user: Пользователь.
        db: Сессия БД.

    Returns:
        Список специалистов.
    """
    if not user.enterprise_id:
        return []
    rows = (
        await db.execute(
            select(Specialist)
            .options(selectinload(Specialist.profession))
            .where(Specialist.enterprise_id == user.enterprise_id)
            .order_by(Specialist.full_name)
        )
    ).scalars().all()
    return [
        {
            "id": s.id,
            "full_name": s.full_name,
            "birth_date": s.birth_date.isoformat() if s.birth_date else None,
            "profession": s.profession.title if s.profession else None,
            "qualification_grade": s.qualification_grade,
            "position_title": s.position_title,
            "is_mentor": s.is_mentor,
            "apprentices_count": s.apprentices_count,
            "last_award_year": s.last_award_year,
        }
        for s in rows
    ]


@router.get("/nominations")
async def open_nominations(db: DbSession) -> list[dict]:
    """Список открытых номинаций конкурса.

    Args:
        db: Сессия БД.

    Returns:
        Номинации.
    """
    rows = (
        await db.execute(
            select(ContestNomination)
            .options(selectinload(ContestNomination.profession))
            .where(ContestNomination.status.in_([ContestStatus.OPEN, ContestStatus.JURY]))
            .order_by(ContestNomination.title)
        )
    ).scalars().all()
    return [
        {
            "id": n.id,
            "title": n.title,
            "profession": n.profession.title if n.profession else n.title,
            "status": n.status.value,
            "status_label": CONTEST_STATUS_LABELS.get(n.status, n.status.value),
            "deadline_date": n.deadline_date.isoformat() if n.deadline_date else None,
        }
        for n in rows
    ]


@router.post("/applications/preview-pdf")
async def preview_application_pdf(payload: dict, user: ExternalApplicant, db: DbSession):
    """Формирует PDF-предпросмотр представления по введённым данным.

    Args:
        payload: Данные формы.
        user: Пользователь.
        db: Сессия БД.

    Returns:
        PDF-файл.
    """
    from masterstvo48.services.document_service import build_application_extract_pdf

    data = dict(payload)
    if user.enterprise_id:
        ent = (await db.execute(select(Enterprise).where(Enterprise.id == user.enterprise_id))).scalar_one_or_none()
        if ent:
            data.setdefault("enterprise_name", ent.short_name or ent.full_name)
    spec_id = data.get("specialist_id")
    if spec_id:
        spec = (await db.execute(select(Specialist).options(selectinload(Specialist.profession)).where(Specialist.id == int(spec_id)))).scalar_one_or_none()
        if spec:
            data.setdefault("specialist_name", spec.full_name)
            if spec.profession:
                data.setdefault("profession_title", spec.profession.title)
    data.setdefault("specialist_name", data.get("full_name"))
    data.setdefault("profession_title", data.get("profession"))
    data.setdefault("status_label", "Черновик (предпросмотр)")
    data.setdefault("public_number", "Черновик")
    data.setdefault("consent_pd", bool(data.get("consent_pd")))
    pdf_path, filename = build_application_extract_pdf(data)
    return FileResponse(path=str(pdf_path), filename="predstavlenie-predprosmotr.pdf", media_type="application/pdf")


@router.get("/rating")
async def cabinet_rating(db: DbSession, profession: str | None = None) -> list[dict]:
    """Рейтинг специалистов (вид из кабинета).

    Args:
        db: Сессия БД.
        profession: Фильтр по профессии.

    Returns:
        Рейтинг.
    """
    return await calculate_public_rating(db, profession_title=profession)


@router.get("/files/{file_id}")
async def download_my_file(file_id: int, user: ExternalApplicant, db: DbSession):
    """Скачивание/просмотр файла заявки организации.

    Args:
        file_id: ID файла.
        user: Пользователь.
        db: Сессия БД.

    Returns:
        Файл.
    """
    row = (await db.execute(select(StoredFile).where(StoredFile.id == file_id))).scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Файл не найден.")
    if row.application_id:
        app = await get_application(db, row.application_id)
        if app is None or app.enterprise_id != user.enterprise_id:
            raise HTTPException(status_code=403, detail="Нет доступа к файлу.")
    path = resolve_storage_path(row.storage_key)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Файл отсутствует в хранилище.")
    return FileResponse(path=str(path), filename=row.original_name, media_type=row.content_type or "application/octet-stream")


@router.get("/applications/{app_id}/extract")
async def download_my_extract(app_id: int, user: ExternalApplicant, db: DbSession):
    """Формирует и отдаёт выписку/представление по заявке (PDF).

    Args:
        app_id: ID заявки.
        user: Пользователь.
        db: Сессия БД.

    Returns:
        PDF-файл.
    """
    app = await get_application(db, app_id)
    if app is None or app.enterprise_id != user.enterprise_id:
        raise HTTPException(status_code=404, detail="Заявка не найдена.")
    from masterstvo48.services.document_service import build_application_extract_pdf
    out = await application_to_out(db, app)
    pdf_path, filename = build_application_extract_pdf(out.model_dump(mode="json"))
    return FileResponse(path=str(pdf_path), filename=filename, media_type="application/pdf")
