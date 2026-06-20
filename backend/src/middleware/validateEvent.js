const VALID_RECURRENCES = ['none', 'daily', 'weekly', 'monthly'];

function validateEvent(req, res, next) {
  const { title, start_datetime, end_datetime, recurrence, remind_before_minutes } = req.body;
  if (!title || !title.trim()) return res.status(400).json({ error: "Поле 'title' обов'язкове" });
  if (!start_datetime) return res.status(400).json({ error: "Поле 'start_datetime' обов'язкове" });
  if (!end_datetime) return res.status(400).json({ error: "Поле 'end_datetime' обов'язкове" });
  const start = new Date(start_datetime);
  const end = new Date(end_datetime);
  if (isNaN(start.getTime())) return res.status(400).json({ error: 'Невірний формат start_datetime' });
  if (isNaN(end.getTime())) return res.status(400).json({ error: 'Невірний формат end_datetime' });
  if (end <= start) return res.status(400).json({ error: 'end_datetime має бути після start_datetime' });
  if (recurrence !== undefined && !VALID_RECURRENCES.includes(recurrence)) {
    return res.status(400).json({ error: `Невірне значення recurrence. Допустимі: ${VALID_RECURRENCES.join(', ')}` });
  }
  if (remind_before_minutes !== undefined) {
    const mins = parseInt(remind_before_minutes);
    if (isNaN(mins) || mins < 1 || mins > 1440) {
      return res.status(400).json({ error: 'remind_before_minutes має бути числом від 1 до 1440' });
    }
  }
  next();
}

module.exports = { validateEvent };
