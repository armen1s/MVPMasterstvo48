import pytest
from httpx import ASGITransport, AsyncClient


@pytest.fixture()
async def client(tmp_path, monkeypatch):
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


async def _login(client: AsyncClient, login: str, password: str) -> dict[str, str]:
    r = await client.post("/api/auth/login", json={"login": login, "password": password})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.mark.asyncio
async def test_internal_endpoints(client: AsyncClient):
    h = await _login(client, "mpin", "mpin123")

    r = await client.get("/api/internal/ratings", headers=h)
    assert r.status_code == 200
    assert len(r.json()) >= 1

    r = await client.get("/api/internal/enterprises", headers=h)
    assert r.status_code == 200
    ent_id = r.json()[0]["id"]

    r = await client.put(f"/api/internal/enterprises/{ent_id}", json={"annual_award_quota": 99}, headers=h)
    assert r.status_code == 200

    r = await client.get("/api/internal/registry", headers=h)
    assert r.status_code == 200

    r = await client.get("/api/internal/users", headers=h)
    assert r.status_code == 200

    r = await client.get("/api/internal/nominations", headers=h)
    assert r.status_code == 200
    assert len(r.json()) >= 1


@pytest.mark.asyncio
async def test_public_professions_and_status_not_found(client: AsyncClient):
    r = await client.get("/api/public/professions")
    assert r.status_code == 200
    assert len(r.json()) >= 1

    r = await client.get("/api/public/status/NOPE-000")
    assert r.status_code == 404


@pytest.mark.asyncio
async def test_register_and_login(client: AsyncClient):
    payload = {
        "login": "new_hr",
        "password": "secret123",
        "full_name": "Новый Кадровик",
        "role": "HR_PLANT",
        "enterprise_name": "ООО Тест",
        "inn": "1234567890",
        "email": "test@example.com",
        "phone": "+7 000 000-00-00",
        "position_title": "HR",
    }
    r = await client.post("/api/auth/register", json=payload)
    assert r.status_code == 201
    body = r.json()
    assert body["login"] == "new_hr"

    h = await _login(client, "new_hr", "secret123")
    me = await client.get("/api/auth/me", headers=h)
    assert me.status_code == 200
    assert me.json()["role"] == "HR_PLANT"


@pytest.mark.asyncio
async def test_invalid_login(client: AsyncClient):
    r = await client.post("/api/auth/login", json={"login": "mpin", "password": "wrong"})
    assert r.status_code == 401
