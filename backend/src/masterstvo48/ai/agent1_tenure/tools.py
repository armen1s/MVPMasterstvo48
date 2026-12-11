"""Детерминированные инструменты Агента 1 (расчёт стажа)."""

from __future__ import annotations

from datetime import date
from typing import Any

from masterstvo48.domain.rules.tenure import TenurePeriod, calculate_tenure


def calculate_exact_tenure_tool(periods: list[dict[str, Any]], as_of_iso: str | None = None) -> dict[str, Any]:
    """Считает точный стаж по периодам (детерминированный инструмент).

    Args:
        periods: Список периодов (словари с start_date/end_date/organization_name/...).
        as_of_iso: Дата расчёта в ISO-формате.

    Returns:
        Словарь с итогами стажа.
    """
    as_of = date.fromisoformat(as_of_iso) if as_of_iso else date.today()
    parsed: list[TenurePeriod] = []
    for p in periods:
        start = p.get("start_date")
        end = p.get("end_date")
        if not start:
            continue
        start_date = date.fromisoformat(start) if isinstance(start, str) else start
        end_date = None
        if end:
            end_date = date.fromisoformat(end) if isinstance(end, str) else end
        parsed.append(
            TenurePeriod(
                start_date=start_date,
                end_date=end_date,
                organization_name=str(p.get("organization_name") or ""),
                position_title=str(p.get("position_title") or ""),
                is_industry=bool(p.get("is_industry", True)),
            )
        )
    summary = calculate_tenure(parsed, as_of=as_of)
    return {
        "total_days": summary.total_days,
        "industry_days": summary.industry_days,
        "total_years": summary.total_years,
        "industry_years": summary.industry_years,
        "warnings": summary.warnings,
    }
