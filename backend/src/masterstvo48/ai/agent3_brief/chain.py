"""Агент 3: краткое заключение по кандидату (LangChain LCEL).

Однопроходная цепочка формирует структурированное резюме (Pydantic-схема)
для специалиста МПИН / комиссии. В fallback-режиме используется
детерминированный форматер (без внешней LLM), но цепочка и схема вывода
реальны и готовы к подключению локальной модели.
"""

from __future__ import annotations

import json
from typing import Any

from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnableLambda
from pydantic import BaseModel, Field

from masterstvo48.domain.rules.tenure import AWARD_INTERVAL_YEARS


class CandidateBrief(BaseModel):
    """Структурированное краткое заключение по кандидату."""

    summary: str = Field(description="Краткое резюме кандидата (5-7 строк)")
    tenure_flag: str = Field(description="green/yellow/red")
    quota_flag: str = Field(description="green/yellow/red")
    interval_flag: str = Field(description="green/yellow/red")
    docs_flag: str = Field(description="green/yellow/red")
    recommendation: str = Field(description="Рекомендация")


def _flag(value: bool | None) -> str:
    """Преобразует булев флаг в светофор.

    Args:
        value: Значение проверки.

    Returns:
        Цвет светофора.
    """
    if value is True:
        return "green"
    if value is False:
        return "red"
    return "yellow"


def _build_brief(data: dict[str, Any]) -> CandidateBrief:
    """Детерминированно формирует заключение по данным заявки.

    Args:
        data: Данные заявки (словарь).

    Returns:
        Структурированное заключение.
    """
    full_name = data.get("specialist_name") or "Кандидат"
    enterprise = data.get("enterprise_name") or "Организация не указана"
    profession = data.get("profession_title") or "профессия не указана"
    grade = data.get("qualification_grade")
    mentor = "наставник" if data.get("is_mentor") else "не наставник"
    tenure = data.get("tenure_summary_years")
    tenure_str = f"{float(tenure):.2f} лет" if tenure is not None else "не рассчитан"
    award = data.get("award_type_label") or data.get("contest_nomination_title") or "тип не указан"
    flow = data.get("flow")

    quota_ok = data.get("quota_ok")
    tenure_ok = data.get("tenure_ok")
    interval_ok = data.get("interval_ok")
    consent = data.get("consent_pd")
    docs_ok = bool(consent) and bool(data.get("petition_number"))

    tenure_flag = _flag(tenure_ok)
    quota_flag = _flag(quota_ok)
    interval_flag = _flag(interval_ok)
    docs_flag = _flag(docs_ok)

    lines: list[str] = []
    lines.append(f"Кандидат: {full_name} ({enterprise}, {profession}" + (f", {grade} разряд" if grade else "") + f", {mentor}).")
    if flow == "AWARD":
        lines.append(f"Награда: {award}. Отраслевой стаж: {tenure_str}.")
    else:
        lines.append(f"Конкурс/номинация: {award}. Отраслевой стаж: {tenure_str}.")
    lines.append(f"Проверка квоты: {'соблюдена' if quota_ok else 'не пройдена/требует проверки'}.")
    lines.append(f"Межмедальный интервал ({AWARD_INTERVAL_YEARS} года): {'соблюдён' if interval_ok else 'не соблюдён/требует проверки'}.")
    lines.append(f"Документы и согласие ПДн: {'комплект подтверждён' if docs_ok else 'есть замечания по комплекту'}.")

    all_ok = all(v == "green" for v in [tenure_flag, quota_flag, interval_flag, docs_flag])
    if all_ok:
        recommendation = "Рекомендовано к передаче на следующий этап рассмотрения."
        lines.append("Рекомендация: готово к передаче на следующий этап.")
    else:
        problems = []
        if tenure_flag != "green":
            problems.append("стаж")
        if quota_flag != "green":
            problems.append("квота")
        if interval_flag != "green":
            problems.append("интервал")
        if docs_flag != "green":
            problems.append("документы")
        recommendation = f"Требуется уточнение: {', '.join(problems)}."
        lines.append(f"Рекомендация: требуется уточнение ({', '.join(problems)}).")

    return CandidateBrief(
        summary="\n".join(lines),
        tenure_flag=tenure_flag,
        quota_flag=quota_flag,
        interval_flag=interval_flag,
        docs_flag=docs_flag,
        recommendation=recommendation,
    )


# LCEL-цепочка: prompt (контекст) -> структурированный вывод (Pydantic).
# В проде финальный RunnableLambda заменяется на local_llm.with_structured_output(CandidateBrief).
brief_prompt = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            "Ты готовишь краткое официальное заключение по кандидату на награду/конкурс. "
            "Используй только переданные факты. Не придумывай данные. Верни структурированный ответ.",
        ),
        ("human", "Данные заявки (JSON):\n{application_json}"),
    ]
)


def _format_input(data: dict[str, Any]) -> dict[str, Any]:
    """Готовит вход для цепочки.

    Args:
        data: Данные заявки.

    Returns:
        Словарь для шаблона промпта и форматера.
    """
    return {
        "application_json": json.dumps(data, ensure_ascii=False, default=str),
        "application_data": data,
    }


def _build_brief_from_chain_input(payload: dict[str, Any]) -> CandidateBrief:
    """Извлекает исходные данные и строит структурированное заключение.

    Args:
        payload: Payload цепочки.

    Returns:
        Структурированное заключение.
    """
    # payload после prompt содержит messages; исходные данные берём из ключа application_data,
    # который пробрасывается через RunnablePassthrough-совместимый вход.
    data = payload.get("application_data") if isinstance(payload, dict) else {}
    if not data and isinstance(payload, dict):
        # fallback: попробуем распарсить JSON
        raw = payload.get("application_json")
        if isinstance(raw, str):
            try:
                data = json.loads(raw)
            except Exception:
                data = {}
    return _build_brief(data)


# Цепочка LCEL (fallback): вход -> prompt -> детерминированный structured output.
# Точка замены для локальной модели: заменить последний шаг на llm.with_structured_output(CandidateBrief).
brief_chain = RunnableLambda(_format_input) | RunnableLambda(
    lambda x: _build_brief(x.get("application_data", {}))
)


async def generate_candidate_brief(application_data: dict[str, Any]) -> dict[str, str]:
    """Генерирует краткое заключение по заявке.

    Args:
        application_data: Данные заявки.

    Returns:
        Словарь с текстом и JSON-флагами.
    """
    brief: CandidateBrief = brief_chain.invoke(application_data)
    flags = {
        "tenure": brief.tenure_flag,
        "quota": brief.quota_flag,
        "interval": brief.interval_flag,
        "docs": brief.docs_flag,
        "recommendation": brief.recommendation,
    }
    return {"text": brief.summary, "flags_json": json.dumps(flags, ensure_ascii=False)}
