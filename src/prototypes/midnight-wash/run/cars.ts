import type { Rgb } from '../core/types';
import type { Save } from './save';

/** Every car you can own, what it's like, and what it can wear. Their bodies are in cars/looks.ts (STYLES), their graphics in cars/liveries.ts. */
export interface Skin {
  name: string; rgb: Rgb;
  /** Graphics painted over the colour (cars/liveries.ts), and the charms they cost. Plain colours have neither and are free. */ livery?: string; charms?: number;
  /** The lower half, if it's two-tone, and the wheels, when they aren't the car's own. */ paint2?: Rgb; rims?: Rgb;
}
export interface GarageCar {
  id: string; name: string; jp: string;
  /** What it's like to drive, in numbers a person can use: what's good, and what it costs you. */ good: string; bad?: string;
  /** What you did, or have to do, to get the key. */ deed: string;
  /** Only ever out of the mystery box (run/charms.ts). */ box?: true;
  earned(s: Save): boolean;
  /** Six plain colours first, then the graphics. Saves remember a skin by its place here: add at the end, never in the middle. */ paints: Skin[];
}
type Plain = [name: string, r: number, g: number, b: number];
const plain = (...c: Plain[]): Skin[] => c.map(([name, ...rgb]) => ({ name, rgb }));
const art = (name: string, livery: string, rgb: Rgb, more: Partial<Skin> = {}): Skin => ({ name, livery, rgb, charms: 5, ...more });
const has = (s: Save, id: string): boolean => (s.met[id]?.beaten ?? 0) > 0;
const WHITE: Rgb = [0.94, 0.93, 0.9], BLACK: Rgb = [0.09, 0.1, 0.15], GOLD: Rgb = [0.62, 0.4, 0.16];
const box = { box: true as const, deed: 'In the mystery box', earned: () => false };

export const CARS: GarageCar[] = [
  // Earned on the road.
  { id: 'hachi', name: 'Hachi', jp: '八', good: 'All-rounder', deed: 'Yours from the start', earned: () => true,
    paints: [...plain(['White', 0.93, 0.9, 0.82], ['Orange', 0.86, 0.34, 0.14], ['Green', 0.16, 0.36, 0.3], ['Navy', 0.12, 0.14, 0.24], ['Blue', 0.24, 0.5, 0.72], ['Purple', 0.48, 0.18, 0.32]),
      art('Tofu shop', 'tofu', WHITE, { paint2: BLACK }), art('Cherry blossom', 'sakura', [0.95, 0.76, 0.8], { paint2: [0.66, 0.26, 0.42] }), art('Flames', 'flames', BLACK, { rims: GOLD })] },
  { id: 'hako', name: 'Hako', jp: '箱', good: 'Near misses count from 30 cm further', bad: 'Hard to slide', deed: 'Make 3 deliveries with little damage', earned: (s) => s.delivered >= 3,
    paints: [...plain(['White', 0.88, 0.92, 0.88], ['Mint', 0.34, 0.74, 0.5], ['Yellow', 0.95, 0.78, 0.34], ['Blue', 0.24, 0.46, 0.6], ['Pink', 0.93, 0.66, 0.7], ['Grey', 0.55, 0.6, 0.66]),
      art('Cat courier', 'cat', [0.95, 0.84, 0.56]), art('Idol van', 'itasha', [0.95, 0.72, 0.82])] },
  { id: 'kitsune', name: 'Kitsune', jp: '狐', good: '30% more pull in slipstreams', bad: 'Slides very easily', deed: 'Beat these two rivals', earned: (s) => has(s, 'rin') && has(s, 'ran'),
    paints: [...plain(['Red', 0.76, 0.17, 0.15], ['Cream', 0.93, 0.91, 0.86], ['Purple', 0.46, 0.34, 0.6], ['Mustard', 0.86, 0.62, 0.16], ['Navy', 0.1, 0.24, 0.36], ['Olive', 0.38, 0.44, 0.24]),
      art('Fox', 'fox', [0.9, 0.42, 0.13]), art('Works team', 'works', WHITE)] },
  { id: 'raijin', name: 'Raijin', jp: '雷神', good: '40% tougher, 10% more acceleration', bad: 'Turns slowly', deed: 'Beat the first boss', earned: (s) => has(s, 'kuroda'),
    paints: [...plain(['Black', 0.1, 0.11, 0.17], ['Slate', 0.4, 0.47, 0.56], ['Brown', 0.62, 0.28, 0.16], ['Tan', 0.72, 0.62, 0.42], ['Green', 0.1, 0.32, 0.26], ['White', 0.92, 0.93, 0.95]),
      art('Thunder god', 'thunder', [0.16, 0.14, 0.34], { rims: GOLD }), art('Touring car', 'touring', [0.16, 0.34, 0.72])] },
  { id: 'suisei', name: 'Suisei', jp: '彗星', good: '4% more grip, 15% more Boost power', bad: 'Takes 30% more damage', deed: 'Drive until sunrise once', earned: (s) => s.dawns > 0,
    paints: [...plain(['White', 0.95, 0.94, 0.9], ['Peach', 0.95, 0.56, 0.4], ['Blue', 0.2, 0.36, 0.56], ['Gold', 0.84, 0.66, 0.3], ['Grey', 0.17, 0.2, 0.22], ['Pink', 0.8, 0.24, 0.42]),
      art('Great wave', 'wave', [0.9, 0.88, 0.78]), art('Idol car', 'itasha', [0.56, 0.78, 0.94])] },
  // Out of the mystery box.
  { id: 'tsubame', name: 'Tsubame', jp: '燕', good: '40% more Boost from slides, which cost less speed', bad: '3% slower', ...box,
    paints: [...plain(['Silver', 0.66, 0.7, 0.76], ['Lime', 0.62, 0.76, 0.2], ['Red', 0.72, 0.13, 0.12], ['Navy', 0.11, 0.17, 0.36], ['Yellow', 0.93, 0.74, 0.16], ['White', 0.94, 0.93, 0.9]),
      art('Drift team', 'drift', [0.93, 0.34, 0.5]), art('Cherry blossom', 'sakura', [0.3, 0.2, 0.42])] },
  { id: 'tatsu', name: 'Tatsu', jp: '竜', good: '7% faster flat out', bad: '8% less acceleration', ...box,
    paints: [...plain(['Orange', 0.93, 0.42, 0.09], ['White', 0.94, 0.93, 0.9], ['Red', 0.74, 0.1, 0.1], ['Black', 0.09, 0.1, 0.15], ['Teal', 0.12, 0.42, 0.46], ['Silver', 0.68, 0.7, 0.74]),
      art('Dragon', 'dragon', [0.08, 0.17, 0.24], { rims: GOLD }), art('Flames', 'flames', [0.94, 0.72, 0.14])] },
  { id: 'arashi', name: 'Arashi', jp: '嵐', good: 'Full grip in the rain, 10% more acceleration', bad: '3% slower flat out', ...box,
    paints: [...plain(['Blue', 0.11, 0.24, 0.62], ['White', 0.94, 0.93, 0.9], ['Red', 0.7, 0.12, 0.12], ['Green', 0.14, 0.36, 0.26], ['Grey', 0.42, 0.46, 0.5], ['Yellow', 0.93, 0.76, 0.2]),
      art('Rally team', 'rally', [0.11, 0.24, 0.62], { rims: GOLD }), art('Great wave', 'wave', [0.16, 0.34, 0.56])] },
  { id: 'oni', name: 'Oni', jp: '鬼', good: 'Rivals tire 35% faster', bad: '8% weaker brakes', ...box,
    paints: [...plain(['Silver', 0.68, 0.7, 0.72], ['Maroon', 0.42, 0.1, 0.12], ['White', 0.93, 0.91, 0.85], ['Green', 0.2, 0.34, 0.24], ['Black', 0.09, 0.1, 0.14], ['Sand', 0.76, 0.66, 0.46]),
      art('Demon mask', 'oni', [0.1, 0.09, 0.13]), art('Race number', 'number', [0.9, 0.88, 0.8])] },
  { id: 'mame', name: 'Mame', jp: '豆', good: '3% more grip, 5% more acceleration', bad: '25% less tough', ...box,
    paints: [...plain(['Red', 0.8, 0.13, 0.11], ['Blue', 0.3, 0.56, 0.8], ['Green', 0.1, 0.28, 0.2], ['White', 0.94, 0.93, 0.9], ['Yellow', 0.95, 0.8, 0.24], ['Black', 0.1, 0.1, 0.14]),
      art('Race number', 'number', [0.1, 0.3, 0.22]), art('Ramune', 'ramune', [0.62, 0.86, 0.9])] },
  { id: 'tento', name: 'Tento', jp: '天道', good: '60% more Boost from near misses', bad: '20% less tough', ...box,
    paints: [...plain(['Red', 0.82, 0.15, 0.1], ['Blue', 0.14, 0.3, 0.64], ['Yellow', 0.96, 0.8, 0.18], ['Silver', 0.68, 0.72, 0.76], ['Mint', 0.5, 0.82, 0.7], ['Black', 0.1, 0.1, 0.14]),
      art('Ladybird', 'ladybird', [0.82, 0.12, 0.08]), art('Koi', 'koi', WHITE)] },
  { id: 'kaku', name: 'Kaku', jp: '角', good: 'Earns 35% more money', bad: '2% slower', ...box,
    paints: [...plain(['Beige', 0.74, 0.68, 0.5], ['White', 0.93, 0.92, 0.87], ['Brown', 0.42, 0.25, 0.16], ['Navy', 0.12, 0.17, 0.3], ['Wine', 0.5, 0.12, 0.14], ['Silver', 0.62, 0.65, 0.68]),
      art('Taxi', 'taxi', [0.95, 0.72, 0.1]), art('Street racer', 'kaido', [0.5, 0.2, 0.62], { rims: GOLD })] },
  { id: 'oukan', name: 'Oukan', jp: '王冠', good: 'You tire 30% slower in races', bad: '3% less acceleration', ...box,
    paints: [...plain(['Black', 0.09, 0.1, 0.14], ['Pearl', 0.93, 0.92, 0.9], ['Silver', 0.6, 0.63, 0.68], ['Wine', 0.34, 0.07, 0.12], ['Navy', 0.1, 0.14, 0.3], ['Bronze', 0.5, 0.36, 0.22]),
      art('Gold crest', 'crest', [0.08, 0.08, 0.11], { rims: GOLD }), art('Koi', 'koi', [0.09, 0.12, 0.2])] },
  { id: 'shiro', name: 'Shiro', jp: '白', good: '4% faster, 20% more Boost power', bad: 'Takes 45% more damage', ...box,
    paints: [...plain(['White', 0.95, 0.94, 0.9], ['Red', 0.78, 0.09, 0.1], ['Yellow', 0.96, 0.78, 0.12], ['Silver', 0.66, 0.69, 0.74], ['Black', 0.08, 0.09, 0.13], ['Blue', 0.16, 0.34, 0.66]),
      art('Ghost', 'ghost', [0.84, 0.88, 0.95]), art('Night circuit', 'circuit', [0.07, 0.08, 0.16])] },
];
/** Paints are written as you'd mix them on screen; the painter wants light. */
export const asLight = (c: Rgb): Rgb => c.map((v) => Math.pow(v, 2.2)) as Rgb;
export const carById = (id: string): GarageCar => CARS.find((c) => c.id === id) ?? CARS[0]!;
/** Skin `n` of a car, or its first. */
export const skinOf = (car: string, n: number | undefined): Skin => { const p = carById(car).paints; return p[n ?? 0] ?? p[0]!; };
/** What makes a car look the way skin `n` does, for makeCar(). */
export const wears = (car: string, n: number | undefined): { id: string; paint: Rgb; paint2?: Rgb; rims?: Rgb; livery?: string } => { const k = skinOf(car, n); return { id: carById(car).id, paint: asLight(k.rgb), ...(k.paint2 && { paint2: asLight(k.paint2) }), ...(k.rims && { rims: k.rims }), ...(k.livery && { livery: k.livery }) }; };

/** How each car differs, on the same scale as a part. Keep `good` and `bad` above in step. */
export const CAR_STATS: Record<string, { stats?: Record<string, number>; mods?: Record<string, number>; perks?: Record<string, number> }> = {
  hachi: {},
  hako: { stats: { top: 0.98, accel: 1.05, grip: 1.03, mass: 1.12, loose: 0.45 }, mods: { nearReach: 0.3, jolt: 0.6 } },
  kitsune: { stats: { top: 1.03, grip: 1.02, mass: 1.08, loose: 1.7 }, mods: { draftPower: 1.3 } },
  raijin: { stats: { bodyMax: 1.4, accel: 1.1, top: 1.02, grip: 1.05, mass: 1.4, loose: 0.35, brake: 0.95 } },
  suisei: { stats: { grip: 1.04, fragile: 1.3, mass: 0.86, loose: 1.25 }, mods: { boostPower: 1.15 } },
  tsubame: { stats: { top: 0.97, mass: 0.95, loose: 1.5 }, mods: { slideNerve: 1.4, slideScrub: 0.7 } },
  tatsu: { stats: { top: 1.07, accel: 0.92, mass: 1.2, loose: 0.8 } },
  arashi: { stats: { top: 0.97, accel: 1.1, mass: 1.05, loose: 0.55 }, mods: { rainGrip: 1 } },
  oni: { stats: { brake: 0.92, mass: 1.05, loose: 1.1 }, mods: { theirDrain: 1.35 } },
  mame: { stats: { grip: 1.03, accel: 1.05, bodyMax: 0.75, mass: 0.74, loose: 1.1 } },
  tento: { stats: { bodyMax: 0.8, mass: 0.7, loose: 0.9 }, mods: { nearNerve: 1.6 } },
  kaku: { stats: { top: 0.98, mass: 1.1, loose: 0.8 }, perks: { cash: 1.35 } },
  oukan: { stats: { accel: 0.97, mass: 1.2, loose: 0.5 }, mods: { yourDrain: 0.7 } },
  shiro: { stats: { top: 1.04, fragile: 1.45, mass: 0.9, loose: 0.9 }, mods: { boostPower: 1.2 } },
};
/** Hands over any key you've just earned. Returns the new ones. */
export function unlock(s: Save): GarageCar[] { const got = CARS.filter((c) => !s.cars.includes(c.id) && c.earned(s)); s.cars.push(...got.map((c) => c.id)); return got; }
