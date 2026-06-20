function createUserRepository(pool) {
  return {
    async findByEmail(email) {
      const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
      return rows[0] || null;
    },
    async findById(id) {
      const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
      return rows[0] || null;
    },
    async findAll() {
      const [rows] = await pool.query(
        'SELECT id, name, email, role, created_at FROM users ORDER BY created_at ASC'
      );
      return rows;
    },
    async countAll() {
      const [[row]] = await pool.query('SELECT COUNT(*) as cnt FROM users');
      return row.cnt;
    },
    async create({ name, email, password_hash, role = 'user' }) {
      const [result] = await pool.query(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [name, email, password_hash, role]
      );
      return { id: result.insertId, name, email, role, created_at: new Date() };
    },
    async delete(id) {
      await pool.query('DELETE FROM users WHERE id = ?', [id]);
    }
  };
}

module.exports = { createUserRepository };
