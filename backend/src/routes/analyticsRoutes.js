const { Router } = require('express');

function createAnalyticsRoutes(ctrl) {
  const router = Router();

  router.get('/summary', (req, res, next) => ctrl.getSummary(req, res, next));
  router.get('/tasks-by-status', (req, res, next) => ctrl.getTasksByStatus(req, res, next));

  return router;
}

module.exports = { createAnalyticsRoutes };
