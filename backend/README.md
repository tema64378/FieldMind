# Backend (Rust)

Локальный API для Sport Complex Pro.

## Состав

- `src/main.rs` — сервер Axum, текущий runtime работает с MySQL
- `data.db` — legacy SQLite-снимок, нужен для импорта и демонстрационных данных
- `migrations/mysql/schema.sql` — схема для MySQL 8+
- `scripts/export_sqlite_to_mysql_dump.py` — экспорт данных из SQLite в MySQL SQL dump
- `scripts/mysql_migrate_from_sqlite.sh` — импорт в MySQL из уже созданных учетных данных
- `scripts/mysql_local_bootstrap.sh` — полный локальный bootstrap для MySQL
- `MYSQL_WORKBENCH_GUIDE.md` — пошаговая памятка по MySQL Workbench

## Локальный запуск API

```bash
cd /Users/akovlevartem/Documents/FieldMind/backend
cargo run
```

Порт по умолчанию: `4000`.

Перед первым запуском желательно один раз подготовить MySQL:

```bash
cd /Users/akovlevartem/Documents/FieldMind
cp backend/.env.mysql.example backend/.env.mysql
./backend/scripts/mysql_local_bootstrap.sh
```

## Проверка API

```bash
curl http://localhost:4000/api/ping
```

## Импорт legacy SQLite -> MySQL

Можно запускать двумя способами.

Вариант 1, напрямую через переменные:

```bash
cd /Users/akovlevartem/Documents/FieldMind

MYSQL_ROOT_PASSWORD='RootPass_2026!' \
MYSQL_APP_USER='sport_user' \
MYSQL_APP_PASSWORD='SportPass_2026!' \
MYSQL_DB='sport_complex_pro' \
./backend/scripts/mysql_local_bootstrap.sh
```

Вариант 2, через локальный файл `backend/.env.mysql`:

```bash
cp backend/.env.mysql.example backend/.env.mysql
```

Если MySQL на твоем Mac работает через socket, а не через `127.0.0.1:3306`, заполни:

```bash
MYSQL_SOCKET=/tmp/mysql.sock
```

После этого можно просто запускать:

```bash
cd /Users/akovlevartem/Documents/FieldMind
./backend/scripts/mysql_local_bootstrap.sh
```

После этого можно подключаться из MySQL Workbench:

- Hostname: `127.0.0.1`
- Port: `3306`
- Username: `sport_user`
- Password: `SportPass_2026!`
- Default Schema: `sport_complex_pro`

## Только экспорт SQL-дампа из SQLite

```bash
cd /Users/akovlevartem/Documents/FieldMind
python3 backend/scripts/export_sqlite_to_mysql_dump.py \
  --sqlite backend/data.db \
  --schema backend/migrations/mysql/schema.sql \
  --output backend/migrations/mysql/mysql_full_dump.sql
```

## Автоматизация локального запуска

Запуск всего стека:

```bash
cd /Users/akovlevartem/Documents/FieldMind
./run-local-stack.sh
```

Запуск стека с предварительным импортом legacy SQLite в MySQL:

```bash
cd /Users/akovlevartem/Documents/FieldMind
SYNC_TO_MYSQL=1 \
./run-local-stack.sh
```

Только импорт SQLite -> MySQL:

```bash
cd /Users/akovlevartem/Documents/FieldMind
./sync-mysql.sh
```

Если порт фронта или API занят, можно переопределить их без правки файлов:

```bash
cd /Users/akovlevartem/Documents/FieldMind
FRONTEND_PORT=3005 BACKEND_PORT=4010 ./run-local-stack.sh
```

## Переменные окружения API

- `PORT` — порт API (по умолчанию `4000`)
- `BACKEND_PORT` — порт API при запуске через `run-local-stack.sh`
- `FRONTEND_PORT` — порт фронтенда при запуске через `run-local-stack.sh`
- `MYSQL_HOST` — хост MySQL (по умолчанию `127.0.0.1`)
- `MYSQL_PORT` — порт MySQL (по умолчанию `3306`)
- `MYSQL_SOCKET` — socket MySQL, если используется вместо TCP
- `MYSQL_DB` — имя базы (по умолчанию `sport_complex_pro`)
- `MYSQL_APP_USER` / `MYSQL_USER` — пользователь приложения
- `MYSQL_APP_PASSWORD` / `MYSQL_PASSWORD` — пароль пользователя приложения

`RUST_DB_PATH` теперь не используется как основной runtime-путь. Он может оставаться только для legacy SQLite-утилит и старого импорта.
