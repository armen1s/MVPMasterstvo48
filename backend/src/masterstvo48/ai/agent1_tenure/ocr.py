"""Локальное извлечение текста из документов (OCR/парсинг).

Используются лёгкие локальные компоненты:
- pypdf для текстовых PDF;
- python-docx для DOCX;
- rapidocr-onnxruntime (ONNX, CPU) для OCR изображений/сканов.

Извлечение периодов стажа из текста выполняется детерминированными правилами.
"""

from __future__ import annotations

import re
from datetime import date, datetime
from pathlib import Path
from typing import Any


def extract_text_from_file(path: Path) -> str:
    """Извлекает текст из файла.

    Args:
        path: Путь к файлу.

    Returns:
        Извлечённый текст (может быть пустым).
    """
    suffix = path.suffix.lower()
    try:
        if suffix == ".txt":
            return path.read_text(encoding="utf-8", errors="ignore")
        if suffix == ".pdf":
            return _extract_pdf(path)
        if suffix in {".docx"}:
            return _extract_docx(path)
        if suffix in {".png", ".jpg", ".jpeg", ".bmp", ".tif", ".tiff", ".webp"}:
            return _extract_image_ocr(path)
    except Exception:
        return ""
    return ""


def _extract_pdf(path: Path) -> str:
    """Извлекает текст из PDF (текстовый слой + OCR при необходимости).

    Args:
        path: Путь к PDF.

    Returns:
        Текст.
    """
    parts: list[str] = []
    try:
        from pypdf import PdfReader

        reader = PdfReader(str(path))
        for page in reader.pages[:20]:
            text = page.extract_text() or ""
            if text.strip():
                parts.append(text)
    except Exception:
        pass

    text = "\n".join(parts).strip()
    # Если текста мало — пробуем OCR через rapidocr (для сканов)
    if len(text) < 40:
        ocr_text = _extract_pdf_ocr(path)
        if len(ocr_text) > len(text):
            text = ocr_text
    return text


def _extract_pdf_ocr(path: Path) -> str:
    """OCR PDF через рендер в изображения (если доступно) / rapidocr.

    Args:
        path: Путь к PDF.

    Returns:
        Текст.
    """
    # Без pdf2image/poppler пробуем только прямой OCR страниц через rapidocr из изображений,
    # поэтому здесь возвращаем пусто; основной OCR работает для image-файлов.
    # RapidOCR умеет принимать путь к изображению, не PDF.
    return ""


def _extract_docx(path: Path) -> str:
    """Извлекает текст из DOCX.

    Args:
        path: Путь.

    Returns:
        Текст.
    """
    try:
        from docx import Document

        doc = Document(str(path))
        parts = [p.text for p in doc.paragraphs if p.text and p.text.strip()]
        # таблицы
        for table in doc.tables:
            for row in table.rows:
                cells = [c.text.strip() for c in row.cells if c.text and c.text.strip()]
                if cells:
                    parts.append(" | ".join(cells))
        return "\n".join(parts)
    except Exception:
        return ""


def _extract_image_ocr(path: Path) -> str:
    """Распознаёт текст на изображении через RapidOCR (локальная ONNX-модель).

    Args:
        path: Путь к изображению.

    Returns:
        Распознанный текст.
    """
    try:
        from rapidocr_onnxruntime import RapidOCR

        engine = RapidOCR()
        result, _ = engine(str(path))
        if not result:
            return ""
        lines: list[str] = []
        for item in result:
            # item: [box, text, score]
            if len(item) >= 2 and isinstance(item[1], str):
                lines.append(item[1])
        return "\n".join(lines)
    except Exception:
        return ""


_DATE_RE = re.compile(
    r"(?P<d1>\d{2}[./-]\d{2}[./-]\d{4}|\d{4}[./-]\d{2}[./-]\d{2})"
    r"\s*(?:[-–—]|по|до)\s*"
    r"(?P<d2>\d{2}[./-]\d{2}[./-]\d{4}|\d{4}[./-]\d{2}[./-]\d{2}|н\.?\s*в\.?|по\s+настоящее\s+время|настоящее\s+время)",
    re.IGNORECASE,
)


def _parse_date(value: str) -> date | None:
    """Парсит дату из строки.

    Args:
        value: Строка даты.

    Returns:
        Дата или None.
    """
    v = value.strip().lower()
    if not v or "н.в" in v or "настоящее" in v:
        return None
    for fmt in ("%d.%m.%Y", "%d-%m-%Y", "%d/%m/%Y", "%Y-%m-%d", "%Y.%m.%d", "%Y/%m/%d"):
        try:
            return datetime.strptime(v, fmt).date()
        except Exception:
            continue
    return None


def extract_periods_from_text(text: str) -> list[dict[str, Any]]:
    """Извлекает периоды работы из текста детерминированными правилами.

    Эвристика: ищет диапазоны дат в строках и использует соседний текст
    как название организации/должности.

    Args:
        text: Исходный текст.

    Returns:
        Список периодов.
    """
    if not text:
        return []
    lines = [ln.strip() for ln in re.split(r"[\n\r]+", text) if ln.strip()]
    periods: list[dict[str, Any]] = []
    seen: set[tuple[str, str | None, str]] = set()

    for i, line in enumerate(lines):
        for m in _DATE_RE.finditer(line):
            d1 = _parse_date(m.group("d1"))
            d2_raw = m.group("d2")
            d2 = _parse_date(d2_raw)
            if d1 is None:
                continue
            # Контекст: текст строки без дат + предыдущая строка
            context = _DATE_RE.sub("", line).strip(" -–—|:;,.")
            if len(context) < 3 and i > 0:
                context = lines[i - 1].strip(" -–—|:;,.")

            org = context if context else "Организация (из документа)"
            position = None
            # простая эвристика: разделитель " - " / "|" / ","
            for sep in [" | ", " - ", " — ", ", "]:
                if sep in org:
                    parts = [p.strip() for p in org.split(sep) if p.strip()]
                    if len(parts) >= 2:
                        org = parts[0]
                        position = parts[1]
                        break

            key = (d1.isoformat(), d2.isoformat() if d2 else None, org.lower())
            if key in seen:
                continue
            seen.add(key)

            periods.append(
                {
                    "organization_name": org[:255],
                    "position_title": (position[:255] if position else None),
                    "start_date": d1.isoformat(),
                    "end_date": d2.isoformat() if d2 else None,
                    "is_industry": True,
                    "source_page": None,
                }
            )

    return periods[:30]
