/** What came off the first belt. The side against the boards has gone grey underfoot. */
import type { Mason, P } from '../../../areas/mason';
import { beam, deco, mix, shade, tube } from '../../kits/common';
import { floor, soft } from '../../kits/drifts';
import { RED, wood } from '../../kits/creel';
import { post, strap } from './scaffold';

type Cut = [x: number, north: number, crown: number, south: number, high: number];

/** The sweep of the broom across the belt, then the long rolls that fell along it. */
export function bank(m: Mason, cuts: Cut[], againstWall = false) {
  const start = cuts[0][0], end = cuts[cuts.length - 1][0],
    count = Math.ceil((end - start) / 0.32),
    // These long rolls lie in the same surface as the swept wool. No separate edges to catch a shadow.
    rolls = againstWall
      ? [[2, -0.1, 3.6, 0.28], [6.5, 0.26, 3, 0.21], [10.6, -0.07, 3.5, 0.32]]
      : [[-5, 0.28, 3.7, 0.39], [-1.3, -0.09, 4.2, 0.42], [0.4, 0.55, 4.2, 0.5], [4.25, -0.18, 3.1, 0.56], [4.5, 0.25, 2.9, 0.48], [4.7, 0.68, 2.7, 0.47]],
    surface = (x: number, v: number) => {
      const k = x >= end ? cuts.length - 1 : Math.max(1, cuts.findIndex((p) => p[0] >= x)),
        a = cuts[k - 1], b = cuts[k], t = (x - a[0]) / (b[0] - a[0]),
        cut = (i: number) => mix(a[i], b[i], t),
        toe = v < 0 ? cut(1) : cut(3) - 0.12 + 0.22 * Math.cos(x * 1.8),
        z = mix(cut(2), toe, Math.abs(v));
      let roll = 0;
      for (const [cx, cv, half, lift] of rolls) {
        const u = (x - cx) / half, across = (v - cv - 0.06 * Math.sin(x * 1.2 + cv * 9)) / 0.34;
        roll += lift * Math.max(0, 1 - u * u - across * across) ** 2;
      }
      const h = cut(4) * (0.78 + 0.035 * Math.sin(x * 1.7 + v * 3)),
        p: P = [x, h * (1 - v * v) + roll - 0.025, z + v * roll],
        // Old wool only shows at the trampled edge. The loose end of each roll still holds the light.
        tint = Math.abs(v) > 0.98 ? 0x907d74 : Math.abs(v) > 0.86 ? 0xb39b86 : shade(0xd39e71, 0.96 + roll * 5);
      return { p, tint };
    },
    rows = Array.from({ length: count + 1 }, (_, i) =>
      Array.from({ length: 19 }, (_, j) => surface(mix(start, end, i / count), j / 9 - 1))),
    // A single normal at each crossing, measured along the roll and down its flank.
    normals = rows.map((row, i) => row.map(({ p }, j): P => {
      const a = rows[i - 1]?.[j].p ?? p, b = rows[i + 1]?.[j].p ?? p,
        c = row[j - 1]?.p ?? p, d = row[j + 1]?.p ?? p,
        dz = (d[1] - c[1]) / (d[2] - c[2]),
        dx = (b[1] - a[1] - dz * (b[2] - a[2])) / (b[0] - a[0]),
        len = Math.hypot(dx, 1, dz);
      return [-dx / len, 1 / len, -dz / len];
    }));
  for (let i = 1; i <= count; i++) for (let j = 1; j <= 18; j++) {
    const corners = [[i - 1, j - 1], [i - 1, j], [i, j], [i, j - 1]],
      face = corners.map(([x, y]) => rows[x][y]);
    m.quad(face[0].p, face[1].p, face[2].p, face[3].p, { tex: 'lint', solid: 'cloth' },
      face.map(({ p }) => [p[0] / 3.2, -p[2] / 1.35]), { nor: corners.map(([x, y]) => normals[x][y]), tint: face.map((v) => v.tint) });
  }
  if (againstWall) return;
  // Broken lengths of the shelf colours, buried at both ends.
  for (const [x, v, tint, length, phase] of [[-4, 0.38, 0xb88c5b, 1.7, 1], [0.8, 0.62, RED, 1.4, 4], [3.2, 0.34, 0xc19867, 2, 0.5], [5.4, 0.57, RED, 1.04, 4.9]]) {
    const yarn = Array.from({ length: 19 }, (_, i) => {
      const u = i / 18, a = u * Math.PI * 3 + phase;
      const { p } = surface(x + length * (u - 0.5) + 0.18 * Math.sin(a), v + 0.08 * Math.cos(a));
      p[1] += 0.004 + 0.039 * Math.sin(a * 1.4) - 0.18 * Math.pow(2 * u - 1, 6);
      return p;
    });
    tube(m, yarn, 0.023, deco({ tex: 'twist', tint, glow: 0.16 }), { n: 5 });
  }
}

/** A raised receiving bin. The middle of the front is open for raking it out. */
export function hopper(m: Mason) {
  m.box(-11.4, 0, -13.7, 3.96, 0.16, 6.9, post, 'b');
  // Staves above the dark lining, and a red fill mark round three sides.
  m.box(-13.31, 0.16, -13.7, 0.16, 2.16, 6.9, post, 'b');
  for (let j = 0; j < 13; j++) m.box(-13.17, 0.16, -16.58 + j * 0.48, 0.14, 2.16, 0.46, { ...wood, tint: j % 2 ? 0xb2794f : 0xa16d54 }, 'tb');
  const mark = deco({ tex: 'roving', tint: 0xba3c36 });
  m.box(-13.09, 1.58, -13.7, 0.025, 0.13, 6.48, mark);
  for (const z of [-15.9, -11.5]) m.box(-13.05, 0.16, z, 0.14, 2.18, 0.18, strap);
  for (const s of [-1, 1]) {
    const z = -13.7 + s * 3.29;
    m.box(-11.32, 0.16, z, 3.75, 2.12, 0.24, wood, 'b');
    m.box(-11.32, 1.58, z - s * 0.125, 3.56, 0.13, 0.025, mark);
    for (const x of [-13.08, -9.56]) {
      m.box(x, 0, z, 0.36, 2.6, 0.4, post, 'b');
      m.box(x, 2.12, z, 0.4, 0.26, 0.44, strap);
    }
    m.box(-11.32, 2.28, z, 3.82, 0.18, 0.33, wood);
    for (let i = 0; i < 4; i++) m.box(-9.58, 0.16 + i * 0.49, z - s * 0.74, 0.15, 0.45, 1.4, wood);
    beam(m, [-9.48, 0.28, z - s * 1.34], [-9.48, 2.05, z], 0.14, 0.18, strap);
  }
  m.box(-13.18, 2.32, -13.7, 0.41, 0.21, 6.8, wood);
  for (const [x, z, w, d, h] of [[-11.4, -16.3, 3.1, 1.12, 0.64], [-11.1, -11.2, 2.5, 1.23, 0.44], [-12.9, -13.7, 0.65, 5.1, 0.33]])
    soft(m, x, z, w, d, 8, 6, (u, v) => 0.12 + h * (1 - u * u) * (1 - v * v), { ...floor, solid: 'cloth' });
}
