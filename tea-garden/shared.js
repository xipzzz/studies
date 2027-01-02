// Shared tools: unpacking the ground data, height lookup, noise, and the light / mist shader code.
import * as THREE from './vendor/three.module.min.js';

export async function unpack(b64, Type = Uint8Array) {
  const bin = atob(b64), a = new Uint8Array(bin.length);
  for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
  const s = new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Type(await new Response(s).arrayBuffer());
}
// Rows are stored as steps from the left neighbour. Put them back together.
export function undelta(d, w, scale, add = 0) {
  const o = new Float32Array(d.length);
  for (let r = 0; r < d.length / w; r++) { let s = 0; for (let c = 0; c < w; c++) { s += d[r * w + c]; o[r * w + c] = s * scale + add; } }
  return o;
}
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export function gridSampler(g, n, half) {
  const k = (n - 1) / (2 * half);
  return (x, z) => {
    const u = clamp((x + half) * k, 0, n - 1.001), v = clamp((z + half) * k, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, p = j * n + i;
    return (g[p] * (1 - a) + g[p + 1] * a) * (1 - b) + (g[p + n] * (1 - a) + g[p + n + 1] * a) * b;
  };
}
export function tex(data, w, h, fmt, type = THREE.UnsignedByteType, mip = true, wrap = THREE.ClampToEdgeWrapping) {
  const t = new THREE.DataTexture(data, w, h, fmt, type);
  t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.generateMipmaps = mip; t.wrapS = t.wrapT = wrap; t.needsUpdate = true; return t;
}
// Tiling smooth noise, four independent channels.
export function noiseTexture() {
  const n = 256, o = new Uint8Array(n * n * 4), r = rng(5);
  for (let c = 0; c < 4; c++) {
    const acc = new Float32Array(n * n); let amp = .5;
    for (const f of [8, 16, 32, 64]) {
      const g = Float32Array.from({ length: f * f }, r);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let u = x / n * f, v = y / n * f; const i = u | 0, j = v | 0; u -= i; v -= j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const a = g[j * f + i], b = g[j * f + (i + 1) % f], d = g[((j + 1) % f) * f + i], e = g[((j + 1) % f) * f + (i + 1) % f];
        acc[y * n + x] += amp * ((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v);
      }
      amp *= .55;
    }
    let lo = 9, hi = -9; for (const a of acc) { lo = Math.min(lo, a); hi = Math.max(hi, a); }
    for (let i = 0; i < n * n; i++) o[i * 4 + c] = 255 * (acc[i] - lo) / (hi - lo);
  }
  const t = tex(o, n, n, THREE.RGBAFormat, THREE.UnsignedByteType, true, THREE.RepeatWrapping); t.anisotropy = 8; return t;
}

// One set of light values shared by every material.
const V3 = () => ({ value: new THREE.Color() }), F = v => ({ value: v });
export const U = {
  sunDir: { value: new THREE.Vector3(.5, .3, .4) }, sunCol: V3(), skyCol: V3(), gndCol: V3(), fogCol: V3(), fogSun: V3(), zenith: V3(), horizon: V3(), cloudCol: V3(),
  haze: F(.0004), mistA: F(.01), mistH: F(1470), mistK: F(14), time: F(0), race: F(0), pad: F(1), visMix: { value: new THREE.Vector4(1, 0, 0, 0) }, expo: F(1), lamp: F(0), grow: F(1), past: F(9), built: F(1), wild: F(0), wind: F(1), windD: { value: new THREE.Vector2(.82, .572) }, cloudAmt: F(.5), stars: F(0),
  noiseT: F(null), visT: F(null), skyT: F(null), shOn: F(0), shT: F(null), shM: { value: new THREE.Matrix4() }, shC: { value: new THREE.Vector4(0, 0, 0, 40) }, sfT: F(null), sfM: { value: new THREE.Matrix4() }, sfC: { value: new THREE.Vector4(0, 0, 0, 190) },
};
export const GLSL = /* glsl */`
precision highp float; precision highp sampler2DShadow;
uniform vec3 sunDir,sunCol,skyCol,gndCol,fogCol,fogSun,zenith,horizon; uniform float haze,mistA,mistH,mistK,time,expo,lamp,grow,wind,shOn,past,built,wild,race,pad;
uniform vec2 windD; uniform vec4 visMix,shC,sfC; uniform sampler2D noiseT,visT,skyT; uniform sampler2DShadow shT,sfT; uniform mat4 shM,sfM;
float sq(float x){return x*x;}
// one wind for everything. Gusts roll over the hills as waves about 110 m apart, with smaller ones inside them
float gust(vec2 p){ float a=dot(p,windD),b=dot(p,vec2(-windD.y,windD.x)),s=sin(a*.056-time*.66+1.5*sin(b*.033+time*.05))+.5*sin(a*.023-time*.29+b*.019+2.)+.4*sin(a*.17-time*1.4+1.2*sin(b*.11)); return wind*(.22+.78*smoothstep(-.5,1.5,s)); }
// history part: every spot has its own moment when the forest is cleared, past = how far the clearing has come. 9 = today
float clr(vec2 p){ return past>8.?-9.:min(length(p-vec2(20.,-70.))/520.,.72)+.25*textureLod(noiseT,p*.0041,2.).r; }
float openLand(vec2 p){ return smoothstep(-.01,.05,past-clr(p)); }
float teaLand(vec2 p){ return smoothstep(.06,.2,past-clr(p)); }
// trees: trunk leans slowly, limbs swing in their own time, twigs shake
vec3 treeWind(vec3 P,vec3 foot,float ph,float twig){ float h=max(P.y-foot.y,0.), G=gust(foot.xz+windD*ph*6.), k=pow(h/15.,1.5), f=.85+.35*ph; vec2 o=P.xz-foot.xz; float limb=length(o)*.16; float s1=sin(time*f+ph*40.), s2=sin(time*(1.5+.5*ph)+dot(P,vec3(.33,.21,.29))+ph*17.), s3=sin(time*(1.9+.3*ph)+dot(P,vec3(-.41,.17,.37)));
  vec3 d=vec3(windD.x,0.,windD.y)*(k*(.16+.5*G+.34*G*s1)+limb*G*.15*s2)+vec3(-windD.y,0.,windD.x)*(k*.09*G*sin(time*f*.73+ph*9.)+limb*G*.1*s3); d.y+=limb*G*.13*s3; d+=twig*G*vec3(.085,.045,.07)*(sin(time*3.3+P.x*2.1+P.y*1.7)+.6*sin(time*5.9+P.z*3.1+P.y)); return P+d; }
// low plants: bend with the gust and shiver. h = metres above their foot
vec3 plantWind(vec3 P,vec3 foot,float h,float amt){ float G=gust(foot.xz); h=max(h,0.); return P+amt*h*(vec3(windD.x,-.1,windD.y)*(.1*G+.035*G*sin(time*2.1+foot.x*.9+foot.z*.7))+vec3(.5,.2,.4)*.03*(.3+G)*sin(time*4.3+P.x*5.+P.z*4.)); }
float luma(vec3 c){return dot(c,vec3(.25,.65,.1));}
float tap5(sampler2DShadow T,vec3 c,float r){
  return .2*(texture(T,c)+texture(T,c+vec3(r,.45*r,0.))+texture(T,c+vec3(-r,-.45*r,0.))+texture(T,c+vec3(-.45*r,r,0.))+texture(T,c+vec3(.45*r,-r,0.)));
}
// near shadow picture for close things, a second one for the whole garden, baked values for the far hills
float shadowAt(vec3 p){
  if(shOn<.5) return 1.; float v=1.;
  float f=max(abs(p.x-sfC.x),abs(p.z-sfC.z))/sfC.w, e=max(abs(p.x-shC.x),abs(p.z-shC.z))/shC.w;
  if(f<1.){ vec3 c=(sfM*vec4(p,1.)).xyz*.5+.5; c.z-=.0006; v=mix(tap5(sfT,c,1./2048.),1.,smoothstep(.9,1.,f)); }
  if(e<1.){ vec3 c=(shM*vec4(p,1.)).xyz*.5+.5; c.z-=.00022; v=mix(tap5(shT,c,1.3/2048.),v,smoothstep(.8,1.,e)); }
  return mix(v,1.,.6*smoothstep(.55,1.,lamp));
}
float stars0(){ return smoothstep(.55,1.,lamp); }
float farSun(vec3 p){
  float v=dot(texture2D(visT,(p.xz+1536.)/3072.),visMix);
  return v;
}
float cloudSun(vec3 p){ float cl=texture2D(noiseT,p.xz*.0011-windD*(time+race)*.0042).r; return mix(1.,smoothstep(.36,.56,cl),.34*step(.02,sunDir.y)*(1.-stars0())); }
float sunAt(vec3 p){ float f=max(abs(p.x-sfC.x),abs(p.z-sfC.z))/sfC.w; return mix(1.,farSun(p),shOn<.5?1.:smoothstep(.85,1.,f))*shadowAt(p)*cloudSun(p); }
// soft shade for people: four looks around the spot, so thin roof beams do not draw hard lines on skin and cloth
float folkSun(vec3 p,vec3 n){ vec3 a=normalize(cross(n,vec3(.31,.9,.2)))*.07,b=cross(n,a); float s=0.; for(int i=0;i<4;i++){ vec3 q=p+(i<2?a:b)*(i==0||i==2?1.:-1.); s+=shadowAt(q); } float f=max(abs(p.x-sfC.x),abs(p.z-sfC.z))/sfC.w; return s*.25*mix(1.,farSun(p),shOn<.5?1.:smoothstep(.85,1.,f))*cloudSun(p); }
float openAt(vec3 p){ return texture2D(skyT,(p.xz+1536.)/3072.).r; }
vec3 ambient(vec3 n){ vec2 h=normalize(sunDir.xz+1e-4); return mix(gndCol,skyCol,n.y*.5+.5)*(1.+.28*dot(n.xz,h)); }
vec3 skyLo(vec3 d){ float g=max(dot(d,sunDir),0.); vec3 c=mix(horizon,zenith,pow(clamp(d.y,0.,1.),.5)); c=mix(c,fogSun,.5*pow(g,6.)); return mix(gndCol*.35,c,smoothstep(-.06,.05,d.y)); }
float mistN(vec3 p){ float n1=texture2D(noiseT,p.xz*.0021+-windD*time*.006).g, n2=texture2D(noiseT,p.xz*.0077-windD*time*.0115+p.y*.004).b; return .3+smoothstep(.15,.85,n1*.68+n2*.36)*1.35; }
vec3 air(vec3 c,vec3 p){
  vec3 d=p-cameraPosition; float L=length(d); vec3 v=d/max(L,.001);
  float g=max(dot(v,sunDir),0.); vec3 f=mix(fogCol,fogSun,.7*g*g*g*g*g*g+.12*g);
  float cy=(cameraPosition.y-mistH)/mistK, k=v.y*L/mistK; float ig=abs(k)<.001?1.:(1.-exp(-clamp(k,-30.,30.)))/k;
  float m=mistA*exp(-clamp(cy,-3.,30.))*ig*max(L-14.,0.)*mistN(p);
  float h=L*haze*exp(-max(min(p.y,cameraPosition.y)-1500.,0.)*.0016); vec3 ext=exp(-h*vec3(.8,1.,1.28)); c*=ext; c+=f*(1.-ext);
  return mix(c,f*1.03,clamp(1.-exp(-m),0.,.995));
}
vec3 show(vec3 c){ return clamp(c,0.,40.); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;
const FRAG = /* glsl */`
// leaf cut-out with soft edges when the screen has several samples per dot
float cut(float a,float c){ return clamp((a-c)/max(fwidth(a),.0001)+.5,0.,1.); }
`;
export function material(vs, fs, uniforms = {}, opts = {}) {
  return new THREE.ShaderMaterial({ vertexShader: GLSL + vs, fragmentShader: GLSL + FRAG + fs, uniforms: { ...U, ...uniforms }, ...opts });
}
export const DEPTH_FS = 'void main(){gl_FragColor=vec4(1.);}';
