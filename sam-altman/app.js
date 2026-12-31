/* The director: reads the scroll, tells the painting what to show, and brings words in and out. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, S = Stage, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (x) => x * x * (3 - 2 * x);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), heroes = $$('.hero'), papers = $$('.paper'), links = $$('#rail a'), live = $('#live'), g = live.getContext('2d');

  /* words */
  const letters = (el) => { const t = el.textContent, sr = document.createElement('span'); sr.className = 'vh'; sr.textContent = t; let i = 0; const box = document.createElement('span'); box.setAttribute('aria-hidden', 'true'); t.split(' ').forEach((w, k) => { if (k) box.append(' '); const d = document.createElement('span'); d.className = 'wd' + (w === 'Candlelight' ? ' scr' : ''); [...w].forEach((c) => { const x = document.createElement('span'); x.className = 'ch'; x.textContent = c; x.style.setProperty('--i', i++); d.append(x); }); box.append(d); }); el.textContent = ''; el.append(sr, box); if (t.length > 8) el.classList.add('long'); };
  const words = (el, deep) => { let i = 0; [...el.childNodes].forEach((n) => { if (n.nodeType !== 3) return; const f = document.createDocumentFragment(); n.data.split(/(\s+)/).forEach((w) => { if (!w) return; if (!w.trim()) { f.append(' '); return; } const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); if (deep) { const q = document.createElement('span'); q.textContent = w; s.append(q); } else s.textContent = w; f.append(s); }); n.replaceWith(f); }); };
  $$('.title').forEach(letters); $$('.motto').forEach((m) => words(m)); $$('.say, .bye').forEach((m) => words(m, true)); $('.bye').classList.add('say');

  /* cards rise when they come into view */
  $$('.feat, .card, .wide, .explode .txt').forEach((e) => e.classList.add('rise')); $$('.dates').forEach((d) => [...d.children].forEach((l, i) => l.style.setProperty('--n', i)));
  const io = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); $$('.rise, .say').forEach((e) => io.observe(e));

  /* sizes */
  let H = innerHeight, W = innerWidth, pos = [], ld = 1; const chs = $$('.title .ch');
  const measure = () => { H = innerHeight; W = innerWidth; S.fit(); heroes.forEach((h, i) => h.classList.toggle('deep', i > 0 && S.deep(h.dataset.pic))); ld = Math.min(devicePixelRatio || 1, W < 800 ? 1.5 : 1.75); live.width = Math.round(S.W * ld); live.height = Math.round(S.H * ld); const y = scrollY; pos = heroes.map((h) => { const r = h.getBoundingClientRect(); return { top: r.top + y, h: r.height }; }); heroes.forEach((h) => { const s = $('.stick', h).getBoundingClientRect(); $$('.ch', h).forEach((c) => { let x = 0, yy = 0, e = c; const st = $('.stick', h); while (e && e !== st) { x += e.offsetLeft; yy += e.offsetTop; e = e.offsetParent; } c.style.setProperty('--ox', x + 'px'); c.style.setProperty('--oy', yy + 'px'); }); }); };

  /* where are we */
  let at = -1, state = '', ptr = null, pAt = 0, prog = 0, intro = 0, started = 0;
  const paperOf = (i) => (i < 0 ? '#0d0b09' : papers[i].dataset.paper);
  const read = () => {
    const y = S.sy = scrollY; let k = -1; pos.forEach((p, i) => { if (y > p.top - H * 1.0) k = i; }); if (k < 0) k = 0; S.k = k; const p = pos[k], h = heroes[k], top = p.top - y, bot = top + p.h, i = +h.dataset.i; prog = clamp((y - p.top) / (p.h - H));
    if (k === 0) { S.rev = intro; S.wash = 0; S.p0 = S.p1 = rgb('#0d0b09'); }
    else { const first = k === 1; S.p0 = first ? rgb('#0d0b09') : rgb(paperOf(i - 1)); S.p1 = rgb(paperOf(i)); S.rev = first ? 1 : clamp((H * .92 - top) / (H * 1.02)); S.wash = clamp((H * 1.22 - bot) / (H * .86)); }
    const n = h.dataset.pic; if (S.now !== n) { S.now = n; } const near = heroes.slice(Math.max(0, k - 1), k + 3).map((e) => e.dataset.pic); near.forEach(S.need); S.keep(near);
    const on = S.rev > .55 && S.wash < .5, dk = on || (S.wash >= .5 ? papers[Math.max(0, i)].classList.contains('dark') : k > 1 && papers[i - 1] && papers[i - 1].classList.contains('dark')); 
    const end = $('#end').getBoundingClientRect().top < H * .72, s = [dk || end ? 'lit' : '', k === 0 && prog < .5 ? 'top' : '', end ? 'fin' : ''].join(' '); if (s !== state) { state = s; ['lit', 'top', 'fin'].forEach((c) => root.classList.toggle(c, s.includes(c))); }
    heroes.forEach((e, j) => { if (Math.abs(j - k) > 1) return; const q = j === k ? prog : j < k ? 1 : 0, c = e === heroes[0]; const a = c ? (intro > .5 ? (q < .26 ? 1 : 3) : 0) : j > k ? 0 : (S.rev > .62 || k === 1 ? (q < .4 ? 1 : q < .84 ? 2 : 3) : 0); if (e.dataset.s !== String(a)) { e.dataset.s = a; e.classList.toggle('show1', a === 1); e.classList.toggle('show2', c ? a === 1 : a === 2 || a === 3); e.classList.toggle('gone', a === 3); } });
    /* the small label of the painting: with the big words on wide windows, after them on small ones, gone before the paper comes */
    heroes.forEach((e, j) => { const on2 = j === k && k > 0 && (S.rev > .62 || k === 1) && prog >= (W <= 900 ? .66 : .44) && S.wash < .05; if (e.dataset.l !== String(+on2)) { e.dataset.l = +on2; e.classList.toggle('label', on2); } });
    const cur = prog >= 1 || k > 0 ? i : -1; if (cur !== at) { at = cur; links.forEach((a, j) => { const o = j === cur; a.classList.toggle('on', o); if (o) { a.setAttribute('aria-current', 'true'); if (W <= 900) a.parentNode.parentNode.scrollTo({ left: a.offsetLeft - (a.parentNode.parentNode.clientWidth - a.offsetWidth) / 2, behavior: S.calm ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); }); }
    const all = document.body.scrollHeight - H, burn = clamp(y / all), wax = $('.wax'); if (wax) { const top2 = 31 + burn * 78; wax.setAttribute('y', top2.toFixed(1)); wax.setAttribute('height', (119 - top2).toFixed(1)); $('.wick').setAttribute('d', `M12 ${(top2 - 6).toFixed(1)}v6`); $('#flame').parentNode.style.setProperty('--fy', '0px'); $('#flame').setAttribute('data-y', top2); $('.candle').style.setProperty('--d', (top2 - 31).toFixed(1) + 'px'); }
    { const a = heroes[k].dataset.s, deep = k > 0 && S.deep(heroes[k].dataset.pic); S.word = a === '1' && deep; S.veil = k === 0 ? (a === '1' ? .9 : 0) : a === '2' ? 1 : a === '3' && heroes[k].dataset.l === '1' ? .5 : a === '1' && !deep ? .3 : 0; } { const u = S.calm ? .5 : k === 0 ? prog : k === 1 ? 1 : clamp(prog / .9); S.pan = u * u * (3 - 2 * u); } S.fg = h.classList.contains('door') ? ease(clamp((prog - .26) / .44)) : 0; if (S.calm && S.fg > 0) S.fg = 1; S.push = k === 0 ? prog * .5 : k === 1 ? .5 + prog * .35 : (1 - prog) * .16; S.dirty = true;
  };

  /* the light */
  const move = (x, y) => { S.light.tx = x / S.W; S.light.ty = y / S.H; S.moved = pAt = performance.now(); ptr = { x, y }; };
  addEventListener('pointermove', (e) => move(e.clientX, e.clientY), { passive: true }); addEventListener('pointerdown', (e) => move(e.clientX, e.clientY), { passive: true }); addEventListener('click', (e) => { if (live.on && !e.target.closest('a, button, input, .paper, footer')) { Live.hit(e.clientX, e.clientY); S.flash = 1; } }); document.addEventListener('pointerleave', () => { ptr = null; });
  const pics = ['geographer', 'babel', 'wanderer', 'lacemaker'].map((n) => { const i = new Image(); i.src = `art/${n}-s.webp`; return i; });

  /* things on the paper stand in the same light: their shadow falls away from it, and the near edge catches it */
  const solid = $$('.card .art, .feat .art, .lace .cloth').filter((e) => e.matches('.dk, .pk, .list, .crowd, .halls, .repaint, .strings, .cloth, .scale')).concat($$('.duplex canvas')); let was = ''; solid.forEach((e) => e.classList.add('solid'));
  const eye = new IntersectionObserver((l) => { l.forEach((e) => { e.target.near = e.isIntersecting; }); was = ''; }, { rootMargin: '60px' }); solid.forEach((e) => eye.observe(e));
  const shade = () => { const L = solid.filter((e) => e.near); if (!L.length) return; const x = S.light.x * S.W, y = S.light.y * S.H, now = `${x.toFixed(0)},${y.toFixed(0)},${scrollY.toFixed(0)}`; if (now === was) return; was = now;
    L.map((e) => [e, e.getBoundingClientRect()]).forEach(([e, r]) => { const dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y, d = Math.hypot(dx, dy) || 1, on = !S.calm && ptr && x > r.left && x < r.right && y > r.top && y < r.bottom, q = Math.min(30, d * .06), c = e.style; c.setProperty('--mx', (x - r.left).toFixed(0) + 'px'); c.setProperty('--my', (y - r.top).toFixed(0) + 'px'); c.setProperty('--sx', (dx / d * q).toFixed(1) + 'px'); c.setProperty('--sy', (dy / d * q + 7).toFixed(1) + 'px'); c.setProperty('--sb', (18 + q * 1.5).toFixed(0) + 'px'); c.setProperty('--tx', on ? (dy / r.height * 3).toFixed(2) + 'deg' : '0deg'); c.setProperty('--ty', on ? (-dx / r.width * 3).toFixed(2) + 'deg' : '0deg'); }); };

  /* frames */
  let last = 0, slow = 0, cnt = 0, clock = 0; const lights = heroes.map((h) => $('.title', h));
  const frame = (now) => {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (document.hidden) return; const dt = clamp(ms / 1000, .001, .05); if (!S.calm) clock += dt;
    if (started && intro < 1) { intro = S.calm ? 1 : clamp((now - started) / 2600); read(); }
    S.light.on = started ? S.light.on + (1 - S.light.on) * (1 - Math.exp(-dt * 1.4)) : 0; if (window.Gate) Gate.draw(dt, S.k ? 1 : prog, !S.k, started); S.draw(dt);
    root.style.setProperty('--lx', (S.light.x * S.W).toFixed(1) + 'px'); root.style.setProperty('--ly', (S.light.y * S.H).toFixed(1) + 'px');
    const t = S.tex[S.now], k = t && t.t && !S.hold ? ease(clamp((S.rev - .72) / .28)) * (1 - ease(clamp(S.wash / .3))) * (1 - ease(clamp(S.hz / .3))) : 0; if (k > .01) { g.setTransform(ld, 0, 0, ld, 0, 0); try { Live.draw(S.now, g, S.W, S.H, clock, k, { ptr: performance.now() - pAt < 1500 ? ptr : null, p: prog, pics, pluck: window.pluck }); } catch (e) { if (!live.bad) console.error('live', e); live.bad = 1; } live.on = 1; } else if (live.on) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, live.width, live.height); live.on = 0; }
    shade(); Demos.tick(clock, dt, S.calm);
    if (ms < 200) { slow = slow * .95 + ms * .05; if (++cnt > 120 && slow > 26 && (S.cap || S.dpr) > 1) { S.cap = Math.max(1, S.dpr - .3); S.fit(); slow = 14; cnt = 0; } }
  };

  /* motion is always on, soft and slow. Where the device asks for less motion (S.soft) there are no big zooms and no long scroll rides */
  /* the bar of chapters fades at its right end while there is more to see */
  const list = $('#rail ol'), more = () => list.classList.toggle('more', list.scrollLeft + list.clientWidth < list.scrollWidth - 6); list.addEventListener('scroll', more, { passive: true }); addEventListener('resize', more); more(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(more);

  /* chapters: a link goes to the moment when the title stands */
  const go = (id, jump) => { const j = heroes.findIndex((h) => h.id === id); if (j < 0) return false; measure(); scrollTo({ top: pos[j].top + (j ? (pos[j].h - H) * .14 : 0), behavior: jump || S.calm || S.soft ? 'auto' : 'smooth' }); return true; };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.hash.slice(1); const far = heroes.findIndex((h) => h.id === id), far2 = Math.abs(far - (at + 1)) > 1; if (go(id, far2)) { e.preventDefault(); try { history.replaceState(null, '', '#' + id); } catch (x) { /* framed */ } } });

  addEventListener('scroll', read, { passive: true }); addEventListener('resize', () => { measure(); read(); }); new ResizeObserver(() => { const y = scrollY; pos = heroes.map((h) => { const r = h.getBoundingClientRect(); return { top: r.top + y, h: r.height }; }); read(); }).observe(document.body);
  if (document.fonts) document.fonts.load("700 40px 'Schibsted Grotesk'").catch(() => {}).then(() => { S.fonts = true; S.dirty = true; }); else S.fonts = true;
  measure(); read(); Demos.start();
  const begin = () => { if (started) return; started = performance.now(); root.classList.remove('wait'); root.classList.add('ready'); if (location.hash.length > 1) go(location.hash.slice(1), true); measure(); read(); if (window.drawPlan) window.drawPlan(); };
  Promise.all([S.strokes, S.need('orrery'), window.Gate && Gate.ready, document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : 0]).then(begin, begin); setTimeout(begin, 6000); requestAnimationFrame(frame);
  // no WebGL here: the paintings become plain fixed pictures
  S.onfail = () => { root.classList.add('nogl'); heroes.forEach((h) => { h.style.backgroundImage = `linear-gradient(#0003, #000a), url(art/${h.classList.contains('door') ? 'f-' : ''}${h.dataset.pic}.webp)`; if (W > 900) h.style.backgroundAttachment = 'fixed'; }); papers.forEach((p) => { p.style.background = p.dataset.paper; }); }; if (!S.ok) S.onfail();
})();
