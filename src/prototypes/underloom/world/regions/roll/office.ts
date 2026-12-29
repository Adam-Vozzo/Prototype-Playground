/** Mr Snell's Office: where the winding was careless a fold was left, open to the south, and the morning comes into it. */
import type { Shape, Room } from '../../types';
import { c, chance, deco, k, oak, put, shade, spline, tau, tube, type Coat, type P } from './wound';

const PI = Math.PI,
  GREEN = 0x427966,
  LEAF = 0x147452,
  /** The fold, cut across: up the back over the files, over his head, down to the top of the window. z, y. */
  fold: [z: number, y: number][] = [[-9.2, 0], [-9.36, 2.2], [-9.1, 4.4], [-8.2, 6.5], [-6.2, 8.3], [-3, 9.6], [1, 10.5], [5, 10.7], [8, 10.2], [9.36, 9.3]];

export const office: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const cream: Coat = { tex: 'worsted', tint: 0xf4e4c4, solid: 'cloth', foot: 0, cell: 3 },
    wood: Coat = { ...oak, tex: 'rack', tint: 0xdba36a },
    velvet: Coat = { tex: 'felt', tint: GREEN, solid: 'cloth', foot: 0 },
    brass = deco(k.bears.iron),
    plain = (tint: number, glow = 0) => deco({ tex: 'plain', tint, glow });
  r.floor({ ...oak, tint: 0xe2b786, cell: 1.2 });
  for (const s of ['e', 'w'] as const) r.wall(s, cream, { reveal: { ...oak, tint: 0xe0bc94 } });
  // One length of cloth, in soft pleats that run with the fold. Towards the window it is thin enough for the day to come through.
  const n = 80,
    at = (i: number, j: number): P => {
      const [z, y] = fold[j],
        deep = (0.32 + 0.31 * Math.sin(i * PI / 4 + 0.6 * Math.sin(i * 0.3 + j * 0.5))) * (j ? 1 : 0.4),
        [pz, py] = fold[Math.max(0, j - 1)],
        [qz, qy] = fold[Math.min(fold.length - 1, j + 1)],
        l = Math.hypot(qz - pz, qy - py);
      return [-9.4 + (18.8 * i) / n, y - ((qz - pz) / l) * deep, z + ((qy - py) / l) * deep];
    };
  for (let i = 0; i < n; i++)
    for (let j = 1; j < fold.length; j++)
      m.quad(at(i, j - 1), at(i + 1, j - 1), at(i + 1, j), at(i, j), { ...cream, tint: shade(0xffebc0, 0.93 + 0.07 * Math.sin((i + 0.5) * PI / 4)), glow: Math.max(0, j - 4) * 0.029, cell: 99 });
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
      m.quad(...(s < 0 ? ([q[1], q[0], q[3], q[2]] as typeof q) : q), { ...cream, solid: false, cell: 5, tint: i % 2 ? 0xd7b792 : 0xe4c7a3 });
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
  for (const x of [-2.5, 0, 2.5]) m.box(x, 0.8, 9.7, 0.15, 8.3, 0.24, deco(wood));
  for (const y of [3.4, 6.2]) m.box(0, y, 9.7, 10, 0.16, 0.25, deco(wood));
  m.clip(0, 0.8, 9.8, 10, 8.3, 0.2, 'glass');
  // Curtains, tied back.
  tube(m, [[-6, 9.35, 8.9], [6, 9.35, 8.9]], 0.09, brass, { n: 6 });
  for (const s of [-1, 1]) {
    const w = (v: number) => (v < 0.32 ? 0.75 + (0.32 - v) * 1.5 : 0.75 + ((v - 0.32) / 0.68) ** 1.6 * 2.1),
      p = (i: number, j: number): P => [s * (5.9 - (w(j / 7) * i) / 6), 0.15 + (j / 7) * 9.1, 8.9 + (i % 2 ? 0.2 : -0.1)];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) m.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), { ...velvet, solid: false, double: true, cell: 99, tint: shade(GREEN, i % 2 ? 0.86 : 1.06) });
    tube(m, [[s * 6, 3.05, 8.7], [s * 5.5, 2.95, 8.55], [s * 5.05, 3.1, 8.75]], 0.09, deco({ ...k.gilt, uv: 0.4 }), { n: 5 });
  }
  // The same grain passes through the light and the bars of shadow. The window is behind the hero coming in.
  m.box(0, 0.72, 9.32, 10.34, 0.09, 1.18, { ...wood, tint: 0xd59e64 }, 'n');
  for (const x of [-3.75, -1.25, 1.25, 3.75]) {
    for (const [z0, z1] of [[1.2, 3.55], [3.78, 6.3], [6.56, 8.85]]) {
      const corner = (u: number, z: number): P => [x + u + (z - 8.85) * 0.26, 0.014, z];
      m.quad(corner(-1.15, z1), corner(1.15, z1), corner(1.15, z0), corner(-1.15, z0), deco({ ...oak, tint: 0xffefc5, cell: 1, glow: 1.4 }));
    }
  }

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
  for (const side of [-1, 1]) {
    const x = X + side * 1.25;
    m.box(x, H + 0.025, Z, 0.065, 0.1, 5.4, { ...wood, tint: 0x9e5935, solid: false });
    m.box(x, H + 0.11, Z, 0.07, 0.026, 5.4, brass);
    // Three drawers on either side, each just deep enough for one file.
    for (const z of [-4.24, Z, -0.96]) {
      m.box(X + side * 1.11, H - 0.3, z, 0.062, 0.266, 1.56, deco(wood));
      m.box(X + side * 1.15, H - 0.24, z, 0.025, 0.115, 0.42, brass);
      m.bar([X + side * 1.15, H - 0.18, z], [X + side * 1.26, H - 0.18, z], 0.059, brass, 8);
    }
  }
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
  chair(4.4, Z, -PI / 2, 1.5, 0.95, 0.8);
  m.clip(5.15, 0.95, Z, 0.2, 0.79, 1.4, 'wood');
  // The visitor's, a little to one side, so that he is the first thing you see.
  chair(-2, 0.39, PI / 2 + 0.42, 1.3, 0.72, 0.94);
  k.cushion(m, -1.95, 0.78, 0.39, 1, { h: 0.2, tint: 0xfff0d0 });
  // On it: a lamp nobody needs at this hour, your file, which is open, and tea for two.
  const y = H + 0.16,
    china = plain(0xf4ecdc);
  m.lathe(1.9, y, -4.5, [[0, 0.24], [0.05, 0.22], [0.1, 0.05], [0.7, 0.04]], 8, brass, false);
  m.lathe(1.9, y + 0.62, -4.5, [[0, 0.44], [0.08, 0.42], [0.36, 0.14], [0.38, 0]], 10, plain(LEAF, 0.34));
  m.lamp(1.7, y + 0.5, -4.3, 0xffd484, 5.1, 1.64);
  // A green glass shade with its rolled lip. The light stops at the blotter.
  for (const [h, width] of [[0.63, 0.454], [0.69, 0.441], [0.98, 0.156]])
    m.lathe(1.9, y + h, -4.5, [[0, width], [0.029, width]], 18, plain(0xd79942, 0.34), false);
  m.lathe(1.9, y + 0.56, -4.5, [[0, 0.19], [0.06, 0.37]], 14, plain(0xffda78, 0.96), false);
  // The clockwork book rest, turned towards his caller.
  for (const z of [-3.16, -2.14]) {
    m.box(1.7, y + 0.019, z, 1.28, 0.055, 0.11, deco(wood));
    m.bar([1.49, y + 0.075, z], [2.36, y + 0.075, z], 0.045, brass, 7);
    m.bar([1.26, y + 0.075, z], [1.26, y + 0.17, z], 0.059, brass, 8);
  }
  for (const [x, z] of [[0.6, -1.2], [2.2, -1.7]]) {
    m.lathe(x, y, z, [[0, 0.1], [0.02, 0.24], [0.04, 0.24]], 9, china, false);
    m.lathe(x, y + 0.04, z, [[0, 0.08], [0.1, 0.16], [0.2, 0.18]], 9, { ...china, double: true }, false);
    const s = x > X ? 1 : -1;
    tube(m, spline([[x + s * 0.14, y + 0.2, z], [x + s * 0.27, y + 0.18, z], [x + s * 0.235, y + 0.11, z], [x + s * 0.12, y + 0.09, z]], 9), 0.023, china, { n: 5 });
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
        l = s * (0.5 + q() * 0.5),
        up = s * (0.5 + q() * 0.8),
        on = (t: number, w: number): P => [x + Math.sin(a) * l * t + Math.cos(a) * w, y0 + 0.44 * s + up * Math.sin(t * 2.3), z + Math.cos(a) * l * t - Math.sin(a) * w],
        leaf = deco({ tex: 'plain', tint: [0x8cb464, 0x6c9850, 0xa8c878][i % 3], double: true, glow: 0.06 });
      (m.quad(on(0, -0.03 * s), on(0, 0.03 * s), on(0.55, 0.098 * s), on(0.55, -0.098 * s), leaf), m.tri(on(0.55, -0.098 * s), on(0.55, 0.098 * s), on(1.1, 0), leaf));
    }
  };
  (fern(-4, 0.81, 8.88, 0.75), fern(3.4, 0.81, 8.88, 0.65), fern(-8.15, 0, 2.2, 1.08));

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
      if (!gap && q() < 0.93) {
        const z = -8.4 + q() * 0.08, h = 0.66 + q() * 0.26, at = x + w / 2;
        m.box(at, sy, z, w - 0.03, h, 0.6, deco({ tex: 'cloth', tint: [0xa86450, 0x7c9468, 0xd8c08c, 0x6c7c46, 0x9c7c84, 0xe8dcbc][Math.floor(q() * 6)] }), 'bn');
        m.box(at, sy + h - 0.29, z + 0.31, w * 0.62, 0.18, 0.02, plain(0xdbc8a8), 'ntb');
        m.box(at, sy + h - 0.2, z + 0.325, w * 0.46, 0.037, 0.015, plain(0x604236), 'ntb');
      }
      x += w;
    }
  }
  m.box(mid, 4.6, -8.3, x1 - x0 + 0.4, 0.14, 1.06, { ...wood, cell: 3 });
  for (const x of [x0 - 0.07, -3.2, 1, x1 + 0.07]) m.box(x, 0, -8.3, 0.14, 4.6, 0.94, { ...wood, cell: 3 }, 'tb');
  m.box(-1.7, 2.3, -7.84, 0.5, 0.2, 0.04, plain(0xfff6dc));

  // The files turn towards the visitor, until the end panel frames the desk.
  for (const [x, depth, side] of [[-5.73, 1.95, 1], [5.14, 2.42, -1]]) {
    const z = -7.85 + depth / 2, end = -7.85 + depth;
    m.box(x - side * 0.39, 0, z, 0.14, 4.64, depth - 0.06, wood);
    for (let i = 0; i < 5; i++) {
      const h = 0.235 + i * 1.12;
      m.box(x, h - 0.12, z, 0.88, 0.12, depth - 0.025, wood);
      if (i === 4) break;
      for (let u = -7.65; u < end - 0.21; u += 0.32) {
        const top = 0.68 + q() * 0.23;
        m.box(x, h, u, 0.64, top, 0.295, deco({ tex: 'cloth', tint: [0x734c42, 0x6e7750, 0x826252, 0xd7b571][Math.floor(q() * 4)] }));
        m.box(x + side * 0.33, h + top - 0.32, u, 0.024, 0.21, 0.18, plain(0xd5b68b));
      }
    }
    m.box(x, 0, end, 0.9, 4.74, 0.13, wood);
    m.box(x, 0.36, end + 0.074, 0.68, 3.98, 0.03, { ...wood, solid: false, tint: 0x926647 });
    for (const h of [0.16, 4.47]) m.box(x, h, end, 0.95, 0.12, 0.21, wood);
  }
  // Inlaid rules carried across the whole index, brass pulls at even intervals.
  for (let j = 0; j < 4; j++) {
    const y = 0.215 + j * 1.12;
    m.box(mid, y - 0.05, -7.845, x1 - x0, 0.023, 0.026, plain(0xd4a464, 0.36));
    for (let x = x0 + 0.48; x < x1; x += 1.12) m.box(x, y - 0.078, -7.827, 0.22, 0.067, 0.036, brass);
  }
  m.lamp(3.45, 2.96, Z + 0.98, 0xffe3ad, 4.6, 2.15);
  r.mark('snell', 4.4, 0.95, Z, -PI / 2);
  r.mark('bed', -6.4, 0, 6.4, PI);
  // By the lamp, and not between him and whoever he gets up for.
  put(r, 'ro-page-office', 0.95, y + 0.02, -3.85);
  c.lamp(m, r, -9.35, 4.6, -0.6, { kind: 'wall', yaw: PI / 2, color: 0xffe2a8, reach: 9, power: 1.2, size: 1.2 });
  // The day, a second time: thrown back by the cloth over his head.
  m.lamp(0, 6.4, 4, 0xffdfaa, 16, 1.94);
  m.lamp(-3, 4.6, -3.6, 0xffd8ac, 12, 1.32);
  // Take one pace onto the boards so both jambs fall out of the way.
  r.mark('spawn.ro-7', -6.8, 0.02, -3.6, PI / 2 - 0.14);
  m.zone('shelter', 0, 0, 0, 19, 11, 19);
};

/** The covers lift into reading position when he addresses the visitor.
 * Everyone else's papers are secured with tape. Only the fasteners remain here. */
export function file(r: Room) {
  const { m } = r, brass: Coat = deco({ tint: 0xa66b25, glow: 0.34 }),
    board = deco({ tex: 'cloth', tint: 0x83282a, glow: 0.23 }),
    blank = deco({ tint: 0xe5dfcd, glow: 0.56 }),
    folder = m.part(() => {
      m.bar([0, 0, -0.86], [0, 0, 0.86], 0.049, brass, 8);
      for (const s of [-1, 1]) {
        const z = 0.424 * s;
        m.box(0.53, 0, z, 1.07, 0.053, 0.832, board);
        m.box(0.541, 0.054, z, 0.928, 0.012, 0.708, blank);
        m.box(0.53, 0.056, s * 0.046, 1.036, 0.022, 0.054, board);
        for (const a of [0.21, 0.85]) {
          m.bar([a, 0.06, s * 0.125], [a, 0.083, s * 0.125], 0.047, brass, 10);
          m.bar([a, 0.083, s * 0.125], [a, 0.102, s * 0.22], 0.016, brass, 5);
        }
      }
      m.box(1.072, 0.01, -0.54, 0.159, 0.03, 0.39, board);
      m.box(1.11, 0.042, -0.54, 0.057, 0.009, 0.31, blank);
      tube(m, spline([[0.21, 0.085, 0.12], [0.15, 0.087, 0.02], [0.23, 0.089, -0.08],
        [0.36, 0.091, -0.04], [0.28, 0.087, 0.022], [0.04, 0.08, 0.01], [-0.13, 0.04, 0.02]], 15),
        0.022, deco({ tint: 0xb32020, glow: 0.35 }), { n: 5 });
    });
  m.place(folder, 1.25, 1.826, -2.65);
  folder.skin.uniforms.uLift.value = 0.52;
  let open = r.game.save.flags['scene.snell.office'] || r.flag('#row') ? 1 : 0;
  r.every((dt) => {
    if (r.game.world?.here?.id === r.id && (r.game.ui.talking || r.game.save.flags['scene.snell.office'])) open = Math.min(1, open + dt * 0.86);
    folder.node.rotation.z = 0.11 + 0.96 * open * open * (3 - 2 * open);
  });
}
