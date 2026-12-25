/** The east side of the wood, where one comes in: the hem, the First Fold, the mushroom beds, the market, the gully, the cup and the hole. */
import type { Shape } from '../../types';
import { chimney, cliffs, draped, fell, glimmer, hem, k, land, leaves, mix, outdoors, post, red, sheet, smooth, stripe, swell, thread, track, tree, type P } from './wood';

export const low: Record<string, Shape> = {
  /** The turned edge of the best sheet, pinned to the Post so that it shouldn't slip. Light behind you, dark below. */
  hem(m, r) {
    outdoors(r);
    const way = track([[16.4, 14, 0.3], [9.5, 13.9, -1], [4, 12.4, -7.6], [-3.6, 9.8, -8.8], [-7.6, 7.4, -3.6], [-3.4, 5, 0.6], [3.6, 2.8, 4], [2.6, 1.2, 9.6], [-6, 0.1, 10.6], [-16.4, 0, 10.3]], 2.8),
      s = swell(r),
      ground = draped([way], (x, z) => s(x, z, 8) * 0.7 + (z < -7 ? 1.5 : 0));
    land(m, r, ground, { ways: [way], step: 1.4 });
    hem(m, r, ground, way.pts, { side: 1.5 });
    cliffs(m, r, { over: ground, to: 20 }, 'nw');
    cliffs(m, r, { over: ground, to: 9 }, 's');
    cliffs(m, r, { over: ground, to: 18 }, 'e');
    // The running stitches that hold the hem down come up through it as thick as trees.
    for (const [x, z, t] of [[9, 7.4, 1.5], [-10.6, 3, 1.8], [11, -9, 1.7], [-2, -13, 1.6], [12, 12, 1.4], [-11, 13, 1.6]]) tree(m, r, x, ground(x, z), z, t, 23 - ground(x, z) + (x % 3), { crown: 9 });
    post(m, r, -13.2, ground(-13.2, 8), 8, { h: 3 });
    post(m, r, 6.4, ground(6.4, -4.6), -4.6, { h: 2.8, cold: true });
    glimmer(m, 8, 19, 2, 20, 0.7);
    k.nook(m, r, 12, ground(12, 3.6), 3.6, 'mushrooms', { s: 2.2 });
    r.mark('lure', -4, ground(-4, 9.6), 9.6);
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
    cliffs(m, r, { over: ground, deep: 1.1, every: 3.4 }, 'ns');
    cliffs(m, r, { over: ground, deep: 0.9, to: 34 }, 'e');
    cliffs(m, r, { over: ground, deep: 0.9, to: 40 }, 'w');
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
    const down = track([[22.4, 8, 3.3], [15, 8, 3.6], [10.6, 6.6, 9.6], [3, 4, 13.4], [-6, 1.2, 11], [-8.4, 0.1, 4], [-3.7, 0, -2], [-3.7, 0, -20.4]], 3),
      west = track([[-3.7, 0, -11], [-12, 0, -12.6], [-22.4, 0, -12.7]], 3),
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
    cliffs(m, r, { over: ground, to: 17 }, 'ns');
    cliffs(m, r, { over: ground, to: 20 }, 'w');
    cliffs(m, r, { over: ground, to: 14 }, 'e');
    let n = 0;
    for (const x of rows)
      for (let z = -15.4; z < -4; z += 2.7) {
        const X = Math.round(x / 3.6) * 3.6;
        if (Math.min(...ways.map((w) => w.at(X, z).off)) < 2.4) continue;
        const w = 0.7 + ((n * 37) % 10) * 0.09;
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
      ground = (x: number, z: number) => mix(raw(x, z), 0, square(x, z) * (up.at(x, z).off < 2 || down.at(x, z).off < 1.6 ? 0 : 1));
    land(m, r, ground, { ways, step: 1.3, coat: (x, z, _y, lean) => (square(x, z) > 0.8 ? { tex: 'damask', tint: 0xe2d2bc, solid: 'cloth', foot: 0 } : lean > 0.7 ? { tex: 'damask', tint: 0x8f8a96, solid: 'cloth', foot: 0 } : { tex: 'damask', tint: 0xc4bcb8, solid: 'cloth', foot: 0 }) });
    hem(m, r, ground, down.pts, { side: 1.5 });
    cliffs(m, r, { over: ground, to: 17, tints: [0xa09aa4, 0x9a90a0, 0xaaa09c, 0x8c8aa0] });
    for (const [x, z, t] of [[-15, -11, 2.6], [11.4, -13, 2.4], [-15, 11, 2.4], [8, 4.4, 2], [15, 13, 2.2]]) tree(m, r, x, ground(x, z), z, t, 16.4 - ground(x, z), { crown: 11, lace: 0x6a5f6c });
    leaves(m, r, 16, { wide: 12, rise: 2.4, tint: 0x665c6c });
    k.button(m, 1.4, 0.02, -5.4, 5.2, { thick: 0.24, thread: red });
    k.stallTable(m, r, -5.4, 0, -11, { yaw: 0.3 });
    k.stallTable(m, r, 1.6, 0, -13, { yaw: 0 });
    k.stallTable(m, r, 7, 0, -11.4, { yaw: -0.4 });
    for (const [x, y, z] of [[-3, 5.6, -8.6], [5.6, 5.8, -8], [1, 6.2, -2]]) k.lanternPost(m, r, x, y + 9, z, { kind: 'hang', drop: 9, reach: 17, power: 2.4 });
    post(m, r, 2.8, 8, 13.4, { h: 2.8 });
    post(m, r, 12.6, ground(12.6, -8), -8, { h: 2.6 });
    // The Three's stall: three metres of flat floor against the west side.
    r.mark('stall', -8.6, 0, -8, Math.PI / 2 + 0.4);
    r.mark('farthing-in', 3.6, 0, -9.4, 0.2);
    r.mark('trader', -5.2, 0, -12.6, 0.3);
    r.mark('trader', 1.6, 0, -14.6, 0);
    r.mark('trader', 7.8, 0, -13, -0.4);
    r.mark('mo-pin-market', 1.6, 0.9, -13);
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
    cliffs(m, r, { over: ground, to: 26 }, 'nw');
    cliffs(m, r, { over: ground, to: 26 }, 's');
    cliffs(m, r, { over: ground, to: 18 }, 'e');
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
    cliffs(m, r, { to: 13 });
    for (const [x, z, t] of [[-9, -9, 2.2], [9, -8.6, 2], [9, 8.4, 2], [-9.4, 1, 1.6]]) tree(m, r, x, 0, z, t, 13, { crown: 9 });
    leaves(m, r, 13, { wide: 11, rise: 1.4 });
    post(m, r, 6.6, 0, -1.4, { h: 2.8 });
    post(m, r, -8.6, 0, 5, { h: 2.8 });
    glimmer(m, 0, 10, -2, 14, 1);
    r.mark('cup', 0, 0.05, -2.4);
    r.mark('farthing', 0, 0.05, -2.4, 0);
    r.mark('out', 2, 0.05, 3, 0);
    r.mark('guard', 3.4, 0.05, 1.4, 0.6);
    r.mark('guard', -4.6, 0.05, 0, -0.8);
    r.mark('mo-pocket-cup', -1.6, 0.2, -4.4);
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
    cliffs(m, r, { over: ground, to: 17 }, 'nw');
    cliffs(m, r, { over: ground, to: 13 }, 's');
    cliffs(m, r, { over: ground, to: 12 }, 'e');
    for (const [x, z, t] of [[-10, 9.4, 2.4], [10, -8, 2.4], [-4, -9, 2]]) tree(m, r, x, ground(x, z), z, t, 16.6 - ground(x, z), { crown: 10 });
    leaves(m, r, 16.4, { wide: 11, rise: 1.6 });
    post(m, r, -11.4, 14, -3, { h: 2.6, cold: true });
    post(m, r, 4.8, ground(4.8, -9.6), -9.6, { h: 2.8 });
    post(m, r, 11.4, ground(11.4, 5.2), 5.2, { h: 2.8 });
    glimmer(m, 0, 13, 0, 18, 0.8);
    r.mark('mo-page-hole', 11.4, ground(11.4, 10.4), 10.4);
    r.mark('sewn', 13.2, 0, 8.3, -Math.PI / 2);
  },
};
