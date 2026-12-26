/** Scenery to the west, in the deep pools and beyond them: Tangle Kelp, Pike Pool, Under the Beam. */
import type { Shapes } from '../../types';
import { bench, festoon, reel, tramcar } from './town';
import { b, barrel, beam, bubbles, c, chance, dark, deck, deco, drape, flood, HUE, iron, k, level, light, oak, piers, shelf, silt, slabs, steps, stone, tile, tilted, tube, turned, walling, type Box, type Coat, type P } from './bed';

const W = Math.PI / 2;

const shapes: Shapes = {
  /*
   * 36 x 36 x 36. Roots of the wood overhead, hanging down into the water. In from the Pike's at the south, y 0; from Mothwood at the north, y 20. The
   * north-west Post stands in the west wall.
   */
  kelp(m, r) {
    const y = level(r),
      q = r.doors['mo-root'].at,
      root: Coat = { tex: 'drownedoak', tint: 0x8c9c80, solid: 'wood', cell: 4 },
      a = chance(m, 1, 2, 3, 7);
    r.floor(silt);
    walling(r, 12, { high: { ...tile, tint: 0x8fae9c } });
    piers(m, r, 'nse', { to: 14 });
    r.ceiling({ tex: 'bankearth', tint: 0x6c7a68, cell: 4 });
    for (const [x, z, t, low] of [[-6, -8, 1.3, 0], [7, -4, 1.5, 0], [1, 5, 1.1, 0], [11, 9, 0.9, 6], [-9, 13, 0.8, 0], [12, -13, 1, 3], [-2, -14, 0.7, 9], [4, 13, 0.6, 12]] as const) {
      const pts: P[] = [];
      for (let i = 0; i <= 6; i++) {
        const v = 35.3 - ((35.3 - low) * i) / 6;
        pts.push([x + Math.sin(i * 1.4 + x) * 1.2 * (i / 6 + 0.2), v, z + Math.cos(i * 1.2 + z) * 1.2 * (i / 6 + 0.2)]);
      }
      tube(m, pts, (u) => t * (1.25 - 0.55 * u) + (u > 0.94 && low === 0 ? t * 0.8 : 0), root, { n: 8 });
      if (!low) c.roots(m, x, 0.3, z, { n: 5, reach: 4, drop: 0.4, r: t * 0.24, tint: root.tint });
    }
    for (let i = 0; i < 26; i++) m.card(-15.6 + a() * 31, 9 + a() * 4, -15.6 + a() * 31, 2.2, 22, a() * 3, { tex: 'weed', tint: k.hue.weed, sway: true, cell: 9 });
    // Up to Mothwood by the knees of the roots.
    shelf(m, r, 'n', q[0] + 1, q[1], 6, 6);
    for (const [x, z, h, w] of [[-14, -3, 4, 5], [-12, 14.6, 8, 5], [-15, -9.6, 16, 5]]) c.ledge(m, x, 0, z, w, h, 5, { ...dark, cell: 4 }, { top: slabs, under: false });
    light(m, r, q[0] + 3.2, q[1], -16.4, 3, { reach: 15, power: 2 });
    light(m, r, 3.4, 0, 16.4, 4, { reach: 16, power: 2.4 });
    light(m, r, -13, 4, -4.4, 3.2, { reach: 14, power: 2 });
    light(m, r, 14, 0, -4, 4, { reach: 14, power: 2, lean: 0.2 });
    // A knot in a root as big as a room, with air in it, and a pin somebody left.
    const hole: Box = [9, 15.4, -1.6, 14.4, 18.6, 3.4];
    m.box(11.7, 18.6, 0.9, 7, 1, 6.4, root);
    for (const [x, z, w, d] of [[8.6, 0.9, 0.8, 6.4], [14.8, 0.9, 0.8, 6.4], [11.7, -2, 5.4, 0.8], [11.7, 3.8, 5.4, 0.8]]) m.box(x, 15.4, z, w, 3.2, d, root, 't');
    m.box(13.2, 14.4, 0.9, 2.4, 1.2, 4.6, root);
    m.bar([13.2, 14.4, 0.9], [17.4, 11, 0.9], 0.6, root, 7);
    m.lamp(11.7, 17.6, 0.9, k.hue.lamp, 8, 1.4);
    r.mark('tr-pin-kelp', 13.2, 15.7, 0.9);
    bubbles(m, r, 0, 0, 11, 12);
    bubbles(m, r, -13, 4, -2, 9);
    for (const [x, h, z] of [[-6, 7, -6], [6.4, 6, -2], [2, 9, 6], [-9, 11, 12]]) r.mark('tangle', x, h, z);
    for (const [x, h, z] of [[8, 12, 10], [-4, 20, 2], [6, 24, -10], [-10, 26, 4]]) r.mark('glim', x, h, z);
    m.lamp(0, 33, 0, 0x9cc8a8, 24, 0.9);
    flood(m, r, y, { color: 0x4d7048, holes: [hole] });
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
    walling(r, 22, { low: { ...white, foot: 0.3 }, high: { ...dark, cell: 5 } });
    piers(m, r, 'nsew', { to: 23, thick: 1.8, out: 0.8, coat: white });
    barrel(m, r, 'x', 22, 27.3, { coat: { ...tile, foot: 0, cell: 5 } });
    // Up to the way north.
    deck(m, q[0] - 4, -23.4, q[0] + 4, -18.6, q[1], q[1], { ...stone, cell: 4 }, 'nb');
    steps(m, -12.7, 0, -21, 4, q[1], W, { run: 0.5, base: 0 });
    // The ledge: steps up to it out of the water, a bed, a lamp.
    deck(m, 14.4, 12, 23.4, 23.4, 21, 1.4, stone, 'es');
    b.corbel(m, 23.38, 19.6, 15, 6, 2, stone, { yaw: -W });
    b.corbel(m, 17, 19.6, 23.38, 6, 2, stone, { yaw: Math.PI });
    deck(m, 11.6, 15, 14.4, 20, 20.2, 0.8, stone, 'e');
    light(m, r, 15.4, 21, 13, 3.2, { reach: 18, power: 2.4 });
    r.mark('bed', 20.6, 21, 19.6, -W);
    r.mark('ledge', 17, 21, 15.6);
    // All round the edge, so that the middle is his: things it hasn't been able to eat: two boats, bollards, a tram.
    k.boat(m, -13, 0.6, 16, 8, { yaw: 1.3, roll: 0.3 });
    k.boat(m, 14, 0.5, -15, 7, { yaw: 1.9, roll: -0.35 });
    tramcar(m, r, -15.4, 1.72, -15, { yaw: 0.6, roll: 0.5, long: 8 });
    for (const [x, z] of [[-21.4, -8], [4, 15], [21.4, 4], [-21.4, 9]]) k.bollard(m, x, 0, z, 1.6);
    for (const [x, z] of [[-21, 21], [-21, -20], [21, -21]]) light(m, r, x, 0, z, 6, { reach: 20, power: 2.2 });
    m.lamp(0, 25, 0, 0xd0f0e4, 36, 1.6);
    r.mark('pike', 0, 3, 0);
    r.mark('tr-patch-pike', 0, 0.3, 0);
    for (const [x, h, z] of [[-10, 8, -2], [12, 9, -12]]) r.mark('eel', x, h, z);
    bubbles(m, r, 11.4, 0, 19.6, 10);
    bubbles(m, r, -19, 0, 0, 10);
    bubbles(m, r, 7, 0, -20, 9);
    flood(m, r, y, { color: 0x5f9a90, murk: 0.05 });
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
      cloth: Coat = { tex: 'carpet', tint: 0xf05a40, glow: 0.05, solid: 'cloth', cell: 3 },
      sand: Coat = { ...silt, tint: 0xb89c84, cell: 4 },
      // How high the beach is at (x, z): out of the water in the west, and not even.
      shore = (x: number, z: number) => Math.max(0, Math.min(1, (12.8 - x) / 23.6)) * (7.2 + Math.sin(x * 0.5 + z * 0.4) * 0.5 * Math.max(0, Math.min(1, (x + 11) / 6)));
    r.floor(silt);
    walling(r, 9, { low: { ...dark, tint: 0x7c7470, cell: 5 }, high: { ...tile, tint: 0x5c5654, foot: 0, cell: 5 } });
    r.ceiling({ ...oak, tint: 0x5c4c48, cell: 4 });
    piers(m, r, 'sew', { to: 35 });
    // The cloth, round the slit.
    const zs = [-13.4, -10, -6.6, -3.2, 0.2, 3.6, 7];
    for (let i = 1; i < zs.length; i++) {
      const [z0, z1] = [zs[i - 1], zs[i]],
        [y0, y1] = [high(z0), Math.min(35.4, high(z1))];
      for (const [x0, x1] of [[west, q[0] - 2], [q[0] + 2, 23.4]]) m.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], cloth);
      if (y0 < 30) m.quad([q[0] - 2, y0, z0], [q[0] + 2, y0, z0], [q[0] + 2, Math.min(30, y1), z1], [q[0] - 2, Math.min(30, y1), z1], cloth);
    }
    // Inside the slit one sees how many times it goes round.
    const edge: Coat = { tex: 'folded', tint: 0xd0b08c, solid: 'cloth', cell: 3 };
    for (const s of [-1, 1]) m.box(q[0] + s * 2.1, 30, -6.7, 0.2, 5.4, 13.6, edge, 'tb');
    deck(m, q[0] - 2, -13.4, q[0] + 2, 0, 30, 0.5, { ...cloth, solid: 'cloth' }, 'n', cloth);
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
    // The outermost turn has come loose, and hangs down as far as the sand. This is what they came to mend, and how far they had got.
    const wide = 20.4,
      fall = (u: number, v: number): P => {
        const x = -22.8 + u * wide,
          top = high(-12.6) + 0.6,
          foot = shore(x, -9) + 0.05,
          slack = 1 - v,
          wave = Math.sin(u * 19) * 0.55 + Math.sin(u * 8 + 1) * 0.6;
        // It leans out from the wall as it comes down, and its end lies on the ground.
        const lie = Math.max(0, slack - 0.88) / 0.12;
        return [x + Math.sin(v * 3 + u * 5) * 0.3 * slack, foot + (top - foot) * Math.max(0, (v - 0.12) / 0.88) + 0.16 * (1 - lie), -12.35 + wave * (0.28 + slack * 0.9) + slack ** 2 * 2.6 + lie * 2.4];
      };
    drape(m, 22, 9, fall, { ...cloth, solid: false, cell: 5 }, { wide, high: 22 });
    // West of the drum's end there is nothing to hang from, so they had put up a rail.
    tube(m, [[-23.4, high(-12.6) + 0.7, -12.3], [west + 0.4, high(-12.6) + 0.7, -12.3]], 0.34, { ...iron, cell: 4 }, { n: 8 });
    for (let i = 0; i < 7; i++) turned(m, -22.4 + i * 1.6, high(-12.6) + 0.2, -12.3, [[0, 0.1], [0.5, 0.44], [1, 0.1]], 6, deco({ ...iron, cell: 99 }));
    // Its fringe.
    for (let i = 0; i <= 26; i++) {
      const [x, h, z] = fall(i / 26, 0);
      m.bar([x, h + 0.02, z], [x + Math.sin(i * 2.3) * 0.2, shore(x, z + 0.9) + 0.05, z + 0.5 + (i % 3) * 0.14], 0.05, deco({ tex: 'twist', tint: 0xffd49a, cell: 99 }), 3);
    }
    // A seam up the middle of it in gold, a metre of it, and a needle left in.
    for (let i = 0; i < 7; i++) {
      const p = fall(0.42, 0.17 + i * 0.022);
      m.bar([p[0] - 0.4, p[1], p[2] + 0.24], [p[0] + 0.4, p[1] + 0.24, p[2] + 0.24], 0.06, deco({ tint: 0xffc84c, glow: 0.7, cell: 99 }), 4);
    }
    {
      const p = fall(0.42, 0.34);
      m.bar([p[0] - 0.9, p[1] - 0.3, p[2] + 0.5], [p[0] + 1.5, p[1] + 0.5, p[2] + 0.3], 0.06, deco({ ...iron, tint: 0xfff0d0, glow: 0.3, cell: 99 }), 5);
    }
    // Their lamps stand along the foot of it with the light going up. So it is red all the way to the top, and nothing else in here is lit.
    const up = (x: number, h: number, z: number, reach: number, power: number) => {
      tilted(m, x, h, z, 0, -0.5, 0, () => {
        turned(m, 0, 0.5, 0, [[0, 0.2], [0.55, 0.5]], 9, { ...iron, cell: 99 }, { caps: 'bottom' });
        turned(m, 0, 0.98, 0, [[0, 0.46], [0.01, 0.46]], 9, { tint: 0xffe2b0, glow: 1, solid: false, cell: 99 });
      });
      for (const e of [-0.4, 0.4]) m.bar([x + e, h, z + 0.3], [x, h + 0.7, z], 0.05, deco(iron), 4);
      m.lamp(x, h + 2.4, z - 0.6, 0xffb888, reach, power);
      r.halo(x, h + 1.1, z - 0.2, 0xffd0a0, 2.2, 0.5);
    };
    for (const x of [-19, -12, -5]) up(x, shore(x, -5.6), -5.6, 17, 4.6);
    // And up under the curve, off the scaffold.
    for (const [x, h, z] of [[-14, 21, -5], [-2, 21, -4], [10.4, 20, -5], [18, 21, -6]]) m.lamp(x, h, z, 0xff9870, 16, 4);
    // What there is behind the seam is gold.
    m.lamp(q[0], 32.4, -11.8, 0xffc050, 13, 5);
    m.lamp(q[0], 31.8, -3, 0xffc050, 11, 2.4);
    r.halo(q[0], 32, -13, 0xffc050, 3.6, 0.55);
    k.boat(m, 4, y ? 5.1 : 0.6, 9, 6, { yaw: 1.2, roll: y ? 0 : 0.2, awning: true });
    c.ledge(m, -2.4, 0, 2.7, 2.6, 5.6, 2.6, stone, { top: slabs });
    // The scaffold: a floor every four and a half metres and a way up between them at alternate ends.
    const S = 4.9;
    for (let i = 0; i < 6; i++) {
      const h = 7.4 + i * 4.52,
        x = i % 2 ? -1 : 1;
      deck(m, -1, 1, 13.4, 4.4, h, 0.24, { ...oak, cell: 3 }, '', { ...oak, tint: 0xd0d6c4 });
      if (i < 5) {
        for (const e of [1.5, 3]) c.ledge(m, 6.2 + x * (e < 2 ? 5 : 1.7), h + e - 0.2, S + 0.9, 2.6, 0.2, 2, oak);
      }
    }
    for (const x of [-0.8, 6.2, 13.2]) for (const z of [1.2, 4.2, 6.6]) m.box(x, 0, z, 0.26, 34, 0.26, { ...oak, cell: 6 }, 'tb');
    for (const h of [12, 21, 30]) for (const z of [1.2, 6.6]) beam(m, [-0.8, h - 4, z], [13.2, h, z], 0.16, 0.16, { ...oak, solid: false, cell: 6 });
    c.ledge(m, q[0], 29.72, 0.42, 4, 0.25, 0.84, oak);
    light(m, r, 14.6, 0, -11.8, 4, { reach: 15, power: 2.6 });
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
    r.mark('tr-lint-2', -20, 7.3, -10);
    for (const [x, h, z] of [[-6, shore(-6, -4) + 0.1, -4], [4, 7.5, 2.6], [-16, 7.3, 2]]) r.mark('den', x, h, z);
    m.lamp(-14, 13, 8, 0xe0a890, 20, 0.8);
    flood(m, r, y, { color: HUE.beam, murk: 0.12, mirror: 0x5a2622 });
  },
};
export default shapes;
