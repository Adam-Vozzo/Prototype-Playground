import { glass } from '../kit';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';

/** The frame of a wall between two spots, left to right as seen from outside, with heights measured from 200 Darling Street. */
export const wall = (a: P2, b: P2, y = 0) => Frame.wall(a[0], a[1], b[0], b[1], y);
export const long = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const mix = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The spot `x` along a frame and `z` out from it. */
export const spot = (f: Frame, x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };
const turn = (p: P2[]) => p.reduce((s, [x, z], i) => { const q = p[(i + 1) % p.length]; return s + x * q[1] - q[0] * z; }, 0);
/** A flat top over a plan with no dents in it, at one height or at a height for each spot. */
export const lid = (m: Mesher, p: P2[], y: number | ((x: number, z: number) => number), c: string, kind: number = M.RENDER, up = true) => {
  const v = p.map(([x, z]): V3 => [x, typeof y === 'number' ? y : y(x, z), z]);
  m.poly(turn(p) > 0 === up ? v.reverse() : v, c, kind, v.flatMap(([x, , z]) => [x, z]), [0, up ? 1 : -1, 0]);
};
/** Bare walls round a plan, whichever way its corners run. */
export function shell(m: Mesher, p: P2[], lo: number, hi: number, c: string, kind: number = M.RENDER) {
  const q = turn(p) > 0 ? [...p].reverse() : p;
  q.forEach((a, i) => { const b = q[(i + 1) % q.length]; m.box(wall(a, b), 0, lo, -0.02, long(a, b), hi, 0, c, kind, 'btdlr'); });
}
/** Stops the walker along a line. */
export const bar = (b: Brush, ...p: P2[]) => { for (let i = 1; i < p.length; i++) b.segs.push([...p[i - 1], ...p[i]]); };

/** A window or glass door `w` by `h`, divided into `n` leaves. */
export function lights(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, n: number, c: string, z = 0) {
  m.box(f, x - w / 2 - 0.07, y - 0.07, z, x + w / 2 + 0.07, y + h + 0.07, z + 0.06, c, M.PLAIN, 'b');
  for (let i = 0; i < n; i++) glass(m, f, x - w / 2 + (w * i) / n + 0.035, y, x - w / 2 + (w * (i + 1)) / n - 0.035, y + h, z + 0.075);
}
/** Posts and pipes along a line whose heights are given: each number in `rails` is a pipe, as a fraction of `h`. */
export function rail(b: Brush, p: V3[], o: { h?: number; c?: string; rails?: number[]; every?: number; bars?: string; r?: number; seg?: boolean } = {}) {
  const { h = 1, c = '#c3cacb', rails = [1, 0.55], every = 1.9, r = 0.026 } = o;
  p.slice(1).forEach((q, i) => {
    const a = p[i], l = Math.hypot(q[0] - a[0], q[2] - a[2]), n = Math.max(1, Math.round(l / every)), m = b.chunks.at(a[0], a[2]);
    const P = (t: number, u: number): V3 => [a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t + u, a[2] + (q[2] - a[2]) * t];
    for (let k = i ? 1 : 0; k <= n; k++) m.rod(P(k / n, -0.08), P(k / n, h), r * 1.2, r * 1.2, c, 5);
    for (const s of rails) m.rod(P(0, h * s), P(1, h * s), s === 1 ? r * 1.2 : r * 0.8, s === 1 ? r * 1.2 : r * 0.8, c, s === 1 ? 6 : 4);
    if (o.bars) m.poly([P(0, 0.06), P(1, 0.06), P(1, h * 0.97), P(0, h * 0.97)], o.bars, M.BARS, [0, 0, l, 0, l, 1, 0, 1]);
    if (o.seg !== false) b.segs.push([a[0], a[2], q[0], q[2]]);
  });
}

/** A curved skin over rows of points, shaded smoothly across them. Give its rows so that it faces out to the right of the way they run. */
export function skin(m: Mesher, q: V3[][], c: string | ((i: number, j: number) => string), kind: number = M.PLAIN) {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], n = q.length, k = q[0].length;
  const normal = (i: number, j: number): V3 => {
    const u = sub(q[Math.min(n - 1, i + 1)][j], q[Math.max(0, i - 1)][j]), v = sub(q[i][Math.min(k - 1, j + 1)], q[i][Math.max(0, j - 1)]);
    const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const N = q.map((r, i) => r.map((_, j) => normal(i, j)));
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < k; j++)
    m.poly([q[i][j], q[i + 1][j], q[i + 1][j + 1], q[i][j + 1]], typeof c === 'string' ? c : c(i, j), kind, [i * 0.4, j * 0.3, i * 0.4 + 0.4, j * 0.3, i * 0.4 + 0.4, j * 0.3 + 0.3, i * 0.4, j * 0.3 + 0.3], [N[i][j], N[i + 1][j], N[i + 1][j + 1], N[i][j + 1]]);
}

/** A weathered block or shelf of sandstone, wider at its foot, turned by `a`. */
export function rock(m: Mesher, x: number, y: number, z: number, u: number, v: number, h: number, a: number, c: string, seed = 1) {
  const s = Math.sin(a), k = Math.cos(a), n = 8, r = (i: number) => 0.86 + (((i * 7 + seed * 13) % 9) / 9) * 0.28;
  const at = (i: number, t: number, q: number): V3 => { const w = (i / n) * Math.PI * 2, e = Math.cos(w), f = Math.sin(w), d = (Math.max(Math.abs(e), Math.abs(f)) ** -0.72) * r(i % n) * t; return [x + e * u * d * k - f * v * d * s, y + q, z + e * u * d * s + f * v * d * k]; };
  const rows = [[1.06, -0.4], [1.02, h * 0.62], [0.9, h * 0.95], [0.5, h * 1.03]];
  skin(m, Array.from({ length: n + 1 }, (_, i) => rows.map(([t, q]) => at(n - i, t, q))), (i, j) => (j === 2 ? mixHex(c, '#fff3dc', 0.22) : (i + seed) % 3 ? c : mixHex(c, '#8f7a5c', 0.14)), M.RENDER);
  m.poly(Array.from({ length: n }, (_, i) => at(n - i, 0.5, h * 1.03)), mixHex(c, '#fff3dc', 0.26), M.RENDER, undefined, [0, 1, 0]);
}

/** Broad stone treads from the edge `a`–`b` down to the edge `d`–`c`. */
export function flight(b: Brush, [p, q, r, s]: [P2, P2, P2, P2], from: number, to: number, n: number, c: string) {
  const m = b.chunks.at(...p), dark = mixHex(c, '#7d6a52', 0.25);
  for (let k = 0; k < n; k++) {
    const A = mix(p, s, k / n), B = mix(q, r, k / n), C = mix(q, r, (k + 1) / n), D = mix(p, s, (k + 1) / n), y = from + ((to - from) * k) / n + 0.045, z = from + ((to - from) * (k + 1)) / n - 0.1;
    lid(m, [A, B, C, D], y, k % 2 ? c : mixHex(c, '#fff3dc', 0.2));
    const face = (u: P2, v: P2, lo: number) => { const f = wall(u, v); m.box(f, 0, lo, -0.02, long(u, v), y, 0, dark, M.STONE, 'btdlr'); };
    face(D, C, z); face(C, D, z); face(A, D, to - 0.5); face(D, A, to - 0.5); face(B, C, to - 0.5); face(C, B, to - 0.5);
    if (!k) { face(B, A, from - 0.4); face(A, B, from - 0.4); }
  }
}

export interface Hull { L: number; w: number; free: number; deep?: number; sheer?: number; stern?: number; c: string; band?: string; under?: string }
/**
 * A round-bilged hull `L` long and `w` wide in the middle, standing `free` out of the water. `P` puts it in the world: how far forward, up and to
 * starboard. Gives back where its gunwale runs, port then starboard, from stern to bow.
 */
export function hull(m: Mesher, P: (l: number, h: number, s: number) => V3, o: Hull) {
  const { L, w, free, deep = 0.35, sheer = 0.22, stern = 0.72 } = o, N = 10;
  const beam = (t: number) => (w / 2) * (t < 0.55 ? stern + (1 - stern) * Math.sin((t / 0.55) * 1.571) : Math.cos(((t - 0.55) / 0.45) * 1.571) ** 0.72 || 0), top = (t: number) => free * (1 + sheer * (2 * t - 0.8) ** 2);
  const x = (t: number, q: number) => L * (t - 0.5) - (t > 0.6 ? (1 - q) * (t - 0.6) * L * 0.22 : 0);
  // From the keel up: how high, and how much of the beam.
  const ribs = [[0, 0.02], [0.12, 0.55], [0.38, 0.86], [0.72, 0.97], [0.86, 1], [1, 1]];
  for (const e of [-1, 1]) {
    const rows = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return ribs.map(([q, k]): V3 => P(x(t, q), -deep + (top(t) + deep) * q, e * beam(t) * k)); });
    skin(m, e > 0 ? rows : rows.reverse(), (_, j) => (j === 4 ? o.band ?? o.c : j < 1 ? o.under ?? o.c : o.c));
  }
  const back = ribs.map(([q, k]): V3 => P(x(0, q), -deep + (top(0) + deep) * q, beam(0) * k)), away = ribs.map(([q, k]): V3 => P(x(0, q), -deep + (top(0) + deep) * q, -beam(0) * k));
  for (let j = 0; j + 1 < ribs.length; j++) m.poly([away[j], back[j], back[j + 1], away[j + 1]], j === 4 ? o.band ?? o.c : o.c);
  return Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [P(x(t, 1), top(t), -beam(t)), P(x(t, 1), top(t), beam(t))] as [V3, V3]; });
}
/** Puts a boat in the world: `a` is the way its bow points, `roll` how far it leans. */
export const afloat = (x: number, y: number, z: number, a: number, roll = 0, pitch = 0) => (l: number, h: number, s: number): V3 => {
  const u = Math.cos(a), v = Math.sin(a), k = Math.cos(roll), q = Math.sin(roll), H = h * k - s * q, S = s * k + h * q, F = l * Math.cos(pitch) - H * Math.sin(pitch), Y = H * Math.cos(pitch) + l * Math.sin(pitch);
  return [x + u * F - v * S, y + Y, z + v * F + u * S];
};
