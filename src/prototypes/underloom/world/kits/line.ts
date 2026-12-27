/**
 * What every kit draws with: tubes that keep their thread straight, turned things whose paint goes round without a seam, sagging and
 * curling lines, crumpled ground, folds of cloth. Nothing here is a piece of scenery; those are in common.ts and the regions' files.
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../../areas/mason';
import type { Bar } from '../../game/solids';
import { laid } from '../../look/paint';
import { random } from '../../look/noise';
import type { ShapeKit } from '../types';

export type { Coat, Mason, P };
/** `r` of a shape. Pieces that glow or leave marks take it so that halos and marks come out as well. */
export type Kit = ShapeKit;
export const tau = Math.PI * 2;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixP = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Decoration that costs one quad a face. */
export const deco = (c: Coat): Coat => ({ cell: 99, solid: false, ...c });
/** Darker (k < 1) or paler (k > 1) of the same hue. */
export const shade = (hex: number, k: number) => {
  const c = new T.Color(hex);
  if (k > 1) c.lerp(new T.Color(1, 0.97, 0.9), 1 - 1 / k);
  else c.multiplyScalar(k * k);
  return c.getHex();
};
/** Chance that is the same every time for a piece in the same place, so nobody has to pass a seed. */
export function chance(m: Mason, x: number, y: number, z: number, salt = 0) {
  const p = m.world(x, y, z);
  return random(((Math.round(p.x * 8) * 73856093) ^ (Math.round(p.y * 8) * 19349663) ^ (Math.round(p.z * 8) * 83492791) ^ (salt * 2654435)) >>> 0);
}
export const pick = <X>(r: () => number, list: readonly X[]): X => list[Math.floor(r() * list.length)];

/* ---------- lines ---------- */
/** Hanging line from a to b, `drop` metres below straight at its middle. */
export const sag = (a: P, b: P, drop: number, n = 8): P[] =>
  Array.from({ length: n + 1 }, (_, i): P => {
    const t = i / n,
      p = mixP(a, b, t);
    p[1] -= drop * 4 * t * (1 - t);
    return p;
  });
/** Smooth line through a few points. */
export const spline = (pts: P[], n = pts.length * 4): P[] => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), false, 'centripetal').getPoints(n).map((p) => p.toArray() as P);
/** Circle, or part of one, lying flat or (`up`) standing and facing +z. */
export const ring = (x: number, y: number, z: number, r: number, o: { from?: number; turns?: number; rise?: number; n?: number; up?: boolean; grow?: number } = {}): P[] => {
  const n = o.n ?? 12;
  return Array.from({ length: n + 1 }, (_, i): P => {
    const t = i / n,
      a = (o.from ?? 0) + t * (o.turns ?? 1) * tau,
      q = r * (1 + (o.grow ?? 0) * t),
      s = Math.sin(a) * q,
      c = Math.cos(a) * q;
    return o.up ? [x + s, y + c, z + (o.rise ?? 0) * t] : [x + s, y + (o.rise ?? 0) * t, z + c];
  });
};

/** A strip of cloth, row by row: where its left edge is and where its right one, for whoever goes along it. */
export type Row = [left: P, right: P];
/** Rows of a runner of even width along a smooth curve through a few points. Where it turns more sharply than half its width it folds over itself. */
export function beside(pts: P[], wide: number, fine = 0.45): Row[] {
  const long = pts.reduce((l, p, i) => (i ? l + dist(pts[i - 1], p) : 0), 0),
    line = fine ? new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), false, 'centripetal').getSpacedPoints(Math.max(1, Math.ceil(long / fine))).map((p) => p.toArray() as P) : pts;
  return line.map(([x, y, z], i): Row => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]],
      k = wide / 2 / (Math.hypot(b[0] - a[0], b[2] - a[2]) || 1),
      [dx, dz] = [(b[2] - a[2]) * k, (a[0] - b[0]) * k];
    return [[x + dx, y, z + dz], [x - dx, y, z - dz]];
  });
}
/**
 * The cloth between the rows: runners, carpets, sashes. `bands` say what it is woven of from its left edge (0) to its right one (1), `size` how many metres its sheet
 * covers, `to` which way it faces where that isn't up, `glow` how much each row shines of itself where that isn't the same everywhere.
 */
export function strip(m: Mason, rows: Row[], bands: readonly (readonly [from: number, to: number, coat: Coat])[], o: { size?: number; to?: P; glow?: (row: number) => number } = {}) {
  const { size = 3, to = [0, 1, 0] } = o;
  let v = 0;
  for (let i = 1; i < rows.length; i++) {
    const [[a0, a1], [b0, b1]] = [rows[i - 1], rows[i]],
      e = v + (dist(a0, b0) + dist(a1, b1)) / 2 / size,
      wide = dist(a0, a1) / size,
      n = new T.Vector3(...a1).sub(new T.Vector3(...b0)).cross(new T.Vector3(...a0).sub(new T.Vector3(...b1))),
      over = n.dot(new T.Vector3(...to)) < 0,
      soft = o.glow && { glow: over ? [o.glow(i - 1), o.glow(i - 1), o.glow(i), o.glow(i)] : [o.glow(i), o.glow(i), o.glow(i - 1), o.glow(i - 1)] };
    for (const [s0, s1, coat] of bands) {
      const four: P[] = [mixP(b0, b1, s0), mixP(b0, b1, s1), mixP(a0, a1, s1), mixP(a0, a1, s0)],
        uv: [number, number][] = [[s0 * wide, e], [s1 * wide, e], [s1 * wide, v], [s0 * wide, v]];
      if (over) m.quad(four[3], four[2], four[1], four[0], coat, [uv[3], uv[2], uv[1], uv[0]], soft);
      else m.quad(four[0], four[1], four[2], four[3], coat, uv, soft);
    }
    v = e;
  }
}

export interface TubeOpts {
  /** Sides. 4 for wires, 6 for cords, 8 for trunks. */
  n?: number;
  /** Round shading across the facets of a cord. Ends stay flat. */
  smooth?: boolean;
  /** Flat trim with square corners. Keep one axis normal to its plane and mitre the bends. */
  mitre?: boolean;
  /** Close the ends. Default true. */
  caps?: boolean;
  /** Can be swung from ('cable') or climbed ('pole'). */
  hold?: Bar['kind'];
}
/** A round thing along a line; `r` may change along it (t 0..1). The texture runs with it: v along, u round. */
export function tube(m: Mason, pts: P[], r: number | ((t: number) => number), coat: Coat, o: TubeOpts = {}) {
  const n = o.n ?? 6,
    rad = typeof r === 'number' ? () => r : r,
    size = coat.uv ?? laid(coat.tex),
    big = Math.max(rad(0), rad(0.5), rad(1)),
    round = Math.max(1, Math.round((tau * big) / size)),
    c: Coat = { cell: 99, solid: false, ...coat };
  const V = pts.map((p) => new T.Vector3(...p)),
    s = new T.Vector3(),
    d = new T.Vector3();
  const closed = V[0].equals(V[V.length - 1]),
    plane = o.mitre && V.length >= 3 && V[1].clone().sub(V[0]).cross(V[2].clone().sub(V[1])).normalize();
  const rows = V.map((p, i) => {
    if (plane) {
      const a = V[i - 1] ?? (closed ? V[V.length - 2] : V[0]),
        b = V[i + 1] ?? (closed ? V[1] : p);
      // At a right angle the two unit tangents add to a diagonal of length sqrt(2).
      // Its projection on either leg still gives exactly one radius.
      d.subVectors(p, a).normalize().add(b.clone().sub(p).normalize());
      s.copy(plane);
    } else {
      d.subVectors(V[i + 1] ?? p, V[i - 1] ?? p).normalize();
      // Carry the last frame along, or the tube would twist where it bends.
      if (!i) {
        s.set(0, 1, 0).cross(d);
        if (s.lengthSq() < 0.02) s.set(1, 0, 0);
      }
      s.addScaledVector(d, -s.dot(d)).normalize();
    }
    const t = d.clone().cross(s),
      q = rad(i / (V.length - 1));
    return Array.from({ length: n + 1 }, (_, k): P => {
      const a = (k / n) * tau;
      return p.clone().addScaledVector(s, Math.cos(a) * q).addScaledVector(t, Math.sin(a) * q).toArray() as P;
    });
  });
  const normals = o.smooth ? rows.map((row, i) => row.map((p) => new T.Vector3(...p).sub(V[i]).normalize().toArray() as P)) : null;
  let v = 0;
  const turn = (tau * big) / round;
  for (let i = 1; i < rows.length; i++) {
    const w = v + V[i].distanceTo(V[i - 1]) / turn,
      a = rows[i - 1],
      b = rows[i];
    for (let k = 0; k < n; k++) {
      const u0 = (k / n) * round,
        u1 = ((k + 1) / n) * round;
      m.quad(a[k], a[k + 1], b[k + 1], b[k], c, [[u0, v], [u1, v], [u1, w], [u0, w]],
        normals ? { nor: [normals[i - 1][k], normals[i - 1][k + 1], normals[i][k + 1], normals[i][k]] } : undefined);
    }
    v = w;
    if (o.hold) m.hold(pts[i - 1], pts[i], o.hold);
  }
  if (o.caps ?? true) {
    if (rad(0) > 0.02) m.poly(rows[0].slice(0, n).reverse(), c);
    if (rad(1) > 0.02) m.poly(rows[rows.length - 1].slice(0, n), c);
  }
}
export interface TurnOpts {
  caps?: boolean | 'top' | 'bottom';
  /** The sheet is painted for this very shape: v goes 0..1 from the bottom row to the top one, u this many times round. */
  fit?: number;
  /** Start angle. */
  turn?: number;
  /** Inside out: a cup's inner face. */
  inner?: boolean;
  /** Coat for the caps. */
  cap?: Coat;
}
/** A turned shape, rows of [height, radius] from the bottom up. Like Mason's lathe, but the paint goes round it whole. */
export function turned(m: Mason, x: number, y: number, z: number, rows: [number, number][], n: number, coat: Coat, o: TurnOpts = {}) {
  const c: Coat = { cell: 99, ...coat },
    size = coat.uv ?? laid(coat.tex),
    most = Math.max(...rows.map((q) => q[1])),
    round = o.fit ?? Math.max(1, Math.round((tau * most) / size)),
    p = (i: number, h: number, r: number): P => [x + r * Math.sin((i / n) * tau + (o.turn ?? 0)), y + h, z + r * Math.cos((i / n) * tau + (o.turn ?? 0))];
  let long = 0;
  const v = rows.map(([h, r], i) => (long += i ? Math.hypot(h - rows[i - 1][0], r - rows[i - 1][1]) : 0)).map((q) => (o.fit ? q / long : (q * round) / (tau * most)));
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < n; i++) {
      const [h0, r0] = rows[k - 1],
        [h1, r1] = rows[k],
        [a, b] = o.inner ? [i + 1, i] : [i, i + 1],
        u0 = (a / n) * round,
        u1 = (b / n) * round;
      m.quad(p(a, h0, r0), p(b, h0, r0), p(b, h1, r1), p(a, h1, r1), c, [[u0, v[k - 1]], [u1, v[k - 1]], [u1, v[k]], [u0, v[k]]]);
    }
  const caps = o.caps ?? true,
    [h1, r1] = rows[rows.length - 1],
    [h0, r0] = rows[0],
    lid = o.cap ?? c;
  if (r1 > 0.02 && (caps === true || caps === 'top')) m.poly(Array.from({ length: n }, (_, i) => p(i, h1, r1)), lid);
  if (r0 > 0.02 && (caps === true || caps === 'bottom')) m.poly(Array.from({ length: n }, (_, i) => p(n - i, h0, r0)), lid);
}

/* ---------- surfaces ---------- */
/**
 * Ground, a drift, a fold: a grid of nx by nz cells over w by d metres, centred on (x,z), at the height `f(u,v)` says for u,v in -1..1.
 * Return null to leave a corner out (cells with a missing corner aren't made).
 */
export function lie(m: Mason, x: number, z: number, w: number, d: number, nx: number, nz: number, f: (u: number, v: number) => number | null, coat: Coat) {
  const P_ = (i: number, j: number): P | null => {
      const u = (i / nx) * 2 - 1,
        v = (j / nz) * 2 - 1,
        y = f(u, v);
      return y === null ? null : [x + (u * w) / 2, y, z + (v * d) / 2];
    },
    c: Coat = { cell: 99, ...coat },
    s = coat.uv ?? laid(coat.tex),
    uv = (p: P): [number, number] => [p[0] / s, -p[2] / s];
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = P_(i, j + 1),
        b = P_(i + 1, j + 1),
        e = P_(i + 1, j),
        g = P_(i, j);
      if (!a || !b || !e || !g) continue;
      // Fold along the shorter diagonal, so ridges stay ridges.
      if (Math.abs(a[1] - e[1]) <= Math.abs(b[1] - g[1])) {
        m.quad(a, b, e, e, c, [uv(a), uv(b), uv(e), uv(e)]);
        m.quad(a, e, g, g, c, [uv(a), uv(e), uv(g), uv(g)]);
      } else {
        m.quad(a, b, g, g, c, [uv(a), uv(b), uv(g), uv(g)]);
        m.quad(b, e, g, g, c, [uv(b), uv(e), uv(g), uv(g)]);
      }
    }
}
/** Cloth: a grid of nu by nv between u 0..1 (left to right) and v 0..1 (bottom to top), placed by `f`. Seen from both sides. */
export function drape(m: Mason, nu: number, nv: number, f: (u: number, v: number) => P, coat: Coat, o: { wide: number; high: number; fit?: boolean }) {
  const c: Coat = { cell: 99, solid: false, double: true, ...coat },
    s = coat.uv ?? laid(coat.tex),
    k: [number, number] = o.fit ? [1, 1] : [o.wide / s, o.high / s];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const [u0, u1, v0, v1] = [i / nu, (i + 1) / nu, j / nv, (j + 1) / nv];
      m.quad(f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1), c, [[u0 * k[0], v0 * k[1]], [u1 * k[0], v0 * k[1]], [u1 * k[0], v1 * k[1]], [u0 * k[0], v1 * k[1]]]);
    }
}
/** Build something leaning: turned by yaw, then tipped forward (pitch) and sideways (roll), radians. */
export function tilted(m: Mason, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, build: () => void) {
  m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z), build);
}
/** Box between two points: a beam, a plank, a rail. `w` across, `h` deep; its top face looks up. */
export function beam(m: Mason, a: P, b: P, w: number, h: number, coat: Coat, skip = '') {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    z = B.clone().sub(A),
    long = z.length();
  z.normalize();
  const x = new T.Vector3(0, 1, 0).cross(z);
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  const y = z.clone().cross(x);
  m.with(new T.Matrix4().makeBasis(x, y, z).setPosition(A), () => m.box(0, -h / 2, long / 2, w, h, long, coat, skip));
}
/** Lumpy stone, clod or bundle: a ball of n sides squashed to w x h x d, sitting on y. */
export function lump(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, coat: Coat, r: () => number, n = 6) {
  const turn = r() * tau,
    row = (hh: number, k: number) => Array.from({ length: n }, (_, i): P => {
      const a = (i / n) * tau + turn,
        q = k * (0.8 + r() * 0.35);
      return [x + (Math.sin(a) * w * q) / 2, y + h * (hh + (hh > 0 && hh < 1 ? (r() - 0.5) * 0.12 : 0)), z + (Math.cos(a) * d * q) / 2];
    }),
    rows = [row(0, 0.86), row(0.5, 1), row(0.88, 0.62)],
    top: P = [x + (r() - 0.5) * w * 0.2, y + h, z + (r() - 0.5) * d * 0.2],
    c: Coat = { cell: 99, ...coat };
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < n; i++) m.quad(rows[k - 1][i], rows[k - 1][(i + 1) % n], rows[k][(i + 1) % n], rows[k][i], c);
  for (let i = 0; i < n; i++) m.tri(rows[2][i], rows[2][(i + 1) % n], top, c);
}
/** A flat picture on whatever is behind it: bottom middle at (x,y,z), facing `yaw`. Whole sheet, or a part by uv corners. */
export function sign(m: Mason, x: number, y: number, z: number, w: number, h: number, yaw: number, coat: Coat, uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
  m.at(x, y, z, yaw, () => m.quad([-w / 2, 0, 0.03], [w / 2, 0, 0.03], [w / 2, h, 0.03], [-w / 2, h, 0.03], { solid: false, cell: 3, ...coat }, uv));
}
/** The same lying on a floor. */
export function decal(m: Mason, x: number, y: number, z: number, w: number, d: number, yaw: number, coat: Coat) {
  m.at(x, y + 0.02, z, yaw, () => m.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], { solid: false, cell: 3, ...coat }, [[0, 0], [1, 0], [1, 1], [0, 1]]));
}
