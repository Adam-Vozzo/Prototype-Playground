import type { Save } from './types';

const KEY = 'underloom:v1';
export const fresh = (): Save => ({
  area: 'selvage',
  spawn: 'start',
  lint: 0,
  notions: {},
  log: {},
  flags: {},
  commissions: {},
  settings: { sound: 0.8, music: 0.6, sensitivity: 1, invertY: false, shake: true, pixels: 720 },
});
export function load(): Save {
  const base = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null;
    if (s) return { ...base, ...s, settings: { ...base.settings, ...s.settings } };
  } catch {
    /* a broken save starts again */
  }
  return base;
}
export function store(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: play on without saving */
  }
}
export function wipe() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}
