const { Router } = require('express');
const { validateTask, validateTaskUpdate } = require('../middleware/validateTask');

function createTaskRoutes(ctrl) {
  const router = Router();

  router.get('/', (req, res, next) => ctrl.getAll(req, res, next));
  router.post('/', validateTask, (req, res, next) => ctrl.create(req, res, next));
  router.get('/:id', (req, res, next) => ctrl.getById(req, res, next));
  router.put('/:id', validateTaskUpdate, (req, res, next) => ctrl.update(req, res, next));
  router.delete('/:id', (req, res, next) => ctrl.delete(req, res, next));

  return router;
}

module.exports = { createTaskRoutes };
