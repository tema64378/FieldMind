#!/usr/bin/env python3
from __future__ import annotations

import argparse
import os
import ssl as ssl_lib
from pathlib import Path

import pymysql


def load_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip("'\"")
    return values


def split_sql(sql: str) -> list[str]:
    statements: list[str] = []
    current: list[str] = []
    quote: str | None = None
    escape = False

    for char in sql:
        current.append(char)

        if escape:
            escape = False
            continue
        if char == "\\":
            escape = True
            continue
        if quote:
            if char == quote:
                quote = None
            continue
        if char in ("'", '"', "`"):
            quote = char
            continue
        if char == ";":
            statement = "".join(current).strip()
            current = []
            if statement:
                statements.append(statement)

    tail = "".join(current).strip()
    if tail:
        statements.append(tail)
    return statements


def clean_dump(sql: str) -> str:
    sql = sql.replace(
        "`created_at` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT (now())",
        "`created_at` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT ''",
    )
    kept: list[str] = []
    for raw_line in sql.splitlines():
        line = raw_line.strip()
        if not line:
            kept.append(raw_line)
            continue
        if line.startswith("--"):
            continue
        if line.startswith("/*!") and line.endswith("*/;"):
            continue
        if line.startswith("SET @"):
            continue
        if line.startswith("SET @@"):
            continue
        if line.startswith("LOCK TABLES") or line.startswith("UNLOCK TABLES"):
            continue
        kept.append(raw_line)
    return "\n".join(kept)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--env", default="backend/.env.cloud-mysql")
    parser.add_argument("--dump", default="backend/migrations/mysql/mysql_full_dump.sql")
    args = parser.parse_args()

    env = {**os.environ, **load_env(Path(args.env))}
    host = env.get("MYSQL_HOST") or env.get("TIDB_HOST")
    port = int(env.get("MYSQL_PORT") or env.get("TIDB_PORT") or "3306")
    database = env.get("MYSQL_DB") or env.get("TIDB_DATABASE")
    user = env.get("MYSQL_APP_USER") or env.get("MYSQL_USER") or env.get("TIDB_USER")
    password = env.get("MYSQL_APP_PASSWORD") or env.get("MYSQL_PASSWORD") or env.get("TIDB_PASSWORD")

    if not all([host, database, user, password]):
        raise SystemExit("Missing host/database/user/password in env file")

    ssl_enabled = (env.get("MYSQL_SSL") or "true").lower() not in {"0", "false", "no", "disabled"}
    ssl_context = None
    if ssl_enabled:
        ca_path = env.get("MYSQL_SSL_CA") or env.get("TIDB_CA") or "/etc/ssl/cert.pem"
        if Path(ca_path).exists():
            ssl_context = ssl_lib.create_default_context(cafile=ca_path)
        else:
            ssl_context = ssl_lib.create_default_context()

    root_conn = pymysql.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        ssl=ssl_context,
        charset="utf8mb4",
        autocommit=True,
        connect_timeout=20,
    )
    with root_conn.cursor() as cursor:
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{database}`")
    root_conn.close()

    conn = pymysql.connect(
        host=host,
        port=port,
        user=user,
        password=password,
        database=database,
        ssl=ssl_context,
        charset="utf8mb4",
        autocommit=True,
        connect_timeout=20,
    )

    dump = clean_dump(Path(args.dump).read_text(encoding="utf-8"))
    statements = split_sql(dump)
    executed = 0

    with conn.cursor() as cursor:
        cursor.execute("SET FOREIGN_KEY_CHECKS=0")
        for statement in statements:
            stripped = statement.strip()
            if not stripped:
                continue
            cursor.execute(stripped)
            executed += 1
        cursor.execute("DELETE FROM sessions")
        cursor.execute("DELETE FROM users WHERE email LIKE '%@fieldmind.test'")
        cursor.execute("DELETE FROM members WHERE email LIKE '%@fieldmind.test'")
        cursor.execute("SET FOREIGN_KEY_CHECKS=1")
        cursor.execute("SELECT COUNT(*) FROM members")
        members_count = cursor.fetchone()[0]

    conn.close()
    print(f"Imported {executed} statements into {host}/{database}. members={members_count}")


if __name__ == "__main__":
    main()
