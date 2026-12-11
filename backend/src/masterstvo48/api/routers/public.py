"""Публичные эндпоинты портала (без авторизации)."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from masterstvo48.api.deps import DbSession
from masterstvo48.domain.enums import ApplicationStatus, ContestStatus
from masterstvo48.domain.labels import CONTEST_STATUS_LABELS, STATUS_LABELS
from masterstvo48.models.award import AwardApplication
from masterstvo48.models.contest import ContestNomination
from masterstvo48.models.specialist import Profession, Specialist
from masterstvo48.services.rating_service import calculate_public_rating

router = APIRouter(prefix="/api/public", tags=["public"])


@router.get("/contests")
async def public_contests(
    db: DbSession,
    status: ContestStatus | None = Query(default=None),
) -> list[dict]:
    """Список номинаций конкурса для публичного портала.

    Args:
        db: Сессия БД.
        status: Фильтр по статусу.

    Returns:
        Список номинаций.
    """
    stmt = select(ContestNomination).options(selectinload(ContestNomination.profession)).order_by(ContestNomination.deadline_date.is_(None), ContestNomination.deadline_date)
    if status:
        stmt = stmt.where(ContestNomination.status == status)
    rows = (await db.execute(stmt)).scalars().all()
    return [
        {
            "id": n.id,
            "title": n.title,
            "profession": n.profession.title if n.profession else n.title,
            "venue": n.venue,
            "deadline_date": n.deadline_date.isoformat() if n.deadline_date else None,
            "deadline_label": f"до {n.deadline_date.strftime('%d.%m.%Y')}" if n.deadline_date else "уточняется",
            "participant_categories": n.participant_categories,
            "status": n.status.value,
            "status_label": CONTEST_STATUS_LABELS.get(n.status, n.status.value),
            "is_open": n.status == ContestStatus.OPEN,
        }
        for n in rows
    ]


@router.get("/rating")
async def public_rating(
    db: DbSession,
    profession: str | None = Query(default=None),
) -> list[dict]:
    """Публичный рейтинг специалистов.

    Args:
        db: Сессия БД.
        profession: Фильтр по профессии.

    Returns:
        Список лидеров рейтинга.
    """
    return await calculate_public_rating(db, profession_title=profession)


@router.get("/status/{public_number}")
async def public_status(public_number: str, db: DbSession) -> dict:
    """Проверка статуса заявки по публичному номеру.

    Args:
        public_number: Номер заявки.
        db: Сессия БД.

    Returns:
        Статус заявки.

    Raises:
        HTTPException: Если не найдено.
    """
    number = public_number.strip().upper()
    result = await db.execute(
        select(AwardApplication).where(func.upper(AwardApplication.public_number) == number)
    )
    app = result.scalar_one_or_none()
    if app is None:
        # try by reg_no-like loose match
        result2 = await db.execute(
            select(AwardApplication).where(AwardApplication.public_number == public_number.strip())
        )
        app = result2.scalar_one_or_none()
    if app is None:
        raise HTTPException(status_code=404, detail="Заявка с указанным номером не найдена.")

    return {
        "public_number": app.public_number,
        "status": app.status.value,
        "status_label": STATUS_LABELS.get(app.status, app.status.value),
        "flow": app.flow.value,
        "updated_at": app.updated_at.isoformat() if app.updated_at else None,
    }





@router.get("/professions")
async def public_professions(db: DbSession) -> list[dict]:
    """Список профессий.

    Args:
        db: Сессия БД.

    Returns:
        Список профессий.
    """
    rows = (await db.execute(select(Profession).where(Profession.is_active == True).order_by(Profession.title))).scalars().all()  # noqa: E712
    return [{"id": p.id, "title": p.title, "code": p.code} for p in rows]
