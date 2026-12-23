/**
 * I The Magician. He draws a spark down out of the sky with the wand, lets it run through him and out at the
 * pointing finger, and where it touches the earth a lily opens.
 * Kept from Smith's card: one hand up and one hand down, the double-ended white wand, the lemniscate over his
 * head, white band, snake for a belt, red mantle over white; cup, coin, sword and staff on the carved table;
 * roses hanging above, roses and lilies below, the yellow air.
 */
import { curve, facet, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { drawnOn } from '../../models/drawn';
import { table } from '../../models/furniture';
import { turf } from '../../models/nature';
import type { Joint } from '../../models/figure';
import { carve, idle, lay, level, offer, person, POSES, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { bush, flower, garland, nod, type Deck } from '../../models/plants';
import { cup, pentacle, sword, wand } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 80, H = 341, TILT = 7, BACK = 15;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const RED = 0xd3312b, WHITE = 0xf3efe6, SPARK = 0xfffbe0;

const TALL = 2.05, TOP = on(-11, 263, -34), PLACE: Place = { at: [TOP[0], BACK, -34], scale: TALL, rot: [0, 2, 0] };
/** `up`: the wand is lifted into the sky; `down`: the finger presses toward the earth. */
const stand = (up: number, down: number): Pose => {
  const p: Pose = { ...POSES.stand, body: [-1.5 * up, 0, 0], head: [3 - 9 * up + 9 * down, 4 + 8 * down - 8 * up, 0] }, R = on(-71, 291, -22), L = on(59, 150, -4);
  return offer(reach(p, PLACE, 'handR', [R[0] + 3 * up, R[1] + 10 * up, R[2]], { grip: [0.02, 1, 0], bend: [-1, -0.5, 0.1] }), PLACE, 'handL', [L[0], L[1] - 5 * down, L[2] + 2 * down], { fingers: [0.42, -1, 0.35], palm: [-0.7, -0.4, -0.5], bend: [0.6, -1, -0.6] });
};
const POSE = stand(0, 0);

// ---- his clothes, traced from the scan in card units
type Line = readonly [points: readonly P2[], width?: number];
const INK = 0x6e1826, LINING = 0x8f1f2c, SHADE = 0xcfc2d4, STROKE = 0x6a5876;
/** The red robe in two halves. Each begins at its open edge, goes out over the arm, and round behind him to the middle of his back. */
const ROBE_R: readonly (readonly V3[])[] = [
  [[-19, 213, -22], [-26, 223, -25], [-33, 237, -26], [-46, 244, -30], [-33, 237.4, -30], [-26, 223.4, -31], [-10, 214, -42]],
  [[-25, 198, -12], [-33, 199, -12], [-43, 201, -17], [-54, 203, -31], [-44, 200, -48], [-28, 200, -57], [-10, 202, -58]],
  [[-26, 150, -9], [-33, 150, -9], [-42, 150, -15], [-52, 150, -32], [-43, 150, -54], [-28, 150, -62], [-10, 150, -64]],
  [[-27, 85, -20], [-34, 85, -20], [-43, 85, -24], [-51, 85, -35], [-44, 85, -58], [-28, 85, -68], [-10, 85, -70]],
  [[-28, 27, -21], [-35, 27, -21], [-44, 28, -25], [-51, 31, -36], [-45, 39, -62], [-28, 42, -72], [-10, 43, -74]]];
const ROBE_L: readonly (readonly V3[])[] = [
  [[-2, 213, -22], [11, 218, -29], [27, 200, -30], [44, 181, -26], [27, 200.4, -33], [11, 218.4, -34], [-10, 214, -42]],
  [[5, 190, -12], [17, 188, -11], [31, 180, -14], [46, 170, -21], [34, 176, -50], [12, 188, -57], [-10, 192, -58]],
  [[6.5, 150, -9], [18, 150, -7], [32, 150, -11], [44.5, 150, -28], [34, 150, -54], [12, 150, -62], [-10, 150, -64]],
  [[7, 85, -6], [19, 85, -4], [33, 85, -9], [43.5, 85, -32], [34, 85, -58], [12, 85, -68], [-10, 85, -70]],
  [[8, 22, -3], [20, 21, -1], [34, 23, -8], [43, 31, -34], [34, 39, -62], [12, 42, -72], [-10, 43, -74]]];
/** Smith's long folds: they stop and start again, and hardly two are of a length. */
const FOLDS_R: readonly Line[] = [[[[-39, 221], [-40.4, 190], [-40, 150], [-40.6, 96]], 1.2], [[[-31.6, 214], [-33, 192], [-32.6, 172]], 1.2], [[[-29, 186], [-29.6, 160], [-29.8, 118]], 1], [[[-46.6, 176], [-46, 150], [-46.6, 92]], 1.2], [[[-48.4, 228], [-50.4, 210], [-49, 190]], 2]];
const FOLDS_L: readonly Line[] = [[[[12.6, 203], [12.2, 188], [12.6, 172]], 1.2], [[[24, 193], [23.6, 176]], 1.4], [[[11, 160], [11.6, 138], [11.8, 108]], 1.2], [[[23.4, 166], [24.6, 142], [25, 104]], 1.2], [[[37.4, 162], [35.4, 146], [36.4, 124], [39.8, 106]], 1.1], [[[31, 150], [30.4, 130]], 1], [[[28, 86], [30, 62], [31, 38]], 1.1], [[[15, 80], [16, 60]], 1.1]];
/** The hollows beside them, a deeper red. */
const HOLLOW_R: readonly Line[] = [[[[-37.4, 214], [-38, 180], [-37.8, 140], [-38.4, 96]], 2.2], [[[-43.6, 170], [-43.4, 130], [-44, 92]], 1.8]], HOLLOW_L: readonly Line[] = [[[[14.8, 199], [14.8, 150], [14.6, 96]], 2], [[[26.6, 186], [27.6, 140], [28, 90], [31, 36]], 2.6]];
/** The white tunic: smooth on the breast, gathered into the snake, and falling from it in short pleats. */
const TUNIC: readonly (readonly V3[])[] = [
  [[-31, 207, -24], [-20, 205, -14.6], [-10.5, 204, -12.6], [-1, 205, -14.6], [10, 207, -24]],
  [[-33, 180, -24], [-22, 180, -11.6], [-10.5, 180, -9], [1, 180, -11.6], [12, 180, -24]],
  [[-32, 159, -24], [-22, 158, -10.4], [-10.5, 157, -7.6], [1, 158, -10.4], [11, 159, -24]],
  [[-30, 151, -26], [-20, 150, -15], [-10.5, 149.4, -12.6], [-1, 150, -15], [9, 151, -26]]];
const SKIRT: readonly (readonly V3[])[] = [
  [[-30, 150, -26], [-20, 149, -14], [-10.5, 148.4, -11.6], [-1, 149, -14], [9, 150, -26]],
  [[-33, 122, -26], [-22, 120, -13], [-10.5, 119, -8.6], [1, 120, -11], [12, 122, -24]],
  [[-35, 84, -28], [-23, 84, -21], [-10.5, 84, -13], [2, 84, -8], [14, 84, -22]],
  [[-36, 28, -28], [-24, 27, -21], [-10.5, 24, -12], [3, 22, -5], [15, 26, -20]]];
const GATHER: readonly Line[] = [[[[-23.4, 199], [-24, 180], [-23.4, 162]], 1.8], [[[-18.6, 150], [-19.4, 163], [-18.4, 177]], 1.1], [[[-12.6, 150], [-13.6, 161]], 1], [[[-3.4, 150], [-2.8, 162], [-4, 173]], 1.2], [[[2.4, 151], [3, 166]], 1.1]];
/** The square neck, bordered. */
const NECK: readonly Line[] = [[[[-23, 203.6], [-16, 202.6], [-10.5, 202.4], [-4, 202.6], [3, 203.6]], 1.1]];
const PLEATS: readonly Line[] = [[[[-22.4, 147], [-22.8, 132]]], [[[-18.6, 146], [-18, 118]], 1], [[[-14.6, 145], [-15, 135]]], [[[-8, 145], [-7.4, 126]], 1], [[[-4.6, 145], [-4.8, 134]]], [[[-1.4, 145], [-0.8, 121]], 1], [[[2.6, 143], [3.4, 130]]], [[[-12, 122], [-12.4, 70]], 0.9], [[[0, 102], [0.6, 50]], 0.9]];
const DROOP: readonly Line[] = [[[[-56, 254], [-53.6, 242]]], [[[-51, 246], [-50, 232]]], [[[-46.6, 240], [-46, 222]]], [[[-42, 236], [-42.4, 228]]]];

/**
 * Cloth in a few flat planes, hung on a joint, with pen strokes lying on it that swell and thin out. `rows` run across it from top to hem;
 * a robe goes `round`: its rows begin at the open edge, and the strokes keep to the front half.
 */
const drape = (k: Kit, name: string, joint: Joint, rows: readonly (readonly V3[])[], o: { nu: number; nv: number; fold: number; color: number; back: number; ink: readonly (readonly [readonly Line[], number])[]; round?: boolean; group: string; amp?: V3 }): void => {
  const { nu, nv, fold, round } = o, B = spot(POSE, PLACE, joint), card = (u: number, v: number): V3 => curve(rows.map((r) => curve(r, u * (r.length - 1))), v * (rows.length - 1));
  const plane = facet((u, v): V3 => { const p = card(u, v), i = Math.round(u * nu), q = on(p[0], p[1], p[2] + (i & 1 ? 1 : -1) * fold * (0.25 + v) * (0.6 + 0.7 * hash(i, 4))); return [(q[0] - B[0]) / TALL, (q[1] - B[1]) / TALL, (q[2] - B[2]) / TALL]; }, nu, nv);
  const most = round ? 0.5 : 1, way = card(most * 0.6, 0.5)[0] > card(most * 0.4, 0.5)[0] ? 1 : -1, front = -way;
  /** The point of the cloth that is seen at (x, y) of the card. */
  const find = (x: number, y: number, over: number): V3 => {
    let u = most / 2, v = 0.5;
    for (let n = 0; n < 5; n++) { let a = 0, b = 1; for (let i = 0; i < 11; i++) { v = (a + b) / 2; if (card(u, v)[1] > y) a = v; else b = v; } a = 0; b = most; for (let i = 0; i < 11; i++) { u = (a + b) / 2; if ((card(u, v)[0] - x) * way < 0) a = u; else b = u; } }
    const p = plane(u, v); return [p[0], p[1], p[2] + over];
  };
  k.pivot(name, { parent: `m.${joint}`, rot: level('m', POSE, PLACE, joint).rot, group: o.group });
  k.clay(`${name}.cloth`, { parent: name, group: o.group, res: 1.6, turn: 0.2, ...(o.amp && { wave: { from: [0, 30, 0] as V3, along: [0, -80, 0] as V3, amp: o.amp, cycles: 2, waves: 0.6 } }) }, (c) => {
    c.sheet(Object.assign(plane, { exact: true }), 1, (_u, _v, side) => (side === front ? o.color : o.back));
    for (const [layer, [lines, ink]] of o.ink.entries()) for (const [p, w = 0.8] of lines) {
      const P = p.map(([x, y]): V3 => [x, y, 0]), n = Math.max(3, Math.round(Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) / 7)), end = P.length - 1;
      const rim = Array.from({ length: n + 1 }, (_, j) => { const q = j / n, m = curve(P, q * end), a = curve(P, Math.max(0, q - 0.02) * end), b = curve(P, Math.min(1, q + 0.02) * end), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = w * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.8 * q) ** 0.8)); return [-1, 1].map((e) => find(m[0] - (e * r * (b[1] - a[1])) / l, m[1] + (e * r * (b[0] - a[0])) / l, 0.9 + 0.35 * layer)); });
      c.sheet(Object.assign((u: number, v: number): V3 => rim[Math.round(v * n)][Math.round(u)], { grid: [1, n] as const, exact: true }), 0.3, ink);
    }
  });
};

// ---- his face, drawn: a head of a few planes, and thin strokes laid on it
const HEAD = {
  side: [[4.9, 15], [6.1, 11.8], [5.5, 9.7], [5.9, 6], [6.4, 5], [6.1, 4.2], [6.2, 3.4], [5.6, 2.4], [6, 0.8], [4.8, -0.9], [0.2, 1.6], [-2.4, 3], [-7, 7], [-7.7, 12], [-5, 16.6], [0, 18.2], [3.2, 17.2]],
  front: [[0, 18.2], [3.2, 17.6], [5.2, 15], [5.6, 11], [5.3, 7.4], [4.5, 3.4], [2.5, -0.2], [1.3, -0.9], [0, -0.9]], plan: [[0, 7.4], [1.9, 6.9], [3.7, 5], [5.2, 2.2], [5.7, -1], [5.2, -5], [2.6, -7.8], [0, -7.9]],
  nose: [[4.8, 11], [6, 10.6], [8.2, 6.8], [7.8, 5.9], [4.8, 5.6]], noseW: [[0.45, 11], [0.6, 8.6], [1.1, 6.6], [0.85, 5.6]],
} satisfies Record<string, P2[]>;
/** Puts strokes on a head, full in the middle and thin at the ends; or, with `low`, fills the field between two lines (`w` then lifts it over the one before). */
const pencil = (c: Clay, h: typeof HEAD) => {
  const whole = (p: P2[]) => poly([[-2, p[0][1]], ...p, [-2, p[p.length - 1][1]]]), S = poly(h.side), F = whole(h.front), P = whole(h.plan), N = poly(h.nose), W = whole(h.noseW);
  const skin = (x: number, y: number, d: number): V3 => { const X = Math.abs(x); let z = 9; while (z > 0 && Math.min(Math.max(S(z, y), F(X, y), P(X, z)), Math.max(N(z, y), W(X, y))) > 0) z -= 0.08; return [x, y, z + d]; };
  const at = (q: readonly P2[], v: number) => curve(q.map(([x, y]): V3 => [x, y, 0]), v * (q.length - 1));
  return (col: number, w: number, p: readonly P2[], low?: readonly P2[]): void => { c.sheet(Object.assign((u: number, v: number): V3 => { const a = at(p, v), b = low && at(low, v), t = at(p, Math.min(1, v + 0.02)), q = at(p, Math.max(0, v - 0.02)), l = Math.hypot(t[0] - q[0], t[1] - q[1]) || 1, r = ((1 - 2 * u) * w * (0.35 + 0.65 * Math.sin(Math.PI * (0.1 + 0.8 * v)))) / l; return b ? skin(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0.12 + w) : skin(a[0] - r * (t[1] - q[1]), a[1] + r * (t[0] - q[0]), 0.24); }, { grid: [low ? 3 : 1, 10] as const, exact: true }), 0.12, col); };
};
/** Awake he looks straight at us, brows level, sure of what he is about to do. One side of the face lies in shade. */
const SKIN = 0xf0b48a, DIM = 0xbf7d66, LASH = 0x2e1c28;
const visage = (shut: boolean) => (c: Clay): void => {
  const draw = pencil(c, HEAD), edge = (y: number) => 1.4 + 2.8 * ease(Math.min(1, Math.max(0, (y + 1) / 9)));
  carve(c, HEAD.side, HEAD.front, HEAD.plan, (x, y) => (x > edge(y) ? DIM : SKIN));
  carve(c, HEAD.nose, HEAD.noseW, [[0, 9], [1.5, 9], [1.5, 4], [0, 4]], (x, y) => (x > 0.25 || y < 6 ? DIM : SKIN));
  for (const s of [1, -1]) {
    const m = (p: readonly P2[]): P2[] => p.map(([x, y]) => [s * x, y]);
    draw(LASH, 0.52, m([[0.8, 10.35], [2.2, 10.75], [3.7, 10.95], [5.2, 10.55]]));
    if (shut) { draw(LASH, 0.36, m([[1.1, 8.8], [2.2, 8.3], [3.6, 8.25], [4.9, 8.75]])); continue; }
    draw(0xf3d8bd, 0, m([[1.5, 9.1], [2.9, 9.4], [4.3, 9]]), m([[1.7, 8.55], [2.9, 8.25], [4.1, 8.5]])); draw(LASH, 0.08, m([[2.2, 9.4], [3.6, 9.4]]), m([[2.35, 8.02], [3.45, 8.02]])); draw(LASH, 0.36, m([[1.1, 8.9], [2.1, 9.4], [3.5, 9.45], [4.9, 8.8]]));
  }
  // The straight line of the nose, as Smith has it; the mouth closed, and the least bit surer at one corner.
  draw(0x8f5148, 0.26, [[0.75, 10], [0.62, 8.2], [1, 6.6], [0.8, 5.9]]); draw(0x7c3f38, 0.34, [[-2, 4.08], [-0.7, 4.04], [0.8, 4.08], [2.1, 4.3]]); draw(DIM, 0.24, [[-1, 3], [0, 2.85], [1, 3]]);
};
/** Dark hair, cut anyhow: a cap with some light on it, and locks that fall past the band to the jaw and turn out at the ends, no two alike. */
const mane = (c: Clay): void => {
  const HAIR = 0x2a2028, SHINE = 0x5d4d59, GLINT = [[-5, 16.6, -3.8, 18], [-3.4, 16.2, -2.6, 17.4], [-1.9, 17.6, -0.4, 18.7], [1.8, 16.2, 2.9, 17.5], [3.9, 16, 4.6, 16.9]];
  carve(c, [[4.4, 13.6], [6.4, 14.2], [5.2, 17.4], [0.6, 19.9], [-5, 18.6], [-8.9, 13], [-8.8, 6], [-6.6, 2.4], [-3, 2.6], [-0.8, 5.6], [0.8, 9.4], [2.6, 12.8]], [[0, 19.9], [2, 19.2], [3.4, 19.3], [6, 16.6], [6.9, 12.4], [6.9, 5], [5.6, 2.2], [0, 2.2]], [[0, 8.6], [3, 8], [5.4, 5.6], [6.9, 1.6], [7, -3], [5.6, -7], [2.6, -9.2], [0, -9.4]],
    (x, y, z) => (z > 0 && GLINT.some(([ax, ay, bx, by]) => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) < 0.42 - 0.2 * t; }) ? SHINE : HAIR));
  for (const [a, low, out, w] of [[58, 6.4, 0.8, 0.9], [74, 3.4, 2.6, 1.3], [92, 0.6, 3.6, 1.4], [112, 2.2, 3.4, 1.4], [134, -0.6, 2.6, 1.6], [158, -1.6, 2, 1.8], [182, -0.8, 1.8, 1.9], [206, -1.8, 2.2, 1.8], [230, -0.2, 2.6, 1.6], [250, 1.6, 3.6, 1.4], [270, -0.2, 3.4, 1.4], [288, 3, 2.8, 1.3], [303, 5.8, 1, 0.9]]) {
    const r = (a * Math.PI) / 180, X = Math.sin(r), Z = Math.cos(r), P = (d: number, y: number): V3 => [X * d * 0.86, y, Z * d - 0.9];
    c.tube([P(6, 15), P(7.3, 11), P(8.2, (10 + low) / 2), P(8.6, low + 1.8), P(8.6 + out, low - 0.6)], [0.8, w, w * 1.1, w * 0.8, 0.12], HAIR, 0.6);
  }
  // A few strands that have slipped out from under the band.
  for (const [x, y, dx, dy] of [[-3.4, 12.8, -0.8, -2.2], [-1.4, 12.8, 0.6, -1.3], [2.8, 12.8, 0.9, -1.7]]) c.tube([[x, y, 7.4 - 0.16 * x * x], [x + dx * 0.4, y + dy * 0.6, 7.3 - 0.16 * x * x], [x + dx, y + dy, 6.8 - 0.16 * (x + dx) ** 2]], [0.5, 0.42, 0.1], HAIR, 0.6);
};

/** The way the spark takes: wand, hand, arm, heart, arm, finger, earth. Points and the moment it passes. */
const TIP = on(-73, 326, -20), EARTH = on(71, 34, 52);
const WAY: readonly (readonly [number, V3])[] = (() => {
  const P = stand(1, 0.4), f = (p: V3, z = 13): V3 => [p[0], p[1], p[2] + z], tip = spot(P, PLACE, 'handL', [0, -11, 3]);
  return [[0.25, [TIP[0] + 3, TIP[1] + 10, TIP[2]]], [0.29, f(spot(P, PLACE, 'handR'), 10)], [0.33, f(spot(P, PLACE, 'foreR'))], [0.37, f(spot(P, PLACE, 'armR'))], [0.41, f(spot(P, PLACE, 'body', [0, 22, 8]), 6)], [0.45, f(spot(P, PLACE, 'armL'), 18)], [0.49, f(spot(P, PLACE, 'foreL'))], [0.53, f(tip, 3)], [0.58, [EARTH[0], EARTH[1], EARTH[2]]]];
})();
const along = (t: number): V3 => { const [, x, y, z] = [0, ...keys(Math.max(WAY[0][0], Math.min(t, 0.58)), WAY.map(([u, p]) => [u, ...p]))]; return [x, y, z]; };

/** The same plant again: its parts are shared, only its place is its own. */
const again = (k: Kit, n: string, of: string, at: V3, scale = 1, turn = 0, parts = ['mass', 'leaves', 'deck']): void => { k.pivot(n, { at, scale, rot: [0, turn, 0] }); for (const q of parts) k.copy(`${n}.${q}`, `${of}.${q}`, { parent: n }); };
/** A star of light with four points. */
const star = (k: Kit, n: string, at: V3, r: number, like?: string) => (like ? k.copy(n, like, { at }) : k.clay(n, { at, group: n, ink: false, shadow: false, res: 1.6, pop: true }, (c) => c.glow(4, () => c.prism(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, q = i & 1 ? r * 0.17 : i % 4 ? r * 0.7 : r; return [Math.sin(a) * q, Math.cos(a) * q] as const; }), 'z', -0.4, 0.4, SPARK))));

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xf7e78e], [0, 0xf8e780], [0.2, 0xf6df5c], [0.6, 0xf2d03e], [1, 0xe9b930]] });
    k.light({ dir: [-0.42, 0.62, 0.68], tones: 'day', ink: 0.6, area: { r: 210, at: [0, 140, 0] }, fog: { color: 0xf6e47c, near: 660, far: 1500, max: 0.86 } });
    k.world({ eye: [-10, 128, 540], at: [0, 172, 0], fit: [262, 350], yaw: 40, pitch: [-8, 36] });
    k.lamp({ at: [EARTH[0], EARTH[1] + 16, EARTH[2] + 16], color: 0xfff1a8, radius: 70, power: 0.5 });
    k.lamp({ at: [TIP[0], TIP[1], TIP[2] + 24], color: 0xfff1a8, radius: 80, power: 0.5 });

    // A garden without an end, in yellow air.
    const height = (x: number, z: number) => (z < 0 ? BACK : BACK * (1 - ease(Math.min(1, z / 90)))) + (z < -160 ? 10 * Math.sin(x / 130 + 1) * Math.sin(z / 170) * Math.min(1, (-160 - z) / 200) : 0);
    k.land({ rect: [-1500, -1500, 1500, 520], cell: 22, height, color: turf([0xc3c04e, 0xaab246, 0x8ea043], { size: 60 }) });
    const deck = (roses: number, lilies: number, r = 8.5): Deck[] => [['rose', roses, r, 0xd8342c], ['lily', lilies, r * 1.25]];
    bush(k, 'hedge', { at: [-330, height(-330, -230), -230], w: 190, h: 74, d: 44, leaf: 15, seed: 5, form: 'hedge', far: true, deck: deck(9, 4, 9) });
    for (const [i, [x, z, s]] of [[330, -250, 1], [-150, -520, 1], [110, -560, 1.1], [420, -540, 1.2], [-480, -540, 1.2], [-20, -860, 1.3], [-420, -900, 1.4], [380, -900, 1.4], [-430, 60, 1], [440, 60, 1.05]].entries()) again(k, `hedge${i}`, 'hedge', [x, height(x, z) - 3, z], s, Math.abs(x) > 425 && z > 0 ? (x > 0 ? -72 : 72) : (hash(i, 2) - 0.5) * 20);

    // The bower: laths, and roses wound over them.
    const POLE = 0xc99a4a, W = 119, Z = 26, HIGH = 352;
    k.clay('lath', { group: 'lath', res: 0.8, soft: 0.3, shadow: false }, (c) => {
      for (const s of [-1, 1]) for (const z of [Z, Z - 38]) c.box(s * W, HIGH / 2, z, 7, HIGH, 7, 0.4, POLE);
      for (const z of [Z, Z - 38]) c.box(0, HIGH + 1, z, W * 2 + 34, 5, 5, 0.3, POLE);
      for (let i = 0; i < 9; i++) c.box(-W + (i * W) / 4, HIGH + 5.6, Z - 19, 4, 4, 62, 0.3, mix(POLE, 0xffffff, 0.12));
      for (const s of [-1, 1]) for (let y = 40; y < HIGH - 20; y += 46) c.box(s * W, y, Z - 19, 3, 3, 40, 0.2, POLE);
    });
    const R = (u: number, v: number, r = 8.6): Deck => ['rose', [u, v], r, 0xd8342c], hang = { r: 11, leaf: 13, loose: 1.2, wind: 0.7 };
    garland(k, 'left', [on(-92, 246, 32), on(-93, 285, 33), on(-97, 325, 32), on(-86, 346, 32), on(-58, 345, 33)], { ...hang, seed: 3, deck: [R(0.03, 0, 6), R(0.24, 0.1), R(0.46, -0.3), R(0.7, -0.4), R(0.98, 0.2)] });
    garland(k, 'mid', [on(-62, 349, 34), on(-34, 338, 36), on(0, 348, 34), on(34, 344, 34), on(70, 340, 34)], { ...hang, r: 9, seed: 7, deck: [R(0.22, -0.2, 9.4), R(0.86, -0.3, 8)] });
    garland(k, 'right', [on(62, 347, 32), on(88, 338, 33), on(92, 300, 34), on(89, 262, 34), on(89, 212, 34)], { ...hang, seed: 9, deck: [R(0.17, 0.4), R(0.5, -0.1, 9.4), R(0.88, 0, 5)] });
    garland(k, 'poleL', [[-W, 6, Z + 4], [-W - 4, 90, Z + 5], [-W + 3, 180, Z + 5], [-W - 2, 270, Z + 4], [-W, 350, Z + 4]], { ...hang, r: 9, seed: 12, deck: [['rose', 7, 8, 0xd8342c]] }); again(k, 'poleR', 'poleL', [W * 2, 0, 0], 1, 0, ['core', 'leaves', 'deck']);
    garland(k, 'roof', [[-W - 10, HIGH + 8, Z - 38], [-40, HIGH + 12, Z - 30], [40, HIGH + 10, Z - 40], [W + 10, HIGH + 9, Z - 34]], { ...hang, r: 13, seed: 14, deck: [['rose', 6, 8, 0xd8342c]] });

    // The Magician.
    person(drawnOn(k, { 'm.face': visage(false), 'm.blink': visage(true), 'm.hair': mane }, { 'm.face': { turn: -0.7, shadow: false }, 'm.blink': { turn: -0.7, shadow: false }, 'm.hair': { res: 2.6 } }), 'm', POSE, {
      ...PLACE, skin: SKIN, face: { mood: 'calm', lips: 0xc4604c }, hair: { style: 'bob', color: 0x2a2028 },
      top: { color: WHITE, sleeves: 'tight', neck: 'round' }, hands: { R: 'fist', L: 'point' },
    });
    for (const [n, rows, ink, hollow] of [['robeR', ROBE_R, FOLDS_R, HOLLOW_R], ['robeL', ROBE_L, FOLDS_L, HOLLOW_L]] as const) drape(k, n, 'body', rows, { nu: 24, nv: 8, fold: 1.5, color: RED, back: LINING, ink: [[hollow, 0xad2527], [ink, INK]], round: true, group: 'm.robe', amp: [0.5, 0, 0.7] });
    drape(k, 'tunic', 'body', TUNIC, { nu: 14, nv: 5, fold: 0.7, color: WHITE, back: SHADE, ink: [[GATHER, SHADE], [NECK, STROKE]], group: 'm.tunic' });
    drape(k, 'skirt', 'hips', SKIRT, { nu: 18, nv: 6, fold: 1.5, color: WHITE, back: SHADE, ink: [[PLEATS, STROKE]], group: 'm.tunic', amp: [0.3, 0, 0.5] });
    // White sleeves: bunched at the wrist that points, loose on the arm that is up, where the end of it hangs over the red.
    const folds = (n: number, from: number, to: number, slant: number) => (x: number, y: number, z: number) => { const i = (Math.atan2(x, z) / 6.28319 + 1) * n + slant * y, j = Math.floor(i); return i - j < 0.24 && y > from + 5 * hash(j, 1) && y < to - 5 * hash(j, 2) ? STROKE : WHITE; };
    k.clay('sleeveR', { parent: 'm.foreR', group: 'm.white', res: 1.8, turn: 0.2 }, (c) => c.plate([[-15, 3.4, 3.6], [-12, 5, 5], [-5, 6.2, 6.2], [1, 7, 6.8], [4, 5, 5]], folds(8, -13, 3, 0.03), { n: 9 }));
    k.clay('sleeveL', { parent: 'm.foreL', group: 'm.white', res: 2.2, turn: 0.2 }, (c) => c.plate([[-15.6, 4.3, 4.4], [-13, 4, 4.2], [-9, 5, 5.2], [-2, 5.4, 5.4]], (x, y) => (((y + 0.35 * x) / 2.9 + 20) % 1 < 0.3 && y > -14.6 ? STROKE : WHITE), { n: 9 }));
    for (const q of ['L', 'R'] as const) k.clay(`shoulder${q}`, { parent: `m.arm${q}`, group: 'm.robe', res: 1.4 }, (c) => c.limb([0, 0, 0], [0, q === 'L' ? -12 : -15, 0], 5.6, q === 'L' ? 5.4 : 6.2, RED));
    drape(k, 'droop', 'foreR', [[[-58, 262, -19], [-51, 250, -18], [-44, 238, -17], [-37, 234, -17]], [[-60, 254, -20], [-55, 238, -17], [-48, 226, -15], [-41, 228, -15]], [[-60.4, 252, -20], [-56, 233, -17], [-46, 214, -14], [-42, 224, -14]]], { nu: 8, nv: 4, fold: 0.8, color: WHITE, back: SHADE, ink: [[DROOP, STROKE]], group: 'm.white' });
    k.clay('band', { parent: 'm.skull', group: 'band', res: 2.4 }, (c) => c.plate([[12.3, 7.6, 8.9, 0, -0.9], [14.5, 7.6, 8.9, 0, -0.9]], WHITE, { n: 16 }));
    // The snake that holds its own tail.
    k.clay('snake', { parent: 'm.body', at: [0, 0.6, 2.8], group: 'snake', res: 2.2, soft: 0.3 }, (c) => { c.plate([[-1.2, 12.4, 9.2, 0, 0], [2.2, 12.2, 9, 0, 0]], (x) => (Math.floor(x / 1.6) & 1 ? 0x3f86a2 : 0x6fb6c8), { n: 20 }); c.limb([-3.4, 1.4, 9.6], [4.6, -0.6, 10.2], 1.7, 1.2, 0x5aa2ba); c.limb([-4.6, 1.8, 9.6], [-2, 1.2, 10], 2.1, 1.7, 0x3f86a2); c.limb([4.4, -0.6, 10], [8, -5.4, 9], 1.1, 0.4, 0x5aa2ba); c.ball(-4.4, 2.8, 11.2, 0.5, 0x1f2030); });
    // White, and the same at both ends: as above, so below.
    k.clay('rod', { ...level('m', POSE, PLACE, 'handR', [0, -4.6, 0], [0, 0, 1]), group: 'rod', res: 2.6, soft: 0.3 }, (c) => { c.limb([0, -12, 0], [0, 14, 0], 1.55, 1.55, WHITE); for (const s of [-1, 1]) { const y = s < 0 ? -12 : 14; c.lathe(0, 0, 0, ([[0, 2.3], [1.2, 2.3], [2, 1.5], [3, 2.1], [4.6, 1.8], [6.6, 0.2]] as const).map(([a, r]) => [y + s * a, r]), WHITE); } });

    // Endless: a ribbon of ink over his head, and a bead of light that never stops going round it.
    const O = on(-10, 271, -20); k.pivot('ever', { at: O });
    k.clay('loop8', { parent: 'ever', group: 'loop8', res: 1.6, ink: false }, (c) => { const at = (i: number): V3 => { const a = (i / 40) * 6.28319; return [20 * Math.sin(a), 7.6 * Math.sin(2 * a), 2.4 * Math.cos(a)]; }; for (let i = 0; i < 40; i++) { const w = 1.05 + 0.75 * Math.abs(Math.sin((i / 40) * 6.28319)); c.limb(at(i), at(i + 1), w, w, 0x33242e); } });
    k.clay('bead0', { parent: 'ever', group: 'bead0', ink: false, shadow: false, res: 2, pop: true }, (c) => c.glow(4, () => c.ball(0, 0, 0, 3.2, SPARK))); for (let i = 1; i < 5; i++) k.copy(`bead${i}`, 'bead0', { parent: 'ever', scale: 1 - i * 0.16 });

    // The table and the four tools.
    const S = 1.66, DESK: V3 = [-82, BACK - 2, 12]; table(k, 'desk', { at: DESK, scale: S, w: 90, h: 55, d: 40, rot: [0, -12, 0] });
    const Y = BACK - 2 + 55 * S, T = (x: number, y: number, z: number): V3 => { const a = (-12 * Math.PI) / 180; return [DESK[0] + x * Math.cos(a) + z * Math.sin(a), Y + y, DESK[2] - x * Math.sin(a) + z * Math.cos(a)]; };
    cup(k, 'cup', { at: T(20, 0, 2), stand: true, h: 66 });
    k.clay('rest', { at: T(-9, 0, -4), rot: [0, 6, 0], group: 'rest', res: 1 }, (c) => c.prism([[-9, 0], [13, 0], [-9, 13]], 'x', -11, 11, 0x8d2a34));
    pentacle(k, 'coin', { at: T(-9, 12.5, 3), rot: [-58, 6, 0], r: 17 });
    const flat = (x: number, z: number): V3 => lay([x, 0, z], [0, 1, 0.42]);
    sword(k, 'blade', { at: T(76, 3.2, -14), rot: flat(-1, -0.12), kind: 'plain', size: 0.92, grip: 0x4b8fae });
    wand(k, 'staff', { at: T(20, 3.4, 26), rot: lay([1, 0.01, 0.17], [0, 0.5, 1]), length: 150, thick: 3.3, leaves: 1, seed: 4, wood: 0xd59a45 });

    // Roses and lilies.
    const L = (x: number, y: number, r = 11): Deck => ['lily', [x, y], r], Q = (x: number, y: number, r = 9): Deck => ['rose', [x, y], r, 0xd8342c];
    bush(k, 'bedL', { at: [-74, -8, 66], w: 92, h: 64, d: 34, leaf: 12, seed: 2, deck: [L(-10, 58, 12), Q(12, 32), Q(-34, 22, 7), Q(38, 14, 8)] });
    bush(k, 'bedM', { at: [4, -8, 58], w: 78, h: 92, d: 36, leaf: 12, seed: 8, deck: [Q(-6, 78, 10.5), L(24, 60, 13), L(14, 34, 11), Q(-26, 40, 8), Q(10, 12, 8)] });
    bush(k, 'bedR', { at: [80, -8, 60], w: 84, h: 58, d: 34, leaf: 12, seed: 6, deck: [Q(-16, 46, 9.5), Q(28, 30, 7), ['rose', 2, 7, 0xd8342c]] });
    for (const [i, [x, z, s, of]] of [[-176, 40, 1, 1], [172, 34, 0.95, 0], [-250, 90, 1.1, 0], [246, 96, 1.15, 1]].entries()) again(k, `bed${i}`, of ? 'bedM' : 'bedL', [x, height(x, z) - 8, z], s, x > 0 ? -24 : 24);
    flower(k, 'gift', { at: [EARTH[0], EARTH[1] - 6, EARTH[2] + 6], kind: 'lily', h: 26, r: 15, leaves: 0, face: [-0.1, 0.5, 1] });

    // Light.
    k.clay('spark0', { group: 'spark0', ink: false, shadow: false, res: 2, pop: true }, (c) => { c.glow(3, () => c.ball(0, 0, 0, 6, 0xffc52e)); c.glow(4, () => c.ball(0, 0, 3.4, 4.4, SPARK)); }); for (let i = 1; i < 12; i++) k.copy(`spark${i}`, 'spark0', { group: `spark${i}` });
    star(k, 'high', [TIP[0] + 1, TIP[1] - 3, TIP[2] + 34], 22); star(k, 'low', [EARTH[0], EARTH[1] + 18, EARTH[2] + 24], 30, 'high');
    for (const [n, p] of [['g0', T(12, 63, 16)], ['g1', T(-16, 22, 14)], ['g2', T(34, 9, -4)], ['g3', T(78, 9, 30)]] as const) star(k, n, p, 11, 'high');
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The wand goes up to it; the finger sends it down.
    const [up, down] = keys(t, [[0, 0, 0], [0.08, -0.15, 0], [0.2, 1, 0], [0.34, 0.85, 0.1], [0.46, 0.5, 0.3], [0.54, 0.3, 1.15], [0.6, 0.25, 1], [0.72, 0.1, 0.8], [0.92, 0, 0]]);
    idle(r, 'm', t, { calm: 0.7 }); strike(r, 'm', POSE, stand(up, down));
    for (const [i, n] of ['robeR', 'robeL', 'skirt'].entries()) r.turn(n, 0.35 * wave(t, 2, 0.2 + 0.1 * i), 0, 0.4 * wave(t, 2, 0.1 * i));
    r.move('high', 3 * up, 10 * up, 0); r.scale('high', 0.05 + 1.1 * bump(t, 0.12, 0.31) * (0.8 + 0.2 * wave(t, 20))); r.show('high', t > 0.12 && t < 0.31); r.lamp(1, 2.2 * bump(t, 0.1, 0.36));
    for (let i = 0; i < 12; i++) { const u = t - i * 0.0075, on = u > WAY[0][0] && t < 0.6; r.show(`spark${i}`, on); if (on) { const p = along(u); r.move(`spark${i}`, p[0], p[1], p[2]); r.scale(`spark${i}`, (1.3 - i * 0.095) * (1 + 0.12 * wave(t, 40, i * 0.3))); } }
    const lit = t > 0.57 ? Math.max(0, 1 - (t - 0.57) / 0.12) : 0; r.show('low', lit > 0); r.scale('low', 0.3 + 1.1 * lit); r.turn('low', 0, 0, 40 * (1 - lit)); r.lamp(0, 3 * lit + 0.6 * bump(t, 0.56, 0.98));
    // The lily it wakes: open in three breaths, and folded away again before the next.
    const [open] = keys(t, [[0, 0.02], [0.565, 0.02], [0.61, 1.16], [0.65, 0.95], [0.69, 1], [0.86, 1], [0.97, 0.02]]); r.scale('gift', Math.max(0.02, open)); r.show('gift', open > 0.05); nod(r, 'gift', t, { cycles: 2 });
    for (let i = 0; i < 4; i++) { const a = 0.62 + i * 0.075, g = bump(t, a, a + 0.09); r.show(`g${i}`, g > 0.02); r.scale(`g${i}`, 0.1 + g); r.turn(`g${i}`, 0, 0, 50 * (t - a) * 10); }
    // Round and round.
    r.turn('ever', 0, 7 * wave(t, 1), 2.5 * wave(t, 2, 0.2)); r.move('ever', 0, 1.6 * wave(t, 2) + 5 * up, 0);
    for (let i = 0; i < 5; i++) { const a = (2 * t - i * 0.016) * 6.28319; r.move(`bead${i}`, 20 * Math.sin(a), 7.6 * Math.sin(2 * a), 2.4 * Math.cos(a)); }
    r.camera(5 * wave(time, 1), 3 * wave(time, 1, 0.25) + 8 * bump(t, 0.1, 0.34) - 6 * bump(t, 0.48, 0.74), 0);
  },
  audio: { root: 'G3', scale: 'lydian', space: 0.6, layers: [{ type: 'shimmer', gain: 0.4 }, { type: 'pad', gain: 0.3 }, { type: 'birdsong', gain: 0.12 }, { type: 'breeze', gain: 0.15 }], events: [{ type: 'chime', gain: 0.4, at: 0.23 }, { type: 'sparkle', gain: 0.5, at: 0.57 }, { type: 'bell', gain: 0.08, every: 15 }] },
});
