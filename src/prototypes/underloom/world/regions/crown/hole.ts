/** Scenery of the Crown in and round the hole in its roof: Gutter Run, the Lightning Walk, the King Post, the Weathercock and the Storm Cellar. */
import type { Shapes } from '../../types';
import { b, beam, bears, c, chance, dark, deck, deco, duck, flight, iron, k, knee, lead, masts, pitch, plank, porch, ring, slab, timber, turned, type Kit, type Mason, type P } from './roof';
import { arch } from './post';
import { weathercock } from './cock';

const W = Math.PI / 2;
/** A length of gutter. `live` finds it by its two marks and lets the charge run down it. */
function run(m: Mason, r: Kit, a: P, e: P, w = 2.2) {
  k.gutter(m, a, e, w, { brackets: 4 });
  r.mark('run.a', ...a, w);
  r.mark('run.b', ...e);
}
/** A cradle of rope from the ends of a deck up to a point on a mast. */
const stays = (m: Mason, to: P, pts: P[]) => {
  for (const p of pts) b.cable(m, to, p, { r: 0.05, sag: 0.08, bare: 'ab', hold: false, coat: bears.rope });
};
const shapes: Shapes = {
  /*
   * 40 x 40 x 72. Up what is left of the roof on the east side, y 0 to 22, and down again in copper: three runs with a wooden stage between each two.
   * Copper is live when the masts are struck; wood isn't. Past the top, along the last yard, the hatch of the Storm Cellar.
   */
  gutters(m, r) {
    masts(m, r);
    porch(m, r, 'kr-2', { side: 1.4 });
    porch(m, r, 'kr-3', { side: 1.2 });
    porch(m, r, 'kr-7', { side: 1.2, hood: false, coat: iron });
    slab(m, 11, -36, 20, -28.6, 0, lead, { open: 'n' });
    slab(m, -9.4, -36, 3.4, -31, 0, duck, { open: 'n' });
    // Up.
    pitch(m, [16.4, -0.1, -28.7], [16.4, 11.6, -6.4], 7);
    deck(m, 10.6, -6.6, 19.6, -0.8, 11.6);
    flight(m, [15.6, 11.6, -0.7], [15.6, 22, 16.7], 2.6, duck, 'l');
    deck(m, 2.2, 16.8, 19.6, 26, 22);
    // Down.
    run(m, r, [2, 21.5, 21.5], [-11.8, 16, 11.2]);
    deck(m, -18.4, 5.6, -13.6, 10.4, 14.8);
    run(m, r, [-15.8, 14.4, 3.2], [-15.2, 7.9, -11.4]);
    deck(m, -17.4, -18.4, -12, -13.8, 7.4);
    run(m, r, [-12.8, 7, -20.4], [-7, 0.9, -29.6]);
    stays(m, [6, 28, 8], [[-13.8, 14.8, 10.2], [-13.8, 14.8, 5.8]]);
    // Past the top.
    flight(m, [9, 22, 25.6], [9, 28, 33.18], 2, duck, 'r');
    deck(m, -4, 33.2, 11, 35.9, 28);
    deck(m, -20, 30.6, -10.4, 36, 28);
    ring(r, -7.2, 34.4, 33.6);
    m.box(-7.2, 34.4, 33.6, 4, 0.3, 0.4, timber);
    b.cable(m, [6, 33, 32], [-5.3, 34.6, 33.6], { r: 0.07, sag: 0.1, coat: bears.rope });
    b.cable(m, [-16.7, 33, 35.6], [-9, 34.6, 33.6], { r: 0.07, sag: 0.1, coat: bears.rope });
    r.mark('spike', 17.6, 28, 31.4);
    // On the slates going up, and on the stage at the top.
    k.dormer(m, r, 13, 4.4, -18.6, 2.6, { deep: 4 });
    k.stackpots(m, 19, 7, -13, 5, { deep: 3, yaw: W });
    k.nook(m, r, 5, 22, 24.6, 'rope', { yaw: 2.9 });
    k.nook(m, r, 12.2, 11.6, -5, 'slater', { yaw: 0.6 });
    c.railing(m, [[2.4, 22, 25.8], [7.4, 22, 25.8]], { style: 'cord', tint: 0xb0aca0 });
    c.railing(m, [[19.4, 22, 17], [19.4, 22, 25.8]], { style: 'cord', tint: 0xb0aca0 });
    // The spike and what it did to its corner.
    c.stain(m, 17.6, 28.02, 31.4, 2.6, 0x2a2624);
    deck(m, 14.4, 29.6, 19.6, 33.6, 28);
    r.mark('den', 0, 24, -6);
    r.mark('den', -10, 26, 20);
    m.lamp(15, 6, -30, k.hue.glow, 14, 1);
  },

  /*
   * 28 x 36 x 88. Out along the east side of the masts, y 23 to 21, round the fourth and back along the west side: whatever stands in a mast serves both
   * ways. On the ridge beam 21 m below you can walk as well. South of the turn three more masts, and nothing between them but wind.
   */
  walk(m, r) {
    masts(m, r);
    porch(m, r, 'kr-4', { side: 1.4 });
    porch(m, r, 'kr-5', { side: 1.4 });
    deck(m, 8.4, -43.86, 14, -39.6, 26);
    deck(m, -6, -43.86, 3, -39.6, 30);
    knee(m, 11.2, 25.38, -43.8, 4, 5);
    knee(m, -1.7, 29.38, -43.8, 4, 5);
    ring(r, 8, 32.6, -33);
    beam(m, [0, 33.4, -36], [8.8, 33.4, -32.7], 0.3, 0.34, timber);
    b.cable(m, [0, 35.6, -36], [8, 33.6, -33], { r: 0.05, sag: 0.05, bare: 'ab', hold: false, coat: bears.rope });
    // Out, and back. Boards from yard to yard, with a length gone out of each.
    for (const s of [1, -1]) {
      const [x0, x1] = s > 0 ? [2.2, 7.4] : [-7.4, -2.2],
        x = s * 4.8;
      deck(m, x0, -27, x1, -21.4, 23.6);
      deck(m, x0, -14.6, x1, -9.4, 22.6);
      plank(m, [x, 23.6, -21.6], [x, 23.3, -19.4], 1.8);
      plank(m, [x, 22.6, -14.4], [x, 22.8, -16], 1.8);
      plank(m, [x, 22.6, -9.44], [x, 22.4, -7.4], 1.8);
      plank(m, [x, 21.6, -2.4], [x, 21.8, -4], 1.8);
    }
    deck(m, -7.4, -2.6, 7.4, 2.6, 21.6);
    flight(m, [-4.8, 23.6, -26.98], [-2.6, 30, -39.58], 2, duck, 'l');
    // The spur.
    deck(m, -2.6, 9.6, 2.6, 14.4, 20.6);
    plank(m, [0, 21.6, 2.4], [0, 21.2, 4.6], 1.6);
    deck(m, -2.6, 21.8, 2.6, 26.2, 22.6);
    plank(m, [0, 20.6, 14.2], [0, 22.6, 21.9], 1.6);
    deck(m, -3, 33.4, 3, 38.6, 24.6);
    r.mark('vane', 0, 24.7, 37.6);
    c.railing(m, [[-2.9, 24.6, 33.6], [-2.9, 24.6, 38.5], [2.9, 24.6, 38.5], [2.9, 24.6, 33.6]], { style: 'cord', tint: 0xb0aca0 });
    k.nook(m, r, -4.8, 21.6, 1, 'rope', { yaw: 0.6 });
    k.nook(m, r, 12.6, 26, -41, 'slater', { yaw: 3.6 });
    // Washing, from when somebody was here long enough to have some.
    b.cable(m, [-5.2, 25.4, -26.6], [-5.2, 25.2, -10], { r: 0.03, sag: 0.5, bare: 'ab', hold: false, coat: bears.rope });
    for (let i = 0; i < 6; i++) m.quad([-5.2, 25, -24 + i * 2.1], [-5.2, 25, -23 + i * 2.1], [-5.24, 24.1 - (i % 3) * 0.16, -23.1 + i * 2.1], [-5.24, 24.1 - (i % 3) * 0.16, -23.9 + i * 2.1], deco({ tex: 'stormcloth', tint: [0xe8dcc0, 0xb0685a, 0x8fa0a6][i % 3], cell: 2, double: true }));
    r.mark('den', 0, 28, -18);
    r.mark('den', 0, 26, 18);
    r.mark('kite', 0, 30, 6);
  },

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
