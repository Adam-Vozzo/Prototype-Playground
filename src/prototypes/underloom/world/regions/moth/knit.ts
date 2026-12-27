/** The scarf that lies down the Gully, and its end that has come out under the tablecloth next door. */
import { skin, steps } from './coats';
import { deco, mix, shade, smooth, tube, type Ground, type Mason, type P } from './wood';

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
  ease(1, 3);
  // Thick, and it has rucked up here and there as it was walked on. (Never a hand's breadth: what lies that close to the ground doesn't thin out
  // for the camera, and a hole in the scarf that follows one about is no scarf.)
  rows.forEach((row, i) => row.forEach((p, n) => (p[1] = Math.max(p[1], down[i][n]) + (n === 0 || n === across.length - 1 ? 0.03 : 0.09) + 0.03 * Math.min(1, i / 3) * Math.sin(i * 0.9 + across[n]))));
  return rows;
}
/**
 * What it ends in: `end` 0 the first row, -1 the last. Tassels, each a handful of yarn knotted to the hem, and they lie as they fell: no two as long,
 * one over its neighbour, one with the shop's thread still round it, and one that somebody stood on.
 */
export function fringe(m: Mason, rows: P[][], end: 0 | -1, lies: Ground, to: number) {
  const [last, next] = end === 0 ? [rows[0], rows[1]] : [rows[rows.length - 1], rows[rows.length - 2]],
    n = last.length - 1,
    [OVER, TIED, TROD] = [2, 5, 8],
    ax = (last[n][0] - last[0][0]) / Math.hypot(last[n][0] - last[0][0], last[n][2] - last[0][2]),
    az = (last[n][2] - last[0][2]) / Math.hypot(last[n][0] - last[0][0], last[n][2] - last[0][2]),
    wave = (i: number, k: number) => Math.sin(i * 2.7 + k * 1.9 + 0.6);
  for (const [i, p] of last.entries()) {
    const [dx, dz] = [p[0] - next[i][0], p[2] - next[i][2]],
      l = Math.hypot(dx, dz) || 1,
      yarn = i % 2 ? CREAM : LOUD,
      long = to * (0.82 + 0.3 * wave(i, 0)) * (i === OVER ? 1.25 : 1),
      // The one that lies across goes over two others; the rest only lean.
      drift = i === OVER ? 0.62 : i === TROD ? 0.12 : 0.13 * wave(i, 1),
      // `t` along it, `s` metres to the side, `up` off the ground.
      on = (t: number, s: number, up: number): P => {
        const side = drift * t * (0.5 + t * 0.5) + s,
          [x, z] = [p[0] + (dx / l) * t * long + ax * side, p[2] + (dz / l) * t * long + az * side];
        return [x, mix(p[1] - 0.03, lies(x, z) + up, smooth(0, 0.18, t)), z];
      },
      hill = (t: number) => (i === OVER ? 0.13 * smooth(0.1, 0.3, t) * smooth(1.02, 0.8, t) : 0);
    // The knot.
    tube(m, [0.02, 0.1, 0.18].map((t) => on(t, 0, 0.1 + hill(t))), (t) => 0.05 + 0.055 * Math.sin(t * Math.PI), deco({ tex: 'twist', tint: yarn, uv: 1, glow: 0.3 }), { n: 6 });
    // The yarn: a handful of strands side by side, round over the top, every one of them ending where it likes.
    const open = i === TROD ? 0.21 : i === TIED ? 0.075 : 0.115 + 0.02 * wave(i, 3),
      thick = i === TROD ? 0.05 : 0.13,
      strands = 5,
      ts = [0.13, 0.28, 0.45, 0.62, 0.78, 0.9, 1];
    skin(m, (s, a) => {
      const k = Math.min(strands - 1, Math.floor(((s + 1) / 2) * strands)),
        groove = Math.abs(Math.sin(((s + 1) / 2) * strands * Math.PI)),
        t = a * (1 - 0.22 * smooth(0.4, 1, a) * (0.5 + 0.5 * wave(i + 3, k))),
        // It opens from the knot on; where it is still tied it opens only behind the thread.
        half = (i === TIED ? open + 0.08 * smooth(0.72, 1, a) : 0.06 + (open - 0.06) * smooth(0.1, 0.7, a)) * (1 + 0.06 * wave(k, a * 5));
      return on(t, s * half + 0.05 * Math.sin(a * 5 + i * 2.1) * smooth(0.15, 0.6, a), hill(t) + 0.012 + thick * Math.sqrt(Math.max(0, 1 - s * s)) * (0.62 + 0.38 * groove) * (1 - 0.8 * smooth(0.75, 1, a)));
    }, steps(-1, 1, 0.2), ts, { tex: 'twist', solid: false, cell: 99, double: true }, {
      feel: 0.03,
      flip: true,
      uv: (s, a) => [s * 1.25, a * long * 1.6],
      tint: (s, a) => shade(yarn, (0.68 + 0.36 * Math.abs(Math.sin(((s + 1) / 2) * strands * Math.PI))) * (1 - 0.12 * smooth(0.8, 1, a))),
      glow: () => 0.3,
    });
    if (i === TIED) for (const t of [0.6, 0.66]) tube(m, [-0.13, -0.08, 0, 0.08, 0.13].map((s) => on(t, s * 0.75, 0.03 + 0.125 * Math.sqrt(1 - (s / 0.135) ** 2))), () => 0.022, deco({ tex: 'twist', tint: 0xf4d27a, uv: 1, glow: 0.3 }), { n: 4 });
  }
}
