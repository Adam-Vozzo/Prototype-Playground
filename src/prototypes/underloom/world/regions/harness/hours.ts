/** The Office used the bells for lamps. The length of the tongue is the length of the wick. */
import { beam, deco, lampHung, timber, tube, turned, type Kit, type Mason, type P } from './office';

const bronze = deco({ tex: 'bellmetal', tint: 0xffc276, glow: 0.18 });
const polished = deco({ tex: 'bellmetal', tint: 0xffdf95, glow: 0.63 });
const iron = deco({ tex: 'iron', tint: 0x504358 });
export const walnut = { ...timber, tint: 0x583841, cell: 3 };

/** The yoke takes the weight on two wires, the third carries the light. */
export function hour(m: Mason, r: Kit, x: number, lip: number, z: number, h: number, top: number, power: number) {
  const crown = lip + h, n = h > 3 ? 24 : 15;
  m.at(x, lip, z, 0, () => {
    const skirt = (rows: [number, number][], coat = bronze, inner = false) =>
      turned(m, 0, 0, 0, rows.map(([y, radius]) => [y * h, radius * h]), n, coat, { inner, caps: false });
    skirt([[0, 0.56], [0.039, 0.57], [0.09, 0.5], [0.22, 0.414], [0.53, 0.32], [0.76, 0.303], [0.83, 0.27], [0.9, 0.12], [0.93, 0.07]]);
    skirt([[0, 0.56], [0, 0.49], [0.17, 0.38], [0.52, 0.27], [0.78, 0.23], [0.87, 0.01]], { ...bronze, tint: 0xf58b3c, glow: 0.72 }, true);
    skirt([[0.032, 0.572], [0.051, 0.566], [0.067, 0.535]], polished);
    skirt([[0.22, 0.416], [0.25, 0.412], [0.264, 0.402]], polished);
    skirt([[0.71, 0.31], [0.735, 0.315], [0.76, 0.305]], polished);
    m.box(0, h * 0.91, 0, h * 1.06, h * 0.13, h * 0.17, walnut);
    for (const s of [-1, 1]) {
      const u = s * h * 0.42;
      m.box(u, h * 0.895, 0, h * 0.09, h * 0.16, h * 0.19, iron);
      m.bar([u, h, 0], [u, top - lip, 0], 0.028 * h, bronze, 6);
    }
  });
  lampHung(m, r, x, crown, z, h + 0.16, { reach: 6 + h * 2, size: Math.min(4.6, h * 1.16), power });
}

/** The wind chest carries pipes cut to length. Each foot sits in a hole in the cap. */
function rank(m: Mason, w: number, high: number, count: number, base: number) {
  const step = w / count, a = step * 0.445, sides = a > 0.36 ? 10 : 8;
  m.box(0, 0, 0, w + 0.12, base, 2 * a + 0.18, walnut, 'b');
  m.box(0, base, 0, w + 0.24, 0.13, 2 * a + 0.28, bronze);
  m.box(0, 0.12, 0, w + 0.19, 0.08, 2 * a + 0.22, polished);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * step - w / 2,
      h = (high - base) * (0.43 + 0.57 * (1 - Math.abs(x * 2 / w)) ** 1.5),
      foot = Math.min(0.68, h * 0.25);
    turned(m, x, base + 0.1, 0, [[0, a * 0.32], [foot, a], [h, a]], sides,
      { ...bronze, tint: [0xdbc8a1, 0xffcf8b, 0xe5b97c, 0xeddbbf][i % 4] }, { caps: 'top', cap: iron });
    turned(m, x, base + h, 0, [[0, a + 0.006], [0.1, a + 0.018]], sides, polished, { caps: false });
    m.box(x, base + foot + 0.19, a, a, a * 0.69, 0.03, iron, 'ntbew');
  }
}

/** A kneeler under each light. The high backs sit on the wall so the aisle stays clear. */
export function stalls(m: Mason, z: number) {
  m.at(-20.94, 0, z, Math.PI / 2, () => {
    const worn = { ...timber, tint: 0xb8815d };
    m.box(0, 0.4, 0.13, 4.58, 0.12, 0.58, walnut, '', worn);
    m.box(0, 0.08, -0.21, 4.58, 1.07, 0.16, walnut);
    m.box(0, 1.15, -0.21, 4.68, 0.106, 0.22, worn);
    m.box(0, 0, 0.72, 4.12, 0.15, 0.26, { tex: 'wool', tint: 0x824157, solid: 'cloth' }, 'b');
    for (const s of [-1, 1]) {
      m.box(s * 2.29, 0, 0.05, 0.17, 0.83, 0.8, walnut, 'b', worn);
      m.box(s * 2.29, 0.83, -0.22, 0.17, 0.54, 0.25, walnut, 'b');
      turned(m, s * 2.29, 1.37, -0.22, [[0, 0.105], [0.12, 0.145], [0.28, 0.038]], 8, bronze, { caps: 'top' });
    }
  });
}

/** Dark ribs loop round a great eye. The short tongues hang in the bays nearest the door. */
export function belfry(m: Mason, r: Kit, bays: number[]) {
  for (const [i, z] of bays.filter(b => b >= -34 && b <= 30).entries()) {
    const x = -11.6;
    const y = 10 + (i % 3) * 1.2;
    const bow = (s: number): P[] => [[x + s * 3.8, 47, z], [x + s * 3.8, y + 1.4, z], [x + s * 3.48, y - 1.2, z], [x + s * 2.56, y - 3.16, z], [x + s * 1.46, y - 4.21, z], [x, y - 5, z]];
    for (const s of [-1, 1]) {
      const rib = bow(s);
      tube(m, rib, 0.24, deco({ ...walnut, cell: 6 }), { n: 6, caps: false });
      tube(m, rib.map(([a, b, c]): P => [a, b, c - 0.225]), 0.053, polished, { n: 4, caps: false });
      for (let j = 2; j < 5; j++) {
        const [a, b, c] = rib[j];
        m.bar([a, b, c], [a, 47, c], 0.042, bronze, 4);
      }
    }
    if (i % 3 === 0) hour(m, r, x, i ? 3.1 : 1.76, z, i ? 2.14 : 1.51, y - 4.52, i ? 3 : 4.4);
  }
  // Only the Court balcony is level with the great bell. Its yoke hangs from the same beam as the first two eyes.
  hour(m, r, -3.6, 29.1, -34, 6.3, 47, 3.7);
  // From the Court the hour can still be read on the yoke. The minute hand is bent.
  const face = deco({ tint: 0xffcf73, glow: 0.92, double: true });
  const clock = (i: number, r: number, d = 0): P =>
    [-3.6 + r * Math.sin(i * Math.PI / 18), 35.21 + r * Math.cos(i * Math.PI / 18), -34.76 - d];
  for (let i = 0; i < 36; i++) {
    m.tri(clock(i, 0), clock(i, 2.15), clock(i + 1, 2.15), face);
    m.quad(clock(i, 2.11, 0.02), clock(i, 2.34), clock(i + 1, 2.34), clock(i + 1, 2.11, 0.02), { ...polished, double: true });
    m.quad(clock(i, 2.34), clock(i, 2.34, -0.27), clock(i + 1, 2.34, -0.27), clock(i + 1, 2.34), { ...iron, double: true });
    if (i % 3 === 0) m.bar(clock(i, 1.62, 0.06), clock(i, 2.04, 0.06), 0.083, iron, 4);
  }
  m.bar(clock(0, 0, 0.12), clock(-6, 1.31, 0.12), 0.12, iron, 5);
  m.bar(clock(0, 0, 0.15), clock(4, 1.36, 0.15), 0.084, iron, 5);
  m.bar(clock(4, 1.36, 0.15), clock(5, 1.8, 0.21), 0.075, iron, 5);
  m.lamp(-3.6, 34, -37.4, 0xffaa4b, 9, 3.8);
  // Light scattered off the stone below the three lower panes. The east aisle stays in shadow.
  for (const z of bays.filter(b => b >= -34 && b <= 22)) {
    const t = (1.9 + 5.4) / 0.42;
    m.lamp(-21.3 + t * 0.62, 1.55, z + 4 - t * 0.66, 0xffcf84, 6.1, 4.4);
  }
  // The short ranks sit beneath the gallery, the tall ones between the windows.
  // The great bass pipes stand forward of the organ case. Leave the
  // first bay open overhead as far as the turn into the sun.
  m.at(-16.91, 0, -46.72, 0, () => rank(m, 8.5, 27.8, 9, 0.6));
  m.at(-14.6, 0, -44.91, 0, () => rank(m, 3.86, 29, 4, 0.58));
  m.at(-13.39, 0, -40.35, Math.PI, () => rank(m, 1.61, 19, 2, 0.58));
  m.lamp(-14.23, 3.9, -42.14, 0xffbf6d, 8, 3.2);
  m.at(-9.97, 0, -46.72, 0, () => rank(m, 4.6, 5.12, 7, 0.6));
  for (const x of [-4.4, 2.3, 9, 15.7])
    m.at(x, 0, -46.72, 0, () => rank(m, 6.32, 5.12, 9, 0.6));
  for (const z of bays.filter(b => b >= -34 && b <= 30)) {
    // Recess the chest against the pier, clear of the view back past the last pew.
    m.at(-21.02, 0, z, Math.PI / 2, () => {
      rank(m, 2.48, 15.5 + 3 * Math.cos(z * 0.25), 5, 0.64);
      for (const s of [-1, 1]) {
        beam(m, [s * 1.25, 0.72, 0.34], [s * 1.25, 8.2, 0.34], 0.14, 0.14, walnut);
        beam(m, [s * 1.25, 8.2, 0.34], [s * 3.94, 11.9, 0.34], 0.19, 0.25, walnut);
      }
      m.box(0, 8.04, 0.34, 2.65, 0.18, 0.14, bronze);
    });
  }
}
