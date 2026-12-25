/** Rolling items, and the promise that something new turns up often. */
import type { Grade, Item, ItemDef, Slot, Socket } from '../core/types';
import type { Rng } from '../core/rng';
import { implantsFor, ITEMS, itemDef } from '../kit/registry';
import type { Profile } from './profile';

const SOCKETS: Record<Grade, [number, number]> = { issue: [1, 1], offbook: [1, 2], oneoff: [2, 3] };
const EXTRA_V: Record<Grade, number> = { issue: 0, offbook: 3, oneoff: 6 };

export interface RollOpts {
  /** Floor volts. */
  level: number;
  floor: number;
  slot?: Slot;
  min?: Grade;
  luck?: number;
  /** Not these again. */
  avoid?: ReadonlySet<string>;
}
const RANK: Record<Grade, number> = { issue: 0, offbook: 1, oneoff: 2 };

export function rollGrade(rng: Rng, luck = 0, min: Grade = 'issue'): Grade {
  const n = rng() * (1 - Math.min(0.5, luck * 0.4));
  const g: Grade = n < 0.1 ? 'oneoff' : n < 0.4 ? 'offbook' : 'issue';
  return RANK[g] < RANK[min] ? min : g;
}

export function makeItem(def: ItemDef, volts: number, rng: Rng, p: Profile): Item {
  const [lo, hi] = SOCKETS[def.grade];
  const pool = rng.shuffle(implantsFor(def.slot).slice());
  const sockets: Socket[] = [];
  for (let i = 0; i < rng.int(lo, hi) && pool.length; i++) sockets.push({ choices: pool.splice(0, Math.min(pool.length, 3)).map((d) => d.id), pick: null, tier: 0 });
  return { uid: p.nextUid++, def: def.id, volts: Math.max(12, Math.round(volts + EXTRA_V[def.grade])), sockets, isNew: true };
}

const STARTER = new Set(['wrench', 'mitt', 'rivetgun', 'boots']);
/** Not every slot has every grade on every floor, and a promise of a grade is a promise. */
export const stocked = (slot: Slot, floor: number, min: Grade = 'issue'): boolean =>
  ITEMS.some((d) => d.slot === slot && !STARTER.has(d.id) && (d.from ?? 1) <= floor && RANK[d.grade] >= RANK[min]);
export function rollItem(rng: Rng, p: Profile, o: RollOpts): Item {
  const grade = rollGrade(rng, o.luck, o.min);
  // a slot you have nothing in is three times as likely, so the first run dresses you quickly
  const owned = new Set(p.bag.map((i) => itemDef(i.def).slot));
  const least = RANK[o.min ?? 'issue'];
  const slots: { w: number; v: Slot }[] = (['tool', 'arm', 'gun', 'head', 'back', 'legs', 'device'] as Slot[]).filter((s) => stocked(s, o.floor, o.min)).map((s) => ({ v: s, w: owned.has(s) ? 1 : 3 }));
  const slot = o.slot ?? rng.weighted(slots);
  const ok = (d: ItemDef, g: Grade | null, fresh: boolean) =>
    d.slot === slot && !STARTER.has(d.id) && (d.from ?? 1) <= o.floor && (!g || d.grade === g) && (!fresh || !(o.avoid?.has(d.id) || p.bag.some((i) => i.def === d.id)));
  const good = (fresh: boolean) => ITEMS.filter((d) => ok(d, null, fresh) && RANK[d.grade] >= least);
  const pick = [ITEMS.filter((d) => ok(d, grade, true)), good(true), good(false), ITEMS.filter((d) => ok(d, null, false)), ITEMS.filter((d) => d.slot === slot)].find((l) => l.length)!;
  return makeItem(rng.pick(pick), o.level + rng.range(-1, 6), rng, p);
}

/** Solder needed for the next tier of a socket. */
export const solderFor = (tier: number, heavy: boolean): number => tier + 1 + (heavy ? 1 : 0);
export function solderIn(item: Item, heavy: (id: string) => boolean): number {
  let n = 0;
  for (const s of item.sockets) if (s.pick) for (let t = 0; t < s.tier; t++) n += solderFor(t, heavy(s.pick));
  return n;
}
export const scrapValue = (item: Item): number => Math.round(4 + item.volts * 0.35 + RANK[itemDef(item.def).grade] * 8);
