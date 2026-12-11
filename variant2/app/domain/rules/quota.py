"""Правила расчёта и проверки годовой наградной квоты предприятия.

Квота рассчитывается детерминированно по штатной численности.
Проверка доступного лимита выполняется перед отправкой заявки.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class QuotaCheckResult:
    """Результат проверки квоты.

    Attributes:
        allowed: Можно ли подать заявку в рамках квоты.
        annual_quota: Годовая квота предприятия.
        used_quota: Уже использованная квота.
        remaining_quota: Оставшийся лимит.
        message: Пояснение для пользователя.
    """

    allowed: bool
    annual_quota: int
    used_quota: int
    remaining_quota: int
    message: str


def recommend_quota_by_headcount(headcount: int) -> int:
    """Рассчитывает рекомендованную годовую квоту по численности работников.

    Шкала прозрачная и детерминированная; итоговое значение может быть
    скорректировано специалистом МПИН в карточке предприятия.

    Args:
        headcount: Среднесписочная численность работников.

    Returns:
        Рекомендованная годовая квота (количество представлений).
    """
    if headcount <= 0:
        return 0
    if headcount <= 100:
        return 1
    if headcount <= 500:
        return 2
    if headcount <= 1000:
        return 3
    if headcount <= 3000:
        return 4
    if headcount <= 10000:
        return 6
    if headcount <= 30000:
        return 12
    return 15


def check_quota(annual_quota: int, used_quota: int) -> QuotaCheckResult:
    """Проверяет, есть ли свободный лимит по квоте предприятия.

    Args:
        annual_quota: Установленная годовая квота.
        used_quota: Использованная квота за текущий год.

    Returns:
        Результат проверки квоты.
    """
    remaining = max(annual_quota - used_quota, 0)
    allowed = remaining > 0
    if allowed:
        message = f"Квота доступна: свободно {remaining} из {annual_quota}."
    else:
        message = (
            f"Годовая квота предприятия исчерпана ({used_quota} из {annual_quota}). "
            "Отправка нового представления недоступна."
        )
    return QuotaCheckResult(
        allowed=allowed,
        annual_quota=annual_quota,
        used_quota=used_quota,
        remaining_quota=remaining,
        message=message,
    )
