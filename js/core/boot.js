// 組裝：把舞台、導覽、介面、音訊接起來，並註冊 Service Worker
import { Stage } from './stage.js';
import { Tour, store } from './tour.js';
import { UI } from './ui.js';
import { audio } from './audio.js';
export async function boot({ site, stations, zones, hook }) {
  const q = new URLSearchParams(location.search), errs = []; addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push(String(e.reason)));
  let stage; try { stage = new Stage(document.getElementById('gl'), document.getElementById('labels')); } catch (e) { document.getElementById('nogl').hidden = false; throw e; }
  stage.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; for (const k in zones) stage.define(k, zones[k]);
  stage.audio = audio; stage.on.sfx = k => audio.fx(k); audio.on = store.get(site.key + 'snd', true); audio.vol = store.get(site.key + 'avol', .6); audio.music = store.get(site.key + 'mus', false); if (site.chords) audio.chords = site.chords;
  const ui = new UI(site), tour = new Tour({ stage, stations, ui, audio, key: site.key }); ui.mount({ tour, stage, audio }); const Q = q.get('q') || store.get(site.key + 'q', 'auto'); stage.setQuality(Q); window[hook] = { stage, tour, ui, audio, errs };
  await document.fonts?.ready; const m = location.hash.match(/^#([\w-]+?)-(\d+)$/), si = m ? stations.findIndex(s => s.id === m[1]) : -1;
  document.getElementById('load')?.remove();
  if (q.has('skip') || si >= 0) { const s = Math.max(0, si); await tour.go(s, m && si >= 0 ? Math.min(+m[2], stations[s].steps.length) - 1 : 0, false); }
  else { await stage.show(site.introZone || stations[0].zone); const z = stage.zone; ui.intro(p => tour.go(0, 0, p)); const c = (innerWidth < 760 && site.introCamM) || site.introCam || [z.home.p, z.home.t]; stage.jump(c[0], c[1]); stage.ctl.autoRotate = !stage.reduced; stage.ctl.autoRotateSpeed = .35; const og = tour.go.bind(tour); tour.go = (...a) => { stage.ctl.autoRotate = false; tour.go = og; return og(...a); }; }
  if ('serviceWorker' in navigator && !q.has('nosw') && /^https?:$/.test(location.protocol)) { let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) ui.toast('網站已更新，重新整理即可看到新版內容。'); had = true; }); }
  addEventListener('hashchange', () => { const m = location.hash.match(/^#([\w-]+?)-(\d+)$/); if (!m) return; const s = stations.findIndex(x => x.id === m[1]); if (s >= 0 && (s !== tour.si || +m[2] - 1 !== tour.pi)) tour.go(s, Math.min(+m[2], stations[s].steps.length) - 1); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && tour.playing) tour.stop(); });
}
