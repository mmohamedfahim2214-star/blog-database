// UI: hash routing (#home #login #register #dashboard #create), forms, rendering.
// All data goes through the Api object in api.js.
(function () {
  var app = document.getElementById('app'), nav = document.getElementById('nav'), banner = document.getElementById('mode');
  var user = null;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(d) { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }

  function renderNav(route) {
    var links = [['home', 'Home']];
    if (user) links.push(['dashboard', 'Dashboard'], ['create', 'New post']); else links.push(['login', 'Log in'], ['register', 'Sign up']);
    nav.innerHTML = links.map(function (l) { return '<a href="#' + l[0] + '"' + (route === l[0] ? ' aria-current="page"' : '') + '>' + l[1] + '</a>'; }).join('') +
      (user ? '<button class="ghost" id="out">Log out</button>' : '');
    var o = document.getElementById('out');
    if (o) o.onclick = function () { Api.logout(); user = null; if (!location.hash || location.hash === '#home') render(); else location.hash = 'home'; };
  }
  function card(p) {
    return '<article class="card"><span class="tag">' + esc(p.category) + '</span><h3><a href="#post-' + esc(p.id) + '">' + esc(p.title) + '</a></h3><p>' + esc(p.body.length > 130 ? p.body.slice(0, 130) + '…' : p.body) + '</p><span class="meta">' + esc(p.author) + ' · ' + fmt(p.date) + '</span><a class="more" href="#post-' + esc(p.id) + '">Read this post</a></article>';
  }

  var views = {
    home: function (posts) {
      return '<section class="hero"><h1>Write it down while you still understand it.</h1><p>Marginalia is a place for short, useful posts about what you are learning.</p>' +
        (user ? '<a class="btn" href="#create">Write a post</a>' : '<a class="btn" href="#register">Create an account</a> <a class="btn ghost" href="#login">Log in</a>') + '</section>' +
        '<div class="top"><h2 style="margin:0">Latest posts</h2></div><div class="grid">' + posts.map(card).join('') + '</div>';
    },
    login: function () {
      return '<div class="panel"><h2>Log in</h2><form id="f" novalidate><label for="e">Email</label><input id="e" type="email" autocomplete="email"><label for="p">Password</label><input id="p" type="password" autocomplete="current-password"><p class="err" id="m" role="alert"></p><button type="submit" style="width:100%">Log in</button></form><p class="meta" style="margin-top:1rem">New here? <a href="#register">Create an account</a></p></div>';
    },
    register: function () {
      return '<div class="panel"><h2>Create your account</h2><form id="f" novalidate><label for="n">Full name</label><input id="n" autocomplete="name"><label for="e">Email</label><input id="e" type="email" autocomplete="email"><label for="p">Password (6+ characters)</label><input id="p" type="password" autocomplete="new-password"><label for="c">Confirm password</label><input id="c" type="password" autocomplete="new-password"><p class="err" id="m" role="alert"></p><button type="submit" style="width:100%">Sign up</button></form><p class="meta" style="margin-top:1rem">Already registered? <a href="#login">Log in</a></p></div>';
    },
    dashboard: function (posts) {
      var mine = posts.filter(function (p) { return p.authorId === user.id; });
      return '<div class="top"><div><h2 style="margin:0">Hi, ' + esc(user.name.split(' ')[0]) + '</h2><span class="meta">' + esc(user.email) + '</span></div><a class="btn" href="#create">New post</a></div>' +
        '<div class="stats"><div class="stat"><b>' + mine.length + '</b><span class="meta">Your posts</span></div><div class="stat"><b>' + posts.length + '</b><span class="meta">Posts on Marginalia</span></div></div>' +
        '<h2>Your posts</h2>' + (mine.length ? '<div class="card" style="padding:.2rem 1.3rem">' + mine.map(function (p) {
          return '<div class="row"><div><h3><a href="#post-' + esc(p.id) + '">' + esc(p.title) + '</a></h3><span class="meta">' + esc(p.category) + ' · ' + fmt(p.date) + '</span></div><button class="danger" data-del="' + esc(p.id) + '">Delete</button></div>';
        }).join('') + '</div>' : '<div class="empty">You have not published anything yet. <a href="#create">Write your first post</a>.</div>');
    },
    post: function (posts, post) {
      return '<article class="article"><a class="meta" href="#home">Back to all posts</a><p style="margin:1rem 0 .4rem"><span class="tag">' + esc(post.category) + '</span></p><h1>' + esc(post.title) + '</h1><p class="meta">By ' + esc(post.author) + ' · ' + fmt(post.date) + '</p><div class="body">' +
        post.body.split(/\n+/).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div></article>';
    },
    create: function () {
      return '<div class="panel wide"><h2>New post</h2><form id="f" novalidate><label for="t">Title</label><input id="t" maxlength="90"><label for="k">Category</label><select id="k"><option>Learning</option><option>HTML</option><option>CSS</option><option>JavaScript</option><option>Career</option></select><label for="b">Post</label><textarea id="b"></textarea><p class="err" id="m" role="alert"></p><button type="submit">Publish</button> <a class="btn ghost" href="#dashboard">Cancel</a></form></div>';
    }
  };
  var guarded = { dashboard: 1, create: 1 };

  function bind(route) {
    var f = document.getElementById('f'), m = document.getElementById('m');
    function v(id) { return document.getElementById(id).value.trim(); }
    function raw(id) { return document.getElementById(id).value; }
    function submit(fn) {
      f.onsubmit = async function (ev) {
        ev.preventDefault(); m.textContent = '';
        var b = f.querySelector('button[type=submit]'); b.disabled = true;
        try { await fn(); } catch (e) { m.textContent = e.message; }
        b.disabled = false;
      };
    }
    if (route === 'login') submit(async function () {
      if (!v('e') || !raw('p')) throw new Error('Enter your email and password.');
      user = await Api.login(v('e'), raw('p')); location.hash = 'dashboard';
    });
    if (route === 'register') submit(async function () {
      if (!v('n')) throw new Error('Enter your full name.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('e'))) throw new Error('Enter a valid email address.');
      if (raw('p').length < 6) throw new Error('Password needs at least 6 characters.');
      if (raw('p') !== raw('c')) throw new Error('Passwords do not match.');
      user = await Api.register({ name: v('n'), email: v('e'), password: raw('p') }); location.hash = 'dashboard';
    });
    if (route === 'create') submit(async function () {
      if (v('t').length < 3) throw new Error('Add a title of at least 3 characters.');
      if (v('b').length < 30) throw new Error('Write at least 30 characters in the post.');
      await Api.create({ title: v('t'), category: raw('k'), body: v('b') }); location.hash = 'dashboard';
    });
    if (route === 'dashboard') app.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = async function () {
        if (b.dataset.sure) { try { await Api.remove(b.dataset.del); } catch (e) {} render(); return; }
        b.dataset.sure = 1; b.textContent = 'Click again to delete';
      };
    });
  }

  async function render() {
    var raw = (location.hash || '#home').slice(1), route = raw, postId = null;
    if (raw.indexOf('post-') === 0) { route = 'post'; postId = raw.slice(5); }
    if (!views[route]) route = 'home';
    if (guarded[route] && !user) route = 'login';
    if ((route === 'login' || route === 'register') && user) route = 'dashboard';
    var posts = [], post = null;
    if (route === 'home' || route === 'dashboard') {
      try { posts = await Api.posts(); }
      catch (e) { renderNav(route); app.innerHTML = '<div class="empty">Could not load posts. ' + esc(e.message) + '</div>'; return; }
    }
    if (route === 'post') {
      try { post = await Api.post(postId); }
      catch (e) { renderNav(route); app.innerHTML = '<div class="empty">' + esc(e.message) + ' <a href="#home">Back to all posts</a></div>'; return; }
    }
    app.innerHTML = views[route](posts, post); renderNav(route); bind(route);
    document.title = route === 'post' ? post.title + ' – Marginalia' : 'Marginalia – ' + route.charAt(0).toUpperCase() + route.slice(1);
    if (route === 'post') window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
  (async function start() {
    var mode = await Api.init();
    if (mode === 'demo') { banner.hidden = false; banner.textContent = 'Demo mode: backend not connected. Your data is saved only in this browser.'; }
    user = await Api.me();
    render();
  })();
})();
