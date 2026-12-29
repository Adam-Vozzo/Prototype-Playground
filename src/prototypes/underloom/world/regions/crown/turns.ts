/**
 * Ways of the Crown that aren't straight: the three rooms round the hole in its roof are made of these, each in its own stuff.
 *
 *   way     boards laid along any line, bending and sagging as it does; underside, stringers and a rope to hold are part of it
 *   round   a round floor, or a piece of one, of boards that all look to its middle
 *   gang    a gangway that hangs: two cables, boards across them with air between, tied, and a rope to hold
 *   slung   what it hangs from: two ropes from one point, one to each cable
 *   wheel   a floor round a mast: arms out from an iron on it, a rim from arm to arm, boards over them, and a collar where the mast goes through
 *   arbor   a doorway of two leaning logs with a cloth over it
 *   scales  a curved sheet between lines, covered in courses, with something under it
 */
import { beam, bears, c, chance, deco, dark, dist, duck, k, mix, shade, tube, type Coat, type Kit, type Mason, type P } from './roof';
import { mixP, sag, spline } from '../../kits/line';
import { boards, type Dark } from '../../kits/joinery';
import { hemp, silver, STAVES } from './stuff';

const S = 2.4,
  over = (p: P, up: number): P => [p[0], p[1] + up, p[2]];
/** At every point of a line: `across` metres to its right, level. */
function beside(line: P[], across: (i: number, t: number) => number): P[] {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)],
      e = line[Math.min(line.length - 1, i + 1)],
      [dx, dz] = [e[0] - a[0], e[2] - a[2]],
      l = Math.hypot(dx, dz) || 1,
      w = across(i, i / (line.length - 1));
    return [p[0] - (dz / l) * w, p[1], p[2] + (dx / l) * w];
  });
}
export interface WayOpts {
  coat?: Coat;
  under?: Coat;
  thick?: number;
  /** How many pieces it is drawn in. */
  n?: number;
  /** Which sides have a rope, seen in the direction it is laid; and its colour. */
  rail?: '' | 'l' | 'r' | 'lr';
  tint?: number;
}
/** Through these points, as smooth as rope. `w` across, or as wide as this at each of them. */
export function way(m: Mason, pts: P[], w: number | number[], o: WayOpts = {}): P[] {
  const n = o.n ?? Math.max(4, Math.round(pts.slice(1).reduce((s, p, i) => s + dist(p, pts[i]), 0) / 1.5)),
    line = pts.length > 2 ? spline(pts, n) : Array.from({ length: n + 1 }, (_, i): P => [0, 1, 2].map((q) => mix(pts[0][q], pts[1][q], i / n)) as P),
    wide = (t: number) => {
      if (typeof w === 'number') return w;
      const x = t * (w.length - 1),
        i = Math.min(w.length - 2, Math.floor(x));
      return mix(w[i], w[i + 1], x - i);
    },
    L = beside(line, (_, t) => -wide(t) / 2),
    R = beside(line, (_, t) => wide(t) / 2),
    coat: Coat = { ...(o.coat ?? duck), cell: 3 },
    under: Coat = deco({ ...(o.under ?? dark) }),
    h = o.thick ?? 0.14;
  let u = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const v = u + dist(line[i], line[i + 1]) / S,
      [a, e] = [wide(i / n) / S / 2, wide((i + 1) / n) / S / 2];
    m.quad(L[i], R[i], R[i + 1], L[i + 1], coat, [[u, -a], [u, a], [v, e], [v, -e]]);
    m.quad(over(R[i], -h), over(L[i], -h), over(L[i + 1], -h), over(R[i + 1], -h), under, [[u, a], [u, -a], [v, -e], [v, e]]);
    m.quad(over(R[i], -h), over(R[i + 1], -h), R[i + 1], R[i], under);
    m.quad(over(L[i + 1], -h), over(L[i], -h), L[i], L[i + 1], under);
    u = v;
  }
  for (const [i, s] of [[0, 1], [line.length - 1, -1]]) m.quad(...((s > 0 ? [over(L[i], -h), over(R[i], -h), R[i], L[i]] : [over(R[i], -h), over(L[i], -h), L[i], R[i]]) as [P, P, P, P]), under);
  for (const side of [-1, 1]) {
    const e = beside(line, (_, t) => side * (wide(t) / 2 - 0.16));
    tube(m, e.map((p) => over(p, -h - 0.13)), 0.15, deco({ ...dark }), { n: 5 });
    if (o.rail?.includes(side < 0 ? 'l' : 'r')) rope(m, beside(line, (_, t) => side * (wide(t) / 2 - 0.07)), o.tint);
  }
  return line;
}
/** Something to hold along a line: posts, and a rope that hangs from one to the next. */
export function rope(m: Mason, line: P[], tint = 0xb0aca0, r = 0.045, every = 2) {
  const pts: P[] = [];
  line.forEach((p, i) => {
    const post = !(i % every) || i === line.length - 1;
    if (post) m.bar(over(p, -0.2), over(p, 0.86), 0.05, deco({ ...bears.wood, tint: 0x6a5c50 }), 4, 0.04);
    pts.push(over(p, post ? 0.82 : 0.7));
  });
  tube(m, pts, r, deco({ tex: 'twist', tint, uv: 0.5 }), { n: 4, caps: false });
}
/** Round (x,y,z) from angle a0 to a1 (0 is east, a quarter north), from r0 to r1. Its boards look at the middle, or are `straight` across. */
export function round(m: Mason, x: number, y: number, z: number, r0: number, r1: number, o: { from?: number; to?: number; n?: number; thick?: number; coat?: Coat; under?: Coat; rim?: Coat; ribs?: number; lip?: number; straight?: boolean } = {}) {
  const [a0, a1] = [o.from ?? 0, o.to ?? Math.PI * 2],
    n = o.n ?? Math.max(4, Math.round(((a1 - a0) / Math.PI) * 10)),
    h = o.thick ?? 0.16,
    coat: Coat = { ...(o.coat ?? duck), cell: 3 },
    under = deco({ ...(o.under ?? dark) }),
    rim = deco({ ...(o.rim ?? { ...duck, tint: 0xf6f0e4 }) }),
    at = (a: number, r: number, up = 0): P => [x + Math.cos(a) * r, y + up, z - Math.sin(a) * r],
    whole = a1 - a0 > 6.28;
  for (let i = 0; i < n; i++) {
    const [p, q] = [mix(a0, a1, i / n), mix(a0, a1, (i + 1) / n)],
      // Laid straight in every piece, and cut to fit the next.
      mid = (p + q) / 2,
      on = (a: number, r: number): [number, number] => o.straight ? [(Math.cos(a) * r) / S, (Math.sin(a) * r) / S] : [(Math.sin(a - mid) * r) / S + i * 0.37, (Math.cos(a - mid) * r) / S],
      uv = [on(p, r0), on(p, r1), on(q, r1), on(q, r0)];
    m.quad(at(p, r0), at(p, r1), at(q, r1), at(q, r0), coat, uv);
    m.quad(at(p, r1, -h), at(p, r0, -h), at(q, r0, -h), at(q, r1, -h), under, [uv[1], uv[0], uv[3], uv[2]]);
    m.quad(at(p, r1 + 0.03, -h - 0.12), at(q, r1 + 0.03, -h - 0.12), at(q, r1 + 0.03, o.lip ?? 0.02), at(p, r1 + 0.03, o.lip ?? 0.02), rim);
    if (r0 > 0.1) m.quad(at(q, r0, -h), at(p, r0, -h), at(p, r0), at(q, r0), under);
  }
  if (!whole) for (const [a, s] of [[a0, 1], [a1, -1]]) m.quad(...((s > 0 ? [at(a, r0, -h), at(a, r1, -h), at(a, r1), at(a, r0)] : [at(a, r1, -h), at(a, r0, -h), at(a, r0), at(a, r1)]) as [P, P, P, P]), under);
  const ribs = o.ribs ?? 5;
  for (let i = 0; i < ribs; i++) {
    const a = mix(a0, a1, whole ? i / ribs : (i + 0.5) / ribs);
    beam(m, at(a, r0, -h - 0.14), at(a, r1 - 0.1, -h - 0.14), 0.24, 0.28, deco(dark));
  }
  return at;
}
export interface Gang {
  line: P[];
  /** Its two cables, at the same points. */
  left: P[];
  right: P[];
}
/** Through these points, as `way`; lighter work than that. */
export function gang(m: Mason, pts: P[], w: number[], o: { n?: number; rail?: '' | 'l' | 'r' | 'lr'; coat?: Coat; tint?: number; ends?: boolean } = {}): Gang {
  const n = o.n ?? 8,
    line = pts.length > 2 ? spline(pts, n) : Array.from({ length: n + 1 }, (_, i) => [0, 1, 2].map((q) => mix(pts[0][q], pts[1][q], i / n)) as P),
    wide = (t: number) => {
      const x = Math.min(0.9999, t) * (w.length - 1),
        i = Math.floor(x);
      return mix(w[i], w[i + 1], x - i);
    },
    edge = (out: number) => [-1, 1].map((s) => beside(line, (_, t) => s * (wide(t) / 2 + out))),
    [L, R] = edge(0),
    far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + dist(line[i - 1], line[i]));
  const long = far[far.length - 1],
    count = Math.max(2, Math.round(long / 0.44)),
    r = chance(m, ...pts[0], 23),
    coat: Coat = { ...(o.coat ?? silver), cell: 99 },
    h = 0.07,
    // d metres along, from the left cable (0) to the right (1).
    at = (d: number, s: number, up = 0): P => {
      let i = 0;
      while (i < n - 1 && far[i + 1] < d) i++;
      const t = (d - far[i]) / (far[i + 1] - far[i]),
        [a, e] = [mixP(L[i], L[i + 1], t), mixP(R[i], R[i + 1], t)],
        p = mixP(a, e, s);
      return [p[0], p[1] + up, p[2]];
    };
  for (let k = 0; k < count; k++) {
    const mid = ((k + 0.5) / count) * long,
      half = (long / count) * (0.44 + r() * 0.03),
      skew = (r() - 0.5) * 0.07,
      W = wide(mid / long),
      [s0, s1] = [-(0.04 + r() * 0.12) / W, 1 + (0.04 + r() * 0.12) / W],
      ss = [s0, 0.5 - Math.min(0.24, 0.5 / W), 0.5 + Math.min(0.24, 0.5 / W), s1],
      p = (s: number, e: 0 | 1, up = 0) => at(mid + (e ? half : -half) + skew * (s - 0.5), s, up),
      [u0, u1] = STAVES[Math.floor(r() * STAVES.length)],
      v = r(),
      V = (s: number) => v + (s * W) / 4.8,
      own = shade(coat.tint ?? 0xffffff, 0.84 + r() * 0.26);
    for (let i = 0; i < 3; i++) {
      const [a, e] = [ss[i], ss[i + 1]],
        [x, y] = [i === 1 ? 1.12 : i ? 1.12 : 0.92, i === 1 ? 1.12 : i ? 0.92 : 1.12].map((q) => shade(own, q));
      m.quad(p(a, 0), p(e, 0), p(e, 1), p(a, 1), coat, [[u0, V(a)], [u0, V(e)], [u1, V(e)], [u1, V(a)]], { tint: [x, y, y, x] });
    }
    const side: Coat = { ...coat, solid: false, tint: shade(own, 0.6) };
    m.quad(p(s1, 0, -h), p(s0, 0, -h), p(s0, 1, -h), p(s1, 1, -h), side);
    m.quad(p(s0, 0, -h), p(s1, 0, -h), p(s1, 0), p(s0, 0), side);
    m.quad(p(s1, 1, -h), p(s0, 1, -h), p(s0, 1), p(s1, 1), side);
    m.quad(p(s1, 0, -h), p(s1, 1, -h), p(s1, 1), p(s1, 0), side);
    m.quad(p(s0, 1, -h), p(s0, 0, -h), p(s0, 0), p(s0, 1), side);
    // Every third is tied, round the cable under it.
    if (k % 3 === 1) for (const s of [0, 1]) m.bar(at(mid - 0.05, s, -0.06), at(mid + 0.05, s, -0.06), 0.095, { ...hemp, tint: 0xf0ead8 }, 5);
  }
  for (const e of [L, R]) tube(m, e.map((p) => over(p, -h - 0.05)), 0.06, hemp, { n: 5 });
  if (Math.max(...w) > 2.6) tube(m, line.map((p) => over(p, -h - 0.08)), 0.09, deco(dark), { n: 5 });
  // A spar across each end, that the cables are made fast to.
  if (o.ends ?? true) for (const d of [0.12, long - 0.12]) {
    m.bar(at(d, -0.24 / wide(d / long), -h - 0.14), at(d, 1 + 0.24 / wide(d / long), -h - 0.14), 0.1, deco(dark), 6);
    for (const s of [0, 1]) m.bar(at(d, s - 0.06 / wide(d / long), -h - 0.15), at(d, s + 0.06 / wide(d / long), -h - 0.15), 0.13, hemp, 6);
  }
  const outer = edge(0.09);
  for (const s of [0, 1]) if (o.rail?.includes(s ? 'r' : 'l')) rope(m, outer[s], o.tint);
  return { line, left: L, right: R };
}
/** What a gangway hangs from: from one point a rope to each of its cables, with the knot. */
export function slung(m: Mason, from: P, g: Gang, i: number, r = 0.045) {
  for (const e of [g.left[i], g.right[i]]) {
    const foot = over(e, -0.1),
      up = mixP(foot, from, 0.34 / dist(foot, from));
    m.bar(foot, from, r, hemp, 4);
    m.bar(over(e, -0.2), up, r * 2.1, { ...hemp, tint: 0xf0ead8 }, 5, r * 1.3);
  }
}
export interface WheelOpts {
  /** Where it begins and ends, in radians (0 is east, a quarter north). Left out: all the way round. */
  from?: number;
  to?: number;
  /** The mast: how thick, and where, if not in its middle. */
  mast?: number;
  at?: [x: number, z: number];
  /** Which way its boards lie. */
  yaw?: number;
  /** Angles of its arms. */
  arms: number[];
  coat?: Coat;
  darks?: Dark[];
  worn?: { line: [x: number, z: number][]; r: number; tint: number };
}
/** Round (x, y, z), R metres out. */
export function wheel(m: Mason, x: number, y: number, z: number, R: number, o: WheelOpts) {
  const [a0, a1] = [o.from ?? 0, o.to ?? Math.PI * 2],
    whole = a1 - a0 > 6.28,
    n = Math.round((a1 - a0) / 0.3),
    [c0, s0] = [Math.cos(o.yaw ?? 0), Math.sin(o.yaw ?? 0)],
    into = ([dx, dz]: [number, number]): [number, number] => [dx * c0 - dz * s0, dx * s0 + dz * c0],
    rim = (a: number, d: number, up = 0): P => [x + Math.cos(a) * d, y + up, z - Math.sin(a) * d],
    [mx, mz] = o.at ?? [x, z],
    rad = o.mast ?? 0.54,
    stout: Coat = { ...dark, tint: 0xa09a90, solid: false, cell: 99 };
  m.at(x, y, z, o.yaw ?? 0, () =>
    boards(m, Array.from({ length: whole ? n : n + 1 }, (_, i) => into([Math.cos(mix(a0, a1, i / n)) * R, -Math.sin(mix(a0, a1, i / n)) * R])), 0, {
      coat: o.coat ?? silver,
      planks: STAVES,
      size: 4.8,
      under: { ...dark, tint: 0x8a8c94 },
      wide: 0.5,
      thick: 0.1,
      gap: 0.022,
      ragged: 0.07,
      darks: [{ at: into([mx - x, mz - z]), r: rad + 0.9, k: 0.6 }, ...(o.darks ?? []).map((d) => ({ ...d, at: into(d.at as [number, number]), to: d.to && into(d.to as [number, number]) }))],
      worn: o.worn && { ...o.worn, line: o.worn.line.map(into) },
    }));
  // The arms, each on a knee of its own, both let into irons on the mast; and the rim, from one to the next.
  for (const a of o.arms) {
    const [dx, dz] = [Math.cos(a), -Math.sin(a)],
      root = (up: number): P => [mx + dx * rad * 0.8, y + up, mz + dz * rad * 0.8];
    beam(m, root(-0.24), rim(a, R - 0.2, -0.22), 0.22, 0.24, stout);
    m.bar(root(-3.3), rim(a, R * 0.62, -0.32), 0.14, stout, 6, 0.11);
  }
  o.arms.forEach((a, i) => {
    const e = o.arms[(i + 1) % o.arms.length];
    if (i < o.arms.length - 1 || whole) beam(m, rim(a, R - 0.55, -0.2), rim(e, R - 0.55, -0.2), 0.14, 0.18, stout);
  });
  for (const [lo, hi] of [[-3.6, -3.1], [-0.42, -0.1]]) m.bar([mx, y + lo, mz], [mx, y + hi, mz], rad + 0.05, { ...bears.iron, solid: false, cell: 99 }, 9);
  m.bar([mx, y, mz], [mx, y + 0.13, mz], rad + 0.17, { ...stout, tint: 0xb8b0a4 }, 9, rad + 0.1);
  return rim;
}
/** Two logs that lean, one across, lashed, and a cloth against the rain: a doorway for a room that has no walls. */
export function arbor(m: Mason, r: Kit, id: string, o: { cloth?: number; lash?: number; wood?: Coat; lamp?: boolean; spread?: number; wraps?: number } = {}) {
  const q = r.doors[id],
    wood: Coat = { ...(o.wood ?? { ...dark, tint: 0x9a7a66 }), cell: 99 };
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    const [w, h] = [q.wide / 2, q.high],
      low = q.at[1] > 0.5 ? -0.5 : 0,
      // How far its feet stand out: less, where a wide mouth has the end of the room beside it.
      f_ = o.spread ?? 1;
    for (const s of [-1, 1]) {
      m.bar([s * (w + 0.62 * f_), low, 0.34], [s * (w + 0.2), h + 1.1, 0.3], 0.27, wood, 7, 0.17);
      m.bar([s * (w + 1 * f_), low, 1.5], [s * (w + 0.26), h + 0.5, 0.4], 0.14, wood, 5, 0.1);
      if (o.wraps) {
        const turns = o.wraps;
        const loops = Array.from({ length: 12 * turns + 1 }, (_, i): P => {
          const a = i * Math.PI / 6;
          return [s * (w + 0.3 + Math.cos(a) * 0.27), h + 0.22 + i * 0.012, 0.33 + Math.sin(a) * 0.28];
        });
        tube(m, loops, 0.072, deco({ tex: 'twist', tint: o.lash ?? 0xc8402e, uv: 0.4 }), { n: 5 });
      } else tube(m, [[s * (w + 0.34), h + 0.28, 0.05], [s * (w + 0.34), h + 0.5, 0.62], [s * (w + 0.3), h + 0.62, 0.05], [s * (w + 0.32), h + 0.36, 0.62]], 0.06, deco({ tex: 'twist', tint: o.lash ?? 0xc8402e, uv: 0.4 }), { n: 5 });
    }
    m.bar([-w - 1 * f_, h + 0.38, 0.34], [w + 1.1 * f_, h + 0.56, 0.34], 0.19, wood, 7, 0.15);
    // The cloth: over the log and out, held at two corners.
    const [N, M] = [4, 3],
      f = (u: number, v: number): P => [(u - 0.5) * (q.wide + 1.7 * f_) * (1 + 0.1 * v), h + 0.86 + v * 0.12 - Math.sin(u * Math.PI) * 0.2 * v, 0.2 + v * 1.7];
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        const [u0, u1, v0, v1] = [i / N, (i + 1) / N, j / M, (j + 1) / M];
        m.quad(f(u0, v1), f(u1, v1), f(u1, v0), f(u0, v0), { tex: 'awning', tint: o.cloth ?? 0xd8503c, solid: false, double: true, cell: 99 });
      }
    for (const s of [-1, 1]) m.bar([s * (w + 1 * f_), low, 2.1], f(s > 0 ? 1 : 0, 1), 0.06, wood, 4);
    m.zone('shelter', 0, 0, 1, q.wide + 2, h + 1, 2);
    if (o.lamp ?? true) c.lamp(m, r, w + 0.5, h - 0.1, 0.6, { kind: 'wall', color: k.hue.glow, reach: 8, power: 1.2 });
  });
}
/** Courses over a sheet of lines: `rows[j][i]`, from its foot to its head, each line from left to right as one looks at it from outside. */
export function scales(m: Mason, rows: P[][], coat: Coat, o: { thick?: number; under?: Coat | false; edge?: Coat; skip?: (j: number, i: number) => boolean } = {}) {
  const h = o.thick ?? 0.16,
    edge = deco({ ...(o.edge ?? { ...coat, tint: shade(coat.tint ?? 0xffffff, 1.6) }) }),
    under: Coat = deco({ ...(o.under || dark) }),
    J = rows.length - 1,
    I = rows[0].length - 1,
    gone = (j: number, i: number) => j < 0 || i < 0 || j >= J || i >= I || !!o.skip?.(j, i),
    down = (p: P): P => [p[0], p[1] - h, p[2]];
  let v = 0;
  for (let j = 0; j < J; j++) {
    const v1 = v + dist(rows[j][I >> 1], rows[j + 1][I >> 1]) / S;
    let u = 0;
    for (let i = 0; i < I; i++) {
      const [a, b, e, d] = [rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]],
        u1 = u + dist(a, b) / S;
      if (!gone(j, i)) {
        const uv: [number, number][] = [[u, v], [u1, v], [u1, v1], [u, v1]];
        m.quad(a, b, e, d, { cell: 3, ...coat }, uv);
        if (o.under !== false) m.quad(down(b), down(a), down(d), down(e), under, [uv[1], uv[0], uv[3], uv[2]]);
        for (const [p, q, out] of [[a, b, gone(j - 1, i)], [b, e, gone(j, i + 1)], [e, d, gone(j + 1, i)], [d, a, gone(j, i - 1)]] as const) if (out) m.quad(down(p), down(q), q, p, edge);
      }
      u = u1;
    }
    v = v1;
  }
}
export { sag, spline };
