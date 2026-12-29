/**
 * Mother's Larder: a jewel case, buttoned satin inside, and its lid doesn't quite shut any more. By the line of day under that one sees what she
 * has kept: everything the children would not eat, put by in order of size. In the middle, like a crown, a tomato full of pins.
 */
import type { Shape } from '../../types';
import { blend, drapes, puff, skin, steps, WOOL } from './coats';
import { deco, k, land, mix, outdoors, post, shade, smooth, spline, tau, tube, type Coat, type Mason, type P } from './wood';

const IVORY = 0xfff0d8,
  BLUSH = 0xe8b0a4,
  WINE = 0xc87088,
  TOMATO = 0xff4a4e,
  GOLD = 0xf0b49c;
/** A diamond of the quilting, how high the case is, and how high the lid stands over it at the back and at the front. */
const Q = 2.5,
  RIM = 10.4,
  lidAt = (z: number) => mix(RIM + 0.5, 15.1, (z + 11.4) / 22.8);

/** A ring as big as a door, its stone up, stuck in its roll. */
function ring(m: Mason, x: number, y: number, z: number, R: number, yaw: number, gem: number) {
  m.at(x, y, z, yaw, () => {
    tube(m, Array.from({ length: 19 }, (_, i): P => [Math.sin((i / 18) * tau) * R, R * 0.8 + Math.cos((i / 18) * tau) * R, 0]), (t) => R * (0.09 + 0.05 * Math.cos(t * tau) ** 2), { tint: GOLD, solid: 'glass', cell: 99, glow: 0.12 }, { n: 6, caps: false });
    m.lathe(0, R * 1.76, 0, [[0, R * 0.12], [R * 0.16, R * 0.36], [R * 0.3, R * 0.34], [R * 0.42, R * 0.2], [R * 0.43, 0.01]], 7, deco({ tint: gem, glow: 0.3 }));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4 + 0.125) * tau;
      m.bar([Math.sin(a) * R * 0.16, R * 1.74, Math.cos(a) * R * 0.16], [Math.sin(a) * R * 0.34, R * 2.12, Math.cos(a) * R * 0.34], R * 0.035, deco({ tint: GOLD, glow: 0.12 }), 4);
    }
  });
}

/** Sewn in eight, stuffed with sawdust and stuck full of pins. */
function tomato(m: Mason, x: number, z: number, R: number) {
  const H = R * 1.75,
    at = (a: number, v: number): P => {
      const b = mix(0.2, 1, v) * Math.PI,
        s = Math.max(0, Math.sin(b)) ** 0.8,
        // Drawn in where the threads go, and at the top, where they are all tied.
        lobe = 1 - 0.09 * (1 - Math.abs(Math.sin(a * 4))) ** 2.4;
      return [x + Math.sin(a) * R * s * lobe, 0.42 + H * (0.5 - 0.5 * Math.cos(b)) - H * 0.095 - 0.3 * R * smooth(0.55, 0, s), z + Math.cos(a) * R * s * lobe];
    };
  skin(m, at, steps(0, tau, tau / 48), steps(0, 0.985, 0.985 / 10), { tex: WOOL, solid: 'cloth', cell: 99 }, {
    feel: 0.02,
    uv: (a, v) => [a * 1.27, v * 1.6],
    tint: (a, v) => shade(blend(0xe0303c, TOMATO, smooth(0, 0.5, v)), 0.72 + 0.36 * Math.abs(Math.sin(a * 4)) ** 0.5),
    glow: (_a, v) => 0.26 + 0.14 * v,
  });
  // The thread it was drawn in with, and its leaves of green felt.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau;
    tube(m, steps(0.02, 0.97, 0.085).map((v): P => { const p = at(a, v); return [p[0] + Math.sin(a) * 0.03, p[1], p[2] + Math.cos(a) * 0.03]; }), () => 0.045, deco({ tex: 'twist', tint: 0x4c8c5c, uv: 0.8, glow: 0.14 }), { n: 4, caps: false });
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * tau + 0.3,
      leaf = (u: number, v: number): P => {
        // Pointed at both ends, on the shoulder of it, and its tip turned up.
        const w = Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.88)) * 0.36 * R * u,
          q = at(a, 1 - v * 0.4),
          out = 0.06 + 0.5 * smooth(0.6, 1, v) ** 2;
        return [q[0] + Math.sin(a) * out + Math.cos(a) * w, q[1] + 0.12 + 0.2 * smooth(0.6, 1, v) - 0.06 * Math.abs(u), q[2] + Math.cos(a) * out - Math.sin(a) * w];
      };
    skin(m, leaf, [-1, 0, 1], steps(0, 1, 0.2), { tex: WOOL, solid: false, cell: 99, double: true }, { flip: true, feel: 0.02, uv: (u, v) => [u, v * 2], tint: (u) => shade(0x5c9c68, u ? 0.9 : 1.1), glow: () => 0.16 });
  }
  // The crown. A clutch of brass dress pins and three coloured glass
  // heads. Leave clear air above the Weight and on the way back out.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * tau + 0.14 * Math.sin(i * 2.7),
      v = [0.86, 0.72, 0.8][i % 3],
      p = at(a, v),
      lean = [0.42, 0.95, 0.62][i % 3],
      l = R * [1.7, 1.35, 1.5][i % 3],
      e: P = [p[0] + Math.sin(a) * Math.sin(lean) * l, p[1] + Math.cos(lean) * l, p[2] + Math.cos(a) * Math.sin(lean) * l];
    if (e[2] > -6.65 && Math.abs(e[0]) < 1.4) continue;
    if (e[2] < -10.7) {
      e[2] = -10.63 + 0.14 * Math.sin(a);
      e[1] += 0.9 + 0.26 * Math.cos(a * 5);
    }
    m.bar(p, e, 0.046, deco({ tex: 'iron', tint: 0xe8ba76, glow: 0.29 }), 7);
    m.lathe(e[0], e[1] - 0.2, e[2], [[0, 0.05], [0.09, 0.2], [0.24, 0.25], [0.4, 0.16], [0.46, 0.02]], 14, deco({ tint: [0xffb65b, 0x52b6bf, 0xec7a78][i % 3], glow: 0.44 }));
  }
}

export const larder: Shape = (m, r) => {
  outdoors(r);
  const satin: Coat = { tex: WOOL, solid: 'cloth', cell: 99 };
  r.floor({ tex: 'plain', tint: BLUSH, solid: 'cloth', cell: 12 }, { y: -0.06 });
  land(m, r, () => 0.02, {
    step: 1.9,
    uv: 3,
    dry: true,
    coat: () => ({ tex: WOOL, solid: 'cloth', foot: 0 }),
    soft: (x, z) => {
      const on = smooth(9, 1, Math.hypot(x * 0.9 - 0.6, (z + 1) * 0.7));
      return { tint: blend(0x993f5a, 0xffe1ba, 0.19 + 0.81 * on), glow: 0.08 + 0.2 * on };
    },
  });

  /* The case: quilted satin, a gilt rim, and the lid. */
  // Two satins, diamond about, and the seams between them in a third that is nearly the wood of the case.
  const SEAM = 0xa85c6c,
    every2 = (x: number, y: number) => (Math.floor((x + y) / Q) + Math.floor((x - y) / Q)) % 2 !== 0;
  const lit = (y: number) => smooth(1, RIM, y),
    back: Coat = { tex: 'plain', tint: 0x7c4c5c, solid: 'cloth', cell: 12 };
  for (const e of ['n', 's', 'e', 'w'] as const) {
    drapes(m, r, e, { top: RIM, behind: back, tex: WOOL, uv: 3, quilt: Q, deep: 0.62, round: 1, every: Q / 4, rows: Q / 4, tint: (x, y) => blend(SEAM, every2(x, y) ? blend(0xd87888, 0xf0b4a8, 0.3 + 0.5 * lit(y)) : blend(BLUSH, IVORY, 0.55 + 0.45 * lit(y)), smooth(0.1, 0.62, puff(x, y, Q))), glow: (_x, y) => 0.04 + 0.11 * lit(y) });
  }
  tube(m, [[-9.3, RIM, -11.3], [9.3, RIM, -11.3], [9.3, RIM, 11.3], [-9.3, RIM, 11.3], [-9.3, RIM, -11.3]], () => 0.3, { tint: GOLD, solid: false, cell: 99, glow: 0.2 }, { mitre: true, n: 7, caps: false });
  const day = (y: number) => 1.5 - 0.05 * (y - RIM);
  for (const [a, b] of [[[-9.62, 11.62], [-9.62, -11.62]], [[9.62, -11.62], [9.62, 11.62]], [[9.62, 11.62], [-9.62, 11.62]]] as const) m.quad([a[0], RIM - 0.6, a[1]], [b[0], RIM - 0.6, b[1]], [b[0], 15.6, b[1]], [a[0], 15.6, a[1]], { tex: 'plain', solid: 'cloth', cell: 99 }, undefined, { tint: [0xffe0b8, 0xffe0b8, 0xfff4e4, 0xfff4e4], glow: [day(RIM), day(RIM), day(15), day(15)] });
  skin(m, (x, z) => [x, lidAt(z) - 0.75 * puff(x, z, Q) * smooth(9.6, 8.2, Math.abs(x)) * smooth(11.6, 10.4, Math.abs(z)), z], steps(-9.5, 9.5, Q / 4), steps(-11.6, 11.2, Q / 4), satin, { feel: 0.05, uv: (x, z) => [x / 3, z / 3], tint: (x, z) => blend(shade(BLUSH, 0.74 + 0.4 * puff(x, z, Q)), IVORY, smooth(-6, 11, z) * 0.7), glow: (x, z) => 0.05 + 0.3 * smooth(-4, 11, z) * (0.5 + 0.5 * puff(x, z, Q)) });
  tube(m, [[-9.4, lidAt(-11.3), -11.3], [-9.4, lidAt(11.2), 11.2], [9.4, lidAt(11.2), 11.2], [9.4, lidAt(-11.3), -11.3]], () => 0.26, { tint: GOLD, solid: false, cell: 99, glow: 0.2 }, { mitre: true, n: 7 });
  // Two stays that ought to let it down.
  for (const x of [-8.9, 8.9]) m.bar([x, RIM, 1], [x, lidAt(5.4) - 0.2, 5.4], 0.09, deco({ tint: GOLD, glow: 0.14 }), 6);

  /* The crown, and what lies before it. */
  k.button(m, 0, 0, -6, 4.4, { thick: 0.5 });
  // The tomato sits in the fluted base of a gilt thimble.
  m.lathe(0, 0.018, -9, [[0, 1.49], [0.1, 1.56], [0.19, 1.58], [0.23, 1.48], [0.38, 1.57], [0.48, 1.72], [0.55, 1.75], [0.6, 1.62]], 32, { tex: 'iron', tint: 0xffc77c, glow: 0.17, solid: 'metal', uv: 2 });
  tomato(m, 0, -9, 2.2);
  m.lamp(-1.6, 6, -6.3, 0xffddb6, 12, 3.1);
  // The last long loop trails out from a seam.
  tube(m, spline([[-0.04, 3.3, -7.34], [-1.05, 2.1, -7.1], [-1.68, 0.22, -7.34], [-2.22, 0.084, -6.55], [-2.72, 0.076, -5.32], [-1.57, 0.08, -4.08], [0.25, 0.074, -3.33], [1.37, 0.088, -3.85], [0.58, 0.08, -3.54]], 34), 0.047, deco({ tex: 'twist', tint: 0xc62549, glow: 0.18 }), { n: 6 });
  k.lanternPost(m, r, -4.4, 0, -7.4, { kind: 'post', h: 2.6 });
  post(m, r, 5.6, 0, 9.4, { h: 2.8 });

  /* Rolls with rings in them, down the west side; and boxes for the ones that matter. */
  const velvet: Coat = { tex: 'heather', tint: WINE, solid: 'cloth', cell: 3, uv: 2 },
    box = (x: number, z: number, w: number, h: number, d: number, tint: number) => {
      m.box(x, 0.02, z, w, h - 0.02, d, { ...velvet, tint }, 'b');
      // Its edges are worn round and pale.
      const [a, b] = [w / 2 - 0.1, d / 2 - 0.1];
      tube(m, [[x - a, h - 0.13, z - b], [x + a, h - 0.13, z - b], [x + a, h - 0.13, z + b], [x - a, h - 0.13, z + b], [x - a, h - 0.13, z - b]], () => 0.17, { ...velvet, tint: shade(tint, 1.35), solid: false }, { mitre: true, n: 7, caps: false });
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tube(m, [[x + i * a, 0, z + j * b], [x + i * a, h - 0.13, z + j * b]], () => 0.17, { ...velvet, tint: shade(tint, 1.2), solid: false }, { n: 7 });
      for (const y of [h * 0.62, h * 0.7]) tube(m, [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2], [x - w / 2, y, z - d / 2]], () => 0.05, deco({ tint: GOLD, glow: 0.12 }), { mitre: true, n: 4, caps: false });
      m.lathe(x + (x < 0 ? w / 2 : -w / 2), h * 0.56, z, [[0, 0.02], [0.05, 0.16], [0.3, 0.16], [0.36, 0.02]], 8, deco({ tint: GOLD, glow: 0.14 }));
    };
  box(-6, -2, 3, 1.5, 4, WINE);
  box(8, 1.1, 2.5, 1.2, 3.2, 0x98a0d0);
  for (const [x, t] of [[-8.5, 0xf0d0c8], [-7.1, 0xf8dcd0]] as const) tube(m, [[x, 0.42, 1.2], [x, 0.42, 9.6]], () => 0.72, { ...satin, tint: t, glow: 0.12, uv: 2 }, { n: 10 });
  for (const [i, [z, s, gem]] of ([[2.4, 1.15, 0x9cc4c8], [4.7, 0.95, 0xd8b0c4], [6.6, 0.78, 0xc8c890], [8.2, 0.62, 0xb0b4dc]] as const).entries()) ring(m, -7.8, 0.84, z, s, Math.PI / 2 + (i % 2 ? 0.14 : -0.1), gem);
  // A wedding under glass.
  k.bellGlass(m, r, 6.8, 0, 5.4, 3.6, {
    candle: false,
    inside: () => {
      for (const [y, w, h2] of [[0, 1, 0.6], [0.6, 0.7, 0.5], [1.1, 0.42, 0.4]]) m.lathe(0, y, 0, [[0, w], [h2 * 0.86, w], [h2, w * 0.9]], 14, { tint: 0xc4a8a0, solid: false, cell: 99 });
      for (const [x, t] of [[-0.14, 0x2a2a36], [0.14, 0xffffff]]) {
        m.lathe(x, 1.5, 0, [[0, t > 0x800000 ? 0.16 : 0.09], [0.3, 0.07], [0.36, 0.03]], 7, { tint: t, solid: false, cell: 99 });
        m.lathe(x, 1.86, 0, [[0, 0.04], [0.06, 0.075], [0.13, 0.02]], 7, { tint: 0xe8c8a8, solid: false, cell: 99 });
      }
    },
  });
  // The free pearls have rolled away from the broken end. The rest
  // still follow the string as it kinks against the glass.
  const pearls = [[-1.26, 5], [-0.94, 4.46], [0.52, 3.94], [2.85, 5.43], [3.44, 4.71], [3.78, 3.74], [4.38, 2.93], [5.28, 2.6], [6.06, 2.72], [6.75, 2.42], [6.82, 1.74]],
    bead = (i: number): P => [pearls[i][0], 0.04, pearls[i][1]];
  tube(m, spline(pearls.slice(3).map(([x, z], i): P => [x, 0.49 - i * 0.033, z]), 32), 0.036, deco({ tex: 'twist', tint: 0xf2d494 }), { n: 5 });
  for (let i = 0; i < pearls.length; i++) {
    const R = 0.52 - Math.abs(i - 5) * 0.055,
      p = bead(i);
    skin(m, (a, v) => [p[0] + Math.sin(a) * Math.sin(v) * R, 0.02 + R - Math.cos(v) * R, p[2] + Math.cos(a) * Math.sin(v) * R], steps(0, tau, tau / 14), steps(0.01, Math.PI - 0.01, 0.3), { tint: 0xfff4ea, solid: 'glass', cell: 99 }, { feel: 0.05, tint: (_a, v) => blend(0x743754, 0xffe4c8, smooth(0.6, 2.7, v)), glow: (a, v) => 0.08 + 0.2 * smooth(1.6, 2.9, v) + 0.64 * Math.exp(-32 * ((a - 5.4) ** 2 + (v - 2.3) ** 2)) });
  }
  tube(m, spline([[6.82, 0.26, 1.74], [6.2, 0.07, 0.4], [4.2, 0.07, -1.2], [5, 0.07, -3.4], [3.6, 0.07, -3]], 14), () => 0.035, deco({ tex: 'twist', tint: 0xf0e0d4 }), { n: 4 });
  for (const [x, z, s] of [[8.3, 1.9, 0.8], [7.6, 0.8, 0.66], [8.4, 0.1, 0.54]]) m.lathe(x, 1.24, z, [[0, s * 0.62], [s * 0.1, s * 0.66], [s * 0.16, s * 0.58], [s * 1.2, s * 0.44], [s * 1.36, s * 0.24], [s * 1.4, 0.02]], 13, { tint: 0xdfe6f2, solid: 'metal', cell: 99, glow: 0.2 });
  for (const [x, z, s, t] of [[-4.6, -10.2, 2.4, 0xf4dce0], [-6.8, -10.3, 1.8, 0xd8dcf0], [-8.3, -10.3, 1.3, 0xf8ecc8]]) k.button(m, x, s * 0.42, z, s, { tilt: 1.3, yaw: 0, tint: t });

  /* What she put away behind the big dish (index.ts hangs it): a compartment with its own roof, and the sweepings of the whole service in it. */
  const inside = 0x9c5c74,
    wall = (x: number, y: number, z: number, w: number, h: number, d: number) => m.box(x, y, z, w, h, d, { ...velvet, tint: 0xd48ca0 }, 'b');
  wall(4.95, 0, -9, 0.5, 3.9, 4.7);
  wall(5.5, 0, -6.75, 0.8, 3.9, 0.5);
  wall(8.95, 0, -6.75, 1, 3.9, 0.5);
  wall(7.17, 2.95, -6.75, 2.56, 0.95, 0.5);
  m.box(7.1, 3.9, -9, 4.9, 0.35, 5.1, { ...velvet, tint: WINE });
  tube(m, [[4.7, 4.1, -11.4], [4.7, 4.1, -6.42], [9.5, 4.1, -6.42]], () => 0.24, { ...velvet, tint: 0xf0b0b8, solid: false }, { n: 7 });
  m.quad([5.2, 0.03, -11.2], [5.2, 0.03, -6.6], [9.4, 0.03, -6.6], [9.4, 0.03, -11.2], { tex: 'heather', tint: inside, solid: false, cell: 2, uv: 2 });
  // The rail it stands on, and the two hooks over its edge.
  m.box(7.17, 0.02, -6.2, 3.3, 0.1, 0.62, { tint: GOLD, solid: 'glass', cell: 99, glow: 0.14 });
  m.box(7.17, 0.1, -5.96, 3.3, 0.14, 0.12, { tint: GOLD, solid: false, cell: 99, glow: 0.18 });
  for (const s of [-1, 1]) tube(m, [[7.17 + s * 0.62, 3.55, -6.48], [7.17 + s * 0.62, 3.5, -6.02], [7.17 + s * 0.62, 3.05, -5.98]], () => 0.055, deco({ tint: GOLD, glow: 0.2 }), { n: 5 });
  // Swept up, every time, and not a word said.
  for (let i = 0; i < 46; i++) {
    const a = r.rand() * tau,
      d = Math.sqrt(r.rand()) * 1.25,
      s = 0.16 + r.rand() * 0.24,
      y = 0.05 + 0.75 * (1 - d / 1.3) * r.rand() + 0.02,
      p = (b: number, k: number): P => [6.35 + Math.sin(a) * d * 0.8 + Math.sin(b) * s * k, y + Math.cos(b * 2 + a) * s * 0.35, -10.1 + Math.cos(a) * d * 0.7 + Math.cos(b) * s * k];
    m.quad(p(a, 1), p(a + 1.7, 0.8), p(a + 3.1, 1.1), p(a + 4.6, 0.7), { tint: i % 4 ? 0xfaf4e8 : 0x5c80cc, solid: false, double: true, cell: 99, glow: 0.16 });
  }
  m.lathe(6.35, 0.02, -10.1, [[0, 1.15], [0.25, 0.8], [0.5, 0.3], [0.56, 0.01]], 9, { tint: 0xe4d8c4, solid: 'stone', cell: 99, glow: 0.08 });
  m.lamp(7.4, 2.6, -8.6, 0xffb868, 7, 3);
  r.mark('mo-lint-larder', 7.9, 0.8, -9.4);
  r.mark('sweepings', 6.35, 0.7, -10.1);
  r.mark('dish', 7.17, 0.13, -6.22);
  // An egg cup, for the egg that is kept in it.
  m.lathe(-2.9, 0.02, -1.6, [[0, 0.6], [0.07, 0.64], [0.13, 0.36], [0.2, 0.34], [0.3, 0.6], [0.52, 0.88], [0.58, 0.88], [0.56, 0.8], [0.5, 0.76], [0.49, 0.01]], 16, { tint: 0x7494dc, solid: 'glass', cell: 99, glow: 0.12 });

  // What comes in under the lid falls to the back of the case, on her.
  m.lamp(0, 14, 10.4, 0xffe0b4, 34, 3.6);
  m.lamp(3, 5, -3.4, 0xffc8b0, 11, 1.3);
  r.mark('head-weight', 0, 0.7, -6);
  r.mark('mo-page-larder', -5.4, 1.55, -2);
};
