"""Агент 4: кадровая аналитика (LangChain).

Формирует структурированную сводку по агрегированным данным (read-only).
В проде цепочка подключается к локальной LLM; в fallback-режиме
используется детерминированная агрегация и шаблонная интерпретация.
"""

from __future__ import annotations

from typing import Any

from langchain_core.runnables import RunnableLambda
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from masterstvo48.domain.enums import ApplicationFlow, ApplicationStatus
from masterstvo48.models.award import AwardApplication
from masterstvo48.models.enterprise import Enterprise
from masterstvo48.models.specialist import Profession, Specialist


class AnalyticsSummary(BaseModel):
    """Структурированная аналитическая сводка."""

    headline: str
    total_specialists: int
    total_enterprises: int
    applications_total: int
    awards_pipeline: int
    contests_pipeline: int
    top_professions: list[dict[str, Any]]
    enterprise_activity: list[dict[str, Any]]
    recommendations: list[str]


async def collect_analytics_snapshot(db: AsyncSession) -> dict[str, Any]:
    """Собирает агрегированные показатели (read-only).

    Args:
        db: Сессия БД.

    Returns:
        Словарь агрегатов.
    """
    total_specialists = (await db.execute(select(func.count()).select_from(Specialist))).scalar_one()
    total_enterprises = (await db.execute(select(func.count()).select_from(Enterprise))).scalar_one()
    applications_total = (await db.execute(select(func.count()).select_from(AwardApplication))).scalar_one()

    awards_pipeline = (await db.execute(
        select(func.count()).select_from(AwardApplication).where(
            AwardApplication.flow == ApplicationFlow.AWARD,
            AwardApplication.status.not_in([ApplicationStatus.ACT_SIGNED, ApplicationStatus.REJECTED]),
        )
    )).scalar_one()
    contests_pipeline = (await db.execute(
        select(func.count()).select_from(AwardApplication).where(
            AwardApplication.flow == ApplicationFlow.CONTEST,
            AwardApplication.status.not_in([ApplicationStatus.ACT_SIGNED, ApplicationStatus.REJECTED]),
        )
    )).scalar_one()

    # Топ профессий по числу специалистов
    prof_rows = (await db.execute(
        select(Profession.title, func.count(Specialist.id))
        .join(Specialist, Specialist.profession_id == Profession.id, isouter=True)
        .group_by(Profession.title)
        .order_by(func.count(Specialist.id).desc())
    )).all()
    top_professions = [{"profession": title, "specialists": count} for title, count in prof_rows if title]

    # Активность предприятий (по числу заявок)
    ent_rows = (await db.execute(
        select(Enterprise.full_name, func.count(AwardApplication.id))
        .join(AwardApplication, AwardApplication.enterprise_id == Enterprise.id, isouter=True)
        .group_by(Enterprise.full_name)
        .order_by(func.count(AwardApplication.id).desc())
        .limit(10)
    )).all()
    enterprise_activity = [{"enterprise": name, "applications": count} for name, count in ent_rows]

    return {
        "total_specialists": total_specialists,
        "total_enterprises": total_enterprises,
        "applications_total": applications_total,
        "awards_pipeline": awards_pipeline,
        "contests_pipeline": contests_pipeline,
        "top_professions": top_professions,
        "enterprise_activity": enterprise_activity,
    }


def _build_summary(snapshot: dict[str, Any]) -> AnalyticsSummary:
    """Формирует структурированную сводку.

    Args:
        snapshot: Агрегированные данные.

    Returns:
        Аналитическая сводка.
    """
    top_professions = snapshot.get("top_professions", [])
    enterprise_activity = snapshot.get("enterprise_activity", [])
    inactive = [e["enterprise"] for e in enterprise_activity if e.get("applications", 0) == 0]

    recommendations: list[str] = []
    if top_professions:
        recommendations.append(
            f"Наибольшая концентрация специалистов — по профессии «{top_professions[0]['profession']}»; "
            "стоит использовать её как пилот для наставничества и конкурсного отбора."
        )
    if inactive:
        recommendations.append(
            "Есть предприятия без заявок в текущем периоде — целесообразно точечно проинформировать кадровые службы."
        )
    if snapshot.get("awards_pipeline", 0) > 0:
        recommendations.append(
            "В воронке наград есть незавершённые заявки — проверьте сроки согласования и возвраты на доработку."
        )
    if not recommendations:
        recommendations.append("Данных достаточно для мониторинга; критических отклонений не выявлено.")

    headline = (
        f"В системе {snapshot.get('total_specialists', 0)} специалистов, "
        f"{snapshot.get('total_enterprises', 0)} предприятий, "
        f"{snapshot.get('applications_total', 0)} заявок."
    )
    return AnalyticsSummary(
        headline=headline,
        total_specialists=snapshot.get("total_specialists", 0),
        total_enterprises=snapshot.get("total_enterprises", 0),
        applications_total=snapshot.get("applications_total", 0),
        awards_pipeline=snapshot.get("awards_pipeline", 0),
        contests_pipeline=snapshot.get("contests_pipeline", 0),
        top_professions=top_professions,
        enterprise_activity=enterprise_activity,
        recommendations=recommendations,
    )


analytics_chain = RunnableLambda(_build_summary)


async def generate_analytics_summary(db: AsyncSession) -> dict[str, Any]:
    """Генерирует аналитическую сводку.

    Args:
        db: Сессия БД.

    Returns:
        Сводка в виде словаря.
    """
    snapshot = await collect_analytics_snapshot(db)
    summary: AnalyticsSummary = analytics_chain.invoke(snapshot)
    return summary.model_dump()
