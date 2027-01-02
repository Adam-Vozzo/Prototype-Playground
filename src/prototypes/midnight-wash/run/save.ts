import { CARS, carById } from './cars';
import { type Part, PARTS } from './parts';
import { levels, spentBefore, type Ups } from './upgrades';

const KEY = 'midnight-wash', VERSION = 2;

export { asLight, CAR_STATS, type GarageCar, CARS, carById, unlock } from './cars';

export interface Settings { music: number; sound: number; shake: boolean; units: 'kmh' | 'mph'; steer: number; auto: boolean }
export interface MetRival { met: number; beaten: number; lost: number }
/** A finished night, for the book. */
export interface NightLog { seed: number; km: number; legs: number; minutes: number; dawn: boolean; car: string; beaten: string[]; near: number; how: 'dawn' | 'wrecked' | 'boss'; by?: string }
export interface Save {
  v: number; nights: number; /** Street cred: earned every night, spent in the garage, what on, and how much went on it (run/upgrades.ts). */ cred: number; ups: Ups; spent: number; /** Omamori, and the graphics they've bought, by car (run/charms.ts). */ charms: number; skins: Record<string, number[]>; dawns: number; delivered: number; km: number; nearBest: number;
  car: string; paint: Record<string, number>; glove: string;
  cars: string[]; found: string[]; met: Record<string, MetRival>; best: NightLog[]; taught: string[];
  set: Settings;
}

const fresh = (): Save => ({
  v: VERSION, nights: 0, cred: 0, ups: {}, spent: 0, charms: 0, skins: {}, dawns: 0, delivered: 0, km: 0, nearBest: 0, car: 'hachi', paint: {}, glove: '', cars: ['hachi'], found: [], met: {}, best: [], taught: [],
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
  for (const [k, v] of Object.entries(obj(r.paint))) a.paint[k] = Math.floor(num(v, 0, 0, 20));
  a.charms = Math.floor(num(r.charms, 0)); a.spent = Math.floor(num(r.spent, 0));
  for (const c of CARS) { const own = obj(r.skins)[c.id]; if (Array.isArray(own)) a.skins[c.id] = [...new Set(own.filter((n): n is number => !!c.paints[n as number]?.charms))]; }
  for (const [k, n] of Object.entries(a.paint)) { const p = carById(k).paints[n]; if (!p || (p.charms && !a.skins[k]?.includes(n))) a.paint[k] = 0; }
  for (const [k, v] of Object.entries(obj(r.met))) { const m = obj(v); a.met[k] = { met: num(m.met, 0), beaten: num(m.beaten, 0), lost: num(m.lost, 0) }; }
  if (Array.isArray(r.best)) a.best = r.best.map(obj).filter((b) => typeof b.km === 'number').slice(0, 8).map((b) => ({
    seed: num(b.seed, 1), km: num(b.km, 0), legs: num(b.legs, 1, 0, 13), minutes: num(b.minutes, 0), dawn: b.dawn === true, car: typeof b.car === 'string' ? b.car : 'hachi',
    beaten: strings(b.beaten), near: num(b.near, 0), how: b.how === 'dawn' || b.how === 'boss' ? b.how : 'wrecked', ...(typeof b.by === 'string' && { by: b.by }),
  }));
  // From before there were points: what you'd been given stays, and the nights you drove are paid for.
  if (r.ups !== undefined) { a.cred = Math.floor(num(r.cred ?? r.points, 0)); a.ups = levels(r.ups); }
  else if (a.nights) { const lost = (id: string): boolean => (a.met[id]?.lost ?? 0) > 0; a.cred = Math.min(400, a.nights * 20 + a.dawns * 60); a.ups = levels({ body: r.welds, part: a.found.length ? 1 + Number(lost('yagi')) + Number(lost('shirakawa')) : 0 }); }
  // From before street cred: levels you have stay and are worth what you paid, not what they cost now. Nights already driven would have found some charms.
  if (num(r.v, 1) < 2) { a.spent = spentBefore(a.ups); if (a.nights) a.charms = Math.min(30, 10 + a.nights + a.dawns * 5); }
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

/** One of each grade that's always in the box, so a level in the garage is never a level for nothing. */
const BOX = ['dice', 'whistle', 'soft'];
/** The parts you can start a night with: the ones you've had before, up to the grade you've bought. Best first. */
export const starters = (s: Save): Part[] => PARTS.filter((p) => p.tier <= gloveGrade(s) && (s.found.includes(p.id) || BOX.includes(p.id))).sort((a, b) => b.tier - a.tier);
/** The best grade of part you can start a night with: none, until you've bought it. */
export const gloveGrade = (s: Save): number => s.ups.part ?? 0;
