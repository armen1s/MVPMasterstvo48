"""Базовый класс ORM-моделей."""

from __future__ import annotations

from sqlalchemy.orm import DeclarativeBase, declared_attr


class Base(DeclarativeBase):
    """Базовый класс для всех ORM-моделей."""

    @declared_attr.directive
    def __tablename__(cls) -> str:  # noqa: D401
        """Имя таблицы по имени класса (snake_case упрощённо)."""
        name = cls.__name__
        out: list[str] = []
        for i, ch in enumerate(name):
            if ch.isupper() and i and (not name[i - 1].isupper() or (i + 1 < len(name) and name[i + 1].islower())):
                out.append("_")
            out.append(ch.lower())
        return "".join(out)
