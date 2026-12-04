// STUB(foundation): replace this file
// Owner: creature kit (assignment 8). Needs, utility pick with inertia, relationship lookups.
// Signatures are ENGINE.md 2.2. Node-safe.
import { SPECIES_COUNT, type SpeciesId, type SpeciesRegistry } from '../contracts';

export function pick(scores: Float32Array, n: number, current: number, inertia: number, holdLeft: number): number {
  if (holdLeft > 0) return current;
  let best = current, bestScore = current >= 0 && current < n ? scores[current] + inertia : -Infinity;
  for (let i = 0; i < n; i++) if (scores[i] > bestScore) { best = i; bestScore = scores[i]; }
  return best;
}

export function logistic(x: number, mid: number, k = 10): number {
  return 1 / (1 + Math.exp(-k * (x - mid)));
}

export function relation(reg: SpeciesRegistry, observer: SpeciesId, target: number): number {
  const i = observer * (SPECIES_COUNT + 1) + target;
  return (reg.relType[i] << 8) | reg.relK[i];
}
