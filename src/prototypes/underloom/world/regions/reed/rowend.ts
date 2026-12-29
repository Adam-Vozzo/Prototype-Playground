/** Seven embroidery hoops hanging on a broken line. The torn
 * selvedge in each has the colour of its keeper's step. */
import { beam, deco, k, tau, tube, type Mason, type P } from './comb';

const dark = deco({ tex: 'blackoak', tint: 0x624159, glow: 0.38, double: true });
const pale = deco({ tex: 'reedSteel', tint: 0xdbac81, glow: 0.56, double: true });
const hemp = deco({ tex: 'twist', tint: 0xffdfda, glow: 0.63 });
const pearl = deco({ tex: 'reedSteel', tint: 0xffebdd, glow: 1 });
export const silks = [0xe2a780, 0xcbd5b8, 0xc6a2bd, 0x9bb2d2, 0xe8c599, 0xc3a2de, 0xe1b593];

/** The beam under each little platform is held between the jaws of
 * the hoop. The two door decks get the same oak and a mitred binding. */
export function loft(m: Mason, a: number, b: number, lo: number, hi: number, y: number) {
  const w = b - a, d = hi - lo, x = (a + b) / 2, z = (lo + hi) / 2;
  m.clip(x, y - 0.43, z, w, 0.43, d, 'wood');
  m.box(x, y - 0.43, z, w, 0.29, d, dark);
  k.packing(m, a, b, y, z, d, true);
  for (const s of [-1, 1]) {
    const u = x + s * (w * 0.5 - 0.13);
    m.box(u, y - 0.39, z, 0.27, 0.408, d + 0.03, dark);
    m.box(u, y + 0.017, z, 0.032, 0.012, d, pale);
    for (let i = -2; i <= 2; i++) {
      const t = z + i * (d - 0.47) / 4;
      m.bar([u, y, t], [u, y + 0.054, t], 0.058, pale, 6);
    }
    const at = z + s * (d / 2 - 0.12);
    m.box(x, y - 0.2, at, w - 0.54, 0.23, 0.25, dark);
    m.box(x, y - 0.76, at - 0.19 * s, w - 0.19, 0.34, 0.47, dark);
    m.bar([a + 0.07, y - 0.42, at + 0.1 * s], [b - 0.07, y - 0.42, at + 0.1 * s], 0.054, hemp, 5);
    for (const p of [a + 0.27, b - 0.27]) {
      m.box(p, y - 0.71, at - 0.18 * s, 0.23, 0.26, 0.56, pale);
      m.bar([p, y - 0.59, at], [p, y - 0.59, at + 0.14 * s], 0.077, dark, 6);
    }
  }
}

const lacquer = deco({ tex: 'blackoak', tint: 0x924846, glow: 0.52, double: true });
const linen = deco({ tex: 'greyfelt', tint: 0xe8cbba, glow: 0.59, double: true });

/** Sewn to the outer bow in gathers. A keeper can be picked out by
 * the number of pale lozenges on their cloth, even through the others. */
function valance(m: Mason, i: number) {
  const colour = { ...linen, tint: silks[i] };
  const drop = [0.33, 0.06, 0.52, 0.22, 0.65, 0.19, 0.5][i];
  const point = (u: number, t: number): P => {
    const a = u * 1.32, r = 3.77, fold = Math.cos(u * Math.PI * 8);
    const hem = 3.9 + (1 - u * u) * (1.24 - drop) + 0.18 * Math.cos(u * Math.PI * 4);
    return [0.09 * t + 0.18 * fold * t, (2.88 + r * Math.cos(a)) * (1 - t) + hem * t, r * Math.sin(a)];
  };
  for (let j = 0; j < 48; j++) {
    const a = j / 24 - 1, b = (j + 1) / 24 - 1;
    const edge = [0, 0.68, 0.735, 0.92, 1];
    for (let q = 1; q < edge.length; q++) {
      const t = edge[q - 1], u = edge[q];
      m.quad(point(a, t), point(b, t), point(b, u), point(a, u),
        q === 2 ? linen : q === 4 ? lacquer : { ...colour, tint: k.shade(colour.tint, 0.9 + 0.1 * Math.cos(j * Math.PI / 3)) });
    }
    if (j % 3 === 1) {
      const p = point(a, 1);
      m.bar(p, [p[0], p[1] - 0.17, p[2]], 0.024, hemp, 4, 0.04);
    }
  }
  for (let j = 0; j <= i; j++) {
    const u = (j - i / 2) * 0.079;
    for (const s of [-1, 1]) {
      const p = (v: number, t: number): P => {
        const [x, y, z] = point(v, t);
        return [x + s * 0.051, y, z];
      };
      m.quad(p(u, 0.15), p(u + 0.028, 0.41), p(u, 0.63), p(u - 0.028, 0.41), { ...linen, tint: 0xffedd1, glow: 0.8 });
    }
  }
}

export function hoop(m: Mason, x: number, y: number, z: number, i: number) {
  // Turn the fourth one to face the bend.
  m.at(x, y, z, i === 3 ? -0.88 : 0, () => {
    // Laminated bentwood, a brass rim and a line of pale stitches.
    const p = (j: number, r: number, u: number): P => [u, 2.88 + r * Math.cos(j * tau / 48), r * Math.sin(j * tau / 48)];
    const profile = [[3.63, 0], [3.67, 0.29], [3.76, 0.35], [3.82, 0.35],
      [3.89, 0.31], [4.08, 0.31], [4.14, 0.23], [4.14, 0]];
    for (let j = 0; j < 48; j++) {
      for (const s of [-1, 1]) {
        for (let n = 1; n < profile.length; n++) {
          const [r, u] = profile[n - 1], [h, v] = profile[n];
          m.quad(p(j, r, s * u), p(j + 1, r, s * u), p(j + 1, h, s * v), p(j, h, s * v),
            n === 2 || n === 6 ? pale : n === 5 ? lacquer : dark);
        }
        if (j % 2 === 0) m.bar(p(j, 3.99, 0.312 * s), p(j + 0.6, 3.99, 0.312 * s), 0.028, hemp, 4);
      }
    }
    valance(m, i);
    // The wedges on the post and the collars on the rim bear
    // the weight. Light the face below each one.
    m.box(0, 6.72, 0, 0.88, 0.67, 0.84, pale);
    for (const s of [-1, 1]) {
      m.bar([0, 7.22, 0.26 * s], [0, 46.9 - y, s * 0.26], 0.093, hemp, 6);
      m.box(0, -0.51, s * 2.52, 0.92, 0.66, 0.47, dark);
      m.box(0, 0.11, s * 2.5, 0.73, 0.24, 0.43, pale);
      m.bar([0, 4.41, 3.58 * s], [0, 2.47, 3.58 * s], 0.046, dark, 4);
      m.bar([0, 2.49, 3.58 * s], [0, 1.91, 3.58 * s], 0.198, pearl, 9, 0.094);
    }
  });
  m.lamp(x, y + 2.96, z - 1.13, 0xffd0a2, 7.4, 5.1);
  m.box(x, y + 0.003, z, 2.66, 0.031, 4.99, { ...dark, tex: 'greyfelt', tint: 0x684759 });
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

/** A last half hoop over Selvage, stitched back to the two tension
 * screws. Sit between them to see the windows behind the heddles. */
function bay(m: Mason) {
  const p = (j: number, r: number): P => [29.1 + Math.cos(j * tau / 56) * r, 0.63 + Math.sin(j * tau / 56) * r, -5.21];
  for (const [r, w, coat] of [[3.78, 0.13, dark], [3.58, 0.048, pale]] as const)
    tube(m, Array.from({ length: 29 }, (_, j) => p(j, r)), w, coat, { n: 8 });
  for (let i = 0; i <= 28; i += 2) m.bar(p(i, 3.56), p(i, 3.93), 0.074, hemp, 6);
  for (const s of [-1, 1]) {
    const x = 29.1 + s * 3.73;
    m.box(x, 0, -5.21, 0.52, 0.82, 0.48, { ...dark, solid: 'wood' });
    m.bar([x, 0.68, -5.21], [x, 0.89, -5.21], 0.32, pale, 10);
    m.bar([x, 0.35, -5.21], [x, 0.35, -4.91], 0.165, pale, 8);
    const pin = p(s < 0 ? 23 : 5, 3.61);
    m.bar(pin, [pin[0], 1.64, -5.21], 0.037, hemp, 5);
    m.bar([pin[0], 1.69, -5.21], [pin[0], 1.27, -5.21], 0.158, pearl, 9, 0.075);
  }
  m.lamp(29.1, 1.7, -5.21, 0xffc58a, 6, 2.1);
}

/** Cork pinning faces held by two straps each. The lower hangs
 * clear of the line from the last ring down to the landing. */
export function weights(m: Mason) {
  bay(m);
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
  for (let i = 0; i < 22; i++) k.blade(m, 14 + i, 0.41, 6.3, 25, 'spare', i);
  for (const y of [0, 25.38]) m.box(24.54, y, 6.3, 21.84, 0.55, 1.1, dark);
  for (const [x, y, z] of [[34, 18, 9], [31, 0, 3.6]]) {
    m.bar([x, y, z], [x, y + 1.46, z], 0.11, dark, 5);
    m.bar([x, y + 1.44, z], [x, y + 2.2, z], 0.175, pearl, 10, 0.11);
    m.lamp(x, y + 1.77, z, 0xffd7b2, 11, 2.5);
  }
  for (const x of [20.16, 34.82]) m.box(x, -0.17, 5.34, 0.57, 0.3, 2.12, dark);
}
