import { deco, tau, type Mason, type P } from './bed';

type Point = [number, number];

/** The mill wheel in the Chapel. Set the glass back a little from every
 * edge so that the dark lead shows between the pieces, even from the pews. */
export function wheelLight(m: Mason, x: number, z: number, base: number) {
  const hub = 18.24, width = 2.58, foot = hub - width,
    deep = [0x145886, 0x287f9d, 0x243e78, 0x28688e],
    surf = [0x42cacb, 0x4ea8bc, 0xabf1d6, 0x3586a2],
    brass = [0xffaf38, 0xffdf83, 0xf38935, 0xffca53],
    dark = deco({ tint: 0x141327, glow: 0.09, double: true }),
    at = ([u, v]: Point): P => [x + u, v, z],
    pane = (points: Point[], tint: number, glow: number) => {
      const mid = (axis: 0 | 1) => points.reduce((s, p) => s + p[axis], 0) / points.length,
        u = mid(0), v = mid(1);
      m.poly(points.map(([a, b]): P => [x + a * 0.9 + u * 0.1, b * 0.9 + v * 0.1, z + 0.026]), deco({ tint, glow, double: true }));
    };
  // A round head above the water.
  m.quad([x - width, base, z], [x + width, base, z], [x + width, hub, z], [x - width, hub, z], dark);
  const radial = (i: number, radius: number): Point => [Math.cos(i * tau / 24) * radius, hub + Math.sin(i * tau / 24) * radius],
    outer = (j: number): Point => {
      const [a, b] = radial(j, 1);
      return radial(j, j <= 12 ? width : width / Math.max(Math.abs(a), Math.abs(b - hub)));
    };
  for (let i = 0; i < 24; i++) {
    if (i < 12) m.tri(at([0, hub]), at(outer(i)), at(outer(i + 1)), dark);
    pane([radial(i, 2.12), outer(i), outer(i + 1), radial(i + 1, 2.12)], i < 12 ? deep[i % 4] : surf[i % 4], 0.94);
    const band = (a: number, b: number, colour: number, glow: number) =>
      pane([radial(i, a), radial(i, b), radial(i + 1, b), radial(i + 1, a)], colour, glow);
    band(1.72, 2.05, brass[(i + 1) % 4], 1.28);
    band(0.51, 1.65, i % 3 === 0 ? brass[i % 4] : deep[i % 4], i % 3 === 0 ? 1.44 : 0.88);
    if (i % 3 === 0) pane([[0, hub], radial(i, 0.46), radial(i + 3, 0.46)], i % 2 ? 0xff7240 : 0xffdfa4, 1.68);
  }
  // Two breakers and a few gold reflections between the crests.
  const wave = (i: number, j: number): Point => {
    const rise = j === 0 || j === 7 ? 0 : 0.27 * Math.sin(i * 1.47 + j * 0.63);
    return [(i / 4 - 1) * width, base + (foot - base) * j / 7 + rise];
  };
  for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) {
    const a = wave(i, j), b = wave(i + 1, j), c = wave(i + 1, j + 1), e = wave(i, j + 1);
    if ((j + 1) % 3 === 0) {
      pane([a, b, c], surf[(i + 2) % 4], 1.1);
      pane([a, c, e], i % 4 === 2 ? 0xffdd9a : surf[i % 4], 1.26);
    } else pane([a, b, c, e], (j % 3 === 0 ? deep : surf)[(i + j) % 4], 0.82);
  }
  m.lamp(x, hub, z + 1.1, 0xffb461, 10, 5.5);
  m.lamp(x, foot - 1.5, z + 1.15, 0x58d9f6, 11, 4.8);
}
