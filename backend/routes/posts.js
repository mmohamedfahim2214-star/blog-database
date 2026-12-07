const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const asyncHandler = require('../utils/asyncHandler');
const requireAuth = require('../middleware/auth');
const router = express.Router();

// GET /api/posts  -> all blogs from the database, newest first
router.get('/', asyncHandler(async (req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 });
  res.json({ posts });
}));

// GET /api/posts/mine  -> posts written by the logged-in user
router.get('/mine', requireAuth, asyncHandler(async (req, res) => {
  const [posts, totalPosts] = await Promise.all([
    Post.find({ authorId: req.user.id }).sort({ createdAt: -1 }),
    Post.countDocuments()
  ]);
  res.json({ posts, totalPosts });
}));

// GET /api/posts/:id  -> one blog (for the blog details page)
router.get('/:id', asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Post not found.' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  res.json({ post });
}));

// POST /api/posts  -> create blog (protected)
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const title = String(req.body.title || '').trim();
  const body = String(req.body.body || '').trim();
  const category = String(req.body.category || 'Learning').trim().slice(0, 30);
  if (title.length < 3 || title.length > 90) return res.status(400).json({ error: 'Title must be 3 to 90 characters.' });
  if (body.length < 30) return res.status(400).json({ error: 'Write at least 30 characters in the post.' });

  const post = await Post.create({ title, category, body, author: req.user.name, authorId: req.user.id });
  res.status(201).json({ post });
}));

// PUT /api/posts/:id  -> only the author can edit (protected)
router.put('/:id', requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Post not found.' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  if (post.authorId !== req.user.id) return res.status(403).json({ error: 'You can only edit your own posts.' });

  const title = String(req.body.title || '').trim();
  const body = String(req.body.body || '').trim();
  const category = String(req.body.category || 'Learning').trim();
  if (title.length < 3 || title.length > 90) return res.status(400).json({ error: 'Title must be 3 to 90 characters.' });
  if (body.length < 30) return res.status(400).json({ error: 'Write at least 30 characters in the post.' });
  if (category.length > 30) return res.status(400).json({ error: 'Category must be 30 characters or fewer.' });

  post.title = title;
  post.category = category;
  post.body = body;
  await post.save();
  res.json({ post });
}));

// DELETE /api/posts/:id  -> only the author can delete (protected)
router.delete('/:id', requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Post not found.' });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  if (post.authorId !== req.user.id) return res.status(403).json({ error: 'You can only delete your own posts.' });
  await post.deleteOne();
  res.json({ ok: true });
}));

module.exports = router;
