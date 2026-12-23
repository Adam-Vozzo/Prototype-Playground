import { ground } from '../land';
import { Frame, type Mesher, type V3 } from '../mesher';
import type { P2 } from '../section';
import { M } from '../shaders';

/** Darling Street runs dead straight through here: the middle of the road, and a line `off` metres south of it (kerbs at 5.1 either side). */
export const mid = (x: number, off = 0) => -72.9 - 0.183 * (x - 447.5) + off;
export const HALF = 5.1, LIE = -0.181;
/** A point on the north or south kerb, `back` metres up on to the footpath. */
export const north = (x: number, back = 0): P2 => [x, mid(x, -HALF - back)];
export const south = (x: number, back = 0): P2 => [x, mid(x, HALF + back)];

/** The frame of a wall between two points on the ground, left to right as seen from outside. */
export const wall = (a: P2, b: P2, y: number) => Frame.wall(a[0], a[1], b[0], b[1], y);
export const long = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** The highest the ground gets along a wall. */
export const sill = (a: P2, b: P2, out = 0.4) => {
  const f = wall(a, b, 0), l = long(a, b);
  return Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => { const p = f.at(l * t, 0, out); return ground(p[0], p[2]); }));
};
/** Bare walls round a plan. */
export function shell(m: Mesher, p: P2[], y: number, top: number, c: string, kind: number, lo = -3) {
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; m.box(wall(a, b, y), 0, lo, -0.02, long(a, b), top, 0, c, kind, 'btdlr'); });
}
/** A flat lid over a plan with no dents in it. */
export const lid = (m: Mesher, p: P2[], y: number, c: string, kind: number = M.RENDER) => m.poly(p.map(([x, z]): V3 => [x, y, z]), c, kind, undefined, [0, 1, 0]);
