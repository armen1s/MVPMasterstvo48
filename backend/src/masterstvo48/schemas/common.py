"""Общие схемы API."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict

from masterstvo48.domain.enums import ApplicationStatus, ApplicationFlow


class ORMModel(BaseModel):
    """Базовая схема с поддержкой ORM-объектов."""

    model_config = ConfigDict(from_attributes=True)


class MessageResponse(BaseModel):
    """Простой ответ с сообщением."""

    message: str


class StatusLabel(BaseModel):
    """Код и человекочитаемое название статуса."""

    code: str
    label: str


class ErrorResponse(BaseModel):
    """Ответ об ошибке."""

    detail: str


class PageMeta(BaseModel):
    """Метаданные списка."""

    total: int
