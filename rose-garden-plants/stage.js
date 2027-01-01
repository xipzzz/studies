// The 3D stage: light, backdrop, camera, loading and drawing.
import * as T from './three.module.min.js';
import { U, tex, make, depthFor, FL, floretMat, floretGeo } from './materials.js';
export { T, U };
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
export { clamp, mix, ease };

export class Stage{
  constructor(canvas){
    this.canvas=canvas; const small=Math.min(innerWidth,innerHeight)<600; this.small=small;
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); r.outputColorSpace=T.SRGBColorSpace; r.toneMapping=T.NeutralToneMapping; r.toneMappingExposure=1.06;
    r.shadowMap.enabled=true; r.shadowMap.type=T.PCFShadowMap; this.dpr=Math.min(devicePixelRatio||1,2); r.setPixelRatio(this.dpr);
    const s=this.s=new T.Scene(); this.cam=new T.PerspectiveCamera(30,1,.05,80);
    const pm=new T.PMREMGenerator(r); s.environment=pm.fromScene(this.room(),.02,.1,40).texture; s.environmentIntensity=.80;
    const sun=this.sun=new T.DirectionalLight(0xfff0d8,4.6); sun.castShadow=true; sun.shadow.mapSize.set(small?1536:2560,small?1536:2560); const c=sun.shadow.camera; c.left=-3;c.right=3;c.top=3.1;c.bottom=-3.1;c.near=1;c.far=18; sun.shadow.bias=-.0006; sun.shadow.normalBias=.012; sun.shadow.radius=2.2; s.add(sun,sun.target);
    this.plants={}; this.cur=null; this.view={az:.2,el:.2,d:10,x:0,y:2,z:0}; this.goal={...this.view}; this.fly=null; this.idle=0; this.before=[]; this.time=0; this.slow=0; this.acc=0; this.nf=0;
    this.backdrops(); this.under(); this.floor(); this.controls(); this.size(); new ResizeObserver(()=>this.size()).observe(canvas.parentElement);
    this.on=true; new IntersectionObserver(e=>{this.on=e[0].isIntersecting}).observe(canvas); let last=performance.now();
    const loop=n=>{ requestAnimationFrame(loop); const dt=Math.min(.05,(n-last)/1000); this.raw=(n-last)/1000; last=n; if(this.on&&this.cur&&!this.hold) this.frame(dt); }; requestAnimationFrame(loop);
  }
  // soft greenhouse light: white film above, garden at the sides, dark mat below
  room(){ const s=new T.Scene(); const m=new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d; void main(){ vec3 n=normalize(d); float a=atan(n.z,n.x); float up=n.y; vec3 film=vec3(1.55,1.62,1.60)*(.82+.18*sin(n.x*26.)); film*=mix(.75,1.3,smoothstep(.2,1.,dot(n,normalize(vec3(.5,.8,.45)))));
      float gap=.5+.5*sin(a*5.)*sin(a*3.+1.); vec3 side=mix(vec3(.20,.29,.13),vec3(.95,1.02,.92),gap*.55); vec3 low=vec3(.105,.10,.10)+vec3(.06,.01,.01)*(.5+.5*sin(a*7.));
      vec3 c=mix(side,film,smoothstep(.05,.42,up)); c=mix(low,c,smoothstep(-.22,.02,up)); gl_FragColor=vec4(c,1.); }`}); s.add(new T.Mesh(new T.SphereGeometry(10,48,32),m)); return s; }
  backdrops(){ this.bg={}; const g=new T.CylinderGeometry(15,15,68,64,1,true);
    for(const [k,f] of [['poinsettia','bg_poin.jpg'],['kalanchoe','bg_kal.jpg'],['pitcher','bg_kal.jpg']]){ const t=tex(f,{srgb:true,mirror:true}); t.repeat.set(4,4); t.offset.y=-1.5; t.wrapT=T.MirroredRepeatWrapping; t.flipY=true; t.generateMipmaps=false; t.minFilter=T.LinearFilter; t.offset.x={poinsettia:-.22,kalanchoe:.3,pitcher:.62}[k];
      const m=new T.Mesh(g,new T.MeshBasicMaterial({map:t,side:T.BackSide,toneMapped:false,depthWrite:false,transparent:true,opacity:0})); m.position.y={poinsettia:-.6,kalanchoe:.6,pitcher:.6}[k]; m.renderOrder=-10; m.visible=false; m.frustumCulled=false; this.bg[k]=m; this.s.add(m); } }
  // what the camera sees far below the plant
  under(){ this.low=new T.MeshBasicMaterial({color:0x000000,toneMapped:false,depthWrite:false}); const d=new T.Mesh(new T.CircleGeometry(15,40),this.low); d.rotation.x=-Math.PI/2; d.position.y=-14; d.renderOrder=-11; this.s.add(d); this.lowC=[.10,.10,.075]; }
  floor(){ const m=new T.MeshStandardMaterial({roughness:.62,transparent:true,normalMap:tex('mat_n.jpg',{rep:12}),normalScale:new T.Vector2(.45,.45),envMapIntensity:.9}); const d=tex('mat_d.jpg');
    m.onBeforeCompile=s=>{ s.uniforms.uD={value:d}; s.uniforms.uR=this.potR={value:.6}; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position.xy;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vP;uniform sampler2D uD;uniform float uR;').replace('#include <map_fragment>',`vec3 t=texture2D(uD,vP*.9).rgb; float big=texture2D(uD,vP*.07+.3).g; float r=length(vP); diffuseColor.rgb=mix(vec3(.050,.051,.055),vec3(.082,.083,.088),t.r)*mix(.6,1.4,big); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.13,.095),smoothstep(.45,.85,big)*.35); diffuseColor.a=1.-smoothstep(2.2,5.6,r);`)
      .replace('#include <aomap_fragment>',`float q=smoothstep(uR*.9,uR*3.2,r); float ao=mix(.12,1.,pow(q,.55)); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; reflectedLight.directDiffuse*=mix(.3,1.,smoothstep(uR*.92,uR*1.15,r));`); };
    const f=this.fl=new T.Mesh(new T.CircleGeometry(5.7,64),m); f.rotation.x=-Math.PI/2; f.receiveShadow=true; f.renderOrder=-5; this.s.add(f); }
  async load(name,cfg,onp){ const res=await fetch(cfg.file); if(!res.ok) throw Error('load '+res.status); const total=cfg.bytes; let buf;
    if(res.body){ const rd=res.body.getReader(),ch=[]; let n=0; for(;;){ const {done,value}=await rd.read(); if(done)break; ch.push(value); n+=value.length; onp&&onp(Math.min(1,n/total)); } const u=new Uint8Array(n); let o=0; for(const c of ch){u.set(c,o);o+=c.length} buf=u.buffer; } else buf=await res.arrayBuffer();
    const hl=new Uint32Array(buf,0,1)[0], head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))), b=4+hl; const g=new T.Group(), M={}; 
    for(const m of head.meshes){ const geo=new T.BufferGeometry(); geo.setAttribute('position',new T.BufferAttribute(new Uint16Array(buf,b+m.P,m.nv*4),4,true)); geo.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,b+m.N,m.nv*4),4,true));
      const uq=new Int16Array(buf,b+m.UV,m.nv*2),uv=new Float32Array(m.nv*2); for(let i=0;i<uq.length;i++)uv[i]=uq[i]/2048; geo.setAttribute('uv',new T.BufferAttribute(uv,2)); geo.setAttribute('aA',new T.BufferAttribute(new Uint8Array(buf,b+m.A,m.nv*4),4,true)); geo.setAttribute('aB',new T.BufferAttribute(new Uint8Array(buf,b+m.B,m.nv*4),4,true));
      geo.setIndex(new T.BufferAttribute(m.wide?new Uint32Array(buf,b+m.I,m.ni):new Uint16Array(buf,b+m.I,m.ni),1)); geo.boundingSphere=new T.Sphere(new T.Vector3(.5,.5,.5),1);
      const Lo=new T.Vector3(...m.lo), mat=m.name==='fluid'?this.fluidMat():make[m.name]({S:m.s,Lo,dust:cfg.dust||0}); const me=new T.Mesh(geo,mat); me.position.copy(Lo); me.scale.setScalar(m.s); me.name=m.name; me.castShadow=m.name!=='fluid'&&m.name!=='soil'; me.receiveShadow=true; me.customDepthMaterial=depthFor(m.s,Lo); me.frustumCulled=false; g.add(me); M[m.name]=me; }
    const P={name,g,M,meta:head.meta,cfg}; if(head.inst){ const d=head.inst.floret, a=new Float32Array(buf,b+d.o,d.n*d.w); const n=d.n,iP=new Float32Array(n*3),iX=new Float32Array(n*3),iD=new Float32Array(n*4),iO=new Float32Array(n); P.fl={n,pos:[],head:[],open:iO,goal:new Float32Array(n),ripe:[]};
      for(let i=0;i<n;i++){ const o=i*d.w; iP.set(a.subarray(o,o+3),i*3); iX.set(a.subarray(o+3,o+6),i*3); iD.set([a[o+6],a[o+7],a[o+9],a[o+10]],i*4); P.fl.pos.push(new T.Vector3(a[o],a[o+1],a[o+2]).addScaledVector(new T.Vector3(a[o+3],a[o+4],a[o+5]),.08)); P.fl.head.push(a[o+8]); P.fl.ripe.push(a[o+7]); iO[i]=P.fl.goal[i]=a[o+7]>.52?clamp(.55+(a[o+7]-.52)*1.6,0,1):0; }
      const fg=floretGeo(); fg.setAttribute('iP',new T.InstancedBufferAttribute(iP,3)); fg.setAttribute('iX',new T.InstancedBufferAttribute(iX,3)); fg.setAttribute('iD',new T.InstancedBufferAttribute(iD,4)); P.fl.attr=new T.InstancedBufferAttribute(iO,1); P.fl.attr.setUsage(T.DynamicDrawUsage); fg.setAttribute('iO',P.fl.attr); fg.instanceCount=n;
      const me=new T.Mesh(fg,floretMat({S:1})); me.frustumCulled=false; me.castShadow=me.receiveShadow=true; me.customDepthMaterial=depthFor(1,new T.Vector3(),FL); me.name='floret'; me.raycast=()=>{}; g.add(me); M.floret=me; }
    g.visible=false; this.s.add(g); this.plants[name]=P; return P; }
  fluidMat(){ return new T.MeshPhysicalMaterial({color:0x8a7a22,roughness:.04,transparent:true,opacity:.72,clearcoat:1,clearcoatRoughness:.02}); }
  show(name,jump){ const p=this.plants[name]; if(!p)return; const first=!this.cur; if(this.cur)this.cur.g.visible=false; this.cur=p; p.g.visible=true; this.fl.visible=!p.cfg.hangs; if(this.potR)this.potR.value=p.cfg.potR||.6; for(const k in this.bg){ const b=this.bg[k]; b.userData.to=k===name?1:0; if(jump&&first)b.material.opacity=b.userData.to; }
    const y=p.cfg.mid; this.sun.target.position.set(0,y,0); this.sun.position.set(4.6,y+7.2,4.4); this.home(jump); }
  fit(){ const a=this.w/this.h; return Math.max(1,(this.cur?.cfg.aspect||.95)/a); }
  home(jump){ const v=this.cur.cfg.home; this.to({...v,d:v.d*this.fit()},jump?0:1.5); this.isHome=true; }
  to(v,sec=1.5){ this.isHome=false; const a={...this.view}; let b={...this.goal,...v}; while(b.az-a.az>Math.PI)b.az-=2*Math.PI; while(b.az-a.az<-Math.PI)b.az+=2*Math.PI; if(!sec){ this.view={...b};this.goal={...b};this.fly=null;return } this.fly={a,b,t:0,sec}; this.goal={...b}; this.idle=0; }
  controls(){ const el=this.canvas, pts=new Map(); let moved=0,pinch=0,down=0; el.style.touchAction='none';
    el.addEventListener('pointerdown',e=>{ el.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]); if(pts.size===1){moved=0;down=performance.now()} if(pts.size===2){const[a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])} if(this.fly){this.fly=null;this.goal={...this.view}} });
    el.addEventListener('pointermove',e=>{ const p=pts.get(e.pointerId); if(!p){ this.hover&&this.hover(e); return } const dx=e.clientX-p[0],dy=e.clientY-p[1]; p[0]=e.clientX;p[1]=e.clientY; moved+=Math.abs(dx)+Math.abs(dy); this.idle=0; this.touched=true;
      if(pts.size===1){ this.goal.az-=dx*.0072; this.goal.el=clamp(this.goal.el+dy*.0055,this.cur.cfg.el[0],this.cur.cfg.el[1]); } else if(pts.size===2){ const[a,b]=[...pts.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]); this.zoom(pinch/q); pinch=q; } });
    const up=e=>{ if(pts.delete(e.pointerId)&&e.type==='pointerup'&&moved<9&&performance.now()-down<500&&!pts.size) this.tap&&this.tap(this.pick(e)); }; el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
    el.addEventListener('wheel',e=>{ if(!e.ctrlKey&&!this.touched&&!this.wheelOk) return; e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY,-60,60)*.0035)); },{passive:false});
    el.addEventListener('pointerleave',()=>{this.touched=false});
    el.addEventListener('keydown',e=>{ const k={ArrowLeft:['az',-.25],ArrowRight:['az',.25],ArrowUp:['el',.15],ArrowDown:['el',-.15]}[e.key]; if(k){e.preventDefault();this.fly=null;this.goal[k[0]]+=k[1];this.goal.el=clamp(this.goal.el,...this.cur.cfg.el);this.idle=0} if(e.key==='+'||e.key==='=')this.zoom(.85); if(e.key==='-')this.zoom(1.18); }); }
  zoom(f){ const c=this.cur.cfg; this.fly=null; this.goal.d=clamp(this.goal.d*f,1.1,c.home.d*this.fit()*1.25); this.idle=0; }
  pick(e){ const r=this.canvas.getBoundingClientRect(), v=new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2), rc=this.rc||=new T.Raycaster(); rc.setFromCamera(v,this.cam); const P=this.cur, L=Object.values(P.M).filter(m=>m.visible&&m.name!=='floret'&&m.name!=='string'&&m.name!=='fluid'); for(const m of L)m.material.side===T.DoubleSide||0; const h=rc.intersectObjects(L,false)[0]; let out=h?{part:h.object.name,p:h.point,d:h.distance}:null;
    if(P.fl){ let b=-1,bd=1e9; for(let i=0;i<P.fl.n;i++){ const q=P.fl.pos[i], d=rc.ray.distanceToPoint(q), z=rc.ray.origin.distanceTo(q); if(d<Math.max(.075,z*.007)&&z<bd&&(!h||z<h.distance+.1)){bd=z;b=i} } if(b>=0) out={part:'floret',p:P.fl.pos[b],i:b,d:bd}; } return out; }
  size(){ const p=this.canvas.parentElement; this.w=p.clientWidth||1; this.h=p.clientHeight||1; this.r.setSize(this.w,this.h,false); this.cam.aspect=this.w/this.h; this.cam.updateProjectionMatrix(); if(this.cur&&this.isHome) this.home(true); }
  place(){ const v=this.view,c=Math.cos(v.el); this.cam.position.set(v.x+Math.sin(v.az)*c*v.d,v.y+Math.sin(v.el)*v.d,v.z+Math.cos(v.az)*c*v.d); this.cam.lookAt(v.x,v.y,v.z); }
  frame(dt){ this.time+=dt; U.time.value=this.time; this.idle+=dt; 
    if(this.fly){ const f=this.fly; f.t+=dt/f.sec; const k=ease(Math.min(1,f.t)); for(const q in f.b) this.view[q]=mix(f.a[q],f.b[q],k); if(f.t>=1)this.fly=null; }
    else { const g=this.goal; if(this.idle>2.5&&!this.noDrift) g.az+=Math.sin(this.time*.22)*.0009*(dt*60); const k=1-Math.exp(-dt*9); for(const q in g) this.view[q]=mix(this.view[q],g[q],k); }
    for(const k in this.bg){ const b=this.bg[k],m=b.material; const t=b.userData.to||0, n0=1-U.night.value*.86; m.opacity+=(t-m.opacity)*(1-Math.exp(-dt*5)); if(t&&m.opacity>.99)m.opacity=1; b.visible=m.opacity>.01; if(t)this.low.color.setRGB(this.lowC[0]*n0,this.lowC[1]*n0,this.lowC[2]*n0); const n=1-U.night.value*.86; m.color.setRGB(n*1.12,n*1.14,mix(n*1.12,n*1.6,U.night.value)); }
    const n=U.night.value; this.sun.intensity=mix(4.6,.10,n); this.s.environmentIntensity=mix(.80,.16,n); this.sun.color.setRGB(mix(1,.55,n),mix(.90,.70,n),mix(.76,1,n));
    for(const f of this.before) f(dt); this.place(); this.r.render(this.s,this.cam);
    // keep it smooth on slower phones
    this.acc+=this.raw; if(++this.nf===40){ const ms=this.acc/40*1000; this.ms=ms; if(ms>26&&ms<200&&this.dpr>1.05){ this.slow++; if(this.slow>1){ this.dpr=Math.max(1,this.dpr*.8); this.r.setPixelRatio(this.dpr); this.size(); this.slow=0; } } else this.slow=0; this.acc=0; this.nf=0; } }
  screen(p){ const v=new T.Vector3(...(p.isVector3?[p.x,p.y,p.z]:p)).project(this.cam); return [(v.x+1)/2*this.w,(1-v.y)/2*this.h,v.z]; }
  focus(P,names){ P.focus=names; for(const k in P.M){ const d=P.M[k].material.userData.dim; if(d) d.to=names&&!names.includes(k)?1:0; } }
  dims(dt){ for(const k in this.cur.M){ const d=this.cur.M[k].material.userData.dim; if(d&&d.to!==undefined) d.value+=(d.to-d.value)*(1-Math.exp(-dt*6)); } }
  // find a good spot on a mesh for a label
  spot(P,name,dir,test){ const m=P.M[name], g=m.geometry,p=g.attributes.position,u=g.attributes.uv,a=g.attributes.aA; let b=-1e9,o=null; for(let i=0;i<p.count;i+=1){ const x=p.getX(i)*m.scale.x+m.position.x,y=p.getY(i)*m.scale.x+m.position.y,z=p.getZ(i)*m.scale.x+m.position.z; if(test&&!test(x,y,z,u.getX(i),u.getY(i),a,i))continue; const s=x*dir[0]+y*dir[1]+z*dir[2]; if(s>b){b=s;o=[x,y,z]} } return o; }
}
