/* Drawn, then built: one red line splits the screen. Right of it the machine is a drawing, left of it the finished thing. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], main = $('#main'), root = document.documentElement;
  const M = [
    ['launch', 'SpaceX', 'Rocket', 0.05, 0.52, 'Falcon 1 reached orbit in 2008, the first SpaceX rocket to do it.'],
    ['landing', 'Return', 'Booster', 0.34, 0.86, 'In 2015 a Falcon 9 booster came back and landed upright for the first time.'],
    ['satellite', 'Starlink', 'Satellite', 0.3, 0.95, 'SpaceX began launching Starlink satellites in 2019.'],
    ['capsule', 'Crew', 'Capsule', 0.3, 0.72, 'Crew Dragon first flew astronauts to the space station in 2020.'],
    ['liftback', 'Tesla', 'Car', 0.3, 0.8, 'Elon Musk joined Tesla in 2004. The Model S arrived in 2012.'],
    ['globe', 'X', 'Globe', 0.3, 1, 'The purchase of Twitter closed in October 2022. It became X in 2023.'],
    ['implant', 'Neuralink', 'Implant', 0.42, 0.95, 'Neuralink was co-founded in 2016. Its first human implant was in January 2024.'],
    ['borer', 'Boring', 'Digger', 0.2, 0.56, 'The Boring Company was founded in 2017. Its Las Vegas Convention Center Loop opened in 2021.'],
    ['lattice', 'xAI', 'Points', 0.2, 1, 'xAI was founded in 2023. SpaceX acquired it in February 2026.']];
  M.forEach(([sc, word, nav, a, b, p]) => { const s = document.createElement('section'); s.className = 'leg'; s.id = sc; Object.assign(s.dataset, { scene: sc, from: a, to: b }); s.innerHTML = `<div class="view"><h2 data-t="${word}">${word}</h2><p>${p}</p></div>`; main.append(s); const l = document.createElement('a'); l.href = '#' + sc; l.textContent = nav; $('#nav').append(l); });
  $('#sources').innerHTML = SOURCES.map(([n, u]) => `<a href="${u}">${n}</a>`).join(', ');
  // camera for each machine: right, up, zoom, and where the line rests
  const VIEW = { sport: [0.02, 0.1, 1, 0.52], launch: [0.06, 0.02, 1, 0.52], landing: [0.1, 0.03, 1, 0.5], satellite: [-0.09, 0.12, 1.42, 0.46], capsule: [0.06, 0.1, 1.16, 0.5], liftback: [0.02, 0.12, 1, 0.5], globe: [0.08, 0.06, 1.06, 0.54], implant: [0.08, 0.08, 1, 0.54], borer: [0.04, 0.1, 1.05, 0.5], lattice: [0.08, 0.06, 1.08, 0.54] };
  const RIBS = { sport: 5, liftback: 5 }, FILL = { sport: 0.46, liftback: 0.46, implant: 0.5, lattice: 0.7, borer: 0.85 };
  const legs = $$('.leg'), links = $$('#nav a'), knob = $('#cut input'); let at = -1, goal = 0, prog = 0, box = [], cut = -0.12, hand = null, handT = 0, sway = 0;
  const S = studio({ canvas: $('#stage'), first: 'sport', scenes: [...new Set(legs.map((l) => l.dataset.scene))], preload: 3, clean: true, pointer: () => true, onReady: () => { root.classList.add('ready'); at = -1; read(); name(); }, onFail: () => root.classList.add('nogl'), onFit: () => measure(), before: tick, onFrame: marks, onSwap: () => { cut = -0.12; hand = null; name(); } }); S.auto = false;
  const measure = () => { box = legs.map((l) => ({ y: l.offsetTop, h: l.offsetHeight })); $$('.view h1, .view h2').forEach((h) => h.style.setProperty('--l', h.getBoundingClientRect().left + 'px')); };
  const read = () => { const vh = innerHeight, y = scrollY; let i = 0; box.forEach((b, k) => { if (y >= b.y - vh * 0.5) i = k; }); const b = box[i], d = legs[i].dataset; prog = S.clamp((y - b.y) / Math.max(1, b.h - vh * 1.45)); goal = +d.from + (+d.to - d.from) * prog;
    if (i !== at) { at = i; legs.forEach((l, k) => l.classList.toggle('on', k === i)); links.forEach((a) => { const on = a.hash === '#' + legs[i].id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); if (!S.ready) S.pending = d.scene; else if (S.still) { S.stage.cut(d.scene); name(); } else S.scene(d.scene); S.head = goal; }
    const end = y > document.body.scrollHeight - vh * 1.75; $('#cut').classList.toggle('off', end); $('#bar').classList.toggle('off', end); $('#nav').classList.toggle('off', end); S.dirty = true; };
  // where the line stands: a hand moves it, scrolling finishes the machine, and otherwise it rests near the middle
  const rest = () => { const q = S.clamp((prog - 0.4) / 0.45), e = q * q * (3 - 2 * q); return ((innerWidth < innerHeight * 0.82 ? 0.5 : VIEW[S.stage.now][3]) + (S.still ? 0 : Math.sin(sway * 0.7) * 0.05)) * (1 - e) + 1.08 * e; };
  function tick(dt) { sway += dt; if (hand !== null && (handT -= dt) < 0) hand = null; const to = hand === null ? rest() : hand; if (S.still) { cut = to; S.head = goal; } else { cut += (to - cut) * (1 - Math.exp(-dt * (hand === null ? 2.6 : 11))); S.head += (goal - S.head) * (1 - Math.exp(-dt * 4)); } S.stage.scan = { x: cut, tilt: 0, ribs: RIBS, fill: FILL }; const v = VIEW[S.stage.now], t = innerWidth < innerHeight * 0.82; S.stage.film = { x: t ? 0 : v[0], y: t ? 0.34 : v[1], zoom: v[2], tall: t, dim: t ? [0, 0, 0.7] : [0.35, 0, 0.5] }; root.style.setProperty('--x', (cut * innerWidth).toFixed(1) + 'px'); if (document.activeElement !== knob || hand === null) knob.value = Math.round(cut * 1000); }
  const hold = (x, t = 3.5) => { hand = S.clamp(x, -0.02, 1.02); handT = t; S.dirty = true; };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0 && !e.target.closest('#end,#nav,#bar')) hold(e.clientX / innerWidth, 2.5); } });
  let tx = 0, ty = 0; addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true }); addEventListener('touchmove', (e) => { const t = e.touches[0]; if (Math.abs(t.clientX - tx) > Math.abs(t.clientY - ty) + 6) hold(t.clientX / innerWidth, 4); }, { passive: true });
  knob.addEventListener('input', () => hold(knob.value / 1000, 6));

  /* part names: a point on the machine, a thin line, a word */
  const PARTS = {
    sport: [['0/0/0', [0.38, 0.99, 1.08], 'Mirror', 90, -96], ['0/0/0', [-0.4, 1.14, 0.2], 'Glass roof', 60, -70], ['0/0/0', [1.487, 0.1, 1.1], 'Front wheel', 250, 26]],
    launch: [['0/3', [-0.027, 7.801, 0.394], 'Nose cone', 130, -34], ['0/2', [-0.064, 5.644, 0.415], 'Second stage', 160, 0], ['0/0', [-0.013, 2.953, 0.42], 'First stage', 160, 0], ['0/15', [0.688, 0.216, 0.025], 'Fins', 96, -26], ['0/16/0', [-0.085, -0.373, 0.207], 'Engine', 150, 26], ['1/0', [-1.44, 5.263, 0.368], 'Service tower', -96, -40]],
    landing: [['0/21/1/0/0', [-0.284, 0.055, 0.035], 'Grid fins', 80, -10], ['0/0', [0.477, 4.612, 0.149], 'Fuel tank', 110, 0], ['0/27/0/0', [0.072, 1.105, 0.064], 'Landing legs', 110, 10], ['0/14/0', [-0.109, -0.334, -0.038], 'Nine engines', 140, 30]],
    satellite: [['0/1/6/1', [0.07, 0, 0.137], 'Solar wing', 60, -90], ['0/0/7/2', [0.001, 0.01, 0], 'Laser link', 90, -130], ['0/0/15', [0.018, 0.058, 0.272], 'Dish', 40, -80], ['0/0/0', [0.49, 0.008, 0.65], 'Body', 100, 100]],
    capsule: [['0/0/24/1', [0.207, 0.408, 0.553], 'Nose cap', 90, -50], ['0/0/11', [0.52, -0.444, 0.032], 'Docking ring', 130, 40], ['0/0/4/0/1', [-0.01, 0.001, 0], 'Window', 210, 190], ['0/0/0', [-0.823, 1.599, 0.712], 'Thrusters', 60, -190], ['0/0/43/2/0', [-0.004, 0.354, 0], 'Solar wing', 120, -10]],
    liftback: [['0/0/0', [-0.3, 1.24, 0.2], 'Glass roof', 70, -66], ['0/0/0', [0.49, 1.06, 1.06], 'Mirror', 90, -100], ['0/0/0', [1.657, 0.1, 1.1], 'Front wheel', 250, 26]],
    globe: [['0/53/0/0', [-0.017, 0.005, 0.045], 'Message', 80, 30], ['0/2', [-0.388, 1.01, 2.223], 'Land, in dots', 250, -130]],
    implant: [['0/4/0', [1.339, 0.099, -0.156], 'Sealed case', 90, -60], ['0/6', [2.503, -1.178, 0.093], 'Threads', 60, 90]],
    borer: [['0/12/14/0', [0.17, -0.057, -0.03], 'Disc cutter', 90, -40], ['0/0', [-1.151, 0.234, 1.103], 'Shield', 60, -170]],
    lattice: [['0/0', [-1.348, 1.382, 1.976], 'Loose points', 100, -60]] };
  const wires = $('#wires'), parts = $('#parts'); let marksNow = [];
  function name() { wires.innerHTML = ''; parts.innerHTML = ''; const n = S.stage.now; marksNow = (PARTS[n] || []).map(([path, p, text, dx, dy]) => { let o = null; const s = S.stage.get(n), q = path.split('/').map(Number); o = s.keep[q[0]]; q.slice(1).forEach((k) => { if (o) o = o.children[k]; }); if (!o) return null; const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<line/><circle r="3.5"/>'; g.setAttribute('class', 'off'); wires.append(g); const t = document.createElement('span'); t.textContent = text; t.className = 'off'; parts.append(t); return { o, p, dx, dy, g, l: g.firstChild, c: g.lastChild, t, w: 0, v: new THREE.Vector3() }; }).filter(Boolean); }
  function marks() { if (!marksNow.length) return; const cam = S.stage.get(S.stage.now).cam, w = innerWidth, h = $('#stage').clientHeight, small = w < 700 ? 0.55 : 1; marksNow.forEach((m) => { m.v.set(...m.p); m.o.localToWorld(m.v); m.v.project(cam); const x = (m.v.x * 0.5 + 0.5) * w, y = (0.5 - m.v.y * 0.5) * h, X = x + m.dx * small, Y = y + m.dy * small; if (!m.w) m.w = m.t.offsetWidth; const off = x < cut * w + 8 || Y < 74 || Y > h - 40 || (m.dx > 0 ? X + 10 + m.w > w - (w > 860 ? 150 : 8) : X - 10 - m.w < cut * w) || S.stage.want !== S.stage.now; m.g.setAttribute('class', off ? 'off' : ''); m.t.className = off ? 'off' : ''; m.l.setAttribute('x1', x); m.l.setAttribute('y1', y); m.l.setAttribute('x2', X); m.l.setAttribute('y2', Y); m.c.setAttribute('cx', x); m.c.setAttribute('cy', y); m.t.style.transform = `translate(${(m.dx > 0 ? X + 8 : X - 8 - m.w).toFixed(1)}px, ${(Y - 9).toFixed(1)}px)`; }); }

  addEventListener('scroll', read, { passive: true }); addEventListener('resize', () => { measure(); read(); }); measure(); read(); S.boot(); addEventListener('load', () => { measure(); read(); }); if (document.fonts) document.fonts.ready.then(measure);
})();
