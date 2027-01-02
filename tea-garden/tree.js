// Trees that grow toward points in the air, the way real crowns fill the light.
import * as THREE from './vendor/three.module.min.js';
import { rng, clamp, lerp } from './shared.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function growTree(o) {
  const r = rng(o.seed), ax = [], ay = [], az = [];
  for (const [cx, cy, cz, rx, ry, rz, k, inner = .5] of o.crown) for (let i = 0; i < k * (o.q || 1); i++) { const a = r() * 6.2832, u = r() * 2 - 1, q = Math.cbrt(lerp(inner ** 3, 1, r())), c = Math.sqrt(1 - u * u); const y = u * ry * q; if (o.flat && y < -ry * o.flat) { i--; continue; } ax.push(cx + Math.cos(a) * c * rx * q); ay.push(cy + y); az.push(cz + Math.sin(a) * c * rz * q); }
  const X = [], Y = [], Z = [], par = [], step = o.step, far2 = (o.reach || 99) ** 2, kill2 = (o.kill || step * 1.9) ** 2; let d = v3(o.lean || 0, 1, o.leanZ || 0).normalize(), p = v3(0, -.8, 0);
  const add = (x, y, z, q) => { X.push(x); Y.push(y); Z.push(z); par.push(q); return X.length - 1; }; let last = add(p.x, p.y, p.z, -1), fork = -1;
  for (let h = 0; h < o.trunk; h += step) { d.x += (r() - .5) * o.bend; d.z += (r() - .5) * o.bend; d.normalize(); p.addScaledVector(d, step); last = add(p.x, p.y, p.z, last); }
  let first = Math.max(0, X.length - 3);
  if (o.limbs) { const base = last; fork = base; first = X.length; for (const [a, tilt, L] of o.limbs) { let j = base, q = tilt * .75, b = a, x = X[base], y = Y[base], z = Z[base]; for (let h = 0; h < L; h += step) { const u = h / L; q += (tilt * 1.25 - q) * .12 + (r() - .5) * .16; b += (r() - .5) * .22; x += Math.sin(q) * Math.cos(b) * step; z += Math.sin(q) * Math.sin(b) * step; y += Math.cos(q) * step; j = add(x, y, z, j); } } }
  const n = ax.length, near = new Int32Array(n), nd = new Float32Array(n).fill(1e9), alive = new Uint8Array(n).fill(1); let done = 0;
  for (let it = 0; it < 90; it++) {
    for (let j = it ? done : first; j < X.length; j++) for (let i = 0; i < n; i++) if (alive[i]) { const q = (ax[i] - X[j]) ** 2 + (ay[i] - Y[j]) ** 2 + (az[i] - Z[j]) ** 2; if (q < nd[i]) { nd[i] = q; near[i] = j; } }
    done = X.length; const sx = new Map(); let live = 0;
    for (let i = 0; i < n; i++) if (alive[i]) { if (nd[i] < kill2) { alive[i] = 0; continue; } live++; if (nd[i] > far2) continue; const q = 1 / Math.sqrt(nd[i]), j = near[i], s = sx.get(j) || [0, 0, 0]; s[0] += (ax[i] - X[j]) * q; s[1] += (ay[i] - Y[j]) * q; s[2] += (az[i] - Z[j]) * q; sx.set(j, s); }
    if (!sx.size || live < n * .02) break;
    for (const [j, s] of sx) { const q = par[j], k = o.stiff ?? .55; let dx = s[0], dy = s[1], dz = s[2], l = 1 / (Math.hypot(dx, dy, dz) + 1e-6); dx *= l; dy *= l; dz *= l; if (q >= 0) { dx += (X[j] - X[q]) / step * k; dy += (Y[j] - Y[q]) / step * k; dz += (Z[j] - Z[q]) / step * k; } dx += (r() - .5) * o.wob; dy += (r() - .5) * o.wob + (o.lift || 0); dz += (r() - .5) * o.wob; l = step / (Math.hypot(dx, dy, dz) + 1e-6); add(X[j] + dx * l, Y[j] + dy * l, Z[j] + dz * l, j); }
  }
  // branch thickness adds up from the tips to the trunk
  const N = X.length, kids = Array.from({ length: N }, () => []), rad = new Float32Array(N), e = 2.35; for (let j = N - 1; j > 0; j--) { if (!kids[j].length) rad[j] = o.tip ** e; rad[par[j]] += rad[j]; kids[par[j]].push(j); } for (let j = 0; j < N; j++) rad[j] = rad[j] ** (1 / e); const k0 = o.rad / rad[Math.min(3, N - 1)]; for (let j = 0; j < N; j++) rad[j] *= lerp(1, k0, clamp(rad[j] / rad[0] * 3)); if (o.flare) for (let j = 0; j < 5; j++) rad[j] *= 1 + o.flare * (1 - j / 5) ** 2;
  const wood = { v: [], n: [], i: [] }, up = v3(0, 1, 0);
  const ring = (c, dir, R, k) => { const q = new THREE.Quaternion().setFromUnitVectors(up, dir), s = wood.v.length / 3; for (let i = 0; i < k; i++) { const a = i / k * 6.2832, w = v3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q), g = R > .2 ? R * (1 + .1 * Math.sin(a * 3 + c.y * .4) + .05 * Math.sin(a * 5 - c.y)) : R; wood.v.push(c.x + w.x * g, c.y + w.y * g, c.z + w.z * g); wood.n.push(w.x, w.y, w.z); } return s; };
  const at = j => v3(X[j], Y[j], Z[j]), stack = [[0, -1]];
  while (stack.length) { let [j, from] = stack.pop(); const R0 = from >= 0 ? Math.min(rad[j] * 1.1, rad[from]) : rad[j]; if (R0 < (o.minR || 0) || (from === fork && from > 0 && R0 < .09)) continue; const k = R0 > .3 ? 10 : R0 > .1 ? 6 : R0 > .04 ? 4 : 3; let prev = null, c = j, pc = from; if (from >= 0) prev = ring(at(from), at(j).sub(at(from)).normalize(), R0, k);
    while (c >= 0 && rad[c] >= (o.minR || 0)) { const nx = kids[c].reduce((a, b) => a < 0 || rad[b] > rad[a] ? b : a, -1), dir = (nx >= 0 ? at(nx) : at(c)).sub(pc >= 0 ? at(pc) : at(c).setY(Y[c] - 1)).normalize(), s = ring(at(c), dir, nx >= 0 ? rad[c] : rad[c] * .4, k); if (prev !== null) for (let i = 0; i < k; i++) { const q = (i + 1) % k; wood.i.push(prev + i, s + i, prev + q, prev + q, s + i, s + q); } for (const q of kids[c]) if (q !== nx) stack.push([q, c]); prev = s; pc = c; c = nx; } }
  // leaf cards on the thin ends
  const ends = []; for (let j = 0; j < N; j++) if (rad[j] < (o.leafR || o.tip * 2.2) && Y[j] > (o.minLeaf || o.trunk * .5)) ends.push(j); return { wood, leaf: cards(ends.map(at), o, r), ends };
}
export function cards(ends, o, r = rng(o.seed)) {
  const leaf = { v: [], n: [], u: [], i: [], a: [] }; if (!ends.length) return leaf; const box = new THREE.Box3().setFromPoints(ends), c = box.getCenter(v3(0, 0, 0)), sz = box.getSize(v3(0, 0, 0)).multiplyScalar(.5).addScalar(o.puff * .5); c.y -= sz.y * .2; const zz = v3(0, 0, 1);
  for (let k = 0; k < o.cards; k++) {
    const e = ends[(k * 7919) % ends.length], off = v3(r() - .5, (r() - .5) * .6, r() - .5).multiplyScalar(o.puff), p = e.clone().add(off), out = e.clone().sub(c).divide(sz), rr = clamp(out.length(), 0, 1.1), nn = out.normalize().multiplyScalar(.75).addScaledVector(off, .9 / o.puff).add(v3(0, .3, 0)).normalize();
    const face = v3(r() - .5, (r() - .5) * (o.vert ? .4 : 1.1) + (o.vert ? 0 : .35), r() - .5).normalize().addScaledVector(nn, o.out || .3).normalize(), q = new THREE.Quaternion().setFromUnitVectors(zz, face), s = o.card * (.7 + r() * .6), b = leaf.v.length / 3, ro = o.vert ? (r() - .5) * .9 : r() * 6.28, sh = r(), dp = clamp(rr * .75 + .25 * (off.y / o.puff + .5) + (r() - .5) * .1);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const w = v3((u - .5) * (o.asp || 1), v - .5, 0).applyAxisAngle(zz, ro).multiplyScalar(s).applyQuaternion(q).add(p); leaf.v.push(w.x, w.y, w.z); leaf.n.push(nn.x, nn.y, nn.z); leaf.u.push(u, v); leaf.a.push(dp, sh); }
    leaf.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return leaf;
}
// real bent blades for grass and for the red shrubs
export function blades(o) {
  const r = rng(o.seed), g = { v: [], n: [], u: [], i: [], a: [] }, S = o.seg || 4;
  for (let k = 0; k < o.count; k++) {
    const a = r() * 6.2832, R = Math.sqrt(r()) * o.spread, y0 = o.stem ? r() * o.stem : 0, bx = Math.cos(a) * R * (o.stem ? .25 : 1), bz = Math.sin(a) * R * (o.stem ? .25 : 1), b = a + (r() - .5) * (o.stem ? .8 : 2.4), h = o.h * (.55 + r() * .6), arc = o.arc * (.5 + r() * .9), w = o.w * (.7 + r() * .6), dx = Math.cos(b), dz = Math.sin(b), sh = r(), s0 = g.v.length / 3, el = o.up ? lerp(o.up, 1.4, r()) : 1.45;
    let x = bx, y = y0, z = bz, t = el; for (let i = 0; i <= S; i++) { const u = i / S, ww = w * (o.stem ? Math.sin(Math.PI * Math.min(1, .12 + u * .88)) ** .7 : 1 - u * u * .96) * .5, nx = -Math.sin(t) * dx, nz = -Math.sin(t) * dz, ny = Math.cos(t); for (const q of [-1, 1]) { g.v.push(x - dz * ww * q, y, z + dx * ww * q); const f = q * .45; g.n.push(nx - dz * f, ny + .15, nz + dx * f); g.u.push(q * .5 + .5, u); g.a.push(o.stem ? .35 + .65 * (y / (o.h + o.stem)) : u, sh); } x += Math.cos(t) * dx * h / S; z += Math.cos(t) * dz * h / S; y += Math.sin(t) * h / S; t -= arc / S * (1 + u); }
    for (let i = 0; i < S; i++) { const p = s0 + i * 2; g.i.push(p, p + 1, p + 3, p, p + 3, p + 2); }
  }
  return g;
}

// a tall cypress: one straight trunk, many short branches that sweep up, flat sprays of scale leaves along each one, and a thin pointed top
export function cypress({ h, w, seed, q = 1, lite }) {
  const r = rng(seed), wood = { v: [], n: [], i: [] }, leaf = { v: [], n: [], u: [], i: [], a: [] }, Y = v3(0, 1, 0), P2 = 6.2832, lean = t => [Math.sin(t * 2.3 + seed) * .16 * t, Math.cos(t * 1.9 + seed) * .13 * t];
  const tube = (pts, rad, k) => { let prev = -1; pts.forEach((p, i) => { const d = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(Y, d), s = wood.v.length / 3; for (let j = 0; j < k; j++) { const a = j / k * P2, n = v3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(Q); wood.v.push(p.x + n.x * rad(i), p.y + n.y * rad(i), p.z + n.z * rad(i)); wood.n.push(n.x, n.y, n.z); } if (prev >= 0) for (let j = 0; j < k; j++) { const e = (j + 1) % k; wood.i.push(prev + j, s + j, prev + e, prev + e, s + j, s + e); } prev = s; }); };
  const trunk = Array.from({ length: 15 }, (_, i) => { const t = i / 14, [x, z] = lean(t); return v3(x, i ? t * h * .985 : -.8, z); }); tube(trunk, i => (.24 * Math.pow(1 - i / 14, .85) + .012) * (i < 2 ? 1.25 : 1), 8);
  // how wide the tree is at each height: full low down, then a long point, with a few soft waves so no side is straight
  const wide = (t, a) => w * (.30 + .70 * smooth01(t / .16)) * Math.pow(1 - t, .72) * (1 + .15 * Math.sin(a * 2 + t * 11 + seed) + .11 * Math.sin(a * 3 - t * 23 + seed * 2)) + .03;
  const spray = (p, dir, s, out, dp, sh, flat) => { // one flat spray: its foot is at p and it points along dir
    const e = Math.abs(dir.y) > .95 ? v3(1, 0, 0) : Y, side = v3(0, 0, 0).crossVectors(dir, e).normalize().applyAxisAngle(dir, flat), b = leaf.v.length / 3, nn = out.clone().addScaledVector(side, (r() - .5) * .5).add(v3((r() - .5) * .5, .28 + (r() - .5) * .4, (r() - .5) * .5)).normalize(), W = s * .46;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { leaf.v.push(p.x + side.x * (u - .5) * W + dir.x * (v - .04) * s, p.y + side.y * (u - .5) * W + dir.y * (v - .04) * s, p.z + side.z * (u - .5) * W + dir.z * (v - .04) * s); leaf.n.push(nn.x, nn.y, nn.z); leaf.u.push(u, v); leaf.a.push(clamp(dp + (v - .5) * .22), sh); } leaf.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const N = Math.round(h * (lite ? 17 : 25));
  for (let i = 0; i < N; i++) { const t = .012 + .955 * Math.pow((i + .5) / N, 1.12), a = i * 2.39996 + (r() - .5) * .7, [tx, tz] = lean(t), L = wide(t, a) * (.74 + .42 * r()), out = v3(Math.cos(a), 0, Math.sin(a)), sh = r(), up0 = lerp(.35, 1.25, t) + (r() - .5) * .3, pts = [], seg = 5, p = v3(tx, t * h, tz);
    for (let k = 0; k <= seg; k++) { pts.push(p.clone()); const u = k / seg, el = up0 + u * .55, hx = Math.cos(el) * L * 1.25 / seg; p.add(v3(out.x * hx, Math.sin(el) * L * 1.25 / seg, out.z * hx)); } if (L > .5) tube(pts, k => .006 + .018 * L / w * (1 - k / seg), 3);
    const m = Math.max(3, Math.round((lite ? 15 : 27) * q * (.35 + .75 * L / w)));
    for (let k = 0; k < m; k++) { const u = .16 + .84 * Math.pow((k + .6) / m, .8), f = Math.min(seg - .001, u * seg), c = pts[f | 0].clone().lerp(pts[(f | 0) + 1], f % 1), d = pts[(f | 0) + 1].clone().sub(pts[f | 0]).normalize(), s = lerp(.60, .30, Math.pow(t, 1.2)) * (.7 + .6 * r()), tw = k % 2 ? 1 : -1, sd = v3(-out.z, 0, out.x).multiplyScalar(tw * (.55 + .5 * r()) * (1.08 - u * .7)); d.add(sd).add(v3(0, .28 + .35 * r(), 0)).normalize(); spray(c, d, s, out, clamp(.12 + .9 * u * (.82 + .3 * r())), clamp(sh * .7 + r() * .3), r() * 3.14); } }
  // dark leaves close to the trunk, so that the sky does not show through
  const M = Math.round(h * (lite ? 34 : 56) * q); for (let i = 0; i < M; i++) { const t = .01 + .86 * Math.pow(r(), 1.15), a = r() * P2, [tx, tz] = lean(t), R = wide(t, a) * (.12 + .42 * r()), out = v3(Math.cos(a), 0, Math.sin(a)); spray(v3(tx + out.x * R, t * h - .2, tz + out.z * R), v3(out.x * .25 + (r() - .5) * .5, 1, out.z * .25 + (r() - .5) * .5).normalize(), lerp(.95, .45, t), out, .05 + .2 * r(), r() * .4, r() * 3.14); }
  // the point: small upright sprays round the leader
  const K = lite ? 34 : 60; for (let i = 0; i < K; i++) { const u = i / K, t = lerp(.90, .998, u), a = i * 2.4, [tx, tz] = lean(t), out = v3(Math.cos(a), 0, Math.sin(a)), s = lerp(.44, .15, u); spray(v3(tx + out.x * .02, t * h, tz + out.z * .02), v3(out.x * lerp(.42, .10, u), 1, out.z * lerp(.42, .10, u)).normalize(), s, out, .75 + .2 * r(), .35 + .4 * r(), r() * 3.14); }
  return { wood, leaf };
}
const smooth01 = x => { x = clamp(x); return x * x * (3 - 2 * x); };
