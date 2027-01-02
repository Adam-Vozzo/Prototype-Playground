import type { Leg } from '../core/leg';
import { smooth } from '../core/rng';
import { shared } from '../paint/materials';
import type { PlaceMix } from '../paint/mood';
import { shoreOf } from './places/coast-shore';
import { SEA } from './places/inner-kit';
import { footOf, wild } from './places/touge-ground';

interface End { /** Everything up to here is built, or Infinity if the whole leg is; and where the land seems to end, which follows it. */ want: number; at: number; /** Over how many metres it goes down. */ run: number }
/** How far under at s: the land well beside the road goes first, and the road itself (and what stands right by it) last. The same sum as in WORLD_VERT. */
const under = (e: End, s: number, road: boolean): number => smooth(e.at - e.run * (road ? 0.5 : 1), e.at - (road ? 0 : 0.1 * e.run), s);

/**
 * The far end of the mountain and the coast. Only so much of a road is built, and from the one before it you look at it from the side, across water: so where it
 * stops the hills go down in a headland, and rise again as more of it comes. Under the water of the road you're on, nothing is drawn at all: that's the shoreline.
 */
export class Shoreline {
  private ends = new Map<Leg, End>(); private then = 0; private water = -1e9;
  /** Once a frame: which stretches there are (each `size` long), and where you are. `now`: no gliding, this is a new picture. */
  frame(built: readonly { leg: Leg; from: number; gone: number }[], size: number, leg: Leg, s: number, air: PlaceMix, now: boolean): void {
    const dt = Math.min(0.1, Math.max(0, shared.uTime.value - this.then)); this.then = shared.uTime.value;
    for (const e of this.ends.values()) e.want = 0;
    for (const b of built) { if (!wild(b.leg) || b.gone < Infinity) continue; let e = this.ends.get(b.leg); if (!e) this.ends.set(b.leg, (e = { want: 0, at: -1, run: 1 })); const to = b.from + size; e.want = Math.max(e.want, to >= b.leg.length ? b.leg.length + 400 : to); }
    for (const [l, e] of this.ends) {
      if (!e.want) { if (!built.some((b) => b.leg === l)) this.ends.delete(l); continue; } // what's left of it is on its way out: leave it as it stands
      e.at = now || e.at < 0 || e.at > e.want ? e.want : Math.min(e.want, e.at + (130 + (e.want - e.at) * 0.8) * dt);
      const off = l === leg || l === leg.twin ? e.at - s : e.at + leg.length - s; e.run = Math.max(40, Math.min(340, off * 0.3, e.at * 0.85));
    }
    // Away from the sea the sky has hills below the horizon, not water: the line sinks out of sight as their air takes over.
    const level = leg.spec.place === 'coast' ? shoreOf(leg).own : leg.spec.place === 'bayshore' ? leg.at(0).y + SEA : -1e9, sea = smooth(0.35, 0.8, air.coast + air.bayshore);
    this.water = level > -1e8 && sea > 0 ? level - 60 * (1 - sea) : -1e9;
  }
  /** Sets uSink for drawing a stretch of this leg. */
  set(l: Leg, on: Leg | null): void {
    const u = shared.uSink.value, e = this.ends.get(l); if (!e || !wild(l)) { u.set(1e9, 1, 0, -1e9); return; }
    u.set(e.at, e.run, footOf(l), l === on ? -1e9 : l.spec.place === 'coast' ? Math.min(this.water, shoreOf(l).own) : this.water);
  }
  /** How much of what's beside the road at s still stands, and is the road itself there to be driven on? */
  light(l: Leg, s: number): number { const e = this.ends.get(l); return e ? 1 - under(e, s, false) : 1; }
  dry(l: Leg, s: number): boolean { const e = this.ends.get(l); return !e || under(e, s, true) < 0.08; }
  clear(): void { this.ends.clear(); }
}
