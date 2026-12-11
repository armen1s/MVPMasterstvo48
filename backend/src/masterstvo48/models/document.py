"""Модели файлов и пакетов выгрузки."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from masterstvo48.db.base import Base
from masterstvo48.domain.enums import DocumentType, SedPackageStatus


class StoredFile(Base):
    """Метаданные файла в хранилище.

    Attributes:
        id: Идентификатор.
        application_id: Связанная заявка.
        specialist_id: Связанный специалист.
        doc_type: Тип документа.
        original_name: Исходное имя файла.
        storage_key: Ключ в хранилище.
        content_type: MIME-тип.
        size_bytes: Размер.
        uploaded_by_user_id: Кто загрузил.
        created_at: Дата загрузки.
    """

    __tablename__ = "stored_files"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    application_id: Mapped[int | None] = mapped_column(
        ForeignKey("award_applications.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    specialist_id: Mapped[int | None] = mapped_column(
        ForeignKey("specialists.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    doc_type: Mapped[DocumentType] = mapped_column(Enum(DocumentType), default=DocumentType.OTHER, nullable=False)
    original_name: Mapped[str] = mapped_column(String(500), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(1000), nullable=False)
    content_type: Mapped[str | None] = mapped_column(String(255), nullable=True)
    size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    uploaded_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("user_accounts.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )


class SedExportPackage(Base):
    """Пакет выгрузки для СЭД «ДЕЛО».

    Attributes:
        id: Идентификатор.
        application_id: Заявка.
        status: Статус пакета.
        package_key: Ключ/путь пакета.
        manifest_json: JSON-манифест (строка).
        sed_document_number: Номер документа в СЭД (после регистрации).
        sed_registered_at: Дата регистрации в СЭД.
        error_message: Ошибка.
        created_at: Дата формирования.
    """

    __tablename__ = "sed_export_packages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    application_id: Mapped[int | None] = mapped_column(
        ForeignKey("award_applications.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    status: Mapped[SedPackageStatus] = mapped_column(
        Enum(SedPackageStatus),
        default=SedPackageStatus.PREPARED,
        nullable=False,
    )
    package_key: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    manifest_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    sed_document_number: Mapped[str | None] = mapped_column(String(128), nullable=True)
    sed_registered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
