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
