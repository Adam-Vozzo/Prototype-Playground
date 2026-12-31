import type { Leg } from '../../core/leg';

/**
 * A place you look straight at for a while because the road goes on towards it and then bends away: where a picture's subject belongs.
 * `side` is the outside of the bend, `seen` where you first have it in front of you, `hold` for how many metres it stays there.
 */
export interface Turn { s: number; side: -1 | 1; seen: number; hold: number }

/** Every such place on a leg, best first and at least `apart` metres from each other. `out` is how far past the barrier the subject stands. */
export function* turnsOf(leg: Leg, out: number, apart: number, from: number, to: number): Generator<void, Turn[]> {
  // From every point on the road, follow the driver's eye ahead until it leaves the tarmac, and see where most looks land.
  const looks: { v: number; s: number; side: -1 | 1 }[] = []; let n = 0;
  for (let v = Math.max(0, from - 200); v < to; v += 10) {
    if (++n % 6 === 0) yield; const f = leg.at(v), c = Math.cos(f.heading), k = Math.sin(f.heading);
    for (let t = 40; t < 240 && v + t < leg.length; t += 8) { const g = leg.at(v + t), right = (g.x - f.x) * c + (g.z - f.z) * k; if (Math.abs(right) > g.half + out) { looks.push({ v, s: v + t, side: right > 0 ? -1 : 1 }); break; } }
  }
  yield;
  const all: Turn[] = [];
  for (let s = from; s < to; s += 10) { if (++n % 12 === 0) yield; for (const side of [-1, 1] as const) { let hold = 0, seen = 1e9; for (const l of looks) if (l.side === side && Math.abs(l.s - s) < 24 && l.v < s - 40) { hold += 10; seen = Math.min(seen, l.v); } if (hold >= 40) all.push({ s, side, seen, hold }); } }
  yield; all.sort((a, b) => b.hold - a.hold); const best: Turn[] = [];
  for (const t of all) if (!leg.spec.tunnels.some(([a, b]) => t.s > a - 60 && t.seen < b + 40) && best.every((q) => Math.abs(q.s - t.s) >= apart)) best.push(t);
  return best;
}
