/** The east side of the wood, where one comes in: the hem, the First Fold, the mushroom beds, the market, the gully, the cup and the hole. */
import type { Shape } from '../../types';
import { awake, chimney, clad, cliff, cliffs, coins, curtain, draped, fell, glimmer, hem, hung, k, keep, land, leaves, litter, marking, mix, onFace, outdoors, post, red, sheet, shine, smooth, strand, stripe, swell, thread, track, tree, web, type P } from './wood';

export const low: Record<string, Shape> = {
  /** The turned edge of the best sheet, pinned to the Post so that it shouldn't slip. Light behind you, dark below. */
  hem(m, r) {
    outdoors(r);
    const way = track([[16.4, 14, 0.3], [9.5, 13.9, -1], [4, 12.4, -7.6], [-3.6, 9.8, -8.8], [-7.6, 7.4, -3.6], [-3.4, 5, 0.6], [3.6, 2.8, 4], [2.6, 1.2, 9.6], [-6, 0.1, 10.6], [-16.4, 0, 10.3]], 2.8),
      s = swell(r),
      ground = draped([way], (x, z) => s(x, z, 8) * 0.7 + (z < -7 ? 1.5 : 0));
    land(m, r, ground, { ways: [way], step: 1.4 });
    hem(m, r, ground, way.pts, { side: 1.5 });
    clad(m, r, cliffs(m, r, { over: ground, to: 21, bay: 1 }, 'nw'), ground, { top: 19 });
    cliffs(m, r, { over: ground, to: 10, bay: 1.4 }, 's');
    cliffs(m, r, { over: ground, to: 19 }, 'e');
    // The running stitches that hold the hem down come up through it as thick as trees.
    for (const [x, z, t] of [[9, 7.4, 1.5], [-10.6, 3, 1.8], [11, -9, 1.7], [-2, -13, 1.6], [12, 12, 1.4], [-11, 13, 1.6]]) tree(m, r, x, ground(x, z), z, t, 23 - ground(x, z) + (x % 3), { crown: 9 });
    post(m, r, -13.2, ground(-13.2, 8), 8, { h: 3 });
    post(m, r, 6.4, ground(6.4, -4.6), -4.6, { h: 2.8, cold: true });
    glimmer(m, 8, 19, 2, 20, 0.7);
    for (const [x, z, w] of [[12, 3.6, 1.7], [13.2, 5, 1], [11.2, 5.4, 0.7]]) k.mushroom(m, w > 1.5 ? r : null, x, ground(x, z), z, w, {});
    litter(m, r, ground, [way], 15);
    curtain(m, -11.6, -6.4, 9, 14, 5.2);
    curtain(m, 5.6, 8.4, 9, 14, 6.4);
    hung(m, r, 4, 16, 20);
    for (const [x, z] of [[8, -4], [-5, -7], [1, 8]]) shine(r, x, ground(x, z), z);
    r.mark('lure', -4, ground(-4, 9.6), 9.6);
    // Where the second lamp goes: along the red as far as the door, and then past it.
    for (const [x, , z] of [...way.pts.slice(1, -1), [-11.4, 0, 6], [-13, 0, 0.6]]) r.mark('lead', x, ground(x, z), z);
    r.mark('den', -11.5, ground(-11.5, -2), -2);
    r.mark('crumb', 1, ground(1, 6.5), 6.5);
  },

  /** A valley between two sheets as high as a cathedral. In by the top; two of the lights at the bottom are mushrooms, one is a candle. */
  firstfold(m, r) {
    outdoors(r);
    const main = track([[36.4, 26, -13.7], [27, 26, -12.4], [20.5, 24.4, -5], [24, 21.6, 5], [15, 18.4, 11.4], [4.4, 15, 8.6], [5, 12.2, -0.6], [-5, 9, -1.4], [-9, 6, 8.6], [-18, 3, 10], [-24.5, 1.3, 4.6], [-36.4, 0, -0.7]], 3),
      south = track([[-19, 2.8, 10], [-23, 2.1, 13.6], [-23.7, 2, 18.4]], 2.6),
      north = track([[-25.5, 1.2, 4], [-17, 1, -5], [-9, 0.3, -11.6], [-3.7, 0, -15], [-3.7, 0, -18.4]], 2.6),
      s = swell(r),
      ways = [main, south, north],
      ground = draped(ways, (x, z) => s(x, z, 9) * 0.9 + 1.6 * smooth(6, 0, Math.min(18 + z, 18 - z)));
    land(m, r, ground, { ways, step: 1.8 });
    hem(m, r, ground, main.pts, { side: 1.7, w: 0.5 });
    hem(m, r, ground, north.pts, { side: 1.4 });
    const sides = [cliff(m, r, 'n', { over: ground, deep: 1.1, every: 3.4 })];
    const south2 = cliff(m, r, 's', { over: ground, deep: 0.7, every: 3, bay: 1.6 });
    sides.push(cliff(m, r, 'e', { over: ground, deep: 0.9, to: 33, bay: 2 }), cliff(m, r, 'w', { over: ground, deep: 0.9, to: 41, bay: 2.4 }));
    clad(m, r, sides, ground, { top: 36, thin: 0.7 });
    // Whose sheet it is, in marking thread, forty metres from end to end. You are half way down before it is a word.
    marking(m, r, south2, 'BEST 12', -20.5, 32, 1);
    // Along the north sheet, one fold after another, to the candle. You see it all from the door.
    const run: P[][] = [[[24.5, 26, -15.4], [19, 25.3, -15.6], [13, 24.6, -15.4]], [[10.2, 24, -15.6], [4, 23.4, -15.4], [-1.6, 22.8, -15.6]], [[-4.6, 22.2, -15.5], [-10, 21.6, -15.4], [-15, 21, -15.6]], [[-18, 20.6, -15.5], [-25, 20, -15.4], [-35.2, 20, -15.6]]];
    for (const pts of run) {
      fell(m, pts, 3.6);
      stripe(m, pts, -1.35);
    }
    for (const x of [17, 0, -11, -30]) k.trunk(m, x, ground(x, -15.6) - 0.5, -15.8, 1.9, main.at(x, 0).y * 0 + (x > 10 ? 25 : x > -2 ? 23 : x > -16 ? 21.6 : 20) - 1 - ground(x, -15.6) + 0.5, { top: 1.7 });
    // And from the bottom, up the thread.
    thread(m, -27.4, ground(-27.4, -13) + 0.2, 20.7, -13.35, 0);
    for (const [x, z, t, tall] of [[30, 6, 3.6, 40], [13, 1, 3.2, 38], [-2, 13, 3.8, 39], [-15, 2, 3, 37], [-31, 12, 3.4, 38], [-29, -8, 2.4, 36], [8, -9, 2.6, 38]]) tree(m, r, x, ground(x, z), z, t, tall - ground(x, z), { crown: 15 });
    leaves(m, r, 41, { wide: 15, rise: 4 });
    litter(m, r, ground, ways, 36, { free: (x, z) => z > -13 || x < -20 });
    hung(m, r, 13, 28, 38, (_x, z) => z > -9);
    curtain(m, -8.4, -2, -15, 40, 29.4);
    curtain(m, 13, 16.4, -15, 40, 31);
    web(m, [12, 17.5, 0], [6, 20, -9], 5);
    web(m, [-29, 14, -7], [-16, 15.4, 1.6], 5);
    web(m, [-3.4, 18, 12], [-14, 15, 3], 4.4);
    for (const [x, z] of [[25, -9], [9, 10], [-6, 4], [-23, 6], [-14, -9]]) shine(r, x, ground(x, z), z);
    r.mist(-14, 0, 0, 44, 6, 34, 0x8fa8c8, 0.012);
    // What lights the way: warm where people have been.
    post(m, r, 23.6, ground(23.6, -10.4), -10.4, { h: 3.4, reach: 18 });
    post(m, r, 11.6, ground(11.6, 13.6), 13.6, { h: 3.2 });
    post(m, r, -20.4, ground(-20.4, 12.6), 12.6, { h: 3.2 });
    post(m, r, -33, ground(-33, 2.2), 2.2, { h: 3.2 });
    k.lanternPost(m, r, -29.4, 20, -16.6, { kind: 'post', h: 3, reach: 16, power: 2.4 });
    for (const [x, z, w] of [[-13, -6.4, 3.4], [-22, -2, 2.6], [1.8, 4.2, 2.8], [18, 0.6, 2.4]]) k.mushroom(m, r, x, ground(x, z), z, w, {});
    for (const [x, y, z] of [[24, 33, 6], [6, 30, 0], [-12, 26, 4], [-26, 24, 2]]) glimmer(m, x, y, z, 24, 0.75);
    // Somebody's lint, on a button sewn to the south sheet, out of reach.
    k.button(m, 7, 25.4, 15.4, 3, { thread: red });
    k.trunk(m, 7, ground(7, 15.4) - 0.4, 15.6, 1, 25.6 - ground(7, 15.4), {});
    r.mark('mo-lint-1', 7, 25.9, 15.2);
    r.mark('den', -30, ground(-30, 8), 8);
    r.mark('lure', -14, ground(-14, -8.6), -8.6);
    r.mark('case', 14, ground(14, -11), -11);
    r.mark('case', -8, ground(-8, 13), 13);
    r.mark('moth', -30, 24, -12);
    r.mark('moth', 23.6, ground(23.6, -10.4) + 4, -9);
  },

  /** Rows. Walk between them and nobody minds. */
  garden(m, r) {
    outdoors(r);
    const down = track([[22.4, 8, 3.3], [15, 8, 3.6], [10.6, 6.6, 9.6], [3, 4, 13.4], [-6, 1.2, 11], [-8.4, 0.3, 4], [-3.7, 0.17, -2], [-3.7, 0.17, -17], [-3.7, 0, -19], [-3.7, 0, -20.4]], 3),
      west = track([[-3.7, 0.17, -11], [-12, 0.17, -12.6], [-19, 0.17, -12.7], [-21, 0, -12.7], [-22.4, 0, -12.7]], 3),
      ways = [down, west],
      s = swell(r),
      rows = [-15.6, -12, -8.4, 1, 4.6, 8.2, 11.8, 15.4],
      raw = draped(ways, (x, z) => s(x, z, 9) * 0.5, 2.4),
      flat = (x: number, z: number) => smooth(-1, -4, z) * 1 + 0 * x,
      // The beds: linen drawn up into furrows, running north to south between the two ways out.
      ground = (x: number, z: number) => {
        const y = raw(x, z),
          bed = flat(x, z) * (z < -16.5 ? 0 : 1),
          near = Math.min(...ways.map((w) => w.at(x, z).off)),
          ridge = 0.42 * Math.max(0, Math.cos((x / 3.6) * Math.PI * 2)) * smooth(1.8, 3, near);
        return mix(y, ridge, bed);
      };
    land(m, r, ground, { ways, step: 1.2 });
    hem(m, r, ground, down.pts, { side: 1.6 });
    const sides = [...cliffs(m, r, { over: ground, to: 18, bay: 1.2 }, 'ns'), cliff(m, r, 'w', { over: ground, to: 21, bay: 1.4 }), cliff(m, r, 'e', { over: ground, to: 15 })];
    clad(m, r, sides, ground, { top: 16, thin: 0.8 });
    let n = 0;
    for (const x of rows)
      for (let z = -15.6; z < -4; z += 2.3) {
        const X = Math.round(x / 3.6) * 3.6;
        if (Math.min(...ways.map((w) => w.at(X, z).off)) < 2) continue;
        const w = 0.7 + ((n * 37) % 10) * 0.12;
        k.mushroom(m, n % 4 === 0 ? r : null, X, ground(X, z), z, w, { h: 0.7 + w * 0.5, lit: n % 4 === 0 ? 1 : 0.7, solid: true });
        n++;
      }
    for (const [x, z, t] of [[-17, 6, 3], [13, -5, 2.6], [17, 14, 3], [-14, 16, 2.4], [4, 5.4, 2]]) tree(m, r, x, ground(x, z), z, t, 20 - ground(x, z), { crown: 11 });
    leaves(m, r, 19.4, { wide: 13, rise: 2.6 });
    post(m, r, 17.4, 8.1, 6.2, { h: 3 });
    post(m, r, -6.2, ground(-6.2, -17), -17, { h: 3 });
    post(m, r, -17.8, ground(-17.8, -10.4), -10.4, { h: 3 });
    glimmer(m, 0, 15, -10, 22, 0.8);
    glimmer(m, 0, 15, 10, 20, 0.7);
    // Between the furrows it stands a hand deep, and every lamp there is has another one under it.
    r.water(0, 0.09, -11.4, 42.6, 12.4, 0.2, 0x2f4660, { shallow: true });
    litter(m, r, ground, ways, 20, { free: (_x, z) => z > -1 });
    hung(m, r, 6, 13, 18);
    web(m, [-17, 11, 6], [-14, 12, 16], 5);
    for (const [x, z] of [[-10, -8], [8, -13], [2, 8]]) shine(r, x, ground(x, z), z);
    for (const [x, z] of [[2, 8], [13, 2], [-14, 10]]) coins(m, ground, x, z, 3.4, 11);
    // The spore: up on a crown you would have to be pulled to.
    k.button(m, -12.6, 11.6, 13.4, 2.8, { thread: red });
    k.trunk(m, -12.6, ground(-12.6, 13.4) - 0.4, 13.6, 1, 11.8 - ground(-12.6, 13.4), {});
    r.mark('mo-notion-spore', -12.6, 12, 13.4);
    r.mark('ring', -12.6, 15.4, 13.4);
    for (const [x, z] of [[10.8, -9], [7.2, -14], [-7.2, -7], [-14.4, -8]]) r.mark('row', x, ground(x, z), z);
    r.mark('case', -18, ground(-18, 1), 1);
    r.mark('case', 18, ground(18, -14), -14);
  },

  /** The one warm place. A square trodden flat among roots, with a button to put things on. */
  market(m, r) {
    outdoors(r);
    const down = track([[0.3, 8, 16.4], [0.2, 8, 11.6], [-7, 6.4, 8.6], [-12, 4, 3], [-10, 1.6, -3], [-4, 0.2, -4.4], [2, 0, -4]], 3),
      up = track([[0.2, 8, 11.6], [8, 8.6, 11.4], [14, 9.4, 6], [14.6, 10, -4], [15.4, 10, -10.7], [18.4, 10, -10.7]], 2.6),
      s = swell(r),
      square = (x: number, z: number) => smooth(12.4, 9.6, Math.hypot((x - 1.4) * 1.0, (z + 5.4) * 1.12)),
      ways = [down, up],
      raw = draped(ways, (x, z) => s(x, z, 8) * 0.5, 2.2),
      ground = (x: number, z: number) => mix(raw(x, z), 0, square(x, z) * Math.min(keep(up, x, z), keep(down, x, z)));
    land(m, r, ground, { ways, step: 1.3, coat: (x, z, _y, lean) => (square(x, z) > 0.8 ? { tex: 'damask', tint: 0xfff0dc, solid: 'cloth', foot: 0 } : lean > 0.7 ? { tex: 'damask', tint: 0xc4b6b4, solid: 'cloth', foot: 0 } : { tex: 'damask', tint: 0xc4bcb8, solid: 'cloth', foot: 0 }) });
    hem(m, r, ground, down.pts, { side: 1.5 });
    clad(m, r, cliffs(m, r, { over: ground, tints: [0xe0d2d0, 0xd2c4cc, 0xe6d8ca, 0xc4bed0] }), ground, { warm: true, top: 13 });
    for (const [x, z, t] of [[-15, -11, 2.6], [11.4, -13, 2.4], [-15, 11, 2.4], [8, 4.4, 2], [15, 13, 2.2]]) tree(m, r, x, ground(x, z), z, t, 16.4 - ground(x, z), { crown: 11, lace: 0x6a5f6c });
    leaves(m, r, 16, { wide: 12, rise: 2.4, tint: 0x665c6c });
    k.button(m, 1.4, 0.02, -5.4, 5.2, { thick: 0.24, thread: red });
    k.stallTable(m, r, -5.4, 0, -10.4, { yaw: 0.3 });
    k.stallTable(m, r, 1.6, 0, -11.6, { yaw: 0 });
    k.stallTable(m, r, 7, 0, -10, { yaw: -0.4 });
    // Strings of lamps from tree to tree. You see them from the door at the top before you see anything else.
    for (const [a, b, n] of [[[-14.6, 8.6, -10.6], [1.6, 8.2, -14.4], 9], [[1.6, 8.2, -14.4], [11.2, 8.4, -12.8], 6], [[-14.6, 8.6, -10.6], [-1.4, 9.4, 1.4], 8], [[-1.4, 9.4, 1.4], [8, 10, 4.2], 6], [[11.2, 8.4, -12.8], [8, 10, 4.2], 9]] as [P, P, number][]) strand(m, r, a, b, n);
    k.trunk(m, 1.6, 0, -14.5, 0.5, 8.6, {});
    k.trunk(m, -1.4, 0, 1.5, 0.5, 9.8, {});
    for (const [x, y, z] of [[-3, 5.6, -8.6], [5.6, 5.8, -8], [1, 6.2, -2]]) k.lanternPost(m, r, x, y + 9, z, { kind: 'hang', drop: 9, reach: 17, power: 2.4 });
    post(m, r, 2.8, 8, 13.4, { h: 2.8 });
    post(m, r, 12.6, ground(12.6, -8), -8, { h: 2.6 });
    litter(m, r, ground, ways, 9, { free: (x, z) => square(x, z) < 0.1 });
    hung(m, r, 5, 11, 15);
    for (const [x, z] of [[-13, -12.6], [13, -1], [-12.6, 9]]) k.nook(m, r, x, ground(x, z), z, 'mushrooms', { s: 2.4 });
    // The Three's stall: three metres of flat floor against the west side.
    r.mark('stall', -8.6, 0, -8, Math.PI / 2 + 0.4);
    r.mark('farthing-in', 3.6, 0, -9.4, 0.2);
    r.mark('trader', -5.9, 0, -12, 0.3);
    r.mark('trader', 1.6, 0, -13.3, 0);
    r.mark('trader', 7.7, 0, -11.6, -0.4);
    r.mark('mo-pin-market', 6.4, 1.2, -8.6);
    r.mark('pin-shown', 6.8, 0.8, -9.3);
    for (const [x, z] of [[-1.6, -1.6], [5.4, -2.6], [4.6, -8]]) r.mark('goer', x, 0, z);
  },

  /** A trough between two folds that slid. Nine lights on the path. */
  gully(m, r) {
    outdoors(r);
    const main = track([[0.3, 20, 32.4], [0.3, 20, 26.6], [6.6, 18, 19], [2.4, 16, 10], [-4.6, 14.4, 2], [2.6, 11.4, -5], [8.6, 8, -11.4], [1, 4.6, -16.4], [-7.6, 1.8, -20.4], [-7, 0.2, -26.4], [0.6, 0, -26]], 3),
      side = track([[-4.6, 14.4, 2], [-8.4, 14, -4.6], [-11.4, 14, -7.7], [-16.4, 14, -7.7]], 2.8),
      pass = track([[6.6, 18, 19], [11.4, 14.6, 10], [12, 10.4, 0], [8.6, 8, -11.4]], 2),
      // The way out east, behind the standing fold.
      out = track([[7.2, 0, -26.4], [12.4, 0, -25], [16.4, 0, -21.7]], 2.6),
      s = swell(r),
      ways = [main, side, pass, out],
      ground = draped(ways, (x, z) => s(x, z, 8) * 0.8, 2.6);
    land(m, r, ground, { ways, step: 1.6 });
    hem(m, r, ground, main.pts, { side: 1.6 });
    cliffs(m, r, { over: ground }, 'n');
    clad(m, r, [cliff(m, r, 's', { over: ground }), cliff(m, r, 'w', { over: ground, bay: 1.8 }), cliff(m, r, 'e', { over: ground, to: 20, bay: 1.6 })], ground, { top: 18, thin: 0.8, free: (x, z) => z > -16 || x < 0 });
    // One sheet still standing, from side to side: over it with `ladder`, or on the breath that comes up in front of it.
    m.box(5.4, 0, -25.6, 0.9, 9.4, 12.4, { tex: 'damask', tint: 0x9aaac6, solid: 'cloth', cell: 2.4 });
    m.box(11, 0, -19.4, 10.4, 9.4, 0.9, { tex: 'damask', tint: 0x9aaac6, solid: 'cloth', cell: 2.4 });
    // Folds beside it, near enough to go up between, on both sides of it.
    sheet(m, 2.35, 0, -29.6, 3.4, 8.2, { yaw: Math.PI / 2 });
    sheet(m, 8.95, 0, -29.6, 3.4, 8.2, { yaw: Math.PI / 2 });
    chimney(m, [2.85, 0, -29.2], [4.95, 0, -29.2], 8);
    chimney(m, [5.85, 0, -29.2], [8.45, 0, -29.2], 8);
    for (const [x, z] of [[3.6, -22.6], [8, -24]]) {
      m.zone('updraft', x, 0, z, 2, 13, 2, { force: 30 });
      r.mark('breath', x, 0.1, z);
    }
    for (const [x, z, t] of [[-11, 18, 3], [11.6, 25, 2.8], [-10, 8, 2.6], [12, -8, 2.4], [-12, -16, 3], [-1.6, 21, 2.2], [-12.6, 27, 2.4]]) tree(m, r, x, ground(x, z), z, t, 26 - ground(x, z), { crown: 12 });
    leaves(m, r, 25.4, { wide: 13, rise: 1.6 });
    // One of the lights is a real lamp.
    post(m, r, 3.2, 20, 24, { h: 3 });
    post(m, r, -11.8, 14, -5, { h: 3 });
    post(m, r, 13.4, ground(13.4, -24.4), -24.4, { h: 2.6 });
    for (const [x, z] of [[-6, 6], [5, -8], [-3, -17], [-9.6, -24]]) k.mushroom(m, r, x, ground(x, z), z, 1.8, {});
    for (const [x, y, z] of [[2, 24, 12], [2, 20, -6], [-4, 12, -20]]) glimmer(m, x, y, z, 20, 0.7);
    litter(m, r, ground, ways, 26, { free: (_x, z) => z > -18 });
    hung(m, r, 8, 17, 24);
    web(m, [-10, 19, 8], [-1, 21, 14], 4);
    web(m, [12, 15, -8], [7, 17, -2], 4);
    for (const [x, z] of [[5, 16], [-3, 1], [6, -9], [-5, -20]]) shine(r, x, ground(x, z), z), coins(m, ground, x, z, 3, 10);
    // What the lights lead to, on the left. Nothing here was in a hurry.
    for (let i = 0; i < 9; i++) {
      const x = -11.6 + ((i * 1.7) % 5) - 1.6,
        z = -24 + ((i * 2.3) % 6) - 2;
      m.bar([x, ground(x, z) + 0.12, z], [x + Math.sin(i * 2) * 1.1, ground(x, z) + 0.2, z + Math.cos(i * 2) * 1.1], 0.09, { tex: 'bone', tint: 0xe6dfcc, solid: false, cell: 99 }, 6);
    }
    r.mark('mo-notion-candle', -12.2, ground(-12.2, -24.6), -24.6);
    r.mark('den', -11.6, ground(-11.6, -22), -22);
    r.mark('den', 13, ground(13, 14), 14);
    r.mark('den', -9, ground(-9, 13), 13);
    r.mark('crumb', 6, ground(6, 16), 16);
    r.mark('crumb', -6, ground(-6, -22), -22);
  },

  /** A cup upside down on its saucer, a guard, and a great deal of muffled language. */
  farthing(m, r) {
    outdoors(r);
    const a = track([[12.4, 0, 0.3], [6, 0, 2], [0, 0, 6.6], [-6, 0, 7.4], [-12.4, 0, 7.3]], 3),
      s = swell(r),
      ground = draped([a], (x, z) => Math.max(0, s(x, z, 7) * 0.4) * smooth(5, 8, Math.hypot(x, z + 2)));
    land(m, r, ground, { ways: [a], step: 1.5, coat: () => null });
    r.floor({ tex: 'damask', tint: 0xb9bfd0, solid: 'cloth', cell: 2.4 }, { y: 0.02 });
    clad(m, r, cliffs(m, r, { bay: 1 }), ground, { top: 12 });
    for (const [x, z, t] of [[-9, -9, 2.2], [9, -8.6, 2], [9.2, 9, 2], [-9.4, 1, 1.6]]) tree(m, r, x, 0.01, z, t, 13, { crown: 9 });
    leaves(m, r, 13, { wide: 11, rise: 1.4 });
    post(m, r, 6.6, 0, -1.4, { h: 2.8 });
    post(m, r, -8.6, 0, 5, { h: 2.8 });
    glimmer(m, 0, 10, -2, 14, 1);
    litter(m, r, () => 0.035, [a], 9, { free: (x, z) => Math.hypot(x, z + 2) > 5.4 });
    // The saucer. Somebody has been round and round on it.
    m.lathe(0, 0.02, -2.4, [[0, 3.4], [0.06, 4.1], [0.16, 4.6], [0.2, 4.5], [0.1, 3.9], [0.08, 0.05]], 26, { tint: 0xe6e4da, solid: 'stone', cell: 99 });
    m.lathe(0, 0.11, -2.4, [[0.03, 4.24], [0.075, 4.36]], 26, { tint: 0x4a6a9a, solid: false, cell: 99 }, false);
    m.lamp(0, 5.4, 2.6, 0xffc890, 12, 1.6);
    r.mark('cup', 0, 0.12, -2.4);
    r.mark('farthing', 0, 0.05, -2.4, 0);
    r.mark('out', 2, 0.05, 3, 0);
    r.mark('guard', 3.4, 0.05, 1.4, 0.6);
    r.mark('guard', -4.6, 0.05, 0, -0.8);
    // Where the cup stood, in the middle of an empty saucer.
    r.mark('mo-pocket-cup', -0.4, 0.14, -2);
    for (const [x, z] of [[5, -5], [-5.4, -4.6]]) k.nook(m, r, x, 0, z, 'mushrooms', { s: 1.8 });
  },

  /** The far corner, where the last sheet is sewn to the one that runs to the Roll. */
  hole(m, r) {
    outdoors(r);
    const down = track([[-14.4, 14, -5.7], [-9, 13.8, -5.2], [-9.4, 11.4, 3], [-3, 8.4, 7.6], [4.4, 5.4, 6.4], [6, 3, 0.4], [3.6, 0.6, -5.4], [2.3, 0, -12.4]], 2.6),
      east = track([[6, 3, 0.4], [9, 1, 5.4], [10.4, 0, 8.3], [14.4, 0, 8.3]], 2.6),
      s = swell(r),
      ways = [down, east],
      ground = draped(ways, (x, z) => s(x, z, 7) * 0.5, 2);
    land(m, r, ground, { ways, step: 1.3 });
    hem(m, r, ground, down.pts, { side: 1.4 });
    hem(m, r, ground, east.pts, { side: -1.2 });
    clad(m, r, [...cliffs(m, r, { over: ground, bay: 1 }, 'nw'), cliff(m, r, 's', { over: ground, to: 15, bay: 1.2 })], ground, { top: 14 });
    const last = cliff(m, r, 'e', { over: ground, to: 16, deep: 0.5 });
    // The seam: two rows of madder either side of the door and right over it, and the bites that stop there.
    onFace(m, r, last, (on) => {
      const [x, wide] = [r.doors['ro-moth']?.at[2] ?? 8.3, 2.5];
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.stitches(m, on(x + s * wide, 0.4 + i * 0.7, 0.12), on(x + s * wide, 0.8 + i * 0.7, 0.12), 0, { w: 0.9, every: 0.4, hold: false, loose: 0 });
      for (let i = 0; i < 13; i++) {
        const a = (i / 12) * Math.PI,
          p = on(x + Math.cos(a) * (2.9 + (i % 3) * 0.2), 2.6 + Math.sin(a) * (3.4 + (i % 2) * 0.4), 0.1),
          // They were well brought up. Once she has called them they aren't.
          R = (0.45 + (i % 4) * 0.12) * (awake(r) ? 1.7 : 1);
        m.poly(Array.from({ length: 9 }, (_, j): P => [p[0] + Math.cos((j / 9) * Math.PI * 2) * R * (1 + (j % 2) * 0.14), p[1] + Math.sin((j / 9) * Math.PI * 2) * R, p[2] + 0.12 + i * 0.012]), { tint: 0x0a0d16, solid: false, cell: 99 });
      }
    });
    for (const [x, z, t] of [[-10, 9.4, 2.4], [10, -8, 2.4], [-4, -9, 2]]) tree(m, r, x, ground(x, z), z, t, 16.6 - ground(x, z), { crown: 10 });
    leaves(m, r, 16.4, { wide: 11, rise: 1.6 });
    post(m, r, -11.4, 14, -3, { h: 2.6, cold: true });
    post(m, r, 4.8, ground(4.8, -9.6), -9.6, { h: 2.8 });
    post(m, r, 11.4, ground(11.4, 5.2), 5.2, { h: 2.8 });
    glimmer(m, 0, 13, 0, 18, 0.8);
    litter(m, r, ground, ways, 13);
    hung(m, r, 5, 12, 15.6);
    for (const [x, z] of [[-6, 6], [8, 3]]) shine(r, x, ground(x, z), z), coins(m, ground, x, z, 2.6, 10);
    r.mark('mo-page-hole', 11.4, ground(11.4, 10.4), 10.4);
    r.mark('sewn', 13.2, 0, 8.3, -Math.PI / 2);
  },
};
