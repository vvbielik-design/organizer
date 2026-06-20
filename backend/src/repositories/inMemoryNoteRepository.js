function createInMemoryNoteRepository() {
  const notes = new Map();
  let nextId = 1;

  return {
    async findAllByUser(userId) {
      return [...notes.values()]
        .filter(n => n.user_id === userId)
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    },
    async findAll() {
      return [...notes.values()];
    },
    async countAll() {
      return notes.size;
    },
    async findById(id) {
      return notes.get(id) || null;
    },
    async create({ user_id, title, content }) {
      const now = new Date();
      const note = {
        id: nextId++,
        user_id,
        title,
        content: content || '',
        created_at: now,
        updated_at: now
      };
      notes.set(note.id, note);
      return note;
    },
    async update(id, fields) {
      const note = notes.get(id);
      if (!note) return null;
      if (fields.title !== undefined) note.title = fields.title;
      if (fields.content !== undefined) note.content = fields.content;
      note.updated_at = new Date();
      notes.set(id, note);
      return note;
    },
    async delete(id) {
      return notes.delete(id);
    },
    _clear() { notes.clear(); nextId = 1; }
  };
}

module.exports = { createInMemoryNoteRepository };
