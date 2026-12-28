/* The cars and the robot hand: original shapes, modelled in code. */
function buildCars(T) {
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
    m.extensions = { derivatives: true }; const U = m.userData.U = { run: { value: 0 }, bar: { value: 0.7 } };
    m.onBeforeCompile = (s) => {
      s.uniforms.run = U.run; s.uniforms.bar = U.bar;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aV; varying float vV; varying vec3 vP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvV=aV; vP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vV; varying vec3 vP; uniform float run,bar; float gGlass, gLamp, gTail, gDark;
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
        gDark=dk; float fin=smoothstep(.35,.5,abs(fract(vP.y*42.)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.010,.012)+grille*fin*.05,max(gGlass,dk));
        diffuseColor.rgb*=1.-.82*max(seam,max(shut,hd*.8));
        // lamp: a dark glass pod with a bright brow line and three small projectors
        vec2 lp=vec2(az-${f(c.st[c.st.length - 4][2] * .8)},vP.y-${f(c.lampY)}-(az-.6)*.10); float ahead=st(nose-.62,vP.x), pod=ahead*box(lp,vec2(.185,.036));
        float eyes=0.; for(int i=0;i<3;i++){ float q=length((lp-vec2(-.1+.1*float(i),-.012))*vec2(1.,1.15)); eyes=max(eyes,1.-smoothstep(.009,.016,q)); }
        gLamp=ahead*max(box(lp-vec2(0.,.022),vec2(.17,.0065)),eyes*.9); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01),pod); gDark=max(gDark,pod*.6);
        gTail=(1.-st(${f(ends[0] + .5)},vP.x))*box(vec2(az,vP.y-${f(c.tailY)}),vec2(${f(c.st[2][2] * .93)},.016));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02),max(gLamp,gTail));`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ vec3 a=reflectedLight.directSpecular, b=clearcoatSpecularDirect; float x=max(a.r,max(a.g,a.b)), y=max(b.r,max(b.g,b.b)); float cap=mix(.4,.08,gGlass); reflectedLight.directSpecular*=cap/(cap+x); clearcoatSpecularDirect*=cap/(cap+y); }').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ float gd=mix(1.,.16+.3*smoothstep(.7,1.25,vP.y),gGlass); reflectedLight.indirectSpecular*=gd; clearcoatSpecularIndirect*=gd; }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.05,gGlass); roughnessFactor=mix(roughnessFactor,.7,dk*(1.-gGlass));')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=gLamp*vec3(2.2,2.15,2.1)+gTail*vec3(2.0,.03,.05);
{ vec3 vd=normalize(vViewPosition); float fr=pow(1.-clamp(abs(dot(normalize(normal),vd)),0.,1.),2.2); float sky=smoothstep(.55,1.35,vP.y+vP.x*.18); totalEmissiveRadiance+=gGlass*(vec3(.055,.012,.018)*fr+vec3(.03,.024,.03)*sky*.4);
        // lights overhead, seen in the lacquer and the glass; they slide past when the car moves
        vec3 nw=normalize(normal), rw=inverseTransformDirection(reflect(-vd,nw),viewMatrix); if(rw.y>.02&&gl_FrontFacing){ vec2 q=rw.xz/rw.y; float w=.03+fwidth(q.x)*.6, wz=.03+fwidth(q.y)*.6, k=abs(fract(q.x*.5+run)-.5)/.5;
          float cross_=(1.-smoothstep(mix(.13,.07,gGlass)-w,mix(.13,.07,gGlass)+w,k))*(1.-smoothstep(1.5,2.6,abs(q.y))), rail=1.-smoothstep(.07-wz,.07+wz,abs(abs(q.y)-2.3)); float L=max(cross_*.0,max(rail*.9,(1.-smoothstep(.10-wz,.10+wz,abs(q.y)))*.9*(1.-gGlass)*(1.-smoothstep(.25,.5,k))))*exp(-dot(q,q)*.018)*bar, F=.05+.95*pow(1.-clamp(dot(nw,vd),0.,1.),4.);
          totalEmissiveRadiance+=vec3(1.,.93,.9)*L*mix(mix(.16+F*1.1,.03,gDark),.10+F*1.5,gGlass); } }`);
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
    const spin = new T.Group(); add(spin, Object.assign(mesh(face, M.bone), { name: 'rim' }), cap, Object.assign(disc, { name: 'disc' })); add(g, t, back, spin);
    const cal = new T.Shape(); cal.absarc(0, 0, i * .84, -.36, .36, false); cal.absarc(0, 0, i * .58, .36, -.36, true); cal.closePath();
    const cg = new T.ExtrudeGeometry(cal, { depth: .05, bevelEnabled: false, curveSegments: 8 }); cg.translate(0, 0, w / 2 - .115); cg.rotateZ(2.5);
    g.add(mesh(cg, M.red)); g.userData.spin = spin; return g;
  }

  function car(kind) {
    const c = CARS[kind], g = new T.Group(), spins = [], WG = parts(), WL = wheelLook();
    g.add(mesh(carBody(c), carPaint(c)));
    for (const wx of c.wheels) for (const s of [1, -1]) {
      const w = wheelOf(WG, WL, s); w.scale.setScalar(c.r / WR); w.position.set(wx, c.r, s * (c.z + .04)); spins.push([w.userData.spin, s]); g.add(w);
      const liner = new T.Mesh(new T.CylinderGeometry(c.r + .06, c.r + .058, .3, 40, 1, true, 1.2, 3.88), M.hole); liner.rotation.x = PI / 2; liner.position.set(wx, c.r, s * (c.z - .03)); g.add(liner);
      const wall = new T.Mesh(new T.CircleGeometry(c.r + .06, 40, -.36, PI + .72), M.hole); wall.position.set(wx, c.r, s * (c.z - .17)); g.add(wall);
    }
    // small round sensors at nose and tail
    for (const q of [c.st[0], c.st[c.st.length - 1]]) { const d = mesh(new T.CylinderGeometry(.036, .036, .04, 28), M.ink, q[0] + Math.sign(q[0]) * .002, q[1] + (q[4] - q[1]) * .5, 0); d.rotation.z = PI / 2; g.add(d); }
    // mirrors
    const ms = new T.Shape(); { const x = .09, y = .075, q = .035; ms.moveTo(-x + q, -y); ms.lineTo(x - q, -y); ms.quadraticCurveTo(x, -y, x, -y + q); ms.lineTo(x * .92, y - q); ms.quadraticCurveTo(x * .92, y, x * .92 - q, y); ms.lineTo(-x + q, y); ms.quadraticCurveTo(-x, y, -x, y - q); ms.lineTo(-x, -y + q); ms.quadraticCurveTo(-x, -y, -x + q, -y); }
    const mg = new T.ExtrudeGeometry(ms, { depth: .05, bevelEnabled: true, bevelSize: .022, bevelThickness: .03, bevelSegments: 6, curveSegments: 10 }), mw = c.st[8][2], my = c.st[8][3] + .15; mg.rotateY(PI / 2); mg.translate(-.02, 0, 0);
    for (const s of [1, -1]) {
      const m = mesh(mg, M.bone, c.sideF - .06, my, s * (mw + .13)); m.rotation.y = s * .16; m.name = 'mirror';
      const a = mesh(new T.BoxGeometry(.06, .03, .2), M.ink, c.sideF - .04, my - .07, s * (mw + .02)); add(g, m, a);
    }
    const len = c.st[c.st.length - 1][0] - c.st[0][0];
    g.userData = { spins, w: len * .81 + 1.4, h: 1.5, roll: (d) => spins.forEach(([p, s]) => { p.rotation.x += (d / c.r) * s; }) };
    return g;
  }

  /* ---------- the sports car: a ready-made model (see car-pack.js for author and licence), with our own paint, glass, lights and wheels in motion ---------- */
  const SC = 0.95, AX = [1.487, -1.314], WZ = 0.98, WR = 0.378;
  let kept = null;
  const parts = () => { if (kept) return kept; const P = typeof CAR_PACK !== 'undefined' ? CAR_PACK : require('./car-pack.js'), s = atob(P.b), raw = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i); kept = {};
    for (const k in P.g) { const [n, m, a, b, c] = P.g[k], g = new T.BufferGeometry(), q = new Int16Array(raw.buffer, a, n * 3), w = new Int8Array(raw.buffer, b, n * 4), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ao = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { pos[i * 3 + j] = q[i * 3 + j] * P.k; nor[i * 3 + j] = w[i * 4 + j] / 127; ao[i * 3 + j] = pow(w[i * 4 + 3] / 127, 1.3); }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(ao, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(raw.buffer.slice(c, c + m * 2)), 1)); if (k === 'accent') for (let i = 0; i < n; i++) if (abs(pos[i * 3]) > 1.5) for (let j = 0; j < 3; j++) ao[i * 3 + j] *= .06; kept[k] = g; }
    return kept; };
  // the two sedans are the same car made longer and taller between the wheels, so arches and wheels stay round
  const SHAPE = { sport: [0, 0, 0], liftback: [.34, .42, .03], sedan: [.12, .55, .045] }, step = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, shaped = {};
  const bend = ([L, H, B], x, y, z) => { const cab = step(-1.75, -.9, x) * (1 - step(.75, 1.6, x)), up = max(0, y - .8), lift = up * H * (.35 + .65 * cab) * step(0, .12, up); return [x + L * (min(1, max(0, (x + .72) / 1.68)) - .5), y + lift + B * step(.3, .7, y), z * (1 - .05 * lift)]; };
  const shapedParts = (kind) => shaped[kind] || (shaped[kind] = (() => { const G = parts(), w = SHAPE[kind]; if (!w[0] && !w[1]) return G; const out = { ...G }; for (const k of ['paint', 'trim', 'dark', 'accent', 'metal', 'mirror', 'head', 'brake', 'signal', 'glass']) { if (!G[k]) continue; const g = G[k].clone(), p = g.attributes.position, n = g.attributes.normal, e = 1e-3; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), o = bend(w, x, y, z), a = bend(w, x + e, y, z), b = bend(w, x, y + e, z), c = bend(w, x, y, z + e), A = [0, 1, 2].map((j) => (a[j] - o[j]) / e), Bq = [0, 1, 2].map((j) => (b[j] - o[j]) / e), C = [0, 1, 2].map((j) => (c[j] - o[j]) / e), X = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], r0 = X(Bq, C), r1 = X(C, A), r2 = X(A, Bq), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), q = [0, 1, 2].map((j) => r0[j] * nx + r1[j] * ny + r2[j] * nz), l = hypot(...q) || 1; p.setXYZ(i, ...o); n.setXYZ(i, q[0] / l, q[1] / l, q[2] / l); } out[k] = g; } return out; })());
  const LOOK = { sport: [0x960d20, .38, 0x0d0c0f], liftback: [0xb9b8bd, .7, 0x0d0c0f], sedan: [0x2a2c33, .6, 0x0b0b0d] };
  // paint and glass: hot spots from the lamps are held back, and soft lights overhead slide past as the car moves
  const lacquer = (m, sheen, run) => { m.onBeforeCompile = (s) => { s.uniforms.run = run.run; s.uniforms.bar = run.bar; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float run,bar;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { vec3 a=reflectedLight.directSpecular, b=clearcoatSpecularDirect; float x=max(a.r,max(a.g,a.b)), y=max(b.r,max(b.g,b.b)); reflectedLight.directSpecular*=${sheen[2]}/(${sheen[2]}+x); clearcoatSpecularDirect*=${sheen[2]}/(${sheen[2]}+y); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { vec3 vd=normalize(vViewPosition), nw=normalize(normal), rw=inverseTransformDirection(reflect(-vd,nw),viewMatrix); if(rw.y>.05){ vec2 q=rw.xz/rw.y; float k=abs(fract(q.x*.42+run)-.5)*2.; float L=(1.-smoothstep(.10,.42,k))*(1.-smoothstep(.5,2.2,abs(q.y)))*exp(-dot(q,q)*.03); float F=.04+.96*pow(1.-clamp(dot(nw,vd),0.,1.),5.); totalEmissiveRadiance+=vec3(1.,.95,.93)*L*bar*(${sheen[0]}+F*${sheen[1]}); } }`); }; m.customProgramCacheKey = () => 'lac' + sheen; return m; };
  const DBL = { side: T.DoubleSide }, wheelLook = () => ({
      rim: std({ color: 0x1a191c, metalness: .9, roughness: .3, ...DBL }), rimcap: std({ color: 0xb9b6bb, metalness: .95, roughness: .22, ...DBL }), disc: std({ color: 0x77757a, metalness: 1, roughness: .34, ...DBL }), caliper: phys({ color: 0xc31228, roughness: .3, clearcoat: 1, ...DBL }), side: std({ color: 0x111012, roughness: .78, ...DBL }), tread: std({ color: 0x0b0a0c, roughness: .92, ...DBL }),
  });
  const wheelOf = (G, m, s) => { const w = new T.Group(), spin = new T.Group(); w.rotation.y = s > 0 ? -PI / 2 : PI / 2; ['rim', 'rimcap', 'disc', 'side', 'tread'].forEach((k) => { const o = mesh(G[k], m[k]); o.name = k; spin.add(o); }); w.add(spin, mesh(G.caliper, m.caliper)); w.userData.spin = spin; return w; };
  function gt(kind) {
    const G = shapedParts(kind), W = SHAPE[kind], C = LOOK[kind], U = { run: { value: 0 }, bar: { value: .7 } }, g = new T.Group(), body = new T.Group(), spins = [], DS = { side: T.DoubleSide }; body.scale.setScalar(SC); g.add(body);
    const m = {
      paint: lacquer(phys({ color: C[0], metalness: C[1], roughness: .36, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.15, ...DS }), ['.10', '1.1', '.45'], U), trim: lacquer(phys({ color: C[2], metalness: .5, roughness: .42, clearcoat: .5, clearcoatRoughness: .2, ...DS }), ['.03', '.4', '.05'], U),
      dark: lacquer(std({ color: 0x0c0b0d, roughness: .72, vertexColors: true, ...DS }), ['.0', '.0', '.012'], U), accent: std({ color: 0x5a0a16, roughness: .55, vertexColors: true, ...DS }), metal: std({ color: 0x8d8a90, metalness: .9, roughness: .3, ...DS }),
      glass: lacquer(phys({ color: 0x060507, metalness: 0, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .7, depthWrite: false, envMapIntensity: .32, ...DS }), ['.03', '.8', '.1'], U),
      mirror: std({ color: 0xb9bcc4, metalness: 1, roughness: .04 }), head: new T.MeshBasicMaterial({ color: 0x222222 }), brake: new T.MeshBasicMaterial({ color: 0x330308 }), signal: new T.MeshBasicMaterial({ color: 0x3a1a04 }),
      ...wheelLook(),
    };
    for (const k of ['paint', 'trim', 'dark', 'accent', 'metal', 'mirror', 'head', 'brake', 'signal', 'glass']) { const o = mesh(G[k], m[k]); o.name = k; if (k === 'glass') { o.castShadow = false; o.renderOrder = 3; } body.add(o); }
AX.forEach((x) => [1, -1].forEach((s) => { const w = wheelOf(G, m, s); w.position.set(bend(W, x, .3, 0)[0], WR, s * WZ); spins.push([w.userData.spin, s]); body.add(w); }));
    g.userData = { spins, U, mats: m, w: 4.9, h: 1.5, roll: (d) => spins.forEach(([p, s]) => { p.rotation.x += (d / WR / SC) * s; }) };
    return g;
  }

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
  return { car: (k) => (SHAPE[k] ? gt(k) : car(k)), hand, M };
}
if (typeof module !== 'undefined') module.exports = buildCars;
