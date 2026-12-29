/** The guide pillars stay behind as the bell drops. The lead and the
 * bright part of each bearing travel with it. */
import { deco, iron, oak, tau, tube, turned, type Kit, type Mason, type P } from './bed';

const lead = deco({ tex: 'iron', tint: 0x273448, glow: 0.23, cell: 99 }),
  brass = deco({ tex: 'brass', tint: 0xf7af42, glow: 0.45, cell: 99 }),
  shine = deco({ tint: 0xffdc84, glow: 0.91, cell: 99 }),
  cord = deco({ tex: 'twist', tint: 0xe0b271, cell: 99 });

export function ballast(m: Mason, R: number) {
  const rim = (y: number, radius: number, w: number, coat = brass) =>
    turned(m, 0, y, 0, [[0, radius - 0.22], [0.03, radius], [w - 0.03, radius], [w, radius - 0.22]], 20, coat, { caps: false });
  rim(-0.76, R + 0.53, 0.21, lead);
  rim(-0.59, R + 0.18, 0.35, lead);
  rim(-0.27, R + 0.12, 0.12);
  rim(3.03, R + 0.09, 0.11);
  rim(3.55, R + 0.1, 0.16, shine);
  rim(-0.43, 1.97, 0.13, lead);
  for (let j = 0; j < 20; j++) {
    const a = j * tau / 20;
    m.at(0, 0, 0, a, () => {
      // A lug on each casting, a rib under every other one.
      m.bar([0, -0.46, 4.08], [0, -0.46, 4.28], 0.102, brass, 6);
      m.bar([0, 3.35, 3.91], [0, 3.35, 4.08], 0.091, shine, 6);
      if (j % 2 === 0) {
        m.box(0, -0.63, 2.93, 0.24, 0.32, 2.13, lead);
        m.bar([0, -0.66, 2.15], [0, -0.36, 2.15], 0.13, brass, 6);
        if (j !== 4 && j !== 6) {
          m.box(0, -0.22, R, 0.19, 3.31, 0.17, lead);
          m.box(0, -0.18, R + 0.092, 0.069, 3.18, 0.034, brass);
          for (const y of [0.15, 2.65]) m.bar([0, y, R], [0, y, R + 0.16], 0.098, shine, 6);
        }
      }
    });
  }
  for (const s of [-1, 1]) {
    m.box(0, 0.6, s * 4.42, 0.68, 1.4, 1.19, lead);
    for (const y of [0.62, 1.78]) m.box(0, y, s * 4.44, 0.74, 0.15, 1.25, brass);
    // Two heavy soles bolted to the deck where the stitch waits.
    m.at(-2.43, 0.027, s * 0.31, Math.PI / 2, () => {
      m.box(0, 0, 0, 0.46, 0.15, 0.99, lead);
      for (const z of [-0.31, 0.21])
        tube(m, [[-0.24, 0.08, z], [-0.19, 0.28, z], [0, 0.34, z], [0.19, 0.28, z], [0.24, 0.08, z]], 0.057, brass, { n: 5 });
    });
  }
}

export function guides(m: Mason, r: Kit) {
  for (const side of [-1, 1]) {
    const z = 5.22 * side;
    turned(m, -3, 0, z, [[0, 0.96], [0.47, 0.96], [0.66, 0.6], [1.64, 0.6], [1.93, 0.38], [17.1, 0.38], [17.35, 0.78], [18.27, 0.78]], 10, { ...iron, tint: 0x465269, cell: 2 }, { caps: 'top' });
    for (let i = 2; i < 17; i++) {
      const wide = i % 3 ? 0.22 : 0.54;
      m.box(-2.62, i, z, 0.09, i % 3 ? 0.072 : 0.16, wide, i % 3 ? brass : shine);
    }
    for (const h of [1.63, 5.35, 17.42]) turned(m, -3, h, z, [[0, 0.58], [0.07, 0.71], [0.29, 0.71], [0.36, 0.58]], 10, brass, { caps: false });
    m.bar([-3, 17.6, z], [-3, 14.8, side * 12.84], 0.33, lead, 8);
    m.lamp(-2.1, 9.1, z, 0x58dbb1, 10, 4.7);
    // A boarding strip turns at the rail, worn through on the bend.
    const wood = deco({ ...oak, tint: 0x99563c, cell: 2 });
    for (let j = 0; j < 9; j++) {
      const x = 1.56 + j * 0.57;
      m.box(x, 12.008, side * 0.61, 0.546, 0.038, 1.22, wood, 'b');
      m.box(x, 12.05, side * 1.14, 0.54, 0.018, 0.088, brass, 'b');
    }
    const path: P[] = [[1.44, 12.13, side * 1.23], [4.3, 12.065, side * 1.23], [6.24, 12.16, side * 1.23], [7.29, 12.08, side * 1.15], [9.3 + side * 1.18, 12.08, side * 0.54 - 0.33], [9.84 + side * 1.18, 12.08, -2.65], [9.84 + side * 1.18, 12.08, -6.92]];
    tube(m, path, 0.067, cord, { n: 6 });
  }
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 0.47;
    const x = -3 + Math.sin(a) * (1.82 + i * 0.23), z = 1.2 + i * 1.07;
    m.at(x, 0.066, z, i * 0.035, () => {
      m.box(i % 2 ? 0.23 : -0.23, 0, 0, 0.32, 0.02, 0.55, brass, 'b');
    });
  }
  r.mark('spawn.tr-3', 10.04, 12.08, -5.63, -1.17);
}
