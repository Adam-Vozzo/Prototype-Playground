/**
 * Eight of Pentacles. A craftsman astride his bench, cutting a star into a coin: he lifts the hammer,
 * three blows fall, gold chips fly, he bends down and blows the dust away. Six are done and hang on the post.
 * Kept from Smith's card: curly head bent over the work, black jerkin tied at the back, blue shirt with rolled
 * sleeves, red hose, the hammer raised, the chisel upright, the red bench, the grained post with six coins, the
 * eighth coin lying in the sand, a small white town on a green hill far off, a plain pale sky.
 */
import { type Clay, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { birds, cloud, flapBirds } from '../../models/nature';
import { person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { roundTree } from '../../models/plants';
import { pentacle } from '../../models/regalia';
import { castle } from '../../models/towns';

const LOOP = 8, DRAWINGS = 96, H = 366, LEAN = 6;
const BLACK = 0x382e3c, BLUE = 0x74aebf, BLUE2 = 0x4d7f96, RED = 0xc4302c, WOOD = 0xa8503a, GRAIN = 0x5c2a2c;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = (x: number, y: number, z: number) => onCard(x, y, z, H, LEAN);
const line = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };

/** Fold lines painted round a sleeve: [angle, from, to, width]. */
const FOLDS = [[-1.9, -19, -8, 0.8], [-1.1, -17, -6, 0.7], [-0.4, -19, -10, 0.8], [0.4, -18, -7, 0.7], [1.2, -19, -9, 0.8], [2, -17, -6, 0.7], [2.8, -19, -11, 0.8]] as const;

// ---- the yard, and the hill with the town
const FLOOR = at(0, 23, 10)[1];
const yard = (x: number, z: number) => lerp(FLOOR + 1.6 * (noise(x / 60, z / 40) - 0.5), at(0, 55, z)[1], smooth(-50, -190, z));
const HILLS = [[-900, 62], [-520, 70], [-330, 62], [-190, 74], [-120, 71], [-92, 76], [-76, 70], [-60, 62], [-30, 57], [0, 56], [110, 58], [240, 66], [380, 59], [560, 68], [900, 60]] as const;
const HILL = -640;
const hill = (x: number, z: number) => at(0, line(HILLS, (x * 760) / (760 - HILL)) - 24 * smooth(0, 260, z - HILL), Math.max(z, HILL))[1] - Math.max(0, HILL - z) * 0.8;

// ---- things cut from flat boards
/** A squared timber: x, y, z ranges; colours of top, front and ends. */
const timber = (c: Clay, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], top: number, front: number, end: number, back = false): void => {
  kite(c, [x0, y1, z1], [x1, y1, z1], [x0, y1, z0], [x1, y1, z0], top); kite(c, [x0, y0, z1], [x1, y0, z1], [x0, y1, z1], [x1, y1, z1], front);
  kite(c, [x0, y0, z0], [x0, y0, z1], [x0, y1, z0], [x0, y1, z1], end); kite(c, [x1, y0, z1], [x1, y0, z0], [x1, y1, z1], [x1, y1, z0], end);
  if (back) { kite(c, [x0, y0, z0], [x1, y0, z0], [x0, y0, z1], [x1, y0, z1], end); kite(c, [x1, y0, z0], [x0, y0, z0], [x1, y1, z0], [x0, y1, z0], end); }
};
/** Grain on an upright face: long strokes that bend round the knots. */
const grain = (c: Clay, x0: number, x1: number, y0: number, y1: number, z: number, n: number, col: number, knots: readonly V3[], seed: number): void => {
  const push = (x: number, y: number) => { for (const [X, Y, r] of knots) { const d = (y - Y) / (r * 1.9), w = Math.exp(-d * d) * r * 1.25, e = x - X; if (Math.abs(e) < r * 2.4) x += Math.sign(e || 1) * w * (1 - Math.abs(e) / (r * 2.4)); } return Math.max(x0 + 0.6, Math.min(x1 - 0.6, x)); };
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * (x1 - x0);
    for (let y = y0 + 30 * hash(i, 1, seed); y < y1 - 12; ) { const l = 26 + 60 * hash(i, y, seed), m = Math.max(2, Math.round(l / 9)), e = Math.min(y1, y + l), w = 0.75; for (let j = 0; j < m; j++) { const a = lerp(y, e, j / m), b = lerp(y, e, (j + 1) / m), g = (q: number) => w * Math.min(1, 4 * Math.min(q, 1 - q) + 0.25); kite(c, [push(x, a) - g(j / m), a, z], [push(x, a) + g(j / m), a, z], [push(x, b) - g((j + 1) / m), b, z], [push(x, b) + g((j + 1) / m), b, z], col); } y = e + 6 + 16 * hash(y, i, seed); }
  }
  for (const [X, Y, r] of knots) for (const q of [1, 0.45]) for (let i = 0; i < 10; i++) { const P = (j: number, k: number): V3 => { const a = (j / 10) * 6.2832; return [X + Math.sin(a) * r * q * 0.62 * k, Y + Math.cos(a) * r * q * 1.25 * k, z + 0.1]; }; kite(c, P(i, 1), P(i + 1, 1), P(i, q < 1 ? 0.1 : 0.76), P(i + 1, q < 1 ? 0.1 : 0.76), col); }
};

// ---- the bench and what lies on it
const SEAT = at(0, 66, 0)[1], WORK: V3 = at(33, 78, 6), TIP: V3 = at(36, 84, 8);
// ---- the man, astride, facing along the bench and turned a little toward us
const SIZE = 2.1, ROT: V3 = [0, 58, 0], HIPS = at(-44, 80, -4);
/** Hammer hand: where it is and which way the shaft runs. `dip` = weight thrown into the blow, `bow` = down to the work, `hit` = how far the chisel is driven. */
const act = (fist: V3, shaft: V3, dip: number, bow: number, hit: number, breath: number): [Pose, Place] => {
  const place: Place = { at: [HIPS[0], HIPS[1] - 62 * SIZE - dip * 0.6, HIPS[2]], rot: ROT, scale: SIZE };
  let p: Pose = { hips: [0, 0, 0], body: [27 + 5 * dip + 13 * bow - breath, -4 + 5 * dip, 2], head: [10 + 5 * dip + 4 * bow, -14, 3] };
  p = reach(p, place, 'footR', at(23, 30, 38), { bend: [0.5, 1, 0.7] });
  p = reach(p, place, 'footL', at(-16, 40, -40), { bend: [1, 0.6, -0.5] });
  p = reach(p, place, 'handL', [TIP[0] - 0.6, TIP[1] + 13.5 - 1.6 * hit, TIP[2]], { grip: [0.02, 1, 0.02], bend: [-0.4, -1, -0.5] });
  p = reach(p, place, 'handR', fist, { grip: shaft, bend: [-0.7, -0.5, 0.9] });
  return [{ ...p, footR: [8, 30, 0], footL: [30, -60, 0] }, place];
};
const REST: [V3, V3] = [at(8, 121, 22), [0.26, 1, -0.02]], UP: [V3, V3] = [at(-36, 166, 34), [-0.8, 0.6, 0.1]], DOWN: [V3, V3] = [[TIP[0] - 28, TIP[1] + 33.4, TIP[2] + 2], [1, 0.06, -0.06]];
const LAP: [V3, V3] = [at(-6, 98, 40), [0.5, -0.9, 0.42]];
const [POSE, PLACE] = act(...REST, 0, 0, 0, 0);

const HUNG = ([[67, 337], [72, 283], [73.6, 226], [73.6, 175.6], [75, 115.5]] as const).map(([x, y]) => at(x, y, -14));
/** The moments the hammer lands. */
const BLOWS = [29, 41, 53].map((v) => v / DRAWINGS), CHIPS = 7;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xefe4d8], [0.05, 0xe6dad4], [0.3, 0xd9cdce], [0.65, 0xc2bac8], [1, 0xa3a3bf]] });
    k.light({ dir: [-0.38, 0.74, 0.68], tones: 'day', ink: 0.55, area: { r: 240, at: [0, 140, 0] }, fog: { color: 0xe6dad4, near: 1100, far: 3000, max: 0.3 } });
    k.world({ eye: [-10, 238, 556], at: [0, 170, 0], fit: [238, 345], yaw: 36, pitch: [-6, 32] });

    k.land({ rect: [-1200, -330, 1200, 330], cell: 9, texel: 1, height: yard, color: (x, z) => { const n = noise(x / 110 + 3, z / 30), far = smooth(-120, -240, z); return far > 0.5 ? 0xb9ae5c : n > 0.66 ? 0xdcc678 : n > 0.3 ? 0xd2b866 : 0xc4a856; } });
    k.land({ rect: [-1900, HILL - 80, 1900, HILL + 330], cell: 15, texel: 1.8, shade: 0.8, height: hill, color: (x, z) => { const X = (x * 760) / (760 - HILL), road = -96 + 16 * Math.sin((z - HILL) / 40) + (z - HILL) * 0.1; return Math.abs(X - road) < 2.6 + (z - HILL) * 0.012 ? 0xe3cf82 : noise(x / 150, z / 40) > 0.55 ? 0x9ab867 : 0x7fa25a; } });
    castle(k, 'town', 'pentacles-08', { at: [at(-88, 74, HILL + 12)[0], hill(at(-88, 74, HILL + 12)[0], HILL + 12) - 5, HILL + 12], scale: 1.06, ink: 'soft' });
    ([[-176, 22, 34, 3], [-150, 40, 26, 5], [-206, 30, 28, 8], [250, 20, 36, 6], [286, 40, 26, 9]] as const).forEach(([X, dz, h, seed], i) => { const x = at(X, 60, HILL + dz)[0]; roundTree(k, `t${i}`, { at: [x, hill(x, HILL + dz) - 1, HILL + dz], h: h * 1.6, far: true, seed, wind: 0 }); });

    // The post, and the lean-to it carries.
    const [P0, P1] = [at(66, 200, -20)[0], at(112, 200, -20)[0]], TOP = 442;
    k.clay('post', { group: 'post', res: 1, turn: 0.2 }, (c) => { timber(c, [P0, P1], [FLOOR - 4, TOP], [-60, -20], WOOD, 0xa04a38, 0x853a32); grain(c, P0, P1, FLOOR, TOP, -19.6, 9, GRAIN, [[P1 - 11, 250, 6], [P1 - 14, 199, 4], [P0 + 9, 86, 5], [P1 - 12, 330, 5], [P0 + 12, 404, 5]], 4); });
    k.clay('post2', { group: 'post2', res: 1, turn: 0.2 }, (c) => { timber(c, [P0 + 220, P1 + 220], [FLOOR - 4, TOP], [-60, -20], WOOD, 0xa04a38, 0x853a32); grain(c, P0 + 220, P1 + 220, FLOOR, TOP, -19.6, 8, GRAIN, [[P1 + 206, 220, 6], [P0 + 232, 330, 5]], 8); });
    k.clay('beam', { group: 'beam', res: 1, turn: 0.2 }, (c) => { timber(c, [P0 - 34, P1 + 262], [TOP, TOP + 26], [-66, -14], WOOD, 0xa04a38, 0x6f302c, true); for (let i = 0; i < 26; i++) { const x = P0 - 30 + 330 * hash(i, 3), y = TOP + 4 + 19 * hash(i, 7), l = 16 + 40 * hash(i, 9); kite(c, [x, y, -13.6], [x + l, y, -13.6], [x + 3, y + 1.3, -13.6], [x + l - 3, y + 1.3, -13.6], GRAIN); } });
    // Boards of the roof, each a little out of line.
    k.clay('roof', { group: 'roof', res: 1, turn: 0.2 }, (c) => { for (let i = 0; i < 11; i++) { const x = P0 - 56 + i * 36, o = 5 * hash(i, 4), y = TOP + 28, col = [0x8c5a48, 0x9c6850, 0x7c4c42][Math.floor(3 * hash(i, 11))], A: V3 = [x, y - 6, 34 + o], B: V3 = [x + 34.6, y - 6, 34 + o], C: V3 = [x, y + 52, -190], D: V3 = [x + 34.6, y + 52, -190]; kite(c, A, B, C, D, col); kite(c, [x, y - 12, 34 + o], [x + 34.6, y - 12, 34 + o], A, B, mix(col, GRAIN, 0.45)); kite(c, [x, y + 46, -190], [x + 34.6, y + 46, -190], [x, y - 12, 34 + o], [x + 34.6, y - 12, 34 + o], mix(col, GRAIN, 0.55)); } });

    // Dry grass in the yard, in front of the picture and beside it.
    k.clay('grass', { ink: 'soft', res: 1.4 }, (c) => { for (const [i, [x, z, q]] of ([[-92, 128, 1], [-70, 140, 0.7], [62, 168, 1.1], [88, 156, 0.8], [-170, 60, 1.1], [-240, 120, 1], [190, 90, 1], [300, 140, 1.2], [-30, 214, 0.9]] as const).entries()) { const y = yard(x, z); for (let j = 0; j < 9; j++) { const a = (j - 4) * 0.2 + 0.1 * hash(i, j), h = q * (13 + 9 * hash(j, i)), X = x + (j - 4) * 1.5 * q; kite(c, [X - 1.1, y - 1, z], [X + 1.1, y - 1, z + 0.4], [X + Math.sin(a) * h - 0.2, y + Math.cos(a) * h, z + 2], [X + Math.sin(a) * h + 0.2, y + Math.cos(a) * h, z + 2], j % 3 ? 0x9aa050 : 0xb8b45e); } } });
    // Coins on their cord.
    k.clay('cord', { group: 'cord', res: 2 }, (c) => c.tube([[HUNG[0][0], HUNG[0][1] + 60, -17], ...HUNG.map(([x, y]): V3 => [x, y, -17]), [HUNG[4][0] + 1, HUNG[4][1] - 30, -17]], 1.1, 0x33242c));
    pentacle(k, 'c0', { at: HUNG[0], r: 19.6, group: 'c0' });
    HUNG.forEach((p, i) => { if (i) k.copy(`c${i}`, 'c0', { at: p, rot: [0, 0, [0, 3, 7, 0, 5][i]], group: `c${i}` }); });
    k.copy('c5', 'c0', { at: at(78.7, 43, 34), rot: [-7, -4, 3], group: 'c5', scale: 1.02 });
    k.copy('work', 'c0', { at: WORK, rot: [-52, 0, 12], group: 'work', scale: 1.02 });
    k.copy('eighth', 'c0', { at: at(-45, 17, 42), rot: [-74, 0, 6], group: 'eighth', scale: 1.12 });

    // The bench: one thick plank on splayed legs, a block to work on.
    k.clay('bench', { group: 'bench', res: 1, turn: 0.2 }, (c) => {
      timber(c, [-84, 104], [SEAT - 9, SEAT], [-26, 24], 0xc06a4a, 0x9c4636, 0x7c3530, true);
      for (let i = 0; i < 40; i++) { const x = -80 + 180 * ((i + 0.6 * hash(i, 2)) / 40); kite(c, [x, SEAT - 8, 24.3], [x + 1.6, SEAT - 8, 24.3], [x + 0.4, SEAT - 2.4 - 3 * hash(i, 5), 24.3], [x + 1.4, SEAT - 2.4 - 3 * hash(i, 5), 24.3], GRAIN); }
      for (let i = 0; i < 9; i++) { const x = -78 + 150 * hash(i, 13), z = -20 + 40 * hash(i, 17), l = 20 + 26 * hash(i, 19); kite(c, [x, SEAT + 0.3, z + 1], [x + l, SEAT + 0.3, z + 1], [x + 3, SEAT + 0.3, z], [x + l - 3, SEAT + 0.3, z], 0x96483a); }
    });
    k.clay('legs', { group: 'bench', res: 1.2, soft: 0.4 }, (c) => { for (const [x, z, s] of [[-66, 14, -1], [-58, -18, -0.6], [88, 14, 1], [80, -18, 0.6]] as const) c.limb([x, SEAT - 8, z], [x + s * 9, FLOOR - 1, z + (z > 0 ? 7 : -7)], 5.4, 4.6, 0x9c4636); });
    k.clay('block', { group: 'block', res: 1, turn: 0.2 }, (c) => timber(c, [WORK[0] + 3, WORK[0] + 34], [SEAT, SEAT + 11], [-24, 3], 0xb8674a, 0x8f4034, 0x74332e));

    person(k, 'm', POSE, {
      ...PLACE, age: 'young', skin: SKIN.fair, face: { mood: 'calm', brow: 0x3a2226 }, hair: { style: 'none', color: 0x3a2226 },
      top: { color: BLUE, sleeves: 'rolled', neck: 'v', paint: (x, y, z) => (z > 1 && y > 23 + Math.abs(x) * 1.5 ? BLUE : y > 32.6 ? BLUE : BLACK), sleeve: BLUE }, skirt: { color: BLUE, len: 17, wrap: true },
      legs: { color: RED, shoe: 'none' }, hands: { L: 'fist', R: 'fist' }, apart: ['L', 'R'], pop: true,
    });
    // Full shirt sleeves, the collar, the jerkin falling over his lap, and its ties behind.
    for (const q of ['L', 'R'] as const) {
      k.clay(`sleeve${q}`, { parent: `m.arm${q}`, group: 'm', res: 2.2, soft: 0.5 }, (c) => {
        c.plate([[-20.6, 5, 5.4], [-16.6, 6.6, 7], [-9, 6, 6.4], [-1, 5.4, 5.8], [2.8, 3, 3.8]], (x, y, z) => { const a = Math.atan2(x, z); return y > -4.4 + 1.2 * Math.sin(a * 3) ? BLACK : FOLDS.some(([A, y0, y1, w]) => { const d = Math.abs(((a - A + 9.4248) % 6.2832) - 3.1416) * 6, t = (y - y0) / (y1 - y0); return t > 0 && t < 1 && d < w * Math.sin(t * 3.1416) ** 0.6; }) ? BLUE2 : BLUE; }, { n: 9 });
        c.plate([[-22, 5.2, 5.6], [-20.4, 5.8, 6.2], [-18.8, 5.2, 5.6]], 0x8fc2cf, { n: 9 });
      });
      // The jerkin falls over his thighs, with the blue shirt showing under it.
      k.clay(`lap${q}`, { parent: `m.leg${q}`, group: 'm', res: 2, soft: 0.6 }, (c) => c.plate([[-20.6, 9.8, 10.6, 0, 0.6], [-17, 9.8, 10.8, 0, 0.6], [-7, 9, 9.8], [3, 7.8, 8.6]], (x, y, z) => (z < -5 || (y > -3 && z < 5) || y < -16.4 + 0.8 * Math.sin(Math.atan2(x, z) * 4) ? BLUE : BLACK), { n: 9 }));
    }
    k.clay('collar', { parent: 'm.body', group: 'm', res: 2.2, soft: 0.4 }, (c) => { c.sheet((u, v): V3 => { const a = lerp(-2.5, 2.5, u), q = 5 + 1.5 * v; return [-Math.sin(a) * q, 32.4 + 4.6 * v - 2.2 * Math.abs(a / 2.5) ** 3, -0.6 - Math.cos(a) * q]; }, 0.7, 0x8fc2cf); for (const s of [1, -1]) c.at([s * 4.4, 32, 3.4], [38, s * 34, s * -24], () => c.plate([[-3.6, 1.6, 0.9], [2.6, 3.2, 1]], 0x8fc2cf, { n: 4, turn: 45 })); });
    k.clay('belt', { parent: 'm.body', group: 'm', res: 2.2, soft: 0.4 }, (c) => c.plate([[2.6, 10.6, 9.2, 0, -0.2], [5.4, 10.4, 9, 0, -0.2]], (x, _y, z) => (z < 3 && Math.abs(x) < 11 ? 0xf0ece4 : BLACK), { n: 10, turn: 18 }));
    k.clay('straps', { parent: 'm.body', group: 'm', res: 2, soft: 0.6 }, (c) => c.plate([[6, 9.4, 7.8], [17, 11.8, 8.6, 0, 0.4], [26, 12.6, 7.6], [31.4, 9.6, 6.2, 0, -0.6], [33.6, 5.6, 5, 0, -0.6]], (x, y, z) => (z > 0 && y > 21 + Math.abs(x) * 1.6 ? BLUE : BLACK), { n: 10, turn: 18 }));
    k.clay('ties', { parent: 'm.body', group: 'ties', res: 3, soft: 0.3 }, (c) => { for (const [i, y] of [30.6, 21, 11].entries()) { const X = -6.6 - i * 0.6, Z = -7; for (const [a, b, d] of [[-1.6, 2.8, -1.8], [1.2, -0.4, -3.4]] as const) c.limb([X, y, Z], [X + a, y + b, Z + d], 0.4, 1.7, BLACK, 0.5); for (const [a, b, d, e] of [[-2.2, -3.4, -2.6, -5], [1.4, -4, -0.6, -4.6]] as const) c.tube([[X, y, Z], [X + a * 0.6, y + b * 0.3, Z + d * 0.7], [X + a, y + b, Z + d], [X + a, y + e, Z + d * 0.7]], [0.45, 0.4, 0.35, 0.2], BLACK); c.ball(X, y, Z - 0.2, 0.8, BLACK); } });
    for (const q of ['L', 'R'] as const) k.clay(`shoe${q}`, { parent: `m.foot${q}`, group: 'm', res: 2.4, soft: 0.5 }, (c) => c.profile([[-4.2, -5.4], [-4.6, -1], [-3.8, 2.6], [2.2, 3], [5, 0.8], [9, -1.4], [12.6, -2.2], [16.6, -0.6], [15.6, -3.6], [12.6, -5.2]], (x, z) => Math.abs(x) - 3.3 - Math.max(0, Math.min(z, 6)) * 0.08 + Math.max(0, z - 6) * 0.3, (_x, y, z) => (y < -4.2 + Math.max(0, z - 11) * 0.5 ? 0x5a2026 : y > -0.6 && y < 0 && z > 4 ? 0xb85048 : 0x9c3032)));
    for (const q of ['L', 'R'] as const) k.clay(`cuff${q}`, { parent: `m.shin${q}`, group: 'm', res: 2.2, soft: 0.3 }, (c) => c.plate([[-28, 4.4, 5], [-26.4, 4.9, 5.4], [-24.6, 4, 4.4]], 0xa8383a, { n: 7 }));
    // Tight curls, dark, with red lights.
    k.clay('hair', { parent: 'm.skull', group: 'm.hair', res: 3, turn: 0.1, soft: 0.4 }, (c) => {
      c.ball(0, 11.6, -2, [6.1, 6.7, 6.5], 0x22141c);
      c.cut(() => c.shape([-5, 0, 1.6, 5, 14, 12], (x, y, z) => Math.max(Math.hypot(x / 5, (y - 8) / 6) - 1, (1.8 - z) / 5) * 5, 0x3a2226));
      for (let i = 0; i < 84; i++) { const v = 1 - ((i + 0.5) / 84) * 1.55, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - v * v)), x = Math.sin(a) * q * 7.2, z = -1.7 + Math.cos(a) * q * 7.6, y = 11.4 + v * 7.8; if (z > 2.2 && y < 14.4) continue; c.ball(x, y, z, 1.15 + 0.35 * hash(i, 3), hash(i, 9) < 0.4 ? 0x94462f : 0x4a2828); }
    });
    k.clay('hammer', { parent: 'm.handR', at: [0, -4.6, 0], group: 'hammer', res: 3, soft: 0, turn: 0.2, pop: true }, (c) => { c.limb([0, 0, -7], [0, 0, 14], 1.05, 0.9, 0xe0c284); c.at([0, 0, 13.6], [0, 0, 180], () => { c.plate([[-5.4, 2.7, 2.7], [-1.6, 2.7, 2.7]], 0x7fabc0, { n: 8, turn: 22.5 }); c.plate([[-6.2, 2.3, 2.3], [-5.2, 2.3, 2.3]], 0xf4f2ec, { n: 8, turn: 22.5 }); c.plate([[-2, 2, 2], [1.4, 2, 2]], 0x7fabc0, { n: 8, turn: 22.5 }); c.plate([[1.2, 2.5, 2.5], [4.8, 2.4, 2.4]], 0x7fabc0, { n: 8, turn: 22.5 }); }); });
    k.clay('chisel', { parent: 'm.handL', at: [0, -4.6, 0], group: 'chisel', res: 2.4, soft: 0.3, pop: true }, (c) => { c.limb([0, 0, -5.6], [0, 0, 5], 0.8, 0.95, 0x4a4456); c.at([0, 0, 5.6], [90, 0, 0], () => c.plate([[-0.8, 1.5, 1.5], [0.8, 1.7, 1.7]], 0x4a4456, { n: 6 })); c.limb([0, 0, -6.4], [0, 0, -4.6], 0.5, 0.8, 0xb9c4cc); });

    // Chips that fly, and some that flew before.
    k.clay('h0', { at: TIP, group: 'h0', res: 2, shadow: false }, (c) => c.plate([[-0.7, 0.9, 1.8], [0.7, 1.5, 1]], 0xffdc5a, { n: 4 }));
    for (let i = 1; i < CHIPS; i++) k.copy(`h${i}`, 'h0', { at: TIP, group: `h${i}`, scale: [0, 1.9, 0.8, 1.2, 0.7, 1.5, 0.9][i] });
    for (let i = 0; i < 9; i++) { const x = -20 + 120 * hash(i, 31), z = 40 + 50 * hash(i, 37); k.copy(`d${i}`, 'h0', { at: [x, yard(x, z) + 0.8, z], rot: [80, 90 * hash(i, 3), 20], group: `d${i}` }); }
    k.clay('flash', { at: [TIP[0], TIP[1] + 27, TIP[2] + 6], ink: false, shadow: false, res: 1 }, (c) => c.glow(5, () => { for (let i = 0; i < 8; i++) c.at([0, 0, 0], [0, 0, i * 45 + 22], () => c.plate([[5, 1.2, 0.8], [i % 2 ? 11 : 16, 0.5, 0.6]], 0xfffbe0, { n: 4, turn: 45, r: 0 })); }));
    // Dust he blows off the coin.
    k.clay('puff0', { at: TIP, ink: 'soft', shadow: false, res: 1.4 }, (c) => c.soft(1, () => { for (const [x, y, q] of [[-6, -1, 2.6], [-2, 1.6, 3.8], [3, -0.6, 4.6], [6.6, 2.4, 3.2], [8.6, -2, 2.4]] as const) c.ball(x, y, 0, q, 0xf6e8bc); }));
    k.copy('puff1', 'puff0', { at: TIP, scale: 0.7, group: 'puff1' });

    for (const [i, [X, Y, z, w]] of [[-50, 418, -900, 420], [-260, 340, -1100, 480], [-150, 470, -1000, 420]].entries()) cloud(k, `cl${i}`, { kind: 'wisp', at: at(X, Y, z), w, h: 60, seed: i + 15, colors: [0xf8eee8, 0xe2d5d6, 0xc9bccb], ink: 'soft' });
    birds(k, 'birds', { at: at(-88, 392, -520), n: 4, size: 18, spread: [90, 36, 40], color: 0x6a5a64, tips: 0x4a3c48, heading: 30, ink: false, seed: 4 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 2);
    // How far the hammer is up (1), or down on the chisel (−1).
    const h = 1 / DRAWINGS, rows: number[][] = [[0, 0, 0, 0], [0.17, 0, 0, 0]];
    for (const b of BLOWS) rows.push([b - 5 * h, 1, -0.7, 0], [b - 2 * h, 1.05, -0.9, 0], [b, -1, 1, 0], [b + 1.6 * h, -1, 1, 0], [b + 4 * h, -0.55, 0.3, 0]);
    rows.push([0.62, -0.1, 0, 0.1], [0.69, 0, -0.3, 1], [0.8, 0, 0, 1], [0.9, 0, 0, 0]);
    const [u, dip, bow] = keys(t, rows), mixV = (a: V3, b: V3, s: number): V3 => [lerp(a[0], b[0], s), lerp(a[1], b[1], s), lerp(a[2], b[2], s)], to = u > 0 ? UP : DOWN, s = Math.min(1, Math.abs(u));
    const near = BLOWS.map((b) => t - b), hit = Math.max(0, ...near.map((d) => (d >= -1e-6 && d < 0.03 ? 1 - d / 0.03 : 0)));
    const [now, place] = act(mixV(mixV(REST[0], to[0], s), LAP[0], bow), mixV(mixV(REST[1], to[1], s), LAP[1], bow), dip, bow, hit, breath);
    strike(r, 'm', POSE, now);
    r.move('m', place.at![0] - PLACE.at![0], place.at![1] - PLACE.at![1], place.at![2] - PLACE.at![2]);
    r.show('flash', near.some((d) => d >= -1e-6 && d < 1.5 * h));
    r.move('work', 0, -1.2 * hit, 0); r.turn('work', 2 * hit, 0, 0);
    // The post trembles: the coins on it swing and settle.
    const ring = near.reduce((q, d) => q + (d >= 0 && d < 0.12 ? Math.exp(-d * 34) * Math.sin(d * 260) : 0), 0);
    for (let i = 0; i < 5; i++) { r.turn(`c${i}`, 0, (i % 2 ? -1 : 1) * 7 * ring + 2 * wave(t, 1, i * 0.2), 1.6 * ring); r.move(`c${i}`, 0.6 * ring, 0, 0); }
    // Chips: thrown up from the edge of the chisel, gone when they reach the ground.
    for (let i = 0; i < CHIPS; i++) {
      const j = near.findIndex((d) => d >= -1e-6 && d < 0.1), d = j < 0 ? 0 : near[j] * LOOP, g = (q: number) => hash(i, j + 2, q), a = (g(1) - 0.35) * 2.2, v = 70 + 70 * g(2), y = (90 + 70 * g(4)) * d - 0.5 * 420 * d * d;
      r.show(`h${i}`, j >= 0 && y > -46); if (j < 0) continue;
      r.move(`h${i}`, Math.sin(a) * v * d * 1.3, y, (10 + 60 * g(3)) * d); r.turn(`h${i}`, 700 * d * g(5), 500 * d, 300 * d);
    }
    // Two puffs of dust when he blows.
    [0.735, 0.765].forEach((a, i) => { const d = clamp((t - a) / 0.09), n = `puff${i}`; r.show(n, d > 0 && d < 1); r.move(n, 8 + 40 * d ** 0.6, 2 + 10 * d - 4 * i, 8); r.scale(n, (0.5 + 0.9 * d) * (d > 0.7 ? 1 - (d - 0.7) * 2.6 : 1)); });
    const shut = near.some((d) => d >= -1e-6 && d < 2.4 * h) || [0.12, 0.86].some((b) => Math.abs(t - b) < 0.012); r.show('m.blink', shut); r.show('m.face', !shut);
    flapBirds(r, 'birds', t, { n: 4, beats: 10, drift: 12 });
    for (let i = 0; i < 3; i++) r.move(`cl${i}`, (12 + i * 3) * wave(time, 1, i * 0.21), 0);
    r.camera(3 * wave(time, 1), 2 * wave(time, 2, 0.2) - 1.4 * hit, 0);
  },
  audio: { root: 'G3', scale: 'major', space: 0.3, layers: [{ type: 'birdsong', gain: 0.35 }, { type: 'breeze', gain: 0.35 }, { type: 'pad', gain: 0.16, tone: 0.5 }], events: [{ type: 'hammer', gain: 0.6, at: BLOWS }, { type: 'coin', gain: 0.19, at: BLOWS.map((b) => b + 0.012) }, { type: 'sigh', gain: 0.4, at: 0.725 }] },
});
