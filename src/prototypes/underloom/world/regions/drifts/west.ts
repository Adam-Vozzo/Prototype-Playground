/** Under the First Field: the warm store where Wray lives. */
import type { Shape } from '../../types';
import { boards, c, columns, flight, gallery, girder, k, old, portal, wall, warmth } from './mill';
import { bench, boots, clock, mitts, skep } from './dress';

/* ---------- Wray's Fold ---------- */
/** The drying cellar under the mixing floor. The Dyeworks' warmth comes up between its boards, which is why anybody would live here. */
const fold: Shape = (m, r) => {
  r.floor({ ...boards, tint: 0xa08c7c });
  r.walls({ ...wall, tint: 0xb79a86, tex: 'brick' }, { reveal: old });
  r.ceiling({ ...old, tint: 0x6e6260 }, { y: 11.2 });
  c.joists(m, [-11.2, 11.2, -11.3], [11.2, 11.2, -11.3], 22.6, { ...old, tint: 0x6a5d58 }, { every: 2.4, h: 0.34 });
  for (const z of [-4, 4]) girder(m, [-11.4, 10.9, z], [11.4, 10.9, z], 0.8);
  columns(m, r, 0, 10.2, { r: 0.3 });
  // The loft you come in by, and down.
  gallery(m, [-11.35, 6, 9.1], [11.35, 6, 9.1], 4.6, { hold: 'post', rail: 'l', lint: false, open: [[20, 23]] });
  flight(m, [10.1, 0, -0.8], [10.1, 6, 6.85], 2.2, { rail: 'r' });
  k.stove(m, r, 5.6, 0, -8.6, { pipe: 10, power: 2.4 });
  k.light(m, r, -4, 10.6, 0, { drop: 4.2, reach: 14, power: 1.8 });
  k.light(m, r, 4, 10.6, 6, { drop: 1.4, reach: 11, power: 1.6 });
  portal(m, r, 'dr-2', { lamp: false });
  portal(m, r, 'dr-12', { lamp: false });
  // Everything she needs is within reach of the stove; everything the Fleeces need is on the floor.
  bench(m, [2.4, 0, -9.6], [0.2, 0, -10.2]);
  boots(m, [8.4, 0, -10.6], [9.6, 0, -10.6], 1);
  k.hooks(m, [11.3, 2.9, -10.6], [11.3, 2.9, -6.6], { each: 1.1, coats: 0.6 });
  k.hackle(m, 9.8, 0, -4.4, 2, 1.5, { yaw: -Math.PI / 2, rows: 1, fluff: 4 });
  mitts(m, [2.2, 3.3, -10.8], [9.6, 3.4, -10.9], 7);
  skep(m, 6.4, 0, -4.8, 0.4);
  skep(m, -10, 0, -4.6, 0.1);
  clock(m, -4, 4.4, -11.36, 0, 0.6);
  k.bale(m, -9.8, 0, 3.4, 2, 1.1, 1.4, { yaw: 1.5 });
  k.bale(m, -9.6, 1.1, 3.6, 1.8, 1, 1.3, { yaw: 1.6 });
  for (const [x, z, yaw] of [[-7, 1.4, 1.1], [-1, -6.4, 2.2]] as const) r.mark('fleece', x, 0, z, yaw);
  r.mark('person', 3.2, 0, -4.6, 0.4);
  r.mark('wray', 3.2, 0, -4.6, 0.4);
  warmth(m, 5.6, 0, -7, 7);
  r.mark('hatch', r.doors['dr-12'].at[0], 0.2, -11);
  r.mark('bed', -8.6, 0, -8.8, 0.9);
  r.mark('page', -9.6, 6.82, 10.9);
  m.box(-9.6, 6, 10.9, 1.6, 0.8, 0.7, { ...old, tint: 0x8d7c70 }, 'b');
  for (const [x, z] of [[-4, 2], [2, 3], [-8, -3]] as const) r.mark('haunt', x, 0, z);
};

export default { fold };
