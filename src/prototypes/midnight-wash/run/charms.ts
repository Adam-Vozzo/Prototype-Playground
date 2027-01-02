import { type GarageCar, CARS, type Skin, skinOf } from './cars';
import { rivalById } from './rivals';
import type { Save } from './save';

/**
 * Omamori, the little brocade charms from a shrine. They hang over the road (core/loose.ts, charmsOf), bosses and the sunrise give more, and they buy
 * what you can't earn: cars out of the shrine, and graphics for the ones you have. They buy nothing that only makes you faster.
 */
export const CHARMS = { boss: 3, sunrise: 5 };
/** What the first car costs, how much more each one after it is, and where that stops. */
const FIRST = 10, MORE = 1, MOST = 20;
/** What's still behind the shutter. Every one of them is as likely as the next, and never one you have. */
export const inBox = (s: Save): GarageCar[] => CARS.filter((c) => c.box && !s.cars.includes(c.id));
/** What the next one costs, or null when it's empty. */
export const boxCost = (s: Save): number | null => { const all = CARS.filter((c) => c.box).length, left = inBox(s).length; return left ? Math.min(MOST, FIRST + MORE * (all - left)) : null; };
export const canOpen = (s: Save): boolean => { const c = boxCost(s); return c !== null && c <= s.charms; };
/** Pays, and hands over the car. It's yours from this moment: the show afterwards (world/shrine/visit.ts) is only a show. You're still in the one you came in until you say otherwise. */
export function openBox(s: Save, luck = Math.random()): GarageCar | null {
  const c = boxCost(s); if (c === null || c > s.charms) return null;
  const left = inBox(s), got = left[Math.min(left.length - 1, Math.floor(luck * left.length))]!; s.charms -= c; s.cars.push(got.id); return got;
}
/** How often you beat somebody before what they race in is yours to wear. The further into the night they wait, the less often you'll have met them. */
export const winsFor = (rival: string): number => [10, 10, 5, 3][rivalById(rival).boss ?? 0]!;
export const wonAll = (s: Save, rival: string): boolean => (s.met[rival]?.beaten ?? 0) >= winsFor(rival);
/** What a rival races in, and on which car it's yours. */
export const theirSkin = (rival: string): { car: GarageCar; n: number; skin: Skin } | null => { for (const car of CARS) { const n = car.paints.findIndex((q) => q.rival === rival); if (n >= 0) return { car, n, skin: car.paints[n]! }; } return null; };
/** Plain colours come with the car, graphics cost charms, and a rival's are won. */
export const ownsSkin = (s: Save, car: string, n: number): boolean => { const k = skinOf(car, n); return k.rival ? wonAll(s, k.rival) : !k.charms || !!s.skins[car]?.includes(n); };
export function buySkin(s: Save, car: string, n: number): boolean {
  const k = skinOf(car, n), cost = k.charms ?? 0; if (k.rival || !s.cars.includes(car) || ownsSkin(s, car, n) || cost > s.charms) return false;
  s.charms -= cost; (s.skins[car] ??= []).push(n); return true;
}
