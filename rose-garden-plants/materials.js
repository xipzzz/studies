// Plant surfaces. Every plant mesh carries: aA (tint, sway, and two values the surface uses)
// and aB (baked shade for the front and the back of the leaf).
import * as T from './three.module.min.js';
export const U = { time:{value:0}, sway:{value:1}, red:{value:1}, wet:{value:0}, wild:{value:0}, night:{value:0} };
const tl = new T.TextureLoader();
export const tex = (f,{rep=1,srgb=false,mirror=false}={})=>{ const t=tl.load('tex/'+f); t.wrapS=t.wrapT=mirror?T.MirroredRepeatWrapping:T.RepeatWrapping; t.repeat.set(rep,rep); t.flipY=false; t.anisotropy=8; if(srgb)t.colorSpace=T.SRGBColorSpace; return t; };

const VERT_PARS=`
attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec2 vB; varying vec2 vU; varying vec3 vO;
uniform float uTime,uSway,uS; uniform vec3 uLo;
vec3 swayAt(vec3 p,float f){ float t=uTime;
  return f*f*uSway*vec3(sin(t*.9+p.y*1.1+p.x*.7)*.05+sin(t*2.3+p.z*3.)*.012, sin(t*1.3+p.x*2.+p.z*1.7)*.022, cos(t*.7+p.y*.9+p.z*.6)*.04+cos(t*1.9+p.x*3.)*.012); }
`;
const FRAG_PARS=`
varying vec4 vA; varying vec2 vB; varying vec2 vU; varying vec3 vO;
uniform sampler2D uD; uniform float uTime,uRed,uWet,uDim,uFade; float gTrans; vec3 gTransCol; float gRough;
float luma(vec3 c){return dot(c,vec3(.25,.65,.1));}
`;
// light that shines through a thin leaf
const THROUGH=`
#include <lights_fragment_end>
{ float aoF = gl_FrontFacing? vB.x : vB.y; float aoBk = gl_FrontFacing? vB.y : vB.x;
#if NUM_DIR_LIGHTS > 0
  vec3 L0=directionalLights[0].direction; float bk=max(0.,dot(-normal,L0)); float sh=1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow dl=directionalLightShadows[0];
  sh=receiveShadow? getShadow(directionalShadowMap[0],dl.shadowMapSize,dl.shadowIntensity,dl.shadowBias-.0035,dl.shadowRadius,vDirectionalShadowCoord[0]):1.;
  #endif
  reflectedLight.directDiffuse+=gTransCol*directionalLights[0].color*(.25+.75*bk)*step(.001,bk)*bk*sh*gTrans*.55;
#endif
#ifdef ENVMAP_TYPE_CUBE_UV
  reflectedLight.indirectDiffuse+=gTransCol*getIBLIrradiance(-normal)*.318*gTrans*.45*aoBk;
#endif
  vec3 ab=max(vec3(aoF),pow(vec3(aoF),vec3(1.)-.55*clamp(diffuseColor.rgb*1.3,0.,1.)));
  reflectedLight.indirectDiffuse*=ab; reflectedLight.indirectSpecular*=mix(aoF*aoF,1.,.12); reflectedLight.directSpecular*=smoothstep(.0,.2,aoF);
  #ifdef USE_CLEARCOAT
  clearcoatSpecularIndirect*=aoF;
  #endif
}`;
function patch(m,{col,depth=null,extraV='',vPars='',instanced=false,S,Lo,d}){
  m.userData.dim={value:0}; m.userData.fade={value:1};
  const un=s=>{ Object.assign(s.uniforms,{uTime:U.time,uSway:U.sway,uRed:U.red,uWet:U.wet,uWild:U.wild,uD:{value:d||null},uS:{value:S||1},uLo:{value:Lo||new T.Vector3()},uDim:m.userData.dim,uFade:m.userData.fade}); };
  m.onBeforeCompile=s=>{ un(s);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT_PARS+vPars)
      .replace('#include <beginnormal_vertex>',instanced?extraV:'#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>',instanced?'vec3 transformed=fP;':`#include <begin_vertex>
        vA=aA; vB=aB.xy; vU=uv; vO=position*uS+uLo; transformed+=swayAt(vO,aA.y)/uS;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FRAG_PARS)
      .replace('#include <map_fragment>',`gTrans=0.;gTransCol=vec3(0.);gRough=roughness; vec3 det=texture2D(uD,vU).rgb;\n{${col}}\n
        float lu=luma(diffuseColor.rgb); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lu*.5+.02),uDim*.72); gTransCol=mix(gTransCol,vec3(lu*.4),uDim*.72); diffuseColor.a*=uFade;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRough;')
      .replace('#include <lights_fragment_end>',THROUGH); };
  m.customProgramCacheKey=()=>col+extraV; return m;
}
export const depthFor=(S,Lo,inst)=>{ const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uTime:U.time,uSway:U.sway,uS:{value:S},uLo:{value:Lo},uWild:U.wild});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VERT_PARS+(inst?inst.pars:'')).replace('#include <begin_vertex>',inst?inst.body+'\nvec3 transformed=fP;':'#include <begin_vertex>\n transformed+=swayAt(position*uS+uLo,aA.y)/uS;'); };
  m.customProgramCacheKey=()=>inst?'di':'d'; return m; };

const P=(o,c,ctx)=>patch(new T.MeshPhysicalMaterial({side:T.DoubleSide,...o}),{...c,...ctx});
const N=(f,s)=>({normalMap:tex(f),normalScale:new T.Vector2(s,s)});
const GREEN=`vec3 g=mix(vec3(.008,.036,.014),vec3(.020,.066,.021),det.g); g=mix(g,vec3(.085,.150,.045),det.r*.40); g=mix(g,vec3(.20,.24,.03),vA.z*.55*(1.-det.r*.5));
  if(!gl_FrontFacing) g=mix(g,vec3(.085,.165,.07),.62);`;
export const make={
 bract:(c)=>P({roughness:.56,...N('poin_n.jpg',.9),specularIntensity:.55},{d:tex('poin_d.jpg'),col:GREEN+`
  float n=det.g-.5; float k=uRed*1.55-vA.z*.95; float spread=mix(vU.x*.55,0.,clamp(k-.35,0.,1.));
  float r=smoothstep(.02,.42,k-spread+n*.35+det.r*.10); r*=mix(1.,smoothstep(1.-vA.w,1.-vA.w+.30,1.-vU.x*.55+n*.5+.12-abs(vU.y-.5)*.5),step(vA.w,.97));
  vec3 rd=mix(vec3(.50,.006,.018),vec3(.68,.016,.028),det.g); rd=mix(rd,vec3(.40,.004,.016),det.r*.5); rd*=mix(.90,1.08,vA.x); rd=mix(rd,rd*vec3(1.02,.9,1.35),step(.66,vA.x)*.5);
  vec3 turn=mix(vec3(.16,.13,.04),vec3(.60,.10,.09),r); if(!gl_FrontFacing) rd=mix(rd,vec3(.64,.060,.080),.5);
  vec3 col=mix(g*1.15,turn,smoothstep(0.,.5,r)); col=mix(col,rd,smoothstep(.35,1.,r)); diffuseColor.rgb=col; gTrans=.62; gTransCol=mix(vec3(.16,.34,.03),vec3(.92,.018,.030),smoothstep(.2,.9,r)); gRough=mix(.44,.60,r);`},c),
 leaf:(c)=>P({roughness:.42,...N('poin_n.jpg',1.0),specularIntensity:.8},{d:tex('poin_d.jpg'),col:GREEN+`diffuseColor.rgb=g*mix(.82,1.15,vA.x); gTrans=.38; gTransCol=vec3(.13,.30,.025); gRough=.33+.14*det.g;`},c),
 stem:(c)=>P({roughness:.5},{d:tex('pot_d.jpg'),col:`vec3 g=mix(vec3(.10,.17,.045),vec3(.16,.22,.07),det.r); vec3 rd=mix(vec3(.26,.045,.035),vec3(.36,.03,.03),vA.w); diffuseColor.rgb=mix(g,rd,vA.z*mix(.55,1.,uRed*vA.w+(1.-vA.w)*.6)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.11,.06),smoothstep(.3,.1,vA.x)*.8); gTrans=.15; gTransCol=vec3(.3,.3,.05);`},c),
 cyath:(c)=>P({roughness:.35},{d:tex('pot_d.jpg'),col:`float a=vA.x; vec3 cup=mix(vec3(.16,.30,.035),vec3(.30,.40,.05),clamp(vU.y*6.,0.,1.)); vec3 lip=vec3(.78,.50,.02); vec3 th=vec3(.45,.02,.02); vec3 tip=vec3(.72,.42,.03);
  diffuseColor.rgb=a<.2?cup:(a<.55?lip:(a<.8?th:tip)); gTrans=.2; gTransCol=vec3(.5,.5,.05); gRough=a>.2&&a<.55?.16:.45;`},c),
 pot:(c)=>P({roughness:.44,side:T.FrontSide},{d:tex('pot_d.jpg'),col:`vec2 q=vec2(vU.x,vU.y*1.2); vec3 e=texture2D(uD,q*.5).rgb; vec3 a=mix(vec3(.33,.066,.025),vec3(.42,.092,.037),e.r); a=mix(a,vec3(.56,.20,.10),e.b*.35); float dust=smoothstep(.75,.0,vO.y-uDust)*.35*texture2D(uD,q*1.7).r; a=mix(a,vec3(.30,.20,.13),dust); diffuseColor.rgb=a; gRough=.36+.22*e.g+dust*.5;`},c),
 soil:(c)=>P({roughness:.95,...N('soil_n.jpg',1.6)},{d:tex('soil_d.jpg'),col:`float chip=step(.0,vA.x)*vA.x; vec3 a=mix(vec3(.010,.007,.005),vec3(.060,.038,.024),det.r*det.r); a=mix(a,mix(vec3(.05,.03,.02),vec3(.19,.12,.07),vA.x),step(.02,abs(vA.x-.5))*.35); diffuseColor.rgb=a; gRough=.95;`},c),
 kleaf:(c)=>P({roughness:.46,specularIntensity:.7,side:T.FrontSide,...N('kal_n.jpg',.55),clearcoat:.12,clearcoatRoughness:.45},{d:tex('kal_d.jpg'),col:`vec3 g=mix(vec3(.012,.052,.016),vec3(.030,.098,.027),det.g); g=mix(g,vec3(.085,.19,.06),det.r*.16); g=mix(g,vec3(.15,.25,.075),vA.w*.55); g=mix(g,vec3(.23,.17,.05),smoothstep(.62,1.,vA.z)*.42); diffuseColor.rgb=g*mix(.85,1.2,vA.x); gTrans=.3; gTransCol=vec3(.14,.32,.03); gRough=.46+.16*det.g;`},c),
 kstem:(c)=>P({roughness:.45,side:T.FrontSide},{d:tex('pot_d.jpg'),col:`vec3 g=mix(vec3(.13,.23,.055),vec3(.21,.31,.085),det.r); g=mix(g,vec3(.24,.10,.045),(1.-smoothstep(.0,.55,vU.y))*(1.-vA.z)*.6); diffuseColor.rgb=g; gTrans=.25; gTransCol=vec3(.3,.42,.06);`},c),
 nleaf:(c)=>P({roughness:.34,...N('nep_n.jpg',.8),clearcoat:.15,clearcoatRoughness:.3},{d:tex('nep_d.jpg'),col:`vec3 g=mix(vec3(.032,.110,.014),vec3(.070,.180,.022),det.g); g=mix(g,vec3(.26,.36,.08),det.r*.55); g=mix(g,vec3(.20,.10,.03),smoothstep(.86,1.,vU.x)*.6); if(!gl_FrontFacing) g=mix(g,vec3(.17,.27,.09),.6); diffuseColor.rgb=g*mix(.85,1.15,vA.x); gTrans=.6; gTransCol=vec3(.28,.50,.03); gRough=.32+.12*det.g;`},c),
 tendril:(c)=>P({roughness:.45,side:T.FrontSide},{d:tex('pot_d.jpg'),col:`vec3 g=mix(vec3(.17,.22,.05),vec3(.26,.14,.05),det.r); g=mix(g,vec3(.15,.10,.06),step(.7,vA.x)); diffuseColor.rgb=g; gTrans=.2; gTransCol=vec3(.4,.3,.05);`},c),
 string:(c)=>P({roughness:.6},{d:tex('pot_d.jpg'),col:`diffuseColor.rgb=vec3(.46,.13,.06);`},c),
};
const SKIN=`float s=vA.z; vec3 deep=mix(vec3(.030,.006,.005),vec3(.060,.011,.007),det.b); vec3 warm=mix(vec3(.088,.014,.008),vec3(.145,.026,.011),det.b);
  float f=smoothstep(.05,.9,det.g+.25-s*.35); vec3 a=mix(deep,warm,f); float gr=smoothstep(.80,.97,s)*.35+vA.x*.10; a=mix(a,vec3(.27,.20,.055),gr*(1.-det.r)*.55); a=mix(a,vec3(.07,.008,.008),det.r*.60);`;
Object.assign(make,{
 pitcher:(c)=>P({roughness:.34,side:T.FrontSide,...N('skin_n.jpg',.5),clearcoat:.55,clearcoatRoughness:.22},{d:tex('skin_d.jpg'),col:SKIN+`diffuseColor.rgb=a; gTrans=.22; gTransCol=vec3(.50,.05,.02); gRough=.34+.14*det.g;`},c),
 panel:(c)=>P({roughness:.34,side:T.FrontSide,...N('skin_n.jpg',.5),clearcoat:.55,clearcoatRoughness:.22,transparent:true},{d:tex('skin_d.jpg'),col:SKIN+`vec3 i=mix(vec3(.30,.34,.10),vec3(.20,.05,.03),det.r*.7); diffuseColor.rgb=mix(a,i,step(.3,vA.w)); gTrans=.22; gTransCol=vec3(.50,.05,.02); gRough=.34+.14*det.g;`},c),
 lid:(c)=>P({roughness:.42,...N('nep_n.jpg',.6)},{d:tex('skin_d.jpg'),col:`vec3 a=mix(vec3(.085,.011,.008),vec3(.16,.026,.012),det.b); a=mix(a,vec3(.07,.01,.01),det.r*.5); if(!gl_FrontFacing) a=mix(a,vec3(.30,.16,.06),.5); diffuseColor.rgb=a; gTrans=.4; gTransCol=vec3(.50,.05,.02);`},c),
 lip:(c)=>P({roughness:.3,clearcoat:1,clearcoatRoughness:.12},{d:tex('skin_d.jpg'),col:`float r=.5+.5*cos(vU.x*6.2832/8.*100.); vec3 a=mix(vec3(.115,.007,.010),vec3(.30,.022,.022),r*.6+vA.z*.25); a=mix(a,vec3(.34,.22,.06),smoothstep(.22,.0,vA.z)*.5); a*=mix(1.,.72,uWet); diffuseColor.rgb=a; gTrans=.25; gTransCol=vec3(.7,.05,.03); gRough=mix(.40,.05,uWet);`},c),
 inner:(c)=>P({roughness:.4,...N('skin_n.jpg',.35),clearcoat:.5,clearcoatRoughness:.2},{d:tex('skin_d.jpg'),col:`float s=vA.z; vec3 a=mix(vec3(.27,.30,.13),vec3(.38,.39,.20),det.b); a=mix(a,vec3(.24,.035,.025),det.r*.75*smoothstep(.45,.8,s)); a=mix(a,vec3(.17,.17,.035),smoothstep(.37,.35,s)*.85); a=mix(a,vec3(.36,.40,.14),step(.3,vA.w)); diffuseColor.rgb=a; gTrans=.35; gTransCol=vec3(.50,.28,.08); gRough=mix(.45,.14,smoothstep(.5,.35,s));`},c),
});
for(const k in make){ const f=make[k]; make[k]=c=>{ const m=f(c); const o=m.onBeforeCompile; m.onBeforeCompile=s=>{ o(s); s.uniforms.uDust={value:c.dust||0}; s.fragmentShader=s.fragmentShader.replace('float gRough;','float gRough; uniform float uDust;'); }; return m; }; }

// ---- kalanchoe flowers: one small flower drawn hundreds of times, each can open and close
export const FL={ pars:`
attribute vec3 iP,iX; attribute vec4 iD; attribute float iO; attribute vec4 aF; uniform float uWild; varying vec3 vF; varying vec4 vI;
vec3 rotY(vec3 v,mat3 m){return m*v;}
`, body:`
 vec3 ax=normalize(iX); vec3 rx=normalize(abs(ax.y)<.95?cross(vec3(0.,1.,0.),ax):vec3(1.,0.,0.)); vec3 rz=cross(rx,ax); float sp=iD.z*6.2832; vec3 r2=rx*cos(sp)+rz*sin(sp); rz=cross(r2,ax); rx=r2;
 mat3 B=mat3(rx,ax,rz); float op=iO; vec3 q,n; float kind=aF.x; float sz=iD.x;
 if(kind<.5){ // petal
   float layer=aF.y, az=aF.z; float t=position.y, w=position.x; float wl=uWild*step(.5,layer);
   float keep=(1.-wl)*smoothstep(.02+layer*.10,.42+layer*.10,op);
   float elO=mix(.02,1.22,layer/5.)-.10*(1.-uWild)*(1.-layer/5.)+.10*uWild; float el=mix(1.50,elO,smoothstep(.1,1.,op));
   float L=mix(.086,.040,layer/5.)*mix(1.,.92,uWild*(1.-step(.5,layer)))*keep; float W=L*mix(.50,.44,layer/5.)*mix(1.,1.12,uWild);
   float shp=pow(max(0.,sin(3.1416*pow(t*.965+.02,.80))),.62)*(1.+.0*t); float e2=el-(.55*t*t)*op*(1.-layer*.10)+.22*(1.-t)*op;
   float x=cos(e2)*L*t+.006, y=sin(e2)*L*t; float cup=w*w*W*.34*(1.-.6*op);
   vec3 loc=vec3(x-sin(e2)*cup, .058+y+cos(e2)*cup, w*W*shp);
   vec3 ln=normalize(vec3(-sin(e2)-.0,cos(e2),-w*.45)); float c=cos(az),s=sin(az);
   q=vec3(loc.x*c-loc.z*s,loc.y,loc.x*s+loc.z*c); n=vec3(ln.x*c-ln.z*s,ln.y,ln.x*s+ln.z*c); vF=vec3(0.,t,layer);
 } else if(kind<1.5){ float k=1.-smoothstep(.08,.5,op); k=max(k,.0); float gr=.72+.38*iD.y; q=vec3(position.x*k*gr,.042+(position.y-.042)*mix(.35,1.,k)*gr,position.z*k*gr); n=normal; vF=vec3(1.,position.y/.118,0.);
 } else if(kind<2.5){ q=position; n=normal; vF=vec3(2.,position.y/.06,0.); }
 else { q=position*(smoothstep(.5,1.,op)*mix(.45,1.,uWild)); q.y+=.060; n=normal; vF=vec3(3.,0.,0.); }
 vec3 fP=iP+B*(q*sz); vec3 fN=normalize(B*n); fP+=swayAt(iP,.54);
`};
export function floretMat(c){ const m=new T.MeshPhysicalMaterial({side:T.DoubleSide,roughness:.5,specularIntensity:.5});
  patch(m,{...c,d:tex('pot_d.jpg'),instanced:true,vPars:FL.pars,extraV:FL.body+'vec3 objectNormal=fN; vI=iD; vA=vec4(0.); vB=vec2(iD.w); vU=vec2(0.); vO=iP;',
   col:`float k=vF.x; vec3 a; if(k<.5){ a=mix(vec3(.40,.006,.010),vec3(.60,.014,.016),vF.y); a=mix(a,a*vec3(.72,.55,.6),.35*vF.z/5.); a=mix(a,vec3(.62,.20,.04),smoothstep(.25,.0,vF.y)*.6); a*=mix(.9,1.1,vI.z); gTrans=.55; gTransCol=vec3(.90,.02,.025);} 
    else if(k<1.5){ float h=clamp(vF.y,0.,1.); vec3 rd=mix(vec3(.42,.022,.026),vec3(.54,.040,.036),vI.z); vec3 gn=vec3(.40,.44,.13); float rp=smoothstep(.05,.55,vI.y+h*.45-.12); a=mix(gn,rd,rp); a=mix(a,vec3(.34,.30,.08),smoothstep(.25,.0,h)*.5); gTrans=.35; gTransCol=vec3(.8,.15,.05);} 
    else if(k<2.5){ a=mix(vec3(.17,.27,.06),vec3(.24,.30,.08),vF.y); gTrans=.2; gTransCol=vec3(.3,.4,.05);} else {a=vec3(.78,.50,.05);} diffuseColor.rgb=a; gRough=.5;`});
  const o=m.onBeforeCompile; m.onBeforeCompile=s=>{ o(s); s.uniforms.uDust={value:0}; s.fragmentShader=s.fragmentShader.replace('float gRough;','float gRough; varying vec3 vF; varying vec4 vI;'); }; m.customProgramCacheKey=()=>'floret'; return m; }
export function floretGeo(){ // petals in 5 rings of 4, a bud, a green cup, a yellow middle
  const pos=[],nor=[],aF=[],idx=[]; const push=(p,n,f)=>{pos.push(...p);nor.push(...n);aF.push(...f);return pos.length/3-1};
  for(let l=0;l<5;l++) for(let k=0;k<4;k++){ const az=k*Math.PI/2+l*.72+(l%2?.05:-.04); const r=[]; for(let i=0;i<=3;i++) for(const w of(l>2?[-1,1]:[-1,0,1])) r.push(push([w,i/3,0],[0,1,0],[0,l,az,0])); const c=l>2?2:3;
    for(let i=0;i<3;i++) for(let j=0;j<c-1;j++){ const a=r[i*c+j],b=r[i*c+j+1],d=r[(i+1)*c+j],e=r[(i+1)*c+j+1]; idx.push(a,b,e,a,e,d); } }
  const lathe=(pr,seg,kind,lobe=0)=>{ const r=[]; for(let i=0;i<pr.length;i++) for(let j=0;j<=seg;j++){ const a=j/seg*Math.PI*2, R=pr[i][0]*(1-lobe*Math.abs(Math.sin(a*2))**6); const p0=pr[Math.max(0,i-1)],p1=pr[Math.min(pr.length-1,i+1)]; const dx=p1[0]-p0[0],dy=p1[1]-p0[1],q=Math.hypot(dx,dy)||1; r.push(push([R*Math.cos(a),pr[i][1],R*Math.sin(a)],[dy/q*Math.cos(a),-dx/q,dy/q*Math.sin(a)],[kind,0,0,0])); }
    for(let i=0;i<pr.length-1;i++) for(let j=0;j<seg;j++){ const a=r[i*(seg+1)+j],b=a+1,c=a+seg+1,d=c+1; idx.push(a,c,b,b,c,d); } };
  lathe([[.018,.040],[.031,.056],[.037,.075],[.033,.095],[.018,.112],[.002,.118]],8,1,.07);
  lathe([[.008,-.004],[.019,.012],[.021,.034],[.020,.052],[.026,.062]],8,2); lathe([[.013,0],[.011,.009],[.001,.013]],6,3);
  const g=new T.InstancedBufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new T.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2)); g.setAttribute('aF',new T.Float32BufferAttribute(aF,4)); g.setAttribute('aA',new T.Float32BufferAttribute(new Float32Array(aF.length),4)); g.setAttribute('aB',new T.Float32BufferAttribute(new Float32Array(aF.length),4)); g.setIndex(idx); return g; }
