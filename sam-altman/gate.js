/* The opening. Friedrich's wanderer in front of a gate: a gold clock with twelve years on it, and a night on the other side.
   It has its own canvas over the cover. The scroll flies through the gate, and the first room of the page is behind it. */
window.Gate = (() => {
  const S = window.Stage, top = document.getElementById('top'), stick = top && top.querySelector('.stick'), root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (x) => (x = clamp(x), x * x * (3 - 2 * x));
  const none = { ready: Promise.resolve(), draw() {}, on: false }; if (!stick || !S || !S.ok) return none;
  const cv = document.createElement('canvas'); cv.id = 'gate'; cv.setAttribute('aria-hidden', 'true'); stick.prepend(cv);
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) cv.remove();
  const VS = `#version 300 es
  in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float; out vec4 o;
  uniform sampler2D A,B,C,D,E; uniform vec2 res,foc,sc,par,lp,off,pq; uniform float t,go,push,tall; 
  vec2 v; float asp;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(.8,.6,-.6,.8)*p*2.03+3.1; a*=.5; } return s; }
  float S(float a,float b,float x){ return smoothstep(a,b,x); }
  float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
  mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
  // half pictures: colour on the left, cover on the right
  vec4 two(sampler2D X,vec2 q){ vec2 i=step(0.,q)*step(q,vec2(1.)); q=clamp(q,.002,.998); return vec4(texture(X,vec2(q.x*.5,q.y)).rgb,texture(X,vec2(q.x*.5+.5,q.y)).g)*i.x*i.y; }
  vec3 lin(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
  vec3 done(vec3 c){ c=c/(1.+max(max(c.r,max(c.g,c.b))-.7,0.)*.6); c=pow(max(c,0.),vec3(1./2.2)); c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.022; return c; }
  
  // The Gate. A painting, B plate and man, C the ring unrolled (colour, shape, light), D night sky, E city, F rocks
  uniform sampler2D F; uniform vec4 ring; uniform float fly,tap;
  const float TAU=6.2831853;
  vec2 mir(vec2 q){ q=abs(q); return 1.-abs(1.-q); }
  vec4 half2(sampler2D X,vec2 q){ return vec4(texture(X,vec2(q.x*.5,q.y)).rgb,texture(X,vec2(q.x*.5+.5,q.y)).g); }
  vec3 skyAt(float up){ return mix(mix(vec3(.10,.095,.10),vec3(.52,.44,.42),S(-.9,-.05,up)),mix(vec3(.80,.72,.74),vec3(.40,.44,.60),S(.1,1.,up)),S(-.12,.12,up)); }
  // one band of the ring, lit here so that the metal answers to the light in your hand
  vec4 band(vec2 k,float r,float turn,float r0,float r1,float y0,float hh,float px,vec2 hand,float up,out vec3 glow){
    glow=vec3(0.); if(r<r0||r>r1) return vec4(0.);
    float a=atan(k.x,-k.y)-turn, u=a/TAU, vv=(r1-r)/(r1-r0)*hh; vec2 gx=vec2(px/(TAU*r),0.), gy=vec2(0.,px*hh/(r1-r0)/1680.);
    float R=hh+12.; vec2 c=vec2(u,(y0+6.+vv)/1680.); vec3 al=lin(textureGrad(C,c,gx,gy).rgb), n=textureGrad(C,c+vec2(0.,R/1680.),gx,gy).rgb, l=textureGrad(C,c+vec2(0.,2.*R/1680.),gx,gy).rgb;
    vec2 ou=k/r, ta=vec2(-ou.y,ou.x), nn=n.xy*2.-1.; vec3 N=vec3(ta*nn.x+ou*nn.y,0.); N.z=sqrt(max(.02,1.-dot(N.xy,N.xy))); N=normalize(N); float ao=n.z*n.z*.85+.15;
    float mx=max(al.r,max(al.g,al.b)), gold=S(.35,.6,(al.r-al.b)/max(mx,.01)), lap=S(.3,.6,(al.b-al.r)/max(mx,.01)), met=max(gold,.62*(1.-lap));
    vec3 V=vec3((k*ring.z)*vec2(.55,.55),1.); V=normalize(V); vec3 Rf=reflect(-V,N); Rf=normalize(Rf+vec3(0.,0.,.0));
    vec3 L1=normalize(vec3(-.48,-.62,.52)), Lh=normalize(vec3(hand-k,2.6)); float hd=length(hand-k), hf=1./(1.+hd*hd*.055);
    float inw=max(0.,dot(Rf.xy,-ou)); vec3 env=skyAt(-Rf.y+.12*Rf.x)*(.55+.6*S(-.1,.7,-Rf.y)); env+=vec3(1.,.66,.34)*pow(inw,3.)*1.5*up; env+=vec3(1.,.95,.86)*pow(max(dot(Rf,L1),0.),26.)*2.6; env+=vec3(1.,.74,.42)*(pow(max(dot(Rf,Lh),0.),40.)*5.+pow(max(dot(Rf,Lh),0.),6.)*.55)*hf;
    float fr=pow(1.-max(dot(N,V),0.),4.); vec3 dif=al*(skyAt(-N.y)*.62+vec3(1.,.95,.88)*max(dot(N,L1),0.)*.75+vec3(1.,.72,.42)*max(dot(N,Lh),0.)*hf*1.3);
    float inn=max(0.,dot(N.xy,-ou)); vec3 inl=vec3(1.,.70,.38)*(l.r*.9+inn*.55*exp(-(r-r0)*.8))*up;
    vec3 c3=dif*(1.-met*.62)*ao+env*mix(vec3(.05+.5*fr),mix(al*1.55,vec3(1.),fr*.5),met)*mix(ao,1.,.15)+al*inl*1.5;
    float e=S(.35,.8,l.g); vec3 ec=mix(vec3(1.,.72,.40),vec3(.42,.72,1.),S(.02,.25,al.b-al.r)); float seq=.45+.55*pow(.5+.5*cos(a*6.-t*1.1),4.); float core=S(4.12,4.10,r)*S(3.99,4.01,r); ec=mix(ec*seq*1.7,vec3(1.,.86,.66)*1.9,core); glow=ec*e*up; c3=mix(c3,c3*.2,e);
    return vec4(c3,S(.3,.72,l.b)); }
  // a thin gold hoop that turns in space, with a small lamp on it
  vec4 hoopAt(vec2 k,float R,float w,float ax,float ph,float px,vec2 hand,float up,out vec3 glow){
    vec2 a=vec2(cos(ax),sin(ax)), b=vec2(-a.y,a.x); float cs=cos(ph), sn=sin(ph); cs=sign(cs)*max(abs(cs),.03); vec2 p=vec2(dot(k,a),dot(k,b)/cs); float r=length(p); vec2 g=vec2(p.x/r,p.y/r/cs); float gl2=length(g), d=(abs(r-R)-w)/gl2; float A=S(px,-px,d-px*.3);
    float an=atan(p.y,p.x), depth=p.y*sn/R; vec3 N=normalize(vec3(b*(-sn)*sign(cs),abs(cs))+vec3(a*p.x/r+b*p.y/r*cs,0.)*((r-R)/w)*.8); vec3 Rf=reflect(vec3(0.,0.,-1.),N); vec3 al=vec3(.62,.36,.10); float tick=S(.36,.44,abs(fract(an/TAU*120.)-.5))*S(-.1,.3,(r-R)/w);
    vec3 Lh=normalize(vec3(hand-k,2.6)); float hd=length(hand-k); vec3 c=al*1.7*(skyAt(-Rf.y+.3*Rf.x)*.75+vec3(1.,.95,.86)*pow(max(dot(Rf,normalize(vec3(-.48,-.62,.52))),0.),16.)*2.2+vec3(1.,.74,.42)*pow(max(dot(Rf,Lh),0.),12.)*4./(1.+hd*hd*.06)); c*=1.-.6*tick; c*=.55+.45*S(-.8,.8,depth);
    float la=mod(t*.22+ax*2.,TAU)-3.14159; vec2 lp2=vec2(cos(la),sin(la)*cs)*R; vec2 lk=a*lp2.x+b*lp2.y; float ld=length(k-lk); glow=vec3(1.,.72,.40)*(exp(-ld*ld*900.)*2.6+exp(-ld*9.)*.35)*up; return vec4(c,A*up); }
  float bird(vec2 p,float s,float ph){ p/=s; float f=.35+.45*sin(ph); float y=p.y+abs(p.x)*f-abs(p.x)*abs(p.x)*.45*sign(f); return S(.16,.05,abs(y)+.10*abs(p.x))*S(1.,.8,abs(p.x)); }
  vec3 scene(vec2 q){
    vec2 G=ring.xy; float up=go*go*(3.-2.*go), z1=exp(fly*.75), z2=exp(fly*1.45), z3=exp(fly*1.15);
    vec2 d0=(q-G); vec2 qb=G+d0/z1-par*.002, qm=G+d0/z1-par*.006, qf=G+vec2(0.,.10)+(d0-vec2(0.,.10+fly*1.0))/z3-par*.020, qr=G+d0/z2-par*.009;
    vec2 asp2=vec2(1.,ring.w); vec2 k=(qr-G)*asp2/ring.z, w=((qr-par*.020*vec2(1.)*(1.-fly)-G)*asp2/ring.z)/4.; float r=length(k), px=sc.x/(res.x*ring.z*z2), an=atan(k.y,k.x); vec2 hand=((pq-G)/z2)*asp2/ring.z;
    vec4 bb=two(B,clamp(qb,0.,1.)); vec2 fb2=mir(qf); float man=qf.y<0.?0.:max(S(.965,.985,qf.y),S(.30,.72,two(B,min(qf,vec2(1.,.998))).a));
    vec3 sky=lin(two(B,mir(qb)).rgb), fine=lin(texture(A,mir(qb)).rgb); float hole=two(B,clamp(qb,0.,1.)).a, nearMan=S(.0,.05,max(hole,max(textureLod(B,vec2(clamp(qb.x,.01,.99)*.5+.5,clamp(qb.y,0.,1.)),4.6).g,textureLod(B,vec2(clamp(qb.x,.03,.97)*.5+.5,clamp(qb.y,0.,1.)),6.).g-.25))); vec3 plate=mix(fine,sky,nearMan);
    float beat=.8+.2*sin(t*.9);
    // ---- the other side
    vec3 c=plate; float edge=S(4.03,4.01,r), open=S(0.,1.,up*1.35-r*.09);
    if(r<4.05){ float hd=length(hand-k); vec2 ww=w+normalize(k-hand+1e-4)*sin(hd*7.-t*4.)*.0055*exp(-hd*1.1)*(1.-S(3.4,4.,length(hand)));
      vec2 s=ww*.955*.5+.5; vec3 n=lin(texture(D,s).rgb); n*=.86+.28*n2(ww*70.+t*.9);
      float st=fract(t*.043), se=S(.0,.004,st)*S(.030,.012,st); vec2 sp=ww-vec2(.75-st*42.,-.78+st*15.); float sl=dot(sp,normalize(vec2(1.,-.36))); n+=vec3(.9,.95,1.)*se*exp(-abs(dot(sp,normalize(vec2(.36,1.))))*420.)*S(0.,.02,sl)*S(.42,.0,sl)*1.4;
      // far cloud, city, near cloud
      vec2 wf=ww+par*.004; float f1=fbm(vec2(wf.x*3.4+t*.012,wf.y*8.)), f2=fbm(vec2(wf.x*7.5-t*.020,wf.y*17.+3.));
      float d1=S(.33,.56,wf.y+(f1-.5)*.30); vec3 cl1=mix(vec3(.030,.034,.085),vec3(.42,.30,.36),S(.38,.72,f1*.7+f2*.4)); cl1+=vec3(1.,.48,.20)*.30*exp(-pow((wf.y-.43)/.09,2.)); n=mix(n,cl1,d1*.9);
      vec2 ce=(ww-par*.010*(1.-fly)-vec2(0.,.215))/vec2(1.03,.515)*.5+.5; vec3 lamp=vec3(0.);
      if(ce.x>.001&&ce.x<.999&&ce.y>.002&&ce.y<.998){ vec4 ci=half2(E,ce); vec3 cc=lin(ci.rgb/max(ci.a,.02)); float lit=S(.10,.55,lum(cc)); cc=mix(cc*vec3(.75,.85,1.25),cc*vec3(1.25,.98,.72),lit); cc*=1.+.35*lit*sin(t*1.4+floor(ce.x*260.)*1.7+floor(ce.y*150.)*2.9); float haze=S(.20,.62,ww.y); cc=mix(cc,cl1*1.1,haze*.45+.06); n=mix(n,cc,ci.a*S(.985,.90,r/4.)); }
      { vec2 c2=clamp(ce,.02,.98); lamp=lin(textureLod(E,vec2(c2.x*.5,c2.y),4.).rgb)*S(1.05,.9,abs(ce.x*2.-1.))*S(-.05,.1,ce.y); n+=lamp*vec3(1.,.62,.36)*.85; }
      float f3=fbm(vec2(ww.x*4.2-t*.028,ww.y*9.+7.)), f4=fbm(vec2(ww.x*11.+t*.03,ww.y*24.)); float d2=S(.46,.74,ww.y+(f3-.5)*.42+(f4-.5)*.08); vec3 cl2=mix(vec3(.040,.045,.105),vec3(.60,.42,.46),S(.36,.74,f3*.62+f4*.42)); cl2+=vec3(1.,.50,.22)*.34*S(.42,.78,f3)*exp(-pow((ww.y-.56)/.16,2.)); cl2+=lamp*.7; n=mix(n,cl2,d2*.96);
      n*=1.-.35*S(.80,1.,r/4.); n+=vec3(1.,.62,.30)*(exp(-(4.02-r)*5.)*.42+exp(-(4.02-r)*1.4)*.10)*beat; c=mix(c,n,edge*open); }
    // hoops and wheel
    vec3 g1,g2,g3,g4; vec4 h1=hoopAt(k,3.02,.042,.42,t*.17+.9,px,hand,up,g1), h2=hoopAt(k,2.84,.030,-.95,-t*.13+2.1,px,hand,up,g2); c=mix(c,h1.rgb,h1.a)+g1; c=mix(c,h2.rgb,h2.a)+g2;
    float air=.13, grow=mix(.93,1.,up); vec3 airc=mix(sky,vec3(.62,.58,.66),.3);
    vec4 b2=band(k/grow,r/grow,-t*.045,2.98,3.95,1152.,164.,px,hand,up,g3), b1=band(k/grow,r/grow,0.,3.93,5.97,0.,372.,px,hand,up,g4);
    // the ring throws a soft shadow on the air behind it
    float weave=clamp(lum(fine)/max(lum(sky),.03),.82,1.2); 
    c=mix(c,mix(b2.rgb*mix(1.,weave,.5),airc,air*.5),b2.a*up)+g3*b2.a; c=mix(c,mix(b1.rgb*mix(1.,weave,.6),airc,air),b1.a*up)+g4*b1.a*1.15;
    c+=vec3(1.,.62,.30)*(exp(-abs(r-4.05)*2.2)*.20+exp(-max(r-4.05,0.)*.62)*.13*S(3.9,4.1,r))*up*beat;
    // rays in the fog
    float ray=0.; if(r>5.) ray=pow(n2(vec2(an*7.+t*.05,2.))*n2(vec2(an*17.-t*.08,9.)),1.5); c+=vec3(1.,.70,.42)*ray*S(5.2,6.4,r)*S(11.5,5.8,r)*.34*up*S(2.,-3.,-k.y+1.);
    if(tap>0.) c+=vec3(1.,.72,.42)*exp(-pow((r-4.-tap*5.5)*2.6,2.))*.75*exp(-tap*1.5)*step(4.,r);
    // birds, far off
    for(int i=0;i<9;i++){ float f=float(i), hh=h(vec2(f,4.)), sp=mod(t*.05+f*.021+hh*.05,1.); vec2 o=vec2(mix(9.5,-9.5,sp)+hh*1.4,-3.6-1.6*sin(sp*3.1+.4)+f*.17-abs(f-4.)*.24); float s=.13+.05*hh; c=mix(c,vec3(.10,.10,.14),bird(k-o,s,t*(5.+hh*2.)+f*2.)*.62*S(5.2,5.9,length(o))); }
    // hills and rocks of the painting come back in front of the ring, then the moving fog
    vec2 qh=mir(qm); vec3 pm=mix(lin(texture(A,qh).rgb),lin(two(B,qh).rgb),nearMan); float ln=pow(lum(pm),.4545), rock=S(.50,.32,ln)*S(.40,.47,qm.y); c=mix(c,pm,rock);
    vec2 f=qm*vec2(3.2,7.); float fo=.55, fd=.5; if(k.y>.6){ fo=fbm(f+vec2(t*.045,-t*.012))*.65+fbm(f*2.1-vec2(t*.07,0.)+4.)*.45; fd=fbm(f*4.6+vec2(-t*.05,t*.03)); } float low=k.y; float dep=S(3.2,6.4,low+1.9*(fo-.5)+.5*(fd-.5)); 
    vec3 fogc=pm*(.90+.24*fd); fogc=mix(fogc,mix(vec3(.20,.24,.31),vec3(.82,.80,.80),S(.34,.68,fo*.62+fd*.42)),S(.0,.6,nearMan)*.80); fogc+=vec3(1.,.56,.26)*(.20*exp(-pow(k.x/4.2,2.))*S(8.,4.,low)*(.35+fo))*up; c=mix(c,fogc,dep*S(.18,.60,fo+dep*.55)*(1.-rock*.75));
    // night mist runs out over the lower edge
    float sp2=0.; if(low>3.&&low<8.3) sp2=fbm(vec2(k.x*1.1+sin(k.y*.7)*.3,k.y*.42-t*.16)); float spill=S(3.1,4.4,low)*S(8.2,4.8,low)*S(3.6,1.2,abs(k.x)-(low-4.)*.55)*S(.42,.74,sp2)*up; c=mix(c,mix(vec3(.17,.17,.30),vec3(.92,.62,.44),S(.45,.85,sp2)),spill*.40*(1.-rock*.6));
    // rocks that hang in the air, mended with gold
    for(int i=0;i<7;i++){ vec4 s= i==0?vec4(-7.35,2.75,1.02,0.):i==1?vec4(7.35,2.95,1.10,5.):i==2?vec4(-6.10,4.05,.52,2.):i==3?vec4(-8.45,1.55,.40,6.):i==4?vec4(6.35,4.30,.50,1.):i==5?vec4(-6.65,1.25,.26,4.):vec4(8.45,1.60,.36,7.);
      float far=.6+s.z*.5, fi=float(i); vec2 o=s.xy*(1.+(1.-up)*.25)+vec2(.05*sin(t*.31+fi),.13*sin(t*(.34+.05*fi)+fi*1.9))-par*vec2(.12,.10)*far; vec2 e=rot(.10*sin(t*.23+fi*2.1))*(k-o)/s.z; float fl=s.x>0.?-1.:1.; e.x*=fl; if(abs(e.x)<.98&&abs(e.y)<.98){ vec2 cell=vec2(mod(s.w,4.),floor(s.w/4.)); vec2 uv=(cell+e*.5+.5)/vec2(4.,2.); vec4 rk=half2(F,uv); vec3 rc=lin(rk.rgb/max(rk.a,.03)); float seam=S(.35,.75,(rc.r-rc.b)/max(rc.r,.02))*S(.30,.75,rc.r); vec2 hl=hand-k; float hq=1./(1.+dot(hl,hl)*.30); rc=mix(rc*2.1*vec3(1.02,1.,1.02),rc,seam); rc=rc*(1.+1.2*hq*vec3(1.,.78,.5))+vec3(1.,.55,.18)*seam*(.25+.9*pow(.5+.5*sin(t*.8+fi*2.-e.x*3.),3.))*up; rc=mix(rc,sky*.9,clamp(.50-.20*s.z,.16,.42)); float m=S(.35,.8,rk.a); float mist=S(.15,.9,e.y+.7*(fd-.5))*.45; c=mix(c,mix(rc,fogc,mist),m); } }
    // sparks that rise from the light
    for(int j=0;j<2;j++){ float fj=float(j); vec2 g=k*(.62+.33*fj)+vec2(sin(k.y*.6+t*.2+fj)*.25,t*(.20+.09*fj)); vec2 id=floor(g), p=fract(g)-.5-(vec2(h(id+3.),h(id+9.))-.5)*.7; float z0=h(id+fj*17.); c+=vec3(1.,.68,.34)*step(.66,z0)*exp(-dot(p,p)*(900.+1800.*z0))*(.5+.5*sin(t*(1.+2.*z0)+z0*50.))*S(8.5,4.5,r)*S(-5.5,-1.,k.y)*1.3*up; }
    // the man on his rock. The gate stands behind him, so the light runs along his edge
    if(man>.001){ vec3 mc=lin(texture(A,mir(qf)).rgb); vec2 e=vec2(.0021,0.); float a0=0.,a1=0.; vec2 gr=vec2(two(B,qf+e.xy*2.).a-two(B,qf-e.xy*2.).a,two(B,qf+e.yx*2.6).a-two(B,qf-e.yx*2.6).a); 
      vec2 sg=vec2(textureLod(B,vec2((qf.x+.008)*.5+.5,qf.y),3.6).g-textureLod(B,vec2((qf.x-.008)*.5+.5,qf.y),3.6).g,textureLod(B,vec2(qf.x*.5+.5,qf.y+.010),3.6).g-textureLod(B,vec2(qf.x*.5+.5,qf.y-.010),3.6).g); vec3 N=normalize(vec3(-sg*1.5,.55));
      vec2 mk=(qf-G)*asp2/ring.z; vec2 toR=normalize(mk+1e-4)*4.-mk; float rimw=S(5.2,1.0,mk.y)*up, tex2=.45+1.1*S(.02,.25,lum(mc)); float edgeL=clamp(length(gr)*1.1,0.,1.)*S(.35,.9,man); 
      float wrap=pow(max(dot(N.xy,normalize(mk*vec2(1.,1.)+vec2(0.,-1.2))),0.),1.6); mc*=1.-.10*up; mc+=mc*vec3(1.,.66,.36)*wrap*2.6*rimw+vec3(1.,.64,.34)*edgeL*wrap*rimw*.34*tex2*beat; mc+=mc*vec3(.35,.5,1.)*max(-N.x,0.)*.9*rimw;
      vec2 hl=(hand-mk); mc*=1.+1.1*exp(-dot(hl,hl)*.16)*vec3(1.,.86,.66); mc+=mc*vec3(1.,.6,.3)*.5*S(5.,8.,mk.y)*exp(-pow(mk.x/3.5,2.))*up; c=mix(c,mc,man); }
    vec2 d=(lp-v)*vec2(asp,1.); c*=1.+.12*exp(-dot(d,d)*7.); c*=mix(1.,.62,S(.45,1.,v.y)*S(1.4,.2,length((v-vec2(.12,1.))*vec2(1.,1.2)))); 
    return c; }

  uniform float al;
  void main(){ v=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res; asp=res.x/res.y; if(al<=0.){ o=vec4(0.); return; } vec2 q=(v-.5)*sc+foc; vec3 c=done(scene(q));
    c*=1.-.42*pow(S(.17,.0,v.y),1.5); vec2 m=vec2(v.x*asp,v.y); float n=1.-fbm(m*3.1)*.62-.62*min(1.,length((v-vec2(.47,.56))*vec2(asp,1.))/(.62*max(asp,1.)))+(n2(m*46.)-.5)*.05, a=al>=1.?1.:S(n-.05,n+.05,al*1.02-.13); c+=vec3(1.,.52,.20)*a*(1.-a)*1.6; o=vec4(clamp(c,0.,1.)*a,a); }`;
  const cutA = FS.indexOf('uniform sampler2D F;'), cutB = FS.indexOf('uniform float al;');
  // the ring: its centre, the size of one unit, the shape of the picture. Wide windows and tall windows
  const A0 = 2048 / 1568, view = (W, H, m = 1) => { const A = W / H, tall = A < .9, z = (tall ? .86 : 1.035) * m, sc = A > A0 ? [1 / z, A0 / A / z] : [A / A0 / z, 1 / z], f = tall ? [.5, .475] : [.5, Math.min(.345, sc[1] * .48 - .049)]; return { sc, foc: f, ring: [.5, .345, tall ? .0385 : .0505, 1 / A0] }; };
  // Next draws the gate on the big canvas, so it gets the scene also when this small canvas can not start
  none.scene = FS.slice(cutA, cutB); none.view = view; if (!gl) return none;
  const G = { scene: none.scene, view, ready: null, on: true, t: 0, go: 0, tap: 0 }, small = Math.min(innerWidth, innerHeight) < 700 || innerWidth < 800;
  const PIC = [small ? 'gate-1s.webp' : 'gate-1.webp', 'gate-2.webp', small ? 'gate-3s.jpg' : 'gate-3.jpg', 'gate-4.webp', 'gate-5.webp', 'gate-6.webp'], UN = ['res', 'foc', 'sc', 'par', 'lp', 'pq', 't', 'go', 'fly', 'tap', 'ring', 'al'];
  let U = {}, tex = null;
  const off = () => { G.on = false; S.hold = false; S.homeAt = null; root.classList.remove('gated'); cv.remove(); };
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('gate ' + gl.getShaderInfoLog(x)); return x; };
  const load = async (n) => { const src = 'art/' + n; try { return await createImageBitmap(await (await fetch(src)).blob()); } catch (e) { const im = new Image(); im.src = src; await im.decode(); return im; } };
  try { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p); UN.forEach((n) => { U[n] = gl.getUniformLocation(p, n); }); 'ABCDEF'.split('').forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i)); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); } catch (e) { console.error(e); off(); return none; }
  G.ready = Promise.all(PIC.map(load)).then((l) => { tex = l.map((im, i) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (im.close) im.close(); return x; }); }).catch((e) => { console.warn('gate pictures', e); off(); });
  let cap = 0; const fit = () => { const w = stick.clientWidth || innerWidth, h = stick.clientHeight || innerHeight; cap = S.cap || 0; const d = Math.min(devicePixelRatio || 1, small ? 1.35 : 1.5, cap || 9, 2400 / w); const a = Math.round(w * d), b = Math.round(h * d); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } G.dirty = true; };
  addEventListener('resize', fit); fit();
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); off(); });
  addEventListener('click', (e) => { if (S.hold && !e.target.closest('a, button')) G.tap = .001; });
  // prog: how far the cover is scrolled. seen: the cover is on the screen. born: the page has started
  G.draw = (dt, prog, seen, born) => {
    if (!G.on || !tex) return; const al = seen ? ease(G.go * 2.2) * (1 - ease((prog - (S.calm ? .45 : .70)) / .26)) : 0; if (born && G.go < 1) G.go = S.calm ? 1 : clamp(G.go + dt / 3.2);
    S.hold = seen && (al >= 1 || G.go < 1); root.classList.toggle('gated', seen && al > .5); if (al <= 0) { if (G.shown) { G.shown = false; cv.style.visibility = 'hidden'; } S.homeAt = null; if (seen && !born) S.hold = true; return; }
    if (!G.shown) { G.shown = true; cv.style.visibility = ''; } if ((S.cap || 0) !== cap) fit(); if (!S.calm) G.t += dt * .75; if (G.tap) { G.tap += dt; if (G.tap > 3) G.tap = 0; }
    const W = cv.width, H = cv.height, { sc, foc, ring } = view(W, H), L = S.light, a = S.calm ? -.7 : G.t * .32 - .9; S.homeAt = [(ring[0] + Math.sin(a) * 4.7 * ring[2] - foc[0]) / sc[0] + .5, (ring[1] - Math.cos(a) * 4.7 * ring[2] / ring[3] - foc[1]) / sc[1] + .5];
    gl.viewport(0, 0, W, H); const u = (n, ...x) => gl['uniform' + x.length + 'f'](U[n], ...x); u('res', W, H); u('sc', ...sc); u('foc', ...foc); u('par', S.calm ? 0 : S.par.x, S.calm ? 0 : S.par.y); u('lp', L.x, L.y); u('pq', (L.x - .5) * sc[0] + foc[0], (L.y - .5) * sc[1] + foc[1]); u('t', S.calm ? 12 : G.t + 6); u('go', S.calm ? 1 : ease(G.go * 1.25 - .25)); u('fly', S.calm ? 0 : ease(prog / .98) * (S.soft ? .28 : 1)); u('tap', G.tap); u('ring', ...ring); u('al', al); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return G;
})();
