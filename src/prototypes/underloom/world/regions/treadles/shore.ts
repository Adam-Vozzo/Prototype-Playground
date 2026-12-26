/** Scenery at the edge of the lake: the Dry Gallery (gallery.ts), the Windlass (well.ts), the Lamp Room and the Diving Bell. */
import type { Shapes } from '../../types';
import { drygallery } from './gallery';
import { well } from './well';
import { bench, helmet } from './town';
import { after, barrel, beam, brick, c, dark, deck, deco, iron, k, knee, level, light, lines, oak, piers, slabs, steps, stone, tube, turned, walling, type Coat, type P } from './bed';

const W = Math.PI / 2;
/** Middle of the diving bell where it hangs, and how far down it goes. */
export const BELL: { at: P; down: number; r: number; high: number } = { at: [-3, 12, 0], down: -9.2, r: 4, high: 5.8 };

const shapes: Shapes = {
  drygallery,

  windlass: well,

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
