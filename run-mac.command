#!/usr/bin/env bash
set -euo pipefail

# -----------------------------------------------------------------------------
# Мастерство 48 — локальный запуск одной кнопкой для macOS
# -----------------------------------------------------------------------------
# Что делает скрипт:
# 1) переходит в папку проекта
# 2) при необходимости ставит Homebrew / Python / Node.js
# 3) устанавливает зависимости backend и frontend
# 4) собирает frontend
# 5) запускает сервер и открывает сайт в браузере
#
# Запуск: дважды кликнуть по run-mac.command
# Или из Terminal: ./run-mac.command
# -----------------------------------------------------------------------------

cd "$(dirname "$0")"
ROOT_DIR="$(pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
VENV_DIR="$BACKEND_DIR/.venv"
LOG_DIR="$ROOT_DIR/.local-run"
PID_FILE="$LOG_DIR/server.pid"
LOG_FILE="$LOG_DIR/server.log"
PORT="${PORT:-8001}"
HOST="${HOST:-127.0.0.1}"
URL="http://$HOST:$PORT"

mkdir -p "$LOG_DIR"

say_step() {
  printf "\n\033[1;34m==> %s\033[0m\n" "$1"
}

say_ok() {
  printf "\033[1;32m[OK]\033[0m %s\n" "$1"
}

say_warn() {
  printf "\033[1;33m[!]\033[0m %s\n" "$1"
}

say_err() {
  printf "\033[1;31m[Ошибка]\033[0m %s\n" "$1"
}

need_cmd() {
  command -v "$1" >/dev/null 2>&1
}

version_ge() {
  # version_ge current required  (major.minor)
  local current="$1"
  local required="$2"
  local c_major c_minor r_major r_minor
  c_major="${current%%.*}"
  c_minor="${current#*.}"; c_minor="${c_minor%%.*}"
  r_major="${required%%.*}"
  r_minor="${required#*.}"; r_minor="${r_minor%%.*}"
  if [ "$c_major" -gt "$r_major" ] 2>/dev/null; then return 0; fi
  if [ "$c_major" -eq "$r_major" ] 2>/dev/null && [ "$c_minor" -ge "$r_minor" ] 2>/dev/null; then return 0; fi
  return 1
}

open_url() {
  if need_cmd open; then
    open "$URL" >/dev/null 2>&1 || true
  fi
}

cleanup_on_fail() {
  local code=$?
  if [ "$code" -ne 0 ]; then
    say_err "Запуск не завершён. Лог: $LOG_FILE"
    say_err "Можно запустить ещё раз двойным кликом по run-mac.command"
  fi
}
trap cleanup_on_fail EXIT

say_step "Мастерство 48 — локальный запуск"
echo "Папка проекта: $ROOT_DIR"
echo "Адрес: $URL"

# --- macOS check ---
if [ "$(uname -s)" != "Darwin" ]; then
  say_err "Этот скрипт предназначен для macOS."
  exit 1
fi

# --- Xcode Command Line Tools (needed for Homebrew/git on clean Macs) ---
if ! xcode-select -p >/dev/null 2>&1; then
  say_step "Устанавливаются инструменты командной строки Apple (нужно один раз)"
  say_warn "Появится системное окно установки — подтвердите его."
  xcode-select --install || true
  echo "После завершения установки инструментов Apple запустите run-mac.command ещё раз."
  read -r -p "Нажмите Enter, чтобы закрыть окно..." _
  exit 0
fi

# --- Homebrew ---
ensure_brew() {
  if need_cmd brew; then
    eval "$(brew shellenv)"
    return 0
  fi

  if [ -x /opt/homebrew/bin/brew ]; then
    eval "$(/opt/homebrew/bin/brew shellenv)"
    return 0
  fi
  if [ -x /usr/local/bin/brew ]; then
    eval "$(/usr/local/bin/brew shellenv)"
    return 0
  fi

  say_step "Устанавливается Homebrew (менеджер пакетов для macOS)"
  say_warn "Потребуется пароль macOS (ввод не отображается) — это нормально."
  NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

  if [ -x /opt/homebrew/bin/brew ]; then
    eval "$(/opt/homebrew/bin/brew shellenv)"
  elif [ -x /usr/local/bin/brew ]; then
    eval "$(/usr/local/bin/brew shellenv)"
  fi

  if ! need_cmd brew; then
    say_err "Homebrew не установлен. Установите его вручную: https://brew.sh и запустите скрипт снова."
    exit 1
  fi
}

# --- Python ---
pick_python() {
  local candidate
  for candidate in python3.12 python3.11 python3; do
    if need_cmd "$candidate"; then
      local ver
      ver="$($candidate -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")' 2>/dev/null || true)"
      if [ -n "$ver" ] && version_ge "$ver" "3.11"; then
        echo "$candidate"
        return 0
      fi
    fi
  done
  return 1
}

ensure_python() {
  if PYTHON_BIN="$(pick_python)"; then
    say_ok "Python найден: $($PYTHON_BIN --version 2>&1)"
    return 0
  fi

  ensure_brew
  say_step "Устанавливается Python 3.11"
  brew list python@3.11 >/dev/null 2>&1 || brew install python@3.11
  brew link --overwrite python@3.11 >/dev/null 2>&1 || true

  if PYTHON_BIN="$(pick_python)"; then
    say_ok "Python установлен: $($PYTHON_BIN --version 2>&1)"
    return 0
  fi

  # Fallback to brew prefix
  if [ -x "$(brew --prefix)/opt/python@3.11/bin/python3.11" ]; then
    PYTHON_BIN="$(brew --prefix)/opt/python@3.11/bin/python3.11"
    say_ok "Python установлен: $($PYTHON_BIN --version 2>&1)"
    return 0
  fi

  say_err "Не удалось установить Python 3.11."
  exit 1
}

# --- Node.js ---
pick_node() {
  if need_cmd node; then
    local ver
    ver="$(node -v 2>/dev/null | sed 's/^v//' | cut -d. -f1)"
    if [ -n "$ver" ] && [ "$ver" -ge 20 ] 2>/dev/null; then
      echo "node"
      return 0
    fi
  fi
  return 1
}

ensure_node() {
  if NODE_BIN="$(pick_node)"; then
    say_ok "Node.js найден: $(node --version 2>&1)"
    return 0
  fi

  ensure_brew
  say_step "Устанавливается Node.js 20"
  brew list node@20 >/dev/null 2>&1 || brew install node@20
  brew link --overwrite node@20 >/dev/null 2>&1 || true

  # add to PATH for this session
  if [ -x "$(brew --prefix)/opt/node@20/bin/node" ]; then
    export PATH="$(brew --prefix)/opt/node@20/bin:$PATH"
  fi

  if NODE_BIN="$(pick_node)"; then
    say_ok "Node.js установлен: $(node --version 2>&1)"
    return 0
  fi

  # maybe node is installed but not as "node@20" keg
  if need_cmd node; then
    say_ok "Node.js найден: $(node --version 2>&1)"
    return 0
  fi

  say_err "Не удалось установить Node.js 20."
  exit 1
}

ensure_python
ensure_node

# --- stop previous run ---
if [ -f "$PID_FILE" ]; then
  OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" >/dev/null 2>&1; then
    say_step "Останавливаю предыдущий запуск (PID $OLD_PID)"
    kill "$OLD_PID" >/dev/null 2>&1 || true
    sleep 1
  fi
  rm -f "$PID_FILE"
fi

# also free the port if occupied
if lsof -ti tcp:"$PORT" >/dev/null 2>&1; then
  say_warn "Порт $PORT занят — освобождаю"
  lsof -ti tcp:"$PORT" | xargs kill >/dev/null 2>&1 || true
  sleep 1
fi

# --- backend ---
say_step "Подготавливаю backend (Python)"
cd "$BACKEND_DIR"

if [ ! -d "$VENV_DIR" ]; then
  "$PYTHON_BIN" -m venv "$VENV_DIR"
fi

# shellcheck disable=SC1091
source "$VENV_DIR/bin/activate"
python -m pip install --upgrade pip >/dev/null
python -m pip install -e ".[dev]" >"$LOG_DIR/pip-install.log" 2>&1
say_ok "Зависимости backend установлены"

# --- frontend ---
say_step "Собираю frontend"
cd "$FRONTEND_DIR"

# Use npm from PATH (may be brew keg)
if [ -x "$(brew --prefix 2>/dev/null)/opt/node@20/bin/npm" ]; then
  export PATH="$(brew --prefix)/opt/node@20/bin:$PATH"
fi

npm install --no-audit --no-fund >"$LOG_DIR/npm-install.log" 2>&1
npm run build >"$LOG_DIR/npm-build.log" 2>&1
say_ok "Frontend собран"

# --- run ---
say_step "Запускаю Мастерство 48"
cd "$BACKEND_DIR"
# shellcheck disable=SC1091
source "$VENV_DIR/bin/activate"

export MASTERSTVO48_DEBUG="${MASTERSTVO48_DEBUG:-false}"
export MASTERSTVO48_DEMO_MODE="${MASTERSTVO48_DEMO_MODE:-true}"

nohup python -m uvicorn masterstvo48.main:app --host "$HOST" --port "$PORT" >"$LOG_FILE" 2>&1 &
SERVER_PID=$!
echo "$SERVER_PID" > "$PID_FILE"

# wait for health
say_step "Ожидаю запуск сервера"
READY=0
for i in $(seq 1 60); do
  if curl -fsS "$URL/api/health" >/dev/null 2>&1; then
    READY=1
    break
  fi
  if ! kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    say_err "Сервер завершился во время запуска. См. лог: $LOG_FILE"
    tail -n 40 "$LOG_FILE" || true
    exit 1
  fi
  sleep 1
done

if [ "$READY" -ne 1 ]; then
  say_err "Сервер не ответил за 60 секунд. См. лог: $LOG_FILE"
  tail -n 40 "$LOG_FILE" || true
  exit 1
fi

say_ok "Сервер запущен (PID $SERVER_PID)"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Мастерство 48 запущен"
echo "  Сайт:            $URL"
echo "  Внешний кабинет: $URL/login      (логин: hr_nlmk / пароль: hr123)"
echo "  Внутренний контур: $URL/login/internal (логин: mpin / пароль: mpin123)"
echo "  Лог сервера:     $LOG_FILE"
echo "  Остановка:       kill \$(cat \"$PID_FILE\")"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

open_url

say_ok "Готово. Окно можно закрыть — сервер продолжит работать."
say_warn "Чтобы остановить сервер: откройте Terminal и выполните: kill \$(cat \"$PID_FILE\")"
echo ""
read -r -p "Нажмите Enter, чтобы закрыть это окно..." _
