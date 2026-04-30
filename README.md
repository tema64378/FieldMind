# FieldMind

## Локальный запуск

### 1. Поднять MySQL

```bash
brew services start mysql
```

Проверка:

```bash
lsof -iTCP:3306 -sTCP:LISTEN -n -P
```

### 2. Подготовить базу

Если `backend/.env.mysql` уже заполнен, просто выполни:

```bash
./backend/scripts/mysql_local_bootstrap.sh
```

Скрипт:

- создаст базу `sport_complex_pro`
- создаст пользователя приложения
- импортирует demo-данные из `backend/data.db`

### 3. Запустить весь стек

```bash
./run-local-stack.sh
```

По умолчанию:

- фронт: `http://localhost:3000`
- API: `http://localhost:4000`

Если порты заняты:

```bash
FRONTEND_PORT=3005 BACKEND_PORT=4010 ./run-local-stack.sh
```

## Полезные команды

Только синхронизация SQLite -> MySQL:

```bash
./sync-mysql.sh
```

Только фронтенд:

```bash
cd frontend
npm run dev -- --host 0.0.0.0 --port 3000
```

Только API:

```bash
cd backend
PORT=4000 cargo run
```

## Архитектура

- `frontend/` — Vite + React SPA
- `backend/` — Rust API на Axum
- runtime базы — MySQL
- `backend/data.db` используется как legacy snapshot для импорта demo-данных

## Важно

- фронтенд в dev-режиме проксирует `/api` на локальный backend
- порт API теперь можно менять через `BACKEND_PORT`
- прокси во фронтенде автоматически подхватит этот порт через `VITE_PROXY_TARGET`
