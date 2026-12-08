// מסכים: סוכן, גזרות, השראה, תסריטים, לוח פרסום, DM, הגדרות

// ---------- הסוכן ----------
function renderPipeline() { const el = $('#pipeBox'); if (el) el.innerHTML = pipelineHTML(true); }
VIEWS.agent = v => {
  const mode = AI.mode();
  const starters = ['תמצא מה עובד עכשיו בנישה שלי ותכין לי את הריל של השבוע', 'יש לי 3 יוצרים שאני אוהב, בוא נשמור אותם', 'תכתוב לי 5 הוקים לסרטון על הטעות הכי נפוצה בתחום שלי', 'ראיתי ריל עם כתוביות צהובות ענקיות וזום על כל משפט. תהפוך אותו לגזרה'];
  v.innerHTML = `
    <div class="agent">
      <section class="chat-col">
        <header class="page-h"><h1>הסוכן</h1><p class="muted">מרעיון לסרטון מוכן, בשיחה אחת. הסוכן שומר יוצרים, כותב תסריט, בוחר גזרה ומתזמן. את הצילום עושים את/ה.</p></header>
        <div class="msgs" id="msgs" aria-live="polite"></div>
        ${mode === 'off' ? `<div class="notice">${ic('agent')}<div><b>הסוכן עוד לא מחובר.</b> כשהאפליקציה פתוחה בתוך Claude הוא מתחבר לבד. מחוץ ל-Claude מדביקים מפתח API ב<a href="#prefs">הגדרות</a>. בינתיים כל השלבים עובדים ידנית מהתפריט.</div></div>` : ''}
        <div class="starters" id="starters">${starters.map(s => `<button class="pill" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <form class="composer" id="composer"><textarea id="q" rows="1" placeholder="מה הריל של השבוע?" aria-label="הודעה לסוכן"></textarea><button class="btn primary" id="send" aria-label="שליחה">שליחה</button></form>
        <button class="link-btn" id="clearChat">שיחה חדשה</button>
      </section>
      <aside class="pipe-col"><h2>שלבי הריל</h2><div id="pipeBox">${pipelineHTML(true)}</div></aside>
    </div>`;
  const msgs = $('#msgs');
  const draw = () => {
    msgs.innerHTML = S.state.chat.map(m => `<div class="msg ${m.role}"><div class="bubble">${fmtMsg(m.content)}</div></div>`).join('') || `<div class="msg assistant"><div class="bubble">היי${S.state.profile.name ? ' ' + esc(S.state.profile.name) : ''}. ספר/י לי על מה התוכן שלך ומה המטרה השבוע, ואני אבנה איתך את הריל מההתחלה ועד התזמון.</div></div>`;
    msgs.scrollTop = msgs.scrollHeight; $('#starters').style.display = S.state.chat.length ? 'none' : '';
  };
  draw();
  const send = async text => {
    text = text.trim(); if (!text) return;
    if (AI.mode() === 'off') { toast('הסוכן לא מחובר. אפשר לחבר בהגדרות'); return; }
    S.state.chat.push({ role: 'user', content: text }); S.save(); draw();
    const live = document.createElement('div'); live.className = 'msg assistant'; live.innerHTML = '<div class="bubble typing">חושב…</div>'; msgs.appendChild(live); msgs.scrollTop = msgs.scrollHeight;
    $('#send').disabled = true;
    try {
      const hist = S.state.chat.slice(-16); if (hist[0].role !== 'user') hist.shift();
      const out = await AI.chat(hist, t => { live.firstChild.classList.remove('typing'); live.firstChild.innerHTML = fmtMsg(t); msgs.scrollTop = msgs.scrollHeight; });
      S.state.chat.push({ role: 'assistant', content: out || 'בוצע.' }); S.save();
    } catch (e) {
      S.state.chat.push({ role: 'assistant', content: 'לא הצלחתי לענות: ' + (e.message || e.code || e) }); S.save();
    }
    $('#send').disabled = false; draw(); renderPipeline();
  };
  $('#composer').onsubmit = e => { e.preventDefault(); const q = $('#q'); send(q.value); q.value = ''; };
  $('#q').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#composer').requestSubmit(); } };
  $$('[data-s]', v).forEach(b => b.onclick = () => send(b.dataset.s));
  $('#clearChat').onclick = () => { S.state.chat = []; S.save(); draw(); };
};
function fmtMsg(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }

// ---------- גזרות ----------
const previewEngines = [];
function mountPreviews(root) {
  const items = $$('canvas[data-kit]', root).map(cv => { const kit = kitById(cv.dataset.kit); const e = new Engine(cv, { demo: true }); e.p = demoProject(kit); e.draw(1.7); return { cv, e }; });
  DEMO_READY.then(() => items.forEach(it => it.e.draw(1.7)));
  let active = null, t0 = 0, raf = 0;
  const loop = () => { if (!active) return; const t = ((performance.now() - t0) / 1000) % 7; active.e.draw(t); raf = requestAnimationFrame(loop); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  items.forEach(it => {
    const card = it.cv.closest('.kit');
    const on = () => { if (reduce) return; if (active && active !== it) active.e.draw(1.7); active = it; t0 = performance.now(); cancelAnimationFrame(raf); loop(); };
    const off = () => { if (active === it) { active = null; cancelAnimationFrame(raf); it.e.draw(1.7); } };
    card.addEventListener('mouseenter', on); card.addEventListener('mouseleave', off); card.addEventListener('focusin', on); card.addEventListener('focusout', off);
  });
  return () => { active = null; cancelAnimationFrame(raf); };
}
VIEWS.kits = v => {
  const p = proj();
  v.innerHTML = `
    <header class="page-h"><h1>${allKits().length} גזרות מוכנות</h1><p class="muted">כל גזרה היא עריכה שלמה: קצב, כתוביות, אנימציות ומעברים. מעבירים עכבר כדי לראות אותה זזה. מתחת לכל אחת כתוב מה צריך להביא.</p></header>
    <div class="kits">${allKits().map(k => `
      <article class="kit ${p && p.kitId === k.id ? 'cur' : ''}" tabindex="0">
        <canvas data-kit="${k.id}" width="270" height="480" aria-label="תצוגה של ${esc(k.name)}"></canvas>
        <div class="kit-b"><h3>${esc(k.name)}${k.custom ? ' <span class="chip">שלי</span>' : ''}</h3><p><span class="muted">מביאים:</span> ${esc(k.bring)}</p>
        <div class="row"><button class="btn primary sm" data-use="${k.id}">להשתמש</button>${k.custom ? `<button class="btn sm ghost" data-del="${k.id}" aria-label="מחיקה">${ic('trash')}</button>` : `<button class="btn sm ghost" data-clone="${k.id}">לשכפל ולשנות</button>`}</div></div>
      </article>`).join('')}
      <article class="kit new" tabindex="0"><div class="plus">${ic('plus')}</div><h3>גזרה משלך</h3><p class="muted">ראית ריל שאהבת? מתארים אותו או בונים לבד, והוא הופך לגזרה שרק שלך.</p><button class="btn primary sm" data-new>לבנות גזרה</button></article>
    </div>`;
  App.cleanup = mountPreviews(v);
  $$('[data-use]', v).forEach(b => b.onclick = () => { let pr = proj(); if (!pr) pr = newProject({}); pr.kitId = b.dataset.use; pr.kitPicked = true; pr.updated = Date.now(); S.save(); toast('הגזרה נבחרה: ' + kitById(pr.kitId).name); App.go('studio'); });
  $$('[data-del]', v).forEach(b => b.onclick = () => { S.state.customKits = S.state.customKits.filter(k => k.id !== b.dataset.del); S.save(); App.route(); });
  $$('[data-clone]', v).forEach(b => b.onclick = () => kitEditor(b.dataset.clone));
  $('[data-new]', v).onclick = () => kitEditor('k11');
};
function kitEditor(baseId) {
  const base = kitById(baseId); const k = JSON.parse(JSON.stringify(base)); k.name = base.custom ? base.name : 'גזרה שלי'; k.fx = k.fx || {};
  const FX = { zoomPunch: 'זום בתחילת משפט', progress: 'פס התקדמות', hookTitle: 'כותרת הוק בפתיחה', flip: 'מעבר היפוך', shapes: 'צורות מונפשות', keyword: 'כרטיס מילת מפתח', grain: 'גרעין פילם', letterbox: 'פסים קולנועיים', vignette: 'הצללת שוליים', dateStamp: 'תאריך בפינה', nameTags: 'תגיות שם', cards: 'כרטיסי השוואה', badges: 'תגיות מוצר', brollCuts: 'חיתוכים לקליפים' };
  const sh = modal(`<h2>בניית גזרה</h2>
    <div class="ked">
      <div class="ked-pv"><canvas id="kedCv" width="360" height="640"></canvas></div>
      <form class="form" id="kedF">
        ${AI.mode() !== 'off' ? `<label>תארו ריל שאהבתם, והסוכן ימלא את ההגדרות<textarea name="desc" rows="2" placeholder="כתוביות לבנות קטנות בתחתית, מילה מודגשת בטורקיז, זום קל על כל משפט, פס התקדמות למעלה"></textarea></label><button type="button" class="btn sm" id="kedAI">${ic('spark')}למלא לפי התיאור</button>` : ''}
        <label>שם<input name="name" value="${esc(k.name)}"></label>
        <div class="grid2">
          <label>מבנה<select name="layout">${Object.entries(LAYOUTS).map(([id, l]) => `<option value="${id}" ${k.layout === id ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label>כתוביות<select name="style">${Object.entries(CAPSTYLES).map(([id, l]) => `<option value="${id}" ${k.cap.style === id ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label>גופן<select name="font">${Object.keys(FONTS).map(f => `<option value="${f}" ${k.cap.font === f ? 'selected' : ''}>${{ heavy: 'שחור עבה', round: 'מעוגל', serif: 'סריף', hand: 'כתב יד', clean: 'נקי', poster: 'פוסטר (פנינה)', plex: 'פלקס (פנינה)' }[f]}</option>`).join('')}</select></label>
          <label>מילים בשורה<input type="number" name="chunk" min="1" max="10" value="${k.cap.chunk}"></label>
          <label>צבע טקסט<input type="color" name="color" value="${k.cap.color}"></label>
          <label>צבע הדגשה<input type="color" name="accent" value="${k.cap.accent}"></label>
          <label>גודל<input type="range" name="size" min="30" max="110" value="${k.cap.size}"></label>
          <label>גובה כתוביות<input type="range" name="y" min="10" max="90" value="${Math.round(k.cap.y * 100)}"></label>
        </div>
        <fieldset><legend>אפקטים</legend><div class="checks">${Object.entries(FX).map(([id, l]) => `<label class="chk"><input type="checkbox" name="fx" value="${id}" ${k.fx[id] ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset>
        <button class="btn primary big">לשמור גזרה</button>
      </form>
    </div>`, { wide: true });
  const cv = $('#kedCv'); const e = new Engine(cv, { demo: true });
  const read = () => { const f = new FormData($('#kedF')); k.name = f.get('name') || 'גזרה שלי'; k.layout = f.get('layout'); Object.assign(k.cap, { style: f.get('style'), font: f.get('font'), chunk: +f.get('chunk') || 3, color: f.get('color'), accent: f.get('accent'), size: +f.get('size'), y: +f.get('y') / 100 }); k.fx = {}; f.getAll('fx').forEach(x => k.fx[x] = true); };
  const tmp = { ...k, id: '__ked' };
  const sync = () => { read(); Object.assign(tmp, JSON.parse(JSON.stringify(k)), { id: '__ked' }); S.state.customKits = S.state.customKits.filter(x => x.id !== '__ked').concat([tmp]); e.p = demoProject(tmp); };
  sync(); let t0 = performance.now(), raf;
  const loop = () => { if (!document.body.contains(cv)) { S.state.customKits = S.state.customKits.filter(x => x.id !== '__ked'); return; } e.draw(((performance.now() - t0) / 1000) % 7); raf = requestAnimationFrame(loop); }; loop();
  $('#kedF').oninput = sync;
  const ai = $('#kedAI'); if (ai) ai.onclick = async () => {
    const desc = $('#kedF').desc.value.trim(); if (!desc) return toast('כתבו קודם תיאור'); ai.disabled = true; ai.textContent = 'ממלא…';
    try {
      const txt = await AI.ask(`המר תיאור של סגנון עריכת ריל להגדרות JSON בלבד, בלי טקסט נוסף. מפתחות: layout (${Object.keys(LAYOUTS).join('|')}), style (${Object.keys(CAPSTYLES).join('|')}), font (heavy|round|serif|hand|clean|poster|plex), chunk (1-8), color (hex), accent (hex), size (30-110), y (0.1-0.9), fx (מערך מתוך ${Object.keys(FX).join(',')}), name (שם קצר בעברית).\nתיאור: ${desc}`);
      const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); const F = $('#kedF');
      ['layout', 'style', 'font', 'chunk', 'color', 'accent', 'size', 'name'].forEach(n => { if (j[n] !== undefined && F[n]) F[n].value = j[n]; });
      if (j.y) F.y.value = Math.round(j.y * 100);
      if (Array.isArray(j.fx)) $$('input[name=fx]', F).forEach(c => c.checked = j.fx.includes(c.value));
      sync(); toast('מולא לפי התיאור. אפשר לכוונן ולשמור');
    } catch (err) { toast('לא הצלחתי להבין את התיאור, נסו לנסח אחרת'); }
    ai.disabled = false; ai.innerHTML = ic('spark') + 'למלא לפי התיאור';
  };
  $('#kedF').onsubmit = ev => { ev.preventDefault(); sync(); S.state.customKits = S.state.customKits.filter(x => x.id !== '__ked');
    const saved = JSON.parse(JSON.stringify(k)); saved.custom = true; saved.bring = base.bring; saved.id = base.custom ? base.id : uid('u');
    if (base.custom) S.state.customKits = S.state.customKits.map(x => x.id === base.id ? saved : x); else S.state.customKits.push(saved);
    S.save(); cancelAnimationFrame(raf); closeModal(); toast('הגזרה נשמרה'); App.route(); };
}

// ---------- השראה ----------
VIEWS.inspire = v => {
  const st = S.state;
  const reels = st.reels.map(r => ({ ...r, o: outlier(r), c: st.creators.find(c => c.id === r.creatorId) || {} })).sort((a, b) => b.o - a.o);
  v.innerHTML = `
    <header class="page-h"><h1>השראה מהנישה</h1><p class="muted">שומרים יוצרים שכדאי ללמוד מהם ואת הריילים שלהם. המכפיל אומר כמה ריל עשה יותר מהרגיל אצל אותו יוצר, וזה הסימן שההוק עבד. האפליקציה לא סורקת את אינסטגרם: את המספרים מדביקים מהאפליקציה.</p></header>
    <section class="band two">
      <div class="card"><div class="card-h"><h3>יוצרים ללמוד מהם</h3><button class="btn sm" id="addC">${ic('plus')}יוצר</button></div>
        ${st.creators.length ? `<ul class="creators">${st.creators.map(c => `<li><span class="av">${esc((c.name || c.handle)[0] || '?')}</span><div><b>${esc(c.name || c.handle)}</b><span class="muted" dir="ltr">@${esc(c.handle)}</span></div><span class="num">${fmtNum(c.followers)}</span><span class="muted sm">${st.reels.filter(r => r.creatorId === c.id).length} ריילים</span><button class="icon-btn" data-delc="${c.id}" aria-label="הסרה">${ic('x')}</button></li>`).join('')}</ul>` : `<p class="empty">עוד אין יוצרים. מוסיפים 3 עד 6 יוצרים בנישה שלך שהתוכן שלהם עובד.</p>`}</div>
      <div class="card"><div class="card-h"><h3>הריילים שבולטים</h3><button class="btn sm" id="addR">${ic('plus')}ריל</button></div>
        ${reels.length ? `<ul class="reels">${reels.map(r => `<li class="${r.saved ? 'saved' : ''}"><span class="mult ${r.o >= 3 ? 'hot' : ''}">פי ${r.o.toFixed(1)}</span><div><b>${esc(r.hook || r.topic || 'ריל')}</b><span class="muted">@${esc(r.c.handle || '?')} · ${fmtNum(r.views)} צפיות${r.topic ? ' · ' + esc(r.topic) : ''}</span></div><button class="icon-btn ${r.saved ? 'on' : ''}" data-star="${r.id}" aria-label="שמירה">${ic('star')}</button><button class="btn sm" data-script="${r.id}">לתסריט</button><button class="icon-btn" data-delr="${r.id}" aria-label="מחיקה">${ic('x')}</button></li>`).join('')}</ul>` : `<p class="empty">מוסיפים ריילים של היוצרים עם מספר הצפיות וההוק. ריל אחד או שניים לכל יוצר מספיקים כדי להתחיל.</p>`}</div>
    </section>`;
  $('#addC').onclick = () => {
    modal(`<h2>יוצר חדש</h2><form class="form" id="fc"><label>שם משתמש<input name="handle" dir="ltr" required placeholder="creator.name"></label><label>שם תצוגה<input name="name"></label><div class="grid2"><label>עוקבים<input name="followers" placeholder="87.2K" dir="ltr"></label><label>פלטפורמה<select name="platform"><option value="instagram">אינסטגרם</option><option value="tiktok">טיקטוק</option></select></label></div><label>נישה<input name="niche" value="${esc(S.state.profile.niche)}"></label><button class="btn primary big">לשמור</button></form>`);
    $('#fc').onsubmit = e => { e.preventDefault(); try { addCreator(Object.fromEntries(new FormData(e.target))); closeModal(); App.route(); } catch (err) { toast(err.message); } };
  };
  $('#addR').onclick = () => {
    if (!st.creators.length) return toast('מוסיפים קודם יוצר');
    modal(`<h2>ריל חדש</h2><form class="form" id="fr"><label>יוצר<select name="creator">${st.creators.map(c => `<option value="${c.id}">@${esc(c.handle)}</option>`).join('')}</select></label><div class="grid2"><label>צפיות<input name="views" required placeholder="1.1M" dir="ltr"></label><label>נושא<input name="topic"></label></div><label>ההוק (המשפט הראשון)<textarea name="hook" rows="2" required></textarea></label><label>קישור (לא חובה)<input name="url" dir="ltr" type="url"></label><button class="btn primary big">לשמור</button></form>`);
    $('#fr').onsubmit = e => { e.preventDefault(); const r = addReel(Object.fromEntries(new FormData(e.target))); closeModal(); toast('נשמר · פי ' + outlier(r).toFixed(1)); App.route(); };
  };
  $$('[data-delc]', v).forEach(b => b.onclick = () => { st.creators = st.creators.filter(c => c.id !== b.dataset.delc); st.reels = st.reels.filter(r => r.creatorId !== b.dataset.delc); S.save(); App.route(); });
  $$('[data-delr]', v).forEach(b => b.onclick = () => { st.reels = st.reels.filter(r => r.id !== b.dataset.delr); S.save(); App.route(); });
  $$('[data-star]', v).forEach(b => b.onclick = () => { const r = st.reels.find(x => x.id === b.dataset.star); r.saved = !r.saved; S.save(); App.route(); });
  $$('[data-script]', v).forEach(b => b.onclick = () => scriptEditor(null, st.reels.find(x => x.id === b.dataset.script)));
};

// ---------- תסריטים ----------
const HOOKS = [
  'תפסיקו ל{X}. זה מה שעובד במקום',
  'הטעות שעלתה לי {X}, כדי שלך זה לא יקרה',
  '3 דברים שהייתי רוצה לדעת לפני {X}',
  'אם את/ה עושה {X}, תעצרו לשנייה',
  'ככה {X} בפחות מדקה',
  'כולם אומרים {X}. הם טועים, והנה למה',
  'ניסיתי {X} במשך 30 יום. זה מה שקרה',
  'הסוד ש{X} לא מספרים לך'
];
const wps = 2.4;
VIEWS.scripts = v => {
  const st = S.state;
  v.innerHTML = `<header class="page-h row-h"><div><h1>תסריטים</h1><p class="muted">הוק של עד שלוש שניות, גוף קצר, וקריאה לפעולה עם מילה בתגובות. מכל תסריט פותחים סרטון בלחיצה.</p></div><button class="btn primary" id="newS">${ic('plus')}תסריט חדש</button></header>
    ${st.scripts.length ? `<div class="scripts">${st.scripts.map(s => { const sec = splitWords(s.hook).length / wps; return `<article class="script"><div class="hook-meter ${sec > 3.2 ? 'long' : ''}">הוק · ${sec.toFixed(1)} שנ׳</div><h3>${esc(s.hook)}</h3><p>${esc(s.body).slice(0, 180)}</p><p class="cta">${esc(s.cta)}${s.keyword ? ` <span class="chip">${esc(s.keyword)}</span>` : ''}</p><div class="row"><button class="btn primary sm" data-film="${s.id}">${ic('camera')}לצלם</button><button class="btn sm" data-edit="${s.id}">עריכה</button><button class="btn sm ghost" data-copy="${s.id}">${ic('copy')}</button><button class="btn sm ghost" data-del="${s.id}" aria-label="מחיקה">${ic('trash')}</button></div></article>`; }).join('')}</div>` : `<p class="empty big">אין עדיין תסריטים. כותבים אחד כאן, מבקשים מהסוכן, או מתחילים מריל בהשראה.</p>`}`;
  $('#newS').onclick = () => scriptEditor();
  $$('[data-edit]', v).forEach(b => b.onclick = () => scriptEditor(st.scripts.find(s => s.id === b.dataset.edit)));
  $$('[data-del]', v).forEach(b => b.onclick = () => { st.scripts = st.scripts.filter(s => s.id !== b.dataset.del); S.save(); App.route(); });
  $$('[data-copy]', v).forEach(b => b.onclick = () => copyText(scriptText(st.scripts.find(s => s.id === b.dataset.copy))));
  $$('[data-film]', v).forEach(b => b.onclick = () => { newProject({ scriptId: b.dataset.film }); App.go('camera'); });
};
function scriptEditor(s, reel) {
  const isNew = !s; s = s || { title: '', hook: reel ? reel.hook : '', body: '', cta: 'כתבו "מדריך" בתגובות ואשלח לכם בפרטי', keyword: 'מדריך' };
  modal(`<h2>${isNew ? 'תסריט חדש' : 'עריכת תסריט'}</h2>${reel ? `<p class="muted">מבוסס על ריל של @${esc((S.state.creators.find(c => c.id === reel.creatorId) || {}).handle || '')} (פי ${outlier(reel).toFixed(1)}). כתבו את הגרסה שלכם, לא העתקה.</p>` : ''}
    <form class="form" id="fs"><label>כותרת<input name="title" value="${esc(s.title)}"></label>
    <label>הוק <span class="muted sm" id="hookSec"></span><textarea name="hook" rows="2" required>${esc(s.hook)}</textarea></label>
    <div class="hook-tpl">${HOOKS.map(h => `<button type="button" class="pill sm" data-h="${esc(h)}">${esc(h.replace('{X}', '…'))}</button>`).join('')}</div>
    <label>גוף<textarea name="body" rows="5" required>${esc(s.body)}</textarea></label>
    <div class="grid2"><label>קריאה לפעולה<input name="cta" value="${esc(s.cta)}"></label><label>מילת מפתח לתגובות<input name="keyword" value="${esc(s.keyword)}"></label></div>
    ${AI.mode() !== 'off' ? `<button type="button" class="btn sm" id="aiS">${ic('spark')}${s.hook ? 'לשפר עם הסוכן' : 'לכתוב עם הסוכן'}</button>` : ''}
    <p class="muted sm" id="est"></p><button class="btn primary big">לשמור</button></form>`);
  const F = $('#fs');
  const upd = () => { const h = splitWords(F.hook.value).length / wps; $('#hookSec').textContent = `≈ ${h.toFixed(1)} שניות${h > 3.2 ? ' · ארוך מדי להוק' : ''}`; const all = splitWords([F.hook.value, F.body.value, F.cta.value].join(' ')).length / wps; $('#est').textContent = `אורך משוער של הסרטון: ${Math.round(all)} שניות`; };
  F.oninput = upd; upd();
  $$('[data-h]').forEach(b => b.onclick = () => { F.hook.value = b.dataset.h.replace('{X}', S.state.profile.niche ? '' : ''); F.hook.focus(); upd(); });
  const ai = $('#aiS'); if (ai) ai.onclick = async () => {
    ai.disabled = true; ai.textContent = 'כותב…';
    try {
      const txt = await AI.ask(`כתוב תסריט לריל קצר בעברית מדוברת (25-40 שניות), לנישה: ${S.state.profile.niche || 'כללית'}.\n${reel ? `השראה: ריל שהצליח עם ההוק "${reel.hook}" (${fmtNum(reel.views)} צפיות). אל תעתיק, כתוב זווית משלך.\n` : ''}${F.hook.value ? `טיוטה קיימת:\nהוק: ${F.hook.value}\nגוף: ${F.body.value}\n` : ''}החזר JSON בלבד: {"title":"","hook":"עד 8 מילים","body":"","cta":"כולל מילת מפתח לתגובות","keyword":"מילה אחת"}. בלי אימוג׳ים ובלי קלישאות.`);
      const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      ['title', 'hook', 'body', 'cta', 'keyword'].forEach(k => j[k] && (F[k].value = j[k])); upd();
    } catch (e) { toast('הסוכן לא הצליח הפעם, נסו שוב'); }
    ai.disabled = false; ai.innerHTML = ic('spark') + 'לשפר עם הסוכן';
  };
  F.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(F)); if (isNew) saveScript({ ...d, reelId: reel ? reel.id : null }); else { Object.assign(s, d); S.save(); } closeModal(); toast('התסריט נשמר'); if (App.view === 'scripts') App.route(); else App.go('scripts'); };
}

// ---------- לוח פרסום ----------
VIEWS.schedule = v => {
  const st = S.state; const today = new Date(); today.setHours(0, 0, 0, 0);
  const wk = +(v.dataset.wk || 0); const start = new Date(today); start.setDate(start.getDate() - start.getDay() + wk * 7);
  const days = [...Array(7)].map((_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  v.innerHTML = `<header class="page-h row-h"><div><h1>לוח פרסום</h1><p class="muted">כל מה שעולה השבוע לאינסטגרם ולטיקטוק. לוחצים על יום כדי להוסיף, ועל פוסט כדי לראות או לשנות.</p></div><button class="btn rasp" id="newP">${ic('plus')}פוסט חדש</button></header>
    ${Cloud.on() ? `<div class="notice ink">${ic('cloud')}<div><b>פרסום אוטומטי פעיל.</b> פוסט עם קישור לסרטון עולה לבד לאינסטגרם ולטיקטוק בשעה שנקבעה (בדיקה כל שעה עגולה). פוסט שנכשל מסומן בכתום ומקבל הסבר.</div></div>` : `<div class="notice soft">${ic('schedule')}<div>במצב הדגמה הלוח לא מפרסם באמת: כשמגיע הזמן מקבלים תזכורת, והסרטון והכיתוב מוכנים להעתקה. לפרסום אוטומטי מכניסים את קוד הסטודיו ב<a href="#prefs">הגדרות</a>.</div></div>`}
    <div class="week-nav"><button class="btn sm" data-wk="${wk - 1}">שבוע קודם</button><b>${days[0].toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })} – ${days[6].toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}</b><button class="btn sm" data-wk="${wk + 1}">שבוע הבא</button></div>
    <div class="week">${days.map(d => `<div class="day ${sameDay(d, new Date()) ? 'today' : ''}"><h4>${d.toLocaleDateString('he-IL', { weekday: 'short' })} <span>${d.getDate()}</span></h4>${st.posts.filter(x => sameDay(new Date(x.when), d)).sort((a, b) => String(a.when).localeCompare(String(b.when))).map(x => `<button class="post-chip s-${x.status} ${x.videoUrl ? 'auto' : ''}" data-post="${x.id}"><b>${new Date(x.when).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</b> ${esc(postTitle(x))}</button>`).join('')}<button class="add-day" data-day="${localISO(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 19, 0))}" aria-label="פוסט ביום הזה">${ic('plus')}</button></div>`).join('')}</div>`;
  $$('[data-wk]', v).forEach(b => b.onclick = () => { v.dataset.wk = b.dataset.wk; VIEWS.schedule(v); });
  $('#newP').onclick = () => postEditor({});
  $$('[data-day]', v).forEach(b => b.onclick = () => postEditor({ when: b.dataset.day }));
  $$('[data-post]', v).forEach(b => b.onclick = () => postDetail(st.posts.find(x => x.id === b.dataset.post)));
};
function postEditor({ when, projectId }) {
  const st = S.state; const p = proj(projectId) || st.projects[0]; const sc = (p && st.scripts.find(s => s.id === p.scriptId)) || {};
  const d = new Date(); d.setHours(d.getHours() + 2, 0, 0, 0);
  const ready = st.requests.filter(r => r.status === 'ready' && r.outputUrl);
  modal(`<h2>פוסט חדש</h2><form class="form" id="fp">
    <div class="seg" role="radiogroup" aria-label="מאיפה הסרטון"><label><input type="radio" name="src" value="link" checked>קישור לסרטון</label>${st.projects.length ? `<label><input type="radio" name="src" value="local">מהסטודיו</label>` : ''}</div>
    <label data-src="link">קישור לסרטון בדרייב <small>MP4 משותף לכל מי שיש לו את הקישור${ready.length ? '. או סרטון שמוכן לאישור:' : ''}</small><input name="videoUrl" type="url" dir="ltr" placeholder="https://drive.google.com/file/d/…">${ready.length ? `<span class="row wrap">${ready.map(r => `<button type="button" class="pill sm" data-ready="${r.id}">${esc(r.title)}</button>`).join('')}</span>` : ''}</label>
    <label data-src="link">כותרת פנימית<input name="title" placeholder="על מה הסרטון"></label>
    ${st.projects.length ? `<label data-src="local" hidden>סרטון מהסטודיו <small>נשמר רק בדפדפן הזה, אז הוא לא יכול לעלות לבד. נקבל תזכורת בזמן</small><select name="projectId">${st.projects.map(x => `<option value="${x.id}" ${p && x.id === p.id ? 'selected' : ''}>${esc(x.title)}${x.outputId ? '' : ' (עוד לא יוצא)'}</option>`).join('')}</select></label>` : ''}
    <div class="grid2"><label>מתי<input type="datetime-local" name="when" value="${when || localISO(d)}" required></label>
    <fieldset><legend>איפה</legend><label class="chk"><input type="checkbox" name="platforms" value="instagram" checked>אינסטגרם</label><label class="chk"><input type="checkbox" name="platforms" value="tiktok" checked>טיקטוק</label></fieldset></div>
    <label>כיתוב<textarea name="caption" rows="3">${esc([sc.hook, sc.cta].filter(Boolean).join('\n'))}</textarea></label>
    <div class="grid2"><label>מילת מפתח לתגובות<input name="keyword" value="${esc(sc.keyword || '')}" placeholder="תוכנית"></label><label>קישור בהודעה<input name="link" type="url" dir="ltr" placeholder="https://"></label></div>
    <label>ההודעה למי שמגיבה<textarea name="dm" rows="2">היי! שמחה שהגבת, הנה מה שביקשת 👇</textarea></label>
    <button class="btn rasp big">לתזמן</button></form>`);
  const F = $('#fp');
  const sync = () => { const src = (F.querySelector('[name=src]:checked') || {}).value || 'link'; $$('[data-src]', F).forEach(el => { el.hidden = el.dataset.src !== src; }); };
  $$('[name=src]', F).forEach(r => r.onchange = sync); sync();
  $$('[data-ready]', F).forEach(b => b.onclick = () => { const r = st.requests.find(x => x.id === b.dataset.ready); F.videoUrl.value = r.outputUrl; F.title.value = r.title; if (r.caption) F.caption.value = r.caption; if (r.keyword) F.keyword.value = r.keyword; F.dataset.req = r.id; });
  F.onsubmit = e => {
    e.preventDefault(); const f = new FormData(F); const o = Object.fromEntries(f); o.platforms = f.getAll('platforms');
    if (!o.platforms.length) return toast('בחרי לפחות פלטפורמה אחת');
    if (o.src === 'link') { if (!/^https:\/\//.test(o.videoUrl || '')) return toast('צריך קישור לסרטון שמתחיל ב-https://'); o.projectId = null; }
    else o.videoUrl = '';
    o.keyword = String(o.keyword || '').trim(); o.requestId = F.dataset.req || null; delete o.src;
    schedulePost(o);
    if (o.requestId) { const r = st.requests.find(x => x.id === o.requestId); if (r) setRequestStatus(r, 'scheduled', 'תוזמן ל-' + fmtWhen(o.when)); }
    closeModal(); toast('תוזמן' + (o.keyword ? ' · הודעה אוטומטית על "' + o.keyword + '"' : '')); App.go('schedule');
  };
}
function postDetail(x) {
  const p = proj(x.projectId) || {}; const r = S.state.rules.find(r => r.id === x.ruleId);
  const res = x.result || {};
  const plat = k => k === 'instagram' ? 'אינסטגרם' : 'טיקטוק';
  modal(`<h2>${esc(postTitle(x))}</h2><p>${statusChip(x.status, x)} <span class="muted">${new Date(x.when).toLocaleString('he-IL')} · ${(x.platforms || []).map(plat).join(' + ')}</span></p>
    ${x.error ? `<div class="notice">${ic('x')}<div><b>מה קרה:</b> ${esc(x.error)}</div></div>` : ''}
    ${Object.keys(res).length ? `<p>${Object.entries(res).map(([k, v]) => `${plat(k)}: ${v && v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">לפוסט</a>` : esc(v && v.status || '')}`).join(' · ')}</p>` : ''}
    <pre class="cap">${esc(x.caption || '(בלי כיתוב)')}</pre>${r ? `<p>מי שמגיבה <b>${esc(r.keyword)}</b> מקבלת: ${esc(r.reply)}</p>` : ''}
    <div class="row wrap">${x.videoUrl ? `<a class="btn" href="${esc(driveView(x.sourceUrl || x.videoUrl))}" target="_blank" rel="noopener">${ic('eye')}לצפות בסרטון</a>` : ''}<button class="btn" id="pc">${ic('copy')}להעתיק כיתוב</button>${p.outputId ? `<button class="btn" id="pv">${ic('down')}להוריד סרטון</button>` : ''}
    ${x.status !== 'posted' ? `<button class="btn" id="pt">${ic('schedule')}להזיז</button>${x.status === 'failed' ? `<button class="btn rasp" id="pr">לנסות שוב</button>` : ''}<button class="btn primary" id="pd">${ic('check')}סומן כפורסם</button>` : ''}<button class="btn ghost" id="px">${ic('trash')}מחיקה</button></div>`);
  const save = () => { S.save(); Cloud.put('posts', x); };
  $('#pc').onclick = () => copyText(x.caption || '');
  if ($('#pv')) $('#pv').onclick = async () => { const m = await S.getMedia(p.outputId); if (m) saveFile(fileName(p, m.type), m.blob); };
  if ($('#pt')) $('#pt').onclick = () => {
    modal(`<h2>להזיז את הפוסט</h2><form class="form" id="mvF"><label>מתי<input type="datetime-local" name="when" required value="${localISO(new Date(x.when))}"></label><button class="btn primary big">לשמור</button></form>`);
    $('#mvF').onsubmit = e => { e.preventDefault(); x.when = new Date(e.target.when.value).toISOString(); if (x.status !== 'posted') x.status = 'scheduled'; x.error = ''; save(); closeModal(); App.route(); };
  };
  if ($('#pr')) $('#pr').onclick = () => { x.status = 'scheduled'; x.error = ''; const n = new Date(); if (new Date(x.when) < n) x.when = n.toISOString(); save(); closeModal(); toast('ינסה שוב בשעה העגולה הקרובה'); App.route(); };
  if ($('#pd')) $('#pd').onclick = () => { x.status = 'posted'; if (p.id) p.status = 'posted'; const rq = S.state.requests.find(q => q.id === x.requestId); if (rq) setRequestStatus(rq, 'posted'); save(); closeModal(); App.route(); };
  $('#px').onclick = () => { S.state.posts = S.state.posts.filter(y => y.id !== x.id); S.save(); Cloud.del('posts', x.id); closeModal(); App.route(); };
}
function fileName(p, type) { return (p.title || 'video').replace(/[\\/:*?"<>|]/g, '').slice(0, 40) + (type && type.includes('mp4') ? '.mp4' : '.webm'); }

// ---------- DM ולידים ----------
VIEWS.dm = v => {
  const st = S.state;
  v.innerHTML = `<header class="page-h"><h1>תגובות ולידים</h1><p class="muted">מי שמגיבה במילת המפתח מקבלת תשובה אוטומטית ונכנסת לרשימת הלידים. אפשר לבדוק כל מילה כאן לפני שהיא עולה לאוויר.</p></header>
    <section class="band two">
      <div class="card"><div class="card-h"><h3>מילות מפתח</h3><button class="btn sm" id="addRule">${ic('plus')}מילה</button></div>
        ${st.rules.length ? `<ul class="rules">${st.rules.map(r => `<li><label class="switch"><input type="checkbox" data-tog="${r.id}" ${r.active ? 'checked' : ''}><span></span></label><div><b>${esc(r.keyword)}</b><span class="muted">${esc(r.reply)}${r.link ? ' · ' + esc(r.link) : ''}</span></div><span class="num">${r.hits}</span><button class="icon-btn" data-delrule="${r.id}" aria-label="מחיקה">${ic('x')}</button></li>`).join('')}</ul>` : `<p class="empty">אין מילות מפתח. מוסיפים כאן או בזמן תזמון פוסט.</p>`}
      </div>
      <div class="card"><h3>בדיקה: תגובה מדומה</h3><p class="muted sm">כותבים תגובה כאילו עוקב הגיב, ורואים אם יוצאת הודעה.</p>
        <form class="form" id="sim"><div class="grid2"><label>מי מגיבה<input name="handle" dir="ltr" value="dana.k"></label><label>התגובה<input name="text" value="${esc(st.rules[0] ? st.rules[0].keyword + ' בבקשה' : 'מדריך')}"></label></div><button class="btn">לשלוח תגובה</button></form>
        <div id="simOut"></div></div>
    </section>
    <section class="band"><div class="card"><div class="card-h"><h3>לידים (${st.leads.filter(l => l.status === 'sent').length})</h3><div class="row"><button class="btn sm" id="csv">${ic('down')}CSV</button></div></div>
      ${st.leads.length ? `<table class="stack"><thead><tr><th>משתמש</th><th>תגובה</th><th>מילה</th><th>מתי</th><th>סטטוס</th></tr></thead><tbody>${st.leads.slice(0, 200).map(l => `<tr><td dir="ltr">@${esc(l.handle)}</td><td>${esc(l.text)}</td><td>${esc((st.rules.find(r => r.id === l.ruleId) || {}).keyword || '—')}</td><td>${new Date(l.at).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td>${l.status === 'sent' ? '<span class="chip ok">DM נשלח</span>' : '<span class="chip">בלי התאמה</span>'}</td></tr>`).join('')}</tbody></table>` : `<p class="empty">כשעוקבות יגיבו במילת מפתח, הן יופיעו כאן.</p>`}
    </div></section>
    <section class="band"><div class="card"><h3>מה קורה בפועל עם תגובות</h3>
      <div class="conn">
        <div class="conn-i">${ic('check')}<div><b>תשובה בתגובה, אוטומטית</b><span class="muted sm">כל שעה עוברים על התגובות לפוסטים של השבועיים האחרונים. מי שכתבה את מילת המפתח מקבלת תשובה מתחת לתגובה שלה, ונכנסת לרשימה כאן.</span></div></div>
        <div class="conn-i">${ic('dm')}<div><b>הודעה פרטית</b><span class="muted sm">אינסטגרם מאפשרת לשלוח הודעה פרטית אוטומטית למי שהגיבה רק דרך אפליקציית Meta של העסק עצמו. עד שהיא מחוברת, התשובה בתגובה מזמינה אותה לשלוח הודעה, ומי שכותבת בפרטי מקבלת את הקישור אוטומטית.</span></div></div>
      </div>
      <details style="margin-top:14px"><summary class="muted sm">חיבור לאוטומציה חיצונית (מתקדם)</summary>
      <form class="form" id="hookF" style="margin-top:10px"><label>כתובת webhook לפוסטים שהגיע זמנם<input name="webhook" type="url" dir="ltr" value="${esc(st.settings.webhook)}" placeholder="https://…/webhook/…"></label><div class="row"><button class="btn">לשמור</button><button type="button" class="btn ghost" id="rulesJson">${ic('copy')}להעתיק מילים כ-JSON</button></div></form></details>
    </div></section>`;
  $('#addRule').onclick = () => {
    modal(`<h2>מילת מפתח</h2><form class="form" id="fr2"><label>המילה<input name="keyword" required placeholder="מדריך"></label><label>ההודעה<textarea name="reply" rows="3" required>היי! הנה מה שביקשת 👇</textarea></label><label>קישור<input name="link" type="url" dir="ltr"></label><button class="btn primary big">לשמור</button></form>`);
    $('#fr2').onsubmit = e => { e.preventDefault(); upsertRule(Object.fromEntries(new FormData(e.target))); closeModal(); App.route(); };
  };
  $$('[data-tog]', v).forEach(c => c.onchange = () => { const r = st.rules.find(x => x.id === c.dataset.tog); r.active = c.checked; S.save(); Cloud.put('rules', r); });
  $$('[data-delrule]', v).forEach(b => b.onclick = () => { st.rules = st.rules.filter(r => r.id !== b.dataset.delrule); S.save(); Cloud.del('rules', b.dataset.delrule); App.route(); });
  $('#sim').onsubmit = e => {
    e.preventDefault(); const l = handleComment(Object.fromEntries(new FormData(e.target)));
    $('#simOut').innerHTML = `<div class="dm-sim"><div class="c"><b dir="ltr">@${esc(l.handle)}</b> ${esc(l.text)}</div>${l.dm ? `<div class="d">${fmtMsg(l.dm)}<span>${ic('check')} נשלח אוטומטית</span></div>` : '<p class="muted">אין מילת מפתח מתאימה, לא נשלחה הודעה.</p>'}</div>`;
    setTimeout(() => { if (App.view === 'dm') { const keep = $('#simOut').innerHTML; App.route(); $('#simOut').innerHTML = keep; } }, 900);
  };
  $('#csv').onclick = () => { const rows = [['handle', 'comment', 'keyword', 'time', 'status']].concat(st.leads.map(l => [l.handle, l.text, (st.rules.find(r => r.id === l.ruleId) || {}).keyword || '', new Date(l.at).toISOString(), l.status])); const csv = '﻿' + rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n'); saveFile('leads.csv', new Blob([csv], { type: 'text/csv' })); };
  $('#hookF').onsubmit = e => { e.preventDefault(); const w = e.target.webhook.value.trim(); if (w && !/^https:\/\//.test(w)) return toast('הכתובת צריכה להתחיל ב-https://'); st.settings.webhook = w; S.save(); toast('נשמר'); };
  $('#rulesJson').onclick = () => copyText(JSON.stringify(st.rules.filter(r => r.active).map(r => ({ keyword: r.keyword, reply: r.reply, link: r.link })), null, 2));
};

// ---------- הגדרות ----------
VIEWS.prefs = v => {
  const st = S.state; const p = st.profile;
  v.innerHTML = `<header class="page-h"><h1>הגדרות</h1></header>
    <section class="band two">
      <form class="card form" id="fpf"><h3>פרופיל</h3>
        <label>שם<input name="name" value="${esc(p.name)}"></label><label>שם משתמש<input name="handle" dir="ltr" value="${esc(p.handle)}"></label><label>נישה<input name="niche" value="${esc(p.niche)}"></label>
        <label>מראה<select name="theme"><option value="">לפי המכשיר</option><option value="light" ${st.settings.theme === 'light' ? 'selected' : ''}>בהיר</option><option value="dark" ${st.settings.theme === 'dark' ? 'selected' : ''}>כהה</option></select></label><button class="btn primary">לשמור</button></form>
      <form class="card form" id="fcl"><h3>חיבור לשרת הסטודיו</h3>
        <p class="muted">מצב: <b>${Cloud.on() ? (Cloud.status === 'err' ? 'השרת לא עונה (' + esc(Cloud.error) + ')' : 'מחובר ומסונכרן') : 'מצב הדגמה, הכל רק בדפדפן הזה'}</b>. החיבור שומר בקשות, פוסטים, מילות מפתח ולידים בשרת, ככה הפרסום האוטומטי עובד גם כשהאפליקציה סגורה.</p>
        <label>קוד הסטודיו<input name="studioKey" dir="ltr" autocomplete="off" value="${esc(st.settings.studioKey)}" inputmode="numeric" placeholder="••••••"></label>
        <div class="row wrap"><button class="btn primary">${Cloud.on() ? 'לעדכן' : 'להתחבר'}</button>${Cloud.on() ? '<button type="button" class="btn ghost" id="clOff">להתנתק</button>' : ''}</div></form>
      <form class="card form" id="fai"><h3>הסוכן</h3>
        <p class="muted">מצב: <b>${{ claude: 'מחובר ל-Claude דרך claude.ai', key: 'מחובר במפתח API', off: 'לא מחובר' }[AI.mode()]}</b>. בתוך claude.ai הוא משתמש ב-Claude שלך בלי מפתח. מחוץ לשם צריך מפתח API של Anthropic, שנשמר רק בדפדפן הזה.</p>
        <label>מפתח API<input name="apiKey" type="password" dir="ltr" value="${esc(st.settings.apiKey)}" autocomplete="off" placeholder="sk-ant-…"></label>
        <label>מודל<select name="model">${['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5'].map(m => `<option ${st.settings.model === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
        <button class="btn primary">לשמור</button></form>
      <div class="card form"><h3>ייצוא וידאו</h3><label>רזולוציה<select id="res"><option value="720" ${st.settings.res == 720 ? 'selected' : ''}>720×1280 (מהיר)</option><option value="1080" ${st.settings.res == 1080 ? 'selected' : ''}>1080×1920</option></select></label><p class="muted sm">הרינדור רץ על המחשב שלך, בזמן אמת. סרטון של 30 שניות לוקח 30 שניות.</p></div>
      <div class="card form"><h3>הנתונים שלך</h3><p class="muted sm">הכל נשמר בדפדפן הזה בלבד. גיבוי כולל יוצרים, תסריטים, גזרות, לוח וחוקים (בלי קבצי הווידאו).</p>
        <div class="row wrap"><button class="btn" id="exp">${ic('down')}גיבוי</button><label class="btn">שחזור<input type="file" id="imp" accept="application/json" hidden></label><button class="btn ghost" id="wipe">${ic('trash')}איפוס</button></div></div>
    </section>`;
  $('#fpf').onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); st.settings.theme = d.theme; delete d.theme; Object.assign(p, d); p.handle = p.handle.replace(/^@/, ''); S.save(); applyTheme(); Cloud.put('profile', { id: 'profile', name: p.name, handle: p.handle, niche: p.niche }); toast('נשמר'); };
  $('#fcl').onsubmit = async e => { e.preventDefault(); const k = e.target.studioKey.value.trim(); if (!k) return toast('הכניסי קוד'); const b = e.target.querySelector('.btn'); b.classList.add('pending'); try { await Cloud.connect(k); toast('מחובר ומסונכרן'); App.refreshAIBadge(); App.route(); } catch (err) { toast(/שגוי/.test(err.message) ? 'הקוד לא נכון' : 'השרת לא ענה: ' + err.message, 4000); } b.classList.remove('pending'); };
  if ($('#clOff')) $('#clOff').onclick = () => { st.settings.studioKey = ''; Cloud.status = 'off'; S.save(); App.refreshAIBadge(); App.route(); };
  $('#fai').onsubmit = e => { e.preventDefault(); Object.assign(st.settings, Object.fromEntries(new FormData(e.target))); S.save(); App.refreshAIBadge(); toast('נשמר'); App.route(); };
  $('#res').onchange = e => { st.settings.res = +e.target.value; S.save(); };
  $('#exp').onclick = () => { const d = JSON.parse(JSON.stringify(st)); d.settings.apiKey = ''; d.settings.studioKey = ''; saveFile('pnina-reels-backup.json', new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' })); };
  $('#imp').onchange = async e => { try { const d = JSON.parse(await e.target.files[0].text()); const key = st.settings.apiKey; S.state = Object.assign(DEFAULT_STATE(), d); S.state.settings.apiKey = key; S.save(); toast('שוחזר'); App.start(); } catch (err) { toast('הקובץ לא תקין'); } };
  $('#wipe').onclick = () => { modal(`<h2>לאפס הכל?</h2><p>כל היוצרים, התסריטים, הפרויקטים, הלוח והלידים יימחקו מהדפדפן הזה. אי אפשר לבטל.</p><div class="row"><button class="btn danger" id="yes">למחוק הכל</button><button class="btn" data-close>ביטול</button></div>`); $('#yes').onclick = () => { try { localStorage.removeItem(KEY); indexedDB.deleteDatabase('gizra-media'); } catch (e) {} S.state = DEFAULT_STATE(); S.mem.clear(); closeModal(); App.start(); }; };
};
