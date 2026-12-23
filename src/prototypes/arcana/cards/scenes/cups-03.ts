/**
 * Three of Cups. Three friends dancing in a ring, cups lifted to the same toast.
 * Kept from Smith's card: the one in red seen from behind, wound in a red cloth over a maroon gown; the
 * one in white with grapes in her black hair; the one in the tan tunic with vine leaves in hers, a bunch
 * of grapes behind her; the harvest at their feet: pumpkin, gourd, grapes, heaps of fruit; an empty blue sky.
 */
import { hash, noise } from '../../engine/color';
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { cloud } from '../../models/nature';
import { person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { cup } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 96, TILT = 3, STEPS = 24;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180, on = (X: number, Y: number, z: number): V3 => onCard(X, Y, z, 366, TILT);

/** The knoll they dance on. */
const knoll = (x: number, z: number) => 34 + 5 * smooth(20, -90, z) - 0.0016 * Math.max(0, -z - 90) ** 2 - 0.00012 * x * x + 2 * (noise(x / 70, z / 50) - 0.5);

/** The middle of the ring. Everything they do is measured from here, so the ring can turn as one. */
const HUB: V3 = [4, 36, -32];
const loc = (X: number, Y: number, z: number): V3 => { const p = on(X, Y, z); return [p[0] - HUB[0], p[1] - HUB[1], p[2] - HUB[2]]; };
type Dancer = { n: string; place: Place; hand: 'handL' | 'handR'; cup: V3; clink: V3; bend: V3; pose: Pose; /** Where the feet are, if they show: left, right. */ feet?: [V3, V3] };
const RED: Dancer = {
  n: 'red', place: { at: [0, 0, 60], rot: [0, 172, 0], scale: 2.18, sex: 'woman' }, hand: 'handR', cup: loc(36, 285, 20), clink: [18, 256, 36], bend: [1, -0.1, -0.8],
  pose: { hips: [0, 0, -4], body: [2, 4, -8], head: [-10, -56, -18], armL: [-24, 0, 6], foreL: [-60, 0, 0], footL: [36, -78, 0], footR: [8, 88, 0] }, feet: [loc(-13, 29, 46), loc(22, 41, 30)],
};
const WHITE: Dancer = {
  n: 'white', place: { at: [-58, 0, -4], rot: [0, 46, 0], scale: 2.24, sex: 'woman' }, hand: 'handL', cup: loc(-30, 285, -14), clink: [-19, 257, 26], bend: [1, -0.3, -0.6],
  pose: { hips: [0, 0, 3], body: [-5, 0, 3], head: [-4, -20, -4], legL: [-6, 0, 3], shinL: [6, 0, 0], legR: [4, 0, -3], footL: [0, 14, 0], footR: [0, -14, 0] },
};
const TAN: Dancer = {
  n: 'tan', place: { at: [61, 0, -4], rot: [0, -12, 0], scale: 2.28, sex: 'woman' }, hand: 'handR', cup: loc(4, 308, -12), clink: [1, 271, 4], bend: [-1, -0.3, -0.6],
  pose: { body: [0, 0, 2], head: [8, -14, -4], armL: [26, 0, 4], foreL: [-22, 0, 0], legL: [-6, 0, 3], shinL: [6, 0, 0], legR: [4, 0, -3], footL: [0, 14, 0], footR: [0, -20, 0] },
};
WHITE.pose = reach(WHITE.pose, WHITE.place, 'handR', loc(-70, 158, 4), { grip: [1, 0, 0.6], bend: [-1, -0.2, -0.4] });
TAN.pose = reach(TAN.pose, TAN.place, 'handL', loc(91, 176, -42), { grip: [0.3, 0, 1], bend: [0.6, -0.4, -1] });
const RING = [RED, WHITE, TAN] as const;
/** A foot on the ground while the ring turns over it: [degrees it lags or leads the ring, lift]. */
type Tread = readonly [number, number];
const STILL: Tread = [0, 0];
const tread = ([x, y, z]: V3, [a, up]: Tread): V3 => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [x * c + z * s, y + up, z * c - x * s]; };
/** One drawing of one dancer: `toast` brings the cups together, `sway` and `step` are the dance, `left` and `right` where her feet are. */
const dance = (d: Dancer, toast: number, sway: number, step: number, left = STILL, right = STILL): { place: Place; pose: Pose; cup: V3 } => {
  const at = d.place.at!, wide = Math.min(1, Math.max(Math.abs(left[0]), Math.abs(right[0])) / 14), up = 3 * Math.abs(step) - (d.feet ? 3 * wide * wide : 0), place: Place = { ...d.place, at: [at[0], at[1] + up, at[2]] }, c = [0, 1, 2].map((i) => d.cup[i] + (d.clink[i] - d.cup[i]) * toast + (i === 1 ? up * 0.7 : 0)) as unknown as V3;
  const [bx, by, bz] = d.pose.body ?? [0, 0, 0], [hx, hy, hz] = d.pose.head ?? [0, 0, 0], [px, py, pz] = d.pose.hips ?? [0, 0, 0];
  let p: Pose = { ...d.pose, hips: [px, py + 5 * sway, pz + 2 * sway], body: [bx - 3 * toast, by, bz - 4 * sway], head: [hx - 7 * toast, hy, hz + 3 * sway] };
  if (d.feet) p = reach(reach(p, place, 'footL', tread(d.feet[0], left)), place, 'footR', tread(d.feet[1], right));
  return { place, cup: c, pose: reach(p, place, d.hand, c, { grip: [0, 1, 0], bend: d.bend }) };
};
const REST = RING.map((d) => dance(d, 0, 0, 0));
/** How far round the ring is: a little back to gather, then once round, and it stops where it began. */
const spin = (t: number) => keys(Math.max(0, Math.min(0.9999, t)), [[0, 0], [0.4, 0], [0.45, 9], [0.76, -367], [0.81, -360], [0.9999, -360]])[0];
/** Fifteen quick steps to the round. A foot stays where she put it until its next step, and is put down where she will be halfway through standing on it. */
const foot = (t: number, off: number, mid: number): Tread => { const q = t * STEPS + off, n = Math.floor(q), u = Math.min(1, (q - n) * 2), a = spin((n - 1 + mid - off) / STEPS), b = spin((n + mid - off) / STEPS); return [a + (b - a) * smooth(0, 1, u) - spin(t), 6 * Math.sin(Math.PI * u) * Math.min(1, Math.abs(b - a) / 10)]; };

const GRAPE = 0x4a3a78, LEAF = 0x6ba24a, DEEP = 0x3f7046;
const LOBES: P2[] = [[0, -1], [0.35, -0.55], [0.95, -0.6], [0.6, -0.05], [1, 0.45], [0.42, 0.42], [0, 1.1], [-0.42, 0.42], [-1, 0.45], [-0.6, -0.05], [-0.95, -0.6], [-0.35, -0.55]];
const leaf = (c: Clay, p: V3, r: V3, s: number, col = LEAF) => c.at(p, r, () => c.prism(LOBES.map(([x, y]): P2 => [x * s, y * s]), 'z', -0.5, 0.5, col));
const ball = (c: Clay, x: number, y: number, z: number, r: number, col: number, n = 6) => c.at([x, y, z], [x * 31, z * 47, y * 23], () => c.plate([[-r, r * 0.45, r * 0.45], [-r * 0.45, r * 0.92, r * 0.92], [r * 0.45, r * 0.92, r * 0.92], [r, r * 0.45, r * 0.45]], col, { n }));
/** A bunch hanging from the origin. */
const bunch = (c: Clay, r: number, rows: readonly number[], col = GRAPE) => rows.forEach((m, j) => { for (let i = 0; i < m; i++) { const a = (i / m) * 6.283 + j, R = m > 1 ? r * (0.55 + 0.32 * m) : 0; ball(c, Math.cos(a) * R, -r * (1 + j * 1.45), Math.sin(a) * R * 0.8, r, (i + j) % 3 ? col : 0x6a5a9c); } });

/** How each drop flies: sideways, up, forward. */
const DROPS: readonly V3[] = [[-30, 34, 12], [22, 42, 20], [6, 52, -10], [-12, 40, 26], [36, 26, -4]];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xd3eef2], [-0.05, 0xb4e2ee], [0.12, 0x95d2e6], [0.4, 0x73bedb], [0.8, 0x4f9fc8]] });
    k.light({ dir: [0.2, 0.76, 0.62], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 150, 0] }, fog: { color: 0xb4e2ee, near: 700, far: 2400, max: 0.6 } });
    k.world({ eye: [0, 150, 600], at: [0, 186, 0], fit: [226, 366], yaw: 40, pitch: [-10, 34] });
    k.land({ rect: [-620, -330, 620, 330], cell: 8, height: knoll, color: (x, z) => (noise(x / 80 + 5, z / 22) > 0.62 ? 0xd6bf72 : 0xcfb667) });

    k.pivot('ring', { at: HUB });
    const pose = (i: number) => REST[i].pose, base = (i: number) => ({ ...RING[i].place, parent: 'ring', group: RING[i].n });
    person(k, 'red', pose(0), { ...base(0), skin: SKIN.warm, face: { mood: 'glad' }, hair: { style: 'bun', color: 0x9a6234 }, top: { color: 0x9a2140, sleeves: 'rolled', neck: 'round' }, skirt: { color: 0x8e1f38, len: 49, flare: 1.7, folds: 8, hem: [13, -2] }, legs: { shoe: 'bare', color: 0xe9cf62 }, hands: { R: 'fist', L: 'fist' } });
    person(k, 'white', pose(1), { ...base(1), skin: SKIN.fair, face: { mood: 'glad' }, hair: { style: 'curls', color: 0x33263a }, top: { color: 0xe6e0e8, sleeves: 'tight', neck: 'round', trim: 0xb9aec6, belt: 0xb9aec6 }, skirt: { color: 0xe6e0e8, len: 60, flare: 0.5, pleats: 12 }, legs: { shoe: 'none' }, hands: { L: 'fist', R: 'palm' } });
    person(k, 'tan', pose(2), { ...base(2), skin: SKIN.fair, face: { mood: 'glad' }, hair: { style: 'curls', color: 0x80492c }, top: { color: 0xcd8b56, sleeves: 'none', neck: 'round' }, skirt: { color: 0xeeeaf0, len: 59, flare: 0.15, paint: (_u, v) => (v < 0.68 ? 0xd08a50 : 0xeeeaf0), folds: 10 }, legs: { shoe: 'none' }, hands: { R: 'fist', L: 'fist' } });

    // Red cloth wound round her: over the shoulders, across the back, high on one hip and low on the other.
    // Its folds hang in swags from her right shoulder, lowest at her left hip, each lying over the next.
    const swag = (u: number, v: number) => { const a = u * Math.PI * 2 - Math.PI / 2, f = (v + 0.3 * (0.75 * Math.cos(a) - 0.62 * Math.sin(a)) + 0.03 * Math.sin(3 * a + 1)) * 4.7 + 20.3; return f - Math.floor(f); };
    k.clay('wrap', { parent: 'red.body', group: 'red', res: 0.76, turn: 0.3 }, (c) => c.sheet((u, v) => {
      const a = u * Math.PI * 2 - Math.PI / 2, S = Math.sin(a), C = Math.cos(a), hem = -24 - 17 * S - 5 * C, prof = [[33, 5.6, 5, 0], [29.5, 13, 9, 0], [18, 12.8, 9.6, 0], [5, 11.8, 10, 0], [-7, 14.4, 12.4, 0.5], [hem, 18.5, 15.5, 6]], q = Math.min(4.9999, v * 5), i = Math.floor(q), t = q - i, m = [0, 1, 2, 3].map((j) => prof[i][j] + (prof[i + 1][j] - prof[i][j]) * t);
      const f = swag(u, v), out = 1 + (0.09 + 0.05 * S) * (Math.min(f / 0.76, (1 - f) / 0.24) - 0.4) * smooth(0.14, 0.34, v);
      return [S * m[1] * out + m[3], m[0], C * m[2] * out - 0.6];
    }, 1.3, (u, v, side) => (side > 0 ? 0x9a2430 : v > 0.12 && swag(u, v) > 0.78 + 0.16 * smooth(0.78, 1, u) ? 0xa3262f : 0xdb4730)));
    // Her gown is gathered at the girdle, blown out at the knee and gathered again under it. Stiff folds run round it from one to the other.
    const FOLDS = [0.03, 0.13, 0.22, 0.33, 0.42, 0.52, 0.61, 0.71, 0.8, 0.9] as const;
    k.clay('billow', { parent: 'white.body', group: 'white', res: 1.7, turn: 0.2 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 16) % 16, j = Math.round(v * 6), a = u * Math.PI * 2, [y, R, blow, d] = [[4.4, 7.4, 0, 0], [1, 9.6, 0, 0.05], [-9, 11.6, 1.4, 0.06], [-19, 14.8, 5.4, 0.06], [-27, 16, 7.4, 0.06], [-33.5, 13.4, 4.4, 0.07], [-36, 10.6, 1.6, 0]][j], f = R * (1 + (i & 1 ? d : -d));
      return [Math.sin(a) * f - 0.7 * blow, y - 0.35 * blow * Math.sin(a + 0.8), Math.cos(a) * f * 0.94 - 0.55 * blow];
    }, 16, 6), 1.2, (u, v, side) => {
      if (side > 0) return 0xa79bb8;
      // Each fold is a stroke that swells in the middle; every other one stops short.
      const on = FOLDS.some((q, n) => { const w = u - 0.09 * (v - 0.5) ** 2 - q, d = Math.abs(w - Math.round(w)); return d < 0.004 + 0.009 * Math.sin(Math.PI * v) && (n % 3 === 0 ? v < 0.5 || v > 0.62 : n % 3 === 1 ? v > 0.3 : v < 0.8); });
      return on ? 0x968aae : 0xe6e0e8;
    }));
    // Yellow slippers, and the toe of a blue shoe.
    for (const f of ['L', 'R']) k.clay(`toe${f}`, { parent: `tan.foot${f}`, group: 'tan', res: 2, soft: 0.4 }, (c) => c.profile([[1, -5.2], [2, 0], [6, -1.8], [11, -3.6], [14.6, -4.6], [14.6, -5.4]], (x, z) => Math.abs(x) - 2.9 + Math.max(0, z - 5) * 0.24, 0x86c4dc));
    for (const f of ['L', 'R']) k.clay(`slip${f}`, { parent: `red.foot${f}`, group: 'red', res: 2, soft: 0.4 }, (c) => c.profile([[-3.4, -4.8], [-3.6, -1], [-2.4, 3.4], [1.6, 3.2], [3.4, -0.6], [7.4, -3], [11.4, -4], [11.4, -5], [4.4, -5], [1.4, -3.9], [-0.8, -5]], (x, z) => Math.abs(x) - 2.3 - Math.max(0, Math.min(z, 6)) * 0.08 + Math.max(0, z - 6) * 0.34, 0xe9cf62));
    // [round, from, to, lean]: folds from the bust to the girdle's place, and longer ones to the hem.
    const TUCKS = [[0.4, 0.2, 0.42, 0.16], [0.6, 0.22, 0.4, -0.14], [0.47, 0.3, 0.5, 0.02], [0.44, 0.56, 0.98, -0.02], [0.52, 0.48, 0.84, 0.01], [0.585, 0.62, 0.99, 0.03], [0.36, 0.66, 0.99, -0.03], [0.67, 0.55, 0.9, 0.02], [0.94, 0.2, 0.6, 0.02], [0.06, 0.5, 0.97, 0.01], [0.86, 0.62, 0.98, -0.02], [0.2, 0.55, 0.95, 0], [0.77, 0.35, 0.72, 0]] as const;
    // A loose tan tunic over the white gown, straight from the shoulders.
    k.clay('tunic', { parent: 'tan.body', group: 'tan', res: 1.4 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 14) % 14, j = Math.round(v * 5), a = (u + 0.25) * Math.PI * 2, [y, rx, rz, d] = [[33, 6.4, 5.8, 0], [29.8, 11.2, 7.8, 0], [19, 10.2, 9.8, 0], [5, 9.2, 9.2, 0.02], [-8, 12.2, 11.6, 0.05], [-38, 15, 14.6, 0.07]][j], f = 1 + (i & 1 ? d : -d);
      return [Math.sin(a) * rx * f, y - (j === 5 ? 2.4 * Math.cos(a) : 0), Math.cos(a) * rz * f];
    }, 14, 5), 1.3, (u, v, side) => (side > 0 ? 0x8a4e38 : v < 0.1 ? 0x9a4f34 : TUCKS.some(([q, from, to, lean]) => v > from && v < to && Math.abs(((u - q - lean * (v - from) + 1.25) % 1) - 0.5) < 0.004 + 0.011 * Math.sin((Math.PI * (v - from)) / (to - from))) ? 0xa05c36 : 0xd08a50)));

    // Vine and grapes in their hair, and a bunch behind her back.
    k.clay('wreathW', { parent: 'white.skull', group: 'white.hair', res: 2.4, soft: 0.5 }, (c) => c.at([0, 13, -0.6], [-14, 0, 0], () => { for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283; if (i % 3) ball(c, Math.sin(a) * 7.4, 0.6 * (i % 2), Math.cos(a) * 8.6, 1.5, GRAPE); else leaf(c, [Math.sin(a) * 7.8, 1, Math.cos(a) * 9], [0, a / RAD, 40 * i], 2.8); } }));
    k.clay('wreathT', { parent: 'tan.skull', group: 'tan.hair', res: 2.4, soft: 0.5 }, (c) => c.at([0, 14, -0.6], [-10, 0, 0], () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.35; if (i % 3 === 1) ball(c, Math.sin(a) * 8, 1, Math.cos(a) * 9, 1.6, GRAPE); else leaf(c, [Math.sin(a) * 8.6, 1.4, Math.cos(a) * 9.6], [0, a / RAD, 50 * i], 3.6); } }));
    k.clay('grapes', { parent: 'tan.handL', at: [0, -6, 0], group: 'grapes', res: 1.5, soft: 0.5 }, (c) => { bunch(c, 1.9, [4, 6, 5, 3, 1]); leaf(c, [2.6, -0.6, 2.4], [20, 40, 30], 4); });

    k.clay('ringlets', { parent: 'red.skull', group: 'red.hair', res: 2.2, soft: 0.5 }, (c) => {
      c.at([0, 12.6, -0.6], [-16, 0, 0], () => c.plate([[-0.9, 7, 8.7], [0.9, 7, 8.7]], 0xe2b64a, { n: 12 }));
      [[5.4, 6, -6, 3.2], [6.4, 1.6, -7, 3], [7, -2.6, -7, 2.8], [7.4, -6.4, -6.4, 2.4], [7.6, -9.8, -5.6, 1.9], [2, 4, -8.6, 3], [2.8, -0.4, -9, 2.6]].forEach(([x, y, z, r], i) => ball(c, x, y, z, r, i % 2 ? 0x8a5429 : 0x9a6234));
    });
    k.clay('curlsW', { parent: 'white.skull', group: 'white.hair', res: 2.2, soft: 0.5 }, (c) => [[-6, 5, -5, 3], [-7, 0.6, -6, 3], [-6.4, -3.6, -6.6, 2.8], [-7.2, -8, -6.4, 2.4], [-1.6, 0, -8.6, 3.2], [-2.6, -5, -9, 2.8], [4, 3, -7, 3], [3.4, -2, -8, 2.6]].forEach(([x, y, z, r]) => ball(c, x, y, z, r, 0x33263a)));

    cup(k, 'cup0', { parent: 'ring', at: RING[0].cup, h: 54, wide: 1.28, group: 'cup0' });
    [1, 2].forEach((i) => k.copy(`cup${i}`, 'cup0', { parent: 'ring', at: RING[i].cup, rot: [0, 25 * i, 0], group: `cup${i}` }));

    // The harvest.
    const heap = (n: string, p: V3, seed: number) => k.clay(n, { at: p, res: 0.62, soft: 0.5, turn: 0.2 }, (c) => {
      c.plate([[-6, 34, 16], [14, 30, 13], [30, 18, 8]], DEEP, { n: 7 });
      for (let i = 0; i < 19; i++) { const a = hash(seed, i) * 3.6 - 0.25, R = 0.75 + 0.35 * hash(seed, i, 2), x = Math.cos(a) * 34 * R, y = 6 + Math.sin(a) * 28 * R; leaf(c, [x, Math.max(2, y), 12 + 7 * hash(seed, i, 4)], [-20 + 30 * hash(i, seed), 40 * (hash(i, 3) - 0.5), 360 * hash(i, 7)], 6 + 3 * hash(i, 9), i % 3 ? LEAF : DEEP); }
      ([[-18, 22, 14, 7.5, 0xd8432e], [-2, 24, 15, 7.8, 0xe89038], [-8, 9, 18, 8, 0xd8432e], [9, 8, 18, 7.4, 0xe89038], [24, 7, 14, 6.6, 0xe0703a], [14, 30, 12, 5.4, 0xe0b050]] as const).forEach(([x, y, z, r, col]) => ball(c, x, y, z, r, col, 7));
    });
    heap('heap0', [-100, knoll(-100, 4) - 1, 4], 1);
    ([[112, -16, -40, 0.95], [-190, -20, 30, 1.1], [205, -80, -20, 1.15]] as const).forEach(([x, z, y, s], i) => k.copy(`heap${i + 1}`, 'heap0', { at: [x, knoll(x, z) - 1, z], rot: [0, y, 0], scale: s, group: `heap${i + 1}` }));
    const [px, , pz] = on(80, 14, 62);
    k.clay('pumpkin', { at: [px, knoll(px, pz) - 1, pz], res: 1.2, soft: 0.5, turn: 0.25 }, (c) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; c.at([Math.cos(a) * 7, 11.5, Math.sin(a) * 7], [0, -a / RAD, 0], () => c.plate([[-11.5, 3.4, 3.2], [-7, 7, 5], [4, 7.4, 5.2], [10, 3.8, 3.4]], 0xe08a3c, { n: 6 })); } c.tube([[0, 19, 0], [0.6, 24, 0], [-3, 27, 1]], [2.4, 1.8, 1.5], 0x8a7a3c); });
    k.clay('gourd', { at: [px - 23, knoll(px, pz), pz + 4], res: 1.2, soft: 0.5, turn: 0.25 }, (c) => { c.at([0, 8, 0], [0, 0, 28], () => c.plate([[-9, 5, 5], [-5, 9, 8.4], [2, 8.4, 8], [8, 4.4, 4.4], [15, 4, 4], [18, 2, 2]], 0x8cbf4e, { n: 7 })); });
    k.clay('spill', { at: [px - 52, knoll(px, pz), pz + 8], scale: 1.25, res: 1.6, soft: 0.5, turn: 0.2 }, (c) => {
      for (let i = 0; i < 17; i++) { const u = hash(i, 3) * 2 - 1, r = 2.9; ball(c, u * 15, r + (i % 3 === 0 ? 4.4 : 0) * (1 - Math.abs(u)), (hash(i, 5) - 0.5) * 13 * (1 - 0.5 * Math.abs(u)), r, i % 4 ? 0x5a62a4 : 0x86a8d0); }
      leaf(c, [15, 7, 5], [-50, 0, 20], 7); leaf(c, [4, 9, -4], [-30, 20, 80], 6, DEEP);
c.tube([[-12, 3, 0], [-19, 7, 2], [-23, 3, 3], [-27, 1.2, 2], [-32, 5.4, 0], [-36, 5.8, 0], [-38, 2.4, 1], [-43, 1.2, 1], [-48, 4.6, 0], [-52, 5, 0], [-54, 2, 1]], [0.9, 0.9, 0.9, 0.9, 0.8, 0.8, 0.7, 0.7, 0.6, 0.6, 0.4], 0x55703a); leaf(c, [-27, 4.4, 3], [-40, 0, 160], 4.4); leaf(c, [-43, 4, 2], [-40, 0, 200], 3.6, DEEP);
    });

    // Far fields on either side, below the brow of the knoll.
    k.land({ rect: [-2600, -1500, 2600, -900], cell: 22, texel: 3, shade: 0.7, height: (x, z) => -280 + (150 + 130 * noise(x / 260 + 3, z / 300)) * smooth(330, 760, Math.abs(x)) * Math.max(0, 1 - ((z + 1200) / 300) ** 2), color: (x, z) => (noise(x / 150, z / 60) > 0.55 ? 0xc9b968 : 0x8fae6a) });
    // What leaps from the cups when they meet.
    DROPS.forEach((_, i) => { if (i) k.copy(`drop${i}`, 'drop0', { parent: 'ring', scale: 1.1 - 0.1 * i, group: 'drop0' }); else k.clay('drop0', { parent: 'ring', res: 2, shadow: false }, (c) => c.plate([[-2.6, 0.7, 0.7], [-0.6, 1.9, 1.9], [1, 1.6, 1.6], [3.4, 0.4, 0.4]], 0xb3263a, { n: 6 })); });

    ([[70, 440, 270, 3], [-190, 590, 380, 7], [-330, 330, 300, 9], [350, 380, 300, 12]] as const).forEach(([X, Y, w, seed], i) => cloud(k, `c${i}`, { at: on(X, Y, -900), w, h: w * 0.36, seed, colors: 'fair', curls: 0 }));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The cups meet over their heads; then the ring goes once round, and stops where it began.
    const [toast] = keys(t, [[0, 0], [0.09, 0], [0.14, -0.3], [0.175, 1], [0.3, 1], [0.37, 0]]), fast = Math.max(0, Math.min(1, (spin(t) - spin(Math.min(0.9999, t + 1 / DRAWINGS))) / 14));
    const beat = wave(t, 6), step = fast * wave(t, STEPS);
    r.turn('ring', 0, spin(t), 0);
    r.show('red.footL.s', false); r.show('red.footR.s', false);
    RING.forEach((d, i) => {
      const now = dance(d, toast, 0.5 * beat * (1 - Math.max(0, toast)), step, foot(t, 0, 0.6), foot(t, 0.5, 0.85)), a = d.place.at!, b = now.place.at!, lean = 13 * Math.max(0, toast), blink = Math.abs(t - [0.33, 0.06, 0.9][i]) < 0.012;
      r.move(d.n, b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      strike(r, d.n, REST[i].pose, now.pose);
      r.move(`cup${i}`, now.cup[0] - d.cup[0], now.cup[1] - d.cup[1], now.cup[2] - d.cup[2]);
      // Tipped toward each other; swung out by the turn.
      r.turn(`cup${i}`, (d.clink[2] > 9 ? -1 : 1) * lean * 0.5, 0, Math.sign(d.clink[0]) * lean);
      r.turn(`${d.n}.skirt`, 0, d.feet ? 0 : 14 * fast, 0); r.show(`${d.n}.blink`, blink); r.show(`${d.n}.face`, !blink);
    });
    const u = (t - 0.177) / 0.075;
    DROPS.forEach(([x, y, z], i) => { r.show(`drop${i}`, u >= 0 && u < 1); r.move(`drop${i}`, x * u, 292 + y * 4 * u * (1 - u) - 34 * u, z * u); });
    [0, 1, 2, 3].forEach((i) => r.move(`c${i}`, 24 * wave(time, 1, i * 0.27), 3 * wave(time, 1, i * 0.4)));
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.3) + 4 * Math.max(0, toast), -16 * Math.max(0, toast));
  },
  audio: { root: 'G3', scale: 'major', space: 0.35, layers: [{ type: 'strings', gain: 0.3 }, { type: 'harp', gain: 0.25 }, { type: 'breeze', gain: 0.25 }], events: [{ type: 'glass', gain: 0.4, at: 0.175 }, { type: 'laugh', gain: 0.3, at: 0.23 }, { type: 'whoosh', gain: 0.24, at: 0.57 }, { type: 'footstep', gain: 0.16, at: Array.from({ length: 15 }, (_, i) => (i + 23) / 48) }] },
});
