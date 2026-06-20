function validateNote(req, res, next) {
  const { title } = req.body;
  if (!title || !title.trim()) return res.status(400).json({ error: "Поле 'title' обов'язкове" });
  next();
}

module.exports = { validateNote };
