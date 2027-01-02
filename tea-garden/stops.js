// Where the camera waits: the close looks in the factory and the six stops of the walk. Everything seen from there is live 3D.
import { smooth } from './shared.js';
// where the camera stands at each stop of the walk, and at the bush that is picked
export const WALKSHOTS = {"hill": {"t": 0, "wide": {"eye": [56.0, 112.0, 10.5], "dir": [-0.58123, -0.81372, -0.00484], "tv": 0.4663, "th": 0.829}, "tall": {"eye": [44.1275, 115.9575, 9.0159], "dir": [-0.36581, -0.929, 0.05597], "tv": 0.7002, "th": 0.4071}}, "below": {"t": 0.17, "wide": {"eye": [-38.0, 84.0, -11.0], "dir": [0.41585, -0.88535, 0.20792], "tv": 0.4663, "th": 0.829}, "tall": {"eye": [-31.0744, 91.915, -11.4947], "dir": [0.4292, -0.87291, 0.232], "tv": 0.7002, "th": 0.4071}}, "stairs": {"t": 0.38, "wide": {"eye": [-61.6682, -24.6772, 5.1676], "dir": [0.77016, 0.6329, 0.07927], "tv": 0.4663, "th": 0.829}, "tall": {"eye": [-61.6682, -24.6772, 5.1676], "dir": [0.77016, 0.6329, 0.07927], "tv": 0.7002, "th": 0.4071}}, "yard": {"t": 0.585, "wide": {"eye": [-9.2, 7.8, 11.9], "dir": [0.42126, -0.90692, -0.00537], "tv": 0.4663, "th": 0.829}, "tall": {"eye": [-9.2, 7.8, 11.9], "dir": [0.3057, -0.95213, 0.00273], "tv": 0.7002, "th": 0.4071}}, "deck": {"t": 0.8, "wide": {"eye": [4.9, 43.2, 11.98], "dir": [0.09283, 0.98751, -0.12732], "tv": 0.4663, "th": 0.829}, "tall": {"eye": [5.3947, 41.617, 11.9503], "dir": [0.0469, 0.99275, -0.11066], "tv": 0.7002, "th": 0.4071}}, "under": {"t": 0.955, "wide": {"eye": [44.0, 76.0, -1.0], "dir": [-0.67047, -0.66188, 0.33524], "tv": 0.4663, "th": 0.829}, "tall": {"eye": [55.8725, 91.83, -0.0106], "dir": [-0.62169, -0.74481, 0.24241], "tv": 0.7002, "th": 0.4071}}};
export const PICK = {"wide": {"eye": [-17.55, 50.6, -6.144], "dir": [-0.95049, -0.11208, -0.28985], "tv": 0.3443, "th": 0.6121}, "tall": {"eye": [-18.1436, 50.4516, -6.1935], "dir": [-0.92023, -0.12301, -0.37153], "tv": 0.4245, "th": 0.2468}};

// eye and look: the camera in Blender. tv, th: how far the picture reaches, up and sideways.
export const SHOTS = {
  hall: { k: 1, v: 44, vt: 56,
    wide: { eye: [1.35, -.2, 1.95], look: [15, -1.1, 1.35], tv: .4419, th: .7660 },
    tall: { eye: [1.1, -.1, 2.0], look: [9.5, -2.7, 1.35], tv: .6250, th: .3623 } },
  soft: { k: 2, v: 44, vt: 56,
    wide: { eye: [16.68, -1.6, 5.95], look: [17.22, -1.97, 5.66], tv: .4419, th: .7660 },
    tall: { eye: [16.66, -1.6, 6.01], look: [17.05, -2, 5.58], tv: .6250, th: .3623 } },
  rolled: { k: 3, v: 44, vt: 56,
    wide: { eye: [15.95, -1.75, 1.62], look: [15.55, -3.75, .95], tv: .4419, th: .7660 },
    tall: { eye: [15.65, -1.62, 1.70], look: [15.05, -4.05, .92], aim: [15.05, -4.05, .76], tv: .6250, th: .3623 } },
  dried: { k: 5, v: 44, vt: 56,
    wide: { eye: [38.85, -2.45, 1.38], look: [38.15, -3.95, .70], tv: .4419, th: .7660 },
    tall: { eye: [38.70, -2.45, 1.45], look: [38.25, -3.95, .72], tv: .6250, th: .3623 } },
  sorted: { k: 6, v: 44, vt: 58,
    wide: { eye: [39.74, 4.12, 1.84], look: [39.14, 3.98, 1.4], tv: .4419, th: .7660 },
    tall: { eye: [40.02, 4.05, 2.05], look: [39.1, 4.05, 1.29], tv: .6250, th: .3623 } },
  copper: { k: 4, v: 44, vt: 56,
    wide: { eye: [23.99, -3.95, 1.29], look: [24.56, -4.00, 1.04], tv: .4419, th: .7660 },
    tall: { eye: [24.03, -4.0, 1.33], look: [24.48, -4.09, .985], aim: [24.48, -4.09, .945], tv: .6250, th: .3623 } },
  cup: { k: 7, v: 44, vt: 56,
    wide: { eye: [42.19, -.02, 1.19], look: [42.425, .304, 1.087], tv: .4419, th: .7660 },
    tall: { eye: [42.25, .02, 1.20], look: [42.5855, .2726, .9167], tv: .6250, th: .3623 } },
};
if (PICK) SHOTS.pick = { k: -1, v: 34, vt: 42, ...PICK }; // the shoot on the bush
// how near the camera is to a close look: 0 on the way, 1 when it stands there
export const near = (f, s, a = .55, b = .16) => smooth(s.k - a, s.k - b, f) * (1 - smooth(s.k + b, s.k + a, f));
export const shotAt = f => Object.values(SHOTS).find(s => Math.abs(f - s.k) < .55);
// the six stops of the walk. t = place on the walk
const HOLD = .02, WIDE = .06;
// the camera waits a little at each stop: t in, t out, and how near the stop is
export const hold = t => { let n = null, b = 9; for (const k in WALKSHOTS) { const d = Math.abs(t - WALKSHOTS[k].t); if (d < b) { b = d; n = k; } } if (!n || b >= WIDE) return { t, n: null, k: 0, on: 0 }; const s = WALKSHOTS[n], g = Math.sign(t - s.t); return { t: b < HOLD ? s.t : s.t + g * (b - HOLD) * WIDE / (WIDE - HOLD), n, s, k: smooth(WIDE, HOLD, b), on: 1 - smooth(HOLD * .5, HOLD * .95, b) }; };
export const isTall = a => a < .82;
// on a wide screen the words stand at the lower left, so the picture is moved a little to the right and up, like the shift of a camera lens. [right, up], in parts of the screen
const LENS = { walk: [[0, .05, .02], [.1, .1, 0], [.17, .13, -.05], [.25, .06, 0], [.38, .0, .02], [.50, .04, .03], [.585, .02, .05], [.69, 0, .05], [.8, .09, .09], [.9, .04, .04], [.955, .02, .05], [1, .02, .05]], past: [[0, .08, .02], [4, .10, .03], [5, .10, .03], [6, -.05, .05], [7, -.05, .05]], room: [[0, .11, .05], [.6, .11, .05], [1, .11, .06], [2, .01, .05], [3, .02, .02], [4, -.02, .07], [5, .02, .04], [6, .11, .03], [7, .03, .08], [8, .03, .03]] };
export const lensAt = (part, t, aspect) => { const L = LENS[part]; let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], k = smooth(0, 1, Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))), w = smooth(.95, 1.25, aspect) * (1 - .35 * smooth(1.4, 1.9, aspect)); return [(a[1] + (b[1] - a[1]) * k) * w, (a[2] + (b[2] - a[2]) * k) * w]; };
export const shiftLens = (cam, [x, y]) => { const e = cam.projectionMatrix.elements; e[8] = -2 * x; e[9] = -2 * y; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
// how far the camera may open, so the picture always fills the screen
export const fovFor = (s, a, want) => 2 * Math.atan(Math.min(Math.tan(want / 114.59), s.th * .955 / a, s.tv * .93)) * 57.2958;

