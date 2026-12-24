/**
 * Queen of Wands. She sits for her portrait; the black cat runs the picture. A bee comes down from the sunflower, the cat lets it come,
 * strikes, misses, and looks at us as if nothing had happened, while the Queen's eyes go down to it and back, and the flower turns to the light.
 * Kept from Smith's card: the tall orange panel with its two red lions, sunflowers and black dots, lions' heads under the arms of
 * the throne, the yellow gown drawn in stitches, the white cape with its red clasp, leaves and yellow flowers on the crown, the
 * red staff in her right hand and the sunflower in her left, the grey step, yellow hills to the left and pale land to the right.
 */
import { curve, poly, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { cloth, pen } from '../../models/cloth';
import { cat, moveCat } from '../../models/creatures';
import { crown } from '../../models/crowns';
import { cloud, tuft } from '../../models/nature';
import { blend, idle, level, person, POSES, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { bloom as rays } from '../../models/places';
import { flower, leaf, SHAPE, spot as grow, tri } from '../../models/plants';
import { wand } from '../../models/regalia';
import { lionThrone } from '../../models/thrones';

const LOOP = 12, DRAWINGS = 96, H = 341, TILT = 5, S = 2.75;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const GOWN = 0xf3e062, INK = 0x3f3020, WHITE = 0xf6f1ec, GREY = 0xcbbfb8, RED = 0xdb3b26, CLAY = 0xeba878;
/** Top of the step she sits on, and the ground below it. */
const STEP = at(0, 19, 66)[1], GROUND = at(0, -6, 80)[1];

// ---- the Queen
const PLACE: Place = { at: [-5, at(0, 250, -45)[1] - 36 * S, -52], rot: [0, 0, 0], scale: S, seated: true, sex: 'woman' };
const FOOT = at(-39, 21, 58), TOP = at(-62, 304, -20), LONG = Math.hypot(TOP[0] - FOOT[0], TOP[1] - STEP, TOP[2] - FOOT[2]), UP: V3 = [(TOP[0] - FOOT[0]) / LONG, (TOP[1] - STEP) / LONG, (TOP[2] - FOOT[2]) / LONG];
const onStaff = (y: number): V3 => { let a = 0, b = LONG; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (STEP + UP[1] * m < at(0, y, FOOT[2] + UP[2] * m)[1]) a = m; else b = m; } return [FOOT[0] + UP[0] * a, STEP + UP[1] * a, FOOT[2] + UP[2] * a]; };
const sit = (nod: number, turn: number): Pose => {
  let p: Pose = { ...POSES.sit, body: [-3, 0, 0], head: [2 + nod, 20 + turn, -2] };
  p = reach(p, PLACE, 'footR', [at(-46, 34, 0)[0], STEP + 13, -4], { bend: [-0.12, 1, 0.9] }); p = reach(p, PLACE, 'footL', [at(34, 38, 0)[0], STEP + 13, 0], { bend: [0.08, 1, 0.9] });
  // The staff is crooked just there: her hand goes where the wood is, not where the straight line would be.
  const G = onStaff(177); p = reach(p, PLACE, 'handR', [G[0] - 3.8, G[1] - 0.4, G[2] + 0.4], { grip: UP, bend: [-0.2, -1, -0.7] }); return reach(p, PLACE, 'handL', at(56, 164, 6), { grip: [0.05, 1, 0], bend: [0.2, -1, -0.8] });
};
const POSE = sit(0, 0), DOWN = sit(11, -13);

// ---- Smith's pen, in the coordinates of the card
const LAP = pen([
  { p: [[-46, 138], [-37.5, 139], [-30.6, 136.5], [-22, 132], [-15, 127], [-6.7, 123.6], [5.3, 125.3], [15.6, 131], [26, 138], [38, 140], [45, 131]], t: [0, -3.4] }, { p: [[-33, 108], [-27, 100.5], [-18.7, 96], [-8.4, 96], [1.9, 99.7], [9.6, 105]], t: [0, -4.4] },
  { p: [[-23, 123.6], [-13.5, 116], [-3.3, 111.6], [3.6, 110]], t: [-0.5, -3.4] }, { p: [[-39, 107], [-34, 95], [-24, 82]], t: [-3, -1] }, { p: [[-42.6, 88.5], [-32, 75], [-17, 64.5]], t: [-2.4, -2.4] }, { p: [[-10, 71.4], [1.9, 78], [8.7, 85]], t: [1.4, -3.4] },
  { p: [[25, 123], [15.6, 102], [5.3, 75], [-1.5, 54], [-8.4, 40]], t: [-3.6, 0.6] }, { p: [[39.5, 121], [31, 112.5], [22.4, 95.4], [13.9, 71.4], [5.3, 51], [1.9, 37]], t: [3.6, 0] }, { p: [[47, 118], [48, 92], [49, 66], [47, 42]] },
  { p: [[-58, 124], [-56, 98.8], [-53, 74.8], [-51, 46]] }, { p: [[-62, 92], [-65, 66], [-72, 42]] },
]);
const BODICE = pen([
  { p: [[-22, 217], [-23.8, 200], [-23, 179], [-27, 152]], t: [-3.4, 0] }, { p: [[-11.8, 212], [-11.8, 188], [-15, 171], [-18.7, 143], [-20, 128]] },
  { p: [[3.6, 212], [2.7, 188], [5.3, 171], [1, 160], [5.3, 130]], t: [3.4, 0] }, { p: [[24, 214], [25, 188], [24, 164], [19, 140]] },
]);
const FUR = pen([
  { p: [[-37, 224], [-27, 226], [-14, 228]], w: 0, t: [0, -5] }, { p: [[-47, 207], [-38, 214], [-26, 221]], w: 0, t: [2, -4] }, { p: [[31, 226], [20, 228], [8, 228]], w: 0, t: [0, -5] }, { p: [[43, 209], [33, 215], [20, 222]], w: 0, t: [-1.5, -4.4] }, { p: [[-31, 240], [-24, 233], [-16, 230]], w: 0.5 }, { p: [[26, 241], [18, 234], [9, 231]], w: 0.5 },
  { p: [[-24, 246], [-17, 238], [-9, 232]], w: 0.45, t: [-3, 1] }, { p: [[20, 247], [13, 238], [3, 232]], w: 0.45, t: [3, 1] }, { p: [[-40, 226], [-24, 226.5], [-6, 228]], w: 0.5 }, { p: [[36, 226], [18, 227], [-1, 228]], w: 0.5 },
], 2.7);
const TRAIN = pen([{ p: [[48, 150], [50, 112], [54, 84], [64, 58], [76, 43]], t: [3.2, 0.4] }, { p: [[46, 98], [50, 72], [57, 47]], t: [3, 0] }, { p: [[54, 122], [57, 92], [64, 68], [80, 45]], w: 0.5, t: [2.4, 1.6] }, { p: [[56, 45], [66, 44], [80, 42]], w: 0, t: [0, 5] }]);

const between = (a: number, b: number, t: number) => a + (b - a) * t;

// ---- the panel behind her, traced
const LION = poly([[4.6, 326.4], [5, 329.6], [9, 330.4], [12, 332.4], [16.4, 332.4], [18.2, 335], [20.2, 332], [24.6, 332.2], [23.6, 329.4], [26.8, 327.4], [24.6, 325.4], [27, 322.4], [24.4, 321], [25.4, 317.4], [21.5, 317], [21.5, 311], [24, 304], [25.5, 299], [26, 294], [25.3, 291], [27, 287], [31, 281], [32, 278.5], [29, 276], [24, 272.3], [22, 273.5], [25, 276], [28, 278.3], [25, 283], [21.5, 286.5], [21.5, 282], [21.5, 278], [20, 276.2], [15, 276], [14, 277.5], [17, 279.3], [18, 280.5], [16, 286], [14.5, 291], [14, 295], [17, 298], [20, 299], [14, 304], [11.5, 309], [11, 312], [9, 312.5], [4, 309], [2.5, 309], [2.2, 315], [6, 315], [12, 313.7], [14.5, 314], [13, 316.4], [11.2, 318.6], [9.6, 318.4], [8, 320.6], [7.4, 322.6], [11, 322.6], [12.6, 324.4], [9.6, 325.6]]);
const TAIL = poly([[38, 323], [40, 318], [40, 308], [38.5, 301], [36, 306], [34, 313], [35.5, 318], [34.5, 320]]);
const VINES = pen([
  { p: [[25, 291], [28, 289], [32, 289], [34.6, 292], [34, 300], [32, 310], [31, 321], [32.6, 327], [35, 328], [37, 325]], w: 1.25 }, { p: [[-25, 280], [-32, 279], [-37, 282], [-39, 289], [-36, 299], [-32, 310], [-31, 320], [-33, 328], [-37, 329], [-40, 326]], w: 1.1 },
  { p: [[0.3, 329], [0.6, 296]], w: 1.2 }, { p: [[-6, 324.6], [-2, 323.4]], w: 1.2 }, { p: [[3, 324], [0, 321]], w: 1.1 }, { p: [[-7, 319.7], [-1, 319]], w: 1.3 }, { p: [[1.5, 318.4], [7, 318.4]], w: 1.3 }, { p: [[-37, 238], [-41, 236], [-45, 239], [-44, 244], [-39, 246], [-34, 242]], w: 0.9 }, { p: [[35, 268], [36, 275], [40, 279], [43, 277], [42, 274.6]], w: 0.8 },
  { p: [[-15, 341], [-12, 336], [-8, 333], [-4, 330]], w: 0.9 }, { p: [[14, 341], [10, 335], [6, 332], [2, 329]], w: 0.9 }, { p: [[-40, 341], [-34, 336], [-28, 338], [-24, 335]], w: 1.4 }, { p: [[36, 342], [30, 337], [24, 339], [20, 336]], w: 1.4 }, { p: [[31, 337], [28, 333]], w: 0.8 }, { p: [[-32, 337], [-29, 333]], w: 0.8 },
]);
const SUN = rays(13, 11, 0.4), SUNS = [[-33.5, 257, 6], [31.5, 260, 5.4], [-2.5, 336, 4.4]] as const;
const carpet = (x: number, y: number): number => {
  const low = y < 270 || y > 337, lion = low || Math.abs(x - 0.5) > 33 ? 9 : Math.min(LION(x, y), LION(1 - x, y));
  if (lion < 0) return Math.hypot((x - 14.4) / 1.6, y - 328.6) < 0.8 || Math.hypot((1 - x - 14.4) / 1.6, y - 328.6) < 0.8 ? INK : RED;
  if (!low && (TAIL(x, y) < 0 || TAIL(-x + 1, y + 3) < 0)) return RED;
  for (const [X, Y, r] of SUNS) { const d = Math.hypot(x - X, y - Y); if (d < r) { const j = Math.floor((y - Y) / 2.5 + 40), a = ((x - X) / 2.8 + (j & 1 ? 40.5 : 40)) % 1, e = ((y - Y) / 2.5 + 40) % 1; return Math.hypot((a - 0.5) * 2.8, (e - 0.5) * 2.5) < 0.8 ? INK : 0xc8432f; } if (d < r + 1.1) return INK; const s = SUN((x - X) * (r < 5 ? 1.4 : 1), (y - Y) * (r < 5 ? 1.4 : 1)); if (s < 0) return 0xf5c98a; if (s < 1) return INK; }
  if (VINES(x, y) || lion < 0.95) return INK;
  const i = Math.floor(x / 4.4), j = Math.floor(y / 4.8); return hash(i, j, 1) > 0.18 && Math.hypot(x - (i + 0.25 + 0.5 * hash(i, j, 5)) * 4.4, y - (j + 0.25 + 0.5 * hash(i, j, 7)) * 4.8) < 0.95 ? 0x6a3226 : CLAY;
};

// ---- the country
const lie = (z: number): number => { const y = -6 + 0.283 * (80 - z); return z > -46 ? y  : -6 + 0.283 * 126 + 40 * (1 - Math.exp((z + 46) / 230)); };
const land = (x: number, z: number): number => (z > -46 ? GROUND : at(0, lie(z), z)[1]) + ease((-z - 80) / 200) * 7 * (noise(x / 130 + 2, z / 90) - 0.5) + ease((Math.abs(x) - 170) / 320) * 30 * noise(x / 190 + 5, z / 150) * ease((440 - z) / 500);
const earth = (x: number, z: number): number => {
  const s = (z > -46 ? (60 - z) / 26 : 4 + (lie(z) - 34) / 5) + 1.4 * noise(x / 90 + 7, z / 60), i = Math.floor(s), left = x + 26 * noise(x / 40, z / 50) + 190 * (noise(x / 150 + 3, z / 11) - 0.5) * ease((z - 50) / 50) < 10; if (s - i < 0.1 && noise(x / 55 + i * 5, i * 2.3) > 0.5) return left ? 0xb98a34 : 0xa08f90;
  return left ? (hash(i, 4) > 0.5 ? 0xf0d552 : 0xf6e06c) : hash(i, 6) > 0.5 ? 0xd9ccc4 : 0xe4d8d0;
};
/** Where the bee is: moment, then its place on the card and its depth. */
const FLIGHT: readonly (readonly [number, number, number, number])[] = [[0, 63, 239, 26], [0.07, 63, 239, 26], [0.12, 78, 232, 40], [0.18, 46, 204, 60], [0.24, 10, 158, 76], [0.29, 14, 104, 92], [0.33, -2, 82, 100], [0.37, -12, 72, 104], [0.41, -4, 66, 106], [0.445, 5, 82, 106], [0.49, 34, 66, 100], [0.55, 70, 88, 88], [0.62, 88, 140, 66], [0.7, 74, 206, 48], [0.78, 52, 250, 40], [0.85, 63, 239, 26], [1, 63, 239, 26]];
const PATH = FLIGHT.map(([, x, y, z]) => at(x, y, z));
const bee = (t: number): V3 => { let i = 0; while (i < FLIGHT.length - 2 && t > FLIGHT[i + 1][0]) i++; return curve(PATH, i + (t - FLIGHT[i][0]) / (FLIGHT[i + 1][0] - FLIGHT[i][0])); };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xeee4c8], [-0.14, 0xd8e6e2], [0, 0xc6e4ec], [0.3, 0xb3dde9], [1, 0x8cc8dc]], disc: { dir: [-0.5, 0.62, -0.62], size: 0.07, color: 0xfff6cc, halo: 0.5 } });
    k.light({ dir: [-0.44, 0.64, 0.63], tones: 'day', ink: 0.62, area: { r: 220, at: [0, 150, 0] }, fog: { color: 0xeee4cc, near: 900, far: 3000, max: 0.4 } });
    k.world({ eye: [6, 160, 560], at: [0, 164, 0], fit: [226, 372], yaw: 40, pitch: [-8, 34] });
    k.land({ rect: [-950, -900, 950, 440], cell: 16, texel: 1.8, height: land, color: earth });
    const hill = (n: string, x: number, y: number, z: number, w: number, foot = 50) => { const b = at(x, foot, z), h = at(x, y, z)[1] - b[1], W = (w * (760 - z)) / 760; k.clay(n, { at: b, res: 0.5, ink: 'soft', turn: 0.2, shade: 0.7 }, (c) => { tri(c, [-W, 0, 0], [W * 0.2, 0, W * 0.6], [0, h, 0], 0xf8e676); tri(c, [W * 0.2, 0, W * 0.6], [W, 0, 0], [0, h, 0], 0xe6c23e); }); };
    hill('h0', -103, 86, -700, 34); hill('h1', -84, 77, -640, 24); hill('h2', -140, 98, -760, 44); hill('h3', -205, 90, -680, 40); hill('h4', -290, 108, -800, 60); hill('h5', 260, 88, -780, 50);
    for (const [i, [x, y, z, w]] of [[-190, 520, -1000, 560], [250, 600, -1100, 640], [-620, 440, -1000, 620], [620, 380, -1000, 600]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.09, res: 0.16, kind: 'wisp', seed: 3 + i, flip: i % 2 > 0, colors: [0xeef4ee, 0xd6e8e8, 0xc4dfe4] });
    for (const [i, [x, z]] of [[-190, 60], [196, 30], [-150, -40], [160, 110], [236, -60], [-250, 0]].entries()) tuft(k, `tuft${i}`, { at: [x, land(x, z) - 1, z], h: 20, seed: i, color: i % 2 ? 0x9da456 : 0x7f9a52 });
    // Sunflowers grow wild on both sides of the picture.
    for (const [i, [x, z, h]] of ([[-168, 20, 104], [-206, -16, 122], [182, -10, 116], [222, 30, 98], [-250, 40, 90], [258, -40, 112]] as const).entries()) if (i < 2) flower(k, `wild${i}`, { kind: 'sunflower', at: [x, land(x, z) - 2, z], h, r: 19, seed: i + 2, leaves: 4, lean: i ? 0.05 : -0.05, face: [-0.3, 0.3, 1] }); else k.again(`wild${i}`, `wild${i % 2}`, { at: [x, land(x, z) - 2, z], scale: h / 112 });

    // ---- the step and the throne
    k.clay('step', { at: [0, GROUND - 4, 0], res: 0.55, soft: 0.4, turn: 0.2 }, (c) => c.prism([[-136, 59], [142, 59], [100, -46], [-80, -46]], 'y', 0, STEP - GROUND + 4, (x, _y, z) => (noise(x / 34, z / 9) > 0.7 ? 0xb9aba5 : 0xc9bbb4), 0.4));
    k.clay('riser', { at: [0, GROUND - 4, 60], group: 'step', res: 1.2, ink: false }, (c) => c.sheet((u, v) => [-136 + 278 * u, (STEP - GROUND + 4) * v, 0], 1, (u, v) => { const x = u * 118, y = (STEP - GROUND + 4) * v, i = Math.floor(x); return y > STEP - GROUND + 0.6 ? INK : hash(i, 3) > 0.25 && Math.abs(x - i - 0.5) < 0.17 && y > 4 + 9 * hash(i, 9) ? 0x6b5c60 : 0xbfb0ab; }));
    lionThrone(k, 'throne', { at: [-2, STEP - 20, -38], scale: 2.25, base: undefined, back: 0, seatW: 36, seat: 48 });
    const P0 = at(0, 0, -62)[1], P1 = at(0, 341, -62)[1], Q = at(100, 170, -62)[0] / 100, py = (y: number) => P0 + ((P1 - P0) * y) / 341;
    // The picture, and below it only the two strips that show beside her.
    k.clay('panel', { at: [0, 0, -62], group: 'panel', res: 1.75, turn: 0.2 }, (c) => { for (const [x0, x1, y0, y1] of [[-50, 46, 236, 376], [-50, -34, 196, 236], [31, 46, 196, 236]]) c.sheet((u, v) => [between(x0, x1, u) * Q, py(between(y0, y1, v)), 0], 0.6, (u, v) => { const x = between(x0, x1, u), y = between(y0, y1, v); return x < -48.6 || x > 44.6 ? INK : y > 371 ? 0xf0b486 : carpet(x, y); }); });
    k.clay('board', { at: [0, 0, -62], group: 'panel', res: 0.3, soft: 0.4 }, (c) => { c.box(-2 * Q, (STEP + py(376)) / 2, -16.4, 96 * Q, py(376) - STEP, 32, 0.4, 0xc97e58); c.box(-2 * Q, py(379), -16, 102 * Q, 9, 37, 0.4, 0xe59b6e); });

    // ---- the Queen
    person(k, 'q', POSE, {
      ...PLACE, skin: 0xeda071, face: { mood: 'glad', brow: 0x3a221c, lips: 0xb8483c, gaze: true }, hair: { style: 'bun', color: 0x54301f },
      top: { color: GOWN, sleeves: 'wide', drop: 0.32, neck: 'round', lining: 0xb89a3e, cuff: GOWN, sleevePaint: (u, v) => (v > 0.95 || (Math.abs(((u * 9) % 1) - 0.5) < 0.08 && hash(Math.floor(u * 9), 2) > 0.3) ? INK : GOWN) },
      hands: { L: 'fist', R: 'fist', lines: false }, legs: { color: GOWN, shoe: 'none' },
    });
    crown(k, 'crown', { parent: 'q.skull', kind: 'queenWands', y: 10.8, grow: 0.94, lean: 6 });
    // Parted in the middle, in loose waves to the jaw, and gathered at the nape.
    k.clay('waves', { parent: 'q.skull', group: 'q.hair', res: 2.1, soft: 0.5, turn: 0.15 }, (c) => { for (const s of [1, -1]) for (const [i, p] of ([
      [[1.2, 13.4, 6.6], [4.4, 11.6, 5.6], [6.2, 8.8, 3.6], [6.6, 5.6, 2.2], [7.4, 2.6, 1], [6.4, -0.6, -1]], [[3, 14, 4.4], [6, 12, 2.6], [7.6, 8.6, 0.8], [7.4, 5, -0.6], [8.2, 1.6, -1.6], [6.4, -2, -3.4]], [[4, 14, 0], [6.8, 11, -2.4], [7.6, 7, -3.6], [7.4, 3, -4.6], [6.8, -1, -5.6], [3.6, -3.4, -6.6]], [[2, 6, -8], [3, 2, -8], [2.6, -2, -7.6], [1, -4, -7]],
    ] as V3[][]).entries()) c.tube(p.map(([x, y, z]): V3 => [s * x, y, z]), i === 3 ? [2.4, 3, 2.6, 1] : [0.7, 1.4, 1.8, 1.7, 1.9, 0.6], i === 1 ? 0x7d4a2c : 0x54301f); });

    // Her clothes are cut to the picture: rows of points on the card with a depth, from the top down, drawn on with Smith's own strokes.
    const on = { who: 'q', pose: POSE, place: PLACE, at }, hips = { ...on, joint: 'hips' as const }, body = { ...on, joint: 'body' as const };
    cloth(k, 'lap', hips, [
      [[-54, 146, -40], [-32, 152, -26], [-4, 146, -20], [26, 152, -26], [46, 146, -40]], [[-58, 130, -14], [-43, 139, 14], [-4, 124, 12], [35, 138, 22], [49, 130, 0]],
      [[-61, 100, -10], [-46, 106, 18], [-6, 96, 24], [36, 108, 34], [51, 100, 6]], [[-64, 66, -4], [-49, 66, 24], [-8, 64, 28], [36, 70, 36], [52, 66, 8]], [[-80, 28, 2], [-54, 32, 32], [-10, 38, 32], [32, 39, 34], [56, 37, 10]],
    ], (x, y) => (LAP(x, y) ? INK : GOWN), { nu: 28, nv: 8, fold: 2.2, res: 2, turn: 0.25, amp: [0.3, 0, 0.3] });
    cloth(k, 'bodice', body, [
      [[-29, 232, -52], [-16, 233, -36], [-3, 228, -32], [11, 233, -36], [25, 232, -52]], [[-38, 208, -40], [-21, 206, -12], [-3, 204, -8], [16, 206, -12], [34, 208, -40]], [[-36, 174, -40], [-21, 172, -14], [-3, 170, -4], [16, 172, -14], [32, 174, -40]], [[-45, 141, -12], [-24, 132, 10], [-4, 122, 18], [18, 131, 10], [40, 140, -12]],
    ], (x, y) => {
      // The open neck: a chequered edge down to a point.
      const d = Math.abs(x + 2.6) - (y - 193) * 0.48; if (y > 192 && d < 0.6) return d < -8.4 ? 0xf6e9b4 : d < -7.2 || d > -0.8 || Math.floor((y + d * 0.4) / 3.6) % 2 ? INK : 0xf0d980; return BODICE(x, y) ? INK : GOWN;
    }, { nu: 24, fold: 1.6, res: 2, turn: 0.12 });
    const cape = (x: number, y: number) => (FUR(x, y) ? 0x5a4a50 : WHITE);
    cloth(k, 'capeR', body, [[[-4, 232, -20], [-14, 239, -28], [-20, 247, -44], [-26, 248, -62]], [[-4.5, 230, -14], [-18, 233, -8], [-33, 234, -20], [-39, 231, -52]], [[-6, 226, -13], [-21, 219, -2], [-39, 211, -12], [-51, 195, -40]]], cape, { nu: 10, nv: 4, fold: 1.2, back: GREY, res: 2.2, turn: 0.25, group: 'cape' });
    cloth(k, 'capeL', body, [[[24, 248, -62], [18, 247, -44], [11, 238, -28], [-3, 232, -20]], [[36, 231, -52], [29, 234, -20], [14, 233, -8], [-3, 230, -14]], [[48, 197, -40], [35, 211, -12], [16, 219, -2], [-2, 226, -13]]], cape, { nu: 10, nv: 4, fold: 1.2, back: GREY, res: 2.2, turn: 0.25, group: 'cape' });
    cloth(k, 'train', hips, [[[40, 206, -46], [48, 204, -50]], [[43, 150, -16], [54, 150, -22]], [[45, 104, 26], [57, 104, 25]], [[50, 72, 30], [63, 72, 28]], [[53, 38, 30], [87, 40, 20]]], (x, y) => (TRAIN(x, y) ? 0x4a3c44 : WHITE), { nu: 8, fold: 2, back: GREY, turn: 0.25, res: 1.8, group: 'cape', amp: [0.8, 0, 0.6] });
    k.clay('clasp', { ...level('q', POSE, PLACE, 'body'), at: [0, 0, 0], group: 'clasp', res: 2.6 }, (c) => { const p = at(-3.6, 227, -9), B = spot(POSE, PLACE, 'body'); c.at([(p[0] - B[0]) / S, (p[1] - B[1]) / S, (p[2] - B[2]) / S], 0, () => { c.prism([[-1.6, 1.8], [-1.2, 0.9], [1.2, 0.9], [1.6, 1.8], [1.7, 0], [0.9, -1.4], [0, -1.9], [-0.9, -1.4], [-1.7, 0]], 'z', -0.6, 0.8, 0xc8372c, 0.2); c.tint(() => { for (const s of [1, -1]) c.ball(s * 0.7, 0.1, 0.8, 0.34, INK); }); }, 0.78); });
    for (const s of ['L', 'R'] as const) k.clay(`grip${s}`, { parent: `q.hand${s}`, group: 'q', res: 3 }, (c) => { for (const [z, f] of [[-1.8, 0.74], [-0.1, 0.86], [1.6, 0.78]]) c.tube([[-2.7 * f, -5.2, z], [-2.3 * f, -6.6, z - 0.1], [0, -7.2, z - 0.1], [2.3 * f, -6.6, z - 0.1], [2.7 * f, -5.2, z]], 0.28, 0x8a4430); });

    k.clay('slipper', { at: at(31, 37, 32), rot: [0, 12, 0], group: 'q', res: 1.6, soft: 0.5 }, (c) => c.profile([[-10, -1], [-8, 7], [2, 7], [9, 2], [12, -1]], (x, z) => Math.abs(x + 0.1 * z) - 7.4 + Math.max(0, z) * 0.36, 0xc23a30));

    // ---- the staff and the flower
    k.pivot('staff', { at: [FOOT[0], STEP, FOOT[2]], rot: [Math.atan2(UP[2], UP[1]) * 57.3, 0, -Math.asin(UP[0]) * 57.3], group: 'wand' });
    wand(k, 'wand', { parent: 'staff', group: 'wand', length: LONG, thick: 3.9, grip: 0, leaves: 0, seed: 6, wood: 0xb8492e, bend: -1.6 });
    const sprig = (n: string, y: number, s: number, tip: P2, set: readonly P2[]) => { const l = Math.hypot(...onStaff(y).map((v, i) => v - [FOOT[0], STEP, FOOT[2]][i])); k.pivot(n, { parent: 'staff', at: [s * 3, l, 2], group: 'wand' }); k.clay(`${n}.s`, { parent: n, group: 'wand', res: 2.2, turn: -0.4 }, (c) => { c.tube([[-s * 1.4, -1, -0.4], [tip[0] * 0.6, tip[1] * 0.3, 0.6], [tip[0], tip[1], 1]], [1, 0.8, 0.6], 0x4a3420); for (const [a, l2] of set) leaf(c, grow([tip[0], tip[1], 1.4], [Math.sin(a / 57.3), Math.cos(a / 57.3), 0.1], [0, 0, 1]), SHAPE.leaf, l2, 0xa9bb55, { edge: 0x3c4a24, line: 0.5, wide: 0.86 }); }); };
    sprig('s0', 303, 0, [-1, 7], [[6, 11], [64, 8], [-50, 9.4], [-104, 9]]); sprig('s1', 277, 1, [7, 5], [[14, 10], [-40, 8]]); sprig('s2', 251, -1, [-9, 1], [[-42, 9], [16, 9], [-116, 7]]);
    k.pivot('stalk', { ...level('q', POSE, PLACE, 'handL', [0, -4.6, 0], [0, 0, -3]), scale: 1 / S, group: 'sunflower' });
    flower(k, 'sun', { parent: 'stalk', at: [0, -33, 0], kind: 'sunflower', h: 98, r: 17.5, leaves: 0, lean: 0.02, wind: 0.4, face: [0.04, 0.08, 1], group: 'sunflower', res: 1.6, greens: [0xa3ad4c, 0x8a9640, 0x6f7f38, 0x3c4a24] });
    k.clay('blades', { parent: 'stalk', group: 'sunflower', res: 1.6, turn: -0.1 }, (c) => {
      for (const [o, d, l, col] of [[[-1.5, 25, 1], [-0.2, 1, 0.2], 24, 0x9aa446], [[3, 27, 3], [0.6, 0.9, 0.2], 20, 0x8a9640], [[15.5, 39, 4], [0.1, -1, 0.15], 28, 0xa3ad4c]] as const) leaf(c, grow(o, d, [0, 0.1, 1]), SHAPE.vine, l, col, { edge: 0x3c4a24, line: 0.8, vein: 0x5c6a30, wide: 0.92, droop: 0.12 });
    });
    k.clay('seeds', { parent: 'sun.head', group: 'sunflower', at: [0.3, 0.8, 8], res: 2 }, (c) => c.ball(0, 0, 0, [8.2, 8.2, 2.4], (x, y) => { const j = Math.floor(y / 2.7 + 9.5), a = x / 2.9 + (j & 1 ? 9 : 9.5); return Math.hypot((a - Math.floor(a) - 0.5) * 2.9, (y / 2.7 + 9.5 - j - 0.5) * 2.7) < 0.8 ? INK : 0xc9442c; }));

    // ---- the one who matters
    cat(k, 'cat', { at: [-18.5, GROUND, 80], rot: [0, -92, 0], scale: 1.9, coat: 0x1d1822, eyes: 0xf0e060, pop: true });
    k.pivot('bee', { at: PATH[0], group: 'bee', scale: 1.1 });
    k.clay('bee.b', { parent: 'bee', group: 'bee', res: 2.4, soft: 0.6 }, (c) => { c.ball(-1.4, 0, 0, [2.9, 2, 2], (x) => (Math.floor((x + 9) / 1.1) % 2 ? 0x2b1d27 : 0xf6bd2e)); c.ball(2, 0.3, 0, 1.6, 0x4a3020); c.ball(3.4, 0, 0, 1, 0x2b1d27); });
    for (const s of [1, -1]) k.clay(`bee.w${s}`, { parent: 'bee', group: 'bee', at: [0.6, 1.4, s * 0.8], res: 2.2, ink: 'soft' }, (c) => leaf(c, grow([0, 0, 0], [-0.4, 0.7, s * 0.8], [0.3, 0.6, 0.4]), SHAPE.round, 5.4, 0xeaf6f6, {}));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The cat: lets it come, one ear at a time; two quick blows; then the public, a slow blink, the tip of the tail.
    const [watch, paw, lean, stare, tail, ears] = keys(t, [[0, 0, 0, 0, 0, 0, 0], [0.13, 0, 0, 0, 0, 0, 0], [0.18, 0.7, 0, 0, 0, 0, 1], [0.3, 1, 0, 0.6, 0, 0.3, 1], [0.385, 1, 0.45, 1, 0, -0.4, 1], [0.41, 1, 1, 1, 0, 0.5, 0.4], [0.43, 1, 0.5, 0.6, 0, 0, 0.6], [0.45, 1, 1.12, 0.8, 0, -0.6, 0.4], [0.5, 0.9, 0, 0.2, 0, 0, 0.8], [0.58, 0.3, 0, 0, 0, 0, 0], [0.62, 0, 0, 0, 1, 0, 0], [0.72, 0, 0, 0, 1, 1, 0], [0.76, 0, 0, 0, 1, -0.6, 0], [0.81, 0, 0, 0, 0, 0.8, 0], [0.88, 0, 0, 0, 0, 0, 0]]);
    const b = bee(t), eye = [-18.5, GROUND + 48, 94], yaw = Math.atan2(b[0] - eye[0], Math.max(14, b[2] - eye[2] + 30)) * 57.3, up = Math.atan2(b[1] - eye[1], 46 + Math.abs(b[2] - eye[2])) * 57.3;
    const shut = bump(t, 0.63, 0.7) > 0.3 || Math.abs(t - 0.09) < 0.008 || Math.abs(t - 0.93) < 0.008;
    moveCat(r, 'cat', t, { look: [watch * clamp(yaw, -46, 52), watch * clamp(up, -26, 44) + 3 * stare], paw, ears, flick: -tail, blink: shut });
    r.turn('cat.body', 0, 0, -3 * lean); r.turn('cat.tail', 0, 166 - 4 * tail, 0); r.turn('cat.tip', 0, 0, 18 * Math.abs(tail));
    // The bee, on the flower until something better offers.
    const n = bee((t + 0.006) % 1), fly = t > 0.068 && t < 0.852; r.move('bee', b[0] - PATH[0][0] + (fly ? 2.4 * wave(t, 26) : 0), b[1] - PATH[0][1] + (fly ? 2 * wave(t, 34, 0.3) : 0), b[2] - PATH[0][2]);
    r.turn('bee', 0, n[0] < b[0] - 0.3 ? 180 : 0, fly ? 14 * wave(t, 9) : 0); for (const s of [1, -1]) r.turn(`bee.w${s}`, fly ? s * 34 * wave(t, 40) : -s * 18, 0, 0);
    // The Queen looks down at them, and away again.
    const [down] = keys(t, [[0, 0], [0.26, 0], [0.36, 1], [0.54, 1], [0.64, 0]]);
    idle(r, 'q', t, { calm: 0.6, blinks: [0.1, 0.27, 0.6, 0.86], gaze: down > 0.35 ? -1 : t > 0.12 && t < 0.24 ? 0 : 1 }); strike(r, 'q', POSE, blend(POSE, DOWN, down));
    const [spring, sun] = keys(t, [[0, 0, 0], [0.07, 0, 0], [0.09, -7, 0], [0.12, 4, 0], [0.16, 0, 0], [0.5, 0, 0], [0.62, 0, 1], [0.74, 0, 1], [0.83, 0, 0.05], [0.855, 6, 0], [0.89, -2, 0], [0.93, 0, 0]]);
    r.turn('sun.head', -17 * sun + spring + 1.2 * wave(t, 2), -38 * sun, 9 * sun + 1.5 * wave(t, 2, 0.2)); r.turn('blades', 1.5 * wave(t, 2, 0.1), 2 * wave(t, 1), 0);
    for (let i = 0; i < 6; i++) { r.turn(`wild${i}`, 0, 0, 1.6 * wave(t, 2, i * 0.17)); r.turn(`wild${i}.head`, -8 * sun, -20 * sun, 3 * wave(t, 2, i * 0.17 + 0.1)); }
    for (const [i, s] of ['s0', 's1', 's2'].entries()) r.turn(s, 3 * wave(t, 3, i * 0.3), 0, 4 * wave(t, 2, i * 0.31));
    for (let i = 0; i < 4; i++) r.move(`wisp${i}`, 22 * wave(time, 1, i * 0.23), 0, 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.25) - 10 * bump(t, 0.26, 0.6), -18 * bump(t, 0.24, 0.62));
  },
  audio: { root: 'G3', scale: 'major', space: 0.3, layers: [{ type: 'breeze', gain: 0.4 }, { type: 'crickets', gain: 0.25 }, { type: 'bees', gain: 0.16 }, { type: 'pad', gain: 0.14, tone: 0.6 }], events: [{ type: 'whoosh', gain: 0.34, at: [0.367, 0.408] }, { type: 'footstep', gain: 0.25, at: 0.5 }, { type: 'chime', gain: 0.16, at: 0.62 }] },
});
