/** The scarf that lies down the Gully, and its end that has come out under the tablecloth next door. */
import { steps } from './coats';
import { deco, mix, shade, tube, type Ground, type Mason, type P } from './wood';

export const LOUD = 0xff3c88,
  CREAM = 0xfff2dc;

/** A knitted band over rows of points from its left edge to its right, one colour a row: stripes as they are knitted, not as they are painted. */
export function knitted(m: Mason, rows: P[][], tint: (row: number) => number, glow: number) {
  const n = rows.map((row, j) =>
    row.map((_, i): P => {
      const [a, b, e, f] = [row[Math.max(0, i - 1)], row[Math.min(row.length - 1, i + 1)], rows[Math.max(0, j - 1)][i], rows[Math.min(rows.length - 1, j + 1)][i]],
        [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        [X, Y, Z] = [f[0] - e[0], f[1] - e[1], f[2] - e[2]],
        q: P = [y * Z - z * Y, z * X - x * Z, x * Y - y * X],
        l = Math.hypot(...q) || 1;
      return [q[0] / l, q[1] / l, q[2] / l];
    }),
  );
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < rows[0].length; i++) {
      const at = [[j - 1, i - 1], [j - 1, i], [j, i], [j, i - 1]] as const,
        t = tint(j);
      m.quad(...(at.map(([a, b]) => rows[a][b]) as [P, P, P, P]), { tex: 'stockinet', solid: false, cell: 99, double: true }, at.map(([a, b]) => [b * 0.25, a * 0.45] as [number, number]), {
        nor: at.map(([a, b]) => n[a][b]),
        // Ribs: dark between two of them.
        tint: at.map(([, b]) => shade(t, b % 2 ? 1.08 : 0.8)),
        glow: at.map(([, b]) => glow * (b % 2 ? 1 : 0.7)),
      });
    }
}

const HALF = 1.25;
export const across = steps(-HALF, HALF, 0.25);
/** Rows of it, `every` metres, lying along points on a ground. */
export function along(pts: P[], every: number, lies: Ground): P[][] {
  const long: P[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / every));
    for (let j = i === 1 ? 0 : 1; j <= n; j++) long.push([mix(a[0], b[0], j / n), 0, mix(a[2], b[2], j / n)]);
  }
  const rows = long.map((p, i) => {
    const [a, b] = [long[Math.max(0, i - 3)], long[Math.min(long.length - 1, i + 3)]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      [dx, dz] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
    return across.map((w): P => {
      const [x, z] = [p[0] - dz * w, p[2] + dx * w];
      // Thick, and it has rucked up here and there as it was walked on.
      return [x, 0, z];
    });
  });
  // Knitting gives: round a tight bend its edge draws in, it doesn't fold over itself.
  const ease = (k: number, times: number) => {
    for (let t = 0; t < times; t++)
      for (let n = 0; n < across.length; n++) {
        let was = rows[0][n][k];
        for (let i = 1; i < rows.length - 1; i++) {
          const now = rows[i][n][k];
          rows[i][n][k] = was / 4 + now / 2 + rows[i + 1][n][k] / 4;
          was = now;
        }
      }
  };
  ease(0, 24);
  ease(2, 24);
  const down = rows.map((row) => row.map((p) => lies(p[0], p[2])));
  rows.forEach((row, i) => row.forEach((p, n) => (p[1] = down[i][n])));
  ease(1, 5);
  // Thick, and it has rucked up here and there as it was walked on.
  rows.forEach((row, i) => row.forEach((p, n) => (p[1] = Math.max(p[1], down[i][n]) + (n === 0 || n === across.length - 1 ? 0.03 : 0.13) + 0.05 * Math.min(1, i / 3) * Math.sin(i * 0.9 + across[n]))));
  return rows;
}
/** What it ends in: `end` 0 the first row, -1 the last. */
export function fringe(m: Mason, rows: P[][], end: 0 | -1, lies: Ground, to: number) {
  const [last, next] = end === 0 ? [rows[0], rows[1]] : [rows[rows.length - 1], rows[rows.length - 2]];
  for (const [i, p] of last.entries()) {
    const [dx, dz] = [p[0] - next[i][0], p[2] - next[i][2]],
      l = Math.hypot(dx, dz) || 1,
      on = (t: number): P => {
        const [x, z] = [p[0] + (dx / l) * t * to + 0.1 * Math.sin(i * 2 + t * 3), p[2] + (dz / l) * t * to + 0.1 * Math.cos(i * 3 + t * 2)];
        return [x, lies(x, z) + 0.09, z];
      };
    tube(m, [0, 0.4, 0.75, 1].map(on), (t) => 0.06 + 0.05 * t, deco({ tex: 'twist', tint: i % 2 ? CREAM : LOUD, uv: 1, glow: 0.3 }), { n: 5 });
  }
}
