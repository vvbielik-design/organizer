function createNoteRepository(pool) {
  return {
    async findAllByUser(userId) {
      const [rows] = await pool.query(
        'SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC',
        [userId]
      );
      return rows;
    },
    async findById(id) {
      const [rows] = await pool.query('SELECT * FROM notes WHERE id = ?', [id]);
      return rows[0] || null;
    },
    async create({ user_id, title, content }) {
      const [result] = await pool.query(
        'INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)',
        [user_id, title, content || '']
      );
      return this.findById(result.insertId);
    },
    async update(id, fields) {
      const allowed = ['title', 'content'];
      const updates = allowed.filter(k => fields[k] !== undefined);
      if (!updates.length) return this.findById(id);
      const setClause = updates.map(k => `\`${k}\` = ?`).join(', ');
      const values = [...updates.map(k => fields[k]), id];
      await pool.query(`UPDATE notes SET ${setClause} WHERE id = ?`, values);
      return this.findById(id);
    },
    async delete(id) {
      await pool.query('DELETE FROM notes WHERE id = ?', [id]);
    }
  };
}

module.exports = { createNoteRepository };
