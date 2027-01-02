// The five wall panels, close up: a tap or click on a panel opens its drawing large, with labels, a second zoom and a clear way out.
import { PANELS } from './panels.js';
const el = (t, a = {}, h = '') => { const e = document.createElement(t); for (const k in a) e.setAttribute(k, a[k]); e.innerHTML = h; return e; }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const art = p => `<svg viewBox="0 0 1600 1472" role="img" aria-label="${p.alt}"><image href="img/${p.img}.webp" width="1600" height="1472"/>` + (p.paths || []).map(d => `<path class="ar" d="${d}"/>`).join('') +
  p.labels.map(l => (l.to ? `<path class="ld" d="M${l.from[0]} ${l.from[1]}L${l.to[0]} ${l.to[1]}"/><circle cx="${l.to[0]}" cy="${l.to[1]}" r="9"/>` : '') + `<text x="${l.at[0]}" y="${l.at[1]}" text-anchor="${l.side}">${l.text.map((t, i) => `<tspan x="${l.at[0]}" dy="${i ? 58 : 0}">${t}</tspan>`).join('')}</text>`).join('') + '</svg>';

export function createLook() {
  const box = el('dialog', { id: 'look', 'aria-labelledby': 'lookT' }, `<div class="top"><p></p><button type="button" class="x">Close</button></div><div class="pic" tabindex="0" aria-label="The drawing. Tap it, pinch it, or use plus and minus to zoom"><div></div></div><div class="zoom" role="group" aria-label="Zoom"><button type="button" aria-label="Smaller">&minus;</button><button type="button" aria-label="Larger">+</button></div><div class="txt"><h2 id="lookT"></h2><p></p><p class="src"></p></div><nav><button type="button">Back</button><button type="button">Next</button></nav>`);
  const pic = box.querySelector('.pic'), inner = pic.firstChild, [small, large] = box.querySelectorAll('.zoom button'), [back, next] = box.querySelectorAll('nav button'), [count] = box.querySelectorAll('.top p'), ttl = box.querySelector('h2'), [say, src] = box.querySelectorAll('.txt p'), sees = el('div', { id: 'sees' });
  const dots = PANELS.map((p, i) => { const b = el('button', { type: 'button', class: 'see', 'aria-label': 'Look closer: ' + p.title }, '<i></i>Look closer'); b.hidden = true; b.onclick = () => open(i); sees.append(b); return b; }); document.body.append(sees, box);
  let n = 0, z = 1, x = 0, y = 0, from = null, quads = null;
  const put = () => { const r = pic.getBoundingClientRect(), mx = r.width * (z - 1) / 2, my = r.height * (z - 1) / 2; x = clamp(x, -mx, mx); y = clamp(y, -my, my); inner.style.transform = `translate(${x}px,${y}px) scale(${z})`; pic.classList.toggle('in', z > 1.01); small.disabled = z < 1.01; large.disabled = z > 3.99; count.textContent = z > 1.01 ? 'Drag to move' : `Drawing ${n + 1} of ${PANELS.length}`; };
  const zoom = (k, cx, cy) => { const r = pic.getBoundingClientRect(), o = z; z = clamp(z * k, 1, 4); const u = (cx ?? r.left + r.width / 2) - r.left - r.width / 2, v = (cy ?? r.top + r.height / 2) - r.top - r.height / 2; x = u - (u - x) * z / o; y = v - (v - y) * z / o; put(); };
  const show = i => { n = (i + PANELS.length) % PANELS.length; const p = PANELS[n]; count.textContent = `Drawing ${n + 1} of ${PANELS.length}`; ttl.textContent = p.title; say.textContent = p.say; src.innerHTML = p.src; inner.innerHTML = art(p); z = 1; x = y = 0; put(); };
  const open = i => { from = document.activeElement; show(i); if (!box.open) { box.showModal ? box.showModal() : box.setAttribute('open', ''); box.scrollTop = 0; } put(); };
  const close = () => box.close ? box.close() : box.removeAttribute('open');
  box.addEventListener('close', () => from?.focus?.({ preventScroll: true })); box.querySelector('.x').onclick = close; back.onclick = () => show(n - 1); next.onclick = () => show(n + 1); small.onclick = () => zoom(1 / 1.6); large.onclick = () => zoom(1.6); box.addEventListener('click', e => { if (e.target === box) close(); });
  box.addEventListener('keydown', e => { const k = e.key; if (k === '+' || k === '=') zoom(1.6); else if (k === '-') zoom(1 / 1.6); else if (z > 1.01 && e.target === pic && k.startsWith('Arrow')) { x += k === 'ArrowLeft' ? 60 : k === 'ArrowRight' ? -60 : 0; y += k === 'ArrowUp' ? 60 : k === 'ArrowDown' ? -60 : 0; put(); } else if (k === 'ArrowRight') show(n + 1); else if (k === 'ArrowLeft') show(n - 1); else return; e.preventDefault(); });
  // one finger moves the zoomed drawing, two fingers pinch it, a tap zooms in and out
  const on = new Map(); let moved = 0, gap = 0;
  pic.addEventListener('pointerdown', e => { on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size === 1) moved = 0; gap = 0; pic.setPointerCapture?.(e.pointerId); });
  pic.addEventListener('pointermove', e => { const a = on.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; on.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (on.size === 2) { const [p, q] = [...on.values()], g = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoom(g / gap, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); gap = g; } else if (z > 1.01) { x += dx; y += dy; put(); } });
  const up = e => { if (!on.delete(e.pointerId)) return; gap = 0; if (e.type === 'pointerup' && !on.size && moved < 9) zoom(z > 1.01 ? .01 : 2.4, e.clientX, e.clientY); }; pic.addEventListener('pointerup', up); pic.addEventListener('pointercancel', up);
  pic.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .002), e.clientX, e.clientY); }, { passive: false });
  const within = (q, u, v) => { let c = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; c += Math.sign((b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0])); } return Math.abs(c) === 4; };
  return {
    get open() { return box.open === true || box.hasAttribute('open'); }, show: open, dots, box,
    // called on every picture, with the corners of each panel on the screen
    update(list) { quads = list; dots.forEach((b, i) => { const p = list?.[i], c = p && p.q.reduce((a, [u, v]) => [a[0] + u / 4, a[1] + v / 4], [0, 0]), ok = !!p && c[0] > .12 && c[0] < .88; if (b.hidden === ok) b.hidden = !ok; if (ok) { const top = Math.min(p.q[0][1], p.q[1][1]), low = (p.q[2][1] + p.q[3][1]) / 2; b.style.transform = `translate(${(c[0] * innerWidth).toFixed(1)}px,${(Math.min(Math.max(low + .036, .2), innerWidth < 760 ? .645 : .83) * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; } }); },
    hit(cx, cy) { const u = cx / innerWidth, v = cy / innerHeight; let best = -1, far = 99; quads?.forEach((p, i) => { if (p && p.far < far && within(p.q, u, v)) { best = i; far = p.far; } }); if (best >= 0) open(best); return best; },
  };
}
