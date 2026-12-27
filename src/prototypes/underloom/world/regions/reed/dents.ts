/** The wide end of the comb. The teeth flare towards the crown.
 * At the high landing a tooth has folded over and been bound off. */
import { beam, deco, k, shade, tube, type Mason, type P } from './comb';

const white = deco({ tex: 'reediron', tint: 0x91b8cd, glow: 0.32, uv: 0.6, double: true });
const slate = deco({ tex: 'reedcast', tint: 0x537498, glow: 0.48 });
export const ice = { ...k.iron, tint: 0xa7c9de, glow: 0.41, cell: 5 };

/** A second warp in the open air. The threads double back over a
 * thin roller, in bunches, with the hills visible between them. */
export function returnWarp(m: Mason, span: number, top: number, z: number, far: number, amber = false) {
  const cord = { ...white, tex: 'twist', tint: amber ? 0xffdbab : 0xb0e6ff, glow: 0.68 };
  m.bar([-span, top - 11, far], [span, top - 11, far], 0.28, slate, 8);
  if (!amber) m.bar([-span, 1, far], [span, 1, far], 0.29, slate, 8);
  for (const s of [-1, 1]) {
    beam(m, [s * span, top, z], [s * span, top - 11, far], 0.42, 0.44, slate);
    if (amber) beam(m, [s * span, 27.4, z], [s * span, top - 11, far], 0.42, 0.44, { ...slate, solid: 'metal' });
    else m.bar([s * span, top - 11, far], [s * span, 1, far], 0.111, slate, 5);
  }
  for (let i = -4; i <= 4; i++) {
    const x = span * i / 4.8;
    m.bar([x - 1.88, top - 11, far], [x + 1.88, top - 11, far], 0.5, cord, 8);
    for (let j = -4; j <= 4; j++) {
      const dx = j * 0.39;
      const a: P = [x + dx * 0.6, top, z], b: P = [x + dx, top - 11, far + 0.3], c: P = [x * 0.83 + dx * 1.49, amber ? 27.4 : 1, amber ? z : far];
      const yarn = j % 3 ? cord : slate;
      m.bar(a, b, 0.081, yarn, 3);
      m.bar(b, c, 0.083, yarn, 3);
    }
  }
}

export function blades(m: Mason, ox: number, z: number) {
  // The teeth sit down in one slotted iron shoe on the baulk.
  const rebate = { ...slate, tint: 0x252434, glow: 0.18 };
  m.box(0, 0.59, z, 59.07, 0.055, 1.89, rebate, 'b');
  for (const s of [-1, 1]) {
    m.box(0, 0.62, z + s * 0.91, 59.16, 0.16, 0.18, slate, 'b');
    m.box(s * 29.46, 0.22, z, 0.31, 0.65, 2.17, slate);
  }
  for (let i = Math.ceil((ox - 29.6) / 2.1); i * 2.1 < ox + 29.6; i++) {
    const x = i * 2.1 - ox, split = Math.abs(x + 5.3) < 0.1;
    m.box(x, 0.64, z, 0.93, 0.19, 1.65, slate, 'b');
    m.box(x, 0.827, z, 0.76, 0.07, 1.55, rebate, 'b');
    const top = split ? 40.9 : 42.45;
    k.tooth(m, x, 0.6, z, top - 0.6, { w: 0.6, d: 1.4, broken: split, tint: shade(0xb8d6ea, 0.92 + 0.12 * Math.cos(i)) });
    for (const s of [-1, 1]) {
      // Polished edges and the little horizontal cuts left by the warp.
      const f = z + s * 0.71;
      for (let j = 3; j < top; j += 10) {
        const y = j + 0.4 * Math.cos(i / 3);
        for (const a of [y, y + 0.26]) m.quad([x - 0.29, a, f + s * 0.02], [x + 0.29, a, f + s * 0.02], [x + 0.29, a + 0.081, f + s * 0.02], [x - 0.29, a + 0.081, f + s * 0.02], { ...slate, double: true });
      }
    }
    // The throat of each fan is straight just as far as a head can reach.
    // Above it the blades open in eights, turning their edges into the light.
    const angle = ((i + 40) % 6 - 2.5) / 2.5 * Math.min(1, (29.7 - Math.abs(x)) / 5.4);
    const heel: P = [x, split ? 49.4 : top - 0.13, z];
    const knuckle: P = [x + angle * 4.8, 48.6, z - 1.25 + 2.9 * angle];
    const elbow: P = [x * 0.71, 55, z + 5.4];
    beam(m, [x, 62.8, z], elbow, 0.64, 1.31, { ...ice, cell: 9 });
    beam(m, elbow, knuckle, 0.59, 1.34, { ...ice, cell: 9 });
    beam(m, heel, knuckle, 0.58, 1.26, slate);
    if (!split) {
      const edge: P = [knuckle[0] + angle * 0.87, knuckle[1], knuckle[2] - 1.64];
      const base: P = [x, heel[1], z - 0.71];
      for (const s of [-1, 1]) {
        m.quad(base, [x + 0.28 * s, heel[1], z], [knuckle[0] + 0.54 * s, knuckle[1], knuckle[2]], edge,
          { ...white, tint: s < 0 ? 0x9accea : 0x5085ae, glow: s < 0 ? 0.65 : 0.44 });
      }
      m.bar(base, edge, 0.043, white, 4, 0.062);
    }
    if (split) {
      // The foot is still wedged in the comb.
      const hook: P[] = [[x, top - 0.2, z], [x, 41.1, z - 1], [x + 0.6, 40.49, z - 2.4], [-2.43, 40.26, z - 2.7]];
      const ivory = { ...white, tex: 'twist', tint: 0xffd390, glow: 0.52 };
      for (let j = 1; j < hook.length; j++) beam(m, hook[j - 1], hook[j], 0.91, 0.52, ivory);
      const tape = deco({ tex: 'twist', uv: 0.43, tint: 0xe5a374, glow: 0.42 });
      m.lamp(x, 41.5, z - 2.3, 0xffb577, 5.3, 3.8);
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
  for (const end of [a, b]) {
    m.box(end, y - 0.36, z + side * 3.51, 0.1, 0.24, 5.07, slate);
    m.box(end, y - 0.72, d, 0.18, 0.91, 0.29, slate);
  }
  const light = deco({ tex: 'twist', glow: 0.48, tint: 0x91c4d4 });
  for (let j = 0; j < 3; j++) {
    const drop = 1.47 + (1 - Math.abs(j - 1)) * 0.83, u = x + (j - 1) * 0.56;
    m.bar([u, y - 0.24, d], [u, y - drop, d], 0.06, slate, 4);
    m.bar([u, y - drop, d], [u, y - drop - 0.56, d], 0.168, light, 6, 0.078);
    m.bar([u, y - drop, d], [u, y - drop - 0.11, d], 0.115, slate, 6, 0.225);
  }
  m.lamp(x, y - 2.47, d, 0x85e8ff, 7, 2.1);
  for (const p of [a + 0.48, b - 0.48]) {
    m.box(p, y - 0.28, z + side * 3.54, 0.12, 0.15, 4.77, slate);
    m.bar([p, y - 0.24, d], [p, y - 0.24, d + side * 0.36], 0.16, white, 6);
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

/** The things left on the outer corners can be picked out from below. */
export function keepsake(m: Mason, i: number, y: number, z: number, side: number) {
  const x = [0, -10.35, -20, -18.35, -10, 4.5, 11.45, 16.7][i];
  const edge = z + side * 5.04, yaw = side > 0 ? Math.PI : 0;
  switch (i) {
    case 1: k.nook(m, null, x, y, edge, 'gauge', { yaw: yaw + 0.7 }); break;
    case 2: k.nook(m, null, x, y, edge, 'ends', { yaw }); break;
    case 3: {
      const head: P = [x, y + 3.5, edge];
      m.bar([x, y, edge], head, 0.1, slate, 6);
      m.bar(head, [x - 1, y + 3.5, edge], 0.09, slate, 6);
      k.hook(m, x - 0.84, y + 3.51, edge, 3.2, { swing: -0.08 });
      break;
    }
    case 4: k.guide(m, x, y, edge, 1.56, { yaw: -0.71 }); break;
    case 5: k.nook(m, null, x, y, edge, 'oiler', { yaw }); break;
    case 6:
      for (let j = 0; j < 3; j++) {
        const foot: P = [x + 0.73 * j, y - 0.04, edge];
        m.bar(foot, [foot[0], y + 1.95 - j * 0.44, edge], 0.18, { ...slate, solid: 'metal' }, 7);
        m.bar([foot[0], y + 0.11, edge], [foot[0], y + 1.72 - j * 0.44, edge], 0.34,
          { ...deco({ tex: 'twist', tint: [0xd68e62, 0x8abacc, 0x9a7090][j], glow: 0.34 }), solid: 'cloth' }, 9);
      }
      break;
    case 7:
      for (let j = -2; j <= 2; j++)
        beam(m, [x + j * 0.21, y + 0.23, edge], [x + j * 0.73, y + 2.9 - j * j * 0.28, edge], 0.21, 0.28, { ...white, solid: 'metal' });
      m.box(x, y - 0.06, edge, 1.46, 0.59, 0.47, { ...slate, solid: 'metal' });
  }
}

export function catchCord(m: Mason, px: number, y: number, z: number, dz: number) {
  const x = 1 + 2.1 * Math.round((px - 1) / 2.1);
  tube(m, [[x, y + 0.38, z], [px, y + 0.38, z + dz * 0.84], [px, y + 0.26, z + dz], [px, y - 0.29, z + dz]], 0.16, slate, { n: 5 });
  m.box(x, y + 0.11, z, 0.74, 0.5, 1.52, slate);
  m.box(px, y - 0.13, z + dz, 0.5, 0.21, 0.5, white);
}
