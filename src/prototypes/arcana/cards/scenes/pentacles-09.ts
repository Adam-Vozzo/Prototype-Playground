/**
 * Nine of Pentacles. A lady alone in her vineyard. Her right hand lies on her coins; she lifts it, reaches
 * across and strokes the breast of the hooded falcon on her glove. It leans into her hand, throws its wings
 * wide, folds them, and her hand goes back to where it lay. At her feet a snail takes its time.
 * Kept from Smith's card: the yellow robe strewn with red flowers and its long train, wine collar and sleeve
 * linings, red bonnet over dark curls, buff gauntlet, the hooded bird with its plume, nine coins among the vines,
 * dark grapes, two round trees, the house on the red hills, the yellow sky.
 */
import { curve, facet, type Clay, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { falcon, moveFalcon, moveSnail, snail } from '../../models/creatures';
import { cloud } from '../../models/nature';
import { look, offer, person, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { grapes, leaf, roundTree, SHAPE, shift, spot as grow, stem, tip } from '../../models/plants';
import { pentacle } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 96, H = 366, LEAN = 3;
const CREAM = 0xfbeca0, STRAW = 0xdfbd68, LILAC = 0xd9cad2, PEN = 0x5a3a30, ROSE = 0xd6402e, DEW = 0xb4cfc6, WINE = 0x9a2438, DEEP = 0x641528, BUFF = 0xeec878;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = (x: number, y: number, z: number) => onCard(x, y, z, H, LEAN);
const line = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };

/** `facet`, with each corner worked out only once. */
const folds = (f: (u: number, v: number) => V3, nu: number, nv: number) => { const m = new Map<number, V3>(); return facet((u, v) => { const n = Math.round(u * nu) * 1000 + Math.round(v * nv); let p = m.get(n); if (!p) m.set(n, (p = f(u, v))); return p; }, nu, nv); };

// ---- the path, and the red hills beyond the vines
const FLOOR = at(0, 23, 34)[1], BACK = -34;
const path = (x: number, z: number) => lerp(FLOOR, at(0, 38, -60)[1], smooth(20, -60, z)) + 1.2 * (noise(x / 40, z / 24) - 0.5);
const RIDGE = [[-900, 232], [-420, 244], [-210, 236], [-104, 233], [-84, 240], [-58, 236], [-30, 238], [40, 236], [70, 233], [86, 239], [104, 236], [190, 248], [300, 238], [520, 246], [900, 234]] as const;

// ---- the vines
type Greens = readonly [number, number, number];
const VINE: Greens = [0xb4c06a, 0x7f9a56, 0x4d7050], EDGE = 0x1c2b29;
/** How far the hedge stands out at a spot of the card, and where its top is. */
const bulge = (x: number, y: number) => BACK + 9 * Math.sin(x / 19 + 1.3 * Math.sin(y / 31)) * Math.sin(y / 23 + x / 57) + 5 * (noise(x / 16, y / 16) - 0.5);
const crest = (x: number) => 219 + 9 * Math.sin(x / 17) + 7 * Math.sin(x / 41 + 2);
const VINE_LEAF = [[0, 0.1], [0.1, -0.02], [0.26, -0.1], [0.46, -0.04], [0.55, 0.14], [0.42, 0.32], [0.62, 0.42], [0.55, 0.62], [0.33, 0.66], [0.27, 0.84], [0.11, 0.98], [0, 1.04]] as const;
/** One lobed leaf, dark round the edge, with veins that lie on it as it folds and droops. */
function vine(c: Clay, p: V3, t: V3, m: V3, s: number, col: number, i: number, plain = false): void {
  const f = shift(tip(grow(p, t, m), 14 + 12 * hash(i, 5)), 0, -s * 0.42, s * 0.1), vein = mix(col, EDGE, 0.45), w = 0.018;
  leaf(c, f, plain ? SHAPE.vine : VINE_LEAF, s, col, { edge: EDGE, line: s * 0.036, fold: 0.18, droop: 0.2 });
  if (plain) return;
  const on = (x: number, y: number): V3 => { const z = 0.6 - 0.18 * Math.abs(x) * s - 0.2 * s * y * Math.abs(y); return [0, 1, 2].map((q) => f.o[q] + f.x[q] * x * s + f.y[q] * y * s + f.z[q] * z) as unknown as V3; };
  for (const [X, Y] of [[0, 0.86], [0.42, 0.5], [-0.42, 0.5], [0.38, 0.08], [-0.38, 0.08]] as const) { const l = Math.hypot(X, Y - 0.1), nx = (Y - 0.1) / l, ny = -X / l, P = (q: number, e: number): V3 => on(X * q + nx * e, 0.1 + (Y - 0.1) * q + ny * e); for (const [q0, q1] of [[0, 0.5], [0.5, 1]] as const) kite(c, P(q0, w * (1.1 - q0 * 0.7)), P(q0, -w * (1.1 - q0 * 0.7)), P(q1, w * (1.1 - q1 * 0.7)), P(q1, -w * (1.1 - q1 * 0.7)), vein); }
}

// ---- the coins, the first one under her hand
const COINS = ([[-68, 144], [-89, 113], [-54, 111], [-74, 82], [-89, 50.5], [-54, 51], [46, 84.6], [76, 100], [77.5, 62]] as const).map(([x, y], i) => at(x, y, i === 6 ? 8 : -10));
const R = 15.8;

// ---- the robe, drawn on the card: how far it reaches to either side at each height, and how round it is
const SIDE = [[-257, -9, 11, 6], [-249, -22, 25, 16], [-239, -30, 36, 22], [-222, -33, 35, 26], [-204, -32, 31, 26], [-180, -33, 28, 23.5], [-150, -36, 25, 22], [-120, -39, 24, 22], [-100, -40.5, 25, 23], [-80, -42, 31, 25], [-62, -43.5, 43, 27], [-48, -44.5, 60, 29], [-38, -45.5, 80, 31], [-31, -46, 98, 32], [-25, -46, 107, 33]] as const;
const ROWS = 20, rowY = (v: number) => lerp(257, 25, 1 - (1 - v) ** 1.3);
/** The same outline, read off at the rows of the cloth, so that what lies on it lies on it. */
const CUT = ([1, 2, 3] as const).map((i) => Array.from({ length: ROWS + 1 }, (_, j) => [-rowY(j / ROWS), line(SIDE.map((s) => [s[0], s[i]] as const), -rowY(j / ROWS))] as const));
const side = (Y: number, i: 1 | 2 | 3) => line(CUT[i - 1], -Y);
const PLEATS = 44, DEPTH = (Y: number) => 0.3 + 3.4 * ((257 - Y) / 232) ** 2 + 0.6 * ((257 - Y) / 232), BLUFF = (Y: number) => lerp(1, 0.42, smooth(95, 48, Y));
/** On the robe: `a` round it (0 = front, + to her left), at height Y of the card, `off` in front of the cloth. */
const robe = (a: number, Y: number, off = 0): V3 => {
  const L = side(Y, 1), Q = side(Y, 2), i = ((a / (2 * Math.PI)) * PLEATS + PLEATS * 2) % PLEATS, j = Math.floor(i), k = (q: number) => (q % 2 ? 1 : -1) * (0.35 + 0.65 * hash(q % PLEATS, 3)), f = lerp(k(j), k(j + 1), i - j) * DEPTH(Y) * (1 - 0.65 * smooth(0.95, 1.4, a) * smooth(90, 50, Y)) + off, C = Math.cos(a);
  const wavy = 1.5 * (1 + Math.sin(a * 6 + 1)), [x, y, z] = at((L + Q) / 2 + Math.sin(a) * ((Q - L) / 2 + f), Y + wavy * smooth(36, 25, Y), Math.sign(C) * Math.abs(C) ** BLUFF(Y) * (side(Y, 3) + f));
  // The path rises behind her: on her right the hem goes up with it, or the earth would bite a corner out of it.
  return Y > 36 || a > -0.6 ? [x, y, z] : [x, lerp(y, Math.max(y, path(x, z) + 1.4 + wavy), smooth(36, 25, Y) * smooth(-0.6, -1, a) * smooth(-3.1, -2.6, a)), z];
};
/** Just over the tops of the folds, at a spot of the card. */
const front = (X: number, Y: number): V3 => { const L = side(Y, 1), Q = side(Y, 2), S = Math.max(-0.97, Math.min(0.97, (X - (L + Q) / 2) / ((Q - L) / 2))); return at(X, Y, Math.sqrt(1 - S * S) ** BLUFF(Y) * (side(Y, 3) + DEPTH(Y) + 1)); };
/** A stroke of the pen laid on cloth: `S(across, along)`, thin at both ends. */
const pen = (c: Clay, S: (w: number, t: number) => V3, n: number, w = 0.8): void => { const q = (t: number) => w * Math.min(1, 0.25 + 5 * t, 0.25 + 5 * (1 - t)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; kite(c, S(-q(a), a), S(q(a), a), S(-q(b), b), S(q(b), b), PEN); } };
/** One printed flower: a red ring with a grey heart, a stalk, two leaves. `P` lays a flat drawing on the cloth. */
function flower(c: Clay, P: (x: number, y: number) => V3, s = 1): void {
  const n = 10, q = (i: number, r: number) => P(Math.sin((i / n) * 6.2832) * r * s, (Math.cos((i / n) * 6.2832) * r + 2.4) * s), k = (a: V3, b: V3, d: V3, e: V3, col: number) => kite(c, a, b, d, e, col);
  for (let i = 0; i < n; i++) { k(q(i, 2), q(i + 1, 2), q(i, 4), q(i + 1, 4), ROSE); if (i % 2) k(P(0, 2.4 * s), q(i + 1, 2.1), q(i - 1, 2.1), q(i, 2.1), DEW); }
  k(P(-0.65 * s, -7.4 * s), P(0.65 * s, -7.4 * s), P(-0.65 * s, -1.2 * s), P(0.65 * s, -1.2 * s), ROSE);
  for (const e of [1, -1]) k(P(0, -7.2 * s), P(e * 2.4 * s, -7 * s), P(e * 1.6 * s, -4.6 * s), P(e * 4.4 * s, -3.6 * s), ROSE);
}
/** Where they are on the card: x, y, and how far the stalk leans. */
const SPRIGS = [[8, 224, 0], [-13.5, 209, 0], [-23.5, 190, 0], [2.5, 190, 0], [-12.5, 173, 0], [-23.5, 157, 0], [-19, 143, 0], [2, 154, 0], [-3.5, 125, 0], [-24, 112, 0], [-36, 104, 0], [1.6, 98, 0], [17, 100, 4], [-21.5, 76, 0], [-37, 70, 0], [10, 63, 12], [31, 66, 26], [24.5, 47.5, 20], [51, 49, 40], [-23.5, 43, 0], [-5, 46, 6], [-37.5, 40, 0], [34, 33, 28], [58, 33, 40], [77, 36, 48], [92, 28, 54]] as const;
/** The cloth in broad bands, round the front from her right to her left. */
const BANDS = [[-1.75, STRAW], [-1.12, LILAC], [-0.84, CREAM], [-0.62, STRAW], [-0.44, CREAM], [0.02, STRAW], [0.2, LILAC], [0.36, CREAM], [0.72, STRAW], [0.96, CREAM], [1.3, STRAW], [1.75, CREAM]] as const;
/** Long strokes of the pen down the folds: where round it, from and to which height, and how it wanders. */
const STROKES = [[-0.95, 196, 60, -0.05], [-0.78, 150, 42, 0.06], [-0.3, 128, 74, 0.05], [0.0, 172, 64, 0.03], [0.24, 78, 30, -0.05], [0.5, 206, 116, 0.04], [0.52, 98, 44, 0.04], [0.78, 100, 27, 0.05], [1.02, 226, 150, -0.04], [1.08, 66, 26, 0.04], [1.32, 58, 27, 0]] as const;

// ---- the lady
const SIZE = 2.38, FEET = at(-4, 25, 0), GLOVE = at(50, 256, 24), STROKE = 4;
/** `s` carries her right hand from the coin (0) to the breast of the bird (1), `rub` strokes, `turn`, `nod`, `tilt` her head, `lift` the glove. */
const act = (s: number, rub: number, turn: number, nod: number, tilt: number, lift: number, away = 0): [Pose, Place, V3] => {
  const place: Place = { at: FEET, scale: SIZE, sex: 'woman' }, g = mixV(GLOVE, at(47, 253, 30), s), glove: V3 = [g[0] + 6 * away, g[1] + 5 * lift, g[2]];
  let p: Pose = { hips: [0, -4, 0], body: [1 - 2 * away, 2 + 7 * s, -1.5 + 3.4 * away], head: [4 + nod, turn, tilt] };
  const rest = at(-66, 163.5, -2), over = at(-26, 214, 58), there = at(33, 274, 40), hand = mixV(mixV(rest, over, s), mixV(over, there, s), s);
  p = offer(p, place, 'handR', [hand[0] - 0.5 * rub, hand[1] + rub, hand[2]], { fingers: s < 0.5 ? [lerp(-0.92, 0.3, s * 2), lerp(-0.25, 0.7, s * 2), 0.25] : [lerp(0.3, 0.75, s * 2 - 1), lerp(0.7, 0.62, s * 2 - 1), lerp(0.25, -0.15, s * 2 - 1)], palm: mixV([0, -1, 0.1], [0.5, -0.3, -0.8], s), bend: mixV([-1, -0.2, -0.3], [-0.5, -1, 0.35], s) });
  p = offer(p, place, 'handL', glove, { fingers: [-0.94, -0.12, 0.34], palm: [-0.1, -0.86, -0.5], bend: [0.5, -1, 0.1] });
  return [p, place, glove];
};
const REST = [0, 0, 15, 0, -4, 0] as const;
const [POSE, PLACE, HELD] = act(...REST), ELBOW = spot(POSE, PLACE, 'foreL')[1];

/** The two ends of her right forearm inside its sleeve: now, and at each step of the way. */
const forearm = (p: Pose) => [spot(p, PLACE, 'foreR', [0, 1, 0]), spot(p, PLACE, 'foreR', [0, -14, 0])] as const, FOREARM = Array.from({ length: STROKE + 1 }, (_, n) => forearm(act(n / STROKE, 0, 15, 0, -4, 0)[0]));
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, across = (v: V3, t: V3): V3 => { const d = v[0] * t[0] + v[1] * t[1] + v[2] * t[2]; return unit([v[0] - t[0] * d, v[1] - t[1] * d, v[2] - t[2] * d]); };
/**
 * Her right sleeve at one step of the way: it lies on the whole arm, turns with it at the elbow and hangs straight down from it, whichever way that points,
 * so that the hand always comes out at the top of its mouth.
 * `v` neck → wrist, `g` top → foot of it, `s` front or back.
 */
const sleeve = (step: number) => {
  const [p, o] = act(step / STROKE, 0, 15, 0, -4, 0), K = [spot(p, o, 'body', [-5.5, 34, -0.5]), spot(p, o, 'body', [lerp(-12, -9.6, step / STROKE), lerp(28.6, 27.4, step / STROKE), 0]), ...FOREARM[step]] as const;
  const C = (v: number): V3 => { const q = clamp(v) * 3, i = Math.min(2, Math.floor(q)), t = q - i, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(3, i + 2)]; if (i > 1) return mixV(b, c, t); return [0, 1, 2].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)) as unknown as V3; };
  // Which way the upper arm and the forearm point (U, W) and head on the level (h0, h1). A forearm that hangs heads nowhere: it takes the whole arm's way.
  const way = (i: number) => unit([0, 1, 2].map((n) => K[i + 1][n] - K[i][n]) as unknown as V3), U = way(1), W = way(2), all = unit([K[3][0] - K[1][0], 0, K[3][2] - K[1][2]]), w = clamp(Math.hypot(W[0], W[2]) * 3), f = mixV(all, unit([W[0], 0, W[2]]), w);
  const h0 = Math.atan2(U[2], U[0]), h1 = Math.atan2(f[2], f[0]), turn = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)), out = Math.cos(h1) < 0 ? -1 : 1, up = across([0, 1, 0], U), top = across([0.15 * Math.cos(h0), 1, 0.15 * Math.sin(h0)], W);
  // Inside a sharply bent elbow the cloth is tucked in, or the two halves of the sleeve would run through each other.
  const tuck = 0.9 * smooth(1.2, 2, Math.abs(turn)), drop = (v: number) => line([[0, 104], [0.34, 112], [0.64, 106], [0.84, 74], [1, 46]], v), R = (v: number) => line([[0, 12.4], [0.34, 11.3], [0.667, 10], [1, 8]], v);
  return { out, drop, P: (v: number, g: number, s: number, off = 0): V3 => {
    const q = Math.max(0, (g - 0.2) / 0.8), r = R(v), a = Math.min(1, g / 0.2) * (Math.PI / 2), bend = smooth(0.58, 0.76, v), h = h0 + turn * bend, n = unit(mixV(up, top, bend)), c = r * Math.cos(a);
    const w = (s < 0 ? 1 - tuck * smooth(0, 0.12, q) * smooth(1, 0.8, v) : 1) * r * Math.sin(a) * lerp(1, 0.4, q) * Math.sqrt(Math.max(0, 1 - q ** 8)) + 2.1 * q * Math.sin(v * 23 + q * 3 + 1) + off, A = C(v), B = C(v - (0.3 * q + 0.35 * s * q * (1 - q)) * v);
    return [B[0] - Math.sin(h) * out * s * w + n[0] * c, A[1] + n[1] * c - q * drop(v), B[2] + Math.cos(h) * out * s * w + n[2] * c];
  } };
};
/** Folds that fall in nested bows from the shoulder: which one a spot of the sleeve belongs to. */
const bow = (v: number, g: number) => v * 9 - 2.6 * g * g + 0.4;
const cloth = (i: number) => { const q = hash(i, 17); return q < 0.34 ? STRAW : q < 0.46 ? LILAC : CREAM; };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xfbe9a4], [0.02, 0xf9e07a], [0.25, 0xf5d358], [0.6, 0xecbd48], [1, 0xd9a044]] });
    k.light({ dir: [-0.42, 0.74, 0.68], tones: 'day', ink: 0.55, area: { r: 240, at: [0, 140, 0] }, fog: { color: 0xf9e07a, near: 1000, far: 2800, max: 0.35 } });
    k.world({ eye: [0, 176, 560], at: [0, 176, 0], fit: [238, 345], yaw: 36, pitch: [-6, 30] });

    k.land({ rect: [-900, -340, 900, 340], cell: 10, texel: 1, height: path, color: (x, z) => { const n = noise(x / 90 + 5, z / 16); return n > 0.68 ? 0xe2c470 : n > 0.3 ? 0xd4b25e : 0xc39c50; } });
    for (const [i, [z, dy, col]] of ([[-700, 0, 0x9a5450], [-560, -9, 0x7c3f44]] as const).entries()) k.land({ rect: [-1700, z - 60, 1700, z + 130], cell: 14, texel: 1.8, shade: 0.8, height: (x, q) => at(0, line(RIDGE, (x * 760) / (760 - z) + i * 34) + dy + 3 * noise(x / 40, i), z)[1] - Math.max(0, z - q) * 0.9 - 30 * smooth(0, 130, q - z), color: (x, q) => (noise(x / 70, q / 40) > 0.58 ? mix(col, 0xd88a5c, 0.25) : col) });
    // The foot of the hills behind the hedge: the trees stand on it. Seen only from above.
    const low = at(0, 150, -60)[1], mid = at(0, 213, -230)[1], far = (x: number) => at(0, line(RIDGE, (x * 760) / 1320 + 34) - 9, -560)[1] - 23;
    k.land({ rect: [-1500, -470, 1500, -60], cell: 26, texel: 1.8, shade: 0.8, height: (x, z) => (z > -230 ? lerp(low, mid, smooth(-60, -215, z)) : lerp(mid, far(x), clamp((-230 - z) / 200))) + 3 * (noise(x / 60, z / 50) - 0.5) * clamp((z + 430) / 60), color: (x, z) => (noise(x / 70, z / 40) > 0.58 ? mix(0x7c3f44, 0xd88a5c, 0.25) : 0x7c3f44) });
    // The castle on the hill at the right.
    k.clay('castle', { at: at(98, 232, -540), res: 0.6, ink: 'soft' }, (c) => {
      for (const [x, z, r, h, top] of [[-9, 6, 6.5, 30, 15], [9, -2, 9, 40, 20], [24, 4, 6, 27, 14]] as const) c.at([x, 0, z], [0, 20, 0], () => { c.plate([[-10, r, r], [h, r * 0.92, r * 0.92]], 0xe6cf96, { n: 8 }); c.plate([[h - 1, r * 1.2, r * 1.2], [h + top, 0.4, 0.4]], 0xc43a34, { n: 8 }); c.tint(() => c.box(0, h * 0.62, r, 2.4, 5, 5, 0, 0x5a3a3c)); });
      c.box(2, 8, 2, 40, 24, 10, 0, 0xd8bc80);
    });
    ([[-81, 238, 62, 36, 2], [85.5, 240, 62, 33, 5], [-172, 236, 56, 34, 7], [176, 238, 60, 36, 9], [-268, 238, 52, 34, 4], [262, 238, 56, 34, 8]] as const).forEach(([X, Y, h, w, seed], i) => { const p = at(X, Y - 26, -230); roundTree(k, `tree${i}`, { at: p, h: (h + 24) * 1.3, w: w * 1.3, trunk: 0.47, seed, greens: [0xaebb62, 0x8a9f52, 0x5f7d4a, 0x3a4c38], wind: 0.6 }); });

    // The vineyard: a wall of leaves on its poles, dark inside, bunches of dark grapes.
    const reachX = 312, res = 1;
    k.clay('dark', { group: 'vine', res: 0.8 }, (c) => { for (let i = -11; i < 11; i++) { const X0 = i * 30, X1 = X0 + 30.4, [A, B] = [X0, X1].map((X) => crest(X) - 12); for (let j = 0; j < 5; j++) { const y = (q: number, T: number) => lerp(26, T, q / 5); kite(c, at(X0, y(j, A), BACK - 9), at(X1, y(j, B), BACK - 9), at(X0, y(j + 1, A), BACK - 9), at(X1, y(j + 1, B), BACK - 9), 0x20302b); } } });
    k.clay('poles', { group: 'vine', res: 1 }, (c) => { for (let i = -5; i <= 5; i++) { const X = i * 62 - 20; stem(c, [at(X, 24, BACK - 14), at(X + 1, 236, BACK - 14)], [2.4, 2], 0x7d5a3c, { n: 5, steps: 3 }); } for (let i = -5; i < 5; i++) { const X = i * 62 - 20; stem(c, Array.from({ length: 6 }, (_, j) => at(X + (j / 5) * 62, 226 + 13 * Math.sin((j / 5) * Math.PI), BACK - 14)), [1.2, 1.2], 0x6f6a44, { n: 4, steps: 2 }); } });
    const leaves: [number, number, number][] = [];
    for (let j = 13; j >= 0; j--) for (let i = -21; i < 21; i++) { const X = (i + (j % 2) * 0.5 + 0.7 * (hash(i, j, 4) - 0.5)) * 16.6, Y = 31 + (j + 0.7 * (hash(j, i, 6) - 0.5)) * 15, hid = X > side(Y, 1) + 14 && X < side(Y, 2) - 12 && Y < 232; if (Y < crest(X) && Math.abs(X) < reachX && !hid) leaves.push([X, Y, i * 31 + j]); }
    for (const half of [0, 1]) k.clay(`vine${half}`, { group: 'vine', res, turn: -0.35, shade: 0.75, back: false, wave: { from: [0, 0, 0], along: [90, 60, 0], amp: [0.9, 1.1, 1.4], cycles: 3, waves: 0.8, phase: half * 0.4 } }, (c) => leaves.forEach(([X, Y, i], n) => { if (n % 2 !== half) return; const v = hash(i, 3) * 0.86 + 0.16 * (Y / 220), rim = smooth(26, 6, crest(X) - Y); vine(c, at(X, Y, bulge(X, Y) + 5 * hash(i, 8)), [1.5 * (hash(i, 1) - 0.5) + rim * (hash(i, 2) - 0.5) * 2, -1 + rim * 1.5 * hash(i, 9), 0], [0.7 * (hash(i, 11) - 0.5), 0.2 + 0.3 * hash(i, 12), 1], 17 + 9 * hash(i, 13), VINE[v > 0.74 ? 0 : v > 0.36 ? 1 : 2], i, Math.abs(X) > 112); }));
    k.clay('grapes', { group: 'grapes', res: 1, turn: -0.2 }, (c) => { for (const [i, [X, Y, s]] of ([[-71, 199, 30], [-99, 172, 24], [-101, 100, 26], [-34, 205, 20], [86, 214, 32], [89, 178, 34], [54, 150, 34], [99, 98, 28], [93, 50, 26], [64, 206, 22], [-70, 60, 20], [-150, 190, 34], [-130, 120, 32], [-196, 150, 34], [-170, 80, 30], [140, 196, 34], [150, 120, 32], [196, 170, 34], [214, 90, 30], [-250, 190, 34], [262, 190, 34]] as const).entries()) grapes(c, grow(at(X, Y, bulge(X, Y - 14) + 13)), s, i % 3 ? 0x86283c : 0x6c2440); });
    // Shoots that curl over the top.
    k.clay('curls', { group: 'curls', res: 1.2, ink: false }, (c) => { for (const [X, Y, e, q] of [[-96, 226, 1, 1], [-52, 230, -1, 0.9], [58, 226, 1, 1], [96, 224, -1, 1.1], [-34, 222, 1, 0.7], [-140, 228, 1, 1], [150, 230, -1, 1]] as const) c.tube(Array.from({ length: 12 }, (_, i) => { const a = i * 0.62, r = 8 * q * (1 - i / 13); return at(X + e * (4 + Math.sin(a) * r), Y + 4 + i * 0.5 - Math.cos(a) * r + 6 * q, BACK + 4); }), [1.1, 1, 0.7], 0x4f6a3c); });

    // On the path: tufts at the foot of the vines, a fallen leaf or two, a few stones.
    k.clay('tufts', { group: 'tufts', res: 1, back: false }, (c) => { for (let i = 0; i < 46; i++) { const x = (hash(i, 1) - 0.5) * 620, z = BACK + 4 + 16 * hash(i, 2), y = path(x, z); for (let j = 0; j < 4; j++) leaf(c, grow([x + (j - 1.5) * 2.6, y - 1, z + (j % 2) * 2], [(j - 1.5) * 0.45, 1, 0.1], [0, 0.2, 1]), SHAPE.slim, 9 + 8 * hash(i, j + 3), VINE[(i + j) % 3], { wide: 1.3 }); } });
    k.clay('fallen', { group: 'fallen', res: 1, back: false }, (c) => { for (const [x, z, a, s] of [[34, 62, 0.4, 13], [-24, 104, 2.2, 12], [78, 96, 4, 14], [-112, 70, 5, 13], [120, 58, 1.2, 12], [-150, 120, 3, 14], [30, 150, 5.4, 13]] as const) leaf(c, grow([x, path(x, z) + 1.2, z], [Math.sin(a), 0.12, Math.cos(a)], [0, 1, 0.1]), SHAPE.vine, s, [0xc98a3c, 0xa8a04c, 0xb8643a][Math.round(a) % 3], { edge: 0x6a4a34, line: 0.7, fold: 0.3 }); });
    k.clay('stones', { group: 'stones', res: 1.4 }, (c) => { for (let i = 0; i < 13; i++) { const x = (hash(i, 51) - 0.5) * 330, z = 46 + 130 * hash(i, 52), r = 1.4 + 2.2 * hash(i, 53); c.ball(x, path(x, z) + r * 0.2, z, [r * 1.5, r * 0.8, r * 1.1], i % 2 ? 0xb9a07a : 0x97805f); } });

    COINS.forEach((p, i) => { if (i) k.copy(`c${i}`, 'c0', { at: p, rot: [0, 0, ((i * 37) % 17) - 8], group: `c${i}` }); else pentacle(k, 'c0', { at: p, r: R, group: 'c0' }); });
    snail(k, 'snail', { at: [at(-68, 9.5, 70)[0], path(0, 70) + 0.4, 70], scale: 0.78 });

    person(k, 'm', POSE, {
      ...PLACE, age: 'young', skin: SKIN.fair, face: { mood: 'glad', gaze: true, brow: 0x3a2226, lips: 0xb84a48 }, hair: { style: 'none', color: 0x3a2226 },
      top: { color: CREAM, sleeves: 'tight', neck: 'round' }, legs: { color: CREAM, shoe: 'none' }, hands: { L: 'fist', R: 'open' }, apart: ['L', 'R'],
    });
    // The robe itself, folds drawn with the pen, then its flowers.
    const fold = { from: at(0, 210, 0), along: [0, -190, 0] as V3, amp: [1.8, 0, 1.6] as V3, cycles: 2, waves: 0.7 };
    k.clay('robe', { group: 'm', res: 1.1, turn: 0.25, wave: fold }, (c) => c.sheet(folds((u, v) => robe((u - 0.5) * 2 * Math.PI, rowY(v)), PLEATS, ROWS), 1.3, (u, _v, s) => {
      if (s > 0) return DEEP;
      const i = Math.min(PLEATS - 1, Math.floor(u * PLEATS)), a = ((i + 0.5) / PLEATS - 0.5) * 2 * Math.PI; let col: number = CREAM; for (const [A, q] of BANDS) if (a > A) col = q;
      return Math.abs(a) > 1.9 ? cloth(i) : col;
    }));
    k.clay('sprigs', { group: 'm', res: 2, turn: 0.25, shadow: false, wave: fold }, (c) => {
      for (const [A, y1, y0, wind] of STROKES) pen(c, (w, t) => { const Y = lerp(y0, y1, t), a = A + wind * Math.sin(Y / 21); return robe(a + (w * (Y < 70 ? 2.7 : 2)) / ((side(Y, 2) - side(Y, 1)) * Math.max(0.4, Math.cos(a))), Y, 1.5); }, 12);
      for (const [X, Y, lean] of SPRIGS) { const s = Math.sin((lean * Math.PI) / 180), e = Math.cos((lean * Math.PI) / 180); flower(c, (x, y) => front(X + x * e - y * s, Y + x * s + y * e), 1.02); } });
    // Wine collar in a deep V, and what shows inside it: skin, a blue hem, a dark bodice.
    const V: readonly (readonly [number, number, number, number, number, number])[] = [[-17, 260, -6, -8, 261, -4], [-25.5, 251, 11, -15, 255, 10], [-26.5, 243, 21, -18.5, 244, 23], [-16.5, 219, 31, -15.6, 230.5, 30], [3, 236, 29, -4, 243.5, 26], [27, 246.5, 19, 7, 253.5, 15], [22, 256, 1, 9.5, 261, -3]];
    const cut = (u: number, e: number): V3 => { const q = clamp(u) * 6, i = Math.min(5, Math.floor(q)), n = (j: number) => lerp(V[i][j], V[i + 1][j], q - i); return at(lerp(n(0), n(3), e), lerp(n(1), n(4), e), lerp(n(2), n(5), e) + 2 * Math.sin(e * Math.PI)); };
    k.clay('bodice', { group: 'm', res: 1.8, shadow: false }, (c) => { const rows = [[258, -9, 9, 8.5], [252, -14.5, 6, 16.5], [247.6, -17.4, 1, 21.4], [246.4, -17.8, -0.4, 22.4], [243, -18.4, -4.6, 24], [241.8, -18.2, -5.8, 24.6], [236, -17.2, -11, 26.8], [229, -15.8, -15.4, 28.6]] as const; for (let i = 0; i < 7; i++) { const [y0, a0, b0, z0] = rows[i], [y1, a1, b1, z1] = rows[i + 1]; kite(c, at(a1, y1, z1), at(b1, y1, z1), at(a0, y0, z0), at(b0, y0, z0), [SKIN.fair, SKIN.fair, 0xf4f0e0, 0x8ec6d8, 0xf4f0e0, 0x33232e, 0x33232e][i]); } });
    k.clay('collar', { group: 'm.collar', res: 1.8, turn: 0.2 }, (c) => c.sheet(folds((u, v) => cut(u, v), 12, 3), 1.6, WINE));
    // Her right sleeve, one drawing for each step of the way to the bird.
    for (let n = 0; n <= STROKE; n++) {
      const { P, drop, out } = sleeve(n);
      k.clay(`sleeve${n}`, { group: 'm.armR', res: 0.75, turn: 0.25 }, (c) => {
        for (const s of [1, -1]) c.sheet(folds((v, g) => P(v, g, s), 12, 8), 1, (v, g, b) => {
          if (b * s * out > 0) return v > 0.9 ? WINE : DEEP;
          return v > lerp(0.96, 0.925, smooth(0.14, 0.3, g)) ? WINE : g < (n ? 0.15 : 0.28) && v > 0.55 ? CREAM : cloth(Math.floor(bow(v, g)) + 60);
        });
        for (let i = 1; i < 9; i++) { const g0 = 0.24 + 0.1 * hash(i, 41), g1 = 0.98 - 0.35 * hash(i, 43), V = (g: number) => (i - 0.4 + 2.6 * g * g) / 9; if (V(g0) < 0.93) pen(c, (w, t) => { const g = lerp(g1, g0, t), v = V(g); return v > 0.93 ? P(0.93, Math.min(g, 0.3), 1, 0) : P(v + (w * out) / 95, g, 1, 1.2); }, 8); }
        for (const [v, h] of [[0.4, 0.2], [0.62, 0.3], [0.8, 0.24], [0.5, 0.5], [0.74, 0.56], [0.56, 0.78]] as const) if (n || v < 0.79) flower(c, (x, y) => { const e = 0.02; const A = P(v - e, h, 1), B = P(v + e, h, 1), len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / (2 * e); return P(v + (x * out) / len, h - y / drop(v), 1, 1.3); }, 0.9);
      });
    }
    k.clay('armL', { parent: 'm.armL', group: 'm', res: 2, soft: 0.6 }, (c) => c.plate([[-21.5, 3.6, 4], [-12, 4, 4.4], [-2, 4.2, 4.5], [3.4, 2.4, 3]], (x, _y, z) => (Math.floor(Math.atan2(x, z) * 1.6 + 9) % 3 ? CREAM : STRAW), { n: 8 }));

    // The left one is a bag that hangs from her raised arm. Its mouth is one long opening: the upper end closes over the arm under the gauntlet, the rest hangs open below it and shows the lining.
    // Row by row: Y, its two sides, then in depth its front, its ridge and its back.
    const EL = [[-247, 16, 29, 21, 15, 12], [-240, 15, 41, 25, 10, -2], [-234, 16, 47.5, 27, 9, -4], [-226, 18, 50.5, 29, 10, -5], [-216, 21, 51, 30, 12, -4], [-200, 24, 50.5, 29, 14, -1], [-180, 22, 49.5, 28, 15, 2], [-150, 19, 45.5, 26, 15, 4], [-120, 18, 37.5, 24, 15, 6], [-95, 23, 28, 20, 15, 10]] as const, el = (Y: number, i: 1 | 2 | 3 | 4 | 5) => line(EL.map((e) => [e[0], e[i]] as const), -Y);
    const bag = (a: number, Y: number, off = 0): V3 => {
      const L = el(Y, 1), Q = el(Y, 2), C = Math.cos(a), c = (side(Y, 1) + side(Y, 2)) / 2, w = (side(Y, 2) - side(Y, 1)) / 2 + 2.5, d = side(Y, 3) + 2.5, m = a < 0 ? 15 : el(Y, 4); let X = (L + Q) / 2 + Math.sin(a) * ((Q - L) / 2 + off), z = m + C * (Math.abs(el(Y, C > 0 ? 3 : 5) - m) + off);
      // Next to her body it lies against the robe, so that inside there is lining and nothing else.
      const r = Math.hypot((X - c) / w, z / d), q = lerp(1, 1 / r, smooth(-1.2, -1.7, a) * smooth(234, 228, Y)); if (r < 1 && a < -1.2) { X = c + (X - c) * q; z *= q; }
      return at(X, Y, z);
    }, ahead = (X: number, Y: number, off: number) => { const L = el(Y, 1), Q = el(Y, 2); return bag(Math.asin(Math.max(-0.98, Math.min(0.98, (X - (L + Q) / 2) / ((Q - L) / 2)))), Y, off); };
    // The rim of the mouth, from its foot up the front, over the arm and down behind it: angle round the bag, height.
    const RIM = [[0.55, 151], [0.05, 155.5], [-0.25, 164], [-0.38, 180], [-0.36, 195], [-0.2, 206], [0.08, 215], [0.4, 224], [0.85, 231.5], [1.5, 235.5], [2.15, 232], [2.5, 222], [2.5, 210], [2.2, 200], [1.75, 190], [1.35, 178], [1.12, 166], [0.95, 156], [0.55, 151]] as const;
    const rim = Array.from({ length: 55 }, (_, i) => curve(RIM.map(([a, Y]) => [a, Y, 0] as const), i / 3)), open = (a: number, Y: number) => { let on = false; for (let i = 0; i < 54; i++) { const [p, q] = [rim[i], rim[i + 1]]; if (p[1] > Y !== q[1] > Y && a < p[0] + ((Y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])) on = !on; } return on; };
    k.clay('bag', { group: 'm.bag', res: 1, turn: 0.25 }, (c) => {
      c.sheet(folds((u, v) => bag((u - 0.5) * 2 * Math.PI, lerp(247, 95, v)), 20, 14), 1, (u, v, s) => {
        const Y = lerp(247, 95, v), a = (u - 0.5) * 2 * Math.PI; if (open(a, Y)) return -1;
        if (s > 0) return Math.abs(((u * 11) % 1) - 0.5) < 0.09 ? WINE : 0xc23a4c;
        return cloth(Math.floor(5 * smooth(-1.5, 1.4, a) + 1.7 * smooth(205, 250, Y) + 1.4 * smooth(150, 96, Y)) + 81);
      });
      for (const [i, j, col] of [[0, 30, PEN], [30, 54, 0x8fc6b4]] as const) c.tube(rim.slice(i, j + 1).map(([a, Y]) => bag(a, Y)), 0.95, col);
      for (const [x0, y0, x1, y1, b] of [[19, 214, 31, 243, 3], [24, 212, 42, 233, 3], [23, 196, 22, 118, -3], [27, 150, 27, 104, -2], [33, 146, 29, 110, 3]] as const) pen(c, (w, t) => ahead(lerp(x0, x1, t) + b * Math.sin(t * Math.PI) + (Math.abs(x1 - x0) > 8 ? w * 0.7 : w), lerp(y0, y1, t) - (Math.abs(x1 - x0) > 8 ? w * 0.7 : 0), 1.3), 8);
      for (const [X, Y] of [[22, 232], [32, 226], [25, 174], [26, 140], [36, 141], [29, 117]] as const) flower(c, (x, y) => ahead(X + x, Y + y, 1.3), 0.88);
    });

    // The gauntlet.
    k.clay('cuff', { parent: 'm.foreL', group: 'm.armL', res: 2.2, soft: 0.4 }, (c) => { c.plate([[-19, 2.2, 2.5], [-13.6, 2.9, 3.2], [-4.6, 4.5, 4.9], [-3.6, 4.6, 5]], BUFF, { n: 8 }); c.plate([[-5.4, 4.8, 5.2], [-4.4, 4.9, 5.3]], 0xa8642e, { n: 8 }); });
    // Thin leather: the back of the hand, four fingers bent over, the seams between them, a thumb.
    const skin = { parent: 'm.handL', group: 'm.armL', res: 3.2, soft: 0.35, scale: 0.8 };
    k.clay('glove', skin, (c) => {
      c.plate([[-5.6, 2, 3.6], [-3, 2.1, 3.7], [-0.6, 2, 3], [1.6, 2.2, 2.6]], BUFF, { n: 8, turn: 22.5 }); c.tube([[-0.6, -1.2, 2.8], [-2.6, -3.6, 4.2], [-3, -6.4, 3.8]], [1.15, 1.1, 0.85], BUFF);
      for (let i = 0; i < 4; i++) { const z = 2.6 - i * 1.75, l = [0, 0.9, 0.7, -0.3][i]; c.tube([[0.7, -4.6, z], [0.9, -8 - l, z], [-1.2, -10 - l, z], [-3.6, -9 - l, z]], [1.05, 1.08, 1, 0.8], BUFF); }
    });
    k.clay('seams', { ...skin, soft: 0, res: 4, shadow: false }, (c) => { for (let i = 0; i < 3; i++) { const z = 1.72 - i * 1.75, l = [0.5, 0.9, 0.3][i]; c.tube([[2.1, -4.2, z], [1.95, -6, z], [1.75, -8 - l, z], [-0.1, -10.6 - l, z], [-2.4, -10.5 - l, z]], [0.12, 0.34, 0.36, 0.36, 0.3], 0x8a5430); } });
    // Jesses, and a bell that hangs from the cuff.
    k.pivot('perch', { at: HELD });
    k.clay('jess', { parent: 'perch', group: 'jess', res: 2.6 }, (c) => c.tube([[-2, 6, 1], [-4, 3, 7.6], [-3, -4, 8.6], [-4, -11, 8]], [0.5, 0.55, 0.6, 0.6], 0x8a3a2c));
    k.pivot('bell', { parent: 'perch', at: [10, -37, 6] });
    k.clay('bell.on', { parent: 'bell', group: 'jess', res: 2.6 }, (c) => { c.tube([[0, 2, 0], [0.4, -9, 0]], [0.6, 0.6], 0x7a3a2c); c.ball(0.4, -11.6, 0, 2.7, 0xe8b94a); c.tint(() => c.box(0.4, -12.2, 0, 7, 0.9, 7, 0, 0x7a4a1e)); });
    k.pivot('bird', { parent: 'perch', at: [-1, 5, -1.5] });
    falcon(k, 'falcon', { parent: 'bird', rot: [0, 208, 0], scale: 1.2, open: 'both', group: 'falcon', pop: true });
    k.clay('plume', { parent: 'falcon.head', group: 'plume', res: 2.6 }, (c) => { for (const [a, l, z] of [[70, 9, 0.6], [92, 10.4, 0], [112, 9.4, -0.6], [132, 8, 0.5], [50, 7, -0.4]] as const) { const q = (a * Math.PI) / 180, x = Math.cos(q), y = Math.sin(q); c.tube([[-0.6, 3.6, z * 0.4], [-0.6 + x * l * 0.55, 3.6 + y * l * 0.6, z], [-0.6 + x * l * 1.15, 3.6 + y * l * 0.95, z * 1.6]], [0.45, 0.62, 0.2], 0x3a2430); } });

    // Dark ringlets in a row under the flat red cap, and a few that hang by the ears.
    k.clay('hair', { parent: 'm.skull', group: 'm.hair', res: 3, turn: 0.1, soft: 0.4 }, (c) => {
      c.ball(0, 11, -2.6, [6.3, 7.7, 6.6], 0x22141c);
      for (const [row, [n, X, Y0, H0, Z, r]] of ([[13, 5.9, 9.4, 4.7, 7.4, 1.15], [14, 6.8, 9.8, 5.9, 6, 1.35], [13, 7.2, 9.6, 6, 2.6, 1.5]] as const).entries()) for (let i = 0; i < n; i++) { const a = lerp(-1.95, 1.95, i / (n - 1)) + (row % 2) * 0.05; c.ball(Math.sin(a) * X, Y0 + Math.cos(a) * H0, Z * Math.cos(a * 0.86) - 0.6, r * (0.9 + 0.25 * hash(i, row)), (i + row) % 4 ? 0x3a2226 : 0x74402f); }
      for (const [x, y, z] of [[6.6, 5.4, -1.6], [6.2, 3.4, -1], [6.8, 1.6, -1.6], [-6.8, 5.2, -1.8], [-6.4, 3.2, -1.2], [-6.9, 1.4, -1.8], [-5.6, 4, -4], [5.6, 4, -4], [0, 4.4, -7], [3, 4, -6.4], [-3, 4, -6.4]] as const) c.ball(x, y, z, 1.35, y > 3 ? 0x3a2226 : 0x5e3230);
    });
    k.clay('cap', { parent: 'm.skull', group: 'cap', res: 2.4, soft: 0.6, turn: 0.1 }, (c) => c.at([-0.4, 13.9, -2.9], [-14, 0, -7], () => { c.ball(0, 0, 0, [10.7, 5.8, 7.8], 0xdc3c2e); c.tint(() => c.box(0, -4.2, 0, 30, 3, 30, 0, 0xa82a2c)); c.ball(-0.6, 5.2, -0.4, 1.1, 0xa82a2c); }));

    for (const [i, [X, Y, z, w]] of [[-40, 440, -900, 420], [230, 390, -1100, 460], [-300, 370, -1000, 460]].entries()) cloud(k, `cl${i}`, { kind: 'wisp', at: at(X, Y, z), w, h: 60, seed: i + 31, colors: [0xfdf3c8, 0xf6dc94, 0xe2b868], ink: 'soft' });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    const [go, turn, nod, tilt, lift, face] = keys(t, [[0, 0, 13, 0, -9, 0, 0], [0.07, 0, 13, 0, -9, 0, 0], [0.12, 0, 22, -3, -2, 0, 0], [0.15, 0, 22, -3, -2, 0, 0], [0.25, 1, 20, -3, 2, 0, 0], [0.47, 1, 20, -4, 3, 0.4, 0], [0.53, 0.5, 16, -9, -15, 1, 1], [0.6, 0, 16, -10, -17, 1, 1], [0.68, 0, 18, -7, -13, 0.7, 1], [0.76, 0, 20, -4, -6, 0.1, 0], [0.86, 0, 13, 0, -9, 0, 0], [1, 0, 13, 0, -9, 0, 0]]);
    const step = Math.round(go * STROKE), s = step / STROKE, rub = step === STROKE ? 4.5 * Math.sin(((t - 0.25) / 0.22) * Math.PI * 6) * smooth(0.25, 0.27, t) * smooth(0.47, 0.45, t) : 0;
    const [now, , glove] = act(s, rub, turn, nod + 0.6 * breath, tilt, lift + 0.12 * breath, face);
    strike(r, 'm', POSE, now); r.show('m.handL.s', false);
    for (let n = 0; n <= STROKE; n++) r.show(`sleeve${n}`, n === step);
    // Each sleeve goes where its arm goes; the bag only rises and sinks with it.
    const [a, b] = forearm(now), [A, B] = FOREARM[step], by = (i: number) => (a[i] + b[i] - A[i] - B[i]) / 2; r.move(`sleeve${step}`, by(0), by(1), by(2));
    r.move('bag', 0, 0.7 * (spot(now, PLACE, 'foreL')[1] - ELBOW), 0);
    r.move('perch', glove[0] - HELD[0], glove[1] - HELD[1], glove[2] - HELD[2]);
    // It leans into her hand, then throws its wings wide.
    r.turn('bird', 0, 26 * face, step === STROKE ? 5 + 0.8 * rub : 0); moveFalcon(r, 'falcon', t, { from: 0.5, to: 0.72 });
    const [out] = keys(t, [[0, 0], [0.485, 0], [0.505, 0.35], [0.535, 1.15], [0.565, 0.72], [0.6, 1.1], [0.63, 0.8], [0.665, 1], [0.7, 0.4], [0.72, 0], [1, 0]]);
    for (const [q, e] of [['r', 1], ['l', -1]] as const) { const on = out > 0.12; r.show(`falcon.shut${q}`, !on); r.show(`falcon.open${q}`, on); r.show(`falcon.open${q}.arm`, on); r.turn(`falcon.wing${q}`, e * 10 * (1 - out), e * lerp(20, 78, clamp(out)), lerp(112, 48, out)); r.scale(`falcon.wing${q}`, lerp(0.7, 1.08, clamp(out))); }
    r.turn('bell', 0, 0, 9 * wave(t, 4) * (0.3 + lift));
    r.turn('c0', 0, 0, 2 * smooth(0.6, 0.62, t) * smooth(0.68, 0.62, t));
    const shut = [0.095, 0.33, 0.51, 0.8, 0.95].some((a) => Math.abs(t - a) < 0.007) || (t > 0.38 && t < 0.42); r.show('m.blink', shut); r.show('m.face', !shut); look(r, 'm', (t > 0.09 && t < 0.2) || (t > 0.6 && t < 0.82) ? 1 : 0, shut);
    moveSnail(r, 'snail', t, { way: 16 });
    for (let i = 0; i < 3; i++) r.move(`cl${i}`, (12 + i * 3) * wave(time, 1, i * 0.21), 0);
    r.camera(3 * wave(time, 1), 2 * wave(time, 2, 0.2), 0);
  },
  audio: { root: 'F3', scale: 'major', space: 0.3, layers: [{ type: 'birdsong', gain: 0.35 }, { type: 'breeze', gain: 0.35 }, { type: 'bees', gain: 0.1 }, { type: 'pad', gain: 0.18, tone: 0.55 }], events: [{ type: 'whoosh', gain: 0.3, at: [0.489, 0.549] }, { type: 'hawk', gain: 0.38, at: 0.56 }, { type: 'chime', gain: 0.12, at: [0.51, 0.54, 0.71] }, { type: 'coin', gain: 0.25, at: 0.605 }] },
});
