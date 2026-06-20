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
let tokenA;
let tokenB;

const EVENT_DATA = {
  title: 'Нарада',
  start_datetime: '2025-07-10T10:00:00',
  end_datetime: '2025-07-10T11:00:00',
  description: 'Щотижнева нарада'
};

beforeAll(async () => {
  eventRepo = createInMemoryEventRepository();
  app = createApp({
    userRepo: createInMemoryUserRepository(),
    eventRepo,
    taskRepo: createInMemoryTaskRepository(),
    noteRepo: createInMemoryNoteRepository(),
    reminderRepo: createInMemoryReminderRepository()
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
});

describe('GET /api/events', () => {
  it('повертає порожній список якщо подій немає', async () => {
    const res = await request(app).get('/api/events')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('повертає лише події поточного користувача', async () => {
    await request(app).post('/api/events').set('Authorization', `Bearer ${tokenA}`).send(EVENT_DATA);
    await request(app).post('/api/events').set('Authorization', `Bearer ${tokenB}`).send(EVENT_DATA);

    const res = await request(app).get('/api/events')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('підтримує фільтр ?from=', async () => {
    await request(app).post('/api/events').set('Authorization', `Bearer ${tokenA}`).send({
      ...EVENT_DATA, start_datetime: '2025-07-01T09:00:00', end_datetime: '2025-07-01T10:00:00'
    });
    await request(app).post('/api/events').set('Authorization', `Bearer ${tokenA}`).send(EVENT_DATA);

    const res = await request(app).get('/api/events?from=2025-07-05T00:00:00')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/events', () => {
  it('створює подію і повертає 201', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(EVENT_DATA);
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Нарада');
    expect(res.body).toHaveProperty('id');
  });

  it('повертає 400 якщо немає title', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ start_datetime: '2025-07-10T10:00:00', end_datetime: '2025-07-10T11:00:00' });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо немає start_datetime', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Test', end_datetime: '2025-07-10T11:00:00' });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо немає end_datetime', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Test', start_datetime: '2025-07-10T10:00:00' });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо end <= start', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Test', start_datetime: '2025-07-10T11:00:00', end_datetime: '2025-07-10T10:00:00' });
    expect(res.status).toBe(400);
  });

  it('зберігає колір за замовчуванням', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(EVENT_DATA);
    expect(res.body.color).toBe('#1A3C6E');
  });

  it('зберігає вказаний колір', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...EVENT_DATA, color: '#ff0000' });
    expect(res.body.color).toBe('#ff0000');
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).post('/api/events').send(EVENT_DATA);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/events/:id', () => {
  let eventId;

  beforeEach(async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(EVENT_DATA);
    eventId = res.body.id;
  });

  it('повертає подію за id', async () => {
    const res = await request(app).get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(eventId);
  });

  it('повертає 404 якщо подію не знайдено', async () => {
    const res = await request(app).get('/api/events/99999')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо подія іншого користувача', async () => {
    const res = await request(app).get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get(`/api/events/${eventId}`);
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/events/:id', () => {
  let eventId;

  beforeEach(async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(EVENT_DATA);
    eventId = res.body.id;
  });

  it('оновлює назву події', async () => {
    const res = await request(app).put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Оновлена нарада' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Оновлена нарада');
  });

  it('повертає 404 якщо подію не знайдено', async () => {
    const res = await request(app).put('/api/events/99999')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'X' });
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо подія іншого користувача', async () => {
    const res = await request(app).put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'X' });
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).put(`/api/events/${eventId}`)
      .send({ title: 'X' });
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/events/:id', () => {
  let eventId;

  beforeEach(async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(EVENT_DATA);
    eventId = res.body.id;
  });

  it('видаляє подію і повертає 204', async () => {
    const res = await request(app).delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(204);

    const check = await request(app).get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(check.status).toBe(404);
  });

  it('повертає 404 якщо подію не знайдено', async () => {
    const res = await request(app).delete('/api/events/99999')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо подія іншого користувача', async () => {
    const res = await request(app).delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).delete(`/api/events/${eventId}`);
    expect(res.status).toBe(401);
  });
});

describe('Повторювані події (recurrence)', () => {
  it('подія без recurrence має recurrence=none', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(EVENT_DATA);

    const res = await request(app).get('/api/events')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body[0].recurrence).toBe('none');
  });

  it('weekly подія створює 4 екземпляри (оригінал + 3 копії)', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...EVENT_DATA, recurrence: 'weekly' });

    const res = await request(app).get('/api/events')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
    expect(res.body.every(e => e.recurrence === 'weekly')).toBe(true);
  });

  it('daily подія створює 7 екземплярів', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...EVENT_DATA, recurrence: 'daily' });

    const res = await request(app).get('/api/events')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body).toHaveLength(7);
  });

  it('monthly подія створює 3 екземпляри', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...EVENT_DATA, recurrence: 'monthly' });

    const res = await request(app).get('/api/events')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body).toHaveLength(3);
  });

  it('weekly копії відстоять на 7 днів одна від одної', async () => {
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...EVENT_DATA, recurrence: 'weekly' });

    const res = await request(app).get('/api/events')
      .set('Authorization', `Bearer ${tokenA}`);
    const dates = res.body.map(e => new Date(e.start_datetime).getTime());
    dates.sort((a, b) => a - b);
    const diff = (dates[1] - dates[0]) / (1000 * 60 * 60 * 24);
    expect(diff).toBe(7);
  });

  it('повертає 400 при невалідному recurrence', async () => {
    const res = await request(app).post('/api/events')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...EVENT_DATA, recurrence: 'yearly' });
    expect(res.status).toBe(400);
  });
});
