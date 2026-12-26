/**
 * What there is in the air at the very start: the big things of the Sampler, which are all sewing (the needle, the Hoop, the cross, the knot, the
 * chain, the ladder, the bell), on piles of linen where the yard has its slabs, and samplers hung up in the white to be flown past.
 */
import { belfry } from './beat';
import { chain } from './chain';
import { pit, sewn } from './cross';
import type { Panel } from './cloth';
import { dream, spool, weight, worked } from './folds';
import { bobbin } from './goal';
import { depths, linen, needle, wall } from './frame';
import { hoop } from './hub';
import { facing, hang, seam, slab, type Yard } from './kit';
import { beds, tied } from './knot';
import { nest, rungs } from './ladder';
import * as plan from './plan';
import { dashes } from './running';

/** Samplers: which, the middle of the lower edge, how wide, and where on the way they are to be seen from. */
const hung: [Panel, number, number, number, number, number, number][] = [
  ['chain', 72, 12, 16, 10, 58, -18],
  ['house', 6, 8, 66, 11, 24, 40],
  ['hills', -32, 10, 6, 11, -54, 14],
  ['tree', -20, 16, -28, 9, -46, -32],
  // And out in the white, one on this side and one on that.
  ['crosses', 86, 30, -64, 11, 56, -28],
  ['tree', 112, 24, -8, 12, 78, -30],
  ['hills', 140, 34, -58, 13, 112, -38],
  ['house', 172, 38, -8, 13, 138, -26],
  ['chain', 148, 44, -88, 12, 160, -40],
  ['bell', 206, 46, -52, 14, 168, -52],
];
/** Weights and bobbins, where the yard has its engines: middle, height of the foot, and size. */
const weights = [
  [-34.5, 9, -23.5, 1.7], [-31, 19, -31, 1.2], [-42, 13, 6, 1.4], [50, 9, 14, 1.8], [40, 15, 26, 1.2], [58, 16, -6, 1.3], [20, 24, -8, 1.1], [88, 24, -20, 1.6], [104, 54, -54, 1], [118, 24, -44, 1.8], [134, 52, -22, 1.2], [140, 30, 6, 2], [158, 32, -6, 1.4], [152, 62, -48, 1.1], [150, 36, -70, 1.8], [186, 38, -48, 1.5], [170, 66, -96, 1.2], [196, 40, -104, 1.9], [212, 48, -90, 1.5], [196, 72, -68, 1],
];
const spools = [
  [-24, 3, -24, 2.2, 0xb8606a], [36, 4, 2, 3, 0x7fa39b], [48, 11, 34, 1.7, 0xd9b06a], [-52, 14, 8, 1.8, 0x8d87a8], [-13, 14, -22, 1.4, 0xd9b06a], [62, 40, -44, 1.5, 0x7fa39b], [104, 20, -30, 2.6, 0xb8606a], [130, 50, 4, 1.8, 0x8d87a8], [152, 26, -26, 2.6, 0x7fa39b], [178, 60, -30, 1.6, 0xb8606a], [158, 32, -98, 2.4, 0x8d87a8], [192, 34, -30, 2.4, 0x7fa39b], [204, 70, -112, 1.6, 0xb8606a],
];
/** From here on it is all white, and what hangs there comes out of it only as one gets near. */
const OUT = 75;
/** How near, metres: between these it thins. Never seen against the bobbin before that, as a blank patch of fog. */
const SEEN = [104, 150];
function out(y: Yard, x: number, z: number, build: () => void, solid = false) {
  if (x < OUT) return build();
  const { m } = y,
    { node, skin } = m.place(m.part(() => m.at(-x, 0, -z, 0, build), solid), x, 0, z);
  // The white comes at them from every side.
  skin.uniforms.uLift.value = 1.55;
  y.every.push((_dt, { camera: { position: c } }) => {
    const d = Math.hypot(c.x - x, c.z - z);
    node.visible = d < SEEN[1];
    skin.uniforms.uFade.value = Math.min(1, (SEEN[1] - d) / (SEEN[1] - SEEN[0]));
  });
}
/** Builds all of it. Returns what brings the great bobbin nearer (goal.ts). */
export function dreamt(y: Yard) {
  const { m } = y;
  dream(m);
  wall(y);
  needle(y);
  depths(y);
  const come = bobbin(y);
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
  for (const [panel, x, at, z, w, tx, tz] of hung) out(y, x, z, () => worked(m, panel, x, at, z, w, facing(x, z, tx, tz)));
  for (const [x, at, z, s] of weights) out(y, x, z, () => weight(m, x, at, z, s));
  for (const [x, at, z, s, dye] of spools) out(y, x, z, () => spool(m, x, at, z, s, dye));
  return come;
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
  // Beyond the yard three more, for whoever comes down out there.
  for (const [x, top, z, w, d] of [[128, 18, -12, 16, 13], [158, 25, -30, 14, 17], [194, 32, -78, 18, 14]]) {
    out(y, x, z, () => {
      slab(m, x, top, z, w, d, { h: 3.4, cell: 5 });
      for (const s of [-1, 1]) hang(m, [[x + s * (w / 2 - 0.7), top, z - d / 2 + 0.7], [x + s * (w / 2 - 0.7), top, z + d / 2 - 0.7]]);
    }, true);
  }
}
