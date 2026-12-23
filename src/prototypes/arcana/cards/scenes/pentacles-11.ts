/**
 * Page of Pentacles. He has found one gold coin and nothing else exists: it lifts out of his fingers
 * and hangs there, and he goes up on his toes after it.
 * Kept from Smith's card: green pleated tunic, tan sleeves with white cuffs, tan hose and boots, the red hat with its
 * fan of folds and the long scarf from hat to shoulder, dark hair, flowers at his feet, a clump of round trees, a
 * ploughed field, one blue mountain, all of it under a plain yellow sky.
 */
import { curve, facet, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { birds, cloud, flapBirds, tuft } from '../../models/nature';
import { joints, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { pentacle } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 80, H = 341, LEAN = 3, RAD = Math.PI / 180;
const RED = 0xc9302c, GREEN = 0x5d9862, TAN = 0xd0955a, HAIR = 0x33262f;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The point at depth z that shows at (X, Y) of the printed picture. */
const at = (X: number, Y: number, z: number): V3 => {
  const c = Math.cos(LEAN * RAD), s = Math.sin(LEAN * RAD), d = Y - H / 2, dy = (d * (1 - (z * c) / 760) + z * s) / (c + (d * s) / 760);
  return [(X * (760 - dy * s - z * c)) / 760, dy + H / 2, z];
};
const line = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };

// ---- the country: the meadow he stands on falls away to the right, and lets the plough land and the mountain be seen
const FLOOR = 22;
const meadow = (x: number, z: number) => {
  const crest = line([[-300, -190], [-20, -176], [60, -96], [130, -34], [260, -6], [420, -20]], x);
  return FLOOR + 10 * Math.exp(-(((x + 96) / 80) ** 2) - ((z + 150) / 60) ** 2) + 3 * (noise(x / 90 + 3, z / 70) - 0.5) * smooth(30, 120, Math.hypot(x + 10, z)) - (Math.max(0, crest - z) ** 2) / (22 + Math.max(0, crest - z)) - 15 * smooth(30, 132, x);
};
const valley = (x: number, z: number) => at(0, 24 * smooth(-10, -76, z) + 22 * smooth(-60, -420, z) + 3 * noise(x / 160, z / 90), z)[1];
/** The mountain's outline as printed. */
const PEAKS = [[-700, 57], [-420, 64], [-300, 58], [-150, 61], [-70, 55], [0, 55], [26, 59], [44, 67], [57, 77], [62, 76], [70, 72], [88, 69], [106, 67], [150, 60], [215, 66], [290, 59], [420, 65], [700, 57]] as const;
const far = (x: number, z: number) => { const X = (x * 760) / (760 + 700), d = clamp((z + 700) / 210), rib = Math.abs((((X + z * 0.12 + 9 * noise(X / 30, z / 60)) / 23) % 1 + 1) % 1 - 0.5) * 2; return lerp(at(0, line(PEAKS, X), -700)[1] - 9 * rib * Math.min(1, d * 6), at(0, 40, z)[1], d ** 0.8) - Math.max(0, -700 - z) * 0.8; };

// ---- the page
const PLACE: Place = { at: [-10, FLOOR, 0], rot: [0, 14, 0], scale: 2.35 };
/** Solve an arm for a flat hand under something: the way its fingers point and the way its palm looks, in scene directions. */
const offer = (p: Pose, limb: 'handL' | 'handR', to: V3, fingers: V3, up: V3, bend: V3, place = PLACE): Pose => {
  const s = limb === 'handL' ? -1 : 1, l = Math.hypot(...fingers), y = fingers.map((v) => -v / l), d = up[0] * y[0] + up[1] * y[1] + up[2] * y[2], x = up.map((v, i) => (v - y[i] * d) * s), n = Math.hypot(...x);
  for (let i = 0; i < 3; i++) x[i] /= n;
  const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], q = -(place.rot?.[1] ?? 0) * RAD;
  // The same directions, seen from his own frame.
  const W = [x, y, z].map(([a, b, c]) => [a * Math.cos(q) + c * Math.sin(q), b, c * Math.cos(q) - a * Math.sin(q)]);
  for (let i = 0; i < 4; i++) {
    p = reach(p, place, limb, to, { bend });
    const F = joints(p, 0.92)[limb === 'handL' ? 'foreL' : 'foreR'], m = (r: number, c: number) => F[r] * W[c][0] + F[4 + r] * W[c][1] + F[8 + r] * W[c][2];
    p = { ...p, [limb]: [Math.asin(Math.max(-1, Math.min(1, -m(1, 2)))) / RAD, Math.atan2(m(0, 2), m(2, 2)) / RAD, Math.atan2(m(1, 0), m(1, 1)) / RAD] };
  }
  return reach(p, place, limb, to, { bend });
};
const COIN = at(39, 281, 38), R = 19;
/** lift = how far the hands go up after the coin; toe = up on his toes, 0…1; gaze = how far the head tips back. */
const act = (lift: number, toe: number, gaze: number, breath: number): [Pose, Place] => {
  const place: Place = { ...PLACE, at: [PLACE.at![0] + 3 * toe, FLOOR + 9 * toe, 0] }, [x, y, z] = COIN, Y = y - R - 12.5 + lift;
  let p: Pose = { hips: [0, 4, 2], body: [-3 - 1.2 * breath - 2 * toe, 12, 3], head: [-6 - gaze, 0, -5] };
  p = reach(p, place, 'footR', [-46, FLOOR + 13 + 11 * toe, 4], { bend: [-0.5, 0, 1] });
  p = reach(p, place, 'footL', [-4, FLOOR + 13 + 11 * toe, 2], { bend: [0.4, 0, 1] });
  // Two hands cupped under it, fingers up: we see the back of the near one and the palm of the far one.
  p = offer(p, 'handR', [x - 7, Y, z + 8], [0.8, 0.62, -0.06], [-0.45, 0.6, -0.65], [-0.15, -1, 0.1], place);
  p = offer(p, 'handL', [x + 6, Y + 1, z - 9], [0.72, 0.7, 0.05], [-0.5, 0.65, 0.55], [0.15, -1, -0.1], place);
  return [{ ...p, footR: [6 + 20 * toe, -62, 0], footL: [4 + 20 * toe, 34, 0] }, place];
};
const [POSE] = act(0, 0, 0, 0);

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xf9f2a8], [-0.08, 0xf7ee88], [0.1, 0xf4e566], [0.35, 0xefdb50], [0.7, 0xe8cb42], [1, 0xdcb43a]] });
    k.light({ dir: [0.12, 0.8, 0.74], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 130, 0] }, fog: { color: 0xf6ea9a, near: 1100, far: 3000, max: 0.35 } });
    k.world({ eye: [-20, 168, 560], at: [-4, 180, 0], fit: [240, 345], yaw: 40, pitch: [-8, 34] });

    // Green field: broad bands of light and dark grass, and the ticks Smith drew it with.
    k.land({ rect: [-620, -240, 620, 330], cell: 8, texel: 1, height: meadow, color: (x, z) => {
      const n = noise(x / 88 + 7, z / 30 + x / 240), cx = Math.floor(x / 11), cz = Math.floor(z / 8), u = x - cx * 11 - 6 * hash(cx, cz), v = z - cz * 8 - 4 * hash(cz, cx);
      if (hash(cx + 40, cz) > 0.8 && u > 0 && u < 2.6 && v > 0 && v < 2.4) return 0x4c7d4c;
      return n > 0.66 ? 0xb9c468 : n > 0.36 ? 0x8db35e : 0x73a158;
    } });
    k.land({ rect: [-1300, -520, 1300, 30], cell: 11, texel: 1.4, shade: 0.7, height: valley, color: (x, z) => {
      const e = z + 0.12 * x, u = x + z * 0.5;
      if (e < -76 && e > -206 && x > 42) return ((u % 24) + 24) % 24 < 8 ? 0x8c3b38 : 0xb9533f;
      return e > -76 ? 0x8db35e : e > -262 ? (noise(x / 120, 3) > 0.5 ? 0xc9b362 : 0x9db563) : noise(x / 200, z / 40) > 0.5 ? 0xb49aa4 : 0x86a978;
    } });
    k.land({ rect: [-1500, -800, 1500, -490], cell: 12, texel: 1.6, shade: 0.8, height: far, color: (x, z) => (noise(x / 90 + z / 200, z / 26) > 0.62 ? 0xc6e1e6 : 0xa3cbe0) });

    // The clump of trees, round and close together.
    const tree = (n: string, h: number, seed: number, o: { at: V3; scale: number }) => k.clay(n, { ...o, res: 0.9, soft: 1.5, turn: 0.15 }, (c) => {
      c.limb([0, -4, 0], [1, h * 0.55, 0], h * 0.055, h * 0.04, 0x3d3036); c.limb([0, h * 0.3, 0], [h * 0.16, h * 0.55, 2], h * 0.035, h * 0.03, 0x3d3036);
      c.soft(1.5, () => { for (const [i, [x, y, r]] of [[-0.2, 0.6, 0.23], [0.18, 0.58, 0.24], [0, 0.78, 0.24], [-0.02, 0.6, 0.27]].entries()) c.ball(x * h, y * h, (hash(i, seed) - 0.5) * h * 0.3, r * h, 0x5f9a62); });
      c.tint(() => { for (let i = 0; i < 7; i++) c.at([(hash(i, seed, 1) - 0.5) * h * 0.6, h * (0.5 + 0.36 * hash(i, seed, 2)), 0], 0, () => c.limb([-1.4, 0, -h], [1.4, 0.5, h], 0.8, 0.8, 0x46784f, 9)); });
    });
    const put = (X: number, z: number, s = 1) => { const x = at(X, 60, z)[0]; return { at: [x, meadow(x, z) - 1, z] as V3, scale: s }; };
    const WOOD = [[-88, -146, 1], [-63, -160, 0.92], [-54, -140, 0.86], [-101, -128, 0.95], [-75, -172, 1.08], [-150, -150, 1.2], [-178, -120, 1], [-215, -150, 1.15]] as const;
    WOOD.forEach(([X, z, s], i) => (i < 2 ? tree(`w${i}`, 46 - i * 6, i + 1, put(X, z, s)) : k.copy(`w${i}`, `w${i % 2}`, { ...put(X, z, s), group: `w${i}` })));

    // Flowers at his feet and all over the near grass.
    const flower = (n: string, at: V3, scale: number, col: number, eye: number) => k.clay(n, { at, scale, res: 2, soft: 0.5, wave: { from: [0, 0, 0], along: [0, 12, 0], amp: [1.6, 0, 0.6], cycles: 3, waves: 0.15 } }, (c) => {
      c.limb([0, -1, 0], [0.6, 9, 0], 0.55, 0.5, 0x3f6d45); c.at([0.4, 3.6, 0.4], [0, 0, 52], () => c.limb([0, 0, 0], [0, 4.8, 0], 1.1, 0.3, 0x4c8450, 0.5)); c.at([0.2, 2.4, 0.4], [0, 0, -56], () => c.limb([0, 0, 0], [0, 4.4, 0], 1.1, 0.3, 0x4c8450, 0.5));
      // An open cup of petals cut in planes, tipped toward us.
      c.at([0.7, 9.4, 0.4], [34, 0, 0], () => { c.plate([[-0.6, 0.8, 0.8], [1.2, 2.4, 2.4], [2.4, 3.1, 3.1]], col, { n: 5 }); c.plate([[1.6, 1.4, 1.4], [2.9, 1.3, 1.3]], eye, { n: 5 }); });
    });
    const KIND = [[0xd23a30, 0x8c2028], [0xf5f0e2, 0xe9b83a], [0xf9e066, 0xb5642c]] as const;
    /** [x, z, kind, size] */
    const BED = [[-97, 46, 0, 1.5], [-50, 82, 1, 1], [-72, 60, 2, 1.1], [-34, 58, 0, 1.2], [6, 64, 0, 1.15], [18, 74, 2, 1.1], [34, 30, 0, 1], [58, 62, 0, 1.25], [92, 76, 1, 1.1], [-84, 104, 0, 1.3], [44, 112, 2, 1.2], [-26, 128, 1, 1.3], [80, 146, 0, 1.4], [-70, 176, 0, 1.5], [14, 172, 0, 1.4], [-140, 86, 0, 1.2], [146, 70, 1, 1.1], [-130, 150, 1, 1.3], [130, 176, 0, 1.4], [-190, 40, 0, 1.1], [200, 40, 0, 1.1]] as const, first = [0, 1, 2].map((q) => BED.findIndex((b) => b[2] === q));
    [...first, ...BED.keys()].forEach((j, n) => { if (n > 2 && first.includes(j)) return; const [x, z, i, s] = BED[j], p: V3 = [x, meadow(x, z), z]; if (n < 3) flower(`b${j}`, p, s, KIND[i][0], KIND[i][1]); else k.copy(`b${j}`, `b${first[i]}`, { at: p, rot: [0, hash(j) * 50 - 25, 0], scale: s, group: `b${j}` }); });
    ([[-74, 30, 1.6], [-26, 88, 1], [70, 44, 1], [104, 100, 1.2], [-6, 104, 1.1], [-112, 128, 1.3], [56, 160, 1.3], [-160, 40, 1.2], [180, 60, 1.2], [-52, -56, 0.8], [26, -46, 0.8]] as const).forEach(([x, z, s], i) => (i ? k.copy(`g${i}`, 'g0', { at: [x, meadow(x, z) - 1, z], scale: s, group: `g${i}` }) : tuft(k, 'g0', { at: [x, meadow(x, z) - 1, z], scale: s, h: 15, color: 0x4c8450, seed: 3 })));

    for (const [i, [X, Y, z, w]] of [[-60, 398, -900, 420], [120, 430, -1100, 520], [-300, 300, -1000, 480], [330, 330, -1000, 520]].entries()) cloud(k, `cl${i}`, { kind: 'wisp', at: at(X, Y, z), w, h: 60, seed: i + 3, colors: [0xfdf6c8, 0xf3e08a, 0xe8cf74], ink: 'soft' });
    birds(k, 'birds', { at: at(70, 366, -420), n: 5, size: 18, spread: [90, 40, 40], color: 0x6a4a38, tips: 0x4a3230, heading: 30, ink: false, seed: 6 });

    person(k, 'p', POSE, {
      ...PLACE, age: 'young', skin: SKIN.fair, face: { mood: 'glad', brow: HAIR }, hair: { style: 'none', color: HAIR },
      top: { color: GREEN, sleeve: TAN, sleeves: 'tight', cuff: 0xf6f1e6, neck: 'high' },
      legs: { color: 0xdba673, shoe: 'cuffed', shoeColor: 0xb9793f, sole: 0xd29a5a }, hands: { L: 'palm', R: 'palm' }, pop: true,
    });
    for (const s of ['L', 'R'] as const) {
      // Green to the elbow with a torn edge, then the full tan sleeve.
      k.clay(`cap${s}`, { parent: `p.arm${s}`, group: 'p', res: 2, soft: 0.5 }, (c) => {
        c.plate([[-12, 4.9, 5.3], [-6, 5, 5.4], [-1.6, 4.8, 5.2], [0.8, 4.2, 4.6], [2.6, 2.4, 3.2]], GREEN, { n: 8 });
        if (s === 'R') c.sheet(facet((u, v) => { const i = Math.round(u * 14) % 14, a = (i / 14) * Math.PI * 2, q = 4.9 + 0.7 * v; return [Math.sin(a) * q, -11.6 - v * (i % 2 ? 1.4 : 4.2 + (i % 3) * 0.8), Math.cos(a) * q * 1.08]; }, 14, 1), 0.9, GREEN);
        c.plate([[-20.4, 4.0, 4.4], [-11, 4.2, 4.6]], TAN, { n: 8 });
      });
      k.clay(`puff${s}`, { parent: `p.fore${s}`, group: 'p', res: 2, soft: 0.5 }, (c) => c.plate([[-14, 2.7, 3], [-9, 3.9, 4.2], [-2, 4.7, 5], [3, 3.8, 4.2]], TAN, { n: 8 }));
    }
    // Pressed pleats from the sash to a level hem.
    k.clay('pleats', { parent: 'p.hips', group: 'p', res: 1.4, turn: 0.42, wave: { from: [0, 0, 0], along: [0, -26, 0], amp: [1.8, 0, 1], cycles: 3, waves: 0.4 } }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 40) % 40, a = ((i + 0.5) / 40 + 0.5) * Math.PI * 2, q = line([[0, 10.6], [0.2, 12.4], [0.6, 15.3], [1, 17.4]], v) + (i % 2 ? 0.8 : -0.8) * (0.4 + 0.6 * v);
      return [Math.sin(a) * q - 1.4 * v, 5 - v * (27.5 + (i % 2 ? 0.7 : 0) + 0.8 * Math.sin(i * 1.9)), Math.cos(a) * q * 0.94];
    }, 40, 3), 1, (u, v, side) => (side > 0 ? 0x35543f : v > 0.06 + 0.2 * hash(Math.floor(u * 20), 3) && (u * 20) % 1 < 0.17 ? 0x3c6b48 : (u * 20) % 1 < 0.5 ? 0x528c58 : GREEN)));
    k.clay('sash', { parent: 'p.body', group: 'p', res: 2, soft: 0.5 }, (c) => { c.plate([[1.4, 10.9, 9.9], [5, 10.5, 9.2], [8, 9.6, 8]], 0xb97c46, { n: 12 }); c.tint(() => c.limb([-10, 6.2, 9], [10, 3.2, 9], 0.4, 0.4, 0x8a5634, 9)); });

    // The hat: a soft red roll with its folds fanned out behind.
    k.pivot('hat', { parent: 'p.skull', at: [0, 13, -1], rot: [-12, 0, 6], group: 'hat' });
    k.clay('roll', { parent: 'hat', res: 2, soft: 0.8, turn: 0.1 }, (c) => {
      c.plate([[-2.4, 8.6, 9.8], [-0.6, 10, 11], [4, 10.8, 11.6], [8, 8.8, 9.4], [10.6, 4.4, 4.8]], RED, { n: 12 });
      c.tint(() => { for (const a of [-22, 0, 22, 44]) c.at([0, 0, 0], [0, a, 0], () => c.limb([0, -1, 12], [0, 3.6, 12], 0.4, 0.3, 0x8a1c26, 9)); });
    });
    // The end of the cloth, gathered at the back and tumbling over in broad folds, each a little further out.
    const FOLDS: readonly (readonly [number, number])[][] = [[[0, 4], [3.4, 5.6], [5.8, 3], [6.2, -2.4], [5.6, -6.4]], [[0, 5.4], [5, 8], [9, 6], [10.4, 0], [10.2, -4.6]], [[0, 6.6], [6, 10.2], [11.6, 9], [14.4, 4], [14.8, -1]]];
    for (const [i, p] of FOLDS.entries()) k.clay(`fold${i}`, { parent: 'hat', at: [-2.6 - (i % 2) * 2.2, 0.6, -5.4 + (i % 2) * 1.4], rot: [0, 232, 0], res: 1.8, turn: 0.1, wave: { from: [0, 0, 0], along: [0, 0, 14], amp: [0.4, 0.8, 0], cycles: 2, phase: i * 0.13 } }, (c) => {
      const P = p.map(([z, y]): V3 => [0, y, z]);
      c.sheet((u, v) => {
        const a = curve(P, u * 3.9), b = curve(P, u * 3.9 + 0.1), l = Math.hypot(b[1] - a[1], b[2] - a[2]), e = (v - 0.5) * (4 + 2.2 * u), end = u > 0.9 ? 1.6 * Math.sin(v * 9 + i) : 0;
        return [1.8 * (1 - (2 * v - 1) ** 2), a[1] - ((b[2] - a[2]) / l) * e - end, a[2] + ((b[1] - a[1]) / l) * e];
      }, 1.8, (u, v) => (u > 0.2 && Math.abs(v - 0.36 - 0.1 * u) < 0.045 ? 0x8a1c26 : i % 2 ? 0xb5292b : RED));
    });

    // Dark curls: a mass over the near ear down to the nape, a few on the far side, one or two from under the brim.
    k.clay('locks', { parent: 'p.skull', group: 'p', res: 2, soft: 0.8 }, (c) => {
      for (const [i, [x, y, z, q]] of ([[-5.4, 12.8, 1.4, 0.9], [-6, 9.4, -1.2, 1.05], [-6.2, 5.8, -3, 1.05], [-5.2, 2.2, -4.6, 1], [-5.6, 11, -5, 1.4], [-5, 6.4, -7, 1.35], [-3, 1.6, -6.8, 1.1], [0, 8.4, -8.2, 1.6], [0, 3.4, -7.4, 1.3], [5.2, 12, -2, 1], [5.4, 8, -4.4, 1.1], [4.4, 4, -6, 1.1], [-3.6, 14.4, 4.4, 0.8], [0.4, 14.8, 5.6, 0.75], [3.4, 14.2, 4.4, 0.75]] as const).entries())
        c.at([x, y, z], [i * 40, i * 57, 0], () => c.plate([[-1.9 * q, 1.3 * q, 1.3 * q], [0, 2.6 * q, 2.5 * q], [1.9 * q, 1.3 * q, 1.3 * q]], HAIR, { n: 6 }));
    });

    // The long scarf: from the far side of the hat, round his neck, over the near shoulder and down his back.
    const band = (p: readonly V3[], w: readonly V3[], half: number) => facet((u, v) => { const a = curve(p, u * (p.length - 1)), b = curve(w, u * (w.length - 1)), l = Math.hypot(...b), e = (v - 0.5) * 2 * half; return [a[0] + (b[0] / l) * e, a[1] + (b[1] / l) * e, a[2] + (b[2] / l) * e]; }, 12, 2), both = (_u: number, _v: number, side: 1 | -1) => (side > 0 ? RED : 0x9c222a);
    k.clay('fall', { parent: 'hat', res: 1.8, turn: 0.2 }, (c) => c.sheet(band([[8.6, 2, 1], [9.6, -4, 1.5], [9, -12, 2], [6.4, -19, 4], [2, -23, 6.6]], [[0, 0, 1], [0, 0.1, 1], [0.1, 0.1, 1], [0.5, 0.4, 0.8], [0.3, 1, 0.3]], 2.6), 1.2, both));
    k.clay('scarf', { parent: 'p.body', group: 'scarf', res: 1.7, turn: 0.2 }, (c) => c.sheet(band([[7, 35, 2], [5, 30.6, 7.6], [-1, 27.6, 9.6], [-8, 30, 8.2], [-13, 33.4, 2.6], [-15.6, 31.4, -3.4], [-15.4, 23, -7.6], [-14.6, 14, -8.4]], [[0.3, 1, 0.4], [0, 1, 0.3], [0, 1, 0.2], [-0.2, 1, 0], [-0.3, 0.5, 0.9], [-0.2, 0, 1], [0.4, 0, 1], [0.6, 0, 1]], 2.8), 1.2, both));
    for (const [i, [x, l]] of [[-15, 27], [-12.4, 21]].entries()) k.clay(`tail${i}`, { parent: 'p.body', group: 'scarf', at: [x, 17, -8.2], rot: [4, 24, 3], res: 1.7, turn: 0.2, wave: { from: [0, 0, 0], along: [0, -l, 0], amp: [3, 0, 2], cycles: 3, waves: 0.5, phase: i * 0.15 } }, (c) => c.sheet((u, v) => [(u - 0.5) * (4.6 + v), -v * l * (0.86 + 0.14 * Math.abs(u - 0.5) * 2), 1.2 * Math.sin(v * 5)], 1.1, both));

    // His coin, and the light it gives when it rises.
    pentacle(k, 'coin', { at: COIN, r: R, pop: true, group: 'coin' });
    k.clay('rays', { at: [COIN[0], COIN[1], COIN[2] - 3], ink: false, shadow: false, res: 1 }, (c) => c.glow(5, () => { for (let i = 0; i < 16; i++) c.at([0, 0, 0], [0, 0, i * 22.5], () => c.plate([[R + 5, 1.3, 0.8], [R + (i % 2 ? 10 : 15), 0.8, 0.8]], 0xfffbe0, { n: 4, turn: 45, r: 0 })); }));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    // He gathers it in, it lifts out of his fingers, he goes after it; then it settles again.
    const [lift, toe, gaze, up, glow] = keys(t, [[0, 0, 0, 0, 0, 0], [0.3, 0, 0, 0, 0, 0], [0.37, -6, 0, -4, -6, 0], [0.45, 7, 0.8, 8, 20, 0.7], [0.5, 9, 1, 10, 24, 1], [0.68, 9, 1, 10, 22, 1], [0.8, 1, 0.1, 2, 3, 0.2], [0.86, 0, 0, 0, 0, 0]]);
    const [now, place] = act(lift, toe, gaze + 1.5 * wave(t, 1, 0.1), breath);
    strike(r, 'p', POSE, now);
    r.move('p', place.at![0] - PLACE.at![0], place.at![1] - PLACE.at![1]);
    const y = up + 1.4 * wave(t, 2);
    r.move('coin', 0, y, 0); r.turn('coin', 0, 24 * wave(t, 2, 0.1) * glow, 0);
    r.show('rays', glow > 0.15); r.move('rays', 0, y, 0); r.scale('rays', 0.82 + 0.18 * glow + 0.04 * wave(t, 8)); r.turn('rays', 0, 0, 11.25 * Math.floor(t * 20));
    const shut = Math.abs(t - 0.19) < 0.01 || Math.abs(t - 0.93) < 0.01; r.show('p.blink', shut); r.show('p.face', !shut);
    flapBirds(r, 'birds', t, { n: 5, beats: 12, drift: 10 });
    for (let i = 0; i < 4; i++) r.move(`cl${i}`, (14 + i * 3) * wave(time, 1, i * 0.21), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.2) + 6 * toe, -22 * toe);
  },
  audio: { root: 'F3', scale: 'lydian', space: 0.35, layers: [{ type: 'breeze', gain: 0.45 }, { type: 'birdsong', gain: 0.45 }, { type: 'pad', gain: 0.2, tone: 0.6 }], events: [{ type: 'sparkle', gain: 0.3, every: 10 }, { type: 'coin', gain: 0.15, every: 12 }] },
});
