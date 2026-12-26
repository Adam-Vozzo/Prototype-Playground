/** Scenery of the region, by room. Runs in the worker. What they are all part of is in comb.ts; what moves, on which stroke, in stroke.ts. */
import type { Shapes } from '../../types';
import { beam, c, chance, deco, gallery, k, mixP, plane, porch, row, shade, stay, swordarm, tube, type P } from './comb';

const lamp: (m: Parameters<typeof c.lamp>[0], r: Parameters<typeof c.lamp>[1], x: number, y: number, z: number, h?: number) => void = (m, r, x, y, z, h = 2.4) => c.lamp(m, r, x, y, z, { kind: 'post', h, color: 0xfff0d0, reach: 13, power: 1.6 });

const shapes: Shapes = {
  /**
   * 32 x 36 x 32. The elbow of the west arm, and an iron gallery bracketed to it. You step out of the arm's own car at the east, on to a landing that swings;
   * the way on is south.
   */
  armfoot(m, r) {
    for (const id of ['re-arm', 're-1']) porch(m, r, id);
    swordarm(m, r, 0);
    // The elbow's pin, thick as a house.
    tube(m, [[6.4, 14, -1], [15.6, 14, -1]], 2.4, { ...k.cast, cell: 4 }, { n: 18 });
    gallery(m, 8.6, -6, 15.4, 3.4, 0, { open: 'e' });
    gallery(m, -13, -9, 3, 15.4, 0, { open: 's' });
    // Bracketed to the arm, and stayed from the elbow.
    k.baulk(m, [-13, 0.42, -9.36], [3, 0.42, -9.36], 0.6, { h: 0.9, bolts: 2 });
    k.baulk(m, [3, -0.02, 6.4], [9.4, -0.02, 6.4], 1.2, { h: 0.6 });
    for (const [x, z, y, q] of [[-12.4, 10, 15.4, 0.6], [-12.4, -4, 14.2, -2.6], [2.4, 10, 12.8, 0.8], [2.4, -4, 13, -2.8]] as const) stay(m, [6.3, y, q], [x, 0.1, z], 0.14);
    // Up to where the oiler sat, and the best view of the town there is.
    for (let i = 0; i < 4; i++) k.bolt(m, -11.6, 0, 11 - i * 3, 1.3, { out: 1.3 * (i + 1) });
    gallery(m, -13, -9, -5, -2, 6.4);
    for (const x of [-12.6, -5.4]) for (const z of [-8.6, -2.4]) m.box(x, 0, z, 0.3, 5.6, 0.3, { ...k.cast, cell: 5 });
    k.nook(m, r, -10.6, 6.4, -6.4, 'oiler', { yaw: 0.6 });
    c.railing(m, [[-5.2, 6.4, -8.8], [-12.8, 6.4, -8.8]], { style: 'iron', tint: 0x9aa0a6 });
    c.railing(m, [[-12.8, 0, 6], [-12.8, 0, 15]], { style: 'iron', tint: 0x9aa0a6 });
    lamp(m, r, -4.4, 0, 13.6);
    lamp(m, r, 14, 0, -5);
    r.mark('plate', 5.8, -0.05, 0.4);
    m.zone('shelter', -9, 0, -5.5, 8, 5.4, 7);
  },

  /**
   * 60 x 64 x 36. The comb, west half: its plane crosses the room from east to west at z -9. In at the north, y 40, behind the teeth. Ledges are clamped to them on
   * the one side and the other, each lower than the last, so the way down goes through, and through again: west first, then back. Out east, y 0, in front.
   */
  dents(m, r) {
    for (const id of ['re-1', 're-2']) porch(m, r, id);
    const z = plane(r),
      N = z - 1,
      S = z + 1;
    row(m, r, -29.6, 29.6, 0.6, 62.6, { broken: 0.02, w: 0.6, gap: 1.5, d: 1.4 });
    for (const y of [0, 62.8]) k.baulk(m, [-29.6, y + 0.6, z], [29.6, y + 0.6, z], 2.2, { h: 1.2 });
    swordarm(m, r, 0);
    // In: a landing hung from the doorway's own sill. Then west, and back east under it, a storey lower each time one goes through.
    const steps: [number, number, number, 1 | -1][] = [[-13, -2, 40, -1], [-13, 2, 38, 1], [-24, -10, 33, -1], [-28, -17, 27.6, 1], [-19.6, -7, 22, -1], [-9, 8, 16.6, 1], [5.8, 14, 11.2, -1], [11, 18.4, 5.6, 1]];
    steps.forEach(([x0, x1, y, side], i) => {
      gallery(m, x0, side > 0 ? S : i ? N - 5 : -17.4, x1, side > 0 ? S + 5 : N, y, { open: i ? '' : 'n' });
      // Clamped to the teeth, back and front.
      for (const x of [x0 + 0.8, x1 - 0.8]) beam(m, [x, y - 0.7, z + side * 5.4], [x, y - 3.4, z + side * 0.7], 0.3, 0.4, { ...k.cast, cell: 5 });
      m.box((x0 + x1) / 2, y - 0.9, z - side * 0.95, x1 - x0, 0.5, 0.35, { ...k.cast, cell: 5 });
      lamp(m, r, i % 2 ? x0 + 1 : x1 - 1, y, z + side * 5.4, 2.2);
      if (!i) return;
      // Where the way goes through, and a cord there for whoever would rather go back up.
      const [p0, p1, up, on] = steps[i - 1],
        [lo, hi] = [Math.max(x0, p0), Math.min(x1, p1)];
      r.mark('dent', (lo + hi) / 2, y, z, Math.max(5, hi - lo + 3));
      // The second would come up under the landing, so it stands beside that.
      const px = i === 2 ? -14 : hi - 0.8;
      k.thread(m, [px, y + 0.1, z - on * 2.2], [px, up + 3.4, z - on * 2.2], { r: 0.09, sag: 0 });
    });
    gallery(m, 21, S, 29.4, S + 6, 0, { open: 'e' });
    lamp(m, r, 22, 0, S + 5.4, 2.2);
    k.thread(m, [19.9, 0.1, z + 3.4], [19.9, 9, z + 3.4], { r: 0.09, sag: 0 });
    for (const [x, y, zz] of [[-20, 36, 0], [-14, 26, 2], [4, 20, 4]]) r.mark('filament', x, y, zz);
    m.zone('shelter', -2, 17, S + 2.5, 13, 3, 5);
    m.zone('shelter', -8, 35, N - 2.5, 11, 3, 6);
  },

  /**
   * 72 x 56 x 40. The comb's lower beam, east half, as wide as a road: its top at y 28, teeth standing on it. In at the west end and east along it, over three
   * boards that stand up as walls for half of every stroke. At its east end a bed; under it a second, lower rail goes back west to the way out, north, y 0.
   */
  batten(m, r) {
    for (const id of ['re-2', 're-3']) porch(m, r, id);
    const z = plane(r),
      Y = 28;
    swordarm(m, r, 1);
    // Too close to go between, but for the end, where the bed is.
    row(m, r, -35.4, 23.4, Y + 0.2, 27, { gap: 0.62, w: 0.6, broken: 0 });
    row(m, r, 23.4, 35.4, Y + 0.2, 27, { gap: 1.7, w: 0.6, broken: 0.05, gaps: [[25, 33]] });
    k.baulk(m, [-35.4, 55.4, z], [35.4, 55.4, z], 2.2, { h: 0.8 });
    // The beam itself, in four lengths, with nothing between but the boards.
    const len: [number, number][] = [[-35.4, -26], [-16.6, -8.6], [0.8, 9], [18.4, 35.4]];
    for (const [a, b] of len) k.batten(m, [a, Y, z + 3.4], [b, Y, z + 3.4], 5.4, { h: 2.6 });
    // What it is all bolted to runs on behind.
    k.baulk(m, [-35.4, Y - 0.2, z], [35.4, Y - 0.2, z], 1.6, { h: 3 });
    len.slice(0, 3).forEach(([, b], i) => r.mark('board', b, Y, z + 3.4, i));
    // The bed, in the lee of the teeth at the end.
    gallery(m, 24, z - 8, 35.4, z - 0.92, Y, { open: 'e' });
    r.mark('bed', 32, Y, z - 4.6, -Math.PI / 2);
    c.lamp(m, r, 28, Y, z - 6.6, { kind: 'post', h: 2.6, color: 0xffd8a0, reach: 14, power: 2 });
    m.zone('shelter', 30, Y, z - 4.4, 11, 4, 7);
    // Down and back: a lower rail, y 14, with a stretch out of it, then the landing.
    for (let i = 0; i < 5; i++) k.bolt(m, 21.6, Y - 2.6 - i * 2.6 - 0.6, z - 6.4 - (i % 2) * 2.6, 2.4, { out: 0.6 });
    for (let i = 0; i < 5; i++) stay(m, [21.6, Y - 2.6 - i * 2.6 - 0.5, z - 6.4 - (i % 2) * 2.6], [21.6, Y - 2.4, z - 1], 0.09);
    gallery(m, 6, z - 12, 24, z - 7, 14);
    gallery(m, -24.4, z - 14, -8, z - 9, 11, { open: 'w' });
    gallery(m, -35.4, -19.4, -26, -9, 0, { open: 'nw' });
    k.thread(m, [-26.7, 0.3, -9.7], [-26.7, 15, -9.7], { r: 0.09, sag: 0 });
    stay(m, [-26.7, 15, -9.7], [-22, Y - 2, z - 0.8], 0.09);
    for (const [a, b] of [[[8, 13.6, z - 8], [8, Y - 2, z - 0.8]], [[22, 13.6, z - 8], [22, Y - 2, z - 0.8]], [[-10, 10.6, z - 10], [-10, Y - 2, z - 0.8]], [[-19, 10.6, z - 10], [-19, Y - 2, z - 0.8]], [[-27, 0, -9.6], [-27, Y - 2, z - 0.8]], [[-34.6, 0, -9.6], [-34.6, Y - 2, z - 0.8]]] as [P, P][]) stay(m, a, b, 0.16);
    r.mark('ring', -3.6, 21, z - 10.6);
    for (const [x, y, zz] of [[-33, Y, z + 5.4], [-12, Y, z + 5.4], [5, Y, z + 5.4], [20, Y, z + 5.4], [14, 14, z - 11.4], [-14, 11, z - 13.4], [-33.6, 0, -11]] as const) lamp(m, r, x, y, zz);
    r.mark('shuttlejaw', -14, 11.2, z - 11.4);
    r.mark('kite', 10, 44, z + 8);
    m.zone('shelter', -4.4, Y - 4, z + 3, 20, 1.2, 5);
    m.zone('shelter', -14, 11, z - 11.5, 12, 3, 5);
  },

  /**
   * 72 x 48 x 32. The end of the row: what is left of the heddles, hung from the top beam, each with a rag of cloth in it. In at the south-east, y 18; round by the
   * west; out at the east, y 0. Between one and the next somebody holds something out for as long as a stroke takes.
   */
  rowend(m, r) {
    for (const id of ['re-3', 're-4']) porch(m, r, id);
    // The landings and seven frames. `help` is where whoever it is stands, `step` where what they hold comes to rest.
    gallery(m, 28, 8, 35.4, 15.4, 18, { open: 'se' });
    gallery(m, 27, -4, 35.4, 4.6, 0, { open: 'e' });
    const f: P[] = [[17, 18.6, 11], [4.6, 20, 11], [-8, 21, 10], [-20, 19.6, 6.6], [-24, 15.6, -6.4], [-12, 10.8, -10], [1.4, 6.4, -10]];
    f.forEach(([x, y, z], i) => {
      const w = 5.4;
      gallery(m, x - w / 2, z - 2.6, x + w / 2, z + 2.6, y, { coat: { ...k.wood, cell: 4 } });
      // The heddles it hangs in: two strings up, and a rag of the row between them.
      for (const s of [-1, 1]) tube(m, [[x + s * (w / 2 - 0.2), y - 0.5, z - 2.4], [x + s * (w / 2 - 0.2), 47.4, z - 2.4]], 0.1, { tex: 'twist', tint: 0xd8d0c0, solid: 'cloth', cell: 9 }, { n: 6 });
      m.quad([x - w / 2 + 0.3, y + 3.4 + (i % 3) * 0.6, z - 2.45], [x + w / 2 - 0.3, y + 3 + ((i + 1) % 3) * 0.7, z - 2.45], [x + w / 2 - 0.3, y + 7.6, z - 2.45], [x - w / 2 + 0.3, y + 7.6, z - 2.45], { ...k.cloth, solid: false, double: true, tint: [0xe8c8a0, 0xc8d4b8, 0xe0b0a0, 0xb8c8dc, 0xe8d49a, 0xd0c0dc, 0xf0dcc0][i], cell: 4 });
      const from = i ? f[i - 1] : ([30, 18, 11.4] as P),
        yaw = Math.atan2(from[0] - x, from[2] - z);
      r.mark('help', x + (i === 3 || i === 4 ? 1.7 : 0), y, z - 1.5, yaw);
      r.mark('step', ...mixP(from, [x, y, z], 0.5), Math.atan2(x - from[0], z - from[2]));
      lamp(m, r, x + (i % 2 ? 2 : -2), y, z + 2, 2);
    });
    // The last gap is nobody's.
    // Two, so that it can be done from below as well.
    r.mark('ring', 9, 13, -8);
    r.mark('ring', 16.2, 12.4, -5);
    m.box(10.4, 3.4, -7.6, 0.6, 5, 3.4, { tex: 'cork', tint: 0xc8a47c, solid: 'wood', cell: 4 });
    m.box(21.2, 0.2, -4, 0.6, 7, 3.4, { tex: 'cork', tint: 0xc8a47c, solid: 'wood', cell: 4 });
    for (const [x, y, z] of [[10.4, 8.4, -7.6], [21.2, 7.2, -4]] as const) tube(m, [[x, y, z], [x, 47.4, z]], 0.1, { tex: 'twist', tint: 0xd8d0c0, solid: 'cloth', cell: 9 }, { n: 6 });
    // Between the first landing and the last, which are over each other: the end of the reed itself.
    k.teeth(m, [20, 0.4, 6.3], [35.2, 0.4, 6.3], 25, { gap: 0.6, w: 0.42, d: 0.7 });
    lamp(m, r, 34, 18, 9);
    lamp(m, r, 34, 0, 3.6);
    m.zone('shelter', 31, 18, 11.4, 6, 4, 6);
    m.zone('shelter', -20, 19.6, 6.6, 5, 4, 5);
    m.zone('shelter', 31, 0, 0.4, 7, 4, 7);
  },

  /**
   * 52 x 28 x 48. The air between the two sheets of the Warp. The lower one is the floor, y 0; the upper comes down to the south till it is just over the last door.
   * In at the west, y 18, and down by the hooks that lift it. North, the shuttle's own track, home.
   */
  shed(m, r) {
    for (const id of ['re-4', 're-5', 're-7']) porch(m, r, id);
    const over = (z: number) => 27.4 - Math.max(0, (z + 16) / 40) * 23.6,
      zs = [-23.4, -16, -8, 0, 8, 16, 23.4],
      W = 25.4;
    for (let i = 1; i < zs.length; i++) {
      const [a, b] = [zs[i - 1], zs[i]];
      m.quad([-W, 0, b], [W, 0, b], [W, 0, a], [-W, 0, a], { ...k.warp, cell: 4 }, [[0, b / 2], [W, b / 2], [W, a / 2], [0, a / 2]]);
      m.quad([-W, -0.35, a], [W, -0.35, a], [W, -0.35, b], [-W, -0.35, b], { ...k.warp, cell: 6 }, [[0, a / 2], [W, a / 2], [W, b / 2], [0, b / 2]]);
      m.quad([-17, over(a), a], [W, over(a), a], [W, over(b), b], [-17, over(b), b], { ...k.net }, [[4, a / 2], [W, a / 2], [W, b / 2], [4, b / 2]]);
    }
    // Down from the row's end: the hooks that lift the threads, one below the other.
    gallery(m, -25.4, -4.4, -20.6, 1.4, 18, { open: 'w' });
    for (let i = 0; i < 9; i++) {
      const [x, y, z] = [-22.8 + (i % 2) * 2.2, 16.2 - i * 1.8, -6 - i * 1.9];
      m.box(x, y - 0.4, z, 3, 0.4, 2.2, { ...k.cast, cell: 4 });
      tube(m, [[x + 1.3, y, z], [x + 1.3, 27.3, z]], 0.08, { ...k.iron, solid: 'metal', cell: 9 }, { n: 6 });
    }
    for (const [x, z] of [[-14, -16], [8, 14], [14, -2]] as const) k.thread(m, [x, 0.2, -23], [x + 2, 0.2, z + 9], { r: 0.16, sag: 0, hold: false });
    for (const x of [-16, 4, 18]) k.guide(m, x, 0, -12, 3);
    // Somebody slung a hammock between two of the threads.
    r.mark('bed', -17, 0, 16, Math.PI / 2);
    c.lamp(m, r, -20, 0, 18, { kind: 'post', h: 2.6, color: 0xffd8a0, reach: 14, power: 2 });
    m.lamp(6, 9, 4, 0xfff4e0, 34, 1.2);
    m.zone('shelter', 0, 0, 0, 50, 3, 46);
  },

  /**
   * 40 x 40 x 72. The edge of the cloth: a floor one row wide, y 22, held by its own threads. In at the north through the last knot. He waits at the end of it, and there
   * is nothing behind him yet. The way to the last row is there only once he has sat down.
   */
  fell(m, r) {
    const Y = 22,
      W = 2.5,
      rows = { ...k.cloth, tint: 0xe9e0cc, cell: 4 };
porch(m, r, 're-5');
    porch(m, r, 're-6');
    m.box(0, Y - 0.35, -31.7, 9, 0.35, 7.4, rows);
    m.box(0, Y - 0.35, -20.5, W * 2, 0.35, 15, rows);
    for (const s of [-1, 1]) tube(m, [[s * W, Y - 0.05, -28], [s * W, Y - 0.05, -13]], 0.09, { tex: 'twist', tint: 0xe9b44c, solid: false, cell: 99 }, { n: 6 });
    // The threads that hold it: down to the breast beam on the one side, back up to the heddles on the other.
    const q = chance(m, 1, 2, 3, 7);
    for (let i = 0; i < 14; i++) {
      const z = -27.6 + i * 1.1,
        s = i % 2 ? 1 : -1;
      tube(m, [[s * W, Y - 0.2, z], [s * (W + 6 + q() * 10), 0.4, z + 26 + q() * 8]], 0.045, { ...deco(k.warp), glow: 0.3 }, { n: 4 });
      if (z < -20) tube(m, [[s * (W + 1.4), Y - 0.2, z], [s * (W + 7 + q() * 8), 39.4, -35.4]], 0.045, { ...deco(k.warp), glow: 0.3 }, { n: 4 });
    }
    r.mark('snell', 0, Y, -16, Math.PI);
    r.mark('folded', 1.8, Y, -14, Math.PI);
    r.mark('spawn.fight', 0, Y + 0.05, -31, 0);
    m.lamp(0, Y + 8, -20, 0xfff2d8, 30, 1);
    // Where the row goes on, once he has let it: `live` weaves it.
    for (let i = 0; i < 6; i++) r.mark('on', -4 - i * 2.9, Y, -17.7);
  },

  /** 32 x 32 x 32. The last row. In at the east. The shears lie on it, and over its south edge the whole cloth goes down to the breast beam. */
  hook(m, r) {
    for (const id of ['re-6']) porch(m, r, id);
    m.box(1, -0.5, -1, 28.8, 0.5, 26, { ...k.cloth, cell: 4 }, '', { ...k.cloth, cell: 4 });
    // Its loose edge, to the south, and one thread that isn't tied to anything.
    k.fell(m, [15.2, 0, 12], [-13.2, 0, 12], 3, { loose: 4 });
    k.thread(m, [1, 1.1, 10.4], [1, 14, 15.4], { r: 0.07, hold: false, sag: 0 });
    k.thread(m, [1, 1.1, 10.4], [-3, 0.1, 9.4], { r: 0.07, hold: false, sag: 0.4 });
    r.mark('edge', 1, 1.1, 10.4, Math.PI);
    // The great shears: two blades, a bow.
    m.at(-4.4, 0, 6.6, 1.15, () => {
      const steel = { tex: 'reediron', tint: 0xf0f0ea, solid: 'metal', cell: 2 } as const;
      for (const s of [-1, 1])
        m.at(0, 0, 0, s * 0.12, () => {
          m.prism([[-0.26, 0.2], [0.26, 0.2], [0.04, -2.6], [-0.04, -2.6]], 0.02 + (s > 0 ? 0.12 : 0), 0.14 + (s > 0 ? 0.12 : 0), steel);
          tube(m, [[0, 0.16, 0.1], [s * 0.3, 0.18, 0.9], [s * 0.44, 0.18, 1.5], [s * 0.2, 0.18, 1.9], [0, 0.18, 1.96]], 0.1, { ...steel, tint: shade(0xf0f0ea, 0.8) }, { n: 7 });
        });
    });
    r.mark('shears', -4.4, 0.3, 6.6, 1.15);
    r.mark('hook-cam', 5.6, 3.1, 3, 0);
    for (let i = 0; i < 9; i++) {
      const a = 0.9 + (i / 8) * 4.5,
        [x, z] = [1 + Math.sin(a) * 6.6, 4.6 + Math.cos(a) * 6];
      r.mark('corner', x, 0, z, Math.atan2(1 - x, 5 - z));
    }
    lamp(m, r, 12, 0, -4);
    m.lamp(0, 8, 2, 0xfff2d8, 26, 1.1);
  },
};
export default shapes;
