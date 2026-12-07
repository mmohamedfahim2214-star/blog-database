// UI: hash routing, forms, rendering, and authenticated account pages.
// All data goes through the Api object in api.js.
(function () {
  var app = document.getElementById('app'), nav = document.getElementById('nav'), banner = document.getElementById('mode');
  var user = null, homeQuery = '', homeCategory = 'All', redirectAfterLogin = null, loginMessage = '';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(d) { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function isPrivateHash(hash) {
    var route = String(hash || '').replace(/^#/, '');
    return route === 'dashboard' || route === 'create' || route === 'profile' || route.indexOf('edit-') === 0;
  }
  function handleSessionExpired() {
    if (!Api.consumeSessionExpired()) return false;
    if (isPrivateHash(location.hash)) redirectAfterLogin = location.hash;
    user = null;
    loginMessage = 'Your session expired. Please log in again.';
    if (location.hash === '#login') render();
    else location.replace('#login');
    return true;
  }
  function logout() {
    Api.logout(); user = null; redirectAfterLogin = null; loginMessage = '';
    if (location.hash === '#home') render();
    else location.replace('#home');
  }
  function postForm(post, editing) {
    var categories = ['Learning', 'HTML', 'CSS', 'JavaScript', 'Career'];
    if (post && post.category && categories.indexOf(post.category) < 0) categories.push(post.category);
    var options = categories.map(function (category) {
      return '<option' + (post && post.category === category ? ' selected' : '') + '>' + esc(category) + '</option>';
    }).join('');
    return '<div class="panel wide"><h2>' + (editing ? 'Edit post' : 'New post') + '</h2><form id="f" novalidate><label for="t">Title</label><input id="t" maxlength="90"' +
      (post ? ' value="' + esc(post.title) + '"' : '') + '><label for="k">Category</label><select id="k">' + options +
      '</select><label for="b">Post</label><textarea id="b">' + (post ? esc(post.body) : '') +
      '</textarea><p class="err" id="m" role="alert"></p><button type="submit">' + (editing ? 'Save changes' : 'Publish') +
      '</button> <a class="btn ghost" href="#' + (editing ? 'post-' + esc(post.id) : 'dashboard') + '">Cancel</a></form></div>';
  }
  function renderNav(route) {
    var links = [['home', 'Home']];
    if (user) links.push(['dashboard', 'Dashboard'], ['create', 'New post'], ['profile', 'Profile']); else links.push(['login', 'Log in'], ['register', 'Sign up']);
    nav.innerHTML = links.map(function (l) { return '<a href="#' + l[0] + '"' + (route === l[0] ? ' aria-current="page"' : '') + '>' + l[1] + '</a>'; }).join('') +
      (user ? '<button class="ghost" id="out">Log out</button>' : '');
    var o = document.getElementById('out');
    if (o) o.onclick = logout;
  }
  function card(p) {
    return '<article class="card"><span class="tag">' + esc(p.category) + '</span><h3><a href="#post-' + esc(p.id) + '">' + esc(p.title) + '</a></h3><p>' + esc(p.body.length > 130 ? p.body.slice(0, 130) + '…' : p.body) + '</p><span class="meta">' + esc(p.author) + ' · ' + fmt(p.date) + '</span><a class="more" href="#post-' + esc(p.id) + '">Read this post</a></article>';
  }
  function renderHomeGrid(posts) {
    var query = homeQuery.toLowerCase();
    var matches = posts.filter(function (p) {
      return (homeCategory === 'All' || p.category === homeCategory) &&
        (!query || [p.title, p.body, p.author].some(function (value) { return value.toLowerCase().indexOf(query) >= 0; }));
    });
    document.getElementById('post-grid').innerHTML = matches.length
      ? matches.map(card).join('')
      : '<div class="empty">No posts match your search. Try another term or category.</div>';
  }

  var views = {
    home: function (posts) {
      var categories = [];
      posts.forEach(function (post) { if (categories.indexOf(post.category) < 0) categories.push(post.category); });
      categories.sort(function (a, b) { return a.localeCompare(b); });
      return '<section class="hero"><h1>Write it down while you still understand it.</h1><p>Marginalia is a place for short, useful posts about what you are learning.</p>' +
        (user ? '<a class="btn" href="#create">Write a post</a>' : '<a class="btn" href="#register">Create an account</a> <a class="btn ghost" href="#login">Log in</a>') + '</section>' +
        '<div class="top"><h2 style="margin:0">Latest posts</h2></div><div class="post-filters"><label for="post-search">Search posts</label><input id="post-search" type="search" value="' + esc(homeQuery) + '" placeholder="Search title, post or author">' +
        '<div class="category-filters" aria-label="Filter posts by category"><button type="button" class="filter-button' + (homeCategory === 'All' ? ' active' : '') + '" data-category="All" aria-pressed="' + (homeCategory === 'All') + '">All</button>' +
        categories.map(function (category) {
          return '<button type="button" class="filter-button' + (homeCategory === category ? ' active' : '') + '" data-category="' + esc(category) + '" aria-pressed="' + (homeCategory === category) + '">' + esc(category) + '</button>';
        }).join('') + '</div></div><div class="grid" id="post-grid"></div>';
    },
    login: function () {
      return '<div class="panel"><h2>Log in</h2><form id="f" novalidate><label for="e">Email</label><input id="e" type="email" autocomplete="email"><label for="p">Password</label><input id="p" type="password" autocomplete="current-password"><p class="err" id="m" role="alert">' + esc(loginMessage) + '</p><button type="submit" style="width:100%">Log in</button></form><p class="meta" style="margin-top:1rem">New here? <a href="#register">Create an account</a></p></div>';
    },
    register: function () {
      return '<div class="panel"><h2>Create your account</h2><form id="f" novalidate><label for="n">Full name</label><input id="n" autocomplete="name"><label for="e">Email</label><input id="e" type="email" autocomplete="email"><label for="p">Password (6+ characters)</label><input id="p" type="password" autocomplete="new-password"><label for="c">Confirm password</label><input id="c" type="password" autocomplete="new-password"><p class="err" id="m" role="alert"></p><button type="submit" style="width:100%">Sign up</button></form><p class="meta" style="margin-top:1rem">Already registered? <a href="#login">Log in</a></p></div>';
    },
    dashboard: function (posts, totalPosts) {
      return '<div class="top"><div><h2 style="margin:0">Hi, ' + esc(user.name.split(' ')[0]) + '</h2><span class="meta">' + esc(user.email) + '</span></div><a class="btn" href="#create">New post</a></div>' +
        '<div class="stats"><div class="stat"><b>' + posts.length + '</b><span class="meta">Your posts</span></div><div class="stat"><b>' + totalPosts + '</b><span class="meta">Posts on Marginalia</span></div></div>' +
        '<h2>Your posts</h2>' + (posts.length ? '<div class="card" style="padding:.2rem 1.3rem">' + posts.map(function (p) {
          return '<div class="row"><div><h3><a href="#post-' + esc(p.id) + '">' + esc(p.title) + '</a></h3><span class="meta">' + esc(p.category) + ' · ' + fmt(p.date) + '</span></div><div class="row-actions"><a class="btn ghost" href="#edit-' + esc(p.id) + '">Edit</a><button class="danger" data-del="' + esc(p.id) + '">Delete</button></div></div>';
        }).join('') + '</div>' : '<div class="empty">You have not published anything yet. <a href="#create">Write your first post</a>.</div>');
    },
    profile: function (profile, posts) {
      return '<section class="profile-page"><div class="profile-heading"><div><span class="meta">Account</span><h1 id="profile-display-name">' + esc(profile.name) + '</h1></div><button class="danger" id="profile-out">Log out</button></div>' +
        '<div class="stats profile-stats"><div class="stat"><b>' + posts.length + '</b><span class="meta">Posts published</span></div><div class="stat"><b>' + (profile.createdAt ? fmt(profile.createdAt) : '—') + '</b><span class="meta">Member since</span></div></div>' +
        '<div class="panel wide"><h2>Profile details</h2><p class="meta">Email: ' + esc(profile.email) + '</p><form id="f" novalidate><label for="profile-name">Name</label><input id="profile-name" value="' + esc(profile.name) + '" autocomplete="name"><p class="err" id="m" role="alert"></p><button type="submit">Save changes</button></form></div></section>';
    },
    post: function (posts, post) {
      return '<article class="article"><a class="meta" href="#home">Back to all posts</a>' + (user && post.authorId === user.id ? '<p class="post-edit"><a class="btn ghost" href="#edit-' + esc(post.id) + '">Edit post</a></p>' : '') +
        '<p style="margin:1rem 0 .4rem"><span class="tag">' + esc(post.category) + '</span></p><h1>' + esc(post.title) + '</h1><p class="meta">By ' + esc(post.author) + ' · ' + fmt(post.date) + '</p><div class="body">' +
        post.body.split(/\n+/).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div></article>';
    },
    create: function () { return postForm(null, false); },
    edit: function (posts, post) {
      if (post.authorId !== user.id) return '<div class="empty">You can only edit your own posts. <a href="#post-' + esc(post.id) + '">Back to the post</a>.</div>';
      return postForm(post, true);
    }
  };
  var guarded = { dashboard: 1, create: 1, profile: 1, edit: 1 };

  function bind(route) {
    var f = document.getElementById('f'), m = document.getElementById('m');
    function v(id) { return document.getElementById(id).value.trim(); }
    function raw(id) { return document.getElementById(id).value; }
    function submit(fn) {
      f.onsubmit = async function (ev) {
        ev.preventDefault(); m.textContent = '';
        var b = f.querySelector('button[type=submit]'); b.disabled = true;
        try { await fn(); } catch (e) { if (!handleSessionExpired()) m.textContent = e.message; }
        b.disabled = false;
      };
    }
    if (route === 'login') submit(async function () {
      if (!v('e') || !raw('p')) throw new Error('Enter your email and password.');
      user = await Api.login(v('e'), raw('p'));
      loginMessage = '';
      var destination = redirectAfterLogin || '#dashboard';
      redirectAfterLogin = null;
      location.hash = destination.replace(/^#/, '');
    });
    if (route === 'register') submit(async function () {
      if (!v('n')) throw new Error('Enter your full name.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('e'))) throw new Error('Enter a valid email address.');
      if (raw('p').length < 6) throw new Error('Password needs at least 6 characters.');
      if (raw('p') !== raw('c')) throw new Error('Passwords do not match.');
      user = await Api.register({ name: v('n'), email: v('e'), password: raw('p') }); location.hash = 'dashboard';
    });
    if (route === 'home') {
      var search = document.getElementById('post-search');
      search.oninput = function () { homeQuery = search.value; renderHomeGrid(currentHomePosts); };
      app.querySelectorAll('[data-category]').forEach(function (button) {
        button.onclick = function () {
          homeCategory = button.dataset.category;
          app.querySelectorAll('[data-category]').forEach(function (other) {
            var active = other.dataset.category === homeCategory;
            other.classList.toggle('active', active); other.setAttribute('aria-pressed', active);
          });
          renderHomeGrid(currentHomePosts);
        };
      });
    }
    if (route === 'profile') {
      submit(async function () {
        if (v('profile-name').length < 2) throw new Error('Enter your full name.');
        user = await Api.updateProfile(v('profile-name'));
        document.getElementById('profile-display-name').textContent = user.name;
        m.textContent = 'Profile updated.';
      });
      var profileOut = document.getElementById('profile-out');
      profileOut.onclick = logout;
    }
    if (route === 'create' || (route === 'edit' && currentEditPost && currentEditPost.authorId === user.id)) submit(async function () {
      if (v('t').length < 3 || v('t').length > 90) throw new Error('Title must be 3 to 90 characters.');
      if (v('b').length < 30) throw new Error('Write at least 30 characters in the post.');
      if (v('k').length > 30) throw new Error('Category must be 30 characters or fewer.');
      var data = { title: v('t'), category: v('k'), body: v('b') };
      if (route === 'edit') {
        await Api.update(currentEditPost.id, data); location.hash = 'post-' + currentEditPost.id;
      } else {
        await Api.create(data); location.hash = 'dashboard';
      }
    });
    if (route === 'dashboard') app.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = async function () {
        if (b.dataset.sure) {
          try { await Api.remove(b.dataset.del); }
          catch (e) { if (handleSessionExpired()) return; }
          render(); return;
        }
        b.dataset.sure = 1; b.textContent = 'Click again to delete';
      };
    });
  }

  var currentHomePosts = [], currentEditPost = null;
  async function render() {
    var raw = (location.hash || '#home').slice(1), route = raw, postId = null;
    if (raw.indexOf('post-') === 0) { route = 'post'; postId = raw.slice(5); }
    if (raw.indexOf('edit-') === 0) { route = 'edit'; postId = raw.slice(5); }
    if (!views[route]) route = 'home';
    if (guarded[route] && !user) {
      redirectAfterLogin = location.hash || '#dashboard';
      if (location.hash !== '#login') { location.replace('#login'); return; }
      route = 'login';
    }
    if ((route === 'login' || route === 'register') && user) {
      if (location.hash !== '#dashboard') { location.replace('#dashboard'); return; }
      route = 'dashboard';
    }
    var posts = [], post = null, totalPosts = 0, profile = null;
    if (route === 'home') {
      try { posts = await Api.posts(); }
      catch (e) {
        if (handleSessionExpired()) return;
        renderNav(route); app.innerHTML = '<div class="empty">Could not load posts. ' + esc(e.message) + '</div>'; return;
      }
    }
    if (route === 'dashboard') {
      try {
        var mine = await Api.mine();
        posts = mine.posts; totalPosts = mine.totalPosts;
      } catch (e) {
        if (handleSessionExpired()) return;
        renderNav(route); app.innerHTML = '<div class="empty">Could not load your posts. ' + esc(e.message) + '</div>'; return;
      }
    }
    if (route === 'profile') {
      try {
        var profileData = await Promise.all([Api.profile(), Api.mine()]);
        profile = profileData[0]; posts = profileData[1].posts; user = profile;
      } catch (e) {
        if (handleSessionExpired()) return;
        renderNav(route); app.innerHTML = '<div class="empty">Could not load your profile. ' + esc(e.message) + '</div>'; return;
      }
    }
    if (route === 'post' || route === 'edit') {
      try { post = await Api.post(postId); }
      catch (e) {
        if (handleSessionExpired()) return;
        renderNav(route); app.innerHTML = '<div class="empty">' + esc(e.message) + ' <a href="#home">Back to all posts</a></div>'; return;
      }
    }
    currentEditPost = route === 'edit' ? post : null;
    if (route === 'home') currentHomePosts = posts;
    if (route === 'dashboard') app.innerHTML = views.dashboard(posts, totalPosts);
    else if (route === 'profile') app.innerHTML = views.profile(profile, posts);
    else app.innerHTML = views[route](posts, post);
    renderNav(route);
    if (route === 'home') renderHomeGrid(posts);
    bind(route);
    document.title = route === 'post' ? post.title + ' – Marginalia' : 'Marginalia – ' + route.charAt(0).toUpperCase() + route.slice(1);
    if (route === 'post') window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
  (async function start() {
    var mode = await Api.init();
    if (mode === 'demo') { banner.hidden = false; banner.textContent = 'Demo mode: backend not connected. Your data is saved only in this browser.'; }
    user = await Api.me();
    if (Api.consumeSessionExpired()) {
      if (isPrivateHash(location.hash)) redirectAfterLogin = location.hash;
      user = null;
      loginMessage = 'Your session expired. Please log in again.';
      if (location.hash !== '#login') location.replace('#login');
    }
    render();
  })();
})();
