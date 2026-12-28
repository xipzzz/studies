// The red thread. One tube material that reads its centre line from a small data texture,
// so any curve (a stitch, a rope strand, a bridge cable, a knot) is the same three ply thread.
import * as THREE from '../lib/three.module.min.js';

const VERT_PARS = `
uniform highp sampler2D uCurve; uniform float uTime,uBeatV;
attribute float aRow; attribute vec3 aColor; attribute vec2 aSpan;
varying float vA,vL,vR,vS; varying vec3 vT,vCol; varying vec2 vSpan;
vec4 cAt(int i,int r){ return texelFetch(uCurve,ivec2(clamp(i,0,SEGS-1),r),0); }
`;
const VERT_MAIN = `
int si=int(position.x+.5); int row=int(aRow+.5);
vec4 cP=cAt(si,row*2), cN=cAt(si,row*2+1);
vec3 pT=normalize(cAt(si+1,row*2).xyz-cAt(si-1,row*2).xyz+vec3(1e-7,0.,0.));
vec3 nN=normalize(cN.xyz-pT*dot(cN.xyz,pT)); vec3 bN=cross(pT,nN);
float ang=position.y; vec3 rd=cos(ang)*nN+sin(ang)*bN;
vA=ang; vL=cN.w; vR=cP.w; vS=position.x/float(SEGS-1); vCol=aColor; vSpan=aSpan;
`;

export function threadMaterial(segs, { ply = 3, twist = .62, rough = .56, env = 1, glow = 0, metal = 0, fibre = 1 } = {}) {
  const u = {
    uCurve: { value: null }, uTime: { value: 0 }, uBeatV: { value: 0 }, uPly: { value: ply }, uTwist: { value: twist }, uFibre: { value: fibre },
    uGlow: { value: glow }, uPulse: { value: new THREE.Vector4(0, 0, 0, 0) }, uFade: { value: 1 }, uCut: { value: new THREE.Vector2(-1, 2) }
  };
  const patch = (m, depth) => {
    m.defines = Object.assign(m.defines || {}, { SEGS: segs });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS)
        .replace('#include <begin_vertex>', (depth ? VERT_MAIN : '') + 'vec3 transformed=cP.xyz+rd*cP.w;');
      if (depth) {
        s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS; varying vec2 vSpan; uniform vec2 uCut;')
          .replace('#include <clipping_planes_fragment>', 'if(vS<max(vSpan.x,uCut.x)||vS>min(vSpan.y,uCut.y)) discard;');
        return;
      }
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', VERT_MAIN + 'vec3 objectNormal=rd; vT=normalize(normalMatrix*pT);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vA,vL,vR,vS; varying vec3 vT,vCol; varying vec2 vSpan;
uniform float uPly,uTwist,uGlow,uFade,uTime,uFibre; uniform vec4 uPulse; uniform vec2 uCut; float plyH,plyF;
float h1(float n){return fract(sin(n)*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*157.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+157.),h1(n+158.),f.x),f.y);}
`)
        .replace('#include <clipping_planes_fragment>', 'if(vS<max(vSpan.x,uCut.x)||vS>min(vSpan.y,uCut.y)) discard;')
        .replace('#include <color_fragment>', `#include <color_fragment>
  float lr=vL/max(vR,1e-4); float ph=(vA*uPly-lr*uTwist*uPly)*.5;
  float fw=fwidth(ph); plyF=1.-smoothstep(.35,1.3,fw);
  plyH=abs(sin(ph)); float fib=n2(vec2(ph*7.,lr*.55)), fib2=n2(vec2(ph*19.,lr*1.3+7.));
  float tone=mix(.66,mix(.10,1.12,pow(plyH,.62)),plyF)*mix(1.,.72+.56*fib,uFibre*plyF);
  diffuseColor.rgb*=vCol*tone; diffuseColor.rgb+=vCol*vCol*pow(fib2,6.)*.35*plyF*uFibre;`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
  { vec3 T=normalize(vT-normal*dot(vT,normal)); vec3 C=cross(normal,T);
    vec3 G=normalize(C*1.-T*uTwist); float k=cos(ph)*sign(sin(ph))*.95*plyF; k+=(fib-.5)*.55*plyF*uFibre;
    normal=normalize(normal-G*k); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(fib-.5)*.3*uFibre,.08,1.);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.); totalEmissiveRadiance+=vCol*pow(1.-nv,3.)*.05*uFade;
    float pd=(vS-uPulse.x)/max(uPulse.y,1e-4); totalEmissiveRadiance+=(vCol*1.9+.015)*exp(-pd*pd)*uPulse.z; totalEmissiveRadiance+=vCol*uGlow*tone; }`)
        .replace('#include <opaque_fragment>', 'outgoingLight=any(isnan(outgoingLight))?vec3(0.):clamp(outgoingLight*uFade,0.,5.);\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'thread' + segs + (depth ? 'd' : '');
    return m;
  };
  const mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: metal, envMapIntensity: env }), false);
  const dep = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true);
  mat.u = u; return { mat, dep, u };
}

export const RED = new THREE.Color(0xc4100f), BONE = new THREE.Color(0xcfc4b4), GRAPH = new THREE.Color(0x26262a);
const _t = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _ax = new THREE.Vector3();

export class Threads {
  constructor(count, segs, { radial = 10, radius = .05, color = RED, shadow = true, fuzz = 0, ...opt } = {}) {
    this.count = count; this.segs = segs; this.radius = radius;
    this.data = new Float32Array(segs * count * 2 * 4);
    this.tex = new THREE.DataTexture(this.data, segs, count * 2, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    const g = this.geo = new THREE.InstancedBufferGeometry(), pos = [], idx = [];
    for (let i = 0; i < segs; i++) for (let j = 0; j <= radial; j++) pos.push(i, j / radial * Math.PI * 2, 0);
    for (let i = 0; i < segs - 1; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = count;
    this.row = new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    this.span = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2);
    for (let i = 0; i < count; i++) { this.setColor(i, color); this.setSpan(i, 0, 1); }
    g.setAttribute('aRow', this.row); g.setAttribute('aColor', this.col); g.setAttribute('aSpan', this.span);
    const { mat, dep, u } = threadMaterial(segs, opt); u.uCurve.value = this.tex; this.u = u; this.mat = mat;
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.customDepthMaterial = dep;
    this.mesh.castShadow = this.mesh.receiveShadow = shadow;
    this.group = new THREE.Group(); this.group.add(this.mesh);
    if (fuzz) this.addFuzz(fuzz);
  }
  setColor(i, c) { this.col.setXYZ(i, c.r, c.g, c.b); this.col.needsUpdate = true; }
  setSpan(i, a, b) { this.span.setXY(i, a, b); this.span.needsUpdate = true; }
  // fn(t, out, i) writes a point; r may be a number or fn(t)
  set(i, fn, r = this.radius) {
    const { segs, data } = this, o = i * segs * 8, n = segs - 1; let L = 0;
    for (let k = 0; k < segs; k++) {
      const t = k / n; fn(t, _t, i); const p = o + k * 4;
      if (k) L += Math.hypot(_t.x - data[p - 4], _t.y - data[p - 3], _t.z - data[p - 2]);
      data[p] = _t.x; data[p + 1] = _t.y; data[p + 2] = _t.z; data[p + 3] = typeof r === 'number' ? r : r(t, i);
      data[p + segs * 4 + 3] = L;
    }
    // parallel transport keeps the ply from flipping
    const P = (k, v) => v.set(data[o + k * 4], data[o + k * 4 + 1], data[o + k * 4 + 2]);
    P(1, _b).sub(P(0, _a)).normalize(); _n.set(Math.abs(_b.y) < .9 ? 0 : 1, Math.abs(_b.y) < .9 ? 1 : 0, 0); _n.addScaledVector(_b, -_n.dot(_b)).normalize();
    const prev = _b.clone(), cur = new THREE.Vector3();
    for (let k = 0; k < segs; k++) {
      P(Math.min(n, k + 1), cur).sub(P(Math.max(0, k - 1), _a)).normalize();
      _ax.crossVectors(prev, cur); const s = _ax.length();
      if (s > 1e-6) { _q.setFromAxisAngle(_ax.divideScalar(s), Math.atan2(s, prev.dot(cur))); _n.applyQuaternion(_q); }
      prev.copy(cur); const p = o + segs * 4 + k * 4; data[p] = _n.x; data[p + 1] = _n.y; data[p + 2] = _n.z;
    }
    this.tex.needsUpdate = true; return L;
  }
  addFuzz(n) { // tiny loose fibres that catch the light in close shots
    const m = n * this.count, p = new Float32Array(m * 6), f = new Float32Array(m * 8), R = rnd(5);
    for (let i = 0; i < m; i++) {
      const s = R() * (this.segs - 1.01), a = R() * 6.283, l = .25 + R() * R() * 1.5, d = (R() - .5) * 2, row = i % this.count;
      for (let e = 0; e < 2; e++) { const j = i * 2 + e; p.set([s, a, e * l], j * 3); f.set([row, d, 0, 0], j * 4); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aF', new THREE.BufferAttribute(f, 4));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, defines: { SEGS: this.segs }, uniforms: { uCurve: this.u.uCurve, uFade: this.u.uFade, uCut: this.u.uCut, uC: { value: this.u ? new THREE.Color(0xd8453c) : null }, uA: { value: .5 } },
      vertexShader: `uniform highp sampler2D uCurve; attribute vec4 aF; varying float vE,vS;
        vec4 cAt(int i,int r){return texelFetch(uCurve,ivec2(clamp(i,0,SEGS-1),r),0);}
        void main(){int i=int(position.x);float f=fract(position.x);int r=int(aF.x+.5);
        vec4 a=mix(cAt(i,r*2),cAt(i+1,r*2),f);vec3 n=cAt(i,r*2+1).xyz;vec3 T=normalize(cAt(i+1,r*2).xyz-cAt(i-1,r*2).xyz+1e-6);n=normalize(n-T*dot(n,T));vec3 b=cross(T,n);
        vec3 d=cos(position.y)*n+sin(position.y)*b; vE=position.z>0.?0.:1.; vS=position.x/float(SEGS-1);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(a.xyz+d*a.w*(.9+position.z)+T*a.w*aF.y*position.z*1.3,1.);}`,
      fragmentShader: `uniform vec3 uC;uniform float uA,uFade;uniform vec2 uCut;varying float vE,vS;void main(){if(vS<uCut.x||vS>uCut.y)discard;gl_FragColor=vec4(uC*uFade,uA*clamp(vE,0.,1.)*uFade);}`
    });
    this.fuzz = new THREE.LineSegments(g, mat); this.fuzz.frustumCulled = false; this.group.add(this.fuzz);
  }
}
export function rnd(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
