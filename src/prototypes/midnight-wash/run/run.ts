import { Rng } from '../core/rng';
import type { CarStats, LegKind, LegSpec, PlaceId } from '../core/types';
import { BASE_STATS, type RivalSkill, type RoutePlan } from '../sim/sim';

const LOOK: Record<PlaceId, { lanes: number; twoWay: boolean; twist: number; length: number; sign: [string, string] }> = {
  bayshore: { lanes: 3, twoWay: false, twist: 0.4, length: 3200, sign: ['湾岸線', 'BAYSHORE'] },
  inner: { lanes: 2, twoWay: false, twist: 0.6, length: 2600, sign: ['都心環状', 'INNER LOOP'] },
  touge: { lanes: 2, twoWay: true, twist: 0.7, length: 2000, sign: ['霧見峠', 'KIRIMI PASS'] },
  coast: { lanes: 2, twoWay: true, twist: 0.5, length: 2600, sign: ['潮風街道', 'SHIOKAZE'] },
};

/** One leg of road, made the same way for the run and for test stages. */
export function legSpec(id: string, seed: number, place: PlaceId, kind: LegKind, clock: number, over: Partial<LegSpec> = {}): LegSpec {
  const l = LOOK[place];
  return { id, seed, place, kind, clock, length: l.length, lanes: l.lanes, twoWay: l.twoWay, twist: l.twist, sign: l.sign, tunnels: [], weather: { rain: 0, wet: 0.35, fog: 0 }, ...over };
}

/** One night. Grey-box: ten legs, two ways at every fork, ends at sunrise. */
export class Run {
  readonly plan: RoutePlan;
  cash = 0;
  constructor(readonly seed: number) {
    const rng = new Rng(seed), places: PlaceId[] = ['bayshore', 'inner', 'coast', 'touge'], cache = new Map<string, LegSpec[]>();
    const first = legSpec('0', seed, 'bayshore', 'cruise', 0, { length: 1600 });
    this.plan = {
      first,
      after: (id) => {
        const depth = id.split('.').length;
        if (depth > 10) return [];
        let l = cache.get(id);
        if (!l) {
          const r = rng.fork(id), two = r.shuffle(places).slice(0, 2);
          l = two.map((p, i) => legSpec(`${id}.${i}`, r.int(1, 1e9), p, r.chance(0.5) ? 'duel' : 'cruise', depth * 48));
          for (const x of l) if (x.kind === 'duel') x.rival = 'test';
          cache.set(id, l);
        }
        return l;
      },
    };
  }
  stats(): CarStats { return { ...BASE_STATS }; }
  rival(id: string): RivalSkill { return { id, top: 60, corner: 1, nerve: 0.5, spirit: 100 }; }
}
