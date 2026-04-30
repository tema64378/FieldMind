#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ENV_FILE="${1:-${PROJECT_ROOT}/backend/.env.cloud-mysql}"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "Missing env file: ${ENV_FILE}"
  echo "Create it from backend/.env.cloud-mysql.example with your cloud MySQL credentials."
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

cd "${PROJECT_ROOT}/backend"

npx vercel env add MYSQL_HOST production --value "${MYSQL_HOST}" --yes --force
npx vercel env add MYSQL_PORT production --value "${MYSQL_PORT}" --yes --force
npx vercel env add MYSQL_DB production --value "${MYSQL_DB}" --yes --force
npx vercel env add MYSQL_APP_USER production --value "${MYSQL_APP_USER}" --yes --force
npx vercel env add MYSQL_APP_PASSWORD production --value "${MYSQL_APP_PASSWORD}" --yes --force
npx vercel env add MYSQL_SSL production --value "${MYSQL_SSL}" --yes --force

echo "Vercel production env vars updated for field-mind-api."
