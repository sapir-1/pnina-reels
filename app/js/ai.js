// הסוכן: Claude דרך claude.ai (כשהדף רץ שם) או מפתח API של המשתמש. כלים = פעולות אמיתיות באפליקציה.
const AI = {
  sample: null, ready: false,
  init() {
    try {
      if (window.claude && window.claude.use) window.claude.use('sample').then(s => { this.sample = s; this.ready = true; App.refreshAIBadge(); }).catch(() => {});
    } catch (e) {}
  },
  mode() { return this.sample ? 'claude' : S.state.settings.apiKey ? 'key' : 'off'; },
  system() {
    const p = S.state.profile;
    return `את/ה הסוכן של חדר העריכה של פנינה: סטודיו אימוני כוח ופילאטיס לנשים. האפליקציה הופכת צילום של פנינה לריל ערוך לפי "גזרה" (תבנית עריכה), שולחת בקשות עריכה לצוות (קבצים מהדרייב), מתזמנת לאינסטגרם ולטיקטוק ושולחת DM למי שמגיבה במילת מפתח. פנינה מדברת חם, ישיר וחזק, בלשון נקבה לקהל של נשים.
המשתמש: ${p.name || 'לא ידוע'}, @${p.handle || '?'}, נישה: ${p.niche || 'עוד לא הוגדרה'}.
התהליך שלך, שלב אחרי שלב (אל תדלג, ותשאל רק מה שחסר):
1 להבין את הנישה והמטרה של השבוע.
2 יוצרים: לשמור 3-6 יוצרים בנישה עם add_creator. אין לך גישה לאינטרנט או לאינסטגרם: אם המשתמש לא נתן שמות ומספרים, הצע שמות סוגים ובקש ממנו להדביק שם משתמש ועוקבים. לעולם אל תמציא מספרי עוקבים או צפיות ואל תציג ניחוש כעובדה.
3 ריילים מנצחים: לשמור ריילים עם add_reel (המשתמש נותן צפיות והוק). get_top_reels מחזיר את המכפילים. הסבר למה ההוק עבד.
4 תסריט: save_script עם הוק (עד 3 שניות, חד), גוף קצר, קריאה לפעולה עם מילת מפתח בתגובות. עברית מדוברת, בלי קלישאות ובלי אימוג׳ים.
5 צילום: הסבר מה לצלם לפי הגזרה (choose_kit מחזיר מה להביא) ושלח את המשתמש למסך הצילום/סטודיו.
6 גזרה: list_kits ואז choose_kit עם נימוק קצר.
7 רינדור: המשתמש לוחץ "ייצוא" בסטודיו. אחר כך schedule_post עם מילת מפתח והודעת DM.
אפשר גם create_kit כשהמשתמש מתאר ריל שהוא אוהב.
כשפנינה רוצה שמישהו יערוך בשבילה מקבצים בדרייב, השתמש ב-request_edit. תשובות קצרות, בעברית, בלשון נקבה כשפונים לפנינה. אחרי כל כלי, אמור במשפט מה נשמר.`;
  },
  tools() {
    const T = (name, description, props, required, fn) => ({ name, description, inputSchema: { type: 'object', properties: props, required }, execute: async inp => { try { const r = await fn(inp || {}); App.afterAgentAction(); return r; } catch (e) { return { error: String(e.message || e) }; } } });
    const str = d => ({ type: 'string', description: d }), num = d => ({ type: 'number', description: d });
    return [
      T('get_state', 'מצב נוכחי: פרופיל, יוצרים, ריילים, תסריטים, פרויקטים, פוסטים מתוזמנים, חוקי DM', {}, [], () => ({
        profile: S.state.profile, creators: S.state.creators.map(c => ({ handle: c.handle, followers: c.followers, niche: c.niche })),
        reels: S.state.reels.length, scripts: S.state.scripts.slice(0, 5).map(s => ({ id: s.id, title: s.title })),
        projects: S.state.projects.slice(0, 5).map(p => ({ id: p.id, title: p.title, kit: kitById(p.kitId).name, status: p.status, hasFootage: !!(p.media.main || p.media.voice || p.media.green || p.media.broll.length) })),
        posts: S.state.posts.map(x => ({ when: x.when, status: x.status })), dmRules: S.state.rules.map(r => ({ keyword: r.keyword, hits: r.hits }))
      })),
      T('set_profile', 'עדכון נישה / שם / שם משתמש של המשתמש', { niche: str('נישה'), name: str('שם'), handle: str('שם משתמש') }, [], i => { Object.keys(i).forEach(k => i[k] && (S.state.profile[k] = String(i[k]).replace(/^@/, ''))); S.save(); return { ok: true }; }),
      T('add_creator', 'שמירת יוצר להשראה', { handle: str('שם משתמש'), name: str('שם תצוגה'), followers: str('עוקבים, למשל 87.2K'), platform: str('instagram או tiktok'), niche: str('נישה') }, ['handle'], i => { const c = addCreator(i); return { ok: true, id: c.id }; }),
      T('add_reel', 'שמירת ריל של יוצר עם הצפיות וההוק שלו', { creator: str('שם משתמש של היוצר'), views: str('צפיות, למשל 1.1M'), hook: str('המשפט הראשון בריל'), topic: str('נושא'), url: str('קישור') }, ['creator', 'views'], i => { const r = addReel(i); return { ok: true, id: r.id, outlier: +outlier(r).toFixed(1) }; }),
      T('get_top_reels', 'הריילים עם המכפיל הכי גבוה (צפיות ביחס לרגיל של היוצר)', { limit: num('כמה') }, [], i => S.state.reels.map(r => ({ id: r.id, creator: (S.state.creators.find(c => c.id === r.creatorId) || {}).handle, views: r.views, hook: r.hook, topic: r.topic, outlier: +outlier(r).toFixed(1) })).sort((a, b) => b.outlier - a.outlier).slice(0, i.limit || 5)),
      T('save_script', 'שמירת תסריט ופתיחת פרויקט וידאו ממנו', { title: str('כותרת קצרה'), hook: str('הוק'), body: str('גוף'), cta: str('קריאה לפעולה'), keyword: str('מילת מפתח לתגובות'), reelId: str('ריל מקור, אם יש') }, ['hook', 'body', 'cta'], i => { const s = saveScript(i); const p = newProject({ scriptId: s.id }); return { ok: true, scriptId: s.id, projectId: p.id }; }),
      T('request_edit', 'שליחת בקשת עריכה: קישורי דרייב לצילומים, גזרה, הנחיות ותזמון רצוי', { title: str('כותרת'), links: str('קישורי דרייב, אחד בכל שורה'), kitId: str('מזהה גזרה'), notes: str('מה לעשות בעריכה'), when: str('מתי לפרסם, ISO'), caption: str('כיתוב'), keyword: str('מילת מפתח ל-DM') }, ['links'], i => { const r = saveRequest({ title: i.title || 'ריל חדש', links: String(i.links || '').split(/\s+/).filter(Boolean), kitId: kitById(i.kitId).id, notes: i.notes || '', when: i.when || '', caption: i.caption || '', keyword: i.keyword || '', platforms: ['instagram', 'tiktok'] }); return { ok: true, id: r.id }; }),
      T('list_kits', 'כל הגזרות ומה צריך להביא לכל אחת', {}, [], () => allKits().map(k => ({ id: k.id, name: k.name, bring: k.bring, layout: LAYOUTS[k.layout] }))),
      T('choose_kit', 'בחירת גזרה לפרויקט', { kitId: str('מזהה גזרה'), projectId: str('פרויקט, ברירת מחדל הפעיל') }, ['kitId'], i => { const p = proj(i.projectId) || newProject({}); p.kitId = kitById(i.kitId).id; S.save(); return { ok: true, project: p.id, bring: kitById(p.kitId).bring }; }),
      T('create_kit', 'יצירת גזרה חדשה מתיאור של ריל שהמשתמש אוהב', { name: str('שם'), base: str('מזהה גזרה בסיס'), captionStyle: str('pop|line|karaoke|serif|hand|none'), font: str('heavy|round|serif|hand|clean|poster|plex'), accent: str('צבע הדגשה hex'), color: str('צבע כתוביות hex'), y: num('גובה כתוביות 0-1'), chunk: num('מילים בשורה'), effects: { type: 'array', items: { type: 'string' }, description: 'zoomPunch progress grain letterbox vignette flip shapes keyword hookTitle dateStamp' } }, ['name'], i => { const k = makeCustomKit(i); return { ok: true, id: k.id }; }),
      T('schedule_post', 'תזמון פוסט לאינסטגרם/טיקטוק עם DM אוטומטי', { projectId: str('פרויקט'), when: str('YYYY-MM-DDTHH:MM שעון מקומי'), caption: str('כיתוב'), platforms: { type: 'array', items: { type: 'string' } }, keyword: str('מילת מפתח'), dm: str('הודעת DM'), link: str('קישור בהודעה') }, ['when'], i => { const p = proj(i.projectId); if (!p) throw new Error('אין פרויקט'); const t = schedulePost({ ...i, projectId: p.id }); return { ok: true, id: t.id }; }),
      T('create_dm_rule', 'חוק DM: מי שמגיב במילה מקבל הודעה', { keyword: str('מילה'), reply: str('הודעה'), link: str('קישור') }, ['keyword', 'reply'], i => { const r = upsertRule(i); return { ok: true, id: r.id }; })
    ];
  },
  async chat(history, onText) {
    const mode = this.mode();
    if (mode === 'claude') {
      const msgs = history.map(m => ({ role: m.role, content: m.content }));
      msgs[0] = { role: 'user', content: this.system() + '\n\n---\n' + msgs[0].content };
      const r = await this.sample(msgs, { tools: this.tools(), onText: ({ text }) => onText(text), cache: false });
      return r.text;
    }
    if (mode === 'key') return this.apiChat(history, onText);
    throw new Error('off');
  },
  async apiChat(history, onText) {
    const tools = this.tools(); const msgs = history.map(m => ({ role: m.role, content: m.content }));
    for (let round = 0; round < 8; round++) {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': S.state.settings.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model: S.state.settings.model || 'claude-sonnet-5-5', max_tokens: 2000, system: this.system(), messages: msgs, tools: tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema })) })
      });
      const j = await res.json();
      if (!res.ok) throw new Error((j.error && j.error.message) || ('שגיאה ' + res.status));
      const text = j.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
      if (text) onText(text);
      msgs.push({ role: 'assistant', content: j.content });
      if (j.stop_reason !== 'tool_use') return text;
      const results = [];
      for (const b of j.content.filter(b => b.type === 'tool_use')) {
        const t = tools.find(x => x.name === b.name); const out = t ? await t.execute(b.input) : { error: 'unknown tool' };
        results.push({ type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(out) });
      }
      msgs.push({ role: 'user', content: results });
    }
    return '';
  },
  async ask(prompt) {
    if (this.sample) return (await this.sample(prompt, { cache: false })).text;
    if (S.state.settings.apiKey) {
      const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': S.state.settings.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: S.state.settings.model, max_tokens: 1500, messages: [{ role: 'user', content: prompt }] }) });
      const j = await res.json(); if (!res.ok) throw new Error((j.error && j.error.message) || res.status);
      return j.content.map(b => b.text || '').join('');
    }
    throw new Error('off');
  }
};

function makeCustomKit(i) {
  const base = kitById(i.base || 'k11');
  const fx = {}; (i.effects || Object.keys(base.fx).filter(k => base.fx[k])).forEach(e => fx[e] = true);
  const k = JSON.parse(JSON.stringify(base));
  Object.assign(k, { id: uid('u'), name: i.name || 'גזרה שלי', bring: base.bring, custom: true, fx, layout: i.layout || base.layout });
  Object.assign(k.cap, Object.fromEntries(Object.entries({ style: i.captionStyle, font: i.font, accent: i.accent, color: i.color, y: i.y, chunk: i.chunk, size: i.size }).filter(([, v]) => v !== undefined && v !== '' && v !== null)));
  S.state.customKits.push(k); S.save(); return k;
}
