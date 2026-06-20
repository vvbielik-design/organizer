function createInMemoryReminderRepository() {
  const reminders = new Map();
  let nextId = 1;

  return {
    async create({ user_id, event_id, message, remind_at }) {
      const reminder = {
        id: nextId++,
        user_id,
        event_id,
        message,
        remind_at,
        is_sent: 0,
        created_at: new Date()
      };
      reminders.set(reminder.id, reminder);
      return reminder;
    },
    async findUpcoming(userId) {
      const now = new Date();
      const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      return [...reminders.values()]
        .filter(r => r.user_id === userId && !r.is_sent && new Date(r.remind_at) <= in24h)
        .sort((a, b) => new Date(a.remind_at) - new Date(b.remind_at));
    },
    async findAllByUser(userId) {
      return [...reminders.values()]
        .filter(r => r.user_id === userId)
        .sort((a, b) => new Date(a.remind_at) - new Date(b.remind_at));
    },
    async findByEventId(eventId) {
      return [...reminders.values()].filter(r => r.event_id === eventId);
    },
    async deleteByEventId(eventId) {
      for (const [id, r] of reminders.entries()) {
        if (r.event_id === eventId) reminders.delete(id);
      }
    },
    _clear() { reminders.clear(); nextId = 1; }
  };
}

module.exports = { createInMemoryReminderRepository };
