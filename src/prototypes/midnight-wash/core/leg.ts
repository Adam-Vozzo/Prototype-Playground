import { roadFrame } from './fractions';
import { Rng, clamp, lerp, smooth } from './rng';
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

/** Tightest corner each place may have, as a radius in metres, and how hilly it is. */
const SHAPE: Record<PlaceId, { radius: number; curve: [number, number]; straight: [number, number]; hill: number }> = {
  bayshore: { radius: 420, curve: [180, 420], straight: [120, 420], hill: 7 },
  inner: { radius: 135, curve: [90, 220], straight: [30, 150], hill: 5 },
  touge: { radius: 42, curve: [45, 120], straight: [15, 90], hill: 30 },
  coast: { radius: 150, curve: [90, 240], straight: [50, 220], hill: 10 },
};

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
  /** The leg this one grew out of, and the other branch if it's one side of a fork. */
  from: Leg | null = null;
  twin: Leg | null = null;

  constructor(spec: LegSpec, at: Origin, opts: { offset?: number; endHalf?: number; startHalf?: number; start?: number } = {}) {
    this.start = opts.start ?? 0;
    this.spec = spec;
    this.length = Math.ceil(spec.length / STEP) * STEP;
    this.half = halfWidth(spec);
    this.offset = opts.offset ?? 0;
    this.count = this.length / STEP + 1;
    this.data = new Float32Array(this.count * 8);
    const curv = this.curvature(Math.sign(this.offset));
    const rise = this.elevation();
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

  private curvature(away: number): Float32Array {
    const rng = new Rng(this.spec.seed ^ 0x51ab);
    const shape = SHAPE[this.spec.place];
    const out = new Float32Array(this.count);
    // A branch leans away from its twin first, so the split reads and they never cross.
    let s = 0, turned = 0, last = away || rng.sign();
    if (away) {
      const len = 200, k = away * Math.min(1 / 330, 0.8 / shape.radius);
      this.bend(out, 0, len, k);
      s = len + 20; turned = k * len * 0.6;
    } else s = 80;
    // Near a fork or a join the road runs straight, so signs can be read.
    const end = this.length - FORK_RUN - 40;
    while (s < end - 40) {
      s += rng.range(shape.straight[0], shape.straight[1]) * lerp(1.3, 0.7, this.spec.twist);
      const len = Math.min(rng.range(shape.curve[0], shape.curve[1]), end - s);
      if (len < 40) break;
      const tight = Math.pow(rng.next(), 0.8) * lerp(0.55, 1, this.spec.twist);
      let dir: number = rng.chance(0.68) ? -last : last;
      // Don't let the road curl back over itself.
      if (Math.abs(turned + (dir * tight * len * 0.62) / shape.radius) > 1.25) dir = -Math.sign(turned);
      const k = (dir * lerp(0.3, 1, tight)) / shape.radius;
      const room = Math.min(len, 1.9 / Math.abs(k));
      this.bend(out, s, room, k);
      turned += k * room * 0.62;
      last = dir;
      s += room;
    }
    return out;
  }

  /** A corner that winds on and off, the way roads are surveyed. */
  private bend(out: Float32Array, s: number, len: number, k: number): void {
    const from = Math.round(s / STEP), n = Math.round(len / STEP);
    for (let i = 0; i <= n && from + i < out.length; i++) {
      const u = i / n;
      out[from + i]! += k * smooth(0, 0.36, u) * (1 - smooth(0.64, 1, u));
    }
  }

  private elevation(): (s: number) => number {
    const rng = new Rng(this.spec.seed ^ 0x77e1);
    const hill = SHAPE[this.spec.place].hill;
    const waves = [0, 1, 2].map((i) => ({ a: (hill * rng.range(0.4, 1)) / (i + 1.4), f: (Math.PI * 2) / rng.range(520, 900) * (i * 0.8 + 1), p: rng.range(0, 6) }));
    // Mountain roads climb or fall overall; the join at each end stays level.
    const drift = this.spec.place === 'touge' ? (rng.chance(0.5) ? 1 : -1) * 0.045 * this.length : 0;
    // Twins stay level with each other until there's room between them for a hillside.
    const L = this.length, from = this.offset ? 70 : 0, to = this.offset ? 340 : 160;
    return (s) => {
      const u = clamp(s, 0, L);
      const ends = smooth(from, to, u) * (1 - smooth(L - 200, L - 20, u));
      let y = drift * smooth(0, L, u) * (this.offset ? smooth(0, to, u) : 1);
      for (const w of waves) y += (Math.sin(u * w.f + w.p)) * w.a * ends;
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

/** Builds the leg(s) after `from` and hangs them on `from.next`. `from` must have been made with endHalf = forkHalf() if there are two. */
export function follow(from: Leg, specs: LegSpec[], endHalf: (spec: LegSpec) => number | undefined): Leg[] {
  const at = from.end(), start = from.start + from.length;
  if (specs.length === 1) from.next = [new Leg(specs[0]!, at, { startHalf: at.half, endHalf: endHalf(specs[0]!), start })];
  else {
    // Both mouths are as wide as the wider branch, which is what forkHalf() makes room for.
    const mouth = Math.max(halfWidth(specs[0]!), halfWidth(specs[1]!));
    from.next = specs.slice(0, 2).map((spec, i) => new Leg(spec, at, { offset: (i ? 1 : -1) * (mouth + GORE), startHalf: mouth, endHalf: endHalf(spec), start }));
    from.next[0]!.twin = from.next[1]!; from.next[1]!.twin = from.next[0]!;
  }
  for (const n of from.next) n.from = from;
  return from.next;
}

/** How wide a leg must be at its end to feed two branches side by side. */
export const forkHalf = (a: LegSpec, b: LegSpec): number => Math.max(halfWidth(a), halfWidth(b)) * 2 + GORE;
