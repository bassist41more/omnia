// Server-rendered HTML views. Design: the drafting table — blueprint
// graph-paper background, deep blueprint blues, signal-orange accents,
// chunky display headlines, stencil/mono labels, the build form as a sheet
// of paper pinned to the board, and a tilted rubber-stamp brain indicator.

const IDEAS = require('./ideas');

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function when(ts) {
  if (!ts) return '';
  const d = new Date(String(ts).replace(' ', 'T') + 'Z');
  if (isNaN(d)) return esc(ts);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

const RULER_MARK = `<svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17 17 3l4 4L7 21H3v-4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m13 7 4 4M10 10l2 2M7 13l2 2" stroke="currentColor" stroke-width="1.8"/></svg>`;

function layout({ title, user, isAdmin, flash, body }) {
  const flashHtml = flash ? `<div class="flash ${flash.type === 'error' ? 'flash-error' : ''}">${esc(flash.msg)}</div>` : '';
  const accountLinks = user
    ? `<a href="/build">Build</a><a href="/projects">My apps</a><a href="/settings">Settings</a><form method="post" action="/logout" class="inline"><button class="link-btn" type="submit">Log out (${esc(user.name)})</button></form>`
    : `<a href="/login">Log in</a><a href="/register" class="btn btn-small btn-orange">Get started</a>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Omnia</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Space+Mono:wght@400;700&family=Archivo:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
<header class="masthead">
  <div class="masthead-inner">
    <a class="brand" href="/">${RULER_MARK}<span>OM<em>NIA</em></span></a>
    <nav class="main-nav">
      <a href="/">The workshop</a>
      ${accountLinks}
      ${isAdmin ? '<a href="/admin">Admin</a>' : ''}
    </nav>
  </div>
  <div class="orange-rule"></div>
</header>
<main class="wrap">
${flashHtml}
${body}
</main>
<footer class="footer">
  <p>Omnia — Describe it. Omnia builds it. Every build runs on your own Google Gemini key, so your ideas stay yours.</p>
  <p class="policy-note"><a href="/admin/login">Owner admin</a></p>
</footer>
<script src="/js/main.js"></script>
</body>
</html>`;
}

function stamp(user) {
  if (user && user.gemini_api_key) {
    return `<div class="stamp stamp-on" title="Builds run on your own Gemini key">Brain: your Gemini ✓</div>`;
  }
  return `<div class="stamp stamp-off" title="Add your free Gemini key in Settings">Brain: no key yet</div>`;
}

function ideaWall() {
  const cards = IDEAS.map(
    (idea) => `<button type="button" class="idea-card" data-prompt="${esc(idea.prompt)}">
      <span class="idea-tag">${esc(idea.tag)}</span>
      <span class="idea-title">${esc(idea.title)}</span>
      <span class="idea-pitch">${esc(idea.pitch)}</span>
      <span class="idea-cta">Load this brief →</span>
    </button>`
  ).join('\n');
  return `<section class="idea-wall">
  <h2 class="section-title">The Idea Wall</h2>
  <p class="section-sub">Ten small businesses still missing their first tool. Tap one and the full brief lands in the prompt box, ready to build.</p>
  <div class="idea-grid">${cards}</div>
</section>`;
}

// ================= Landing / sales page =================
function landingPage({ buyLink, user, ...rest }) {
  const buyBlock = buyLink
    ? `<div class="price-card">
        <p class="price-tag">Deploying — lifetime access</p>
        <p class="price"><span class="price-amount">$29</span> once. Yours forever.</p>
        <p class="price-notes">Building is free — describe and build right here, no card, no catch. When an app is ready to go out into the world, deploying it (taking the finished file live) is the one paid step: $29 once, no subscription, no monthly bill. After checkout, Stripe shows you the access code that turns deploying on for good.</p>
        <a class="btn btn-orange btn-big" href="${esc(buyLink)}" rel="noopener">Buy lifetime deploying — $29</a>
        <p class="price-fine">You'll also need a free Google Gemini API key (two minutes to get, Google doesn't charge for the starter tier). The app walks you through it.</p>
      </div>`
    : `<div class="price-card">
        <p class="price-tag">Deploying — lifetime access</p>
        <p class="price"><span class="price-amount">$29</span> once. Yours forever.</p>
        <p class="price-notes">Building is free — describe and build right here. Deploying a finished app is the one paid step: $29 once, no subscription. Sales open shortly — register free below and start building in the meantime.</p>
        <a class="btn btn-orange btn-big" href="/register">Register free</a>
      </div>`;
  const body = `
<section class="hero">
  <p class="kicker">Spec sheet № 001 · Describe it. Omnia builds it.</p>
  <h1>Sketch it in words.<br>Watch it get built.</h1>
  <p class="hero-sub">Describe the little app your business, crew, or family keeps wishing existed. Omnia writes the code, shows it running live, and lets you keep shaping it by chatting — <strong>no code, no monthly fees, no waiting on a developer.</strong> Describing and building are free, right here on this page. Deploying the finished app is the one paid step.</p>
  <section class="sheet build-sheet hero-build">
    <span class="reg reg-tl"></span><span class="reg reg-tr"></span><span class="reg reg-bl"></span><span class="reg reg-br"></span>
    <p class="sheet-label">Job ticket — describe the app or business you want built</p>
    <form method="post" action="/start" class="stack">
      <textarea name="prompt" id="prompt-box" rows="4" placeholder="Example: a quote calculator for my painting business — rooms, wall condition, paint quality, instant ballpark price…"></textarea>
      <div class="build-actions">
        <button class="btn btn-orange btn-big" type="submit">Build it — free</button>
        <span class="build-status mono">Free to build · $29 once to deploy</span>
      </div>
    </form>
  </section>
</section>

<section class="how">
  <h2 class="section-title">How it works</h2>
  <div class="how-grid">
    <div class="how-step"><span class="how-num">01</span><h3>Say it plain</h3><p>Type what you want in everyday words — "a quote calculator for my painting jobs" is plenty.</p></div>
    <div class="how-step"><span class="how-num">02</span><h3>Watch it build</h3><p>Your own Gemini key does the drafting. Seconds later the finished app is running in front of you.</p></div>
    <div class="how-step"><span class="how-num">03</span><h3>Keep talking, then deploy</h3><p>"Make the buttons bigger." "Add a total at the bottom." Every message rebuilds it, and every app is saved under your name. When it's ready, deploy it — $29 once, yours forever.</p></div>
  </div>
</section>

${buyBlock}

${ideaWall()}
`;
  return layout({ title: 'Describe it. Omnia builds it.', body, user, ...rest });
}

// ================= Auth =================
function authPage({ mode, error, ...rest }) {
  const isReg = mode === 'register';
  const body = `
<section class="sheet auth-sheet">
  <span class="reg reg-tl"></span><span class="reg reg-tr"></span><span class="reg reg-bl"></span><span class="reg reg-br"></span>
  <h1>${isReg ? 'Register' : 'Log in'}</h1>
  <p class="sheet-sub">${isReg ? 'Free to register, free to build. Deploying your finished apps is $29 once.' : 'Welcome back to the workshop.'}</p>
  ${error ? `<div class="flash flash-error">${esc(error)}</div>` : ''}
  <form method="post" action="/${isReg ? 'register' : 'login'}" class="stack">
    ${isReg ? '<label>Your name<input type="text" name="name" required autocomplete="name"></label>' : ''}
    <label>Email<input type="email" name="email" required autocomplete="email"></label>
    <label>Password<input type="password" name="password" required ${isReg ? 'minlength="8"' : ''} autocomplete="${isReg ? 'new-password' : 'current-password'}"></label>
    <button class="btn btn-orange" type="submit">${isReg ? 'Create my account' : 'Log in'}</button>
  </form>
  <p class="sheet-foot">${isReg ? 'Already registered? <a href="/login">Log in</a>' : 'New here? <a href="/register">Register free</a>'}</p>
</section>`;
  return layout({ title: isReg ? 'Register' : 'Log in', body, ...rest });
}

// ================= Build bench =================
function buildPage({ user, error, promptValue, ...rest }) {
  const noKey = !user.gemini_api_key;
  let gate = '';
  if (noKey) {
    gate = `<div class="gate">
      <h3>One stop before your first build: your Gemini key</h3>
      <p>Builds run on <strong>your own</strong> free Google Gemini API key, so the brainwork is billed to nobody — Google's starter tier is free. It takes about two minutes, and the Settings page walks you through it and checks the key before saving.</p>
      <a class="btn btn-orange" href="/settings">Go to Settings →</a>
    </div>`;
  }
  const body = `
<section class="bench-head">
  <div>
    <p class="kicker">The build bench</p>
    <h1>Sketch it in words.<br>Watch it get built.</h1>
  </div>
  ${stamp(user)}
</section>
${error ? `<div class="flash flash-error">${esc(error)}</div>` : ''}
<section class="sheet build-sheet">
  <span class="reg reg-tl"></span><span class="reg reg-tr"></span><span class="reg reg-bl"></span><span class="reg reg-br"></span>
  <p class="sheet-label">Job ticket — describe the app</p>
  <form method="post" action="/build" class="stack" id="build-form">
    <textarea name="prompt" id="prompt-box" rows="5" placeholder="Example: a quote calculator for my painting business — rooms, wall condition, paint quality, instant ballpark price…" ${noKey ? 'disabled' : ''}>${esc(promptValue || '')}</textarea>
    <div class="build-actions">
      <button class="btn btn-orange btn-big" type="submit" id="build-btn" ${noKey ? 'disabled' : ''}>Build it</button>
      <span class="build-status mono" id="build-status" hidden>Measuring twice, cutting once…</span>
    </div>
  </form>
  ${gate}
</section>
${ideaWall()}
`;
  return layout({ title: 'Build', body, user, ...rest });
}

// ================= Projects =================
function projectsPage({ user, projects, ...rest }) {
  const cards = projects.length
    ? projects
        .map(
          (p) => `<article class="proj-card">
      <h3><a href="/projects/${p.id}">${esc(p.title)}</a></h3>
      <p class="proj-prompt">${esc(p.prompt)}</p>
      <p class="mono proj-when">Updated ${when(p.updated_at)}</p>
      <div class="proj-actions">
        <a class="btn btn-small" href="/projects/${p.id}">Open</a>
        ${user.unlocked
          ? `<a class="btn btn-small btn-ghost" href="/projects/${p.id}/download">Deploy — download .html</a>`
          : `<a class="btn btn-small btn-ghost" href="/unlock">Deploy — $29 lifetime unlock</a>`}
      </div>
    </article>`
        )
        .join('\n')
    : '<p class="empty-note">Nothing on the rack yet. <a href="/build">Describe your first app</a> and it will hang here.</p>';
  const body = `
<section class="bench-head">
  <div>
    <p class="kicker">The rack</p>
    <h1>My apps</h1>
  </div>
  ${stamp(user)}
</section>
<div class="proj-grid">${cards}</div>`;
  return layout({ title: 'My apps', body, user, ...rest });
}

function projectPage({ user, project, messages, error, ...rest }) {
  const thread = messages
    .map(
      (m) => `<div class="msg msg-${m.role}">
      <p class="msg-role mono">${m.role === 'user' ? 'You' : 'Omnia'}</p>
      <p>${esc(m.text)}</p>
    </div>`
    )
    .join('\n');
  const body = `
<section class="bench-head">
  <div>
    <p class="kicker">On the bench</p>
    <h1>${esc(project.title)}</h1>
    <p class="mono proj-when">First sketched ${when(project.created_at)} · last change ${when(project.updated_at)}</p>
  </div>
  ${stamp(user)}
</section>
${error ? `<div class="flash flash-error">${esc(error)}</div>` : ''}
<div class="project-layout">
  <section class="preview-pane">
    <p class="sheet-label">Live preview</p>
    <iframe class="preview" title="Preview of ${esc(project.title)}" src="/projects/${project.id}/preview" sandbox="allow-scripts allow-modals allow-popups allow-forms"></iframe>
    <div class="proj-actions">
      ${user.unlocked
        ? `<a class="btn btn-small" href="/projects/${project.id}/download">Deploy — download .html</a>`
        : `<a class="btn btn-small" href="/unlock">Deploy this app — $29 lifetime unlock</a>`}
      <form method="post" action="/projects/${project.id}/rename" class="inline-form">
        <input type="text" name="title" value="${esc(project.title)}" maxlength="80" aria-label="App name">
        <button class="btn btn-small btn-ghost" type="submit">Rename</button>
      </form>
      <form method="post" action="/projects/${project.id}/delete" class="inline-form" onsubmit="return confirm('Delete this app for good?');">
        <button class="btn btn-small btn-danger" type="submit">Delete</button>
      </form>
    </div>
  </section>
  <section class="sheet chat-sheet">
    <span class="reg reg-tl"></span><span class="reg reg-tr"></span><span class="reg reg-bl"></span><span class="reg reg-br"></span>
    <p class="sheet-label">Change order — keep talking</p>
    <div class="thread">${thread || '<p class="empty-note">No changes yet.</p>'}</div>
    <form method="post" action="/projects/${project.id}/refine" class="stack" id="build-form">
      <textarea name="prompt" id="prompt-box" rows="3" placeholder="Make the buttons bigger… add a total at the bottom…" required></textarea>
      <div class="build-actions">
        <button class="btn btn-orange" type="submit" id="build-btn">Rebuild it</button>
        <span class="build-status mono" id="build-status" hidden>Measuring twice, cutting once…</span>
      </div>
    </form>
  </section>
</div>`;
  return layout({ title: project.title, body, user, ...rest });
}

// ================= Settings =================
function settingsPage({ user, models, error, ...rest }) {
  const keyState = user.gemini_api_key
    ? `<p class="key-state">A key is saved (ends in <span class="mono">…${esc(user.gemini_api_key.slice(-4))}</span>). Paste a new one only if you want to replace it — it gets checked against Google before it saves.</p>`
    : '<p class="key-state">No key saved yet. Builds cannot run until one is.</p>';
  const options = models
    .map((m) => `<option value="${esc(m)}" ${m === user.gemini_model ? 'selected' : ''}>${esc(m)}</option>`)
    .join('');
  const body = `
<section class="bench-head">
  <div>
    <p class="kicker">Workshop setup</p>
    <h1>Settings</h1>
  </div>
  ${stamp(user)}
</section>
${error ? `<div class="flash flash-error">${esc(error)}</div>` : ''}
<section class="sheet">
  <span class="reg reg-tl"></span><span class="reg reg-tr"></span><span class="reg reg-bl"></span><span class="reg reg-br"></span>
  <p class="sheet-label">Your Gemini brain</p>
  <p>Omnia runs on <strong>your own Google Gemini API key</strong>. Google gives the key away free, and the starter tier covers a lot of building. Your key is stored on your account here and used only for your builds.</p>
  <ol class="steps">
    <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio — API keys</a> and sign in with your Google account.</li>
    <li>Click <strong>Create API key</strong> and copy the key it gives you.</li>
    <li>Paste it below and save. We check it with Google first — a bad key never gets saved.</li>
  </ol>
  ${keyState}
  <form method="post" action="/settings" class="stack">
    <label>Gemini API key<input type="password" name="gemini_api_key" placeholder="${user.gemini_api_key ? 'Paste a new key to replace the saved one' : 'Paste your key here'}" autocomplete="off"></label>
    <label>Gemini model
      <select name="gemini_model">${options}</select>
    </label>
    <p class="fine">gemini-2.5-flash is the fast, free-tier-friendly default. gemini-2.5-pro thinks harder on complicated apps.</p>
    <button class="btn btn-orange" type="submit">Save settings</button>
  </form>
  ${user.gemini_api_key ? '<form method="post" action="/settings/clear-key" class="stack"><button class="btn btn-ghost" type="submit">Remove my saved key</button></form>' : ''}
</section>`;
  return layout({ title: 'Settings', body, user, ...rest });
}

// ================= Unlock =================
function unlockPage({ user, buyLink, error, ...rest }) {
  const body = `
<section class="sheet auth-sheet">
  <span class="reg reg-tl"></span><span class="reg reg-tr"></span><span class="reg reg-bl"></span><span class="reg reg-br"></span>
  <h1>Unlock deploying</h1>
  <p class="sheet-sub">Building is free — deploying is the paid step. Lifetime deploying access is a one-time $29. After checkout, Stripe's confirmation page shows your access code — paste it here and deploying turns on for good, for every app you build.</p>
  ${error ? `<div class="flash flash-error">${esc(error)}</div>` : ''}
  ${buyLink ? `<p><a class="btn btn-orange" href="${esc(buyLink)}" rel="noopener">Buy lifetime access — $29</a></p>` : ''}
  <form method="post" action="/unlock" class="stack">
    <label>Access code<input type="text" name="code" required autocomplete="off" placeholder="The code from your Stripe confirmation"></label>
    <button class="btn btn-orange" type="submit">Unlock my account</button>
  </form>
  <p class="sheet-foot">Already paid but the code won't take? Contact the owner — he can switch your account on by hand.</p>
</section>`;
  return layout({ title: 'Unlock deploying', body, user, ...rest });
}

// ================= Admin =================
function adminLoginPage({ error, ...rest }) {
  const body = `
<section class="sheet auth-sheet">
  <h1>Owner admin</h1>
  ${error ? `<div class="flash flash-error">${esc(error)}</div>` : ''}
  <form method="post" action="/admin/login" class="stack">
    <label>Admin password<input type="password" name="password" required></label>
    <button class="btn btn-orange" type="submit">Enter</button>
  </form>
</section>`;
  return layout({ title: 'Admin login', body, ...rest });
}

function adminPage({ users, projectCount, ...rest }) {
  const rows = users
    .map(
      (u) => `<tr>
      <td>${esc(u.name)}<br><span class="mono">${esc(u.email)}</span></td>
      <td>${u.unlocked ? '<span class="badge badge-on">Unlocked</span>' : '<span class="badge">Locked</span>'}</td>
      <td>${u.gemini_api_key ? 'Key saved' : 'No key'}</td>
      <td class="mono">${esc(u.project_count)}</td>
      <td class="mono">${when(u.created_at)}</td>
      <td><form method="post" action="/admin/users/${u.id}/toggle-unlock" class="inline">
        <button class="btn btn-small ${u.unlocked ? 'btn-ghost' : 'btn-orange'}" type="submit">${u.unlocked ? 'Lock' : 'Unlock'}</button>
      </form></td>
    </tr>`
    )
    .join('\n');
  const body = `
<h1>Owner admin</h1>
<p class="mono">${users.length} account(s) · ${projectCount} app(s) built</p>
<section class="sheet">
  <p class="sheet-label">Accounts</p>
  <div class="table-scroll"><table class="admin-table">
    <thead><tr><th>Account</th><th>Access</th><th>Gemini</th><th>Apps</th><th>Joined</th><th></th></tr></thead>
    <tbody>${rows || '<tr><td colspan="6">No accounts yet.</td></tr>'}</tbody>
  </table></div>
  <p class="fine">Unlock switches an account's Deploy button on by hand — use it when a buyer paid but their access code didn't take.</p>
</section>`;
  return layout({ title: 'Admin', body, ...rest });
}

module.exports = {
  esc,
  layout,
  landingPage,
  authPage,
  buildPage,
  projectsPage,
  projectPage,
  settingsPage,
  unlockPage,
  adminLoginPage,
  adminPage,
};
