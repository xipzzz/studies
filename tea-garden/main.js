// Page code: loading, scroll, mist, looking around, and keeping it smooth.
import * as THREE from './vendor/three.module.min.js';
import { createWorld, ORDER, TURN } from './world.js';
import { createSound } from './sound.js';
import { createTry } from './try.js';
import { createLook } from './look.js';
import { createLapse } from './lapse.js';

const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x);
const canvas = $('#view'), walk = $('#walk'), load = $('#load'), mist = $('#mist');
const small = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const wait = () => new Promise(r => setTimeout(r));
const progress = p => load.style.setProperty('--p', p);

// four lights, on every part of the page. want: the one that was picked. A change takes about two seconds, and the sun moves on the way
let from = 'evening', to = 'evening', want = 'evening', mix = 1; const times = $('#times');
times.innerHTML = ORDER.map(k => `<button id="t-${k}" type="button" aria-pressed="${k === want}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('');
times.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; want = b.id.slice(2); dusk(); });
const dusk = () => { for (const q of times.children) q.setAttribute('aria-pressed', q.id === 't-' + want); document.body.classList.toggle('night', want === 'night'); if (want === 'night') $('#pick button[aria-pressed=false]:first-child')?.click(); }; // at night the shoot is left to grow
// the walk runs from 0 to 1, then the history part from -1 (end of the walk) to 6 (the last year), then from leaf to tea, from -1 (still on the hill of 2007) to 8 (the cup). 0 is the picking, 1 is the door of the factory
let aim = 0, now = 0, eAim = -1, era = -1, fAim = -1, step = -1; const past = $('#past'), indoor = $('#inside'), moments = [...past.children], years = $('#years'), stops = $('#stops'), fog = $('#fog'), last7 = moments.length - 1, FOG = { morning: '#b3c0c9', noon: '#aec3d4', evening: '#b6aa9b', night: '#0d1726' };
const line = (nav, names, id) => { nav.innerHTML = '<i></i>' + names.map((t, i) => `<a href="#${id}${i}">${t}</a>`).join(''); return [...nav.querySelectorAll('a')]; }, mark = (links, n) => links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
const links = line(years, ['Forest', '1929', '1930s', 'War', 'After war', '1966', '2007'], 'y'), links2 = line(stops, ['Picked', 'Inside', '1935', 'Soft', 'Rolled', 'Copper', 'Dried', 'Sorted', 'Cup'], 'f');
// the way to 1935 is twice as long, so there is time to look at the five panels on the wall
const LONG = [1, 1, 2, 1, 1, 1, 1, 1, 1], SUM = LONG.reduce((a, b) => a + b), ends = LONG.map((_, i) => LONG.slice(0, i + 1).reduce((a, b) => a + b)), inAt = u => { let i = 0; while (i < 8 && u > ends[i]) i++; return i - (ends[i] - u) / LONG[i]; };
// the last year is longer too: there the centre goes up
const LONG7 = [1, 1, 1, 1, 1, 1, 2], SUM7 = 8, eraAt = u => u <= 6 ? u - 1 : 5 + (u - 6) / 2;
const spot = (i, part) => walk.offsetHeight + (part ? past.offsetHeight : 0) + (part ? ends[i] / SUM * indoor.offsetHeight : (i < 6 ? i + 1 : 7.5) / SUM7 * past.offsetHeight) - innerHeight, jump = (a, i, part, behavior) => a.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: spot(i, part), behavior }); });
links.forEach((a, i) => jump(a, i, 0, 'smooth')); links2.forEach((a, i) => jump(a, i, 1, 'smooth')); jump($('#toPast'), 0, 0); jump($('#toIn'), 0, 1);
const readScroll = () => { const h = walk.offsetHeight - innerHeight, p = past.offsetHeight, r = indoor.offsetHeight; aim = clamp(scrollY / h); eAim = clamp(eraAt((scrollY - h) / p * SUM7), -1, last7); fAim = clamp(inAt((scrollY - h - p) / r * SUM), -1, 8); const c = document.body.classList; c.toggle('past', eAim > -.55 && fAim <= -.55); c.toggle('in', fAim > -.55); c.toggle('roof', fAim > .5); c.toggle('end', scrollY > h + p + r + innerHeight * .45); mark(links, Math.max(0, Math.round(eAim))); mark(links2, Math.max(0, Math.round(fAim))); };
addEventListener('scroll', readScroll, { passive: true }); readScroll(); now = aim; era = eAim; step = fAim;

// the story text: each part shows near its own stop, and fades out before the next one comes in
const talk = [...walk.querySelectorAll('section')].map(s => [parseFloat(s.style.getPropertyValue('--t')), s.firstElementChild]), say2 = [...moments, ...indoor.children].map(s => s.firstElementChild), put = (e, o) => { o = o.toFixed(2); if (e.__o !== o) { e.__o = o; e.classList.toggle('on', o > .6); e.style.setProperty('--o', o); } };
const words = (a, e, f) => { const off = ease(clamp((e + .97) / .2)), off2 = ease(clamp((f + .97) / .2)), show = d => ease(clamp((1 - d) / .26));
  talk.forEach(([t, el], i) => { const side = a < t ? t - (talk[i - 1]?.[0] ?? -9) : (talk[i + 1]?.[0] ?? 9) - t; put(el, show(Math.abs(a - t) * 2 / side) * (1 - off)); });
  say2.forEach((el, i) => put(el, i < 7 ? show(Math.abs(e - i) * 2) * (i === 6 || e < 6 ? 1 - off2 : 0) : show(Math.max(0, i === 15 && f > 8 ? 0 : Math.abs(f - i + 7)) * 2))); };
let live = false; addEventListener('scroll', () => { if (!live) words(aim, eAim, fAim); }, { passive: true }); words(aim, eAim, fAim);

// drag sideways to look around
let yaw = 0, pitch = 0, yawT = 0, pitchT = 0, drag = null, hx = 0, hy = 0;
addEventListener('pointerdown', e => { tapAt = [e.clientX, e.clientY, performance.now()]; if (e.target.closest('#walk,#past,#inside,#stage')) drag = [e.clientX, e.clientY, yawT, pitchT]; });
const look = createLook(); let tapAt = null; addEventListener('click', e => { if (!tapAt || look.open || !e.target.closest('#walk,#past,#inside,#stage,body') || e.target.closest('a,button,input,dialog,footer')) return; if (Math.hypot(e.clientX - tapAt[0], e.clientY - tapAt[1]) < 9) look.hit(e.clientX, e.clientY); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { hx = e.clientX / innerWidth - .5; hy = e.clientY / innerHeight - .5; } if (!drag) return; yawT = clamp(drag[2] + (e.clientX - drag[0]) / innerWidth * 2.2, -2.6, 2.6); if (e.pointerType === 'mouse') pitchT = clamp(drag[3] + (e.clientY - drag[1]) / innerHeight * 1.1, -.5, .6); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => drag = null);
walk.style.touchAction = past.style.touchAction = indoor.style.touchAction = 'pan-y';

(async () => {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { load.querySelector('span').textContent = 'This browser cannot show live 3D'; return; }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  progress(.08); await wait(); const data = (await import('./data.js')).default; progress(.22); await wait();
  const opt = small ? { lite: 1, seg: 6, rings: 2, leafR: 6, bushR: 110, treeR: 110, quality: .4, shadow: 1024, shadow2: 2048, liveEvery: 2 } : {};
  const w = await createWorld(renderer, data, { ...opt, img: globalThis.__img || (name => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = 'img/' + name + '.webp'; })), onStep: async p => { progress(.22 + p * .72); await wait(); } });
  const top = small ? Math.min(devicePixelRatio || 1, 1.75) : Math.max(1, Math.min(1.5, Math.sqrt(4.6e6 / (innerWidth * innerHeight)))), floor = () => Math.min(top, Math.max(.7, Math.sqrt((small ? 4.2e5 : 8.5e5) / (innerWidth * innerHeight)))); let ratio = top, slow = 0;
  const size = () => { const W = canvas.clientWidth, H = canvas.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); w.post.size(canvas.width, canvas.height); w.cam.aspect = W / H; drawClimb(); };
  // height line
  const svg = $('#climb svg'), A = $('#climb .a'), B = $('#climb .b'), dot = $('#climb b'), lab = $('#climb span'); let H = [], lo = 0, hi = 1, box = [1, 1];
  const drawClimb = () => { if (!H.length) { for (let i = 0; i <= 160; i++) { w.pose(i / 160); H.push(w.cam.position.y - (i > 46 && i < 110 ? 1.7 : 2)); } lo = Math.min(...H) - 2; hi = Math.max(...H); } box = [svg.clientWidth, svg.clientHeight]; svg.setAttribute('viewBox', `0 0 ${box[0]} ${box[1]}`); const d = 'M' + H.map((h, i) => `${(i / 160 * box[0]).toFixed(1)} ${((hi - h) / (hi - lo) * box[1]).toFixed(1)}`).join('L'); A.setAttribute('d', d); B.setAttribute('d', d); const len = B.getTotalLength(); B.dataset.len = len; };
  const moveDot = t => { const i = Math.min(159, t * 160 | 0), h = H[i] + (H[i + 1] - H[i]) * (t * 160 - i), x = t * box[0], y = (hi - h) / (hi - lo) * box[1]; dot.style.transform = `translate(${x}px,${y + 14}px)`; B.style.clipPath = `inset(-20px ${box[0] - x}px -20px -20px)`; lab.textContent = Math.round(h).toLocaleString('en') + ' m above sea'; const lx = clamp(x - 8, 0, box[0] - 126); let top = h; for (let j = Math.max(0, (lx - 6) / box[0] * 160 | 0); j <= Math.min(160, (lx + 122) / box[0] * 160); j++) top = Math.max(top, H[j]); lab.style.transform = `translate(${lx}px,${(hi - top) / (hi - lo) * box[1] - 18}px)`; };
  size(); addEventListener('resize', size);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) w.U.wind.value = .35; w.U.grow.value = 0; w.light('evening'); w.pose(now); w.frame(0); progress(1); load.classList.add('done'); canvas.classList.add('on');
  let t0 = performance.now(), last = t0, time = 0, acc = 0, n = 0, born = 0, hold = 0;
  const api = window.__tea = { w, renderer, get lapse() { return lapse; }, stats: { ms: 0 }, get ratio() { return ratio; } };
  // the factory is fetched when the history part is halfway, so the first load stays small
  const lapse = createLapse(w.build, () => { if (want === 'night') { want = 'morning'; dusk(); } }); let door = 0; const wait2 = $('#wait'), open = async () => { door = 1; try { await w.openRoom(); door = 2; } catch (e) { console.warn(e); door = 3; } };
  // sound starts only when somebody asks for it
  const bell = $('#snd'), sound = createSound((on, wait) => { bell.setAttribute('aria-pressed', on); bell.setAttribute('aria-busy', !!wait); bell.title = on ? 'Turn the sound off' : 'Turn the sound on'; }); bell.addEventListener('click', () => sound.toggle()); const show = createTry({ set: w.set, play: k => sound.play(k) });
  // one picture melts into the next where the hill of 1966 becomes the hill before the centre was built
  const melt = $('#melt'), pen = melt.getContext('2d'); let side = null, lastEra = -1, lastYa = 0, lastPi = 0; const dissolve = time => { const s = era > TURN && step < -.5; if (side !== null && s !== side && step < -.5 && pen?.drawImage && Math.abs(era - TURN) < .6) { w.history(lastEra, lastYa, lastPi); w.frame(time); try { melt.width = canvas.width; melt.height = canvas.height; pen.drawImage(canvas, 0, 0); } catch {} melt.style.transition = 'none'; melt.style.opacity = 1; melt.offsetWidth; melt.style.transition = 'opacity 1.1s'; melt.style.opacity = 0; } side = s; };
  function tick(t) {
    requestAnimationFrame(tick); const raw = t - last, dt = Math.min(raw, 100) / 1000; last = t; if (document.hidden || look.open) return; if (scrollY > walk.offsetHeight + past.offsetHeight + indoor.offsetHeight) return;
    time += dt; born = Math.min(1, born + dt / 4.2); now += (aim - now) * (1 - Math.exp(-dt * 4.6)); era += clamp((eAim - era) * (1 - Math.exp(-dt * 3.4)), -dt * 3.2, dt * 3.2); step += clamp((fAim - step) * (1 - Math.exp(-dt * 3)), -dt * 1.3, dt * 1.3); if (fAim < -.9 && step > .5) step = -.4; if (!door && (eAim > 2.5 || fAim > -1)) { w.openWorks().catch(e => console.warn(e)); open(); } lapse.update(dt, era > TURN && step < -.5, era > 5.25 && step < -.55, w.ready(), want === 'night');
    if (!drag) { const k = 1 - Math.exp(-dt * (Math.abs(aim - now) > .002 ? 2.2 : .18)); yawT -= yawT * k; pitchT -= pitchT * k; } const s = 1 - Math.exp(-dt * 7); yaw += (yawT - hx * .09 - yaw) * s; pitch += (pitchT - hy * .05 - pitch) * s;
    if (mix >= 1 && want !== to) { from = to; to = want; mix = 0; } mix = Math.min(1, mix + dt / (want === to ? 2.2 : .7)); const day = ease(mix), night = (from === 'night' ? 1 - day : 0) + (to === 'night' ? day : 0);
    live = true; words(now, era, step); show(dt); sound.update({ walk: now, era, step, night, site: era > 5.55 && step < -.5 && lapse.u > .03 && lapse.u < .96 ? (lapse.on ? 1 : .35) : 0, mist: +mist.value });
    w.U.grow.value = ease(born) * 1.2; w.light(from, to, day, +mist.value * (1 + 3.2 * (1 - ease(born)) + 1.4 * Math.max(0, 1 - Math.abs(era - 3))));
    const ya = yaw + Math.sin(time * .21) * .006, pi = pitch + Math.sin(time * .17) * .004; dissolve(time); lastEra = era; lastYa = ya; lastPi = pi; if (!w.inside(step, ya, pi) && !w.history(era, ya, pi)) w.pose(now, ya, pi); w.frame(time); moveDot(now); look.update(step > 1.02 && step < 1.97 ? w.panels() : null);
    const veil = Math.max(ease(clamp(1.9 - Math.abs(era + .5) * 4.4)), step > -.9 ? 0 : 0, ease(clamp(1.9 - Math.abs(step + .5) * 4.4)), ease(clamp(1.9 - Math.abs(step - .5) * 4.4)), step > .5 && door < 2 ? 1 : 0); const say = step > .5 && door < 2 ? 'Opening the factory' : ''; if (wait2.textContent !== say) wait2.textContent = say; stops.style.setProperty('--k', clamp(step / 8).toFixed(4)); fog.style.opacity = veil.toFixed(3); fog.style.background = FOG[mix > .5 ? to : from]; years.style.setProperty('--k', clamp(era / last7).toFixed(4));
    // keep it smooth: lower or raise the picture sharpness from real frame times
    if (raw < 250) { acc += raw; n++; } if (n === 45) { const ms = acc / n; api.stats.ms = ms; acc = n = 0; if (hold > 0) hold--; else if (ms > 23) { if (ratio > floor() + .02) { ratio = Math.max(floor(), ratio * .84); size(); } else if (slow < 2) w.lean(++slow); hold = 1; } else if (ms < 12.5 && !slow && ratio < top - .05) { ratio = Math.min(ratio * 1.1, top); size(); hold = 8; } }
  }
  requestAnimationFrame(tick);
})();
