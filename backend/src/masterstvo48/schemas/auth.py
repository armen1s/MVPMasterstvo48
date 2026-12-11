"""Схемы авторизации и пользователей."""

from __future__ import annotations

from pydantic import BaseModel, Field

from masterstvo48.domain.enums import UserRole
from masterstvo48.schemas.common import ORMModel


class LoginRequest(BaseModel):
    """Запрос на вход.

    Attributes:
        login: Логин.
        password: Пароль.
    """

    login: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    """Ответ с токеном доступа.

    Attributes:
        access_token: JWT токен.
        token_type: Тип токена.
    """

    access_token: str
    token_type: str = "bearer"


class UserOut(ORMModel):
    """Публичные данные пользователя."""

    id: int
    login: str
    full_name: str
    email: str | None = None
    phone: str | None = None
    position_title: str | None = None
    role: UserRole
    role_label: str | None = None
    enterprise_id: int | None = None
    enterprise_name: str | None = None
    is_active: bool
    is_approved: bool


class RegisterRequest(BaseModel):
    """Запрос на регистрацию/подключение кабинета заявителя.

    Attributes:
        login: Логин.
        password: Пароль.
        full_name: ФИО.
        role: Роль (внешняя).
        enterprise_name: Название организации.
        inn: ИНН организации.
        email: Email.
        phone: Телефон.
        position_title: Должность.
    """

    login: str = Field(min_length=3, max_length=64)
    password: str = Field(min_length=6, max_length=128)
    full_name: str = Field(min_length=2, max_length=255)
    role: UserRole = UserRole.HR_PLANT
    enterprise_name: str = Field(min_length=2, max_length=500)
    inn: str | None = Field(default=None, max_length=12)
    email: str | None = None
    phone: str | None = None
    position_title: str | None = None
