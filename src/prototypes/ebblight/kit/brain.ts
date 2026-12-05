// Creature kit: needs, utility pick with inertia, relationship lookups (ENGINE.md 2.2;
// techniques.md 3.2 and 3.3; CREATURES.md 0 and 1.2).
// Owner: creature kit (assignment 8). Node-safe, erasable syntax, no allocation per tick.
//
//   pick(scores, n, current, inertia, holdLeft)
//     Utility choice: the best of n behaviour scores, with the current behaviour given +inertia
//     (0.08 to 0.15) so animals do not dither, and kept outright while holdLeft > 0 (the minimum
//     hold, 0.5 s in ticks). Ties keep the lower index; NaN scores never win.
//   logistic(x, mid, k)   the snap-on response curve for threat: 1 / (1 + e^(-k (x - mid))).
//   relation(reg, observer, target)
//     REL << 8 | intensity from the one-way table [observer][target]; target is a SpeciesId or
//     GROWTH (7). Out of range: IGNORES, 0.
//   relType / relIntensity  unpack it; urgency2 is the hunger curve (x^2: mild hunger loses).
//   decay(x, halfLifeTicks) a need (fear) halving every halfLifeTicks ticks.
import { GROWTH, SPECIES_COUNT, type SpeciesId, type SpeciesRegistry } from '../contracts';

export function pick(scores: Float32Array, n: number, current: number, inertia: number, holdLeft: number): number {
  const valid = current >= 0 && current < n;
  if (holdLeft > 0 && valid) return current;
  let best = -1, bestScore = -Infinity;
  if (valid && scores[current] === scores[current]) { best = current; bestScore = scores[current] + inertia; }
  for (let i = 0; i < n; i++) {
    const s = scores[i];
    if (s > bestScore) { best = i; bestScore = s; }      // NaN compares false and never wins
  }
  return best < 0 ? (valid ? current : 0) : best;
}

export function logistic(x: number, mid: number, k = 10): number {
  return 1 / (1 + Math.exp(-k * (x - mid)));
}

/** The hunger urgency of techniques.md 3.2 item 6: x^2 clamped to 0..1. */
export function urgency2(x: number): number {
  const c = x < 0 ? 0 : x > 1 ? 1 : x;
  return c * c;
}

/** One tick of a need decaying with a half-life in ticks. */
export function decay(x: number, halfLifeTicks: number): number {
  return halfLifeTicks <= 0 ? 0 : x * Math.pow(0.5, 1 / halfLifeTicks);
}

export function relation(reg: SpeciesRegistry, observer: SpeciesId, target: number): number {
  if (observer < 0 || observer >= SPECIES_COUNT || target < 0 || target > GROWTH) return 0;
  const i = observer * (SPECIES_COUNT + 1) + target;
  return ((reg.relType[i] ?? 0) << 8) | (reg.relK[i] ?? 0);
}

export const relType = (rel: number): number => rel >> 8;
export const relIntensity = (rel: number): number => (rel & 255) / 255;
