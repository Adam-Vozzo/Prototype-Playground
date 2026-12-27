import type { Mason, P } from '../../../areas/mason';
import type { Doorway } from '../../types';
import { deco, mixP, railing, shade, tube } from '../../kits/common';
import { boards } from './scaffold';
import { SEAMS } from './dress';

// Thirteen actual board widths from the grain of the plank sheet. Both rooms take the same cut.
const seams = [...SEAMS, ...SEAMS.slice(1, 5).map((u) => u + 1)], last = seams.length - 1;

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
        const u = seams[i] / seams[last],
          v = j / 8,
          lift = (1 - v * v) ** 2 * u * u;
        return [x + side * (flat + (half - flat) * u), y + 0.024 + 1.08 * lift, z + length * v];
      };
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < last; i++) {
        const a = side * length > 0 ? i + 1 : i,
          b = a === i ? i + 1 : i,
          // A dark tide mark at the sill. Water worked further up some boards, following the grain.
          reach = (0.5 + 0.13 * i) * (0.7 + ((i * 7 + side) % 5) * 0.22),
          stain = (row: number) => shade(i % 2 ? 0xc89f79 : 0xbe926e, 1 - 0.42 * Math.max(0, 1 - Math.abs(length) * row / (8 * reach))),
          near = stain(j), far = stain(j + 1),
          uv = (k: number, row: number): [number, number] => [seams[k], -length * row / 24 + (i % 4) * 0.23];
        m.quad(point(a, j), point(b, j), point(b, j + 1), point(a, j + 1),
          boards, [uv(a, j), uv(b, j), uv(b, j + 1), uv(a, j + 1)], { tint: [near, near, far, far] });
        if (j === 7 && (i * 7 + side + 13) % 13 < 6) {
          // A split in the end grain and a pale sliver still lifted on one side.
          const tip = (u: number, v: number, h: number): P => {
            const p = mixP(mixP(point(i, 8), point(i + 1, 8), u), mixP(point(i, 7), point(i + 1, 7), u), v);
            p[1] += h;
            return p;
          };
          const k = 0.2 + (i * 0.37) % 0.5, root = tip(k, 0.4 + (i * 0.23) % 0.6, 0.012),
            tooth = (p: P, q: P, tint: number) => m.tri(a > b ? p : q, a > b ? q : p, root, deco({ tex: 'plank', tint }));
          tooth(tip(k - 0.05, 0, 0.01), tip(k + 0.07, 0, 0.01), 0x5c4034);
          tooth(tip(k, -0.06, 0.038), tip(k + 0.1, 0, 0.01), 0xeaca94);
        }
      }
      const a = point(last, side * length > 0 ? j : j + 1),
        b = point(last, side * length > 0 ? j + 1 : j);
      m.quad(a, b, [b[0], y, b[2]], [a[0], y, a[2]], boards);
    }
    // A rail rooted in the flat deck would disappear into the high end of the bank.
    if (!yard) {
      const edge = Array.from({ length: 8 }, (_, i) => point(last, i + 1));
      const turn: P[] = side < 0 ? [[7.34, y, -7.9], [9.5, y, -7.9]] : [[21.26, y, 7.2], [9.6, y, 7.2]];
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
  if (yard) {
    const roll = (u: number): P => [x + 3 + u * 0.8, y + 0.14, z - 9];
    tube(m, [roll(-1), roll(1)], 0.14, deco({ tex: 'cloth', tint: 0x58467c }), { n: 12 });
    tube(m, [roll(-1.035), roll(1.035)], 0.052, deco({ tex: 'beech', tint: 0xb49272 }), { n: 8 });
    for (const s of [-1, 1])
      tube(m, [roll(s * 0.75), roll(s * 0.86)], 0.151, deco({ tex: 'cloth', tint: 0xe8cfa4 }), { n: 12, caps: false });
  }
}
