/** Seeded randomness, so a walk can be replayed from its seed. */
export interface Rng {
  /** 0 ≤ n < 1 */
  (): number;
  range(a: number, b: number): number;
  /** Whole number, both ends included. */
  int(a: number, b: number): number;
  chance(p: number): boolean;
  pick<T>(list: readonly T[]): T;
  /** Pick by weight. */
  weighted<T>(list: readonly { w: number; v: T }[]): T;
  shuffle<T>(list: T[]): T[];
  /** A separate stream that doesn't disturb this one. */
  fork(salt: number): Rng;
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0 || 1;
  const next = (() => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.chance = (p) => next() < p;
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.weighted = (list) => {
    let total = 0;
    for (const e of list) total += e.w;
    let n = next() * total;
    for (const e of list) if ((n -= e.w) <= 0) return e.v;
    return list[list.length - 1].v;
  };
  next.shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  next.fork = (salt) => makeRng((seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0);
  return next;
}
