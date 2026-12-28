/* One stage, seen through one print-like finish. The page says which scene to show;
   the stage breaks the old one into blocks, swaps it, and resolves the next one.
   Scenes: 0 opening still life, 1 to 6 the companies, 7 the backdrop behind the timeline. */
function createStage(T, renderer, lib) {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const FOV = 26, DIST = 15, VH = 2 * DIST * Math.tan((FOV * PI) / 360), LAST = 7;
  const scene = new T.Scene(); scene.environment = lib.studio(renderer);
  const cam = new T.PerspectiveCamera(FOV, 1, 1, 80); cam.position.set(0, 3.1, DIST); cam.lookAt(0, 1.1, 0); cam.updateMatrixWorld();

  const key = new T.DirectionalLight(0xffffff, 1.7); key.position.set(4.5, 11, 7); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 28 });
  key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  const rim = new T.DirectionalLight(0xff5a66, 1.1); rim.position.set(-6, 5, -8);
  scene.add(key, key.target, rim);
  const ground = new T.Mesh(new T.PlaneGeometry(90, 50), new T.ShadowMaterial({ opacity: 0.4 })); ground.rotation.x = -PI / 2; ground.receiveShadow = true; scene.add(ground);

  const kinds = [
    { v: { sport: () => lib.car('sport'), liftback: () => lib.car('liftback'), sedan: () => lib.car('sedan'), pickup: () => lib.car('pickup'), hand: lib.hand }, first: 'sport', yaw: PI + 0.62, move: 'drive' },
    { v: { launcher: lib.launcher, booster: lib.booster, satellite: lib.satellite, capsule: lib.capsule }, first: 'launcher', yaw: 0.5, move: 'fly' },
    { v: { globe: lib.globe }, first: 'globe', yaw: 0.35 },
    { v: { implant: lib.implant }, first: 'implant', yaw: 0.2, pitch: 0.22 },
    { v: { borer: lib.borer }, first: 'borer', yaw: 0.62 },
    { v: { lattice: lib.lattice }, first: 'lattice', yaw: 0.5 },
  ];
  // opening still life: x, y, z, scale, yaw for wide and tall screens
  const HERO = {
    wide: [[2.35, 0, 2.7, 1.0, PI + 0.5], [0, 0, -0.9, 1.02, 0.5], [5.15, 0, 0.2, 0.62, 0.3], [-5.1, 0.1, 0.6, 0.7, 0.2], [-2.75, 0, -1.4, 0.95, 0.5], [3.1, 0, -3.0, 0.86, 0.5]],
    tall: [[0.05, 0, 2.6, 0.74, PI + 0.5], [1.2, 0, -0.6, 0.9, 0.5], [1.75, 0, 1.0, 0.36, 0.3], [-1.5, 0.1, 0.4, 0.42, 0.2], [-0.75, 0, -1.9, 0.62, 0.5], [2.1, 0, -2.6, 0.42, 0.5]],
  };
  const slots = kinds.map((k) => { const g = new T.Group(), inner = new T.Group(); g.add(inner); scene.add(g); return { ...k, g, inner, made: {}, cur: null, want: k.first, turn: 0, turnTo: 0 }; });
  const get = (s, name) => { if (!s.made[name]) { const o = s.v[name](); s.made[name] = o; o.visible = false; s.inner.add(o); } return s.made[name]; };
  slots.forEach((s) => { s.cur = s.first; get(s, s.first).visible = true; });

  /* ---------- the finish: blocks, dots and the clear frame ---------- */
  const target = () => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
  let rt = target(), was = target(); // the live picture, and the one a wave sweeps away
  const U = { t: { value: rt.texture }, old: { value: was.texture }, wave: { value: new T.Vector4(0, 0, 0, 0) }, sweep: { value: 0 }, band: { value: 60 }, res: { value: new T.Vector2(1, 1) }, cell: { value: 1 }, gone: { value: 0 }, dot: { value: 4 }, dark: { value: new T.Color(0x120e10) }, lens: { value: new T.Vector4(0, 0, 0, 0) }, line: { value: 1.5 }, back: { value: 0 }, seed: { value: 0 } };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, blending: T.NoBlending, transparent: true,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      uniform sampler2D t,old; uniform vec2 res; uniform vec3 dark; uniform vec4 lens,wave; uniform float sweep,band,cell,gone,dot,line,back,seed; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot2(p))*43758.5453); }
      void main(){
        vec2 at=vUv*res, px=at, from=at-wave.xy; float far=length(from), ring=(far-wave.z)/band, crest=wave.w>0.?exp(-ring*ring):0.;
        px-=from/max(far,1.)*crest*wave.w;
        vec2 id=floor(px/cell); vec4 c;
        if(cell>1.5){ vec2 o=id*cell; c=.25*(texture2D(t,(o+cell*vec2(.3,.3))/res)+texture2D(t,(o+cell*vec2(.7,.3))/res)+texture2D(t,(o+cell*vec2(.3,.7))/res)+texture2D(t,(o+cell*vec2(.7,.7))/res)); }
        else if(sweep>.5&&far>wave.z) c=texture2D(old,px/res);
        else c=texture2D(t,px/res);
        float a=clamp(c.a,0.,1.);
        gl_FragColor=vec4(a>.001?c.rgb/a:vec3(0.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 full=gl_FragColor.rgb;
        // print finish: bone paper, dark dots that grow with shade, on a turned grid
        float lum=dot3(full);
        vec2 r=mat2(.7071,-.7071,.7071,.7071)*px/dot; vec2 q=fract(r)-.5;
        float shade=clamp((.86-lum)*1.22,0.,1.), rad=sqrt(shade)*.74*(1.-.45*crest), d=length(q), w=1.1/dot;
        float ink=1.-smoothstep(rad-w,rad+w,d); ink=mix(ink,1.,smoothstep(.8,.97,shade)); ink*=smoothstep(.03,.1,shade);
        vec3 print=mix(vec3(.957,.945,.925),dark,ink);
        // clear frame
        vec2 e=abs(at-lens.xy)-lens.zw; float box=max(e.x,e.y), on=step(1.,lens.z);
        float inside=(1.-step(0.,box))*on;
        vec3 col=mix(print,full,inside);
        // shadows on the floor stay plain
        float solid=smoothstep(.55,.9,a); col=mix(full,col,solid);
        float keep=step(gone,hash(id+seed)); a*=keep;
        // timeline backdrop: one pale ink, no paper
        if(back>0.){ col=dark; a=ink*back*solid*keep; }
        float edge=(1.-smoothstep(line-.5,line+.5,abs(box)))*on;
        vec2 cn=abs(abs(at-lens.xy)-lens.zw); float knob=(1.-step(line*3.2,max(cn.x,cn.y)))*on;
        float f=max(edge,knob)*(1.-step(.01,back));
        gl_FragColor=vec4(mix(col*a,vec3(1.),f),max(a,f));
      }`.replace('void main(){', 'float dot3(vec3 c){ return c.r*.2126+c.g*.7152+c.b*.0722; }\n      void main(){').replace('float hash', 'float dot2(vec2 p){ return p.x*127.1+p.y*311.7; }\n      float hash'),
  }));
  quad.frustumCulled = false; const flat = new T.Scene(), eye = new T.Camera(); flat.add(quad);

  /* ---------- framing ---------- */
  const wave = { p: 1, x: 0.5, y: 0.5, far: 1, sweep: false }; // p runs 0 to 1
  let W = 1, H = 1, R = 1, tall = false, gap = 0.5, boxes = [];
  const size = (w, h, dpr) => { W = w; H = h; R = dpr; tall = w / h < 0.82; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); [rt, was].forEach((x) => x.setSize(Math.round(w * dpr), Math.round(h * dpr))); wave.p = 1; U.band.value = Math.max(34, Math.min(w, h) * 0.075) * dpr; U.res.value.set(rt.width, rt.height); U.dot.value = Math.max(3, 3.6 * dpr); U.line.value = Math.max(1, 0.8 * dpr); };
  const frame = (i) => {
    const Vw = (VH * W) / H, b = boxes[i] || { x: 0, y: 0, w: 1, h: 1 };
    if (i === 0) { // opening: the still life sits between the bar and the introduction
      const y = tall ? b.y + b.h - 0.15 : b.y + b.h - 0.155, fit = ((y - b.y) * VH) / 5.72;
      return tall ? { z: Math.min(fit / 0.9, Vw / 4.35), x: 0, y } : { z: Math.min(fit / 1.02, Vw / 13.2), x: 0, y };
    }
    if (i === LAST) return { z: tall ? 0.95 : 1.55, x: tall ? 0.12 : -0.235, y: tall ? 0.95 : 1.12 };
    const s = slots[i - 1], d = s.made[s.cur].userData, z = Math.min((b.w * Vw * 0.95) / d.w, (b.h * VH * 0.9) / d.h, tall ? 9 : 0.78 * VH / d.h);
    return { z, x: b.x + b.w / 2 - 0.5, y: b.y + b.h / 2 + (d.h * z) / VH / 2 };
  };
  cam.updateProjectionMatrix(); const base = new T.Vector3(0, 0, 0).project(cam).y;

  /* ---------- changing scenes ---------- */
  let now = 0, want = 0, d = 1, dir = -1, hold = true, spin = 1, onSwap = null, view = null, fly = { x: 0, y: 0, k: 0 }, ptr = null, eyeTo = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  const dirty = () => want !== now || slots.some((s, i) => s.want !== s.cur && i === now - 1);
  const swap = () => {
    const moved = want !== now; now = want;
    const s = slots[now - 1]; if (s && s.want !== s.cur) { s.made[s.cur].visible = false; s.cur = s.want; get(s, s.cur).visible = true; }
    view = null; spin = moved ? 1 : 0.55; U.seed.value = (U.seed.value + 7.3) % 91; if (onSwap) onSwap(now, moved);
  };
  const ripple = (x, y, sweep) => {
    Object.assign(wave, { p: 0, x, y, sweep, far: Math.hypot(Math.max(x, 1 - x) * W, Math.max(y, 1 - y) * H) * R });
    if (sweep) { [rt, was] = [was, rt]; U.t.value = rt.texture; U.old.value = was.texture; }
  };
  let press = { x: 0.3, y: 0.5 };
  const STEPS = [1, 3, 6, 10, 18, 30, 46];

  function update(t, dt, still) {
    if (hold && !still) d = 1;
    else if (still) { if (dirty()) swap(); d = 0; spin = 0; }
    else if (want === now && dirty() && d < 0.05) { d = 0; ripple(press.x, press.y, true); swap(); } // same company: a wave from the pressed button
    else if (dirty() && d < 1) { d = Math.min(1, d + dt / 0.36); }
    else if (dirty()) { swap(); }
    else if (d > 0) d = Math.max(0, d - dt / 0.85);
    if (still) wave.p = 1; else if (wave.p < 1) wave.p = Math.min(1, wave.p + dt / 1.15);
    const wp = 1 - Math.pow(1 - wave.p, 1.7); U.sweep.value = wave.p < 1 && wave.sweep ? 1 : 0;
    U.wave.value.set(wave.x * W * R, (1 - wave.y) * H * R, wp * (wave.far + U.band.value * 2), wave.p < 1 ? U.band.value * 0.55 * (1 - wave.p * 0.6) : 0);
    const ease = still ? 1 : 1 - Math.exp(-dt * 3.2); for (const n of ['x', 'y']) lean[n] = mix(lean[n], still ? 0 : eyeTo[n], ease);
    spin *= Math.exp(-dt * 2.6); if (spin < 0.001) spin = 0;

    const F = frame(now); if (!view) view = { ...F }; else for (const n of ['z', 'x', 'y']) view[n] = still ? F[n] : mix(view[n], F[n], 1 - Math.exp(-dt * 6));
    cam.aspect = W / H; cam.zoom = view.z * (1 + spin * 0.07); cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -2 * view.x; cam.projectionMatrix.elements[9] = -(1 - 2 * view.y - base * cam.zoom);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

    const hero = HERO[tall ? 'tall' : 'wide'];
    slots.forEach((s, i) => {
      const u = s.made[s.cur].userData; s.g.visible = now === 0 || now === i + 1 || (now === LAST && i === 1); if (!s.g.visible) return;
      s.turn = still ? s.turnTo : mix(s.turn, s.turnTo, 1 - Math.exp(-dt * 9));
      const lift = u.float && !still ? Math.sin(t * 0.7) * 0.04 : 0, sway = still ? 0 : Math.sin(t * 0.32 + i);
      if (now === 0) {
        const h = i === 1 ? [((2 * gap - 1 - 2 * F.x) * VH * W) / H / 2 / F.z * (DIST + 0.9) / DIST, ...hero[1].slice(1)] : hero[i];
        s.inner.rotation.set(0, h[4] + sway * 0.05 - spin * 0.35 + lean.x * 0.12, 0); s.g.scale.setScalar(h[3]); s.g.position.set(h[0] - lean.x * (0.1 + (h[2] + 3) * 0.055), h[1] + lift, h[2]); s.g.rotation.z = 0;
      } else if (now === LAST) { s.inner.rotation.set(0, t * 0.12, 0); s.g.rotation.z = -0.42; s.g.scale.setScalar(1); s.g.position.set(0, 0, 0); }
      else { s.inner.rotation.set((s.pitch || 0) + lean.y * 0.07, (u.yaw || s.yaw) + sway * 0.14 + s.turn - spin * 1.15 + lean.x * 0.24, 0); s.g.rotation.z = 0; s.g.scale.setScalar(1); s.g.position.set(0, lift, 0); if (u.roll && spin) u.roll(spin * dt * 5); }
      if (u.tick && !still) u.tick(t);
    });
    ground.visible = now !== LAST;

    // blocks: coarse while the scene is broken up, then finer and finer
    const e = d * d * (3 - 2 * d), k = STEPS[Math.min(STEPS.length - 1, Math.ceil(e * (STEPS.length - 1)))];
    U.cell.value = k > 1 ? Math.round(k * R) : 1; U.gone.value = clamp((e - 0.55) / 0.43, 0, 1.01); U.back.value = now === LAST ? (tall ? 0.12 : 0.17) : 0;

    // clear frame: follows the pointer over the object, otherwise drifts on its own
    const Vw = (VH * W) / H, o = now && now < LAST ? slots[now - 1].made[slots[now - 1].cur].userData : null;
    const m0 = o ? { x: view.x + 0.5, y: view.y - (o.h * view.z) / VH / 2, w: (o.w * view.z) / Vw, h: (o.h * view.z) / VH } : { x: 0.5, y: view.y - 0.14, w: 0.8, h: 0.3 };
    const g = ptr || (still ? { x: m0.x - m0.w * 0.12, y: m0.y } : { x: m0.x + m0.w * 0.3 * Math.sin(t * 0.43 + now), y: m0.y + m0.h * 0.24 * Math.sin(t * 0.61 + now * 2) });
    if (still || !fly.k) { fly.x = g.x; fly.y = g.y; } else { const m = 1 - Math.exp(-dt * (ptr ? 9 : 2.2)); fly.x = mix(fly.x, g.x, m); fly.y = mix(fly.y, g.y, m); }
    fly.k = still ? 1 : d > 0.02 || now === LAST ? 0 : mix(fly.k, 1, 1 - Math.exp(-dt * 5)); if (!still && d <= 0.02 && fly.k < 0.004) fly.k = 0.004;
    const L = Math.min(W * (tall ? 0.34 : 0.2), H * 0.34) * R / 2 * fly.k; U.lens.value.set(Math.round(fly.x * W * R), Math.round(Math.min((1 - fly.y) * H * R, (1 - boxes[0].y) * H * R - L - 6 * R)), now === LAST ? 0 : Math.round(L), Math.round(L));

    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.clear(); renderer.render(flat, eye);
  }
  return {
    size, update, slots,
    layout(b, g) { boxes = b; gap = g; },
    begin(fn) { onSwap = fn; hold = false; },
    go(i) { want = clamp(i, 0, LAST); }, get now() { return now; }, get want() { return want; },
    show(i, name, p) { if (p) press = p; slots[i].want = name; get(slots[i], name); },
    turn(i, a) { slots[i].turnTo += a; },
    point(p) { ptr = p; },
    look(x, y) { eyeTo.x = x; eyeTo.y = y; }, lean,
    ripple(x, y) { if (d < 0.05 && wave.p >= 1) ripple(x, y, false); },
    warm() { const left = []; slots.forEach((s) => Object.keys(s.v).forEach((n) => s.made[n] || left.push([s, n]))); if (left.length) get(...left[0]); return left.length; },
    busy: () => dirty() || d > 0 || wave.p < 1 || slots.some((s) => Math.abs(s.turn - s.turnTo) > 0.002),
  };
}
if (typeof module !== 'undefined') module.exports = createStage;
