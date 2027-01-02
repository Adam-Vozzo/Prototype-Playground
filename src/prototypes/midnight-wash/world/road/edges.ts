import { hash, lerp, smooth } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { JOIN_RUN, type Leg } from '../../core/leg';
import { K, type Brush, type Mesher } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { cap, cut, patch, post, put, sweep, type Cut, type Profile } from './kit';
import { LINE } from './lines';
import { block, guard, guardAt, TALL } from './guards';
import { hillSide, opposite, railed, seaSide, walled, wallHeight } from './layout';

export const PAINT = {
  concrete: { color: [0.44, 0.43, 0.46] as Rgb, kind: K.PARAPET }, dark: { color: [0.27, 0.27, 0.33] as Rgb, kind: K.PARAPET }, steel: { color: [0.55, 0.58, 0.62] as Rgb, kind: K.STEEL },
  white: { color: [0.8, 0.8, 0.77] as Rgb, kind: K.STEEL }, limewash: { color: [0.78, 0.77, 0.72] as Rgb, kind: K.PARAPET }, wall: { color: [0.36, 0.42, 0.46] as Rgb, kind: K.PANEL },
  stone: { color: [0.36, 0.35, 0.34] as Rgb, kind: K.BLOCKS }, grass: { color: [0.13, 0.19, 0.11] as Rgb, kind: K.VERGE }, dirt: { color: [0.24, 0.21, 0.18] as Rgb, kind: K.VERGE },
  amber: { color: [1, 0.5, 0.08] as Rgb, kind: K.REFLECT }, red: { color: [1, 0.12, 0.08] as Rgb, kind: K.REFLECT }, bright: { color: [0.95, 0.95, 0.9] as Rgb, kind: K.REFLECT },
} satisfies Record<string, Brush>;
export const TARMAC: Record<Leg['spec']['place'], Rgb> = { bayshore: [0.225, 0.23, 0.3], inner: [0.19, 0.19, 0.25], touge: [0.21, 0.2, 0.225], coast: [0.235, 0.235, 0.275] };
/** The tarmac at s of a leg: a road takes over the last one's and comes to its own over its first stretch, so no line lies across it where they meet. */
export const tarmacAt = (leg: Leg, s: number): Rgb => { const own = TARMAC[leg.spec.place], was = leg.from ? TARMAC[leg.from.spec.place] : own, k = smooth(0, JOIN_RUN, s); return k >= 1 || was === own ? own : [lerp(was[0], own[0], k), lerp(was[1], own[1], k), lerp(was[2], own[2], k)]; };

const KERB: Profile = [[0, 0], [0, 0.34], [0.07, 0.42], [0.42, 0.42], [0.95, 0.34], [0.95, -1.5]];
const MEDIAN: Profile = [[0, 0], [0, 0.08], [0.17, 0.32], [0.25, 0.86], [0.5, 0.86], [0.58, 0.32], [0.75, 0.08], [0.75, 0]];
const PARAPET: Profile = [[0, 0], [0.02, 1.0], [0.08, 1.06], [0.36, 1.06], [0.4, 0.98], [0.95, 0.4], [0.95, -1.5]];
const BEAM: Profile = [[0.09, 0.4], [0.02, 0.46], [0.02, 0.52], [0.08, 0.575], [0.02, 0.63], [0.02, 0.69], [0.09, 0.75]];
const SCREEN: Profile = [[0.24, 0.4], [0.24, 3.0], [0.14, 3.4]], LOW: Profile = [[0.24, 0.4], [0.24, 2.0], [0.1, 2.35]];
const SEAWALL: Profile = [[0, 0], [0, 0.62], [0.07, 0.72], [0.36, 0.72], [0.44, 0.62], [0.44, 0.02], [2.6, 0], [3.1, -5.5]];
/** The same wall cut down to a kerb, for the outside of a bend. */
const SILL: Profile = [[0, 0], [0, 0.2], [0.05, 0.26], [0.38, 0.26], [0.44, 0.2], [0.44, 0.02], [2.6, 0], [3.1, -5.5]];
const rail = (o: number, h: number, r: number): Profile => [[o - r, h - r], [o - r, h + r], [o + r, h + r], [o + r, h - r]];
/** Width of the Bayshore line's other side, from its median to its far wall. */
export const FAR = { at: 0.75, wide: 13.7 };

/** Everything standing along one side of the road between two changes of scenery. Every yield is a place where the rest may wait for the next frame. */
export function* edge(c: ChunkCtx, list: Cut[], side: -1 | 1): Generator<void, void> {
  const { leg, solid: m } = c, a = list[0]!.s, b = list[list.length - 1]!.s, mid = (a + b) / 2, place = leg.spec.place, wall = walled(leg, mid, side);
  const every = function* (gap: number, f: (q: Cut) => void, rest = 14): Generator<void, void> { let n = 0; for (let i = Math.ceil(a / gap - 1e-6); i * gap < b - 0.01; i++) { if (++n % rest === 0) yield; f(cut(leg, i * gap)); } };
  const D = (q: Cut, out: number): number => side * (q.half + out);
  /** Little reflectors that light up in your beams. */
  const eye = (q: Cut, out: number, h: number, brush: Brush, size = 0.09): void => { post(m, q, D(q, out), h, size, size, 0.03, brush, -0.05); };
  if (place === 'bayshore' || place === 'inner') {
    const across = side > 0 && opposite(leg, mid);
    if (wall) sweep(m, list, side, across ? MEDIAN : place === 'inner' ? PARAPET : KERB, PAINT.concrete);
    else {
      const kind = guardAt(leg, mid, side), was = a > 1 && !walled(leg, a - 1, side) && !leg.inTunnel(a - 1) ? guardAt(leg, a - 1, side) : kind;
      if (was !== kind) block(c, a, side, Math.max(TALL[was], TALL[kind]));
      yield* guard(c, list, side, kind, PAINT.concrete, PAINT.steel, across);
    }
    if (wall) {
      const P = wall === 'low' ? LOW : SCREEN, end = P[P.length - 1]![1]; sweep(m, list, side, P, { ...PAINT.wall, seed: wall === 'low' ? 1 : 0 });
      for (const h of wall === 'low' ? [] : [3.4]) sweep(m, list, side, rail(0.14, h, 0.05), PAINT.steel);
      if (!walled(leg, a - 1, side)) cap(m, list[0]!, side, [[0.2, 0.4], [0.2, end], [0.34, end], [0.34, 0.4]], PAINT.dark);
      if (!walled(leg, b + 1, side)) cap(m, list[list.length - 1]!, side, [[0.2, 0.4], [0.2, end], [0.34, end], [0.34, 0.4]], PAINT.dark);
    }
    yield* every(20, (q) => { eye(q, -0.02, 0.24, side < 0 ? PAINT.bright : PAINT.amber, 0.11); c.glows.add(put(q, D(q, -0.05), 0.3), side < 0 ? [0.75, 0.75, 0.68] : [0.9, 0.45, 0.08], 0.11, -1); });
    if (across) { yield; farSide(c, list); }
  } else if (place === 'touge') {
    if (side === hillSide(leg)) {
      sweep(m, list, side, (q) => { const h = wallHeight(leg, q.s); return [[0, 0], [0.02 + h * 0.06, h], [0.55 + h * 0.06, h + 0.02], [1.3, h + 0.1]]; }, PAINT.stone);
    } else {
      sweep(m, list, side, BEAM, PAINT.white); yield* every(4, (q) => post(m, q, D(q, 0.15), -0.1, 0.11, 0.9, 0.11, PAINT.white));
      sweep(m, list, side, [[-0.02, 0.005], [0.7, 0.04], [1.3, -0.12], [2.2, -1.4], [3.4, -4]], PAINT.grass);
    }
    yield* every(12, (q) => { const h = side === hillSide(leg) ? 0.62 : 0.8; eye(q, 0, h, side < 0 ? PAINT.amber : PAINT.red, 0.1); c.glows.add(put(q, D(q, -0.03), h + 0.05), side < 0 ? [1, 0.5, 0.08] : [1, 0.14, 0.06], 0.12, -1); });
  } else if (side === seaSide(leg)) {
    if (railed(leg, mid)) {
      sweep(m, list, side, SILL, PAINT.limewash); yield; for (const h of [0.52, 0.78]) sweep(m, list, side, rail(0.2, h, h > 0.6 ? 0.042 : 0.03), PAINT.white); yield; yield* every(3, (q) => post(m, q, D(q, 0.2), 0.24, 0.07, 0.56, 0.07, PAINT.white));
      if (!railed(leg, a - 1)) post(m, list[0]!, D(list[0]!, 0.22), 0, 0.46, 0.92, 0.5, PAINT.limewash); if (!railed(leg, b + 1)) post(m, list[list.length - 1]!, D(list[list.length - 1]!, 0.22), 0, 0.46, 0.92, 0.5, PAINT.limewash);
    } else sweep(m, list, side, SEAWALL, PAINT.limewash);
    yield;
    const lift = railed(leg, mid) ? 0.09 : 0.4; yield* every(16, (q) => { eye(q, -0.02, lift, PAINT.amber, 0.1); c.glows.add(put(q, D(q, -0.05), lift + 0.05), [1, 0.55, 0.12], 0.12, -1); });
    yield* every(3.4, (q) => blocks(m, q, side), 8);
  } else {
    for (const h of [0.34, 0.57, 0.8]) { sweep(m, list, side, rail(0.08, h, 0.035), PAINT.white); yield; }
    yield* every(3, (q) => post(m, q, D(q, 0.14), -0.05, 0.08, 0.92, 0.08, PAINT.white));
    sweep(m, list, side, [[-0.02, 0.005], [0.8, 0.04], [1.3, 0.02], [2.4, -0.35]], PAINT.grass);
    yield* every(16, (q) => c.glows.add(put(q, D(q, 0), 0.62), [0.8, 0.8, 0.7], 0.11, -1));
  }
}

/** The Bayshore line's other carriageway: people driving home the other way. */
function farSide(c: ChunkCtx, list: Cut[]): void {
  const m = c.solid, x0 = FAR.at, x1 = FAR.at + FAR.wide, lane = [x0 + 1.45, x0 + 5.1, x0 + 8.6, x0 + 12.25];
  m.use({ color: TARMAC.bayshore, kind: K.ASPHALT, seed: 0, glow: 0 });
  for (let i = 0; i + 1 < list.length; i++) {
    const p = list[i]!, q = list[i + 1]!;
    for (let k = 0; k < 4; k++) {
      const u0 = k ? (lane[k - 1]! + lane[k]!) / 2 : x0, u1 = k < 3 ? (lane[k]! + lane[k + 1]!) / 2 : x1;
      m.use({ color: TARMAC.bayshore, kind: K.ASPHALT, glow: ((k === 0 || k === 3 ? LINE.EDGE : LINE.LANE) * 16) / 255 });
      patch(m, p, q, p.half + u0, 0, p.half + u1, 0, q.half + u0, 0, q.half + u1, 0, u0 - lane[k]!, u1 - lane[k]!, false);
    }
  }
  const s = (P: Profile): Profile => P.map(([o, h]) => [o + x1, h] as const);
  sweep(m, list, 1, s(KERB), PAINT.concrete); sweep(m, list, 1, s(rail(0.24, 0.72, 0.05)), PAINT.steel); sweep(m, list, 1, s(rail(0.24, 1.06, 0.06)), PAINT.steel);
}

/** One wave block as triangles, [x, y, z, nx, ny, nz] a corner: four fat legs. */
const TETRAPOD: readonly number[][] = (() => {
  const out: number[][] = [], N = 5, LEN = 1.75;
  for (let l = 0; l < 4; l++) {
    const v = l === 3 ? [0, 1, 0] : [Math.cos(l * 2.094) * 0.94, -0.33, Math.sin(l * 2.094) * 0.94], up = l === 3 ? [1, 0, 0] : [0, 1, 0];
    const x = [up[1]! * v[2]! - up[2]! * v[1]!, up[2]! * v[0]! - up[0]! * v[2]!, up[0]! * v[1]! - up[1]! * v[0]!], len = Math.hypot(x[0]!, x[1]!, x[2]!), u = x.map((k) => k / len), w = [v[1]! * u[2]! - v[2]! * u[1]!, v[2]! * u[0]! - v[0]! * u[2]!, v[0]! * u[1]! - v[1]! * u[0]!];
    const at = (i: number, r: number, t: number, mid: number): number[] => { const a = (i / N) * 6.283, b = (mid / N) * 6.283, p = [0, 1, 2].map((k) => v[k]! * t + (u[k]! * Math.cos(a) + w[k]! * Math.sin(a)) * r); return [...p, ...(t && mid < 0 ? v : [0, 1, 2].map((k) => u[k]! * Math.cos(b) + w[k]! * Math.sin(b)))]; };
    for (let i = 0; i < N; i++) { const h = i + 0.5; out.push(at(i, 0.78, 0, h), at(i + 1, 0.78, 0, h), at(i + 1, 0.5, LEN, h), at(i, 0.78, 0, h), at(i + 1, 0.5, LEN, h), at(i, 0.5, LEN, h)); }
    for (let i = 1; i < N - 1; i++) out.push(at(0, 0.5, LEN, -1), at(i, 0.5, LEN, -1), at(i + 1, 0.5, LEN, -1));
  }
  return out;
})();
/** Wave blocks, dropped any old how. */
function blocks(m: Mesher, q: Cut, side: -1 | 1): void {
  for (let r = 0; r < 2; r++) {
    const h = hash(`b${r}`, Math.round(q.s * 10)), rnd = (k: number): number => ((h >> (k * 5)) & 31) / 31;
    const o = 4.6 + r * 2.8 + rnd(0) * 1.2, y = -3.6 - r * 0.95 + rnd(1) * 0.7, [x, , z] = put(q, side * (q.half + o), 0, rnd(2) * 2), turn = rnd(3) * 6.28, tip = rnd(4) * 1.4;
    m.near(q.s, side * (q.half + o) * q.k, y).use({ color: [0.4 + rnd(5) * 0.08, 0.41, 0.42], kind: K.PARAPET, seed: rnd(1) });
    const ct = Math.cos(tip), st = Math.sin(tip), c = Math.cos(turn), n = Math.sin(turn), Y = q.y + y;
    for (const v of TETRAPOD) {
      const y1 = v[1]! * ct - v[2]! * st, z1 = v[1]! * st + v[2]! * ct, b1 = v[4]! * ct - v[5]! * st, c1 = v[4]! * st + v[5]! * ct;
      const px = v[0]! * c - z1 * n, pz = v[0]! * n + z1 * c;
      m.vert(x + px, Y + y1, z + pz, v[3]! * c - c1 * n, b1, v[3]! * n + c1 * c, px + pz, y1);
    }
  }
}

/** Under the viaducts: the deck's belly and the piers it stands on. */
export function deck(c: ChunkCtx, list: Cut[]): void {
  const { leg, solid: m } = c, a = list[0]!.s, b = list[list.length - 1]!.s, mid = (a + b) / 2, far = opposite(leg, mid) ? FAR.at + FAR.wide + 0.95 : 0.95;
  m.use({ color: [0.24, 0.26, 0.31], kind: K.CONCRETE });
  for (let i = 0; i + 1 < list.length; i++) { const p = list[i]!, q = list[i + 1]!; patch(m, p, q, -p.half - 0.95, -1.5, p.half + far, -1.5, -q.half - 0.95, -1.5, q.half + far, -1.5, 0, 14, true); }
  const gap = 40;
  for (let i = Math.ceil(a / gap); i * gap < b; i++) {
    const q = cut(leg, i * gap), w = q.half * 2 + 0.95 + far, d = (far - 0.95) / 2;
    post(m, q, d, -3.4, w * 0.96, 1.9, 2.2, PAINT.dark);
    for (const k of w > 22 ? [-0.3, 0.3] : [0]) post(m, q, d + k * w, -34, 3, 30.8, 2.4, PAINT.dark);
  }
}
