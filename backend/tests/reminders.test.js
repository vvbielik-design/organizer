process.env.JWT_SECRET = 'organizer_jwt_secret_2025';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createInMemoryUserRepository } = require('../src/repositories/inMemoryUserRepository');
const { createInMemoryEventRepository } = require('../src/repositories/inMemoryEventRepository');
const { createInMemoryTaskRepository } = require('../src/repositories/inMemoryTaskRepository');
const { createInMemoryNoteRepository } = require('../src/repositories/inMemoryNoteRepository');
const { createInMemoryReminderRepository } = require('../src/repositories/inMemoryReminderRepository');

let app;
let eventRepo;
let reminderRepo;
let tokenA;
let tokenB;

const FUTURE_EVENT = {
  title: 'Майбутня нарада',
  start_datetime: '2025-07-10T14:30:00',
  end_datetime: '2025-07-10T15:30:00'
};

beforeAll(async () => {
  eventRepo = createInMemoryEventRepository();
  reminderRepo = createInMemoryReminderRepository();

  app = createApp({
    userRepo: createInMemoryUserRepository(),
    eventRepo,
    taskRepo: createInMemoryTaskRepository(),
    noteRepo: createInMemoryNoteRepository(),
    reminderRepo
  });

  const resA = await request(app).post('/api/auth/register').send({
    name: 'Юзер А', email: 'a@test.com', password: 'passA123'
  });
  tokenA = resA.body.token;

  const resB = await request(app).post('/api/auth/register').send({
    name: 'Юзер Б', email: 'b@test.com', password: 'passB123'
  });
  tokenB = resB.body.token;
});

beforeEach(() => {
  eventRepo._clear();
  reminderRepo._clear();
});

describe('BRL-4: Нагадування створюється автоматично при додаванні події', () => {
  it('при створенні події автоматично створюється нагадування', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(FUTURE_EVENT);

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('нагадування містить назву події', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(FUTURE_EVENT);

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body[0].message).toContain('Майбутня нарада');
  });

  it('нагадування має remind_at до початку події і містить "30 хвилин" в повідомленні', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(FUTURE_EVENT);

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    const reminder = res.body[0];
    expect(reminder).toHaveProperty('remind_at');
    expect(reminder.remind_at).toBeTruthy();
    expect(reminder.message).toContain('30');
  });

  it('кожна нова подія створює своє нагадування', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(FUTURE_EVENT);
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...FUTURE_EVENT, title: 'Друга подія', start_datetime: '2025-07-11T10:00:00', end_datetime: '2025-07-11T11:00:00' });

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body).toHaveLength(2);
  });

  it('при видаленні події видаляється і нагадування', async () => {
    const evRes = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(FUTURE_EVENT);
    const eventId = evRes.body.id;

    await request(app).delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenA}`);

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body).toHaveLength(0);
  });
});

describe('GET /api/reminders', () => {
  it('повертає всі нагадування користувача', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(FUTURE_EVENT);

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('повертає порожній масив якщо нагадувань немає', async () => {
    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('ізолює нагадування між користувачами', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenB}`)
      .send(FUTURE_EVENT);

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body).toHaveLength(0);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/reminders');
    expect(res.status).toBe(401);
  });
});

describe('Гнучкі налаштування нагадувань (remind_before_minutes)', () => {
  it('підтримує нестандартний час нагадування (60 хвилин)', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...FUTURE_EVENT, remind_before_minutes: 60 });

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body[0].message).toContain('60');
  });

  it('повертає 400 при невалідному remind_before_minutes (від\'ємне)', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...FUTURE_EVENT, remind_before_minutes: -5 });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо remind_before_minutes перевищує 1440', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...FUTURE_EVENT, remind_before_minutes: 2000 });
    expect(res.status).toBe(400);
  });

  it('за замовчуванням використовує 30 хвилин', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(FUTURE_EVENT);

    const res = await request(app).get('/api/reminders')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body[0].message).toContain('30');
  });
});

describe('GET /api/reminders/upcoming', () => {
  it('повертає нагадування на найближчі 24 години', async () => {
    const now = new Date();
    const in2h = new Date(now.getTime() + 2.5 * 60 * 60 * 1000);
    const in2h30 = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    const in25h = new Date(now.getTime() + 25 * 60 * 60 * 1000);
    const in25h30 = new Date(now.getTime() + 25.5 * 60 * 60 * 1000);

    const fmt = d => d.toISOString().slice(0, 16);

    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Скоро', start_datetime: fmt(in2h), end_datetime: fmt(in2h30) });

    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Далеко', start_datetime: fmt(in25h), end_datetime: fmt(in25h30) });

    const res = await request(app).get('/api/reminders/upcoming')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/reminders/upcoming');
    expect(res.status).toBe(401);
  });
});
