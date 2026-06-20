const path = require('path');
const BACKEND = path.join(__dirname, '../backend');
require(path.join(BACKEND, 'node_modules/dotenv')).config({ path: path.join(BACKEND, '.env') });
const mysql = require(path.join(BACKEND, 'node_modules/mysql2/promise'));
const bcrypt = require(path.join(BACKEND, 'node_modules/bcryptjs'));

async function seed() {
  const pool = await mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'organizer',
    charset: 'utf8mb4'
  });

  await pool.query('SET NAMES utf8mb4');
  await pool.query('DELETE FROM reminders');
  await pool.query('DELETE FROM notes');
  await pool.query('DELETE FROM tasks');
  await pool.query('DELETE FROM events');
  await pool.query('DELETE FROM users');
  await pool.query('ALTER TABLE reminders AUTO_INCREMENT = 1');
  await pool.query('ALTER TABLE notes AUTO_INCREMENT = 1');
  await pool.query('ALTER TABLE tasks AUTO_INCREMENT = 1');
  await pool.query('ALTER TABLE events AUTO_INCREMENT = 1');
  await pool.query('ALTER TABLE users AUTO_INCREMENT = 1');

  const userHash = await bcrypt.hash('demo1234', 10);
  const [userResult] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    ['Валерія Бєлік', 'val@organizer.com', userHash, 'user']
  );
  const userId = userResult.insertId;

  const adminHash = await bcrypt.hash('admin1234', 10);
  await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    ['Адміністратор', 'admin@organizer.com', adminHash, 'admin']
  );

  const tasks = [
    ['Розробити модуль авторизації', 'JWT + bcryptjs, захист маршрутів', 'Готове', 'Високий', '2025-07-05'],
    ['Спроектувати схему БД', 'Таблиці users, events, tasks, notes', 'Готове', 'Високий', '2025-07-03'],
    ['Реалізувати CRUD для подій', 'Додати, редагувати, видаляти події', 'Готове', 'Високий', '2025-07-08'],
    ['Реалізувати CRUD для завдань', 'Статуси: Нове, В процесі, Готове', 'В процесі', 'Середній', '2025-07-10'],
    ['Реалізувати CRUD для нотаток', 'Текстові нотатки з оновленням', 'В процесі', 'Середній', '2025-07-11'],
    ['Розробити аналітику', 'Статистика по завданнях і подіях', 'Нове', 'Середній', '2025-07-14'],
    ['Написати тести', 'Jest + Supertest, 135 тестів', 'Готове', 'Високий', '2025-07-09'],
    ['Розробити UI календаря', 'День/тиждень/місяць перегляди', 'В процесі', 'Середній', '2025-07-12'],
    ['Оформити документацію', 'ІНСТРУКЦІЯ.md, README', 'Нове', 'Низький', '2025-07-15'],
    ['Провести тестування UI', 'Перевірити всі сторінки', 'Нове', 'Низький', '2025-07-15'],
    ['Налаштувати БД seed', 'Заповнити тестовими даними', 'Готове', 'Низький', '2025-07-06'],
    ['Налаштувати CORS', 'Дозволити фронтенд запити', 'Готове', 'Середній', '2025-07-04'],
    ['Розробити дашборд', 'Огляд сьогоднішніх завдань і подій', 'В процесі', 'Середній', '2025-07-13'],
    ['Реалізувати фільтри', 'Фільтр за статусом і пріоритетом', 'Нове', 'Низький', '2025-07-16'],
    ['Написати розділ 2 ВКР', 'Проектування системи', 'Нове', 'Середній', '2025-07-18'],
  ];

  for (const [title, desc, status, priority, deadline] of tasks) {
    await pool.query(
      'INSERT INTO tasks (user_id, title, description, status, priority, deadline) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, title, desc, status, priority, deadline]
    );
  }

  const now = new Date();
  const today = (h, m = 0) => {
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    return d.toISOString().slice(0, 19).replace('T', ' ');
  };

  const events = [
    ['Щоденна планерка', 'Обговорення прогресу розробки', today(9), today(9, 30), '#1A3C6E', 'none', 15],
    ['Зустріч з науковим керівником', 'Обговорення ВКР', today(11), today(12), '#E67E22', 'none', 30],
    ['Огляд коду', 'Code review фіналу', today(14), today(15), '#2ECC71', 'none', 60],
    ['Захист ВКР', 'Презентація дипломної роботи', '2025-07-11 10:00:00', '2025-07-11 12:00:00', '#E74C3C', 'none', 120],
    ['Здача звіту', 'Здати звіт по практиці', '2025-07-11 14:00:00', '2025-07-11 15:00:00', '#9B59B6', 'none', 30],
    ['Лекція з безпеки', 'OWASP Top 10', '2025-07-07 10:00:00', '2025-07-07 12:00:00', '#1A3C6E', 'none', 30],
    ['Командний мітинг', 'Ретроспектива спринту', '2025-07-08 15:00:00', '2025-07-08 16:00:00', '#E67E22', 'weekly', 30],
    ['Демо продукту', 'Показ прогресу замовнику', '2025-07-09 11:00:00', '2025-07-09 12:00:00', '#2ECC71', 'none', 30],
    ['Планування спринту', 'Розподіл завдань на тиждень', '2025-07-14 09:00:00', '2025-07-14 10:00:00', '#1A3C6E', 'weekly', 30],
    ['Відпустка', 'Заслужений відпочинок', '2025-07-20 00:00:00', '2025-07-27 23:59:00', '#2ECC71', 'none', 30],
  ];

  let totalEvents = 0;
  let totalReminders = 0;

  for (const [title, desc, start, end, color, recurrence, remindBefore] of events) {
    const [evResult] = await pool.query(
      'INSERT INTO events (user_id, title, description, start_datetime, end_datetime, color, recurrence, remind_before_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, title, desc, start, end, color, recurrence, remindBefore]
    );
    const eventId = evResult.insertId;
    totalEvents++;

    const remindAt = new Date(start);
    remindAt.setMinutes(remindAt.getMinutes() - remindBefore);
    const remindAtStr = remindAt.toISOString().slice(0, 19).replace('T', ' ');
    await pool.query(
      'INSERT INTO reminders (user_id, event_id, message, remind_at) VALUES (?, ?, ?, ?)',
      [userId, eventId, `Нагадування: "${title}" починається через ${remindBefore} хвилин`, remindAtStr]
    );
    totalReminders++;

    if (recurrence === 'weekly') {
      for (let i = 1; i <= 3; i++) {
        const s = new Date(start);
        const e = new Date(end);
        s.setDate(s.getDate() + i * 7);
        e.setDate(e.getDate() + i * 7);
        const sStr = s.toISOString().slice(0, 19).replace('T', ' ');
        const eStr = e.toISOString().slice(0, 19).replace('T', ' ');
        const [copyResult] = await pool.query(
          'INSERT INTO events (user_id, title, description, start_datetime, end_datetime, color, recurrence, remind_before_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [userId, title, desc, sStr, eStr, color, recurrence, remindBefore]
        );
        totalEvents++;
        const copyRemindAt = new Date(s);
        copyRemindAt.setMinutes(copyRemindAt.getMinutes() - remindBefore);
        const copyRemindStr = copyRemindAt.toISOString().slice(0, 19).replace('T', ' ');
        await pool.query(
          'INSERT INTO reminders (user_id, event_id, message, remind_at) VALUES (?, ?, ?, ?)',
          [userId, copyResult.insertId, `Нагадування: "${title}" починається через ${remindBefore} хвилин`, copyRemindStr]
        );
        totalReminders++;
      }
    }
  }

  const notes = [
    ['Принципи SOLID', 'S - Single Responsibility\nO - Open/Closed\nL - Liskov Substitution\nI - Interface Segregation\nD - Dependency Inversion'],
    ['Архітектура системи', 'Routes → Controller → Service → Repository\nDIP: залежність від абстракцій, а не від реалізацій'],
    ['BRL Бізнес-правила', 'BRL-1: Авторизація обов\'язкова\nBRL-2: Подія має дату і час\nBRL-3: Завдання має статус\nBRL-4: Нагадування автоматично\nBRL-5: Тільки свої дані'],
    ['Ідеї для презентації', 'Показати: live demo, діаграму класів, результати тестів (135/135)'],
    ['MySQL команди', 'CREATE DATABASE organizer;\nUSE organizer;\nSHOW TABLES;'],
    ['Корисні ресурси', 'JWT: jwt.io\nBcrypt: npm i bcryptjs\nExpress: expressjs.com'],
  ];

  for (const [title, content] of notes) {
    await pool.query(
      'INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)',
      [userId, title, content]
    );
  }

  await pool.end();

  console.log('Seed завершено!');
  console.log(`Користувач: val@organizer.com / demo1234`);
  console.log(`Адмін: admin@organizer.com / admin1234`);
  console.log(`Завдань: ${tasks.length}, Подій: ${totalEvents}, Нотаток: ${notes.length}, Нагадувань: ${totalReminders}`);
}

seed().catch(err => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
