/** Scenery under the water: First Sump, Crank Hall, the two Treadles, the Eel Race. The axle runs through four of them, at one height in the world. */
import type { Shapes } from '../../types';
import { bench, cradle, festoon, guide, pillarBox, tramcar } from './town';
import { after, arches, b, barrel, beam, bubbles, c, cup, dark, deck, deco, flood, iron, k, level, light, lines, piers, setts, shade, silt, slabs, steps, stone, tile, turned, walling, type Box, type Coat, type P } from './bed';

const W = Math.PI / 2;
/** Where the left pedal hangs and how it lies: jammed down, and let go. */
export const LEFT = { hinge: [-6, 29, 22.4] as P, wide: 17, long: 44, down: 0.37, up: 0.05 };
/** The right one: the lid over a room full of air. */
export const RIGHT = { hinge: [0, 22, -16.6] as P, wide: 50, long: 27.6, down: 0, up: -0.24, inside: [8.6, 21] as [number, number] };
/** The crankshaft: middle of its line, how far it throws, and where its elbows stand. */
export const CRANK = { y: 12.4, z: [-34, -10, 14, 38], s: 24, turn: [0.5, 2.1, 3.7, 5.3] };

const shapes: Shapes = {
  /*
   * 36 x 32 x 36. The landing's stair, going on down: six steps as high as houses, round a well. In at the north, y 24; out at the east, y 0. The Eel
   * Race comes in at the south, y 4, and nobody goes up it.
   */
  firstsump(m, r) {
    const y = level(r);
    r.floor(silt);
    walling(r, 27.4);
    piers(m, r, 'nsew', { to: 27.4 });
    barrel(m, r, 'x', 27.4, 31.4);
    const block = (x0: number, z0: number, x1: number, z1: number, top: number, open: string) => c.ledge(m, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, top, z1 - z0, { ...stone, cell: 4 }, { top: slabs, under: false, open });
    block(-12, -17.4, 3, -10, 24, 'n');
    block(-17.4, -17.4, -12, -4, 20, 'nw');
    c.ledge(m, -13.5, 20, -15.7, 3, 2, 3.4, stone, { top: slabs, under: false, open: 'n' });
    block(-17.4, -4, -10, 7, 16, 'w');
    // At low water the four-metre riser is still too high to pull over.
    // A half step of the same stone, bedded against the west wall below the lamp.
    c.ledge(m, -15.2, 16, -2.5, 4.4, 2.4, 3, stone, { top: slabs, under: false, open: 'nw' });
    block(-17.4, 7, -6, 17.4, 12, 'sw');
    block(8, 8, 17.4, 17.4, 8, 'es');
    block(11, 3, 17.4, 8, 4, 'e');
    // Somebody lit one lamp a landing, and got as far as the ninth.
    light(m, r, -10.6, 24, -11, 3.4, { reach: 15, power: 2.4 });
    light(m, r, -13, 20, -5, 3.2, { reach: 13, power: 2 });
    light(m, r, -11, 16, 5.8, 3.2, { reach: 13, power: 2 });
    light(m, r, -7, 12, 16, 3.2, { reach: 13, power: 2 });
    light(m, r, 9, 8, 16, 3.2, { reach: 13, power: 2 });
    light(m, r, 15.6, 0, -2.6, 3.6, { reach: 14, power: 2.4 });
    light(m, r, 16, 4, 7, 3, { out: true });
    // And ran a line between them, for coming back with the lamps out.
    guide(m, [[-9.6, 24.9, -10.6], [-12.6, 20.9, -5], [-10.6, 16.9, 4.6], [-6.6, 12.9, 14.6], [8.6, 8.9, 14.4], [11.8, 4.9, 6.4], [14.4, 0.9, -2.4]]);
    // What was here before it was a sump: a corner with four doors on it.
    for (const [x, w, h] of [[-8.6, 6, 10], [-2.2, 5.6, 9], [4, 6, 11]]) k.house(m, r, x, 0, -9.96 - (x > 2.6 ? 7.2 : 0), w, h, { deep: 0.6, lit: 0.5 });
    k.house(m, r, 17.3, 0, -8.6, 6.4, 10, { yaw: -W, deep: 0.8, lit: 0.6 });
    k.boat(m, 1.4, 0.6, 9, 6, { yaw: 2.2, roll: 0.36, tint: 0x9c8a68 });
    light(m, r, 1, 0, -4, 4.4, { reach: 14, power: 2 });
    for (const [a, e, h] of [[[-12, 23.8, -9.94], [3, 23.8, -9.94], 5], [[-17, 11.9, 17.3], [-6, 11.9, 17.3], 4], [[8, 7.9, 7.96], [11, 7.9, 7.96], 4]] as [P, P, number][]) k.weeds(m, a, e, h);
    bubbles(m, r, -13.6, 16, 2, 9);
    bubbles(m, r, -2, 0, 3, 14);
    bubbles(m, r, 14, 4, 5.6, 7);
    // At the far end of it, behind weed: a niche that nobody walks past, as it's over their heads.
    c.ledge(m, 14.4, 17.2, -14.4, 6, 0.8, 6, stone, { top: slabs, open: 'en' });
    for (const z of [-16, -13]) b.corbel(m, 17.38, 17.2, z, 3, 1, stone, { yaw: -W });
    k.weeds(m, [11.4, 24, -11.4], [17.4, 24, -11.4], 6);
    m.lamp(14.4, 20, -14.4, k.hue.lamp, 9, 1.2);
    r.halo(15.6, 19.2, -15.6, k.hue.lamp, 1.2, 0.5);
    r.mark('tr-spool-sump', 14.4, 18.1, -14.6);
    r.mark('eel', 2, 9, 2);
    for (const [x, h, z] of [[0, 22, -4], [-6, 14, 2], [5, 6, -6], [2, 3, 6]]) r.mark('glim', x, h, z);
    flood(m, r, y);
  },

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
    walling(r, 28, { low: { ...dark, cell: 5 } });
    piers(m, r, 'ew', { to: 29, thick: 2, out: 1 });
    barrel(m, r, 'z', 28, 39.3, { coat: { ...tile, foot: 0, cell: 5 }, ribs: 16 });
    for (const [x, w] of [[-4, 9]]) deck(m, x - w / 2, -51.4, x + w / 2, 46, 0.12, 0.12, setts, 'b', { ...setts, cell: 4 });
    // What bears the shaft: a pair of iron cradles under every elbow. The shaft itself turns, so `live` makes it.
    CRANK.z.forEach((z) => {
      for (const s of [-1, 1]) cradle(m, 0, z + s * 9, CRANK.y, CRANK.s * 0.07);
    });
    r.mark('crank', 0, CRANK.y, 0);
    // The gear at its south end, on the axle.
    m.at(0, 14, 47, 0, () => c.tilted(m, 0, 0, 0, 0, W, 0, () => turned(m, 0, -0.8, 0, [[0, 5.4], [0.5, 5.8], [1.4, 5.4], [1.6, 2]], 18, { ...iron, cell: 3 })));

    // The tram.
    const T = 20,
      tram: Coat = { ...stone, tint: 0xb4beae, cell: 4 };
    arches(m, [15.6, T, 46], [15.6, T, -44], 4.6, T, 15, tram);
    deck(m, -3.4, -51.4, 17.9, -44, T, 1.4, tram, 'n');
    for (const x of [-2.4, 6]) m.box(x, 0, -45.4, 1.6, T - 1.4, 1.6, tram, 'tb');
    for (const s of [-0.7, 0.7]) beam(m, [15.6 + s, T + 0.05, 45], [15.6 + s, T + 0.05, -47], 0.12, 0.14, deco({ ...iron, tint: shade(k.hue.iron, 1.4) }));
    tramcar(m, r, 15.6, T + 0.16, 30, { yaw: W, lit: true });
    bench(m, 13.9, T, 20, W);
    pillarBox(m, 13.8, T, 16.6);
    // Who lived under the arches.
    for (const [z, w, h] of [[38.5, 7, 11], [8.5, 8, 12.4], [-21.5, 7.4, 11.6]]) k.house(m, r, 15, 0, z, w, h, { yaw: -W, deep: 3.4, lit: 0.6 });
    for (const [z, y0, y1] of [[-33, 9, 10.6], [-15.5, 9.6, 11.6], [12, 9.4, 10.4]]) festoon(m, r, [-17.2, y0, z], [13.4, y1, z + 5], 9, { sag: 2.2, lamps: 2 });
    for (const z of [40, 8, -24]) light(m, r, 13.6, T, z, 4, { reach: 14, power: 1.6 });
    steps(m, 11.6, 0.1, 46.6, 2.6, T, Math.PI, { run: 0.6, coat: tram });

    // Doors that aren't at the bottom.
    const [s, e] = [r.doors['tr-5'].at, r.doors['tr-9'].at];
    deck(m, -21.4, s[2] - 3, -16.6, s[2] + 3, s[1], s[1], stone, 'wb');
    steps(m, -19, 0, s[2] - 9.8, 3, s[1], 0, { run: 0.6, base: 0 });
    deck(m, -21.4, e[2] - 3, -16.6, e[2] + 3, e[1], e[1], stone, 'wb');
    steps(m, -19, 0, e[2] - 16.2, 3, e[1], 0, { run: 0.6, base: 0 });
    // Fronts along the west side, between the doors.
    for (const [z, w, h] of [[-44, 7, 13], [-36.4, 6, 11], [-28.6, 7, 14], [-20.4, 6.4, 12], [-12.4, 6, 11], [16.6, 5, 12]]) k.house(m, r, -17.4, 0, z, w, h, { yaw: W, deep: 4, lit: 0.45 });
    for (const [x, z, yaw] of [[-10.4, -20, W], [-10.4, 3.6, W], [6.6, 14, -W], [6.6, -29, -W]]) bench(m, x, 0, z, yaw);
    pillarBox(m, -10.2, 0, -39);
    for (const [a, e] of [[[-17.1, 5, -48], [-17.1, 5, -10]]] as [P, P][]) k.weeds(m, a, e, 5);
    // The lamps, lit all the way down it.
    for (const [x, z] of [[-9.4, -44], [5.6, -36], [-9.4, -26], [5.6, -16], [-9.4, -4], [5.6, 6], [-9.4, 18], [5.6, 27], [-9.4, 33], [-13, 48]]) light(m, r, x, 0.1, z, 5.6, { reach: 18, power: 2.4 });
    holes.push(cup(m, r, -11.8, 0, -8), cup(m, r, 6.2, 0, 21), cup(m, r, -12.4, 0, 45, { tint: 0xd8e6ee }), cup(m, r, 8, 0, -47.4, { tint: 0xf4e4c8 }));
    bubbles(m, r, -6.6, 0.1, -32, 12);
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
    flood(m, r, y, { holes });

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
    for (const z of lines(r, 2, 8)) if (z < 20) beam(m, [-19.4, 34.8, z], [19.4, 34.8, z], 1, 1.4, { ...iron, solid: false });
    // In at the door, and along the west wall to where the pedal's free end is.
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
    steps(m, 18, 18.8, -20.6, 2.7, sluice[1], 0, { run: 0.55, coat: stone });
    deck(m, 14, sluice[2] - 2.6, 19.4, sluice[2] + 4, sluice[1], 1.2, stone, 'e');
    m.box(17, 0, sluice[2] + 1.4, 3, sluice[1] - 1.2, 3, dark, 'tb');
    c.railing(m, [[14.1, sluice[1], sluice[2] - 2.4], [14.1, sluice[1], sluice[2] + 3.8], [19, sluice[1], sluice[2] + 3.8]], { style: 'iron' });
    // Two posts either side of the pedal's end, each with a shoulder. The chock is wider than the pedal, and jammed under both.
    for (const s of [-1, 1]) {
      m.box(-6 + s * 10.35, 0, -17.6, 1.9, 30, 2.4, stone, 'b');
      m.box(-6 + s * 9.15, 21, -17.6, 0.5, 2.4, 2.4, stone, s < 0 ? 'w' : 'e');
    }
    for (const x of [-16.35, 4.35]) k.rod(m, [x, 29, -17.6], [x, 34.6, -17.6], 0.7);
    // What is under a pedal: air, under its high end, and what people kept there.
    r.mark('pedal', ...LEFT.hinge);
    r.mark('tether', -12, 0, 0);
    r.mark('tether', 0, 0, 0);
    light(m, r, -18.4, door[1], 2.2, 3, { reach: 14, power: 2.2 });
    light(m, r, 5, 12.4, -21.8, 3.4, { reach: 15, power: 2.2 });
    light(m, r, 15, sluice[1], sluice[2] - 1.8, 3.2, { reach: 15, power: 2 });
    for (const [x, z] of [[-14, 6], [0, 12], [-6, -8]]) light(m, r, x, 0, z, 5.4, { reach: 16, power: 2 });
    for (const [x, z, w, h, yaw] of [[-12, 20, 7, 11, Math.PI], [-3.4, 20, 6.4, 13, Math.PI], [15, 4, 6, 11, -W], [15, 12, 6, 12.6, -W]]) k.house(m, r, x, 0, z, w, h, { yaw, deep: 4, lit: 0.4 });
    bubbles(m, r, -8, 12.4, -23.4, 11);
    bubbles(m, r, 10, 0, -4, 16);
    // The street under the pedal, strung up for a holiday that must have been the last one.
    for (const [z, h] of [[14, 9.4], [4, 8.6], [-5, 8]]) festoon(m, r, [-17.6, h, z], [11.4, h + 0.6, z + 2.4], 9, { sag: 1.8, lamps: 2 });
    pillarBox(m, -12.6, 0, 14.6);
    bench(m, -16.6, 0, 6, W);
    bench(m, -16.6, 0, -6, W);
    k.boat(m, 8.6, 0.6, -15, 6, { yaw: 0.9, roll: 0.4, tint: 0x9c8a68 });
    k.weeds(m, [-19, 12.3, -20.96], [6, 12.3, -20.96], 5);
    for (const [x, h, z] of [[8, 14, -8], [10, 20, 4], [-14, 9, 8]]) r.mark('eel', x, h, z);
    // The current that comes in at the sluice and will take a cottage with it.
    flood(m, r, y, { way: [-0.5, 0, 0.2], holes: after(r) || r.flag('#left') ? [] : [[-14, 23.4, 15.6, 2, 25.2, 21]] });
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
    r.ceiling({ ...tile, foot: 0 });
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
    deck(m, -12, -9, 13, 16, 9.6, 9.6, stone, 'b');
    deck(m, 13, -16.4, 25.4, -11, 4, 4, stone, 'eb');
    steps(m, 21, 4, -11, 4, 9.6, 0, { run: 0.55, base: 0 });
    deck(m, 13, -2.2, 25.4, 6, 9.6, 1, stone, 'ew');
    m.box(24, 0, 4, 2, 8.6, 2, stone, 'tb');
    // The way out, on foot: down off the floor at the west, and under.
    steps(m, -16.7, 0, 2, 3, 9.6, W, { run: 0.17, base: 0 });
    light(m, r, -20, 0, 8.6, 4, { reach: 13, power: 2 });
    // The vent under the lid: a tower of steps to it, and a wheel.
    for (const [x, z, w, h] of [[-8, 4, 6, 2], [-8, -3, 6, 4], [-2, -5, 6, 6], [4, -5, 6, 8]]) c.ledge(m, x, 9.6, z, w, h, 5, stone, { top: slabs, under: false });
    r.mark('vent', 4, 17.6, -5, Math.PI);
    // Benches in rows, all facing the wheel, and lanterns so that you could see whose shift it was.
    for (const z of [3.4, 6, 8.6]) for (const x of [1, 6]) bench(m, x, 9.6, z, Math.PI, 3.6);
    k.nook(m, r, -7, 9.6, 11, 'waiting', { yaw: W });
    for (const [z, h] of [[-1, 17.4], [9.6, 15.4]]) festoon(m, r, [-11.6, h, z], [12.6, h - 0.4, z + 1], 9, { sag: 1.4, lamps: 2 });
    pillarBox(m, 11.6, 9.6, 3.4);
    k.nook(m, r, 10, 9.6, 12, 'pump', { yaw: -W });
    for (const [x, z] of [[-10, 13], [11, -7], [11, 13]]) light(m, r, x, 9.6, z, 4, { reach: 17, power: 2.2 });
    light(m, r, 23.8, 4, -12, 3, { reach: 12, power: 2 });
    r.mark('pedal', ...RIGHT.hinge);
    r.mark('chock', 6, Y, -2);
    // Over the lid: the shaft's top and the way to the Beam.
    const q = r.doors['tr-17'].at;
    deck(m, -25.4, 15.4, -17.8, 19.4, q[1], 1, stone, 'sw');
    light(m, r, -18.6, q[1], 18.6, 3, { reach: 14, power: 2.2 });
    for (const x of [-8, 6, 20]) k.house(m, r, x, Y, 18.2, 6.4, 8.6, { yaw: Math.PI, deep: 1.2, lit: 0.6 });
    bubbles(m, r, -21.6, 0, 15, 30, 3);
    for (const [x, h, z] of [[-4, 27, 4], [12, 28, -4], [-14, 26, 0], [0, 30, 10]]) r.mark('glim', x, h, z);
    r.mark('eel', 19, 27, 8);
    r.mark('inside', 0, inner, 0);
    // Water: over the lid, down the shaft, and along the bottom of the room as high as its air lets it. What is inside rises in `live` while the chock goes.
    const [x0, x1, z0, z1] = [-r.w / 2, r.w / 2, -r.d / 2, r.d / 2];
    if (loose) flood(m, r, all);
    else {
      flood(m, r, all, { box: [x0, Y - 0.1, z0, x1, all, 10], sheet: true });
      flood(m, r, all, { box: [-18, Y - 0.1, 10, x1, all, z1] });
      flood(m, r, all, { box: [x0, 0, 10, -18, all, z1] });
    }
  },

  /*
   * 64 x 20 x 24. A tiled channel along the axle, and a current in it. In from the Crank Hall at the east, y 0, out of the stream. The First Sump at the
   * north, y 0, is where the current goes. Up against it, round the backs of four piers, to the Pike's at the north, y 8, and the grating it comes from.
   */
  eelrace(m, r) {
    const y = level(r),
      S = 3.6;
    r.floor({ ...tile, tint: 0xa8c4ba });
    walling(r, 3, { low: { ...dark, foot: 0.2 } });
    barrel(m, r, 'x', 13, 19.3);
    // The bed climbs to the west, in three steps with a lip on each.
    deck(m, -31.4, -11.4, -2, 8, 2.7, 2.7, stone, 'wnb');
    deck(m, -31.4, -11.4, -10, 8, 5.4, 2.7, stone, 'wnb');
    deck(m, -31.4, -11.4, -15, 8, 8, 2.6, stone, 'wnb');
    for (const x of [-2, -10, -15]) m.box(x + 1.2, x === -2 ? 0 : x === -10 ? 2.7 : 5.4, -2, 2.4, 1.3, 5, stone, 'bw');
    // Four piers to stand behind, by turns to the left and right.
    const lee: P[] = [[9, 0, -4], [2.5, 0, 4], [-6.6, 2.7, -5], [-12.6, 5.4, 3.4]];
    for (const [x, h, z] of lee) m.box(x, h, z, 1.6, 15 - h, 3.4, { ...stone, tint: 0xb0c0b4 }, 'bt');
    // Where it comes from: a grating, with something small stuck in the middle of it.
    for (let i = 0; i < 7; i++) m.bar([-31, 7.9, -9 + i * 2.6], [-31, 17, -9 + i * 2.6], 0.14, iron, 5);
    r.mark('tr-notion-lead', -28.4, 8.1, -2);
    light(m, r, 28, 0, 5, 4, { reach: 16, power: 2.4 });
    // Lanterns in a row along the vault, that lean the way the water goes.
    for (const [x, h] of [[24, 9], [10, 9.4], [-4, 10.6], [-20, 14.6]]) festoon(m, r, [x, h, -11], [x + 3, h, 8.4], 6, { sag: 1.2, lamps: 2 });
    light(m, r, 17.6, 0, -9.6, 3.6, { reach: 13, power: 2 });
    light(m, r, 2.6, 0, 7, 4, { reach: 14, power: 2 });
    light(m, r, -22.4, 8, -9.8, 3.4, { reach: 14, power: 2.4 });
    light(m, r, -29.4, 8, 6, 3.4, { reach: 13, power: 2 });
    bubbles(m, r, 24, 0, -4, 9);
    bubbles(m, r, -5, 2.7, -5.4, 8);
    bubbles(m, r, -21, 8, 5, 7);
    // It has had one tram off its rails, and everything that grows here points the way it runs.
    tramcar(m, r, 23.4, 0.1, 5.4, { yaw: 0.34, roll: 0.13 });
    for (const [x, h, z] of lee) k.weeds(m, [x + 0.86, h + 6, z - 1.6], [x + 0.86, h + 6, z + 1.6], 4);
    guide(m, [[29.6, 0.9, 2.6], [17, 0.9, -8.4], [4.6, 0.9, -6.6], [-0.4, 3.6, 5.8], [-8.4, 6.3, -7.6], [-17, 8.9, 5.6], [-22.4, 8.9, -8.6]]);
    lee.forEach(([x, h, z], i) => r.mark('eel', x + 3 + (i % 2), h + 4 + i, -z * 0.5, -W));
    // It runs west to east, turns at the drain, and leaves by it. East of that nothing moves.
    const [a, e] = [-r.w / 2, r.w / 2],
      n = -r.d / 2,
      t = r.d / 2,
      hole = r.doors['tr-10'].at[0];
    flood(m, r, y, { box: [a, 0, n, hole - 3, y, t], way: [S, 0, 0] });
    flood(m, r, y, { box: [hole - 3, 0, n, hole + 3, y, -4], way: [0.4, 0, -S] });
    flood(m, r, y, { box: [hole - 3, 0, -4, hole + 3, y, t], way: [0.6, 0, -S * 0.6] });
    flood(m, r, y, { box: [hole + 3, 0, n, e, y, t] });
    r.mark('drain', hole, 1.5, n + 2);
  },
};
export default shapes;
