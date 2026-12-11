#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"
echo "==> Мастерство 48 (Вариант 2): деплой"
if ! command -v docker >/dev/null 2>&1; then
  echo "==> Docker не найден. Устанавливаю Docker..."
  curl -fsSL https://get.docker.com | sh
  sudo systemctl enable --now docker || true
fi
if docker compose version >/dev/null 2>&1; then DC="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then DC="docker-compose"
else echo "Ошибка: docker compose не найден."; exit 1; fi
if [ ! -f .env ]; then
  cp .env.production.example .env
  if command -v python3 >/dev/null 2>&1; then
    NEW_SECRET=$(python3 -c "import secrets; print(secrets.token_urlsafe(48))")
    sed -i "s|^SECRET_KEY=.*|SECRET_KEY=${NEW_SECRET}|" .env
  fi
  echo "==> Создан .env"
fi
$DC -f docker-compose.prod.yml --env-file .env up -d --build
echo "==> Готово. Приложение: http://<IP-VPS>:${APP_PORT:-80}"
