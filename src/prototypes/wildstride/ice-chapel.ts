import { Batch, sigil, type Point } from './mesh';
import { cord, diamond, gilt, iron, loft, pennant, type Workshop } from './waycraft';

// The old seed chapel stands behind the altar. The window is a six-leaf seed head.
// The first thaw inside the vault lights the gallery and the hanging lanterns.
export function chapel(w: Workshop) {
  const b = w.frame,
    glass = new Batch(),
    lights = new Batch(),
    shell = new Batch(true);
  const dark = 0x29313f,
    slate = 0x42516a,
    jade = 0x24747b,
    ice = 0x91b9d1,
    snow = 0xf3f8ff;
  const beam = 0x473437,
    oak = 0x7d4a39,
    brass = 0xd09950,
    flame = 0xffbc59;
  const sides = [-1, 1];
  const peak = (x: number, z: number, y: number, r: number, d: number, h: number) => {
    for (const sign of sides) {
      for (let i = 0; i < 4; i++) {
        const tile = (j: number, k: number, offset = 0): Point => {
          const t = j / 4;
          return [x + sign * r * t, y + h * (1 - t) + 0.32 * t ** 3 + offset, z + k * d];
        };
        b.quad(
          tile(i, -1),
          tile(i, 1),
          tile(i + 1, 1),
          tile(i + 1, -1),
          i === 3 ? ice : snow,
          sign === 1 ? 0.95 : 0.79,
        );
        b.quad(tile(i, -1, -0.22), tile(i, 1, -0.22), tile(i + 1, 1, -0.22), tile(i + 1, -1, -0.22), slate);
        for (const g of sides) {
          b.beam(tile(i, g, -0.18), tile(i + 1, g, -0.18), 0.117, 0.112, beam, 6);
          b.beam(tile(i, g, -0.05), tile(i + 1, g, -0.05), 0.052, 0.052, brass, 5);
          b.tri(
            [x, y, z + g * (d - 0.15)],
            tile(i, g, -0.17),
            tile(i + 1, g, -0.17),
            sign === 1 ? oak : 0x583a36,
          );
        }
      }
      for (let j = 0; j < 15; j++) {
        const u = x + sign * r,
          v = z + d * (j / 7 - 1);
        b.beam([u, y + 0.27, v], [u, y - 0.12 - w.rand() * 0.61, v], 0.029 + w.rand() * 0.075, 0.005, ice, 5);
      }
      b.beam([x + sign * r, y + 0.19, z - d], [x + sign * r, y + 0.19, z + d], 0.15, 0.15, slate, 7);
    }
    b.beam([x, y + h, z - d - 0.22], [x, y + h, z + d + 0.22], 0.12, 0.12, brass, 7);
    for (const side of sides) {
      const tip: Point = [x, y + h + 0.48, z + side * (d + 0.42)];
      b.beam([x, y + h, z + side * d], tip, 0.14, 0.07, beam);
      b.rock(...tip, 0.11, 0.2, 0.11, gilt);
    }
  };
  // The retaining wall extends down into the seeded slope.
  b.box(0, -1.73, -3.96, 4.72, 5, 4.51, slate);
  b.box(0, 0.66, -3.96, 4.84, 0.27, 4.56, ice);
  b.box(0, 2.19, -3.96, 4.48, 2.92, 4.44, beam);
  for (const side of sides) {
    for (let i = 0; i < 9; i++) {
      const y = 0.93 + i * 0.3;
      b.beam([side * 2.22, y, -6.28], [side * 2.22, y, -1.65], 0.17, 0.17, i % 2 ? oak : 0x633b2e, 8);
      b.beam(
        [-2.39, y, -3.96 + side * 2.24],
        [2.39, y, -3.96 + side * 2.24],
        0.17,
        0.17,
        i % 3 ? oak : 0x713f30,
        8,
      );
    }
    for (let j = 0; j <= 3; j++) {
      const z = -5.98 + j * 1.38;
      b.beam([side * 2.33, -0.4, z], [side * 2.33, 3.51, z], 0.18, 0.13, beam);
      b.box(side * 2.34, 1, z, 0.43, 0.16, 0.48, brass);
      if (j < 3) {
        b.box(side * 2.41, 2.23, z + 0.68, 0.1, 1.48, 0.72, dark);
        for (let k = 0; k < 2; k++)
          glass.box(side * 2.48, 2.25, z + 0.48 + k * 0.39, 0.04, 1.24, 0.24, flame);
      }
    }
    for (let i = 0; i <= 6; i++) {
      const x = side * (2.29 - i * 0.3);
      const h = 1.24 + w.rand() * 1.25;
      shell.rock(x, 0.3, -1.46, h * 0.33, h, 0.49, slate, w.rand(), 0.94, ice);
    }
    shell.rock(side * 2.46, -0.42, -1.55, 1.13, 2.2, 0.82, ice, w.rand(), 1, snow);
    for (let i = 0; i < 8; i++) {
      const x = side * (2.24 + w.rand() * 0.87),
        z = -0.98 - w.rand() * 4.8;
      b.beam(
        [x, -0.94, z],
        [x + side * 0.42, 1.04 + w.rand() * 2.47, z - 0.12],
        0.43,
        0.027,
        i % 2 ? ice : 0xb5e1ed,
        5,
      );
    }
  }
  peak(0, -3.96, 3.09, 2.89, 2.62, 3.2);
  // Square timber lantern, gallery and steep spire.
  b.box(0, 5.8, -4.73, 1.52, 2.51, 1.5, dark);
  for (const j of sides) {
    for (const k of sides) {
      b.beam([j * 0.78, 5.31, -4.73 + k * 0.76], [j * 0.72, 7.86, -4.73 + k * 0.73], 0.128, 0.095, oak);
      glass.box(j * 0.35, 7.32, -4.73 + k * 0.72, 0.46, 0.97, 0.1, flame);
      glass.box(j * 0.72, 7.32, -4.73 + k * 0.35, 0.1, 0.97, 0.46, flame);
    }
  }
  loft(
    b,
    [
      [5.8, 1.57, 1.57, slate, 0, -4.73],
      [6.02, 1.65, 1.65, snow, 0, -4.73],
      [6.7, 1, 1, gilt, 0, -4.73],
      [6.78, 1, 1, brass, 0, -4.73],
    ],
    8,
  );
  loft(
    b,
    [
      [7.65, 1.38, 1.38, brass, 0, -4.73],
      [7.81, 1.42, 1.42, snow, 0, -4.73],
      [8.56, 0.75, 0.75, jade, 0, -4.73],
      [9.81, 0.15, 0.15, gilt, 0, -4.73],
      [10.13, 0.05, 0.05, gilt, 0, -4.73],
    ],
    8,
  );
  diamond(lights, 0, 10.19, -4.73, 0.17, 0.29, flame);
  // High round rose, glazed with alternating panes of amber and frost.
  const rose = (a: number, r: number, z = -1.205): Point => [Math.cos(a) * r, 4.08 + Math.sin(a) * r, z];
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      next = a + Math.PI / 6;
    b.beam(rose(a, 0.972), rose(next, 0.972), 0.096, 0.096, brass, 6);
    glass.tri(rose(a, 0.91), rose(next, 0.91), rose(0, 0), i % 2 ? 0xffcb69 : 0xff8a39);
    b.beam(rose(a, 0.92, -1.18), rose(a, 0, -1.18), 0.046, 0.046, iron, 5);
  }
  for (const i of sides) {
    const x = i * 1.88;
    b.beam([x, -0.41, -1.29], [x, 3.91, -1.29], 0.154, 0.12, dark);
    b.beam([x, 3.79, -1.19], [i * 1.11, 2.87, -1.19], 0.07, 0.07, brass);
    b.box(x, 2.9, -1.02, 0.47, 1.57, 0.2, jade);
    sigil(b, x, 2.99, -0.89, 0.56, gilt);
    cord(
      b,
      [
        [x, 3.64, -1.04],
        [x, 3.2, -0.13],
        [x, 2.88, -0.13],
      ],
      0.035,
      brass,
    );
    b.box(x, 2.6, -0.13, 0.39, 0.63, 0.36, iron);
    lights.box(x, 2.61, 0.057, 0.284, 0.39, 0.037, flame);
    b.box(x, 2.92, -0.13, 0.53, 0.12, 0.45, brass);
  }
  pennant(w, 2.32, -0.9, 5.23, 1, 0xb34137);
  // Sheltered altar and winter shoots, in reach of the ranger's hands.
  b.box(0, 0.09, 0.19, 2.26, 1.08, 1.04, slate);
  b.box(0, 0.61, 0.19, 2.38, 0.15, 1.13, ice);
  b.box(0, 0.73, 0.12, 1.28, 0.18, 0.62, brass);
  b.box(0, 0.87, 0.12, 1.04, 0.16, 0.48, beam);
  b.box(0, 0.47, 0.762, 0.61, 0.28, 0.06, brass);
  for (const side of sides) {
    for (const j of [-1, 0, 1]) {
      const x = side * 0.84;
      b.beam(
        [x, 0.67, 0.37],
        [x + 0.17 * j, 0.93 + (1 - Math.abs(j)) * 0.12, 0.34],
        0.042,
        0.068,
        0x45b599,
        5,
      );
    }
    lights.rock(side * 0.85, 0.745, 0.43, 0.126, 0.178, 0.14, 0xffc1e5);
  }
  w.place(shell);
  const glow = w.shine(glass, 0xffba75, [0, 4, -1], 6.2);
  const warmth = w.shine(lights, 0xffcf87, [0, 1.04, 0.48], 2.01);
  let shine = 0,
    last = -1;
  w.cues.push((t, p, night, reduced) => {
    shine = reduced || last < 0 || t < last ? p : Math.min(p, shine + Math.max(0, t - last) * 0.89);
    last = t;
    glow(0.042 + 0.94 * shine, night);
    warmth(0.24 + 0.73 * shine + 0.07 * Math.sin(t * 3), night);
  });
}
