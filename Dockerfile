# --- Frontend build ---
FROM node:22-alpine AS frontend-build
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# --- Backend + static frontend ---
FROM python:3.11-slim
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY backend/pyproject.toml /app/backend/pyproject.toml
COPY backend/src /app/backend/src
COPY README.md /app/README.md

RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -e "/app/backend" \
    && pip install --no-cache-dir asyncpg

# Built frontend
COPY --from=frontend-build /frontend/dist /app/frontend/dist

# Runtime dirs
RUN mkdir -p /app/storage /app/storage/sed_packages

WORKDIR /app/backend
EXPOSE 8000

CMD ["uvicorn", "masterstvo48.main:app", "--host", "0.0.0.0", "--port", "8000"]
