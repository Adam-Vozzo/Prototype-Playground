import type { Leg } from '../../core/leg';
import { roadFrame } from '../../core/fractions';
import { smooth } from '../../core/rng';
import { clearView, type Clear } from '../road/layout';

/** From here on to the split the green signs may have a say: nothing that roofs the road over starts later than this many metres before the end. */
export const SIGNS = 690;
const OPENS = 70, EVERY = 6, f = roadFrame();
/**
 * The wood opening up before a fork, so you see the green signs coming. Trees stand back and lean away from the road over the last stretch before one, and
 * nothing grows into the view of it. d is metres from the middle of the road, right is positive.
 */
export class Clearing {
  private seen = new Map<number, Clear | null>(); private near: number;
  constructor(private leg: Leg) { this.near = leg.length - SIGNS - OPENS - 20; }
  /** The air the signs need about here, a tree's width either way. */
  at(s: number): Clear | null {
    if (s < this.near) return null; const i = Math.round(s / EVERY); let v = this.seen.get(i);
    if (v === undefined) { v = null; for (const q of [i - 1, i, i + 1]) { const w = q * EVERY <= this.leg.length ? clearView(this.leg, q * EVERY) : null; if (w) v = v ? { d0: Math.min(v.d0, w.d0), d1: Math.max(v.d1, w.d1), h0: Math.min(v.h0, w.h0), h1: Math.max(v.h1, w.h1) } : { ...w }; } this.seen.set(i, v); }
    return v;
  }
  /** 0 in the closed wood, 1 where it has to be open. */
  open(s: number): number { if (s < this.near) return 0; for (let q = 0; q <= OPENS; q += 10) if (this.at(s + q)) return 1 - smooth(0, OPENS, q); return 0; }
  /** Would something w metres to either side of (s, d), reaching `top` metres above the road, stand in the view? */
  blocks(s: number, d: number, w: number, top = 99): boolean { const v = this.at(s); return !!v && d + w > v.d0 - 0.4 && d - w < v.d1 + 0.4 && top > v.h0 - 0.3; }
  /** Lowest a leaf may hang at (s, d), in world height. */
  lift(s: number, d: number, w: number): number { const v = this.at(s); return v && d + w > v.d0 - 0.3 && d - w < v.d1 + 0.3 ? this.leg.at(s, f).y + v.h1 + 0.4 : -1e9; }
}
