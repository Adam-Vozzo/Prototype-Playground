import type { Rgb } from '../core/types';

const KEY = 'midnight-wash', VERSION = 1;

export interface Settings { music: number; sound: number; shake: boolean; units: 'kmh' | 'mph'; steer: number; auto: boolean }
export interface MetRival { met: number; beaten: number; lost: number }
/** A finished night, for the book. */
export interface NightLog { seed: number; km: number; legs: number; minutes: number; dawn: boolean; car: string; beaten: string[]; near: number; how: 'dawn' | 'wrecked' | 'boss'; by?: string }
export interface Save {
  v: number; nights: number; /** Put on by the tow truck driver, one a wreck. */ welds: number; dawns: number; delivered: number; km: number; nearBest: number;
  car: string; paint: Record<string, number>; glove: string;
  cars: string[]; found: string[]; met: Record<string, MetRival>; best: NightLog[]; taught: string[];
  set: Settings;
}

const fresh = (): Save => ({
  v: VERSION, nights: 0, welds: 0, dawns: 0, delivered: 0, km: 0, nearBest: 0, car: 'hachi', paint: {}, glove: '', cars: ['hachi'], found: [], met: {}, best: [], taught: [],
  set: { music: 0.7, sound: 0.8, shake: true, units: 'kmh', steer: 1, auto: false },
});

const num = (v: unknown, or: number, lo = 0, hi = 1e9): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const strings = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Whatever is in storage, made safe: missing, old, half-written or edited by hand. */
export function tidy(raw: unknown): Save {
  const a = fresh(), r = obj(raw), set = obj(r.set);
  a.nights = num(r.nights, 0); a.welds = Math.floor(num(r.welds, 0, 0, 4)); a.dawns = num(r.dawns, 0); a.delivered = num(r.delivered, 0); a.km = num(r.km, 0); a.nearBest = num(r.nearBest, 0);
  a.cars = [...new Set(['hachi', ...strings(r.cars)])].filter((c) => CARS.some((x) => x.id === c));
  a.car = typeof r.car === 'string' && a.cars.includes(r.car) ? r.car : 'hachi';
  a.glove = typeof r.glove === 'string' ? r.glove : '';
  a.found = strings(r.found); a.taught = strings(r.taught);
  for (const [k, v] of Object.entries(obj(r.paint))) a.paint[k] = Math.floor(num(v, 0, 0, 5));
  for (const [k, v] of Object.entries(obj(r.met))) { const m = obj(v); a.met[k] = { met: num(m.met, 0), beaten: num(m.beaten, 0), lost: num(m.lost, 0) }; }
  if (Array.isArray(r.best)) a.best = r.best.map(obj).filter((b) => typeof b.km === 'number').slice(0, 8).map((b) => ({
    seed: num(b.seed, 1), km: num(b.km, 0), legs: num(b.legs, 1, 0, 13), minutes: num(b.minutes, 0), dawn: b.dawn === true, car: typeof b.car === 'string' ? b.car : 'hachi',
    beaten: strings(b.beaten), near: num(b.near, 0), how: b.how === 'dawn' || b.how === 'boss' ? b.how : 'wrecked', ...(typeof b.by === 'string' && { by: b.by }),
  }));
  a.set = { music: num(set.music, 0.7, 0, 1), sound: num(set.sound, 0.8, 0, 1), shake: set.shake !== false, units: set.units === 'mph' ? 'mph' : 'kmh', steer: num(set.steer, 1, 0.6, 1.6), auto: set.auto === true };
  return a;
}
export function load(): Save { try { return tidy(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return fresh(); } }
export function store(s: Save): void { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window: the night still happens */ } }

/** A night put down at a fork. Kept apart from the book: it's thrown away the moment the night ends. */
export function stashed(): unknown { try { return JSON.parse(localStorage.getItem(`${KEY}-tonight`) ?? 'null'); } catch { return null; } }
export function stash(k: unknown): void { try { if (k) localStorage.setItem(`${KEY}-tonight`, JSON.stringify(k)); else localStorage.removeItem(`${KEY}-tonight`); } catch { /* the night still happens */ } }

/** What's gone wrong since: small, so it can be written often. */
export function stashedWorn(): unknown { try { return JSON.parse(localStorage.getItem(`${KEY}-worn`) ?? 'null'); } catch { return null; } }
export function stashWorn(w: string): void { try { if (w) localStorage.setItem(`${KEY}-worn`, w); else localStorage.removeItem(`${KEY}-worn`); } catch { /* the night still happens */ } }

// ───────── the garage ─────────

export interface GarageCar {
  id: string; name: string; jp: string; line: string;
  /** What it's like to drive, in numbers a person can use. */ trait: string;
  /** What you did, or have to do, to get the key. */ deed: string;
  earned(s: Save): boolean;
  paints: { name: string; rgb: Rgb }[];
}
const has = (s: Save, id: string): boolean => (s.met[id]?.beaten ?? 0) > 0;
export const CARS: GarageCar[] = [
  { id: 'hachi', name: 'Hachi', jp: '八', line: 'Boxy, light, honest. Came with a pager in the glovebox.', trait: 'Does everything, slides when asked', deed: 'Yours from the start', earned: () => true,
    paints: [{ name: 'Rice paper', rgb: [0.93, 0.9, 0.82] }, { name: 'Persimmon', rgb: [0.86, 0.34, 0.14] }, { name: 'Pine', rgb: [0.16, 0.36, 0.3] }, { name: 'Ink', rgb: [0.12, 0.14, 0.24] }, { name: 'Bus-stop blue', rgb: [0.24, 0.5, 0.72] }, { name: 'Plum', rgb: [0.48, 0.18, 0.32] }] },
  { id: 'hako', name: 'Hako', jp: '箱', line: 'A delivery van with ideas. Fits through gaps that aren’t there.', trait: 'Sits flat, hates sliding. Near misses count 30 cm further out, cargo rides soft. 2% slower flat out', deed: 'Deliver three things in one piece', earned: (s) => s.delivered >= 3,
    paints: [{ name: 'Clinic white', rgb: [0.88, 0.92, 0.88] }, { name: 'Melon soda', rgb: [0.34, 0.74, 0.5] }, { name: 'Egg', rgb: [0.95, 0.78, 0.34] }, { name: 'Harbour', rgb: [0.24, 0.46, 0.6] }, { name: 'Sakura', rgb: [0.93, 0.66, 0.7] }, { name: 'Tin', rgb: [0.55, 0.6, 0.66] }] },
  { id: 'kitsune', name: 'Kitsune', jp: '狐', line: 'All nose. Loves a straight, and somebody to follow.', trait: 'The tail steps out if you so much as lift. Slipstreams pull 30% harder, 3% faster flat out', deed: 'Beat both of the Kujo twins', earned: (s) => has(s, 'rin') && has(s, 'ran'),
    paints: [{ name: 'Fox red', rgb: [0.76, 0.17, 0.15] }, { name: 'Bone', rgb: [0.93, 0.91, 0.86] }, { name: 'Wisteria', rgb: [0.46, 0.34, 0.6] }, { name: 'Mustard', rgb: [0.86, 0.62, 0.16] }, { name: 'Deep water', rgb: [0.1, 0.24, 0.36] }, { name: 'Moss', rgb: [0.38, 0.44, 0.24] }] },
  { id: 'raijin', name: 'Raijin', jp: '雷神', line: 'Four round lamps and no manners. Built like a sideboard.', trait: '40% more body, pulls 10% harder. Heavy: slowest to turn and stop', deed: 'Beat Madam Kuroda', earned: (s) => has(s, 'kuroda'),
    paints: [{ name: 'Last fare', rgb: [0.1, 0.11, 0.17] }, { name: 'Storm', rgb: [0.4, 0.47, 0.56] }, { name: 'Rust', rgb: [0.62, 0.28, 0.16] }, { name: 'Tea', rgb: [0.72, 0.62, 0.42] }, { name: 'Bottle', rgb: [0.1, 0.32, 0.26] }, { name: 'Snow', rgb: [0.92, 0.93, 0.95] }] },
  { id: 'suisei', name: 'Suisei', jp: '彗星', line: 'Low, wide and in a hurry. He left the keys on the wall.', trait: 'Turns the moment you think it. 4% more grip, boost pushes 15% harder. Takes 30% more damage', deed: 'See the sun come up', earned: (s) => s.dawns > 0,
    paints: [{ name: 'Milk', rgb: [0.95, 0.94, 0.9] }, { name: 'Sunrise', rgb: [0.95, 0.56, 0.4] }, { name: 'Rain blue', rgb: [0.2, 0.36, 0.56] }, { name: 'Gold leaf', rgb: [0.84, 0.66, 0.3] }, { name: 'Charcoal', rgb: [0.17, 0.2, 0.22] }, { name: 'Azalea', rgb: [0.8, 0.24, 0.42] }] },
];
/** Paints are written as you'd mix them on screen; the painter wants light. */
export const asLight = (c: Rgb): Rgb => c.map((v) => Math.pow(v, 2.2)) as Rgb;
/** The best grade of part you can start a night with. Being sent home by Yagi, or by Shirakawa, makes room for a better one. */
export const gloveGrade = (s: Save): number => 1 + ['yagi', 'shirakawa'].filter((id) => (s.met[id]?.lost ?? 0) > 0).length;
export const carById = (id: string): GarageCar => CARS.find((c) => c.id === id) ?? CARS[0]!;
/** How each car differs, on the same scale as a part. */
export const CAR_STATS: Record<string, { stats?: Record<string, number>; mods?: Record<string, number> }> = {
  hachi: {},
  hako: { stats: { top: 0.98, accel: 1.05, grip: 1.03, mass: 1.12, loose: 0.45 }, mods: { nearReach: 0.3, jolt: 0.6 } },
  kitsune: { stats: { top: 1.03, grip: 1.02, mass: 1.08, loose: 1.7 }, mods: { draftPower: 1.3 } },
  raijin: { stats: { bodyMax: 1.4, accel: 1.1, top: 1.02, grip: 1.05, mass: 1.4, loose: 0.35, brake: 0.95 } },
  suisei: { stats: { grip: 1.04, fragile: 1.3, mass: 0.86, loose: 1.25 }, mods: { boostPower: 1.15 } },
};
/** Hands over any key you've just earned. Returns the new ones. */
export function unlock(s: Save): GarageCar[] { const got = CARS.filter((c) => !s.cars.includes(c.id) && c.earned(s)); s.cars.push(...got.map((c) => c.id)); return got; }
