"""Машина допустимых переходов статусов заявок.

Переходы проверяются детерминированно перед изменением статуса.
"""

from __future__ import annotations

from masterstvo48.domain.enums import ApplicationFlow, ApplicationStatus


# Общие переходы для обоих потоков.
_COMMON_TRANSITIONS: dict[ApplicationStatus, set[ApplicationStatus]] = {
    ApplicationStatus.DRAFT: {
        ApplicationStatus.PRECHECK_FAILED,
        ApplicationStatus.SUBMITTED,
    },
    ApplicationStatus.PRECHECK_FAILED: {
        ApplicationStatus.DRAFT,
        ApplicationStatus.SUBMITTED,
    },
    ApplicationStatus.SUBMITTED: {
        ApplicationStatus.UNDER_REVIEW,
        ApplicationStatus.RETURNED,
    },
    ApplicationStatus.UNDER_REVIEW: {
        ApplicationStatus.RETURNED,
        ApplicationStatus.APPROVED_FOR_SED,
        ApplicationStatus.ADMITTED,  # для конкурса
        ApplicationStatus.REJECTED,
    },
    ApplicationStatus.RETURNED: {
        ApplicationStatus.DRAFT,
        ApplicationStatus.SUBMITTED,
    },
    ApplicationStatus.REJECTED: set(),
}

_AWARD_TRANSITIONS: dict[ApplicationStatus, set[ApplicationStatus]] = {
    **_COMMON_TRANSITIONS,
    ApplicationStatus.UNDER_REVIEW: {
        ApplicationStatus.RETURNED,
        ApplicationStatus.APPROVED_FOR_SED,
        ApplicationStatus.SENT_TO_SED,      # упрощённый путь этапа 1
        ApplicationStatus.IN_CIVIL_SERVICE,  # упрощённый путь этапа 1
        ApplicationStatus.ACT_SIGNED,        # прямое завершение (по решению)
        ApplicationStatus.ADMITTED,  # для конкурса
        ApplicationStatus.REJECTED,
    },
    ApplicationStatus.APPROVED_FOR_SED: {
        ApplicationStatus.SENT_TO_SED,
        ApplicationStatus.ACT_SIGNED,
        ApplicationStatus.RETURNED,
    },
    ApplicationStatus.SENT_TO_SED: {
        ApplicationStatus.IN_CIVIL_SERVICE,
        ApplicationStatus.ACT_SIGNED,  # упрощённый путь (этап 1)
        ApplicationStatus.RETURNED,
    },
    ApplicationStatus.IN_CIVIL_SERVICE: {
        ApplicationStatus.ACT_SIGNED,
        ApplicationStatus.RETURNED,
    },
    ApplicationStatus.ACT_SIGNED: set(),
}

_CONTEST_TRANSITIONS: dict[ApplicationStatus, set[ApplicationStatus]] = {
    **_COMMON_TRANSITIONS,
    ApplicationStatus.UNDER_REVIEW: {
        ApplicationStatus.RETURNED,
        ApplicationStatus.APPROVED_FOR_SED,
        ApplicationStatus.ADMITTED,  # для конкурса
        ApplicationStatus.REJECTED,
    },
    ApplicationStatus.ADMITTED: {
        ApplicationStatus.JURY_SCORING,
        ApplicationStatus.RETURNED,
    },
    ApplicationStatus.JURY_SCORING: {
        ApplicationStatus.PROTOCOL_READY,
        ApplicationStatus.RETURNED,
    },
    ApplicationStatus.PROTOCOL_READY: {
        ApplicationStatus.ACT_SIGNED,  # завершение конкурса / включение в реестр
        ApplicationStatus.APPROVED_FOR_SED,  # передача на награду (связка)
    },
    ApplicationStatus.APPROVED_FOR_SED: {
        ApplicationStatus.SENT_TO_SED,
        ApplicationStatus.ACT_SIGNED,
        ApplicationStatus.RETURNED,
    },
    ApplicationStatus.SENT_TO_SED: {
        ApplicationStatus.IN_CIVIL_SERVICE,
        ApplicationStatus.ACT_SIGNED,
    },
    ApplicationStatus.IN_CIVIL_SERVICE: {
        ApplicationStatus.ACT_SIGNED,
        ApplicationStatus.RETURNED,
    },
    ApplicationStatus.ACT_SIGNED: set(),
}


def allowed_transitions(
    flow: ApplicationFlow,
    current: ApplicationStatus,
) -> set[ApplicationStatus]:
    """Возвращает допустимые следующие статусы.

    Args:
        flow: Тип потока заявки.
        current: Текущий статус.

    Returns:
        Множество допустимых статусов.
    """
    mapping = _AWARD_TRANSITIONS if flow == ApplicationFlow.AWARD else _CONTEST_TRANSITIONS
    return set(mapping.get(current, set()))


def can_transition(
    flow: ApplicationFlow,
    current: ApplicationStatus,
    target: ApplicationStatus,
) -> bool:
    """Проверяет допустимость перехода статуса.

    Args:
        flow: Тип потока заявки.
        current: Текущий статус.
        target: Целевой статус.

    Returns:
        True, если переход допустим.
    """
    return target in allowed_transitions(flow, current)


def assert_transition(
    flow: ApplicationFlow,
    current: ApplicationStatus,
    target: ApplicationStatus,
) -> None:
    """Проверяет переход и бросает исключение при нарушении.

    Args:
        flow: Тип потока заявки.
        current: Текущий статус.
        target: Целевой статус.

    Raises:
        ValueError: Если переход недопустим.
    """
    if not can_transition(flow, current, target):
        allowed = sorted(s.value for s in allowed_transitions(flow, current))
        raise ValueError(
            f"Недопустимый переход статуса: {current.value} -> {target.value} "
            f"(поток {flow.value}). Допустимо: {', '.join(allowed) or 'нет'}."
        )
