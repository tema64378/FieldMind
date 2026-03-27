#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

CLI_MYSQL_HOST="${MYSQL_HOST:-}"
CLI_MYSQL_PORT="${MYSQL_PORT:-}"
CLI_MYSQL_SOCKET="${MYSQL_SOCKET:-}"
CLI_MYSQL_USER="${MYSQL_USER:-}"
CLI_MYSQL_PASSWORD="${MYSQL_PASSWORD:-}"
CLI_MYSQL_DB="${MYSQL_DB:-}"

if [[ -f "${PROJECT_ROOT}/backend/.env.mysql" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${PROJECT_ROOT}/backend/.env.mysql"
  set +a
fi

SQLITE_PATH="${SQLITE_PATH:-backend/data.db}"
SCHEMA_PATH="${SCHEMA_PATH:-backend/migrations/mysql/schema.sql}"
DUMP_PATH="${DUMP_PATH:-backend/migrations/mysql/mysql_full_dump.sql}"

MYSQL_HOST="${MYSQL_HOST:-127.0.0.1}"
MYSQL_PORT="${MYSQL_PORT:-3306}"
MYSQL_SOCKET="${MYSQL_SOCKET:-}"
MYSQL_USER="${MYSQL_USER:-root}"
MYSQL_PASSWORD="${MYSQL_PASSWORD:-}"
MYSQL_DB="${MYSQL_DB:-sport_complex_pro}"

[[ -n "${CLI_MYSQL_HOST}" ]] && MYSQL_HOST="${CLI_MYSQL_HOST}"
[[ -n "${CLI_MYSQL_PORT}" ]] && MYSQL_PORT="${CLI_MYSQL_PORT}"
[[ -n "${CLI_MYSQL_SOCKET}" ]] && MYSQL_SOCKET="${CLI_MYSQL_SOCKET}"
[[ -n "${CLI_MYSQL_USER}" ]] && MYSQL_USER="${CLI_MYSQL_USER}"
[[ -n "${CLI_MYSQL_PASSWORD}" ]] && MYSQL_PASSWORD="${CLI_MYSQL_PASSWORD}"
[[ -n "${CLI_MYSQL_DB}" ]] && MYSQL_DB="${CLI_MYSQL_DB}"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 not found."
  echo "Install Python 3 and rerun."
  exit 1
fi

if ! command -v mysql >/dev/null 2>&1; then
  echo "Error: mysql client not found in PATH."
  echo "Install on macOS:"
  echo "  brew install mysql"
  echo "  brew services start mysql"
  echo "Then rerun this script."
  exit 1
fi

python3 backend/scripts/export_sqlite_to_mysql_dump.py \
  --sqlite "${SQLITE_PATH}" \
  --schema "${SCHEMA_PATH}" \
  --output "${DUMP_PATH}"

echo "[1/2] Dump generated: ${DUMP_PATH}"

echo "[2/2] Importing into MySQL database: ${MYSQL_DB}"
if [[ -n "${MYSQL_SOCKET}" ]]; then
  mysql \
    --socket="${MYSQL_SOCKET}" \
    --user="${MYSQL_USER}" \
    --password="${MYSQL_PASSWORD}" \
    --default-character-set=utf8mb4 \
    "${MYSQL_DB}" < "${DUMP_PATH}"
else
  mysql \
    --host="${MYSQL_HOST}" \
    --port="${MYSQL_PORT}" \
    --user="${MYSQL_USER}" \
    --password="${MYSQL_PASSWORD}" \
    --default-character-set=utf8mb4 \
    "${MYSQL_DB}" < "${DUMP_PATH}"
fi

echo "MySQL migration finished successfully."
