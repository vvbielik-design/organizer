function createTaskService(taskRepo) {
  return {
    async getAll(userId, filters) {
      return taskRepo.findAllByUser(userId, filters);
    },

    async getById(id, userId) {
      const task = await taskRepo.findById(id);
      if (!task) {
        const err = new Error('Завдання не знайдено');
        err.status = 404;
        throw err;
      }
      if (task.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      return task;
    },

    async create(userId, data) {
      return taskRepo.create({ ...data, user_id: userId });
    },

    async update(id, userId, data) {
      const task = await taskRepo.findById(id);
      if (!task) {
        const err = new Error('Завдання не знайдено');
        err.status = 404;
        throw err;
      }
      if (task.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      return taskRepo.update(id, data);
    },

    async delete(id, userId) {
      const task = await taskRepo.findById(id);
      if (!task) {
        const err = new Error('Завдання не знайдено');
        err.status = 404;
        throw err;
      }
      if (task.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      await taskRepo.delete(id);
    }
  };
}

module.exports = { createTaskService };
