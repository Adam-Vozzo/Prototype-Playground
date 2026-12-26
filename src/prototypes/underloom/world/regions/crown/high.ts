/** Scenery of the Crown on what is left of the roof: the Eaves, the Kite Loft, the Slate Field, the Roost and the Sword-Arm. */
import type { Shapes } from '../../types';
import { b, beam, bears, c, chance, copper, dark, deck, deco, duck, flight, iron, k, knee, lead, mixP, pitch, porch, ring, rod, shade, slab, slates, timber, turned, wall, type Coat, type P } from './roof';

const W = Math.PI / 2;

const shapes: Shapes = {
  /*
   * 36 x 36 x 44. In from the Crown Stair at the south-east. A parapet walk to the west, slates up to a ledge at y 16, a stair along the mill's gable to
   * the loft at y 30. The gutter at y 10 takes the rain off the slates and over the parapet, and you with it.
   */
  eaves(m, r) {
    porch(m, r, 'kr-stair', { side: 1.4 });
    porch(m, r, 'kr-4', { side: 1.4, hood: false, high: 0.5 });
    porch(m, r, 'kr-2', { side: 1.4 });
    porch(m, r, 'kr-1', { side: 1.4, coat: wall });
    slab(m, -18, 13, 18, 22, 0, lead, { open: 'swe' });
    // The slates, whole in the west; in the east a rafter here and there.
    pitch(m, [-5, -0.12, 13.2], [-5, 16, -9.6], 26);
    for (let i = 0; i < 4; i++) beam(m, [10 + i * 2.4, -0.1, 13.2], [10 + i * 2.4, 15.6, -9.6], 0.4, 0.5, { ...timber, cell: 4 });
    for (const t of [0.25, 0.5, 0.75]) beam(m, [-18, 16 * t - 0.7, 13.2 - 22.8 * t], [18, 16 * t - 0.7, 13.2 - 22.8 * t], 0.4, 0.5, { ...timber, cell: 4 });
    // The ledge at its top, and the mill's own gable behind.
    slab(m, -18, -13.4, 18, -9.4, 16, lead, { open: 'ew' });
    m.box(3, 0, -21.7, 30, 29, 0.6, wall);
    flight(m, [13.4, 16, -11.2], [13.4, 19.4, -16.38], 2.4, duck, 'l');
    deck(m, 11.62, -21.3, 17.6, -16.4, 19.4);
    flight(m, [11.6, 19.4, -20], [-4.18, 30, -20], 2.6, duck, 'r');
    deck(m, -18, -21.86, -4.2, -17.8, 30);
    for (const x of [-16.6, -12, -6]) knee(m, x, 29.38, -21.36, 3, 5);
    // The gutter over the walk.
    k.gutter(m, [-14.7, 10, -0.4], [-14.7, 10, 16.6], 2.4, { brackets: 4 });
    b.trestle(m, -14.7, 0, 12.4, 2.4, 2, 9.4, { b: bears });
    slab(m, -18, 16.4, -11, 22, 10, duck, { open: 'sw' });
    for (const x of [-17.4, -11.6]) m.box(x, 0, 17.2, 0.5, 9.4, 0.5, timber, 'tb');
    rod(m, r, 5, 16, -10.4, 9);
    k.stackpots(m, -8, 7, 1, 5, { deep: 4 });
    // A lit window in the slates, a sail somebody stretched to keep dry under while they decided, and what they put down.
    k.dormer(m, r, 1, 5.7, 5.2, 3, { deep: 6 });
    k.sail(m, [8.6, 3.6, 21.4], [3.4, 3.6, 21.4], [8.6, 2.7, 16.6], [3.4, 2.7, 16.6]);
    for (const [x, y, z] of [[8.6, 3.6, 21.4], [3.4, 3.6, 21.4], [8.6, 2.7, 16.6], [3.4, 2.7, 16.6]] as const) m.bar([x, 0, z], [x, y + 0.06, z], 0.08, { ...timber, cell: 99 }, 5);
    m.zone('shelter', 6, 0, 19, 5.2, 3, 4.8);
    k.nook(m, r, 5.4, 0, 20, 'rope', { yaw: 0.4 });
    k.nook(m, r, -7, 0, 20, 'slater', { yaw: 2.6 });
    c.rubble(m, 12, 0, 14.6, 2, { ...slates, cell: 99 }, { n: 9, big: 0.5 });
    // The parapet, where it has not gone over.
    for (const [x, w] of [[-6.4, 8.4], [2.4, 7]] as const) m.box(x, 0, 21.7, w, 0.9, 0.5, { ...wall, cell: 3 }, 'b', { ...lead, cell: 3 });
    b.cable(m, [16.5, 7.2, 18], [5, 24.4, -10.4], { r: 0.05, sag: 0.4, bare: 'ab', hold: false, coat: bears.rope });
    r.mark('rod', 16.5, 7.4, 18);
    m.bar([16.5, 0, 18], [16.5, 7.4, 18], 0.09, copper, 6);
    r.mark('page', 16.4, 0.1, 15);
    r.mark('kite', -4, 24, 4);
    for (const p of [[6, 22, -4], [-12, 18, 8]]) r.mark('den', p[0], p[1], p[2]);
    m.lamp(0, 8, 16, 0xe0e8f0, 22, 0.7);
  },

  /* 20 x 12 x 20. A hut: stove, bed, a wall of names, a window; and up under the roof a shelf that Pim got on to. */
  loft(m, r) {
    r.floor(duck);
    const boards: Coat = { ...timber, tint: 0xc0b098, cell: 3 };
    for (const s of ['n', 's', 'e'] as const) r.wall(s, boards, { reveal: duck });
    r.ceiling({ ...dark, cell: 3 });
    r.outlook();
    // The west wall, with a hole in it the size of a tea table, and three bars.
    m.box(-9.7, 0, 0, 0.6, 1.3, 18.8, boards);
    m.box(-9.7, 3.4, 0, 0.6, 8, 18.8, boards);
    for (const s of [-1, 1]) m.box(-9.7, 1.3, s * 5.4, 0.6, 2.1, 8, boards);
    m.box(-9.34, 1.2, 0, 0.4, 0.13, 3.2, { ...duck, cell: 3 });
    for (const z of [-0.7, 0, 0.7]) m.bar([-9.7, 1.3, z], [-9.7, 3.4, z], 0.05, iron, 5);
    m.lamp(-8, 2.6, 0, 0xe8eef4, 10, 1.3);
    r.halo(-9.3, 2.35, 0, 0xe4ecf4, 2.6, 0.3);
    // The ties of the roof over it, for things to hang from.
    for (const z of [-5, 1, 7]) beam(m, [-9.4, 8.2, z], [9.4, 8.2, z], 0.4, 0.5, { ...timber, cell: 4 });
    for (const [x, z] of [[-9, -5], [9, -5], [-9, 7], [9, 7]] as const) beam(m, [x, 6, z], [x * 0.84, 8, z], 0.24, 0.24, deco(dark));
    r.mark('bed', -6.4, 0, -5.6, W);
    turned(m, 6.4, 0, 2.4, [[0, 0.9], [0.3, 1], [1.8, 1], [2, 0.5], [2.1, 0.22], [11.2, 0.22]], 10, { ...iron, tint: 0x6a6460 });
    m.lamp(5, 1.4, 2.4, 0xffa860, 11, 2);
    r.halo(5.4, 1, 2.4, 0xffa050, 1.6, 0.6, 0.2);
    m.quad([5.38, 0.5, 2], [5.38, 0.5, 2.8], [5.38, 1.2, 2.8], [5.38, 1.2, 2], deco({ tint: 0xffb060, glow: 1, double: true }));
    m.zone('trigger', 5, 0, 2.4, 5, 2.6, 5, { id: 'warm' });
    c.lamp(m, r, -3, 11.4, 1, { drop: 5.4, color: k.hue.glow, reach: 13, power: 1.8 });
    // Pim's shelf, and the ladder to it.
    deck(m, 3.6, -9.4, 9.4, -4.4, 3.4);
    for (const x of [4, 9]) m.box(x, 0, -4.8, 0.3, 2.8, 0.3, timber, 'tb');
    flight(m, [0.1, 0, -7.6], [3.58, 3.4, -7.6], 1.8);
    r.mark('pim', 7, 3.4, -7, -W);
    r.mark('names', -1, 2, -9.3);
    // Four hundred names in twenty rows, and a line through all of them but thirty-one. Pim's is the one at the end, on a slant.
    m.box(-2, 0.6, -9.3, 10, 6.4, 0.16, { ...timber, tint: 0xd8ccb4, cell: 3 });
    const q = chance(m, 4, 0, 4, 400);
    for (let i = 0; i < 400; i++) {
      const x = -6.6 + (i % 20) * 0.47,
        y = 6.6 - Math.floor(i / 20) * 0.29,
        w = 0.2 + q() * 0.16,
        z = -9.205;
      m.quad([x, y, z], [x + w, y + (q() - 0.5) * 0.04, z], [x + w, y + 0.09, z], [x, y + 0.09, z], deco({ tint: [0x3a3230, 0x4a3a34, 0x2c3440][i % 3], cell: 99 }));
      if (i % 13 !== 6) m.quad([x - 0.05, y + 0.03, z + 0.01], [x + w + 0.05, y + 0.045, z + 0.01], [x + w + 0.05, y + 0.07, z + 0.01], [x - 0.05, y + 0.055, z + 0.01], deco({ tint: 0xa84030, cell: 99 }));
    }
    m.quad([2.5, 0.72, -9.2], [2.84, 0.8, -9.2], [2.82, 0.92, -9.2], [2.48, 0.84, -9.2], deco({ tint: 0xb06a20, cell: 99 }));
    // What riggers leave in a hut.
    k.nook(m, r, -7, 0, 6.6, 'rope', { s: 2.6, yaw: Math.PI / 2 });
    c.clutter(m, 8, 0, 4.8, 0.4, ['bucket', 'crate', 'sack'], { n: 3 });
    m.box(0.4, 0, 3.4, 2.2, 0.8, 1.1, { ...duck, cell: 3 }, 'b');
    for (const [x, z, s] of [[-1.2, 3.2, 0.5], [0.2, 4.7, 0.46], [2, 3.6, 0.5]] as const) turned(m, x, 0, z, [[0, s * 0.5], [s, s * 0.6]], 7, { ...duck, cell: 99 });
    m.box(4.6, 5, 9.2, 5, 0.12, 0.5, { ...duck, cell: 3 });
    for (let i = 0; i < 5; i++) {
      // Oilskins, on pegs, still in the shape of whoever they were.
      const x = 6 + i * 0.7;
      if (x < 9) m.quad([x - 0.24, 3.4, 9.3], [x + 0.24, 3.4, 9.3], [x + 0.34, 1.9, 9.1], [x - 0.34, 1.9, 9.1], deco({ tex: 'stormcloth', tint: [0xc8a050, 0x8a9a90, 0xb89048, 0x7a8890][i % 4], cell: 2, double: true }));
    }
    r.mark('lint', 8.4, 0, 7.8);
    r.mark('window', -9.4, 2, 0);
  },

  /*
   * 56 x 28 x 72. The end of the great pitch, coming down to a flat of lead with a break in it. West door, south door: both on the lead. The Kites
   * lie where the slates are darkest.
   */
  field(m, r) {
    porch(m, r, 'kr-8', { side: 1.4 });
    porch(m, r, 'kr-9', { side: 1.4 });
    const top = 16.6,
      X = -7;
    // North of z -12 a pitch each way from the ridge; south of that the hip, down to the lead at z 14.
    const east = (x: number) => top - 0.289 * (x - X),
      west = (x: number) => top - 0.289 * (X - x),
      s: Coat = { ...slates, cell: 3 };
    m.quad([X, top, -12], [28, east(28), -12], [28, east(28), -36], [X, top, -36], s);
    m.quad([-28, west(-28), -12], [X, top, -12], [X, top, -36], [-28, west(-28), -36], s);
    m.quad([-28, 0, 14], [28, 0, 14], [X, top, -12], [X, top, -12], s);
    m.tri([28, 0, 14], [28, east(28), -12], [X, top, -12], s);
    m.tri([-28, west(-28), -12], [-28, 0, 14], [X, top, -12], s);
    k.ridge(m, [X, top + 0.2, -35.8], [X, top + 0.2, -12], 0.8);
    // The lead: whole in the west, then the break, then the piece before the Roost's door.
    slab(m, -28, 14, 1, 36, 0, lead, { open: 'nsw' });
    slab(m, 9.2, 24, 28, 36, 0, lead, { open: 'se' });
    slab(m, -4, 17, 1, 24, 2.4, lead);
    ring(r, 5, 8.6, 27);
    beam(m, [-2, 9, 20], [12, 9, 32], 0.5, 0.5, timber);
    m.box(-2, 0, 20, 0.6, 9, 0.6, timber, 'b');
    m.box(12, 0, 32, 0.6, 9, 0.6, timber, 'b');
    k.stackpots(m, 12, 6, 0, 6, { deep: 6 });
    k.stackpots(m, -20, 9.6, -16, 5, { deep: 4, pots: 4 });
    k.nook(m, r, -24, 0, 32, 'slater', { yaw: 0.7 });
    k.nook(m, r, 24, 0, 33, 'bell', { yaw: 2.4 });
    c.rubble(m, -4, 0, 30, 2.6, { ...slates, cell: 99 }, { n: 11, big: 0.6 });
    // The room under this one had a skylight, and has it still.
    k.skylight(m, r, -14, 0.06, 30, 4, 4, { gone: 0 });
    m.lamp(-14, 1.6, 30, 0xffe0a0, 9, 0.9);
    r.halo(-14, 0.5, 30, 0xffe0a0, 3, 0.28);
    // Where the small one was put.
    k.nest(m, 20, 8.55, -25, 4.2, { h: 0.6 });
    k.dormer(m, r, -19, 5.4, 6.4, 3, { lit: false });
    rod(m, r, X, top, -20, 8);
    for (const [x, y, z, yaw] of [[-14, 5.6, 5.4, 0.3], [4, 7.2, 2.6, 2.4], [-22, 0.1, 26, 1], [16, 9.6, -20, 4]] as const) r.mark('kite', x, y, z, yaw);
    r.mark('chick', 20, 9.2, -25);
    r.mark('lint', 24, east(24) + 0.1, -30);
    m.lamp(0, 14, 20, 0xe0e8f0, 34, 0.6);
  },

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
