"""Формирование пакета выгрузки для СЭД «ДЕЛО» (этап 1).

Пакет включает машиночитаемый манифест (JSON) и человекочитаемое
представление (HTML для печати/PDF). В этапе 2 заменяется/дополняется
прямым API-коннектором к СЭД.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from masterstvo48.config import get_settings
from masterstvo48.domain.enums import SedPackageStatus
from masterstvo48.models.award import AwardApplication
from masterstvo48.models.document import SedExportPackage
from masterstvo48.models.user import UserAccount


def _html_escape(value: Any) -> str:
    """Экранирует значение для HTML.

    Args:
        value: Значение.

    Returns:
        Безопасная строка.
    """
    text = "" if value is None else str(value)
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def _render_summary_html(app_data: dict[str, Any]) -> str:
    """Формирует HTML-представление пакета.

    Args:
        app_data: Данные заявки.

    Returns:
        HTML-документ.
    """
    rows = [
        ("Номер заявки", app_data.get("public_number")),
        ("Поток", app_data.get("flow")),
        ("Статус", app_data.get("status_label") or app_data.get("status")),
        ("Организация", app_data.get("enterprise_name")),
        ("Кандидат", app_data.get("specialist_name")),
        ("Профессия / должность", app_data.get("profession_title")),
        ("Вид награды / номинация", app_data.get("award_type_label") or app_data.get("contest_nomination_title")),
        ("Номер ходатайства", app_data.get("petition_number")),
        ("Отраслевой стаж (лет)", app_data.get("tenure_summary_years")),
        ("Проверка квоты", app_data.get("quota_ok")),
        ("Проверка стажа", app_data.get("tenure_ok")),
        ("Проверка интервала", app_data.get("interval_ok")),
        ("Согласие ПДн", app_data.get("consent_pd")),
    ]
    rows_html = "\n".join(
        f"<tr><th style='text-align:left;padding:6px 8px;border:1px solid #d7dde5'>{_html_escape(k)}</th>"
        f"<td style='padding:6px 8px;border:1px solid #d7dde5'>{_html_escape(v)}</td></tr>"
        for k, v in rows
    )
    brief = _html_escape(app_data.get("ai_brief_text") or "Заключение не сформировано.").replace("\n", "<br>")
    return f"""<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <title>Пакет СЭД — { _html_escape(app_data.get("public_number")) }</title>
</head>
<body style="font-family:Arial,sans-serif;color:#111827;line-height:1.45;margin:24px;">
  <h1 style="font-size:20px;margin:0 0 8px;">Пакет документов для СЭД «ДЕЛО»</h1>
  <p style="margin:0 0 16px;color:#475569;">Сформировано системой «Мастерство 48». Документ для регистрации и передачи в согласование.</p>
  <table style="border-collapse:collapse;width:100%;max-width:900px;font-size:14px;">
    {rows_html}
  </table>
  <h2 style="font-size:16px;margin:20px 0 8px;">Краткое заключение</h2>
  <div style="border:1px solid #d7dde5;padding:12px;border-radius:8px;background:#f8fafc;">{brief}</div>
  <p style="margin-top:20px;font-size:12px;color:#64748b;">Дата формирования: {datetime.now(timezone.utc).strftime('%d.%m.%Y %H:%M UTC')}</p>
</body>
</html>"""


async def build_sed_package(
    db: AsyncSession,
    *,
    app: AwardApplication,
    app_data: dict[str, Any],
    actor: UserAccount,
) -> dict[str, Any]:
    """Формирует пакет выгрузки и сохраняет запись о нём.

    Args:
        db: Сессия БД.
        app: Заявка.
        app_data: Данные заявки.
        actor: Пользователь, сформировавший пакет.

    Returns:
        Метаданные пакета.
    """
    settings = get_settings()
    export_dir = settings.sed_export_dir
    package_dir = export_dir / app.public_number
    package_dir.mkdir(parents=True, exist_ok=True)

    manifest = {
        "system": "Мастерство 48",
        "package_type": "SED_DELO_EXPORT",
        "version": "1.0",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "generated_by": {"id": actor.id, "full_name": actor.full_name},
        "application": {
            "id": app.id,
            "public_number": app.public_number,
            "flow": app.flow.value,
            "status": app.status.value,
            "enterprise_name": app_data.get("enterprise_name"),
            "specialist_name": app_data.get("specialist_name"),
            "award_type": app_data.get("award_type"),
            "petition_number": app_data.get("petition_number"),
            "tenure_summary_years": app_data.get("tenure_summary_years"),
        },
        "checks": {
            "quota_ok": app_data.get("quota_ok"),
            "tenure_ok": app_data.get("tenure_ok"),
            "interval_ok": app_data.get("interval_ok"),
            "consent_pd": app_data.get("consent_pd"),
        },
    }

    manifest_path = package_dir / "manifest.json"
    summary_path = package_dir / "summary.html"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    summary_path.write_text(_render_summary_html(app_data), encoding="utf-8")

    package = SedExportPackage(
        application_id=app.id,
        status=SedPackageStatus.EXPORTED,
        package_key=str(package_dir),
        manifest_json=json.dumps(manifest, ensure_ascii=False),
    )
    db.add(package)
    await db.flush()

    app.sed_package_id = package.id
    await db.commit()

    return {
        "id": package.id,
        "status": package.status.value,
        "package_key": package.package_key,
        "manifest_path": str(manifest_path),
        "summary_path": str(summary_path),
    }
