/**
 * King of Wands. The fire that does not need to shout. He looks down; the salamander at his foot runs to the staff and breathes on
 * it, the glow climbs the wood, small flames open at its tip, and the beasts on the throne light up one after another. He has not moved.
 * Kept from Smith's card: the King in profile, leaning a little forward, flames for a crown over a red cap with black dots, green cape
 * cut into tongues, chain with a lion's head, red robe, yellow mantle with curled salamanders, the drab cloth over the seat; the tall
 * orange back with black lions and salamanders biting their tails, its dark side; grey step, orange earth, a hill to the right.
 */
import { curve, facet, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { cloth, newts, pen, pin } from '../../models/cloth';
import { salamander } from '../../models/creatures';
import { crown } from '../../models/crowns';
import { burn, flame } from '../../models/fire';
import { lids, lower } from '../../models/gaze';
import { boulders, cloud, tuft } from '../../models/nature';
import { blend, idle, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { put, stroke, union, type Flat } from '../../models/places';
import { leaf, SHAPE, spot as grow } from '../../models/plants';
import { wand } from '../../models/regalia';
import { WANDS_LION, WANDS_SALAMANDER } from '../../models/thrones';

const LOOP = 12, DRAWINGS = 96, H = 341, TILT = 7, S = 2.7;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const RED = 0xdf3f2a, GREEN = 0x6d957c, MINT = 0x8acca0, DRAB = 0xc2b27c, YELLOW = 0xf2e67c, INK = 0x32202a, ORANGE = 0xf2a650, GREY = 0xcfc2c4, EARTH = 0xd08a4a;
/** The step he sits on, and the ground his staff stands on. */
const FLOOR = at(-60, 47, -14)[1], FOOT = at(-87.5, 24, 10), GROUND = FOOT[1];
/** Where a point of the card lies on the step. */
const lay = (x: number, y: number, floor = FLOOR): V3 => { let a = -400, b = 330; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (at(x, y, m)[1] < floor) a = m; else b = m; } return at(x, y, a); };

// ---- the staff
const TOP = at(-74, 299, -84), LONG = Math.hypot(TOP[0] - FOOT[0], TOP[1] - FOOT[1], TOP[2] - FOOT[2]), UP = [0, 1, 2].map((i) => (TOP[i] - FOOT[i]) / LONG) as unknown as V3;
/** How far up the wood a height of the card is. */
const high = (y: number): number => { let a = 0, b = LONG; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (FOOT[1] + UP[1] * m < at(0, y, FOOT[2] + UP[2] * m)[1]) a = m; else b = m; } return a; };
const onStaff = (y: number): V3 => { const l = high(y); return [FOOT[0] + UP[0] * l, FOOT[1] + UP[1] * l, FOOT[2] + UP[2] * l]; };

// ---- the King
const PLACE: Place = { at: [at(19, 151, -50)[0], at(0, 151, -50)[1], -50], rot: [0, -78, 0], scale: S, seated: true, sex: 'man' };
const sit = (nod: number, turn: number, lift: number): Pose => {
  let p: Pose = { ...POSES.sit, body: [14, 0, 0], head: [-13 + nod, turn, 0] };
  const near = lay(-52, 51), far = lay(-60, 66);
  p = reach(p, PLACE, 'footL', [near[0], FLOOR + 12, near[2]], { bend: [-1, 1, 0.3] }); p = reach(p, PLACE, 'footR', [far[0], FLOOR + 12, Math.max(-74, far[2])], { bend: [-1, 1, 0] });
  p = reach(p, PLACE, 'handR', onStaff(171), { grip: UP, bend: [0.3, -1, -0.4] }); return reach(p, PLACE, 'handL', at(9, 149 + lift, 14), { grip: [0.3, 1, 0.2], bend: [1, -0.9, 0.1] });
};
const POSE = sit(0, 0, 0), NOD = sit(8, 9, 0);
const on = { who: 'q', pose: POSE, place: PLACE, at }, hips = { ...on, joint: 'hips' as const }, body = { ...on, joint: 'body' as const };

// ---- Smith's pen
const ROBE = pen([
  { p: [[-13, 200], [-14, 180], [-19, 165], [-30, 157], [-60, 153]], t: [2.6, 1] }, { p: [[2, 200], [2, 180], [-1, 166], [-8, 157], [-26, 152]] }, { p: [[11, 200], [10, 182], [7, 168], [2, 161]], t: [2.8, 0] }, { p: [[21, 198], [20, 184], [17, 172]] },
  { p: [[-52, 141], [-42, 144.5], [-26, 143], [-13, 138], [-6, 132]], t: [0.6, -3] }, { p: [[-23, 134], [-20, 127], [-31, 119]], w: 1.1 }, { p: [[20, 141], [26, 134], [23, 128]] },
]);
const FALL = pen([
  { p: [[-38, 128], [-40, 108], [-43, 90], [-46, 80], [-42, 78]] }, { p: [[-38, 95], [-35, 78], [-31, 56]], w: 1 }, { p: [[-23, 116], [-23, 90], [-24, 58]], t: [2.6, 0] }, { p: [[-52, 146], [-60, 137], [-61, 110], [-61, 60]], t: [3, 0], w: 0.9 },
]);
const DRAPE = pen([
  { p: [[-5, 117], [-4, 100], [-5, 84]] }, { p: [[-1, 96], [3, 76], [9, 60], [18, 47]], w: 0.9 }, { p: [[40, 120], [31, 106], [29, 88], [28, 70], [30, 57], [38, 47], [52, 41]], w: 0.9 }, { p: [[56, 132], [50, 106], [53, 88]] }, { p: [[41, 90], [43, 74], [48, 65], [51, 53], [60, 42]] },
]);
/** The weave of that cloth: short slanting dashes in rows, thinning out toward the folds. */
const weave = (x: number, y: number): boolean => {
  const Y = y + 2.4 * Math.sin(x / 11), row = Math.floor(Y / 9.4), v = Y - row * 9.4, X = (x + v * 0.4) / 4.3 + hash(row, 4) * 3, i = Math.floor(X);
  return v < 3.6 && X - i < 0.27 && noise(x / 26 + 5, y / 34 + 2) > 0.44 && hash(i, row) > 0.14;
};
const CAPE = pen([{ p: [[-26, 236], [-24, 222], [-15, 212], [0, 212], [9, 221], [14, 234], [24, 242]], w: 0.9 }, { p: [[-31, 233], [-29, 218], [-31, 208]] }, { p: [[18, 236], [14, 222], [15, 212]], t: [2.8, 0] }]);

// ---- the back of the throne, a slab turned a little to the left like the step; its picture in units of the card
const TURN = 20, D: V3 = [Math.sin(TURN / 57.3), 0, Math.cos(TURN / 57.3)];
const wall = (x: number, y: number): V3 => { let z = -100; for (let i = 0; i < 12; i++) z = -100 - (at(x, y, z)[0] - 48) * (D[0] / D[2]); return at(x, y, z); };
const W0 = wall(5.5, 290), W1 = wall(84.5, 290), WIDE = Math.hypot(W1[0] - W0[0], W1[2] - W0[2]), LOW = wall(40, 100)[1], HIGH = wall(40, 341)[1], TALL = ((HIGH - LOW) * 276) / 241;
const cardX = (a: number) => 5.5 + (79 * a) / WIDE, cardY = (h: number) => 100 + (241 * h) / (HIGH - LOW);
/** Smith's lower lion, climbing: a mane like a burr, the body under it, a tail in an S. */
const CLIMBER = union((x, y) => Math.hypot(x - 57.5, y - 231) - 9.2 - 1.3 * Math.sin(Math.atan2(y - 231, x - 57.5) * 13), stroke([[58, 226], [61, 212], [56, 198]], 9), stroke([[52, 224], [44, 229]], 3.4), stroke([[60, 204], [66, 197], [69.4, 203], [66.4, 214], [68, 220]], 2.6));
const BEASTS: readonly { f: Flat; box: readonly [number, number, number, number]; when: number }[] = [
  { f: put(WANDS_SALAMANDER, 41, 243, 2.6), box: [15, 240, 64, 282], when: 0.6 }, { f: put(WANDS_LION, 39.5, 281.5, 2.3), box: [13, 279, 66, 322], when: 0.63 },
  { f: put(WANDS_SALAMANDER, 25.5, 312.5, 1.48), box: [12, 311, 39, 335], when: 0.66 }, { f: put(WANDS_SALAMANDER, 55.5, 314, 1.52, 0, -1), box: [41, 312, 69, 337], when: 0.68 }, { f: CLIMBER, box: [40, 190, 72, 244], when: 0.71 },
];
const ALL = union(...BEASTS.map((b) => b.f), put(WANDS_LION, 41, 345, 2.2, 0, -1));
const panel = (x: number, y: number): number => {
  if (x < 7 || (x > 8.8 && x < 10.4) || (x > 71.4 && x < 72.8) || (x > 75 && x <= 76.4)) return INK;
  if (x > 76.4) return x > 78 && x < 82.6 && Math.floor(y / 2.55) % 2 ? 0xa9604a : INK;
  if (ALL(x, y) < 0) return INK;
  const dash = ((y / 5.6) % 1 + 1) % 1; return dash < 0.55 && (Math.abs(x - 12.8) < 0.9 || Math.abs(x - 68.8) < 0.9) ? INK : ORANGE;
};

// ---- the country
/** Behind the step the land falls away, so that on the card it lies as low as Smith's: heights here are heights on the card. */
const lie = (x: number, z: number): number => {
  const cx = (x * 760) / (760 - z), rise = 1 - Math.exp((z + 130) / 240), hump = (c: number, w: number, h: number) => h * ease(1.1 - Math.abs(cx - c) / w);
  return 26 + 34 * rise + rise * (hump(170, 110, 34) + hump(-330, 190, 26) + hump(430, 170, 20) + 5 * (noise(cx / 60 + 3, z / 120) - 0.5));
};
const land = (x: number, z: number): number => { const f = ease((-z - 96) / 60), front = GROUND + 24 * ease((Math.abs(x) - 230) / 320) * noise(x / 170 + 1, z / 150) * ease((420 - z) / 500); return f <= 0 ? front : front + (at(0, lie(x, Math.min(-130, z)), z)[1] - front) * f; };
const earth = (x: number, z: number): number => { const s = (60 - z) / 24 + 1.4 * noise(x / 90 + 3, z / 60) + 0.4 * noise(x / 24, z / 30), i = Math.floor(s); return s - i < 0.13 && noise(x / 60 + i * 7, i * 3.1) > 0.45 ? 0x8a4a2c : hash(i, 8) > 0.6 ? 0xc67f45 : EARTH; };

// ---- the salamander's errand: moment, place on the card (its middle, on the step), heading in degrees (0 = to the left, as printed)
const ERRAND = [[0, 49, 11, 0], [0.27, 49, 11, 0], [0.31, 22, 19, 10], [0.36, -30, 24, 4], [0.385, -42, 27, -4], [0.6, -42, 27, -4], [0.63, -36, 24, -110], [0.655, -22, 20, -176], [0.71, 34, 11, -186], [0.74, 54, 8, -270], [0.765, 49, 11, -360], [0.9999, 49, 11, -360]] as const;
const SPOTS = ERRAND.map(([, x, y]) => lay(x, y));
const newtAt = (t: number): { p: V3; turn: number; run: number } => {
  let i = 0; while (i < ERRAND.length - 2 && t >= ERRAND[i + 1][0]) i++;
  const u = (t - ERRAND[i][0]) / (ERRAND[i + 1][0] - ERRAND[i][0]), a = SPOTS[i], b = SPOTS[i + 1];
  return { p: [a[0] + (b[0] - a[0]) * u, a[1], a[2] + (b[2] - a[2]) * u], turn: ERRAND[i][3] + (ERRAND[i + 1][3] - ERRAND[i][3]) * u, run: a === b || Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.5 ? 0 : 1 };
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xf0d9ae], [-0.14, 0xdfe6d8], [0, 0xbfe0ec], [0.3, 0xa4d3ea], [1, 0x7cbcdc]] });
    k.light({ dir: [-0.42, 0.62, 0.66], tones: 'day', ink: 0.62, area: { r: 240, at: [0, 140, 0] }, fog: { color: 0xeed8b0, near: 900, far: 3000, max: 0.4 } });
    k.world({ eye: [-10, 160, 570], at: [0, 164, 0], fit: [232, 372], yaw: 40, pitch: [-8, 34] });
    k.land({ rect: [-1000, -1000, 1000, 460], cell: 14, texel: 1.8, height: land, color: earth });
    for (const [i, [x, y, z, w]] of [[-170, 560, -1000, 600], [330, 470, -1000, 560], [-640, 420, -1000, 620], [720, 620, -1100, 700]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.08, res: 0.16, kind: 'wisp', seed: 11 + i, flip: i % 2 > 0, colors: [0xeef2e8, 0xd4e8ee, 0xbfdce8] });
    for (const [i, [x, z, w, h]] of [[-236, 0, 80, 44], [246, -40, 90, 56]].entries()) boulders(k, `rock${i}`, { at: [x, land(x, z) - 5, z], w, h, d: w * 0.7, n: 3, seed: 7 + i, colors: [0xc07a4a, 0x7e4038] });
    for (const [i, [x, z]] of [[-176, 70], [-206, -60], [206, 50], [-290, 30]].entries()) tuft(k, `tuft${i}`, { at: [x, land(x, z) - 1, z], h: 20, seed: i, color: i % 2 ? 0x9a8a44 : 0x7f8044 });

    // ---- the step, a corner of it toward us at the left, and the back of the throne
    const A: V3 = [-83 - 126 * (D[0] / D[2]), 0, -124], span = 226, deep = 330, h = FLOOR - GROUND + 4;
    k.pivot('step', { at: [A[0], GROUND - 4, A[2]], rot: [0, TURN, 0], group: 'step' });
    k.clay('step.s', { parent: 'step', group: 'step', res: 1, turn: 0 }, (c) => c.slab([0, 0, 0], [span, h, deep], [28, 5, 40], (x, y, z) => { const i = Math.floor(z / 8.3), j = Math.floor(x / 8.1); return y > h - 0.01 ? (x < 2 || z > deep - 6 ? 0xe0d5d4 : noise(x / 50, z / 26) > 0.72 ? 0xc3b5b8 : GREY) : y > h * 0.8 ? 0x6a5a62 : hash(i, j, 2) > 0.6 ? 0x8d7d86 : 0xa09098; }));
    k.pivot('back', { at: [W0[0], LOW, W0[2]], rot: [0, TURN, 0], group: 'back' });
    k.clay('back.face', { parent: 'back', group: 'back', res: 1.7, turn: 0.2 }, (c) => c.sheet((u, v) => [WIDE * u, TALL * v, 0], 0.6, (u, v) => (v > 0.985 ? INK : panel(cardX(WIDE * u), cardY(TALL * v)))));
    // Its side is dark, notched all the way up.
    k.clay('back.side', { parent: 'back', group: 'back', res: 1 }, (c) => { c.slab([0.2, FLOOR - LOW, -26], [WIDE + 0.4, TALL, -0.6], [1, 150, 5], (x, y, z) => (x < WIDE ? 0xd58842 : z > -5 || z < -22 ? INK : Math.floor(y / 2.55) % 2 ? 0xa9604a : INK)); c.slab([-4, TALL, -30], [WIDE + 4, TALL + 8, 3], [1, 1, 1], () => 0xe39a56); });
    // The same beasts again as embers, shown one after another.
    for (const [i, { f, box }] of BEASTS.entries()) for (const [q, col, heart] of [['a', 0xa82a1e, 0xd8421f], ['b', 0xc8301a, 0xffe07a]] as const) { const K = WIDE / 79, V = (HIGH - LOW) / 241; k.clay(`ember${i}${q}`, { parent: 'back', group: 'back', res: 0.95, ink: false, shadow: false }, (c) => c.glow(q === 'a' ? 2 : 5, () => c.shape([(box[0] - 5.5) * K, (box[1] - 100) * V, 0, (box[2] - 5.5) * K, (box[3] - 100) * V, 2.4], (x, y, z) => Math.max(f(cardX(x), cardY(y)) * K, z - 1.6, 0.2 - z), (x, y) => (f(cardX(x), cardY(y)) < -1.1 ? heart : col)))); }

    // ---- the King
    person(k, 'q', POSE, { ...PLACE, skin: 0xeeab90, face: { mood: 'calm', brow: 0x4a2620, lips: 0xb85a50}, hair: { style: 'none', color: 0x7a2c20 }, top: { color: RED, sleeves: 'none', neck: 'none' }, hands: { L: 'fist', R: 'fist' }, legs: { color: RED, shoe: 'none' } });
    // Sleeves of his own: narrow at the elbow, which stays under the mantle, open at the wrist.
    for (const s of ['L', 'R'] as const) {
      k.clay(`sleeve${s}0`, { parent: `q.arm${s}`, group: 'sleeves', res: 1.5 }, (c) => c.limb([0, 0, 0], [0, -19, 0], 4.2, 3.9, RED));
      k.clay(`sleeve${s}1`, { parent: `q.fore${s}`, group: 'sleeves', res: 1.9, turn: 0.2 }, (c) => c.plate([[-13.4, 5, 5.4], [-9, 5.2, 5.4], [-3, 4.6, 4.7], [1.6, 3.9, 3.9], [3.4, 2.2, 2.2]], (x, y, z) => (y < -13 ? 0x5a161c : y < -4 && Math.abs(((Math.atan2(x, z) * 1.6 + 9) % 1) - 0.5) < 0.09 ? INK : RED), { n: 9 }));
    }
    k.clay('cap', { parent: 'q.skull', group: 'q.hair', res: 2.2, soft: 0.5 }, (c) => c.profile([[2.4, 13], [2.6, 9], [1.8, 5], [-0.2, 2.4], [-3.4, 1.4], [-7, 2.2], [-8.8, 5], [-8.4, 11], [-6.8, 15.2], [-3, 17.4], [2, 16]], (x, z) => Math.abs(x) - 7 + Math.max(0, -z - 3) * 0.42, (_x, y, z) => { const j = Math.floor(y / 2.1), a = z / 2.2 + (j & 1 ? 0.5 : 0); return Math.hypot((a - Math.floor(a) - 0.5) * 2.2, (y / 2.1 - j - 0.5) * 2.1) < 0.62 ? INK : RED; }));
    lids(k, 'q', { skin: 0xeeab90 });
    crown(k, 'crown', { parent: 'q.skull', kind: 'kingWands', y: 11.8, lean: 2, grow: 0.98 });
    // Slippers on the step.
    for (const [n, x, y, turn] of [['near', -54, 50, 8], ['far', -61, 65, 0]] as const) { const p = lay(x, y); k.clay(`shoe.${n}`, { at: [p[0], FLOOR, Math.max(-74, p[2])], rot: [0, -90 + turn, 0], group: 'shoes', res: 1.4, soft: 0.5 }, (c) => c.profile([[-10, 0], [-11, 10], [-2, 16], [6, 13], [18, 6], [29, 2.4], [31, 0]], (w, z) => Math.abs(w) - 7.6 + Math.max(0, z - 6) * 0.24, (w, yy, z) => (yy < 3.4 && z > -4 && (z / 4.4) % 1 < 0.4 && Math.abs(w) > 2 ? 0x3d6a55 : MINT))); }

    // Robe: from the chest over the thigh to the knee, and down from it; the far knee behind.
    const robe = (x: number, y: number) => (ROBE(x, y) ? INK : RED), DARK = 0x7e1f22;
    cloth(k, 'chest', body, [
      [[-36, 222, -70], [-24, 226, -34], [0, 226, -14], [24, 224, -14], [40, 218, -40]], [[-31, 196, -70], [-23, 196, -34], [0, 196, -8], [24, 194, -6], [42, 190, -34]], [[-27, 172, -66], [-20, 170, -30], [2, 166, -4], [26, 166, -2], [42, 164, -30]], [[-34, 154, -60], [-22, 152, -26], [2, 146, 0], [26, 142, 2], [40, 140, -26]],
    ], robe, { nu: 20, nv: 5, fold: 1.6, back: DARK, res: 1.7 });
    cloth(k, 'farknee', hips, [[[-78, 146, -96], [-72, 151, -84], [-58, 153, -72]], [[-83, 118, -94], [-76, 120, -76], [-60, 120, -66]], [[-86, 84, -92], [-77, 80, -74], [-60, 76, -64]]], (x, y) => (Math.abs(x + 71 - (y - 110) * 0.05) < 0.9 && y < 140 ? INK : 0xcf3626), { nu: 7, nv: 5, fold: 2, back: DARK, res: 1.5 });
    cloth(k, 'thigh', hips, [
      [[-66, 151, -66], [-46, 156, -34], [-16, 160, -18], [14, 160, -12], [38, 154, -26]], [[-68, 146, -44], [-48, 149, -8], [-18, 149, 6], [14, 147, 8], [40, 142, -8]], [[-62, 134, -14], [-46, 134, 8], [-18, 133, 13], [14, 132, 12], [40, 130, -4]], [[-56, 122, -14], [-42, 122, 0], [-16, 122, 6], [14, 121, 4], [40, 124, -14]],
    ], robe, { nu: 16, nv: 6, fold: 1, back: DARK, res: 1.9, turn: 0.35 });
    cloth(k, 'fall', hips, [
      [[-66, 146, -52], [-62, 146, -18], [-46, 143, 8], [-28, 137, 16], [-13, 130, 6]], [[-65, 116, -46], [-61, 114, -12], [-45, 112, 12], [-28, 110, 18], [-14, 108, 4]], [[-67, 66, -44], [-62, 61, -8], [-46, 54, 16], [-28, 52, 20], [-15, 57, 4]],
    ], (x, y) => (FALL(x, y) ? INK : RED), { nu: 14, nv: 6, fold: 2.2, back: DARK, res: 1.8, amp: [0.3, 0, 0.3] });

    // The drab cloth over the seat, and the mantle that falls behind his elbow and out over the step.
    k.clay('seat', { at: [0, FLOOR, 0], group: 'seat', res: 0.4 }, (c) => c.slab([at(-10, 100, -40)[0], 0, -96], [at(62, 100, -40)[0], at(0, 119, -40)[1] - FLOOR, -8], [1, 1, 1], () => 0x9a8a5c));
    cloth(k, 'drape', hips, [
      [[-17, 121, -8], [6, 122, 2], [30, 126, -2], [43, 152, -20], [62, 184, -36]], [[-17, 114, 2], [6, 114, 14], [30, 114, 16], [50, 118, 10], [70, 128, -8]], [[-17, 86, 4], [4, 82, 18], [30, 82, 20], [54, 84, 16], [76, 92, -2]], [[-19, 54, 8], [2, 43, 28], [30, 41, 34], [57, 35, 44], [86, 33, 40]],
    ], (x, y) => (DRAPE(x, y) || weave(x, y) ? INK : DRAB), { nu: 18, nv: 7, fold: 2.2, back: 0x7a6a42, res: 1.7, group: 'drape' });
    const print = (x: number, y: number) => (newts(x + 0.22 * y, y, 12.4) ? INK : YELLOW);
    cloth(k, 'mantle', body, [
      [[12, 234, -10], [28, 240, -22], [42, 238, -48]], [[17, 203, 12], [42, 207, 15], [64, 208, -34]], [[38, 188, 17], [59, 186, 17], [75, 182, -32]], [[62, 162, 11], [73, 158, 2], [81, 150, -32]], [[63, 130, 10], [74, 126, 8], [85, 116, -20]], [[57, 98, 20], [73, 93, 20], [88, 86, -10]], [[62, 64, 30], [78, 62, 32], [96, 58, 6]], [[78, 34, 48], [94, 31, 50], [112, 35, 30]],
    ], print, { nu: 9, nv: 14, fold: 2, back: DRAB, res: 1.9, group: 'mantle' });
    cloth(k, 'lining', body, [[[-46, 200, -100], [-30, 202, -78]], [[-58, 176, -100], [-26, 176, -74]], [[-72, 154, -98], [-26, 154, -70]]], (x, y) => (y > 186 ? print(x, y) : ((x + y * 0.4) / 5) % 1 > 0.7 && (y / 4) % 1 > 0.55 ? INK : DRAB), { nu: 6, nv: 5, back: 0x7a6a42, res: 1.5, group: 'mantle' });
    // The green cape, cut into tongues.
    cloth(k, 'cape', body, [
      [[-17, 243, -76], [-16, 240, -44], [-3, 237, -30], [10, 244, -36], [14, 250, -62]], [[-33, 237, -80], [-27, 231, -28], [-1, 228, -8], [20, 236, -8], [32, 244, -46]], [[-41, 215, -80], [-32, 214, -18], [-3, 212, 1], [18, 218, 6], [38, 237, -45]], [[-43, 203, -78], [-31, 204, -18], [-6, 203, 5], [16, 209, 10], [40, 230, -44]],
    ], (x, y) => (CAPE(x, y) ? INK : GREEN), { nu: 26, nv: 5, fold: 1, hem: 6, back: 0x3c5a4a, res: 2, turn: 0.15, group: 'cape' });
    const P = pin(body);
    k.clay('chain', { parent: 'cape', group: 'chain', res: 2.6 }, (c) => {
      const L = curveOf([[-9, 239, -64], [-17, 240.5, -48], [-19, 240, -30], [-20, 230, -16], [-14, 224, -6], [-4, 228, -3], [4, 238, -14], [9, 246, -26], [13, 248, -42], [7, 247, -58]]);
      for (let i = 0; i <= 42; i++) { const p = P(...L(i / 42)); c.ball(p[0], p[1], p[2], i % 2 ? 0.72 : 0.95, i % 2 ? 0x8a5a2a : 0xf0cc58); }
      const h = P(-13.5, 220.5, -2); c.at(h, [0, -24, 0], () => { for (let i = 0; i < 9; i++) { const a = 1 + (i / 8) * 4.28, l = 1.5 + 1.1 * Math.max(0, -Math.cos(a)); c.at([Math.sin(a) * 2.6, 0.3 + Math.cos(a) * 2.7, -0.2], [0, 0, -a * 57.3], () => c.prism([[-1.2, -1], [1.2, -1], [0.3, l]], 'z', -0.6, 0.5, 0xb87a34)); } for (const e of [1, -1]) c.ball(e * 2.3, 2.9, 0, 1, 0xd89a40); c.plate([[-2.6, 1.3, 1], [-0.6, 2.7, 1.5], [1.6, 2.5, 1.4], [2.8, 1.2, 0.9]], 0xf0cc58, { n: 8 }); c.tint(() => { for (const s of [1, -1]) { c.ball(s * 1, 0.7, 1.2, 0.5, INK); } c.prism([[-0.5, -0.1], [0.5, -0.1], [0, -1]], 'z', 0, 4, INK); c.box(0, -1.7, 1, 2, 0.4, 3, 0, INK); }); });
    });
    // Frilled cuffs.
    for (const s of ['L', 'R'] as const) k.clay(`cuff${s}`, { parent: `q.fore${s}`, group: 'cuffs', res: 2.2, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const i = Math.round(u * 14) % 14, a = (i / 14) * Math.PI * 2, q = 2.8 + 1.7 * v; return [Math.sin(a) * q, -12.6 - v * (i % 2 ? 2.2 : 4), Math.cos(a) * q * 1.1]; }, 14, 1), 0.6, 0xf4ea8c));

    // ---- the staff
    k.pivot('staff', { at: FOOT, rot: [Math.atan2(UP[2], UP[1]) * 57.3, 0, -Math.asin(UP[0]) * 57.3], group: 'wand' });
    wand(k, 'wand', { parent: 'staff', group: 'wand', length: LONG, thick: 4.4, grip: 0, leaves: 0, seed: 9, wood: 0xb24a2e, bend: 1.2 });
    const sprig = (n: string, y: number, s: number, tip: P2, set: readonly P2[]) => { k.pivot(n, { parent: 'staff', at: [s * 3.4, high(y), 2], group: 'wand' }); k.clay(`${n}.s`, { parent: n, group: 'wand', res: 2.2, turn: -0.4 }, (c) => { c.tube([[-s * 1.4, -1, -0.4], [tip[0] * 0.6, tip[1] * 0.3, 0.6], [tip[0], tip[1], 1]], [1, 0.8, 0.6], 0x4a3420); for (const [a, l2] of set) leaf(c, grow([tip[0], tip[1], 1.4], [Math.sin(a / 57.3), Math.cos(a / 57.3), 0.1], [0, 0, 1]), SHAPE.leaf, l2, 0x86a85a, { edge: 0x2f4a2a, line: 0.5, wide: 0.86 }); }); };
    sprig('s0', 295, -1, [-3, 5], [[8, 11], [-58, 9]]); sprig('s1', 294, 1, [3, 6], [[-6, 13], [48, 9]]); sprig('s2', 274, -1, [-8, 3], [[-20, 12], [-80, 9]]); sprig('s3', 240, 1, [8, 4], [[28, 12], [88, 10], [-20, 8]]);
    // The glow that climbs it, and the flames that open where the leaves are.
    for (const [q, l, r, c0] of [[0, 6, 5.8, 0xffd860], [1, 12, 5.5, 0xf6902c], [2, 18, 5.2, 0xc8341c]] as const) k.clay(`heat${q}`, { parent: 'staff', group: 'heat', at: [0, 0, 0], res: 1.4, ink: false, shadow: false }, (c) => c.glow(6 - q, () => c.plate([[-l, r * 0.6, r * 0.6], [-l * 0.6, r, r], [l * 0.6, r, r], [l, r * 0.6, r * 0.6]], c0, { n: 7 })));
    flame(k, 'f0', { parent: 'staff', at: [0, LONG - 2, 3], h: 34, w: 19, group: 'flames' });
    flame(k, 'f1', { parent: 'staff', at: [-9, high(276), 4], h: 17, w: 10, group: 'flames' }); flame(k, 'f2', { parent: 'staff', at: [10, high(243), 4], h: 17, w: 10, group: 'flames', like: 'f1' });

    // ---- the one who does it
    salamander(k, 'newt', { at: SPOTS[0], rot: [0, 180, 0], scale: 1.04, colors: [0x241a24, 0xf5b840] });
    k.pivot('breath', { parent: 'newt.body', at: [18, 11, 0], rot: [0, 0, -84], group: 'flames' }); flame(k, 'puff', { parent: 'breath', h: 20, w: 11, group: 'flames' });
    // Two bowls of fire keep him company outside the picture.
    for (const [i, [x, z]] of ([[-178, -40], [190, -70]] as const).entries()) {
      k.clay(`bowl${i}`, { at: [x, land(x, z) - 2, z], group: `bowl${i}`, res: 0.8, soft: 0.5 }, (c) => { c.plate([[0, 15, 15], [5, 13, 13], [8, 5, 5], [52, 5, 5], [58, 10, 10], [70, 24, 24], [75, 25, 25]], (_x, y) => (y > 72 ? 0xf0a85a : y > 56 ? 0xb0603a : 0x8f4a34), { n: 8 }); });
      flame(k, `bf${i}`, { at: [x, land(x, z) + 70, z], h: 62, ...(i && { like: 'bf0' }) });
    }
    k.particles({ count: 22, colors: [0xffc060, 0xf07a2c], center: [0, GROUND + 170, -20], box: [380, 330, 150], velocity: [6, 26, 0], sway: 8, size: 1.7, glow: 1, twinkle: true });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), T = (v: number) => Math.max(0, Math.min(1, v));
    // The King: one look down, and up again.
    const [nod] = keys(t, [[0, 0], [0.17, 0], [0.22, 1], [0.4, 0.8], [0.5, 0], [0.99, 0]]);
    idle(r, 'q', t, { calm: 0.35, blinks: [0.07, 0.48, 0.8] }); lower(r, 'q', nod > 0.35); strike(r, 'q', POSE, blend(POSE, NOD, nod));
    // The salamander.
    const { p, turn, run } = newtAt(t), w = run * wave(t, 40), look = bump(t, 0.12, 0.3), at0 = SPOTS[0];
    r.move('newt', p[0] - at0[0], 0, p[2] - at0[2]); r.turn('newt', 0, turn, 0); r.turn('newt.body', 0, 9 * w, 6 * look + 4 * bump(t, 0.38, 0.5) + 0.8 * wave(t, 6)); r.move('newt.body', 0, 1.6 * look + bump(t, 0.38, 0.5), 0);
    for (const [q, s] of [[0, 1], [1, -1]]) r.turn(`newt.legs${q}`, 0, s * 20 * w, 0); r.turn('newt.tail', 0, 12 * wave(t, 40, 0.25) * run + 9 * look, 0);
    // Its breath, the glow that climbs, the flames, the beasts.
    const blow = T((t - 0.395) / 0.02) * T((0.455 - t) / 0.02); r.show('puff', blow > 0); r.scale('puff', Math.max(0.01, blow)); burn(r, 'puff', t, { beats: 16 });
    const climb = T((t - 0.42) / 0.16); for (const q of [0, 1, 2]) { const u = climb - q * 0.035; r.show(`heat${q}`, climb > 0.01 && climb < 0.999); r.move(`heat${q}`, 0, high(34) + (LONG - high(34) - 10) * T(u), 0); }
    const lit = (a: number, b: number) => ease((t - a) / 0.03) * ease((b - t) / 0.07), F = [lit(0.565, 0.85), lit(0.545, 0.76), lit(0.52, 0.72)];
    F.forEach((f, i) => { r.show(`f${i}`, f > 0.02); r.scale(`f${i}`, Math.max(0.01, f)); burn(r, `f${i}`, t + i * 0.013, { beats: 12 }); });
    BEASTS.forEach(({ when }, i) => { const u = (t - when) / 0.13; r.show(`ember${i}a`, (u > 0 && u < 0.18) || (u > 0.72 && u < 1)); r.show(`ember${i}b`, u >= 0.18 && u <= 0.72); });
    for (const i of [0, 1]) burn(r, `bf${i}`, t + i * 0.02, { beats: 9 });
    for (const [i, s] of ['s0', 's1', 's2', 's3'].entries()) r.turn(s, 3 * wave(t, 3, i * 0.3), 0, 4 * wave(t, 2, i * 0.31) + 5 * bump(t, 0.5, 0.7));
    r.turn('mantle', 0, 0, 0.35 * wave(t, 2)); r.turn('chain', 0, 0, 0);
    for (let i = 0; i < 4; i++) r.move(`wisp${i}`, 22 * wave(time, 1, i * 0.23), 0, 0);
    r.camera(4 * wave(time, 1) - 10 * bump(t, 0.3, 0.6), 2 * wave(time, 1, 0.25), -14 * bump(t, 0.3, 0.7));
  },
  audio: { root: 'D3', scale: 'minor', space: 0.3, layers: [{ type: 'fire', gain: 0.3 }, { type: 'wind', gain: 0.2 }, { type: 'drone', gain: 0.2, tone: 0.4 }], events: [{ type: 'whoosh', gain: 0.22, at: 0.38 }, { type: 'whoosh', gain: 0.2, at: 0.52 }, { type: 'gong', gain: 0.24, at: 0.6 }] },
});
/** A smooth line through points, by its length 0–1. */
function curveOf(p: readonly V3[]): (u: number) => V3 { return (u) => curve(p, u * (p.length - 1)); }
