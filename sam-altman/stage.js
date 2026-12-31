/* The painting behind the page. One WebGL picture in three layers: a back plate, a cut-out figure and a volume map.
   A warm light follows the pointer, and brush strokes paint each picture onto the paper and off again. */
window.Stage = (() => {
  const cv = document.getElementById('paint'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const S = { gl, fz: 0, fg: 0, hz: 0, ok: !!gl, W: 1, H: 1, dpr: 1, tex: {}, now: null, rev: 0, wash: 0, p0: [.9, .87, .8], p1: [.9, .87, .8], push: 0, pan: 0, t: 0, light: { x: .5, y: .5, tx: .5, ty: .5, on: 0 }, par: { x: 0, y: 0 }, calm: false, soft: calm.matches, dirty: true };
  calm.addEventListener('change', () => { S.soft = calm.matches; S.dirty = true; });
  // every chapter goes onto the paper in its own way: k names the order map (letters, pencil lines, sound waves, threads, map heights, bubbles, circuits, bricks, fog)
  // where each picture sits: f to g = the slow camera move on wide screens, m to n = the same on phones, z = zoom, amb = light in the room, home = place of the light when nobody moves it
  // w = the title that stands inside the picture, behind the people: the word, then x, y and width on wide screens and on phones
  const CREAM = [.985, .945, .86], INK = [.13, .095, .07];
  const PIC = {
    orrery: { a: 2048 / 1437, f: [.48, .46], g: [.465, .635], m: [.44, .5], n: [.47, .62], z: 1.02, amb: .5, lit: 1.5, home: [.45, .6] },
    aristotle: { w: ['Models', [.5, .21, .92], [.5, .13, .9], CREAM], k: 'letters', a: 2048 / 1568, f: [.5, .4], g: [.5, .6], m: [.25, .5], n: [.21, .5], z: 1.02, amb: .62, lit: 1.5, home: [.34, .42] },
    villers: { w: ['Images', [.54, .228, .84], [.445, .13, .80], CREAM], k: 'hatch', a: 2048 / 1620, f: [.5, .53], g: [.5, .42], m: [.39, .5], n: [.40, .5], z: 1.02, amb: .62, lit: .95, home: [.4, .4] },
    musicians: { k: 'waves', a: 2048 / 1562, f: [.5, .52], g: [.5, .4], m: [.52, .5], n: [.36, .5], z: 1.02, amb: .6, lit: .95, home: [.36, .4] },
    lacemaker: { w: ['Codex', [.81, .2, .33], null, INK], k: 'threads', a: 2048 / 1568, f: [.5, .38], g: [.5, .52], m: [.44, .5], n: [.64, .5], z: 1.02, amb: .56, lit: .72, home: [.66, .4] },
    geographer: { w: ['Research', [.5, .23, .94], [.5, .13, .92], CREAM], k: 'contours', a: 2048 / 1568, f: [.5, .4], g: [.5, .6], m: [.2, .5], n: [.43, .5], z: 1.02, amb: .62, lit: .95, home: [.3, .5] },
    bubbles: { w: ['Sora', [.868, .2, .235], null, CREAM], k: 'bubbles', a: 2048 / 1735, f: [.5, .36], g: [.5, .52], m: [.44, .5], n: [.65, .5], z: 1.02, amb: .72, lit: 1.35, home: [.62, .36] },
    peppers: { w: ['Chip', [.37, .246, .5], [.5, .15, .86], CREAM], k: 'squares', a: 2048 / 1609, f: [.5, .48], g: [.5, .8], m: [.66, .5], n: [.4, .56], z: 1.02, amb: .62, lit: .62, home: [.34, .55] },
    babel: { k: 'bricks', a: 2048 / 1498, f: [.5, .57], g: [.5, .4], m: [.3, .5], n: [.55, .5], z: 1.02, amb: .4, lit: .5, home: [.44, .3] },
    wanderer: { k: 'fog', a: 2048 / 1568, f: [.5, .4], g: [.5, .56], m: [.36, .5], n: [.5, .5], z: 1.02, amb: .66, lit: .55, home: [.5, .34] },
  };
  S.PIC = PIC;
  const VS = `#version 300 es
  in vec2 p; out vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 u; out vec4 o;
  uniform sampler2D A,B,M,K,T,H; uniform float hm; uniform vec4 tb; uniform float ta; uniform vec3 ink; uniform vec2 res,foc,sc,par,lp,at; uniform float rev,wash,t,amb,lit,on,have,fade,soft,veil; uniform vec3 p0,p1;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  // rough paper: small bumps and fibres that stay with the page, seen from the side of the light
  float bump(vec2 q){ return n2(q*.33)*.62+n2(q*.115+7.3)*1.05+n2(mat2(.8,.6,-.6,.8)*q*vec2(.10,.78))*.5+n2(mat2(.5,-.87,.87,.5)*q*vec2(.13,.66)+19.)*.36; }
  float R=0.;
  void relief(){ vec2 q=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/at.y+vec2(0.,at.x); float a=bump(q); vec2 g=vec2(bump(q+vec2(1.1,0.))-a,bump(q+vec2(0.,1.1))-a), d=(lp-vec2(u.x,1.-u.y))*vec2(res.x/res.y,1.); float l=length(d); d=normalize(mix(vec2(-.6,-.8),d/max(l,.001),on*.8*smoothstep(.06,.75,l))); R=clamp(dot(g,d)*-1.9,-1.,1.)*(.42+.75*exp(-l*l*3.)*on); }
  vec3 paper(vec3 c){ vec2 q=gl_FragCoord.xy; float f=n2(q*.012)*.5+n2(q*.05)*.3+n2(q*vec2(.5,.09))*.2; c=c*(.978+.036*f)*(1.+R*mix(.20,.075,step(.3,c.g)))+(h(q)-.5)*.012;
    // the light falls on the paper too: warm near the pointer, a little darker far away
    vec2 d=(lp-vec2(u.x,1.-u.y))*vec2(res.x/res.y,1.); float r=dot(d,d), l=dot(c,vec3(.33)); c*=mix(1.,.955+.06*exp(-r*2.2),on*step(.3,l)); return c+vec3(.085,.05,.018)*exp(-r*5.5)*on*mix(1.,.34,step(.3,l)); }
  // one coat of strokes: x = how much paint is here, y = how close to the wet edge, z = bristle
  vec3 coat(float k,vec2 q){ if(k<=.0) return vec3(0.); float qy=clamp(q.y,.001,.999)*.5; vec2 s=vec2(texture(K,vec2(q.x,qy)).r,texture(K,vec2(q.x,qy+.5)).r); float f=k*(1.16+soft*2.)-.08-soft, T=s.r+(s.g-.5)*.07+(n2(gl_FragCoord.xy*.42)+n2(gl_FragCoord.xy*.13)-1.)*.022, w=max(soft,min(fwidth(T)*.7,.2)*smoothstep(0.,.12,k)*smoothstep(1.,.88,k)); return vec3(smoothstep(f+w,f-w,T),smoothstep(f-.17-soft,f,T),s.g); }
  void main(){
    vec2 v=vec2(u.x,1.-u.y); if(rev<1.||wash>0.||have<.5) relief(); vec3 back=paper(p0);
    if(have<.5||rev<=0.){ o=vec4(mix(back,paper(p1),step(1.,wash)),1.); return; }
    vec2 q=(v-.5)*sc+foc, qf=q-par*.017, qb=q-par*.004;
    vec3 m=texture(M,qf).rgb, k=texture(M,qb).rgb;
    vec3 c=mix(texture(A,qb).rgb,texture(B,qb).rgb,smoothstep(.02,.4,k.b)); float fg=smoothstep(.12,.88,m.r), word=0.; { vec2 a=abs(qb), ou=abs(qb-.5)-.5; float ot=smoothstep(-.004,.004,max(ou.x,ou.y)); if(ot>0.){ fg*=1.-ot; c=mix(c,texture(B,min(a,2.-a)).rgb,ot); } } c=mix(c,texture(A,qf).rgb,fg);
    // the title: each letter rises, and the people in front cover it
    if(ta>0.&&ta<2.){ vec2 w=(v-tb.xy)/tb.zw+.5; float e=smoothstep(0.,1.,ta*1.9-w.x*.9), z=smoothstep(0.,1.,(ta-1.)*1.9-w.x*.9); w.y+=z*.42-(1.-e)*.62; vec2 i=step(0.,w)*step(w,vec2(1.)); word=texture(T,w).a*i.x*i.y*e*(1.-z)*(1.-fg); }
    // the moving light
    vec2 e=vec2(5./1024.,0.); vec2 g=vec2(texture(M,qf+e.xy).g-texture(M,qf-e.xy).g,texture(M,qf+e.yx).g-texture(M,qf-e.yx).g);
    vec3 N=normalize(vec3(-g*3.4,1.)); float asp=res.x/res.y; vec2 d=(lp-v)*vec2(asp,1.); float r=length(d); vec3 L=normalize(vec3(d,.34));
    float dif=max(dot(N,L),0.)*1.15, fall=1./(1.+r*r*4.2); float lum=dot(c,vec3(.3,.59,.11));
    c=pow(c,vec3(2.1)); vec3 warm=vec3(1.18,.98,.74); c*=amb+lit*on*dif*fall*warm; c+=vec3(.5,.26,.08)*exp(-r*r*16.)*.055*on*lit;
    c=c/(1.+max(max(c.r,max(c.g,c.b))-.72,0.)*.55); c=pow(c,vec3(1./2.1));
    // the changed picture, when the scroll has woken it
    if(hm>0.){ vec4 hh=texture(H,u); c=mix(c,hh.rgb,hm); word*=mix(1.,hh.a,hm); }
    // calm places for the words
    float low=smoothstep(.62,0.,u.y), left=smoothstep(.34,0.,u.x), top=smoothstep(.86,1.,u.y); c*=1.-.46*low*low; c*=1.-.3*left*left; c*=1.-.3*top;
    if(veil>0.){ vec2 e2=res.x>res.y?(vec2(u.x,u.y)-vec2(.36,.17))/vec2(.62,.42):(vec2(u.x,u.y)-vec2(.5,.2))/vec2(1.,.36); c*=1.-.66*veil*smoothstep(1.,.12,length(e2)); }
    if(word>0.){ float sh2=1.-.55*smoothstep(.05,.9,textureLod(M,qf,4.6).r); c=mix(c,mix(c*ink*1.25,ink*(.80+.34*on*fall)*mix(1.,sh2,step(.4,ink.r)),.86),word); }
    c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.026;
    vec2 kq=vec2(.5+(u.x-.5)*min(1.,asp/1.78),u.y);
    if(fade>.5){ c=mix(back,c,smoothstep(.0,1.,rev)); c=mix(c,paper(p1),smoothstep(0.,1.,wash)); o=vec4(c,1.); return; }
    vec3 a=coat(rev,kq); if(rev>=1.) a=vec3(1.,0.,.5); vec3 wet=c*(1.+a.y*(a.z-.45)*1.1)+a.y*.05; c=mix(back,wet,a.x);
    if(wash>0.){ vec3 b=coat(wash,kq); vec3 pp=paper(p1); if(wash>=1.) b=vec3(1.,0.,.5); pp*=1.+b.y*(b.z-.5)*.2; c=mix(c,pp,b.x); }
    o=vec4(c,1.); }`;
  let U = {}, prog;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error('SHADER', gl.getShaderInfoLog(x)); S.ok = false; } return x; };
  if (gl) {
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    ['A', 'B', 'M', 'K', 'res', 'foc', 'sc', 'par', 'lp', 'at', 'rev', 'wash', 't', 'amb', 'lit', 'on', 'have', 'fade', 'soft', 'veil', 'p0', 'p1', 'T', 'tb', 'ta', 'ink', 'hm'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); }); ['A', 'B', 'M', 'K', 'T', 'H'].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(prog, n), i)); gl.bindAttribLocation(prog, 0, 'p');
  }
  // fetched as a blob, so the decoding does not hold up the scroll; a plain image is the spare way
  const load = async (src) => { try { return await createImageBitmap(await (await fetch(src)).blob()); } catch (e) { const im = new Image(); im.src = src; await im.decode(); return im; } };
  S.fail = () => { if (!S.ok && S.failed) return; S.ok = false; S.failed = true; if (S.onfail) S.onfail(); };
  const texOf = (im) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
  // pictures arrive when they are near, and leave memory when they are far
  S.need = (n) => { if (!gl || !n) return Promise.resolve(); if (S.fuse && S.ok) S.fuse.need(n); if (S.tex[n]) return S.tex[n].wait; const e = S.tex[n] = {}; e.wait = Promise.all([...['', '-b', '-m'].map((x) => load(`art/${n}${x}.webp`)), ...(PIC[n].k ? [load(`art/k-${PIC[n].k}.webp`)] : [])]).then((l) => { if (S.tex[n] !== e) return; e.t = l.map(texOf); l.forEach((i) => i.close && i.close()); S.dirty = true; }).catch((x) => { console.warn('picture', n, x); e.bad = (e.bad || 0) + 1; if (x && x.name === 'SecurityError') S.fail(); }); return e.wait; };
  S.keep = (l) => { if (S.fuse) S.fuse.keep(l); Object.keys(S.tex).forEach((n) => { if (!l.includes(n) && S.tex[n].t) { S.tex[n].t.forEach((x) => gl.deleteTexture(x)); if (S.tex[n].w) gl.deleteTexture(S.tex[n].w); delete S.tex[n]; } }); };
  S.strokes = gl ? load('art/strokes.webp').then((im) => { S.K = texOf(im); S.dirty = true; }).catch(() => {}) : Promise.resolve();
  // the title as a picture, in the type of the page
  S.deep = (n) => { const w = PIC[n].w; return !!(gl && S.ok && w && w[S.W / S.H < .9 ? 2 : 1]); };
  const word = (n) => { const w = PIC[n].w, e = S.tex[n]; if (!w || e.w || !S.fonts) return; const c = document.createElement('canvas'), g = c.getContext('2d'), F = "700 400px 'Schibsted Grotesk', Helvetica, Arial, sans-serif"; g.font = F; const sp = 400 * -.058, ws = [...w[0]].map((l, i, l2) => g.measureText(l2.slice(0, i + 1).join('')).width - (i ? g.measureText(l2.slice(0, i).join('')).width : 0) + sp), tw = ws.reduce((a, x) => a + x, 0) - sp; c.width = Math.ceil(tw + 24); c.height = /[gp]/.test(w[0]) ? 420 : 330; g.font = F; g.fillStyle = '#fff'; let x = 6; [...w[0]].forEach((l, i) => { g.fillText(l, x, 306); x += ws[i]; }); e.w = texOf(c); e.wa = c.height / c.width; };
  S.fit = () => { S.W = innerWidth; const lv = document.getElementById('live'), two = lv ? [cv, lv] : [cv]; two.forEach((c) => { c.style.height = ''; }); if (cv.clientHeight > innerHeight * 1.4) two.forEach((c) => { c.style.height = innerHeight + 'px'; }); S.H = cv.clientHeight || innerHeight; const small = S.W < 800 || matchMedia('(pointer: coarse)').matches; S.dpr = Math.min(devicePixelRatio || 1, S.cap || (small ? 1.5 : 1.75)); cv.width = Math.round(S.W * S.dpr); cv.height = Math.round(S.H * S.dpr); if (gl) gl.viewport(0, 0, cv.width, cv.height); S.dirty = true; };
  // the same sums as in the shader, so that other drawings can stick to the picture
  const mix = (a, b, k) => a + (b - a) * k;
  const view = (n) => { const own = S.fuse && S.fuse.DEF[n] && S.fuse.DEF[n].view; const ov = own && own(S.fz); if (ov) return ov; const P = PIC[n], A = S.W / S.H, tall = A < .9, D = S.fuse && S.fuse.DEF[n], fz = D ? S.fz * S.fz * (3 - 2 * S.fz) : 0, z = mix(P.z * (1 + S.push), D ? (tall ? D.zm : D.z) * (1 + S.push * .5) : 1, fz), sc = A > P.a ? [1 / z, P.a / A / z] : [A / P.a / z, 1 / z], f0 = tall ? P.m : P.f, f1 = tall ? P.n : P.g, foc = [0, 1].map((i) => { const lo = sc[i] / 2 + .012, hi = 1 - lo, q = (v) => Math.max(lo, Math.min(hi, v)), a = q(f0[i]); const b = a + (q(f1[i]) - a) * S.pan; return D ? mix(b, q((tall ? D.m : D.f)[i]), fz) : b; }); return { sc, foc }; };
  S.view = view; S.at = (n, x, y, depth = 1) => { const { sc, foc } = view(n), k = depth ? .017 : .004; return [((x + S.par.x * k - foc[0]) / sc[0] + .5) * S.W, ((y + S.par.y * k - foc[1]) / sc[1] + .5) * S.H]; };
  S.unit = (n) => S.W / view(n).sc[0];
  S.draw = (dt) => {
    S.t += dt * .75; const n = S.now, e = S.tex[n], P = PIC[n], L = S.light;
    if (P) { const spot = S.homeAt; const idle = performance.now() - (S.moved || -1e9) > 5200; if (idle && spot) { L.tx = spot[0]; L.ty = spot[1]; } else if (idle && !S.calm && (S.rev > 0 && S.wash < 1)) { const h = S.at(n, P.home[0] + Math.sin(S.t * .43) * .09, P.home[1] + Math.sin(S.t * .61 + 1) * .05); L.tx = h[0] / S.W; L.ty = h[1] / S.H; } else if (idle && S.calm) { const h = S.at(n, ...P.home); L.tx = h[0] / S.W; L.ty = h[1] / S.H; } }
    const k = 1 - Math.exp(-dt * 5.5); L.x += (L.tx - L.x) * k; L.y += (L.ty - L.y) * k; const px = (L.x - .5) * (S.soft ? -.8 : -1.3), py = (L.y - .5) * (S.soft ? -.5 : -.85); S.par.x += (px - S.par.x) * k; S.par.y += (py - S.par.y) * k;
    { const want = S.fuse && S.fuse.DEF[n] && S.fuse.DEF[n].t ? S.fg : 0; if (S.fn !== n) { S.fn = n; S.fz = want; } S.fz += (want - S.fz) * (S.calm ? 1 : 1 - Math.exp(-dt * 3.4)); if (Math.abs(want - S.fz) < .0015) S.fz = want; const h1 = S.fuse && S.fuse.DEF[n] && S.fuse.DEF[n].t ? 1 : 0; if (S.hn !== n) { S.hn = n; S.hz = h1; } S.hz = S.calm || !h1 ? h1 : Math.min(1, S.hz + dt / 1.6); }
    if (!gl || !S.ok || S.hold) { S.dirty = true; return; } const live = S.rev > 0 && S.wash < 1 && e && e.t; const mv = Math.abs(L.x - (S.lx || 0)) + Math.abs(L.y - (S.ly || 0)) > .0015; if (!live && !S.dirty && !mv) return; S.dirty = false; S.lx = L.x; S.ly = L.y; const hm = live && S.fuse && S.wash < 1 ? S.fuse.draw(n, dt) : 0; gl.useProgram(prog); gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(U.hm, hm);
    if (S.was !== n) { S.was = n; S.ta = 0; } S.ta = S.ta || 0; if (S.word && e && e.w) S.ta += S.calm ? 1 - S.ta : Math.sign(1 - S.ta) * Math.min(Math.abs(1 - S.ta), dt / 1.25); else if (S.ta >= 1) S.ta = Math.min(2, S.ta + dt / .8); else S.ta = Math.max(0, S.ta - dt / .5);
    if (live && S.deep(n)) { word(n); if (e.w) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, e.w); const tall = S.W / S.H < .9, flat = S.W / S.H > 1.9, [cx, y0, w0] = P.w[tall ? 2 : 1], cy = y0 + (flat ? .04 : 0), w = flat ? Math.min(w0, 2 * (cy - .03) / (e.wa * S.W / S.H)) : w0, v = view(n), p = S.pan; S.pan = 0; const v0 = view(n); S.pan = p; gl.uniform4f(U.tb, cx - S.par.x * .004 / v.sc[0], cy + .5 * (v0.foc[1] - v.foc[1]) / v.sc[1] - S.par.y * .004 / v.sc[1], w, w * e.wa * S.W / S.H); gl.uniform3f(U.ink, ...P.w[3]); } }
    gl.uniform1f(U.ta, live && e.w && S.deep(n) ? S.ta : 0);
    if (live) { [gl.TEXTURE0, gl.TEXTURE1, gl.TEXTURE2].forEach((x, i) => { gl.activeTexture(x); gl.bindTexture(gl.TEXTURE_2D, e.t[i]); }); if (e.t[3] || S.K) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, e.t[3] || S.K); } const { sc, foc } = view(n); gl.uniform2f(U.sc, ...sc); gl.uniform2f(U.foc, ...foc); gl.uniform1f(U.amb, P.amb); gl.uniform1f(U.lit, P.lit); }
    gl.uniform1f(U.have, live ? 1 : 0); gl.uniform1f(U.fade, S.calm || !(live && e.t[3] || S.K) ? 1 : 0); gl.uniform1f(U.soft, P && P.k === 'fog' ? .11 : .008); S.v = (S.v || 0) + ((S.veil || 0) - (S.v || 0)) * (1 - Math.exp(-dt * 2.6)); gl.uniform1f(U.veil, S.v); gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.par, S.par.x, S.par.y); gl.uniform2f(U.lp, L.x, L.y); gl.uniform2f(U.at, S.sy || 0, S.dpr); S.flash = (S.flash || 0) * Math.exp(-dt * 2.2); gl.uniform1f(U.on, L.on * (1 + S.flash * .7)); gl.uniform1f(U.rev, live ? S.rev : 0); gl.uniform1f(U.wash, S.rev > 0 ? S.wash : 0); gl.uniform1f(U.t, S.calm ? 0 : S.t); gl.uniform3f(U.p0, ...S.p0); gl.uniform3f(U.p1, ...S.p1); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.fail(); });
  return S;
})();
