/**
 * Under the Cup: a handkerchief somebody has tied up by its four corners to carry a cup in. One stands on the middle of it. Its cobalt border runs up
 * the four corners to the knot, there is a lamp in that, and between the corners one looks out at the evening.
 */
import type { Shape } from '../../types';
import { blend, eaten, laid, once, skin, steps, stitching, WOOL } from './coats';
import { deco, draped, k, land, mix, outdoors, post, shade, smooth, swell, tau, track, tube, type Coat, type P } from './wood';

const COTTON = 0xfffaf2,
  DUSK = 0xb0b0dc,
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
    soft: (x, z, _y, lean) => ({ tint: blend(blend(DUSK, COTTON, 0.35 + 0.65 * by(x, z)), DUSK, smooth(0.15, 0.7, lean) * 0.5), glow: 0.17 + 0.16 * by(x, z) }),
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
        w = Math.min(H, wide) - free * 0.34 * (1 - 0.8 * t) * pleat(u) - off,
        y = v < UP ? v : UP + (KNOT - UP) * (0.62 * t + 0.38 * smooth(0, 1, t));
      return [(px / l) * w, y, (pz / l) * w];
    },
    doors = Object.values(r.doors).map((d) => ({ u: d.face === 'e' ? 2 * H + d.at[2] : 6 * H - d.at[2], w: d.wide / 2 + 0.06, h: d.high + 0.02 })),
    us = [...new Set([...steps(-H, 7 * H, 1.03).filter((u) => !doors.some((d) => Math.abs(Math.abs(u - d.u) - d.w) < 0.45)), ...doors.flatMap((d) => [d.u - d.w, d.u + d.w])])].sort((p, q) => p - q),
    vs = [-0.05, 1.5, doors[0].h, UP, ...steps(UP, UP + LONG, 1.05).slice(1)],
    high = (v: number) => blend(blend(DUSK, COTTON, 0.35 + 0.65 * smooth(0, UP + 4, v)), 0xffe0c0, smooth(UP + 4, UP + LONG, v) * 0.6),
    lit = (_u: number, v: number) => 0.26 + 0.4 * smooth(UP - 2, UP + LONG, v),
    cloth: Coat = { tex: WOOL, solid: 'cloth', cell: 99 };
  for (const side of ['n', 's', 'e', 'w'] as const) r.wall(side, { tex: 'plain', tint: 0x4a4468, solid: 'cloth', cell: 9 }, { to: UP - 0.6, reveal: { tex: WOOL, tint: BLUE, solid: 'cloth', cell: 3, uv: 2 } });
  eaten(m, us, vs, (u, v) => at(u, v), (u, v) => edge(u) - v, (u, v) => (doors.some((d) => Math.abs(u - d.u) < d.w && v < d.h) ? null : cloth), (u, v) => [u / 2.6, v / 2.6], { tint: (u, v) => shade(high(v), 0.9 + 0.1 * pleat(u) * smooth(3, 7, v)), glow: lit });
  // From outside, where one sees over the edge of one corner to the back of the next: nothing is there but cloth.
  const line = [...us, us[0] + all],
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
      }, line, [0, 1, 2], { tex: WOOL, solid: false, cell: 99 }, { flip: true, feel: 1, uv: (u, j) => [u / 2, j / 2], tint: () => tint, glow: (u) => glow + 0.2 * smooth(0.4, 0, mid(u)) });
    };
  band(0.4, 1.9, BLUE, 0.5);
  band(2.3, 2.7, BLUE, 0.46);
  // Rolled and whipped, as good ones are.
  tube(m, line.map((u) => at(u, edge(u))), 0.13, deco({ tex: 'twist', tint: 0xfff6ea, uv: 0.8, glow: 0.3 }), { n: 5, caps: false });

  /* The knot, and its four ears. */
  const top = KNOT - 0.1,
    knot = deco({ tex: WOOL, tint: BLUE, uv: 2, glow: 0.3 });
  for (const e of [0, 1]) tube(m, Array.from({ length: 13 }, (_, i): P => [Math.cos((i / 12) * tau) * 0.8, top + 0.35 * (e ? 1 : -0.4) + 0.4 * Math.sin((i / 12) * tau + e * 2), Math.sin((i / 12) * tau) * 0.8]), () => 0.5, { ...knot, tint: e ? BLUE : 0xf4ece4 }, { n: 7, caps: false });
  for (let i = 0; i < 4; i++) {
    const A = (i / 4) * tau + 0.6;
    tube(m, [0, 0.4, 0.8, 1].map((t): P => [Math.sin(A) * (0.4 + t * 2.1), top + 0.5 + 1.5 * Math.sin(t * 2.2), Math.cos(A) * (0.4 + t * 2.1)]), (t) => 0.3 + 0.5 * Math.sin(t * 2.6), { ...knot, tint: i % 2 ? BLUE : 0xf4ece4 }, { n: 6 });
  }
  k.lanternPost(m, r, 0, top - 0.2, 0, { kind: 'hang', drop: 2.2, reach: 22, power: 3.4 });

  /* The saucer. Somebody has been round and round on it. And round that somebody has sewn, in the same blue, as one puts a ring round a word. */
  m.lathe(0, 0.02, -2.4, [[0, 3.4], [0.06, 4.1], [0.16, 4.6], [0.2, 4.5], [0.1, 3.9], [0.08, 0.05]], 26, { tint: 0xf4f0e8, solid: 'stone', cell: 99, glow: 0.1 });
  m.lathe(0, 0.11, -2.4, [[0.03, 4.24], [0.075, 4.36]], 26, { tint: BLUE, solid: false, cell: 99, glow: 0.2 }, false);
  stitching(m, lies, Array.from({ length: 33 }, (_, i): P => [Math.sin((i / 32) * tau) * 5.9, 0, -2.4 + Math.cos((i / 32) * tau) * 5.9]), { side: 0, tint: BLUE, wide: 0.42, every: 1.7, glow: 0.3, hole: 0x5a5480 });

  // And the satin stripe all handkerchiefs have, all the way round.
  for (const [q, w] of [[8.7, 0.3], [8.15, 0.12]] as const)
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]])
      skin(m, (u, v) => ((x, z): P => [x, lies(x, z) + 0.075, z])(dx * (q + v * w) - dz * u * (q + v * w), dz * (q + v * w) + dx * u * (q + v * w)), steps(-1, 1, 1 / 9), [0, 1], { tex: WOOL, solid: false, cell: 99 }, { feel: 0.02, uv: (u, v) => [u * 4, v * 0.2], tint: () => 0x7c9cf0, glow: () => 0.2 });

  post(m, r, 8.4, ground(8.4, -2.6), -2.6, { h: 2.8 });
  post(m, r, -8.6, ground(-8.6, 4.4), 4.4, { h: 2.8 });
  m.lamp(0, 5.4, 4, 0xffd0a0, 12, 1.2);
  // The evening, by the gaps.
  m.lamp(0, 40, 26, 0x9cb0f0, 80, 2.4);
  for (const [x, z] of [[7.6, -7.4], [-7.8, -7.6]]) k.nook(m, r, x, ground(x, z), z, 'mushrooms', { s: 1.8 });
  k.button(m, 8, ground(8, 8.4) + 0.05, 8.4, 1.9, { tint: 0xe8e0d4, tilt: 0.12, thread: BLUE });
  r.mark('cup', 0, 0.12, -2.4);
  r.mark('farthing', 0, 0.05, -2.4, 0);
  r.mark('out', 2, 0.05, 3, 0);
  r.mark('guard', 3.4, 0.05, 1.4, 0.6);
  r.mark('guard', -4.6, 0.05, 0, -0.8);
  // Where the cup stood, in the middle of an empty saucer.
  r.mark('mo-pocket-cup', -0.4, 0.14, -2);
};
