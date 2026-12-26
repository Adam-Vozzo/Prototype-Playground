/** Seven embroidery hoops hanging on a broken line. The torn
 * selvedge in each has the colour of its keeper's step. */
import { beam, deco, k, tau, type Mason, type P } from './comb';

const dark = deco({ tex: 'blackoak', tint: 0x704a7b, glow: 0.55, double: true });
const pale = deco({ tex: 'bellmetal', tint: 0xffdecc, glow: 0.71, double: true });
const hemp = deco({ tex: 'twist', tint: 0xffdfda, glow: 0.63 });
const pearl = deco({ tex: 'plain', tint: 0xffebdd, glow: 1 });
export const plum = { ...k.wood, tint: 0xb58fb8, glow: 0.46, cell: 5 };
export const silks = [0xe2a780, 0xcbd5b8, 0xc6a2bd, 0x9bb2d2, 0xe8c599, 0xc3a2de, 0xe1b593];

export function hoop(m: Mason, x: number, y: number, z: number, i: number) {
  // Turn the fourth one to face the bend.
  m.at(x, y, z, i === 3 ? -0.88 : 0, () => {
    const p = (j: number, r: number, u: number): P => [u, 2.88 + r * Math.cos(j * tau / 28), r * Math.sin(j * tau / 28)];
    for (let j = 0; j < 28; j++) {
      for (const s of [-1, 1]) {
        const u = s * 0.29;
        m.quad(p(j, 3.78, u), p(j + 1, 3.78, u), p(j + 1, 4.15, u), p(j, 4.15, u), dark);
        m.quad(p(j, 3.71, u), p(j + 1, 3.71, u), p(j + 1, 3.78, u), p(j, 3.78, u), pale);
      }
      for (const r of [3.71, 4.15]) m.quad(p(j, r, -0.29), p(j + 1, r, -0.29), p(j + 1, r, 0.29), p(j, r, 0.29), r > 4 ? dark : pale);
    }
    const silk = { ...k.cloth, solid: false as const, tint: silks[i], double: true, glow: 0.7, cell: 8 };
    const fringe = (j: number): P => [0.21 * Math.sin(j * 1.65), 4 + 0.61 * Math.sin(i + j * 0.56) + 0.7 * (j % 2), (j - 8) * 0.395];
    for (let j = 0; j < 16; j++) {
      const a = -4.7 + j * 9.4 / 16, b = a + 9.4 / 16;
      m.quad(p(a, 3.86, 0), p(b, 3.86, 0), fringe(j + 1), fringe(j), silk);
    }
    // The wedges on the post and the collars on the rim bear
    // the weight. Light the face below each one.
    m.box(0, 6.72, 0, 0.88, 0.67, 0.84, pale);
    for (const s of [-1, 1]) {
      m.bar([0, 7.22, 0.26 * s], [0, 46.9 - y, s * 0.26], 0.093, hemp, 3);
      m.box(0, -0.51, s * 2.52, 0.92, 0.66, 0.47, dark);
      m.box(0, 0.11, s * 2.5, 0.73, 0.24, 0.43, pale);
      m.bar([0, 4.41, 3.58 * s], [0, 2.47, 3.58 * s], 0.046, dark, 4);
      m.bar([0, 2.49, 3.58 * s], [0, 1.91, 3.58 * s], 0.198, pearl, 4, 0.094);
    }
  });
  m.lamp(x, y + 2.96, z - 1.13, 0xffd8b8, 9, 3.7);
  m.box(x, y + 0.003, z, 2.66, 0.031, 4.99, { ...dark, tex: 'greyfelt', tint: 0x7c4f7a });
  for (const s of [-1, 1]) {
    m.box(x + s * 1.24, y + 0.036, z, 0.084, 0.012, 4.92, pale);
    m.box(x, y - 0.41, z + s * 2.54, 5.32, 0.37, 0.26, dark);
  }
}

/** The cords, from the first frame to the two cork weights,
 * terminate on the same bent rail, braced against the end comb. */
export function yoke(m: Mason, f: P[]) {
  const path = [[33, 0, 6.3], ...f, [10.4, 0, -7.6], [21.2, 0, -7.92], [33, 0, 6.3]];
  for (let j = 1; j < path.length; j++) {
    const [x, , z] = path[j - 1], [u, , v] = path[j];
    beam(m, [x, 47, z], [u, 47, v], 1.37, 1.21, dark);
    m.box(x, 46.19, z, 1.4, 1.5, 1.43, pale);
  }
  beam(m, [33, 25.36, 6.3], [33, 47, 6.3], 1.2, 1.15, dark);
  for (const x of [28.6, 34.9]) beam(m, [x, 17.49, 14.8], [x, 12, 6.3], 0.48, 0.6, dark);
  for (const [x, y, z, u, v] of [[9, 13, -8, 10.4, -7.6], [16.2, 12.4, -5, 21.2, -7.92]]) {
    m.bar([u, y + 0.6, v], [x, y + 0.38, z], 0.14, pale, 6);
    m.bar([x, y + 0.36, z], [u, y + 3.1, v], 0.096, dark, 4);
    m.bar([x, y + 0.59, z], [x, y, z], 0.13, pearl, 5);
  }
}

/** Cork pinning faces held by two straps each. The lower hangs
 * clear of the line from the last ring down to the landing. */
export function weights(m: Mason) {
  for (const [x, y, z, h] of [[10.4, 3.4, -7.6, 5], [21.2, 0.2, -7.92, 7]]) {
    m.box(x, y, z, 0.6, h, 3.4, { tex: 'cork', tint: 0xf8cbaf, glow: 0.55, solid: 'wood', cell: 4 });
    m.bar([x, y + h, z], [x, 46.95, z], 0.13, hemp, 5);
    for (const s of [-1, 1]) {
      m.box(x, y - 0.1, z + 1.54 * s, 0.72, h + 0.26, 0.27, dark);
      m.bar([x, y + h, z + 1.53 * s], [x, y + h + 1.74, z], 0.13, pale, 4);
    }
    for (const a of [y + 0.32, y + h - 0.38]) m.box(x, a, z, 0.79, 0.32, 3.54, pale);
    for (const r of [1.11, 0.78, 0.41]) {
      const p = (i: number, t: number): P => [x + 0.314, y + h / 2 + t * Math.cos(i * tau / 12), z + t * Math.sin(i * tau / 12)];
      for (let i = 0; i < 12; i++) m.quad(p(i, r), p(i + 1, r), p(i + 1, r - 0.14), p(i, r - 0.14), r === 0.78 ? dark : pale);
    }
  }
  // The last upright teeth close off the back of the two decks.
  for (let i = 0; i < 22; i++) m.box(14 + i, 0.41, 6.3, 0.42, 25, 0.7, { ...k.iron, cell: 10, tint: 0xc7a2d4 });
  for (const y of [0, 25.38]) m.box(24.54, y, 6.3, 21.84, 0.55, 1.1, dark);
  for (const [x, y, z] of [[34, 18, 9], [31, 0, 3.6]]) {
    m.bar([x, y, z], [x, y + 1.46, z], 0.11, dark, 5);
    m.bar([x, y + 1.44, z], [x, y + 2.2, z], 0.22, pearl, 6, 0.11);
    m.lamp(x, y + 1.77, z, 0xffd7b2, 11, 2.5);
  }
  for (const x of [20.16, 34.82]) m.box(x, -0.17, 5.34, 0.57, 0.3, 2.12, dark);
}
