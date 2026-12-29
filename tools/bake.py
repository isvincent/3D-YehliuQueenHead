# 產生 data/：野柳岬與北海岸的真實地形、步道、道路與路線。執行：python tools/bake.py <OSM 資料夾>
# 高程：AWS Terrain Tiles；衛星底圖：Sentinel-2 cloudless 2016（EOX，CC BY 4.0）；線形：OpenStreetMap（ODbL）
import json, math, io, sys, heapq, urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt as edt, label
R = Path(__file__).resolve().parent.parent; W = Path(sys.argv[1]); O = (121.693133, 25.2087809)
KX = 111320 * math.cos(math.radians(O[1])); KY = 110780
s01 = lambda t: (lambda q: q * q * (3 - 2 * q))(np.clip(t, 0, 1))
def get(u):
    for i in range(5):
        try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=25).read())).convert('RGB')
        except Exception as e: err = e
    raise err
def mosaic(url, z, cx, cz, ex, ez):
    N = 2**z; X = lambda l: (l + 180) / 360 * N; Y = lambda p: (1 - math.asinh(math.tan(math.radians(p))) / math.pi) / 2 * N
    lo = lambda x: O[0] + x / KX; la = lambda q: O[1] - q / KY
    x0, x1, y0, y1 = int(X(lo(cx - ex))), int(X(lo(cx + ex))), int(Y(la(cz - ez))), int(Y(la(cz + ez)))
    L = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    with ThreadPoolExecutor(12) as p: T = list(p.map(lambda t: np.asarray(get(url.format(z=z, x=t[0], y=t[1]))), L))
    n = x1 - x0 + 1; M = np.vstack([np.hstack(T[i:i + n]) for i in range(0, len(T), n)]).astype(float)
    def smp(A, xs, zs):
        u = (((O[0] + xs / KX) + 180) / 360 * N - x0) * 256 - .5; col = zs[:, 0]; v = np.array([(Y(la(q)) - y0) * 256 - .5 for q in col])[:, None] * np.ones_like(xs); return map_coordinates(A, [v, u], order=1, mode='nearest')
    return M, smp
TER = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
hgt = lambda M: M[..., 0] * 256 + M[..., 1] + M[..., 2] / 256 - 32768
xz = lambda p: ((p['lon'] - O[0]) * KX, -(p['lat'] - O[1]) * KY)
E = lambda n: json.load(open(W / f'{n}.json', encoding='utf8'))['elements']
out = {}; rd = lambda P, k=0: [round(float(v), k) if k else round(float(v)) for p in P for v in p]
def cape():
    # 範圍：x -900..1200、z -950..750，格距 4 公尺；海陸以 OSM 海岸線為準
    X0, X1, Z0, Z1, S = -900, 1200, -950, 752, 4; nx = (X1 - X0) // S + 1; nz = (Z1 - Z0) // S + 1; X, Z = np.meshgrid(np.arange(nx) * S + X0, np.arange(nz) * S + Z0); X = X.astype(float); Z = Z.astype(float)
    M, smp = mosaic(TER, 15, 150, -100, 1100, 900); H = hgt(M); H[H < -30] = -30; dem = gaussian_filter(smp(H, X, Z), 1.6)
    k = 2; w, h = nx * k, nz * k; q = lambda p: ((p[0] - X0) / S * k, (p[1] - Z0) / S * k)
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
    for e in E('coast'): d.line([q(xz(p)) for p in e['geometry']], fill=255, width=2)
    lab, n = label(np.asarray(im) == 0); sea = set()
    for px, pz in ((1000, 300), (-300, -700), (1100, -900), (700, 700), (-850, -400)): i, j = q((px, pz)); sea.add(lab[int(j), int(i)])
    print('sea labels', sea, 'of', n); land = ~np.isin(lab, list(sea)); osm = {e['id']: e for e in E('osm')}
    mk = Image.fromarray((land * 255).astype('u1')); d = ImageDraw.Draw(mk)
    for i in (207842997, 207843018, 547119549): d.polygon([q(xz(p)) for p in osm[i]['geometry']], fill=0)
    big = gaussian_filter((np.asarray(mk) > 127).astype(float), 1); L = big > .5; print('land', L.mean()); Image.fromarray((L * 255).astype('u1')).save(W / 'land.png')
    sd = (edt(L) - edt(~L)) * S / k; sd = gaussian_filter(sd, 1.5)[::k, ::k][:nz, :nx]
    plat = .35 + 1.9 * s01(sd / 26) + .9 * s01((sd - 20) / 60); hill = np.clip(dem - 1.2, 0, None) * s01((sd + 2) / 16)
    # 單面山：東南緩、西北陡
    A = np.where(sd > 0, np.maximum(plat, 0) + hill, np.maximum(-9, sd * .11 - .15)); g = lambda y, a, b: A[y][a:b]
    def poly(P, val, feather):
        m = Image.new('L', (nx * 4, nz * 4), 0); ImageDraw.Draw(m).polygon([((a - X0) / S * 4, (b - Z0) / S * 4) for a, b in P], fill=255); m = np.asarray(m)[::4, ::4] > 127; return s01(1 - edt(~m) * S / feather)
    def flat(P, val, feather=10):
        nonlocal A; w = poly(P, val, feather); A = A * (1 - w) + val * w
    # 女王頭平台、入口廣場、停車場與碼頭
    flat([(-14, -16), (18, -16), (20, 16), (-14, 18)], 2.6, 16)
    # 道路與步道
    def seg(P):
        D = np.full(X.shape, 1e9); T = np.zeros(X.shape)
        for i in range(len(P) - 1):
            a, b = np.array(P[i]), np.array(P[i + 1]); ab = b - a; l = ab @ ab + 1e-9; t = np.clip(((X - a[0]) * ab[0] + (Z - a[1]) * ab[1]) / l, 0, 1); r = np.hypot(X - a[0] - ab[0] * t, Z - a[1] - ab[1] * t); m = r < D; D[m] = r[m]; T[m] = (i + t)[m]
        return D, T
    veg = np.zeros(X.shape); Mv = Image.new('L', (nx, nz), 0); dv = ImageDraw.Draw(Mv)
    for e in osm.values():
        if e['type'] == 'way' and e.get('tags', {}).get('natural') in ('wood', 'heath') and 'geometry' in e and len(e['geometry']) > 3: dv.polygon([((a - X0) / S, (b - Z0) / S) for a, b in map(xz, e['geometry'])], fill=255)
    veg = np.asarray(Mv) / 255.; veg = np.maximum(veg, s01((A - 9) / 5)) * s01((sd - 8) / 14); veg = gaussian_filter(veg, .8)
    foot, road, bld, park, wood = [], [], [], [], []
    for e in E('osm'):
        if e['type'] != 'way' or 'geometry' not in e or not e.get('tags'): continue
        t = e['tags']; P = [xz(p) for p in e['geometry']]; hw = t.get('highway')
        if not any(X0 < a < X1 and Z0 < b < Z1 for a, b in P): continue
        if hw in ('footway', 'path', 'steps'): foot.append([hw[0], rd(P, 1)])
        elif hw: road.append([1 if hw in ('primary', 'unclassified', 'residential') else 2, rd(P, 1)])
        elif 'building' in t: bld.append([t.get('name', ''), round(float(np.interp(0, [0, 1], [3.6 * int(t.get('building:levels', 2)), 1])), 1), rd(P[:-1], 1)])
        elif t.get('amenity') == 'parking': park.append(rd(P, 1))
    for hw, f in foot: 
        P = list(zip(f[::2], f[1::2])); D, _ = seg(P); veg *= 1 - .9 * s01(1 - (D - 1) / 5)
    for hw, f in road:
        P = list(zip(f[::2], f[1::2])); D, _ = seg(P); veg *= 1 - s01(1 - (D - 3) / 7)
    q8 = lambda a: np.clip(np.round(a), 0, 255).astype('u1').tobytes()
    # 水下 1/32 公尺、陸上同精度（int16）；植被 8 位元；離岸距離 8 位元（-64..63.5，每 0.5 公尺）
    (R / 'data/cape.bin').write_bytes(np.round(A * 100).astype('<i2').tobytes() + q8(veg * 255) + q8(np.clip(sd, -63, 63) * 2 + 128))
    out['cape'] = {'x0': X0, 'z0': Z0, 's': S, 'nx': nx, 'nz': nz, 'foot': foot, 'road': road, 'bld': bld, 'park': park}
    im = np.clip(A * 3 + 60, 0, 255).astype('u1'); Image.fromarray(np.dstack([im, np.clip(im + veg * 60, 0, 255).astype('u1'), np.where(sd > 0, im, 200).astype('u1')])).save(W / 'cape.png'); print('cape', nx, nz, A.max(), 'bld', len(bld), 'foot', len(foot))
C = (-7200, 6300); EX = 20000  # 北海岸沙盤中心與半徑
def coast():
    n = 267; a = np.linspace(-EX, EX, n); X, Z = np.meshgrid(a + C[0], a + C[1]); M, smp = mosaic(TER, 12, *C, EX + 200, EX + 200); H = hgt(M); H = np.clip(gaussian_filter(H, .8), -60, None); A = smp(H, X, Z); (R / 'data/coast.bin').write_bytes(np.round(A * 10).astype('<i2').tobytes()); out['coast'] = {'cx': C[0], 'cz': C[1], 'ext': EX, 'n': n}; print('coast', A.max())
def sat():
    px = 1536; a = (np.arange(px) + .5) / px * 2 * EX - EX; X, Z = np.meshgrid(a + C[0], a + C[1]); M, smp = mosaic('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg', 12, *C, EX + 200, EX + 200); I = np.dstack([smp(M[..., c], X, Z) for c in range(3)]); I = 255 * (np.clip(I, 0, 255) / 255) ** .68 * np.array([1.04, 1.02, .94]); Image.fromarray(np.clip(I, 0, 255).astype('u1')).save(R / 'data/coast.webp', quality=74, method=5); print('sat', (R / 'data/coast.webp').stat().st_size // 1024, 'KB')
def thin(P, tol):
    P = np.array(P)
    if len(P) < 3: return P
    a, b = P[0], P[-1]; n = b - a; l = np.hypot(*n) + 1e-9; dv = abs(n[0] * (P[:, 1] - a[1]) - n[1] * (P[:, 0] - a[0])) / l if l > 1 else np.hypot(*(P - a).T); i = int(dv.argmax()); return np.vstack([thin(P[:i + 1], tol)[:-1], thin(P[i:], tol)]) if dv[i] > tol else np.array([a, b])
def routes():
    ways = [(e['tags'], [xz(p) for p in e['geometry']]) for f in ('r1', 'r2') for e in E(f) if 'geometry' in e]; ways += [(e['tags'], [xz(p) for p in e['geometry']]) for e in E('osm') if e['type'] == 'way' and (e.get('tags') or {}).get('highway') in ('unclassified', 'residential', 'service', 'primary')]
    G = {}; key = lambda p: (round(p[0], 1), round(p[1], 1)); V = {'motorway': 88, 'motorway_link': 50, 'trunk': 65, 'primary': 48, 'secondary': 34}
    out['roads'] = [[1 if t['highway'].startswith('motorway') else 2, rd(thin(P, 25))] for t, P in ways if t.get('highway') in ('motorway', 'trunk', 'primary')]
    for t, P in ways:
        v = V.get(t.get('highway'), 28); ow = t.get('highway', '').startswith('motorway')
        for a, b in zip(P, P[1:]):
            a, b = key(a), key(b); l = math.dist(a, b); G.setdefault(a, []).append((b, l, l / v * 3.6)); G.setdefault(b, [])
            if not ow: G[b].append((a, l, l / v * 3.6))
    # 只保留最大連通塊附近的節點
    out['routes'] = {}
    def go(name, *pts):
        full = []; tot = 0; tm = 0; pts = [xz({'lat': a, 'lon': b}) for a, b in pts]
        def near(p, k=6): return sorted(G, key=lambda n: math.dist(n, p))[:k]
        cur = None
        for p0, p1 in zip(pts, pts[1:]):
            S0 = [cur] if cur else near(p0); T1 = set(near(p1)); Q = [(0, 0, s) for s in S0]; heapq.heapify(Q); D = {s: 0 for s in S0}; pv = {}; end = None
            while Q:
                d, m, u = heapq.heappop(Q)
                if u in T1: end = u; break
                if d > D[u]: continue
                for v, l, w in G[u]:
                    if d + w < D.get(v, 1e18): D[v] = d + w; pv[v] = u; heapq.heappush(Q, (d + w, m + l, v))
            if end is None: print('!!', name, '不通'); return
            r = [end]
            while r[-1] in pv: r.append(pv[r[-1]])
            full += r[::-1]; tot += m; tm += d; cur = end
        out['routes'][name] = {'m': round(tot), 'p': rd(thin(full, 12))}; print(name, round(tot / 1000, 1), 'km', round(tm / 60), 'min')
    Y = (25.2042, 121.6903)
    go('taipei', (25.0484, 121.5172), Y); go('keelung', (25.1316, 121.7354), Y); go('tamsui', (25.1677, 121.4457), (25.2893, 121.5457), Y); go('jinshan', Y, (25.2212, 121.6385)); go('guihou', Y, (25.1950, 121.6868)); go('zhongjiao', Y, (25.2395, 121.6335)); go('juming', Y, (25.2442, 121.6111)); go('shuiwei', Y, (25.2255, 121.6500)); go('laomei', Y, (25.2911, 121.5454)); go('north', Y, (25.2066, 121.6588))
P = set(sys.argv[2:]) or {'cape', 'coast', 'sat', 'routes'}; f = R / 'data/geo.json'
if f.exists() and len(sys.argv) > 2: out.update(json.loads(f.read_text('utf8')))
for n in ('cape', 'coast', 'sat', 'routes'):
    if n in P: globals()[n]()
f.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), 'utf8'); print('geo', f.stat().st_size // 1024, 'KB')
