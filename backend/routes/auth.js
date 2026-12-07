const express = require('express');
const User = require('../models/User');
const Post = require('../models/Post');
const asyncHandler = require('../utils/asyncHandler');
const { hashPassword, checkPassword, sign } = require('../utils/security');
const requireAuth = require('../middleware/auth');
const router = express.Router();

const publicUser = (u) => ({ id: u._id.toString(), name: u.name, email: u.email, createdAt: u.createdAt });

// POST /api/auth/register
router.post('/register', asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (name.length < 2) return res.status(400).json({ error: 'Enter your full name.' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password needs at least 6 characters.' });

  if (await User.findOne({ email })) return res.status(409).json({ error: 'That email is already registered. Log in instead.' });
  let user;
  try {
    user = await User.create({ name, email, password: hashPassword(password) });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'That email is already registered. Log in instead.' });
    throw e;
  }
  res.status(201).json({ token: sign(publicUser(user)), user: publicUser(user) });
}));

// POST /api/auth/login
router.post('/login', asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = await User.findOne({ email });
  if (!user || !checkPassword(password, user.password)) {
    return res.status(401).json({ error: 'Email or password is incorrect. Check both and try again.' });
  }
  res.json({ token: sign(publicUser(user)), user: publicUser(user) });
}));

// GET /api/auth/me (protected)
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ error: 'Please log in to continue.' });
  res.json({ user: publicUser(user) });
}));

// PUT /api/auth/profile (protected)
router.put('/profile', requireAuth, asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (name.length < 2) return res.status(400).json({ error: 'Enter your full name.' });

  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ error: 'Please log in to continue.' });
  user.name = name;
  await user.save();
  await Post.updateMany({ authorId: req.user.id }, { $set: { author: name } });

  const updatedUser = publicUser(user);
  res.json({ token: sign(updatedUser), user: updatedUser });
}));

module.exports = router;
