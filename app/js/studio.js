// סטודיו: חומרים, טקסט וכתוביות, שכבות, תצוגה חיה וייצוא. ומסך צילום עם טלפרומפטר.
let ENG = null;
VIEWS.studio = async v => {
  let p = proj(); if (!p) p = newProject({});
  const kit = kitById(p.kitId); const tab = v.dataset.tab || 'media';
  v.innerHTML = `
    <header class="studio-h">
      <select id="pSel" aria-label="פרויקט">${S.state.projects.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>
      <input id="pTitle" value="${esc(p.title)}" aria-label="שם הסרטון">
      <button class="btn sm" id="pNew">${ic('plus')}חדש</button><button class="btn sm ghost" id="pDel" aria-label="מחיקת פרויקט">${ic('trash')}</button>
    </header>
    <div class="studio">
      <section class="stage">
        <div class="phone"><canvas id="cv" width="720" height="1280" aria-label="תצוגת הסרטון"></canvas><div class="tap-hint" id="tapHint" hidden>הקישו רווח (או על המסך) בתחילת כל שורה</div></div>
        <div class="transport">
          <button class="icon-btn big" id="pp" aria-label="ניגון">${ic('play')}</button>
          <input type="range" id="scrub" min="0" max="1000" value="0" aria-label="מיקום">
          <span class="time" id="tm" dir="ltr">0:00 / 0:00</span>
        </div>
        <div class="kit-line"><span class="muted">גזרה:</span> <b>${esc(kit.name)}</b> <a href="#kits">להחליף</a></div>
      </section>
      <section class="panel">
        <div class="tabs" role="tablist">${[['media', 'חומרים'], ['text', 'טקסט וכתוביות'], ['layers', 'שכבות'], ['style', 'עיצוב'], ['export', 'ייצוא']].map(([id, l]) => `<button role="tab" aria-selected="${tab === id}" data-tab="${id}">${l}</button>`).join('')}</div>
        <div class="tab-body" id="tb"></div>
      </section>
    </div>`;
  const cv = $('#cv'); if (ENG) ENG.stop();
  ENG = new Engine(cv); const e = ENG;
  const tm = $('#tm'), scrub = $('#scrub'), pp = $('#pp');
  e.onTick = t => { const D = e.duration; tm.textContent = fmtTime(t) + ' / ' + fmtTime(D); if (!scrub._drag) scrub.value = Math.round(t / D * 1000); pp.innerHTML = ic(e.playing ? 'pause' : 'play'); markActiveCap(t); };
  await e.load(p); e.onTick(0);
  if (!p.captions.length && p.text) { p.captions = autoCaptions(p.text, e.duration, kit.cap.chunk); S.save(); e.draw(0); }
  pp.onclick = () => e.playing ? e.pause() : e.play();
  scrub.oninput = () => { scrub._drag = true; e.seek(scrub.value / 1000 * e.duration); e.onTick(e.t); };
  scrub.onchange = () => { scrub._drag = false; };
  App.cleanup = () => { e.stop(); document.removeEventListener('keydown', key); };
  // הקשה לסנכרון
  let sync = null;
  const key = ev => { if (ev.target.matches('input,textarea,select')) return; if (ev.code === 'Space') { ev.preventDefault(); if (sync) tapSync(); else pp.click(); } };
  document.addEventListener('keydown', key);
  $('.phone').onclick = () => { if (sync) tapSync(); };
  function tapSync() {
    if (!sync) return; const t = e.t; const caps = p.captions;
    if (sync.i < caps.length) { caps[sync.i].t0 = +t.toFixed(2); if (sync.i > 0) caps[sync.i - 1].t1 = +t.toFixed(2); sync.i++; }
    if (sync.i >= caps.length) endSync();
  }
  function endSync() { if (!sync) return; const caps = p.captions; if (caps.length) caps[caps.length - 1].t1 = +Math.min(e.duration, caps[caps.length - 1].t0 + 3).toFixed(2); sync = null; p.capsManual = true; $('#tapHint').hidden = true; S.save(); e.pause(); toast('התזמון נשמר'); renderTab('text'); }
  e.onEnd = () => endSync();
  function markActiveCap(t) { const i = e.lineAt(t); $$('.cap-row').forEach((r, k) => r.classList.toggle('on', k === i)); }

  $('#pSel').onchange = ev => { S.state.activeProject = ev.target.value; S.save(); App.route(); };
  $('#pTitle').onchange = ev => { p.title = ev.target.value || 'סרטון'; S.save(); };
  $('#pNew').onclick = () => { newProject({ kitId: p.kitId }); App.route(); };
  $('#pDel').onclick = () => { modal(`<h2>למחוק את "${esc(p.title)}"?</h2><p>הסרטון והחומרים שלו יימחקו מהדפדפן.</p><div class="row"><button class="btn danger" id="yes">למחוק</button><button class="btn" data-close>ביטול</button></div>`); $('#yes').onclick = () => { const m = p.media; [m.main, m.voice, m.green, p.outputId, ...m.broll, ...m.images].filter(Boolean).forEach(id => S.delMedia(id)); S.state.projects = S.state.projects.filter(x => x.id !== p.id); S.state.posts = S.state.posts.filter(x => x.projectId !== p.id); S.state.activeProject = S.state.projects[0] ? S.state.projects[0].id : null; S.save(); closeModal(); App.route(); }; };
  $$('[data-tab]', v).forEach(b => b.onclick = () => { v.dataset.tab = b.dataset.tab; $$('[data-tab]', v).forEach(x => x.setAttribute('aria-selected', x === b)); renderTab(b.dataset.tab); });
  const touch = () => { p.updated = Date.now(); if (p.status === 'rendered') p.status = 'draft'; S.save(); };

  async function renderTab(id) {
    const tb = $('#tb'); const k = kitById(p.kitId);
    if (id === 'media') {
      const order = ['main', 'voice', 'green', 'broll', 'images'];
      const slots = order.sort((a, b) => (k.needs.includes(b) ? 1 : 0) - (k.needs.includes(a) ? 1 : 0));
      const names = async ids => (await Promise.all([].concat(ids).filter(Boolean).map(id => S.getMedia(id)))).filter(Boolean);
      let html = `<p class="muted">לגזרה הזו מביאים: <b>${esc(k.bring)}</b>. כל השאר לא חובה.</p>`;
      for (const s of slots) {
        const multi = s === 'broll' || s === 'images'; const files = await names(p.media[s]); const need = k.needs.includes(s);
        const accept = s === 'images' ? 'image/*' : s === 'voice' ? 'audio/*,video/*' : 'video/*';
        html += `<div class="slot ${need ? 'need' : ''} ${files.length ? 'has' : ''}"><div class="slot-h"><b>${NEED_LABEL[s]}</b>${need ? '<span class="chip info">לגזרה הזו</span>' : ''}</div>
          ${files.map(f => `<div class="file"><span>${esc(f.name)}</span><button class="icon-btn" data-rm="${s}:${f.id}" aria-label="הסרה">${ic('x')}</button></div>`).join('')}
          <div class="row"><label class="btn sm">${ic('plus')}${multi ? 'להוסיף קבצים' : files.length ? 'להחליף' : 'להעלות'}<input type="file" data-up="${s}" accept="${accept}" ${multi ? 'multiple' : ''} hidden></label>${['main', 'green', 'voice'].includes(s) ? `<button class="btn sm ghost" data-rec="${s}">${ic(s === 'voice' ? 'mic' : 'camera')}${s === 'voice' ? 'להקליט' : 'לצלם'}</button>` : ''}</div></div>`;
      }
      tb.innerHTML = html + `<p class="muted sm">הקבצים נשמרים רק בדפדפן הזה ולא עולים לשום שרת.</p>`;
      $$('[data-up]', tb).forEach(inp => inp.onchange = async () => {
        const s = inp.dataset.up; const multi = s === 'broll' || s === 'images';
        for (const f of inp.files) { const id = await S.putMedia(f, { name: f.name, kind: s }); if (multi) p.media[s].push(id); else { if (p.media[s]) S.delMedia(p.media[s]); p.media[s] = id; } }
        touch(); await e.load(p); maybeRetime(); e.onTick(0); renderTab('media'); toast('נוסף');
      });
      $$('[data-rm]', tb).forEach(b => b.onclick = async () => { const [s, id] = b.dataset.rm.split(':'); if (Array.isArray(p.media[s])) p.media[s] = p.media[s].filter(x => x !== id); else p.media[s] = null; S.delMedia(id); touch(); await e.load(p); renderTab('media'); });
      $$('[data-rec]', tb).forEach(b => b.onclick = () => { S.state.recSlot = b.dataset.rec; S.save(); App.go('camera'); });
    }
    if (id === 'text') {
      tb.innerHTML = `<label class="lbl">התסריט / מה נאמר בסרטון<textarea id="txt" rows="5" placeholder="כותבים או מדביקים את הטקסט. כל משפט יהפוך לכתובית.">${esc(p.text)}</textarea></label>
        <div class="row wrap"><button class="btn sm primary" id="autoC">${ic('spark')}לבנות כתוביות</button><button class="btn sm" id="tapC">לתזמן בהקשה</button><button class="btn sm ghost" id="addCap">${ic('plus')}שורה</button></div>
        <p class="muted sm">"לבנות כתוביות" מחלק את הטקסט לפי אורך הסרטון. לדיוק: "לתזמן בהקשה" מנגן את הסרטון, ומקישים רווח בתחילת כל שורה.</p>
        <div class="caps">${p.captions.map((c, i) => `<div class="cap-row" data-i="${i}"><input type="number" step="0.1" min="0" value="${c.t0}" data-f="t0" aria-label="התחלה"><input type="number" step="0.1" min="0" value="${c.t1}" data-f="t1" aria-label="סוף"><input value="${esc(c.text)}" data-f="text" aria-label="טקסט"><button class="icon-btn" data-go="${i}" aria-label="לקפוץ">${ic('play')}</button><button class="icon-btn" data-delcap="${i}" aria-label="מחיקה">${ic('x')}</button></div>`).join('') || '<p class="empty">אין עדיין כתוביות.</p>'}</div>`;
      $('#txt').onchange = ev => { p.text = ev.target.value; touch(); };
      $('#autoC').onclick = () => { p.text = $('#txt').value; p.captions = autoCaptions(p.text, e.duration, k.cap.chunk); p.capsManual = false; touch(); e.draw(e.t); renderTab('text'); toast(p.captions.length + ' שורות כתוביות'); };
      $('#tapC').onclick = () => { if (!p.captions.length) return toast('בונים קודם כתוביות מהטקסט'); sync = { i: 0 }; $('#tapHint').hidden = false; e.seek(0); setTimeout(() => e.play(), 150); };
      $('#addCap').onclick = () => { const last = p.captions[p.captions.length - 1]; const t0 = last ? last.t1 : 0; p.captions.push({ t0, t1: +(t0 + 2).toFixed(2), text: 'שורה חדשה' }); touch(); renderTab('text'); };
      $$('.cap-row input', tb).forEach(inp => inp.onchange = () => { const i = +inp.closest('.cap-row').dataset.i; const f = inp.dataset.f; p.captions[i][f] = f === 'text' ? inp.value : +inp.value; p.capsManual = true; touch(); e.draw(e.t); });
      $$('[data-go]', tb).forEach(b => b.onclick = () => { e.seek(p.captions[+b.dataset.go].t0 + .01); e.onTick(e.t); });
      $$('[data-delcap]', tb).forEach(b => b.onclick = () => { p.captions.splice(+b.dataset.delcap, 1); touch(); e.draw(e.t); renderTab('text'); });
    }
    if (id === 'layers') {
      const defs = {
        names: ['תגיות שם', [['name', 'שם'], ['role', 'תפקיד']], 'nameTags'],
        cards: ['כרטיסי השוואה', [['title', 'כותרת'], ['good', 'עם'], ['bad', 'בלי']], 'cards'],
        badges: ['תגיות מוצר', [['text', 'טקסט']], 'badges'],
        keywords: ['כרטיסי מילת מפתח', [['word', 'מילה']], 'keyword']
      };
      tb.innerHTML = `<p class="muted sm">שכבות מופיעות רק בגזרות שתומכות בהן (מסומן). "עכשיו" ממלא את זמן ההתחלה לפי מיקום הניגון.</p>` + Object.entries(defs).map(([key, [label, fields, fx]]) => `
        <div class="layer ${k.fx && k.fx[fx] ? 'live' : ''}"><div class="slot-h"><b>${label}</b>${k.fx && k.fx[fx] ? '<span class="chip ok">בגזרה הזו</span>' : '<span class="chip">לא בגזרה הזו</span>'}<button class="btn sm ghost" data-addl="${key}">${ic('plus')}</button></div>
        ${(p[key] || []).map((it, i) => `<div class="lrow" data-k="${key}" data-i="${i}"><input type="number" step="0.1" value="${it.t0}" data-f="t0" aria-label="התחלה"><button class="btn xs" data-now>עכשיו</button><input type="number" step="0.1" value="${it.t1}" data-f="t1" aria-label="סוף">${fields.map(([f, l]) => `<input data-f="${f}" value="${esc(it[f] || '')}" placeholder="${l}" aria-label="${l}">`).join('')}<button class="icon-btn" data-dell aria-label="מחיקה">${ic('x')}</button></div>`).join('')}</div>`).join('');
      $$('[data-addl]', tb).forEach(b => b.onclick = () => { const key = b.dataset.addl; p[key] = p[key] || []; const t0 = +e.t.toFixed(1); const it = { t0, t1: +(t0 + 2.5).toFixed(1) }; defs[key][1].forEach(([f]) => it[f] = ''); p[key].push(it); touch(); renderTab('layers'); });
      $$('.lrow', tb).forEach(r => { const it = p[r.dataset.k][+r.dataset.i];
        $$('input', r).forEach(inp => inp.onchange = () => { const f = inp.dataset.f; it[f] = f === 't0' || f === 't1' ? +inp.value : inp.value; touch(); e.draw(e.t); });
        $('[data-now]', r).onclick = () => { const d = it.t1 - it.t0; it.t0 = +e.t.toFixed(1); it.t1 = +(it.t0 + d).toFixed(1); touch(); renderTab('layers'); e.draw(e.t); };
        $('[data-dell]', r).onclick = () => { p[r.dataset.k].splice(+r.dataset.i, 1); touch(); renderTab('layers'); e.draw(e.t); }; });
    }
    if (id === 'style') {
      const o = p.over || {}; const c = { ...k.cap, ...o };
      tb.innerHTML = `<form class="form" id="sf"><p class="muted sm">שינויים כאן חלים רק על הסרטון הזה. בשביל גזרה חדשה לגמרי: <a href="#kits">גזרה משלך</a>.</p>
        <div class="grid2"><label>כתוביות<select name="style">${Object.entries(CAPSTYLES).map(([id, l]) => `<option value="${id}" ${c.style === id ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>גופן<select name="font">${Object.keys(FONTS).map(f => `<option value="${f}" ${c.font === f ? 'selected' : ''}>${{ heavy: 'שחור עבה', round: 'מעוגל', serif: 'סריף', hand: 'כתב יד', clean: 'נקי', poster: 'פוסטר (פנינה)', plex: 'פלקס (פנינה)' }[f]}</option>`).join('')}</select></label>
        <label>צבע טקסט<input type="color" name="color" value="${c.color}"></label><label>צבע הדגשה<input type="color" name="accent" value="${c.accent}"></label>
        <label>גודל<input type="range" name="size" min="30" max="110" value="${c.size}"></label><label>גובה<input type="range" name="y" min="10" max="90" value="${Math.round(c.y * 100)}"></label></div>
        <div class="row"><button type="button" class="btn sm ghost" id="sReset">לחזור לגזרה</button></div></form>`;
      $('#sf').oninput = ev => { const f = new FormData($('#sf')); p.over = { style: f.get('style'), font: f.get('font'), color: f.get('color'), accent: f.get('accent'), size: +f.get('size'), y: +f.get('y') / 100 }; touch(); e.draw(e.t); };
      $('#sReset').onclick = () => { delete p.over; touch(); e.draw(e.t); renderTab('style'); };
    }
    if (id === 'export') {
      const out = p.outputId ? await S.getMedia(p.outputId) : null;
      const has = p.media.main || p.media.voice || p.media.green || p.media.broll.length;
      tb.innerHTML = `<div class="export">
        ${!has ? `<div class="notice soft">${ic('camera')}<div>עוד לא הועלה צילום, אז הייצוא ייצא עם דמות-דמה. זה טוב לבדיקת הגזרה.</div></div>` : ''}
        ${!p.captions.length && k.cap.style !== 'none' ? `<div class="notice soft">${ic('scripts')}<div>אין כתוביות. מוסיפים טקסט בלשונית "טקסט וכתוביות".</div></div>` : ''}
        <p>אורך: <b>${fmtTime(e.duration)}</b> · רזולוציה ${S.state.settings.res == 1080 ? '1080×1920' : '720×1280'} · הרינדור רץ במחשב שלך בזמן אמת.</p>
        <button class="btn primary big" id="go">${ic('down')}לרנדר סרטון</button>
        <div class="prog" id="prog" hidden><div><i></i></div><span>0%</span></div>
        <div id="outBox">${out ? outHTML() : ''}</div></div>`;
      if (out) bindOut(out);
      $('#go').onclick = async () => {
        const btn = $('#go'); btn.disabled = true; const pr = $('#prog'); pr.hidden = false;
        let ex = e;
        if (S.state.settings.res == 1080) { const c2 = document.createElement('canvas'); c2.width = 1080; c2.height = 1920; ex = new Engine(c2); await ex.load(p); ex.onTick = null; e.stop(); }
        try {
          const blob = await ex.export(f => { $('i', pr).style.width = (f * 100).toFixed(1) + '%'; $('span', pr).textContent = Math.round(f * 100) + '%'; });
          if (p.outputId) S.delMedia(p.outputId);
          p.outputId = await S.putMedia(blob, { name: fileName(p, blob.type), kind: 'output' }); p.status = 'rendered'; S.state.stats.rendered++; S.save();
          toast('הסרטון מוכן'); const m = await S.getMedia(p.outputId); $('#outBox').innerHTML = outHTML(); bindOut(m);
        } catch (err) { toast(err.message || 'הרינדור נכשל', 5000); }
        btn.disabled = false; pr.hidden = true; if (ex !== e) ex.stop(); e.seek(0); e.onTick(0);
      };
    }
  }
  function outHTML() { return `<div class="out"><video id="outV" controls playsinline></video><div class="row wrap"><button class="btn primary" id="dl">${ic('down')}להוריד</button><button class="btn" id="sch">${ic('schedule')}לתזמן פרסום</button></div></div>`; }
  async function bindOut(m) { $('#outV').src = await S.mediaURL(p.outputId); $('#dl').onclick = () => saveFile(fileName(p, m.type), m.blob); $('#sch').onclick = () => postEditor({ projectId: p.id }); }
  function maybeRetime() { if (p.text && !p.capsManual) { p.captions = autoCaptions(p.text, e.duration, kitById(p.kitId).cap.chunk); S.save(); e.draw(0); } }
  renderTab(tab);
};

// ---------- צילום ----------
VIEWS.camera = v => {
  let p = proj(); if (!p) p = newProject({});
  const slot = S.state.recSlot || (kitById(p.kitId).needs.includes('green') ? 'green' : 'main');
  const sc = S.state.scripts.find(s => s.id === p.scriptId);
  const text = p.text || (sc ? scriptText(sc) : '');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  v.innerHTML = `<header class="page-h"><h1>צילום</h1><p class="muted">מצלמים לאורך, מול המצלמה. הטקסט גולל מעל העדשה, ואם הדפדפן יודע, הכתוביות נבנות ממה שאמרת בפועל.</p></header>
    <div class="cam">
      <div class="cam-view"><video id="live" autoplay muted playsinline></video><div class="prompter" id="prompter"><div id="ptxt">${esc(text || 'אין תסריט. אפשר לצלם חופשי, או לכתוב תסריט קודם.').replace(/\n/g, '<br>')}</div></div><div class="count" id="count" hidden></div><div class="rec-dot" id="recDot" hidden>REC <span id="recT">0:00</span></div></div>
      <div class="cam-ctl form">
        <label>לאן לשמור<select id="slot">${['main', 'green', 'voice'].map(s => `<option value="${s}" ${s === slot ? 'selected' : ''}>${NEED_LABEL[s]}</option>`).join('')}</select></label>
        <label>מהירות גלילה<input type="range" id="speed" min="0" max="80" value="28"></label>
        <label class="chk"><input type="checkbox" id="sr" ${SR ? 'checked' : 'disabled'}>כתוביות ממה שאמרתי ${SR ? '' : '(הדפדפן לא תומך)'}</label>
        <div class="row"><button class="btn primary big" id="recBtn">${ic('camera')}להתחיל</button></div>
        <p class="muted sm" id="camMsg"></p>
        <div id="takes"></div>
      </div>
    </div>`;
  let stream = null, rec = null, chunks = [], timer = null, scrollT = null, recog = null, words = [], tStart = 0;
  const live = $('#live'), msg = $('#camMsg');
  (async () => {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1920 } }, audio: true }); live.srcObject = stream; }
    catch (err) { msg.innerHTML = 'אין גישה למצלמה כאן. בתוך תצוגה מקדימה המצלמה חסומה. אפשר לצלם בטלפון ולהעלות בסטודיו, או לפתוח את האפליקציה כאתר.'; $('#recBtn').disabled = true; }
  })();
  const stopAll = () => { try { rec && rec.state !== 'inactive' && rec.stop(); } catch (e) {} if (stream) stream.getTracks().forEach(t => t.stop()); clearInterval(timer); cancelAnimationFrame(scrollT); try { recog && recog.stop(); } catch (e) {} };
  App.cleanup = stopAll;
  $('#recBtn').onclick = async () => {
    const btn = $('#recBtn');
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    const cnt = $('#count'); cnt.hidden = false;
    for (const n of [3, 2, 1]) { cnt.textContent = n; await new Promise(r => setTimeout(r, 800)); }
    cnt.hidden = true;
    const slot = $('#slot').value; const audioOnly = slot === 'voice';
    const s2 = audioOnly ? new MediaStream(stream.getAudioTracks()) : stream;
    const mime = (audioOnly ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'] : ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']).find(m => MediaRecorder.isTypeSupported(m)) || '';
    rec = new MediaRecorder(s2, mime ? { mimeType: mime } : {}); chunks = [];
    rec.ondataavailable = ev => ev.data.size && chunks.push(ev.data);
    rec.onstop = () => saveTake(slot);
    words = []; tStart = performance.now();
    if ($('#sr').checked && SR) {
      recog = new SR(); recog.lang = 'he-IL'; recog.continuous = true; recog.interimResults = true;
      const seen = [];
      recog.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) { const w = splitWords(ev.results[i][0].transcript); seen[i] = seen[i] || []; const now = (performance.now() - tStart) / 1000; w.forEach((x, j) => { if (!seen[i][j]) seen[i][j] = { t: Math.max(0, now - 0.35), w: x }; else seen[i][j].w = x; }); seen[i].length = w.length; } words = seen.flat().filter(Boolean); };
      recog.onerror = () => {}; recog.onend = () => { if (rec && rec.state === 'recording') try { recog.start(); } catch (e) {} };
      try { recog.start(); } catch (e) {}
    }
    rec.start(500); btn.innerHTML = ic('x') + 'לעצור'; btn.classList.add('danger'); $('#recDot').hidden = false;
    timer = setInterval(() => $('#recT').textContent = fmtTime((performance.now() - tStart) / 1000), 250);
    const pt = $('#ptxt'); let y = 0; const step = () => { y += +$('#speed').value / 60; pt.style.transform = `translateY(${-y}px)`; scrollT = requestAnimationFrame(step); }; step();
  };
  async function saveTake(slot) {
    clearInterval(timer); cancelAnimationFrame(scrollT); try { recog && recog.stop(); } catch (e) {}
    const btn = $('#recBtn'); btn.innerHTML = ic('camera') + 'טייק נוסף'; btn.classList.remove('danger'); $('#recDot').hidden = true; $('#ptxt').style.transform = '';
    const dur = (performance.now() - tStart) / 1000;
    const blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : 'video/webm' });
    const id = await S.putMedia(blob, { name: 'טייק ' + new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }), kind: slot });
    if (p.media[slot]) S.delMedia(p.media[slot]); p.media[slot] = id;
    if (words.length > 2) {
      const ch = kitById(p.kitId).cap.chunk; const caps = [];
      for (let i = 0; i < words.length; i += ch) { const g = words.slice(i, i + ch); const nx = words[i + ch]; caps.push({ t0: +g[0].t.toFixed(2), t1: +(nx ? nx.t : Math.min(dur, g[g.length - 1].t + 1.2)).toFixed(2), text: g.map(x => x.w).join(' ') }); }
      p.captions = caps; p.capsManual = true; p.text = p.text || words.map(x => x.w).join(' ');
      msg.textContent = `נשמר, עם ${caps.length} שורות כתוביות ממה שאמרת. כדאי לעבור עליהן בסטודיו.`;
    } else msg.textContent = 'נשמר. בסטודיו בונים כתוביות מהתסריט.';
    p.updated = Date.now(); S.save();
    $('#takes').innerHTML = `<a class="btn primary big" href="#studio">${ic('studio')}לסטודיו</a>`;
  }
};
