#!/usr/bin/env bash
set -euo pipefail

# Однокомандный деплой «Мастерство 48» на VPS (Ubuntu/Debian).
# Использование:
#   chmod +x deploy.sh && ./deploy.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "==> Мастерство 48: деплой"

if ! command -v docker >/dev/null 2>&1; then
  echo "==> Docker не найден. Устанавливаю Docker..."
  curl -fsSL https://get.docker.com | sh
  sudo systemctl enable --now docker || true
fi

if docker compose version >/dev/null 2>&1; then
  DC="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  DC="docker-compose"
else
  echo "Ошибка: docker compose не найден. Установите Docker Compose и повторите."
  exit 1
fi

if [ ! -f .env ]; then
  echo "==> Создаю .env из .env.production.example"
  cp .env.production.example .env
  # Генерируем случайный SECRET_KEY, если доступен python3/openssl
  if command -v python3 >/dev/null 2>&1; then
    NEW_SECRET=$(python3 -c "import secrets; print(secrets.token_urlsafe(48))")
    sed -i "s|^SECRET_KEY=.*|SECRET_KEY=${NEW_SECRET}|" .env
  elif command -v openssl >/dev/null 2>&1; then
    NEW_SECRET=$(openssl rand -hex 32)
    sed -i "s|^SECRET_KEY=.*|SECRET_KEY=${NEW_SECRET}|" .env
  fi
  echo "==> Файл .env создан. Проверьте пароль БД и APP_PORT при необходимости."
fi

echo "==> Сборка и запуск контейнеров..."
$DC -f docker-compose.prod.yml --env-file .env up -d --build

echo "==> Ожидание запуска приложения..."
sleep 5

APP_PORT=$(grep -E '^APP_PORT=' .env | tail -n1 | cut -d= -f2- || echo 80)
APP_PORT=${APP_PORT:-80}

echo ""
echo "Готово."
echo "Приложение: http://<IP-ВАШЕГО-VPS>:${APP_PORT}"
echo "Health:     http://<IP-ВАШЕГО-VPS>:${APP_PORT}/api/health"
echo ""
echo "Полезные команды:"
echo "  $DC -f docker-compose.prod.yml --env-file .env logs -f app"
echo "  $DC -f docker-compose.prod.yml --env-file .env ps"
echo "  $DC -f docker-compose.prod.yml --env-file .env down"
