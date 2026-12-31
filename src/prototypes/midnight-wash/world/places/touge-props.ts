import type { Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K, type Glows, type Mesher } from '../../paint/mesher';
import { above, limb } from './touge-plants';

export const VERMILION: Rgb = [0.6, 0.085, 0.045], INK: Rgb = [0.045, 0.045, 0.06], STONE: Rgb = [0.24, 0.25, 0.27], TIMBER: Rgb = [0.17, 0.11, 0.085], WARM: Rgb = [1, 0.6, 0.26];

/** A rigid corner of the world: `a` metres along the road, `b` metres away from it, `y` up. */
export interface Spot { x: number; y: number; z: number; heading: number; side: -1 | 1 }
export function put(q: Spot, a: number, b: number, y: number): [number, number, number] {
  const c = Math.cos(q.heading), n = Math.sin(q.heading), d = b * q.side;
  return [q.x + c * d + n * a, q.y + y, q.z + n * d - c * a];
}
/** Box in a spot's own frame: la along the road, lb outward, from y0 to y1. */
export function block(m: Mesher, q: Spot, a: number, b: number, y0: number, la: number, lb: number, h: number, bottom = false): void {
  const p = put(q, a, b, y0); m.near(...above(p[1] + h / 2)); m.box(p[0], p[1], p[2], q.heading, lb, h, la, { top: true, bottom });
}
/** Four corners in the spot's frame, [a, b, y] each. */
export function face(m: Mesher, q: Spot, w: [number, number, number][], uv?: [number, number, number, number]): void {
  const [a, b, c, d] = w.map((v) => put(q, v[0], v[1], v[2])) as unknown as [number[], number[], number[], number[]];
  m.near(...above((a[1]! + c[1]!) / 2)); m.quad(a, b, c, d, uv ? { uv } : {});
}

/** Lumpy rock: an octahedron cut finer and pushed about, faces left flat. 32 triangles, or 8; big ones are cut again (128). */
export function boulder(m: Mesher, r: Rng, x: number, y: number, z: number, rx: number, ry: number, rz: number, fine = true): void {
  const V: [number, number, number][] = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -0.5, 0]], turn = r.next() * 6;
  const F = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]] as const;
  const seen = new Map<string, number[]>();
  const at = (v: readonly number[]): number[] => {
    const k = `${v[0]!.toFixed(2)},${v[1]!.toFixed(2)},${v[2]!.toFixed(2)}`; let p = seen.get(k);
    if (!p) { const l = Math.hypot(v[0]!, v[1]!, v[2]!) || 1, j = 0.78 + r.next() * 0.42, c = Math.cos(turn), s = Math.sin(turn), a = (v[0]! / l) * j, b = (v[2]! / l) * j; p = [x + (a * c - b * s) * rx, y + Math.min(v[1]! / l, Math.max(rx, rz) > 3.2 ? 0.62 : 1) * j * ry, z + (a * s + b * c) * rz]; seen.set(k, p); }
    return p;
  };
  const big = fine && Math.max(rx, ry, rz) > 3.2;
  const flat = (a: number[], b: number[], c: number[]): void => {
    const ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!, vx = c[0]! - a[0]!, vy = c[1]! - a[1]!, vz = c[2]! - a[2]!; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    for (const p of [a, b, c]) m.vert(p[0]!, p[1]!, p[2]!, nx / l, ny / l, nz / l, p[0]! + p[2]!, p[1]!, above(p[1]!));
  };
  // Broken again on the big ones, each new corner knocked in or out, the same wherever two faces share it.
  const knock = new Map<string, number[]>(), split = (p: number[], q: number[]): number[] => {
    const X = (p[0]! + q[0]!) / 2, Y = (p[1]! + q[1]!) / 2, Z = (p[2]! + q[2]!) / 2, k = `${X.toFixed(2)},${Y.toFixed(2)},${Z.toFixed(2)}`; let v = knock.get(k);
    if (!v) { const j = 0.98 + r.next() * 0.2; v = [x + (X - x) * j, Y + (r.next() - 0.5) * ry * 0.08, z + (Z - z) * j]; knock.set(k, v); } return v;
  };
  const tri = (a: number[], b: number[], c: number[]): void => { if (!big) { flat(a, b, c); return; } const ab = split(a, b), bc = split(b, c), ca = split(c, a); flat(a, ab, ca); flat(ab, b, bc); flat(ca, bc, c); flat(ab, bc, ca); };
  for (const f of F) {
    const [a, b, c] = f.map((i) => V[i]!) as unknown as [number[], number[], number[]];
    if (!fine) { tri(at(a), at(b), at(c)); continue; }
    const mid = (p: number[], q: number[]): number[] => [(p[0]! + q[0]!) / 2, (p[1]! + q[1]!) / 2, (p[2]! + q[2]!) / 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    tri(at(a), at(ab), at(ca)); tri(at(ab), at(b), at(bc)); tri(at(ca), at(bc), at(c)); tri(at(ab), at(bc), at(ca));
  }
}

/** Shrine gate facing the road, `w` between its posts, `h` to the lintel. */
export function torii(m: Mesher, q: Spot, a: number, b: number, y: number, w: number, h: number): void {
  const rad = 0.045 * h;
  m.use({ color: VERMILION, kind: K.WOOD, seed: 0.3 });
  for (const s of [-1, 1]) limb(m, [[...put(q, a + (s * w) / 2, b, y - 0.8), rad], [...put(q, a + s * (w / 2 - 0.05 * h), b, y + h), rad * 0.86]], 7);
  block(m, q, a, b, y + h * 0.76, w * 1.16, rad * 1.1, rad * 1.7, true);
  block(m, q, a, b, y + h * 0.86, rad * 1.6, rad * 0.9, h * 0.15);
  // The lintel curves up at its ends; a dark cap sits on it.
  const N = 6, L = w * 1.62, lift = (t: number): number => h * 0.085 * Math.pow(Math.abs(t), 2.2);
  for (const [y0, tall, deep, color] of [[h, rad * 1.7, rad * 1.5, VERMILION], [h + rad * 1.7, rad * 0.9, rad * 2.2, INK]] as const) {
    m.use({ color, kind: K.WOOD, seed: 0.3 });
    for (let i = 0; i < N; i++) {
      const t0 = (i / N) * 2 - 1, t1 = ((i + 1) / N) * 2 - 1, A = a + (t0 * L) / 2, B = a + (t1 * L) / 2, u = y + y0 + lift(t0), v = y + y0 + lift(t1), d = deep / 2;
      face(m, q, [[A, b - d, u], [B, b - d, v], [B, b - d, v + tall], [A, b - d, u + tall]]); face(m, q, [[B, b + d, v], [A, b + d, u], [A, b + d, u + tall], [B, b + d, v + tall]]);
      face(m, q, [[A, b - d, u + tall], [B, b - d, v + tall], [B, b + d, v + tall], [A, b + d, u + tall]]); face(m, q, [[A, b + d, u], [B, b + d, v], [B, b - d, v], [A, b - d, u]]);
    }
  }
  m.use({ color: INK, kind: K.STONE, seed: 0.3 });
  for (const s of [-1, 1]) block(m, q, a + (s * w) / 2, b, y - 0.5, rad * 2.9, rad * 2.9, 0.85);
}

/** Stone lantern with a flame in it, about 1.7 m. */
export function lantern(m: Mesher, g: Glows, q: Spot, a: number, b: number, y: number, k = 1, lit = true): void {
  m.use({ color: STONE, kind: K.STONE, seed: 0.7 });
  block(m, q, a, b, y - 0.3, 0.62 * k, 0.62 * k, 0.5 * k); block(m, q, a, b, y + 0.2 * k, 0.24 * k, 0.24 * k, 0.62 * k); block(m, q, a, b, y + 0.82 * k, 0.56 * k, 0.56 * k, 0.12 * k, true);
  m.use(lit ? { color: WARM, kind: K.PLAIN, glow: 0.9, seed: 0.7 } : { color: INK }); block(m, q, a, b, y + 0.94 * k, 0.36 * k, 0.36 * k, 0.3 * k);
  m.use({ color: STONE, kind: K.STONE, seed: 0.7 });
  for (const s of [-1, 1]) for (const t of [-1, 1]) block(m, q, a + s * 0.19 * k, b + t * 0.19 * k, y + 0.94 * k, 0.07 * k, 0.07 * k, 0.3 * k);
  const top = y + 1.24 * k, e = 0.46 * k, c: [number, number, number] = [a, b, top + 0.34 * k];
  const ring: [number, number, number][] = [[a - e, b - e, top], [a + e, b - e, top], [a + e, b + e, top], [a - e, b + e, top]];
  for (let i = 0; i < 4; i++) face(m, q, [ring[i]!, ring[(i + 1) % 4]!, c, c]);
  face(m, q, [ring[3]!, ring[2]!, ring[1]!, ring[0]!]);
  block(m, q, a, b, top + 0.28 * k, 0.13 * k, 0.13 * k, 0.2 * k);
  if (lit) g.add(put(q, a, b, y + 1.08 * k), [1, 0.56, 0.22], 0.9 * k, 0.4);
}

/** A little roadside Jizo in a red bib. */
export function jizo(m: Mesher, q: Spot, a: number, b: number, y: number, k: number): void {
  m.use({ color: [0.34, 0.35, 0.37], kind: K.ROCK, seed: 0.2 });
  const [x, y0, z] = put(q, a, b, y), at = (h: number, rad: number): number[] => [x, y0 + h * k, z, rad * k];
  limb(m, [at(-0.2, 0.32), at(0.1, 0.32)], 6); limb(m, [at(0.1, 0.23), at(0.32, 0.25), at(0.66, 0.2), at(0.74, 0.1)], 7); limb(m, [at(0.72, 0.1), at(0.8, 0.17), at(0.93, 0.18), at(1.04, 0.11), at(1.08, 0.01)], 7);
  m.use({ color: [0.62, 0.05, 0.04], kind: K.PLASTER, seed: 0.5 });
  face(m, q, [[a - 0.2 * k, b - 0.25 * k, y + 0.4 * k], [a + 0.2 * k, b - 0.25 * k, y + 0.4 * k], [a + 0.13 * k, b - 0.15 * k, y + 0.73 * k], [a - 0.13 * k, b - 0.15 * k, y + 0.73 * k]]);
  for (const s of [-1, 1]) face(m, q, [[a + s * 0.2 * k, b - 0.25 * k, y + 0.42 * k], [a + s * 0.27 * k, b - 0.02 * k, y + 0.46 * k], [a + s * 0.15 * k, b, y + 0.73 * k], [a + s * 0.13 * k, b - 0.15 * k, y + 0.73 * k]]);
}

/** Pitched roof with deep eaves and a ridge: la along the road, lb across, eaves at y, rising `rise`. `hip` pulls the ridge ends in. */
export function roof(m: Mesher, q: Spot, a: number, b: number, y: number, la: number, lb: number, rise: number, hip: number, color: Rgb, kind: typeof K.KAWARA | typeof K.FOLIAGE = K.KAWARA): void {
  const A = la / 2, B = lb / 2, R = A - hip, S = Math.hypot(B, rise), sag = rise * 0.42;
  m.use({ color, kind, seed: 0.4 });
  // Two flats a side, so the slope curves like an old roof.
  for (const s of [-1, 1]) {
    const e = (u: number): [number, number, number] => [a + u * A, b + s * B, y + (Math.abs(u) > 0.99 ? 0.12 * rise : 0)], mid = (u: number): [number, number, number] => [a + u * (A + R) * 0.5, b + (s * B) / 2, y + sag], t = (u: number): [number, number, number] => [a + u * R, b, y + rise];
    const w = (i: number, j: number): void => { face(m, q, s < 0 ? [e(i), e(j), mid(j), mid(i)] : [e(j), e(i), mid(i), mid(j)], [i * A, S, j * A, S / 2]); face(m, q, s < 0 ? [mid(i), mid(j), t(j), t(i)] : [mid(j), mid(i), t(i), t(j)], [i * A, S / 2, j * A, 0]); };
    w(-1, 0); w(0, 1);
  }
  for (const s of [-1, 1]) {
    const e = (v: number): [number, number, number] => [a + s * A, b + v * B, y + 0.12 * rise], mid = (v: number): [number, number, number] => [a + (s * (A + R)) / 2, b + (v * B) / 2, y + sag];
    if (hip < 0.05) { m.use({ color: [0.4, 0.36, 0.3], kind: K.PLASTER, seed: 0.4 }); face(m, q, [e(-1), e(1), mid(1), mid(-1)]); face(m, q, [mid(-1), mid(1), [a + s * R, b, y + rise], [a + s * R, b, y + rise]]); m.use({ color, kind, seed: 0.4 }); }
    else { face(m, q, [e(-1), e(1), mid(1), mid(-1)], [-B, S, B, S / 2]); face(m, q, [mid(-1), mid(1), [a + s * R, b, y + rise], [a + s * R, b, y + rise]], [-B / 2, S / 2, B / 2, 0]); }
  }
  // Shadowed underside, and the ridge.
  m.use({ color: [0.07, 0.055, 0.06], kind: K.WOOD, seed: 0.1 }); face(m, q, [[a - A, b + B, y - 0.03], [a + A, b + B, y - 0.03], [a + A, b - B, y - 0.03], [a - A, b - B, y - 0.03]]);
  m.use({ color: [color[0] * 0.8, color[1] * 0.8, color[2] * 0.9], kind: K.KAWARA, seed: 0.9 }); block(m, q, a, b, y + rise - 0.12, R * 2 + 0.5, 0.36, 0.36);
}

/** Low wooden house: walls, paper windows towards the road, some of them lit, a tiled roof. Origin at the middle of its floor. */
export function house(m: Mesher, g: Glows, r: Rng, q: Spot, a: number, b: number, y: number, la: number, lb: number, o: { lit?: number; storeys?: number; roof?: Rgb; wall?: Rgb; hip?: number; shop?: boolean } = {}): void {
  const st = o.storeys ?? 1, H = 2.7 * st, seed = r.next(), wall = o.wall ?? TIMBER;
  m.use({ color: STONE, kind: K.STONE, seed }); block(m, q, a, b, y - 2.2, la + 0.5, lb + 0.5, 2.5);
  // Dark boards below, plaster above, posts between: the ends are what you see coming.
  m.use({ color: wall, kind: K.WOOD, seed }); block(m, q, a, b, y + 0.3, la, lb, H);
  const plaster: Rgb = [0.66, 0.63, 0.56], top = y + 0.3 + H;
  for (const s of [-1, 1]) {
    const x = a + s * (la / 2 + 0.02), X = x + s * 0.03; m.use({ color: plaster, kind: K.PLASTER, seed });
    for (let f = 0; f < st; f++) { const lo = y + 0.3 + f * 2.7 + (f ? 0.35 : 1.15), hi = Math.min(top, y + 0.3 + (f + 1) * 2.7 - 0.12); face(m, q, [[x, b - lb / 2, lo], [x, b + lb / 2, lo], [x, b + lb / 2, hi], [x, b - lb / 2, hi]]); }
    m.use({ color: [0.1, 0.07, 0.065], kind: K.WOOD, seed }); for (const v of [-0.5, -0.2, 0.2, 0.5]) { const p = b + v * (lb - 0.16); face(m, q, [[X, p - 0.08, y + 0.3], [X, p + 0.08, y + 0.3], [X, p + 0.08, top], [X, p - 0.08, top]]); }
  }
  const n = Math.max(2, Math.round(la / 1.9)), w = la / n;
  for (let f = 0; f < st; f++) for (let i = 0; i < n; i++) {
    const x = a - la / 2 + (i + 0.5) * w, lit = r.chance(o.lit ?? 0.3) || (o.shop && f === 0), z = b - lb / 2 - 0.03, y0 = y + 0.42 + f * 2.7, h = f === 0 ? 1.95 : 1.3, up = f === 0 ? 0 : 0.5;
    if (!lit && r.chance(0.25)) continue;
    m.use({ color: [0.3, 0.27, 0.25], kind: K.SHOJI, glow: lit ? r.range(0.6, 0.95) : 0.0, seed: r.next() }); face(m, q, [[x - w * 0.42, z, y0 + up], [x + w * 0.42, z, y0 + up], [x + w * 0.42, z, y0 + up + h], [x - w * 0.42, z, y0 + up + h]], [0, 0, w * 0.84, h]);
    if (lit) g.add(put(q, x, z - 0.4, y0 + 1), [0.8, 0.44, 0.16], 1.5, 0.3);
  }
  for (const s of [-1, 1]) for (let f = 0; f < st; f++) { const lit = r.chance((o.lit ?? 0.3) * 1.4), x = a + s * (la / 2 + 0.07), u = y + f * 2.7, W = lb * 0.17; m.use({ color: [0.3, 0.27, 0.25], kind: K.SHOJI, glow: lit ? 0.8 : 0, seed: r.next() }); face(m, q, [[x, b - W, u + 1.1], [x, b + W, u + 1.1], [x, b + W, u + 2.3], [x, b - W, u + 2.3]], [0, 0, W * 2, 1.2]); if (lit) g.add(put(q, x + s * 0.4, b, u + 1.7), [0.7, 0.38, 0.14], 1.3, 0.2); }
  if (st > 1) roof(m, q, a, b - lb / 2 - 0.5, y + 2.75, la + 0.8, 1.7, 0.45, 0.5, o.roof ?? [0.12, 0.14, 0.18]);
  roof(m, q, a, b, y + 0.3 + H, la + 1.9, lb + 2.1, lb * 0.36, o.hip ?? 1.2, o.roof ?? [0.12, 0.14, 0.18]);
}
