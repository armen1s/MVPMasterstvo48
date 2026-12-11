import pytest
from httpx import AsyncClient, ASGITransport


@pytest.mark.asyncio
async def test_public_and_flows():
    from app.main import app
    async with app.router.lifespan_context(app):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test", follow_redirects=True) as c:
            r = await c.get("/")
            assert r.status_code == 200
            assert "Мастерство 48" in r.text

            r = await c.get("/?q=REQ-2026-0418")
            assert r.status_code == 200
            assert "REQ-2026-0418" in r.text

            # applicant
            r = await c.post("/login", data={"login": "hr_nlmk", "password": "hr123"})
            assert r.status_code == 200
            assert "Мои заявки" in r.text
            r = await c.get("/cabinet/new")
            assert r.status_code == 200

        async with AsyncClient(transport=transport, base_url="http://test", follow_redirects=True) as c:
            # staff
            r = await c.post("/login", data={"login": "mpin", "password": "mpin123"})
            assert r.status_code == 200
            assert "Поток заявок" in r.text
            r = await c.get("/staff/rating")
            assert r.status_code == 200
            r = await c.get("/staff/registry")
            assert r.status_code == 200
            r = await c.get("/staff/dashboard")
            assert r.status_code == 200
