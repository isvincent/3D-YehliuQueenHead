# 由 js/scenes/rocks.js 的女王頭輪廓資料產生圖示：python tools/icons.py（需要 Pillow）
import re, json
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parent.parent
Q = json.loads(re.sub(r'(?<![\d])\.(\d)', r'0.\1', re.search(r'const Q = (\[\[.*?\]\]);', (R/'js/scenes/rocks.js').read_text('utf8')).group(1)))
def cr(a, b, c, d, t): return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)
def side(k):
    P = [(r[k], r[0]) for r in Q if r[0] <= 740]; o = []
    for i in range(len(P)-1):
        p = [P[max(0, i-1)], P[i], P[i+1], P[min(len(P)-1, i+2)]]; o += [tuple(cr(*[q[j] for q in p], t/8) for j in (0, 1)) for t in range(8)]
    return o + [P[-1]]
L, Rr = side(1), side(2)
def draw(s, pad=.1, rnd=.22):
    S = s*4; im = Image.new('RGBA', (S, S)); d = ImageDraw.Draw(im); d.rounded_rectangle((0, 0, S-1, S-1), S*rnd, '#0d3a4c'); d.ellipse((S*.5, S*.1, S*.9, S*.5), '#ff9b3d')
    k = S*(1-2*pad)/735; f = lambda p: (S*.47+(p[0]-318)*k, S*pad+(p[1]-40)*k*.98)
    sea = Image.new('RGBA', (S, S)); e = ImageDraw.Draw(sea); e.rectangle((0, S*.76, S, S), '#2a8aa3'); e.rectangle((0, S*.76, S, S*.775), '#cfeaf0')
    m = Image.new('L', (S, S)); ImageDraw.Draw(m).rounded_rectangle((0, 0, S-1, S-1), S*rnd, 255); im.paste(sea, (0, 0), Image.composite(sea.split()[3], Image.new('L', (S, S)), m))
    head = [f(p) for p in L if p[1] <= 462] + [f(p) for p in reversed(Rr) if p[1] <= 462]; neck = [f(p) for p in L if p[1] >= 440] + [f(p) for p in reversed(Rr) if p[1] >= 440]
    d.polygon(neck, '#e9b169'); d.polygon(head, '#7a4a2a'); return im.resize((s, s), Image.LANCZOS)
for n, s, p, r in (('icon-192', 192, .1, .22), ('icon-512', 512, .1, .22), ('icon-180', 180, .12, 0), ('icon-maskable', 512, .2, 0)): draw(s, p, r).save(R/f'icons/{n}.png')
pt = lambda a: ' '.join(f'{x-60:.0f},{y:.0f}' for x, y in a)
(R/'icons/icon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-130 0 780 780"><rect x="-130" width="780" height="780" rx="170" fill="#0d3a4c"/><circle cx="410" cy="230" r="155" fill="#ff9b3d"/><polygon fill="#e9b169" points="%s"/><polygon fill="#7a4a2a" points="%s"/></svg>' % (pt([p for p in L if p[1] >= 440]+[p for p in reversed(Rr) if p[1] >= 440]), pt([p for p in L if p[1] <= 462]+[p for p in reversed(Rr) if p[1] <= 462])), 'utf8')
