function createAdminService(userRepo, taskRepo, eventRepo, noteRepo) {
  return {
    async getUsers() {
      const users = await userRepo.findAll();
      return users.map(({ password_hash, ...safe }) => safe);
    },

    async deleteUser(id, requesterId) {
      if (id === requesterId) {
        const err = new Error('Неможливо видалити власний акаунт');
        err.status = 400;
        throw err;
      }
      const user = await userRepo.findById(id);
      if (!user) {
        const err = new Error('Користувача не знайдено');
        err.status = 404;
        throw err;
      }
      await userRepo.delete(id);
    },

    async getStats() {
      const [usersCount, tasksCount, eventsCount, notesCount] = await Promise.all([
        userRepo.countAll ? userRepo.countAll() : (await userRepo.findAll()).length,
        taskRepo.countAll ? taskRepo.countAll() : 0,
        eventRepo.countAll ? eventRepo.countAll() : 0,
        noteRepo.countAll ? noteRepo.countAll() : 0
      ]);
      return {
        users_total: usersCount,
        tasks_total: tasksCount,
        events_total: eventsCount,
        notes_total: notesCount
      };
    }
  };
}

module.exports = { createAdminService };
