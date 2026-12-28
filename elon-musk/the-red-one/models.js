/* Six original objects, modelled in code. No outside meshes, logos or real vehicle data. */
function buildModels(T) {
  const { PI, sin, cos, sqrt, abs, max, min, pow, floor, hypot } = Math;
  const BONE = 0xf1eee9, INK = 0x121013, RED = 0xd01226, STEEL = 0x8d8b90;
  const V = (x, y, z) => new T.Vector3(x, y, z);

  /* ---------- shared materials ---------- */
  const phys = (o) => new T.MeshPhysicalMaterial(o);
  const std = (o) => new T.MeshStandardMaterial(o);
  const M = {
    bone: phys({ color: BONE, roughness: 0.42, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    matte: std({ color: BONE, roughness: 0.75 }),
    ink: phys({ color: INK, roughness: 0.35, metalness: 0.1, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
    rubber: std({ color: 0x0d0c0e, roughness: 0.85 }),
    steel: std({ color: STEEL, roughness: 0.32, metalness: 0.9 }),
    dark: std({ color: 0x1d1a1e, roughness: 0.6, metalness: 0.5 }),
    panel: std({ color: 0x9a949e, roughness: 0.45, metalness: 0.15 }),
    red: phys({ color: RED, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    hole: new T.MeshBasicMaterial({ color: 0x020102, side: T.DoubleSide }),
  };
  M.boneDS = M.bone.clone(); M.boneDS.side = T.DoubleSide;

  const mesh = (g, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
  };
  const add = (p, ...k) => { k.forEach((c) => p.add(c)); return p; };
  const lathe = (pts, seg = 72) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg);
  const smooth = (pts, n = 60) => new T.SplineCurve(pts.map((p) => new T.Vector2(p[0], p[1]))).getPoints(n).map((p) => [max(0, p.x), p.y]);
  const rand = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  /* ---------- cars: a B-spline surface from a small table of stations ---------- */
  const basis = (t) => [pow(1 - t, 3) / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, (t * t * t) / 6];

  // station: [x, floor, half width, belt height, roof height, roof half width]
  const CARS = {
    sport: {
      st: [[-2.14, .46, .7, .73, .78, .5], [-2.14, .4, .8, .82, .86, .64], [-2.08, .27, .9, .875, .9, .72], [-1.75, .18, .975, .905, .93, .68], [-1.25, .13, .99, .88, 1.02, .54], [-.7, .11, .955, .815, 1.14, .48], [-.2, .11, .935, .785, 1.2, .475], [.25, .11, .935, .775, 1.13, .49], [.72, .11, .95, .8, .9, .56], [1.1, .12, .985, .86, .8, .66], [1.5, .13, .985, .85, .73, .64], [1.86, .14, .93, .66, .62, .58], [2.16, .17, .79, .47, .48, .5], [2.24, .23, .66, .4, .41, .44], [2.24, .27, .56, .37, .385, .38]],
      wheels: [1.36, -1.3], r: .345, w: .27, z: .825, cowl: .86, tail: -1.55, sideF: .6, sideR: -.86, doors: [.6, -.5], lampY: .53, tailY: .76,
    },
    liftback: {
      st: [[-2.5, .52, .66, .82, .88, .5], [-2.5, .42, .78, .93, .98, .62], [-2.42, .28, .89, .98, 1.04, .68], [-2.1, .2, .955, .99, 1.1, .66], [-1.6, .17, .975, .98, 1.24, .62], [-1.0, .16, .975, .96, 1.4, .59], [-.35, .16, .97, .945, 1.485, .58], [.3, .16, .965, .93, 1.45, .58], [.8, .16, .965, .915, 1.25, .61], [1.2, .16, .97, .895, 1.0, .67], [1.65, .17, .96, .84, .9, .69], [2.12, .19, .91, .72, .77, .62], [2.4, .23, .79, .6, .65, .52], [2.48, .32, .64, .5, .54, .42], [2.48, .36, .54, .47, .5, .38]],
      wheels: [1.52, -1.47], r: .37, w: .25, z: .825, cowl: 1.12, tail: -2.0, sideF: .88, sideR: -1.5, doors: [.92, -.12, -1.12], lampY: .66, tailY: .88,
    },
    sedan: {
      st: [[-2.28, .52, .64, .84, .92, .5], [-2.28, .42, .76, .96, 1.02, .6], [-2.22, .28, .86, 1.01, 1.08, .64], [-1.95, .2, .915, 1.02, 1.12, .62], [-1.55, .17, .935, 1.0, 1.24, .59], [-.95, .16, .935, .97, 1.42, .565], [-.3, .16, .93, .95, 1.5, .56], [.3, .16, .925, .935, 1.47, .56], [.75, .16, .925, .92, 1.29, .59], [1.12, .16, .93, .9, 1.03, .65], [1.5, .17, .92, .84, .91, .67], [1.92, .19, .87, .73, .79, .6], [2.18, .23, .76, .62, .67, .5], [2.26, .32, .62, .52, .56, .42], [2.26, .36, .52, .49, .52, .38]],
      wheels: [1.39, -1.36], r: .345, w: .23, z: .79, cowl: 1.05, tail: -1.78, sideF: .82, sideR: -1.34, doors: [.86, -.16, -1.02], lampY: .68, tailY: .92,
    },
    pickup: {
      st: [[-2.72, .62, .86, 1.06, 1.16, .8], [-2.72, .5, .93, 1.13, 1.2, .87], [-2.68, .4, .985, 1.17, 1.21, .9], [-2.3, .32, 1.0, 1.18, 1.215, .9], [-1.5, .3, 1.0, 1.18, 1.215, .88], [-1.0, .3, 1.0, 1.18, 1.25, .8], [-.86, .3, 1.0, 1.18, 1.84, .72], [-.55, .3, 1.0, 1.175, 1.9, .71], [.1, .3, 1.0, 1.17, 1.92, .71], [.72, .3, 1.0, 1.16, 1.86, .72], [1.1, .3, 1.0, 1.15, 1.5, .77], [1.42, .3, 1.0, 1.14, 1.22, .85], [1.85, .31, .995, 1.11, 1.17, .86], [2.35, .33, .975, 1.05, 1.11, .84], [2.62, .4, .92, .98, 1.04, .78], [2.7, .5, .84, .9, .97, .7], [2.7, .56, .78, .86, .92, .66]],
      wheels: [1.68, -1.72], r: .44, w: .29, z: .84, cowl: 1.38, tail: -.98, sideF: 1.12, sideR: -.8, doors: [1.16, .1, -.86], lampY: .9, tailY: 1.0, bed: [-2.5, -1.02],
    },
  };

  function carBody(c) {
    const cap = (q, k) => [q[0] + k, q[1] + (q[4] - q[1]) * .46, .02, q[1] + (q[4] - q[1]) * .5, q[1] + (q[4] - q[1]) * .52, .01];
    const a0 = c.st[0], a1 = c.st[c.st.length - 1], c0 = cap(a0, -.015), c1 = cap(a1, .015);
    const st = [c0, c0, c0, ...c.st, c1, c1, c1], N = st.length, P = 20, NU = 240, NV = 160, arch = c.r + .055;
    // control ring: 11 points on one side from floor centre to roof centre, then mirrored
    const ring = st.map(([x, f, w, b, r, rw]) => {
      const m = f + (b - f) * .55, h = [
        [0, f], [w * .72, f], [w * .93, f + .01], [w * .985, f + (b - f) * .28], [w * 1.0, m], [w * .99, b - (b - f) * .14],
        [w * .955, b + .005], [w * .955 + (rw - w * .955) * .52, b + (r - b) * .56], [rw, r - (r - b) * .06 - .012], [rw * .6, r + .012], [0, r + .024]];
      const out = h.map(([z, y]) => [x, y, z]);
      for (let i = 9; i > 0; i--) out.push([x, h[i][1], -h[i][0]]);
      return out;
    });
    const pos = [], av = [], idx = [];
    for (let i = 0; i <= NU; i++) {
      const s = (i / NU) * (N - 1), k = min(floor(s), N - 2), bu = basis(s - k);
      const rows = [k - 1, k, k + 1, k + 2].map((q) => ring[max(0, min(N - 1, q))]);
      for (let j = 0; j <= NV; j++) {
        const t = (j / NV) * P, q = floor(t) % P, bv = basis(t - floor(t));
        let x = 0, y = 0, z = 0;
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
          const p = rows[a][(q + b - 1 + P) % P], w = bu[a] * bv[b];
          x += p[0] * w; y += p[1] * w; z += p[2] * w;
        }
        // flared wheel-arch lips
        for (const wx of c.wheels) {
          const d = hypot(x - wx, y - c.r), g = Math.exp(-pow((d - arch) / .075, 2));
          if (abs(z) > .5) z += Math.sign(z) * .03 * g * min(1, (abs(z) - .5) * 5);
        }
        pos.push(x, y, z); av.push(t > 10 ? 20 - t : t);
        if (i < NU && j < NV) { const o = i * (NV + 1) + j, n = o + NV + 1; idx.push(o, n, o + 1, n, n + 1, o + 1); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('aV', new T.Float32BufferAttribute(av, 1));
    g.setIndex(idx); g.computeVertexNormals();
    // the nose and tail close on a line, so give those rows a straight normal
    for (let i = 0; i <= NU; i++) { const s = (i / NU) * (N - 1), e = s < 2.2 ? -1 : s > N - 3.2 ? 1 : 0; if (e) for (let j = 0; j <= NV; j++) g.attributes.normal.setXYZ(i * (NV + 1) + j, e, 0, 0); }
    // weld normals across the seam at the floor centre line
    const n = g.attributes.normal;
    for (let i = 0; i <= NU; i++) { const o = i * (NV + 1); n.setXYZ(o + NV, n.getX(o), n.getY(o), n.getZ(o)); }
    return g;
  }

  function carPaint(c) {
    const m = phys({ color: BONE, roughness: .36, clearcoat: 1, clearcoatRoughness: .06, side: T.DoubleSide });
    const f = (v) => '(' + Number(v).toFixed(4) + ')', ends = [c.st[0][0], c.st[c.st.length - 1][0]];
    const seams = c.doors.map((d, i) => `ln=min(ln,abs(vP.x-(${f(d)}+(vP.y-.6)*${i === 0 ? '-.10' : i === c.doors.length - 1 ? '-.34' : '-.05'})));`).join('');
    const end = c.st[c.st.length - 1], gy = c.bed ? .62 : end[1] + .035;
    const handles = c.doors.slice(1).map((d) => `hd=max(hd,box(vec2(vP.x-${f(d + .2)},vP.y-${f(c.st[7][3] - .1)}),vec2(.095,.011)));`).join('');
    m.extensions = { derivatives: true };
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aV; varying float vV; varying vec3 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvV=aV; vP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vV; varying vec3 vP; float gGlass, gLamp, gTail;
        float st(float a,float b){ float w=max(fwidth(b),1e-4); return smoothstep(a-w,a+w,b); }
        float box(vec2 p,vec2 h){ vec2 d=abs(p)-h; float q=max(d.x,d.y); float w=max(fwidth(q),1e-4); return 1.-smoothstep(-w,w,q); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float az=abs(vP.z);
        ${c.wheels.map((w) => `if(az>.42 && vV<6.25 && distance(vP.xy,vec2(${f(w)},${f(c.r)}))<${f(c.r + .055)}) discard;`).join('')}
        float bow=az*az;
        // glass canopy: windscreen, roof and rear screen above the rail; side windows below it
        float top=st(8.55,vV)*st(${f(c.tail)}+bow*.30,vP.x)*(1.-st(${f(c.cowl)}-bow*.42,vP.x));
        float sideF=${f(c.sideF)}-(vV-6.4)*.42, sideR=${f(c.sideR)}+(vV-6.4)*${c.bed ? '.02' : '.30'};
        float side=st(6.42,vV)*(1.-st(7.98,vV))*st(sideR,vP.x)*(1.-st(sideF,vP.x));
        ${c.doors.length > 2 ? `side*=1.-box(vec2(vP.x-(${f(c.doors[1])}+(vP.y-.6)*-.05),0.),vec2(.028,1.));` : ''}
        gGlass=clamp(top+side,0.,1.);
        ${c.bed ? `float bed=st(8.35,vV)*st(${f(c.bed[0])},vP.x)*(1.-st(${f(c.bed[1])},vP.x)); gGlass=max(gGlass,bed*.999);` : ''}
        float sill=1.-st(${f(c.st[5][1] + .1)},vP.y);
        float nose=${f(ends[1])};
        float grille=st(nose-.2,vP.x)*box(vec2(az,vP.y-${f(gy)}),vec2(${f(end[2] * 1.02)},${c.bed ? '.07' : '.04'}));
        float diff=(1.-st(${f(ends[0] + .4)},vP.x))*(1.-st(${f(c.st[2][1] + .1)},vP.y));
        float ln=1.; ${seams}
        float inDoor=st(2.6,vV)*(1.-st(6.5,vV)); float w1=max(fwidth(ln),1e-4);
        float seam=(1.-smoothstep(.0045,.0045+w1*1.5,ln))*inDoor;
        // bonnet and boot shut lines follow the surface
        float bl=abs(vV-7.35); float w2=max(fwidth(vV),1e-4);
        float shut=(1.-smoothstep(.0,.02+w2*1.6,bl))*(st(${f(c.cowl + .02)},vP.x)*(1.-st(nose-.34,vP.x)));
        float hd=0.; ${handles}
        float dk=clamp(max(max(sill,grille),diff),0.,1.); if(!gl_FrontFacing && abs(vP.x)<nose-.3){ dk=1.; gGlass=0.; }
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.010,.012),max(gGlass,dk));
        diffuseColor.rgb*=1.-.82*max(seam,max(shut,hd*.8));
        gLamp=st(nose-.62,vP.x)*box(vec2(az-${f(c.st[c.st.length - 4][2] * .8)},vP.y-${f(c.lampY)}-(az-.6)*.10),vec2(.17,.017));
        gTail=(1.-st(${f(ends[0] + .5)},vP.x))*box(vec2(az,vP.y-${f(c.tailY)}),vec2(${f(c.st[2][2] * .93)},.016));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02),max(gLamp,gTail));`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.05,gGlass); roughnessFactor=mix(roughnessFactor,.7,dk*(1.-gGlass));')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gLamp*vec3(2.2,2.15,2.1)+gTail*vec3(2.0,.03,.05);');
    };
    m.customProgramCacheKey = () => 'car' + c.cowl + c.r;
    return m;
  }

  function wheel(r, w) {
    const g = new T.Group(), R = r, i = r * .74;
    const tyre = lathe([[i, -w / 2 + .012], [R - .05, -w / 2], [R - .018, -w / 2 + .018], [R, -w / 2 + .05], [R, w / 2 - .05], [R - .018, w / 2 - .018], [R - .05, w / 2], [i, w / 2 - .012], [i - .012, w / 2 - .03], [i - .012, -w / 2 + .03], [i, -w / 2 + .012]], 64);
    const sh = new T.Shape(); sh.absarc(0, 0, i - .004, 0, PI * 2);
    const n = 5, hole = (a0, a1, r0, r1, k) => { const h = new T.Path(); h.absarc(0, 0, r1, a0, a1, false); h.absarc(0, 0, r0, a1 - k, a0 + k, true); h.closePath(); sh.holes.push(h); };
    for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; hole(a + .2, a + (PI * 2) / n - .2, i * .3, i * .9, .02); hole(a - .075, a + .075, i * .46, i * .9, .0); }
    const face = new T.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: true, bevelThickness: .007, bevelSize: .006, bevelSegments: 2, curveSegments: 10 });
    face.translate(0, 0, w / 2 - .055);
    const t = mesh(tyre, M.rubber); t.rotation.x = PI / 2;
    const disc = mesh(new T.CylinderGeometry(i * .7, i * .7, .03, 48), M.dark, 0, 0, w / 2 - .13); disc.rotation.x = PI / 2;
    const back = mesh(new T.CylinderGeometry(i, i, .02, 40), M.hole, 0, 0, w / 2 - .17); back.rotation.x = PI / 2; back.castShadow = false;
    const cap = mesh(new T.CylinderGeometry(i * .17, i * .19, .03, 32), M.ink, 0, 0, w / 2 - .02); cap.rotation.x = PI / 2;
    const spin = new T.Group(); add(spin, mesh(face, M.bone), cap, disc); add(g, t, back, spin);
    const cal = new T.Shape(); cal.absarc(0, 0, i * .84, -.36, .36, false); cal.absarc(0, 0, i * .58, .36, -.36, true); cal.closePath();
    const cg = new T.ExtrudeGeometry(cal, { depth: .05, bevelEnabled: false, curveSegments: 8 }); cg.translate(0, 0, w / 2 - .115); cg.rotateZ(2.5);
    g.add(mesh(cg, M.red)); g.userData.spin = spin; return g;
  }

  function car(kind) {
    const c = CARS[kind], g = new T.Group(), spins = [];
    g.add(mesh(carBody(c), carPaint(c)));
    for (const wx of c.wheels) for (const s of [1, -1]) {
      const w = wheel(c.r, c.w); w.position.set(wx, c.r, s * c.z); if (s < 0) w.rotation.y = PI; spins.push([w.userData.spin, s]); g.add(w);
      const liner = new T.Mesh(new T.CylinderGeometry(c.r + .06, c.r + .058, .3, 40, 1, true), M.hole); liner.rotation.x = PI / 2; liner.position.set(wx, c.r, s * (c.z - .03)); g.add(liner);
      const wall = new T.Mesh(new T.CircleGeometry(c.r + .06, 40), M.hole); wall.position.set(wx, c.r, s * (c.z - .17)); g.add(wall);
    }
    // small round sensors at nose and tail
    for (const q of [c.st[0], c.st[c.st.length - 1]]) { const d = mesh(new T.CylinderGeometry(.036, .036, .04, 28), M.ink, q[0] + Math.sign(q[0]) * .002, q[1] + (q[4] - q[1]) * .5, 0); d.rotation.z = PI / 2; g.add(d); }
    // mirrors
    const mg = new T.SphereGeometry(1, 28, 18), mw = c.st[8][2], my = c.st[8][3] + (c.bed ? .16 : .09);
    for (const s of [1, -1]) {
      const m = mesh(mg, M.bone, c.sideF - .08, my, s * (mw + .1)); m.scale.set(.07, c.bed ? .1 : .058, .115);
      const a = mesh(new T.BoxGeometry(.05, .018, .16), M.ink, c.sideF - .06, my - .045, s * (mw + .0)); add(g, m, a);
    }
    const len = c.st[c.st.length - 1][0] - c.st[0][0];
    g.userData = { spins, w: len * .81 + 1.4, h: 1.5, roll: (d) => spins.forEach(([p, s]) => { p.rotation.z -= (d / c.r) * s; }) };
    return g;
  }

  /* ---------- space ---------- */
  const nozzle = (r, h, m = M.dark) => { const o = mesh(lathe([[r * .32, 0], [r * .36, -h * .12], [r * .62, -h * .45], [r * .86, -h * .78], [r, -h], [r * .95, -h], [r * .55, -h * .42], [r * .28, 0]], 40), m); m.side = T.DoubleSide; return o; };
  function launcher() {
    const g = new T.Group(), r = .3, y0 = .62;
    const tube = (a, b, m, rr = r) => mesh(lathe([[0, a], [rr - .012, a], [rr, a + .012], [rr, b - .012], [rr - .012, b], [0, b]]), m);
    add(g, tube(y0, y0 + 2.62, M.bone), tube(y0 + 2.62, y0 + 2.98, M.ink), tube(y0 + 2.98, y0 + 3.62, M.bone), tube(y0 + .5, y0 + .56, M.ink, r + .003), tube(y0 + 2.2, y0 + 2.36, M.red, r + .003));
    const f = y0 + 3.62, fair = [[0, f], [r, f], [r + .012, f + .02], [r + .012, f + .3]];
    for (let i = 1; i <= 16; i++) { const t = i / 16; fair.push([(r + .012) * pow(1 - t * t, .72), f + .3 + t * .95]); }
    g.add(mesh(lathe(fair), M.bone));
    const race = mesh(new T.BoxGeometry(.05, 2.4, .05), M.bone, r + .012, y0 + 1.3, 0); g.add(race);
    const n = nozzle(.2, .36); n.position.y = y0 + .02; g.add(n);
    // launch stand
    const ring = mesh(new T.TorusGeometry(.4, .035, 16, 56), M.ink, 0, .6, 0); ring.rotation.x = PI / 2; g.add(ring);
    for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, l = mesh(new T.CylinderGeometry(.028, .036, .72, 16), M.ink, cos(a) * .5, .31, sin(a) * .5); l.rotation.set(sin(a) * -.32, 0, cos(a) * .32); g.add(l); }
    const pad = mesh(new T.CylinderGeometry(.78, .82, .05, 72), M.ink, 0, .025, 0); g.add(pad);
    g.userData = { w: 1.7, h: 5.5, tall: 1 }; return g;
  }
  function booster() {
    const g = new T.Group(), r = .36, y0 = .62, H = 3.7;
    g.add(mesh(lathe([[0, y0], [r - .02, y0], [r, y0 + .03], [r, y0 + H], [r - .02, y0 + H]]), M.bone));
    g.add(mesh(lathe([[r, y0 + H - .62], [r + .006, y0 + H - .61], [r + .006, y0 + H], [r - .03, y0 + H], [r - .03, y0 + H - .3], [0, y0 + H - .3]]), M.ink));
    g.add(mesh(lathe([[r, y0 + .02], [r + .008, y0 + .03], [r + .008, y0 + .42], [r, y0 + .44]]), M.ink));
    g.add(mesh(lathe([[r, y0 + 1.72], [r + .004, y0 + 1.725], [r + .004, y0 + 1.84], [r, y0 + 1.845]]), M.red));
    for (let i = 0; i < 7; i++) { const a = (i / 6) * PI * 2, q = i === 6 ? 0 : .215, n = nozzle(.092, .2); n.position.set(cos(a) * q, y0 + .02, sin(a) * q); g.add(n); }
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i * PI) / 2, L = new T.Group(); L.rotation.y = -a;
      // leg: a tapered blade from hull to foot, with a strut
      const foot = V(1.22, .05, 0), hip = V(r + .02, y0 + .26, 0), top = V(r + .02, y0 + 1.25, 0);
      const bar = (p, q, r0, r1, m) => { const d = q.clone().sub(p), o = mesh(new T.CylinderGeometry(r1, r0, d.length(), 20), m); o.position.copy(p).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
      const blade = bar(hip, foot, .1, .045, M.ink); blade.scale.z = 1.1;
      add(L, blade, bar(top, foot.clone().add(V(-.06, .03, 0)), .03, .03, M.steel), mesh(new T.CylinderGeometry(.13, .15, .05, 28), M.ink, foot.x, .03, 0));
      g.add(L);
      const F = new T.Group(); F.rotation.y = -(i * PI) / 2; F.position.y = y0 + H - .32;
      for (let k = 0; k < 5; k++) { F.add(mesh(new T.BoxGeometry(.34, .1, .012), M.steel, r + .24, 0, (k - 2) * .075)); F.add(mesh(new T.BoxGeometry(.012, .1, .31), M.steel, r + .09 + k * .078, 0, 0)); }
      g.add(F);
    }
    const pad = mesh(new T.CylinderGeometry(1.66, 1.7, .04, 96), M.ink, 0, -.01, 0); g.add(pad);
    g.userData = { w: 3.1, h: 4.6, tall: 1 }; return g;
  }
  function satellite() {
    const g = new T.Group(), b = new T.Group();
    add(b, mesh(new T.BoxGeometry(1.5, .12, .82), M.bone), mesh(new T.BoxGeometry(1.42, .03, .74), M.ink, 0, -.07, 0));
    for (let i = 0; i < 4; i++) { const d = mesh(new T.CylinderGeometry(.13, .13, .03, 40), M.bone, -.51 + i * .34, -.095, .0); b.add(d); }
    b.add(mesh(new T.CylinderGeometry(.09, .09, .1, 32), M.red, .5, .1, .2));
    // one long solar wing, twelve panels
    b.add(mesh(new T.CylinderGeometry(.035, .035, .3, 16), M.steel, -.7, .16, 0)); const W = new T.Group(); W.position.set(-.7, .06, 0);
    for (let i = 0; i < 9; i++) { const p = mesh(new T.BoxGeometry(.78, .37, .018), M.panel, 0, .26 + i * .39, 0); W.add(p); for (let k = 0; k < 5; k++) W.add(mesh(new T.BoxGeometry(.005, .35, .022), M.ink, -.26 + k * .13, .26 + i * .39, 0)); W.add(mesh(new T.BoxGeometry(.8, .012, .024), M.bone, 0, .455 + i * .39, 0)); }
    W.rotation.y = -.15; b.add(W); b.position.y = .95; b.rotation.z = -.16; g.add(b);
    g.userData = { w: 2.6, h: 4.9, tall: 1, float: 1 }; return g;
  }
  function capsule() {
    const g = new T.Group(), y = 1.75;
g.add(mesh(lathe([[0, y - .06], [.98, y - .05], ...smooth([[1.04, y - .02], [1.085, y + .06], [1.07, y + .2], [.98, y + .62], [.86, y + 1.04], [.74, y + 1.32], [.6, y + 1.47], [.5, y + 1.52]]), ...smooth([[.47, y + 1.53], [.44, y + 1.62], [.3, y + 1.72], [0, y + 1.76]], 24)], 120), M.bone));
    g.add(mesh(lathe([[1.0, .28], [1.05, .3], [1.05, y - .06], [1.0, y - .04]], 96), M.boneDS));
    g.add(mesh(lathe([[1.052, .3], [1.062, .31], [1.062, y - .16], [1.052, y - .15]].map((p) => p), 96), M.ink));
    for (let i = 0; i < 4; i++) { const f = mesh(new T.BoxGeometry(.4, 1.2, .035), M.bone, 0, .92, 0), h = new T.Group(); f.position.x = 1.24; h.rotation.y = (i * PI) / 2 + .5; h.add(f); g.add(h); }
    const slope = -.26, tilt = Math.atan(-slope);
    const port = (a, py, w, h, m, dz = 0) => { const s = new T.Shape(), q = min(w, h) * .45; s.moveTo(-w + q, -h); s.lineTo(w - q, -h); s.quadraticCurveTo(w, -h, w, -h + q); s.lineTo(w, h - q); s.quadraticCurveTo(w, h, w - q, h); s.lineTo(-w + q, h); s.quadraticCurveTo(-w, h, -w, h - q); s.lineTo(-w, -h + q); s.quadraticCurveTo(-w, -h, -w + q, -h);
      const o = mesh(new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3 }), m), H = new T.Group(); o.rotation.x = -tilt; o.position.set(0, py, 1.075 + slope * (py - y - .2) - .04 + dz); H.rotation.y = a; H.add(o); return H; };
    add(g, port(-.36, y + .72, .15, .2, M.ink), port(.36, y + .72, .15, .2, M.ink), port(1.5, y + .66, .27, .34, M.matte, -.01), port(1.5, y + .74, .1, .1, M.ink, .012), port(-1.5, y + .72, .15, .2, M.ink), port(2.7, y + .72, .15, .2, M.ink));
    g.add(mesh(lathe([[1.062, y + .02], [1.098, y + .03], [1.1, y + .1], [1.075, y + .16]], 96), M.red));
    g.add(mesh(new T.CylinderGeometry(1.12, 1.2, .28, 96), M.ink, 0, .14, 0));
    g.userData = { w: 3.2, h: 3.5 }; return g;
  }

  /* ---------- the public conversation: a globe made of speech bubbles ---------- */
  function globe() {
    const g = new T.Group(), ball = new T.Group(), R = 1.42, n = 118, rnd = rand(77);
    const s = new T.Shape(), w = .2, h = .135, q = .06;
    s.moveTo(-w + q, -h); s.lineTo(-.07, -h); s.lineTo(-.1, -h - .085); s.lineTo(.03, -h); s.lineTo(w - q, -h); s.quadraticCurveTo(w, -h, w, -h + q); s.lineTo(w, h - q); s.quadraticCurveTo(w, h, w - q, h); s.lineTo(-w + q, h); s.quadraticCurveTo(-w, h, -w, h - q); s.lineTo(-w, -h + q); s.quadraticCurveTo(-w, -h, -w + q, -h);
    const geo = new T.ExtrudeGeometry(s, { depth: .045, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 3, curveSegments: 6 });
    const mat = phys({ color: 0xffffff, roughness: .42, clearcoat: .5, clearcoatRoughness: .3 });
    const im = new T.InstancedMesh(geo, mat, n); im.castShadow = im.receiveShadow = true;
    const list = [], up = V(0, 1, 0), m4 = new T.Matrix4(), col = new T.Color();
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + .5)) / n, a = i * PI * (3 - sqrt(5)), r = sqrt(1 - y * y), d = V(cos(a) * r, y, sin(a) * r);
      const z = d.clone(), x = up.clone().cross(z).normalize(), yy = z.clone().cross(x);
      const qn = new T.Quaternion().setFromRotationMatrix(m4.makeBasis(x, yy, z));
      const k = rnd(); list.push({ d, q: qn, s: .72 + rnd() * .52, p: rnd() * 6.28 });
      im.setColorAt(i, col.set(k < .1 ? RED : k < .3 ? 0x1b181c : BONE));
    }
    const core = mesh(new T.SphereGeometry(R - .2, 64, 40), M.ink), tmp = V(0, 0, 0), sc = V(1, 1, 1);
    add(ball, core, im); ball.position.y = 1.95; g.add(ball);
    const tick = (t) => { list.forEach((b, i) => { const l = pow(max(0, sin(t * .55 + b.p)), 6); tmp.copy(b.d).multiplyScalar(R + l * .24); sc.setScalar(b.s * (1 + l * .22)); im.setMatrixAt(i, m4.compose(tmp, b.q, sc)); }); im.instanceMatrix.needsUpdate = true; };
    tick(1.4);
    const ring = mesh(lathe([[.5, 0], [.56, 0], [.6, .03], [.56, .06], [.46, .08], [.09, .16], [.07, .24], [.07, .74], [0, .74]], 72), M.ink); g.add(ring);
    g.userData = { w: 3.3, h: 3.6, tick }; return g;
  }

  /* ---------- neural implant: a puck with fine threads ---------- */
  function implant() {
    const g = new T.Group(), y = 2.55, rnd = rand(5);
    g.add(mesh(lathe([[0, y - .2], [.86, y - .2], [.96, y - .15], [1.0, y - .06], [1.0, y - .03]], 96), M.bone));
    g.add(mesh(lathe([[1.0, y - .03], [.975, y - .025], [.975, y + .025], [1.0, y + .03]], 96), M.red));
    g.add(mesh(lathe([[1.0, y + .03], [1.0, y + .12], [.95, y + .2], [.84, y + .235], [.8, y + .235], [.79, y + .215]], 96), M.bone));
    g.add(mesh(lathe([[.79, y + .215], [0, y + .215]], 96), M.ink));
    for (let i = 0; i < 9; i++) { const c = mesh(new T.TorusGeometry(.3 + i * .05, .012, 8, 96), M.steel, 0, y + .22, 0); c.rotation.x = PI / 2; g.add(c); }
    add(g, mesh(new T.BoxGeometry(.26, .05, .26), M.bone, 0, y + .225, 0));
    const tips = [], N = 64, hang = new T.Group();
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2 + rnd() * .05, r0 = .66 + (i % 3) * .1, out = .1 + rnd() * .55, len = 1.25 + rnd() * .85, w = (rnd() - .5) * .5;
      const p = [V(cos(a) * r0, y - .18, sin(a) * r0), V(cos(a) * (r0 + .02), y - .42, sin(a) * (r0 + .02)), V(cos(a + w * .4) * (r0 + out * .6), y - .2 - len * .45, sin(a + w * .4) * (r0 + out * .6)), V(cos(a + w) * (r0 + out), y - .2 - len, sin(a + w) * (r0 + out))];
      const m = i % 8 === 0 ? M.red : i % 3 === 0 ? M.ink : M.bone;
      hang.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 26, .0095, 7), m)); tips.push(p[3]);
    }
    const tm = new T.InstancedMesh(new T.SphereGeometry(.024, 14, 10), M.ink, N), m4 = new T.Matrix4(); tips.forEach((p, i) => tm.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z))); tm.castShadow = true; hang.add(tm);
    g.add(hang);
    g.userData = { w: 3.1, h: 3.2, float: 1, tick: (t) => { hang.rotation.y = sin(t * .5) * .035; } }; return g;
  }

  /* ---------- tunnelling machine ---------- */
  function borer() {
    const g = new T.Group(), body = new T.Group(), R = 1.36, L = 3.3;
    const prof = [[R - .05, 0], [R, .05]];
    [.62, 1.24, 1.9, 2.56].forEach((z) => prof.push([R, z - .018], [R - .028, z - .01], [R - .028, z + .01], [R, z + .018]));
    prof.push([R, L - .03], [R - .03, L], [R - .2, L]);
    const sh = mesh(lathe(prof, 128), M.boneDS); sh.rotation.x = -PI / 2; body.add(sh);
    const band = mesh(lathe([[R + .001, .16], [R + .008, .17], [R + .008, .44], [R + .001, .45]], 128), M.red); band.rotation.x = -PI / 2; body.add(band);
    const tail = mesh(new T.CylinderGeometry(R - .22, R - .22, .7, 96), M.dark, 0, 0, -L - .2); tail.rotation.x = PI / 2; body.add(tail);
    const bolt = new T.InstancedMesh(new T.CylinderGeometry(.022, .022, .03, 12), M.steel, 4 * 36), m4 = new T.Matrix4(), q = new T.Quaternion(), one = V(1, 1, 1);
    [.72, 1.34, 2.0, 2.66].forEach((z, j) => { for (let i = 0; i < 36; i++) { const a = (i / 36) * PI * 2, d = V(cos(a), sin(a), 0); q.setFromUnitVectors(V(0, 1, 0), d); bolt.setMatrixAt(j * 36 + i, m4.compose(V(d.x * R, d.y * R, -z), q, one)); } }); body.add(bolt);
    // cutting head
    const head = new T.Group(), n = 6, fs = new T.Shape(); fs.absarc(0, 0, R - .01, 0, PI * 2);
    for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2, d = (PI * 2) / n, h = new T.Path(), a0 = a + .27, a1 = a + d - .27; h.absarc(0, 0, R * .84, a0 - .1, a1 + .1, false); h.absarc(0, 0, R * .36, a1 - .1, a0 + .1, true); h.closePath(); fs.holes.push(h); }
    const face = new T.ExtrudeGeometry(fs, { depth: .16, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3, curveSegments: 40 });
    head.add(mesh(face, M.bone, 0, 0, .05));
    const inner = mesh(new T.CircleGeometry(R - .04, 72), M.hole, 0, 0, .03); inner.castShadow = false; head.add(inner);
    // disc cutters along each spoke
    const cut = lathe([[0, -.055], [.05, -.055], [.075, -.02], [.105, 0], [.075, .02], [.05, .055], [0, .055]], 28), pts = [];
    for (let k = 0; k < n; k++) { const a = (k / n) * PI * 2; for (let i = 0; i < 4; i++) pts.push([a + (i % 2 ? .05 : -.05) * (1.25 - i * .15), .42 + i * .245 + (k % 2) * .06]); }
    const cm = new T.InstancedMesh(cut, M.steel, pts.length), e = new T.Euler(); cm.castShadow = true;
    pts.forEach(([a, r], i) => { q.setFromEuler(e.set(0, 0, a - PI / 2 + PI / 2)); const base = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(cos(a), sin(a), 0)); cm.setMatrixAt(i, m4.compose(V(cos(a) * r, sin(a) * r, .26), base, one)); }); head.add(cm);
    const sock = new T.InstancedMesh(new T.CylinderGeometry(.125, .125, .02, 28), M.ink, pts.length); q.setFromUnitVectors(V(0, 1, 0), V(0, 0, 1)); pts.forEach(([a, r], i) => sock.setMatrixAt(i, m4.compose(V(cos(a) * r, sin(a) * r, .24), q, one))); head.add(sock);
    const hub = mesh(new T.CylinderGeometry(.2, .27, .14, 48), M.red, 0, 0, .27); hub.rotation.x = PI / 2; head.add(hub);
    const teeth = new T.InstancedMesh(new T.BoxGeometry(.1, .12, .12), M.dark, 24); for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; q.setFromEuler(e.set(0, 0, a)); teeth.setMatrixAt(i, m4.compose(V(cos(a) * (R - .02), sin(a) * (R - .02), .2), q, one)); } teeth.castShadow = true; head.add(teeth);
    body.add(head); body.position.set(0, R + .2, L / 2); g.add(body);
    // cradle
    for (const z of [.85, -.9]) { const cs = new T.Shape(); cs.moveTo(-1.25, 0); cs.lineTo(1.25, 0); cs.lineTo(1.25, .62); cs.absarc(0, R + .2, R + .012, -.72, -PI + .72, true); cs.lineTo(-1.25, .62); cs.closePath(); g.add(mesh(new T.ExtrudeGeometry(cs, { depth: .22, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 40 }), M.ink, 0, 0, z)); }
    g.userData = { w: 4.7, h: 3.0, tick: (t) => { head.rotation.z = -t * .16; } }; return g;
  }

  /* ---------- intelligence: 729 points passing a signal ---------- */
  function lattice() {
    const g = new T.Group(), n = 9, sp = .3, N = n * n * n, im = new T.InstancedMesh(new T.SphereGeometry(.1, 14, 10), phys({ color: 0xffffff, roughness: .38, clearcoat: .6, clearcoatRoughness: .2 }), N);
    im.castShadow = im.receiveShadow = true;
    const m4 = new T.Matrix4(), q = new T.Quaternion(), p = V(0, 0, 0), s = V(1, 1, 1), c = new T.Color(), bone = new T.Color(BONE), ink = new T.Color(0x1a171b), red = new T.Color(RED), h = (n - 1) / 2;
    const tick = (t) => {
      let k = 0;
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++, k++) {
        const X = x - h, Y = y - h, Z = z - h;
        const d = hypot(X + 2.4 * sin(t * .31), Y + 2 * cos(t * .23), Z + 2.4 * cos(t * .27)), w = .5 + .5 * sin(d * 1.15 - t * .9), a = .15 + 1.02 * w * w * w;
        p.set(X * sp, Y * sp + 1.42, Z * sp); s.setScalar(a); im.setMatrixAt(k, m4.compose(p, q, s));
        const hot = max(0, w - .9) * 10; c.copy(ink).lerp(bone, min(1, w * 1.7)).lerp(red, d < 2.5 ? min(1, hot * 1.6) : 0); im.setColorAt(k, c);
      }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    };
    tick(2.2); g.add(im); g.userData = { w: 3.5, h: 2.9, tick }; return g;
  }

  /* ---------- robotics: a jointed hand that moves through six gestures ---------- */
  function hand() {
    const g = new T.Group(), H = new T.Group();
    const shell = (len, r0, r1) => { const p = [[0, .02]], n = 8; for (let i = 1; i <= n; i++) { const a = (i / n) * PI / 2; p.push([r0 * sin(a), .02 + r0 * .55 * (1 - cos(a))]); } for (let i = 0; i <= n; i++) { const a = (i / n) * PI / 2; p.push([r1 * cos(a), len - r1 * .7 + r1 * .7 * sin(a) - .02]); } const o = lathe(p, 36); o.scale(1, 1, .86); return o; };
    const pin = (r, w) => { const o = add(new T.Group(), mesh(new T.CylinderGeometry(r, r, w, 28), M.ink), mesh(new T.CylinderGeometry(r * .55, r * .55, w + .03, 24), M.steel)); o.rotation.z = PI / 2; return o; };
    const digit = (parts, r) => {
      const root = new T.Group(), js = []; let at = root;
      parts.forEach((len, i) => {
        const j = new T.Group(), a = r * (1 - i * .1), b = r * (.9 - i * .1); j.position.y = i ? parts[i - 1] : 0;
        add(j, pin(a * .72, a * 2.02)); const sh = mesh(shell(len - a * .62, a, b), M.bone); sh.position.y = a * .34; j.add(sh);
        if (i === parts.length - 1) { const pad = mesh(new T.SphereGeometry(b * .82, 24, 16), M.red); pad.scale.set(.8, 1.15, .42); pad.position.set(0, len * .56, b * .62); j.add(pad); }
        at.add(j); at = j; js.push(j);
      });
      return { root, js };
    };
    // palm: a rounded slab with a dark inset and four knuckle seats
    const slab = (w, h, q, dep, m, bev = .05) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x * 1.06, y - q); s.quadraticCurveTo(x * 1.06, y, x * 1.06 - q, y); s.lineTo(-x * 1.06 + q, y); s.quadraticCurveTo(-x * 1.06, y, -x * 1.06, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y); const o = new T.ExtrudeGeometry(s, { depth: dep, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 5, curveSegments: 12 }); o.translate(0, 0, -dep / 2); return mesh(o, m); };
    const palm = slab(.92, .98, .2, .2, M.bone, .07); palm.position.y = 1.78; H.add(palm);
    const inset = slab(.66, .6, .14, .03, M.ink, .02); inset.position.set(0, 1.76, .165); H.add(inset);
    const back = slab(.6, .72, .14, .03, M.ink, .02); back.position.set(0, 1.78, -.165); H.add(back);
    for (let i = 0; i < 4; i++) H.add(mesh(new T.BoxGeometry(.46 - i * .06, .02, .02), M.steel, 0, 1.6 + i * .1, .2));
    const F = [[-.42, 2.3, .1, [.5, .36, .29], .118], [-.14, 2.36, .03, [.56, .4, .31], .122], [.14, 2.34, -.04, [.53, .38, .3], .118], [.42, 2.25, -.13, [.42, .3, .26], .104]].map(([x, y, z, p, r]) => { const d = digit(p, r); d.root.position.set(x, y, 0); d.root.rotation.z = z; H.add(d.root); return d; });
    const th = digit([.46, .4, .32], .132), tb = new T.Group(); tb.position.set(-.5, 1.5, .06); tb.add(th.root); H.add(tb);
    // wrist and forearm
    add(H, mesh(new T.SphereGeometry(.27, 40, 28), M.ink, 0, 1.18, 0), mesh(lathe([[.3, .92], [.34, .94], [.34, 1.02], [.3, 1.06], [.22, 1.1]]), M.red), mesh(lathe([[0, .1], [.4, .1], [.42, .14], [.4, .5], [.35, .88], [.3, .93], [0, .93]]), M.bone));
    for (const x of [-.2, .2]) { const c = mesh(new T.CylinderGeometry(.035, .035, .62, 16), M.steel, x, 1.12, -.16); H.add(c); }
    g.add(H, mesh(lathe([[0, 0], [.72, 0], [.75, .03], [.72, .08], [.5, .12], [.44, .16], [0, .16]]), M.ink));
    //            index middle ring little  thumb: curl, swing
    const POSE = [[.06, .04, .05, .09, .12, 0], [.95, .97, .98, .98, .7, .75], [.04, .97, .98, .98, .72, .8], [.52, .1, .06, .04, .46, .82], [.04, .04, .97, .98, .8, .85], [.3, .34, .38, .42, .3, .35]];
    const set = (v) => { F.forEach((f, i) => { f.js[0].rotation.x = v[i] * 1.45; f.js[1].rotation.x = v[i] * 1.75; f.js[2].rotation.x = v[i] * 1.1; }); tb.rotation.set(.1 + v[5] * .55, v[5] * .95, .78 - v[5] * .52); th.js[1].rotation.x = v[4] * 1.0; th.js[2].rotation.x = v[4] * 1.1; th.js[0].rotation.x = v[4] * .5; };
    const ease = (t) => t * t * (3 - 2 * t);
    set(POSE[5]);
    g.userData = { w: 2.1, h: 3.75, yaw: .42, tick: (t) => { const n = POSE.length, p = t / 1.9, k = floor(p), f = p - k; set(POSE[0].map((_, i) => { const a = POSE[((k % n) + n) % n][i], b = POSE[(((k + 1) % n) + n) % n][i], e = ease(max(0, min(1, (f - .34 - (i % 5) * .055) / .4))); return a + (b - a) * e; })); H.rotation.z = sin(t * .8) * .03; } };
    return g;
  }

  /* ---------- studio light ---------- */
  function studio(renderer, tint = 0xb01020) {
    const s = new T.Scene(), room = new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: 0x1c191b, side: T.BackSide, depthTest: false })); room.position.y = 5; s.add(room);
    const panel = (w, h, x, y, z, i, col = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(i), side: T.DoubleSide, depthTest: false })); m.renderOrder = 1; m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m); };
    panel(12, 2.4, 0, 9.5, -1.5, 9); panel(12, 1.0, 0, 9, 4.5, 5); panel(3, 7, -9, 3.6, 4, 3.4); panel(1.0, 8, 9.4, 4, 2, 8); panel(5, 4, 6, 6, -9, 2.2); panel(6, .8, -2, 3.2, 9.4, 1.6);
    const fl = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(.9), depthTest: false })); fl.rotation.x = -PI / 2; fl.position.y = -.9; s.add(fl);
    const g = new T.PMREMGenerator(renderer), e = g.fromScene(s, .015).texture; g.dispose(); return e;
  }

  return { car, hand, launcher, booster, satellite, capsule, globe, implant, borer, lattice, studio, M };
}
if (typeof module !== 'undefined') module.exports = buildModels;
