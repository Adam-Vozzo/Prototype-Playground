/** The shipwright's last work on the slip. Everything leaves the moving
 * cage and the space under the yard clear. */
import { c, type Coat, type Mason, type P } from './bits';

const timber: Coat = { tex: 'plank', tint: 0x805540, solid: false, cell: 2.8 };
const tar: Coat = { ...timber, tint: 0x492d2b };
const brass: Coat = { tex: 'plain', tint: 0xdd9b54, cell: 99, solid: false, glow: 0.24 };

export function apron(m: Mason) {
  // The diagonal ends are half-lapped under the threshold at one end
  // and worn back to bare silver wood under the lift at the other.
  for (let i = 0; i < 12; i++) {
    const t = i / 11, z = -7.36 + t * 6.19, x = 30.06 - 4.03 * t;
    const w = 1.71 + 0.19 * Math.sin(i * 2.8);
    const p = (u: number, v: number): P => [x + u * w - v * 0.31, 0.024 + 0.004 * Math.sin(i), z + v * 0.535];
    m.quad(p(-1, 0), p(-1, 1), p(1, 1), p(1, 0), { ...timber, tint: [0xa98e7a, 0xb39782, 0xac8770][i % 3] },
      [[0, 0], [0.19, 0], [0.19, 1.22], [0, 1.22]]);
    for (const s of [-1, 1]) {
      const [u, y, v] = p(s * 0.84, 0.5);
      m.bar([u, y, v], [u, y + 0.026, v], 0.052, i % 3 ? tar : brass, 5);
    }
  }
  // A lock of the lifting tackle, left on the dark end wall.
  for (const s of [-1, 1]) {
    const a: P = [31.53, 0.12, -6.7 + 2.43 * s], b: P = [31.46, 6.46, a[2]];
    c.beam(m, a, b, 0.44, 0.4, timber);
    c.beam(m, [31.24, 3.7, a[2]], [31.24, 6.2, a[2] - 1.79 * s], 0.22, 0.28, tar);
    for (const y of [0.36, 3.78, 5.85]) m.box(31.47, y, a[2], 0.59, 0.23, 0.51, brass);
  }
  c.beam(m, [31.4, 6.18, -10], [31.4, 6.18, -3.4], 0.52, 0.54, timber);
  for (let j = 0; j < 3; j++) {
    const x = 31.39 + 0.055 * j, z = -2.15 + j * 0.26;
    const loop: P[] = Array.from({ length: 19 }, (_, i) => {
      const a = Math.PI * i / 9;
      return [x - Math.sin(a) * 0.1, 3.8 + (1.84 - j * 0.14) * Math.cos(a), z + 0.52 * Math.sin(a)];
    });
    c.tube(m, loop, 0.11, { ...timber, tex: 'twist', tint: j === 1 ? 0xb8492a : 0xd49756 }, { n: 5, caps: false });
    m.bar([31.84, 5.49 - j * 0.14, z], [31.12, 5.49 - j * 0.14, z], 0.1, brass, 6);
  }
  m.lamp(29.1, 3.42, -3.8, 0xffbc78, 8, 2.25);
  // The old wheel that drew the cradle up. The sun shines through
  // the spokes just before the player goes over the ship's side.
  const west = (a: number, r: number, x = -30.97): P => [x, 23.2 + Math.cos(a) * r, 0.86 + Math.sin(a) * r];
  // Two cheeks behind the sheave, forked over the crosshead.
  m.box(-31.53, 26.88, 0.86, 0.74, 0.52, 9.8, tar);
  for (const s of [-1, 1]) {
    c.beam(m, [-31.48, 23.18, 0.86 + s * 0.18], [-31.48, 27.24, 0.86 + s * 2.8], 0.36, 0.42, timber);
    m.box(-31.48, 26.63, 0.86 + s * 2.7, 0.82, 0.27, 0.48, brass);
    m.box(-31.53, 26.4, 0.86 + s * 4.2, 0.6, 9.6, 0.54, timber);
  }
  for (const radius of [2.85, 3.14]) {
    const rim = Array.from({ length: 33 }, (_, j) => west(Math.PI * j / 16, radius));
    c.tube(m, rim, 0.16, radius < 3 ? timber : tar, { n: 6, caps: false });
  }
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4 + 0.15;
    m.bar(west(a, 0.37), west(a, 2.89), 0.17, timber, 6, 0.092);
    m.bar(west(a, 2.6), west(a, 2.74), 0.18, brass, 6);
  }
  m.bar(west(0, 0, -31.97), west(0, 0, -30.62), 0.63, tar, 12, 0.53);
  m.bar(west(0, 0, -30.64), west(0, 0, -30.43), 0.38, brass, 10, 0.26);
  for (const s of [-1, 1]) m.bar(west(s * Math.PI / 2, 3), [-30.97, 6.4, 0.86 + 3 * s], 0.09,
    { ...timber, tex: 'twist', tint: 0xc28a55 }, 6);
  // The launch marks are cut into the sill behind the keel. Light
  // through the boards shows the depth of the shed from the cage.
  for (const x of [-24, -13, -2, 9, 20]) {
    c.beam(m, [x - 3.08, 1.17, -11.65], [x + 3.08, 5.94, -11.65], 0.29, 0.37, timber);
    for (const s of [-1, 1]) {
      m.box(x + s * 3.07, 0, -11.62, 0.35, 6.58, 0.38, tar);
      m.box(x + s * 3.07, 5.57, -11.56, 0.38, 0.26, 0.43, brass);
    }
    for (let i = 0; i < 3; i++) m.box(x + 0.28 * i, 2.25, -11.74, 0.1, 1.19 - i * 0.24, 0.05, { ...brass, tint: 0xffce88, glow: 0.69 });
  }
}
