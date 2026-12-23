/**
 * PATTERNS OF FLAT SHAPES on a flat ground: a woven veil, a banner, a painted wall. Every leaf, dot and petal is a polygon of its own,
 * so its edge stays clean at any size and it costs a handful of triangles, where a pattern painted into the squares of a sheet turns to
 * steps and needs thousands.
 *
 *   const L: Shape[] = [{ p: oval(0, 287, 17, 13), c: GOLD, z: 1 }, { p: leaf(4, 9, 60, 3.4, 1.2), c: GREEN }, …];     // z = which lies on which
 *   k.clay('pattern', { parent: 'veil', group: 'cloth', ink: false, shadow: false, res: 1 }, (c) => inlay(c, L, (x, y, z) => [x, y, z]));
 *
 * Shapes are convex, their points in order. Bent ones (fronds, scrolls) come in pieces from `band`. `split(shape, g)` keeps the part
 * where g(x, y) > 0, for cloth that is folded along a line (g must be a straight one).
 */
import { facet, type Clay, type P2, type V3 } from '../engine/clay';

export interface Shape { p: readonly P2[]; c: number; /** Layer, 0 = next to the ground. */ z?: number }

export const oval = (x: number, y: number, rx: number, ry: number, n = 16, turn = 0): P2[] => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * Math.PI * 2; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
/** Pointed at both ends, `l` from the middle to each tip, `w` to each side; `deg` = where its tip points. */
export const leaf = (x: number, y: number, deg: number, l: number, w: number): P2[] => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return ([[-l, 0], [-l * 0.45, -w * 0.86], [l * 0.12, -w], [l, 0], [l * 0.12, w], [-l * 0.45, w * 0.86]] as P2[]).map(([p, q]): P2 => [x + p * c - q * s, y + p * s + q * c]); };
/** A bent stroke along three points, `w(t)` to each side; `side` keeps only its upper (1) or lower (-1) half. */
export const band = (a: P2, b: P2, d: P2, w: (t: number) => number, n = 5, side: -1 | 0 | 1 = 0): P2[][] => {
  const at = (t: number, k: number): P2 => { const u = 1 - t, X = 2 * (u * (b[0] - a[0]) + t * (d[0] - b[0])), Y = 2 * (u * (b[1] - a[1]) + t * (d[1] - b[1])), l = Math.hypot(X, Y) || 1; return [u * u * a[0] + 2 * u * t * b[0] + t * t * d[0] - (Y / l) * w(t) * k, u * u * a[1] + 2 * u * t * b[1] + t * t * d[1] + (X / l) * w(t) * k]; };
  const lo = side === 1 ? 0 : -1, hi = side === -1 ? 0 : 1;
  return Array.from({ length: n }, (_, i) => [at(i / n, lo), at((i + 1) / n, lo), at((i + 1) / n, hi), at(i / n, hi)]);
};
/** The part of a convex shape on one side of a straight line; no points = nothing left. */
export const split = (p: readonly P2[], g: (x: number, y: number) => number): P2[] => {
  const out: P2[] = [];
  for (const [i, a] of p.entries()) { const b = p[(i + 1) % p.length], A = g(...a), B = g(...b); if (A >= 0) out.push(a); if (A >= 0 !== B >= 0) { const t = A / (A - B); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return out;
};
/** Lays the shapes on their ground: `put` gives the place of (x, y), z off the surface. */
export const inlay = (c: Clay, shapes: readonly Shape[], put: (x: number, y: number, z: number) => V3, step = 0.3): void => {
  for (const { p, c: colour, z = 0 } of shapes) {
    const m = p.length, k = Math.floor(m / 2); if (m < 3) continue;
    // Two chains of points from the first to the last; where they meet they stay a hair apart, or that corner would have no direction.
    const up = Array.from({ length: k + 1 }, (_, i) => p[i]), down = Array.from({ length: k + 1 }, (_, i) => p[(m - i) % m]), near = (a: P2, b: P2): P2 => [a[0] + (b[0] - a[0]) * 0.02, a[1] + (b[1] - a[1]) * 0.02];
    down[0] = near(p[0], p[m - 1]); if (m % 2 === 0) down[k] = near(p[k], p[k + 1]);
    c.sheet(Object.assign(facet((u, v) => { const [x, y] = (v < 0.5 ? up : down)[Math.round(u * k)]; return put(x, y, (z + 1) * step); }, k, 1), { exact: true }), 1e-7, colour);
  }
};
