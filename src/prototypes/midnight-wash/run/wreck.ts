import type { SimEvent, TrafficKind } from '../core/types';
import type { Sim } from '../sim/sim';

/** The last thing you hit, and how fast you were going. */
export interface Blow { what: string; speed: number }

const NAMES: Record<TrafficKind, string> = { kei: 'a small car', sedan: 'a saloon', van: 'a van', taxi: 'a taxi', truck: 'a lorry', bus: 'a bus', police: 'a police car' };

/** Says what you just hit, in a few words. `speed` is from just before. */
export function blow(sim: Sim, e: Extract<SimEvent, { t: 'wall' | 'bump' }>, speed: number): Blow {
  if (e.t === 'wall') return { what: 'Into the barrier', speed };
  if (!e.id) return { what: e.s > sim.car.s + 1.2 ? 'Into the back of your rival' : 'Into your rival', speed };
  const t = sim.traffic.find((x) => x.id === e.id), name = t ? NAMES[t.kind] : 'a car';
  return { what: t && t.dir < 0 ? `Head-on with ${name}` : e.s > sim.car.s + 1.2 ? `Into the back of ${name}` : `Into the side of ${name}`, speed };
}
