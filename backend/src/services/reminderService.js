function createReminderService(reminderRepo) {
  return {
    async getUpcoming(userId) {
      return reminderRepo.findUpcoming(userId);
    },
    async getAll(userId) {
      return reminderRepo.findAllByUser(userId);
    }
  };
}

module.exports = { createReminderService };
