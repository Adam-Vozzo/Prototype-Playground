/** The Selvedge List: ten cloths lie one on another, cut down through like a quarry, and one goes up round it on their edges. */
import type { Shape } from '../../types';
import { c, chance, deco, facing, k, mix, oak, put, spline, tau, tube, type Coat, type Mason, type P } from './wound';

const PI = Math.PI,
  /** One cloth is this thick. */
  THICK = 1.4,
  /** The cloths from the first, at the bottom, to the ones nobody has cut yet: the longer ago, the darker. */
  ages = [0x6c6c9c, 0x8078a8, 0x7480b4, 0x948cbc, 0x8494c8, 0xa49ccc, 0x94a8d4, 0xb4acd4, 0xa4b8dc, 0xc4bce0, 0x949cc8, 0x787cac, 0x5c608c, 0x444870];
type Q = [x: number, z: number];
/** Where one cloth ends and the next begins, at the wall and over the pit. */
const cuts: [wall: Q, pit: Q][] = [
  [[1.4, -11.38], [2, -4.4]],
  [[-4.4, -11.38], [-3.6, -4.9]],
  [[-9.8, -11.38], [-8.4, -4.8]],
  [[-15, -11.38], [-12, -4]],
  [[-21.38, -6.2], [-14, -1.7]],
  [[-21.38, 1.6], [-14.2, 1.7]],
  [[-17, 11.38], [-11, 4.7]],
  [[-8.6, 11.38], [-6, 5.4]],
  [[0.6, 11.38], [0.4, 5.6]],
  [[9.8, 11.38], [8.8, 5.1]],
];
/** Corners the quarry hasn't got. */
const nw: Q[] = [[-17, -11.38], [-21.38, -7.6]],
  sw: Q[] = [[-21.38, 7.6], [-17, 11.38]],
  ne: Q[] = [[21.38, -8], [16.6, -11.38]];
/** Rows along the walls, one over the other, on every second hem: as in a theatre. Heights of what one would stand on. */
export const ROWS = [4.2, 7, 9.8, 12.6, 15.4];

const face = (m: Mason, a: Q, b: Q, y0: number, y1: number, coat: Coat, out = 0, out1 = out) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
    p = ([x, z]: Q, y: number, o: number): P => [x + nx * o, y, z + nz * o];
  m.quad(p(a, y0, out), p(b, y0, out), p(b, y1, out1), p(a, y1, out1), coat);
};
const flat = (m: Mason, pts: Q[], y: number, coat: Coat, down = false) => {
  const area = pts.reduce((s, [x, z], i) => ((q) => s + x * q[1] - q[0] * z)(pts[(i + 1) % pts.length]), 0);
  m.poly((area < 0 === !down ? pts : [...pts].reverse()).map(([x, z]): P => [x, y, z]), coat);
};
const part = (a: Q, b: Q, t: number): Q => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

export const names: Shape = (m, r) => {
  const of = (i: number): Coat => ({ ...k.edge, foot: 0, tint: ages[Math.min(i, 13)], cell: 4 }),
    tread = (i: number): Coat => ({ ...k.floor, tex: 'worsted', tint: [0x7883b4, 0x8288b8][i % 2], cell: 1.6 }),
    thread = deco({ ...k.gilt, uv: 0.4 }),
    tape = deco({ ...k.cloth, tex: 'worsted', tint: 0xffedd4, glow: 0.26, double: true }),
    level = (i: number) => (i + 1) * THICK;
  r.floor({ ...k.floor, tex: 'worsted', tint: 0x4c5072, cell: 1.7 });
  // The walls are the same cloths going on. Every second hem stands out by a foot, all the way round.
  for (let i = 0; i < 14; i++) r.walls(of(i), { from: i * THICK, to: Math.min(r.h, (i + 1) * THICK), reveal: { ...k.edge, foot: 0, tint: 0x8c84a4 } });
  for (const [a, b] of [nw, sw, ne]) for (let i = 0; i < 14; i++) face(m, b, a, i * THICK, Math.min(19.4, (i + 1) * THICK), of(i));
  const hem = (pts: Q[], y: number) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]],
        n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 5)),
        i0 = Math.round(y / THICK);
      for (let j = 0; j < n; j++) {
        const [p, q] = [part(a, b, j / n), part(a, b, (j + 1) / n)],
          bit = (y0: number, y1: number, tint: number, o0: number, o1: number) => face(m, p, q, y + y0, y + y1, { ...of(i0), tint, solid: false }, o0, o1);
        (bit(-0.5, -0.2, 0x343450, 0, 0.34), bit(-0.2, -0.02, 0xdcd4f0, 0.34, 0.32), bit(-0.02, 0, 0xa098b8, 0.32, 0));
      }
    }
  };
  const all: Q[] = [[21.38, 11.38], sw[1], sw[0], nw[1], nw[0], ne[1], ne[0]];
  for (const y of ROWS) {
    // Not across his door.
    hem([...all, [21.38, y > 14 ? 4.4 : 1.2]], y);
    if (y > 14) hem([[21.38, 8.2], [21.38, 11.38]], y);
  }
  // Over it they come in again, one a little further than the next, and what is over them nobody has ever seen.
  for (const [y, w] of [[18.3, 2.6], [19, 5.4]] as const) {
    const [X, Z] = [21.38 - w, 11.38 - w],
      ring: Q[] = [[X, Z - 3], [X - 3, Z], [3 - X, Z], [-X, Z - 3], [-X, 3 - Z], [3 - X, -Z], [X - 3, -Z], [X, 3 - Z]],
      far = ([x, z]: Q): Q => [Math.abs(x) > X - 0.1 ? Math.sign(x) * 21.4 : x, Math.abs(z) > Z - 0.1 ? Math.sign(z) * 11.4 : z];
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 8],
        [p, q] = [far(a), far(b)],
        corner: Q[] = i % 2 ? [] : [[Math.sign(a[0]) * 21.4, Math.sign(a[1] + b[1]) * 11.4]];
      flat(m, [a, b, q, ...corner, p], y, { ...of(12), cell: 5 }, true);
      face(m, b, a, y, y + 0.8, { ...of(11), solid: false });
    });
  }
  r.ceiling({ tex: 'plain', tint: 0x0c0c18, solid: 'cloth', foot: 0, cell: 8 });

  // The ten ledges. The first six lie on one another; the last four go over the way in, on posts.
  const line: P[] = [],
    /** Up on to one from the ledge before, by its four layers. Gives back where that begins, over the pit. */
    steps = (i: number, [w0, p0]: [Q, Q], [q0, q1]: [Q, Q]) => {
      const top = level(i),
        long = Math.hypot(q1[0] - p0[0], q1[1] - p0[1]),
        at = (s: number): [Q, Q] => [part(w0, q0, (s * 0.56) / long), part(p0, q1, (s * 0.56) / long)];
      for (let s = 0; s < 4; s++) {
        const [a, b] = at(3 - s),
          y0 = top - THICK + s * 0.35;
        face(m, b, a, y0, y0 + 0.35, { ...of(i), tint: ages[Math.min(13, i + (s % 2))] });
        face(m, part(b, a, 0.004), part(b, a, 0.996), y0 + 0.27, y0 + 0.35, deco({ ...k.edge, tint: 0xc4bcd0 }), 0.02);
        if (s === 3) continue;
        const [c0, d0] = at(2 - s);
        (flat(m, [a, b, d0, c0], y0 + 0.35, tread(i)), face(m, b, d0, top - THICK, y0 + 0.35, of(i)));
      }
      return at(3)[1];
    };
  for (let i = 0; i < 9; i++) {
    const [[w0, p0], [w1, p1]] = [cuts[i], cuts[i + 1]],
      top = level(i),
      under = i < 6 ? 0 : top - 1.3,
      wall: Q[] = i === 3 ? [w0, nw[1], w1] : i === 5 ? [w0, sw[0], w1] : [w0, w1];
    if (i === 3) wall.splice(1, 0, nw[0]);
    flat(m, [...wall, p1, p0], top, tread(i));
    if (under) flat(m, [w0, w1, p1, p0], under, of(1), true);
    // The cut, every cloth in it with its own round edge.
    for (let j = under ? i : 0; j <= i; j++) {
      const y = Math.max(under, j * THICK),
        h = (j + 1) * THICK - y;
      (face(m, p0, p1, y, y + h * 0.5, of(j), 0, 0.16), face(m, p0, p1, y + h * 0.5, y + h * 0.88, of(j + 2), 0.16, 0.1), face(m, p0, p1, y + h * 0.88, y + h, of(j), 0.1, 0));
    }
    const foot = steps(i, cuts[i], i ? cuts[i - 1] : [[6.4, -11.38], [7, -4.2]]);
    tube(m, [[p0[0], top + 0.02, p0[1]], [p1[0], top + 0.02, p1[1]]], 0.06, thread, { n: 4, caps: false });
    const on = (q: Q, y: number): P => ((l) => [q[0] * (1 - 0.24 / l), y, q[1] * (1 - 0.24 / l)])(Math.hypot(...q));
    (line.push(on(foot, i ? top - THICK - 0.3 : 0.6)), line.push(on(p0, top - 0.3)));
  }
  // The end of the sixth, down to the floor.
  for (let j = 0; j < 6; j++) face(m, cuts[6][1], cuts[6][0], j * THICK, (j + 1) * THICK, of(j));
  // The tenth, at his door.
  const last: Q[] = [cuts[9][0], [21.38, 11.38], [21.38, 1.4], [15.4, 1.4], [11.6, 3.4], cuts[9][1]];
  (flat(m, last, 14, tread(9)), flat(m, last, 12.7, of(1), true), steps(9, cuts[9], cuts[8]));
  for (let i = 2; i < 5; i++) (face(m, last[i + 1], last[i], 12.7, 13.5, of(9), 0, 0.14), face(m, last[i + 1], last[i], 13.5, 14, of(10), 0.14, 0));
  tube(m, last.slice(2).map(([x, z]): P => [x, 14.02, z]), 0.06, thread, { n: 4, caps: false });
  // What goes over the way in stands on.
  for (const [x, z, h] of [[-7.4, 8.6, 9.8 - 1.3], [9.2, 8.4, 12.7], [17.6, 3.6, 12.7]] as const) m.lathe(x, 0, z, [[0, 0.9], [0.4, 0.62], [h - 0.5, 0.56], [h, 0.95]], 9, { ...oak, tint: 0x6c6480 }, false);

  // The selvedge itself: one white tape, cut from the edge of them all. It begins in a heap on the floor and goes up round the pit to the last name on it.
  line.push([7.9, 12.3, 4.75], [8.6, 13.65, 4.8], [11.4, 13.65, 3.1], [15.2, 13.65, 1.16]);
  const heap = Array.from({ length: 40 }, (_, i): P => {
    const a = i * 0.52 + 0.4,
      q = 0.5 + i * 0.05 + Math.sin(i * 1.7) * 0.18;
    return [5.4 + Math.sin(a) * q, 0.6 + Math.sin(i * 0.9) * 0.14, 0.2 + Math.cos(a) * q];
  });
  const all2 = [...heap, ...line],
    selvedge = deco({ tex: 'twist', tint: 0xb42b24, glow: 0.53, uv: 0.28 });
  // The same stitch holds the little heap together and runs up each step.
  tube(m, all2, 0.034, selvedge, { n: 5, caps: false });
  // Wound on a spool, with the last few turns slipping off its foot.
  m.lathe(5.4, 0, 0.2, [[0, 0.3], [0.1, 0.41], [1.48, 0.41], [1.52, 0.52], [1.6, 0.52], [1.62, 0.1], [1.54, 0.1]], 16, { ...oak, tint: 0x996346, solid: 'wood' });
  m.lathe(5.4, 0.12, 0.2, [[0, 0.47], [1.27, 0.47]], 16, deco({ ...tape, glow: 0.3 }), false);
  tube(m, Array.from({ length: 65 }, (_, i): P => {
    const a = i * tau / 16;
    return [5.4 + 0.48 * Math.sin(a), 0.23 + i * 0.017, 0.2 + 0.48 * Math.cos(a)];
  }), 0.032, selvedge, { n: 4 });
  m.lamp(3.6, 2.9, -0.2, 0xffbd6a, 7.4, 3.1);
  for (let i = 1; i < all2.length; i++) {
    const [a, b] = [all2[i - 1], all2[i]];
    m.quad([a[0], Math.max(0.01, a[1] - 0.55), a[2]], [b[0], Math.max(0.01, b[1] - 0.55), b[2]], b, a, i < heap.length ? { ...tape, glow: 0.11 + 0.1 * Math.sin(i * 0.53) } : tape);
  }
  // The rest of it, with nobody on it yet: in under both the lower doors, and across the floor to the heap.
  for (const [way, n, bend, next] of [
    [[[21.6, 0, -5.9], [17.4, 0, -4.4], [13.4, 0, -6.2], [10.2, 0, -3.4], [10.4, 0, 0.4], [8.5, 0, 1.12]], 28, 38, 37],
    [[[0.4, 0, 11.6], [0.2, 0, 9.4], [-2.8, 0, 7.4], [-1.8, 0, 4.4], [1.6, 0, 3.9], [3.02, 0, 2.42]], 24, 34, 35],
  ] as [P[], number, number, number][]) {
    const rest = spline(way, n),
      side = (i: number, w: number): P => {
        const [a, b] = [rest[Math.max(0, i - 1)], rest[Math.min(rest.length - 1, i + 1)]],
          l = Math.hypot(b[0] - a[0], b[2] - a[2]);
        return [rest[i][0] - ((b[2] - a[2]) / l) * w, 0.03 + Math.max(0, Math.sin(i * 0.9 + w * 2)) * 0.05, rest[i][2] + ((b[0] - a[0]) / l) * w];
      };
    for (let i = 1; i < rest.length; i++) m.quad(side(i - 1, 0.29), side(i, 0.29), side(i, -0.29), side(i - 1, -0.29), { ...tape, solid: false });
    tube(m, rest.map((_, i) => side(i, 0.222)), 0.024, selvedge, { n: 5 });
    // One edge stays down. Lift the other, then lay the tape flat against the standing turn of the coil.
    const [x, h, z] = heap[bend], [u, high, v] = heap[next], sign = Math.sign(u - x),
      outer = side(rest.length - 1, 0.29 * sign), inner = side(rest.length - 1, -0.29 * sign),
      low: P = [x - sign * 0.08, 0.025, z + 0.1], top: P = [x, h, z + 0.09],
      lap: P = [mix(x, u, 0.46), mix(h, high, 0.46), mix(z, v, 0.46)],
      rows: [P, P][] = [
        [outer, inner],
        [[mix(outer[0], x, 0.5), 0.04, mix(outer[2], z, 0.35)], [mix(inner[0], x, 0.48), 0.27, mix(inner[2], z, 0.45)]],
        [low, top], [[lap[0], Math.max(0.01, lap[1] - 0.55), lap[2]], lap],
      ];
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = rows[i - 1], [d, e] = rows[i];
      m.quad(a, d, e, b, { ...tape, solid: false, glow: 0.16 - 0.04 * i });
      const floor = (p: P): P => [p[0], 0.009, p[2]];
      // The shadow can fold back over itself where the tape turns sideways.
      for (const tip of [b, d]) facing(m, [floor(a), floor(tip), floor(e), floor(e)], [x, 1, z], deco({ tex: 'plain', tint: 0x292036 }));
    }
  }

  // What the lists are lists of. The ends of nine cloths, cut off and tied, each with its name on a tag; and where the tenth was, a ring in the dust, and a tag with nothing on it.
  const cut = chance(m, 9, 9, 1, 3),
    ends = [0xc8685c, 0x6c8cc4, 0xd8b060, 0x7ca070, 0xb87ca8, 0xe0d4c0, 0x5c78a0, 0xc88c54, 0x98a8c8];
  for (let i = 0; i < 10; i++) {
    const a = 0.5 + (i / 10) * tau,
      [x, z] = [-7.6 + Math.cos(a) * 3.5, 0.1 + Math.sin(a) * 2.7],
      s = 0.86 + cut() * 0.4,
      tag = (y: number, lie: boolean) => m.at(x, 0, z, Math.atan2(-Math.cos(a), -Math.sin(a)) + (cut() - 0.5) * 0.7, () => m.quad(...((lie ? [[-0.2, y, 0.3], [0.2, y, 0.3], [0.2, y, -0.3], [-0.2, y, -0.3]] : [[-0.17, y - 0.5, 0.4], [0.17, y - 0.5, 0.4], [0.13, y, 0.3], [-0.13, y, 0.3]]) as [P, P, P, P]), { ...tape, glow: 0.3 }));
    if (i === 9) {
      for (let e = 0; e < 16; e++) m.quad(...([[0.62, e], [0.7, e], [0.7, e + 1], [0.62, e + 1]].map(([q, f]): P => [x + Math.cos((f / 16) * tau) * q, 0.02, z - Math.sin((f / 16) * tau) * q]) as [P, P, P, P]), deco({ tex: 'plain', tint: 0xc4cce8 }));
      tag(0.03, true);
      continue;
    }
    const coat: Coat = { tex: 'twist', tint: ends[i], solid: 'cloth', cell: 2 };
    m.lathe(x, 0, z, [[0, 0.5 * s], [0.5 * s, 0.24 * s], [0.62 * s, 0.24 * s], [0.95 * s, 0.4 * s], [1.3 * s, 0.56 * s], [1.36 * s, 0.4 * s], [1.3 * s, 0]], 9, coat);
    m.lathe(x, 0.48 * s, z, [[0, 0.26 * s], [0.08, 0.3 * s], [0.16 * s, 0.26 * s]], 9, tape, false);
    for (let e = 0; e < 7; e++) {
      const b = cut() * tau,
        q = (0.5 + cut() * 0.14) * s;
      m.bar([x + Math.cos(b) * q * 0.8, 1.26 * s, z + Math.sin(b) * q * 0.8], [x + Math.cos(b) * q * 1.5, (0.7 + cut() * 0.4) * s, z + Math.sin(b) * q * 1.5], 0.03, deco({ ...coat, solid: false }), 3);
    }
    tag(0.62 * s, false);
  }
  m.lamp(-7.6, 3, 0.1, 0xb8c4f4, 8, 1.5);

  // Where the lists hang, one to a ledge, each with a light of its own; and the last.
  const lists: [number, number, number][] = [[-1.6, -10.95, 0], [-7, -10.95, 0], [-12.4, -10.95, 0], [-18.9, -9.2, 0.86], [-20.95, -2.4, PI / 2], [-18.9, 9.2, 2.28], [-12.8, 10.95, PI], [-4, 10.95, PI], [5.2, 10.95, PI]];
  lists.forEach(([x, z, yaw], i) => {
    r.mark('cloth', x, level(i), z, yaw);
    // A candle on the floor before each, to the side one comes from.
    const [px, pz] = [x + Math.cos(yaw) * 2 + Math.sin(yaw) * 0.6, z - Math.sin(yaw) * 2 + Math.cos(yaw) * 0.6];
    m.lathe(px, level(i), pz, [[0, 0.26], [0.06, 0.24], [0.1, 0.09]], 7, deco(k.bears.iron), false);
    m.lathe(px, level(i) + 0.1, pz, [[0, 0.085], [0.62, 0.08], [0.63, 0]], 6, deco({ tint: 0xf0e8dc }), false);
    m.lathe(px, level(i) + 0.73, pz, [[0, 0.02], [0.09, 0.055], [0.26, 0]], 5, deco({ tint: 0xffe0b0, glow: 1 }), false);
    m.lamp(px + Math.sin(yaw) * 0.6, level(i) + 1.6, pz + Math.cos(yaw) * 0.6, i < 5 ? 0xffddb2 : 0xffcfaa, 7.4, 2.6);
    r.halo(px, level(i) + 0.88, pz, 0xffb54a, 2.32, 0.83, 0.16);
    m.lathe(px, level(i) + 0.11, pz, [[0, 0.13], [0.03, 0.27], [0.07, 0.34], [0.1, 0.346]], 12, deco({ ...k.gilt, tint: 0xdf993e, glow: 0.37, double: true }), false);
    for (let j = 0; j < 3; j++) {
      const a = i + j * 2.6, drop = 0.08 + ((j * 53 + i * 91) % 37) / 100;
      m.bar([px + 0.08 * Math.sin(a), level(i) + 0.71, pz + 0.08 * Math.cos(a)], [px + 0.085 * Math.sin(a), level(i) + 0.69 - drop, pz + 0.085 * Math.cos(a)], 0.023, deco({ tint: 0xffdfac, glow: 0.32 }), 5);
    }
  });
  r.mark('list', 17.4, 13.4, 10.95, PI);
  put(r, 'ro-page-names', 17.4, 14, 9.2);
  k.candelabra(m, r, 20.2, 14, 9.9, 2.4, { reach: 15, power: 2.6 });
  m.lamp(17.2, 16.6, 8.6, 0xffdca6, 6, 4.8);
  // Oakum's stool.
  const stool: Coat = { ...oak, tint: 0xd8b48c };
  m.lathe(14.3, 14, 9.4, [[0.62, 0.42], [0.74, 0.44], [0.76, 0]], 9, stool);
  for (const a of [0.4, 2.5, 4.6]) m.bar([14.3 + Math.sin(a) * 0.42, 14, 9.4 + Math.cos(a) * 0.42], [14.3 + Math.sin(a) * 0.26, 14.64, 9.4 + Math.cos(a) * 0.26], 0.05, stool, 5);
  // Down in the pit there is only what comes through from the stairs.
  c.lamp(m, r, 15.6, 0, -9.4, { kind: 'post', h: 3, yaw: -0.8, color: 0xffcf98, reach: 12, power: 1.7, size: 1.2 });
  for (const x of [-9, 9]) m.lamp(x, 11, -1, 0x9fafe0, 19, 1.65);
  m.lamp(5, 3.4, -0.7, 0xffe5c4, 9, 2.5);
  r.mark('spawn.ro-7', 19.76, 14.02, 6.34, -1.05);
  r.mark('spawn.ro-6', 1.2, 0.02, 4.2, PI + 0.2);
};
