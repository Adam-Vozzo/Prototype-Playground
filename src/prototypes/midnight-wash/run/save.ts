import type { Rgb } from '../core/types';
import { type Part, PARTS } from './parts';
import { levels, type Ups } from './upgrades';

const KEY = 'midnight-wash', VERSION = 1;

export interface Settings { music: number; sound: number; shake: boolean; units: 'kmh' | 'mph'; steer: number; auto: boolean }
export interface MetRival { met: number; beaten: number; lost: number }
/** A finished night, for the book. */
export interface NightLog { seed: number; km: number; legs: number; minutes: number; dawn: boolean; car: string; beaten: string[]; near: number; how: 'dawn' | 'wrecked' | 'boss'; by?: string }
export interface Save {
  v: number; nights: number; /** Earned every night, spent in the garage, and what on (run/upgrades.ts). */ points: number; ups: Ups; dawns: number; delivered: number; km: number; nearBest: number;
  car: string; paint: Record<string, number>; glove: string;
  cars: string[]; found: string[]; met: Record<string, MetRival>; best: NightLog[]; taught: string[];
  set: Settings;
}

const fresh = (): Save => ({
  v: VERSION, nights: 0, points: 0, ups: {}, dawns: 0, delivered: 0, km: 0, nearBest: 0, car: 'hachi', paint: {}, glove: '', cars: ['hachi'], found: [], met: {}, best: [], taught: [],
  set: { music: 0.7, sound: 0.8, shake: true, units: 'kmh', steer: 1, auto: false },
});

const num = (v: unknown, or: number, lo = 0, hi = 1e9): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const strings = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Whatever is in storage, made safe: missing, old, half-written or edited by hand. */
export function tidy(raw: unknown): Save {
  const a = fresh(), r = obj(raw), set = obj(r.set);
  a.nights = num(r.nights, 0); a.dawns = num(r.dawns, 0); a.delivered = num(r.delivered, 0); a.km = num(r.km, 0); a.nearBest = num(r.nearBest, 0);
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
  // From before there were points: what you'd been given stays, and the nights you drove are paid for.
  if (r.ups !== undefined) { a.points = Math.floor(num(r.points, 0)); a.ups = levels(r.ups); }
  else if (a.nights) { const lost = (id: string): boolean => (a.met[id]?.lost ?? 0) > 0; a.points = Math.min(400, a.nights * 20 + a.dawns * 60); a.ups = levels({ body: r.welds, part: a.found.length ? 1 + Number(lost('yagi')) + Number(lost('shirakawa')) : 0 }); }
  a.set = { music: num(set.music, 0.7, 0, 1), sound: num(set.sound, 0.8, 0, 1), shake: set.shake !== false, units: set.units === 'mph' ? 'mph' : 'kmh', steer: num(set.steer, 1, 0.6, 1.6), auto: set.auto === true };
  return a;
}
/** What this tab last read or wrote, to tell when another one has written since. */
let mine: string | null = null;
export function load(): Save { try { return tidy(JSON.parse((mine = localStorage.getItem(KEY)) ?? 'null')); } catch { return fresh(); } }
export function store(s: Save): void { try { const w = JSON.stringify(s); localStorage.setItem(KEY, w); mine = w; } catch { /* private window: the night still happens */ } }
/** Brings `s` up to date if the game's open in another tab too and that one has saved since. True if it had. */
export function catchUp(s: Save): boolean {
  try { const w = localStorage.getItem(KEY); if (!w || w === mine) return false; const { set, ...rest } = tidy(JSON.parse(w)); mine = w; Object.assign(s, rest); Object.assign(s.set, set); return true; } catch { return false; }
}

/** A night put down at a fork. Kept apart from the book: it's thrown away the moment the night ends. */
/** Whether anything saved here will still be there tomorrow. Some browsers keep nothing, and a phone can be full. */
export function keeps(): boolean { try { const k = `${KEY}-try`; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch { return false; } }
export function stashed(): unknown { try { return JSON.parse((night = localStorage.getItem(`${KEY}-tonight`)) ?? 'null'); } catch { return null; } }
export function stash(k: unknown): void { try { const w = k ? JSON.stringify(k) : null; if (w) localStorage.setItem(`${KEY}-tonight`, w); else localStorage.removeItem(`${KEY}-tonight`); night = w; } catch { /* the night still happens */ } }
let night: string | null = null;
/** Another tab has put a night down, or finished it. */
export function moved(): boolean { try { return localStorage.getItem(`${KEY}-tonight`) !== night; } catch { return false; } }

/** What's gone wrong since: small, so it can be written often. */
export function stashedWorn(): unknown { try { return JSON.parse(localStorage.getItem(`${KEY}-worn`) ?? 'null'); } catch { return null; } }
export function stashWorn(w: string): void { try { if (w) localStorage.setItem(`${KEY}-worn`, w); else localStorage.removeItem(`${KEY}-worn`); } catch { /* the night still happens */ } }

// ───────── the garage ─────────

export interface GarageCar {
  id: string; name: string; jp: string;
  /** What it's like to drive, in numbers a person can use. */ trait: string;
  /** What you did, or have to do, to get the key. */ deed: string;
  earned(s: Save): boolean;
  paints: { name: string; rgb: Rgb }[];
}
const has = (s: Save, id: string): boolean => (s.met[id]?.beaten ?? 0) > 0;
export const CARS: GarageCar[] = [
  { id: 'hachi', name: 'Hachi', jp: '八', trait: 'All-rounder', deed: 'Yours from the start', earned: () => true,
    paints: [{ name: 'White', rgb: [0.93, 0.9, 0.82] }, { name: 'Orange', rgb: [0.86, 0.34, 0.14] }, { name: 'Green', rgb: [0.16, 0.36, 0.3] }, { name: 'Navy', rgb: [0.12, 0.14, 0.24] }, { name: 'Blue', rgb: [0.24, 0.5, 0.72] }, { name: 'Purple', rgb: [0.48, 0.18, 0.32] }] },
  { id: 'hako', name: 'Hako', jp: '箱', trait: 'Near misses count from 30 cm further. Hard to slide', deed: 'Make 3 deliveries with little damage', earned: (s) => s.delivered >= 3,
    paints: [{ name: 'White', rgb: [0.88, 0.92, 0.88] }, { name: 'Mint', rgb: [0.34, 0.74, 0.5] }, { name: 'Yellow', rgb: [0.95, 0.78, 0.34] }, { name: 'Blue', rgb: [0.24, 0.46, 0.6] }, { name: 'Pink', rgb: [0.93, 0.66, 0.7] }, { name: 'Grey', rgb: [0.55, 0.6, 0.66] }] },
  { id: 'kitsune', name: 'Kitsune', jp: '狐', trait: '30% more pull in slipstreams. Slides very easily', deed: 'Beat these two rivals', earned: (s) => has(s, 'rin') && has(s, 'ran'),
    paints: [{ name: 'Red', rgb: [0.76, 0.17, 0.15] }, { name: 'Cream', rgb: [0.93, 0.91, 0.86] }, { name: 'Purple', rgb: [0.46, 0.34, 0.6] }, { name: 'Mustard', rgb: [0.86, 0.62, 0.16] }, { name: 'Navy', rgb: [0.1, 0.24, 0.36] }, { name: 'Olive', rgb: [0.38, 0.44, 0.24] }] },
  { id: 'raijin', name: 'Raijin', jp: '雷神', trait: '40% tougher, 10% more acceleration. Turns slowly', deed: 'Beat the first boss', earned: (s) => has(s, 'kuroda'),
    paints: [{ name: 'Black', rgb: [0.1, 0.11, 0.17] }, { name: 'Slate', rgb: [0.4, 0.47, 0.56] }, { name: 'Brown', rgb: [0.62, 0.28, 0.16] }, { name: 'Tan', rgb: [0.72, 0.62, 0.42] }, { name: 'Green', rgb: [0.1, 0.32, 0.26] }, { name: 'White', rgb: [0.92, 0.93, 0.95] }] },
  { id: 'suisei', name: 'Suisei', jp: '彗星', trait: '4% more grip, 15% more Boost power. Takes 30% more damage', deed: 'Drive until sunrise once', earned: (s) => s.dawns > 0,
    paints: [{ name: 'White', rgb: [0.95, 0.94, 0.9] }, { name: 'Peach', rgb: [0.95, 0.56, 0.4] }, { name: 'Blue', rgb: [0.2, 0.36, 0.56] }, { name: 'Gold', rgb: [0.84, 0.66, 0.3] }, { name: 'Grey', rgb: [0.17, 0.2, 0.22] }, { name: 'Pink', rgb: [0.8, 0.24, 0.42] }] },
];
/** Paints are written as you'd mix them on screen; the painter wants light. */
export const asLight = (c: Rgb): Rgb => c.map((v) => Math.pow(v, 2.2)) as Rgb;
/** One of each grade that's always in the box, so a level in the garage is never a level for nothing. */
const BOX = ['dice', 'whistle', 'soft'];
/** The parts you can start a night with: the ones you've had before, up to the grade you've bought. Best first. */
export const starters = (s: Save): Part[] => PARTS.filter((p) => p.tier <= gloveGrade(s) && (s.found.includes(p.id) || BOX.includes(p.id))).sort((a, b) => b.tier - a.tier);
/** The best grade of part you can start a night with: none, until you've bought it. */
export const gloveGrade = (s: Save): number => s.ups.part ?? 0;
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
