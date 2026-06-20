function adminAuth(req, res, next) {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Доступ дозволено лише адміністратору' });
  }
  next();
}

module.exports = { adminAuth };
