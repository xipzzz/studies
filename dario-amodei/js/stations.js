// The chapters after the leather. Each one is a place on the same thread.
import * as THREE from '../lib/three.module.min.js';
import { Threads, RED, BONE, GRAPH, rnd } from './thread.js';
import { leatherMat, stitches, needle, steel, brass, holes } from './leather.js';
import { clamp, lerp, ss } from './kit.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const sm = t => t * t * (3 - 2 * t);
function dust(n, box, size = 1, seed = 1, color = 0xb8a998) { // slow motes that give the dark some depth
  const R = rnd(seed), p = new Float32Array(n * 3), a = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([(R() - .5) * box[0], (R() - .5) * box[1], (R() - .5) * box[2]], i * 3); a[i] = R(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { T: { value: 0 }, S: { value: size }, C: { value: new THREE.Color(color) }, W: { value: 0 }, H: { value: 900 }, A: { value: .5 } },
    vertexShader: 'attribute float a;uniform float T,S,W,H;varying float vA;void main(){vec3 p=position;p.y+=sin(T*.13+a*40.)*.5;p.x+=sin(T*.09+a*70.)*.6;p.z+=cos(T*.11+a*20.)*.5;float r=length(p);p+=normalize(p+1e-4)*exp(-pow((r-W*16.)/1.6,2.))*step(.001,W)*1.8;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=max(1.,S*(.35+a*a)*H*.03/-q.z);vA=(.25+.75*a)*smoothstep(.4,2.,-q.z)*(1.-smoothstep(12.,40.,-q.z));}',
    fragmentShader: 'uniform vec3 C;uniform float A;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(C*vA*A*(1.-smoothstep(0.,1.,d)),1.);}' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.tick = (t, H, w = 0) => { m.uniforms.T.value = t; m.uniforms.H.value = H; m.uniforms.W.value = w; }; return o;
}

/* 2. The gap. The thread frays, stops, and starts again further on. */
class Gap {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -16; this.out = 16; const R = rnd(11);
    this.main = new Threads(2, 260, { radius: .1, radial: 18, fuzz: W.hi ? 1800 : 500 }); g.add(this.main.group);
    const n = this.n = 44; this.fr = new Threads(n, 40, { radius: .02, radial: 6, ply: 2, shadow: true }); g.add(this.fr.group);
    this.f = Array.from({ length: n }, (_, i) => ({ s: i % 2, a: R() * TAU, l: .5 + R() * 1.25, d: .25 + R() * .85, b: R() * TAU, k: (R() - .5) * 2, c: R() }));
    this.f.forEach((f, i) => this.fr.setColor(i, RED.clone().multiplyScalar(.75 + f.c * .5)));
    this.d = dust(700, [26, 14, 16], 1, 3); g.add(this.d); this.gap = -1;
  }
  shape(gap, T) {
    const L = -.7 - gap, Rr = .7 + gap, rad = t => lerp(.04, .1, ss(0, .45, t));
    const lx = t => { const e = t * t; return [lerp(-16, L, t), -.55 * ss(.6, 1, t) * gap * .55 + Math.sin(T * .5 + t * 5) * .03 * e, Math.sin(T * .37 + t * 4) * .04 * e]; };
    const rx = t => { const e = t * t; return [lerp(16, Rr, t), .35 * ss(.6, 1, t) * gap * .5 + Math.sin(T * .43 + t * 5 + 2) * .03 * e, Math.cos(T * .31 + t * 4) * .04 * e]; };
    this.main.set(0, (t, o) => o.set(...lx(t)), rad); this.main.set(1, (t, o) => o.set(...rx(t)), rad);
    const eL = lx(1), eR = rx(1); this.f.forEach((f, i) => { const e = f.s ? eR : eL, q = f.s ? -1 : 1;
      this.fr.set(i, (t, o) => { const s = t * t, r0 = .055 * (1 - t); o.set(e[0] + q * (t * f.l - .12), e[1] + Math.cos(f.a) * (r0 + s * f.d) + Math.sin(t * 5 + f.b) * .07 * t - s * .35 * f.l + Math.sin(T * .7 + f.b) * .03 * s, e[2] + Math.sin(f.a) * (r0 + s * f.d * .8) + Math.cos(t * 4 + f.b) * .06 * t); }, t => .03 * (1 - t * .8)); });
  }
  update(t, T, dt, W) { this.shape(lerp(.15, 1.25, ss(.12, .8, t)), T); this.d.tick(T, W.PH); }
  static keys = [
    { u: .1, p: [-3.2, .5, 6.2], t: [-1.2, -.1, 0], fov: 32, blur: 7, key: [-4, 6, 3], ki: 3.4, kc: 0xffe9d6, rim: .8, rc: 0x8ea6ff, red: .2, env: .35, bloom: .4, sx: .1 },
    { u: .55, p: [.2, .1, 7.4], t: [0, -.05, 0], fov: 32, blur: 6, key: [-3, 7, 3], ki: 3.8, kc: 0xf1e9ff, rim: .9, rc: 0x8ea6ff, red: .1, env: .28, bloom: .4 },
    { u: .84, p: [3.4, -.3, 5.4], t: [2.2, .1, 0], fov: 34, blur: 7, key: [4, 6, 3], ki: 3.6, kc: 0xffdfbf, rim: .6, rc: 0x8ea6ff, red: .3, env: .4 }];
}

/* 3. The retina. A small field of nerve cells that fire together. */
function neuron(seed, seg, rad) {
  const R = rnd(seed), P = [], N = [], D = [], I = [];
  const tube = (pts, r0, r1, d0) => { let d = d0; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], T = b.clone().sub(a).normalize(), n = V(0, 1, 0).addScaledVector(T, -T.y).normalize(), bi = T.clone().cross(n); if (i) d += p.distanceTo(pts[i - 1]); const r = lerp(r0, r1, i / (pts.length - 1));
      for (let j = 0; j < rad; j++) { const q = j / rad * TAU, v = n.clone().multiplyScalar(Math.cos(q)).addScaledVector(bi, Math.sin(q)); P.push(p.x + v.x * r, p.y + v.y * r, p.z + v.z * r); N.push(v.x, v.y, v.z); D.push(d); }
      if (i) { const o = P.length / 3 - rad; for (let j = 0; j < rad; j++) { const k = (j + 1) % rad; I.push(o - rad + j, o + j, o - rad + k, o - rad + k, o + j, o + k); } } }); return d; };
  const grow = (p, a, l, r, dep, d0) => { const pts = [p.clone()]; let q = p.clone(), an = a; for (let i = 0; i < seg; i++) { an += (R() - .5) * .75; q = q.clone().add(V(Math.cos(an) * l / seg, (R() - .42) * l * .10, Math.sin(an) * l / seg)); pts.push(q); } const d = tube(pts, r, r * .68, d0);
    if (dep > 0) { const k = R() < .25 ? 3 : 2; for (let i = 0; i < k; i++) grow(q, an + (i - (k - 1) / 2) * (.7 + R() * .5), l * (.62 + R() * .3), r * .66, dep - 1, d); } };
  const n = 5 + Math.floor(R() * 2); for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * .6; grow(V(Math.cos(a) * .1, .05, Math.sin(a) * .1), a, .42, .034, 3, .1); }
  tube([V(0, -.05, 0), V(.03, -.5, .02), V(-.02, -1.2, .05), V(.05, -2.2, 0)], .04, .018, .1);
  const s = new THREE.IcosahedronGeometry(.17, 2), o = P.length / 3; for (let i = 0; i < s.attributes.position.count; i++) { const v = V().fromBufferAttribute(s.attributes.position, i), k = 1 + .12 * Math.sin(v.x * 30 + v.z * 21); P.push(v.x * k, v.y * k * .85, v.z * k); v.normalize(); N.push(v.x, v.y, v.z); D.push(0); I.push(o + i); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I); return g;
}
class Retina {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -17; this.out = 17; const R = rnd(21), hi = W.hi, kinds = 5, C = 220, list = Array.from({ length: kinds }, () => []);
    let k = 0; for (let i = 0; i < 4000 && k < C; i++) { const x = (R() - .5) * 26, z = (R() - .5) * 20 - 2, ok = !this.cells?.some(c => Math.hypot(c[0] - x, c[1] - z) < 1.28); if (!ok) continue; (this.cells ||= []).push([x, z]); list[k % kinds].push(x, -1.15 + (R() - .5) * .5 - Math.abs(z + 1) * .02, z, R() * TAU, .85 + R() * .45, R()); k++; }
    this.count = k; const u = this.u = { T: { value: 0 }, P: { value: V(99, 0, 0) }, K: { value: 0 }, B: { value: BONE.clone() }, Rd: { value: new THREE.Color(1.0, .09, .05) } };
    const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: `attribute float aD;attribute vec4 aP;attribute vec2 aQ;uniform float T;uniform vec3 P;varying vec3 vN,vV;varying float vD,vF,vH,vZ;
      void main(){float c=cos(aP.w),s=sin(aP.w);vec3 p=position*aQ.x;p.xz=mat2(c,s,-s,c)*p.xz;vec3 n=normal;n.xz=mat2(c,s,-s,c)*n.xz;p+=aP.xyz;p.y+=sin(T*.6+aQ.y*20.)*.05+sin(T*1.1+aD*4.+aQ.y*9.)*.02*aD;
      vec4 w=modelMatrix*vec4(p,1.);vec4 q=viewMatrix*w;vec3 o=(modelMatrix*vec4(aP.xyz,1.)).xyz;vF=exp(-pow(length(o.xz-P.xz)/2.6,2.));vN=normalMatrix*n;vV=-q.xyz;vD=aD;vH=aQ.y;vZ=o.x*.32+o.z*.21;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform float T,K;uniform vec3 B,Rd;varying vec3 vN,vV;varying float vD,vF,vH,vZ;void main(){vec3 n=normalize(vN),v=normalize(vV);float nv=clamp(abs(dot(n,v)),0.,1.);float rim=pow(1.-nv,2.2);
      vec3 L=normalize(vec3(-.4,.8,.45));float df=max(dot(n,L),0.);vec3 c=B*(.045+.17*df)+B*rim*.42*vec3(.75,.85,1.1);
      float w=pow(.5+.5*sin(vZ-T*1.25+vH*1.4),14.);float fire=clamp(w*(.35+K)+vF*.9,0.,1.25);float ph=fract(T*.62+vH*7.)*2.6;float run=exp(-pow((vD-ph)/.14,2.));
      c+=Rd*fire*(run*1.9+.12+.42*exp(-vD*9.));float z=length(vV);c=any(isnan(c))?vec3(0.):clamp(c*exp(-z*z*.0021),0.,4.);gl_FragColor=vec4(c,1.);}` });
    list.forEach((l, i) => { const geo = neuron(31 + i, hi ? 4 : 2, hi ? 5 : 3), n = l.length / 6, a = new Float32Array(n * 4), b = new Float32Array(n * 2); for (let j = 0; j < n; j++) { a.set([l[j * 6], l[j * 6 + 1], l[j * 6 + 2], l[j * 6 + 3]], j * 4); b.set([l[j * 6 + 4], l[j * 6 + 5]], j * 2); } geo.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); geo.setAttribute('aQ', new THREE.InstancedBufferAttribute(b, 2)); geo.instanceCount = n; const o = new THREE.Mesh(geo, m); o.frustumCulled = false; g.add(o); });
    this.th = new Threads(1, 300, { radius: .05, radial: 14, fuzz: hi ? 1200 : 300 }); this.th.set(0, (t, o) => { const e = Math.sin(t * Math.PI); o.set(lerp(-17, 17, t), Math.sin(t * 11) * .3 * e - .1 * e, Math.sin(t * 7 + 1) * .9 * e); }, t => lerp(.04, .06, Math.sin(t * Math.PI))); g.add(this.th.group);
    this.d = dust(900, [30, 12, 24], .9, 4, 0xc9d4ff); g.add(this.d);
  }
  update(t, T, dt, W) { const h = W.hit2(-1.1); this.u.T.value = T; this.u.P.value.lerp(h, W.f.snap ? 1 : 1 - Math.exp(-dt * 7)); this.u.K.value = ss(.1, .7, t) * .75; this.th.u.uPulse.value.set((T * .16) % 1.2 - .1, .02, 1.6, 0); this.d.tick(T, W.PH); }
  static keys = [
    { u: .08, p: [-8.5, 2.2, 7.4], t: [-4, -.8, 0], fov: 40, blur: 5, key: [-4, 6, 4], ki: 3, rim: .7, env: .4, bloom: .8 },
    { u: .5, p: [-2.5, 3.6, 9.6], t: [.4, -1.0, -1], fov: 40, blur: 4.5, key: [-4, 6, 4], ki: 3, rim: .7, env: .4, bloom: .85, sx: .08 },
    { u: .84, p: [7.2, .55, 4.6], t: [9.4, -.35, 0], fov: 42, blur: 7, key: [-4, 6, 4], ki: 3, rim: .7, env: .4, bloom: .8 }];
}

/* 4. The wave. Steel pins carry a rough sound that grows smooth. */
const WAVE = { js: (x, z, T, S) => { const e = Math.exp(-z * z / 34) * Math.exp(-x * x / 190); return e * (1.15 + .95 * Math.sin(x * .62 - T * 1.1) + .45 * Math.sin(x * 1.37 + T * .8 + z * .35)); } };
class Wave {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -20; this.out = 20; const nx = W.hi ? 190 : 110, nz = W.hi ? 46 : 26, sx = 34 / nx, sz = 13 / nz;
    const u = this.u = { T: { value: 0 }, Sm: { value: 0 }, P: { value: V(99, 0, 0) } };
    const geo = new THREE.CylinderGeometry(.036 * (W.hi ? 1 : 1.5), .036 * (W.hi ? 1 : 1.5), 1, 6, 1); geo.translate(0, .5, 0);
    const m = new THREE.MeshStandardMaterial({ color: 0x8d8f96, metalness: 1, roughness: .33, envMapIntensity: 1.2 }), glsl = `uniform float T,Sm;uniform vec3 P;varying float vH,vY,vC;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float wv(vec2 p){float e=exp(-p.y*p.y/34.)*exp(-p.x*p.x/190.);float s=1.15+.95*sin(p.x*.62-T*1.1)+.45*sin(p.x*1.37+T*.8+p.y*.35);float k=floor(T*7.);float f=fract(T*7.);float r=mix(hs(p+k),hs(p+k+1.),f);
      float d=exp(-dot(p-P.xz,p-P.xz)/3.2);return e*(s*(1.-(1.-Sm)*.35)+(1.-Sm)*(r*1.9-.7))+d*.9;}`;
    const pt = (s, dep) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + glsl).replace('#include <begin_vertex>', `vec2 ip=vec2(instanceMatrix[3].x,instanceMatrix[3].z);float hh=max(.05,wv(ip)+.35);vec3 transformed=position;vY=position.y;transformed.y*=hh;vH=hh;vC=exp(-ip.y*ip.y*3.);`);
      if (!dep) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH,vY,vC;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat dp=(1.-vY)*vH;diffuseColor.rgb*=exp(-dp*2.2)*1.1;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.75,.05,.03)*vC*exp(-dp*5.)*.55;').replace('#include <opaque_fragment>', 'outgoingLight*=exp(-dp*1.7);\n#include <opaque_fragment>'); };
    m.onBeforeCompile = s => pt(s); const im = new THREE.InstancedMesh(geo, m, nx * nz), M = new THREE.Matrix4(), R = rnd(2); let k = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { M.makeTranslation((i - nx / 2 + .5 + (j % 2) * .5) * sx, -2.2, (j - nz / 2 + .5) * sz); im.setMatrixAt(k++, M); } im.frustumCulled = false; g.add(im);
    this.th = new Threads(1, 420, { radius: .07, radial: 14, fuzz: W.hi ? 1600 : 400, shadow: false }); g.add(this.th.group); this.R = Array.from({ length: 64 }, () => R());
  }
  update(t, T, dt, W) {
    const S = ss(.12, .72, t), h = W.hit2(-1.2), P = this.u.P.value; P.lerp(h, W.f.snap ? 1 : 1 - Math.exp(-dt * 8)); this.u.T.value = T; this.u.Sm.value = S;
    this.th.set(0, (q, o) => { const x = lerp(-20, 20, q), k = Math.floor(T * 7), n = (i) => { const f = Math.sin((Math.round(x * 5.6) * 12.9 + (k + i) * 3.7)) * 43758.5; return f - Math.floor(f); }, f = T * 7 - k; const e = Math.exp(-x * x / 190), d = Math.exp(-((x - P.x + this.group.position.x) ** 2 + P.z ** 2) / 3.2) * .9;
      const y = WAVE.js(x, 0, T) * (1 - (1 - S) * .35) + e * (1 - S) * (lerp(n(0), n(1), f) * 1.3 - .3) + d; const c = ss(20, 14.5, Math.abs(x)); o.set(x, (y - 2.2 + .42) * c, 0); }, q => lerp(.04, .075, ss(0, .2, q) * ss(1, .8, q)));
  }
  static keys = [
    { u: .1, p: [-9, 1.6, 6.6], t: [-5, -.8, 0], fov: 38, blur: 6, key: [-7, 6, 1], ki: 5, ka: .9, rim: .22, red: .5, env: .6, bloom: .45 },
    { u: .5, p: [-3.5, 3.0, 9.8], t: [0, -1.0, 0], fov: 40, blur: 5, key: [-7, 6, 0], ki: 5, ka: .95, rim: .22, red: .5, env: .6, bloom: .45, sx: .06 },
    { u: .85, p: [8.2, .9, 4.4], t: [10.5, -.9, 0], fov: 42, blur: 7, key: [-7, 6, 1], ki: 5, ka: .9, rim: .2, red: .5, env: .55, bloom: .45 }];
}

/* 5. Scale. One bead is ten million parameters, at true count. */
class Beads {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -24; this.out = 26; const p = [], a = [], sp = .34, R = rnd(8);
    const cube = (nx, ny, nz, N, cx, id) => { let k = 0; const M = Math.max(nx, ny, nz); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let l = 0; l < nz; l++) { if (k++ >= N) return; const x = i - (nx - 1) / 2, y = j - (ny - 1) / 2, z = l - (nz - 1) / 2; const depth = Math.min(nx / 2 - Math.abs(x), ny / 2 - Math.abs(y), nz / 2 - Math.abs(z)); p.push(cx + x * sp, y * sp, z * sp); a.push(id, depth, (i + j + l) / (nx + ny + nz) + R() * .12, R()); } };
    cube(5, 5, 6, 150, -12, 0); cube(26, 26, 26, 17500, 7.5, 1); this.n = a.length / 4;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('a', new THREE.Float32BufferAttribute(a, 4));
    const u = this.u = { H: { value: 900 }, G: { value: 0 }, T: { value: 0 }, L: { value: V(-.5, .75, .5).normalize() }, P: { value: V(99, 0, 0) }, F: { value: 2 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `attribute vec4 a;uniform float H,G,T,F;uniform vec3 P;varying float vD,vR,vI,vK;varying vec3 vC;void main(){vec3 p=position;float g=a.x<.5?1.:smoothstep(a.z*.72,a.z*.72+.28,G);
      vec3 s=vec3(-12.,0.,0.)+vec3((a.w-.5)*2.,sin(a.w*90.)*3.,cos(a.w*70.)*3.);p=mix(s,p,g*g*(3.-2.*g));p.y+=(1.-g)*sin(g*3.14)*2.;vec4 w=modelMatrix*vec4(p,1.);vec3 dl=w.xyz-P;float pu=exp(-dot(dl.xy,dl.xy)/1.1)*step(.99,g)*step(.5,a.x);w.xyz+=vec3(0.,0.,1.)*pu*.9*smoothstep(3.,4.2,p.z);
      vec4 q=viewMatrix*w;float r=.125*(a.x<.5?1.:step(.01,g));gl_Position=projectionMatrix*q;gl_PointSize=2.*r*F*H/-q.z;vD=a.y;vR=a.w;vI=exp(-(p.y*p.y+p.z*p.z)*2.6);vK=-q.z;vC=q.xyz;}`,
      fragmentShader: `uniform vec3 L;varying float vD,vR,vI,vK;void main(){vec2 c=gl_PointCoord*2.-1.;c.y=-c.y;float d=dot(c,c);if(d>1.)discard;vec3 n=vec3(c,sqrt(1.-d));float ao=mix(.10,1.,exp(-max(vD-.5,0.)*.85));
      vec3 b=mix(vec3(.62,.57,.50),vec3(.80,.76,.70),vR);float df=max(dot(n,L),0.);vec3 h=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(n,h),0.),70.);float rim=pow(1.-n.z,3.);
      float bd=pow(clamp(n.y*.5+.5,0.,1.),3.);vec3 k=b*(.012+.15*df+.05*bd)*ao+vec3(1.,.93,.84)*(sp*1.25+pow(max(dot(n,h),0.),9.)*.10)*ao+vec3(.5,.55,.75)*rim*.16*ao;k+=vec3(1.,.07,.04)*vI*(.10+.9*pow(1.-n.z,1.4))*.75;float st=smoothstep(.42,.6,abs(c.x*.95+c.y*.1));k*=exp(-vK*vK*.00022);gl_FragColor=vec4(k,1.);}` });
    const o = new THREE.Points(geo, m); o.frustumCulled = false; g.add(o);
    this.th = new Threads(1, 320, { radius: .06, radial: 14, fuzz: W.hi ? 1200 : 300 }); this.th.set(0, (t, q) => q.set(lerp(-24, 26, t), 0, 0), t => lerp(.04, .062, ss(0, .2, t) * ss(1, .85, t))); g.add(this.th.group);
    this.labels = [{ p: V(-12, 1.5, 0), h: '<b>GPT-2</b> 1.5 billion parameters', on: t => t > .14 && t < .9 }, { p: V(7.5, 5.1, 0), h: '<b>GPT-3</b> 175 billion parameters', on: t => t > .5 && t < .93 }];
  }
  update(t, T, dt, W) { const u = this.u; u.H.value = W.PH; u.F.value = 1 / Math.tan(W.cam.fov * Math.PI / 360) / 2; u.G.value = ss(.24, .62, t); u.T.value = T; u.P.value.copy(W.hit(0)); this.th.u.uPulse.value.set((T * .2) % 1.4 - .2, .015, 1.2, 0); }
  static keys = [
    { u: .1, p: [-13.8, 1.1, 5.4], t: [-12, .0, 0], fov: 34, blur: 5, key: [-4, 6, 4], ki: 3.5, rim: .7, env: .5, bloom: .45, sx: .06 },
    { u: .28, p: [-14.6, 1.5, 6.4], t: [-11.4, .1, 0], fov: 34, blur: 4, key: [-4, 6, 4], ki: 3.5, rim: .7, env: .5, bloom: .45, sx: .05 },
    { u: .62, p: [-12, 4.4, 27], t: [-.2, -1.7, 0], fov: 38, blur: 1.5, key: [-4, 6, 4], ki: 3.5, rim: .7, env: .5, bloom: .45, pk: 2.7, pt: [-3.4, 0, 0], pp: [-13, 5, 22] },
    { u: .76, p: [-10.6, 4.8, 26.4], t: [-.2, -1.7, 0], fov: 38, blur: 1.5, key: [-4, 6, 4], ki: 3.5, rim: .7, env: .5, bloom: .45, pk: 2.7, pt: [-3.4, 0, 0], pp: [-13, 5, 22] },
    { u: .86, p: [-6, 2.6, 15], t: [4, 0, 0], fov: 40, blur: 2.5, key: [-4, 6, 4], ki: 3.5, rim: .7, env: .5, bloom: .45 },
    { u: .93, p: [14, .9, 5], t: [18, 0, 0], fov: 42, blur: 6, key: [-4, 6, 4], ki: 3.5, rim: .7, env: .5, bloom: .45 }];
}

/* 6. The split. Seven red strands leave a larger rope and wind into their own. */
class Split {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -24; this.out = 24; this.N = 19; this.red = 7; this.hi = W.hi;
    this.s = new Threads(this.N, W.hi ? 300 : 180, { radius: .16, radial: W.hi ? 12 : 8, fuzz: W.hi ? 260 : 60 }); g.add(this.s.group); const R = rnd(4);
    for (let i = 0; i < this.N; i++) this.s.setColor(i, i < 7 ? RED.clone().multiplyScalar(.9 + R() * .25) : new THREE.Color(0x7d756a).multiplyScalar(.55 + R() * .4)); this.lastK = -1;
    this.d = dust(500, [40, 14, 16], 1, 6); g.add(this.d);
  }
  shape(k, T) {
    const N = this.N, tw = .52, ring = i => i === 0 ? [0, 0] : i < 7 ? [.31, (i - 1) / 6 * TAU] : [.62, (i - 7) / 12 * TAU], red = [0, 3, 6, 9, 12, 15, 18]; // red strands sit all through the old rope
    const place = Array(N); let r = 0, b = 0; const isR = new Set(red); for (let i = 0; i < N; i++) { if (isR.has(i)) place[r++] = ring(i); else place[7 + b++] = ring(i); }
    for (let i = 0; i < N; i++) { const [rr, ph] = place[i], rd = i < 7, j = i, nr = i === 0 ? 0 : .31, np = (i - 1) / 6 * TAU, seed = i * 1.7;
      this.s.set(i, (t, o) => { const x = lerp(-24, 24, t), tight = ss(-24, -13, x), a = ph + x * tw, q = lerp(.04, 1, tight); let y = Math.cos(a) * rr * q, z = Math.sin(a) * rr * q;
        const s = ss(-3, 6.5, x) * k; // leaving
        if (rd) { const fan = Math.sin(clamp((x + 2.5) / 10) * Math.PI) * k, f = (j - 3) * .42, end = 1 - ss(14, 24, x) * .96, a2 = np + x * tw * 1.25; const y2 = Math.cos(a2) * nr * end + 2.3 * ss(-2, 8, x) * (1 - ss(12, 24, x)), z2 = Math.sin(a2) * nr * end + 1.0 * ss(-2, 8, x) * (1 - ss(12, 24, x)); y = lerp(y, y2, s) + f * fan * .85 + Math.sin(T * .6 + seed + x * .4) * .05 * fan; z = lerp(z, z2, s) + Math.sin(seed * 2.1) * fan * 1.0; }
        else { const d = ss(-2, 12, x) * k, o2 = ss(9, 24, x); y = y * (1 + d * .1) - 1.5 * d - o2 * 3 - o2 * o2 * 3; z = z * (1 + d * .1) - 1.2 * d - o2 * 5; }
        o.set(x, y, z); }, t => { const x = lerp(-24, 24, t), a = lerp(.012, .158, ss(-24, -13, x)); return rd ? lerp(a, lerp(.155, .012, ss(14, 24, x)), ss(0, 10, x)) : a; }); }
  }
  update(t, T, dt, W) { const k = ss(.08, .62, t); this.shape(k, T); this.d.tick(T, W.PH); }
  static keys = [
    { u: .08, p: [-9.5, 1.4, 5.6], t: [-6, 0, 0], fov: 36, blur: 7, key: [-4, 6, 5], ki: 3.6, ka: .8, rim: 1, red: .35, env: .5 },
    { u: .5, p: [1.4, 1.2, 11.5], t: [3.2, .5, 0], fov: 38, blur: 5, key: [-5, 7, 5], ki: 3.8, ka: .9, rim: 1, red: .35, env: .5, sx: .05 },
    { u: .86, p: [12.6, 2.6, 5], t: [13.6, 1.6, .5], fov: 38, blur: 7, key: [-4, 6, 5], ki: 3.8, ka: .8, rim: 1, red: .35, env: .5 }];
}

/* 7. Held back. A thread pulled tight, and then let go. */
const PULL = 6;
class Held {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -18; this.out = 18;
    this.th = new Threads(1, 420, { radius: .07, radial: 16, fuzz: W.hi ? 2200 : 500 }); g.add(this.th.group);
    const post = x => { const q = new THREE.Group(), pr = [[.17, 9], [.17, .5], [.24, .38], [.26, .22], [.13, .12], [.105, 0], [.13, -.12], [.26, -.22], [.24, -.38], [.17, -.5], [.17, -9]].reverse().map(p => new THREE.Vector2(p[0], p[1])); const m = new THREE.Mesh(new THREE.LatheGeometry(pr, 56), steel(0x5d6067, .28)); m.castShadow = m.receiveShadow = true; q.add(m);
      const r = new THREE.Mesh(new THREE.TorusGeometry(.262, .035, 12, 48), brass()); r.rotation.x = 1.571; r.position.y = .22; q.add(r); const r2 = r.clone(); r2.position.y = -.22; q.add(r2); q.position.x = x; g.add(q); }; post(-5.2); post(5.2);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), leatherMat(A, { color: 0x100e0d, rep: 1, bump: .8, env: .5 })); const u = fl.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 22, u.getY(i) * 15); fl.rotation.x = -1.5708; fl.position.y = -4.2; fl.receiveShadow = true;
    const hook = this.hook = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .045, 16, 48), brass()); ring.rotation.y = 1.571; ring.castShadow = true; hook.add(ring); g.add(hook);
    this.d = dust(1400, [34, 18, 24], 1, 9); g.add(this.d); this.pull = 0; this.v = 0; this.wave = 0; this.rel = 9;
  }
  update(t, T, dt, W) {
    const f = W.f, scroll = ss(.06, .55, t) * (t < .74 ? 1 : 0), want = Math.max(scroll, f.hold ? 1.12 : 0) * PULL;
    if (f.snap) { this.pull = want; this.rel = t < .74 ? 9 : 0.08; this.amp = 1; }
    else if (want > .05) { this.pull += (want - this.pull) * (1 - Math.exp(-dt * 5)); this.v = 0; this.rel = 9; this.held = this.pull; }
    else { if (this.held > .6) { this.rel = 0; this.amp = this.held / PULL; this.held = 0; } this.rel += dt; this.pull = this.rel < 8 ? 4.6 * this.amp * Math.cos(this.rel * 34) * Math.exp(-this.rel * 2.4) : 0; }
    const P = this.pull, big = want > .05, bx = W.pt.x * 1.1 * clamp(P / 4), by = W.pt.y * .8 * clamp(P / 4) - .25 * clamp(P / 4), rg = this.rel;
    this.th.set(0, (q, o) => { const x = lerp(-18, 18, q); if (Math.abs(x) > 5.2) { const s = Math.sign(x), e = (Math.abs(x) - 5.2) / 12.8; o.set(x, -Math.sin(e * Math.PI) * .5, -Math.sin(e * 6.28) * .2); } else { const k = big ? (x < bx ? (x + 5.2) / (bx + 5.2) : (5.2 - x) / (5.2 - bx)) : Math.cos(x / 10.4 * Math.PI) + (rg < 3 ? .22 * Math.sin(x * 2.4) * Math.sin(rg * 60) * Math.exp(-rg * 3) : 0); const r = Math.min(k, 1); o.set(x, by * r, P * r); } }, .07);
    this.hook.visible = big && P > .4; this.hook.position.set(bx, by, P + .16); this.th.u.uPulse.value.set(.5 + rg * .5, .03, rg < 2 ? 2.5 : 0, 0); this.d.tick(T, W.PH, rg < 3 ? rg * .5 + .02 : 0);
  }
  static keys = [
    { u: .08, p: [-8.2, 1.2, 6.2], t: [-4.6, 0, .4], fov: 38, blur: 6, key: [-5, 8, 5], ki: 4, ka: .8, rim: .5, red: .35, env: .7 },
    { u: .45, p: [1.7, 2.3, 11.6], t: [.2, -.35, 2], fov: 40, blur: 7, key: [-6, 8, 6], ki: 4.6, ka: .9, rim: .5, red: .35, env: .8, foc: 7, sx: .03, pk: 1.35 },
    { u: .72, p: [1.2, 2.0, 11.0], t: [.2, -.35, 2], fov: 40, blur: 7, key: [-6, 8, 6], ki: 4.6, ka: .9, rim: .5, red: .35, env: .8, foc: 6.4, sx: .03, pk: 1.35 },
    { u: .84, p: [5.2, 1.0, 8.4], t: [3.4, 0, 0], fov: 38, blur: 6, key: [-5, 8, 6], ki: 4.2, ka: .9, rim: .5, red: .35, env: .7 },
    { u: .95, p: [10.5, .5, 3.4], t: [12, -.3, 0], fov: 42, blur: 7, key: [-4, 6, 5], ki: 3.6, ka: .8, rim: .5, env: .5 }];
}

/* 8. The bridge. Points of light gather into the one idea the model could not stop talking about. */
class Bridge {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -30; this.out = 30; const R = rnd(17), TX = 10, TOP = 8.2, D = -1.6, N = W.hi ? 34000 : 15000, p = new Float32Array(N * 3), s = new Float32Array(N * 3), a = new Float32Array(N * 4);
    const cab = this.cab = x => { const q = Math.abs(x); if (q <= TX) return .1 + (TOP - .1) * (q / TX) ** 2; return lerp(TOP, D + 1.6, clamp((q - TX) / 14) ** .86) ; };
    for (let i = 0; i < N; i++) { const k = R(); let x, y, z, kind = 0;
      if (k < .54) { const t = R() < .5 ? -1 : 1, leg = R() < .5 ? -1 : 1, yy = R() ** .92, h = lerp(D - 4.5, TOP + .5, yy), st = h > 5.6 ? .30 : h > 2.6 ? .37 : .45; // stepped tower legs
        if (R() < .74) { const f = Math.floor(R() * 4), e = R() * 2 - 1, rib = Math.round((R() * 2 - 1) * 3) / 3; const c = R() < .55 ? rib : e; x = t * TX + (f < 2 ? (f ? st : -st) : c * st); z = leg * 1.55 + (f < 2 ? c * st : (f === 2 ? st : -st)); y = h; }
        else { const lv = [7.9, 5.4, 2.7, .1, D - 2.4][Math.floor(R() * 5)], hh = lv > 0 ? .42 : .3; x = t * TX + (R() - .5) * .5; z = (R() * 2 - 1) * 1.5; y = lv + (Math.round(R() * 4) / 4 * 2 - 1) * hh; } }
      else if (k < .86) { x = (R() * 2 - 1) * 27; z = (R() < .5 ? -1 : 1) * 1.62; const m = R(); y = D + (m < .4 ? 0 : m < .8 ? -.55 : -.55 * Math.abs(((x * 1.6) % 2 + 2) % 2 - 1)); if (R() < .3) { z = (R() * 2 - 1) * 1.6; y = D; } }
      else { kind = 1; x = (R() * 2 - 1) * 27; z = (R() < .5 ? -.6 : .6) + (R() < .5 ? .28 : -.28); y = D + .12; }
      p.set([x, y, z], i * 3); const th = R() * TAU, u = R() * 2 - 1, rr = 6 + R() * 17, sq = Math.sqrt(1 - u * u); s.set([Math.cos(th) * sq * rr * 1.5, u * rr * .7 + 2, Math.sin(th) * sq * rr * .8], i * 3); a.set([R(), kind, k, R()], i * 4); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('s', new THREE.BufferAttribute(s, 3)); geo.setAttribute('a', new THREE.BufferAttribute(a, 4));
    const u = this.u = { T: { value: 0 }, K: { value: 0 }, H: { value: 900 }, P: { value: V(999, 0, 0) } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 s;attribute vec4 a;uniform float T,K,H;uniform vec3 P;varying vec3 c;void main(){float k=smoothstep(a.x*.55,a.x*.55+.45,K);vec3 q=position;if(a.y>.5)q.x=mod(q.x+27.+T*(position.z>0.?1.5:-1.5)*(.6+a.w),54.)-27.;
      vec3 f=s;float an=T*.05+a.w;f.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*f.xz;f.y+=sin(T*.3+a.w*30.)*.4;vec3 p=mix(f,q,k*k*(3.-2.*k));vec4 w=modelMatrix*vec4(p,1.);vec3 d=w.xyz-P;float pu=exp(-dot(d,d)/2.2);w.xyz+=normalize(d+1e-4)*pu*.5;
      vec4 v=viewMatrix*w;gl_Position=projectionMatrix*v;gl_PointSize=clamp(H*.042*(.4+.9*a.w*a.w)/-v.z,1.,9.);float fog=exp(-pow(max(0.,-1.2-p.y)*.42,1.4))*exp(-v.z*v.z*.0009);float tw=.6+.4*sin(T*(1.+a.w*3.)+a.x*60.);
      vec3 rd=vec3(1.,.13,.06),bn=vec3(.86,.80,.72);c=mix(bn*.42,rd*(.62+.5*a.w),k);if(a.y>.5)c=mix(c,position.z>0.?vec3(1.,.86,.66)*1.5:vec3(1.,.1,.05)*1.6,k);c*=fog*tw*(1.+pu*2.)*mix(.6,1.,k);}`,
      fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.1,1.,d));gl_FragColor=vec4(c*a*.75,1.);}' });
    const o = new THREE.Points(geo, m); o.frustumCulled = false; g.add(o);
    this.th = new Threads(2, 420, { radius: .07, radial: 12, fuzz: W.hi ? 700 : 0, shadow: true, glow: .05 }); const cb = z => (t, q) => { const x = lerp(-30, 30, t), e = ss(30, 24, Math.abs(x)); q.set(x, cab(x) * e, z * ss(30, 25, Math.abs(x))); }; this.th.set(0, cb(1.62), t => lerp(.04, .075, ss(0, .12, t) * ss(1, .88, t))); this.th.set(1, cb(-1.62), t => lerp(.0, .075, ss(0.1, .16, t) * ss(.9, .84, t))); g.add(this.th.group);
    const xs = []; for (let x = -22.5; x <= 22.5; x += .75) if (Math.abs(Math.abs(x) - TX) > .5 && cab(x) > D + .3) xs.push(x); this.sus = new Threads(xs.length * 2, 5, { radius: .02, radial: 5, shadow: false, glow: .08 }); xs.forEach((x, i) => [1.62, -1.62].forEach((z, j) => this.sus.set(i * 2 + j, (t, q) => q.set(x, lerp(cab(x), D, t), z)))); this.xs = xs; g.add(this.sus.group);
    const bx = [], add = (x, y, z, w, h, d) => bx.push([x, y, z, w, h, d]); for (const t of [-1, 1]) for (const l of [-1, 1]) { [[D - 7, 2.6, .9], [2.6, 5.6, .74], [5.6, 7.6, .6], [7.6, TOP + .35, .46]].forEach(([a0, b0, w]) => { const m = (a0 + b0) / 2, hh = b0 - a0; add(t * TX, m, l * 1.62, w, hh, w); for (const e of [-1, 1]) { add(t * TX + e * w * .5, m, l * 1.62, .06, hh - .16, w * .62); add(t * TX, m, l * 1.62 + e * w * .5, w * .62, hh - .16, .06); add(t * TX + e * w * .3, m, l * 1.62, w * .16, hh - .1, w * 1.1); } add(t * TX, b0 - .05, l * 1.62, w * 1.18, .09, w * 1.18); }); }
    for (const t of [-1, 1]) for (const [y, h] of [[7.7, .5], [5.5, .62], [2.7, .7], [-3.4, .6]]) { add(t * TX, y, 0, .34, h, 2.7); for (const e of [-1, 1]) add(t * TX, y + e * h * .5, 0, .46, .08, 2.7); for (let q = -4; q <= 4; q++) add(t * TX, y, q * .28, .42, h * .8, .06); }
    for (const l of [-1, 1]) { add(0, D, l * 1.62, 62, .12, .12); add(0, D - .62, l * 1.62, 62, .1, .1); } add(0, D + .02, 0, 62, .05, 3.2); for (let q = -40; q <= 40; q++) for (const l of [-1, 1]) add(q * .75, D - .31, l * 1.62, .05, .56, .07);
    const bg = new THREE.BoxGeometry(1, 1, 1), bm = new THREE.MeshStandardMaterial({ color: 0x8a1c10, roughness: .5, metalness: .25, envMapIntensity: .8, side: THREE.DoubleSide }); bm.onBeforeCompile = q => { q.uniforms.K = u.K; q.uniforms.T = u.T; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(instanceMatrix*vec4(position,1.)).xyz;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float K,T;float hq(vec3 p){return fract(sin(dot(p,vec3(12.98,78.2,37.7)))*43758.5);}').replace('#include <clipping_planes_fragment>', 'float cell=hq(floor(vW*9.));float gate=(K*1.35-.32)*1.25-cell*.35-abs(vW.y+1.)*.022;if(gate<0.)discard;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.16,.07)*(1.-smoothstep(0.,.12,gate))*1.2;').replace('#include <opaque_fragment>', 'float lo=exp(-pow(max(0.,-1.-vW.y)*.36,1.3))*(1.-smoothstep(19.,29.,abs(vW.x)));outgoingLight=mix(vec3(.028,.022,.024),outgoingLight,lo*exp(-vViewPosition.z*vViewPosition.z*.0006));\n#include <opaque_fragment>'); };
    const bi = new THREE.InstancedMesh(bg, bm, bx.length), BM = new THREE.Matrix4(); bx.forEach(([x, y, z, w, h, d], i) => { BM.makeScale(w, h, d); BM.setPosition(x, y, z); bi.setMatrixAt(i, BM); }); bi.frustumCulled = false; bi.castShadow = bi.receiveShadow = true; g.add(bi);
    // banks of fog
    this.fog = []; const fm = z => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: { value: 0 }, z: { value: z }, K: u.K }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float T,z,K;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}void main(){vec2 p=vec2(v.x*9.+T*.05+z,v.y*2.6);float f=fb(p+fb(p+T*.03)*1.2);float top=.62+.22*n(vec2(v.x*5.+z+T*.04,z));float a=smoothstep(.28,.85,f)*(1.-smoothstep(top*.35,top,v.y))*smoothstep(0.,.12,v.x)*(1.-smoothstep(.88,1.,v.x));vec3 c=mix(vec3(.045,.042,.048),vec3(.34,.15,.115),pow(f,1.6)*smoothstep(.15,.75,v.y));gl_FragColor=vec4(c,a*.9*(.25+.75*K));}` });
    for (const z of [5.5, 0, -5.5]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(70, 9), fm(z)); f.position.set(0, D - 2.6, z); f.renderOrder = 5 - z; g.add(f); this.fog.push(f); }
  }
  update(t, T, dt, W) { const k = ss(.1, .58, t); this.u.T.value = T; this.u.K.value = k; this.u.H.value = W.PH; this.u.P.value.copy(W.hit(1.6)); this.fog.forEach(f => f.material.uniforms.T.value = T); this.th.u.uCut.value.set(-1, 1.01); this.sus.u.uFade.value = ss(.35, .7, k); this.th.u.uPulse.value.set((T * .1) % 1.3 - .15, .012, 1.3, 0); }
  static keys = [
    { u: .08, p: [-22, 1.4, 9], t: [-15, 2.6, 0], fov: 42, blur: 2.5, key: [-6, 8, 8], ki: 3.4, ka: 1, rim: .35, red: .5, env: .5, bloom: .75, pk: 1.15 },
    { u: .48, p: [-9.5, .3, 22], t: [-1.6, 3.0, 0], fov: 40, blur: 1.4, key: [-6, 10, 10], ki: 3.4, ka: 1, rim: .35, red: .5, env: .5, bloom: .75, pk: 1.75, pt: [6.5, 3, 0], pp: [-3, .3, 21] },
    { u: .74, p: [-3, .2, 10.5], t: [4.5, 3.3, 0], fov: 46, blur: 2, key: [-6, 10, 10], ki: 3.4, ka: 1, rim: .35, red: .5, env: .5, bloom: .75, pk: 1.25 },
    { u: .93, p: [20.5, 2.6, 5.2], t: [25, .6, .8], fov: 44, blur: 5, key: [-4, 8, 8], ki: 3.4, ka: 1, rim: .35, red: .4, env: .5, bloom: .6 }];
}

/* 9. The climb. One disc is one billion dollars a year at the speed of that month. */
export const RATE = [['Jan 2025', 1, 0], ['Aug 2025', 5, 7], ['Oct 2025', 7, 9], ['Feb 2026', 14, 13], ['May 2026', 47, 16], ['Oct 2026', 81, 21]];
class Climb {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -18; this.out = 20; const h = this.h = .118, r = .56, tot = RATE.reduce((a, b) => a + b[1], 0), R = rnd(12);
    const pr = [[0, 0], [r - .03, 0], [r, .012], [r + .004, .05], [r, h - .024], [r - .03, h - .012], [.13, h - .012], [.12, h - .03], [0, h - .03]].map(p => new THREE.Vector2(...p));
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: 1, envMapIntensity: 1.25 }); const im = this.im = new THREE.InstancedMesh(new THREE.LatheGeometry(pr, W.hi ? 48 : 28), m, tot); this.it = []; let k = 0; const c1 = new THREE.Color(0x6d6a68), c2 = new THREE.Color(0xb9812f);
    this.X = RATE.map(q => -6.8 + q[2] * .66); RATE.forEach(([, n], j) => { for (let i = 0; i < n; i++) { this.it.push([this.X[j] + (R() - .5) * .035, -4 + i * h, (R() - .5) * .035, R() * TAU, j, i]); im.setColorAt(k++, (i + 1) % 10 === 0 ? c2 : c1.clone().multiplyScalar(.75 + R() * .3)); } });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), leatherMat(A, { color: 0x100e0d, rep: 1, bump: .8, env: .5, fade: 9 })), u = fl.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 26, u.getY(i) * 15); fl.rotation.x = -1.5708; fl.position.y = -4; fl.receiveShadow = true; g.add(fl);
    this.th = new Threads(1, 420, { radius: .06, radial: 14, fuzz: W.hi ? 1600 : 300 }); const pts = [V(-18, 0, 0), V(-13.5, -1.2, 0), V(-9.5, -3.5, .1)]; RATE.forEach(([, n], j) => pts.push(V(this.X[j], -4 + n * h + .06, 0))); const L = pts[pts.length - 1]; pts.push(V(L.x + 2.6, L.y - 1.2, 0), V(L.x + 6, 2.2, 0), V(16.4, .4, 0), V(20, 0, 0));
    const cv = this.cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); this.th.set(0, (t, o) => cv.getPoint(t, o), .058); g.add(this.th.group); this.kk = -1; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler();
    this.labels = RATE.map(([d, n], j) => ({ p: V(this.X[j], -4 + n * h + .55, 0), h: `<b>$${n}bn</b> ${d}`, on: t => t > .16 + j * .07 && t < .9, small: j > 0 && j < 3 }));
  }
  update(t, T, dt, W) { const k = ss(.04, .62, t) * 1.12; if (Math.abs(k - this.kk) > 1e-4) { this.kk = k; this.it.forEach(([x, y, z, a, j, i], q) => { const s = j / 6 * .72 + (i / RATE[j][1]) * .22, f = clamp((k - s) / .1), d = (1 - sm(f)) * 5; this.E.set((1 - f) * .5, a, (1 - f) * .35); this.Q.setFromEuler(this.E); const c = f > 0 ? 1 : 0; this.M.compose(V(x, y + d, z), this.Q, V(c, c, c)); this.im.setMatrixAt(q, this.M); }); this.im.instanceMatrix.needsUpdate = true; } this.th.u.uCut.value.set(-1, lerp(.12, 1.01, ss(.06, .7, t))); }
  static keys = [
    { u: .06, p: [-11, -1.6, 6.4], t: [-6.8, -3.2, 0], fov: 38, blur: 5, key: [-5, 9, 6], ki: 6, ka: .9, rim: .16, rc: 0xffd2b0, red: .3, env: 1 },
    { u: .3, p: [-6.6, -1.4, 9], t: [-2.6, -2.9, 0], fov: 38, blur: 4, key: [-5, 9, 6], ki: 6, ka: .9, rim: .16, rc: 0xffd2b0, red: .3, env: 1, sx: .04 },
    { u: .6, p: [-5.4, .4, 16.2], t: [.6, .5, 0], fov: 42, blur: 2, key: [-6, 11, 9], ki: 6, ka: 1, rim: .16, rc: 0xffd2b0, red: .3, env: 1, pk: 1.95, pt: [2.6, .9, 0], pp: [-3.4, .8, 16.2] },
    { u: .76, p: [-4.6, .9, 15.8], t: [.6, .5, 0], fov: 42, blur: 2, key: [-6, 11, 9], ki: 6, ka: 1, rim: .16, rc: 0xffd2b0, red: .3, env: 1, pk: 1.95, pt: [2.6, .9, 0], pp: [-3.4, .8, 16.2] },
    { u: .87, p: [3.4, 6.6, 9.4], t: [6.6, 4.4, 0], fov: 40, blur: 5, key: [-6, 8, 7], ki: 6, ka: 1, rim: .16, rc: 0xffd2b0, red: .3, env: 1, pk: 1.3 },
    { u: .95, p: [14.6, 1.8, 4.4], t: [16.6, .6, 0], fov: 42, blur: 6, key: [-4, 7, 5], ki: 3.6, ka: 1, rim: .16, rc: 0xffd2b0, env: .5 }];
}

/* 10. The knot. Every loop is a real objection. */
class Knot {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -20; this.out = 20; this.rot = new THREE.Group(); g.add(this.rot); this.hi = W.hi;
    const K = 9, core = (s, o) => { const a = s * TAU * 3 + .5, b = s * TAU * 7 - 1.571, r = 1.7 + .74 * Math.cos(b) + .07 * Math.sin(a * 1.7 + 1); o.set(1.05 * Math.sin(b) + .10 * Math.sin(a * 2.3), Math.sin(a) * r, Math.cos(a) * r); return o; };
    const pts = [V(-20, 0, 0), V(-14, 0, 0), V(-8, .05, 0), V(-4.2, -.1, .2), V(-2.4, .25, .9)]; const n = 240; for (let i = 2; i < n - 5; i++) pts.push(core(i / n, V())); pts.push(V(2.5, .2, -.6), V(4.4, .1, -.1), V(8, -.05, 0), V(14, 0, 0), V(20, 0, 0));
    this.cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); this.th = new Threads(1, W.hi ? 1500 : 800, { radius: .2, radial: W.hi ? 18 : 10, fuzz: W.hi ? 5200 : 900 });
    this.cv.arcLengthDivisions = 1200; this.th.set(0, (t, o) => this.cv.getPointAt(t, o), t => lerp(.04, .2, ss(.02, .15, t) * ss(.98, .85, t))); this.rot.add(this.th.group); if (this.th.fuzz) this.th.fuzz.material.uniforms.uA.value = .2;
    this.spots = [.2, .3, .4, .5, .6, .7, .8]; this.pins = new THREE.Group(); this.spots.forEach(s => { const q = this.cv.getPointAt(s), pin = new THREE.Mesh(new THREE.TorusGeometry(.25, .04, 12, 40), brass()); pin.position.copy(q); pin.lookAt(q.clone().add(this.cv.getTangentAt(s))); pin.castShadow = true; this.pins.add(pin); }); this.rot.add(this.pins);
    this.d = dust(600, [30, 14, 18], 1, 13); g.add(this.d); this.a = 0; this.sel = 0; this.drag = 0; this.pl = 0;
  }
  aim(i) { this.sel = i; const q = this.cv.getPointAt(this.spots[i]); this.to = -Math.atan2(q.y, q.z) + Math.PI * 0 ; this.to = Math.atan2(q.y, q.z); this.drag = 0; }
  update(t, T, dt, W) { if (this.to === undefined) this.aim(0); const goal = this.to + this.drag + Math.sin(T * .25) * .12; let d = goal - this.a; if (!this.drag) d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; this.a += d * (W.f.snap ? 1 : 1 - Math.exp(-dt * 3.2)); this.rot.rotation.x = this.a; const s = this.spots[this.sel]; this.pl += (s - this.pl) * (W.f.snap ? 1 : 1 - Math.exp(-dt * 4)); this.th.u.uPulse.value.set(this.pl,   .0065, .30 + .12 * Math.sin(T * 2.4), 0); this.pins.children.forEach((p, i) => { const k = i === this.sel ? 1.35 : 1; p.scale.lerp(V(k, k, k), .12); }); this.d.tick(T, W.PH); }
  static keys = [
    { u: .06, p: [-9.5, 1.6, 7], t: [-3.4, 0, 0], fov: 38, blur: 5, key: [-5, 8, 5], ki: 4, ka: .8, rim: .9, red: .12, env: .5, bloom: .35 },
    { u: .3, p: [-6.6, 2.0, 7.6], t: [0, 0, 0], fov: 36, blur: 5, key: [-6, 8, 4], ki: 3.3, ka: .7, rim: .9, red: .12, env: .5, bloom: .35, sx: .17, pk: 1.45, sy: .2 },
    { u: .82, p: [-4.4, 1.5, 8.6], t: [0, 0, 0], fov: 36, blur: 5, key: [-6, 8, 4], ki: 3.3, ka: .7, rim: .9, red: .12, env: .5, bloom: .35, sx: .17, pk: 1.45, sy: .2 },
    { u: .96, p: [9, .5, 3.6], t: [11.5, 0, 0], fov: 42, blur: 7, key: [-4, 6, 5], ki: 3.6, ka: .8, rim: .6, env: .5 }];
}

/* 11. Hope and fear, wound around each other. */
class Helix {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -20; this.out = 20; this.s = new Threads(2, 520, { radius: .13, radial: 16, fuzz: W.hi ? 1900 : 400 }); this.s.setColor(1, BONE); g.add(this.s.group); this.n = 46;
    this.r = new Threads(this.n * 2, 6, { radius: .038, radial: 8, shadow: true }); for (let i = 0; i < this.n; i++) { this.r.setColor(i * 2, RED); this.r.setColor(i * 2 + 1, BONE.clone().multiplyScalar(.9)); } g.add(this.r.group); this.d = dust(700, [36, 12, 16], 1, 15); g.add(this.d);
  }
  update(t, T, dt, W) {
    const w = T * .16 + t * 2.2 + W.pt.x * .5, R = x => 1.45 * ss(17.5, 10, Math.abs(x)), an = x => x * .62 + w; this.s.set(0, (q, o) => { const x = lerp(-20, 20, q), r = R(x); o.set(x, Math.cos(an(x)) * r, Math.sin(an(x)) * r); }, q => lerp(.04, .135, ss(0, .2, q) * ss(1, .8, q))); this.s.set(1, (q, o) => { const x = lerp(-20, 20, q), r = R(x) + .001; o.set(x, -Math.cos(an(x)) * r, -Math.sin(an(x)) * r); }, q => lerp(.0, .135, ss(.04, .2, q) * ss(.96, .8, q)));
    for (let i = 0; i < this.n; i++) { const x = lerp(-11.5, 11.5, i / (this.n - 1)), r = R(x), c = Math.cos(an(x)), s = Math.sin(an(x)); this.r.set(i * 2, (q, o) => o.set(x, c * r * (1 - q * .96), s * r * (1 - q * .96)), .036); this.r.set(i * 2 + 1, (q, o) => o.set(x, -c * r * (1 - q * .96), -s * r * (1 - q * .96)), .036); } this.d.tick(T, W.PH);
  }
  static keys = [
    { u: .08, p: [-10, 1.6, 7.6], t: [-5.5, 0, 0], fov: 38, blur: 6, key: [-5, 7, 6], ki: 3.8, ka: .9, rim: 1.1, red: .3, env: .55 },
    { u: .5, p: [-3.4, .8, 9.4], t: [0, 0, 0], fov: 38, blur: 6, key: [-5, 7, 6], ki: 3.8, ka: .9, rim: 1.1, red: .3, env: .55, sx: .0, foc: 8.4, pk: 1.25 },
    { u: .86, p: [8.6, .5, 5.2], t: [11.5, 0, 0], fov: 40, blur: 7, key: [-5, 7, 6], ki: 3.8, ka: .9, rim: 1.1, red: .3, env: .55 }];
}

/* 12. The last stitch. Holes are punched ahead, and nobody has sewn them. */
class Last {
  constructor(A, W) {
    const g = this.group = new THREE.Group(); this.inn = -18; this.out = 99; const base = new THREE.Mesh(new THREE.PlaneGeometry(50, 26), leatherMat(A, { color: 0x14110f, rep: 1 })), p = base.geometry.attributes.position, u = base.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * .42, p.getY(i) * .42); base.position.x = 12.4; base.receiveShadow = true; g.add(base);
    const st = [], ho = [], S = .36, y = x => .0 + Math.sin(x * .16) * .35; for (let x = -11.7; x < -.01; x += S) st.push([[x, y(x)], [Math.min(0, x + S), y(Math.min(0, x + S))], .004]); for (let x = -11.7; x < 34; x += S) ho.push([x, y(x), .004]); g.add(stitches(st, { r: .052 })); g.add(holes(ho, .13));
    const gl = new THREE.LineBasicMaterial({ color: 0, transparent: true, opacity: .55 }); for (const d of [.42, -.42]) { const q = []; for (let x = -12.5; x < 36; x += .5) q.push(V(x, y(x) + d, .004)); g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q), gl)); }
    const a = new Threads(1, 120, { radius: .046, radial: 12, fuzz: 300 }); const c1 = new THREE.CatmullRomCurve3([V(-18, 0, 0), V(-15, .1, .1), V(-13, -.35, .12), V(-12.1, -.32, .16), V(-11.7, y(-11.7), .03)]); a.set(0, (t, o) => c1.getPoint(t, o)); g.add(a.group);
    const nd = this.nd = needle(1.9, .032), e = nd.userData.eye; nd.position.set(3.9, -1.35, .06); nd.rotation.z = Math.PI + .32; const ey = V(3.9 + Math.cos(Math.PI + .32) * e, -1.35 + Math.sin(Math.PI + .32) * e, .07); g.add(nd);
    const b = new Threads(1, 220, { radius: .046, radial: 12, fuzz: 700 }); const c2 = new THREE.CatmullRomCurve3([V(0, 0, -.02), V(.05, -.02, .12), V(.55, -.5, .1), V(1.3, -.75, .05), V(1.5, -1.6, .05), V(.7, -2.2, .05), V(.2, -1.95, .06), V(.9, -1.75, .10), V(1.6, -1.95, .06), ey.clone().add(V(-.3, -.12, .0)), ey, ey.clone().add(V(-.25, .16, -.01)), ey.clone().add(V(-.75, .12, -.02))]); b.set(0, (t, o) => c2.getPoint(t, o)); g.add(b.group);
  }
  update() { }
  static keys = [
    { u: .04, p: [-8, -2.6, 3.6], t: [-5.6, -.4, 0], fov: 40, blur: 7, key: [-6, 5, 4], ki: 5, ka: .9, rim: .3, red: .15, env: .55 },
    { u: .42, p: [.2, -4.2, 5.0], t: [1.9, -.45, 0], fov: 38, blur: 7, key: [-5, 5, 3.4], ki: 5.4, ka: .8, rim: .3, red: .15, env: .6, pk: 1.3 },
    { u: 1, p: [2.2, -4.7, 4.6], t: [4.9, .05, 0], fov: 40, blur: 6, key: [-5, 6, 3.4], ki: 5.4, ka: .8, rim: .3, red: .15, env: .55, pk: 1.15 }];
}
export const STATIONS = [null, null, Gap, Retina, Wave, Beads, Split, Held, Bridge, Climb, Knot, Helix, Last];
