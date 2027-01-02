import type { Rgb } from '../core/types';
import { type Rival, rivalById } from './rivals';
import type { Save } from './save';

/** Every car you can own, what it's like, and what it can wear. Their bodies are in cars/looks.ts (STYLES), their graphics in cars/liveries.ts. */
export interface Skin {
  name: string; rgb: Rgb;
  /** Graphics painted over the colour (cars/liveries.ts), and the charms they cost. Plain colours have neither and are free. */ livery?: string; charms?: number;
  /** The lower half, if it's two-tone, and the wheels, when they aren't the car's own. */ paint2?: Rgb; rims?: Rgb;
  /** Whose it is: yours once you've beaten them often enough (run/charms.ts). */ rival?: string;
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
/** What a rival races in, on a car of your own. */
const theirs = (name: string, rival: string): Skin => { const { livery, paint: rgb, paint2, rims } = rivalById(rival); return { name, rgb, rival, ...(livery && { livery }), ...(paint2 && { paint2 }), ...(rims && { rims }) }; };
const has = (s: Save, id: string): boolean => (s.met[id]?.beaten ?? 0) > 0;
const WHITE: Rgb = [0.94, 0.93, 0.9], BLACK: Rgb = [0.09, 0.1, 0.15], GOLD: Rgb = [0.62, 0.4, 0.16];
const box = { box: true as const, deed: 'In the mystery box', earned: () => false };

export const CARS: GarageCar[] = [
  // Earned on the road.
  { id: 'hachi', name: 'Hachi', jp: '八', good: 'All-rounder', deed: 'Yours from the start', earned: () => true,
    paints: [...plain(['White', 0.93, 0.9, 0.82], ['Orange', 0.86, 0.34, 0.14], ['Green', 0.16, 0.36, 0.3], ['Navy', 0.12, 0.14, 0.24], ['Blue', 0.24, 0.5, 0.72], ['Purple', 0.48, 0.18, 0.32]),
      art('Tofu shop', 'tofu', WHITE, { paint2: BLACK }), art('Cherry blossom', 'sakura', [0.95, 0.76, 0.8], { paint2: [0.66, 0.26, 0.42] }), art('Flames', 'flames', BLACK, { rims: GOLD }),
      theirs('Oil can', 'morita'), theirs('Comet', 'hoshino'), theirs('Mountain king', 'yagi')] },
  { id: 'hako', name: 'Hako', jp: '箱', good: 'Near misses count from 30 cm further', bad: 'Hard to slide', deed: 'Make 3 deliveries with little damage', earned: (s) => s.delivered >= 3,
    paints: [...plain(['White', 0.88, 0.92, 0.88], ['Mint', 0.34, 0.74, 0.5], ['Yellow', 0.95, 0.78, 0.34], ['Blue', 0.24, 0.46, 0.6], ['Pink', 0.93, 0.66, 0.7], ['Grey', 0.55, 0.6, 0.66]),
      art('Cat courier', 'cat', [0.95, 0.84, 0.56]), art('Idol van', 'itasha', [0.95, 0.72, 0.82]),
      theirs('Noodle run', 'aoi'), theirs('Ocean blue', 'nami')] },
  { id: 'kitsune', name: 'Kitsune', jp: '狐', good: '30% more pull in slipstreams', bad: 'Slides very easily', deed: 'Beat these two rivals', earned: (s) => has(s, 'rin') && has(s, 'ran'),
    paints: [...plain(['Red', 0.76, 0.17, 0.15], ['Cream', 0.93, 0.91, 0.86], ['Purple', 0.46, 0.34, 0.6], ['Mustard', 0.86, 0.62, 0.16], ['Navy', 0.1, 0.24, 0.36], ['Olive', 0.38, 0.44, 0.24]),
      art('Fox', 'fox', [0.9, 0.42, 0.13]), art('Works team', 'works', [0.8, 0.13, 0.09]), art('Midnight blue', 'devil', [0.06, 0.12, 0.34]),
      theirs('East coast', 'rin'), theirs('West coast', 'ran'), theirs('Jade dragon', 'baku')] },
  { id: 'raijin', name: 'Raijin', jp: '雷神', good: '40% tougher, 10% more acceleration', bad: 'Turns slowly', deed: 'Beat the first boss', earned: (s) => has(s, 'kuroda'),
    paints: [...plain(['Black', 0.1, 0.11, 0.17], ['Slate', 0.4, 0.47, 0.56], ['Brown', 0.62, 0.28, 0.16], ['Tan', 0.72, 0.62, 0.42], ['Green', 0.1, 0.32, 0.26], ['White', 0.92, 0.93, 0.95]),
      art('Thunder god', 'thunder', [0.16, 0.14, 0.34], { rims: GOLD }), art('Touring car', 'touring', [0.11, 0.25, 0.75], { rims: [0.8, 0.8, 0.78] }), art('Blue streaks', 'streaks', [0.72, 0.75, 0.79], { rims: [0.7, 0.72, 0.76] }),
      theirs('Street hound', 'tetsu')] },
  { id: 'suisei', name: 'Suisei', jp: '彗星', good: '4% more grip, 15% more Boost power', bad: 'Takes 30% more damage', deed: 'Drive until sunrise once', earned: (s) => s.dawns > 0,
    paints: [...plain(['White', 0.95, 0.94, 0.9], ['Peach', 0.95, 0.56, 0.4], ['Blue', 0.2, 0.36, 0.56], ['Gold', 0.84, 0.66, 0.3], ['Grey', 0.17, 0.2, 0.22], ['Pink', 0.8, 0.24, 0.42]),
      art('Great wave', 'wave', [0.9, 0.88, 0.78]), art('Idol car', 'itasha', [0.56, 0.78, 0.94]), art('Redline', 'tribal', [0.78, 0.09, 0.07]),
      theirs('Squall', 'amamiya'), theirs('Masterpiece', 'koto')] },
  // Out of the mystery box.
  { id: 'tsubame', name: 'Tsubame', jp: '燕', good: '40% more Boost from slides, which cost less speed', bad: '3% slower', ...box,
    paints: [...plain(['Silver', 0.66, 0.7, 0.76], ['Lime', 0.62, 0.76, 0.2], ['Red', 0.72, 0.13, 0.12], ['Navy', 0.11, 0.17, 0.36], ['Yellow', 0.93, 0.74, 0.16], ['White', 0.94, 0.93, 0.9]),
      art('Drift team', 'drift', [0.13, 0.08, 0.24]), art('Cherry blossom', 'sakura', [0.3, 0.2, 0.42]), art('Tokyo nights', 'nights', [0.16, 0.36, 0.66])] },
  { id: 'tatsu', name: 'Tatsu', jp: '竜', good: '7% faster flat out', bad: '8% less acceleration', ...box,
    paints: [...plain(['Orange', 0.93, 0.42, 0.09], ['White', 0.94, 0.93, 0.9], ['Red', 0.74, 0.1, 0.1], ['Black', 0.09, 0.1, 0.15], ['Teal', 0.12, 0.42, 0.46], ['Silver', 0.68, 0.7, 0.74]),
      art('Dragon', 'dragon', [0.08, 0.17, 0.24], { rims: GOLD }), art('Flames', 'flames', [0.94, 0.72, 0.14]), art('Quarter mile', 'mural', [0.93, 0.42, 0.09])] },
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
      art('Taxi', 'taxi', [0.95, 0.72, 0.1]), art('Street racer', 'kaido', [0.5, 0.2, 0.62], { rims: GOLD }),
      theirs('Yellow hornet', 'ogawa')] },
  { id: 'oukan', name: 'Oukan', jp: '王冠', good: 'You tire 30% slower in races', bad: '3% less acceleration', ...box,
    paints: [...plain(['Black', 0.09, 0.1, 0.14], ['Pearl', 0.93, 0.92, 0.9], ['Silver', 0.6, 0.63, 0.68], ['Wine', 0.34, 0.07, 0.12], ['Navy', 0.1, 0.14, 0.3], ['Bronze', 0.5, 0.36, 0.22]),
      art('Gold crest', 'crest', [0.08, 0.08, 0.11], { rims: GOLD }), art('Koi', 'koi', [0.09, 0.12, 0.2]),
      theirs('Pinstripe', 'kuroda')] },
  { id: 'shiro', name: 'Shiro', jp: '白', good: '4% faster, 20% more Boost power', bad: 'Takes 45% more damage', ...box,
    paints: [...plain(['White', 0.95, 0.94, 0.9], ['Red', 0.78, 0.09, 0.1], ['Yellow', 0.96, 0.78, 0.12], ['Silver', 0.66, 0.69, 0.74], ['Black', 0.08, 0.09, 0.13], ['Blue', 0.16, 0.34, 0.66]),
      art('Ghost', 'ghost', [0.84, 0.88, 0.95]), art('Night circuit', 'circuit', [0.07, 0.08, 0.16]),
      theirs('Wanted', 'shirakawa')] },
  { id: 'nagare', name: 'Nagare', jp: '流', good: '1 second of free Boost after a clean slide', bad: '15% less tough', ...box,
    paints: [...plain(['Orange', 0.93, 0.4, 0.06], ['Black', 0.08, 0.08, 0.12], ['Gunmetal', 0.3, 0.33, 0.38], ['Red', 0.68, 0.08, 0.1], ['White', 0.94, 0.93, 0.9], ['Teal', 0.1, 0.44, 0.46]),
      art('After dark', 'swoop', [0.93, 0.4, 0.06], { rims: BLACK }), art('Neon', 'circuit', [0.1, 0.07, 0.2])] },
  { id: 'kage', name: 'Kage', jp: '影', good: 'Your slides wear rivals down', bad: 'Takes 15% more damage', ...box,
    paints: [...plain(['Graphite', 0.2, 0.2, 0.25], ['Black', 0.07, 0.07, 0.11], ['Purple', 0.34, 0.2, 0.46], ['Silver', 0.7, 0.72, 0.75], ['Red', 0.66, 0.1, 0.1], ['Bronze', 0.56, 0.36, 0.2]),
      art('Drift king', 'blade', [0.36, 0.38, 0.43], { rims: [0.5, 0.36, 0.2] }), art('Drift team', 'drift', [0.2, 0.5, 0.62])] },
  { id: 'akuma', name: 'Akuma', jp: '悪魔', good: 'Up to 20% more acceleration as the engine heats up', bad: 'Cools 12% slower', ...box,
    paints: [...plain(['Red', 0.72, 0.09, 0.08], ['White', 0.94, 0.93, 0.9], ['Blue', 0.12, 0.26, 0.56], ['Yellow', 0.94, 0.74, 0.14], ['Black', 0.08, 0.09, 0.13], ['Grey', 0.44, 0.47, 0.51]),
      art('Black slash', 'slash', [0.72, 0.09, 0.08]), art('Rally team', 'rally', [0.92, 0.92, 0.9]), art('Undercover', 'lime', [0.72, 0.82, 0.14])] },
  { id: 'kujira', name: 'Kujira', jp: '鯨', good: '25% tougher, and barges cars aside', bad: '4% less grip', ...box,
    paints: [...plain(['Green', 0.11, 0.28, 0.17], ['Black', 0.08, 0.08, 0.11], ['Blue', 0.12, 0.22, 0.44], ['Red', 0.68, 0.1, 0.08], ['Cream', 0.9, 0.85, 0.7], ['Gold', 0.72, 0.5, 0.16]),
      art('Twin stripes', 'stripes', [0.11, 0.28, 0.17]), art('Great wave', 'wave', [0.14, 0.26, 0.42])] },
  { id: 'kirin', name: 'Kirin', jp: '麒麟', good: 'Near-miss streaks last 60% longer', bad: '4% less acceleration', ...box,
    paints: [...plain(['Blue', 0.12, 0.34, 0.62], ['White', 0.94, 0.93, 0.9], ['Lime', 0.6, 0.72, 0.2], ['Black', 0.09, 0.1, 0.14], ['Maroon', 0.44, 0.09, 0.14], ['Peach', 0.94, 0.62, 0.46]),
      art('Mountain pass', 'pass', [0.12, 0.34, 0.62]), art('Idol car', 'itasha', [0.72, 0.66, 0.92]), art('Borrowed', 'borrowed', [0.5, 0.78, 0.1])] },
  { id: 'hayate', name: 'Hayate', jp: '疾風', good: 'Every shift up adds Boost', bad: '2% slower flat out', ...box,
    paints: [...plain(['Red', 0.78, 0.12, 0.09], ['White', 0.95, 0.94, 0.9], ['Yellow', 0.95, 0.78, 0.14], ['Teal', 0.1, 0.42, 0.4], ['Black', 0.09, 0.1, 0.14], ['Silver', 0.66, 0.7, 0.73]),
      art('Loop runner', 'loop', [0.95, 0.94, 0.9]), art('Flames', 'flames', [0.1, 0.1, 0.15])] },
  { id: 'hien', name: 'Hien', jp: '飛燕', good: '12% more grip when braking, 5% more at top speed', bad: '10% less tough', ...box,
    paints: [...plain(['White', 0.95, 0.94, 0.9], ['Red', 0.74, 0.12, 0.1], ['Navy', 0.1, 0.15, 0.32], ['Yellow', 0.95, 0.77, 0.16], ['Sand', 0.78, 0.7, 0.52], ['Black', 0.09, 0.09, 0.13]),
      art('Patrol', 'patrol', [0.94, 0.93, 0.9], { paint2: BLACK }), art('Ramune', 'ramune', [0.56, 0.84, 0.88])] },
  { id: 'yoake', name: 'Yoake', jp: '夜明', good: '4% faster, 6% more grip at top speed', bad: 'Takes 60% more damage', ...box,
    paints: [...plain(['White', 0.95, 0.94, 0.9], ['Orange', 0.92, 0.38, 0.1], ['Green', 0.08, 0.38, 0.24], ['Blue', 0.14, 0.32, 0.64], ['Black', 0.08, 0.09, 0.13], ['Silver', 0.68, 0.71, 0.75]),
      art('Dawn winner', 'argyle', [0.92, 0.38, 0.1]), art('Night circuit', 'circuit', [0.07, 0.08, 0.16])] },
  { id: 'kurotori', name: 'Kurotori', jp: '黒鳥', good: '30% stronger Boost when you’re behind', bad: '15% weaker brakes', ...box,
    paints: [...plain(['Black', 0.07, 0.07, 0.11], ['Silver', 0.7, 0.72, 0.75], ['Yellow', 0.95, 0.76, 0.12], ['Red', 0.72, 0.1, 0.1], ['Green', 0.1, 0.3, 0.22], ['White', 0.94, 0.93, 0.9]),
      art('Feathers', 'feather', [0.07, 0.07, 0.12], { rims: GOLD }), art('Race number', 'number', [0.9, 0.44, 0.12])] },
  { id: 'tsuru', name: 'Tsuru', jp: '鶴', good: 'Slipstreams reach 50% further', bad: '10% weaker brakes', ...box,
    paints: [...plain(['White', 0.94, 0.92, 0.86], ['Red', 0.62, 0.09, 0.1], ['Silver', 0.68, 0.7, 0.72], ['Gold', 0.66, 0.5, 0.24], ['Green', 0.14, 0.32, 0.24], ['Blue', 0.46, 0.64, 0.74]),
      art('Crane', 'crane', [0.94, 0.92, 0.86]), art('Race number', 'number', [0.95, 0.78, 0.2])] },
  { id: 'hoshi', name: 'Hoshi', jp: '星', good: 'Boost refills by itself, slowly', bad: '8% less Boost power', ...box,
    paints: [...plain(['White', 0.95, 0.94, 0.9], ['Red', 0.74, 0.12, 0.1], ['Silver', 0.7, 0.73, 0.77], ['Blue', 0.5, 0.7, 0.84], ['Cream', 0.9, 0.84, 0.66], ['Black', 0.1, 0.1, 0.14]),
      art('Monster patrol', 'squad', [0.72, 0.75, 0.78]), art('Koi', 'koi', WHITE)] },
  { id: 'bakuon', name: 'Bakuon', jp: '爆音', good: 'Cars move over when you flash your lights', bad: '3% slower, and police notice you sooner', ...box,
    paints: [...plain(['Purple', 0.4, 0.14, 0.5], ['White', 0.94, 0.93, 0.9], ['Red', 0.72, 0.08, 0.1], ['Pink', 0.93, 0.5, 0.66], ['Green', 0.16, 0.5, 0.34], ['Gold', 0.8, 0.58, 0.18]),
      art('Gang colours', 'kaido', [0.94, 0.93, 0.9], { rims: GOLD }), art('Flames', 'flames', [0.3, 0.1, 0.42])] },
  { id: 'kuma', name: 'Kuma', jp: '熊', good: 'Shrugs off the first 3 hits on every road', bad: '3% slower', ...box,
    paints: [...plain(['Black', 0.08, 0.08, 0.12], ['Red', 0.72, 0.14, 0.1], ['Sand', 0.78, 0.68, 0.48], ['White', 0.94, 0.93, 0.89], ['Blue', 0.2, 0.42, 0.62], ['Green', 0.26, 0.34, 0.22]),
      art('Sunset stripes', 'retro', [0.08, 0.08, 0.12]), art('Flames', 'flames', [0.1, 0.24, 0.44])] },
  { id: 'daikoku', name: 'Daikoku', jp: '大黒', good: 'Rest areas cost 15% less', bad: '3% slower', ...box,
    paints: [...plain(['White', 0.94, 0.94, 0.91], ['Blue', 0.32, 0.54, 0.7], ['Green', 0.3, 0.46, 0.3], ['Red', 0.74, 0.16, 0.12], ['Yellow', 0.94, 0.76, 0.24], ['Silver', 0.66, 0.69, 0.71]),
      art('Decorated truck', 'deko', [0.14, 0.18, 0.44], { rims: GOLD }), art('Cat courier', 'cat', [0.95, 0.84, 0.56])] },
  { id: 'nezumi', name: 'Nezumi', jp: '鼠', good: 'Near misses pay 3 times as much', bad: '4% slower', ...box,
    paints: [...plain(['Yellow', 0.95, 0.8, 0.26], ['Cream', 0.93, 0.88, 0.74], ['Red', 0.76, 0.14, 0.11], ['Blue', 0.42, 0.64, 0.76], ['Mint', 0.58, 0.8, 0.68], ['White', 0.95, 0.94, 0.9]),
      art('Getaway', 'notes', [0.95, 0.8, 0.26]), art('Ladybird', 'ladybird', [0.82, 0.12, 0.08])] },
  { id: 'momo', name: 'Momo', jp: '桃', good: '2 seconds of free Boost when you pass a rival', bad: '12% less tough', ...box,
    paints: [...plain(['Pink', 0.93, 0.44, 0.62], ['Silver', 0.7, 0.72, 0.76], ['Yellow', 0.95, 0.78, 0.12], ['Blue', 0.14, 0.3, 0.64], ['White', 0.95, 0.94, 0.9], ['Black', 0.09, 0.09, 0.13]),
      art('Comic book', 'pop', [0.94, 0.2, 0.52]), art('Cherry blossom', 'sakura', [0.95, 0.9, 0.9])] },
];
/** Paints are written as you'd mix them on screen; the painter wants light. */
export const asLight = (c: Rgb): Rgb => c.map((v) => Math.pow(v, 2.2)) as Rgb;
export const carById = (id: string): GarageCar => CARS.find((c) => c.id === id) ?? CARS[0]!;
/** Skin `n` of a car, or its first. */
export const skinOf = (car: string, n: number | undefined): Skin => { const p = carById(car).paints; return p[n ?? 0] ?? p[0]!; };
/** What makes a car look the way skin `n` does, for makeCar(). */
export const wears = (car: string, n: number | undefined): { id: string; paint: Rgb; paint2?: Rgb; rims?: Rgb; livery?: string } => { const k = skinOf(car, n); return { id: carById(car).id, paint: asLight(k.rgb), ...(k.paint2 && { paint2: asLight(k.paint2) }), ...(k.rims && { rims: k.rims }), ...(k.livery && { livery: k.livery }) }; };

/** What a rival's own car looks like, for makeCar(). Graphics take the place of the crew's sign on the doors. */
export const racesIn = (r: Rival): { id: string; who: string; paint: Rgb; paint2?: Rgb; rims?: Rgb; livery?: string; crew?: string } => ({ id: r.car, who: r.id, paint: asLight(r.paint), ...(r.paint2 && { paint2: asLight(r.paint2) }), ...(r.rims && { rims: r.rims }), ...(r.livery ? { livery: r.livery } : { crew: r.crew }) });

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
  nagare: { stats: { bodyMax: 0.85, mass: 0.92, loose: 1.6 }, mods: { slideFree: 1 } },
  kage: { stats: { fragile: 1.15, mass: 0.98, loose: 1.5 }, mods: { slideSpirit: 3 } },
  akuma: { stats: { cooling: 0.88, mass: 1.08, loose: 0.6 }, mods: { hotPower: 0.2 } },
  kujira: { stats: { bodyMax: 1.25, grip: 0.96, mass: 1.2, loose: 1 }, mods: { bully: 0.5 } },
  kirin: { stats: { accel: 0.96, mass: 0.92, loose: 1.4 }, mods: { chainTime: 1.6 } },
  hayate: { stats: { top: 0.98, mass: 0.78, loose: 0.6 }, mods: { shiftNerve: 8 } },
  hien: { stats: { bodyMax: 0.9, mass: 0.84, loose: 1.3 }, mods: { brakeGrip: 0.12, fastGrip: 0.05 } },
  yoake: { stats: { top: 1.04, fragile: 1.6, mass: 0.82, loose: 0.7 }, mods: { fastGrip: 0.06 } },
  kurotori: { stats: { brake: 0.85, mass: 1.02, loose: 1.2 }, mods: { behindBoost: 0.3 } },
  tsuru: { stats: { brake: 0.9, mass: 0.96, loose: 1.1 }, mods: { draftReach: 1.5 } },
  hoshi: { stats: { mass: 0.88, loose: 1 }, mods: { nerveDrip: 1, boostPower: 0.92 } },
  bakuon: { stats: { top: 0.97, mass: 1.12, loose: 1.2 }, mods: { flashClears: 0.5, notice: 1.3, flashSpirit: 5 } },
  kuma: { stats: { top: 0.97, mass: 1.15, loose: 0.6 }, mods: { guard: 3 } },
  daikoku: { stats: { top: 0.97, mass: 0.8, loose: 0.7 }, perks: { price: 0.85 } },
  nezumi: { stats: { top: 0.96, mass: 0.6, loose: 0.9 }, perks: { nearCash: 3 } },
  momo: { stats: { bodyMax: 0.88, mass: 0.86, loose: 1.1 }, mods: { passFree: 2 } },
};
/** Hands over any key you've just earned. Returns the new ones. */
export function unlock(s: Save): GarageCar[] { const got = CARS.filter((c) => !s.cars.includes(c.id) && c.earned(s)); s.cars.push(...got.map((c) => c.id)); return got; }
