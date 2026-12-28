/* Soap bubbles. One small shader draws every bubble into its own cell of a sheet, then the page puts the cells where they float.
   The colors come from the real thing: light that bounces off the front and the back of a very thin film of water. */
window.Soap = (() => {
  const VS = '#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
  const FS = `#version 300 es
precision highp float;
uniform vec2 org; uniform float size, time, seed, cut; uniform vec2 hole, lamp; uniform sampler2D pic; uniform float asp; out vec4 o;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float fb(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
vec3 film(float d, float c) { vec3 q = 6.2832 * 2. * 1.33 * d * c / vec3(640., 535., 455.); return .5 - .5 * cos(q); }
// a window with six panes, seen in a round mirror
float pane(vec2 r, float z, vec2 at, float s) { vec2 q = (r / (z + 1.25) - at) / s; q = mat2(.97, -.24, .24, .97) * q; q.x *= 1.25; vec2 e = smoothstep(vec2(1.), vec2(.90), abs(q)); vec2 b = smoothstep(vec2(.02), vec2(.075), abs(vec2(q.x, fract(q.y * 1.5 + .5) - .5))); return e.x * e.y * b.x * b.y; }
vec3 back(vec2 u) { u.y = 1. - u.y; return pow(texture(pic, clamp(vec2((u.x - .5) * asp + .5, u.y), .01, .99)).rgb, vec3(1.7)); }
void main() {
  vec2 p = (gl_FragCoord.xy - org) / size * 2. - 1.; p *= 1.06; float a = atan(p.y, p.x), w = 1. + .012 * sin(a * 2. + time * 2.3 + seed) + .007 * sin(a * 3. - time * 3.1 + seed * 2.); p /= w; float r2 = dot(p, p); if (r2 > 1.) { o = vec4(0.); return; }
  float e = 1., lip = 0.; if (cut > 0.) { float q = length(p - hole) + .10 * n2(vec2(atan(p.y - hole.y, p.x - hole.x) * 3., seed)); if (q < cut) { o = vec4(0.); return; } lip = smoothstep(.10, 0., q - cut); e = 1. - .6 * cut / 2.; }
  float z = sqrt(1. - r2); vec3 n = vec3(p, z); float fr = pow(1. - z, 2.6), px = fwidth(sqrt(r2)), edge = smoothstep(1., 1. - px * 2., sqrt(r2));
  // the water runs down, so the film is thin on top. Small winds stir it
  vec2 q = p * 1.5 + vec2(seed, -time * .05); float s = fb(q + 1.8 * vec2(fb(q + time * .07), fb(q + 7. - time * .06))); float d = 250. + 330. * (.5 - .5 * p.y) + 420. * (s - .45);
  vec3 f = film(d, sqrt(1. - (1. - z * z) / 1.77)); f = mix(vec3(dot(f, vec3(.33))), f, .92);
  vec3 r1 = vec3(2. * z * p, 2. * z * z - 1.), rb = vec3(-r1.xy, r1.z);
  vec2 W = vec2(-.40, .42) + lamp * .12; float w1 = pane(r1.xy, r1.z, W, .24), w2 = pane(rb.xy, rb.z, W, .24);
  vec3 c = back(.5 + p * (.40 + .16 * r2)) * (.30 + .55 * r2) * (.75 + .5 * f) + back(.5 - p * .46) * .10;
  c += f * (.05 + .95 * fr) * vec3(1., .97, 1.02) + pow(1. - z, 7.) * .35; c += w1 * (.55 + .6 * f) * vec3(1., .95, .86) * .8 + w2 * (.35 + .6 * f) * vec3(1., .93, .84) * .22;
  float hot = exp(-dot(p - normalize(lamp + .001) * .74, p - normalize(lamp + .001) * .74) * 60.); c += hot * vec3(1., .66, .36) * .8; c += lip * (f + .5) * .9;
  c = 1. - exp(-c * 1.5); float al = max(max(c.r, max(c.g, c.b)), .10 + .25 * fr); o = vec4(c, al) * edge * e; // never brighter than its own cover, so that every browser puts it down in the same way
}`;
  let gl = null, bad = false, U = {}, cell = 256, cv = null, made = 0; const tex = new Map();
  const build = () => {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) { bad = true; return; }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(x)); bad = true; } return x; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (bad || !gl.getProgramParameter(P, gl.LINK_STATUS)) { bad = true; return; } gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); ['org', 'size', 'time', 'seed', 'cut', 'hole', 'lamp', 'pic', 'asp'].forEach((n) => { U[n] = gl.getUniformLocation(P, n); });
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); bad = true; });
  };
  const load = (im) => { let t = tex.get(im); if (t !== undefined) return t; try { return fill(im, im); } catch (e) { tex.set(im, null); fetch(im.src).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((b) => fill(im, b)).catch(() => { bad = true; }); return null; } };
  const fill = (key, im) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); tex.set(key, t); return t; };
  return {
    // list: x, y, r, t, seed, im (a loaded picture), cut (0 whole, 2 gone), hole [x, y], a (how clear). Gives false if the page has to draw them another way, also when a browser does not let the pictures in
    draw(g, list, L) { try { return this.put(g, list, L); } catch (e) { bad = true; console.warn('bubbles', e); return false; } },
    put(g, list, L) {
      if (bad) return false; if (!gl) { build(); if (bad) return false; } const S = list.filter((b) => b.im && (b.im.naturalWidth || b.im.width) && b.r > 2 && load(b.im)).slice(0, 16); if (!S.length) return !list.length;
      const big = S.reduce((m, b) => Math.max(m, b.r), 0) * 2.12 * Math.min(devicePixelRatio || 1, 2), want = Math.max(cell, big > 300 ? 384 : 256); if (want !== cell || !made) { cell = want; cv.width = cv.height = cell * 4; made = 1; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0);
      S.forEach((b, i) => { const x = i % 4 * cell, y = (3 - (i >> 2)) * cell; gl.viewport(x, y, cell, cell); gl.bindTexture(gl.TEXTURE_2D, load(b.im)); gl.uniform1i(U.pic, 0); gl.uniform2f(U.org, x, y); gl.uniform1f(U.size, cell); gl.uniform1f(U.time, b.t); gl.uniform1f(U.seed, b.seed); gl.uniform1f(U.cut, b.cut || 0); gl.uniform2f(U.hole, ...(b.hole || [0, 0])); gl.uniform1f(U.asp, (b.im.naturalHeight || b.im.height) / (b.im.naturalWidth || b.im.width)); const dx = L.x - b.x, dy = b.y - L.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200); gl.uniform2f(U.lamp, dx / d * k, dy / d * k); gl.drawArrays(gl.TRIANGLES, 0, 3); });
      S.forEach((b, i) => { const R = b.r * 1.06; g.globalAlpha = b.a === undefined ? 1 : b.a; g.drawImage(cv, i % 4 * cell, (i >> 2) * cell, cell, cell, b.x - R, b.y - R, R * 2, R * 2); }); g.globalAlpha = 1; return true;
    },
    _: { VS, FS },
  };
})();
