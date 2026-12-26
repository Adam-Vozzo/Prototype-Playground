/** Three lengths of waxed beech turn about the broad pins. From
 * the foot of the return stair one sees the backs of their knees. */
import { beam, deco, gallery, k, tube, type Mason, type P } from './comb';

const warm = { ...k.wood, uv: 2.35, tint: 0xffc59c, glow: 0.36, cell: 4 };
const red = deco({ tex: 'blackoak', tint: 0xc96d53, glow: 0.56 });
const lip = deco({ tex: 'bellmetal', tint: 0xffe4ad, glow: 0.64, double: true });
const axle = deco({ tex: 'reedcast', tint: 0x553443, glow: 0.38 });

/** On the outside of the beam, hanks of warp loop back below
 * the running boards. The sky shows through the slack in them. */
export function hanks(m: Mason, z: number) {
  const silk = deco({ tex: 'twist', tint: 0xffd4b6, glow: 0.66 });
  for (const s of [-1, 1]) {
    beam(m, [33 * s, 55.5, z], [33 * s, 41, 18.7], 0.31, 0.37, axle);
    beam(m, [33 * s, 26.2, z + 5.44], [33 * s, 41, 18.7], 0.33, 0.38, axle);
  }
  m.bar([-34, 41, 18.7], [34, 41, 18.7], 0.27, red, 7);
  for (let j = -3; j < 4; j++) {
    const x = j * 9.4;
    for (let i = 0; i < 7; i++) {
      const a = 1.1 + i * 0.24, h = 20 + 3.3 * Math.cos(j * 2.4) - i * 0.23;
      tube(m, [[x - a, 41, 18.7], [x - a * 0.6, h + 1, 17], [x, h, 17], [x + a * 0.6, h + 1, 17], [x + a, 41, 18.7]], 0.083, i % 3 ? silk : red, { n: 3, caps: false });
    }
  }
}

/** The round cheek of the hinge. The narrow line on the ground
 * is the same width as the one that rises and falls. */
export function hinge(m: Mason, a: number, b: number, z: number, last: boolean) {
  const end = last ? 28.6 : b;
  m.box((a + end) / 2, 28.058, z, end - a, 0.029, 0.39, deco({ tex: 'twist', tint: 0xffb30a, uv: 0.46, glow: 0.92 }));
  for (const x of [a + 0.33, b - 0.33]) {
    for (const s of [-1, 1]) {
      m.box(x, 27.89, z + s * 1.64, 0.69, 0.174, 2.56, red);
      for (let i = 0; i < 3; i++) m.bar([x, 28.05, z + s * (0.66 + i)], [x, 28.1, z + s * (0.66 + i)], 0.096, lip, 5);
    }
  }
  if (last) {
    m.box(end, 28.06, z - 1.46, 0.4, 0.02, 2.9, lip);
    return;
  }
  m.bar([b, 27.69, z - 2.81], [b, 27.69, z + 3.32], 0.38, axle, 10);
  for (const s of [-1, 1]) {
    const cheek = (i: number, r: number): P => [b + Math.cos(i * Math.PI / 10) * r, 27.69 + Math.sin(i * Math.PI / 10) * r, z + 2.68 * s];
    for (let i = 0; i < 20; i++) {
      m.quad(cheek(i, 1.82), cheek(i + 1, 1.82), cheek(i + 1, 2.05), cheek(i, 2.05), lip);
      if (!(i % 4)) m.bar(cheek(i, 0.29), cheek(i, 1.89), 0.138, red, 5);
    }
    m.bar([b, 27.69, z + 2.55 * s], [b, 27.69, z + 3.04 * s], 0.61, lip, 9);
    m.bar([b, 27.69, z + 3 * s], [b, 27.69, z + 3.18 * s], 0.39, red, 8);
  }
  beam(m, [b, 27.9, z - 3.33], [b - 4.5, 21, z - 3.33], 0.68, 0.65, red);
  beam(m, [b - 4.5, 21, z - 3.33], [b - 8, 27.9, z - 3.33], 0.68, 0.65, red);
  m.bar([b - 4.5, 21, z - 4], [b - 4.5, 21, z - 2.9], 0.73, lip, 10);
}

/** The bed is tucked into a much larger wooden shell, like the
 * palm of a hand. Light runs down the ends of the bent slats. */
export function bower(m: Mason) {
  gallery(m, 24, -1, 35.4, 6.08, 28, { open: 'e', coat: warm });
  const shell = (i: number, j: number): P => {
    const a = i * 0.178;
    return [29.5 + 5.53 * Math.cos(a), 28 + (4.5 + 0.45 * Math.sin(j * Math.PI / 7)) * Math.sin(a), -0.88 + j * 0.93];
  };
  for (let j = 0; j < 7; j++) {
    for (let i = 0; i < 10; i++) {
      m.quad(shell(i, j), shell(i, j + 1), shell(i + 1, j + 1), shell(i + 1, j),
        { ...warm, double: true, tint: j % 2 ? 0xe09670 : 0xeaaa7c });
    }
    m.bar(shell(10, j), shell(10, j + 1), 0.13, lip, 6);
  }
  for (const j of [0.15, 3.5, 6.86]) tube(m, Array.from({ length: 11 }, (_, i) => shell(i, j)), 0.16, red, { n: 5 });
  for (let i = 0; i < 5; i++) {
    m.box(30 - i * 0.82, 28.004, 2.4, 0.79, 0.025, 2.9 - 0.2 * i, deco({ tex: 'greyfelt', tint: 0xb35a41, glow: 0.49 }));
  }
  beam(m, [34.5, 27.57, -0.74], [34.5, 24.96, 7], 0.61, 0.67, red);
  beam(m, [24.6, 27.57, -0.74], [24.6, 24.96, 7], 0.61, 0.67, red);
}

/** Broad pieces of the same wood on the return. The iron bars
 * carry the ring from the heel of the beam. */
export function lower(m: Mason, a: number, b: number, y: number, z: number, depth: number) {
  gallery(m, a, z, b, z + depth, y, { coat: warm, open: y === 0 ? 'nw' : y === 11 ? 'w' : '' });
  for (const x of [a + 0.25, (a + b) / 2, b - 0.25]) {
    m.box(x, y - 0.45, z + depth / 2, 0.43, 0.5, depth + 0.22, red);
    for (const s of [-1, 1]) m.box(x, y + 0.06, z + depth / 2 + s * (depth / 2 - 0.37), 0.3, 0.054, 0.5, lip);
  }
  m.box((a + b) / 2, y - 0.59, z + 0.18, b - a - 0.09, 0.52, 0.5, axle);
  m.box((a + b) / 2, y - 0.09, z + 0.21, b - a - 0.09, 0.16, 0.23, lip);
  if (!y) {
    // Where the solid beam gives way to the three moving lengths
    // there is still a bottom chord. It picks up the sword arm.
    m.box(0, 0.19, 7.4, 71.89, 2.76, 3.8, { ...warm, tint: 0xb46f53, cell: 6 });
    for (const h of [0.36, 2.34]) m.box(0, h, 7.4, 71.8, 0.54, 4.14, axle);
    for (let j = 0; j < 6; j++) {
      const x = -35.2 + j * 11.68;
      for (const s of [-1, 1]) beam(m, [x + 5.84, 2.34, 7], [x + 5.84 + s * 5.84, 25.57, 7], 0.55, 0.66, red);
      m.bar([x + 5.84, 1.71, 6], [x + 5.84, 1.71, 5.02], 0.77, lip, 8);
      m.bar([x + 5.84, 1.71, 5.05], [x + 5.84, 1.71, 4.77], 0.44, red, 6);
    }
    m.bar([4, 4.2, 7], [4, 4.2, 3.81], 2.42, axle, 16);
    m.bar([4, 4.2, 3.85], [4, 4.2, 3.12], 1.95, lip, 16);
    m.bar([4, 4.2, 3.15], [4, 4.2, 2.66], 1.36, red, 8);
  }
  if (y === 14) {
    for (const x of [-4, 2]) beam(m, [-1.2, 21.45, -3.6], [x, 26.1, 6.8], 0.22, 0.28, red);
    m.bar([-1.2, 20.99, -3.6], [-1.2, 21.59, -3.6], 0.21, lip, 7);
  }
}
