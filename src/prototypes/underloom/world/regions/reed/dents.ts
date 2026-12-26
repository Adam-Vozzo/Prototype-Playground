/** The wide end of the comb. The teeth flare towards the crown.
 * At the high landing a tooth has folded over and been bound off. */
import { beam, deco, k, shade, tube, type Mason, type P } from './comb';

const white = deco({ tex: 'reediron', tint: 0xe6fbff, glow: 0.77, double: true });
const slate = deco({ tex: 'reedcast', tint: 0x537498, glow: 0.48 });
export const ice = { ...k.iron, tint: 0xa7c9de, glow: 0.41, cell: 5 };

export function blades(m: Mason, ox: number, z: number) {
  for (let i = Math.ceil((ox - 29.6) / 2.1); i * 2.1 < ox + 29.6; i++) {
    const x = i * 2.1 - ox, split = Math.abs(x + 5.3) < 0.1;
    const top = split ? 40.9 : 46;
    k.tooth(m, x, 0.6, z, top - 0.6, { w: 0.6, d: 1.4, broken: split, tint: shade(0xb8d6ea, 0.92 + 0.12 * Math.cos(i)) });
    for (const s of [-1, 1]) {
      // Polished edges and the little horizontal cuts left by the warp.
      const f = z + s * 0.71;
      for (let j = 1; j < top; j += 8) {
        const high = Math.min(top, j + 8);
        m.quad([x - 0.12, j, f], [x + 0.12, j, f], [x + 0.12, high, f], [x - 0.12, high, f], white);
      }
      for (let j = 3; j < top; j += 10) {
        const y = j + 0.4 * Math.cos(i / 3);
        for (const a of [y, y + 0.26]) m.quad([x - 0.29, a, f + s * 0.02], [x + 0.29, a, f + s * 0.02], [x + 0.29, a + 0.081, f + s * 0.02], [x - 0.29, a + 0.081, f + s * 0.02], { ...slate, double: true });
      }
    }
    const root: P = [x, 62.8, z], elbow: P = [x * 0.71, 54, z + 5.4];
    beam(m, root, elbow, 0.64, 1.31, { ...ice, cell: 9 });
    beam(m, elbow, [x, split ? 49.4 : 45.86, z], 0.59, 1.34, { ...ice, cell: 9 });
    if (split) {
      // The foot is still wedged in the comb.
      const hook: P[] = [[x, top - 0.2, z], [x, 41.1, z - 1], [x + 0.6, 40.49, z - 2.4], [-2.43, 40.26, z - 2.7]];
      for (let j = 1; j < hook.length; j++) beam(m, hook[j - 1], hook[j], 0.78, 0.42, white);
      const tape = deco({ tex: 'twist', uv: 0.43, tint: 0xd4e3e3, glow: 0.64 });
      for (let j = 0; j < 5; j++) m.box(x + 1.7 + j * 0.16, 40, z - 2.7, 0.105, 0.64, 0.99, j % 2 ? slate : tape);
      // The binding runs off the spool and under the broken end.
      tube(m, [[-3.32, 40.56, z - 3.08], [-3.43, 40.08, z - 3.31], [-3.8, 40.07, z - 3.67], [-4.63, 40.45, z - 3.6]], 0.07, tape);
      m.bar([-4.7, 39.95, z - 3.71], [-4.7, 40.89, z - 3.71], 0.42, slate, 9);
      for (let j = 0; j < 6; j++) m.bar([-4.7, 40.1 + 0.11 * j, z - 3.71], [-4.7, 40.2 + 0.11 * j, z - 3.71], 0.49, tape, 9);
      m.bar([-4.7, 40.84, z - 3.71], [-4.7, 40.93, z - 3.71], 0.61, white, 9);
      m.bar([-4.7, 40.92, z - 3.71], [-4.7, 41.13, z - 3.71], 0.13, slate, 7);
    }
  }
}

/** A pair of blue crescents pick up the outside corners, and a
 * little catch on a tooth holds the free end of each climbing cord. */
export function shoe(m: Mason, a: number, b: number, y: number, z: number, side: number) {
  const x = (a + b) / 2, d = z + 5.92 * side;
  for (let j = 0; j < 2; j++) {
    const rim = (i: number, dip: number): P => [a + (b - a) * i / 14, y - 0.17 - dip * Math.sin(Math.PI * i / 14), d + side * 0.18];
    for (let i = 0; i < 14; i++) {
      const depth = j ? 1.3 : 1.07;
      m.quad(rim(i, depth), rim(i + 1, depth), rim(i + 1, j ? 1.07 : 0), rim(i, j ? 1.07 : 0), j ? white : { ...slate, double: true });
    }
  }
  m.box(x, y - 0.33, d, b - a - 0.17, 0.39, 0.26, slate);
  for (const p of [a + 0.48, b - 0.48]) {
    m.box(p, y - 0.28, z + side * 3.54, 0.32, 0.31, 4.77, white);
    m.bar([p, y - 0.24, d], [p, y - 0.24, d + side * 0.36], 0.25, white, 6);
  }
  for (let i = Math.ceil((a - 1) / 2.1); 1 + i * 2.1 < b - 1.08; i++) {
    const u = 1.29 + i * 2.1, fall = 2.4 + 1.6 * Math.sin(0.5 * i + y);
    for (let j = 0; j < 4; j++) {
      const ray = (v: number, e: number): P => [u + e * (0.22 + v * 0.015) + v * 0.123, y + 0.041, z + side * (1.18 + fall * v / 4)];
      m.quad(ray(j, -1), ray(j, 1), ray(j + 1, 1), ray(j + 1, -1),
        { ...white, tex: 'suncoin', tint: shade(0xb2d7ee, 1 - 0.093 * j), glow: 0.48 },
        [[0.36, 0.43 + j * 0.14], [0.64, 0.43 + j * 0.14], [0.64, 0.57 + j * 0.14], [0.36, 0.57 + j * 0.14]]);
    }
  }
}

export function catchCord(m: Mason, px: number, y: number, z: number, dz: number) {
  const x = 1 + 2.1 * Math.round((px - 1) / 2.1);
  tube(m, [[x, y + 0.38, z], [px, y + 0.38, z + dz * 0.84], [px, y + 0.26, z + dz], [px, y - 0.29, z + dz]], 0.16, slate, { n: 5 });
  m.box(x, y + 0.11, z, 0.74, 0.5, 1.52, white);
  m.box(px, y - 0.13, z + dz, 0.5, 0.21, 0.5, white);
}
