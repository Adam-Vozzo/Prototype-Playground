/** What is under it all: the Long Drop, the Drowned Landing, the Pipe. */
import { frame } from '../../frame';
import type { Shapes } from '../../types';
import { c, fold, k, lid, marks, shelf, skyhole, timbers, well, type Coat, type P } from './bits';
import { bales, bundles, torn, type Hole } from './dress';
import { landing } from './landing';

const shapes: Shapes = {
  /* 36 x 88 x 36. Straight down. In at the north, y 46; to the landing at the north, y 22; to the pipe at the east, y 0. */
  longdrop(m, r) {
    r.floor({ ...k.rock, cell: 4 });
    // Green baize above, packed tight, and wet stone from the lake's level down. Two holes in it on the sun's side, so that one sees it get dark.
    const baize: Coat = { tex: 'folded', tint: 0x7fa070, solid: 'cloth', cell: 4, foot: 0 },
      holes: Hole[] = [['s', 2, 12, 60, 78], ['w', -9, 1, 27, 41]];
    r.walls({ tex: 'quaystone', tint: 0x9aa898, solid: 'stone', cell: 4, foot: 0.4 }, { to: 22 });
    for (const s of ['n', 'e'] as const) r.wall(s, baize, { from: 22 });
    torn(m, r, holes[0], baize, { tint: 0xa8b880, from: 22, posts: 1, hang: 5 });
    torn(m, r, holes[1], baize, { tint: 0xa8b880, from: 22, hang: 4 });
    bales(m, r, 'nsew', [0x86a874, 0x6f9468, 0x9ab07c, 0x5c8064], { from: 22, h: 3, long: 7, holes });
    timbers(m, r, 'nsew', { every: 17, from: 22, rails: [22.4, 45.4, 66], skip: (s, x, y) => (s === 's' && x > 1 && x < 13 && y === 66) || (s === 'w' && x > -10 && x < 2 && y < 0) });
    lid(m, r, { every: 5 });
    bundles(m, r, 10, [0x9ab07c, 0xb88562, 0xd8d4b8], { low: 76, long: [3, 7], keep: (x, z) => Math.hypot(x, z) < 9 });
    const [a, b, p] = ['th-11', 'th-17', 'th-18'].map((id) => r.doors[id].at);
    shelf(m, r, 'n', a[0] - 0.7, a[1], 9.6, 6.4);
    shelf(m, r, 'n', b[0] - 1.2, b[1], 11, 6);
    fold(m, r, 'n', -9.6, b[1], a[1], { deep: 3, tall: -1, gate: { s: 1, from: 33, to: 34.9 } });
    well(m, r, 'th-18', 5.2);
    marks(r, 'perch', [[-2.4, 44.6, -13], [6.6, 29, 16]]);
    marks(r, 'tangle', [[-16.9, 36, 4], [16.9, 14, 9]]);
    // Out of the bottom again without a line: shelves round the wall to the landing's door.
    for (const [side, x, y, w, d] of [['e', -6, 2.2, 5, 3.4], ['e', -13, 4.4, 5, 3.6], ['n', 9.6, 6.6, 5.6, 3.6], ['n', 3.2, 8.8, 4.4, 3.4], ['n', -2.6, 11, 4.4, 3.4], ['n', -9.2, 13.2, 5.8, 3.6], ['w', 13.2, 15.4, 4.4, 3.6], ['w', 7.1, 17.6, 5.4, 3.4], ['w', 13.6, 19.8, 4.4, 3.8]] as const) shelf(m, r, side, x, y, w, d, { strut: 1.6 });
    for (const q of [[-1, 55, -6.6], [-4, 44, 3], [2, 33, -4], [3, 12, 3]] as P[]) {
      r.mark('ring', ...q);
      k.cord(m, [q[0], 87, q[2]], [q[0], q[1] + 0.5, q[2]], { r: 0.05, tint: k.hue.old });
    }
    if (r.flag('#caught')) k.ladder(m, r, 3.9, 9.4, -17.2, 2.8, 41);
    // The niche nobody sees going down: under the shelf by which they came, halfway up the fold, where one pleat has worn through.
    shelf(m, r, 'n', -4.5, 33, 5.4, 3);
    r.mark('notion', -3.6, 33, -16);
    c.clutter(m, -2.6, 33, -16.6, 0, ['crate', 'bucket'], { n: 2, wide: 1.2 });
    m.lamp(-4.4, 34.6, -15, 0xffd9a0, 7, 0.9);
    r.water(0, 0.35, 0, 34.8, 34.8, 0.35, 0x26352c, { shallow: true, mirror: 0x22302a });
    r.mark('spare', p[0], p[1], p[2]);
    skyhole(m, r, 0, 86.6, 0, 14, 14, 84, { n: 5, power: 2.4 });
    k.light(m, r, a[0] - 3.4, a[1], a[2] + 5.4, { kind: 'post' });
    k.light(m, r, b[0] + 3, b[1], b[2] + 5, { kind: 'post' });
    m.lamp(0, 6, 0, 0x9ab890, 18, 0.7);
  },

  /* 40 x 32 x 32. What the Ropewalk looks down into: see landing.ts. */
  landing,

  /* 48 x 12 x 16. A culvert, stained red over blue over yellow. In at the west, y 2; stopped with wax at the east, y 0. */
  pipe(m, r) {
    frame(m, r);
    const w = r.doors['th-18'].at,
      brick: Coat = { tex: 'brick', tint: 0x8f8a76, solid: 'stone', cell: 2.5 };
    r.floor(brick);
    r.wall('e', brick);
    r.wall('w', brick);
    // The vault: walls that lean in to a round roof, the length of it.
    const n = 10,
      ring = Array.from({ length: n + 1 }, (_, i): [number, number] => {
        const a = (i / n) * Math.PI;
        return [Math.cos(a) * 7.2, 2.4 + Math.sin(a) * 8];
      });
    const line: [number, number][] = [[7.2, 0], ...ring, [-7.2, 0]];
    for (let j = 0; j < 8; j++) {
      const x0 = -23.4 + j * 5.85,
        x1 = x0 + 5.85;
      for (let i = 1; i < line.length; i++) {
        const [z0, y0] = line[i - 1],
          [z1, y1] = line[i];
        // Yellow year, blue year, red year, and above that brick that nobody has had to pay for.
        const h = (y0 + y1) / 2,
          dye = h < 2 ? 0xd8a840 : h < 4.4 ? 0x5a78a8 : h < 6.6 ? 0xb84a48 : 0x9a8478;
        m.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z1], [x1, y1, z1], { ...brick, tint: c.shade(dye, 0.92 + ((j * 5) % 3) * 0.1) });
      }
      if (j) c.tube(m, line.map(([z, y]): P => [x0, y, z]), 0.3, { ...brick, tint: 0x767262, solid: false }, { n: 5 });
    }
    m.box(w[0] + 3, 0, w[2], 5, 2, 5, brick, 'bw');
    m.at(w[0] + 5.5, 0, w[2], Math.PI / 2, () => c.stair(m, 0, 0, 2.4, 3, 2, 2.4, brick));
    for (const s of [-1, 1]) m.box(3, 0, s * 5, 40, 0.7, 3.4, brick, 'b');
    r.water(3, 0.4, 0, 40, 6.6, 0.4, 0x5a3a4c, { shallow: true, flow: [-0.4, 0], mirror: 0x7a4a5c });
    for (const [x, z] of [[-6, 0], [8, 0]]) k.light(m, r, x, 9.4, z, { drop: 2 });
    m.lamp(20, 3, 0, 0xffa060, 12, 1);
    // Wax, which has come under the door and made itself comfortable.
    for (const [x, z, y, R, h] of [[22.3, -3.4, 0.7, 1.3, 1.5], [21.2, -5, 0.7, 0.8, 0.8], [22.2, 4.4, 0.7, 1.4, 2], [20.4, 5.6, 0.7, 0.6, 0.6], [22.9, -1.7, 0, 0.7, 2.6], [22.9, 2.3, 0, 0.6, 2.2]] as const) c.turned(m, x, y, z, [[0, R], [h * 0.3, R * 0.8], [h * 0.75, R * 0.5], [h, R * 0.12]], 8, { tex: 'plain', tint: 0xe8a858, glow: 0.22, solid: false, cell: 99 }, { caps: false });
    r.mark('tangle', 6, 0.7, 5);
    r.mark('mordant', -8, 0.7, -5);
    r.mark('page', 14, 0.7, 5);
  },
};
export default shapes;
