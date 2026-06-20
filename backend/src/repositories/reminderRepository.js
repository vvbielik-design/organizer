function createReminderRepository(pool) {
  return {
    async create({ user_id, event_id, message, remind_at }) {
      const [result] = await pool.query(
        'INSERT INTO reminders (user_id, event_id, message, remind_at) VALUES (?, ?, ?, ?)',
        [user_id, event_id, message, remind_at]
      );
      const [rows] = await pool.query('SELECT * FROM reminders WHERE id = ?', [result.insertId]);
      return rows[0];
    },
    async findUpcoming(userId) {
      const [rows] = await pool.query(
        `SELECT * FROM reminders
         WHERE user_id = ? AND is_sent = 0 AND remind_at <= DATE_ADD(NOW(), INTERVAL 24 HOUR)
         ORDER BY remind_at ASC`,
        [userId]
      );
      return rows;
    },
    async findAllByUser(userId) {
      const [rows] = await pool.query(
        'SELECT * FROM reminders WHERE user_id = ? ORDER BY remind_at ASC',
        [userId]
      );
      return rows;
    },
    async findByEventId(eventId) {
      const [rows] = await pool.query('SELECT * FROM reminders WHERE event_id = ?', [eventId]);
      return rows;
    },
    async deleteByEventId(eventId) {
      await pool.query('DELETE FROM reminders WHERE event_id = ?', [eventId]);
    }
  };
}

module.exports = { createReminderRepository };
