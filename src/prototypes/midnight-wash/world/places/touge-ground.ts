import type { Leg } from '../../core/leg';
import { clamp, smooth } from '../../core/rng';
import { K, type Brush, type Kind, type Mesher } from '../../paint/mesher';
import type { Rgb } from '../../core/types';

/** Smooth random number in 0–1 over the world, for hills and thickets that ignore where chunks end. */
export function lay(x: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const h = (p: number, q: number): number => { let t = Math.imul(p, 374761393) ^ Math.imul(q, 668265263); t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const p = h(i, j), q = h(i + 1, j), r = h(i, j + 1), s = h(i + 1, j + 1);
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
}
/** A place made level for a building or a pool: centre, radius, height above the road there, and how far the slope takes to rejoin. */
export interface Pad { s: number; out: number; side: -1 | 1; r: number; h: number; soft: number }
interface Row { x: number; z: number; y: number; c: number; n: number; half: number; bank: number }
/** How far past a fork the two branches share a shoulder of land, and how far below the road a town's streets lie. */
export const SPLIT = 520, TOWN = 15;
export const wild = (l: Leg): boolean => l.spec.place === 'touge' || l.spec.place === 'coast';
/** Height of the ground above the road, `out` metres past the barrier; x and z are the world, s the nearest point of the road. */
export type Profile = (side: -1 | 1, out: number, s: number, x: number, z: number) => number;

/**
 * The ground beside a road, as one continuous surface. Each stretch of road owns the ground nearer to it than to any other stretch, so hillsides
 * never fold inside a hairpin or bury the road's other limb: two limbs' slopes meet on the line halfway between them, at the same height.
 */
export class Ground {
  private q: number[] = []; // x, z per road sample, for limits
  private low: number[] = []; // x, z, y, sparser, for heights
  /** Where the other branch's begin in `low`. */ private theirs: number;
  private lims = new Map<number, [number, number]>();
  private rows = new Map<number, Row>();
  /** The side the other branch of a fork is on, or 0. A wooded shoulder rises between the two; if the other is a town on legs, it falls away behind to the streets. */
  readonly split: -1 | 0 | 1 = 0; readonly town: boolean = false;
  constructor(readonly leg: Leg, from: number, to: number, private profile: Profile, private pads: Pad[] = [], reach = 320, /** Top of a retaining wall at s on one side: whatever the slope behind does, its edge sits on the coping. */ private brow: { side: -1 | 1; top: (s: number) => number } | null = null) {
    if (leg.twin && from < SPLIT) { this.split = leg.offset < 0 ? 1 : -1; this.town = !wild(leg.twin); }
    // Where one leg runs into the next they're the same road, a lane or two over: near the join they mustn't push each other's ground back.
    const add = (l: Leg, a: number, b: number, own = (_: number): boolean => true): void => { for (let s = Math.max(0, Math.ceil(a / 8) * 8); s <= Math.min(l.length, b); s += 8) { const f = l.at(s); if (own(s)) this.q.push(f.x, f.z); if (s % 16 === 0) this.low.push(f.x, f.z, f.y); } };
    const a = from - reach, b = to + reach;
    if (a < 0 && leg.from) add(leg.from, leg.from.length + a, leg.from.length - 8, (s) => s < leg.from!.length - 110);
    add(leg, a, b);
    if (b > leg.length) for (const n of leg.next) add(n, 8, b - leg.length, (s) => s > 110);
    this.theirs = this.low.length; if (leg.twin && from < 700) add(leg.twin, a, b);
  }
  private row(s: number): Row {
    let r = this.rows.get(s);
    if (!r) { const f = this.leg.at(s); this.rows.set(s, (r = { x: f.x, z: f.z, y: f.y, c: Math.cos(f.heading), n: Math.sin(f.heading), half: f.half, bank: f.bank })); }
    return r;
  }
  /** Half-way line to the nearest other stretch of road, left and right of station i (6 m apart). */
  private raw(i: number): [number, number] {
    let lim = this.lims.get(i);
    if (lim) return lim;
    const f = this.row(Math.max(0, Math.min(this.leg.length, i * 6))), Q = this.q; lim = [400, 400];
    for (let k = 0; k < Q.length; k += 2) {
      const dx = Q[k]! - f.x, dz = Q[k + 1]! - f.z, dot = dx * f.c + dz * f.n, r2 = dx * dx + dz * dz;
      if (r2 < 36) continue;
      if (dot > 0.3) lim[1] = Math.min(lim[1], r2 / (2 * dot)); else if (dot < -0.3) lim[0] = Math.min(lim[0], r2 / (-2 * dot));
    }
    this.lims.set(i, lim);
    return lim;
  }
  /** How far out from the barrier this side's ground belongs to s. Never jumps by more than a slope, so no slivers. */
  limit(s: number, side: -1 | 1): number {
    const j = side < 0 ? 0 : 1, f = s / 6, i0 = Math.round(f); let m = 400;
    for (let k = -4; k <= 4; k++) m = Math.min(m, this.raw(i0 + k)[j] + Math.max(0, Math.abs(f - i0 - k) - 1) * 14); // the stations either side count in full
    m -= this.row(s).half;
    // A town's fronts stand right up to its half of the land: leave them some.
    return this.town && side === this.split && s < SPLIT ? m - Math.max(0, Math.min(16, (m - 10) * 0.5)) * (1 - smooth(SPLIT - 110, SPLIT, s)) : m;
  }
  /** Middle of the shoulder between two branches, in metres out, or 0 where there isn't one. */
  crest(s: number, side: -1 | 1): number { return side === this.split && s < SPLIT ? Math.min(34, this.limit(s, side) * 0.52) : 0; }
  /** World position of the ground at (s, side, out); returns its height above the road at s. */
  at(s: number, side: -1 | 1, out: number, p: number[]): number {
    const r = this.row(s), d = (r.half + out) * side, x = r.x + r.c * d, z = r.z + r.n * d, Q = this.low, D = d * d;
    const edge = r.y - r.bank * side * r.half;
    let y = edge, near = 1e9;
    if (out > 1) {
      let w = 0, sum = 0;
      for (let i = 0; i < Q.length; i += 3) { const dx = Q[i]! - x, dz = Q[i + 1]! - z, r2 = dx * dx + dz * dz, k = 1 / (Math.max(0, r2 - D) + 200), g = k * k; if (i >= this.theirs && r2 < near) near = r2; w += g; sum += g * Q[i + 2]!; }
      y += (sum / w - edge) * smooth(1, 16, out);
    }
    let h = this.profile(side, out, s, x, z);
    if (side === this.split && s < SPLIT) {
      const lim = Math.max(1, this.limit(s, side)), c = Math.min(34, lim * 0.52), tall = Math.min(1, lim / 30) * (4.5 + 5 * lay(x * 0.03, z * 0.03));
      h += (tall * smooth(1, c, out) - (this.town ? (TOWN + tall) * smooth(c * 1.1, lim, out) : 0) - h) * (1 - smooth(SPLIT - 110, SPLIT, s));
    }
    // Further on, the half that's ours ends in their streets or their water: the hill is down there by then, not sawn off along the line.
    if (this.town && side === this.split && s > SPLIT - 110) h += (Math.min(h, -TOWN - 14) - h) * smooth(0.55, 1, Math.sqrt(D / near)) * smooth(6, 40, out) * smooth(SPLIT - 110, SPLIT, s);
    for (const a of this.pads) if (a.side === side) { const q = Math.hypot(s - a.s, out - a.out); if (q < a.r + a.soft) h += (a.h - h) * (1 - smooth(a.r, a.r + a.soft, q)); }
    if (this.brow && side === this.brow.side && out < 3.4) h += (this.brow.top(s) - r.bank * side * out + 0.17 * (out - 0.5) - (y - edge) - h) * (1 - smooth(1.75, 3.4, out));
    p[0] = x; p[1] = y + h; p[2] = z;
    return p[1] - r.y;
  }
  /** Seen from the next road, land needs an end: past the last column at `edge` it falls away to `foot`, t from 0 to 1, as far out as the land there is its own. Where that's nothing it only tucks in behind the neighbour's. Returns how far out. */
  fall(s: number, side: -1 | 1, edge: number, wide: number, foot: number, t: number, p: number[], /** World height of that last column, if you have it. */ top = NaN): number {
    const room = Math.min(wide, Math.max(0, this.limit(s, side) - edge)), o = edge + room * t, r = this.row(s), d = (r.half + o) * side; if (Number.isNaN(top)) { this.at(s, side, edge, p); top = p[1]!; }
    p[0] = r.x + r.c * d; p[2] = r.z + r.n * d; p[1] = top + clamp(foot - top, -9 - 0.85 * room, -1) * t * (0.55 + 0.45 * t) + (lay(p[0]! * 0.03, p[2]! * 0.03) - 0.5) * 60 * t * (1 - t) * Math.min(1, (o - edge) / 30);
    return o;
  }
  /** World height of the ground as it's drawn, flat between the mesh's columns: for things laid right on a steep slope. `start` as in layGround. */
  drawn(s: number, side: -1 | 1, out: number, start: number, p: number[], outs = OUTS): number {
    let i = 0; while (i < outs.length - 2 && start + outs[i + 1]! < out) i++;
    const a = start + outs[i]!, b = start + outs[i + 1]!; this.at(s, side, a, p); const y = p[1]!; this.at(s, side, b, p);
    return y + ((p[1]! - y) * (out - a)) / (b - a);
  }
}

const OUTS = [0, 1.2, 2.8, 5, 8, 12, 17, 24, 34, 48, 68, 98, 140, 200];
/** Lower than any water or street beside the leg: where its land ends, out of sight. */
export const footOf = (l: Leg): number => Math.min(l.at(0).y, l.at(l.length).y) - 32;
/** How far out the fall at the back of the land reaches, and the steps it's drawn in. */
export const FALL = 130; const FALLS = [0.3, 0.65, 1];
/** Lays the ground from `from` to `to` on one side, starting `start(s)` metres out. With a `fall`, it goes on down to footOf() that many metres beyond its last column. */
export function* layGround(m: Mesher, g: Ground, from: number, to: number, side: -1 | 1, start: (s: number) => number, look: { color: Rgb | ((s: number, out: number) => Rgb); kind?: Kind; reach?: number; outs?: number[]; fall?: number }): Generator<void, void> {
  const outs = (look.outs ?? OUTS).filter((o) => o <= (look.reach ?? 200)), G = outs.length, N = G + (look.fall ? FALLS.length : 0), foot = footOf(g.leg), step = (to - from) / Math.max(1, Math.round((to - from) / 5.4)), R = Math.round((to - from) / step) + 3;
  const P = new Float32Array(R * N * 3), H = new Float32Array(R * N * 2), p = [0, 0, 0];
  for (let i = 0; i < R; i++) {
    if (i % 4 === 0) yield;
    const s = clamp(from + (i - 1) * step, 0, g.leg.length), a = start(s), lim = Math.max(a, g.limit(s, side)), half = g.leg.at(s).half;
    for (let j = 0; j < N; j++) { const k = i * N + j, o = j < G ? Math.min(lim, a + outs[j]!) : g.fall(s, side, Math.min(lim, a + outs[G - 1]!), look.fall!, foot, FALLS[j - G]!, p, P[(i * N + G - 1) * 3 + 1]), h = j < G ? g.at(s, side, o, p) : p[1]! - g.leg.at(s).y; P[k * 3] = p[0]!; P[k * 3 + 1] = p[1]!; P[k * 3 + 2] = p[2]!; H[k * 2] = side * (half + o); H[k * 2 + 1] = h; }
  }
  const paint: Brush = { color: typeof look.color === 'function' ? [0, 0, 0] : look.color, kind: look.kind ?? K.SOIL }; m.use(paint);
  const n = [0, 0, 0], road: [number, number, number] = [0, 0, 0];
  const put = (i: number, j: number): void => {
    const a = (Math.min(R - 1, i + 1) * N + j) * 3, b = (Math.max(0, i - 1) * N + j) * 3, c = (i * N + Math.min(N - 1, j + 1)) * 3, d = (i * N + Math.max(0, j - 1)) * 3;
    const ux = P[a]! - P[b]!, uy = P[a + 1]! - P[b + 1]!, uz = P[a + 2]! - P[b + 2]!, vx = P[c]! - P[d]!, vy = P[c + 1]! - P[d + 1]!, vz = P[c + 2]! - P[d + 2]!;
    n[0] = uy * vz - uz * vy; n[1] = uz * vx - ux * vz; n[2] = ux * vy - uy * vx;
    const l = Math.hypot(n[0], n[1], n[2]) * (n[1] < 0 ? -1 : 1);
    if (Math.abs(l) < 1e-6) { n[0] = 0; n[1] = 1; n[2] = 0; } else { n[0] /= l; n[1] /= l; n[2] /= l; }
    const k = i * N + j; road[0] = from + (i - 1) * step; road[1] = H[k * 2]!; road[2] = H[k * 2 + 1]!;
    m.vert(P[k * 3]!, P[k * 3 + 1]!, P[k * 3 + 2]!, n[0], n[1], n[2], road[0], road[1], road);
  };
  yield;
  for (let i = 1; i < R - 2; i++) for (let j = 0; j < N - 1; j++) {
    if (j === 0 && i % 7 === 0) { yield; m.use(paint); }
    const o = H[(i * N + j) * 2]!, a = Math.abs(H[(i * N + j + 1) * 2]! - o), b = Math.abs(H[((i + 1) * N + j + 1) * 2]! - H[((i + 1) * N + j) * 2]!);
    if (a < 0.01 && b < 0.01 && j < G - 1) continue;
    if (typeof look.color === 'function') paint.color = look.color(from + (i - 0.5) * step, (outs[Math.min(G - 1, j)]! + outs[Math.min(G - 1, j + 1)]!) / 2);
    if (side > 0) { put(i, j); put(i, j + 1); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i + 1, j); } else { put(i, j + 1); put(i, j); put(i + 1, j); put(i, j + 1); put(i + 1, j); put(i + 1, j + 1); }
  }
}
