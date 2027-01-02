import type { CarStats, Mods } from '../core/types';
import { neutral } from '../sim/mods';
import { HABITS, type Part, type Perks, PERKS, type Tag } from './parts';
import type { Run } from './run';

/** What taking one part off and putting another on does to the car, number by number. Worked out from the same sums the car is built from (Run.rig), never from a part's own blurb. */

type Key = keyof CarStats | keyof Mods | keyof Perks;
/** Everything fitted, added up: × for stats, what each Mod and Perk reads. The weather isn't in it. */
export type Rig = Record<Key, number>;
/** One thing that changes. `tone`: 1 better for you, −1 worse. */
export interface Line { key: Key; text: string; tone: -1 | 1; /** Said about the old part, so it's what you won't have. */ gone?: boolean; /** How much it moves. */ d: number; /** Both parts touch this number: where it was, and where it ends up. */ from?: string; to?: string }
export interface SetChange { tag: Tag; /** Parts with this tag, before and after. */ was: number; now: number; lines: Line[] }
export interface Change {
  on: Part | null; off: Part | null;
  /** Everything you end up better off for, and everything you end up worse off for, whichever part it comes from. Sets are apart. */
  gain: Line[]; lose: Line[];
  made: SetChange[]; broke: SetChange[];
}

// How a number is written: a share, an amount, or a × below 1 that's good.
type Unit = '%' | '' | 's' | 'cm' | 'body a minute' | '¥';
interface Word { /** As the subject of "… +40% → +15%". */ name: string; unit: Unit; /** Is more of it better? */ up: -1 | 1; say(n: string, more: boolean): string }
const w = (name: string, unit: Unit, up: -1 | 1, say: Word['say']): Word => ({ name, unit, up, say });
const plus = (name: string, what: string, unit: Unit = '%'): Word => w(name, unit, 1, (n, m) => `${m ? '+' : '–'}${n} ${what}`);
const how = (name: string, a: string, more: string, less: string, up: -1 | 1 = 1): Word => w(name, '%', up, (n, m) => `${a} ${n} ${m ? more : less}`);
const fills = (name: string, when: string): Word => plus(name, `Boost a second ${when}`.trim(), '');

const WORDS: Partial<Record<Key, Word>> = {
  top: plus('Top speed', 'top speed'), accel: plus('Pull', 'pull'), brake: how('Brakes', 'brakes', 'harder', 'softer'), grip: plus('Grip', 'grip'), cooling: how('Cooling', 'cools', 'faster', 'slower'),
  bodyMax: plus('Body', 'body'), fragile: w('Damage taken', '%', -1, (n, m) => `${n} ${m ? 'more' : 'less'} damage`), mass: w('Weight in a bump', '%', 1, (n, m) => `${n} ${m ? 'heavier' : 'lighter'} in a bump`), nerveMax: plus('Boost tank', 'room for Boost'), loose: how('Sliding', 'slides', 'easier', 'less easily'),
  nearNerve: plus('Boost from near misses', 'Boost from near misses'), slideNerve: plus('Boost from slides', 'Boost from slides'),
  wallNerve: fills('Boost off barriers', 'on barriers'), rainNerve: fills('Boost in rain', 'in rain'), tunnelNerve: fills('Boost in tunnels', 'in tunnels'), oncomingNerve: fills('Boost on the wrong side', 'on the wrong side'),
  behindNerve: fills('Boost when behind', 'when behind'), aheadNerve: fills('Boost in front', 'in front'), nerveDrip: fills('Boost a second', ''), hotNerve: w('Boost when hot', '', 1, (n) => `up to +${n} Boost a second when hot`), hitNerve: w('Boost a hit', '', 1, (n) => `hits fill ${n} Boost`),
  nearReach: w('Near-miss reach', 'cm', 1, (n) => `near misses count from ${n} further`), chainTime: how('Near-miss chains', 'chains last', 'longer', 'shorter'), chainPower: how('Chain growth', 'chains grow', 'faster', 'slower'),
  nearCool: w('Cooling a near miss', '', 1, (n) => `near misses cool the engine by ${n}`), nearHeal: w('Mending a near miss', '', 1, (n) => `near misses mend ${n} body`), nearSpirit: w('Near misses on a rival', '', 1, (n) => `near misses take ${n} off a rival`), nearFree: w('Free Boost a near miss', 's', 1, (n) => `near misses give ${n} of free Boost`),
  slideKick: how('Slide kick', 'clean slides kick', 'harder', 'softer'), slideCool: w('Cooling in slides', '', 1, (n) => `slides cool ${n} a second`), slideHeal: w('Mending in slides', '', 1, (n) => `slides mend ${n} body a second`), slideGrip: plus('Grip in slides', 'grip in slides'), slideScrub: how('Speed lost in slides', 'slides lose', 'more speed', 'less speed', -1), slideFree: w('Free Boost a slide', 's', 1, (n) => `clean slides give ${n} of free Boost`),
  draftReach: how('Slipstream reach', 'slipstreams reach', 'further', 'less far'), draftWide: how('Slipstream width', 'slipstreams', 'wider', 'narrower'), draftPower: how('Slipstream pull', 'slipstreams pull', 'harder', 'softer'), draftHeat: how('Heat in slipstreams', 'slipstreams heat you', 'more', 'less', -1), draftShield: w('Spirit kept in a slipstream', '%', 1, (n) => `lose ${n} less in a rival’s slipstream`), draftGrip: plus('Grip in slipstreams', 'grip in slipstreams'),
  boostPower: how('Boost strength', 'Boost', 'stronger', 'weaker'), boostCost: how('Boost cost', 'Boost costs', 'more', 'less', -1), boostHeat: how('Boost heat', 'Boost heats', 'more', 'less', -1), boostGrip: plus('Steering on Boost', 'steering on Boost'),
  tunnelBoost: how('Boost strength in tunnels', 'Boost', 'stronger in tunnels', 'weaker in tunnels'), rainBoost: how('Boost strength in rain', 'Boost', 'stronger in rain', 'weaker in rain'), behindBoost: how('Boost strength when behind', 'Boost', 'stronger when behind', 'weaker when behind'), hotBoost: how('Boost strength when hot', 'Boost up to', 'stronger when hot', 'weaker when hot'), hurtBoost: how('Boost under 35% body', 'Boost', 'stronger under 35% body', 'weaker under 35% body'),
  passFree: w('Free Boost a pass', 's', 1, (n) => `passing a rival gives ${n} of free Boost`), passSpirit: w('Passing a rival', '', 1, (n) => `passing takes ${n} off a rival`), flashSpirit: w('Flashing a rival', '', 1, (n) => `flashing takes ${n} off a rival`), flashClears: how('Cars that move over', 'flashes clear the way', 'more often', 'less often'), theirDrain: how('Rivals behind you', 'rivals behind you tire', 'faster', 'slower'),
  hotPower: w('Pull when hot', '%', 1, (n) => `up to ${n} more pull when hot`), hurtPower: w('Pull when battered', '%', 1, (n) => `up to ${n} more pull as the body goes`), rainPower: plus('Pull in rain', 'pull in rain'), tunnelPower: plus('Pull in tunnels', 'pull in tunnels'), nervePower: w('Pull with Boost full', '%', 1, (n) => `up to ${n} more pull with Boost full`),
  rainCool: how('Cooling in rain', 'cools', 'faster in rain', 'slower in rain'), tunnelCool: how('Cooling in tunnels', 'cools', 'faster in tunnels', 'slower in tunnels'), heatLimit: w('Heat it takes', '', 1, (n, m) => `takes ${n} ${m ? 'more' : 'less'} heat`), cookedTime: how('Boil-overs', 'boil-overs last', 'longer', 'less', -1),
  rainGrip: w('Wet grip', '%', 1, (n) => (parseInt(n) > 100 ? `${Math.round((parseInt(n) - 100) * 0.2)}% more grip wet than dry` : `wet roads cost ${n} less grip`)), hotGrip: plus('Grip when hot', 'grip when hot'), fastGrip: plus('Grip at top speed', 'grip at top speed'), brakeGrip: plus('Grip on the brakes', 'grip on the brakes'),
  wallDamage: how('Damage from barriers', 'barriers hurt', 'more', 'less', -1), hitDamage: how('Damage from traffic', 'traffic hurts', 'more', 'less', -1), wallScrub: how('Speed lost on barriers', 'barriers slow you', 'more', 'less', -1), mend: w('Mending', 'body a minute', 1, (n) => `mends ${n}`), guard: w('Free hits a road', '', 1, (n) => (n === '1' ? 'one free hit a road' : `${n} free hits a road`)), bully: how('Shove', 'shoves traffic', 'harder', 'softer'),
  notice: how('Police notice', 'police notice', 'more', 'less', -1), shake: how('Losing the police', 'you lose police', 'faster', 'slower'), jolt: how('Cargo jolts', 'cargo jolts', 'more', 'less', -1),
  cash: plus('Money', 'money'), nearCash: how('Near-miss pay', 'near misses pay', 'more', 'less'), kmCash: w('Money a km', '¥', 1, (n) => `${n} a km`), hitCash: w('Money a hit', '¥', 1, (n) => `every hit pays ${n}`), price: w('Shop prices', '%', -1, (n, m) => `shops cost ${n} ${m ? 'more' : 'less'}`),
};

const ZERO = { ...neutral(), ...PERKS } as Rig, base = (k: Key): number => ZERO[k] ?? 1;
const whole = (u: Unit): boolean => u !== '' && u !== 's';
const amount = (v: number, u: Unit): string => { const a = Math.abs(v) * (u === '%' || u === 'cm' ? 100 : u === 'body a minute' ? 60 : 1), n = whole(u) ? Math.round(a).toLocaleString('en-GB') : String(Math.round(a * 10) / 10); return u === '%' ? `${n}%` : u === '¥' ? `¥${n}` : u === '' ? n : `${n}\u00a0${u}`; };
/** The same, with its sign, measured from a plain car. */
const level = (v: number, u: Unit): string => (Math.abs(v) < 1e-9 ? amount(0, u) : `${v < 0 ? '–' : '+'}${amount(v, u)}`);
const tone = (k: Key, d: number): Line['tone'] => (Math.sign(d) * WORDS[k]!.up) as Line['tone'];
const same = (d: number): boolean => Math.abs(d) < 1e-9;

type Source = Pick<Part, 'stats' | 'mods' | 'perks'>;
const moves = (s: Source): [Key, number][] => (Object.entries({ ...s.stats, ...s.mods, ...s.perks }) as [Key, number][]).map(([k, v]) => [k, v - base(k)]);
/** A part's own numbers, coming or going. A drawback that goes is told as what you get; anything else that goes is named as it was. */
const lines = (s: Source, lost: boolean, skip: Set<Key>): Line[] => moves(s).filter(([k, d]) => !skip.has(k) && !same(d)).map(([k, own]) => {
  const d = lost ? -own : own, t = tone(k, d), gone = lost && t < 0; return { key: k, text: WORDS[k]!.say(amount(d, WORDS[k]!.unit), (gone ? own : d) > 0), tone: t, d, ...(gone && { gone }) };
});

/** Puts `on` where `off` was, on paper only. */
export function change(run: Run, on: Part | null, off: Part | null = on && run.comesOff(on)): Change {
  const was = run.parts, now = [...was.filter((p) => p !== off?.id), ...(on ? [on.id] : [])], a = run.rig(was), b = run.rig(now), A = run.tags(was), B = run.tags(now);
  const sets = (from: Map<Tag, number>, to: Map<Tag, number>): Tag[] => [...from].filter(([t, n]) => n >= 3 && (to.get(t) ?? 0) < 3).map(([t]) => t), lost = sets(A, B), won = sets(B, A);
  const keys = (part: Part | null, tags: Tag[]): Set<Key> => new Set([...(part ? [part] : []), ...tags.map((t) => HABITS[t])].flatMap((s) => moves(s).map(([k]) => k)));
  const comes = keys(on, won), goes = keys(off, lost), both = new Set([...comes].filter((k) => goes.has(k)));
  const turn = (t: Tag, gone: boolean): SetChange => ({ tag: t, was: A.get(t) ?? 0, now: B.get(t) ?? 0, lines: lines(HABITS[t], gone, both) });
  const net = [...both].filter((k) => !same(b[k] - a[k])).map((k): Line => { const W = WORDS[k]!, d = b[k] - a[k]; return { key: k, text: `Your ${W.name.startsWith('Boost') ? W.name : W.name.charAt(0).toLowerCase() + W.name.slice(1)}`, tone: tone(k, d), d, from: level(a[k] - base(k), W.unit).replace(' body a minute', ''), to: level(b[k] - base(k), W.unit) }; });
  const all = [...net, ...(on ? lines(on, false, both) : []), ...(off ? lines(off, true, both) : [])];
  return { on, off, gain: all.filter((l) => l.tone > 0), lose: all.filter((l) => l.tone < 0), made: won.map((t) => turn(t, false)), broke: lost.map((t) => turn(t, true)) };
}
/** Anything a part or a set moves that there are no words for. Should be nothing. */
export const wordless = (all: Source[]): Key[] => [...new Set(all.flatMap(moves).map(([k]) => k))].filter((k) => !WORDS[k]);
