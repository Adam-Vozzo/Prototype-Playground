import type { Mason, P } from '../../../areas/mason';
import type { Doorway } from '../../types';
import { railing } from '../../kits/common';
import { boards } from './scaffold';

/** The wet boards on either side of one length of violet have curled up in the sun.
 * Both halves start at the survey line. The west bank ends just before the first reel. */
export function hem(m: Mason, door: Doorway) {
  const [x, y, z] = door.at,
    yard = door.face === 's',
    half = door.wide / 2 - 0.04,
    flat = 2.5;
  for (const side of [-1, 1]) {
    const length = yard ? -8 : side < 0 ? 3.2 : 7,
      point = (i: number, j: number): P => {
        const u = i / 6,
          v = j / 8,
          lift = (1 - v * v) ** 2 * u * u;
        return [x + side * (flat + (half - flat) * u), y + 0.024 + 1.08 * lift, z + length * v];
      };
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 6; i++) {
        const a = side * length > 0 ? i + 1 : i,
          b = 2 * i + 1 - a;
        m.quad(point(a, j), point(b, j), point(b, j + 1), point(a, j + 1),
          { ...boards, tint: i % 2 ? 0xc29a78 : 0xb48a6c }, [[0, j / 4], [0.38, j / 4], [0.38, (j + 1) / 4], [0, (j + 1) / 4]]);
      }
      const a = point(6, side * length > 0 ? j : j + 1),
        b = point(6, side * length > 0 ? j + 1 : j);
      m.quad(a, b, [b[0], y, b[2]], [a[0], y, a[2]], boards);
    }
    // A rail rooted in the flat deck would disappear into the high end of the bank.
    if (!yard) {
      const edge = Array.from({ length: 8 }, (_, i) => point(6, i + 1));
      const turn: P[] = side < 0 ? [[9.5, y, -8.8], [9.5, y, -7.9]] : [[21.26, y, 7.2], [9.6, y, 7.2]];
      railing(m, [...edge, ...turn], { style: 'wood', tint: 0x9a7e58 });
    }
  }

  // A single strip. Cut square across the sill so the selvedges meet between rooms,
  // and turn the last metre across the lip to meet the cloth hanging down the outside.
  const cut = (u: number): P => [x - 0.5 + u * 0.8, y + 0.06, z],
    rows = yard
      ? [(u: number): P => [x + 3 + u * 0.8, y + 0.06, z - 9], cut]
      : [cut, (u: number): P => [x - 4 + u * 0.7, y + 0.06, z + 10.8 + u * 0.5], (u: number): P => [9, y + 0.06, u * 0.65]];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    for (const [lo, hi, tint] of [[-1, -0.86, 0x4e3f70], [-0.86, -0.75, 0xe8cfa4], [-0.75, 0.75, 0x4e3f70], [0.75, 0.86, 0xe8cfa4], [0.86, 1, 0x4e3f70]])
      m.quad(a(lo), b(lo), b(hi), a(hi), { tex: 'cloth', tint, solid: false, cell: 2 });
  }
}
