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

beforeEach(() => {
  userRepo = createInMemoryUserRepository();
  app = createApp({
    userRepo,
    eventRepo: createInMemoryEventRepository(),
    taskRepo: createInMemoryTaskRepository(),
    noteRepo: createInMemoryNoteRepository(),
    reminderRepo: createInMemoryReminderRepository()
  });
});

describe('POST /api/auth/register', () => {
  it('повертає 201 і token при успішній реєстрації', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Валерія',
      email: 'val@test.com',
      password: 'secret123'
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('val@test.com');
    expect(res.body.user.name).toBe('Валерія');
  });

  it('повертає 409 при дублікаті email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'A', email: 'same@test.com', password: 'pass123'
    });
    const res = await request(app).post('/api/auth/register').send({
      name: 'B', email: 'same@test.com', password: 'pass456'
    });
    expect(res.status).toBe(409);
    expect(res.body).toHaveProperty('error');
  });

  it('повертає 400 якщо відсутнє name', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'a@b.com', password: 'pass123'
    });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо відсутнє email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test', password: 'pass123'
    });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо відсутній password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test', email: 'a@b.com'
    });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо пароль менше 6 символів', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test', email: 'a@b.com', password: '123'
    });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо email невалідний', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test', email: 'notanemail', password: 'pass123'
    });
    expect(res.status).toBe(400);
  });

  it('не повертає password_hash у відповіді', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test', email: 'x@y.com', password: 'pass123'
    });
    expect(res.body.user).not.toHaveProperty('password_hash');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Валерія', email: 'val@test.com', password: 'secret123'
    });
  });

  it('повертає 200 і token при правильних даних', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'val@test.com', password: 'secret123'
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('val@test.com');
  });

  it('повертає 401 при невірному паролі', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'val@test.com', password: 'wrongpass'
    });
    expect(res.status).toBe(401);
  });

  it('повертає 401 якщо email не існує', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@test.com', password: 'pass123'
    });
    expect(res.status).toBe(401);
  });

  it('повертає 400 якщо відсутній email', async () => {
    const res = await request(app).post('/api/auth/login').send({ password: 'pass123' });
    expect(res.status).toBe(400);
  });

  it('повертає 400 якщо відсутній password', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'val@test.com' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  let token;

  beforeEach(async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Валерія', email: 'val@test.com', password: 'secret123'
    });
    token = res.body.token;
  });

  it('повертає дані поточного користувача', async () => {
    const res = await request(app).get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('val@test.com');
    expect(res.body.name).toBe('Валерія');
    expect(res.body).not.toHaveProperty('password_hash');
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('повертає 401 з невалідним токеном', async () => {
    const res = await request(app).get('/api/auth/me')
      .set('Authorization', 'Bearer invalidtoken');
    expect(res.status).toBe(401);
  });

  it('повертає 401 з неправильним форматом заголовка', async () => {
    const res = await request(app).get('/api/auth/me')
      .set('Authorization', token);
    expect(res.status).toBe(401);
  });
});
