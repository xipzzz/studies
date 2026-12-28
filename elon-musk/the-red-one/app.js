{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, bar = $('#bar'), motion = $('#motion'), canvas = $('#stage'), show = $('#show'), wait = $('#wait');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // the reader's own choice on this page wins over the system setting, and is remembered
  let kept = null; try { kept = localStorage.getItem('study-motion'); } catch (e) { /* storage is off */ }
  let still = kept ? kept === 'off' : calm.matches;

  /* ---------- timeline ---------- */
  const life = [
    ['1971', 'The beginning', 'Born in Pretoria, South Africa, on June 28.'],
    ['1988', 'A new continent', 'Moves to Canada.'],
    ['1995', 'Building for the internet', 'Co-founds Zip2, a web software company, with his brother Kimbal. It is sold in 1999.'],
    ['1999', 'Rethinking payments', 'Co-founds X.com, an online payments company. In 2000 it merges with Confinity and becomes PayPal.'],
    ['2002', 'Looking beyond Earth', 'Becomes a US citizen. Founds SpaceX. PayPal is acquired by eBay.'],
    ['2004', 'An electric direction', 'Joins Tesla as an early investor and chairman.'],
    ['2008', 'Roads and orbit', 'Becomes Tesla CEO and product architect. SpaceX’s Falcon 1 reaches orbit.'],
    ['2015', 'New frontiers', 'Co-founds OpenAI, and later leaves. SpaceX lands a Falcon 9 booster for the first time.'],
    ['2016', 'Mind meets machine', 'Co-founds Neuralink.'],
    ['2017', 'Below the surface', 'Founds The Boring Company.'],
    ['2022', 'The public conversation', 'Buys Twitter, completed on October 27. It is renamed X in 2023.'],
    ['2023', 'A question of intelligence', 'Founds xAI. The Grok chatbot is first released in November.'],
    ['Feb 2026', 'SpaceX acquires xAI', 'SpaceX completes the acquisition on February 2.', 'https://www.spacex.com/updates', 'SpaceX updates'],
    ['Oct 2026', 'A new Roadster', 'Tesla unveils its next-generation Roadster on October 15.', 'https://ir.tesla.com/_flysystem/s3/sec/000162828026066738/tsla-20261021-gen.pdf#page=6', 'Tesla Q3 update'],
  ];
  $('#life').innerHTML = life.map(([y, h, p, u, n], i) => `<li id="y${i}"><time>${y}</time><div><h3>${h}</h3><p>${p}${u ? ` <a href="${u}">${n}</a>` : ''}</p></div></li>`).join('');
  $('#scale').insertAdjacentHTML('afterbegin', life.map(([y, h], i) => { const v = +y.slice(-4) + (i === 12 ? .1 : i === 13 ? .8 : 0); return `<a href="#y${i}" style="left:${((v - 1971) / 55.8 * 100).toFixed(2)}%" aria-label="${y}: ${h}"></a>`; }).join(''));
  const rows = $$('#life li'), ticks = $$('#scale a'), year = $('#year');

  /* ---------- words that rise, titles that decode ---------- */
  // wrap every word in a mask; letters stay together so lines break as usual
  const split = (el, byLetter) => {
    let i = 0;
    const walk = (n) => [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        if (!c.data.trim()) return;
        const f = document.createDocumentFragment();
        (byLetter ? c.data.trim().split('') : c.data.split(/(\s+)/)).forEach((t) => {
          if (!t) return; if (!t.trim()) { f.append(' '); return; }
          const w = document.createElement('span'), s = document.createElement('span'); w.className = 'w'; s.textContent = t; w.style.setProperty('--i', i++); w.append(s); f.append(w);
        });
        c.replaceWith(f);
      } else if (c.nodeType === 1 && c.classList.contains('go')) c.classList.add('fade');
      else if (c.nodeType === 1 && c.tagName === 'A') { const w = document.createElement('span'), s = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i++); s.append(...c.childNodes); w.append(s); c.append(w); } // a link moves as one piece
      else if (c.nodeType === 1 && !/^(svg|H2)$/i.test(c.tagName)) walk(c);
    });
    walk(el);
  };
  const MARKS = '0123456789/<>+=#%';
  const decode = (el, text, ms = 620) => {
    cancelAnimationFrame(el.raf); if (still) { el.textContent = text; return; }
    const t0 = performance.now(), n = text.length;
    const step = (now) => {
      const p = (now - t0) / ms * (n + 3), k = Math.floor(p);
      el.textContent = p >= n + 3 ? text : [...text].map((c, i) => c === ' ' || i < k - 3 ? c : i <= k ? MARKS[(Math.random() * MARKS.length) | 0] : '\u00a0').join('');
      if (p < n + 3) el.raf = requestAnimationFrame(step);
    };
    el.textContent = '\u00a0'; step(t0);
  };
  const titled = (h) => { const t = h.textContent.trim(); h.setAttribute('aria-label', t); h.innerHTML = '<span aria-hidden="true"></span>'; const s = h.firstChild; s.textContent = t; return () => decode(s, t); };
  const rules = (sel) => $$(sel).forEach((l, i) => { const r = document.createElement('i'); r.className = 'rule'; r.style.setProperty('--i', i % 8); l.append(r); });

  /* ---------- turn labels ---------- */
  const cos = $$('.co'), arrow = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
  cos.forEach((c) => {
    const t = $('.turn', c), pick = $('[aria-pressed=true]', c), name = pick ? pick.dataset.name : t.dataset.name;
    t.tabIndex = 0; t.setAttribute('role', 'group'); t.setAttribute('aria-label', `${name}, 3D model. Use the left and right arrow keys to turn it.`);
    t.innerHTML = `<div class="tag fade"><span><b>${name}</b><i>, drag to turn</i></span><button type="button" aria-label="Turn left" data-d="-1">${arrow('M12.5 4 6.5 10l6 6')}</button><button type="button" aria-label="Turn right" data-d="1">${arrow('m7.5 4 6 6-6 6')}</button></div>`;
  });
  const hero = $('#p-top');
  $('h1').setAttribute('aria-label', 'Elon Musk'); $$('h1 > span').forEach((s) => { s.setAttribute('aria-hidden', 'true'); }); split($('h1'), true); split($('.intro p')); $('.acts').classList.add('fade');
  rules('.picks li, .facts li, #life li, .more figure');
  const titles = cos.map((c) => titled($('h2', c)));
  cos.forEach((c) => split($('.text', c)));
  // the lower part of the page: each block plays once, as it arrives
  const blocks = [$('#timeline .side'), ...rows, $('#words > h2'), ...$$('#words figure'), $('.sign'), $('.foot')], late = new Map();
  late.set($('#timeline .side'), titled($('#timeline h2'))); late.set($('#words > h2'), titled($('#words > h2')));
  blocks.forEach((b) => { if (!late.has(b)) split(b); });
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); e.target.classList.add('on'); const f = late.get(e.target); if (f) f(); } }), { rootMargin: '0px 0px -9% 0px' });
  blocks.forEach((b) => { b.classList.add('rise'); seen.observe(b); });

  /* ---------- which scene the reader is in ---------- */
  const panels = [hero, ...cos], marks = $$('.track > div'), after = [$('#timeline'), $('#words'), $('#end')], LAST = 7;
  const grounds = [...panels.map((p) => p.dataset.ground), $('#timeline').dataset.ground];
  const links = $$('#bar nav a'), linked = links.map((a) => $(a.getAttribute('href')));
  panels.forEach((p) => p.classList.add('rise'));
  let stage = null, at = -1, shown = -1, row = -1, dirty = true, ready = false;

  const enter = (i) => { // called at the moment the stage has swapped
    shown = i; panels.forEach((p, k) => { p.classList.remove('off'); if (k !== i) p.classList.remove('on'); p.inert = k !== i; });
    show.style.backgroundColor = grounds[i]; tint();
    if (i > 0 && i < LAST) titles[i - 1]();
    if (panels[i]) { void panels[i].offsetWidth; panels[i].classList.add('on'); }
  };
  const leave = () => { const p = panels[shown]; if (p && !still) p.classList.add('off'); };
  const tint = () => {
    const top = after.slice(1).filter((a) => a.getBoundingClientRect().top <= 32).pop(), ink = !top && shown === LAST;
    root.style.setProperty('--fore', ink ? '#120e10' : '#fff'); root.style.setProperty('--ground', top ? top.dataset.ground : grounds[Math.max(0, shown)]);
  };
  const setRow = (i) => { if (i === row) return; row = i; rows.forEach((r, k) => r.classList.toggle('now', k === i)); ticks.forEach((r, k) => r.classList.toggle('on', k === i)); decode(year, life[i][0].slice(-4), 380); };
  const read = () => {
    const vh = innerHeight, i = after[0].getBoundingClientRect().top < vh * .5 ? LAST : clamp(Math.round(scrollY / (marks[1].offsetTop || vh)), 0, LAST - 1);
    if (i !== at) { at = i; if (ready) { if (stage) { stage.go(i); if (still) dirty = true; if (i !== shown) leave(); else panels[i] && panels[i].classList.remove('off'); } else enter(i); } }
    tint();
    const on = $('#end').getBoundingClientRect().top <= vh * .3 ? -1 : after[1].getBoundingClientRect().top <= vh * .45 ? 7 : i === LAST ? 6 : i - 1;
    links.forEach((a, k) => { const y = k === on; if (y !== a.classList.contains('on')) { a.classList.toggle('on', y); y ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (y) { const n = a.parentNode; n.scrollLeft = a.offsetLeft - n.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2; } } });
    let r = 0; rows.forEach((e, k) => { if (e.getBoundingClientRect().top < vh * .5) r = k; }); setRow(r);
  };
  addEventListener('scroll', () => { read(); }, { passive: true });

  /* ---------- motion switch ---------- */
  const setStill = (v) => { still = v; root.classList.toggle('still', v); motion.setAttribute('aria-pressed', v); motion.textContent = v ? 'Play motion' : 'Pause motion'; dirty = true; };
  setStill(still); motion.onclick = $('#play').onclick = () => { setStill(!still); try { localStorage.setItem('study-motion', still ? 'off' : 'on'); } catch (e) { /* storage is off */ } };
  calm.addEventListener('change', () => setStill(calm.matches));

  /* ---------- 3D ---------- */
  const h1 = $('h1'); let dpr = Math.min(devicePixelRatio || 1, 2);
  const fit = () => {
    read(); if (!stage) return;
    const c = canvas.getBoundingClientRect(), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; stage.size(w, h, dpr);
    const box = (e, cut = 0) => { const r = e.getBoundingClientRect(); return { x: (r.left - c.left) / w, y: (r.top - c.top) / h, w: r.width / w, h: Math.max(60, r.height - cut) / h }; };
    const [a, b] = $$('h1 > span').map((s) => { const l = $$('.w', s); return [l[0].getBoundingClientRect(), l[l.length - 1].getBoundingClientRect()]; });
    const intro = $('.intro').getBoundingClientRect(), top = bar.getBoundingClientRect().height;
    stage.layout([{ x: 0, y: top / h, w: 1, h: (intro.top - c.top - top) / h }, ...cos.map((e) => box($('.turn', e), 46))], b[0].top > a[0].top + 5 ? .87 : (a[1].right + b[0].left) / 2 / w); dirty = true;
  };
  const start = () => {
    const T = window.THREE; if (!T || !window.buildModels) throw new Error('library missing');
    const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
    r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1;
    const lib = buildModels(T), fresh = buildCars(T);
    // the cars are a ready-made model, credited in the notes; silver paint keeps them clear of the red page
    const PAINT = { sport: [0xe4e2df, 0.35], liftback: [0xb9b8bd, 0.6], sedan: [0x2a2c33, 0.6] };
    lib.car = (kind) => { const g = fresh.car(kind), m = g.userData.mats, p = PAINT[kind]; g.traverse((o) => { if (o.name === 'rim' || o.name === 'rimcap') { o.material.color.set(0xe6e3e0); o.material.metalness = 0.25; } }); if (m) { m.paint.color.set(p[0]); m.paint.metalness = p[1]; m.head.color.set(0xffffff); m.brake.color.set(0xe01028); g.userData.w = kind === 'liftback' ? 5.1 : 4.8; } return g; };
    stage = createStage(T, r, lib); fit();
    let last = 0, clock = 2, slow = 16, n = 0;
    const open = () => { wait.textContent = ''; ready = true; stage.go(at); stage.begin((i, moved) => { if (moved) enter(i); }); enter(stage.now); if (at !== shown) leave(); };
    const frame = (now) => {
      requestAnimationFrame(frame);
      const ms = now - last, dt = clamp(ms / 1000 || .016, .001, .05); last = now;
      if (document.hidden || after[1].getBoundingClientRect().top <= 0) return;
      if (still && !dirty && !stage.busy()) return;
      if (!still) clock += dt; dirty = false; stage.update(clock, dt, still);
      if (stage.now === 0) h1.style.transform = `translate3d(${(stage.lean.x * 16).toFixed(2)}px,${(stage.lean.y * 6).toFixed(2)}px,0)`; // the name sits further back than the objects
      if (++n === 3) { open(); dirty = true; const warm = () => { if (stage.warm() > 1) setTimeout(warm, 160); }; setTimeout(warm, 1500); }
      // step the resolution down once or twice on slower devices
      if (n > 150 && ms < 400) { slow = slow * .97 + ms * .03; if (slow > 27 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 16; n = 60; fit(); } }
    };
    requestAnimationFrame(frame);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
    addEventListener('resize', fit); new ResizeObserver(fit).observe($('.pin')); if (document.fonts) document.fonts.ready.then(fit);
  };
  read();
  try { start(); } catch (e) { console.warn('3D stage:', e); stage = null; ready = true; wait.textContent = ''; enter(at); }

  /* ---------- picking, turning and pointing ---------- */
  const spot = (x, y) => { const c = canvas.getBoundingClientRect(); return { x: (x - c.left) / c.width, y: (y - c.top) / c.height }; };
  cos.forEach((c, i) => {
    const t = $('.turn', c), label = $('.tag b', t), picks = $$('[data-show]', c);
    picks.forEach((b) => { b.onclick = () => {
      picks.forEach((o) => o.setAttribute('aria-pressed', o === b)); decode(label, b.dataset.name, 420);
      t.setAttribute('aria-label', `${b.dataset.name}, 3D model. Use the left and right arrow keys to turn it.`);
      if (stage) { const r = b.getBoundingClientRect(); stage.show(i, b.dataset.show, spot(r.left + Math.min(40, r.width / 2), r.top + r.height / 2)); } dirty = true;
    }; });
    const turn = (d) => { if (stage) stage.turn(i, d); dirty = true; };
    let x = null, went = 0;
    t.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; x = e.clientX; went = 0; t.setPointerCapture(e.pointerId); });
    t.addEventListener('pointermove', (e) => { if (x === null) return; went += Math.abs(e.clientX - x); turn((e.clientX - x) * .0085); x = e.clientX; });
    t.addEventListener('pointerup', (e) => { if (x !== null && went < 6 && stage && !still) { const p = spot(e.clientX, e.clientY); stage.ripple(p.x, p.y); } }); // a press sends a wave out
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => t.addEventListener(n, () => { x = null; }));
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); turn(e.key === 'ArrowLeft' ? -.35 : .35); } });
    $$('.tag button', t).forEach((b) => { b.onclick = () => turn(+b.dataset.d * Math.PI / 4); });
  });
  // the clear frame follows a mouse over the objects; on touch it drifts by itself
  $('.pin').addEventListener('pointermove', (e) => {
    if (!stage || e.pointerType !== 'mouse') return; const p = spot(e.clientX, e.clientY); stage.look(clamp(p.x * 2 - 1, -1, 1), clamp(p.y * 2 - 1, -1, 1));
    stage.point(e.target.closest('.turn') || (shown === 0 && !e.target.closest('.intro')) ? p : null); dirty = true;
  });
  $('.pin').addEventListener('pointerleave', () => { if (stage) { stage.point(null); stage.look(0, 0); } });
}
