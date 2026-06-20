function createNoteController(noteService) {
  return {
    async getAll(req, res, next) {
      try {
        const notes = await noteService.getAll(req.userId);
        res.json(notes);
      } catch (err) {
        next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const note = await noteService.getById(parseInt(req.params.id), req.userId);
        res.json(note);
      } catch (err) {
        next(err);
      }
    },

    async create(req, res, next) {
      try {
        const note = await noteService.create(req.userId, req.body);
        res.status(201).json(note);
      } catch (err) {
        next(err);
      }
    },

    async update(req, res, next) {
      try {
        const note = await noteService.update(parseInt(req.params.id), req.userId, req.body);
        res.json(note);
      } catch (err) {
        next(err);
      }
    },

    async delete(req, res, next) {
      try {
        await noteService.delete(parseInt(req.params.id), req.userId);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createNoteController };
