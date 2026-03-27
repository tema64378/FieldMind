#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"

if [[ -f "${PROJECT_ROOT}/backend/.env.mysql" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "${PROJECT_ROOT}/backend/.env.mysql"
  set +a
fi

echo "Synchronizing SQLite data into MySQL..."
"${PROJECT_ROOT}/backend/scripts/mysql_local_bootstrap.sh"

echo
echo "Done. You can now open MySQL Workbench with:"
echo 'open -a "MySQL Workbench"'
