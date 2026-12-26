/** Scenery of the Crown in and round the hole in its roof: Gutter Run, the Lightning Walk, the King Post, the Weathercock and the Storm Cellar. */
import type { Shapes } from '../../types';
import { laced } from '../../../player/holds';
import { b, beam, bears, c, chance, copper, dark, deck, deco, duck, flight, iron, k, knee, lead, masts, pitch, plank, porch, ring, rod, slab, timber, turned, wall, type Coat, type Kit, type Mason, type P } from './roof';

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
/** Two boarded walls to jump between, `gap` apart along x, middle at (x,z), from y0 to y1. */
function chimney(m: Mason, x: number, z: number, y0: number, y1: number, o: { gap?: number; w?: number; yaw?: number } = {}) {
  const g = o.gap ?? 2.4,
    w = o.w ?? 2.8;
  m.at(x, 0, z, o.yaw ?? 0, () => {
    for (const s of [-1, 1]) {
      m.box(s * (g / 2 + 0.2), y0, 0, 0.4, y1 - y0 + (s < 0 ? 0 : 1.4), w, { ...timber, cell: 3 });
      for (const e of [-1, 1]) m.box(s * (g / 2 + 0.2), y0 - 0.5, e * (w / 2), 0.62, y1 - y0 + 1, 0.24, { ...dark, solid: false });
      laced(m, s * (g / 2 - 0.02), y0 + 1, 0, y1 - y0 - 1.6, { yaw: -s * W });
    }
  });
}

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

  /*
   * 52 x 56 x 44. The King Post, 5 m thick, with the riggers' stair round it. South: the Walk and the Gutters. North, half way up: the storm door.
   * East, at the top: the Slate Field. Up: the Weathercock. In the bay west of the stair the air goes straight up.
   */
  arch(m, r) {
    const X = 2,
      Z = -2;
    for (const id of ['kr-3', 'kr-5', 'kr-6', 'kr-8']) porch(m, r, id, { side: 1.2 });
    porch(m, r, 'kr-storm', { side: 1.4, coat: wall });
    porch(m, r, 'kr-11', { side: 1, coat: wall, hood: false });
    // The tie beam, and the floor on it.
    slab(m, -26, 6.6, 26, 22, 0, duck, { open: 'esw' });
    slab(m, -20, -10, 26, 6.6, 0, duck, { open: 'se' });
    // The post itself, and the two struts that hold its head up.
    m.box(X, 0, Z, 5, 51, 5, { ...timber, cell: 4 });
    for (const y of [2, 12, 22, 32, 42]) m.box(X, y, Z, 5.3, 0.9, 5.3, iron);
    for (const s of [-1, 1]) {
      beam(m, [s > 0 ? 25.6 : -25.6, 1, Z], [X + s * 2, 50, Z], 1.5, 2, timber);
      m.box(s * 24.6, 0, Z, 2.8, 2.4, 3, iron);
    }
    turned(m, X, 51, Z, [[0, 3.6], [0.6, 3.6], [1, 2.8], [2, 2.4], [2.6, 0.4]], 8, copper);
    // Round it: corners at these heights, north-east first.
    const R = 5.2,
      corner = (i: number): [number, number] => [[X + R, Z - R], [X - R, Z - R], [X - R, Z + R], [X + R, Z + R]][i % 4] as [number, number],
      up = [0, 4, 8, 12, 16, 19.4, 22.8, 26, 30, 33.4, 36.8, 40];
    up.forEach((y, i) => {
      const [x, z] = corner(i);
      if (i) {
        deck(m, x - 1.5, z - 1.5, x + 1.5, z + 1.5, y);
        const wx = Math.sign(X - x),
          wz = Math.sign(Z - z);
        for (const q of [0.4, 1.4]) beam(m, [x + wx * q, y - 0.4, z + wz * 1.2], [X - wx * 2.4, y - 4, Z - wz * 2.4], 0.24, 0.3, deco(dark));
      }
      if (i === up.length - 1) return;
      const [x1, z1] = corner(i + 1),
        dx = Math.sign(x1 - x),
        dz = Math.sign(z1 - z);
      flight(m, [x + dx * 1.5, y, z + dz * 1.5], [x1 - dx * 1.5, up[i + 1], z1 - dz * 1.5], 2.4, duck, 'r');
    });
    // North to the storm door; east to the loft's basket; east to the field; the step up to the Gutters.
    deck(m, 3.2, -21.4, 9.4, -8.72, 16);
    plank(m, [8.6, 26, 3.2], [21.58, 26, 3.2], 2.4, { rail: 'r' });
    deck(m, 21.6, 1.8, 25.8, 4.6, 26);
    plank(m, [23.6, 26, 1.78], [23.4, 26, -17.78], 2.4, { rail: 'r' });
    deck(m, 20.8, -22, 25.8, -17.8, 26);
    plank(m, [8.6, 40, 3.2], [19.4, 40, -3], 2.6);
    deck(m, 19, -7.6, 26, -1.8, 40);
    deck(m, 6.6, 18.6, 12, 22, 6);
    flight(m, [-3.5, 0, 20.2], [6.58, 6, 20.2], 2.4, duck, 'r');
    // North wall of the mill, as much of it as there is.
    c.archway(m, 0, 0, 0, 0.01, 0.01, 0.005, 0.005, 0.01, wall);
    m.box(-6, 0, -21.7, 12, 9, 0.6, wall);
    m.box(18, 0, -21.7, 16, 15.4, 0.6, wall);
    m.box(15, 15.4, -21.7, 9, 14, 0.6, wall);
    // The air that goes up.
    m.zone('updraft', -13, 0.4, 0, 6, 43, 7, { force: 32 });
    r.mark('gust', -13, 0.4, 0);
    deck(m, -16.4, -7.8, -9.4, -4.4, 40);
    plank(m, [-9.6, 40, -6], [-3, 40, -7.2], 1.8);
    plank(m, [-3, 40, -7.2], [5.8, 40, -7.2], 1.8);
    plank(m, [7.2, 40, -7.4], [7.2, 40, 1.8], 1.8);
    stays(m, [X, 50, Z], [[-16, 40, -7.6], [-9.6, 40, -7.6], [20, 40, -7.4], [25.6, 40, -7.4], [24, 26, 4.4]]);
    // Guys from its head to the four corners of the floor, and what a working floor has lying about.
    for (const [x, z] of [[-24, 20], [24, 20], [24.6, -9], [-19, -9]] as const) {
      b.cable(m, [X + Math.sign(x) * 1.6, 49, Z + Math.sign(z) * 1.6], [x, 0.3, z], { r: 0.09, sag: 0.6, bare: 'ab', hold: false, coat: bears.rope });
      m.box(x, 0, z, 0.9, 0.36, 0.9, { ...iron, cell: 99 }, 'b');
    }
    k.nook(m, r, 14, 0, 4, 'rope', { s: 2.4, yaw: 0.8 });
    k.nook(m, r, 20.4, 0, 17, 'bell', { yaw: -0.6 });
    k.nook(m, r, -4, 0, 9.6, 'slater', { yaw: 1.9 });
    c.clutter(m, 22, 0, -4.6, 0.5, ['crate', 'crate', 'bucket', 'reel'], { n: 5 });
    c.rubble(m, 15, 0, -8.4, 1.8, { ...wall, cell: 99 }, { n: 10, big: 0.7 });
    k.stackpots(m, -24, 0, 9, 7, { yaw: W });
    k.nest(m, 24, 40, -6.4, 2.6);
    // Bed, and room for a trader.
    r.mark('bed', -14.6, 0, 13.4, W);
    k.sail(m, [-18.6, 3.4, 16.6], [-18.6, 3.4, 10.4], [-11.4, 4.6, 16.6], [-11.4, 4.6, 10.4]);
    for (const [x, y, z] of [[-18.6, 3.4, 16.6], [-18.6, 3.4, 10.4], [-11.4, 4.6, 16.6], [-11.4, 4.6, 10.4]]) m.bar([x, 0, z], [x, y + 0.1, z], 0.12, { ...timber, cell: 99 }, 6);
    m.zone('shelter', -15, 0, 13.5, 7, 4, 6);
    c.lamp(m, r, -15, 4, 13.4, { drop: 1, color: k.hue.glow, reach: 12, power: 1.8 });
    m.box(-9, 0, 21, 5.4, 4.4, 0.5, wall);
    r.mark('stall', -9, 0, 19.4, Math.PI);
    k.sail(m, [-11.7, 3.6, 20.7], [-6.3, 3.6, 20.7], [-11.7, 3, 17.4], [-6.3, 3, 17.4]);
    m.zone('shelter', -9, 0, 19, 5.4, 3.6, 3.6);
    r.mark('kite', -10, 30, 8);
    r.mark('kite', 14, 46, 10);
    r.mark('perch', 20, 34, -2);
    r.mark('perch', -18, 20, -2);
    rod(m, r, 23, 40, 2, 9);
    m.lamp(X, 14, 8, 0xe4ecf4, 26, 0.7);
  },

  /*
   * 36 x 116 x 36. One mast. A chimney of boards to y 19, rings to 41, a chimney to 58; then the longest drop on the roof between you and the next stage,
   * 18 m off and 15 lower: fall for it, and turn the fall. Rings and boards again to the top at 97, and the hen on it.
   */
  weathercock(m, r) {
    porch(m, r, 'kr-6', { side: 1.4 });
    turned(m, 0, 0, 0, [[0, 2.3], [36, 2], [97, 1.05]], 12, { ...timber, cell: 5 }, { caps: false });
    for (let y = 2; y < 97; y += 5) turned(m, 0, y, 0, [[0, 2.42 - y * 0.0132], [0.6, 2.42 - y * 0.0132]], 12, deco(y % 10 > 5 ? iron : { tex: 'twist', tint: k.hue.rope, uv: 0.6 }), { caps: false });
    slab(m, -6, -18, 15, 6.6, 0, duck, { open: 'n' });
    // What a stage hangs from: two spars through the mast, and rope to it from higher up.
    const stage = (x0: number, z0: number, x1: number, z1: number, y: number) => {
      deck(m, x0, z0, x1, z1, y);
      const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
      beam(m, [0, y - 0.9, 0], [cx, y - 0.9, cz], 0.5, 0.6, timber);
      beam(m, [0, y - 7, 0], [cx * 0.8, y - 0.9, cz * 0.8], 0.36, 0.4, deco(dark));
      stays(m, [0, Math.min(y + 12, 96.4), 0], [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
    };
    chimney(m, 8.5, 4.4, 0, 19.2);
    stage(-3.4, 2.4, 6.9, 7, 19.4);
    stage(-15.6, 0, -8, 6, 30);
    ring(r, -9.4, 33.4, 3);
    stage(-16.4, -13, -5, -6.4, 41);
    ring(r, -8.6, 44.4, -8.4);
    // The low wall is always the one you leave by.
    chimney(m, -14.4, -10.8, 41, 57.4, { yaw: Math.PI });
    stage(-12.8, -14, 1, -9, 57.6);
    // Lower than where you jump from, by what a turn on the bias doesn't give back.
    stage(10, 6.6, 16.4, 13, 43);
    ring(r, 6.6, 58.6, 8);
    stage(-1.6, 3.6, 7, 11.6, 55);
    chimney(m, 0.4, 8.2, 55, 69.6);
    stage(-7.4, 3.6, -1.1, 10, 70);
    ring(r, -8.4, 86.4, 2.6);
    stage(-14, -6, -7.4, 1, 83.4);
    ring(r, -7.8, 100.2, -1);
    for (const [y, x, z] of [[33.4, -9.4, 3], [44.4, -8.6, -8.4], [58.6, 6.6, 8], [86.4, -8.4, 2.6], [100.2, -7.8, -1]] as const) beam(m, [0, Math.min(y + 0.2, 99.6), 0], [x * 1.1, y + 0.2, z * 1.1], 0.3, 0.34, timber);
    // The top.
    stage(-6.4, -6.4, 7, 6.4, 97);
    turned(m, 0, 97, 0, [[0, 1.4], [1.4, 1.1], [3.4, 0.5], [4.6, 0.4]], 10, iron);
    r.mark('hen', 0, 97, 0);
    hen(m, 0, 102, 0);
    flight(m, [7.2, 97, -1], [12.4, 101.99, -1], 1.6, copper);
    deck(m, 7.02, -2.2, 8, 0.2, 97);
    plank(m, [12.3, 102, -1], [18, 102, -1], 1.4);
    // Thirty-one pairs of boots, toes out.
    const q = chance(m, 12, 102, 0, 31);
    for (let i = 0; i < 31; i++) {
      const s = i % 2 ? 1 : -1,
        x = 12.7 + Math.floor(i / 2) * 0.33,
        tint = [0x6a5444, 0x4c4a50, 0x7a6a50, 0x5a3c34][Math.floor(q() * 4)],
        tall = 0.2 + q() * 0.14;
      for (const e of [-0.055, 0.055]) {
        m.box(x + e, 102, -1 + s * 0.52, 0.09, tall, 0.1, { tint, cell: 99, solid: false }, 'b');
        m.box(x + e, 102, -1 + s * 0.6, 0.09, 0.08, 0.14, { tint, cell: 99, solid: false }, 'b');
      }
    }
    r.mark('patch', 0, 97.2, 4.4);
    r.mark('look', 0, 97.1, -5);
    for (let i = 0; i < 4; i++) m.lamp(0, 14 + i * 26, 6, 0xdfe8f0, 26, 0.6);
  },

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
/** She sits. Larger than a barn, copper, and a hen: everybody down there has been told she was a cock. */
function hen(m: Mason, x: number, y: number, z: number) {
  const coat = (tint: number): Coat => ({ ...copper, tint, cell: 3, solid: 'metal' });
  m.at(x, y, z, 0, () => {
    // Body, neck and head, tail; beak to the east.
    turned(m, -0.6, 0, 0, [[0, 1.6], [1, 3], [2.6, 3.4], [4, 2.6], [4.9, 0.8]], 10, coat(0xa8ccb8));
    turned(m, 2.4, 2.6, 0, [[0, 1.9], [2, 1.4], [4, 1.05], [5, 1.15], [5.9, 0.7], [6.2, 0.1]], 8, coat(0xb8d4c0));
    m.quad([3.3, 7.6, 0.4], [3.3, 7.6, -0.4], [4.9, 7.2, 0], [4.9, 7.2, 0], coat(0xd8b060));
    m.quad([3.3, 6.9, -0.4], [3.3, 6.9, 0.4], [4.9, 7.2, 0], [4.9, 7.2, 0], coat(0xd8b060));
    for (const [cx, h] of [[1.8, 0.9], [2.5, 1.2], [3.1, 0.8]]) m.box(cx, 8.6, 0, 0.7, h, 0.24, coat(0xc87a58));
    for (const s of [-1, 1]) {
      m.at(0, 0, 0, 0, () => m.quad([-3.2, 1.4, s * 2.6], [1.6, 1.2, s * 3.2], [1.2, 3.8, s * 2.7], [-2.8, 4, s * 2], { ...coat(0x98bca8), double: true }));
      m.box(3.1, 7.5, s * 0.92, 0.36, 0.36, 0.2, deco({ tint: 0x20242a }));
    }
    for (let i = 0; i < 5; i++) beam(m, [-2.8, 2.6, (i - 2) * 0.5], [-5.6 - (2 - Math.abs(i - 2)) * 0.4, 5.4 + (2 - Math.abs(i - 2)) * 0.9, (i - 2) * 1.1], 0.9, 0.18, coat(0x90b8a4));
  });
}
export default shapes;
