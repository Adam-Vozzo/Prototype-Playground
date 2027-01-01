import { hash, Rng } from '../core/rng';
import type { LegKind, LegSpec, PlaceId, Weather } from '../core/types';
import type { RoutePlan } from '../sim/sim';
import { BOSSES, RIVALS, rivalById } from './rivals';

interface Place { lanes: number; twoWay: boolean; twist: number; length: number; sign: [string, string] }
export const PLACES: Record<PlaceId, Place & { say: string }> = {
  bayshore: { lanes: 3, twoWay: false, twist: 0.4, length: 4700, sign: ['湾岸線', 'BAYSHORE'], say: 'Wide and very fast' },
  inner: { lanes: 2, twoWay: false, twist: 0.6, length: 3700, sign: ['都心環状', 'INNER LOOP'], say: 'Tight, bright, tunnels' },
  touge: { lanes: 2, twoWay: true, twist: 0.7, length: 2600, sign: ['霧見峠', 'KIRIMI PASS'], say: 'Hairpins and cedars' },
  coast: { lanes: 2, twoWay: true, twist: 0.5, length: 3600, sign: ['潮風街道', 'SHIOKAZE'], say: 'Sea road, two-way' },
};

/** One leg of road, made the same way for the run and for test stages. */
export function legSpec(id: string, seed: number, place: PlaceId, kind: LegKind, clock: number, over: Partial<LegSpec> = {}): LegSpec {
  const l = PLACES[place];
  return { id, seed, place, kind, clock, length: l.length, lanes: l.lanes, twoWay: l.twoWay, twist: l.twist, sign: l.sign, tunnels: [], weather: { rain: 0, wet: 0.35, fog: 0 }, ...over };
}

/** Thick enough that the gantry says so, and that nobody saw how close that was: near misses pay double and fill half as much nerve again. But you see everything late. So do the people you race. */
export const inFog = (s: LegSpec): boolean => s.weather.fog > 0.45 && s.kind !== 'parking';
export const LEGS = 12;
/** Minutes after 21:00 when each leg starts, and when the last one ends. Acts end at 23:30, 03:00 and 05:00. */
export const CLOCK = [0, 32, 70, 108, 150, 200, 252, 306, 360, 392, 420, 446, 480];
export const actOf = (n: number): 1 | 2 | 3 => (n <= 4 ? 1 : n <= 8 ? 2 : 3);
/** Leg number from its id: '0' is 1, '0.1.0' is 3. */
export const legNo = (id: string): number => id.split('.').length;

export interface Cargo { name: string; pay: number }
export const CARGO: Cargo[] = [
  { name: 'a wedding cake, three tiers', pay: 16000 }, { name: 'twelve goldfish in a bag', pay: 14000 }, { name: 'soup for a lighthouse keeper', pay: 12000 },
  { name: 'a koto older than the road', pay: 18000 }, { name: 'one enormous light bulb', pay: 15000 }, { name: 'a sleeping cat. “Don’t wake him.”', pay: 13000 },
  { name: 'forty eggs, loose', pay: 15000 }, { name: 'somebody’s first painting, still wet', pay: 17000 },
];

/** The weather tonight: one band of rain that rolls in, sits, and clears before morning. Some nights are dry. */
interface Front { from: number; to: number; power: number }

const pickWeather = (r: Rng, place: PlaceId, clock: number, front: Front, dry: boolean): Weather => {
  const near = clock > front.from - 20 && clock < front.to, late = clock > 400;
  let rain = near && !dry ? front.power * r.range(0.65, 1) : 0;
  if (!near && r.chance(0.1) && !late && !dry) rain = r.range(0.3, 0.6);
  if (rain < 0.2) rain = 0;
  const after = clock >= front.to && clock < front.to + 90;
  const wet = rain ? 0.7 + rain * 0.3 : after ? 0.65 : 0.35;
  const fog = place === 'touge' ? r.range(0.25, 0.8) : late ? r.range(0.05, 0.3) : r.chance(0.15) ? r.range(0.2, 0.45) : 0;
  return { rain, wet, fog };
};

const tunnelsFor = (r: Rng, place: PlaceId, length: number, more: boolean): [number, number][] => {
  const odds = more ? 1 : { bayshore: 0.35, inner: 0.75, touge: 0.4, coast: 0.4 }[place];
  if (!r.chance(odds) || length < 1500) return [];
  const run = (a: number, b: number): [number, number] => { const len = { bayshore: r.range(450, 800), inner: r.range(260, 520), touge: r.range(120, 240), coast: r.range(150, 320) }[place], s = r.range(a, Math.max(a, b - len)); return [Math.round(s), Math.round(Math.min(s + len, b))]; };
  const end = length - 820;
  if (place === 'inner' && length > 2300 && r.chance(more ? 0.9 : 0.45)) return [run(300, end * 0.45), run(end * 0.55, end)];
  return [run(350, end)];
};

/**
 * The whole night, worked out from its seed. `after(id)` is pure: an id is the turnings you took ('0.1.0' = right, then left),
 * so the same road always leads to the same places.
 */
/** A first road with nobody to race on it is a short one: the fork's in sight after some twenty seconds. */
const HOP: Record<PlaceId, number> = { bayshore: 1700, inner: 1480, coast: 1450, touge: 1220 };
/** How a night begins. 'first' is somebody's very first; 'plain' is the road behind the title; every other night opens its own way. */
export type Opening = 'first' | 'plain' | 'any';
export class Night implements RoutePlan {
  readonly first: LegSpec;
  private front: Front;
  /** Forks where one of the two roads is lost in fog, whatever kind of place it is. */
  private foggy: Set<number>;
  private made = new Map<string, LegSpec[]>();
  private specs = new Map<string, LegSpec>();
  constructor(readonly seed: number, opening: Opening = 'any') {
    const r = new Rng(hash('weather', seed)), from = r.range(60, 300);
    // The very first night starts dry and gets one good downpour in act two.
    this.front = opening === 'first' ? { from: 210, to: 330, power: 0.8 } : r.chance(0.85) ? { from, to: from + r.range(80, 170), power: r.range(0.5, 1) } : { from: 999, to: 999, power: 0 };
    const mist = new Rng(hash('fog', seed)); this.foggy = new Set([mist.pick([3, 5, 6]), mist.pick([7, 9, 10]), mist.pick([2, 4, 8, 11])]); if (opening === 'first') this.foggy = new Set([3, 7, 10]);
    const road = { length: 3000, weather: { rain: 0, wet: 0.4, fog: 0 } };
    this.first = opening === 'plain' ? legSpec('0', hash('first', seed), 'bayshore', 'cruise', 0, road) : opening === 'first' ? legSpec('0', hash('first', seed), 'bayshore', 'duel', 0, { ...road, length: 3400, rival: 'aoi' }) : this.open();
    this.specs.set('0', this.first);
  }
  /** The first road of any later night: somewhere else, for some other reason, sometimes already raining. */
  private open(): LegSpec {
    const q = new Rng(hash('opening', this.seed)), kind = q.pick<LegKind>(['duel', 'duel', 'duel', 'courier', 'courier', 'patrol', 'cruise']), all: PlaceId[] = ['bayshore', 'inner', 'coast', 'touge'];
    const who = kind === 'duel' ? q.pick(RIVALS.filter((x) => !x.boss && x.acts[0] === 1 && x.sky !== 'rain')) : null, place = q.pick(who ? who.places : kind === 'patrol' ? all.slice(0, 3) : all);
    const weather = pickWeather(q, place, 0, this.front, who?.sky === 'clear'), far = q.range(0.72, 0.85), length = Math.round(who || kind === 'patrol' ? PLACES[place].length * far : HOP[place] * (far + 0.2));
    return legSpec('0', hash('first', this.seed), place, kind, 0, { length, weather, tunnels: tunnelsFor(q, place, length, false), ...(who && { rival: who.id }) });
  }
  spec(id: string): LegSpec | undefined {
    if (!this.specs.has(id) && id.includes('.')) { const up = id.slice(0, id.lastIndexOf('.')); if (this.spec(up)) this.after(up); }
    return this.specs.get(id);
  }
  /** Everything driven to get to this leg, itself last. */
  path(id: string): LegSpec[] { const bits = id.split('.'); return bits.map((_, i) => this.spec(bits.slice(0, i + 1).join('.'))!); }

  after(id: string): LegSpec[] {
    let out = this.made.get(id);
    if (!out) { out = this.fork(id); this.made.set(id, out); for (const s of out) this.specs.set(s.id, s); }
    return out;
  }

  private fork(id: string): LegSpec[] {
    const n = legNo(id) + 1, was = this.path(id), here = was[was.length - 1]!, r = new Rng(hash(id, this.seed ^ 0x5eed));
    if (n > LEGS + 1) return [];
    // The road into the morning.
    if (n === LEGS + 1) return [legSpec(`${id}.0`, r.int(1, 1e9), 'coast', 'cruise', CLOCK[LEGS]!, { length: 6000, weather: { rain: 0, wet: 0.45, fog: 0.1 } })];
    const clock = CLOCK[n - 1]!, act = actOf(n), lost = this.foggy.has(n) ? hash(`fog${id}`, this.seed) % 2 : -1;
    const make = (i: number, place: PlaceId, kind: LegKind, rival?: string): LegSpec => {
      const q = r.fork(`leg${i}`), who = rival ? rivalById(rival) : null;
      const weather = pickWeather(q, place, clock, this.front, who?.sky === 'clear');
      if (who?.sky === 'rain' && weather.rain < 0.5) { weather.rain = q.range(0.6, 0.95); weather.wet = 1; }
      if (i === lost && kind !== 'parking' && who?.sky === undefined) { weather.fog = q.range(0.62, 0.88); weather.rain = 0; weather.wet = Math.max(weather.wet, 0.55); }
      const base = PLACES[place].length, length = kind === 'parking' ? 1100 : kind === 'boss' ? base * (n === LEGS ? 1.35 : 1.25) : base * q.range(0.92, 1.1);
      return legSpec(`${id}.${i}`, q.int(1, 1e9), place, kind, clock, {
        length: Math.round(length), weather, twist: Math.min(1, PLACES[place].twist + (act - 1) * 0.12), tunnels: kind === 'parking' ? [] : tunnelsFor(q, place, length, !!who?.tags.includes('tunnel')), ...(rival && { rival }),
      });
    };

    if (n % 4 === 0) {
      const b = rivalById(BOSSES[act - 1]!), two = r.shuffle(b.places).slice(0, 2);
      return two.map((p, i) => make(i, p, 'boss', b.id));
    }
    // Two kinds of road, never the same twice in a fork.
    const met = new Set(was.map((l) => l.rival)), kinds = this.kinds(n, r, was);
    const taken = new Set<PlaceId>(), all: PlaceId[] = ['bayshore', 'inner', 'coast', 'touge'];
    const out: LegSpec[] = [];
    const order = kinds[1] === 'duel' && kinds[0] !== 'duel' ? [1, 0] : [0, 1], done: LegSpec[] = [];
    for (const i of order) {
      let kind = kinds[i as 0 | 1];
      const can = RIVALS.filter((x) => !x.boss && !met.has(x.id) && act >= x.acts[0] && act <= x.acts[1] && x.places.some((p) => !taken.has(p)) && (n > 2 || x.id !== 'amamiya'));
      if (kind === 'duel' && !can.length) kind = 'courier'; // everybody's been met: there's always something to deliver
      if (kind === 'duel') {
        const raining = clock > this.front.from && clock < this.front.to;
        const out_ = can.filter((x) => x.sky !== 'rain' || raining || r.chance(0.25)), who = r.pick(out_.length ? out_ : can); // the only one left may love rain: then it rains
        const p = r.pick(who.places.filter((x) => !taken.has(x)));
        met.add(who.id); taken.add(p); done[i] = make(i, p, kind, who.id);
      } else {
        const free = all.filter((p) => !taken.has(p) && p !== here.place), p = r.pick(kind === 'parking' || (kind === 'patrol' && act === 1) ? free.filter((x) => x !== 'touge') : free); // nowhere to run from the police up there, yet
        taken.add(p); done[i] = make(i, p, kind);
      }
    }
    out.push(done[0]!, done[1]!);
    return out;
  }

  /** What the two roads are for. Rest comes just before a boss, and never costs you the only good thing on offer. */
  private kinds(n: number, r: Rng, was: LegSpec[]): [LegKind, LegKind] {
    const k = n % 4, rested = was.slice(-3).some((l) => l.kind === 'parking');
    const count = (x: LegKind): number => was.filter((l) => l.kind === x).length;
    const easy = r.pick<LegKind>(['courier', 'courier', count('patrol') ? 'courier' : 'patrol', 'cruise', n > 4 ? 'patrol' : 'cruise']);
    let two: [LegKind, LegKind];
    if (k === 3 && !rested) two = ['duel', 'parking'];
    else if (k === 1) two = r.chance(0.3) ? ['duel', 'duel'] : ['duel', easy];
    else if (k === 2) two = n > 4 && !rested && r.chance(0.5) ? ['parking', easy] : r.chance(0.35) ? ['duel', 'duel'] : ['duel', easy];
    else two = ['duel', easy];
    return r.chance(0.5) ? two : [two[1], two[0]];
  }
}
