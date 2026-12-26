/** Scenery at the edge of the lake: the Dry Gallery (gallery.ts), the Windlass, the Lamp Room and the Diving Bell. */
import type { Shapes } from '../../types';
import { drygallery } from './gallery';
import { bench, helmet } from './town';
import { after, b, barrel, beam, brick, c, dark, deck, deco, iron, k, knee, level, light, lines, oak, piers, shade, slabs, steps, stone, tube, turned, walling, type Coat, type P } from './bed';

const W = Math.PI / 2;
/** Where the water stops in the Windlass, from the top. Each is a metre under a landing; at the last the floor is dry. */
export const STOPS = [25, 18.5, 12, 5.5, 0];
/** Middle of the diving bell where it hangs, and how far down it goes. */
export const BELL: { at: P; down: number; r: number; high: number } = { at: [-3, 12, 0], down: -9.2, r: 4, high: 5.8 };

const shapes: Shapes = {
  drygallery,

  /*
   * 28 x 56 x 28. A shaft full of water, and four pumps in it. In at the south, y 26; out at the bottom, west. The water itself is in `live`: it stops a
   * metre under each landing and at the floor. There is a wheel at every one of them, so that nobody is ever left where the water isn't.
   */
  windlass(m, r) {
    r.floor(dark);
    walling(r, 26.4, { high: brick });
    r.ceiling({ ...oak, tint: 0x7c867c, cell: 4 });
    piers(m, r, 'nsew', { to: 54 });
    const land = (x0: number, z0: number, x1: number, z1: number, y: number, open: string) => {
      deck(m, x0, z0, x1, z1, y, 0.8, stone, open);
    };
    land(-13.4, 8.4, -1, 13.4, 26, 'sw');
    land(8.4, -3, 13.4, 9, 19.5, 'e');
    land(-3, -13.4, 9, -8.4, 13, 'n');
    land(-13.4, -5.6, -8.4, 3.4, 6.5, 'w');
    for (const x of [-9, -3]) b.corbel(m, x, 25.2, 13.38, 3, 1, stone, { yaw: Math.PI });
    for (const z of [-0.4, 6]) b.corbel(m, 13.38, 18.7, z, 3, 1, stone, { yaw: -W });
    for (const x of [0, 6]) b.corbel(m, x, 12.2, -13.38, 3, 1, stone);
    for (const z of [-4, 2]) b.corbel(m, -13.38, 5.7, z, 3, 1, stone, { yaw: W });
    // The wheels, from the top; the last stands at the bottom, between the two doors.
    r.mark('wheel', -3, 26, 11.6, Math.PI);
    r.mark('wheel', 11.8, 19.5, 6.6, -W);
    r.mark('wheel', 6.4, 13, -11.8, 0);
    r.mark('wheel', -11.8, 6.5, -3.6, W);
    r.mark('wheel', -11.6, 0, -1.2, W);
    // Four rods come down from the drum overhead, one to each landing.
    for (const [x, z, y] of [[-3, 9.6, 26], [9.6, 6.6, 19.5], [6.4, -9.6, 13], [-9.6, -3.6, 6.5]]) tube(m, [[x, 46, z], [x, y + 0.2, z]], 0.2, { ...iron, tint: shade(k.hue.iron, 1.2) }, { n: 6 });
    m.at(0, 46, 0, 0, () => {
      c.tilted(m, 0, 0, 0, 0, 0, W, () => turned(m, 0, -8, 0, [[0, 4], [0.6, 4], [0.7, 3], [15.3, 3], [15.4, 4], [16, 4]], 14, { ...oak, tint: 0xa8ac98 }));
      tube(m, [[-13.4, 0, 0], [13.4, 0, 0]], 0.7, iron, { n: 8 });
      for (const [x, z] of [[-3, 9.6], [6.4, -9.6]]) beam(m, [x, 0, 0], [x, 0, z], 0.5, 0.7, iron);
      for (const [x, z] of [[9.6, 6.6], [-9.6, -3.6]]) beam(m, [x, 0, 0], [x, 0, z], 0.5, 0.7, iron);
    });
    for (let i = 0; i < 8; i++) tube(m, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((q): P => [-6 + i * 0.5, 46 + Math.cos((q / 8) * 6.28) * 3.1, Math.sin((q / 8) * 6.28) * 3.1]), 0.2, deco({ tex: 'wetrope', tint: k.hue.rope, cell: 99 }), { n: 5, caps: false });
    tube(m, [[-2, 43, 3.1], [-2, 0.4, 3.1]], 0.2, { tex: 'wetrope', tint: k.hue.rope, solid: false, cell: 6 }, { n: 6 });
    m.box(-2, 0, 3.1, 1.6, 0.8, 1.6, iron, 'b');
    light(m, r, -12.4, 26, 9.4, 3, { reach: 16, power: 2.2 });
    light(m, r, 12.4, 19.5, -1.8, 3, { reach: 14 });
    light(m, r, -1.8, 13, -12.4, 3, { reach: 14 });
    light(m, r, -12.4, 6.5, 2.2, 3, { reach: 12 });
    c.lamp(m, r, -13.3, 3.6, -1.2, { kind: 'wall', yaw: W, color: k.hue.lamp });
    m.lamp(0, 52, 0, 0xa8d0c4, 26, 1.4);
    // Where the lake stands at each wheel: a pale line all the way round, and the number of the wheel.
    STOPS.slice(0, 4).forEach((y) => {
      for (const [x, z, w, d] of [[0, -13.34, 26.6, 0.1], [0, 13.34, 26.6, 0.1], [-13.34, 0, 0.1, 26.6], [13.34, 0, 0.1, 26.6]]) m.box(x, y - 0.12, z, w, 0.24, d, deco({ tint: 0xc4cfbc, solid: false }), '');
    });
    // The bottom of it was a square, with a lamp in the middle, and nobody has seen it with the water out.
    for (const [x, z, w, h, yaw] of [[8.2, -13.3, 6.4, 9, 0], [1.6, -13.3, 5.8, 8, 0], [13.3, -5.6, 6, 9.4, -W], [13.3, 1.2, 5.6, 8.4, -W], [8.4, 13.3, 6.6, 9.6, Math.PI], [1.4, 13.3, 6, 8.6, Math.PI]]) k.house(m, r, x, 0, z, w, h, { yaw, deep: 0.8, lit: 0.55 });
    light(m, r, 4.4, 0, 0.6, 4.6, { reach: 14, power: 2.2 });
    bench(m, 6.4, 0, 0.6, W);
    k.boat(m, 7.4, 0.55, -6.6, 5, { yaw: 1.1, roll: 0.42, tint: 0x9c8a68 });
    r.mark('eel', 2, 2, 2);
    r.mark('nib', -7, 26, 10.4);
    r.mark('nib', 11, 19.5, 2);
    r.mark('spill', 2, 26, 12);
    r.mark('bubbles', 6, 0.2, 6, 5);
  },

  /* 20 x 12 x 24. In at the east, y 6, on a gallery; the latch from the Low Road at the east, y 0. */
  lamproom(m, r) {
    const wall: Coat = { ...brick, foot: 0.4, cell: 3 };
    r.floor(slabs);
    r.walls(wall, { reveal: slabs });
    r.ceiling({ ...oak, cell: 3 });
    for (const z of lines(r, 2, 4)) beam(m, [-9.4, 11, z], [9.4, 11, z], 0.4, 0.6, { ...oak, solid: false });
    deck(m, 3.5, 2.6, 9.4, 11.38, 6, 0.5, oak, 'e', { ...oak, tint: 0xd0d6c4 });
    for (const [x, z] of [[3.8, 3], [3.8, 10.8]]) m.box(x, 0, z, 0.34, 5.5, 0.34, oak, 'tb');
    steps(m, -5, 0, 10.3, 2, 6, W, { run: 0.5, coat: oak });
    c.railing(m, [[3.5, 6, 9], [3.5, 6, 2.8], [9.2, 6, 2.8]], { style: 'wood', tint: 0xa8b09c, solid: true });
    // Eight by eight hooks on the west wall, numbered. All empty but the smallest, which is burning.
    for (let i = 0; i < 8; i++) {
      const y = 1.5 + i * 1.05;
      beam(m, [-9.36, y, -11], [-9.36, y, 5.4], 0.06, 0.2, deco({ ...oak, tint: 0xc8ccb4 }));
      for (let j = 0; j < 8; j++) {
        const z = -10.2 + j * 2.1;
        m.bar([-9.36, y - 0.1, z], [-9.02, y - 0.14, z], 0.03, deco({ ...iron, tint: 0xd0b070 }), 4);
        m.bar([-9.02, y - 0.14, z], [-9, y + 0.06, z], 0.03, deco({ ...iron, tint: 0xd0b070 }), 4);
        c.sign(m, -9.3, y + 0.12, z, 0.34, 0.2, W, { tex: 'label', tint: 0xe8e2c8 });
      }
    }
    turned(m, -8.9, 1.62, 6.6, [[0, 0.1], [0.05, 0.12], [0.24, 0.12], [0.34, 0.04]], 8, { tint: k.hue.lamp, glow: 1, solid: false });
    m.bar([-9.36, 2.04, 6.6], [-8.9, 1.98, 6.6], 0.03, deco(iron), 4);
    m.lamp(-8.4, 1.8, 6.6, k.hue.lamp, 9, 2.2);
    r.halo(-8.9, 1.8, 6.6, k.hue.lamp, 1.4, 0.7);
    // His desk, his stove, his bed under the gallery.
    m.box(-3, 0, -8, 3, 1, 1.4, oak, 'b');
    m.box(-3, 1, -8.4, 1.4, 0.12, 0.8, deco({ tex: 'register', tint: 0xe6dcc0 }), 'b');
    c.lamp(m, r, -1.8, 1, -8.2, { kind: 'post', h: 0.7, size: 0.7, reach: 9, color: k.hue.lamp });
    turned(m, 1.4, 0, -10.2, [[0, 0.8], [0.3, 0.9], [1.5, 0.7], [1.7, 0.3]], 10, { ...iron, tint: 0x8a8f86 });
    tube(m, [[1.4, 1.6, -10.2], [1.4, 11.4, -10.2]], 0.2, iron, { n: 7 });
    m.lamp(1.4, 0.8, -8.9, 0xff9a50, 8, 1.6);
    r.mark('bed', 6.8, 0, 8, -W);
    r.mark('tr-page-lamps', -3.2, 1.2, -7.9);
    r.mark('hook', -8.9, 1.7, 6.6);
    // A round window, and the lake standing in it.
    c.tilted(m, -2, 7, -11.38, 0, W, 0, () => {
      turned(m, 0, 0, 0, [[0, 1.9], [0.1, 1.9], [0.12, 1.6]], 16, deco({ ...iron, tint: 0xd0b070 }));
      turned(m, 0, 0.12, 0, [[0, 1.6], [0.01, 1.6]], 16, deco({ tint: 0x3f8a80, glow: 0.7 }));
    });
    m.lamp(-2, 7, -10, 0x6ac0b0, 8, 0.8);
  },

  /* 28 x 20 x 28. In at the east, y 12; out at the bottom, south, under water. The bell hangs in the middle and is made in `live`. */
  divingbell(m, r) {
    const y = level(r);
    r.floor(dark);
    walling(r, 9);
    piers(m, r, 'nsew', { to: 14 });
    barrel(m, r, 'x', 14, 19.3, { ribs: 8 });
    const [bx, by] = BELL.at;
    // The side you come in by, and a tongue of it out to the bell's own door.
    deck(m, 6, -9.4, 13.4, 3.1, by, 0.8, stone, 'e');
    deck(m, bx + BELL.r + 0.3, -1.3, 6, 1.3, by, 0.5, oak, 'e', { ...oak, tint: 0xd0d6c4 });
    for (const [x, z] of [[7, -8.4], [7, 2]]) m.box(x, 0, z, 1.2, by - 0.8, 1.2, stone, 'tb');
    c.railing(m, [[6.1, by, -9.2], [6.1, by, -1.6]], { style: 'iron', solid: true });
    c.railing(m, [[6.1, by, 1.6], [6.1, by, 2.9], [10.4, by, 2.9]], { style: 'iron', solid: true });
    // Down into it on foot: along the east wall, then west along the south one.
    steps(m, 12.1, 6, 10.5, 2.5, by, Math.PI, { run: 0.435, base: 0 });
    deck(m, 10.6, 10.5, 13.4, 13.3, 6, 6, stone, 'b');
    steps(m, 2.8, 0, 11.9, 2.7, 6, W, { run: 0.46, base: 0 });
    // Soles for eight sizes of foot, in a row on a kerb by the way out.
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) m.box(-11.6, 0.42, -8 + i * 1.9 + s * (0.3 - i * 0.03), 1.7 - i * 0.2, 0.16, 0.5 - i * 0.05, { ...iron, solid: false, tint: 0x8c948e, cell: 99 }, 'b');
    m.box(-11.6, 0, -2.4, 2.4, 0.42, 14, stone, 'b');
    // Hats, for the same eight sizes of head, on two boards along the north wall. One of them is lit from inside.
    for (const [row, z] of [[2, 1], [4.4, 1.3]]) {
      m.box(-4.6, row, -13, 12, 0.14, 0.8, { ...oak, cell: 3 }, '');
      for (const x of [-9.4, -4.6, 0.2]) knee(m, x, row, -13.4, 0.8);
      for (let i = 0; i < 6; i++) if (row < 3 || i !== 3) helmet(m, -9.7 + i * 2, row + 0.14, -12.9, 0.62 + ((i * 5) % 4) * 0.14 * z, 0, row < 3 && i === 4);
    }
    m.lamp(-1.7, 2.8, -11.8, k.hue.lamp, 8, 1.4);
    // His bench, with one hat being mended on it.
    m.box(-5, 0, 11.9, 3.6, 0.9, 1.3, { ...oak, cell: 3 }, 'b');
    helmet(m, -5.6, 0.9, 11.9, 0.8, Math.PI + 0.5);
    bench(m, 0.2, 0, -11.6, 0);
    light(m, r, 12.4, by, -1.4, 3, { reach: 15, power: 2 });
    light(m, r, -2.6, 0, 11.8, 3.6, { reach: 14, power: 2.2 });
    light(m, r, -11.4, 0, 8, 3.2, { reach: 12 });
    m.lamp(-3, 10, 0, 0xa8d8cc, 16, 0.8);
    r.mark('bell', bx, by, BELL.at[2]);
    r.mark('plumb', bx - 2.4, by + 0.7, 0);
    r.mark('water', 0, y, 0);
    if (after(r)) return;
    // The water itself is made in `live`, as the bell takes its air down through it. Only what you see of it from above is here.
  },
};
export default shapes;
