/** The east half, near the beam: the lists, his office, the first cloth of all, and the back stairs home. */
import type { Shape } from '../../types';
import { axis, c, flight, iron, k, oak, put, slab, tau, tube, type Coat, type P, drape, chance } from './wound';

const paper: Coat = { ...k.edge, foot: 0, cell: 3 };

export const heart: Record<string, Shape> = {
  /**
   * 44 x 20 x 24. The edges of ten cloths, one on another, a step each. In at the south, y 0. Up the north side to the west, back along the south side over the
   * way in, and the last of them ends at his door, y 14. On the floor, east, the back stairs.
   */
  names(m, r) {
    r.walls({ ...k.edge, foot: 0 }, { reveal: k.edge });
    r.floor({ ...k.floor, cell: 4 });
    r.ceiling({ ...k.edge, foot: 0 });
    const step = 1.4,
      at: [number, number, number, number][] = [[-4.6, -11.4, 0.4, -4.4], [-9.4, -11.4, -4.6, -4.4], [-14.2, -11.4, -9.4, -4.4], [-21.4, -11.4, -14.2, -4.4], [-21.4, -4.4, -15, 3], [-21.4, 3, -13, 11.4], [-13, 4.4, -5, 11.4], [-5, 4.4, 4, 11.4], [4, 4.4, 13, 11.4], [13, 1.4, 21.4, 11.4]];
    at.forEach(([x0, z0, x1, z1], i) => {
      const top = (i + 1) * step,
        gate = i >= 6;
      slab(m, x0, z0, x1, z1, top, gate ? 1.3 : top, { open: (z0 < -11 ? 'n' : '') + (z1 > 11 ? 's' : '') + (x0 < -21 ? 'w' : '') + (x1 > 21 ? 'e' : ''), side: paper });
      const x = (x0 + x1) / 2;
      if (i < 9) r.mark('cloth', i < 5 ? x : x, top, i < 4 ? -11.2 : i === 4 ? -1 : 11.2, i < 4 ? 0 : i === 4 ? Math.PI / 2 : Math.PI);
    });
    // What the upper ones lie on.
    for (const x of [-9, 6, 17]) for (const z of [5.6, 10.6]) m.lathe(x, 0, z, [[0, 0.8], [0.4, 0.6], [6 + (x + 9) * 0.23, 0.6]], 10, oak);
    r.mark('list-top', 15.6, 17.2, 11.2, Math.PI);
    r.mark('list', 18, 15.6, 11.2, Math.PI);
    r.mark('list-cam', 17.4, 15.9, 6.2, 0);
    put(r, 'ro-page-names', 18, 14, 9.6);
    for (const [x, y, z, s] of [[-18, 5.6, -9.8, 2], [6, 0, -9.8, 2.4], [18, 0, -1, 2.4], [-19.6, 8.4, 9.6, 2], [2, 11.2, 5.4, 1.8], [14.2, 14, 2.6, 2], [-8, 0, 0, 2.4]] as const) k.candelabra(m, r, x, y, z, s, { reach: 14, power: 2 });
    void c, void iron, void tube, void tau;
  },

  /** 20 x 12 x 20. Where the winding was careless there is a hollow, and somebody has put a carpet in it. In at the west, out at the east, a window south. */
  office(m, r) {
    r.daylight();
    r.outlook();
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, { ...k.wall, foot: 0.2 }, { reveal: oak });
    r.floor({ ...k.floor, cell: 3 });
    r.ceiling({ ...k.edge, foot: 0 });
    // The window: the only pane in the Roll, and the first of the Downs outside it.
    for (const s of [-1, 1]) m.box(s * 7.6, 0, 9.7, 4.8, 12, 0.6, { ...k.wall, cell: 3 });
    m.box(0, 0, 9.7, 10.4, 0.7, 0.6, { ...k.wall, cell: 3 });
    m.box(0, 9.6, 9.7, 10.4, 2.4, 0.6, { ...k.wall, cell: 3 });
    for (const x of [-1.75, 1.75]) m.box(x, 0.7, 9.7, 0.2, 8.9, 0.2, { ...oak });
    m.box(0, 5.6, 9.7, 10.4, 0.2, 0.2, { ...oak });
    m.clip(0, 0.7, 9.8, 10.4, 8.9, 0.2, 'glass');
    // Desk and chairs, made to his measure.
    const desk: Coat = { ...oak, tint: 0xf0c89a };
    m.box(1.4, 1.5, -2.6, 2.4, 0.24, 5.2, desk);
    k.candelabra(m, r, 1.8, 1.74, -4.4, 0.9, { arms: 3, reach: 9, power: 1.8 });
    for (const [x, z] of [[0.5, -4.9], [2.3, -4.9], [0.5, -0.3], [2.3, -0.3]]) m.box(x, 0, z, 0.24, 1.5, 0.24, desk);
    m.box(4.4, 0, -2.6, 1.5, 0.95, 1.5, desk);
    m.box(5.1, 0.95, -2.6, 0.2, 2, 1.5, desk);
    // The visitor's, a little to one side, so that he is the first thing you see.
    m.box(-2.4, 0, -0.9, 1.3, 0.8, 1.3, desk);
    m.box(-3, 0.8, -0.9, 0.18, 0.7, 1.3, desk);
    k.cushion(m, -2.35, 0.8, -0.9, 1.1, { h: 0.2 });
    // A coat-stand, for the one coat.
    m.lathe(6.6, 0, -6.4, [[0, 0.5], [0.1, 0.46], [0.16, 0.1], [3.1, 0.07], [3.2, 0.13], [3.3, 0.02]], 8, { ...oak, cell: 99 });
    for (let i = 0; i < 4; i++) m.bar([6.6, 2.7, -6.4], [6.6 + Math.sin(i * 1.57 + 0.5) * 0.5, 3.05, -6.4 + Math.cos(i * 1.57 + 0.5) * 0.5], 0.04, oak, 5);
    // The kettle, on its own small stove by the window.
    m.lathe(6.8, 0, 2.6, [[0, 0.6], [0.1, 0.62], [1.1, 0.55], [1.2, 0.66], [1.24, 0]], 12, { ...iron, cell: 3 });
    m.box(6.24, 0.4, 2.6, 0.06, 0.36, 0.5, { tex: 'plain', tint: 0xff9a4c, glow: 0.8, solid: false, cell: 99 });
    m.lathe(6.8, 1.24, 2.6, [[0, 0.3], [0.12, 0.4], [0.34, 0.36], [0.46, 0.14], [0.52, 0.05], [0.56, 0]], 10, { tex: 'plain', tint: 0x9aa8a4, solid: false, cell: 99 });
    m.bar([6.44, 1.42, 2.6], [6.1, 1.72, 2.6], 0.05, { tex: 'plain', tint: 0x9aa8a4, solid: false, cell: 99 }, 6);
    m.lamp(6, 1.4, 2.6, 0xff9a4c, 6, 1.1);
    m.bar([7, 1.2, 3], [7, 11.2, 3], 0.16, { ...iron, cell: 3 }, 8);
    // Files, by cloth. Ten shelves, and one with nothing on it but a label.
    const q = chance(m, 6, 1, 6, 5);
    for (let i = 0; i < 6; i++) {
      const y = 0.3 + i * 1.5;
      m.box(-1, y - 0.12, -8.9, 12, 0.12, 1, { ...oak, cell: 3 });
      if (i === 2) continue;
      for (let x = -6.6; x < 4.6; ) {
        const w = 0.22 + q() * 0.3,
          h = 0.86 + q() * 0.3;
        if (q() < 0.88) m.box(x + w / 2, y, -9 + q() * 0.08, w - 0.03, h, 0.62, { tex: 'cloth', tint: [0x9c5a48, 0x5c6c74, 0xb09468, 0x6c7446, 0x7c5a60][Math.floor(q() * 5)], solid: false, cell: 99 }, 'b');
        x += w;
      }
    }
    for (const x of [-7.06, 5.06]) m.box(x, 0, -8.9, 0.16, 9, 1, { ...oak, cell: 3 });
    r.mark('snell', 4.4, 0.95, -2.6, -Math.PI / 2);
    r.mark('bed', -6.4, 0, 6.6, Math.PI);
    put(r, 'ro-page-office', 1.2, 1.76, -1.4);
    k.candelabra(m, r, -8, 0, -8, 2.2, { reach: 13, power: 2 });
    k.candelabra(m, r, 7.6, 0, 6.4, 2.2, { reach: 13, power: 1.8 });
    m.zone('shelter', 0, 0, 0, 19, 11, 19);
  },

  /**
   * 32 x 28 x 32, on the beam itself. In at the west, y 16, and round it down to the floor; the way to the stairs opens from in here, y 0. The first cloth hangs
   * in the middle, on the one thread that goes up out of the room. East of it the great ratchet, and what stops it.
   */
  core(m, r) {
    const [cy, cz] = axis(r);
    r.walls({ ...k.edge, foot: 0 }, { reveal: k.edge });
    r.floor({ ...oak, cell: 4 });
    r.ceiling({ ...k.edge, foot: 0 });
    slab(m, -15.4, -3, -10.6, 7, 16, 1, { open: 'w' });
    flight(m, [-13, 11, 15.4 - 2.2], [-13, 16, 7], 4.4);
    slab(m, -15.4, 10.6, -4, 15.4, 11, 1, { open: 'ws' });
    flight(m, [5, 5.6, 13], [-4, 11, 13], 4.4);
    slab(m, 5, 9, 11, 15.4, 5.6, 1, { open: 's' });
    flight(m, [8, 0, -1], [8, 5.6, 9], 4.4);
    // The wheel stands on the axis; only its upper part comes up through the floor.
    r.mark('wheel', 13.4, cy, cz);
    for (const [x, y, w] of [[-8, 25, 7], [2, 25, 7]] as const) drape(m, r, 'n', x, y, w, 12);
    for (const z of [6, -4]) drape(m, r, 'w', z, z < 0 ? 12 : 9, 6, 8);
    k.nook(m, r, -9, 0, 3, 'mender', { yaw: 1.2 });
    k.nook(m, r, 4, 0, 9, 'cushions');
    r.mark('core', 0, 1.2, -4);
    r.mark('loom', 0, 27, -4);
    put(r, 'ro-page-core', 0, 0, -1.6);
    for (const [x, y, z, s] of [[-13.6, 16, -1.6, 2], [-13.6, 11, 13.6, 2], [9.8, 5.6, 14.4, 2], [-12, 0, -4, 2.4], [6, 0, -12, 2.4]] as const) k.candelabra(m, r, x, y, z, s, { reach: 15, power: 2 });
  },

  /**
   * 20 x 88 x 28. A hundred and four steps for somebody with much longer legs, and a carpet over them. In from the lists at the west, y 8, and from the Core
   * at the east, y 6; twice round the well, over the girt, and out into Oakum's cellar, y 82.
   */
  stairs(m, r) {
    r.walls({ ...k.edge, foot: 0 }, { reveal: k.edge });
    r.floor({ ...k.floor, cell: 4 });
    r.ceiling({ ...oak });
    const W = 4,
      X = 7.4,
      Z = 11.4,
      [ix, iz] = [9.4 - W, 13.4 - W],
      corner = (x: number, z: number, y: number) => slab(m, x < 0 ? -9.4 : ix, z < 0 ? -13.4 : iz, x < 0 ? -ix : 9.4, z < 0 ? -iz : 13.4, y, 0.8, { open: (x < 0 ? 'w' : 'e') + (z < 0 ? 'n' : 's') });
    // At the bottom: both ways in, and up to them from the floor of the well.
    slab(m, -9.4, 5.4, -ix, 13.4, 8, 8, { open: 'ws' });
    slab(m, ix, 7, 9.4, 13.4, 6, 6, { open: 'es' });
    flight(m, [ix, 6, Z], [-ix, 8, Z], W);
    flight(m, [X, 0, -4], [X, 6, 7], W);
    // Round and round: north by the west side, back by the east. It must be under the girt before that crosses, so it stops short and turns back over it.
    let y = 8,
      at: [number, number] = [-X, 5.4];
    const up = 60.4 / 103.6;
    for (const [x, z] of [[-X, -Z], [X, -Z], [X, Z], [-X, Z], [-X, -Z], [X, -Z], [X, Z], [-X, Z]]) {
      const to: [number, number] = x === Math.sign(at[0]) * X && Math.abs(at[0]) > 6 ? [x, Math.sign(z) * iz] : [Math.sign(x) * ix, z],
        from: P = [at[0], y, at[1]];
      y += y > 68 ? 75 - y : up * (Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]));
      flight(m, from, [to[0], y, to[1]], W);
      corner(x, z, y);
      // From this corner on along the next side.
      at = to[0] === x ? [-Math.sign(x) * -ix, z] : [x, Math.sign(z) * iz];
    }
    flight(m, [-ix, 75, 7.8], [0, 78, 7.8], 3, { carpet: 1.8 });
    slab(m, 0, 6, 9.4, 9.3, 78, 0.8, { open: 'en' });
    flight(m, [2, 78, -1.6], [2, 82, -8.4], 3.6);
    slab(m, -0.7, -13.4, 4.8, -8.4, 82, 0.8, { open: 'en' });
    slab(m, 7.2, -13.4, 9.4, -8.4, 82, 0.8, { open: 'wen' });
    // Everybody who ever went up them, more or less in order.
    for (let i = 0; i < 18; i++) {
      const a = 11.5 + i * 3.6,
        s = i % 2 ? 1 : -1;
      if (i % 4 < 2) k.portrait(m, s * 9.34, a + 1.2, -6 + (i % 5) * 2.6, 1.7, i % 12, { yaw: (-s * Math.PI) / 2 });
      else k.portrait(m, -5 + (i % 5) * 2.4, a + 1.2, s * 13.34, 1.7, i % 12, { yaw: s > 0 ? Math.PI : 0 });
    }
    for (let h = 12; h < 84; h += 12) k.candelabra(m, r, 0, h + 5, 1, 3, { hang: 5, arms: 7, reach: 20, power: 2.2 });
    k.candelabra(m, r, 0, 0, 0, 3, { reach: 16, power: 2 });
  },
};
