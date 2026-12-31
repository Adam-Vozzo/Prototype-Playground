import type { Leg } from '../../core/leg';
import { Rng, clamp, hash } from '../../core/rng';
import type { Rgb, RoadFrame } from '../../core/types';
import { K, type Brush, type Glows, type Kind, type Mesher } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { roadTakes, verge } from '../road/layout';
import { citySigns, type SignArt } from './inner-signs';

/** Streets and water lie this far under the level where a leg begins. Both city places use it, so forks and joins agree. */
export const GROUND = -16;
/** The bay lies lower than the streets, so where the two meet there's a quay and not wet feet. */
export const SEA = -17.8;

/** Walls, as pigment. Coloured darks: never plain grey. */
export const WALLS: Rgb[] = [[0.58, 0.47, 0.35], [0.46, 0.29, 0.29], [0.2, 0.33, 0.36], [0.22, 0.23, 0.4], [0.5, 0.33, 0.19], [0.35, 0.31, 0.43], [0.3, 0.38, 0.31], [0.42, 0.2, 0.15], [0.6, 0.57, 0.52], [0.26, 0.3, 0.34], [0.52, 0.4, 0.42]];
export const STEEL: Rgb = [0.3, 0.33, 0.4], DARK: Rgb = [0.12, 0.13, 0.21], RUST: Rgb = [0.38, 0.2, 0.15], PALE: Rgb = [0.62, 0.6, 0.55], SHAFT: Rgb = [0.34, 0.31, 0.38];
export const SODIUM: Rgb = [1, 0.55, 0.22], WARM: Rgb = [1, 0.72, 0.38], TUBE: Rgb = [0.75, 1, 0.85], RED: Rgb = [1, 0.13, 0.09];
/** A sign's seed: one in a few burns all night (see napping() in paint/materials.ts), the rest go out some time after one. */
export const shift = (r: Rng, often = 0.12): number => (r.chance(often) ? 0.94 : r.next() * 0.89);
/** Bent glass along an edge: goes out with the signs. */
export const glassTube = (color: Rgb, seed: number): Brush => ({ color, kind: K.CITYSIGN, glow: 0.85, seed, cell: 1 });
export const shade = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

type OE = readonly [number, number];
/**
 * A plot beside the road. Local axes: `o` out from the road (0 = the face you see), `e` along it (forward), `y` metres above the tarmac there.
 * `ground` is the y of the street. Everything stands from there.
 */
export class Lot {
  readonly x: number; readonly z: number; readonly c: number; readonly n: number; readonly level: number; readonly ground: number; readonly heading: number;
  constructor(readonly m: Mesher, readonly glows: Glows, readonly leg: Leg, readonly s: number, readonly d: number, readonly side: -1 | 1, turn = 0) {
    const f = leg.at(s, frame), over = s - clamp(s, 0, leg.length); this.heading = f.heading + turn;
    this.c = Math.cos(this.heading); this.n = Math.sin(this.heading); const c = Math.cos(f.heading), n = Math.sin(f.heading);
    this.x = f.x + c * d + n * over; this.z = f.z + n * d - c * over; this.level = f.y; this.ground = leg.at(0, frame).y + (leg.spec.place === 'bayshore' ? SEA : GROUND) - this.level;
  }
  at(o: number, e: number, y: number): [number, number, number] { const a = this.side * o; return [this.x + this.c * a + this.n * e, this.level + y, this.z + this.n * a - this.c * e]; }
  private road(o: number, e: number, y: number): [number, number, number] { return [this.s + e, this.d + this.side * o, y]; }
  use(b: Brush): this { this.m.use(b); this.whose = 1; return this; }
  /** The seed of the sign just put up: a light added next is that sign's, and goes out with it. */
  private whose = 1;
  as(seed: number): this { this.whose = seed; return this; }
  /** Upright panel between two (o, e) points, left to right as its viewer sees it. */
  wall(l: OE, r: OE, y0: number, y1: number, uv?: [number, number, number, number]): this {
    this.m.quad(this.at(l[0], l[1], y0), this.at(r[0], r[1], y0), this.at(r[0], r[1], y1), this.at(l[0], l[1], y1), { ...(uv && { uv }), roads: [this.road(l[0], l[1], y0), this.road(r[0], r[1], y0), this.road(r[0], r[1], y1), this.road(l[0], l[1], y1)] });
    return this;
  }
  flat(o0: number, o1: number, e0: number, e1: number, y: number, y1 = y): this {
    const s = this.side > 0; const a = s ? o0 : o1, b = s ? o1 : o0, ya = s ? y : y1, yb = s ? y1 : y;
    this.m.quad(this.at(a, e0, ya), this.at(b, e0, yb), this.at(b, e1, yb), this.at(a, e1, ya), { roads: [this.road(a, e0, ya), this.road(b, e0, yb), this.road(b, e1, yb), this.road(a, e1, ya)] });
    return this;
  }
  /** The four sides: n = near end (faces oncoming drivers), r = road side, f = far end, o = outside. `cells` = [bays along the road, bays across, storeys] for window kinds. */
  sides(o0: number, o1: number, e0: number, e1: number, y0: number, y1: number, which = 'nrfo', cells?: readonly [number, number, number]): this {
    const R = this.side > 0, al = cells?.[0] ?? e1 - e0, ac = cells?.[1] ?? o1 - o0, up = cells?.[2] ?? y1 - y0, off = 40;
    if (which.includes('n')) this.wall(R ? [o0, e0] : [o1, e0], R ? [o1, e0] : [o0, e0], y0, y1, [0, 0, ac, up]);
    if (which.includes('r')) this.wall(R ? [o0, e1] : [o0, e0], R ? [o0, e0] : [o0, e1], y0, y1, [off, 0, off + al, up]);
    if (which.includes('f')) this.wall(R ? [o1, e1] : [o0, e1], R ? [o0, e1] : [o1, e1], y0, y1, [off * 2, 0, off * 2 + ac, up]);
    if (which.includes('o')) this.wall(R ? [o1, e0] : [o1, e1], R ? [o1, e1] : [o1, e0], y0, y1, [off * 3, 0, off * 3 + al, up]);
    return this;
  }
  box(o0: number, o1: number, e0: number, e1: number, y0: number, y1: number, which = 'nrfot'): this {
    this.sides(o0, o1, e0, e1, y0, y1, which); if (which.includes('t')) this.flat(o0, o1, e0, e1, y1); if (which.includes('b')) this.flat(o0, o1, e0, e1, y0); return this;
  }
  /** A straight member between two points, square in section. */
  bar(a: readonly [number, number, number], b: readonly [number, number, number], t: number): this { beam(this.m, this.at(...a), this.at(...b), t, this.road(a[0], a[1], a[2])); return this; }
  /** Upright round thing: tank, chimney, stack. */
  tube(o: number, e: number, y0: number, y1: number, r0: number, r1 = r0, sides = 8, cap = true): this { const p = this.at(o, e, y0); tube(this.m, p[0], p[2], p[1], p[1] + y1 - y0, r0, r1, sides, cap, this.road(o, e, y0)); return this; }
  light(o: number, e: number, y: number, color: Rgb, size: number, streak = 1): this { const g = this.glows; g.whose = this.whose; g.add(this.at(o, e, y), color, size, streak); g.whose = 1; return this; }
  /** A light, and what the water under it makes of it. `rise` = its height over the water. */
  lightOver(o: number, e: number, y: number, color: Rgb, size: number, rise = y - this.ground): this { const p = this.at(o, e, y); this.glows.add(p, color, size, 0.5); this.glows.add(p, color, size, 10 + Math.max(1, rise)); return this; }

  /** Puts a sign up. `faces`: n faces oncoming drivers, r faces the road, a = turned half-way between. (o, e, y) is its middle foot. */
  sign(art: SignArt, faces: 'n' | 'r' | 'a', o: number, e: number, y: number, w: number, lit = 0.8, seed = 0.92): this {
    const h = w / art.ratio, t = faces === 'n' ? 0 : faces === 'r' ? Math.PI / 2 : Math.PI * 0.2, hw = w / 2, co = Math.cos(t) * hw, se = Math.sin(t) * hw;
    // The end away from the road swings nearer the driver as it turns to face the road.
    const inner: OE = [o - co, e + se], outer: OE = [o + co, e - se], l = this.side > 0 ? inner : outer, r = this.side > 0 ? outer : inner;
    this.use({ color: art.light, kind: K.CITYSIGN, glow: lit, seed }); this.whose = seed; return this.wall(l, r, y, y + h, art.uv);
  }
  /** A two-sided box sign sticking out of a wall, seen square-on from the road. (o, e, y): the end by the wall, foot. Returns its height. */
  blade(art: SignArt, o: number, e: number, y: number, w: number, lit = 0.85, seed = 0.92): number {
    const h = w / art.ratio, t = 0.17;
    this.use({ color: DARK, kind: K.PLAIN, seed }).box(o - w - 0.05, o + 0.02, e - t, e + t, y - 0.06, y + h + 0.06, 'rtob');
    this.sign(art, 'n', o - w / 2, e - t - 0.01, y, w, lit, seed);
    const l: OE = this.side > 0 ? [o, e + t + 0.01] : [o - w, e + t + 0.01], r: OE = this.side > 0 ? [o - w, e + t + 0.01] : [o, e + t + 0.01];
    this.use({ color: art.light, kind: K.CITYSIGN, glow: lit, seed }).wall(l, r, y, y + h, art.uv); this.whose = seed;
    return h;
  }
}
const frame = {} as RoadFrame;

/** Square bar from a to b, in world space. */
export function beam(m: Mesher, a: readonly [number, number, number], b: readonly [number, number, number], t: number, road: [number, number, number]): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, X = dx / l, Y = dy / l, Z = dz / l;
  let ux = -Z, uy = 0, uz = X; const ul = Math.hypot(ux, uz); if (ul < 0.05) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; }
  const vx = Y * uz - Z * uy, vy = Z * ux - X * uz, vz = X * uy - Y * ux, h = t / 2;
  const q = (p: readonly [number, number, number], i: number, j: number): [number, number, number] => [p[0] + (ux * i + vx * j) * h, p[1] + (uy * i + vy * j) * h, p[2] + (uz * i + vz * j) * h];
  m.near(road[0], road[1], road[2]);
  m.quad(q(a, -1, -1), q(b, -1, -1), q(b, 1, -1), q(a, 1, -1)); m.quad(q(a, 1, 1), q(b, 1, 1), q(b, -1, 1), q(a, -1, 1));
  m.quad(q(a, -1, 1), q(b, -1, 1), q(b, -1, -1), q(a, -1, -1)); m.quad(q(a, 1, -1), q(b, 1, -1), q(b, 1, 1), q(a, 1, 1));
}
/** Upright round thing with soft shading. uv: turns round it × metres. */
export function tube(m: Mesher, x: number, z: number, y0: number, y1: number, r0: number, r1: number, sides: number, cap: boolean, road: [number, number, number]): void {
  const slope = (r0 - r1) / Math.max(0.01, y1 - y0), R0 = road, R1: [number, number, number] = [road[0], road[1], road[2] + y1 - y0];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), u0 = a * r0, u1 = b * r0, h = y1 - y0;
    const A = (): void => m.vert(x + ca * r0, y0, z + sa * r0, ca, slope, sa, u0, 0, R0), C = (): void => m.vert(x + cb * r1, y1, z + sb * r1, cb, slope, sb, u1, h, R1);
    A(); C(); m.vert(x + cb * r0, y0, z + sb * r0, cb, slope, sb, u1, 0, R0); A(); m.vert(x + ca * r1, y1, z + sa * r1, ca, slope, sa, u0, h, R1); C();
    if (cap && r1 > 0.05) { m.vert(x, y1, z, 0, 1, 0, 0, 0, R1); m.vert(x + cb * r1, y1, z + sb * r1, 0, 1, 0, 1, 0, R1); m.vert(x + ca * r1, y1, z + sa * r1, 0, 1, 0, 0, 1, R1); }
  }
}

/** Hands out plots that keep off every road near this one, and off what already stands. */
export class Site {
  readonly m: Mesher; readonly glows: Glows; readonly leg: Leg; readonly rng: Rng; readonly signs = citySigns(); readonly from: number; readonly to: number;
  private roads: { x: number; z: number; r: number; whose: number }[] = [];
  /** Taken ground: centre and radius. */
  readonly taken: { s: number; d: number; r: number }[] = [];
  /** Stretches of the road kept free right across, for a railway. */
  readonly bands: { s: number; r: number }[] = [];
  constructor(readonly ctx: ChunkCtx) {
    this.m = ctx.solid; this.glows = ctx.glows; this.leg = ctx.leg; this.from = ctx.from; this.to = ctx.to; this.rng = ctx.rng.fork('city');
    const { leg } = this, mid = leg.at((ctx.from + ctx.to) / 2), add = (l: Leg | null | undefined, a: number, b: number): void => {
      if (!l) return; const more = l === leg ? 2.4 : l.spec.place === 'bayshore' ? 14 : 5;
      for (let s = Math.max(0, a); s <= Math.min(l.length, b); s += 12) { const f = l.at(s, frame); if (Math.abs(f.x - mid.x) + Math.abs(f.z - mid.z) < 900) this.roads.push({ x: f.x, z: f.z, r: f.half + more, whose: l === leg ? 1 : l === leg.twin ? 2 : 0 }); }
    };
    // Its own road where it bends round, its twin, what it grew out of and what follows.
    add(leg, ctx.from - 640, ctx.to + 640); if (ctx.from < 900) { add(leg.twin, 0, ctx.to + 500); add(leg.from, leg.from ? leg.from.length - 300 : 0, 1e9); }
    if (leg.length - ctx.to < 700) for (const n of leg.next) add(n, 0, 760);
  }
  /** Below 1 where the town goes quiet: fewer lights, no neon. */
  dim = 1;
  private shown = 0; private painted = 0;
  /** The next picture out of `n` for this leg, in an order of its own; -1 once this stretch has had its share, so none is ever seen twice on one leg. */
  private deal(n: number, step: number, tag: string, used: number): number {
    const chunks = Math.ceil(this.leg.length / 160), i = Math.round(this.from / 160), a = Math.floor((i * n) / chunks) + used, b = Math.floor(((i + 1) * n) / chunks);
    return a < b ? (a * step + Math.floor(fixed(this.leg, tag, 0) * n)) % n : -1;
  }
  /** The next hoarding, if one is due here. */
  poster(): SignArt | null { const k = this.deal(this.signs.poster.length, 11, 'poster', this.shown); if (k < 0) return null; this.shown++; return this.signs.poster[k]!; }
  /** Something painted on a blind wall long ago, if one is due here: 1, 2, 4–7 of the sheet. */
  mural(): SignArt | null { const k = this.deal(6, 5, 'mural', this.painted); if (k < 0) return null; this.painted++; return this.signs.mural[[1, 2, 4, 5, 6, 7][k]!]!; }
  lot(s: number, d: number, side: -1 | 1, turn = 0): Lot { return new Lot(this.m, this.glows, this.leg, s, d, side, turn); }
  /** Between two branches each dresses only its own half, or one's offices would stand in the other's refinery. */
  private ours(x: number, z: number): boolean {
    if (!this.leg.twin || this.from >= 900) return true; let a = 1e12, b = 1e12;
    for (const q of this.roads) if (q.whose) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (q.whose === 1) a = Math.min(a, d); else b = Math.min(b, d); }
    return a <= b;
  }
  /** Is a round thing of radius r at this lot's (o, e) off every road? */
  clear(l: Lot, o: number, e: number, r: number): boolean { const [x, , z] = l.at(o, e, 0); if (!this.ours(x, z)) return false; for (const q of this.roads) if ((q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + r) ** 2) return false; return true; }
  /** Can something this size (o out from d, along l) stand here? */
  free(s: number, d: number, side: -1 | 1, w: number, l: number): boolean {
    const { leg } = this, k = leg.at(s, frame).curv, mid = d + (side * w) / 2;
    if (1 - k * (d + side * w) < 0.3) return false; // past the centre of the bend
    if (Math.abs(d) - frame.half < verge(leg, s, side)) return false;
    for (const [a, b] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1], [0, 0.5]] as const) if (roadTakes(leg, s + a * l, d + side * w * b, 0.5)) return false;
    const p = leg.at(s, frame), x = p.x + Math.cos(p.heading) * mid, z = p.z + Math.sin(p.heading) * mid, c = Math.cos(p.heading), n = Math.sin(p.heading); if (!this.ours(x, z)) return false;
    if (leg.twin && this.from < 900) for (const e of [-0.5, 0.5]) if (!this.ours(x + (c * side * w) / 2 + n * e * l, z + (n * side * w) / 2 - c * e * l)) return false; // nor may its far corners cross into the other branch's half
    for (const o of this.roads) {
      const dx = o.x - x, dz = o.z - z, a = Math.max(0, Math.abs(dx * c + dz * n) - w / 2), e = Math.max(0, Math.abs(dx * n - dz * c) - l / 2);
      if (a * a + e * e < o.r * o.r) return false;
    }
    for (const b of this.bands) if (Math.abs(b.s - s) < b.r + l / 2) return false;
    for (const t of this.taken) if (Math.abs(t.s - s) < t.r + l / 2 && Math.abs(t.d - mid) < t.r + w / 2) return false;
    return true;
  }
}

/** A number fixed for a stretch of a leg, the same whoever asks. */
export const fixed = (leg: Leg, tag: string, i: number): number => hash(`${tag}${i}`, leg.spec.seed) / 4294967296;
export type { Kind };
