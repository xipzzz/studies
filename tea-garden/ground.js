// The land: three nested height meshes and the tea rows drawn on them.
import * as THREE from './vendor/three.module.min.js';
import { tex, material, U } from './shared.js';

function patch(h, n, half, hole) {
  const pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), s = 2 * half / (n - 1), idx = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const p = j * n + i, x = -half + i * s, z = -half + j * s; pos.set([x, h[p], z], p * 3);
    const l = h[j * n + Math.max(i - 1, 0)], r = h[j * n + Math.min(i + 1, n - 1)], u = h[Math.max(j - 1, 0) * n + i], d = h[Math.min(j + 1, n - 1) * n + i];
    const nx = (l - r) / (2 * s), nz = (u - d) / (2 * s), q = 1 / Math.hypot(nx, 1, nz); nor.set([nx * q, q, nz * q], p * 3);
    if (i < n - 1 && j < n - 1) {
      const cx = x + s / 2, cz = z + s / 2; if (hole && Math.abs(cx) < hole && Math.abs(cz) < hole) continue;
      if ((i + j) & 1) idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); else idx.push(p, p + n, p + n + 1, p, p + n + 1, p + 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeBoundingSphere(); return g;
}
function skirt(h, n, half, drop) { // hides the seam between two meshes
  const s = 2 * half / (n - 1), v = [], nn = []; const at = (i, j) => [-half + i * s, h[j * n + i], -half + j * s];
  const quad = (a, b) => { const c = [a[0], a[1] - drop, a[2]], d = [b[0], b[1] - drop, b[2]]; v.push(...a, ...b, ...c, ...b, ...d, ...c, ...a, ...c, ...b, ...b, ...c, ...d); for (let k = 0; k < 12; k++) nn.push(0, 1, 0); };
  for (let i = 0; i < n - 1; i++) { quad(at(i, 0), at(i + 1, 0)); quad(at(i, n - 1), at(i + 1, n - 1)); quad(at(0, i), at(0, i + 1)); quad(at(n - 1, i), at(n - 1, i + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); return g;
}
const VS = 'varying vec3 P,N; void main(){P=position;N=normal;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}';
const COVER = /* glsl */`
uniform sampler2D covT; varying vec3 P,N;
vec3 forestC(vec3 p){ float a=texture2D(noiseT,p.xz*.045).r,b=texture2D(noiseT,p.xz*.012).g; return mix(vec3(.008,.018,.007),vec3(.028,.046,.014),a*.7+b*.4); }
vec3 teaFar(vec3 p){ float py=p.y; p.xz+=p.y*vec2(.25,.2);
  float L=distance(p,cameraPosition), b=texture2D(noiseT,p.xz*.0052).b, a=texture2D(noiseT,p.xz*.031).a, c=texture2D(noiseT,p.xz*.12).r, d=texture2D(noiseT,p.xz*.37).g;
  float h=py*.62+(a-.5)*2.6, f=abs(fract(h)-.5)*2., fw=fwidth(h), row=mix(smoothstep(.1,.75,f+(c-.5)*.7),.6,max(smoothstep(.1,.32,fw),smoothstep(150.,400.,L)));
  float m=clamp(b*.5+a*.3+c*.28+d*.16*(1.-smoothstep(300.,900.,L))-.12,0.,1.); vec3 g=mix(vec3(.014,.023,.007),vec3(.07,.083,.023),m*(.45+.7*row)*(1.+.72*(gust(p.xz)-.5)*(1.-smoothstep(500.,1400.,L))));
  float w=abs(texture2D(noiseT,p.xz*.0036+.31).r-.5), w2=abs(texture2D(noiseT,p.zx*.0061+.7).g-.5); return mix(g,vec3(.075,.07,.03),.5*(1.-smoothstep(.0,.006,w))+.35*(1.-smoothstep(.0,.005,w2)));
}
vec3 farCover(vec3 p){
  vec4 c=texture2D(covT,(p.xz+1536.)/3072.); float e=texture2D(noiseT,p.xz*.03).r-.5;
  float ol=openLand(p.xz); vec3 g=mix(teaFar(p),forestC(p),max(smoothstep(.35,.65,c.r+e*.5),1.-ol)); c.g*=step(8.,past);
  vec2 q=mat2(.8,.6,-.6,.8)*p.xz, cell=floor(q/vec2(34.,22.)); float id=fract(sin(dot(cell,vec2(12.9,78.2)))*437.), ln=abs(fract((id>.5?q.x:q.y)*.42)-.5)*2., fw=smoothstep(.9,.3,fwidth(q.x)*.42), ed=smoothstep(0.,.05,min(fract(q.x/34.),fract(q.y/22.)));
  vec3 soil=vec3(.13,.1,.065), crop=mix(vec3(.05,.075,.02),vec3(.08,.105,.035),id), b=mix(mix(soil,crop,.55),mix(soil,crop,smoothstep(.3,.6,ln)),fw); b=mix(b,vec3(.1,.105,.085)*(.75+.25*ln),step(.72,id)*.6); b=mix(vec3(.11,.09,.06),b,ed)*(.75+.5*texture2D(noiseT,p.xz*.09).g);
  g=mix(g,b,smoothstep(.4,.75,c.g)*.9); return g;
}`;
const thin = (h, n) => { const m = (n + 1) / 2, o = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) o[j * m + i] = h[j * 2 * n + i * 2]; return o; };
export function ground(d) {
  const grp = new THREE.Group();
  const covT = { value: tex(d.cov, 512, 512, THREE.RGBAFormat) }, phT = { value: tex(d.phase, 768, 768, THREE.RedFormat, THREE.HalfFloatType, false) }, nearT = { value: tex(d.near, 768, 768, THREE.RGBAFormat) };
  const bushR = d.bushR;
  const near = material(VS, COVER + /* glsl */`
  uniform sampler2D phT,nearT,topT,gvC,gvN,gsC,gsN; uniform float row; uniform vec4 gvM,gsM;
  // real stones and grass blades, photographed from above. Two turned copies are mixed so that no repeat shows
  void tile(sampler2D C,sampler2D NN,vec3 mean,float sc,out vec3 c,out vec3 n){ vec2 a=P.xz*sc,b=mat2(.737,.676,-.676,.737)*P.xz*sc*.83+.37; vec3 na=texture2D(NN,a).rgb,nb=texture2D(NN,b).rgb; float k=texture2D(noiseT,P.xz*.19).a; k=smoothstep(-.18,.18,(k-.5)*1.3+(nb.b-na.b)*.55); vec3 x=texture2D(C,a).rgb,y=texture2D(C,b).rgb; c=mix(x*x,y*y,k)/mean; vec2 t=mix(na.rg*2.-1.,mat2(.737,-.676,.676,.737)*(nb.rg*2.-1.),k); n=vec3(t.x,mix(na.b,nb.b,k),-t.y); } uniform vec4 bushR;
  void main(){
    vec2 uv=(P.xz+384.)/768.; vec4 m=texture2D(nearT,uv); float ol=openLand(P.xz),tl=teaLand(P.xz),mr=m.r; m.a*=built*pad; m.gb*=ol; float ph=texture2D(phT,uv).r/row; vec3 n=normalize(N);
    float L=distance(P,cameraPosition), fw=length(vec2(dFdx(ph),dFdy(ph))); if(fw>2.) fw=.5;
    vec2 e=vec2(1./768.,0.); vec2 gp=vec2(texture2D(phT,uv+e).r-texture2D(phT,uv-e).r,texture2D(phT,uv+e.yx).r-texture2D(phT,uv-e.yx).r); gp/=max(length(gp),.01);
    vec4 nz=texture2D(noiseT,P.xz*.11), nb=texture2D(noiseT,P.xz*.021), nf=mix(texture2D(noiseT,P.xz*.9),texture2D(noiseT,mat2(.8,.6,-.6,.8)*P.xz*.31+.37),.6); nf=clamp((nf-.5)*1.45+.5,0.,1.);
    float f=fract(ph)-.5, along=dot(P.xz,vec2(-gp.y,gp.x));
    float lump=texture2D(noiseT,vec2(along*.11,floor(ph)*.137)).r;
    float prof=smoothstep(.56,.16,abs(f)+.34*(lump-.5)+.2*(nf.g-.5)); float keep=(1.-smoothstep(.1,.4,fw))*mix(1.,.5,smoothstep(.03,.14,fw));
    float tea=m.r*smoothstep(0.,.25,grow*1.25-length(P.xz-vec2(-60.,-20.))*.0009)*tl;
    // soil and low plants
    vec3 soil=mix(vec3(.055,.042,.024),vec3(.06,.085,.02),smoothstep(.35,.65,nz.g)), grass=mix(vec3(.02,.03,.01),vec3(.064,.073,.028),nz.r*.45+nf.g*.35+texture2D(noiseT,P.xz*3.1).b*.3*(1.-smoothstep(10.,40.,L)));
    vec4 c=texture2D(covT,(P.xz+1536.)/3072.); vec3 base=mix(grass,forestC(P)*.9,smoothstep(.4,.7,c.r)*.35); base=mix(forestC(P)*1.1,mix(base,mix(vec3(.075,.05,.03),vec3(.05,.052,.02),smoothstep(.5,.75,nz.r))*(.7+.9*nf.g),mr*(1.-tl)*.9*(1.-.85*wild)),ol);
    vec3 crown=mix(vec3(.036,.052,.013),vec3(.1,.118,.031),nb.b*.6+nz.r*.25+nf.r*.15);
    float cb=texture2D(noiseT,P.xz*.1).a*.6+texture2D(noiseT,P.zx*.23).r*.4; crown*=mix(1.,.5+1.05*smoothstep(.25,.75,cb),smoothstep(60.,140.,L)); crown*=1.+.72*(gust(P.xz)-.5); crown=mix(crown,crown*vec3(.72,.8,.8),smoothstep(.42,.62,texture2D(noiseT,P.xz*.009+.3).b)); float inst=bushR.x>0.?1.-smoothstep(bushR.x*.8,bushR.x,L):0.; vec4 dw=vec4(0.);
    vec4 tt=texture2D(topT,P.xz*.72); float bl=texture2D(noiseT,vec2(along*.42,floor(ph)*.137+.3)).b; prof*=smoothstep(.12,.42,bl)*.6+.4; float pat=mix(.55,prof,keep); vec3 rowC=mix(vec3(.014,.022,.008),crown*(.7+.6*mix(.5,tt.r,smoothstep(.6,.05,fw))),pat);
    vec3 under=mix(vec3(.018,.026,.01),soil*.7,.45);
    vec3 alb=mix(base,mix(rowC,under,inst),tea);
    vec3 nn=normalize(n+vec3(gp.x,0.,gp.y)*(-f*2.6)*keep*tea*(1.-inst)*.8+vec3(nf.r-.5,0.,nf.b-.5)*.5*(1.-smoothstep(30.,160.,L)));
    vec3 road=mix(vec3(.085,.078,.06),vec3(.11,.095,.066),nz.b)*(.7+.6*nf.g), dirt=mix(vec3(.12,.082,.05),vec3(.2,.145,.09),nz.b);
    float gr=texture2D(noiseT,P.xz*3.3).g, peb=smoothstep(.62,.8,texture2D(noiseT,P.zx*5.1).r); dirt*=(.55+.35*nf.r+.5*gr)*(1.-.35*smoothstep(.35,.7,nz.a)); dirt=mix(dirt,vec3(.26,.24,.2),peb*.5*(1.-smoothstep(8.,30.,L))); alb=mix(alb,mix(dirt,grass*.9,smoothstep(.45,.75,nf.g+nz.r-.45)*.35),m.b*.95); float yard=smoothstep(70.,110.,length(P.xz)); alb=mix(alb,mix(mix(vec3(.17,.155,.13),vec3(.125,.12,.11),nz.g)*(.5+.55*texture2D(noiseT,P.xz*2.3).g+.55*gr)*(1.-.3*smoothstep(.45,.75,nb.r)),mix(vec3(.105,.095,.075),grass,smoothstep(.42,.6,nz.r*.6+nb.g*.5)*.8),yard),mix(smoothstep(.3,.7,m.a+(nf.g-.5)*.9+(nz.r-.5)*.5),m.a*smoothstep(.2,.55,m.a+nz.b-.45),yard)); alb=mix(alb,road,smoothstep(.5,.85,m.g+(nz.a-.5)*.3)*.85); vec2 ub=abs(P.xz-vec2(4.,28.))-vec2(5.5,58.); alb=mix(alb,vec3(.15,.14,.12)*(.6+.6*nf.g)*(.7+.5*nz.b),(1.-smoothstep(-.5,1.2,max(ub.x,ub.y)+nz.r))*built);
    float nr=1.-smoothstep(28.,70.,L); vec3 tb=vec3(0.,1.,0.);
    if(nr>.01&&tea<.9){ vec3 c1,n1,c2,n2; tile(gsC,gsN,gsM.rgb,.52,c1,n1); tile(gvC,gvN,gvM.rgb,.5,c2,n2); float hard=max(smoothstep(.3,.7,m.a+(nf.g-.5)*.9+(nz.r-.5)*.5)*(1.-yard*.6),max(m.b*.95*(1.-smoothstep(.45,.75,nf.g+nz.r-.45)*.35),smoothstep(.5,.85,m.g+(nz.a-.5)*.3)*.85)); hard=smoothstep(.3,.7,hard+(n2.y-n1.y)*.45); vec3 q=mix(c1,mix(vec3(1.),c2,.92),hard); alb*=mix(vec3(1.),q,nr*(1.-tea)); tb=mix(tb,mix(n1,n2,hard),nr*(1.-tea)); }
    if(max(abs(P.x),abs(P.z))>376.) alb=mix(alb,farCover(P),smoothstep(376.,384.,max(abs(P.x),abs(P.z))));
    nn=normalize(nn*(1.-.3*nr)+vec3(tb.x,0.,tb.z)*.9); float tao=mix(1.,tb.y*tb.y*.7+tb.y*.75,step(.001,1.-tb.y)); float s=sunAt(P)*mix(1.,smoothstep(.1,.6,tb.y),.75*step(.001,1.-tb.y)), o=openAt(P)*tao, nl=max(dot(nn,sunDir),0.);
    float back=pow(max(dot(normalize(P-cameraPosition),sunDir),0.),3.)*tea*.5;
    vec3 col=alb*(sunCol*s*(nl+back*.5)+ambient(nn)*o*mix(1.,.55+.6*prof,keep*tea*(1.-inst)));
    gl_FragColor=vec4(show(air(col,P)),1.);
  }`, { covT, phT, nearT, topT: d.topU, ...d.gtiles, row: { value: d.row }, bushR });
  const mid = material(VS, COVER + /* glsl */`
  void main(){ vec3 n=normalize(N); float a=texture2D(noiseT,P.xz*.06).r-.5,b=texture2D(noiseT,P.xz*.06).g-.5; float a2=texture2D(noiseT,P.xz*.19).b-.5,b2=texture2D(noiseT,P.xz*.19).a-.5; n=normalize(n+vec3(a,0.,b)*.9+vec3(a2,0.,b2)*.7);
    vec3 al=farCover(P); float s=sunAt(P); vec3 col=al*(sunCol*s*max(dot(n,sunDir),0.)+ambient(n)*openAt(P)); gl_FragColor=vec4(show(air(col,P)),1.); }`, { covT });
  const far = material(VS, /* glsl */`varying vec3 P,N; void main(){ vec3 n=normalize(N); float a=texture2D(noiseT,P.xz*.004).r,b=texture2D(noiseT,P.xz*.019).g; n=normalize(n+vec3(a-.5,0.,b-.5)*.9);
    vec3 al=mix(vec3(.01,.022,.009),vec3(.032,.05,.018),a*.6+b*.5); vec3 col=al*(sunCol*max(dot(n,sunDir),0.)*.9+ambient(n)); gl_FragColor=vec4(show(air(col,P)),1.); }`);
  const a = new THREE.Mesh(patch(d.hn, 257, 384), near), b = new THREE.Mesh(d.lite ? patch(thin(d.hm, 257), 129, 1536, 384) : patch(d.hm, 257, 1536, 384), mid), c = new THREE.Mesh(d.lite ? patch(thin(d.hf, 193), 97, 9216, 1500) : patch(d.hf, 193, 9216, 1500), far);
  const sk = new THREE.Mesh(skirt(d.hn, 257, 384, 6), mid), sk2 = new THREE.Mesh(skirt(d.hm, 257, 1536, 60), far);
  const gd = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 12 }); a.userData = { caster: true, depth: gd };
  const v = [], u = [], ix = []; for (const [w, t, q] of d.lines) { const k = q.length / 2; for (let i = 0; i < k; i++) { const x = q[i * 2] / 2, z = q[i * 2 + 1] / 2, i0 = Math.max(i - 1, 0), i1 = Math.min(i + 1, k - 1); let dx = (q[i1 * 2] - q[i0 * 2]), dz = (q[i1 * 2 + 1] - q[i0 * 2 + 1]); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; for (const sd of [-1, 1]) { const X = x - dz * w * .8 * sd, Z = z + dx * w * .8 * sd; v.push(X, Math.max(d.hgt(X, Z), d.hgt(x, z) - .4) + .5, Z); u.push(sd, i * 3.5, t); } if (i) { const s0 = v.length / 3 - 4; ix.push(s0, s0 + 2, s0 + 1, s0 + 1, s0 + 2, s0 + 3); } } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); lg.setAttribute('u', new THREE.Float32BufferAttribute(u, 3)); lg.setIndex(ix); lg.computeBoundingSphere();
  const strips = new THREE.Mesh(lg, material('attribute vec3 u;varying vec3 P,T;void main(){P=position;T=u;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', 'varying vec3 P,T;void main(){float e=texture2D(noiseT,P.xz*.11).r,g=texture2D(noiseT,P.xz*.5).g,x=abs(T.x);float a=1.-smoothstep(.45,.95,x+(e-.5)*.5);a*=openLand(P.xz);if(a<.02)discard;float rut=smoothstep(.1,.0,abs(x-.38)-.06);vec3 al=T.z>.5?mix(vec3(.13,.095,.06),vec3(.2,.155,.1),g)*(1.-.25*rut):vec3(.085,.084,.08)*(.8+.4*g);gl_FragColor=vec4(show(air(al*(sunCol*sunAt(P)*max(sunDir.y,0.)*.95+ambient(vec3(0.,1.,0.))*openAt(P)),P)),a);}', {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  strips.renderOrder = 2; strips.frustumCulled = false; grp.add(strips);
  for (const m of [a, b, c, sk, sk2]) { m.frustumCulled = false; grp.add(m); }
  a.userData.caster = true; return grp;
}
