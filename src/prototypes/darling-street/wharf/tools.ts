import { glass, plate } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import { bench } from '../props';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';
import type { House } from '../town';

/** A front: its left end then its right end, as you face it. */
export type Line = House['f'];

/** The frame of a wall between two points, left to right as seen from outside. */
export const wall = (a: P2, b: P2, y: number) => Frame.wall(a[0], a[1], b[0], b[1], y);
export const long = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** A front moved `by` metres back from the street, and trimmed by `l` and `r` at its ends. */
export function set([ax, az, bx, bz]: Line, by: number, l = 0, r = 0): Line {
  const n = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / n, uz = (bz - az) / n;
  return [ax + ux * l + uz * by, az + uz * l - ux * by, bx - ux * r + uz * by, bz - uz * r - ux * by];
}
/** The plan of a building `d` deep behind a front. */
export function plan(f: Line, d: number): P2[] {
  const [ax, az, bx, bz] = set(f, d);
  return [[f[0], f[1]], [f[2], f[3]], [bx, bz], [ax, az]];
}
/** Where a front stands: the frame of its wall on the highest ground before it, as a house of the tables would have it. */
export function stand([ax, az, bx, bz]: Line, up = 0.28): { f: Frame; w: number } {
  const f = Frame.wall(ax, az, bx, bz, 0), w = Math.hypot(bx - ax, bz - az);
  const y = Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => { const p = f.at(w * t, 0, 0.4); return ground(p[0], p[2]); })) + up;
  return { f: Frame.wall(ax, az, bx, bz, y), w };
}
/** Bare walls round a plan, from below ground to `top`. */
export function shell(m: Mesher, p: P2[], y: number, top: number, c: string, kind: number, lo = -3.4) {
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; m.box(wall(a, b, y), 0, lo, -0.02, long(a, b), top, 0, c, kind, 'btdlr'); });
}
/** A flat lid over a plan with no dents in it. */
export const lid = (m: Mesher, p: P2[], y: number, c: string, kind: number = M.RENDER) => m.poly(p.map(([x, z]): V3 => [x, y, z]), c, kind, undefined, [0, 1, 0]);
/** How far the ground stands above a floor, just outside a wall. */
export const rise = (f: Frame, x: number, z = 0.5) => { const p = f.at(x, 0, z); return ground(p[0], p[2]) - f.oy; };

/** A sash of many small panes in a deep stone reveal. */
export function georgian(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, c: string, sill: string, nx = 3, ny = 4) {
  m.box(f, x - w / 2 - 0.07, y - 0.04, 0, x + w / 2 + 0.07, y + h + 0.07, 0.05, c, M.PLAIN, 'b');
  glass(m, f, x - w / 2, y, x + w / 2, y + h, 0.06);
  for (let i = 1; i < nx; i++) m.box(f, x - w / 2 + (w * i) / nx - 0.014, y, 0.05, x - w / 2 + (w * i) / nx + 0.014, y + h, 0.085, c, M.PLAIN, 'btd');
  for (let i = 1; i < ny; i++) { const t = i * 2 === ny ? 0.03 : 0.014; m.box(f, x - w / 2, y + (h * i) / ny - t, 0.05, x + w / 2, y + (h * i) / ny + t, 0.09, c, M.PLAIN, 'b'); }
  m.box(f, x - w / 2 - 0.2, y - 0.2, 0, x + w / 2 + 0.2, y - 0.04, 0.14, sill, M.PLAIN, 'b');
}

/** The points of a line moved `d` out from it, to the side it faces, keeping its corners square. */
export function offset(p: P2[], d: number): P2[] {
  const n = p.slice(1).map(([x, z], i): P2 => { const l = long(p[i], [x, z]); return [-(z - p[i][1]) / l, (x - p[i][0]) / l]; });
  return p.map(([x, z], i): P2 => {
    const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k];
  });
}
export interface Porch { d: number; y: number; top: number; c: string; edge: string; deep?: number; kind?: number; posts?: string; every?: number; brace?: boolean; stays?: number; skip?: number[] }
/** A roof over the footpath that turns corners with the wall behind it: on posts, or hung from stays. `y` and `top` are true heights of its edge and of where it meets the wall. */
export function porch(b: Brush, run: P2[], o: Porch) {
  const out = offset(run, o.d), deep = o.deep ?? 0.2, under = mixHex(o.edge, '#7f7a74', 0.45);
  for (let i = 0; i + 1 < run.length; i++) {
    const m = b.chunks.at(...out[i]), g = wall(out[i], out[i + 1], o.y), l = long(out[i], out[i + 1]), V = ([x, z]: P2, h: number): V3 => [x, h, z];
    m.poly([V(out[i], o.y), V(out[i + 1], o.y), V(run[i + 1], o.top), V(run[i], o.top)], o.c, o.kind ?? M.IRON);
    m.poly([V(out[i + 1], o.y - 0.04), V(out[i], o.y - 0.04), V(run[i], o.top - 0.05), V(run[i + 1], o.top - 0.05)], under, M.BOARD);
    m.box(g, -0.02, -deep, -0.06, l + 0.02, 0.04, 0.03, o.edge, M.PLAIN);
    const n = Math.max(1, Math.round(l / (o.every ?? 2.8)));
    for (let k = i ? 1 : 0; k <= n; k++) {
      if (o.skip?.includes(i * 10 + k)) continue;
      const x = (l * k) / n;
      if (o.posts) {
        const p = g.at(x, 0, -0.1), y = ground(p[0], p[2]);
        m.rod([p[0], y - 0.1, p[2]], [p[0], y + 0.5, p[2]], 0.085, 0.085, o.posts, 8);
        m.rod([p[0], y + 0.5, p[2]], [p[0], o.y - deep, p[2]], 0.06, 0.055, o.posts, 6);
        b.discs.push([p[0], p[2], 0.1]);
        if (o.brace) for (const s of [-1, 1]) {
          if ((k === 0 && s < 0) || (k === n && s > 0)) continue;
          for (let q = 0; q < 4; q++) { const A = (q / 4) * 1.571, B = ((q + 1) / 4) * 1.571; m.rod(g.at(x + s * 0.62 * (1 - Math.cos(A)), -deep - 0.62 + 0.62 * Math.sin(A), -0.1), g.at(x + s * 0.62 * (1 - Math.cos(B)), -deep - 0.62 + 0.62 * Math.sin(B), -0.1), 0.04, 0.04, o.posts, 4); }
        }
      } else if (o.stays) m.rod(g.at(x, 0.02, -0.1), g.at(x, o.stays, -o.d + 0.03), 0.018, 0.018, '#8d8a86', 3);
    }
  }
  return out;
}
/** A triangle with a raised edge, standing on a wall. */
export function pediment(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, c: string, edge: string, z = 0.06) {
  plate(m, f, [[x - w / 2, y], [x + w / 2, y], [x, y + h]], -0.22, z, c, M.RENDER);
  for (const s of [-1, 1]) m.rod(f.at(x + s * (w / 2 + 0.12), y, z), f.at(x, y + h + 0.08, z), 0.09, 0.09, edge, 4);
}
/** Posts and pipes along a line, `h` high over the ground: `rails` gives the height of each pipe as a fraction. Stops you walking through. */
export function rail(b: Brush, p: P2[], o: { h?: number; c?: string; rails?: number[]; every?: number; mesh?: string; at?: (x: number, z: number) => number; seg?: boolean; r?: number } = {}) {
  const { h = 1.05, c = '#c3cacb', rails = [1, 0.62, 0.3], every = 2.1, at = ground, r = 0.028 } = o;
  p.slice(1).forEach((q, i) => {
    const a = p[i], l = long(a, q), n = Math.max(1, Math.round(l / every)), P = (t: number, u: number): V3 => { const x = a[0] + (q[0] - a[0]) * t, z = a[1] + (q[1] - a[1]) * t; return [x, at(x, z) + u, z]; };
    for (let k = 0; k <= n; k++) {
      const m = b.chunks.at(...a), t = k / n;
      if (k || !i) m.rod(P(t, -0.05), P(t, h), r * 1.25, r * 1.25, c, 5);
      if (k === n) break;
      for (const s of rails) m.rod(P(t, h * s), P((k + 1) / n, h * s), s === 1 ? r * 1.2 : r * 0.7, s === 1 ? r * 1.2 : r * 0.7, c, s === 1 ? 5 : 3);
      if (o.mesh) { const w = l / n; m.poly([P(t, 0.08), P((k + 1) / n, 0.08), P((k + 1) / n, h * 0.96), P(t, h * 0.96)], o.mesh, M.BARS, [0, 0, w, 0, w, 1, 0, 1]); }
    }
    if (o.seg !== false) b.segs.push([a[0], a[1], q[0], q[1]]);
  });
}
/** A wall of one thickness along a line, its corners mitred, its top following the ground or at a true height. `c2` colours every other length. */
export function kerbWall(b: Brush, p: P2[], o: { h: number; lo?: number; t?: number; c: string; c2?: string; cap?: string; kind?: number; level?: (x: number, z: number) => number; seg?: boolean }) {
  const T = (o.t ?? 0.24) / 2, level = o.level ?? ground, lo = o.lo ?? 0.4, kind = o.kind ?? M.RENDER;
  const out = p.slice(1).map(([x, z], i): P2 => { const l = long(p[i], [x, z]); return [-(z - p[i][1]) / l, (x - p[i][0]) / l]; });
  const miter = p.map((_, i): P2 => { const a = out[Math.max(0, i - 1)], c = out[Math.min(out.length - 1, i)], k = 1 / Math.max(0.6, 1 + a[0] * c[0] + a[1] * c[1]); return [(a[0] + c[0]) * k, (a[1] + c[1]) * k]; });
  p.slice(1).forEach((q, i) => {
    const a = p[i], l = long(a, q), n = Math.max(1, Math.round(l / 2.4)), c = i % 2 && o.c2 ? o.c2 : o.c;
    const at = (k: number) => { const t = k / n, x = a[0] + (q[0] - a[0]) * t, z = a[1] + (q[1] - a[1]) * t, y = level(x, z), [u, v] = k ? k === n ? miter[i + 1] : out[i] : miter[i]; return (s: number, h: number): V3 => [x + u * T * s, y + h, z + v * T * s]; };
    for (let k = 0; k < n; k++) {
      const m = b.chunks.at(a[0] + ((q[0] - a[0]) * k) / n, a[1] + ((q[1] - a[1]) * k) / n), A = at(k), B = at(k + 1), w = l / n, uv = [0, 0, w, 0, w, o.h + lo, 0, o.h + lo];
      m.poly([A(1, -lo), B(1, -lo), B(1, o.h), A(1, o.h)], c, kind, uv);
      m.poly([B(-1, -lo), A(-1, -lo), A(-1, o.h), B(-1, o.h)], c, kind, uv);
      m.poly([A(1.25, o.h), B(1.25, o.h), B(-1.25, o.h), A(-1.25, o.h)], o.cap ?? mixHex(o.c, '#ffffff', 0.3), M.RENDER);
      if (!i && !k) m.poly([A(-1, -lo), A(1, -lo), A(1, o.h), A(-1, o.h)], c, kind);
      if (i === p.length - 2 && k === n - 1) m.poly([B(1, -lo), B(-1, -lo), B(-1, o.h), B(1, o.h)], c, kind);
    }
    if (o.seg !== false) b.segs.push([a[0], a[1], q[0], q[1]]);
  });
}
/** Benches end to end from `p` to `q`. Whoever sits there looks the way a wall from `p` to `q` faces. */
export function benches(b: Brush, p: P2, q: P2, slat = '#b99a72', leg = '#3f4144') {
  const l = long(p, q), n = Math.max(1, Math.round(l / 1.95)), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, a = Math.atan2(ux, -uz);
  for (let k = 0; k < n; k++) { const t = (l * (k + 0.5)) / n, x = p[0] + ux * t, z = p[1] + uz * t; bench(b.chunks.at(x, z), x, z, a, l / n - 0.06, slat, leg); }
  const P = (s: number, d: number): P2 => [p[0] + ux * s - uz * d, p[1] + uz * s + ux * d];
  b.solids.push({ p: [P(0, 0.26), P(l, 0.26), P(l, -0.32), P(0, -0.32)], top: ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) + 0.9 });
}
/** The points of a shape in the order that faces it upwards. */
export const upward = (p: P2[]) => (p.reduce((s, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * z; }, 0) < 0 ? p : [...p].reverse());
export const circle = (x: number, z: number, r: number, n: number): P2[] => Array.from({ length: n }, (_, i): P2 => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]);
/** A line of lot fronts from west to east, and a stretch of it `by` metres back from the street. */
export const along = (p: P2[]) => {
  const at = (x: number): P2 => { let i = 0; while (i < p.length - 2 && p[i + 1][0] < x) i++; const [ax, az] = p[i], [bx, bz] = p[i + 1]; return [x, az + ((x - ax) / (bx - ax)) * (bz - az)]; };
  return at;
};
/** A point of the ground in a wall's own terms: along it, and out from it. */
export const into = (f: Frame, [x, z]: P2): P2 => { const dx = x - f.ox, dz = z - f.oz; return [dx * f.ux + dz * f.uz, -dx * f.uz + dz * f.ux]; };
/** A string course: a moulding round some walls. */
export const course = (m: Mesher, walls: [Frame, number][], y0: number, y1: number, out: number, c: string, kind: number = M.PLAIN) => { for (const [f, w] of walls) m.box(f, -out * 0.6, y0, -0.02, w + out * 0.6, y1, out, c, kind, 'b'); };
/** A lifebuoy hung upright, its face along `u`. */
export const buoy = (m: Mesher, [x, y, z]: V3, ux: number, uz: number) => { for (let k = 0; k < 10; k++) { const q = (t: number): V3 => [x + ux * Math.cos(t) * 0.28, y + Math.sin(t) * 0.28, z + uz * Math.cos(t) * 0.28]; m.rod(q(k * 0.6283), q(k * 0.6283 + 0.6283), 0.058, 0.058, k % 5 ? '#e2873c' : '#f4f1e6', 5); } };
