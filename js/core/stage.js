// 舞台：渲染器、鏡頭、分區（場景）、天空、點選與拖曳、自動畫質
import { T, gsap, mat, flagTime, clamp } from './kit.js';
import { person } from './people.js';
const V = (a) => new T.Vector3(...a);

export class Zone {
  constructor(id, stage) { this.id = id; this.stage = stage; this.group = new T.Group(); this.ticks = []; this.picks = []; this.labels = []; this.people = []; this.acts = {}; this.home = { p: [12, 8, 14], t: [0, 1, 0] }; this.limits = { min: 1.5, max: 60, low: .1 }; this.env = {}; this.tl = []; }
  add(o, x, y, z, ry) { if (x !== undefined) o.position.set(x, y, z); if (ry) o.rotation.y = ry; this.group.add(o); if (o.userData?.tick) this.ticks.push(o.userData.tick); o.traverse?.(c => { if (c !== o && c.userData.isScreen && c.userData.tick) this.ticks.push(c.userData.tick); }); return o; }
  tick(f) { this.ticks.push(f); return f; }
  person(opt, x = 0, y = 0, z = 0, ry = 0, name, lines) {
    const p = person({ seed: this.people.length + 1, ...opt }); p.root.position.set(x, y, z); p.root.rotation.y = ry; p.base = { x, y, z, ry, pose: opt.pose || 'stand' }; this.group.add(p.root); this.people.push(p);
    if (name) this.pick(p.root, { name, person: p, lines }); return p;
  }
  pick(obj, info) { obj.userData.pick = info; info.obj = obj; if (info.drag) { info.origin = obj.position.clone(); } this.picks.push(obj); return obj; }
  label(text, pos, { cls = '', far = 200, near = 0, on = true, pick } = {}) { const l = { text, pos: Array.isArray(pos) ? V(pos) : pos, cls, far, near, on, pick, el: null }; this.labels.push(l); return l; }
  // 導覽動作用的補間：換段時統一清除
  to(obj, vars) { const tw = gsap.to(obj, vars); this.tl.push(tw); return tw; }
  after(s, f) { const tw = gsap.delayedCall(s, f); tw._isCall = true; this.tl.push(tw); return tw; }
  clearTweens() { const l = this.tl; this.tl = []; for (const t of l) { if (t._isCall || t.repeat() === -1) t.kill(); else { t.totalProgress(1); t.kill(); } } }
}

const SKY_FS = `varying vec3 vP; uniform vec3 top,hor,gnd,sunC,sunD; uniform float cl,uT,st;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){vec3 d=normalize(vP);float y=d.y;vec3 c=y>0.?mix(hor,top,pow(clamp(y,0.,1.),.55)):mix(hor,gnd,clamp(-y*6.,0.,1.));float s=max(dot(d,normalize(sunD)),0.);c+=sunC*(pow(s,900.)*4.+pow(s,24.)*.22);
if(y>.015&&cl>0.){vec2 q=d.xz/(y+.12)*1.1+uT*.004;float k=smoothstep(1.-cl,1.-cl+.32,fb(q));c=mix(c,mix(vec3(1.),hor,.35)*(.72+.3*fb(q*2.+3.)),k*smoothstep(.015,.2,y)*.85);}
if(st>0.&&y>0.){vec2 q=vec2(atan(d.z,d.x)*150.,y*190.);vec2 i=floor(q);float r=h(i),m=smoothstep(.984,1.,r)*smoothstep(.3,.02,length((fract(q)-.5)*vec2(sqrt(max(.02,1.-d.y*d.y)),1.)))*1.5;c+=vec3(.8,.88,1.)*m*st*(.6+.4*sin(uT*2.+r*900.))*smoothstep(0.,.25,y);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export class Stage {
  constructor(canvas, labelRoot) {
    this.canvas = canvas; this.labelRoot = labelRoot; this.zones = new Map(); this.builders = {}; this.on = {}; this.t = 0; this.insets = { l: 0, r: 0, t: 0, b: 0 };
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(42, 1, .08, 900); this.cam.position.set(12, 8, 14);
    this.ctl = new T.OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enableDamping: true, dampingFactor: .08, maxPolarAngle: Math.PI * .495, zoomSpeed: .8, rotateSpeed: .7, screenSpacePanning: false });
    this.ctl.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };
    this.ctl.addEventListener('start', () => { this.flyTw?.kill(); this.userMoved = true; });
    this.hemi = new T.HemisphereLight('#dfe9ff', '#8a7c68', .8); this.sun = new T.DirectionalLight('#fff3dc', 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .035;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.skyU = { top: { value: new T.Color() }, hor: { value: new T.Color() }, gnd: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: new T.Vector3(1, 1, 1) }, cl: { value: 0 }, uT: { value: 0 }, st: { value: 0 } };
    this.sky = new T.Mesh(new T.SphereGeometry(700, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: this.skyU, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}', fragmentShader: SKY_FS })); this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.scene.add(this.sky);
    this.pmrem = new T.PMREMGenerator(r); this.ray = new T.Raycaster(); this.ptr = new T.Vector2();
    this.dprMax = Math.min(devicePixelRatio || 1, 1.75); this.dpr = Math.min(this.dprMax, 1.25); this.ft = 16; this.quality = 'auto';
    this.bindPointer(); addEventListener('resize', () => this.resize()); this.resize();
    this.clock = new T.Timer(); r.setAnimationLoop(() => this.frame());
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.on.lost?.(); });
  }
  define(id, build) { this.builders[id] = build; }
  resize() { const w = this.W = innerWidth, h = this.H = innerHeight; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.applyInsets(); }
  setInsets(i) { this.insets = i; this.applyInsets(); }
  applyInsets() { const { W, H, insets: i, cam } = this; cam.aspect = W / H; cam.setViewOffset(W, H, (i.r - i.l) / 2, (i.b - i.t) / 2, W, H); cam.updateProjectionMatrix(); }
  /* 依可視區域大小把鏡頭往後拉，直式手機也看得到完整構圖 */
  fit(p, t) { if (p[3]) return V(p.slice(0, 3)); const i = this.insets, w = Math.max(120, this.W - i.l - i.r), h = Math.max(120, this.H - i.t - i.b), k = clamp(Math.max(this.H / h, 1.35 * this.H / w) * .7, .85, 2.6); const a = V(p), b = V(t); return a.sub(b).multiplyScalar(k).add(b); }
  async show(id) {
    if (this.zone?.id === id) return this.zone;
    this.on.loading?.(true); await new Promise(r => setTimeout(r, 30));
    if (!this.zones.has(id)) { const z = new Zone(id, this); await this.builders[id](z); this.zones.set(id, z); z.group.visible = false; this.scene.add(z.group); }
    const z = this.zones.get(id); if (this.zone) { this.zone.group.visible = false; this.zone.clearTweens(); this.zone.onHide?.(); }
    this.zone = z; z.group.visible = true; this.applyEnv(z); this.labelRoot.replaceChildren(); z.labels.forEach(l => l.el = null); this.jump(z.home.p, z.home.t); z.onShow?.();
    this.r.compile(this.scene, this.cam); this.on.zone?.(z); this.on.loading?.(false); return z;
  }
  applyEnv(z) {
    const e = { top: '#3f7fc9', hor: '#cfe0ee', gnd: '#8d8f86', sun: '#fff0d6', sunI: 2.8, sunP: [18, 30, 14], hemi: .55, hs: '#dfe9ff', hg: '#8a7c68', cloud: .45, shadow: 26, envI: .75, exp: 1, fog: null, sky: true, stars: 0, near: .08, far: 900, name: '_', ...z.env }; z.envNow = e; if (this.cam.near !== e.near || this.cam.far !== e.far) { this.cam.near = e.near; this.cam.far = e.far; this.cam.updateProjectionMatrix(); }
    this.skyU.top.value.set(e.top); this.skyU.hor.value.set(e.hor); this.skyU.gnd.value.set(e.gnd); this.skyU.sunC.value.set(e.sun).multiplyScalar(e.sunI > .5 ? 1 : .25); this.skyU.sunD.value.set(...e.sunP); this.skyU.cl.value = e.cloud; this.skyU.st.value = e.stars; this.sky.visible = e.sky;
    this.scene.background = e.sky ? null : new T.Color(e.bg || '#20242c');
    z.envTexs ||= {}; z.envTex = z.envTexs[e.name]; if (!z.envTex && e.lerping) z.envTex = this.scene.environment; else if (!z.envTex) { if (e.sky) { this.skyU.cl.value = Math.min(e.cloud, .3); const s = new T.Scene(), m = this.sky.clone(); s.add(m); m.frustumCulled = false; z.envTex = this.pmrem.fromScene(s, 0, .1, 900).texture; this.skyU.cl.value = e.cloud; } else z.envTex = this.pmrem.fromScene(new T.RoomEnvironment(), .04).texture; z.envTexs[e.name] = z.envTex; }
    this.scene.environment = z.envTex; this.scene.environmentIntensity = e.envI; this.hemi.intensity = e.hemi; this.hemi.color.set(e.hs); this.hemi.groundColor.set(e.hg); this.r.toneMappingExposure = e.exp;
    this.scene.fog = e.fog ? new T.Fog(e.fog[0], e.fog[1], e.fog[2]) : null;
    const s = this.sun, c = s.shadow.camera, q = e.shadow; s.color.set(e.sun); s.intensity = e.sunI; const ct = e.center || [0, 0, 0]; s.target.position.set(...ct); s.position.set(ct[0] + e.sunP[0], ct[1] + e.sunP[1], ct[2] + e.sunP[2]); c.left = c.bottom = -q; c.right = c.top = q; c.near = .5; c.far = s.position.distanceTo(s.target.position) + q * 2.5; c.updateProjectionMatrix();
    this.ctl.minDistance = z.limits.min; this.ctl.maxDistance = z.limits.max; this.ctl.maxPolarAngle = z.limits.polar || Math.PI * .495; this.ctl.enablePan = true;
  }
  /* 平滑換時段：顏色與強度一起補間 */
  blendEnv(z, env, d = 2.4) {
    this.envTw?.kill(); const a = { ...z.envNow }, b = { ...a, ...env }; if (!d || this.zone !== z || this.reduced) { z.env = b; if (this.zone === z) this.applyEnv(z); return; }
    const o = { k: 0 }, ca = new T.Color(), cb = new T.Color(), mix = (x, y, k) => x === y ? x : typeof x === 'number' ? x + (y - x) * k : Array.isArray(x) && Array.isArray(y) ? x.map((v, i) => mix(v, y[i], k)) : typeof x === 'string' && x[0] === '#' ? '#' + ca.set(x).lerp(cb.set(y), k).getHexString() : k < .5 ? x : y;
    this.envTw = gsap.to(o, { k: 1, duration: d, ease: 'sine.inOut', onUpdate: () => { if (this.zone !== z) return; const e = {}; for (const n in b) e[n] = mix(a[n], b[n], o.k); e.name = b.name; e.lerping = !z.envTexs?.[b.name] && o.k < 1; z.env = e; this.applyEnv(z); }, onComplete: () => { z.env = { ...b, lerping: false }; if (this.zone === z) this.applyEnv(z); } });
  }
  jump(p, t) { this.flyTw?.kill(); this.cam.position.copy(this.fit(p, t)); this.ctl.target.set(...t); this.ctl.update(); }
  fly(p, t, d = 2.6) {
    if (this.reduced) return this.jump(p, t); this.flyTw?.kill(); this.userMoved = false;
    // 以球座標補間，避免穿過目標物
    const a = this.cam.position.clone(), ta = this.ctl.target.clone(), b = this.fit(p, t), tb = V(t), s0 = new T.Spherical().setFromVector3(a.clone().sub(ta)), s1 = new T.Spherical().setFromVector3(b.clone().sub(tb)); let dth = s1.theta - s0.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); const o = { k: 0 }, tmp = new T.Spherical();
    this.flyTw = gsap.to(o, { k: 1, duration: d, ease: 'power2.inOut', onUpdate: () => { const k = o.k; tmp.set(s0.radius + (s1.radius - s0.radius) * k, s0.phi + (s1.phi - s0.phi) * k, s0.theta + dth * k); this.ctl.target.lerpVectors(ta, tb, k); this.cam.position.setFromSpherical(tmp).add(this.ctl.target); } });
  }
  goHome() { const h = this.zone.home; this.fly(h.p, h.t, 1.8); }
  /* ---- 點選與拖曳 ---- */
  hit(x, y) {
    if (!this.zone) return null; this.ptr.set(x / this.W * 2 - 1, -(y / this.H) * 2 + 1); this.ray.setFromCamera(this.ptr, this.cam);
    const hs = this.ray.intersectObjects(this.zone.picks.filter(o => o.visible), true);
    for (const h of hs) { let o = h.object; while (o && !o.userData.pick) o = o.parent; if (o) { let vis = true, q = o; while (q) { if (!q.visible) vis = false; q = q.parent; } if (vis) return { obj: o, info: o.userData.pick, point: h.point, instanceId: h.instanceId, batchId: h.batchId }; } }
    return null;
  }
  bindPointer() {
    const c = this.canvas; let down = null, drag = null; const plane = new T.Plane(), q = new T.Vector3(), off = new T.Vector3(), pts = new Set();
    c.addEventListener('pointerdown', e => { pts.add(e.pointerId); if (pts.size > 1) { if (drag) end(e); down = null; return; } down = { x: e.clientX, y: e.clientY, t: performance.now() }; const h = this.hit(e.clientX, e.clientY); if (h?.info.drag) { drag = h; this.ctl.enabled = false; const wp = h.obj.getWorldPosition(new T.Vector3()); if (h.info.drag.vertical) plane.setFromNormalAndCoplanarPoint(this.cam.getWorldDirection(new T.Vector3()).setY(0).normalize().negate(), h.point); else plane.set(new T.Vector3(0, 1, 0), -h.point.y); off.copy(wp).sub(h.point); try { c.setPointerCapture(e.pointerId); } catch {} h.info.onGrab?.(h.obj); } }, true);
    const move = e => {
      if (drag) { this.ptr.set(e.clientX / this.W * 2 - 1, -(e.clientY / this.H) * 2 + 1); this.ray.setFromCamera(this.ptr, this.cam); if (this.ray.ray.intersectPlane(plane, q)) { q.add(off); const d = drag.info.drag, o = drag.obj; if (d.onDrag) d.onDrag(q, o); else { o.parent.worldToLocal(q); const org = drag.info.origin, R = d.r || 2; const dx = q.x - org.x, dz = q.z - org.z, L = Math.hypot(dx, dz), k = L > R ? R / L : 1; o.position.x = org.x + dx * k; o.position.z = org.z + dz * k; if (d.vertical) o.position.y = clamp(q.y, org.y, org.y + (d.up || 2)); } } return; }
      if (e.pointerType === 'mouse' && !e.buttons) { const n = performance.now(); if (n - (this._hv || 0) < 60) return; this._hv = n; const h = this.hit(e.clientX, e.clientY); c.style.cursor = h ? (h.info.drag ? 'grab' : 'pointer') : ''; this.on.hover?.(h, e.clientX, e.clientY); }
    };
    c.addEventListener('pointermove', move);
    const end = e => { pts.delete(e.pointerId); if (drag) { drag.info.onDrop?.(drag.obj); const moved = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; const h = drag; drag = null; this.ctl.enabled = true; if (moved) { down = null; return; } if (down) { this.click(h, e); down = null; } return; } if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.t < 600) { const h = this.hit(e.clientX, e.clientY); if (h) this.click(h, e); else this.on.miss?.(); } down = null; };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; down = null; this.ctl.enabled = true; }); c.addEventListener('pointerleave', () => this.on.hover?.(null));
  }
  click(h, e) { const p = h.info.person; if (p) { p.wave(2.2); p.lookAt(this.cam.position); clearTimeout(p._lt); p._lt = setTimeout(() => p.lookAt(null), 7000); } h.info.act?.(h.obj, h); this.on.pick?.(h, e); }
  /* ---- 每幀 ---- */
  frame() {
    this.clock.update(); const raw = this.clock.getDelta(), dt = Math.min(raw, .05); if (document.hidden) return; this.t += dt; const t = this.t; flagTime.value = t; this.skyU.uT.value = t;
    const z = this.zone; if (!z) return;
    for (const p of z.people) if (p.root.visible) p.tick(t, dt); for (const f of z.ticks) f(t, dt);
    this.ctl.update(); if (z.follow) { const f = z.follow; (this._fp ||= new T.Vector3()); if (z._fl === f) { this._fp.subVectors(f.position, z._fv); this.cam.position.add(this._fp); this.ctl.target.add(this._fp); } else { z._fl = f; z._fv = new T.Vector3(); } z._fv.copy(f.position); } else z._fl = null; const low = z.ground ? z.ground(this.cam.position.x, this.cam.position.z) + z.limits.low : z.limits.low; if (this.cam.position.y < low) this.cam.position.y = low;
    this.fc = (this.fc || 0) + 1; if (this.fc % (z.shadowEvery || (this.dpr < 1 ? 3 : 2)) === 0) this.r.shadowMap.needsUpdate = true;
    this.r.render(this.scene, this.cam); this.drawLabels();
    // 自動畫質：以平滑幀時間調整像素比
    this.ft += (raw * 1000 - this.ft) * .05; if (this.quality === 'auto' && this.fc % 90 === 0) { const o = this.dpr; if (this.ft > 27) this.dpr = Math.max(.7, this.dpr - .15); else if (this.ft < 18.5) this.dpr = Math.min(this.dprMax, this.dpr + .1); if (o !== this.dpr) { this.r.setPixelRatio(this.dpr); this.r.setSize(this.W, this.H, false); } }
  }
  setQuality(q) { this.quality = q; if (q !== 'auto') { this.dpr = { low: .75, mid: 1, high: this.dprMax }[q]; this.resize(); } }
  drawLabels() {
    const v = this._v ||= new T.Vector3(), z = this.zone, boxes = []; const i = this.insets;
    for (const l of z.labels) {
      if (!l.el) { l.el = document.createElement('div'); l.el.className = 'lb ' + l.cls; l.el.innerHTML = l.text; l._t = l.text; this.labelRoot.append(l.el); }
      if (l._t !== l.text) { l.el.innerHTML = l.text; l._t = l.text; l.w = 0; }
      const show = l.on && !this.hideLabels; if (!show && !l._ok) continue; let ok = false, x, y;
      if (show) { const p = l.pos.isVector3 ? v.copy(l.pos) : l.pos.getWorldPosition(v); if (l.dy) p.y += l.dy; const d = p.distanceTo(this.cam.position); v.project(this.cam); x = (v.x * .5 + .5) * this.W; y = (-v.y * .5 + .5) * this.H; ok = v.z < 1 && d < l.far && d > l.near && x > 8 && x < this.W - 8 && y > i.t && y < this.H - i.b * .96; }
      if (ok) { if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; } const b = [x - l.w / 2, y - l.h, x + l.w / 2, y]; if (!l.force && boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) ok = false; else boxes.push(b); }
      if (ok) l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; if (l._ok !== ok) { l._ok = ok; l.el.classList.toggle('on', ok); }
    }
  }
  worldToScreen(p) { const v = p.clone().project(this.cam); return [(v.x * .5 + .5) * this.W, (-v.y * .5 + .5) * this.H]; }
}
