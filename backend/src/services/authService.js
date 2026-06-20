const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

function createAuthService(userRepo) {
  const secret = process.env.JWT_SECRET || 'organizer_jwt_secret_2025';

  return {
    async register({ name, email, password }) {
      const existing = await userRepo.findByEmail(email);
      if (existing) {
        const err = new Error('Email вже використовується');
        err.status = 409;
        throw err;
      }
      const password_hash = await bcrypt.hash(password, 10);
      const user = await userRepo.create({ name: name.trim(), email: email.trim(), password_hash, role: 'user' });
      const token = jwt.sign({ userId: user.id, role: user.role }, secret, { expiresIn: '7d' });
      return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
    },

    async login({ email, password }) {
      const user = await userRepo.findByEmail(email.trim());
      if (!user) {
        const err = new Error('Невірний email або пароль');
        err.status = 401;
        throw err;
      }
      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        const err = new Error('Невірний email або пароль');
        err.status = 401;
        throw err;
      }
      const token = jwt.sign({ userId: user.id, role: user.role }, secret, { expiresIn: '7d' });
      return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
    },

    async getMe(userId) {
      const user = await userRepo.findById(userId);
      if (!user) {
        const err = new Error('Користувача не знайдено');
        err.status = 404;
        throw err;
      }
      return { id: user.id, name: user.name, email: user.email, role: user.role };
    }
  };
}

module.exports = { createAuthService };
