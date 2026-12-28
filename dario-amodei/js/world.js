// One long dark world. The thread runs through it from left to right, and the camera follows the thread.
import * as THREE from '../lib/three.module.min.js';
import { makeRenderer, studioEnv, Post, clamp, lerp, ss } from './kit.js';
import { Threads } from './thread.js';
import { LeatherStation } from './leather.js';
import { STATIONS } from './stations.js';

export const X = [0, 0, 60, 120, 190, 260, 345, 420, 500, 610, 690, 760, 830]; // where each chapter sits along the thread

const _v = new THREE.Vector3();
const SIDE = [0, -.2, 0, -.13, -.12, -.14, -.14, -.15, -.13, -.13, .17, 0, -.24];

export class World {
  constructor(A, { w, h, dpr = 1, quality = 'high', portrait = false }) {
    this.A = A; this.q = quality; this.hi = quality === 'high';
    const r = this.r = makeRenderer(A.canvas, A.context, quality); r.setPixelRatio(1); r.info.autoReset = false;
    const s = this.scene = new THREE.Scene(); s.environment = studioEnv(r); s.fog = new THREE.FogExp2(0x000000, .012);
    this.cam = new THREE.PerspectiveCamera(35, w / h, .12, 240);
    this.key = new THREE.SpotLight(0xffe2c4, 3, 0, .5, .7, 0); this.key.castShadow = true; const ms = this.hi ? 2048 : 1024; this.key.shadow.mapSize.set(ms, ms); this.key.shadow.bias = -.0004; this.key.shadow.normalBias = .012; this.key.shadow.radius = 3;
    this.rimA = new THREE.DirectionalLight(0x9fb4ff, .6); this.rimB = new THREE.DirectionalLight(0xff5a40, .3);
    for (const l of [this.key, this.rimA, this.rimB]) { s.add(l); s.add(l.target); }
    this.pointer = new THREE.Vector2(); this.pt = new THREE.Vector2(); this.ray = new THREE.Raycaster();
    this.st = []; this.leather = new LeatherStation(A); s.add(this.leather.group); this.st[0] = this.st[1] = this.leather;
    STATIONS.forEach((C, i) => { if (!C) return; const o = new C(A, this); o.group.position.x = X[i]; o.i = i; s.add(o.group); this.st[i] = o; });
    this.links(); this.streaks(); this.post = new Post(r, { dof: this.hi, samples: this.hi ? 4 : 2 }); this.keys(); this.resize(w, h, dpr);
  }
  links() { // the plain runs of thread between chapters
    const L = []; let a = this.leather.exit; for (let i = 2; i < X.length; i++) { const S = this.st[i]; if (!S) continue; const inn = X[i] + S.inn, o = X[i] + S.out; if (inn > a + .1) L.push([a, inn]); a = o; }
    this.link = new Threads(Math.max(1, L.length), 200, { radius: .04, radial: 10, fuzz: this.hi ? 900 : 0, shadow: false }); this.linkAt = L;
    L.forEach(([p, q], i) => this.link.set(i, this.linkFn(i), .04));
    this.scene.add(this.link.group);
  }
  linkFn(i) { const [p, q] = this.linkAt[i]; return (t, o) => { const e = Math.sin(t * Math.PI); return o.set(lerp(p, q, t), Math.sin(t * 9 + i) * .2 * e, Math.cos(t * 7 + i * 2) * .2 * e); }; }
  streaks() { // motes that rush past while the camera flies along the thread
    const n = 420, P = new Float32Array(n * 6), E = new Float32Array(n * 2); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const a = R() * 6.283, d = 1.1 + R() * R() * 5, x = R() * 30, y = Math.cos(a) * d, z = Math.sin(a) * d; P.set([x, y, z, x, y, z], i * 6); E[i * 2 + 1] = .4 + R(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 1));
    this.su = { X: { value: 0 }, V: { value: 0 }, A: { value: 0 } }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.su, vertexShader: 'attribute float e;uniform float X,V;varying float a;void main(){vec3 p=position;p.x=mod(p.x-X,30.)-8.+X;p.x+=e*V;vec4 q=viewMatrix*vec4(p,1.);a=smoothstep(.2,1.,-q.z)*(1.-smoothstep(4.,11.,-q.z))*(e>0.?.0:1.);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float A;varying float a;void main(){gl_FragColor=vec4(vec3(.62,.44,.36)*clamp(a,0.,1.)*A,1.);}' });
    this.stk = new THREE.LineSegments(g, m); this.stk.frustumCulled = false; this.scene.add(this.stk);
  }
  keys() {
    const K = this.K = []; const add = (i, list) => list.forEach(k => { const x = X[i], c = { fov: 35, blur: 5, roll: 0, sx: 0, sy: 0, pk: 1.45, key: [-4, 5, 5], ki: 3, kc: 0xffe2c4, ka: .5, rim: .6, rc: 0x9fb4ff, red: .3, env: 1, bloom: .5, expo: 1, ...k }; c.u = i + k.u; c.sx = SIDE[i] * (k.u < .18 || k.u > .79 && i !== 12 ? .35 : 1); c.p = [k.p[0] + x, k.p[1], k.p[2]]; c.t = [k.t[0] + x, k.t[1], k.t[2]]; c.kc = new THREE.Color(c.kc); c.rc = new THREE.Color(c.rc); if (k.pp) c.pp = [k.pp[0] + x, k.pp[1], k.pp[2]]; if (k.pt) c.pt = [k.pt[0] + x, k.pt[1], k.pt[2]]; K.push(c); });
    add(0, LeatherStation.keys0); add(1, LeatherStation.keys1.map(k => ({ ...k, u: k.u * .89 }))); STATIONS.forEach((C, i) => { if (!C) return; const us = C.keys.map(k => k.u), lo = us[0], hi = us[us.length - 1], end = i === 12 ? 1 : .8; add(i, C.keys.map(k => ({ ...k, u: .17 + (k.u - lo) / (hi - lo) * (end - .17) }))); }); // leaves room to turn between chapters // one close pass along the thread between every two chapters
    const v = new THREE.Vector3(), w = new THREE.Vector3(), base = K[K.length - 1]; this.linkAt.forEach((l, i) => { const f = this.linkFn(i), S = this.st.findIndex((s, j) => j > 1 && X[j] + s.inn === l[1]); [[-.03, .24, 1], [.03, .72, 1]].forEach(([du, t, sg]) => { f(t, v); f(Math.min(1, t + 3.4 / (l[1] - l[0])), w); K.push({ ...base, pass: true, u: S + du, p: [v.x, v.y + .16, v.z + .5 * sg], t: [w.x, w.y, w.z], pp: null, pt: null, fov: 46, blur: 8, foc: 1.4, roll: 0, sx: 0, pk: 1, key: [-4, 5, 4], ki: 3.4, ka: .9, rim: .5, red: .3, env: .5, bloom: .5, expo: 1 }); }); });
    K.sort((a, b) => a.u - b.u);
  }
  resize(w, h, dpr = this.dpr) { this.dpr = dpr; const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); this.vw = w; this.vh = h; this.portrait = h > w * 1.05; this.cam.aspect = w / h; this.r.setSize(W, H, false); this.post.size(W, H); this.PW = W; this.PH = H; }
  sample(u) { // smooth path through the keys (non uniform Catmull Rom, eased so it cannot overshoot much)
    const K = this.K; let i = 0; while (i < K.length - 2 && K[i + 1].u <= u) i++; const a = K[i], b = K[i + 1] || a, d = Math.max(1e-6, b.u - a.u), t = clamp((u - a.u) / d), z = K[i - 1] || a, y = K[i + 2] || b;
    const P = this.portrait, g = (k, f) => P && k['p' + f] ? k['p' + f] : k[f];
    const H = (f, j) => { const v0 = g(z, f)[j], v1 = g(a, f)[j], v2 = g(b, f)[j], v3 = g(y, f)[j]; let m1 = (v2 - v0) / Math.max(1e-6, b.u - z.u) * d, m2 = (v3 - v1) / Math.max(1e-6, y.u - a.u) * d; const D = v2 - v1;
      if ((v1 - v0) * D <= 0) m1 = 0; if ((v3 - v2) * D <= 0) m2 = 0; const lim = 3 * Math.abs(D); m1 = clamp(m1, -lim, lim); m2 = clamp(m2, -lim, lim);
      const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * v1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * v2 + (t3 - t2) * m2; };
    const e = t * t * (3 - 2 * t), F = f => lerp(a[f], b[f], e), o = this.S ||= { p: new THREE.Vector3(), t: new THREE.Vector3(), key: new THREE.Vector3(), kc: new THREE.Color(), rc: new THREE.Color() };
    o.p.set(H('p', 0), H('p', 1), H('p', 2)); o.t.set(H('t', 0), H('t', 1), H('t', 2)); o.key.set(...[0, 1, 2].map(j => lerp(a.key[j], b.key[j], e)));
    if (a.pass || b.pass) { // swing the view evenly on the way in and out of a chapter
      const A = o.a ||= new THREE.Vector3(), B = o.b ||= new THREE.Vector3(), Q = o.q ||= new THREE.Quaternion(), I = o.i ||= new THREE.Quaternion(); const ga = f => new THREE.Vector3(...g(a, f)), gb = f => new THREE.Vector3(...g(b, f)); A.copy(ga('t')).sub(ga('p')); B.copy(gb('t')).sub(gb('p')); const la = A.length(), lb = B.length(); A.divideScalar(la); B.divideScalar(lb);
      Q.setFromUnitVectors(A, B); I.identity().slerp(Q, e); o.t.copy(A.applyQuaternion(I)).multiplyScalar(lerp(la, lb, e)).add(o.p); }
    o.kc.copy(a.kc).lerp(b.kc, e); o.rc.copy(a.rc).lerp(b.rc, e); for (const f of ['fov', 'blur', 'roll', 'sx', 'sy', 'pk', 'ki', 'ka', 'rim', 'red', 'env', 'bloom', 'expo']) o[f] = F(f); o.foc = lerp(a.foc || 0, b.foc || 0, e); return o;
  }
  project(p, i, out) { _v.copy(p); _v.x += X[i]; _v.project(this.cam); out.x = (_v.x * .5 + .5) * this.vw; out.y = (-_v.y * .5 + .5) * this.vh; out.z = _v.z; return out; }
  frame(f) {
    const { u, time, dt } = f, o = this.sample(u), c = this.cam, P = this.portrait; this.f = f;
    this.pointer.set(f.px, f.py); this.pt.lerp(this.pointer, f.snap ? 1 : 1 - Math.exp(-dt * 6));
    let k = 1; if (P) k = lerp(1, o.pk, clamp((1.6 - c.aspect) / 1.1)); else if (c.aspect < 1.6) k = 1 + (1.6 - c.aspect) * .55;
    c.position.copy(o.p).sub(o.t).multiplyScalar(k); const dist = c.position.length(); c.position.add(o.t);
    c.position.x += this.pt.x * dist * .035; c.position.y += this.pt.y * dist * .03; c.fov = o.fov; const roll = P ? o.roll : 0; c.up.set(Math.sin(roll), Math.cos(roll), 0); c.lookAt(o.t);
    const sx = P ? 0 : o.sx * clamp((c.aspect - .9) / .6), sy = P ? this.clear(o, f) : 0; c.setViewOffset(this.PW, this.PH, sx * this.PW, sy * this.PH, this.PW, this.PH); c.updateMatrixWorld();
    this.key.position.copy(o.t).add(o.key); this.key.target.position.copy(o.t); this.key.intensity = o.ki; this.key.color.copy(o.kc); this.key.angle = o.ka; this.key.shadow.camera.near = 1; this.key.shadow.camera.far = o.key.length() + 16;
    this.rimA.color.copy(o.rc); this.rimA.intensity = o.rim; this.rimA.position.copy(o.t).add(new THREE.Vector3(5, 3, -4)); this.rimA.target.position.copy(o.t); this.rimB.intensity = o.red; this.rimB.position.copy(o.t).add(new THREE.Vector3(-5, -3, -2)); this.rimB.target.position.copy(o.t);
    this.scene.environmentIntensity = o.env;
    const cx = c.position.x, vel = f.snap ? 0 : (cx - (this.lx ?? cx)) / Math.max(dt, .001); this.lx = cx; const near = u - Math.round(u), tr = f.trav ?? Math.exp(-near * near / .006) * (u > 1.5 ? 1 : 0); this.su.X.value = cx; this.su.V.value += (clamp(vel * .035, -3, 3) + .14 - this.su.V.value) * .25; this.su.A.value = tr; this.stk.visible = tr > .02;
     this.ray.setFromCamera(this.pt, c);
    for (let i = 0; i < this.st.length; i++) { const S = this.st[i]; if (!S || (i === 1)) continue; const lo = i === 0 ? -1 : i, hi = i === 0 ? 2 : i + 1; const near = u > lo - .3 && u < hi + .3; S.group.visible = near; if (near && S.update) S.update(u - i, time, dt, this); }
    if (f.sew !== undefined) this.leather.sew(f.sew, f.fly);
    this.linkAt.forEach(([p, q], i) => this.link.setSpan(i, 0, cx > p - 60 && cx < q + 60 ? 1 : 0));
    this.r.info.reset(); this.post.mOut.uniforms.bloom.value = o.bloom; this.post.mOut.uniforms.expo.value = o.expo * (P ? 1.3 : 1);
    this.post.render(this.scene, c, { focus: o.foc || dist * (P ? this.m : 1), blur: f.noblur ? 0 : o.blur, time }); this.tris = this.r.info.render.triangles;
  }
  clear(o, f) { // on phones the name stands upright: step back and lift it until the whole word sits above the title
    const c = this.cam, w = f.free ? 1 - ss(.05, .45, f.u) : 0; this.m = 1; if (w <= 0) return .13;
    const px = c.position.clone(), px1 = 1 / this.vh, end = (x, y) => .5 - _v.set(x, y, .15).project(c).y * .5, room = Math.max(.2, f.free - 44 * px1), back = m => { c.position.copy(px).sub(o.t).multiplyScalar(m).add(o.t); c.updateMatrixWorld(); };
    let m = 1, top, low; c.clearViewOffset();
    for (let i = 0; i < 5; i++) { back(m); top = Math.min(end(7, -1.5), end(7, 1.5)); low = Math.max(end(-7.02, -1.5), end(-7.02, 1.5)); if (low - top <= room) break; m *= (low - top) / room * 1.002; }
    const lift = Math.min(top - 16 * px1, Math.max(.13, low - f.free + 28 * px1)); this.m = lerp(1, m, w); back(this.m); return lerp(.13, lift, w);
  }
  // where the pointer ray meets a plane facing the camera's work
  hit(z = 0, out = new THREE.Vector3()) { const R = this.ray.ray, t = (z - R.origin.z) / R.direction.z; return out.copy(R.origin).addScaledVector(R.direction, t > 0 ? t : 1e3); }
  hit2(y = 0, out = new THREE.Vector3()) { const R = this.ray.ray, t = (y - R.origin.y) / R.direction.y; return out.copy(R.origin).addScaledVector(R.direction, t > 0 ? Math.min(t, 60) : 60); }
  dispose() { this.post.all.forEach(t => t.dispose()); this.r.dispose(); }
}
