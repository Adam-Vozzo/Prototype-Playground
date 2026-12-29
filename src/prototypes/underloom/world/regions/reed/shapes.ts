/** Scenery of the region, by room. Runs in the worker. What they are all part of is in comb.ts; what moves, on which stroke, in stroke.ts. */
import type { Shapes } from '../../types';
import { bower, hanks, hinge, lower } from './batten';
import { blades, catchCord, cradle, throat, ice, keepsake, returnWarp, shoe } from './dents';
import { shed, hookStep } from './shed';
import { hook, shears } from './hook';
import { firstCloth } from './fell';
import { armfoot } from './armfoot';
import { hoop, loft, weights, yoke } from './rowend';
import { beam, c, deco, k, mixP, plane, porch, row, stay, swordarm, tube, type P } from './comb';

const lamp: (m: Parameters<typeof c.lamp>[0], r: Parameters<typeof c.lamp>[1], x: number, y: number, z: number, h?: number) => void = (m, r, x, y, z, h = 2.4) => c.lamp(m, r, x, y, z, { kind: 'post', h, color: 0xfff0d0, reach: 13, power: 1.6 });

const shapes: Shapes = {
  armfoot,

  /**
   * 60 x 64 x 36. The comb, west half: its plane crosses the room from east to west at z -9. In at the north, y 40, behind the teeth. Ledges are clamped to them on
   * the one side and the other, each lower than the last, so the way down goes through, and through again: west first, then back. Out east, y 0, in front.
   */
  dents(m, r) {
    r.mark('spawn.re-1', -7.71, 40.03, -13.72, 0.08);
    r.mark('spawn.re-2', 25.64, 0.03, -5.92, -1.57);
    for (const id of ['re-1', 're-2']) porch(m, r, id);
    r.daylight();
    const z = plane(r),
      S = z + 1;
    blades(m, r.plan.at![0], z);
    returnWarp(m, 29, 63, z, 16);
    for (const y of [0, 62.8]) k.baulk(m, [-29.6, y + 0.6, z], [29.6, y + 0.6, z], 2.2, { h: 1.2, bolts: 10 });
    swordarm(m, r, 0);
    // The rest of the shoe either side of the retracting slat.
    for (const [a, b] of [[-13.6, -3.01], [-1.29, 2]])
      m.box((a + b) / 2, 37.74, z, b - a, 0.26, 2, ice);
    // In: a landing hung from the doorway's own sill. Then west, and back east under it, a storey lower each time one goes through.
    const steps: [number, number, number, 1 | -1][] = [[-13, -2, 40, -1], [-13, 2, 38, 1], [-24, -10, 33, -1], [-28, -17, 27.6, 1], [-19.6, -7, 22, -1], [-9, 8, 16.6, 1], [5.8, 14, 11.2, -1], [11, 18.4, 5.6, 1]];
    steps.forEach(([x0, x1, y, side], i) => {
      const next = steps[i + 1];
      const centre = next ? (Math.max(x0, next[0]) + Math.min(x1, next[1])) / 2 : x1 - 0.8;
      const ox = r.plan.at![0], slit = (Math.floor((centre + ox) / 2.1) + 0.5) * 2.1 - ox;
      cradle(m, x0, x1, y, z, side, !i, slit);
      if (next) throat(m, slit, y, z, side);
      shoe(m, x0, x1, y, z, side);
      // Land the foot of each brace on the nearest blade. At the
      // top, the longer entrance boards need the bearing further out.
      for (const x of [x0 + 0.8, x1 - 0.8]) {
        const tooth = Math.round((x + ox) / 2.1) * 2.1 - ox;
        const at = z + side * 0.57;
        beam(m, [x, y - 0.59, z + side * (i ? 5.26 : 7.6)], [tooth, y - 3.4, at], 0.3, 0.4, { ...k.cast, cell: 5 });
        m.box(tooth, y - 3.62, at, 0.57, 0.47, 0.88, deco(k.cast));
        m.bar([tooth, y - 3.39, at], [tooth, y - 3.39, at + side * 0.52], 0.14, deco(ice), 7);
      }
      m.box((x0 + x1) / 2, y - 0.9, z + side * 1.46, x1 - x0, 0.5, 0.35, { ...k.cast, cell: 5 });
      const bulb = i % 2 ? x0 + 0.48 : x1 - 0.48;
      const stem = { ...k.cast, solid: false } as const;
      m.at(bulb, y, z + side * 5.4, 0, () => {
        m.bar([0, 0, 0], [0, 0.96, 0], 0.062, stem, 6);
        m.bar([0, 0.92, 0], [0, 1.07, 0], 0.11, stem, 7, 0.19);
        m.bar([0, 1.07, 0], [0, 1.47, 0], 0.14, deco({ tex: 'twist', tint: 0xa5d4d5, glow: 0.59 }), 7);
        m.bar([0, 1.47, 0], [0, 1.64, 0], 0.26, stem, 7, 0.045);
        for (const s of [-1, 1]) m.box(s * 0.145, 1.06, 0, 0.033, 0.42, 0.034, stem);
      });
      m.lamp(bulb, y + 1.26, z + side * 5.4, 0xbcefff, 6, 1.55);
      if (!i) return;
      keepsake(m, i, y, z, side);
      // Where the way goes through, and a cord there for whoever would rather go back up.
      const [p0, p1, up, on] = steps[i - 1],
        [lo, hi] = [Math.max(x0, p0), Math.min(x1, p1)];
      r.mark('dent', (lo + hi) / 2, y, z, Math.max(5, hi - lo + 3));
      // The second would come up under the landing, so it stands beside that.
      const px = i === 2 ? -14 : hi - 0.8;
      catchCord(m, px, up + 3.4, z, -on * 2.2);
      k.thread(m, [px, y + 0.1, z - on * 2.2], [px, up + 3.4, z - on * 2.2], { coat: k.bone, r: 0.09, sag: 0 });
    });
    cradle(m, 21, 29.4, 0, z, 1, false, 22);
    catchCord(m, 19.9, 9, z, 3.4);
    lamp(m, r, 22, 0, S + 5.4, 2.2);
    k.thread(m, [19.9, 0.1, z + 3.4], [19.9, 9, z + 3.4], { coat: k.bone, r: 0.09, sag: 0 });
    for (const [x, y, zz] of [[-20, 36, 0], [-14, 26, 2], [4, 20, 4]]) r.mark('filament', x, y, zz);
    m.zone('shelter', -2, 17, S + 2.5, 13, 3, 5);
    m.zone('shelter', -8, 35, z - 3.5, 11, 3, 6);
  },

  /**
   * 72 x 56 x 40. The comb's lower beam, east half, as wide as a road: its top at y 28, teeth standing on it. In at the west end and east along it, over three
   * boards that stand up as walls for half of every stroke. At its east end a bed; under it a second, lower rail goes back west to the way out, north, y 0.
   */
  batten(m, r) {
    r.mark('spawn.re-2', -31.6, 28.08, 10.09, 1.47);
    r.mark('spawn.re-3', -31.13, 0.03, -15.6, 0.68);
    for (const id of ['re-2', 're-3']) porch(m, r, id);
    const z = plane(r),
      Y = 28;
    r.daylight();
    swordarm(m, r, 1);
    returnWarp(m, 35, 55.6, z, -18, true);
    hanks(m, z);
    // Too close to go between, but for the end, where the bed is.
    // Set the tight row on the back edge of its sill. Leave a race
    // for the brass wheel between the first bend and the rising board.
    m.at(0, 0, -0.54, 0, () => row(m, r, -35.4, 23.4, Y + 0.2, 27, { gap: 0.62, w: 0.6, broken: 0 }));
    row(m, r, 23.4, 35.4, Y + 0.2, 27, { gap: 1.7, w: 0.6, broken: 0.05, gaps: [[25, 33]] });
    k.baulk(m, [-35.4, 55.4, z], [35.4, 55.4, z], 2.2, { h: 0.8, bolts: 11 });
    // The beam itself, in four lengths, with nothing between but the boards.
    const len: [number, number][] = [[-35.4, -26], [-16.6, -8.6], [0.8, 9], [18.4, 35.4]];
    for (const [a, b] of len) {
      k.batten(m, [a, Y, z + 3.4], [b, Y, z + 3.4], 5.4, { h: 2.6 });
      hinge(m, a, b, z + 3.4, b > 30);
    }
    // What it is all bolted to runs on behind.
    k.baulk(m, [-35.4, Y - 0.2, z], [35.4, Y - 0.2, z], 1.6, { h: 3, bolts: 9 });
    len.slice(0, 3).forEach(([, b], i) => r.mark('board', b, Y, z + 3.4, i));
    // The bed, in the lee of the teeth at the end.
    bower(m);
    r.mark('bed', 32, Y, z - 4.6, -Math.PI / 2);
    c.lamp(m, r, 28, Y, z - 6.6, { kind: 'post', h: 2.6, color: 0xffd8a0, reach: 14, power: 2 });
    m.zone('shelter', 30, Y, z - 4.4, 11, 4, 7);
    // Down and back: a lower rail, y 14, with a stretch out of it, then the landing.
    // Pin the stays to the west edges of the washers. Across the
    // middle they catch a jumper before either foot reaches the head.
    for (let i = 0; i < 5; i++) {
      const y = Y - 2.6 - i * 2.6, at = z - 6.4 - (i % 2) * 2.6;
      k.bolt(m, 21.6, y - 0.6, at, 2.4, { out: 0.6 });
      stay(m, [20.22, y - 0.5, at], [19.5 + i * 0.32, Y - 2.4, z - 0.67], 0.09);
    }
    lower(m, 1.4, 24, 14, z - 12, 5);
    lower(m, -24.4, -5.8, 11, z - 14, 5);
    lower(m, -35.4, -26, 0, -19.4, 10.4);
    k.thread(m, [-26.7, 0.3, -9.7], [-26.7, 15, -9.7], { coat: k.bone, r: 0.09, sag: 0 });
    stay(m, [-26.7, 15, -9.7], [-22, Y - 2, z - 0.8], 0.09);
    for (const [a, b] of [[[8, 13.6, z - 8], [8, Y - 2, z - 0.8]], [[22, 13.6, z - 8], [22, Y - 2, z - 0.8]], [[-10, 10.6, z - 10], [-10, Y - 2, z - 0.8]], [[-19, 10.6, z - 10], [-19, Y - 2, z - 0.8]], [[-27, 0, -9.6], [-27, Y - 2, z - 0.8]], [[-34.6, 0, -9.6], [-34.6, Y - 2, z - 0.8]]] as [P, P][]) stay(m, a, b, 0.16);
    r.mark('ring', -1.2, 21, z - 10.6);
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
    r.mark('spawn.re-3', 31.65, 18.03, 12.2, -1.81);
    r.mark('spawn.re-4', 31.58, 0.03, 0.32, -1.88);
    for (const id of ['re-3', 're-4']) porch(m, r, id);
    // The landings and seven frames. `help` is where whoever it is stands, `step` where what they hold comes to rest.
    loft(m, 28, 35.4, 8, 15.4, 18);
    loft(m, 19.36, 35.4, -5.6, 4.6, 0);
    const f: P[] = [[17, 18.6, 11], [4.6, 20, 11], [-8, 21, 10], [-20, 19.6, 6.6], [-24, 15.6, -6.4], [-12, 10.8, -10], [1.4, 6.4, -10]];
    yoke(m, f);
    f.forEach(([x, y, z], i) => {
      loft(m, x - 2.7, x + (i === 6 ? 5.3 : 2.7), z - 2.6, z + 2.6, y);
      hoop(m, x, y, z, i);
      const from = i ? f[i - 1] : ([30, 18, 11.4] as P),
        yaw = Math.atan2(from[0] - x, from[2] - z);
      r.mark('help', x + (i === 3 || i === 4 ? 1.7 : i === 6 ? 0.84 : 0), y, z - (i === 6 ? 2.14 : 1.5), yaw);
      r.mark('step', ...mixP(from, [x, y, z], 0.5), Math.atan2(x - from[0], z - from[2]));
    });
    // The last gap is nobody's.
    // Two, so that it can be done from below as well.
    r.mark('ring', 9, 13, -8);
    r.mark('ring', 16.2, 12.4, -5);
    weights(m);
    m.zone('shelter', 31, 18, 11.4, 6, 4, 6);
    m.zone('shelter', -20, 19.6, 6.6, 5, 4, 5);
    m.zone('shelter', 31, 0, 0.4, 7, 4, 7);
  },

  /**
   * 52 x 28 x 48. The air between the two sheets of the Warp. The lower one is the floor, y 0; the upper gathers over the way home.
   * In at the west, y 18, and down by the hooks that lift it. North, the shuttle's own track, home.
   */
  shed(m, r) {
    for (const id of ['re-4', 're-5', 're-7']) porch(m, r, id);
    r.mark('spawn.re-4', -22.4, 18.03, -1.72, 2.67);
    r.mark('spawn.re-5', -5.7, 0.03, 17.5, Math.PI);
    shed(m, r);
    // Down towards the bed. Keep the stems on the outside of the turn
    // so the jump between two hooks and the drop to the cloth stay clear.
    for (let i = 0; i < 9; i++) {
      const [x, y, z] = [-22.8 + (i % 2) * 2.2, 16.2 - i * 1.8, 3 + i * 1.9];
      hookStep(m, x, y, z);
      tube(m, [[x - 1.3, y, z], [x - 1.3, 27, z], [x - 1.42, 27.25, z], [-24.5, 27.25, z]],
        0.08, { ...k.iron, solid: 'metal', cell: 9 }, { n: 6 });
    }
    // Somebody slung a hammock between two of the threads.
    r.mark('bed', -17, 0, 16, Math.PI / 2);
    c.lamp(m, r, -18, 0, 19, { kind: 'post', h: 2.6, color: 0xffd8a0, reach: 14, power: 2 });

    m.zone('shelter', 0, 0, 0, 50, 3, 46);
  },

  /**
   * 40 x 40 x 72. The edge of the cloth: a floor one row wide, y 22, held by its own threads. In at the north through the last knot. He waits at the end of it, and there
   * is nothing behind him yet. The way to the last row is there only once he has sat down.
   */
  fell(m, r) {
    const Y = 22;
    r.daylight();
    r.mark('spawn.re-5', 0, 22.03, -31.1, 0);
    porch(m, r, 're-5');
    // The two halves of the fixed sill meet under the shutter.
    // Its visible stone comes up with the sixth pick.
    const west = r.doors['re-6'];
    m.at(...west.at, west.yaw, () => m.clip(0, -0.24, 0.31, west.wide, 0.24, 0.62, 'metal'));
    firstCloth(m);
    r.mark('snell', 0, Y, -16, Math.PI);
    r.mark('folded', 1.8, Y, -14, Math.PI);
    r.mark('spawn.fight', 0, Y + 0.05, -31, 0);
    m.lamp(0, Y + 8, -20, 0xffca8d, 22, 4.6);
    m.lamp(0, Y + 5, -14.8, 0xffe2a5, 11, 2.4);
    // Where the row goes on, once he has let it: `live` weaves it.
    for (let i = 0; i < 6; i++) r.mark('on', -4 - i * 2.9, Y, -17.7);
  },

  /** 32 x 32 x 32. The last row. In at the east. The shears lie on it, and over its south edge the whole cloth goes down to the breast beam. */
  hook(m, r) {
    r.mark('spawn.re-6', 13.8, 0.04, 0.3, -0.86);
    const east = r.doors['re-6'];
    m.at(...east.at, east.yaw, () => m.clip(0, -0.24, 0.31, east.wide, 0.24, 0.62, 'metal'));
    if (r.flag('#finisher')) porch(m, r, 're-6');
    r.daylight();
    k.web(m, 1, 0, -1, 28.8, 26, 0x374364, 0x7b354b);
    // The river on the hanging cloth comes over the lip, turns
    // east and runs on into the narrow strip she just crossed.
    const bank = (i: number, across: number): P => {
      const a = i * Math.PI / 32;
      return [15.4 - (14.4 - across) * Math.sin(a), 0.027, 7.84 - (7.54 - across) * Math.cos(a)];
    };
    const banks = [-1.22, -1.16, -0.47, -0.12, 0.12, 0.47, 1.16, 1.22];
    for (let i = 0; i < 16; i++) {
      [0xde9442, 0x212138, 0x88223c, 0xffc042, 0x88223c, 0x212138, 0xde9442].forEach((tint, j) => {
        const a = banks[j], b = banks[j + 1];
        m.quad(bank(i, a), bank(i + 1, a), bank(i + 1, b), bank(i, b),
          deco({ tex: 'rowTwill', tint, double: true, glow: j === 3 ? 0.82 : 0.4 }),
          [[a, i * 2], [a, i * 2 + 2], [b, i * 2 + 2], [b, i * 2]]);
      });
    }
    // The last unworked ground bears the same little barley ears as the
    // hills on the hanging side. They turn with the river, right to its mouth.
    const pick = deco({ tex: 'twist', tint: 0xe7a65b, glow: 0.59, uv: 0.35 });
    for (const s of [-1, 1]) {
      for (let i = 0.45; i < 15.9; i += 0.5) {
        const h = (t: number, d: number): P => {
          const [x, , z] = bank(t, s * d);
          return [x, 0.051, z];
        };
        const a = h(i - 0.21, 0.79), b = h(i, 1.02), c = h(i + 0.21, 0.79), d = h(i, 0.56);
        m.quad(a, b, c, d, { ...pick, double: true, tint: 0x956040 });
        for (const k of [-1, 1]) m.bar(h(i, 1.21), h(i + k * 0.25, 0.79), 0.021, pick, 4);
        if (i < 0.8 || i > 15.5) continue;
        const height = 0.61 + 0.69 * Math.cos(i * Math.PI / 8) ** 2;
        for (const j of [-1, 1]) {
          const p = h(i, 1.22), q = h(i + j * 0.21, 1.33), tip = h(i + j * 0.21, 1.22 + height * 0.61);
          m.quad(p, q, tip, h(i, 1.22 + height), { ...pick, double: true, tint: j > 0 ? 0x666386 : 0x545277 });
        }
      }
    }
    // Its loose edge, to the south, and one thread that isn't tied to anything.
    // The first pick is level with the shears. The rest hangs over the beam.
    const braid = deco({ tex: 'twist', tint: 0xffb534, glow: 0.62 });
    for (const z of [7.71, 7.91]) m.bar([-13.39, 0.04, z], [15.39, 0.04, z], 0.086, braid, 6);
    hook(m);
    r.halo(1.84, 1.72, 11.45, 0xffb641, 3.6, 0.58, 0.11);
    r.mark('edge', 1, 1.1, 10.4, Math.PI);
    shears(m);
    r.mark('shears', -4.4, 0.3, 6.6, 1.15);
    r.mark('hook-cam', 0, 10.4, 5.4);
    r.mark('hook-view', -6.8, -6, 22);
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
