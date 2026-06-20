const VALID_STATUSES = ['Нове', 'В процесі', 'Готове'];
const VALID_PRIORITIES = ['Низький', 'Середній', 'Високий'];

function validateTask(req, res, next) {
  const { title, status, priority } = req.body;
  if (!title || !title.trim()) return res.status(400).json({ error: "Поле 'title' обов'язкове" });
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Статус має бути: ${VALID_STATUSES.join(', ')}` });
  }
  if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `Пріоритет має бути: ${VALID_PRIORITIES.join(', ')}` });
  }
  next();
}

function validateTaskUpdate(req, res, next) {
  const { status, priority } = req.body;
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Статус має бути: ${VALID_STATUSES.join(', ')}` });
  }
  if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `Пріоритет має бути: ${VALID_PRIORITIES.join(', ')}` });
  }
  next();
}

module.exports = { validateTask, validateTaskUpdate };
