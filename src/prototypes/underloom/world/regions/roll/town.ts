/** The middle of the Roll: a ballroom between two turns, and through under the beam the town as it was one cloth ago. */
import type { Shape } from '../../types';
import { beam, c, flight, k, lining, oak, put, slab, type Coat, drape } from './wound';

const cobble: Coat = { ...k.floor, tint: 0xd8c4b0, cell: 4 };

export const town: Record<string, Shape> = {
  /** 40 x 20 x 44. In at the west, y 0, on to the floor. The beam goes by over the way out, south, at the top of six steps. */
  rubbings(m, r) {
    r.walls({ ...k.edge, foot: 0 }, { reveal: k.edge });
    r.floor({ ...k.floor, cell: 4 });
    r.ceiling({ ...k.edge, foot: 0 });
    lining(m, r, 'n', 46, { ...k.wall, foot: 0, cell: 4 });
    beam(m, r);
    slab(m, -19.4, 15.4, 19.4, 21.4, 2, 2, { open: 'ews' });
    flight(m, [0.3, 0, 13.2], [0.3, 2, 15.4], 9, { carpet: 5, deep: 0.1 });
    for (const [x, y, z] of [[-17.6, 0, -15.6], [17.6, 0, -15.6], [-17.8, 0, 12], [17.8, 0, 12], [-8, 2, 19.6], [8.6, 2, 19.6]] as const) k.candelabra(m, r, x, y, z, 2.6, { reach: 14, power: 1.9 });
    for (const z of [-9, 5]) k.candelabra(m, r, 0, 19.4, z, 4, { hang: 6, arms: 9, reach: 22, power: 2.4 });
    for (const s of ['e', 'w'] as const) for (const z of s === 'w' ? [-10, 8] : [-12, -3, 6]) drape(m, r, s, z, 13, 7, 9.6);
    // Chairs would be too much to ask: cushions, along the sides, for whoever is sitting this one out.
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.cushion(m, s * 16.6, 0, -11 + i * 4.2 + (s < 0 && i === 2 ? 2 : 0), 1.1 + (i % 3) * 0.25, { yaw: i * 1.3, tint: [0xf6e2c8, 0xb8c89a, 0xe0c090][i % 3] });
    for (const s of [-1, 1]) k.cord(m, [s * 18.4, 17, -17], [s * 18.4, 17, 12], { sag: 2.4, r: 0.1 });
    // The set: two lines of six, facing, from the band's end down to the steps.
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) r.mark('place', s * 3.4, 0, -11 + i * 4, s * -0.85);
    r.mark('band', 0, 0, -17, 0);
    put(r, 'ro-notion-partner', 0, 0.2, -14.4);
    for (const [x, z] of [[-14, -8], [14, -8], [-14, 6], [14, 6], [-10, 0], [10, 0]]) r.mark('rubbing', x, 0, z);
  },

  /**
   * 72 x 36 x 48. The town, in thread. In a picture like this what is further off is higher up, so its streets climb: the square at y 0, then roofs and rows up
   * the east end to y 20, and along the top of the beam to Oakum's, y 24, where the stove is sewn on.
   */
  before(m, r) {
    r.daylight();
    r.outlook();
    r.walls({ ...k.edge, foot: 0 }, { reveal: k.edge });
    r.floor(cobble);
    r.ceiling({ ...k.edge, foot: 0 });
    beam(m, r);
    lining(m, r, 's', 42.5, { ...k.wall, foot: 0, cell: 4 }, { holes: [{ x0: -24, x1: -13, y0: 2, y1: 12 }] });
    // Rows of the picture, each a street behind the last.
    slab(m, 13, -11, 35.4, 14, 5, 5, { open: 'e', top: cobble });
    slab(m, 18, -11, 35.4, 12, 10, 5, { open: 'eb', top: cobble });
    slab(m, 23, -12, 35.4, 10, 15, 5, { open: 'eb', top: cobble });
    slab(m, 28, -23, 35.4, 8, 20.4, 5.4, { open: 'enb', top: cobble });
    flight(m, [6.4, 0, 9], [13, 5, 9], 4, { carpet: 2 });
    for (const [x, y, s] of [[16, 5, -1], [21, 10, 1], [26, 15, -1]] as const) {
      const up = y === 15 ? 5.4 : 5;
      flight(m, [x, y, -s * 5.4], [x, y + up, s * 3], 3.4, { carpet: 2 });
      slab(m, x - 1.7, Math.min(s * 3, s * 6), x + 2, Math.max(s * 3, s * 6), y + up, 0.8, { open: 'e', top: cobble });
    }
    // Along the beam, and up to her door.
    slab(m, -4, -23.4, 28, -17.4, 20.55, 0.5, { open: 'n', top: { ...oak, tint: 0xc8a884 } });
    flight(m, [15.4, 20.55, -20.4], [9.6, 24, -20.4], 5, { carpet: 2.4 });
    slab(m, -1, -23.4, 9.6, -17.4, 24, 0.9, { open: 'n' });
    // The Three's tray, where it stands in the real one, with somebody's front behind it.
    m.box(10.4, 0, 12.6, 0.6, 5, 5, { ...k.wall });
    r.mark('stall', 7.8, 0, 11.65, -Math.PI / 2);
    r.mark('bed', -30, 0, 15, Math.PI / 2);
    m.zone('shelter', -30, 0, 15, 8, 5, 8);
    put(r, 'ro-page-before', -3, 0, 16.8);
    for (const [x, y, z, s] of [[-32, 0, -8, 3], [-12, 0, -8, 3], [4, 0, -8, 3], [-32, 0, 10, 3], [-6, 0, 18, 3], [16, 5, 12.6, 2.4], [20, 10, 10.4, 2.4], [26, 15, 8.6, 2.4], [33, 20.4, -4, 2.6], [0.6, 24, -18.6, 2.2], [-2.6, 20.55, -18.4, 2]] as const) k.candelabra(m, r, x, y, z, s, { reach: 17, power: 2.1 });
    k.nook(m, r, -29, 0, 9.6, 'cushions', { yaw: 1.2 });
    k.nook(m, r, -33, 0, 17, 'mender', { yaw: 2.4 });
    k.nook(m, r, -18, 0, -12, 'frames', { yaw: 0.2 });
    k.nook(m, r, 32, 5, 10.4, 'cushions');
    k.nook(m, r, 24.4, 10, 9.6, 'mender', { yaw: 2.8 });
    k.nook(m, r, 5, 24, -21.6, 'mender', { yaw: 0.4 });
    for (const [a, b, y] of [[-20, -2, 13], [-2, 12, 14]] as const) k.cord(m, [a, y, -8], [b, y, -8], { sag: 1.6, r: 0.08, tassels: false });
    k.candelabra(m, r, -12, 35.4, 0, 5, { hang: 13, arms: 11, reach: 30, power: 2.4 });
    for (const [x, y, z] of [[-20, 0, 4], [-8, 0, 10], [2, 0, 0], [22, 10, 8], [30, 20.4, 2]]) r.mark('rubbing', x, y, z);
    void c;
  },
};
