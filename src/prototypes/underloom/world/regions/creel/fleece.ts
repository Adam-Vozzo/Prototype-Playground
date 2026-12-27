/** What came off the first belt. The side against the boards has gone grey underfoot. */
import type { Mason, P } from '../../../areas/mason';
import { beam, chance, deco, mix, shade, tube } from '../../kits/common';
import { floor, path, soft } from '../../kits/drifts';
import { RED, wood } from '../../kits/creel';
import { post, strap } from './scaffold';

type Cut = [x: number, north: number, crown: number, south: number, high: number];

/** The sweep of the broom across the belt, then the long rolls that fell along it. */
export function bank(m: Mason, cuts: Cut[], againstWall = false) {
  const rnd = chance(m, cuts[0][0], 0, cuts[0][1]),
    start = cuts[0][0], end = cuts[cuts.length - 1][0],
    count = Math.ceil((end - start) / 0.4),
    // Each row of the grid follows the crest. The fresh side is nearest the belt.
    point = (x: number, v: number): P => {
      const k = x >= end ? cuts.length - 1 : Math.max(1, cuts.findIndex((p) => p[0] >= x)),
        a = cuts[k - 1], b = cuts[k], t = (x - a[0]) / (b[0] - a[0]),
        cut = (i: number) => mix(a[i], b[i], t),
        toe = v < 0 ? cut(1) : cut(3) - 0.24 + 0.23 * Math.cos(x * 2) + 0.13 * Math.sin(5 * x),
        z = mix(cut(2), toe, Math.abs(v)),
        folds = 0.07 * Math.sin(15 * v + x * 0.84) + 0.07 * Math.sin(x * 2.3 + v * 3) + 0.03 * Math.cos(x * 4 - v * 12),
        h = cut(4) * (1 - v * v) * (0.92 + folds);
      return [x, h - 0.025, z];
    },
    rows = Array.from({ length: count + 1 }, (_, i) =>
      Array.from({ length: 13 }, (_, j) => {
        const p = point(mix(start, end, i / count), j / 6 - 1);
        const tint = [0x82767a, 0x9a8e8b, 0xb9a7a0, 0xd4bfae, 0xe1cfbb, 0xf1deca, 0xfff2d8][6 - Math.abs(j - 6)];
        return { p, tint: shade(tint, 0.92 + rnd() * 0.13) };
      }));
  for (let i = 1; i <= count; i++) for (let j = 1; j <= 12; j++) {
    const a = rows[i - 1], b = rows[i],
      face = [a[j - 1], a[j], b[j], b[j - 1]],
      [p, q, r, s] = face.map((v) => v.p);
    m.quad(p, q, r, s, { ...(j < 3 || j > 10 ? path : floor), solid: 'cloth' },
      face.map(({ p }) => [p[0] / 3.6, -p[2] / 1.55]), { tint: face.map((v) => v.tint) });
  }
  // Narrow laps of wool caught on the crown, their ends tapering back into it.
  for (let i = 0; i < 18; i++) {
    const x = mix(start + 2, end - 1.8, i / 17), v = (i % 3 - 1) * 0.42 + rnd() * 0.16,
      half = 0.86 + rnd() * 0.86, wide = 0.21 + rnd() * 0.18, lift = 0.14 + rnd() * 0.2,
      tint = v > 0.4 ? 0xd5bdae : i % 2 ? 0xffedca : 0xfff6ef;
    const lap = (u: number, t: number) => {
      const p = point(x + u * half, v + wide * t * (1 - 0.52 * u * u) + u * 0.13);
      p[1] = Math.max(-0.03, p[1] + lift * (1 - u * u) * (1 - t * t) - 0.075 - 0.11 * (u ** 6 + t ** 6));
      return p;
    };
    for (let a = -3; a < 3; a++) for (let b = -2; b < 2; b++)
      m.quad(lap(a / 3, b / 2), lap(a / 3, (b + 1) / 2), lap((a + 1) / 3, (b + 1) / 2), lap((a + 1) / 3, b / 2),
        deco({ tex: 'lint', tint, glow: v < 0.3 ? 0.13 : 0 }), [[a / 6, b / 4], [a / 6, (b + 1) / 4], [(a + 1) / 6, (b + 1) / 4], [(a + 1) / 6, b / 4]]);
    // The Drifts' hanging fringe turned up, its straight edge buried in the roll.
    const high = 0.25 + rnd() * 0.23;
    for (const u of [-1, 0]) {
      const a = lap(u / 3, 0), b = lap((u + 1) / 3, 0);
      m.quad([a[0], a[1] - 0.12, a[2]], [b[0], b[1] - 0.12, b[2]], [b[0] - 0.16, b[1] + high, b[2]], [a[0] - 0.16, a[1] + high, a[2]],
        deco({ tex: 'wisps', tint, double: true }), [[(u + 1) / 2, 1], [(u + 2) / 2, 1], [(u + 2) / 2, 0.06], [(u + 1) / 2, 0.06]]);
    }
  }
  if (againstWall) return;
  // Broken lengths of the shelf colours, buried at both ends.
  for (const [x, v, tint, length, phase] of [[-4, 0.38, 0xa67e54, 2, 1], [0.8, 0.62, RED, 1.8, 4], [3.2, 0.34, 0xb89064, 2.5, 0.5], [5.4, 0.56, RED, 1.3, 2]]) {
    const yarn = Array.from({ length: 19 }, (_, i) => {
      const u = i / 18, a = u * Math.PI * 3 + phase;
      const p = point(x + length * (u - 0.5) + 0.18 * Math.sin(a), v + 0.17 * Math.cos(a));
      p[1] += 0.038 - 0.18 * Math.pow(2 * u - 1, 6);
      return p;
    });
    tube(m, yarn, 0.031, deco({ tex: 'twist', tint, glow: 0.16 }), { n: 5 });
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
