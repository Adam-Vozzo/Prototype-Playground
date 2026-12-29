/** Scenery at the edge of the lake: the Dry Gallery (gallery.ts), the Windlass (well.ts), the Lamp Room and the Diving Bell. */
import { guides } from './ballast';
import type { Shapes } from '../../types';
import { drygallery } from './gallery';
import { well } from './well';
import { bench, helmet, sole } from './town';
import { after, barrel, beam, brick, c, dark, deck, deco, iron, k, knee, level, light, oak, piers, sheen, slabs, steps, stone, tile, tube, turned, walling, type Coat, type P } from './bed';

const W = Math.PI / 2;
/** Middle of the diving bell where it hangs, and how far down it goes. */
export const BELL: { at: P; down: number; r: number; high: number } = { at: [-3, 12, 0], down: -9.2, r: 4, high: 5.8 };

const shapes: Shapes = {
  drygallery,

  windlass: well,

  /*
   * 20 x 12 x 24. In at the east, y 6, on a gallery; the latch from the Low Road at the east, y 0. One wall is the room: sixty-four hooks, sixty-four pale
   * places in the soot where a lamp used to hang, and one that burns, lower down, about as high as you are.
   */
  lamproom(m, r) {
    const wall: Coat = { ...brick, tint: 0xa8947c, foot: 0.4, cell: 3 },
      soot: Coat = { ...brick, tint: 0x826951, foot: 0.27, cell: 0.7 };
    r.floor({ ...slabs, tint: 0xc8bca0 });
    for (const s of 'nse' as Iterable<'n' | 's' | 'e'>) r.wall(s, wall, { reveal: slabs });
    r.wall('w', soot, { reveal: slabs });
    // Oak ribs, bent like a boat's upside down, so that the wall with the hooks leans in over one.
    r.ceiling({ ...oak, tint: 0x8c7c64, cell: 3 });
    for (const z of [-10.6, -5.4, -0.2, 5, 10.2]) {
      const pts: P[] = [[-9.38, 9.4, z], [-8.5, 10.5, z], [-5, 11.1, z], [0, 11.3, z], [5, 11.1, z], [8.5, 10.5, z], [9.38, 9.4, z]];
      for (let i = 1; i < pts.length; i++) beam(m, pts[i - 1], pts[i], 0.5, 0.6, { ...oak, tint: 0xa08c6c, solid: false });
    }
    // The gallery stops short, but for the head of the stair: over its edge one has the lamp, and the light it throws on the wall, from the door.
    deck(m, 5.9, 2.6, 9.4, 11.38, 6, 0.5, oak, 'e', { ...oak, tint: 0xd0d6c4 });
    deck(m, 3.5, 8.9, 5.9, 11.38, 6, 0.5, oak, 'e', { ...oak, tint: 0xd0d6c4 });
    for (const [x, z] of [[6.2, 3], [3.8, 11]]) m.box(x, 0, z, 0.34, 5.5, 0.34, oak, 'tb');
    steps(m, -5, 0, 10.3, 2, 6, W, { run: 0.5, coat: oak });
    // The two strings enclose the ends of the steps and both land
    // on the same crosshead. The flight rises 6 in 8.5.
    const frame = deco({ ...oak, tint: 0xdeba82, glow: 0.09 });
    for (const z of [9.27, 11.31])
      beam(m, [-3.71, 0.37, z], [3.69, 5.6, z], 0.19, 0.93, frame);
    for (const x of [3.76, 6.12]) {
      beam(m, [x, 5.39, 9.06], [x, 5.39, 11.43], 0.36, 0.36, frame);
      beam(m, [x, 3.1, 11.36], [x, 5.28, 9.24], 0.28, 0.34, frame);
    }
    beam(m, [6.22, 5.34, 2.78], [6.22, 5.34, 11.41], 0.36, 0.4, frame);
    beam(m, [6.23, 3.68, 3], [6.23, 5.33, 5.13], 0.28, 0.32, frame);
    for (const [x, z] of [[6.2, 3], [3.8, 11]]) m.box(x, 0, z, 0.55, 0.28, 0.55, deco(iron), 'b');
    // One long handrail over the opening where they hoisted the lamps.
    // Looking down from the sill, the small lamp falls between the uprights.
    c.railing(m, [[3.5, 6, 9], [6, 6, 9], [6, 6, 8.58]], { style: 'iron' });
    c.railing(m, [[6, 6, 5.52], [6, 6, 2.8], [9.2, 6, 2.8]], { style: 'iron' });
    m.bar([6, 6.76, 5.52], [6, 6.76, 8.58], 0.047, deco(iron), 7);
    m.box(6, 6, 7.05, 0.13, 0.08, 3.06, deco(iron), 'b');
    m.clip(6, 6, 7.05, 0.1, 0.76, 3.06, 'metal');
    // Eight by eight, numbered. Where each hung for years the brick behind it is clean.
    const X = -9.33,
      clean = [0xaf9076, 0xc4a278, 0x907b68, 0xb59370, 0x9d8068];
    for (let i = 0; i < 8; i++) {
      const y = 1.75 + i * 1.02;
      beam(m, [X, y, -11], [X, y, 5.2], 0.17, 0.3, deco({ ...oak, tint: 0xb8a888 }));
      for (let j = 0; j < 8; j++) {
        const z = -10.2 + j * 2.1,
          ghost = deco({ ...brick, tint: clean[(i * 3 + j * 2 + i * j) % clean.length], glow: 0.045, cell: 99 }),
          at = (u: number, v: number): P => [X + 0.012, y - 0.16 + v, z - u + Math.sin(i * 7 + j * 3) * v * 0.073];
        for (const [w0, y0, w1, y1] of [[0.25, -0.76, 0.25, -0.67], [0.16, -0.67, 0.2, -0.32], [0.27, -0.32, 0.08, -0.12]]) m.quad(at(-w0, y0), at(w0, y0), at(w1, y1), at(-w1, y1), ghost);
        m.bar([X, y - 0.06, z], [-8.98, y - 0.1, z], 0.035, deco({ ...iron, tint: 0xf0cc70 }), 4);
        m.bar([-8.98, y - 0.1, z], [-8.95, y + 0.1, z], 0.035, deco({ ...iron, tint: 0xf0cc70 }), 4);
        c.sign(m, X + 0.076, y - 0.079, z + 0.42, 0.34, 0.18, W, { tex: 'label', tint: 0xaa9072 });
      }
    }
    // One lamp has to do for the whole room. A copper reflector beaten
    // out like a scallop shell, the verdigris left on the rolled edge.
    const flute = (i: number, rad: number, lift: number): P => {
      const a = i * Math.PI / 16;
      return [X + lift, 1.77 + rad * Math.cos(a), 6.6 + rad * Math.sin(a)];
    };
    for (let i = 0; i < 32; i++) {
      const even = i % 2 === 0,
        hi = flute(i, even ? 1.23 : 1.36, even ? 0.15 : 0.24),
        lo = flute(i + 1, even ? 1.36 : 1.23, even ? 0.24 : 0.15);
      m.tri([X + 0.02, 1.77, 6.6], hi, lo, deco({ tint: even ? 0xe59742 : 0xad5431, glow: even ? 0.46 : 0.19, double: true }));
      m.bar(hi, lo, 0.054, deco({ ...iron, tint: 0x38998e, glow: 0.34 }), 6);
      if (even) m.bar(flute(i, 0.24, 0.053), hi, 0.017, deco({ tint: 0xffda80, glow: 0.58 }), 4);
    }
    // Yours. It lights the row next to it, and what the row is missing.
    turned(m, -8.9, 1.5, 6.6, [[0, 0.13], [0.07, 0.17], [0.4, 0.17], [0.5, 0.06]], 8, { tint: k.hue.lamp, glow: 1, solid: false });
    turned(m, -8.9, 1.42, 6.6, [[0, 0.2], [0.08, 0.2]], 8, deco({ ...iron, tint: 0xf0cc70, cell: 99 }));
    turned(m, -8.9, 1.98, 6.6, [[0, 0.22], [0.1, 0.16], [0.16, 0.05]], 8, deco({ ...iron, tint: 0xf0cc70, cell: 99 }));
    m.bar([X, 2.3, 6.6], [-8.9, 2.24, 6.6], 0.04, deco(iron), 4);
    m.box(-9.34, 2.09, 6.6, 0.16, 0.51, 0.35, frame, 'w');
    tube(m, [[-8.9, 2.1, 6.6], [-8.84, 2.21, 6.6], [-8.9, 2.3, 6.6], [-8.98, 2.25, 6.6], [-8.9, 2.1, 6.6]], 0.026, deco(iron), { n: 5, caps: false });
    // The brick itself takes the pool, fading into the soot.
    for (let j = 0; j < 4; j++) {
      const a = j * W + 0.6;
      m.bar([-8.9 + 0.17 * Math.cos(a), 1.49, 6.6 + 0.17 * Math.sin(a)], [-8.9 + 0.17 * Math.cos(a), 2, 6.6 + 0.17 * Math.sin(a)], 0.024, deco(iron), 5);
    }
    m.lamp(-8.42, 1.87, 6.56, 0xffc574, 8, 16);
    m.lamp(-6.4, 2.45, 6.4, 0xf89346, 12, 6.5);
    m.lamp(4.6, 7.6, 6, 0x619eaf, 9, 2.9);
    m.lamp(-7, 3.6, 0.6, k.hue.lamp, 12, 2);
    r.halo(-8.9, 1.76, 6.6, k.hue.lamp, 3.6, 0.85);
    // The oil drips on a little tray beneath the lamp. Someone came in
    // wet from the cold, and left both boots on the mat by the bed.
    turned(m, -8.83, 0, 6.55, [[0, 0.38], [0.12, 0.46], [0.14, 0.41], [0.06, 0.35]], 14, deco({ ...iron, tint: 0xb8804d }));
    const mat = deco({ tex: 'carpet', tint: 0x2eb6bb, glow: 0.27, cell: 1.4 });
    m.at(3.48, 0, -2.12, -0.055, () => {
      m.box(0, 0, 0, 2.9, 0.034, 7.8, mat, 'b');
      for (const side of [-1, 1]) {
        for (const end of [3.33, 3.56]) m.box(0, 0.034, side * end, 2.9, 0.007, 0.071, deco({ ...mat, tint: 0xe8ca89 }));
        for (let i = 0; i < 22; i++) {
          const x = -1.39 + i * 0.131;
          m.bar([x, 0.024, side * 3.87], [x + Math.sin(i * 9) * 0.052, 0.016, side * (4.02 + 0.079 * Math.cos(i))], 0.02, deco({ tex: 'twist', tint: 0xb9a887 }), 3);
        }
      }
    });
    for (const side of [-1, 1]) m.at(4.21 + side * 0.22, 0.035, 1.18, -2.68 + side * 0.24, () => {
      const leather = deco({ ...oak, tint: 0x985838, cell: 99 });
      turned(m, 0, 0, 0, [[0, 0.17], [0.12, 0.16], [0.19, 0.13], [0.4, 0.17], [0.44, 0.18], [0.44, 0.14], [0.28, 0.1]], 9, leather);
      turned(m, 0, 0, 0.16, [[0, 0.16], [0.11, 0.16], [0.16, 0.12], [0.18, 0.04]], 9, leather);
    });
    m.lamp(4.2, 2.8, 1.5, 0xffbd74, 7, 2.8);
    // His desk, his stove, and the bed by the gallery, from which one looks at the wall.
    m.box(-3, 0, -8, 3, 1, 1.4, oak, 'b');
    m.box(-3, 1, -8.4, 1.4, 0.12, 0.8, deco({ tex: 'register', tint: 0xe6dcc0 }), 'b');
    c.lamp(m, r, -1.8, 1, -8.2, { kind: 'post', h: 0.7, size: 0.7, reach: 6, power: 1, color: k.hue.lamp });
    turned(m, 1.4, 0, -10.2, [[0, 0.8], [0.3, 0.9], [1.5, 0.7], [1.7, 0.3]], 10, { ...iron, tint: 0x6a6e68 });
    // A cast fire door against the round belly of the stove.
    m.box(1.4, 0.32, -9.41, 0.9, 0.81, 0.4, deco(iron));
    c.sign(m, 1.4, 0.45, -9.23, 0.69, 0.53, 0, { tint: 0xff8a3c, glow: 1, cell: 99 });
    for (const x of [1.17, 1.4, 1.63]) m.box(x, 0.415, -9.18, 0.055, 0.61, 0.12, deco(iron));
    tube(m, [[1.4, 1.6, -10.2], [1.4, 9.4, -10.2], [1, 11.5, -10.2]], 0.2, iron, { n: 7 });
    m.lamp(1.4, 1, -8.2, 0xff8a40, 11, 3.6);
    // Beside the gallery and not under it: it hangs by a line from the roof, which would go through the boards.
    r.mark('bed', 4.3, 0, 3.4, -W);
    r.mark('tr-page-lamps', -3.2, 1.2, -7.9);
    r.mark('hook', -8.9, 1.7, 6.6);
    // A round window, and the lake standing in it.
    c.tilted(m, -2, 7, -11.38, 0, W, 0, () => {
      turned(m, 0, 0, 0, [[0, 1.9], [0.1, 1.9], [0.12, 1.6]], 16, deco({ ...iron, tint: 0xd0b070 }));
      turned(m, 0, 0.12, 0, [[0, 1.6], [0.01, 1.6]], 16, deco({ tint: 0x43ccc6, glow: 1.14 }));
      for (const a of [0, W]) m.at(0, 0, 0, a, () => m.box(0, 0.1, 0, 3.4, 0.08, 0.12, deco({ ...iron, tint: 0xd0b070, cell: 99 })));
    });
    r.mark('port', -2, 7, -11.04);
    m.lamp(-2, 7, -10, 0x47e8ee, 15, 7.6);
    m.lamp(-6, 5.6, -3, 0x5ae3ff, 10.8, 5.4);
  },

  /* 28 x 20 x 28. In at the east, y 12; out at the bottom, south, under water. The bell hangs in the middle and is made in `live`. */
  divingbell(m, r) {
    const y = level(r);
    r.floor(dark);
    const night: Coat = { ...tile, tint: 0x9cb0c4, foot: 0 };
    walling(r, 9, { low: { ...dark, tint: 0x8496a4 }, high: night });
    piers(m, r, 'nsew', { to: 14, coat: { ...dark, tint: 0x8496a4, foot: 0.2 } });
    barrel(m, r, 'x', 14, 19.3, { ribs: 8, coat: night });
    const [bx, by] = BELL.at;
    guides(m, r);
    // The side you come in by, and a tongue of it out to the bell's own door.
    deck(m, 6, -9.4, 13.4, 3.1, by, 0.8, { ...stone, tint: 0x687783 }, 'e');
    deck(m, bx + BELL.r + 0.3, -1.3, 6, 1.3, by, 0.5, oak, 'e', { ...oak, tint: 0xd0d6c4 });
    for (const [x, z] of [[7, -8.4], [7, 2]]) m.box(x, 0, z, 1.2, by - 0.8, 1.2, stone, 'tb');
    c.railing(m, [[6.1, by, -9.2], [6.1, by, -1.6]], { style: 'iron', solid: true });
    c.railing(m, [[6.1, by, 1.6], [6.1, by, 2.9], [10.4, by, 2.9]], { style: 'iron', solid: true });
    // Down into it on foot: along the east wall, then west along the south one.
    steps(m, 12.1, 6, 10.5, 2.5, by, Math.PI, { run: 0.435, base: 0 });
    deck(m, 10.6, 10.5, 13.4, 13.3, 6, 6, stone, 'b');
    steps(m, 2.8, 0, 11.9, 2.7, 6, W, { run: 0.46, base: 0 });
    // Seven pairs in lead, the shape of the wet prints that lead away from them.
    for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
      const long = 1.86 - i * 0.19;
      m.at(-11.6, 0.42, -8 + i * 1.9 + side * long * 0.23, side * 0.09, () => {
        const edge = (s: number): [number, number][] => [[-0.49, 0.07], [-0.39, 0.13], [-0.1, 0.16], [0.21, 0.18], [0.4, 0.14], [0.49, 0.06]].map(([u, w]) => [long * u, long * (s * w - side * u * 0.08)]);
        m.prism([...edge(1), ...edge(-1).reverse()], -0.025, 0.16, { ...iron, solid: false, tint: 0x8c948e, cell: 99 }, deco({ tex: 'iron', tint: 0xb5cbc5, glow: 0.21 }));
      });
    }
    m.box(-11.6, 0, -2.4, 2.4, 0.42, 14, stone, 'b');
    // Hats, for the same eight sizes of head, on two boards along the north wall. One of them is lit from inside.
    for (const [row, z] of [[2, 1], [4.4, 1.3]]) {
      m.box(-4.6, row, -13, 12, 0.14, 0.8, { ...oak, cell: 3 }, '');
      for (const x of [-9.4, -4.6, 0.2]) knee(m, x, row, -13.4, 0.8);
      for (let i = 0; i < 6; i++) if (row < 3 || i !== 3) helmet(m, -9.7 + i * 2, row + 0.14, -12.9, 0.62 + ((i * 5) % 4) * 0.14 * z, 0, (i + row * 5) % 4 === 0 || (row < 3 && i === 4));
    }
    m.lamp(-1.7, 3.4, -10.6, k.hue.lamp, 13, 3);
    // His bench, with one hat being mended on it.
    m.box(-5, 0, 11.9, 3.6, 0.9, 1.3, { ...oak, cell: 3 }, 'b');
    helmet(m, -5.6, 0.9, 11.9, 0.8, Math.PI + 0.5);
    bench(m, 0.2, 0, -11.6, 0);
    light(m, r, 12.4, by, -1.4, 3, { reach: 15, power: 2 });
    light(m, r, -2.6, 0, 11.8, 3.6, { reach: 14, power: 2.2 });
    light(m, r, -11.4, 0, 8, 3.2, { reach: 12 });
    // A floor to look at from above: flags, and where the bell comes down on them, a ring of brass.
    turned(m, bx, 0, 0, [[0, BELL.r + 1.1], [0.05, BELL.r + 1.1], [0.05, BELL.r + 0.6]], 24, deco({ ...iron, tint: 0xe0b458, glow: 0.12, cell: 99 }), { caps: false });
    m.lamp(-3, 17, 0, 0x9cc4dc, 18, 1.2);
    m.lamp(bx, 4.4, 0, k.hue.lamp, 13, 2.8);
    r.mark('bell', bx, by, BELL.at[2]);
    r.mark('plumb', bx - 2.4, by + 0.7, 0);
    r.mark('water', 0, y, 0);
    if (after(r)) {
      // Low water: a wet floor, and across it from the row of soles to the stair the prints of the pair that isn't there. Somebody small went beside.
      sheen(r, [[-13.3, -13.3, 13.3, 13.3, 0]]);
      for (let i = 0; i < 9; i++) {
        const u = i / 8,
          a = -1.15 + u * 1.9,
          [x, z] = [-9 + u * 9.6 - Math.sin(u * Math.PI) * 2.2, 5 + Math.sin(u * 1.5) * 5.6 - (1 - u) * 4];
        sole(m, x + (i % 2 ? 0.6 : -0.6) * Math.cos(a), 0.05, z - (i % 2 ? 0.6 : -0.6) * Math.sin(a), a + 0.5, 1.9, i % 2 ? 1 : -1, { tint: 0xe0c070, glow: 0.24 });
        for (const e of [0, 0.5]) sole(m, x + 1.9 + e * 0.4, 0.05, z - 0.8 + e * 1.6, a + 0.5, 0.42, e ? 1 : -1, { tint: 0xe0c070, glow: 0.24 });
      }
      return;
    }
    // The water itself is made in `live`, as the bell takes its air down through it. Only what you see of it from above is here.
  },
};
export default shapes;
