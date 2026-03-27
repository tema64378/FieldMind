#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="${PROJECT_ROOT}/backend"
FRONTEND_DIR="${PROJECT_ROOT}/frontend"

if [[ -f "${PROJECT_ROOT}/backend/.env.mysql" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${PROJECT_ROOT}/backend/.env.mysql"
  set +a
fi

SYNC_TO_MYSQL="${SYNC_TO_MYSQL:-0}"

if [[ "${SYNC_TO_MYSQL}" == "1" ]]; then
  echo "[prep] Importing legacy SQLite data into MySQL..."
  "${PROJECT_ROOT}/backend/scripts/mysql_local_bootstrap.sh"
fi

cleanup() {
  local exit_code=$?
  if [[ -n "${BACKEND_PID:-}" ]] && kill -0 "${BACKEND_PID}" >/dev/null 2>&1; then
    kill "${BACKEND_PID}" >/dev/null 2>&1 || true
  fi
  if [[ -n "${FRONTEND_PID:-}" ]] && kill -0 "${FRONTEND_PID}" >/dev/null 2>&1; then
    kill "${FRONTEND_PID}" >/dev/null 2>&1 || true
  fi
  exit "${exit_code}"
}

trap cleanup EXIT INT TERM

echo "[1/2] Starting Rust backend on http://localhost:4000"
(
  cd "${BACKEND_DIR}"
  cargo run
) &
BACKEND_PID=$!

echo "[2/2] Starting frontend on http://localhost:3000"
(
  cd "${FRONTEND_DIR}"
  npm run dev -- --host 0.0.0.0
) &
FRONTEND_PID=$!

echo
echo "Stack is starting."
echo "Frontend: http://localhost:3000"
echo "Backend:  http://localhost:4000"
echo
echo "Rust API runtime uses MySQL."
echo "Use SYNC_TO_MYSQL=1 only when you want to refresh MySQL from the legacy SQLite snapshot."

wait
