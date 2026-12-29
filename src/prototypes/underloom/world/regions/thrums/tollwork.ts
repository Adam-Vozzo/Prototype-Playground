/** Fittings of the Toll Road made by the people who use it. */
import { c, type Coat, type Mason, type P } from './bits';

const brass: Coat = { tex: 'iron', tint: 0xc38741, glow: 0.28, solid: false, cell: 99 };
const cord: Coat = { tex: 'twist', solid: false, cell: 99, tint: 0xffdb9f };
const oak: Coat = { tex: 'plank', solid: false, cell: 99, tint: 0xb3744e };

/** The hub and the plugs that hold the two halves of the disc together.
 * The next two are under other spools. */
export function hub(m: Mason, x: number, y: number, z: number, w: number) {
  if (z > -12 && y < 2) return;
  c.turned(m, x, y, z, [[0.018, 0.33], [0.053, 0.28], [0.031, 0.19]], 12, brass, { caps: false });
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * i / 2 + x, r = w * 0.78;
    m.bar([x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(a) * r, y + 0.047, z + Math.sin(a) * r], 0.058, brass, 5, 0.043);
  }
  // The nick in the flange where the strand was secured.
  for (let i = 0; i < 2; i++) {
    const p = (t: number, h: number): P => [x + (i - 1) * 0.077, y + h, z - t * w];
    c.tube(m, [p(0.62, -0.22), p(0.68, 0.044), p(0.97, 0.044), p(1.02, -0.02), p(0.99, -0.2), p(0.79, -0.3)], 0.035, cord, { n: 4, caps: false });
  }
}

/** At hand height the brass rail dips under the lamps. */
export function handrail(m: Mason, a: P, b: P, sign: number) {
  const at = (t: number, d: number, h: number): P => {
    const p = c.mixP(a, b, t);
    return [p[0], p[1] + h, p[2] - sign * d];
  };
  const n = Math.ceil(c.dist(a, b) / 2.2);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    m.bar(at(t, 0.18, -0.33), at(t, 0.62, -0.33), 0.069, brass, 4);
    m.bar(at(t, 0.62, -0.35), at(t, 0.62, -0.12), 0.055, brass, 4);
    m.bar(at(t, 0.62, -0.19), at(t, 0.62, -0.06), 0.1, brass, 5);
  }
  m.bar(at(0, 0.62, -0.08), at(1, 0.62, -0.08), 0.095, { ...oak, tint: 0x85432a }, 8);
}

/** The little balance under the gable has been put up for the night.
 * One of the weights is still in it. */
export function scales(m: Mason) {
  const x = 2.17;
  m.bar([1.36, 3.16, 0], [2.36, 3.16, 0], 0.094, oak, 6);
  m.bar([1.38, 2.35, 0], [1.98, 3.16, 0], 0.062, brass, 5);
  m.bar([x, 3.16, 0], [x, 2.65, 0], 0.034, cord, 5);
  m.bar([x, 2.79, -0.85], [x, 2.51, 0.85], 0.068, brass, 6);
  m.bar([x - 0.11, 2.65, 0], [x + 0.11, 2.65, 0], 0.15, brass, 10, 0.11);
  for (const s of [-1, 1]) {
    const z = 0.81 * s, y = 1.78 - 0.14 * s;
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      m.bar([x, y + 0.87, z], [x + Math.cos(a) * 0.39, y + 0.21, z + Math.sin(a) * 0.39], 0.021, cord, 4);
    }
    c.turned(m, x, y, z, [[0, 0.13], [0.07, 0.32], [0.19, 0.41], [0.23, 0.43], [0.23, 0.38], [0.07, 0.14]],
      12, { ...brass, tint: 0xe6b45a, glow: 0.42 }, { caps: true });
    if (s > 0) c.turned(m, x, y + 0.07, z, [[0, 0.18], [0.24, 0.12], [0.29, 0.06], [0.35, 0.11], [0.42, 0.06]],
      8, { ...brass, tint: 0x458079 });
  }
}
