function createTaskRepository(pool) {
  return {
    async findAllByUser(userId, filters = {}) {
      let query = 'SELECT * FROM tasks WHERE user_id = ?';
      const params = [userId];
      if (filters.status) { query += ' AND status = ?'; params.push(filters.status); }
      if (filters.priority) { query += ' AND priority = ?'; params.push(filters.priority); }
      query += ' ORDER BY created_at DESC';
      const [rows] = await pool.query(query, params);
      return rows;
    },
    async findById(id) {
      const [rows] = await pool.query('SELECT * FROM tasks WHERE id = ?', [id]);
      return rows[0] || null;
    },
    async create({ user_id, title, description, status, priority, deadline }) {
      const [result] = await pool.query(
        'INSERT INTO tasks (user_id, title, description, status, priority, deadline) VALUES (?, ?, ?, ?, ?, ?)',
        [user_id, title, description || '', status || 'Нове', priority || 'Середній', deadline || null]
      );
      return this.findById(result.insertId);
    },
    async update(id, fields) {
      const allowed = ['title', 'description', 'status', 'priority', 'deadline'];
      const updates = allowed.filter(k => fields[k] !== undefined);
      if (!updates.length) return this.findById(id);
      const setClause = updates.map(k => `\`${k}\` = ?`).join(', ');
      const values = [...updates.map(k => fields[k]), id];
      await pool.query(`UPDATE tasks SET ${setClause} WHERE id = ?`, values);
      return this.findById(id);
    },
    async delete(id) {
      await pool.query('DELETE FROM tasks WHERE id = ?', [id]);
    }
  };
}

module.exports = { createTaskRepository };
