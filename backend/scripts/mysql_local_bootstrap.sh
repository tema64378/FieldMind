#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

CLI_MYSQL_HOST="${MYSQL_HOST:-}"
CLI_MYSQL_PORT="${MYSQL_PORT:-}"
CLI_MYSQL_SOCKET="${MYSQL_SOCKET:-}"
CLI_MYSQL_ROOT_USER="${MYSQL_ROOT_USER:-}"
CLI_MYSQL_ROOT_PASSWORD="${MYSQL_ROOT_PASSWORD:-}"
CLI_MYSQL_DB="${MYSQL_DB:-}"
CLI_MYSQL_APP_USER="${MYSQL_APP_USER:-}"
CLI_MYSQL_APP_PASSWORD="${MYSQL_APP_PASSWORD:-}"

if [[ -f "${PROJECT_ROOT}/backend/.env.mysql" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${PROJECT_ROOT}/backend/.env.mysql"
  set +a
fi

MYSQL_HOST="${MYSQL_HOST:-127.0.0.1}"
MYSQL_PORT="${MYSQL_PORT:-3306}"
MYSQL_SOCKET="${MYSQL_SOCKET:-}"
MYSQL_ROOT_USER="${MYSQL_ROOT_USER:-root}"
MYSQL_ROOT_PASSWORD="${MYSQL_ROOT_PASSWORD:-}"
MYSQL_DB="${MYSQL_DB:-sport_complex_pro}"
MYSQL_APP_USER="${MYSQL_APP_USER:-sport_user}"
MYSQL_APP_PASSWORD="${MYSQL_APP_PASSWORD:-SportPass_2026!}"

[[ -n "${CLI_MYSQL_HOST}" ]] && MYSQL_HOST="${CLI_MYSQL_HOST}"
[[ -n "${CLI_MYSQL_PORT}" ]] && MYSQL_PORT="${CLI_MYSQL_PORT}"
[[ -n "${CLI_MYSQL_SOCKET}" ]] && MYSQL_SOCKET="${CLI_MYSQL_SOCKET}"
[[ -n "${CLI_MYSQL_ROOT_USER}" ]] && MYSQL_ROOT_USER="${CLI_MYSQL_ROOT_USER}"
[[ -n "${CLI_MYSQL_ROOT_PASSWORD}" ]] && MYSQL_ROOT_PASSWORD="${CLI_MYSQL_ROOT_PASSWORD}"
[[ -n "${CLI_MYSQL_DB}" ]] && MYSQL_DB="${CLI_MYSQL_DB}"
[[ -n "${CLI_MYSQL_APP_USER}" ]] && MYSQL_APP_USER="${CLI_MYSQL_APP_USER}"
[[ -n "${CLI_MYSQL_APP_PASSWORD}" ]] && MYSQL_APP_PASSWORD="${CLI_MYSQL_APP_PASSWORD}"

if ! command -v mysql >/dev/null 2>&1; then
  echo "Error: mysql client not found."
  echo "Install MySQL on macOS:"
  echo "  brew install mysql"
  echo "  brew services start mysql"
  exit 1
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 not found."
  exit 1
fi

MYSQL_ROOT_ARGS=(
  "--user=${MYSQL_ROOT_USER}"
  "--default-character-set=utf8mb4"
)

if [[ -n "${MYSQL_SOCKET}" ]]; then
  MYSQL_ROOT_ARGS+=("--socket=${MYSQL_SOCKET}")
else
  MYSQL_ROOT_ARGS+=("--host=${MYSQL_HOST}" "--port=${MYSQL_PORT}")
fi

if [[ -n "${MYSQL_ROOT_PASSWORD}" ]]; then
  MYSQL_ROOT_ARGS+=("--password=${MYSQL_ROOT_PASSWORD}")
fi

echo "[1/4] Creating database and application user..."
mysql "${MYSQL_ROOT_ARGS[@]}" <<SQL
DROP DATABASE IF EXISTS \`${MYSQL_DB}\`;
CREATE DATABASE IF NOT EXISTS \`${MYSQL_DB}\`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

DROP USER IF EXISTS '${MYSQL_APP_USER}'@'localhost';
DROP USER IF EXISTS '${MYSQL_APP_USER}'@'127.0.0.1';

CREATE USER '${MYSQL_APP_USER}'@'localhost' IDENTIFIED BY '${MYSQL_APP_PASSWORD}';
CREATE USER '${MYSQL_APP_USER}'@'127.0.0.1' IDENTIFIED BY '${MYSQL_APP_PASSWORD}';

GRANT ALL PRIVILEGES ON \`${MYSQL_DB}\`.* TO '${MYSQL_APP_USER}'@'localhost';
GRANT ALL PRIVILEGES ON \`${MYSQL_DB}\`.* TO '${MYSQL_APP_USER}'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

echo "[2/4] Exporting SQLite to MySQL dump..."
PYTHONDONTWRITEBYTECODE=1 python3 "${PROJECT_ROOT}/backend/scripts/export_sqlite_to_mysql_dump.py" \
  --sqlite "${PROJECT_ROOT}/backend/data.db" \
  --schema "${PROJECT_ROOT}/backend/migrations/mysql/schema.sql" \
  --output "${PROJECT_ROOT}/backend/migrations/mysql/mysql_full_dump.sql"

echo "[3/4] Recreating schema and importing dump..."
if [[ -z "${MYSQL_SOCKET}" ]]; then
  mysql \
    --host="${MYSQL_HOST}" \
    --port="${MYSQL_PORT}" \
    --user="${MYSQL_APP_USER}" \
    --password="${MYSQL_APP_PASSWORD}" \
    --default-character-set=utf8mb4 \
    "${MYSQL_DB}" < "${PROJECT_ROOT}/backend/migrations/mysql/mysql_full_dump.sql"
else
  mysql \
    --socket="${MYSQL_SOCKET}" \
    --user="${MYSQL_APP_USER}" \
    --password="${MYSQL_APP_PASSWORD}" \
    --default-character-set=utf8mb4 \
    "${MYSQL_DB}" < "${PROJECT_ROOT}/backend/migrations/mysql/mysql_full_dump.sql"
fi

echo "[4/4] Done."
echo
echo "MySQL Workbench connection:"
if [[ -n "${MYSQL_SOCKET}" ]]; then
  echo "  Socket: ${MYSQL_SOCKET}"
else
  echo "  Hostname: ${MYSQL_HOST}"
  echo "  Port: ${MYSQL_PORT}"
fi
echo "  Username: ${MYSQL_APP_USER}"
echo "  Password: ${MYSQL_APP_PASSWORD}"
echo "  Default Schema: ${MYSQL_DB}"
