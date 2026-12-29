// 導覽引擎：自動／手動、語音旁白（預設臺灣華語）、逐句字幕
const synth = window.speechSynthesis;
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
export { store };
const canto = v => /yue|hk|hong ?kong|cantonese|粵|廣東|sin-?ji|tracy|danny|hiugaai|hiumaan|wanlung/i.test(v.lang + ' ' + v.name);
export const isTW = v => !canto(v) && (/zh[-_]?(hant[-_])?tw/i.test(v.lang) || /taiwan|臺灣|台灣|國語/i.test(v.name));
const isZh = v => /^(zh|cmn)/i.test(v.lang) && !canto(v);
const novelty = v => /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name);
export function listVoices() { return (synth?.getVoices() || []).filter(isZh).sort((a, b) => score(b) - score(a)); }
function score(v) { let s = 0; if (isTW(v)) s += 100; if (!novelty(v)) s += 20; if (/natural|online|neural|premium|enhanced/i.test(v.name)) s += 12; if (/hsiaochen|曉臻|hsiaoyu|曉雨|meijia|美佳|google 國語|yating|雅婷|hanhan/i.test(v.name)) s += 6; if (!navigator.onLine && !v.localService) s -= 60; return s; }
export function pickVoice(uri) { const l = listVoices(); return l.find(v => v.voiceURI === uri) || l[0] || null; }

export class Tour {
  constructor({ stage, stations, ui, audio, key }) {
    Object.assign(this, { stage, stations, ui, audio, key }); this.si = 0; this.pi = 0; this.auto = store.get(key + 'auto', true); this.playing = false; this.rate = store.get(key + 'rate', 1); this.voiceOn = store.get(key + 'voice', true); this.voiceURI = store.get(key + 'uri', null); this.vol = store.get(key + 'svol', 1); this.tok = 0;
    const q = new URLSearchParams(location.search); this.fast = q.has('fast'); synth?.addEventListener?.('voiceschanged', () => this.ui.voices?.());
    this.flat = stations.flatMap((s, i) => s.steps.map((_, j) => [i, j])); this.seen = new Set(store.get(key + 'seen', []));
  }
  get station() { return this.stations[this.si]; } get step() { return this.station.steps[this.pi]; }
  get index() { return this.flat.findIndex(([a, b]) => a === this.si && b === this.pi); }
  async go(si, pi = 0, play = this.playing) {
    const tok = ++this.tok; this.stop(false); this.si = si; this.pi = pi; const st = this.station, sp = this.step; this.playing = play;
    this.ui.step(st, sp, this); const z = await this.stage.show(st.zone); if (tok !== this.tok) return;
    z.clearTweens(); z.acts.reset?.(); const mob = innerWidth < 760 && innerHeight > innerWidth, c = (mob && sp.m) || sp.cam || [z.home.p, z.home.t]; this.stage.fly(c[0], c[1], sp.d || 2.6);
    try { for (const a of [].concat(sp.act || [])) { const [n, ...args] = Array.isArray(a) ? a : [a]; z.acts[n]?.(...args); } } catch (e) { console.error('act', st.id, e); }
    this.ui.entered(st, sp, this); this.audio.scene(st.sound || z.sound); this.seen.add(st.id); store.set(this.key + 'seen', [...this.seen]);
    history.replaceState(null, '', '#' + st.id + '-' + (pi + 1)); if (play) this.narrate(tok);
  }
  sentences(t) { return t.match(/[^。！？；]+[。！？；」』]*/g)?.map(s => s.trim()).filter(Boolean) || [t]; }
  async narrate(tok = this.tok) {
    const ss = this.sentences(this.step.say); this.audio.duck(true); await wait(this.fast ? 30 : 500);
    for (let i = 0; i < ss.length; i++) { if (tok !== this.tok || !this.playing) return; this.ui.sentence(i); await this.speak(ss[i], tok); }
    if (tok !== this.tok || !this.playing) return; this.audio.duck(false); this.ui.sentence(-1);
    await wait(this.fast ? 50 : 1100); if (tok !== this.tok || !this.playing) return;
    if (this.auto) { if (this.index < this.flat.length - 1) this.next(); else { this.playing = false; this.ui.state(this); this.ui.finished?.(); } } else { this.playing = false; this.ui.state(this); }
  }
  // 部分瀏覽器會漏掉 onend，因此同時以估計時間保底
  speak(text, tok, force) {
    return new Promise(ok => {
      const est = text.length / 4.4 / this.rate * 1000; if (this.fast) return setTimeout(ok, 20);
      const v = pickVoice(this.voiceURI); if (!synth || (!this.voiceOn && !force) || !v) { return setTimeout(ok, est + 200); }
      const u = new SpeechSynthesisUtterance(text.replace(/[「」『』]/g, '').replace(/——/g, '，').replace(/－/g, '至')); u.voice = v; u.lang = v.lang; u.rate = this.rate; u.volume = this.vol; let done = false; const fin = () => { if (!done) { done = true; clearTimeout(g); clearInterval(p); ok(); } }; const t0 = performance.now(), end = () => { const left = est * .35 - (performance.now() - t0); left > 0 ? setTimeout(fin, est - (performance.now() - t0)) : fin(); }; u.onend = end; u.onerror = end; /* 語音太快結束表示沒有真的念出來，改用估計時間等待 */ const g = setTimeout(fin, est * 2.4 + 6000); const p = setInterval(() => { if (tok !== undefined && tok !== this.tok) fin(); }, 200); this._u = u; synth.speak(u);
    });
  }
  /* 點人物時說一句話（不打斷導覽中的旁白） */
  line(text) { if (this.playing) return; synth?.cancel(); this.speak(text, undefined); }
  stop(ui = true) { this.playing = false; try { synth?.cancel(); } catch {} this.audio.duck(false); if (ui) { this.tok++; this.ui.sentence(-1); this.ui.state(this); } }
  play() { this.playing = true; this.ui.state(this); this.tok++; this.narrate(this.tok); }
  toggle() { this.playing ? this.stop() : this.play(); }
  next() { const i = this.index; if (i < this.flat.length - 1) this.go(...this.flat[i + 1]); }
  prev() { const i = this.index; if (i > 0) this.go(...this.flat[i - 1]); }
  setAuto(v) { this.auto = v; store.set(this.key + 'auto', v); this.ui.state(this); }
  set(k, v) { this[k] = v; store.set(this.key + { rate: 'rate', voiceOn: 'voice', voiceURI: 'uri', vol: 'svol' }[k], v); if (this.playing) { this.stop(); this.play(); } }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
