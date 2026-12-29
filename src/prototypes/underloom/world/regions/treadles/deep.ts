/** Scenery under the water: First Sump (sump.ts), Crank Hall, the two Treadles, the Eel Race. The axle runs through four of them, at one height in the world. */
import type { ShapeKit, Shapes } from '../../types';
import { breach, fallen, LAID, wedged } from './breach';
import { cheeks, cutwater, stairLight } from './crossings';
import { propped } from './jaw';
import { sump } from './sump';
import { gutters, sole } from './oilers';
import { bench, cradle, festoon, guide, pillarBox, tramcar, wool } from './town';
import { after, arches, b, barrel, beam, bubbles, c, chance, cup, dark, deck, deco, flood, HUE, iron, k, level, light, lines, oak, piers, setts, shade, silt, slabs, spline, steps, stone, tile, tube, turned, walling, type Box, type Coat, type Mason, type P } from './bed';

const W = Math.PI / 2,
  tau = Math.PI * 2,
  trim: Coat = { ...iron, solid: false, cell: 99 };
/** Where the left pedal hangs and how it lies: jammed down, and let go. */
export const LEFT = { hinge: [-6, 29, 22.4] as P, wide: 17, long: 44, down: 0.37, up: 0.05 };
/** The right one: the lid over a room full of air. */
export const RIGHT = { hinge: [0, 22, -16.6] as P, wide: 50, long: 27.6, down: 0, up: -0.24, inside: [8.6, 21] as [number, number] };
/** The crankshaft: middle of its line, how far it throws, and where its elbows stand. */
export const CRANK = { y: 12.4, z: [-34, -10, 14, 38], s: 24, turn: [0.5, 2.1, 3.7, 5.3] };

/** As the lake falls the street drains blow back. Walk right through the escaping air in lead soles. */
function blowback(m: Mason, r: ShapeKit, x: number, y: number, z: number) {
  bubbles(m, r, x, y, z, 5.6, 5);
  turned(m, x, y + 0.15, z, [[0, 0.23], [0.04, 0.22]], 10, deco({ tint: 0xc2fff3, glow: 1 }));
  r.halo(x, y + 0.22, z, 0x99ffeb, 1.6, 0.44);
}

/** A pair of ribbed lamps on the jambs. Seen end-on, their brass caps pick out the sill below the water. */
function returnLights(m: Mason, x: number, y: number, z: number, yaw: number) {
  const rim = deco({ ...trim, tint: 0xd19559, glow: 0.36, cell: 99 });
  m.at(x, y, z, yaw, () => {
    for (const side of [-1, 1]) {
      const u = side * 2.08;
      m.box(u, 0, 0.06, 0.78, 5.7, 0.28, trim, 'bn');
      turned(m, u, 0.48, 0.37, [[0, 0.21], [0.3, 0.28], [4.49, 0.28], [4.84, 0.14]], 8, deco({ tint: 0xffdc8e, glow: 1 }));
      for (let i = 0; i < 5; i++) turned(m, u, 0.5 + i * 1.14, 0.37, [[0, 0.34], [0.13, 0.34]], 8, rim);
    }
    m.lamp(0, 3.6, 1.6, 0xffca82, 11, 3.8);
  });
}

const shapes: Shapes = {
  firstsump: sump,

  /*
   * 44 x 40 x 104. A street under water with a crankshaft lying over it. The stair's foot comes in at the west, y 4, the Eel Race at the west, y 8; the
   * Treadles at the east and south and the chapel at the north, y 0. A tram line on arches at y 20 is eleven metres down before she lifts her foot, and
   * just out of the water after; it goes north to the Low Road.
   */
  crankhall(m, r) {
    const y = level(r),
      dry = after(r),
      holes: Box[] = [];
    r.floor({ ...silt, cell: 4 });
    const mill: Coat = { ...dark, cell: 5, uv: LAID };
    walling(r, 28, { low: mill });
    piers(m, r, 'ew', { to: 29, thick: 2, out: 1, coat: { ...dark, foot: 0.2, uv: LAID } });
    barrel(m, r, 'z', 28, 39.3, { coat: { ...tile, foot: 0, cell: 5 }, ribs: 16 });
    for (const [x, w] of [[-4, 9]]) deck(m, x - w / 2, -51.4, x + w / 2, 46, 0.12, 0.12, setts, 'b', { ...setts, cell: 4 });
    // What bears the shaft: a pair of iron cradles under every elbow. The shaft itself turns, so `live` makes it.
    CRANK.z.forEach((z) => {
      for (const s of [-1, 1]) cradle(m, 0, z + s * 9, CRANK.y, CRANK.s * 0.07);
    });
    r.mark('crank', 0, CRANK.y, 0);
    // Lamps under every elbow, for whoever oiled it: from the street the shaft is lit from below, all the way along.
    for (const z of CRANK.z) {
      m.lamp(-3.4, 5, z, k.hue.lamp, 18, 6.3);
      m.lamp(4, 3.4, z + 4, 0xffaf65, 16, 4.7);
      m.lamp(6, 15, z, 0x48c9f3, 20, 5.4);
    }

    // The tram.
    const T = 20,
      tram: Coat = { ...stone, tint: 0xb4beae, cell: 4 };
    arches(m, [15.6, T, 46], [15.6, T, -29], 4.6, T, 15, tram);
    // Its last bay is a trestle, on legs one can see between: whoever comes in from the north looks straight down the street.
    deck(m, 13.3, -44, 17.9, -29, T, 0.9, tram, 's');
    deck(m, -3.4, -51.4, 17.9, -44, T, 0.9, tram, 'n');
    const leg: Coat = { ...iron, solid: 'metal', cell: 4 };
    for (const [x, over] of [[-2.6, 1.6], [6.2, 1.8], [17.2, 0]]) {
      beam(m, [x + over, 0, -44.6], [x, T - 0.8, -44.6], 0.5, 0.6, leg);
      beam(m, [x + over * 0.4, T * 0.6, -44.6], [x + 3.4 * (x > 9 ? -1 : 1), T - 0.8, -44.6], 0.3, 0.4, leg);
    }
    for (const x of [13.7, 17.5]) beam(m, [x, 10, -30.8], [x, T - 0.8, -40], 0.4, 0.6, leg);
    for (const s of [-0.7, 0.7]) beam(m, [15.6 + s, T + 0.05, 45], [15.6 + s, T + 0.05, -47], 0.12, 0.14, deco({ ...iron, tint: shade(k.hue.iron, 1.4) }));
    tramcar(m, r, 15.6, T + 0.16, 30, { yaw: W, lit: true });
    bench(m, 13.9, T, 20, W);
    pillarBox(m, 13.8, T, 16.6);
    // Who lived under the arches.
    for (const [z, w, h] of [[38.5, 7, 11], [8.5, 8, 12.4], [-21.5, 7.4, 11.6]]) k.house(m, r, 15, 0, z, w, h, { yaw: -W, deep: 3.4, lit: 0.6 });
    // Between the pairs of bearings, clear of the whole throw. The last line hooks under the tram stair.
    for (const [a, end] of [[[-17.6, 9, -22], [15.2, 9.6, -22]], [[-21.5, 10, 2], [13.7, 10.6, 1.4]], [[-21.5, 10, 26], [10.52, 11.64, 26]]] as [P, P][])
      festoon(m, r, a, end, 9, { sag: 2.7, lamps: 2 });
    for (const z of [40, 8, -24]) light(m, r, 13.6, T, z, 4, { reach: 14, power: 1.6 });
    // Stone treads in a pair of iron channels. A knee runs out of each pier, leaving the houses clear.
    const run = steps(m, 11.6, 0.1, 46.6, 2.6, T, Math.PI, { run: 0.6, coat: tram }),
      stringer = deco({ tex: 'plateiron', tint: 0x91a39c, glow: 0.16, uv: 3 }),
      brass = deco({ tint: 0xc4894b, glow: 0.28 });
    for (const x of [10.51, 12.69]) {
      beam(m, [x, 0.23, 45], [x, T - 0.74, 46.6 - run], 0.48, 0.74, stringer);
      const edge = x + (x < 11.6 ? -0.24 : 0.24);
      beam(m, [edge, 0.12, 45], [edge, T - 0.85, 46.6 - run], 0.06, 0.12, brass);
    }
    // A landing to turn on, flush with the last tread and the projecting coping of the viaduct.
    m.box(11.675, T - 1.1, 46.6 - run - 0.79, 2.75, 1.1, 1.58, tram, 'se', slabs);
    beam(m, [10.55, T - 1.31, 46.6 - run - 1.4], [10.55, T - 1.31, 46.6 - run + 0.38], 0.46, 0.46, stringer);
    m.box(11.96, T - 1.47, 46.6 - run - 0.86, 3.4, 0.41, 0.86, stringer);
    for (const z of [31, 16]) {
      const h = 0.1 + (46.6 - z) / run * (T - 0.1) - 1.23;
      m.box(12, h - 0.54, z, 3.8, 0.54, 1.4, stringer);
      for (const off of [-0.48, 0.48]) beam(m, [13.6, h - 3.7, z + off], [10.6, h - 0.42, z + off], 0.32, 0.45, stringer);
    }

    // Doors that aren't at the bottom.
    const [s, e] = [r.doors['tr-5'].at, r.doors['tr-9'].at];
    // Which door is which: a left sole over the left one's, a right one over the right one's, as a cobbler has it.
    const [left, right, north] = [r.doors['tr-6'].at, r.doors['tr-7'].at, r.doors['tr-8'].at],
      toe = left[2] - 2.4,
      enamel = deco({ tint: 0x92372b, glow: 0.18 });
    for (const [x, h, z, yaw, side] of [[10.16, 7.45, toe, -W, 1], [right[0] + 1, 8.6, 50.9, Math.PI, -1]] as const) {
      // Toe and heel lights in one enamelled case, narrow at the instep.
      m.at(x, h, z, yaw, () => {
        const outline = [[-3.2, 0.12, 0.35], [-2.8, 0.12, 0.8], [-2.1, 0.12, 0.9], [-1.16, 0.1, 0.69], [-0.4, 0, 0.99], [0.7, -0.19, 1.21], [1.58, -0.31, 1.22], [2.52, -0.45, 0.9], [3.04, -0.48, 0.35]],
          at = (i: number, e: number, depth = -0.04): P => [side * outline[i][1] + e * outline[i][2], outline[i][0], depth];
        for (let i = 1; i < outline.length; i++) {
          m.quad(at(i - 1, -1), at(i - 1, 1), at(i, 1), at(i, -1), enamel);
          m.quad(at(i, -1, -0.24), at(i, 1, -0.24), at(i - 1, 1, -0.24), at(i - 1, -1, -0.24), enamel);
          m.quad(at(i, -1), at(i, -1, -0.24), at(i - 1, -1, -0.24), at(i - 1, -1), enamel);
          m.quad(at(i, 1), at(i - 1, 1), at(i - 1, 1, -0.24), at(i, 1, -0.24), enamel);
        }
        const last = outline.length - 1;
        m.quad(at(0, 1), at(0, -1), at(0, -1, -0.24), at(0, 1, -0.24), enamel);
        m.quad(at(last, -1), at(last, 1), at(last, 1, -0.24), at(last, -1, -0.24), enamel);
        // The tread of a lead sole, across the ball of the foot and the heel.
        for (const [up, over, width] of [[-2.28, 0.12, 1.56], [0.52, -0.13, 2.16], [1.06, -0.23, 2.26], [1.6, -0.3, 2.25]]) m.box(side * over, up, -0.015, width, 0.105, 0.13, enamel);
      });
      sole(m, x, h, z, yaw, 6, side, { tint: 0x975c42, glow: 0.09 }, true);
      r.mark(side > 0 ? 'leftSole' : 'rightSole', x, h, z, yaw);
      const path: P[] = side === 1
        ? [[-10, 0, 15.8], [-6, 0, 18.1], [1, 0, 19.7], [7, 0, 20], [12, 0, 22.5], [18, 0, 25.8], [21, 0, 26.3]]
        : [[-10, 0, 17], [-11.4, 0, 24], [-13.5, 0, 31], [-16.8, 0, 41], [-18.7, 0, 51]];
      const lamps = spline(path, side > 0 ? 16 : 19);
      // Leave the Chapel wool here, over the broken kerb of the first landing.
      if (side > 0) lamps.unshift([-19.1, 4, 11.7], [-17.45, 4, 12.2], [-16, 4, 12.88], [-12.3, 0, 15.2]);
      for (const [u, h, v] of lamps) {
        const ground = u > -8.5 && u < 0.5 ? 0.12 : h;
        turned(m, u, ground - 0.02, v, [[0, 0.27], [0.09, 0.21]], 8, deco({ ...trim, tint: 0xc7884e }), { caps: 'top' });
        r.mark(side > 0 ? 'leftLamp' : 'rightLamp', u, ground + 0.07, v);
      }
    }
    // Hung from the near channel so the steps cannot cut the toe off. The other is bolted to the wall.
    for (const off of [-0.84, 0.12]) {
      const z = toe + off;
      m.bar([10.3, 9.74, z], [10.43, 0.1 + (46.6 - z) / run * (T - 0.1) - 0.99, z], 0.07, brass, 5);
    }
    for (const y of [6.6, 10.3]) m.box(right[0] + 1, y, 51.24, 0.6, 0.24, 0.64, stringer);
    // The last cup is built into the wall. The swimmer goes under its lip, with a pocket of air above.
    const mouth = north[0], lip = 3.22,
      china = deco({ ...tile, tint: 0xebdfce, glow: 0.28, solid: false, uv: 1.7 }),
      rolled = deco({ ...iron, tint: 0xe2af70, glow: 0.37, solid: false }),
      crown = (i: number, a: number, h: number): P => [mouth + a * Math.cos(i * Math.PI / 16), lip + h, -51.56 + a * Math.sin(i * Math.PI / 16)],
      bell = [[2.44, 0], [2.35, 1.2], [1.98, 1.97], [1.36, 2.53], [0.66, 2.88], [0, 2.94]];
    for (let i = 0; i < 16; i++) {
      for (let j = 1; j < bell.length; j++) {
        const [a, h] = bell[j - 1], [d, k] = bell[j];
        if (d) m.quad(crown(i, a, h), crown(i, d, k), crown(i + 1, d, k), crown(i + 1, a, h), { ...china, double: true });
        else m.tri(crown(i, a, h), crown(i, d, k), crown(i + 1, a, h), { ...china, double: true });
      }
      m.quad(crown(i, 2.44, 0), crown(i + 1, 2.44, 0), crown(i + 1, 1.7, 0.09), crown(i, 1.7, 0.09), { ...china, double: true });
    }
    for (const [a, h] of [[2.44, 0], [2.4, 0.34], [1.34, 2.54]]) tube(m, Array.from({ length: 17 }, (_, i) => crown(i, a, h)), h === 0 ? 0.14 : 0.067, rolled, { n: 6 });
    for (const side of [-1, 1]) {
      const post = mouth + side * 2.05;
      m.box(post, 0, -51.03, 0.72, lip, 1.09, mill, 'bn');
      m.box(post, lip - 0.36, -50.97, 0.93, 0.33, 1.24, rolled, 'n');
    }
    holes.push([mouth - 1.71, lip + 0.1, -51.54, mouth + 1.71, lip + 1.16, -49.85]);
    r.mark('bubbles', mouth + 0.86, lip + 0.06, -49.17, 4.6);
    m.lamp(mouth, lip - 0.55, -49.82, 0xcdf9ff, 6, 3.2);
    // The way north is violet, as the window behind it is.
    for (const e_ of [-2.6, 2.6]) m.lamp(north[0] + e_, 3, -49, 0xc08ae0, 11, 3);
    r.halo(north[0], 2.6, -50.6, 0xb48ae0, 4, 0.4);
    // The wool: in from the sump, up the street between the elbows, and out to the north.
    wool(m, [...spline([[-22, 4.2, 10.3], [-20, 4.16, 10.2], [-17.6, 4.16, 11], [-15, 4.16, 9.4], [-13.2, 4.16, 8.2], [-12.3, 4.2, 7.9], [-11.85, 3.9, 7.8], [-11.75, 3.2, 7.7], [-11.8, 1.6, 7.4], [-11.6, 0.4, 7], [-11, 0.16, 6.3], [-9.6, 0.16, 5]], 30), [-7.4, 0.28, 1], [-7.8, 0.28, -4], [-6, 0.28, -9], [-6.8, 0.28, -15], [-5.2, 0.28, -21], [-6.4, 0.28, -27], [-6, 0.28, -32], [-2.6, 0.28, -34.4], [1.4, 0.16, -34], [5.4, 0.16, -36.6], [7.6, 0.16, -41], [10.6, 0.16, -43.4], [12.6, 0.16, -46.6], [14, 0.16, -49], [14.2, 0.16, -51.9]]);
    // One more of the steps in the Sump: the piece of the last one that went through the wall. It fills the corner between the wall and the next house, and
    // runs out to a point beside the wool. The stair is as old as the street, and still goes up to it on the north.
    const riser: Coat = { ...stone, tint: 0xa4b8ac, cell: 4 };
    m.prism([[-22, 5.2], [-22, 16.35], [-17.4, 16.35], [-13.2, 9.4], [-12, 6.4], [-12.6, 5.2]], 0, s[1] - 0.72, riser);
    // What came down out of the wall went over its edge, and took a bite of the kerb along.
    for (const part of [[[-22, 5.2], [-22, 16.35], [-17.4, 16.35], [-15.95, 13.95], [-16.1, 12.7]], [[-22, 5.2], [-16.1, 12.7], [-15, 12.38], [-13.2, 9.4], [-12, 6.4], [-12.6, 5.2]]] as [number, number][][]) m.prism(part, s[1] - 0.74, s[1], riser, slabs);
    const kerb = deco({ ...stone, tint: 0xe4ecd4, cell: 99 });
    tube(m, [[-17.3, 3.58, 16.4], [-15.98, 3.58, 14.2]], 0.35, kerb, { n: 8 });
    tube(m, [[-14.78, 3.58, 12.2], [-13.12, 3.58, 9.44], [-11.9, 3.58, 6.36], [-12.56, 3.58, 5.12], [-16.6, 3.58, 5.12]], 0.35, kerb, { n: 8 });
    steps(m, -19, 0, -1.4, 4.8, s[1], 0, { run: 0.6, base: 0 });
    breach(m, r, 'tr-5', { down: s[1], wall: 28, up: 25, coat: mill, pier: { wide: 2, out: 1, at: 1.7 }, gone: { left: [1], right: [4], ring: [2, 3], slid: 7 } });
    light(m, r, -18.7, s[1], 15.3, 3.4, { reach: 15, power: 3 });
    fallen(m, -13.5, 0.15, 13.3, [0.9, -0.5, 0.22], mill, [[-1.5, [1.2, 1.4]], [-1.2, [1.5, 0.9]], [-0.6, [1.3]]]);
    wedged(m, -11.4, 0.12, 11.5, [0.4, -1.1, 0.5], mill);
    // The way out to the race hangs on the wall, on two posts, and the stair to it is open underneath: from the door to the Right Treadle one looks through.
    deck(m, -21.4, e[2] - 3, -18, e[2] + 3, e[1], 0.8, stone, 'w');
    for (const z of [-2.2, 2.2]) b.corbel(m, -21.38, e[1] - 0.8, e[2] + z, 2.6, 1, stone, { yaw: W });
    steps(m, -19.9, 0, e[2] - 16.2, 2.8, e[1], 0, { run: 0.6 });
    for (const [z, h] of [[-9.4, 3], [-5.4, 5.6]]) m.box(-19.9, 0, e[2] + z, 0.8, h, 0.8, stone, 'tb');
    // Fronts along the west side, between the doors.
    for (const [z, w, h] of [[-44, 7, 13], [-36.4, 6, 11], [-28.6, 7, 14], [-20.4, 6.4, 12], [-12.4, 6, 11], [18.8, 5, 12]]) k.house(m, r, -17.4, 0, z, w, h, { yaw: W, deep: 4, lit: 0.45 });
    for (const [x, z, yaw] of [[-10.4, -20, W], [-10.4, 3.6, W], [6.6, 14, -W], [6.6, -29, -W]]) bench(m, x, 0, z, yaw);
    pillarBox(m, -10.2, 0, -39);
    for (const [a, e] of [[[-17.1, 5, -48], [-17.1, 5, -10]]] as [P, P][]) k.weeds(m, a, e, 5);
    // The lamps, lit all the way down it.
    for (const [x, z] of [[-9.4, -44], [5.6, -36], [-9.4, -26], [5.6, -16], [-9.4, -4], [5.6, 6], [-9.4, 18], [5.6, 27], [-9.4, 33], [-13, 48]]) light(m, r, x, 0.1, z, 5.6, { reach: 18, power: 2.4 });
    holes.push(cup(m, r, -11.8, 0, -8), cup(m, r, 6.2, 0, 21), cup(m, r, -12.4, 0, 45, { tint: 0xd8e6ee }), cup(m, r, 8, 0, -47.4, { tint: 0xf4e4c8 }));
    bubbles(m, r, -6.6, 0.1, -32, 12);
    if (dry) {
      // Both thresholds, then the width of the cobbled street between them.
      blowback(m, r, mouth, 0, -49.4);
      for (const x of [-7, -3.6, -0.2]) blowback(m, r, x, 0.12, -3);
      blowback(m, r, right[0], 0, 49.6);
    }
    // The big wheel that a patch goes round on, once it does go round.
    r.mark('wheel', -13.4, 20.6, 24);
    m.box(-17.6, 19.6, 24, 7.6, 2, 2, iron, 'w');
    r.mark('pike', -4, 4, -20);
    r.mark('eel', 8, 9, -28);
    r.mark('eel', -8, 7, 38);
    for (const [x, h, z] of [[-6, 3, -40], [4, 6, -20], [-7, 5, 2], [6, 4, 30], [-5, 9, 44]]) r.mark('glim', x, h, z);
    for (const [x, z] of [[-4, -26], [-4, 26]]) r.mark('thud', x, 0.2, z);
    m.lamp(0, 35, -30, 0xa8d8cc, 30, 0.9);
    m.lamp(0, 35, 20, 0xa8d8cc, 30, 0.9);
    gutters(m, r);
    flood(m, r, y, { holes, color: HUE.crank, murk: 0.042, mirror: 0x2c5866 });

    // Before: an iron flap over the way to the street, held shut by nothing but what the water in here weighs. After, it hangs open.
    const q = r.doors['tr-15'].at;
    r.mark('flap', q[0], q[1] + r.doors['tr-15'].high, q[2] + 0.7);
    if (!dry) m.lamp(q[0], q[1] + 2, q[2] + 3, k.hue.lamp, 9, 1.4);
  },

  /*
   * 40 x 36 x 52. A pedal hung on the axle at the south, its free end jammed down at the north by a chock. In from the Crank Hall at the west, y 16; the
   * Dyeworks' sluice at the east, y 24. The pedal, the chock and its two ropes move, so `live` makes them.
   */
  left(m, r) {
    const y = level(r),
      door = r.doors['tr-6'].at,
      sluice = r.doors['dy-sluice'].at;
    r.floor(silt);
    walling(r, 26);
    piers(m, r, 'nsew', { to: 30, thick: 1.8, out: 0.9 });
    r.ceiling({ ...tile, foot: 0 });
    for (const z of lines(r, 2, 8)) if (z < 20) {
      // Recess the last few metres into the vault over the sluice.
      // Otherwise the return camera comes up inside the beam.
      const end = Math.abs(z - sluice[2]) < 7 ? 12.6 : 19.4;
      beam(m, [-19.4, 34.8, z], [end, 34.8, z], 1, 1.4, { ...iron, solid: false });
      if (end < 19) {
        m.box(end, 34.28, z, 0.44, 1.14, 1.6, deco(iron), 't');
        m.box(16, 35.13, z, 6.81, 0.29, 1.38, deco(iron), 'et');
      }
    }
    // The two journals are held against the long timber axle which comes through the south wall.
    const casting = deco({ tex: 'plateiron', tint: 0xb2c4bc, glow: 0.18, uv: 3 }),
      liner = deco({ tex: 'plateiron', tint: 0xffce74, glow: 0.47 });
    for (const side of [-1, 1]) {
      const x = LEFT.hinge[0] + side * 9.7;
      beam(m, [x, 28.2, 22.6], [x, 30.2, 25.3], 1.54, 2, casting);
      c.tilted(m, x, 28.2, 22.55, 0, 0, -side * W, () => {
        turned(m, 0, -0.69, 0, [[0, 1.52], [0.09, 1.97], [1.28, 1.97], [1.36, 1.52]], 14, casting, { caps: false });
        turned(m, 0, 0.64, 0, [[0, 1.78], [0.24, 1.73], [0.33, 1.44], [0.34, 0.52]], 14, liner);
      });
    }
    // In at the door, and along the west wall to where the pedal's free end is.
    returnLights(m, -19.4, door[1], door[2], W);
    // In the same jambs a pair of channels take the spillway shutter.
    // Its runners stay outside the waterway when the counterweight lifts.
    const dz = door[2], sill = door[1] + 6;
    m.box(-19.33, sill, dz, 0.16, 8, 5.14, deco({ tint: 0x90e6e1, glow: 0.96 }), 'wnsbt');
    for (let i = -3; i <= 3; i++) m.box(-19.19, sill, dz + i * 0.68, 0.16, 8, 0.14, casting, 'wbt');
    for (const j of [-1, 1]) {
      m.box(-18.89, sill - 0.46, dz + j * 2.81, 1.14, 12.78, 0.34, casting, 'w');
      m.box(-18.35, sill - 0.4, dz + j * 2.68, 0.14, 12.42, 0.18, liner, 'w');
    }
    for (const h of [sill - 0.33, sill + 3.92, sill + 8, sill + 12]) m.box(-19.25, h, dz, 0.4, 0.33, 5.32, casting, 'w');
    m.bar([-18.75, 34.7, dz - 3.18], [-18.75, 34.7, dz + 3.18], 0.69, casting, 14);
    for (const z of [-8, -5]) c.lamp(m, r, -19.3, 17.6 + 0.46 * (z + 5), z, { kind: 'wall', yaw: W, reach: 6, power: 1.65 });
    deck(m, -19.4, -3, -17.2, 3, door[1], 1.2, stone, 'w');
    b.corbel(m, -19.38, door[1] - 1.2, 0, 2, 3, stone, { yaw: W });
    steps(m, -18.3, 12.4, -10.6, 2.2, door[1], 0, { run: 0.76, coat: stone });
    deck(m, -19.4, -25.4, 6, -21, 12.4, 1.2, stone, 'nw');
    deck(m, -19.4, -21, -17.2, -10.6, 12.4, 1.2, stone, 'w');
    for (const x of [-15, -6, 3]) m.box(x, 0, -23.2, 2, 11.2, 3, dark, 'tb');
    // On from there along the north wall, up to the sluice: a slope with a handrail, where the dyers' cart came down.
    steps(m, 6, 12.4, -23.2, 4.2, 18.8, W, { run: 0.6, coat: stone });
    deck(m, 16.8, -25.4, 19.4, -20.6, 18.8, 1.2, stone, 'en');
    m.box(18, 0, -23.8, 2.4, 17.6, 3.2, dark, 'tb');
    const run = steps(m, 18, 18.8, -20.6, 2.7, sluice[1], 0, { run: 0.55, coat: stone });
    deck(m, 16.65, -20.6 + run, 19.35, sluice[2] - 2.6, sluice[1], 1.1, stone, 'ns');
    r.mark('spawn.dy-sluice', 17.38, sluice[1] + 0.12, sluice[2] - 0.78, -2.25);
    stairLight(m, r, 15.07, sluice[1], sluice[2] - 2.13, 33.04);
    for (const x of [16.72, 19.22]) {
      const top: P = [x, sluice[1] + 0.91, -20.6 + run];
      const foot: P = [x, 19.76, -20.56];
      for (const [a, h, z] of [foot, top]) m.bar([a, h - 1.12, z], [a, h + 0.14, z], 0.12, casting, 7);
      m.bar(foot, top, 0.1, liner, 8);
      m.bar(top, [x, top[1], sluice[2] - 2.6], 0.1, liner, 8);
      m.bar([x, top[1], sluice[2] - 2.6], [x, top[1] - 1, sluice[2] - 2.6], 0.13, casting, 7);
    }
    m.lamp(17.1, 22.6, -18.4, 0xffcf85, 9, 3.8);
    // The cart stair rests on raking irons let into the two landings.
    for (const z of [-24.84, -21.56]) beam(m, [5.7, 11.55, z], [17, 18.1, z], 0.44, 0.64, casting);
    for (const x of [16.94, 19.06]) beam(m, [x, 17.9, -20.88], [x, 23.48, sluice[2] - 2.48], 0.42, 0.62, casting);
    deck(m, 14, sluice[2] - 2.6, 19.4, sluice[2] + 4, sluice[1], 1.2, stone, 'e');
    m.box(17, 0, sluice[2] + 1.4, 3, sluice[1] - 1.2, 3, dark, 'tb');
    c.railing(m, [[14.1, sluice[1], sluice[2] - 2.4], [14.1, sluice[1], sluice[2] + 3.8], [19, sluice[1], sluice[2] + 3.8]], { style: 'iron' });
    // Two posts either side of the pedal's end, each with a shoulder. The chock is wider than the pedal, and jammed under both.
    for (const s of [-1, 1]) {
      m.box(-6 + s * 10.35, 0, -17.6, 1.9, 30, 2.4, stone, 'b');
      m.box(-6 + s * 9.15, 21, -17.6, 0.5, 2.4, 2.4, stone, s < 0 ? 'w' : 'e');
    }
    for (const x of [-16.35, 4.35]) {
      k.rod(m, [x, 29, -17.6], [x, 34.6, -17.6], 0.7);
      beam(m, [x, 35.44, -22.1], [x, 35.44, -13.9], 1.26, 0.94, casting);
    }
    // What is under a pedal: air, under its high end, and what people kept there.
    r.mark('pedal', ...LEFT.hinge);
    m.lamp(-6, 9, 2, k.hue.lamp, 24, 3);
    m.lamp(-6, 14, -12, 0xffb890, 16, 3);
    // Two lamps on the path, on what holds it down.
    for (const x of [-13.4, 1.6]) light(m, r, x, 12.4, -24.6, 3.2, { reach: 13, power: 3.4 });
    // Stagger the two sheaves on separate beams. Both show over the rim from the low door.
    for (const [x, z, h] of [[-15, -14, 26.6], [-9, -6, 30.6]]) {
      r.mark('tether', x, h, z);
      for (const side of [-1, 1]) m.box(x + side * 0.46, h - 0.39, z, 0.16, 35.2 - h, 0.64, casting, 't');
      m.bar([x - 0.37, h, z], [x + 0.37, h, z], 0.8, liner, 12);
      m.bar([x - 0.64, h, z], [x + 0.64, h, z], 0.23, casting, 8);
      m.lamp(x, h - 1, z + 1.4, 0xffbf72, 7, 2.8);
    }
    light(m, r, -18.4, door[1], 2.2, 3, { reach: 14, power: 2.2 });
    // Lamps under the edge of the pedal, which is strung with lanterns (`live` has it): one long line from over the door down to what holds it, and red at the end of it.
    if (!after(r) && !r.flag('#left')) for (const [z, h] of [[6, 21.6], [-2, 18.6], [-10, 15.6]]) m.lamp(-15.6, h, z, 0xffc890, 12, 2.6);
    light(m, r, -18.5, 12.4, -11.6, 3, { reach: 14, power: 3 });
    m.lamp(-16.2, 18.6, -11, 0xff8a60, 13, 3);
    light(m, r, 5, 12.4, -21.8, 3.4, { reach: 15, power: 2.2 });
    light(m, r, 15, sluice[1], sluice[2] - 1.8, 3.2, { reach: 15, power: 2 });
    for (const [x, z] of [[-14, 6], [0, 12], [-6, -8]]) light(m, r, x, 0, z, 5.4, { reach: 16, power: 2 });
    for (const [x, z, w, h, yaw] of [[-12, 20, 7, 11, Math.PI], [-3.4, 20, 6.4, 13, Math.PI], [15, 4, 6, 11, -W], [15, 12, 6, 12.6, -W]]) k.house(m, r, x, 0, z, w, h, { yaw, deep: 4, lit: 0.4 });
    bubbles(m, r, -8, 12.4, -23.4, 11);
    bubbles(m, r, 10, 0, -4, 16);
    // The street under the pedal, strung up for a holiday that must have been the last one.
    for (const [z, h, x, end] of [[14, 9.4, 15.2, 12], [4, 8.6, 15.2, 5], [-5, 8, 19.5, -3]]) festoon(m, r, [-19.5, h, z], [x, h + 0.6, end], 9, { sag: 1.8, lamps: 2 });
    pillarBox(m, -12.6, 0, 14.6);
    bench(m, -16.6, 0, 6, W);
    bench(m, -16.6, 0, -6, W);
    k.boat(m, 8.6, 0.6, -15, 6, { yaw: 0.9, roll: 0.4, tint: 0x9c8a68 });
    k.weeds(m, [-19, 12.3, -20.96], [6, 12.3, -20.96], 5);
    for (const [x, h, z] of [[8, 14, -8], [10, 20, 4], [-14, 9, 8]]) r.mark('eel', x, h, z);
    // The current that comes in at the sluice and will take a cottage with it.
    flood(m, r, y, { color: HUE.left, clear: 0.41, murk: 0.05, mirror: 0x3c4c94, way: [-0.5, 0, 0.2], holes: after(r) || r.flag('#left') ? [] : [[-14, 23.4, 15.6, 2, 25.2, 21]] });
    r.mark('caught', -7, 23.4, 18.3);
  },

  /*
   * 52 x 36 x 40. The other one is a lid. Under it, held in by a skirt all round, a room full of air, with green water over it behind thick glass.
   * In at the north-east, y 4, under water. Out at the south-west, y 30: under the skirt, and up a shaft with no lid.
   */
  right(m, r) {
    const all = level(r),
      loose = r.flag('#right') || after(r),
      inner = after(r) ? all : loose ? RIGHT.inside[1] : RIGHT.inside[0],
      Y = 22;
    r.floor(silt);
    walling(r, 24);
    piers(m, r, 'ew', { from: 24, to: 35 });
    // Just a metre of headroom here. The vault stays wet above the tide.
    r.ceiling({ ...tile, tint: 0x395b55, foot: 0 });
    // Iron straps return up the two walls to the journals above the hinge.
    // The old tide has left a green band just under the roof.
    for (const s of [-1, 1]) {
      m.box(0, 33.74, s * 19.24, 50.82, 0.7, 0.42, deco({ ...stone, tint: 0x708f74 }), 'ew');
      for (const x of [-14.55, -4.85, 4.85, 14.55, 24.2]) {
        m.box(x, 22, s * 19.12, 0.56, 13.5, 0.62, trim, 'tb');
        for (const h of [23.4, 29.9, 33.65]) m.box(x, h, s * 19.05, 0.86, 0.42, 0.75, deco({ ...iron, tint: 0xb69870 }));
      }
    }
    // The skirt the pedal closes on: from the floor all round, but for the shaft in the south-west corner, where it stops short of it.
    const skirt: Coat = { ...stone, cell: 4 };
    m.box(-17.4, 4.6, 14.8, 1.2, Y - 0.2 - 4.6, 9.4, skirt, '');
    m.box(-21.8, 4.6, 10.6, 7.8, Y - 0.2 - 4.6, 1.2, skirt, '');
    m.box(-16.8, 0, 11.4, 2, 4.6, 2, skirt, 'b');
    // What the lid doesn't reach: a kerb of stone at the hinge, and at the south as much again as a pavement, with houses on it.
    deck(m, -25.4, -19.4, 25.4, -16.8, Y, 0.8, skirt, 'new');
    deck(m, -17.8, 11.2, 25.4, 19.4, Y, 1, skirt, 'es');
    deck(m, -17.7, 11.4, -11.6, 17.4, 29.2, 0.8, stone, '');
    for (const x of [-16.6, -12.6]) m.box(x, Y, 16.2, 1, 6.4, 1, stone, 'tb');
    // A floor in the air, where they sat and waited for their shift. Steps out of the water at the east.
    deck(m, -12, -9, 13, 16, 9.6, 9.6, stone, 'b', { ...slabs, cell: 1 });
    deck(m, 13, -19.4, 25.4, -11, 4, 4, stone, 'enb');
    returnLights(m, r.doors['tr-7'].at[0], 4, -19.4, 0);
    steps(m, 21, 4, -11, 4, 9.6, 0, { run: 0.55, base: 0 });
    deck(m, 13, -2.2, 25.4, 6, 9.6, 1, stone, 'ew');
    m.box(24, 0, 4, 2, 8.6, 2, stone, 'tb');
    // The way out, on foot: down off the floor at the west, and under.
    steps(m, -16.7, 0, 2, 3, 9.6, W, { run: 0.17, base: 0 });
    light(m, r, -20, 0, 8.6, 4, { reach: 13, power: 2 });
    // The vent under the lid: a tower of steps to it, and a wheel.
    for (const [x, z, w, h, d] of [[-8, 4, 6, 2, 5], [-8, -2, 6, 4, 7], [-2, -5, 6, 6, 5], [4, -5, 6, 8, 5]]) c.ledge(m, x, 9.6, z, w, h, d, stone, { top: slabs, under: false });
    // The feed turns the corner at the foot of the tower. Trace its last
    // climb in the same enamel along the exposed edge of each tread.
    const climbing = deco({ ...trim, tint: 0xff8447, glow: 0.71, cell: 99 });
    for (const [x, h, z, w, d] of [[-8, 11.6, 6.54, 5.9, 0.12], [-8, 13.6, 1.54, 5.9, 0.12], [-2, 15.6, -2.46, 5.9, 0.12], [4, 17.6, -2.46, 5.9, 0.12], [-4.96, 13.6, -0.46, 0.12, 3.92]]) {
      m.box(x, h - 0.24, z, w, 0.19, d, climbing);
      m.lamp(x, h + 0.68, z + 0.55, 0xffb06e, 5.6, 2.3);
    }
    m.lamp(21, 6.4, -11.7, 0xffb468, 8, 2.8);
    r.mark('vent', 4, 17.6, -5, Math.PI);
    m.lamp(4, 19.6, -4.4, k.hue.lamp, 10, 3.4);
    r.halo(4, 19.2, -5.4, k.hue.lamp, 2.4, 0.3);
    // Benches in rows, all facing the wheel, and lanterns so that you could see whose shift it was.
    for (const z of [3.4, 6, 8.6]) for (const x of [1, 6]) bench(m, x, 9.6, z, Math.PI, 3.6);
    k.nook(m, r, -7, 9.6, 11, 'waiting', { yaw: W });
    // The lamp strings belong to the platform, clear of the moving lid.
    for (const [z, h] of [[-1, 17.4], [9.6, 15.4]]) {
      const post = { ...iron, solid: false, cell: 99 } as const;
      for (const [x, top, at] of [[-11.6, h, z], [12.6, h - 0.4, z + 1]]) {
        turned(m, x, 9.6, at, [[0, 0.26], [0.45, 0.23], [0.58, 0.11], [top - 9.45, 0.08]], 7, post);
        turned(m, x, top - 0.08, at, [[0, 0.145], [0.18, 0.145], [0.27, 0.06]], 6, { ...post, tint: 0xe5b164 });
      }
      festoon(m, r, [-11.6, h, z], [12.6, h - 0.4, z + 1], 9, { sag: 1.4, lamps: 2 });
    }
    pillarBox(m, 11.6, 9.6, 3.4);
    k.nook(m, r, 10, 9.6, 12, 'pump', { yaw: -W });
    for (const [x, z] of [[-10, 13], [11, -7], [11, 13]]) light(m, r, x, 9.6, z, 4, { reach: 17, power: 2.2 });
    light(m, r, 23.8, 4, -12, 3, { reach: 12, power: 2 });
    // From the door: the pipe that feeds the wheel, in red, up the wall one comes in by, over the stair like a gate, and on to the lid. It is the whole room in one line.
    const feed: Coat = { ...iron, tint: 0xf0482e, glow: 0.42, solid: false, cell: 99 };
    tube(m, [[25, 5.6, -19.6], [24.9, 5.7, -17], [24.9, 6, -13.4], [24.8, 7.6, -11], [24.7, 12.4, -9.8], [23.8, 13.6, -9.2], [18, 13.9, -9], [9, 14.1, -8.9],
      // Follow the face of the tower to the low step. A return up the masonry feeds the valve.
      [7.9, 14.1, -8.5], [7.3, 14.1, -7.45], [7.3, 14.1, -5.2], [7.3, 13.56, -4.55], [7.3, 11.5, -4.55],
      [7.3, 10.84, -4.08], [7.3, 10.84, -2.56], [6.94, 10.84, -2.2], [-4.28, 10.84, -2.2], [-4.7, 10.84, -1.78],
      [-4.7, 10.84, 4.44], [-5.3, 10.84, 5.04]], 0.26, feed, { n: 7 });
    for (const [x, z] of [[7.3, -4.55], [-4.7, 4.1], [0.3, -2.2]]) {
      const h = x > 7 ? 12.36 : 10.84;
      const sleeve: P = x > 7 ? [0, 0.28, 0] : z > 0 ? [0, 0, 0.28] : [0.28, 0, 0];
      m.bar([x - sleeve[0], h - sleeve[1], z - sleeve[2]], [x + sleeve[0], h + sleeve[1], z + sleeve[2]], 0.37, trim, 8);
    }
    m.lamp(-3.6, 11.4, 4.4, 0xffb458, 7, 3.4);
    // The pipe is held off the vent tower by a timber horse. There is
    // room to climb between the broad cheek and the stone, from the
    // dry floor to the wheel. Keep the enamel showing round the corner.
    const beech: Coat = { ...oak, tint: 0xc08052, glow: 0.09 };
    m.box(9.93, 9.6, -4.57, 0.66, 7.29, 3.42, beech, 'b');
    for (const z of [-6.09, -3.05]) {
      m.box(10.32, 9.6, z, 0.53, 7.51, 0.39, beech, 'b');
      beam(m, [10.28, 13.67, z], [11.91, 9.7, z], 0.34, 0.41, beech);
      m.box(11.8, 9.6, z, 1, 0.29, 0.69, trim, 'b');
      for (const h of [9.94, 14.1, 16.72]) {
        m.box(10.07, h - 0.13, z, 1.12, 0.26, 0.46, trim);
        m.bar([10.56, h, z], [10.73, h, z], 0.091, climbing, 6);
      }
    }
    for (const h of [11.47, 13.53]) {
      m.bar([7.3, h, -4.55], [9.71, h, -4.55], 0.107, trim, 7);
      m.bar([7.3, h - 0.11, -4.55], [7.3, h + 0.11, -4.55], 0.32, trim, 8);
    }
    // Clamped back to the fixed curb. The lid has to lift clear of the pipe.
    for (const [x, h, z] of [[21.6, 13.71, -9.12], [13.2, 14, -8.95]]) {
      m.bar([x - 0.24, h, z], [x + 0.24, h, z], 0.35, trim, 8);
      beam(m, [x, h, z], [x, 21.4, -17.9], 0.14, 0.14, trim);
    }
    // The day comes down on the stair.
    if (!loose) for (const [h, z, p] of [[14, -4, 3.4], [9.6, -8, 3]]) m.lamp(19.4, h, z, 0x7cf0d0, 13, p);
    light(m, r, 14, 9.6, -1.2, 3.4, { reach: 14, power: 2.6 });
    // Under each round of glass its own patch of green day, laid by a light and not by a disc: one of those stuck out over the steps.
    if (!loose) for (const [x, z] of [[-9.7, -3], [0, 6], [9.7, -12], [9.7, 6], [-9.7, 6], [19.4, -3]]) {
      m.lamp(x, 17, z, 0x6fe0c4, 13, x > 15 ? 3.4 : 2);
      r.mark('day', x, 21, z);
      if (x < 15) m.lamp(x, 11.6, z, 0x7cf0d0, 4.6, 2.6);
    }
    r.mark('pedal', ...RIGHT.hinge);
    r.mark('chock', 6, Y, -2);
    // Over the lid: the shaft's top and the way to the Beam.
    const q = r.doors['tr-17'].at;
    r.mark('spawn.tr-17', -20.76, q[1] + 0.1, 16.58, -2.42);
    stairLight(m, r, -23.94, q[1], 15.96, 34.06);
    cheeks(m, q[1]);
    deck(m, -25.4, 15.4, -17.8, 19.4, q[1], 1, stone, 'sw');
    light(m, r, -18.6, q[1], 18.6, 3, { reach: 16, power: 3.6 });
    for (const z of [13.1, 15.6, 18.1]) {
      const h = z < 14 ? 29.8 : z < 17 ? 27.9 : 26;
      c.lamp(m, r, -25.29, h, z, { kind: 'wall', yaw: W, reach: 6, power: 2.3 });
    }
    // For when the water doesn't reach it any more: three stones in the corner, from the surface up.
    for (const [h, z] of [[24.9, 17.5], [26.8, 15.1], [28.6, 12.6]]) {
      m.box(-24.2, h - 0.6, z, 2.4, 0.6, 2.2, { ...skirt, tint: 0xe4ecd4 }, 'w', slabs);
      b.corbel(m, -25.38, h - 0.6, z, 1.8, 1.4, stone, { yaw: W });
    }
    for (const x of [-8, 6, 20]) k.house(m, r, x, Y, 18.2, 6.4, 8.6, { yaw: Math.PI, deep: 1.2, lit: 0.6 });
    bubbles(m, r, -21.6, 0, 15, 30, 3);
    if (after(r)) {
      // In the trench below the houses, then at the foot of the shaft to the Beam.
      blowback(m, r, 0, 0, -12.9);
      blowback(m, r, -20.4, 0, 6.8);
    }
    for (const [x, h, z] of [[-4, 27, 4], [12, 28, -4], [-14, 26, 0], [0, 30, 10]]) r.mark('glim', x, h, z);
    r.mark('eel', 19, 27, 8);
    r.mark('inside', 0, inner, 0);
    // Water: over the lid, down the shaft, and along the bottom of the room as high as its air lets it. What is inside rises in `live` while the chock goes.
    const [x0, x1, z0, z1] = [-r.w / 2, r.w / 2, -r.d / 2, r.d / 2];
    const jade = { color: HUE.right, murk: 0.05, mirror: 0x1c6456 };
    // One unbroken reflection. The shaft needs a deeper swim volume
    // but has no surface of its own. Both volumes share the same tide.
    flood(m, r, all, { ...jade, box: [x0, loose ? 0 : Y - 0.1, z0, x1, all, z1] });
    if (!loose) flood(m, r, all, { ...jade, box: [x0, 0, 10, -18, all, z1], sheet: false });
  },

  /*
   * 64 x 20 x 24. A tiled channel along the axle, and a current in it. In from the Crank Hall at the east, y 0, out of the stream. The First Sump at the
   * north, y 0, is where the current goes. Up against it, round the backs of four piers, to the Pike's at the north, y 8, and the grating it comes from.
   */
  eelrace(m, r) {
    const y = level(r),
      S = 3.6;
    r.floor({ ...slabs, tint: 0x9bb5a5, cell: 1.5 });
    walling(r, 3, { low: { ...dark, foot: 0.2 } });
    barrel(m, r, 'x', 13, 19.3, { coat: { ...tile, tint: 0x849d93 } });
    // The bed climbs to the west, in three steps with a lip on each.
    deck(m, -31.4, -11.4, -2, 8, 2.7, 2.7, stone, 'wnb');
    deck(m, -31.4, -11.4, -10, 8, 5.4, 2.7, stone, 'wnb');
    deck(m, -31.4, -11.4, -15, 8, 8, 2.6, stone, 'wnb');
    for (const x of [-2, -10, -15]) m.box(x + 1.2, x === -2 ? 0 : x === -10 ? 2.7 : 5.4, -2, 2.4, 1.3, 5, stone, 'bw');
    const beamIron = deco({ ...iron, solid: false, cell: 4, tint: 0xb3b6a6, glow: 0.15 }),
      brass = deco({ tex: 'plateiron', tint: 0xffda86, glow: 0.44 }),
      jamb = deco({ ...stone, solid: false, cell: 4, tint: 0xbbc8be });
    // Four piers to stand behind, by turns to the left and right.
    const lee: P[] = [[9, 0, -4], [2.5, 0, 4], [-6.6, 2.7, -5], [-12.6, 5.4, 3.4]];
    for (const [x, h, z] of lee) m.box(x, h, z, 1.6, 15 - h, 3.4, { ...stone, tint: 0xb0c0b4 }, 'bt');
    // They carried a barrage. Each still has its gate, wound up out of the way on the side it closed, and on the other whatever has come down since.
    const leaf = (w: number, h: number, more = 0) => {
        const red: Coat = { ...iron, tint: 0xe78954, glow: 0.22 + more * 0.45, cell: 1.25 };
        m.box(0, 0, 0, w, h, 0.16, red, '');
        // A diagonal on each half carries the leaf back to its lifting rods.
        for (const s of [-1, 1]) for (const face of [-1, 1]) {
          const z = face * 0.118;
          beam(m, [s * (w / 2 - 0.16), 0.19, z], [s * 0.08, h - 0.15, z], 0.19, 0.14, beamIron);
          for (const x of [0.12, 0.28, 0.44]) m.bar([s * w * x, 0.13, face * 0.18], [s * w * x, 0.13, face * 0.23], 0.082, brass, 6);
        }
        for (const y of [-0.04, h / 2 - 0.15, h - 0.26]) m.box(0, y, 0, w + 0.1, 0.3, 0.4, { ...red, solid: false, tint: 0xf09448, glow: 0.41 + more * 0.5 });
        for (const x of [-0.5, 0, 0.5]) m.box(x * (w - 0.3), 0, 0, 0.26, h, 0.36, { ...red, solid: false, tint: 0xb05a30 }, 'tb');
      },
      wound = (x: number, y: number, z: number, R: number) => {
        const rim = deco({ ...iron, tint: 0xffe6b0, glow: 0.5, cell: 99 });
        c.tilted(m, x, y, z, 0, 0, -W, () => turned(m, 0, -0.36, 0, [[0, 0.38], [0.12, 0.38], [0.2, 0.22], [0.56, 0.22], [0.63, 0.13]], 8, brass));
        tube(m, Array.from({ length: 13 }, (_, i): P => [x, y + Math.cos((i / 12) * tau) * R, z + Math.sin((i / 12) * tau) * R]), 0.11, rim, { n: 5, caps: false });
        for (let i = 0; i < 3; i++) m.bar([x, y + Math.cos((i / 3) * Math.PI) * R, z + Math.sin((i / 3) * Math.PI) * R], [x, y - Math.cos((i / 3) * Math.PI) * R, z - Math.sin((i / 3) * Math.PI) * R], 0.07, rim, 4);
      };
    lee.forEach(([x, h, z], i) => {
      const s = Math.sign(z),
        a = z + s * 1.7,
        wide = 11.3 - Math.abs(a),
        mid = a + (s * wide) / 2,
        up = [5, 6.6, 8, 9.8][i];
      cutwater(m, x, h, z, !i);
      m.at(x, up, mid, W, () => leaf(wide - 0.3, 4.2));
      m.box(x, h, s * 11.1, 0.7, 14 - h, 0.6, { ...stone, solid: false }, 'bt');
      beam(m, [x, 14.6, a - s * 0.6], [x, 14.6, s * 11.3], 0.7, 0.7, { ...iron, cell: 4 });
      for (const e of [-0.28, 0.28]) m.box(x, up + 4.2, mid + e * wide, 0.2, 14.9 - up - 4.2, 0.26, deco({ ...iron, tint: 0xf2d8a0, cell: 99 }), 'b');
      // And one over the middle, higher, on a beam to the far wall: from the door they hang one behind another, each showing under the last, all the way down.
      const top = i ? 10 : 10.5,
        over = -s * 0.9;
      // The further off, the more it has to shine to be the same orange from there.
      m.at(x, top, over, W, () => leaf(6.2, 3.4, 0.08 + i * 0.16));
      // Seat the headstock on the actual pier and in a shoe in the curve of the vault.
      beam(m, [x, 15.2, a - s * 2.5], [x, 15.2, -s * 10.6], 0.6, 0.6, { ...iron, cell: 4 });
      m.box(x, 14.42, -s * 10.72, 1.24, 1.1, 1.58, jamb);
      m.box(x, 14.84, z, 1.88, 0.52, 3.76, jamb);
      // Guide for the moving edge. The third pier stands further out than its neighbours.
      const foot = over + s * 3.1;
      m.box(x, top - 0.18, foot + s * 0.12, 0.52, 14.9 - top, 0.26, beamIron);
      for (const height of [top + 0.16, top + 3]) beam(m, [x, height, z], [x, height, foot], 0.36, 0.25, beamIron);
      for (const e of [-2.6, 2.6]) m.box(x, top + 3.4, over + e, 0.2, 15 - top - 3.4, 0.26, deco({ ...iron, tint: 0xf2d8a0, cell: 99 }), 'b');
      // A lamp to each, low and in front of it, so that it is the gate one sees and not the lamp.
      m.lamp(x + 2.4, top - 0.6, over, 0xffb070, 8, 3.4 + i * 0.5);
      m.lamp(x + 2.4, up + 0.4, mid, 0xffb070, 8, 2.8);
      wound(x + 1.12, i === 3 ? 13.85 : 13.2, z, i === 3 ? 1.03 : 1.25);
      // Its number, to whoever swims up against it.
      m.at(x + 0.83, Math.min(h + 6.6, 11.04), z, W, () => b.numerals(m, 0, 0, 0, 0, i + 1, 1.7, 0xf6ecd0));
      // Caught on it: boards, a door, a wheel, half a fence.
      const w0 = x - 0.9;
      // The water has driven the boards against two bent uprights of the same fence.
      for (const j of [-1.24, 1.1]) beam(m, [w0 - 0.52, h - 0.02, z + j], [w0 - 0.32, h + 3.8, z + j + 0.14], 0.32, 0.44, deco({ ...oak, solid: false, cell: 99 }));
      for (let n = 0; n < 5; n++) beam(m, [w0 - 0.2 - (n % 3) * 0.3, h + 0.2 + n * 0.75, z - 2.3 + (n % 2) * 0.5], [w0 - (n % 2) * 0.4, h + 0.9 + n * 0.9 - (n % 3) * 0.5, z + 1.9 + (n % 3) * 0.4], 0.34, 0.1, deco({ ...oak, tint: [0xd0c8a8, 0xa89c80, 0xc88a68][n % 3], cell: 99 }));
      if (i % 2) tube(m, Array.from({ length: 11 }, (_, n): P => [w0 - 0.5 + Math.sin((n / 10) * tau) * 0.3, h + 1.6 + Math.cos((n / 10) * tau) * 1.1, z + Math.sin((n / 10) * tau) * 1.1]), 0.1, deco({ ...oak, cell: 99 }), { n: 4, caps: false });
      else c.tilted(m, w0 - 0.6, h + 0.3, z - 0.4, W, 0.2, 0.3, () => m.box(0, 0, 0, 1.5, 2.8, 0.12, deco({ ...oak, tint: 0x6c9c94, cell: 99 })));
    });
    // Where it comes from. A broken trace snags on the grating.
    // Close enough set that one could not mistake the intake for a way through.
    m.box(-31.32, 8, -1.2, 0.21, 8.95, 16.3, deco({ tex: 'plateiron', uv: 3, tint: 0x385854, glow: 0.18 }), 'wnstb');
    for (let i = 1; i < 24; i++) if (i % 4) m.bar([-31.1, 8, -9 + i * 0.65], [-31.1, 16.65, -9 + i * 0.65], 0.065, beamIron, 4);
    for (let i = 0; i < 7; i++) m.bar([-31, 7.9, -9 + i * 2.6], [-31, 16.65, -9 + i * 2.6], 0.14, iron, 5);
    for (const h of [8.27, 11.1, 14.18, 16.62]) m.box(-31, h - 0.16, -1.2, 0.46, 0.32, 16.08, beamIron);
    for (const z of [-9.46, 7.06]) m.box(-31.05, 8, z, 0.79, 8.96, 0.74, jamb);
    m.box(-31.04, 16.6, -1.2, 0.8, 0.52, 17.7, jamb);
    propped(m, -26.6, 8, -4.2, 1.35);
    // A fisherman's loop without its lead. The last length streams out towards the piers.
    const gut = deco({ tex: 'twist', tint: 0xffca7c, glow: 0.34, cell: 99 });
    tube(m, spline([[-30.94, 11.1, -3.8], [-30.3, 9.6, -3.65], [-29.8, 9.48, -2.8], [-29.22, 10.3, -2], [-28.4, 10.07, -1.6], [-28, 9.74, -1.7], [-28.45, 9.47, -1.88], [-29.22, 10.3, -2], [-27.1, 10.18, -2.4], [-24.7, 10.12, -2.75]], 26), 0.047, gut, { n: 5 });
    light(m, r, 28, 0, 5, 4, { reach: 16, power: 2.4 });
    // Lanterns in a row along the vault, that lean the way the water goes.
    for (const [x, h] of [[24, 9], [10, 9.4], [-4, 10.6], [-20, 14.6]]) festoon(m, r, [x, h, -11.49], [x + 3, h, 11.5], 6, { sag: 1.2, lamps: 2 });
    light(m, r, 17.6, 0, -9.6, 3.6, { reach: 13, power: 2 });
    light(m, r, 2.6, 0, 7, 4, { reach: 14, power: 2 });
    light(m, r, -22.4, 8, -9.8, 3.4, { reach: 14, power: 2.4 });
    light(m, r, -29.4, 8, 6, 3.4, { reach: 13, power: 2 });
    bubbles(m, r, 24, 0, -4, 9);
    bubbles(m, r, -5, 2.7, -5.4, 8);
    bubbles(m, r, -21, 8, 5, 7);
    // One corner of the fallen fifth gate jammed under the axle. The broken fence props its back.
    c.tilted(m, 21.9, -0.08, 6.34, -0.52, 0.72, 0, () => {
      leaf(8.3, 4.6);
      for (let i = 0; i < 4; i++) {
        const x = -3.5 + i * 1.8, z = 1.35 + 0.24 * i;
        beam(m, [x, 0.88 * z, z], [x + 0.61, 2.1 + i * 0.27, 0.22], 0.58, 0.28, deco({ ...oak, cell: 99, solid: false }));
      }
    });
    m.at(18.52, 0, 3.4, 0.49, () => wound(0, 1.15, 0, 1.28));
    // Ribbon weed pinned flat downstream, even on the gate shoes.
    const ribbon = (x: number, h: number, z: number, dx: number, dz: number, rise: number) => {
      const seed = chance(m, x, h, z, 919);
      for (let i = 0; i < 7; i++) {
        const f = 0.45 + seed() * 0.55, w = 0.07 + seed() * 0.12, phase = seed() * tau,
          coat = deco({ tint: i % 3 ? 0x96b064 : 0x68977a, glow: 0.16, double: true, cell: 99 }),
          point = (t: number, side: number): P => {
            const edge = (i - 3) * 0.34 + side * w * (1 - t * 0.89) + t * 0.28 * Math.cos(phase + t * 6);
            return [x + dx * t * f - (dz ? edge : 0), h + rise * t * f + t * 0.3 * Math.sin(phase + t * 9) + side * w * Math.sin(t * 7 + phase), z + dz * t * f + (dx ? edge : 0)];
          };
        for (let j = 0; j < 8; j++) {
          const a = j / 8, b = a + 1 / 8;
          m.quad(point(a, -1), point(a, 1), point(b, 1), point(b, -1), coat);
        }
      }
    };
    for (const [x, h, z] of lee) {
      ribbon(x + 0.78, h + 0.12, z, 4.7, 0, 0.62);
      ribbon(x + 0.77, h + 5.4, z, 4, 0, -0.7);
    }
    for (const z of [-6, -1, 4]) ribbon(-31.1, 11.1, z, 5.6, 0, -0.86);
    ribbon(r.doors['tr-10'].at[0], 0.04, -4.8, 0, -5.7, 0.51);
    // The tall outlet on the last step and the low one in the current use the same worn stone.
    const [exit, high] = r.doors['tr-11'].at;
    for (const side of [-1, 1]) {
      const post = exit + side * 1.86;
      m.box(post, high, -11.18, 0.82, 3.73, 0.64, jamb, 'bn');
      m.box(post, high + 3.02, -11.12, 1.02, 0.32, 0.78, brass);
    }
    m.box(exit, high + 3.37, -11.12, 4.76, 0.71, 0.94, jamb, 'n');
    m.box(exit, high + 3.44, -10.64, 1.06, 0.45, 0.18, beamIron);
    m.box(exit, high + 3.5, -10.54, 0.91, 0.29, 0.08, deco({ tint: 0xffe6a0, glow: 1 }));
    m.lamp(exit, high + 2.75, -10.2, 0xffd58c, 8, 2.2);
    // At the split, follow the corks upstream or let go and take the drain.
    const hole = r.doors['tr-10'].at[0];
    for (const sign of [-1, 1]) {
      const x = hole + sign * 1.82;
      m.box(x, 0, -11.32, 0.9, 3.52, 0.84, jamb, 'bn');
      m.box(x, 0.89, -10.83, 0.56, 0.35, 0.5, beamIron);
      m.box(x, 0.1, -10.86, 0.24, 3.22, 0.16, brass);
    }
    m.box(hole, 3.12, -11.23, 4.96, 0.66, 1.15, jamb, 'n');
    m.lamp(hole, 2.1, -9.72, 0x87e3db, 9, 4.7);
    for (const j of [-1, 1]) {
      const x = hole + j * 2.28;
      beam(m, [x + j * 1.7, 0, -7.4], [x, 0, -11.2], 0.48, 0.38, beamIron);
      for (let i = 0; i < 4; i++) {
        const u = i * 0.25;
        m.box(x + j * 1.7 * u, 0.09, -11.2 + 3.8 * u, 0.3, 0.28, 0.24, brass, 'b');
      }
    }
    m.box(hole, 3.22, -10.64, 4.32, 0.23, 0.12, brass);
    guide(m, [[29.6, 0.9, 2.6], [17.3, 0.9, -6.8], [hole + 1.82, 1.09, -10.81]]);
    guide(m, [[hole - 1.82, 1.09, -10.81], [11.28, 0.9, -6.72], [4.6, 0.9, -6.6], [-0.4, 0.9, 5.8], [-3, 3.6, 5.8], [-8.4, 3.6, -7.6], [-11.3, 6.3, -6.9], [-14.2, 6.3, 5.6], [-15.3, 8.9, 5.6], [-22.4, 8.9, -8.6]]);
    lee.forEach(([x, h, z], i) => r.mark('eel', x + 3 + (i % 2), h + 4 + i, -z * 0.5, -W));
    // It runs west to east, turns at the drain, and leaves by it. East of that nothing moves.
    const [a, e] = [-r.w / 2, r.w / 2],
      n = -r.d / 2,
      t = r.d / 2,
      // Four directions of flow under a single unbroken surface.
      clear_ = { color: 0x1c5450, clear: 0.6, sheet: false };
    r.water(0, y, 0, r.w, r.d, 0.1, clear_.color, { shallow: true, murk: 0.35, mirror: 0x2e5a52, flow: [S * 0.05, 0] });
    flood(m, r, y, { ...clear_, box: [a, 0, n, hole - 3, y, t], way: [S, 0, 0] });
    flood(m, r, y, { ...clear_, box: [hole - 3, 0, n, hole + 3, y, -4], way: [0.4, 0, -S] });
    flood(m, r, y, { ...clear_, box: [hole - 3, 0, -4, hole + 3, y, t], way: [0.6, 0, -S * 0.6] });
    flood(m, r, y, { ...clear_, box: [hole + 3, 0, n, e, y, t] });
    r.mark('drain', hole, 1.5, n + 2);
  },
};
export default shapes;
