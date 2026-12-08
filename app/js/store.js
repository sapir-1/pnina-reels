// מצב האפליקציה (localStorage) ומדיה (IndexedDB). הכל נשאר בדפדפן.
const KEY = 'gizra.v1';
const uid = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = n => { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'K' : String(Math.round(n)); };
const parseNum = s => { s = String(s || '').trim().toUpperCase().replace(/,/g, ''); const m = s.match(/^([\d.]+)\s*([KM]?)/); if (!m) return 0; return +m[1] * (m[2] === 'M' ? 1e6 : m[2] === 'K' ? 1e3 : 1); };
const fmtTime = s => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
const pad2 = n => String(n).padStart(2, '0');
const localISO = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());

const DEFAULT_STATE = () => ({
  v: 1,
  profile: { name: 'פנינה', handle: '', niche: 'אימוני כוח ופילאטיס לנשים', accent: '#BE2F68', onboarded: false },
  settings: { apiKey: '', model: 'claude-sonnet-5-5', webhook: '', res: 1080, studioKey: '' },
  creators: [], reels: [], scripts: [], projects: [], posts: [], rules: [], leads: [], requests: [],
  customKits: [], chat: [], activeProject: null,
  stats: { rendered: 0, dmSent: 0 }
});

const S = {
  state: DEFAULT_STATE(),
  mem: new Map(),
  db: null,
  load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { const d = DEFAULT_STATE(); this.state = Object.assign(d, JSON.parse(raw)); this.state.settings = Object.assign(d.settings, this.state.settings); } } catch (e) {}
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) {} },
  async openDB() {
    if (this.db !== null) return this.db;
    this.db = await new Promise(res => {
      try {
        const r = indexedDB.open('gizra-media', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('m');
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(false);
      } catch (e) { res(false); }
    });
    return this.db;
  },
  async putMedia(blob, meta = {}) {
    const id = uid('m');
    const rec = { id, blob, type: blob.type, name: meta.name || 'media', kind: meta.kind || '' };
    this.mem.set(id, rec);
    const db = await this.openDB();
    if (db) await new Promise(res => { try { const tx = db.transaction('m', 'readwrite'); tx.objectStore('m').put(rec, id); tx.oncomplete = res; tx.onerror = res; } catch (e) { res(); } });
    return id;
  },
  async getMedia(id) {
    if (!id) return null;
    if (this.mem.has(id)) return this.mem.get(id);
    const db = await this.openDB();
    if (!db) return null;
    const rec = await new Promise(res => { try { const r = db.transaction('m').objectStore('m').get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); } catch (e) { res(null); } });
    if (rec) this.mem.set(id, rec);
    return rec;
  },
  async delMedia(id) {
    this.mem.delete(id);
    const db = await this.openDB();
    if (db) try { db.transaction('m', 'readwrite').objectStore('m').delete(id); } catch (e) {}
  },
  urls: new Map(),
  async mediaURL(id) {
    if (this.urls.has(id)) return this.urls.get(id);
    const r = await this.getMedia(id); if (!r) return null;
    const u = URL.createObjectURL(r.blob); this.urls.set(id, u); return u;
  }
};

// ---------- דומיין ----------
function medianViews(creatorId) {
  const v = S.state.reels.filter(r => r.creatorId === creatorId).map(r => r.views).sort((a, b) => a - b);
  if (!v.length) return 0; const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
function outlier(reel) {
  const c = S.state.creators.find(x => x.id === reel.creatorId);
  const all = S.state.reels.filter(r => r.creatorId === reel.creatorId).map(r => r.views).sort((a, b) => a - b);
  let base = 0;
  if (all.length >= 3) { const m = Math.floor(all.length / 2); base = all.length % 2 ? all[m] : (all[m - 1] + all[m]) / 2; }
  else if (c && c.followers) base = c.followers * 0.35;
  return base ? reel.views / base : 1;
}
function addCreator({ handle, name, platform = 'instagram', followers = 0, niche = '' }) {
  handle = String(handle || '').replace(/^@/, '').trim();
  if (!handle) throw new Error('חסר שם משתמש');
  let c = S.state.creators.find(x => x.handle.toLowerCase() === handle.toLowerCase());
  if (c) { Object.assign(c, { name: name || c.name, followers: parseNum(followers) || c.followers, niche: niche || c.niche, platform }); }
  else { c = { id: uid('c'), handle, name: name || handle, platform, followers: parseNum(followers), niche, added: Date.now() }; S.state.creators.push(c); }
  S.save(); return c;
}
function addReel({ creator, url = '', views = 0, hook = '', topic = '', saved = false }) {
  let c = S.state.creators.find(x => x.id === creator || x.handle.toLowerCase() === String(creator || '').replace(/^@/, '').toLowerCase());
  if (!c) c = addCreator({ handle: creator || 'unknown' });
  const r = { id: uid('r'), creatorId: c.id, url, views: parseNum(views), hook, topic, saved, added: Date.now() };
  S.state.reels.push(r); S.save(); return r;
}
function saveScript({ title, hook, body, cta, reelId = null, keyword = '' }) {
  const s = { id: uid('s'), title: title || hook.slice(0, 40), hook, body, cta, reelId, keyword, created: Date.now() };
  S.state.scripts.unshift(s); S.save(); return s;
}
function scriptText(s) { return [s.hook, s.body, s.cta].filter(Boolean).join('\n'); }

function newProject({ title = 'סרטון חדש', kitId = 'p01', scriptId = null } = {}) {
  const sc = S.state.scripts.find(x => x.id === scriptId);
  const p = {
    id: uid('p'), title: sc ? sc.title : title, kitId, scriptId,
    text: sc ? scriptText(sc) : '', captions: [], names: [], cards: [], badges: [], keywords: [],
    media: { main: null, voice: null, broll: [], images: [], green: null },
    durationHint: 20, status: 'draft', outputId: null, created: Date.now(), updated: Date.now()
  };
  S.state.projects.unshift(p); S.state.activeProject = p.id; S.save(); return p;
}
function proj(id) { return S.state.projects.find(p => p.id === (id || S.state.activeProject)); }

function schedulePost({ projectId = null, when, platforms = ['instagram', 'tiktok'], caption = '', keyword = '', dm = '', link = '', videoUrl = '', title = '', requestId = null }) {
  let ruleId = null;
  if (keyword) ruleId = upsertRule({ keyword, reply: dm || 'היי! הנה מה שביקשת 👇', link }).id;
  const pr = proj(projectId);
  const post = { id: uid('t'), projectId, title: title || (pr && pr.title) || 'פוסט', videoUrl: driveDirect(videoUrl), sourceUrl: videoUrl, requestId, when: new Date(when).toISOString(), platforms, caption, keyword, ruleId, status: 'scheduled', created: Date.now() };
  S.state.posts.push(post);
  const p = proj(projectId); if (p) p.status = 'scheduled';
  S.save(); Cloud.put('posts', post); return post;
}
function upsertRule({ keyword, reply, link = '', active = true }) {
  keyword = String(keyword || '').trim();
  let r = S.state.rules.find(x => x.keyword === keyword);
  if (r) Object.assign(r, { reply: reply || r.reply, link: link || r.link, active });
  else { r = { id: uid('d'), keyword, reply, link, active, hits: 0, created: Date.now() }; S.state.rules.push(r); }
  S.save(); Cloud.put('rules', r); return r;
}
const norm = s => String(s || '').toLowerCase().replace(/[֑-ׇ]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
function matchComment(text) {
  const t = ' ' + norm(text) + ' ';
  return S.state.rules.find(r => r.active && t.includes(' ' + norm(r.keyword) + ' '));
}
function handleComment({ handle, text, postId = null }) {
  const r = matchComment(text);
  const lead = { id: uid('l'), handle: String(handle || '').replace(/^@/, ''), text, postId, ruleId: r ? r.id : null, dm: r ? (r.reply + (r.link ? '\n' + r.link : '')) : null, at: Date.now(), status: r ? 'sent' : 'no-match' };
  S.state.leads.unshift(lead);
  if (r) { r.hits++; S.state.stats.dmSent++; Cloud.put('rules', r); }
  S.save(); Cloud.put('leads', lead); return lead;
}

// ---------- ענן: השרת של הסטודיו בצומת ----------
// שומר בקשות עריכה, פוסטים, מילות מפתח ולידים, כדי שהפרסום האוטומטי יראה אותם גם כשהאפליקציה סגורה.
const CLOUD = { base: 'https://pnina-tsomet.duckdns.org/webhook/', cols: ['requests', 'posts', 'rules', 'leads', 'scripts'] };
const Cloud = {
  status: 'off', last: null, error: '',
  on() { return !!S.state.settings.studioKey; },
  async call(path, body, key) {
    const r = await fetch(CLOUD.base + path, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ key: key || S.state.settings.studioKey }, body)) });
    if (!r.ok) throw new Error(r.status === 404 ? 'השרת עוד לא הופעל' : 'השרת החזיר ' + r.status);
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error(j.error || 'תשובה לא צפויה מהשרת');
    return j;
  },
  async connect(key) { const j = await this.call('gizra', {}, key); S.state.settings.studioKey = key; this.apply(j.state); return j; },
  async pull() {
    if (!this.on()) { this.status = 'off'; return false; }
    try { const j = await this.call('gizra', {}); this.apply(j.state); return true; }
    catch (e) { this.status = 'err'; this.error = e.message; return false; }
  },
  apply(st) {
    st = st || {};
    for (const c of CLOUD.cols) {
      const remote = st[c] || []; const ids = new Set(remote.map(x => x.id));
      const localOnly = (S.state[c] || []).filter(x => !ids.has(x.id) && !x._synced);
      S.state[c] = remote.map(x => Object.assign(x, { _synced: true })).concat(localOnly);
      localOnly.forEach(x => this.put(c, x));
    }
    if (st.profile) Object.assign(S.state.profile, st.profile);
    this.status = 'ok'; this.last = Date.now(); this.error = ''; S.save();
  },
  put(col, item) {
    if (!this.on() || !item) return Promise.resolve(false);
    const clean = JSON.parse(JSON.stringify(item)); delete clean._synced;
    return this.call('gizra-put', { col, data: [clean] }).then(() => { item._synced = true; this.status = 'ok'; S.save(); return true; }).catch(e => { this.status = 'err'; this.error = e.message; return false; });
  },
  del(col, id) { if (!this.on()) return Promise.resolve(false); return this.call('gizra-put', { col, action: 'del', id }).catch(() => false); }
};
// קישור שיתוף של דרייב -> קישור הורדה ישיר שאינסטגרם וטיקטוק יכולים למשוך
function driveId(u) { const m = String(u || '').match(/(?:\/d\/|[?&]id=|\/folders\/)([\w-]{20,})/); return m ? m[1] : ''; }
function driveDirect(u) { const id = driveId(u); return id && !/\/folders\//.test(u) ? 'https://drive.google.com/uc?export=download&id=' + id : String(u || '').trim(); }
function driveView(u) { const id = driveId(u); return id && !/\/folders\//.test(u) ? 'https://drive.google.com/file/d/' + id + '/view' : String(u || '').trim(); }

// התהליך הקבוע: צילומים לתיקיית 'לעריכה', הסרטון הערוך חוזר לתיקיית 'מוכנים'
const DRIVE_FOLDERS = { todo: 'https://drive.google.com/drive/folders/10JQq5MhjwmrnXI5hQ2K2jl71uEANO17p', ready: 'https://drive.google.com/drive/folders/1Rslph1lBHk8AeWpnhRA6LIfc8QwX_K9-' };
const REQ_STEPS = [['new', 'נשלחה'], ['editing', 'בעריכה'], ['ready', 'מוכן לאישור'], ['scheduled', 'מתוזמן'], ['posted', 'פורסם']];
function saveRequest(d) {
  let r = d.id && S.state.requests.find(x => x.id === d.id);
  if (r) Object.assign(r, d, { updated: Date.now() });
  else { r = Object.assign({ id: uid('q'), code: String(1000 + Math.floor(Math.random() * 9000)), status: 'new', created: Date.now(), updated: Date.now(), history: [] }, d); S.state.requests.unshift(r); }
  S.save(); Cloud.put('requests', r); return r;
}
function setRequestStatus(r, status, note = '') { r.status = status; (r.history = r.history || []).push({ at: Date.now(), status, note }); r.updated = Date.now(); S.save(); Cloud.put('requests', r); }

// כתוביות מטקסט: חלוקה לשורות ותזמון לפי אורך מילים
function splitWords(text) { return String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); }
function autoCaptions(text, duration, chunk = 4) {
  const sentences = String(text || '').split(/(?<=[.!?…:\n])\s*|\n+/).map(s => s.trim()).filter(Boolean);
  const lines = [];
  for (const s of sentences) {
    const w = splitWords(s);
    for (let i = 0; i < w.length; i += chunk) lines.push(w.slice(i, i + chunk).join(' '));
  }
  if (!lines.length) return [];
  const weight = l => splitWords(l).reduce((a, w) => a + w.length + 2, 0) + 3;
  const total = lines.reduce((a, l) => a + weight(l), 0);
  const lead = Math.min(0.3, duration * 0.02);
  let t = lead; const span = duration - lead - 0.2;
  return lines.map(l => { const d = span * weight(l) / total; const c = { t0: +t.toFixed(2), t1: +(t + d).toFixed(2), text: l }; t += d; return c; });
}
