/**
 * The Fringe: the edge of the cloth. It ends in the middle of this room, overhead, and what is left of every thread in it hangs out of the hem and
 * blows away towards the white. Under it, out through it and back, and up, goes the last road, a braid of five cords, with a lamp at every bend.
 * Everything is pale and moves the same way; only the bindings are red.
 */
import { flags } from './hemwork';
import { blend } from './dress';
import { c, k, marks, way, type Coat, type Mason, type P, type ShapeKit } from './bits';

/** The road, from the shaft up to the Drifts: the middle of its top. */
export const fringeRoad = way([[-22, 0, -0.7], [-15, 0.4, -0.9], [-4, 2.6, -3], [6, 5.4, -8.6], [15, 8.6, -7], [17.4, 11.2, 2], [12, 14, 11], [2, 16.6, 14.4], [-8, 19, 10], [-9, 20.8, 2], [-1, 22, -3.4], [9, 22.8, -3.4], [16.4, 23.8, 1], [17.6, 25.4, 12], [17.3, 26, 22]], 3);

const CREAM = 0xffe2b4,
  LILAC = 0xd4c4f0,
  RED = 0xe0523c,
  PLUM = 0x7c4c84,
  SLATE = 0x4c5c9c,
  LOUD = 0xff3a24;
/** Which way it blows, level, and how hard: how far the end of a thread has gone sideways for each metre it is long. */
const WIND: [number, number] = [0.42, 0.9];
const yarn: Coat = { tex: 'roving', solid: false, cell: 99, glow: 0.42 },
  loose: Coat = { ...yarn, double: true, sway: true },
  pole: Coat = { tex: 'twist', tint: 0xf4e4d0, solid: false, cell: 99, glow: 0.2 };

/** Height of the cloth overhead (the hill it comes out of begins at 29), and where it stops: a hem that has never been straight. */
const hem = (x: number) => 13.4 + Math.sin(x * 0.23 + 1) * 1.5 + Math.sin(x * 0.61) * 0.7,
  sheet = (x: number, z: number) => 28.35 + Math.sin(x * 0.34 + z * 0.16) * 0.3 + Math.sin(z * 0.42 - 0.6) * 0.22 - (x < 11 ? 0.8 : 0) * Math.max(0, 1 - (hem(x) - z) / 6) ** 2;

/** How far a thing hanging from `y` at (x, z) may come down before the road is there, or somebody's head. */
const room = (x: number, y: number, z: number, wide: number) => {
  let low = -30;
  for (const q of ROADS) for (const p of q) if (p[1] < y - 2 && Math.hypot(p[0] - x, p[2] - z) < 2.6 + wide) low = Math.max(low, p[1] + 4.6);
  return y - low;
};
const SIDE = way([[18.3, 0, -22], [18.3, 0.3, -19.4], [17.8, 3.7, -15], [14.2, 8.3, -9.3]], 2.4),
  ROADS = [fringeRoad, SIDE];

/** A thread, or a hank of them, let go: from `at` down, further and further along the wind. */
function blown(m: Mason, at: P, long: number, w: number, tint: number, o: { glow?: number; turn?: number; wind?: number; n?: number; fan?: [number, number] } = {}) {
  const n = o.n ?? Math.max(1, Math.round(long / 5)),
    yaw = o.turn ?? 0,
    e: P = [Math.cos(yaw), 0, Math.sin(yaw)],
    p = (t: number): P => {
      const s = (o.wind ?? 0.42) * long * t ** 1.8,
        f = long * 0.2 * Math.sqrt(t);
      return [at[0] + WIND[0] * s + (o.fan?.[0] ?? 0) * f, at[1] - long * (t - 0.1 * t * t), at[2] + WIND[1] * s + (o.fan?.[1] ?? 0) * f];
    },
    half = (t: number) => (w / 2) * (t < 0.3 ? 0.62 + t * 1.27 : 1),
    // The wind has more of it the further down (look/materials.ts), and the last of it is single threads.
    sheets = long > 5 ? 3 : 2,
    body = 0.68;
  for (let i = 0; i <= n; i++) {
    const end = i === n,
      [t0, t1] = end ? [body, 1] : [(i / n) * body, ((i + 1) / n) * body],
      [q, l, wa, wb] = [p(t0), p(t1), half(t0), half(t1) * (end ? 1.1 : 1)],
      on = (o: P, u: number): P => [o[0] + e[0] * u, o[1], o[2] + e[2] * u],
      v = (t: number) => (end ? (t === 1 ? -sheets : 1 - sheets) : ((1 - sheets) * t) / body),
      W = end ? 1 : Math.max(0.5, w * 0.5);
    m.quad(on(l, -wb), on(l, wb), on(q, wa), on(q, -wa), { ...loose, ...(o.glow && { glow: o.glow }), ...(end && { tex: 'threads' }), tint: c.shade(tint, 1 - t0 * 0.05) }, [[0, v(t1)], [W, v(t1)], [W, v(t0)], [0, v(t0)]]);
  }
}
/** A tassel as long as a house, streaming. `x, y, z`: its eye, `h` its length. */
function tassel(m: Mason, x: number, y: number, z: number, h: number, tint: number, o: { cord?: number; bind?: number } = {}) {
  const w = h * 0.15,
    head = h * 0.2;
  if (o.cord) m.bar([x, y, z], [x, y + o.cord, z], 0.12, pole, 4);
  c.turned(m, x, y - head, z, [[0, w * 0.6], [head * 0.2, w * 0.95], [head * 0.55, w], [head * 0.86, w * 0.6], [head, w * 0.16]], 10, { ...yarn, tint, solid: 'cloth' }, { caps: false });
  c.turned(m, x, y - head * 1.3, z, [[0, w * 0.66], [head * 0.06, w * 0.78], [head * 0.28, w * 0.78], [head * 0.34, w * 0.6]], 10, { tex: 'plain', tint: o.bind ?? RED, solid: false, cell: 99, glow: 0.2 }, { caps: false });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    blown(m, [x + Math.cos(a) * w * 0.5, y - head * 1.25, z + Math.sin(a) * w * 0.5], (h - head) * (0.86 + ((i * 5) % 4) * 0.06), w * 1, c.shade(tint, 0.9 + ((i * 7) % 5) * 0.035), { turn: a + Math.PI / 2, wind: 0.34, fan: [Math.cos(a), Math.sin(a)], n: 2 });
  }
}

/** Five cords side by side, laid up long before there was anywhere to go, and bound across with red. */
function braid(m: Mason, r: ShapeKit, pts: P[], w: number, o: { lamps?: number; bands?: number } = {}) {
  const n = 5,
    side = pts.map((_, i): [number, number] => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
    }),
    at = (i: number, u: number, h: number): P => [pts[i][0] + side[i][0] * u, pts[i][1] + h, pts[i][2] + side[i][1] * u],
    each = w / n,
    tone = [0xb4c4ee, 0xffe8c0, 0xffd4ac, 0xffe8c0, 0xb4c4ee],
    /** The higher, the whiter: it is the day one is climbing into. */
    day = (y: number) => Math.min(1, Math.max(0, (y - 12) / 12));
  let run = 0;
  const thick = 0.62;
  for (let i = 1; i < pts.length; i++) {
    const long = c.dist(pts[i - 1], pts[i]),
      v = [run / 2.2, (run + long) / 2.2],
      // What bears: its back, its belly and its flanks.
      hid: Coat = { ...yarn, tint: blend(0xf0d4b4, 0xfff0dc, day(pts[i][1])), glow: 0.3 + 0.4 * day(pts[i][1]), solid: 'cloth' },
      q = (u0: number, h0: number, u1: number, h1: number, coat: Coat, uv?: [number, number]) =>
        m.quad(at(i - 1, u1, h1), at(i, u1, h1), at(i, u0, h0), at(i - 1, u0, h0), coat, uv && [[uv[1], v[0]], [uv[1], v[1]], [uv[0], v[1]], [uv[0], v[0]]]);
    q(-w / 2, -0.04, w / 2, -0.04, hid);
    q(w / 2 - 0.3, -thick, -w / 2 + 0.3, -thick, { ...hid, tint: 0x9c90a8 });
    q(-w / 2 + 0.3, -thick, -w / 2, 0, { ...hid, tint: 0xb4a8bc });
    q(w / 2, 0, w / 2 - 0.3, -thick, { ...hid, tint: 0xb4a8bc });
    for (let j = 0; j < n; j++) {
      const u = -w / 2 + j * each,
        coat = (k0: number): Coat => ({ tex: 'roving', tint: c.shade(blend(tone[j], 0xfff8ec, day(pts[i][1]) * 0.6), k0 + (1.04 - k0) * day(pts[i][1]) * 0.5), solid: false, cell: 99, glow: 0.42 + 0.72 * day(pts[i][1]) });
      for (const [p0, h0, p1, h1, t0, k0] of [[0, 0.01, 0.26, 0.11, 0, 0.84], [0.26, 0.11, 0.74, 0.11, 0.3, 1], [0.74, 0.11, 1, 0.01, 0.7, 0.9]]) q(u + p0 * each, h0, u + p1 * each, h1, coat(k0), [t0, t0 + 0.34]);
    }
    // The ends of what it was cut from, down the side the wind is going.
    for (const s of [-1, 1]) {
      const lee = side[i][0] * s * WIND[0] + side[i][1] * s * WIND[1];
      for (let j = 0; j < (lee > 0 ? 2 : 1); j++) {
        const a = c.mixP(at(i - 1, (s * w) / 2, -0.16 - j * 0.07), at(i, (s * w) / 2, -0.16 - j * 0.07), (j + 0.4) / 2);
        blown(m, a, 1.7 + ((i * 7 + j * 3) % 5) * 0.5, 1.1, c.shade(j ? CREAM : LILAC, 0.94), { turn: Math.atan2(side[i][0], -side[i][1]) + Math.PI, wind: lee > 0 ? 0.9 : 0.3, n: 1 });
      }
    }
    run += long;
    const bands = o.bands ?? 4;
    if (i % bands === bands - 2) {
      const X = (u: number, h: number, e: number): P => {
        const p = at(i, u, h);
        return [p[0] - side[i][1] * e, p[1], p[2] + side[i][0] * e];
      };
      for (const [u0, h0, u1, h1] of [[-w / 2 - 0.06, 0.02, -w / 2 + 0.24, 0.15], [-w / 2 + 0.24, 0.15, w / 2 - 0.24, 0.15], [w / 2 - 0.24, 0.15, w / 2 + 0.06, 0.02], [w / 2 + 0.06, 0.02, w / 2 - 0.26, -thick - 0.05], [w / 2 - 0.26, -thick - 0.05, -w / 2 + 0.26, -thick - 0.05], [-w / 2 + 0.26, -thick - 0.05, -w / 2 - 0.06, 0.02]]) m.quad(X(u1, h1, 0.16), X(u1, h1, -0.16), X(u0, h0, -0.16), X(u0, h0, 0.16), { tex: 'plain', tint: RED, solid: false, cell: 99, glow: 0.14 });
    }
  }
  for (const [i, s] of [[0, 1], [pts.length - 1, -1]] as const) m.quad(at(i, (-w / 2) * s, 0), at(i, (w / 2) * s, 0), at(i, (w / 2 - 0.3) * s, -thick), at(i, (-w / 2 + 0.3) * s, -thick), { ...yarn, tint: 0xb4a8bc, solid: 'cloth' });
  if (o.lamps)
    for (let i = 3; i < pts.length - 2; i += o.lamps) {
      // Outside the edge, on a bracket of its own, so that it never stands between the road and whoever looks along it.
      const s = side[i][0] * (pts[i][0] - 2) + side[i][1] * pts[i][2] > 0 ? 1 : -1,
        p = at(i, s * (w / 2 + 0.5), -0.1);
      m.bar(at(i, s * (w / 2 - 0.6), -0.4), at(i, s * (w / 2 + 0.75), -0.26), 0.16, pole, 5);
      k.light(m, r, p[0], p[1], p[2], { kind: 'post', h: 3, size: 1.4, tint: 0x8c7884, color: 0xffc070, power: 2.6, reach: 11 });
      r.halo(p[0], p[1] + 2, p[2], 0xffc474, 6, 0.75, 0.08);
    }
}

/** The cloth, from underneath, with the day in it; and the beam it is thrown over. */
function cloth(m: Mason) {
  const nx = 22,
    nz = 11,
    pt = (i: number, j: number): P => {
      const x = -22 + (i / nx) * 44,
        z = -22 + ((hem(x) + 22) * j) / nz;
      return [x, sheet(x, z), z];
    };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++)
      m.quad(pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1), { ...yarn, tint: blend(0xc8b8e8, [0xffd8a4, 0xffe4b8, 0xffd09c][(i * 2) % 3], (j / nz) ** 0.8), glow: 0.62 + (j / nz) * 0.62 }, [[i / 1.6, j / 2], [(i + 1) / 1.6, j / 2], [(i + 1) / 1.6, (j + 1) / 2], [i / 1.6, (j + 1) / 2]]);
  // Round the beam, down to its underside; and from there it hangs open.
  for (let i = 0; i < 8; i++) {
    const wrap: Coat = { ...yarn, tint: blend(0xf8d4b4, 0xfff4e0, i / 7), glow: 0.6 + i * 0.1 };
    const [z0, z1] = [-22 + i * 5.5, -16.5 + i * 5.5],
      sag = (z: number) => 25.6 - 0.35 * Math.abs(Math.sin(z * 0.57));
    m.quad([3.7, sag(z0), z0], [3.7, sag(z1), z1], [3.8, 29, z1], [3.8, 29, z0], wrap);
    m.quad([12.3, sag(z1), z1], [12.3, sag(z0), z0], [12.2, 29, z0], [12.2, 29, z1], { ...wrap, tint: 0xffe0b4 });
    m.quad([3.7, sag(z0), z0], [12.3, sag(z0), z0], [12.3, sag(z1), z1], [3.7, sag(z1), z1], { ...wrap, tint: blend(0xc8b4dc, 0xffecd8, i / 7) });
  }
  // The hem: a cord in it, red where it was mended, and everything that was ever woven into it coming out.
  const edge = Array.from({ length: 45 }, (_, i): P => {
    const x = -22 + i;
    return [x, sheet(x, hem(x)) - 0.05, hem(x)];
  });
  c.tube(m, edge, 0.13, { ...pole, tint: 0xfff4e4 }, { n: 5 });
  const rnd = c.chance(m, 2, 7, 1, 8);
  for (let i = 0; i < 46; i++) {
    const x = -21.6 + i * 0.96 + rnd() * 0.4,
      z = hem(x),
      y = sheet(x, z),
      long = Math.min(room(x, y, z, 1.6) * 0.86, 4.5 + rnd() * 5 + (i % 3 === 0 ? 9 : 0) + (i % 7 === 0 ? 6 : 0));
    if (long < 1.6 || (x > 3 && x < 13 && long < 3)) continue;
    blown(m, [x, y, z], long, 0.9 + rnd() * 0.9, c.shade(c.pick(rnd, [CREAM, blend(LILAC, PLUM, 0.4), blend(LILAC, SLATE, 0.4), 0xffccb0]), 0.9 + rnd() * 0.12), { turn: (rnd() - 0.5) * 0.9 });
  }
  // Where the road goes through under the beam, somebody has hung out red: from half way down one sees where one is going.
  for (const [z, long, w, x] of [[-7.6, 13, 2.6, 3.1], [-9.3, 10.4, 2.2, 3.35], [0.7, 14, 2.6, 3.1], [2.5, 11, 2.2, 3.35]]) blown(m, [x, 28.4, z], long, w, z === -9.3 || z === 2.5 ? c.shade(LOUD, 0.82) : LOUD, { turn: Math.PI / 2, wind: 0.13, n: 4 });
  // And off the beam, on the side the wind goes.
  for (let i = 0; i < 20; i++) {
    const z = -21 + i * 2.15 + rnd(),
      long = Math.min(room(12.4, 25.6, z, 1.4) * 0.86, 3 + rnd() * 6);
    if (long > 1.4) blown(m, [12.3, 25.6, z], long, 1 + rnd() * 0.8, c.shade(c.pick(rnd, [CREAM, LILAC]), 0.92 + rnd() * 0.1), { turn: Math.PI / 2 + (rnd() - 0.5) * 0.7 });
  }
}

/** Two cables, out to the Drifts, and the cords by which the road hangs: from them, from the cloth, or from the road over itself. */
function hung(m: Mason) {
  const cable = (z: number, x: number) => 29.9 - 1.3 * Math.sin(((x + 22) / 44) * Math.PI) + z * 0.02;
  for (const z of [10, 17]) c.tube(m, Array.from({ length: 12 }, (_, i): P => [-22 + i * 4, cable(z, -22 + i * 4), z]), 0.3, { ...pole, tint: 0xfff0dc }, { n: 5 });
  fringeRoad.forEach((p, i) => {
    if (i % 4 !== 1 || i > fringeRoad.length - 3) return;
    const [a, b] = [fringeRoad[Math.max(0, i - 1)], fringeRoad[i + 1]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    for (const s of [-1, 1]) {
      const [x, z] = [p[0] - ((b[2] - a[2]) / l) * s * 2.25, p[2] + ((b[0] - a[0]) / l) * s * 2.25],
        over = fringeRoad.filter((q) => q[1] > p[1] + 4 && Math.hypot(q[0] - x, q[2] - z) < 3).sort((q, t) => q[1] - t[1])[0],
        to: P = over ? [x, over[1] - 0.5, z] : x > 3.7 && x < 12.3 ? [x, 25.6, z] : z < hem(x) ? [x, sheet(x, z), z] : [x + 0.4, cable(z, x), Math.abs(z - 10) < Math.abs(z - 17) ? 10 : 17];
      // Four of them pass close by the road higher up: a way for whoever is in a hurry, with knots in it. The rest end under it, or in nothing.
      const up = p[1] < 12 && [[1.7, -9.2], [15.4, -9.5], [13, -5.7], [19.5, 3.1]].some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.3);
      if (to[1] > p[1] + 1) k.cord(m, [x, p[1] - 0.3, z], to, { r: up ? 0.11 : 0.085, tint: 0xffecd4, ...(up ? { hold: 'pole', knots: 5 } : {}) });
    }
  });
}

/** The braid goes to ground here. The last loops of roving are packed against
 * the bank around the latch, held together by the same red tape as the road. */
function eye(m: Mason, r: ShapeKit) {
  const { at: [x, , z], high, wide } = r.doors['th-13'],
    tones = [SLATE, LILAC, CREAM, 0xbba998, 0xd8c098, 0xa9989c, 0xb49f8c],
    radius = (i: number) => 0.5 + i * 0.035,
    loop = (i: number, t: number): P => {
      const a = t * Math.PI, c0 = Math.cos(a), s = Math.sin(a),
        // The right leg is pinched into the corner of the bank.
        span = wide / 2 + 0.56 + (c0 > 0 ? 0.26 : 0.68) * i,
        side = span * Math.sign(c0) * Math.abs(c0) ** (c0 > 0 ? 0.57 - i * 0.056 : 0.64);
      // Fold the outer turns forward along the bank, where the braid pulls away.
      const fold = Math.max(0, i - 3) * Math.min(1, Math.max(0, c0 - 0.16) * 1.8);
      return [x + side, -0.32 + (high + 1.27 + i * 0.86) * s ** 0.48, z + 0.2 + 0.48 * s + 0.1 * Math.sin(3 * a + i) + 0.85 * fold];
    };
  for (const [i, tint] of tones.entries())
    c.tube(m, Array.from({ length: 21 }, (_, j) => loop(i, j / 20)), radius(i), { ...yarn, tint, glow: 0.23 }, { n: 8 });
  for (const t of [0.5, 0.55]) {
    const start = loop(0, t), end = loop(6, t);
    const p = (v: number) => c.spline([[start[0] + v, start[1] - 0.47, z], [start[0] + v, start[1] - 0.57, start[2]], [start[0] + v, start[1] - 0.44, start[2] + 0.43], ...tones.map((_, i): P => {
      const q = loop(i, t);
      return [q[0] + v, q[1], q[2] + radius(i) + 0.06];
    }), [end[0] + v, end[1] + 0.58, end[2] + 0.55], [end[0] + v, end[1] + 0.78, end[2]], [end[0] + v, end[1] + 0.52, z]], 30);
    const l = p(-0.14), h = p(0.14);
    for (let i = 1; i < l.length; i++) m.quad(l[i - 1], h[i - 1], h[i], l[i], { ...yarn, tex: 'cloth', double: true, tint: RED });
  }
  m.lamp(x, high + 0.24, z + 1.8, 0xffd09c, 8, 1.8);
}

/** 44 x 32 x 44, open. In at the west, y 0; from the Jaw Run at the north, y 0; on to the Drifts at the south, y 26. */
export function fringe(m: Mason, r: ShapeKit) {
  cloth(m);
  eye(m, r);
  flags(m, r, fringeRoad);
  braid(m, r, fringeRoad, 4.6, { lamps: 6 });
  braid(m, r, SIDE, 3.6, { bands: 6 });
  hung(m);
  // Seven that were finished properly, and are the last. Two come down over the road, and it is still in their lee.
  // Three were dyed before that: near, dark, and the rest is paler for it. It has come off on the ones behind them.
  for (const [x, y, z, h, tint] of [[6.6, 25, -10.2, 14, blend(CREAM, PLUM, 0.34)], [-14.4, 27.6, 4.6, 14.5, PLUM], [-16.6, 27.8, -10, 19, blend(LILAC, SLATE, 0.55)], [-5, 27.6, -15, 15, blend(LILAC, PLUM, 0.55)], [20.2, 27.4, -12.4, 13, blend(LILAC, PLUM, 0.36)], [-3.4, 27.8, 18.4, 13, SLATE], [4.6, 24.6, 5.4, 15, PLUM], [21, 27.8, 9.4, 11, blend(CREAM, SLATE, 0.3)]] as const) {
    const cord = Math.max(0.4, 28.6 - y);
    tassel(m, x, y, z, Math.min(h, room(x, y, z, 1) + (z > 0 && x < -10 ? 9 : 0)), tint, { cord });
  }
  m.zone('shelter', 6, 5, -8.6, 8, 4, 6);
  // The Drifts begin: whatever is lighter than air has blown against their wall, and lies as high as it can.
  const e = r.doors['dr-road'].at,
    rnd = c.chance(m, 9, 9, 1);
  for (let x = -7; x < 22; x += 0.95) if (Math.abs(x - e[0]) > 2.4) blown(m, [x, 31.6, 21.7 - rnd() * 0.3], 6 + rnd() * 10, 1.3 + rnd() * 0.7, c.shade(c.pick(rnd, [CREAM, LILAC, 0xfff0d8]), 0.94 + rnd() * 0.08), { wind: 0.01, glow: 1 });
  // And over the wall itself, as white as it gets: what the road ends in is the brightest thing there is.
  const snow = (x0: number, x1: number, y0: number, y1: number, k0: number) => m.quad([x1, y0, 21.86], [x0, y0, 21.86], [x0, y1, 21.86], [x1, y1, 21.86], { ...yarn, tint: c.shade(0xfff6e6, k0), glow: 1.32 }, [[0, y0 / 4], [(x1 - x0) / 4, y0 / 4], [(x1 - x0) / 4, y1 / 4], [0, y1 / 4]]);
  for (let x = 6; x < 22; x += 2) {
    const [a, b] = [Math.min(x, 22), Math.min(x + 2, 22)],
      [l, h] = [e[0] - 1.5, e[0] + 1.5],
      k0 = 0.94 + ((x * 3) % 4) * 0.02;
    for (const [p, q] of [[a, Math.min(b, l)], [Math.max(a, h), b]]) if (q > p) snow(p, q, 21, 31.8, k0);
    if (Math.min(b, h) > Math.max(a, l)) snow(Math.max(a, l), Math.min(b, h), e[1] + 3.2, 31.8, k0), snow(Math.max(a, l), Math.min(b, h), 21, e[1] - 0.1, k0);
  }
  // East of the last of the road there is nothing but air, and a row of threads to keep the wind off it.
  c.tube(m, [[21.6, 31, 8], [21.6, 30.5, 15], [21.6, 31, 21.8]], 0.12, pole, { n: 5 });
  for (let z = 8.6; z < 21.8; z += 0.95) blown(m, [21.2 + rnd() * 0.5, 30.6, z], 6.4 + rnd() * 3.4, 1.4 + rnd() * 0.5, c.shade(c.pick(rnd, [0xfff4e0, 0xfff4e0, 0xfff4e0]), 0.96 + rnd() * 0.06), { wind: 0.12, turn: Math.PI / 2, glow: 1.2 });
  m.lamp(e[0], e[1] + 4, 17, 0xfff0d8, 18, 4);
  r.halo(e[0], e[1] + 2, 21, 0xfff4e4, 11, 0.7, 0.05);
  for (const [dx, dz, w, h] of [[-3.4, -4.6, 2.2, 0.7], [2.6, -5.4, 1.7, 0.5]]) k.heap(m, e[0] + dx * 0.55, e[1] - 0.1, e[2] + dz, w, 1.6, h, { tint: 0xffffff, tufts: 0 });
  r.mark('lint', -16, 0.6, -0.9);
  r.mark('heddle', ...fringeRoad[Math.round(fringeRoad.length * 0.72)]);
  fringeRoad.forEach((p, i) => i % 3 === 1 && r.mark('farthing', ...p));
  marks(r, 'nib', [fringeRoad[6], fringeRoad[12], fringeRoad[20]]);
}
