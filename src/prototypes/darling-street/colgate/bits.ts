import { glass } from '../kit';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';

/** The frame of a wall between two spots, left to right as seen from outside, with heights measured from 200 Darling Street. */
export const wall = (a: P2, b: P2, y = 0) => Frame.wall(a[0], a[1], b[0], b[1], y);
export const long = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** A flat top over a plan with no dents in it. */
export const lid = (m: Mesher, p: P2[], y: number, c: string, kind: number = M.RENDER) => {
  const v = p.map(([x, z]): V3 => [x, y, z]), turn = p.reduce((s, [x, z], i) => { const q = p[(i + 1) % p.length]; return s + x * q[1] - q[0] * z; }, 0);
  m.poly(turn > 0 ? v.reverse() : v, c, kind, v.flatMap(([x, , z]) => [x, z]), [0, 1, 0]);
};
/** Bare walls round a plan whose corners run left to right as seen from outside. */
export function shell(m: Mesher, p: P2[], lo: number, hi: number, c: string, kind: number = M.RENDER) {
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; m.box(wall(a, b), 0, lo, -0.02, long(a, b), hi, 0, c, kind, 'btdlr'); });
}
/** A window or glass door `w` by `h`, divided into `n` leaves. */
export function lights(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, n: number, c: string, z = 0, bar = 0) {
  m.box(f, x - w / 2 - 0.07, y - 0.07, z, x + w / 2 + 0.07, y + h + 0.07, z + 0.06, c, M.PLAIN, 'b');
  for (let i = 0; i < n; i++) glass(m, f, x - w / 2 + (w * i) / n + 0.035, y, x - w / 2 + (w * (i + 1)) / n - 0.035, y + h, z + 0.075);
  if (bar) m.box(f, x - w / 2, y + h * bar - 0.03, z + 0.07, x + w / 2, y + h * bar + 0.03, z + 0.1, c, M.PLAIN, 'blr');
}
/** Slats across an opening. */
export function louvre(m: Mesher, f: Frame, x0: number, x1: number, y0: number, y1: number, c: string, z = 0) {
  m.box(f, x0, y0, z, x1, y1, z + 0.05, c, M.PLAIN, 'b');
  for (let y = y0 + 0.14; y < y1 - 0.05; y += 0.2) m.box(f, x0, y, z + 0.05, x1, y + 0.05, z + 0.09, mixHex(c, '#23262c', 0.28), M.PLAIN, 'blr');
}
/** Pipe railing with two rails, stepping along the ground given by `at`. */
export function pipes(m: Mesher, a: V3, b: V3, h: number, c: string, rails = 2) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.9)), P = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i <= n; i++) m.rod(P(i / n, 0), P(i / n, h), 0.03, 0.03, c, 4);
  for (let k = 0; k < rails; k++) m.rod(P(0, h * (1 - k / rails)), P(1, h * (1 - k / rails)), 0.028, 0.028, c, 4);
}
/** Stops the walker along a line. */
export const bar = (b: Brush, ...p: P2[]) => { for (let i = 1; i < p.length; i++) b.segs.push([...p[i - 1], ...p[i]]); };
