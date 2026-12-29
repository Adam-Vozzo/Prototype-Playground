/**
 * Under the Cup: a handkerchief somebody has tied up by its four corners to carry a cup in. One stands on the middle of it. Its cobalt border runs up
 * the four corners to the knot, there is a lamp in that, and between the corners one looks out at the evening.
 */
import type { Shape } from '../../types';
import { blend, eaten, laid, once, skin, steps, stitching, WOOL } from './coats';
import { deco, draped, k, land, mix, outdoors, post, shade, smooth, swell, tau, track, tube, type Coat, type P } from './wood';

const COTTON = 0xfffaf2,
  DUSK = 0x7476aa,
  BLUE = 0x2058f0;
/** Half as wide as it is on the ground, how high it stands straight up, how high the knot is, and how much cloth there is from the one to the other. */
const H = 11.32,
  UP = 4.6,
  KNOT = 13.1,
  LONG = 13.6;

export const farthing: Shape = (m, r) => {
  outdoors(r);
  const a = track([[12.4, 0, 0.3], [6, 0, 2], [0, 0, 6.6], [-6, 0, 7.4], [-12.4, 0, 7.3]], 3),
    s = swell(r),
    // Level where the cup is and where one walks; towards the sides it is drawn up.
    ground = once(draped([a], (x, z) => (Math.max(0, s(x, z, 7)) * 0.3 + 1.2 * smooth(8, 11.6, Math.max(Math.abs(x), Math.abs(z)))) * smooth(6, 9, Math.hypot(x, z + 2.4)), 2.4)),
    lies = laid(r, ground, { step: 1.2 });
  r.floor({ tex: 'plain', tint: 0x9088a8, solid: 'cloth', cell: 12 }, { y: -0.08 });
  const by = (x: number, z: number) => smooth(13, 4, Math.hypot(x, z + 2.4));
  land(m, r, ground, {
    step: 1.2,
    uv: 2.6,
    dry: true,
    coat: () => ({ tex: WOOL, solid: 'cloth', foot: 0 }),
    soft: (x, z, _y, lean) => ({ tint: blend(blend(DUSK, COTTON, 0.18 + 0.58 * by(x, z)), DUSK, smooth(0.15, 0.7, lean) * 0.5), glow: 0.08 + 0.09 * by(x, z) }),
  });

  /* The sides of it. Along: metres round it at the foot, from the middle of the north side to the east. Up: metres of cloth. */
  const all = 8 * H,
    round = (u: number): [number, number] => {
      const q = ((((u + H) % all) + all) % all) / (2 * H),
        side = Math.floor(q),
        t = (q - side) * 2 - 1;
      return [[t, -1], [1, t], [-t, 1], [-1, -t]][side] as [number, number];
    },
    // 0 at a corner, 1 in the middle of a side.
    mid = (u: number) => 1 - Math.max(...round(u).map(Math.abs).sort().slice(0, 1)),
    edge = (u: number) => UP + LONG * (1.02 - 0.76 * smooth(0, 1, mid(u)) ** 0.42 - 0.05 * Math.sin(u * 0.21 + 1)),
    pleat = (u: number) => Math.sin(u * 1.55 + Math.sin(u * 0.3) * 1.4) + 0.5 * Math.sin(u * 2.9 + 1),
    at = (u: number, v: number, off = 0): P => {
      const [px, pz] = round(u),
        t = Math.max(0, Math.min(1.05, (v - UP) / LONG)),
        // Straight up as high as the doors, over its shoulder, and up the neck.
        wide = H * (1 - smooth(-0.12, 1, t)) * (1 + 0.012) + 0.42,
        p = mix(16, 2, smooth(0, 0.55, t)),
        l = (Math.abs(px) ** p + Math.abs(pz) ** p) ** (1 / p),
        free = smooth(3.6, 7, v),
        w = Math.min(H, wide) - free * 0.31 * (1 - t) * pleat(u) - off,
        y = v < UP ? v : UP + (KNOT - UP) * (0.62 * t + 0.38 * smooth(0, 1, t));
      return [(px / l) * w, y, (pz / l) * w];
    },
    doors = Object.values(r.doors).map((d) => ({ u: d.face === 'e' ? 2 * H + d.at[2] : 6 * H - d.at[2], w: d.wide / 2 + 0.06, h: d.high + 0.02 })),
    us = [...new Set([...steps(-H, 7 * H, 0.73).filter((u) => !doors.some((d) => Math.abs(Math.abs(u - d.u) - d.w) < 0.45)), ...doors.flatMap((d) => [d.u - d.w, d.u + d.w])])].sort((p, q) => p - q),
    vs = [-0.05, 1.5, doors[0].h, UP, ...steps(UP, UP + LONG, 1.05).slice(1)],
    high = (v: number) => blend(blend(DUSK, COTTON, 0.35 + 0.65 * smooth(0, UP + 4, v)), 0xffe0c0, smooth(UP + 4, UP + LONG, v) * 0.6),
    lit = (_u: number, v: number) => 0.26 + 0.4 * smooth(UP - 2, UP + LONG, v),
    cloth: Coat = { tex: WOOL, solid: 'cloth', cell: 99 };
  for (const side of ['n', 's', 'e', 'w'] as const) r.wall(side, { tex: 'plain', tint: 0x4a4468, solid: 'cloth', cell: 9 }, { to: UP - 0.6, reveal: { tex: WOOL, tint: BLUE, solid: 'cloth', cell: 3, uv: 2 } });
  eaten(m, us, vs, (u, v) => at(u, v), (u, v) => edge(u) - v, (u, v) => (doors.some((d) => Math.abs(u - d.u) < d.w && v < d.h) ? null : cloth), (u, v) => [u / 2.6, v / 2.6], { tint: (u, v) => shade(high(v), 0.9 + 0.1 * pleat(u) * smooth(3, 7, v)), glow: lit });
  // From outside, where one sees over the edge of one corner to the back of the next: nothing is there but cloth.
  const line = steps(-H, 7 * H, 0.54),
    // Its border: how far in from the edge, square to that and not along the wall.
    band = (from: number, to: number, tint: number, glow: number) => {
      const rows = [from, (from + to) / 2, to];
      skin(m, (u, j) => {
        const e = edge(u),
          [p, q] = [at(u - 0.1, edge(u - 0.1)), at(u + 0.1, edge(u + 0.1))],
          run = Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.2,
          rise = (q[1] - p[1]) / 0.2,
          d = rows[Math.max(0, Math.min(2, Math.round(j)))] * Math.min(3.4, Math.hypot(1, rise / Math.max(0.2, run)));
        return at(u, e - Math.min(d, e - UP + 0.4), 0.17);
      }, line, [0, 1, 2], { tex: WOOL, solid: false, cell: 99 }, { flip: true, sampled: true, uv: (u, j) => [u / 2, j / 2], tint: () => tint, glow: (u) => glow + 0.2 * smooth(0.4, 0, mid(u)) });
    };
  band(0.4, 1.9, BLUE, 0.5);
  band(2.3, 2.7, BLUE, 0.46);
  // Rolled and whipped, as good ones are.
  tube(m, line.map((u) => at(u, edge(u))), 0.105, deco({ tex: 'twist', tint: 0xfff6ea, uv: 0.8, glow: 0.3 }), { n: 5, caps: false, mitre: true });

  /* The knot, and its four ears. */
  const top = KNOT - 0.1,
    knot = deco({ tex: WOOL, tint: BLUE, uv: 2, glow: 0.3 });
  for (const e of [0, 1]) tube(m, Array.from({ length: 13 }, (_, i): P => [Math.cos((i / 12) * tau) * 0.8, top + 0.35 * (e ? 1 : -0.4) + 0.4 * Math.sin((i / 12) * tau + e * 2), Math.sin((i / 12) * tau) * 0.8]), () => 0.5, { ...knot, tint: e ? BLUE : 0xf4ece4 }, { n: 7, caps: false });
  for (let i = 0; i < 4; i++) {
    const A = (i / 4) * tau + 0.6;
    tube(m, [0, 0.4, 0.8, 1].map((t): P => [Math.sin(A) * (0.4 + t * 2.1), top + 0.5 + 1.5 * Math.sin(t * 2.2), Math.cos(A) * (0.4 + t * 2.1)]), (t) => 0.3 + 0.5 * Math.sin(t * 2.6), { ...knot, tint: i % 2 ? BLUE : 0xf4ece4 }, { n: 6 });
  }
  k.lanternPost(m, r, 0, top - 0.2, 0, { kind: 'hang', drop: 2.2, reach: 22, power: 1.15 });

  /* The saucer. Somebody has been round and round on it. And round that somebody has sewn, in the same blue, as one puts a ring round a word. */
  m.lathe(0, 0.02, -2.4, [[0, 3.4], [0.06, 4.1], [0.16, 4.6], [0.2, 4.5], [0.1, 3.9], [0.08, 0.05]], 26, { tint: 0x9fa8c8, solid: 'stone', cell: 99, glow: 0.1 });
  m.lathe(0, 0.11, -2.4, [[0.03, 4.24], [0.075, 4.36]], 26, { tint: BLUE, solid: false, cell: 99, glow: 0.2 }, false);
  stitching(m, lies, Array.from({ length: 33 }, (_, i): P => [Math.sin((i / 32) * tau) * 5.9, 0, -2.4 + Math.cos((i / 32) * tau) * 5.9]), { side: 0, tint: BLUE, wide: 0.42, every: 1.7, glow: 0.3, hole: 0x5a5480 });

  // A button on a thread is the bait. The end goes back to the guard.
  k.button(m, 0.67, 0.13, 0.66, 0.82, { tilt: 0.08, tint: 0xf6a338, thread: BLUE, solid: false });
  tube(m, [[0.7, 0.19, 0.8], [1, 0.16, 1.34], [1.6, 0.22, 1.7], [2, 0.17, 2.15], [2.8, 0.04, 2.35], [3.4, 0.03, 1.4]], 0.035, deco({ tex: 'twist', tint: 0xf28a30 }), { n: 5 });
  m.lamp(1.94, 0.94, 0.21, 0xffb156, 5.6, 1.16);

  // A double border follows the rounded corners of the handkerchief.
  for (const [q, w] of [[8.7, 0.3], [8.15, 0.12]] as const)
    skin(m, (a, v) => {
      const u = Math.sin(a), b = Math.cos(a), W = (q + v * w + 0.24 * Math.sin(3 * a) + 0.11 * Math.cos(7 * a)) / (u ** 6 + b ** 6) ** (1 / 6),
        x = W * u, z = W * b;
      return [x, lies(x, z) + 0.066, z];
    }, steps(0, tau, tau / 80), [0, 1], deco({ tex: WOOL, double: true, tint: 0x3659b4, glow: 0.18 }), { uv: (a, v) => [a * 5, v * 0.2] });

  for (const d of doors) {
    const side = d.u > 4 * H ? -1 : 1, z = side === 1 ? d.u - 2 * H : 6 * H - d.u;
    const seam = (t: number, v: number): P => [side * (11.15 - 0.16 * Math.sin(t * Math.PI)), d.h - 0.08 + (1.17 + v) * Math.sin(Math.PI * t), z + (d.w + v) * Math.cos(Math.PI * t)];
    skin(m, seam, steps(0, 1, 0.05), [0, 0.16, 0.35, 0.54], deco({ tex: WOOL, double: true, glow: 0.26 }), { tint: (_, v) => v === 0.35 ? 0xffefcf : BLUE });
    for (const s of [-1, 1]) tube(m, [0, 0.4, 0.67, 1].map((v): P => [side * (11.15 - 0.12 * Math.sin(Math.PI * v)), v * d.h, z + s * (d.w + 0.19 + 0.21 * (1 - v))]), 0.23, deco({ tex: 'twist', tint: BLUE, glow: 0.14 }), { n: 8 });
    const thread = deco({ tex: 'twist', tint: BLUE, glow: 0.28 });
    tube(m, [[side * 11.14, d.h, z - d.w], [side * 11.09, d.h, z], [side * 11.14, d.h, z + d.w]], 0.071, thread, { n: 6 });
    for (let i = 1; i < 8; i++) {
      const [x, y, u] = seam(i / 8, 0.06);
      tube(m, [[side * 11.08, d.h, z], [x - side * 0.06, d.h + 0.62 * (y - d.h), z + 0.46 * (u - z)], [x, y, u]],
        0.045, thread, { n: 5 });
    }
    if (side < 0) m.lamp(-10.9, 2.6, z, 0xffad56, 9, 2);
  }

  post(m, r, 8.4, ground(8.4, -2.6), -2.6, { h: 2.8 });
  post(m, r, -8.6, ground(-8.6, 4.4), 4.4, { h: 2.8 });
  m.lamp(0, 5.4, 4, 0xffd0a0, 12, 1.2);
  // The evening, by the gaps.
  m.lamp(0, 40, 26, 0x9cb0f0, 80, 2.4);
  k.nook(m, r, 7.6, ground(7.6, -7.4), -7.4, 'mushrooms', { s: 1.54 });
  for (const [x, z, w] of [[-7.8, -7.6, 0.64], [-7.3, -7.8, 0.55], [-7.5, -7.2, 0.37]])
    k.mushroom(m, null, x, lies(x, z), z, w, { h: w * 1.35, solid: true });
  k.button(m, 8, ground(8, 8.4) + 0.05, 8.4, 1.9, { tint: 0xe8e0d4, tilt: 0.12, thread: BLUE });
  r.mark('cup', 0, 0.12, -2.4);
  r.mark('farthing', 1.53, 0.13, -0.46, 0.92);
  r.mark('out', 2, 0.05, 3, 0);
  r.mark('guard', 3.4, 0.05, 1.4, 0.6);
  r.mark('guard', -4.6, 0.05, 0, -0.8);
  // Where the cup stood, in the middle of an empty saucer.
  r.mark('mo-pocket-cup', -0.4, 0.14, -2);
};
