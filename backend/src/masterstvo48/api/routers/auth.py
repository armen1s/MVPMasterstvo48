"""Роутер авторизации."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from masterstvo48.api.deps import CurrentUser, DbSession
from masterstvo48.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut
from masterstvo48.services.auth_service import authenticate_user, register_external_user, user_to_out
from masterstvo48.services.security import create_access_token

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: DbSession) -> TokenResponse:
    """Авторизация пользователя.

    Args:
        payload: Логин и пароль.
        db: Сессия БД.

    Returns:
        Токен доступа.

    Raises:
        HTTPException: При неверных учётных данных.
    """
    user = await authenticate_user(db, payload.login, payload.password)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Неверный логин или пароль.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Учётная запись отключена.")
    if not user.is_approved:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Доступ ещё не подтверждён.")
    token = create_access_token(user.id, extra={"role": user.role.value})
    return TokenResponse(access_token=token)


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: DbSession) -> UserOut:
    """Регистрация внешнего заявителя.

    Args:
        payload: Данные регистрации.
        db: Сессия БД.

    Returns:
        Созданный пользователь.

    Raises:
        HTTPException: При ошибке валидации/конфликте.
    """
    try:
        user = await register_external_user(db, payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return user_to_out(user)


@router.get("/me", response_model=UserOut)
async def me(user: CurrentUser) -> UserOut:
    """Возвращает текущего пользователя.

    Args:
        user: Текущий пользователь.

    Returns:
        Профиль пользователя.
    """
    return user_to_out(user)
