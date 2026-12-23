/**
 * Seven of Wands. One against six: he has the high ground and means to keep it. Kept from Smith's card:
 * the legs set wide on the green crag, one boot and one shoe because he had no time to dress, the green
 * tunic over yellow sleeves, the staff held slantwise across him, the frown, and six sprouting staves
 * that come up from below, held by people we never see. They stab, he parries, they come again.
 */
import type { Clay, P2, V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { pen, pleat, type Line } from '../../models/cloth';
import { cloud, ridge } from '../../models/nature';
import { joints, person, reach, SKIN, strike, look, type Place, type Pose } from '../../models/people';
import { face4, rustle, wand } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 80, TILT = 4, WOOD = 0xb0502f, DEG = Math.PI / 180;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (v: number, p: readonly (readonly [number, number])[]) => { let i = 1; while (i < p.length - 1 && v > p[i][0]) i++; const [a, b] = [p[i - 1], p[i]], t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };

// ---- the crag
/** Its skyline, from the scan, then on down to both sides; and how far toward us the turf goes before it breaks off. */
const CREST = [[-440, -330], [-300, -120], [-220, -44], [-150, 2], [-104, 24], [-80, 29], [-60, 38], [-40, 45], [-14, 46], [6, 49], [22, 47], [44, 38], [66, 34], [86, 30], [106, 22], [160, -4], [240, -60], [330, -160], [460, -340]] as const;
const EDGE = [[-440, 10], [-120, 14], [-74, 26], [-44, 46], [0, 64], [60, 68], [110, 60], [190, 44], [440, 10]] as const;
const top = (x: number, z: number) => line(x, CREST) - 0.17 * Math.max(0, z - 10) - 0.0075 * Math.max(0, -z - 4) ** 1.7 + 4 * (noise(x / 40 + 9, z / 34) - 0.5) * smooth(14, 40, z);

/** The broken cliff: where its faces meet [x at the turf, how far that edge stands out], how far down they break, and the cracks [edge, length, width]. */
const CLIFF = [[-440, 0], [-330, 24], [-236, -14], [-150, 20], [-108, -12], [-70, 13], [-48, -9], [-8, 14], [30, -12], [52, 9], [92, -8], [150, 14], [206, -12], [296, 18], [440, 0]] as const, DROPS = [0, 52, 120, 226, 470];
const CRACKS = [[2, 48, 3], [4, 50, 2.6], [6, 50, 2.6], [8, 48, 2.6], [10, 40, 2]] as const;
const corner = (i: number, j: number): V3 => {
  const [x, out] = CLIFF[i], e = line(x, EDGE), d = DROPS[j] * (j ? 0.72 + 0.56 * hash(i, j) : 1), h = (n: number) => (j ? hash(i, j, n) - 0.5 : 0);
  return [x * (1 + d * 0.0007) + d * 0.12 + 26 * h(3), top(x, e) - 2 - d, e + 7 + (j ? 13 + out * (0.9 + 0.35 * j) + (j & 1 ? 6 : -9) * (i % 3 ? 1 : -1.2) + d * 0.12 + 8 * h(5) : Math.max(0, out * 0.3))];
};

// ---- the man and his staff
const PLACE: Place = { at: [-19, 15, 0], rot: [0, 6, 0], scale: 2.13 };
const FEET: { R: V3; L: V3 } = { R: [-74, 41, -2], L: [33, 48.5, 8] };
/**
 * What he does, as numbers: where the right hand is (3), how the staff leans in degrees from upright and toward us at
 * its low end (2), how far below it the left hand is; the hips' place (3), body (3), head (3), a step to the side.
 */
const GUARD = [-41.5, 267.5, 21, 38, -10, 166, 0, 0, 0, 4, 6, -19, 6, -10, 6, 0];
const along = (a: readonly number[], d: number): V3 => { const s = Math.sin(a[3] * DEG), c = Math.cos(a[3] * DEG), p = a[4] * DEG; return [-s * d, c * Math.cos(p) * d, c * Math.sin(p) * d]; };
const solve = (a: readonly number[]): Pose => {
  const at = PLACE.at!, o: Place = { ...PLACE, at: [at[0] + a[6], at[1] + a[7], at[2] + a[8]] }, up = along(a, 1), low = along(a, -a[5]);
  let p: Pose = { body: [a[9], a[10], a[11]], head: [a[12], a[13], a[14]], footR: [0, -62, 0], footL: [0, 46, 0] };
  p = reach(p, o, 'footR', [FEET.R[0] - a[15], FEET.R[1] - a[15] * 0.4, FEET.R[2]], { bend: [-0.7, 0.1, 1] });
  p = reach(p, o, 'footL', FEET.L, { bend: [0.35, 0.1, 1] });
  p = reach(p, o, 'handR', [a[0], a[1], a[2]], { grip: up, bend: [-1, -0.45, 0.1] });
  return reach(p, o, 'handL', [a[0] + low[0], a[1] + low[1], a[2] + low[2]], { grip: up, bend: [0.5, -0.6, -0.2] });
};
const POSE = solve(GUARD);
/** The fight. A stab from the right, blocked and beaten down; one from the left, caught on the other end of the staff; back on guard. */
const FIGHT = [
  [0, ...GUARD], [0.15, ...GUARD],
  [0.21, -45, 271, 14, 33, -10, 166, -5, -2, -2, 1, 12, -14, 8, 16, 4, 0], // sees it coming, gathers himself
  [0.243, -45, 271, 14, 33, -10, 166, -5, -2, -2, 1, 12, -14, 8, 16, 4, 0],
  [0.262, -34, 247, 28, 47, -12, 150, 5, -5, 3, 8, 12, -24, 8, 10, 8, 0], // wood on wood
  [0.287, -36, 252, 26, 45, -12, 150, 3, -4, 2, 6, 11, -22, 6, 10, 8, 0],
  [0.325, -20, 233, 34, 50, -12, 146, 11, -9, 6, 12, 16, -30, 6, 10, 12, 0], // and down with it
  [0.44, -21, 236, 33, 49, -12, 146, 10, -8, 5, 11, 15, -29, 6, 8, 12, 0],
  [0.5, -46, 238, 26, 52, -8, 128, -3, -2, 0, 4, -4, -10, 6, -34, 2, 0],
  [0.52, -47, 236, 26, 54, -8, 122, -4, -2, 0, 4, -6, -8, 6, -36, 0, 0],
  [0.54, -50, 196, 36, 68, -8, 104, -12, -6, 4, 10, -14, -2, 6, -30, -4, 7], // the other end catches the next
  [0.562, -48, 201, 35, 66, -8, 104, -10, -5, 3, 8, -13, -4, 6, -30, -4, 7],
  [0.6, -56, 176, 42, 77, -8, 104, -18, -10, 6, 15, -18, 4, 4, -26, -8, 9],
  [0.71, -55, 179, 41, 76, -8, 104, -17, -9, 5, 14, -17, 3, 4, -26, -8, 9],
  [0.8, -43, 271, 18, 35, -10, 164, -2, 1, -1, 1, 4, -16, 2, -14, 5, 0], // up again, a breath too far
  [0.86, ...GUARD]];
const HEAD = 42, LENGTH = 263, TAIL = 330;

/** The others: [head on the card, foot on the card, depth of the head, thickness, seed, sprigs [how far down from the head, side]]. They lean in toward him. */
const STAVES: [number, number, number, number, number, number, number, [number, number][]][] = [
  [-84.5, 180, -104, 12, 58, 4.8, 4, [[0.2, -1], [0.29, 1]]], [-68, 151, -51.6, 1, 64, 4.7, 7, [[0.27, -1], [0.49, 1]]], [-26.4, 96, -19, 1, 74, 4.8, 2, [[0.33, 1]]],
  [-4.6, 87, 8.4, 1, 76, 4.6, 9, [[0.2, 1]]], [36.6, 138, 63.6, 1, 62, 4.6, 5, [[0.28, 1]]], [73, 105, 85.4, 1, 72, 4.7, 8, [[0.11, 1], [0.34, -1], [0.45, 1]]]];
const SHAFT = STAVES.map(([X, Y, fx, fy, z]) => { const a = onCard(X, Y, z, 366, TILT), b = onCard(fx, fy, z + 0.2 * (Y - fy), 366, TILT), l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), d: V3 = [(a[0] - b[0]) / l, (a[1] - b[1]) / l, (a[2] - b[2]) / l]; return { a, d, l }; });
/** Their jabs: [time, thrust along the staff, knocked aside in degrees]. */
const JABS: number[][][] = [
  [[0, 0, 0], [0.5, 0, 0], [0.555, -16, 0], [0.585, 26, 0], [0.62, 20, 1], [0.7, -10, 3], [0.82, 0, 0]],
  [[0, 0, 0], [0.43, 0, 0], [0.49, -26, -1], [0.518, -28, -1], [0.54, 45, 0], [0.562, 41, 1], [0.6, 14, 5], [0.65, -6, 7], [0.72, -8, 6], [0.88, 0, 0]],
  [[0, 0, 0], [0.28, 0, 0], [0.32, -10, 0], [0.35, 16, 1], [0.42, 8, 0], [0.5, 0, 0]],
  [[0, 0, 0], [0.62, 0, 0], [0.66, -10, 0], [0.69, 18, -1], [0.76, 6, 0], [0.84, 0, 0]],
  [[0, 0, 0], [0.14, 0, 0], [0.2, -28, 1], [0.24, -30, 1], [0.262, 46, 0], [0.287, 42, 0], [0.325, 8, -7], [0.37, -6, -9], [0.45, -6, -7], [0.6, 0, 0]],
  [[0, 0, 0], [0.27, 0, 0], [0.325, -12, -5], [0.4, -8, -4], [0.52, 0, 0], [0.74, 14, 1], [0.8, 4, 0]]];
/** Splinters where wood meets wood: [when, where]. */
const HITS: [number, V3][] = [[0.262, [29, 186, 52]], [0.54, [-74, 206, 48]]];

const GREEN = 0x7fa04a, SLEEVE = 0xe0c258, HOSE = 0xe58545, HAIR = 0x33232c, STONE = 0xd2c6d2, STEEL = 0x9fb4c4, TURF = [0x86a74e, 0x9cb85c, 0x6f8f42];

// ---- his clothes, with Smith's own strokes on them
const INK = 0x2f4428, SEAM = 0x8f3f28;
/** A stroke of the pen that swells and thins out again. */
const swept = (w: number, ...p: P2[]): Line[] => p.slice(1).map((q, i) => ({ p: [p[i], q], w: w * (0.6 + 0.4 * Math.sin((Math.PI * (i + 0.5)) / (p.length - 1))) }));
/** Strokes on something round: x runs along its girth, `r` its radius, 0 in front. */
const round = (r: number, lines: Line[]): ((x: number, y: number, z: number) => boolean) => { const on = pen(lines); return (x, y, z) => on(Math.atan2(x, z) * r, y); };
/** The tunic, on his chest: long folds down from the raised arm, short ones under the other, and those that gather at the belt on his left. */
const FOLDS = pen([
  ...swept(0.78, [-10.6, 28], [-9.4, 22], [-8.6, 15.6], [-8.7, 9.6], [-9.6, 4.6]), ...swept(0.68, [-7.4, 29], [-6.5, 23.4], [-6.3, 18], [-7, 13]),
  ...swept(0.78, [9.6, 14.6], [9, 10.4], [7.4, 6.2], [4.6, 2.8], [1, 0.4]), ...swept(0.68, [6.2, 12], [5.4, 8.4], [3, 5.6], [-0.6, 3.8]), ...swept(0.6, [-6.6, 6], [-5.4, 3], [-5.2, -0.4]),
  ...swept(0.62, [9.8, 25.4], [8, 22.4], [7.2, 18.4])]);
const tunic = (x: number, y: number, z: number): number => (z > 0 && FOLDS(x, y) ? INK : GREEN);
/** The short sleeve: folds from the shoulder, a crease or two across, and the stitched hem. */
const CAP = round(6.2, [...[-15, -8.6, -2.4, 3.4, 9.6, 15].flatMap((x, i) => swept(0.5, [x * 0.7, 2.4 - (i % 2)], [x * 0.9, -2.4], [x + (i % 2 ? 0.8 : -0.8), -6.4 - (i % 3)])), ...[-12, -5, 6, 13].flatMap((x, i) => swept(0.42, [x - 3, -7.4 - (i % 2) * 0.6], [x, -8.6], [x + 3.2, -8]))]);
/** Hose: they drag at the knee and lie in rings above the shoe. */
const THIGHS = round(5.4, [...swept(0.45, [-5, -14], [-1.4, -15.8], [2.6, -15.4]), ...swept(0.4, [-3.4, -17.6], [0.4, -18.6], [4, -17.4]), ...swept(0.42, [4.8, -5], [3.4, -9], [3.6, -12.6]), ...swept(0.42, [-6.4, -5], [-5, -8.4], [-5.4, -11.6])]);
const SHINS = round(3.9, [...swept(0.42, [-3.6, -1.6], [0, -3], [3.6, -2]), ...swept(0.38, [-2.4, -4.6], [0.8, -5.6], [4.4, -4.6]), ...swept(0.36, [-4.4, -15.4], [-1, -16.6], [2.8, -15.6]), ...swept(0.36, [-3, -18.4], [0.4, -19.4], [4, -18.2])]);
/** The yellow sleeves crumple on both sides of the elbow. */
const ARMS = round(3.7, [-9, -3, 3, 9].flatMap((x, i) => swept(0.42, [x - 1.6, -17 + (i % 2) * 1.4], [x + 0.4, -15.8 + (i % 2) * 1.4], [x + 2.6, -16.4 + (i % 2) * 1.4]))), FORES = round(3.5, [-8, -2.4, 3.2, 8.8].flatMap((x, i) => swept(0.42, [x - 1.8, -4 - (i % 2) * 2], [x + 0.2, -5.2 - (i % 2) * 2], [x + 2.2, -4.4 - (i % 2) * 2])));
/** The skirt of the tunic: pleats that lie out over each thigh and sink between them, drawn down to his right as he twists. Its hem bows up over the legs. */
const PLEATS = 17, HEM = [0, 0.16, 0.36, 0.58, 0.79, 0.86, 0.915, 1], HIP = joints({ ...POSE, hips: [0, 0, 0] });
const skirt = (q: number, v: number, i: number): V3 => {
  const a = ((q + 0.35 * (hash(i, 31) - 0.5) * (Number.isInteger(q) ? 1 : 0)) / PLEATS) * 6.2832 - 0.34 * v, X = Math.sin(a), Z = Math.cos(a), out = (Math.round(q * 2) & 1 ? 1 : -1) * (0.15 + 1.05 * v) * (0.7 + 0.6 * hash(i, 33)), bow = Math.exp(-(((Math.abs(a > Math.PI ? a - 6.2832 : a) - 0.95) / 0.5) ** 2)), y = 1.4 - v * (16.2 - 5 * bow + 0.9 * hash(i, 32));
  let r = 1 / Math.hypot(X / (9.6 + 3.4 * v), Z / (7.8 + 2.6 * v));
  if (y < -1) for (const s of ['L', 'R'] as const) { const A = HIP[`leg${s}`], B = HIP[`shin${s}`], t = Math.max(0, Math.min(1, (y - A[7]) / (B[7] - A[7]))), x = A[3] + (B[3] - A[3]) * t, z = A[11] + (B[11] - A[11]) * t, side = x * Z - z * X, R = (s === 'R' ? 11.8 : 11) - 1.4 * t; if (Math.abs(side) < R) r = Math.max(r, x * X + z * Z + Math.sqrt(R * R - side * side)); }
  return [X * (r + out), y, Z * (r + out)];
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xb9dfe8], [0, 0xa6d8e8], [0.2, 0x8dcde4], [0.55, 0x6db8d8], [1, 0x4f9fc8]] });
    k.light({ dir: [-0.52, 0.66, 0.62], tones: 'day', ink: 0.55, area: { r: 240, at: [0, 120, 0] }, fog: { color: 0xb4dfe9, near: 700, far: 3200, max: 0.7 } });
    k.world({ eye: [10, 178, 560], at: [0, 172, 0], fit: [240, 350], yaw: 40, pitch: [-14, 32] });

    // The crag: turf on top, pale broken rock below it, down into the valley.
    k.land({ rect: [-440, -240, 440, 90], cell: 5, texel: 1, height: (x, z) => (z > line(x, EDGE) + 1 ? -460 : top(x, z)), color: (x, z) => {
      if (z > 5 * Math.floor((Math.min(line(x - 5, EDGE), line(x + 5, EDGE)) + 1) / 5) + 0.5) return STONE; // the drop, hidden behind the rock
      const n = noise(x / 90 + 2, z / 26 + 7) * 0.75 + noise(x / 30, z / 11) * 0.25;
      return n > 0.6 ? TURF[1] : n < 0.33 ? TURF[2] : TURF[0];
    } });
    k.clay('rock', { res: 0.4, soft: 0.5, turn: 0.5, shadow: false }, (c) => {
      // Few faces, each tilted its own way, cracked where they meet.
      for (let i = 0; i < CLIFF.length - 1; i++) for (let j = 0; j < DROPS.length - 1; j++) {
        const A = corner(i, j), B = corner(i + 1, j), C = corner(i, j + 1), D = corner(i + 1, j + 1), n = hash(i, j, 7), green = A[0] > 60 && j < 2, a = green ? TURF[n > 0.5 ? 2 : 0] : n > 0.86 ? STEEL : STONE, b = green && j ? STONE : a;
        if ((i + j) & 1) { face4(c, A, B, C, C, a); face4(c, B, D, C, C, b); } else { face4(c, A, B, D, D, a); face4(c, A, D, C, C, b); }
      }
      for (const [i, l, w] of CRACKS) { const A = corner(i, 0), B = corner(i, 1), q = l / (A[1] - B[1]), E: V3 = [A[0] + (B[0] - A[0]) * q, A[1] - l, A[2] + (B[2] - A[2]) * q + 1]; face4(c, [A[0] - w, A[1], A[2] + 0.8], [A[0] + w, A[1], A[2] + 0.8], E, E, 0x5f5368); }
    });
    // The turf laps over the edge and hangs in tongues.
    k.clay('lip', { res: 0.4, soft: 0.5, turn: 0.3, ink: false, shadow: false }, (c) => {
      const lip: V3[][] = [];
      for (let x = -430, i = 0; x < 430; x += 7 + 11 * hash(i, 21), i++) {
        const e = line(x, EDGE), y = top(x, e), drop = (i & 1 ? 2 + 3 * hash(i, 22) : 6 + 12 * hash(i, 22) ** 1.5) * (1 + 2.4 * smooth(50, 130, x)), n = Math.max(0, CLIFF.findIndex((q) => q[0] > x) - 1), A = corner(n, 0), B = corner(n + 1, 0), C = corner(n, 1), D = corner(n + 1, 1), u = (x - A[0]) / (B[0] - A[0]), v = (drop + 2) / 52;
        lip.push([[x, top(x, e - 5) + 0.6, e - 5], [x, y - 0.6, Math.max(e + 8.4, A[2] + (B[2] - A[2]) * u + 1.4)], [x + drop * 0.25, y - drop, (A[2] + (B[2] - A[2]) * u) * (1 - v) + (C[2] + (D[2] - C[2]) * u) * v + 2.4]]);
      }
      for (let i = 0; i < lip.length - 1; i++) { const [P, Q] = [lip[i], lip[i + 1]]; face4(c, P[0], Q[0], P[1], Q[1], TURF[0], [0, 1, 0]); face4(c, P[1], Q[1], P[2], Q[2], TURF[i % 3 ? 0 : 2]); }
    });
    // The country far below, in haze, its horizon just hidden behind the crag.
    const FAR = -2700, y0 = onCard(0, 8, FAR, 366, TILT)[1];
    k.land({ rect: [-3000, FAR, 3000, 200], cell: 40, texel: 4, shade: 0.7, height: (x, z) => y0 + 50 * noise(x / 260 + 4, z / 220), color: (x, z) => { const n = noise(x / 210, z / 130 + 3); return n > 0.62 ? 0xa8bf74 : n < 0.34 ? 0x7f9f64 : 0x93b06a; } });
    for (const [i, x, w, s] of [[0, -1500, 2600, 3], [1, 1300, 2900, 6]] as const) ridge(k, `far${i}`, { kind: 'fells', w, h: 95, seed: s, at: [x, y0 - 10, FAR + 60 - 60 * i], colors: [0x8fb0b8, 0x7ba2b0] });

    // Staves from below. Every sprig is a copy of the one on his own.
    const g = along(GUARD, -(LENGTH - HEAD));
    wand(k, 'staff', { at: [GUARD[0] + g[0], GUARD[1] + g[1], GUARD[2] + g[2]], rot: [GUARD[4], 0, GUARD[3]], length: LENGTH, thick: 4.1, seed: 6, grip: 0, leaves: 1, wood: 0xa94a2c, pop: true });
    const twig = (n: string, j: number, at: V3, z: number, scale: number) => k.copy(`${n}.leaf${j}`, 'staff.leaf0', { parent: n, at, rot: [6, -z / 5, z], scale, shadow: n === 'staff' });
    ([[0.15, 1], [0.9, -1]] as const).forEach(([h, s], j) => twig('staff', j + 1, [s * 3.8, LENGTH * (1 - h), 1.5], -56 * s, 0.8));
    SHAFT.forEach(({ a, d, l }, i) => {
      const [, , , , , thick, seed, sprigs] = STAVES[i], length = l + TAIL, n = `w${i}`;
      wand(k, n, { at: [a[0] - d[0] * length, a[1] - d[1] * length, a[2] - d[2] * length], rot: [Math.atan2(d[2], d[1]) / DEG, 0, -Math.asin(d[0]) / DEG], length, thick, seed, grip: 0, leaves: 0, wood: WOOD, shadow: false });
      twig(n, 0, [0, length, 0], i & 1 ? 14 : -10, 0.8);
      sprigs.forEach(([h, s], j) => twig(n, j + 1, [s * thick * 0.9, length - l * h, 2], -58 * s, 0.62));
    });

    // Him.
    person(k, 'm', POSE, {
      ...PLACE, skin: SKIN.fair, face: { mood: 'stern', gaze: true }, hair: { style: 'short', color: HAIR },
      top: { color: GREEN, paint: tunic, sleeve: SLEEVE, sleeves: 'tight', cuff: 0xf0dc8c, neck: 'v', trim: 0xefd877 },
      legs: { color: HOSE, shoe: 'shoe', shoeColor: 0xb8402f }, hands: { L: 'fist', R: 'fist' },
    });
    // Dark curls to the jaw, blown to one side.
    k.clay('curls', { parent: 'm.skull', group: 'm.hair', res: 2.6, soft: 0.5, turn: 0.2 }, (c) => {
      const lock = (x: number, y: number, z: number, ax: number, az: number, l: number, w = 1.5) => c.at([x, y, z], [ax, 0, az], () => c.plate([[-1.6, w * 1.1, w], [l * 0.45, w, w * 0.8], [l * 0.8, w * 0.6, w * 0.5], [l, 0.2, 0.2]], HAIR, { n: 5 }));
      for (const [x, z, a, l] of [[-4.4, 0, 74, 5.4], [-3.2, 3, 58, 4.8], [-0.4, 4, 48, 4.4], [2.4, 3, -52, 4], [4, 1, -74, 4.4], [0.4, -2, 40, 4], [-2.8, -4, 60, 5], [3, -4, -56, 4.6], [-1.6, 0.6, 34, 5.6], [1.2, 0.4, -4, 5], [3, -1, -34, 4.6], [-0.6, -3, 22, 5]] as const) lock(x, 15.8 - Math.abs(x) * 0.26, z, -8 - z * 3, a, l, 2);
      for (const [x, y, z, a, l] of [[-5.4, 13, 1.8, 118, 5.6], [-5.8, 10, 0.6, 112, 6.8], [-5.6, 7, -1.4, 124, 6.8], [-5, 4.6, -3.4, 116, 6.4], [5.4, 13, 1.8, 206, 5], [5.8, 10.4, 0.4, 190, 5.6], [5.8, 7.4, -1.4, 186, 6], [5, 5, -3.6, 176, 5.4], [3.4, 14.4, 4.6, 218, 3.4], [-2.4, 14.6, 5, 128, 3.2]] as const) lock(x, y, z, 0, a, l, 1.8);
      for (const x of [-4, -1.4, 1.4, 4]) lock(x, 5, -6.6, -14, 176 - x * 5, 6.4, 2.1);
    });
    // One boot, on his left, its top turned down.
    k.clay('boot', { parent: 'm.shinL', group: 'm', res: 2, soft: 0.5 }, (c) => { c.plate([[-29, 3.4, 4], [-22, 3.9, 4.5, 0, -0.5], [-17, 4.6, 5.2, 0, -0.5]], 0x8e352c, { n: 8 }); c.plate([[-20, 5.4, 6, 0, -0.5], [-16.4, 5, 5.6, 0, -0.5]], 0x6f2a2a, { n: 7, turn: 10 }); });
    k.clay('bootfoot', { parent: 'm.footL', group: 'm', res: 1.8, soft: 0.5 }, (c) => c.profile([[-4.6, -5.6], [-4.4, 3], [2.8, 3.4], [7.4, -1.4], [15.4, -4], [16, -5.6]], (x, z) => Math.abs(x) - 3.7 + Math.max(0, z - 4) * 0.2, 0x8e352c));
    // Short sleeves of the tunic, dark inside.
    for (const [s, x] of [['L', 1], ['R', -1]] as const) k.clay(`cap${s}`, { parent: `m.arm${s}`, group: 'm', res: 2.6, soft: 0.5 }, (c) => {
      c.plate([[-12.6, 7, 7.3, x * 0.4], [-10.6, 6.7, 7, x * 0.4], [-7, 6.1, 6.4, x * 0.4], [-1, 5.4, 5.8], [2.8, 3.6, 4.4], [4.6, 1.4, 2.4]], (X, y, z) => (y < -12.2 ? 0x3f5630 : (y > -11.2 && y < -10.2) || CAP(X, y, z) ? INK : GREEN), { n: 9 });
    });
    for (const [s, x] of [['L', 1], ['R', -1]] as const) k.clay(`hip${s}`, { parent: `m.leg${s}`, group: 'm', res: 1.4, soft: 0.5 }, (c) => c.plate([[-15.4, 6.6 - 0.2 * x, 7.3 - 0.3 * x], [-4, 7.3 - 0.4 * x, 7.7 - 0.7 * x, x * 0.6], [3, 6.4, 7], [6, 4, 5]], (_x, y) => (y < -13.6 ? INK : GREEN), { n: 8 }));
    // It bags over the belt; under it the skirt stands out.
    k.clay('blouse', { parent: 'm.body', group: 'm', res: 2.6, soft: 0.5 }, (c) => c.plate([[-1.6, 10.2, 8.4], [1.2, 11.5, 9.5], [6, 9.9, 8.1], [11, 8.9, 7]], (x, y, z) => (y < -0.7 ? INK : tunic(x, y, z)), { n: 10, turn: 18 }));
    k.clay('skirt', { parent: 'm.hips', group: 'm', res: 2, turn: 0.2 }, (c) => pleat(c, PLEATS, HEM, 1.1, skirt, (i) => [[[0.02, 0.86, 0.34], [0.3, 0.86, 0.26], [0, 0.6, 0.3]][i % 3] as [number, number, number]], (_i, crease, v, face) => (face > 0 ? 0x3f5630 : v > 0.86 && v < 0.915 ? INK : crease && v < 0.86 ? INK : GREEN)));
    // The slit at his throat is laced, in haste: two crossings and the ends left hanging.
    k.clay('lace', { parent: 'm.body', group: 'm', res: 3, soft: 0.5 }, (c) => {
      const w = (y: number) => 0.9 + ((y - 21) / 9.5) * 3.4, z = (y: number) => 9 - 0.36 * (y - 20), cord = (...p: V3[]) => c.tube(p, p.map(() => 0.5), 0x7a3a2a);
      for (const [y, Y] of [[22.4, 25.2], [25.2, 28.2]]) for (const s of [-1, 1]) cord([s * w(y), y, z(y)], [-s * w(Y), Y, z(Y)]);
      cord([-0.9, 22.4, z(22.4)], [-2, 19.4, 9.1], [-1.8, 15.4, 9]); cord([0.9, 22.4, z(22.4)], [0.4, 18.6, 9.3], [1.2, 14.4, 8.9]);
      for (const [x, y] of [[-1.8, 15], [1.2, 14]]) c.ball(x, y, 9, 0.8, 0xefd877);
    });
    // The same strokes on hose and sleeves, on a skin of their own.
    const skin = (n: string, parent: string, rings: number[][], on: (x: number, y: number, z: number) => boolean, col: number, ink: number, sides: number) => k.clay(n, { parent, group: 'm', res: 2.6, soft: 0.5 }, (c: Clay) => c.plate(rings, (x, y, z) => (on(x, y, z) ? ink : col), { n: sides }));
    for (const s of ['L', 'R']) {
      skin(`thigh${s}`, `m.leg${s}`, [[-20, 4.8, 5.2, 0, 0.4], [-6, 6.2, 6.6], [-3, 6, 6.4]], THIGHS, HOSE, SEAM, 8);
      skin(`calf${s}`, `m.shin${s}`, [[-21, 3, 3.4, 0, -0.5], [-19, 3.2, 3.7, 0, -0.6], [-9, 4.2, 4.7, 0, -1], [-1, 3.7, 3.9], [2.4, 3, 3.2]], SHINS, HOSE, SEAM, 8);
      skin(`crook${s}`, `m.arm${s}`, [[-18, 3.3, 3.6], [-12, 3.8, 4.3]], ARMS, SLEEVE, 0x96702c, 7); skin(`wrist${s}`, `m.fore${s}`, [[-12, 3.05, 3.55], [-3, 3.75, 4.1], [-1, 3.6, 4]], FORES, SLEEVE, 0x96702c, 7);
    }
    for (const h of [0, 1]) for (let i = 0; i < 6; i++) k.clay(`chip${h}${i}`, { res: 1.6, soft: 0.5 }, (c) => c.box(0, 0, 0, 1.6, 4 + 3 * hash(i, h), 1.4, 0, i % 2 ? 0xe9b777 : WOOD));
    cloud(k, 'c0', { kind: 'wisp', at: [-190, 640, -900], w: 520, seed: 3 }); cloud(k, 'c1', { kind: 'wisp', at: [420, 1080, -1000], w: 640, seed: 7 }); cloud(k, 'c2', { kind: 'wisp', at: [980, 430, -1100], w: 520, seed: 4 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), a = keys(t, FIGHT), quiet = bump(t, 0.8, 1) + bump(t, 0, 0.16), breath = wave(t, 5);
    a[9] += 1.3 * breath; a[1] += 0.9 * breath * quiet; a[12] -= 1.2 * breath;
    strike(r, 'm', POSE, solve(a)); r.move('m', a[6], a[7], a[8]); // his skirt flies out as he throws himself about
    r.scale('skirt', 1 + 0.011 * Math.abs(a[6])); r.turn('skirt', 0, 0, 0.35 * Math.abs(a[6]));
    const low = along(a, -(LENGTH - HEAD)), g = along(GUARD, -(LENGTH - HEAD));
    r.move('staff', a[0] + low[0] - GUARD[0] - g[0], a[1] + low[1] - GUARD[1] - g[1], a[2] + low[2] - GUARD[2] - g[2]); r.turn('staff', a[4] - GUARD[4], 0, a[3] - GUARD[3]);
    // Eyes first: they find the next staff before he moves.
    const shut = [0.09, 0.47, 0.9].some((b) => Math.abs(t - b) < 0.008); r.show('m.blink', shut); r.show('m.face', !shut); look(r, 'm', t > 0.17 && t < 0.4 ? 1 : t > 0.45 && t < 0.72 ? -1 : 0, shut);
    SHAFT.forEach(({ d }, i) => {
      const [up, side] = keys(t, JABS[i]), u = up + 3 * wave(t, 2 + (i % 3), i * 0.37);
      r.move(`w${i}`, d[0] * u, d[1] * u, d[2] * u); r.turn(`w${i}`, 0, 0, side + 0.5 * wave(t, 1 + (i % 2), i * 0.21));
      rustle(r, `w${i}`, t, { leaves: STAVES[i][7].length + 1, beats: 2 + (i % 3) });
    });
    rustle(r, 'staff', t, { leaves: 3 });
    HITS.forEach(([at, p], h) => { for (let i = 0; i < 6; i++) { const s = (t - at) * LOOP, n = `chip${h}${i}`, on = s > -0.01 && s < 0.85, x = hash(i, h, 1) - 0.5, y = hash(i, h, 2); r.show(n, on); if (on) { r.move(n, p[0] + x * 130 * s, p[1] + (50 + 70 * y) * s - 190 * s * s, p[2] + (20 + 50 * y) * s); r.turn(n, 500 * s * x, 0, 700 * s * (y - 0.4)); } } });
    for (let i = 0; i < 3; i++) r.move(`c${i}`, 16 * wave(time, 1, i * 0.3), 0);
    r.camera(4 * wave(time, 1) , 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.3, layers: [{ type: 'gale', gain: 0.35 }, { type: 'cloth', gain: 0.2 }, { type: 'drone', gain: 0.2, tone: 0.3 }], events: [{ type: 'knock', gain: 0.75, at: HITS.map(([at]) => at) }, { type: 'whoosh', gain: 0.3, at: [...HITS.map(([at]) => at - 0.048), 0.715] }] },
});
