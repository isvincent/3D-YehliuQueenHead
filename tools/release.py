# 發佈前執行：python tools/release.py
# 1. 依實際用字產生字型子集  2. 更新 manifest 與 Service Worker 快取清單  3. 打包 dist/*.zip
# 需要：pip install fonttools brotli；來源字型為 Noto Sans TC（Windows 內建的 NotoSansTC-VF.ttf）
import json, re, hashlib, zipfile, sys, os
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer
R = Path(__file__).resolve().parent.parent
S = json.loads((R/'tools/site.json').read_text('utf8'))
SKIP = {'dist', '.git', '.github', 'tools', 'node_modules'}
def files():
    for p in sorted(R.rglob('*')):
        r = p.relative_to(R)
        if p.is_file() and r.parts[0] not in SKIP: yield p, r.as_posix()
def fonts():
    text = ''.join(p.read_text('utf8') for p, r in files() if p.suffix in ('.js', '.html', '.css', '.webmanifest') and not r.startswith('vendor/'))
    ch = {ord(c) for c in text if ord(c) >= 32} | set(range(32, 127)) | set(range(0x3000, 0x3030)) | set(range(0xff01, 0xff5f))
    W = Path(os.environ.get('WINDIR', 'C:/Windows'))/'Fonts'
    for src, out in ((W/'NotoSansTC-VF.ttf', 'sans'),):
        if not src.exists(): print('略過字型，找不到', src); continue
        f = TTFont(src); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'palt', 'halt', 'ccmp', 'locl', 'liga']; o.name_IDs = ['*']; o.drop_tables += ['DSIG']
        s = subset.Subsetter(o); s.populate(unicodes=ch); s.subset(f); f.flavor = 'woff2'; (R/'fonts').mkdir(exist_ok=True); f.save(R/f'fonts/{out}.woff2')
        have = set(TTFont(R/f'fonts/{out}.woff2').getBestCmap()); miss = [chr(c) for c in ch - have if 0x4e00 <= c < 0xa000]
        print(out, (R/f'fonts/{out}.woff2').stat().st_size // 1024, 'KB', '缺字：' + ''.join(miss) if miss else '')
def pwa():
    m = {"id": "./", "name": S['name'], "short_name": S['short'], "description": S['description'], "lang": "zh-Hant-TW", "start_url": "./", "scope": "./", "display": "standalone", "orientation": "any", "theme_color": S['theme'], "background_color": S['bg'], "categories": ["travel", "education"], "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"}, {"src": "icons/icon-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
    (R/'manifest.webmanifest').write_text(json.dumps(m, ensure_ascii=False, indent=2), 'utf8')
    L = [(p, r) for p, r in files() if r not in ('sw.js', 'README.md', 'LICENSE', '.gitignore', '.nojekyll', 'icons/cover.jpg') and not r.startswith('vendor/licenses')]
    h = hashlib.sha256(); [h.update(r.encode() + p.read_bytes()) for p, r in L]; v = h.hexdigest()[:10]
    lst = json.dumps(['./'] + [r for _, r in L], ensure_ascii=False)
    (R/'sw.js').write_text(f"""// 由 tools/release.py 產生，請勿手改
const V = '{S['slug']}-{v}', FILES = {lst};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {{ cache: 'reload' }})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('{S['slug']}-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {{
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {{ const nav = e.request.mode === 'navigate', hit = await c.match(nav ? './' : e.request, {{ ignoreSearch: true }}); if (hit) return hit; try {{ return await fetch(e.request); }} catch {{ return nav ? c.match('./') : Response.error(); }} }}));
}});
""", 'utf8'); print('sw', v, len(L), '個檔案')
def pack():
    (R/'dist').mkdir(exist_ok=True); z = R/'dist'/f"{S['slug']}.zip"
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
        for p in sorted(R.rglob('*')):
            r = p.relative_to(R)
            if p.is_file() and r.parts[0] not in ('dist', '.git', 'node_modules'): f.write(p, f"{S['slug']}/{r.as_posix()}")
    print(z.name, z.stat().st_size // 1024, 'KB')
if 'nofont' not in sys.argv: fonts()
pwa(); pack()
