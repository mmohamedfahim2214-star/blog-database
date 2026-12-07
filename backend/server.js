require('dotenv').config(); // must be first: loads backend/.env

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const Post = require('./models/Post');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Allow the frontend to call the API even when index.html is opened as a file
app.use((req, res, next) => {
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found.' }));

// Serve the frontend from the same server: http://localhost:3000
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status && err.status < 500 ? err.status : 500;
  res.status(status).json({ error: status < 500 ? err.message : 'Something went wrong on the server.' });
});

// Add 3 sample posts the first time, so the home page is not empty
async function seedIfEmpty() {
  if (await Post.countDocuments() > 0) return;
  await Post.insertMany([
    { title: 'Why your first project should be small', category: 'Learning', author: 'Anaya R.', authorId: 'seed', date: '2026-11-02', body: 'Pick something you can finish in a weekend. A finished small project teaches more than an abandoned big one, and it gives you something real to show.' },
    { title: 'CSS Grid in ten minutes', category: 'CSS', author: 'Karthik S.', authorId: 'seed', date: '2026-11-09', body: 'Grid lets you describe a layout in two lines: how many columns you want and how much space sits between them. Start with repeat(auto-fill, minmax()).' },
    { title: 'Form validation that does not annoy people', category: 'JavaScript', author: 'Meera P.', authorId: 'seed', date: '2026-11-18', body: 'Check fields when the person leaves them or submits, say exactly what is wrong, and never clear what they typed.' }
  ]);
  console.log('Added sample posts');
}

async function start() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is missing. Create backend/.env from .env.example and add your connection link.');
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');
  } catch (e) {
    console.error('Could not connect to MongoDB: ' + e.message);
    process.exit(1);
  }
  await seedIfEmpty();
  app.listen(PORT, () => console.log('Marginalia running at http://localhost:' + PORT));
}
start();
