/**
 * משמרות הצוות – לוח נוכחות לצוות עם סנכרון ליומן גוגל
 * Backend: Google Sheets + Apps Script + יומן צוות אחד בגוגל.
 *
 * התקנה בקצרה (המדריך המלא בקובץ מדריך-התקנה.md):
 * 1. גיליון חדש > הרחבות > Apps Script. מדביקים את Code.gs ואת index.html.
 * 2. מריצים פעם אחת את הפונקציה setup ומאשרים הרשאות.
 * 3. בגיליון "צוות" ממלאים שמות, אימיילים וקודים.
 * 4. פריסה > פריסה חדשה > אפליקציית אינטרנט: להפעיל בתור "אני", גישה: "כל מי שיש לו את הקישור".
 *
 * התרעות (מותקנות אוטומטית ב-setup): כל ערב ב-19:00 נשלח מייל אם אין אף אחד במשמרת בוקר מחר,
 * ומה-24 לחודש תזכורת למי שלא מילא את החודש הבא (המשמרות צריכות להיות מוזנות לפני ה-1).
 */

var TEAM_SHEET = 'צוות';
var LOG_SHEET = 'דיווחים';
var CAL_NAME = 'משמרות הצוות';

// כל הסטטוסים. start/end בשעות (24 = חצות של סוף היום). allDay = אירוע של יום שלם.
var STATUSES = [
  { id: 'dawn',     label: 'שחר',       short: 'ש',  start: '06:00', end: '08:30', color: '#7c6cf0' },
  { id: 'morning',  label: 'בוקר',      short: 'ב',  start: '08:30', end: '16:00', color: '#f2a516' },
  { id: 'evening',  label: 'ערב',       short: 'ע',  start: '16:00', end: '24:00', color: '#e8613c' },
  { id: 'night',    label: 'לילה',      short: 'ל',  start: '00:00', end: '06:00', color: '#28407a' },
  { id: 'vacation', label: 'חופש',      short: 'ח',  allDay: true, color: '#2fa36b' },
  { id: 'course',   label: 'קורס',      short: 'ק',  allDay: true, color: '#1d8fd1' },
  { id: 'manual',   label: 'הזנה ידנית', short: '✎', allDay: true, color: '#8a8f98' }
];

/* ---------------- הקמה ---------------- */

function setup() {
  var ss = SpreadsheetApp.getActive();
  var team = ss.getSheetByName(TEAM_SHEET) || ss.insertSheet(TEAM_SHEET);
  if (team.getLastRow() < 1) {
    team.appendRow(['שם', 'אימייל', 'קוד (4 ספרות)', 'תפקיד (עובד/מנהל)', 'סנכרון ליומן']);
    team.appendRow(['ברדה', '', '1111', 'מנהל', false]);
    team.appendRow(['ניר', '', '2222', 'עובד', false]);
    team.appendRow(['ריגל', '', '3333', 'עובד', false]);
    team.appendRow(['גיתית', '', '4444', 'עובד', false]);
    team.appendRow(['אילנית', '', '5555', 'עובד', false]);
    team.setFrozenRows(1);
    team.getRange('C:C').setNumberFormat('@');
  }
  var log = ss.getSheetByName(LOG_SHEET) || ss.insertSheet(LOG_SHEET);
  if (log.getLastRow() < 1) {
    log.appendRow(['תאריך', 'שם', 'סטטוס', 'טקסט', 'מזהה אירוע', 'עודכן']);
    log.setFrozenRows(1);
    log.getRange('A:A').setNumberFormat('@');
  }
  var cal = getCalendar_();
  installTriggers();
  Logger.log('מוכן. יומן הצוות: ' + cal.getId());
  return cal.getId();
}

function getCalendar_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CAL_ID');
  var cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    cal = CalendarApp.createCalendar(CAL_NAME, { timeZone: 'Asia/Jerusalem' });
    props.setProperty('CAL_ID', cal.getId());
  }
  return cal;
}

/* ---------------- אפליקציית אינטרנט ---------------- */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('משמרות הצוות')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ---------------- נתונים ---------------- */

function readTeam_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(TEAM_SHEET);
  var rows = sh.getDataRange().getValues().slice(1);
  var out = [];
  rows.forEach(function (r, i) {
    var name = String(r[0] || '').trim();
    if (!name) return;
    out.push({
      row: i + 2,
      name: name,
      email: String(r[1] || '').trim(),
      pin: String(r[2] || '').trim(),
      role: String(r[3] || '').trim() === 'מנהל' ? 'manager' : 'worker',
      sync: r[4] === true || String(r[4]).toUpperCase() === 'TRUE'
    });
  });
  return out;
}

function auth_(name, pin) {
  var p = readTeam_().filter(function (t) { return t.name === name; })[0];
  if (!p || p.pin !== String(pin || '').trim()) throw new Error('שם או קוד לא נכונים');
  return p;
}

function readLog_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(LOG_SHEET);
  var vals = sh.getDataRange().getValues();
  var out = [];
  for (var i = 1; i < vals.length; i++) {
    var r = vals[i];
    if (!r[0] || !r[1]) continue;
    out.push({ row: i + 1, date: fmtDate_(r[0]), name: String(r[1]), status: String(r[2]), text: String(r[3] || ''), eventId: String(r[4] || '') });
  }
  return out;
}

function fmtDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Jerusalem', 'yyyy-MM-dd');
  return String(v);
}

function statusById_(id) {
  return STATUSES.filter(function (s) { return s.id === id; })[0];
}

/* ---------------- API לאפליקציה ---------------- */

function api_bootstrap() {
  var calId = PropertiesService.getScriptProperties().getProperty('CAL_ID') || '';
  return {
    team: readTeam_().map(function (t) { return { name: t.name, role: t.role }; }),
    statuses: STATUSES,
    calendarId: calId
  };
}

function api_login(name, pin) {
  var p = auth_(name, pin);
  return { name: p.name, role: p.role, sync: p.sync, hasEmail: !!p.email };
}

function api_range(fromDate, toDate) {
  return readLog_()
    .filter(function (e) { return e.date >= fromDate && e.date <= toDate; })
    .map(function (e) { return { date: e.date, name: e.name, status: e.status, text: e.text }; });
}

/** שמירת סטטוס לתאריך אחד או יותר. target = על מי מדווחים (רק מנהל יכול לדווח על אחרים). */
function api_save(name, pin, target, dates, status, text) {
  var me = auth_(name, pin);
  if (target !== me.name && me.role !== 'manager') throw new Error('אפשר לעדכן רק את עצמך');
  if (!statusById_(status)) throw new Error('סטטוס לא מוכר');
  if (status === 'manual' && !String(text || '').trim()) throw new Error('כתוב מה להזין');
  var person = readTeam_().filter(function (t) { return t.name === target; })[0];
  if (!person) throw new Error('עובד לא נמצא');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName(LOG_SHEET);
    var log = readLog_();
    var warnings = [];
    dates.forEach(function (d) {
      var existing = log.filter(function (e) { return e.date === d && e.name === target; })[0];
      var eventId = '';
      try {
        if (existing && existing.eventId) deleteEvent_(existing.eventId);
        eventId = createEvent_(person, d, status, text);
      } catch (err) {
        warnings.push(d + ': ' + err.message);
      }
      var row = [d, target, status, String(text || ''), eventId, new Date()];
      if (existing) sh.getRange(existing.row, 1, 1, 6).setValues([row]);
      else sh.appendRow(row);
    });
    return { ok: true, warnings: warnings };
  } finally {
    lock.releaseLock();
  }
}

function api_clear(name, pin, target, dates) {
  var me = auth_(name, pin);
  if (target !== me.name && me.role !== 'manager') throw new Error('אפשר לעדכן רק את עצמך');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName(LOG_SHEET);
    var rows = readLog_().filter(function (e) { return e.name === target && dates.indexOf(e.date) >= 0; });
    rows.sort(function (a, b) { return b.row - a.row; }).forEach(function (e) {
      try { if (e.eventId) deleteEvent_(e.eventId); } catch (err) {}
      sh.deleteRow(e.row);
    });
    return { ok: true, removed: rows.length };
  } finally {
    lock.releaseLock();
  }
}

/** הדלקה/כיבוי של סנכרון ליומן האישי. בהדלקה מוסיף את העובד כאורח לכל הדיווחים העתידיים שלו. */
function api_setSync(name, pin, on) {
  var me = auth_(name, pin);
  if (on && !me.email) throw new Error('חסר אימייל בגיליון. בקש מהמנהל להוסיף אותו');
  var sh = SpreadsheetApp.getActive().getSheetByName(TEAM_SHEET);
  sh.getRange(me.row, 5).setValue(!!on);
  var today = Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyyy-MM-dd');
  var cal = getCalendar_();
  var n = 0;
  readLog_().forEach(function (e) {
    if (e.name !== me.name || e.date < today || !e.eventId) return;
    var ev = cal.getEventById(e.eventId);
    if (!ev) return;
    if (on) ev.addGuest(me.email); else ev.removeGuest(me.email);
    n++;
  });
  return { ok: true, sync: !!on, updated: n };
}

/* ---------------- יומן ---------------- */

function eventTimes_(dateStr, st) {
  var p = dateStr.split('-').map(Number);
  if (st.allDay) return { allDay: true, start: new Date(p[0], p[1] - 1, p[2]) };
  var s = st.start.split(':').map(Number), e = st.end.split(':').map(Number);
  return {
    allDay: false,
    start: new Date(p[0], p[1] - 1, p[2], s[0], s[1]),
    end: new Date(p[0], p[1] - 1, p[2], e[0], e[1]) // 24:00 מתגלגל לחצות של היום הבא
  };
}

function createEvent_(person, dateStr, statusId, text) {
  var st = statusById_(statusId);
  var cal = getCalendar_();
  var title = person.name + ' · ' + (statusId === 'manual' ? String(text) : st.label);
  var opts = { description: text ? String(text) : 'נוצר מאפליקציית משמרות הצוות' };
  if (person.sync && person.email) { opts.guests = person.email; opts.sendInvites = false; }
  var t = eventTimes_(dateStr, st);
  var ev = t.allDay ? cal.createAllDayEvent(title, t.start, opts) : cal.createEvent(title, t.start, t.end, opts);
  return ev.getId();
}

function deleteEvent_(id) {
  var ev = getCalendar_().getEventById(id);
  if (ev) ev.deleteEvent();
}

/* ---------------- התרעות: בוקר חייב להיות מאויש, ומילוי לפני ה-1 ---------------- */

var MUST_COVER = 'morning';   // המשמרת שחייבת אדם אחד לפחות בכל יום
var CHECK_HOUR = 19;          // מתי נשלחת הבדיקה היומית
var REMIND_DAYS = [24, 27];   // באילו ימים בחודש נשלחת תזכורת (וגם ביום האחרון בחודש)

function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dailyCheck') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyCheck').timeBased().everyDays(1).atHour(CHECK_HOUR).inTimezone('Asia/Jerusalem').create();
}

function isoTz_(d) { return Utilities.formatDate(d, 'Asia/Jerusalem', 'yyyy-MM-dd'); }
function addIso_(s, n) { var p = s.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n, 12)); return d.toISOString().slice(0, 10); }
function isoRange_(a, b) { var out = []; for (var d = a; d <= b; d = addIso_(d, 1)) out.push(d); return out; }
function monthEnd_(s) { var p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1], 0, 12)).toISOString().slice(0, 10); }
function niceDate_(s) { var p = s.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2], 12)); return 'יום ' + ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'][d.getUTCDay()] + ' ' + p[2] + '.' + p[1]; }
var HEB_MONTHS_ = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];

/** ימים בטווח שאין בהם אף אחד במשמרת החובה */
function coverageGaps_(log, from, to) {
  var covered = {};
  log.forEach(function (e) { if (e.status === MUST_COVER) covered[e.date] = true; });
  return isoRange_(from, to).filter(function (d) { return !covered[d]; });
}
/** כמה ימים ריקים יש לכל עובד בטווח */
function missingDays_(log, team, from, to) {
  var has = {};
  log.forEach(function (e) { has[e.date + '|' + e.name] = true; });
  var days = isoRange_(from, to), out = {};
  team.forEach(function (t) { var n = days.filter(function (d) { return !has[d + '|' + t.name]; }).length; if (n) out[t.name] = n; });
  return out;
}

function mail_(to, subject, lines) {
  to = to.filter(Boolean);
  if (!to.length) return 0;
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  var html = '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">' + lines.map(function (l) { return '<p style="margin:0 0 8px">' + l + '</p>'; }).join('') +
    (url ? '<p><a href="' + url + '" style="display:inline-block;background:#8ccfb2;color:#1f1c18;padding:10px 18px;border:2px solid #1f1c18;border-radius:999px;text-decoration:none;font-weight:bold">לפתוח את משמרות הצוות</a></p>' : '') + '</div>';
  MailApp.sendEmail({ to: to.join(','), subject: subject, htmlBody: html, name: 'משמרות הצוות' });
  return to.length;
}

/** רצה כל ערב. now אופציונלי (לבדיקות). מחזיר מה נשלח. */
function dailyCheck(now) {
  now = now || new Date();
  var today = isoTz_(now), tomorrow = addIso_(today, 1), dayNum = Number(today.slice(8, 10));
  var team = readTeam_(), log = readLog_(), sent = [];
  var all = team.map(function (t) { return t.email; }), managers = team.filter(function (t) { return t.role === 'manager'; }).map(function (t) { return t.email; });
  var label = statusById_(MUST_COVER).label;

  // 1. אין אף אחד בבוקר מחר: מייל לכל הצוות
  if (coverageGaps_(log, tomorrow, tomorrow).length) {
    mail_(all, '⚠️ אין אף אחד במשמרת ' + label + ' מחר', ['אין אף אחד במשמרת ' + label + ' מחר, ' + niceDate_(tomorrow) + '.', 'מי שיכול לקחת, נכנס לאפליקציה ולוחץ "אני לוקח/ת".']);
    sent.push('tomorrow');
  }
  // 2. ימים ריקים בשבוע הקרוב (חוץ ממחר): מייל למנהל
  var week = coverageGaps_(log, addIso_(today, 2), addIso_(today, 7));
  if (week.length) { mail_(managers, 'משמרות ' + label + ' בלי אף אחד בשבוע הקרוב', ['אלה הימים שאין בהם אף אחד במשמרת ' + label + ':', week.map(niceDate_).join('<br>')]); sent.push('week'); }

  // 3. תזכורת למלא את החודש הבא לפני ה-1
  var end = monthEnd_(today);
  if (REMIND_DAYS.indexOf(dayNum) >= 0 || today === end) {
    var nFrom = addIso_(end, 1), nTo = monthEnd_(nFrom), mName = HEB_MONTHS_[Number(nFrom.slice(5, 7)) - 1];
    var miss = missingDays_(log, team, nFrom, nTo);
    team.forEach(function (t) {
      if (!miss[t.name] || !t.email) return;
      mail_([t.email], 'תזכורת: למלא את המשמרות של ' + mName, ['היי ' + t.name + ',', 'עד ה-1 ב' + mName + ' צריך למלא את כל המשמרות של החודש. חסרים לך עוד ' + miss[t.name] + ' ימים.']);
      sent.push('remind:' + t.name);
    });
    var gaps = coverageGaps_(log, nFrom, nTo), lines = [];
    var names = Object.keys(miss);
    lines.push(names.length ? 'עוד לא סיימו למלא את ' + mName + ': ' + names.map(function (n) { return n + ' (' + miss[n] + ' ימים)'; }).join(', ') : 'כל הצוות מילא את ' + mName + '.');
    lines.push(gaps.length ? 'ימים בלי אף אחד במשמרת ' + label + ' (' + gaps.length + '):<br>' + gaps.map(niceDate_).join('<br>') : 'משמרת ' + label + ' מאוישת בכל ימי ' + mName + '.');
    mail_(managers, 'מצב המילוי של ' + mName, lines);
    sent.push('summary');
  }
  return sent;
}
