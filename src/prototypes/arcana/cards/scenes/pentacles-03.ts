/**
 * III of Pentacles. In an unfinished church a mason stands on his bench and looks round at the two who have brought the plan.
 * He turns back to the pier, three taps, chips fly; and then daylight finds the tracery, and one after another the three
 * pentacles above them light up. All three look. Then the monk nods and goes back to the drawing.
 * Kept from Smith's card: the great arch in a brick wall, three pentacles and a rose in its tracery over a clustered pier, the
 * dark behind; the mason from behind, his white sleeves, grey cape, yellow apron, blue hose and mallet, on a red bench; the
 * tonsured monk in his ruffled cowl looking up; the patron in a hooded cloak of orange with red spots, the plan over his hand.
 */
import { facet, poly, type P2, type V3 } from '../../engine/clay';
import { hash } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { workbench } from '../../models/furniture';
import { blend, carve, offer, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { checkers, kite, nave, opening, ribbon, STONE, tracery, wall } from '../../models/places';

const CHIPS = 7, LOOP = 10, DRAWINGS = 80, TILT = 5, FLOOR = 11, SCALE = 1.715, SILL = 27.7;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
const DARK = 0x1d1829, WHITE = 0xf2ede4, CAPE = 0x8f8aa4, CAPE_D = 0x686280, COAT = 0x4b4358, HOSE = 0x7db9ca, BOOT = 0x7c728e, APRON = 0xe6c73c, BROWN = 0x8a5a34;
const HABIT = 0x6b4a46, HABIT_D = 0x4a3036, ORANGE = 0xe38a48, FOLD = 0xb05c3a, MAUVE = 0xc38c98, MAUVE_D = 0x966478, SPOT = 0xcf3a2c, PAPER = 0xf6f0e2, PEN = 0x6f5a72;
/** The blows of the mallet. */
const BLOWS = [0.2, 0.265, 0.33], LIT = [0.46, 0.52, 0.58];

// ---- the mason
const M: Place = { at: [-66, 46.4, -8], rot: [0, 140, 0], scale: 1.51 };
const STANCE: Pose = { ...POSES.stand, body: [0, -6, 0], head: [2, -52, 0], legL: [-4, 0, 5], legR: [4, 0, -5], footR: [0, -34, 0], footL: [0, 10, 0] };
const withLeft = reach(STANCE, M, 'handL', at(-92, 210, -22), { bend: [-0.6, -1, 0] });
const swing = (p: V3, dir: V3): Pose => reach(withLeft, M, 'handR', p, { grip: dir, bend: [0.1, -1, 0.35] });
const REST = swing(at(-33, 178, 12), [1, -0.24, 0.5]), UP = swing(at(-42, 194, 14), [0.1, 1, 0.35]), HIT = swing(at(-32, 171, 10), [1, 0.22, 0.05]);

// ---- the monk and the patron
const K: Place = { at: [34, FLOOR, 25], rot: [0, -36, 0], scale: 1.6 };
const LISTEN: Pose = { ...POSES.stand, body: [5, 0, 0], head: [-25, -12, -10] };
const MONK = offer({ ...LISTEN, armL: [8, 0, 2], foreL: [-6, 0, 0] }, K, 'handR', at(17, 141, 26), { fingers: [-1, -0.25, 0.2], palm: [0, -1, 0], bend: [-0.2, -1, -0.6] });
const D: Place = { at: [62, FLOOR, 21], rot: [0, -108, 0], scale: 1.6 };
const PATRON = offer({ ...POSES.stand, body: [2, 0, 0], head: [-6, 8, 0], armR: [-56, 0, 4], foreR: [-50, 0, 0] }, D, 'handL', at(13, 123, 42), { fingers: [-1, 0.1, -0.3], palm: [0, 1, 0], bend: [0.3, -1, 0.6] });

const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A smooth line through points. */
const spline = (P: readonly V3[], w: number): V3 => {
  const q = Math.max(0, Math.min(P.length - 2, Math.floor(w))), u = w - q, a = P[Math.max(0, q - 1)], b = P[q], c = P[q + 1], d = P[Math.min(P.length - 1, q + 2)];
  return [0, 1, 2].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * u + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * u * u + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * u ** 3)) as unknown as V3;
};
/** The patron's cloak as the card shows it, row by row from the neck to the hem: over the forearm with the plan, round to a lip at the side, and the back panel beyond it. */
const CLOAK: readonly (readonly V3[])[] = [
  [[46, 176, 28], [51, 178, 38], [58, 180, 42], [68, 181, 42], [71, 181, 38], [81, 178, 14]],
  [[37, 170, 32], [43, 172, 46], [56, 174, 53], [71, 172, 50], [73, 172, 46], [84, 168, 17]],
  [[26, 143, 38], [35, 147, 52], [51, 151, 58], [69, 152, 54], [72, 152, 49], [84, 150, 15]],
  [[11, 121, 42], [24, 117, 54], [46, 124, 62], [66, 126, 58], [69, 126, 52], [84, 126, 15]],
  [[13, 103, 40], [25, 91, 54], [44, 98, 62], [62, 100, 60], [65, 100, 53], [83, 100, 15]],
  [[15, 76, 38], [27, 65, 53], [43, 68, 60], [57, 68, 60], [60, 68, 53], [84, 68, 15]],
  [[23, 51, 38], [35, 38, 51], [44, 33, 56], [52, 31, 59], [54, 24, 53], [84, 18, 15]],
];
const cloak = (u: number, v: number): V3 => { const w = v * 6; return spline(CLOAK.map((r) => spline(r, u * 5)), w); };
/** Red spots, scattered as if by hand. Card units. */
const spotted = (x: number, y: number, r = 2.5): boolean => { const j = Math.floor(y / 9.4), i = Math.floor(x / 10.4 + (j & 1) * 0.5), a = (i + 0.5 - (j & 1) * 0.5) * 10.4 + 3 * (hash(i, j, 3) - 0.5), b = (j + 0.5) * 9.4 + 3 * (hash(i, j, 5) - 0.5); return Math.hypot((x - a) * 0.95, y - b) < r * (0.85 + 0.4 * hash(i, j, 7)); };
/** Pen strokes on the cloak: loops that hang from the forearm to the shoulder. */
const LOOPS = ([[[15, 121, 0], [27, 110, 0], [43, 112, 0], [59, 136, 0]], [[15, 113, 0], [26, 95, 0], [44, 95, 0], [60, 121, 0]], [[17, 101, 0], [29, 79, 0], [46, 78, 0], [59, 99, 0]], [[33, 163, 0], [41, 149, 0], [54, 143, 0], [62, 146, 0]], [[22, 82, 0], [32, 62, 0], [46, 56, 0], [55, 66, 0]]] as V3[][]).map((p) => Array.from({ length: 13 }, (_, i): P2 => { const q = spline(p, i / 4); return [q[0], q[1]]; }));
const near = (x: number, y: number, p: readonly P2[], w: number): boolean => { let t = 0; const L = p.length - 1; for (let i = 0; i < L; i++) { const [a, b] = p[i], [c, d] = p[i + 1], q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); t = Math.max(t, w * Math.sin(Math.PI * (0.06 + 0.88 * ((i + q) / L))) - Math.hypot(x - a - (c - a) * q, y - b - (d - b) * q)); } return t > 0; };

function mason(k: Kit): void {
  person(k, 'm', REST, {
    ...M, skin: 0xeba36a, face: { mood: 'calm', gaze: true }, hair: { style: 'curls', color: 0xc97634 },
    top: { color: CAPE, sleeves: 'puff', sleeve: WHITE, neck: 'high' }, hands: { L: 'open', R: 'fist' }, legs: { color: HOSE, shoe: 'cuffed', shoeColor: BOOT, sole: 0xa59cb4 },
    skirt: { color: COAT, len: 25, pleats: 11, flare: 1.1 },
  });
  // Short cape over the shoulders, gathered at the neck.
  k.clay('cape', { parent: 'm.body', group: 'mason', res: 1.6, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const i = Math.round(u * 20) % 20, a = u * 6.2832, f = 1 + (i & 1 ? 0.07 : -0.05) * v, r = [5.4, 12, 18, 18.6, 13.6][Math.round(v * 4)], z = [5.2, 7.6, 10, 11, 9.8][Math.round(v * 4)]; return [Math.sin(a) * r * f, [36, 34, 29, 17, 3][Math.round(v * 4)] + (i & 1 ? 0.6 : 0) * v, Math.cos(a) * z * f]; }, 20, 4), 1.2, (u, v, side) => (side > 0 ? CAPE_D : v > 0.4 && Math.abs(((u * 10) % 1) - 0.5) < 0.24 * Math.sin((v - 0.4) * 5) ? CAPE_D : CAPE)));
  // His leather apron, yellow, with a brown hem.
  k.clay('apron', { parent: 'm.hips', group: 'apron', res: 1.6, turn: 0.2 }, (c) => c.sheet(facet((u, v) => { const i = Math.round(u * 8), a = -1.75 + 2.5 * u, f = 1 + (i & 1 ? 0.07 : -0.05) * v; return [Math.sin(a) * (12.4 + 7.4 * v) * f, 8 - 45 * v + (i & 1 ? 0.8 : 0) * v, Math.cos(a) * (9.6 + 7.6 * v) * f]; }, 8, 3), 1.2, (_u, v, side) => (side > 0 ? BROWN : v > 0.86 ? BROWN : APRON)));
  k.clay('mallet', { parent: 'm.handR', at: [0, -4.6, 0], group: 'mallet', res: 2.6, soft: 0.5, turn: 0.2 }, (c) => {
    c.limb([0, 0, -5], [0, 0, 8], 1.1, 1, 0xb5703c);
    c.at([0, 0, 4.4], [90, 0, 0], () => { c.plate([[0, 3.6, 3.6], [1.4, 5, 5], [8.6, 6.4, 6.4], [10.4, 5.6, 5.6]], (_x, y) => (y > 9.4 ? 0xffffff : WHITE), { n: 10 }); c.tint(() => c.plate([[5, 9, 9], [6, 9, 9]], 0xb9adb8, { n: 10 })); });
  });
}
function monk(k: Kit): void {
  person(k, 'k', MONK, {
    ...K, skin: 0xe9a26c, face: { mood: 'calm', gaze: true, brow: 0x54332a }, hair: { style: 'none', color: 0x6a3f2c }, top: { color: HABIT, sleeves: 'wide', drop: 0.5, lining: HABIT_D },
    hands: { L: 'flat', R: 'flat' }, legs: { shoe: 'shoe', shoeColor: 0x3a2830 }, skirt: { color: HABIT, len: 60, pleats: 11, lining: HABIT_D },
  });
  // The tonsure: a ring of hair round a shaven crown, cut so low that it shows from the front as well.
  k.clay('tonsure', { parent: 'k.skull', group: 'k', res: 3, soft: 0.5, turn: 0 }, (c) => c.ball(0, 13, -1.3, [5.2, 6.4, 6.2], 0xe9a26c));
  k.clay('k.hair', { parent: 'k.skull', group: 'k.hair', res: 2.7, turn: 0.2 }, (c) => {
    carve(c, [[4.9, 15], [6.2, 11.8], [5.5, 9.7], [0, 1], [-7, 7], [-7.7, 12], [-5, 16.6], [0, 18.2], [3.2, 17.2]], [[0, 18.2], [3.2, 17.6], [5.2, 15], [5.7, 11], [5.4, 7.4], [4.8, 3.6]], [[0, 7.4], [1.9, 6.9], [3.7, 5], [5.2, 2.2], [5.7, -1], [5.2, -5], [2.6, -7.8], [0, -7.9]], 0x6a3f2c, 1);
    const brow = poly([[14, 13.8], [4.6, 13.6], [3, 11.6], [2, 9.2], [0.4, 7.4], [-2.4, 6.4], [-5, 5], [-5, -4], [14, -4]]), crown = poly([[14, 17.1], [-14, 12.6], [-14, 30], [14, 30]]);
    c.cut(() => { c.shape([-12, -4, -5, 12, 15, 14], (x, y, z) => brow(z, y + 1.3 * Math.abs((((x + 20) / 2.8) % 1) - 0.5)), 0x6a3f2c); c.shape([-12, 13, -14, 12, 30, 14], (_x, y, z) => crown(z, y), 0x6a3f2c); });
  });
  // The cowl lies round his neck in rolls.
  k.clay('cowl', { parent: 'k.body', group: 'cowl', res: 1.6, turn: 0.16 }, (c) => c.sheet(facet((u, v) => {
    const a = u * 6.2832, j = Math.round(v * 8), y = [36.4, 34.4, 33.6, 31, 30, 27, 25.8, 22.4, 19][j], r = [6, 8.4, 8, 11.4, 11, 14.4, 14.2, 15.6, 15.6][j], i = Math.round(u * 18) % 18; return [Math.sin(a) * r * (1 + 0.02 * (i & 1)), y - 3.4 * Math.max(0, Math.cos(a)) * v + 0.7 * Math.sin(i * 2.4), Math.cos(a) * (r * 0.72 + 1.4) + 0.4];
  }, 18, 8), 1.2, (u, v, side) => (side > 0 ? HABIT_D : ((v * 4) % 1 > 0.62 && v < 0.95) || (v > 0.7 && (u * 27) % 1 < 0.34) ? HABIT_D : 0x7d5850)));
}
function patron(k: Kit): void {
  person(k, 'd', PATRON, { ...D, skin: 0xe9a26c, hair: { style: 'none', color: 0x7a4630 }, beard: { style: 'short', color: 0x7a4630 }, top: { color: 0x8a4a62, sleeves: 'tight' }, hands: { L: 'palm', R: 'flat' }, legs: { color: 0xdb8f90, shoe: 'shoe', shoeColor: 0xb0606a } });
  k.pivot('robe', { at: [D.at![0], FLOOR, D.at![2]] });
  const local = (p: V3): V3 => { const q = at(...p); return [q[0] - D.at![0], q[1] - FLOOR, q[2] - D.at![2]]; };
  k.clay('cloak', { parent: 'robe', group: 'cloak', res: 1, turn: 0.18 }, (c) => c.sheet(facet((u, v) => { const p = cloak(u, v), i = Math.round(u * 20), out = u > 0.62 ? (i & 1 ? 1.4 : -1) * v : 0; return local([p[0], p[1], p[2] + out]); }, 20, 12), 1.6, (u, v, side) => {
    const [x, y] = cloak(u, v), back = u > 0.62;
    if (side > 0) return back ? MAUVE_D : FOLD;
    if (back) return spotted(x + 4, y, 2.6) ? SPOT : u < 0.68 || Math.abs(u - 0.86) < 0.02 * Math.sin(v * 3.1) ? MAUVE_D : MAUVE;
    return LOOPS.some((p, i) => near(x, y, p, i > 2 ? 1.5 : 2.1)) ? FOLD : spotted(x, y) ? SPOT : v > 0.965 ? FOLD : ORANGE;
  }));
  // The far side, closing it round him.
  k.clay('cloakBack', { parent: 'robe', group: 'cloak', res: 0.7, turn: 0.18 }, (c) => c.sheet(facet((u, v) => { const a = cloak(0, v), b = cloak(1, v), q = Math.sin(u * Math.PI); return local([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u - 16 * q * (1 - 0.5 * v)]); }, 8, 8), 1.4, (_u, _v, side) => (side > 0 ? ORANGE : FOLD)));
  k.clay('hood', { parent: 'd.skull', group: 'hood', res: 1.6, soft: 0.5, turn: 0.2 }, (c) => {
    const skin = (x: number, y: number, z: number): number => (spotted(z * 1.6 + 60, y * 1.6 + (x > 0 ? 0 : 5), 2.5) ? SPOT : z < -3.4 ? MAUVE : ORANGE);
    c.plate([[-12, 11, 10.4, 0, -4.4], [-5, 13.4, 13, 0, -3.8], [3, 12, 12.6, 0, -2.8], [11, 10.6, 12, 0, -2], [17, 8.8, 10, 0, -2.4], [21, 5, 6.4, 0, -3.4], [22.4, 1.4, 2, 0, -4.2]], skin, { n: 14 });
    c.cut(() => c.shape([-12, -16, -2, 12, 19, 18], (x, y, z) => Math.max(Math.hypot(x / 8.4, (y - 6) / 11.6) * 8 - 8, 1.4 - z), FOLD));
  });
}
/** The plan: a sheet laid over the patron's hand, its free end curling down. Back edge, front edge. */
const PLAN: readonly (readonly V3[])[] = [[[32, 149, 24], [17, 146, 22], [3, 140, 22], [-7, 124, 24], [-6, 106, 26], [1, 89, 28]], [[32, 135, 46], [18, 126, 50], [7, 119, 50], [2, 110, 48], [1, 98, 44], [3, 86, 40]]];

/** The three rings of the tracery, in its own units. */
const RINGS: readonly P2[] = [[-14.6, 145.2], [0, 163.4], [14.6, 145.2]];
export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS); k.tilt(TILT);
    k.sky({ stops: [[-0.3, DARK], [0.3, DARK], [1, 0x2a2340]] });
    k.light({ dir: [-0.5, 0.66, 0.72], tones: [[0.36, 0.29, 0.46], [0.64, 0.56, 0.68], [1, 0.98, 0.93]], ink: 0.8, area: { r: 230, at: [0, 140, 0] }, fog: { color: DARK, near: 790, far: 1230, max: 0.94 } });
    k.world({ eye: [0, 186, 600], at: [0, 172, 0], fit: [250, 420], yaw: 36, pitch: [-12, 34] });

    // The wall with the great arch, the tracery in it, and what is behind.
    const base = { at: [0, SILL, 0] as V3, scale: SCALE };
// Only the part with the opening is carved; the rest of the wall is flat squares in the same plane with joints drawn on.
    wall(k, 'wall', { ...base, at: [0, SILL, -4], w: 214, h: 226, d: 9, hole: poly(opening(160, 199)), joints: 0.6, course: [15.5, 7.4], seed: 5, res: 0.8 });
    k.clay('walls', { group: 'wall.wall', res: 0.5 }, (c) => {
      const X = 107 * SCALE, Y = SILL + 226 * SCALE, Z = -4 + 4.5 * SCALE, stone = STONE.grey, face = () => stone.base;
      for (const [x0, y0, x1, y1] of [[-560, SILL, 4 - X, 640], [X - 4, SILL, 560, 640], [4 - X, Y - 4, X - 4, 640]]) c.slab([x0, y0, Z - 15], [x1, y1, Z + 0.15], [1, 1, 1], face);
      for (let i = 0; i < 170; i++) {
        const row = Math.floor(hash(i, 21) * 46), y = SILL + (row + 1) * 12.7, x = (Math.floor(hash(i, 22) * 42) - 21 + (row & 1) * 0.5) * 26.6; if (Math.abs(x + 13) < X + 14 && y < Y + 14) continue;
        kite(c, [x + 2, y, Z + 0.3], [x + 25, y, Z + 0.3], [x + 2, y + 2, Z + 0.3], [x + 25, y + 2, Z + 0.3], stone.line); if (hash(i, 23) < 0.4) kite(c, [x, y - 11, Z + 0.3], [x + 2, y - 11, Z + 0.3], [x, y - 1, Z + 0.3], [x + 2, y - 1, Z + 0.3], stone.line);
      }
    });
    tracery(k, 'tracery', { ...base, foot: (SILL - FLOOR) / SCALE });
    k.clay('socle', { group: 'socle', res: 0.6 }, (c) => { for (const s of [-1, 1]) { const a = s * 126, b = s * 482; c.slab([Math.min(a, b), FLOOR - 1, -20], [Math.max(a, b), SILL, 14], [1, 1, 1], (_x, y, z) => (y > SILL - 0.1 || z > 14 - 0.1 ? 0xcfc2c1 : STONE.grey.base)); } });
    nave(k, 'nave', { at: [0, FLOOR, -70], scale: SCALE, w: 132, h: 196, bays: 3, dark: DARK, light: 0x5a6296 });
    k.land({ rect: [-900, -700, 900, 420], cell: 60, texel: 2, height: () => FLOOR, color: checkers(0xb7a6aa, 0xa8969d, 46, 45) });

    workbench(k, 'bench', { at: [-56, FLOOR, -24], rot: [0, 56, 0], scale: 1.3, h: 27.2, w: 92, d: 25, block: false });
    mason(k); monk(k); patron(k);
    k.clay('plan', { group: 'plan', res: 2, turn: 0.14 }, (c) => c.sheet(facet((u, v) => at(...mix3(spline(PLAN[0], v * 5), spline(PLAN[1], v * 5), u)), 2, 14), 0.5, (u, v, side) => {
      if (side > 0) return 0xcfc4bc;
      // An arch with a rose in it, and lines of writing.
      const X = (u - 0.5) * 22, Y = (v - 0.36) * 62, r = Math.hypot(X, Y); if (Math.min(u, 1 - u) < 0.03) return 0xcfc4bc;
      return (r < 7 && r > 5.6) || (r < 3 && r > 1.6) || (Math.abs(X) < 0.6 && r < 6) || (Math.abs(Y) < 0.6 && r < 6) || (Y > 11 && Math.abs(X) < 6.4 && ((Y - 11) / 4.4) % 1 < 0.26) ? PEN : PAPER;
    }));
    for (const [i, [x, y]] of RINGS.entries()) {
      const p: V3 = [x * SCALE, y * SCALE + SILL, 0]; k.lamp({ at: [p[0], p[1] + 8, 60], color: 0xffc85a, radius: 104, power: 0.26 });
      k.clay(`gold${i}`, { at: p, scale: SCALE, ink: false, shadow: false, res: 1.1 }, (c) => c.glow(6, () => { ribbon(c, Array.from({ length: 21 }, (_, q): P2 => [Math.sin(q * 0.31416) * 9.9, Math.cos(q * 0.31416) * 9.9]), 2.3, 3, 0xffd766); ribbon(c, [0, 2, 4, 1, 3, 0].map((q): P2 => [Math.sin(q * 1.25664) * 9.4, Math.cos(q * 1.25664) * 9.4]), 2.3, 1, 0xffe79a); }));
      k.clay(`glint${i}`, { at: [p[0], p[1] + 10 * SCALE, 12], ink: false, shadow: false, res: 1 }, (c) => c.glow(7, () => { for (const [a, b] of [[15, 1.5], [1.5, 15]]) kite(c, [0, -b, 0], [a, 0, 0], [-a, 0, 0], [0, b, 0], 0xfffbe4); }));
    }
    for (let i = 0; i < BLOWS.length * CHIPS; i++) k.clay(`chip${i}`, { group: 'chips', ink: false, shadow: false, res: 2 }, (c) => c.glow(2, () => { const w = 1 + 1.3 * hash(i, 8); kite(c, [-w, 0, 0], [0, -w * 0.8, 0], [w * 0.2, w, 0], [w, 0.2, 0], i % 3 ? 0xe9ddd8 : 0xffffff); }));
    k.particles({ count: 46, colors: [0xffe9c0, 0xd9c8c8], center: [0, 190, 40], box: [420, 380, 160], velocity: [4, -5, 0], sway: 6, size: 1, twinkle: true, glow: 0.5 });

    // The building site round it: poles and planks with a ladder on one side, a stone on the hoist and cut blocks on the other.
    k.clay('scaffold', { group: 'scaffold', res: 0.6, soft: 0.5 }, (c) => {
      const W1 = 0xb5764a, W2 = 0xd79a62, W3 = 0x7c4634, pole = (x: number, z: number) => c.slab([x - 3, FLOOR, z - 3], [x + 3, 470, z + 3], [1, 1, 1], () => W1);
      for (const x of [-420, -300, -180]) for (const z of [24, 78]) pole(x, z);
      for (const y of [150, 292, 434]) { c.slab([-436, y, 18], [-164, y + 5, 86], [1, 1, 6], (_x, h) => (h > y + 4.9 ? W2 : W1)); c.slab([-430, y - 9, 80], [-170, y - 4, 84], [1, 1, 1], () => W3); }
      for (const s of [-1, 1]) kite(c, [-236 + s * 11 - 2.4, FLOOR, 128], [-236 + s * 11 + 2.4, FLOOR, 128], [-236 + s * 11 - 2.4, 318, 86], [-236 + s * 11 + 2.4, 318, 86], W2);
      for (let i = 1; i < 15; i++) { const y = FLOOR + i * 20, z = 128 - 42 * ((i * 20) / 307); kite(c, [-246, y, z], [-226, y, z], [-246, y + 4, z], [-226, y + 4, z], W2); }
    });
    // Sun through windows we do not see.
    k.clay('sun', { ink: false, shadow: false, res: 0.25, back: false }, (c) => c.glow(2, () => { for (const x of [176, 262, 348]) { const P = (u: number, y: number): V3 => [x + u + (y - 250) * 0.42, y, 5.4]; kite(c, P(-26, 170), P(26, 146), P(-26, 330), P(26, 306), 0xe6d5c4); kite(c, P(-26, 330), P(26, 306), P(-14, 372), P(4, 376), 0xe6d5c4); } }));
    k.pivot('hoist', { at: [262, 640, 66] });
    k.clay('hoist.rope', { parent: 'hoist', res: 0.4, soft: 0.5 }, (c) => { for (const z of [0, 0.1]) kite(c, [-1.4, -452, z], [1.4, -452, z], [-1.4, 0, z], [1.4, 0, z], 0xc9a06a); });
    k.pivot('hoist.block', { parent: 'hoist', at: [0, -452, 0] });
    k.clay('hoist.stone', { parent: 'hoist.block', res: 0.6, soft: 0.5 }, (c) => { c.slab([-26, -62, -18], [26, -30, 18], [1, 1, 1], (_x, y) => (y > -30.1 ? STONE.grey.top : STONE.grey.base)); for (const s of [-1, 1]) for (const z of [19, -19]) kite(c, [s * 20 - 1.4, -30, z], [s * 20 + 1.4, -30, z], [-1.4, 0, 0], [1.4, 0, 0], 0xc9a06a); for (const s of [-1, 1]) kite(c, [s * 20 - 1.4, -63, 18.4], [s * 20 + 1.4, -63, 18.4], [s * 20 - 1.4, -30, 18.4], [s * 20 + 1.4, -30, 18.4], 0xc9a06a); });
    k.clay('blocks', { group: 'blocks', res: 0.5 }, (c) => { for (const [x, y, z, w, h, d] of [[206, 0, 50, 58, 30, 40], [272, 0, 42, 62, 30, 44], [338, 0, 54, 54, 26, 40], [228, 30, 46, 60, 28, 36]]) c.slab([x - w / 2, FLOOR + y, z - d / 2], [x + w / 2, FLOOR + y + h, z + d / 2], [1, 1, 1], (_x, q) => (q > FLOOR + y + h - 0.1 ? STONE.grey.top : 0xb09fa6)); });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), W = 0.032;
    // The mallet: 0 at rest, 1 drawn back, 2 on the stone.
    const [m] = keys(t, [[0, 0], [0.12, 0], [BLOWS[0] - W, 1], [BLOWS[0], 2], [BLOWS[1] - W, 1], [BLOWS[1], 2], [BLOWS[2] - W, 1], [BLOWS[2], 2], [0.355, 1.9], [0.42, 0], [1, 0]]);
    strike(r, 'm', REST, m <= 0 ? REST : m < 1 ? blend(REST, UP, m) : blend(UP, HIT, m - 1));
    // All three look up when the light comes, and down again one after another.
    const up = (from: number, to: number) => ease(Math.max(0, Math.min(1, (t - from) / 0.05))) - ease(Math.max(0, Math.min(1, (t - to) / 0.06))), breath = wave(t, 3);
    const a = up(0.44, 0.72), b = up(0.47, 0.76), c = up(0.5, 0.79), nod = 7 * bump(t, 0.86, 0.9) + 5 * bump(t, 0.9, 0.94), down = up(0.8, 0.95);
    r.turn('m.body', -3 * a, -4 * Math.min(1, m), 0.5 * breath); r.turn('m.head', -20 * a + 5 * Math.min(1, m), 3 * a, 0);
    r.turn('k.head', -12 * b + 24 * down + nod, 10 * b, 0); r.turn('k.body', 0.5 * breath, 0, 0);
    r.turn('d.head', -14 * c + 6 * down, 0, 0); r.turn('robe', 0, 0, 0.35 * wave(t, 2, 0.3));
    for (const [n, q] of [['m', 0.09], ['m', 0.68], ['k', 0.06], ['k', 0.39], ['k', 0.78]] as const) { const shut = Math.abs(t - q) < 0.013; if (shut || q === (n === 'm' ? 0.09 : 0.06)) { r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); } }
    for (let i = 0; i < BLOWS.length * CHIPS; i++) {
      const s = (time - BLOWS[Math.floor(i / CHIPS)]) / (0.05 + 0.03 * hash(i, 1)), n = `chip${i}`; r.show(n, s > 0 && s < 1); if (s <= 0 || s >= 1) continue;
      r.move(n, -13 - (10 + 26 * hash(i, 2)) * s, 172 + (30 * hash(i, 3) + 6) * s - 90 * s * s, 12 + 26 * hash(i, 4) * s); r.turn(n, 0, 0, 400 * s * (hash(i, 5) - 0.5)); r.scale(n, 1.2 - 0.6 * s);
    }
    for (const [i, q] of LIT.entries()) {
      const p = ease(Math.max(0, Math.min(1, (t - q) / 0.03))) - ease(Math.max(0, Math.min(1, (t - 0.78 - i * 0.035) / 0.07)));
      r.lamp(i, p); r.show(`gold${i}`, p > 0.45); const g = (time - q) / 0.055; r.show(`glint${i}`, g > 0 && g < 1); r.scale(`glint${i}`, Math.max(0.05, bump(g, 0, 1))); r.turn(`glint${i}`, 0, 0, 20 * g);
    }
    r.turn('hoist', 0, 0, 1.6 * wave(t, 2)); r.turn('hoist.block', 0, 24 * wave(t, 1), 0);
    r.camera(3 * wave(time, 1), 2 * wave(time, 1, 0.25), 0);
  },
  audio: { root: 'D2', scale: 'dorian', space: 0.8, layers: [{ type: 'choir', gain: 0.2 }, { type: 'pad', gain: 0.25, tone: 0.4 }], events: [{ type: 'hammer', gain: 0.45, at: BLOWS }, { type: 'bell', gain: 0.2, at: LIT.map((q) => q + 0.012) }] },
});
