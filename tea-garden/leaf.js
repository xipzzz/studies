// Leaf pictures drawn by code. R = shade, G and B = which way the leaf leans, A = cut-out.
import * as THREE from './vendor/three.module.min.js';
import { rng, clamp } from './shared.js';

export function paint(n, leaves, { wrap = false, bg = .12, keep = .45 } = {}) {
  let o = new Uint8Array(n * n * 4); let sum = 0, cnt = 0;
  for (let i = 0; i < n * n; i++) { o[i * 4] = bg * 255; o[i * 4 + 1] = o[i * 4 + 2] = 128; }
  for (const f of leaves) {
    const c = Math.cos(f.a), s = Math.sin(f.a), R = Math.max(f.l, f.w) * .5 * n + 2, X = f.x * n, Y = f.y * n, bend = f.bend || 0;
    for (let y = Math.floor(Y - R); y <= Y + R; y++) for (let x = Math.floor(X - R); x <= X + R; x++) {
      if (!wrap && (x < 1 || y < 1 || x > n - 2 || y > n - 2)) continue;
      const u = ((x - X) * c + (y - Y) * s) / (f.l * n) + .5; if (u < 0 || u > 1) continue; const v = (-(x - X) * s + (y - Y) * c) / (f.w * n) - bend * (u - .5) * (u - .5) * 2;
      const w = (f.stem ? .5 : Math.pow(Math.sin(Math.PI * Math.pow(u, .75)), .8) * .5); if (Math.abs(v) > w) continue;
      const rib = f.stem ? 1 : Math.abs(v) < .05 ? 1.18 : 1, vein = f.stem ? 1 : 1 + .07 * Math.sin((u * 9 - Math.abs(v) * 5) * 6.28), e = v / (w + .001);
      const tx = f.tx - s * -e * .42 + c * (u - .5) * .5, ty = f.ty - c * e * .42 + s * (u - .5) * .5, p = (((y + n) % n) * n + (x + n) % n) * 4;
      o[p] = clamp(f.s * rib * vein * (.84 + .28 * u), 0, 1) * 255; o[p + 1] = clamp(tx * .5 + .5) * 255; o[p + 2] = clamp(ty * .5 + .5) * 255; o[p + 3] = 255;
    }
  }
  for (let i = 0; i < n * n; i++) if (o[i * 4 + 3]) { sum += o[i * 4]; cnt++; } const avg = cnt ? sum / cnt : 90; if (!wrap) for (let i = 0; i < n * n; i++) if (!o[i * 4 + 3]) o[i * 4] = avg * .8;
  // smaller copies for the distance, each one keeps the same share of leaf
  const t = new THREE.DataTexture(o, n, n, THREE.RGBAFormat), mips = [{ data: o, width: n, height: n }]; const share = cnt / (n * n); let m = n, src = o;
  while (m > 1) { const h = m >> 1, d = new Uint8Array(h * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let k = 0; k < 4; k++) d[(y * h + x) * 4 + k] = (src[(y * 2 * m + x * 2) * 4 + k] + src[(y * 2 * m + x * 2 + 1) * 4 + k] + src[((y * 2 + 1) * m + x * 2) * 4 + k] + src[((y * 2 + 1) * m + x * 2 + 1) * 4 + k] + 2) >> 2;
    src = d; m = h; const q = d.slice(); if (!wrap && h > 2) { const al = []; for (let i = 3; i < q.length; i += 4) al.push(q[i]); al.sort((a, b) => b - a); const at = al[Math.min(al.length - 1, Math.floor(al.length * share))] || 1, g = keep * 255 / Math.max(at, 8); for (let i = 3; i < q.length; i += 4) q[i] = Math.min(255, q[i] * g); } mips.push({ data: q, width: h, height: h }); }
  t.mipmaps = mips; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const lean = (r, k) => ({ tx: (r() - .5) * k, ty: (r() - .5) * k });
// a small branch with leaves on both sides
export function twigs(n, { stems = 5, per = 12, len = .13, wid = .045, seed = 1, droop = 0, spread = .46 }) {
  const r = rng(seed), L = [];
  for (let k = 0; k < stems; k++) {
    const a0 = k / stems * 6.283 + r() * .8, c0 = .05; let x = .5 + Math.cos(a0) * c0, y = .5 + Math.sin(a0) * c0, a = a0; const seg = 7, sl = (spread - len * .5) / seg * (.4 + r() * .75);
    for (let i = 0; i < seg; i++) { const nx = x + Math.cos(a) * sl, ny = y + Math.sin(a) * sl; L.push({ x: (x + nx) / 2, y: (y + ny) / 2, a, l: sl * 1.25, w: .008, s: .3, stem: 1, tx: 0, ty: 0, z: 0 }); x = nx; y = ny; a += (r() - .5) * .7;
      for (let j = 0; j < per / seg; j++) { const sd = (i + j) & 1 ? 1 : -1, b = a + sd * (.55 + r() * .7), l = len * (.7 + r() * .5); L.push({ x: x + Math.cos(b) * l * .5, y: y + Math.sin(b) * l * .5 - droop * l, a: b, l, w: wid * (.8 + r() * .4), s: .3 + r() * .68, bend: (r() - .5) * .8, ...lean(r, 1.5), z: 1 + r() }); } }
  }
  L.sort((p, q) => p.z - q.z); return paint(n, L);
}
// tea seen from above: old dark leaves below, bright young tips on top. Repeats without a seam.
export function teaTop(n, seed = 7) {
  const r = rng(seed), L = [], N = 620;
  for (let i = 0; i < N; i++) { const q = i / N; L.push({ x: r(), y: r(), a: r() * 6.283, l: .085 * (.75 + r() * .5), w: .034 * (.8 + r() * .4), s: .14 + .5 * q + (r() - .5) * .16, bend: (r() - .5) * .7, ...lean(r, 1.7 - q * .5) }); }
  for (let i = 0; i < 74; i++) { const x = r(), y = r(), a = r() * 6.28, k = 3 + (r() * 3 | 0); for (let j = 0; j < k; j++) { const b = a + j / k * 6.28 + r() * .5, l = .05 * (.7 + r() * .6); L.push({ x: x + Math.cos(b) * l * .45, y: y + Math.sin(b) * l * .45, a: b, l, w: .017, s: .78 + r() * .22, ...lean(r, .9) }); } }
  return paint(n, L, { wrap: true, bg: .08 });
}
// tea seen from the side: upright sprays
export function teaSpray(n, seed = 9) {
  const r = rng(seed), L = [];
  for (let k = 0; k < 15; k++) { const q = k / 15, x0 = .5 + (r() - .5) * .62, y0 = .1 + r() * .3, top = .34 + r() * .24, a = 1.57 + (r() - .5) * .8, m = 7; L.push({ x: x0 + Math.cos(a) * top * .5, y: y0 + Math.sin(a) * top * .5, a, l: top, w: .01, s: .3, stem: 1, tx: 0, ty: 0 });
    for (let i = 0; i < m; i++) { const u = (i + .6) / m, sd = i & 1 ? 1 : -1, b = a + sd * (1.1 - u * .75), l = .17 * (1.05 - u * .45) * (.8 + r() * .4), X = x0 + Math.cos(a) * top * u, Y = y0 + Math.sin(a) * top * u; L.push({ x: X + Math.cos(b) * l * .5, y: Y + Math.sin(b) * l * .5, a: b, l, w: l * .43, s: (.3 + .35 * q + .35 * u) * (.85 + r() * .3), bend: (r() - .5) * .8, tx: (r() - .5) * 1.2, ty: (r() - .2) * .9 }); } }
  return paint(n, L);
}
// one real leaf shape: eight small faces, folded at the middle rib and bent at the tip. No cut-out picture, so its edge stays sharp.
export function leafInto(g, p, dir, nor, L, W, bend, soft, dp, sh, lo) {
  const sx = dir.y * nor.z - dir.z * nor.y, sy = dir.z * nor.x - dir.x * nor.z, sz = dir.x * nor.y - dir.y * nor.x, b = g.v.length / 3;
  const put = (t, q, w, lift) => { const o = -bend * t * t + lift; g.v.push(p.x + dir.x * L * t + nor.x * o * L + sx * w * q, p.y + dir.y * L * t + nor.y * o * L + sy * w * q, p.z + dir.z * L * t + nor.z * o * L + sz * w * q); const f = -q * .55, k = bend * t * 1.6; let nx = nor.x + sx * f + dir.x * k, ny = nor.y + sy * f + dir.y * k, nz = nor.z + sz * f + dir.z * k; if (soft) { nx = nx * (1 - soft.k) + soft.x * soft.k; ny = ny * (1 - soft.k) + soft.y * soft.k; nz = nz * (1 - soft.k) + soft.z * soft.k; } const l = Math.hypot(nx, ny, nz) || 1; g.n.push(nx / l, ny / l, nz / l); g.u.push(.5 + q * (w / W) * .96, t); g.a.push(dp, sh); };
  if (lo) { put(0, 0, 0, 0); put(.45, -1, W * .5, .03); put(.45, 1, W * .5, .03); put(1, 0, 0, 0); g.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); return; }
  put(0, 0, 0, 0); for (const [t, w] of [[.3, W * .46], [.66, W * .42]]) { put(t, -1, w, .05); put(t, 0, 0, 0); put(t, 1, w, .05); } put(1, 0, 0, 0);
  for (const f of [0, 2, 1, 0, 3, 2, 1, 2, 5, 1, 5, 4, 2, 3, 6, 2, 6, 5, 4, 5, 7, 5, 6, 7]) g.i.push(b + f);
}
// the skin of one leaf: middle rib, side veins, small colour changes
export function leafSkin(n = 128) {
  const o = new Uint8Array(n * n * 4), r = rng(3), sp = Array.from({ length: 26 }, () => [r(), r(), .02 + r() * .07, r() - .5]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * 2 - 1, v = y / n, q = Math.abs(u), rib = Math.exp(-q * q * 900), k = (v * 8 - q * 1.6) % 1, side = Math.exp(-(((k + 1) % 1 - .5) ** 2) * 160) * (1 - q * .7); let s = .66 + .2 * v - .1 * q; for (const [a, b, R, d] of sp) { const e = Math.hypot(u * .5 + .5 - a, v - b); if (e < R) s += d * .16 * (1 - e / R); } s += rib * .26 + side * .1; const p = (y * n + x) * 4; o[p] = clamp(s) * 255; o[p + 1] = clamp(.5 + .5 * (-(u) * .25 + Math.sign(u) * Math.cos(k * 6.28) * .1)) * 255; o[p + 2] = clamp(.5 + .5 * Math.sin(k * 6.28) * .28) * 255; o[p + 3] = 255; }
  const t = new THREE.DataTexture(o, n, n, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
