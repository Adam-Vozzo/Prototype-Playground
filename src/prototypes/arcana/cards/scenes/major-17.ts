/**
 * XVII The Star. By night a woman kneels at a pool, one foot on the water, and pours two jugs out at once, one into the pool and one
 * over the land; it never runs dry. She looks up, once, to the great star, and it turns its points for her. Kept from Smith's card:
 * the eight stars of eight points, the rings on the pool, the five rills from the second jug, the hill with the little tree and the
 * ibis on it, the violet mountain. She is bare, as on the card: her long hair falls forward over the breast, and a light cloth lies
 * round the hips and over the thigh she kneels on, its end in the water. Both cover her from every side, since we can walk round her.
 */
import { facet, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { ibis, moveIbis } from '../../models/creatures';
import { ridge, winding } from '../../models/nature';
import { carve, idle, level, person, reach, SKIN, spot as joint, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { meadow, roundTree } from '../../models/plants';
import { pour, star, stream, twinkle } from '../../models/weather';

const LOOP = 12, DRAWINGS = 96, POOL = 55, TILT = 6, RINGS = 6;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 341, TILT);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- the ground
/** The shore of the pool, [x, z]. */
const RIM = [[-60, -134], [6, -128], [30, -84], [34, -20], [30, 60], [2, 128], [-42, 196], [-120, 236], [-230, 196], [-292, 90], [-270, -30], [-180, -112]] as const;
const outline = poly(Array.from({ length: 72 }, (_, i): P2 => { const n = RIM.length, u = (i / 72) * n, j = Math.floor(u), t = u - j, p = (q: number) => RIM[(j + q + n) % n], f = (a: number) => 0.5 * (2 * p(0)[a] + (p(1)[a] - p(-1)[a]) * t + (2 * p(-1)[a] - 5 * p(0)[a] + 4 * p(1)[a] - p(2)[a]) * t * t + (3 * p(0)[a] - p(-1)[a] - 3 * p(1)[a] + p(2)[a]) * t * t * t); return [f(0), f(1)]; }));
/** How far from the pool, negative in it: worked out on a net of 4 units, since the land asks a million times. */
const shore = (() => {
  const X = -780, Z = -350, S = 4, W = 380, H = 200, net = new Float32Array(W * H).fill(NaN), get = (i: number, j: number) => { const q = j * W + i; if (Number.isNaN(net[q])) net[q] = outline(X + i * S, Z + j * S); return net[q]; };
  return (x: number, z: number) => { const u = Math.max(0, Math.min(W - 1.001, (x - X) / S)), v = Math.max(0, Math.min(H - 1.001, (z - Z) / S)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (get(i, j) * (1 - a) + get(i + 1, j) * a) * (1 - b) + (get(i, j + 1) * (1 - a) + get(i + 1, j + 1) * a) * b; };
})();
/** Near enough behind her that the tree on it stands beside her head, not on it, when one looks from the left. */
const HILL: V3 = [106, 0, -96];
/** Where the second jug pours out. */
const WELL: V3 = [75, 0, 28];
const ground = (x: number, z: number): number => {
  const d = shore(x, z) + 1.6 * Math.sin(x / 7) * Math.sin(z / 9 + 1), back = smooth(10, -330, z);
  const bank = d < 0 ? Math.max(-26, d * 1.6) : (5 + 10 * smooth(40, -20, z) * smooth(-10, 30, x)) * smooth(0, 9, d) + smooth(6, 60, d) * 6;
  const rise = 33 * back * smooth(0, 120, d) + 14 * smooth(40, -30, z) * smooth(6, 44, d) * smooth(0, 40, x), hill = 79 * Math.exp(-(((x - HILL[0]) / 88) ** 2) - ((z - HILL[2]) / (z > HILL[2] ? 52 : 80)) ** 2);
  return POOL + bank + rise + hill + (noise(x / 80 + 4, z / 60) - 0.5) * 10 * smooth(20, 120, d) - 60 * smooth(-330, -700, z);
};
const RILLS = [
  [[75, 28, 9], [58, 56, 4.6], [40, 70, 4.4], [16, 96, 5]], [[75, 28, 9], [96, 20, 4], [120, 26, 4], [150, 8, 3.4], [196, 14, 3]], [[75, 28, 9], [104, 60, 4], [140, 54, 4], [190, 78, 3.4]],
  [[75, 28, 9], [92, 84, 4], [84, 112, 4.4], [110, 150, 5]], [[75, 28, 9], [68, 88, 4], [44, 116, 4], [40, 160, 5]],
].map((r) => winding(r as unknown as V3[]));
const GREEN = 0x9fb25c, DEEP = 0x86a052, BLADE = 0x4f6e44, EDGE = 0x2c3f44;
const skin = (x: number, z: number, h: number): number => {
  const d = shore(x, z);
  if (h < POOL + 1) return 0x3d6a6a;
  if (d < 5 + 2.4 * noise(x / 5, z / 5)) return d < 2 || (x + z * 0.6 + 900) % 5 < 2.6 ? EDGE : 0x55714a;
  if (z > -20 && x > -10 && x < 230) { let w = 99; for (const r of RILLS) w = Math.min(w, r(x, z)); if (w < 0) return w > -1.1 ? 0x3d7fa6 : hash(Math.floor(x / 9), Math.floor(z / 5)) > 0.8 ? 0xd6eff2 : 0x6fbbd6; }
  const cx = Math.floor(x / 13), cz = Math.floor(z / 11), u = x - cx * 13 - 2 - 6 * hash(cx, cz), v = z - cz * 11 - 2 - 4 * hash(cz, cx + 4);
  if (hash(cx, cz, 3) < 0.62 && v > 0 && v < 3.2 && u > 0 && u < 4.4 && u % 2.6 < 1.2) return BLADE;
  return noise(x / 85 + 2, z / 40) > 0.57 ? DEEP : GREEN;
};

// ---- the woman
const HIPS = at(43, 138, 0), SIZE = 2.12, PLACE: Place = { at: [HIPS[0], HIPS[1] - 62 * SIZE, HIPS[2]], rot: [0, -74, 0], scale: SIZE, sex: 'woman' };
/** Mouths of the jugs seen from the hand, and how the jugs lie. */
const DIP: V3 = [0.5, -0.84, 0.2], TIP: V3 = [-0.6, -0.78, 0.2];
/** `up` 0–1: she lifts the jugs and looks up. */
const pose = (up: number, breath: number): Pose => {
  let p: Pose = { body: [40 - 7 * up + breath, 20, 16], head: [-2 - 30 * up, -4 * up, 0] };
  p = { ...reach(p, PLACE, 'footR', at(-14, 73, -22), { bend: [-0.5, 1, 0] }), footR: [6, 0, 0] };
  p = { ...reach(p, PLACE, 'footL', at(91, 106, -26), { bend: [-0.75, -1, 0.3] }), footL: [52, 0, 0] };
  p = reach(p, PLACE, 'handR', at(-53, 114 + 5 * up + breath, 20), { grip: DIP, bend: [0.4, -0.4, 0.6] });
  return reach(p, PLACE, 'handL', at(85, 167 + 3 * up + breath, 26), { grip: TIP, bend: [0.5, 0.7, 0.3] });
};
const POSE = pose(0, 0);
/** When she looks up. */
const HEAD = [[0, 0], [0.24, 0], [0.3, -0.12], [0.4, 1], [0.45, 0.94], [0.68, 0.94], [0.8, 0]] as const;
const WHITE = 0xf6f3ee, SKIN_TONE = SKIN.fair, BLOND = [0xfbe48c, 0xf0cb58, 0xcf9c3c] as const;

// ---- the cloth, in her own measure from the hips
/** Middle of either thigh at f of its length, and a point on its skin: `a` degrees round it, `o` outside it. */
const [KR, KL] = (['shinR', 'shinL'] as const).map((j) => { const [x, y, z] = joint(POSE, { sex: 'woman' }, j); return [x, y - 62, z] as V3; });
const thigh = (f: number, o: number) => 6.2 - 1.8 * f + o;
/** The raised one: 0 on top, 90 inside, 180 below. */
const R = (f: number, a: number, o = 1.2): V3 => { const q = (a * Math.PI) / 180, r = thigh(f, o), C = Math.cos(q) * r, S = Math.sin(q) * r; return [-5 + (KR[0] + 5) * f + 0.91 * S - 0.08 * C, KR[1] * f + 0.98 * C, KR[2] * f + 0.41 * S + 0.18 * C]; };
/** The one she kneels on: 0 in front, 90 outside, 180 behind. */
const L = (f: number, a: number, o = 1.2): V3 => { const q = (a * Math.PI) / 180, r = thigh(f, o); return [5 + (KL[0] - 5) * f + Math.sin(q) * r, KL[1] * f, KL[2] * f + Math.cos(q) * r]; };
const cloth = (() => {
  // Upper edge, hip, thigh, below, hem: from the top of the raised thigh inward, over the other one, round the back and home.
  const T: V3[][] = [
    [[-4, 4, 8.6], R(0.34, 0), R(0.42, 0), R(0.5, 0), R(0.57, 0)],
    [[-1.4, 3, 9.4], R(0.34, 62), R(0.42, 80), [-3, -9, 13.4], [-4.4, -15, 13.8]],
    [[2.4, 2.6, 9.6], [1.6, 0.6, 11.4], [0.6, -7, 12.2], [-0.6, -21, 13], [-1, -39.6, 14]],
    [[6.2, 3, 8.4], [7, -1, 9.6], [6, -9, 9.4], [4.8, -18, 9], [5, -29, 9.6]],
    [[9, 3.8, 4.4], [11.4, -1, 5.4], L(0.34, 52), L(0.6, 44), L(0.86, 40)],
    [[10.4, 4.4, 0], [12.4, -0.6, 0], L(0.28, 90), L(0.5, 90), L(0.7, 90)],
    [[8, 5, -4.6], [10.2, -0.4, -6.4], L(0.25, 140), L(0.42, 140), L(0.58, 140)],
    [[2, 6.6, -6], [3, 0, -10.8], [3, -6, -10.4], [2.6, -11, -9], [2, -15.6, -8]],
    [[-5, 7.6, -5], [-6.6, 0.6, -9.8], [-6.4, -6, -8.6], [-6.4, -10, -5.4], [-6, -12.6, -3]],
    [[-9, 7.4, -0.6], [-12.6, 2, -1.2], R(0.14, 236), R(0.28, 226), R(0.4, 220)],
    [[-7.6, 6.8, 4.4], R(0.17, 318, 1.6), R(0.32, 302), R(0.42, 298), R(0.5, 296)],
  ];
  const n = T.length, cat = (p: number[], t: number) => 0.5 * (2 * p[1] + (p[2] - p[0]) * t + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * t * t + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * t * t * t);
  return (u: number, v: number): V3 => {
    const q = (((u % 1) + 1) % 1) * n, i = Math.floor(q), f = q - i, w = Math.min(3.9999, v * 4), j = Math.floor(w), g = w - j;
    const at = (m: number): V3 => { const a = T[(m + n) % n]; return [0, 1, 2].map((c) => cat([a[Math.max(0, j - 1)][c], a[j][c], a[j + 1][c], a[Math.min(4, j + 2)][c]], g)) as unknown as V3; };
    const P = [at(i - 1), at(i), at(i + 1), at(i + 2)], o = [0, 1, 2].map((c) => cat(P.map((p) => p[c]), f)) as unknown as V3;
    // Folds fall from the hips; only outward, so that the thighs never come through.
    const fold = 0.6 + 0.6 * Math.cos(u * Math.PI * 2 * 10 + 0.8 * Math.sin(u * 19)), d = fold * 1.1 * smooth(0.05, 0.8, v), X = o[0] + 1, Z = o[2] - 3, l = Math.hypot(X, Z) || 1;
    return [o[0] + (X / l) * d, o[1], o[2] + (Z / l) * d];
  };
})();
/** Creases drawn on it: from u to u, from v to v, half width. */
const FOLDS = [[0.16, 0.2, 0.12, 0.9, 0.01], [0.24, 0.235, 0.3, 0.98, 0.009], [0.3, 0.33, 0.1, 0.62, 0.009], [0.41, 0.37, 0.16, 0.9, 0.009], [0.5, 0.49, 0.2, 0.86, 0.008], [0.64, 0.6, 0.14, 0.8, 0.009], [0.75, 0.78, 0.2, 0.9, 0.008]] as const;

// ---- the hair over her breast, on the body: degrees from straight ahead toward her left, height
/** How far out it lies there: over the ribs and the breast as one round, and below that straight down, not in again. */
const front = (deg: number, y: number): number => {
  const h = (a: number) => { const S1 = Math.sin(a), C = Math.cos(a), t = Math.max(0, Math.min(1, (y - 27) / 8)), b = Math.sqrt(Math.max(0, 1 - (Math.max(0, y - 17.6) / 9) ** 2)); return Math.max(Math.hypot((9.8 - 5.4 * t ) * S1, (7.6 - 3 * t) * C), 4.1 * Math.abs(S1) + 5.2 * C + 4.6 * b); };
  let r = 99; for (let q = -60; q <= 60; q += 10) r = Math.min(r, h(((deg + q) * Math.PI) / 180) / Math.cos((q * Math.PI) / 180)); return r;
};
const lying = (deg: number, y: number, out: number, hang = 0): V3 => { const r = front(deg, y) + out, a = (deg * Math.PI) / 180; return [Math.sin(a) * r, y, Math.cos(a) * r + hang]; };
/** Upper edge of the hair: open at the throat, high at the neck. And the lower one, below the breast, in points. */
const TOP = (d: number) => 24.6 + 9 * smooth(8, 52, Math.abs(d - 6)), HEM = (u: number) => 10.6 + 2.2 * Math.abs(((u * 8) % 1) * 2 - 1);
/** The way the earth pulls, for something on her bent body. */
const DOWN = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[]).map((e) => joint(POSE, { sex: 'woman' }, 'body')[1] - joint(POSE, { sex: 'woman' }, 'body', e)[1]) as unknown as V3;
/** Locks that lie on it and then hang free: from degrees, height; through; where they leave the body; how far they hang; breadth, tone. */
const TRESS: readonly (readonly [number, number, number, number, number, number, number, number, 0 | 1 | 2])[] = [
  [-54, 33, -68, 23, -58, 13.4, 4, 2, 2], [-42, 33, -50, 23, -42, 13, 7, 2.2, 1], [-28, 30, -30, 21, -24, 13, 8, 2.2, 2], [-36, 31, -40, 22, -33, 13, 6, 0.8, 0],
  [78, 32, 82, 22, 68, 13.4, 2.6, 2, 2], [66, 33, 70, 22, 55, 13, 4, 2.1, 1], [54, 33, 54, 22, 42, 12.8, 7, 2.1, 2], [42, 32, 38, 21, 28, 12.8, 12.6, 2.2, 1], [27, 29, 22, 20, 14, 12.8, 9, 2.1, 2], [8, 25.6, 2, 19, -4, 13, 10.4, 2, 1],
  [60, 32, 62, 22, 49, 13, 7, 0.9, 0], [35, 31, 30, 21, 21, 13, 11, 0.95, 0], [20, 27, 12, 19, 5, 13, 8, 0.8, 0]];
const tress = ([d0, y0, d1, y1, d2, y2, hang, , tone]: (typeof TRESS)[number], n: number): V3[] => {
  const up = tone ? 1.7 : 2.9, sway = (t: number) => 6 * Math.sin(t * 7 + d0), a = Array.from({ length: 6 }, (_, i) => { const t = i / 5, q = (p: number, m: number, e: number) => p * (1 - t) ** 2 + 2 * m * t * (1 - t) + e * t * t; return lying(q(d0, d1, d2) + sway(t) * t * 0.6, q(y0, y1, y2), up - 0.8 * (1 - t)); });
  const [p, e] = [a[4], a[5]], b = Array.from({ length: n }, (_, i): V3 => { const s = (i + 1) / n, l = hang * s, w = 1.5 * s * Math.sin(s * 5.4 + d0), run = 0.8 * (1 - Math.exp(-l / 1.6)); return [0, 1, 2].map((c) => e[c] + (e[c] - p[c]) * run * 0.7 * (1 - 0.4 * s) + DOWN[c] * l + [0.96, 0, 0.28][c] * w) as unknown as V3; });
  return [...a, ...b];
};
const SHADED = 0xb4acc8;
/** The few lines Smith draws on a body: the hollow down the back and the edge of a shoulder blade. */
const lines = (x: number, y: number, z: number): boolean => z < 0 && ((Math.abs(x) < 0.5 - 0.02 * Math.abs(y - 10) && y > 3 && y < 29) || (Math.abs(Math.abs(x) - 3.4 - 0.32 * (27 - y)) < 0.4 && y > 19.5 && y < 26));
const HAND = (p: Pose, h: 'handL' | 'handR') => joint(p, PLACE, h, [0, -4.6, 0]);
const LIP_R = 15, LIP_L = 14, R0 = HAND(POSE, 'handR'), L0 = HAND(POSE, 'handL');

// ---- her head
/** From the side [z, y], from the front and from above (halves): a round brow, a small nose, full lips, a round chin. */
const SIDE: P2[] = [[4.9, 15], [6.1, 12.6], [6.0, 10.8], [5.6, 9.4], [5.7, 6.4], [6.3, 5.3], [6.0, 4.6], [6.3, 3.9], [5.4, 3.0], [5.9, 1.9], [5.6, 0.7], [4.2, 0], [0.2, 2.2], [-2.4, 3.4], [-6.8, 7], [-7.5, 12], [-5, 16.6], [0, 18.2], [3.2, 17.2]];
const FRONT: P2[] = [[0, 18.2], [3.2, 17.6], [5.0, 15], [5.4, 11], [5.1, 7.6], [4.3, 4.2], [2.4, 0.8], [1.1, 0], [0, 0]], PLAN: P2[] = [[0, 7], [1.9, 6.5], [3.6, 4.9], [5.0, 2.2], [5.4, -1], [5.0, -5], [2.6, -7.6], [0, -7.7]];
const visage = (c: Clay, up: number): void => {
  const at = (p: readonly P2[], col: number) => { const f = poly(p), x = p.map((q) => q[0]), y = p.map((q) => q[1]); for (const e of [-1, 1]) c.shape([e > 0 ? Math.min(...x) : -Math.max(...x), Math.min(...y), 1.5, e > 0 ? Math.max(...x) : -Math.min(...x), Math.max(...y), 12], (a, b, z) => Math.max(f(a * e, b), 1.5 - z), col); };
  carve(c, SIDE, FRONT, PLAN, SKIN_TONE);
  carve(c, [[4.8, 10.4], [6.0, 10.1], [7.7, 7.5], [7.5, 6.7], [4.8, 6.3]], [[0.42, 10.6], [0.6, 8.4], [1.1, 7], [0.8, 6.2]], [[0, 9], [1.5, 9], [1.5, 4], [0, 4]], SKIN_TONE);
  c.tint(() => {
    // The shade under nose and jaw is painted: soft, and the same in any light.
    c.shape([-6, -1, -3, 6, 1.4, 7], (_x, y, z) => y - 0.9 - z * 0.05, 0xd9a07e); c.shape([-1.4, 5.6, 5.8, 1.4, 6.9, 9], (x, y, z) => Math.max(Math.abs(x) - 1.3, y - 6.5 - (z - 6) * 0.12, 5.9 - z, 5.7 - y), 0xe0a682);
    at([[3, 6.8], [3.9, 7.2], [4.8, 6.4], [4.1, 5.5], [3.2, 5.8]], 0xefb497);
    at([[1, 11.4], [1.2, 11.9], [3.2, 12.6], [5.2, 11.7], [3.2, 12.0]], 0xc79a50);
    if (up) {
      at([[1.5, 9.4], [2.6, 10.2], [4.3, 9.5], [4, 8.4], [2.2, 8.2]], 0xfffaf0); at([[2.1, 9.9], [3.2, 10], [3.4, 8.6], [2.3, 8.5]], 0x3d5f8a);
      at([[1.2, 9.2], [1.6, 10.1], [2.8, 10.7], [4.9, 9.6], [4.2, 9.6], [2.8, 10.0]], 0x4e3440);
    } else { at([[1.3, 9.3], [2.8, 10], [4.6, 9.3], [4.7, 8.4], [2.8, 7.9], [1.4, 8.5]], 0xf3cdaa); at([[1.2, 8.7], [2.8, 8.0], [5.1, 8.8], [4.7, 7.9], [2.8, 7.3], [1.4, 8.0]], 0x4e3440); }
    const e = up ? 0.7 : 0.15; at([[0, 5.3], [0.9, 5.5], [2.0 + e * 0.6, 4.6 + e], [1.1, 3.7], [0, 3.6]], 0xd4697a); at([[0, 4.75], [1.2, 4.6], [2.3 + e * 0.6, 4.8 + e], [1.2, 4.2], [0, 4.35]], 0xa8405a);
  });
};
const cap = (c: Clay): void => {
  const O = poly([[14, 16], [3.8, 16], [2.6, 13.6], [0.8, 10.6], [0.2, 8], [-1.8, 6], [-4.4, 4], [-4.4, -4], [14, -4]]), H = poly(SIDE), F = poly([[-2, 18.2], ...FRONT, [-2, 0]]), P = poly([[-2, 7], ...PLAN, [-2, -7.7]]);
  c.shape([-8, 1, -10, 8, 21, 8], (x, y, z) => Math.max((Math.max(H(z, y), F(Math.abs(x), y), P(Math.abs(x), z)) - 1.4 + 0.8 * smooth(2.5, 5, z)) * 0.92, -O(z, y)), BLOND[1]);
  c.soft(2, () => c.ball(0, 9.4, -5.4, [5.6, 6.4, 5], BLOND[1]));
  // Combed from the parting back over the ear.
  c.tint(() => { for (const s of [1, -1]) for (const [y, col] of [[15.6, 0], [13.4, 2], [11.2, 0], [9, 2]] as const) c.tube([[s * 2, 19.4 - (15.6 - y) * 0.1, 3], [s * 6, y + 1.4, 1], [s * 6.6, y - 1.4, -4], [s * 3, y - 3, -9]], [0.2, 0.55, 0.6, 0.3], BLOND[col]); });
};
type Lock = readonly [pts: V3[], width: number, tone: 0 | 1 | 2];
/** A lock in S-curves from a through b to c, its end lifting: `sway` = how far the waves go out, `way` = first to which side. */
const curl = (a: V3, b: V3, e: V3, sway: number, way: 1 | -1, w: number, tone: 0 | 1 | 2): Lock => {
  const pts: V3[] = []; for (let i = 0; i < 7; i++) { const t = i / 6, q = (n: 0 | 1 | 2) => a[n] * (1 - t) ** 2 + 2 * b[n] * t * (1 - t) + e[n] * t * t, d: V3 = [2 * (b[0] - a[0]) * (1 - t) + 2 * (e[0] - b[0]) * t, 2 * (b[1] - a[1]) * (1 - t) + 2 * (e[1] - b[1]) * t, 0], l = Math.hypot(d[0], d[1]) || 1, o = way * sway * Math.sin(t * Math.PI * 2.6) * (0.35 + 1.05 * t); pts.push([q(0) - (d[1] / l) * o, q(1) + (d[0] / l) * o, q(2) + 0.5 * o]); }
  return [pts, w, tone];
};
/** Bunches of locks: where they hang from (in the head), and the locks, in directions of the scene, in her own measure. */
const BUNCH: readonly { at: V3; locks: readonly Lock[] }[] = [
  // Before the shoulder, from behind the ear.
  { at: [4.4, 9, -4.6], locks: [
    curl([-1, 1, 0], [3, -8, 2], [0.5, -20, 4], 1.5, 1, 1.7, 2), curl([0.4, 1, 0.6], [4.6, -8, 3.4], [4, -23, 5.4], 1.6, 1, 1.8, 1), curl([1.6, 1, 0], [6.4, -7, 2.6], [8, -19, 4], 1.6, 1, 1.6, 2),
    curl([-0.4, 0.6, 1.6], [3.6, -8, 4.6], [1.2, -17, 6], 1.5, 1, 0.8, 0), curl([1, 0.4, 1.4], [5.4, -8, 4.6], [5.6, -16.6, 6], 1.5, 1, 0.75, 0)] },
  // Down her back, ends flying.
  { at: [0.6, 9, -5], locks: [
    curl([-2, 0, 2], [6, -3, 3.4], [13, -15, 3], 1.5, 1, 1.9, 2), curl([-2, 2, 1], [8, 0, 2], [17, -11, 2], 1.6, 1, 1.9, 1), curl([-2, 3, -2], [9, 1.6, -2], [18, -8, -2], 1.5, 1, 1.9, 1), curl([-2, 1, -4], [7, -2, -5], [14, -13, -5], 1.5, 1, 1.9, 2),
    curl([-1, 2, 2.6], [8, -1, 4], [15.6, -13, 4], 1.6, 1, 0.85, 0), curl([-1, 3.8, 0], [9, 1.4, 1], [18, -9.6, 1], 1.6, 1, 0.85, 0)] },
  // Beyond her face, on the far side.
  { at: [-4.4, 9, -4], locks: [curl([1, 1, 0], [6, -8, -1], [6, -19, -1], 1.4, 1, 1.6, 2), curl([2, 1, -1], [8, -7, -2], [9.5, -19, -2], 1.4, 1, 1.6, 1)] },
];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.low(125);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xa8d6e4], [0.03, 0x93cbe0], [0.22, 0x74b6d6], [0.34, 0x4a8dbf], [0.5, 0x2d5c99], [0.8, 0x1d3166]], stars: 0.7, starColor: 0xffffff });
    k.light({ dir: [-0.45, 0.72, 0.55], tones: [[0.27, 0.24, 0.46], [0.54, 0.50, 0.70], [0.98, 0.99, 1]], ink: 0.6, area: { r: 220, at: [0, 110, 0] }, fog: { color: 0x93cbe0, near: 1000, far: 2600, max: 0.6 } });
    k.world({ eye: [-4, 206, 590], at: [0, 176, 0], fit: [216, 345], yaw: 38, pitch: [-14, 30] });

    k.water({ y: POOL, rect: [-330, -170, 120, 270], colors: [0x5aa9ca, 0x83c4da, 0x2f6a90], scale: 5, flow: [0.6, 0.3], shine: 0.3, swell: 0.3 });
    k.land({ rect: [-760, -330, 700, 420], cell: 6, texel: 0.9, height: ground, color: skin });
    k.land({ rect: [-1900, -1000, 1900, -320], cell: 20, texel: 2, shade: 0.6, height: ground, color: (x, z) => (noise(x / 160, z / 70) > 0.55 ? 0x7a9c5c : 0x8caa60) });
    ridge(k, 'mount0', { at: [-150, 40, -900], w: 620, h: 40, d: 80, peaks: 4, seed: 3, colors: [0x9c6f92, 0x714b78], shade: 0.7 }); ridge(k, 'mount1', { at: [420, 30, -940], w: 700, h: 52, d: 80, peaks: 5, seed: 8, colors: [0x9c6f92, 0x714b78], shade: 0.7 }); ridge(k, 'mount2', { at: [-820, 30, -960], w: 800, h: 58, d: 80, peaks: 5, seed: 12, colors: [0x9c6f92, 0x714b78], shade: 0.7 });

    // The stars, cut like jewels.
    const far = (x: number, y: number, z: number) => ({ at: at(x, y, z), s: (760 - z) / 760 });
    { const { at: p, s } = far(3, 272, -360); star(k, 'big', { at: p, r: 53 * s, colors: [0xffe35c, 0xf7cd4a], inner: 0.45 }); }
    ([[-75, 311], [77, 311], [-76, 264], [77, 263], [-51, 219], [53, 217], [-76, 179]] as const).forEach(([x, y], i) => { const { at: p, s } = far(x, y, -300 - i * 6); star(k, `s${i}`, { at: p, r: 20.5 * s, colors: [0xffffff, 0xe4eaf6] }); });

    // The hill with its tree, and the bird that wakes.
    const T: V3 = [HILL[0] - 4, ground(HILL[0] - 4, HILL[2] + 4) - 1, HILL[2] + 4];
    roundTree(k, 'tree', { at: T, h: 47, w: 47, open: true, seed: 4, leaf: 8.5, greens: [0xa5c85c, 0x74a84c, 0x4a8646, 0x2f6242] });
    ibis(k, 'bird', { at: [T[0] - 11.3, T[1] + 43.2, T[2]], rot: [0, 180, 0], scale: 0.68 });

    person(k, 'f', POSE, {
      ...PLACE, skin: SKIN.fair, face: { mood: 'sleep' }, hair: { style: 'none', color: 0xf0cd58 },
      top: { color: SKIN_TONE, sleeves: 'none', neck: 'none', paint: (x, y, z) => (y < 1 ? SHADED : z > 0 && x < z * 2.6 && y > 11 && y < 25 ? BLOND[2] : lines(x, y, z) ? mix(SKIN_TONE, 0x9a5a4a, 0.36) : SKIN_TONE) }, legs: { shoe: 'bare' }, hands: { L: 'fist', R: 'fist' },
    });
    // Her face, drawn for this card: a soft profile, lids lowered over the water; and the same looking up, with the beginning of a smile.
    for (const up of [0, 1]) k.clay(`face${up}`, { parent: 'f.skull', group: 'f', res: 2.4, soft: 0.6, turn: -1 }, (c) => c.glow(1, () => visage(c, up)));
    // Her hair: parted over the ear, a close cap, and long loose waves in three tones that hang as the earth pulls them. Each bunch swings by itself.
    k.clay('cap', { parent: 'f.skull', group: 'hair', res: 2, soft: 0.5, turn: 0.1 }, cap);
    BUNCH.forEach(({ at: p, locks }, b) => { k.pivot(`bunch${b}`, { ...level('f', POSE, PLACE, 'head', p) }); k.clay(`waves${b}`, { parent: `bunch${b}`, group: 'hair', res: 1.8, soft: 0.4, turn: 0.1 }, (c) => locks.forEach(([pts, w, tone]) => c.tube(pts, [w * 0.5, w * 0.9, w * 1.05, w, w * 0.95, w * 0.7, 0.15], BLOND[tone], 0.8))); });
    // The cloth: threads from the hips over the thighs to the hem, long in front, where it hangs into the pool.
    k.clay('cloth', { parent: 'f.hips', group: 'cloth', res: 1.6, turn: 0.25 }, (c) => c.sheet(Object.assign(cloth, { grid: [66, 14] as const }), 1, (u, v, side) => (side > 0 ? SHADED : v < 0.045 || v > 0.972 || FOLDS.some(([a, b, v0, v1, w]) => { const q = (v - v0) / (v1 - v0); return q > 0 && q < 1 && Math.abs(u - a - (b - a) * q) < w * Math.sin(Math.PI * Math.min(1, q + 0.12)); }) ? 0xbdb4d2 : WHITE)));
    // Her hair lies over the breast from one arm to the other: a thick layer, and long locks on it.
    k.clay('tresses', { parent: 'f.body', group: 'hair', res: 1.9, soft: 0.4, turn: 0.15 }, (c) => {
      c.sheet(facet((u, v) => { const d = -74 + 158 * u, a = TOP(d), y = a + (HEM(u) - a) * v; return lying(d, y, 0.9 + 0.5 * v, 1.2 * v * v); }, 36, 8), 1.2, (u, v) => BLOND[(u * 24 + Math.sin(v * 7 + u * 9) * 0.6) % 1 < 0.3 ? 2 : 1]);
      for (const T of TRESS) { const w = T[7]; c.tube(tress(T, 5), [w * 0.5, w * 0.85, w, w * 1.05, w, w * 1.04, w * 1.02, w * 0.94, w * 0.8, w * 0.5, 0.15], BLOND[T[8]], 0.66); }
    });
    // The pool throws its light up on her shin: a bright edge in front.
    k.clay('edge', { parent: 'f.shinR', group: 'f', res: 1.8, ink: false, shadow: false }, (c) => c.glow(1, () => c.tube([[1.3, -2, 3], [1.7, -9, 3.3], [1.2, -19, 2.5], [0.9, -26.4, 1.9]], [0.6, 1.3, 1.1, 0.7], SKIN_TONE)));
    // Two jugs of red clay.
    const jug = (name: string, hand: 'handL' | 'handR', dir: V3, s: number) => {
      const y = Math.asin(Math.max(-1, Math.min(1, dir[1] / Math.hypot(...dir)))), roll = Math.atan2(-dir[0], dir[1]) * 57.3;
      void y;
      k.clay(name, { ...level('f', POSE, PLACE, hand, [0, -4.6, 0], [0, 0, roll]), group: name, res: 1.8, pop: true, scale: s / SIZE }, (c) => {
        c.lathe(0, 0, 0, [[-33, 0], [-32.6, 5], [-28, 11.6], [-20, 14.4], [-11, 12.6], [-4, 6.4], [2, 4.6], [8, 5], [13, 8.4], [14.4, 8.4], [14.4, 0]], 0xd4603a);
        c.cut(() => c.limb([0, 16, 0], [0, 4, 0], 7, 3, 0x5c2430));
        c.tint(() => { for (let i = 0; i < 15; i++) { const a = i * 2.4, q = -27 + (i % 5) * 4.4; c.ball(Math.sin(a) * 13, q, Math.cos(a) * 13, [2.4, 1.5, 2.4], 0x9c3b2c); } });
      });
    };
    jug('jugR', 'handR', DIP, 0.9); jug('jugL', 'handL', TIP, 0.82);
    // The water runs from lip to pool, and goes on below it, so that she can lift the jug.
    const lipR: V3 = [R0[0] + DIP[0] * LIP_R, R0[1] + DIP[1] * LIP_R, R0[2] + 2], lipL: V3 = [L0[0] + TIP[0] * LIP_L, L0[1] + TIP[1] * LIP_L, L0[2] + 2], floor = ground(WELL[0], WELL[2]);
    stream(k, 'w', [lipR, [lipR[0] + 3, lipR[1] - 6, lipR[2]], [lipR[0] + 4, lipR[1] - 24, lipR[2]], [lipR[0] + 4, POOL - 14, lipR[2]]], { w: 11, end: 13 });
    stream(k, 'v', [lipL, [lipL[0] - 2, lipL[1] - 6, lipL[2]], [lipL[0] - 2.4, lipL[1] - 30, lipL[2]], [lipL[0] - 2.4, floor - 14, lipL[2]]], { w: 7, end: 8 });
    const W: V3 = [lipR[0] + 4, POOL, lipR[2]], V: V3 = [lipL[0] - 2.4, floor, lipL[2]];
    stream(k, 'wf', [[W[0], POOL + 5, W[2] + 1], [W[0], POOL - 1, W[2] + 1]], { w: 13, end: 15, splash: 15 }); stream(k, 'vf', [[V[0], floor + 4, V[2] + 1], [V[0], floor, V[2] + 1]], { w: 8, end: 9, splash: 9 });
    // Rings on the pool: broken strokes, lying a little aslant, so that they go under one after another at the end of their way.
    const ring = (name: string, seed: number) => k.clay(name, { at: [W[0], POOL, W[2]], res: 0.7, ink: false, shadow: false, turn: -1 }, (c) => {
      for (const [R, n, col, w] of [[60, 5, 0x2b5e86, 1.5], [55.6, 4, 0xc4e6ee, 1]] as const) for (let i = 0; i < n; i++) {
        const a0 = ((i + 0.5 * hash(i, seed)) / n) * 6.2832 + seed + (n - 5), L = (4.4 + hash(i, seed + 2)) / n, P = (q: number, e: number): V3 => { const a = a0 + L * q, r = R + e * w * Math.sin(Math.PI * Math.min(1, 0.08 + q * 0.9)); return [Math.sin(a) * r, 0.5 + 1.1 * hash(i, seed + 5) + 0.9 * q, Math.cos(a) * r]; };
        for (let j = 0; j < 12; j++) kite(c, P(j / 12, 1), P(j / 12, -1), P((j + 1) / 12, 1), P((j + 1) / 12, -1), col);
      }
    });
    for (let i = 0; i < RINGS; i++) if (i < 3) ring(`ring${i}`, i * 2 + 1); else k.copy(`ring${i}`, `ring${i % 3}`, { at: [W[0], POOL, W[2]], group: `ring${i}`, shadow: false });
    const F = joint(POSE, PLACE, 'footR'); for (let i = 0; i < 2; i++) k.copy(`step${i}`, `ring${i}`, { at: [F[0] - 6, POOL, F[2] + 4], group: `step${i}`, shadow: false });

    // Flowers in the grass, red and white.
    const dry = (x: number, z: number) => shore(x, z) > 9 && RILLS.every((r) => r(x, z) > 6) && !(x > 14 && x < 104 && z > -50 && z < 22) && !(x < 16 && z > 120 && z < 262), flowers = [0xd8402e, 0xfffaf0, 0xd8402e, 0xf4cf56];
    meadow(k, 'near', { rect: [-60, 30, 210, 330], ground, keep: dry, n: 52, blades: 40, size: 4.6, seed: 5, colors: flowers, res: 1.2 }); meadow(k, 'left', { rect: [-330, -270, 60, -128], ground, keep: dry, n: 44, blades: 40, size: 4.4, seed: 9, colors: flowers }); meadow(k, 'right', { rect: [90, -140, 420, 60], ground, keep: dry, n: 34, blades: 30, size: 4.6, seed: 12, colors: flowers });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = 0.7 * wave(t, 3), [up] = keys(t, HEAD), [spin] = keys(t, [[0, 0], [0.24, 0], [0.3, -0.04], [0.4, 0.9], [0.45, 1], [0.999, 1]]), now = pose(up, breath);
    idle(r, 'f', t, { calm: 0.4, blinks: [], mood: 'sleep' }); strike(r, 'f', POSE, now); r.show('f.face', false);
    const open = up > 0.55 && Math.abs(t - 0.6) > 0.008; r.show('face0', !open); r.show('face1', open);
    // Her hair hangs: it stays back when the head goes, overtakes it, and comes to rest.
    BUNCH.forEach((_, i) => { const [late] = keys(t - 0.022 - 0.012 * i, HEAD), hang = 37 * late + 12 * (late - up); r.turn(`bunch${i}`, 0, 0, hang * [1, 0.6, 1][i] + 1.6 * wave(t, 3, 0.2 * i)); });
    const a = HAND(now, 'handR'), b = HAND(now, 'handL'); r.move('w', a[0] - R0[0], a[1] - R0[1], a[2] - R0[2]); r.move('v', b[0] - L0[0], b[1] - L0[1], b[2] - L0[2]);
    pour(r, 'w', time, { beats: 18 }); pour(r, 'v', time, { beats: 18, phase: 0.4 }); pour(r, 'wf', time, { beats: 18, phase: 0.1 }); pour(r, 'vf', time, { beats: 18, phase: 0.6 });
    for (let i = 0; i < RINGS; i++) { const u = (3 * t + i / RINGS) % 1; r.scale(`ring${i}`, 0.12 + 1.5 * u ** 0.85); r.move(`ring${i}`, 0, -2.6 * Math.max(0, u - 0.66) / 0.34, 0); }
    for (let i = 0; i < 2; i++) { const u = (4 * t + i / 2) % 1; r.scale(`step${i}`, 0.14 + 0.32 * u); r.move(`step${i}`, 0, 0.3 - 1.4 * Math.max(0, u - 0.5), 0); }
    twinkle(r, ['s0', 's1', 's2', 's3', 's5', 's4', 's6'], time);
    r.turn('big', 0, 0, 45 * spin); r.scale('big', 1 + 0.02 * wave(time, 3) + 0.07 * Math.max(0, up));
    moveIbis(r, 'bird', t, { phase: 0.86 });
    r.camera(4 * wave(time, 1), 2.5 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'A3', scale: 'pentatonic', space: 0.7, layers: [{ type: 'fountain', gain: 0.34 }, { type: 'night', gain: 0.22 }, { type: 'harp', gain: 0.24 }, { type: 'pad', gain: 0.16 }], events: [{ type: 'chime', gain: 0.24, at: 0.36 }, { type: 'splash', gain: 0.22, at: [0.111, 0.389, 0.833] }, { type: 'sparkle', gain: 0.18, every: 7 }] },
});
