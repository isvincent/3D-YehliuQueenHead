// 可動人物：關節階層 + 頂點色合併幾何，支援站、坐、走、說話、揮手、操作等動作
import { T, G, fuse, mat, rng } from './kit.js';
const cache = new Map();
const SK = ['#f0c8a8', '#e3b08c', '#c98f68', '#a06d49', '#7a4f35'];
const geo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const mesh = g => { const m = new T.Mesh(g, mat('matte')); m.castShadow = true; m.receiveShadow = true; return m; };
const ell = pts => G.lathe(pts, 14);

export function person(o = {}) {
  o = { skin: 1, hair: '#3a2c22', top: '#2c3a55', bottom: '#262b36', shoes: '#1c1a19', shirt: '#f2f2ee', style: 'suit', sex: 'm', h: 1.72, hat: null, tie: '#7d2230', beard: false, glasses: false, vest: null, ...o };
  const sk = typeof o.skin === 'number' ? SK[o.skin] : o.skin, f = o.sex === 'f', key = JSON.stringify(o);
  const root = new T.Group(), hips = new T.Group(); hips.position.y = .93; root.add(hips);
  const skirt = o.style === 'dress' || o.style === 'robe', tunic = o.style === 'tunic';
  /* 軀幹 */
  const torso = new T.Group(); hips.add(torso);
  const w = f ? .9 : 1;
  torso.add(mesh(geo('t' + key, () => {
    const P = [], c = o.top;
    P.push([ell([[0, -.1], [.158, -.1], [.164, -.03], [.16, .04], [f ? .128 : .152, .18], [.17 * w, .34], [.182 * w, .43], [.165 * w, .495], [.1, .54], [.055, .56], [0, .562]]), { c, s: [1.14, 1, .72] }]);
    P.push([G.cyl(f ? .044 : .052, .066, .1, 12), { c: sk, p: [0, .58, .002] }]);
    if (o.style === 'suit') {
      P.push([G.ext([[-.06, .53], [.06, .53], [0, .25]], .012), { c: o.shirt, p: [0, .018, .168], r: [-.13, 0, 0] }]);
      if (!f && o.tie) P.push([G.ext([[-.016, .52], [.016, .52], [.026, .31], [0, .28], [-.026, .31]], .012), { c: o.tie, p: [0, .018, .176], r: [-.13, 0, 0] }]);
      const lp = new T.Color(c).offsetHSL(0, 0, .045).getStyle();
      for (const s of [-1, 1]) P.push([G.box(.032, .27, .012), { c: lp, p: [s * .05, .4, .124], r: [-.13, 0, s * -.21] }]);
      P.push([G.sph(.009, 6, 5), { c: '#111', p: [0, .2, .118] }]);
    }
    if (o.vest) { P.push([ell([[.17, .0], [.168, .02], [.16, .18], [.186 * w, .36], [.188 * w, .43], [.14, .5]]), { c: o.vest, s: [1.12, 1, .74] }]); for (const y of [.1, .27]) P.push([G.cyl(.168 + (y > .2 ? .012 : 0), .165 + (y > .2 ? .005 : 0), .035, 14, true), { c: '#e9eef0', p: [0, y, 0], s: [1.13, 1, .76] }]); }
    if (o.badge) P.push([G.box(.05, .035, .008), { c: o.badge, p: [.085, .39, .118] }]);
    // 皮革與羊毛束腰衣、毛皮披肩（新石器時代人物的推測服裝）
    if (tunic) { P.push([ell([[.262, -.42], [.255, -.4], [.225, -.2], [.19, -.02], [.168, .1], [.16, .16]]), { c, s: [1.08, 1, .86] }], [G.tor(.17, .014, 24), { c: '#4a3423', p: [0, .1, 0], r: [Math.PI / 2, 0, 0], s: [1.1, .84, 1] }], [G.box(.05, .11, .05), { c: '#5d4029', p: [.15, .04, .09] }]); }
    if (o.cape) P.push([ell([[.262, .06], [.268, .1], [.248, .3], [.215, .45], [.12, .535], [.07, .56]]), { c: o.cape, p: [0, .012, -.022], s: [1.12, 1, .82] }], [G.tor(.105, .034, 18), { c: o.cape, p: [0, .535, -.008], r: [Math.PI / 2, 0, 0], s: [1.15, .95, 1] }], [G.cyl(.013, .013, .05, 8), { c: '#e9dcc0', p: [.02, .47, .155], r: [0, 0, 1.2] }]);
    if (o.beads) P.push([G.tor(.075, .009, 20), { c: o.beads, p: [0, .5, .06], r: [1.05, 0, 0], s: [1.1, 1.15, 1] }]);
    if (skirt) P.push([ell([[.3, -.86], [.29, -.84], [.235, -.4], [.205, -.12], [.182, 0], [.158, .1], [.14, .13]]), { c: o.style === 'robe' ? c : o.bottom, s: [1.08, 1, .84] }]);
    else P.push([ell([[0, -.14], [.1, -.135], [.145, -.09], [.15, .03]]), { c: o.bottom, s: [1.1, 1, .72] }]);
    return fuse(P);
  })));
  /* 頭 */
  const head = new T.Group(); head.position.set(0, .612, .012); torso.add(head);
  head.add(mesh(geo('h' + key, () => {
    const P = [[G.sph(.105, 20, 16), { c: sk, p: [0, .1, 0], s: [.88, 1.14, .98] }], [G.sph(.07, 14, 10), { c: sk, p: [0, .035, .025], s: [.94, .8, 1] }], [G.cone(.017, .045, 8), { c: sk, p: [0, .088, .108], r: [.35, 0, 0] }]];
    for (const s of [-1, 1]) {
      P.push([G.sph(.0145, 10, 8), { c: '#fbfaf7', p: [s * .036, .113, .088], s: [1.15, .75, .7] }], [G.sph(.0078, 8, 6), { c: '#2d211a', p: [s * .036, .113, .0965] }]);
      P.push([G.box(.034, .007, .01), { c: o.hair === '#ffffff' ? '#cfcfcf' : o.hair, p: [s * .037, .137, .092], r: [0, s * .25, s * -.08] }], [G.sph(.02, 8, 6), { c: sk, p: [s * .094, .095, -.004], s: [.45, 1, .8] }]);
      if (o.glasses) P.push([G.tor(.021, .003, 14), { c: '#222', p: [s * .037, .113, .104] }]);
    }
    P.push([G.box(.04, .008, .008), { c: f ? '#b1454a' : '#a2604f', p: [0, .045, .093] }]);
    const cover = o.hat === 'hijab';
    if (!cover && o.hair) {
      P.push([G.dome(.111, 22, Math.PI * .5), { c: o.hair, p: [0, .118, -.014], r: [-.42, 0, 0], s: [.93, 1.12, 1.03] }], [G.sph(.1, 16, 12), { c: o.hair, p: [0, .1, -.03], s: [.96, 1.08, .88] }]); if (!o.hat) P.push([G.sph(.05, 12, 8), { c: o.hair, p: [-.034, .2, .052], r: [.5, 0, .25], s: [1.3, .62, 1] }], [G.sph(.05, 12, 8), { c: o.hair, p: [.032, .206, .05], r: [.5, 0, -.35], s: [1.35, .6, 1] }], [G.sph(.055, 12, 8), { c: o.hair, p: [.012, .222, .0], s: [1.35, .5, 1.3] }]); for (const s of [-1, 1]) P.push([G.box(.012, .055, .03), { c: o.hair, p: [s * .088, .115, .03] }]);
      if (f) { P.push([G.cap(.066, .1, 12), { c: o.hair, p: [0, .02, -.058], s: [1.48, 1, .8] }]); for (const s of [-1, 1]) P.push([G.cap(.026, .13, 8), { c: o.hair, p: [s * .088, .055, -.004], r: [.08, 0, s * .06], s: [.8, 1, 1.5] }]); }
    }
    if (o.beard) P.push([G.sph(.066, 14, 10), { c: o.hair, p: [0, .022, .036], s: [1.02, .72, 1] }], [G.box(.052, .012, .01), { c: o.hair, p: [0, .06, .1] }]);
    if (cover) P.push([G.sph(.123, 18, 14), { c: o.hatColor || '#4a5f7a', p: [0, .105, -.022], s: [.95, 1.12, .96] }], [ell([[.16, -.12], [.12, -.03], [.09, .04]]), { c: o.hatColor || '#4a5f7a', s: [1.1, 1, .85] }]);
    if (o.hat === 'helmet') P.push([G.dome(.128, 20), { c: o.hatColor || '#f0b400', p: [0, .13, 0], s: [1, 1, 1.08] }], [G.cyl(.15, .15, .012, 20), { c: o.hatColor || '#f0b400', p: [0, .132, .02], s: [.92, 1, 1.12] }]);
    if (o.hat === 'cap') P.push([G.cyl(.112, .117, .07, 18), { c: o.hatColor || '#22324a', p: [0, .185, 0] }], [G.cyl(.13, .125, .02, 18), { c: o.hatColor || '#22324a', p: [0, .222, 0] }], [G.cyl(.085, .085, .012, 16), { c: '#15181c', p: [0, .158, .07], s: [1, 1, .8] }]);
    if (o.hat === 'fedora') P.push([G.cyl(.09, .112, .1, 18), { c: o.hatColor || '#4a4036', p: [0, .22, 0] }], [G.cyl(.175, .175, .012, 24), { c: o.hatColor || '#4a4036', p: [0, .172, 0] }], [G.cyl(.114, .115, .025, 18), { c: '#1c1814', p: [0, .184, 0] }]);
    if (o.hat === 'straw') P.push([G.cyl(.08, .118, .09, 18), { c: '#d9bc7a', p: [0, .21, 0] }], [G.cyl(.21, .22, .012, 24), { c: '#d9bc7a', p: [0, .168, 0] }]);
    if (o.hat === 'keffiyeh') P.push([G.sph(.126, 18, 14), { c: o.hatColor || '#f4f2ec', p: [0, .115, -.026], s: [.96, 1.08, .96] }], [G.cap(.085, .2, 10), { c: o.hatColor || '#f4f2ec', p: [0, -.04, -.075], s: [1.5, 1, .55] }], [G.tor(.108, .009, 24), { c: '#1b1b1b', p: [0, .19, -.012], r: [1.45, 0, 0] }], [G.tor(.106, .009, 24), { c: '#1b1b1b', p: [0, .207, -.012], r: [1.45, 0, 0] }]);
    return fuse(P);
  })));
  /* 手臂與腿 */
  const slv = o.style === 'tee' ? sk : o.top, armU = f ? .04 : .048;
  const limb = (parent, x, y, k, build) => { const j = new T.Group(); j.position.set(x, y, 0); parent.add(j); j.add(mesh(geo(k + key, build))); return j; };
  const arms = [-1, 1].map(s => {
    const u = limb(torso, s * (.192 * w), .462, 'ua', () => fuse([[G.sph(armU * 1.16, 12, 10), { c: o.top, p: [0, -.006, 0], s: [1, 1.05, 1.02] }], [G.cyl(armU * 1.1, armU * .92, .28, 10), { c: o.style === 'tee' ? sk : o.top, p: [0, -.14, 0] }], ...(o.style === 'tee' ? [[G.cyl(armU * 1.3, armU * 1.28, .13, 10), { c: o.top, p: [0, -.06, 0] }]] : [])]));
    const l = limb(u, 0, -.28, 'la', () => fuse([[G.sph(armU * .92, 8, 6), { c: slv }], [G.cyl(armU * .9, armU * .66, .24, 10), { c: slv, p: [0, -.12, 0] }], [G.cyl(armU * .7, armU * .7, .018, 10), { c: o.style === 'suit' ? o.shirt : slv, p: [0, -.243, 0] }], [G.sph(.036, 10, 8), { c: o.gloves || sk, p: [0, -.292, .004], s: [.62, 1.25, .95] }], [G.cap(.0105, .03, 6), { c: o.gloves || sk, p: [0, -.28, .034], r: [-.5, 0, 0] }], ...[-1, 0, 1].map(i => [G.cap(.0092, .035, 6), { c: o.gloves || sk, p: [0, -.338, i * .017] }])]));
    return { u, l, s };
  });
  const legs = [-1, 1].map(s => {
    const u = limb(hips, s * .082, -.06, 'ul', () => fuse([[G.cyl(.078, .058, .42, 12), { c: skirt ? sk : o.bottom, p: [0, -.21, 0] }], [G.sph(.079, 10, 8), { c: o.bottom }]]));
    const l = limb(u, 0, -.42, 'll', () => fuse([[G.sph(.058, 8, 6), { c: skirt ? sk : o.bottom }], [G.cyl(.056, .046, .4, 12), { c: skirt ? sk : o.bottom, p: [0, -.2, 0] }], [G.rbox(.086, .062, .235, .028), { c: o.shoes, p: [0, -.42, .045] }]]));
    return { u, l, s };
  });
  root.scale.setScalar(o.h / 1.72);
  /* 動作 */
  const seed = rng((o.seed || 1) * 97 + key.length)() * 10;
  const st = { pose: o.pose || 'stand', path: null, sp: 1, wave: 0, look: null, talk: 0, y0: 0 };
  const set = (j, x, y = 0, z = 0) => { const k = .16; j.rotation.x += (x - j.rotation.x) * k; j.rotation.y += (y - j.rotation.y) * k; j.rotation.z += (z - j.rotation.z) * k; };
  const v = new T.Vector3();
  const api = {
    root, state: st, head, torso, hips, handR: arms[1].l, handL: arms[0].l,
    walk(pts, speed = 1.1, loop = true) { st.path = pts.map(p => new T.Vector3(p[0], p[1] || 0, p[2])); st.i = 0; st.sp = speed; st.loop = loop; st.pose = 'walk'; root.position.copy(st.path[0]); return api; },
    wave(d = 2.6) { st.wave = d; return api; }, talk(d = 4) { st.talk = d; return api; }, lookAt(p) { st.look = p; return api; }, pose(p) { st.pose = p; return api; },
    hold(obj, p = [0, -.3, .05], r = [0, 0, 0], left) { obj.position.set(...p); obj.rotation.set(...r); (left ? arms[0] : arms[1]).l.add(obj); return api; },
    tick(t, dt) {
      const p = t + seed, b = Math.sin(p * 1.7) * .012; st.wave = Math.max(0, st.wave - dt); st.talk = Math.max(0, st.talk - dt);
      const L = arms[0], R = arms[1]; let hy = .93; torso.scale.set(1, 1 + b * .25, 1 + b * .6);
      if (st.pose === 'walk' && st.path) {
        const tg = st.path[(st.i + 1) % st.path.length]; v.subVectors(tg, root.position); const d = v.length(), step = st.sp * dt;
        if (d < step + .02) { if (!st.loop && st.i + 2 >= st.path.length) { st.pose = 'stand'; st.onEnd?.(); } else st.i = (st.i + 1) % st.path.length; }
        else { root.position.addScaledVector(v, step / d); const a = Math.atan2(v.x, v.z); let da = a - root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); root.rotation.y += da * Math.min(1, dt * 7); }
        const w = Math.sin(p * 5.2 * st.sp / 1.1), c = Math.cos(p * 5.2 * st.sp / 1.1);
        set(legs[0].u, -w * .5); set(legs[1].u, w * .5); set(legs[0].l, Math.max(0, c) * .75 + .06); set(legs[1].l, Math.max(0, -c) * .75 + .06);
        set(L.u, w * .42, 0, -.08); set(R.u, -w * .42, 0, .08); set(L.l, -.35); set(R.l, -.35); set(torso, .04, w * .06); hy += Math.abs(c) * .018;
      } else if (st.pose === 'haul') { // 拉繩：身體前傾，手握肩上的繩子；st.mv 為步伐強度
        const m = st.mv ?? 1, w = Math.sin(p * 3.4), c = Math.cos(p * 3.4); set(legs[0].u, -.25 - w * .38 * m); set(legs[1].u, -.25 + w * .38 * m); set(legs[0].l, .5 + Math.max(0, c) * .5 * m); set(legs[1].l, .5 + Math.max(0, -c) * .5 * m);
        set(torso, .34 + .16 * m); set(head, -.3); set(L.u, -.75, .2, .12); set(L.l, -1.5); set(R.u, -.35, -.1, .1); set(R.l, -1.75); hy -= .1;
      } else if (st.pose === 'kneel') {
        hy = .5; set(legs[0].u, -1.45); set(legs[0].l, 1.5); set(legs[1].u, -.1); set(legs[1].l, 1.65); set(torso, .3); set(head, .25); set(L.u, -.7, 0, -.05); set(L.l, -.8); set(R.u, -1.15 + Math.sin(p * 5) * (st.mv ?? 1) * .35, 0, .05); set(R.l, -.8);
      } else if (/^sit/.test(st.pose)) {
        hy = .5; for (const g of legs) { set(g.u, -1.5, 0, g.s * .06); set(g.l, 1.5); }
        if (st.pose === 'sit-write') { set(L.u, -.7, 0, -.1); set(L.l, -.95, 0, .3); set(R.u, -.78 + Math.sin(p * 3) * .02, Math.sin(p * 5) * .04, .02); set(R.l, -.85, 0, -.25); set(torso, .16); set(head, .3); }
        else if (st.pose === 'sit-type') { set(L.u, -.65, 0, -.06); set(L.l, -1 + Math.sin(p * 9) * .05); set(R.u, -.65, 0, .06); set(R.l, -1 + Math.cos(p * 8) * .05); set(torso, .07); set(head, .1, Math.sin(p * .5) * .2); }
        else { set(L.u, -.6, 0, -.1); set(L.l, -.75, 0, .15); set(R.u, -.6, 0, .1); set(R.l, -.75, 0, -.15); set(torso, .02); set(head, .02, Math.sin(p * .45) * .3); }
      } else {
        const sway = Math.sin(p * .6) * .02;
        for (const g of legs) { set(g.u, 0, 0, g.s * .04); set(g.l, .03); } set(torso, 0, sway * 2, sway);
        const A = { stand: [[.02, 0, -.09], -.16, [.02, 0, .09], -.16], hold: [[-.55, 0, -.06], -1.05, [-.55, 0, .06], -1.05], desk: [[-.7, 0, -.1], -.55, [-.7, 0, .1], -.55 + Math.sin(p * 4) * .1], phone: [[.02, 0, -.09], -.16, [-.5, 0, .25], -2.2], point: [[.02, 0, -.09], -.16, [-1.35, .1, .15], -.12], cross: [[-.55, .5, -.1], -1.4, [-.55, -.5, .1], -1.4], work: [[-.9 + Math.sin(p * 2.4) * .25, 0, -.05], -.7, [-.9 + Math.sin(p * 2.4 + .4) * .25, 0, .05], -.7], push: [[-1.2, 0, -.1], -.25, [-1.2, 0, .1], -.25], hammer: [[-.2, 0, -.15], -.6, [-1.5 + Math.sin(p * 6) * .7, 0, .15], -.7], cheer: [[-2.7 + Math.sin(p * 7) * .15, 0, -.25], -.3, [-2.7 - Math.sin(p * 7) * .15, 0, .25], -.3], shield: [[-.3, 0, -.1], -.5, [-2.3, -.4, .1], -1.4] }[st.pose] || [[.02, 0, -.09], -.16, [.02, 0, .09], -.16];
        set(L.u, ...A[0]); set(L.l, A[1]); set(R.u, ...A[2]); set(R.l, A[3]); if (st.pose === 'cheer') hy += Math.abs(Math.sin(p * 7)) * .04;
        set(head, .02 + Math.sin(p * .7) * .03, Math.sin(p * .4) * .22);
      }
      if (st.talk > 0) { set(R.u, -.55 + Math.sin(p * 2.6) * .18, 0, .18); set(R.l, -1.1 + Math.sin(p * 3.3) * .3); if (!/^sit/.test(st.pose)) { set(L.u, -.35 + Math.sin(p * 2.1) * .12, 0, -.14); set(L.l, -.95); } head.rotation.x += Math.sin(p * 8) * .006; }
      if (st.wave > 0) { set(R.u, -2.5, 0, .35); set(R.l, -.35, 0, Math.sin(p * 9) * .5); }
      if (st.look) { v.copy(st.look); root.worldToLocal(v); const a = Math.max(-1.1, Math.min(1.1, Math.atan2(v.x, v.z))); set(head, Math.max(-.4, Math.min(.4, -Math.atan2(v.y - 1.6, Math.hypot(v.x, v.z)))), a); }
      hips.position.y += (hy - hips.position.y) * .2;
    },
  };
  root.userData.person = api; for (let i = 0; i < 40; i++) api.tick(0, 0);
  return api;
}
/* 群眾：list=[x,y,z,ry,s,衣色]；衣服染色、膚色與頭髮固定 */
export function crowd(list, sit = false, tunic = false) {
  const g = new T.Group(), r = rng(list.length), body = fuse([[G.cap(.15, .34, 8), { p: [0, sit ? .75 : 1.18, 0], s: [1.12, 1, .75] }], [G.cap(.05, .38, 6), { p: [-.21, sit ? .78 : 1.13, .04], r: [-.25, 0, -.12] }], [G.cap(.05, .38, 6), { p: [.21, sit ? .78 : 1.13, .04], r: [-.25, 0, .12] }], ...(tunic ? [[ell([[.27, 0], [.24, .2], [.16, .5]]), { p: [0, .52, 0], s: [1, 1, .82] }], [ell([[.27, 0], [.25, .22], [.1, .42]]), { p: [0, 1.12, -.01], s: [1, 1, .8] }]] : [])]);
  const rest = crowdRest(sit); const mk = (geo, l) => { const im = new T.InstancedMesh(geo, mat('matte'), l.length), o = new T.Object3D(); l.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.y = p[3] || 0; o.scale.setScalar(p[4] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (p[5]) im.setColorAt(i, new T.Color(p[5])); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); return im; };
  g.userData.body = mk(body, list); mk(rest[0], list.map(p => { const q = p.slice(); q[5] = SK[Math.floor(r() * 3.4)]; return q; })); mk(rest[1], list.map(p => { const q = p.slice(); q[5] = ['#3a2c22', '#1f1a17', '#6b4e33', '#8f8b86', '#b08d57'][Math.floor(r() * 5)]; return q; })); return g;
}
const cr = {};
function crowdRest(sit) { return cr[sit] ||= [fuse([[G.sph(.105, 12, 10), { p: [0, sit ? 1.2 : 1.63, 0], s: [.88, 1.14, 1] }], [G.cyl(.05, .055, .12, 8), { p: [0, sit ? 1.08 : 1.51, 0] }]]), fuse([[G.dome(.114, 12), { p: [0, sit ? 1.215 : 1.645, -.014], r: [-.3, 0, 0], s: [.95, 1.14, 1] }], ...(sit ? [[G.box(.32, .14, .44), { c: '#777', p: [0, .5, .14] }]] : [[G.cyl(.075, .055, .9, 8), { c: '#777', p: [-.085, .46, 0] }], [G.cyl(.075, .055, .9, 8), { c: '#777', p: [.085, .46, 0] }]])])]; }
