function createEventRepository(pool) {
  return {
    async findAllByUser(userId, filters = {}) {
      let query = 'SELECT * FROM events WHERE user_id = ?';
      const params = [userId];
      if (filters.from) { query += ' AND start_datetime >= ?'; params.push(filters.from); }
      if (filters.to) { query += ' AND start_datetime <= ?'; params.push(filters.to); }
      query += ' ORDER BY start_datetime ASC';
      const [rows] = await pool.query(query, params);
      return rows;
    },
    async findAll() {
      const [rows] = await pool.query('SELECT * FROM events ORDER BY start_datetime ASC');
      return rows;
    },
    async countAll() {
      const [[row]] = await pool.query('SELECT COUNT(*) as cnt FROM events');
      return row.cnt;
    },
    async findById(id) {
      const [rows] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);
      return rows[0] || null;
    },
    async create({ user_id, title, description, start_datetime, end_datetime, color, recurrence, remind_before_minutes }) {
      const [result] = await pool.query(
        'INSERT INTO events (user_id, title, description, start_datetime, end_datetime, color, recurrence, remind_before_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          user_id, title, description || '', start_datetime, end_datetime,
          color || '#1A3C6E', recurrence || 'none', remind_before_minutes != null ? remind_before_minutes : 30
        ]
      );
      return this.findById(result.insertId);
    },
    async update(id, fields) {
      const allowed = ['title', 'description', 'start_datetime', 'end_datetime', 'color', 'recurrence', 'remind_before_minutes'];
      const updates = allowed.filter(k => fields[k] !== undefined);
      if (!updates.length) return this.findById(id);
      const setClause = updates.map(k => `\`${k}\` = ?`).join(', ');
      const values = [...updates.map(k => fields[k]), id];
      await pool.query(`UPDATE events SET ${setClause} WHERE id = ?`, values);
      return this.findById(id);
    },
    async delete(id) {
      await pool.query('DELETE FROM events WHERE id = ?', [id]);
    }
  };
}

module.exports = { createEventRepository };
