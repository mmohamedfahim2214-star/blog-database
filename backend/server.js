const app = require('./app');
const { connect } = require('./db');
const express = require('express');
const path = require('path');
const Post = require('./models/Post');

const PORT = process.env.PORT || 3000;

// Serve the frontend from the same server: http://localhost:3000
app.use(express.static(path.join(__dirname, '..', 'frontend')));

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
    await connect();
    console.log('MongoDB connected');
  } catch (e) {
    console.error('Could not connect to MongoDB: ' + e.message);
    process.exit(1);
  }
  await seedIfEmpty();
  app.listen(PORT, () => console.log('Marginalia running at http://localhost:' + PORT));
}
start();
