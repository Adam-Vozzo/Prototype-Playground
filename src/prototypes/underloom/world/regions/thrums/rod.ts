/** The same broken carpet rod, turned into two door pulls. */
import { c, type Coat, type Mason, type ShapeKit, type P } from './bits';

const gold: Coat = { tex: 'roving', tint: 0xf5b958, cell: 99, glow: 0.38, solid: false };
const wood: Coat = { tex: 'plank', tint: 0x553127, cell: 2, solid: false };

export function pull(m: Mason, r: ShapeKit, stair: boolean) {
  const [x, y, z] = r.doors['th-16'].at;
  const side = stair ? -1 : 1;
  // Just inside the jamb, with a tuft of the runner still caught
  // between the acorn and the last turn of the ferrule.
  const X = x + 1.61, Z = z + side * (stair ? 2.09 : 1.86);
  m.box(X, y - 0.02, Z, 0.44, 2.57, 0.46, wood, 't');
  m.box(X, y + 2.42, Z, 0.55, 0.11, 0.54, gold);
  const point = (h: number, d = 0.4): P => [X, y + h, Z + side * d];
  for (const h of [0.6, 1.75]) {
    m.bar(point(h, 0.19), point(h, 0.32), 0.2, { ...gold, tint: 0xa76a32 }, 10, 0.11);
    m.bar(point(h, 0.31), point(h, 0.51), 0.09, gold, 8);
  }
  const [a, b] = stair ? [0.34, 2] : [2, 0.64];
  m.bar(point(a), point(b), 0.073, gold, 10);
  const end = (d: number) => point(b - d * side);
  for (const [d, e, r, s] of [[-0.17, -0.1, 0.1, 0.13], [-0.1, 0, 0.13, 0.088], [0, 0.12, 0.088, 0.2], [0.12, 0.23, 0.2, 0.14], [0.23, 0.3, 0.14, 0.028]])
    m.bar(end(d), end(e), r, gold, 10, s);
  for (let i = 0; i < 9; i++) {
    const l = 0.37 + 0.18 * Math.cos(i * 1.9);
    m.bar(point(b - side * 0.12), [X + (i - 4) * 0.053, y + b - l, Z + side * (0.56 + i * 0.018)], 0.033,
      { ...gold, tint: i % 4 ? 0xc43e20 : 0xffc584 }, 4, 0.013);
  }
  // The foot of the post is let into a wooden step.
  m.box(X, y - 0.18, Z, 0.61, 0.23, 0.66, wood);
  if (stair) m.lamp(X - 0.45, y + 2.09, Z - 0.76, 0xffbe78, 4.6, 1.68);
}

/** A hem off the master's carpet, cut to keep the draught out round the bed. */
export function bedside(m: Mason, r: ShapeKit) {
  const cloth: Coat = { tex: 'rag', solid: false, tint: 0x742729, cell: 1.5, double: true, glow: 0.23 };
  // The two faded stripes run on round the curved end of the remnant.
  const p = (u: number, v: number): P => [
    2.5 + Math.sin(u) * (1.83 + 1.42 * v), 34.072 + Math.sin(12 * u + v * 3) * 0.006,
    -11.62 + Math.cos(u) * (1.63 + 1.18 * v),
  ];
  const stops = [0, 0.08, 0.14, 0.66, 0.75, 0.83, 1];
  for (let i = 0; i < 28; i++) {
    const a = -1.49 + i * 0.095, b = a + 0.095;
    stops.slice(1).forEach((v, j) => m.quad(p(a, stops[j]), p(b, stops[j]), p(b, v), p(a, v),
      { ...cloth, tint: [0x552426, 0xd0ab7b, 0x872a21, 0xe3b780, 0x872627, 0x521e20][j] }));
    for (let j = 0; j < 3; j++) m.bar(p(a + j * 0.032, 1), p(a + j * 0.032 + 0.012, 1.17 + 0.07 * Math.sin(i + j)), 0.022, { ...gold, glow: 0, tint: 0xeacaa4 }, 3, 0.011);
  }
  // A line of ears of wheat worked in the wide stripe.
  for (let i = 0; i < 23; i++) {
    const a = -1.42 + i * 0.11;
    for (const side of [-1, 1]) {
      const stitch = (t: number, v: number): P => {
        const q = p(a + t, 0.4 + side * v);
        q[1] += 0.013;
        return q;
      };
      m.quad(stitch(-0.036, 0), stitch(-0.018, 0.14), stitch(0.037, 0.2), stitch(0.018, 0.055),
        { ...cloth, tint: 0xe4ad62, glow: 0.35 });
    }
  }
  // A little light like the candle on the landing below.
  const x = 4.52, z = -10.53;
  c.turned(m, x, 34.02, z, [[0, 0.22], [0.07, 0.34], [0.13, 0.37], [0.18, 0.32]], 12, gold);
  c.tube(m, Array.from({ length: 10 }, (_, i): P => [
    x - 0.39 + Math.cos(i * 0.61) * 0.15, 34.2 + Math.sin(i * 0.61) * 0.15, z,
  ]), 0.033, gold, { n: 5 });
  c.turned(m, x, 34.2, z, [[0, 0.14], [0.38, 0.14], [0.46, 0.11]], 9, { ...wood, tint: 0xffdeb1 });
  c.turned(m, x, 34.65, z, [[0, 0.04], [0.1, 0.083], [0.31, 0.012]], 8, { ...gold, tint: 0xffedb7, glow: 1 });
  m.lamp(x, 34.82, z, 0xffaf5f, 6, 2.4);
  r.halo(x, 34.8, z, 0xffbc63, 1.63, 0.64, 0.24);
}
