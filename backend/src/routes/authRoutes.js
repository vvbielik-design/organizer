const { Router } = require('express');
const { validateRegister, validateLogin } = require('../middleware/validateAuth');
const { createAuthMiddleware } = require('../middleware/auth');

function createAuthRoutes(ctrl) {
  const router = Router();
  const auth = createAuthMiddleware();

  router.post('/register', validateRegister, (req, res, next) => ctrl.register(req, res, next));
  router.post('/login', validateLogin, (req, res, next) => ctrl.login(req, res, next));
  router.get('/me', auth, (req, res, next) => ctrl.getMe(req, res, next));

  return router;
}

module.exports = { createAuthRoutes };
