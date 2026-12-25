/** The west side and the heights: the lantern, the case-makers, the shaft, the moon, the hall and what lives behind it, and the root. */
import type { Shape } from '../../types';
import { awake, cap, cased, chimney, clad, cliff, cliffs, coins, curtain, draped, fell, glimmer, hem, hung, k, keep, land, leaves, litter, mix, outdoors, pile, post, red, sheet, shine, smooth, strand, stripe, swell, tapestry, thread, track, tree, web, wings, type P } from './wood';

export const high: Record<string, Shape> = {
  /** A bed under a glass bell with a candle in it. */
  lantern(m, r) {
    outdoors(r);
    const s = swell(r),
      way = track([[6.3, 0, 10.4], [5.6, 0, 5], [0, 0, 1.6]], 3),
      ground = draped([way], (x, z) => Math.max(0, s(x, z, 6)) * 0.5 * smooth(4.6, 7, Math.hypot(x + 0.6, z + 1.4)), 1.6);
    land(m, r, ground, { ways: [way], step: 1.2 });
    hem(m, r, ground, way.pts, { side: 1.4 });
    clad(m, r, cliffs(m, r, { over: ground }), ground, { warm: true, top: 11 });
    litter(m, r, ground, [way], 9, { free: (x, z) => Math.hypot(x, z + 1.4) > 5.6 && x > -5 });
    for (const [x, z, t] of [[-7.4, 7.4, 1.8], [7.6, -6.4, 2], [-7, -7.6, 1.8]]) tree(m, r, x, ground(x, z), z, t, 13.4, { crown: 9 });
    leaves(m, r, 13, { wide: 10, rise: 1.2 });
    // The bell: a dome with a piece out of it on the side you come from, big enough to walk in by.
    const N = 18,
      R = 4.4,
      dome: [number, number][] = [[0.16, 1], [3.4, 1], [4.9, 0.9], [6, 0.66], [6.7, 0.3], [6.86, 0.06]];
    m.at(0, 0, -1.4, 0, () => {
      m.lathe(0, 0, 0, [[0, R * 1.12], [0.1, R * 1.1], [0.16, R * 1.05]], N, { tex: 'blackoak', tint: 0x9a8878, solid: 'wood' });
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2,
          a1 = ((i + 1) / N) * Math.PI * 2,
          pt = (a: number, j: number): P => [Math.sin(a) * dome[j][1] * R, dome[j][0], Math.cos(a) * dome[j][1] * R];
        for (let j = 1; j < dome.length; j++) {
          if ((i === 1 || i === 2 || i === 3) && j < 2) continue;
          m.quad(pt(a0, j - 1), pt(a1, j - 1), pt(a1, j), pt(a0, j), { tex: 'glasspane', tint: 0xbcd4e4, solid: 'glass', double: true, uv: 3, cell: 99 });
        }
      }
      m.lathe(0, 6.8, 0, [[0, 0.2], [0.2, 0.44], [0.6, 0.4], [0.8, 0.12]], 10, { tint: 0xd8e8f0, glow: 0.25, solid: false });
      // The candle, taller than you.
      m.lathe(-1.7, 0.16, -1.9, [[0, 0.62], [0.1, 0.44], [1.9, 0.4], [2, 0.3]], 10, { tex: 'plaster', tint: 0xf0e4cc, glow: 0.22, solid: 'cloth' });
      m.lathe(-1.7, 2.24, -1.9, [[0, 0.05], [0.16, 0.13], [0.5, 0.02]], 7, { tint: 0xffe0a8, glow: 1, solid: false });
    });
    r.mark('bell', 0, 0, -1.4);
    r.mark('bed', 1.2, 0.18, -2.6, Math.PI / 2);
    m.lamp(-1.7, 2.9, -3.2, k.hue.lamp, 18, 2.6);
    r.halo(-1.7, 2.7, -3.3, k.hue.lamp, 3.2, 0.55, 0.5);
    glimmer(m, 0, 11, 2, 14, 0.7);
    // From the high door: a ledge, and a thread down.
    fell(m, [[-7.6, 10, -6.4], [-7.6, 10, 1]], 3.4);
    thread(m, -5.55, 0.2, 10.7, -2.7, Math.PI / 2);
    r.mark('mo-page-lantern', 3.4, ground(3.4, -5.6) + 0.1, -5.6);
    for (const [x, y, z] of [[2, 4, 1], [-3, 5, 0], [1, 6, -4], [4, 3.4, -2], [-2, 7, 2]]) r.mark('moth', x, y, z);
  },

  /** A street of houses built by grubs out of what there is, on the lap of a great fold. */
  casemakers(m, r) {
    outdoors(r);
    const down = track([[18.4, 24, 9.3], [12, 24, 9.2], [5, 21.8, 12.4], [-6, 18.8, 11.6], [-12.4, 15.8, 6], [-9, 12.6, 0], [-3, 12, 0.6]], 3),
      s = swell(r),
      floor = (x: number, z: number) => smooth(11, 8, Math.hypot((x - 2) * 0.8, z + 0.6)),
      raw = draped([down], (x, z) => s(x, z, 8) * 0.7, 2.4),
      ground = (x: number, z: number) => Math.min(mix(raw(x, z), 12, floor(x, z) * keep(down, x, z, 12)), 12 + 20 * smooth(-3.6, 3, z));
    land(m, r, ground, { ways: [down], step: 1.4, z: [-7.6, 15.45] });
    hem(m, r, ground, down.pts, { side: 1.6 });
    clad(m, r, cliffs(m, r, { over: (x, z) => (z < -8 ? 0 : ground(x, z)), bay: 1.2 }, 'sew'), ground, { warm: true, top: 28, thin: 0.7, free: (_x, z) => z > -6 });
    cliff(m, r, 'n', { sheer: true });
    // Behind the lap, a slot between two sheets, down to the way on. Its near side stands six metres over the lap on the left and
    // twelve on the right: too high for one bare wall, but two folds stick out of it like a chimney somebody has cut open.
    const wall = { tex: 'damask', tint: 0xb4c2dc, solid: 'cloth' as const, cell: 2.4 };
    m.box(-8, 0, -8.2, 19.4, 18.2, 1.2, wall);
    m.box(9.6, 0, -8.2, 15.8, 24.4, 1.2, wall);
    for (const x of [-7.2, -3.6]) m.box(x, 11.4, -6.5, 1.1, x < -5 ? 9.4 : 8.2, 2.4, { ...wall, tint: 0xc6d2e6 });
    chimney(m, [-6.65, 12, -6.3], [-4.15, 12, -6.3], 6.4);
    r.floor({ tex: 'damask', tint: 0x93a3c0, solid: 'cloth', cell: 3 }, { y: 0.02 });
    // From the other side anyone can get up again, fold by fold, and drop over.
    for (let i = 0; i < 10; i++) pile(m, 14.6 - i * 2.9, 1.7 + i * 1.72, -10.9 - (i % 2) * 2.2, 3, 3.2, Math.max(0, i * 1.72 - 3), {});
    for (const [x, z, t] of [[-13.6, 13, 2.6], [13.4, 1, 2.4], [2, 14, 2]]) tree(m, r, x, ground(x, z), z, t, 33 - ground(x, z), { crown: 12 });
    leaves(m, r, 32.6, { wide: 13, rise: 3 });
    for (const [x, z, h] of [[7.6, 3.6, 3.4], [4.6, 6, 2.6], [-9.4, -4, 3], [10.6, -2.6, 4.4], [12.6, 4.6, 3], [-1.8, 7.4, 2.4], [-13.8, 0.6, 3.6]]) {
      cased(m, r, x, ground(x, z), z, h);
      r.mark('case', x - 1.2, ground(x - 1.2, z + 1), z + 1);
    }
    // What they build with, and what they have sorted it into.
    k.nook(m, r, 13.6, ground(13.6, -5), -5, 'buttons', { s: 2.4 });
    k.nook(m, r, -14, ground(-14, 4.4), 4.4, 'cases', { s: 2.2 });
    // Two have a roof. Once the case has split it has nothing to lie on.
    if (!awake(r)) for (const [x, z, w2, y2] of [[7.6, 3.6, 1.5, 3.3], [10.6, -2.6, 2, 4.3]]) k.button(m, x, ground(x, z) + y2, z, w2, { tilt: 0.24 });
    strand(m, r, [2.6, 15.1, -5.2], [7.4, 15.4, 3.2], 5);
    litter(m, r, ground, [down], 20, { free: (x, z) => z > -6 && floor(x, z) < 0.3 });
    hung(m, r, 9, 24, 31, (_x, z) => z > -5);
    for (const [x, z] of [[4, 2], [-8, 9]]) shine(r, x, ground(x, z), z);
    post(m, r, 14, 24, 6.6, { h: 3 });
    post(m, r, -9.6, ground(-9.6, 8.6), 8.6, { h: 3 });
    post(m, r, 2.6, 12, -5.4, { h: 3.2, reach: 18 });
    k.lanternPost(m, r, 5.2, 0, -14.4, { kind: 'post', h: 2.8, cold: true });
    glimmer(m, 0, 27, 4, 24, 0.8);
    glimmer(m, 0, 13, -12, 16, 0.8);
    k.lanternPost(m, r, 6.2, 12, 1.6, { kind: 'post', h: 2.6 });
    r.mark('bed', 8.8, 12.05, 0.4, -Math.PI / 2);
    r.mark('ladder', -1.4, 12.05, -5.6);
    r.mark('grub', -5.4, 12, -7.3, 0);
    if (awake(r)) glimmer(m, 0, 18, 2, 22, 1.2, 0xe8efc8);
  },

  /** Up, wall to wall. */
  silkshaft(m, r) {
    outdoors(r);
    cliffs(m, r, { deep: 0.55, sheer: true, every: 3 });
    r.floor({ tex: 'damask', tint: 0x60708c, solid: 'cloth', cell: 4 }, { y: 0.02 });
    // The way in, a web below it for whoever slips, and the thread back up.
    fell(m, [[-6, 16, 9.4], [11.2, 16, 9.4]], 4.4);
    fell(m, [[9.9, 16.03, 7.6], [9.9, 16.03, 3]], 2.8);
    m.box(0, 8.4, -2, 22.8, 0.2, 18, { tex: 'web', tint: k.hue.silk, solid: 'web', cell: 4 });
    thread(m, 1.4, 8.7, 16.8, 6.95, Math.PI);
    // Four pillars of folded linen, each higher than the last. Between each and the side of the shaft is a chimney; its top is where you
    // get your breath, and from there a ledge goes round the corner to the foot of the next.
    const turn = (n: number, x: number, z: number): [number, number] => (n === 0 ? [x, z] : n === 1 ? [z, -x] : n === 2 ? [-x, -z] : [-z, x]),
      tops = [28, 44, 62, 78];
    tops.forEach((top, i) => {
      const [px, pz] = turn(i, 6.2, 6.1),
        foot = i ? tops[i - 1] : 16,
        [ax, az] = turn(i, 8.95, 5.8),
        [bx, bz] = turn(i, 11.15, 5.8),
        [sx, sz] = turn(i, 11.4, 5.8),
        [tx, tz] = turn(i, 8.7, 5.8),
        on = i % 2;
      k.stack(m, px, 0, pz + 2.6, 5.2, top, 5.2, { n: Math.round(top / 2.6), tints: [0xb4c2d8, 0xa2b1cc, 0xaaa6c0] });
      // Somebody has smoothed both sides.
      m.box(tx, foot - 1, tz, on ? 5.1 : 0.5, top - foot + 1.02, on ? 0.5 : 5.1, { tex: 'damask', tint: 0xb9c6dc, solid: 'cloth', cell: 4 });
      m.box(sx, foot, sz, on ? 5.4 : 0.5, top - foot + 3, on ? 0.5 : 5.4, { tex: 'damask', tint: 0xa9b8d2, solid: 'cloth', cell: 4 });
      chimney(m, [ax, foot, az], [bx, foot, bz], top - foot);
      const pts = ([[9.9, 2.4], [9.9, -9.9], [3.4, -9.9]] as const).map(([x, z]) => turn(i, x, z));
      if (i < 3) fell(m, pts.map(([x, z]): P => [x, top, z]), 2.9);
      const [lx, lz] = turn(i, 4.6, 4.4);
      k.lanternPost(m, r, lx, top, lz, { kind: 'post', h: 2.6, reach: 17, power: 2.2 });
      r.mark('ledge', px, top, pz);
    });
    // Down the middle, on threads as long as the shaft: whoever went up it before and stopped for a rest.
    for (const [i, [x, y, z, s]] of ([[0.8, 24, 1, 1.8], [-1.6, 33, -0.8, 1.3], [1.7, 41, -1.4, 2.2], [-0.4, 52, 1.8, 1.5], [-2, 59, 0.6, 2], [1.2, 68, 0.4, 1.4], [-0.8, 74, -1.6, 1.8]] as const).entries()) {
      k.cocoon(m, i % 2 ? null : r, x, 85, z, awake(r) ? s * 0.6 : s, { thread: 85 - y - s, lit: i % 2 === 0 });
      if (awake(r)) wings(m, x, y + s * 0.5, z, s * 0.7, { yaw: i * 1.7, open: 0.6 });
    }
    for (const [a, b, h2] of [[[3.4, 25.6, 3.6], [3.4, 27, -11], 3], [[3.4, 41, -3.4], [-11, 42.4, -3.4], 3], [[-3.4, 58, -3.4], [-3.4, 59, 11], 3.4], [[-3.4, 74, 3.4], [11, 73, 3.4], 3]] as [P, P, number][]) web(m, a, b, h2);
    // Each ledge has a mushroom at its far end: that is where to go next, and the dark hasn't got that far.
    tops.slice(0, 3).forEach((top, i) => {
      const [x, z] = turn(i, 10.6, -10.6);
      k.mushroom(m, r, x, top, z, 1.5, { solid: false });
      const [gx, gz] = turn(i, 9.9, -4);
      glimmer(m, gx, top + 4, gz, 13, 1);
    });
    // The last goes along to the moon; one up from there is the hall's back door.
    fell(m, [[-2.8, 78, 9.9], [9.9, 78, 9.9], [9.9, 78, 1.6]], 2.9);
    fell(m, [[-4.6, 82, 10], [1.4, 82, 10]], 2.9, { thick: 0.5 });
    cap(m, r, -4.6, 79.8, 6.6, 2, 78);
    k.lanternPost(m, r, -3.4, 16, 10.6, { kind: 'post', h: 2.8 });
    k.lanternPost(m, r, 10.6, 78, 7, { kind: 'post', h: 2.6 });
    k.lanternPost(m, r, 1.2, 82, 10.6, { kind: 'post', h: 2.6 });
    for (let y = 8; y < 88; y += 16) glimmer(m, 0, y, 0, 18, 0.75);
    leaves(m, r, 85, { wide: 10, rise: 1 });
    r.mark('light', 0, 3, 0);
    for (const y of [36, 58, 76]) r.mark('moth', 0, y, 0);
  },

  /** A clearing where a room was laid out: a wedding, woven whole and eaten from behind. */
  hall(m, r) {
    outdoors(r);
    const s = swell(r),
      way = track([[8.3, 0, -28.4], [8.3, 0, -20], [2, 0, -8], [1, 0, 10], [8, 0, 12.3], [18.4, 0, 12.3]], 3.4),
      ground = draped([way], (x, z) => Math.max(0, s(x, z, 9)) * 0.7 * smooth(13, 17, Math.max(Math.abs(x), Math.abs(z) * 0.62)), 2);
    land(m, r, ground, { ways: [way], step: 2 });
    hem(m, r, ground, way.pts, { side: 1.8 });
    clad(m, r, cliffs(m, r, { over: ground, bay: 1.4 }), ground, { top: 12, thin: 0.6 });
    litter(m, r, ground, [way], 20, { bare: true, free: (x, z) => Math.abs(x) > 11 || z > 24 });
    hung(m, r, 8, 18, 26);
    for (const [x, z] of [[4, -14], [-3, 1], [6, 15], [-4, 23]]) shine(r, x, ground(x, z), z);
    // The minstrels' gallery, and a higher one over the end with a light in it.
    fell(m, [[-15.4, 14, 20], [-15.4, 14, -21]], 4);
    thread(m, -13.2, 0.3, 14.7, 6, Math.PI / 2);
    // The one across the end is glazed in front and roofed over: the only way in is the hole in its floor, from underneath, going up.
    const board = { tex: 'damask', tint: 0xb4c2dc, solid: 'cloth' as const, cell: 2.6 },
      pane = { tex: 'glasspane', tint: 0xd8c8a4, solid: 'glass' as const, double: true, uv: 2.2, cell: 99 };
    m.box(-10.9, 21, -23.8, 13, 1, 1.6, board);
    m.box(-7.4, 21, -26, 6, 1, 2.8, board);
    m.box(-15.4, 21, -26, 4, 1, 2.8, board);
    m.box(-10.9, 26.4, -25.2, 13, 0.7, 4.4, { ...board, tint: 0x8292ae });
    m.quad([-17.4, 22, -23.1], [-4.4, 22, -23.1], [-4.4, 26.4, -23.1], [-17.4, 26.4, -23.1], pane);
    m.quad([-4.45, 22, -23.1], [-4.45, 22, -27.4], [-4.45, 26.4, -27.4], [-4.45, 26.4, -23.1], pane);
    k.lanternPost(m, r, -6.2, 22, -24.4, { kind: 'post', h: 2.8 });
    // Wax has run down this corner for as long as there have been candles. It shines, and nothing holds on it.
    m.lathe(-16.2, 14, -26.2, [[0, 1.75], [1.4, 1.6], [4, 1.5], [7.1, 1.4]], 9, { tint: 0xf0e8d4, solid: 'glass', cell: 3 }, false);
    // A place to come down from: up between two sheets at the end of the lower gallery, to the top of the nearer.
    sheet(m, -15.4, 14, -19.4, 3.6, 14.2, { yaw: Math.PI / 2 });
    sheet(m, -11.8, 0.03, -19.4, 3.6, 28.4, { yaw: Math.PI / 2, thick: 1.6 });
    fell(m, [[-14.8, 14.03, -19.4], [-12.4, 14.03, -19.4]], 3.4, { thick: 0.6 });
    chimney(m, [-14.9, 14, -19], [-12.6, 14, -19], 14);
    k.lanternPost(m, r, -11.8, 28.4, -18.4, { kind: 'post', h: 2.2, cold: true });
    // Guests, hung in layers. You can walk through them.
    for (const [z, x0, x1, who] of [[-14, -9, 6, [0, 1, 2]], [-8.5, -4, 14, [3, 0, 1, 3]], [-3, -11, 4, [2, 1, 0]], [3, -3, 14, [1, 0, 2]], [9, -12, 3, [3, 3, 1]], [15.5, -6, 13, [0, 2, 1, 0]]] as const) {
      tapestry(m, x0, x1, z, 11.4, [...who], { tint: [0x6a5486, 0x4c5c8a, 0x7e5068][Math.abs(Math.round(z)) % 3] });
      // What light there is stands behind them, on both sides, so that they are the brightest people here.
      who.forEach((_w, i) => r.halo(mix(x0, x1, (i + 0.5) / who.length), 2.9, z, 0xbcd8f4, 5.4, 0.15, 0.15));
      for (const x of [x0 - 0.6, x1 + 0.6]) k.trunk(m, x, 0, z, 0.9, 12.2, { tint: 0xa9b9d6 });
    }
    // The pole that goes through the whole wood goes through here at the height of a guest, and somebody drew the curtains back.
    for (const [a, b, y] of [[-13.4, -7.6, 0.3], [8.8, 13.6, 0.5], [4.4, 6, 1.4]]) curtain(m, a, b, -1, 6, y);
    // The top table: four places, and two chairs at one of them. A chair by the door. Small chairs at the far end.
    const oak = { tex: 'blackoak', tint: 0xb09a8c, solid: 'wood' as const, cell: 99 },
      chair = (x: number, z: number, yaw: number, s = 1) =>
        m.at(x, 0.02, z, yaw, () => {
          m.box(0, 0.5 * s, 0, 0.62 * s, 0.1 * s, 0.6 * s, oak);
          m.box(0, 0.6 * s, -0.28 * s, 0.6 * s, 0.9 * s, 0.08 * s, oak);
          for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(a * 0.25 * s, 0, b * 0.24 * s, 0.09 * s, 0.5 * s, 0.09 * s, { ...oak, solid: false });
        });
    m.box(0, 0.02, 23, 8.4, 0.98, 1.6, { tex: 'damask', tint: 0xf2f4f8, solid: 'cloth', cell: 99, foot: 0.4 });
    for (const [i, x] of [-3, -1, 1, 3].entries()) {
      m.lathe(x, 1, 22.8, [[0, 0.3], [0.04, 0.42], [0.06, 0.36], [0.03, 0.1]], 14, { tint: 0xf4f2ec, solid: false, cell: 99 });
      if (i === 2) chair(x - 0.42, 24.3, Math.PI), chair(x + 0.42, 24.3, Math.PI);
      else chair(x, 24.3, Math.PI);
    }
    chair(5.4, -26, 0.5);
    for (let i = 0; i < 5; i++) chair(9.6 + i * 1.1, 23.6 + (i % 2) * 0.4, Math.PI + 0.2, 0.55);
    for (const [x, z, t] of [[14, -14, 2.8], [15, 18.6, 2.6], [-9, 25, 2.4], [15.4, 0, 1.9]]) tree(m, r, x, ground(x, z), z, t, 27, { crown: 13 });
    leaves(m, r, 27, { wide: 14, rise: 2 });
    post(m, r, 5.6, 0, -25, { h: 3 });
    post(m, r, 14, ground(14, 9.4), 9.4, { h: 3 });
    post(m, r, -3, 0, 22, { h: 3 });
    for (const [x, z] of [[0, -14], [0, 6], [-8, 16]]) glimmer(m, x, 18, z, 24, 0.9);
    r.mark('table', 0, 0.02, 23);
    r.mark('mo-page-hall', -4, 0.05, 20.6);
    r.mark('den', -11, ground(-11, 22), 22);
    for (const [x, z] of [[11, -20], [-10, -20], [12, 5]]) r.mark('case', x, ground(x, z), z);
  },

  /** A clearing, and one hole in the crowns with light standing in it. */
  moonroom(m, r) {
    const s = swell(r),
      way = track([[-18.4, 0, -8.7], [-9, 0, -5], [0, 0, 1], [9, 0, 9], [18.4, 0, 11.3]], 3.2),
      ground = draped([way], (x, z) => Math.max(0, s(x, z, 8)) * 0.8 * smooth(9, 15, Math.hypot(x, z)), 2);
    land(m, r, ground, { ways: [way], step: 1.7 });
    hem(m, r, ground, way.pts, { side: 1.8 });
    clad(m, r, [cliff(m, r, 'w', { over: ground, to: 17, bay: 1 }), ...cliffs(m, r, { over: ground, to: 12 }, 'ns')], ground, { top: 11, thin: 0.7, free: (x, z) => !(x > 2 && z < 0) });
    cliffs(m, r, { over: ground, to: 6 }, 'e');
    litter(m, r, ground, [way], 20, { free: (x, z) => Math.hypot(x, z) > 6 && !(x > 3 && z < -9) });
    const ring = 11;
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * Math.PI * 2 + 0.3,
        x = Math.sin(a) * 15,
        z = Math.cos(a) * 15;
      if (way.at(x, z).off < 3 || (x > 8 && z < 0 && z > -13) || (x > 0 && z < -9)) continue;
      tree(m, r, x, ground(x, z), z, 2.4 + (i % 3) * 0.5, 30 + (i % 4) * 2, { crown: 15 });
    }
    r.mark('moonbeam', 0, 0, 0);
    for (const [x, z] of [[-6, 4], [5, -5], [8, 10], [-10, -9]]) coins(m, ground, x, z, 3, 9);
    m.lamp(0, 14, 0, k.hue.moon, 26, 1.7);
    post(m, r, 14, ground(14, 13.6), 13.6, { h: 3 });
    post(m, r, -14.6, ground(-14.6, -11.4), -11.4, { h: 3 });
    k.lanternPost(m, r, -9, ground(-9, 9), 9, { kind: 'post', h: 2.6 });
    r.mark('bed', -10.6, ground(-10.6, 6.6) + 0.05, 6.6, 2.2);
    // An eye on a button, high up a sheer fold.
    sheet(m, 9.5, 0, -14.4, 4.4, 9.6, { yaw: Math.PI / 2, thick: 2.2 });
    sheet(m, 5.3, 0, -14.4, 4.4, 8.6, { yaw: Math.PI / 2, thick: 1.2 });
    chimney(m, [5.9, 0, -13.4], [8.4, 0, -13.4], 8.6);
    // (Buttons that are solid throw you. This one is only sewn on.)
    k.button(m, 9.5, 9.62, -14.4, 2.1, { thread: red, solid: false });
    // A second one on its edge behind it, with a light of its own: from the bed it looks as if somebody up there was looking back.
    k.button(m, 9.6, 9.9, -16.1, 2.6, { yaw: -0.64, tilt: 1.3, solid: false });
    r.halo(9.1, 11.4, -15.2, 0xffe0a8, 3.4, 0.4, 0.2);
    m.lamp(8.6, 11.8, -14, 0xffdca8, 9, 1.3);
    r.mark('mo-notion-eye', 9.5, 10, -14.4);
    for (let i = 0; i < 6; i++) r.mark('moth', Math.sin(i) * 3, 9 + i * 2.4, Math.cos(i) * 3);
  },

  /** Everything the children would not eat, put by neatly. */
  larder(m, r) {
    outdoors(r);
    r.floor({ tex: 'damask', tint: 0xb2bdd4, solid: 'cloth', cell: 2.4 }, { y: 0.02 });
    clad(m, r, cliffs(m, r, { bay: 0.8 }), () => 0, { warm: true, top: 11 });
    hung(m, r, 5, 9, 12);
    for (const [x, z] of [[-7.4, -9], [7.4, -9], [-7.4, 8.4]]) tree(m, r, x, 0, z, 2, 13, { crown: 9 });
    leaves(m, r, 13, { wide: 10, rise: 1.4 });
    post(m, r, 4.6, 0, 8.4, { h: 2.8 });
    k.lanternPost(m, r, -3.6, 0, -6.6, { kind: 'post', h: 2.6 });
    glimmer(m, 0, 10, 0, 14, 0.9);
    k.button(m, 0, 0, -6, 4.4, { thick: 0.5 });
    pile(m, -6, 1.5, -2, 4, 3, 0, { yaw: Math.PI / 2 });
    pile(m, 6, 1.2, -1.4, 4, 3, 0, { yaw: -Math.PI / 2 });
    // Brooches, in order of size, and a wedding under glass.
    for (const [i, [x, z, s, gem]] of ([[-7.4, 2.6, 1.7, 0xa04058], [-7.7, 5, 1.2, 0x4a8a9a], [-7.6, 6.9, 0.8, 0xc8a04a]] as const).entries())
      m.at(x, 0.02, z, Math.PI / 2, () => {
        m.lathe(0, 0, -0.3, [[0, s * 0.5], [0.16, s * 0.42]], 9, { tex: 'damask', tint: 0x6a5a78, solid: 'cloth', cell: 99 });
        for (let j = 0; j < 12; j++) {
          const a = (j / 12) * Math.PI * 2;
          m.lathe(Math.sin(a) * s * 0.72, s * 0.95 + Math.cos(a) * s * 0.72, -0.1, [[-s * 0.13, 0.02], [0, s * 0.14], [s * 0.13, 0.02]], 6, { tint: 0xf4efe2, glow: 0.08, solid: false, cell: 99 });
        }
        m.lathe(0, s * 0.95, -0.1, [[-s * 0.56, 0.02], [-s * 0.3, s * 0.42], [s * 0.3, s * 0.42], [s * 0.56, 0.02]], 8 + i, { tint: gem, glow: 0.18, solid: 'glass', cell: 99 });
      });
    k.bellGlass(m, r, 6.8, 0, 5.4, 3.6, {
      candle: false,
      inside: () => {
        for (const [y, w, h2] of [[0, 1, 0.6], [0.6, 0.7, 0.5], [1.1, 0.42, 0.4]]) m.lathe(0, y, 0, [[0, w], [h2 * 0.86, w], [h2, w * 0.9]], 14, { tint: 0xf6f0e6, solid: false, cell: 99 });
        for (const [x, t] of [[-0.14, 0x2a2a36], [0.14, 0xffffff]]) {
          m.lathe(x, 1.5, 0, [[0, t > 0x800000 ? 0.16 : 0.09], [0.3, 0.07], [0.36, 0.03]], 7, { tint: t, solid: false, cell: 99 });
          m.lathe(x, 1.86, 0, [[0, 0.04], [0.06, 0.075], [0.13, 0.02]], 7, { tint: 0xe8c8a8, solid: false, cell: 99 });
        }
      },
    });
    // A necklace that broke, in order of size as well. Three thimbles. Hat-pins in a cushion, and the buttons nobody could match.
    for (let i = 0; i < 11; i++) {
      const a = -0.5 + i * 0.23,
        R2 = 0.5 - Math.abs(i - 5) * 0.055;
      m.lathe(2.6 + Math.sin(a) * 4.4, 0.02, 0.6 + Math.cos(a) * 3.4, [[0, R2 * 0.3], [R2 * 0.5, R2 * 0.86], [R2, R2], [R2 * 1.5, R2 * 0.86], [R2 * 2, R2 * 0.3]], 8, { tint: [0x7fb8c8, 0xc87a94, 0xe0c078][i % 3], glow: 0.22, solid: R2 > 0.3 ? 'glass' : false, cell: 99 });
    }
    for (const [x, z, s] of [[8, -4.6, 1], [8.3, -6.2, 0.8], [7.4, -5.9, 0.66]]) m.lathe(x, 0.02, z, [[0, s * 0.62], [s * 0.1, s * 0.66], [s * 0.16, s * 0.58], [s * 1.2, s * 0.44], [s * 1.36, s * 0.24], [s * 1.4, 0.02]], 11, { ...k.bears.iron, tex: 'iron', tint: 0xd4dce8 });
    m.lathe(-7.9, 0.02, -5.2, [[0, 0.7], [0.4, 1.05], [0.9, 0.9], [1.15, 0.3]], 10, { tex: 'damask', tint: 0xb06a72, solid: 'cloth', cell: 99 });
    for (const [x, z, t] of [[-7.7, -5, 0xf2ecdc], [-8.2, -5.5, 0x9ac8c0], [-7.8, -5.6, 0xe0a060]]) {
      m.bar([x, 0.7, z], [x + (x + 7.9) * 1.6, 3, z + (z + 5.3) * 1.6], 0.035, { tex: 'iron', tint: 0xd8dce4, solid: false, cell: 99 }, 5);
      m.lathe(x + (x + 7.9) * 1.6, 2.9, z + (z + 5.3) * 1.6, [[0, 0.04], [0.14, 0.2], [0.3, 0.14], [0.36, 0.02]], 7, { tint: t, glow: 0.2, solid: false, cell: 99 });
    }
    for (const [x, z, s, t] of [[-3, -10.4, 2.4, 0xb8645c], [-0.8, -10.6, 1.8, 0x7c8cb0], [1, -10.7, 1.3, 0xd8c08a]]) k.button(m, x, s * 0.42, z, s, { tilt: 1.3, yaw: 0, tint: t });
    m.lamp(-6, 2.6, 4.6, 0xffb880, 9, 1.5);
    m.lamp(6.4, 3, 1, 0xffb880, 10, 1.4);
    r.mark('head-weight', 0, 0.7, -6);
    r.mark('mo-page-larder', -5.4, 1.55, -2);
  },

  /** The best quilt, on a terrace of its own. Plain floor: `tinea` is its middle, `lamp` the lights somebody has to put out. */
  tinea(m, r) {
    outdoors(r);
    const down = track([[-24.4, 18, -7.7], [-18.6, 17.8, -9.4], [-15, 15, -17], [-4, 11, -20], [7, 7, -19.6], [16.6, 3, -16], [17, 0.6, -8.4], [12, 0, -3]], 3),
      s = swell(r),
      floor = (x: number, z: number) => smooth(19.6, 16.6, Math.hypot(x - 1, (z - 4) * 1.02)),
      raw = draped([down], (x, z) => s(x, z, 9) * 0.6 + smooth(18, 24, Math.hypot(x, z)) * 1.4, 2.4),
      east = track([[14, 0, 14], [24.4, 0, 18.3]], 3.4),
      ground = (x: number, z: number) => mix(raw(x, z), 0, Math.max(floor(x, z) * keep(down, x, z), smooth(3.4, 1.8, east.at(x, z).off), z > 0 && x > -14 ? 1 : 0));
    land(m, r, ground, { ways: [down, east], step: 1.8, coat: (x, z, _y, lean) => (floor(x, z) > 0.9 && lean < 0.25 ? { tex: 'quilt', tint: 0xd4dbe8, solid: 'cloth', foot: 0 } : lean > 0.7 ? { tex: 'damask', tint: 0x8292ae, solid: 'cloth', foot: 0 } : { tex: 'damask', tint: 0xb6c3d8, solid: 'cloth', foot: 0 }) });
    hem(m, r, ground, down.pts, { side: 1.6 });
    clad(m, r, cliffs(m, r, { over: ground, bay: 1.2 }), ground, { top: 24, thin: 0.6 });
    litter(m, r, ground, [down, east], 14, { free: (x, z) => floor(x, z) < 0.1 });
    hung(m, r, 9, 17, 25, (x, z) => Math.hypot(x - 1, z - 4) > 10);
    for (const [x, z, t] of [[-20, 15, 3], [20, -20, 3.2], [-20.6, -19, 3], [20.6, 4, 2.6], [-14, 21, 2.6], [4, 21.6, 2.6]]) tree(m, r, x, ground(x, z), z, t, 27 - ground(x, z), { crown: 14 });
    leaves(m, r, 27, { wide: 15, rise: 2, clear: (x, z) => Math.hypot(x - 1, z - 4) < 7 });
    curtain(m, -9, -4.6, -21, 24, 16);
    curtain(m, 9, 12, -21, 24, 12.6);
    // What she lies on: a table-mat of lace, laid out flat, and the only whole thing in the room. Her size, for once.
    for (let i = 0; i < 28; i++) {
      const at = (j: number, w: number): P => [1 + Math.sin((j / 28) * Math.PI * 2) * w, 0.05, 4 + Math.cos((j / 28) * Math.PI * 2) * w],
        uv = (q: P): [number, number] => [q[0] / 4, q[2] / 4];
      for (const [a, b] of [[0.05, 4.4], [4.4, 7.6], [7.6, 9]]) {
        const out = (j: number) => (b === 9 && j % 2 ? 8.3 : b),
          v = [at(i, out(i)), at(i + 1, out(i + 1)), at(i + 1, a), at(i, a)];
        m.quad(v[0], v[1], v[2], v[3], { tex: b === 7.6 ? 'eaten' : 'damask', tint: b === 7.6 ? 0xf2f4fa : 0xdfe5f0, solid: false, double: true, cell: 99, glow: 0.06 }, v.map(uv));
      }
    }
    r.mark('tinea', 1, 0.02, 4, 1.15);
    r.mark('sit', 8.2, 0.02, 7.2);
    r.mark('stitch', 1, 0.1, 9);
    for (const [x, z] of [[10.4, -5.6], [-9, -5], [-9.6, 12], [10, 13.4]]) {
      // The lamps are put up by whoever puts them out (`snuffer`). Here it is only their place.
      r.mark('lamp', x, 0.02, z);
    }
    post(m, r, -18.4, 17.8, -12, { h: 3 });
    glimmer(m, 1, 20, 4, 26, 1.3, 0xc8dcf4);
    r.mark('mo-patch-tinea', 1, 0.1, 9);
    for (let i = 0; i < 6; i++) r.mark('moth', Math.sin(i * 1.05) * 12, 10 + (i % 3) * 2, 4 + Math.cos(i * 1.05) * 12);
  },

  /** Where the cloth goes down to water. It has been drinking. */
  rootdrop(m, r) {
    outdoors(r);
    const low = r.flag('#treadler'),
      y = low ? 10 : 21;
    cliffs(m, r, { deep: 0.9, bay: 1 });
    r.floor({ tex: 'damask', tint: 0x4a5c6c, solid: 'cloth', cell: 4 }, { y: 0.02 });
    // A shelf round the west side at the height of the wood's floor.
    fell(m, [[-13, 32, 13], [-12.6, 32, 6], [-13, 32, -8]], 5);
    fell(m, [[-13, 32, -11.6], [-2, 31.4, -13], [8, 30.6, -13]], 4);
    stripe(m, [[-13, 32, 9], [-12.6, 32, 6], [-13, 32, -7.6]], -1.6);
    // Ravelled ends, some as thick as trees, going down and in. Whoever falls can climb out.
    for (const [x, z, t, top] of [[-6, 2, 1.6, 74], [5, -5, 2, 72], [9, 6, 1.5, 74], [-3, 10, 1.3, 74], [2, -2, 1.1, 60]] as const) k.trunk(m, x, 0, z, t, top, { flare: 1.2, tint: 0x8a90a8 });
    for (const [x, z] of [[-9.9, 3], [-7, -10.4], [10.6, -10.8]] as const) {
      m.bar([x, low ? 8 : 18, z], [x, 34.4, z], 0.16, { tex: 'twist', tint: red, solid: false, cell: 6 }, 7);
      m.hold([x, low ? 8.4 : 19, z], [x, 34, z], 'pole');
      m.bar([x, 34.4, z], [x - 3, 40, z], 0.16, { tex: 'twist', tint: red, solid: false, cell: 6 }, 7);
    }
    r.water(0, y, 0, 30.8, 30.8, y - 0.1, 0x2f4a58, {});
    k.lanternPost(m, r, -13.6, 32, 3, { kind: 'post', h: 3, reach: 18 });
    for (const [a, b, d] of [[8, 34, 2], [-4, 50, 4], [4, 66, -4], [0, 27, 0]]) glimmer(m, a, b, d, 22, 0.8);
    glimmer(m, 13, 5, 13, 14, 1.2);
    leaves(m, r, 74, { wide: 12, rise: 3 });
    for (const [x, z] of [[4, 4], [-4, -6], [8, 10], [-8, 8]]) r.mark('glim', x, y - 3, z);
    r.mark('den', 7, 30.7, -13);
    r.mark('den', -13, 32, 12);
  },
};
