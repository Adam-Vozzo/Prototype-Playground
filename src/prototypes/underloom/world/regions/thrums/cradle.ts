/** The empty yarn carriage is still hung on two pegs at the Fringe.
 * The cheeks are a chimney up from the first eastern turn. */
import { c, type Coat, type Mason, type P, type ShapeKit } from './bits';

const wood: Coat = { tex: 'plank', tint: 0x93654f, cell: 5.6, solid: 'wood' };
const brass: Coat = { tex: 'roving', tint: 0xd29c55, glow: 0.31, cell: 99, solid: false };
const binding: Coat = { tex: 'twist', tint: 0x815435, cell: 99, solid: false };
const lip = { ...wood, tint: 0xeac08c, glow: 0.19 };

export function cradle(m: Mason, r: ShapeKit) {
  const base = 17.34, top = 41.65;
  // A loose shoe over the lip of the winding. Leave the line of lamps alone.
  for (let i = 0; i < 7; i++) {
    const z = (i - 3) * 0.51;
    m.box(14.08, base - 0.24, z, 5.28, 0.24, 0.499, { ...wood, tint: i % 2 ? 0xba8961 : 0xc79e70 }, 'b');
  }
  for (const side of [-1, 1]) {
    const z = side * 1.79;
    // The smooth inner face is rubbed pale. The hoops are all outside.
    m.box(13.42, base - 0.27, z, 3.94, top - base + 0.11, 0.38, { ...wood, tint: 0xc7986c });
    for (let j = 0; j < 3; j++) {
      const x = 11.54 + j * 1.88;
      m.box(x, base - 0.49, z + side * 0.25, 0.26, top - base + 0.44, 0.26, { ...wood, tint: 0x674337 }, 'bt');
      m.box(x, top - 0.45, z + side * 0.27, 0.29, 0.39, 0.34, brass);
    }
    for (let i = 0; i < 5; i++) {
      const y = base + i * 5.77;
      c.beam(m, [11.32, y, z + side * 0.41], [15.65, y + 0.21, z + side * 0.41], 0.21, 0.39, c.deco(wood));
      for (const x of [11.56, 15.33])
        m.bar([x, y + 0.08, z + side * 0.45], [x, y + 0.08, z + side * 0.57], 0.1, brass, 5);
    }
    m.box(12.47, top - 0.16, z, 2.18, 0.19, 0.416, lip, 'b');
    // Two outriggers go into the deck. A bent knee comes back under each.
    c.beam(m, [11.2, 41.19, z], [20.1, 41.19, z], 0.54, 0.49, wood);
    c.beam(m, [15.1, 38.2, z], [18.5, 41.15, z], 0.34, 0.38, wood);
    c.beam(m, [11.17, base - 0.48, z], [18, base - 0.52, z], 0.48, 0.44, wood);
    // The skein is gone. Its binding is still wound on the spindle ends.
    for (const y of [base - 0.43, top - 0.45]) {
      m.bar([11.5, y, z], [10.98, y, z], 0.43, brass, 8, 0.34);
      m.bar([11.1, y, z], [11.41, y, z], 0.453, binding, 7);
    }
  }
  // Scalloped brass on the underside of the grating, like the corners
  // of the bobbin that used to rest here. The ropes go back to the beam.
  const z0 = r.doors['th-10'].at[2];
  for (const z of [z0 - 4.13, z0 + 2.01]) {
    c.beam(m, [18.65, 73.4, z], [18.65, 76.1, z], 0.25, 0.24, c.deco(wood));
    const p: P = [18.65, 75.8, z];
    m.bar(p, [22.93, 77.23, z], 0.11, binding, 7);
    c.turned(m, 18.65, 75.84, z, [[0, 0.17], [0.24, 0.19], [0.43, 0.09]], 8, brass);
    m.bar([18.65, 73.36, z], [20.8, 72.02, z], 0.17, binding, 6);
  }
  // A bowsprit to push off from, level with the last turn on the rope.
  for (const z of [-1.79, 1.79]) m.box(14.77, top - 0.16, z, 2.42, 0.19, 0.99, lip, 'b');
  for (const y of [base - 0.41, top - 0.5]) {
    m.bar([11.52, y, -2.39], [11.52, y, 2.39], 0.33, { ...wood, tint: 0x673c28 }, 10);
    for (const z of [-1.14, 0, 1.14]) m.bar([11.52, y, z - 0.09], [11.52, y, z + 0.09], 0.37, brass, 7);
  }
  // Oil in the slot beneath the axle, visible from the blue lamp opposite.
  for (const y of [base - 0.47, top - 0.46]) {
    m.bar([11.51, y, 0], [11.51, y - 0.89, 0], 0.048, binding, 5);
    c.turned(m, 11.51, y - 1.38, 0, [[0, 0.11], [0.1, 0.25], [0.5, 0.16]], 8, { ...brass, tint: 0xffdea3, glow: 1 });
    r.halo(11.5, y - 1.06, 0, 0xffbc76, 4, 0.45, 0.21);
    m.lamp(11.31, y - 1.2, 0, 0xffbb6a, 9, 1.7);
  }
}

/** Lash the short, broken pieces of road to the heads of their pegs. */
export function shoes(m: Mason, at: (a: number, y: number, q: number) => P, a: number, y: number) {
  for (const s of [-1, 1]) {
    const p = (u: number, h: number, d: number) => at(a + s * u, y + h, d);
    // Three plies, each opening at the end. The short loose fibres
    // trail below the tread where nobody can mistake them for footholds.
    for (let j = -1; j <= 1; j++) {
      const r = 18.8 + j * 1.18, h = -0.77 + 0.12 * j * j;
      const line: Coat = { ...binding, tex: 'roving', tint: j ? 0xc38e5e : 0x956142, glow: 0.08 };
      const spike = 3.6 + 0.17 * Math.sin(j + a);
      m.bar(p(2.7, h, r), p(spike, h - 0.05, r + 0.13), 0.67, line, 6, 0.56);
      for (const t of [-1, 1]) {
        const q = r + t * 0.19;
        const drop = 0.68 + 0.4 * Math.cos(6 * a + j * 4 + t);
        c.tube(m, [p(spike - 0.39, h + 0.15, q), p(spike + 0.59, h - drop, q - s * 0.31)], u => 0.15 - 0.13 * u,
          { ...line, tint: t < 0 ? 0xecbd7f : 0xac7950 }, { n: 3, caps: false });
      }
    }
    c.beam(m, p(2.45, -1.85, 15.68), p(2.45, -2.36, 23), 0.39, 0.46, c.deco(wood));
    c.beam(m, p(2.45, -1.98, 17), p(2.45, -4.94, 23.12), 0.29, 0.33, c.deco(wood));
    for (let j = 0; j < 2; j++) {
      const u = 2.12 + j * 0.57;
      c.tube(m, [p(u, -0.22, 21.1), p(u, -1.5, 21.26), p(u, -2.35, 20.65),
        p(u, -2.23, 16.55), p(u, -1.84, 16.04), p(u, -0.19, 16.35)], 0.083, brass, { n: 4, caps: false });
    }
  }
}
