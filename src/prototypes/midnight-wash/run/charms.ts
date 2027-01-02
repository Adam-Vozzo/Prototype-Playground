import { type GarageCar, CARS, skinOf } from './cars';
import type { Save } from './save';

/**
 * Omamori, the little brocade charms from a shrine. They hang over the road (core/loose.ts, charmsOf), bosses and the sunrise give more, and they buy
 * what you can't earn: cars out of the mystery box, and graphics for the ones you have. They buy nothing that only makes you faster.
 */
export const CHARMS = { boss: 3, sunrise: 5 };
/** The first box, how much more each one after it is, and where that stops. */
const FIRST = 10, MORE = 1, MOST = 20;
/** What's still in the box. Every one of them is as likely as the next, and never one you have. */
export const inBox = (s: Save): GarageCar[] => CARS.filter((c) => c.box && !s.cars.includes(c.id));
/** What the next box costs, or null when it's empty. */
export const boxCost = (s: Save): number | null => { const all = CARS.filter((c) => c.box).length, left = inBox(s).length; return left ? Math.min(MOST, FIRST + MORE * (all - left)) : null; };
export const canOpen = (s: Save): boolean => { const c = boxCost(s); return c !== null && c <= s.charms; };
/** Pays, and hands over the car. It's yours from this moment: the show afterwards (ui/pages/box.ts) is only a show. */
export function openBox(s: Save, luck = Math.random()): GarageCar | null {
  const c = boxCost(s); if (c === null || c > s.charms) return null;
  const left = inBox(s), got = left[Math.min(left.length - 1, Math.floor(luck * left.length))]!; s.charms -= c; s.cars.push(got.id); s.car = got.id; return got;
}
/** Plain colours come with the car. */
export const ownsSkin = (s: Save, car: string, n: number): boolean => !skinOf(car, n).charms || !!s.skins[car]?.includes(n);
export function buySkin(s: Save, car: string, n: number): boolean {
  const cost = skinOf(car, n).charms ?? 0; if (!s.cars.includes(car) || ownsSkin(s, car, n) || cost > s.charms) return false;
  s.charms -= cost; (s.skins[car] ??= []).push(n); return true;
}
