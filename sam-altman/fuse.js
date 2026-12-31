/* Four old paintings with the new age inside them. It is there from the first moment, and the scroll moves the view closer.
   Each one is drawn into its own small picture, and the page lays its words and brush strokes over that. */
(() => {
  const S = window.Stage || Stage, gl = S.gl; if (!gl || !S.ok) return;
  const VS = `#version 300 es
  in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
  const HEAD = `#version 300 es
  precision highp float; out vec4 o;
  uniform sampler2D A,B,C,D,E; uniform vec2 res,foc,sc,par,lp,off,pq; uniform float t,go,push,tall; 
  vec2 v; float asp, ahead=0.; // ahead: how much of this point stands in front of the big title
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
  `;
  const MIND = `
  uniform vec4 box; uniform float tap,spin;
  const vec2 EYE=vec2(.470,.278); const float ER=.158;
  // one piece of the clock: cell in the sheet, turned by a. xyz = colour, w = cover, n = its shape
  vec4 piece(vec2 p,vec2 cell,float a,float s,float px,out vec3 n){ p/=s; n=vec3(0.,0.,1.); if(max(abs(p.x),abs(p.y))>5.98) return vec4(0.); mat2 R=rot(a); vec2 e=R*p; vec2 uv=(cell+e/12.+.5)*.5; vec2 gx=vec2(px/s/24.,0.), gy=gx.yx; vec4 q=textureGrad(C,vec2(uv.x*.5+.5,uv.y),gx*vec2(.5,1.),gy); vec3 al=textureGrad(C,vec2(uv.x*.5,uv.y),gx*vec2(.5,1.),gy).rgb; vec2 nn=vec2(q.r*2.-1.,1.-q.g*2.); n=vec3(nn*R,0.); n.z=sqrt(max(.04,1.-dot(n.xy,n.xy))); n=normalize(n); return vec4(lin(al),S(.25,.75,q.b)); }
  float cover(vec2 p,vec2 cell,float a,float s){ p/=s; if(max(abs(p.x),abs(p.y))>5.9) return 0.; vec2 uv=(cell+(rot(a)*p)/12.+.5)*.5; return textureLod(C,vec2(uv.x*.5+.5,uv.y),3.).b; }
  vec3 env(vec3 r,float l){ float up=-r.y; vec3 q=vec3(.022,.030,.044)*(1.+.8*up); vec2 lo=(lp-.5)*vec2(1.4,-1.);
    q+=vec3(1.,.84,.60)*.62*S(.42,1.05,-r.x*.62+up*.72+r.z*.05+lo.x*-.25); q+=vec3(.52,.37,.18)*.75*S(.25,.85,r.x*.85-up*.05); q+=vec3(.32,.12,.05)*.6*S(.15,.8,-up);
    float hot=max(dot(r,normalize(vec3(lo.x*1.7,-lo.y*1.7,.75))),0.); q+=vec3(1.,.93,.82)*(pow(hot,40.)*1.7+pow(hot,6.)*.12);
    q+=vec3(.35,.62,.85)*.35*exp(-pow((r.x*.5+up*.86+.1+.25*sin(t*.23))/.09,2.)); return q; }
  vec3 metalc(vec3 al,vec3 n,vec2 p,float core){ vec3 V=normalize(vec3(p*.05,1.)), R=reflect(-V,n); vec2 lo=(lp-.5)*vec2(1.4,1.); vec3 L=normalize(vec3(lo*1.6,.8)); float mx=max(al.r,max(al.g,al.b)); vec3 e=env(vec3(R.x,R.y,R.z),0.); vec3 c=al*(e*3.0+.06)+al*vec3(1.,.93,.82)*(pow(max(dot(R,L),0.),18.)*2.2+max(dot(n,L),0.)*.38); c+=al*vec3(1.,.55,.22)*core*max(dot(n,normalize(vec3(-p,1.6))),0.); return c; }
  // the little clock in the head
  vec3 clock(vec2 p,float px,float pul){ vec3 n; vec2 pr=par*vec2(.32,.24); float core=(1.1+.7*pul)/(1.+dot(p,p)*.16); vec4 b=piece(p,vec2(0.),0.,1.,px,n); float rr=length(p); vec3 c; 
    vec2 d=p+pr; if(rr<4.75){ vec3 n0; vec4 b0=piece(d,vec2(0.),0.,1.,px,n0); c=metalc(b0.rgb,n0,d,core*.55)*.62; c+=vec3(1.,.46,.15)*exp(-dot(d-vec2(-1.,.75),d-vec2(-1.,.75))*.30)*(.16+.20*pul); }
    else c=metalc(b.rgb,n,p,core);
    float A=t*.28+spin; vec2 ca=vec2(-1.0,.75), cb=ca+3.44*vec2(.80,-.60), cc=vec2(-1.75,-2.35), cd=vec2(1.95,1.95);
    if(rr<4.9){ float in1=S(4.62,4.52,rr); vec2 e; vec4 g; float sh; vec2 so=vec2(-.16,-.22);
      e=p+pr*.75-cc; sh=cover(e+so,vec2(1.,0.),-A*1.5,.25); c*=1.-.6*sh*in1; g=piece(e,vec2(1.,0.),-A*1.5,.25,px,n); c=mix(c,metalc(g.rgb*vec3(1.1,.62,.42),n,e,core),g.a*in1);
      e=p+pr*.60-cb; sh=cover(e+so,vec2(0.,1.),-A*60./28.+.05,.196); c*=1.-.6*sh*in1; g=piece(e,vec2(0.,1.),-A*60./28.+.05,.196,px,n); c=mix(c,metalc(g.rgb*1.5,n,e,core),g.a*in1);
      e=p+pr*.55-ca; sh=cover(e+so,vec2(1.,0.),A,.42); c*=1.-.6*sh*in1; g=piece(e,vec2(1.,0.),A,.42,px,n); c=mix(c,metalc(g.rgb,n,e,core),g.a*in1);
      float bl=1.9*sin(t*5.2); e=p+pr*.25-cd; sh=cover(e+so*1.6,vec2(1.),bl,.27); c*=1.-.6*sh*in1; g=piece(e,vec2(1.),bl,.27,px,n); c=mix(c,metalc(g.rgb,n,e,core*.7),g.a*in1);
      c*=1.-.72*S(3.4,4.7,rr+.35*dot(normalize(p+1e-4),vec2(-.5,-.86)))*in1; }
    // the glass on top
    vec2 lo=(lp-.5)*vec2(3.,2.4); float gl1=S(4.55,4.35,rr)*S(3.5,4.4,length(p-vec2(.9,1.2))); c+=vec3(1.,.9,.75)*gl1*.045; c+=vec3(1.,.95,.85)*exp(-dot(p-lo*1.4+vec2(1.9,2.1),p-lo*1.4+vec2(1.9,2.1))*.55)*.10*step(rr,4.6); return c; }
  // above and beside the canvas the empty wall goes on, so the big title has room over his hat
  vec3 wall(vec2 q){ vec2 a=abs(q), o=abs(q-.5)-.5; return mix(texture(A,q).rgb,texture(D,min(a,2.-a)).rgb,S(-.004,.004,max(o.x,o.y))); }
  vec3 scene(vec2 q){
    vec2 qf=q-par*.010; vec3 p=lin(wall(qf)); vec2 d=(lp-v)*vec2(asp,1.); float r=length(d);
    vec3 c=p*(1.15+1.5*exp(-r*r*3.2)*vec3(1.1,.95,.75)); vec2 k=(qf-box.xy)/box.zw; vec4 N4=vec4(textureLod(B,vec2(clamp(k.x,.004,.996)*.5,clamp(k.y,.002,.998)),0.).rgb*.7+textureLod(B,vec2(clamp(k.x,.01,.99)*.5,clamp(k.y,.002,.998)),3.).rgb*.3,two(B,k).a); float m=S(.3,.75,N4.a);
    // how far the metal has come: from the back of the neck to the face, and always near the pointer
    float line=(k.x-.16)*.95+(k.y-.55)*.16; float n=fbm(k*vec2(5.,7.)+vec2(0.,-t*.05)); vec2 dp=(qf-pq)*vec2(1.,.77); float near=exp(-dot(dp,dp)*70.);
    float f=(line+(n-.5)*.34)-(-.14+.62*go+.045*sin(t*.35)+near*.36*go); float metal=S(.012,-.012,f)*m; 
    if(m>0.){ vec3 N=vec3(N4.rg*2.-1.,0.); vec2 wob=vec2(n2(k*9.+t*.25),n2(k*9.+7.-t*.22))-.5; N.xy+=wob*.045; { vec2 dq=(qf-pq)*vec2(1.,.77); float dl=length(dq); if(tap>0.) N.xy+=normalize(dq+1e-5)*sin((dl-tap*.22)*260.)*exp(-pow((dl-tap*.22)*34.,2.))*.7*exp(-tap*1.2); N.xy+=normalize(dq+1e-5)*sin(dl*210.-t*7.)*exp(-dl*38.)*.16; } N.xy-=normalize(vec2(1.,.25))*exp(-pow(f/.022,2.))*.55; N.z=sqrt(max(1.-dot(N.xy,N.xy),.03)); N=normalize(N); vec3 R=reflect(vec3(0.,0.,-1.),N); R=vec3(R.x,R.y,R.z);
      float det=clamp(lum(p)/max(lum(lin(textureLod(A,qf,4.6).rgb)),.004),.25,2.6); vec3 e=env(R,0.); float fr=pow(1.-N.z,3.); vec3 ch=e*(.22+.70*pow(det,1.1))*(1.30+.9*fr)+p*.14;
      vec2 g=(k-EYE)*vec2(1.,1.4235)/ER*6.; float px=sc.x/res.x/box.z/ER*6., rr=length(g), pul=.5+.5*sin(t*1.4);
      vec3 warm=vec3(1.,.55,.22); float lines=0., scr=0.;
      // plates: long curves over the skull, the neck and the shoulder
      float b1=k.y-.585-.10*(k.x-.4)-.05*sin(k.x*5.), b2=b1-.034, b3=k.x-.285-.10*sin(k.y*4.6+.5), b4=k.y-.80-.22*(k.x-.4), b5=k.x-.47+.16*(k.y-.6);
      float w0=px*ER/6.; lines=max(S(.0014+w0,.0004,abs(b1)),S(.0014+w0,.0004,abs(b2))); lines=max(lines,S(.0012+w0,.0003,abs(b3))*S(.60,.57,k.y)*S(6.4,6.7,rr)); lines=max(lines,S(.0012+w0,.0003,abs(b4))); lines=max(lines,S(.0012+w0,.0003,abs(b5))*step(.64,k.y)); lines=max(lines,S(.05+px,.01,abs(rr-6.75))); lines=max(lines,S(.04+px,.01,abs(abs(g.y-1.2)-.0))*step(6.75,rr)*step(g.x,0.));
      ch*=1.-.80*lines; float hl=max(S(.0040,.0014,abs(b1-.0035)),S(.0040,.0014,abs(b4-.0035))); ch*=1.+.5*hl;
      float band=S(-.002,.002,b1)*S(.036,.032,b1); ch=mix(ch,metalc(vec3(.62,.36,.11),N,g,0.)*1.15,band*(1.-lines)); { float u=k.x*46.; float tk=S(.12,.06,abs(fract(u)-.5))*S(.010,.007,abs(b1-.017)); ch*=1.-.7*tk*band; float run=pow(.5+.5*cos((u-t*3.)*.35),12.); ch+=warm*tk*band*run*3.*go; }
      { vec2 cp=vec2(atan(g.y,g.x)/6.28318*18.,rr-7.25); float id=floor(cp.x); float an=(id+.5)/18.*6.28318; vec2 sp=g-7.25*vec2(cos(an),sin(an)); float sr=length(sp); float hd=S(.26+px,.26-px,sr); vec3 sn=normalize(vec3(sp*2.2,1.)); vec2 sl=rot(id*2.4)*sp; ch=mix(ch,metalc(vec3(.55,.56,.60),sn,g,0.)*(1.-.8*S(.05+px,.03,abs(sl.y))*S(.21,.17,sr)),hd*step(sr,.3)); ch*=1.-.45*S(.40,.26,sr)*(1.-hd); }
      ch+=warm*exp(-pow((rr-6.75)/.35,2.))*(.10+.12*pul)*go; if(rr<6.02){ float inn=S(5.80+px,5.80-px,rr); ch=mix(ch*.25,clock(g,px,pul)*mix(.4,1.,go),inn); }
      c=mix(c,ch,metal); float fire=exp(-pow(f/(.0030+.0035*n2(k*40.+t*.3)),2.))*m; c+=vec3(1.,.50,.17)*fire*1.5*go+vec3(1.,.42,.12)*exp(-pow(f/.05,2.))*m*.13*go; }
    // sparks that leave the edge and climb to his eyes
    vec2 a0=box.xy+box.zw*vec2(.60,.24), a1=vec2(.535,.275); for(int i=0;i<26;i++){ float fi=float(i), z=h(vec2(fi,3.)), w=fract(t*(.045+z*.03)+z*7.3), e=w*w*(3.-2.*w); vec2 mid=mix(a0,a1,.5)+vec2(-.05+.1*h(vec2(fi,8.)),-.10-.10*z); vec2 pp=mix(mix(a0+vec2(z-.5,h(vec2(fi,5.))-.5)*vec2(.10,.22),mid,e),mix(mid,a1+vec2(h(vec2(fi,6.))-.5,z-.5)*.03,e),e); vec2 dd=(qf-pp)*vec2(1.,.77); float s=sin(w*3.1416)*go; c+=vec3(1.,.68,.36)*(exp(-dot(dd,dd)*900000.)*1.6+exp(-dot(dd,dd)*26000.)*.10)*s; }
    vec2 ey=(qf-vec2(.545,.285))*vec2(1.,.77); c+=p*vec3(1.,.6,.3)*exp(-dot(ey,ey)*130.)*1.6*go;
    c*=1.-.35*S(.5,1.05,v.y); return c; }`;
  const MAP = `
  uniform vec4 globe; uniform vec2 land; uniform float tap; const float TAU=6.2831853;
  // a gold ring with fine marks, turned in space. dep: in front of the world or behind it
  vec4 hoop(vec2 k,float R,float w,float ax,float ph,float px,vec2 hand,out vec3 glow,out float dep){
    vec2 a=vec2(cos(ax),sin(ax)), b=vec2(-a.y,a.x); float cs=cos(ph), sn=sin(ph); cs=sign(cs)*max(abs(cs),.05); vec2 p=vec2(dot(k,a),dot(k,b)/cs); float r=length(p); vec2 g=vec2(p.x/r,p.y/r/cs); float gl2=length(g), d=(abs(r-R)-w)/gl2, A=S(px,-px,d-px*.3); dep=p.y*sn;
    float an=atan(p.y,p.x), u=(r-R)/w; vec3 N=normalize(vec3(b*(-sn)*sign(cs),abs(cs))+vec3(a*p.x/r+b*p.y/r*cs,0.)*u*u*u*1.1); vec3 Rf=reflect(vec3(0.,0.,-1.),N); vec3 al=mix(vec3(.62,.37,.11),vec3(.03,.05,.12),S(.62,.5,abs(u))*.92);
    vec3 e=vec3(.08,.09,.11)+vec3(1.,.93,.80)*S(.1,.9,-Rf.x*.8-Rf.y*.5)*.9+vec3(.30,.8,1.)*S(.2,1.,dot(Rf.xy,-normalize(k+1e-4)))*.8; vec3 Lh=normalize(vec3(hand-k,.9)); e+=vec3(1.,.86,.62)*pow(max(dot(Rf,Lh),0.),14.)*1.6; vec3 c=al*3.3*e+al*.10;
    float m1=abs(fract(an/TAU*180.)-.5), m2=abs(fract(an/TAU*36.)-.5), m3=abs(fract(an/TAU*12.)-.5); float tick=max(S(.40,.46,m1)*step(.05,u)*step(u,.45),max(S(.47,.485,m2)*step(-.2,u),S(.488,.494,m3))*step(abs(u),.5)); c+=vec3(1.,.80,.45)*tick*.75; c*=.45+.55*S(-R,R,dep);
    float la=mod(t*.24+ax*2.,TAU)-3.14159; vec2 l2=vec2(cos(la),sin(la)*cs)*R; vec2 lk=a*l2.x+b*l2.y; float ld=length(k-lk); glow=vec3(1.,.72,.40)*(exp(-ld*ld*5200.)*2.2+exp(-ld*26.)*.30); return vec4(c,A); }
  vec3 scene(vec2 q){
    vec2 qf=q-par*.014, qb=q-par*.004; float man=S(.15,.85,two(B,qf).a); vec3 pb=lin(mix(texture(A,qb).rgb,two(B,qb).rgb,S(.03,.30,textureLod(B,vec2(clamp(qb.x,.002,.998)*.5+.5,clamp(qb.y,.002,.998)),2.6).g)));
    vec3 p=mix(pb,lin(texture(A,qf).rgb),man); float L=lum(p); vec3 dusk=p*vec3(.60,.55,.56); vec3 c=mix(p,dusk,go*.85);
    vec2 gp=globe.xy-par*.03+vec2(0.,.006*sin(t*.7)), k=(q-gp)/globe.z*vec2(1.,globe.w); float r=length(k); vec3 cy=vec3(.30,.86,1.), am=vec3(1.,.62,.26);
    // his face, his sleeves and the paper take the light of the world
    vec2 dl=(qf-gp)*vec2(1.,globe.w); float fall=1./(1.+dot(dl,dl)*20.); vec2 e=vec2(.004,0.); float gx=lum(texture(A,qf+e.xy).rgb)-lum(texture(A,qf-e.xy).rgb); float side=clamp(.62-gx*3.2*sign(dl.x),.15,1.7);
    c+=(L*1.15+.004)*cy*fall*side*go*(1.35+.12*sin(t*2.1)); c+=p*am*.25*fall*go;
    // a cone of light from the open map up to the world
    vec2 s0=vec2(.300,.770)-par*.012; float yy=(s0.y-q.y)/(s0.y-gp.y); float wd=mix(.012,globe.z*.92,clamp(yy,0.,1.)), cone=S(1.,.72,abs(q.x-mix(s0.x,gp.x,yy))/wd)*step(0.,yy)*S(1.05,.6,yy); float str=.55+.45*n2(vec2((q.x-mix(s0.x,gp.x,yy))/wd*9.,t*.4)); c+=cy*cone*str*(.05+.10*(1.-yy))*go*(1.-man*.35);
    c+=cy*exp(-dot((q-s0)*vec2(1.,2.4),(q-s0)*vec2(1.,2.4))*900.)*.9*go;
    // the map on the right gives the wall and his sleeve a little light
    { vec2 m=(qf-land)*vec2(1.,globe.w); c+=(L*1.1+.0035)*cy*exp(-dot(m,m)*22.)*go*.75; c*=1.-.30*go*exp(-dot(m*vec2(1.,1.5),m*vec2(1.,1.5))*60.); }
    float R=1., gg=S(0.,1.,go*1.4-.2); vec2 hk=(pq-gp)/globe.z*vec2(1.,globe.w); float px=sc.x/res.x/globe.z; vec3 g1,g2; float z1,z2; vec4 h1=hoop(k,1.30,.058,.34,1.18+.05*sin(t*.4),px,hk,g1,z1), h2=hoop(k,1.15,.036,-.62,-1.02+.07*sin(t*.31),px,hk,g2,z2); float inside=step(r,1.), ho=S(.1,.6,go);
    vec3 was=c; { float b1=step(z1,0.), b2=step(z2,0.); c=mix(c,h1.rgb,h1.a*b1*ho*(1.-man*.0))+g1*b1*ho*(1.-inside*.4); c=mix(c,h2.rgb,h2.a*b2*ho)+g2*b2*ho*(1.-inside*.4); }
    if(r<1.32){ float ti=.41; 
      if(r<R){ float z=sqrt(R-r*r); 
        for(int s=0;s<2;s++){ float fz=s==0?-z:z; vec3 P=vec3(k.x,-k.y,fz); P.xy=rot(ti)*P.xy; vec2 dr=pq*0.; float la=asin(clamp(P.y,-1.,1.)), lo=atan(P.x,P.z)+t*.16+push; vec2 uv=vec2(fract(lo/6.28318+.5),.5-la/3.14159);
          vec3 T=textureGrad(C,uv,vec2(.001,0.),vec2(0.,.001)).rgb; float front=float(s);
          // land is made of small points, the edge of land is a line
          float rows=74.; float ro=floor((la/3.14159+.5)*rows), ca=cos(((ro+.5)/rows-.5)*3.14159); float cols=max(1.,floor(rows*2.*ca)); vec2 cell=vec2(fract(lo/6.28318+.5)*cols,(la/3.14159+.5)*rows); vec2 id=floor(cell), fr=fract(cell)-.5; vec2 ce=vec2((id.x+.5)/cols,1.-(id.y+.5)/rows); float ld=texture(C,vec2(ce.x,ce.y)).g; float dt=S(.36,.20,length(fr*vec2(1.,1.)))*S(.4,.6,ld);
          float tw=h(id+17.), cityl=step(.955,tw)*(.5+.5*sin(t*(1.+tw*4.)+tw*90.)); float shade=mix(.10,1.,front)*mix(.45,1.,z);
          c+=(cy*dt*.62+cy*T.b*.55+am*dt*cityl*2.6)*shade*gg*step(uv.y,go*1.3);
          float gr=S(.985,1.,cos(lo*12.))*.5+S(.985,1.,cos(la*12.))*.5; c+=cy*gr*.075*shade*gg;
          // calls between cities
          if(s==1){ for(int j=0;j<5;j++){ float fj=float(j); vec3 a=normalize(vec3(sin(fj*2.1+.4),.75*sin(fj*3.7),cos(fj*2.1+.4))), b2=normalize(vec3(sin(fj*2.1+1.8),.65*sin(fj*1.9+1.),cos(fj*2.1+1.8))); vec3 Q=vec3(sin(lo)*cos(la),sin(la),cos(lo)*cos(la)); vec3 nn=normalize(cross(a,b2)); float off2=abs(dot(Q,nn)); float A2=acos(clamp(dot(a,b2),-1.,1.)); vec3 tn=cross(nn,a); float an=atan(dot(Q,tn),dot(Q,a)); float w=fract(t*.13+fj*.21); if(an>0.&&an<A2){ float s1=an/A2; float tl=s1-w*1.3; c+=am*S(.0075,.001,off2)*(.10+1.5*step(tl,0.)*exp(tl*7.))*gg; } } } }
        c*=1.-.35*S(.3,1.,z)*gg*.35; c+=cy*pow(r,7.)*.34*gg+cy*.018*gg; }
      c+=cy*exp(-pow((r-1.)/.012,2.))*.55*gg; c+=cy*exp(-max(r-1.,0.)*15.)*step(1.,r)*.12*gg; }
    { float f1=step(0.,z1), f2=step(0.,z2); c=mix(c,h2.rgb,h2.a*f2*ho)+g2*f2*ho; c=mix(c,h1.rgb,h1.a*f1*ho)+g1*f1*ho; }
    { vec3 dc=c-was; ahead=clamp(max(dc.r,max(dc.g,dc.b))*3.2,0.,1.)*.92; ahead=max(ahead,S(1.02,.96,r)*.35*gg); }
    if(tap>0.) c+=cy*exp(-pow((r-1.-tap*1.4)*14.,2.))*1.1*exp(-tap*1.6);
    // scan lines, very soft
    c+=cy*.012*S(1.25,.9,r)*step(.5,fract(gl_FragCoord.y/3.))*gg; vec2 d=(lp-v)*vec2(asp,1.); c*=1.+.25*exp(-dot(d,d)*8.); c*=1.-.30*S(.55,1.05,v.y); return c; }`;
  const TOWER = `
  uniform float cut,tap;
  vec3 scene(vec2 q){
    vec2 qf=q-par*.010; vec3 pt=texture(A,qf).rgb, p=lin(pt); float x=qf.x+(qf.y-.45)*.10; float wob=(n2(vec2(qf.y*26.,t*.35))-.5)*.010+(n2(vec2(floor(qf.y*70.),floor(t*3.)))-.5)*.006; float f=x-cut+wob; float fu=S(-.0012,.0012,f)*go; 
    vec3 c=p*1.05;
    if(f>-.06){ // evening on the new side
      float sk=S(.40,.30,qf.y); vec3 pl=p; { vec4 BB=two(D,qf); pl=mix(p,lin(BB.rgb),S(.1,.6,BB.a)); } vec3 ev=pl*mix(vec3(.17,.20,.30),vec3(.20,.24,.36),sk); ev+=vec3(.95,.36,.13)*exp(-pow((qf.y-.355)/.085,2.))*S(.42,.36,qf.y)*.17; float water=S(.06,.16,p.b-p.r*.72)*S(.5,.6,qf.y);
      vec4 T=two(B,qf); vec3 G=lin(texture(C,qf).rgb), G2=lin(textureLod(C,qf,4.2).rgb), G3=lin(textureLod(C,qf,6.).rgb);
      // the new tower stands on the old rock
      float base=.742+.016*sin(qf.x*31.)+.012*n2(qf*vec2(40.,20.))-.10*pow(abs(qf.x-.52)/.32,2.)*.35-.125*S(.76,.845,qf.x)-.07*S(.26,.18,qf.x); float ground=S(base+.006,base-.006,qf.y); float a=T.a*ground; vec3 tw=lin(T.rgb/max(T.a,.01)); { float mo=max(0.,1.-length((qf-pq)*vec2(1.,.73))*3.2); tw=tw*vec3(.36,.40,.52)+tw*vec3(1.,.62,.36)*S(.52,.80,qf.x+.1*(qf.y-.5))*.30+tw*vec3(1.,.8,.55)*mo*mo*.8; } 
      float bl=.55+.75*n2(vec2(qf.x*46.,qf.y*60.)+t*.22); G=pow(G,vec3(1.25)); float gl=lum(G); G=mix(vec3(gl),G,1.5)*mix(vec3(1.,.74,.44),vec3(.70,.95,1.12),S(-.02,.10,G.b-G.r)); G=max(G,0.); G2*=vec3(1.,.74,.46); float sweep=exp(-pow((fract(t*.07)*1.3-.15-(1.-qf.y))/.035,2.)); if(tap>0.) sweep+=1.4*exp(-pow((tap*.55-(.80-qf.y))/.045,2.));
      ev=mix(ev,tw*1.12+G*(1.75*bl+1.8*sweep),a); ev+=G2*1.25*mix(.55,1.,ground)+G3*vec3(1.,.7,.45)*.55; ev+=p*G3*3.2*(1.-a);
      ev+=G2*vec3(1.,.72,.42)*0.; vec2 rf=vec2(qf.x+.004*sin(qf.y*300.+t*2.),1.52-qf.y); ev+=water*lin(textureLod(C,vec2(rf.x-.12,rf.y),5.).rgb)*.35;
      // carriers with lamps go round the tower, some behind it
      for(int i=0;i<16;i++){ float fi=float(i), z=h(vec2(fi,2.)), y=.10+.56*z, R=.17+.24*y+.05*h(vec2(fi,4.)), w=t*(.05+.05*h(vec2(fi,9.)))*(mod(fi,2.)*2.-1.)+fi*1.7; float sn=sin(w), dp=1./(1.-.33*sn); vec2 pp=vec2(.518+cos(w)*R*dp*.92,.362+(y-.362)*dp-cos(w)*R*.075); float hid=step(sn,0.)*a; vec2 dd=(qf-pp)*vec2(1.,.73); float l=exp(-dot(dd,dd)*700000.)*2.2+exp(-dot(dd,dd)*30000.)*.16; ev+=mix(vec3(1.,.72,.42),vec3(.5,.85,1.),step(.6,z))*l*(1.-hid); }
      vec2 bm=qf-vec2(.518,.02); float be=exp(-pow(bm.x/(.0022+.010*max(-bm.y,0.)),2.))*S(.02,-.02,bm.y); ev+=vec3(.55,.85,1.)*be*.5;
      c=mix(c,ev,fu); }
    float lnl=exp(-pow(f/.0011,2.)); c+=vec3(1.,.80,.52)*(lnl*1.7+exp(-pow(f/.010,2.))*.22+exp(-abs(f)*26.)*.05)*go*(.8+.2*sin(t*3.+qf.y*30.));
    c+=p*vec3(1.,.75,.45)*exp(-abs(f)*18.)*.55*go; 
    // small squares of stone turn into light at the line
    vec2 g=vec2(f*150.,qf.y*118.); vec2 id=floor(g); float z=h(id+floor(t*1.6+h(id)*9.)*.37); c+=vec3(1.,.66,.32)*step(.90,z)*step(abs(fract(g.x)-.5),.36)*step(abs(fract(g.y)-.5),.36)*exp(-abs(f)*85.)*.8*go;
    c*=1.-.45*S(.6,1.05,v.y); return c; }`;
  const WINDOW = `
  uniform vec4 pane; uniform float tap;
  vec3 scene(vec2 q){
    vec2 qf=q-par*.012, qb=q-par*.004; float w=S(.15,.85,two(B,qf).a); vec3 pa=mix(texture(A,qb).rgb,two(B,qb).rgb,S(.03,.30,textureLod(B,vec2(clamp(qb.x,.002,.998)*.5+.5,clamp(qb.y,.002,.998)),2.6).g)); vec3 bg=lin(pa), c=bg*mix(vec3(1.),vec3(.60,.66,.80),go);
    vec2 k=qb/pane.xy; vec3 cy=vec3(.36,.84,1.), am=vec3(1.,.55,.24);
    if(k.x<1.&&k.y<1.){ vec3 D3=texture(D,k).rgb; float sky=D3.r; vec2 u=(qb-par*.022-pane.zw)*vec2(1.42,1.42*1.186)+vec2(0.,.0); u=vec2(u.x/.92,u.y/.92*1.0); u.y=u.y*1.18; vec2 uv=vec2((qb.x-par.x*.016)/.3125*.74+.10,(qb.y-par.y*.012)/.349*.95+.025); uv=clamp(uv,.003,.997);
      vec3 ct=lin(texture(C,uv).rgb), cb=lin(textureLod(C,uv,4.5).rgb); float win=S(.10,.42,lum(ct))*S(.02,.10,abs(ct.r-ct.b)); vec2 id=floor(uv*vec2(300.,200.)); float bl=.72+.42*sin(t*(.5+2.*h(id))+h(id+4.)*50.); float tl=length((uv-vec2((pq.x)/.3125*.74+.10,pq.y/.349*.95+.025))*vec2(1.5,1.)); float wv0=tap>0.?exp(-pow((tl-tap*.8)*9.,2.))*exp(-tap*.8):0.;
      ct=mix(vec3(lum(ct)),ct,.84); vec3 night=ct*mix(1.,bl,win)*1.18+ct*win*wv0*2.4+cb*cb*vec3(1.,.55,.35)*.45; { float ho=exp(-dot((uv-vec2(pq.x/.3125*.74+.10,pq.y/.349*.95+.025))*vec2(1.5,1.),(uv-vec2(pq.x/.3125*.74+.10,pq.y/.349*.95+.025))*vec2(1.5,1.))*14.); night+=ct*ho*.55; }
      // rain of small ships on three roads in the air
      for(int i=0;i<3;i++){ float fi=float(i), y=.30+.17*fi+.02*sin(uv.x*3.+fi), sp=(mod(fi,2.)*2.-1.)*(.035+.02*fi), n=16.+7.*fi; float X=uv.x*n+t*sp*n; float j=floor(X), z=h(vec2(j,fi)); vec2 dd=vec2((fract(X)-.5)/n,(uv.y-y-(z-.5)*.03)*.7); float l=step(.35,z); night+=mix(am,cy,step(.7,z))*l*(exp(-dot(dd,dd)*300000.)*2.+exp(-pow(dd.y/.0012,2.))*S(.014,0.,abs(dd.x))*.22); }
      float wv=mix(1.,D3.g*.8+.6,.85); c=mix(c,night*wv,sky*S(0.,1.,go*1.3-k.x*.3)); }
    // the frame and the wall take some of the light
    vec3 glow=mix(cy,am,.5+.5*sin(t*.31)); float dw=length((qb-vec2(.24,.24))*vec2(1.,.8)); { vec2 kk=min(k,vec2(1.)); float sk1=k.x<1.&&k.y<1.?texture(D,kk).r:0.; c+=bg*glow*exp(-dw*4.2)*.75*go*(1.-sk1); }
    // her, lit by the window and by the thing she draws
    vec3 h0=lin(texture(A,qf).rgb); float L=lum(h0); vec2 e=vec2(.0045,0.); float gx=lum(texture(A,qf+e.xy).rgb)-lum(texture(A,qf-e.xy).rgb); float sd=clamp(.55+gx*3.,.1,1.7); vec3 hc=h0*mix(vec3(1.),vec3(.66,.70,.82),go)+L*glow*sd*exp(-length(qf-vec2(.42,.40))*2.7)*1.25*go; vec2 bo=qf-vec2(.47,.36); hc+=L*am*exp(-dot(bo,bo)*34.)*.85*go; c=mix(c,hc,w);
    // the hologram itself is drawn later, in 3D. Here the room gets a little darker behind it, and her paper glows
    { vec2 z=qf-vec2(.2985,.30)-par*.004; float hb=S(1.15,.35,length(z*vec2(8.6,4.6))); c*=1.-.46*hb*go*(1.-w); vec2 y=qf-vec2(.2985,.43); c+=lum(texture(A,qf).rgb)*cy*exp(-dot(y*vec2(5.4,13.),y*vec2(5.4,13.)))*.55*go*w; }
    vec2 d=(lp-v)*vec2(asp,1.); c*=1.+.35*exp(-dot(d,d)*7.); c*=1.-.30*S(.6,1.05,v.y); return c; }`;
  // f, z = where the picture moves to while it changes (wide), m, zm = the same on tall screens. par = how deep the front layer sits
  // Models on wide windows: the view starts higher than the canvas, then comes down to the head
  const high = (k) => { const A = S.W / S.H; if (A < .9) return null; const P = S.PIC.aristotle, D = DEF.aristotle, e = k * k * (3 - 2 * k), w = Math.max(0, Math.min(1, (A - 1.35) / .4)), x = (a, b, t) => a + (b - a) * t, z = x(x(1, .86, w), D.z, e) * (1 + S.push * .04), sc = A > P.a ? [1 / z, P.a / A / z] : [A / P.a / z, 1 / z], hold = (v, i) => { const lo = sc[i] / 2 + .012; return Math.max(lo, Math.min(1 - lo, v)); };
    P.w[1] = [.5, x(.215, .20, w), x(.90, .70, w)]; return { sc, foc: [x(sc[0] > .97 ? .996 - sc[0] / 2 : hold(.46, 0), sc[0] > .97 ? .996 - sc[0] / 2 : hold(D.f[0], 0), e), x(x(-.175, -.125, w) + sc[1] / 2 + S.pan * .03, hold(D.f[1], 1), e)] }; };
  const DEF = {
    aristotle: { fs: MIND, pics: ['aristotle', 'homer2', 'mech', 'aristotle-b'], view: high, f: [.40, .52], z: 1.13, m: [.215, .47], zm: 1.10, par: 1.7, u: { box: [80 / 2048, 600 / 1568, 680 / 2048, 968 / 1568] } },
    geographer: { fs: MAP, pics: ['geographer', 'geographer-f', 'land', 'heights.png'], land: 1, f: [.41, .52], z: 1.05, m: [.285, .55], zm: 1.02, par: 1.21, u: { globe: [.205, .445, .142, 1568 / 2048] } },
    babel: { fs: TOWER, pics: ['babel', 'tower2', 'tower2-g', 'babel-f'], f: [.5, .40], z: 1.02, m: [.54, .45], zm: 1.02, par: 1.7, u: {} },
    villers: { fs: WINDOW, holo: 1, pics: ['villers', 'villers-f', 'city2', 'sky'], f: [.44, .33], z: 1.05, m: [.39, .38], zm: 1.02, par: 1.42, u: { pane: [640 / 2048, 900 / 1620, 0, 0] } },
  };
  // the wanderer stands in front of his gate again, now that it is open
  if (window.Gate && Gate.scene) { const few = Math.min(innerWidth, innerHeight) < 700 || innerWidth < 800; DEF.wanderer = { fs: Gate.scene, pics: [few ? 'gate-1s' : 'gate-1', 'gate-2', few ? 'gate-3s.jpg' : 'gate-3.jpg', 'gate-4', 'gate-5', 'gate-6'], rep: 2, par: 1, f: [.5, .345], z: 1.1, m: [.5, .475], zm: 1, u: { fly: [0] }, view: (k) => { const e = k * k * (3 - 2 * k), v = Gate.view(S.W, S.H, 1 + e * .20); DEF.wanderer.u.ring = v.ring; return v; } }; }
  const UN = ['res', 'foc', 'sc', 'par', 'lp', 'off', 'pq', 't', 'go', 'push', 'tall', 'box', 'globe', 'cut', 'pane', 'tap', 'spin', 'fly', 'ring', 'land'], F = { DEF, t: 6, spin: 0, tap: 0 };
  const load = async (n) => { const src = `art/${n}${/\./.test(n) ? '' : '.webp'}`; try { return await createImageBitmap(await (await fetch(src)).blob()); } catch (e) { const im = new Image(); im.src = src; await im.decode(); return im; } };
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('fuse ' + gl.getShaderInfoLog(x)); return x; };
  const tex = (im) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
  const make = (d) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `${HEAD} ${d.fs}
  void main(){ v=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res; asp=res.x/res.y; vec2 q=(v-.5)*sc+foc; vec3 c=done(scene(q)); o=vec4(c,1.-ahead); }`)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p); d.U = {}; UN.forEach((n) => { d.U[n] = gl.getUniformLocation(p, n); }); 'ABCDEF'.split('').forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i)); d.prog = p; };
  // pictures come when the chapter is near and leave when it is far
  F.need = (n) => { const d = DEF[n]; if (!d || d.bad || d.wait) return d && d.wait; if (!d.prog) try { make(d); } catch (e) { console.error(e); d.bad = 1; return; } const me = d.wait = Promise.all(d.pics.map(load)).then((l) => { if (d.wait !== me) { l.forEach((i) => i.close && i.close()); return; } d.t = l.map(tex); if (d.rep !== undefined) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, d.t[d.rep]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); } l.forEach((i) => i.close && i.close()); S.dirty = true; }).catch((e) => { console.warn('fuse', n, e); d.wait = null; if (e && e.name === 'SecurityError') d.bad = 1; }); return me; };
  F.keep = (l) => { Object.keys(DEF).forEach((n) => { const d = DEF[n]; if (!l.includes(n) && d.wait) { if (d.t) d.t.forEach((x) => gl.deleteTexture(x)); d.t = null; d.wait = null; } }); };
  let fb = null, tx = null, fw = 0, fh = 0;
  const target = () => { const k = Math.min(1, 1.35 / S.dpr, 2000 / (S.W * S.dpr)), w = Math.max(2, Math.round(S.W * S.dpr * k)), h = Math.max(2, Math.round(S.H * S.dpr * k)); if (w === fw && h === fh) return; fw = w; fh = h; if (!fb) { fb = gl.createFramebuffer(); tx = gl.createTexture(); } gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((x) => gl.texParameteri(gl.TEXTURE_2D, x, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((x) => gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE)); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  // ---- the city she draws: a real 3D model made of light. It turns, you can see through it, and the pointer turns it too
  const HOLO = (() => {
    const V = [], N = 9, tau = Math.PI * 2, rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
    // one corner: place, place on the face, size of the face, kind (0 flat wall, 1 round wall, 2 ring, 3 ground, 4 spark), number of the tower
    const quad = (a, b, c, d, w, h, k, id) => { const P = [[a, 0, 0], [b, w, 0], [c, w, h], [a, 0, 0], [c, w, h], [d, 0, h]]; P.forEach(([p, u, v]) => V.push(...p, u, v, w, h, k, id)); };
    let id = 0;
    const prism = (x, z, r0, r1, y0, y1, n, a0, k, cap = 1) => { const p = (i, r, y, a = a0) => [x + r * Math.cos(a + i / n * tau), y, z + r * Math.sin(a + i / n * tau)]; const w = 2 * r0 * Math.sin(Math.PI / n); for (let i = 0; i < n; i++) { quad(p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1), w, y1 - y0, k, id); if (cap && n === 4) { if (i === 0) quad(p(0, r1, y1), p(1, r1, y1), p(2, r1, y1), p(3, r1, y1), w, w, 0, id + .5); } } };
    const ring = (x, z, r, y, wd, n = 48) => { for (let i = 0; i < n; i++) { const p = (j, q) => [x + q * Math.cos(j / n * tau), y, z + q * Math.sin(j / n * tau)]; quad(p(i, r), p(i + 1, r), p(i + 1, r + wd), p(i, r + wd), 1, 1, 2, i / n); } };
    const Q = Math.PI / 4, box = (x, z, w, y0, y1, a = 0) => prism(x, z, w * .7071, w * .7071, y0, y1, 4, Q + a, 0), next = () => { id = Math.floor(id) + 1; };
    // the tall one in the middle: a twisted tower
    for (let i = 0; i < 11; i++) { const w = .30 - i * .0125; box(0, 0, w, i * .185, (i + 1) * .185, i * .12); } box(0, 0, .10, 2.035, 2.17, 1.3); box(0, 0, .014, 2.17, 2.52, 0); ring(0, 0, .25, 1.36, .035); ring(0, 0, .30, 1.62, .02); next();
    // round towers
    prism(-.46, .12, .135, .135, 0, 1.28, 28, 0, 1); prism(-.46, .12, .10, .10, 1.28, 1.44, 28, 0, 1); ring(-.46, .12, .17, 1.05, .03); box(-.46, .12, .010, 1.44, 1.72); next();
    prism(.40, .38, .12, .075, 0, 1.02, 28, 0, 1); ring(.40, .38, .10, 1.02, .03); next();
    // stepped towers
    box(.50, -.12, .25, 0, .82); box(.50, -.12, .18, .82, 1.32); box(.50, -.12, .11, 1.32, 1.62); box(.50, -.12, .010, 1.62, 1.92); next();
    box(-.14, -.50, .24, 0, .98, .3); box(-.14, -.50, .16, .98, 1.24, .3); next(); box(-.70, -.28, .19, 0, .74, .2); next(); box(.24, -.62, .18, 0, .70, -.2); next();
    box(-.18, .56, .22, 0, .56, .1); box(-.18, .56, .13, .56, .78, .1); next(); box(.76, .20, .15, 0, .50, .5); next(); box(-.62, .52, .15, 0, .40, .4); next(); box(.10, .84, .14, 0, .30, .2); next(); box(.70, -.50, .14, 0, .44, .2); next(); box(-.46, -.66, .15, 0, .52, .6); next();
    for (let i = 0; i < 26; i++) { const a = rnd() * tau, r = .34 + rnd() * .58, w = .05 + rnd() * .06; box(r * Math.cos(a), r * Math.sin(a), w, 0, .07 + rnd() * .20, a); next(); }
    // bridges in the air, two lanes of light round the city
    const bridge = (a, b, y) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * .018, nz = dx / l * .018; quad([a[0] - nx, y, a[1] - nz], [b[0] - nx, y, b[1] - nz], [b[0] + nx, y, b[1] + nz], [a[0] + nx, y, a[1] + nz], l, .036, 0, id); quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + .035, b[1]], [a[0], y + .035, a[1]], l, .035, 0, id); next(); };
    bridge([-.12, .02], [-.34, .10], .92); bridge([.12, -.02], [.38, -.10], 1.10); bridge([.10, .10], [.32, .30], .62); ring(0, 0, .80, .62, .010, 72); ring(0, 0, .92, .24, .010, 72);
    { const g = 1.06; quad([-g, 0, -g], [g, 0, -g], [g, 0, g], [-g, 0, g], 2 * g, 2 * g, 3, 0); }
    for (let i = 0; i < 70; i++) { const s = [rnd(), rnd(), rnd()]; [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([u, v]) => V.push(...s, u, v, 1, 1, 4, i)); }
    const VX = `#version 300 es
    in vec3 a; in vec4 b; in vec2 k; uniform vec2 foc,sc,par,res,base; uniform float t,spin,scale,go,tilt; out vec4 f; out vec3 g; flat out vec2 K;
    void main(){ vec3 p=a; float kd=k.x; if(kd>3.5){ float w=fract(t*(.05+.07*a.y)+a.x), an=a.z*6.283+t*.25; p=vec3(cos(an)*(.25+.8*a.y),w*2.5,sin(an)*(.25+.8*a.y)); g=vec3(p.y,w,0.); }
      float ca=cos(spin),sa=sin(spin); vec3 r=vec3(ca*p.x+sa*p.z,p.y,ca*p.z-sa*p.x); float ct=cos(tilt),st=sin(tilt); float d=r.z*ct-r.y*st; float y=r.y*ct+r.z*st*-1.; float z=1./(1.+d*-.16); 
      vec2 q=base+par*.0165+vec2(r.x*z,-(y*z)*1.2642)*scale; if(kd>3.5){ q+=(b.xy-.5)*vec2(1.,1.2642)*.0052; } else g=vec3(p.y,length(p.xz),d);
      vec2 v=(q-foc)/sc+.5; gl_Position=vec4(v.x*2.-1.,1.-2.*v.y,0.,1.); f=b; K=k; }`;
    const FX = `#version 300 es
    precision highp float; in vec4 f; in vec3 g; flat in vec2 K; uniform float t,go,tap; uniform vec2 res; out vec4 o;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    // a line that is one and a half points wide, soft on both sides
    float ln(float d,float w){ return smoothstep(w*2.3,w*1.1,d)*smoothstep(0.,w*.8,d); }
    void main(){ vec3 cy=vec3(.30,.80,1.), wh=vec3(.80,.96,1.), am=vec3(1.,.62,.26), c=vec3(0.); float kd=K.x, y=g.x; vec2 w=max(fwidth(f.xy),1e-5);
      float grow=go*1.12*2.7, on=smoothstep(grow,grow-.10,y), front=exp(-pow((y-grow)/.05,2.))*step(go,.97), sw=mod(t*.42,3.4), scan=exp(-pow((y-sw)/.035,2.)), tail=smoothstep(sw-.55,sw,y)*step(y,sw);
      if(kd<1.5){ float back=gl_FrontFacing?.30:1.; if(fract(K.y)>.4) back=.6; back*=mix(1.,.55,smoothstep(-.5,.9,g.z)); float id=floor(K.y);
        vec2 e=min(f.xy,f.zw-f.xy); float ex=kd<.5?ln(e.x,w.x):0., ey=ln(e.y,w.y), edge=max(ex,ey); c+=mix(cy,wh,.35)*edge*.80;
        float cell=.052, q=f.y/cell, fl=ln(abs(fract(q+.5)-.5)*cell+w.y*.8,w.y)*smoothstep(cell*.42,cell*.16,w.y); c+=cy*fl*.13;
        float nx=max(1.,floor(f.z/.045)), cx=kd<.5?f.x/f.z*nx:f.x/.03, wx=w.x*(kd<.5?nx/f.z:1./.03); vec2 ce=vec2(floor(cx)+K.y*7.,floor(q)), z=abs(vec2(fract(cx),fract(q))-.5); float hh=h(ce+3.), lit=step(.70,hh)*smoothstep(.42,.30,z.x)*smoothstep(.36,.24,z.y)*smoothstep(.55,.2,max(wx,w.y/cell)); lit*=.55+.45*sin(t*(.4+1.6*h(ce))+hh*40.); c+=mix(cy,am,step(.93,hh))*max(lit,0.)*.42;
        c+=cy*vec3(.6,.8,1.)*(.010+.022*pow(1.-clamp(y/2.2,0.,1.),2.)); if(kd>.5) c+=cy*.016; c+=(cy*.55+wh*edge)*scan*.8+cy*tail*.07; c*=back; }
      else if(kd<2.5){ float e=min(f.y,1.-f.y); float run=pow(.5+.5*cos((K.y-t*.10)*6.2832*3.),10.); c+=mix(am,vec3(1.,.86,.6),run)*(.42+1.1*run)*smoothstep(0.,.3,e); }
      else if(kd<3.5){ vec2 p=f.xy-f.zw*.5; float r=length(p), wr=max(fwidth(r),1e-5), an=atan(p.y,p.x); on=smoothstep(0.,.25,go); float rr=0.; rr+=ln(abs(r-1.02),wr)+ln(abs(r-.98),wr)*.5; float tk=smoothstep(.10,.04,abs(fract(an/6.2832*72.)-.5)*.5); rr+=tk*step(.985,r)*step(r,1.015)*.8; vec2 s=abs(fract(p*7.+.5)-.5)/7., ws=max(fwidth(p),1e-5); rr+=(ln(s.x,ws.x)+ln(s.y,ws.y))*.20*step(r,.98)*smoothstep(.07,.02,ws.y); float wv=fract(t*.16); rr+=exp(-pow((r-wv*1.05)/.02,2.))*(1.-wv)*.5; if(r>1.04) discard; c+=cy*rr*.75+cy*.07*exp(-r*r*2.5); }
      else { vec2 p=f.xy-.5; float r=dot(p,p); c+=mix(cy,am,step(.8,h(vec2(K.y,2.))))*exp(-r*42.)*1.3*sin(g.y*3.1416); }
      if(tap>0.&&kd<3.5) c+=cy*exp(-pow((y-tap*2.2)/.10,2.))*exp(-tap)*.8;
      c*=on; c+=wh*front*.5*step(kd,2.5); c*=.90+.10*sin(gl_FragCoord.y*1.7+t*9.); c*=.97+.03*sin(t*37.)*sin(t*11.); o=vec4(c,1.); }`;
    // laying it over the painting: the sharp city behind her hand, and a soft glow over everything
    const FC = `#version 300 es
    precision highp float; uniform sampler2D X,B; uniform vec2 res,foc,sc,par; uniform float go; out vec4 o;
    void main(){ vec2 u=gl_FragCoord.xy/res, v=vec2(u.x,1.-u.y), q=(v-.5)*sc+foc, qf=clamp(q-par*.012,.002,.998); float w=smoothstep(.15,.85,texture(B,vec2(qf.x*.5+.5,qf.y)).g); vec3 c=textureLod(X,u,0.).rgb*(1.-w);
      vec3 gl=textureLod(X,u,2.).rgb*.16+textureLod(X,u,3.5).rgb*.24+textureLod(X,u,5.2).rgb*.42; c+=gl*(1.-.62*w); c=min(c,1.); o=vec4(c,clamp(max(c.g,c.b)*1.25,0.,.96)*(1.-w)); }`;
    let P = null, R = null, vao, X = null, xf = null, xw = 0, xh = 0, bad = 0, ang = .5, a0 = 0;
    const prog = (vs, fs, names, loc) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); loc.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const U = {}; names.forEach((n) => { U[n] = gl.getUniformLocation(p, n); }); return { p, U }; };
    const init = () => { P = prog(VX, FX, ['foc', 'sc', 'par', 'res', 'base', 't', 'spin', 'scale', 'go', 'tilt', 'tap'], ['a', 'b', 'k']); R = prog(VS, FC, ['X', 'B', 'res', 'foc', 'sc', 'par', 'go'], ['p']); vao = gl.createVertexArray(); gl.bindVertexArray(vao); const was = gl.getParameter(gl.ARRAY_BUFFER_BINDING), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); [[3, 0], [4, 3], [2, 7]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, N * 4, at * 4); }); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, was); X = gl.createTexture(); xf = gl.createFramebuffer(); };
    return (d, go, sc, foc, dt, out) => { if (bad) return; if (!P) try { init(); } catch (e) { console.error('hologram', e); bad = 1; return; }
      if (xw !== fw || xh !== fh) { xw = fw; xh = fh; gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, X); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, xw, xh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, xf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, X, 0); }
      if (!S.calm) { ang += dt * .11; a0 += ((S.light.x - .35) * 1.5 - a0) * (1 - Math.exp(-dt * 3)); }
      const px = S.par.x * d.par, py = S.par.y * d.par, U = P.U; gl.bindFramebuffer(gl.FRAMEBUFFER, xf); gl.viewport(0, 0, fw, fh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(P.p); gl.uniform2f(U.sc, ...sc); gl.uniform2f(U.foc, ...foc); gl.uniform2f(U.par, px, py); gl.uniform2f(U.res, fw, fh); gl.uniform2f(U.base, .2985, .4035); gl.uniform1f(U.scale, .0885); gl.uniform1f(U.tilt, .30 + (S.calm ? 0 : (S.light.y - .5) * .16)); gl.uniform1f(U.t, S.calm ? 12 : F.t); gl.uniform1f(U.spin, ang + a0 + F.spin); gl.uniform1f(U.go, go); gl.uniform1f(U.tap, S.calm ? 0 : F.tap);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, V.length / N); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, X); gl.generateMipmap(gl.TEXTURE_2D);
      const u = R.U; gl.bindFramebuffer(gl.FRAMEBUFFER, out); gl.viewport(0, 0, fw, fh); gl.blendFuncSeparate(gl.ONE_MINUS_DST_COLOR, gl.ONE, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(R.p); gl.uniform1i(u.X, 6); gl.uniform1i(u.B, 1); gl.uniform2f(u.res, fw, fh); gl.uniform2f(u.sc, ...sc); gl.uniform2f(u.foc, ...foc); gl.uniform2f(u.par, px, py); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); };
  })();
  // ---- the map he works on: a round piece of land, a real 3D model. Drag it to look from another side
  const LAND = (() => {
    const N = 8, V = [], I = [], few = Math.min(innerWidth, innerHeight) < 700, RG = few ? 84 : 140, SG = few ? 220 : 340, TW = few ? 900 : 1360, TH = Math.round(TW * 1.25 / 1.36), tau = Math.PI * 2, M = F.map = { yaw: .92, tilt: .24, sway: 0, vy: 0, vt: 0, grab: 0, idle: 9 };
    const push = (a, b, k) => V.push(...a, ...b, k) / N - 1, grid = (n, m, at) => { const o = V.length / N; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) at(i / n, j / m); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = o + i * (m + 1) + j; I.push(p, p + 1, p + m + 2, p, p + m + 2, p + m + 1); } };
    grid(RG, SG, (u, w) => push([Math.pow(u, .8), w * tau, 0], [0, 0, 0, 0], 0)); grid(4, SG, (u, w) => push([u, w * tau, 0], [0, 0, 0, 0], 1)); const solid = I.length; grid(6, 180, (u, w) => push([1 + u * .30, w * tau, u], [0, 0, 0, 0], 2));
    // five towns, and the roads between them
    const T = [[-.52, .40], [-.16, .20], [.30, .46], [.66, -.10], [-.60, -.30]], W = [[0, 1], [1, 2], [2, 3], [1, 4]];
    W.forEach(([a, b], n) => grid(46, 1, (u, w) => push([u, w * 2 - 1, n], [...T[a], ...T[b]], 3))); T.forEach((p, n) => { grid(1, 1, (u, w) => push([w * 2 - 1, u, 0], [...p, 0, n], 5)); grid(1, 1, (u, w) => push([w * 2 - 1, u * 2 - 1, 0], [...p, .15, n], 4)); }); for (let n = 0; n < 46; n++) { const a = n * 2.4, r = Math.sqrt((n + .5) / 46) * .98; grid(1, 1, (u, w) => push([w * 2 - 1, u * 2 - 1, 1], [r * Math.cos(a), r * Math.sin(a), .1, n + 9], 4)); }
    const VX = `#version 300 es
    precision highp float; precision highp sampler2D; in vec3 a; in vec4 b; in float k; uniform sampler2D D; uniform float t,yaw,tilt,go; out vec4 f; out vec3 nr; out vec3 w; flat out float K;
    float tx(ivec2 i){ vec2 c=texelFetch(D,clamp(i,ivec2(0),textureSize(D,0)-1),0).rg; return (c.r*65280.+c.g*255.)/65535.*.60-.10; }
    float hg(vec2 p){ vec2 u=(p*.5+.5)*(vec2(textureSize(D,0))-1.); ivec2 i=ivec2(floor(u)); vec2 e=fract(u); return mix(mix(tx(i),tx(i+ivec2(1,0)),e.x),mix(tx(i+ivec2(0,1)),tx(i+ivec2(1,1)),e.x),e.y); }
    float up; float top(vec2 p){ return max(hg(p),0.)*up; }
    vec4 see(vec3 p,out float d){ float c=cos(yaw),s=sin(yaw); vec3 r=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); c=cos(tilt); s=sin(tilt); d=r.z*s*0.+r.z*c+r.y*s; float y=r.y*c-r.z*s, z=1./(1.-d*.16); return vec4(r.x*z/1.36,(y*z-.02)/1.25,-d*.45,1.); }
    vec3 road(float s){ vec2 q=mix(b.xy,b.zw,s); vec2 n=normalize(vec2(b.y-b.w,b.z-b.x)); q+=n*sin(s*3.1416)*.10; return vec3(q.x,mix(top(b.xy),top(b.zw),s)+.012+sin(s*3.1416)*.20,q.y); }
    void main(){ K=k; up=smoothstep(.15,1.,go); float d; vec3 p; nr=vec3(0.,1.,0.); f=vec4(0.); 
      if(k<.5){ vec2 q=a.x*vec2(cos(a.y),sin(a.y)); float h=hg(q), e=.0075; p=vec3(q.x,max(h,0.)*up,q.y); nr=normalize(vec3(hg(q-vec2(e,0.))-hg(q+vec2(e,0.)),2.*e,hg(q-vec2(0.,e))-hg(q+vec2(0.,e)))); if(h<0.) nr=vec3(0.,1.,0.); vec2 u=q*.5+.5; f=vec4(h,a.x,texture(D,u).b,a.y); }
      else if(k<1.5){ vec2 q=vec2(cos(a.y),sin(a.y)); float h=top(q); p=vec3(q.x,mix(h,-.13,a.x),q.y); nr=vec3(q.x,0.,q.y); f=vec4(a.x,p.y,h,a.y); }
      else if(k<2.5){ p=vec3(a.x*cos(a.y),-.13,a.x*sin(a.y)); f=vec4(a.z,a.x,0.,a.y); }
      else if(k<3.5){ p=road(a.x); f=vec4(a.x,a.y,a.z,0.); }
      else { float g=a.z>.5?fract(t*(.05+.03*fract(b.w*.37))+b.w*.618):0.; p=vec3(b.x,top(b.xy)+(k<4.5?b.z*(a.z>.5?g*4.5:1.):a.y*.15)*up,b.y); f=vec4(a.xy,b.w,a.z>.5?g:-1.); }
      w=p; vec4 P=see(p,d); if(k>2.5&&k<3.5){ float d2; vec4 Q=see(road(a.x+.02),d2); vec2 n=normalize(vec2(P.y-Q.y,Q.x-P.x)*vec2(1.25,1.36)); P.xy+=n*a.y*.011/vec2(1.36,1.25); } else if(k>3.5){ float s=k>4.5?.0035:(a.z>.5?.012:.055); P.xy+=vec2(a.x,k>4.5?0.:a.y)*s/vec2(1.36,1.25); } if(k>2.5) P.z-=.012; nr=vec3(nr); gl_Position=P; }`;
    const FX = `#version 300 es
    precision highp float; in vec4 f; in vec3 nr; in vec3 w; flat in float K; uniform float t,go,yaw,tilt,tap,held; uniform vec2 hand,res; out vec4 o;
    float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float ln(float x,float px,float s){ return smoothstep(px*(s+.7),px*max(s-.7,0.),abs(fract(x-.5)-.5)); }
    void main(){ vec3 cy=vec3(.30,.82,1.), wh=vec3(.86,.97,1.), am=vec3(1.,.64,.27), c=vec3(0.); float A=1., c1=cos(yaw), s1=sin(yaw); vec3 n=normalize(nr); vec3 v=vec3(c1*n.x+s1*n.z,n.y,c1*n.z-s1*n.x); // turned with the view, the light stays in the room
      vec3 L=normalize(vec3(-.74,.50,.28)); float r=length(w.xz), open=smoothstep(.02,.5,go)*1.25; float on=smoothstep(open,open-.05,r), front=exp(-pow((r-open)/.03,2.))*step(open,1.2);
      if(K<.5){ float h=f.x, wx=fwidth(h); float lam=max(dot(v,L),0.), rim=pow(1.-max(dot(v,normalize(vec3(0.,sin(tilt),cos(tilt)))),0.),3.);
        if(h>0.){ float ao=smoothstep(.05,1.,f.z), hi=smoothstep(.12,.44,h); vec3 body=mix(vec3(.022,.082,.100),vec3(.085,.165,.195),hi); c=body*(.35+.65*ao)+mix(vec3(.16,.47,.56),vec3(.70,.90,.96),hi)*pow(lam,1.35)*ao*1.18+vec3(.9,.55,.30)*max(dot(v,normalize(vec3(.8,.25,.2))),0.)*ao*.10+cy*rim*.10;
          float q=h/.0125, px=wx/.0125, thin=ln(q,px,.55)*smoothstep(.55,.20,px), big=ln(q/5.,px/5.,.95)*smoothstep(.40,.12,px/5.); c+=cy*thin*(.20+.16*lam)+mix(cy,wh,.4)*big*(.40+.25*lam);
          float shore=smoothstep(max(wx*2.2,.0016),0.,h); c+=mix(cy,wh,.55)*shore*.95;
          // towns: small warm lights on low, flat ground
          vec2 g=w.xz*44., id=floor(g), z=fract(g)-.5; float hh=h2(id+5.); vec2 of=vec2(h2(id+1.),h2(id+2.))-.5; float flat1=smoothstep(.80,.95,n.y), low=smoothstep(.11,.03,h); float dl=length(z-of*.5), lit=step(.70,hh)*flat1*low*(.65+.35*sin(t*(1.+hh*3.)+hh*60.)); c+=am*lit*(smoothstep(.16,.06,dl)*1.5+exp(-dl*dl*22.)*.45); }
        else { float wv=.5+.5*sin(w.x*38.+t*1.1+3.*sin(w.z*17.-t*.6)); c=vec3(.010,.050,.070)+cy*.045*wv; float px=max(wx/.0125,1e-4); c+=cy*ln(h/.0125,px,.5)*.20*smoothstep(-.10,0.,h)*smoothstep(.6,.2,px); vec2 g=abs(fract(w.xz*8.-.5)-.5)/8., gw=fwidth(w.xz); c+=cy*(smoothstep(gw.x*1.3,0.,g.x)+smoothstep(gw.y*1.3,0.,g.y))*.15; vec3 H=normalize(L+vec3(0.,sin(tilt),cos(tilt))); c+=wh*pow(max(H.y+.03*sin(w.x*60.+t*2.)*sin(w.z*52.-t*1.4),0.),40.)*.30; float sh=smoothstep(max(wx*2.,.0012),0.,-h); c+=wh*sh*.6; float s2=fract(-h*22.-t*.16); c+=cy*smoothstep(.12,0.,abs(s2-.5))*smoothstep(-.045,-.002,h)*.32; }
        c+=wh*smoothstep(fwidth(r)*2.6,0.,1.-r)*.75;
        // a survey line goes round, and rings leave the place you tap
        float an=fract((atan(w.z,w.x)-t*.32)/6.28318); c+=cy*(pow(1.-an,34.)*.11+exp(-an*r*170.)*.34)*smoothstep(.03,.12,r); if(tap>0.) c+=wh*exp(-pow((r-tap*.9)/.022,2.))*exp(-tap)*.8;
        vec2 hd=(gl_FragCoord.xy/res*2.-1.-hand)*vec2(1.36,1.25); float hl=length(hd); c+=cy*exp(-hl*hl*26.)*.16+wh*smoothstep(.010,.0,abs(hl-.115))*.22*(1.+held);
        A=.955; }
      else if(K<1.5){ float side=.35+.65*max(dot(normalize(v),normalize(vec3(-.7,0.,.6))),0.); float y=f.y, px=fwidth(y)/.0165; c=vec3(.008,.040,.060)+cy*.10*side*(1.-f.x); float q=y/.0165+.35*sin(f.w*5.)+.22*sin(f.w*13.+1.); c+=cy*ln(q,px,.6)*.42*side*(1.-.75*f.x)*smoothstep(.6,.2,px); c+=cy*(exp(-(1.-f.x)*3.2)*.42+smoothstep(.90,1.,f.x)*.55)*(.8+.2*sin(t*1.3+f.w*2.)); A=mix(.95,.80,f.x); }
      else if(K<2.5){ // the base is a ring of light on the ground, with slow waves that run out from it
        float u=f.x, wv=fract(t*.16), wv2=fract(t*.16+.5); float g=exp(-u*u*9.)*.42+exp(-u*26.)*.85; g+=(exp(-pow((u-wv)/.035,2.))*(1.-wv)+exp(-pow((u-wv2)/.035,2.))*(1.-wv2))*.20; g*=smoothstep(1.,.55,u); float run=pow(.5+.5*cos(f.w-t*.5),18.); c=mix(cy,wh,exp(-u*18.)*.7)*g*(.85+.5*run); A=min(1.,g)*.35; on=smoothstep(.25,.6,go); front=0.; }
      else if(K<3.5){ float ph=fract(t*.10+f.z*.31), e=1.-abs(f.y), td=f.x-ph*1.5+.2; float core=smoothstep(.25,.75,e); c=am*core*(.42+1.5*step(td,0.)*exp(td*8.))+vec3(1.,.9,.7)*core*exp(-pow(td/.018,2.))*1.6; A=max(c.r,c.g)*.55; on=smoothstep(.75,1.,go); front=0.; }
      else if(K<4.5){ float d=length(f.xy); if(f.w<0.){ float pu=.5+.5*sin(t*2.+f.z); float core=smoothstep(.20,.13,abs(f.x)+abs(f.y)); float ring=smoothstep(.05,.0,abs(d-.42-.28*fract(t*.4+f.z*.2)))*(1.-fract(t*.4+f.z*.2)); c=mix(am,wh,.55)*core*1.5+am*exp(-d*d*9.)*(.30+.14*pu)+am*ring*.6; } else c=mix(cy,am,step(.75,fract(f.z*.37)))*exp(-d*d*5.)*sin(f.w*3.1416)*.9; c*=smoothstep(1.,.7,d); A=max(c.r,c.b)*.4; on=smoothstep(.65,.95,go); front=0.; }
      else { c=mix(am,wh,.3)*.75*smoothstep(1.,.2,abs(f.x)); A=.5*smoothstep(1.,.2,abs(f.x)); on=smoothstep(.7,.95,go); front=0.; }
      c=c*on+wh*front*.9; c*=.955+.045*sin(gl_FragCoord.y*1.3+t*6.); o=vec4(max(c,0.),clamp(A*max(on,front),0.,1.)); }`;
    // over the painting: first its own dark body, then the light, then a soft glow
    const FC = `#version 300 es
    precision highp float; uniform sampler2D X; uniform vec2 res,foc,sc,base; uniform vec2 size; uniform float go,t; out vec4 o; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    void main(){ vec2 v=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res, q=(v-.5)*sc+foc, z=(q-base)/size; if(max(abs(z.x),abs(z.y))>1.) discard; vec2 u=vec2(z.x,-z.y)*.5+.5; vec2 e=smoothstep(vec2(1.),vec2(.86),abs(z)); float ed=e.x*e.y; vec4 c=texture(X,u); vec3 g=textureLod(X,u,3.2).rgb*.14+textureLod(X,u,4.6).rgb*.22+textureLod(X,u,6.).rgb*.42; float dark=textureLod(X,u,5.4).a*.35*(1.-c.a);
      vec3 k=c.rgb+g*(1.-.55*c.a); k+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.018*c.a; o=vec4(max(k,0.),max(c.a,dark))*ed; }`;
    let P = null, R = null, vao, X, xf, rb, bad = 0, btn = null, was = '';
    const prog = (vs, fs, names, loc) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); loc.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('land ' + gl.getProgramInfoLog(p)); const U = {}; names.forEach((n) => { U[n] = gl.getUniformLocation(p, n); }); return { p, U }; };
    const init = () => { P = prog(VX, FX, ['D', 't', 'yaw', 'tilt', 'go', 'tap', 'held', 'hand', 'res'], ['a', 'b', 'k']); R = prog(VS, FC, ['X', 'res', 'foc', 'sc', 'base', 'size', 'go', 't'], ['p']);
      vao = gl.createVertexArray(); const old = gl.getParameter(gl.ARRAY_BUFFER_BINDING); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); [[3, 0], [4, 3], [1, 7]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, at * 4); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, old);
      X = gl.createTexture(); xf = gl.createFramebuffer(); rb = gl.createRenderbuffer(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, X); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, xf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, X, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, TW, TH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindRenderbuffer(gl.RENDERBUFFER, null); };
    // the handle: an invisible button over the map. Sideways turns it, up and down tips it. On a phone, up and down still scrolls the page
    const hold = () => { const s = document.querySelector('#research .stick'); if (!s) return; btn = document.createElement('button'); btn.type = 'button'; btn.className = 'grab'; btn.setAttribute('aria-label', 'Turn the map. Drag it, or use the arrow keys'); s.append(btn); let id = null, x = 0, y = 0;
      const tip = (v) => Math.max(.22, Math.min(1.38, v)); M.turn = (dx, dy, r) => { M.yaw += dx / r; M.tilt = tip(M.tilt + dy / r * .8); M.idle = 0; S.dirty = true; };
      btn.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; x = e.clientX; y = e.clientY; M.grab = 1; M.vy = M.vt = 0; M.at = performance.now(); try { btn.setPointerCapture(id); } catch (_) { /* fine without */ } btn.classList.add('on'); });
      btn.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.pointerType === 'touch' ? 0 : e.clientY - y, r = M.r || 200, now = performance.now(), dt = Math.max(.008, (now - M.at) / 1000); x = e.clientX; y = e.clientY; M.at = now; M.turn(dx, dy, r); M.vy += (dx / r / dt - M.vy) * .4; });
      const end = (e) => { if (e.pointerId !== id) return; id = null; M.grab = 0; if (performance.now() - M.at > 90) M.vy = 0; M.vy = Math.max(-3, Math.min(3, M.vy)); btn.classList.remove('on'); }; btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end); btn.addEventListener('lostpointercapture', end); btn.addEventListener('dragstart', (e) => e.preventDefault());
      btn.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-.16, 0], ArrowRight: [.16, 0], ArrowUp: [0, -.14], ArrowDown: [0, .14] }[e.key]; if (!k) return; e.preventDefault(); M.turn(k[0], k[1], 1); }); };
    // where it floats: the empty wall on the right. On a phone there is no wall, so it stands under the world
    const spot = (sc, foc) => { const tall = S.W / S.H < .9, pa = S.PIC.geographer.a, r = tall ? sc[0] * .265 : Math.min(.128, sc[0] * .15, sc[1] * .215), x = tall ? foc[0] + sc[0] * .10 : foc[0] + sc[0] / 2 - r * 1.36 - sc[0] * .012, y = tall ? .685 : Math.min(.70, foc[1] + sc[1] * .5 - r * pa * 1.30 - sc[1] * (S.W <= 900 ? 62 : 12) / S.H); return { r, x, y, pa }; };
    M.spot = spot;
    return (d, go, sc, foc, dt, out) => { if (bad) return; if (!P) try { init(); } catch (e) { console.error('land', e); bad = 1; return; } if (!btn) hold();
      { const q = S.calm || M.grab || M.idle < 1.2 ? 0 : 1; M.sway += (q - M.sway) * (1 - Math.exp(-dt * (q ? .5 : 6))); } if (!S.calm && !M.grab) { M.idle += dt; M.yaw += M.vy * dt; M.vy *= Math.exp(-dt * 2.4); }
      const at = spot(sc, foc), px = S.par.x * .020, py = S.par.y * .020, bx = at.x + px, by = at.y + py + (S.calm ? 0 : .004 * Math.sin(F.t * .8)), size = [at.r * 1.36, at.r * 1.25 * at.pa], U = P.U, L = S.light, hx = ((L.x - .5) * sc[0] + foc[0] - bx) / size[0], hy = -((L.y - .5) * sc[1] + foc[1] - by) / size[1]; M.r = at.r / sc[0] * S.W;
      if (btn) { const w = 2.5 * at.r / sc[0] * S.W, e = 1.12 * Math.sin(M.tilt) / (1 - .18 * Math.cos(M.tilt)) + .13 * Math.cos(M.tilt), hh = 2 * Math.max(.7, e) * at.r * at.pa / sc[1] * S.H, st = `left:${((at.x - foc[0]) / sc[0] + .5) * S.W | 0}px;top:${((at.y - foc[1]) / sc[1] + .5) * S.H | 0}px;width:${w | 0}px;height:${hh | 0}px`; if (st !== was) { btn.style.cssText = was = st; } if (go > .5) btn.classList.add('ready'); }
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, d.t[3]); gl.bindFramebuffer(gl.FRAMEBUFFER, xf); gl.viewport(0, 0, TW, TH); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P.p); gl.uniform1i(U.D, 3); gl.uniform1f(U.t, S.calm ? 12 : F.t); gl.uniform1f(U.yaw, M.yaw + .15 * M.sway * Math.sin(F.t * .42)); gl.uniform1f(U.tilt, M.tilt); gl.uniform1f(U.go, go); gl.uniform1f(U.tap, S.calm ? 0 : F.tap); gl.uniform1f(U.held, M.grab); gl.uniform2f(U.hand, hx, hy); gl.uniform2f(U.res, TW, TH);
      gl.disable(gl.BLEND); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, solid, gl.UNSIGNED_INT, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, I.length - solid, gl.UNSIGNED_INT, solid * 4); gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, X); gl.generateMipmap(gl.TEXTURE_2D);
      const u = R.U; gl.bindFramebuffer(gl.FRAMEBUFFER, out); gl.viewport(0, 0, fw, fh); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(R.p); gl.uniform1i(u.X, 6); gl.uniform2f(u.res, fw, fh); gl.uniform2f(u.sc, ...sc); gl.uniform2f(u.foc, ...foc); gl.uniform2f(u.base, bx, by); gl.uniform2f(u.size, ...size); gl.uniform1f(u.t, S.calm ? 0 : F.t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); };
  })();
  // draws the changed picture. Gives back how far it has come, 0 = still the old painting
  F.draw = (n, dt) => { const d = DEF[n]; if (!d || !d.t) return 0; const go = S.hz; if (go <= .002) return 0; if (!S.calm) { F.t += dt * .75; if (F.tap) { F.tap += dt; F.spin += dt * 2.4 * Math.exp(-F.tap); if (F.tap > 3) F.tap = 0; } } target();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, fw, fh); gl.useProgram(d.prog); d.t.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); });
    const { sc, foc } = S.view(n), L = S.light, U = d.U, tall = S.W / S.H < .9, u = (k, ...x) => { if (U[k]) gl['uniform' + x.length + 'f'](U[k], ...x); }; u('res', fw, fh); u('sc', ...sc); u('foc', ...foc); u('par', S.par.x * d.par, S.par.y * d.par); u('lp', L.x, L.y); u('pq', (L.x - .5) * sc[0] + foc[0], (L.y - .5) * sc[1] + foc[1]); u('t', S.calm ? 12 : F.t); u('go', go); u('push', 0); u('tall', tall ? 1 : 0); u('tap', S.calm ? 0 : F.tap); u('spin', F.spin); if (U.land) { const m = F.map.spot(sc, foc); u('land', m.x, m.y); }
    if (U.cut) { const idle = S.calm || performance.now() - (S.moved || -1e9) > 3500, want = 1.06 - go * (idle ? .56 + (S.calm ? 0 : .10 * Math.sin(F.t * .32)) : 1.06 - ((L.x - .5) * sc[0] + foc[0])); d.cut = d.cut === undefined || S.calm ? want : d.cut + (want - d.cut) * (1 - Math.exp(-dt * 6)); u('cut', d.cut); }
    Object.entries(d.u).forEach(([k, x]) => { if (k === 'globe' && tall) x = [.235, .43, .150, x[3]]; u(k, ...x); }); gl.drawArrays(gl.TRIANGLES, 0, 3); if (d.holo) HOLO(d, go, sc, foc, S.calm ? 0 : dt, fb); if (d.land) LAND(d, go, sc, foc, S.calm ? 0 : dt, fb); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tx); return Math.min(1, go / .22); };
  addEventListener('click', (e) => { if (S.hz > .5 && !e.target.closest('a, button, input, .paper, footer')) F.tap = .001; });
  S.fuse = F;
})();
