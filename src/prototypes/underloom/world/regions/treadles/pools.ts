/** Scenery to the west, in the deep pools and beyond them: Tangle Kelp, Pike Pool, Under the Beam. */
import { payBoat, puncture } from './gunwale';
import type { Shapes } from '../../types';
import { bench, festoon, reel, tramcar } from './town';
import { b, barrel, beam, bubbles, c, chance, dark, deck, deco, flood, HUE, iron, k, level, light, oak, piers, shelf, silt, slabs, spline, steps, stone, tile, tilted, tube, turned, walling, type Box, type Coat, type P } from './bed';

const W = Math.PI / 2;

const shapes: Shapes = {
  /*
   * 36 x 36 x 36. Under a wood. What hangs down here leans, bends and has grown into itself: two roots make a gate as high as the room, a third goes across
   * behind it and a small one stands before the door, all of them black, with the day coming down behind. Up in the gate's right shoulder somebody has a light on.
   * In from the Pike's at the south, y 0; from Mothwood at the north, y 20. The north-west Post stands in the west wall.
   */
  kelp(m, r) {
    const y = level(r),
      q = r.doors['mo-root'].at,
      root: Coat = { tex: 'drownedoak', tint: 0x493e2b, solid: 'wood', cell: 2.5 },
      grain: Coat = { ...root, tint: 0xc8a468 },
      a = chance(m, 1, 2, 3, 7),
      // Thick where it leaves the wood and where it stands, thin between. A `toe` is spread out on the ground.
      limb = (pts: P[], top: number, waist: number, o: { toe?: number; n?: number; coat?: Coat; seg?: number } = {}) =>
        tube(m, spline(pts, o.seg ?? pts.length * 3), (t) => waist + (top - waist) * Math.max(0, 1 - t * 1.6) ** 1.4 + (o.toe ?? 0) * Math.max(0, t * 4 - 3) ** 2, o.coat ?? root, { n: o.n ?? 8 });
    r.floor({ ...silt, tint: 0xc8b48c });
    walling(r, 12, { low: { ...dark, tint: 0x8c8068 }, high: { ...tile, tint: 0x9c8c64, foot: 0 } });
    piers(m, r, 'nse', { to: 14, coat: { ...dark, tint: 0x847860, foot: 0.2 } });
    r.ceiling({ tex: 'bankearth', tint: 0x7c6848, cell: 4 });
    // The gate: two that met half way down, held on to one another for a while, and let go.
    limb([[-3, 35.6, -15], [1.6, 30.5, -11.6], [4.4, 26, -9.4], [9.6, 20, -7], [14.2, 11.5, -4.6], [15.4, 4.6, -2.4], [14.4, -1.4, 0.8]], 2.6, 1.5, { toe: 1.5, n: 9 });
    limb([[10.5, 35.6, -13.6], [6.4, 30.6, -10.4], [2, 26.2, -9.6], [-4.4, 20.4, -8.4], [-9.4, 12, -7.4], [-11, 5, -5.4], [-9.8, -1.4, -2.2]], 2.4, 1.6, { toe: 1.7, n: 9 });
    c.roots(m, 14.4, 0.5, 0.6, { n: 5, reach: 5, drop: 0.7, r: 0.5, yaw: -0.7, fan: 4, tint: root.tint, tex: 'drownedoak' });
    c.roots(m, -9.8, 0.5, -2.4, { n: 6, reach: 5, drop: 0.7, r: 0.55, yaw: 0.5, fan: 4.4, tint: root.tint, tex: 'drownedoak' });
    // Behind it, from the one side over to the other; and one before the door, not yet as thick as a person.
    limb([[17.6, 27, -15.4], [11, 21.6, -14.6], [4, 14, -15], [-2.6, 6, -14], [-5, -1.4, -11]], 1.5, 0.8, { toe: 1.2, n: 7, seg: 20 });
    limb([[-14.6, 35.6, 3], [-15, 26, 5.4], [-12.4, 17.6, 7.6], [-6, 12.4, 7.4], [1.6, 10.8, 6.2], [7, 7, 6.6], [9.4, -1.2, 8.6]], 1.4, 0.6, { toe: 1, n: 7 });
    limb([[-10, 14.6, 7.8], [-13.4, 9, 9.6], [-13.8, 4, 10], [-15.4, -0.8, 9]], 0.6, 0.5, { toe: 0.6, n: 6 });
    // The one that has wound itself round a hole as big as a room, with air in it. Somebody left a pin there.
    const hole: Box = [9, 15.4, -1.6, 14.4, 18.6, 3.4],
      [X, Z] = [11.7, 0.9];
    m.box(X, 18.6, Z, 7, 1, 6.4, grain);
    for (const [x, z, w, d] of [[8.6, 0.9, 0.8, 6.4], [14.8, 0.9, 0.8, 6.4], [11.7, -2, 5.4, 0.8], [11.7, 3.8, 5.4, 0.8]]) m.box(x, 15.4, z, w, 3.2, d, grain, 't');
    m.box(13.2, 14.4, Z, 2.4, 1.2, 4.6, grain);
    const wind: P[] = [[16.6, 35.6, 9], [15.4, 28, 7.4], [12.4, 22.6, 5.4]];
    for (let i = 0; i <= 26; i++) {
      const t = i * 0.72 + 0.2,
        fat = 1 - 0.1 * Math.abs(i - 13) / 13;
      wind.push([X + Math.sin(t) * 4.75 * fat, 20 - i * 0.2, Z + Math.cos(t) * 4.75 * fat]);
    }
    wind.push([16, 11, 3], [16.4, 5, 5.4], [15.6, -1.2, 7.8]);
    tube(m, spline(wind, 64), (t) => 1.05 - 0.25 * t + Math.max(0, t * 12 - 11) * 0.7, root, { n: 7 });
    turned(m, X, 19.3, Z, [[0, 4.8], [0.9, 3.8], [1.3, 1.6], [1.5, 0]], 9, { ...root, solid: false });
    m.lamp(X, 17.4, Z, 0xffb040, 10, 3);
    m.lamp(X, 13.4, Z, 0xffb040, 13, 9);
    r.halo(X, 15.6, Z, 0xffb850, 4.4, 1.1);
    // Where the slender roots fork the flow turns their last leaves
    // broadside. They get shorter towards the bare tip of each root.
    const frond = (p: P, length: number, azimuth: number) => {
      const dx = Math.cos(azimuth), dz = Math.sin(azimuth),
        stem = (t: number, across = 0, up = 0): P => {
          const bend = length * (0.26 * t + Math.sin(t * 5) * 0.09);
          return [p[0] + dx * bend - dz * across, p[1] - length * t + up, p[2] + dz * bend + dx * across];
        };
      const twig = Array.from({ length: 12 }, (_, i) => stem(i / 11));
      tube(m, twig, (t) => 0.125 - 0.105 * t, deco({ ...root, tint: 0x76754c }), { n: 5 });
      for (let i = 1; i < 10; i++) {
        const t = i / 11, side = i % 2 ? 1 : -1, w = 0.39 + 0.95 * Math.sin(t * Math.PI),
          middle = stem(t, w * 0.46 * side, -0.18), blade = [twig[i], stem(t, w * 0.46 * side, 0.22), stem(t, w * side, -0.44), stem(t, w * 0.49 * side, -0.61)];
        middle[0] += dx * 0.2;
        middle[2] += dz * 0.2;
        for (let j = 0; j < 4; j++) m.tri(blade[j], blade[(j + 1) % 4], middle, deco({ tint: [0x507956, 0x94a85c, 0x95a162, 0x62783e][(i + (j < 2 ? 1 : 0)) % 4], double: true, glow: 0.17, cell: 99 }));
      }
    };
    for (const [x, h, z, len, yaw] of [[-6, 12.4, 7.4, 6, 1.4], [1.6, 10.8, 6.2, 4.1, -1.8], [7, 7, 6.6, 4.4, -1.4], [-12.4, 17.6, 7.6, 8, 0.3], [-4.4, 20.4, -8.4, 7, -0.84], [4.4, 26, -9.4, 8, 1.46], [9.6, 20, -7, 7, 1.17], [11, 21.6, -14.6, 9, 1.1], [12.4, 22.6, 5.4, 5.7, 0.14], [16, 11, 3, 6, -2.41]]) {
      frond([x, h, z], len, yaw);
      frond([x, h, z], len * 0.7, yaw + 2.73);
    }
    // Fine, unbranched strands under the wood.
    for (const [x, h, z, to, far] of [[3, 27, -9, 15, 1.4], [1.4, 26, -8.6, 18, -1.6], [6.6, 24, -8, 13, 1], [-2.4, 22, -8.4, 12, 1.8], [-6, 35.5, -3, 17, 2.4], [5, 35.5, 4, 20, -2.6], [-1, 35.5, 11, 19, 3], [12, 35.5, -6, 21, 1.6], [-9, 35.5, 13, 21, -2]] as const)
      tube(m, spline([[x, h, z], [x + far * 0.2, h - (h - to) * 0.4, z + 0.5], [x + far, h - (h - to) * 0.75, z + 0.2], [x + far * 0.7, to, z - 0.6]], 6), (t) => 0.34 * (1 - t) + 0.05, { ...root, solid: false }, { n: 5 });
    // Tangled weed grows from the floor at the roots' feet.
    for (const [x, z] of [[14, 1], [-10, -2], [-5, -11], [11.42, 7.04], [-14, 9], [15.6, 7.8]]) {
      for (let i = 0; i < 8; i++) {
        const h = 1.6 + a() * 4.2;
        m.card(x + a() * 4 - 2, -0.06, z + a() * 4 - 2, 1.4 + a(), h, a() * 3, { tex: 'weed', tint: i % 2 ? 0x93b35c : 0x5b844e, sway: true, cell: 6 });
      }
    }
    // Up to Mothwood by what the Treaders had to saw off to get by.
    shelf(m, r, 'n', q[0] + 1, q[1], 6, 6);
    for (const [x, z, h] of [[-14, -3, 4], [-12, 14.6, 8], [-15, -9.6, 16]]) {
      turned(m, x, 0, z, [[0, 3.4], [0.7, 2.7], [Math.min(3, h * 0.6), 2.35], [h - 0.2, 2.5], [h, 2.4]], 9, { ...root, cell: 4 }, { caps: false });
      turned(m, x, h, z, [[-0.02, 2.4], [0, 0]], 9, { ...grain, tint: 0xe0bc80 });
    }
    light(m, r, q[0] + 3.2, q[1], -16.4, 3, { reach: 15, power: 2 });
    light(m, r, 3.4, 0, 16.4, 4, { reach: 14, power: 2 });
    light(m, r, -13, 4, -4.4, 3.2, { reach: 12, power: 2 });
    light(m, r, 6, 0, -11, 4, { reach: 14, power: 3, lean: 0.2 });
    r.mark('tr-pin-kelp', 13.2, 15.7, 0.9);
    bubbles(m, r, 0, 0, 11, 12);
    bubbles(m, r, -13, 4, -2, 9);
    for (const [x, h, z] of [[-6, 7, -6], [6.4, 6, -2], [2, 9, 6], [-9, 11, 12]]) r.mark('tangle', x, h - (z === 6 ? 2.6 : 0), z);
    for (const [x, h, z] of [[8, 12, 10], [-4, 20, 2], [3, 22, -3], [-10, 26, 4]]) r.mark('glim', x, h, z);
    // The day, behind all that.
    for (const [x, z] of [[1.6, -15.4], [-7, -14.6], [8.6, -15.6]]) r.mark('day', x, 31, z);
    m.lamp(1, 13, -15, 0xffe060, 24, 12);
    m.lamp(3, 3, -14, 0xffe060, 16, 7);
    m.lamp(0, 28, -15, 0xffd080, 18, 4);
    m.lamp(0, 33, 6, 0xc8a868, 24, 0.9);
    m.lamp(-8, 18, -11, 0xb0e2ac, 11, 5.3);
    m.lamp(4, 8, 4, 0x8acc90, 15, 6.4);
    m.lamp(-4, 10, 10, 0x8acc90, 13, 5.6);
    flood(m, r, y, { color: HUE.kelp, clear: 0.46, holes: [hole] });
  },

  /*
   * 48 x 28 x 48. Clear water over a white floor, and one fish. In at the south, y 0, from the Eel Race; out at the north, y 8. In the south-east corner a
   * ledge out of the water with a bed on it.
   */
  pikepool(m, r) {
    const y = level(r),
      q = r.doors['tr-12'].at,
      white: Coat = { ...tile, tint: 0xf0f6ee };
    r.floor({ ...silt, tint: 0xe6e8d8, cell: 4 });
    walling(r, 5.2, { low: { ...stone, tint: 0x607998, foot: 0.45 }, high: { ...white, foot: 0.18 }, to: 22 });
    for (const side of ['n', 's', 'e', 'w'] as const) r.wall(side, { ...dark, cell: 5 }, { from: 22 });
    // The bath belonged to the street once. A course of blue wave tiles
    // runs round it below the water stain and the fishing ledge.
    const glaze = deco({ ...tile, tint: 0x285f6e, cell: 4 });
    for (let side = 0; side < 4; side++) m.at(0, 0, 0, side * W, () => {
      m.box(0, 16.6, -23.34, 46.8, 1.62, 0.14, glaze, 'n');
      for (const h of [16.5, 18.22, 19.73]) m.box(0, h, -23.3, 46.8, 0.11, 0.2, deco({ ...stone, tint: 0xd9e4c6 }), 'n');
      // The tiler made a shoal that swims straight through the piers.
      // Each dark arch comes down behind the real fish at eye height.
      const bays = side % 2 ? [-20, -12, -4, 4, 12, 20] : side ? [-14, -6, 2, 10, 18] : [-18, -10, -2, 6, 14];
      for (const x of bays) {
        if ((!side && Math.abs(x - q[0]) < 6) || (side === 2 && x === -14)) continue;
        const at = (u: number, h: number, z = 0): P => [x + u, h, -23.338 + z];
        const rise = (j: number, r: number, z: number) => at(Math.cos(j * Math.PI / 12) * r, 5 + Math.sin(j * Math.PI / 12) * r, z);
        m.box(x, 4.79, -23.38, 6.34, 0.21, 0.14, { ...glaze, solid: false }, 'n');
        for (let j = 0; j < 12; j++) {
          m.tri(at(0, 5), rise(j, 3.13, 0), rise(j + 1, 3.13, 0), deco({ ...tile, solid: false, tint: 0x183b59, glow: 0.16 }));
          m.quad(rise(j, 3.13, 0), rise(j, 3.32, 0), rise(j + 1, 3.32, 0), rise(j + 1, 3.13, 0),
            deco({ ...tile, solid: false, tint: j % 3 ? 0x429d9f : 0x61a5a2, glow: 0.32 }));
        }
        for (let j = 0; j < 3; j++) {
          const face = deco({ tint: j === 1 ? 0x7cb8b9 : 0x41898b, glow: 0.35 }),
            p = (u: number, v: number) => at(1.5 * (j - 1) + u, 5.87 + Math.sin(x * 0.4 + j) * 0.28 + 0.36 * j + v, 0.031);
          m.quad(p(-0.46, 0), p(0.12, -0.24), p(0.75, 0.06), p(0, 0.22), face);
          m.tri(p(-0.74, -0.2), p(-0.42, 0), p(-0.74, 0.23), face);
        }
      }
      const crest = (i: number, dy: number): P => [i * 0.48, 17.4 + Math.sin(i * Math.PI / 4) * 0.41 + dy, -23.247];
      for (let i = -48; i < 48; i++) m.quad(crest(i, -0.12), crest(i + 1, -0.12), crest(i + 1, 0.12), crest(i, 0.12), deco({ tint: i % 3 ? 0xa2dcca : 0x69a3ac, glow: 0.26 }));
    });
    piers(m, r, 'nsew', { to: 23, thick: 1.8, out: 0.8, coat: { ...stone, tint: 0x8bada8, cell: 4 } });
    barrel(m, r, 'x', 22, 27.3, { coat: { ...tile, foot: 0, cell: 5 } });
    // Three glazed bays on the west, a strip of sky at the top of each.
    for (const z of [-12, -4, 12]) {
      const frame = deco({ ...iron, tint: 0x405459 });
      m.box(-23.29, 12.84, z, 0.23, 3.42, 5.66, frame, 'w');
      for (let j = -2; j <= 2; j++) {
        const h = 2.84 - j * j * 0.19;
        m.box(-23.15, 13.07, z + j * 1.05, 0.08, h, 0.91, deco({ tint: j % 2 ? 0x72c6c5 : 0x95d2cc, glow: 0.87 }), 'w');
      }
      m.box(-23.02, 14.1, z, 0.22, 0.13, 5.65, frame);
      m.box(-23.03, 12.62, z, 0.8, 0.24, 5.98, deco(stone), 'w');
      r.mark('bays', -22.86, 14.5, z);
      m.lamp(-20.5, 14.1, z, 0x8df9ec, 17, 6.8);
    }
    // Up to the way north.
    deck(m, q[0] - 4, -23.4, q[0] + 4, -18.6, q[1], q[1], { ...stone, cell: 4 }, 'nb');
    steps(m, -12.7, 0, -21, 4, q[1], W, { run: 0.5, base: 0 });
    // The ledge: steps up to it out of the water, a bed, a lamp.
    deck(m, 14.4, 12, 23.4, 23.4, 21, 1.4, stone, 'es');
    b.corbel(m, 23.38, 19.6, 15, 6, 2, stone, { yaw: -W });
    b.corbel(m, 17, 19.6, 23.38, 6, 2, stone, { yaw: Math.PI });
    deck(m, 11.6, 15, 14.4, 20, 20.2, 0.8, stone, 'e');
    // Someone coming from the Kelp reaches the rods first. There is too
    // much freeboard to get up there in one jump. A submerged tread takes
    // the foot, the second one just clears the water.
    deck(m, 14.4, 9.62, 21.6, 10.8, 19.53, 0.67, stone, 's');
    deck(m, 14.4, 10.8, 21.6, 12, 20.26, 1.36, stone, 's');
    for (const x of [14.88, 18.06, 21.1]) {
      beam(m, [x, 18.8, 9.86], [x, 19.85, 12.49], 0.28, 0.33, deco({ ...iron, tint: 0xca9963 }));
      beam(m, [x, 18.82, 9.86], [x, 18.82, 12.24], 0.22, 0.32, deco(iron));
      m.box(x, 18.68, 12.2, 0.3, 1.14, 0.34, deco(iron));
    }
    // The lower stone is the swim step, braced back to two stone knees under the platform.
    const strap = deco({ tex: 'plateiron', tint: 0x9a7950, glow: 0.17, uv: 2.5 });
    for (const z of [15.56, 19.44]) {
      m.box(15.35, 18.1, z, 1.85, 1.52, 0.74, deco(stone), 't');
      beam(m, [11.83, 19.36, z], [15.3, 19.54, z], 0.42, 0.38, strap);
      beam(m, [12.06, 19.29, z], [14.9, 18.32, z], 0.34, 0.42, strap);
    }
    light(m, r, 15.4, 21, 13, 3.2, { reach: 18, power: 2.4 });
    r.mark('bed', 20.6, 21, 19.6, -W);
    r.mark('ledge', 17, 21, 15.6);
    // Bait money, kept with the rods. The lead itself went down with him, and is his to give back.
    r.mark('tr-lint-rods', 17.45, 21.12, 17.32);
    const gut = deco({ tex: 'twist', tint: 0xffca7c, glow: 0.3, cell: 99 });
    for (let i = 0; i < 3; i++) {
      const coil = Array.from({ length: 19 }, (_, j): P => [17.45 + Math.cos(j * Math.PI / 9) * (0.73 + i * 0.09), 21.04 + i * 0.03, 17.32 + Math.sin(j * Math.PI / 9) * (0.59 + i * 0.09)]);
      tube(m, coil, 0.043, gut, { n: 5, caps: false });
    }
    tube(m, spline([[17.3, 21.08, 16.65], [16.71, 21.04, 16.17], [16.9, 21.04, 15.2], [17.2, 21.13, 13.72]], 10), 0.038, gut, { n: 4 });
    m.lamp(17.5, 22.7, 17.1, 0xffb255, 7, 2.6);
    // All round the edge, so that the middle is his: things it hasn't been able to eat: two boats, bollards, a tram.
    // Whoever sleeps here has been after him for a while. Three rods over the edge, one of them no longer much of a rod,
    for (const [x, lean, broke] of [[17.2, 0.5, 0], [18.8, -0.3, 1], [20.6, 0.4, 0]] as const) {
      const tip: P = [x + lean, 23.5, 9.6],
        cane = deco({ ...oak, tint: 0xe0c080, cell: 99 });
      m.bar([x + 0.25, 21, 12.4], [x, 21.9, 12.4], 0.05, deco(oak), 4);
      m.bar([x - 0.25, 21, 12.4], [x, 21.9, 12.4], 0.05, deco(oak), 4);
      tube(m, spline([[x - lean * 0.3, 21.1, 14], [x, 21.95, 12.4], broke ? [x + 0.1, 22.6, 11] : [x + lean * 0.6, 22.9, 10.9], broke ? [x + 0.5, 21.6, 10.6] : tip], 6), (t) => 0.06 - 0.04 * t, cane, { n: 3 });
      // Brass ferrule at the butt, and the little reel tucked up under the cane.
      m.bar([x - lean * 0.3, 20.98, 14.13], [x - lean * 0.24, 21.33, 13.56], 0.087, strap, 7);
      tilted(m, x - lean * 0.2, 21.29, 13.32, 0, 0, W, () => turned(m, 0, -0.13, 0, [[0, 0.17], [0.08, 0.13], [0.18, 0.13], [0.26, 0.17]], 8, strap));
      if (broke) continue;
      m.bar(tip, [tip[0] + 0.2, y + 0.3, 8.8], 0.018, deco({ tint: 0xf4f0e0, glow: 0.2, cell: 99 }), 3);
      turned(m, tip[0] + 0.2, y - 0.16, 8.8, [[0, 0.04], [0.12, 0.2], [0.24, 0.24]], 8, deco({ tint: 0xf4f0e0, glow: 0.25, cell: 99 }));
      turned(m, tip[0] + 0.2, y + 0.08, 8.8, [[0, 0.24], [0.14, 0.18], [0.26, 0.05]], 8, deco({ tint: 0xff3a24, glow: 0.5, cell: 99 }));
    }
    c.clutter(m, 22, 21, 13.2, 0.4, ['bucket', 'reel']);
    // and on the wall over the bed him, in chalk, as long as he is.
    const chalk = deco({ tint: 0xfff6dc, glow: 0.55, cell: 99 }),
      wallX = 23.34,
      draw = (line: [number, number][], t = 0.07) => {
        for (let i = 1; i < line.length; i++) m.bar([wallX, line[i - 1][1], line[i - 1][0]], [wallX, line[i][1], line[i][0]], t, chalk, 4);
      },
      top: [number, number][] = [[9.6, 23.95], [10.6, 24.25], [11.8, 24.6], [13.4, 24.85], [15, 24.75], [15.6, 25.3], [16.4, 24.6], [17.3, 24.4], [18.6, 25]],
      under: [number, number][] = [[9.8, 23.72], [10.7, 23.6], [11.8, 23.4], [13.4, 23.32], [15, 23.55], [15.5, 23.2], [16.2, 23.75], [17.3, 23.95], [18.6, 23.3]];
    draw(top);
    draw(under);
    draw([[18.6, 25], [18, 24.2], [18.6, 23.3]]);
    draw([[9.6, 23.95], [10.4, 23.9], [11.5, 24]]);
    draw([[9.8, 23.72], [10.4, 23.82], [11.5, 24]]);
    draw([[11.9, 23.45], [12.3, 24], [11.95, 24.55]]);
    for (let i = 0; i < 6; i++) draw([[9.9 + i * 0.24, 23.92], [10 + i * 0.24, 23.74]], 0.035);
    for (let i = 0; i < 7; i++) draw([[13 + i * 0.6, 24.6 - (i > 4 ? 0.12 : 0)], [13.2 + i * 0.6, 24.05]], 0.05);
    draw(Array.from({ length: 8 }, (_, i): [number, number] => [11.2 + Math.sin(i * 0.9) * 0.14, 24.27 + Math.cos(i * 0.9) * 0.14]));
    // A small one with a hat, for the size.
    draw([[8.6, 23.2], [8.75, 23.6], [8.9, 23.2]], 0.05);
    draw([[8.75, 23.6], [8.75, 23.95]], 0.05);
    draw([[8.5, 23.95], [9, 23.95], [8.9, 24.2], [8.6, 24.2], [8.5, 23.95]], 0.05);
    // Two attempts drawn on the wall. A wriggling eel, or a pin across his teeth.
    draw([[9.54, 23.85], [9, 24.04], [8.62, 24.66], [8.12, 24.78], [7.97, 24.47], [7.44, 24.4], [6.85, 24.85]], 0.084);
    draw([[9.54, 23.85], [9.04, 23.86], [8.54, 24.47], [8.16, 24.52], [8.04, 24.33], [7.44, 24.34], [6.85, 24.85]], 0.065);
    draw([[10.44, 23.22], [10.12, 24.43]]);
    draw([[10.12, 24.43], [9.95, 24.54], [10.1, 24.69], [10.25, 24.53], [10.12, 24.43]]);
    m.lamp(20.4, 23.6, 14.4, k.hue.lamp, 8, 2.2);
    // From the bottom the underside of the fishing stage is lit too.
    c.lamp(m, r, 15.4, 19.62, 13.2, { kind: 'hang', drop: 1.65, color: 0xffb058, size: 1.5, reach: 15, power: 4.8 });
    // What stands behind the door at the other end doesn't keep to its own side of it.
    // The same old root across the head of the door and down the face of the stair. The forks start inside it.
    const creep = deco({ tex: 'drownedoak', tint: 0x806447, uv: 2.4 }),
      root = (thick: number, toe: number, points: P[]) => {
        const knots = spline(points.map(([x, h, z]): P => [q[0] + x, h, z]), points.length * 2);
        tube(m, knots, (t) => (thick + (toe - thick) * t) * (1 + 0.065 * Math.sin(24 * t)), creep, { n: 6 });
      };
    root(1.08, 0.28, [[5.78, 17.1, -23.98], [5.48, 16.9, -22.84], [4, 15.4, -23], [3.1, 13.8, -22.9], [1.4, 12.8, -22.55], [-0.55, 12.55, -22.8], [-2.65, 11.45, -22.72], [-2.6, 9.7, -22.5], [-3, 8.22, -21.2], [-3.24, 7.97, -18.75], [-2.65, 6.3, -18.39], [-3.6, 3.5, -18.31], [-3.5, 1.27, -18.21], [-5.2, -0.1, -16.6]]);
    root(0.8, 0.17, [[3.1, 13.8, -22.9], [2.52, 12.3, -22.8], [2.7, 10.8, -23.14], [2.5, 9.15, -22.3], [3.2, 8, -21.45], [2.8, 8, -18.8], [2.36, 6.82, -18.4], [2.94, 4.43, -18.4], [2.76, 2.5, -18.32], [1.5, 0.72, -18], [1.76, -0.1, -15.8]]);
    root(0.55, 0.16, [[-2.6, 9.7, -22.5], [-4.2, 7.94, -22.4], [-7, 6.1, -22.2], [-10, 3.8, -22.5], [-12.4, 2, -22.1], [-14.2, -0.06, -22]]);
    root(0.51, 0.14, [[-0.55, 12.55, -22.8], [-3, 13.6, -23.08], [-4.8, 13.52, -23.29], [-7.4, 15.38, -23.6]]);
    root(0.35, 0.12, [[3.2, 8, -21.45], [4.08, 7, -20.21], [4.4, 3.6, -20.4], [6.2, -0.1, -18.74]]);
    root(0.32, 0.09, [[-2.65, 6.3, -18.39], [-1.7, 4.1, -18.51], [-2, 1.25, -18.41], [-1.1, -0.12, -17.8]]);
    // The root forced a joint in the tile and lifted a few courses clear of the stone lintel.
    root(0.41, 0.08, [[4, 15.4, -23], [5.52, 14.43, -22.94], [6.17, 13.3, -23.03], [8.36, 12.83, -23.6]]);
    root(0.25, 0.08, [[1.4, 12.8, -22.55], [2, 14.52, -22.89], [1.5, 15.44, -23.62]]);
    root(0.23, 0.06, [[-3, 13.6, -23.08], [-3.94, 12.41, -23], [-5.32, 11.8, -23.59]]);
    root(0.24, 0.08, [[2.94, 4.43, -18.4], [1.66, 3.55, -18.46], [1.12, 2.27, -18.82]]);
    const trim = deco({ ...stone, solid: false, tint: 0xa09172 });
    for (const side of [-1, 1]) {
      const x = q[0] + side * 1.75;
      m.box(x, 8, -23.16, 0.72, 3.4, 0.69, trim, 'nb');
      m.box(x, 11.02, -23.06, 0.97, 0.36, 0.84, strap, 'n');
    }
    m.box(q[0], 11.36, -23.06, 4.78, 0.66, 0.91, trim, 'n');
    for (const [x, h, angle] of [[-3.1, 12.32, 0.14], [2.68, 12.08, -0.14], [4.64, 16.58, 0.28], [5.36, 15.43, -0.22], [6.29, 16.97, -0.25]])
      tilted(m, q[0] + x, h, -23.37, 0, 0, angle, () => m.box(0, 0, 0, 1.32, 0.85, 0.52, deco({ ...white, solid: false, cell: 99 }), 'n'));
    m.lamp(q[0], 10.4, -21.5, 0xffaf47, 15, 12);
    r.halo(q[0], 10.2, -22.3, 0xffac40, 4.5, 1.1);
    // Both keels are down in the silt. Keep the centre clear for the pike.
    k.boat(m, -13, 0.22, 16, 8, { yaw: 1.3, roll: 0.3 });
    k.boat(m, 14, 0.2, -15, 7, { yaw: 1.9, roll: -0.35 });
    // The tram went in nose first, and the bottom has closed over that end of it: a bank of silt up to its windows, and a stone under its other wheels.
    tramcar(m, r, -15.4, 0.35, -15, { yaw: 0.6, roll: 0.3, long: 8 });
    // You see the underside on the swim past. Tie the raised buffer into the chassis.
    tilted(m, -15.4, 0.35, -15, 0.6, 0, 0.3, () => {
      m.box(0, 0.61, 0, 7.98, 0.18, 2.29, strap, 't');
      for (const side of [-1, 1]) m.box(0, 0.4, 1.03 * side, 7.86, 0.32, 0.17, strap, 't');
    });
    {
      const [s, q_] = [Math.sin(0.6), Math.cos(0.6)],
        along = (t: number, side = 0): [number, number] => [-15.4 + q_ * t + s * side, -15 - s * t + q_ * side],
        bank: Coat = { ...silt, tint: 0xe6e8d8, cell: 4 };
      for (const [t, side, w, h] of [[-3.7, 0.2, 3.6, 1.7], [-1.7, 1.2, 2.9, 0.9], [-2.2, -1.5, 2.8, 1.1], [-5.6, -0.4, 2.8, 0.8]]) {
        const [x, z] = along(t, side);
        turned(m, x, -0.05, z, [[0, w], [h * 0.4, w * 0.72], [h * 0.8, w * 0.4], [h, 0]], 11, bank, { caps: false });
      }
      // The tilted axle is 1.86 m along the wreck, its wheel rims just under a metre up.
      const [bx, bz] = along(1.86);
      m.at(bx, 0, bz, 0.6, () => {
        m.box(0, 0, 0, 2.04, 0.77, 2.7, stone, 'bt');
        m.box(0, 0.77, 0, 2.18, 0.2, 2.82, { ...stone, tint: 0xa8a590 }, 'b');
        for (const side of [-1, 1]) turned(m, 0.1, -0.05, side * 1.08, [[0, 1.65], [0.46, 1.1], [0.83, 0]], 9, bank, { caps: false });
      });
    }
    for (const [x, z] of [[-21.4, -8], [4, 15], [21.4, 4], [-21.4, 9]]) k.bollard(m, x, 0, z, 1.6);
    for (const [x, z] of [[-21, 21], [-21, -20], [21, -21]]) light(m, r, x, 0, z, 6, { reach: 20, power: 2.2 });
    m.lamp(0, 25, 0, 0xd0f0e4, 36, 2.2);
    m.lamp(-12, 6, -12, 0x9ffbdf, 12, 3.6);
    // Honey-coloured sand where the noon light comes to rest. The
    // cold water behind the teeth stays dark when the mouth opens.
    for (const [x, z] of [[-7, -3], [0, 6], [7, -1]]) m.lamp(x, 4.1, z, 0xffcb85, 15.3, 3.25);
    r.mark('pike', 0, 3, 0);
    r.mark('tr-patch-pike', 0, 0.3, 0);
    r.mark('tr-notion-lead', 2.2, 0.3, 1.2);
    for (const [x, h, z] of [[-10, 8, -2], [12, 9, -12]]) r.mark('eel', x, h, z);
    bubbles(m, r, 11.4, 0, 19.6, 10);
    bubbles(m, r, -19, 0, 0, 10);
    bubbles(m, r, 7, 0, -20, 9);
    flood(m, r, y, { color: 0x085165, murk: 0.03, clear: 0.93 });
  },

  /*
   * 48 x 36 x 28. The floor under the Roll. In at the north-east, y 0, under water, and up a beach. The Roll comes down out of the north like the side of a
   * ship; a menders' scaffold goes up it to a slit in the cloth, y 30, sewn shut.
   */
  underbeam(m, r) {
    const y = level(r),
      q = r.doors['ro-treadles'].at,
      [ox, oy, oz] = r.plan.at!,
      // The Roll is a drum from frame.ts: its axis at y -102, z 116, half as thick as 51 m, from x -86 to -2.
      [cy, cz, R, west] = [-102 - oy, 116 - oz, 51, -86 - ox],
      high = (z: number) => cy - Math.sqrt(Math.max(0, R * R - (z - cz) ** 2)),
      cloth: Coat = { tex: 'folded', tint: 0xc13432, glow: 0.14, solid: 'cloth', cell: 3 },
      sand: Coat = { ...silt, tint: 0xb89c84, cell: 4 },
      // How high the beach is at (x, z): out of the water in the west, and not even.
      shore = (x: number, z: number) => Math.max(0, Math.min(1, (12.8 - x) / 23.6)) * (7.2 + Math.sin(x * 0.5 + z * 0.4) * 0.5 * Math.max(0, Math.min(1, (x + 11) / 6)));
    r.floor(silt);
    walling(r, 9, { low: { ...dark, tint: 0x4c7183, cell: 5 }, high: { ...tile, tint: 0x5c5654, foot: 0, cell: 5 } });
    r.ceiling({ ...oak, tint: 0x5c4c48, cell: 4 });
    piers(m, r, 'sew', { to: 35 });
    // The cloth, round the slit.
    const zs = [-13.4, -10, -6.6, -3.2, 0.2, 3.6, 7];
    for (let i = 1; i < zs.length; i++) {
      const [z0, z1] = [zs[i - 1], zs[i]],
        [y0, y1] = [high(z0), Math.min(35.4, high(z1))];
      for (const [x0, x1] of [[west, q[0] - 2], [q[0] + 2, 23.4]]) m.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], cloth);
    }
    // Inside the slit one sees how many times it goes round.
    const edge: Coat = { tex: 'folded', tint: 0xd0b08c, solid: 'cloth', cell: 3 };
    for (const s of [-1, 1]) {
      m.clip(q[0] + s * 2.1, 30, -6.7, 0.2, 5.4, 13.6, 'cloth');
      // Turn upon turn of it, each with its own weight on the next.
      const turns = [0xd0b08c, 0xb8584a, 0xe6cfa4, 0x8c5a58, 0xd89a5c, 0xc8a88c],
        side = (z: number, h: number, i: number): P => [q[0] + s * (1.98 - Math.abs(Math.sin(z * 0.45 + i * 1.7 + s)) * 0.16), 30 + h, z],
        top = (i: number, z: number) => i * 0.92 + (i ? Math.sin(z * 0.38 + i) * 0.16 : 0);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 7; j++) {
          const [a, e] = [-13.5 + j * 1.95, -13.5 + (j + 1) * 1.95],
            [p0, p1, p2, p3] = [side(a, top(i, a), i), side(e, top(i, e), i), side(e, top(i + 1, e), i), side(a, top(i + 1, a), i)],
            coat: Coat = { ...edge, tint: turns[i], solid: false };
          if (s < 0) m.quad(p1, p0, p3, p2, coat);
          else m.quad(p0, p1, p2, p3, coat);
        }
    }
    // Its floor has come open along a seam: laced, tight enough to walk on, and between the laces it is a long way down.
    {
      const fs = [-13.4, -11.4, -10, -8.4, -6.4, -4.2, -2, 0],
        gape = (z: number) => 1.05 * Math.min(1, Math.max(0, (z + 11.4) / 6)) ** 0.7,
        mid = (z: number) => q[0] - 0.3 + Math.sin(z * 0.6) * 0.16,
        [l, e] = [q[0] - 2, q[0] + 2],
        gold = deco({ tex: 'twist', tint: 0xffc84c, glow: 0.7, cell: 99 });
      for (let i = 1; i < fs.length; i++) {
        const [a, z] = [fs[i - 1], fs[i]],
          [ya, yz] = [Math.min(30, high(a)), Math.min(30, high(z))],
          [la, lz, ra, rz] = [mid(a) - gape(a), mid(z) - gape(z), mid(a) + gape(a), mid(z) + gape(z)];
        for (const [x0, x1, w0, w1] of [[l, l, la, lz], [ra, rz, e, e]]) {
          m.quad([x1, 30, z], [w1, 30, z], [w0, 30, a], [x0, 30, a], cloth);
          m.quad([x0, ya, a], [w0, ya, a], [w1, yz, z], [x1, yz, z], cloth);
        }
        if (gape(z) <= 0) continue;
        for (let n = 0; n < 3; n++) {
          const at = (y: number, k_: number) => 30 + (y - 30) * (1 - k_),
            c_: Coat = { ...edge, tint: [0xb8584a, 0xe6cfa4, 0xd89a5c][n], glow: 0.3 },
            [b0, b1, t0, t1] = [at(ya, n / 3), at(yz, n / 3), at(ya, (n + 1) / 3), at(yz, (n + 1) / 3)];
          m.quad([lz, b1, z], [la, b0, a], [la, t0, a], [lz, t1, z], c_);
          m.quad([ra, b0, a], [rz, b1, z], [rz, t1, z], [ra, t0, a], c_);
        }
      }
      m.clip(mid(-5), 29.9, -5.6, 2.8, 0.1, 11.4, 'cloth');
      // One long running stitch from the threshold, and then the laces.
      for (let i = 0; i < 2; i++) m.bar([mid(-13) - 0.02, 30.04, -13.3 + i], [mid(-13) + 0.02, 30.04, -12.7 + i], 0.07, gold, 4);
      for (let i = 0; i < 12; i++) {
        const z = -10.4 + i * 0.85,
          w = (n: number) => gape(n) + 0.2,
          s = i % 2 ? -1 : 1;
        const a = mid(z) - s * w(z), b = mid(z + 0.85) + s * w(z + 0.85);
        puncture(m, [a, 30, z], true);
        tube(m, [[a, 29.77, z], [a, 30.065, z], [a * 0.88 + b * 0.12, 30.13, z + 0.11], [b * 0.88 + a * 0.12, 30.13, z + 0.74], [b, 30.065, z + 0.85], [b, 29.77, z + 0.85]], 0.067, gold, { n: 6 });
      }
      // Somebody has let a line down through it, with a light every few metres, to see how far.
      const [lx, lz] = [mid(-3) + 0.1, -3];
      m.bar([lx, 30, lz], [lx, 9.4, lz], 0.03, deco({ tint: 0xe8d8a8, glow: 0.3, cell: 99 }), 3);
      for (const [y, s] of [[26.4, 1], [21, 1], [15.4, 1.1], [9.6, 1.3]]) {
        turned(m, lx, y - 0.5 * s, lz, [[0, 0.1 * s], [0.08, 0.2 * s], [0.4 * s, 0.24 * s], [0.56 * s, 0.06]], 6, { tint: k.hue.lamp, glow: 1, solid: false });
        r.halo(lx, y - 0.2, lz, 0xffc070, 1.6 * s, 0.5);
      }
      m.lamp(lx, 24, lz, 0xffa060, 11, 5);
      m.lamp(lx, 9, lz - 1, 0xff9060, 17, 9);
    }
    // The end of the drum: an iron cheek, and what it stands on.
    for (let i = 0; i < 9; i++) {
      const t0 = -13.4 + i * 2.3,
        t1 = t0 + 2.3;
      m.quad([west, Math.min(35.4, high(t0)), t0], [west, Math.min(35.4, high(t1)), t1], [west, 35.4, t1], [west, 35.4, t0], { ...k.iron, cell: 4, double: true });
    }
    // Behind the cloth, so that nothing stands before that.
    m.box(west - 1.4, 0, -13.25, 2.6, 35.4, 0.4, { ...stone, cell: 4 }, 'tbn');
    // The beach: one slope, out of the dark and up to where they slept.
    const [NX, NZ] = [12, 5],
      bx = (i: number) => -23.4 + (36.4 * i) / NX,
      bz = (j: number) => -13.4 + (26.8 * j) / NZ,
      on = (i: number, j: number): P => [bx(i), shore(bx(i), bz(j)), bz(j)];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) m.quad(on(i, j + 1), on(i + 1, j + 1), on(i + 1, j), on(i, j), sand);
    // Lay the hem on the same two triangles as the sand. The slope
    // changes across the beach, even between two nearby lamp feet.
    const sandAt = (x: number, z: number) => {
      const a = (x - bx(0)) / (bx(1) - bx(0)), b = (z - bz(0)) / (bz(1) - bz(0)),
        i = Math.max(0, Math.floor(a)), j = Math.max(0, Math.floor(b)),
        u = a - i, v = b - j, h = (di: number, dj: number) => on(i + di, j + dj)[1];
      return u + v < 1 ? (1 - u - v) * h(0, 0) + u * h(1, 0) + v * h(0, 1)
        : (u + v - 1) * h(1, 1) + (1 - u) * h(0, 1) + (1 - v) * h(1, 0);
    };
    // The west edge reaches the pier. The other folds back to the
    // wall, closing the passage that used to lead behind the turn.
    const left = -23.42, right = -1.28, cut = -14.2, rod = high(-12.6) + 0.7,
      rows = [-2.3, -1.1, 0, 0.8, 1.8, 2.8, 3.8, 4.8, 5.6, 6.5, 7.4, 10, 14, 18],
      fall = (x: number, h: number, out = 0): P => {
        const t = Math.max(0, h) / 18, slack = 1 - t,
          wave = 0.38 * Math.sin(x * 0.93 + 2.5) + 0.25 * Math.sin(x * 0.4 + 3),
          z = -12.3 + (wave + 2.04) * slack ** 2 - Math.min(h, 0),
          foot = sandAt(x, z) + (x > -11 ? 0.1 : 0.06);
        return [x, foot + t * (rod - foot), z + out];
      },
      split = (h: number) => h <= 0 || h >= 7.4 ? 0 : 0.07 + 0.24 * Math.sin(Math.PI * h / 7.4) ** 2,
      fold = (s: number, h: number) => fall(cut + s * split(h), h, split(h) * 0.34),
      red = { ...cloth, tex: 'carpet', tint: 0xd23d36, double: true, cell: 3 },
      selvage = deco({ tex: 'folded', tint: 0xe6814a, double: true });
    for (let j = 1; j < rows.length; j++) {
      const lo = rows[j - 1], hi = rows[j];
      for (const s of [-1, 1]) {
        const end = s < 0 ? left : right, n = Math.round(Math.abs(end - cut)),
          // A pinch of velvet catches the shaft. The point comes out beyond it.
          at = (i: number, h: number) => i === 0 ? fold(s, h) : fall(cut + (end - cut) * i / n, h, s < 0 && i === 1 && h === 4.8 ? 0.44 : 0);
        for (let i = 0; i < n; i++) {
          const l = s < 0 ? i + 1 : i, rgt = s < 0 ? i : i + 1,
            uv = (k: number, h: number): [number, number] => [s * k / 2, h / 2];
          m.quad(at(l, lo), at(rgt, lo), at(rgt, hi), at(l, hi), red, [uv(l, lo), uv(rgt, lo), uv(rgt, hi), uv(l, hi)]);
        }
        if (lo >= 0 && hi <= 7.4) {
          const lip = (h: number) => fall(cut + s * (split(h) + 0.09), h, split(h) * 0.34 + 0.025);
          m.quad(fold(s, lo), lip(lo), lip(hi), fold(s, hi), selvage);
        }
      }
      if (lo >= 0) {
        const tuck = (h: number): P => [right + 0.64, fall(right, h)[1] - (h === 0 ? 0.55 : 0), -13.46];
        m.quad(fall(right, lo), tuck(lo), tuck(hi), fall(right, hi), red);
        if (hi <= 7.4) {
          // The second turn, in shadow behind the split. One smooth
          // face for the hem and pins, even across the widest stitches.
          const back = (h: number) => fall(cut, h, -0.87 * split(h));
          for (const s of [-1, 1]) m.quad(fold(s, lo), back(lo), back(hi), fold(s, hi), { ...red, solid: false, tint: 0x360e24, glow: 0 });
          m.quad(fold(-1, lo), fold(1, lo), fold(1, hi), fold(-1, hi), { unseen: true, solid: 'cloth' });
        }
      }
    }
    // The pole is socketed into the wall and the cheek of the drum.
    tube(m, [[left, rod, -12.3], [west + 0.45, rod, -12.3]], 0.26, iron, { n: 8 });
    for (const x of [left + 0.18, west - 0.15]) m.box(x, rod - 0.58, -12.3, 0.51, 1.06, 1.06, deco(iron));
    for (let i = 0; i < 7; i++) {
      const x = -22.5 + i * 1.6;
      tube(m, [[x, rod + 0.13, -12.52], [x, rod + 0.34, -12.31], [x, rod + 0.18, -11.97], [x, rod - 0.28, -11.98], [x, rod - 0.54, -12.31]], 0.105, deco({ tex: 'twist', tint: 0xebac67 }), { n: 5 });
    }
    for (let i = 0; i <= 30; i++) {
      const x = left + 0.3 + i * (right - left - 0.6) / 30, p = fall(x, rows[0]), z = p[2] + 0.37 + i % 3 * 0.1;
      m.bar(p, [x + Math.sin(i * 2.3) * 0.12, sandAt(x, z) + 0.045, z], 0.045, deco({ tex: 'twist', tint: 0xffd49a }), 4);
    }
    // The stitch disappears through the pierced edges. The last
    // loop climbs to the eye of the needle, point buried in the fold.
    const silk = deco({ tint: 0xffb632, glow: 0.46, cell: 99 }),
      steel = deco({ tint: 0xb6d4dc, glow: 0.37 }),
      hole = (s: number, h: number, d: number) => fall(cut + s * (split(h) + 0.23), h, d);
    for (let i = 0; i < 6; i++) {
      const h = 0.88 + i * 0.59, s = i % 2 ? -1 : 1;
      puncture(m, hole(s, h, 0), false);
      puncture(m, hole(-s, h + 0.29, 0), false);
      tube(m, [hole(s, h, -0.085), hole(s, h, 0.14), fall(cut, h + 0.14, 0.202), hole(-s, h + 0.29, 0.16), hole(-s, h + 0.29, -0.1)], 0.068, silk, { n: 6, caps: false });
    }
    const eye = fall(cut + 1.05, 5.78, 0.39),
      point = (t: number, b = 0, d = 0): P => [eye[0] + t * 0.92 - b * 0.39, eye[1] + t * 0.39 + b * 0.92, eye[2] + t * 0.108 + d];
    tube(m, [point(-4), point(-2.65), point(-0.42)], (t) => 0.029 + t * 0.091, steel, { n: 7 });
    tube(m, [point(-0.48), point(-0.23, 0.185), point(0.2, 0.185), point(0.36), point(0.2, -0.185), point(-0.23, -0.185), point(-0.48)], 0.07, steel, { n: 6 });
    const thread = [hole(1, 4.34, -0.1), hole(1, 4.34, 0.29), point(-0.2, -0.78, 0.54), point(0, -0.31, 0.33), eye, point(0, 0, -0.22), point(0.39, -0.36, -0.24), point(0.58, -0.89, -0.16), point(0.53, -1.32, -0.12)];
    for (let i = 1; i < thread.length; i++) m.bar(thread[i - 1], thread[i], 0.046, silk, 6);
    // Their lamps stand along the foot of it with the light going up. So it is red all the way to the top, and nothing else in here is lit.
    const up = (x: number, h: number, z: number, reach: number, power: number) => {
      tilted(m, x, h, z, 0, -0.5, 0, () => {
        turned(m, 0, 0.5, 0, [[0, 0.2], [0.55, 0.5]], 9, { ...iron, cell: 99 }, { caps: 'bottom' });
        turned(m, 0, 0.98, 0, [[0, 0.46], [0.01, 0.46]], 9, { tint: 0xffe2b0, glow: 1, solid: false, cell: 99 });
      });
      // Each foot finds the beach. The yoke runs through the bowl.
      m.bar([x - 0.36, h + 0.57, z - 0.3], [x + 0.36, h + 0.57, z - 0.3], 0.07, deco(iron), 6);
      for (const [dx, dz] of [[-0.4, 0.32], [0.4, 0.32], [0, -0.66]])
        m.bar([x + dx, sandAt(x + dx, z + dz) - 0.04, z + dz], [x + dx * 0.62, h + 0.58, z - 0.3], 0.052, deco(iron), 5);
      m.lamp(x, h + 2.4, z - 0.6, 0xffb888, reach, power);
      r.halo(x, h + 1.1, z - 0.2, 0xffd0a0, 2.2, 0.5);
    };
    for (const x of [-19, -12, -5]) up(x, sandAt(x, -5.3), -5.3, 17, 4.6);
    // And up under the curve, off the scaffold.
    for (const [x, h, z] of [[-14, 21, -5], [-2, 21, -4], [10.4, 20, -5], [18, 21, -6]]) m.lamp(x, h, z, 0xff9870, 16, 4);
    // What there is behind the seam is gold.
    m.lamp(q[0], 32.4, -11.8, 0xffc050, 13, 5);
    m.lamp(q[0], 31.8, -3, 0xffc050, 11, 2.4);
    r.halo(q[0], 32, -13, 0xffc050, 3.6, 0.55);
    // Cold light off the water separates the shore from the hung red.
    m.lamp(13.2, 5.7, -8.85, 0x69e6ef, 14, 6);
    m.lamp(5.2, 6.5, -10.5, 0x68bcd6, 11, 4.6);
    payBoat(m, r);
    // The keeper's plate sits on the aft thwart, clear of the pay packet.
    r.mark('tr-page-lamps', -8.61, 7.79, 7.91);
    c.ledge(m, -2.4, 0, 2.7, 2.6, 5.6, 2.6, stone, { top: slabs });
    // The scaffold: a floor every four and a half metres and a way up between them at alternate ends.
    const S = 4.9;
    for (let i = 0; i < 6; i++) {
      const h = 7.4 + i * 4.52,
        x = i % 2 ? -1 : 1;
      deck(m, -1, 1, 13.4, 4.4, h, 0.24, { ...oak, cell: 3 }, '', { ...oak, tint: 0xd0d6c4 });
      if (i < 5) {
        for (const e of [1.5, 3]) {
          const cx = 6.2 + x * (e < 2 ? 5 : 1.7), post = 6.2 + (e < 2 ? x * 7 : 0),
            bearer = { ...oak, tint: 0xad967c, solid: false } as const;
          c.ledge(m, cx, h + e - 0.2, S + 0.9, 2.6, 0.2, 2, oak);
          const end = cx + Math.sign(cx - post) * 0.93;
          beam(m, [post, h + e - 0.31, 6.6], [end, h + e - 0.31, 6.6], 0.22, 0.24, bearer);
          beam(m, [post, h + e - 1.45, 6.6], [cx, h + e - 0.36, 6.6], 0.16, 0.18, bearer);
        }
      }
    }
    for (const x of [-0.8, 6.2, 13.2]) for (const z of [1.2, 4.2, 6.6]) m.box(x, 0, z, 0.26, 34, 0.26, { ...oak, cell: 6 }, 'tb');
    for (const h of [12, 21, 30]) for (const z of [1.2, 6.6]) beam(m, [-0.8, h - 4, z], [13.2, h, z], 0.16, 0.16, { ...oak, solid: false, cell: 6 });
    c.ledge(m, q[0], 29.72, 0.42, 4, 0.25, 0.84, oak);
    light(m, r, 14.6, 0, -11.8, 4, { reach: 17, power: 4.4 });
    // From the door, under the water, the red has to be seen as well.
    m.lamp(4, 3.4, -8, 0xff7858, 17, 6);
    m.lamp(-6, 7, -7, 0xff6048, 15, 5);
    light(m, r, 10.4, 0.8, 11.4, 3.4, { reach: 13, power: 2.2 });
    light(m, r, -9, 7.2, 9.6, 3.4, { reach: 20, power: 2.6 });
    c.lamp(m, r, 12.6, 30, 3, { kind: 'post', h: 1.6, color: k.hue.lamp, reach: 13 });
    // Menders were here, a good while ago, with thread enough for the first metre of it.
    reel(m, -18.4, 7.2, 2.4, 2.2, 0xb05a48);
    reel(m, -16.2, 7.2, 4.2, 1.4, 0xd8b45c);
    reel(m, -19.6, 7.2, 5.4, 1.1, 0x5c8a8c);
    reel(m, 10.6, 21.2, 2.7, 1, 0xb05a48);
    bench(m, -9.4, 7.2, 12.4, Math.PI);
    festoon(m, r, [-1, 13.6, 1.1], [-22.8, 12, 9], 9, { sag: 2, lamps: 2 });
    r.mark('bed', -14, 7.2, 9.6, Math.PI);
    r.mark('spawn.tr-17', 17.7, y ? y - 1.03 : 0.08, -9.6, -1.43);
    r.mark('spawn.ro-treadles', q[0], 30.06, -9.6, 0);
    for (const [x, h, z] of [[-6, shore(-6, -4) + 0.1, -4], [4, 7.5, 2.6], [-16, 7.3, 2]]) r.mark('den', x, h, z);
    m.lamp(-14, 13, 8, 0xe0a890, 20, 0.8);
    flood(m, r, y, { color: 0x173945, murk: 0.045, mirror: 0x27485a });
  },
};
export default shapes;
