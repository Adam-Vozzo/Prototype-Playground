import type { CarStats, Mods } from '../core/types';
import type { Save } from './save';

/**
 * What stays when a night's over. Every night earns street cred, win or lose, and in the garage you spend it on these, in any order, as often as each
 * allows. Each level costs a good deal more than the last. All of it can be taken back for free, so nothing's a mistake.
 */
export type UpId = 'body' | 'race' | 'engine' | 'tyres' | 'tank' | 'near' | 'cool' | 'fix' | 'cash' | 'part' | 'life';
export type Ups = Partial<Record<UpId, number>>;
export interface Upgrade {
  id: UpId; name: string; /** What each level does, or what this one will (by level). */ does: string | string[]; levels: number; base: number;
  /** Which of the painted things stands for it (ui/things.ts). */ art: string;
  /** Per level. Body, repairs, money, the part and the second chance are the run's own business. */ stats?: Partial<CarStats>; mods?: Partial<Mods>;
}
export const UPGRADES: Upgrade[] = [
  { id: 'body', name: 'Tougher body', does: '12% less damage', levels: 4, base: 80, art: 'weld' },
  { id: 'race', name: 'Race craft', does: 'Rivals tire 20% faster, you 12% slower', levels: 4, base: 60, art: 'scarf', mods: { theirDrain: 1.2, yourDrain: 0.88 } },
  { id: 'engine', name: 'Tuned engine', does: '+2% speed, +4% acceleration', levels: 3, base: 120, art: 'stroke', stats: { top: 1.02, accel: 1.04 } },
  { id: 'tyres', name: 'Better tyres', does: '+3% grip', levels: 3, base: 120, art: 'soft', stats: { grip: 1.03 } },
  { id: 'tank', name: 'Boost tank', does: '+15% Boost', levels: 3, base: 80, art: 'bottle', stats: { nerveMax: 1.15 } },
  { id: 'near', name: 'Near misses', does: '+15% near-miss Boost', levels: 3, base: 80, art: 'dice', mods: { nearNerve: 1.15 } },
  { id: 'cool', name: 'Cooling', does: '+15% cooling', levels: 3, base: 60, art: 'radiator', stats: { cooling: 1.15 } },
  { id: 'fix', name: 'Repairs', does: '+5% after every road', levels: 3, base: 100, art: 'patch' },
  { id: 'cash', name: 'Pocket money', does: '+¥3,000 at the start', levels: 3, base: 60, art: 'coins' },
  { id: 'part', name: 'Starting part', does: ['Start with a 1-star part', 'Start with a 2-star part', 'Start with a 3-star part'], levels: 3, base: 100, art: 'parcel' },
  { id: 'life', name: 'Second chance', does: 'Survive one wreck a night', levels: 1, base: 1500, art: 'tape' },
];
export const upById = (id: string): Upgrade | undefined => UPGRADES.find((u) => u.id === id);
/** Per level: share of damage taken off, share of the body mended after a road, yen in your pocket. */
export const WELD = 0.12, MEND = 0.05, POCKET = 3000;

/** How many times its base each level costs. A first night buys two or three first levels; all of it is some thirty-five good nights. */
const STEEP = [1, 3, 7, 14];
/** What the next level costs, or null at the top. */
export const cost = (u: Upgrade, has: number): number | null => (has >= u.levels ? null : u.base * STEEP[has]!);
/** What these levels cost when each was only its base more than the last, for saves from then. */
export const spentBefore = (ups: Ups): number => UPGRADES.reduce((t, u) => { const has = ups[u.id] ?? 0; return t + (OLD[u.id] * has * (has + 1)) / 2; }, 0);
const OLD: Record<UpId, number> = { body: 40, race: 25, engine: 60, tyres: 60, tank: 40, near: 40, cool: 30, fix: 50, cash: 30, part: 50, life: 300 };
export function buy(s: Save, id: UpId): boolean {
  const u = upById(id)!, has = s.ups[id] ?? 0, c = cost(u, has); if (c === null || c > s.cred) return false;
  s.cred -= c; s.spent += c; s.ups[id] = has + 1; return true;
}
/** All of it back, to spend another way. */
export function refund(s: Save): void { s.cred += s.spent; s.spent = 0; s.ups = {}; s.glove = ''; }
/** Is there anything you could buy right now? */
export const affordable = (s: Save): boolean => UPGRADES.some((u) => { const c = cost(u, s.ups[u.id] ?? 0); return c !== null && c <= s.cred; });
export const levels = (raw: unknown): Ups => { const out: Ups = {}, r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>; for (const u of UPGRADES) { const n = Math.floor(Number(r[u.id])); if (n > 0) out[u.id] = Math.min(u.levels, n); } return out; };

/** What a night's worth, one line for each thing you did. */
export interface Scored { what: string; n: number }
export const PAY = { km: 6, rival: 15, boss: 40, delivery: 10, sunrise: 100 };
export function score(r: { km: number; rivals: number; bosses: number; delivered: number; dawn: boolean }): Scored[] {
  return [
    { what: `${Math.round(r.km)} km driven`, n: Math.round(r.km) * PAY.km }, { what: `${r.rivals} ${r.rivals === 1 ? 'rival' : 'rivals'} beaten`, n: r.rivals * PAY.rival }, { what: `${r.bosses} ${r.bosses === 1 ? 'boss' : 'bosses'} beaten`, n: r.bosses * PAY.boss },
    { what: `${r.delivered} ${r.delivered === 1 ? 'delivery' : 'deliveries'}`, n: r.delivered * PAY.delivery }, { what: 'Reached sunrise', n: r.dawn ? PAY.sunrise : 0 },
  ].filter((x) => x.n > 0);
}
