// מנוע הרינדור: מצייר כל פריים לקנבס 9:16 לפי הגזרה, ומייצא וידאו עם MediaRecorder.
const isRTL = s => /[֐-ۿ]/.test(s);
const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const clamp01 = x => Math.min(1, Math.max(0, x));

function rrect(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function srcSize(el) { return [el.videoWidth || el.naturalWidth || el.width || 1, el.videoHeight || el.naturalHeight || el.height || 1]; }
function drawCover(c, el, x, y, w, h, zoom = 1) {
  const [sw, sh] = srcSize(el); if (sw < 2) return false;
  const s = Math.max(w / sw, h / sh) * zoom; const dw = sw * s, dh = sh * s;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); c.restore(); return true;
}
function fontOf(key, size) { return (FONTS[key] || FONTS.heavy).replace('{s}', Math.round(size)); }

let NOISE = null;
function noiseTile() {
  if (NOISE) return NOISE;
  NOISE = document.createElement('canvas'); NOISE.width = NOISE.height = 192;
  const c = NOISE.getContext('2d'); const d = c.createImageData(192, 192);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  c.putImageData(d, 0, 0); return NOISE;
}

// פריסת מילים מימין לשמאל (או משמאל לימין לטקסט לועזי), מחזירה מיקום לכל מילה
function layoutWords(c, words, cx, cy, maxW, lineH) {
  const sp = c.measureText(' ').width;
  const lines = []; let cur = [], curW = 0;
  for (let i = 0; i < words.length; i++) {
    const w = c.measureText(words[i]).width;
    if (cur.length && curW + sp + w > maxW) { lines.push({ items: cur, w: curW }); cur = []; curW = 0; }
    cur.push({ i, word: words[i], w }); curW += (cur.length > 1 ? sp : 0) + w;
  }
  if (cur.length) lines.push({ items: cur, w: curW });
  const rtl = isRTL(words.join(' '));
  const out = []; const top = cy - (lines.length - 1) * lineH / 2;
  lines.forEach((ln, li) => {
    let x = rtl ? cx + ln.w / 2 : cx - ln.w / 2;
    for (const it of ln.items) {
      const left = rtl ? x - it.w : x;
      out.push({ ...it, x: left, y: top + li * lineH, line: li, rtl });
      x = rtl ? x - it.w - sp : x + it.w + sp;
    }
  });
  return { items: out, lines: lines.length, maxLine: Math.max(0, ...lines.map(l => l.w)) };
}
function put(c, it, stroke) {
  c.direction = it.rtl ? 'rtl' : 'ltr'; c.textAlign = it.rtl ? 'right' : 'left';
  const x = it.rtl ? it.x + it.w : it.x;
  if (stroke) c.strokeText(it.word, x, it.y); else c.fillText(it.word, x, it.y);
}
function wordTimes(cap) {
  const w = splitWords(cap.text); const tot = w.reduce((a, x) => a + x.length + 1, 0) || 1;
  let t = cap.t0; const span = cap.t1 - cap.t0;
  return w.map(x => { const a = t; t += span * (x.length + 1) / tot; return [a, t]; });
}

const DEMO_TEXT = 'שלוש טעויות שעוצרות לך את ההתקדמות בסקוואט. כתבי "סקוואט" בתגובות ואשלח לך את התוכנית';
// תמונות אמיתיות מהסטודיו לתצוגות של הגזרות (במקום דמות-דמה)
const DEMO_SRC = ['assets/pnina-strength.webp', 'assets/pnina-pilates.webp', 'assets/studio-strength.webp', 'assets/studio-pilates.webp'];
const DEMO_IMG = DEMO_SRC.map(src => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; });
const DEMO_READY = Promise.all(DEMO_IMG.map(i => i.decode().catch(() => {})));
function demoPhoto(kit) { const n = BUILTIN_KITS.findIndex(k => k.id === kit.id); const i = DEMO_IMG[(n < 0 ? 0 : n) % 2 === 0 ? 0 : 1]; return i.complete && i.naturalWidth ? i : null; }
function demoProject(kit) {
  const D = 7;
  return { kitId: kit.id, text: DEMO_TEXT, captions: autoCaptions(DEMO_TEXT, D, kit.cap.chunk), media: {}, durationHint: D,
    names: [{ t0: 0, t1: D, name: 'פנינה', role: 'מאמנת כוח ופילאטיס' }],
    cards: [{ t0: 2.4, t1: 4.6, title: 'ברכיים פנימה מול החוצה', good: 'ברכיים מעל האצבעות', bad: 'ברכיים קורסות פנימה' }],
    badges: [{ t0: 1.2, t1: 3.6, text: 'שיעור ניסיון' }, { t0: 3.8, t1: 6.2, text: 'נשים בלבד' }], keywords: [] };
}

class Engine {
  constructor(canvas, opts = {}) {
    this.cv = canvas; this.W = canvas.width; this.H = canvas.height;
    this.c = canvas.getContext('2d');
    this.base = document.createElement('canvas'); this.base.width = this.W; this.base.height = this.H;
    this.b = this.base.getContext('2d');
    this.kc = document.createElement('canvas'); this.kc.width = 270; this.kc.height = 480;
    this.kx = this.kc.getContext('2d', { willReadFrequently: true });
    this.el = { broll: [], images: [] }; this.playing = false; this.t = 0; this.t0wall = 0; this.onTick = opts.onTick || null;
    this.demo = !!opts.demo; this.brollIdx = -1;
  }
  get kit() { const k = kitById(this.p.kitId); const o = this.p.over; return o ? { ...k, cap: { ...k.cap, ...o } } : k; }
  async load(p) {
    this.p = p; this.stop();
    const m = p.media || {}; const el = this.el = { broll: [], images: [] };
    const vid = async (id, muted) => {
      const u = await S.mediaURL(id); if (!u) return null;
      const r = await S.getMedia(id); const isAudio = r && r.type.startsWith('audio');
      const v = document.createElement(isAudio ? 'audio' : 'video');
      v.src = u; v.preload = 'auto'; v.playsInline = true; v.muted = !!muted; v.crossOrigin = 'anonymous';
      await new Promise(res => { v.onloadeddata = res; v.onerror = res; setTimeout(res, 5000); });
      v.addEventListener('seeked', () => { if (!this.playing) this.draw(this.t); });
      return v;
    };
    const img = async id => { const u = await S.mediaURL(id); if (!u) return null; const i = new Image(); i.src = u; await new Promise(r => { i.onload = r; i.onerror = r; }); return i; };
    if (m.main) el.main = await vid(m.main, false);
    if (m.voice) el.voice = await vid(m.voice, false);
    if (m.green) el.green = await vid(m.green, false);
    for (const id of m.broll || []) { const v = await vid(id, true); if (v && v.tagName === 'VIDEO') { v.loop = true; el.broll.push(v); } }
    for (const id of m.images || []) { const i = await img(id); if (i) el.images.push(i); }
    // שעון ראשי: קריינות > קליפ מדבר > מסך ירוק
    const L = this.kit.layout;
    el.master = el.voice || el.main || el.green || null;
    for (const v of [el.main, el.green]) if (v && v !== el.master) v.muted = true;
    if (el.main && el.voice && L === 'broll') el.main.muted = true;
    this.t = 0; this.draw(0);
  }
  get duration() {
    const m = this.el.master; if (m && isFinite(m.duration) && m.duration > 0) return m.duration;
    const caps = this.p.captions || []; return Math.max(this.p.durationHint || 10, caps.length ? caps[caps.length - 1].t1 + 0.4 : 0);
  }
  videos() { return [this.el.main, this.el.voice, this.el.green, ...this.el.broll].filter(Boolean); }
  ensureAudio() {
    const m = this.el.master; if (!m) return;
    if (!this.ac) this.ac = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ac.state === 'suspended') this.ac.resume();
    if (!m._src) { try { m._src = this.ac.createMediaElementSource(m); m._src.connect(this.ac.destination); } catch (e) {} }
  }
  async play() {
    if (this.playing) return; this.playing = true;
    if (this.t >= this.duration - 0.05) this.seek(0);
    this.ensureAudio();
    const m = this.el.master;
    if (m) { m.currentTime = this.t; try { await m.play(); } catch (e) {} }
    for (const v of this.videos()) if (v !== m) { try { v.play(); } catch (e) {} }
    this.t0wall = performance.now() - this.t * 1000;
    const loop = () => {
      if (!this.playing) return;
      this.t = m ? m.currentTime : (performance.now() - this.t0wall) / 1000;
      if (this.t >= this.duration || (m && m.ended)) { this.t = this.duration; this.draw(this.t); this.pause(); if (this.onEnd) this.onEnd(); return; }
      this.draw(this.t); if (this.onTick) this.onTick(this.t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  pause() { this.playing = false; cancelAnimationFrame(this.raf); for (const v of this.videos()) try { v.pause(); } catch (e) {} if (this.onTick) this.onTick(this.t); }
  stop() { this.pause(); }
  seek(t) {
    this.t = Math.max(0, Math.min(t, this.duration));
    const m = this.el.master; if (m) m.currentTime = this.t;
    for (const v of [this.el.main, this.el.green]) if (v && v !== m && v.duration) v.currentTime = this.t % v.duration;
    this.t0wall = performance.now() - this.t * 1000;
    const done = () => this.draw(this.t);
    if (m && !this.playing) { m.addEventListener('seeked', done, { once: true }); setTimeout(done, 120); } else done();
  }
  lineAt(t) { const caps = this.p.captions || []; for (let i = 0; i < caps.length; i++) if (t >= caps[i].t0 && t < caps[i].t1) return i; return -1; }
  lastLineStart(t) { const caps = this.p.captions || []; let k = -1; for (let i = 0; i < caps.length; i++) if (caps[i].t0 <= t) k = i; return k; }

  // ---------- ציור ----------
  draw(t) {
    const { W, H, b, c } = this; const kit = this.kit; const fx = kit.fx || {}; const s = W / 720;
    const li = this.lastLineStart(t); const caps = this.p.captions || [];
    b.save(); b.clearRect(0, 0, W, H); b.fillStyle = kit.pal[0]; b.fillRect(0, 0, W, H);
    this.drawLayout(b, t, kit, li);
    b.restore();
    // שכבת בסיס עם זום / היפוך
    c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    let sx = 1, sc = 1;
    if (li >= 0 && caps[li]) {
      const dt = t - caps[li].t0;
      if (fx.zoomPunch && li % 2 === 0) sc = 1 + 0.08 * Math.exp(-dt * 5);
      if (fx.flip && li % 2 === 0 && li > 0 && dt < 0.36) sx = Math.max(0.02, Math.abs(Math.cos(dt / 0.36 * Math.PI)));
    }
    c.translate(W / 2, H / 2); c.scale(sx * sc, sc); c.translate(-W / 2, -H / 2);
    c.drawImage(this.base, 0, 0);
    if (sx < 0.98) { c.fillStyle = `rgba(0,0,0,${(1 - sx) * 0.5})`; c.fillRect(0, 0, W, H); }
    c.restore();
    // שכבות עליונות
    if (fx.vignette) { const g = c.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    if (fx.letterbox) { c.fillStyle = fx.light ? kit.pal[0] : '#000'; c.fillRect(0, 0, W, H * .1); c.fillRect(0, H * .9, W, H * .1); }
    if (fx.shapes || kit.layout === 'explainer') this.drawShapes(c, t, kit, li);
    if (fx.keyword) this.drawKeyword(c, t, kit);
    if (fx.cards) this.drawCards(c, t, kit);
    if (fx.badges) this.drawBadges(c, t, kit);
    if (fx.nameTags) this.drawNames(c, t, kit);
    if (kit.layout !== 'explainer') this.drawCaption(c, t, kit);
    if (fx.hookTitle) this.drawHook(c, t, kit);
    if (fx.dateStamp) { c.save(); c.font = fontOf('hand', 60 * s); c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 10 * s; c.textAlign = 'right'; c.direction = 'rtl'; const d = new Date(); c.fillText('יום ' + 'אבגדהוש'[d.getDay()] + '׳ · ' + d.getDate() + '.' + (d.getMonth() + 1), W - 40 * s, 110 * s); c.restore(); }
    if (fx.grain) { c.save(); c.globalAlpha = .09; c.globalCompositeOperation = 'overlay'; const n = noiseTile(); c.fillStyle = c.createPattern(n, 'repeat'); c.translate(Math.random() * 192, Math.random() * 192); c.fillRect(-192, -192, W + 192, H + 192); c.restore(); }
    if (fx.progress) { const D = this.duration; c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, 0, W, 8 * s); c.fillStyle = kit.cap.accent; c.fillRect(W - W * (t / D), 0, W * (t / D), 8 * s); }
  }

  visual(list, t, li, dur) {
    if (!list.length) return null;
    const idx = li >= 0 ? li % list.length : Math.floor(t / (dur || 2.5)) % list.length;
    const v = list[idx];
    if (idx !== this.brollIdx && v.tagName === 'VIDEO') { this.brollIdx = idx; try { v.currentTime = 0; if (this.playing) v.play(); } catch (e) {} }
    return v;
  }
  drawFootage(b, el, x, y, w, h, t, kit, zoom = 1) {
    if (el && drawCover(b, el, x, y, w, h, zoom)) return;
    const ph = this.demo && demoPhoto(kit);
    if (ph && drawCover(b, ph, x, y, w, h, zoom * (1.04 + (t % 7) * 0.012))) return;
    drawDemoFootage(b, x, y, w, h, t, kit.pal);
  }
  drawLayout(b, t, kit, li) {
    const { W, H } = this; const el = this.el; const L = kit.layout; const fx = kit.fx || {};
    const s = W / 720;
    if (L === 'full' || L === 'framed') {
      let v = el.main || el.green || el.broll[0] || null;
      if (fx.brollCuts && el.broll.length && li >= 0 && li % 3 === 2) v = this.visual(el.broll, t, Math.floor(li / 3), 0);
      this.drawFootage(b, v, 0, 0, W, H, t, kit, L === 'framed' ? 1.04 + t * 0.003 : 1);
      if (fx.light) { b.fillStyle = 'rgba(255,248,235,.08)'; b.fillRect(0, 0, W, H); }
    } else if (L === 'broll' || L === 'vlog') {
      const list = el.broll.length ? el.broll : (el.main ? [el.main] : el.images);
      const v = this.visual(list, t, li, 2.5);
      const z = L === 'vlog' ? 1.06 + 0.04 * Math.sin(t * .5) : 1;
      this.drawFootage(b, v, 0, 0, W, H, t, kit, z);
    } else if (L === 'chroma') {
      const bg = el.images.length ? this.visual(el.images, t, -1, 6) : null;
      if (bg) drawCover(b, bg, 0, 0, W, H, 1.05 + 0.03 * Math.sin(t * .3));
      else { const g = b.createLinearGradient(0, 0, W, H); const h = (t * 12) % 360; g.addColorStop(0, `hsl(${170 + h * .1},55%,22%)`); g.addColorStop(1, `hsl(${200 + h * .1},60%,38%)`); b.fillStyle = g; b.fillRect(0, 0, W, H); this.bgShapes(b, t); }
      const src = el.green || el.main;
      if (src) {
        const k = this.kx, kw = this.kc.width, kh = this.kc.height;
        k.clearRect(0, 0, kw, kh); drawCover(k, src, 0, 0, kw, kh);
        try { const d = k.getImageData(0, 0, kw, kh); keyGreen(d.data); k.putImageData(d, 0, 0); } catch (e) {}
        b.drawImage(this.kc, 0, H * .12, W, H * .88 + 2);
      } else drawDemoPerson(b, W / 2, H * .62, W * .9, t, true);
    } else if (L === 'split') {
      const top = el.images.length ? el.images : el.broll;
      const v = top.length ? this.visual(top, t, li, 3) : null;
      if (v) drawCover(b, v, 0, 0, W, H / 2, 1.04 + 0.04 * ((t % 3) / 3));
      else { b.fillStyle = '#f2f2f2'; b.fillRect(0, 0, W, H / 2); b.fillStyle = '#ccc'; for (let i = 0; i < 6; i++) { rrect(b, 60 * s, (70 + i * 90) * s, (600 - (i % 3) * 120) * s, 50 * s, 12 * s); b.fill(); } }
      this.drawFootage(b, el.main, 0, H / 2, W, H / 2, t, kit);
      b.fillStyle = kit.cap.accent; b.fillRect(0, H / 2 - 7 * s, W, 14 * s);
    } else if (L === 'spotlight') {
      const v = el.main || el.green;
      b.save(); b.filter = 'blur(26px) brightness(0.42) saturate(1.3)'; this.drawFootage(b, v, -40, -40, W + 80, H + 80, t, kit, 1.2); b.restore();
      b.fillStyle = 'rgba(0,0,0,.25)'; b.fillRect(0, 0, W, H);
      const z = 1 + 0.03 * Math.sin(t * .7); const w = W * .8 * z, h = H * .66 * z, x = (W - w) / 2, y = H * .12;
      b.save(); b.shadowColor = 'rgba(0,0,0,.6)'; b.shadowBlur = 50 * s; rrect(b, x, y, w, h, 36 * s); b.fillStyle = '#000'; b.fill(); b.restore();
      b.save(); rrect(b, x, y, w, h, 36 * s); b.clip(); this.drawFootage(b, v, x, y, w, h, t, kit); b.restore();
      b.save(); rrect(b, x, y, w, h, 36 * s); b.strokeStyle = 'rgba(255,255,255,.85)'; b.lineWidth = 4 * s; b.stroke(); b.restore();
    } else if (L === 'native') {
      b.fillStyle = '#fff'; b.fillRect(0, 0, W, H);
      const prof = S.state.profile; const nm = prof.name || 'השם שלך', hd = '@' + (prof.handle || 'handle');
      b.fillStyle = kit.cap.accent; b.beginPath(); b.arc(W - 90 * s, 110 * s, 42 * s, 0, 7); b.fill();
      b.fillStyle = '#111'; b.font = fontOf('heavy', 40 * s); b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText(nm.trim()[0] || 'ש', W - 90 * s, 112 * s);
      b.textAlign = 'right'; b.direction = 'rtl'; b.font = fontOf('clean', 32 * s); b.fillText(nm, W - 150 * s, 92 * s);
      b.fillStyle = '#666'; b.font = `400 ${26 * s}px Heebo, sans-serif`; b.fillText(hd, W - 150 * s, 132 * s);
      const hook = (this.p.text || DEMO_TEXT).split(/\n|(?<=[.!?])\s/)[0];
      b.fillStyle = '#111'; b.font = `500 ${36 * s}px Heebo, sans-serif`; b.textBaseline = 'alphabetic';
      const lay = layoutWords(b, splitWords(hook), W / 2, 250 * s, W - 120 * s, 48 * s);
      for (const it of lay.items.slice(0, 40)) { put(b, it); }
      const list = el.broll.length ? el.broll : (el.main ? [el.main] : []);
      const v = this.visual(list, t, li, 2.5);
      b.save(); rrect(b, 30 * s, H * .3, W - 60 * s, H * .66, 28 * s); b.clip(); this.drawFootage(b, v, 30 * s, H * .3, W - 60 * s, H * .66, t, kit); b.restore();
    } else if (L === 'explainer') this.drawExplainer(b, t, kit, li);
  }
  bgShapes(b, t) {
    const { W, H } = this;
    for (let i = 0; i < 6; i++) { const x = (W * (0.15 + i * .15) + Math.sin(t * .6 + i) * 40) % W; const y = H * (0.2 + (i % 3) * .2) + Math.cos(t * .5 + i * 2) * 30; b.fillStyle = `rgba(255,255,255,${.04 + (i % 3) * .02})`; b.beginPath(); b.arc(x, y, 60 + i * 18, 0, 7); b.fill(); }
  }
  drawExplainer(b, t, kit, li) {
    const { W, H } = this; const s = W / 720; const caps = this.p.captions || [];
    const i = Math.max(0, li); const cap = caps[i]; const pal = kit.pal;
    b.fillStyle = pal[i % pal.length]; b.fillRect(0, 0, W, H);
    if (li > 0) { const dt = t - cap.t0; if (dt < .3) { b.fillStyle = pal[(i - 1) % pal.length]; b.fillRect(0, 0, W, H * (1 - ease(dt / .3))); } }
    if (!cap) return;
    const words = splitWords(cap.text); const times = wordTimes(cap);
    const longest = words.reduce((a, w, k) => w.length > words[a].length ? k : a, 0);
    const size = kit.cap.size * s * (words.length > 4 ? .8 : 1);
    b.font = fontOf(kit.cap.font, size); b.textBaseline = 'middle';
    const lay = layoutWords(b, words, W / 2, H * .46, W * .82, size * 1.15);
    for (const it of lay.items) {
      const p = ease((t - times[it.i][0]) / .22); if (p <= 0) continue;
      b.save(); b.globalAlpha = p; b.translate(0, (1 - p) * 40 * s);
      if (it.i === longest) { b.fillStyle = kit.cap.accent; rrect(b, it.x - 12 * s, it.y - size * .6, it.w + 24 * s, size * 1.2, 14 * s); b.fill(); b.fillStyle = '#fff'; }
      else b.fillStyle = kit.cap.color;
      put(b, it); b.restore();
    }
    // ספירת שלבים
    b.fillStyle = 'rgba(0,0,0,.5)'; b.font = fontOf('clean', 30 * s); b.textAlign = 'center'; b.fillText((i + 1) + ' / ' + caps.length, W / 2, H * .86);
  }
  drawShapes(c, t, kit, li) {
    const caps = this.p.captions || []; if (li < 0 || !caps[li]) return;
    const { W, H } = this; const s = W / 720; const dt = t - caps[li].t0; const p = ease(dt / .5);
    const y = kit.layout === 'explainer' ? H * .3 : H * kit.cap.y - 120 * s; const kind = li % 4;
    c.save(); c.strokeStyle = kit.cap.accent; c.fillStyle = kit.cap.accent; c.lineWidth = 8 * s; c.lineCap = 'round'; c.globalAlpha = 1 - clamp01((dt - 1.2) / .5);
    if (kind === 0) { c.beginPath(); c.arc(W * .78, y, 70 * s * p, 0, 7); c.stroke(); c.beginPath(); c.arc(W * .78, y, 30 * s * p, 0, 7); c.fill(); }
    else if (kind === 1) { c.beginPath(); c.moveTo(W * .2, y + 30 * s); c.quadraticCurveTo(W * .5, y - 40 * s, W * .2 + W * .6 * p, y + 20 * s); c.stroke(); }
    else if (kind === 2) { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; const r0 = 30 * s, r1 = r0 + 60 * s * p; c.beginPath(); c.moveTo(W * .22 + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(W * .22 + Math.cos(a) * r1, y + Math.sin(a) * r1); c.stroke(); } }
    else { const x0 = W * .82, x1 = W * .82 - 200 * s * p; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.beginPath(); c.moveTo(x1 + 26 * s, y - 26 * s); c.lineTo(x1, y); c.lineTo(x1 + 26 * s, y + 26 * s); c.stroke(); }
    c.restore();
  }
  drawCaption(c, t, kit) {
    const cap = kit.cap; if (cap.style === 'none') return;
    const caps = this.p.captions || []; const li = this.lineAt(t); if (li < 0) return;
    const line = caps[li]; const words = splitWords(line.text); const times = wordTimes(line);
    const { W, H } = this; const s = W / 720; const size = cap.size * s;
    let active = times.findIndex(([a, b]) => t >= a && t < b); if (active < 0) active = words.length - 1;
    c.save(); c.font = fontOf(cap.font, size); c.textBaseline = 'middle'; c.lineJoin = 'round';
    const lay = layoutWords(c, words, W / 2, H * cap.y, W * .84, size * 1.18);
    const inP = ease((t - line.t0) / .18);
    if (cap.style === 'line') {
      const bw = lay.maxLine + 44 * s, bh = lay.lines * size * 1.18 + 26 * s;
      c.fillStyle = 'rgba(0,0,0,.62)'; rrect(c, W / 2 - bw / 2, H * cap.y - bh / 2, bw, bh, 18 * s); c.fill();
    }
    for (const it of lay.items) {
      const [a] = times[it.i]; const on = t >= a; const isAct = it.i === active;
      c.save(); 
      if (cap.style === 'pop') {
        if (!on) { c.restore(); continue; }
        const p = ease((t - a) / .14); const sc = 0.6 + 0.4 * p + (isAct ? 0.08 * (1 - clamp01((t - a) / .3)) : 0);
        c.translate(it.x + it.w / 2, it.y); c.scale(sc, sc); c.translate(-(it.x + it.w / 2), -it.y);
        c.lineWidth = size * .18; c.strokeStyle = '#000'; put(c, it, true);
        c.fillStyle = isAct ? cap.accent : cap.color; put(c, it);
      } else if (cap.style === 'karaoke') {
        c.globalAlpha = inP;
        if (isAct) { c.fillStyle = cap.accent; rrect(c, it.x - 10 * s, it.y - size * .62, it.w + 20 * s, size * 1.24, 12 * s); c.fill(); }
        c.lineWidth = size * .12; c.strokeStyle = 'rgba(0,0,0,.8)'; if (!isAct) put(c, it, true);
        c.fillStyle = isAct ? '#fff' : cap.color; put(c, it);
      } else if (cap.style === 'line') {
        c.globalAlpha = inP; c.fillStyle = isAct ? cap.accent : cap.color; put(c, it);
      } else if (cap.style === 'serif') {
        c.globalAlpha = inP * (on ? 1 : .55); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14 * s; c.fillStyle = cap.color; put(c, it);
      } else if (cap.style === 'hand') {
        if (!on) { c.restore(); continue; }
        c.translate(W / 2, H * cap.y); c.rotate(-0.035); c.translate(-W / 2, -H * cap.y);
        c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 12 * s; c.fillStyle = isAct ? cap.accent : cap.color; put(c, it);
      }
      c.restore();
    }
    if (cap.style === 'serif') { c.globalAlpha = inP; c.fillStyle = cap.accent; const w = 80 * s * inP; c.fillRect(W / 2 - w / 2, H * cap.y + lay.lines * size * .62 + 14 * s, w, 3 * s); }
    c.restore();
  }
  drawHook(c, t, kit) {
    if (t > 2.2) return; const { W, H } = this; const s = W / 720;
    const hook = (this.p.text || DEMO_TEXT).split(/\n|(?<=[.!?])\s/)[0]; if (!hook) return;
    const a = t < 1.8 ? ease(t / .25) : 1 - ease((t - 1.8) / .4);
    c.save(); c.globalAlpha = a; const size = 54 * s; c.font = fontOf(kit.cap.font === 'serif' ? 'serif' : 'heavy', size); c.textBaseline = 'middle';
    const lay = layoutWords(c, splitWords(hook), W / 2, H * .2, W * .8, size * 1.15);
    const bw = lay.maxLine + 50 * s, bh = lay.lines * size * 1.15 + 34 * s;
    c.fillStyle = kit.fx.light ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.95)'; rrect(c, W / 2 - bw / 2, H * .2 - bh / 2, bw, bh, 20 * s); c.fill();
    c.fillStyle = '#111'; for (const it of lay.items) {  put(c, it); }
    c.restore();
  }
  keywordsAuto() {
    if ((this.p.keywords || []).length) return this.p.keywords;
    return (this.p.captions || []).filter((_, i) => i % 3 === 1).map(cp => { const w = splitWords(cp.text).sort((a, b) => b.length - a.length)[0] || ''; return { t0: cp.t0, t1: Math.min(cp.t1, cp.t0 + .9), word: w.replace(/[.,!?"]/g, '') }; });
  }
  drawKeyword(c, t, kit) {
    const k = this.keywordsAuto().find(x => t >= x.t0 && t < x.t1); if (!k) return;
    const { W, H } = this; const s = W / 720; const p = ease((t - k.t0) / .16);
    c.save(); c.fillStyle = kit.pal[0]; c.globalAlpha = p; c.fillRect(0, 0, W, H);
    c.translate(W / 2, H / 2); const sc = .7 + .3 * p; c.scale(sc, sc);
    c.fillStyle = kit.pal[1]; c.font = fontOf('heavy', 120 * s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
    let fs = 120 * s; while (c.measureText(k.word).width > W * .85 && fs > 40) { fs -= 6; c.font = fontOf('heavy', fs); }
    c.fillText(k.word, 0, 0); c.restore();
  }
  drawCards(c, t, kit) {
    const cd = (this.p.cards || []).find(x => t >= x.t0 && t < x.t1); if (!cd) return;
    const { W, H } = this; const s = W / 720; const p = ease((t - cd.t0) / .25); const out = 1 - ease((t - (cd.t1 - .2)) / .2);
    c.save(); c.globalAlpha = Math.min(p, out); c.translate(0, (1 - p) * 60 * s);
    const x = 50 * s, y = H * .2, w = W - 100 * s, h = 360 * s;
    c.fillStyle = 'rgba(255,255,255,.96)'; rrect(c, x, y, w, h, 28 * s); c.fill();
    c.fillStyle = '#111'; c.font = fontOf('heavy', 40 * s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText(cd.title || '', W / 2, y + 60 * s);
    const col = (cx, color, mark, txt, label) => {
      c.fillStyle = color; rrect(c, cx - 140 * s, y + 110 * s, 280 * s, 220 * s, 20 * s); c.fill();
      c.fillStyle = '#fff'; c.font = fontOf('heavy', 70 * s); c.fillText(mark, cx, y + 170 * s);
      c.font = fontOf('clean', 26 * s); c.fillText(label, cx, y + 230 * s);
      c.font = fontOf('heavy', 34 * s); c.fillText(txt || '', cx, y + 280 * s);
    };
    col(W / 2 + 150 * s, '#1fbf75', '✓', cd.good, 'עם');
    col(W / 2 - 150 * s, '#e5484d', '✕', cd.bad, 'בלי');
    c.restore();
  }
  drawBadges(c, t, kit) {
    const { W, H } = this; const s = W / 720;
    (this.p.badges || []).forEach((bd, i) => {
      if (t < bd.t0 || t >= bd.t1) return; const p = ease((t - bd.t0) / .2);
      const right = i % 2 === 0; c.save(); c.font = fontOf('heavy', 40 * s); c.direction = 'rtl';
      const w = c.measureText(bd.text).width + 60 * s, h = 76 * s; const x = right ? W - w - 40 * s : 40 * s; const y = H * (.28 + (i % 3) * .1);
      c.translate(x + w / 2, y + h / 2); c.rotate(right ? .05 : -.05); c.scale(p, p); c.translate(-(x + w / 2), -(y + h / 2));
      c.fillStyle = kit.cap.accent; rrect(c, x, y, w, h, h / 2); c.fill();
      c.fillStyle = '#0b0b0b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(bd.text, x + w / 2, y + h / 2 + 2 * s); c.restore();
    });
  }
  drawNames(c, t, kit) {
    const { W, H } = this; const s = W / 720;
    (this.p.names || []).forEach(n => {
      if (t < n.t0 || t >= Math.min(n.t1, n.t0 + 4)) return; const p = ease((t - n.t0) / .35); const out = 1 - ease((t - Math.min(n.t1, n.t0 + 4) + .3) / .3);
      c.save(); c.globalAlpha = Math.min(1, out + .001); c.direction = 'rtl'; c.textAlign = 'right'; c.textBaseline = 'middle';
      c.font = fontOf('heavy', 40 * s); const w1 = c.measureText(n.name).width; c.font = fontOf('clean', 28 * s); const w2 = c.measureText(n.role || '').width;
      const w = Math.max(w1, w2) + 60 * s; const x = W - 40 * s - w * p, y = H * .6;
      c.fillStyle = kit.cap.accent; c.fillRect(x + w - 10 * s, y, 10 * s, 120 * s);
      c.fillStyle = 'rgba(10,10,10,.85)'; c.fillRect(x, y, w - 10 * s, 70 * s);
      c.fillStyle = '#fff'; c.font = fontOf('heavy', 40 * s); c.fillText(n.name, x + w - 30 * s, y + 36 * s);
      if (n.role) { c.fillStyle = kit.cap.accent; c.fillRect(x + w * .25, y + 70 * s, w * .75 - 10 * s, 50 * s); c.fillStyle = '#111'; c.font = fontOf('clean', 28 * s); c.fillText(n.role, x + w - 30 * s, y + 96 * s); }
      c.restore();
    });
  }

  // ---------- ייצוא ----------
  async export(onProgress, { fps = 30 } = {}) {
    const mime = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
    if (!mime || !this.cv.captureStream) throw new Error('הדפדפן הזה לא יודע להקליט וידאו מקנבס. נסו Chrome או Edge במחשב.');
    this.pause(); this.seek(0); await new Promise(r => setTimeout(r, 250));
    const stream = this.cv.captureStream(fps);
    const m = this.el.master;
    if (m) {
      this.ensureAudio();
      if (m._src) { this.dest = this.dest || this.ac.createMediaStreamDestination(); m._src.connect(this.dest); this.dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr)); }
    }
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6e6 });
    const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise(res => rec.onstop = res);
    const D = this.duration; const prevTick = this.onTick;
    this.onTick = t => { onProgress && onProgress(Math.min(1, t / D)); prevTick && prevTick(t); };
    rec.start(250);
    await new Promise(res => { this.onEnd = res; this.play(); });
    this.onEnd = null; this.onTick = prevTick;
    await new Promise(r => setTimeout(r, 200)); rec.stop(); await done;
    if (m && m._src && this.dest) try { m._src.disconnect(this.dest); } catch (e) {}
    return new Blob(chunks, { type: mime.split(';')[0] });
  }
}

function keyGreen(d) {
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const k = g - Math.max(r, b);
    if (k > 40 && g > 70) d[i + 3] = 0;
    else if (k > 15 && g > 60) { d[i + 3] = 255 * (1 - (k - 15) / 25); d[i + 1] = Math.max(r, b); }
  }
}

// צילום-דמה: דמות מדברת מצוירת, לתצוגה לפני שמעלים חומרים
function drawDemoFootage(b, x, y, w, h, t, pal) {
  const g = b.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, pal[1] || '#333'); g.addColorStop(1, pal[0] || '#111');
  b.fillStyle = g; b.fillRect(x, y, w, h);
  b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip();
  const lx = x + w * (.25 + .1 * Math.sin(t * .4)); const rg = b.createRadialGradient(lx, y + h * .25, 10, lx, y + h * .25, w * .9);
  rg.addColorStop(0, 'rgba(255,220,180,.35)'); rg.addColorStop(1, 'rgba(255,220,180,0)'); b.fillStyle = rg; b.fillRect(x, y, w, h);
  drawDemoPerson(b, x + w / 2, y + h * .64, Math.min(w, h * .62), t, false);
  b.restore();
}
function drawDemoPerson(b, cx, cy, w, t, keyed) {
  const bob = Math.sin(t * 5.2) * w * .006 + Math.sin(t * 1.3) * w * .01;
  b.save();
  // כתפיים
  b.fillStyle = keyed ? '#2b2f36' : 'rgba(20,20,26,.92)';
  b.beginPath(); b.ellipse(cx, cy + w * .55, w * .46, w * .42, 0, Math.PI, 0); b.fill();
  b.fillRect(cx - w * .46, cy + w * .55, w * .92, w);
  // צוואר וראש
  b.fillStyle = keyed ? '#c9a184' : 'rgba(205,165,135,.95)';
  b.fillRect(cx - w * .07, cy - w * .02 + bob, w * .14, w * .2);
  b.beginPath(); b.ellipse(cx, cy - w * .16 + bob, w * .17, w * .21, 0, 0, 7); b.fill();
  b.fillStyle = 'rgba(40,28,22,.95)'; b.beginPath(); b.ellipse(cx, cy - w * .28 + bob, w * .19, w * .12, 0, Math.PI, 0); b.fill();
  // פה מדבר
  b.fillStyle = 'rgba(90,40,40,.9)'; const mo = (Math.sin(t * 13) * .5 + .5) * w * .018 + w * .004;
  b.beginPath(); b.ellipse(cx, cy - w * .07 + bob, w * .04, mo, 0, 0, 7); b.fill();
  // קו אור
  b.strokeStyle = 'rgba(255,240,220,.35)'; b.lineWidth = w * .012; b.beginPath(); b.ellipse(cx, cy - w * .16 + bob, w * .17, w * .21, 0, -1.2, .4); b.stroke();
  b.restore();
}
