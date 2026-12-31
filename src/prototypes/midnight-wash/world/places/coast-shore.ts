import type { Leg } from '../../core/leg';
import { Rng, lerp, smooth } from '../../core/rng';
import { seaSide } from '../road/layout';
import { DETAILS, type Detail } from './touge-details';
import type { Pad } from './touge-ground';

/** The lie of the land along the coast road: where the water stands, where the railway runs on it, what each stretch of land is used for. */
export type Use = 'fields' | 'village' | 'wood' | 'flowers';
export type SeaSight = 'harbour' | 'gate' | 'stacks' | 'light';
export interface Shore {
  sea: -1 | 1;
  uses: { from: number; to: number; use: Use }[];
  sights: { kind: SeaSight; s: number; out: number; room: number }[];
  pads: Pad[];
  /** Small lit things on the land side, far enough apart that each has its moment. */
  details: { what: Detail; s: number }[];
  /** World height of the water. */
  own: number;
}
const shores = new WeakMap<Leg, Shore>();
export function shoreOf(leg: Leg): Shore {
  let p = shores.get(leg);
  if (p) return p;
  const r = new Rng(leg.spec.seed ^ 0x5ea1); let low = 1e9;
  for (let s = 0; s <= leg.length; s += 16) low = Math.min(low, leg.at(s).y);
  p = { sea: seaSide(leg), uses: [], sights: [], pads: [], details: [], own: low - 4.7 };
  shores.set(leg, p);
  const all: Use[] = ['fields', 'village', 'wood', 'flowers']; let a = r.int(0, 3);
  if (leg.twin) { p.uses.push({ from: 0, to: 440, use: 'wood' }); if (all[a] === 'wood') a = (a + 1) % 4; } // the shoulder between two branches is woodland
  for (let s = leg.twin ? 440 : 0; s < leg.length; ) { const len = r.range(120, 220); p.uses.push({ from: s, to: s + len, use: all[a]! }); s += len; a = (a + (r.chance(0.7) ? 1 : 2)) % 4; }
  // Harbours want low road; the gate and the rocks stand anywhere there's water; one lighthouse a leg.
  const order: SeaSight[] = ['harbour', 'gate', 'stacks', 'harbour', 'light', 'stacks', 'gate']; let i = 0;
  for (let s = r.range(200, 300); s < leg.length - 320; s += r.range(230, 330)) {
    let kind = order[i++ % order.length]!; const near = leg.at(s).y - p.own < 9.5; if (kind === 'harbour' && !near) kind = 'stacks'; else if (near && p.sights[p.sights.length - 1]?.kind !== 'harbour') kind = 'harbour';
    p.sights.push({ kind, s, out: kind === 'harbour' ? 13 : kind === 'gate' ? 62 : kind === 'light' ? 78 : r.range(50, 75), room: kind === 'harbour' ? 34 : 0 });
  }
  const small = r.shuffle<Detail>([...DETAILS]); let k = 0;
  for (let s = r.range(330, 430); s < leg.length - 200; s += r.range(330, 460)) {
    // Between villages, off the poles' beat, and not across from a harbour: one thing at a time.
    const at = [0, 25, -25, 50, -50, 75].map((d) => Math.round((s + d) / 34 - 0.5) * 34 + 17).find((q) => !leg.inTunnel(q) && !leg.inTunnel(q + 30) && p!.uses.every((u) => u.use !== 'village' || q < u.from - 14 || q > u.to + 14) && p!.sights.every((h) => h.kind !== 'harbour' || Math.abs(h.s - q) > 60)); if (at === undefined) continue;
    p.details.push({ what: small[k++ % 3]!, s: at }); p.pads.push({ s: at, side: -p.sea as -1 | 1, out: 2.6, r: 3.4, h: 0.02, soft: 1.6 });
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
