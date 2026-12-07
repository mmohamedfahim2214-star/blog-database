# Marginalia – Full-Stack Blog Application

A blog application with a responsive frontend, a Node.js + Express REST API and a MongoDB database.
Users can register, log in, publish blog posts, read every post on the home page and open any post on its own page.

Built for **Module 05: Authentication & Dashboard**, building on the Module 04 CRUD features.

## Features
- Data stored in **MongoDB Atlas** (users and blog posts) using Mongoose
- Passwords stored as salted hashes, never plain text
- Database link kept in a `.env` file that is not uploaded to GitHub
- Home page loads all blogs from the database
- Search posts by title, body or author and filter by category
- Blog details page for each post
- Token-based login; dashboard, create, edit, and profile routes need a login
- Profile page to update your name and view account details
- Protected routes return users to their requested page after login
- Authors can edit and delete their own posts
- Responsive layout with light and dark mode
- Demo mode: if the server is not running, the single-file UI still works using browser storage

## Tech stack
HTML, CSS, JavaScript · Node.js, Express.js · MongoDB Atlas, Mongoose

## Project structure
```
.
├── backend/
│   ├── server.js            app entry; connects to MongoDB; serves the frontend
│   ├── models/User.js       user schema
│   ├── models/Post.js       blog post schema
│   ├── routes/auth.js       register, login, profile, me
│   ├── routes/posts.js      list, mine, single post, create, edit, delete
│   ├── middleware/auth.js   checks the Bearer token
│   ├── utils/security.js    password hashing (Node crypto) + JWTs
│   ├── .env.example         copy to .env and add your values
│   └── package.json
├── frontend/                index.html, css/style.css, js/api.js, js/script.js
└── standalone/blog-app-standalone.html
```

## Getting started
Requires Node.js 18 or newer and a free MongoDB Atlas cluster.

1. Create `backend/.env` from `backend/.env.example` and paste your own `MONGODB_URI`.
2. Run:
```bash
cd backend
npm install
npm start
```
3. Open http://localhost:3000

## API reference
Base URL: `http://localhost:3000/api`

| Method | Route           | Auth | Description                |
|--------|-----------------|------|----------------------------|
| POST   | /auth/register  | No   | Create an account          |
| POST   | /auth/login     | No   | Log in, returns a token    |
| GET    | /auth/me        | Yes  | Get the logged-in user     |
| PUT    | /auth/profile   | Yes  | Update your profile name   |
| GET    | /posts          | No   | List all posts             |
| GET    | /posts/mine     | Yes  | List your own posts        |
| GET    | /posts/:id      | No   | Get one post (details page)|
| POST   | /posts          | Yes  | Create a post              |
| PUT    | /posts/:id      | Yes  | Edit your own post         |
| DELETE | /posts/:id      | Yes  | Delete your own post       |

Protected routes need the header `Authorization: Bearer <token>`.
Errors return `{ "error": "message" }`.

## Authentication
The API uses JSON Web Tokens (JWT) signed with `TOKEN_SECRET`. Tokens expire after **7 days**.
Send the token as `Authorization: Bearer <token>` for protected routes, including profile updates,
your posts, and post create, edit, or delete operations. Expired or invalid tokens require logging in again.

## Security notes
- `.env` is listed in `.gitignore`. Never commit your database password.
- Set a long random `TOKEN_SECRET` before deploying.
- In Atlas, restrict the IP access list before using real data.

## Author
M. Mohamed Fahim – [GitHub](https://github.com/mmohamedfahim2214-star)
