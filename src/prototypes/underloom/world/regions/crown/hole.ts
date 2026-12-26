/** Scenery of the Crown in and round the hole in its roof: Gutter Run (spout.ts), the Lightning Walk (walk.ts), the King Post (post.ts), the Weathercock (cock.ts) and the Storm Cellar. */
import type { Shapes } from '../../types';
import { c, chance, dark, deco, duck, k, lead, timber, turned, type Mason } from './roof';
import { arch } from './post';
import { weathercock } from './cock';
import { gutters } from './spout';
import { walk } from './walk';

const W = Math.PI / 2;
const shapes: Shapes = {
  gutters,

  walk,

  arch,

  weathercock,

  /* 24 x 12 x 20, under the slates. Shelves of bottles, floor to roof, and one by itself on top. */
  cellar(m, r) {
    r.floor(duck);
    r.walls({ ...timber, cell: 3 }, { reveal: lead });
    r.ceiling({ ...dark, cell: 3 });
    const q = chance(m, 0, 0, 0, 5);
    // A row of shelves, `y` up from the floor, with whatever weather is on it.
    const shelf = (x: number, z: number, long: number, yaw: number, rows: number) =>
      m.at(x, 0, z, yaw, () => {
        for (let j = 0; j <= rows; j++) m.box(0, j * 1.5 + 0.2, 0, long, 0.12, 1, { ...duck, cell: 4 });
        for (const s of [-1, 1]) m.box(s * (long / 2), 0, 0, 0.2, rows * 1.5 + 0.4, 1.06, { ...timber, cell: 4 });
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < long / 0.62; i++) {
            if (q() < 0.16) continue;
            bottle(m, -long / 2 + 0.4 + i * 0.62, j * 1.5 + 0.32, (q() - 0.5) * 0.3, 0.5 + q() * 0.5, q());
          }
      });
    shelf(-2, 8.8, 18, Math.PI, 6);
    shelf(10.8, 2, 11, -W, 6);
    shelf(-10.8, 2.6, 10, W, 6);
    shelf(-3, -1, 9, 0, 3);
    shelf(-3, 2.6, 9, 0, 3);
    r.mark('page', 4.4, 0.9, 5);
    // The cellarer's corner: a ladder that reaches the top shelf, crates of empties, felt on the floor for the sake of quiet.
    for (const x of [4.6, 5.3]) m.bar([x, 0, 6.4], [x, 9.8, 8], 0.05, { ...timber, cell: 99 }, 5);
    for (let i = 1; i < 24; i++) m.bar([4.6, i * 0.41, 6.4 + i * 0.067], [5.3, i * 0.41, 6.4 + i * 0.067], 0.03, deco({ ...timber, cell: 99 }), 4);
    c.clutter(m, 8.6, 0, -6.4, 0.3, ['crate', 'jar', 'jar', 'crate'], { n: 5 });
    m.quad([-7.6, 0.014, 7.6], [9.6, 0.014, 7.6], [9.6, 0.014, 5.4], [-7.6, 0.014, 5.4], deco({ tex: 'greyfelt', tint: 0x9a90a0, cell: 3 }));
    m.box(4.4, 0, 5, 1.4, 0.9, 1, { ...timber, cell: 99 }, 'b');
    m.box(-9.6, 0, -4, 1.6, 1.4, 1.6, { ...timber, cell: 99 }, 'b');
    r.mark('temper', -9.6, 1.4, -4);
    r.mark('last', 3, 9.6, 8.6);
    for (const p of [[-6, 4, 6], [6, 5, 0], [-6, 5, -5]]) {
      m.lamp(p[0], p[1], p[2], 0xb8d4f4, 11, 1.1);
      r.halo(p[0], p[1], p[2], 0xa8c8f0, 1.6, 0.2, 0.3);
    }
    c.lamp(m, r, 9.4, 11.3, -6, { drop: 2.6, color: k.hue.glow, reach: 9, power: 1.4 });
    for (const p of [[-3, 6, 5], [4, 7, 0], [-6, 7, -3]]) r.mark('den', p[0], p[1], p[2]);
  },
};
/** Tints of the glass, by the weather in it. */
const WEATHER = [0xcfe4ff, 0xaac8f0, 0xe8e0b0, 0x8fa8c8, 0xd8f0f0];
/** One flash of lightning put down, in a bottle `s` tall. */
export function bottle(m: Mason, x: number, y: number, z: number, s: number, k_: number) {
  const tint = WEATHER[Math.floor(k_ * WEATHER.length)];
  turned(m, x, y, z, [[0, s * 0.24], [s * 0.6, s * 0.26], [s * 0.76, s * 0.09], [s, s * 0.1]], 5, { tint, glow: 0.3 + k_ * 0.5, solid: false }, { caps: false });
  if (k_ > 0.4) m.bar([x - s * 0.06, y + s * 0.1, z + s * 0.1], [x + s * 0.05, y + s * 0.56, z + s * 0.1], s * 0.03, { tint: 0xffffff, glow: 1, solid: false, cell: 99 }, 3);
}
export default shapes;
