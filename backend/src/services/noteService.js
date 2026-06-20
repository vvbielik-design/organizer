function createNoteService(noteRepo) {
  return {
    async getAll(userId) {
      return noteRepo.findAllByUser(userId);
    },

    async getById(id, userId) {
      const note = await noteRepo.findById(id);
      if (!note) {
        const err = new Error('Нотатку не знайдено');
        err.status = 404;
        throw err;
      }
      if (note.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      return note;
    },

    async create(userId, data) {
      return noteRepo.create({ ...data, user_id: userId });
    },

    async update(id, userId, data) {
      const note = await noteRepo.findById(id);
      if (!note) {
        const err = new Error('Нотатку не знайдено');
        err.status = 404;
        throw err;
      }
      if (note.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      return noteRepo.update(id, data);
    },

    async delete(id, userId) {
      const note = await noteRepo.findById(id);
      if (!note) {
        const err = new Error('Нотатку не знайдено');
        err.status = 404;
        throw err;
      }
      if (note.user_id !== userId) {
        const err = new Error('Доступ заборонено');
        err.status = 403;
        throw err;
      }
      await noteRepo.delete(id);
    }
  };
}

module.exports = { createNoteService };
