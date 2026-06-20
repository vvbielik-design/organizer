const jwt = require('jsonwebtoken');

function createAuthMiddleware() {
  return function auth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Токен авторизації відсутній' });
    }
    const token = header.slice(7);
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET || 'organizer_jwt_secret_2025');
      req.userId = payload.userId;
      req.userRole = payload.role || 'user';
      next();
    } catch {
      return res.status(401).json({ error: 'Недійсний або прострочений токен' });
    }
  };
}

module.exports = { createAuthMiddleware };
