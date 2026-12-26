/** Scenery of the Crown on what is left of the roof: the Eaves (in eaves.ts), the Kite Loft, the Slate Field, the Roost and the Sword-Arm. */
import type { Shapes } from '../../types';
import { b, beam, bears, c, chance, deck, deco, duck, flight, iron, k, lead, mixP, pitch, porch, shade, slab, slates, timber, wall, type Coat, type P } from './roof';
import { eaves } from './eaves';
import { field } from './field';
import { loft } from './loft';

const W = Math.PI / 2;

const shapes: Shapes = {
  eaves,

  loft,

  field,

  /* 56 x 44 x 56. For the Old Kite: level slates, 18 m from its middle to the edge, nothing over it, and the end of the reed's arm lying across them. */
  roost(m, r) {
    porch(m, r, 'kr-9', { side: 1.4 });
    porch(m, r, 'kr-10', { side: 1.4, hood: false, coat: iron });
    slab(m, -24, -24, 27, 28, 0, slates, { open: 's' });
    slab(m, -20, -28, -8, -23.8, 2, lead, { open: 'n' });
    flight(m, [-14.7, 0, -20], [-14.7, 2, -23.9], 5, lead);
    // The arm's tail, let into the slates.
    beam(m, [4, -0.02, 2], [-1, -0.02, 27.6], 5, 0.12, { ...iron, cell: 3 });
    r.mark('kite', 4, 0, 2, Math.PI);
    r.mark('stitch', 4, 0.1, -4);
    for (const [x, z] of [[-22, -8], [-22, 14], [25, -10], [25, 12]] as const) k.conductor(m, null, x, 0, z, 6);
    // It has been keeping it warm.
    const q = chance(m, 4, 0, 2, 56);
    for (let i = 0; i < 46; i++) {
      const a = q() * 6.283,
        d = 11 + q() * 9,
        t = a + 1.57 + (q() - 0.5) * 1.2,
        l = 0.6 + q() * 1.2,
        [x, z] = [4 + Math.sin(a) * d, 2 + Math.cos(a) * d];
      if (Math.abs(x) < 23 && Math.abs(z) < 23) m.bar([x - Math.sin(t) * l, 0.05, z - Math.cos(t) * l], [x + Math.sin(t) * l, 0.09 + q() * 0.1, z + Math.cos(t) * l], 0.05, deco({ tint: shade(k.hue.straw, 0.6 + q() * 0.6) }), 3);
    }
    // Round the edge, where it has pushed everything: what was on this roof before it was.
    for (const [x, w] of [[2, 14], [18, 12]] as const) m.box(x, 0, -23.6, w, 1.2, 0.6, { ...wall, cell: 3 }, 'b', { ...lead, cell: 3 });
    k.stackpots(m, 22, 0, -21, 7, { pots: 4 });
    k.stackpots(m, 25.6, 0, 20, 5.4, { yaw: W });
    k.stackpots(m, -22.4, 0, -19.4, 4.6, { yaw: W, pots: 2 });
    k.dormer(m, r, -20.4, 1, 2, 3.2, { yaw: W, deep: 3.4 });
    c.rubble(m, 23.4, 0, 2, 2, { ...slates, cell: 99 }, { n: 13, big: 0.9 });
    c.rubble(m, -20.8, 0, 22, 1.8, { ...slates, cell: 99 }, { n: 10, big: 0.7 });
    beam(m, [23.4, 0.3, -17], [25.6, 3.4, -6.4], 0.6, 0.7, timber);
    // A rib of the roof still up behind it, and slates on some of it.
    for (const z of [-22, -14.6]) beam(m, [26.4, 0, z], [15, 15, z], 0.7, 0.8, timber);
    for (const t of [0.3, 0.62, 0.94]) beam(m, [26.4 - 11.4 * t, 15 * t, -23.4], [26.4 - 11.4 * t, 15 * t, -13.4], 0.4, 0.5, timber);
    m.lamp(0, 14, 0, 0xe0e8f0, 38, 0.7);
  },

  /*
   * 28 x 40 x 80. The arm comes down through the room from its pivot at the north end, and is as wide as a road. A trestle carries the pivot; the bed
   * is on that, beside the arm. On the slates below, the way through, and the landing where the arm will come for you.
   */
  swordarm(m, r) {
    porch(m, r, 'kr-10', { side: 1.4, coat: iron });
    porch(m, r, 're-arm', { side: 1.4, coat: iron });
    slab(m, -2, -40, 14, -30, 4, slates, { open: 'ne' });
    pitch(m, [4, -0.1, -18], [4, 4, -30], 19);
    slab(m, -14, -18, 14, 12, 0, slates, { open: 'ew' });
    // The arm: 6 m wide, 3 thick.
    const path: P[] = [[-6, 38, -36], [-7, 14, 18], [-7.7, 2.5, 34.6]],
      steel: Coat = { ...iron, tint: 0x7a7f86, cell: 4 };
    for (let i = 1; i < path.length; i++) beam(m, path[i - 1], path[i], 6, 3, steel);
    for (let i = 0; i < 9; i++) {
      const p = mixP(path[0], path[1], (i + 0.5) / 9);
      m.box(p[0], p[1] + 1.3, p[2], 6.3, 0.5, 0.5, { ...steel, tint: shade(0x7a7f86, 1.2) });
    }
    // Its trestle, and the stair up it.
    const Y = 28;
    for (const x of [-12, 1]) for (const z of [-24, -8]) beam(m, [x, z < -18 ? 0 : 0, z], [x * 0.96, Y - 0.6, z * 0.96 - 0.6], 0.8, 0.8, timber);
    deck(m, -1.6, -26, 6, -6, Y);
    flight(m, [10, 0, 9], [10, 9, -4.2], 2.4, duck, 'r');
    deck(m, 6.1, -8, 11.6, -4.3, 9);
    flight(m, [10, 9, -7.9], [10, 18.6, -21], 2.4, duck, 'r');
    deck(m, 6.1, -24.4, 11.6, -21.02, 18.6);
    flight(m, [7.3, 18.6, -21], [7.3, 28, -8], 2.2, duck);
    deck(m, 6.02, -7.98, 8.6, -5.4, 28);
    for (const [x, z] of [[11.4, -8], [11.4, -4.6], [11.4, -21.2], [11.4, -24]] as const) m.box(x, 0, z, 0.36, z < -20 ? 18 : 8.4, 0.36, timber, 'tb');
    r.mark('bed', 3.4, Y, -20, Math.PI);
    k.nook(m, r, 4.6, Y, -9.6, 'slater', { yaw: 1.2 });
    c.railing(m, [[6, Y, -24.6], [6, Y, -8.4]], { style: 'cord', tint: 0xb0aca0 });
    k.nook(m, r, 11, 0, 3, 'rope', { yaw: 2 });
    for (const z of [-30, -4, 14]) b.cable(m, [-6.4, 39.6, z], [-6.4, 29.8 - (z + 36) * 0.38 + 8, z], { r: 0.09, sag: 0, bare: 'ab', hold: false, coat: bears.rope });
    k.sail(m, [-1.2, Y + 4.6, -25], [5.6, Y + 4.6, -25], [-1.2, Y + 3.4, -17], [5.6, Y + 3.4, -17]);
    c.lamp(m, r, 5.6, Y, -17, { kind: 'post', h: 2.6, color: k.hue.glow, reach: 11, power: 1.8 });
    m.zone('shelter', 2, Y, -21, 7, 4, 8);
    m.lamp(4, 9, 4, 0xe0e8f0, 26, 0.7);
  },
};
export default shapes;
