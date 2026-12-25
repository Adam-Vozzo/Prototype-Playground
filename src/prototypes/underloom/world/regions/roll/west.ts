/** The west end of the Roll, where the last sheet comes in from the linen store: between its two layers, the galleries eaten in the lowest turns, the press. */
import type { Shape } from '../../types';
import { beam, bite, c, chance, drape, flight, iron, k, mix, oak, put, slab, tube, type Coat, type P } from './wound';

const front: Coat = { ...k.wall, foot: 0 },
  back: Coat = { ...k.wall, tex: 'clothback', tint: k.hue.back, foot: 0 };

export const west: Record<string, Shape> = {
  /**
   * 64 x 32 x 24, between the two layers of one sheet. In at the west, y 26. A long platform at y 14 with the Post coming up through it, on the left the
   * crowd, on the right their backs. Out at its east end to the ballroom; down the open stair on the south side, y 0, to the galleries.
   */
  outer(m, r) {
    r.daylight();
    r.outlook();
    const deck = 14,
      lean = (y: number) => 11.3 - Math.max(0, y - 15) ** 1.5 * 0.14,
      ys = [0, 3, 8, 14, 18, 22, 26, 29, 32];
    r.walls({ ...k.edge, foot: 0 }, { reveal: k.edge });
    r.floor({ ...k.floor, cell: 4 });
    // The two layers. They come together overhead, all but a hand's breadth of sky; at the west end, where the shelves hold them, only at the very top.
    const door = r.doors['ro-1'].at,
      xs = [-31.4, -24, -17, -10, -3, 4, 11, 18, 24, door[0] - 1.3, door[0] + 1.3, 31.4].sort((p, q) => p - q),
      z = (x: number, y: number) => mix(11.36, lean(y), Math.max(0, Math.min(1, (x + 25) / 14))),
      TOP = 31.7;
    for (const s of [-1, 1]) {
      const coat = { ...(s > 0 ? back : front), cell: 4 },
        put4 = (p: P, q: P, u: P, v: P) => (s > 0 ? m.quad(q, p, v, u, coat) : m.quad(p, q, u, v, coat));
      for (let i = 1; i < xs.length; i++) {
        const [x0, x1] = [xs[i - 1], xs[i]],
          way = s > 0 && x0 > door[0] - 1.4 && x1 < door[0] + 1.4;
        for (let j = 1; j < ys.length; j++) {
          let a = ys[j - 1];
          const b = Math.min(TOP, ys[j]);
          if (way && b <= 3) continue;
          if (way) a = Math.max(3, a);
          put4([x0, a, s * z(x0, a)], [x1, a, s * z(x1, a)], [x1, b, s * z(x1, b)], [x0, b, s * z(x0, b)]);
        }
        const e = 1.5;
        if (z(x0, TOP) > e + 0.1) put4([x0, TOP, s * z(x0, TOP)], [x1, TOP, s * z(x1, TOP)], [x1, TOP, s * e], [x0, TOP, s * e]);
      }
    }
    // The platform. A stair well on the south side as far as the Post.
    slab(m, -31.4, -11.4, 6, 3.6, deck, 1.3, { open: 'nwe' });
    slab(m, 6, -11.4, 31.4, 11.4, deck, 1.3, { open: 'nse' });
    slab(m, -31.4, 3.6, -25, 11.4, deck, 1.3, { open: 'nsw' });
    // Pins as thick as masts through both layers, and the platform lies on them.
    for (const x of [-28, -19, -10, -1, 8.6, 24]) {
      tube(m, [[x, deck - 1.75, -11.8], [x, deck - 1.75, 11.8]], 0.42, { tex: 'reediron', tint: 0xf0e8d8, solid: 'metal', cell: 4 }, { n: 8 });
      if (x < 8) m.lathe(x, deck - 1.75 - 0.9, 10.9, [[0, 0.4], [0.3, 0.9], [0.9, 1.1], [1.5, 0.9], [1.8, 0.4]], 10, { tint: 0xe8dccc, solid: 'glass', cell: 99 });
    }
    // In at the top, and down to it.
    slab(m, -31.4, -11.4, -26.6, -4, 26, 1.2, { open: 'nw' });
    flight(m, [-6.6, deck, -7.7], [-26.6, 26, -7.7], 4.4);
    for (const x of [-30.4, -27.6]) m.box(x, deck, -4.8, 0.7, 10.8, 0.7, oak);
    // Down through the well.
    flight(m, [-18.6, 0, 7.6], [6, deck, 7.6], 4.6);
    c.railing(m, [[-25, deck, 3.5], [6, deck, 3.5], [6, deck, 5]], { style: 'cord', h: 1.1 });
    for (const [x, y, z, s] of [[-24, deck, 1.6, 2.4], [2.6, deck, 1.4, 2.4], [26, deck, 8.6, 2.4], [-27.4, 26, -4.7, 2], [-27, 0, 8.4, 2.4], [22, 0, 8.6, 2.4], [10, 0, -9.4, 2.4], [-14, 0, -8, 2.4]] as const) k.candelabra(m, r, x, y, z, s, { reach: 15, power: 2.1 });
    // The crowd, on the platform of the picture. `row` is where they stand; `yaw` looks into the room.
    for (let i = 0; i < 9; i++) r.mark('crowd', -3 + i * 1.9 + (i % 3) * 0.5, deck, -11.1, 0);
    put(r, 'ro-page-outer', 3, deck, -9.6);
    // What people take to a station.
    for (const [x, z, w] of [[-13, -9.8, 1.1], [-11.6, -10.2, 0.8], [11.4, 9.8, 1.2], [20.6, -9.8, 0.9]] as const) k.cushion(m, x, deck, z, w, { yaw: x });
    k.nook(m, r, 13, deck, -8.6, 'frames', { yaw: 0.2, s: 1.4 });
    r.mark('bench', -2, deck, -9.8);
    for (const [x, y, z] of [[-14, deck, -2], [26, deck, 0], [4, 0, -4]]) r.mark('rubbing', x, y, z);
    m.zone('shelter', 0, 0, -4, 60, 11, 14);
  },

  /**
   * 60 x 28 x 28, the lowest turns, where the weight is. A shelf along the north side at y 16 and terraces down round the east end; a ledge to the press at
   * y 14 with nothing between. In from the lake at the south, y 0.
   */
  galleries(m, r) {
    r.walls({ ...k.edge, foot: 0.2 }, { reveal: k.edge });
    r.floor({ ...k.floor, cell: 4 });
    r.ceiling({ ...k.edge, foot: 0 });
    // The shelf, and what it lies on: turn on turn, as the banks of a river are.
    slab(m, -29.4, -13.4, 14, -10.2, 16, 16, { open: 'nwe' });
    slab(m, 14, -13.4, 29.4, -4, 16, 16, { open: 'ne' });
    // What is left of the layer that went across: a tongue, long enough to run along.
    slab(m, -29.4, -10.2, -22.6, -8.6, 16, 1.6, { open: 'nw' });
    // Down the east end and along the south, a turn at a time.
    let y = 16;
for (const [x0, z0, x1, z1, open] of [[19, -4, 29.4, 0, 'ne'], [19, 0, 29.4, 4, 'ne'], [19, 4, 29.4, 8, 'ne'], [19, 8, 29.4, 13.4, 'nes'], [15.5, 6.5, 19, 13.4, 'es'], [12, 6.5, 15.5, 13.4, 'es'], [8.5, 6.5, 12, 13.4, 'es'], [5, 6.5, 8.5, 13.4, 'es'], [1.5, 6.5, 5, 13.4, 'es']] as const) (y -= 1.6), slab(m, x0, z0, x1, z1, y, y, { open });
    // The way to the press: a ledge, on the far side of a bite.
    slab(m, -29.4, -3, -22.6, 13.4, 14, 14, { open: 'ws' });
    for (const [x, yy, z, s] of [[-20, 16, -12.4, 1.8], [2, 16, -12.4, 1.8], [22, 16, -8, 2.2], [-28.4, 14, 7, 2.2], [-8, 0, 11, 2.4], [4, 0, -8, 2.4], [-18, 0, -7, 2.4]] as const) k.candelabra(m, r, x, yy, z, s, { reach: 14, power: 2 });
    // Eaten: in at one turn, out at another. It is particular about where.
    const q = chance(m, 4, 4, 4, 19);
    for (let i = 0; i < 9; i++) bite(m, -27 + i * 5.4 + q() * 2, 17.6 + q() * 7, -13.34, 0, 0.5 + q() * 1.3);
    for (let i = 0; i < 9; i++) bite(m, -20 + i * 4.2 + q() * 2, 2 + q() * 11, -10.14, 0, 0.5 + q() * 1.5);
    for (let i = 0; i < 6; i++) bite(m, 29.34, 18 + q() * 6, -10 + i * 4 + q() * 2, -Math.PI / 2, 0.5 + q() * 1.2);
    for (let i = 0; i < 6; i++) bite(m, -8 + i * 4.4 + q() * 2, 7 + q() * 15, 13.34, Math.PI, 0.6 + q() * 1.4);
    for (let i = 0; i < 4; i++) bite(m, -22.54, 2.4 + q() * 9, 0 + i * 3.4, Math.PI / 2, 0.5 + q() * 1.1);
    for (const x of [-18, -7, 4]) drape(m, r, 'n', x, 25, 6, 6.6);
    k.nook(m, r, 24, 16, -11.4, 'frames', { yaw: -0.3, s: 1.6 });
    k.nook(m, r, -13, 0, 11, 'mender', { yaw: 2.8 });
    k.nook(m, r, -26, 14, 11, 'cushions');
    put(r, 'ro-lint-1', 27, 16, -12);
    for (const [x, yy, z] of [[4, 0, 2], [-12, 0, -6], [26, 16, -8], [8, 0, 9.6], [-6, 16, -11.8]]) r.mark('bristletail', x, yy, z);
  },

  /**
   * 28 x 24 x 48. The press: cloth goes up through it over rollers, forwards and back. In from the galleries at the north-east, y 0; out to the town at the
   * east, y 18. The south end stands open, for the steam, and there are the Downs.
   */
  presser(m, r) {
    r.daylight();
    r.outlook();
    const open = { x0: -9, x1: 9, y0: 1.2, y1: 20 };
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, { ...k.edge, foot: 0.2 }, { reveal: k.edge, thick: 0.6 });
    r.floor({ ...k.floor, cell: 4 });
    r.ceiling({ ...k.edge, foot: 0 });
    // The open end: a sill to lean on, two iron cheeks.
    m.box(0, 0, 23.7, 18, open.y0, 0.5, { ...iron, cell: 4 });
    for (const s of [-1, 1]) m.box(s * 11.2, 0, 23.36, 4.4, 23.36, 1.2, { ...iron, cell: 4 });
    m.box(0, open.y1, 23.34, 18.1, 3.36, 1.1, { ...iron, cell: 4 });
    beam(m, r, { x0: 10, x1: 13.4 });
    // Three lengths of the cloth, tight between rollers, one over the other's end.
    const belt = (a: P, b: P) => {
      c.ramp(m, a, b, 6.4, 0.3, { ...k.cloth, cell: 3 });
      for (const [p, q] of [[a, 0.9], [b, 0.9]] as [P, number][]) tube(m, [[p[0] - 3.9, p[1] - 0.35 - q, p[2]], [p[0] + 3.9, p[1] - 0.35 - q, p[2]]], q, { ...iron, tint: 0xb8a898, cell: 4 }, { n: 14 });
    };
    belt([-7, 2.1, 17], [-7, 7.4, -15]);
    belt([1.4, 7.4, -15], [1.4, 13, 16]);
    belt([-7, 13, 16], [-7, 18, -2]);
    // On at the bottom, and from each length to the next.
    flight(m, [-7, 0, 22.4], [-7, 2.1, 18], 5, { deep: 0.4 });
    slab(m, -10.6, -20, 5, -15, 7.4, 0.7);
    slab(m, -10.6, 16, 5, 20.4, 13, 0.7);
    slab(m, -10.6, -7, 13.4, -2, 18, 0.7, { open: 'es' });
    slab(m, 7, -2, 13.4, 8, 18, 0.7, { open: 'en' });
    // The frame it all runs in.
    for (const x of [-11.6, 5.8]) {
      for (const z of [-17.4, 18]) m.box(x, 0, z, 1, 23.4, 1.6, { ...iron, cell: 4 });
      for (const yy of [6.3, 11.9, 16.9]) m.box(x, yy, 0.3, 0.6, 0.6, 34, { ...iron, cell: 4 });
    }
    for (const [x, yy, z, s] of [[11, 0, -15, 2.4], [-1.6, 7.4, -19, 2], [-2, 13, 19.4, 2], [11.6, 18, 6.8, 2], [10, 0, 12, 2.4]] as const) k.candelabra(m, r, x, yy, z, s, { reach: 14, power: 1.8 });
    for (const [z, y] of [[14, 12], [4, 12]] as const) drape(m, r, 'e', z, y, 7, 9);
    k.nook(m, r, 10.6, 0, 20, 'mender', { yaw: 3.6 });
    // Where what presses goes up and down: `yaw` along the cloth.
    r.mark('nip', -7, 4.9, 0.6, 0);
    r.mark('nip', 1.4, 10.3, 1.4, 0);
    r.mark('nip', -7, 15.6, 6.6, 0);
    r.mark('steam', 9, 0, 2);
    put(r, 'ro-patch-press', -1.6, 0.2, 2);
    for (const [x, yy, z] of [[8, 0, 16], [9, 0, -6]]) r.mark('bristletail', x, yy, z);
  },
};
