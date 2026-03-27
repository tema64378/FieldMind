#!/usr/bin/env python3
"""
Populate SQLite with a larger deterministic demo dataset for presentations.
"""

from __future__ import annotations

import random
import sqlite3
from datetime import date, timedelta
from pathlib import Path


DB_PATH = Path("backend/data.db")
SEED = 20260319

TRAINERS = [
    ("Алина Романова", "Функциональный тренинг", "7 лет", 4.9),
    ("Дмитрий Власов", "Силовая подготовка", "10 лет", 4.8),
    ("Ольга Терехова", "Йога и мобильность", "9 лет", 5.0),
    ("Максим Егоров", "Плавание", "6 лет", 4.7),
    ("Наталья Соколова", "Пилатес", "8 лет", 4.9),
    ("Антон Григорьев", "Единоборства", "11 лет", 4.8),
    ("Елена Морозова", "Групповые программы", "5 лет", 4.6),
    ("Игорь Демидов", "Кроссфит", "7 лет", 4.8),
]

MEMBERS = [
    "Артем Фролов", "Виктория Смирнова", "Илья Новиков", "Марина Павлова",
    "Кирилл Орлов", "Софья Белова", "Денис Лавров", "Полина Кузьмина",
    "Тимур Серов", "Екатерина Жукова", "Никита Воронцов", "Дарья Галкина",
    "Павел Миронов", "Алина Семенова", "Роман Крылов", "Вероника Лебедева",
    "Степан Климов", "Юлия Чернова", "Глеб Киселев", "Ксения Матвеева",
    "Лев Тарасов", "Анастасия Игнатова", "Матвей Королев", "Арина Федорова",
    "Михаил Богданов", "Елизавета Николаева", "Федор Самсонов", "Мария Ермакова",
]

MEMBERSHIPS = ["Базовый", "Стандарт", "Премиум", "Корпоративный"]
STATUSES = ["Активный", "Активный", "Активный", "Заморожен"]
PAYMENT_METHODS = ["Карта", "СБП", "Наличные", "Банк перевод"]
PAYMENT_STATUSES = ["Оплачен", "Оплачен", "Оплачен", "Не оплачен", "Ошибка"]
DEAL_STAGES = ["Лид", "Переговоры", "Предложение", "Оплата", "Успешно"]
CLASS_LEVELS = ["Начинающие", "Средние", "Продвинутые", "Все уровни"]


def slugify(name: str) -> str:
    translit = {
        "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e",
        "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m",
        "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u",
        "ф": "f", "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "",
        "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya", " ": ".", "-": ".",
    }
    out = []
    for char in name.lower():
        out.append(translit.get(char, char))
    return "".join(out)


def reset_demo_rows(conn: sqlite3.Connection) -> None:
    conn.execute("DELETE FROM notifications WHERE refType = 'seed'")
    conn.execute("DELETE FROM crm_notes WHERE text LIKE 'Клиент интересуется персональными тренировками, сегмент %'")
    conn.execute("DELETE FROM bookings WHERE member IN ({})".format(",".join("?" for _ in MEMBERS)), MEMBERS)
    conn.execute("DELETE FROM payments WHERE member IN ({})".format(",".join("?" for _ in MEMBERS)), MEMBERS)
    conn.execute("DELETE FROM deals WHERE client IN ({})".format(",".join("?" for _ in MEMBERS)), MEMBERS)
    conn.execute("DELETE FROM classes WHERE name IN ({})".format(",".join("?" for _ in [
        "Утренний функционал", "Силовая база", "Мобильность и спина", "Аква-интенсив",
        "Пилатес Core", "Бокс техника", "Dance Mix", "Cross Training",
    ])), [
        "Утренний функционал", "Силовая база", "Мобильность и спина", "Аква-интенсив",
        "Пилатес Core", "Бокс техника", "Dance Mix", "Cross Training",
    ])
    conn.execute("DELETE FROM trainers WHERE email LIKE 'trainer.%@club.local'")
    conn.execute("DELETE FROM members WHERE email LIKE 'member.%@club.local'")


def insert_trainers(conn: sqlite3.Connection) -> list[tuple[int, str]]:
    rows = []
    for idx, (name, specialty, experience, rating) in enumerate(TRAINERS, start=1):
        email = f"trainer.{idx:02d}@club.local"
        phone = f"+7 (901) 30{idx:02d}-{idx:02d}-{(idx * 7) % 100:02d}"
        conn.execute(
            """
            INSERT INTO trainers (name, email, phone, specialty, experience, members, rating)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (name, email, phone, specialty, experience, 0, rating),
        )
        trainer_id = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
        rows.append((trainer_id, name))
    return rows


def insert_members(conn: sqlite3.Connection) -> list[str]:
    today = date.today()
    names = []
    for idx, name in enumerate(MEMBERS, start=1):
        email = f"member.{idx:02d}@club.local"
        phone = f"+7 (915) 4{idx:02d}-{(idx * 3) % 100:02d}-{(idx * 9) % 100:02d}"
        membership = MEMBERSHIPS[idx % len(MEMBERSHIPS)]
        status = STATUSES[idx % len(STATUSES)]
        join_date = (today - timedelta(days=idx * 11)).isoformat()
        conn.execute(
            """
            INSERT INTO members (name, email, phone, membership, joinDate, status)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (name, email, phone, membership, join_date, status),
        )
        names.append(name)
    return names


def insert_classes(conn: sqlite3.Connection, trainers: list[tuple[int, str]]) -> list[tuple[int, str]]:
    templates = [
        "Утренний функционал", "Силовая база", "Мобильность и спина", "Аква-интенсив",
        "Пилатес Core", "Бокс техника", "Dance Mix", "Cross Training",
    ]
    classes = []
    for idx, title in enumerate(templates, start=1):
        trainer_id, trainer_name = trainers[(idx - 1) % len(trainers)]
        class_name = title
        schedule = f"{['пн','вт','ср','чт','пт','сб'][idx % 6]} - {8 + idx:02d}:00"
        capacity = 10 + idx * 2
        level = CLASS_LEVELS[idx % len(CLASS_LEVELS)]
        conn.execute(
            """
            INSERT INTO classes (name, trainerId, trainerName, schedule, capacity, enrolled, level)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (class_name, trainer_id, trainer_name, schedule, capacity, 0, level),
        )
        class_id = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
        classes.append((class_id, class_name))
    return classes


def insert_bookings(conn: sqlite3.Connection, members: list[str], classes: list[tuple[int, str]]) -> None:
    today = date.today()
    for idx, member_name in enumerate(members, start=1):
        class_id, class_name = classes[idx % len(classes)]
        slot_date = (today + timedelta(days=(idx % 14) + 1)).isoformat()
        slot_time = f"{7 + (idx % 11):02d}:00"
        status = "Подтверждено" if idx % 5 else "Ожидает"
        conn.execute(
            """
            INSERT INTO bookings (member, classId, className, date, time, status)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (member_name, class_id, class_name, slot_date, slot_time, status),
        )


def insert_payments(conn: sqlite3.Connection, members: list[str]) -> None:
    today = date.today()
    for idx, member_name in enumerate(members, start=1):
        amount = 1800 + (idx % 6) * 1200
        payment_date = (today - timedelta(days=idx % 17)).isoformat()
        method = PAYMENT_METHODS[idx % len(PAYMENT_METHODS)]
        status = PAYMENT_STATUSES[idx % len(PAYMENT_STATUSES)]
        provider = "YooKassa" if idx % 3 == 0 else "CloudPayments" if idx % 4 == 0 else "Manual"
        conn.execute(
            """
            INSERT INTO payments (member, amount, method, date, status, receiptId, provider)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (member_name, amount, method, payment_date, status, None, provider),
        )


def insert_deals(conn: sqlite3.Connection, members: list[str]) -> None:
    today = date.today()
    offers = [
        "Абонемент на 6 месяцев", "Персональный пакет", "Семейный тариф",
        "Корпоративный фитнес", "Премиум карта", "Плавание + зал",
    ]
    managers = ["Ирина", "Антон", "Марина", "Евгений"]
    for idx, member_name in enumerate(members[:20], start=1):
        value = 12000 + idx * 1750
        stage = DEAL_STAGES[idx % len(DEAL_STAGES)]
        probability = 25 + (idx * 7) % 70
        manager = managers[idx % len(managers)]
        next_step = "Перезвонить клиенту" if idx % 2 else "Отправить предложение"
        deal_date = (today - timedelta(days=idx * 2)).isoformat()
        conn.execute(
            """
            INSERT INTO deals (client, offer, value, stage, probability, manager, nextStep, date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (member_name, offers[idx % len(offers)], value, stage, probability, manager, next_step, deal_date),
        )


def insert_notes_and_notifications(conn: sqlite3.Connection, members: list[str]) -> None:
    today = date.today()
    for idx, member_name in enumerate(members[:12], start=1):
        member_id = conn.execute(
            "SELECT id FROM members WHERE name = ? AND email LIKE 'member.%@club.local' LIMIT 1",
            (member_name,),
        ).fetchone()
        if not member_id:
            continue
        conn.execute(
            "INSERT INTO crm_notes (memberId, text, createdAt) VALUES (?, ?, ?)",
            (member_id[0], f"Клиент интересуется персональными тренировками, сегмент {idx}.", (today - timedelta(days=idx)).isoformat()),
        )

    notifications = [
        ("Продажи", "Новый теплый лид", "В отдел продаж поступил новый лид с сайта."),
        ("Финансы", "Есть неоплаченный счет", "Проверьте клиентов со статусом 'Не оплачен'."),
        ("Тренировки", "Перегруженная группа", "На утренний функционал осталось 2 места."),
        ("CRM", "Нужно продление", "У 5 клиентов заканчивается абонемент в течение недели."),
    ]
    for idx, (ntype, title, message) in enumerate(notifications, start=1):
        conn.execute(
            """
            INSERT INTO notifications (type, title, message, createdAt, isRead, refType, refId)
            VALUES (?, ?, ?, ?, 0, 'seed', ?)
            """,
            (ntype, title, message, f"{today.isoformat()} 10:{idx:02d}", str(idx)),
        )


def refresh_trainer_counts(conn: sqlite3.Connection) -> None:
    trainer_rows = conn.execute("SELECT id, name FROM trainers WHERE email LIKE 'trainer.%@club.local'").fetchall()
    for trainer_id, trainer_name in trainer_rows:
        count = conn.execute(
            "SELECT COUNT(*) FROM classes WHERE trainerId = ? OR trainerName = ?",
            (trainer_id, trainer_name),
        ).fetchone()[0]
        conn.execute("UPDATE trainers SET members = ? WHERE id = ?", (8 + count * 3, trainer_id))


def refresh_class_enrollment(conn: sqlite3.Connection) -> None:
    class_rows = conn.execute(
        "SELECT id, name FROM classes WHERE name IN ({})".format(",".join("?" for _ in [
            "Утренний функционал", "Силовая база", "Мобильность и спина", "Аква-интенсив",
            "Пилатес Core", "Бокс техника", "Dance Mix", "Cross Training",
        ])),
        [
            "Утренний функционал", "Силовая база", "Мобильность и спина", "Аква-интенсив",
            "Пилатес Core", "Бокс техника", "Dance Mix", "Cross Training",
        ],
    ).fetchall()
    for class_id, class_name in class_rows:
        enrolled = conn.execute(
            """
            SELECT COUNT(*) FROM bookings
            WHERE classId = ? OR className = ?
            """,
            (class_id, class_name),
        ).fetchone()[0]
        conn.execute("UPDATE classes SET enrolled = ? WHERE id = ?", (enrolled, class_id))


def main() -> int:
    if not DB_PATH.exists():
        raise FileNotFoundError(f"SQLite database not found: {DB_PATH}")

    random.seed(SEED)
    conn = sqlite3.connect(DB_PATH)
    try:
        conn.execute("PRAGMA foreign_keys = ON;")
        with conn:
            reset_demo_rows(conn)
            trainers = insert_trainers(conn)
            members = insert_members(conn)
            classes = insert_classes(conn, trainers)
            insert_bookings(conn, members, classes)
            insert_payments(conn, members)
            insert_deals(conn, members)
            insert_notes_and_notifications(conn, members)
            refresh_trainer_counts(conn)
            refresh_class_enrollment(conn)
        print("Demo dataset inserted successfully.")
        print(f"Members added: {len(members)}")
        print(f"Trainers added: {len(trainers)}")
        print(f"Classes added: {len(classes)}")
    finally:
        conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
