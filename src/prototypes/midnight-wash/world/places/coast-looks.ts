import type { Leg } from '../../core/leg';
import { railOut, type Lone, type Shore } from './coast-shore';

/** Something with a light on it: where it stands (d metres right of the road's middle, y in the world) and from how far off you'd point at it. */
export interface Look { x: number; z: number; y: number; s: number; far: number; /** Only counts within this much of dead ahead. */ wide?: number }
const STEP = 20, EYE = 2.2;

/**
 * What a driver has in front of them at every 20 m of a coast road: is there anything lit to look at? Follows the line of sight past crests,
 * the sea wall, pine screens and the inside of bends, so a light that's planned is a light that's seen.
 */
export class Looks {
  private X: number[] = []; private Z: number[] = []; private Y: number[] = []; private C: number[] = []; private N: number[] = []; private H: number[] = [];
  readonly lit: Uint8Array; readonly last: number;
  constructor(private leg: Leg, private P: Shore) {
    for (let s = 0; s <= leg.length; s += STEP) { const f = leg.at(s); this.X.push(f.x); this.Z.push(f.z); this.Y.push(f.y); this.C.push(Math.cos(f.heading)); this.N.push(Math.sin(f.heading)); this.H.push(f.half); }
    this.lit = new Uint8Array(this.X.length); this.last = this.X.length - 1;
  }
  /** A light `out` metres past the barrier; `up` above the road, or above the sea if `sea`. */
  at(s: number, side: -1 | 1, out: number, up: number, far: number, sea = false): Look { const f = this.leg.at(s), d = side * (f.half + out); return { x: f.x + Math.cos(f.heading) * d, z: f.z + Math.sin(f.heading) * d, y: (sea ? this.P.own : f.y) + up, s, far }; }
  /** Is q in plain view from station i? */
  sees(i: number, q: Look, wide = 0.52): boolean {
    const C = this.C[i]!, N = this.N[i]!, x = this.X[i]!, z = this.Z[i]!, eye = this.Y[i]! + EYE, dx = q.x - x, dz = q.z - z, on = dx * N - dz * C, off = dx * C + dz * N;
    if (on < 14 || on > q.far || Math.abs(off) > on * (q.wide ?? wide)) return false;
    for (let j = i + 1; j < this.X.length; j++) {
      const ax = this.X[j]! - x, az = this.Z[j]! - z, a = ax * N - az * C; if (a <= 2) continue; if (a >= on - 6) break;
      const o = ((off * a) / on - (ax * C + az * N)) * this.P.sea - this.H[j]!, h = eye + ((q.y - eye) * a) / on, y = this.Y[j]!, s = j * STEP; // o: metres past the sea wall, negative over the road
      if (o < -2 * this.H[j]! - 3.5) return false; // through the woods and houses on the inside of a bend
      if (o < 0.6 && h < y + (o > -0.6 ? 0.8 : 0.1)) return false;
      if (o > 0.4 && o < 11 && this.P.groves.some((g) => g.kind === 'screen' && s > g.from && s < g.to)) return false;
    }
    return true;
  }
  /** How many stations a set of lights would add; marks them if `keep`. */
  add(lights: Look[], keep: boolean): number {
    let n = 0; for (const q of lights) for (let i = Math.max(0, Math.floor((q.s - q.far) / STEP)); i < Math.min(this.X.length, (q.s + 60) / STEP); i++) if (!this.lit[i] && this.sees(i, q)) { n++; if (keep) this.lit[i] = 1; else this.lit[i] = 2; }
    if (!keep) for (let i = 0; i < this.lit.length; i++) if (this.lit[i] === 2) this.lit[i] = 0; return n;
  }
  /** The longest stretch with nothing lit in view, as stations [a, b), between two others. */
  gap(from: number, to: number): [number, number] { let best: [number, number] = [0, 0], a = -1; for (let i = from; i <= to; i++) { if (i < to && !this.lit[i]) { if (a < 0) a = i; } else if (a >= 0) { if (i - a > best[1] - best[0]) best = [a, i]; a = -1; } } return best; }
  // ── What each kind of thing looks like from the road.
  village(from: number, to: number): Look[] { const l: Look[] = []; for (let s = from + 12; s < to - 8; s += 24) l.push(this.at(s, -this.P.sea as -1 | 1, 9, 3, 135)); return l; }
  lone(kind: Lone, s: number): Look[] { const land = -this.P.sea as -1 | 1; return [kind === 'inn' ? this.at(s, land, 8.4, 3.5, 200) : kind === 'bath' ? this.at(s, land, 11, 5, 200) : kind === 'yard' ? this.at(s, land, 6, 3, 120) : this.at(s, land, 6.4, 2, 95)]; }
  small(s: number): Look[] { return [this.at(s, -this.P.sea as -1 | 1, 2.6, 1.6, 45)]; }
  boat(s: number): Look[] { return [{ ...this.at(s, this.P.sea, BOAT, 5, 260, true), wide: 0.5 }]; }
  lanterns(from: number, to: number): Look[] { const l: Look[] = []; for (let s = from + 8; s < to; s += 24) l.push(this.at(s, -this.P.sea as -1 | 1, 1.1, 5, 150)); return l; }
  row(from: number, to: number): Look[] { return [this.at((from + to) / 2, this.P.sea, 4.2, 3, 100)]; }
  sight(kind: string, s: number, out: number): Look[] { return kind === 'harbour' ? [-22, 0, 22].map((a) => this.at(s + a, this.P.sea, out + 7, 4, 150, true)) : kind === 'light' ? [this.at(s, this.P.sea, out, 18.5, 260, true)] : kind === 'gate' ? [this.at(s, this.P.sea, out, 4, 140, true)] : kind === 'boat' ? this.boat(s) : kind === 'platform' ? [-12, 0, 12].map((a) => ({ ...this.at(s + a, this.P.sea, out, 2.9, 190, true), wide: 0.4 })) : kind === 'mole' ? [{ ...this.at(s, this.P.sea, out, 4.5, 210, true), wide: 0.4 }] : []; }
  /** Room on the water for a boat: clear of the causeway and of whatever else stands out there. */
  water(s: number): boolean { return s > 80 && s < this.leg.length - 80 && !this.leg.inTunnel(s) && [-14, 0, 14].every((a) => Math.abs(railOut(this.leg, s + a) - BOAT) > 20) && this.P.sights.every((q) => Math.abs(q.s - s) > (q.kind === 'harbour' ? 110 : q.kind === 'stacks' ? 50 : 150)); }
}
/** Metres out the squid boats lie, past the railway. */
export const BOAT = 72;
