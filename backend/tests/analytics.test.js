process.env.JWT_SECRET = 'organizer_jwt_secret_2025';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createInMemoryUserRepository } = require('../src/repositories/inMemoryUserRepository');
const { createInMemoryEventRepository } = require('../src/repositories/inMemoryEventRepository');
const { createInMemoryTaskRepository } = require('../src/repositories/inMemoryTaskRepository');
const { createInMemoryNoteRepository } = require('../src/repositories/inMemoryNoteRepository');
const { createInMemoryReminderRepository } = require('../src/repositories/inMemoryReminderRepository');

let app;
let taskRepo;
let eventRepo;
let noteRepo;
let tokenA;
let tokenB;

const TODAY = new Date();
const todayStr = (h) => {
  const d = new Date(TODAY);
  d.setHours(h, 0, 0, 0);
  return d.toISOString().slice(0, 16);
};

beforeAll(async () => {
  taskRepo = createInMemoryTaskRepository();
  eventRepo = createInMemoryEventRepository();
  noteRepo = createInMemoryNoteRepository();

  app = createApp({
    userRepo: createInMemoryUserRepository(),
    eventRepo,
    taskRepo,
    noteRepo,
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
  taskRepo._clear();
  eventRepo._clear();
  noteRepo._clear();
});

describe('GET /api/analytics/summary', () => {
  it('повертає нульові значення для порожнього акаунта', async () => {
    const res = await request(app).get('/api/analytics/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.tasks_total).toBe(0);
    expect(res.body.events_total).toBe(0);
    expect(res.body.notes_total).toBe(0);
    expect(res.body.completion_rate).toBe(0);
  });

  it('коректно рахує загальну кількість завдань', async () => {
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Завдання 1', status: 'Нове' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Завдання 2', status: 'Готове' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Завдання 3', status: 'В процесі' });

    const res = await request(app).get('/api/analytics/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.tasks_total).toBe(3);
    expect(res.body.tasks_done).toBe(1);
    expect(res.body.tasks_in_progress).toBe(1);
    expect(res.body.tasks_new).toBe(1);
  });

  it('коректно рахує completion_rate', async () => {
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Завдання 1', status: 'Готове' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Завдання 2', status: 'Готове' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Завдання 3', status: 'Нове' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Завдання 4', status: 'Нове' });

    const res = await request(app).get('/api/analytics/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.completion_rate).toBe(50);
  });

  it('рахує events_today тільки для сьогоднішніх подій', async () => {
    await request(app).post('/api/events').set('Authorization', `Bearer ${tokenA}`).send({
      title: 'Сьогоднішня подія',
      start_datetime: todayStr(10),
      end_datetime: todayStr(11)
    });
    await request(app).post('/api/events').set('Authorization', `Bearer ${tokenA}`).send({
      title: 'Давня подія',
      start_datetime: '2025-01-01T10:00:00',
      end_datetime: '2025-01-01T11:00:00'
    });

    const res = await request(app).get('/api/analytics/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.events_today).toBe(1);
    expect(res.body.events_total).toBe(2);
  });

  it('рахує кількість нотаток', async () => {
    await request(app).post('/api/notes').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Нотатка 1' });
    await request(app).post('/api/notes').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Нотатка 2' });

    const res = await request(app).get('/api/analytics/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.notes_total).toBe(2);
  });

  it('ізолює дані між користувачами', async () => {
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Завдання B', status: 'Готове' });

    const res = await request(app).get('/api/analytics/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body.tasks_total).toBe(0);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/analytics/summary');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/analytics/tasks-by-status', () => {
  it('повертає масив з трьох статусів', async () => {
    const res = await request(app).get('/api/analytics/tasks-by-status')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    const statuses = res.body.map(i => i.status);
    expect(statuses).toContain('Нове');
    expect(statuses).toContain('В процесі');
    expect(statuses).toContain('Готове');
  });

  it('коректно рахує завдання по статусам', async () => {
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Z1', status: 'Нове' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Z2', status: 'Нове' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Z3', status: 'Готове' });

    const res = await request(app).get('/api/analytics/tasks-by-status')
      .set('Authorization', `Bearer ${tokenA}`);
    const nove = res.body.find(i => i.status === 'Нове');
    const gotove = res.body.find(i => i.status === 'Готове');
    const vProcesi = res.body.find(i => i.status === 'В процесі');

    expect(nove.count).toBe(2);
    expect(gotove.count).toBe(1);
    expect(vProcesi.count).toBe(0);
  });

  it('ізолює дані між користувачами', async () => {
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'B задача', status: 'Готове' });

    const res = await request(app).get('/api/analytics/tasks-by-status')
      .set('Authorization', `Bearer ${tokenA}`);
    const total = res.body.reduce((s, i) => s + i.count, 0);
    expect(total).toBe(0);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/analytics/tasks-by-status');
    expect(res.status).toBe(401);
  });
});
