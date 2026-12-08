// Omnia — public, deployable edition.
// Express + Node's built-in SQLite. Users describe a small web app in plain
// words; the server calls Google's Gemini API with the USER'S OWN key and
// saves the result as a project they can preview, refine by chatting, and
// download as a single .html file.
//
// Selling model: describing and building apps is FREE — the describe box
// sits right on the landing page. DEPLOYING a finished app (downloading
// the file to take it live) is the paid step: a one-time $29, collected
// through a Stripe Payment Link (env STRIPE_PAYMENT_LINK). Buyers get an
// access code on Stripe's confirmation page and paste it in to unlock
// deploying (env ACCESS_CODE). The owner can also unlock any account by
// hand in /admin. See README for the honest limits of the access-code
// approach.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// --- tiny .env loader (no dependency) ---
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');

const db = require('./lib/db');
const gemini = require('./lib/gemini');
const V = require('./lib/views');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123'; // demo default — set ADMIN_PASSWORD in production (see README)
const ACCESS_CODE = process.env.ACCESS_CODE || '';
const BUY_LINK = process.env.STRIPE_PAYMENT_LINK || '';
if (!process.env.ADMIN_PASSWORD) console.warn('WARNING: ADMIN_PASSWORD not set — using the demo default from the README. Set it before deploying.');
if (!process.env.SESSION_SECRET) console.warn('WARNING: SESSION_SECRET not set — using a built-in fallback. Set it before deploying.');
if (!ACCESS_CODE) console.warn('WARNING: ACCESS_CODE not set — access-code unlocking is disabled until it is set.');

const app = express();
app.set('trust proxy', 1);
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'omnia-dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 },
  })
);

// --- helpers ---
function currentUser(req) {
  if (!req.session.userId) return null;
  return db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId) || null;
}
function viewCtx(req) {
  return {
    user: currentUser(req),
    isAdmin: Boolean(req.session.isAdmin),
    flash: req.session.flash || null,
  };
}
function render(req, res, pageFn, data) {
  const ctx = viewCtx(req);
  req.session.flash = null;
  res.send(pageFn({ ...data, ...ctx }));
}
function flash(req, msg, type = 'ok') {
  req.session.flash = { msg, type };
}
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    flash(req, 'Please log in first.', 'error');
    return res.redirect('/login');
  }
  next();
}
function requireAdmin(req, res, next) {
  if (!req.session.isAdmin) return res.redirect('/admin/login');
  next();
}
// Gate for building: building is free — the account only needs its own
// Gemini key (builds run on the user's key, so the owner pays nothing).
function buildGate(req, res) {
  const user = currentUser(req);
  if (!user.gemini_api_key) {
    flash(req, 'Add your free Gemini API key in Settings first — builds run on your own key.', 'error');
    res.redirect('/settings');
    return null;
  }
  return user;
}
// Gate for deploying (downloading the finished app to take it live):
// that is the paid step, unlocked by the $29 lifetime access code.
function deployGate(req, res) {
  const user = currentUser(req);
  if (!user.unlocked) {
    flash(req, 'Your app is built and running in the preview. Deploying it — taking the finished file out to put it live — unlocks with the one-time $29 lifetime access.', 'error');
    res.redirect('/unlock');
    return null;
  }
  return user;
}
function getOwnedProject(req) {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!project || project.user_id !== req.session.userId) return null;
  return project;
}
function codeMatches(given) {
  if (!ACCESS_CODE || !given) return false;
  const a = Buffer.from(String(given).trim());
  const b = Buffer.from(ACCESS_CODE);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ================= Landing =================
app.get('/', (req, res) => {
  render(req, res, V.landingPage, { buyLink: BUY_LINK });
});

// ================= Accounts =================
app.get('/register', (req, res) => render(req, res, V.authPage, { mode: 'register' }));
app.post('/register', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const fail = (msg) => res.send(V.authPage({ mode: 'register', error: msg, ...viewCtx(req) }));
  if (!name || !email || password.length < 8) return fail('Please add your name, a valid email, and a password of at least 8 characters.');
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return fail('That email is already registered. Please log in instead.');
  const hash = await bcrypt.hash(password, 10);
  const info = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name, email, hash);
  req.session.userId = Number(info.lastInsertRowid);
  flash(req, 'Welcome to the workshop — building is free. Add your free Gemini key in Settings and describe away.');
  res.redirect('/build');
});

app.get('/login', (req, res) => render(req, res, V.authPage, { mode: 'login' }));
app.post('/login', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) return res.send(V.authPage({ mode: 'login', error: 'Email or password did not match.', ...viewCtx(req) }));
  req.session.userId = user.id;
  res.redirect('/build');
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

// ================= Unlock (the $29 gate — for deploying) =================
app.get('/unlock', requireLogin, (req, res) => {
  const user = currentUser(req);
  if (user.unlocked) {
    flash(req, 'Deploying is already unlocked on your account — happy shipping.');
    return res.redirect('/projects');
  }
  render(req, res, V.unlockPage, { buyLink: BUY_LINK });
});

app.post('/unlock', requireLogin, (req, res) => {
  const user = currentUser(req);
  if (user.unlocked) return res.redirect('/build');
  if (!ACCESS_CODE) {
    return res.send(V.unlockPage({ user, buyLink: BUY_LINK, error: 'Access codes are not switched on yet. If you already paid, contact the owner — he can unlock your account by hand.', ...viewCtx(req) }));
  }
  if (!codeMatches(req.body.code)) {
    return res.send(V.unlockPage({ user, buyLink: BUY_LINK, error: "That code didn't take. Check the code on your Stripe confirmation page and try again — or contact the owner if you already paid.", ...viewCtx(req) }));
  }
  db.prepare('UPDATE users SET unlocked = 1 WHERE id = ?').run(user.id);
  flash(req, 'Deploying is unlocked on your account — for good. Go ship something.');
  res.redirect('/projects');
});

// ================= Landing-page describe box =================
// The describe form sits on the first page. The prompt rides along in the
// session so it survives the free register/login hop and lands prefilled
// on the build bench.
app.post('/start', (req, res) => {
  const prompt = String(req.body.prompt || '').trim().slice(0, 4000);
  if (prompt) req.session.pendingPrompt = prompt;
  if (!req.session.userId) {
    flash(req, 'Good brief. Register free (or log in) and it lands on the build bench, ready to go.');
    return res.redirect('/register');
  }
  res.redirect('/build');
});

// ================= Build bench =================
app.get('/build', requireLogin, (req, res) => {
  const pending = req.session.pendingPrompt || '';
  req.session.pendingPrompt = null;
  render(req, res, V.buildPage, { promptValue: pending });
});

app.post('/build', requireLogin, async (req, res) => {
  const user = buildGate(req, res);
  if (!user) return;
  const prompt = String(req.body.prompt || '').trim().slice(0, 4000);
  if (!prompt) {
    return res.send(V.buildPage({ user, error: 'Describe the app first — a sentence or two is plenty.', promptValue: '', ...viewCtx(req) }));
  }
  try {
    const { title, html } = await gemini.generate(user.gemini_api_key, user.gemini_model, prompt, null);
    const info = db
      .prepare('INSERT INTO projects (user_id, title, prompt, html) VALUES (?, ?, ?, ?)')
      .run(user.id, title, prompt, html);
    const projectId = Number(info.lastInsertRowid);
    db.prepare('INSERT INTO messages (project_id, role, text) VALUES (?, ?, ?)').run(projectId, 'user', prompt);
    db.prepare('INSERT INTO messages (project_id, role, text) VALUES (?, ?, ?)').run(projectId, 'builder', `Built "${title}". It's running in the preview — tell me what to change.`);
    flash(req, `"${title}" is built and on the bench.`);
    res.redirect(`/projects/${projectId}`);
  } catch (e) {
    res.send(V.buildPage({ user, error: e.message, promptValue: prompt, ...viewCtx(req) }));
  }
});

// ================= Projects =================
app.get('/projects', requireLogin, (req, res) => {
  const user = currentUser(req);
  const projects = db.prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC').all(user.id);
  render(req, res, V.projectsPage, { projects });
});

app.get('/projects/:id', requireLogin, (req, res) => {
  const project = getOwnedProject(req);
  if (!project) return res.status(404).send('Project not found.');
  const messages = db.prepare('SELECT * FROM messages WHERE project_id = ? ORDER BY id ASC').all(project.id);
  render(req, res, V.projectPage, { project, messages });
});

app.post('/projects/:id/refine', requireLogin, async (req, res) => {
  const project = getOwnedProject(req);
  if (!project) return res.status(404).send('Project not found.');
  const user = buildGate(req, res);
  if (!user) return;
  const prompt = String(req.body.prompt || '').trim().slice(0, 4000);
  const messages = db.prepare('SELECT * FROM messages WHERE project_id = ? ORDER BY id ASC').all(project.id);
  const fail = (msg) =>
    res.send(V.projectPage({ user, project, messages, error: msg, ...viewCtx(req) }));
  if (!prompt) return fail('Tell me what to change first.');
  try {
    const { title, html } = await gemini.generate(user.gemini_api_key, user.gemini_model, prompt, project.html);
    db.prepare("UPDATE projects SET title = ?, html = ?, updated_at = datetime('now') WHERE id = ?").run(title, html, project.id);
    db.prepare('INSERT INTO messages (project_id, role, text) VALUES (?, ?, ?)').run(project.id, 'user', prompt);
    db.prepare('INSERT INTO messages (project_id, role, text) VALUES (?, ?, ?)').run(project.id, 'builder', 'Done — the change is in and the preview is updated.');
    flash(req, 'Rebuilt with your change.');
    res.redirect(`/projects/${project.id}`);
  } catch (e) {
    fail(e.message);
  }
});

app.post('/projects/:id/rename', requireLogin, (req, res) => {
  const project = getOwnedProject(req);
  if (!project) return res.status(404).send('Project not found.');
  const title = String(req.body.title || '').trim().slice(0, 80);
  if (title) db.prepare("UPDATE projects SET title = ?, updated_at = datetime('now') WHERE id = ?").run(title, project.id);
  res.redirect(`/projects/${project.id}`);
});

app.post('/projects/:id/delete', requireLogin, (req, res) => {
  const project = getOwnedProject(req);
  if (!project) return res.status(404).send('Project not found.');
  db.prepare('DELETE FROM messages WHERE project_id = ?').run(project.id);
  db.prepare('DELETE FROM projects WHERE id = ?').run(project.id);
  flash(req, 'App deleted.');
  res.redirect('/projects');
});

// Sandboxed preview: the generated app runs with no access to this site's
// origin (CSP sandbox without allow-same-origin, plus the iframe sandbox
// attribute on the project page).
app.get('/projects/:id/preview', requireLogin, (req, res) => {
  const project = getOwnedProject(req);
  if (!project) return res.status(404).send('Project not found.');
  res.set('Content-Type', 'text/html; charset=utf-8');
  res.set('Content-Security-Policy', 'sandbox allow-scripts allow-modals allow-popups allow-forms');
  res.send(project.html);
});

// Deploying = downloading the finished app file to take it live.
// Building and previewing are free; this is the paid step.
app.get('/projects/:id/download', requireLogin, (req, res) => {
  const project = getOwnedProject(req);
  if (!project) return res.status(404).send('Project not found.');
  if (!deployGate(req, res)) return;
  const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app';
  res.set('Content-Type', 'text/html; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${slug}.html"`);
  res.send(project.html);
});

// ================= Settings (the user's own Gemini key) =================
app.get('/settings', requireLogin, (req, res) => {
  render(req, res, V.settingsPage, { models: gemini.GEMINI_MODELS });
});

app.post('/settings', requireLogin, async (req, res) => {
  const user = currentUser(req);
  const model = gemini.GEMINI_MODELS.includes(req.body.gemini_model) ? req.body.gemini_model : gemini.DEFAULT_MODEL;
  const newKey = String(req.body.gemini_api_key || '').trim();
  const fail = (msg) =>
    res.send(V.settingsPage({ user: { ...user, gemini_model: model }, models: gemini.GEMINI_MODELS, error: msg, ...viewCtx(req) }));
  let keyToStore = user.gemini_api_key;
  if (newKey) {
    // Check the key against Google before saving it — a bad key never saves.
    let ok = false;
    try {
      ok = await gemini.validateKey(newKey);
    } catch (e) {
      return fail(e.message);
    }
    if (!ok) return fail("Google didn't accept that key. Copy it fresh from the API keys page and try again.");
    keyToStore = newKey;
  }
  db.prepare('UPDATE users SET gemini_api_key = ?, gemini_model = ? WHERE id = ?').run(keyToStore, model, user.id);
  flash(req, newKey ? 'Settings saved — your Gemini key checked out with Google.' : 'Settings saved.');
  res.redirect('/settings');
});

app.post('/settings/clear-key', requireLogin, (req, res) => {
  db.prepare('UPDATE users SET gemini_api_key = NULL WHERE id = ?').run(req.session.userId);
  flash(req, 'Your saved Gemini key was removed.');
  res.redirect('/settings');
});

// ================= Owner admin =================
app.get('/admin/login', (req, res) => {
  if (req.session.isAdmin) return res.redirect('/admin');
  render(req, res, V.adminLoginPage, {});
});
app.post('/admin/login', (req, res) => {
  if (String(req.body.password || '') === ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }
  res.send(V.adminLoginPage({ error: 'That password did not match.', ...viewCtx(req) }));
});

app.get('/admin', requireAdmin, (req, res) => {
  const users = db
    .prepare(
      `SELECT u.*, (SELECT COUNT(*) FROM projects p WHERE p.user_id = u.id) AS project_count
       FROM users u ORDER BY u.created_at DESC`
    )
    .all();
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM projects').get();
  render(req, res, V.adminPage, { users, projectCount: c });
});

app.post('/admin/users/:id/toggle-unlock', requireAdmin, (req, res) => {
  db.prepare('UPDATE users SET unlocked = 1 - unlocked WHERE id = ?').run(req.params.id);
  flash(req, 'Account access updated.');
  res.redirect('/admin');
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Something went wrong. Please try again.');
});

app.listen(PORT, () => {
  console.log(`Omnia is running at http://localhost:${PORT}`);
  console.log(BUY_LINK ? 'Sales: $29 lifetime link is set — the Buy button is live.' : 'Sales: STRIPE_PAYMENT_LINK not set — the Buy button is hidden (see README).');
  console.log(ACCESS_CODE ? 'Access codes: enabled.' : 'Access codes: NOT set — unlocking by code is disabled until ACCESS_CODE is set.');
});
