"""Расчёт сквозного рейтинга специалистов по профессии.

Формула детерминированная и прозрачная. Веса можно конфигурировать.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class RatingWeights:
    """Веса компонентов рейтинга.

    Сумма весов должна быть равна 1.0.

    Attributes:
        contest: Вес конкурсных результатов.
        tenure_grade: Вес стажа и квалификационного разряда.
        achievements: Вес производственных достижений/рацпредложений.
        mentorship: Вес наставничества.
    """

    contest: float = 0.45
    tenure_grade: float = 0.25
    achievements: float = 0.15
    mentorship: float = 0.15

    def normalized(self) -> "RatingWeights":
        """Возвращает нормализованные веса (сумма = 1.0).

        Returns:
            Нормализованные веса.
        """
        total = self.contest + self.tenure_grade + self.achievements + self.mentorship
        if total <= 0:
            return RatingWeights()
        return RatingWeights(
            contest=self.contest / total,
            tenure_grade=self.tenure_grade / total,
            achievements=self.achievements / total,
            mentorship=self.mentorship / total,
        )


@dataclass(frozen=True, slots=True)
class RatingInput:
    """Исходные показатели специалиста для расчёта рейтинга.

    Attributes:
        contest_score: Итоговый балл конкурса (0..100). Если не участвовал — 0.
        industry_years: Отраслевой стаж (лет).
        qualification_grade: Квалификационный разряд (0..8).
        achievements_count: Количество подтверждённых достижений/рацпредложений.
        apprentices_count: Количество подготовленных учеников.
        is_mentor: Признак наставника.
    """

    contest_score: float = 0.0
    industry_years: float = 0.0
    qualification_grade: int = 0
    achievements_count: int = 0
    apprentices_count: int = 0
    is_mentor: bool = False


@dataclass(frozen=True, slots=True)
class RatingBreakdown:
    """Разложение рейтинга по компонентам.

    Attributes:
        contest_index: Индекс конкурсных результатов (0..100).
        tenure_grade_index: Индекс стажа и разряда (0..100).
        achievements_index: Индекс достижений (0..100).
        mentorship_index: Индекс наставничества (0..100).
        total_score: Итоговый рейтинг (0..100).
    """

    contest_index: float
    tenure_grade_index: float
    achievements_index: float
    mentorship_index: float
    total_score: float


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    """Ограничивает значение диапазоном.

    Args:
        value: Исходное значение.
        low: Нижняя граница.
        high: Верхняя граница.

    Returns:
        Ограниченное значение.
    """
    return max(low, min(high, value))


def calculate_tenure_grade_index(industry_years: float, qualification_grade: int) -> float:
    """Считает индекс стажа и квалификации.

    Стаж нормируется до 30 лет (100%), разряд — до 6 уровня (100%).
    Итог: 60% стаж + 40% разряд.

    Args:
        industry_years: Отраслевой стаж в годах.
        qualification_grade: Квалификационный разряд.

    Returns:
        Индекс (0..100).
    """
    tenure_part = _clamp((industry_years / 30.0) * 100.0)
    grade_part = _clamp((qualification_grade / 6.0) * 100.0)
    return round(tenure_part * 0.6 + grade_part * 0.4, 2)


def calculate_achievements_index(achievements_count: int) -> float:
    """Считает индекс достижений.

    Каждое подтверждённое достижение даёт 20 баллов, максимум 100.

    Args:
        achievements_count: Количество достижений.

    Returns:
        Индекс (0..100).
    """
    return round(_clamp(achievements_count * 20.0), 2)


def calculate_mentorship_index(apprentices_count: int, is_mentor: bool) -> float:
    """Считает индекс наставничества.

    Статус наставника даёт базовые 40 баллов, каждый ученик +10, максимум 100.

    Args:
        apprentices_count: Количество подготовленных учеников.
        is_mentor: Признак наставника.

    Returns:
        Индекс (0..100).
    """
    base = 40.0 if is_mentor or apprentices_count > 0 else 0.0
    per_apprentice = apprentices_count * 10.0
    return round(_clamp(base + per_apprentice), 2)


def calculate_rating(
    data: RatingInput,
    weights: RatingWeights | None = None,
) -> RatingBreakdown:
    """Рассчитывает сквозной рейтинг специалиста.

    Args:
        data: Исходные показатели специалиста.
        weights: Веса компонентов (по умолчанию — стандартные).

    Returns:
        Разложение рейтинга по компонентам и итоговый балл.
    """
    w = (weights or RatingWeights()).normalized()
    contest_index = round(_clamp(data.contest_score), 2)
    tenure_grade_index = calculate_tenure_grade_index(data.industry_years, data.qualification_grade)
    achievements_index = calculate_achievements_index(data.achievements_count)
    mentorship_index = calculate_mentorship_index(data.apprentices_count, data.is_mentor)

    total = (
        contest_index * w.contest
        + tenure_grade_index * w.tenure_grade
        + achievements_index * w.achievements
        + mentorship_index * w.mentorship
    )
    return RatingBreakdown(
        contest_index=contest_index,
        tenure_grade_index=tenure_grade_index,
        achievements_index=achievements_index,
        mentorship_index=mentorship_index,
        total_score=round(_clamp(total), 2),
    )
