/** The three vats that belong to one colour each. The floor their colours meet on is in mixing.ts. */
import type { Shape } from '../../types';
import { madderWork, weldWork, woadWork } from './work';
import { along, b, brick, c, d, dry, drained, eye, flight, floor, glow, grid, mix, piers, portal, roof, shelf, shell, slab, steamMain, tap, tub } from './cellar';

/* ---------- The Madder Vat ---------- */
const madder: Shape = (m, r) => {
  const low = drained(r),
    level = 6.2,
    inner = [-8.65, 21.4, -12.4, 21.4] as [number, number, number, number];
  shell(m, r, { spring: 14 });
  roof(m, r, 14, { holes: [[4, 12, 9, 15]] });
  eye(m, r, [4, 12, 9, 15], { down: 16 });
  piers(m, r, 14, (x) => (x < -8 ? 7 : 0), { stain: 'red', high: level });
  tub(m, r, { in: inner, sides: 'nw', thick: 2.7, rim: 7, level, dye: 'red', gate: { side: 'n', at: -1, w: 4, h: 3.8 } });
  // Up to the rim: the stokers' stair in the north-east, and a broken one by the wax.
  flight(m, [6, 0, -16.45], [19.4, 7, -16.45], 2.6, { foot: 0, rail: 'l' });
  shelf(m, [19.4, 7, -16.45], [21.5, 7, -16.45], 2.6, { foot: 0 });
  // What stands in the lake: barrel tops, a sunk paddle's blade, the pier's own foot.
  for (const [x, z, w] of [[1, -8, 3.4], [6, -8, 4.4], [11, -4, 2.8], [15.6, 1, 3.2], [10.6, 4.4, 2.6], [6, 8, 5.4]] as const) m.box(x, 0, z, w, low ? 1.2 : 6.7, w, { ...brick, tint: d.dyes.red.stain }, 'b', slab);
  r.mark('snuff', 6, low ? 1.25 : 6.75, 10);
  steamMain(m, r);
  portal(m, r, 'dy-3');
  portal(m, r, 'dy-12', { lamp: false });
  tap(m, r, -21.3, 0, -14, Math.PI / 2);
  for (const [x, z] of [[-15, -2], [-15, 12], [2, -16.6], [17.7, -2.6]] as const) r.mark('sparks', x, x > 10 ? 12 : 6.6, z);
  // The leak: from the old plug down to the wax, and no way round it.
  r.mark('leak', -16.4, 0.02, 4);
  for (const [x, z] of [[-16, 15], [-18, -8], [10, -18.6]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[-14, 8], [-16, -4], [0, -18]] as const) r.mark('haunt', x, 0, z);
  madderWork(m, r);
};

/* ---------- The Weld Vat ---------- */
const weld: Shape = (m, r) => {
  const low = drained(r),
    slick = { ...brick, tex: 'wetcobble', tint: low ? 0xb09a5a : 0xd2ac3a, solid: low ? ('stone' as const) : ('glass' as const), glow: low ? 0 : 0.25, foot: 0, cell: 2.5 };
  shell(m, r, { spring: 11, floor: false });
  roof(m, r, 11, { holes: [[-2, 4, -2, 4]] });
  eye(m, r, [-2, 4, -2, 4], { down: 15 });
  piers(m, r, 11);
  // A pan as wide as the room, dished: level round the edge at the doors, down in the middle, and up like a slide at the far side.
  const [x0, x1, z0, z1] = [-23.4, 23.4, -19.4, 19.4],
    ease = (t: number) => t * t * (3 - 2 * t),
    k = (a: number, e: number, v: number) => ease(Math.max(0, Math.min(1, (v - a) / (e - a)))),
    Y = (x: number, z: number) => 0.3 + 3.6 * k(9, 19.4, x) * k(-4, -10, z) + 3.2 * k(9, 19, z) + 1.4 * k(12, 21, x) * (1 - k(-4, -10, z));
  for (let i = 0; i < 18; i++) for (let j = 0; j < 14; j++) {
    const a = mix(-18, x1, i / 18),
      e = mix(-18, x1, (i + 1) / 18),
      n = mix(z0, z1, j / 14),
      s = mix(z0, z1, (j + 1) / 14);
    m.quad([a, Y(a, s), s], [e, Y(e, s), s], [e, Y(e, n), n], [a, Y(a, n), n], slick);
    // Its kerb, where the dry floor by the door stops.
    if (!i) m.quad([a, 0, n], [a, 0, s], [a, Y(a, s), s], [a, Y(a, n), n], { ...slab, cell: 3 });
  }
  m.quad([x0, 0, z1], [-18, 0, z1], [-18, 0, z0], [x0, 0, z0], floor);
  // Dry kerbs, for whoever would rather walk.
  for (const [x, z, w, e, h] of [[-15, -16.6, 3.4, 3, 1.4], [-9.6, -16.8, 3, 3, 2], [-3.6, -16.8, 3.2, 3, 2.6], [2.6, -17, 3, 2.8, 3.2], [8.4, -17, 3, 2.8, 3.8]] as const) m.box(x, 0, z, w, h, e, dry, 'b', slab);
  m.box(20.6, 0, -15.7, 5.6, 4, 4.6, dry, 'b', slab);
  if (!low) glow(m, r, [-18, 23, -19, 19], 0.3, 'yellow', 0.8);
  else glow(m, r, [-6, 10, -6, 8], 0.3, 'yellow', 0.35);
  // A ledge over it all with a ring to it.
  shelf(m, [23.4, 8.6, 6], [17, 8.6, 6], 4, {});
  r.mark('soap', 20, 8.6, 6);
  r.mark('ring', 10, 11.6, 2);
  steamMain(m, r);
  portal(m, r, 'dy-4');
  portal(m, r, 'dy-7');
  tap(m, r, -23.3, 0, 8, Math.PI / 2);
  for (const [x, z] of [[2, 2], [-4, 12], [14, 8]] as const) r.mark('den', x, Y(x, z), z);
  for (const [x, z] of [[-10, 0], [2, 8], [8, -6]] as const) r.mark('haunt', x, Y(x, z), z);
  weldWork(m, r);
};

/* ---------- The Woad Vat ---------- */
const woad: Shape = (m, r) => {
  const low = drained(r),
    level = 7.6,
    rim = 8.2;
  shell(m, r, { spring: 15 });
  roof(m, r, 15);
  piers(m, r, 15, () => 0, { stain: 'blue', high: level });
  tub(m, r, { in: [-21.4, 9, -21.4, 9], sides: 'se', rim, level, dye: 'blue', gate: { side: 's', at: -4, w: 4, h: 3.8 } });
  // Up along the south wall, and round.
  flight(m, [-9.3, 0, 19.85], [6.6, rim, 19.85], 3, { foot: 0, rail: 'l' });
  shelf(m, [6.6, rim, 19.85], [11.4, rim, 19.85], 3, { foot: 0 });
  shelf(m, [10.2, rim, 18.2], [10.2, rim, 11.4], 2.4, {});
  // The pump: its engine by the door it opens, two contacts that don't meet, and a rod from one of them into the vat.
  m.box(17.4, 0, -4, 5, 3.4, 5.4, { ...d.iron, cell: 2.5 }, 'b');
  c.turned(m, 17.4, 3.4, -4, [[0, 2], [1.4, 2.1], [2.2, 1.3], [3.4, 0.5]], 12, { ...d.copper, cell: 2 });
  r.mark('pump', 17.4, 3.4, -4);
  r.mark('contact', 14.6, 0, 1.4);
  r.mark('contact', 14.6, 0, 4.6);
  d.pipe(m, [[14.6, 0.6, 5], [14.6, 9.4, 6], [11, 9.4, 4], [8, 7, 4]], 0.14, { tint: 0xc8a070 });
  d.pipe(m, [[14.6, 0.6, 1], [14.6, 1.6, 0.2], [15.6, 1.8, -1.6]], 0.14, { tint: 0xc8a070 });
  // What gives the shock: a lead that has come off, over the vat.
  r.mark('spark', 0.6, level + 1.5, -6.4);
  r.mark('eyelet', -8.6, low ? 1.45 : level + 0.35, -4.4);
  for (const [x, z, w] of [[-8, -4, 4.4], [-3.7, -3.2, 2.2], [0, 0, 2.6], [5, 3, 2.6]] as const) m.box(x, 0, z, w, low ? 1.4 : level + 0.3, w, { ...brick, tint: d.dyes.blue.stain }, 'b', slab);
  steamMain(m, r);
  portal(m, r, 'dy-5');
  portal(m, r, 'dy-9', { dye: 'blue' });
  tap(m, r, -21.3, 0, 15.4, Math.PI / 2);
  for (const [x, z] of [[16, 12], [-2, 14], [17, -16]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[14, 9], [4, 14], [18, 2]] as const) r.mark('haunt', x, 0, z);
  for (const [x, z] of [[-10, -4], [2, -10], [-4, 2], [4, 4]] as const) r.mark('glim', x, level + 1.6, z);
  woadWork(m, r);
};

export default { madder, weld, woad };
void along;
void b;
void grid;
