const { Router } = require('express');
const { validateNote } = require('../middleware/validateNote');

function createNoteRoutes(ctrl) {
  const router = Router();

  router.get('/', (req, res, next) => ctrl.getAll(req, res, next));
  router.post('/', validateNote, (req, res, next) => ctrl.create(req, res, next));
  router.get('/:id', (req, res, next) => ctrl.getById(req, res, next));
  router.put('/:id', (req, res, next) => ctrl.update(req, res, next));
  router.delete('/:id', (req, res, next) => ctrl.delete(req, res, next));

  return router;
}

module.exports = { createNoteRoutes };
