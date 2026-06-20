function createTaskController(taskService) {
  return {
    async getAll(req, res, next) {
      try {
        const tasks = await taskService.getAll(req.userId, req.query);
        res.json(tasks);
      } catch (err) {
        next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const task = await taskService.getById(parseInt(req.params.id), req.userId);
        res.json(task);
      } catch (err) {
        next(err);
      }
    },

    async create(req, res, next) {
      try {
        const task = await taskService.create(req.userId, req.body);
        res.status(201).json(task);
      } catch (err) {
        next(err);
      }
    },

    async update(req, res, next) {
      try {
        const task = await taskService.update(parseInt(req.params.id), req.userId, req.body);
        res.json(task);
      } catch (err) {
        next(err);
      }
    },

    async delete(req, res, next) {
      try {
        await taskService.delete(parseInt(req.params.id), req.userId);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createTaskController };
