const RECURRENCE_COPIES = { daily: 6, weekly: 3, monthly: 2 };

function shiftDate(dateStr, recurrence, n) {
  const sep = dateStr.includes('T') ? 'T' : ' ';
  const [datePart, timePart = '00:00:00'] = dateStr.split(sep);
  const [year, month, day] = datePart.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (recurrence === 'daily') d.setUTCDate(d.getUTCDate() + n);
  else if (recurrence === 'weekly') d.setUTCDate(d.getUTCDate() + n * 7);
  else if (recurrence === 'monthly') d.setUTCMonth(d.getUTCMonth() + n);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dd} ${timePart.slice(0, 8)}`;
}

function createEventService(eventRepo, reminderRepo) {
  async function createReminder(userId, eventId, title, startDatetime, remindBefore) {
    if (!reminderRepo) return;
    const sep = startDatetime.includes('T') ? 'T' : ' ';
    const [datePart, timePart = '00:00:00'] = startDatetime.split(sep);
    const [year, month, day] = datePart.split('-').map(Number);
    const [h, min, s = 0] = (timePart || '00:00:00').split(':').map(Number);
    const remindAt = new Date(Date.UTC(year, month - 1, day, h, min, s));
    remindAt.setUTCMinutes(remindAt.getUTCMinutes() - remindBefore);
    const ra = remindAt.toISOString().slice(0, 19).replace('T', ' ');
    await reminderRepo.create({
      user_id: userId,
      event_id: eventId,
      message: `Нагадування: "${title}" починається через ${remindBefore} хвилин`,
      remind_at: ra
    });
  }

  return {
    async getAll(userId, filters) {
      return eventRepo.findAllByUser(userId, filters);
    },

    async getById(id, userId) {
      const event = await eventRepo.findById(id);
      if (!event) {
        const err = new Error('Подію не знайдено');
        err.status = 404;
        throw err;
      }
      if (event.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      return event;
    },

    async create(userId, data) {
      const remindBefore = data.remind_before_minutes != null ? parseInt(data.remind_before_minutes) : 30;
      const recurrence = data.recurrence || 'none';

      const event = await eventRepo.create({ ...data, user_id: userId, recurrence, remind_before_minutes: remindBefore });
      await createReminder(userId, event.id, event.title, data.start_datetime, remindBefore);

      if (recurrence !== 'none') {
        const copies = RECURRENCE_COPIES[recurrence] || 0;
        for (let i = 1; i <= copies; i++) {
          const newStart = shiftDate(data.start_datetime, recurrence, i);
          const newEnd = shiftDate(data.end_datetime, recurrence, i);
          const copy = await eventRepo.create({
            user_id: userId,
            title: data.title,
            description: data.description,
            start_datetime: newStart,
            end_datetime: newEnd,
            color: data.color,
            recurrence,
            remind_before_minutes: remindBefore
          });
          await createReminder(userId, copy.id, copy.title, newStart, remindBefore);
        }
      }

      return event;
    },

    async update(id, userId, data) {
      const event = await eventRepo.findById(id);
      if (!event) {
        const err = new Error('Подію не знайдено');
        err.status = 404;
        throw err;
      }
      if (event.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      return eventRepo.update(id, data);
    },

    async delete(id, userId) {
      const event = await eventRepo.findById(id);
      if (!event) {
        const err = new Error('Подію не знайдено');
        err.status = 404;
        throw err;
      }
      if (event.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      if (reminderRepo) {
        await reminderRepo.deleteByEventId(id);
      }
      await eventRepo.delete(id);
    }
  };
}

module.exports = { createEventService };
