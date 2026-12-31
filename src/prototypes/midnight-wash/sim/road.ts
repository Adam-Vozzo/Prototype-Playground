import { roadFrame } from '../core/fractions';
import { CLOSE, closes, FORK_RUN, GORE, halfWidth, LANE, ONE_WAY, SHOULDER, type Leg } from '../core/leg';
import { clamp, lerp, smooth } from '../core/rng';
import type { Body } from '../core/types';

/** Metres since the start of the night. Compare two of these to know who's ahead. */
export const along = (b: Body): number => b.leg.start + b.s;

/** True if two bodies can meet: same leg, or one just over a join from the other. Twins at a fork can't. */
export const linked = (a: Leg, b: Leg): boolean => a === b || a.from === b || b.from === a;

/** Metres `b` is to the right of `a`, over a join if need be. */
export function across(a: Body, b: Body): number {
  if (a.leg === b.leg) return b.d - a.d;
  return b.leg.from === a.leg ? b.d + b.leg.offset - a.d : b.d - a.leg.offset - a.d;
}

/** Half the width a car can't use in the middle of the road as a fork comes up: grows from nothing to the nose of land. */
export function nose(leg: Leg, s: number, carHalf: number): number {
  return leg.next.length > 1 ? smooth(leg.length - 105, leg.length - 8, s) * (GORE + carHalf + 0.35) : 0;
}

const F = roadFrame();
/**
 * How fast the painted lanes themselves move across the road here, in m/s at speed `v`: let go of the wheel and you go with them. The same sums as strips() in
 * world/road/lines.ts. Before a fork each side's outer lanes lead to the outer lanes of its branch; on a two-way road the right lane closes and yours leads you left of the middle.
 */
export function carry(leg: Leg, s: number, d: number, v: number): number {
  const L = leg.length, n = leg.next;
  if (n.length > 1 && s > L - FORK_RUN) {
    const end = leg.at(L, F).half, now = leg.at(s, F).half, then = leg.at(s + 2, F).half, to = n[d < 0 ? 0 : 1]!.spec, mouth = Math.max(halfWidth(n[0]!.spec), halfWidth(n[1]!.spec));
    const shift = mouth + GORE + ((to.lanes - leg.spec.lanes) * LANE) / 2;
    return (((then - now) / 2) * shift * v * clamp(d, -1, 1)) / Math.max(0.01, end - leg.half);
  }
  if (s > ONE_WAY.after || !closes(leg)) return 0;
  // Where the middle of a car may be: not far left of your own lane's middle, and left of the closing line by half a lane. Looked up a little ahead, to be there in time.
  const at = s + v * 0.35, edge = leg.twin ? (leg.spec.lanes * LANE) / 2 : leg.at(at, F).half - SHOULDER, own = LANE / 2 - edge, most = Math.max(own, lerp(edge, 0, clamp((at - CLOSE.from) / (CLOSE.to - CLOSE.from), 0, 1)) - LANE / 2);
  return d > most ? Math.max(-6, (most - d) / 0.45) : d < own - 0.5 ? Math.min(3, (own - 0.5 - d) / 0.45) : 0;
}
/** 1 where a road has just split or closed a lane: there it also takes you round its first bend, whatever your speed. */
export const led = (leg: Leg, s: number): number => (leg.twin || closes(leg) ? 1 - smooth(ONE_WAY.after, ONE_WAY.after + 60, s) : 0);

/** Lanes that go forwards. */
export const forward = (leg: Leg): number => (leg.spec.twoWay ? 1 : leg.spec.lanes);

/** Which way a car in this lane goes at the fork, and the lane it ends up in. */
export function turnoff(leg: Leg, lane: number, pick: number): [branch: number, lane: number] {
  const n = forward(leg);
  if (!leg.next.length) return [0, lane];
  if (leg.next.length === 1) return [0, Math.min(lane, forward(leg.next[0]!) - 1)];
  const left = lane < n / 2 - 0.5 ? true : lane > n / 2 - 0.5 ? false : pick < 0.5, to = leg.next[left ? 0 : 1]!, m = forward(to);
  return left ? [0, Math.min(lane, m - 1)] : [1, clamp(m - n + lane, 0, m - 1)];
}

/** The middle of a forward lane at s, following the road as it spreads for a fork. */
export function laneD(leg: Leg, lane: number, s: number, branch: number, into: number): number {
  const d = leg.lane(lane), to = leg.next[branch];
  if (!to || s < leg.length - FORK_RUN + 20) return d;
  return lerp(d, to.offset + to.lane(into), smooth(leg.length - FORK_RUN + 20, leg.length - 24, s));
}

export const nearestLane = (leg: Leg, d: number): number => clamp(Math.round(d / LANE + (leg.spec.lanes - 1) / 2), 0, leg.spec.lanes - 1);
