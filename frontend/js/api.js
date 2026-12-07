// API layer. Uses the Express backend when it is reachable.
// If not (for example the HTML file was sent to someone without the server),
// it falls back to "demo mode" and saves data in the browser, so the UI still works.
var Api = (function () {
  var BASE = location.protocol === 'file:' ? 'http://localhost:3000' : '';
  var mode = 'demo', mem = {}, sessionExpired = false;

  function ls(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } }
  function sv(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function rm(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} }

  // ---------- remote (Express) ----------
  function req(method, url, body) {
    var h = { 'Content-Type': 'application/json' }, t = ls('mg_token', null);
    if (t) h.Authorization = 'Bearer ' + t;
    return fetch(BASE + url, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        if (r.status === 401 && t && url !== '/api/auth/login' && url !== '/api/auth/register') {
          rm('mg_token'); sessionExpired = true;
        }
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) throw new Error(d.error || 'Request failed.');
          return d;
        });
      });
  }
  var remote = {
    register: function (b) { return req('POST', '/api/auth/register', b).then(function (d) { sv('mg_token', d.token); return d.user; }); },
    login: function (e, p) { return req('POST', '/api/auth/login', { email: e, password: p }).then(function (d) { sv('mg_token', d.token); return d.user; }); },
    me: function () { return ls('mg_token', null) ? req('GET', '/api/auth/me').then(function (d) { return d.user; }).catch(function () { rm('mg_token'); return null; }) : Promise.resolve(null); },
    logout: function () { rm('mg_token'); },
    posts: function () { return req('GET', '/api/posts').then(function (d) { return d.posts; }); },
    post: function (id) { return req('GET', '/api/posts/' + encodeURIComponent(id)).then(function (d) { return d.post; }); },
    create: function (b) { return req('POST', '/api/posts', b).then(function (d) { return d.post; }); },
    update: function (id, b) { return req('PUT', '/api/posts/' + encodeURIComponent(id), b).then(function (d) { return d.post; }); },
    mine: function () { return req('GET', '/api/posts/mine').then(function (d) { return { posts: d.posts, totalPosts: d.totalPosts }; }); },
    profile: function () { return req('GET', '/api/auth/me').then(function (d) { return d.user; }); },
    updateProfile: function (name) {
      return req('PUT', '/api/auth/profile', { name: name }).then(function (d) {
        sv('mg_token', d.token); return d.user;
      });
    },
    remove: function (id) { return req('DELETE', '/api/posts/' + id); }
  };

  // ---------- demo (browser only) ----------
  var seed = [
    { id: 'p1', title: 'Why your first project should be small', category: 'Learning', author: 'Anaya R.', authorId: 'seed', date: '2026-11-02', body: 'Pick something you can finish in a weekend. A finished small project teaches more than an abandoned big one, and it gives you something real to show.' },
    { id: 'p2', title: 'CSS Grid in ten minutes', category: 'CSS', author: 'Karthik S.', authorId: 'seed', date: '2026-11-09', body: 'Grid lets you describe a layout in two lines: how many columns you want and how much space sits between them. Start with repeat(auto-fill, minmax()).' },
    { id: 'p3', title: 'Form validation that does not annoy people', category: 'JavaScript', author: 'Meera P.', authorId: 'seed', date: '2026-11-18', body: 'Check fields when the person leaves them or submits, say exactly what is wrong, and never clear what they typed.' }
  ];
  function pub(u) { return { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt || null }; }
  var demo = {
    register: function (b) {
      var us = ls('mg_users', []), em = b.email.toLowerCase();
      if (us.some(function (u) { return u.email === em; })) return Promise.reject(new Error('That email is already registered. Log in instead.'));
      var u = { id: 'u' + Date.now(), name: b.name, email: em, password: b.password, createdAt: new Date().toISOString() };
      us.push(u); sv('mg_users', us); sv('mg_session', u.id);
      return Promise.resolve(pub(u));
    },
    login: function (e, p) {
      var u = ls('mg_users', []).filter(function (x) { return x.email === e.toLowerCase() && x.password === p; })[0];
      if (!u) return Promise.reject(new Error('Email or password is incorrect. Check both and try again.'));
      sv('mg_session', u.id); return Promise.resolve(pub(u));
    },
    me: function () {
      var id = ls('mg_session', null);
      var u = ls('mg_users', []).filter(function (x) { return x.id === id; })[0];
      return Promise.resolve(u ? pub(u) : null);
    },
    profile: function () { return demo.me(); },
    logout: function () { rm('mg_session'); },
    posts: function () { return Promise.resolve(ls('mg_posts', seed).slice().reverse()); },
    mine: function () {
      return demo.me().then(function (u) {
        if (!u) throw new Error('Log in to continue.');
        var all = ls('mg_posts', seed).slice().reverse();
        return { posts: all.filter(function (p) { return p.authorId === u.id; }), totalPosts: all.length };
      });
    },
    post: function (id) {
      var p = ls('mg_posts', seed).filter(function (x) { return x.id === id; })[0];
      return p ? Promise.resolve(p) : Promise.reject(new Error('Post not found.'));
    },
    create: function (b) {
      return demo.me().then(function (u) {
        if (!u) throw new Error('Log in to continue.');
        var l = ls('mg_posts', seed).slice();
        var p = { id: 'p' + Date.now(), title: b.title, category: b.category, body: b.body, author: u.name, authorId: u.id, date: new Date().toISOString().slice(0, 10) };
        l.push(p); sv('mg_posts', l); return p;
      });
    },
    update: function (id, b) {
      return demo.me().then(function (u) {
        if (!u) throw new Error('Log in to continue.');
        var l = ls('mg_posts', seed).slice(), index = l.findIndex(function (p) { return p.id === id; });
        if (index < 0) throw new Error('Post not found.');
        if (l[index].authorId !== u.id) throw new Error('You can only edit your own posts.');
        l[index] = Object.assign({}, l[index], { title: b.title, category: b.category, body: b.body });
        sv('mg_posts', l); return l[index];
      });
    },
    updateProfile: function (name) {
      return demo.me().then(function (u) {
        if (!u) throw new Error('Log in to continue.');
        name = String(name || '').trim();
        if (name.length < 2) throw new Error('Enter your full name.');
        var users = ls('mg_users', []).map(function (item) {
          return item.id === u.id ? Object.assign({}, item, { name: name }) : item;
        });
        sv('mg_users', users);
        var posts = ls('mg_posts', seed).map(function (post) {
          return post.authorId === u.id ? Object.assign({}, post, { author: name }) : post;
        });
        sv('mg_posts', posts);
        return demo.me();
      });
    },
    remove: function (id) { sv('mg_posts', ls('mg_posts', seed).filter(function (p) { return p.id !== id; })); return Promise.resolve({ ok: true }); }
  };

  function impl() { return mode === 'remote' ? remote : demo; }
  return {
    init: function () {
      var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 1500);
      return fetch(BASE + '/api/health', ctl ? { signal: ctl.signal } : undefined)
        .then(function (r) { return r.json(); })
        .then(function (d) { clearTimeout(timer); mode = d && d.ok ? 'remote' : 'demo'; return mode; })
        .catch(function () { clearTimeout(timer); mode = 'demo'; return mode; });
    },
    register: function (b) { return impl().register(b); },
    login: function (e, p) { return impl().login(e, p); },
    me: function () { return impl().me(); },
    logout: function () { sessionExpired = false; return impl().logout(); },
    posts: function () { return impl().posts(); },
    post: function (id) { return impl().post(id); },
    create: function (b) { return impl().create(b); },
    update: function (id, b) { return impl().update(id, b); },
    mine: function () { return impl().mine(); },
    profile: function () { return impl().profile(); },
    updateProfile: function (name) { return impl().updateProfile(name); },
    remove: function (id) { return impl().remove(id); },
    consumeSessionExpired: function () { var expired = sessionExpired; sessionExpired = false; return expired; }
  };
})();
