/** The east side of the wood, where one comes in: the hem, the First Fold, the mushroom beds, the market, the gully, the cup and the hole. */
import type { Shape } from '../../types';
import { garden } from './beds';
import { firstfold } from './fold';
import { coats } from './hem';
import { market } from './skirt';
import { awake, chimney, clad, cliff, cliffs, coins, draped, glimmer, hem, hung, k, land, leaves, litter, onFace, outdoors, post, sheet, shine, smooth, swell, track, tree, web, type P } from './wood';

export const low: Record<string, Shape> = {
  hem: coats,

  firstfold,

  garden,

  market,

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
