/** What the world remembers. Everything lives in this browser. */
import type { Day } from './time';

export interface Found {
  id: string;
  /** Metres walked when it was found. */
  at: number;
  x: number;
  y: number;
  z: number;
}
export interface Save {
  v: 2;
  day: Day;
  x: number;
  z: number;
  yaw: number;
  found: Found[];
  flags: string[];
  /** `${day}:${placeId}` of every place reached. */
  seen: string[];
  /** Per day, separate walks; each is x0,z0,x1,z1… in whole metres. */
  walks: number[][][];
  metres: number;
  /** Highest day reached. */
  far: Day;
  ended: boolean;
  /** Hours the clock has run since all thirteen moments were put back. */
  shift?: number;
}
const KEY = 'noon:save';
export const START = { x: 1192, z: 48, yaw: -0.05 };

export const fresh = (): Save => ({ v: 2, day: 1, ...START, found: [], flags: [], seen: [], walks: [[], [], [], []], metres: 0, far: 1, ended: false });

export function load(): Save | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    return s && s.v === 2 && Array.isArray(s.walks) && s.walks.length === 4 ? s : null;
  } catch {
    return null;
  }
}
export function store(s: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode or full: the walk just is not kept */
  }
}
export function wipe(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}
/** Small settings, kept apart from the walk so starting over keeps them. */
export const prefs = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(`noon:${k}`);
      return v == null ? d : (JSON.parse(v) as T);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(`noon:${k}`, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  },
};
