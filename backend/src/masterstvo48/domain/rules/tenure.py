"""Правила расчёта трудового стажа и проверки нормативов.

Математика стажа выполняется детерминированно (Python), без участия LLM.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from masterstvo48.domain.enums import AwardType


# Минимальный отраслевой стаж (лет) по типу награды.
AWARD_TENURE_NORMS_YEARS: dict[AwardType, int] = {
    AwardType.GOVERNMENT_LETTER: 5,
    AwardType.GOVERNOR_GRATITUDE: 10,
    AwardType.GOVERNOR_HONORARY: 15,
    AwardType.HONORARY_MENTOR: 15,
    AwardType.GLORY_OF_LIPETSK: 15,
    AwardType.JUBILEE_MEDAL: 10,
}

# Минимальный интервал между региональными наградами (лет).
AWARD_INTERVAL_YEARS: int = 3


@dataclass(frozen=True, slots=True)
class TenurePeriod:
    """Период трудовой деятельности.

    Attributes:
        start_date: Дата начала периода.
        end_date: Дата окончания периода (None = по настоящее время).
        organization_name: Наименование организации.
        position_title: Должность/профессия.
        is_industry: Признак отраслевого стажа (для Липецкой промышленности).
    """

    start_date: date
    end_date: date | None
    organization_name: str = ""
    position_title: str = ""
    is_industry: bool = True


@dataclass(frozen=True, slots=True)
class TenureSummary:
    """Сводка по рассчитанному стажу.

    Attributes:
        total_days: Общий календарный стаж в днях.
        industry_days: Отраслевой стаж в днях.
        total_years: Общий стаж в годах (десятичная оценка).
        industry_years: Отраслевой стаж в годах.
        warnings: Предупреждения (пересечения, незакрытые периоды и т.п.).
    """

    total_days: int
    industry_days: int
    total_years: float
    industry_years: float
    warnings: list[str]


@dataclass(frozen=True, slots=True)
class NormCheckResult:
    """Результат проверки норматива стажа и интервала.

    Attributes:
        tenure_ok: Стаж соответствует нормативу.
        interval_ok: Межмедальный интервал соблюдён.
        required_years: Требуемый стаж.
        actual_years: Фактический отраслевой стаж.
        last_award_year: Год предыдущей награды (если есть).
        messages: Человекочитаемые пояснения.
    """

    tenure_ok: bool
    interval_ok: bool
    required_years: int
    actual_years: float
    last_award_year: int | None
    messages: list[str]


def _days_between(start: date, end: date) -> int:
    """Возвращает число календарных дней между датами включительно.

    Args:
        start: Дата начала.
        end: Дата окончания.

    Returns:
        Количество дней (неотрицательное).
    """
    delta = (end - start).days + 1
    return max(delta, 0)


def _merge_intervals(intervals: list[tuple[date, date]]) -> list[tuple[date, date]]:
    """Объединяет пересекающиеся интервалы дат.

    Args:
        intervals: Список интервалов (start, end).

    Returns:
        Список непересекающихся объединённых интервалов.
    """
    if not intervals:
        return []
    sorted_intervals = sorted(intervals, key=lambda x: x[0])
    merged: list[tuple[date, date]] = [sorted_intervals[0]]
    for start, end in sorted_intervals[1:]:
        last_start, last_end = merged[-1]
        if start <= last_end:
            merged[-1] = (last_start, max(last_end, end))
        else:
            merged.append((start, end))
    return merged


def calculate_tenure(
    periods: list[TenurePeriod],
    *,
    as_of: date | None = None,
) -> TenureSummary:
    """Считает общий и отраслевой стаж по списку периодов.

    Пересекающиеся периоды не дублируются (выполняется объединение интервалов).

    Args:
        periods: Периоды работы.
        as_of: Дата расчёта (по умолчанию — сегодня).

    Returns:
        Сводка по стажу.
    """
    today = as_of or date.today()
    warnings: list[str] = []
    total_intervals: list[tuple[date, date]] = []
    industry_intervals: list[tuple[date, date]] = []

    for p in periods:
        end = p.end_date or today
        if end < p.start_date:
            warnings.append(
                f"Период «{p.organization_name}» пропущен: дата окончания раньше даты начала."
            )
            continue
        if p.end_date is None:
            warnings.append(
                f"Период «{p.organization_name}» открыт (по настоящее время) — требует подтверждения."
            )
        total_intervals.append((p.start_date, end))
        if p.is_industry:
            industry_intervals.append((p.start_date, end))

    merged_total = _merge_intervals(total_intervals)
    merged_industry = _merge_intervals(industry_intervals)

    if len(total_intervals) != len(merged_total):
        warnings.append("Обнаружены пересекающиеся периоды стажа; они учтены без двойного счета.")

    total_days = sum(_days_between(s, e) for s, e in merged_total)
    industry_days = sum(_days_between(s, e) for s, e in merged_industry)

    return TenureSummary(
        total_days=total_days,
        industry_days=industry_days,
        total_years=round(total_days / 365.2425, 2),
        industry_years=round(industry_days / 365.2425, 2),
        warnings=warnings,
    )


def required_tenure_years(award_type: AwardType) -> int:
    """Возвращает норматив отраслевого стажа для вида награды.

    Args:
        award_type: Вид награды.

    Returns:
        Минимальный требуемый стаж в годах.
    """
    return AWARD_TENURE_NORMS_YEARS.get(award_type, 5)


def check_interval(last_award_year: int | None, *, current_year: int | None = None) -> bool:
    """Проверяет соблюдение межмедального интервала.

    Args:
        last_award_year: Год предыдущей региональной награды (None если не было).
        current_year: Текущий год (по умолчанию — текущая дата).

    Returns:
        True, если интервал соблюдён или предыдущей награды не было.
    """
    if last_award_year is None:
        return True
    year = current_year or date.today().year
    return (year - last_award_year) >= AWARD_INTERVAL_YEARS


def check_award_norms(
    *,
    award_type: AwardType,
    industry_years: float,
    last_award_year: int | None,
    current_year: int | None = None,
) -> NormCheckResult:
    """Проверяет стаж и межмедальный интервал для наградного представления.

    Args:
        award_type: Вид награды.
        industry_years: Подтверждённый отраслевой стаж (лет).
        last_award_year: Год предыдущей награды.
        current_year: Текущий год.

    Returns:
        Результат проверки нормативов.
    """
    req_years = required_tenure_years(award_type)
    tenure_ok = industry_years >= req_years
    interval_ok = check_interval(last_award_year, current_year=current_year)
    year = current_year or date.today().year

    messages: list[str] = []
    if tenure_ok:
        messages.append(f"Отраслевой стаж достаточен: {industry_years:.2f} лет при норме {req_years} лет.")
    else:
        messages.append(
            f"Недостаточно отраслевого стажа: {industry_years:.2f} лет при норме {req_years} лет."
        )

    if interval_ok:
        if last_award_year is None:
            messages.append("Предыдущих региональных наград не зафиксировано — интервал не требуется.")
        else:
            messages.append(
                f"Межмедальный интервал соблюдён: предыдущая награда {last_award_year} г., "
                f"прошло {year - last_award_year} лет."
            )
    else:
        passed = year - (last_award_year or year)
        messages.append(
            f"Межмедальный интервал не соблюдён: предыдущая награда {last_award_year} г., "
            f"прошло {passed} лет (требуется не менее {AWARD_INTERVAL_YEARS} лет)."
        )

    return NormCheckResult(
        tenure_ok=tenure_ok,
        interval_ok=interval_ok,
        required_years=req_years,
        actual_years=industry_years,
        last_award_year=last_award_year,
        messages=messages,
    )
