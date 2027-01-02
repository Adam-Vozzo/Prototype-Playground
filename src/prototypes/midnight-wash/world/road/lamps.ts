import { LAMPS, type Leg } from '../../core/leg';
import { hash } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { lampTurn, shared } from '../../paint/materials';
import { K, type Brush } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { cut, post, put, tube, type Vec } from './kit';
import { opposite } from './layout';

// Seed 1 is painted as a round thing: a lit side, a line of shine, a cool edge (surfaces/road.ts).
const POLE: Brush = { color: [0.3, 0.34, 0.4], kind: K.STEEL, seed: 1 }, OLD: Brush = { color: [0.25, 0.29, 0.29], kind: K.STEEL, seed: 1 }, WOOD: Brush = { color: [0.25, 0.2, 0.17], kind: K.STEEL, seed: 1 }, CREAM: Brush = { color: [0.46, 0.5, 0.48], kind: K.STEEL, seed: 1 };
/** Lamp colours by place: the same warm family, so the shader's light agrees with all of them. */
const LIT: Record<string, Rgb> = { bayshore: [1, 0.6, 0.27], inner: [1, 0.55, 0.22], touge: [1, 0.68, 0.38], coast: [1, 0.66, 0.36] };

/** The last place a lamp may stand: its light mustn't be cut off where the road hands over to the next one. */
export const lampEnd = (leg: Leg): number => leg.length - Math.max(22, LAMPS[leg.spec.place].gap * 0.5);

/** How brightly a place's lamps light the middle of the road as they stream past: the sum in lampRow() (paint/materials.ts), for a whole row smeared into one. */
const steady = (p: keyof typeof LAMPS): number => { const L = LAMPS[p], side = 6, s = L.gap * 0.21, r2 = s * s + side * side + L.h * L.h, k = s / (L.h * 1.2); return ((L.h * L.h) / r2) * ((1.75 * L.h * L.h) / (r2 + 14)) * Math.exp(-k * k) * (L.both ? 2 : 1); };
const STEADY = Object.fromEntries(Object.keys(LAMPS).map((p) => [p, steady(p as keyof typeof LAMPS)])) as Record<keyof typeof LAMPS, number>;
/** What a road and everything it leads to agree on where they meet. */
const shares = (leg: Leg): number => { let next = 0; for (let i = 0; i < leg.next.length; i++) next += STEADY[leg.next[i]!.spec.place] / leg.next.length; return (STEADY[leg.spec.place] + next) / 2; };
/** Light a stretch of this road so that it runs into the ones before and after it without a step. */
export function lampJoin(leg: Leg): void {
  const from = leg.from, on = leg.next.length > 0;
  shared.uLampFrom.value = from ? 0 : -1e9; shared.uLampJoin.value.set(from ? shares(from) : 0, on ? shares(leg) : 0, on ? leg.length : 1e9);
}

/** Street lamps, standing exactly where the shader believes them to be (LAMPS in core/leg.ts). */
export function lamps(c: ChunkCtx): void {
  const { leg, from, to, solid: m, glows } = c, place = leg.spec.place, L = LAMPS[place], lit = LIT[place]!;
  for (let i = Math.max(1, Math.ceil(from / L.gap)); i * L.gap < to; i++) {
    const s = i * L.gap; if (s > lampEnd(leg)) break; if (leg.inTunnel(s - 6) || leg.inTunnel(s + 6)) continue;
    // Nothing on the nose where two branches part.
    if (leg.twin && s < 28) continue;
    const q = cut(leg, s);
    for (const side of L.both ? [-1, 1] as const : [-1] as const) {
      const at = q.half - L.d - 1.4, h = L.h, D = (o: number): number => side * (q.half + o), head: Vec = [side * at, h, 0];
      const lens = (d: number): void => { m.near(s, 99, h).use({ color: [1, 0.82, 0.55], glow: 1, kind: K.LENS, seed: lampTurn(i) }); const [x, y, z] = put(q, d, h - 0.03); m.box(x, y, z, q.heading, 0.78, 0.06, 0.26, { top: false, bottom: true }); };
      const head2 = (d: number): void => { post(m, q, d, h + 0.02, 0.95, 0.16, 0.34, POLE); lens(d); };
      if (place === 'bayshore') {
        // Tall, tapered, bowing over the lanes.
        const o = side > 0 && opposite(leg, s) ? 0.37 : 0.62;
        tube(m, q, [[D(o), 0.3, 0], [D(o), h * 0.55, 0], [D(o), h * 0.86, 0], [D(o - 0.35), h * 0.97, 0], [side * (at + 1.0), h + 0.28, 0], [side * at, h + 0.16, 0]], 0.12, 0.045, POLE, 8); tube(m, q, [[D(o), 0.3, 0], [D(o), 1.05, 0]], 0.17, 0.15, POLE, 8);
        if (side > 0 && opposite(leg, s)) { tube(m, q, [[D(o), h * 0.86, 0], [D(o + 0.35), h * 0.97, 0], [D(o + 1.4), h + 0.28, 0], [D(o + 2.3), h + 0.16, 0]], 0.08, 0.06, POLE); head2(D(o + 2.4)); }
      } else if (place === 'inner') {
        // Older: a straight arm with a brace.
        tube(m, q, [[D(0.62), 0.5, 0], [D(0.62), h + 0.35, 0]], 0.095, 0.05, OLD, 8); tube(m, q, [[D(0.62), 0.5, 0], [D(0.62), 1.15, 0]], 0.14, 0.125, OLD, 8); tube(m, q, [[D(0.62), h + 0.2, 0], [side * at, h + 0.2, 0]], 0.05, 0.05, OLD, 4); tube(m, q, [[D(0.62), h - 0.9, 0], [side * (at + 0.7), h + 0.2, 0]], 0.03, 0.03, OLD, 3);
      } else if (place === 'touge') {
        // A leaning timber pole with one enamel shade.
        const lean = ((hash('p', i) % 100) / 100 - 0.5) * 0.4;
        tube(m, q, [[D(0.75), -1.5, 0], [D(0.75 + lean * 0.4), h + 1.6, lean]], 0.14, 0.085, WOOD, 8); tube(m, q, [[D(0.75 + lean * 0.3), h + 0.5, 0], [side * (at + 0.6), h + 0.62, 0], [side * at, h + 0.3, 0]], 0.03, 0.03, OLD, 4);
      } else {
        tube(m, q, [[D(0.75), -0.2, 0], [D(0.75), h - 0.6, 0], [D(0.55), h + 0.25, 0], [side * (at + 0.9), h + 0.5, 0], [side * at, h + 0.25, 0]], 0.09, 0.035, CREAM, 8);
      }
      if (place === 'touge' || place === 'coast') { // a round shade
        const r = place === 'touge' ? 0.3 : 0.24; tube(m, q, [[head[0], h + 0.3, 0], [head[0], h, 0]], 0.05, r, place === 'touge' ? OLD : CREAM, 7);
        m.near(s, 99, h).use({ color: [1, 0.85, 0.6], glow: 1, kind: K.LENS, seed: lampTurn(i) }); const [x, y, z] = put(q, head[0], h - 0.1); m.box(x, y, z, q.heading, r, 0.14, r, { top: false, bottom: true });
      } else head2(head[0]);
      glows.add(put(q, head[0], h - 0.05), lit, place === 'bayshore' ? 1.9 : 1.55, 2 + lampTurn(i));
    }
  }
}
