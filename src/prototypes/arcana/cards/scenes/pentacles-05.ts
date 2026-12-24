/**
 * V of Pentacles. Two people go by under a lit church window, through driving snow. He swings himself along on his crutches, the
 * bell at his neck knocking with every lurch; she walks a step ahead, bent into the wind. Under the window they stop for breath,
 * with its gold at their feet, and neither looks up. Then on, past the dark of a buttress, to the next window, which is the same.
 * Kept from Smith's card: five pentacles in their tree in stained glass with its heavy frame, black wall and white snow; his
 * bandaged brow, bell, blue smock and torn green sleeve, one bare foot in straps and one lame leg; her spotted shawl full of
 * holes, blue and green skirts in tatters, and her naked feet.
 */
import { facet, type V3 } from '../../engine/clay';
import { hash } from '../../engine/color';
import { bump, defineScene, ease, held, onCard, saw, wave, type Kit } from '../../engine/kit';
import { cloth, pen, type Wearer } from '../../models/cloth';
import { lay, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { kite, stainedGlass, type Stone } from '../../models/places';
import { snow } from '../../models/weather';

const LOOP = 12, DRAWINGS = 108, TILT = 6, FLOOR = 12, WALL = -92, BAY = 264, HIP = 62;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
const NIGHT = 0x201d33, BRICK = 0x3b3654, SNOW = 0xdfe7f8, PRINT = 0xb3bfdc, STONE: Stone = { base: 0xa3929f, top: 0xc9bcc2, line: 0x5f5268, dark: 0x3a3148 };
const SMOCK = 0x8ccbe0, OLIVE = 0xa2a544, SKIN = 0xcb7d4c, WOOD = 0x9c4a34, SHAWL = 0xdb7446, INK = 0x7a3030, MOSS = 0x8aa84e;
/** Snow lies flat where they walk and is blown up against the wall. */
const ground = (z: number): number => FLOOR + 40 * ease((-34 - z) / 56);

const high = (z: number): number => ground(z) + 5 * Math.max(0, (z - 90) / 160) ** 2;

// ---- the way they go: 0 at rest under one window, 5 at rest under the next. He takes one swing for two of her steps.
const SWINGS = 5, PACE = BAY / SWINGS, SET = 0.17, STOP = 0.85;
const way = (t: number): number => { const u = Math.max(0, Math.min(1, (t - SET) / (STOP - SET))), w = 0.09, k = 1 / (1 - w); return SWINGS * (u < w ? (k * u * u) / (2 * w) : u > 1 - w ? 1 - (k * (1 - u) ** 2) / (2 * w) : k * (u - w / 2)); };
/** Something that stands still and then goes one pace, between a and b of every swing. */
const step = (q: number, a: number, b: number): number => { const n = Math.floor(q + 1e-6); return n + ease((q - n - a) / (b - a)); };
/** The crutches go half a pace ahead of him and are passed by half a pace, so they stay at his sides; when he stops they come up level. */
const prop = (q: number, a: number, b: number): number => { const n = Math.min(SWINGS - 1, Math.floor(q + 1e-6)), e = ease((q - n - a) / (b - a)), c = SWINGS - 0.2 + a; return (n ? n - 0.5 + e : 0.5 * e) + 0.5 * ease((q - c) / (SWINGS - c)); };
/** How far out the right one is set while he goes, clear of his skirts. */
const WIDE = 14;
const lift = (q: number, a: number, b: number): number => { const p = q - Math.floor(q); return p <= a || p >= b ? 0 : Math.sin((Math.PI * (p - a)) / (b - a)); };

// ---- him
const MS = 1.45, MH = at(-50, 94, 20), M: Place = { at: [MH[0], MH[1] - HIP * MS, MH[2]], rot: [0, 38, 0], scale: MS };
const LAME: Pose = { ...POSES.stand, body: [9, -4, 4], head: [-20, 16, -4], legR: [-6, 0, -6], shinR: [88, 0, 0], footR: [30, 0, 0], footL: [0, 4, 0] };
/** Where foot and crutches stand at rest, and where the pads sit under his arms. */
const FOOT: V3 = [-31, FLOOR + 8, 30], TIPS: Record<'R' | 'L', V3> = { R: [-80, FLOOR, 38], L: [-17, FLOOR, -26] }, PADS: Record<'R' | 'L', V3> = { R: at(-55, 126, 36), L: at(-20, 126, 5) }, REACH = 118, GRIP = 66;
const unit = (a: V3, b: V3): V3 => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; };
const along = (a: V3, d: V3, s: number): V3 => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s];
/** His pose with foot and crutch tips at these places, all seen from his own body. */
const swinging = (foot: V3, tips: Record<'R' | 'L', V3>, lean: number, nod: number): Pose => {
  let p = reach({ ...LAME, body: [9 + lean, -4, 4], head: [-20 - lean * 0.6 + nod, 16, -4], shinR: [88 - lean, 0, 0] }, M, 'footL', foot, { bend: [0.7, 0.2, 0.7] });
  for (const s of ['R', 'L'] as const) p = reach(p, M, `hand${s}`, along(tips[s], unit(tips[s], PADS[s]), GRIP), { bend: s === 'R' ? [-0.9, 0.1, -0.3] : [0.6, 0.1, -0.9] });
  return p;
};
const MAN = swinging(FOOT, TIPS, 0, 0);
const LEAN = (s: 'R' | 'L', tip: V3): V3 => lay(unit(tip, PADS[s]), [0.6, 0, 0.8]);

// ---- her
const WS = 1.6, WH = at(35, 116, -16), W: Place = { at: [WH[0], WH[1] - HIP * WS, WH[2]], rot: [0, 72, 0], scale: WS, sex: 'woman' };
const BENT: Pose = { ...POSES.stand, body: [21, 6, 0], head: [14, -34, 0] };
const TOES: Record<'R' | 'L', V3> = { R: [30, 0, -10], L: [3, 0, -24] };
const clutch = (p: Pose): Pose => reach(reach(p, W, 'handR', at(69, 158, 0), { bend: [-0.7, -1, 0.05] }), W, 'handL', at(70, 154, -8), { bend: [0.3, -1, -0.6] });
const treading = (f: Record<'R' | 'L', V3>, up: Record<'R' | 'L', number>, stoop: number): Pose => {
  let p: Pose = { ...BENT, body: [21 + stoop, 6, 0], head: [14 - stoop * 0.4, -34, 0] };
  for (const s of ['R', 'L'] as const) p = { ...reach(p, W, `foot${s}`, f[s], { bend: [1, 0.3, 0.2] }), [`foot${s}`]: [up[s], 0, 0] };
  return clutch(p);
};
const heel = (x: number): number => Math.max(0, Math.min(34, (WH[0] - 16 - x) * 1.6));
const toes = (x: Record<'R' | 'L', number>, up: Record<'R' | 'L', number>): Record<'R' | 'L', V3> => { const f = (s: 'R' | 'L'): V3 => [x[s], ground(TOES[s][2]) + 8 + up[s] + heel(x[s]) * 0.22, TOES[s][2]]; return { R: f('R'), L: f('L') }; };
const WOMAN = treading(toes({ R: TOES.R[0], L: TOES.L[0] }, { R: 0, L: 0 }), { R: heel(TOES.R[0]), L: heel(TOES.L[0]) }, 0);

function man(k: Kit): void {
  person(k, 'm', MAN, {
    ...M, skin: SKIN, face: { mood: 'sad', gaze: true, brow: 0x4a2c2c }, hair: { style: 'short', color: 0x5a3830 }, beard: { style: 'short', color: 0x5a3830 },
    top: { color: SMOCK, sleeves: 'rolled', sleeve: OLIVE, neck: 'v' }, hands: { L: 'fist', R: 'fist' }, legs: { color: SKIN, right: 0x5f88a8, shoe: 'bare' }, skirt: { color: 0x5b9dbb, len: 25, flare: 1, folds: 5, lining: 0x4a7c9c },
  });
  const smock = pen([{ p: [[-47, 96], [-49, 82], [-46, 68], [-41, 58], [-38, 52]] }, { p: [[-41, 92], [-42, 78], [-38, 66], [-32, 58]] }, { p: [[-58, 92], [-61, 76], [-60, 62]], t: [2.6, 0] }, { p: [[-28, 90], [-29, 76], [-25, 64]] }]);
  cloth(k, 'smock', { who: 'm', pose: MAN, place: M, joint: 'hips', at }, [[[-63, 107, 16], [-53, 106, 30], [-36, 106, 32], [-24, 108, 18]], [[-67, 80, 21], [-52, 78, 40], [-34, 79, 42], [-20, 82, 25]], [[-70, 54, 22], [-53, 50, 46], [-35, 50, 48], [-20, 55, 28]]], (x, y) => (smock(x, y) ? 0x3f6f96 : hash(Math.floor(x * 0.7), Math.floor(y * 0.7), 5) < 0.05 ? 0xe2f1f6 : SMOCK), { nu: 12, nv: 4, fold: 1.4, hem: 6, back: 0x4a7c9c, amp: [0.8, 0, 0.3] });
  // Cap with a white band round the brow.
  k.clay('cap', { parent: 'm.skull', group: 'cap', res: 2.4, soft: 0.5, turn: 0.2 }, (c) => c.at([0, 1.3, 0], [-10, 0, 6], () => { c.plate([[9.4, 8.6, 9.2, 0, -0.8], [13, 9, 9.8, 0, -1], [17.4, 7.4, 8.4, 0, -1.8], [20, 3.4, 4.6, -1, -3]], 0x86506e, { n: 10 }); c.plate([[9.8, 9.3, 9.9, 0, -0.8], [13, 9.6, 10.3, 0, -0.9]], 0xdbe9f0, { n: 10 }); }));
  // The bell of the leper on a cord.
  k.pivot('cord', { parent: 'm.body', at: [0, 27, 7.4], rot: [-9, 0, 0] });
  k.clay('bell', { parent: 'cord', group: 'bell', res: 3.2, soft: 0.5 }, (c) => {
    for (const s of [-1, 1]) c.tube([[s * 5.4, 6, -2.4], [s * 2.4, -1, 0.4], [0, -6.4, 0.8]], [0.5, 0.5, 0.5], 0x8a3a30);
    c.plate([[-13.4, 3.4, 3.4, 0, 1.4], [-12, 2.6, 2.6, 0, 1.4], [-8.4, 2.1, 2.1, 0, 1.4], [-6.8, 0.8, 0.8, 0, 1.4]], 0xd9a53a, { n: 8 }); c.ball(0, -13.8, 1.4, 1, 0x7a4a28);
  });
  // Straps round the bare shin, a ragged knee, a boot on the lame foot.
  k.clay('straps', { parent: 'm.shinL', group: 'm', res: 2.4, soft: 0.5 }, (c) => { c.plate([[-27, 2.9, 3.3], [-18, 3.6, 4.1, 0, -0.6], [-9, 4.4, 4.9, 0, -0.9]], SKIN, { n: 8 }); c.tint(() => { for (const [y, a] of [[-24, 12], [-20, -14], [-15.6, 12]]) c.at([0, y, 0], [0, 0, a], () => c.box(0, 0, 0, 12, 1.3, 12, 0, 0xe2c25a)); }); c.plate([[-10.6, 5.6, 6.2, 0, -0.8], [-5, 5.6, 6, 0, -0.6], [2, 4.8, 5.2]], 0x5c4058, { n: 7 }); });
  k.clay('knee', { parent: 'm.legL', group: 'm', res: 2, soft: 0.5 }, (c) => c.plate([[-30.4, 5.2, 5.8], [-14, 5.6, 6], [-9, 4.8, 5.2]], 0x5c4058, { n: 7 }));
  k.clay('boot', { parent: 'm.footR', group: 'm', res: 2, soft: 0.5 }, (c) => { c.profile([[-4.6, -5.8], [-4.6, 5], [3.4, 5], [7.4, -1.4], [14.4, -3.4], [14.8, -5.8]], (x, z) => Math.abs(x) - 4 + Math.max(0, z - 4) * 0.16, 0x47587a); c.tint(() => c.box(0, 3.6, 0, 12, 1.4, 14, 0, 0xc9a94a)); });
  for (const s of ['R', 'L'] as const) k.clay(`crutch${s}`, { at: TIPS[s], rot: LEAN(s, TIPS[s]), group: `crutch${s}`, res: 1.6, soft: 0.5 }, (c) => {
    c.limb([0, 0, 0], [0, REACH - 3, 0], 1.9, 2.5, WOOD); c.at([0, REACH - 1, 0], [0, 0, 90], () => c.plate([[-9, 2.4, 2.6], [-6, 3.3, 3.5], [6, 3.3, 3.5], [9, 2.4, 2.6]], 0xb2603e, { n: 7 }));
    c.tint(() => { for (let i = 0; i < 9; i++) c.box(0.8, 10 + i * 11, 2, 0.9, 5, 3, 0, 0x6b2f2a); });
  });
}
function woman(k: Kit): void {
  person(k, 'w', WOMAN, {
    ...W, skin: 0xecb27e, face: { mood: 'sad' }, hair: { style: 'short', color: 0x4a3040 }, top: { color: 0x9a4a3a, sleeves: 'tight' }, hands: { L: 'fist', R: 'fist' }, legs: { color: 0xe39a68, shoe: 'bare' }, skirt: { color: 0x55703a, len: 42, wrap: true },
  });
  const on: Wearer = { who: 'w', pose: WOMAN, place: W, joint: 'body', at }, low: Wearer = { ...on, joint: 'hips' };
  const dots = (x: number, y: number, s: number, r: number) => { const j = Math.floor(y / s), i = Math.floor(x / s + (j & 1) * 0.5), a = (i + 0.5 - (j & 1) * 0.5) * s + (hash(i, j, 3) - 0.5) * s * 0.35, b = (j + 0.5) * s + (hash(i, j, 5) - 0.5) * s * 0.35; return Math.hypot(x - a, y - b) < r; };
  cloth(k, 'green', low, [[[8, 94, -34], [24, 92, 2], [40, 92, 6], [53, 94, -14]], [[-2, 64, -40], [16, 62, 7], [34, 62, 11], [47, 68, -14]], [[-10, 45, -42], [8, 37, 7], [28, 34, 11], [40, 38, -14]]], (x, y) => (dots(x, y, 5.4, 1.15) ? 0x3c4a2c : MOSS), { nu: 16, nv: 5, fold: 3, hem: 9, back: 0x4d6234, amp: [1.6, 0, 0.6] });
  cloth(k, 'blue', low, [[[12, 112, -30], [26, 112, 0], [42, 113, 3], [56, 114, -14]], [[6, 88, -36], [22, 86, 6], [40, 84, 9], [55, 92, -14]]], () => 0x72b4d0, { nu: 12, nv: 3, fold: 2.6, hem: 7, back: 0x44789a, amp: [1.2, 0, 0.4] });
  const tears = pen([{ p: [[60, 183], [48, 174], [40, 160], [37, 146]] }, { p: [[31, 150], [42, 141], [54, 142], [64, 152]], t: [0, -4] }, { p: [[27, 137], [40, 126], [53, 128], [63, 140]], t: [0, -4] }, { p: [[24, 122], [38, 111], [52, 114], [61, 126]], t: [0, -4] }, { p: [[21, 106], [32, 97], [44, 101]], t: [0, -3.4] }, { p: [[58, 172], [61, 160], [59, 146]] }]);
  const hole = (x: number, y: number) => ([[48, 158, 5, 2.6], [51, 134, 3.6, 2], [53, 119, 5, 2.4], [30, 90, 3, 1.8]] as const).some(([a, b, p, q]) => Math.hypot((x - a) / p, (y - b) / q) < 1);
  cloth(k, 'shawl', on, [[[41, 181, -27], [51, 194, -6], [60, 192, 0], [67, 184, -8]], [[25, 164, -34], [36, 167, 4], [53, 167, 13], [65, 166, 4]], [[14, 138, -36], [28, 139, 7], [47, 139, 16], [63, 142, 4]], [[10, 112, -34], [24, 111, 8], [43, 114, 15], [60, 122, 2]], [[4, 82, -26], [20, 86, 8], [40, 97, 12], [58, 110, 0]]], (x, y) => (hole(x, y) ? 0x4a2430 : tears(x, y) ? INK : x < 42 - (y - 140) * 0.1 && dots(x, y, 8.2, 1.5) ? 0xf6c6b2 : SHAWL), { nu: 16, nv: 10, fold: 1.1, hem: 9, back: 0x8e3f34, amp: [1.6, 0, 0.8] });
  // The same shawl over her head.
  k.clay('hood', { parent: 'w.skull', group: 'hood', res: 1.9, soft: 0.5, turn: 0.2 }, (c) => {
    c.plate([[-11, 10, 9.6, 0, -6], [-4, 10.2, 9.8, 0, -4.4], [4, 9.8, 9.6, 0, -3.4], [11, 9.6, 9.8, 0, -3], [16.6, 8, 8.6, 0, -3], [20, 4.4, 5.4, 0, -3.6], [21, 1.2, 1.8, 0, -4.4]], (x, y, z) => (z > 2.6 ? 0xf0a878 : dots(z * 1.4 + 40, y * 1.4 + x * 0.2, 8.2, 1.5) ? 0xf6c6b2 : SHAWL), { n: 14 });
    c.cut(() => c.shape([-12, -16, 0, 12, 17, 18], (x, y, z) => Math.max(Math.hypot(x / 7.8, (y - 4) / 12) * 8 - 8, -1.4 - z), INK));
  });
  // Hair the wind has pulled out of it.
  k.clay('strands', { parent: 'w.skull', group: 'w.hair', res: 2.2, soft: 0.5 }, (c) => { for (const [x, y, d] of [[-6.4, 13.6, 2.4], [5.6, 14.6, 0]]) c.tube([[x, y, 4], [x * 1.16, y - 4, 6.4], [x * 1.4, y - 8 - d, 6.6]], [0.6, 0.6, 0.3], 0x4a3040); });
}

/** One bay of the church: wall, window, buttress, snow on every ledge, and the light it throws on the ground. */
function bay(k: Kit, n: string): void {
  const Z = WALL, X = BAY / 2;
  k.clay(`${n}.wall`, { parent: n, group: 'wall', res: 0.6, ink: false }, (c) => {
    c.slab([-X - 0.2, 0, Z - 20], [X + 0.2, 470, Z], [1, 1, 1], () => NIGHT);
    for (let i = 0; i < 62; i++) { const row = Math.floor(hash(i, 1) * 36), y = 52 + row * 11.6, x = -X + 8 + Math.floor(hash(i, 2) * 9 + (row & 1) * 0.5) * 25; if ((Math.abs(x + 11) < 78 && y > 168 && y < 410) || x + 24 > X) continue; kite(c, [x, y, Z + 0.3], [x + 21, y, Z + 0.3], [x, y + 1.6, Z + 0.3], [x + 21, y + 1.6, Z + 0.3], BRICK); if (hash(i, 3) < 0.45) kite(c, [x, y - 10, Z + 0.3], [x + 1.6, y - 10, Z + 0.3], [x, y, Z + 0.3], [x + 1.6, y, Z + 0.3], BRICK); }
  });
  const g = at(0, 219, Z + 4), s = 1.53 * (at(1, 219, Z + 4)[0]);
  stainedGlass(k, `${n}.window`, { parent: n, at: g, scale: s, stone: STONE, glow: 4, res: 1.4 });
  // The deep lower ledge of the frame, with snow on it, and more along the eaves.
  k.clay(`${n}.ledge`, { parent: n, group: 'ledge', res: 1 }, (c) => {
    const y = g[1] - 13.4 * s, w = 42 * s; c.slab([-w, y - 20, Z], [w, y, Z + 19], [1, 1, 1], (_x, h) => (h > y - 0.1 ? STONE.top : STONE.base));
    for (let i = 0; i < 26; i++) { const x = -w + 6 + (2 * w - 14) * hash(i, 11), q = y - 3 - 14 * hash(i, 12); kite(c, [x, q, Z + 19.3], [x + 4 + 6 * hash(i, 13), q, Z + 19.3], [x, q + 1.3, Z + 19.3], [x + 4 + 6 * hash(i, 13), q + 1.3, Z + 19.3], STONE.line); }
  });
  const drift = (name: string, x0: number, x1: number, y: number, z0: number, z1: number, h: number) => k.clay(`${n}.${name}`, { parent: n, group: 'snow', res: 0.8, turn: 0.3 }, (c) => c.sheet(facet((u, v) => { const e = Math.min(1, u * 5, (1 - u) * 5) ** 0.5, i = Math.round(u * 12), q = 0.6 + 0.6 * hash(i % 12, 17, name.length), prof = [[z0, 0.9], [z0 + (z1 - z0) * 0.5, 1], [z1 + 1, 0.55], [z1 + 2.4, -0.3]][Math.round(v * 3)]; return [x0 + (x1 - x0) * u, y + h * q * e * prof[1], prof[0]]; }, 12, 3), 1, SNOW));
  drift('sill', -43 * s, 43 * s, g[1] - 13.4 * s, Z, Z + 18, 6); drift('eaves', -X, X, 486, Z - 20, Z + 22, 12);
  k.clay(`${n}.cornice`, { parent: n, group: 'ledge', res: 0.6 }, (c) => c.slab([-X - 0.2, 468, Z - 20], [X + 0.2, 486, Z + 20], [1, 1, 1], () => STONE.base));
  k.clay(`${n}.roof`, { parent: n, group: 'snow', res: 0.5, ink: false }, (c) => kite(c, [-X - 0.2, 488, Z - 6], [X + 0.2, 488, Z - 6], [-X - 0.2, 760, Z - 240], [X + 0.2, 760, Z - 240], 0xdfe5f2));
  // Buttress at the end of the bay.
  k.clay(`${n}.buttress`, { parent: n, group: 'buttress', res: 0.6 }, (c) => { for (const [w, z, y0, y1] of [[17, 40, 0, 210], [14, 24, 210, 468]]) c.slab([X - w, y0, Z - 4], [X + w, y1, Z + z], [1, 1, 1], () => 0x35304c); });
  k.clay(`${n}.caps`, { parent: n, group: 'snow', res: 0.8, turn: 0.3 }, (c) => c.plate([[208, 20, 11, X, Z + 32], [213, 19.4, 10.4, X, Z + 32], [218, 16.6, 8.4, X, Z + 30], [222, 10, 4, X - 2, Z + 27]], SNOW, { n: 9, turn: 8 }));
  // Ripples the wind has left.
  k.clay(`${n}.ripples`, { parent: n, ink: false, shadow: false, res: 0.4 }, (c) => { for (let i = 0; i < 26; i++) { const z = 74 + 330 * hash(i, 31) ** 1.3, w = 12 + 22 * hash(i, 32), x = -X + 2 * X * hash(i, 33), y = high(z) + 0.5, d = 1.6 + z * 0.012; kite(c, [x - w, y, z], [x + w * 0.2, y, z + d], [x + w * 0.1, y, z - d * 0.4], [x + w, y, z + d * 0.6], i % 3 ? 0xc4d0ee : 0xeef3fd); } });
  // Its light on the snow, slanting away from the wall: soft at the edges, and in it five gold coins nobody picks up.
  k.clay(`${n}.light`, { parent: n, group: 'light', res: 0.5, ink: false, shadow: false }, (c) => c.glow(1, () => c.sheet((u, v) => { const z = -84 + 144 * v; return [(u - 0.5) * (92 + 58 * v) + 12 * v, ground(z) + 0.9, z]; }, 0.4, (u, v) => {
    const x = (u - 0.5) * 60, y = v * 104, E = Math.min(30 - Math.abs(x), (104 - y) * 0.8, y + 6) + 1.6 * Math.sin(y * 0.5 + x * 0.2) + 1.2 * Math.sin(x * 0.9);
    if (E < 1.8) return -1;
    for (const [a, b] of [[0, 24], [-12, 50], [12, 50], [-12, 79], [12, 79]]) if (Math.hypot(x - a, y - b) < 9.6) return 0xffcf5c;
    return E < 4.4 ? 0xe6dfdc : E < 7 ? 0xf6e2c0 : 0xffe3a4;
  })));
}

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS); k.tilt(TILT); k.low(120);
    k.sky({ stops: [[-0.2, 0x2a2844], [0.2, 0x242240], [0.6, 0x1c1b34], [1, 0x15142a]] });
    k.light({ dir: [-0.36, 0.62, 0.72], tones: [[0.28, 0.28, 0.52], [0.50, 0.53, 0.80], [0.94, 0.95, 1.0]], ink: 0.8, area: { r: 230, at: [0, 130, 0] }, fog: { color: 0x26243e, near: 900, far: 1500, max: 0.9 } });
    k.world({ eye: [0, 190, 600], at: [0, 170, 0], fit: [250, 420], yaw: 36, pitch: [-8, 34] });
    k.land({ rect: [-1300, WALL - 2, 1300, 760], cell: 8, texel: 4, ink: false, height: (_x, z) => high(z), color: SNOW });

    k.pivot('road'); k.pivot('b0', { parent: 'road' }); bay(k, 'b0');
    for (const i of [-3, -2, -1, 1, 2, 3, 4]) k.again(`b${i}`, 'b0', { parent: 'road', at: [i * BAY, 0, 0] });
    man(k); woman(k);
    // Breath in the cold while they stand.
    for (const [n, x, y, z] of [['m', -30, 146, 42], ['w', 75, 170, 4]] as const) k.clay(`${n}.breath`, { at: at(x, y, z), group: 'breath', res: 1, ink: false, shadow: false }, (c) => c.glow(1, () => { c.ball(0, 0, 0, 2.6, 0x8d8fb4); c.ball(3.4, 1.4, 0, 1.8, 0x8d8fb4); }));
    // Tracks: what they have already trodden, and one more set for every pace to come.
    const mark = (x: number, z: number, w: number, d: number, n: string) => { k.clay(n, { parent: 'road', ink: false, shadow: false, res: 1 }, (c) => tread(c, x, z, w, d)); };
    const tread = (c: Parameters<typeof kite>[0], x: number, z: number, w: number, d: number) => { const y = ground(z) + 0.5; kite(c, [x - w, y, z], [x, y, z + d], [x, y, z - d], [x + w, y, z], PRINT); };
    k.clay('tracks', { parent: 'road', ink: false, shadow: false, res: 0.4 }, (c) => { for (let i = 0; i < 16; i++) for (const [j, m] of MARKS.entries()) tread(c, m[0] - (i && TIP(j) ? i - 0.5 : i) * PACE, m[1] + (i && j === 1 ? WIDE : 0), m[2], m[3]); });
    for (let i = 1; i <= SWINGS; i++) for (const [j, m] of MARKS.entries()) mark(m[0] + (TIP(j) ? i - 0.5 : i) * PACE, m[1] + (j === 1 ? WIDE : 0), m[2], m[3], `mark${i}.${j}`);
    for (const j of [1, 2]) mark(MARKS[j][0] + SWINGS * PACE, MARKS[j][1], MARKS[j][2], MARKS[j][3], `last${j}`);
    snow(k, { at: [0, 200, 20], w: 620, h: 520, d: 300, n: 1500, wind: -26, speed: 40, glow: 1 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), q = way(time), body = step(q, 0.26, 0.86), road = PACE * (0.5 * q + 0.5 * body), him = PACE * body - road, her = PACE * q - road;
    r.move('road', -road, 0, 0);
    // Tips first, then he lets himself fall forward between them and catches up with the good foot.
    const p = q - Math.floor(q + 1e-6), sway = bump(p, 0.24, 0.9), sink = -4 * bump(p, 0.02, 0.5) + 2 * bump(p, 0.45, 0.85), breath = wave(t, 4);
    const from = (e: V3, a: number, b: number, h: number, go = step, wide = 0): V3 => [e[0] + PACE * go(q, a, b) - road - him, e[1] + h * (lift(q, a, b) + (go === prop ? 0.5 * bump(q, SWINGS - 0.2 + a, SWINGS) : 0)) - sink, e[2] + wide * ease((q - a) / (b - a)) * (1 - ease((q - SWINGS + 0.2 - a) / (0.2 - a)))];
    const tips = { R: from(TIPS.R, 0.02, 0.32, 9, prop, WIDE), L: from(TIPS.L, 0.05, 0.36, 9, prop) }, pose = swinging(from(FOOT, 0.42, 0.84, 9), tips, 8 * sway - 1.2 * breath, 6 * sway);
    r.move('m', him, sink, 0); strike(r, 'm', MAN, pose);
    for (const s of ['R', 'L'] as const) { const a = LEAN(s, TIPS[s]), b = LEAN(s, tips[s]), n = `crutch${s}`; r.move(n, tips[s][0] + him - TIPS[s][0], tips[s][1] + sink - TIPS[s][1], tips[s][2] - TIPS[s][2]); r.turn(n, b[0] - a[0], b[1] - a[1], b[2] - a[2]); }
    const going = Math.min(1, Math.max(0, (time - SET) / 0.03)) * Math.min(1, Math.max(0, (STOP + 0.07 - time) / 0.1));
    r.turn('cord', 7 * going * Math.sin(p * 6.2832 * 2 + 1), 0, 16 * going * Math.sin(p * 6.2832 * 2));
    // She walks evenly, two short steps to his one.
    const x = { L: TOES.L[0] + PACE * step(q, 0.04, 0.46) - road - her, R: TOES.R[0] + PACE * step(q, 0.54, 0.96) - road - her }, up = { L: 6 * lift(q, 0.04, 0.46), R: 6 * lift(q, 0.54, 0.96) }, dip = -1.6 * Math.abs(Math.sin(p * 6.2832)) * going;
    const f = toes(x, up); for (const s of ['L', 'R'] as const) f[s] = [f[s][0], f[s][1] - dip, f[s][2]];
    strike(r, 'w', WOMAN, treading(f, { L: heel(x.L), R: heel(x.R) }, 1.5 * breath * (1 - going) + 2 * going)); r.move('w', her, dip, 0);
    const gust = 4 * wave(t, 6) + 3 * wave(t, 11, 0.3); /* The leg she leaves behind her carries the skirt with it. */ const push = going * (bump(p, 0.36, 0.86) + 0.8 * bump(p, 0.9, 1.3) + 0.8 * bump(p, -0.1, 0.3)); r.turn('green', -5 * push, 0, -0.5 * gust - 3 * push); r.turn('shawl', 0, 0, -0.35 * gust); r.turn('blue', 0, 0, -0.4 * gust);
    for (const [n, m] of [['m', 0.09], ['w', 0.05], ['m', 0.52], ['w', 0.6], ['m', 0.93]] as const) { const shut = Math.abs(t - m) < 0.011; if (shut || m < 0.1) { r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); } }
    for (let i = 1; i <= SWINGS; i++) for (const j of MARKS.keys()) r.show(`mark${i}.${j}`, q >= i - 1 + MARKS[j][4]);
    for (const j of [1, 2]) r.show(`last${j}`, q >= SWINGS - 0.005);
    for (const [n, a] of [['m', 0.02], ['w', 0.08], ['m', 0.94], ['w', 0.97]] as const) { const p = saw(t - a + 0.05, 1) / 0.055; if (a < 0.5 || p < 1) { const on = p < 1; r.show(`${n}.breath`, on); if (on) { r.scale(`${n}.breath`, 0.5 + 0.9 * p); r.move(`${n}.breath`, 9 * p, 3 * p, 2 * p); } } }
    r.camera(3 * wave(time, 1), 2 * wave(time, 1, 0.25), 0);
  },
  audio: { root: 'D2', scale: 'minor', space: 0.6, layers: [{ type: 'gale', gain: 0.4 }, { type: 'wind', gain: 0.35, tone: 0.3 }], events: [{ type: 'bell', gain: 0.12, at: [0.278, 0.402, 0.5255, 0.649, 0.773] }, { type: 'footstep', gain: 0.3, at: [0.305, 0.4285, 0.552, 0.676, 0.801] }, { type: 'knock', gain: 0.14, at: [0.2425, 0.3665, 0.49, 0.614, 0.7375, 0.84] }] },
});
/** What they leave in the snow at every pace: x, z, half its length and breadth, and when in the pace it is there. */
const TIP = (j: number): boolean => j === 1 || j === 2;
const MARKS: readonly (readonly number[])[] = [[-26, 34, 8, 3.4, 0.84], [-80, 38, 3, 2.4, 0.32], [-17, -26, 3, 2.4, 0.36], [8, -24, 7.4, 3, 0.46], [36, -10, 7.4, 3, 0.96]];
