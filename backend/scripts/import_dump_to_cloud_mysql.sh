#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="${1:-${PROJECT_ROOT}/backend/.env.cloud-mysql}"
DUMP_PATH="${DUMP_PATH:-${PROJECT_ROOT}/backend/migrations/mysql/mysql_full_dump.sql}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Missing env file: ${ENV_FILE}"
  echo "Create it from backend/.env.cloud-mysql.example with your cloud MySQL credentials."
  exit 1
fi

if [[ ! -f "${DUMP_PATH}" ]]; then
  echo "Missing dump: ${DUMP_PATH}"
  echo "Export local MySQL first, then rerun."
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "${ENV_FILE}"
set +a

MYSQL_HOST="${MYSQL_HOST:-${TIDB_HOST:-}}"
MYSQL_PORT="${MYSQL_PORT:-${TIDB_PORT:-3306}}"
MYSQL_DB="${MYSQL_DB:-${TIDB_DATABASE:-}}"
MYSQL_APP_USER="${MYSQL_APP_USER:-${MYSQL_USER:-}}"
MYSQL_APP_USER="${MYSQL_APP_USER:-${TIDB_USER:-}}"
MYSQL_APP_PASSWORD="${MYSQL_APP_PASSWORD:-${MYSQL_PASSWORD:-}}"
MYSQL_APP_PASSWORD="${MYSQL_APP_PASSWORD:-${TIDB_PASSWORD:-}}"
MYSQL_SSL="${MYSQL_SSL:-true}"

if [[ -z "${MYSQL_HOST}" || -z "${MYSQL_DB}" ]]; then
  echo "MYSQL_HOST/MYSQL_DB or TIDB_HOST/TIDB_DATABASE are required."
  exit 1
fi

if [[ -z "${MYSQL_APP_USER}" || -z "${MYSQL_APP_PASSWORD}" ]]; then
  echo "MYSQL_APP_USER/MYSQL_APP_PASSWORD are required."
  exit 1
fi

SSL_ARGS=()
if [[ "${MYSQL_SSL}" == "1" || "${MYSQL_SSL}" == "true" || "${MYSQL_SSL}" == "yes" ]]; then
  SSL_ARGS+=("--ssl-mode=REQUIRED")
fi

mysql \
  --host="${MYSQL_HOST}" \
  --port="${MYSQL_PORT}" \
  --user="${MYSQL_APP_USER}" \
  --password="${MYSQL_APP_PASSWORD}" \
  "${SSL_ARGS[@]}" \
  --default-character-set=utf8mb4 \
  "${MYSQL_DB}" < "${DUMP_PATH}"

mysql \
  --host="${MYSQL_HOST}" \
  --port="${MYSQL_PORT}" \
  --user="${MYSQL_APP_USER}" \
  --password="${MYSQL_APP_PASSWORD}" \
  "${SSL_ARGS[@]}" \
  --default-character-set=utf8mb4 \
  "${MYSQL_DB}" \
  --execute="DELETE FROM sessions; DELETE FROM users WHERE email LIKE '%@fieldmind.test';"

echo "Imported ${DUMP_PATH} into ${MYSQL_HOST}/${MYSQL_DB}."
