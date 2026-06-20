function createInMemoryEventRepository() {
  const events = new Map();
  let nextId = 1;

  return {
    async findAllByUser(userId, filters = {}) {
      let result = [...events.values()].filter(e => e.user_id === userId);
      if (filters.from) result = result.filter(e => new Date(e.start_datetime) >= new Date(filters.from));
      if (filters.to) result = result.filter(e => new Date(e.start_datetime) <= new Date(filters.to));
      result.sort((a, b) => new Date(a.start_datetime) - new Date(b.start_datetime));
      return result;
    },
    async findAll() {
      return [...events.values()];
    },
    async countAll() {
      return events.size;
    },
    async findById(id) {
      return events.get(id) || null;
    },
    async create({ user_id, title, description, start_datetime, end_datetime, color, recurrence, remind_before_minutes }) {
      const event = {
        id: nextId++,
        user_id,
        title,
        description: description || '',
        start_datetime,
        end_datetime,
        color: color || '#1A3C6E',
        recurrence: recurrence || 'none',
        remind_before_minutes: remind_before_minutes != null ? remind_before_minutes : 30,
        created_at: new Date()
      };
      events.set(event.id, event);
      return event;
    },
    async update(id, fields) {
      const event = events.get(id);
      if (!event) return null;
      const allowed = ['title', 'description', 'start_datetime', 'end_datetime', 'color', 'recurrence', 'remind_before_minutes'];
      for (const key of allowed) {
        if (fields[key] !== undefined) event[key] = fields[key];
      }
      events.set(id, event);
      return event;
    },
    async delete(id) {
      return events.delete(id);
    },
    _clear() { events.clear(); nextId = 1; }
  };
}

module.exports = { createInMemoryEventRepository };
