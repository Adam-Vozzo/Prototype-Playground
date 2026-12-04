// Creature kit: springs for everything secondary (ENGINE.md 2.2; techniques.md 2.7).
// Owner: creature kit (assignment 8). Node-safe, erasable syntax, no allocation per tick.
//
//   follower(f, z, r, y0)  a second-order follower (t3ssel8r): output y chases input x with a
//                          frequency f (Hz), a damping z and an initial response r. r < 0
//                          anticipates (winds up the wrong way first), r > 1 overshoots.
//                          One function drives head look-at, ride height, squash, fin lag, glow.
//   track(s, x)            one fixed tick (DT) of it; returns y.
//   damp(x, goal, hl)      the exact damper: x eased toward goal with a half-life in ticks.
//
// The follower is stepped at the fixed tick DT only, so k2 is clamped once at creation for that
// step (k2s = max(k2, T*T/2 + T*k1/2, T*k1)): stable at any f.
import { DT } from '../contracts';

export interface Follower { y: number; yd: number; xp: number; k1: number; k2: number; k3: number }

export function follower(f: number, z: number, r: number, y0: number): Follower {
  if (!(f > 0)) return { y: y0, yd: 0, xp: y0, k1: 0, k2: 0, k3: 0 };   // f <= 0: follows instantly
  const w = 2 * Math.PI * f;
  const k1 = z / (Math.PI * f);
  const k2 = 1 / (w * w);
  const k3 = (r * z) / w;
  const T = DT;
  const k2s = Math.max(k2, (T * T) / 2 + (T * k1) / 2, T * k1);
  return { y: y0, yd: 0, xp: y0, k1, k2: k2s, k3 };
}

/** One tick: y chases x. Returns the new y. */
export function track(s: Follower, x: number): number {
  if (s.k2 === 0) { s.xp = x; s.y = x; s.yd = 0; return x; }
  const T = DT;
  const xd = (x - s.xp) / T;
  s.xp = x;
  s.y += T * s.yd;
  s.yd += (T * (x + s.k3 * xd - s.y - s.k1 * s.yd)) / s.k2;
  return s.y;
}

/** Re-seat a follower on a value with no motion (a creature entering the room, a cut). */
export function reset(s: Follower, y: number): void {
  s.y = y; s.xp = y; s.yd = 0;
}

/** Exact damper (Orange Duck, "Spring-It-On"): one tick of easing x toward goal; the distance
 *  halves every `halfLifeTicks` ticks. Frame-rate independent because the sim tick is fixed. */
export function damp(x: number, goal: number, halfLifeTicks: number): number {
  return halfLifeTicks <= 0 ? goal : goal + (x - goal) * Math.pow(0.5, 1 / halfLifeTicks);
}
