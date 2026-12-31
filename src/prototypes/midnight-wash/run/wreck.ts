import type { SimEvent, TrafficKind } from '../core/types';
import type { Sim } from '../sim/sim';
import { rivalById } from './rivals';

/** The last thing you hit: what it was, how fast you were going, and how much car you had left to hit it with. */
export interface Blow { what: string; speed: number; had: number }

const NAMES: Record<TrafficKind, string> = { kei: 'a very small car', sedan: 'a family saloon', van: 'a delivery van', taxi: 'a taxi', truck: 'a lorry', bus: 'a night bus', police: 'a patrol car' };

/** Says what you just hit in the words you'd use to the tow truck. `speed` and `had` are from just before. */
export function blow(sim: Sim, e: Extract<SimEvent, { t: 'wall' | 'bump' }>, speed: number, had: number): Blow {
  if (e.t === 'wall') return { what: e.power > 0.12 ? 'Into the barrier' : 'Along the barrier, once too often', speed, had };
  if (!e.id) { const n = sim.rival ? rivalById(sim.rival.id).name : 'somebody'; return { what: e.s > sim.car.s + 1.2 ? `Into the back of ${n}` : `Door to door with ${n}`, speed, had }; }
  const t = sim.traffic.find((x) => x.id === e.id), name = t ? NAMES[t.kind] : 'somebody going home';
  return { what: t && t.dir < 0 ? `Head-on with ${name}` : e.s > sim.car.s + 1.2 ? `Into the back of ${name}` : `Into the side of ${name}`, speed, had };
}
/** A line under it: how fast, and whether the car had been asking for a rest. */
export const after = (b: Blow, mph: boolean): string => {
  const v = `${Math.round(b.speed * (mph ? 2.23694 : 3.6) / 5) * 5} ${mph ? 'mph' : 'km/h'}`;
  return b.had < 30 ? `At ${v}, with ${Math.ceil(b.had)} body left` : `At ${v}`;
};
