/* Altitude: the reader's scroll moves the machines. Every leg of the way down owns one scene. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], legs = $$('.leg'), num = $('#num'), unit = $('#unit'), high = $('#high'), gauge = $('#gauge'), mark = $('#mark');
  $('#sources').innerHTML = SOURCES.map(([n, u]) => `<a href="${u}">${n}</a>`).join(', ');
  const S = studio({ canvas: $('#stage'), first: 'hero', scenes: legs.map((l) => l.dataset.scene), preload: 3, clean: true, onReady: () => { S.root.classList.add('ready'); S.stage.shift = { globe: { x: 0.08, y: 0.03 }, lattice: { x: 0.1, y: 0.03 } }; read(); }, onFail: () => S.root.classList.add('nogl'), before: glide, pointer: () => true });
  S.auto = false; legs.forEach((l) => { $$('h1, h2, p:not(.quote)', l).forEach((e) => S.split(e)); });
  // the gauge: one notch for each stop
  legs.forEach((l, i) => { const a = document.createElement('a'); a.href = '#' + l.id; a.innerHTML = `<span>${l.dataset.name}</span>`; a.setAttribute('aria-label', l.dataset.name); a.style.top = (i / (legs.length - 1)) * 100 + '%'; gauge.append(a); }); const notches = $$('a', gauge);
  let at = -1, goal = 0, box = []; const measure = () => { box = legs.map((l) => ({ y: l.offsetTop, h: l.offsetHeight })); };
  // one leg's own progress: starts as it arrives, ends just before it leaves
  const read = () => {
    const vh = innerHeight, y = scrollY; let i = 0; box.forEach((b, k) => { if (y >= b.y - vh * 0.5) i = k; }); const b = box[i], p = S.clamp((y - b.y + vh * 0.35) / Math.max(1, b.h - vh * 0.75)); goal = i ? p : S.clamp(y / (b.h - vh) * 0.9);
    if (i !== at) { legs.forEach((l, k) => { l.classList.toggle('on', k === i); l.classList.toggle('gone', k < i); }); at = i; S.scene(legs[i].dataset.scene); notches.forEach((n, k) => { n.classList.toggle('on', k === i); if (k === i) n.setAttribute('aria-current', 'step'); else n.removeAttribute('aria-current'); }); swapWord(legs[i].dataset.word); }
    mark.style.top = ((i + p * (i < legs.length - 1 ? 1 : 0)) / (legs.length - 1)) * 100 + '%'; S.root.classList.toggle('past', y > b.y + b.h - vh * 0.55 && i === legs.length - 1); S.dirty = true; if (S.still) { S.head = goal || S.poseOf(legs[i].dataset.scene); count(1); }
  };
  let word = null, shown = 550000; const swapWord = (w) => { word = w || null; high.classList.toggle('word', !!word); if (word) { S.decode(num, word, 420); unit.textContent = ''; } else { cancelAnimationFrame(num.raf); count(1); } };
  const count = (k) => { const d = legs[at].dataset, a = +d.from, b = +d.to, p = goal, big = Math.max(Math.abs(a), Math.abs(b)); let v = a === b ? a : big > 1000 ? (b === 0 ? a * Math.pow(S.clamp(1 - p / 0.72), 3.6) : a === 0 ? b * Math.pow(S.clamp((p - 0.16) / 0.84), 4) : a + (b - a) * p) : a + (b - a) * p; shown += (v - shown) * k; if (Math.abs(v - shown) < 0.4) shown = v; if (word) return; const m = Math.abs(shown), t = m >= 10000 ? Math.round(m / 1000) : m >= 1000 ? (m / 1000).toFixed(1) : Math.round(m); const s = (shown < -0.5 ? '\u2212' : '') + t, u = m >= 1000 ? 'km' : 'm'; if (num.textContent !== s) num.textContent = s; if (unit.textContent !== u) unit.textContent = u; };
  function glide(dt) { if (at < 0) return; const h = S.head + (goal - S.head) * (1 - Math.exp(-dt * 5)); if (!S.next) S.head = S.clamp(h + (at === 0 ? 0 : 0)); count(1 - Math.exp(-dt * 7)); }
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', () => { measure(); read(); }); measure(); read(); S.boot(); addEventListener('load', () => { measure(); read(); });
})();
