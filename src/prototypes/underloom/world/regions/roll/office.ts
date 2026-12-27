/** Mr Snell's Office: where the winding was careless a fold was left, open to the south, and the morning comes into it. */
import type { Shape } from '../../types';
import { c, chance, deco, k, oak, put, shade, spline, tau, tube, type Coat, type P } from './wound';

const PI = Math.PI,
  GREEN = 0xa4c87c,
  LEAF = 0x9cbc7c,
  /** The fold, cut across: up the back over the files, over his head, down to the top of the window. z, y. */
  fold: [z: number, y: number][] = [[-9.2, 0], [-9.36, 2.2], [-9.1, 4.4], [-8.2, 6.5], [-6.2, 8.3], [-3, 9.6], [1, 10.5], [5, 10.7], [8, 10.2], [9.36, 9.3]];

export const office: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const cream: Coat = { tex: 'plain', tint: 0xf4e4c4, solid: 'cloth', foot: 0, cell: 3 },
    wood: Coat = { ...oak, tint: 0xf4cc9c },
    velvet: Coat = { tex: 'felt', tint: GREEN, solid: 'cloth', foot: 0 },
    brass = deco(k.bears.iron),
    plain = (tint: number, glow = 0) => deco({ tex: 'plain', tint, glow });
  r.floor({ ...oak, tint: 0xffe4bc, cell: 3 });
  for (const s of ['e', 'w'] as const) r.wall(s, cream, { reveal: { ...oak, tint: 0xe0bc94 } });
  // One length of cloth, in soft pleats that run with the fold. Towards the window it is thin enough for the day to come through.
  const n = 26,
    at = (i: number, j: number): P => {
      const [z, y] = fold[j],
        deep = (i % 2 ? 0.5 : 0) * (j ? 1 : 0.4) + 0.12 * Math.sin(i * 1.3 + j * 0.5),
        [pz, py] = fold[Math.max(0, j - 1)],
        [qz, qy] = fold[Math.min(fold.length - 1, j + 1)],
        l = Math.hypot(qz - pz, qy - py);
      return [-9.4 + (18.8 * i) / n, y - ((qz - pz) / l) * deep, z + ((qy - py) / l) * deep];
    };
  for (let i = 0; i < n; i++)
    for (let j = 1; j < fold.length; j++)
      m.quad(at(i, j - 1), at(i + 1, j - 1), at(i + 1, j), at(i, j), { ...cream, tint: [0xfff4dc, 0xdcc8a0, 0xf8e8c8, 0xe8d4ac][(i % 2) + (i % 6 > 3 ? 2 : 0)], glow: Math.max(0, j - 4) * 0.045, cell: 99 });
  // Its two ends are gathered the same way, and drawn aside where one comes in and goes out.
  const height = (z: number) => {
    const j = Math.max(1, fold.findIndex(([q], i) => i > 1 && q >= z)),
      [[z0, y0], [z1, y1]] = [fold[j - 1], fold[j]];
    return y0 + ((y1 - y0) * (z - z0)) / (z1 - z0);
  };
  for (const s of [-1, 1]) {
    const q = Object.values(r.doors).find((d) => Math.sign(d.at[0]) === s)!,
      door = q.at[2],
      at2 = (i: number): [x: number, z: number] => [s * (9.36 - (i % 2 ? 0.36 : 0) - 0.05 * Math.sin(i * 2.2)), -8.9 + i * 0.6];
    for (let i = 0; i < 30; i++) {
      const [[xa, za], [xb, zb]] = [at2(i), at2(i + 1)],
        gap = Math.abs((za + zb) / 2 - door),
        foot = gap < 3.55 ? 3.5 : 0,
        q: [P, P, P, P] = [[xa, foot, za], [xb, foot, zb], [xb, height(zb) + 0.2, zb], [xa, height(za) + 0.2, za]];
      m.quad(...(s < 0 ? ([q[1], q[0], q[3], q[2]] as typeof q) : q), { ...cream, solid: false, cell: 5, tint: i % 2 ? 0xdcc8a0 : 0xfcecd0 });
      if (foot) {
        m.quad([s * 9.4, foot, za], [s * 9.4, foot, zb], [xb, foot, zb], [xa, foot, za], { ...cream, double: true, solid: gap < 2 ? 'cloth' : false, tint: 0xc8b088 });
        // The woven doorkeepers are in the lining. Draw the last pleat back to the wall beyond each outstretched hand.
        if (gap + 0.6 >= 3.55) {
          const [x, z] = za < door ? [xa, za] : [xb, zb];
          m.quad([s * 9.4, 0, z], [x, 0, z], [x, foot, z], [s * 9.4, foot, z], { ...cream, double: true, solid: false, tint: 0xe6cda4 });
        }
      }
    }
    tube(m, Array.from({ length: 31 }, (_, i): P => ((q) => [q[0] - s * 0.05, 3.5, q[1]])(at2(i))), 0.07, deco({ ...k.gilt, uv: 0.4 }), { n: 5 });
    // Snell's doorcase, the green of his carpet in the grooves. The fillet returns onto the timber inside the opening.
    const w = q.wide / 2, h = q.high,
      frame = { ...oak, tint: 0x97704f, solid: false as const },
      bead = { ...frame, tint: 0xe6b77c },
      inlay = { ...frame, tint: 0x628268 };
    m.at(s * 9.4, 0, door, q.yaw, () => {
      for (const sign of [-1, 1]) {
        const x = sign * (w + 0.115);
        m.box(x, 0, 0.105, 0.23, h, 0.24, frame, 'ntb');
        m.box(x, 0.21, 0.229, 0.09, h - 0.26, 0.03, inlay, 'n');
        m.box(sign * (w + 0.025), 0, 0.06, 0.067, h, 0.39, bead, 'tb');
        m.box(x, 0, 0.135, 0.32, 0.24, 0.295, frame, 'bn');
        m.box(x, h - 0.13, 0.13, 0.32, 0.13, 0.31, bead, 'nt');
      }
      m.box(0, h, 0.115, q.wide + 0.6, 0.28, 0.26, frame, 'n');
      m.box(0, h + 0.045, 0.25, q.wide + 0.46, 0.17, 0.03, inlay, 'n');
      m.box(0, h + 0.28, 0.17, q.wide + 0.74, 0.09, 0.36, bead, 'n');
      m.box(0, 0, 0.04, q.wide + 0.02, 0.042, 0.34, frame, 'b');
    });
  }
  // The window: the only pane in the Roll, and the first of the Downs outside it.
  for (const s of [-1, 1]) m.box(s * 7.5, 0, 9.7, 5, 12, 0.6, cream);
  (m.box(0, 0, 9.55, 10, 0.8, 0.9, { ...wood, cell: 3 }), m.box(0, 9.1, 9.7, 10, 2.9, 0.6, cream));
  for (const x of [-2.5, 0, 2.5]) m.box(x, 0.8, 9.7, 0.14, 8.3, 0.16, deco(wood));
  for (const y of [3.4, 6.2]) m.box(0, y, 9.7, 10, 0.14, 0.13, deco(wood));
  m.clip(0, 0.8, 9.8, 10, 8.3, 0.2, 'glass');
  // Curtains, tied back.
  tube(m, [[-6, 9.35, 8.9], [6, 9.35, 8.9]], 0.09, brass, { n: 6 });
  for (const s of [-1, 1]) {
    const w = (v: number) => (v < 0.32 ? 0.75 + (0.32 - v) * 1.5 : 0.75 + ((v - 0.32) / 0.68) ** 1.6 * 2.1),
      p = (i: number, j: number): P => [s * (5.9 - (w(j / 7) * i) / 6), 0.15 + (j / 7) * 9.1, 8.9 + (i % 2 ? 0.2 : -0.1)];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) m.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), { ...velvet, solid: false, double: true, cell: 99, tint: shade(GREEN, i % 2 ? 0.86 : 1.06) });
    tube(m, [[s * 6, 3.05, 8.7], [s * 5.5, 2.95, 8.55], [s * 5.05, 3.1, 8.75]], 0.09, deco({ ...k.gilt, uv: 0.4 }), { n: 5 });
  }
  // The morning, on the boards and up over the carpet.
  for (const x of [-3.75, -1.25, 1.25, 3.75]) for (const [z0, z1] of [[1.2, 3.5], [3.9, 6.3]]) m.quad([x - 1.9, 0.05, z1], [x + 0.3, 0.05, z1], [x - 0.3, 0.05, z0], [x - 2.5, 0.05, z0], plain(0xfff0cc, 0.5));

  // His carpet.
  m.quad([-6.4, 0.02, 1], [7.4, 0.02, 1], [7.4, 0.02, -6.6], [-6.4, 0.02, -6.6], { ...velvet, solid: false, cell: 2 });
  const band = deco({ ...k.cloth, tint: 0xfff0d0 });
  for (const [z0, z1] of [[0.72, 0.5], [-6.1, -6.32]]) m.quad([-6.12, 0.036, z0], [7.12, 0.036, z0], [7.12, 0.036, z1], [-6.12, 0.036, z1], band);
  for (const [a, b] of [[-6.12, -5.9], [6.9, 7.12]]) m.quad([a, 0.036, 0.5], [b, 0.036, 0.5], [b, 0.036, -6.1], [a, 0.036, -6.1], band);
  for (const [a, b] of [[-6.75, -6.4], [7.4, 7.75]]) for (let i = 0; i < 12; i++) m.quad([a, 0.02, 0.9 - i * 0.62], [b, 0.02, 0.9 - i * 0.62], [b, 0.02, 0.5 - i * 0.62], [a, 0.02, 0.5 - i * 0.62], band);

  // Desk and chairs, made to his measure.
  const [X, Z, H] = [1.4, -2.6, 1.5],
    leg = (x: number, z: number, h: number, q = 0.13) => m.lathe(x, 0, z, [[0, q * 0.6], [h * 0.12, q], [h * 0.3, q * 0.55], [h * 0.72, q * 0.8], [h, q * 1.1]], 7, wood, false);
  m.box(X, H, Z, 2.5, 0.16, 5.4, wood);
  m.box(X, H - 0.34, Z, 2.2, 0.34, 5, { ...wood, tint: 0xd8ac7c }, 't');
  for (const x of [0.4, 2.4]) for (const z of [-4.9, -0.3]) leg(x, z, H - 0.2, 0.16);
  m.quad([X - 1, H + 0.176, Z + 1.3], [X + 1, H + 0.176, Z + 1.3], [X + 1, H + 0.176, Z - 1.3], [X - 1, H + 0.176, Z - 1.3], deco(velvet));
  const chair = (x: number, z: number, yaw: number, w: number, h: number, back: number) =>
    m.at(x, 0, z, yaw, () => {
      // Its front is south, in here.
      m.box(0, h - 0.18, 0, w, 0.18, w, wood);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) leg(a * (w / 2 - 0.1), b * (w / 2 - 0.1), h - 0.16, 0.1);
      tube(m, spline([[-w / 2 + 0.06, h, -w / 2 + 0.08], [-w / 2, h + back * 0.7, -w / 2 - 0.08], [0, h + back, -w / 2 - 0.16], [w / 2, h + back * 0.7, -w / 2 - 0.08], [w / 2 - 0.06, h, -w / 2 + 0.08]], 12), 0.07, deco(wood), { n: 6 });
      for (const i of [-2, -1, 0, 1, 2]) m.bar([i * w * 0.15, h, -w / 2 + 0.1], [i * w * 0.17, h + back * (0.97 - Math.abs(i) * 0.05), -w / 2 - 0.13], 0.035, deco(wood), 5);
      m.box(0, h, 0.02, w - 0.16, 0.09, w - 0.2, deco(velvet), 'b');
    });
  chair(4.4, Z, -PI / 2, 1.5, 0.95, 2.1);
  m.clip(5.15, 0.95, Z, 0.2, 1.7, 1.4, 'wood');
  // The visitor's, a little to one side, so that he is the first thing you see.
  chair(-2.4, -0.9, PI / 2, 1.3, 0.72, 1.3);
  k.cushion(m, -2.35, 0.78, -0.9, 1, { h: 0.2, tint: 0xfff0d0 });
  // On it: a lamp nobody needs at this hour, your file, which is open, and tea for two.
  const y = H + 0.16,
    china = plain(0xf4ecdc);
  m.lathe(1.9, y, -4.5, [[0, 0.24], [0.05, 0.22], [0.1, 0.05], [0.7, 0.04]], 8, brass, false);
  m.lathe(1.9, y + 0.62, -4.5, [[0, 0.44], [0.08, 0.42], [0.36, 0.14], [0.38, 0]], 10, plain(LEAF, 0.45));
  m.lamp(1.7, y + 0.5, -4.3, 0xfff0b8, 5, 0.9);
  m.at(1.6, y + 0.03, -2.5, 0.12, () => {
    for (const s of [-1, 1]) {
      m.box(0, 0, s * 0.42, 1.1, 0.03, 0.8, plain(0xc89c64), 'b');
      m.quad([-0.5, 0.05, s * 0.42 + 0.36], [0.5, 0.05, s * 0.42 + 0.36], [0.5, 0.05, s * 0.42 - 0.36], [-0.5, 0.05, s * 0.42 - 0.36], plain(0xfffaf0, 0.12));
    }
  });
  for (const [x, z] of [[0.6, -1.2], [2.2, -1.7]]) {
    m.lathe(x, y, z, [[0, 0.1], [0.02, 0.24], [0.04, 0.24]], 9, china, false);
    m.lathe(x, y + 0.04, z, [[0, 0.08], [0.1, 0.16], [0.2, 0.18]], 9, { ...china, double: true }, false);
    m.poly(Array.from({ length: 8 }, (_, i): P => [x + Math.cos((i / 8) * tau) * 0.16, y + 0.2, z - Math.sin((i / 8) * tau) * 0.16]), plain(0x9c5a34));
  }
  for (let i = 0; i < 6; i++) m.at(0.75 + (i % 2) * 0.06, y + i * 0.13, -4.5, (i - 2) * 0.05, () => m.box(0, 0, 0, 0.9, 0.12, 0.7, { ...deco({ tex: 'cloth', tint: [0x9c5a48, 0x7c9468, 0xb09468, 0x6c7446][i % 4] }), solid: 'cloth' }, 'b'));

  // A coat-stand, for the one coat.
  m.lathe(7.4, 0, -5.4, [[0, 0.5], [0.1, 0.46], [0.16, 0.1], [3.1, 0.07], [3.2, 0.13], [3.3, 0.02]], 8, deco(wood), false);
  m.clip(7.4, 0, -5.4, 0.3, 4.6, 0.3, 'wood');
  for (let i = 0; i < 4; i++) m.bar([7.4, 2.7, -5.4], [7.4 + Math.sin(i * 1.57 + 0.5) * 0.5, 3.05, -5.4 + Math.cos(i * 1.57 + 0.5) * 0.5], 0.04, deco(wood), 5);
  // The kettle, on a small green stove by the window.
  const enamel = plain(0x6c8c64),
    tin = plain(0xd8e0d4);
  m.lathe(7.2, 0, 3.6, [[0, 0.5], [0.16, 0.42], [0.22, 0.6], [1.02, 0.6], [1.1, 0.7], [1.18, 0.7], [1.2, 0]], 14, { ...enamel, solid: 'metal' }, false);
  for (const h of [0.3, 0.92]) m.lathe(7.2, h, 3.6, [[0, 0.62], [0.06, 0.62]], 14, brass, false);
  m.box(6.58, 0.44, 3.6, 0.06, 0.36, 0.5, plain(0xff9a4c, 0.8));
  m.lathe(7.2, 1.2, 3.6, [[0, 0.28], [0.1, 0.38], [0.28, 0.37], [0.44, 0.2], [0.48, 0.12], [0.56, 0.05], [0.6, 0]], 12, tin, false);
  tube(m, spline([[6.86, 1.4, 3.6], [6.6, 1.5, 3.6], [6.5, 1.72, 3.6]], 5), (t) => 0.09 - t * 0.04, tin, { n: 7 });
  tube(m, spline([[7.2, 1.62, 3.3], [7.2, 1.98, 3.42], [7.2, 1.98, 3.78], [7.2, 1.62, 3.9]], 7), 0.035, deco(wood), { n: 5 });
  m.lamp(6.2, 1.2, 3.6, 0xff9a4c, 5, 1);
  m.bar([7.5, 1.1, 4], [7.5, 10.9, 4], 0.14, { ...enamel, solid: 'metal' }, 8);
  // Ferns: something in here grows.
  const fern = (x: number, y0: number, z: number, s: number) => {
    const q = chance(m, x, y0, z, 12);
    m.lathe(x, y0, z, [[0, 0.24 * s], [0.4 * s, 0.34 * s], [0.44 * s, 0.38 * s], [0.45 * s, 0]], 9, { ...brass, solid: s > 1 ? 'metal' : false }, false);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * tau * 2 + q(),
        l = s * (0.7 + q() * 0.6),
        up = s * (0.5 + q() * 0.8),
        on = (t: number, w: number): P => [x + Math.sin(a) * l * t + Math.cos(a) * w, y0 + 0.44 * s + up * Math.sin(t * 2.3), z + Math.cos(a) * l * t - Math.sin(a) * w],
        leaf = deco({ tex: 'plain', tint: [0x8cb464, 0x6c9850, 0xa8c878][i % 3], double: true, glow: 0.06 });
      (m.quad(on(0, -0.03 * s), on(0, 0.03 * s), on(0.55, 0.15 * s), on(0.55, -0.15 * s), leaf), m.tri(on(0.55, -0.15 * s), on(0.55, 0.15 * s), on(1.1, 0), leaf));
    }
  };
  (fern(-4, 0.8, 9.15, 0.75), fern(3.4, 0.8, 9.15, 0.65), fern(-8, 0, 2.2, 1.5));

  // Files, by cloth, as high as he can reach; and one place with nothing in it but a label.
  const q = chance(m, 6, 1, 6, 5),
    [x0, x1] = [-7.4, 5.2],
    mid = (x0 + x1) / 2;
  for (let i = 0; i < 4; i++) {
    const sy = 0.24 + i * 1.12;
    m.box(mid, sy - 0.12, -8.3, x1 - x0, 0.12, 0.9, { ...wood, cell: 3 }, 'n');
    for (let x = x0 + 0.14; x < x1 - 0.4; ) {
      const w = 0.2 + q() * 0.26,
        gap = i === 2 && x > -2.8 && x < -0.6;
      if (!gap && q() < 0.93) m.box(x + w / 2, sy, -8.4 + q() * 0.08, w - 0.03, 0.66 + q() * 0.26, 0.6, deco({ tex: 'cloth', tint: [0xa86450, 0x7c9468, 0xd8c08c, 0x6c7c46, 0x9c7c84, 0xe8dcbc][Math.floor(q() * 6)] }), 'bn');
      x += w;
    }
  }
  m.box(mid, 4.6, -8.3, x1 - x0 + 0.4, 0.14, 1.06, { ...wood, cell: 3 });
  for (const x of [x0 - 0.07, -3.2, 1, x1 + 0.07]) m.box(x, 0, -8.3, 0.14, 4.6, 0.94, { ...wood, cell: 3 }, 'tb');
  m.box(-1.7, 2.3, -7.84, 0.5, 0.2, 0.04, plain(0xfff6dc));

  r.mark('snell', 4.4, 0.95, Z, -PI / 2);
  r.mark('bed', -6.4, 0, 6.4, PI);
  // By the lamp, and not between him and whoever he gets up for.
  put(r, 'ro-page-office', 0.95, y + 0.02, -3.85);
  c.lamp(m, r, -9.35, 4.6, -0.6, { kind: 'wall', yaw: PI / 2, color: 0xffe2a8, reach: 9, power: 1.2, size: 1.2 });
  // The day, a second time: thrown back by the cloth over his head.
  m.lamp(0, 6.4, 4, 0xfff2d8, 18, 2.4);
  m.lamp(-3, 4.6, -3.6, 0xfff0d0, 13, 1.7);
  m.zone('shelter', 0, 0, 0, 19, 11, 19);
};
