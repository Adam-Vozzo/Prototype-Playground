import { hash, Rng } from './rng';
import { CLOSE, closes, LANE, ONE_WAY, type Leg } from './leg';

/** Something light standing on the road that goes flying when a car meets it: where its foot is, and half of how wide it is. */
export interface Loose { kind: 'post' | 'board'; s: number; d: number; half: number }

/** The island that stands where the closed lane was, either edge of it. */
const KERB = { a: 0.35, b: 1.35 };
/** Where the parcel waits on a road with a delivery: on the line between the lanes, where nobody drives, or at the edge where both ways share the road. */
export const parcelOf = (leg: Leg): { s: number; d: number } | null => (leg.spec.kind !== 'courier' ? null : { s: PARCEL, d: leg.lane(0) + (leg.spec.twoWay || leg.spec.lanes < 2 ? -0.42 : 0.5) * LANE });
const PARCEL = 120;
/** How long it's in the air, and how far ahead of you it sets off at this speed: it comes at you exactly as fast as the road does, then rises. */
export const LEAP = 0.72, leap = (speed: number): number => Math.max(5, speed * LEAP * 0.5 + 1);
/** Omamori hanging over the road: where, and how near the middle of the car has to pass. Each is one charm for the garage (run/charms.ts). */
export interface Charm { s: number; d: number }
export const REACH = 1.55;
/** Well past where you come out of a rest area (world/parking/film.ts, BACK), in metres along its road. */
const CLEAR = 670;
const hung = new WeakMap<Leg, Charm[]>();
/** One on most roads, on the line between two lanes or over the other side's lane: worth a little courage. A quiet road has three, in a sweep. None where a boss is waiting. */
export function charmsOf(leg: Leg): readonly Charm[] {
  let out = hung.get(leg); if (out) return out; hung.set(leg, (out = [])); const S = leg.spec; if (S.kind === 'boss') return out;
  const r = new Rng(hash('charm', S.seed)), quiet = S.kind === 'cruise', n = quiet ? 3 : 1, side = (k: number): number => leg.lane(Math.min(S.lanes - 1, Math.max(0, k)));
  // A road with a rest area takes the wheel from you round its sign: nothing hangs where you couldn't get it.
  const first = Math.max(S.kind === 'parking' ? CLEAR : 0, r.range(0.3, quiet ? 0.6 : 0.72) * leg.length), way = r.chance(0.5) ? 1 : -1, at = S.twoWay ? r.pick([-0.5, 0.15, 0.62]) * LANE : side(r.int(0, S.lanes - 1)) + (S.lanes > 1 && r.chance(0.5) ? 0.5 * LANE * (r.chance(0.5) ? 1 : -1) : 0);
  const edge = (S.twoWay ? 0.8 : S.lanes / 2 - 0.35) * LANE;
  for (let i = 0; i < n; i++) out.push({ s: first + i * 62, d: Math.max(-edge, Math.min(edge, quiet ? (S.twoWay ? 0.55 : S.lanes / 2 - 0.5) * LANE * way * (i - 1) * (S.twoWay ? 1 : 0.9) : at)) });
  return out;
}
const made = new WeakMap<Leg, Loose[]>();
/** Everything loose on a leg, in order along it. The soft posts that close the lane on the right, and the lit arrow on the island behind them: see world/road/isle.ts. */
export function looseOf(leg: Leg): readonly Loose[] {
  let out = made.get(leg); if (out) return out; made.set(leg, (out = [])); if (!closes(leg)) return out;
  const w = (leg.spec.lanes * LANE) / 2, post = (s: number, d: number): void => { if (!leg.inTunnel(s)) out!.push({ kind: 'post', s, d, half: 0.09 }); };
  for (let s = CLOSE.from + 10; s < CLOSE.to; s += 6) post(s, w * (1 - (s - CLOSE.from) / (CLOSE.to - CLOSE.from)) + 0.45);
  if (!leg.inTunnel(CLOSE.to + 6)) out.push({ kind: 'board', s: CLOSE.to + 6, d: (KERB.a + KERB.b) / 2, half: 0.52 });
  for (let s = CLOSE.to + 10; s < CLOSE.island; s += 4) { post(s, KERB.a); post(s + 2, KERB.b + 0.5 * Math.min(1, (s - CLOSE.to) / 30)); }
  for (let s = CLOSE.island + 6; s < ONE_WAY.after + 44; s += 6) post(s, 0);
  return out;
}
