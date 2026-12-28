/* Daylight: the canvas is see-through, so each machine can stand in front of its own giant name. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], main = $('#main');
  // scene, word behind, menu name, from, to, camera turn, title, text, page colour, size and place, side of the text
  const M = [
    ['launch', 'SpaceX', 'Rocket', 0, 0.1, '-7,7', 'First to orbit', 'Falcon 1 reached orbit in 2008, the first SpaceX rocket to do it.', '#e6e7ea', [0, 0.0, 1.08], ''],
    ['landing', 'Return', 'Booster', 0.42, 0.78, '-5,5', 'Legs that open for landing', 'In 2015 a Falcon 9 booster came back and landed upright for the first time.', '#eceae6', [0, -0.02, 0.86], 'right'],
    ['satellite', 'Starlink', 'Satellite', 0.05, 0.72, '5,-3', 'Folded for the ride, wide in orbit', 'SpaceX began launching Starlink satellites in 2019.', '#e4e8ec', [0, 0.02, 0.72], ''],
    ['capsule', 'Crew', 'Capsule', 0.5, 0.56, '-9,6', 'Room for people', 'Crew Dragon first flew astronauts to the space station in 2020.', '#ebe9e8', [0, 0.02, 0.7], 'right'],
    ['sport', 'Tesla', 'Car', 0.25, 0.9, '-8,5', 'The car that started it', 'The Roadster reached the road in 2008. Elon Musk joined Tesla in 2004.', '#efe5e4', [0, 0, 1.12], ''],
    ['globe', 'X', 'Globe', 0.25, 1, '-8,8', 'One conversation', 'The purchase of Twitter closed in October 2022. It became X in 2023.', '#e9e9ea', [0, 0.03, 0.62], 'right'],
    ['implant', 'Neuralink', 'Implant', 0, 0.42, '0,5', 'Six layers, one small device', 'Neuralink was co-founded in 2016. Its first human implant was in January 2024.', '#ece7e5', [0, 0.0, 0.98], ''],
    ['borer', 'Boring', 'Digger', 0.34, 0.5, '-3,4', 'A face made to cut rock', 'The Boring Company was founded in 2017. Its Las Vegas Convention Center Loop opened in 2021.', '#eae6e0', [0.08, 0.0, 0.9], 'right'],
    ['lattice', 'xAI', 'Points', 0.12, 1, '-3,3', 'From noise to order', 'xAI was founded in 2023 and released Grok that November. SpaceX acquired it in February 2026.', '#e8e8ea', [0, 0.02, 0.84], '']];
  const EX = { hand: 1.5, launch: 2.0, landing: 2.5, satellite: 2.1, capsule: 1.5, sport: 2.0, globe: 1.7, implant: 1.15, borer: 1.9, lattice: 1.5 }, NAME = { hand: [0.02, 0.0, 1.12] };
  M.forEach(([sc, word, nav, a, b, turn, h, p, tone, pose, side]) => { const s = document.createElement('section'); s.className = 'leg ' + side; s.id = sc; Object.assign(s.dataset, { scene: sc, word, from: a, to: b, turn, tone }); s.innerHTML = `<div class="view"><h2>${h}</h2><p>${p}</p></div>`; main.append(s); NAME[sc] = pose; const l = document.createElement('a'); l.href = '#' + sc; l.textContent = nav; $('#nav').append(l); });
  $('#sources').innerHTML = SOURCES.map(([n, u]) => `<a href="${u}">${n}</a>`).join(', ');
  const legs = $$('.leg'), links = $$('#nav a'), big = $$('#behind span'); let at = -1, goal = 0, turnTo = 0, turn = 0, slot = 0, box = [];
  const S = studio({ canvas: $('#stage'), first: 'hand', scenes: legs.map((l) => l.dataset.scene), preload: 3, clean: true, alpha: true, pointer: () => true, onReady: () => { S.root.classList.add('ready'); at = -1; read(); }, onFail: () => { S.root.classList.add('nogl'); }, onFit: () => measure(), before: glide }); S.auto = false;
  const tall = () => innerWidth / innerHeight < 0.82, measure = () => { box = legs.map((l) => ({ y: l.offsetTop, h: l.offsetHeight })); big.forEach(size); if (at >= 0) dress(); };
  const size = (el) => { if (!el.textContent) return; el.style.fontSize = '100px'; const w = el.scrollWidth; el.style.fontSize = Math.min((innerWidth * (tall() ? 0.97 : 0.94) / w) * 100, innerHeight * (tall() ? 0.34 : 0.72)) + 'px'; };
  const dress = () => { if (!S.stage) return; const n = legs[at].dataset.scene, q = NAME[n], t = tall(); S.stage.film = { x: t ? 0 : q[0], y: t ? 0.2 : q[1], zoom: 1 / (q[2] * (t ? { sport: 1.04, borer: 0.74, globe: 1.05, satellite: 1 }[n] || 0.8 : 1)), tall: t }; S.stage.cutout = { ex: EX[n] || 1.5, shadow: n === 'satellite' || n === 'capsule' || n === 'globe' || n === 'lattice' ? [0.02, -0.09, 0.075, 0.2] : [0, -0.035, 0.05, 0.3] }; S.dirty = true; };
  const word = (t, down) => { const old = big[slot], neu = big[slot ^= 1]; old.classList.remove('in'); old.classList.toggle('up', down); old.classList.toggle('down', !down); neu.textContent = t; neu.className = down ? 'down' : 'up'; size(neu); void neu.offsetWidth; neu.className = 'in'; };
  // machines change with a quick turn: out edge-on, in from the other side
  let fade = 1, want = null;
  const read = () => { const vh = innerHeight, y = scrollY; let i = 0; box.forEach((b, k) => { if (y >= b.y - vh * 0.5) i = k; }); const b = box[i], p = S.clamp((y - b.y + vh * 0.4) / Math.max(1, b.h - vh * 0.6)), d = legs[i].dataset, [t0, t1] = d.turn.split(',').map(Number); goal = +d.from + (+d.to - d.from) * p; turnTo = t0 + (t1 - t0) * p;
    if (i !== at) { const down = i > at; at = i; legs.forEach((l, k) => l.classList.toggle('on', k === i)); links.forEach((a) => { const on = a.hash === '#' + legs[i].id; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'true'); a.parentNode.scrollTo({ left: a.offsetLeft - a.parentNode.clientWidth / 2 + a.offsetWidth / 2, behavior: S.still ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }); document.body.style.backgroundColor = d.tone; word(d.word, down); want = d.scene; if (!S.ready) S.pending = d.scene; else if (S.still) { S.stage.cut(want); want = null; dress(); } }
    legs[i].classList.toggle('off', i < legs.length - 1 && y > b.y + b.h - vh * 0.96);
    if (S.still && S.stage) { S.head = goal; S.stage.lean.x = turnTo; S.stage.look(turnTo, 0); } S.dirty = true; };
  function glide(dt) { if (S.still) { if (S.stage.now !== legs[at].dataset.scene) S.stage.cut(legs[at].dataset.scene); dress(); return; }
    if (want && S.stage.now === want) { want = null; dress(); } if (want) { fade = Math.max(0, fade - dt * 4.2); if (fade === 0) { S.stage.cut(want); want = null; S.head = goal; turn = turnTo - 9; dress(); } } else fade = Math.min(1, fade + dt * 2.4);
    canvas.style.opacity = fade < 1 ? fade.toFixed(3) : ''; canvas.style.transform = fade < 1 ? `translateY(${((1 - fade) * (want ? -5 : 5)).toFixed(2)}vh) scale(${(0.94 + fade * 0.06).toFixed(4)})` : ''; turn += (turnTo - turn) * (1 - Math.exp(-dt * 3.4)); S.head += (goal - S.head) * (1 - Math.exp(-dt * 5)); S.stage.lean.x = turn; S.stage.look(turn, 0); }
  const canvas = $('#stage'); addEventListener('scroll', read, { passive: true }); addEventListener('resize', () => { measure(); read(); }); measure(); read(); S.boot(); addEventListener('load', () => { measure(); read(); }); if (document.fonts) document.fonts.ready.then(() => { measure(); });
})();
