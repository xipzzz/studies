// Leather: the stitched name, the craftsman's tools, and the last row of holes.
import * as THREE from '../lib/three.module.min.js';
import { Threads, RED, BONE, rnd } from './thread.js';
import { clamp, lerp, ss } from './kit.js';

let _leather;
export function leatherMat(A, { color = 0x15110f, rep = .42, bump = 1, rough = 1, env = .55, fade = 0 } = {}) {
  const t = k => { const x = A.tex[k].clone(); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rep, rep); x.needsUpdate = true; return x; };
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, normalMap: t('grain-n'), normalScale: new THREE.Vector2(bump, bump), roughnessMap: t('grain-orm'), aoMap: t('grain-orm'), envMapIntensity: env });
  m.aoMap.channel = 0;
  if (fade) m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl=position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFl;').replace('#include <opaque_fragment>', `outgoingLight*=exp(-dot(vFl*vec2(.75,1.),vFl*vec2(.75,1.))/${(fade * fade).toFixed(1)});\n#include <opaque_fragment>`); };
  return m;
}
export const steel = (c = 0xb9bcc2, r = .24) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r, envMapIntensity: 1.5 });
export const brass = () => new THREE.MeshStandardMaterial({ color: 0xb98a45, metalness: 1, roughness: .3, envMapIntensity: 1.3 });

export function needle(len = 2.2, r = .034) {
  const g = new THREE.Group(), pts = [[0, 0], [.35, .06], [.7, .4], [.92, 1], [1, .92]].map(([t, k]) => new THREE.Vector2(k * r + .0005, t * len * .5));
  const a = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), steel(0xd5d8dd, .16)); a.scale.y = 1.55; a.rotation.z = -Math.PI / 2; g.add(a); // tip at 0, body toward +x
  const sh = new THREE.Shape(); const e = len * .24, w = r * 1.25; sh.absellipse(0, 0, e / 2, w, 0, 6.283); const h = new THREE.Path(); h.absellipse(-e * .02, 0, e * .34, w * .42, 0, 6.283); sh.holes.push(h);
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: r * .7, bevelEnabled: true, bevelSize: r * .25, bevelThickness: r * .25, bevelSegments: 2, curveSegments: 20 }), steel(0xd5d8dd, .2));
  b.position.set(len * .775 + e * .40, 0, -r * .35); g.add(b); g.traverse(o => { o.castShadow = true; }); g.userData.eye = len * .775 + e * .40; return g;
}
// one stitch: a short bent piece of the same twisted thread, instanced
export function stitches(list, { r = .046, h = .06, slant = .1, dip = .06 } = {}) {
  const n = 18, rad = 9, pos = [], nor = [], uv = [], idx = [];
  const C = t => new THREE.Vector3(t - .5, Math.pow(Math.sin(Math.PI * clamp(t, .0001, .9999)), .55) * h - dip * (1 - Math.pow(Math.sin(Math.PI * clamp(t, .0001, .9999)), .35)), 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = C(t), T = C(Math.min(1, t + .01)).sub(C(Math.max(0, t - .01))).normalize(), N = new THREE.Vector3(-T.y, T.x, 0);
    for (let j = 0; j <= rad; j++) { const a = j / rad * 6.2832, ca = Math.cos(a), sa = Math.sin(a), R = r * (.62 + .5 * Math.pow(Math.sin(Math.PI * t), .5)); pos.push(c.x, c.y + N.y * ca * R, sa * R); nor.push(N.x * ca, N.y * ca, sa); uv.push(t, a); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ color: RED, roughness: .52, envMapIntensity: .9 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;varying vec3 vTg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;vTg=normalize(normalMatrix*mat3(instanceMatrix)*vec3(1.,0.,0.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;varying vec3 vTg;float hh(float n){return fract(sin(n)*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*157.;return mix(mix(hh(n),hh(n+1.),f.x),mix(hh(n+157.),hh(n+158.),f.x),f.y);}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat ph=vQ.y*1.5-vQ.x*9.;float pf=1.-smoothstep(.3,1.2,fwidth(ph));float ply=abs(sin(ph));float fb=nn(vec2(ph*7.,vQ.x*5.));float ends=smoothstep(0.,.16,vQ.x)*(1.-smoothstep(.84,1.,vQ.x));diffuseColor.rgb*=mix(.62,mix(.12,1.15,pow(ply,.6))*(.7+.6*fb),pf)*mix(.18,1.,ends);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{vec3 T=normalize(vTg-normal*dot(vTg,normal));vec3 G=normalize(cross(normal,T)-T*.75);normal=normalize(normal-G*(cos(ph)*sign(sin(ph))*.9+(fb-.5)*.6)*pf);}');
  };
  const N = list.length, im = new THREE.InstancedMesh(g, m, N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), X = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(), B = new THREE.Matrix4();
  list.forEach(([a, b, z], i) => { // local x along the seam, y up out of the leather
    X.set(b[0] - a[0], b[1] - a[1], 0); const L = X.length(); X.normalize(); X.applyAxisAngle(Z, slant); Y.crossVectors(Z, X);
    B.makeBasis(X, Z, Y.negate()); q.setFromRotationMatrix(B); M.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z), q, new THREE.Vector3(L * .86, 1, 1)); im.setMatrixAt(i, M);
  });
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
}
export function holes(list, r = .05) { // soft dark dents where the awl went in
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float d=length(v);float a=(1.-smoothstep(.3,1.,d));float c=(1.-smoothstep(.38,.5,d));float e=smoothstep(.36,.54,d)*(1.-smoothstep(.6,.95,d))*max(0.,dot(normalize(v+1e-4),vec2(.62,-.78)));gl_FragColor=vec4(vec3(.42,.32,.24)*e*.55,max(max(a*.6,c*.98),e*.8));}' });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), m, list.length), M = new THREE.Matrix4();
  list.forEach((p, i) => { M.makeScale(r, r, r); M.setPosition(p[0], p[1], p[2] + .002); im.setMatrixAt(i, M); }); im.frustumCulled = false; return im;
}
export function spool() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: .5, envMapIntensity: .8 });
  wood.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat rg=length(vP.xz*vec2(1.,1.3)+vec2(.3,.1));float w=.5+.5*sin(rg*46.+sin(vP.x*7.+vP.y*3.)*1.3);diffuseColor.rgb*=.62+.6*w*w;'); };
  const P = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
  const fl = P([[.13, 0], [.7, 0], [.76, .03], [.78, .08], [.76, .13], [.7, .16], [.42, .2], [.34, .26], [.13, .26]]);
  const a = new THREE.Mesh(new THREE.LatheGeometry(fl, 48), wood); a.position.y = -.8; g.add(a);
  const b = a.clone(); b.rotation.x = Math.PI; b.position.y = .8; g.add(b);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 1.62, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0, side: THREE.BackSide })); g.add(hole);
  const n = 1500, tw = new Threads(1, n, { radius: .034, radial: 7 }), turns = 46;
  tw.set(0, (t, o) => { const layer = Math.sin(t * Math.PI * 3), th = t * turns * 6.2832; const R = .60 + .012 * Math.sin(th * .37) + t * .02; o.set(Math.cos(th) * R, clamp((((t * 3) % 1) * 2 - 1) * (Math.floor(t * 3) % 2 ? -1 : 1), -1, 1) * .53, Math.sin(th) * R); });
  g.add(tw.group);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.585, .585, 1.12, 40), new THREE.MeshStandardMaterial({ color: 0x4a0706, roughness: .9 })); g.add(core);
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); hole.castShadow = false; return g;
}
export function awl() {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x4b2a17, roughness: .34, envMapIntensity: 1 });
  const L = a => new THREE.LatheGeometry(a.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const h = new THREE.Mesh(L([[0, 2.0], [.16, 1.98], [.3, 1.86], [.36, 1.62], [.34, 1.3], [.25, .95], [.19, .62], [.2, .4], [.23, .28], [.2, .2]]), wood); g.add(h);
  const f = new THREE.Mesh(L([[.21, .3], [.225, .26], [.225, .02], [.2, -.02], [.09, -.05]]), brass()); g.add(f);
  const s = new THREE.Mesh(L([[.075, 0], [.07, -.5], [.055, -1.1], [.02, -1.75], [0, -1.9]]), steel()); g.add(s);
  g.traverse(o => { o.castShadow = o.receiveShadow = true; }); return g;
}

export class LeatherStation {
  constructor(A) {
    const g = this.group = new THREE.Group(), R = rnd(3), D = A.letters;
    const base = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), leatherMat(A, { color: 0x12100f, rep: 1 })); // uv scaled below
    const uvw = m => { const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * .40, p.getY(i) * .40); };
    uvw(base); base.position.x = -6; base.receiveShadow = true; g.add(base);
    // cut and bevelled letters, sewn on
    const lm = leatherMat(A, { color: 0x2b211c, rep: 1, bump: .7, env: 1.1 }), edge = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: .5, envMapIntensity: .9 });
    const st = [], ho = [], z = .17; this.letters = [];
    for (const L of D.letters) {
      let sh, hs = []; const big = L.areas.reduce((m, a, i) => Math.abs(a) > Math.abs(L.areas[m]) ? i : m, 0);
      L.contours.forEach((c, i) => { const v = c.map(p => new THREE.Vector2(p[0], p[1])); if (i === big) sh = new THREE.Shape(v); else hs.push(new THREE.Path(v)); }); sh.holes = hs;
      const geo = new THREE.ExtrudeGeometry(sh, { depth: .105, bevelEnabled: true, bevelThickness: .055, bevelSize: .05, bevelOffset: -.02, bevelSegments: 4, curveSegments: 4 });
      const u = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * .52 + .3, p.getY(i) * .52 + .1);
      const m = new THREE.Mesh(geo, [lm, edge]); m.castShadow = m.receiveShadow = true; g.add(m); this.letters.push(m);
      for (const c of L.stitch) for (let i = 0; i < c.length; i++) { st.push([c[i], c[(i + 1) % c.length], z]); ho.push([c[i][0], c[i][1], z - .012]); }
    }
    this.stitch = stitches(st); g.add(this.stitch); g.add(holes(ho, .062)); this.n = st.length; this.list = st; this.lay = st.map((_, i) => i);
    // faint pressed guide lines
    const gl = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: .5 });
    for (const y of [D.h / 2 + .34, -D.h / 2 - .34]) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-30, y, .004), new THREE.Vector3(17, y, .004)]), gl));
    // tools of the trade, left of the word
    const sp = spool(); sp.position.set(-10.2, .75, .82); sp.rotation.set(1.571, 0, .0); sp.rotateY(.4); g.add(sp); this.spool = sp;
    const sp2 = spool(); sp2.scale.setScalar(.8); sp2.position.set(-11.75, -2.05, .62); sp2.rotation.set(0, 0, 1.15); g.add(sp2);
    const aw = awl(); aw.position.set(-8.9, -2.9, .34); aw.rotation.z = -1.86; g.add(aw);
    const nd = needle(2.0, .03); nd.position.set(-13.6, 1.2, .05); nd.rotation.z = .5; g.add(nd);
    // offcuts and an edge that has been sewn
    const strip = (w, h, x, y, r, zz, c) => { const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2 + .1); s.quadraticCurveTo(w / 2 + .12, 0, w / 2, h / 2); s.lineTo(-w / 2, h / 2 - .06); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: .09, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3 }); const u = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * .5, p.getY(i) * .5);
      const q = new THREE.Group(), m = new THREE.Mesh(geo, [leatherMat(A, { color: c, rep: 1, env: .7 }), edge]); m.castShadow = m.receiveShadow = true; q.add(m);
      const l = []; for (let i = 0; i < (w - .3) / .19; i++) l.push([[-w / 2 + .15 + i * .19, h / 2 - .2], [-w / 2 + .15 + (i + 1) * .19, h / 2 - .2], .125]); q.add(stitches(l)); q.add(holes(l.map(a => [a[0][0], a[0][1], .118]), .055)); q.position.set(x, y, zz); q.rotation.z = r; g.add(q); };
    strip(4.6, 1.1, -13.2, 3.1, .12, .01, 0x3b1d12); strip(3.6, .8, -9.7, 3.5, -.08, .015, 0x191412); strip(5, 1.3, -14.4, -4.6, -.1, .01, 0x241813);
    // rivets
    const rv = new THREE.InstancedMesh(new THREE.SphereGeometry(.11, 20, 10, 0, 6.3, 0, 1.4), brass(), 9), M = new THREE.Matrix4();
    for (let i = 0; i < 9; i++) { M.makeRotationX(1.571); M.setPosition(-8.4 - R() * 1.2, -1.1 - R() * 1.1 + i * .02, 0); rv.setMatrixAt(i, M); } rv.castShadow = true; g.add(rv);
    // thread from the spool to the first letter, and from the last letter out
    const first = st[0][0], last = st[st.length - 1][1]; this.last = last;
    const a = new Threads(1, 260, { radius: .046, radial: 12, fuzz: 700 });
    const cv = new THREE.CatmullRomCurve3([[-9.62, .9, 1.2], [-9.1, 1.4, .7], [-8.6, 1.2, .14], [-8.1, .3, .05], [-7.95, -.7, .05], [-7.5, -1.35, .06], [first[0] - .5, first[1] - .25, .16], [first[0] - .12, first[1] - .03, .23], [first[0], first[1], .19], [first[0] + .02, first[1] + .01, .08]].map(p => new THREE.Vector3(...p)));
    a.set(0, (t, o) => cv.getPoint(t, o)); g.add(a.group);
    const b = this.out = new Threads(1, 420, { radius: .046, radial: 12, fuzz: 1100 });
    const cw = this.outCurve = new THREE.CatmullRomCurve3([[last[0], last[1], .1], [last[0] + .05, last[1] - .02, .24], [last[0] + .5, last[1] - .25, .26], [7.5, -.95, .06], [8.6, -.5, .05], [10, .1, .05], [12, .12, .06], [14.6, 0, .1], [17.2, -.1, .3], [20, 0, 0]].map(p => new THREE.Vector3(...p)));
    b.set(0, (t, o) => cw.getPoint(t, o)); g.add(b.group);
    this.needle = needle(1.9, .032); g.add(this.needle);
    this.exit = 20;
  }
  // k: how much of the name is sewn, 0..1
  sew(k, fly) {
    const n = Math.floor(clamp(k) * this.n); this.stitch.count = Math.max(1, n);
    const nd = this.needle; nd.visible = fly < 1;
    if (k < 1) { const s = this.list[Math.min(this.n - 1, n)], f = clamp(k) * this.n - n, a = s[0], b = s[1], an = Math.atan2(b[1] - a[1], b[0] - a[0]);
      nd.position.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f), .24 + Math.abs(Math.sin(f * 3.14)) * .34); nd.rotation.set(0, 0, 0); nd.rotateZ(an + 3.14159); nd.rotateY(.55); this.out.u.uCut.value.y = -1; }
    else { const p = this.outCurve.getPoint(clamp(fly)), q = this.outCurve.getPoint(clamp(fly + .02)); this.out.u.uCut.value.y = clamp(fly) + .001; nd.position.copy(p); nd.position.z += .05; nd.rotation.set(0, 0, Math.atan2(q.y - p.y, q.x - p.x) + 3.14159); nd.translateX(-nd.userData.eye); }
  }
  update(t) { this.spool.rotation.y; }
}
LeatherStation.keys0 = [
  { u: 0, p: [.4, -4.6, 14.6], t: [0, -.35, 0], fov: 38, blur: 3.2, key: [-10, 9, 6.5], ki: 6.5, ka: .72, rim: .35, red: .15, env: .55, pk: 1.62, roll: 1.5708, pp: [-.2, -1.5, 19], pt: [-.2, 0, 0] },
  { u: .55, p: [-2.6, -3.6, 9.5], t: [-3.4, -.2, 0], fov: 36, blur: 7, key: [-8, 4, 4], ki: 5.2, ka: .8, rim: .35, red: .15, env: .55, roll: 0 },
];
LeatherStation.keys1 = [
  { u: .02, p: [-9.6, -4.6, 9], t: [-10.6, -.4, .3], fov: 36, blur: 6, key: [-6, 5, 5.5], ki: 5, ka: .9, rim: .5, red: .2, env: .8, sx: .16 },
  { u: .5, p: [-8.2, -4.4, 6.4], t: [-9.9, -.6, .4], fov: 36, blur: 7, key: [-6, 5, 5.5], ki: 5, ka: .9, rim: .5, red: .2, env: .8, sx: .18 },
  { u: .72, p: [-5.9, -2.3, 2.6], t: [-5.2, -.4, .1], fov: 38, blur: 9, key: [-5, 3, 3], ki: 5, ka: .9, rim: .4, env: .6 },
  { u: .9, p: [5.4, -2.0, 2.2], t: [6.6, -.6, .1], fov: 40, blur: 9, key: [-5, 3, 3], ki: 4.6, ka: .9, rim: .4, env: .6 },
];
