import type { Leg } from '../../core/leg';
import type { RoadFrame } from '../../core/types';
import type { Brush, Mesher } from '../../paint/mesher';

/** The road at one cross-section, ready to place many points at. */
export interface Cut { s: number; x: number; y: number; z: number; c: number; n: number; bank: number; half: number; curv: number; heading: number; /** Turns a real d into the d the lamp shader expects: it thinks the road is always its usual width. */ k: number }
export type Vec = [number, number, number];
/** A line across the road's edge: [metres out from the barrier, height]. */
export type Profile = readonly (readonly [number, number])[];
const f = {} as RoadFrame;

export function cut(leg: Leg, s: number): Cut {
  leg.at(s, f);
  return { s, x: f.x, y: f.y, z: f.z, c: Math.cos(f.heading), n: Math.sin(f.heading), bank: f.bank, half: f.half, curv: f.curv, heading: f.heading, k: leg.half / f.half };
}
export const put = (q: Cut, d: number, h: number, ds = 0): Vec => [q.x + q.c * d + q.n * ds, q.y - q.bank * d + h, q.z + q.n * d - q.c * ds];

/** Cross-sections every `step` metres from `from` to `to`, both ends included. Steps fall on whole multiples, so neighbouring chunks agree. */
export function cuts(leg: Leg, from: number, to: number, step: number): Cut[] {
  const out = [cut(leg, from)];
  for (let s = Math.floor(from / step + 1e-6) * step + step; s < to - 0.01; s += step) out.push(cut(leg, s));
  if (to > from) out.push(cut(leg, to));
  return out;
}

/** One strip of surface between two cross-sections: points a, b on `p`, c, d on `q`, all as (d, h), with uv given. Normal worked out. */
export function patch(m: Mesher, p: Cut, q: Cut, d0: number, h0: number, d1: number, h1: number, e0: number, g0: number, e1: number, g1: number, t0: number, t1: number, uAlong = true, t2 = t0, t3 = t1, /** The brush for the corners on `q`, if it's another one than for those on `p`. */ there?: Brush, here?: Brush): void {
  const ax = p.x + p.c * d0, ay = p.y - p.bank * d0 + h0, az = p.z + p.n * d0, bx = p.x + p.c * d1, by = p.y - p.bank * d1 + h1, bz = p.z + p.n * d1;
  const cx = q.x + q.c * e1, cy = q.y - q.bank * e1 + g1, cz = q.z + q.n * e1, dx = q.x + q.c * e0, dy = q.y - q.bank * e0 + g0, dz = q.z + q.n * e0;
  const ux = cx - ax, uy = cy - ay, uz = cz - az, vx = dx - bx, vy = dy - by, vz = dz - bz;
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const ra: Vec = [p.s, d0 * p.k, h0], rb: Vec = [p.s, d1 * p.k, h1], rc: Vec = [q.s, e1 * q.k, g1], rd: Vec = [q.s, e0 * q.k, g0];
  const v = (x: number, y: number, z: number, along: number, t: number, r: Vec): void => (uAlong ? m.vert(x, y, z, nx, ny, nz, along, t, r) : m.vert(x, y, z, nx, ny, nz, t, along, r));
  v(ax, ay, az, p.s, t0, ra); v(bx, by, bz, p.s, t1, rb); if (there) m.use(there); v(cx, cy, cz, q.s, t3, rc);
  if (here) m.use(here); v(ax, ay, az, p.s, t0, ra); if (there) m.use(there); v(cx, cy, cz, q.s, t3, rc); v(dx, dy, dz, q.s, t2, rd);
}

/** Runs a profile along the road beside the barrier. uv = (s, distance round the profile). `shape` may change with s if it keeps the same number of points. */
export function sweep(m: Mesher, list: readonly Cut[], side: -1 | 1, shape: Profile | ((q: Cut) => Profile), brush: Brush): void {
  m.use(brush);
  const at = typeof shape === 'function' ? shape : (): Profile => shape;
  for (let i = 0; i + 1 < list.length; i++) {
    const p = list[i]!, q = list[i + 1]!, a = at(p), b = at(q); let t = 0;
    for (let j = 0; j + 1 < a.length; j++) {
      const [o0, h0] = a[j]!, [o1, h1] = a[j + 1]!, [x0, g0] = b[j]!, [x1, g1] = b[j + 1]!, w = Math.hypot(o1 - o0, h1 - h0);
      // Wound so the face you'd see from the road (or from above) is the front.
      if (side > 0) patch(m, p, q, p.half + o1, h1, p.half + o0, h0, q.half + x1, g1, q.half + x0, g0, t + w, t);
      else patch(m, p, q, -p.half - o0, h0, -p.half - o1, h1, -q.half - x0, g0, -q.half - x1, g1, t, t + w);
      t += w;
    }
  }
}
/** Closes the end of a swept shape: a fan over the profile's points. */
export function cap(m: Mesher, q: Cut, side: -1 | 1, shape: Profile, brush: Brush): void {
  m.use(brush);
  const P = shape.map(([o, h]) => ({ p: put(q, side * (q.half + o), h), o, h }));
  for (let i = 1; i + 1 < P.length; i++) for (const k of [0, i, i + 1]) { const v = P[k]!; m.vert(v.p[0], v.p[1], v.p[2], -q.n, 0, q.c, v.o, v.h, [q.s, side * (q.half + v.o) * q.k, v.h]); }
}

/** An upright box at (d, h) on a cross-section: w across, l along, turned with the road. */
export function post(m: Mesher, q: Cut, d: number, h: number, w: number, tall: number, l: number, brush: Brush, ds = 0): void {
  const [x, y, z] = put(q, d, h, ds);
  m.near(q.s + ds, d * q.k, h + tall / 2).use(brush).box(x, y, z, q.heading, w, tall, l, { top: true, bottom: h > 1 });
}

/** A tube through points given as (d, h, ds) on a cross-section: poles, arms, rails. Radius may taper from r0 to r1. Its normals go smoothly round, so it's shaded as a round thing. */
export function tube(m: Mesher, q: Cut, pts: readonly Vec[], r0: number, r1: number, brush: Brush, sides = 5): void {
  m.use(brush);
  const reach = [0]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!; reach.push(reach[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  const o0 = put(q, 0, 0), dx = put(q, 1, 0), up = put(q, 0, 1), dz = put(q, 0, 0, 1), turn = (a: number, b: number, c: number, k: 0 | 1 | 2): number => a * (dx[k]! - o0[k]!) + b * (up[k]! - o0[k]!) + c * (dz[k]! - o0[k]!);
  const ring = (i: number): Vec[] => {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, p = pts[i]!, r = r0 + ((r1 - r0) * reach[i]!) / (reach[pts.length - 1]! || 1);
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    // Any two directions square to the tube.
    const flat = Math.abs(ty) > 0.8; let ux = flat ? 1 : 0, uy = flat ? 0 : 1, uz = 0; const k = ux * tx + uy * ty + uz * tz; ux -= k * tx; uy -= k * ty; uz -= k * tz; const n = Math.hypot(ux, uy, uz) || 1; ux /= n; uy /= n; uz /= n;
    const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
    return Array.from({ length: sides + 1 }, (_, j) => { const w = (j / sides) * Math.PI * 2, c = Math.cos(w) * r, s = Math.sin(w) * r; return [p[0] + ux * c + vx * s, p[1] + uy * c + vy * s, p[2] + uz * c + vz * s] as Vec; });
  };
  let last = ring(0), run = 0;
  for (let i = 1; i < pts.length; i++) {
    const next = ring(i), p = pts[i - 1]!, w = pts[i]!, len = Math.hypot(w[0] - p[0], w[1] - p[1], w[2] - p[2]);
    m.near(q.s, w[0] * q.k, (p[1] + w[1]) / 2);
    for (let j = 0; j < sides; j++) {
      for (const [far, k] of CORNERS) {
        const v = (far ? next : last)[j + k]!, c = far ? w : p, a = v[0] - c[0], b = v[1] - c[1], e = v[2] - c[2], n = Math.hypot(a, b, e) || 1, P = put(q, v[0], v[1], v[2]);
        m.vert(P[0], P[1], P[2], turn(a, b, e, 0) / n, turn(a, b, e, 1) / n, turn(a, b, e, 2) / n, (j + k) * 0.1, run + far * len);
      }
    }
    last = next; run += len;
  }
}

const CORNERS = [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] as const;

/** A flat board facing the driver, standing across the road between d0 and d1. uv from the sign atlas or metres. */
export function board(m: Mesher, q: Cut, d0: number, h0: number, d1: number, h1: number, uv?: readonly [number, number, number, number], ds = 0): void {
  const a = put(q, d0, h0, ds), b = put(q, d1, h0, ds), c = put(q, d1, h1, ds), d = put(q, d0, h1, ds);
  m.quad(a, b, c, d, { uv: uv ? [...uv] : [d0, h0, d1, h1], roads: [[q.s + ds, d0 * q.k, h0], [q.s + ds, d1 * q.k, h0], [q.s + ds, d1 * q.k, h1], [q.s + ds, d0 * q.k, h1]] });
}
/** Paint lying on the tarmac, read by the driver coming up to it: `far` is the end furthest away. */
export function decal(m: Mesher, leg: Leg, s: number, len: number, d: number, w: number, uv: readonly [number, number, number, number]): void {
  const n = Math.max(1, Math.ceil(len / 6));
  for (let i = 0; i < n; i++) {
    const p = cut(leg, s + (len * i) / n), q = cut(leg, s + (len * (i + 1)) / n), v0 = uv[1] + ((uv[3] - uv[1]) * i) / n, v1 = uv[1] + ((uv[3] - uv[1]) * (i + 1)) / n;
    m.quad(put(p, d - w / 2, 0.025), put(p, d + w / 2, 0.025), put(q, d + w / 2, 0.025), put(q, d - w / 2, 0.025), { uv: [uv[0], v0, uv[2], v1], roads: [[p.s, d * p.k, 0], [p.s, d * p.k, 0], [q.s, d * q.k, 0], [q.s, d * q.k, 0]] });
  }
}
