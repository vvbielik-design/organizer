function createReminderController(reminderService) {
  return {
    async getUpcoming(req, res, next) {
      try {
        const reminders = await reminderService.getUpcoming(req.userId);
        res.json(reminders);
      } catch (err) {
        next(err);
      }
    },
    async getAll(req, res, next) {
      try {
        const reminders = await reminderService.getAll(req.userId);
        res.json(reminders);
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createReminderController };
