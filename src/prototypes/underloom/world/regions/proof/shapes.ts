/** Scenery of the proof region. Plain on purpose: read it to see how a shape is written, not how a room should look. */
import type { Coat, P } from '../../../areas/mason';
import { Hollow, bent, curve, oval, vault } from '../../hollow';
import type { Shapes } from '../../types';

const wall: Coat = { tex: 'plaster', tint: 0xb8ab90, foot: 0.5 },
  slab: Coat = { tex: 'slab', tint: 0x9a9080 },
  wood: Coat = { tex: 'plank', tint: 0x9a7a54 };

const shapes: Shapes = {
  porch(m, r) {
    r.floor(slab);
    r.walls(wall, { reveal: slab });
    r.ceiling(wall);
    // A step up to the bed, and a lamp over it.
    m.box(-4.6, 0, 0, 4.4, 0.24, 6, wood);
    m.lamp(-3, 4.6, 0, 0xffd09a, 11, 1.1);
    r.halo(-3, 4.6, 0, 0xffd09a, 1.6);
    m.lamp(4, 4.8, 2.5, 0xffd09a, 9, 0.9);
    r.mark('bed', -5, 0.24, 0, Math.PI / 2);
    r.mark('lint', 1, 0, -3);
  },
  gallery(m, r) {
    r.floor(slab);
    r.walls(wall, { reveal: slab });
    r.ceiling(wall);
    for (const x of [-7, 0, 7]) {
      m.lamp(x, 6, 0, 0xffe0b0, 11, 1);
      r.halo(x, 6, 0, 0xffe0b0, 1.4);
    }
    // Something to jump on and something to hide behind.
    m.box(8, 0, -3, 2.2, 0.9, 2.2, wood);
    m.box(9, 0, 3.6, 1.6, 1.8, 1.6, wood);
    r.mark('den', 9.6, 0, -4.4, -Math.PI / 2);
    r.mark('crumbs', 4, 0, 3);
    r.mark('crumbs', -4, 0, -3);
  },
  yard(m, r) {
    r.floor({ tex: 'earth', tint: 0x8f8a62 });
    r.walls(wall, { to: 9, reveal: slab });
    // A rim round the hole, low enough to step over.
    const hole = r.doors['proof-drop'].at;
    for (const [x, z, w, d] of [[0, -1.8, 4.2, 0.5], [0, 1.8, 4.2, 0.5], [-1.85, 0, 0.5, 3.1], [1.85, 0, 0.5, 3.1]]) m.box(hole[0] + x, 0, hole[2] + z, w, 0.35, d, slab);
    // One corner under a roof, to be out of the Beat in.
    m.box(-13, 4, -13, 8, 0.4, 8, wood);
    for (const [x, z] of [[-9.6, -9.6], [-16.2, -9.6], [-9.6, -16.2]]) m.box(x, 0, z, 0.5, 4, 0.5, wood);
    // Up to look over the wall.
    for (let i = 0; i < 6; i++) m.box(12, 0, -14 + i * 1.6, 3, 0.9 * (6 - i), 1.6, slab);
    r.water(-11, 0.1, 10, 8, 8, 1.6);
    r.mark('nibs', 6, 0, 6);
    r.mark('nibs', 9, 0, 2);
    r.mark('perch', -13, 4.4, -10);
    r.mark('perch', 12, 5.4, -14);
    r.mark('crate', 4, 0, -10);
  },
  well(m, r) {
    r.floor({ tex: 'earth', tint: 0x6f6a52 });
    r.walls(wall, { reveal: slab });
    r.ceiling(wall);
    m.lamp(0, 5, -9, 0xffb070, 12, 0.9);
    m.lamp(0, 4, 9, 0xffd09a, 12, 0.9);
    m.box(-4, 0, -4, 3, 2.2, 3, slab);
    r.mark('den', 3.5, 0, -11);
    r.mark('key', -4, 2.2, -4);
  },
  stairs(m, r) {
    r.floor(slab);
    r.walls(wall, { reveal: slab });
    r.ceiling(wall);
    // Round the walls to the latch, twelve metres up, on the north side.
    const top = r.doors['proof-latch'].at;
    const flights: [number, number, number, number][] = [
      [4.2, 4.2, 0, -1],
      [4.2, -4.2, -1, 0],
      [-4.2, -4.2, 0, 1],
      [-4.2, 4.2, 1, 0],
    ];
    let y = 0;
    const rise = 0.4;
    for (let turn = 0; y < top[1] - 0.05 && turn < 12; turn++) {
      const [x, z, dx, dz] = flights[turn % 4];
      for (let i = 0; i < 8 && y < top[1] - 0.05; i++) {
        y = Math.min(top[1], y + rise);
        m.box(x + dx * i * 1.05, y - 0.4, z + dz * i * 1.05, 2.2, 0.4, 2.2, i ? wood : slab);
      }
    }
    // The landing in front of the door.
    m.box(0, top[1] - 0.4, -4.6, 10.6, 0.4, 2, slab);
    m.lamp(0, 4, 0, 0xffd09a, 12, 1);
    m.lamp(0, 14, 0, 0xffd09a, 12, 1);
    r.halo(0, 4, 0, 0xffd09a, 1.6);
    r.halo(0, 14, 0, 0xffd09a, 1.6);
  },
  loft(m, r) {
    r.floor(wood);
    r.walls(wall, { reveal: slab });
    r.ceiling(wall);
    m.lamp(0, 7, 0, 0xffd09a, 16, 1.2);
    r.halo(0, 7, 0, 0xffd09a, 2);
    r.mark('bell', 5, 0, 5);
  },
  vault(m, r) {
    r.floor(slab);
    // It has been waiting for the bell. This is asked in the worker, and the answer is baked in.
    const rung = r.flag('#proof-bell');
    r.walls({ ...wall, tint: 0x8f8aa0 }, { reveal: slab });
    r.ceiling({ ...wall, tint: 0x8f8aa0 });
    m.lamp(0, 4.6, 0, rung ? 0xffc070 : 0xc0b0ff, 10, 1.2);
    if (rung) r.halo(0, 4.6, 0, 0xffc070, 1.6);
    m.box(0, 0, -2, 1.6, 0.8, 1.6, slab);
    r.mark('patch', 0, 0.8, -2);
  },
  /**
   * The example for world/hollow.ts. One cave, bent like a bean, whose floor falls towards the south; a tower over its middle; a leaning rock
   * left standing in it, with a tunnel through its foot; and a way that climbs round the rock to a door fourteen metres up.
   */
  hollow(m, r) {
    const h = new Hollow(m, r, { wall, floor: slab, roof: wall }),
      [x, z] = [3, 3];
    h.space({
      line: curve([[-17, -13], [-4, -15], [10, -13], [19, -6], [18.5, 7], [12, 15], [2, 11], [-8, 15.5], [-18, 11], [-15, -1]]),
      wall: [[0.6, 0], [0, 1.4], [0.2, 4], [1.6, 7]],
      roof: (_x, _z, d) => 5.4 + vault(d - 0.8, 9, 5),
    });
    h.space({ line: oval(x + 2, z, 13, 10.5, 0.4), wall: [[2, 6], [0, 10], [0.6, 18], [3, 22]], roof: (_x, _z, d) => 19 + vault(d - 2, 8, 9), bulge: (s, _y, long) => 0.35 * Math.cos((s / long) * Math.PI * 16) });
    // The rock: it leans out over the way, and is as good as round.
    h.mass({ line: curve([[x - 4, z - 2], [x + 1, z - 4], [x + 4.4, z], [x + 2, z + 4], [x - 3, z + 3]]), from: -0.6, wall: [[-0.6, -0.6], [0, 1], [0.9, 7], [0.2, 13], [1.4, 18]], to: (_x, _z, d) => 16.6 + vault(d, 4, 1.6), coat: { wall: slab } });
    h.way({ path: [[x - 7, 0, z + 1], [x, 0, z], [x + 7, 0, z - 1.5]], wide: 2.6, high: 3.2, section: 'tent' });
    const up: P[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * (-0.02 - (i / 20) * 1.48);
      up.push([x + Math.cos(a) * 6.6, (i / 20) * 14, z + Math.sin(a) * 6.4]);
    }
    h.band({ path: [...up, [16.4, 14, 8]], wide: 3.2, thick: 0.6, coat: wood, side: wood });
    h.mouths();
    h.done();
    for (const [a, b, c, q] of [[-13, 4, -8, 14], [13, 4.6, -7, 14], [-12, 4, 9, 14], [12, 4.4, 9, 13], [x - 8, 14, z, 16], [x + 8, 17, z, 16]]) {
      m.lamp(a, b, c, 0xffd09a, q, 1);
      r.halo(a, b, c, 0xffd09a, 1.6);
    }
  },
  nook(m, r) {
    const h = new Hollow(m, r, { wall, floor: wood, roof: wall });
    h.space({ line: oval(0.8, 0, 5.6, 6.2), floor: 0, roof: (_x, _z, d) => 3 + vault(d, 6, 4.6, true) });
    h.mouths();
    h.done();
    m.lamp(1, 4.4, 0, 0xffd09a, 11, 1.1);
    r.halo(1, 4.4, 0, 0xffd09a, 1.6);
  },
  cellar(m, r) {
    const h = new Hollow(m, r, { wall: slab, floor: slab, roof: wall });
    // The street: tight, wide, tight, and never straight.
    h.way({ path: [[-14, 2, -8], [-9, 1, -4], [-3, 0, -5], [3, 0, 1], [9, 0, 5]], wide: [3.4, 6], high: [4.4, 8], section: ['tent', 'arch'] });
    h.space({ line: bent([[7, 4, 3], [13, -4, 4], [20.5, 2, 3], [20, 13.2, 5], [9, 13, 3]]), floor: 0, wall: [[0, -0.2], [0, 3], [1.2, 6]], roof: (_x, _z, d) => 5.6 + vault(d - 1, 6, 5) });
    h.mouth('proof-back', { to: [-13, 2, -7.6], wide: 3.2, high: 4 });
    h.mouths({ but: ['proof-back'] });
    h.done();
    m.lamp(14, 6, 5, 0xffb070, 15, 1);
    m.lamp(-6, 3.4, -4, 0xffd09a, 13, 1);
    r.halo(14, 6, 5, 0xffb070, 1.6);
  },
};
export default shapes;
