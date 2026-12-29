// 建模工具：程序化材質、合批、顯示器、儀表、文字板。所有單位為公尺。
import * as T from '../../vendor/three.js';
import { gsap } from '../../vendor/gsap.js';

/* ---------- 亂數（固定種子，每次開啟場景一致） ---------- */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- 程序化貼圖 ---------- */
const texCache = new Map();
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function valueNoise(size, cells, r) { // 可無縫拼接的平滑雜訊
  const g = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells, x0 = fx | 0, y0 = fy | 0;
    let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
    out[y * size + x] = lerp(lerp(g[y0 * cells + x0], g[y0 * cells + x1], tx), lerp(g[y1 * cells + x0], g[y1 * cells + x1], tx), ty);
  }
  return out;
}
export function fbm(size, base, oct, seed) {
  const r = rng(seed), out = new Float32Array(size * size); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) { const n = valueNoise(size, base << o, r); for (let i = 0; i < out.length; i++) out[i] += n[i] * amp; sum += amp; amp *= .5; }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
const painters = {
  matte: (n) => (x, y, i) => 236 + n[i] * 19,
  plaster: (n) => (x, y, i) => 214 + n[i] * 42,
  concrete: (n, m) => (x, y, i) => 176 + n[i] * 62 + (m[i] > .7 ? -14 : 0),
  stone: (n, m) => (x, y, i) => { const row = y >> 7, ox = (x + (row & 1) * 128) & 255, e = Math.min(ox, 255 - ox, y & 127, 127 - (y & 127)); return (e < 3 ? 135 : 190 + ((row * 7 + ((x + (row & 1) * 128) >> 8) * 13) % 5) * 9) + n[i] * 26; },
  brick: (n) => (x, y, i) => { const row = y >> 5, ox = (x + (row & 1) * 32) & 63, e = Math.min(ox, y & 31); return (e < 3 ? 235 : 150 + ((row * 31 + ((x + (row & 1) * 32) >> 6) * 17) % 7) * 11) + n[i] * 20; },
  marble: (n, m) => (x, y, i) => { const v = Math.abs(Math.sin((x + y * .6) * .012 + n[i] * 9)); return 236 - Math.pow(1 - v, 9) * 90 + m[i] * 14; },
  wood: (n, m) => (x, y, i) => { const v = Math.sin(x * .11 + n[i] * 7 + Math.sin(y * .012) * 1.4) * .5 + .5; return 168 + v * 46 + m[i] * 36; },
  metal: (n, m) => (x, y, i) => 206 + n[((y * 512) + (x >> 5)) % n.length] * 34 + m[i] * 12,
  fabric: (n) => (x, y, i) => 205 + ((x & 3) < 2 ? 14 : 0) + ((y & 3) < 2 ? 14 : 0) + n[i] * 20,
  asphalt: (n, m) => (x, y, i) => 150 + m[i] * 60 + ((x * 73 ^ y * 151) & 31),
  grass: (n, m) => (x, y, i) => 142 + n[i] * 18 + m[i] * 50 + (() => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return (v - Math.floor(v)) * 46; })(),
  paving: (n, m) => (x, y, i) => { const e = Math.min(x & 63, y & 63); return (e < 3 ? 130 : 195 + (((x >> 6) * 13 + (y >> 6) * 29) % 6) * 8) + n[i] * 20; },
  rock: (n, m) => (x, y, i) => { const p = m[i] * .7 + n[(y * 3 % 512) * 512 + (x * 3) % 512] * .3, st = n[((y >> 2) * 512 + (x * 2 & 511))] ; return 178 + n[i] * 62 + (st - .5) * 46 - (p < .33 ? (.33 - p) * 420 : 0) + ((x * 57 ^ y * 131) & 11); },
  thatch: (n, m) => (x, y, i) => 150 + n[(y >> 4) * 512 + x] * 70 + m[i] * 30 - ((y & 63) < 5 ? 45 : 0),
  sand: (n, m) => (x, y, i) => 200 + n[i] * 34 + m[i] * 18 + ((x * 57 ^ y * 131) & 7),
};
export function grain(kind) {
  if (texCache.has(kind)) return texCache.get(kind);
  const S = 512, c = canvas(S), g = c.getContext('2d'), im = g.createImageData(S, S), n = fbm(S, 4, 5, 7 + kind.length), m = fbm(S, 32, 3, 19 + kind.length), f = painters[kind](n, m);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, v = f(x, y, i); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  texCache.set(kind, t); return t;
}
/* 材質類別：rough、metal、貼圖、每公尺重複數、凹凸 */
const CLASSES = {
  matte: [.86, 0, 'matte', .5, 0], plaster: [.92, 0, 'plaster', .35, .4], concrete: [.95, 0, 'concrete', .3, .8], stone: [.88, 0, 'stone', .5, 1.4],
  brick: [.93, 0, 'brick', .5, 1.6], marble: [.22, 0, 'marble', .3, 0], wood: [.52, 0, 'wood', .55, .3], floorwood: [.34, 0, 'wood', .4, .2], metal: [.34, .92, 'metal', .8, 0],
  steel: [.5, .75, 'metal', .5, .3], fabric: [.98, 0, 'fabric', 4, .3], asphalt: [.97, 0, 'asphalt', .4, .8], grass: [1, 0, 'grass', .25, 1], paving: [.86, 0, 'paving', .5, 1],
  rock: [.94, 0, 'rock', .34, 2.6], thatch: [1, 0, 'thatch', .5, 2],
  sand: [.98, 0, 'sand', .12, .8], gloss: [.18, .02, null, 1, 0], paint: [.38, .15, null, 1, 0], plastic: [.5, 0, null, 1, 0], skin: [.62, 0, null, 1, 0], gold: [.24, 1, null, 1, 0],
};
const matCache = new Map();
export function mat(cls = 'matte', extra) {
  const key = cls + (extra ? JSON.stringify(extra) : '');
  if (matCache.has(key)) return matCache.get(key);
  let m;
  if (cls === 'glass') m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .05, metalness: 0, transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
  else if (cls === 'glow') m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  else {
    const [rough, metal, map, , bump] = CLASSES[cls];
    m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal });
    if (map) { m.map = grain(map); if (bump) { m.bumpMap = m.map; m.bumpScale = bump; } }
  }
  if (extra) Object.assign(m, extra);
  matCache.set(key, m); return m;
}
const _c = new T.Color(), _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
/* 將幾何套用位置、旋轉、縮放、顏色，並以世界尺度投影 UV */
export function prep(geo, { c = '#fff', p = [0, 0, 0], r = [0, 0, 0], s = 1, uv = .5, keepUV = false } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s));
  g.applyMatrix4(_m);
  const n = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array;
  _c.set(c); const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  if (!keepUV) {
    const U = new Float32Array(n * 2);
    for (let i = 0; i < n; i += 3) {
      const ax = Math.abs(N[i * 3]), ay = Math.abs(N[i * 3 + 1]), az = Math.abs(N[i * 3 + 2]);
      for (let k = i; k < i + 3 && k < n; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; if (ay >= ax && ay >= az) { U[k * 2] = x * uv; U[k * 2 + 1] = z * uv; } else if (ax >= az) { U[k * 2] = z * uv; U[k * 2 + 1] = y * uv; } else { U[k * 2] = x * uv; U[k * 2 + 1] = y * uv; } }
    }
    g.setAttribute('uv', new T.BufferAttribute(U, 2));
  }
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  g.morphAttributes = {};
  return g;
}
export function fuse(parts) { return T.BGU.mergeGeometries(parts.map(([g, o]) => prep(g, o)), false); }

/* ---------- 幾何捷徑（快取） ---------- */
const gc = new Map();
const memo = (k, f) => gc.has(k) ? gc.get(k) : (gc.set(k, f()), gc.get(k));
export const G = {
  box: (w, h, d) => memo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)),
  rbox: (w, h, d, r = .05, s = 2) => memo(`r${w},${h},${d},${r},${s}`, () => new T.RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4))),
  cyl: (a, b, h, n = 20, open = false) => memo(`c${a},${b},${h},${n},${open}`, () => new T.CylinderGeometry(a, b, h, n, 1, open)),
  sph: (r, n = 18, m = 12) => memo(`s${r},${n},${m}`, () => new T.SphereGeometry(r, n, m)),
  dome: (r, n = 24, a = Math.PI / 2) => memo(`d${r},${n},${a}`, () => new T.SphereGeometry(r, n, 12, 0, Math.PI * 2, 0, a)),
  tor: (r, t, n = 28, a = Math.PI * 2) => memo(`t${r},${t},${n},${a}`, () => new T.TorusGeometry(r, t, 8, n, a)),
  cone: (r, h, n = 16) => memo(`k${r},${h},${n}`, () => new T.ConeGeometry(r, h, n)),
  cap: (r, h, n = 10) => memo(`p${r},${h},${n}`, () => new T.CapsuleGeometry(r, h, 4, n)),
  plane: (w, h) => memo(`l${w},${h}`, () => new T.PlaneGeometry(w, h)),
  lathe: (pts, n = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n),
  ext: (pts, d, bevel = 0) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 }); },
  tube: (pts, r, seg = 40, n = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), seg, r, n, closed),
};
/* 合批器：同材質類別的靜態零件合成一個網格，壓低繪製次數 */
export class Batch {
  constructor() { this.m = new Map(); }
  add(geo, cls = 'matte', c = '#ffffff', p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const uv = CLASSES[cls]?.[3] ?? 1; if (!this.m.has(cls)) this.m.set(cls, []);
    this.m.get(cls).push(prep(geo, { c, p, r, s, uv })); return this;
  }
  box(w, h, d, x, y, z, cls, c, r) { return this.add(G.box(w, h, d), cls, c, [x, y, z], r); }
  rbox(w, h, d, x, y, z, cls, c, r, rad = .05) { return this.add(G.rbox(w, h, d, rad), cls, c, [x, y, z], r); }
  cyl(a, b, h, x, y, z, cls, c, r, n = 20) { return this.add(G.cyl(a, b, h, n), cls, c, [x, y, z], r); }
  sph(rad, x, y, z, cls, c, s) { return this.add(G.sph(rad), cls, c, [x, y, z], [0, 0, 0], s); }
  build({ shadow = true } = {}) {
    const g = new T.Group();
    for (const [cls, list] of this.m) { const me = new T.Mesh(T.BGU.mergeGeometries(list, false), mat(cls)); me.castShadow = shadow && cls !== 'glass' && cls !== 'glow'; me.receiveShadow = cls !== 'glow' && cls !== 'glass'; if (cls === 'glass') me.renderOrder = 5; g.add(me); }
    this.m.clear(); return g;
  }
}
/* 實例化：list = [[x,y,z, ry, s, color?], ...] */
export function scatter(geo, material, list, shadow = true) {
  const im = new T.InstancedMesh(geo, material, list.length);
  list.forEach((l, i) => { const s = l[4] ?? 1; _m.compose(_p.set(l[0], l[1], l[2]), _q.setFromEuler(_e.set(0, l[3] || 0, 0)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)); im.setMatrixAt(i, _m); if (l[5]) im.setColorAt(i, _c.set(l[5])); });
  im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); return im;
}
/* ---------- 文字板與顯示器 ---------- */
export const FONT = '"Site Sans","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
export function screen(w, h, draw, { px = 512, emissive = 1, fps = 0, frame = true, frameColor = '#1d2129', lit = false } = {}) {
  const c = canvas(px, Math.round(px * h / w)), g = c.getContext('2d'), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const m = lit ? new T.MeshStandardMaterial({ map: tex, roughness: .8 }) : new T.MeshBasicMaterial({ map: tex, toneMapped: false, color: new T.Color(emissive, emissive, emissive) });
  const o = new T.Group(), face = new T.Mesh(G.plane(w, h), m); face.receiveShadow = lit; o.add(face);
  if (frame) { const f = new T.Mesh(prep(G.rbox(w + .07, h + .07, .05, .02), { c: frameColor }), mat('plastic')); f.position.z = -.028; f.castShadow = true; o.add(f); }
  let last = -1; o.userData.state = {};
  o.userData.redraw = (st, t = 0) => { if (st) Object.assign(o.userData.state, st); g.save(); draw(g, c.width, c.height, o.userData.state, t); g.restore(); tex.needsUpdate = true; };
  o.userData.tick = t => { if (fps && t - last > 1 / fps) { last = t; o.userData.redraw(null, t); } };
  o.userData.redraw(); o.userData.isScreen = true; return o;
}
export function panel(w, h, lines, { bg = '#ffffff', fg = '#1a2340', px = 512, frame = true, frameColor = '#55606f', align = 'center', bar } = {}) {
  return screen(w, h, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H); if (bar) { g.fillStyle = bar; g.fillRect(0, 0, W, H * .06); }
    g.fillStyle = fg; g.textAlign = align; g.textBaseline = 'middle';
    const tot = lines.reduce((a, l) => a + (l[1] || 1), 0), u = H / (tot * 1.35 + .5); let y = u * .4;
    for (const [t, k = 1, col] of lines) { let fs = u * k; g.font = `700 ${fs}px ${FONT}`; const mw = g.measureText(t).width; if (mw > W * .92) { fs *= W * .92 / mw; g.font = `700 ${fs}px ${FONT}`; } g.fillStyle = col || fg; g.fillText(t, align === 'center' ? W / 2 : W * .05, y + u * k * .68); y += u * k * 1.35; }
  }, { px, frame, frameColor, lit: true });
}
/* 指針式儀表 */
export function gauge({ label = '', unit = '', min = 0, max = 100, value = min, r = .3, bands = [], dec = 0 }) {
  const A0 = Math.PI * 1.25, A1 = -Math.PI * .25, ang = v => lerp(A0, A1, clamp((v - min) / (max - min)));
  const st = { v: value };
  const face = screen(r * 2, r * 2, (g, W) => {
    const R = W / 2; g.clearRect(0, 0, W, W); g.fillStyle = '#f7f8f6'; g.beginPath(); g.arc(R, R, R * .97, 0, 7); g.fill();
    for (const [a, b, col] of bands) { g.strokeStyle = col; g.lineWidth = R * .1; g.beginPath(); g.arc(R, R, R * .8, -ang(a), -ang(b)); g.stroke(); }
    g.strokeStyle = '#20262e'; g.fillStyle = '#20262e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${R * .13}px ${FONT}`;
    for (let i = 0; i <= 50; i++) { const v = lerp(min, max, i / 50), a = ang(v), big = i % 10 === 0; g.lineWidth = big ? 4 : 1.6; const r1 = R * .88, r2 = R * (big ? .72 : .8); g.beginPath(); g.moveTo(R + Math.cos(a) * r1, R - Math.sin(a) * r1); g.lineTo(R + Math.cos(a) * r2, R - Math.sin(a) * r2); g.stroke(); if (big) g.fillText(String(Math.round(v * 100) / 100), R + Math.cos(a) * R * .57, R - Math.sin(a) * R * .57); }
    g.font = `700 ${R * .16}px ${FONT}`; g.fillText(label, R, R * 1.36); g.font = `500 ${R * .13}px ${FONT}`; g.fillText(unit, R, R * 1.55);
  }, { px: 256, frame: false, lit: true });
  face.children[0].material.transparent = true;
  const o = new T.Group(); o.add(face);
  const rim = new T.Mesh(prep(G.tor(r, r * .07, 40), { c: '#8d96a0' }), mat('metal')); rim.castShadow = true; o.add(rim);
  const nd = new T.Mesh(prep(G.box(r * .72, r * .035, r * .03), { c: '#c3261d', p: [r * .28, 0, 0] }), mat('paint')); nd.position.z = r * .07; o.add(nd);
  const hub = new T.Mesh(prep(G.cyl(r * .07, r * .07, r * .06), { c: '#23272e', r: [Math.PI / 2, 0, 0] }), mat('paint')); hub.position.z = r * .08; o.add(hub);
  nd.rotation.z = ang(value);
  o.userData.set = (v, d = 1.4) => gsap.to(st, { v, duration: d, ease: 'power2.out', overwrite: true, onUpdate: () => { nd.rotation.z = ang(st.v); } });
  o.userData.get = () => st.v; return o;
}
/* 旗幟：以 SVG 貼圖，頂點隨風飄動 */
const flagTex = new Map(), loader = new T.TextureLoader();
export function flagTexture(code) { if (!flagTex.has(code)) { const t = loader.load(`data/flags/${code}.webp`, undefined, undefined, () => {}); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; flagTex.set(code, t); } return flagTex.get(code); }
const flagU = { value: 0 }; export const flagTime = flagU;
export function flag(code, w = 1.2, h = .8) {
  const g = new T.PlaneGeometry(w, h, 14, 4); g.translate(w / 2, 0, 0);
  const m = new T.MeshStandardMaterial({ map: flagTexture(code), side: T.DoubleSide, roughness: .9 });
  m.onBeforeCompile = s => { s.uniforms.uT = flagU; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n float k=uv.x; transformed.z+=sin(k*7.-uT*4.+float(${(code.charCodeAt(0) % 7)}))*.09*k*${w.toFixed(2)}; transformed.y+=sin(k*4.-uT*3.)*.03*k*${h.toFixed(2)};`); };
  const me = new T.Mesh(g, m); me.castShadow = true; return me;
}
export function flagpole(code, H = 6, w = 1.5) {
  const o = new T.Group(), b = new Batch(); b.cyl(.035, .06, H, 0, H / 2, 0, 'metal', '#d5dade').add(G.sph(.08), 'gold', '#e8b93a', [0, H + .05, 0]).cyl(.22, .28, .16, 0, .08, 0, 'stone', '#b9bcc0'); o.add(b.build());
  const f = flag(code, w, w * .667); f.position.set(.05, H - w * .36, 0); o.add(f); o.userData.flag = f; o.userData.H = H; return o;
}
/* 水面：兩層法線貼圖流動 */
let waterN;
export function water(w, h, { color = '#2b6f8f', deep, rough = .12, scale = .08, seg = 1, opacity = 1, amp = 0 } = {}) {
  if (!waterN) { const S = 256, n = fbm(S, 6, 4, 3), c = canvas(S), g = c.getContext('2d'), im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, dx = n[y * S + (x + 1) % S] - n[y * S + (x + S - 1) % S], dy = n[((y + 1) % S) * S + x] - n[((y + S - 1) % S) * S + x], v = new T.Vector3(-dx * 7, -dy * 7, 1).normalize(); im.data[i * 4] = v.x * 127 + 128; im.data[i * 4 + 1] = v.y * 127 + 128; im.data[i * 4 + 2] = v.z * 127 + 128; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); waterN = c; }
  const t = new T.CanvasTexture(waterN); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w * scale, h * scale);
  const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: .1, normalMap: t, normalScale: new T.Vector2(.55, .55), transparent: opacity < 1, opacity });
  const u = { value: 0 };
  m.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.z+=(sin(position.x*.35+uT*1.1)+sin(position.y*.5-uT*.9)+sin((position.x+position.y)*.22+uT*.7))*${(amp / 3).toFixed(4)};`); s.fragmentShader = 'uniform float uT;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `vec3 mapN=(texture2D(normalMap,vNormalMapUv+uT*vec2(.012,.008)).xyz+texture2D(normalMap,vNormalMapUv*1.7-uT*vec2(.009,.013)).xyz)-1.; mapN.xy*=normalScale; normal=normalize(tbn*mapN);`); };
  const me = new T.Mesh(new T.PlaneGeometry(w, h, seg, seg), m); me.rotation.x = -Math.PI / 2; me.receiveShadow = true; me.userData.tick = tt => { u.value = tt; }; return me;
}
/* 樹：低多邊形樹冠 + 樹幹，回傳可實例化幾何 */
export function treeGeo(kind = 'broad', seed = 1) {
  const r = rng(seed), parts = [];
  if (kind === 'broad') { parts.push([G.cyl(.09, .16, 1.8, 7), { c: '#5d4a39', p: [0, .9, 0] }]); for (let i = 0; i < 7; i++) { const a = r() * 6.3, d = r() * .8; parts.push([new T.IcosahedronGeometry(.75 + r() * .5, 1), { c: ['#4d7a3a', '#5b8a45', '#416c34'][i % 3], p: [Math.cos(a) * d, 2.2 + r() * 1.3, Math.sin(a) * d], s: [1, .85, 1] }]); } }
  if (kind === 'oak') { // 遠景闊葉樹：不規則葉叢，平面著色
    parts.push([G.cyl(.09, .17, 1.7, 7), { c: '#4f4436', p: [0, .85, 0] }]); for (let i = 0; i < 16; i++) { const a = r() * 6.3, y = r(), d = Math.sqrt(1 - (y - .4) ** 2) * (.35 + r() * .75), g = new T.IcosahedronGeometry(.42 + r() * .34, 2), P = g.attributes.position, h = (x, y2, z) => { const v = Math.sin(x * 91.7 + y2 * 47.3 + z * 63.1 + i) * 4375.5; return v - Math.floor(v); }; for (let k = 0; k < P.count; k++) { const q = .74 + h(Math.round(P.getX(k) * 50), Math.round(P.getY(k) * 50), Math.round(P.getZ(k) * 50)) * .5; P.setXYZ(k, P.getX(k) * q, P.getY(k) * q, P.getZ(k) * q); } g.computeVertexNormals(); parts.push([g, { c: ['#4a6330', '#5a7338', '#3e562b', '#6a7d40'][i % 4], p: [Math.cos(a) * d, 1.5 + y * 1.7, Math.sin(a) * d], s: [1.05, .8, 1.05] }]); }
  }
  if (kind === 'pine') { parts.push([G.cyl(.08, .14, 1.2, 7), { c: '#5a4636', p: [0, .6, 0] }]); for (let i = 0; i < 5; i++) parts.push([G.cone(1.05 - i * .18, 1.2, 9), { c: ['#2f5a3c', '#376545'][i % 2], p: [0, 1.4 + i * .6, 0], r: [0, i, 0] }]); }
  if (kind === 'palm') { for (let i = 0; i < 6; i++) parts.push([G.cyl(.1 - i * .006, .12 - i * .006, .85, 7), { c: '#8a7355', p: [Math.sin(i * .16) * .3, .42 + i * .8, 0], r: [0, 0, -.08] }]); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; for (let k = 0; k < 4; k++) parts.push([G.box(.52, .03, .3 - k * .055), { c: k % 2 ? '#5c8a3a' : '#4f7d34', p: [Math.cos(a) * (.3 + k * .45) + .29, 4.95 - k * k * .13, -Math.sin(a) * (.3 + k * .45)], r: [0, a, -.12 - k * .26] }]); } }
  return fuse(parts);
}
export { T, gsap };
