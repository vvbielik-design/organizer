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
let tokenA;
let tokenB;

const TASK_DATA = {
  title: 'Розробити модуль авторизації',
  description: 'JWT + bcrypt',
  status: 'Нове',
  priority: 'Високий',
  deadline: '2025-07-15'
};

beforeAll(async () => {
  taskRepo = createInMemoryTaskRepository();
  app = createApp({
    userRepo: createInMemoryUserRepository(),
    eventRepo: createInMemoryEventRepository(),
    taskRepo,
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
  taskRepo._clear();
});

describe('GET /api/tasks', () => {
  it('повертає порожній список якщо завдань немає', async () => {
    const res = await request(app).get('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('повертає лише завдання поточного користувача', async () => {
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`).send(TASK_DATA);
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenB}`).send(TASK_DATA);

    const res = await request(app).get('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body).toHaveLength(1);
  });

  it('фільтрує по статусу', async () => {
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ ...TASK_DATA, status: 'Нове' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ ...TASK_DATA, title: 'Завдання 2', status: 'Готове' });

    const res = await request(app)
      .get(`/api/tasks?status=${encodeURIComponent('Нове')}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].status).toBe('Нове');
  });

  it('фільтрує по пріоритету', async () => {
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ ...TASK_DATA, priority: 'Низький' });
    await request(app).post('/api/tasks').set('Authorization', `Bearer ${tokenA}`)
      .send({ ...TASK_DATA, title: 'Завдання 2', priority: 'Високий' });

    const res = await request(app)
      .get(`/api/tasks?priority=${encodeURIComponent('Високий')}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/tasks', () => {
  it('створює завдання зі статусом Нове за замовчуванням', async () => {
    const res = await request(app).post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Просте завдання' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('Нове');
    expect(res.body.priority).toBe('Середній');
  });

  it('створює завдання з усіма полями', async () => {
    const res = await request(app).post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(TASK_DATA);
    expect(res.status).toBe(201);
    expect(res.body.title).toBe(TASK_DATA.title);
    expect(res.body.status).toBe('Нове');
    expect(res.body.priority).toBe('Високий');
  });

  it('повертає 400 якщо немає title', async () => {
    const res = await request(app).post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Нове' });
    expect(res.status).toBe(400);
  });

  it('повертає 400 при невалідному статусі', async () => {
    const res = await request(app).post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Test', status: 'Invalid' });
    expect(res.status).toBe(400);
  });

  it('повертає 400 при невалідному пріоритеті', async () => {
    const res = await request(app).post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Test', priority: 'Супер' });
    expect(res.status).toBe(400);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).post('/api/tasks').send(TASK_DATA);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/tasks/:id', () => {
  let taskId;

  beforeEach(async () => {
    const res = await request(app).post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(TASK_DATA);
    taskId = res.body.id;
  });

  it('повертає завдання за id', async () => {
    const res = await request(app).get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(taskId);
  });

  it('повертає 404 якщо завдання не знайдено', async () => {
    const res = await request(app).get('/api/tasks/99999')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо завдання іншого користувача', async () => {
    const res = await request(app).get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get(`/api/tasks/${taskId}`);
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/tasks/:id', () => {
  let taskId;

  beforeEach(async () => {
    const res = await request(app).post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(TASK_DATA);
    taskId = res.body.id;
  });

  it('змінює статус завдання на В процесі', async () => {
    const res = await request(app).put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'В процесі' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('В процесі');
  });

  it('змінює статус завдання на Готове', async () => {
    const res = await request(app).put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Готове' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Готове');
  });

  it('оновлює заголовок завдання', async () => {
    const res = await request(app).put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Оновлений заголовок' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Оновлений заголовок');
  });

  it('повертає 400 при невалідному статусі в оновленні', async () => {
    const res = await request(app).put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Невідомий' });
    expect(res.status).toBe(400);
  });

  it('повертає 404 якщо завдання не знайдено', async () => {
    const res = await request(app).put('/api/tasks/99999')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'Готове' });
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо завдання іншого користувача', async () => {
    const res = await request(app).put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ status: 'Готове' });
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).put(`/api/tasks/${taskId}`)
      .send({ status: 'Готове' });
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/tasks/:id', () => {
  let taskId;

  beforeEach(async () => {
    const res = await request(app).post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(TASK_DATA);
    taskId = res.body.id;
  });

  it('видаляє завдання і повертає 204', async () => {
    const res = await request(app).delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(204);

    const check = await request(app).get(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(check.status).toBe(404);
  });

  it('повертає 404 якщо завдання не знайдено', async () => {
    const res = await request(app).delete('/api/tasks/99999')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо завдання іншого користувача', async () => {
    const res = await request(app).delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).delete(`/api/tasks/${taskId}`);
    expect(res.status).toBe(401);
  });
});
