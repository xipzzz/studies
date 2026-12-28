// Renderer, dark studio light, and the film finish (soft focus, glow, grain).
import * as THREE from '../lib/three.module.min.js';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function makeRenderer(canvas, context, quality) {
  const r = new THREE.WebGLRenderer({ canvas, context, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(0x000000, 1);
  return r;
}
export function studioEnv(r) { // two strip lights and a faint floor glow, in a black room
  const s = new THREE.Scene(), box = (w, h, x, y, z, i, c = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.background = new THREE.Color(0x020202);
  box(2, 9, -8, 3, 3, 7, 0xfff0e2); box(1, 8, 8, 2, 1, 5, 0xdfe6ff); box(9, 1.2, 0, 9, -2, 5); box(6, .5, 0, -7, 6, .8, 0xff5a45);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
const FS = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Post {
  constructor(r, { dof = true, samples = 4 } = {}) {
    this.r = r; this.dof = dof; this.samples = samples; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const M = (f, u, d) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, defines: d });
    this.mDown = M(`uniform sampler2D t;uniform vec2 px;uniform float k;varying vec2 v;void main(){vec3 c=vec3(0.);
      c+=texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px*vec2(1.,1.)).rgb;c*=.25;if(any(isnan(c))||any(isinf(c)))c=vec3(0.);
      if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(k,k*2.6,l);c=min(c,vec3(6.));}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.mUp = M(`uniform sampler2D t,b;uniform vec2 px;uniform float w;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*4.;
      c+=(texture2D(t,v+px*vec2(1.,0.)).rgb+texture2D(t,v-px*vec2(1.,0.)).rgb+texture2D(t,v+px*vec2(0.,1.)).rgb+texture2D(t,v-px*vec2(0.,1.)).rgb)*2.;
      c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb;
      gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*w,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, w: { value: .9 } });
    this.mDof = M(`uniform sampler2D t,d;uniform vec2 res;uniform float near,far,foc,amt,maxB;varying vec2 v;
      vec3 ok(vec3 c){return any(isnan(c))||any(isinf(c))?vec3(0.):min(c,vec3(8.));}
      float lz(float z){return near*far/(far-z*(far-near));}
      float coc(float z){return clamp(abs(1.-foc/z)*amt,0.,maxB);}
      void main(){float z=lz(texture2D(d,v).x);float c0=coc(z);vec3 a=ok(texture2D(t,v).rgb);float w=1.;float rot=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)*6.28;
      for(int i=1;i<TAPS;i++){float fi=float(i);float rr=sqrt(fi/float(TAPS));float th=fi*2.39996+rot;vec2 o=vec2(cos(th),sin(th))*rr*maxB;
        vec2 q=v+o/res;float zq=lz(texture2D(d,q).x);float cq=coc(zq);if(zq>z)cq=min(cq,c0*1.6+.4);float k=smoothstep(rr*maxB-1.2,rr*maxB+.6,cq);
        vec3 s=ok(texture2D(t,q).rgb);a+=min(s,vec3(8.))*k;w+=k;}
      gl_FragColor=vec4(a/w,1.);}`, { t: { value: null }, d: { value: null }, res: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 100 }, foc: { value: 5 }, amt: { value: 6 }, maxB: { value: 9 } }, { TAPS: 26 });
    this.mOut = M(`uniform sampler2D t,b;uniform float time,bloom,vig,expo,dim;uniform vec2 res;varying vec2 v;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 q=v-.5;vec3 c=texture2D(t,v).rgb;if(any(isnan(c)))c=vec3(0.);vec3 g=texture2D(b,v).rgb;c+=g*bloom;c*=expo;
      float vg=1.-dot(q*vec2(1.,1.1),q*vec2(1.,1.1))*vig;c*=clamp(vg,0.,1.)*dim;c=aces(c);c=pow(c,vec3(1./2.2));
      float n=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233))+time)*43758.5453)-.5;c+=n*.032*(1.-c*.6);
      gl_FragColor=vec4(max(c,0.),1.);}`, { t: { value: null }, b: { value: null }, time: { value: 0 }, bloom: { value: .55 }, vig: { value: 1.15 }, expo: { value: 1 }, dim: { value: 1 }, res: { value: new THREE.Vector2() } });
  }
  size(w, h) {
    this.w = w; this.h = h; (this.all || []).forEach(t => t.dispose());
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.samples, depthTexture: this.dof ? new THREE.DepthTexture(w, h, THREE.UnsignedIntType) : null });
    this.soft = this.dof ? new THREE.WebGLRenderTarget(w, h, o) : null; this.dn = []; this.up = [];
    let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.dn.push(new THREE.WebGLRenderTarget(a, b, o)); if (i < 5) this.up.push(new THREE.WebGLRenderTarget(a, b, o)); }
    this.all = [this.main, this.soft, ...this.dn, ...this.up].filter(Boolean);
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); }
  render(scene, camera, { focus = 5, blur = 5, time = 0 } = {}) {
    const { r } = this; r.setRenderTarget(this.main); r.clear(); r.render(scene, camera); let src = this.main;
    if (this.dof && blur > .05) {
      const u = this.mDof.uniforms; u.t.value = src.texture; u.d.value = this.main.depthTexture; u.res.value.set(this.w, this.h); u.near.value = camera.near; u.far.value = camera.far; u.foc.value = focus;
      const k = this.h / 900; u.amt.value = blur * k; u.maxB.value = Math.max(2.5, 11 * k); this.pass(this.mDof, this.soft); src = this.soft;
    }
    let p = src; this.dn.forEach((t, i) => { const u = this.mDown.uniforms; u.t.value = p.texture; u.px.value.set(.5 / p.width, .5 / p.height).multiplyScalar(1.6); u.k.value = i ? 0 : .62; this.pass(this.mDown, t); p = t; });
    for (let i = 4; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = p.texture; u.b.value = this.dn[i].texture; u.px.value.set(1 / p.width, 1 / p.height); this.pass(this.mUp, this.up[i]); p = this.up[i]; }
    const u = this.mOut.uniforms; u.t.value = src.texture; u.b.value = p.texture; u.time.value = time % 10; u.res.value.set(this.w, this.h); this.pass(this.mOut, null);
  }
}
