"""Сервис формирования документов (выписки/представления).

Документы формируются детерминированно по данным заявки.
"""

from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from masterstvo48.config import get_settings


def _register_fonts() -> tuple[str, str]:
    """Регистрирует шрифты с поддержкой кириллицы.

    Returns:
        Кортеж (regular_font_name, bold_font_name).
    """
    regular = "DejaVuSans"
    bold = "DejaVuSans-Bold"
    try:
        if "DejaVuSans" not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont("DejaVuSans", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
        if "DejaVuSans-Bold" not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont("DejaVuSans-Bold", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))
    except Exception:
        regular = "Helvetica"
        bold = "Helvetica-Bold"
    return regular, bold


def _fmt_date(value: Any) -> str:
    """Форматирует дату в русском формате.

    Args:
        value: Дата/строка.

    Returns:
        Строка даты.
    """
    if not value:
        return "—"
    if isinstance(value, str):
        try:
            value = datetime.fromisoformat(value.replace("Z", "+00:00")).date()
        except Exception:
            return value[:10]
    try:
        return value.strftime("%d.%m.%Y")
    except Exception:
        return str(value)


def build_application_extract_pdf(app: dict[str, Any]) -> tuple[Path, str]:
    """Формирует PDF-выписку по заявке.

    Args:
        app: Данные заявки (словарь).

    Returns:
        Путь к файлу и имя файла.
    """
    settings = get_settings()
    out_dir = settings.storage_path / "exports"
    out_dir.mkdir(parents=True, exist_ok=True)
    number = (app.get("public_number") or f"REQ-{app.get('id')}").replace("/", "-")
    filename = f"{number}-vypiska.pdf"
    path = out_dir / filename

    regular, bold = _register_fonts()
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="RuTitle", fontName=bold, fontSize=14, leading=18, spaceAfter=8, textColor=colors.HexColor("#1F4E79")))
    styles.add(ParagraphStyle(name="RuSub", fontName=regular, fontSize=9, leading=12, spaceAfter=10, textColor=colors.HexColor("#4D5E72")))
    styles.add(ParagraphStyle(name="RuH", fontName=bold, fontSize=10, leading=13, spaceBefore=8, spaceAfter=4, textColor=colors.HexColor("#20364D")))
    styles.add(ParagraphStyle(name="RuBody", fontName=regular, fontSize=9, leading=12, spaceAfter=2, textColor=colors.HexColor("#1D2A38")))
    styles.add(ParagraphStyle(name="RuSmall", fontName=regular, fontSize=8, leading=10, spaceAfter=2, textColor=colors.HexColor("#4D5E72")))

    doc = SimpleDocTemplate(str(path), pagesize=A4, leftMargin=16 * mm, rightMargin=16 * mm, topMargin=14 * mm, bottomMargin=14 * mm)
    story: list[Any] = []

    story.append(Paragraph("МИНИСТЕРСТВО ПРОМЫШЛЕННОСТИ И ТОРГОВЛИ ЛИПЕЦКОЙ ОБЛАСТИ", styles["RuSmall"]))
    story.append(Paragraph("Выписка по заявке (представлению)", styles["RuTitle"]))
    story.append(Paragraph(f"Номер: {app.get('public_number') or '—'} · Дата формирования: {datetime.now().strftime('%d.%m.%Y %H:%M')}", styles["RuSub"]))

    def add_kv(title: str, rows: list[tuple[str, Any]]) -> None:
        story.append(Paragraph(title, styles["RuH"]))
        data = [[Paragraph(str(k), ParagraphStyle("k", fontName=bold, fontSize=8.5, leading=11, textColor=colors.HexColor("#4D5E72"))),
                 Paragraph(str(v) if v not in (None, "") else "—", ParagraphStyle("v", fontName=regular, fontSize=8.5, leading=11, textColor=colors.HexColor("#1D2A38")))] for k, v in rows]
        tbl = Table(data, colWidths=[60 * mm, 112 * mm])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F5F7FA")),
            ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#D6DEE8")),
            ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#D6DEE8")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(tbl)

    add_kv("Сведения о заявке", [
        ("Статус", app.get("status_label") or app.get("status") or "—"),
        ("Поток", "Региональная награда" if app.get("flow") == "AWARD" else "Конкурс «Лучший по профессии»"),
        ("Вид награды / номинация", app.get("award_type_label") or app.get("contest_nomination_title") or "—"),
        ("Номер ходатайства", app.get("petition_number") or "—"),
        ("Дата ходатайства", _fmt_date(app.get("petition_date"))),
        ("Дата подачи", _fmt_date(app.get("submitted_at"))),
    ])

    add_kv("Кандидат и организация", [
        ("ФИО кандидата", app.get("specialist_name") or "—"),
        ("Организация", app.get("enterprise_name") or "—"),
        ("Профессия / разряд", f"{app.get('profession_title') or '—'}" + (f", {app.get('qualification_grade')} разряд" if app.get("qualification_grade") else "")),
        ("Должность", app.get("position_title") or "—"),
        ("Наставник", "Да" if app.get("is_mentor") else "Нет"),
        ("Отраслевой стаж (расчёт)", f"{app.get('tenure_summary_years')} лет" if app.get("tenure_summary_years") is not None else "—"),
    ])

    add_kv("Проверки", [
        ("Квота", "Соблюдена" if app.get("quota_ok") else "Требует проверки" if app.get("quota_ok") is None else "Не соблюдена"),
        ("Межмедальный интервал", "Соблюдён" if app.get("interval_ok") else "Требует проверки" if app.get("interval_ok") is None else "Не соблюдён"),
        ("Стаж", "Подтверждён" if app.get("tenure_ok") else "Требует проверки" if app.get("tenure_ok") is None else "Не подтверждён"),
        ("Согласие ПДн", "Да" if app.get("consent_pd") else "Нет"),
    ])

    tenure = app.get("tenure_records") or []
    story.append(Paragraph("Периоды трудового стажа", styles["RuH"]))
    if tenure:
        tdata = [[Paragraph(h, ParagraphStyle("th", fontName=bold, fontSize=7.5, leading=10, textColor=colors.HexColor("#20364D"))) for h in ["№", "Период", "Организация", "Должность", "Вид", "Лет"]]]
        for i, r in enumerate(tenure, start=1):
            period = f"{_fmt_date(r.get('start_date'))} — {_fmt_date(r.get('end_date')) if r.get('end_date') else 'по н.в.'}"
            tdata.append([Paragraph(str(i), styles["RuSmall"]), Paragraph(period, styles["RuSmall"]), Paragraph(str(r.get("organization_name") or "—"), styles["RuSmall"]), Paragraph(str(r.get("position_title") or "—"), styles["RuSmall"]), Paragraph("Отраслевой" if r.get("is_industry") else "Иной", styles["RuSmall"]), Paragraph(str(r.get("years") if r.get("years") is not None else "—"), styles["RuSmall"])])
        t = Table(tdata, colWidths=[8*mm, 34*mm, 48*mm, 36*mm, 24*mm, 12*mm])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0,0), (-1,0), colors.HexColor("#EDF3FA")),
            ("BOX", (0,0), (-1,-1), 0.5, colors.HexColor("#D6DEE8")),
            ("INNERGRID", (0,0), (-1,-1), 0.25, colors.HexColor("#D6DEE8")),
            ("VALIGN", (0,0), (-1,-1), "TOP"),
            ("PADDING", (0,0), (-1,-1), 3),
        ]))
        story.append(t)
    else:
        story.append(Paragraph("Периоды стажа не указаны.", styles["RuBody"]))

    story.append(Paragraph("Производственные показатели и заслуги", styles["RuH"]))
    story.append(Paragraph(str(app.get("achievements_text") or "—").replace("\n", "<br/>"), styles["RuBody"]))

    if app.get("ai_brief_text"):
        story.append(Paragraph("Краткое заключение", styles["RuH"]))
        story.append(Paragraph(str(app.get("ai_brief_text")).replace("\n", "<br/>"), styles["RuBody"]))

    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph("Документ сформирован автоматически по данным системы «Мастерство 48». Для юридически значимых действий используется подписанный акт/распоряжение.", styles["RuSmall"]))

    doc.build(story)
    return path, filename
