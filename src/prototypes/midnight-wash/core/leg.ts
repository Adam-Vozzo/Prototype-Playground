import { roadFrame } from './fractions';
import { compose, type Line } from './line';
import { Rng, clamp, hash, lerp, smooth } from './rng';
import type { LegSpec, PlaceId, RoadFrame } from './types';

/** Metres between stored samples of the centre line. */
export const STEP = 2;
export const LANE = 3.5;
/** Tarmac outside the outer lanes, before the barrier. */
export const SHOULDER = 1.6;
/** The road spreads over this many metres before a fork. */
export const FORK_RUN = 240;
/** The road you didn't take stays to be seen, with its cars: this much `road` past the fork, `until` you're this far along your own. The same as plan() in world/world.ts. */
export const TWIN_SEEN = { road: 800, until: 1100 };
/** A two-way road is one-way for this long before a fork, and this long after it: nobody comes at you while you pick a side. */
export const ONE_WAY = { before: 330, after: 260 };
/** Coming off a fork or a one-way road onto a two-way one: both lanes are yours at first, the right one closes `from`–`to`, an island stands until `island`, and behind it, at ONE_WAY.after, the oncoming lane opens. */
export const CLOSE = { from: 100, to: 200, island: 248, /** The first bend comes no earlier. */ calm: 320 };
/** Does the lane on the right close at the start of this leg? */
export const closes = (leg: Leg): boolean => !!leg.from && closing(leg.from, leg.spec, !!leg.twin);
const closing = (from: Leg, spec: LegSpec, fork: boolean): boolean => spec.twoWay && (fork || !from.spec.twoWay);
/** A leg takes this many metres to settle to its own width after a join or a fork. */
export const JOIN_RUN = 160;
/** Half the width of the nose of land where the road splits. */
export const GORE = 1.1;
/** Every lamp is this far from the last, on both sides or one, per place. */
export const LAMPS: Record<PlaceId, { gap: number; d: number; h: number; both: boolean }> = {
  bayshore: { gap: 40, d: 0.4, h: 9.5, both: true },
  inner: { gap: 28, d: 0.2, h: 8, both: false },
  touge: { gap: 90, d: 0.6, h: 6, both: false },
  coast: { gap: 56, d: 0.5, h: 7, both: false },
};

/** How hilly each place is by nature. What the road does on top of that is in core/line.ts. */
const HILL: Record<PlaceId, number> = { bayshore: 4, inner: 3, touge: 22, coast: 6 };

/** The radius a branch leans away on is kept to what its place allows. */
const LEAN: Record<PlaceId, number> = { bayshore: 420, inner: 135, touge: 42, coast: 150 };

export const halfWidth = (spec: Pick<LegSpec, 'lanes'>): number => (spec.lanes * LANE) / 2 + SHOULDER;

/** Where a leg begins in the world. */
export interface Origin { x: number; y: number; z: number; heading: number }

/** One stretch of road, sampled every STEP metres. Everything about where the road goes comes from here. */
export class Leg {
  readonly spec: LegSpec;
  readonly length: number;
  readonly half: number;
  /** x, y, z, heading, curv, slope, bank, half per sample. */
  readonly data: Float32Array;
  readonly count: number;
  /** One or two legs that follow. Set by the route. Two: [left, right]. */
  next: Leg[] = [];
  /** Set for a child of a fork: how far its centre line starts from its parent's. */
  readonly offset: number;
  /** Metres driven since the start of the night when this leg begins. Twins at a fork share it. */
  readonly start: number;
  /** How far its middle lies to the side of the first road's, every fork since then added up. With `start` it lets the pattern in the tarmac run on over a join (uRoute). */
  readonly shift: number;
  /** The leg this one grew out of, and the other branch if it's one side of a fork. */
  from: Leg | null = null;
  twin: Leg | null = null;
  /** A coast: which side the water is on. At a fork, the outside of each branch. */
  readonly sea: -1 | 1;
  /** Its chapters, bends and crests, as they were composed. */
  readonly line: Line;

  constructor(spec: LegSpec, at: Origin, opts: { offset?: number; endHalf?: number; startHalf?: number; start?: number; /** The parent's own shift. */ shift?: number; closes?: boolean; /** Is there open water where it begins, and where it ends? */ shore?: [boolean, boolean] } = {}) {
    this.start = opts.start ?? 0;
    this.spec = spec;
    this.length = Math.ceil(spec.length / STEP) * STEP;
    this.half = halfWidth(spec);
    this.offset = opts.offset ?? 0;
    this.shift = (opts.shift ?? 0) + this.offset;
    this.sea = this.offset ? (this.offset < 0 ? -1 : 1) : hash('sea', spec.seed) & 1 ? 1 : -1;
    this.count = this.length / STEP + 1;
    this.data = new Float32Array(this.count * 8);
    const away = Math.sign(this.offset), first = away * 200 * Math.min(1 / 330, 0.8 / LEAN[spec.place]), rng = new Rng(spec.seed ^ 0x51ab);
    // Near a fork or a join the road runs straight, so signs can be read; and until the oncoming lane has opened, so nobody is swung across it.
    this.line = compose(rng, spec.place, spec.twist, opts.closes ? CLOSE.calm : away ? 220 : 80, this.length - FORK_RUN - 40, first * 0.64, away || rng.sign(), this.sea, away);
    // A branch leans away from its twin first, so the split reads and they never cross.
    if (away) this.line.bends.unshift({ s: 0, len: 200, k: first / 200, ease: 0.36 });
    const curv = new Float32Array(this.count); for (const b of this.line.bends) this.bend(curv, b.s, b.len, b.k, b.ease);
    const rise = this.elevation(opts.shore ?? [false, false]);
    let { x, z, heading } = at;
    x += Math.cos(heading) * this.offset;
    z += Math.sin(heading) * this.offset;
    for (let i = 0; i < this.count; i++) {
      const s = i * STEP, o = i * 8, k = curv[i]!;
      const y0 = rise(s - 1), y1 = rise(s + 1);
      // Starts exactly as wide as the road it grew out of, so nothing steps where legs meet.
      const wide = opts.startHalf ? lerp(opts.startHalf, this.half, smooth(0, JOIN_RUN, s)) : this.half;
      const half = opts.endHalf ? lerp(wide, opts.endHalf, smooth(this.length - FORK_RUN, this.length - 30, s)) : wide;
      this.data.set([x, at.y + rise(s), z, heading, k, (y1 - y0) / 2, clamp(k * 14, -0.09, 0.09), half], o);
      const mid = heading + (k * STEP) / 2;
      x += Math.sin(mid) * STEP;
      z -= Math.cos(mid) * STEP;
      heading += k * STEP;
    }
  }

  /** A corner that winds on and off, the way roads are surveyed. */
  private bend(out: Float32Array, s: number, len: number, k: number, ease: number): void {
    const from = Math.round(s / STEP), n = Math.round(len / STEP);
    for (let i = 0; i <= n && from + i < out.length; i++) {
      const u = i / n;
      out[from + i]! += k * smooth(0, ease, u) * (1 - smooth(1 - ease, 1, u));
    }
  }

  private elevation([before, after]: [boolean, boolean]): (s: number) => number {
    const rng = new Rng(this.spec.seed ^ 0x77e1);
    const hill = HILL[this.spec.place], swells = this.line.swells;
    const waves = [0, 1, 2].map((i) => ({ a: (hill * rng.range(0.4, 1)) / (i + 1.4), f: (Math.PI * 2) / rng.range(520, 900) * (i * 0.8 + 1), p: rng.range(0, 6) }));
    // Mountain roads climb or fall overall; the join at each end stays level.
    // Up from the sea, and down to it again: between two shores, over the top.
    const touge = this.spec.place === 'touge', way = touge && rng.chance(0.5) ? 1 : -1, over = touge && before && after ? 0.012 * this.length : 0, drift = touge && !over ? (before ? 1 : after ? -1 : way) * 0.045 * this.length : 0;
    // The water beside the next road is a flat sheet, out to the horizon: no dip may go below it while it can still be seen.
    const least = touge ? -3.5 : -7, keep = (y: number, low: number): number => { const v = y - low; return low + (v > 6 ? v : v < -6 ? 0 : (v + 6) ** 2 / 24); };
    // Twins stay level with each other until there's room between them for a hillside.
    const L = this.length, from = this.offset ? 70 : 0, to = this.offset ? 340 : 160;
    return (s) => {
      const u = clamp(s, 0, L);
      const ends = smooth(from, to, u) * (1 - smooth(L - 200, L - 20, u));
      let y = drift * smooth(0, L, u) * (this.offset ? smooth(0, to, u) : 1);
      for (const w of waves) y += (Math.sin(u * w.f + w.p)) * w.a * ends;
      for (const w of swells) { const d = Math.abs(u - w.s) / w.reach; if (d < 1) y += w.h * (0.5 + 0.5 * Math.cos(d * Math.PI)) * ends; }
      if (over) y += over * (smooth(0, L * 0.5, u) - smooth(L * 0.5, L, u));
      // Its first metres are level with the road before it, whatever the water does: keep() leaves a height alone only well above its floor, so the floor comes up from further down.
      if (before && u < 1700) y = lerp(keep(y, lerp(-7, least, smooth(0, to, u))), y, smooth(1300, 1700, u));
      if (after && u > L - 1700) y = lerp(y, keep(y, drift + least), smooth(L - 1700, L - 1300, u));
      return y;
    };
  }

  /** The road at s. Clamped at the ends; pass an `out` in hot loops. */
  at(s: number, out: RoadFrame = roadFrame()): RoadFrame {
    const f = clamp(s / STEP, 0, this.count - 1), i = Math.min(Math.floor(f), this.count - 2), t = f - i;
    const D = this.data, a = i * 8, b = a + 8;
    // Written out: asked for thousands of times a second, even a small helper in here leaves garbage behind.
    out.x = D[a]! + (D[b]! - D[a]!) * t; out.y = D[a + 1]! + (D[b + 1]! - D[a + 1]!) * t; out.z = D[a + 2]! + (D[b + 2]! - D[a + 2]!) * t; out.heading = D[a + 3]! + (D[b + 3]! - D[a + 3]!) * t;
    out.curv = D[a + 4]! + (D[b + 4]! - D[a + 4]!) * t; out.slope = D[a + 5]! + (D[b + 5]! - D[a + 5]!) * t; out.bank = D[a + 6]! + (D[b + 6]! - D[a + 6]!) * t; out.half = D[a + 7]! + (D[b + 7]! - D[a + 7]!) * t;
    return out;
  }

  /** Road space to world. Writes [x, y, z]. */
  place(s: number, d: number, h: number, out: number[] | Float32Array = [0, 0, 0], o = 0): number[] | Float32Array {
    const f = this.at(s, tmp), over = s - clamp(s, 0, this.length);
    const c = Math.cos(f.heading), n = Math.sin(f.heading);
    out[o] = f.x + c * d + n * over;
    out[o + 1] = f.y - f.bank * d + h;
    out[o + 2] = f.z + n * d - c * over;
    return out;
  }

  inTunnel(s: number): boolean { const T = this.spec.tunnels; for (let i = 0; i < T.length; i++) if (s >= T[i]![0] && s <= T[i]![1]) return true; return false; }
  end(): Origin & { half: number } { const f = this.at(this.length); return { x: f.x, y: f.y, z: f.z, heading: f.heading, half: f.half }; }
  /** Centre of lane i at s, for lane 0 on the left. */
  lane(i: number): number { return (i - (this.spec.lanes - 1) / 2) * LANE; }
}
const tmp = roadFrame();

/** Places with open water beside the road. */
export const wet = (spec: LegSpec): boolean => spec.place === 'bayshore' || spec.place === 'coast';
type EndHalf = (spec: LegSpec) => number | undefined; type Leads = (spec: LegSpec) => boolean;
/** One of the legs after `from`, not yet hung on it. `leads`: does water wait at the end of it? */
export function branch(from: Leg, specs: LegSpec[], i: number, endHalf: EndHalf, leads: Leads = () => false): Leg {
  const at = from.end(), start = from.start + from.length, spec = specs[i]!, shore: [boolean, boolean] = [wet(from.spec) || specs.some((q) => q !== spec && wet(q)), leads(spec)];
  const fork = specs.length > 1, mouth = fork ? Math.max(halfWidth(specs[0]!), halfWidth(specs[1]!)) : 0; // both mouths are as wide as the wider branch, which is what forkHalf() makes room for
  const n = new Leg(spec, at, { ...(fork && { offset: (i ? 1 : -1) * (mouth + GORE) }), startHalf: fork ? mouth : at.half, endHalf: endHalf(spec), start, shift: from.shift, closes: closing(from, spec, fork), shore });
  n.from = from; return n;
}
/** Hangs the leg(s) after `from` on `from.next`. `from` must have been made with endHalf = forkHalf() if there are two. */
export function hang(from: Leg, next: Leg[]): Leg[] { from.next = next; if (next.length > 1) { next[0]!.twin = next[1]!; next[1]!.twin = next[0]!; } return next; }
/** Both at once. */
export const follow = (from: Leg, specs: LegSpec[], endHalf: EndHalf, leads?: Leads): Leg[] => hang(from, specs.slice(0, 2).map((_, i) => branch(from, specs, i, endHalf, leads)));
export const forkHalf = (a: LegSpec, b: LegSpec): number => Math.max(halfWidth(a), halfWidth(b)) * 2 + GORE;
