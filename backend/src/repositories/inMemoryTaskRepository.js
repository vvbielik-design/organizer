function createInMemoryTaskRepository() {
  const tasks = new Map();
  let nextId = 1;

  return {
    async findAllByUser(userId, filters = {}) {
      let result = [...tasks.values()].filter(t => t.user_id === userId);
      if (filters.status) result = result.filter(t => t.status === filters.status);
      if (filters.priority) result = result.filter(t => t.priority === filters.priority);
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return result;
    },
    async findAll() {
      return [...tasks.values()];
    },
    async countAll() {
      return tasks.size;
    },
    async findById(id) {
      return tasks.get(id) || null;
    },
    async create({ user_id, title, description, status, priority, deadline }) {
      const task = {
        id: nextId++,
        user_id,
        title,
        description: description || '',
        status: status || 'Нове',
        priority: priority || 'Середній',
        deadline: deadline || null,
        created_at: new Date()
      };
      tasks.set(task.id, task);
      return task;
    },
    async update(id, fields) {
      const task = tasks.get(id);
      if (!task) return null;
      const allowed = ['title', 'description', 'status', 'priority', 'deadline'];
      for (const key of allowed) {
        if (fields[key] !== undefined) task[key] = fields[key];
      }
      tasks.set(id, task);
      return task;
    },
    async delete(id) {
      return tasks.delete(id);
    },
    _clear() { tasks.clear(); nextId = 1; }
  };
}

module.exports = { createInMemoryTaskRepository };
