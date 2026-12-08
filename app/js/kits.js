// 17 גזרות מובנות. כל גזרה = הגדרה שמנוע הרינדור קורא. נכתב מאפס.
const FONTS = {
  heavy: '900 {s}px Heebo, Arial, sans-serif',
  round: '{s}px "Secular One", Heebo, sans-serif',
  serif: '700 {s}px "Frank Ruhl Libre", Georgia, serif',
  hand: '700 {s}px "Amatic SC", "Secular One", cursive',
  clean: '700 {s}px Heebo, Arial, sans-serif',
  poster: '700 {s}px Karantina, "Secular One", sans-serif',
  plex: '600 {s}px "IBM Plex Sans Hebrew", Heebo, sans-serif'
};

const LAYOUTS = {
  full: 'מסך מלא',
  broll: 'קליפים מתחלפים על קריינות',
  chroma: 'מסך ירוק עם רקע',
  split: 'צילומי מסך למעלה, את/ה למטה',
  spotlight: 'זרקור על רקע מטושטש',
  framed: 'פס קולנועי',
  explainer: 'אנימציה מכל משפט',
  vlog: 'מונטאז׳ יומי',
  native: 'פוסט טקסט מעל הסרטון'
};

const CAPSTYLES = { pop: 'קופצות מילה-מילה', line: 'שורה בתיבה', karaoke: 'קריוקי', serif: 'עדינה', hand: 'כתב יד', none: 'בלי כתוביות' };

// needs: main = קליפ מדבר, voice = קריינות/קול, broll = קליפים, images = צילומי מסך/תמונות, green = טייק מול מסך ירוק
const BUILTIN_KITS = [
  { id: 'p01', name: 'פנינה · גיר וברזל', bring: 'קליפ שלך מדבר למצלמה בסטודיו', needs: ['main'], layout: 'full', signature: true,
    cap: { style: 'pop', font: 'poster', size: 104, color: '#ffffff', accent: '#FF6FA8', y: .66, chunk: 2 }, fx: { zoomPunch: true, progress: true, hookTitle: true, vignette: true }, pal: ['#1C1520', '#3A2E40'] },
  { id: 'p02', name: 'פנינה · טיפ פילאטיס', bring: 'קליפ מדבר, ועוד קליפים של התרגיל אם יש', needs: ['main'], layout: 'spotlight', signature: true,
    cap: { style: 'karaoke', font: 'plex', size: 54, color: '#ffffff', accent: '#FF6FA8', y: .8, chunk: 4 }, fx: { keyword: true, brollCuts: true }, pal: ['#1C1520', '#BE2F68'] },
  { id: 'p03', name: 'פנינה · שלושה דברים', bring: 'קריינות וקליפים מהאימון', needs: ['voice', 'broll'], layout: 'broll', signature: true,
    cap: { style: 'line', font: 'plex', size: 50, color: '#ffffff', accent: '#BE2F68', y: .78, chunk: 5 }, fx: { cards: true, progress: true, hookTitle: true, grain: true }, pal: ['#F4F1F3', '#1C1520'] },
  { id: 'k01', name: 'UGC עם כתוביות קופצות', bring: 'קריינות וקטעי וידאו של המוצר', needs: ['voice', 'broll'], layout: 'broll',
    cap: { style: 'pop', font: 'heavy', size: 74, color: '#ffffff', accent: '#ffd400', y: .64, chunk: 2 }, fx: { progress: true, hookTitle: true }, pal: ['#1b1b1f', '#33343b'] },
  { id: 'k02', name: 'מסך ירוק חי', bring: 'טייק אחד מול מסך ירוק (ותמונת רקע אם יש)', needs: ['green', 'images'], layout: 'chroma',
    cap: { style: 'karaoke', font: 'round', size: 60, color: '#ffffff', accent: '#ff3d6e', y: .2, chunk: 4 }, fx: { shapes: true }, pal: ['#0f3d3e', '#1c7c7d'] },
  { id: 'k03', name: 'פרסומת לילה', bring: 'קליפ שלך מדבר למצלמה', needs: ['main'], layout: 'framed',
    cap: { style: 'serif', font: 'serif', size: 52, color: '#f4efe6', accent: '#d9b46c', y: .78, chunk: 6 }, fx: { grain: true, letterbox: true, vignette: true, hookTitle: true }, pal: ['#0b0b0c', '#1d1a16'] },
  { id: 'k04', name: 'סלפי מוצר', bring: 'סלפי שמציג את המוצר', needs: ['main'], layout: 'full',
    cap: { style: 'pop', font: 'heavy', size: 70, color: '#ffffff', accent: '#2ee6a6', y: .7, chunk: 3 }, fx: { badges: true, zoomPunch: true }, pal: ['#202020', '#3a3a3a'] },
  { id: 'k05', name: 'סטודיו הסברים', bring: 'רק את הקול שלך, כל משפט הופך לאנימציה', needs: ['voice'], layout: 'explainer',
    cap: { style: 'none', font: 'heavy', size: 92, color: '#111111', accent: '#ff5a1f', y: .5, chunk: 3 }, fx: { progress: true }, pal: ['#fff4e0', '#ffd8b0', '#d7f0ff', '#e7ffd9'] },
  { id: 'k06', name: 'השוואה בכרטיסים', bring: 'קליפ מדבר למצלמה וקטעי וידאו', needs: ['main', 'broll'], layout: 'full',
    cap: { style: 'pop', font: 'heavy', size: 66, color: '#ffffff', accent: '#4da3ff', y: .74, chunk: 3 }, fx: { cards: true, brollCuts: true }, pal: ['#14161c', '#262a35'] },
  { id: 'k07', name: 'חצי-חצי אדום', bring: 'קליפ שלך מדבר, וצילומי מסך', needs: ['main', 'images'], layout: 'split',
    cap: { style: 'line', font: 'heavy', size: 50, color: '#ffffff', accent: '#ff2b2b', y: .5, chunk: 5 }, fx: {}, pal: ['#ff2b2b', '#b30f0f'] },
  { id: 'k08', name: 'פרסומת יום', bring: 'קליפ שלך מדבר למצלמה', needs: ['main'], layout: 'framed',
    cap: { style: 'serif', font: 'serif', size: 50, color: '#1c1a17', accent: '#8a5a2b', y: .84, chunk: 6 }, fx: { letterbox: true, light: true, hookTitle: true }, pal: ['#f3eee6', '#e4dccf'] },
  { id: 'k09', name: 'ראיון עם תגיות שם', bring: 'ראיון עם דובר אחד עד שלושה', needs: ['main'], layout: 'full',
    cap: { style: 'line', font: 'clean', size: 46, color: '#ffffff', accent: '#ffc83d', y: .8, chunk: 7 }, fx: { nameTags: true }, pal: ['#151515', '#2c2c2c'] },
  { id: 'k10', name: 'קריינות על קליפים', bring: 'קריינות והקליפים שלך', needs: ['voice', 'broll'], layout: 'broll',
    cap: { style: 'line', font: 'clean', size: 48, color: '#ffffff', accent: '#ff8a3d', y: .78, chunk: 6 }, fx: { grain: false }, pal: ['#101010', '#2a2a2a'] },
  { id: 'k11', name: 'ראש מדבר', bring: 'קליפ שלך מדבר, ווידאו נוסף אם יש', needs: ['main'], layout: 'full',
    cap: { style: 'pop', font: 'heavy', size: 78, color: '#ffffff', accent: '#ffe14d', y: .62, chunk: 2 }, fx: { zoomPunch: true, progress: true, brollCuts: true }, pal: ['#111', '#333'] },
  { id: 'k12', name: 'זרקור', bring: 'קליפ אחד שלך מדבר', needs: ['main'], layout: 'spotlight',
    cap: { style: 'pop', font: 'round', size: 64, color: '#ffffff', accent: '#ffb3c7', y: .82, chunk: 3 }, fx: { vignette: true }, pal: ['#000', '#222'] },
  { id: 'k13', name: 'היפוך', bring: 'קליפ אחד שלך מדבר', needs: ['main'], layout: 'full',
    cap: { style: 'karaoke', font: 'heavy', size: 58, color: '#ffffff', accent: '#7c5cff', y: .7, chunk: 4 }, fx: { flip: true }, pal: ['#111', '#2d2d2d'] },
  { id: 'k14', name: 'הרצאה מונפשת', bring: 'קטע מראיון או מהרצאה', needs: ['main'], layout: 'full',
    cap: { style: 'karaoke', font: 'round', size: 56, color: '#ffffff', accent: '#00c2a8', y: .74, chunk: 4 }, fx: { shapes: true, zoomPunch: true }, pal: ['#101418', '#26303a'] },
  { id: 'k15', name: 'קריינות עם מילת מפתח', bring: 'קריינות והקליפים שלך', needs: ['voice', 'broll'], layout: 'broll',
    cap: { style: 'line', font: 'clean', size: 48, color: '#ffffff', accent: '#ffcc00', y: .8, chunk: 6 }, fx: { keyword: true }, pal: ['#ffcc00', '#111111'] },
  { id: 'k16', name: 'יומן יומי', bring: 'רגעים מהיום שלך, מהטלפון או ממשקפיים חכמים', needs: ['broll', 'voice'], layout: 'vlog',
    cap: { style: 'hand', font: 'hand', size: 84, color: '#ffffff', accent: '#ffe7a3', y: .72, chunk: 4 }, fx: { dateStamp: true, grain: true }, pal: ['#222', '#444'] },
  { id: 'k17', name: 'מודעה טבעית', bring: 'קריינות וקטעי וידאו', needs: ['voice', 'broll'], layout: 'native',
    cap: { style: 'pop', font: 'heavy', size: 58, color: '#ffffff', accent: '#ffd400', y: .8, chunk: 3 }, fx: {}, pal: ['#ffffff', '#f1f1f1'] }
];

const NEED_LABEL = { main: 'קליפ מדבר למצלמה', voice: 'קריינות (או קליפ עם קול)', broll: 'קליפים נוספים', images: 'תמונות / צילומי מסך', green: 'טייק מול מסך ירוק' };

function allKits() { return BUILTIN_KITS.concat((S.state.customKits || [])); }
function kitById(id) { return allKits().find(k => k.id === id) || BUILTIN_KITS[0]; }
