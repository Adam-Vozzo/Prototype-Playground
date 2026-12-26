/**
 * The quiet cloth of Mothwood: big plain pieces, so that one patterned one is loud. Everything here is brushed wool with nothing on it; what is to
 * be seen is how it hangs, where it is thin and what comes through.
 *
 *   eaten    a sheet with real holes in it, their edges cut along a line and not along the cells
 *   drapes   one side of a room, hung from top to bottom in deep folds, parted at its doors
 *   gather   a trunk: cloth drawn together into a column, that opens again under the roof of a room
 *   coat     somebody's, on its hanger, twelve metres long: open in front and vented behind, so there is a way through it
 *   nibble   a hole no bigger than a fist, with light in it
 *   stitching  running stitches along a way, and the ones that have come out
 */
import { c, mix, smooth, type Coat, type Ground, type Mason, type P, type ShapeKit } from './wood';

const tau = Math.PI * 2;
export type Hole = { u: number; v: number; r: number };
/** What it is all made of. */
export const WOOL = 'roving' as const;
const wool = (tint: number, more: Coat = {}): Coat => ({ tex: WOOL, tint, solid: 'cloth', cell: 99, ...more });
/** One colour to another, `t` 0..1. */
export const blend = (a: number, b: number, t: number) => {
  const q = Math.max(0, Math.min(1, t));
  return [16, 8, 0].reduce((v, s) => v | (Math.round(mix((a >> s) & 255, (b >> s) & 255, q)) << s), 0);
};
/** How far a point is outside the nearest hole, in the units of the holes. No hole that something has eaten is round. */
export function outside(holes: readonly Hole[], u: number, v: number) {
  let far = 99;
  for (const [i, h] of holes.entries()) {
    const a = Math.atan2(v - h.v, u - h.u),
      ragged = 1 + 0.2 * Math.sin(a * 3 + i * 2.1) + 0.13 * Math.sin(a * 5 + i * 4.7) + 0.09 * Math.sin(a * 9 + i);
    far = Math.min(far, Math.hypot(u - h.u, v - h.v) - h.r * ragged);
  }
  return far;
}
/** A grid of cloth, `at` its corners; where `keep` is below nought there is none. Seen from the side on which u goes right and v up. */
export function eaten(m: Mason, us: number[], vs: number[], at: (u: number, v: number) => P, keep: (u: number, v: number) => number, coat: (u: number, v: number, near: number, v0: number, v1: number) => Coat | null, uv: (u: number, v: number) => [number, number] = (u, v) => [u / 3, v / 3]) {
  type C = [u: number, v: number, k: number];
  const rows = vs.map((v) => us.map((u): C => [u, v, keep(u, v)]));
  for (let j = 1; j < vs.length; j++)
    for (let i = 1; i < us.length; i++) {
      const q = [rows[j - 1][i - 1], rows[j - 1][i], rows[j][i], rows[j][i - 1]];
      if (q.every((p) => p[2] <= 0)) continue;
      const near = (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4,
        paint = coat((us[i - 1] + us[i]) / 2, (vs[j - 1] + vs[j]) / 2, near, vs[j - 1], vs[j]);
      if (!paint) continue;
      let ring = q;
      if (q.some((p) => p[2] <= 0)) {
        ring = [];
        q.forEach((a, n) => {
          const b = q[(n + 1) % 4];
          if (a[2] > 0) ring.push(a);
          if (a[2] > 0 !== b[2] > 0) {
            const t = a[2] / (a[2] - b[2]);
            ring.push([mix(a[0], b[0], t), mix(a[1], b[1], t), 0]);
          }
        });
      }
      for (let n = 1; n < ring.length - 1; n += 2) {
        const f = [ring[0], ring[n], ring[n + 1], ring[Math.min(n + 2, ring.length - 1)]];
        m.quad(at(f[0][0], f[0][1]), at(f[1][0], f[1][1]), at(f[2][0], f[2][1]), at(f[3][0], f[3][1]), paint, f.map((p) => uv(p[0], p[1])));
      }
    }
}
/** How light a tint is, as the bake reckons it. */
const light = (hex: number) => [16, 8, 0].reduce((v, s, i) => v + ((((hex >> s) & 255) / 255) ** 2.2) * [0.3, 0.59, 0.11][i], 0.002);
export const steps = (a: number, b: number, every: number) => {
  const n = Math.max(1, Math.round((b - a) / every));
  return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
};

type Side = 'n' | 's' | 'e' | 'w';
export interface Drapes {
  top: number;
  /** Colour by how far along (left to right, seen from inside) and how high. */
  tint: (x: number, y: number) => number;
  /** How much it shines, by how far along alone. */
  glow?: (x: number) => number;
  over?: Ground;
  deep?: number;
  holes?: Hole[];
  /** What is behind it, for whoever looks through a hole. Left out: nothing is. */
  behind?: Coat;
  every?: number;
  rows?: number;
  /** Nibbled right through here and there, by day: [x, y, size]. */
  nibbles?: [number, number, number][];
}
/** Returns where its face is: metres along, height, metres clear of it. */
export function drapes(m: Mason, r: ShapeKit, side: Side, o: Drapes): (x: number, y: number, up?: number) => P {
  const across = side === 'n' || side === 's',
    half = (across ? r.w : r.d) / 2,
    away = (across ? r.d : r.w) / 2 - 0.6,
    yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side],
    deep = o.deep ?? 0.5,
    seed = side.charCodeAt(0),
    doors = Object.values(r.doors)
      .filter((q) => q.face === side)
      .map((q) => ({ x: side === 'n' ? q.at[0] : side === 's' ? -q.at[0] : side === 'e' ? q.at[2] : -q.at[2], y: q.at[1], w: q.wide / 2 + 0.05, h: q.high })),
    room = (x: number): [number, number] => (side === 'n' ? [x, -away + 1] : side === 's' ? [-x, away - 1] : side === 'e' ? [away - 1, x] : [-away + 1, -x]),
    free = (x: number, y: number) => {
      let f = 99;
      for (const d of doors) f = Math.min(f, Math.hypot(Math.max(0, Math.abs(x - d.x) - d.w), Math.max(0, d.y - 0.2 - y, y - d.y - d.h)));
      return smooth(0, 1.9, f);
    },
    // Folds of no even width: 0 in the valley, 1 on the ridge.
    fold = (x: number, y: number) => {
      const s = x * 2.1 + Math.sin(x * 0.43 + seed) * 2.2 + Math.sin(y * 0.09 + x * 0.2) * 0.5;
      return 0.5 + 0.42 * Math.sin(s) + 0.14 * Math.sin(s * 2 + 1);
    },
    out = (x: number, y: number) => {
      // A slow swing under them, and more of both the further down it hangs.
      const f = free(x, y),
        low = 1 - y / o.top;
      return f * (deep * (0.45 + 0.55 * low) * fold(x, y) + 0.5 * (0.5 + 0.5 * Math.sin(x * 0.31 + seed * 1.7)) * (0.4 + low)) + 0.06;
    },
    xs = [...new Set([...steps(-half, half, o.every ?? 0.62).filter((x) => !doors.some((d) => Math.abs(Math.abs(x - d.x) - d.w) < 0.3)), ...doors.flatMap((d) => [d.x - d.w, d.x + d.w])])].sort((a, b) => a - b),
    ys = [...new Set([...steps(-0.2, o.top, o.rows ?? 4).filter((y) => !doors.some((d) => Math.abs(y - d.y) < 0.8 || Math.abs(y - d.y - d.h) < 0.8)), ...doors.flatMap((d) => [d.y, d.y + d.h])])].filter((y) => y >= -0.2 && y <= o.top).sort((a, b) => a - b),
    shut = (x: number, y: number) => doors.some((d) => Math.abs(x - d.x) < d.w && y > d.y && y < d.y + d.h);
  if (o.behind) r.wall(side, o.behind, { to: o.top, reveal: wool(c.shade(o.tint(0, 8), 1.1), { cell: 2 }) });
  const place = (x: number, y: number, up = 0): P => {
    const z = -away + out(x, y) + up;
    return side === 'n' ? [x, y, z] : side === 's' ? [-x, y, -z] : side === 'e' ? [-z, y, x] : [z, y, -x];
  };
  m.at(-Math.sin(yaw) * away, 0, -Math.cos(yaw) * away, yaw, () => {
    const at = (x: number, y: number): P => [x, y, out(x, y)];
    eaten(m, xs, ys, at, (x, y) => (o.holes ? outside(o.holes, x, y) : 9), (x, y, near, y0, y1) => {
      if (shut(x, y) || (o.over && y < o.over(...room(x)) - 2.2)) return null;
      // One shine for a whole breadth of it, and from course to course the paint runs on without a step, or it would be a wall of tiles.
      const edge = near < 0.55 ? 0.08 : 0,
        f = 0.86 + 0.24 * fold(x, y),
        [low, high] = [o.tint(x, y0), o.tint(x, y1)];
      return wool(c.shade(high, f + edge), { glow: (o.glow?.(x) ?? 0) * (0.85 + 0.25 * f) + edge, foot: 1 - light(low) / light(high) });
    });
    for (const d of doors) {
      // Drawn aside, and it hangs over: a roll of it down either side.
      const foot = Math.max(-0.2, d.y - 1.6);
      for (const s of [-1, 1]) {
        const X = (y: number) => d.x + s * (d.w + 0.28 + 0.5 * smooth(d.y + d.h * 0.45, d.y + d.h + 1.6, y) * 0.4 + 0.3 * smooth(d.y + 1.6, d.y - 0.6, y));
        for (const [e, w] of [[-0.12, 0.2], [0.2, 0.27]]) {
          const pts = [foot, d.y + 0.9, d.y + d.h * 0.45, d.y + d.h * 0.8, d.y + d.h + 1.2].map((y): P => [X(y) + s * e, y, 0.4 + w * 0.5]);
          c.tube(m, c.spline(pts, 6), (t) => w * (0.8 + 0.7 * (1 - Math.sin(Math.min(1, t * 1.15) * Math.PI)) ** 1.5), wool(c.shade(o.tint(d.x + s * d.w, d.y + 2), 0.9 + w), { glow: 0.05 }), { n: 6, caps: false });
        }
      }
    }
    for (const [i, [x, y, s]] of (o.nibbles ?? []).entries()) if (!shut(x, y)) nibble(m, (a, b, up) => { const p = at(x + a, y + b); return [p[0], p[1], p[2] + up]; }, s, i);
  });
  return place;
}
/** A small hole and the day in it, `s` metres from the middle to the edge. `on` gives a point of the cloth, right and up from its middle and clear of it. */
export function nibble(m: Mason, on: (x: number, y: number, up: number) => P, s: number, n = 0, tint = 0xfff4e6) {
  const N = 8;
  // Worn thin round it first, then through.
  for (const [q, up, coat] of [[1.55, 0.05, { tex: WOOL, tint: 0xe6d8ee, glow: 0.75 }], [1, 0.07, { tex: 'plain', tint, glow: 1.7 }]] as [number, number, Coat][]) {
    const rim = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * tau,
        w = s * q * (0.86 + 0.2 * Math.sin(a * 2 + n * 1.7) + 0.1 * Math.sin(a * 3 + n * 2.9));
      return on(Math.cos(a) * w * 0.85, Math.sin(a) * w, up);
    });
    for (let i = 0; i < N; i += 2) m.quad(on(0, 0, up), rim[i], rim[i + 1], rim[(i + 2) % N], { solid: false, cell: 99, ...coat });
  }
}

/** Cloth drawn together: a flare at its foot, a waist, and out again as wide as `crown` at y1. */
export function gather(m: Mason, x: number, y0: number, z: number, y1: number, waist: number, o: { crown?: number; tint: (t: number) => number; glow?: (t: number) => number; lobes?: number; lean?: [number, number]; foot?: number }) {
  const q = c.chance(m, x, y0, z, 311),
    lobes = o.lobes ?? (waist > 1 ? 9 : 6),
    fine = waist > 1 ? 4 : 3,
    seg = lobes * fine,
    crown = o.crown ?? waist * 4,
    foot = o.foot ?? 2.1,
    turn = q() * tau,
    twist = (q() - 0.5) * 0.8,
    amp = Array.from({ length: lobes }, () => 0.7 + q() * 0.6),
    H = y1 - y0,
    ts = waist > 1 ? [0, 0.04, 0.1, 0.19, 0.34, 0.5, 0.65, 0.77, 0.86, 0.94, 1] : [0, 0.06, 0.16, 0.4, 0.64, 0.8, 0.92, 1],
    rad = (t: number) => waist * (1 + (foot - 1) * Math.max(0, 1 - (t * H) / (waist * 3.4)) ** 2.2) + (crown - waist) * smooth(0.55, 1.06, t) ** 1.7,
    at = (i: number, t: number): P => {
      const a = (i / seg) * tau + turn + twist * t,
        lobe = Math.cos((i / fine) * tau),
        n = Math.floor(((i + fine / 2) % seg) / fine),
        w = rad(t) * (1 + lobe * 0.17 * amp[n] * (1 - 0.35 * smooth(0.7, 1, t)));
      return [x + Math.sin(a) * w + (o.lean?.[0] ?? 0) * Math.sin(t * Math.PI), y0 + t * H, z + Math.cos(a) * w + (o.lean?.[1] ?? 0) * Math.sin(t * Math.PI)];
    },
    round = Math.max(2, Math.round((tau * waist) / 3));
  for (let j = 1; j < ts.length; j++)
    for (let i = 0; i < seg; i++) {
      const t = (ts[j - 1] + ts[j]) / 2,
        inn = Math.cos(((i + 0.5) / fine) * tau);
      m.quad(at(i, ts[j - 1]), at(i + 1, ts[j - 1]), at(i + 1, ts[j]), at(i, ts[j]), wool(c.shade(o.tint(t), 1 + inn * 0.13), { glow: o.glow?.(t) }), [[(i / seg) * round, (ts[j - 1] * H) / 3], [((i + 1) / seg) * round, (ts[j - 1] * H) / 3], [((i + 1) / seg) * round, (ts[j] * H) / 3], [(i / seg) * round, (ts[j] * H) / 3]]);
    }
}

export interface CoatOptions {
  /** Which way its front looks. */
  yaw: number;
  tint: number;
  lining: Coat;
  /** Half its width at the hem, and at the shoulder. */
  wide?: number;
  /** Half its opening at the hem. */
  open?: number;
  over?: Ground;
  /** Light through its back, by height 0..1 and how far round 0 (front edge) .. 1 (back seam). */
  thin?: (t: number, a: number) => number;
  nibbles?: number;
  sway?: number;
  sleeves?: boolean;
}
/** On a hanger over a pole at (x, y1, z), its hem at y0. */
export function coat(m: Mason, x: number, y0: number, z: number, y1: number, o: CoatOptions) {
  const q = c.chance(m, x, y0, z, 313),
    H = y1 - 2.1 - y0,
    W0 = o.wide ?? 3.1,
    open = o.open ?? 1.9,
    [sn, cs] = [Math.sin(o.yaw), Math.cos(o.yaw)],
    put = (a: number, y: number, b: number): P => {
      // It has swung a little, and stayed so.
      const lean = (o.sway ?? 0) * (1 - (y - y0) / H);
      return [x + a * cs + (b + lean) * sn, y, z - a * sn + (b + lean) * cs];
    },
    wide = (t: number) => (t <= 1 ? mix(W0, 2.35, smooth(0, 0.8, t)) : mix(2.35, 0.62, ((t - 1) / 0.08) ** 0.8)),
    deep = (t: number) => (t <= 1 ? mix(W0 * 0.62, 0.85, smooth(0, 0.85, t)) : mix(0.85, 0.5, (t - 1) / 0.08)),
    front = (t: number) => mix(open, 0.42, Math.min(1, t / 0.9) ** 0.75),
    back = (t: number) => (t < 0.46 ? 1.75 * (1 - t / 0.46) ** 0.6 : 0),
    // The first row is its hem, turned up and paler.
    ts = [0, 0.028, 0.2, 0.36, 0.52, 0.68, 0.84, 0.94, 1, 1.03, 1.08],
    N = 10,
    pleat = q() * tau;
  for (const s of [-1, 1]) {
    const at = (i: number, t: number, off = 0): P => {
        const [w, d] = [wide(t), deep(t)],
          a0 = Math.asin(Math.min(0.96, front(t) / w)),
          a1 = Math.PI - Math.asin(Math.min(0.96, back(t) / w)),
          a = mix(a0, a1, i / N),
          fold = 1 + 0.12 * Math.sin(i * 2.05 + pleat + t) * (1.1 - Math.min(1, t)),
          p = put(s * Math.sin(a) * (w * fold + off), y0 + t * H, Math.cos(a) * (d * fold + off));
        // Over rising ground it is held up, or the hill would come up through it.
        if (o.over && t < 0.5) p[1] = Math.max(p[1], o.over(p[0], p[2]) + 0.22 + t * H * 0.6);
        return p;
      },
      face = (a: P, b: P, d: P, e: P, coat: Coat, uv: [number, number][]) => (s > 0 ? m.quad(a, b, d, e, coat, uv) : m.quad(b, a, e, d, coat, [uv[1], uv[0], uv[3], uv[2]]));
    for (let j = 1; j < ts.length; j++)
      for (let i = 1; i <= N; i++) {
        const [t0, t1] = [ts[j - 1], ts[j]],
          uv = (n: number, t: number): [number, number] => [(n / N) * 2.4 * s, (t * H) / 3],
          thin = o.thin?.((t0 + t1) / 2, (i - 0.5) / N) ?? 0,
          tint = c.shade(j === 1 ? blend(o.tint, 0xb0b0f4, 0.35) : o.tint, 1 + 0.12 * Math.sin(i * 2.05 + pleat));
        face(at(i - 1, t0), at(i, t0), at(i, t1), at(i - 1, t1), wool(tint, { glow: thin * 0.5 }), [uv(i - 1, t0), uv(i, t0), uv(i, t1), uv(i - 1, t1)]);
        face(at(i, t0, -0.07), at(i - 1, t0, -0.07), at(i - 1, t1, -0.07), at(i, t1, -0.07), { cell: 99, ...o.lining, solid: false, glow: (o.lining.glow ?? 0) + thin }, [uv(i, t0), uv(i - 1, t0), uv(i - 1, t1), uv(i, t1)]);
      }
    // The front edge turned back over the chest, so that the lining looks out.
    const lap = [0.5, 0.62, 0.74, 0.86, 0.97, 1.05];
    for (let j = 1; j < lap.length; j++) {
      const w = (t: number) => 2.1 * Math.sin(Math.min(1, (t - 0.5) / 0.42) * 1.5) * (t > 1 ? 0.7 : 1),
        e = (t: number, k2: number) => at(k2 * w(t), t, 0.12 + 0.1 * k2);
      face(e(lap[j - 1], 0), e(lap[j - 1], 1), e(lap[j], 1), e(lap[j], 0), { cell: 99, ...o.lining, solid: false }, [[0, lap[j - 1] * 4], [0.4, lap[j - 1] * 4], [0.4, lap[j] * 4], [0, lap[j] * 4]]);
    }
    if (o.sleeves ?? true) {
      const sh = y0 + H;
      const pts = [put(s * 2.3, sh - 0.1, 0), put(s * 2.72, sh - 0.8, 0.05), put(s * 3.06, sh - H * 0.28, 0.2), put(s * 3.2, sh - H * 0.55, 0.5)];
      c.tube(m, c.spline(pts, 9), (t) => mix(0.62, 0.82, t) * Math.min(1, 0.35 + t * 5) * (1 + 0.06 * Math.sin(t * 17)), wool(c.shade(o.tint, 0.94), { solid: false }), { n: 8, caps: false });
      // One can see up it.
      c.tube(m, [pts[3], mixed(pts[3], pts[2], 0.25)], (t) => 0.78 - t * 0.5, { ...o.lining, solid: false, double: false }, { n: 8, caps: false });
    }
    // Horn buttons down one side, and what is left of the thread down the other.
    for (let i = 0; i < 3; i++) {
      const t = 0.14 + i * 0.16,
        p = at(1.1, t, 0.1),
        n = at(1.1, t, 0.3);
      if (s < 0) c.tube(m, [p, n], (v) => 0.36 * (1 - v * 0.12), c.deco({ tex: 'buttonhorn', tint: 0xb8a890, uv: 0.8 }), { n: 7 });
    }
    for (let i = 0; i < (o.nibbles ?? 0); i++) {
      const [n, t] = [4 + Math.floor(q() * 7), 0.2 + q() * 0.68],
        h = q() * 9;
      nibble(m, (a, b, up) => (s > 0 ? at(n + a / 0.55, t + b / H, up) : at(n - a / 0.55, t + b / H, up)), 0.12 + q() * q() * 0.2, h);
    }
  }
  // Its collar, standing up behind.
  const ring = (y: number, w: number, f: number) => Array.from({ length: 9 }, (_, i): P => put(Math.sin(mix(0.9, tau - 0.9, i / 8)) * w, y - f * Math.cos(mix(0.9, tau - 0.9, i / 8)) * 0.4, Math.cos(mix(0.9, tau - 0.9, i / 8)) * w * 0.8)),
    [lo, hi] = [ring(y0 + H * 1.06, 0.72, 0), ring(y0 + H * 1.06 + 0.85, 0.95, 0.5)];
  for (let i = 1; i < 9; i++) {
    m.quad(lo[i - 1], lo[i], hi[i], hi[i - 1], wool(c.shade(o.tint, 1.08), { solid: false }));
    m.quad(lo[i], lo[i - 1], hi[i - 1], hi[i], { cell: 99, ...o.lining, solid: false });
  }
  // The hanger, and its hook over the pole.
  const y = y0 + H + 0.35,
    wood = c.deco({ tex: 'limewood', tint: 0xa88a68 });
  c.tube(m, c.spline([put(-2.1, y - 0.55, 0), put(-1, y + 0.05, 0), put(0, y + 0.3, 0), put(1, y + 0.05, 0), put(2.1, y - 0.55, 0)], 7), 0.2, wood, { n: 5 });
  const up = y + 0.4,
    R = 0.56;
  c.tube(m, c.spline([put(0, up - 0.2, 0), put(0, y1 - R - 0.35, 0), put(0, y1 - R, 0.1), put(0, y1 - 0.1, R), put(0, y1 + R, 0.05), put(0, y1 + 0.05, -R), put(0, y1 - 0.35, -R * 0.8)], 12), 0.09, c.deco({ tex: 'girder', tint: 0x8a90a4 }), { n: 5 });
}
const mixed = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Running stitches `side` metres to the left of a way, as thick as an arm; and at `loose` ones that have come out as high as a door. */
export function stitching(m: Mason, y: Ground, pts: P[], o: { side: number; tint: number; loose?: number[]; every?: number; free?: (x: number, z: number) => boolean }) {
  const long: { p: P; d: P; s: number }[] = [];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      n = Math.max(1, Math.round(l / 0.2));
    for (let j = 0; j < n; j++) long.push({ p: c.mixP(a, b, j / n), d: [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l], s: s + (l * j) / n });
    s += l;
  }
  const at = (d: number, up: number, more = 0): P => {
      const q = long.find((e) => e.s >= d) ?? long[long.length - 1],
        [X, Z] = [q.p[0] + q.d[2] * (o.side + more), q.p[2] - q.d[0] * (o.side + more)];
      return [X, y(X, Z) + up, Z];
    },
    thread = c.deco({ tex: 'twist', uv: 0.8, tint: o.tint }),
    step = o.every ?? 2.1;
  for (let d = 0.6; d < s - 1; d += step) {
    if (o.free && !o.free(...((p) => [p[0], p[2]] as [number, number])(at(d + 0.5, 0)))) continue;
    if (o.loose?.some((l) => Math.abs(l - d) < step * 0.75)) continue;
    c.tube(m, [at(d, -0.12), at(d + 0.16, 0.07), at(d + 0.94, 0.07), at(d + 1.1, -0.12)], 0.09, thread, { n: 4, caps: false });
  }
  for (const [i, d] of (o.loose ?? []).entries()) {
    const h = 2.1 + (i % 3) * 0.5,
      out = i % 2 ? 0.5 : 0.1;
    c.tube(m, c.spline([at(d - 0.5, -0.2), at(d - 0.62, h * 0.55, out * 0.5), at(d - 0.15, h, out), at(d + 0.6, h * 0.86, out * 1.3), at(d + 1.05, h * 0.4, out * 0.6), at(d + 1.1, -0.2)], 12), 0.08, thread, { n: 5, caps: false });
  }
}
