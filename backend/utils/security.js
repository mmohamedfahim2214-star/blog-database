// Password hashing with Node crypto and signed tokens with jsonwebtoken.
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
}
function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const attempt = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(attempt, Buffer.from(hash, 'hex'));
}
function sign(payload) {
  return jwt.sign(payload, process.env.TOKEN_SECRET, { expiresIn: '7d' });
}
function verify(token) {
  if (!token) return null;
  try { return jwt.verify(token, process.env.TOKEN_SECRET); }
  catch (e) { return null; }
}
module.exports = { hashPassword, checkPassword, sign, verify };
