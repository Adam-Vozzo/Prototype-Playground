/** The lower storeys: the Vergers' Walk, the Gallery of Stopped Bells, the Bell-Maker's and the Breath. */
import * as common from '../../kits/common';
import type { Shapes } from '../../types';
import { after, base, beam, boards, chance, deck, deco, flight, four, heap, k, lampHung, lid, marble, NOTE, onWall, plaster, plate, porches, row, ruleStone, shade, sheet, shell, side, spot, stuffing, timber, trunk, tube, turned, under, type P } from './office';

const shapes: Shapes = {
  vergers(m, r) {
    // Only the stair window is unshuttered. On the walk the light
    // travels with the four officials. The garden is a place to wait.
    base(m, r, { ...marble, tint: 0x516560 });
    shell(m, r, { e: [{ at: 6.8, y: 14.45, w: 3.8, h: 4.6, power: 1.6 }] },
      { coat: { ...plaster, tint: 0x304747, glow: 0.1 }, rails: [2.7, 10.7] });
    r.mist(0, 0, 0, 45, 20, 45, 0x346460, 0.009);
    lid(m, r, { coat: { ...plaster, tint: 0x26393e } });
    porches(m, r);
    four(m, r);
    // A walk round a square, roofed at a height that suits them. On top of the roof is another walk, which nobody walks.
    const Y = 6.6;
    deck(m, -21.4, -21.4, -12, 21.4, Y, { open: 'nws' });
    deck(m, -12, -21.4, 2.6, -15, Y, { open: 'nw' });
    deck(m, 11.8, -21.4, 21.4, 21.4, Y, { open: 'nes' });
    deck(m, -12, 9, 11.8, 17.6, Y, { open: 'ews' });
    deck(m, -12, 17.6, -8.3, 21.4, Y, { open: 'nsw' });
    deck(m, 4.3, 17.6, 11.8, 21.4, Y, { open: 'nse' });
    for (const x of [-12, -6, 0, 6, 11.8]) for (const z of [-15, 9]) if (!(z < 0 && x === 6)) k.column(m, x, 0, z, 0.9, Y - 0.3);
    for (const x of [-12, 11.8]) for (const z of [-9, -3, 3]) k.column(m, x, 0, z, 0.9, Y - 0.3);
    // Each curve springs from a column. The thin inner edge catches
    // the lamps as they pass behind the arches.
    const rib = deco({ tex: 'boneplaster', tint: 0x78968b, double: true });
    const fillet = deco({ tex: 'bellmetal', tint: 0xe7ba73, glow: 0.38 });
    const arch = (x: number, z: number, yaw: number) => m.at(x, 0, z, yaw, () => {
      for (const s of [-1, 1]) {
        const point = (i: number, dz: number): P => {
          const t = i / 6;
          return [s * 2.83 * (1 - t * t), 3.15 + 3.7 * t - 1.04 * t * t, dz];
        };
        for (let i = 0; i < 6; i++) {
          const a = point(i, 0), b = point(i + 1, 0);
          m.quad(a, b, [b[0], 6.27, 0], [a[0], 6.27, 0], rib);
          beam(m, a, b, 0.25, 0.37, rib);
        }
        tube(m, Array.from({ length: 7 }, (_, i) => point(i, 0.2)), 0.033, fillet, { n: 4, caps: false });
      }
      turned(m, 0, 5.46, 0, [[0, 0.035], [0.28, 0.22], [0.72, 0.14]], 6, fillet);
    });
    for (let i = 0; i < 4; i++) {
      arch(-12, -12 + i * 6, Math.PI / 2);
      arch(11.8, -12 + i * 6, -Math.PI / 2);
      arch(-9 + i * 6, 9, Math.PI);
      if (i < 2) arch(-9 + i * 6, -15, 0);
    }
    flight(m, 3, 0, -18.6, 3.8, Y, -Math.PI / 2);
    // The loom's long string (world 69, -39) passes through the stair
    // at the fourth riser. A raked eye follows the pitch, with felt
    // between the braid and the two halves of the bronze casting.
    const boot = deco({ tex: 'bellmetal', tint: 0xad6a35, glow: 0.34 });
    const ring = (i: number, radius: number, lift: number): P => {
      const a = i * Math.PI / 7, x = 5 + radius * Math.sin(a);
      return [x, (x - 3) * Y / (19 * 0.46) + lift, -19 + radius * Math.cos(a)];
    };
    for (let i = 0; i < 14; i++) {
      const band = (a: number, y: number, b: number, h: number, coat = boot) =>
        m.quad(ring(i, a, y), ring(i + 1, a, y), ring(i + 1, b, h), ring(i, b, h), coat);
      band(0.79, -0.01, 0.79, 0.39);
      band(0.79, 0.39, 0.7, 0.48, fillet);
      band(0.7, 0.48, 0.61, 0.46);
      band(0.61, 0.46, 0.45, 0.57, deco(k.felt));
    }
    flight(m, 19, Y, -5.9, 3.6, 14 - Y, Math.PI, { foot: Y });
    deck(m, 16.6, 4, 21.4, 21.4, 14, { open: 'es', hung: 'w', to: 19 });
    for (const p of [[-16.7, -18.4], [16.6, -18.4], [16.6, 13.4], [-16.7, 13.4]]) r.mark('walk', p[0], 0, p[1]);
    // The garth: felt laid like turf, and the string that everything here hangs from.
    m.quad([-11.4, 0.02, 8.4], [11.2, 0.02, 8.4], [11.2, 0.02, -14.4], [-11.4, 0.02, -14.4], { ...k.felt, cell: 3, tint: 0xa9cb9e, glow: 0.31 });
    for (const [a, b] of [[[-21.2, 0.5, 2], [-12.4, 0.5, 2]], [[12.4, 0.5, -10], [21.2, 0.5, -10]], [[-2, 0.5, 9.6], [-2, 0.5, 17.8]]] as [P, P][]) {
      k.trip(m, a, b);
      r.mark('trip', ...a);
      r.mark('trip', ...b);
    }
    k.runner(m, [[-16.7, 0, 13.4], [-16.7, 0, 4]], 3);
    k.runner(m, [[16.6, 0, -18.4], [16.6, 0, 2]], 3);
    spot(r, 'ha-notion-felt', -4.4, 0.1, -3);
    k.nook(m, r, -6.5, 0, -4, 'bells', { s: 3 });
    // The same amber cord climbs both flights. At the turn and
    // at each landing a lamp makes a pool on the next few boards.
    r.mark('spawn.ha-3', -18.4, 0.03, -6.7, 1.88);
    lampHung(m, r, 1.96, 6.12, -18.6, 3.15, { reach: 11, power: 3.5, size: 2 });
    k.runner(m, [[-17, 0, -18.6], [3, 0, -18.6]], 2.46, { tint: 0xc68424 });
    r.mark('spawn.ha-7', 19.35, 14.02, 19.3, Math.PI);
    for (const [x, y, z] of [[6.8, 5.8, -18.6], [13.6, 9.8, -18.6], [19, 9.9, -6.2], [19, 14, -0.4], [19, 17.2, 5]]) {
      lampHung(m, r, x, 19.25, z, 19.25 - y, { reach: 10.4, power: 2.85, size: 1.6 });
    }
    for (const [x, h, z, yaw, rise, n] of [[3, 0, -18.6, -Math.PI / 2, Y, 19], [19, Y, -5.9, Math.PI, 14 - Y, 21]]) {
      m.at(x, h, z, yaw, () => {
        for (let i = 0; i < n; i++) {
          const y = rise * (i + 1) / n + 0.017;
          const z = -0.46 * i;
          const stripe = (a: number, b: number) => m.quad([a, y, z], [b, y, z], [b, y, z - 0.26], [a, y, z - 0.26],
            deco({ tint: 0xffb836, glow: 0.91, double: true }));
          const split = h ? 0 : Math.sqrt(Math.max(0, 1 - (z + 1.87) ** 2));
          if (split) {
            stripe(-1.24 - 0.5 * split, -0.4 - split);
            stripe(-0.4 + split, 1.24 + 0.3 * split);
          } else stripe(-1.24, 1.24);
        }
        for (const s of [-1, 1]) {
          const at = (t: number): P => [s * (h ? 1.88 : 1.98), 0.585 + (rise - 0.33) * t / n, -0.46 * t];
          m.bar(at(0), at(n), 0.105, deco({ tint: 0xffb139, glow: 1 }), 6);
        }
      });
      m.lamp(x, h + 1.16, z, 0xffbd5c, 8, 1.85);
    }
    lampHung(m, r, 19, 19.2, 13, 3, { reach: 11, power: 2.4, size: 2 });
    // In the middle of the green, a clump of strings that go right up, and round them bushes, of the same stuff as the grass. They are clipped on Fridays.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832,
        [X, Z] = [Math.sin(a) * 2.1, -5.4 + Math.cos(a) * 2.1];
      trunk(m, X, Z, 0, 19.2, 0.15);
      stuffing(m, X, 0, Z, 0.24);
      turned(m, X, 3 + (i % 3) * 0.5, Z, [[0, 0.17], [0.2, 0.3], [0.4, 0.17]], 7, deco({ tex: 'bellmetal', tint: k.hue.bell }), { caps: false });
    }
    m.box(0, 0, -5.4, 2.2, 0.6, 2.2, { ...timber, cell: 2 }, 'b', { ...k.felt, tint: k.hue.plum });
    for (const [i, [X, Z, h]] of ([[-9.4, -12.2, 2.4], [9.2, -12.2, 2.4], [-9.4, 5.8, 2.4], [9.2, 5.8, 2.4], [-5, 5.4, 1.5], [5, 5.4, 1.5], [6.6, -4, 1.8]] as const).entries())
      turned(m, X, 0, Z, [[0, h * 0.44], [h * 0.12, h * 0.5], [h * 0.45, h * 0.32], [h * 0.8, h * 0.26], [h * 0.95, h * 0.12], [h * 1.02, h * 0.1], [h * 1.14, h * 0.12], [h * 1.22, h * 0.02]], 9, { ...k.felt, tint: i % 2 ? 0x8a9a7c : 0x7c8f78, cell: 2 });
    // Their lamps, their poles and their other hats.
    for (let i = 0; i < 8; i++) {
      const X = -10.4 + i * 1.1;
      m.bar([X, 0.1, -20.9], [X + 0.1, 4.6, -21.3], 0.05, deco(timber), 5);
      turned(m, X + 0.1, 4.6, -21.25, [[0, 0.06], [0.1, 0.2], [0.44, 0.17], [0.6, 0.04]], 6, i % 3 ? deco({ tex: 'bellmetal', tint: k.hue.bell }) : { tint: 0xffd690, glow: 0.8, solid: false });
    }
    m.box(-6.4, 2.6, -21.2, 9.4, 0.16, 0.3, deco(timber));
    m.lamp(-7, 4.4, -19.6, k.hue.lamp, 10, 1);
    // The nine cords catch the last of the daylight above the felt.
    for (let i = 0; i < 9; i++) {
      const t = i * Math.PI * 2 / 9, x = Math.sin(t) * 2.1, z = -5.4 + Math.cos(t) * 2.1;
      const y = 4 + (i % 3) * 0.93;
      turned(m, x, y, z, [[0, 0.212], [0.39, 0.325], [2.82, 0.28], [3.22, 0.215]], 8,
        deco({ tint: 0xffbc53, glow: 0.85 }), { caps: false });
      for (const h of [-0.09, 3.08]) {
        turned(m, x, y + h, z, [[0, 0.27], [0.24, 0.294]], 8, fillet);
      }
      for (const h of [0.6, 2.54]) turned(m, x, y + h, z, [[0, 0.34], [0.074, 0.343]], 8, fillet, { caps: false });
    }
    m.lamp(0, 4.3, -5.4, 0xffdd8d, 12, 1.85);
    m.lamp(-4.4, 1.5, -3, 0xc2e5bf, 5.8, 1.2);
    for (const [x, z, a] of [[-10.46, 11.4, 1.57], [9.2, 14.8, -1.57], [14.4, -12, 0]]) {
      m.at(x, Y, z, a, () => k.runner(m, [[0, 0, -1.4], [0, 0, 1.4]], 2.2, { tint: 0x769982 }));
    }
    for (const [X, z, yaw] of [[-20.6, -2, Math.PI / 2], [-20.6, 12, Math.PI / 2], [20.6, 8, -Math.PI / 2], [-2, 20.6, Math.PI]] as const) k.pew(m, X, 0, z, 5, { yaw });
  },

  stopped(m, r) {
    base(m, r, { ...boards, tint: 0xb4a3b6, cell: 2 });
    r.mist(0, 0, 0, 29, 25, 53, 0xb291b8, 0.0054);
    shell(m, r, { w: row(r, 'w', { y: 2.6, w: 3.4, h: 17, power: 1 }, { from: -8 }), e: row(r, 'e', { y: 2.6, w: 2.6, h: 14, power: 0.4 }, { to: 8 }) }, { coat: { ...plaster, tint: 0x705a80, glow: 0.23 } });
    lid(m, r);
    porches(m, r);
    four(m, r);
    // From the Creel's window, over nothing.
    deck(m, -13.4, -21.6, -10.5, -17.1, 2, { open: 'w' });
    flight(m, -7.74, 0, -19.3, 3.6, 2, Math.PI / 2);
    // The landing misses the string by a hand. Its corner tenons
    // into the ferrule, with wool packed up against the braid.
    const socket = deco({ tex: 'bellmetal', tint: 0xc59769, glow: 0.32 });
    turned(m, -10, 1.48, -16, [[0, 0.82], [0.17, 1.36], [0.46, 1.42], [0.59, 1.38], [0.63, 1.24]], 14, socket, { caps: false });
    turned(m, -10, 2.09, -16, [[0, 1.25], [0.19, 1.14], [0.31, 0.8]], 14, deco(k.felt), { caps: false });
    m.box(-10.52, 1.58, -17.27, 0.38, 0.46, 0.65, socket);
    // Up past the bells, twice.
    flight(m, 11.4, 0, -20, 3.2, 8, Math.PI);
    deck(m, 9.6, -9.42, 13.4, -5.6, 8, { open: 'ew' });
    deck(m, -13.4, -9.42, 9.6, -5.6, 8, { open: 'ew', hung: 'ns', to: 23, each: 5.6 });
    flight(m, 11.4, 8, -5.6, 3.2, 8, Math.PI, { hung: 23 });
    deck(m, 8.6, 4.9, 13.4, 23.4, 16, { open: 'e', hung: 'w', to: 23 });
    // Every bell that ever rang a floor to move.
    const q = chance(m, 0, 0, 0, 4);
    for (const [x, z, h, y] of [[-3.5, -15, 3.2, 9], [3.5, -14, 2.4, 7.4], [-3, 0, 4.4, 11], [4.4, 2, 2.8, 7], [-4, 9, 3, 7.4], [3.4, 10.6, 4.2, 10.4], [-2.4, 18, 2.6, 6.6], [4, 20, 3.4, 9]]) {
      k.bell(m, x, y, z, h, { mute: !after(r), solid: true, yoke: h * 1.3, rod: 23 - y, tint: shade(0xa2aec4, 0.85 + q() * 0.3) });
      // Thick rolls of wool forced into the lip. A length of worsted
      // trails from the one just above the ladder, ready to come out.
      const mouth = y - h;
      if (!after(r)) {
        const wool = deco({ tex: 'wool', tint: 0xffecd1, glow: 0.6 });
        for (let i = 0; i < 8; i++) {
          const a = Math.PI * i / 4, size = h * (0.16 + (i % 3) * 0.013);
          turned(m, x + h * 0.34 * Math.sin(a), mouth - size * (1.3 + 0.26 * Math.sin(i * 5)), z + h * 0.34 * Math.cos(a),
            [[0, size * 0.17], [size * 0.46, size * 0.95], [size, size * 1.12], [size * 1.78, size * 0.48]], 7, wool, { caps: false });
        }
        if (x === -3) {
          const yarn = deco({ tex: 'wool', tint: 0xfa397f, glow: 0.91 });
          tube(m, Array.from({ length: 47 }, (_, i): P => {
            const t = i / 46, a = t * 13.2, radius = 1.83 * (1 - t ** 4);
            return [x + Math.cos(a) * radius, mouth - 0.16 - t - t ** 4 * 3.95, z + Math.sin(a) * radius];
          }), 0.135, yarn, { n: 5 });
          turned(m, x + 0.07, 1.2, z, [[0, 0.075], [0.55, 0.34], [0.86, 0.16]], 8, yarn);
        }
      }
      turned(m, x, mouth + h * 0.045, z, [[0, 0.52 * h], [0.055, 0.516 * h]], 16, deco({ tint: 0xffdf9c, glow: 0.78 }), { caps: false });
      m.lamp(x, mouth - h * 0.34, z, 0xffe9d5, 8, 1.5);
      r.mark('bell', x, y - h, z);
      // An end of it hangs out, for whoever has the face to pull.
      // Since: it is a rope, with a sally on it.
      const end = after(r) ? deco({ tex: 'twist', tint: k.hue.string }) : deco({ tex: 'wool', tint: 0xe6dcc8 });
      m.bar([x, y - h, z], [x, 1.5, z], 0.05, end, 5);
      m.bar([x, 1.9, z], [x, 1.2, z], 0.12, after(r) ? deco({ tex: 'wool', tint: NOTE[Math.floor(q() * 5)] }) : end, 6, 0.03);
    }
    for (const p of [[-8, 9.3, -5.8], [1, 9.3, -9.2], [-3, 11, 0], [3.4, 10.5, 10.6]]) r.mark('perch', p[0], p[1], p[2]);
    for (const [i, [X, Z]] of ([[-12.4, -13], [-12.6, -3], [12.2, 1], [-12.4, 9], [12.4, 12.6], [-11.8, 22.6], [5.6, 24], [-6.6, 24.6]] as const).entries()) heap(m, X, 0, Z, (after(r) ? 1.5 : 1) + (i % 3) * 0.4, i);
    common.clutter(m, -10.6, 0, 16, 0.3, ['sack', 'sack', 'sack', 'sack', 'sack'], { n: 5, wide: 3.4, tint: 0xcfc4b0 });
    common.clutter(m, 7, 0, 24.4, 0.1, ['sack', 'basket', 'sack', 'sack'], { n: 4, wide: 3, tint: 0xcfc4b0 });
    // The ladder it was done from.
    for (const e of [-1, 1]) beam(m, [-6.6, 0, 1.2 + e * 0.45], [-4.4, 7.4, 1.2 + e * 0.45], 0.1, 0.14, timber);
    for (let i = 1; i < 12; i++) m.bar([-6.6 + i * 0.185, i * 0.62, 0.8], [-6.6 + i * 0.185, i * 0.62, 1.6], 0.04, deco(timber), 4);
    // Whose rule it is.
    ruleStone(m, r, 0, 3.4, 25.2, 9, Math.PI);
    lampHung(m, r, 0, 23, 22, 6, { reach: 15, power: 0.9 });
  },

  bellmaker(m, r) {
    base(m, r, { ...boards, tint: 0xad7c5b, glow: 0.24, cell: 1.8 });
    shell(m, r, {}, { rails: [], posts: false, coat: { ...boards, tint: 0x6b4341, glow: 0.21, cell: 3 } });
    // A low shed under a crooked roof. Smoke escapes along the ridge.
    const charred = { ...timber, tint: 0x4c3035, cell: 3 };
    for (const [x, h, end] of [[-11.52, 6.5, 2.6], [11.52, 7.7, 3.2]]) {
      m.quad([x, h, -13.6], [x, h, 13.6], [end, 10.2, 13.6], [end, 10.2, -13.6], { ...boards, tint: 0x75463b, double: true });
      for (const z of [-12, -6.5, -1, 4.5, 10.5]) {
        beam(m, [x, h - 0.16, z], [end, 10, z], 0.4, 0.54, charred);
        beam(m, [x, h - 2.1, z], [x * 0.72, h + 0.49, z], 0.38, 0.46, charred);
      }
    }
    beam(m, [2.9, 10.1, -13.6], [2.9, 10.1, 13.6], 0.89, 0.55, charred);
    onWall(m, r, 'e', () => {
      for (const x of [-9, -3, 3]) {
        m.box(x, 4.4, 0.12, 4.6, 1.17, 0.13, deco({ tint: 0xffc285, glow: 0.95 }));
        for (const y of [4.32, 5, 5.64]) m.box(x, y, 0.25, 4.93, 0.16, 0.28, charred);
        m.lamp(x, 5, 1, 0xffb778, 9, 1.65);
      }
    });
    r.mist(0, 0, 0, 26, 18, 30, 0x966259, 0.0065);
    r.mark('spawn.ha-6', 0.3, 0.02, 11.66, 3.09);
    for (const d of Object.values(r.doors)) {
      m.at(...d.at, d.yaw, () => {
        m.box(0, d.high + 0.18, 0.86, d.wide + 1.5, 0.38, 0.66, charred);
        for (const s of [-1, 1]) {
          const x = s * (d.wide / 2 + 0.25);
          m.box(x, 0, 0.76, 0.43, d.high, 0.41, deco(charred), 'tb');
          m.box(x, 0, 0.77, 0.52, 0.36, 0.48, deco({ tex: 'iron', tint: 0x61413b }), 'b');
        }
        m.lamp(0, d.high - 0.5, 1.42, 0xffbd70, 7, 1.65);
      });
    }
    // The bench it stands on, mended, with its ticket.
    const char = { ...timber, tint: 0x815044 };
    for (const x of [-4.8, 1.6]) {
      for (const z of [0.88, 2.32]) m.box(x, 0, z, 0.32, 0.86, 0.32, char, 'tb');
      m.box(x, 0.31, 1.6, 0.19, 0.16, 1.42, char);
    }
    m.box(-1.6, 0.85, 1.6, 7, 0.15, 2, char, '', { ...boards, glow: 0.54 });
    // Bell impressions from a great casting down to the hat fitting.
    for (let i = 0; i < 5; i++) {
      const x = -4.32 + i * 0.92, s = 0.84 - 0.14 * i;
      turned(m, x, 1.01, 0.91, [[0, s * 0.48], [s * 0.21, s * 0.51], [s * 0.29, s * 0.42]], 10,
        deco({ tex: 'bellmetal', tint: 0xf1b672, glow: 0.45 }), { cap: deco({ tint: 0x372332 }) });
    }
    spot(r, 'bell', -1.6, 1.05, 1.6);
    r.mark('ticket', 0.6, 1.05, 1.4);
    // Moulds in the sand, and the crane that lifts what comes out of it.
    for (const [x, z, h] of [[-8.6, 3.4, 2], [-8.8, 8.6, 2.8]]) {
      m.box(x, 0, z, 4.4, 0.9, 4.2, plaster, 'b', { tex: 'greyfelt', tint: 0xc09a6a, solid: 'earth' });
      k.bell(m, x, 0.9 + h * 0.95, z, h, { solid: true, tint: 0xb98f5c });
    }
    beam(m, [-11.4, 13, 6], [11.4, 13, 6], 0.6, 0.7, timber);
    k.bell(m, 3.6, 9.8, 6, 2.6, { solid: true, yoke: 3, rod: 3 });
    m.box(3.6, 12.9, 6, 0.9, 1, 1.1, deco({ tex: 'iron', tint: 0x6a5c50 }));
    const line = deco({ tex: 'twist', tint: k.hue.string });
    tube(m, [[3.9, 13, 6.45], [4.6, 6, 7], [5.6, 1.6, 8.6], [5.8, 0.06, 8.2],
      ...Array.from({ length: 26 }, (_, i): P => {
        const a = (i + 1) * 0.49, radius = 0.62 - (i + 1) * 0.018;
        return [5.8 + radius * Math.sin(a), 0.054, 7.58 + radius * Math.cos(a)];
      })], 0.05, line, { n: 5 });
    // The furnace, banked.
    const firebrick = { ...plaster, tint: 0xa35442, glow: 0.33, double: true };
    m.box(10.04, 0, 4.94, 3.34, 4.13, 3.4, firebrick, 'b');
    turned(m, 10.04, 4.13, 4.94, [[0, 1.68], [0.5, 1.75], [2.5, 1.1], [11.27, 0.94]], 10, firebrick);
    for (const [y, radius] of [[4.46, 1.83], [6.72, 1.15], [10.28, 1.09], [14.6, 1.01]])
      turned(m, 10.04, y, 4.94, [[0, radius], [0.19, radius]], 10, deco({ tex: 'iron', tint: 0x584447 }), { caps: false });
    const iron = deco({ tex: 'iron', tint: 0x6a5c50 });
    m.at(10.04, 0.7, 3.22, Math.PI, () => {
      m.poly([[-1.1, 0, 0], [1.1, 0, 0], [1.1, 1.3, 0], [0.6, 2, 0], [-0.6, 2, 0], [-1.1, 1.3, 0]], { tint: 0xf5943e, glow: 0.9, solid: false });
      for (const e of [-0.7, 0, 0.7]) m.bar([e, 0, 0.08], [e, 1.7, 0.08], 0.06, iron, 4);
      for (const e of [-1, 1]) m.box(e * 1.3, -0.2, 0.05, 0.36, 1.8, 0.36, iron);
      m.box(0, 2, 0.05, 2.4, 0.3, 0.4, iron);
    });
    for (const y of [1.4, 3.8]) m.box(10.04, y, 4.94, 3.44, 0.16, 3.51, iron, 'tb');
    m.lamp(10.04, 1.8, 2.1, 0xff872f, 14, 3.1);
    // Keep the iron footings. The pour skirts the stools, turns in
    // two round wells, and drains into the sand under the bell.
    for (const [x, z, yaw, len] of [[10.04, 1.63, 0, 3.26], [8.22, -0.22, Math.PI / 2, 4.2], [6.4, -1.26, 0, 1.53]]) {
      m.at(x, 0, z, yaw, () => m.box(0, 0, 0, 0.55, 0.078, len, iron, 'b'));
    }
    const melt = deco({ tint: 0xff742a, glow: 1 });
    for (const [x, z, yaw, len] of [[10.91, 1.52, 0, 3.48], [8.655, -0.22, Math.PI / 2, 4.51], [6.4, -1.41, 0, 2.38]]) {
      m.at(x, 0, z, yaw, () => {
        m.box(0, 0.009, 0, 0.33, 0.091, len, melt, 'b');
        for (const s of [-1, 1]) m.box(s * 0.2, 0, 0, 0.13, 0.16, len - 0.4, iron, 'b');
      });
    }
    for (const x of [6.4, 10.91]) turned(m, x, 0.006, -0.22, [[0, 0.37], [0.16, 0.39], [0.17, 0.3]], 10, iron, { cap: melt });
    turned(m, 6.4, 0.014, -2.68, [[0, 0.54], [0.11, 0.48], [0.21, 0.37], [0.18, 0.28]], 11,
      deco({ tex: 'iron', tint: 0x613f35 }), { cap: melt });
    m.box(10.91, 0.02, 3.21, 0.81, 0.44, 0.35, iron);
    m.box(10.91, 0.03, 3.02, 0.35, 0.25, 0.06, melt);
    for (const z of [0.2, 2.7]) m.lamp(10.04, 0.36, z, 0xff6622, 5.4, 2.3);
    common.clutter(m, 5.2, 0, 11.6, 0.2, ['bucket', 'crate', 'sack', 'sack'], { n: 4, wide: 2.4 });
    // Boards for turning the shape of a bell out of clay: one a note, with its colour on.
    for (const [i, tint] of NOTE.entries()) {
      const s = 3.6 - i * 0.45,
        z = [-6.2, -1.9, 1.85, 5.05, 7.7][i],
        half: [number, number][] = [[0, 0], [0.5, 0], [0.44, 0.14], [0.33, 0.4], [0.28, 0.72], [0.2, 0.86], [0, 0.9]];
      m.at(-11.75, 4.4, z, Math.PI / 2, () => {
        m.poly([[-0.62 * s, -0.1, 0], [0.62 * s, -0.1, 0], [0.62 * s, 1.05 * s, 0], [-0.62 * s, 1.05 * s, 0]], deco({ ...timber, uv: 3 }));
        m.poly([...half.map(([a, b]): P => [a * s, b * s, 0.03]), ...half.slice(1, -1).reverse().map(([a, b]): P => [-a * s, b * s, 0.03])], deco({ tex: 'greyfelt', tint: 0x5a5250 }));
        m.box(0, -0.42, 0.06, 0.9, 0.24, 0.1, deco({ tex: 'greyfelt', tint }));
      });
    }
    // Its five finished ones, to be tried. There is a string for each to hang from, and a rail for the strings.
    beam(m, [-9.6, 4.3, -13.1], [-1.4, 4.3, -13.1], 0.24, 0.3, timber);
    for (const x of [-9.8, -1.2]) m.box(x, 0, -13.1, 0.4, 4.6, 0.5, { ...timber, cell: 3 }, 'b');
    for (let i = 0; i < 5; i++) r.mark('five', -8.8 + i * 1.65, 4.2, -13);
    // Half a bell, and how one gets at the inside of it.
    k.bell(m, 6.6, 5.1, -4.4, 4.6, { solid: true, tint: 0xb98f5c });
    for (const s of [-1, 1]) m.box(6.6 + s * 1.5, 0, -4.4, 0.5, 0.5, 4.6, { ...timber, cell: 3 }, 'b');
    beam(m, [2.7, 0.1, -4.4], [4.9, 5.3, -4.4], 0.8, 0.14, { ...timber, cell: 3 });
    for (let i = 1; i < 8; i++) m.box(2.72 + i * 0.27, 0.1 + i * 0.64, -4.4, 0.24, 0.1, 1, deco(timber));
    // A mould has been lifted away in two halves. Dust left in the
    // floor joint runs out from under the bronze. The running boards
    // stop at the cut, and the casting rests on the original two chocks.
    const sand = deco({ tex: 'greyfelt', tint: 0xe8af69, glow: 0.4, double: true });
    for (const [cx, cz, radius] of [[6.6, -4.4, 3.42], [-8.66, 6.12, 4.07]]) {
      const p = (j: number, s: number): P => {
        const a = j * Math.PI / 20, distance = s * radius * (1 + 0.067 * Math.sin(7 * a) - 0.04 * Math.cos(13 * a));
        return [cx + distance * Math.sin(a) * (cx < 0 ? 0.61 : 1), 0.012, cz + distance * Math.cos(a)];
      };
      for (let j = 0; j < 40; j++) m.tri([cx, 0.012, cz], p(j, 1), p(j + 1, 1), sand);
    }
    const bronze = deco({ tex: 'bellmetal', tint: 0xffb563, glow: 0.52 });
    for (const [y, radius] of [[0.76, 2.34], [0.99, 2.17], [3.4, 1.355]]) {
      turned(m, 6.6, y, -4.4, [[-0.04, radius - 0.17], [0, radius], [0.08, radius - 0.06], [0.11, radius - 0.19]], 16, bronze, { caps: false });
    }
    for (const x of [4.2, 9]) {
      m.box(x, 0, -4.4, 0.35, 0.42, 6.34, char, 'b');
      for (const z of [-7.18, -1.62]) m.box(x, 0, z, 0.4, 0.45, 0.23, iron, 'b');
    }
    for (const s of [-1, 1]) {
      const x = 6.6 + s * 1.73;
      m.bar([x, 4.94, -4.4], [x, 15.4, -4.4], 0.078, deco({ tex: 'twist', tint: 0xefd5b3 }), 5);
      m.bar([x, 4.94, -4.4], [6.6 + s * 0.51, 4.84, -4.4], 0.18, iron, 6);
    }
    m.box(6.6, 4.83, -4.4, 4.18, 0.34, 0.62, char);
    m.lamp(6.1, 2, -1.55, 0xff9748, 7, 2.9);
    // Wool: sacks of it, by the way down to where it goes.
    common.clutter(m, 7.6, 0, -12.2, 0, ['sack', 'sack', 'sack', 'sack', 'basket'], { n: 5, wide: 3, tint: 0xcfc4b0 });
    // Drawings, on the wall over the bench, of every hat it ever hung in.
    const q = chance(m, 0, 0, 0, 9);
    for (const [x, z, yaw] of [[-3.9, 1.2, 0.2], [-2.8, 2.1, -0.4], [1.2, 2.1, 0.5]]) sheet(m, x, 1.02, z, yaw, 1.1);
    for (let i = 0; i < 6; i++) turned(m, -4.4 + i * 0.36, 1.02, 0.9 + q() * 0.2, [[0, 0.06], [0.12, 0.05], [0.14, 0.02], [0.4 + i * 0.07, 0.018]], 5, deco({ tex: i % 2 ? 'iron' : 'washedoak', tint: 0x9a8a70 }));
    k.nook(m, r, 9.4, 0, 2.4, 'stools', { s: 2.6 });
    lampHung(m, r, -1.6, 9.15, 1.6, 5.9, { reach: 10, power: 3.2, size: 2.1 });
    lampHung(m, r, -6.2, 8.2, 6, 4.8, { reach: 12, power: 1.9, size: 1.5 });
  },

  updraft(m, r) {
    // A square pipe of an organ, wood, banded with bell metal. The slot it speaks through is in the east, with the whole valley outside it.
    const pipe = { tex: 'washedoak', tint: 0x425283, glow: 0.19, solid: 'wood', cell: 4 } as const;
    r.mist(0, 0, 0, 25, 72, 25, 0x9ab9ed, 0.009);
    base(m, r, { ...plate, cell: 2 });
    side(m, r, 'n', { coat: pipe, posts: false, rails: [] });
    // Its ears, high up, where the sun gets in.
    for (const s of ['s', 'w'] as const) side(m, r, s, { coat: pipe, posts: false, rails: [], wins: [-5, 5].map((at) => ({ at, y: 48, w: 5, h: 18, power: 0.7 })) });
    side(m, r, 'e', { coat: pipe, posts: false, rails: [], wins: [{ at: 0, y: 3, w: 12, h: 6.5, power: 1.4 }, ...[-6, 6].map((at) => ({ at, y: 24, w: 2, h: 9, power: 0.5 })), { at: 0, y: 44, w: 2.6, h: 10, power: 0.6 }] });
    // The bellows fold in the corners. Their fixed edges meet these
    // uprights. The sleeves all hinge on the brass of the same ribs.
    const edge = deco({ tex: 'bellmetal', tint: 0xbcdafa, glow: 0.65 });
    const welt = deco({ tex: 'iron', tint: 0x7991ac, glow: 0.48 });
    const corners = new Map<number, number>();
    for (const [i, y] of [5, 11, 17, 27, 37, 43, 55, 61].entries()) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        if ((y === 5 && a < 0 && b < 0) || (b < 0 && (y === 27 || (a < 0 && y === 37)))) continue;
        const start: P = [11.46 * a, y, 4.4 * b], end: P = [4.4 * a, y, 11.46 * b];
        const last = corners.get(2 * a + b), foot = y === 5 ? 0 : y - 6;
        corners.set(2 * a + b, y);
        r.mark('fold', ...start);
        for (const p of [start, end]) {
          const [x, h, z] = p;
          m.box(x, h - 0.61, z, 0.84, 1.22, 0.86, edge);
          m.box(x * 0.985, foot, z * 0.985, 0.39, h - foot, 0.4, welt, 'tb');
        }
        const rail = Array.from({ length: 9 }, (_, j): P => {
          const t = j * Math.PI / 16;
          return [a * (4.4 + 7.06 * Math.cos(t)), y + 1.25 * Math.sin(2 * t), b * (4.4 + 7.06 * Math.sin(t))];
        });
        tube(m, rail, 0.32, edge, { n: 5, caps: false });
        // At an opening there's no lower rib for this skin to turn round.
        // Crimp it in a separate hoop, or into the sole at floor level.
        if (last !== foot) {
          tube(m, rail.map(([x, h, z]): P => [x, foot ? h - 6 : 0.09, z]), 0.2, welt, { n: 6 });
          for (const [x, , z] of [start, end]) m.box(x, Math.max(0, foot - 0.14), z, 0.62, 0.52, 0.5, edge);
        }
        if (i % 2 || y === 5) {
          const [X, Y, Z] = rail[4];
          turned(m, X, Y - 0.6, Z, [[0, 0.3], [0.57, 0.53], [1.2, 0.27]], 6, deco({ tex: 'bellmetal', tint: 0xfad8a5, glow: 0.66 }));
          r.mark('strip', X, Y, Z);
        }
      }
      m.lamp(0, y + 1.7, 0, 0xbcdaff, 17, 0.58 + i * 0.22);
    }
    // Look down the windpipe. Light comes through the gaps between
    // the radial grating bars and picks out the moving plug.
    const vent = (i: number, d: number, h: number): P => [Math.sin(i * Math.PI / 16) * d, h, Math.cos(i * Math.PI / 16) * d];
    for (let i = 0; i < 32; i++) {
      m.quad(vent(i, 1, 0.016), vent(i, 7, 0.016), vent(i + 1, 7, 0.016), vent(i + 1, 1, 0.016), deco({ tint: 0x25415e, glow: 0.42 }));
      m.quad(vent(i, 1.2, 0.038), vent(i, 6.85, 0.038), vent(i + 0.26, 6.85, 0.038), vent(i + 0.26, 1.2, 0.038), edge);
    }
    for (const radius of [1, 3.6, 7]) tube(m, Array.from({ length: 33 }, (_, j) => vent(j, radius, 0.06)), 0.094, edge, { n: 4, caps: false });
    m.lamp(0, 1.2, 0, 0x89d9ff, 11, 3.1);
    // The lip that splits the breath.
    m.quad([9.4, 8.4, 6.4], [9.4, 8.4, -6.4], [11.4, 13, -6.4], [11.4, 13, 6.4], { ...pipe, tint: 0x7288ad, double: true });
    for (const z of [-5.9, 0, 5.9]) beam(m, [9.4, 8.4, z], [11.45, 2.9, z], 0.27, 0.35, edge);
    // The organ mouth has a return at each end, and a continuous lip.
    for (const z of [-6.4, 6.4]) {
      m.tri([9.4, 8.4, z], [11.4, 13, z], [11.4, 8.4, z], { ...pipe, double: true });
      beam(m, [9.42, 8.4, z], [11.36, 13, z], 0.17, 0.17, edge);
    }
    beam(m, [9.4, 8.4, -6.52], [9.4, 8.4, 6.52], 0.21, 0.32, edge);
    porches(m, r);
    deck(m, -8.4, 6.9, 3.4, 11.4, 22, { open: 's' });
    deck(m, -11.4, -11.4, -4.2, -6.4, 32, { open: 'nw' });
    for (const [x, y, z] of [[-7.6, 22, 11], [2.6, 22, 11]]) beam(m, [x, y - 0.6, 7.2], [x, y - 4, z], 0.3, 0.4, deco(timber));
    beam(m, [-4.6, 31.4, -6.8], [-4.6, 28, -11.2], 0.3, 0.4, deco(timber));
    r.mark('pea', -2.7, 0, 4.4);
    r.mark('breath', 0, 0, 0);
    // The stopper, pulled up and left so: felt round a plug of wood, on two strings.
    lid(m, r, { coat: pipe });
    m.box(0, 63, 0, 17, 3, 17, { ...k.felt, cell: 4 }, 't');
    m.box(0, 66, 0, 17, 0.5, 17, { ...under, cell: 6 }, 'b');
    for (const x of [-5, 5]) trunk(m, x, 0, 66.5, 71.3, 0.35);
    deck(m, 7, -11.4, 11.4, -5.4, 50, { open: 'ne' });
    spot(r, 'ha-lint-2', 9.4, 50.1, -9);
    for (const p of [[-10.9, 16, 3], [-10.9, 26, 5], [10.9, 36, -2]]) {
      m.box(p[0], p[1] - 0.2, p[2], 1, 0.2, 2.2, timber);
      r.mark('perch', p[0], p[1] + 0.05, p[2]);
    }
    // The moving ends are all tethered to an eye, never to empty air.
    // At ha-8 you look square into a blank wall twenty metres away.
    // Hang two telltales just off the lip, in the same air as the pea.
    for (const x of [-4.8, -0.6]) {
      lampHung(m, r, x, 63, 5.9, 38.1, { size: 1.5, reach: 7, power: 1.6 });
      m.bar([x, 25.2, 5.9], [x, 23.94, 5.9], 0.12, edge, 6);
      r.mark('strip', x, 23.94, 5.9);
    }
    m.box(-2.7, 22.018, 7.09, 6.6, 0.028, 0.24, deco({ tex: 'bellmetal', tint: 0xfedfa0, glow: 0.66 }));
    // The corners of it are pinned with long keys, one above another.
    for (const [x, z] of [[-11.3, -11.3], [11.3, -11.3], [-11.3, 11.3], [11.3, 11.3]]) for (let y = 0; y < 60; y += 23.6) m.box(x, y, z, 0.9, 23.3, 0.9, { ...timber, solid: false, cell: 6 }, 'tb');
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
      const y = 28 + i * 2.6;
      turned(m, s * 4.4, y, -11.55, [[0, 0.01], [0.02, 0.34 - i * 0.02], [0.06, 0.34 - i * 0.02]], 9, deco({ tint: 0x3a2f2c }), { turn: 0 });
    }
    // A lime hem on the two landings one can catch on the way up.
    for (const [x, y, z, w] of [[-2.7, 22, 6.89, 9.6], [-7.8, 32, -6.39, 6.4]]) {
      const cloth = deco({ tint: 0xc0ef31, glow: 0.94, double: true });
      for (let i = 0; i < 9; i++) {
        const x0 = x - w * 0.5 + w * i / 9;
        m.tri([x0, y, z], [x0 + w / 9, y, z], [x0 + w / 18, y - 0.9 - 0.2 * (i % 2), z * 0.976], cloth);
      }
      m.lamp(x, y + 1, z, 0xe2efac, 8.5, 2);
    }
    m.lamp(0, 14, 0, k.hue.day, 18, 0.5);
    m.lamp(0, 40, 0, k.hue.day, 20, 0.4);
  },
};
export default shapes;
