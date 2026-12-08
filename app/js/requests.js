// בקשות עריכה: צילום בדרייב -> בקשה עם גזרה והנחיות -> סרטון ערוך לאישור -> תזמון אוטומטי
VIEWS.requests = v => {
  const st = S.state;
  const order = { ready: 0, fix: 1, new: 2, editing: 3, scheduled: 4, posted: 5 };
  const list = st.requests.slice().sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || (b.created || 0) - (a.created || 0));
  v.innerHTML = `<header class="page-h row-h"><div><h1>בקשות עריכה</h1><p class="muted">שמים את הצילומים בתיקיית "לעריכה" בדרייב ושולחים כאן מה רוצים. הסרטון הערוך נכנס לתיקיית "מוכנים", מופיע כאן לאישור, ואחרי האישור עולה לבד לאינסטגרם ולטיקטוק.</p><div class="row wrap"><a class="btn sm" href="${DRIVE_FOLDERS.todo}" target="_blank" rel="noopener">${ic('link')}תיקיית לעריכה</a><a class="btn sm ghost" href="${DRIVE_FOLDERS.ready}" target="_blank" rel="noopener">${ic('link')}תיקיית מוכנים</a></div></div><button class="btn rasp" data-newreq>${ic('plus')}בקשה חדשה</button></header>
    ${Cloud.on() ? '' : `<div class="notice">${ic('cloud')}<div><b>מצב הדגמה.</b> הבקשות נשמרות רק בדפדפן הזה ולא מגיעות לעריכה. כדי לשלוח באמת, מכניסים את קוד הסטודיו ב<a href="#prefs">הגדרות</a>.</div></div>`}
    <div class="steps-legend">${REQ_STEPS.map(([, l], i) => `<span>${i + 1}. ${l}</span>`).join('')}</div>
    ${list.length ? `<div class="req-grid">${list.map(reqCard).join('')}</div>` : `<div class="empty big"><p><b>עוד אין בקשות.</b></p><p>מצלמים, מעלים לדרייב, ושולחים מכאן. אפשר כמה קבצים בבקשה אחת.</p><button class="btn rasp" data-newreq>${ic('plus')}בקשה ראשונה</button></div>`}`;
  $$('[data-newreq]', v).forEach(b => b.onclick = () => requestEditor());
  const byId = id => st.requests.find(r => r.id === id);
  $$('[data-redit]', v).forEach(b => b.onclick = () => requestEditor(byId(b.dataset.redit)));
  $$('[data-rapprove]', v).forEach(b => b.onclick = () => approveRequest(byId(b.dataset.rapprove)));
  $$('[data-rfix]', v).forEach(b => b.onclick = () => fixRequest(byId(b.dataset.rfix)));
  $$('[data-rout]', v).forEach(b => b.onclick = () => addOutput(byId(b.dataset.rout)));
  $$('[data-rdel]', v).forEach(b => b.onclick = () => {
    const r = byId(b.dataset.rdel);
    modal(`<h2>למחוק את הבקשה?</h2><p>"${esc(r.title)}" תימחק מהרשימה. הקבצים בדרייב לא נמחקים.</p><div class="row"><button class="btn danger" id="yes">למחוק</button><button class="btn" data-close>ביטול</button></div>`);
    $('#yes').onclick = () => { st.requests = st.requests.filter(x => x.id !== r.id); S.save(); Cloud.del('requests', r.id); closeModal(); App.route(); };
  });
};

function reqCard(r) {
  const idx = Math.max(0, REQ_STEPS.findIndex(s => s[0] === (r.status === 'fix' ? 'editing' : r.status)));
  const thumbId = driveId(r.outputUrl || '') || driveId((r.links || [])[0] || '');
  const thumb = thumbId ? `style="background-image:url('https://drive.google.com/thumbnail?id=${encodeURIComponent(thumbId)}&sz=w200')"` : '';
  const last = (r.history || []).slice(-1)[0];
  let actions = '';
  if (r.status === 'ready') actions = `<button class="btn rasp sm" data-rapprove="${r.id}">${ic('check')}לאשר ולתזמן</button>${r.outputUrl ? `<a class="btn sm" href="${esc(driveView(r.outputUrl))}" target="_blank" rel="noopener">${ic('eye')}לצפות</a>` : ''}<button class="btn sm ghost" data-rfix="${r.id}">לבקש תיקון</button>`;
  else if (['new', 'editing', 'fix'].includes(r.status)) actions = `<button class="btn sm" data-redit="${r.id}">לעדכן</button><button class="btn sm ghost" data-rout="${r.id}">${ic('link')}יש סרטון ערוך</button>`;
  else if (r.outputUrl) actions = `<a class="btn sm" href="${esc(driveView(r.outputUrl))}" target="_blank" rel="noopener">${ic('eye')}לצפות</a>`;
  const post = S.state.posts.find(p => p.requestId === r.id);
  return `<article class="req ${r.status === 'ready' ? 'ready' : ''}">
    <div class="req-top"><div class="req-thumb" ${thumb}>${thumb ? '' : ic('requests')}</div>
      <div><h3>${esc(r.title)}</h3><div class="req-meta"><span>${esc(kitById(r.kitId).name)}</span>${r.code ? `<span dir="ltr">#${esc(r.code)}</span>` : ''}${(r.links || []).length ? `<span>${(r.links || []).length} ${(r.links || []).length === 1 ? 'קובץ' : 'קבצים'}</span>` : r.fromDrive ? '<span>מתיקיית מוכנים</span>' : '<span>בתיקיית לעריכה</span>'}${post ? `<span>${fmtWhen(post.when)}</span>` : r.when ? `<span>רצוי: ${fmtWhen(r.when)}</span>` : ''}</div><div style="margin-top:6px">${reqChip(r.status)}</div></div></div>
    <div class="req-steps" aria-label="שלב ${idx + 1} מתוך ${REQ_STEPS.length}">${REQ_STEPS.map((s, i) => `<i class="${i < idx ? 'on' : i === idx ? 'cur' : ''}"></i>`).join('')}</div>
    ${last && last.note ? `<p class="req-note">${esc(last.note)}</p>` : r.notes && r.status !== 'posted' ? `<p class="req-note">${esc(r.notes).slice(0, 160)}</p>` : ''}
    <div class="req-foot"><div class="row wrap">${actions}</div><button class="icon-btn" data-rdel="${r.id}" aria-label="מחיקת הבקשה">${ic('trash')}</button></div>
  </article>`;
}

function requestEditor(r) {
  const st = S.state; const isNew = !r;
  r = r || { title: '', links: [], kitId: 'p01', notes: '', when: '', platforms: ['instagram', 'tiktok'], caption: '', keyword: '', dm: 'היי! שמחה שהגבת, הנה מה שביקשת 👇', link: '' };
  const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(19, 0, 0, 0);
  const sh = modal(`<h2>${isNew ? 'בקשת עריכה חדשה' : 'עדכון הבקשה'}</h2>
    <form class="form" id="rqF">
      <label>על מה הריל<input name="title" required value="${esc(r.title)}" placeholder="3 טעויות בסקוואט"></label>
      <div class="notice soft">${ic('requests')}<div>שימי את הצילומים בתיקיית <a href="${DRIVE_FOLDERS.todo}" target="_blank" rel="noopener"><b>לעריכה</b></a> בדרייב. אם יש כמה צילומים שם, אפשר להדביק כאן קישורים כדי שיהיה ברור איזה שייך לבקשה הזו.</div></div>
      <label>קישורים לצילומים (לא חובה) <small>אחד בכל שורה</small>
        <textarea name="links" rows="2" dir="ltr" placeholder="https://drive.google.com/file/d/…">${esc((r.links || []).join('\n'))}</textarea></label>
      <div class="lbl">גזרה<div class="kit-pick" id="kpick">${allKits().map(k => `<label><input type="radio" name="kitId" value="${k.id}" ${r.kitId === k.id ? 'checked' : ''}><canvas width="135" height="240" data-k="${k.id}" aria-hidden="true"></canvas>${esc(k.name.replace('פנינה · ', ''))}</label>`).join('')}</div></div>
      <label>מה חשוב בעריכה <small>מה לחתוך, מה להדגיש, מוזיקה, אורך</small><textarea name="notes" rows="3" placeholder="להתחיל מהמשפט השני, לשים את מילת המפתח על המסך בסוף">${esc(r.notes)}</textarea></label>
      ${st.scripts.length ? `<label>תסריט (לא חובה)<select name="scriptId"><option value="">בלי</option>${st.scripts.map(s => `<option value="${s.id}" ${r.scriptId === s.id ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}</select></label>` : ''}
      <div class="grid2"><label>מתי לפרסם<input type="datetime-local" name="when" value="${r.when ? localISO(new Date(r.when)) : localISO(d)}"></label>
        <fieldset><legend>איפה</legend><label class="chk"><input type="checkbox" name="platforms" value="instagram" ${(r.platforms || []).includes('instagram') ? 'checked' : ''}>אינסטגרם</label><label class="chk"><input type="checkbox" name="platforms" value="tiktok" ${(r.platforms || []).includes('tiktok') ? 'checked' : ''}>טיקטוק</label></fieldset></div>
      <label>כיתוב לפוסט<textarea name="caption" rows="3" placeholder="אפשר להשאיר ריק, ונכתוב לפי הסרטון">${esc(r.caption)}</textarea></label>
      <div class="grid2"><label>מילת מפתח לתגובות<input name="keyword" value="${esc(r.keyword)}" placeholder="תוכנית"></label><label>קישור בהודעה<input name="link" type="url" dir="ltr" value="${esc(r.link)}" placeholder="https://"></label></div>
      <label>ההודעה למי שמגיבה<textarea name="dm" rows="2">${esc(r.dm)}</textarea></label>
      <button class="btn rasp big">${isNew ? 'לשלוח לעריכה' : 'לשמור'}</button>
    </form>`, { wide: true });
  // תצוגה קטנה של כל גזרה
  $$('canvas[data-k]', sh).forEach(cv => { try { const e = new Engine(cv, { demo: true }); e.p = demoProject(kitById(cv.dataset.k)); e.draw(1.7); DEMO_READY.then(() => e.draw(1.7)); } catch (err) {} });
  const F = $('#rqF');
  if (F.scriptId) F.scriptId.onchange = () => { const s = st.scripts.find(x => x.id === F.scriptId.value); if (s) { if (!F.title.value) F.title.value = s.title; if (!F.keyword.value) F.keyword.value = s.keyword || ''; if (!F.caption.value) F.caption.value = [s.hook, s.cta].filter(Boolean).join('\n'); } };
  F.onsubmit = e => {
    e.preventDefault(); const f = new FormData(F);
    const links = String(f.get('links') || '').split(/\s+/).map(x => x.trim()).filter(x => /^https?:\/\//.test(x));
    const plats = f.getAll('platforms'); if (!plats.length) return toast('בחרי אינסטגרם, טיקטוק או שניהם');
    const when = f.get('when') ? new Date(f.get('when')).toISOString() : '';
    const data = { title: String(f.get('title')).trim(), links, kitId: f.get('kitId') || 'p01', notes: f.get('notes'), scriptId: f.get('scriptId') || null, when, platforms: plats, caption: f.get('caption'), keyword: String(f.get('keyword') || '').trim(), link: f.get('link'), dm: f.get('dm') };
    if (!isNew) data.id = r.id;
    const saved = saveRequest(data);
    if (isNew) (saved.history = saved.history || []).push({ at: Date.now(), status: 'new', note: '' });
    closeModal(); toast(isNew ? (Cloud.on() ? 'נשלח לעריכה. הסרטון יחזור לכאן לאישור' : 'נשמר (מצב הדגמה)') : 'עודכן');
    App.go('requests');
  };
}

function approveRequest(r) {
  const when = r.when && new Date(r.when) > new Date() ? new Date(r.when) : (() => { const d = new Date(); d.setHours(d.getHours() + 2, 0, 0, 0); return d; })();
  modal(`<h2>לאשר ולתזמן</h2><p class="muted">הסרטון יעלה לבד בזמן שבחרת${Cloud.on() ? '' : '. במצב הדגמה הוא רק נכנס ללוח'}.</p>
    <form class="form" id="apF">
      <div class="grid2"><label>מתי<input type="datetime-local" name="when" required value="${localISO(when)}"></label>
      <fieldset><legend>איפה</legend><label class="chk"><input type="checkbox" name="platforms" value="instagram" ${(r.platforms || ['instagram']).includes('instagram') ? 'checked' : ''}>אינסטגרם</label><label class="chk"><input type="checkbox" name="platforms" value="tiktok" ${(r.platforms || []).includes('tiktok') ? 'checked' : ''}>טיקטוק</label></fieldset></div>
      <label>כיתוב<textarea name="caption" rows="4">${esc(r.caption || '')}</textarea></label>
      <div class="grid2"><label>מילת מפתח לתגובות<input name="keyword" value="${esc(r.keyword || '')}"></label><label>קישור בהודעה<input name="link" type="url" dir="ltr" value="${esc(r.link || '')}"></label></div>
      <button class="btn rasp big">${ic('check')}מאשרת, לתזמן</button></form>`);
  $('#apF').onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target);
    if (new Date(f.get('when')) < new Date(Date.now() - 6e4)) return toast('הזמן שבחרת כבר עבר');
    const plats = f.getAll('platforms'); if (!plats.length) return toast('בחרי לפחות פלטפורמה אחת');
    schedulePost({ videoUrl: r.outputUrl, title: r.title, when: f.get('when'), platforms: plats, caption: f.get('caption'), keyword: String(f.get('keyword') || '').trim(), dm: r.dm, link: f.get('link'), requestId: r.id });
    setRequestStatus(r, 'scheduled', 'אושר ותוזמן ל-' + fmtWhen(f.get('when')));
    closeModal(); toast('מתוזמן. הוא יעלה לבד'); App.route();
  };
}
function fixRequest(r) {
  modal(`<h2>מה לתקן?</h2><form class="form" id="fxF"><label>הערות לעורך<textarea name="note" rows="4" required placeholder="הכתוביות מהר מדי בהתחלה, ולהוריד את השקט בשנייה 12"></textarea></label><button class="btn primary big">לשלוח לתיקון</button></form>`);
  $('#fxF').onsubmit = e => { e.preventDefault(); setRequestStatus(r, 'fix', e.target.note.value.trim()); closeModal(); toast('נשלח לתיקון'); App.route(); };
}
function addOutput(r) {
  modal(`<h2>סרטון ערוך</h2><p class="muted">בדרך כלל זה קורה לבד: כשהסרטון נכנס לתיקיית "מוכנים" הבקשה עוברת למוכן לאישור. אפשר גם להדביק כאן קישור דרייב לסרטון הסופי.</p>
    <form class="form" id="ouF"><label>קישור לסרטון<input name="url" type="url" dir="ltr" required placeholder="https://drive.google.com/file/d/…" value="${esc(r.outputUrl || '')}"></label><button class="btn primary big">לשמור</button></form>`);
  $('#ouF').onsubmit = e => { e.preventDefault(); r.outputUrl = e.target.url.value.trim(); setRequestStatus(r, 'ready', 'הסרטון הערוך מוכן'); closeModal(); App.route(); };
}
