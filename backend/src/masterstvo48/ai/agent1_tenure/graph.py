"""Агент 1: извлечение и проверка трудового стажа (LangGraph).

Граф реализует этапы из ТЗ:
1) разбор источника (OCR/текст/структурированные записи);
2) извлечение периодов;
3) проверка уверенности (ветвление retry/HITL);
4) детерминированный расчёт стажа через Python-tool;
5) формирование результата для записи в БД.

В режиме fallback (без локальной OCR/LLM модели) граф использует
структурированные записи заявки и помечает низкую уверенность там,
где нужен ручной просмотр документа.
"""

from __future__ import annotations

from datetime import date
from typing import Any, TypedDict

from langgraph.graph import END, StateGraph
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from masterstvo48.ai.agent1_tenure.tools import calculate_exact_tenure_tool
from masterstvo48.models.award import AwardApplication
from masterstvo48.models.document import StoredFile
from masterstvo48.models.specialist import WorkTenureRecord


class TenureState(TypedDict, total=False):
    """Состояние графа извлечения стажа."""

    application_id: int
    source_text: str
    raw_periods: list[dict[str, Any]]
    normalized_periods: list[dict[str, Any]]
    confidence: float
    needs_human_review: bool
    tenure_result: dict[str, Any]
    messages: list[str]


def _node_load_source(state: TenureState) -> TenureState:
    """Узел 1: загрузка/нормализация источника.

    В fallback-режиме берём уже подготовленный source_text.

    Args:
        state: Текущее состояние.

    Returns:
        Обновлённое состояние.
    """
    messages = list(state.get("messages") or [])
    source_text = (state.get("source_text") or "").strip()
    if source_text:
        messages.append("Источник для разбора загружен.")
    else:
        messages.append("Текст источника отсутствует; используются данные анкеты.")
    return {**state, "source_text": source_text, "messages": messages}


def _node_extract_periods(state: TenureState) -> TenureState:
    """Узел 2: извлечение периодов.

    В fallback-режиме использует уже введённые периоды (raw_periods),
    дополнительно нормализуя поля.

    Args:
        state: Текущее состояние.

    Returns:
        Обновлённое состояние.
    """
    messages = list(state.get("messages") or [])
    raw = list(state.get("raw_periods") or [])
    normalized: list[dict[str, Any]] = []
    for item in raw:
        org = str(item.get("organization_name") or "").strip()
        start = item.get("start_date")
        end = item.get("end_date")
        if not org or not start:
            continue
        normalized.append(
            {
                "organization_name": org,
                "position_title": str(item.get("position_title") or "").strip() or None,
                "start_date": start,
                "end_date": end,
                "is_industry": bool(item.get("is_industry", True)),
                "source_page": item.get("source_page"),
            }
        )
    if not normalized:
        messages.append("Периоды не извлечены: требуется ручной ввод/проверка.")
    else:
        messages.append(f"Извлечено периодов: {len(normalized)}.")
    return {**state, "normalized_periods": normalized, "messages": messages}


def _node_confidence_check(state: TenureState) -> TenureState:
    """Узел 3: проверка уверенности.

    Простая детерминированная эвристика fallback-режима:
    - нет периодов -> низкая уверенность;
    - есть открытый период или неполные поля -> ручная проверка;
    - иначе уверенность высокая.

    Args:
        state: Текущее состояние.

    Returns:
        Обновлённое состояние.
    """
    messages = list(state.get("messages") or [])
    periods = list(state.get("normalized_periods") or [])
    confidence = 0.95
    needs_human = False
    if not periods:
        confidence = 0.2
        needs_human = True
        messages.append("Низкая уверенность: периоды не найдены.")
    else:
        for p in periods:
            if not p.get("end_date"):
                confidence = min(confidence, 0.75)
                needs_human = True
                messages.append("Есть открытый период («по настоящее время») — требуется подтверждение.")
                break
            if not p.get("position_title"):
                confidence = min(confidence, 0.8)
                needs_human = True
    if not needs_human:
        messages.append("Уверенность достаточная, спорных записей не обнаружено.")
    return {**state, "confidence": confidence, "needs_human_review": needs_human, "messages": messages}


def _route_after_confidence(state: TenureState) -> str:
    """Маршрутизация после проверки уверенности.

    Args:
        state: Состояние.

    Returns:
        Имя следующего узла.
    """
    # В fallback нет повторного OCR, но ветвление сохранено по архитектуре.
    if not state.get("normalized_periods"):
        return "manual_review"
    return "calculate"


def _node_manual_review(state: TenureState) -> TenureState:
    """Узел HITL: пометка необходимости ручной проверки.

    Args:
        state: Состояние.

    Returns:
        Обновлённое состояние.
    """
    messages = list(state.get("messages") or [])
    messages.append("Требуется ручная сверка оператором (HITL).")
    return {**state, "needs_human_review": True, "messages": messages}


def _node_calculate(state: TenureState) -> TenureState:
    """Узел 4: детерминированный расчёт стажа (Python tool).

    Args:
        state: Состояние.

    Returns:
        Обновлённое состояние.
    """
    messages = list(state.get("messages") or [])
    result = calculate_exact_tenure_tool(list(state.get("normalized_periods") or []))
    messages.append(
        f"Стаж рассчитан: общий {result['total_years']:.2f} лет, отраслевой {result['industry_years']:.2f} лет."
    )
    return {**state, "tenure_result": result, "messages": messages}


def build_tenure_graph():
    """Собирает LangGraph-граф извлечения стажа.

    Returns:
        Скомпилированный граф.
    """
    graph = StateGraph(TenureState)
    graph.add_node("load_source", _node_load_source)
    graph.add_node("extract_periods", _node_extract_periods)
    graph.add_node("confidence_check", _node_confidence_check)
    graph.add_node("manual_review", _node_manual_review)
    graph.add_node("calculate", _node_calculate)

    graph.set_entry_point("load_source")
    graph.add_edge("load_source", "extract_periods")
    graph.add_edge("extract_periods", "confidence_check")
    graph.add_conditional_edges(
        "confidence_check",
        _route_after_confidence,
        {
            "manual_review": "manual_review",
            "calculate": "calculate",
        },
    )
    graph.add_edge("manual_review", "calculate")
    graph.add_edge("calculate", END)
    return graph.compile()


_TENURE_GRAPH = build_tenure_graph()


async def extract_tenure_from_text(db: AsyncSession, app: AwardApplication) -> dict[str, Any]:
    """Запускает граф извлечения стажа для заявки.

    Args:
        db: Сессия БД.
        app: Заявка.

    Returns:
        Результат работы агента.
    """
    # Берём текущие периоды заявки как "извлечённые/подтверждаемые" данные.
    rows = (
        await db.execute(
            select(WorkTenureRecord)
            .where(WorkTenureRecord.application_id == app.id)
            .order_by(WorkTenureRecord.start_date)
        )
    ).scalars().all()

    # Пытаемся получить текст из txt-файла (если загружен) для демонстрации узла source.
    files = (
        await db.execute(select(StoredFile).where(StoredFile.application_id == app.id))
    ).scalars().all()
    source_text = ""
    for f in files:
        if (f.original_name or "").lower().endswith(".txt"):
            try:
                from masterstvo48.integrations.storage import resolve_storage_path
                source_text = resolve_storage_path(f.storage_key).read_text(encoding="utf-8", errors="ignore")[:10000]
                break
            except Exception:
                continue

    raw_periods = [
        {
            "organization_name": r.organization_name,
            "position_title": r.position_title,
            "start_date": r.start_date.isoformat(),
            "end_date": r.end_date.isoformat() if r.end_date else None,
            "is_industry": r.is_industry,
            "source_page": r.source_page,
        }
        for r in rows
    ]

    result: TenureState = _TENURE_GRAPH.invoke(
        {
            "application_id": app.id,
            "source_text": source_text,
            "raw_periods": raw_periods,
            "messages": [],
        }
    )

    # Записываем рассчитанные показатели в заявку
    tenure_result = result.get("tenure_result") or {}
    app.tenure_summary_years = float(tenure_result.get("industry_years") or 0.0)
    # Если уверенность низкая — не помечаем tenure_ok автоматически как финальный.
    if result.get("needs_human_review"):
        app.tenure_ok = None
    else:
        # tenure_ok финально зависит от норматива; здесь фиксируем только расчёт.
        pass

    # Помечаем периоды как проверенные агентом/расчётом (без подмены ручной верификации)
    for r in rows:
        r.confidence = float(result.get("confidence") or 0.0)
        # verified_by_human не трогаем

    await db.commit()

    return {
        "confidence": result.get("confidence"),
        "needs_human_review": result.get("needs_human_review"),
        "tenure_result": tenure_result,
        "messages": result.get("messages", []),
        "periods_count": len(result.get("normalized_periods") or []),
    }
