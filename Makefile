.PHONY: backend-install backend-run backend-test backend-cov frontend-install frontend-dev frontend-build dev

backend-install:
	cd backend && python3 -m venv .venv && . .venv/bin/activate && pip install -U pip && pip install -e ".[dev]"

backend-run:
	cd backend && . .venv/bin/activate && uvicorn masterstvo48.main:app --reload --host 0.0.0.0 --port 8000

backend-test:
	cd backend && . .venv/bin/activate && pytest -q

backend-cov:
	cd backend && . .venv/bin/activate && pytest --cov=masterstvo48 --cov-report=term-missing --cov-report=html

frontend-install:
	cd frontend && npm install

frontend-dev:
	cd frontend && npm run dev

frontend-build:
	cd frontend && npm run build

docker-up:
	docker compose up --build
