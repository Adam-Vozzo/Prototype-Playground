/**
 * Three of Swords. A heart in the rain, and three swords through it. It beats all the same. Every beat lets the blades
 * a hair deeper in; then one beat does not come, lightning stands behind the heart, and it gathers itself and beats so
 * hard that all three swords are pushed back out. Rain runs down it and falls from its point like a tear.
 */
import { poly, type P2, type V3 } from '../../engine/clay';
import { hash } from '../../engine/color';
import { defineScene, held, keys, onCard, saw, wave, type Kit } from '../../engine/kit';
import { lay } from '../../models/people';
import { kite } from '../../models/places';
import { sword } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 120, BEATS = 10;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Smith's heart, a little crooked, about its middle. */
const MID: V3 = [-1, 186, 0];
const OUTLINE: readonly P2[] = [[-1, 231], [-8, 238], [-20, 242], [-33, 240], [-46, 232], [-56, 219], [-60, 204], [-57, 188], [-49, 171], [-37, 156], [-22, 140], [-8, 128], [5, 120.5], [18, 131], [32, 148], [44, 166], [53, 186], [57, 204], [55, 220], [47, 232], [36, 240], [24, 242], [12, 239], [4, 234]];
const ROUND = (() => {
  const n = OUTLINE.length, sharp = (i: number) => i === 0 || i === 12, out: P2[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    const b = OUTLINE[i], c = OUTLINE[(i + 1) % n], a = sharp(i) ? b : OUTLINE[(i + n - 1) % n], d = sharp((i + 1) % n) ? c : OUTLINE[(i + 2) % n], f = j / 4, G = 1;
    out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3) - MID[k]).map((v) => v * G) as unknown as P2);
  }
  return out;
})();
const THICK = 29;
/**
 * How far inside the outline a point lies, softly: near the edge the true distance, further in a blend of all sides
 * (the integral of 1/r³ along the line), so the heart swells without a crease. Negative outside.
 */
const INSIDE = (() => {
  const f = poly(ROUND), s = 0.75, w = 170, h = 172, x0 = -63.5, y0 = -69.5, a = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i * s, y = y0 + j * s;
    let sum = 0;
    for (let q = 0; q < ROUND.length; q++) {
      const A = ROUND[q], B = ROUND[(q + 1) % ROUND.length], ex = B[0] - A[0], ey = B[1] - A[1], l = Math.hypot(ex, ey) || 1e-6, s0 = ((A[0] - x) * ex + (A[1] - y) * ey) / l, s1 = s0 + l, H = Math.max(1e-4, (((A[0] - x) * ey - (A[1] - y) * ex) / l) ** 2);
      sum += (s1 / Math.sqrt(H + s1 * s1) - s0 / Math.sqrt(H + s0 * s0)) / H;
    }
    a[j * w + i] = Math.sqrt(2 / Math.max(1e-9, sum)) * (f(x, y) < 0 ? 1 : -1);
  }
  return (x: number, y: number) => { const X = clamp((x - x0) / s, 0, w - 1.01), Y = clamp((y - y0) / s, 0, h - 1.01), i = Math.floor(X), j = Math.floor(Y), p = X - i, q = Y - j, o = j * w + i; return (a[o] * (1 - p) + a[o + 1] * p) * (1 - q) + (a[o + w] * (1 - p) + a[o + w + 1] * p) * q; };
})();
const CORE = Math.max(...Array.from({ length: 40 }, (_, i) => INSIDE(0, i - 20))), swell = (d: number) => 1 - (1 - Math.min(1, d / CORE)) ** 2;
/** The skin of the heart in front of a place on the card. */
const front = (x: number, y: number) => THICK * Math.sqrt(Math.max(0, swell(INSIDE(x - MID[0], y - MID[1]))));

/** Where each blade goes in, its point, and the height of its pommel: on the card. */
const BLADES = ([[-19, 206, 45, 82, 311], [-2, 197, 0, 53, 332], [18, 207, -50, 82, 307]] as const).map(([x, y, X, Y, top]) => {
  const z = front(x, y), P = at(x, y, z), run = Math.hypot(X - x, Y - y), Q = at(X, Y, z - run * 0.34), D: V3 = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], l = Math.hypot(...D);
  // The hilt leans toward us, so it looks longer than it is: as far out as the pommel lies on the card.
  let hilt = 60;
  while (183 + ((P[1] - (D[1] / l) * hilt - 183) * 760) / (760 - P[2] + (D[2] / l) * hilt) < top) hilt += 0.5;
  return { P, D: [D[0] / l, D[1] / l, D[2] / l] as V3, tip: l, hilt };
});
const STEEL = 0x8ccbe0, DULL = 0x5d8c9e, SIZE = 1.62, RED = 0xd8302a, BODY = 0xddd2ce, UNDER = 0xb6a7ad;

/** Clouds as he drew them, from the bellies of their billows: [x, y, radius] on the card. */
const CLOUDS: readonly { z: number; of: readonly (readonly [number, number, number])[] }[] = [
  { z: -330, of: [[-70, 239, 14], [-60, 231, 10.5], [-92, 240, 22], [-120, 246, 34]] },
  { z: -290, of: [[-58, 283, 34], [-93, 268, 33], [-130, 280, 50], [-88, 330, 56], [-150, 350, 80], [-40, 340, 40]] },
  { z: -300, of: [[86, 238, 28], [79, 263, 14], [110, 252, 42], [106, 284, 24], [150, 262, 60], [165, 310, 70]] },
  { z: -250, of: [[-14, 338, 45], [-34, 366, 26], [26, 311, 47], [66, 314, 34], [102, 338, 34], [30, 372, 60], [140, 380, 66], [-6, 400, 60], [80, 410, 70]] },
];

/** Lightning cut with a knife: it narrows from the cloud to a point, white inside, with one branch. Points on the card. */
const FAR = -640, strikeOf = (k: Kit, name: string, main: readonly P2[], w: number, side: readonly P2[], v: number): void => {
  const s = (760 - FAR) / 760, sliver = (p: readonly P2[], width: number, from: number): P2[] => {
    const L: P2[] = [], R: P2[] = [], n = p.length - 1;
    for (let i = 0; i <= n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[Math.min(n, i + 1)], u = [b[0] - a[0], b[1] - a[1]], q = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(u[0], u[1]) || 1, lq = Math.hypot(q[0], q[1]) || 1;
      let nx = -(u[1] / lu + q[1] / lq), ny = u[0] / lu + q[0] / lq; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = (width * (1 - (i / n) ** 1.7 * (i < n ? 0.75 : 1)) * (i ? 1 : from)) / 2; L.push([b[0] + nx * h, b[1] + ny * h]); R.unshift([b[0] - nx * h, b[1] - ny * h]);
    }
    return [...L, ...R];
  }, draw = (part: string, grow: number, z: number, color: number, ink: 'soft' | false) => k.clay(`${name}.${part}`, { parent: name, scale: s, res: 1.4, soft: 0.3, shadow: false, ink }, (c) => c.glow(6, () => { c.prism(sliver(main, w * grow, 1), 'z', z - 0.6, z + 0.6, color); c.prism(sliver(side, v * grow, 0.9), 'z', z - 0.6, z + 0.6, color); }));
  k.pivot(name, { at: at(0, 0, FAR), group: name });
  draw('edge', 1, 0, 0xf4d766, 'soft'); draw('core', 0.48, 2.2, 0xfffdf2, false);
};
/** Depth, bundles, breadth, colour. */
const FALL = 400, RAIN = [{ z: -400, n: 31, w: 640, color: 0x3f3648, thick: 1 }, { z: -520, n: 27, w: 720, color: 0x72657a, thick: 0.85 }, { z: 170, n: 10, w: 460, color: 0x6a5d6c, thick: 0.7 }, { z: -120, n: 12, w: 720, color: 0x5a4d60, thick: 0.85 }] as const;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-1, 0xd3c6c1], [-0.1, 0xcabbb7], [0.25, 0xbbabad], [0.6, 0x9d8f9c], [1, 0x7f7389]] });
    k.light({ dir: [-0.5, 0.78, 0.62], tones: [[0.46, 0.34, 0.46], [0.68, 0.58, 0.68], [1, 1, 1]], ink: 0.9, area: { r: 190, at: [0, 190, 0] }, fog: { color: 0xc4b5b3, near: 700, far: 2600, max: 0.55 } });
    k.world({ eye: [0, 172, 520], at: [0, 184, 0], fit: [196, 330], yaw: 40, pitch: [-16, 30] });
    // The flash, on the clouds and on the steel.
    k.lamp({ at: [-70, 300, 110], color: 0xf4ecff, radius: 230, power: 0.55 });

    // The heart.
    k.pivot('heart', { at: MID });
    k.clay('heart.body', { parent: 'heart', group: 'heart', res: 1.2, soft: 1, turn: 0.12 }, (c) => c.shape([-62, -68, -THICK - 3, 60, 58, THICK + 3], (x, y, z) => { const d = INSIDE(x, y); return ((z / THICK) ** 2 - swell(d)) / Math.hypot((2 * z) / THICK ** 2, (2 * (1 - Math.min(0.95, d / CORE))) / CORE); }, RED));
    // One wet light on its shoulder, and the lips of the wounds: dark, and dry.
    k.clay('heart.wet', { parent: 'heart', group: 'heart', res: 1.6, ink: false, shadow: false }, (c) => {
      const P = (x: number, y: number): V3 => [x - MID[0], y - MID[1], front(x, y) + 0.2];
      c.tube([P(-50, 200), P(-49, 212), P(-43, 222), P(-36, 228)], [0.4, 2.1, 0.5], 0xf4a08c, 0.4); c.ball(...P(-52, 191), 1.4, 0xf4a08c);
    });
    BLADES.forEach(({ P, D }, i) => {
      k.clay(`cut${i}`, { parent: 'heart', group: 'heart', at: [P[0] - MID[0], P[1] - MID[1], P[2] - MID[2]], rot: lay(D, [0, 0, 1]), res: 1.8, shadow: false }, (c) => c.tube([[-7.6, -3.8, 0.2], [-4.2, 1.8, 0.9], [0, 3.8, 1.2], [4.2, 1.8, 0.9], [7.6, -3.8, 0.2]], [0.4, 1.9, 0.4], 0x6e1420, 0.8));
      k.pivot(`b${i}`, { at: P, rot: lay(D, [0, 0, 1]), group: `b${i}` });
    });
    BLADES.forEach(({ tip, hilt }, i) => {
      sword(k, `b${i}.s`, { kind: 'plain', size: SIZE, long: (hilt + 42 - 9.26 * SIZE) / SIZE - 9, steel: STEEL, grip: 0xb4dcea, parent: `b${i}`, group: `b${i}`, at: [0, -hilt + 9.26 * SIZE, 0], shade: 0.3, shadow: false });
      // What comes out behind has lost its shine.
      k.clay(`b${i}.low`, { parent: `b${i}`, group: `b${i}`, res: 1.6, shadow: false }, (c) => c.glow(1, () => c.prism([[-4.2, 36], [4.2, 36], [4.9, tip - 34], [4.2, tip - 10], [1.8, tip - 1.4], [0, tip], [-1.8, tip - 1.4], [-4.2, tip - 10], [-4.9, tip - 34]], 'z', -1.6, 1.6, (x) => (x > 0.3 ? 0x7ea9b8 : DULL))));
    });
    // Rain gathers at its point.
    k.clay('tear', { at: at(5, 119, 0), res: 2.4, shadow: false, turn: -1 }, (c) => c.plate([[-4.4, 0.8, 0.8], [-3.6, 2.8, 2.8], [-1.2, 3.7, 3.7], [1.8, 2.2, 2.2], [7, 0.3, 0.3]], (x, y) => (x < -0.6 && y > -3 && y < 1.6 ? 0xf4fbfd : 0xa9d6e6), { n: 10 }));

    // Clouds, and more of the same above and round about.
    CLOUDS.forEach(({ z, of }, n) => {
      const s = (760 - z) / 760, x0 = of[0][0], y0 = of[0][1], th = 10;
      const f = (x: number, y: number, m = 0) => { let d = 1e9; for (const [a, b, q] of of) { const X = x + x0 - a, Y = y + y0 - b; d = Math.min(d, m ? Math.max(Math.hypot(X, Y), Math.hypot(X + m * q * 0.5, Y - m * q)) - q : Math.hypot(X, Y) - q); } return d; };
      const X = of.flatMap((q) => [q[0] - q[2], q[0] + q[2]]), Y = of.flatMap((q) => [q[1] - q[2], q[1] + q[2]]);
      k.pivot(`sky${n}`, { at: at(x0, y0, z) });
      k.clay(`cl${n}`, { parent: `sky${n}`, group: n ? `cl${n}` : 'cl1', scale: s, res: 0.9, soft: 0.8, shadow: false, turn: -1 }, (c) => c.shape([Math.min(...X) - x0, Math.min(...Y) - y0, -th / 2, Math.max(...X) - x0, Math.max(...Y) - y0, th / 2], (x, y, w) => { const q = f(x, y) + 3, e = Math.abs(w) - th / 2 + 3; return (q > 0 && e > 0 ? Math.hypot(q, e) : Math.max(q, e)) - 3; }, (x, y) => (f(x, y, 0.2) > 0 ? UNDER : BODY)));
    });
    ([[2, -640, 420, -620, 2.2, 0], [3, 520, 470, -700, 2.3, 180], [1, 90, 640, -560, 2.1, 0], [3, -330, 760, -760, 2.6, 0], [2, -760, 60, -820, 2.8, 0], [1, 820, 60, -760, 2.6, 180], [3, -330, -640, -620, 2.6, 0], [1, 420, -560, -560, 2.4, 180], [2, 60, -560, -420, 2.2, 0]] as const).forEach(([n, x, y, z, s, turn], i) => { k.copy(`far${i}`, `cl${n}`, { at: [x, y, z], rot: [0, turn, 0], scale: s, group: `far${i}` }); });
    // Lightning, far behind.
    k.clay('flash', { at: [0, 200, -1180], res: 0.02, shadow: false, ink: false }, (c) => c.glow(1, () => c.box(0, 0, 0, 7000, 5000, 60, 0, 0xe9e2ec)));
    k.clay('after', { at: [0, 200, -1180], res: 0.02, shadow: false, ink: false }, (c) => c.glow(1, () => c.box(0, 0, 0, 7000, 5000, 60, 0, 0xd9cdd2)));
    strikeOf(k, 'bolt', [[20, 304], [6, 262], [27, 252], [-22, 193], [-5, 184], [-62, 128], [-47, 117], [-90, 34]], 14, [[-5, 184], [48, 146], [39, 134], [83, 96], [74, 89], [91, 54]], 8.5);

    // Smith's rain: bundles of long slanting strokes, out from under the clouds. Inside, some of it falls between us too.
    RAIN.forEach(({ z, n, w, color, thick }, l) => {
      const s = (760 - z) / 760;
      k.pivot(`rain${l}`, { at: [0, 183, z], rot: [0, 0, -13] });
      k.clay(`rain${l}.a`, { parent: `rain${l}`, group: 'rain', scale: z < 0 ? s : 1, res: 1, soft: 0, back: false, shadow: false, ink: false }, (c) => c.glow(1, () => {
        for (let i = 0; i < n; i++) for (let j = 0, m = 2 + Math.floor(2.9 * hash(i, l, 5)); j < m; j++) {
          const x = ((i + 0.5 + 0.5 * (hash(i, l, 1) - 0.5)) / n - 0.5) * w + j * (5.5 + 1.5 * hash(i, 3)), L = 44 + 76 * hash(i, j, l + 20), y = (((i * [0.618, 0.382, 0.618, 0.382][l] + l * 0.43) % 1) - 0.5) * FALL + (hash(i, j, l + 9) - 0.5) * 46, q = thick * (0.8 + 0.4 * hash(j, i));
          kite(c, [x, y - L / 2, 0], [x + q, y - L * 0.4, 0], [x - q, y + L * 0.4, 0], [x, y + L / 2, 0], color); kite(c, [x - q * 0.2, y - L / 2, 0], [x + q, y - L * 0.4, 0], [x - q, y + L * 0.4, 0], [x + q, y + L * 0.44, 0], color);
        }
      }));
      const S = z < 0 ? s : 1; for (const d of [1, -1, 2]) k.copy(`rain${l}.${d}`, `rain${l}.a`, { parent: `rain${l}.a`, group: 'rain', at: [0, d * FALL * S, 0], scale: 1 });
    });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), b = t * BEATS, n = Math.floor(b + 1e-6), u = (b - n) * 1.2;
    // lub, dub; the eighth does not come; the ninth is the great one.
    const gone = n === 7, great = n === 8, kick = (x: number, w: number) => (x < 0 ? 0 : (x / w) * Math.exp(1 - x / w));
    const lub = gone ? 0 : kick(u, 0.1), dub = gone ? 0 : kick(u - 0.3, 0.09);
    r.scale('heart', 1 + (great ? 0.1 : 0.034) * lub + (great ? 0.03 : 0.018) * dub - (gone ? 0.016 * Math.min(1, u * 3) : 0) - (great ? 0.016 * Math.max(0, 1 - u * 8) : 0));
    // How deep the blades have sunk, and how they shake.
    const [out] = keys(t, [[0, 0], [0.8, 0], [0.8 + 0.018, 1], [0.9, 1], [0.999, 1]]);
    const sunk = n < 8 ? 1.5 * (Math.min(n, 7) + (n < 7 ? Math.min(1, u * 9) : 0)) : 10.5 * (1 - out);
    BLADES.forEach(({ D }, i) => {
      const d = sunk * [1, 0.82, 1.1][i] - (great ? 3.2 * lub : 0.6 * lub);
      r.move(`b${i}`, D[0] * d, D[1] * d, D[2] * d);
      const shake = (great ? 2.4 : 0.75) * Math.exp(-u * 4) * (gone ? 0 : 1) * Math.cos(u * 26 + i * 2.1) * Math.min(1, u * 12);
      r.turn(`b${i}`, shake * 0.5, 0, shake);
    });
    // A tear for every second beat.
    const f = ((t * 5 + 0.35) % 1) * 2.4, fall = Math.max(0, f - 1.5);
    r.scale('tear', f < 1.5 ? 0.25 + 0.75 * Math.min(1, f / 1.4) : 1); r.move('tear', 0, -1.5 * Math.min(1, f / 1.5) - 640 * fall * fall, 0);

    // The sky.
    const since = (t - 0.722) * LOOP, on = since >= -1e-6;
    r.show('flash', on && since < 0.15); r.show('after', on && since >= 0.15 && since < 0.6); r.show('bolt', on && since < 0.4);
    r.lamp(0, on ? Math.exp(-since * 3.4) : 0);
    for (let i = 0; i < 4; i++) r.move(`sky${i}`, [5, -6, 7, -5][i] * wave(time, 1, i * 0.21), 2 * wave(time, 1, 0.3 + i * 0.3), 0);
    RAIN.forEach(({ z }, l) => { const S = z < 0 ? (760 - z) / 760 : 1; r.move(`rain${l}.a`, 0, -FALL * S * saw(time, [14, 12, 17, 15][l], 0.2 + l * 0.29), 0); if (l > 1) r.show(`rain${l}`, r.inside > 0.5); });
    r.camera(3 * wave(time, 1), 2 * wave(time, 1, 0.3), -5 * wave(time, 1, 0.1));
  },
  audio: { root: 'D3', scale: 'phrygian', space: 0.5, layers: [{ type: 'rain', gain: 0.44 }, { type: 'drone', gain: 0.14, tone: 0.3 }, { type: 'drip', gain: 0.08 }], events: [
    { type: 'drum', gain: 0.3, at: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.9] }, { type: 'drum', gain: 0.17, at: [0.025, 0.125, 0.225, 0.325, 0.425, 0.525, 0.625, 0.825, 0.925] },
    { type: 'thunder', gain: 0.4, at: 0.735 }, { type: 'drum', gain: 0.6, at: 0.8 }, { type: 'swordRing', gain: 0.1, at: 0.808 }] },
});
