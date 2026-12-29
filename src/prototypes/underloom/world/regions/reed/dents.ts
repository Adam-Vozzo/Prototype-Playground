/** The wide end of the comb. The teeth flare towards the crown.
 * At the high landing a tooth has folded over and been bound off. */
import { boards } from '../../kits/joinery';
import { beam, deco, k, shade, tube, type Mason, type P } from './comb';

const white = deco({ tex: 'reediron', tint: 0x91b8cd, glow: 0.49, double: true });
const slate = deco({ tex: 'reedcast', tint: 0x537498, glow: 0.48 });
export const ice = { ...k.iron, tint: 0xa7c9de, glow: 0.41, cell: 5 };

const brass = deco({ tex: 'reediron', tint: 0xfac084, glow: 0.54 });
const rail = deco({ tex: 'reedcast', tint: 0x475064, glow: 0.29, cell: 6 });
const staves = Array.from({ length: 8 }, (_, i) => [(i * 18 + 1.5) / 144, (i * 18 + 16.5) / 144] as const);

/** Oak packing in the iron cradle. The dark plate under the boards
 * carries the load across the gaps. The feet have worn a path to the slit. */
export function cradle(m: Mason, a: number, b: number, y: number, z: number, side: number, entry: boolean, slit: number) {
  const depth = entry ? 8.4 : y ? 6 : 7, x = (a + b) / 2;
  const near = z + side, far = z + side * depth, mid = (near + far) / 2;
  const lo = Math.min(near, far), hi = Math.max(near, far);
  const oak = deco({ tex: 'cradleOak', tint: 0xab9184, glow: 0.33, cell: 99 });
  m.clip(x, y - 0.4, mid, b - a, 0.4, hi - lo, 'wood');
  m.box(x, y - 0.4, mid, b - a, 0.25, hi - lo, rail);
  boards(m, [[a, lo], [a, hi], [b, hi], [b, lo]], y, {
    coat: oak, planks: staves, size: 3.8, wide: 0.43, thick: 0.15, gap: 0.017, ragged: 0.034,
    worn: { line: [[entry ? -7.7 : a, entry ? far : mid], [slit, mid], [slit, near], [slit, mid], [b, mid]], r: 1.55, tint: 0xffdeb4 },
    darks: [near, far].map(at => ({ at: [a, at], to: [b, at], r: 0.62, k: 0.64 })),
  });
  for (const edge of [near, far]) {
    const towards = Math.sign(mid - edge);
    m.box(x, y - 0.17, edge + towards * 0.055, b - a + 0.035, 0.186, 0.232, rail);
    m.box(x, y + 0.015, edge + towards * 0.16, b - a, 0.014, 0.039, brass);
    for (let j = 0; j < (b - a) / 1.4; j++) {
      const u = a + (b - a) * (j + 0.5) / Math.ceil((b - a) / 1.4);
      m.bar([u, y, edge + towards * 0.07], [u, y + 0.043, edge + towards * 0.07], 0.058, brass, 6);
    }
    if (y) m.box(x, y - 0.9, edge + towards * 0.79, b - a - 0.24, 0.5, 0.41, { ...k.cast, cell: 5 }, 't');
  }
}

/** A guide over the pair of teeth that take the shuttle. The gold
 * working faces of the shutter below it part on the back stroke. */
export function throat(m: Mason, slit: number, y: number, z: number, side: number) {
  const f = z + side * 1.27;
  for (const s of [-1, 1]) {
    const u = slit + 1.05 * s;
    m.box(u, y + 2.46, z + side * 0.87, 0.68, 0.53, 1.02, rail);
    m.bar([u, y + 2.72, f], [u, y + 2.72, f + side * 0.18], 0.22, brass, 10, 0.16);
    m.bar([u, y + 2.72, f + side * 0.17], [u, y + 2.72, f + side * 0.23], 0.097, rail, 6);
    const path: P[] = [];
    for (let j = 0; j <= 7; j++) {
      const t = j * Math.PI / 14;
      path.push([slit + 1.05 * s * Math.cos(t), y + 2.92 + 1.26 * Math.sin(t), f]);
    }
    tube(m, path, 0.135, rail, { n: 8, caps: false });
    tube(m, path.map(([a, b, c]) => [a, b, c + side * 0.12]), 0.04, brass, { n: 5, caps: false });
  }
  m.bar([slit, y + 4.27, f], [slit, y + 3.87, f], 0.073, brass, 7);
  m.bar([slit, y + 3.8, f], [slit, y + 3.95, f], 0.28, rail, 10, 0.12);
  m.bar([slit, y + 3.46, f], [slit, y + 3.81, f], 0.12, deco({ tex: 'reediron', tint: 0xffefa2, glow: 1 }), 10, 0.2);
  m.bar([slit, y + 3.4, f], [slit, y + 3.48, f], 0.07, brass, 10, 0.16);
  m.lamp(slit, y + 3.6, f + side * 0.2, 0xffbd69, 6.4, 3.7);
}

/** A second warp in the open air. The threads double back over a
 * thin roller, in bunches, with the hills visible between them. */
export function returnWarp(m: Mason, span: number, top: number, z: number, far: number, amber = false) {
  const cord = { ...white, tex: 'twist', tint: amber ? 0xffdbab : 0xb0e6ff, glow: 0.68 };
  m.bar([-span, top - 11, far], [span, top - 11, far], 0.28, slate, 8);
  if (!amber) {
    // The journals of the return roller sit on the underside of the shoe.
    m.bar([-span, 1, far], [span, 1, far], 0.64, rail, 14);
    for (const s of [-1, 1]) {
      const x = s * span;
      beam(m, [x, -0.56, z], [x, -0.59, z + 7], 0.66, 0.76, rail);
      beam(m, [x, -0.59, z + 7], [x, 1, far], 0.66, 0.76, rail);
      beam(m, [x, top - 1.2, z], [x, top - 8, far], 0.63, 0.94, rail);
      beam(m, [x, top - 8, far], [x, top - 11, far], 0.74, 0.94, rail);
      beam(m, [x, top - 0.13, z], [x, top - 6.42, far], 0.64, 1.02, rail);
      beam(m, [x, top - 6.42, far], [x, top - 8, far], 0.71, 0.88, rail);
      beam(m, [x, 9, far], [x, 0.85, far - 9], 0.38, 0.46, slate);
      m.bar([x, 1, far], [x, top - 11, far], 0.32, rail, 8);
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * span / 4.8;
      m.bar([x - 2.43, 1, far], [x + 2.43, 1, far], 0.75, cord, 14);
      for (const dx of [-2.48, 2.48]) m.bar([x + dx - 0.08, 1, far], [x + dx + 0.08, 1, far], 0.86, brass, 14);
    }
  }
  for (const s of [-1, 1]) {
    beam(m, [s * span, top, z], [s * span, top - 11, far], 0.42, 0.44, slate);
    if (amber) beam(m, [s * span, 27.4, z], [s * span, top - 11, far], 0.42, 0.44, slate);
  }
  for (let i = -4; i <= 4; i++) {
    const x = span * i / 4.8;
    m.bar([x - 1.88, top - 11, far], [x + 1.88, top - 11, far], 0.5, cord, 8);
    for (let j = -4; j <= 4; j++) {
      const dx = j * 0.39;
      const a: P = [x + dx * 0.6, top, z], b: P = [x + dx, top - 11, far + 0.3], c: P = [amber ? x * 0.83 + dx * 1.49 : x + dx * 1.47, amber ? 27.4 : 1, amber ? z : far + 0.63];
      const yarn = j % 3 ? cord : amber ? slate : { ...cord, tint: 0xffe4ae };
      m.bar(a, b, 0.081, yarn, 3);
      m.bar(b, c, 0.083, yarn, 3);
    }
  }
}

export function blades(m: Mason, ox: number, z: number) {
  // A fork on the bottom of the sword arm grips the back of the baulk.
  for (const x of [-0.22, 4.22]) {
    beam(m, [x, 2.24, -12.52], [x, 0.15, z - 0.8], 0.79, 0.73, rail);
    m.bar([x, 0.17, z - 1.51], [x, 0.17, z - 0.99], 0.32, brass, 10, 0.46);
  }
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
    k.tooth(m, x, 0.6, z, top - 0.6, { w: 0.6, d: 1.4, broken: split, tint: shade(0xb8d6ea, 0.92 + 0.12 * Math.cos(i)), polished: true });
    for (const s of [-1, 1]) {
      // Cold-drawn arris with a line of light on the south-west bevel.
      const at = (dx: number, y: number): P => [x - dx, y, z + s * (0.708 - dx)];
      m.quad(at(0, 0.89), at(0.052, 0.89), at(0.052, top), at(0, top), { ...white, glow: 0.76, tint: 0xfff5db, cell: 7 });
      for (let y = 3 + 0.4 * Math.cos(i / 3); y < top; y += 10) {
        for (const a of [y, y + 0.18]) m.quad(at(0.06, a), at(0.29, a), at(0.29, a + 0.056), at(0.06, a + 0.056), { ...slate, double: true });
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
      const ivory = { ...white, tint: 0xc6dae2, glow: 0.55, solid: 'metal' as const };
      for (let j = 1; j < hook.length; j++) beam(m, hook[j - 1], hook[j], 0.63, 0.39, ivory);
      const tape = deco({ tex: 'twist', uv: 0.43, tint: 0xe5a374, glow: 0.42 });
      m.lamp(x, 41.5, z - 2.3, 0xffb577, 5.3, 3.8);
      for (let j = 0; j < 5; j++) m.box(x + 1.7 + j * 0.16, 40.015, z - 2.7, 0.115, 0.55, 0.79, j % 2 ? slate : tape);
      // The binding runs off the spool and under the broken end.
      tube(m, [[-3.32, 40.56, z - 3.08], [-3.43, 40.08, z - 3.31], [-3.8, 40.07, z - 3.67], [-4.63, 40.45, z - 3.6]], 0.07, tape);
      m.bar([-4.7, 39.95, z - 3.71], [-4.7, 40.89, z - 3.71], 0.42, { ...slate, solid: 'metal' }, 18);
      for (let j = 0; j < 6; j++) m.bar([-4.7, 40.1 + 0.11 * j, z - 3.71], [-4.7, 40.2 + 0.11 * j, z - 3.71], 0.49, tape, 18);
      m.bar([-4.7, 40.84, z - 3.71], [-4.7, 40.93, z - 3.71], 0.58, { ...brass, solid: 'metal' }, 18);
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
