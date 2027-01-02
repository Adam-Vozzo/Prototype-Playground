import type { CarStats, Mods } from '../core/types';
import type { Save } from './save';

/**
 * What stays when a night's over. Every night earns points, win or lose, and in the garage you spend them on these, in any order, as often as each
 * allows. Each level costs its base again on top of the last. All of it can be taken back for free, so nothing's a mistake.
 */
export type UpId = 'body' | 'engine' | 'tyres' | 'tank' | 'near' | 'cool' | 'fix' | 'cash' | 'part' | 'life';
export type Ups = Partial<Record<UpId, number>>;
export interface Upgrade {
  id: UpId; name: string; /** What each level does, or what this one will (by level). */ does: string | string[]; levels: number; base: number;
  /** Which of the painted things stands for it (ui/things.ts). */ art: string;
  /** Per level. Body, repairs, money, the part and the second chance are the run's own business. */ stats?: Partial<CarStats>; mods?: Partial<Mods>;
}
export const UPGRADES: Upgrade[] = [
  { id: 'body', name: 'Tougher body', does: '8% less damage', levels: 4, base: 40, art: 'weld' },
  { id: 'engine', name: 'Tuned engine', does: '+2% speed, +3% acceleration', levels: 3, base: 60, art: 'stroke', stats: { top: 1.02, accel: 1.03 } },
  { id: 'tyres', name: 'Better tyres', does: '+2% grip', levels: 3, base: 60, art: 'soft', stats: { grip: 1.02 } },
  { id: 'tank', name: 'Boost tank', does: '+10% Boost', levels: 3, base: 40, art: 'bottle', stats: { nerveMax: 1.1 } },
  { id: 'near', name: 'Near misses', does: '+12% near-miss Boost', levels: 3, base: 40, art: 'dice', mods: { nearNerve: 1.12 } },
  { id: 'cool', name: 'Cooling', does: '+10% cooling', levels: 3, base: 30, art: 'radiator', stats: { cooling: 1.1 } },
  { id: 'fix', name: 'Repairs', does: '+4% after every road', levels: 3, base: 50, art: 'patch' },
  { id: 'cash', name: 'Pocket money', does: '+¥3,000 at the start', levels: 3, base: 30, art: 'coins' },
  { id: 'part', name: 'Starting part', does: ['Start with a 1-star part', 'Start with a 2-star part', 'Start with a 3-star part'], levels: 3, base: 50, art: 'parcel' },
  { id: 'life', name: 'Second chance', does: 'Survive one wreck a night', levels: 1, base: 300, art: 'tape' },
];
export const upById = (id: string): Upgrade | undefined => UPGRADES.find((u) => u.id === id);
/** Per level: share of damage taken off, share of the body mended after a road, yen in your pocket. */
export const WELD = 0.08, MEND = 0.04, POCKET = 3000;

/** What the next level costs, or null at the top. */
export const cost = (u: Upgrade, has: number): number | null => (has >= u.levels ? null : u.base * (has + 1));
const spent = (u: Upgrade, has: number): number => (u.base * has * (has + 1)) / 2;
export const spentOn = (ups: Ups): number => UPGRADES.reduce((t, u) => t + spent(u, ups[u.id] ?? 0), 0);
export function buy(s: Save, id: UpId): boolean {
  const u = upById(id)!, has = s.ups[id] ?? 0, c = cost(u, has); if (c === null || c > s.points) return false;
  s.points -= c; s.ups[id] = has + 1; return true;
}
/** Every point back, to spend another way. */
export function refund(s: Save): void { s.points += spentOn(s.ups); s.ups = {}; s.glove = ''; }
/** Is there anything you could buy right now? */
export const affordable = (s: Save): boolean => UPGRADES.some((u) => { const c = cost(u, s.ups[u.id] ?? 0); return c !== null && c <= s.points; });
export const levels = (raw: unknown): Ups => { const out: Ups = {}, r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>; for (const u of UPGRADES) { const n = Math.floor(Number(r[u.id])); if (n > 0) out[u.id] = Math.min(u.levels, n); } return out; };

/** What a night's worth, one line for each thing you did. */
export interface Scored { what: string; n: number }
export const PAY = { km: 3, rival: 10, boss: 40, delivery: 10, sunrise: 150 };
export function score(r: { km: number; rivals: number; bosses: number; delivered: number; dawn: boolean }): Scored[] {
  return [
    { what: `${Math.round(r.km)} km driven`, n: Math.round(r.km) * PAY.km }, { what: `${r.rivals} ${r.rivals === 1 ? 'rival' : 'rivals'} beaten`, n: r.rivals * PAY.rival }, { what: `${r.bosses} ${r.bosses === 1 ? 'boss' : 'bosses'} beaten`, n: r.bosses * PAY.boss },
    { what: `${r.delivered} ${r.delivered === 1 ? 'delivery' : 'deliveries'}`, n: r.delivered * PAY.delivery }, { what: 'Reached sunrise', n: r.dawn ? PAY.sunrise : 0 },
  ].filter((x) => x.n > 0);
}
