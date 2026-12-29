/** What remains of the street beneath the glass. All heights are from the paving. */
import { ring } from '../../kits/line';
import { beam, brick, deco, k, oak, silt, slabs, stone, tau, tube, turned, type Coat, type Mason, type P } from './bed';

const frame = deco({ tex: 'drownedoak', tint: 0x846452, cell: 1.4 }),
  rust = deco({ tex: 'plateiron', tint: 0x8f7766 }),
  china = deco({ tint: 0xfce8c9, glow: 0.26 });

/** Number four lost its front, but the party walls still take the weight of the roof. */
export function gable(m: Mason, x: number) {
  const slate: Coat = { tex: 'slates', tint: 0x87999a, solid: 'stone', cell: 1.5 },
    wall = { ...brick, tint: 0xd37b65, cell: 1.1 };
  m.box(x, 0, -13, 7.5, 9, 0.74, wall, 'b');
  m.tri([x - 4, 9, -12.63], [x + 4, 9, -12.63], [x, 12.6, -12.63], wall);
  // The flood took the outer tiles first. Just the corner by the table is intact.
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) {
    if (j > 1 && i < 6 && (i * 3 + j) % 5 < j - 1) continue;
    const h = 0.03 + 0.003 * ((i + j) % 3);
    m.box(x + (i - 4) * 0.82, 0, -12.27 + j * 0.79, 0.81, h, 0.78, stone, 'b', { ...slabs, tint: (i + j) % 2 ? 0x726863 : 0xbdb199 });
  }
  for (const s of [-1, 1]) {
    const e = x + s * 4, tip = e + s * 0.45;
    m.box(e, 0, -11, 0.5, 9, 4.6, wall, 'b');
    m.box(e, 0, -8.68, 0.6, 0.64, 0.62, stone, 'b', silt);
    m.box(e, 0.64, -8.63, 0.33, 8.04, 0.32, frame, 'nbt');
    for (const h of [0.72, 2.52, 5.46, 8.5]) m.box(e, h, -8.64, 0.4, 0.17, 0.42, rust, 'n');
    // The two short ends of the joists are still in their pockets.
    for (const h of [2.55, 5.5]) {
      const len = 0.56 + 0.18 * s * (h - 3.7);
      m.box(e - s * (0.2 + len / 2), h, -8.84, len, 0.24, 0.38, frame, '', silt);
    }
    const ridge: P = [x, 12.6, -8.08], foot: P = [tip, 8.6, -8.08];
    if (s > 0) m.quad(foot, [tip, 8.6, -13.38], [x, 12.6, -13.38], ridge, { ...slate, double: true });
    else m.quad(ridge, [x, 12.6, -13.38], [tip, 8.6, -13.38], foot, { ...slate, double: true });
    beam(m, [e, 8.54, -8.48], [x + s * 2.1, 10.48, -8.48], 0.32, 0.34, frame);
    beam(m, [tip, 8.55, -8.1], [tip, 8.55, -13.36], 0.22, 0.3, frame);
    k.weeds(m, [e, 8.62, -8.25], [e - s * 1.24, 8.62, -8.25], s > 0 ? 2.4 : 1.4);
  }
  tube(m, [[x - 4.45, 8.6, -8.08], [x, 12.6, -8.08], [x + 4.45, 8.6, -8.08]], 0.24, frame, { n: 6, mitre: true });
  m.box(x, 8.68, -8.53, 8.36, 0.38, 0.61, frame, '', silt);
  m.box(x, 9.06, -8.45, 0.22, 3.36, 0.25, frame, 'b');
  // The little round window is held in the king post.
  tube(m, ring(x, 10.36, -8.25, 1.06, { up: true, n: 32 }), 0.13, rust, { n: 8, caps: false });
  for (let i = 0; i < 3; i++) {
    const dx = Math.cos(i * tau / 6), dy = Math.sin(i * tau / 6);
    m.bar([x - dx, 10.36 - dy, -8.25], [x + dx, 10.36 + dy, -8.25], 0.055, rust, 6);
  }
}

/** Two places set, one stool left. A bobbin with a board pinned over it makes a table. */
export function supper(m: Mason, x: number, z: number) {
  turned(m, x, 0.03, z, [[0, 0.43], [0.1, 0.45], [0.18, 0.16], [0.57, 0.14], [0.62, 0.38]], 12, oak);
  m.box(x, 0.65, z, 1.76, 0.1, 0.88, oak, '', { ...oak, tint: 0xcbb590 });
  turned(m, x + 0.58, 0, z + 0.74, [[0, 0.22], [0.05, 0.21], [0.32, 0.14], [0.37, 0.27], [0.42, 0.27]], 12, oak);
  for (const s of [-1, 1]) {
    turned(m, x + s * 0.48, 0.75, z + 0.11, [[0, 0.14], [0.05, 0.24], [0.065, 0.24], [0.025, 0.15]], 16, china);
    turned(m, x + s * 0.63, 0.75, z - 0.21, [[0, 0.08], [0.2, 0.105], [0.2, 0.08], [0.04, 0.06]], 12, china);
  }
  turned(m, x, 0.75, z, [[0, 0.08], [0.13, 0.14], [0.23, 0.11], [0.32, 0.05]], 10, deco({ tint: 0x749b91 }));
}

/** The glass survived only in strips. Keep the flower visible between them. */
export function jar(m: Mason, x: number, z: number) {
  const glass = deco({ tint: 0x447b7a, glow: 0.17, double: true }),
    glint = deco({ tint: 0xd6ffe7, glow: 0.71 });
  tube(m, ring(x, 6.37, z, 0.58, { n: 24 }), 0.042, glass, { n: 6, caps: false });
  for (const [a, w, h, tip] of [[1.19, 0.82, 0.6, 0.43], [2.42, 0.59, 1.14, 0.2], [3.53, 0.64, 0.75, 0.12], [5.54, 0.52, 0.32, 0.61]]) {
    const p = (u: number, v: number): P => [x + (0.58 + v * tip) * Math.sin(a + u * w), 6.36 + v * h, z + (0.58 + v * tip) * Math.cos(a + u * w)];
    const pts = [p(0, 0), p(0.14, 0.55), p(0.8, 1), p(1, 0)];
    m.poly(pts, glass);
    for (let i = 1; i < pts.length; i++) m.bar(pts[i - 1], pts[i], 0.018, glint, 5);
  }
}

/** A walk in from the iron flap. The silt has buried a few flags entirely. */
export function approach(m: Mason) {
  for (let i = 0; i < 9; i++) {
    const z = 12.89 - i * 1.04, x = -3.7 + i * i * 0.079;
    for (let j = -1; j < 2; j++) {
      if ((i === 3 && j === -1) || (i === 6 && j === 1)) continue;
      const h = 0.07 + Math.sin(i * 7.4 + j * 2) * 0.05;
      m.box(x + j * 1.13, 0, z, 1.11, h, 1.02, stone, 'b', { ...slabs, tint: j ? 0x84918c : 0xd6c8ae });
    }
  }
}
