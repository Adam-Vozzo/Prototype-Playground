/**
 * Seven of Cups. Seven wishes, and he would have them all. The jewels run over and through his fingers; the snake strikes
 * when he looks up; a head opens its eyes and smiles until he almost touches it; a laurel comes to crown him, and the cup
 * it left has a skull; the dragon spits a spark; lights go on in the castle. While he scratches his head over that one,
 * the veiled figure behind his back opens its arms in a blaze of light, and he does not see it.
 * Kept from Smith's card: the dark man from behind with his hand held out, the seven cups on the grey curled bank with
 * plain blue above and below, and what stands in each: blue head, castle and dragon, white veil in a red glory,
 * yellow snake over the brim, jewels with their chain, the laurel over the skull.
 */
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave, type Rig } from '../../engine/kit';
import { moveSerpent, serpent, type SerpentOpts } from '../../models/creatures';
import { cloud } from '../../models/nature';
import { offer, person, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { leaf, lump, SHAPE, spot as grow } from '../../models/plants';
import { cup } from '../../models/regalia';
import { slot, tower } from '../../models/towns';

const LOOP = 18, DRAWINGS = 144;
const COAT = 0x292140, FOLD = 0x443962, EDGE = 0x8579b8, FRONT = 0x6a5f98, DARK = 0x211a30, SKIN = 0x54405c;
const GREY = [0xd3c7cd, 0xb0a1af, 0x75667f] as const, DREAM = 0xa6d0e2, DEEP = 0x5f9cbe, NIGHT = 0x2f5c7e, WHITE = 0xf8f3f4;
const on = (x: number, y: number, z: number) => onCard(x, y, z), clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const far = (z: number) => (760 - z) / 760;

// ---- the cups: middle, height of the knop and height in the picture, depth
const CUPS = { head: [-63, 277, 77, -120], veil: [6, 254, 76, -112], snake: [69, 315, 78, -120], castle: [-83, 153, 76, -50], jewels: [-21, 153, 76, -46], laurel: [31, 151, 77, -50], dragon: [78, 149, 79, -46] } as const;
type Wish = keyof typeof CUPS;
const WISHES = Object.keys(CUPS) as Wish[], LEAN = 17, RIM = Object.fromEntries(WISHES.map((w) => { const [X, Y, h, z] = CUPS[w], p = on(X, Y, z), q = (h * far(z)) / Math.cos(LEAN / 57.3) * 0.46; return [w, [p[0], p[1] + q * Math.cos(LEAN / 57.3), p[2] + q * Math.sin(LEAN / 57.3)] as V3]; })) as Record<Wish, V3>;

// ---- the man
const MAN: Place = { at: [-51, -72, 70], rot: [0, 170, 0], scale: 1.98 };
interface Now { hand: V3; fingers: V3; palm: V3; bend: V3; head: V3; body: V3 }
const act = ({ hand, fingers, palm, bend, head, body }: Now): Pose => offer({ body, head, armL: [-16, 0, 6], foreL: [-28, -14, 0], legL: [0, 0, 3], legR: [0, 0, -3] }, MAN, 'handR', on(...hand), { fingers, palm, bend });
/** His evening, in seconds: hand (picture x, y, depth), fingers, palm, elbow, head, body. */
const REST = [36, 74, 44, 1, 0.14, -0.1, 0.1, -0.2, -1, 0, -1, 0.3, -8, -4, 0, 2, 0, 0];
const STORY: readonly (readonly number[])[] = [
  [0, ...REST], [1.2, ...REST],
  [2, 12, 92, 26, 0.7, 0.05, -0.7, 0.1, 1, 0.2, 0.6, -1, 0.3, 4, -14, 0, 5, -4, 0], [3.3, 12, 90, 26, 0.7, 0.05, -0.7, 0.1, 1, 0.2, 0.6, -1, 0.3, 8, -12, 0, 5, -4, 0], [3.8, 11, 94, 28, 0.7, 0.2, -0.7, 0.1, 1, 0.2, 0.6, -1, 0.3, 16, -16, 0, 5, -4, 0], // empty
  [4.15, 10, 96, 30, 0.7, 0.2, -0.7, 0.1, 1, 0.2, 0.6, -1, 0.3, -20, -36, 0, 2, -6, 0], [4.28, 8, 100, 30, 0.6, 0.4, -0.7, 0.1, 0.8, -0.2, 0.7, -1, 0.3, -24, -38, 0, 0, -6, 0], [4.42, -14, 116, 40, 0.1, 1, -0.2, 0.1, 0, -1, 1, -0.8, 0.3, -18, -30, 6, -9, 0, 9], [5.2, -13, 113, 40, 0.1, 1, -0.2, 0.1, 0, -1, 1, -0.8, 0.3, -20, -24, 4, -6, 0, 6],
  [5.9, -12, 116, 38, 0, 1, -0.2, 0, 0, -1, 1, -0.8, 0.3, -30, 4, 0, -2, 2, 0], [7.2, -44, 197, 26, -0.4, 1, -0.2, -0.3, 0, -1, 1, -0.6, 0.3, -34, 6, 0, -4, 4, 2], [7.7, -42, 194, 26, -0.2, 1, -0.2, -0.3, 0, -1, 1, -0.6, 0.3, -30, 0, 0, -3, 2, 0],
  [8.2, -14, 180, 34, 0, 1, -0.3, -0.2, 0, -1, 1, -0.7, 0.3, -24, -14, 0, 0, -4, 0], [8.7, -17, 180, 34, 0, 1, -0.3, -0.2, 0, -1, 1, -0.7, 0.3, 14, -10, 0, 7, -4, 0], [9.0, -6, 176, 28, 0, 1, -0.3, -0.2, 0, -1, 1, -0.7, 0.3, -6, -34, 0, 2, -6, 0], [9.5, 6, 124, 36, 0.6, 0.7, -0.3, 0, -0.3, -1, 0.8, -1, 0.3, -8, -40, 0, -2, -6, 0],
  [10.2, 10, 108, 36, 0.8, 0.5, -0.3, 0, -0.3, -1, 0.6, -1, 0.3, -12, -48, 0, 2, -8, 0], [10.36, -18, 150, 26, -0.4, 0.9, 0, 0.4, 0.1, -1, 1, -0.7, 0, 14, -22, 10, -8, 2, 12], [11.0, -19, 148, 26, -0.4, 0.9, 0, 0.4, 0.1, -1, 1, -0.7, 0, 12, -14, 8, -6, 2, 9],
  [11.7, -12, 112, 40, -0.2, 1, 0, 0, 0, -1, 1, -0.8, 0.2, -14, 30, 0, 0, 10, 4], [12.6, -40, 150, 96, -0.7, 0.55, 0.1, -0.3, -0.1, -1, 1, 0.1, 0.4, -10, 32, -6, 0, 10, 4], [14.1, -40, 150, 96, -0.7, 0.55, 0.1, -0.3, -0.1, -1, 1, 0.1, 0.4, -8, 34, -6, 0, 10, 4],
  [14.6, -40, 149, 96, -0.7, 0.55, 0.1, -0.3, -0.1, -1, 1, 0.1, 0.4, 8, -14, 0, 3, 0, 0], [15.3, -14, 120, 70, 0.4, 0.9, 0, 0, 0, -1, 1, -0.6, 0.4, 6, -14, 0, 3, 0, 0], [15.8, 14, 88, 50, 0.9, 0.4, -0.1, 0.1, -0.1, -1, 0.4, -1, 0.3, -26, -10, 0, 0, 0, 0], [16.7, ...REST], [LOOP, ...REST],
];
const TIMES = STORY.map(([s, ...v]) => [s / LOOP, ...v]);
const at = (t: number): Now => { const k = keys(t, TIMES as never) as unknown as number[], v = (i: number): V3 => [k[i], k[i + 1], k[i + 2]]; return { hand: v(0), fingers: v(3), palm: v(6), bend: v(9), head: v(12), body: v(15) }; };
const BUILT = act(at(0));

// ---- the snake: in the cup, over the brim and down; reared; struck. Units of the picture from the middle of the brim.
const LIES: readonly V3[] = [[9, -14, -4], [13, 0, 0], [4, 2, 4], [-4, -1, 3], [-12, 8, 4], [-18, 9, 5], [-23, 0, 6], [-25, -12, 7], [-29, -23, 8], [-34, -31, 9]];
const REARS: readonly V3[] = [[9, -14, -4], [12, 0, 0], [5, 3, 3], [-3, 8, 5], [-12, 11, 7], [-21, 7, 9], [-21, -3, 11], [-13, -6, 13], [-11, -13, 16], [-20, -17, 20]];
const STRIKES: readonly V3[] = [[9, -14, -4], [10, 0, 0], [2, 4, 4], [-8, 7, 8], [-19, 3, 16], [-30, -6, 25], [-40, -17, 35], [-50, -29, 45], [-59, -41, 54], [-67, -53, 63]];
const COIL: readonly V3[] = [[0, -27, -9], [3, -25, -8], [3, -22, -9], [-2, -20, -8], [-4, -18, -6], [2, -16, -7]];
/** The snake drawn back along its own way, h of it, into the coil at the bottom of the cup. */
const drawn = (path: readonly V3[], h: number): V3[] => { const w = [...COIL, ...path], n = COIL.length; return path.map((_, i) => { const x = (n + i) * (1 - h) + i * 0.5 * h, j = Math.min(w.length - 2, Math.floor(x)), f = x - j; return [0, 1, 2].map((q) => w[j][q] + (w[j + 1][q] - w[j][q]) * f) as unknown as V3; }); };
const blend = (a: readonly V3[], b: readonly V3[], u: number): V3[] => a.map((p, i) => [0, 1, 2].map((q) => p[q] + (b[i][q] - p[q]) * u) as unknown as V3);
const SNAKE: SerpentOpts = { shadow: false, path: LIES, r: 2.5, joints: 16, colors: [0xf0d44e, 0x6a4a24, 0xc8342c] };

/** Cloth round a body: rows [y, half width, half depth, forward], n folds this deep at the hem. u = 0 behind. */
const round = (rows: readonly (readonly number[])[], n: number, deep: number) => { const m = rows.length - 1; return facet((u, v): V3 => { const i = Math.round(u * n) % n, j = Math.round(v * m), a = (i / n) * 2 * Math.PI, [y, x, z, o = 0] = rows[j], e = 1 + (i % 2 ? 1 : -1) * deep * (j / m) ** 0.8; return [-Math.sin(a) * x * e, y, o - Math.cos(a) * z * e]; }, n, m); };
/** He stands before the light: dark behind, a bright edge, bright in front. */
const lit = (u: number, fold: boolean) => { const b = Math.abs(((u + 0.5) % 1) - 0.5); return b > 0.29 ? FRONT : b > 0.225 ? EDGE : fold ? FOLD : COAT; };
const JEWELS = [0xe0342c, 0xf8f3f4, 0x3f9fd4, 0xf2c23e, 0xf8f3f4, 0xc42a3a] as const;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS); k.low(-260);
    k.sky({ stops: [[-1, 0xc9e2ea], [-0.5, 0xb4d9e6], [-0.08, 0x8ccbe2], [0.2, 0x7cc2de], [0.5, 0x5fa9cf], [1, 0x3f86b8]] });
    k.light({ dir: [-0.45, 0.72, 0.6], tones: 'day', ink: 0.6, shadow: false, fog: { color: 0xb4d9e6, near: 900, far: 2600, max: 0.75 } });
    k.world({ eye: [0, 178, 600], at: [0, 184, 0], fit: [226, 366], yaw: 38, pitch: [-20, 24] });
    const v = RIM.veil; k.lamp({ at: [v[0], v[1] + 34, v[2] + 40], color: 0xff7a50, radius: 210, power: 1 }); const c4 = RIM.castle; k.lamp({ at: [c4[0], c4[1] + 26, c4[2] + 26], color: 0xffd060, radius: 90, power: 1 }); const d = RIM.dragon; k.lamp({ at: [d[0] - 44, d[1] + 18, d[2] + 40], color: 0xff9a30, radius: 100, power: 1 });

    // ---- the bank they stand on, and other clouds round it and far below
    const puff = (n: string, X: number, foot: number, z: number, w: number, h: number, seed: number, o: object = {}) => cloud(k, n, { at: on(X, foot, z), w: w * far(z), h: h * far(z), seed, colors: GREY, curls: 2, ...o });
    const same = (n: string, of: string, X: number, foot: number, z: number, grow: number) => k.copy(n, of, { at: on(X, foot, z), scale: grow });
    puff('back0', 84, 214, -196, 124, 82, 3, { base: 'flat', curls: 3, res: 0.55 }); puff('back2', -22, 188, -184, 130, 72, 5, { base: 'flat', curls: 3, res: 0.55 }); puff('mid0', 14, 130, -96, 140, 84, 24, { base: 'flat', curls: 3, res: 0.55, flip: true }); puff('mid2', -70, 116, -90, 140, 78, 12, { base: 'round', curls: 3, res: 0.55 });
    same('back1', 'back0', -106, 206, -194, 0.92); same('back3', 'back2', 54, 180, -180, 1); same('back4', 'mid0', 130, 172, -176, 1); same('back5', 'mid2', -96, 160, -172, 1.16); same('mid1', 'back0', 106, 124, -92, 0.98); same('mid3', 'mid2', 52, 106, -84, 1.02); same('mid4', 'mid2', -22, 97, -80, 0.86);
    // What lies between the rows, for the eye that looks down on them.
    k.clay('fill', { res: 0.13, turn: -1, ink: false, shade: 0.4 }, (c) => c.sheet(facet((u, v): V3 => { const x = (u - 0.5) * (210 + 90 * v), z = -38 - 162 * v; return [x, 92 + (z > -90 ? (-16 - z) * 0.58 : 43 + (-90 - z) * 0.8) - 2 + 5 * Math.sin(u * 40) * (1 - v), z]; }, 16, 8), 1, mix(GREY[0], GREY[1], 0.35)));
    puff('front0', 100, 74, -12, 96, 78, 4, { curls: 3 }); puff('front1', 34, 88, -8, 100, 48, 9, { curls: 3 }); puff('front2', -34, 94, -12, 92, 46, 2, { curls: 2 }); puff('front3', -104, 92, -10, 80, 60, 7, { curls: 2 });
    puff('side0', 214, 120, -130, 190, 120, 14, { curls: 2 }); same('side1', 'side0', -216, 124, -130, 0.94);
    for (const [i, [X, Y, z, w]] of [[-120, 520, -700, 220], [130, 455, -560, 180], [-330, 380, -800, 260], [340, 350, -800, 240]].entries()) if (i > 1) k.copy(`sky${i}`, `sky${i - 2}`, { at: on(X, Y, z), scale: 1.3 }); else cloud(k, `sky${i}`, { at: on(X, Y, z), w: w * 1.6, h: w * 0.5, seed: i + 31, res: 0.3, colors: [0xf3f7f8, 0xcbdfe8, 0x9cc2d6] });
    for (const [i, [x, y, z, w]] of [[-240, -430, -520, 620], [260, -470, -420, 560], [20, -560, -160, 640], [-520, -420, -900, 760], [560, -400, -960, 760], [0, -430, -1200, 900]].entries()) if (i > 1) k.copy(`deep${i}`, `deep${i % 2}`, { at: [x, y, z], scale: w / (i % 2 ? 560 : 620) }); else cloud(k, `deep${i}`, { at: [x, y, z], w, h: w * 0.24, kind: 'bank', layers: 1, base: 'round', res: 0.17, seed: i + 51, colors: [0xe6eef2, 0xbfd6e2, 0x93b6cc] });
    // The hilltop he stands on.
    k.land({ rect: [-260, -90, 180, 250], cell: 6, texel: 1, height: (x, z) => { const r = Math.hypot(x + 50, (z - 82) * 1.2); return -72 - 0.004 * r * r - 90 * smooth(56, 190, r + 10 * noise(x / 24, z / 24)) - 200 * smooth(120, 230, r); }, color: (x, z) => { const r = Math.hypot(x + 50, (z - 82) * 1.2) + 14 * noise(x / 20, z / 20), g = noise(x / 34 + 3, z / 26); return r > 74 ? (g > 0.52 ? 0x7d6b86 : 0x6a5975) : g > 0.55 ? 0x6f8f5a : 0x5c7c54; } });

    // ---- the cups
    for (const w of WISHES) {
      const [X, Y, h, z] = CUPS[w], H = (h * far(z)) / Math.cos(LEAN / 57.3); cup(k, `c.${w}`, { at: on(X, Y, z), rot: [LEAN, 0, 0], h: H, wide: 1.17, shadow: false });
      k.pivot(`v.${w}`, { at: RIM[w], scale: far(z) }); k.pivot(`w.${w}`, { parent: `v.${w}`, group: `w.${w}` });
      if (w === 'head') k.clay('mist.head', { parent: `v.${w}`, group: 'mist.head', res: 0.8, soft: 2, shadow: false, ink: 'soft', shade: 0.4 }, (c) => { for (const [x, y, q, r] of [[-15, 4, 6, 9], [-4, 9, 10, 11], [9, 6, 8, 10], [17, 1, 4, 7], [2, -1, 13, 9]] as const) c.ball(x, y, q, r, y > 5 ? 0xfaf7f8 : 0xe2d9e2); }); else k.copy(`mist.${w}`, 'mist.head', { parent: `v.${w}`, group: `mist.${w}` });
    }
    // On the bowl under the laurel, a skull.
    const HL = (CUPS.laurel[2] * far(CUPS.laurel[3])) / Math.cos(LEAN / 57.3), bone = (c: Clay, col: number, eye: number) => { const s: P2[] = [[-6.6, 3], [-6, 8], [0, 10.6], [6, 8], [6.6, 3], [4.4, -0.6], [3.6, -5], [-3.6, -5], [-4.4, -0.6]]; c.prism(s, 'z', 0, 0.7, col, 0.3); for (const e of [-1, 1]) lump(c, [e * 2.9, 2.8, 0.7], [1.9, 1.7, 0.5], eye, 6, 3); kite(c, [-0.8, -0.8, 1], [0.8, -0.8, 1], [0, 1, 1], [0, 1, 1], eye); for (const x of [-2.2, 0, 2.2]) kite(c, [x - 0.3, -4.8, 1], [x + 0.3, -4.8, 1], [x - 0.3, -2.2, 1], [x + 0.3, -2.2, 1], eye); };
    k.pivot('skull', { parent: 'c.laurel', at: [0, 0.285 * HL, 0.172 * HL], rot: [23, 0, 0] }); k.clay('skull.dim', { parent: 'skull', group: 'c.laurel', res: 2, shadow: false }, (c) => { c.glow(1, () => bone(c, 0xe9cf8e, 0x3a2030)); }); k.clay('skull.lit', { parent: 'skull', group: 'c.laurel', res: 2, shadow: false }, (c) => { c.glow(3, () => bone(c, 0xfdf6dc, 0x2a1424)); });

    // ---- the veiled one: arms spread under a white cloth, in a red glory
    k.pivot('lady.s', { parent: 'w.veil', at: [0, -1, 0], scale: 0.5, group: 'lady' });
    person(k, 'lady', { armL: [0, 0, 58], armR: [0, 0, -58], foreL: [-6, 0, 0], foreR: [-6, 0, 0], head: [6, 0, 0] }, { at: [0, -62 * 1.62, 0], rot: [0, 0, 0], scale: 1.62, parent: 'lady.s', group: 'lady', sex: 'woman', skin: DREAM, face: { mood: 'glad', brow: 0x47799c, lips: 0x7a7fae }, hair: { style: 'none', color: DEEP }, top: { color: WHITE, sleeves: 'tight' }, legs: { shoe: 'none' }, hands: { L: 'open', R: 'open' } });
    k.clay('lady.veil', { shadow: false, parent: 'lady.body', group: 'lady', res: 1.35, turn: 0.2 }, (c) => c.sheet(round([[59, 1.4, 1.6, 1], [57, 5, 6, 1], [51, 8.2, 9.6, 1], [43, 10.4, 10, 1], [34, 12.4, 10.6, 0.6], [22, 14.6, 11.6], [8, 16.6, 12.6], [-6, 17.6, 13]], 18, 0.07), 1, (u, _v, side) => (side > 0 ? 0xb9a9bd : Math.round(u * 18) % 4 === 2 ? 0xc3b3c8 : WHITE)));
    for (const [s, e] of [['L', 1], ['R', -1]] as const) k.clay(`lady.wing${s}`, { shadow: false, parent: `lady.arm${s}`, group: 'lady', res: 1.6, turn: 0.2 }, (c) => c.sheet(facet((u, q): V3 => { const i = Math.round(q * 8), D = 31 - 24 * q + (i % 2 ? 0.8 : -0.8), a = Math.abs(u - 0.5) * 2, T = 4.4 + 4 * (1 - q) ** 2; return [e * (T - (D + T) * a ** 1.2), 8 - 43 * q, (u < 0.5 ? 1 : -1) * (4.6 * Math.min(1, a * 2.6) + 1.6 * (i % 2) * a)]; }, 8, 8), 1, (_u, q, side) => (side * e > 0 ? 0xb9a9bd : Math.round(q * 8) % 3 === 1 ? 0xc3b3c8 : WHITE)));
    const GLORY = ([[455, 520], [470, 440], [560, 372], [640, 300], [690, 210], [760, 172], [832, 210], [882, 300], [985, 380], [1066, 440], [1084, 512], [1000, 548], [900, 530], [640, 530], [540, 556]] as const).map(([x, y]): P2 => [(x / 2 + 20 - 383.5) * 0.2984 - 6, (1235 - y / 2) * 0.2984 - 289]);
    k.clay('glory', { parent: 'w.veil', at: [0, 0, -9], group: 'glory', res: 1, shadow: false, ink: 'soft' }, (c) => c.glow(2, () => c.prism(GLORY, 'z', -0.8, 0, 0xe0402e, 0.4)));
    for (const w of [0, 1]) k.clay(`rays${w}`, { parent: 'w.veil', at: [0, 0, -8.6], group: 'glory', res: 1, shadow: false, ink: false }, (c) => c.glow(2, () => { GLORY.forEach((a, i) => { const b = GLORY[(i + 1) % GLORY.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 3.4), N: P2 = [(b[1] - a[1]) / -L, (b[0] - a[0]) / L]; for (let j = 0; j < n; j++) { const u = (j + 0.25 + 0.5 * w) / n, l = 5 + 3.5 * hash(i, j, w), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, q = 0.75, D: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; kite(c, [x - D[0] * q - N[0] * 3, y - D[1] * q - N[1] * 3, 0.4], [x + D[0] * q - N[0] * 3, y + D[1] * q - N[1] * 3, 0.4], [x + N[0] * l, y + N[1] * l, 0.4], [x + N[0] * l, y + N[1] * l, 0.4], j % 2 ? 0x5a1426 : 0xe0402e); } }); }));

    // ---- the head: the same face, asleep among blue curls
    k.pivot('dream', { parent: 'w.head', at: [0, 1, 2], rot: [4, -4, -3], group: 'dream' });
    for (const q of ['face', 'blink']) k.copy(`dream.${q}`, `lady.${q}`, { parent: 'dream', group: 'dream', at: [0, -1.6, 1], scale: 1.84, shade: 0.4 });
    k.clay('dream.curls', { shadow: false, parent: 'dream', group: 'dream', res: 1.5, turn: 0.1 }, (c) => {
      c.ball(0, 19, -4, [12.6, 13, 12], NIGHT);
      for (let i = 0; i < 34; i++) { const a = i * 2.4, y = 1 - (i / 34) * 1.25, R = Math.sqrt(1 - Math.min(1, y * y)), x = Math.sin(a) * R * 14.5, z = -3 + Math.cos(a) * R * 13.5, Y = 19 + y * 14.5; if (z > 4 && Y < 25) continue; lump(c, [x, Y, z], [4.3, 4, 4.1], (ring, s) => (ring + s + i) % 4 === 0 ? 0x8fbdd6 : [DEEP, 0x4a86ac, 0x74adcb][i % 3], 6, 3); }
      for (const e of [-1, 1]) for (const [x, Y, z] of [[12, 24.6, 8], [12.6, 18.4, 6.6], [13, 12, 5], [11.8, 5.8, 4.4], [7.6, 28.4, 9.4], [2.6, 27.6, 11.4]] as const) lump(c, [e * x + 0.6, Y, z], [3.9, 3.7, 3.8], e * Y > 0 === Y % 1 > 0.45 ? DEEP : 0x74adcb, 6, 3);
    });

    // Lids shut on long lashes, and a smile that knows something.
    k.clay('dream.lash', { parent: 'dream', group: 'dream', res: 3, shadow: false }, (c) => c.mirror(() => c.tube([[2.5, 14.4, 11.9], [4.9, 13.3, 11.9], [7.4, 14.7, 10.2]], [0.35, 0.6, 0.3], NIGHT)));
    k.clay('dream.smile', { parent: 'dream', group: 'dream', res: 3, shadow: false }, (c) => c.mirror(() => c.tube([[0, 4.9, 13.4], [2.2, 5.3, 12.9], [4.6, 7, 11.4]], [0.6, 0.5, 0.35], NIGHT)));
    k.clay('dream.grin', { parent: 'dream', group: 'dream', res: 3, shadow: false }, (c) => c.mirror(() => c.tube([[2.6, 5.6, 13], [4, 6.2, 12.2], [5.2, 7.6, 11]], [0.4, 0.5, 0.35], NIGHT)));

    // ---- the snake
    serpent(k, 'snake', { ...SNAKE, parent: 'w.snake', group: 'snake' });

    // ---- the castle on its rock
    const S = { base: DREAM, top: 0xd3e9f2, line: DEEP, dark: NIGHT }; k.pivot('fort', { parent: 'w.castle', at: [0, -3, 0], group: 'fort' });
    k.clay('fort.walls', { shadow: false, parent: 'fort', group: 'fort', res: 2 }, (c) => {
      c.plate([[-9, 5, 4], [0, 10.6, 9], [9, 10, 8.2], [18, 8.6, 7]], (x, y, z) => (((Math.atan2(x, z) * 3.4 + y * 0.03) % 1) + 1) % 1 < 0.24 ? DEEP : 0x86bcd6, { n: 9 });
      tower(c, 1.5, -1, 8.6, 46, { S, y: 0, top: 'cone', roof: 13, color: DEEP, eave: 1.25, n: 6 }); tower(c, -6, 2, 6.6, 33, { S, top: 'cone', roof: 9, color: NIGHT, eave: 1.3, n: 6 }); tower(c, 8, 2.4, 6, 25, { S, top: 'cone', roof: 8, color: DEEP, eave: 1.3, n: 6 }); tower(c, 1.4, 5, 8, 22, { S, top: 'teeth' });
      kite(c, [1.2, 59, -1], [1.8, 59, -1], [1.2, 66, -1], [1.8, 66, -1], NIGHT);
    });
    const WIN = [[1.5, 38, 3.6], [-6, 27, 5.5], [8, 19, 5.6], [0, 15, 9.4], [2.9, 15, 9.4], [1.5, 30, 3.6]] as const;
    k.clay('fort.dark', { parent: 'fort', group: 'fort', res: 2 }, (c) => { for (const [x, y, z] of WIN) slot(c, x, y, z, 1.8, 3.6, NIGHT); }); WIN.forEach(([x, y, z], i) => k.clay(`fort.w${i}`, { parent: 'fort', group: 'fort', res: 2, shadow: false }, (c) => c.glow(4, () => slot(c, x, y - 0.3, z + 0.3, 2.4, 4.4, 0xffe07a))));
    k.clay('fort.flag', { parent: 'fort', at: [1.8, 65.6, -1], group: 'fort', res: 2 }, (c) => kite(c, [0, 0, 0], [0, -4.4, 0], [9, -1.4, 0], [9, -2.6, 0], 0xd8352b));

    // ---- the jewels
    k.pivot('heap', { parent: 'w.jewels', group: 'heap' });
    const jewel = (c: Clay, p: V3, r: number, i: number) => { const col = JEWELS[i % 6]; lump(c, p, [r, r, r], (ring, s) => (ring === 0 && s % 3 === 0 ? mix(col, 0xffffff, 0.6) : s % 3 === 1 ? mix(col, 0x2a1430, 0.25) : col), i % 2 ? 6 : 5, 3); };
    k.clay('heap.gems', { shadow: false, parent: 'heap', group: 'heap', res: 1.4 }, (c) => {
      lump(c, [0, 0, 0], [13, 19, 11], 0x5a3428, 8, 4);
      for (let i = 0; i < 38; i++) { const q = i / 38, a = i * 2.4, y = 25 * (1 - q) ** 0.8, R = 16.4 * Math.sqrt(q) * (1 - 0.1 * q); jewel(c, [Math.sin(a) * R, y, Math.cos(a) * R * 0.9], i % 7 === 3 ? 4.7 : 3 + 1.2 * hash(i, 4), i); }
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.4; jewel(c, [Math.sin(a) * 15.4, 2.4 + (i % 2) * 3.4, Math.cos(a) * 13.4], 3.1 + (i % 2) * 0.9, [0, 2, 1, 3, 5, 2, 4, 0, 3][i]); }
    });
    k.pivot('chain', { parent: 'heap', at: [18, 1, 6], group: 'heap' }); k.clay('chain.s', { parent: 'chain', group: 'heap', res: 1.6 }, (c) => { for (let i = 0; i < 9; i++) c.at([2.2 + 0.4 * Math.sin(i), -i * 3.4, 0.6], [0, i % 2 ? 80 : 10, 0], () => c.ring(0, 0, 0, 1.5, 0.62, 'z', 0xf0c13c)); lump(c, [2.4, -32, 0.6], [2.4, 3, 2.4], 0xd8342c, 6, 3); });
    for (let i = 0; i < 12; i++) if (i < 6) k.clay(`gem${i}`, { parent: 'v.jewels', group: `gem${i}`, res: 1.6 }, (c) => jewel(c, [0, 0, 0], 3 + (i % 3) * 0.5, i)); else k.copy(`gem${i}`, `gem${i - 6}`, { parent: 'v.jewels', group: `gem${i}` });

    // ---- the laurel, standing on the brim
    k.pivot('crown', { parent: 'w.laurel', at: [0, 20, 2], group: 'crown' }); k.clay('crown.w', { shadow: false, parent: 'crown', group: 'crown', res: 1.6, turn: 0.1 }, (c) => {
      const P = (a: number, r = 18.6): V3 => [Math.sin(a) * r, -Math.cos(a) * r * 1.04, 0];
      c.tube(Array.from({ length: 13 }, (_, i) => P(-2.7 + (i * 5.4) / 12)), 0.9, 0x5a4a30);
      for (const s of [1, -1]) for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { const a = s * (0.1 + i * 0.35 + (e > 0 ? 0.1 : 0)), p = P(a), f = grow(p, [Math.cos(a) * s + e * 0.62 * Math.sin(a), Math.sin(a) * s - e * 0.62 * Math.cos(a), 0.15], [0.1 * e, 0.1, 1]); leaf(c, { ...f, o: [p[0], p[1], 0.6 + 0.5 * e] }, SHAPE.leaf, 9.4 - 0.2 * i, e > 0 ? 0x86b655 : 0x55903f, { wide: 1.15, fold: 0.16, edge: 0x24403a, line: 0.8 }); }
    });

    // ---- the dragon, squatting on its cup
    k.pivot('worm', { parent: 'w.dragon', at: [0, -1, 5], group: 'worm' });
    k.clay('worm.body', { shadow: false, parent: 'worm', group: 'worm', res: 1.5, soft: 1.2 }, (c) => {
      const skin = (x: number, y: number, z: number) => (z > 4 && Math.abs(x) < 7 ? (((y + 60) % 4) < 1 ? DEEP : 0xb8dbe6) : hash(Math.floor(x / 2.4), Math.floor(y / 2.4)) > 0.86 ? NIGHT : DEEP);
      c.tube([[4, 14, 0], [1, 6, 3], [-2, -6, 8], [-5, -17, 10]], [6, 9.6, 8, 4], skin); c.tube([[-5, -16, 10], [-9, -25, 11], [-16, -28, 11], [-22, -24, 10]], [4, 2.4, 1.6, 1], DEEP);
      c.mirror(() => { c.tube([[6, 6, 4], [15, 8, 5], [18, 0, 7]], [5, 3.6, 2.6], DEEP); for (const a of [-1, 0, 1]) c.limb([18, 0, 7], [19 + a * 3, -5, 10], 1.6, 0.5, 0x86bcd6); });
      c.prism([[-21, -27], [-29, -24], [-24, -17.5]], 'z', 9, 11, NIGHT, 0.3);
    });
    k.pivot('worm.neck', { parent: 'worm', at: [6, 11, 1], group: 'worm.neck' });
    k.clay('worm.neck.s', { shadow: false, parent: 'worm.neck', group: 'worm.neck', res: 1.6, soft: 1 }, (c) => {
      c.tube([[-2, -4, 0], [8, 2, 0], [13, 12, 1], [8, 23, 2], [-1, 26, 3]], [6, 5, 4.2, 3.6, 3.6], (x, y, z) => (x < 9 - Math.abs(y - 10) * 0.35 && z > -2 && y < 21 ? 0xb8dbe6 : DEEP));
      for (const [x, y, a] of [[14, 3, -70], [18, 11, -84], [16, 20, -40], [9, 27.6, -12], [2, 31, 6]] as const) c.at([x, y, 0], [0, 0, a], () => c.plate([[-1, 2.4, 0.9], [6, 0.2, 0.2]], NIGHT, { n: 4 }));
    });
    k.pivot('worm.head', { parent: 'worm.neck', at: [-1, 26, 3], rot: [0, 10, 16], group: 'worm.neck' });
    k.clay('worm.head.s', { shadow: false, parent: 'worm.head', group: 'worm.neck', res: 2, soft: 0.8 }, (c) => { c.limb([2, 0, 0], [-6, 0.4, 0], 4.2, 3, DEEP); c.limb([-6, 0.8, 0], [-13, 0.2, 0], 2.8, 1.8, DEEP); for (const z of [-2, 2]) c.at([2, 3, z], [z * 8, 0, -50], () => c.plate([[-1, 1.4, 1.2], [9, 0.2, 0.2]], 0xdfeef4, { n: 5 })); c.tint(() => { c.ball(-4.6, 2.4, 0, [1.1, 0.9, 9], 0xffe07a); c.ball(-4.8, 2.4, 0, [0.5, 0.8, 9], DARK); }); });
    k.clay('worm.jaw', { parent: 'worm.head', at: [-3, -2, 0], group: 'worm.neck', res: 2, soft: 0.6 }, (c) => c.limb([0, 0, 0], [-8.6, -0.4, 0], 1.9, 1, 0x86bcd6));
    for (const [s, e] of [['L', -1], ['R', 1]] as const) { k.pivot(`worm.wing${s}`, { parent: 'worm', at: [e * 5, 13, -4], rot: [0, e * -24, 0], group: `worm.wing${s}` }); k.clay(`worm.wing${s}.s`, { shadow: false, parent: `worm.wing${s}`, group: `worm.wing${s}`, res: 1.6, turn: 0.2 }, (c) => { const T: P2[] = [[0, 0], [9, 17], [22, 10], [20, 0], [12, -4]]; for (let i = 1; i < 4; i++) { kite(c, [0, 0, 0], [0, 0, 0], [e * T[i][0], T[i][1], i % 2], [e * T[i + 1][0], T[i + 1][1], (i + 1) % 2], i % 2 ? NIGHT : 0x447b9e); c.limb([0, 0, 0.3], [e * T[i][0], T[i][1], i % 2 + 0.3], 1.1, 0.4, DEEP); } }); }
    const flame = (c: Clay, s: number) => c.glow(4, () => { for (const [q, col] of [[1, 0xf2662a], [0.66, 0xffb43c], [0.34, 0xfff2b0]] as const) c.prism([[2, 0], [-6 * q, 4.6 * q * s], [-12 * q, 2 * q], [-20 * q * s, 0.6], [-13 * q, -2.6 * q], [-7 * q, -4 * q]], 'z', -1.4 - (1 - q), 1.4 + (1 - q), col, 0.4); });
    for (const w of [0, 1]) k.clay(`fire${w}`, { parent: 'worm.head', at: [-14, -0.6, 0], group: 'fire', res: 1.5, shadow: false, ink: false }, (c) => flame(c, w ? 0.8 : 1.1));
    for (let i = 0; i < 5; i++) k.clay(`spark${i}`, { parent: 'v.dragon', group: 'spark', res: 1.6, shadow: false, ink: false }, (c) => c.glow(4, () => lump(c, [0, 0, 0], [2.2, 2.2, 1.4], i % 2 ? 0xffd45a : 0xf2662a, 4, 3)));

    // ---- him, dark against all of it
    person(k, 'm', BUILT, { ...MAN, skin: SKIN, face: { mood: 'calm', brow: DARK }, hair: { style: 'none', color: DARK }, top: { color: COAT, sleeves: 'tight', neck: 'high' }, legs: { color: 0x3a3154, shoe: 'boot', shoeColor: 0x2a2238 }, hands: { L: 'fist', R: 'open' }, apart: ['R'] });
    k.clay('m.mop', { parent: 'm.skull', group: 'm.hair', res: 1.7, turn: 0.1, soft: 1 }, (c) => {
      c.ball(0, 11, -1.6, [9.6, 9.8, 9.8], DARK); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 18 - (i / 14) * 14, x = Math.sin(a) * 7.8, z = -2.2 + Math.cos(a) * 7.8; c.at([x, y, z], [a * 30, a * 57, 0], () => c.ball(0, 0, 0, [4, 3.6, 3], z > 1 ? 0x574b78 : i % 4 === 1 ? 0x352b4c : DARK)); }
      c.cut(() => c.ball(0, 6.4, 11, [6, 7.8, 7], DARK));
    });
    k.clay('m.coat', { parent: 'm.body', group: 'm', res: 1.45, turn: 0.3 }, (c) => c.sheet(round([[36, 5.4, 5.6, 0.4], [34, 7.6, 7], [31.6, 12.4, 9], [27, 15.6, 11], [18, 14.6, 11.6], [8, 12.4, 10.4], [1, 12.4, 10.4]], 48, 0.008), 1, (u, v) => { const i = Math.floor(u * 48); return lit(u, (i === 0 && v > 0.3) || (i === 5 && v > 0.42 && v < 0.86) || (i === 42 && v > 0.36) || (i === 38 && v > 0.55)); }));
    k.clay('m.tails', { parent: 'm.hips', group: 'm', res: 0.44, turn: 0.3, wave: { from: [0, 0, 0], along: [0, -40, 0], amp: [0.5, 0, 0.9], cycles: 3, waves: 0.6 } }, (c) => c.sheet(round([[4, 12.6, 10.6], [-3, 13.4, 11.6], [-14, 15.4, 13.4], [-30, 17.8, 15.6], [-41, 19.4, 17]], 44, 0.035), 1, (u, v, side) => (side > 0 ? DARK : lit(u, [0, 5, 7, 35, 41].includes(Math.floor(u * 44)) && v > (Math.floor(u * 44) % 2 ? 0.3 : 0.05)))));
    k.clay('m.belt', { parent: 'm.body', group: 'm', at: [0, 2.6, 0], res: 2 }, (c) => c.plate([[-1.3, 13.5, 11.6], [1.3, 13.5, 11.6]], (x, _y, z) => (z > 2 || Math.abs(x) > 11.4 ? EDGE : 0x1f1830), { n: 16 }));
    k.clay('m.collar', { parent: 'm.body', group: 'm.collar', res: 2, turn: 0.2 }, (c) => c.plate([[31.6, 10.6, 9.4, 0, -0.4], [35.6, 7.4, 7.6, 0, -1], [38, 6.6, 6.6, 0, -0.6]], (x, _y, z) => (z > 1.6 || Math.abs(x) > 7.6 ? EDGE : FOLD), { n: 12 }));
    for (const [s, e] of [['L', 1], ['R', -1]] as const) {
      const rim = (r: number, fold?: (y: number) => boolean) => (x: number, y: number, z: number) => (x * e * 0.75 + z * 0.66 > r * 0.86 ? EDGE : fold?.(y) && z < 0 ? FOLD : COAT);
      k.clay(`m.sleeve${s}`, { parent: `m.arm${s}`, group: s === 'R' ? 'm.armR' : 'm', res: 2, turn: 0.2 }, (c) => c.plate([[-20.6, 5, 5.2], [-12, 5.7, 5.9], [-4, 6.2, 6.6], [1, 5.4, 6], [3.6, 2.6, 3.4]], rim(5.8, (y) => y < -15 && ((y + 40) % 3) < 0.9), { n: 9 }));
      k.clay(`m.under${s}`, { parent: `m.fore${s}`, group: s === 'R' ? 'm.armR' : 'm', res: 2, turn: 0.2 }, (c) => { c.plate([[-15, 4.2, 4.4], [-8, 4.9, 5.1], [2.6, 5, 5.2]], rim(4.7, (y) => y > -4 && ((y + 40) % 3) < 0.9), { n: 9 }); c.plate([[-17.6, 4.8, 5], [-14.6, 5, 5.2]], rim(4.9), { n: 9 }); });
    }
  },
  tick(r: Rig, time) {
    const t = held(time, DRAWINGS), s = t * LOOP, breath = wave(t, 5), K = (rows: readonly (readonly number[])[]) => keys(t, rows.map(([a, ...v]) => [a / LOOP, ...v]) as never) as unknown as number[];
    const now = at(t), scratch = s > 12.7 && s < 14.1 ? Math.sin((s - 12.7) * 15) : 0; now.body = [now.body[0] + 0.6 * breath, now.body[1], now.body[2]]; now.hand = [now.hand[0] + 1.6 * scratch, now.hand[1] + 1.2 * scratch, now.hand[2]];
    const pose = act(now); strike(r, 'm', BUILT, pose); r.show('m.blink', false);
    for (const q of ['legL', 'legR', 'shinL', 'shinR']) r.show(`lady.${q}.s`, false);

    // How each wish stands: size; it falls back into its cup at `gone` and grows again from `back` on. Mist hides the change.
    const wish = (w: Wish, swell: readonly (readonly [number, number])[], gone: number, back: number) => {
      const [size] = K([[0, 1], ...swell, [gone, swell.length ? swell[swell.length - 1][1] : 1], [gone + 0.45, 0.06], [back, 0.06], [back + 1.3, 1.06], [back + 1.7, 1], [LOOP, 1]]);
      r.scale(`w.${w}`, size); r.move(`w.${w}`, 0, -20 * (1 - Math.min(1, size)), 0); r.show(`w.${w}`, size > 0.09);
      const [m] = K([[0, 0], [gone - 0.05, 0], [gone + 0.35, 1.1], [gone + 1.3, 0], [back - 0.3, 0], [back + 0.4, 0.75], [back + 1.4, 0], [LOOP, 0]]); r.show(`mist.${w}`, m > 0.05); r.scale(`mist.${w}`, Math.max(0.05, m)); r.move(`mist.${w}`, 0, s > back - 0.4 ? 2 : 10 * smooth(gone, gone + 1.3, s), 0);
      return size;
    };
    // 1. The jewels swell and run over.
    wish('jewels', [[1.2, 1], [1.7, 1.16], [3.2, 1.1]], 3.3, 6); r.turn('chain', 0, 0, 5 * wave(t, 6) + 14 * smooth(1.4, 1.7, s) * smooth(3.4, 2.2, s) * Math.sin(s * 9));
    for (let i = 0; i < 12; i++) {
      const last = i === 11, u = (s - (last ? 14 : 1.55 + i * 0.14)) / 1.25, on_ = u > 0 && u < 1, side = last ? 1 : i % 4 === 3 ? -0.7 : 0.55 + 0.75 * hash(i, 8), x = side * (12 + 20 * u), y = 12 + 34 * u - 132 * u * u, z = 12 + 34 * u; r.show(`gem${i}`, on_);
      if (on_) { r.move(`gem${i}`, x, y, z); r.turn(`gem${i}`, 300 * u + i * 40, 200 * u, 0); r.scale(`gem${i}`, u > 0.72 ? Math.max(0.05, (1 - u) / 0.28) : 1.15); }
    }
    // 2. The snake: draws itself up, strikes, and is gone into the cup.
    const [rear, hit, hide] = K([[0, 0, 0, 0], [3.1, 0, 0, 0], [3.8, 1, 0, 0], [4.14, 1.12, 0, 0], [4.26, 1, 1, 0], [4.5, 1, 0.94, 0], [4.9, 1, 0, 0], [5.3, 0.6, 0, 0.5], [5.7, 0, 0, 1], [8.9, 0, 0, 1], [10.6, 0, 0, 0], [LOOP, 0, 0, 0]]);
    let lies = LIES.map((p, i) => [p[0] + (i / 9) ** 2 * 2.4 * wave(t, 4, i * 0.09), p[1], p[2]] as V3); lies = blend(lies, REARS, rear); lies = blend(lies, STRIKES, hit); if (hide > 0) lies = drawn(lies, hide); moveSerpent(r, 'snake', t, SNAKE, { to: lies }); r.show('w.snake', hide < 0.98); const mist3 = K([[0, 0], [5.2, 0], [5.6, 0.8], [6.4, 0], [LOOP, 0]])[0]; r.show('mist.snake', mist3 > 0.05); r.scale('mist.snake', Math.max(0.05, mist3));
    // 3. The head wakes, looks at him and smiles.
    wish('head', [[5.1, 1], [5.8, 1.12], [7.2, 1.16]], 7.25, 10.2); const awake = s > 5.4 && s < 7.6 && !(s > 6.5 && s < 6.62); r.show('dream.face', awake); r.show('dream.blink', !awake); r.show('dream.lash', !awake); r.show('dream.smile', !awake); r.show('dream.grin', awake); const [nod, turn] = K([[0, 0, 0], [5.1, 0, 0], [5.35, -8, 0], [5.8, 10, 12], [7.2, 14, 12], [8, 0, 0], [LOOP, 0, 0]]); r.turn('dream', nod + 1.4 * breath, turn, 4 * wave(t, 2)); r.move('dream', 0, 0.8 * breath, 0);
    // 4. The laurel floats over to crown him; behind it the skull lights up.
    wish('laurel', [[7.1, 1], [7.7, 1.15], [8.8, 1.1]], 9.1, 11.6); const [fly, spin] = K([[0, 0, 0], [7.0, 0, 0], [8.4, 1, 1], [9.1, 1.05, 1], [9.7, 1.05, 1], [9.75, 0, 0], [LOOP, 0, 0]]); r.move('crown', -64 * fly, 10 * Math.sin(Math.PI * Math.min(1, fly)) - 13 * fly + 0.7 * breath, 66 * fly); r.turn('crown', -58 * fly, 5 * wave(t, 3), 360 * spin);
    r.move('mist.laurel', s > 8.9 && s < 11 ? -62 : 0, s > 8.9 && s < 11 ? -2 + 8 * smooth(9.1, 10.4, s) : 2, s > 8.9 && s < 11 ? 76 : 0); const melt = s > 8.8 && s < 9.8; if (melt) { r.scale('crown', Math.max(0.05, K([[0, 1], [9.1, 1], [9.42, 0.1], [LOOP, 0.1]])[0])); r.scale('w.laurel', 1.1); r.move('w.laurel', 0, 0, 0); } else r.scale('crown', 1); const grin = s > 8.45 && s < 11.4 && !(s > 8.55 && s < 8.65); r.show('skull.lit', grin); r.show('skull.dim', !grin);
    // 5. The dragon breathes in, and spits a spark.
    const grown = Math.min(1, wish('dragon', [[9.1, 1], [9.7, 1.12], [11, 1.1]], 11.2, 13.8)); r.move('w.dragon', 0, 74 * grown * (1 - grown), 0); const [neck, jaw, wing] = K([[0, 0, 0, 0], [9.2, 0, 0, 0], [9.6, -8, 0, 40], [10.1, -20, 6, 52], [10.2, -20, 6, 52], [10.3, 26, 34, -14], [10.75, 22, 28, 0], [11.1, 4, 0, 10], [12, 0, 0, 0], [LOOP, 0, 0, 0]]); r.turn('worm.neck', 0, 0, neck + 3 * wave(t, 3)); r.turn('worm.head', 0, 0, -neck * 0.5 - 2 * wave(t, 3, 0.2)); r.turn('worm.jaw', 0, 0, jaw); for (const [q, e] of [['L', -1], ['R', 1]] as const) r.turn(`worm.wing${q}`, 0, 0, e * (wing + 6 * wave(t, 6)));
    const burn = s > 10.26 && s < 10.8, flick = Math.round(t * DRAWINGS) % 2; r.show('fire0', burn && !flick); r.show('fire1', burn && !!flick); if (burn) for (const q of [0, 1]) r.scale(`fire${q}`, 0.7 + 1.1 * Math.sin(Math.PI * clamp((s - 10.2) / 0.64)));
    for (let i = 0; i < 5; i++) { const u = (s - 10.32 - i * 0.07) / 0.8; r.show(`spark${i}`, u > 0 && u < 1); r.move(`spark${i}`, -20 - (46 + 12 * i) * u, 26 - (4 + 7 * i) * u - 30 * u * u, 16 + 40 * u); r.scale(`spark${i}`, Math.max(0.05, 1.3 * (1 - u))); r.turn(`spark${i}`, 0, 0, 400 * u); }
    // 6. Lights go on in the castle, one by one.
    wish('castle', [[10.9, 1], [11.7, 1.18], [13.2, 1.2]], 13.5, 15.1); WIN_ON.forEach((a, i) => r.show(`fort.w${i}`, s > a && s < 13.8)); r.turn('fort.flag', 0, 18 * wave(t, 18), 0);
    // 7. And the veiled one opens its arms, while he is thinking.
    const [open] = K([[0, 0], [12.3, 0], [13.2, 1], [14.7, 1], [15.4, 0], [LOOP, 0]]), g = 1 + 0.03 * wave(t, 6) + 0.2 * open; for (const [q, e] of [['L', 1], ['R', -1]] as const) r.turn(`lady.arm${q}`, 0, 0, e * (1.5 * breath + 32 * open)); r.move('w.veil', 0, 5 * open + 0.6 * breath, 0); r.turn('lady.head', -14 * open, 0, 0);
    for (const n of ['glory', 'rays0', 'rays1']) { r.scale(n, g); r.move(n, 0, 6 * open, 0); } const beat = Math.floor(t * LOOP * (open > 0.5 ? 6 : 3)) % 2; r.show('rays0', open > 0.5 || beat === 0); r.show('rays1', open > 0.5 ? beat === 0 : beat === 1); r.show('mist.veil', false);
    r.lamp(0, 0.05 + 0.2 * open); r.lamp(1, WIN_ON.filter((a) => s > a && s < 13.7).length * 0.012); r.lamp(2, burn ? 0.36 + 0.14 * flick : 0);

    ['front0', 'front1', 'front2', 'front3'].forEach((n, i) => r.move(n, 2.4 * wave(time, 1, i * 0.21), 1.2 * wave(time, 2, i * 0.37), 0)); for (let i = 0; i < 4; i++) r.move(`sky${i}`, 22 * wave(time, 1, i * 0.27), 0); for (let i = 0; i < 6; i++) r.move(`deep${i}`, 30 * wave(time, 1, i * 0.17), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.3), 0);
  },
  audio: { root: 'E3', scale: 'lydian', space: 0.7, layers: [{ type: 'shimmer', gain: 0.24 }, { type: 'pad', gain: 0.2, tone: 0.45 }, { type: 'breeze', gain: 0.25 }], events: [
    { type: 'coin', gain: 0.25, at: [1.8 / LOOP, 2.3 / LOOP, 2.8 / LOOP, 14.3 / LOOP] }, { type: 'whoosh', gain: 0.35, at: 4.2 / LOOP }, { type: 'sigh', gain: 0.2, at: 5.6 / LOOP }, { type: 'sparkle', gain: 0.2, at: 7.4 / LOOP }, { type: 'creak', gain: 0.18, at: 8.5 / LOOP }, { type: 'whoosh', gain: 0.4, at: 10.26 / LOOP }, { type: 'bell', gain: 0.14, at: [10.95 / LOOP, 11.45 / LOOP] }, { type: 'chime', gain: 0.3, at: 12.6 / LOOP },
  ] },
});
/** When each window lights up. */
const WIN_ON = [11.9, 11.1, 11.5, 10.95, 11.3, 11.7] as const;
