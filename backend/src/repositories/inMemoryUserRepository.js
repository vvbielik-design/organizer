function createInMemoryUserRepository() {
  const users = new Map();
  let nextId = 1;

  return {
    async findByEmail(email) {
      for (const u of users.values()) {
        if (u.email === email) return u;
      }
      return null;
    },
    async findById(id) {
      return users.get(id) || null;
    },
    async findAll() {
      return [...users.values()];
    },
    async countAll() {
      return users.size;
    },
    async create({ name, email, password_hash, role = 'user' }) {
      const user = { id: nextId++, name, email, password_hash, role, created_at: new Date() };
      users.set(user.id, user);
      return user;
    },
    async delete(id) {
      return users.delete(id);
    },
    _setAdmin(email) {
      for (const u of users.values()) {
        if (u.email === email) { u.role = 'admin'; return; }
      }
    },
    _clear() { users.clear(); nextId = 1; }
  };
}

module.exports = { createInMemoryUserRepository };
