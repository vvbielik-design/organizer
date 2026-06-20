function createEventController(eventService) {
  return {
    async getAll(req, res, next) {
      try {
        const events = await eventService.getAll(req.userId, req.query);
        res.json(events);
      } catch (err) {
        next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const event = await eventService.getById(parseInt(req.params.id), req.userId);
        res.json(event);
      } catch (err) {
        next(err);
      }
    },

    async create(req, res, next) {
      try {
        const event = await eventService.create(req.userId, req.body);
        res.status(201).json(event);
      } catch (err) {
        next(err);
      }
    },

    async update(req, res, next) {
      try {
        const event = await eventService.update(parseInt(req.params.id), req.userId, req.body);
        res.json(event);
      } catch (err) {
        next(err);
      }
    },

    async delete(req, res, next) {
      try {
        await eventService.delete(parseInt(req.params.id), req.userId);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createEventController };
