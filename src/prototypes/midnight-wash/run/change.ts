import type { CarStats, Mods } from '../core/types';
import { neutral } from '../sim/mods';
import { HABITS, type Part, type Perks, PERKS, type Tag } from './parts';
import type { Run } from './run';

/** What taking one part off and putting another on does to the car: one row for every number that ends up different. Worked out from the same sums the car is built from (Run.rig), never from a part's own blurb. */

export type Key = keyof CarStats | keyof Mods | keyof Perks;
/** Everything fitted, added up: × for stats, what each Mod and Perk reads. The weather isn't in it. */
export type Rig = Record<Key, number>;
/** One number that changes, whichever part or set it comes from. */
export interface Line { key: Key; /** One to three words, and what it's for. */ name: string; /** Signed: "+65%", "–0.8 s". More is always better, whatever the number underneath does. */ value: string; /** 1 better for you, –1 worse: always the sign of the value. */ tone: -1 | 1; d: number; /** A set that's made or broken has a hand in it. */ tag?: Tag; /** Which of your sets that is, for its colour: the same as in the row of parts along the top. */ dot?: number }
export interface Change {
  on: Part | null; off: Part | null;
  /** What gets better, then what gets worse, the biggest first in each. */
  rows: Line[];
  /** Sets this completes, and sets it breaks. */
  made: Tag[]; broke: Tag[];
}

/** How a number is written. Gauges (Boost, heat, condition, a rival's nerve) all run 0–100, so those are shares of a gauge. */
const UNITS = { '%': [100, '%'], gauge: [1, '%'], 'gauge a second': [1, '%/s'], 'gauge a minute': [60, '%/min'], s: [1, '\u00a0s'], cm: [100, '\u00a0cm'], yen: [1, ''], count: [1, ''], wet: [20, '%'] } as const;
type Unit = keyof typeof UNITS;
/** `big`: a change that matters, to put unlike things in order. `as`: how the number is read, so that up is always good. */
interface Word { name: string; unit: Unit; big: number; as: 'is' | 'spared' | 'lasts' }
const w = (name: string, unit: Unit = '%', big = 0.3, as: Word['as'] = 'is'): Word => ({ name, unit, big, as });
/** Less of it is better, so it's said as what you're spared: 30% less damage is +30% armour. */
const spared = (name: string, big = 0.3): Word => w(name, '%', big, 'spared');
/** The less it takes, the longer it goes on: Boost that costs 32% less lasts 47% longer. */
const lasts = (name: string, big = 0.3): Word => w(name, '%', big, 'lasts');
const read = (W: Word, was: number, now: number): number => (W.as === 'is' ? now - was : W.as === 'spared' ? was - now : was / now - 1);

const WORDS: Partial<Record<Key, Word>> = {
  top: w('Top speed', '%', 0.05), accel: w('Acceleration', '%', 0.12), brake: w('Braking'), grip: w('Grip', '%', 0.08), cooling: w('Cooling'), bodyMax: w('Toughness', '%', 0.2), fragile: spared('Armour', 0.15), mass: w('Weight in bumps'), nerveMax: w('Boost tank', '%', 0.2),
  nearNerve: w('Near-miss Boost'), slideNerve: w('Slide Boost', '%', 0.5), chainTime: w('Near-miss streak time', '%', 0.5), chainPower: w('Near-miss streaks', '%', 0.5), nearReach: w('Near-miss reach', 'cm', 0.4),
  nerveDrip: w('Boost refill', 'gauge a second', 1.5), wallNerve: w('Boost refill on barriers', 'gauge a second', 14), rainNerve: w('Boost refill in rain', 'gauge a second', 5), tunnelNerve: w('Boost refill in tunnels', 'gauge a second', 8), oncomingNerve: w('Boost refill on wrong side', 'gauge a second', 8), behindNerve: w('Boost refill when behind', 'gauge a second', 5), aheadNerve: w('Boost refill in front', 'gauge a second', 4), hotNerve: w('Boost refill when hot', 'gauge a second', 8), hitNerve: w('Boost refill per hit', 'gauge', 12),
  nearFree: w('Free Boost per near miss', 's', 0.6), slideFree: w('Free Boost per slide', 's', 1.5), passFree: w('Free Boost per pass', 's', 1.5),
  nearCool: w('Cooling per near miss', 'gauge', 6), nearHeal: w('Repair per near miss', 'gauge', 1), nearSpirit: w('Near misses hurt rivals', 'gauge', 3), passSpirit: w('Passing hurts rivals', 'gauge', 10), flashSpirit: w('Flashing hurts rivals', 'gauge', 7), flashClears: w('Cars move over', '%', 0.5), theirDrain: w('Leading hurts rivals'), draftShield: w('Protection behind rivals', '%', 0.5),
  slideKick: w('Speed after slides'), slideCool: w('Cooling in slides', 'gauge a second', 6), slideHeal: w('Repair in slides', 'gauge a second', 0.6), slideGrip: w('Grip in slides', '%', 0.15), slideScrub: spared('Speed kept in slides', 0.45),
  draftReach: w('Slipstream length', '%', 0.5), draftWide: w('Slipstream width'), draftPower: w('Slipstream pull'), draftHeat: spared('Cooling in slipstreams', 0.6), draftGrip: w('Grip in slipstreams', '%', 0.15),
  boostPower: w('Boost power', '%', 0.35), boostCost: lasts('Boost lasts longer', 0.35), boostHeat: spared('Cooling on Boost'), boostGrip: w('Steering on Boost', '%', 0.35), tunnelBoost: w('Boost in tunnels', '%', 0.5), rainBoost: w('Boost in rain', '%', 0.35), behindBoost: w('Boost when behind'), hotBoost: w('Boost when hot', '%', 0.4), hurtBoost: w('Boost when battered', '%', 0.8),
  hotPower: w('Acceleration when hot', '%', 0.2), hurtPower: w('Acceleration when battered', '%', 0.35), rainPower: w('Acceleration in rain', '%', 0.18), tunnelPower: w('Acceleration in tunnels', '%', 0.18), nervePower: w('Acceleration on full Boost', '%', 0.2),
  rainCool: w('Cooling in rain', '%', 0.6), tunnelCool: w('Cooling in tunnels', '%', 0.8), heatLimit: w('Heat limit', 'gauge', 25), cookedTime: lasts('Overheating recovery', 0.8),
  rainGrip: w('Wet grip', 'wet', 0.8), hotGrip: w('Grip when hot', '%', 0.1), fastGrip: w('Grip at top speed', '%', 0.15), brakeGrip: w('Grip when braking', '%', 0.14),
  wallDamage: spared('Armour against barriers', 0.5), hitDamage: spared('Armour against traffic'), wallScrub: spared('Speed kept on barriers', 0.5), mend: w('Self-repair', 'gauge a minute', 0.15), guard: w('Free hits per road', 'count', 1), bully: w('Shoving traffic', '%', 0.4),
  notice: spared('Hidden from police', 0.5), shake: w('Getting away from police', '%', 0.6), jolt: spared('Parcel protection', 0.4), cash: w('Money', '%', 0.25), nearCash: w('Near-miss pay', '%', 1), kmCash: w('Money per km', 'yen', 600), hitCash: w('Money per hit', 'yen', 2500), price: spared('Rest area discount', 0.1),
};

const written = (d: number, u: Unit): string => { const [k, after] = UNITS[u], n = Math.round(Math.abs(d) * k * (u === '%' || u === 'wet' ? 1 : 10)) / (u === '%' || u === 'wet' ? 1 : 10); return `${d < 0 ? '–' : '+'}${u === 'yen' ? '¥' : ''}${n.toLocaleString('en-GB')}${after}`; };
const line = (key: Key, was: number, now: number): Line => { const W = WORDS[key]!, d = read(W, was, now); return { key, name: W.as === 'lasts' && d < 0 ? W.name.replace('longer', 'less long') : W.name, value: written(d, W.unit), tone: Math.sign(d) as Line['tone'], d }; };
const same = (d: number): boolean => Math.abs(d) < 1e-9;
const size = (r: Line): number => Math.abs(r.d) / WORDS[r.key]!.big;

type Source = Pick<Part, 'stats' | 'mods' | 'perks'>;
const keys = (s: Source): Key[] => Object.keys({ ...s.stats, ...s.mods, ...s.perks }) as Key[];

/** Puts `on` where `off` was, on paper only. */
export function change(run: Run, on: Part | null, off: Part | null = on && run.comesOff(on)): Change {
  const was = run.parts, now = [...was.filter((p) => p !== off?.id), ...(on ? [on.id] : [])], a = run.rig(was), b = run.rig(now), had = run.habits(was), has = run.habits(now);
  const made = has.filter((t) => !had.includes(t)), broke = had.filter((t) => !has.includes(t));
  const rows = (Object.keys(b) as Key[]).filter((k) => !same(b[k] - a[k])).map((key): Line => { const tag = [...made, ...broke].find((t) => keys(HABITS[t]).includes(key)); return { ...line(key, a[key], b[key]), ...(tag && { tag, dot: (had.includes(tag) ? had : has).indexOf(tag) }) }; });
  return { on, off, rows: rows.sort((x, y) => y.tone - x.tone || size(y) - size(x)), made, broke };
}
/** The ones to show when there isn't room for all: the biggest, but never only the good news or only the bad. */
export function shortlist(rows: Line[], room: number): Line[] {
  if (rows.length <= room) return rows; const top = [...rows].sort((x, y) => size(y) - size(x)), keep = new Set(top.slice(0, room));
  for (const t of [1, -1] as const) { const all = top.filter((r) => r.tone === t), want = Math.min(all.length, 2); for (const r of all.slice(0, want)) if (!keep.has(r)) { const out = [...keep].reverse().find((q) => q.tone !== t)!; keep.delete(out); keep.add(r); } }
  return rows.filter((r) => keep.has(r));
}
const ZERO = { ...neutral(), ...PERKS } as Rig;
/** What a part or a set does by itself, on a plain car, in the same words as on a card. */
export const effects = (s: Source): string => (Object.entries({ ...s.stats, ...s.mods, ...s.perks }) as [Key, number][]).map(([k, v]) => line(k, ZERO[k] ?? 1, v)).sort((a, b) => b.tone - a.tone).map((l) => `${l.name} ${l.value}`).join(', ');
/** Anything a part or a set moves that there are no words for. Should be nothing. */
export const wordless = (all: Source[]): Key[] => [...new Set(all.flatMap(keys))].filter((k) => !WORDS[k]);
