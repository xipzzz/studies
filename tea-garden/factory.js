// Inside the factory: one room scene with baked light, machines that move, and the walk that follows the leaf.
// It is loaded only when somebody scrolls near it.
import * as THREE from './vendor/three.module.min.js';
import { SHOTS, isTall, fovFor, near, shotAt } from './stops.js';
import { createHeroes } from './hero.js';
import { unpack, lerp, clamp, smooth, rng, U } from './shared.js';

// look of each surface: colour, roughness, metal. Same order and numbers as in the light bake
const LOOK = [
  ['wall', .62, .55, .40, .85, 0], ['floor', .23, .20, .175, .38, 0], ['ceil', .60, .60, .56, .8, 0], ['steel', .42, .46, .44, .5, 0], ['frame', .30, .055, .03, .45, 0], ['out', 1, 1, 1, 1, 0], ['blue', .026, .155, .40, .28, 0], ['red', .42, .022, .018, .3, 0],
  ['brass', .78, .52, .20, .24, 1], ['iron', .07, .07, .075, .42, .6], ['zinc', .50, .52, .53, .42, .8], ['yellow', .66, .43, .08, .38, 0], ['wood', .26, .15, .08, .55, 0], ['leaf', .075, .155, .022, .5, 0], ['dhool', .17, .10, .03, .5, 0], ['black', .030, .021, .016, .6, 0],
  ['brick', .33, .13, .075, .85, 0], ['glow', 1, .35, .08, 1, 0], ['white', .8, .79, .75, .16, 0], ['liquor', .36, .09, .015, .06, 0], ['sack', .42, .31, .18, .9, 0], ['log', .30, .20, .12, .8, 0], ['perspex', .55, .62, .62, .15, 0], ['panel', .78, .77, .70, .25, 0],
  ['rubber', .05, .045, .04, .6, 0], ['lamp', 1, .86, .62, 1, 0], ['plank', .27, .17, .095, .42, 0], ['concrete', .36, .35, .33, .75, 0], ['slab', .4, .4, .4, .8, 0], ['chute', .62, .44, .06, .4, 0], ['green', .06, .20, .13, .32, 0]];
// light from the windows, from the sun and from the lamps, at each time of day
const DAY = {
  morning: { sky: [.92, 1, 1.08], sun: [1.25, .98, .66], lamp: [.42, .31, .19], out: 2.6, expo: .98 },
  noon: { sky: [1.3, 1.36, 1.38], sun: [.95, .88, .74], lamp: [.2, .15, .09], out: 3.4, expo: .88 },
  evening: { sky: [.66, .60, .62], sun: [1.5, .78, .34], lamp: [.72, .52, .31], out: 1.9, expo: 1.08 },
  night: { sky: [.035, .055, .1], sun: [.02, .035, .06], lamp: [1.1, .8, .48], out: .5, expo: 1.18 },
};
// the walk: k = moment (0 the show room, 1 the hall, 2 upstairs, 3 rolling, 4 turning copper, 5 drying, 6 sorting, 7 tasting). x along, y across, z up. pt and lt for a tall phone screen
const stand = n => { const s = SHOTS[n], o = { p: s.wide.eye, l: s.wide.aim || s.wide.look, pt: s.tall.eye, lt: s.tall.aim || s.tall.look }; return [-.16, .16].filter(d => s.k + d < 7).map(d => ({ k: s.k + d, ...o, v: s.v, vt: s.vt })).concat(s.k === 7 ? [{ k: 7, ...o, v: s.v * .97, vt: s.vt * .97 }] : []); }; // the camera stands still at a close look
const WALK = [
  { k: 0, p: [-16.2, -1.75, 1.6], l: [-10.6, 1.55, 1.3], pt: [-16.3, -1.9, 1.62], lt: [-11.3, 1.5, 1.45] },
  { k: .10, p: [-12.6, -.9, 1.62], l: [-10.4, 1.9, 1.55], pt: [-12.4, -1.1, 1.62], lt: [-10.3, 1.9, 1.45] },
  { k: .22, p: [-10.3, -.72, 1.62], l: [-10.0, 1.9, 1.52], pt: [-10.2, -.95, 1.62], lt: [-10.05, 1.9, 1.35] },
  { k: .35, p: [-8.2, -.72, 1.62], l: [-8.0, 1.9, 1.52], pt: [-8.2, -.95, 1.62], lt: [-8.05, 1.9, 1.35] },
  { k: .48, p: [-6.2, -.72, 1.62], l: [-6.0, 1.9, 1.52], pt: [-6.2, -.95, 1.62], lt: [-6.05, 1.9, 1.35] },
  { k: .61, p: [-4.2, -.72, 1.62], l: [-4.0, 1.9, 1.52], pt: [-4.2, -.95, 1.62], lt: [-4.05, 1.9, 1.35] },
  { k: .74, p: [-2.4, -.72, 1.62], l: [-1.9, 1.9, 1.52], pt: [-2.3, -.95, 1.62], lt: [-1.95, 1.9, 1.35] },
  { k: .88, p: [-.9, -.1, 1.68], l: [6, 0, 1.6] },
  ...stand('hall'),
  { k: 1.28, p: [1.45, 3.9, 2.05], l: [7, 5.0, 2.9] },
  { k: 1.45, p: [3.1, 5.38, 2.75], l: [9, 5.0, 4.7] },
  { k: 1.64, p: [6.9, 5.3, 5.95], l: [13, 1.6, 5.7] },
  { k: 1.78, p: [8.6, 2.6, 6.3], l: [16, -2.6, 5.5] },
  ...stand('soft'),
  { k: 2.3, p: [12.5, -1.0, 6.15], l: [13.0, -1.9, 4.2] },
  { k: 2.42, p: [12.2, 0, 5.7], l: [13.4, -1.6, 2.6] },
  { k: 2.68, p: [12.2, -.05, 3.2], l: [14.8, -3.4, 1.4] },
  ...stand('rolled'),
  { k: 3.4, p: [17.6, -.35, 1.7], l: [23.5, -3.4, 1.15] },
  ...stand('copper'),
  { k: 4.45, p: [27.2, -.45, 1.68], l: [34, -3.1, 1.5] },
  ...stand('dried'),
  { k: 5.5, p: [39.3, .6, 1.8], l: [37.6, 3.2, 1.1] },
  ...stand('sorted'),
  ...stand('cup'),
];
const PAN = [[-10.1, -.05], [-8.1, .03], [-6.1, -.02], [-4.1, .03], [-2.1, .06]]; // the five hanging panels, left to right
const B3 = (x, y, z) => new THREE.Vector3(x, z, -y), pic = t => { const i = t.image; if (i.data) return i; const c = document.createElement('canvas'); c.width = i.naturalWidth || i.width; c.height = i.naturalHeight || i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const w = c.width, h = c.height, s = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) o.set(s.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); return { data: o, width: w, height: h }; };

const VS = /* glsl */`
precision highp float; attribute vec4 misc; attribute vec3 light; uniform float time; uniform vec4 aC[AN],aD[AN]; uniform float aP[AN];
varying vec3 P,N,Q,Lv; varying vec2 uvL; flat varying vec4 M;
vec3 turn(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
void main(){ vec3 p=position*.001+vec3(13.,5.,0.), n=normal/127.; Q=p; M=misc; uvL=uv/65535.; Lv=light/255.; int a=int(misc.y+.5); float t=aC[a].w, w=aD[a].w*time+aP[a];
  if(t>2.5) p+=vec3(sin(w),.35*sin(w),0.)*aD[a].x; else if(t>1.5){ p=aC[a].xyz+turn(p-aC[a].xyz,aD[a].xyz,w); n=turn(n,aD[a].xyz,w); } else if(t>.5) p+=vec3(cos(w),0.,sin(w))*aD[a].x;
  P=p; N=n; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const HEAD = f => f.slice(0, f.indexOf('void bed(')).replace(/varying vec3 P,N,Q,Lv;[^\n]*\n/, '').replace(/uniform vec3 alb.*?;/, '').replace(/uniform vec2 rm.*?;/, '');
const FS = /* glsl */`
precision highp float; precision highp sampler2DArray; uniform float time,lite,beltAir,run,nite; uniform vec3 skyC,sunC,lampC; uniform sampler2D noiseT,lmT,leafC,leafN,rollC,rollN,panT; uniform sampler2DArray envT; uniform vec3 alb[MN]; uniform vec2 rm[MN];
varying vec3 P,N,Q,Lv; varying vec2 uvL; flat varying vec4 M;
float sq(float x){return x*x;} float luma(vec3 c){return dot(c,vec3(.3,.5,.2));}
/* after closing time only one lamp is left on at each place */
float pool(vec3 p){ float d=9.; if(p.x<-.1) d=min(distance(p.xz,vec2(-13.5,0.)),distance(p.xz,vec2(-5.,0.))); else if(p.y>4.5) d=distance(p.xz,vec2(17.,2.6)); else { d=min(distance(p.xz,vec2(5.,0.)),distance(p.xz,vec2(15.,3.2))); d=min(d,distance(p.xz,vec2(27.,3.4))); d=min(d,distance(p.xz,vec2(38.,0.))); d=min(d,distance(p.xz,vec2(42.5,-3.))); } return mix(1.,.05+1.05*smoothstep(6.2,.8,d),nite); }
vec4 nz(vec2 p){ return texture2D(noiseT,p); }
vec3 env(vec3 d,float layer,float lod){ vec2 e=vec2(atan(d.z,d.x)*.1591549+.5,asin(clamp(d.y,-1.,1.))*.3183099+.5); vec2 dx=dFdx(d.xy)*0.; vec3 a=textureLod(envT,vec3(e,layer),lod).rgb,b=textureLod(envT,vec3(e,layer+5.),lod).rgb; return min((a*a*skyC*2.6+b*b*lampC*2.7)*12.,vec3(3.6)); }
// bounce the view line off the walls of the room, so windows mirror in the right place on the floor
vec3 room(vec3 p,vec3 r,vec3 lo,vec3 hi,vec3 c){ vec3 a=(hi-p)/r,b=(lo-p)/r,f=max(a,b); float t=max(min(min(f.x,f.y),f.z),0.); return normalize(p+r*t-c); }
vec3 mirror(vec3 p,vec3 r,float ro){ float lod=min(ro*7.,6.); r=normalize(r+1e-4);
  if(p.x<-.1) return env(room(p,r,vec3(-17.5,0.,-3.),vec3(-.2,3.45,3.),vec3(-9.,1.6,0.)),0.,lod); if(p.y>4.5) return env(room(p,r,vec3(0.,4.6,-7.),vec3(44.,8.6,7.),vec3(19.,6.2,0.)),4.,lod);
  vec3 lo=vec3(0.,0.,-7.),hi=vec3(44.,4.3,7.); float k=p.x<23.?clamp((p.x-15.)/5.,0.,1.):1.+clamp((p.x-28.)/5.,0.,1.), f=fract(k); float i=floor(k); if(i>1.5){i=1.;f=1.;} vec3 c0=i<.5?vec3(12.,1.9,.2):vec3(23.,1.8,0.), c1=i<.5?vec3(23.,1.8,0.):vec3(37.,1.8,-.3);
  vec3 a=f<.99?env(room(p,r,lo,hi,c0),1.+i,lod):vec3(0.), b=f>.01?env(room(p,r,lo,hi,c1),2.+i,lod):vec3(0.); return mix(a,b,f); }
void bed(sampler2D ct,sampler2D nt,vec2 st,inout vec3 c,inout vec3 n,float k){ vec3 q=texture2D(ct,st).rgb; c=q*q; vec3 m=texture2D(nt,st).rgb*2.-1.; n=normalize(n+vec3(m.x,0.,-m.y)*k); }
void main(){
  int m=int(M.x+.5); vec3 a=alb[m]; float ro=rm[m].x,me=rm[m].y,h=M.z/255.; vec3 n=normalize(N), V=normalize(cameraPosition-P); if(dot(n,V)<0.) n=-n;
  vec3 L=Lv; if(M.w>.5){ L=texture2D(lmT,uvL).rgb; } if(M.w<.5) L.b=min(L.b,m==7?.25:.42); if(m==8&&M.w<.5) L.r=max(L.r,.125); if(m==18&&Q.x>41.) L=vec3(.215,.04,.24)*(.8+.2*N.y); if(m==7&&distance(Q,vec3(38.2,.5,-3.19))<.13) L=vec3(.2,.0,.22); L=pow(L,vec3(1.85,1.95,1.85))*(Q.x>-.1?vec3(17.,17.,14.5):vec3(13.,11.5,12.)); vec3 an=abs(n); vec3 W=Q; vec2 st=an.y>.6?W.xz:an.x>.6?W.zy:W.xy; float dust=1., em=0., wet=0.; float big=nz(st*.061).r, mid=nz(st*.31+.3).g, fin=nz(st*1.9).b; float fw=fwidth(st.x)+fwidth(st.y);
  if(m==0){ // plaster: a green painted foot, water marks, scuffs
    a*=.86+.2*big+.1*(mid-.5); if(W.x>0.&&W.y<4.3){ float e=1.22+.012*(fin-.5); float d=smoothstep(e+fw,e-fw,W.y); a=mix(a,vec3(.15,.245,.195)*(.8+.35*mid),d); ro=mix(ro,.45,d); a=mix(a,vec3(.07,.09,.08),smoothstep(.022+fw,.01,abs(W.y-1.235))*.85); a*=mix(.62+.2*mid,1.,smoothstep(0.,.35,W.y-.12*mid)); float run=nz(vec2(st.x*.9,st.y*.045)).a; a*=1.-.16*smoothstep(.52,.8,run)*smoothstep(4.2,1.3,W.y); } n=normalize(n+.05*(nz(st*1.3).rgb-.5)); }
  else if(m==1||m==27){ a*=.72+.42*big+.28*(mid-.5)+.12*(fin-.5); if(m==1){ float spots=smoothstep(.62,.78,nz(st*.11+.5).b)*smoothstep(.4,.7,mid); a*=1.-.5*spots; ro=mix(.34+.3*mid-.14*big,.16,spots*.7); // swept cement with oil marks and a painted walk line
      float j=min(abs(fract(W.x/2.75)-.5)*2.75,abs(fract((W.z+1.2)/3.5)-.5)*3.5); a*=mix(.55,1.,smoothstep(.004,.012+fw,j)); float y=abs(abs(W.z)-1.02); float ln=smoothstep(.045+fw,.045-fw*.5,y)*step(.6,W.x)*step(W.x,41.); ln*=smoothstep(.3,.46,nz(st*.7).g+.12*fin); a=mix(a,vec3(.62,.43,.05)*(.7+.4*mid),ln*.9); ro=mix(ro,.5,ln); } }
  else if(m==2){ float w=an.y>.6?fract(W.x/.145):fract(W.y/.2); float s=smoothstep(.0,.05+fw*3.,min(w,1.-w)); float bd=an.y>.6?floor(W.x/.145):0.; a*=(.84+.2*fract(sin(bd*12.99)*437.5))*(.82+.25*big)*mix(.55,1.,s); a*=mix(vec3(1.),vec3(.86,.78,.66),smoothstep(.55,.85,mid)*.5); }
  else if(m==26){ float q=W.x<0.?W.z/.12:W.z/.16,b=floor(q),w=fract(q); float id=fract(sin(b*78.233)*43758.5), lx=fract(W.x/3.1+id); float s=smoothstep(0.,.03+fw*4.,min(w,1.-w))*smoothstep(0.,.0015+fw*.4,min(lx,1.-lx)); float gr=nz(vec2(W.x*.22+id*7.,W.z*2.6)).r, g2=nz(vec2(W.x*.9+id*3.,W.z*9.)).g; a*=(.68+.5*id)*(.7+.42*gr+.25*(g2-.5))*mix(.3,1.,s); if(W.x>0.) a=mix(a*1.05,vec3(.21,.17,.13)*(.7+.5*gr),.5); ro=.36+.3*g2+.1*big; n.xz+=.03*(g2-.5); n=normalize(n); }
  else if(m==12){ float g=nz(an.y>.6?W.xz*vec2(.35,3.):an.x>.6?vec2(W.y*.35,W.z*3.)+h:vec2(W.x*.3,W.y*3.)+h).r; a*=(.7+.5*h)*(.62+.7*g); ro=.45+.25*g; }
  else if(m==21){ // cut logs: growth rings, a dark middle, drying cracks, and bark round the edge
    vec2 q=vec2(W.x+17.5,W.y); float bay=floor(q.x/2.875); q.x-=bay*2.875; float r=floor((q.y-.09)/.17+.5), od=mod(r,2.)*.084, c=floor((q.x-.1-od)/.1685+.5); vec2 o=q-vec2(.1+c*.1685+od,.09+r*.17); float id=fract(sin(dot(vec2(c+bay*17.,r),vec2(12.98,78.2)))*43758.5), id2=fract(id*91.7); o+=.006*(vec2(id,id2)-.5); float d=length(o), an2=atan(o.y,o.x);
    vec4 z=nz(o*2.3+id*7.); float end=smoothstep(.6,.9,an.z), rr=d*(1.+.10*sin(an2*2.+id*6.)+.05*sin(an2*5.+id2*9.))+.004*(z.r-.5), fr=150.+90.*id2, ring=.5+.5*sin(rr*6.283*fr*.16*6.); ring=mix(.5,ring,clamp(1.-fw*22.,0.,1.)); float crack=smoothstep(.985,1.,cos((an2-id*6.283)*(id2>.5?1.:3.)*.5+.25*(z.g-.5)))*smoothstep(.0,.02,d)*smoothstep(.085,.04,d)*step(.3,id);
    vec3 wood=mix(vec3(.42,.27,.145),vec3(.60,.43,.26),id)*(.72+.42*h); wood*=.80+.30*ring; wood=mix(wood,wood*vec3(.62,.48,.38),smoothstep(.034,.008,rr)*.75); wood*=mix(1.,.5,smoothstep(.056,.072,d)); wood*=1.-.75*crack; wood*=.82+.36*z.b; wood=mix(wood,vec3(dot(wood,vec3(.33))),.25*id2);
    vec3 bark=vec3(.15,.10,.065)*(.6+.8*nz(vec2(an2*.35+id,W.z*3.)).r); a=mix(bark,wood,end); ro=mix(.9,.7,end); n=normalize(n+(1.-end)*.25*(nz(vec2(an2*.5+id,W.z*4.)).rgb-.5)); }
  else if(m==16){ vec2 b=an.y>.6?W.xz:an.x>.6?W.zy:W.xy; b/=vec2(.225,.075); b.x+=.5*mod(floor(b.y),2.); vec2 i=floor(b),f=fract(b); float e=smoothstep(0.,.09+fw*6.,min(f.y,1.-f.y))*smoothstep(0.,.035+fw*3.,min(f.x,1.-f.x)); float id=fract(sin(dot(i,vec2(12.98,78.2)))*43758.5); a=mix(vec3(.34,.31,.27),a*(.62+.62*id)*(.75+.5*fin),e); a*=mix(.45,1.,smoothstep(.2,1.5,length(W.xy-vec2(40.,1.35))*.9+.4*mid)); n=normalize(n+(1.-e)*.3*(nz(b*.1).rgb-.5)); }
  else if(m==13){ if(M.w>.5){ bed(leafC,leafN,W.xz/1.2,a,n,.75); a=a/1.6; ro=.42; a*=.85+.35*big; } else { a=mix(vec3(.075,.15,.02),vec3(.15,.25,.05),h*h)*(h>.9?vec3(1.5,1.1,2.):vec3(1.)); ro=.4; } }
  else if(m==14){ float mv=M.w>.5?time*.035:0.; vec3 g=vec3(0.); if(M.w>.5||M.z<300.){ vec2 u=(an.y>.35?W.xz:st); u.x-=mv; bed(rollC,rollN,u/.34,g,n,.8); } float x=smoothstep(23.4,31.2,W.x+1.1*(nz(vec2((W.x-mv)*.21,W.z*.3)).r-.5)); if(W.x<22.9) x=W.x<21.5?0.:.02; else x=mix(x,clamp(beltAir*.5+.12*(nz(W.xz*.6).g-.5),0.,1.),smoothstep(28.5,25.5,W.x)); vec3 tint=mix(mix(vec3(.25,.37,.055),vec3(.42,.33,.07),smoothstep(0.,.45,x)),vec3(.36,.155,.07),smoothstep(.3,.9,x)); a=tint*min(luma(g)*3.1+.05,1.5)*.58; a*=mix(1.,.34,clamp(beltAir-2.,0.,1.)*smoothstep(28.5,25.5,W.x)*step(22.9,W.x)); a=mix(a,vec3(luma(a)),mix(.14,.10,smoothstep(.5,1.,x))); ro=.42; }
  else if(m==15){ vec3 g; bed(rollC,rollN,(an.y>.3?W.xz:st)/.2,g,n,.9); a=vec3(.060,.040,.029)*min(luma(g)*4.2+.15,2.2); ro=.5; }
  else if(m==8){ float s=an.y>.8?nz(st*vec2(.7,2.2)).r:nz(vec2(atan(n.z,n.x)*1.3,W.y*7.)).r, t=nz(st*.9).g; a=mix(a,vec3(.42,.27,.12),smoothstep(.5,.85,t)*.45); ro=.16+.2*s+.16*smoothstep(.45,.8,t); n=normalize(n+.035*(nz(W.xy*vec2(.6,5.)+W.z).rgb-.5)); }
  else if(m==6||m==7||m==11||m==29||m==30||m==3||m==4){ // old paint: worn at the edges, oily low down
    float c=nz(st*1.25+h).g*.6+nz(st*4.3).r*.4; float chip=smoothstep(.815,.84,c+.03*big); a*=.8+.28*mid+.12*(fin-.5); a=mix(a,mix(vec3(.10,.065,.045),vec3(.2,.19,.18),fin),chip*.85); ro=mix(ro+.16*(mid-.5),.6,chip); n=normalize(n+.03*(nz(st*2.1).rgb-.5)); a*=mix(vec3(.62,.56,.5),vec3(1.),smoothstep(.05,.45,L.r+L.b*1.5)); }
  else if(m==10){ float sp=nz(st*1.7).r; a*=.72+.4*sp; ro=.3+.28*mid; if(W.y>4.6) a*=.85; }
  else if(m==20){ vec2 w=sin(vec2(W.x+W.z,W.y)*520.); a*=(.82+.16*w.x*w.y*(1.-min(1.,fw*90.)))*(.75+.4*mid); }
  else if(m==23){ float i=clamp(floor((Q.x+11.1)*.5),0.,4.), u=clamp(uvL.x*5.-i,.004,.996), c=mod(i,3.), w=i<2.5?1.:0.; vec3 q=texture2D(panT,vec2((c+u)/3.,(w+uvL.y)*.5)).rgb; a=q*q*.9; ro=.34; }
  else if(m==17){ float f=nz(vec2(W.x*.8,W.y*.6-time*.35)).r*nz(vec2(W.x*1.7+.3,W.y*1.1-time*.6)).g; em=1.; a=mix(vec3(1.9,.24,.03),vec3(9.,3.6,.8),smoothstep(.14,.42,f))*(.9+.15*sin(time*7.)*sin(time*4.3))*mix(.012,1.,run); }
  else if(m==25){ em=1.; a=vec3(9.,7.2,4.6)*clamp(luma(lampC)*2.,.15,1.4)*mix(1.,.01+smoothstep(.72,.8,pool(P)),nite); if(W.y>4.6) a=mix(a,a.ggg*vec3(.9,1.,1.05),.7); }
  else if(m==9||m==24){ a*=.7+.6*mid; ro+=.2*(fin-.5); }
  if(em>.5){ gl_FragColor=vec4(a,1.); return; }
  // dirt settles where little light gets in
  float amb=L.r+L.b*.9; a*=mix(.8,1.,smoothstep(.0,.3,amb));
  float fire=smoothstep(5.5,.6,distance(P,vec3(40.,.9,1.9)))*step(34.,P.x)*run; vec3 lc=mix(lampC*pool(P),vec3(1.15,.40,.11)*(.55+.06*sin(time*8.)*sin(time*5.1)),fire);
  vec3 E=skyC*L.r+sunC*L.g+lc*L.b; float nv=max(dot(n,V),.02); vec3 F0=mix(vec3(.04),a,me), F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.); vec3 R=mirror(P,reflect(-V,n),ro); R=mix(R,E*.62+.03*skyC,.1+.45*me*smoothstep(-.1,.1,Q.x));
  float oc=clamp(amb*1.7+.06,0.,1.); oc=mix(oc,1.,.25); vec3 c=a*(1.-me)*E*(1.-F)+F*R*oc+a*me*E*(Q.x>0.?.42:.2);
  c=mix(c,(skyC*.34+sunC*.05+lampC*.16),1.-exp(-length(P-cameraPosition)*.0055)); gl_FragColor=vec4(clamp(c,0.,30.),1.); }`;

export async function createFactory(renderer, d) {
  const sm = d.lite ? '-s' : '', names = ['fac-a', 'fac-b', 'fac-c', 'fac-env', 'fac-leaf-c', 'fac-leaf-n', 'fac-roll-c', 'fac-roll-n', 'fac-panels'], [D, ...T] = await Promise.all([import('./factory-data.js').then(m => m.default), ...names.map(n => d.img(n + sm))]);
  const col = async (k, A, n) => { const s = await unpack(D[k], A), N = D.n, o = new A(N * n); for (let c = 0; c < n; c++) for (let i = 0; i < N; i++) o[i * n + c] = s[c * N + i]; return o; };
  const g = new THREE.BufferGeometry(), [pos, nrm, uv, misc, light, di] = await Promise.all([col('pos', Int16Array, 3), col('nrm', Int8Array, 3), col('uv', Uint16Array, 2), col('misc', Uint8Array, 4), col('light', Uint8Array, 3), unpack(D.idx, Int32Array)]), idx = new Uint32Array(di.length); for (let i = 0, s = 0; i < di.length; i++) idx[i] = s += di[i];
  for (const [k, a, n] of [['position', pos, 3], ['normal', nrm, 3], ['uv', uv, 2], ['misc', misc, 4], ['light', light, 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, n)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(13, 5, 0), 60);
  // three grey light pictures become one
  const size = T[0].image, lm = new THREE.WebGLRenderTarget(size.width, size.height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: d.lite ? 2 : 4 }), jm = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D a,b,c; void main(){ gl_FragColor=vec4(texture2D(a,v).g,texture2D(b,v).g,texture2D(c,v).g,1.); }', uniforms: { a: { value: T[0] }, b: { value: T[1] }, c: { value: T[2] } }, depthTest: false, depthWrite: false }), js = new THREE.Scene(), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), jm); qm.frustumCulled = false; js.add(qm);
  for (const t of T.slice(0, 3)) { t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; } renderer.setRenderTarget(lm); renderer.render(js, new THREE.Camera()); renderer.setRenderTarget(null); T.slice(0, 3).forEach(t => t.dispose());
  for (const t of T.slice(4)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = d.lite ? 4 : 8; }
  const e = pic(T[3]), ew = e.width / 2, eh = e.height / 5, ed = new Uint8Array(ew * eh * 4 * 10); for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) for (let y = 0; y < eh; y++) { const s = (((4 - i) * eh + y) * e.width + k * ew) * 4; ed.set(e.data.subarray(s, s + ew * 4), ((k * 5 + i) * eh + y) * ew * 4); }
  const env = new THREE.DataArrayTexture(ed, ew, eh, 10); env.format = THREE.RGBAFormat; env.wrapS = THREE.RepeatWrapping; env.magFilter = THREE.LinearFilter; env.minFilter = THREE.LinearMipmapLinearFilter; env.generateMipmaps = true; env.needsUpdate = true;
  const C3 = () => ({ value: new THREE.Color() }), time = { value: 0 }, air = { value: 0 }, run = { value: 1 }, nite = { value: 0 }, skyC = C3(), sunC = C3(), lampC = C3(), glare = { value: 1 }, V4 = (a, i) => D.anim.map(q => new THREE.Vector4(...i.map(j => q[j] || 0))), flat = q => q[0] === 1 || q[0] === 3;
  const u = { beltAir: { value: 2 }, time, run, nite, skyC, sunC, lampC, noiseT: U.noiseT, lmT: { value: lm.texture }, envT: { value: env }, leafC: { value: T[4] }, leafN: { value: T[5] }, rollC: { value: T[6] }, rollN: { value: T[7] }, panT: { value: T[8] }, alb: { value: LOOK.map(l => new THREE.Vector3(l[1], l[2], l[3])) }, rm: { value: LOOK.map(l => new THREE.Vector2(l[4], l[5])) }, aC: { value: V4(D.anim, [1, 2, 3, 0]) }, aD: { value: V4(D.anim, [4, 5, 6, 7]) }, aP: { value: D.anim.map(q => q[8] || 0) }, lite: { value: d.lite ? 1 : 0 } };
  const fix = s => s.replace(/AN\b/g, D.anim.length).replace(/MN\b/g, LOOK.length), mat = new THREE.ShaderMaterial({ vertexShader: fix(VS), fragmentShader: fix(FS), uniforms: u, side: THREE.DoubleSide }), scene = new THREE.Scene(), mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
  // the hills behind the glass, soft and too bright, as a camera would see them
  const bg = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { noiseT: U.noiseT, skyC, sunC, glare, horizon: U.horizon, zenith: U.zenith }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }', fragmentShader: /* glsl */`varying vec3 d; uniform sampler2D noiseT; uniform vec3 skyC,sunC,horizon,zenith; uniform float glare; float N(float x,float s){ return texture2D(noiseT,vec2(x*s,.37+s)).r; }
    void main(){ vec3 v=normalize(d); float a=atan(v.z,v.x)*.1591549,y=v.y; vec3 sky=mix(horizon,zenith,smoothstep(0.,.9,y)*.7); float h1=.02+.2*N(a,1.)+.05*N(a,5.), h2=-.05+.17*N(a+.3,2.)+.02*N(a,9.), h3=-.16+.14*N(a+.6,2.); vec3 c=sky*1.1; float l=dot(skyC,vec3(.33));
    vec2 q=vec2(a*3.,y*2.); float tr=texture2D(noiseT,q*vec2(9.,7.)).g*.6+texture2D(noiseT,q*vec2(27.,21.)).b*.4; c=mix(c,mix(sky*.7,vec3(.09,.16,.11)*l*(.6+tr),.45),smoothstep(h1+.008,h1-.008,y)); c=mix(c,mix(sky*.5,vec3(.06,.13,.05)*l*(.5+1.1*tr),.72),smoothstep(h2+.008,h2-.008,y)); float rows=.88+.12*sin((y+.06*sin(a*40.))*210.); c=mix(c,mix(sky*.45,vec3(.12,.19,.07)*(skyC*.8+sunC*.4)*rows*(.7+.6*tr),.7),smoothstep(h3+.006,h3-.006,y)*.95); c=mix(c,vec3(dot(c,vec3(.33)))*1.1+sky*.22,.3); gl_FragColor=vec4(c*glare*1.45,1.); }` })); bg.frustumCulled = false; bg.renderOrder = -1; scene.add(bg);
  // sun beams through the windows, with dust in them
  const sun = B3(-.36, .62, -.52).normalize(), bp = [], bu = [], bi = []; const beam = (x0, x1, z0, z1, floor) => { for (let s = 0; s < 6; s++) { const f = (s + .5) / 6, x = lerp(x0, x1, f), k = bp.length / 3, top = B3(x, -6.95, z1), bot = B3(x, -6.95, z0), t = (z1 - floor) / .88 * 1.0; for (const [p, v] of [[top, 1], [bot, 0]]) for (const q of [0, 1]) { const o = p.clone().addScaledVector(sun, q * t / .6); bp.push(o.x, o.y, o.z); bu.push(q, v); } bi.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } };
  for (let i = 0; i < 8; i++) { beam(i * 5.5 + .75, i * 5.5 + 4.75, 1.25, 3.35, 0); beam(i * 5.5 + .5, i * 5.5 + 5, 5.55, 6.85, 4.6); } for (let i = 0; i < 6; i++) { const a = -17.5 + i * 2.875, k0 = bp.length; beam(a + .1, a + 2.8, .1, 2.75, 0); for (let j = k0 + 2; j < bp.length; j += 3) bp[j] -= 3.95; }
  const bgq = new THREE.BufferGeometry(); bgq.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bgq.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bgq.setIndex(bi);
  const beams = new THREE.Mesh(bgq, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { sunC, noiseT: U.noiseT, time: air }, vertexShader: 'varying vec2 v; varying vec3 P; void main(){ v=uv; P=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; varying vec3 P; uniform sampler2D noiseT; uniform vec3 sunC; uniform float time; void main(){ float d=distance(P,cameraPosition), n=texture2D(noiseT,P.xy*.13+vec2(time*.006,-time*.004)).r*.6+texture2D(noiseT,P.zy*.31-time*.009).g*.4; float k=smoothstep(0.,.08,v.x)*pow(max(1.-v.x,0.),1.3)*smoothstep(0.,.22,v.y)*smoothstep(1.,.78,v.y)*smoothstep(.5,3.,d)*smoothstep(28.,10.,d)*step(.02,P.y); gl_FragColor=vec4(sunC*k*(.35+1.1*n)*.075,1.); }' })); beams.frustumCulled = false; beams.renderOrder = 5; scene.add(beams);
  // dust in the air, steam over the dryer
  const R = rng(8), n = d.lite ? 240 : 600, dp = new Float32Array(n * 3), dk = new Float32Array(n * 2); for (let i = 0; i < n; i++) { dp.set([R() * 12 - 6, R() * 3.4, R() * 12 - 6], i * 3); dk.set([R(), R()], i * 2); } const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('k', new THREE.BufferAttribute(dk, 2));
  const px = { value: 1 }, dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: air, sunC, skyC, lampC, px }, vertexShader: 'attribute vec2 k; uniform float time,px; varying float a; void main(){ vec3 p=position+vec3(.05*sin(time*.3+k.x*40.)+time*.03*(k.x-.3),.06*sin(time*.23+k.y*30.)-time*.012,.05*cos(time*.27+k.y*50.)); vec3 c=cameraPosition-vec3(0.,1.5,0.); p=mod(p-c+6.,12.)-6.+c; vec4 q=viewMatrix*vec4(p,1.); float d=-q.z; gl_Position=projectionMatrix*q; gl_PointSize=clamp(px*(.0035+.004*k.y)/max(d,.3),1.,5.); a=smoothstep(.5,1.2,d)*smoothstep(6.,2.5,d)*(.25+.75*k.x); }', fragmentShader: 'varying float a; uniform vec3 sunC,skyC,lampC; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4((sunC*.5+skyC*.12+lampC*.3)*a*.55*smoothstep(.5,.1,r),1.); }' })); dust.frustumCulled = false; dust.renderOrder = 6; scene.add(dust);
  // loose leaf that the machines move: lifted by the air, pushed round the rolling table, carried on the belts, falling, and hopping down the sieves. kind, then four numbers of its own, then where it starts
  const Q = rng(31), mv = { a: [], b: [], c: [] }, put = (kind, n, f) => { n = Math.round(n * (d.lite ? .5 : 1)); for (let i = 0; i < n; i++) { const [x, y, z, len, wid = .22] = f(i); mv.a.push(kind, Q(), Q(), Q()); mv.b.push(x, y, z, len); mv.c.push(wid); } };
  put(0, 460, () => [14.4 + 7 * Q() ** 1.4, -2.95 + 1.8 * (Q() - .5), 5.545, .05 + .035 * Q(), .36]); for (const [x, y] of [[15, -4.15], [20.4, -4.2], [9.6, -4.2], [15, 4.15], [20.4, 4.2]]) put(1, x === 15 ? 900 : 260, () => [x, y, .675, .026 + .03 * Q(), .34]);
  for (const y of [-4.3, 4.3]) { put(2, y < 0 ? 620 : 200, () => [23.3 + 8.2 * Q(), y + 1.9 * (Q() - .5), .872, .018 + .02 * Q(), .32]); put(3, y < 0 ? 200 : 0, () => [31.3, y + 1.35 * (Q() - .5), .62, .016 + .018 * Q(), .32]); }
  put(4, 220, () => [37.72, -4.15 + 1.3 * (Q() - .5), .95, .010 + .010 * Q(), .4]); for (let t = 0; t < 3; t++) put(5, 330, () => [38.0, 4.05 + 1.08 * (Q() - .5), [1.345, 1.145, .945][t], [.017, .012, .008][t] * (.8 + .5 * Q()), .42]); put(6, 90, () => [36.28, 4.05 + .7 * (Q() - .5), 1.62, .010 + .008 * Q(), .42]);
  const lg = new THREE.InstancedBufferGeometry(), lp = [], li = []; for (let i = 0; i <= 5; i++) for (const q of [-1, 0, 1]) lp.push(i / 5 - .5, q, 0); for (let i = 0; i < 5; i++) for (const j of [0, 1]) { const k = i * 3 + j; li.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setIndex(li); lg.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(mv.a), 4)); lg.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(mv.b), 4)); lg.setAttribute('w', new THREE.InstancedBufferAttribute(new Float32Array(mv.c), 1)); lg.instanceCount = mv.c.length;
  const loose = new THREE.Mesh(lg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time, run, skyC, sunC, lampC }, vertexShader: /* glsl */`attribute vec4 a,b; attribute float w; uniform float time,run; varying vec3 N,P,C,E; varying float G; uniform vec3 skyC,sunC,lampC;
    vec3 rz(vec3 v,float t){ float c=cos(t),s=sin(t); return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z); } vec3 rx(vec3 v,float t){ float c=cos(t),s=sin(t); return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z); }
    void main(){ float k=a.x, r1=a.y, r2=a.z, r3=a.w, L=b.w, ya=r1*6.283, ro=(r2-.5)*.9, u=position.x, v=position.y, hide=1.; vec3 o=b.xyz; bool strip=k>.5;
      float W=w*L*sqrt(max(0.,1.-4.*u*u))*.5+.0006; vec3 p, n; if(strip){ float an=v*2.4+u*(r3-.5)*9.+r2*6.; float q=W*.62; p=vec3(u*L,cos(an)*q,sin(an)*q+u*u*L*(r1-.5)*1.2); n=vec3(0.,cos(an),sin(an)); } else { p=vec3(u*L,v*W,(v*v*.35)*W+u*u*L*(.2+.7*r3)); n=normalize(vec3(-u*.8,-v*.5,1.)); }
      E=skyC*.55+sunC*.12+lampC*.30;
      if(k<.5){ float q=time*(.55+.5*r3)+r1*60., up=pow(max(sin(q),0.),5.)*run; o.z+=.005+.11*up*(.4+.6*r2); o.x+=.05*sin(q*.5)*r3; ro=ro*.8+up*sin(time*9.+r2*9.)*.7; ya+=up*1.3; C=mix(vec3(.065,.14,.02),vec3(.17,.27,.055),r3); E=skyC*.62+sunC*.10+lampC*.34; }
      else if(k<1.5){ float s=fract(time*.045*(.7+.6*r3)+r2), R=mix(.50,.885,pow(s,.7)), A=r1*6.283+time*(.62+.3*r3)+.12*sin(time*2.9+r2*6.); R=min(R+.022*sin(time*2.9+A),.89); float over=smoothstep(.93,1.,s); o+=vec3(cos(A)*(R+over*.10),sin(A)*(R+over*.10),.004+.012*r3+.018*run*abs(sin(time*5.+r2*40.))-over*over*.5); ya=A+1.57+(r3-.5)*1.5+time*.6; ro+=sin(time*3.+r1*20.)*.9; hide=smoothstep(0.,.05,s)*smoothstep(1.,mix(.9,.97,run),s); C=mix(vec3(.085,.115,.02),vec3(.20,.17,.04),r3); E=skyC*.5+sunC*.22+lampC*.34; }
      else if(k<2.5){ float x=mod(o.x-23.3+time*.035,8.2); o.x=23.3+x; float c=smoothstep(.02,.95,x/8.2+(r3-.5)*.22); C=mix(vec3(.12,.17,.025),vec3(.36,.115,.032),c)*(.7+.6*r2); o.z+=.004*r1; E=skyC*.6+sunC*.16+lampC*.32; }
      else if(k<3.5){ float s=fract(time*.045+r1); o.x+=.1+2.6*.829*s; o.z+=.14+2.6*.559*s+.02*r3; ya=r2*6.283; C=mix(vec3(.24,.075,.02),vec3(.38,.13,.036),r3); }
      else if(k<4.5){ float s=fract(time*(.55+.2*r3)+r1), f=min(s*1.5,1.); o.x+=.12+.45*r2*f; o.z-=.50*f*f-.02*r3; o.z=max(o.z,.44+.1*r2); ya+=s*9.; ro+=s*12.*step(s,.66); hide=smoothstep(0.,.06,s)*smoothstep(1.,.9,s)*run; C=vec3(.040,.026,.018)*(.7+r3); E*=.85; }
      else if(k<5.5){ float s=fract(time*(.085+.03*r3)+r1), g=s*1.16, x=-1.9+3.9*min(g,1.), fa=max(g-1.,0.)/.16; float hop=abs(sin(time*13.+r2*50.))*(.008+.05*r3*r3)*run; o.x+=x+fa*.42; o.z+=-x*.0852+hop*(1.-fa)-fa*fa*.55; float tray=b.z>1.25?0.:b.z>1.05?1.:2.; o.y=mix(o.y,mix(o.y,4.05-.85+.85*tray,.75),fa); ya+=time*3.*r3; ro+=sin(time*7.+r1*30.)*.6; hide=smoothstep(0.,.03,s)*smoothstep(1.,.985,s)*max(run,step(g,.98)); C=mix(vec3(.030,.020,.014),vec3(.13,.070,.036),r3*r3); E=skyC*.68+sunC*.2+lampC*.34; }
      else { float s=fract(time*(.9+.3*r3)+r1); o.z-=.27*s*s; o.x+=.06*(r2-.5); ro+=s*9.; hide=run; C=vec3(.045,.03,.02); }
      p*=hide; p=rz(rx(p,ro),ya)+o; n=rz(rx(n,ro),ya); N=vec3(n.x,n.z,-n.y); P=vec3(p.x,p.z,-p.y); G=k<.5?abs(v):.5; C*=.8+.4*fract(r1*91.); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`, fragmentShader: /* glsl */`varying vec3 N,P,C,E; varying float G; void main(){ vec3 n=normalize(N), V=normalize(cameraPosition-P); if(dot(n,V)<0.) n=-n; float w=.55+.45*n.y; vec3 c=C*E*w*(1.+.5*smoothstep(.16,.04,G)); vec3 h=normalize(V+vec3(-.25,.75,.55)); c+=E*.10*pow(max(dot(n,h),0.),22.); gl_FragColor=vec4(c,1.); }` })); loose.frustumCulled = false; scene.add(loose);
  const hero = await createHeroes(renderer, { img: d.img, lite: d.lite, air: u.beltAir, u, fix, head: HEAD(fix(FS)) }); scene.add(hero.grp); const more = async list => { for (const n of list) { await hero.add(n, (await import('./hero-' + n + '.js')).default); await new Promise(r => setTimeout(r)); } }; await more(['soft', 'rolled']); const rest = more(['copper', 'dried', 'sorted', 'cup']).catch(e => console.warn(e));
  await new Promise(r => setTimeout(r)); if (renderer.compile) renderer.compile(scene, d.cam);

  const mixC = (o, a, b, t) => o.value.setRGB(...[0, 1, 2].map(i => lerp(a[i], b[i], t))), K = WALK.map(k => ({ k: k.k, p: B3(...k.p), l: B3(...k.l), pt: B3(...(k.pt || k.p)), lt: B3(...(k.lt || k.l)), v: k.v || 52, vt: k.vt || 70 })), eye = new THREE.Vector3(), at = new THREE.Vector3(), tmp = new THREE.Vector3();
  const spline = (w, i, t, o) => { const N = K.length, G = j => K[clamp(j, 0, N - 1)][w], X = j => K[clamp(j, 0, N - 1)].k, h = X(i + 1) - X(i); for (const c of ['x', 'y', 'z']) { const a = G(i)[c], b = G(i + 1)[c], m = j => { const A = X(j) - X(j - 1), B = X(j + 1) - X(j); if (!A || !B) return 0; const q = (G(j)[c] - G(j - 1)[c]) / A, r = (G(j + 1)[c] - G(j)[c]) / B; return q * r <= 0 ? 0 : 2 * q * r / (q + r); }, t2 = t * t, t3 = t2 * t; o[c] = (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * b + (t3 - t2) * h * m(i + 1); } return o; };
  let was = 0; return {
    rest, hero, scene, mesh, beams, dust, loose, rolled: { rollC: T[6], rollN: T[7] }, lights: { skyC: skyC.value, sunC: sunC.value, lampC: lampC.value },
    pose(f, cam, yaw = 0, pitch = 0) { // f = moment, 0 to 7. Each stop is held a little
      f = clamp(f, 0, 7); const b = Math.floor(f), r = f - b; f = b + smooth(.1, .9, r) * .8 + r * .2; let i = 0; while (i < K.length - 2 && f > K[i + 1].k) i++; const t = (f - K[i].k) / (K[i + 1].k - K[i].k), sh = shotAt(f), nr = sh ? near(f, sh) : 0, tall = lerp(smooth(1.1, .5, cam.aspect), isTall(cam.aspect) ? 1 : 0, nr); yaw *= 1 - nr * .85; pitch *= 1 - nr * .85; this.at = f; spline('p', i, t, eye); spline('l', i, t, at); if (tall > 0) { eye.lerp(spline('pt', i, t, tmp), tall); at.lerp(spline('lt', i, t, tmp), tall); }
      cam.position.copy(eye); { const e = t * t * (3 - 2 * t), v = lerp(lerp(K[i].v, K[i + 1].v, e), lerp(K[i].vt, K[i + 1].vt, e), tall); cam.fov = nr > 0 ? lerp(v, Math.min(v, fovFor(sh[isTall(cam.aspect) ? 'tall' : 'wide'], cam.aspect, v)), nr) : v; } cam.updateProjectionMatrix(); tmp.subVectors(at, eye); const a = Math.atan2(tmp.x, tmp.z) + yaw, e2 = clamp(Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)) + pitch, -1.35, 1.2); at.set(Math.sin(a) * Math.cos(e2), Math.sin(e2), Math.cos(a) * Math.cos(e2)).add(eye); cam.up.set(0, 1, 0); cam.lookAt(at); cam.updateMatrixWorld();
    },
    set(k, v) { hero.set(k, v); },
    light(a, b, t) { const A = DAY[a], B = DAY[b]; mixC(skyC, A.sky, B.sky, t); mixC(sunC, A.sun, B.sun, t); mixC(lampC, A.lamp, B.lamp, t); nite.value = (a === 'night' ? 1 - t : 0) + (b === 'night' ? t : 0); glare.value = lerp(A.out, B.out, t); this.expo = lerp(A.expo, B.expo, t) * .8; },
    // where the panels are on the screen: four corners each, from 0 to 1, and how far away
    panels(cam) { return PAN.map(([x, a]) => { const c = Math.cos(a), d = Math.sin(a), q = []; let far = B3(x, 1.9, 1.62).distanceTo(cam.position), ok = far < 5.2 && cam.position.z > -1.7; for (const [u, v] of [[-.62, .75], [.62, .75], [.62, -.75], [-.62, -.75]]) { const p = B3(x + u * c, 1.9 + u * d, 1.62 + v).applyMatrix4(cam.matrixWorldInverse); if (p.z > -.3) ok = false; p.applyMatrix4(cam.projectionMatrix); q.push([p.x * .5 + .5, .5 - p.y * .5]); } return ok ? { q, far } : null; }); },
    update(s, h) { const dt = clamp(s - was, 0, .1), at = this.at || 0; run.value += (1 - nite.value - run.value) * (1 - Math.exp(-dt * 1.5)); if (nite.value === 1 && run.value < .004) run.value = 0; hero.update(dt, at); was = s; air.value = s; time.value += dt * Math.max(run.value, smooth(6.3, 6.7, at)); px.value = h; } // the machines slow down and stop at night. Only your own cup still moves,
  };
}
