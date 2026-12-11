"""Сервис расчёта отраслевого рейтинга специалистов."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from masterstvo48.domain.rules.rating import RatingInput, calculate_rating
from masterstvo48.domain.rules.tenure import TenurePeriod, calculate_tenure
from masterstvo48.models.contest import ContestEntry, ContestNomination
from masterstvo48.models.specialist import Profession, Specialist, WorkTenureRecord


async def _specialist_tenure_years(db: AsyncSession, specialist_id: int) -> float:
    """Возвращает отраслевой стаж специалиста в годах.

    Args:
        db: Сессия БД.
        specialist_id: ID специалиста.

    Returns:
        Отраслевой стаж в годах.
    """
    rows = (
        await db.execute(
            select(WorkTenureRecord).where(WorkTenureRecord.specialist_id == specialist_id)
        )
    ).scalars().all()
    periods = [
        TenurePeriod(
            start_date=r.start_date,
            end_date=r.end_date,
            organization_name=r.organization_name,
            position_title=r.position_title or "",
            is_industry=r.is_industry,
        )
        for r in rows
    ]
    summary = calculate_tenure(periods)
    return summary.industry_years


async def _best_contest_score(db: AsyncSession, specialist_id: int) -> float:
    """Возвращает лучший итоговый конкурсный балл специалиста.

    Args:
        db: Сессия БД.
        specialist_id: ID специалиста.

    Returns:
        Балл (0..100) или 0.
    """
    rows = (
        await db.execute(
            select(ContestEntry).where(ContestEntry.specialist_id == specialist_id)
        )
    ).scalars().all()
    scores = [float(r.final_score) for r in rows if r.final_score is not None]
    if not scores:
        # Если есть участие без final_score, но есть jury_scores, можно было бы посчитать.
        # Для MVP берём 0.
        return 0.0
    return max(scores)


async def calculate_public_rating(
    db: AsyncSession,
    *,
    profession_title: str | None = None,
    limit: int = 100,
) -> list[dict]:
    """Формирует публичный рейтинг специалистов.

    Args:
        db: Сессия БД.
        profession_title: Фильтр по названию профессии.
        limit: Максимум записей.

    Returns:
        Список строк рейтинга.
    """
    stmt = (
        select(Specialist)
        .options(selectinload(Specialist.enterprise), selectinload(Specialist.profession))
        .order_by(Specialist.full_name)
    )
    if profession_title:
        stmt = stmt.join(Profession, Profession.id == Specialist.profession_id).where(Profession.title == profession_title)
    specialists = (await db.execute(stmt)).scalars().all()

    items: list[dict] = []
    for sp in specialists:
        tenure_years = await _specialist_tenure_years(db, sp.id)
        contest_score = await _best_contest_score(db, sp.id)
        breakdown = calculate_rating(
            RatingInput(
                contest_score=contest_score,
                industry_years=tenure_years,
                qualification_grade=sp.qualification_grade or 0,
                achievements_count=sp.achievements_count,
                apprentices_count=sp.apprentices_count,
                is_mentor=sp.is_mentor,
            )
        )
        items.append(
            {
                "specialist_id": sp.id,
                "full_name": sp.full_name,
                "enterprise_name": sp.enterprise.full_name if sp.enterprise else "—",
                "profession": sp.profession.title if sp.profession else "—",
                "qualification_grade": sp.qualification_grade,
                "is_mentor": sp.is_mentor,
                "total_score": breakdown.total_score,
                "contest_index": breakdown.contest_index,
                "tenure_grade_index": breakdown.tenure_grade_index,
                "achievements_index": breakdown.achievements_index,
                "mentorship_index": breakdown.mentorship_index,
                "industry_years": tenure_years,
            }
        )

    # Сортировка: балл desc, стаж desc, имя
    items.sort(key=lambda x: (-x["total_score"], -x["industry_years"], x["full_name"]))

    # Присваиваем место в рамках выбранного среза
    result: list[dict] = []
    for idx, item in enumerate(items[:limit], start=1):
        result.append(
            {
                "place": idx,
                "specialist_id": item["specialist_id"],
                "full_name": item["full_name"],
                "enterprise_name": item["enterprise_name"],
                "profession": item["profession"],
                "qualification_grade": item["qualification_grade"],
                "grade_label": f"{item['qualification_grade']} разряд" if item["qualification_grade"] else None,
                "is_mentor": item["is_mentor"],
                "total_score": item["total_score"],
                "contest_index": item["contest_index"],
                "tenure_grade_index": item["tenure_grade_index"],
                "achievements_index": item["achievements_index"],
                "mentorship_index": item["mentorship_index"],
                "industry_years": round(item["industry_years"], 2),
            }
        )
    return result
