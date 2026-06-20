const express = require('express');

function createAdminRoutes(adminCtrl) {
  const router = express.Router();
  router.get('/users', adminCtrl.getUsers.bind(adminCtrl));
  router.delete('/users/:id', adminCtrl.deleteUser.bind(adminCtrl));
  router.get('/stats', adminCtrl.getStats.bind(adminCtrl));
  return router;
}

module.exports = { createAdminRoutes };
