/** A working rack with some spools gone. The fronts recede into the shade under
 * the shelves. The pin ends and the tickets catch the light. */
import type { Mason, P } from '../../../areas/mason';
import type { ShapeKit } from '../../types';
import { chance, deco, ledge, shade, tube } from '../../kits/common';
import { boards, post, strap } from './scaffold';

export function bays(m: Mason, r: ShapeKit, side: 'n' | 's' | 'e' | 'w', a: number, b: number, top: number, lo = 0) {
  const yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side],
    deep = (side === 's' || side === 'n' ? r.d : r.w) / 2 - 0.6,
    left = side === 's' || side === 'w' ? -b : a,
    right = left + b - a;
  m.at(-Math.sin(yaw) * deep, 0, -Math.cos(yaw) * deep, yaw, () => shelves(m, left, right, lo, top));
}

/** The spinning frame has two faces, with the walking boards running right over the top. */
export function spinningFrame(m: Mason) {
  m.box(-0.15, 0, -5, 38.1, 13.8, 3.2, post, 'tb');
  ledge(m, 0, 13.8, -5, 38.8, 0.2, 4.4, post, { top: boards, open: 'ew' });
  // The east end butts against the racks. The west runs right to the wall.
  m.at(0, 0, -3.4, 0, () => shelves(m, -19.1, 18.75, 0, 13.79, 0.34));
  m.at(0, 0, -6.6, Math.PI, () => shelves(m, -18.75, 19.1, 0, 13.79, 0.34));
}

function shelves(m: Mason, left: number, right: number, lo: number, top: number, band = 0.2) {
  const rows = Math.max(1, Math.round((top - lo) / 2.7)), height = (top - lo) / rows,
    n = Math.max(1, Math.round((right - left) / 5.4)), step = (right - left) / n,
    wood = { ...post, solid: false as const, tint: 0x876550, cell: 4 },
    c = chance(m, left, right, top, 152);
  // All the little reels stop one at the same depth as the shelf edges.
  m.clip((left + right) / 2, lo, 0.2, right - left + 0.18, top - lo, 0.4, 'wood');
  for (let j = 0; j <= rows; j++) {
    const y = lo + height * j;
    m.box((left + right) / 2, Math.max(0, y - 0.12), 0.17, right - left, 0.135, 0.41, wood, 'n');
    if (j === rows) break;
    for (let k = 0; k < n; k++) {
      const x = left + step * k, high = y + height - 0.08,
        dye = [0xb7b298, 0x8c8e94, 0xaa745c, 0x7e959a, 0xb38a75, 0xb9a580][Math.floor(c() * 6)],
        old = c() < 0.16, u = c() < 0.5 ? 0 : 0.5;
      m.quad([x, y, 0.055], [x + step, y, 0.055], [x + step, high, 0.055], [x, high, 0.055],
        deco({ tex: old ? 'beech' : 'spools', cell: 3, tint: old ? 0x554039 : shade(dye, 0.95) }),
        [[u, 0], [u + 1, 0], [u + 1, 0.5], [u, 0.5]]);
      if (old) for (let i = 0; i < 3; i++) {
        const rack = x + 0.6 + i * 0.89;
        if (rack > x + step - 0.55) break;
        const pin: P = [rack, y + 0.53, 0.21];
        tube(m, [[rack, pin[1], 0.06], [rack, pin[1], 0.46]], 0.42, deco({ tex: 'wound', tint: dye }), { n: 10 });
        tube(m, [pin, [rack, pin[1], 0.52]], 0.14, deco({ ...strap, solid: false }), { n: 8 });
      }
      if (c() < 0.36) m.box(x + step * 0.4, y + 0.04, 0.4, 0.63, 0.21, 0.09, deco({ tex: 'beech', tint: 0xe7cda4, glow: 0.15 }), 'n');
    }
  }
  for (let j = 0; j <= n; j++) {
    const x = left + j * step;
    m.box(x, lo + 0.021, 0.315, 0.23, top - lo, 0.35, { ...wood, tint: 0x62493e }, 'nb');
    for (const y of [lo + band, top - 0.455]) m.box(x, y, 0.434, 0.31, 0.32, 0.31, deco({ ...strap, solid: false }), 'n');
  }
}
