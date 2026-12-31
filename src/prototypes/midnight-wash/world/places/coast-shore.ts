import type { Leg } from '../../core/leg';
import { Rng, lerp, smooth } from '../../core/rng';
import { seaSide } from '../road/layout';
import type { Pad } from './touge-ground';

/** The lie of the land along the coast road: where the water stands, where the railway runs on it, what each stretch of land is used for. */
export type Use = 'fields' | 'village' | 'wood' | 'flowers';
export type SeaSight = 'harbour' | 'gate' | 'stacks' | 'light';
export interface Shore {
  sea: -1 | 1;
  uses: { from: number; to: number; use: Use }[];
  sights: { kind: SeaSight; s: number; out: number; room: number }[];
  pads: Pad[];
  /** World height of the water. */
  own: number;
}
const shores = new WeakMap<Leg, Shore>();
export function shoreOf(leg: Leg): Shore {
  let p = shores.get(leg);
  if (p) return p;
  const r = new Rng(leg.spec.seed ^ 0x5ea1); let low = 1e9;
  for (let s = 0; s <= leg.length; s += 16) low = Math.min(low, leg.at(s).y);
  p = { sea: seaSide(leg), uses: [], sights: [], pads: [], own: low - 4.7 };
  shores.set(leg, p);
  const all: Use[] = ['fields', 'village', 'wood', 'flowers']; let a = r.int(0, 3);
  for (let s = 0; s < leg.length; ) { const len = r.range(120, 220); p.uses.push({ from: s, to: s + len, use: all[a]! }); s += len; a = (a + (r.chance(0.7) ? 1 : 2)) % 4; }
  // Harbours want low road; the gate and the rocks stand anywhere there's water; one lighthouse a leg.
  const order: SeaSight[] = ['harbour', 'gate', 'stacks', 'harbour', 'light', 'stacks', 'gate']; let i = 0;
  for (let s = r.range(200, 300); s < leg.length - 320; s += r.range(230, 330)) {
    let kind = order[i++ % order.length]!; const near = leg.at(s).y - p.own < 9.5; if (kind === 'harbour' && !near) kind = 'stacks'; else if (near && p.sights[p.sights.length - 1]?.kind !== 'harbour') kind = 'harbour';
    p.sights.push({ kind, s, out: kind === 'harbour' ? 13 : kind === 'gate' ? 62 : kind === 'light' ? 78 : r.range(50, 75), room: kind === 'harbour' ? 34 : 0 });
  }
  return p;
}
/** The water: flat for a whole leg, meeting the leg before at its own level. */
export function seaLevel(leg: Leg, s: number): number {
  const own = shoreOf(leg).own, from = leg.from; return from?.spec.place === 'coast' ? lerp(shoreOf(from).own, own, smooth(0, 420, s)) : own;
}
/** Metres out where the railway's causeway runs. It comes in from the open sea and leaves the same way. */
export const railOut = (leg: Leg, s: number): number => 38 + 190 * (1 - smooth(-40, 330, s)) + 190 * smooth(leg.length - 380, leg.length, s);
export const RAIL_H = 1.5;
