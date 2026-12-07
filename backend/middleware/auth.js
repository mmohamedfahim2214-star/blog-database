const { verify } = require('../utils/security');

// Protects a route: requires "Authorization: Bearer <token>"
module.exports = function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const payload = verify(header.startsWith('Bearer ') ? header.slice(7) : '');
  if (!payload) return res.status(401).json({ error: 'Please log in to continue.' });
  req.user = { id: payload.id, name: payload.name, email: payload.email };
  next();
};
