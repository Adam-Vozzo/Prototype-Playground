/** The back stairs home. The lists, his office and the first cloth of all have files of their own: names.ts, office.ts, core.ts. */
import type { Shape } from '../../types';
import { flight, k, oak, slab, type P } from './wound';

export const heart: Record<string, Shape> = {
  /**
   * 20 x 88 x 28. A hundred and four steps for somebody with much longer legs, and a carpet over them. In from the lists at the west, y 8, and from the Core
   * at the east, y 6; twice round the well, over the girt, and out into Oakum's cellar, y 82.
   */
  stairs(m, r) {
    r.walls({ ...k.edge, foot: 0 }, { reveal: k.edge });
    r.floor({ ...k.floor, cell: 4 });
    r.ceiling({ ...oak });
    const W = 4,
      X = 7.4,
      Z = 11.4,
      [ix, iz] = [9.4 - W, 13.4 - W],
      corner = (x: number, z: number, y: number) => slab(m, x < 0 ? -9.4 : ix, z < 0 ? -13.4 : iz, x < 0 ? -ix : 9.4, z < 0 ? -iz : 13.4, y, 0.8, { open: (x < 0 ? 'w' : 'e') + (z < 0 ? 'n' : 's') });
    // At the bottom: both ways in, and up to them from the floor of the well.
    slab(m, -9.4, 5.4, -ix, 13.4, 8, 8, { open: 'ws' });
    slab(m, ix, 7, 9.4, 13.4, 6, 6, { open: 'es' });
    flight(m, [ix, 6, Z], [-ix, 8, Z], W);
    flight(m, [X, 0, -4], [X, 6, 7], W);
    // Round and round: north by the west side, back by the east. It must be under the girt before that crosses, so it stops short and turns back over it.
    let y = 8,
      at: [number, number] = [-X, 5.4];
    const up = 60.4 / 103.6;
    for (const [x, z] of [[-X, -Z], [X, -Z], [X, Z], [-X, Z], [-X, -Z], [X, -Z], [X, Z], [-X, Z]]) {
      const to: [number, number] = x === Math.sign(at[0]) * X && Math.abs(at[0]) > 6 ? [x, Math.sign(z) * iz] : [Math.sign(x) * ix, z],
        from: P = [at[0], y, at[1]];
      y += y > 68 ? 75 - y : up * (Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]));
      flight(m, from, [to[0], y, to[1]], W);
      corner(x, z, y);
      // From this corner on along the next side.
      at = to[0] === x ? [-Math.sign(x) * -ix, z] : [x, Math.sign(z) * iz];
    }
    flight(m, [-ix, 75, 7.8], [0, 78, 7.8], 3, { carpet: 1.8 });
    slab(m, 0, 6, 9.4, 9.3, 78, 0.8, { open: 'en' });
    flight(m, [2, 78, -1.6], [2, 82, -8.4], 3.6);
    slab(m, -0.7, -13.4, 4.8, -8.4, 82, 0.8, { open: 'en' });
    slab(m, 7.2, -13.4, 9.4, -8.4, 82, 0.8, { open: 'wen' });
    // Everybody who ever went up them, more or less in order.
    for (let i = 0; i < 18; i++) {
      const a = 11.5 + i * 3.6,
        s = i % 2 ? 1 : -1;
      if (i % 4 < 2) k.portrait(m, s * 9.34, a + 1.2, -6 + (i % 5) * 2.6, 1.7, i % 12, { yaw: (-s * Math.PI) / 2 });
      else k.portrait(m, -5 + (i % 5) * 2.4, a + 1.2, s * 13.34, 1.7, i % 12, { yaw: s > 0 ? Math.PI : 0 });
    }
    for (let h = 12; h < 84; h += 12) k.candelabra(m, r, 0, h + 5, 1, 3, { hang: 5, arms: 7, reach: 20, power: 2.2 });
    k.candelabra(m, r, 0, 0, 0, 3, { reach: 16, power: 2 });
  },
};
