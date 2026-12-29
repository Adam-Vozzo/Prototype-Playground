/** Scenery at the north end: the Treaders' Chapel, the Foot, the Low Road and the Climb. */
import type { Shapes } from '../../types';
import { wheelLight } from './glass';
import { family, footfall } from './measures';
import { approach, gable, jar, supper } from './gardens';
import { offering } from './offering';
import { bench, festoon, pillarBox, rose, wool } from './town';
import { after, b, barrel, beam, brick, bubbles, c, chance, dark, deck, deco, flood, g, HUE, iron, k, knee, level, light, oak, piers, setts, shade, shelf, silt, slabs, steps, stone, tau, tile, tilted, tube, turned, walling, type Box, type Coat, type P } from './bed';

const W = Math.PI / 2;
/** What is knitted into the scarf in the Climb, a picture to a generation, from the bottom up. The last isn't finished. */
const KNIT = [
  '##........##|####....####|############|.##########.|..########..|....####....|.....##.....|....####....|##..####..##',
  '.....##.....|....####....|...######...|..########..|.##########.|..#......#..|..#.##...#..|..#.##...#..|..########..',
  '.....#......|......#.....|############|#.##.##.##.#|#.##.##.##.#|############|############|..##....##..|..##....##..',
  '.....##.....|...######...|..#......#..|..#..##..#..|..#.####.#..|..#..##..#..|..########..|....####....|...######...',
  '..##....##..|.####..####.|.####..####.|..##....##..|.####..####.|############|.####..####.|.#..#..#..#.|.#..#..#..#.',
  '...##.......|..#..#...##.|.#....#.#..#|#......#....|...##.......|..#..#...##.|.#....#.#..#|#......#....|............',
  '......##....|....####...#|..########.#|.#.#########|############|..########.#|....####...#|......##....|............',
  '.....#......|.....##.....|.....###....|.....####...|.....#####..|.....#......|############|.##########.|..########..',
  '....####....|...######...|..##.##.##..|..########..|...######...|....####....|.....##.....|.....##.....|...######...',
  '.....##.....|....####....|....####....|.....##.....|...######...|..########..|..########..|...######...|..########..',
  '.....##.....|....####....|....####....|...######...|.##########.|...#.##.#...|...######...|....#..#....|............',
];
/** Stops of the treadwheel lift, from the bottom. */
export const CLIMB = [0, 64, 128, 192];
export const LINE = -0.4, DRUM = 1.36;
// The bottom crank is within reach from the brass walk even if the
// cage is still at the top when one comes back across the floor.
export const CALLS = [[-4.63, 1.34], [3, -6.4], [-3, -6.4], [6.4, 5.8]];

const shapes: Shapes = {
  /*
   * 44 x 24 x 28. In at the south, y 18, at the top of a stair tower full of water that opens at its foot. Pews face north, to the door she is behind,
   * y 0. The loft over the way in has a sounding board with air under it, and after, it stands clear of the water altogether.
   */
  chapel(m, r) {
    const y = level(r),
      dry = after(r),
      q = r.doors['tr-8'].at,
      north = r.doors['tr-13'].at;
    r.floor({ ...slabs, cell: 1.4 });
    walling(r, 15);
    piers(m, r, 'ns', { to: 17 });
    barrel(m, r, 'x', 21.3, 23.4);
    // Clear of the descending seal, with the aisle and the lamps ahead.
    r.mark('spawn.tr-13', north[0], 0.38, -8.98, -0.12);
    for (const side of [-1, 1]) {
      const x = north[0] + side * 1.97;
      for (let i = 0; i < 9; i++) {
        const z = i * 1.79 - 7.6;
        m.box(x, 0.021, z, 0.33, 0.02, 1.74, deco({ ...iron, tint: 0xecc880, glow: 0.35 }), 'b');
        m.at(x, 0.046, z + 0.79, Math.PI / 4, () => m.box(0, 0, 0, 0.32, 0.02, 0.32, deco({ tint: k.hue.lamp, glow: 0.84 }), 'b'));
      }
    }
    // The tower.
    const t: Coat = { ...stone, tint: 0xb8c4b4 },
      [x0, x1, z0, z1] = [q[0] - 3.6, q[0] + 3.6, 6.2, 13.4],
      // How high its two windows begin: low enough to see down through them on to the pews from where one comes in.
      sill = 10.8;
    m.box(x0, 0, (z0 + 0.4 + z1) / 2, 0.79, 23.2, z1 - z0 - 0.4, t, 'bn');
    m.box(x1, 0, (z0 + 0.4 + z1) / 2, 0.79, sill, z1 - z0 - 0.4, t, 'bn');
    for (const [z, d] of [[z0 + 0.8, 0.8], [z1 - 0.7, 1.4]]) m.box(x1, sill, z, 0.79, 22.96 - sill, d, t, 'b');
    m.box(x1, 22.1, (z0 + z1) / 2, 0.75, 0.83, z1 - z0 - 1.4, t, 'ns');
    c.archway(m, (x0 + x1) / 2, 0, z0, x1 - x0, sill, 4, 4.6, 0.8, t);
    // Over that it is open to the nave: from the door one sees the window, and all of their lamps. When the nave has run out a leaded light holds what is left in here.
    c.archway(m, (x0 + x1) / 2, sill, z0, x1 - x0, 23 - sill, 5.4, 22.1 - sill, 0.8, t);
    if (dry) {
      m.box(x1 - 0.1, sill - 0.1, (z0 + z1) / 2, 0.2, 22.3 - sill + 0.1, z1 - z0 - 1, { ...tile, tint: 0xa088b8, glow: 0.5, solid: 'glass', cell: 2 }, '');
      m.box((x0 + x1) / 2, sill - 0.1, z0 + 0.1, 5.8, 22.3 - sill + 0.1, 0.2, { tint: 0x344550, glow: 0.26, solid: 'glass', cell: 2 }, '');
      for (let i = -2; i <= 2; i++) m.bar([(x0 + x1) / 2 + i * 1.1, sill, z0 - 0.04], [(x0 + x1) / 2 + i * 1.1, 22.2, z0 - 0.04], 0.06, deco(iron), 4);
      for (let i = 1; i < 11; i++) m.bar([x0 + 0.9, sill + i, z0 - 0.04], [x1 - 0.9, sill + i, z0 - 0.04], 0.06, deco(iron), 4);
    }
    // In the same line of sight at both heights. At the ebb one sees the
    // nearer leaded lights that hold back the tower's water.
    const glassAt = dry ? z0 + 0.22 : -12.55;
    if (!dry) {
      m.box(q[0], 7.76, -13.01, 5.44, 13.4, 0.81, deco({ ...stone, tint: 0x4b565e }), 'n');
      m.box(q[0], 7.54, -12.93, 5.72, 0.46, 1.03, stone, 'n', slabs);
    }
    wheelLight(m, q[0], glassAt, dry ? 10.84 : 8);
    r.mark('glass', q[0], 18.24, glassAt + 0.06);
    // The wool, down the tower and up the middle, and under the door.
    wool(m, [[q[0], q[1] + 0.16, 13.9], [q[0] + 0.6, q[1] + 0.16, 11.6], [q[0] - 0.4, q[1] + 0.16, 10.9], [q[0], q[1] - 0.4, 10.1], [q[0] + 0.1, 9, 8.7], [q[0], 0.5, 8.2], [q[0] + 0.3, 0.16, 6.4], [q[0] + 1.4, 0.16, 4.8], [-8, 0.16, 4.2], [-3, 0.16, 4.8], [-0.4, 0.16, 3], [0.7, 0.16, 0], [-0.2, 0.16, -3], [0.5, 0.16, -6.4], [0, 0.46, -8.8], [0.4, 0.46, -11], [0.3, 0.2, -14.2]]);
    for (const s of [-1, 1]) m.lamp(north[0] + s * 3.4, 3.4, -8.4, 0xffd0a0, 11, 3);
    deck(m, x0 + 0.4, 10.6, x1 - 0.4, z1, q[1], 1, stone, 'swe');
    for (const [x, h] of [[x0 + 1.9, 13.6], [x1 - 1.9, 9.2], [x0 + 1.9, 4.8]]) deck(m, x - 1.5, 9.4, x + 1.5, z1, h, 0.8, stone, 's');
    light(m, r, q[0] + 2.6, q[1], 11.2, 2.4, { reach: 10, power: 1.8 });
    // Pews for people with very large knees, four rows each side of a way up the middle.
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        const z = -6.2 + i * 3.6,
          x = s * 9.2 + north[0];
        if (s < 0 && z > 3) continue;
        const w = s < 0 ? 13 : 14;
        m.box(x, 1.5, z, w, 0.3, 1.7, oak);
        m.box(x, 1.8, z + 0.86, w, 2, 0.2, oak, 'b');
        for (const e of [-0.48, 0, 0.48]) m.box(x + e * w, 0, z, 0.3, 1.5, 1.5, oak, 'tb');
        for (let j = 0; j < 5; j++) m.box(x + (j - 2) * 2.5, 1.8, z - 0.05, 1.5, 0.22, 1.2, { tex: 'quilt', tint: [0xa87a5c, 0x7c8c74, 0xb09a5c][(i + j) % 3], solid: false, cell: 99 }, 'b');
        // Eight lamps to a pew, along its back. Nobody took theirs home.
        for (let j = 0; j < 8; j++) {
          const lx = x + (j - 3.5) * 1.6;
          const end = j === 0 || j === 7, h = end ? 0.52 + i * 0.11 : 0.08 + ((j * 7 + i * 5) % 4) * 0.055;
          turned(m, lx, 3.8, z + 0.86, [[0, 0.16], [h * 0.65, 0.08], [h, 0.17]], 6, deco(iron));
          turned(m, lx, 3.8 + h, z + 0.86, [[0, 0.09], [0.05, 0.12], [0.26, 0.12], [0.36, 0.04]], 6, { tint: k.hue.lamp, glow: end ? 1.3 : 0.62, solid: false });
        }
        m.lamp(x - 3.4, 4.8, z + 0.4, k.hue.lamp, 11, 2);
        m.lamp(x + 3.4, 4.8, z + 0.4, k.hue.lamp, 11, 2);
        r.halo(x, 4, z + 0.86, k.hue.lamp, 3, 0.25);
      }
    // The door they came to sit in front of, and the two weights that hold it.
    c.archway(m, north[0], 0, -12.68, 9, 12, 3.4, 4.4, 1.52, stone);
    // Two windlasses, one to each pedal. The journals sit in the piers and the fall comes off the inside of each drum.
    const pin = deco({ ...iron, solid: false, tint: 0xe5b876, glow: 0.34 }),
      casting = deco({ ...iron, solid: false, tint: 0x948582, glow: 0.21 });
    for (const s of [-1, 1]) {
      const post = north[0] + s * 6.4, hub = north[0] + s * 2.94;
      m.box(post, 0, -12, 2, 9, 2, stone, 'b');
      m.box(post, 9, -12, 1.68, 6.04, 1.86, deco({ ...stone, solid: false }), 'b');
      m.box(post, 14.8, -11.88, 2.32, 0.55, 2.44, casting);
      m.box((post + hub) / 2, 15.32, -11.75, 5.02, 1.15, 2.9, casting);
      beam(m, [post, 12.2, -11.24], [hub, 15.68, -11.24], 0.64, 0.62, casting);
      tilted(m, hub, 15.91, -11.5, 0, W, 0, () =>
        turned(m, 0, 0, 0, [[0, 0.48], [0.62, 0.48], [0.65, 1.27], [0.85, 1.27], [0.9, 1.08], [1.3, 1.08], [1.35, 1.27], [1.55, 1.27], [1.6, 0.54], [1.86, 0.38]], 14, pin));
      m.bar([hub, 15.91, -9.72], [hub, 15.91, -9.45], 0.28, deco({ tint: 0xe6b468, glow: 0.4 }), 8);
      r.mark('weight', post, 9, -10.4);
    }
    // Let the window clear the lifted weights. Its lead is packed back to the tile.
    tilted(m, north[0], 18.52, -13.44, 0, W, 0, () => turned(m, 0, 0, 0, [[0, 2.98], [0.36, 2.92], [0.48, 2.68], [0.48, 2.58]], 16, casting, { caps: false }));
    rose(m, r, north[0], 18.52, -13.1, 2.64);
    r.mark('rose', north[0], 18.52, -12.86);
    m.lamp(north[0], 14, -9, 0xffca98, 17, 5);
    m.lamp(north[0], 4.5, -2, 0xfcd2aa, 10, 4.2);
    deck(m, north[0] - 4, -11.8, north[0] + 4, -8.6, 0.3, 0.3, stone, 'b');
    // The loft: a floor just over where the water will stand, a bed on a dais, and over it a sounding board that has kept its air.
    const L = 12.6,
      D: Box = [8, 14.4, 7.8, 17, 17.6, 13.4];
    deck(m, -8, 6.4, 21.4, 13.4, L, 1, stone, 'es');
    for (const x of [-6, 3, 12, 20]) m.box(x, 0, 7.7, 1.4, L - 1, 1.4, stone, 'tb');
    deck(m, 8.4, 9.4, 16.6, 13.4, 14.3, 1.7, stone, 'sb');
    steps(m, 12.5, L, 7.2, 3, 14.3, 0, { run: 0.44, base: L });
    deck(m, D[0] - 0.4, D[2] - 0.4, D[3] + 0.4, 13.4, 18.2, 0.5, { ...oak, tint: 0xd0c098 }, 's');
    for (const [a, z, w, d] of [[(D[0] + D[3]) / 2, D[2] - 0.2, D[3] - D[0] + 0.8, 0.4], [D[0] - 0.2, 10.61, 0.4, 5.58], [D[3] + 0.2, 10.61, 0.4, 5.58]]) m.box(a, 14.6, z, w, 3.1, d, { ...oak, tint: 0xd0c098 }, 't');
    // The air hood has an open lip over the step. Its back corners are socketed in the dais.
    for (const x of [8.6, 16.4]) {
      m.box(x, 14.28, 12.74, 0.48, 3.48, 0.58, deco({ ...oak, solid: false }));
      beam(m, [x, 15.95, 12.74], [x, 17.8, 10.8], 0.26, 0.34, deco({ ...oak, solid: false }));
    }
    c.lamp(m, r, 15.4, 17.7, 11.6, { kind: 'hang', drop: 1, color: k.hue.lamp, reach: 9 });
    r.mark('bed', 10.4, 14.3, 11.6, Math.PI);
    r.mark('out', 13.4, 14.3, 10.8);
    // His umbrella keeps the water off the last pew.
    const u: P = [14.6, 0, 9.2];
    r.mark('snell', u[0], 0, u[2] - 1.4, Math.PI);
    const under: Box = [u[0] - 1.7, 0.9, u[2] - 3.1, u[0] + 1.7, 3.4, u[2] + 0.3];
    // How one gets heard by her, on the pier beside her door.
    offering(m, north[0] - 6.4, 1.7, -11, 2.7);
    m.lamp(north[0] - 6.2, 3.4, -8.9, 0xffe2b0, 7, 2.2);
    r.mark('offering', north[0] - 6.4, 3, -10.7);
    r.mark('tr-page-chapel', north[0] - 3, 0.5, -9.4);
    bubbles(m, r, -3, 0, -3, 9);
    for (const [x, h, z] of [[-10, 8, -4], [6, 10, -8], [0, 6, 4]]) r.mark('glim', x, h, z);
    m.lamp(0, 20, -4, 0xa8d8cc, 22, 0.8);
    const plum = { color: HUE.chapel, murk: 0.05, mirror: 0x6c4c80 };
    if (dry) {
      // The tower keeps its own.
      flood(m, r, y, { ...plum, box: [-r.w / 2, 0, -r.d / 2, r.w / 2, y, z0 - 0.4] });
      flood(m, r, y, { ...plum, box: [-r.w / 2, 0, z0 - 0.4, x0 - 0.4, y, r.d / 2] });
      flood(m, r, y, { ...plum, box: [x1 + 0.4, 0, z0 - 0.4, r.w / 2, y, r.d / 2] });
      flood(m, r, 22.6, { ...plum, box: [x0 - 0.4, 0, z0 - 0.4, x1 + 0.4, 22.6, r.d / 2], sheet: false });
    } else flood(m, r, y, { ...plum, holes: [D, under] });
  },

  /*
   * 52 x 44 x 48. The lowest floor there is. In from the chapel by a door thirty-two metres up in the south wall, and down past her. Out, once she has
   * lifted her tail, at the east, y 24, dry. The floor is plain: whoever builds her has it.
   */
  foot(m, r) {
    const y = level(r),
      [inn, out] = [r.doors['tr-13'].at, r.doors['tr-14'].at];
    r.floor({ ...slabs, cell: 4 });
    walling(r, 26, { low: { ...dark, tint: 0x556687, cell: 5 }, high: { ...tile, tint: 0x629cac, cell: 5 } });
    piers(m, r, 'nsew', { to: 40, thick: 2.2, out: 0.9 });
    barrel(m, r, 'x', 36, 43.3, { coat: { ...tile, foot: 0, cell: 5 } });
    // From one door to the other, for later, when nobody floats: a ledge round the corner, and from there steps to the floor along the north-east.
    // A short water lock on the landing. Through both gates the wool stays on the centre stone.
    const bronze = deco({ ...iron, solid: false, tint: 0xe1b478, glow: 0.26 }),
      casing = deco({ ...iron, solid: false, tint: 0x679490, glow: 0.12 });
    m.at(inn[0], inn[1], 0, 0, () => {
      deck(m, -4, 20.2, 4, 23.4, -0.15, 1.05, stone, 's');
      m.clip(0, -0.16, 21.8, 8, 0.16, 3.2, 'stone');
      // The two channels are open between the grate bars.
      for (const [x, w] of [[-2.73, 2.54], [0, 1.8], [2.73, 2.54]])
        m.box(x, -0.15, 21.8, w, 0.15, 3.2, deco({ ...slabs, solid: false }), 'bs');
      for (const s of [-1, 1]) {
        const x = s * 1.79;
        for (let i = 0; i < 18; i++) m.box(s * 1.18, -0.14, 20.3 + i * 0.176, 0.58, 0.13, 0.078, casing, 'b');
        m.box(x, 0, 22.26, 0.54, 3.32, 2.36, stone, 'bs');
        m.box(x, 0.01, 21.15, 0.73, 3.48, 0.66, casing, 'b');
        for (const y of [0.21, 2.83]) m.box(x, y, 21.14, 0.87, 0.28, 0.78, bronze);
        m.box(x, 0.45, 20.8, 0.13, 2.42, 0.16, bronze);
      }
      m.box(0, 3.29, 22.23, 4.14, 0.52, 2.49, stone, 's');
      m.bar([-2.26, 3.48, 21.09], [2.26, 3.48, 21.09], 0.45, casing, 10);
      for (const x of [-1.79, 1.79]) m.bar([x - 0.15, 3.48, 21.09], [x + 0.15, 3.48, 21.09], 0.51, bronze, 10);
    });
    b.corbel(m, inn[0], inn[1] - 1.2, 23.38, 3, 4, stone, { yaw: Math.PI });
    // A board out over the middle of it, as at a swimming bath. One stands at the end of it, and she is underneath.
    deck(m, inn[0] - 1.3, 14.4, inn[0] + 1.3, 20.2, inn[1], 0.35, oak, 's', { ...oak, tint: 0xe4e8d4 });
    for (const e of [-0.9, 0.9]) beam(m, [inn[0] + e, inn[1] - 6, 23.2], [inn[0] + e, inn[1] - 0.45, 15.4], 0.4, 0.5, { ...oak, solid: 'wood' });
    c.lamp(m, r, inn[0], inn[1] - 0.35, 14.8, { kind: 'hang', drop: 1.2, size: 1.6, color: k.hue.lamp, reach: 12 });
    steps(m, 21.4, 24, 21.8, 3.2, inn[1], -W, { run: (21.4 - inn[0] - 4) / 22, coat: stone });
    deck(m, 21, 9, 25.4, 23.4, out[1], 1.2, stone, 'es');
    for (const z of [11, 20]) b.corbel(m, 25.38, out[1] - 1.2, z, 3.4, 1.6, stone, { yaw: -W });
    steps(m, 23.6, 12, -9.6, 3.2, out[1], 0, { run: 18.6 / 33, coat: stone });
    deck(m, 21.6, -23.4, 25.4, -9.6, 12, 1.2, stone, 'en');
    b.corbel(m, 25.38, 10.8, -16, 3.4, 2, stone, { yaw: -W });
    steps(m, 1.6, 0, -21.8, 3.2, 12, W, { run: 20 / 33, base: 0 });
    // A brass ball runs on the inboard rod beside the exit. Its latch comes down with it.
    m.at(25.36, out[1], out[2], -W, () => {
      for (const side of [-1, 1]) {
        m.box(side * 1.73, 0, 0.19, 0.78, 3.56, 0.57, deco({ ...stone, solid: false }), 'bn');
        m.box(side * 1.73, 2.97, 0.24, 0.9, 0.24, 0.67, bronze);
      }
      m.box(0, 3.23, 0.26, 4.74, 0.64, 0.68, casing, 'n');
      m.box(0, 3.75, 0.21, 4.96, 0.18, 0.84, bronze);
      m.box(-1.77, 0.04, 0.51, 0.61, 4.83, 0.37, casing, 'n');
      m.bar([-1.77, 0.04, 0.95], [-1.77, 4.97, 0.95], 0.074, bronze, 7);
      for (const y of [0.02, 4.83]) m.box(-1.77, y, 0.59, 0.74, 0.19, 1.1, bronze, 'n');
      for (let i = 1; i < 10; i++) m.box(-1.61, 0.48 * i, 0.71, i % 2 ? 0.26 : 0.49, 0.07, 0.065, bronze);
    });
    for (const [x, h, z] of [[inn[0] - 3.4, inn[1], 21], [24.6, out[1], 15.6], [24.8, 12, -22.6]]) light(m, r, x, h, z, 3.2, { reach: 18, power: 2.2 });
    for (const [x, z] of [[-23, -20], [-23, 20], [23, 20]]) light(m, r, x, 0, z, 7, { reach: 24, power: 2.6 });
    r.mark('treadler', -2, 0, -8, 0);
    // The one place on the bottom that the day gets to: they kept the shaft swept, so that she could see to count.
    c.daylight(m, null, -2, 42.3, -5, 9, 8, { down: 40, color: 0xfff4d8, power: 4, n: 1 });
    // Over her and before her, and not at her face: close by, light like that leaves nothing of it.
    m.lamp(-2, 7, 7, 0xfff0d0, 20, 2.8);
    m.lamp(-2, 22, 1, 0xffc68e, 23, 4.8);
    // And on the floor all round her, so that she sits in a pool of it and the walls don't.
    for (const [x, z] of [[-13, -2], [9, -2], [-9, 9], [5, 9]]) m.lamp(x, 5, z, 0xffbb76, 15, 5.3);
    r.mark('day', -2, 39.8, -4);
    // Her chair. It is behind her and over her, black, and leans.
    const wood: Coat = { ...oak, tint: 0x6c4c40, solid: 'wood', cell: 4 },
      cx = -2;
    for (const s of [-1, 1]) {
      beam(m, [cx + s * 8.4, 0.6, -16.4], [cx + s * 7.2, 28, -19], 1.3, 1.3, wood);
      turned(m, cx + s * 7.15, 28, -19, [[0, 0.8], [0.6, 1.2], [1.5, 1.3], [2.4, 0.8], [2.8, 0.2]], 10, wood);
      const arm = s === 1 ? 4.99 : 8.6;
      beam(m, [cx + s * 8.3, arm + 0.8, -17], [cx + s * 9, arm, -3.4], 1.5, 0.8, wood);
      turned(m, cx + s * 9, 0.7, -4.2, [[0, 0.6], [1.6, 0.9], [2.4, 0.5], [arm - 2, 0.8], [arm - 1, 0.5]], 10, wood);
      // What it rocks on.
      tube(m, [[cx + s * 9, 1.7, -19.6], [cx + s * 9, 0.7, -16], [cx + s * 9, 0.42, -10], [cx + s * 9, 0.62, -4], [cx + s * 9, 1.5, -0.6]], 0.55, wood, { n: 7 });
    }
    // Her weight has split the seat lengthwise. The front rail ends at the tear.
    for (const z of [-16.5, -6.72]) {
      beam(m, [cx - 8.4, 3.13, z], [cx + 0.45, 3.13, z], 0.56, 0.68, wood);
      beam(m, [cx - 0.07, 3.18, z], [cx - 8.7, 0.67, z], 0.5, 0.5, wood);
    }
    beam(m, [cx - 8.24, 3.22, -16.63], [cx - 8.81, 3.22, -4.2], 0.8, 0.65, wood);
    beam(m, [cx - 0.1, 3.22, -16.63], [cx - 0.1, 3.22, -6.42], 0.75, 0.65, wood);
    for (let i = 0; i < 10; i++) {
      const x = cx - 8.12 + i * 0.88;
      beam(m, [x, 3.69, -16.76], [x, 3.69, -5.76 - 0.46 * Math.cos(i * 4.4)], 0.87, 0.42, wood);
    }
    // Its back: a rail that dips in the middle, and rods between.
    const back = (u: number, h: number): P => [cx + (u * 2 - 1) * (8.3 - h * 0.04), h - Math.sin(u * Math.PI) * -1.8, -16.6 - h * 0.09 - Math.sin(u * Math.PI) * 0.9];
    for (const [h, t] of [[25, 1.5], [20.4, 0.8], [12.6, 0.8]]) for (let i = 0; i < 8; i++) beam(m, back(i / 8, h), back((i + 1) / 8, h), 0.6, t * 1.4, wood);
    for (let i = 1; i < 8; i++) beam(m, back(i / 8, 12.6), back(i / 8, 20.4), 0.5, 0.5, wood);
    // The carpenter copied the two ends of her tail. The leaves of
    // beaten copper are let into the crown of the rocking chair.
    const lip = deco({ ...iron, solid: false, tint: 0xe8b26d, glow: 0.61, cell: 2 });
    for (const side of [-1, 1]) {
      const fin = (u: number, t: number): P => {
        const spread = Math.sin(Math.PI * u), h = 25.06 + 1.8 * Math.cos(u * W) + 3.38 * u ** 4;
        return [cx + side * (7.2 * u + (0.36 + 0.75 * spread) * t),
          h + t * (1.45 + 4.3 * Math.sqrt(spread) - 0.55 * u),
          -19.6 + u * 0.64 + t * (0.55 - 0.42 * Math.sin(u * 14))];
      };
      for (let i = 0; i < 18; i++) {
        const a = i / 18, b = (i + 1) / 18;
        for (let j = 0; j < 3; j++) {
          const bottom = j / 3, top = (j + 1) / 3;
          m.quad(fin(a, bottom), fin(b, bottom), fin(b, top), fin(a, top),
            deco({ ...iron, solid: false, tint: j === 0 ? 0x354653 : i % 2 ? 0x58b5ac : 0x356a80, glow: 0.72, double: true }));
        }
        m.bar(fin(a, 1), fin(b, 1), 0.092, lip, 6);
        if (i % 3 === 0) m.bar(fin(a, 0), fin(a, 1), 0.054, lip, 5);
      }
      m.bar(fin(1, 0), fin(1, 1), 0.095, lip, 6);
      turned(m, cx + side * 7.15, 27.69, -19, [[0, 1.03], [0.16, 1.14], [0.29, 1.07], [0.49, 1.02]], 12, lip, { caps: false });
      m.lamp(cx + side * 8, 26, -16.8, 0x62cdd3, 13, 4.5);
      m.lamp(cx + side * 4, 23.7, -21.32, 0x57e5dc, 17, 7.8);
    }
    // Where her fluke comes down. It has come down there once a minute for a long time.
    for (const [i, [r0, r1]] of [[2.6, 3.4], [5.2, 6.4], [8.6, 10], [12.4, 14], [16.6, 18.2]].entries()) turned(m, -0.1, 0, 0.4, [[0, r1], [0.02 + i * 0.001, r1], [0.02 + i * 0.001, r0]], 40, deco({ ...slabs, tint: i % 2 ? 0x6c7c78 : 0x52625e, cell: 6 }), { caps: false });
    r.mark('stitch', 0, 0.2, 8);
    m.box(-0.1, 0, 0, 6.8, 0.35, 6.6, { tex: 'treadplate', tint: 0x9aa39c, cell: 4 }, 'b');
    r.mark('tr-notion-cushion', 1.9, 0.65, 1.7);
    r.mark('spawn.arena', inn[0], inn[1], 20, Math.PI);
    for (const [x, z] of [[-17, 10], [17, 10], [-17, -12], [16, -12]]) {
      bubbles(m, r, x, 0, z, 7, 2.6);
      r.mark('air', x, 0, z);
    }
    flood(m, r, y, { color: 0x104467, clear: 0.93, murk: 0.033, mirror: 0x558e95 });
  },

  /*
   * 72 x 20 x 28. What the water was hiding: a street under a glass roof with the lake lying on it, gardens to every house. In from the Crank Hall at the
   * south, y 0; up a flight at the west to a latch, y 14.
   */
  lowroad(m, r) {
    const y = level(r),
      dry = after(r),
      roof: Coat = { tex: 'algaetile', tint: 0x6aaea6, glow: dry ? 0.54 : 0.35, solid: 'glass', cell: 4 },
      a = chance(m, 4, 8, 15, 16);
    r.floor({ ...silt, tint: dry ? 0x8e8176 : 0x7a8582, cell: 2 });
    walling(r, 8, { high: { ...brick, tint: 0x84786c } });
    // A shallow vault on the pier grid. Even at the haunch there must be room for the
    // lamp-man and his lantern above the top step. A wall plate takes the thrust over the doors.
    const spring = 17.3;
    piers(m, r, 'ns', { to: spring - 0.52 });
    for (const side of [-1, 1]) m.box(0, spring - 0.52, side * 12.96, 70.8, 0.56, 0.96, stone, 'ew' + (side < 0 ? 'n' : 's'));
    barrel(m, r, 'x', spring, 19.3, { coat: roof, ribs: 8, n: 16 });
    for (const t of [3, 6, 10, 13].map(i => i * Math.PI / 16))
      m.box(0, spring + 2 * Math.sin(t) - 0.2, 13.45 * Math.cos(t), 70.8, 0.22, 0.17, deco({ tex: 'plateiron', tint: 0x536265, cell: 4 }), 'ew');
    g.road(m, [[-22, 0.04, 1.2], [-8, 0.04, 0.6], [10, 0.04, 1.6], [35, 0.04, 1]], 5.4, { coat: { ...setts, cell: 1.5 }, kerb: false });
    approach(m);
    c.lamp(m, r, -5.56, 2.26, 13.38, { kind: 'wall', yaw: Math.PI, color: 0xffd8aa, size: 1.3, reach: 9, power: 3.8 });
    const out = r.doors['tr-16'].at;
    // Houses on the north side, their gardens in front of them; on the south, walls with gates.
    const fronts: [number, number, number][] = [[-20, 7, 9.6], [-11, 7.4, 10.8], [-1.6, 7, 9.4], [17, 7.6, 11], [26.4, 7, 10]];
    for (const [i, [x, w, h]] of fronts.entries()) {
      const tint = [0xab9c8a, 0x92b0ab, 0xc4b599, 0xb89784, 0xa3b4b2][i];
      k.house(m, r, x, 0, -9.6, w, h, { deep: 3.8, washed: true, lit: 0.32, bright: 2.3, lamp: 0xffae59, lean: [0.035, -0.02, 0.048, -0.038, 0.02][i], door: x > 0, coat: { ...(i % 2 ? tile : stone), tint, cell: 1.35, foot: 0.5 } });
    }
    const bed = (x: number, z: number, w: number, d: number) => {
      m.box(x, 0, z, w, 0.36, d, { tex: 'drownedoak', tint: 0x9c8c70, solid: 'wood', cell: 99 }, 'b', { ...g.earth, tint: 0x8c7c64, cell: 99 });
    };
    // Everlastings, as they stood when the lake came: as tall as a door, bone dry to look at, and all of them with their heads down towards the road.
    const flower = (x: number, y: number, z: number, h: number, to: number, bloom: Coat, big = 0.42, stalk: Coat = { ...deco({ tint: 0xa89c74, cell: 99 }) }) => {
      const nod = h * (0.2 + a() * 0.16),
        w = big + a() * 0.14,
        side = (a() - 0.5) * 0.7,
        top: P = [x + side, y + h, z + to * nod];
      m.bar([x, y, z], [x + side * 0.3, y + h * 0.62, z + to * nod * 0.12], 0.045, stalk, 3);
      m.bar([x + side * 0.3, y + h * 0.62, z + to * nod * 0.12], top, 0.035, stalk, 3);
      tilted(m, ...top, a() * 3, to * (1.35 + a() * 0.6), side, () => {
        // Two rows of petals, the outer one hanging back as they do when they are over, and a hard middle.
        for (const [n, r0, r1, up, dim] of [[8, 0.2, 1.25, -0.5, 1], [5, 0.12, 0.8, 0.42, 1.14]]) for (let i = 0; i < n; i++) {
          const q = (i / n) * tau + r1,
            e = (0.62 * tau) / n;
          m.tri([Math.sin(q - e) * w * r0 * 2, 0, Math.cos(q - e) * w * r0 * 2], [Math.sin(q + e) * w * r0 * 2, 0, Math.cos(q + e) * w * r0 * 2], [Math.sin(q) * w * r1, up * w, Math.cos(q) * w * r1], { ...bloom, tint: shade(bloom.tint ?? 0xffffff, dim) });
        }
        turned(m, 0, -0.02, 0, [[0, w * 0.4], [w * 0.2, w * 0.2]], 5, { ...bloom, tint: shade(bloom.tint ?? 0xffffff, 0.42) }, { caps: 'top' });
      });
    };
    const dead = (): Coat => ({ tint: shade(0xd6be9c, 0.65 + a() * 0.38), glow: 0.075, solid: false, cell: 99, double: true });
    for (const [x] of fronts) for (const s of [-1.9, 1.9]) {
      bed(x + s, -6, 3, 2.6);
      for (let i = 0; i < 5; i++) flower(x + s + (i - 2) * 0.62 + a() * 0.2, 0.3, -6.6 + (i % 2) * 1.2, 1.5 + a() * 0.9, 1, dead());
    }
    // The judges gave everybody else second. Even the empty bed.
    const deadRibbon = { double: true, solid: false, glow: 0.24, cell: 99 } as const,
      thread = deco({ tex: 'plateiron', tint: 0xffedb5, glow: 0.72 });
    const rosette = (x: number, y: number, z: number, first = false) => {
      const face = first ? 1 : -1,
        ribbon = { ...deadRibbon, tint: first ? 0xff9d32 : 0x60aaa9 },
        silk = { ...deadRibbon, tint: first ? 0xffd575 : 0x9acdc1 },
        ink = deco({ tex: 'plateiron', tint: 0x453347, glow: 0.18 });
      for (const s of [-1, 1]) {
        const hem: P = [x + s * 0.26, y - 0.65, z + face * 0.03];
        for (const e of [-1, 1]) m.tri([x + s * 0.12, y, z], hem, [hem[0] + e * 0.16, y - 0.16, hem[2]], ribbon);
      }
      const pleat = (i: number): P => {
        const a = i * tau / 24, size = i % 2 ? 0.41 : 0.51;
        return [x + size * Math.sin(a), y + size * Math.cos(a), z + (i % 2 ? 0.05 : 0.13) * face];
      };
      for (let i = 0; i < 24; i++) m.tri([x, y, z], pleat(i), pleat(i + 1), i % 2 ? ribbon : silk);
      m.bar([x, y, z], [x, y, z + 0.14 * face], 0.29, ink, 14);
      for (const u of first ? [0] : [-0.09, 0.09]) {
        m.box(x + u, y - 0.16, z + face * 0.155, 0.071, 0.32, 0.04, thread, 'b');
        for (const s of [-1, 1]) m.box(x + u, y + s * 0.15, z + face * 0.155, 0.14, 0.04, 0.04, thread);
      }
    };
    for (const x of [6, 14, 22, 30]) {
      bed(x, 9.4, 4.4, 2);
      rosette(x - 0.24, 0.92, 6.37);
      if (x !== 22) for (let i = 0; i < 5; i++) flower(x + (i - 2) * 0.86, 0.3, 9 + (i % 2) * 0.7, 2 + a() * 0.8, -1, dead());
      m.box(x + 3.9, 0, 6.6, 3, 1.3, 0.4, { ...brick, cell: 99 }, 'b');
      m.box(x - 0.9, 0, 6.6, 4, 1.3, 0.4, { ...brick, cell: 99 }, 'b');
    }
    // Number 4 has no front any more. On its high shelf there is a jar.
    const H = 8;
    gable(m, H);
    for (const [x, y, w, d] of [[H - 1.6, 1.9, 4.2, 1.6], [H + 2, 3.9, 3.2, 2.52]]) {
      c.ledge(m, x, y, -12.9 + d / 2, w, 0.3, d, oak, { top: { ...oak, tint: 0xd5c39e } });
      for (const s of [-1, 1]) b.corbel(m, x + s * w * 0.36, y, -12.89, d - 0.35, 0.28, oak);
    }
    // The last shelf is what is left of the front room. Bring the flower out to
    // the broken edge so there is space behind the hat when looking back out.
    c.ledge(m, H - 1.28, 6, -9.49, 4.05, 0.3, 2.36, oak, { top: { ...oak, tint: 0xd5c39e } });
    // A bare oak prize board. Pin into it from the pavement.
    m.box(H - 1.28, 4.87, -8.46, 2.84, 1.15, 0.29, { ...oak, tint: 0xcda371 }, 'b');
    rosette(H - 1.28, 5.48, -8.28, true);
    for (const x of [H - 3.04, H + 0.46]) {
      beam(m, [x, 5.84, -12.82], [x, 5.84, -8.34], 0.27, 0.32, oak);
      beam(m, [x, 4.69, -12.71], [x, 5.8, -9.14], 0.2, 0.22, oak);
    }
    supper(m, 10.45, -9.84);
    r.mark('tr-notion-seed', H - 1.37, 6.4, -9.15);
    // It is alive. It has what is left of a jar round it, and it is what lights the room.
    const orange = 0xff6a18,
      J = H - 0.02;
    flower(J, 6.33, -9.5, 1.12, 1, { tint: orange, glow: 1.55, solid: false, cell: 99, double: true }, 0.59, deco({ tint: 0x6cb050, glow: 0.3, cell: 99 }));
    jar(m, J, -9.3);
    m.lamp(H, 7.94, -10.63, 0xffac60, 10, 4.3);
    m.lamp(H, 3.8, -8.6, 0xff9952, 11, 3.4);
    r.halo(J, 7.45, -8.85, orange, 4.6, 0.84);
    // Where the show was.
    for (const z of [3.4, 5]) m.box(26, 0, z + 6, 5, 1, 0.9, oak, 'b');
    r.mark('tr-page-road', 25, 1.2, 9.4);
    // Up to the lamp-man's: the road went on, once, as far as his door.
    steps(m, -13.6, 0, out[2], 3.4, out[1], -W, { run: 0.48, base: 0 });
    deck(m, -35.4, out[2] - 2.4, -32.32, out[2] + 2.4, out[1], out[1], stone, 'wb');
    light(m, r, -33, out[1], out[2] - 1.8, 3, { reach: 12, power: 2 });
    // From the houses to the opposite brickwork. The west span clears the stairs.
    for (const [x, h] of [[-25, 10.4], [-12, 7.4], [-2, 7], [16, 7.6], [25, 6.8]]) festoon(m, r, [x, h, x === -25 ? -13.45 : -9.82], [x + 3, h + 0.6, 13.45], 5, { sag: 1.6, lamps: 1 });
    bench(m, -4.6, 0, 4.8, Math.PI);
    pillarBox(m, 10.8, 0.05, -3.2);
    for (const [x, z] of [[-26, -2.6], [-6.6, 4.6], [-1.6, -3], [13, 4.8], [22, -3], [33, 4]]) light(m, r, x, 0, z, 4.2, { reach: 10, power: 1.9, out: x === -1.6 || x === 22 });
    // The lake's own light, through the glass.
    for (const [x, z, strength] of [[-21, 2, 3], [3, -4, 9], [23, 0, 2.5]]) {
      m.lamp(x, 14, z, 0x8cf0d8, 18, strength);
      r.mark('day', x, 14, z);
    }
    m.lamp(4.5, 5, -3, 0x8ce8ce, 13, dry ? 5.8 : 3.8);
    if (dry) {
      for (const [x, z, w, d] of [[-13, 0.7, 12, 3.7], [-2, 1.1, 8, 2.4], [8, 1.6, 11, 4.3], [23, 1.1, 16, 3.6], [6, -3.6, 4.5, 1.9]])
        r.water(x, z < 0 ? 0.035 : 0.116, z, w, d, 0.03, 0x115546, { shallow: true, ragged: 0.95, murk: 0.06, mirror: 0x438d79, flow: [0.03, 0.02] });
    }
    for (const [x, z] of [[-18, 0], [2, 1], [20, 0], [31, -5]]) r.mark('nib', x, 0.1, z);
    if (!dry) flood(m, r, y, { color: 0x075449, clear: 0.39, murk: 0.1, mirror: 0x357f76 });
  },

  /*
   * 20 x 216 x 20. A shaft of planks with a treadwheel in it. In at the bottom, west; the undercroft of Selvage at the south, y 192. The east rail goes
   * through it, and its cage is bolted there. Two places to get off on the way.
   */
  climb(m, r) {
    footfall(m, r, CLIMB[2]);
    r.floor({ ...slabs, tint: 0x526b78 });
    const wall: Coat = { ...oak, tint: 0x496a72, cell: 4 };
    walling(r, 20, { low: { ...dark, cell: 5 }, high: wall });
    r.ceiling({ ...oak, cell: 4 });
    // Timbers round it every eight metres, on the works' own grid.
    for (let h = 24; h < 214; h += 8) {
      if (h > 190 && h < 208) continue;
      for (const s of [-1, 1]) {
        beam(m, [-9.4, h, s * 9.2], [9.4, h, s * 9.2], 0.4, 0.6, { ...oak, solid: false, cell: 6 });
        beam(m, [s * 9.2, h + 0.7, -9.4], [s * 9.2, h + 0.7, 9.4], 0.4, 0.6, { ...oak, solid: false, cell: 6 });
      }
    }
    for (const x of [-3.4, 5.4]) for (const z of [-4.4]) m.box(x, 0, z, 0.5, 214, 0.5, { ...oak, tint: 0xb4b89c, cell: 8 }, 'tb');
    r.mark('lift', 1, 0, 0);
    // The treadwheel's hauling line runs still, from the floor to the roof.
    m.bar([-2.62, 0, LINE], [-2.62, r.h - 0.4, LINE], 0.082, deco({ tex: 'twist', tint: 0xe1bf8a, cell: 12 }), 6);
    const q = r.doors['tr-climb'].at;
    // Landings: a ledge at the south under each stop.
    deck(m, -9.4, 4.4, 9.4, 9.4, q[1], 0.8, oak, 'sew', { ...oak, tint: 0xd0d6c4 });
    for (const x of [-7, 0, 7]) knee(m, x, q[1] - 0.8, 9.4, 4, Math.PI, 0.3);
    light(m, r, -8, q[1], 5.4, 3, { reach: 15, power: 2.2 });
    for (const [i, h] of [[1, CLIMB[1]], [2, CLIMB[2]]]) {
      shelf(m, r, 'n', 0, h, 14, 4.6, { coat: oak });
      light(m, r, i === 1 ? -6 : 6, h, -8.4, 3, { reach: 15, power: 2 });
      r.mark('stop', 0, h, -7.4, 0);
      r.mark('thud', 0, h, -8);
    }
    // The first: where whoever knits it sits, now that it is as long as this. A stool, a basket, a ball for every stripe there is still to do.
    {
      const h = CLIMB[1],
        yarn = [0xff5f78, 0xf2b84c, 0xf4e2c0, 0x5fa8a0, 0xe0485c];
      turned(m, 4.4, h, -7.6, [[0, 1.1], [0.24, 1.24], [0.9, 1.36], [1, 1.3]], 11, { tex: 'drownedoak', tint: 0xe0b878, solid: 'wood', cell: 99 }, { caps: 'bottom' });
      for (const [i, [x, y, z, R]] of [[3.9, 1, -7.8, 0.52], [4.9, 1, -7.3, 0.56], [4.5, 1.05, -8.3, 0.46], [4.4, 1.62, -7.6, 0.5], [2.5, 0, -6.2, 0.48], [6.1, 0, -8.4, 0.6]].entries())
        turned(m, x, h + y, z, [[0, R * 0.4], [R * 0.35, R * 0.92], [R, R], [R * 1.65, R * 0.8], [R * 2, R * 0.2]], 8, deco({ tex: 'stockinet', tint: yarn[i % 5], glow: 0.14, cell: 99 }));
      tube(m, [[2.5, h + 0.1, -5.7], [3.2, h + 0.04, -5.3], [4.4, h + 0.04, -5.6], [5.2, h + 0.04, -5.1]], 0.06, deco({ tex: 'twist', tint: 0xff5f78, glow: 0.2, cell: 99 }), { n: 4 });
      turned(m, 1.8, h, -8.1, [[0, 0.5], [0.12, 0.2], [1, 0.16], [1.1, 0.72], [1.24, 0.72]], 10, { ...oak, tint: 0xe0c898, cell: 99 });
      // Her lamp, on the wall over it: one knits by it, and sees it from the cage a long way before one is there.
      c.lamp(m, r, 4.2, h + 4.4, -9.3, { kind: 'wall', color: 0xffdca0, size: 1.7, reach: 15, power: 6 });
      m.lamp(3, h + 2.6, -5.4, 0xffdca0, 9, 2);
      m.bar([4.9, h + 1.2, -7.8], [6.3, h + 3, -8.6], 0.07, deco({ ...oak, tint: 0xf0dca8, glow: 0.2, cell: 99 }), 5);
      m.bar([5, h + 1.2, -7.6], [7, h + 2.6, -8.3], 0.07, deco({ ...oak, tint: 0xf0dca8, glow: 0.2, cell: 99 }), 5);
    }
    for (const [i, [x, d]] of CALLS.entries()) {
      turned(m, x, CLIMB[i], d, [[0, 0.24], [0.09, 0.22], [0.16, 0.105], [0.61, 0.09], [0.67, 0.12], [0.8, 0.12], [0.86, 0.07]], 8, deco(iron));
    }
    // The second: the wall they were all measured on, every year, and what the last of them were going to take up with them.
    {
      const h = CLIMB[2],
        z = -8.94, chalk = 0xffefbd, red = 0xff4935;
      m.box(-3.4, h, z - 0.31, 2.32, 2.35, 0.62, { ...oak, tint: 0xc7976d, glow: 0.13, cell: 1 }, 'b');
      m.box(-3.4, h + 2.35, z - 0.27, 2.48, 0.13, 0.68, deco(oak), 'b');
      // Chalk catches in the cuts. Each child has a twist of their own colour.
      const stroke = (x: number, y: number, a: number, b: number, w: number, tint: number, layer = 0) => {
        const k = w * 0.5 / Math.hypot(a - x, b - y), dx = (b - y) * k, dy = (x - a) * k,
          at = (u: number, v: number): P => [-3.4 + u, h + v, z + 0.006 + layer * 0.003];
        m.quad(at(x + dx, y + dy), at(a + dx, b + dy), at(a - dx, b - dy), at(x - dx, y - dy),
          deco({ tint, glow: tint === 0x34241c ? 0 : 0.35, cell: 99 }));
      };
      for (const [i, top] of [1.37, 1.66, 1.51].entries()) {
        const x = -1.09 + i * 0.43, wool = [0xffac37, 0x6ae0c1, 0xe89bca][i];
        for (const [j, f] of [0.38, 0.57, 0.71, 0.83, 0.92, 1].entries()) {
          const y = top * f, end = x + 0.25 + 0.06 * Math.sin(j * 3 + i), rise = 0.017 * Math.cos(j + i);
          stroke(x, y - 0.01, end, y + rise - 0.01, 0.04, 0x34241c);
          stroke(x, y, end, y + rise, 0.021, chalk, 1);
          stroke(end, y + rise, end + 0.025, y - 0.095, 0.034, wool, 2);
          stroke(end, y + rise, end + 0.07, y - 0.062, 0.025, wool, 3);
          stroke(end, y + rise - 0.02, end, y + rise + 0.012, 0.032, chalk, 4);
        }
      }
      // The latest child stood here in a hat. The top mark is at Ravel's standing height.
      const draw = (tint: number, w: number, ...pts: number[][]) => {
        for (let i = 1; i < pts.length; i++) stroke(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w, tint, 1 + i % 3);
      };
      draw(chalk, 0.025, [0.38, 0.86], [0.41, 0.68], [0.54, 0.6], [0.68, 0.63], [0.78, 0.74], [0.77, 0.86]);
      for (const s of [-1, 1]) {
        const x = 0.58 + s * 0.08;
        draw(chalk, 0.034, [x, 0.8], [x, 0.74]);
        draw(chalk, 0.029, [x, 0.58], [x + s * 0.15, 0.4], [x + s * 0.23, 0.46]);
        draw(chalk, 0.033, [x, 0.25], [x + s * 0.03, 0.076], [x + s * 0.13, 0.06]);
      }
      draw(chalk, 0.03, [0.46, 0.57], [0.39, 0.25], [0.77, 0.24], [0.7, 0.58]);
      draw(red, 0.056, [0.39, 0.58], [0.74, 0.56], [0.83, 0.36]);
      draw(red, 0.046, [0.24, 0.85], [0.46, 0.87], [0.74, 0.86], [0.93, 0.82]);
      draw(red, 0.048, [0.38, 0.86], [0.46, 1.03], [0.61, 1.06], [0.75, 1.02], [0.81, 0.85]);
      stroke(0.29, 1.09, 1.07, 1.08, 0.026, red, 5);
      for (const [x, y, d, w, t, tint] of [[3.6, 0, -8.3, 2.6, 0.9, 0xd0704c], [3.8, 0.9, -8.2, 2, 0.7, 0x74a498], [1.5, 0, -8.5, 1.3, 1.5, 0xe0b064]]) {
        m.box(x, h + y, d, w, t, 1.3, { ...oak, tint, cell: 99 }, 'b');
        for (const e of [-0.3, 0.3]) m.box(x + e * w, h + y, d, 0.14, t + 0.03, 1.34, deco({ tint: 0x4c3c2c, cell: 99 }), 'b');
      }
      m.lamp(-1.6, h + 3.4, -6.2, 0xffdca0, 10, 2.6);
      turned(m, 3.8, h + 1.6, -8.2, [[0, 0.62], [0.06, 0.6], [0.08, 0.32], [0.46, 0.28], [0.52, 0]], 10, deco({ tex: 'greyfelt', tint: 0x7c8c74, cell: 99 }));
    }
    light(m, r, -7.4, 0, 3, 3.4, { reach: 14, power: 2.2 });
    light(m, r, 7.4, 0, -7, 3.4, { reach: 14, power: 1.8 });
    // The scarf. Somebody down there has been at it for eleven generations and has had it hung up out of the wet, as it grew: it goes with one all the way.
    const S = 18,
      ROW = 3,
      // It sways, in straight pieces, so that what is knitted in lies on it.
      sway = (h: number) => { const k0 = Math.floor((h - 2.6) / ROW + 1e-6), t = (h - 2.6) / ROW - k0, at = (n: number) => [8.75 - Math.sin(n * 0.7) * 0.2, Math.sin(n * 0.26) * 0.5], [p, q] = [at(k0), at(k0 + 1)]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; },
      pink = [0xff5f78, 0xf4e2c0, 0xe0485c, 0xf2b84c, 0xff7f8c, 0x5fa8a0, 0xff5f78, 0xf4e2c0, 0xd84a58, 0xf2b84c, 0xff6f84],
      face = (z: number, h: number): P => [sway(h)[0], h, z + sway(h)[1]],
      knit = (tint: number, glow = 0.12): Coat => ({ tex: 'stockinet', tint, glow, solid: false, cell: 6, uv: 1.6 });
    KNIT.forEach((picture, i) => {
      const y0 = 2.6 + i * S,
        last = i === KNIT.length - 1,
        ground = knit(pink[i], 0.27),
        figure = deco({ ...knit(i % 2 ? 0x772947 : 0xfff0d4, 0.5), cell: 99 });
      for (let j = 0; j < (last ? 4 : 6); j++) {
        const [h0, h1] = [y0 + ROW * j, y0 + ROW * (j + 1)];
        for (const [a, e] of [[-3.2, 0], [0, 3.2]]) m.quad(face(a, h0), face(e, h0), face(e, h1), face(a, h1), ground);
      }
      // A stripe where one leaves off and the next begins.
      if (!last) for (const [h, w, t] of [[S - 1.1, 0.5, 0xfff0d4], [S - 0.35, 0.5, 0x7c2438]]) {
        const lift = (p: P): P => [p[0] - 0.05, p[1], p[2]];
        m.quad(lift(face(-3.2, y0 + h)), lift(face(3.2, y0 + h)), lift(face(3.2, y0 + h + w)), lift(face(-3.2, y0 + h + w)), { ...figure, tint: t });
      }
      family(m, face, y0, i);
      const rows = picture.split('|');
      rows.forEach((row, n) => {
        const u = 0.48,
          t = 0.92,
          h = y0 + (last ? 3 : 4) + (rows.length - 1 - n) * t;
        for (const run of row.matchAll(/#+/g)) {
          // North is to the left of whoever looks at it.
          const [a, e] = [-2.88 + run.index * u, -2.88 + (run.index + run[0].length) * u],
            p = (z: number, y: number): P => { const q = face(z, y); return [q[0] - 0.08, q[1], q[2]]; };
          m.quad(p(a, h), p(e, h), p(e, h + t), p(a, h + t), figure);
        }
      });
      m.lamp(4.6, y0 + 7, 0.6, [0xffb878, 0xffd0a0, 0xffdcb4, 0xffe6c8][Math.min(3, Math.floor(i / 3))], 14, 3 + i * 0.2);
    });
    for (let i = 0; i < 14; i++) {
      const [x, , z] = face(-3 + i * 0.46, 2.6);
      m.bar([x, 2.7, z], [x - 0.1, 0.9 + (i % 3) * 0.2, z + Math.sin(i * 2) * 0.12], 0.09, deco({ tex: 'twist', tint: i % 2 ? 0xfff0d4 : 0xff5f78, glow: 0.15, cell: 99 }), 4);
    }
    // The needles are still in it, and what is left of the ball is on the landing.
    const brim = 2.6 + 10 * S + 4 * ROW;
    for (const [a, e] of [[-5, 4.6], [5.2, -3.4]]) {
      m.bar([8.4, brim - 0.5 + (a > 0 ? 0.5 : 0), a], [8.5, brim + 0.2, e], 0.13, deco({ ...oak, tint: 0xf0dca8, glow: 0.2, cell: 99 }), 6);
      turned(m, 8.4, brim - 0.75 + (a > 0 ? 0.5 : 0), a, [[0, 0.1], [0.25, 0.3], [0.5, 0.1]], 8, deco({ tint: 0xf0482e, glow: 0.3, cell: 99 }));
    }
    r.mark('needles', 7.4, brim, 1);
    // Ropes and what hangs on them: the weights that make a wheel light enough for one hare.
    for (const [x, z, h] of [[-8.4, -3, 30], [-8.4, 2.4, 84], [8.4, -7.4, 52], [8.4, 7, 120], [-8.4, 0, 150]]) {
      m.bar([x, h + 2.2, z], [x, 214, z], 0.07, deco({ ...iron, tint: 0xa89878, cell: 99 }), 4);
      turned(m, x, h, z, [[0, 0.5], [0.2, 0.62], [1.6, 0.56], [2, 0.2], [2.3, 0.12]], 10, deco({ ...iron, cell: 99 }));
    }
    for (let h = 32; h < 188; h += 32) c.lamp(m, r, 9.38, h, -5, { kind: 'wall', yaw: -W, color: k.hue.lamp });
    for (const h of [36, 96, 156]) m.lamp(6, h, 6, 0xa8d8cc, 26, 0.7);
    // Day, or as good as: the top is where it gets light.
    c.daylight(m, null, 0, 215.2, 0, 9, 8, { down: 24, color: 0xfff0d0, power: 9, n: 2 });
    m.lamp(3, 200, -1, 0xfff0d0, 22, 5);
    m.lamp(-4, 197, 6, 0xffe6c0, 13, 3);
  },
};
export default shapes;
