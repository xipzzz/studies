/* The black study: one long scroll. The canvas stays behind the words and changes scene with them. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  /* ---------- write the page from the shared data ---------- */
  LIFE.forEach(([y, h, p, u, n]) => $('#life').append(el(`<li data-year="${y}"><b>${y}</b><h3>${h}</h3><p>${p}${u ? ` <a href="${u}">${n}</a>` : ''}</p></li>`)));
  QUOTES.forEach(([q, c, u]) => $('#quotes').append(el(`<figure><blockquote>“${q}”</blockquote><figcaption>${c}<br><a href="${u}">Source</a></figcaption></figure>`)));
  SOURCES.forEach(([n, u]) => $('#sources').append(el(`<li><a href="${u}">${n}</a></li>`)));
  const stops = []; COMPANIES.forEach((c, i) => {
    const kinds = new Set(c.stops.map((s) => s[0])), pick = kinds.size > 1, own = c.id === 'spacex'; const p = el(`<article class="co" id="p-${c.id}"><p class="no"><b>0${i + 1}</b> / 06 &nbsp; ${c.field}</p><h2${c.name.length > 11 ? ' class="long"' : ''}></h2><div class="info"><h3>${c.line}</h3><p>${c.text}</p><div class="cells">${c.stops.map((s, k) => (pick ? `<button class="cell" type="button" data-k="${k}" data-show="${s[0]}" aria-pressed="false"><b>${s[1]}</b><span>${s[2]}</span></button>` : `<div class="cell"><b>${s[1]}</b><span>${s[2]}</span></div>`)).join('')}</div></div></article>`);
    $('#panels').append(p); (own ? c.stops : [c.stops[0]]).forEach((s, k) => { const d = document.createElement('div'); if (!k) d.id = c.id; $('#track').append(d); stops.push({ c, p, scene: s[0], k }); });
  });
  const picked = {};

  const S = studio({ canvas: $('#stage'), first: 'hero', scenes: ['hero', 'limb', 'sport', 'launch', 'landing', 'satellite', 'capsule', 'globe', 'implant', 'borer', 'lattice', 'pickup', 'liftback', 'sedan', 'hand'], preload: 3,
    onLoad: (p) => $('#load').style.setProperty('--p', p), onReady: () => { S.root.classList.add('ready'); const car = { x: -0.15, y: 0.07 }; S.stage.shift = { sport: car, liftback: car, sedan: car, pickup: { x: -0.17, y: 0.02 }, capsule: { x: -0.08, y: 0.08 } }; scroll(); }, onFail: () => S.root.classList.add('nogl', 'ready'),
    onSwap: (n) => deck(n), onFrame: () => follow(), turn: $('.pin'), pointer: (e) => !e.target.closest('a,button,input') });

  /* ---------- words ---------- */
  $$('h1 > span').forEach((l, j) => { [...l.childNodes].forEach((n) => { if (n.nodeType === 3) n.replaceWith(...[...n.data].map((c, i) => { const s = document.createElement('span'); s.className = 't'; s.textContent = c; s.style.setProperty('--i', i + j * 3); return s; })); else { n.classList.add('t'); n.style.setProperty('--i', 6); } }); });
  $$('.co').forEach((p, i) => { const h = $('h2', p), t = COMPANIES[i].name; h.setAttribute('aria-label', t); h.innerHTML = '<span aria-hidden="true"></span><i></i>'; h.firstChild.textContent = t; p.say = () => S.decode(h.firstChild, t, 560); S.split($('.info h3', p)); S.split($('.info > p', p)); });
  const rises = [...$$('[data-in]'), ...$$('blockquote'), ...$$('#timeline h2, #words h2')]; rises.forEach((r) => S.split(r)); S.once(rises); const yr = $('#year'); let year = '';
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { $$('#life li').forEach((l) => l.classList.toggle('now', l === e.target)); const y = e.target.dataset.year; if (y !== year) { year = y; yr.classList.toggle('long', y.length > 4); S.decode(yr, y, 380); } } }), { rootMargin: '-48% 0px -50% 0px' }); $$('#life li').forEach((l) => near.observe(l));

  /* ---------- the player ---------- */
  const head = $('#head'), step = $('#step'), kind = $('#kind'), ticks = $('#ticks'); let said = '', shown = '';
  const deck = (n) => { const d = SHOW[n]; if (!d || shown === n) return; shown = n; kind.textContent = d.kind; S.unspin(); ticks.innerHTML = d.steps.map(([a, b], i) => `<span style="left:${a * 100}%"${d.steps[i + 1] && d.steps[i + 1][0] - a < 0.1 ? ' class="bare"' : ''}>${b}</span>`).join(''); said = ''; };
  const follow = () => { if (!SHOW[S.stage.now]) return; const v = S.head; if (S.auto) head.value = Math.round(v * 1000); head.style.setProperty('--v', v * 100 + '%'); const w = stepAt(S.stage.now, v); if (w !== said) { said = w; S.decode(step, w, 300); head.setAttribute('aria-valuetext', w); [...ticks.children].forEach((t) => t.classList.toggle('on', t.textContent === w)); } };
  head.addEventListener('input', () => { S.auto = false; S.setHead(head.value / 1000); }); ['change', 'pointerup', 'blur'].forEach((e) => head.addEventListener(e, () => { S.auto = true; })); $('#again').addEventListener('click', () => { S.auto = true; S.setHead(0); });

  /* ---------- scroll ---------- */
  const show = $('#show'), life = $('#life'), line = $('#line'), nav = $$('#bar nav a'), words = $('#words'); let at = -1, press = null, navOn = null;
  const mark = (id) => { if (id === navOn) return; navOn = id; nav.forEach((a) => { const on = a.hash === '#' + id; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'true'); const n = a.parentNode; n.scrollTo({ left: a.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2, behavior: S.still ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }); };
  const cells = (s) => $$('button.cell', s.p).forEach((b) => { const on = b.dataset.show === s.now, r = b.parentNode; b.setAttribute('aria-pressed', on); if (on && r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - 20, behavior: S.still ? 'auto' : 'smooth' }); });
  const enter = (i) => { if (i === at) return; const was = stops[at], s = stops[i]; at = i; if (!was || !s || was.p !== s.p) { if (was) { was.p.classList.remove('on'); was.p.classList.add('off'); setTimeout(() => was.p.classList.remove('off'), 420); } if (s) { s.p.classList.remove('off'); s.p.classList.add('on'); s.p.say(); } } if (s) { s.now = s.c.id === 'tesla' ? picked.tesla || s.scene : s.scene; cells(s); S.scene(s.now, press); press = null; } };
  const scroll = () => {
    const vh = innerHeight, y = scrollY, top = show.offsetTop, end = top + show.offsetHeight - vh, tl = $('#timeline').offsetTop; S.dirty = true;
    if (y < tl - vh * 0.45) { enter(-1); S.scene('hero'); mark('top'); } else if (y < top - vh * 0.5) { enter(-1); S.scene('limb'); mark('timeline'); } else if (y < end + vh * 0.5) { const i = S.clamp(Math.round((y - top) / vh), 0, stops.length - 1); enter(i); mark(stops[i].c.id); } else { enter(-1); const e = $('#end').offsetTop; S.scene(y > e - vh * 0.6 ? 'hero' : 'limb'); mark(y > e - vh * 0.6 ? 'end' : 'words'); }
    const run = (y > tl - 60 && y < top - 20) || y > end + 20; S.root.classList.toggle('solid', run); line.style.setProperty('--p', S.clamp((y - tl) / (life.offsetHeight - vh * 0.5)));
  };
  addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll);
  $('#panels').addEventListener('click', (e) => { const b = e.target.closest('button.cell'); if (!b) return; const s = stops[at]; if (!s) return; const from = { x: 0.52, y: 0.5 }; if (s.c.id === 'tesla') { picked.tesla = b.dataset.show; s.now = b.dataset.show; cells(s); S.scene(s.now, S.still ? null : from); } else { const j = stops.findIndex((q) => q.c === s.c && q.scene === b.dataset.show); press = S.still ? null : from; scrollTo({ top: show.offsetTop + j * innerHeight, behavior: 'instant' }); } });
  addEventListener('keydown', (e) => { if (at < 0 || e.target.closest('input,nav') || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowLeft') S.nudge(-1.6); if (e.key === 'ArrowRight') S.nudge(1.6); });
  scroll(); S.boot();
})();
