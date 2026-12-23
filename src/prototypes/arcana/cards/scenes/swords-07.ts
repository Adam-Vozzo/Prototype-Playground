/**
 * Seven of Swords. He tiptoes out of the camp with five swords in his arms, looking back over his shoulder,
 * very pleased with himself. Two steps; something stirs by the fire; he stops with one foot in the air until
 * it is quiet again. Kept from Smith's: yellow sky, red fez and fur, spotted tunic, blue hose and red boots,
 * the two swords he leaves standing, the painted tents with their pennants, and far off the soldiers round
 * their smoking fire.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { burn, flame } from '../../models/fire';
import { tent, waveFlag } from '../../models/furniture';
import { birds, cloud, flapBirds } from '../../models/nature';
import { idle, lay, level, look, person, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';

const LOOP = 14, DRAWINGS = 112, STAGE = 42, EDGE = -62, CAMP = 34;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const S = 2.12, PLACE: Place = { at: [4, 30, 0], rot: [0, -66, 0], scale: S };
type Foot = readonly [x: number, y: number, z: number, pitch: number];
/** Where the ankles are on the card, and how far the toes point down. Right foot in front. */
const FRONT: Foot = [-70, 67, -6, 30], BACK: Foot = [37, 78, 4, 64];
const step = (pose: Pose, place: Place, side: 'L' | 'R', [x, y, z, pitch]: Foot): Pose => {
  const p = reach(pose, place, `foot${side}`, [x, y, z], { bend: [-1, 0.35, 0.1] });
  return { ...p, [`foot${side}`]: level('m', p, place, `shin${side}`, [0, 0, 0], [pitch, side === 'R' ? -92 : -80, 0]).rot };
};
const legs = (pose: Pose, place: Place, front: Foot, back: Foot): Pose => step(step(pose, place, 'R', front), place, 'L', back);
/** Five blades: top of the pommel, point; which of the two lengths. */
const CARRIED: readonly (readonly [V3, V3, 0 | 1])[] = [
  [[-33, 275, -14], [-75, 118, 34], 0], [[-6, 267, -22], [-79, 130, 28], 0],
  [[65, 285, 34], [-60, 142, 50], 1], [[65, 262, 28], [-62, 128, 44], 1], [[79, 252, 38], [-66, 126, 58], 1],
];
const SIZE = 1.5, LONG = [88, 108] as const;
const along = ([a, b]: readonly [V3, V3, 0 | 1], x: number): V3 => { const t = (a[0] - x) / (a[0] - b[0]); return [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const dir = ([a, b]: readonly [V3, V3, 0 | 1]): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

let POSE: Pose = { body: [3, 32, 0], head: [-3, 92, 0] };
POSE = legs(POSE, PLACE, FRONT, BACK);
POSE = reach(POSE, PLACE, 'handR', along(CARRIED[0], -62), { bend: [-0.4, -1, -0.3], grip: dir(CARRIED[0]) });
POSE = reach(POSE, PLACE, 'handL', along(CARRIED[4], -30), { bend: [1, -0.7, 0.5], grip: dir(CARRIED[4]) });
/** A point of the scene as his body (or hips) sees it. */
const inBody = (p: V3, joint: 'body' | 'hips' = 'body'): V3 => {
  const o = spot(POSE, PLACE, joint), d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
  return ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[]).map((e) => { const q = spot(POSE, PLACE, joint, e); return ((q[0] - o[0]) * d[0] + (q[1] - o[1]) * d[1] + (q[2] - o[2]) * d[2]) / (S * S); }) as unknown as V3;
};

const TAN = 0xcbaa5e, SPOT = 0xa98744, RED = 0xd23028, HOSE = 0x72b2d0, FUR = 0x231b28, TUFT = 0x463a4e, STEEL = 0x86c5e0, DARK = 0x3a2a3a;
/** Both legs as rods, for the tunic to fall over: [from, to]. */
const RODS = (['R', 'L'] as const).flatMap((s) => { const p = (['leg', 'shin', 'foot'] as const).map((j) => inBody(spot(POSE, PLACE, `${j}${s}`), 'hips')); return [[p[0], p[1]], [p[1], p[2]]] as const; });
const over = ([x, y, z]: V3): V3 => {
  for (const [i, [a, b]] of RODS.entries()) {
    const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.max(0, Math.min(1, ((x - a[0]) * D[0] + (y - a[1]) * D[1] + (z - a[2]) * D[2]) / (D[0] ** 2 + D[1] ** 2 + D[2] ** 2))), c = [a[0] + D[0] * t, a[1] + D[1] * t, a[2] + D[2] * t], R = (i < 2 ? 9.2 : 11.5) - 1.6 * t;
    const h = Math.sqrt(Math.max(0, R * R - (y - c[1]) ** 2)), L = Math.hypot(x, z) || 1, ux = x / L, uz = z / L, m = (c[0] - x) * ux + (c[2] - z) * uz, off = Math.hypot(c[0] - x - m * ux, c[2] - z - m * uz);
    if (y < 1 && h > off) { const push = m + Math.sqrt(h * h - off * off); if (push > 0) { x += ux * push; z += uz * push; } }
  }
  return [x, y, z];
};
/** The pen's long folds in the skirt of the tunic: [round it, from, to, how far it swings]. */
const pleat = (u: number, v: number) => [[0.02, 0.2, 0.75, 0.05], [0.1, 0.35, 0.9, 0.03], [0.17, 0.12, 0.62, 0.05], [0.24, 0.3, 0.93, 0.02], [0.31, 0.16, 0.8, 0.02], [0.4, 0.3, 0.9, -0.02], [0.55, 0.2, 0.85, 0.02], [0.7, 0.3, 0.9, -0.03], [0.9, 0.2, 0.7, -0.04]].some(([a, y0, y1, s]) => { const q = (v - y0) / (y1 - y0); return q > 0 && q < 1 && Math.abs(u - a - s * q * q) < 0.0065 * Math.min(1, q * 6, (1 - q) * 3); });
const blotch = (x: number, y: number) => (noise(x / 2.7, y / 2.3) > 0.63 ? SPOT : TAN);
/** A collar of rough fur round a limb. */
const fur = (c: Clay, r: number, y: number, h: number, n: number, rows: number, long: number): void => {
  c.plate([[y - h, r * 0.9, r * 0.95], [y, r * 1.12, r * 1.18], [y + h, r * 0.9, r * 0.95]], FUR, { n: 9 });
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const a = ((i + j * 0.5) / n) * 6.2832, X = Math.sin(a), Z = Math.cos(a), y0 = y + h * (0.7 - (1.5 * j) / Math.max(1, rows - 1)), l = long * (0.75 + 0.5 * hash(i, j)), d = -0.5 + 0.9 * hash(i, j, 4);
    c.tube([[X * r * 0.8, y0 + 0.4, Z * r * 0.8], [X * (r + l * 0.5), y0 + d * 0.4 * l, Z * (r + l * 0.5)], [X * (r + l), y0 + d * l, Z * (r + l)]], [1.3, 1.05, 0.2], hash(i, j, 7) > 0.8 ? TUFT : FUR);
  }
};
/** One of the soldiers, a hand high: standing with a spear, or sitting at the fire. */
const soldier = (k: Kit, n: string, p: V3, sits: boolean, turn: number, cloth: number): void => {
  k.pivot(n, { at: p, rot: [0, turn, 0], group: n });
  k.clay(`${n}.s`, { parent: n, res: 2, soft: 0.3 }, (c) => {
    if (sits) c.plate([[0, 5, 6, 0, 2], [4, 5.4, 6.4, 0, 1.6], [7, 3.6, 3.6]], DARK, { n: 7 }).plate([[4, 3.8, 3.2], [10, 4.6, 3.2], [14, 2.4, 2.2]], cloth, { n: 7 });
    else c.mirror(() => c.tube([[2, 0, 0], [1.8, 13, 0]], 1.7, DARK)).plate([[9, 4.6, 3.4], [17, 3.6, 2.8], [23, 4.8, 3], [25.4, 2, 2]], cloth, { n: 7 });
    const y = sits ? 14.6 : 26; c.ball(0, y + 2, 0.4, 2.5, SKIN.warm).plate([[y + 2.4, 3.1, 3.2], [y + 5.4, 2, 2.2], [y + 7, 0.6, 0.6]], DARK, { n: 7 });
    if (!sits) c.tube([[4, 21, 1], [7, 17, 3], [7, 18, 4]], 1.1, cloth).tube([[7, 0, 4], [7.6, 44, 4]], 0.55, DARK);
  });
};
const FIRE: V3 = at(-79, 94, -430);

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xf7e35c], [0.3, 0xf7e35c], [0.62, 0xf3cf4a], [1, 0xe8b13c]] });
    k.light({ dir: [0.42, 0.7, 0.66], tones: [[0.46, 0.30, 0.44], [0.74, 0.58, 0.60], [1, 1, 1]], ink: 0.6, area: { r: 230, at: [20, 110, -40] }, fog: { color: 0xf3d463, near: 900, far: 2800, max: 0.4 } });
    k.world({ eye: [-6, 206, 580], at: [0, 180, 0], fit: [240, 366], yaw: 38, pitch: [-8, 26] });

    // The wooden stage he steals across, and its edge.
    k.land({ rect: [-900, EDGE, 900, 620], cell: 24, texel: 1, height: () => STAGE, color: (x, z) => {
      if (z < EDGE + 1.6 || Math.abs(z - EDGE - 11) < 1.1) return 0x6e4630;
      if (z < EDGE + 11) return 0xe6cb7c;
      const n = noise(x / 90, z / 8), q = noise(x / 34 + 9, z / 5);
      return n > 0.71 && q > 0.5 ? 0xa97f42 : noise(x / 160 + 4, z / 40) > 0.56 ? 0xd6b45e : 0xdfc06c;
    } });
    k.clay('edge', { at: [0, STAGE - 6, EDGE - 1], res: 0.3 }, (c) => c.box(0, 0, 0, 1800, 12, 3, 0, 0xa97f42));
    // The country behind.
    k.land({ rect: [-2400, -590, 2400, EDGE - 2], cell: 14, texel: 1.4, shade: 0.6, height: (x, z) => CAMP + 8 * smooth(-250, -420, z) + 5 * (noise(x / 70, z / 40) - 0.5) + 7 * smooth(0.5, 0.8, noise(x / 130 + 2, z / 60)) * smooth(-60, -160, z), color: (x, z) => {
      const v = z + 40 * noise(x / 130, z / 90), n = noise(x / 150 + 7, v / 38);
      if (Math.abs(noise(x / 120 + 3, v / 30) - 0.5) < 0.02 && noise(x / 46, z / 40) > 0.42) return 0x7a4636;
      return n > 0.64 ? 0x9da463 : n > 0.48 ? 0xdcbc6e : n > 0.3 ? 0xd58a50 : 0xc47244;
    } });
    k.land({ rect: [-2600, -980, 2600, -575], cell: 18, texel: 2, shade: 0.6, height: (x, z) => 30 + (16 + 34 * noise(x / 120 + 1.7) ** 1.4 + 5 * noise(x / 30, 4)) * smooth(-575, -625, z) - 90 * smooth(-680, -980, z), color: (x, z) => (noise(x / 130, z / 16) > 0.56 ? 0x7c5a68 : 0x96707c) });

    // The camp.
    tent(k, 'a', { at: at(47, 59, -150), scale: 1.06, rot: [0, -16, 0] });
    tent(k, 'b', { at: at(67.5, 63, -190), scale: 1.02, rot: [0, 24, 0], colors: [0x5fa3c0, 0x35557f, 0x7fbdd2], flag: 0x33466e });
    k.clay('b.cap', { parent: 'b', group: 'b', res: 1.2, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const a = u * Math.PI * 2, r = 11.4 * (1 - v) + 0.4; return [Math.sin(a) * r, 62 + 29 * v, Math.cos(a) * r]; }, 12, 4), 1, (u, v) => { const q = (((v * 3.4 + Math.sin(u * 6.2832) * 0.8) % 2) + 2) % 2; return q < 1 ? 0xf6f0e8 : v < 0.2 ? 0xb8322e : 0x2e2438; }));
    tent(k, 'c', { kind: 'pavilion', at: at(97, 68, -235), scale: 1.02, flag: 0x2e2438, rot: [0, 4, 0] });
    tent(k, 'd', { kind: 'striped', at: [232, CAMP + 2, -300], scale: 1.1, rot: [0, -20, 0] });
    tent(k, 'e', { at: [318, CAMP, -210], scale: 1.1, rot: [0, -30, 0] });
    tent(k, 'f', { kind: 'pavilion', at: [420, CAMP + 6, -360], scale: 1.1, colors: [0xe8c86a, 0xd8a84c], rot: [0, -24, 0] });
    tent(k, 'g', { kind: 'striped', at: [560, CAMP + 4, -280], scale: 1.1, colors: [0x4f8fb4, 0xf0e2ba], rot: [0, -34, 0], flag: 0xb8322e });
    tent(k, 'h', { kind: 'striped', at: [-300, CAMP + 9, -470], scale: 0.66, colors: [0xa2566a, 0xe6d3a8], rot: [0, 24, 0] });

    // Soldiers round their fire.
    ([['s0', -93, 92, -424, 0, 60, 0x8c3a38], ['s1', -86, 92.5, -440, 1, 80, 0x4a5f86], ['s2', -73.5, 92, -424, 1, -70, 0x8c3a38], ['s3', -68.5, 93.5, -442, 1, -96, 0x5a6b4a], ['s4', -81.5, 94, -452, 1, 10, 0x6a4560]] as const).forEach(([n, x, y, z, sits, turn, col]) => soldier(k, n, at(x, y, z), !!sits, turn, col));
    flame(k, 'fire', { at: FIRE, h: 15 });
    cloud(k, 'smoke', { kind: 'heap', at: at(-76, 101, -500), w: 62, h: 28, layers: 2, curls: 2, colors: [0xcbbac6, 0xb09db2, 0x8c7892], seed: 3 });
    for (let i = 0; i < 6; i++) { const o = { at: at(-72, 113, -505), group: `puff${i}`, shadow: false }; if (i) k.copy(`puff${i}`, 'puff0', o); else k.clay('puff0', { ...o, res: 1, soft: 0.6 }, (c) => c.ball(0, 0, 0, [11, 8, 8], 0xcbbac6).ball(9, -2, 1, [8, 6, 6], 0xb9a7ba).ball(-8, -3, 1, [7, 5, 6], 0xb9a7ba)); }

    // Over the camp, where a tall screen looks: thin gold cloud, and a few birds.
    cloud(k, 'c0', { kind: 'wisp', at: [-170, 600, -720], w: 400, h: 60, seed: 4, colors: [0xfbeb8e, 0xf4d862, 0xe2b94a] });
    cloud(k, 'c1', { kind: 'wisp', at: [240, 720, -760], w: 480, h: 74, seed: 7, colors: [0xfae98a, 0xf2d25a, 0xdfb245] });
    birds(k, 'birds', { at: [150, 590, -560], n: 5, spread: [120, 40, 60], size: 20, heading: 150, color: 0x4a3644, tips: 0x2a1e2c });

    // Two swords he leaves behind.
    sword(k, 'left0', { kind: 'plain', size: SIZE, long: LONG[1], steel: STEEL, grip: 0xb9dcea, at: [51.5 * 1.075, 183 + (225 - 183) * 1.075 - 13.9, -56], rot: [180, 6, 1], shade: 0.35 });
    k.copy('left1', 'left0', { at: [76 * 1.07, 183 + (236 - 183) * 1.07 - 13.9, -54], rot: [180, -8, -0.5], scale: 1.04, group: 'left1' });

    person(k, 'm', POSE, { ...PLACE, skin: SKIN.warm, face: { mood: 'glad', gaze: true }, hair: { style: 'curls', color: FUR },
      top: { color: TAN, paint: (x, y, z) => { if (z > 4 && y > 20.5 && Math.abs(x) < 3.6 - (31 - y) * 0.12) { const a = Math.abs(x); return a > 2.7 - (31 - y) * 0.12 || Math.abs((((y * 0.62 + a * 0.8) % 2) + 2) % 2 - 1) < 0.34 ? 0x4a3440 : 0xd6bcc0; } return blotch(x + 3, y); }, cuff: FUR, neck: 'none' },
      legs: { color: HOSE, shoe: 'shoe', shoeColor: RED }, hands: { L: 'fist', R: 'fist' }, apart: ['L', 'R'] });
    // The skirt of the tunic: long behind, riding up over the knee he puts forward; its own cloth goes with that thigh.
    k.clay('tunic', { parent: 'm.hips', group: 'm', res: 1.6, turn: 0.25 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 22) % 22, a = (i / 22) * 6.2832, near = Math.atan2(Math.sin(a + 0.5), Math.cos(a + 0.5)), len = 30 - 15 * Math.exp(-((near / 0.75) ** 2)) + (i % 3 ? 0 : 1.4), f = 1 + (i & 1 ? 1 : -1) * (0.03 + 0.1 * v) * (0.7 + 0.5 * Math.sin(i * 2.7)), y = 6 - (len + 6) * v, w = Math.min(1, v * 3);
      return over([Math.sin(a) * (8.8 + 2.2 * w + 5 * v) * f, y, Math.cos(a) * (7.2 + 2 * w + 4.6 * v) * f - 2 * v]);
    }, 22, 6), 1.3, (u, v, side) => (side > 0 ? 0x5a3c30 : v > 0.965 || pleat(u, v) ? 0x7a5a34 : blotch(u * 60, v * 28))));
    for (const s of ['L', 'R'] as const) k.clay(`lap${s}`, { parent: `m.leg${s}`, group: 'm', res: 1.6 }, (c) => c.plate([[s === 'R' ? -14 : -21, 6.4, 6.8, 0, 0.6], [-8, 7.2, 7.6, 0, 0.6], [2, 6.6, 7]], (x, y) => (y < (s === 'R' ? -12.8 : -20) ? 0x7a5a34 : blotch(x + 9, y)), { n: 9 }));
    k.clay('collar', { parent: 'm.body', group: 'collar', res: 2.4, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const a = (0.04 + u * 0.92) * Math.PI * 2, w = [0, 0.7, 1.15][v * 2]; return [Math.sin(a) * (4.4 + w * 3.6), [37.2, 35.8, 31.6][v * 2] - 0.6 * Math.cos(a), -0.6 + Math.cos(a) * (4.6 + w * 3.6)]; }, 12, 2), 0.9, 0xf6f1ec));
    // A thin moustache that turns up, and the crease of a smirk under it.
    k.clay('smirk', { parent: 'm.skull', group: 'm', res: 3 }, (c) => { c.mirror(() => c.tube([[0.1, 5.4, 7.3], [1.9, 5.0, 6.7], [3.6, 5.5, 5.5], [4.6, 7.0, 4.3]], [0.6, 0.75, 0.6, 0.2], FUR)); c.tint(() => c.mirror(() => c.tube([[0, 3.5, 6.9], [2.2, 3.7, 6.2], [3.8, 4.7, 5], [4.2, 5.4, 4.4]], [0.3, 0.4, 0.45, 0.2], 0x5a2430))); });
    // Fez and fur.
    k.clay('fur', { parent: 'm.skull', group: 'fur', res: 2.2, soft: 0.4 }, (c) => c.at([0, 14.6, -0.8], [-10, 0, 0], () => fur(c, 7.4, 0, 1.8, 15, 3, 3)));
    k.clay('fez', { parent: 'm.skull', group: 'fez', res: 2.2, soft: 0.5 }, (c) => c.at([0, 14.6, -0.8], [-10, 0, 0], () => c.plate([[0, 6.8, 7.4], [6, 7.2, 7.8], [12.4, 6.8, 7.3, 0, 0.3], [14.2, 5, 5.6, 0, 0.4]], (x, y, z) => (Math.abs(y - 9.4 - 0.12 * x) < 0.4 && z > 0 && x > -3 ? 0x8f1f28 : RED), { n: 10 })));
    for (const s of ['L', 'R'] as const) k.clay(`cuff${s}`, { parent: `m.shin${s}`, group: `m.cuff${s}`, res: 1.7, soft: 0.4 }, (c) => fur(c, 4.9, s === 'R' ? -19 : -14.2, 2.1, 13, 3, 3.2));
    for (const s of ['L', 'R'] as const) k.clay(`boot${s}`, { parent: `m.shin${s}`, group: 'm', res: 1.7, soft: 0.4 }, (c) => c.plate([[-29, 2.9, 3.3], [-21, 3.8, 4.2, 0, -0.4], [s === 'R' ? -19 : -14.5, 4.4, 4.8, 0, -0.6]], RED, { n: 8 }));

    // His five.
    CARRIED.forEach((q, i) => {
      const [a, b, l] = q, D = dir(q), L = Math.hypot(...D), turn = lay([-D[0], -D[1], -D[2]], [0.15, 0, 1]);
      const o = { parent: 'm.body', shade: 0.2, at: inBody([a[0] - (D[0] / L) * 13.9, a[1] - (D[1] / L) * 13.9, a[2] - (D[2] / L) * 13.9]), rot: level('m', POSE, PLACE, 'body', [0, 0, 0], turn).rot, group: `five${i}` };
      void b;
      if (i === 0 || i === 2) sword(k, `five${i}`, { ...o, kind: 'plain', size: SIZE / S, long: LONG[l], steel: STEEL, grip: 0xb9dcea, res: 3.4 });
      else k.copy(`five${i}`, l ? 'five2' : 'five0', o);
    });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), T = t * LOOP;
    // Look back; look ahead; one step, two; freeze with a foot in the air; put it down; laugh to himself.
    const [turn, lift1, lift2, bob, hang, stir] = keys(t, [[0, 0, 0, 0, 0, 0, 0], [0.2, 0, 0, 0, 0, 0, 0], [0.235, 1, 0, 0, -0.6, 0, 0], [0.3, 1, 0, 0, -0.6, 0, 0], [0.33, 1, 1, 0, 1, 0, 0], [0.36, 1, 0, 0, -0.5, 0, 0], [0.39, 1, 0, 1, 1, 0, 0], [0.42, 1, 0, 0, -0.5, 0, 0], [0.455, 0.6, 1, 0, 0.8, 1, 0.4], [0.475, 0, 1, 0, 0.8, 1, 1], [0.6, 0, 1, 0, 0.8, 1, 1], [0.64, 0, 1, 0, 0.8, 1, 0], [0.7, 0, 0, 0, 0, 0, 0]]);
    const laugh = smooth(0.74, 0.77, t) * smooth(0.89, 0.86, t), dy = 5 * bob + 0.8 * wave(t, 4) ;
    const place: Place = { ...PLACE, at: [PLACE.at![0], PLACE.at![1] + dy, PLACE.at![2]] };
    const front: Foot = [FRONT[0] + 20 * lift1, FRONT[1] + 26 * lift1 + (hang > 0.9 ? Math.sin(T * 25) * 0.7 : 0), FRONT[2], FRONT[3] + 10 * lift1], back: Foot = [BACK[0] + 9 * lift2, BACK[1] + 15 * lift2, BACK[2], BACK[3] + 8 * lift2];
    idle(r, 'm', t, { calm: 0.25, blinks: [0.21, 0.69] });
    strike(r, 'm', POSE, legs(POSE, place, front, back));
    r.move('m', 0, dy, 0);
    const ha = laugh * Math.abs(Math.sin(T * 7.854));
    r.turn('m.body', 2.5 * turn - 1.5 * hang + 1.4 * ha, 0, 0);
    r.turn('m.head', 4 * turn - 3 * ha, -84 * turn + 5 * hang, 2 * ha);
    // In his laugh he looks at us.
    look(r, 'm', laugh > 0.4 ? -1 : t > 0.12 && t < 0.18 ? 1 : 0, Math.abs(t - 0.21) < 0.012 || Math.abs(t - 0.69) < 0.012);

    // One of them gets the feeling he heard something.
    r.turn('s0', 0, 70 * stir + 4 * wave(t, 2), 5 * stir); r.turn('s2', -6 * stir, 120 * stir + 5 * wave(t, 3), 0); r.turn('s1', 4 * wave(t, 4), 0, 0); r.turn('s3', 5 * wave(t, 3, 0.3), 8 * wave(t, 2), 0); r.turn('s4', 0, 10 * wave(t, 2, 0.6), 3 * wave(t, 3));
    burn(r, 'fire', t, { beats: 18 });
    r.scale('smoke', 1 + 0.03 * wave(t, 3));
    for (let i = 0; i < 6; i++) { const p = (t * 2 + i / 6) % 1, s = 1.1 * Math.sin(Math.PI * Math.min(1, p * 1.02)) ** 0.7; r.move(`puff${i}`, 50 * p * p + 4 * Math.sin(p * 7), 74 * p, 0); r.scale(`puff${i}`, Math.max(0.001, s)); }
    flapBirds(r, 'birds', t, { n: 5, beats: 24, drift: 16 });
    'abcdefgh'.split('').forEach((n, i) => waveFlag(r, n, t, 5 + (i % 3), i * 0.37));
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), -6 * stir);
  },
  audio: { root: 'G3', scale: 'mixolydian', space: 0.25, layers: [{ type: 'breeze', gain: 0.32 }, { type: 'cloth', gain: 0.2 }, { type: 'fire', gain: 0.06 }, { type: 'pad', gain: 0.1, tone: 0.5 }], events: [{ type: 'footstep', gain: 0.24, at: [0.355, 0.415, 0.695] }, { type: 'creak', gain: 0.16, at: 0.43 }, { type: 'swordRing', gain: 0.07, at: 0.46 }, { type: 'laugh', gain: 0.1, at: 0.765 }] },
});
