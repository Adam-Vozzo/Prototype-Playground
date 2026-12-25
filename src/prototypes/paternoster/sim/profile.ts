/** What survives between runs: kit, grade, solder, coupons, tenants, settings. */
import type { Item, Slot } from '../core/types';

const KEY = 'paternoster:v1';
export type WornSlot = Exclude<Slot, 'device'>;
export interface Settings {
  shake: boolean;
  /** 0–1. */
  music: number;
  sfx: number;
  /** Corner snapping and texture warp. */
  wobble: boolean;
  /** Bright colours for danger, thicker telegraphs. */
  clear: boolean;
  /** Same tunes, fewer drums. */
  calmMusic?: boolean;
}
export interface Profile {
  nextUid: number;
  bag: Item[];
  worn: Record<WornSlot, number | null>;
  devices: [number | null, number | null, number | null];
  grade: number;
  overtime: number;
  solder: number;
  coupons: number;
  /** 1–3. */
  turn: number;
  /** Highest floor finished on this turn, 0–3. */
  cleared: number;
  tenants: string[];
  /** Item ids ever picked up, for the catalogue. */
  seen: string[];
  /** One-time hints already given. */
  told: string[];
  runs: number;
  best: Record<string, number>;
  settings: Settings;
}

export const freshProfile = (): Profile => ({
  nextUid: 1,
  bag: [],
  worn: { tool: null, gun: null, head: null, back: null, arm: null, legs: null },
  devices: [null, null, null],
  grade: 1,
  overtime: 0,
  solder: 0,
  coupons: 0,
  turn: 1,
  cleared: 0,
  tenants: [],
  seen: [],
  told: [],
  runs: 0,
  best: {},
  settings: { shake: true, music: 0.7, sfx: 0.8, wobble: true, clear: false, calmMusic: false },
});

export function loadProfile(known: (def: string) => boolean): Profile {
  const p = freshProfile();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Profile> | null;
    if (!raw) return p;
    Object.assign(p, raw, { worn: { ...p.worn, ...raw.worn }, settings: { ...p.settings, ...raw.settings } });
    p.bag = p.bag.filter((i) => known(i.def));
    const has = (u: number | null) => (p.bag.some((i) => i.uid === u) ? u : null);
    for (const k of Object.keys(p.worn) as WornSlot[]) p.worn[k] = has(p.worn[k]);
    p.devices = [has(p.devices?.[0] ?? null), has(p.devices?.[1] ?? null), has(p.devices?.[2] ?? null)];
  } catch {
    return freshProfile();
  }
  return p;
}
export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode or full: play on without saving */
  }
}
/** Start again but keep the settings. */
export function wipeProfile(p: Profile): void {
  const s = p.settings;
  Object.assign(p, freshProfile(), { settings: s });
  saveProfile(p);
}
