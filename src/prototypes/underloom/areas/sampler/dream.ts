/**
 * What there is in the air at the very start: the big things of the Sampler, which are all sewing (the needle, the Hoop, the cross, the knot, the
 * chain, the ladder, the bell), on piles of linen where the yard has its slabs, and samplers hung up in the white to be flown past.
 */
import { belfry } from './beat';
import { chain } from './chain';
import { pit, sewn } from './cross';
import type { Panel } from './cloth';
import { dream, spool, weight, worked } from './folds';
import { depths, linen, needle, wall } from './frame';
import { hoop } from './hub';
import { facing, hang, seam, slab, type Yard } from './kit';
import { beds, tied } from './knot';
import { nest, rungs } from './ladder';
import * as plan from './plan';
import { dashes } from './running';

/** Samplers: which, the middle of the lower edge, how wide, and where on the way they are to be seen from. */
const hung: [Panel, number, number, number, number, number, number][] = [
  ['hills', -38, 6, 24, 12, 0, 47],
  ['tree', -49, 9, -45, 11, -6, 30],
  ['crosses', -17, 7, -9, 9, 0, 40],
  ['chain', 24, 12, -44, 9, 0, 30],
  ['house', -26, 4, 57, 10, 0, 30],
  ['bell', 28, 5, 58, 9, 0, 30],
];
export function dreamt(y: Yard) {
  const { m } = y;
  dream(m);
  wall(y);
  needle(y);
  depths(y);
  linen(y);
  hoop(y);
  chain(y);
  pit(y);
  sewn(y);
  tied(y);
  beds(y);
  rungs(y);
  dashes(y);
  belfry(y);
  piles(y);
  for (const [panel, x, at, z, w, tx, tz] of hung) worked(m, panel, x, at, z, w, facing(x, z, tx, tz));
  // Weights and bobbins, where the yard has its engines.
  for (const [x, at, z, s] of [[-34.5, 9, -23.5, 1.7], [-31, 19, -31, 1.2], [-42, 13, 6, 1.4], [50, 9, 14, 1.8], [40, 15, 26, 1.2], [58, 16, -6, 1.3], [20, 24, -8, 1.1]]) weight(m, x, at, z, s);
  for (const [x, at, z, s, dye] of [[-24, 3, -24, 2.2, 0xb8606a], [36, 4, 2, 3, 0x7fa39b], [48, 11, 34, 1.7, 0xd9b06a], [-52, 14, 8, 1.8, 0x8d87a8], [-13, 14, -22, 1.4, 0xd9b06a]]) spool(m, x, at, z, s, dye);
}

/** Everything in the yard that can be stood on and isn't built above, in the same place to the centimetre. */
function piles(y: Yard) {
  const { m } = y,
    { gate: g, bench: b, beat: t, apron: a, lane, slopes, ladder: l, knot: k } = plan,
    west = a.x - a.w / 2,
    south = a.z + a.d / 2;
  slab(m, g.x, 0, g.z, g.w, g.d, { h: 5 });
  slab(m, b.x, 0, b.z, b.w, b.d, { h: 5 });
  slab(m, t.x, 0, t.z, t.w, t.d, { h: 5 });
  hang(m, [[-6.4, 0, 56.4], [6.4, 0, 56.4], [b.x - 8.4, 0, b.z - 6], [b.x - 8.4, 0, b.z + 6], [t.x + 8.4, 0, t.z - 6], [t.x + 8.4, 0, t.z + 6]]);
  seam(m, [b.x + b.w / 2, 0, 51], [-g.w / 2, 0, 51], 4);
  seam(m, [g.w / 2, 0, 51], [t.x - t.w / 2, 0, 51], 4);
  slab(m, a.x, 0, a.z, a.w, a.d, { h: 6 });
  hang(m, [[west + 0.6, 0, south - 0.6], [a.x + a.w / 2 - 0.6, 0, south - 0.6], [west + 0.6, 0, 26.6]]);
  // Smaller ones put down on it, each higher than the last.
  for (let i = 1; i < 8; i += 2) slab(m, west + 1.6, (i + 1) * 0.5, south - 3 - (i - 1) * 2.9, 3.2, 5.8, { h: (i + 1) * 0.5, blind: true });
  slab(m, lane.x, 0, (lane.from + lane.to) / 2, lane.w, lane.from - lane.to, { h: 3.2, cell: 5 });
  slab(m, -26.8, 0, 30.5, 7, 9, { h: 3.2 });
  hang(m, [[lane.x + 2.2, 0, lane.to + 0.5]]);
  slab(m, slopes.x, 0, slopes.z, slopes.w, slopes.d, { h: 4 });
  slab(m, slopes.x, 3, slopes.crest - 1.6, slopes.w, 3.2, { h: 3 });
  for (const [z, d] of [[-12.6, 7], [-42.6, 6.4]]) {
    slab(m, -34.5, 8, z, 6.5, d, { h: 2.4 });
    hang(m, [[-37, 8, z - 2.6], [-32, 8, z - 2.6], [-32, 8, z + 2.6]]);
  }
  slab(m, l.x, 0, l.z, l.w, l.d, { h: 5, cell: 4 });
  slab(m, -40, 14, -55.5, 7, 7, { h: 14 });
  hang(m, [[-43, 14, -58.5], [-37, 14, -58.5]]);
  slab(m, nest.x, nest.y, nest.z - 0.4, 5, 2.8, { h: 0.7 });
  hang(m, [[nest.x - 2.2, nest.y, nest.z - 1.5], [nest.x + 2.2, nest.y, nest.z - 1.5]]);
  slab(m, k.x, k.y, k.z, k.w, k.d, { h: 5, cell: 4 });
  hang(m, [[k.x - 15.4, k.y, k.z + 10.4], [k.x + 15.4, k.y, k.z + 10.4], [k.x - 15.4, k.y, k.z - 10.4], [k.x + 15.4, k.y, k.z - 10.4]]);
  slab(m, 0, 0, -17.3, 5, 9.6, { h: 3.4 });
}
