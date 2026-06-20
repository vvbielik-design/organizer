process.env.JWT_SECRET = 'organizer_jwt_secret_2025';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createInMemoryUserRepository } = require('../src/repositories/inMemoryUserRepository');
const { createInMemoryEventRepository } = require('../src/repositories/inMemoryEventRepository');
const { createInMemoryTaskRepository } = require('../src/repositories/inMemoryTaskRepository');
const { createInMemoryNoteRepository } = require('../src/repositories/inMemoryNoteRepository');
const { createInMemoryReminderRepository } = require('../src/repositories/inMemoryReminderRepository');

let app;
let userRepo;
let adminToken;
let tokenA;

beforeAll(async () => {
  userRepo = createInMemoryUserRepository();

  app = createApp({
    userRepo,
    eventRepo: createInMemoryEventRepository(),
    taskRepo: createInMemoryTaskRepository(),
    noteRepo: createInMemoryNoteRepository(),
    reminderRepo: createInMemoryReminderRepository()
  });

  const resA = await request(app).post('/api/auth/register').send({
    name: 'Юзер А', email: 'a@test.com', password: 'passA123'
  });
  tokenA = resA.body.token;

  await request(app).post('/api/auth/register').send({
    name: 'Адмін', email: 'admin@test.com', password: 'admin1234'
  });
  userRepo._setAdmin('admin@test.com');
  const adminLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@test.com', password: 'admin1234'
  });
  adminToken = adminLogin.body.token;
});

describe('GET /api/admin/users', () => {
  it('адмін отримує список всіх користувачів', async () => {
    const res = await request(app).get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
  });

  it('не повертає password_hash у відповіді', async () => {
    const res = await request(app).get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.body[0]).not.toHaveProperty('password_hash');
  });

  it('повертає поля id, name, email, role', async () => {
    const res = await request(app).get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    const user = res.body[0];
    expect(user).toHaveProperty('id');
    expect(user).toHaveProperty('name');
    expect(user).toHaveProperty('email');
    expect(user).toHaveProperty('role');
  });

  it('повертає 403 для звичайного користувача', async () => {
    const res = await request(app).get('/api/admin/users')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/admin/users');
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/admin/users/:id', () => {
  let targetId;

  beforeEach(async () => {
    const r = await request(app).post('/api/auth/register').send({
      name: 'Тест', email: `del${Date.now()}@test.com`, password: 'pass12345'
    });
    targetId = r.body.user.id;
  });

  it('адмін видаляє іншого користувача і повертає 204', async () => {
    const res = await request(app).delete(`/api/admin/users/${targetId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(204);
  });

  it('повертає 404 якщо користувача не знайдено', async () => {
    const res = await request(app).delete('/api/admin/users/99999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  it('повертає 403 для звичайного користувача', async () => {
    const res = await request(app).delete(`/api/admin/users/${targetId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).delete(`/api/admin/users/${targetId}`);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/admin/stats', () => {
  it('адмін отримує системну статистику', async () => {
    const res = await request(app).get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('users_total');
    expect(res.body).toHaveProperty('tasks_total');
    expect(res.body).toHaveProperty('events_total');
    expect(res.body).toHaveProperty('notes_total');
    expect(res.body.users_total).toBeGreaterThanOrEqual(2);
  });

  it('повертає 403 для звичайного користувача', async () => {
    const res = await request(app).get('/api/admin/stats')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/admin/stats');
    expect(res.status).toBe(401);
  });
});
