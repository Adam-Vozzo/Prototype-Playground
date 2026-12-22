// Randomness always comes from a position and a seed, never from a running sequence shared between things.
// That is what lets a small edit rebuild a small area and match a full rebuild exactly.

export function hash(a: number, b = 0, c = 0, d = 0): number {
  let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b) ^ Math.imul(c | 0, 0xc2b2ae35) ^ Math.imul(d | 0, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
}

/** 0 ≤ n < 1 */
export const unit = (a: number, b = 0, c = 0, d = 0) => hash(a, b, c, d) / 4294967296;

export function hashText(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return hash(h, s.length);
}

export interface Rng {
  (): number;
  int(lo: number, hi: number): number;
  range(lo: number, hi: number): number;
  pick<T>(list: readonly T[]): T;
  chance(p: number): boolean;
}

/** A private sequence for one thing, started from that thing's own hash. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  const r = (() => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.pick = (list) => list[Math.floor(r() * list.length)];
  r.chance = (p) => r() < p;
  return r;
}

/** Smooth value noise, 0..1. */
export function noise(x: number, y: number, s: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const f = x - xi;
  const g = y - yi;
  const u = f * f * (3 - 2 * f);
  const v = g * g * (3 - 2 * g);
  const a = unit(xi, yi, s);
  const b = unit(xi + 1, yi, s);
  const c = unit(xi, yi + 1, s);
  const d = unit(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export const fbm = (x: number, y: number, s: number) =>
  noise(x, y, s) * 0.55 + noise(x * 2.1 + 7, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3 + 3, s + 2) * 0.15;
