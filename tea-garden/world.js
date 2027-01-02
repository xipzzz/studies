// Puts the scene together. No page code here, so the same file also runs in the test renderer.
import { SHOTS, near as nearShot, shotAt, hold, isTall, fovFor, lensAt, shiftLens } from './stops.js';
import * as THREE from './vendor/three.module.min.js';
import { unpack, undelta, gridSampler, noiseTexture, tex, U, lerp, clamp, smooth } from './shared.js';
import { ground } from './ground.js';
import { sky } from './sky.js';
import { tea, rows, trees } from './plants.js';
import { centre, FLOOR } from './centre.js';
import { folk } from './folk.js';
import { life } from './life.js';
import { createPost } from './post.js';
import { createPick } from './pick.js';
import { photoSet, nearPlant } from './imp.js';
import NEAR from './near.js';

const C = (r, g, b, k = 1) => [r * k, g * k, b * k];
// Sun positions are the real ones for this spot on 1 January.
export const LIGHTS = {
  morning: { az: 120.5, el: 31, sun: C(1, .82, .58, 6.2), sky: C(.46, .55, .69, 3.1), gnd: C(.22, .2, .12, .9), fog: C(.58, .68, .78, .95), fogSun: C(1, .8, .54, 1.35), zen: C(.12, .27, .56, 1.1), hor: C(.74, .78, .78), cloud: C(1, .9, .78, 1.15), haze: .00032, mist: .0072, mistH: 1471, mistK: 10, cl: .42, expo: 1.12, lamp: .14, shade: [.25, 0], stars: 0, vis: [1, 0, 0, 0], sat: 1.02, cont: .3 },
  noon: { az: 164, el: 61, sun: C(1, .92, .76, 5.8), sky: C(.48, .57, .69, 3.5), gnd: C(.3, .29, .18, 1.9), fog: C(.54, .68, .84, .9), fogSun: C(.8, .84, .86), zen: C(.09, .26, .64), hor: C(.58, .74, .9), cloud: C(1, 1, 1, 1.25), haze: .00023, mist: .0016, mistH: 1470, mistK: 14, cl: .66, expo: 1.08, lamp: .2, shade: [.18, .16], stars: 0, vis: [0, 1, 0, 0], sat: 1., cont: .3 },
  evening: { az: 243, el: 21, sun: C(1, .6, .29, 6.6), sky: C(.42, .5, .66, 2.95), gnd: C(.25, .2, .12, 1.05), fog: C(.5, .53, .58, .85), fogSun: C(1, .66, .36, 1.05), zen: C(.09, .24, .5, 1.05), hor: C(.86, .72, .56, .95), cloud: C(1, .76, .55, 1.15), haze: .00023, mist: .005, mistH: 1471, mistK: 12, cl: .55, expo: 1.02, lamp: .5, shade: [0, .25], stars: 0, vis: [0, 0, 1, 0], sat: .97, cont: .34 },
  night: { az: 300, el: 38, sun: C(.58, .72, 1, .95), sky: C(.18, .27, .46, .33), gnd: C(.06, .08, .09, .5), fog: C(.05, .085, .15, .62), fogSun: C(.12, .18, .28, .7), zen: C(.006, .012, .03), hor: C(.04, .062, .1), cloud: C(.06, .085, .14), haze: .0003, mist: .0105, mistH: 1472, mistK: 12, cl: .3, expo: 1.75, lamp: 1, shade: [0, .1], stars: 1, vis: [0, 0, 0, 1], sat: .74, cont: .26 },
};
export const ORDER = ['morning', 'noon', 'evening', 'night'];

// The walk. t = scroll 0..1. y is metres above the ground unless abs is set.
const WALK = [ // pt and lt are used instead on a tall phone screen
  { t: 0, p: [56, -112, 1510.5], abs: 1, l: [-4, -28, 1510], pt: [44, -116, 1509], lt: [12, -34, 1514] },
  { t: .07, p: [6, -136, 1511], abs: 1, l: [-8, -18, 1512] },
  { t: .17, p: [-38, -84, 1489], abs: 1, l: [-7, -18, 1504.5], pt: [-31, -92, 1488.5], lt: [-.5, -30, 1505] },
  { t: .2, p: [-78, -52, 1484.5], abs: 1, l: [-26, 0, 1503] },
  { t: .24, p: [-122, -14, 1490.5], abs: 1, l: [-56, 12, 1501.5] },
  { t: .3, p: [-89, 13.4, 2.1], l: [-54, 14, 1503.6] },
  { t: .37, p: [-65, 25.1, 2.5], l: [-36, 4, 1507.5] },
  { t: .43, p: [-46, 15.6, 2.5], l: [-24, -12, 1510.4] },
  { t: .5, p: [-30.5, -4, 2.5], l: [-8, -24, 1512] },
  { t: .545, p: [-18, -8, 2.7], l: [0, -12, 1512] },
  { t: .585, p: [-9.2, -7.8, 1511.9], abs: 1, l: [6.5, 26, 1511.7], lt: [1.6, 26, 1512] },
  { t: .645, p: [-5.4, -11.4, 2.45], l: [3, -14, 1511.9] },
  { t: .69, p: [2.9, -13.6, FLOOR + 1.68], abs: 1, l: [3.6, -44, 1511.3] },
  { t: .75, p: [3.5, -31, FLOOR + 1.68], abs: 1, l: [2.4, -70, 1510.2] },
  { t: .8, p: [4.9, -43.2, FLOOR + 1.78], abs: 1, l: [14, -140, 1499.5], pt: [5.4, -41.6, FLOOR + 1.75], lt: [10, -140, 1501] },
  // a = where to look as compass angles, so the slow turn back to the building never looks straight down
  { t: .83, p: [6.5, -46.9, FLOOR + 1.85], abs: 1, a: [190, -4] },
  { t: .86, p: [9.5, -58, 1512.6], abs: 1, a: [225, -5] },
  { t: .89, p: [20, -72, 1511], abs: 1, a: [262, 1] },
  { t: .92, p: [32, -80, 1506], abs: 1, a: [290, 8], pt: [38, -88, 1507] },
  { t: .955, p: [44, -76, 1499], abs: 1, l: [5, -37.5, 1518.5], pt: [56, -92, 1500], lt: [11, -38, 1517.5] },
  { t: 1, p: [47, -70, 1497], abs: 1, l: [6, -37, 1519], pt: [60, -88, 1499], lt: [11, -38, 1517.5] },
];

// The history part, after the walk: one slow look at the same hill while the years pass. pt and lt are for a tall phone screen
const PAST = [{ p: [66, 1514, -124], l: [-2, 1508, -30], pt: [58, 1514, -130], lt: [10, 1514, -34] }, { p: [55, 1510.5, -111], l: [-4, 1510, -28], pt: [44, 1509, -116], lt: [12, 1514, -34] }];
// the stop of 2007: where you stand while the centre goes up, at the start and at the end
export const SITE = { p: [[-30, 1515.5, -67], [-28, 1514.5, -65]], l: [[7.6, 1507.2, -33], [7.6, 1507.5, -34]], v: 46, pt: [[-33, 1517, -79], [-32, 1516, -77]], lt: [[-2.5, 1508.5, -33], [-1, 1508.9, -33.5]], vt: 60 };
// how far the land is cleared at each moment: forest, 1929, 1930s, war years, 1950s, 1966, 2007
// between 1966 and 2007 the camera turns round the hill: where the turn starts and ends
export const TURN = 5.07, TURNED = 5.62;
const TREE = [.40, .47, .55, .66, .78, .89, 1]; // how big the old tree is at each stop of the history part
const CLEARED = [-.2, .27, .5, .36, .7, 1.22, 1.22];

export async function createWorld(renderer, data, opt = {}) {
  const q = { seg: 8, rings: 3, cards: 190, cards2: 34, shoots: 120, leafR: 12, cardR: 30, cardR2: 85, bushR: 170, treeR: 190, quality: 1, shadow: 2048, shadow2: 2048, ...opt };
  const d = { ...data, ...q, renderer, bushR: { value: new THREE.Vector4(q.bushR, 0, 0, 0) }, eye: { value: new THREE.Vector3() } }, step = opt.onStep || (async () => {});
  { const sm = d.lite ? '-s' : '', got = {}; for (const n of ['tea', 'plants', 'forest']) for (const k of 'abc') got[`${n}-${k}${sm}`] = 0; for (const n of ['gravel-c', 'gravel-n', 'grass-c', 'grass-n']) got[`g-${n}${sm}`] = 0; for (const n of ['small', 'long', 'round', 'needle', 'cypress']) got['sprig-' + n] = 0; for (const n in got) got[n] = opt.img(n); d.img = n => got[n]; d.load = opt.img; }
  const M = 768, inter = (planes, n, c, last = 255) => { const o = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { for (let k = 0; k < c; k++) o[i * 4 + k] = planes[k * n * n + i]; if (c < 4) o[i * 4 + 3] = last; } return o; };
  const [hn, hm, hf, ph, near, vis, skyo, cov] = await Promise.all([unpack(data.hn, Int16Array), unpack(data.hm, Int16Array), unpack(data.hf, Int16Array), unpack(data.phase, Int16Array), unpack(data.near), unpack(data.vis), unpack(data.sky), unpack(data.cov)]);
  d.hn = undelta(hn, 257, 1 / 50, data.base); d.hm = undelta(hm, 257, 1 / 20, data.base); d.hf = undelta(hf, 193, 1 / 5, data.base);
  const pf = undelta(ph, M, 1 / 64); d.phase = new Uint16Array(M * M); for (let i = 0; i < M * M; i++) d.phase[i] = THREE.DataUtils.toHalfFloat(pf[i]);
  d.near = inter(near, M, 4); d.cov = inter(cov, 512, 3);
  for (const [k, T] of [['bx', Uint16Array], ['bz', Uint16Array], ['ba', Uint8Array], ['bs', Uint8Array], ['tx', Uint16Array], ['tz', Uint16Array], ['fx', Uint16Array], ['fz', Uint16Array], ['fa', Uint8Array], ['ft', Uint8Array]]) d[k] = await unpack(data[k], T);
  await step(.3);
  const hN = gridSampler(d.hn, 257, 384), hM = gridSampler(d.hm, 257, 1536), hF = gridSampler(d.hf, 193, 9216);
  const height = (x, z) => { const r = Math.max(Math.abs(x), Math.abs(z)); return r < 384 ? hN(x, z) : r < 1536 ? hM(x, z) : hF(x, z); };
  const line = WALK.map(k => k.p); d.clear = (x, z) => { for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], vx = b[0] - a[0], vz = b[1] - a[1], t = clamp(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz + .01)); if (Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t) < 19) return true; } const u = (x + 95) * .58 + (z + 118) * .81, v = -(x + 95) * .81 + (z + 118) * .58; return (u > -5 && u < 120 && Math.abs(v) < 10 + u * .5) || (x > -60 && x < 75 && z > -150 && z < -30); };
  d.walkLine = line; d.pastLine = [0, .5, 1].flatMap(t => [['p', 'l'], ['pt', 'lt']].map(([a, b]) => { const p = [0, 2].map(i => lerp(PAST[0][a][i], PAST[1][a][i], t)), l = [0, 2].map(i => lerp(PAST[0][b][i], PAST[1][b][i], t)), h = Math.hypot(l[0] - p[0], l[1] - p[1]); return [...p, (l[0] - p[0]) / h, (l[1] - p[1]) / h]; })); d.onStairs = (x, z) => d.nearStairs(x, z, 1.6); d.nearStairs = (x, z, w) => { for (let i = 0; i < data.steps.length - 1; i++) { const a = data.steps[i], b = data.steps[i + 1], vx = b[0] - a[0], vz = b[1] - a[1], t = clamp(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz)); if (Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t) < w) return true; } return false; };
  U.noiseT.value = noiseTexture(); U.visT.value = tex(inter(vis, 512, 4), 512, 512, THREE.RGBAFormat); U.skyT.value = tex(skyo, 512, 512, THREE.RedFormat); await step(.4);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .12, 16000), parts = {};
  const add = async (k, f, s) => { if (q.only && !q.only.includes(k)) return; parts[k] = f(); scene.add(parts[k]); await step(s); };
  d.pickers = { value: Array.from({ length: 8 }, () => new THREE.Vector3(1e4, 1e4, 0)) }; d.teaPh = await photoSet(d, 'tea'); d.teaNear = await nearPlant(NEAR.tea, 8); d.teaMid = await nearPlant(NEAR.teaMid); d.plantPh = await photoSet(d, 'plants'); d.near2 = {}; for (const k of ['broad', 'fern', 'red', 'yellow']) d.near2[k] = await nearPlant(NEAR[k]); d.forestPh = await photoSet(d, 'forest'); d.treeSizes = NEAR.sizes; { const T = async n => { const t = await d.img('g-' + n + (d.lite ? '-s' : '')); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = d.lite ? 2 : 8; return { value: t }; }; d.gtiles = { gvC: await T('gravel-c'), gvN: await T('gravel-n'), gsC: await T('grass-c'), gsN: await T('grass-n'), gvM: { value: new THREE.Vector4(...NEAR.gravelMean, 1) }, gsM: { value: new THREE.Vector4(...NEAR.grassMean, 1) } }; } d.sprays = {}; for (const k of ['small', 'long', 'round', 'needle', 'cypress']) { const t = await d.img('sprig-' + k); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; d.sprays[k] = { value: t }; } d.topU = { value: null }; d.hgt = height; await add('ground', () => ground(d), .5); await add('sky', sky, .55); await add('tea', () => tea(d, height), .75); await add('rows', () => rows(d, height), .8); await add('centre', () => centre(d, height), .85); if (parts.centre && !q.nobody) { const who = (await (d.lite ? import('./people-s.js') : import('./people.js'))).default.who, mv = (await import('./moves.js')).default, g = await folk({ who, moves: mv }, parts.centre.userData, d, height); parts.people = g; scene.add(g); const u = g.userData; parts.life = life(parts.centre.userData, d, height, u.pm, u.pd, u.cups); scene.add(parts.life); } await add('trees', () => trees(d, height, renderer), 1);
  let works = null, bt = 1, turn = 1; /* turn: how far the camera has gone from the view of 1966 (0) to the building site (1) */ const openWorks = () => openWorks.p ??= import('./works.js').then(m => m.createWorks(d, height, parts.centre)).then(k => { scene.add(k.grp); k.grp.traverse(o => { if (o.isMesh && o.userData.caster) list.push(o); }); return works = k; });
  const pick = await createPick(); scene.add(pick.mesh); let last = 0;
  const post = q.raw ? null : createPost(renderer, cam, d.lite ? { ao: 6, steps: 8 } : { samples: opt.samples });
  // two shadow pictures: a sharp one that follows the camera and one for the whole garden
  const mk = (half, n) => { const c = new THREE.OrthographicCamera(-half * 1.42, half * 1.42, half * 1.42, -half * 1.42, 1, 760), t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, generateMipmaps: false }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.depthTexture.compareFunction = THREE.LessEqualCompare; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.LinearFilter; return { c, t, key: '' }; };
  const S1 = mk(30, q.shadow), S2 = mk(165, q.shadow2), SL = mk(30, q.shadow); U.shT.value = SL.t.depthTexture; U.sfT.value = S2.t.depthTexture; U.shC.value.w = 30; U.sfC.value.w = 165;
  const list = []; scene.traverse(o => { if (o.isMesh && o.userData.caster && o.userData.depth) list.push(o); });
  let tick = 0, treeAge = 1;
  function shoot(S, x, z, M, C, tea, every) {
    const key = [x, z, treeAge].join() + U.sunDir.value.toArray().map(v => v.toFixed(3)) + U.grow.value.toFixed(1) + (bt < 1 ? bt.toFixed(3) : ''); if (key === S.key || !list.length) return; if (S.key && tick - S.at < every) return; S.key = key; S.at = tick;
    const c = new THREE.Vector3(x, height(x, z) + 2, z), sc = S.c; sc.position.copy(c).addScaledVector(U.sunDir.value, 380); sc.lookAt(c); sc.updateMatrixWorld(); sc.updateProjectionMatrix(); d.eye.value.copy(c);
    M.value.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse); C.value.set(c.x, c.y, c.z, C.value.w); U.shOn.value = 0;
    const old = list.map(o => [o.material, o.visible]), hid = []; scene.traverse(o => { if (o.isMesh && !list.includes(o) && o.visible) { o.visible = false; hid.push(o); } }); list.forEach(o => { o.material = o.userData.depth; o.visible = tea || !o.userData.tea; });
    const sh = [U.shT.value, U.sfT.value]; U.shT.value = U.sfT.value = null; renderer.setRenderTarget(S.t); renderer.clear(); renderer.render(scene, sc); renderer.setRenderTarget(null); [U.shT.value, U.sfT.value] = sh; list.forEach((o, i) => { o.material = old[i][0]; o.visible = old[i][1]; }); hid.forEach(o => o.visible = true); U.shOn.value = 1;
  }
  // people and fans move, so their shade is drawn fresh over a copy of the still shade
  const twins = [], LS = new THREE.Scene(); LS.matrixWorldAutoUpdate = false; scene.traverse(o => { if (o.isMesh && o.userData.live) { const t = new THREE.Mesh(o.geometry, o.userData.depth); t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.frustumCulled = o.frustumCulled; LS.add(t); twins.push([o, t]); } });
  const gl = renderer.getContext(), fb = t => renderer.properties.get(t).__webglFramebuffer;
  let tested = 0, dead = 0; function liveShade() { if (!S1.key || dead) return; if (!fb(SL.t)) { renderer.setRenderTarget(SL.t); renderer.clear(); } if (q.liveEvery && tick % q.liveEvery && S1.at !== tick) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(S1.t)); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(SL.t)); gl.blitFramebuffer(0, 0, q.shadow, q.shadow, 0, 0, q.shadow, q.shadow, gl.DEPTH_BUFFER_BIT, gl.NEAREST); if (!tested) { tested = 1; if (gl.getError()) { dead = 1; gl.bindFramebuffer(gl.FRAMEBUFFER, null); renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null); U.shT.value = S1.t.depthTexture; return; } } renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = U.shC.value; let n = 0; for (const [o, t] of twins) { const e = o.matrixWorld.elements; t.visible = o.visible && Math.max(Math.abs(e[12] - c.x), Math.abs(e[14] - c.z)) < 30; t.geometry = o.geometry; t.matrixWorld.copy(o.matrixWorld); n += t.visible; } if (!n) return; const a = renderer.autoClear, sh = [U.shT.value, U.sfT.value]; U.shT.value = U.sfT.value = null; renderer.autoClear = false; renderer.setRenderTarget(SL.t); renderer.render(LS, S1.c); renderer.setRenderTarget(null); renderer.autoClear = a; [U.shT.value, U.sfT.value] = sh; }
  const shadows = f => { tick++; shoot(S2, 0, -6, U.sfM, U.sfC, false, 5); shoot(S1, Math.round(f.x / 6) * 6, Math.round(f.z / 6) * 6, U.shM, U.shC, true, 2); liveShade(); };
  // the eye opens up a little on the shaded side of the hill
  let sh = [0, 0], ex = 1; const adapt = t => { const a = smooth(.17, .3, t) * (1 - .5 * smooth(.8, .9, t)); U.expo.value = ex * (1 + sh[0] * a + sh[1] * (1 - a)); };
  const mixC = (k, a, b, t) => U[k].value.setRGB(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
  function light(a, b = a, t = 0, mist = 1) {
    lit = [a, b, t, mist]; shut = (a === 'night' ? 1 - t : 0) + (b === 'night' ? t : 0);
    const A = LIGHTS[a], B = LIGHTS[b]; let da = ((B.az - A.az + 540) % 360) - 180; const az = (A.az + da * t) * Math.PI / 180, el = lerp(A.el, B.el, t) * Math.PI / 180; U.sunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    if (bt < 1 && inSite) { const e = smooth(.9, 1, bt), st = smooth(0, .05, bt) * (1 - e), ph = bt * 25.1, D = U.sunDir.value, a = Math.atan2(D.x, D.z) + .6 * Math.sin(ph) * st, y = clamp(Math.asin(D.y) + (.16 + .2 * Math.cos(ph + .6)) * st, .12, 1.25); D.set(Math.sin(a) * Math.cos(y), Math.sin(y), Math.cos(a) * Math.cos(y)); } U.race.value = (1 - bt) * 900;
    const dip = 1 - .6 * Math.sin(Math.PI * t) * (a === 'night' || b === 'night' ? 1 : .2);
    mixC('sunCol', A.sun.map(v => v * dip), B.sun.map(v => v * dip), t); mixC('skyCol', A.sky, B.sky, t); mixC('gndCol', A.gnd, B.gnd, t); mixC('fogCol', A.fog, B.fog, t); mixC('fogSun', A.fogSun, B.fogSun, t); mixC('zenith', A.zen, B.zen, t); mixC('horizon', A.hor, B.hor, t); mixC('cloudCol', A.cloud, B.cloud, t);
    for (const [u, k] of [['haze', 'haze'], ['mistH', 'mistH'], ['mistK', 'mistK'], ['cloudAmt', 'cl'], ['expo', 'expo'], ['lamp', 'lamp'], ['stars', 'stars']]) U[u].value = lerp(A[k], B[k], t);
    if (post) { post.grade.sat.value = lerp(A.sat, B.sat, t); post.grade.cont.value = lerp(A.cont, B.cont, t); } ex = U.expo.value; sh = [0, 1].map(i => lerp(A.shade[i], B.shade[i], t)); U.mistA.value = lerp(A.mist, B.mist, t) * mist; U.visMix.value.fromArray(A.vis.map((v, i) => lerp(v, B.vis[i], t)));
  }
  const v3 = a => new THREE.Vector3(a[0], a[2], a[1]), key = k => { const y = k.abs ? k.p[2] : height(k.p[0], k.p[1]) + k.p[2], p = new THREE.Vector3(k.p[0], y, k.p[1]), at = (q, [yw, pi]) => new THREE.Vector3(Math.sin(yw / 57.3) * Math.cos(pi / 57.3), Math.sin(pi / 57.3), Math.cos(yw / 57.3) * Math.cos(pi / 57.3)).multiplyScalar(56).add(q), l = k.a ? at(p, k.a) : v3(k.l); return { p, l, pt: k.pt ? v3(k.pt) : p, lt: k.lt ? v3(k.lt) : k.a && k.pt ? at(v3(k.pt), k.a) : l }; }, keys = WALK.map(key), ts = WALK.map(k => k.t);
  const spline = (w, i, t, o) => { const n = keys.length, g = j => keys[clamp(j, 0, n - 1)][w], T = j => ts[clamp(j, 0, n - 1)], h = T(i + 1) - T(i); for (const c of ['x', 'y', 'z']) { const p0 = g(i)[c], p1 = g(i + 1)[c], m = j => { const a = T(j) - T(j - 1), b = T(j + 1) - T(j); if (!a || !b) return 0; const u = (g(j)[c] - g(j - 1)[c]) / a, v = (g(j + 1)[c] - g(j)[c]) / b; return u * v <= 0 ? 0 : 2 * u * v / (u + v); }, t2 = t * t, t3 = t2 * t; o[c] = (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * h * m(i + 1); } return o; };
  let stand = { n: null, k: 0, on: 0 }; const tried = {};
  const look = new THREE.Vector3(), dir = new THREE.Vector3();
  function pose(t, yaw = 0, pitch = 0) {
    t = clamp(t); stand = hold(t); t = stand.t; adapt(t); let i = 0; while (i < ts.length - 2 && t > ts[i + 1]) i++; const u = (t - ts[i]) / (ts[i + 1] - ts[i]); const tall = lerp(smooth(1.1, .5, cam.aspect), isTall(cam.aspect) ? 1 : 0, stand.k); spline('p', i, u, cam.position); spline('l', i, u, look); if (tall > 0) { cam.position.lerp(spline('pt', i, u, dir), tall); look.lerp(spline('lt', i, u, dir), tall); }
    aimCam(tall, yaw * (1 - stand.k * .85), pitch * (1 - stand.k * .85), stand.n && stand.s[isTall(cam.aspect) ? 'tall' : 'wide'] ? stand : null, lensAt('walk', t, cam.aspect));
  }
  function aimCam(tall, yaw, pitch, st, lens) {
    cam.fov = lerp(46, 66, tall); if (st) cam.fov = lerp(cam.fov, fovFor(st.s[isTall(cam.aspect) ? 'tall' : 'wide'], cam.aspect, st.v || cam.fov), st.k); cam.updateProjectionMatrix(); if (lens) shiftLens(cam, lens);
    dir.subVectors(look, cam.position); const a = Math.atan2(dir.x, dir.z) + yaw, e = clamp(Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) + pitch, -1.2, 1.2); look.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).add(cam.position); cam.up.set(0, 1, 0); cam.lookAt(look); cam.updateMatrixWorld();
  }
  // e = which moment you are at, -1 is the end of the walk, 0 the forest, 6 the day the centre opened
  function history(e, yaw = 0, pitch = 0) {
    inSite = e > TURN; const on = e > -.5, was = U.built.value + U.past.value; treeAge = parts.trees.userData.age(!on || e >= 6 ? 1 : lerp(TREE[clamp(Math.floor(e), 0, 5)], TREE[clamp(Math.floor(e), 0, 5) + 1], clamp(e - clamp(Math.floor(e), 0, 5)))); if (!on) { U.past.value = 9; U.built.value = 1; U.wild.value = 0; } else { U.wild.value = smooth(1., .25, Math.abs(e - 3)); const i = clamp(Math.floor(e), 0, 5), k = smooth(.15, .85, clamp(e - i)); U.past.value = inSite ? 9 : lerp(CLEARED[i], CLEARED[i + 1], k); U.built.value = inSite ? 1 : 0; }
    const site = inSite && works && bt < .999;
    pick.mesh.visible = false; for (const k of ['centre', 'people', 'life']) if (parts[k]) parts[k].visible = U.built.value > .5 && !(inSite && bt < (works && k === 'centre' ? 0 : .962)); if (works) works.update(site ? bt : 1, U.time.value, shut > .5); U.pad.value = site ? smooth(.12, .2, bt) : 1; if (Math.abs(was - U.built.value - U.past.value) > .5) { S1.key = S2.key = ''; S1.at = S2.at = -99; } if (!on) return false;
    const u = clamp(Math.min(e, TURN) / 6), tall = smooth(1.1, .5, cam.aspect), from66 = (a, i) => lerp(PAST[0][a][i], PAST[1][a][i], TURN / 6); if (inSite) { const k = smooth(0, 1, bt), q = (a, b) => [0, 1, 2].map(i => lerp(a[i], b[i], k)), A = q(SITE.p[0], SITE.p[1]), L = q(SITE.l[0], SITE.l[1]), T = q(SITE.pt[0], SITE.pt[1]), S = q(SITE.lt[0], SITE.lt[1]); const go = Math.min(smooth(0, 1, turn), smooth(TURN, TURNED, e)); adapt(.3 * go); cam.position.fromArray(A).lerp(dir.fromArray(T), tall); look.fromArray(L).lerp(dir.fromArray(S), tall);
      if (go < 1) { const near = .4 * smooth(TURN, TURNED, e), P0 = [0, 1, 2].map(i => lerp(from66('p', i), from66('pt', i), tall)), L0 = [0, 1, 2].map(i => lerp(from66('l', i), from66('lt', i), tall)), C = [6, -36]; P0[0] = lerp(P0[0], L0[0], near); P0[1] += 3.2 * near / .4; P0[2] = lerp(P0[2], L0[2], near); L0[0] += 5 * near / .4; /* same direction as 1966, but closer, so the work is easy to see */ const X = P0[0] - C[0], Z = P0[2] - C[1], x = cam.position.x - C[0], z = cam.position.z - C[1]; let a0 = Math.atan2(X, Z), a1 = Math.atan2(x, z); if (a1 < a0) a1 += Math.PI * 2; const an = lerp(a0, a1, go), R = lerp(Math.hypot(X, Z), Math.hypot(x, z), go); cam.position.set(C[0] + Math.sin(an) * R, lerp(P0[1], cam.position.y, go) + 3 * Math.sin(Math.PI * go), C[1] + Math.cos(an) * R); look.set(lerp(L0[0], look.x, go), lerp(L0[1], look.y, go), lerp(L0[2], look.z, go)); } // the camera walks round the end of the hill, from the view of 1966 to the building site
      aimCam(tall, yaw, pitch, { s: { wide: { tv: 9, th: 9 }, tall: { tv: 9, th: 9 } }, k: 1, v: lerp(lerp(46, 66, tall), lerp(SITE.v, SITE.vt, tall), go) }, lensAt('past', lerp(5, 6, go), cam.aspect)); return true; } const g = (a, i) => lerp(lerp(PAST[0][a][i], PAST[1][a][i], u), lerp(PAST[0][a + 't'][i], PAST[1][a + 't'][i], u), tall); adapt(0); cam.position.set(g('p', 0), g('p', 1), g('p', 2)); look.set(g('l', 0), g('l', 1), g('l', 2)); aimCam(tall, yaw, pitch, null, lensAt('past', e, cam.aspect)); return true;
  }
  // the last part, from leaf to tea. f = moment: 0 the pickers on the hill, 1 to 8 inside the factory, which is loaded when needed and drawn in place of the hill
  let shut = 0, inSite = false, room = null, inRoom = false, lit = ['evening', 'evening', 0, 1];
  let asked; const openRoom = () => asked ??= import('./factory.js').then(m => m.createFactory(renderer, { img: opt.img, lite: d.lite, cam })).then(async r => { room = r; for (const k in tried) r.set(k, tried[k]); return r; });
  const PICK = { p: [-17.8, -50.6, 1.6], l: [-21.1, -49.75, .72], pt: [-18.4, -50.45, 1.55], lt: [-21.5, -50.0, 1.75] };
  const close = f => f > 7.2 ? 1 : f > 1 && shotAt(f - 1) ? nearShot(f - 1, shotAt(f - 1), .5, .28) : 0; // no floating dish where the picture shows the real one
  const inside = (f, yaw = 0, pitch = 0) => {
    const tall = smooth(1.1, .5, cam.aspect), see = f > 2 ? smooth(2.35, 2.7, f) : SHOTS.pick ? 0 : smooth(.5, .25, Math.abs(f)), swing = .17 * (1 - tall) * see * (1 - close(f)); // the picture turns a little to leave room for the dish
    inRoom = !!room && f > .5; if (inRoom) { room.pose(f - 1, cam, yaw - swing, pitch); shiftLens(cam, lensAt('room', f, cam.aspect)); return true; } if (f <= -.5) return false; treeAge = parts.trees.userData.age(1);
    inSite = false; if (works) works.update(1, 0); U.pad.value = 1; U.past.value = 9; U.built.value = 1; U.wild.value = 0; for (const k of ['centre', 'people', 'life']) if (parts[k]) parts[k].visible = true; adapt(0); const q = clamp(f + .5), at = (o, a) => o.set(lerp(PICK[a][0], PICK[a + 't'][0], tall), 0, lerp(PICK[a][1], PICK[a + 't'][1], tall)), h = (o, a) => { o.y = height(PICK[a][0], PICK[a][1]) + lerp(PICK[a][2], PICK[a + 't'][2], tall); };
    at(cam.position, 'p'); h(cam.position, 'p'); at(look, 'l'); h(look, 'l'); cam.position.y += .25 * (1 - smooth(0, .8, q)); cam.position.x += .5 * (1 - q); const s = SHOTS.pick, g = s?.[isTall(cam.aspect) ? 'tall' : 'wide']; if (g) { const nr = nearShot(f - 1, s, .5, .16), k = 1 - nr * .85; look.sub(cam.position).normalize(); look.lerp(dir.set(g.dir[0], g.dir[2] - 0, -g.dir[1]), nr); cam.position.lerp(dir.set(g.eye[0], g.eye[2] + 1500, -g.eye[1]), nr); look.add(cam.position); aimCam(tall, yaw * k, pitch * k, { s: { wide: g, tall: g }, k: nr, v: isTall(cam.aspect) ? s.vt : s.v }, lensAt('room', 0, cam.aspect)); const tl = isTall(cam.aspect); pick.place(dir.set(g.eye[0], g.eye[2] + 1500, -g.eye[1]), new THREE.Vector3(g.dir[0], g.dir[2], -g.dir[1]), tl ? .01 : .07, tl ? .60 : .62, g.eye[2] + 1500 - (tl ? .15 : .10)); pick.mesh.visible = true; return true; } aimCam(tall, yaw - swing, pitch, null, lensAt('room', 0, cam.aspect)); return true;
  };
  function drawRoom(time, out) {
    room.light(...lit); room.update(time, post ? post.main.height : 1); U.mistA.value = U.haze.value = 0; U.fogSun.value.setRGB(0, 0, 0); U.expo.value = room.expo; if (!post) { renderer.render(room.scene, cam); return; } post.grade.sat.value = 1.02; post.grade.cont.value = .24;
    renderer.setRenderTarget(post.main); renderer.clear(); renderer.render(room.scene, cam); post.draw(out);
  }
  function frame(time, out = null) {
    pick.update(clamp(time - last, 0, .1)); last = time; U.time.value = time; if (inRoom) { drawRoom(time, out); return; }
    cam.getWorldDirection(dir); for (const k of ['tea', 'trees']) if (parts[k]) parts[k].userData.update(cam.position, dir);
    parts.people?.userData.update(time, cam.position, dir, false, shut > .5); parts.life?.userData.update(time, shut); dir.y = 0; dir.normalize(); shadows({ x: cam.position.x + dir.x * 20, z: cam.position.z + dir.z * 20 }); if (!post) { renderer.render(scene, cam); return; } renderer.setRenderTarget(post.main); renderer.clear(); renderer.render(scene, cam); post.draw(out);
  }
  // on a slow device: first drop the contact shade and beams, then draw small things closer only
  const lean = n => { if (post) post.lean = n > 0; if (n > 1) { d.bushR.value.x *= .7; parts.trees.userData.scale = .6; parts.tea.userData.scale = .4; } };
  light('evening'); return { openWorks, ready: () => !!works, build: (v, t = 1) => { bt = clamp(v); turn = clamp(t); }, lean, scene, cam, parts, height, light, pose, history, openRoom, inside, set: (k, v) => { if (k === 'pick') pick.set(v); tried[k] = v; room?.set(k, v); }, panels: () => inRoom ? room.panels(cam) : null, frame, U, walk: WALK, post, refreshShadow: () => { S1.key = S2.key = ''; S1.at = S2.at = -99; } };
}
