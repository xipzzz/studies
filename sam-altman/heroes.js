/* Six covers to choose from. Number 0 is the first one. The other five each take a painting of this page and let the future into it.
   They are drawn on their own canvas over the cover only, and melt away as the scroll starts. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), root = document.documentElement, S = Stage, top = $('#top'), stick = $('.stick', top), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  // a = shape of the picture, f = middle of the view on wide screens, m = on phones, z = zoom, home = place of the light, sky = room added over the picture, x = extra picture
  const OPT = [
    { id: 'orrery', name: 'First cover' },
    { id: 'aristotle', name: 'Mind of light', a: 2048 / 1568, f: [.5, .53], m: [.26, .52], z: 1.02, home: [.5, .36], x: 'h-bust' },
    { id: 'babel', name: 'Night tower', a: 2048 / 1498, f: [.5, .335], m: [.51, .3], z: .84, zm: .8, home: [.5, .3], x: 'babel-l' },
    { id: 'wanderer', name: 'Red gate', a: 2048 / 1568, f: [.5, .44], m: [.5, .5], z: 1.02, home: [.36, .5] },
    { id: 'villers', name: 'Chrome visor', a: 2048 / 1620, f: [.5, .4], m: [.47, .44], z: 1.02, home: [.42, .34] },
    { id: 'geographer', name: 'Glass Earth', a: 2048 / 1568, f: [.5, .47], m: [.255, .47], z: 1.02, home: [.3, .5], x: 'h-earth' },
  ];
  const cv = document.createElement('canvas'); cv.id = 'fuse'; cv.setAttribute('aria-hidden', 'true'); stick.prepend(cv);
  const gl = S.ok && cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) { cv.remove(); return; }

  const VS = `#version 300 es
  in vec2 p; out vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const HEAD = `#version 300 es
  precision highp float; in vec2 u; out vec4 o; const float PI=3.14159265;
  uniform sampler2D A,B,M,X,T; uniform vec2 res,foc,sc,par,lp; uniform float asp,t,on,en,al,ta; uniform vec4 xb;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ return n2(p)*.55+n2(p*2.1+3.)*.3+n2(p*4.3+9.)*.15; }
  mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
  float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
  float line(float d,float w,float px){ return smoothstep(w+px,w-px*.4,abs(d)); }
  vec2 v,q,qf,qb,P; float fg,px,r0; vec3 m;
  // the painting: the back plate, and the person in front of it who moves a little more
  vec3 pic(){ m=texture(M,qf).rgb; float k=texture(M,qb).b; vec3 c=mix(texture(A,qb).rgb,texture(B,qb).rgb,smoothstep(.02,.4,k)); fg=smoothstep(.12,.88,m.r); return mix(c,texture(A,qf).rgb,fg); }
  // the hand-held light, the same as in the other paintings
  vec3 light(vec3 c,float amb,float lit){ vec2 e=vec2(5./1024.,0.),g=vec2(texture(M,qf+e.xy).g-texture(M,qf-e.xy).g,texture(M,qf+e.yx).g-texture(M,qf-e.yx).g); vec3 N=normalize(vec3(-g*3.4,1.)); vec2 d=(lp-v)*vec2(res.x/res.y,1.); r0=length(d); vec3 L=normalize(vec3(d,.34)); c=pow(c,vec3(2.1)); c*=amb+lit*on*max(dot(N,L),0.)*1.15/(1.+r0*r0*4.2)*vec3(1.18,.98,.74); return c; }
  vec3 stars(vec2 p,float n){ vec2 i=floor(p*n),f=fract(p*n)-.5; float a=h(i),b=h(i+7.7); vec2 c=(vec2(b,h(i+3.1))-.5)*.7; float s=step(.86,a)*smoothstep(.13*b+.05,0.,length(f-c)); return vec3(1.,.93,.86)*s*(.4+.6*sin(t*(.6+b*2.)+a*40.)*.5+.5); }
  void start(){ v=vec2(u.x,1.-u.y); q=(v-.5)*sc+foc; qf=q-par*.017; qb=q-par*.004; P=q*vec2(asp,1.); px=1.4*sc.y/res.y; }
  void done(vec3 c,float low){ c=c/(1.+max(max(c.r,max(c.g,c.b))-.72,0.)*.55); c=pow(max(c,0.),vec3(1./2.1)); c*=1.-.3*smoothstep(.86,1.,u.y); c*=1.-low*pow(smoothstep(.62,0.,u.y),2.); c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.026;
    vec2 k=vec2(u.x*res.x/res.y,u.y); float n=fb(k*3.4)*.8+n2(k*90.)*.1+n2(k*vec2(9.,60.))*.1; float a=smoothstep(n-.05,n+.05,al*1.16-.08); a=al>=1.?1.:al<=0.?0.:a; float edge=a*(1.-a)*4.; c+=vec3(1.,.42,.16)*edge*.5; o=vec4(clamp(c,0.,1.)*a,a); }
  `;
  const FS = {
    /* Aristotle rests his hand on a head made of light. The warm light turns it back to marble. */
    aristotle: `void main(){ start(); vec3 a=pic(); float b=texture(X,qf).r*fg; vec3 c=light(a,.62,1.5);
      float hg=lum(textureLod(A,qf,2.6).rgb), y=qf.y*mix(130.,190.,step(900.,res.y))-hg*9., f=fract(y), w=min(fwidth(y),.5); float shd=clamp((lum(textureLod(A,qf+vec2(-.004,.0),2.).rgb)-lum(textureLod(A,qf+vec2(.004,.0),2.).rgb))*5.+.5,0.,1.); float scan=1.-smoothstep(.17,.17+w*1.1,abs(f-.5));
      vec2 e=vec2(.004,0.); vec2 g=vec2(texture(X,qf+e).r-texture(X,qf-e).r,texture(X,qf+e.yx).r-texture(X,qf-e.yx).r); float rim=clamp(length(g)*1.3,0.,1.)*fg;
      float dt=lum(texture(A,qf).rgb), det=smoothstep(.10,.46,dt); vec3 ice=vec3(.42,.78,1.), hot=vec3(1.,.93,.8);
      float bx=fract(qf.x*90.+h(vec2(floor(y),3.))*90.-t*(.5+h(vec2(floor(y),1.))*2.)); float data=step(.9,bx)*step(.55,h(vec2(floor(y),floor(t*.25))));
      vec3 H=ice*vec3(.6,.75,1.)*(.012+.05*det*det)+mix(ice*vec3(.55,.8,1.),vec3(.93,.98,1.),det*det)*scan*(.035+1.7*det*det*det+.16*det+.20*shd*shd*det)*1.35+hot*scan*data*.55+ice*rim*.42;
      float sw=fract(t*.11); H+=vec3(.7,.92,1.)*exp(-pow((qf.y-mix(.42,1.05,sw))*46.,2.))*.55;
      float nearL=smoothstep(.13,.30,r0+(n2(qf*42.)-.5)*.09), build=smoothstep(0.,1.,en*1.5-(1.-qf.y)*.8); float k=b*mix(nearL,1.,1.-on)*build; vec3 seam=vec3(1.,.55,.2)*b*build*exp(-pow((r0-.21)*22.,2.))*on*.5;
      c=mix(c,H,k)+seam;
      // small squares come loose behind the head and drift up
      vec2 gd=vec2(74.,74./asp); for(int i=0;i<2;i++){ float s=1.+float(i)*.7; vec2 z=qb*gd*s; z.y+=t*(.9+.5*float(i)); vec2 id=floor(z),ff=abs(fract(z)-.5); float d=length((qb-vec2(.115,.50))*vec2(1.25,.85)); float pr=smoothstep(.17,.02,d)*.34; c+=ice*step(1.-pr,h(id))*step(max(ff.x,ff.y),.30)*(1.-fg)*(.35+.65*h(id+4.))*.75*build; }
      // the head lights the sleeve, the hand and the face
      vec2 lh=vec2(.2,.6); float dl=length((qf-lh)*vec2(asp,1.)); c+=pow(a,vec3(1.5))*ice*(1.-b)*(.62/(1.+dl*dl*16.))*fg*build*(.92+.08*sin(t*2.3)); c+=ice*.05*exp(-dl*dl*9.)*(1.-fg)*build;
      // a thin red ring of thought around both heads
      vec2 ep=(qf-vec2(.2,.555))*vec2(asp,1.); ep=rot(.28)*ep; float an=atan(ep.y*4.4,ep.x), rr=length(ep*vec2(1.,4.4)); float fr=step(0.,ep.y); float rg=line(rr-.27,.0016,px*2.6)*(fr+(1.-fr)*(1.-b)*(1.-fg)); float pulse=pow(.5+.5*cos(an-t*.9),18.); c+=vec3(1.,.27,.13)*rg*(.35+1.8*pulse)*build;
      done(c,.40); }`,
    /* Bruegel's tower at night. Light finishes the floors that the builders never did. */
    babel: `float tier(vec2 p,float y,float rx,float ry,float px,float n,out float fr){ vec2 e=vec2(p.x-.5*asp,p.y-y); float d=(length(e/vec2(rx,ry))-1.)*min(rx,ry)*1.2; fr=step(0.,e.y); return line(d*.8,.0009,px); }
      void main(){ start(); vec2 q0=q; vec3 a; m=texture(M,qf).rgb; float tw=smoothstep(.45,.75,m.g)*step(0.,qf.y); a=mix(textureLod(B,vec2(qf.x,abs(qf.y-.012)+.02),1.5).rgb,texture(A,qf).rgb,max(smoothstep(.01,.05,qf.y),tw)); fg=1.; float hor=smoothstep(.352,.372,qf.y);
      vec3 l=light(a,0.,1.), c=pow(a,vec3(2.1)); float L=lum(c); float sky=(1.-hor)*(1.-tw);
      vec3 night=mix(vec3(L),c,.45)*vec3(.050,.058,.105); vec3 sk=mix(vec3(.0012,.0018,.005),vec3(.016,.007,.012),smoothstep(-.3,.36,qf.y))+vec3(L)*vec3(.010,.012,.024)*smoothstep(-.02,.16,qf.y); c=mix(night,sk,sky); c+=stars(P,70.)*sky*(1.-smoothstep(.0,.33,qf.y)*.8); c+=l*.27;
      c+=vec3(.55,.09,.04)*.085*exp(-pow((qf.y-.36)*13.,2.))*(1.-tw);
      // windows, shops and streets switch on
      vec2 w=(qf-xb.xy)/xb.zw; vec4 wn=texture(X,w); float in1=step(0.,w.x)*step(w.x,1.)*step(0.,w.y)*step(w.y,1.), up=smoothstep(0.,1.,en*2.2-(1.-qf.y)*1.1); float fl=.82+.18*sin(t*1.7+floor(w.x*18.)*2.3+floor(w.y*20.)*5.1); c+=wn.rgb*vec3(1.,.72,.42)*wn.a*in1*1.7*up*fl; vec4 gw=textureLod(X,w,3.6); c+=vec3(1.,.48,.17)*gw.a*in1*.62*up*fl;
      { vec2 z=qf*vec2(170.,170./asp*1.3),i=floor(z),f=fract(z)-.5; f-=(vec2(h(i+5.),h(i+8.))-.5)*.62; float s=h(i+11.),town=hor*(1.-tw)*smoothstep(.72,.5,qf.y)*step(qf.x,.86); float on1=step(.74,s)*town*(.35+.65*n2(qf*24.)); float br=h(i+2.); c+=mix(vec3(1.,.55,.2),vec3(1.,.86,.62),br)*smoothstep(.17,.03,length(f*vec2(1.,.8)))*on1*up*(.35+.75*br)*(.75+.25*sin(t*(1.+br*3.)+s*50.)); }
      // light rails around the tower: the front half passes before it, the back half behind
      for(int i=0;i<3;i++){ float k=float(i), y=.545-k*.165, rx=.60-k*.115, ry=.062-k*.010; vec2 e=vec2(P.x-(.505+k*.004)*asp,P.y-y); e=rot(.05-.05*k)*e; float d=(length(e/vec2(rx,ry))-1.)*ry, g=length(vec2(e.x/(rx*rx),e.y/(ry*ry)))*ry/length(e/vec2(rx,ry)); d/=max(g,.12); float front=step(0.,e.y),vis=front+(1.-front)*(1.-tw); float an=atan(e.y/ry,e.x/rx)/PI*.5+.5, sp=(mod(k,2.)<.5?1.:-1.)*(.022+.008*k); float car=0.; for(int j=0;j<3;j++){ float ph=fract(an+t*sp+float(j)/3.+k*.17); car+=smoothstep(.12,.0,ph)*step(ph,.12); } vec3 col=mix(vec3(1.,.22,.12),vec3(1.,.8,.55),step(.5,mod(k,2.))); float drawn=smoothstep(0.,.1,en*1.6-.3-k*.12-abs(an-.75)*.6); c+=col*vis*drawn*(line(d,.0011,px)*(.28+2.2*car)+exp(-abs(d)*120.)*(.04+.42*car)); }
      // the missing floors
      vec3 hl=vec3(1.,.36,.2); for(int i=0;i<8;i++){ float k=float(i), y=.055-k*.052, rx=.155*(1.-k*.105), ry=rx*.17, show=smoothstep(0.,1.,en*2.6-1.-k*.16), fr; float a1=tier(P,y,rx,ry,px,0.,fr); float vis=fr+(1.-fr)*.35; c+=hl*a1*vis*show*(.42+.4*k/7.);
        vec2 e=vec2(P.x-.5*asp,P.y-y); float X1=e.x/rx; if(abs(X1)<1.&&k<7.){ float yb=e.y-ry*sqrt(1.-X1*X1), th=acos(X1)/PI*11.+t*.05*(mod(k,2.)*2.-1.), fw=11./(PI*rx*sqrt(max(1.-X1*X1,.02))), f=abs(fract(th)-.5)/fw; float hgt=.052; float ins=step(-hgt,yb)*step(yb,0.); c+=hl*ins*show*(.02+.42*line(f-.5/fw*.56,.0006,px));  } }
      float bx=abs(P.x-.5*asp), by=smoothstep(.02,-.1,P.y); c+=vec3(1.,.42,.24)*(exp(-bx*bx*52000.)*1.3+exp(-bx*30.)*.10)*smoothstep(-.28,-.33,P.y)*smoothstep(.55,.95,en); c+=vec3(1.,.36,.2)*.10*exp(-dot((P-vec2(.5*asp,-.12))*vec2(1.,.8),(P-vec2(.5*asp,-.12))*vec2(1.,.8))*13.)*en;
      // carriers in the sky
      for(int i=0;i<5;i++){ float k=float(i), y=-.17+k*.095+.012*sin(t*.2+k), x=fract(k*.37+t*(.006+.004*h(vec2(k,2.)))*(mod(k,2.)*2.-1.))*1.9-.45; vec2 e=(P-vec2(x*asp,y)); float s=.7+.5*h(vec2(k,9.)); c+=vec3(1.,.85,.7)*smoothstep(.0028*s,.0008,length(e*vec2(.35,1.)))*sky*1.1+vec3(1.,.16,.1)*smoothstep(.005,.0,length(e-vec2(.007*s,0.)))*sky*(.5+.5*sin(t*4.+k*2.)); }
      c*=1.-.5*smoothstep(.30,.62,abs(q0.x-.5)); done(c,.62); }`,
    /* Friedrich's walker in front of a gate: the old morning inside it, the future outside. */
    wanderer: `void main(){ start(); vec3 a=pic(); vec3 c=light(a,.66,.55), bg=pow(mix(texture(A,qb).rgb,texture(B,qb).rgb,smoothstep(.02,.4,texture(M,qb).b)),vec3(2.1)); float L=lum(bg);
      vec2 C=vec2(.503*asp,.365); vec2 d=P-par*vec2(asp,1.)*.006-C; float r=length(d), R=.262*(1.-pow(1.-clamp(en*1.5,0.,1.),3.)), an=atan(d.y,d.x);
      // outside: night, with the fog kept as grey light
      vec3 nt=mix(vec3(L),bg,.35)*vec3(.022,.025,.038); nt=mix(nt,vec3(.0012,.0015,.003),smoothstep(.36,.02,qb.y)*.75); nt+=stars(P,64.)*smoothstep(.36,.2,qb.y)*.8; nt+=vec3(1.,.07,.025)*(.085*exp(-max(r-R,0.)*8.)*(.25+L*1.6))*step(R,r); float wv=0.; vec3 sea=vec3(0.);
      // the sea of fog becomes a sea of points
      for(int i=0;i<30;i++){ float k=float(i)/30., z=mix(7.,.62,pow(k,.62)); float x=(P.x-C.x)*z, base=.432+.36/z; float hh=(fb(vec2(x*1.5+3.,z*1.7-t*.09))-.5)*.24/z*smoothstep(7.,3.,z); float y=base+hh; float n=22.,cx=(floor(x*n)+.5)/n; float hy=(fb(vec2(cx*1.5+3.,z*1.7-t*.09))-.5)*.24/z*smoothstep(7.,3.,z)+base; vec2 e=vec2((x-cx)/z,P.y-hy); float s=.0011+.0021/z; float dot1=smoothstep(s+px,s-px*.5,length(e)); float glow=exp(-dot(e,e)/(s*s*14.))*.22; float hot=exp(-pow(length(vec2(cx/z,hy-.62)-vec2(0.,.0))*3.4,2.)); vec3 col=mix(vec3(.62,.70,.86),vec3(1.,.24,.12),clamp(hot*1.15,0.,1.)); float rip=pow(.5+.5*sin(length(vec2(cx,z*1.4))*5.-t*1.1),6.); sea+=col*(dot1+glow)*(.22+.55*rip+.6*smoothstep(.0,.1,(base-hy)*z))*smoothstep(7.,4.,z); }
      float show=smoothstep(.2,1.,en); nt+=sea*show*.95;
      float hill=smoothstep(.30,.52,1.-L)*smoothstep(.27,.33,qb.y);
      vec3 day=pow(bg,vec3(.96))*vec3(1.08,.93,.84)*1.02+vec3(.10,.035,.01)*exp(-pow((qb.y-.42)*7.,2.)); float in1=smoothstep(R+px,R-px,r); vec3 sc1=mix(nt,day,in1);
      // the ring itself, a tube with a white heart, and slower marks around it
      float ed=abs(r-R), op=step(.05,R); float bri=.82+.18*sin(an*3.+t*.7)+.35*pow(.5+.5*cos(an-t*.5),14.); sc1+=op*(vec3(1.,.86,.78)*smoothstep(.0044,.0014,ed)*1.5*bri+vec3(1.,.09,.035)*(exp(-ed*150.)*1.2+exp(-ed*30.)*.16)*bri);
      float r2=line(r-R*1.115,.0009,px)*.55; float tk=abs(fract(an/PI*60.+t*.05)-.5); r2+=smoothstep(.10,.04,tk)*step(R*1.115,r)*step(r,R*(1.135+.02*step(.5,fract(floor(an/PI*60.+t*.05)*.2+.1))))*.8; float gap=smoothstep(.0,.05,abs(fract(an/PI*.5+t*.012)-.5)-.09); sc1+=vec3(1.,.42,.28)*r2*gap*op*show;
      // the title stands behind the walker
      float ww=texture(T,v).a*ta; sc1=mix(sc1,mix(vec3(1.,.95,.86)*(.80+.25*on/(1.+r0*r0*5.)),vec3(.028,.008,.010),smoothstep(R*.985,R*.965,r)),ww*.96);
      // the walker: dark, with the red of the gate on his edges
      vec2 e=vec2(.0045,0.); vec2 g=vec2(textureLod(M,qf+e,1.).r-textureLod(M,qf-e,1.).r,textureLod(M,qf+e.yx,1.).r-textureLod(M,qf-e.yx,1.).r); float rim=smoothstep(.12,.7,length(g))*fg; vec3 man=c*vec3(.62,.60,.66); man+=vec3(1.,.24,.12)*rim*.26*exp(-pow(max(r-R*.6,0.)*2.4,2.))*show; man+=pow(a,vec3(1.7))*vec3(1.,.3,.16)*.35*exp(-r*r*7.);
      c=mix(sc1,man,fg); done(c,.34); }`,
    /* Mademoiselle du Val d'Ognes wears a mirror visor. A new planet stands in her window. */
    villers: `float box(vec2 p,vec2 b,float r){ vec2 d=abs(p)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
      vec3 sph(vec2 p,out float al1){ vec2 c=vec2(.232,.175); vec2 d=p-c; float R=.118,r=length(d); vec3 k=stars(p+t*.0008,60.)*.95; float neb=fb(p*7.+vec2(t*.01,0.)); k+=vec3(.012,.018,.045)+vec3(.24,.06,.05)*pow(neb,3.)*.7+vec3(.04,.09,.17)*pow(fb(p*5.+4.),3.);
        float a=smoothstep(R+px,R-px,r); vec3 N=vec3(d/R,sqrt(max(0.,1.-r*r/R/R))); vec3 Ld=normalize(vec3(.72,-.5,.42)); float df=max(dot(N,Ld),0.); vec2 b=rot(-.36)*d; float bd=fb(vec2(b.x*7.+t*.02+n2(b*60.)*.12,b.y*62.)); vec3 pc=mix(vec3(.78,.36,.16),vec3(1.,.84,.62),bd); pc=mix(pc,vec3(.52,.14,.08),smoothstep(.55,.8,fb(vec2(b.x*4.,b.y*110.)))); vec3 pl=pc*(df*1.25+.012); pl+=vec3(.9,.5,.3)*pow(1.-N.z,3.)*df*.8;
        vec2 rg=b*vec2(1.,4.6); float rr=length(rg)/R; float ring=smoothstep(1.32,1.36,rr)*smoothstep(2.25,2.2,rr)*(.35+.65*n2(vec2(rr*38.,1.)))*(1.-.8*smoothstep(.03,.0,abs(rr-1.86))); float sh=1.-smoothstep(R*1.02,R*.96,length(d+Ld.xy*.0+vec2(.05,-.035)*1.6))*.85; float fr=step(0.,b.y); k=mix(k,pl,a); k+=vec3(.95,.74,.55)*ring*.62*sh*(fr+(1.-fr)*(1.-a)); k+=vec3(.9,.45,.25)*.12*exp(-max(r-R,0.)*26.)*(1.-a); al1=1.; return k; }
      void main(){ start(); vec3 a=pic(); vec3 c=light(a,.50,.95);
      // the window: sky becomes space, the house switches on
      vec2 w=qb; float pane=step(w.x,.0625)+step(.150,w.x)*step(w.x,.4175); float py=smoothstep(.111,.114,w.y)+smoothstep(.079,.076,w.y); float house=smoothstep(.0,.004,(w.x-.2965)-max(.045-w.y,0.)*-.0+min(0.,w.y-.045)*.42); house=max(house,step(.293,w.x)); vec3 rb=texture(A,qb).rgb; vec2 wp=w*vec2(1.264,1.); float cz=min(min((length((w-vec2(.2475,.320))/vec2(.0165,.034))-1.)*.017,length(wp-vec2(.2455*1.264,.2905))-.0125),min((length((w-vec2(.2690,.318))/vec2(.0125,.036))-1.)*.013,length(wp-vec2(.2625*1.264,.2795))-.0115)); { vec2 e=vec2(.0215,.026),k=wp-vec2(.3425,.292); cz=min(cz,length(k-e*clamp(dot(k,e)/dot(e,e),0.,1.))-.0055); } cz=smoothstep(.0012,-.0012,cz); float warm=1.; float sk=pane*py*smoothstep(.3475,.3445,w.y)*(1.-house)*(1.-clamp(warm,0.,1.)*cz)*(1.-fg); float rail1=smoothstep(.016,-.004,rb.b-rb.r+.0)*step(.315,w.y); 
      float z; vec2 sp=qb*vec2(asp,1.)+par*vec2(asp,1.)*.013; vec3 S1=sph(sp,z); S1+=vec3(.5,.26,.14)*.12*smoothstep(.16,.345,w.y); S1=mix(S1,vec3(.10,.07,.06),rail1*(1.-cz)*.8); float op=smoothstep(0.,1.,en*1.8-w.x*1.2); c=mix(c,pow(S1,vec3(1.45))*.72,sk*op);
      { float pl=clamp(dot(pow(rb,vec3(2.1)),vec3(.3,.59,.11))*5.-.35,0.,1.); vec3 dk=mix(pow(rb,vec3(2.1)),vec3(.035,.02,.04),pl*.8)*vec3(.42,.34,.42); c=mix(c,dk,cz*pane*step(w.y,.3475)*(1.-fg)*op); }
      float wall=pane*step(.3475,w.y)*step(w.y,.578)*(1.-fg); c*=mix(1.,.42,wall*op); float hz=house*pane*py*step(w.y,.3475)*(1.-fg); c*=mix(vec3(1.),vec3(.34,.34,.46),hz*op); { float dk=smoothstep(.42,.30,lum(rb))*step(.302,w.x)*step(w.x,.405); vec2 i=floor(vec2(w.x*24.,w.y*11.)); c+=vec3(1.,.5,.2)*dk*hz*op*step(.38,h(i+2.))*(.5+.2*sin(t*.8+h(i)*30.)); }
      // planet light in the room
      float pd=length((qf-vec2(.16,.3))*vec2(asp,1.)); c+=pow(a,vec3(1.7))*vec3(1.,.44,.22)*.42*fg*op/(1.+pd*pd*7.);
      // her drawing shines through the board
      { vec2 b=(qf*vec2(2048.,1620.)-vec2(441.,731.)); vec2 e1=vec2(349.,-41.),e2=vec2(380.,488.); float D=e1.x*e2.y-e1.y*e2.x; vec2 s=vec2(b.x*e2.y-b.y*e2.x,e1.x*b.y-e1.y*b.x)/D; float dk=smoothstep(.24,.13,lum(a)); float ib=smoothstep(.0,.03,s.x)*smoothstep(1.,.97,s.x)*smoothstep(.0,.02,s.y)*smoothstep(1.,.98,s.y)*dk*fg; vec2 g=(s-vec2(.5,.47))*vec2(1.,1.72); float w2=fwidth(g.x)*1.2,l=0.; float r=length(g); l+=line(r-.23,.002,w2)+line(r-.30,.001,w2)*.4; vec2 rg=rot(-.42)*g; float er=length(rg*vec2(1.,4.)); l+=line(er-.40,.004,w2*2.4)*.9+line(er-.46,.002,w2*2.4)*.6; for(int i=1;i<5;i++){ float k=float(i); float xx=.23*cos(k*PI/5.); l+=step(r,.23)*line(length(g*vec2(.23/max(abs(xx),.02),1.))-.23,.001,w2*2.2)*.3; } l+=(line(g.x,.0008,w2)+line(g.y,.0008,w2))*.35*step(r,.62); vec2 gr=abs(fract(s*vec2(8.,13.))-.5); l+=(smoothstep(.485,.5,gr.x)+smoothstep(.485,.5,gr.y))*.12; float tx=step(.80,s.y)*step(s.y,.93)*step(.10,s.x)*step(fract(s.y*46.),.42)*step(s.x,.35+.45*h(vec2(floor(s.y*46.),2.)))*step(.22,h(floor(vec2(s.x*70.,s.y*46.)))); l+=tx*.55; float dr=smoothstep(0.,.25,en*1.7-.35-s.y); float scan=exp(-pow((s.y-fract(t*.12)*1.3+.1)*22.,2.)); c+=vec3(1.,.40,.20)*ib*dr*(l*(.75+.9*scan)+.028+.07*scan); }
      // the visor
      { vec2 p=(qf*vec2(2048.,1620.)-vec2(1080.,459.)); p=rot(.045)*p; p.y+=p.x*p.x*.00016; float hw=119., hh=43.-5.*abs(p.x)/hw; float nose=smoothstep(30.,0.,length(vec2((p.x+34.)*1.,(p.y-47.)*1.1))); float d=box(p,vec2(hw,hh),36.)+nose*13.; float pw=1.6*fwidth(p.y); vec3 hair=texture(A,qf).rgb; float blond=smoothstep(.10,.20,hair.r-hair.b)*smoothstep(.36,.5,lum(hair)); float over=blond*smoothstep(-16.,-36.,p.y)+blond*smoothstep(96.,112.,abs(p.x)); over=clamp(over,0.,1.); float vis=smoothstep(pw,-pw,d)*(1.-over)*smoothstep(.1,.5,en*1.6-.15);
        vec2 n=vec2(p.x/hw,p.y/hh); vec3 N=normalize(vec3(n.x*.95,n.y*1.05,.75)); float bev=smoothstep(-9.,-1.,d); vec2 rf=N.xy*(1.2+.8*bev)+vec2((lp.x-.5)*.35,(lp.y-.5)*.22); float gy=rf.y+.10*sin(rf.x*3.+1.)+.03*sin(rf.x*9.-t*.3);
        vec3 ch=mix(vec3(.02,.03,.06),vec3(.34,.44,.58),smoothstep(-1.4,-.12,gy)); ch=mix(ch,vec3(1.,.80,.56),smoothstep(-.20,-.03,gy)*smoothstep(.04,-.02,gy)); ch=mix(ch,vec3(.045,.025,.03),smoothstep(-.01,.03,gy)); ch+=vec3(.55,.16,.07)*smoothstep(.15,1.1,gy)*.8; float ir=dot(N.xy,vec2(1.6,1.1))+gy*1.2; vec3 iri=.5+.5*cos(6.283*(ir*.55+vec3(.0,.18,.42))+t*.15); ch=mix(ch,ch*.45+iri*.42,.34);
        // the window and its planet, small, in the glass
        { vec2 k=(rf-vec2(-.62,-.34))*vec2(1.,.62); float wb=smoothstep(.02,0.,box(k,vec2(.20,.17),.02)); float mu=1.-smoothstep(.016,.008,min(abs(k.x),abs(k.y+.06))); vec3 wc=vec3(.10,.14,.24)+vec3(1.,.56,.30)*1.1*smoothstep(.105,.095,length(k-vec2(.07,.03))); ch=mix(ch,wc,wb*mu*.92); }
        vec2 hl=n-vec2((lp.x-.5)*1.5,(lp.y-.45)*1.4); ch+=vec3(1.,.93,.8)*(exp(-dot(hl*vec2(1.,2.2),hl*vec2(1.,2.2))*24.)*.9+exp(-dot(hl,hl)*3.)*.12)*on; ch+=vec3(1.,.9,.8)*exp(-pow((d+5.)*.32,2.))*smoothstep(.3,-.8,n.y)*.55; ch*=1.-.55*smoothstep(-7.,0.,d)*smoothstep(-.4,.9,n.y); float ld=line(p.y-hh*.62,1.1,pw)*smoothstep(.86,.7,abs(n.x)); float run=smoothstep(.35,.0,abs(n.x-sin(t*.8)*.7)); ch+=vec3(1.,.13,.06)*(ld*(.45+1.9*run)+exp(-abs(p.y-hh*.62)*.14)*.18*run);
        float gr=lum(texture(A,qf).rgb)-lum(textureLod(A,qf,2.5).rgb); ch*=1.+gr*1.6; 
        float sd=box(p-vec2(3.,15.),vec2(hw-6.,hh),36.); c*=1.-.55*smoothstep(26.,-6.,sd)*(1.-over)*fg*smoothstep(.1,.5,en*1.6-.15);
        c=mix(c,ch,vis); c+=pow(a,vec3(1.6))*vec3(1.,.22,.12)*exp(-pow(length(p-vec2(sin(t*.8)*70.,74.))/70.,2.))*.35*fg*(1.-vis); }
      done(c,.30); }`,
    /* Vermeer's geographer looks up, and the Earth hangs in front of him. */
    geographer: `float land(vec3 n){ vec2 k=vec2(atan(n.x,n.z)/(2.*PI)+.5,acos(clamp(-n.y,-1.,1.))/PI); return textureLod(X,k,0.).r; }
      vec3 turn(vec3 n,float a){ float c=cos(a),s=sin(a); return vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z); }
      void main(){ start(); vec3 a=pic(); vec3 c=light(a,.40,.95); vec3 ice=vec3(.45,.86,1.), am=vec3(1.,.62,.26); float up=smoothstep(0.,1.,en*1.4);
      vec2 C=vec2(.206*asp,.415); vec2 d=P-par*vec2(asp,1.)*.012-C; d.y+=.006*sin(t*.7); float R=.212*(1.-pow(1.-up,3.)), r=length(d); 
      // the open map glows, and its light stands up like a tent
      float paper=smoothstep(.42,.72,lum(a))*smoothstep(.66,.72,qf.y)*step(qf.x,.56)*step(qf.y,.90)*step(.2,qf.x)*fg; float ht=fb(qf*vec2(15.,24.)+2.)*7.; float ct=line(fract(ht-t*.06)-.5,.035,fwidth(ht)*.9); c=mix(c,c*vec3(.45,.62,.72),paper*up); c+=(ice*ct*.85+ice*.07)*paper*up; 
      vec2 b=vec2(.372*asp,.775); float yy=(b.y-P.y)/(b.y-(C.y+R*.75)); float cxn=mix(b.x,C.x,yy), cw=mix(.17,R*.80,yy); float cone=step(0.,yy)*smoothstep(1.02,.7,yy)*smoothstep(cw,cw*.55,abs(P.x-cxn)); float ry=n2(vec2((P.x-cxn)/cw*13.+3.,t*.25))*.7+.3; c+=ice*cone*ry*.085*up*(1.-.45*fg);
      float s2=R*R-r*r; vec3 G=vec3(0.); float body=0.;
      if(s2>0.&&R>.01){ float z=sqrt(s2)/R; vec3 n=vec3(d/R,z); n.yz=rot(-.32)*n.yz; n.xy=rot(.2)*n.xy; float sp=2.0-t*.06; vec3 f=turn(n,sp); vec3 nb=vec3(d/R,-z); nb.yz=rot(-.32)*nb.yz; nb.xy=rot(.2)*nb.xy; nb=turn(nb,sp);
        for(int j=0;j<2;j++){ vec3 k=j==0?nb:f; float la=asin(clamp(k.y,-1.,1.)), lo=atan(k.x,k.z); float n1=78.; float li=floor(la/PI*n1)+.5, lc=li/n1*PI, cn=max(floor(n1*2.*cos(lc)),1.); float oi=floor(lo/(2.*PI)*cn)+.5, oc=oi/cn*2.*PI; vec3 kc=vec3(cos(lc)*sin(oc),sin(lc),cos(lc)*cos(oc)); float ld=smoothstep(.4,.6,land(kc)); float dd=length(k-kc); float w=.0105,pp=px/R; float dot1=smoothstep(w+pp,w-pp*.6,dd)*smoothstep(.02,.35,z); float tw=.7+.5*h(vec2(li,oi)); vec3 col=mix(ice,am,step(.90,h(vec2(oi,li)))); if(j==0) G+=ice*dot1*ld*.16; else { G+=col*dot1*(ld*1.05*tw+.05); float gl1=line(fract(la/PI*12.)-.5,.0,.03)+line(fract(lo/PI*12.)-.5,.0,.03); G+=ice*gl1*.05; G+=ice*ld*.055; } }
        float fr=pow(1.-z,2.6); G+=ice*fr*.85; vec3 hv=normalize(vec3((lp-vec2(.5))*vec2(1.6,1.6)-(vec2(.206,.415)-.5)*1.6,.8)); G+=vec3(1.,.9,.72)*pow(max(dot(normalize(vec3(d/R,z)),hv),0.),46.)*.5*on; body=.55+.25*fr; 
        // routes, drawn like his own, with a light that travels
        for(int i=0;i<5;i++){ float k=float(i); vec3 p1=normalize(vec3(sin(k*2.1+.3),(h(vec2(k,1.))-.5)*1.1,cos(k*2.1+.3))),p2=normalize(vec3(sin(k*2.1+1.5),(h(vec2(k,2.))-.5)*1.3,cos(k*2.1+1.5))); vec3 nn=normalize(cross(p1,p2)); float ds=dot(f,nn); vec3 fp=normalize(f-nn*ds); float tot=acos(dot(p1,p2)),aa=atan(dot(cross(p1,fp),nn),dot(p1,fp))/tot; float in1=step(0.,aa)*step(aa,1.); float tr=fract(t*.13+k*.21); G+=vec3(1.,.30,.14)*in1*line(ds,.0028,px/R)*(.5+1.8*smoothstep(.22,0.,abs(aa-tr))); } }
      float gv=1.-fg*.0; float hide=fg*smoothstep(.36,.385,qf.x); c=mix(c,c*(1.-body*.86),step(r,R)*(1.-hide)); c+=G*(1.-hide); c+=ice*(.17*exp(-max(r-R,0.)*13.))*step(R,r)*(1.-hide*.7)*up;
      // two brass rings from the old globe, now made of light
      for(int i=0;i<2;i++){ float k=float(i); vec2 e=rot(k<.5?-.34:.95)*d; float RR=R*(1.20+.13*k),sq=k<.5?.20:.30; float l=length(e/vec2(1.,sq)); float g=length(vec2(e.x,e.y/(sq*sq)))/max(l,.0001); float ds=(l-RR)/max(g,1.); float front=step(0.,e.y),vis=max(front,smoothstep(R-px,R+px,r)); float an=atan(e.y/sq,e.x); float bead=smoothstep(.0085,.004,length(e-vec2(cos(t*.5+k*2.),sin(t*.5+k*2.)*sq)*RR)); c+=am*vis*(1.-hide)*up*(line(ds,.0013,px)*(.65+.5*sin(an*2.+t))+step(.93,fract(an/PI*36.))*line(ds,.0052,px)*.55)+vec3(1.,.82,.55)*bead*1.4*vis*(1.-hide)*up; }
      // the Earth lights his face and sleeve, and the tip of the dividers
      float dl=length(d-vec2(.05,.0)); c+=pow(a,vec3(1.5))*ice*fg*up*.78/(1.+dl*dl*10.)*smoothstep(.30,.36,qf.x); vec2 tp=(qf-vec2(.4815,.7565))*vec2(asp,1.); c+=vec3(1.,.4,.2)*(exp(-dot(tp,tp)*9000.)*1.6+exp(-length(tp)*46.)*.4)*(.75+.25*sin(t*3.))*up;
      done(c,.46); }`,
  };

  const TX = ['A', 'B', 'M', 'X', 'T'], UN = ['res', 'foc', 'sc', 'par', 'lp', 'asp', 't', 'on', 'en', 'al', 'ta', 'xb'], ext = gl.getExtension('EXT_texture_filter_anisotropic');
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const shader = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const build = (id) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, HEAD + FS[id])); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p); const U = {}; [...TX, ...UN].forEach((n) => { U[n] = gl.getUniformLocation(p, n); }); TX.forEach((n, i) => gl.uniform1i(U[n], i)); return { p, U }; };
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const bitmap = async (src) => { try { return await createImageBitmap(await (await fetch(src)).blob(), { premultiplyAlpha: 'none' }); } catch (e) { const im = new Image(); im.src = src; await im.decode(); return im; } };
  const tex = (im, wrap = gl.CLAMP_TO_EDGE) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4); return x; };
  const need = (o) => o.wait || (o.wait = Promise.all([...['', '-b', '-m'].map((s) => bitmap(`art/${o.id}${s}.webp`)), ...(o.x ? [bitmap(`art/${o.x}.webp`)] : [])]).then((l) => { o.t = l.map((im, i) => tex(im, o.id === 'babel' && i < 3 ? gl.MIRRORED_REPEAT : o.x === 'h-earth' && i === 3 ? gl.REPEAT : gl.CLAMP_TO_EDGE)); o.g = build(o.id); }).catch((e) => { console.error('cover', o.id, e); o.bad = true; o.wait = null; }));

  /* the title that stands behind the walker, drawn as a picture of the whole view */
  let word = null; const drawWord = () => { const W = cv.width, H = cv.height, c = document.createElement('canvas'), g = c.getContext('2d'), tall = W / H < .9; c.width = W; c.height = H; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    const F = (s) => { g.font = `700 ${s}px 'Schibsted Grotesk', Helvetica, Arial, sans-serif`; g.letterSpacing = `${-.058 * s}px`; }, C = (s) => { g.font = `400 ${s * 1.3}px 'Pinyon Script', cursive`; g.letterSpacing = '0px'; };
    if (tall) { const s = W * .17, L = [['The', F], ['Candlelight', C], ['Edition', F]]; L.forEach(([w, f], i) => { f(s); const k = g.measureText(w).width; g.fillText(w, (W - k) / 2 - (i === 0 ? W * .24 : i === 2 ? -W * .14 : 0), H * .175 + s * (i + .55) * .86); }); }
    else { let s = 100; const parts = [['The', F], ['Candlelight', C], ['Edition', F]], sp = .17, run = (z) => parts.map(([w, f]) => { f(z); return g.measureText(w).width; }); const tot = run(s).reduce((a, b) => a + b, 0) + 2 * sp * s; const right = Math.min(130 * S.dpr2, W * .1), room = W - right * 2; s = Math.min(s * room / tot, H * .25); const ws = run(s); let x = (W - ws.reduce((a, b) => a + b, 0) - 2 * sp * s) / 2; const y = H * .475; parts.forEach(([w, f], i) => { f(s); g.fillText(w, x, y); x += ws[i] + sp * s; }); }
    if (word) gl.deleteTexture(word); word = tex(c); };

  /* size and view */
  let dirty = true; const fit = () => { const w = stick.clientWidth, H = stick.clientHeight, d = Math.min(devicePixelRatio || 1, w < 800 ? 1.4 : 1.5, S.cap || 9, 2200 / w); S.dpr2 = d; cv.width = Math.round(w * d); cv.height = Math.round(H * d); dirty = true; if (word) drawWord(); };
  const view = (o, push) => { const A = cv.width / cv.height, tall = A < .9, z = (tall && o.zm || o.z) * (1 + push), sc = A > o.a ? [1 / z, o.a / A / z] : [A / o.a / z, 1 / z], f = tall ? o.m : o.f; if (o.id === 'babel') return { sc, foc: f }; return { sc, foc: f.map((v, i) => { const lo = sc[i] / 2 + .01; return lo > .5 ? .5 : Math.max(lo, Math.min(1 - lo, v)); }) }; };

  let cur = 0, old = 0, mix = 1, time = 0, was = 0, word1 = 0; const ens = OPT.map(() => 0);
  const paint = (o, al, i, p) => { if (!o.g || al <= 0) return; const { sc, foc } = view(o, p * .35), { p: pr, U } = o.g; gl.useProgram(pr); o.t.forEach((x, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x); }); if (o.id === 'wanderer') { if (!word && S.fonts) drawWord(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, word); }
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.sc, ...sc); gl.uniform2f(U.foc, ...foc); gl.uniform2f(U.par, S.par.x, S.par.y); gl.uniform2f(U.lp, S.light.x, S.light.y); gl.uniform1f(U.asp, o.a); gl.uniform1f(U.t, time); gl.uniform1f(U.on, S.light.on * (1 + (S.flash || 0) * .7)); gl.uniform1f(U.en, ens[i]); gl.uniform1f(U.al, al); gl.uniform1f(U.ta, word1); gl.uniform4f(U.xb, ...(o.id === 'babel' ? BL : [0, 0, 1, 1])); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const BL = [560 / 2048, 60 / 1498, 1100 / 2048, 1200 / 1498];
  const frame = (now) => { requestAnimationFrame(frame); const dt = Math.min(.05, (now - was) / 1000); was = now; if (document.hidden) return; const h = top.offsetHeight - stick.clientHeight, p = clamp(scrollY / Math.max(1, h)), melt = 1 - clamp((p - .34) / .5), busy = (cur || (old && mix < 1)) && melt > 0;
    S.hold = !!(cur && OPT[cur].g && mix >= 1 && melt >= 1); root.classList.toggle('fused', !!(busy && melt > .5 && (OPT[cur].g || mix < 1))); cv.style.visibility = busy ? '' : 'hidden'; if (!busy) return;
    if (!S.calm) time += dt; if (OPT[cur].g || !cur) mix = S.calm ? 1 : Math.min(1, mix + dt / 1.5); if (OPT[cur].g) ens[cur] = S.calm ? 1 : Math.min(1, ens[cur] + dt / 3.2); word1 += ((p < .3 && cur === 3 ? 1 : 0) - word1) * (1 - Math.exp(-dt * 3)); if (S.calm) word1 = p < .3 ? 1 : 0;
    if (cur && performance.now() - (S.moved || -1e9) > 5200) { const o = OPT[cur], { sc, foc } = view(o, 0), k = S.calm ? 0 : 1; S.homeAt = [(o.home[0] + k * Math.sin(time * .43) * .09 - foc[0]) / sc[0] + .5, (o.home[1] + k * Math.sin(time * .61 + 1) * .05 - foc[1]) / sc[1] + .5]; } else S.homeAt = null;
    if (Math.abs(stick.clientWidth * S.dpr2 - cv.width) > 2 || Math.abs(stick.clientHeight * S.dpr2 - cv.height) > 2) fit(); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const e = mix * mix * (3 - 2 * mix); if (old && mix < 1) paint(OPT[old], Math.min(melt, cur ? 1 : 1 - e), old, p); if (cur) paint(OPT[cur], Math.min(melt, e), cur, p); };

  /* the picker */
  const nav = document.createElement('div'); nav.className = 'covers'; nav.setAttribute('role', 'radiogroup'); nav.setAttribute('aria-label', 'Choose a cover'); nav.innerHTML = OPT.map((o, i) => `<button type="button" role="radio" aria-checked="false" data-c="${i}" title="${o.name}"><i style="background-image:url(art/h-t${i}.webp)"></i><span>${o.name}</span></button>`).join(''); stick.append(nav); const bs = [...nav.children];
  const cap = $('.motto .cap', top), pick = (i, first) => { if (i === cur && !first) return; old = cur; cur = i; mix = 0; ens[i] = 0; top.dataset.cover = i; bs.forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); cap.style.setProperty('--pic', `url(art/${OPT[i].id}-s.webp)`); if (i) need(OPT[i]); try { localStorage.setItem('candle-cover', i); if (!first) history.replaceState(null, '', i ? '#cover-' + i : '#top'); } catch (e) { /* storage is off or framed */ } requestAnimationFrame(() => dispatchEvent(new Event('resize'))); };
  nav.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); pick(+b.dataset.c); } }); nav.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (cur + d + 6) % 6; pick(n); bs[n].focus(); });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cur = old = 0; S.hold = false; cv.remove(); nav.remove(); top.dataset.cover = 0; root.classList.remove('fused'); });
  const fromHash = () => { const m = /^#cover-([1-5])$/.exec(location.hash); return m ? +m[1] : null; }; let kept = 0; try { kept = +localStorage.getItem('candle-cover') || 0; } catch (e) { /* storage is off */ }
  addEventListener('hashchange', () => { const n = fromHash(); if (n !== null) { pick(n); scrollTo(0, 0); } }); addEventListener('resize', fit); fit(); pick(fromHash() ?? (kept < 6 ? kept : 0), true); if (document.fonts) Promise.all([document.fonts.load("400 60px 'Pinyon Script'"), document.fonts.load("700 40px 'Schibsted Grotesk'")]).then(() => { if (word) drawWord(); }).catch(() => {}); requestAnimationFrame(frame);
})();
