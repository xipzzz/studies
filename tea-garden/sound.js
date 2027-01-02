// Sound of the place. It starts only after a tap, follows you along the page, and stops when the page is hidden.
import { clamp, smooth } from './shared.js';

const near = (x, at, w) => smooth(w, 0, Math.abs(x - at));
// how loud each sound is, from where you are. walk 0 to 1, era -1 to 6, step -1 to 8, night 0 to 1
export function levels(s) { const { walk, era, step, night, mist = 1 } = s;
  const past = smooth(-.7, -.3, era) * smooth(6.1, 5.6, era), inn = smooth(.35, .65, step), hill = 1 - inn, leafy = smooth(-.7, -.3, step) * hill, show = near(step, 1, .9) * inn, hall = smooth(1.3, 2, step), here = era < -.3 || era > 5.7 ? 1 : 0;
  const deck = here * (1 - leafy) * hill * Math.max(near(walk, .78, .16), .45 * near(walk, .6, .16), .35 * near(walk, 1, .16) * (era < 0 ? 1 : .6)), day = 1 - night;
  return {
    music: (.50 - .10 * deck) * hill + inn * (.40 - .08 * near(step, 4, .8) - .06 * near(step, 7, .8) + .12 * near(step, 8, .7)),
    wind: hill * (.55 + .3 * smooth(.5, .1, walk) * (era < -.3 ? 1 : .4) + .12 * clamp(mist / 3) + .15 * past), birds: hill * day * (.62 + .35 * past * smooth(5, 0, era) - .2 * deck), insects: hill * (night * .75 + .10 * past * smooth(4, 0, era)) + inn * night * .22,
    people: (deck * .8 + show * .42) * day, cups: deck * .55 * day + near(step, 8, .8) * .8, pick: leafy * .95 * day,
    hall: day * (hall * (.50 - .22 * near(step, 8, .8)) + show * .08), air: day * (near(step, 3, .85) * .85 + hall * .05), roller: day * (near(step, 4, .85) * .9 + near(step, 2, .8) * .32 + near(step, 5, .8) * .22), fire: day * (near(step, 6, .85) * .95 + near(step, 5, .7) * .05 * hall), build: (s.site || 0) * .8 * day, sieve: day * (near(step, 7, .85) * .62 + near(step, 6, .6) * .05 + near(step, 8, .8) * .07),
  };
}

export function createSound(onChange) {
  let ctx = null, main, on = false, busy = false, part2 = 0, part3 = 0, last = null, stage = -9; const gain = {}, buf = {}, save = v => { try { localStorage.setItem('tea-sound', v); } catch {} }, read = () => { try { return localStorage.getItem('tea-sound'); } catch { return null; } };
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  async function load(file) {
    const D = (await file()).default; for (const k in D) { const [len, s] = D[k], b = buf[k] = await new Promise((ok, no) => ctx.decodeAudioData(bytes(s), ok, no)); if (!len) continue; const g = gain[k] = ctx.createGain(); g.gain.value = 0; g.connect(main); const n = ctx.createBufferSource(); n.buffer = b; n.loop = true; n.loopStart = .15; n.loopEnd = .15 + len; n.connect(g); n.start(0, .15 + (k === 'music' ? 0 : Math.random() * len)); }
    last = null;
  }
  const once = (k, v) => { if (!buf[k]) return; const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = buf[k]; n.playbackRate.value = k === 'rustle' ? .85 + Math.random() * .3 : 1; g.gain.value = v; n.connect(g); g.connect(main); n.start(); };
  async function start() {
    if (busy) return; busy = true; on = true; onChange(on, true);
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); main = ctx.createGain(); main.gain.value = 0; const c = ctx.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 6; c.attack.value = .004; c.release.value = .25; main.connect(c); c.connect(ctx.destination); }
      const r = ctx.resume(); if (!buf.music) await load(() => import('./sound-data.js')); await r; if (document.hidden) ctx.suspend(); main.gain.cancelScheduledValues(ctx.currentTime); main.gain.setTargetAtTime(on ? .9 : 0, ctx.currentTime, .5);
    } catch (e) { console.warn(e); on = false; } busy = false; onChange(on, false); if (!on) stop(false);
  }
  const stop = (keep = true) => { on = false; if (keep) save('off'); onChange(false, false); if (ctx && main) { main.gain.cancelScheduledValues(ctx.currentTime); main.gain.setTargetAtTime(0, ctx.currentTime, .12); setTimeout(() => { if (!on) ctx.suspend(); }, 700); } };
  document.addEventListener('visibilitychange', () => { if (!ctx || !on) return; document.hidden ? ctx.suspend() : ctx.resume(); });
  // chosen before: start again at the first tap, because a browser allows no sound before one
  const ev = ['click', 'keydown', 'touchend'], first = e => { ev.forEach(k => removeEventListener(k, first, true)); if (!on && read() === 'on' && !e.target.closest?.('#snd')) start(); }; if (read() === 'on') { ev.forEach(k => addEventListener(k, first, { capture: true, passive: true })); onChange(false, false, true); }
  return {
    toggle() { ev.forEach(k => removeEventListener(k, first, true)); if (on) stop(); else { save('on'); start(); } },
    update(s) {
      if (!on || !ctx || busy || ctx.state !== 'running') return; if (!part2 && (s.step > -.9 || s.era > 4)) { part2 = 1; load(() => import('./sound-data-2.js')).catch(e => console.warn(e)); }
      if (!part3 && s.site) { part3 = 1; load(() => import('./sound-data-3.js')).catch(e => console.warn(e)); }
      const key = [s.walk, s.era, s.step, s.night, s.mist, s.site || 0].map(v => v.toFixed(2)).join(); if (key !== last) { last = key; const L = levels(s), t = ctx.currentTime; for (const k in gain) gain[k].gain.setTargetAtTime(L[k] || 0, t, .28); }
      // the leaves rustle each time they change, and the cup is filled
      const q = s.step < 2.5 ? 0 : Math.round(s.step) - 2; if (q !== stage) { if (stage !== -9 && s.step > 2.4) { if (q < 6) once('rustle', .5); else once('pour', .7); } stage = q; }
    },
    play(k) { if (on && ctx && !busy) once(k === 'cup' ? 'pour' : 'rustle', .6); },
    get on() { return on; },
  };
}
