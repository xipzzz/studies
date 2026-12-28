/* One canvas for the whole page. It draws one scene at a time, adds glow, and handles every change:
   a new chapter breaks into blocks and sharpens, a picked year arrives behind a wave. */
function createStage(T, renderer, K, makers) {
  const { clamp, mix, ss } = K, lite = K.lite;
  const self = {}, names = Object.keys(makers), made = {}, get = (n) => made[n] || (made[n] = Object.assign(makers[n](), { name: n }));
  const FT = T.HalfFloatType, target = (s = 0) => new T.WebGLRenderTarget(4, 4, { type: FT, samples: s, depthBuffer: s > 0 || s === -1 });
  let rt = target(lite ? 2 : 4), was = target(lite ? 2 : 4); rt.depthBuffer = was.depthBuffer = true;
  const LV = 6, bl = Array.from({ length: LV }, () => new T.WebGLRenderTarget(4, 4, { type: FT, depthBuffer: false }));
  const flat = new T.Scene(), eye = new T.Camera(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; flat.add(quad);
  const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', pass = (fs, un, bd) => new T.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, blending: bd || T.NoBlending, transparent: !!bd });
  const S = { t: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 }, k: { value: 1 } };
  const down = pass('uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 u; vec3 g(vec2 o){ vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.)); if(th>0.){ float m=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.55,th*1.6,m); } return c; } void main(){ gl_FragColor=vec4(g(vec2(0.))*.4+(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.15,1.); }', S);
  const up = pass('uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 u; void main(){ vec3 c=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854; c+=texture2D(t,u+vec2(cos(a),sin(a))*px*1.2).rgb; } gl_FragColor=vec4(c*.125*k,1.); }', S, T.AdditiveBlending);
  const U = { t: { value: null }, old: { value: null }, glow: { value: bl[0].texture }, bloom: { value: 1 }, ex: { value: 1 }, plain: { value: 0 }, res: { value: new T.Vector2(1, 1) }, cell: { value: 1 }, gone: { value: 0 }, seed: { value: 0 }, dot: { value: 5 }, lens: { value: new T.Vector4() }, line: { value: 1 }, wave: { value: new T.Vector4() }, band: { value: 60 }, sweep: { value: 0 }, time: { value: 0 }, vig: { value: 1 }, scan: { value: new T.Vector3() }, dim: { value: new T.Vector3(0, 0, 0) } };
  const final = pass(`
    uniform sampler2D t,old,glow; uniform vec2 res; uniform vec4 lens,wave; uniform vec3 dim,scan; uniform float bloom,ex,plain,cell,gone,seed,dot0,line,band,sweep,time,vig; varying vec2 u;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    vec3 aces(vec3 v){ v*=.6; vec3 a=v*(2.51*v+.03), b=v*(2.43*v+.59)+.14; return clamp(a/b,0.,1.); }
    float cut(vec2 p){ return scan.x+(p.y-res.y*.5)*scan.z; }
    vec3 see(vec2 p){ return scan.y>.5&&p.x>cut(p)?texture2D(old,p/res).rgb:texture2D(t,p/res).rgb; }
    void main(){
      vec2 at=u*res, px=at, from=at-wave.xy; float far=length(from), ring=(far-wave.z)/band, crest=wave.w>0.?exp(-ring*ring):0.;
      px-=from/max(far,1.)*crest*wave.w; vec2 id=floor(px/cell); vec3 c;
      if(cell>1.5){ vec2 o=id*cell; c=.25*(see(o+cell*vec2(.3,.3))+see(o+cell*vec2(.7,.3))+see(o+cell*vec2(.3,.7))+see(o+cell*vec2(.7,.7))); }
      else if(sweep>.5&&far>wave.z) c=texture2D(old,px/res).rgb; else c=see(px);
      c+=texture2D(glow,px/res).rgb*bloom*(sweep>.5&&far>wave.z?.4:1.)*(scan.y>.5&&px.x>cut(px)?0.:1.);
      vec3 m=pow(aces(c*ex),vec3(1./2.2)); m=mix(m,clamp(c,0.,1.),plain);
      vec2 q=u-.5; float v=1.-vig*smoothstep(.25,1.05,length(q*vec2(1.05,1.15))); m*=v;
      // quiet areas behind the words
      m*=1.-dim.x*(1.-smoothstep(.0,.42,u.x)); m*=1.-dim.y*smoothstep(.62,1.,u.x); m*=1.-dim.z*(1.-smoothstep(.0,.55,u.y));
      // the frame shows the picture as red print
      float lum=dot(m,vec3(.2126,.7152,.0722)); vec2 g=mat2(.7071,-.7071,.7071,.7071)*px/dot0; float r=length(fract(g)-.5), w=1.2/dot0;
      float rad=sqrt(clamp(lum*1.5+.015,0.,1.))*.72; vec3 ink=mix(vec3(.89,.085,.2),vec3(.98,.95,.93),smoothstep(.3,.82,lum)); vec3 pr=mix(vec3(.075,.01,.018),ink,1.-smoothstep(rad-w,rad+w,r));
      vec2 e=abs(at-lens.xy)-lens.zw; float bx=max(e.x,e.y), on=step(1.,lens.z); m=mix(m,pr,(1.-step(0.,bx))*on);
      float keep=step(gone,h(id+seed)); m=mix(vec3(.031,.031,.035),m,keep);
      float edge=(1.-smoothstep(line-.5,line+.5,abs(bx)))*on; vec2 cn=abs(abs(at-lens.xy)-lens.zw); float kn=(1.-step(line*3.,max(cn.x,cn.y)))*on;
      m=mix(m,vec3(.93,.36,.46),edge*.75); m=mix(m,vec3(.95,.2,.33),kn);
      if(scan.y>.5){ float s=at.x-cut(at), k=line*1.6; m+=vec3(1.,.12,.24)*(exp(-abs(s)/(k*(s>0.?26.:9.)))*.34); m=mix(m,vec3(1.,.36,.46),1.-smoothstep(k-.6,k+.6,abs(s))); }
      m+=crest*.05*vec3(1.,.25,.35); m+=(h(at+fract(time)*91.)-.5)*.022;
      gl_FragColor=vec4(max(m,vec3(.026,.026,.029)),1.); }`, U); U.dot0 = U.dot;

  // print: the object alone, as ink dots on coloured paper
  const N = { t: { value: null }, res: U.res, paper: { value: new T.Color() }, hi: { value: new T.Color() }, lo: { value: new T.Color() }, red: { value: new T.Color() }, k: { value: new T.Vector3(0, 1, 1) }, cell: { value: 8 }, ex: { value: 1 }, loupe: { value: new T.Vector4(0, 0, 0, 2.4) }, time: U.time };
  const print = pass(`
    uniform sampler2D t; uniform vec2 res; uniform vec3 paper,hi,lo,red,k; uniform float cell,ex; uniform vec4 loupe; varying vec2 u;
    vec3 aces(vec3 v){ v*=.6; vec3 a=v*(2.51*v+.03), b=v*(2.43*v+.59)+.14; return clamp(a/b,0.,1.); }
    vec4 get(vec2 p){ vec2 q=p/res; vec2 e=.24*cell/res; vec4 c=texture2D(t,q)*.4+(texture2D(t,q+e*vec2(1.,1.))+texture2D(t,q+e*vec2(-1.,1.))+texture2D(t,q+e*vec2(1.,-1.))+texture2D(t,q-e))*.15; vec2 s=step(vec2(0.),q)*step(q,vec2(1.)); c*=s.x*s.y; float a=clamp(c.a,0.,1.); return vec4(pow(aces(c.rgb/max(a,.02)*ex),vec3(1./2.2)),a); }
    // one ink: a turned grid of dots, each as big as the picture is dark there
    float ink(vec2 p,float ang,float ph,int mode,float z){ mat2 m=mat2(cos(ang),-sin(ang),sin(ang),cos(ang)); vec2 g=m*p/cell+ph, id=floor(g)+.5; float best=0.; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 c=id+vec2(float(i),float(j)); vec4 s=get((c-ph)*cell*m); float l=dot(s.rgb,vec3(.2126,.7152,.0722)), v; if(mode==0) v=l*l*1.1; else if(mode==1) v=pow(1.-l,1.35)*1.05; else v=smoothstep(.04,.5,s.r-max(s.g,s.b)); float r=sqrt(clamp(v*s.a,0.,1.)*.5)*1.0; best=max(best,1.-smoothstep(r-z,r+z,length(g-c))-step(r,.05)); } return clamp(best,0.,1.); }
    void main(){ vec2 at=u*res, p=at; vec2 d=at-loupe.xy; float r=length(d), in1=loupe.z>1.?step(r,loupe.z):0.; if(in1>.5) p=loupe.xy+d/loupe.w; float z=.7/cell/(in1>.5?loupe.w:1.)+.02;
      vec3 c=paper; if(k.x>0.) c=mix(c,hi,ink(p,.2618,.0,0,z)*k.x); if(k.y>0.) c=mix(c,lo,ink(p,.7854,.33,1,z)*k.y); if(k.z>0.) c=mix(c,c*red,ink(p,1.309,.66,2,z)*k.z*(1.-step(.5,k.x)*step(.9,k.x)*0.));
      if(loupe.z>1.){ float e=1.-smoothstep(1.,2.6,abs(r-loupe.z)); c=mix(c,lo,e); } gl_FragColor=vec4(c,1.); }`, N);
  // cutout: the object alone in full colour, see-through around it, with a soft shadow below
  const Q = { t: { value: null }, res: U.res, ex: { value: 1 }, sh: { value: new T.Vector4(0, -0.06, 0.05, 0.3) } };
  const cutout = pass(`
    uniform sampler2D t; uniform vec2 res; uniform float ex; uniform vec4 sh; varying vec2 u;
    vec3 aces(vec3 v){ v*=.6; vec3 a=v*(2.51*v+.03), b=v*(2.43*v+.59)+.14; return clamp(a/b,0.,1.); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54); }
    void main(){ vec4 c=texture2D(t,u); float a=clamp(c.a,0.,1.); vec3 m=pow(aces(c.rgb/max(a,.01)*ex),vec3(1./2.2)); float r=res.x/res.y, s=0., j=h(gl_FragCoord.xy)*6.283; for(int i=0;i<20;i++){ float k=(float(i)+.5)/20., g=float(i)*2.39996+j; vec2 o=vec2(cos(g)/r,sin(g))*sqrt(k)*sh.z; vec2 q=u-sh.xy+o; s+=clamp(texture2D(t,q).a,0.,1.)*step(0.,q.y)*step(q.y,1.); } s=s/20.*sh.w*(1.-a); gl_FragColor=vec4(m*a+vec3(.08,.02,.03)*s,a+s); }`, Q);
  const isolate = (s) => { if (!s.top) { s.top = s.scene.children.filter((o) => !o.isLight && !s.keep.includes(o)); s.inner = [...(s.drop || [])]; s.keep.forEach((k) => k.traverse((o) => { if (self.cutout && o.isMesh && o.material.isMeshBasicMaterial && o.material.color.r > 1) o.material.color.setRGB(0.78, 0.012, 0.035); if (o.isPoints || (self.cutout && o.isSprite) || (o.isMesh && (o.material.blending === T.AdditiveBlending || o.material.isShaderMaterial))) s.inner.push(o); })); } s.top.forEach((o) => { o.visible = false; }); s.inner.forEach((o) => { o.visible = false; }); };

  // drawing: the same object as a line drawing you can see through
  const D = { pen: { value: new T.Color(1, 0.16, 0.27) }, lines: { value: 1 }, ribs: { value: 0 }, fill: { value: 1 } };
  const draft = new T.ShaderMaterial({ extensions: { derivatives: true }, uniforms: D, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: `
    varying vec3 n,e,o; varying vec2 v; void main(){ v=uv; o=position; vec4 q=vec4(position,1.); vec3 m=normal;
    #ifdef USE_INSTANCING
      q=instanceMatrix*q; m=mat3(instanceMatrix)*m;
    #endif
      q=modelViewMatrix*q; n=normalMatrix*m; e=-q.xyz; gl_Position=projectionMatrix*q; }`, fragmentShader: `
    uniform vec3 pen; uniform float lines,ribs,fill; varying vec3 n,e,o; varying vec2 v;
    float grid(float a,float c){ float f=a*c, w=fwidth(f); return w>.35||w<1e-6?0.:1.-smoothstep(w*.5,w*1.5,abs(fract(f+.5)-.5)); }
    void main(){ vec3 m=normalize(n); float r=1.-abs(dot(m,normalize(e))); float rim=pow(r,2.6), crease=smoothstep(.12,.7,length(fwidth(m)));
      float g=max(grid(v.x,12.),grid(v.y,8.))*lines; if(ribs>0.) g=max(g,max(grid(o.x,ribs),max(grid(o.y,ribs),grid(o.z,ribs)*.6))); gl_FragColor=fill*vec4(pen*(rim*.5+g*.13+crease*.3+.012)+vec3(1.,.86,.84)*(rim*rim*.42+crease*.12),1.); }` });
  const sketch = (s) => { if (!s.plain) { s.plain = s.scene.children.filter((o) => !o.isLight && !s.keep.includes(o)); s.inner2 = [...(s.drop || [])]; s.keep.forEach((k) => k.traverse((o) => { if (o.isPoints || o.isSprite || o.isLine || (o.isMesh && (o.material.blending === T.AdditiveBlending || o.material.isShaderMaterial))) s.inner2.push(o); })); }
    const off = [...s.plain, ...s.inner2], had = off.map((o) => o.visible), bg = s.scene.background, sh = renderer.shadowMap.autoUpdate; off.forEach((o) => { o.visible = false; }); s.scene.background = null; s.scene.overrideMaterial = draft; D.ribs.value = (self.scan.ribs || {})[s.name] || 0; D.fill.value = (self.scan.fill || {})[s.name] || 1; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(was); renderer.setClearColor(0x050304, 1); renderer.clear(); renderer.render(s.scene, s.cam); renderer.shadowMap.autoUpdate = sh; s.scene.overrideMaterial = null; s.scene.background = bg; off.forEach((o, i) => { o.visible = had[i]; }); };

  let W = 1, H = 1, R = 1, A = 1, tall = false;
  const size = (w, h, d) => { W = w; H = h; R = d; A = w / h; tall = A < 0.82; renderer.setPixelRatio(d); renderer.setSize(w, h, false); const x = Math.round(w * d), y = Math.round(h * d); rt.setSize(x, y); was.setSize(x, y); bl.forEach((b, i) => b.setSize(Math.max(2, x >> (i + 1)), Math.max(2, y >> (i + 1)))); U.res.value.set(x, y); U.dot.value = Math.max(4, 5 * d); U.line.value = Math.max(0.8, 0.7 * d); U.band.value = Math.max(34, Math.min(w, h) * 0.08) * d; wave.p = 1; };
  const wave = { p: 1, x: 0.5, y: 0.5, far: 1, sweep: false };

  let now = names[0], want = now, d = 1, hold = true, onSwap = null, press = null, fly = { x: 0.5, y: 0.5, k: 0 }, ptr = null, shift = { x: 0, y: 0 }, view = { x: 0, y: 0 };
  const eyeTo = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
  const ripple = (x, y, sweep) => { Object.assign(wave, { p: 0, x, y, sweep, far: Math.hypot(Math.max(x, 1 - x) * W, Math.max(y, 1 - y) * H) * R }); if (sweep) [rt, was] = [was, rt]; };
  const swap = () => { const from = now; now = want; const s = get(now); if (s.enter) s.enter(from); view = null; U.seed.value = (U.seed.value + 7.3) % 91; press = null; if (onSwap) onSwap(now, from); };
  const STEPS = [1, 3, 6, 10, 18, 30, 46];

  function draw(s, h, t, dt, still) {
    const cam = s.cam, fm = self.film; cam.aspect = A; s.update(h, t, dt, { still, lean, tall: fm ? !!fm.tall : tall, A, W, H, R });
    const f0 = cam.fov; if (fm) { cam.fov *= fm.zoom; cam.rotation.z += fm.roll || 0; } const v = fm || (tall ? s.tall || { x: 0, y: 0.3 } : (self.shift && self.shift[s.name]) || s.wide || { x: 0, y: 0.02 }); if (!view) view = { x: v.x, y: v.y };
    cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = -v.x; cam.projectionMatrix.elements[9] = -v.y; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.fov = fm ? f0 : cam.fov; if (self.paper || self.cutout) { isolate(s); s.scene.fog = null; } renderer.setRenderTarget(rt); renderer.setClearColor(s.bg === undefined ? 0x040405 : s.bg, self.paper || self.cutout ? 0 : 1); renderer.clear(); renderer.render(s.scene, cam);
  }
  const blit = (m, to, src, th = 0, k = 1) => { quad.material = m; S.t.value = src.texture; S.px.value.set(1 / src.width, 1 / src.height); S.th.value = th; S.k.value = k; renderer.setRenderTarget(to); renderer.render(flat, eye); };

  function update(head, t, dt, still) {
    if (hold && !still) d = 1;
    else if (still) { if (want !== now) swap(); d = 0; wave.p = 1; }
    else if (want !== now && press && d < 0.05) { d = 0; ripple(press.x, press.y, true); swap(); }
    else if (want !== now && d < 1) d = Math.min(1, d + dt / 0.36);
    else if (want !== now) swap();
    else if (d > 0) d = Math.max(0, d - dt / 0.85);
    if (wave.p < 1) wave.p = Math.min(1, wave.p + dt / 1.25);
    const wp = 1 - Math.pow(1 - wave.p, 1.7); U.sweep.value = wave.p < 1 && wave.sweep ? 1 : 0;
    U.wave.value.set(wave.x * W * R, (1 - wave.y) * H * R, wp * (wave.far + U.band.value * 2), wave.p < 1 ? U.band.value * 0.6 * (1 - wave.p * 0.6) : 0);
    const e0 = still ? 1 : 1 - Math.exp(-dt * 3.2); for (const n of ['x', 'y']) lean[n] = mix(lean[n], still ? 0 : eyeTo[n], e0);

    const s = get(now); renderer.toneMapping = T.NoToneMapping; draw(s, head, t, dt, still);
    if (self.scan) { U.scan.value.set(self.scan.x * W * R, 1, self.scan.tilt || 0); if (self.scan.x < 1.2) sketch(s); wave.p = 1; }
    if (self.cutout) { const C = self.cutout; Q.t.value = rt.texture; Q.ex.value = (s.exposure || 1) * (C.ex || 1.3); Q.sh.value.set(...(C.shadow || [0, -0.05, 0.06, 0.32])); const ac = renderer.autoClear; renderer.autoClear = false; quad.material = cutout; renderer.setRenderTarget(null); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(flat, eye); renderer.autoClear = ac; return; }
    if (self.paper) { const P = self.paper; N.t.value = rt.texture; for (const n of ['paper', 'hi', 'lo', 'red']) if (P[n].isColor) N[n].value.copy(P[n]); else N[n].value.set(P[n]).convertLinearToSRGB(); N.k.value.set(...P.k); N.cell.value = P.cell * R; N.ex.value = (s.exposure || 1) * (P.ex || 1.25); const l = P.loupe; N.loupe.value.set(l ? l.x * W * R : 0, l ? (1 - l.y) * H * R : 0, l ? l.r * R : 0, 2.6); const ac = renderer.autoClear; renderer.autoClear = false; quad.material = print; renderer.setRenderTarget(null); renderer.render(flat, eye); renderer.autoClear = ac; return; }
    // glow
    const ac = renderer.autoClear; renderer.autoClear = false; let src = rt; const th = s.threshold === undefined ? 1.15 : s.threshold;
    for (let i = 0; i < LV; i++) { blit(down, bl[i], src, i ? 0 : th); src = bl[i]; }
    for (let i = LV - 1; i > 0; i--) blit(up, bl[i - 1], bl[i], 0, 0.9);
    const e = d * d * (3 - 2 * d), k = STEPS[Math.min(6, Math.ceil(e * 6))];
    U.t.value = rt.texture; U.old.value = was.texture; U.cell.value = k > 1 ? Math.round(k * R) : 1; U.gone.value = clamp((e - 0.55) / 0.43, 0, 1.01);
    U.bloom.value = (s.bloom === undefined ? 0.16 : s.bloom); U.ex.value = s.exposure || 1; U.plain.value = s.flat ? 1 : 0; U.time.value = still ? 0 : t; U.vig.value = s.vig === undefined ? 0.75 : s.vig;
    const dm = self.film ? self.film.dim || [0, 0, 0.5] : tall ? s.dimTall || [0, 0, 0.78] : s.dim || [0.55, 0.5, 0.45]; U.dim.value.set(...dm);
    // the frame follows the pointer, or drifts by itself
    const L = self.film ? { x: 0.5, y: 0.5, w: 0, h: 0 } : s.lens || { x: 0.5, y: 0.45, w: 0.3, h: 0.3 }, ly = tall ? L.y * 0.62 : L.y;
    const g = ptr || (still ? { x: L.x - L.w * 0.3, y: ly } : { x: L.x + L.w * 0.5 * Math.sin(t * 0.33 + 1), y: ly + L.h * 0.5 * Math.sin(t * 0.47 + 2) });
    if (still || !fly.k) { fly.x = g.x; fly.y = g.y; } else { const m = 1 - Math.exp(-dt * (ptr ? 9 : 2.2)); fly.x = mix(fly.x, g.x, m); fly.y = mix(fly.y, g.y, m); }
    fly.k = s.lens === null || self.film || self.clean ? 0 : still ? 1 : d > 0.02 ? 0 : mix(fly.k, 1, 1 - Math.exp(-dt * 4)); if (!still && !self.film && !self.clean && d <= 0.02 && s.lens !== null && fly.k < 0.004) fly.k = 0.004;
    const z = Math.min(W * (tall ? 0.24 : 0.112), H * 0.2) * R / 2 * fly.k; U.lens.value.set(Math.round(fly.x * W * R), Math.round(Math.min((1 - fly.y) * H * R, H * R - z - 70 * R)), Math.round(z), Math.round(z));
    quad.material = final; renderer.setRenderTarget(null); renderer.render(flat, eye); renderer.autoClear = ac;
  }
  Object.assign(self, {
    size, update, names, get, lean, fly,
    begin(f) { onSwap = f; hold = false; }, go(n, p) { if (n === want) return; want = n; press = p || null; get(n); }, 
    point(p) { ptr = p; }, look(x, y) { eyeTo.x = x; eyeTo.y = y; }, ripple(x, y) { if (d < 0.05 && wave.p >= 1) ripple(x, y, false); },
    // builds and compiles one more scene each call, so nothing stalls later
    warm() { const n = names.find((q) => !made[q]); if (!n) return 0; const s = get(n); s.cam.aspect = A; s.cam.updateProjectionMatrix(); renderer.compile(s.scene, s.cam); return names.filter((q) => !made[q]).length + 1; },
    // straight cut, for walls of screens
    cut(n) { now = want = n; d = 0; hold = false; wave.p = 1; wave.sweep = false; view = null; },
    // builds one scene, compiles it and draws it once, so its first real frame is smooth
    prime(n) { const s = get(n); draw(s, 0.5, 1, 0.016, true); view = null; renderer.setRenderTarget(null); }, isMade: (n) => !!made[n],
    busy: () => want !== now || d > 0 || wave.p < 1,
  }); Object.defineProperties(self, { now: { get: () => now }, want: { get: () => want } }); return self;
}
if (typeof module !== 'undefined') module.exports = createStage;
