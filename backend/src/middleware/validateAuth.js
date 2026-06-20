function validateRegister(req, res, next) {
  const { name, email, password } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: "Поле 'name' обов'язкове" });
  if (!email || !email.trim()) return res.status(400).json({ error: "Поле 'email' обов'язкове" });
  if (!password || password.length < 6) return res.status(400).json({ error: "Пароль мінімум 6 символів" });
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) return res.status(400).json({ error: 'Невірний формат email' });
  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body;
  if (!email || !email.trim()) return res.status(400).json({ error: "Поле 'email' обов'язкове" });
  if (!password) return res.status(400).json({ error: "Поле 'password' обов'язкове" });
  next();
}

module.exports = { validateRegister, validateLogin };
