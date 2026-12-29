// Tone.js 音訊：各場景環境聲、操作音效、可開關的輕背景樂；語音旁白時自動壓低
let Tone, master, bed, fxBus, music, nodes = [], cur = null, ready = false, sh = null;
export const audio = {
  on: true, music: false, vol: .6,
  async start() {
    if (ready) return; await new Promise((ok, no) => { if (window.Tone) return ok(); const s = document.createElement('script'); s.src = 'vendor/tone.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    Tone = window.Tone; await Tone.start(); master = new Tone.Gain(this.on ? this.vol : 0).toDestination(); bed = new Tone.Gain(.5).connect(master); fxBus = new Tone.Gain(.7).connect(master); ready = true; if (cur) { const c = cur; cur = null; this.scene(c); } if (this.music) this.setMusic(true);
  },
  get ready() { return ready; },
  setOn(v) { this.on = v; master?.gain.rampTo(v ? this.vol : 0, .3); }, setVol(v) { this.vol = v; if (this.on) master?.gain.rampTo(v, .2); },
  duck(v) { bed?.gain.rampTo(v ? .2 : .5, .5); music?.g.gain.rampTo(v ? .05 : .16, .6); sh?.g.gain.rampTo(v ? .12 : .34, .6); },
  /* 環境聲：[{noise:'pink',f:400,q:1,g:.1,lfo:.1,type}|{drone:[55,82],g:.05}] */
  scene(spec) {
    if (spec === cur) return; cur = spec; if (!ready) return; nodes.forEach(n => { try { n.dispose(); } catch {} }); nodes = [];
    for (const s of spec || []) {
      if (s.noise) { const n = new Tone.Noise(s.noise), f = new Tone.Filter(s.f || 600, s.type || 'lowpass'); f.Q.value = s.q || .7; const g = new Tone.Gain(0).connect(bed); n.connect(f); f.connect(g); n.start(); g.gain.rampTo(s.g, 2); nodes.push(n, f, g); if (s.lfo) { const l = new Tone.LFO(s.lfo, s.g * .35, s.g * 1.3); l.connect(g.gain); l.start('+2.1'); nodes.push(l); } }
      if (s.drone) for (const h of s.drone) { const o = new Tone.Oscillator(h, 'sine'), g = new Tone.Gain(0).connect(bed); o.connect(g); o.start(); g.gain.rampTo(s.g, 3); nodes.push(o, g); }
    }
  },
  fx(k) {
    if (!ready || !this.on) return; const t = Tone.now(); const once = (n, ms = 2500) => setTimeout(() => n.dispose(), ms);
    const clap = wet => { const g = new Tone.Gain(wet ? 1.64 : 1), rv = wet ? new Tone.Reverb({ decay: .64, preDelay: .008, wet: .45 }) : null, f = new Tone.Filter(1500, 'bandpass'), e = new Tone.AmplitudeEnvelope({ attack: .001, decay: .045, sustain: 0, release: .02 }), n = new Tone.Noise('white'); n.volume.value = -9; n.chain(f, e, ...(rv ? [rv] : []), g, fxBus); n.start(t).stop(t + 2.2);[0, .6, 1.2].forEach(d => e.triggerAttackRelease(.04, t + .08 + d));[n, f, e, g, rv].filter(Boolean).forEach(x => once(x, 4500)); };
    const F = {
      tap: () => { const s = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: .002, decay: .08, sustain: 0, release: .05 }, volume: -16 }).connect(fxBus); s.triggerAttackRelease('A5', .05, t); once(s, 500); },
      ok: () => { const s = new Tone.PolySynth(Tone.Synth, { envelope: { attack: .005, decay: .3, sustain: .1, release: .5 }, volume: -14 }).connect(fxBus);['E5', 'G#5', 'B5'].forEach((n, i) => s.triggerAttackRelease(n, .25, t + i * .08)); once(s); },
      no: () => { const s = new Tone.Synth({ oscillator: { type: 'triangle' }, volume: -14 }).connect(fxBus); s.triggerAttackRelease('E3', .18, t); s.triggerAttackRelease('C3', .25, t + .18); once(s); },
      star: () => { const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: .01, decay: .8, sustain: 0, release: .8 }, volume: -16 }).connect(fxBus);['D5', 'A5', 'F#6'].forEach((n, i) => s.triggerAttackRelease(n, .4, t + i * .12)); once(s); },
      stone: () => { const s = new Tone.MembraneSynth({ pitchDecay: .02, octaves: 2, envelope: { attack: .001, decay: .16, sustain: 0, release: .1 }, volume: -8 }).connect(fxBus); s.triggerAttackRelease('A2', .1, t); const n = new Tone.Noise('white'), f = new Tone.Filter(2400, 'bandpass'), e = new Tone.AmplitudeEnvelope({ attack: .001, decay: .05, sustain: 0, release: .02 }); n.chain(f, e, fxBus); n.volume.value = -16; n.start(t).stop(t + .1); e.triggerAttackRelease(.04, t);[s, n, f, e].forEach(x => once(x)); },
      chip: () => { for (let i = 0; i < 4; i++) { const s = new Tone.MetalSynth({ envelope: { attack: .001, decay: .06, release: .03 }, harmonicity: 3.1, resonance: 3200, octaves: .6, volume: -30 }).connect(fxBus); s.triggerAttackRelease(i % 2 ? 'E5' : 'D5', .04, t + i * .32); once(s, 3500); } },
      scan: () => { const s = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: .3, decay: .1, sustain: .6, release: .8 }, volume: -28 }).connect(fxBus); s.triggerAttackRelease('C5', 2.6, t); s.frequency.rampTo('C6', 2.8, t); once(s, 5000); },
      sheep: () => { const s = new Tone.Synth({ oscillator: { type: 'sawtooth' }, envelope: { attack: .04, decay: .1, sustain: .7, release: .15 }, volume: -26 }), f = new Tone.Filter(1100, 'bandpass'), v = new Tone.Vibrato(8, .35); s.chain(f, v, fxBus); s.triggerAttackRelease('E4', .6, t);[s, f, v].forEach(x => once(x)); },
      // 同一個拍手聲：曠野為乾聲；石圈內殘響約 0.64 秒、響度約加 4.3 分貝（採用 1:12 模型實驗數值）
      clapDry: () => clap(false), clapWet: () => clap(true),
      drum: () => { const s = new Tone.MembraneSynth({ pitchDecay: .04, octaves: 3, volume: -9 }).connect(fxBus); for (let i = 0; i < 6; i++) s.triggerAttackRelease(i % 3 ? 'D2' : 'A1', .2, t + i * .34); once(s, 4500); },
      // 燃燒器：低頻轟鳴加上高頻嘶聲
      burn: () => { const n = new Tone.Noise('brown'), f = new Tone.Filter(520, 'lowpass'), e = new Tone.AmplitudeEnvelope({ attack: .08, decay: .3, sustain: .7, release: .6 }), n2 = new Tone.Noise('pink'), f2 = new Tone.Filter(1800, 'bandpass'), g2 = new Tone.Gain(.18); n.chain(f, e, fxBus); n2.chain(f2, g2, e); n.volume.value = -5; n2.volume.value = -8; n.start(t).stop(t + 2.4); n2.start(t).stop(t + 2.4); e.triggerAttackRelease(1.2, t);[n, f, e, n2, f2, g2].forEach(x => once(x, 3200)); },
      fan: () => { const n = new Tone.Noise('pink'), f = new Tone.Filter(700, 'bandpass'), o = new Tone.Oscillator(92, 'sawtooth'), g = new Tone.Gain(.12), e = new Tone.AmplitudeEnvelope({ attack: .8, decay: .1, sustain: 1, release: 1.4 }); n.chain(f, e, fxBus); o.chain(g, e); n.volume.value = -14; n.start(t).stop(t + 6); o.start(t).stop(t + 6); e.triggerAttackRelease(4, t);[n, f, o, g, e].forEach(x => once(x, 7000)); },
      firework: () => { const s = new Tone.MembraneSynth({ pitchDecay: .08, octaves: 5, envelope: { attack: .001, decay: .5, sustain: 0, release: .3 }, volume: -12 }).connect(fxBus); s.triggerAttackRelease('A1', .3, t); const n = new Tone.Noise('white'), f = new Tone.Filter(4200, 'highpass'), e = new Tone.AmplitudeEnvelope({ attack: .1, decay: 1, sustain: 0, release: .2 }); n.chain(f, e, fxBus); n.volume.value = -30; n.start(t).stop(t + 1.6); e.triggerAttackRelease(1, t + .15);[s, n, f, e].forEach(x => once(x)); },
      shutter: () => { const n = new Tone.Noise('white'), f = new Tone.Filter(3200, 'bandpass'), e = new Tone.AmplitudeEnvelope({ attack: .001, decay: .03, sustain: 0, release: .01 }); n.chain(f, e, fxBus); n.volume.value = -10; n.start(t).stop(t + .3); e.triggerAttackRelease(.02, t); e.triggerAttackRelease(.02, t + .11);[n, f, e].forEach(x => once(x, 900)); },
      bell: () => { const s = new Tone.FMSynth({ harmonicity: 1.41, modulationIndex: 6, envelope: { attack: .002, decay: 2.2, sustain: 0, release: 1 }, volume: -14 }).connect(fxBus); s.triggerAttackRelease('G4', .4, t); once(s, 4000); },
      whistle: () => { const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square' }, envelope: { attack: .05, decay: .1, sustain: .8, release: .2 }, volume: -30 }).connect(fxBus); s.triggerAttackRelease(['D5', 'F#5'], .8, t); once(s); },
      thud: () => { const s = new Tone.MembraneSynth({ volume: -8 }).connect(fxBus); s.triggerAttackRelease('C1', .4, t); once(s); },
      clang: () => { const s = new Tone.MetalSynth({ envelope: { attack: .001, decay: .5, release: .3 }, harmonicity: 5.1, modulationIndex: 20, resonance: 2600, octaves: 1.2, volume: -26 }).connect(fxBus); s.triggerAttackRelease('C3', .3, t); once(s); },
      gavel: () => { const s = new Tone.MembraneSynth({ pitchDecay: .01, octaves: 3, envelope: { attack: .001, decay: .12, sustain: 0 }, volume: -8 }).connect(fxBus); s.triggerAttackRelease('G3', .08, t); s.triggerAttackRelease('G3', .08, t + .28); once(s); },
      horn: () => { const s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sawtooth' }, envelope: { attack: .15, decay: .1, sustain: .8, release: .6 }, volume: -24 }).connect(fxBus); s.triggerAttackRelease(['A1', 'E2'], 1.6, t); once(s, 4000); },
      steam: () => { const n = new Tone.Noise('white'), f = new Tone.Filter(2600, 'highpass'), e = new Tone.AmplitudeEnvelope({ attack: .05, decay: .8, sustain: 0, release: .2 }); n.chain(f, e, fxBus); n.volume.value = -22; n.start(t).stop(t + 1.4); e.triggerAttackRelease(.8, t);[n, f, e].forEach(x => once(x)); },
      coin: () => { const s = new Tone.MetalSynth({ envelope: { attack: .001, decay: .25, release: .2 }, harmonicity: 8, resonance: 5000, octaves: .8, volume: -28 }).connect(fxBus); s.triggerAttackRelease('A5', .1, t); once(s); },
      alarm: () => { const s = new Tone.Synth({ oscillator: { type: 'square' }, volume: -28 }).connect(fxBus);[0, .3, .6].forEach(d => { s.triggerAttackRelease('A5', .12, t + d); s.triggerAttackRelease('E5', .12, t + d + .14); }); once(s); },
      rain: () => { const n = new Tone.Noise('pink'), e = new Tone.AmplitudeEnvelope({ attack: .6, decay: 2, sustain: .2, release: 1.5 }); n.chain(e, fxBus); n.volume.value = -20; n.start(t).stop(t + 5); e.triggerAttackRelease(3, t);[n, e].forEach(x => once(x, 6500)); },
      splash: () => { const n = new Tone.Noise('white'), f = new Tone.Filter(900, 'bandpass'), e = new Tone.AmplitudeEnvelope({ attack: .02, decay: .5, sustain: 0, release: .2 }); n.chain(f, e, fxBus); n.volume.value = -14; n.start(t).stop(t + 1); e.triggerAttackRelease(.4, t);[n, f, e].forEach(x => once(x)); },
      boom: () => { const n = new Tone.Noise('brown'), f = new Tone.Filter(160, 'lowpass'), e = new Tone.AmplitudeEnvelope({ attack: .01, decay: 1.6, sustain: 0, release: .5 }); n.chain(f, e, fxBus); n.volume.value = -4; n.start(t).stop(t + 2.4); e.triggerAttackRelease(1.6, t);[n, f, e].forEach(x => once(x, 3500)); },
    };
    try { F[k]?.(); } catch {}
  },
  /* 光雕音樂：程式自編的四小節循環（非既有曲目），速度與場景的燈光節拍同步，每拍 1/1.8 秒 */
  show(v) {
    if (!ready || !v) { if (sh) { const m = sh; sh = null; m.g.gain.rampTo(0, .8); setTimeout(() => m.all.forEach(x => x.dispose()), 1200); } return; } if (sh) return;
    const g = new Tone.Gain(.34).connect(master), rv = new Tone.Reverb({ decay: 2.4, wet: .28 }).connect(g), k = new Tone.MembraneSynth({ pitchDecay: .04, octaves: 5, volume: -8 }).connect(g), b = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: .01, decay: .2, sustain: .5, release: .2 }, volume: -8 }).connect(g), p = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'fatsawtooth', count: 2, spread: 18 }, envelope: { attack: .03, decay: .4, sustain: .2, release: .8 }, volume: -22 }).connect(rv), l = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: .01, decay: .3, sustain: 0, release: .4 }, volume: -15 }).connect(rv);
    const C = [['A2', 'E4', 'A4', 'C#5'], ['F#2', 'F#4', 'A4', 'C#5'], ['D2', 'F#4', 'A4', 'D5'], ['E2', 'E4', 'G#4', 'B4']], M = ['E5', 0, 'A5', 'B5', 'C#6', 0, 'B5', 'A5', 'F#5', 0, 'A5', 0, 'E5', 'F#5', 'A5', 0]; let i = 0;
    const lp = new Tone.Loop(tm => { const c = C[Math.floor(i / 8) % 4], s = i % 8; if (s % 2 === 0) k.triggerAttackRelease('C1', .15, tm); b.triggerAttackRelease(c[0], .2, tm); if (s === 0 || s === 3 || s === 6) p.triggerAttackRelease(c.slice(1), .5, tm); const m = M[i % 16]; if (m) l.triggerAttackRelease(m, .25, tm); i++; }, 1 / 3.6).start(0); Tone.getTransport().start(); sh = { g, all: [lp, k, b, p, l, rv, g] };
  },
  /* 自編的簡單和弦琶音（非既有曲目） */
  chords: [['D3', 'A3', 'F#4', 'E4'], ['B2', 'F#3', 'D4', 'A4'], ['G2', 'D3', 'B3', 'F#4'], ['A2', 'E3', 'C#4', 'B3']],
  setMusic(v) {
    this.music = v; if (!ready) return; if (!v) { music?.g.gain.rampTo(0, .6); const m = music; music = null; setTimeout(() => m && [m.l, m.s, m.r, m.g].forEach(x => x.dispose()), 900); return; } if (music) return;
    const g = new Tone.Gain(.16).connect(master), r = new Tone.Reverb({ decay: 5, wet: .5 }).connect(g), s = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: .08, decay: 1.2, sustain: .15, release: 2.5 } }).connect(r); let i = 0; const ch = this.chords;
    const l = new Tone.Loop(tm => { const c = ch[Math.floor(i / 8) % ch.length]; s.triggerAttackRelease(c[[0, 1, 2, 3, 2, 1, 3, 2][i % 8]], 1.1, tm, .5); i++; }, .62).start(0); Tone.getTransport().start(); music = { g, r, s, l };
  },
};
