process.env.JWT_SECRET = 'organizer_jwt_secret_2025';

const request = require('supertest');
const { createApp } = require('../src/app');
const { createInMemoryUserRepository } = require('../src/repositories/inMemoryUserRepository');
const { createInMemoryEventRepository } = require('../src/repositories/inMemoryEventRepository');
const { createInMemoryTaskRepository } = require('../src/repositories/inMemoryTaskRepository');
const { createInMemoryNoteRepository } = require('../src/repositories/inMemoryNoteRepository');
const { createInMemoryReminderRepository } = require('../src/repositories/inMemoryReminderRepository');

let app;
let noteRepo;
let tokenA;
let tokenB;

const NOTE_DATA = {
  title: 'Моя перша нотатка',
  content: 'Це вміст нотатки про тайм-менеджмент'
};

beforeAll(async () => {
  noteRepo = createInMemoryNoteRepository();
  app = createApp({
    userRepo: createInMemoryUserRepository(),
    eventRepo: createInMemoryEventRepository(),
    taskRepo: createInMemoryTaskRepository(),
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
  noteRepo._clear();
});

describe('GET /api/notes', () => {
  it('повертає порожній список якщо нотаток немає', async () => {
    const res = await request(app).get('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('повертає лише нотатки поточного користувача', async () => {
    await request(app).post('/api/notes').set('Authorization', `Bearer ${tokenA}`).send(NOTE_DATA);
    await request(app).post('/api/notes').set('Authorization', `Bearer ${tokenB}`).send(NOTE_DATA);

    const res = await request(app).get('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.body).toHaveLength(1);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/notes');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/notes', () => {
  it('створює нотатку і повертає 201', async () => {
    const res = await request(app).post('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(NOTE_DATA);
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Моя перша нотатка');
    expect(res.body.content).toBe('Це вміст нотатки про тайм-менеджмент');
    expect(res.body).toHaveProperty('id');
  });

  it('створює нотатку без вмісту (content порожній)', async () => {
    const res = await request(app).post('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Тільки заголовок' });
    expect(res.status).toBe(201);
    expect(res.body.content).toBe('');
  });

  it('повертає 400 якщо немає title', async () => {
    const res = await request(app).post('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: 'Вміст без заголовка' });
    expect(res.status).toBe(400);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).post('/api/notes').send(NOTE_DATA);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/notes/:id', () => {
  let noteId;

  beforeEach(async () => {
    const res = await request(app).post('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(NOTE_DATA);
    noteId = res.body.id;
  });

  it('повертає нотатку за id', async () => {
    const res = await request(app).get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(noteId);
    expect(res.body.title).toBe('Моя перша нотатка');
  });

  it('повертає 404 якщо нотатку не знайдено', async () => {
    const res = await request(app).get('/api/notes/99999')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо нотатка іншого користувача', async () => {
    const res = await request(app).get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get(`/api/notes/${noteId}`);
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/notes/:id', () => {
  let noteId;

  beforeEach(async () => {
    const res = await request(app).post('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(NOTE_DATA);
    noteId = res.body.id;
  });

  it('оновлює заголовок і вміст нотатки', async () => {
    const res = await request(app).put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Оновлений заголовок', content: 'Новий вміст' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Оновлений заголовок');
    expect(res.body.content).toBe('Новий вміст');
  });

  it('оновлює тільки вміст', async () => {
    const res = await request(app).put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: 'Тільки вміст' });
    expect(res.status).toBe(200);
    expect(res.body.content).toBe('Тільки вміст');
  });

  it('повертає 404 якщо нотатку не знайдено', async () => {
    const res = await request(app).put('/api/notes/99999')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'X' });
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо нотатка іншого користувача', async () => {
    const res = await request(app).put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'X' });
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).put(`/api/notes/${noteId}`)
      .send({ title: 'X' });
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/notes/:id', () => {
  let noteId;

  beforeEach(async () => {
    const res = await request(app).post('/api/notes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(NOTE_DATA);
    noteId = res.body.id;
  });

  it('видаляє нотатку і повертає 204', async () => {
    const res = await request(app).delete(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(204);

    const check = await request(app).get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(check.status).toBe(404);
  });

  it('повертає 404 якщо нотатку не знайдено', async () => {
    const res = await request(app).delete('/api/notes/99999')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(404);
  });

  it('повертає 403 якщо нотатка іншого користувача', async () => {
    const res = await request(app).delete(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).delete(`/api/notes/${noteId}`);
    expect(res.status).toBe(401);
  });
});
