"""Inline app/ into one artifact page (photos as data URIs). Fails if the original product's name leaks into the app."""
import base64, pathlib, re
here = pathlib.Path(__file__).parent; root = here / 'app'
for p in root.rglob('*'):
    if p.is_file() and p.suffix in ('.js', '.css', '.html', '.json', '.svg') and re.search(r'kit\s*frames', p.read_text(), re.I):
        raise SystemExit(f'sweep failed: original name in {p}')
def inline(text):
    def rep(m):
        f = root / 'assets' / m.group(1)
        mime = 'image/webp' if f.suffix == '.webp' else 'image/png'
        return f'data:{mime};base64,' + base64.b64encode(f.read_bytes()).decode()
    return re.sub(r'assets/([\w-]+\.(?:webp|png))', rep, text)
css = inline((root / 'style.css').read_text())
js = '\n'.join((root / 'js' / f'{n}.js').read_text() for n in ['store', 'kits', 'render', 'ai', 'app', 'views', 'studio', 'requests'])
js = inline(js.replace("window.addEventListener('DOMContentLoaded', () => { if (!window.__started) { window.__started = true; App.start(); } });", ''))
fonts = re.search(r'<link rel="stylesheet" href="(https://fonts[^"]+)"', (root / 'index.html').read_text()).group(1)
out = f'''<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>הריילס של פנינה · חדר העריכה</title>
<meta name="claude:search" content="הריילס של פנינה: חדר עריכה בעברית לסטודיו אימוני כוח ופילאטיס. שולחים בקשות עריכה עם קישורי דרייב, בוחרים מתוך 20 גזרות עריכה מוכנות, מאשרים את הסרטון הערוך, והוא מתוזמן לאינסטגרם ולטיקטוק. כולל סטודיו עריכה בדפדפן, סוכן שכותב תסריטים, ותשובות אוטומטיות למי שמגיבה במילת מפתח.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{fonts}">
<style>{css}</style></head>
<body><div id="app"></div><div id="ov"></div><div id="toast" role="status" aria-live="polite"></div>
<script>{{
{js}
App.start();
}}</script></body></html>
'''
(here / 'dist').mkdir(exist_ok=True)
(here / 'dist' / 'pnina-reels.html').write_text(out)
print('dist/pnina-reels.html', len(out))
