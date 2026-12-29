/** The bull's-eyes in the right pedal. The glass is cast in eight pieces,
 * thick at the edge and thin where the iron spokes meet. */
import { deco, iron, tau, turned, type Mason, type P } from './bed';

const lead = deco({ ...iron, tint: 0x475e59, cell: 99 }),
  rim = deco({ ...iron, tint: 0xe2af75, glow: 0.17, cell: 99 }),
  edge = deco({ tint: 0x7fc5ac, glow: 0.22 });

export function skylight(m: Mason, x: number, z: number, flooded: boolean) {
  // The two lips clamp the glass from opposite sides. The top rim is low
  // enough to walk over. The lower one sits within the depth of the ribs.
  turned(m, x, 0, z, [[-0.02, 2.72], [0.18, 2.62], [0.26, 2.41], [0.26, 2.22], [0.04, 2.1]], 24, rim, { caps: false });
  turned(m, x, 0, z, [[-0.92, 2.12], [-1.13, 2.22], [-1.13, 2.46], [-0.78, 2.7]], 24, lead, { caps: false });
  for (const side of [1, -1]) {
    const y = side > 0 ? 0 : -0.8,
      on = (a: number, d: number, h: number): P => [x + Math.sin(a) * d, y + h * side, z + Math.cos(a) * d],
      tones = side > 0 ? [0x559b91, 0x79b9a7, 0x569c9b, 0x95c7ac] : [0x4eaa9f, 0x96efcc, 0x74d8bc, 0x9edfc2];
    for (let i = 0; i < 8; i++) {
      const a = i * tau / 8,
        pane = deco({ tint: tones[(i + Math.round(x + z + 40)) % 4], glow: flooded ? 0.31 : side > 0 ? 0.62 : 0.88 });
      for (let j = 0; j < 3; j++) {
        const p = a + (j + (side < 0 ? 1 : 0)) * tau / 24, q = p + side * tau / 24;
        m.quad(on(p, 2.16, 0.06), on(q, 2.16, 0.06), on(q, 1.79, 0.14), on(p, 1.79, 0.14), edge);
        m.quad(on(p, 1.79, 0.14), on(q, 1.79, 0.14), on(q, 0.38, 0.2), on(p, 0.38, 0.2), pane);
      }
      m.bar(on(a, 0.28, 0.23), on(a, 2.34, 0.19), i % 2 ? 0.078 : 0.12, lead, 5);
    }
    turned(m, x, y, z, [[0.01, 0.49], [0.32, 0.49], [0.37, 0.29]].map(([h, d]): [number, number] => [h * side, d]), 12, rim, { inner: side < 0, caps: false });
    m.bar(on(0, 0, 0.12), on(0, 0, 0.39), 0.3, lead, 8);
  }
}

/** The bands hold the staves of the air tub together. */
export function bands(m: Mason) {
  for (const [h, d] of [[0.37, 4.04], [3.78, 3.78], [5.32, 2.91]]) {
    turned(m, 0, h, 0, [[0, d - 0.16], [0, d + 0.09], [0.25, d + 0.06], [0.28, d - 0.22]], 32, rim, { caps: false });
  }
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12, on = (d: number, y: number): P => [Math.sin(a) * d, y, Math.cos(a) * d];
    m.bar(on(4, 0.48), on(3.72, 4.18), 0.085, lead, 6);
    m.bar(on(3.72, 4.18), on(2.84, 5.44), 0.085, lead, 6);
  }
}
