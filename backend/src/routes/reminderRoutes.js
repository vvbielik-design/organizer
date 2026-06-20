const { Router } = require('express');

function createReminderRoutes(ctrl) {
  const router = Router();
  router.get('/', (req, res, next) => ctrl.getAll(req, res, next));
  router.get('/upcoming', (req, res, next) => ctrl.getUpcoming(req, res, next));
  return router;
}

module.exports = { createReminderRoutes };
