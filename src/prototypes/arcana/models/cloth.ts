/**
 * CLOTH: gowns, capes and trains cut to Smith's picture and drawn on with her own strokes. For a robed sitter (or any big calm
 * robe) whose folds are the picture; a plain skirt or cloak is people.ts' business.
 *
 *   const LAP = pen([{ p: [[-46, 138], [-22, 132], [-7, 124], [16, 131], [38, 140]], t: [0, -3.4] }, …]);
 *   const on = { who: 'q', pose: POSE, place: PLACE, at };           // the person(), and the scene's own at = onCard(x, y, z, H, TILT)
 *   cloth(k, 'lap', { ...on, joint: 'hips' }, ROWS, (x, y) => (LAP(x, y) ? INK : GOWN), { nu: 28, nv: 8, fold: 2.2, back: LINING });
 *
 * How to trace a gown from the scan:
 * 1. Lay a grid in card units over the scan (x −104…104, y 0…341), and set the sitter so that chin, hands and knees lie on it.
 * 2. Rows: 3–6 lines across the cloth from its top edge to its hem, each 3–5 points [x, y, z] from the viewer's left to right.
 *    x and y are read off the scan. z is yours: a hand's breadth (3–5) in front of the body there, most over the knees; at the
 *    outer points 20–40 further back, so that the cloth closes round her. All rows have the same number of points.
 * 3. Strokes: follow the few long folds that make the picture, 4–7 points each. `t` adds a comb of short ticks (its reach, x and y)
 *    on the shaded side. Keep the comb for the folds that matter, a third of them at most: this deck's surfaces are calm.
 * 4. The cloth hangs on one joint and stays on it. Laps go on 'hips', bodices and capes on 'body', which breathes and leans.
 * 5. Things pinned to the cloth (clasp, chain, tassel): parent them to its pivot and take their places from `pin(on)`, in card units too.
 *
 * `newts(x, y, size)` is the salamander print of the Wands court, for `paint`.
 * Rows may run either way: the side that faces the viewer is found, and gets the paint; the other gets `back`.
 */
import { curve, facet, type P2, type V3 } from '../engine/clay';
import { hash } from '../engine/color';
import type { Kit } from '../engine/kit';
import type { Joint } from './figure';
import { level, spot, type Place, type Pose } from './people';

/** One stroke: its points on the card, half its width (0 = only the ticks show), and the reach of the ticks along it. */
export interface Line { p: readonly P2[]; w?: number; t?: P2 }
/** Is there ink at (x, y)? `every` = from tick to tick. */
export const pen = (lines: readonly Line[], every = 3.3): ((x: number, y: number) => boolean) => {
  const B = 10, cells = new Map<number, number[][]>(), key = (i: number, j: number) => i * 4096 + j;
  const add = (...l: number[]) => { const [ax, ay, bx, by] = l; for (let i = Math.floor((Math.min(ax, bx) - 2) / B); i <= Math.floor((Math.max(ax, bx) + 2) / B); i++) for (let j = Math.floor((Math.min(ay, by) - 2) / B); j <= Math.floor((Math.max(ay, by) + 2) / B); j++) { const c = cells.get(key(i, j)); if (c) c.push(l); else cells.set(key(i, j), [l]); } };
  for (const [n, { p, w = 0.7, t }] of lines.entries()) for (let i = 0, s = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w) add(a[0], a[1], b[0], b[1], w);
    // No two ticks are quite the same length.
    if (t) for (; s < l; s += every) { const u = s / l, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, q = 0.8 + 0.4 * hash(n, Math.round(s * 3), i); add(x + t[0] * 0.3, y + t[1] * 0.3, x + t[0] * q, y + t[1] * q, 0.45); }
    s -= l;
  }
  return (x, y) => {
    const here = cells.get(key(Math.floor(x / B), Math.floor(y / B))); if (!here) return false;
    for (const [ax, ay, bx, by, w] of here) { const dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-9))), X = x - ax - dx * u, Y = y - ay - dy * u; if (X * X + Y * Y < w * w) return true; }
    return false;
  };
};

/** Whose cloth, on which joint, and how a point of the card (x, y, at depth z) becomes one of the scene. */
export interface Wearer { who: string; pose: Pose; place: Place; joint: Joint; at: (x: number, y: number, z: number) => V3 }
/** A point of the card as seen from the pivot of a cloth on the same joint. */
export const pin = ({ pose, place, joint, at }: Wearer): ((x: number, y: number, z: number) => V3) => { const S = place.scale ?? 1, B = spot(pose, place, joint); return (x, y, z) => { const p = at(x, y, z); return [(p[0] - B[0]) / S, (p[1] - B[1]) / S, (p[2] - B[2]) / S]; }; };
export interface ClothOpts {
  /** Facets across and down. */
  nu?: number; nv?: number;
  /** How deep the pleats stand out, in card units; they open toward the hem. As a function of u: say, none at the sides, where the cloth is seen edge on. */
  fold?: number | ((u: number) => number);
  /** Cuts the hem into points or tongues: how far every other fold hangs lower, in card units; no two alike. */
  hem?: number;
  /** Colour of the other side, and thickness in figure units. */
  back?: number; th?: number;
  /** A breath of wind: how far the hem swings, in figure units. */
  amp?: V3;
  res?: number; turn?: number; shade?: number; group?: string;
  /** The cloth goes on round behind the wearer: `paint` is for the outside, judged where the rows begin. Start them in front. */
  round?: boolean;
}
/** Makes the pivot `name` (turn it to stir the cloth about its top edge) and the part `name.cloth`. `paint` gets x, y of the card, then u and v on the cloth. */
export function cloth(k: Kit, name: string, { who, pose, place, joint, at }: Wearer, rows: readonly (readonly V3[])[], paint: (x: number, y: number, u: number, v: number) => number, o: ClothOpts = {}): void {
  const { nu = 16, nv = 6, fold = 1.6, hem = 0, back = 0x8a6a2c, th = 1, res = 1.9, turn = 0.2, shade, group = who, amp, round } = o, S = place.scale ?? 1, B = spot(pose, place, joint);
  const card = (u: number, v: number): V3 => { const col = rows.map((r) => curve(r, u * (r.length - 1))); return curve(col, v * (col.length - 1)); };
  const mid = round ? 0.06 : 0.5, front = card(mid + 0.02, 0.5)[0] > card(mid - 0.02, 0.5)[0] ? -1 : 1, top = at(...card(0.5, 0));
  k.pivot(name, { parent: `${who}.${joint}`, at: [0, 0, 0], rot: level(who, pose, place, joint).rot, group });
  // Fold for fold: the pleat's own depth never changes, whatever row it passes.
  k.clay(`${name}.cloth`, { parent: name, at: [(top[0] - B[0]) / S, (top[1] - B[1]) / S, (top[2] - B[2]) / S], group, res, turn, shade, ...(amp && { wave: { from: [0, 0, 0] as V3, along: [0, -30, 0] as V3, amp, cycles: 3, waves: 0.6 } }) }, (c) => c.sheet(facet((u, v) => {
    const p = card(u, v), i = Math.round(u * nu), q = at(p[0], p[1] - (hem && i & 1 && v > 0.99 ? hem * (0.65 + 0.7 * hash(i, 7)) : 0), p[2] + (i & 1 ? 1 : -1) * (typeof fold === 'number' ? fold : fold(i / nu)) * (0.25 + v) * (0.6 + 0.7 * hash(i, 4)));
    return [(q[0] - top[0]) / S, (q[1] - top[1]) / S, (q[2] - top[2]) / S];
  }, nu, nv), th, (u, v, side) => { if (side !== front) return back; const p = card(u, v); return paint(p[0], p[1], u, v); }));
}

/**
 * The print of the Wands court: salamanders curled up nose to tail, strewn over the cloth. Is there ink at (x, y)? `size` = from one
 * to the next. A spiral of a turn and a half: head outside, a flaming crest along the back, the tail thinning away in the middle.
 */
export const newts = (x: number, y: number, size = 9.8): boolean => {
  const T = 9.8, X0 = (x * T) / size, Y0 = (y * T) / size, row = Math.floor(Y0 / T), X = X0 / T + (row & 1 ? 0.5 : 0), col = Math.floor(X), a = (X - col - 0.5) * T + (hash(col, row, 3) - 0.5), b = (Y0 / T - row - 0.5) * T + (hash(col, row, 5) - 0.5);
  const r = Math.hypot(a, b), f = (((Math.atan2(b, a * (hash(col, row, 9) > 0.5 ? 1 : -1)) / 6.2832 + hash(col, row, 7)) % 1) + 1) % 1;
  if (Math.hypot(r - 3.7, (((f + 0.5) % 1) - 0.47) * 22) < 1.25) return true;
  for (const w of [f, f + 1]) { const u = w / 1.45, q = 3.7 - 2.9 * u ** 1.25, half = 0.95 * (1 - u) ** 0.8 + 0.12; if (u < 1 && Math.abs(r - q) < half) return true; if (w < 0.72 && w > 0.1 && r > q && r - q < half + 1.35 * Math.max(0, 1 - Math.abs(((w * 9) % 1) - 0.5) * 2.5)) return true; }
  return false;
};

/**
 * PLEATS that cost next to nothing. For broad hanging cloth you can give as a formula (caparison, mantle, tent, curtain), also when it
 * ripples with `wave`: every fold is a few flat pieces, one colour each, some 3k triangles where a finely cut sheet takes 50k.
 *
 *   pleat(c, 26, [0, 0.3, 0.6, 0.94, 1], 1.6, (q, v, i) => [x, y, z], (i) => [[0.1, 0.7, 0.34]], (i, crease, v, face) => (crease ? DARK : CLOTH));
 *
 * `rows` = where it is cut across, 0 at the top … 1 at the hem (a number: that many even ones). `f`: q runs 0 … n along the cloth, a
 * whole number at each fold's root; let the folds zigzag with q, straight in between. `ink`: strokes of the pen down the root of fold i,
 * [from, to, breadth in folds], swelling and thinning out. `paint` hears which fold, whether it is in a stroke, v, and the side as in `sheet`.
 */
export const pleat = (c: import('../engine/clay').Clay, n: number, rows: number | readonly number[], th: number, f: (q: number, v: number, i: number) => V3, ink: (i: number) => readonly (readonly [number, number, number])[], paint: (i: number, crease: boolean, v: number, face: 1 | -1) => number): void => {
  const V = typeof rows === 'number' ? Array.from({ length: rows + 1 }, (_, i) => i / rows) : rows, m = V.length - 1;
  const broad = (i: number, v: number) => ink(i).reduce((w, [a, b, l]) => (v <= a || v >= b ? w : Math.max(w, l * Math.sin(Math.PI * ((v - a) / (b - a)) ** 0.8))), 0);
  c.sheet(Object.assign(facet((u, w) => { const k = Math.round(u * 2 * n), v = V[Math.round(w * m)], i = k >> 1; return f(i + (k & 1 ? Math.min(0.9, broad(i, v)) + 0.001 : 0), v, i); }, 2 * n, m), { exact: true }), th,
    (u, w, face) => { const k = Math.min(2 * n - 1, Math.floor(u * 2 * n)), j = Math.min(m - 1, Math.floor(w * m)); return paint(k >> 1, !(k & 1), (V[j] + V[j + 1]) / 2, face); });
};
