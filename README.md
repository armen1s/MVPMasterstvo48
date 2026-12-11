# Мастерство 48

Рабочий MVP веб-проекта «Мастерство 48» (МПИН Липецкой области): единая система региональных наград, конкурсов «Лучший по профессии» и отраслевого рейтинга специалистов.

Проект собран по материалам из репозитория (ТЗ, картирование процесса, BSA/ER-диаграммы, брендбук и прототипы).

## Что реализовано

### Три контура (единая система)
- **Публичный портал** (`/`) — направления, номинации/график, публичный рейтинг, порядок подачи, проверка статуса заявки, нормативные документы, переход в кабинет.
- **Внешний кабинет заявителя** (`/cabinet`) — авторизация, мои заявки, создание/предпроверка/отправка заявки, профиль организации и квота, рейтинг.
- **Внутренний контур** (`/internal`) — очередь заявок, карточка заявки, проверка стажа/заключение, смена статусов, формирование пакета для СЭД, предприятия и квоты, мониторинг, реестр наград, пользователи.

### Детерминированная бизнес-логика (код)
- проверка годовой квоты предприятия;
- проверка межмедального интервала (3 года);
- расчёт отраслевого/общего стажа (календарная математика);
- проверка нормативов стажа по виду награды;
- машина статусов заявки;
- расчёт сквозного рейтинга по профессии (прозрачная формула).

### AI-контур (изолированно, по ТЗ)
- **Агент 1 (LangGraph, StateGraph)** — разбор/нормализация стажа: source -> extract -> confidence/HITL-ветвление -> детерминированный tool расчёта стажа -> результат.
- **Агент 3 (LangChain LCEL + Pydantic)** — краткое структурированное заключение по кандидату (светофор проверок).
- **Агент 4 (LangChain + read-only агрегаты)** — кадровая аналитика/сводка для мониторинга.

> В MVP используется безопасный fallback-провайдер (без внешних LLM/OCR и без передачи данных вовне). Архитектура провайдеров позволяет подключить локальную модель/OCR в контуре ЦОД.

### Интеграции (этап 1, адаптеры)
- хранилище файлов: локальное (интерфейс под S3/MinIO);
- выгрузка в СЭД «ДЕЛО»: формирование пакета (manifest.json + summary.html) и фиксация статуса;
- точки расширения под ЕГРЮЛ/ЕСИА/прямой API СЭД/ЭКГ.

## Стек

- Backend: Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), Alembic-ready структура, SQLite (локально) / PostgreSQL (docker).
- AI: LangGraph, LangChain Core.
- Frontend: React + TypeScript + Vite.
- Тесты: pytest, pytest-cov.
- Инфра: Docker Compose.

## Быстрый запуск (локально, без Docker)

### 1) Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -U pip
pip install -e ".[dev]"
uvicorn masterstvo48.main:app --reload --host 0.0.0.0 --port 8000
```

Backend: http://localhost:8000  
Health: http://localhost:8000/api/health

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173 (проксирует `/api` на backend).

### Вариант «одним процессом» (после сборки фронтенда)
```bash
cd frontend && npm run build
cd ../backend && source .venv/bin/activate && uvicorn masterstvo48.main:app --host 0.0.0.0 --port 8000
```
Открыть: http://localhost:8000

## Деплой на VPS одной командой (рекомендуется)

```bash
chmod +x deploy.sh && ./deploy.sh
```

Скрипт:
- установит Docker (если его нет, Ubuntu/Debian);
- создаст `.env` из `.env.production.example` и сгенерирует `SECRET_KEY`;
- соберёт и запустит production-контейнеры (`docker-compose.prod.yml`).

После запуска приложение будет доступно на `http://<IP-VPS>:80` (порт задаётся `APP_PORT` в `.env`).

Полезные команды:
```bash
docker compose -f docker-compose.prod.yml --env-file .env logs -f app
docker compose -f docker-compose.prod.yml --env-file .env ps
docker compose -f docker-compose.prod.yml --env-file .env down
```

## Локальный запуск в Docker (dev)
```bash
docker compose up --build
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- PostgreSQL: localhost:5432
- MinIO: http://localhost:9000 (console :9001)

## Демо-учётные записи

### Внешний кабинет
- `hr_nlmk` / `hr123` — кадровая служба предприятия (ПАО «НЛМК»)
- `hr_lmz` / `lmz123` — кадровая служба предприятия (ЛМЗ)
- `spo_lmk` / `spo123` — колледж/СПО
- `master_ip` / `ip123` — ИП/самозанятый специалист

### Внутренний контур
- `mpin` / `mpin123` — специалист МПИН
- `minister` / `min123` — руководитель МПИН
- `jury` / `jury123` — член комиссии / эксперт
- `ugs` / `ugs123` — Управление госслужбы
- `admin` / `admin123` — администратор

## Тесты и покрытие

```bash
cd backend
source .venv/bin/activate
pytest -q
pytest --cov=masterstvo48 --cov-report=term-missing
```

## Структура

```text
backend/
  src/masterstvo48/
    api/                # FastAPI роутеры и зависимости
    domain/             # enums/labels + детерминированные правила
    models/             # SQLAlchemy модели
    schemas/            # Pydantic-схемы
    services/           # бизнес-сервисы/use-cases
    ai/                 # Agent 1 (LangGraph), Agent 3/4 (LangChain)
    integrations/       # storage, SED package, внешние адаптеры
    db/                 # engine/session/base
  tests/
frontend/
  src/
    pages/public/       # портал
    pages/auth/         # вход/регистрация
    pages/cabinet/      # внешний кабинет
    pages/internal/     # внутренний контур
    shared/lib/         # API client
    styles/             # брендбук/стили
```

## Примечания по безопасности и архитектуре
- Авторизация обязательна для внешнего и внутреннего кабинетов (без автовхода).
- Бизнес-решения (квоты/сроки/стаж/статусы/рейтинг) принимаются детерминированным кодом.
- AI используется только для извлечения/суммаризации/аналитики и не подменяет юридически значимое решение.
- В UI нет технических упоминаний «ИИ/нейросети/стек» в пользовательских сценариях.
