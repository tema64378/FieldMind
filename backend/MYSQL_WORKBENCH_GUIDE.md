# MySQL Workbench: запуск и просмотр базы

## Как открыть

На Mac:

```bash
open -a "MySQL Workbench"
```

## Как создать подключение

1. Нажми `+` рядом с `MySQL Connections`
2. В `Connection Name` укажи `Sport Complex Pro`
3. В `Hostname` укажи `127.0.0.1`
4. В `Port` укажи `3306`
5. В `Username` укажи `sport_user`
6. Нажми `Store in Keychain` и введи пароль
7. В `Default Schema` укажи `sport_complex_pro`
8. Нажми `Test Connection`
9. Если тест прошел, нажми `OK`

## Как посмотреть базу

1. Открой подключение двойным кликом
2. Слева открой вкладку `SCHEMAS`
3. Найди `sport_complex_pro`
4. Открой `Tables`
5. Выбери нужную таблицу, например `members` или `payments`

## Как посмотреть содержимое таблицы

1. Нажми правой кнопкой по таблице
2. Выбери `Select Rows - Limit 1000`

Либо выполни запрос в SQL Editor:

```sql
SELECT id, name, email, membership, status
FROM members;
```

## Что показать на скрине для курсовой

Хороший скрин:

1. Слева видна схема `sport_complex_pro`
2. Видны таблицы
3. В центре открыт SQL Editor
4. Внизу показан результат запроса

Подходящий запрос:

```sql
SELECT COUNT(*) AS total_members
FROM members;
```

Или:

```sql
SELECT id, member, amount, status, date
FROM payments;
```

## Автоматический сценарий

В проекте есть скрипт:

```bash
./backend/scripts/mysql_local_bootstrap.sh
```

Он:

1. Создает базу MySQL
2. Создает пользователя приложения
3. Переносит данные из SQLite в MySQL
4. Выводит готовые параметры для MySQL Workbench
