/* Shared tools: noise, painted surfaces, light, smoke and fire. Everything is made in code. */
function makeKit(T, renderer, lite, fine = 1) {
  const { PI, sin, cos, sqrt, abs, max, min, floor, exp, pow, hypot } = Math;
  const RED = 0xe31937, BONE = 0xf1eee9;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const rand = (s) => { s = (s * 7919 + 13) % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

  /* ---------- tileable noise ---------- */
  const R0 = rand(5), LAT = Array.from({ length: 4 }, () => Float32Array.from({ length: 65536 }, R0));
  const vn = (l, x, y, p) => { // value noise that repeats every p cells
    const xi = floor(x), yi = floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = ((xi % p) + p) % p, b = (a + 1) % p, c = ((yi % p) + p) % p, d = (c + 1) % p, L = LAT[l];
    return mix(mix(L[a + c * 256], L[b + c * 256], u), mix(L[a + d * 256], L[b + d * 256], u), v);
  };
  const fbm = (l, x, y, p, o = 5) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * vn((l + i) & 3, x, y, min(p, 256)); n += a; a *= 0.5; x *= 2; y *= 2; p *= 2; } return s / n; };

  /* ---------- textures from functions ---------- */
  const data = (w, h, a, col, near) => {
    const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = near ? T.NearestFilter : T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
    if (col) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  // Painting takes time. When lazy is on, a texture starts rough and is finished row by row in small slices, so the page never stops.
  const jobs = [], slice = { lazy: false }, busy = () => jobs.length > 0, work = (ms, first) => { const t0 = performance.now(); let i = max(0, jobs.findIndex((j) => j.tag === first)); while (jobs.length && performance.now() - t0 < ms) if (!jobs[i]()) { jobs.splice(i, 1); i = max(0, jobs.findIndex((j) => j.tag === first)); } };
  const byRow = (h, row, end) => { let y = 0; if (!slice.lazy) { for (; y < h; y++) row(y); end(); return; } const job = () => { for (let n = 0; n < 4 && y < h; n++) row(y++); if (y < h) return true; end(); return false; }; job.tag = slice.tag; jobs.push(job); };
  const paint = (w, h, fn, col) => {
    w *= fine; h *= fine; const a = new Uint8Array(w * h * 4), put = (k, c) => { a[k] = clamp(c[0]) * 255; a[k + 1] = clamp(c[1]) * 255; a[k + 2] = clamp(c[2]) * 255; a[k + 3] = (c[3] === undefined ? 1 : clamp(c[3])) * 255; };
    if (slice.lazy) { const b = 16; for (let y = 0; y < h; y += b) for (let x = 0; x < w; x += b) { const k0 = (y * w + x) * 4; put(k0, fn((x + 8) / w, (y + 8) / h, x + 8, y + 8)); for (let j = 0; j < b && y + j < h; j++) for (let i = 0; i < b && x + i < w; i++) { const k = ((y + j) * w + x + i) * 4; if (k !== k0) { a[k] = a[k0]; a[k + 1] = a[k0 + 1]; a[k + 2] = a[k0 + 2]; a[k + 3] = a[k0 + 3]; } } } }
    const t = data(w, h, a, col); byRow(h, (y) => { for (let x = 0; x < w; x++) put((y * w + x) * 4, fn((x + 0.5) / w, (y + 0.5) / h, x, y)); }, () => { t.needsUpdate = true; }); return t;
  };
  const relief = (w, h, fn, k = 2) => { // height function to normal map
    w *= fine; h *= fine; k *= fine;
    const H = new Float32Array(w * h), a = new Uint8Array(w * h * 4); if (slice.lazy) for (let i = 0; i < a.length; i += 4) { a[i] = a[i + 1] = 128; a[i + 2] = a[i + 3] = 255; } const t = data(w, h, a);
    byRow(h, (y) => { for (let x = 0; x < w; x++) H[y * w + x] = fn((x + 0.5) / w, (y + 0.5) / h); }, () => {});
    byRow(h, (y) => { for (let x = 0; x < w; x++) {
      const dx = (H[y * w + ((x + 1) % w)] - H[y * w + ((x + w - 1) % w)]) * k, dy = (H[((y + 1) % h) * w + x] - H[((y + h - 1) % h) * w + x]) * k, l = 1 / sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4;
      a[i] = (-dx * l * 0.5 + 0.5) * 255; a[i + 1] = (-dy * l * 0.5 + 0.5) * 255; a[i + 2] = (l * 0.5 + 0.5) * 255; a[i + 3] = 255;
    } }, () => { t.needsUpdate = true; });
    return t;
  };
  const cache = {}, once = (k, f) => cache[k] || (cache[k] = f());
  const noiseTex = () => once('noise', () => paint(256, 256, (u, v) => [fbm(0, u * 6, v * 6, 6), fbm(1, u * 12, v * 12, 12), fbm(2, u * 32, v * 32, 32, 4), fbm(3, u * 4, v * 4, 4, 6)]));
  // distance to the nearest line of a grid with n cells
  const line = (u, n) => { const f = u * n; return abs(f - Math.round(f)) / n; };
  // painted metal in plates: albedo, relief and gloss share one plan
  const plates = (id, o) => once('plates' + id, () => {
    const { w = 512, h = 1024, cols = 8, rows = 16, seed = 1, base = [0.93, 0.92, 0.9], vary = 0.05, groove = 0.0022, rivet = 0, soot = null, streak = 0.12, rough = 0.42 } = o, r = rand(seed);
    const tone = Array.from({ length: cols * rows }, () => 1 - r() * vary), ro = tone.map(() => r()), shift = Array.from({ length: rows }, () => (o.stagger ? floor(r() * 4) / 4 / cols : 0));
    const at = (u, v) => { const j = min(rows - 1, floor(v * rows)), uu = (u + shift[j]) % 1, i = min(cols - 1, floor(uu * cols)); return { k: j * cols + i, d: min(line(uu, cols), line(v, rows) * (o.long || 1)), uu, v }; };
    const riv = (q) => { if (!rivet) return 0; const a = q.uu * cols, b = q.v * rows, fu = a - floor(a), fv = b - floor(b), n = rivet, e = 0.05; const near = (s, t) => { const c = (floor(s * n) + 0.5) / n; return hypot((s - c) * 1.0, t) < 0.012 ? 1 : 0; }; return max(near(fu, min(abs(fv - e), abs(fv - 1 + e))), near(fv, min(abs(fu - e), abs(fu - 1 + e)))); };
    const map = paint(w, h, (u, v) => {
      const q = at(u, v), g = mix(0.3, 1, ss(groove * 0.55, groove * 1.25, q.d)), st = 1 - streak * pow(fbm(1, u * 64, v * 3, 64, 3), 2) * 1.6, n = 0.94 + 0.08 * fbm(2, u * 24, v * 24, 24, 4); let c = tone[q.k] * g * st * n;
      const s = soot ? soot(u, v, fbm) : 0; return base.map((b, i) => mix(b * c, [0.055, 0.045, 0.04][i], s));
    }, true);
    const normalMap = relief(w, h, (u, v) => { const q = at(u, v); return -(1 - ss(groove * 0.4, groove * 1.3, q.d)) + riv(q) * 0.7 + (tone[q.k] - 1) * 1.2 + fbm(3, u * 10, v * 10, 10, 3) * 0.5; }, o.bump || 1.1);
    const roughnessMap = paint(w, h, (u, v) => { const q = at(u, v), s = soot ? soot(u, v, fbm) : 0, x = clamp(rough + (ro[q.k] - 0.5) * 0.16 + (fbm(0, u * 16, v * 16, 16, 4) - 0.5) * 0.3 + s * 0.4, 0.08, 1); return [x, x, x]; });
    return { map, normalMap, roughnessMap };
  });

  /* ---------- geometry helpers ---------- */
  // shares normals between faces that meet at a small angle, so curved walls read as curved
  const smooth = (g0, deg = 36) => { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = p.count, lim = cos((deg / 180) * PI), fn = new Float32Array(n * 3), map = new Map(), a = V(), b = V(), c = V(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const l = b.length() || 1; for (let j = 0; j < 3; j++) { fn[(i + j) * 3] = b.x / l; fn[(i + j) * 3 + 1] = b.y / l; fn[(i + j) * 3 + 2] = b.z / l; const k = Math.round(p.getX(i + j) * 4e3) + ',' + Math.round(p.getY(i + j) * 4e3) + ',' + Math.round(p.getZ(i + j) * 4e3); (map.get(k) || map.set(k, []).get(k)).push(i + j); } } const N = new Float32Array(n * 3); map.forEach((l) => l.forEach((i) => { let x = 0, y = 0, z = 0; l.forEach((j) => { if (fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2] > lim) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; } }); const q = hypot(x, y, z) || 1; N[i * 3] = x / q; N[i * 3 + 1] = y / q; N[i * 3 + 2] = z / q; })); g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g; };
  const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sh; return o; };
  const add = (p, ...k) => { k.flat().forEach((c) => p.add(c)); return p; };
  const G = () => new T.Group();
  const lathe = (pts, seg = 96) => { // texture runs by height, not by point
    const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(max(p[0], 0.0001), p[1])), seg), P = g.attributes.position, U = g.attributes.uv; let a = 1e9, b = -1e9;
    let L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const n = pts.length; for (let i = 0; i < P.count; i++) U.setY(i, L[i % n] / L[n - 1]); return g;
  };
  const box = (w, h, d, r = 0) => { if (!r) return new T.BoxGeometry(w, h, d); const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, PI * 2); const b = min(r * 0.35, d * 0.25), g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -d / 2 + b); return g; };
  const cyl = (r0, r1, h, s = 32, open = false) => new T.CylinderGeometry(r0, r1, h, s, 1, open);
  const many = (g, m, list, sh = true) => { const o = new T.InstancedMesh(g, m, list.length), q = new T.Object3D(); list.forEach((p, i) => { q.position.set(p[0], p[1], p[2]); q.rotation.set(p[3] || 0, p[4] || 0, p[5] || 0); const s = p[6] === undefined ? 1 : p[6]; Array.isArray(s) ? q.scale.set(...s) : q.scale.setScalar(s); q.updateMatrix(); o.setMatrixAt(i, q.matrix); }); o.castShadow = o.receiveShadow = sh; o.frustumCulled = false; return o; };
  // a beam between two points
  const beam = (a, b, r, m, s = 8) => { const d = V().subVectors(b, a), o = mesh(cyl(r, r, d.length(), s), m); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  const std = (o) => new T.MeshStandardMaterial(o), phys = (o) => new T.MeshPhysicalMaterial(o);
  const M = {
    white: std({ color: 0xe9e6e1, roughness: 0.45 }), steel: std({ color: 0xa3a1a6, roughness: 0.34, metalness: 0.95 }), dark: std({ color: 0x17161a, roughness: 0.55, metalness: 0.55 }), black: std({ color: 0x08080a, roughness: 0.75 }),
    gun: std({ color: 0x4a484e, roughness: 0.42, metalness: 0.9 }), red: phys({ color: RED, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 }), copper: std({ color: 0xc9773e, roughness: 0.3, metalness: 1 }), gold: std({ color: 0xc99a4a, roughness: 0.38, metalness: 1 }), rubber: std({ color: 0x0b0b0c, roughness: 0.9 }),
    lamp: new T.MeshBasicMaterial({ color: new T.Color(4, 3.7, 3.3) }), redLamp: new T.MeshBasicMaterial({ color: new T.Color(6, 0.35, 0.55) }), warm: new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.1, 1.1) }),
  };

  /* ---------- light rooms ---------- */
  const env = (id, build) => once('env' + id, () => {
    const s = new T.Scene(), bg = (c) => { const o = new T.Mesh(new T.SphereGeometry(30, 32, 20), new T.MeshBasicMaterial({ color: c, side: T.BackSide, depthTest: false })); s.add(o); };
    const card = (w, h, x, y, z, i, col = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(i), side: T.DoubleSide, depthTest: false })); m.renderOrder = 1; m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    build(card, bg); const g = new T.PMREMGenerator(renderer), e = g.fromScene(s, 0.02).texture; g.dispose(); return e;
  });
  const envs = {
    studio: () => env('studio', (c, b) => { b(0x070608); c(14, 1.1, 0, 10, -2, 10); c(14, 0.7, 0, 9, 5, 6); c(1.2, 10, -11, 4, 3, 6); c(1, 10, 11, 5, 0, 7, 0xffe9e2); c(16, 5, 0, 2, -14, 0.5, RED); c(18, 18, 0, -8, 0, 0.05); }),
    garage: () => env('garage', (c, b) => { b(0x060507); c(15, 2.6, 0, 10, -1, 5); c(13, 1.5, 1, 7, 9, 3.4); c(20, 1.1, 0, 2.2, 13, 1.7, 0xfff1ea); c(1.6, 8, -12, 4, 4, 3.4); c(2.4, 6, 12, 4, 3, 3, 0xffe9e2); c(18, 5, 0, 2, -14, 0.7, RED); c(20, 20, 0, -8, 0, 0.06); }),
    night: () => env('night', (c, b) => { b(0x08080c); c(26, 7, 0, 3, -20, 0.5, 0x5a3038); c(5, 5, 12, 12, 8, 5, 0xffeedd); c(3, 10, -14, 5, 4, 1.6, 0xb9c8ff); c(10, 2, 0, 14, 0, 0.8); c(30, 30, 0, -10, 0, 0.09, 0xffc9a0); }),
    space: () => env('space', (c, b) => { b(0x030305); c(5, 5, 14, 9, 8, 26, 0xfff4e6); c(34, 34, 0, -14, 0, 0.55, 0x6d86a6); c(16, 3, -12, 2, -10, 0.7, RED); c(3, 8, -14, 4, 6, 0.8, 0xa9bfe0); }),
    clinic: () => env('clinic', (c, b) => { b(0x0a0809); c(9, 9, 0, 13, 1, 4.5); c(2, 9, -12, 5, 3, 4); c(2, 9, 12, 4, -2, 3, 0xffd9d2); c(16, 4, 0, 1, -14, 0.8, RED); c(16, 3, 0, 4, 14, 0.7); }),
  };

  /* ---------- smoke: lit puffs, drawn back to front ---------- */
  const NOISE_GLSL = 'uniform sampler2D noise;';
  const smoke = (n, o = {}) => {
    const g = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(1, 1); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
    const A = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); A.setUsage(T.DynamicDrawUsage); B.setUsage(T.DynamicDrawUsage); g.setAttribute('a', A); g.setAttribute('b', B); g.instanceCount = 0;
    const U = { noise: { value: noiseTex() }, glowPos: { value: V() }, glow: { value: new T.Color(0, 0, 0) }, reach: { value: o.reach || 0.12 }, key: { value: new T.Color(...(o.key || [0.5, 0.47, 0.46])) }, keyDir: { value: V(...(o.dir || [0.5, 0.8, 0.4])).normalize() }, amb: { value: new T.Color(...(o.amb || [0.05, 0.045, 0.05])) }, tone: { value: new T.Color(...(o.tone || [0.9, 0.87, 0.85])) }, floor: { value: o.floor === undefined ? -99 : o.floor } };
    const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 a,b; varying vec2 vUv; varying vec4 vB; varying vec3 vW; void main(){ vUv=uv; vB=b; float c=cos(b.x),s=sin(b.x); vec2 q=mat2(c,-s,s,c)*position.xy*a.w; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec3 w=a.xyz+r*q.x+u*q.y; vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: NOISE_GLSL + `uniform vec3 glowPos,glow,key,keyDir,amb,tone; uniform float reach,floor0; varying vec2 vUv; varying vec4 vB; varying vec3 vW;
        void main(){ vec2 p=vUv*2.-1.; float r=length(p); if(r>1.) discard; float sd=vB.z*17.3;
          vec4 n=texture2D(noise,vUv*.42+vec2(sd,sd*1.7)); vec4 n2=texture2D(noise,vUv*1.1+vec2(-sd,sd*.6));
          float d=(1.-r*r)*1.25-(1.-n.r)*1.05-(1.-n2.g)*.55+.42; float al=smoothstep(0.,.62,d)*vB.y*(1.-smoothstep(.72,1.,r));
          al*=smoothstep(floorY(),floorY()+.55,vW.y); al*=smoothstep(1.,7.,distance(cameraPosition,vW)); if(al<.004) discard;
          vec3 N=normalize(vec3(p*.9+(vec2(n.g,n2.r)-.5)*1.7,.75)); vec3 K=(viewMatrix*vec4(keyDir,0.)).xyz; vec3 gv=glowPos-vW; float g2=dot(gv,gv); vec3 Gd=(viewMatrix*vec4(gv/sqrt(g2+.01),0.)).xyz;
          vec3 c=tone*(amb+key*(.22+.78*max(dot(N,K)*.6+.4,0.))*(.55+.6*n.r))+glow*(.18+.82*max(dot(N,Gd)*.6+.4,0.))*(.35+1.1*n.r*n2.g*1.7)/(1.+g2*reach);
          c+=vB.w*vec3(3.2,1.1,.28)*(.4+n.g);
          gl_FragColor=vec4(c*al,al*(1.-vB.w*.7)); }`.replace('void main(){ vec2 p', 'float floorY(){ return floor0; }\n        void main(){ vec2 p') });
    U.floor0 = U.floor; const o3 = new T.Mesh(g, m); o3.frustumCulled = false; o3.renderOrder = 5;
    const P = Array.from({ length: n }, (_, i) => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, grow: 0, life: 1, age: 0, rot: i * 1.7, spin: 0, seed: (i * 0.618) % 1, al: 1, hot: 0, drag: 1, rise: 0 })); let next = 0;
    return { o: o3, U, P, clear() { P.forEach((p) => { p.on = false; }); },
      emit(q) { const p = P[next]; next = (next + 1) % n; Object.assign(p, { on: true, age: 0, hot: 0, drag: 0.8, rise: 0, grow: 1, spin: 0, al: 0.8 }, q); return p; },
      step(dt, cam, extra) {
        const L = []; for (const p of P) { if (!p.on) continue; p.age += dt; if (p.age >= p.life) { p.on = false; continue; } const k = exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.rise * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (extra) extra(p, dt); p.s += p.grow * dt * (1 - 0.6 * p.age / p.life); p.rot += p.spin * dt; p.d = (p.x - cam.position.x) ** 2 + (p.y - cam.position.y) ** 2 + (p.z - cam.position.z) ** 2; L.push(p); }
        L.sort((a, b) => b.d - a.d); L.forEach((p, i) => { const q = p.age / p.life, al = p.al * ss(0, 0.12, q) * (1 - ss(0.45, 1, q)); A.setXYZW(i, p.x, p.y, p.z, p.s); B.setXYZW(i, p.rot, al, p.seed, p.hot * (1 - ss(0, 0.3, q))); });
        g.instanceCount = L.length; A.needsUpdate = B.needsUpdate = true;
      } };
  };

  /* ---------- fire: a soft shell seen edge-on fades out ---------- */
  const flame = (len, r0, r1, o = {}) => {
    const pts = []; for (let i = 0; i <= 40; i++) { const v = i / 40; pts.push([mix(r0, r1, 1 - exp(-v * 3)) * (1 - ss(0.55, 1, v) * 0.55), -v * len]); }
    const U = { noise: { value: noiseTex() }, t: { value: 0 }, k: { value: 1 }, hot: { value: new T.Color(...(o.hot || [7, 4.6, 2.6])) }, cool: { value: new T.Color(...(o.cool || [3.4, 0.75, 0.16])) }, cells: { value: o.cells || 0 } };
    const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; varying vec3 vN,vV; uniform float t,k; uniform sampler2D noise; void main(){ vUv=uv; vec3 p=position; float w=uv.y*uv.y; p.y*=mix(.25,1.,k); p.x+=sin(t*31.+p.y*2.3)*.05*w; p.z+=cos(t*27.+p.y*2.)*.05*w; vec4 mv=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: NOISE_GLSL + 'uniform float t,k,cells; uniform vec3 hot,cool; varying vec2 vUv; varying vec3 vN,vV; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),1.6); float v=vUv.y; float n=texture2D(noise,vec2(vUv.x*2.,v*1.4-t*2.6)).g; float n2=texture2D(noise,vec2(vUv.x*3.+.3,v*3.-t*4.1)).b; float body=(1.-smoothstep(.12,1.,v+(n-.5)*.5)); float c=cells>0.?(.65+.55*pow(abs(cos(v*cells)),6.)):1.; float i=f*body*(.55+.9*n2)*c*k; vec3 col=mix(cool,hot,clamp((1.-v*2.2)+f*.35-.15,0.,1.)); gl_FragColor=vec4(col*i,1.); }' });
    const x = new T.Mesh(lathe(pts, 40), m); x.frustumCulled = false; x.renderOrder = 6; x.userData.U = U; return x;
  };
  // a round glow that always faces the camera
  const glow = (col, s, k = 1) => { const m = new T.ShaderMaterial({ uniforms: { c: { value: new T.Color(col).multiplyScalar(k) }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `varying vec2 u; void main(){ u=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*${(+s).toFixed(3)}*length(modelMatrix[0].xyz); gl_Position=projectionMatrix*p; }`, fragmentShader: 'uniform vec3 c; uniform float k; varying vec2 u; void main(){ float r=length(u); float a=pow(max(0.,1.-r),3.)+.35*pow(max(0.,1.-r),9.); gl_FragColor=vec4(c*a*k,1.); }' }); const o = new T.Mesh(new T.PlaneGeometry(1, 1), m); o.frustumCulled = false; o.renderOrder = 7; o.userData.U = m.uniforms; return o; };
  const stars = (n, r, seed = 3) => { const q = rand(seed), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const z = q() * 2 - 1, a = q() * PI * 2, k = sqrt(1 - z * z); p.set([r * k * cos(a), r * z, r * k * sin(a)], i * 3); s[i] = pow(q(), 7) * 2.4 + 0.5; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(s, 1));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { px: { value: 1 }, k: { value: 1 } }, vertexShader: 'attribute float s; varying float v; uniform float px; void main(){ v=s; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=max(1.,s*1.35*px); }', fragmentShader: 'varying float v; uniform float k; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.95,.92)*smoothstep(.5,.1,r)*min(1.,v*.42)*k,1.); }' }); const o = new T.Points(g, m); o.frustumCulled = false; return o; };
  const sun = (col, i, x, y, z, half = 6, size = lite ? 1024 : 2048) => { const l = new T.DirectionalLight(col, i); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 0.5, far: hypot(x, y, z) + half * 2.5 }); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03; l.shadow.radius = 4; return l; };
  return { slice, busy, work, smooth, fine, T, renderer, lite, RED, BONE, clamp, mix, ss, rand, V, fbm, paint, relief, line, plates, noiseTex, once, mesh, add, G, lathe, box, cyl, many, beam, std, phys, M, envs, smoke, flame, glow, stars, sun, NOISE_GLSL };
}
if (typeof module !== 'undefined') module.exports = makeKit;
