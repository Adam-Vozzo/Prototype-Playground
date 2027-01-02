import type { SimEvent, TrafficKind } from '../core/types';
import type { Sim } from '../sim/sim';
import { rivalById } from './rivals';

/** The last thing you hit, and how fast you were going. */
export interface Blow { what: string; speed: number }

const NAMES: Record<TrafficKind, string> = { kei: 'a very small car', sedan: 'a family saloon', van: 'a delivery van', taxi: 'a taxi', truck: 'a lorry', bus: 'a night bus', police: 'a patrol car' };

/** Says what you just hit in the words you'd use to the tow truck. `speed` is from just before. */
export function blow(sim: Sim, e: Extract<SimEvent, { t: 'wall' | 'bump' }>, speed: number): Blow {
  if (e.t === 'wall') return { what: e.power > 0.12 ? 'Into the barrier' : 'Along the barrier, once too often', speed };
  if (!e.id) { const n = sim.rival ? rivalById(sim.rival.id).name : 'somebody'; return { what: e.s > sim.car.s + 1.2 ? `Into the back of ${n}` : `Door to door with ${n}`, speed }; }
  const t = sim.traffic.find((x) => x.id === e.id), name = t ? NAMES[t.kind] : 'somebody going home';
  return { what: t && t.dir < 0 ? `Head-on with ${name}` : e.s > sim.car.s + 1.2 ? `Into the back of ${name}` : `Into the side of ${name}`, speed };
}
