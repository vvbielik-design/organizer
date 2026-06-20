function createAnalyticsService(taskRepo, eventRepo, noteRepo) {
  return {
    async getSummary(userId) {
      const [tasks, events, notes] = await Promise.all([
        taskRepo.findAllByUser(userId),
        eventRepo.findAllByUser(userId),
        noteRepo.findAllByUser(userId)
      ]);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 7);

      const tasks_total = tasks.length;
      const tasks_done = tasks.filter(t => t.status === 'Готове').length;
      const tasks_in_progress = tasks.filter(t => t.status === 'В процесі').length;
      const tasks_new = tasks.filter(t => t.status === 'Нове').length;
      const events_total = events.length;
      const events_today = events.filter(e => {
        const d = new Date(e.start_datetime);
        return d >= today && d < tomorrow;
      }).length;
      const events_this_week = events.filter(e => {
        const d = new Date(e.start_datetime);
        return d >= startOfWeek && d < endOfWeek;
      }).length;
      const notes_total = notes.length;
      const completion_rate = tasks_total > 0 ? Math.round((tasks_done / tasks_total) * 100) : 0;

      return {
        tasks_total,
        tasks_done,
        tasks_in_progress,
        tasks_new,
        events_total,
        events_today,
        events_this_week,
        notes_total,
        completion_rate
      };
    },

    async getTasksByStatus(userId) {
      const tasks = await taskRepo.findAllByUser(userId);
      const statuses = ['Нове', 'В процесі', 'Готове'];
      return statuses.map(status => ({
        status,
        count: tasks.filter(t => t.status === status).length
      }));
    }
  };
}

module.exports = { createAnalyticsService };
