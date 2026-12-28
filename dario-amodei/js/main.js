// Page logic: scroll drives the camera, words are plain HTML on top.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const root = document.documentElement, secs = $$('section[data-c]'), canvas = $('#gl'), errs = [];
addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push(String(e.reason)));
const coarse = matchMedia('(pointer:coarse)').matches, small = Math.min(screen.width, screen.height) < 700;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionGet('move');
function sessionGet(k) { try { return sessionStorage.getItem(k); } catch { return null; } }

/* the stitched progress bar is also the menu */
const nav = $('#nav'); nav.innerHTML = secs.map(s => `<a href="#${s.id}"><span>${s.dataset.n}</span></a>`).join(''); const links = $$('a', nav);
let tops = [], vh = innerHeight, vw = innerWidth, free = 1; // free: how much of the picture shows above the first title
const measure = () => { vh = innerHeight; vw = innerWidth; tops = secs.map(s => s.getBoundingClientRect().top + scrollY); tops.push($('#credits').getBoundingClientRect().top + scrollY); if (canvas.isConnected) free = ($('#thread .words').getBoundingClientRect().top + scrollY) / (canvas.clientHeight || vh); };
const uAt = y => { let i = 0; while (i < secs.length - 1 && y >= tops[i + 1]) i++; return Math.max(0, Math.min(secs.length, i + (y - tops[i]) / (tops[i + 1] - tops[i] - (i === secs.length - 1 ? vh : 0)))); };
let cur = -1; const mark = u => { const c = Math.min(secs.length - 1, Math.floor(u + .06)); if (c !== cur) { cur = c; links.forEach((a, i) => { a.classList.toggle('done', i <= c); a.toggleAttribute('aria-current', i === c); }); } };

const go = i => scrollTo({ top: i ? tops[i] + (tops[i + 1] - tops[i]) * (root.classList.contains('still') ? 0 : .42) : 0, behavior: 'instant' });
links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); measure(); go(i); }));
const byHash = () => { const i = secs.findIndex(s => '#' + s.id === location.hash); if (i > 0) { measure(); go(i); } }; addEventListener('hashchange', byHash);

/* the knot: seven objections */
const tabs = $$('#knot-list button'), cards = $$('#knot-cards article'); let pick = 0;
const choose = (i, focus) => { pick = (i + tabs.length) % tabs.length; tabs.forEach((b, j) => { b.setAttribute('aria-selected', j === pick); b.tabIndex = j === pick ? 0 : -1; }); cards.forEach((c, j) => c.hidden = j !== pick); if (focus) tabs[pick].focus({ preventScroll: true }); world?.st[10].aim(pick); };
tabs.forEach((b, i) => { b.addEventListener('click', () => choose(i)); b.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); choose(pick + d, true); } }); });
$('#knot-next').addEventListener('click', () => choose(pick + 1));

let world = null, quality = coarse || small || (navigator.deviceMemory || 8) <= 4 ? 'low' : 'high';
choose(0);

function still(why) { root.classList.add('still'); root.dataset.why = why; canvas.remove(); $('#load').remove(); const tall = matchMedia('(max-aspect-ratio: 3/2)'), shots = () => $$('img[data-src]').forEach(i => { const s = tall.matches && i.dataset.tall || i.dataset.src; if (i.getAttribute('src') !== s) i.src = s; }); /* narrow screens get a taller picture, so the name fits whole */ shots(); tall.addEventListener('change', shots); measure(); byHash(); const f = () => mark(uAt(scrollY + vh * .4)); addEventListener('scroll', f, { passive: true }); addEventListener('resize', () => { measure(); f(); }); f(); if (why !== 'motion') $('#move').remove(); else $('#move').addEventListener('click', () => { try { sessionStorage.setItem('move', '1'); } catch { } location.reload(); }); }

const bar = $('#load i'), step = (n, d) => { bar.style.transform = `scaleX(${n / d})`; };
async function boot() {
  if (location.hash === '#still') return still('asked');
  if (reduce) return still('motion');
  let gl = null; try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); } catch { }
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return still('webgl');
  $('#move').remove();
  const STEPS = 18; let n = 0; const tick = () => step(++n, STEPS);
  const THREE = await import('../lib/three.module.min.js'); tick();
  const tex = async k => { let im, flip = true; try { im = await createImageBitmap(await (await fetch(`tex/${k}.webp`)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); flip = false; } catch { im = new Image(); im.src = `tex/${k}.webp`; await im.decode(); } const t = new THREE.Texture(im); t.flipY = flip; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; tick(); return t; };
  const [gn, go, letters, { World }] = await Promise.all([tex('grain-n'), tex('grain-orm'), fetch('tex/letters.json').then(r => r.json()), import('./world.js')]); tick();
  let scale = Math.min(devicePixelRatio || 1, quality === 'high' ? 1.75 : 1.5); const cap = 2200 * 1238; const fit = () => Math.min(scale, Math.sqrt(cap / (vw * vh)));
  measure(); world = new World({ canvas, context: gl, tex: { 'grain-n': gn, 'grain-orm': go }, letters }, { w: vw, h: vh, dpr: .25, quality }); window.world = world; choose(pick);
  for (let i = 0; i < 13; i++) { world.frame({ u: i + .5, time: 1, dt: .016, snap: true, px: 0, py: 0, sew: 1, fly: .5, hold: 0 }); tick(); await new Promise(r => setTimeout(r)); } // draw every scene once, so scrolling never stops to build one
  world.resize(vw, vh, fit()); root.classList.add('live'); byHash(); $('#load').classList.add('gone');

  let touchT = -9, u = uAt(scrollY), px = 0, py = 0, hold = 0, last = performance.now(), T = 0, t0 = last, slow = 0, fast = 0, avg = 16, seen = 0; const start = u > .25 ? -9 : 0; let sewT = start ? 99 : 0;
  addEventListener('pointermove', e => { touchT = T; px = e.clientX / vw * 2 - 1; py = -(e.clientY / vh * 2 - 1); if (drag !== null && world) { world.st[10].drag = drag0 + (e.clientY - dragY + e.clientX - drag) * .008; } }, { passive: true });
  let drag = null, dragY = 0, drag0 = 0;
  addEventListener('pointerdown', e => { touchT = T; px = e.clientX / vw * 2 - 1; py = -(e.clientY / vh * 2 - 1); if (e.target.closest('a,button,summary')) return; const c = Math.floor(u); if (c === 7 && !coarse) hold = 1; if (c === 10 && !coarse) { drag = e.clientX; dragY = e.clientY; drag0 = world.st[10].drag; root.classList.add('grab'); } });
  const up = () => { hold = 0; drag = null; root.classList.remove('grab'); }; for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, up);
  const hb = $('#hold'); hb.addEventListener('pointerdown', e => { hold = 1; try { hb.setPointerCapture(e.pointerId); } catch { } }); hb.addEventListener('contextmenu', e => e.preventDefault()); hb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold = 1; } }); hb.addEventListener('keyup', up); hb.addEventListener('blur', up);
  let rw = vw; addEventListener('resize', () => { const keep = vw === innerWidth && coarse && Math.abs(innerHeight - vh) < 160; measure(); if (!keep) world.resize(vw, vh, fit()); });
  if (document.fonts?.ready) document.fonts.ready.then(measure); new ResizeObserver(measure).observe($('main'));

  /* small words pinned to things in the scene */
  const pins = $('#pins'), L = []; world.st.forEach((S, i) => S?.labels?.forEach(l => { const e = document.createElement('p'); e.innerHTML = l.h; pins.append(e); L.push({ ...l, i, e, o: false }); })); const out = {};
  const words = secs.map(s => $('.words', s));
  const perf = location.hash === '#perf' ? document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'perf' })) : null; let pt = 0, fr = 0, worst = 0;

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  const mix = (a, b) => { const k = Math.max(0, Math.min(1, 1.6 - (T - touchT))); return a + (b - a) * k; }; // a finger leads, then the scene drifts on by itself
  function loop(now) {
    requestAnimationFrame(loop); const raw = now - last; last = now; const dt = Math.min(.05, raw / 1000); T += dt;
    const goal = uAt(scrollY), end = tops[secs.length] - scrollY; mark(goal);
    if (Math.abs(goal - u) > 2.2) u += (goal - u) * (1 - Math.exp(-dt * 3.2)); else u += (goal - u) * (1 - Math.exp(-dt * 7.5));
    words.forEach((w, i) => { const a = goal - i; w.classList.toggle('on', i === 0 ? a < .5 : a > .14 && (a < .86 || i === 12)); });
    const cover = Math.max(0, Math.min(1, 1 - end / vh)); canvas.style.opacity = root.classList.contains('live') ? 1 - cover * .96 : 0;
    if (end < -vh * .05 || document.hidden) return;
    sewT += dt; const sew = Math.min(1, Math.max(0, (sewT - .35) / 3.4)), fly = Math.min(1, Math.max(0, (sewT - 3.75) / 1.9));
    world.frame({ u, time: T + 5, dt, px: coarse ? mix(Math.sin(T * .4) * .35, px) : px, py: coarse ? mix(Math.cos(T * .33) * .25, py) : py, sew: sew < .5 ? 2 * sew * sew : 1 - 2 * (1 - sew) ** 2, fly: fly * fly * (3 - 2 * fly), hold, free });
    for (const l of L) { const on = Math.floor(u) === l.i && l.on(u - l.i) && !(l.small && vw < 700); if (on) { world.project(l.p, l.i, out); l.e.style.transform = `translate3d(${out.x.toFixed(1)}px,${out.y.toFixed(1)}px,0) translate(-50%,-100%)`; } const vis = on && out.z < 1 && out.x > 20 && out.x < vw - 20; if (vis !== l.o) { l.o = vis; l.e.classList.toggle('on', vis); } }
    /* keep it smooth: drop the pixel count before dropping frames */
    if (T > 2 && raw < 200) { avg += (raw - avg) * .04; if (avg > 24) slow++; else slow = 0; if (slow > 50 && scale > .7) { scale = Math.max(.7, scale * .82); world.resize(vw, vh, fit()); slow = 0; avg = 17; } else if (slow > 50 && world.post.dof) { world.post.dof = false; world.resize(vw, vh, fit()); slow = 0; avg = 17; } }
    if (perf) { fr++; worst = Math.max(worst, raw); if (now - pt > 500) { perf.textContent = `${(fr * 1000 / (now - pt)).toFixed(0)} fps  worst ${worst.toFixed(0)} ms\nu ${u.toFixed(2)}  scale ${fit().toFixed(2)}  ${world.PW}x${world.PH} ${quality}\n${world.r.info.render.calls} calls ${(world.tris / 1e3).toFixed(0)}k tris\nerrors ${errs.length} ${errs.slice(-2).join(' | ')}`; pt = now; fr = 0; worst = 0; } }
  }
  requestAnimationFrame(t => { last = t; loop(t); });
}
boot().catch(e => { errs.push(String(e?.stack || e)); console.error(e); if (!root.classList.contains('live')) still('error'); });
