/* What every page of this study shares: the canvas, the clock, the motion switch and the moving words. */
function studio(o) {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), calm = matchMedia('(prefers-reduced-motion: reduce)');
  // the reader's own choice wins over the system setting and is remembered
  let kept = null; try { kept = localStorage.getItem('study-motion'); } catch (e) { /* storage is off */ }
  const S = { still: kept ? kept === 'off' : calm.matches, stage: null, head: 0, dur: 11, auto: true, dirty: true, clock: 2, ready: false };

  /* ---------- words ---------- */
  const split = (el, byLetter) => { let i = 0; const wrap = (kids) => { const w = document.createElement('span'), s = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i++); s.append(...kids); w.append(s); return w; };
    const walk = (n) => [...n.childNodes].forEach((c) => { if (c.nodeType === 3) { if (!c.data.trim()) return; const f = document.createDocumentFragment(); (byLetter ? c.data.trim().split('') : c.data.split(/(\s+)/)).forEach((t) => { if (!t) return; f.append(t.trim() ? wrap([t]) : ' '); }); c.replaceWith(f); } else if (c.nodeType === 1 && c.tagName === 'A' && !c.classList.contains('raw')) c.append(wrap([...c.childNodes])); else if (c.nodeType === 1 && !/^(svg|H2|BUTTON|INPUT)$/i.test(c.tagName) && !c.classList.contains('raw')) walk(c); }); walk(el); };
  const MARKS = '0123456789/<>+=#%';
  const decode = (el, text, ms = 620) => { cancelAnimationFrame(el.raf); if (S.still) { el.textContent = text; return; } const t0 = performance.now(), n = text.length; const step = (now) => { const p = (now - t0) / ms * (n + 3), k = Math.floor(p); el.textContent = p >= n + 3 ? text : [...text].map((c, i) => (c === ' ' || i < k - 3 ? c : i <= k ? MARKS[(Math.random() * MARKS.length) | 0] : '\u00a0')).join(''); if (p < n + 3) el.raf = requestAnimationFrame(step); }; el.textContent = '\u00a0'; step(t0); };
  const titled = (h) => { const t = h.textContent.trim(); h.setAttribute('aria-label', t); h.innerHTML = '<span aria-hidden="true"></span>'; const s = h.firstChild; s.textContent = t; return () => decode(s, t); };
  const once = (els, f) => { const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); e.target.classList.add('on'); if (f) f(e.target); } }), { rootMargin: '0px 0px -9% 0px' }); els.forEach((b) => { b.classList.add('rise'); seen.observe(b); }); };

  /* ---------- motion switch ---------- */
  const btns = $$('[data-motion]'), setStill = (v) => { S.still = v; root.classList.toggle('still', v); btns.forEach((b) => { if (b.dataset.motion === 'switch') { b.setAttribute('aria-pressed', !v); b.innerHTML = o.label ? o.label(v) : v ? 'Play motion' : 'Pause motion'; } }); S.dirty = true; if (v && S.stage) S.head = poseOf(S.stage.want); if (!v) S.head = Math.min(S.head, 0.02); if (o.onStill && S.stage) o.onStill(v); };
  const POSE = { hero: 0.4, limb: 0.4, sport: 0.9, liftback: 0.9, sedan: 0.9, pickup: 0.9, hand: 0.5, launch: 0.33, landing: 0.8, satellite: 0.85, capsule: 0.62, globe: 0.8, implant: 0.9, borer: 0.42, lattice: 0.55 }, poseOf = (n) => (POSE[n] === undefined ? 0.5 : POSE[n]);
  const DUR = { hero: 40, limb: 60, sport: 9, liftback: 9, sedan: 9, pickup: 9, hand: 20, launch: 12, landing: 10, satellite: 12, capsule: 12, globe: 13, implant: 16, borer: 15, lattice: 13, ...(o.dur || {}) };

  /* ---------- 3D ---------- */
  const canvas = o.canvas, coarse = matchMedia('(pointer: coarse)').matches, lite = coarse || innerWidth < 700; let dpr = Math.min(devicePixelRatio || 1, lite ? 1.6 : 2), last = 0, slow = 14, n = 0, fails = null;
  const fit = () => { if (!S.stage) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h) { S.stage.size(w, h, dpr); S.dirty = true; } if (o.onFit) o.onFit(w, h); };
  const scene = (name, press) => { if (!S.stage) { S.pending = name; return; } if (name !== S.stage.want) { S.stage.go(name, press); S.next = true; S.dirty = true; } };
  const boot = async () => {
    try {
      const T = window.THREE; if (!T) throw new Error('library missing'); const r = new T.WebGLRenderer({ canvas, alpha: !!o.alpha, antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.debug.checkShaderErrors = !!o.debug;
      const K = makeKit(T, r, lite), sp = scenesSpace(K), or = scenesOrbit(K, sp), mind = scenesMind(K), earth = scenesEarth(K, buildCars(T)), all = { ...sp, ...or, ...mind, ...earth }, makers = {}; K.slice.lazy = true; S.kit = K; S.beat = 0; o.scenes.forEach((k) => { makers[k] = (...q) => { K.slice.tag = k; return all[k](...q); }; });
      S.stage = createStage(T, r, K, makers); S.stage.clean = !!o.clean; fit(); const order = [S.pending || o.first, ...o.scenes.filter((k) => k !== (S.pending || o.first))], pause = () => new Promise((f) => { const id = setTimeout(f, 60); requestAnimationFrame(() => { clearTimeout(id); setTimeout(f, 0); }); });
      const upto = o.preload === undefined ? order.length : o.preload; for (let i = 0; i < upto; i++) { if (o.onLoad) o.onLoad(i / upto); await pause(); S.stage.get(order[i]); while (!i && K.busy()) { K.work(30); await pause(); } S.stage.prime(order[i]); } if (o.onLoad) o.onLoad(1); await pause();
      S.stage.begin((now, from) => { S.head = S.still ? poseOf(now) : 0; S.next = false; if (o.onSwap) o.onSwap(now, from); }); S.stage.go(S.pending || o.first); S.ready = true; if (S.still) S.head = poseOf(S.stage.want); requestAnimationFrame(frame); if (o.onReady) o.onReady();
      const rest = order.slice(upto); const more = () => { const k = rest.find((q) => !S.stage.isMade(q)); if (!k) return; if (!S.stage.busy() && !K.busy()) S.stage.prime(k); setTimeout(more, 300); }; setTimeout(more, 1800);
      addEventListener('resize', fit); new ResizeObserver(fit).observe(canvas); if (document.fonts) document.fonts.ready.then(fit);
    } catch (e) { console.warn('3D stage:', e); S.stage = null; fails = e; if (o.onFail) o.onFail(e); }
  };
  const frame = (now) => {
    requestAnimationFrame(frame); const ms = now - last, dt = clamp(ms / 1000 || 0.016, 0.001, 0.05); last = now; if (document.hidden || (o.hidden && o.hidden())) return; if (S.kit.busy()) { S.kit.work(S.still ? 14 : ms > 20 ? 4 : 6, S.stage.want || S.stage.now); if (!S.kit.busy() || (S.still && ++S.beat % 15 === 0)) S.dirty = true; } if (S.still && !S.dirty && !S.stage.busy()) return; if (!S.still) S.clock += dt; S.dirty = false;
    if (!S.still && S.auto && !S.next) S.head = clamp(S.head + dt / (DUR[S.stage.now] || 12)); S.relax(dt); if (o.before) o.before(dt); S.stage.update(S.head, S.clock, dt, S.still); if (o.onFrame) o.onFrame(dt);
    if (++n > 90 && ms < 400) { slow = slow * 0.96 + ms * 0.04; if (slow > 24 && dpr > 1) { dpr = Math.max(1, dpr - 0.34); slow = 14; n = 40; fit(); } }
  };
  setStill(S.still); btns.forEach((b) => b.addEventListener('click', () => { setStill(b.dataset.motion === 'play' ? false : !S.still); try { localStorage.setItem('study-motion', S.still ? 'off' : 'on'); } catch (e) { /* storage is off */ } })); calm.addEventListener('change', () => { if (!kept) setStill(calm.matches); });
  // where the camera leans: the pointer moves it a little, a drag turns it a lot
  const aim = { x: 0, y: 0 }, spin = { x: 0, y: 0, on: false, t: 0 }, gaze = () => { if (S.stage) S.stage.look(aim.x + spin.x, aim.y + spin.y); S.dirty = true; };
  S.nudge = (d) => { spin.x = clamp(spin.x + d, -16, 16); spin.t = 3.5; gaze(); }; S.unspin = () => { spin.x = spin.y = 0; gaze(); };
  if (o.turn) { let px = 0, py = 0, id = null; const el = o.turn; el.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a,button,input')) return; id = e.pointerId; px = e.clientX; py = e.clientY; spin.on = true; el.setPointerCapture(id); el.classList.add('drag'); }); el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; spin.x = clamp(spin.x - ((e.clientX - px) / innerWidth) * 36, -16, 16); spin.y = clamp(spin.y - ((e.clientY - py) / innerHeight) * 5, -3, 3); px = e.clientX; py = e.clientY; gaze(); }); ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, (e) => { if (e.pointerId !== id) return; id = null; spin.on = false; spin.t = 3.5; el.classList.remove('drag'); })); }
  S.relax = (dt) => { if (spin.on || (!spin.x && !spin.y)) return; if ((spin.t -= dt) > 0) return; const k = Math.exp(-dt * 1.6); spin.x = Math.abs(spin.x) < 0.02 ? 0 : spin.x * k; spin.y = Math.abs(spin.y) < 0.02 ? 0 : spin.y * k; gaze(); };
  addEventListener('pointermove', (e) => { if (!S.stage || e.pointerType !== 'mouse') return; const c = canvas.getBoundingClientRect(), x = (e.clientX - c.left) / c.width, y = (e.clientY - c.top) / c.height; aim.x = clamp(x * 2 - 1, -1, 1); aim.y = clamp(y * 2 - 1, -1, 1); gaze(); S.stage.point(o.pointer && !o.pointer(e, x, y) ? null : { x, y }); S.dirty = true; }, { passive: true });
  root.addEventListener('pointerleave', () => { if (S.stage) { S.stage.point(null); aim.x = aim.y = 0; gaze(); } });
  const at = (el, dx = 0.5) => { const r = el.getBoundingClientRect(), c = canvas.getBoundingClientRect(); return { x: (r.left + r.width * dx - c.left) / c.width, y: (r.top + r.height / 2 - c.top) / c.height }; };
  return Object.assign(S, { $, $$, clamp, split, decode, titled, once, setStill, scene, boot, fit, at, poseOf, DUR, root, setHead(v) { S.head = clamp(v); S.dirty = true; } });
}
/* the milestones, shared by every version */
const LIFE = [
  ['1971', 'The beginning', 'Born in Pretoria, South Africa, on June 28.'], ['1988', 'A new continent', 'Moves to Canada.'], ['1995', 'Building for the internet', 'Co-founds Zip2, a web software company, with his brother Kimbal. It is sold in 1999.'],
  ['1999', 'Rethinking payments', 'Co-founds X.com, an online payments company. In 2000 it merges with Confinity and becomes PayPal.'], ['2002', 'Looking beyond Earth', 'Becomes a US citizen. Founds SpaceX. PayPal is acquired by eBay.'], ['2004', 'An electric direction', 'Joins Tesla as an early investor and chairman.'],
  ['2008', 'Roads and orbit', 'Becomes Tesla CEO and product architect. SpaceX’s Falcon 1 reaches orbit.'], ['2015', 'New frontiers', 'Co-founds OpenAI, and later leaves. SpaceX lands a Falcon 9 booster for the first time.'], ['2016', 'Mind meets machine', 'Co-founds Neuralink.'], ['2017', 'Below the surface', 'Founds The Boring Company.'],
  ['2022', 'The public conversation', 'Buys Twitter, completed on October 27. It is renamed X in 2023.'], ['2023', 'A question of intelligence', 'Founds xAI. The Grok chatbot is first released in November.'], ['Feb 2026', 'SpaceX acquires xAI', 'SpaceX completes the acquisition on February 2.', 'https://www.spacex.com/updates', 'SpaceX updates'], ['Oct 2026', 'A new Roadster', 'Tesla unveils its next-generation Roadster on October 15.', 'https://ir.tesla.com/_flysystem/s3/sec/000162828026066738/tsla-20261021-gen.pdf#page=6', 'Tesla Q3 update'],
];
