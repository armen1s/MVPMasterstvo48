import os
import importlib
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient


@pytest.fixture()
async def client(tmp_path, monkeypatch):
    # Изолируем тестовую БД и хранилище.
    db_path = tmp_path / "test.db"
    storage = tmp_path / "storage"
    monkeypatch.setenv("DATABASE_URL", f"sqlite+aiosqlite:///{db_path}")
    monkeypatch.setenv("STORAGE_LOCAL_PATH", str(storage))
    monkeypatch.setenv("SED_EXPORT_PATH", str(storage / "sed_packages"))
    monkeypatch.setenv("DEBUG", "false")

    from masterstvo48.config import get_settings
    get_settings.cache_clear()

    from masterstvo48.db.session import reset_engine
    reset_engine()

    from masterstvo48.main import create_app
    app = create_app()
    async with app.router.lifespan_context(app):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            yield ac

    reset_engine()
    get_settings.cache_clear()


@pytest.mark.asyncio
async def test_health_and_public_endpoints(client: AsyncClient):
    r = await client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    r = await client.get("/api/public/contests")
    assert r.status_code == 200
    assert isinstance(r.json(), list)

    r = await client.get("/api/public/rating")
    assert r.status_code == 200
    assert len(r.json()) >= 1

    r = await client.get("/api/public/status/REQ-2026-0418")
    assert r.status_code == 200
    assert "status_label" in r.json()


@pytest.mark.asyncio
async def test_login_and_internal_flow(client: AsyncClient):
    # login internal
    r = await client.post("/api/auth/login", json={"login": "mpin", "password": "mpin123"})
    assert r.status_code == 200
    token = r.json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}

    me = await client.get("/api/auth/me", headers=h)
    assert me.status_code == 200
    assert me.json()["role"] in {"MPIN_SPECIALIST", "MPIN_MANAGER", "ADMIN"}

    apps = await client.get("/api/internal/applications", headers=h)
    assert apps.status_code == 200
    assert len(apps.json()) >= 1
    app_id = apps.json()[0]["id"]

    # generate brief (Agent 3)
    brief = await client.post(f"/api/internal/applications/{app_id}/brief", headers=h)
    assert brief.status_code == 200
    assert brief.json().get("ai_brief_text")

    # extract tenure (Agent 1 / LangGraph)
    tenure = await client.post(f"/api/internal/applications/{app_id}/tenure/extract", headers=h)
    assert tenure.status_code == 200
    assert "tenure_result" in tenure.json()["extraction"]

    # dashboard + analytics (Agent 4)
    dash = await client.get("/api/internal/dashboard", headers=h)
    assert dash.status_code == 200
    assert dash.json()["total_applications"] >= 1

    analytics = await client.get("/api/internal/analytics", headers=h)
    assert analytics.status_code == 200
    assert "headline" in analytics.json()


@pytest.mark.asyncio
async def test_cabinet_create_precheck_submit_and_sed_export(client: AsyncClient):
    # external login
    r = await client.post("/api/auth/login", json={"login": "hr_nlmk", "password": "hr123"})
    assert r.status_code == 200
    ht = {"Authorization": f"Bearer {r.json()['access_token']}"}

    profile = await client.get("/api/cabinet/profile", headers=ht)
    assert profile.status_code == 200
    assert profile.json()["enterprise"]["full_name"]

    # create draft
    draft = {
        "flow": "AWARD",
        "full_name": "Тестов Тест Тестович",
        "birth_date": "1985-01-01",
        "profession": "Электрогазосварщик",
        "qualification_grade": 5,
        "position_title": "Сварщик",
        "is_mentor": False,
        "apprentices_count": 0,
        "last_award_year": None,
        "award_type": "GOVERNOR_GRATITUDE",
        "petition_number": "Исх. № ТЕСТ-1",
        "petition_date": "2026-12-10",
        "achievements_text": "Стабильные результаты и отсутствие брака.",
        "consent_pd": True,
        "tenure_records": [
            {
                "organization_name": "ПАО «НЛМК»",
                "position_title": "Сварщик",
                "start_date": "2010-01-01",
                "end_date": None,
                "is_industry": True,
            }
        ],
    }
    created = await client.post("/api/cabinet/applications", json=draft, headers=ht)
    assert created.status_code == 201
    app_id = created.json()["id"]

    precheck = await client.post(f"/api/cabinet/applications/{app_id}/precheck", headers=ht)
    assert precheck.status_code == 200
    assert precheck.json()["can_submit"] is True

    submitted = await client.post(f"/api/cabinet/applications/{app_id}/submit", headers=ht)
    assert submitted.status_code == 200
    assert submitted.json()["application"]["status"] == "SUBMITTED"

    # internal sees it and can export SED package
    r = await client.post("/api/auth/login", json={"login": "mpin", "password": "mpin123"})
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}

    sed = await client.post(f"/api/internal/applications/{app_id}/sed-export", headers=h)
    assert sed.status_code == 200
    pkg = sed.json()["package"]
    assert pkg["status"] == "EXPORTED"
    assert Path(pkg["manifest_path"]).exists()
    assert Path(pkg["summary_path"]).exists()


@pytest.mark.asyncio
async def test_status_transition_rejected(client: AsyncClient):
    # login internal
    r = await client.post("/api/auth/login", json={"login": "mpin", "password": "mpin123"})
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    apps = await client.get("/api/internal/applications", headers=h)
    # find a DRAFT or any; try invalid transition
    # Use first app and try an invalid jump
    app_id = apps.json()[0]["id"]
    bad = await client.patch(f"/api/internal/applications/{app_id}/status", json={"status": "DRAFT"}, headers=h)
    # DRAFT is not allowed from current status (most seeded are not DRAFT)
    assert bad.status_code == 400
