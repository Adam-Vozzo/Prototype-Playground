import type { Leg } from '../../core/leg';
import { Rng, lerp, smooth } from '../../core/rng';
import { seaSide } from '../road/layout';
import { DETAILS, type Detail } from './touge-details';
import { BOAT, Looks } from './coast-looks';
import { turnsOf } from './touge-bends';
import type { Pad } from './touge-ground';

/** Length of a handful of houses. */
const HAMLET = 84;
/** The lie of the land along the coast road: where the water stands, where the railway runs on it, what each stretch of land is used for. */
export type Use = 'fields' | 'village' | 'wood' | 'flowers';
export type SeaSight = 'harbour' | 'gate' | 'stacks' | 'light' | 'boat';
/** Pines on a bank between the road and the sea. `screen`: so thick the sea is gone. `row`: a few great trunks with the sea behind them, and a lantern half way. */
export interface Grove { from: number; to: number; kind: 'screen' | 'row' }
export interface Shore {
  sea: -1 | 1;
  uses: { from: number; to: number; use: Use }[];
  sights: { kind: SeaSight; s: number; out: number; room: number }[];
  groves: Grove[];
  /** One house with its lights on where the road bends round it, and dark woods either side. */
  lone: { s: number; small?: boolean }[];
  /** Paper lanterns strung along the road and over it, once a coast. */
  strung: { from: number; to: number } | null;
  /** Where the postcard villages begin, on bends towards the sea: the little train makes a point of being there when you are. */
  posts: number[];
  pads: Pad[];
  /** Small lit things on the land side, far enough apart that each has its moment. */
  details: { what: Detail; s: number }[];
  /** World height of the water. */
  own: number;
}
const shores = new WeakMap<Leg, Shore>();
export function shoreOf(leg: Leg): Shore { const it = planning(leg); for (;;) { const r = it.next(); if (r.done) return r.value; } }
/**
 * The leg as three or four chapters. Each is a bend with something on the outside of it, so you drive straight at the thing you'll remember: a village or one lit
 * house where the outside is land; where it's the sea, pines shut the water away until the road turns and there it is, with a light on it.
 */
export function* planning(leg: Leg): Generator<void, Shore> {
  let p = shores.get(leg);
  if (p) return p;
  const r = new Rng(leg.spec.seed ^ 0x5ea1); let low = 1e9;
  for (let s = 0; s <= leg.length; s += 16) low = Math.min(low, leg.at(s).y);
  const P: Shore = p = { sea: seaSide(leg), uses: [], sights: [], groves: [], lone: [], posts: [], strung: null, pads: [], details: [], own: low - 4.7 }, land = -p.sea as -1 | 1;
  const turns = (yield* turnsOf(leg, 9, 420, leg.offset ? 560 : 250, leg.length - 340)).slice(0, 5).sort((a, b) => a.s - b.s);
  if ((p = shores.get(leg))) return p; // another chunk finished it while this one waited
  // ── The chapters.
  const homes: { from: number; to: number; use: Use }[] = [], order = r.shuffle<SeaSight>(['light', 'gate', 'stacks']); let k = r.int(0, 1), i = 0;
  const free = (a: number, b: number): boolean => !leg.spec.tunnels.some(([x, y]) => b > x - 20 && a < y + 20);
  const best0 = turns.filter((t) => t.side === land && free(t.s - 110, t.s + 140)).sort((a, b) => b.hold - a.hold)[0]; // the best bend towards the sea is always a village, with the water and the train across from it
  for (const t of turns) {
    if (t.side === land) {
      if (t !== best0 && k++ % 2 && free(t.s - 60, t.s + 40)) { P.lone.push({ s: t.s }); homes.push({ from: t.s - 190, to: t.s + 110, use: 'wood' }); P.pads.push({ s: t.s, side: land, out: 8.5, r: 9, h: 0.25, soft: 5 }); }
      else { homes.push({ from: t.s - 95, to: t.s + r.range(90, 130), use: 'village' }); P.posts.push(t.s - 95); }
      continue;
    }
    const kind = leg.at(t.s).y - P.own < 9.5 && !P.sights.some((q) => q.kind === 'harbour') ? 'harbour' : order[i++ % 3]!, out = kind === 'harbour' ? 13 : kind === 'gate' ? 66 : kind === 'light' ? 84 : 62;
    // Stand it where the driver's eye goes as the pines end.
    const v = leg.at(Math.max(t.seen, t.s - 130)), c = Math.cos(v.heading), n = Math.sin(v.heading); let at = t.s, best = 1e9;
    for (let s = t.s - 40; s < Math.min(leg.length - 300, t.s + 240); s += 5) { const q = leg.place(s, P.sea * (leg.at(s).half + out), 0), x = q[0]! - v.x, z = q[2]! - v.z, on = x * n - z * c, off = Math.abs((x * c + z * n) / Math.max(1, on) + P.sea * 0.03); if (on > 60 && off < best) { best = off; at = s; } }
    P.sights.push({ kind, s: at, out, room: kind === 'harbour' ? 34 : 0 });
    if (free(t.s - 270, t.s - 60)) { P.groves.push({ from: t.s - 270, to: Math.min(t.s - 85, at - (kind === 'harbour' ? 62 : 30)), kind: 'screen' }); homes.push({ from: t.s - 260, to: t.s - 70, use: 'wood' }); }
  }
  // Every gentler bend towards the sea has its village too, stacked up on the outside with the water and the train across from it.
  const lit = (a: number, b: number, by: number): boolean => homes.some((h) => h.use === 'village' && b > h.from - by && a < h.to + by) || P.lone.some((q) => b > q.s - by && a < q.s + by), taken = (a: number, b: number): boolean => homes.some((h) => b > h.from && a < h.to);
  for (let s = leg.offset ? 560 : 260; s < leg.length - 420; s += 20) {
    let bend = 0; for (let q = s; q < s + 130; q += 10) bend += leg.at(q).curv * P.sea * 10;
    if (bend < 0.16 || lit(s, s + 150, 230) || taken(s - 10, s + 150) || !free(s - 10, s + 150)) continue; homes.push({ from: s - 10, to: s + 150, use: 'village' }); P.posts.push(s - 10);
  }
  // Never a coast without one: if no bend asked for it, the nearest thing to a bend gets it.
  if (!P.posts.length) { let top = -1e9, at = -1; for (let s = leg.offset ? 560 : 300; s < leg.length - 420; s += 20) { if (taken(s - 10, s + 150) || !free(s - 10, s + 150)) continue; let bend = 0; for (let q = s; q < s + 130; q += 10) bend += leg.at(q).curv * P.sea * 10; if (bend > top) { top = bend; at = s; } } if (at > 0) { homes.push({ from: at - 10, to: at + 150, use: 'village' }); P.posts.push(at - 10); } }
  yield; if ((p = shores.get(leg))) return p;
  // ── Between them. On the longest straights, great pines cross the view of the water.
  const near = (a: number, b: number, by: number): boolean => P.groves.some((q) => b > q.from - by && a < q.to + by) || P.sights.some((q) => q.room && b > q.s - q.room - 25 && a < q.s + q.room + 25);
  for (const long of [170, 110]) for (let s = leg.offset ? 560 : 260; s < leg.length - 420; s += 20) {
    if (P.groves.filter((q) => q.kind === 'row').length > 3) break; const b = s + long; let bend = 0; for (let q = s; q < b + 50; q += 10) bend += Math.abs(leg.at(q).curv) * 10;
    if (bend > 0.14 || near(s, b, long === 170 ? 110 : 80) || !free(s, b) || P.groves.some((q) => q.kind === 'row' && Math.abs(q.from - s) < 600) || homes.some((h) => h.use === 'village' && b > h.from && s < h.to)) continue;
    P.groves.push({ from: s, to: b, kind: 'row' });
  }
  homes.sort((a, b) => a.from - b.from);
  const fill: Use[] = ['fields', 'wood', 'flowers']; let a = r.int(0, 2), s = 0; const long = homes.slice();
  const until = (to: number): void => { while (to - s > 1) { const len = to - s < 260 ? to - s : r.range(120, 200); const dark = s > 300 && s + len < leg.length - 250 && len < 230 && !P.lone.some((q) => Math.abs(q.s - s - len / 2) < 300) && ![...long, ...P.uses].some((h) => h.use === 'village' && s + len > h.from - 260 && s < h.to + 260); P.uses.push({ from: s, to: s + len, use: dark ? 'village' : fill[a]! }); s += len; if (!dark) a = (a + 1) % 3; } };
  if (leg.twin) { P.uses.push({ from: 0, to: 440, use: 'wood' }); s = 440; } // the shoulder between two branches is woodland
  for (const h of homes) { if (h.to < s + 30) continue; until(h.from); const from = Math.max(s, h.from); P.uses.push({ from, to: h.to, use: h.use }); s = h.to; }
  until(leg.length + 1);
  // The sea is never quite empty: something far out where no chapter is.
  for (let q = r.range(220, 320); q < leg.length - 320; q += r.range(260, 360)) {
    if (P.sights.some((o) => Math.abs(o.s - q) < 240) || P.groves.some((g) => q > g.from - 30 && q < g.to + 60)) continue;
    const kind = order[i++ % 3]!; if (kind === 'light' && P.sights.some((o) => o.kind === 'light')) continue; P.sights.push({ kind, s: q, out: kind === 'gate' ? 62 : kind === 'light' ? 78 : r.range(50, 75), room: 0 });
  }
  const small = r.shuffle<Detail>([...DETAILS]); k = 0;
  for (let q0 = r.range(330, 430); q0 < leg.length - 200; q0 += r.range(330, 460)) {
    // Between villages, off the poles' beat, and not where a chapter has its subject: one thing at a time.
    const at = [0, 25, -25, 50, -50, 75].map((d) => Math.round((q0 + d) / 34 - 0.5) * 34 + 17).find((q) => !leg.inTunnel(q) && !leg.inTunnel(q + 30) && P.uses.every((u) => u.use !== 'village' || q < u.from - 14 || q > u.to + 14) && P.sights.every((h) => h.kind !== 'harbour' || Math.abs(h.s - q) > 60) && turns.every((t) => q < t.s - 180 || q > t.s + 60) && P.groves.every((g) => q < g.from - 40 || q > g.to + 25)); if (at === undefined) continue;
    P.details.push({ what: small[k++ % 3]!, s: at }); P.pads.push({ s: at, side: land, out: 2.6, r: 3.4, h: 0.02, soft: 1.6 });
  }
  // ── A light to steer by. Wherever there'd be nothing lit in front of you for eighty metres, somebody is still up: a handful of houses, lanterns left from a festival, a squid boat with its lamps on, a cottage, a bus stop.
  yield; const L = new Looks(leg, P);
  for (const u of P.uses) if (u.use === 'village') L.add(L.village(u.from, u.to), true);
  yield; for (const q of P.lone) L.add(L.inn(q.s), true); for (const q of P.details) L.add(L.small(q.s), true); for (const q of P.sights) L.add(L.sight(q.kind, q.s, q.out), true); for (const q of P.groves) if (q.kind === 'row') L.add(L.row(q.from, q.to), true);
  const homely = (q: number, by: number): boolean => q > (leg.twin ? 470 : 60) && q < leg.length - 60 && !leg.inTunnel(q) && !leg.inTunnel(q + 30) && !leg.inTunnel(q - 20) && P.uses.every((u) => u.use !== 'village' || q < u.from - by - 4 || q > u.to + by + 4) && P.lone.every((o) => Math.abs(o.s - q) > (o.small ? 30 : 60)) && P.details.every((o) => Math.abs(o.s - q) > 26);
  const row = (q: number, len: number): boolean => { for (let s = q - 10; s <= q + len + 10; s += 15) if (!homely(s, 4)) return false; return P.uses.some((u) => u.from <= q - 14 && u.to >= q + len + 14) && (!P.strung || q > P.strung.to || q + len < P.strung.from); };
  const put = new Map<string, number>(), stale = (kind: string, s: number): number => (Math.abs((put.get(kind) ?? -1e9) - s) < 620 ? 0.6 : 1);
  for (let n = 0; n < 30; n++) {
    yield; const [a, b] = L.gap(2, L.last - 5); if (b - a < 4) break; const x = a * 20, y = b * 20; let top = 0.9, kind = '', at = 0;
    for (let s = x + 60; s < y + 260; s += 20) if (L.water(s)) { const v = L.add(L.boat(s), false) * stale('boat', s); if (v > top) { top = v; kind = 'boat'; at = s; } }
    yield; for (let s = x + 40; s < y + 160; s += 20) if (row(s, HAMLET)) { const v = L.add(L.village(s, s + HAMLET), false) * 0.8 * stale('hamlet', s); if (v > top) { top = v; kind = 'hamlet'; at = s; } if (!P.strung && s > 500 && s < leg.length - 600) { const w = L.add(L.lanterns(s, s + 80), false) * 1.2; if (w > top) { top = w; kind = 'strung'; at = s; } } }
    yield; for (let s = x + 40; s < y + 120; s += 20) if (homely(s, 9)) { const v = L.add(L.cottage(s), false) * 1.15 * stale('cottage', s); if (v > top) { top = v; kind = 'cottage'; at = s; } }
    yield; for (let s = Math.ceil((x + 20) / 34) * 34 + 17; s < y + 80; s += 34) if (homely(s, 6)) { const v = L.add(L.small(s), false) * 1.1 * stale('small', s); if (v > top) { top = v; kind = 'small'; at = s; } }
    if (!kind) { L.lit.fill(1, a, b); continue; } // nowhere to put one: leave it dark
    put.set(kind, at);
    if (kind === 'boat') { P.sights.push({ kind: 'boat', s: at, out: BOAT, room: 0 }); L.add(L.boat(at), true); }
    else if (kind === 'strung') { at = Math.round(at / 16) * 16; P.strung = { from: at, to: at + 80 }; L.add(L.lanterns(at, at + 80), true); }
    else if (kind === 'hamlet') {
      const i = P.uses.findIndex((u) => u.from <= at - 14 && u.to >= at + HAMLET + 14), u = P.uses[i]!; P.uses.splice(i, 1, { from: u.from, to: at, use: u.use }, { from: at, to: at + HAMLET, use: 'village' }, { from: at + HAMLET, to: u.to, use: u.use }); L.add(L.village(at, at + HAMLET), true);
    }
    else if (kind === 'cottage') { P.lone.push({ s: at, small: true }); P.pads.push({ s: at, side: land, out: 6.6, r: 6, h: 0.25, soft: 3.5 }); L.add(L.cottage(at), true); }
    else { P.details.push({ what: small[k++ % 3]!, s: at }); P.pads.push({ s: at, side: land, out: 2.6, r: 3.4, h: 0.02, soft: 1.6 }); L.add(L.small(at), true); }
  }
  if ((p = shores.get(leg))) return p;
  P.posts.sort((a, b) => a - b); shores.set(leg, P);
  return P;
}
/** How much of a pine bank there is between the road and the sea at s, 0–1. */
export function bankAt(p: Shore, s: number): number { let v = 0; for (const g of p.groves) if (s > g.from - 20 && s < g.to + 20) v = Math.max(v, smooth(g.from - 14, g.from + 12, s) * (1 - smooth(g.to - 10, g.to + 12, s))); return v; }
/** The water: flat for a whole leg, meeting the leg before at its own level. */
export function seaLevel(leg: Leg, s: number): number {
  const own = shoreOf(leg).own, from = leg.from; return from?.spec.place === 'coast' ? lerp(shoreOf(from).own, own, smooth(0, 420, s)) : own;
}
/** Metres out where the railway's causeway runs. It comes in from the open sea and leaves the same way. */
export const railOut = (leg: Leg, s: number): number => 38 + 190 * (1 - smooth(-40, 330, s)) + 190 * smooth(leg.length - 380, leg.length, s);
export const RAIL_H = 1.5;
