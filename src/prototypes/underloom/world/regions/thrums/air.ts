/** What stands out there, too deep in the haze to be more than a shape: flat things on a wall that glows, each a finger in front of the last. */
import { onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';

export type Side = 'n' | 's' | 'e' | 'w';
export const flat = (tint: number, glow = 1): Coat => ({ tex: 'plain', tint, glow, solid: false, cell: 99 });

/** Everything in the wall's own measure: x from left to right as seen from inside, y up. What is painted later lies in front. */
export function silhouettes(m: Mason, r: ShapeKit, glow = 1, from = 0.03) {
  const behind = { n: from, s: from, e: from, w: from };
  const on = (side: Side, tint: number, put: (quad: (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => void) => void) =>
    onWall(r, m, side, (long) => {
      const z = (behind[side] += 0.0045),
        p = ([x, y]: [number, number]): P => [Math.max(-long, Math.min(long, x)), Math.min(r.h - 0.62, y), z];
      put((a, b, c, d) => m.quad(p(a), p(b), p(c), p(d), { ...flat(tint, glow), double: true }));
    });
  return {
    /** A rope, a mast, a jib: through these points, `w` wide. */
    line: (side: Side, pts: [number, number][], w: number, tint: number) =>
      on(side, tint, (quad) => {
        const rim = pts.map(([x, y], i): [[number, number], [number, number]] => {
          const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
            [dx, dy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
          return [[x - dx, y - dy], [x + dx, y + dy]];
        });
        for (let i = 1; i < rim.length; i++) quad(rim[i - 1][0], rim[i][0], rim[i][1], rim[i - 1][1]);
      }),
    /** Anything with one top and one bottom: at each x from where to where it reaches. */
    band: (side: Side, at: [x: number, lo: number, hi: number][], tint: number) =>
      on(side, tint, (quad) => {
        for (let i = 1; i < at.length; i++) {
          const [[a, p, q], [b, s, t]] = [at[i - 1], at[i]];
          quad([a, p], [b, s], [b, t], [a, q]);
        }
      }),
    round: (side: Side, x: number, y: number, w: number, h: number, tint: number, n = 20) =>
      on(side, tint, (quad) => {
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI];
          quad([x - Math.cos(a) * w, y - Math.sin(a) * h], [x - Math.cos(b) * w, y - Math.sin(b) * h], [x - Math.cos(b) * w, y + Math.sin(b) * h], [x - Math.cos(a) * w, y + Math.sin(a) * h]);
        }
      }),
  };
}
