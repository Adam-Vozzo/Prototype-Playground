import type { Leg } from '../../core/leg';
import { hash } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K, type Brush } from '../../paint/mesher';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import type { ChunkCtx } from '../chunk';
import { bridges, REACH, shoreAt } from '../places/bayshore';
import { quarter, type Quarter } from '../places/inner';
import { card, GREEN, root } from '../places/touge-plants';
import { signs } from '../signs';
import { cut, post, put, sweep, type Cut, type Profile } from './kit';
import { opposite } from './layout';

/**
 * What the two high roads have along their edges. It follows what's beside them: water and low roofs get something you can see through, blind walls get
 * something to look at, and the two sides are never the same at once.
 *   wall   cast concrete               ivy    the same, long since taken over
 *   bills  a white site hoarding with posters pasted along it and red lamps on top
 *   rail   two steel rails on a kerb   ropes  steel cables on slim posts, hardly there    glass  clear wind panels, chest high
 * and between the Bayshore line's two carriageways:   hedge  clipped shrubs    fins  a steel beam carrying green plates against the glare
 */
export type Guard = 'wall' | 'ivy' | 'bills' | 'rail' | 'ropes' | 'glass' | 'hedge' | 'fins';
interface Span { a: number; b: number; kind: Guard }

const SHORE: Record<'open' | 'dry' | 'median', readonly Guard[]> = { open: ['ropes', 'rail', 'glass', 'ropes'], dry: ['ivy', 'rail', 'wall', 'glass'], median: ['hedge', 'fins', 'wall', 'hedge', 'fins'] };
const TOWN: Record<Quarter, readonly Guard[]> = {
  vista: ['ropes', 'glass'], canal: ['rail', 'ropes', 'glass'], roofs: ['glass', 'rail', 'ivy'], offices: ['wall', 'bills', 'glass', 'rail'], homes: ['ivy', 'wall', 'rail'],
  neon: ['rail', 'glass', 'wall'], bars: ['rail', 'ivy'], electric: ['glass', 'rail'], grove: ['ivy', 'rail'], canyon: ['glass', 'rail', 'ropes'], // the street below is the point of it: nothing here is higher than your door
};
const plans = new WeakMap<Leg, Record<-1 | 1, Span[]>>();
/** Near a fork or a join both roads keep the plain edge they share. */
const PLAIN = { bayshore: 'rail', inner: 'wall', touge: 'rail', coast: 'rail' } as const, CALM = { join: 170, fork: 270 };

function plan(leg: Leg): Record<-1 | 1, Span[]> {
  let out = plans.get(leg); if (out) return out; plans.set(leg, (out = { [-1]: [], 1: [] } as unknown as Record<-1 | 1, Span[]>));
  const place = leg.spec.place, seed = leg.spec.seed; if (place !== 'bayshore' && place !== 'inner') return out;
  const step = place === 'inner' ? 160 : 240, from = leg.from ? CALM.join : 40, to = leg.length - CALM.fork, last: Record<-1 | 1, Guard> = { [-1]: PLAIN[place], 1: PLAIN[place] } as Record<-1 | 1, Guard>;
  for (let i = 0; i * step < to; i++) for (const side of (hash(`first${i}`, seed) & 1 ? [-1, 1] : [1, -1]) as (-1 | 1)[]) {
    // Each side changes at a place of its own, a little before or after the scenery does.
    const deep = (k: number): boolean => place === 'inner' && k > 0 && (quarter(leg, k, side) === 'canyon' || quarter(leg, k - 1, side) === 'canyon'), shift = (k: number): number => k * step + (deep(k) ? 0 : (hash(`guard${side}${k}`, seed) % 60) - 30), a = Math.max(from, i ? shift(i) : 0), b = Math.min(to, shift(i + 1)); if (b - a < 24) continue;
    const mid = (a + b) / 2, span = place === 'bayshore' && bridges(leg).some((s) => Math.abs(s - mid) < REACH + step / 2), water = (what: string): boolean => what === 'sea' || what === 'ships';
    const list = place === 'inner' ? TOWN[quarter(leg, i, side)] : side > 0 && opposite(leg, mid) ? (span ? (['fins'] as const) : SHORE.median) : span ? (['rail'] as const) : SHORE[water(shoreAt(leg, mid, side)) ? 'open' : 'dry'];
    const start = hash(`kind${side}${i}`, seed) % list.length, other = out[-side as -1 | 1].at(-1), facing = other && other.b > mid ? other.kind : null; let kind = list[start]!;
    for (let n = 0; n < list.length; n++) { const k = list[(start + n) % list.length]!; if (k !== facing && (k !== last[side] || list.length < 3)) { kind = k; break; } }
    last[side] = kind; out[side].push({ a, b, kind });
  }
  return out;
}
export function guardAt(leg: Leg, s: number, side: -1 | 1): Guard {
  for (const p of plan(leg)[side]) if (s >= p.a && s < p.b) return (p.kind === 'hedge' || p.kind === 'fins') && !opposite(leg, s) ? 'rail' : p.kind;
  return PLAIN[leg.spec.place];
}
/** Where one gives way to the next: a cross-section has to fall there. */
export const guardChanges = (leg: Leg): number[] => { const p = plan(leg); return [...p[-1], ...p[1]].flatMap((q) => [q.a, q.b]); };

const KERB: Profile = [[0, 0], [0, 0.34], [0.07, 0.42], [0.42, 0.42], [0.95, 0.34], [0.95, -1.5]];
const PARAPET: Profile = [[0, 0], [0.02, 1.0], [0.08, 1.06], [0.36, 1.06], [0.4, 0.98], [0.95, 0.4], [0.95, -1.5]];
const MEDIAN: Profile = [[0, 0], [0, 0.08], [0.17, 0.32], [0.25, 0.86], [0.5, 0.86], [0.58, 0.32], [0.75, 0.08], [0.75, 0]];
/** Low planter or plinth between the carriageways. */
const BASE: Profile = [[0, 0], [0, 0.24], [0.06, 0.3], [0.69, 0.3], [0.75, 0.24], [0.75, 0]];
const GLASS: Profile = [[0.24, 0.4], [0.24, 1.72]], BOARD: Profile = [[0.12, 0.36], [0.12, 2.0]], BACK: Profile = [[0.22, 2.0], [0.22, 0.36]];
const BEAM: Profile = [[0.24, 0.52], [0.17, 0.58], [0.17, 0.64], [0.23, 0.695], [0.17, 0.75], [0.17, 0.81], [0.24, 0.87]];
const rail = (o: number, h: number, r: number): Profile => [[o - r, h - r], [o - r, h + r], [o + r, h + r], [o + r, h - r]];
const flip = (P: Profile): Profile => P.map(([o, h]) => [0.75 - o, h] as const).reverse();
const LEAFY: Brush = { color: [0.085, 0.17, 0.085], kind: K.IVY }, HOARD: Brush = { color: [0.62, 0.63, 0.64], kind: K.STEEL }, FIN: Brush = { color: [0.15, 0.47, 0.3], kind: K.PLASTER, seed: 0.3, glow: 0.03 }, CAP: Brush = { color: [0.44, 0.43, 0.46], kind: K.PARAPET };
const BLOOM: Rgb[] = [[0.62, 0.24, 0.36], [0.66, 0.6, 0.56]];

/** Everything on one side of a high road between two changes: the kerb it stands on too. `median` when the other carriageway is right behind it. */
export function* guard(c: ChunkCtx, list: Cut[], side: -1 | 1, kind: Guard, concrete: Brush, steel: Brush, median: boolean): Generator<void, void> {
  const { leg, solid: m } = c, a = list[0]!.s, b = list[list.length - 1]!.s, D = (q: Cut, out: number): number => side * (q.half + out), seed = leg.spec.seed;
  const every = function* (gap: number, f: (q: Cut, i: number) => void, rest = 14): Generator<void, void> { let n = 0; for (let i = Math.ceil(a / gap - 1e-6); i * gap < b - 0.01; i++) { if (++n % rest === 0) yield; f(cut(leg, i * gap), i); } };
  /** A card of leaves at `out`, its middle at h. */
  const leaves = (q: Cut, out: number, h: number, hw: number, hh: number, cell: number, color: Rgb, n: number, second = 0): void => { const [x, y, z] = put(q, D(q, out), h); root(q.s, D(q, out) * q.k, h, y); card(m, x, y, z, hw, hh, cell, color, n, -side * q.c * 0.5, 0.8, -side * q.n * 0.5, 0.05, second); };
  const pick = (cells: readonly number[], h: number): number => cells[h % cells.length]!;
  if (kind === 'wall' || kind === 'ivy') {
    sweep(m, list, side, median ? MEDIAN : PARAPET, concrete);
    if (kind === 'ivy') {
      yield; sweep(m, list, side, [[-0.015, 0.02], [0.005, 1.0], [0.07, 1.09], [0.4, 1.09]], LEAFY);
      yield* every(1.1, (q, i) => { const h = hash(`ivy${side}${i}`, seed), k = (h & 255) / 255; if ((h >> 9) % 5 === 0) return; leaves(q, 0.16, 1.0 + k * 0.14, 0.55 + k * 0.3, 0.26 + k * 0.16, pick(LEAF.SHRUB, h >> 12), GREEN.shrub, k); if ((h >> 14) % 3 === 0) leaves(q, 0.03, 0.62 - k * 0.2, 0.34, 0.3, pick(LEAF.SHRUB, h >> 5), GREEN.shrub, 1 - k); });
    } else if (!median) { sweep(m, list, side, rail(0.2, 1.3, 0.035), steel); yield* every(4, (q) => post(m, q, D(q, 0.2), 1.05, 0.05, 0.25, 0.05, steel)); }
  } else if (kind === 'hedge') {
    sweep(m, list, side, BASE, concrete); yield;
    sweep(m, list, side, [[0.13, 0.3], [0.1, 0.72], [0.2, 0.86], [0.55, 0.86], [0.65, 0.72], [0.62, 0.3]], { ...LEAFY, seed: 1 });
    yield* every(1.3, (q, i) => { const h = hash(`hedge${i}`, seed), k = (h & 255) / 255; leaves(q, 0.37, 0.84 + k * 0.1, 0.72, 0.34 + k * 0.12, pick(LEAF.SHRUB, h >> 8), GREEN.shrub, k); if ((h >> 11) % 4 === 0) leaves(q, 0.2, 0.8, 0.42, 0.34, pick(LEAF.HYDRANGEA, h >> 13), BLOOM[(Math.floor(q.s / 90) + seed) % 2]!, k, 0.5); });
  } else if (kind === 'fins') {
    sweep(m, list, side, BASE, concrete); sweep(m, list, side, BEAM, steel); sweep(m, list, side, flip(BEAM), steel); yield;
    yield* every(4, (q) => post(m, q, D(q, 0.375), 0.3, 0.11, 0.62, 0.11, steel));
    // The plates: narrow blades with a cut-off top, each on its own foot, bolted to a channel along the top of the beams and turned a little to the traffic.
    sweep(m, list, side, rail(0.375, 0.9, 0.055), steel);
    yield* every(1.25, (q) => {
      const d = D(q, 0.375), P = (u: number, h: number): number[] => put(q, d + u * 0.88, h, u * 0.48), road = (h: number): [number, number, number] => [q.s, d * q.k, h], plate = (h0: number, h1: number, w0: number, w1: number): void => m.quad(P(-w0, h0), P(w0, h0), P(w1, h1), P(-w1, h1), { roads: [road(h0), road(h0), road(h1), road(h1)] });
      m.use(steel); plate(0.93, 1.04, 0.075, 0.075); m.use(FIN); plate(1.0, 1.5, 0.1, 0.105); plate(1.5, 1.6, 0.105, 0.055);
    });
  } else if (kind === 'bills') {
    sweep(m, list, side, KERB, concrete); sweep(m, list, side, BOARD, HOARD); sweep(m, list, side, BACK, HOARD); yield; sweep(m, list, side, rail(0.17, 2.02, 0.055), steel);
    yield* every(1.8, (q) => post(m, q, D(q, 0.105), 0.38, 0.03, 1.62, 0.05, steel));
    // The same few posters over and over, the way they're pasted: a run of one, a gap, a run of the next.
    yield* every(1.2, (q, i) => {
      const run = Math.floor(i / 7), h = hash(`bill${run}`, seed), n = i - run * 7; if (h % 5 === 0 || n >= 3 + ((h >> 4) % 5)) return;
      const w = 0.98, tall = 1.34, y = 0.52 + (((h >> (n + 6)) & 3) - 1.5) * 0.02, x0 = D(q, 0.085), f = (ds: number, up: number): number[] => put(q, x0, up, ds), uv = signs().uv(`bill:${(h >> 9) % 4}`), k = q.k * x0;
      m.use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.1, seed: 0.2 }); const s0 = side > 0 ? -w / 2 : w / 2; // reads left to right from the road
      m.quad(side > 0 ? f(-s0, y) : f(-s0, y), f(s0, y), f(s0, y + tall), f(-s0, y + tall), { uv: [...uv], roads: [[q.s, k, y], [q.s, k, y], [q.s, k, y + tall], [q.s, k, y + tall]] });
    });
    yield* every(7.2, (q) => { post(m, q, D(q, 0.17), 2.05, 0.13, 0.17, 0.13, { color: [1, 0.2, 0.1], kind: K.PLAIN, glow: 1 }); c.glows.add(put(q, D(q, 0.1), 2.14), [1, 0.16, 0.07], 0.3, 1); });
  } else {
    sweep(m, list, side, KERB, concrete); yield;
    if (kind === 'rail') { for (const [h, r] of [[0.72, 0.05], [1.06, 0.06]] as const) sweep(m, list, side, rail(0.24, h, r), steel); yield* every(2.5, (q) => post(m, q, D(q, 0.27), 0.4, 0.09, 0.66, 0.12, steel)); }
    else if (kind === 'ropes') { for (const h of [0.6, 0.76, 0.92]) sweep(m, list, side, rail(0.24, h, 0.022), steel); yield* every(5, (q) => post(m, q, D(q, 0.27), 0.4, 0.1, 0.6, 0.1, steel)); }
    else { sweep(m, list, side, GLASS, { color: [0.36, 0.42, 0.46], kind: K.PANEL, seed: 0.25 }); sweep(m, list, side, rail(0.24, 1.75, 0.045), steel); yield; yield* every(4, (q) => post(m, q, D(q, 0.27), 0.4, 0.09, 1.34, 0.08, steel)); }
  }
}
/** The block one kind of barrier ends against and the next begins from. */
export const block = (c: ChunkCtx, s: number, side: -1 | 1, tall: number): void => { const q = cut(c.leg, s); post(c.solid, q, side * (q.half + 0.3), 0, 0.62, tall, 0.7, CAP); };
export const TALL: Record<Guard, number> = { wall: 1.16, ivy: 1.16, bills: 2.1, rail: 0.9, ropes: 0.9, glass: 1.5, hedge: 0.9, fins: 0.9 };
