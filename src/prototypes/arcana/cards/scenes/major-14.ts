/**
 * XIV Temperance. An angel pours the same water from cup to cup for ever, one foot on land and one in the
 * pool. Kept from Smith's card: red wings, sun disc on the brow and rays round the head, white robe with the
 * triangle in its square, irises, the path between two blue peaks to a crown of light.
 */
import { hash, noise } from '../../engine/color';
import { curve, facet, type P2, type V3 } from '../../engine/clay';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { pen, pleat } from '../../models/cloth';
import { boulders, hills, ridge, turf, tuft, winding, withPath } from '../../models/nature';
import { idle, level, person, POSES, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { cup } from '../../models/regalia';
import { beatWings, wings } from '../../models/wings';

const LOOP = 8, DRAWINGS = 64, WATER = 32, DROPS = 13, GLINTS = 4, H = 23.5;
const PLACE: Place = { at: [-4, 40, 0], scale: 2.24, sex: 'woman' };
const LOW: V3 = [0.80, 0.57, 0.18], HIGH: V3 = [-0.93, 0.32, 0.2];
/** `up`: how far she lifts the upper cup away from the lower one. */
const pour = (up: number, breath: number): Pose => {
  let p: Pose = { ...POSES.stand, body: [2 + breath * 0.8, 0, -1.5 * up], head: [9 - 3 * up, -6, 2] };
  p = { ...reach(p, PLACE, 'footR', [-7, 36, 22], { bend: [-0.2, 0.2, 1] }), footR: [14, 0, 0] };
  p = { ...reach(p, PLACE, 'footL', [38, 49, -4], { bend: [0.5, 0.2, 1] }), footL: [0, 24, 0] };
  p = reach(p, PLACE, 'handR', [-38 - 3 * up, 172 - 3 * up + breath, 46], { grip: LOW, bend: [-0.8, -0.5, -0.4] });
  return reach(p, PLACE, 'handL', [37 + 7 * up, 204 + 38 * up + breath, 46], { grip: HIGH, bend: [0.9, -0.3, -0.3] });
};
const POSE = pour(0, 0);
/** Where the water leaves one cup and enters the other. */
const lips = (p: Pose): [V3, V3] => { const a = spot(p, PLACE, 'handL', [0, -4.6, 0]), b = spot(p, PLACE, 'handR', [0, -4.6, 0]), f = H * 0.44 * 2.24; return [[a[0] + HIGH[0] * f, a[1] + HIGH[1] * f - 3, a[2] + HIGH[2] * f + 2], [b[0] + LOW[0] * f, b[1] + LOW[1] * f, b[2] + LOW[2] * f + 2]]; };

// ---- the robe: one piece from the breast to the shins, in Smith's long pleats
const WHITE = 0xf6f2ef, COOL = 0xd6ccd8, DEEP = 0xb9adc2, INK = 0x3a2c40, S = PLACE.scale!, TOP = 224;
/** Down a table of [y, value], straight from one to the next. */
const down = (t: readonly P2[], y: number): number => { let i = 0; while (i < t.length - 2 && y < t[i + 1][0]) i++; const [a, b] = [t[i], t[i + 1]], u = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0]))); return a[1] + (b[1] - a[1]) * u; };
const LEFT: readonly P2[] = [[224, -25], [196, -26], [160, -29.5], [130, -31], [105, -33], [80, -37.6], [62, -40]], RIGHT: readonly P2[] = [[224, 17.6], [196, 21], [160, 28], [130, 33], [105, 37], [80, 42], [62, 44.6]], FRONT: readonly P2[] = [[224, 21.8], [196, 23], [160, 25], [130, 28], [105, 30], [62, 34]], BACK: readonly P2[] = [[224, 16], [196, 17], [130, 21], [62, 27]];
/** The pleats in front, traced from the card, left to right: x at 224, 196, 160, 130, 105, 80 and 60; where the pen sets in and lifts; the cloth to the right of the line, above and below 118. */
const TRACED: readonly (readonly [readonly number[], number, number, number, number])[] = [
  [[-23.6, -24.6, -27, -28, -29.5, -32, -33.6], 200, 40, COOL, WHITE], [[-20.8, -21.6, -23.5, -23.2, -23, -23.4, -24], 230, 40, COOL, COOL], [[-17.6, -18, -19, -18.8, -17.6, -17.3, -15], 215, 40, WHITE, WHITE], [[-13.6, -13.6, -13, -12.8, -12.5, -12.4, -11], 230, 141, COOL, WHITE],
  [[-9.8, -9.6, -9, -8.9, -8, -7, -6], 230, 63, COOL, COOL], [[-5.4, -4.8, -3, -2.5, -1.5, -1, 0], 210, 40, COOL, DEEP], [[-1.6, -1, 1, 2, 2.6, 3.6, 5.5], 230, 40, WHITE, WHITE], [[2.4, 3.4, 6, 7.2, 7.8, 8.6, 9.5], 205, 121, COOL, WHITE],
  [[6.4, 8, 10.8, 11.6, 12.4, 13.6, 15.4], 230, 40, COOL, COOL], [[10, 12, 15.6, 17, 18, 18.6, 20], 230, 93, DEEP, COOL], [[13, 16.2, 20.6, 22.4, 24, 26, 28], 215, 40, WHITE, WHITE], [[15.4, 18.8, 24.6, 27.6, 30, 33, 35.4], 146, 69, COOL, COOL], [[16.8, 20.4, 27, 31.4, 34.6, 39, 41.6], 112, 78, DEEP, COOL],
];
const FRONTS = TRACED.length, FOLDS = FRONTS + 13, AT = [224, 196, 160, 130, 105, 80, 60], CUTS = [0, 0.14, 0.3, 0.42, 0.52, 0.63, 0.74, 0.86, 0.95, 1];
/** How far down the robe comes: a wavy line, highest at the sides, lowest over the shin in the water. */
const HEM: readonly P2[] = [[46, 77], [40, 74], [34, 68.5], [27, 62], [16, 59.4], [6, 59], [-3, 61.4], [-9, 59.6], [-14, 57.6], [-20, 61], [-24, 63], [-30, 64], [-31.5, 71], [-40, 75]];
/** Pleat q (whole = its root), v down the robe: a point of the card. */
const robe = (q: number, v: number): V3 => {
  const i = Math.floor(q + 1e-6) % FOLDS, out = q - Math.floor(q + 1e-6), B = 1.7, box = (y: number) => { const l = down(LEFT, y), r = down(RIGHT, y); return [(l + r) / 2, (r - l) / 2]; };
  const line = (n: number, y: number): number => { if (n < FRONTS) { const [c, w] = box(y), x = down(AT.map((Y, m): P2 => [Y, TRACED[n][0][m]]), y) - c; return Math.acos(Math.max(-0.999, Math.min(0.999, Math.sign(x) * Math.abs(x / w) ** B))); } const a = line(FRONTS - 1, y), b = line(0, y) - 2 * Math.PI; return a + ((b - a) * (n - FRONTS + 1 + 0.35 * (hash(n, 3) - 0.5))) / (FOLDS - FRONTS + 1); };
  const turn = (y: number) => { const a = line(i, y); return a + ((i + 1 < FOLDS ? line(i + 1, y) : line(0, y) - 2 * Math.PI) - a) * out; }, to = (a: number, y: number): [number, number] => { const [c, w] = box(y), C = Math.cos(a), N = Math.sin(a); return [c + Math.sign(C) * Math.abs(C) ** (1 / B) * w, Math.sign(N) * Math.abs(N) ** (1 / B) * down(N > 0 ? FRONT : BACK, y)]; };
  // Every pleat turns its inked edge to the viewer, left and right of the middle; at the sides they lie flat.
  const low = turn(62), hem = Math.sin(low) > 0 ? down(HEM, to(low, 62)[0]) : 74 + 3 * hash(i, 9), y = TOP - v * (TOP - hem), a = turn(y), [x, z] = to(a, y), C = Math.cos(a), N = Math.sin(a), side = Math.cos(line(i, 110)) > 0 ? 1 : -1;
  const d = (out > 0 ? side : -side) * (0.2 + 1.3 * v) * (0.6 + 0.8 * hash(i, 4)) * (1 - 0.6 * Math.abs(C));
  return [x + C * d, y + Math.max(0, v - 0.9) * 10 * (out > 0 ? -0.5 : 0.5), z + N * d];
};
/** Where along pleat i the pen touches it. */
const stroke = (i: number): P2 => { const [a, b] = i < FRONTS ? [TRACED[i][1], TRACED[i][2]] : [120 + 50 * hash(i, 1), hash(i, 2) < 0.6 ? 40 : 90]; return [(TOP - a) / 164, (TOP - b) / 164]; };
/** The colour of pleat i, v down the robe: each changes at a height of its own. */
const dye = (i: number, v: number): number => (i < FRONTS ? TRACED[i][v < 0.4 + 0.44 * hash(i, 6) ? 3 : 4] : [WHITE, COOL, WHITE, COOL, DEEP][i % 5]);
// ---- what the pen adds on the breast and the loose sleeves (in the joint's own space)
/** The pleats go on up to the yoke; over the seal the Name, read from the right: yod, he, vav, he. */
const ROOTS = TRACED.map(([x]) => (x[0] - PLACE.at![0]) / S), YOKE = [26.4, 28, 27, 23.4, 23.4, 23.4, 23.4, 23.4, 23.8, 28.4, 27, 25.6, 25];
const BREAST = pen([
  ...[0, 1, 2, 8, 9, 10].map((i) => ({ p: [[ROOTS[i] * 0.97, YOKE[i]], [ROOTS[i], 19]] as P2[], w: 0.27 })),
  ...[[4.2, 26.7, 4.2, 25.7], [2.6, 26.8, 0.8, 26.8], [2.6, 26.8, 2.6, 24.5], [0.9, 25.8, 0.9, 24.5], [-0.9, 26.8, -0.9, 24.5], [-2.5, 26.8, -4.3, 26.8], [-2.5, 26.8, -2.5, 24.5], [-4.2, 25.8, -4.2, 24.5]].map(([a, b, c, d]) => ({ p: [[a, b], [c, d]] as P2[], w: 0.27 })),
]);
const breast = (x: number, y: number, z: number): number => { if (y < 19 || z < 0) return WHITE; if (BREAST(x, y)) return INK; let i = -1; while (i < FRONTS - 1 && x > ROOTS[i + 1]) i++; return i >= 0 && y < YOKE[i] - 0.4 ? dye(i, 0) : WHITE; };
/** Gathers round a sleeve: `s` = the way round it (36 to the turn), y down the arm; short curved strokes, no two alike. */
const gathers = (seed: number, rows: readonly number[], long: readonly P2[]): ((s: number, y: number) => number) => {
  const f = pen([...rows.flatMap((y, i) => [0, 12, 24].map((o, j) => { const a = o - 18 + 7 * hash(i, j, seed), l = 6 + 3.6 * hash(i, j, seed + 1), b = 1 + 0.8 * hash(i, j, seed + 2), e = y + 0.8 * hash(i, j, seed + 3); return { p: [[a, e], [a + l * 0.3, e - b * 0.8], [a + l * 0.65, e - b], [a + l, e - 0.5 * b]] as P2[], w: 0.34 }; })), ...long.map(([a, y], i) => ({ p: [[a, y], [a + 0.8, y - 2.6], [a + 0.7, y - 5 - 2 * hash(i, seed)]] as P2[], w: 0.34 }))]);
  return (s, y) => (f(s, y) || f(s + 36, y) || f(s - 36, y) ? INK : WHITE);
};

const shore = (x: number) => -112 + 118 / (1 + Math.exp((26 - x) / 9)) + 26 / (1 + Math.exp((150 - x) / 30)) + 7 * Math.sin(x / 27);
/** The bank; it swells where her left foot stands. */
const land = (x: number, z: number) => { const d = shore(x) - z; return WATER - 9 + 21 * Math.min(1, Math.max(0, (d + 9) / 24)) + 5 * noise(x / 60, z / 50) * Math.min(1, Math.max(0, d / 60)) + 11 * Math.exp(-(((x - 45) / 22) ** 2) - (z / 17) ** 2); };
const PATH = winding([[-150, -90, 17], [-108, -150, 15], [-60, -250, 12], [-96, -390, 11], [-150, -560, 9], [-150, -820, 7]]);
const GRASS = turf([0x7f9e52, 0x9db35e, 0x67894a], { size: 90, marks: 0.16, mark: 0x4c6a40 });

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(2);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xe9e2da], [0, 0xe2d8d4], [0.25, 0xcfc6cb], [0.6, 0xa9a7bd], [1, 0x8288ab]] });
    k.light({ dir: [-0.5, 0.6, 0.65], tones: 'day', ink: 0.55, area: { r: 210, at: [0, 150, 0] }, fog: { color: 0xe2d8d4, near: 700, far: 2600, max: 0.55 } });
    k.world({ eye: [-30, 150, 540], at: [-2, 178, 0], fit: [250, 366], yaw: 40, pitch: [-10, 36] });

    // Pool and bank.
    k.water({ y: WATER, rect: [-900, -260, 900, 700], colors: [0x4a9fc6, 0x7cc0d8, 0xe9f5ef], scale: 5, swell: 0.8, shine: 0.22, ripples: [[-10, 37]] });
    k.land({ rect: [-700, -420, 700, 130], cell: 7, height: land, color: withPath((x, z, h) => (h < WATER + 5 ? 0xa98e68 : GRASS(x, z, h)), PATH, 0xd9b978, 0xa5834f) });
    hills(k, { at: [0, 36, -560], w: 2400, d: 360, h: 84, seed: 4, size: 260, paint: withPath(turf([0x86a358, 0xa3b867, 0x6c8c4e], { size: 150 }), PATH, 0xd9b978, 0xa5834f), top: (u) => 0.45 + 0.55 * Math.abs(u - 0.44) * 2.2 });
    ridge(k, 'peaks', { at: [-160, 20, -860], w: 330, h: 98, d: 70, peaks: 2, seed: 3, colors: [0x6fb4d8, 0x4a8ab8], top: () => 1 });
    ridge(k, 'far0', { at: [430, 10, -980], w: 760, h: 96, d: 90, peaks: 5, seed: 6, colors: [0x86bcd8, 0x679fc4] }); ridge(k, 'far1', { at: [-760, 10, -980], w: 800, h: 110, d: 90, peaks: 5, seed: 9, colors: [0x86bcd8, 0x679fc4] });

    // The crown of light at the end of the road.
    k.clay('dawn', { at: [-166, 112, -900], ink: false, shadow: false, res: 0.8 }, (c) => c.glow(6, () => { c.shape([-34, -22, -2, 34, 22, 2], (x, y, z) => Math.max((Math.hypot(x / 32, y / 19) - 1) * 19, Math.abs(z) - 1.6), 0xfae36e); }));
    for (const j of [0, 1]) k.clay(`beam${j}`, { at: [-166, 112, -903], ink: false, shadow: false, res: 0.8 }, (c) => c.glow(3, () => { for (let i = 0; i < 14; i++) c.at([0, 0, 0], [0, 0, (i + j / 2) * (360 / 14)], () => c.prism([[-1.7, 38], [1.7, 38], [0.9, j ? 62 : 74], [-0.9, j ? 62 : 74]], 'z', -1, 1, 0xd9a83a)); }));

    // Irises.
    const bed = (name: string, seed: number, n: number) => k.clay(name, { group: name, res: 0.9, turn: 0.35, back: false, shade: 0.5, wave: { from: [0, 10, 0], along: [0, 110, 0], amp: [4, 0, 2], cycles: 2, waves: 0.4, phase: seed * 0.21 } }, (c) => {
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1) - 0.5) * 92 + 6 * (hash(i, seed) - 0.5), z = (hash(i, seed + 1) - 0.5) * 34, h = 66 + 52 * hash(i, seed + 2), w = 3.4 + 1.8 * hash(i, seed + 3), b = (hash(i, seed + 4) - 0.5) * 22;
        c.at([x, 0, z], [0, (hash(i, seed + 5) - 0.5) * 50, 0], () => c.prism([[-w * 0.7, 0], [b * 0.35 - w, h * 0.5], [b * 0.75 - w * 0.7, h * 0.8], [b, h], [b * 0.7 + w * 0.6, h * 0.76], [b * 0.35 + w, h * 0.46], [w * 0.7, 0]], 'z', -0.7, 0.7, [0x4f8a4f, 0x6fa653, 0x3d7350][i % 3]));
      }
    });
    bed('i0', 1, 17); k.data.nodes[k.data.nodes.length - 1].at = [74, 30, -58];
    bed('i1', 2, 15); k.data.nodes[k.data.nodes.length - 1].at = [150, 30, -88];
    k.copy('i2', 'i0', { at: [236, 30, -62], scale: 0.92 }); k.copy('i3', 'i1', { at: [330, 30, -70] }); k.copy('i4', 'i0', { at: [-330, 30, -170] });
    const iris = (name: string, at: V3, s: number, stem: number) => { k.pivot(name, { at, scale: s }); k.clay(`${name}.f`, { parent: name, group: name, res: 1.6, turn: 0.3, shade: 0.4 }, (c) => {
      const Y = 0xf6d64c, D = 0xc9862e;
      c.limb([0, -stem, 0], [0, -3, 0], 1.4, 1.2, 0x5f9a50);
      for (const a of [-62, 0, 62]) c.at([0, 0, 1], [a ? 0 : -16, 0, a ? a * 1.9 : 180], () => { c.prism([[-1.4, 1], [-5.4, 8], [-3.6, 14], [0, 15.4], [3.6, 14], [5.4, 8], [1.4, 1]], 'z', -0.8, 0.8, Y); c.tint(() => c.prism([[-1, 2], [0, 9], [1, 2]], 'z', 0, 2, D)); });
      for (const [a, z] of [[-20, 0], [20, 0.6], [0, -2]]) c.at([0, 0, z], [0, 0, a], () => c.prism([[-1.4, 0], [-4.4, 7], [-1.8, 14], [1.4, 14.6], [4.4, 7], [1.4, 0]], 'z', -0.8, 0.8, 0xfae682));
    }); };
    iris('f0', [71, 139, -30], 0.92, 92); iris('f1', [53, 104, -22], 0.8, 66); iris('f2', [168, 134, -52], 0.92, 92);
    boulders(k, 's0', { at: [-62, WATER - 3, -106], w: 34, h: 15, n: 3, seed: 2, colors: [0xb39c86, 0x6d5a5e] }); boulders(k, 's1', { at: [66, WATER + 6, -4], w: 30, h: 15, n: 2, seed: 5, colors: [0xb8a27c, 0x6d5a5e] }); boulders(k, 's2', { at: [190, WATER - 2, 20], w: 46, h: 20, n: 3, seed: 8, colors: [0xb39c86, 0x6d5a5e] }); boulders(k, 's3', { at: [-260, WATER - 3, -84], w: 60, h: 26, n: 3, seed: 11, colors: [0xb39c86, 0x6d5a5e] });
    for (const [i, [x, z, h]] of [[88, 2, 1], [104, 14, 1.3], [128, 8, 1.1], [-130, -128, 1.4], [-20, -132, 1.1], [16, -108, 1.2]].entries()) tuft(k, `g${i}`, { at: [x, land(x, z) - 1, z], scale: h, color: 0x5d8a48, flip: i % 2 > 0 });

    person(k, 'a', POSE, {
      ...PLACE, age: 'young', skin: SKIN.warm, face: { mood: 'sleep' }, hair: { style: 'curls', color: 0xf0cb48 },
      top: { color: WHITE, sleeves: 'rolled', neck: 'round', paint: breast },
      legs: { shoe: 'bare' }, hands: { L: 'fist', R: 'fist' },
    });
    // The robe hangs from her breast and is one long fall of pleats; the hem stirs.
    const O = spot(POSE, PLACE, 'body');
    k.pivot('robe', { parent: 'a.body', rot: level('a', POSE, PLACE, 'body').rot, group: 'a' });
    k.clay('pleats', { parent: 'robe', group: 'a', res: 1.6, turn: 0.2, shade: 0.6, wave: { from: [0, 0, 0], along: [0, -52, 0], amp: [1.4, 0, 1], cycles: 1, waves: 0.6 } }, (c) => pleat(c, FOLDS, CUTS, 0.6, (q, v) => { const p = robe(q, v), w = onCard(p[0], p[1], p[2], 341, 2); return [(w[0] - O[0]) / S, (w[1] - O[1]) / S, (w[2] - O[2]) / S]; },
      (i) => { const [a, b] = stroke(i); return [[a, b, i > 0 && i < FRONTS - 3 ? 0.17 : 0.1]]; },
      (i, crease, v, face) => (face > 0 ? 0x8d7f9c : crease && v > stroke(i)[0] + 0.05 && v < stroke(i)[1] ? INK : dye(i, v))));
    // Loose sleeves, gathered above the wrist.
    for (const [n, seed] of [['L', 5], ['R', 11]] as const) {
      const g = gathers(seed, [-13.4, -17], [[-14, -4], [-5, -6], [4, -3], [12, -5]]), h = gathers(seed + 2, [1.6, -3.6, -7.4], []);
      k.clay(`upper${n}`, { parent: `a.arm${n}`, group: 'a', res: 2.7, soft: 0.6 }, (c) => c.plate([[-23.4, 2, 2], [-21.6, 4.6, 4.8], [-18, 5.6, 5.8], [-11, 5, 5.2], [-4, 4.2, 4.6], [-0.4, 3.8, 4.2], [2, 1.8, 2.6]], (x, y, z) => g((Math.atan2(x, z) * 18) / Math.PI, y), { n: 9 }));
      k.clay(`lower${n}`, { parent: `a.fore${n}`, group: 'a', res: 2.7, turn: 0.2 }, (c) => { const cut = (w: number) => curve([[0.4, 4, 0], [5, 0, 0], [5.9, -4, 0], [5.6, -8, 0], [4.1, -10.6, 0]] as V3[], w * 4); c.sheet(facet((u, w) => { const a = u * 2 * Math.PI, [r, y] = cut(w), f = 1 + (Math.round(u * 14) & 1 ? 0.07 : -0.03) * w; return [Math.sin(a) * r * f, y, Math.cos(a) * r * f]; }, 14, 7), 0.7, (u, w, side) => (side > 0 ? 0x8d7f9c : h(u * 36 - (u > 0.5 ? 36 : 0), cut(w)[1]))); });
    }
    // Her left foot stands in the robe's shade; it stays the colour of skin. The shins come down from under the robe till one foot stands on the bank and the other dips into the pool.
    for (const n of k.data.nodes) { if (/^a\.(shin|foot)L/.test(n.name)) n.shade = 0.4; if (/^a\.shin[LR]$/.test(n.name) && n.at) n.at = [n.at[0], n.at[1] - 4, n.at[2]]; }
    wings(k, 'w', { parent: 'a.body', at: [0, 27, -7.5], span: 236, fold: 0.42, colors: 'red', group: 'w' });
    // On her breast the triangle of fire within the square of earth; over it, the Name.
    k.clay('seal', { parent: 'a.body', at: [0, 18.6, 9.4], rot: [-7, 0, 0], group: 'seal', res: 2.4 }, (c) => { c.box(0, 0, 0, 9.4, 9.4, 1.8, 0, 0xfdfaf2); c.prism([[-3.4, -3], [0, 3.4], [3.4, -3]], 'z', 0.4, 1.8, 0xee8434); });
    k.clay('sun', { parent: 'a.skull', at: [0, 14.8, 8.2], rot: [-14, 0, 0], group: 'a', res: 2.4 }, (c) => c.glow(2, () => c.lathe(0, 0, 0, [[0, 0.8], [3.2, 0.8], [3.2, -0.8], [0, -0.8]], 0xffe98a)));
    k.clay('nimbus', { parent: 'a.skull', at: [0, 9, -10], group: 'nimbus', ink: false, res: 1.4, shadow: false }, (c) => c.glow(4, () => c.prism(Array.from({ length: 28 }, (_, i): P2 => { const a = (i / 28) * Math.PI * 2; return [Math.cos(a) * 13.4, Math.sin(a) * 13.4]; }), 'z', -0.6, 0.6, 0xfbf3da)));
    for (const j of [0, 1]) k.clay(`ray${j}`, { parent: 'nimbus', group: 'nimbus', ink: false, res: 1.8, shadow: false }, (c) => c.glow(2, () => { for (let i = 0; i < 16; i++) c.at([0, 0, 0], [0, 0, (i + j / 2) * 22.5], () => c.prism([[-0.75, 14.6], [0.75, 14.6], [0.45, j ? 18.6 : 22.6], [-0.45, j ? 18.6 : 22.6]], 'z', -0.5, 0.5, 0xd79a32)); }));

    for (const [n, side] of [['L', 158], ['R', 22]] as const) { k.pivot(`grip${n}`, { parent: `a.hand${n}`, at: [0, -4.6, 0], rot: [90, 0, 0] }); cup(k, `cup${n}`, { parent: `grip${n}`, rot: [0, side, 0], h: H, wide: 1.25, water: n === 'R' ? 0.8 : 0.5, group: `cup${n}`, pop: true }); }
    // The water: a chain of drops that overlap into one ribbon, and light running down it.
    k.clay('d0', { group: 'stream', res: 1.6, pop: true, shade: 0.6 }, (c) => c.plate([[-8.5, 1.2, 1.2], [-4, 2.9, 2.2], [4, 2.9, 2.2], [8.5, 1.2, 1.2]], 0x4aa3d8, { n: 6 }));
    for (let i = 1; i < DROPS; i++) k.copy(`d${i}`, 'd0', { group: 'stream', pop: true });
    k.clay('l0', { group: 'stream', res: 2, pop: true, shadow: false }, (c) => c.glow(1, () => c.plate([[-6, 0.4, 0.5], [0, 1.2, 0.8], [6, 0.4, 0.5]], 0xd9f1f6, { n: 4 })));
    for (let i = 1; i < GLINTS; i++) k.copy(`l${i}`, 'l0', { group: 'stream', pop: true });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 2);
    // She draws the cups apart till the water sings between them, and lets them come together.
    const [up] = keys(t, [[0, 0], [0.3, 0], [0.46, 1.06], [0.52, 1], [0.72, 1], [0.88, 0]]), now = pour(up, breath), [A, B] = lips(now), sag = 9 * up;
    idle(r, 'a', t, { calm: 0.6, mood: 'sleep' }); strike(r, 'a', POSE, now); beatWings(r, 'w', t, { beats: 2, amp: 3 });
    /** A ribbon that waves as it falls; u 0 at the upper lip. */
    const at = (u: number): V3 => { const s = 3.4 * Math.sin(6.2832 * (u * 2 - 6 * t)) * Math.sin(Math.PI * u), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy); return [A[0] + dx * u - (dy / l) * s, A[1] + dy * u + (dx / l) * s + sag * 4 * u * (1 - u), A[2] + (B[2] - A[2]) * u]; };
    const lay = (n: string, u: number, z: number) => { const p = at(u), q = at(u + 0.02), o = at(u - 0.02); r.move(n, p[0], p[1], p[2] + z); r.turn(n, 0, 0, (Math.atan2(q[1] - o[1], q[0] - o[0]) * 180) / Math.PI - 90); };
    for (let i = 0; i < DROPS; i++) lay(`d${i}`, (i + 0.3) / (DROPS - 0.4), 0);
    for (let i = 0; i < GLINTS; i++) lay(`l${i}`, 0.05 + 0.9 * ((i / GLINTS + 6 * t) % 1), 2.4);
    r.scale('beam0', 1 + 0.06 * wave(t, 3)); r.scale('beam1', 1 - 0.06 * wave(t, 3)); r.scale('ray0', 1 + 0.03 * breath); r.scale('ray1', 1 - 0.03 * breath);
    for (let i = 0; i < 3; i++) r.turn(`f${i}`, 0, 0, 2 * wave(t, 2, 0.2 + i * 0.3));
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'F4', scale: 'pentatonic', space: 0.55, layers: [{ type: 'stream', gain: 0.5 }, { type: 'harp', gain: 0.26 }, { type: 'birdsong', gain: 0.16 }], events: [{ type: 'chime', gain: 0.36, every: 8 }, { type: 'splash', gain: 0.08, every: 7 }] },
});
