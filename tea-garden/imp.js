// Plants that were modelled leaf by leaf in Blender and then photographed from 64 sides.
// The page shows the right photos for where you stand, with real depth, so light, shadow and mist still act on them.
import * as THREE from './vendor/three.module.min.js';
import { material, GLSL } from './shared.js';

// one photo set holds colour and cut-out in the first picture, and direction, depth and open sky in the second. Three small files are joined into two
export async function photoSet(d, name) {
  const [a, b, c] = await Promise.all(['a', 'b', 'c'].map(k => d.img(name + '-' + k + (d.lite ? '-s' : '')))), w = a.image.width, h = a.image.height, R = d.renderer, sc = new THREE.Scene(), cam = new THREE.Camera(), out = [];
  for (const t of [a, b, c]) { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; }
  for (const fs of ['texture2D(a,v).rgb,texture2D(c,v).g', 'texture2D(b,v).rg,texture2D(c,v).r,texture2D(b,v).b']) { const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2 }), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { a: { value: a }, b: { value: b }, c: { value: c } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D a,b,c;void main(){gl_FragColor=vec4(' + fs + ');}', depthTest: false, depthWrite: false, blending: THREE.NoBlending })); m.frustumCulled = false; sc.clear(); sc.add(m); R.setRenderTarget(rt); R.render(sc, cam); m.geometry.dispose(); m.material.dispose(); out.push(rt.texture); }
  R.setRenderTarget(null); for (const t of [a, b, c]) t.dispose(); return { colT: { value: out[0] }, nrmT: { value: out[1] } };
}
export const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

// N = photos per side, cells = photo sets side by side, R = radius of the photo in metres, mid = height of its centre
export const IMP_V = ({ N, cells, R, mid, cols = cells }) => /* glsl */`
varying vec3 P; varying vec3 vL; flat varying vec3 eL; flat varying mat3 fB; flat varying vec3 W; flat varying vec2 t0,t1,t2; flat varying vec2 cell; flat varying vec3 sz;
vec2 hemi(vec3 v){ v/=abs(v.x)+abs(v.y)+abs(v.z); return vec2(v.x-v.z,v.x+v.z)*.5+.5; }
// c0 foot, B how the plant leans and turns, s size, kind 0..1
void imp(vec3 c0,mat3 B,vec3 s,float kind){
  sz=s; fB=B; vec3 c=c0+B*vec3(0.,${mid.toFixed(3)}*s.y,0.); vec3 l=((cameraPosition-c)*B)/s; eL=l; vec3 v=normalize(l); v.y=max(v.y,.001); v=normalize(v);
  vec2 g=clamp(hemi(v),0.,1.)*${(N - 1).toFixed(1)}, f=floor(min(g,vec2(${(N - 1.001).toFixed(3)}))), r=g-f; t0=f; t2=f+1.; t1=r.x>r.y?f+vec2(1.,0.):f+vec2(0.,1.); W=r.x>r.y?vec3(1.-r.x,r.x-r.y,r.y):vec3(1.-r.y,r.y-r.x,r.x); W=W*W*W*W*W*W; W/=W.x+W.y+W.z; float ce=floor(kind*${cells.toFixed(1)}*.9999); cell=vec2(mod(ce,${cols.toFixed(1)}),floor(ce/${cols.toFixed(1)}));
  vec3 rt=normalize(cross(vec3(0.,1.,0.),v)), up=cross(v,rt), p=(rt*position.x+up*position.y)*${R.toFixed(3)}; vL=p; P=c+B*(p*s); }`;
export const IMP_F = ({ N, cells, R, cols = cells }) => /* glsl */`
uniform sampler2D colT,nrmT; varying vec3 P; varying vec3 vL; flat varying vec3 eL; flat varying mat3 fB; flat varying vec3 W; flat varying vec2 t0,t1,t2; flat varying vec2 cell; flat varying vec3 sz;
vec3 unhemi(vec2 t){ vec2 g=t/${(N - 1).toFixed(1)}*2.-1.; float a=(g.x+g.y)*.5,b=(g.x-g.y)*.5; return normalize(vec3(a,1.-abs(a)-abs(b),-b)); }
struct Hit{ vec3 col; vec3 n; float a,ao,thin; vec3 p; };
// slide along the view line until it meets the depth of the photo
void photo(vec2 t,float w,vec3 o,vec3 d,inout Hit h,inout float sum){
  if(w<.02) return; vec3 v=unhemi(t),r=v.y>.9999?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),v)),u=cross(v,r); float dz=min(dot(d,v),-.15); vec3 o2=vec3(dot(o,r),dot(o,u),dot(o,v)); vec2 s=vec2(dot(d,r),dot(d,u))/dz, q=o2.xy-s*o2.z; float z=0.; const float K=${(.5 / R).toFixed(5)}; const vec2 m=vec2(${(1 / cols).toFixed(5)},${(1 / Math.ceil(cells / cols)).toFixed(5)});
  vec2 dx=dFdx(q)*K*${(1 / N).toFixed(5)}*m*.58,dy=dFdy(q)*K*${(1 / N).toFixed(5)}*m*.58;
  for(int i=0;i<2;i++){ vec2 uv=(t+clamp((q+s*z)*K+.5,.012,.988))*${(1 / N).toFixed(5)}; z=(textureGrad(nrmT,(uv+cell)*m,dx,dy).b*2.-1.)*${R.toFixed(3)}; }
  vec2 e=(q+s*z)*K+.5; if(any(lessThan(e,vec2(.006)))||any(greaterThan(e,vec2(.994)))) return; vec2 st=((t+e)*${(1 / N).toFixed(5)}+cell)*m; vec4 k=textureGrad(colT,st,dx,dy),nn=textureGrad(nrmT,st,dx,dy); float k2=w*k.a; h.a+=k2; vec2 n=nn.rg*2.-1.;
  h.col+=k.rgb*k.rgb*k2; h.n+=(r*n.x+u*n.y+v*sqrt(max(1.-dot(n,n),0.)))*k2; h.ao+=nn.a*k2; h.p+=(o+d*((z-o2.z)/dz))*k2; sum+=k2; }
Hit photos(){ Hit h=Hit(vec3(0.),vec3(0.),0.,0.,0.,vec3(0.)); float s=1e-4; vec3 d=normalize(vL-eL); photo(t0,W.x,vL,d,h,s); photo(t1,W.y,vL,d,h,s); photo(t2,W.z,vL,d,h,s); h.col/=s; h.ao/=s; h.thin=.5+.5*smoothstep(.03,.12,h.col.g); h.p/=s; h.n=normalize(h.n/sz+vec3(0.,1e-5,0.)); return h; }
vec3 turn(vec3 q){ return fB*q; }
// place and depth of the leaf you really see, not of the flat picture
vec3 real(vec3 p){ vec3 q=turn((p-vL)*sz)+P; float z=-(viewMatrix*vec4(q,1.)).z; gl_FragDepth=clamp(.5+.5*((16000.+.12)-2.*16000.*.12/max(z,.13))/(16000.-.12),0.,1.); return q; }`;
import { unpack } from './shared.js';
// the same plant as real leaves, for when you stand right next to it. Five points a leaf, in random order, so fewer leaves can be drawn
export async function nearPlant(b64, pts = 5, unit = 2) {
  const u = (await unpack(b64)), n = u.length / 14, G = new Int16Array(u.buffer, 0, n * 3), P = new Int16Array(n * 4), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), T = new Uint8Array(n);
  const q = (o, i, k) => o + k * n + i; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 4 + k] = G[k * n + i]; N[i * 4 + k] = (u[q(n * 6, i, k)] << 24) >> 24; } for (let k = 0; k < 4; k++) C[i * 4 + k] = u[q(n * 9, i, k)]; N[i * 4 + 3] = u[n * 13 + i] / 2; P[i * 4 + 3] = unit * 1000; }
  const F = pts === 5 ? [0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4] : [0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 5, 4, 2, 3, 5, 3, 6, 5, 4, 5, 7, 5, 6, 7], m = n / pts, I = new Uint16Array(m * F.length); for (let l = 0; l < m; l++) for (let k = 0; k < F.length; k++) I[l * F.length + k] = F[k] + l * pts;
  return { pts, i: new THREE.BufferAttribute(I, 1), position: new THREE.BufferAttribute(P, 4, true), nt: new THREE.BufferAttribute(N, 4, true), col: new THREE.BufferAttribute(C, 4, true), unit };
}
const PLANT = /* glsl */`attribute vec3 iP; attribute vec4 iA; mat3 standB(){ vec2 r=iA.xy; return mat3(vec3(r.x,0.,r.y),vec3(0.,1.,0.),vec3(-r.y,0.,r.x)); }`;
// one kind of plant standing in many places: real leaves near you, photos further away. list = [x, y, z, size, kind number]
export function stand(grp, list, set, it, near, o) {
  const { leaf, lamps, reach, nearR, max, r, eye, tint = 1.5, gloss = .3 } = o, n = list.length; if (!n) return () => {};
  const P = new Float32Array(n * 3), A = new Float32Array(n * 4); list.forEach((l, i) => { const a = r() * 6.2832; P.set([l[0], l[1], l[2]], i * 3); A.set([Math.cos(a), Math.sin(a), l[3], r()], i * 4); });
  const col = `float fd=.78+.5*V; c*=vec3(${tint.toFixed(2)})*mix(vec3(.9,1.,.95),vec3(1.12,1.02,.9),fract(V*17.))*fd;`, k = o.kind;
  const far = material('varying float V; flat varying float F;' + PLANT + IMP_V(it) + `void main(){ float L=distance(iP,cameraPosition); V=iA.w; F=smoothstep(${(nearR * .74).toFixed(1)},${nearR.toFixed(1)},L)*(1.-smoothstep(${(reach * .85).toFixed(1)},${reach.toFixed(1)},L)); imp(iP,standB(),vec3(iA.z)*vec3(1.,.9+.25*fract(V*7.),1.),${((k + .5) / it.cells).toFixed(4)}); gl_Position=F<.02?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.); }`,
    IMP_F(it) + leaf + `varying float V; flat varying float F; void main(){ Hit h=photos(); float al=cut(h.a,.42); if(al<.02||F<ign(gl_FragCoord.xy)) discard; vec3 Q=real(h.p),n=turn(h.n),c=h.col; ${col} float ao=h.ao*h.ao*.5+h.ao*.6; gl_FragColor=vec4(show(air(leafLight(c,n,Q,sunAt(Q+n*.12+vec3(0.,.1,0.))*smoothstep(.15,.7,h.ao),ao,h.thin*1.3,${(gloss * .5).toFixed(2)})+c*${lamps.replace(/P\b/g, 'Q')}*.35,Q)),al); }`, { ...set }, { alphaToCoverage: true });
  const g = quad(); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 3)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, far); m.frustumCulled = false; grp.add(m);
  const nm = material('attribute vec4 nt,col; varying vec3 P,N; varying vec4 C; varying float T; flat varying float V;' + PLANT + `void main(){ float L=distance(iP,cameraPosition),o=fract(float(gl_VertexID/5)*.61803); mat3 B=standB(); V=iA.w; vec3 s=vec3(iA.z)*vec3(1.,.9+.25*fract(V*7.),1.),p=position*${near.unit.toFixed(1)}; P=iP+B*(p*s); P=plantWind(P,iP,p.y*iA.z,1.5); N=normalize(B*nt.xyz); C=col; T=nt.w; gl_Position=1.-smoothstep(${(nearR * .8).toFixed(1)},${nearR.toFixed(1)},L)<=o?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.); }`,
    leaf + `varying vec3 P,N; varying vec4 C; varying float T; flat varying float V; void main(){ vec3 n=normalize(N); if(!gl_FrontFacing) n=-n; vec3 c=C.rgb*C.rgb; ${col} float ao=C.a*C.a*.5+C.a*.6; gl_FragColor=vec4(show(air(leafLight(c,n,P,sunAt(P+n*.05+vec3(0.,.05,0.))*smoothstep(.15,.7,C.a),ao,T*2.2,${gloss.toFixed(2)})+c*${lamps}*.35,P)),1.); }`, {}, { side: THREE.DoubleSide });
  const g2 = new THREE.InstancedBufferGeometry(), b3 = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3), b4 = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g2.setAttribute('position', near.position); g2.setAttribute('nt', near.nt); g2.setAttribute('col', near.col); g2.setIndex(near.i); g2.setAttribute('iP', b3); g2.setAttribute('iA', b4); g2.instanceCount = 0; const m2 = new THREE.Mesh(g2, nm); m2.frustumCulled = false; grp.add(m2);
  // shadows come from a plain round shape
  const sh = new THREE.InstancedBufferGeometry(), ball = new THREE.IcosahedronGeometry(1, 1); sh.setAttribute('position', ball.attributes.position); sh.setAttribute('iP', g.attributes.iP); sh.setAttribute('iA', g.attributes.iA); sh.instanceCount = n; const m3 = new THREE.Mesh(sh, far); m3.visible = false; m3.frustumCulled = false; m3.userData = { caster: !o.noShadow, depth: new THREE.ShaderMaterial({ vertexShader: `attribute vec3 iP; attribute vec4 iA; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(iP+(position*vec3(.62,.5,.62)+vec3(0.,.5,0.))*iA.z*${(o.fat || 1).toFixed(2)},1.); }`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' }) }; if (!o.noShadow) grp.add(m3);
  const was = new THREE.Vector3(1e6, 0, 0), way = new THREE.Vector3();
  return (cam, dir) => { if (was.distanceTo(cam) < .5 && way.dot(dir) > .985) return; was.copy(cam); way.copy(dir); const hit = []; for (let i = 0; i < n; i++) { const x = P[i * 3] - cam.x, y = P[i * 3 + 1] - cam.y, z = P[i * 3 + 2] - cam.z, q = Math.hypot(x, y, z); if (q < nearR && (q < 2.5 || x * dir.x + y * dir.y + z * dir.z > q * .42 - 1.2)) hit.push([q, i]); } hit.sort((a, b) => a[0] - b[0]); const c = Math.min(max, hit.length); for (let j = 0; j < c; j++) { b3.array.set(P.subarray(hit[j][1] * 3, hit[j][1] * 3 + 3), j * 3); b4.array.set(A.subarray(hit[j][1] * 4, hit[j][1] * 4 + 4), j * 4); } b3.needsUpdate = b4.needsUpdate = true; g2.instanceCount = c; };
}
