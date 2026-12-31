import type { RoadFrame } from './types';

/**
 * Tells the browser that every number in `o` may be a fraction. It keeps whole numbers and fractions in different kinds of field, and when a field that was
 * born 0 becomes 0.3 it throws away all the fast code that knew the object; until that's rebuilt, every sum leaves garbage. So objects that the sim works on
 * all the time go through here once, when they're made. No value changes. `not`: ones that stay whole (lane numbers, ids).
 */
export function fractions<T extends object>(o: T, not?: ReadonlySet<string>): T {
  const q = o as Record<string, unknown>;
  for (const k in q) { const v = q[k]; if (typeof v === 'number' && !not?.has(k)) { q[k] = 0.5; q[k] = v; } }
  return o;
}
/** An empty place for Leg.at() to write to. Make one per user and keep it. */
export const roadFrame = (): RoadFrame => ({ x: 0.5, y: 0.5, z: 0.5, heading: 0.5, curv: 0.5, slope: 0.5, bank: 0.5, half: 0.5 });
