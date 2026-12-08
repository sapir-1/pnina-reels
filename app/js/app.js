// מעטפת: ניווט, בית, עזרים משותפים
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
  agent: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
  kits: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  studio: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="m10.5 9 4 3-4 3z"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  inspire: '<path d="M12 2v3M4.9 4.9l2.1 2.1M2 12h3M19 12h3M17 7l2.1-2.1"/><path d="M8 16a5 5 0 1 1 8 0c-.8.8-1 1.6-1 3H9c0-1.4-.2-2.2-1-3z"/><path d="M9.5 22h5"/>',
  scripts: '<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5M9 12h8M9 16h8M9 8h3"/>',
  schedule: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/><path d="M8 14h3v3H8z"/>',
  dm: '<path d="M22 3 2 10.5l8 2.5 2.5 8z"/><path d="m10 13 5-5"/>',
  prefs: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  play: '<path d="m7 4 13 8-13 8z" fill="currentColor"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12 5 5 9-10"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  down: '<path d="M12 3v13M6 10l6 6 6-6M4 21h16"/>', more: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h4"/>',
  requests: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="m10 12 5 3-5 3z"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', cloud: '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>', eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', arrow: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>', mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>'
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;

const NAV = [
  ['home', 'בית', 'work'], ['requests', 'בקשות עריכה', 'work'], ['schedule', 'לוח פרסום', 'work'], ['dm', 'תגובות ולידים', 'work'],
  ['agent', 'הסוכן', 'make'], ['kits', 'גזרות', 'make'], ['studio', 'סטודיו', 'make'], ['camera', 'צילום', 'make'], ['inspire', 'השראה', 'make'], ['scripts', 'תסריטים', 'make'],
  ['prefs', 'הגדרות', 'sys']
];
const NAV_GROUPS = { work: 'העבודה השוטפת', make: 'סטודיו יצירה', sys: '' };
const MOBILE_NAV = ['home', 'requests', 'schedule', 'dm'];
const LOGO = 'assets/pnina-logo.webp';

function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms); }
function modal(html, { wide = false, onClose } = {}) {
  const ov = $('#ov'); ov.innerHTML = `<div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><button class="icon-btn close" data-close aria-label="סגירה">${ic('x')}</button>${html}</div>`;
  ov.classList.add('on'); ov._onClose = onClose;
  setTimeout(() => { const f = ov.querySelector('input,textarea,select'); if (f) f.focus(); }, 30);
  return ov.querySelector('.sheet');
}
function closeModal() { const ov = $('#ov'); ov.classList.remove('on'); ov.innerHTML = ''; if (ov._onClose) { const f = ov._onClose; ov._onClose = null; f(); } }

async function saveFile(name, blob) {
  try {
    if (window.claude && window.claude.use) {
      const d = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 1500))]);
      if (d) { await d.save({ filename: name, data: blob }); return true; }
    }
  } catch (e) { if (e && e.code === 'declined') return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  return true;
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('הועתק'); } catch (e) { toast('לא הצלחתי להעתיק. סמנו והעתיקו ידנית'); } }

const App = {
  view: 'home',
  start() {
    S.load(); AI.init(); applyTheme();
    $('#app').innerHTML = `
      <aside class="side">
        <a class="brand" href="#home"><img src="${LOGO}" alt="" width="46" height="46"><span><b>הריילס של פנינה</b><small>חדר העריכה של הסטודיו</small></span></a>
        <nav class="nav">${Object.keys(NAV_GROUPS).map(g => (NAV_GROUPS[g] ? `<div class="nav-g">${NAV_GROUPS[g]}</div>` : '<div class="nav-g"></div>') + NAV.filter(n => n[2] === g).map(([id, l]) => `<a href="#${id}" data-nav="${id}">${ic(id)}<span>${l}</span><i class="cnt" data-cnt="${id}" hidden></i></a>`).join('')).join('')}</nav>
        <div class="ai-badge" id="aiBadge"></div>
      </aside>
      <main id="view" tabindex="-1"></main>
      <nav class="tabbar">${MOBILE_NAV.map(id => `<a href="#${id}" data-nav="${id}">${ic(id)}<span>${NAV.find(n => n[0] === id)[1].split(' ')[0]}</span><i class="cnt" data-cnt="${id}" hidden></i></a>`).join('')}<button data-act="more">${ic('more')}<span>עוד</span></button></nav>`;
    if (!this.bound) {
      this.bound = true;
      window.addEventListener('hashchange', () => this.route());
      document.addEventListener('click', e => {
        const c = e.target.closest('[data-close]'); if (c || e.target.id === 'ov') { closeModal(); return; }
        const m = e.target.closest('[data-act="more"]');
        if (m) modal(`<h2>עוד</h2><div class="more-grid">${NAV.filter(n => !MOBILE_NAV.includes(n[0])).map(([id, l]) => `<a href="#${id}" data-close>${ic(id)}<span>${l}</span></a>`).join('')}</div>`);
      });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#ov').classList.contains('on')) closeModal(); });
      setInterval(() => checkDuePosts(), 30000);
      setInterval(() => { if (Cloud.on() && !document.hidden) Cloud.pull().then(ok => { if (ok) this.refresh(); }); }, 60000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden && Cloud.on()) Cloud.pull().then(ok => { if (ok) this.refresh(); }); });
    }
    this.refreshAIBadge(); this.route();
    setTimeout(checkDuePosts, 1500);
    if (Cloud.on()) Cloud.pull().then(() => this.refresh());
    else if (!S.state.profile.onboarded) gate();
  },
  refresh() { this.refreshAIBadge(); this.counts(); if (!$('#ov').classList.contains('on') && ['home', 'requests', 'schedule', 'dm'].includes(this.view)) this.route(true); },
  counts() {
    const n = { requests: S.state.requests.filter(r => r.status === 'ready').length, schedule: S.state.posts.filter(p => p.status === 'failed' || p.status === 'due').length };
    $$('[data-cnt]').forEach(el => { const v = n[el.dataset.cnt]; el.hidden = !v; el.textContent = v || ''; });
  },
  route(quiet) {
    const h = (location.hash || '#home').slice(1);
    const id = NAV.some(n => n[0] === h) ? h : 'home';
    if (this.cleanup) { try { this.cleanup(); } catch (e) {} this.cleanup = null; }
    this.view = id;
    $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === id));
    const v = $('#view'); const same = quiet && v.dataset.v === id; v.dataset.v = id;
    v.className = 'v-' + id + (same ? '' : ' enter-view'); if (!same) { v.scrollTop = 0; window.scrollTo(0, 0); }
    (VIEWS[id] || VIEWS.home)(v); this.counts();
  },
  go(id) { if (location.hash === '#' + id) this.route(); else location.hash = id; },
  refreshAIBadge() {
    const b = $('#aiBadge'); if (!b) return; const m = AI.mode();
    const cl = Cloud.on() ? (Cloud.status === 'err' ? `<span><i class="dot err"></i>השרת לא עונה · <a href="#prefs">פרטים</a></span>` : `<span><i class="dot"></i>מסונכרן עם השרת</span>`) : `<span><i class="dot off"></i>מצב הדגמה · <a href="#prefs">לחיבור</a></span>`;
    b.innerHTML = cl + (m === 'off' ? `<span><i class="dot off"></i>הסוכן כבוי · <a href="#prefs">לחיבור</a></span>` : `<span><i class="dot"></i>${m === 'claude' ? 'הסוכן מחובר ל-Claude' : 'הסוכן מחובר במפתח'}</span>`);
  },
  afterAgentAction() { if (this.view === 'agent') renderPipeline(); }
};

function brandMark() { return `<img class="mark" src="${LOGO}" alt="" width="30" height="30">`; }

function pipelineState() {
  const p = proj(); const st = S.state;
  return [
    ['שיחה עם הסוכן', st.chat.length > 0, 'agent'],
    ['בחירת יוצרים', st.creators.length > 0, 'inspire'],
    ['ריילים מנצחים', st.reels.length > 0, 'inspire'],
    ['תסריט', st.scripts.length > 0, 'scripts'],
    ['צילום', !!(p && (p.media.main || p.media.voice || p.media.green || p.media.broll.length)), 'camera'],
    ['בחירת גזרה', !!(p && p.kitPicked), 'kits'],
    ['רינדור', !!(p && p.outputId), 'studio'],
    ['תזמון ו-DM', st.posts.some(x => !p || x.projectId === p.id), 'schedule']
  ];
}
function pipelineHTML(compact) {
  const steps = pipelineState(); const next = steps.findIndex(s => !s[1]);
  return `<ol class="pipe ${compact ? 'compact' : ''}">${steps.map(([l, done, to], i) => `<li class="${done ? 'done' : i === next ? 'next' : ''}"><a href="#${to}"><b>${done ? ic('check') : i + 1}</b><span>${l}</span></a></li>`).join('')}</ol>`;
}

// מסך כניסה: קוד הסטודיו מחבר לשרת. בלי קוד אפשר להסתכל במצב הדגמה.
function gate() {
  const g = document.createElement('div'); g.className = 'gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'כניסה לחדר העריכה');
  g.innerHTML = `<div class="gate-pic"><img src="assets/pnina-portrait.webp" alt="פנינה, מאמנת הכוח והפילאטיס של הסטודיו"><div class="gate-word" aria-hidden="true">ריילס</div></div>
    <form class="gate-form" id="gateF">
      <img class="logo" src="${LOGO}" alt="הלוגו של פנינה">
      <h1>חדר העריכה</h1>
      <p>מכאן יוצאים הריילס של הסטודיו: שולחים צילום מהדרייב, מקבלים סרטון ערוך, והוא עולה לבד לאינסטגרם ולטיקטוק בשעה שבחרת.</p>
      <label>קוד הסטודיו<input name="code" autocomplete="off" dir="ltr" inputmode="numeric" placeholder="••••••" required></label>
      <p class="err" id="gateErr" role="alert"></p>
      <button class="btn rasp big">להיכנס</button>
      <button type="button" class="link-btn" id="gateDemo">להסתכל בלי קוד (מצב הדגמה)</button>
    </form>`;
  document.body.appendChild(g);
  setTimeout(() => g.querySelector('input').focus(), 50);
  const done = () => { S.state.profile.onboarded = true; S.save(); g.remove(); App.refreshAIBadge(); App.route(); };
  g.querySelector('#gateDemo').onclick = done;
  g.querySelector('#gateF').onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('.btn'); const code = e.target.code.value.trim();
    btn.classList.add('pending'); $('#gateErr').textContent = '';
    try { await Cloud.connect(code); toast('ברוכה הבאה לחדר העריכה'); done(); }
    catch (err) { $('#gateErr').textContent = /שגוי/.test(err.message) ? 'הקוד לא נכון. בדקי אותו ונסי שוב' : 'השרת לא ענה: ' + err.message; }
    btn.classList.remove('pending');
  };
}

function checkDuePosts() {
  if (Cloud.on()) return; // עם שרת, הפרסום האוטומטי מטפל בפוסטים שהגיע זמנם
  const now = Date.now(); let changed = false;
  for (const post of S.state.posts) {
    if (post.status === 'scheduled' && new Date(post.when).getTime() <= now) {
      post.status = 'due'; changed = true;
      toast('הגיע הזמן לפרסם: ' + ((proj(post.projectId) || {}).title || 'פוסט'), 5000);
      const hook = S.state.settings.webhook;
      if (hook && /^https:\/\//.test(hook)) fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event: 'post_due', post, project: (proj(post.projectId) || {}).title, rule: S.state.rules.find(r => r.id === post.ruleId) || null }) }).then(() => { post.status = 'sent-to-automation'; S.save(); }).catch(() => {});
    }
  }
  if (changed) { S.save(); if (App.view === 'schedule' || App.view === 'home') App.route(); }
}

const VIEWS = {};
VIEWS.home = v => {
  const st = S.state; const p = st.profile;
  const hr = new Date().getHours(); const hi = hr < 5 ? 'לילה טוב' : hr < 12 ? 'בוקר טוב' : hr < 18 ? 'צהריים טובים' : 'ערב טוב';
  const open = st.requests.filter(r => !['posted', 'scheduled'].includes(r.status));
  const ready = st.requests.filter(r => r.status === 'ready');
  const weekEnd = Date.now() + 7 * 864e5;
  const upcoming = st.posts.filter(x => !['posted'].includes(x.status)).sort((a, b) => String(a.when).localeCompare(String(b.when)));
  const thisWeek = upcoming.filter(x => new Date(x.when).getTime() < weekEnd);
  const leads = st.leads.filter(l => l.status === 'sent').length;
  const head = ready.length ? `יש ${ready.length === 1 ? 'ריל אחד' : ready.length + ' ריילס'} <em>שמחכה לאישור שלך</em>` : open.length ? `הריל הבא שלך <em>כבר בעריכה</em>` : `מה הריל <em>של השבוע?</em>`;
  const sub = ready.length ? 'צפי, אשרי, והוא עולה לבד לאינסטגרם ולטיקטוק בשעה שבחרת.' : 'מעלים את הצילום לדרייב, שולחים בקשה עם הגזרה שאהבת, ומקבלים סרטון ערוך שמתוזמן לבד. מי שמגיבה במילת המפתח מקבלת הודעה.';
  v.innerHTML = `
    <header class="hero">
      <div class="hero-photo" aria-hidden="true"></div><div class="hero-word" aria-hidden="true">חזקה</div>
      <div class="hero-txt">
        <p class="eyebrow">${hi}${p.name ? ', ' + esc(p.name) : ''}</p>
        <h1>${head}</h1>
        <p class="lead">${sub}</p>
        <div class="row">${ready.length ? `<a class="btn rasp big" href="#requests">${ic('eye')}לצפות ולאשר</a>` : `<button class="btn rasp big" data-newreq>${ic('requests')}בקשת עריכה חדשה</button>`}<a class="btn light big" href="#schedule">${ic('schedule')}ללוח הפרסום</a></div>
        <div class="hero-note"><img src="assets/pnina-face.webp" alt=""><span>${thisWeek.length ? `${thisWeek.length} ${thisWeek.length === 1 ? 'פוסט מתוזמן' : 'פוסטים מתוזמנים'} השבוע. הבא: ${fmtWhen(thisWeek[0].when)}` : 'השבוע עוד ריק בלוח. ריל אחד בשבוע זה כבר קצב.'}</span></div>
      </div>
      <div class="hero-pic"><canvas id="heroCv" width="360" height="640" aria-label="תצוגה של גזרה מתנגנת"></canvas></div>
    </header>
    <section class="band tiles">
      <a class="tile feature" href="#requests"><b data-count="${ready.length}">${ready.length}</b><span>מוכנים לאישור</span></a>
      <a class="tile" href="#requests"><b data-count="${open.length}">${open.length}</b><span>בקשות פתוחות</span></a>
      <a class="tile" href="#schedule"><b data-count="${thisWeek.length}">${thisWeek.length}</b><span>מתוזמנים השבוע</span></a>
      <a class="tile" href="#dm"><b data-count="${leads}">${fmtNum(leads)}</b><span>לידים מתגובות</span></a>
    </section>
    <section class="band two">
      <div class="card"><div class="card-h"><h3>בקשות אחרונות</h3><a href="#requests">לכל הבקשות</a></div>
        ${st.requests.length ? `<ul class="list">${st.requests.slice(0, 4).map(r => `<li><a href="#requests"><b>${esc(r.title)}</b></a><span class="muted sm">${esc(kitById(r.kitId).name)}</span>${reqChip(r.status)}</li>`).join('')}</ul>` : `<p class="empty">עוד אין בקשות. מעלים צילום לדרייב, מעתיקים את הקישור, ושולחים בקשה בלחיצה.</p>`}</div>
      <div class="card"><div class="card-h"><h3>בלוח הקרוב</h3><a href="#schedule">ללוח</a></div>
        ${upcoming.length ? `<ul class="list">${upcoming.slice(0, 4).map(x => `<li><b>${esc(postTitle(x))}</b><span class="muted sm">${fmtWhen(x.when)}</span>${statusChip(x.status, x)}</li>`).join('')}</ul>` : `<p class="empty">עוד לא תוזמן כלום. כשסרטון מאושר, הוא נכנס ללוח לבד.</p>`}</div>
    </section>`;
  $$('[data-newreq]', v).forEach(b => b.onclick = () => requestEditor());
  countUp(v);
  const cv = $('#heroCv'); const kits = BUILTIN_KITS; let ki = 0;
  const e = new Engine(cv, { demo: true }); e.p = demoProject(kits[ki]); e.p.kitId = kits[ki].id;
  let t0 = performance.now(), raf;
  const loop = () => { let t = (performance.now() - t0) / 1000; if (t > 7) { t0 = performance.now(); t = 0; ki = (ki + 1) % 3; e.p = demoProject(kits[ki]); } e.draw(t); raf = requestAnimationFrame(loop); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) e.draw(1.6); else loop();
  App.cleanup = () => cancelAnimationFrame(raf);
};
function countUp(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('[data-count]', root).forEach(el => { const n = +el.dataset.count; if (!(n > 1) || n > 999) return; const t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
function fmtWhen(w) { const d = new Date(w); return isNaN(d) ? '' : d.toLocaleString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }); }
function postTitle(x) { return x.title || (proj(x.projectId) || {}).title || 'פוסט'; }
function statusChip(s, x) {
  const auto = x && x.videoUrl && Cloud.on();
  const m = { draft: ['טיוטה', ''], rendered: ['מוכן', 'ok'], scheduled: auto ? ['יעלה לבד', 'rasp'] : ['מתוזמן', 'info'], publishing: ['עולה עכשיו', 'info'], due: ['לפרסם עכשיו', 'warn'], failed: ['נכשל, צריך לבדוק', 'warn'], 'sent-to-automation': ['נשלח לאוטומציה', 'info'], posted: ['פורסם', 'ok'] }[s] || [s, ''];
  return `<span class="chip ${m[1]}">${m[0]}</span>`;
}
function reqChip(s) { const m = { new: ['נשלחה', 'info'], editing: ['בעריכה', 'info'], ready: ['מוכן לאישור', 'rasp'], fix: ['בתיקון', 'warn'], scheduled: ['מתוזמן', 'ok'], posted: ['פורסם', 'ok'] }[s] || [s, '']; return `<span class="chip ${m[1]}">${m[0]}</span>`; }

window.addEventListener('DOMContentLoaded', () => { if (!window.__started) { window.__started = true; App.start(); } });
function applyTheme() { const t = S.state.settings.theme; if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }
