import { glass } from '../kit';
import { ground } from '../land';
import { Frame, hex, mixHex, type Mesher, type V3 } from '../mesher';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';

export const WHITE = '#f1efe6', COAL = '#4a4e55', BLACK = '#33353b', CONCRETE = '#d3d2cc', STONE = '#cfb58c', PIPE = '#aab0af';
export const GREEN = ['#7f9c5c', '#93ab62', '#6c8a55'], DEEP = ['#5f7f4d', '#6f8f55', '#52704a', '#809a5a'], FRESH = ['#8fae5b', '#a4bd66', '#7b9c55', '#b7c874'];

/** The frame of a wall between two points on the ground, left to right as seen from outside. */
export const wall = (a: P2, b: P2, y: number) => Frame.wall(a[0], a[1], b[0], b[1], y);
export const long = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** The plan of something `d` deep behind a front that runs from `a` to `b`. */
export const plan = (a: P2, b: P2, d: number): P2[] => { const l = long(a, b), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; return [a, b, [b[0] + nx * d, b[1] + nz * d], [a[0] + nx * d, a[1] + nz * d]]; };
export const spot = (f: Frame, x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };
/** How far the ground stands above a frame's floor, just in front of its wall. */
export const rise = (f: Frame, x: number, z = 0.5) => ground(...spot(f, x, z)) - f.oy;
/** Bare walls round a plan, from below ground to `top`. */
export function shell(m: Mesher, p: P2[], y: number, top: number, c: string, kind: number, lo = -3) {
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; m.box(wall(a, b, y), 0, lo, -0.02, long(a, b), top, 0, c, kind, 'btdlr'); });
}
/** A flat lid over a plan with no dents in it. */
export const lid = (m: Mesher, p: P2[], y: number, c: string, kind: number = M.RENDER) => m.poly(p.map(([x, z]): V3 => [x, y, z]), c, kind, undefined, [0, 1, 0]);
/** Glass in a flat frame, `n` panes side by side; `y` is its sill. */
export function pane(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, c = COAL, n = 1, kind: number = M.GLASS, z = 0) {
  m.box(f, x - w / 2 - 0.07, y - 0.07, z, x + w / 2 + 0.07, y + h + 0.07, z + 0.05, c, M.PLAIN, 'b');
  for (let i = 0; i < n; i++) glass(m, f, x - w / 2 + (w * i) / n + 0.03, y, x - w / 2 + (w * (i + 1)) / n - 0.03, y + h, z + 0.065, kind);
}
/** Level rails between posts. */
export function rungs(m: Mesher, f: Frame, x0: number, x1: number, y: number, z: number, h: number, c: string, n = 5, every = 1.6) {
  for (let k = 1; k <= n; k++) m.rod(f.at(x0, y + (h * k) / n, z), f.at(x1, y + (h * k) / n, z), k === n ? 0.026 : 0.012, k === n ? 0.026 : 0.012, c, k === n ? 5 : 3);
  for (let k = 0, s = Math.max(1, Math.round((x1 - x0) / every)); k <= s; k++) { const x = x0 + ((x1 - x0) * k) / s; m.rod(f.at(x, y, z), f.at(x, y + h, z), 0.022, 0.022, c, 4); }
}
/** Dabs of foliage about a point, `y` its true height. */
export const tuft = ({ leaves, rand }: Brush, at: V3, r: V3, n: number, size: number, tones: string[], round = 0.75) => leaves.clump(at, r, n, size, tones.map(hex), rand, round);
/** A clipped hedge with a square top, from the ground up to `h`, or standing on something `lift` high. */
export function box(b: Brush, a: P2, e: P2, h: number, t = 0.8, tones = DEEP, lift = 0) {
  const l = long(a, e), n = Math.max(1, Math.round(l / 1.1)), m = b.chunks.at(...a), core = mixHex(tones[0], '#4a5a48', 0.3);
  for (let i = 0; i < n; i++) {
    const at = (k: number): P2 => [a[0] + ((e[0] - a[0]) * k) / n, a[1] + ((e[1] - a[1]) * k) / n], p = at(i), q = at(i + 1), y = ground(...at(i + 0.5)) + lift, f = wall(p, q, y), w = l / n, u = (y1: number, z: number, x = w / 2) => f.at(x, y1, z);
    m.box(f, -0.02, lift ? 0 : -0.3, -t / 2 + 0.1, w + 0.02, h - 0.1, t / 2 - 0.1, core, M.HULL, 'd');
    const s = 0.3;
    for (const z of [-1, 1]) tuft(b, u(h / 2, z * (t / 2 - 0.05)), [w * 0.55, h / 2 - 0.05, 0.07], Math.round(w * h * 11), s, tones, 0.2);
    tuft(b, u(h - 0.06, 0), [w * 0.55, 0.07, t / 2 - 0.02], Math.round(w * t * 12), s, tones, 0.2);
  }
  b.segs.push([...a, ...e]);
}
/** A rosette of strap leaves: bromeliads, flax, agapanthus. */
export function rosette(m: Mesher, x: number, y: number, z: number, r: number, tones: string[], n = 11, up = 1.1) {
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996, dx = Math.cos(a), dz = Math.sin(a), w = r * 0.13, l = r * (0.75 + ((k * 7) % 5) * 0.07), c = tones[k % tones.length];
    let q: [V3, V3] | undefined;
    for (let s = 0; s <= 3; s++) {
      const t = s / 3, e = w * (1 - t * 0.8), px = x + dx * l * t, pz = z + dz * l * t, py = y + l * (up * t - up * 0.85 * t * t), v: [V3, V3] = [[px + dz * e, py, pz - dx * e], [px - dz * e, py, pz + dx * e]];
      if (q) { m.poly([q[0], v[0], v[1], q[1]], c, M.PLAIN, undefined, [0, 1, 0]); m.poly([q[1], v[1], v[0], q[0]], mixHex(c, '#3e4440', 0.25), M.PLAIN, undefined, [0, 1, 0]); }
      q = v;
    }
  }
}
/** A slope of roof with a window lying in it: `at(x, s)` is a point `s` metres back from the eave, measured level. */
export function skylight(m: Mesher, at: (x: number, s: number, up?: number) => V3, x: number, s: number, w = 0.8, d = 1.1, c = '#e9ece8') {
  const q = (e: number, up: number) => [at(x - w / 2 - e, s - d / 2 - e, up), at(x + w / 2 + e, s - d / 2 - e, up), at(x + w / 2 + e, s + d / 2 + e, up), at(x - w / 2 - e, s + d / 2 + e, up)];
  m.poly(q(0.08, 0.09), c); m.poly(q(-0.02, 0.12), '#8fa3b0', M.GLASS, [0.1, 0.1, 0.9, 0.1, 0.9, 0.9, 0.1, 0.9]);
}
export interface Lop { w: number; d: number; ridge: number; front: number; top: number; back: number; wc: string; wk: number; rc: string; bc?: string; rk?: number; trim: string; over?: number; sky?: P2[] }
/** Walls and a roof whose ridge runs along the front, `ridge` metres back from it, with eaves of different heights. */
export function lopsided(m: Mesher, f: Frame, o: Lop) {
  const { w, d, ridge, front, top, back } = o, over = o.over ?? 0.45, sf = (top - front) / ridge, sb = (top - back) / (d - ridge), kind = o.rk ?? M.IRON, k = 0.12, lo = -3;
  m.poly([f.at(0, lo, 0), f.at(w, lo, 0), f.at(w, front, 0), f.at(0, front, 0)], o.wc, o.wk, [0, lo, w, lo, w, front, 0, front]);
  m.poly([f.at(w, lo, -d), f.at(0, lo, -d), f.at(0, back, -d), f.at(w, back, -d)], o.wc, o.wk, [0, lo, w, lo, w, back, 0, back]);
  const side: P2[] = [[-d, lo], [0, lo], [0, front], [-ridge, top], [-d, back]];
  m.poly(side.map(([z, y]) => f.at(0, y, z)), o.wc, o.wk, side.flat());
  const other: P2[] = [[0, lo], [-d, lo], [-d, back], [-ridge, top], [0, front]];
  m.poly(other.map(([z, y]) => f.at(w, y, z)), o.wc, o.wk, other.flatMap(([z, y]) => [-z, y]));
  const at = (x: number, s: number, up = 0) => f.at(x, front + sf * s + up, -s), rear = (x: number, s: number, up = 0) => f.at(x, back + sb * s + up, -d + s);
  m.poly([at(-k, -over), at(w + k, -over), at(w + k, ridge), at(-k, ridge)], o.rc, kind);
  m.poly([rear(w + k, -0.3), rear(-k, -0.3), rear(-k, d - ridge), rear(w + k, d - ridge)], o.bc ?? o.rc, kind);
  for (const x of [-k, w + k]) { m.rod(at(x, -over, -0.05), at(x, ridge, -0.05), 0.07, 0.07, o.trim, 4); m.rod(rear(x, -0.3, -0.05), rear(x, d - ridge, -0.05), 0.07, 0.07, o.trim, 4); }
  m.rod(at(-k, ridge, 0.02), at(w + k, ridge, 0.02), 0.08, 0.08, mixHex(o.rc, '#fff8ea', 0.25), 5); m.rod(at(-k, -over, -0.03), at(w + k, -over, -0.03), 0.07, 0.07, o.trim, 5);
  for (const [x, s] of o.sky ?? []) skylight(m, at, x, s);
  return at;
}
/** A masonry wall along some points, its top `h` above the ground, stepping where the ground does. */
export function dwarf(b: Brush, p: P2[], h: number, c: string, kind: number, cap?: string, t = 0.26, step = 2.4) {
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, e] = [p[i], p[i + 1]], l = long(a, e), n = Math.max(1, Math.round(l / step)), m = b.chunks.at(...a);
    for (let k = 0; k < n; k++) {
      const at = (s: number): P2 => [a[0] + ((e[0] - a[0]) * s) / n, a[1] + ((e[1] - a[1]) * s) / n], u = at(k), v = at(k + 1), g0 = ground(...u), g1 = ground(...v), top = Math.max(g0, g1) + h, f = wall(u, v, 0), w = l / n;
      m.box(f, 0, Math.min(g0, g1) - 0.4, -t, w, top, 0, c, kind, 'd');
      if (cap) m.box(f, -0.03, top, -t - 0.04, w + 0.03, top + 0.1, 0.04, cap, M.RENDER, 'd');
    }
    b.segs.push([...a, ...e]);
  }
}
