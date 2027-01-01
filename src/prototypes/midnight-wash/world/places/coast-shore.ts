import type { Leg } from '../../core/leg';
import { Rng, lerp, smooth } from '../../core/rng';
import { seaSide } from '../road/layout';
import { DETAILS, type Detail } from './touge-details';
import { BOAT, Looks, type Look } from './coast-looks';
import { turnsOf } from './touge-bends';
import { SIGNS } from './touge-clearing';
import type { Pad } from './touge-ground';

/** Length of a handful of houses, and the longest you drive with nothing lit ahead, but where it's meant to be dark. */
const HAMLET = 84, DARK = 100;
/** Big enough to have a stretch of road to itself. */
const BIG = new Set(['bath', 'yard', 'inn', 'harbour']);
/** How many of each a leg may have, and how far apart. */
const CAP: Record<string, [most: number, apart: number]> = { boat: [4, 420], hamlet: [2, 900], strung: [1, 0], cottage: [4, 560], bath: [1, 0], yard: [1, 0], inn: [1, 0], small: [9, 200] };
/** The lie of the land along the coast road: where the water stands, where the railway runs on it, what each stretch of land is used for. */
export type Use = 'fields' | 'village' | 'wood' | 'flowers';
export type SeaSight = 'harbour' | 'gate' | 'stacks' | 'light' | 'boat' | 'platform' | 'mole';
/** What stands by itself on the land side. */
export type Lone = 'inn' | 'cottage' | 'bath' | 'yard';
/** Each one's middle past the barrier, the room it takes either way along the road and how deep, and the level ground under it. */
export const LONE: Record<Lone, { out: number; wide: number; deep: number; pad: [out: number, r: number, h: number, soft: number] }> = {
  inn: { out: 8.4, wide: 11, deep: 19, pad: [8.5, 9, 0.25, 5] }, cottage: { out: 6.4, wide: 7, deep: 12, pad: [6.6, 6, 0.25, 3.5] }, bath: { out: 11, wide: 12, deep: 22, pad: [11, 11, 0.25, 5] }, yard: { out: 7, wide: 14, deep: 11.5, pad: [7, 13, 0.1, 4] },
};
/** Pines on a bank between the road and the sea. `screen`: so thick the sea is gone. `row`: a few great trunks with the sea behind them, and a lantern half way. */
export interface Grove { from: number; to: number; kind: 'screen' | 'row' }
export interface Shore {
  sea: -1 | 1;
  uses: { from: number; to: number; use: Use }[];
  sights: { kind: SeaSight; s: number; out: number; room: number }[];
  groves: Grove[];
  /** One place with its lights on where the road bends round it, and the dark either side. */
  lone: { s: number; kind: Lone }[];
  /** Bends left to the moon and the sea: nobody lives there. */
  quiet: { from: number; to: number }[];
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
  const P: Shore = p = { sea: seaSide(leg), uses: [], sights: [], groves: [], lone: [], quiet: [], posts: [], strung: null, pads: [], details: [], own: low - 4.7 }, land = -p.sea as -1 | 1;
  const turns = (yield* turnsOf(leg, 9, 420, leg.offset ? 560 : 250, leg.length - 340)).slice(0, 5).sort((a, b) => a.s - b.s);
  if ((p = shores.get(leg))) return p; // another chunk finished it while this one waited
  // ── The chapters.
  const homes: { from: number; to: number; use: Use }[] = [], deck = r.shuffle<Lone | 'moon'>(['bath', 'yard', 'inn', 'moon']), order = r.shuffle<SeaSight>(['light', 'gate']); let k = 0, i = 0;
  // Out on the water each thing stands once; every other time, rocks and pines.
  const next = (bare: boolean): SeaSight => (bare ? 'stacks' : order.pop() ?? 'stacks');
  /** Put one of them on its own by the road. */
  const alone = (kind: Lone, s: number): void => { const at = kind === 'yard' ? Math.round(s / 34 - 0.5) * 34 + 17 : s, [out, R, h, soft] = LONE[kind].pad; P.lone.push({ s: at, kind }); P.pads.push({ s: at, side: land, out, r: R, h, soft }); }; // a boatyard goes between two poles
  /** What a bend towards the sea gets, once the village has its own: never the same thing twice. */
  const deal = (s: number): Use => { const it = deck.pop() ?? 'moon'; if (it === 'moon') { P.quiet.push({ from: s - 170, to: s + 90 }); return 'flowers'; } alone(it, s); return it === 'yard' ? 'fields' : 'wood'; };
  const free = (a: number, b: number): boolean => !leg.spec.tunnels.some(([x, y]) => b > x - 20 && a < y + 20);
  const late = leg.length - 560; // after this the railway swings out to sea: no postcard villages
  const best0 = turns.filter((t) => t.side === land && free(t.s - 110, t.s + 140)).sort((a, b) => Number(b.s < late + 95) - Number(a.s < late + 95) || b.hold - a.hold)[0]; // the best bend towards the sea is always a village, with the water and the train across from it
  for (const t of turns) {
    if (t.side === land) {
      if (t !== best0 && free(t.s - 60, t.s + 40)) homes.push({ from: t.s - 190, to: t.s + 110, use: deal(t.s) });
      else if (t === best0) { homes.push({ from: t.s - 95, to: t.s + r.range(90, 130), use: 'village' }); P.posts.push(t.s - 95); }
      continue;
    }
    const kind = leg.at(t.s).y - P.own < 9.5 && !P.sights.some((q) => q.kind === 'harbour') ? 'harbour' : next(false), out = kind === 'harbour' ? 13 : kind === 'gate' ? 66 : kind === 'light' ? 84 : 62;
    // Stand it where the driver's eye goes as the pines end.
    const v = leg.at(Math.max(t.seen, t.s - 130)), c = Math.cos(v.heading), n = Math.sin(v.heading); let at = t.s, best = 1e9;
    for (let s = t.s - 40; s < Math.min(leg.length - 300, t.s + 240); s += 5) { const q = leg.place(s, P.sea * (leg.at(s).half + out), 0), x = q[0]! - v.x, z = q[2]! - v.z, on = x * n - z * c, off = Math.abs((x * c + z * n) / Math.max(1, on) + P.sea * 0.03); if (on > 60 && off < best) { best = off; at = s; } }
    P.sights.push({ kind, s: at, out, room: kind === 'harbour' ? 34 : 0 });
    if (free(t.s - 220, t.s - 60)) { P.groves.push({ from: t.s - 220, to: Math.min(t.s - 85, at - (kind === 'harbour' ? 62 : 30)), kind: 'screen' }); homes.push({ from: t.s - 210, to: t.s - 70, use: 'wood' }); }
  }
  // One gentler bend a long way from it has a village too, stacked up on the outside with the water and the train across from it; the others get what's left in the deck.
  const lit = (a: number, b: number, by: number): boolean => homes.some((h) => h.use === 'village' && b > h.from - by && a < h.to + by) || P.lone.some((q) => b > q.s - by && a < q.s + by), taken = (a: number, b: number): boolean => homes.some((h) => b > h.from && a < h.to);
  for (let s = leg.offset ? 560 : 260; s < leg.length - 420; s += 20) {
    let bend = 0; for (let q = s; q < s + 130; q += 10) bend += leg.at(q).curv * P.sea * 10;
    if (bend < 0.16 || lit(s, s + 150, 230) || taken(s - 10, s + 150) || !free(s - 10, s + 150)) continue;
    if (s < late && P.posts.length < 2 && P.posts.every((q) => Math.abs(q - s) > 900)) { homes.push({ from: s - 10, to: s + 150, use: 'village' }); P.posts.push(s - 10); } else if (deck.length) homes.push({ from: s - 10, to: s + 190, use: deal(s + 100) });
  }
  // Never a coast without one: if no bend asked for it, the nearest thing to a bend gets it.
  if (!P.posts.length) { let top = -1e9, at = -1; for (let s = leg.offset ? 560 : 300; s < leg.length - 420; s += 20) { if (taken(s - 10, s + 150) || !free(s - 10, s + 150)) continue; let bend = 0; for (let q = s; q < s + 130; q += 10) bend += leg.at(q).curv * P.sea * 10; if (bend > top) { top = bend; at = s; } } if (at > 0) { homes.push({ from: at - 10, to: at + 150, use: 'village' }); P.posts.push(at - 10); } }
  yield; if ((p = shores.get(leg))) return p;
  // ── Between them. On the longest straights, great pines cross the view of the water.
  const near = (a: number, b: number, by: number): boolean => P.groves.some((q) => b > q.from - by && a < q.to + by) || P.sights.some((q) => q.room && b > q.s - q.room - 25 && a < q.s + q.room + 25);
  for (const long of [170, 110]) for (let s = leg.offset ? 560 : 260; s < leg.length - SIGNS - long; s += 20) {
    if (P.groves.filter((q) => q.kind === 'row').length > 3) break; const b = s + long; let bend = 0; for (let q = s; q < b + 50; q += 10) bend += Math.abs(leg.at(q).curv) * 10;
    if (bend > 0.14 || near(s, b, long === 170 ? 110 : 80) || !free(s, b) || P.groves.some((q) => q.kind === 'row' && Math.abs(q.from - s) < 600) || homes.some((h) => h.use === 'village' && b > h.from && s < h.to)) continue;
    P.groves.push({ from: s, to: b, kind: 'row' });
  }
  homes.sort((a, b) => a.from - b.from);
  const fill: Use[] = ['fields', 'wood', 'flowers']; let a = r.int(0, 2), s = 0;
  const until = (to: number): void => { while (to - s > 1) { const len = to - s < 260 ? to - s : r.range(120, 200); P.uses.push({ from: s, to: s + len, use: fill[a]! }); s += len; a = (a + 1) % 3; } };
  if (leg.twin) { P.uses.push({ from: 0, to: 440, use: 'wood' }); s = 440; } // the shoulder between two branches is woodland
  for (const h of homes) { if (h.to < s + 30) continue; until(h.from); const from = Math.max(s, h.from); P.uses.push({ from, to: h.to, use: h.use }); s = h.to; }
  until(leg.length + 1);
  // The sea is never quite empty: something far out where no chapter is.
  const L = new Looks(leg, P), hushed = (q: number): boolean => P.quiet.some((u) => q > u.from && q < u.to);
  // The station and the breakwater lie low. Each goes where the road looks across the water at it for longest, not under the sea wall.
  for (const [kind, out] of [['platform', 34.5], ['mole', 58]] as const) {
    let at = 0, top = 0, n = 0; for (let s = 420; s < leg.length - 480; s += 20) { if (++n % 12 === 0) yield; if (hushed(s) || P.sights.some((o) => Math.abs(o.s - s) < 260)) continue; const v = L.add(L.sight(kind, s, out), false); if (v > top) { top = v; at = s; } }
    if (top > 2) P.sights.push({ kind, s: at, out, room: 0 });
  }
  for (let q = r.range(220, 320); q < leg.length - 320; q += r.range(260, 360)) {
    if (P.sights.some((o) => Math.abs(o.s - q) < 240) || hushed(q) || P.groves.some((g) => q > g.from - 30 && q < g.to + 60)) continue;
    const kind = next(i++ % 2 > 0); if (kind === 'stacks' && P.posts.some((o) => q > o - 60 && q < o + 340)) continue; // a village looks out on its train, not on rocks in front of it
    const out = kind === 'gate' ? 62 : kind === 'light' ? 78 : r.range(50, 75);
    // Hereabouts, wherever the road looks at it longest.
    let at = q, top = 0; if (kind !== 'stacks') { yield; for (let s = q - 120; s <= q + 120; s += 20) { if (s < 300 || s > leg.length - 420 || hushed(s) || P.sights.some((o) => Math.abs(o.s - s) < 150)) continue; const v = L.add(L.sight(kind, s, out), false) - Math.abs(s - q) * 0.004; if (v > top) { top = v; at = s; } } }
    P.sights.push({ kind, s: at, out, room: 0 });
  }
  const small = r.shuffle<Detail>([...DETAILS]);
  for (let q0 = r.range(330, 480); q0 < leg.length - 200; q0 += r.range(560, 760)) {
    // Between villages, off the poles' beat, and not where a chapter has its subject: one thing at a time.
    const at = [0, 25, -25, 50, -50, 75].map((d) => Math.round((q0 + d) / 34 - 0.5) * 34 + 17).find((q) => !hushed(q) && P.lone.every((o) => Math.abs(o.s - q) > 60) && !leg.inTunnel(q + 30) && P.uses.every((u) => u.use !== 'village' || q < u.from - 14 || q > u.to + 14) && P.sights.every((h) => h.kind !== 'harbour' || Math.abs(h.s - q) > 60) && turns.every((t) => q < t.s - 180 || q > t.s + 60) && P.groves.every((g) => q < g.from - 40 || q > g.to + 25)); if (at === undefined) continue;
    P.details.push({ what: small[k++ % 3]!, s: at }); P.pads.push({ s: at, side: land, out: 2.6, r: 3.4, h: 0.02, soft: 1.6 });
  }
  // ── A light to steer by. Wherever there'd be nothing lit in front of you for much longer than a bend, somebody is still up. Each kind only so often, so what you pass is always something else.
  yield; const spots = new Map<string, number[]>(), note = (kind: string, q: number): void => { const l = spots.get(kind); if (l) l.push(q); else spots.set(kind, [q]); };
  for (const u of P.uses) if (u.use === 'village') L.add(L.village(u.from, u.to), true);
  yield; for (const q of P.lone) { L.add(L.lone(q.kind, q.s), true); note(q.kind, q.s); } for (const q of P.details) { L.add(L.small(q.s), true); note('small', q.s); } for (const q of P.sights) { L.add(L.sight(q.kind, q.s, q.out), true); note(q.kind, q.s); } for (const q of P.groves) if (q.kind === 'row') L.add(L.row(q.from, q.to), true);
  for (const q of P.quiet) L.lit.fill(1, Math.max(0, Math.floor((q.from - 60) / 20)), Math.ceil((q.to - 40) / 20)); // dark on purpose
  const homely = (q: number, by: number): boolean => q > (leg.twin ? 470 : 60) && q < leg.length - 60 && !hushed(q) && !leg.inTunnel(q) && !leg.inTunnel(q + 30) && !leg.inTunnel(q - 20) && P.uses.every((u) => u.use !== 'village' || q < u.from - by - 4 || q > u.to + by + 4) && P.lone.every((o) => Math.abs(o.s - q) > LONE[o.kind].wide + by + 14) && P.details.every((o) => Math.abs(o.s - q) > 17 + by);
  const row = (q: number, len: number): boolean => { for (let s = q - 10; s <= q + len + 10; s += 15) if (!homely(s, 4)) return false; return P.uses.some((u) => u.from <= q - 14 && u.to >= q + len + 14) && (!P.strung || q > P.strung.to || q + len < P.strung.from); };
  // What's left in the deck and two or three squid boats go first, each where the road looks at it longest. Only then the ordinary things between.
  for (const what of [...deck.filter((q): q is Lone => q !== 'moon'), 'boat', 'boat', 'boat'] as const) {
    let at = 0, top = 1, n = 0; const had = spots.get(what) ?? [];
    for (let s = leg.twin ? 500 : 240; s < leg.length - 300; s += 20) {
      if (++n % 10 === 0) yield; if (hushed(s) || had.some((q) => Math.abs(q - s) < 600) || (BIG.has(what) && [...BIG].some((k) => spots.get(k)?.some((q) => Math.abs(q - s) < 240)))) continue;
      if (what === 'boat' ? !L.water(s) : !homely(s, LONE[what].wide)) continue; const v = L.add(what === 'boat' ? L.boat(s) : L.lone(what, s), false); if (v > top) { top = v; at = s; }
    }
    if (!at) continue; note(what, at); if (what === 'boat') { P.sights.push({ kind: 'boat', s: at, out: BOAT, room: 0 }); L.add(L.boat(at), true); } else { alone(what, at); L.add(L.lone(what, at), true); }
  }
  for (let n = 0; n < 32; n++) {
    yield; const [a, b] = L.gap(2, L.last - 5); if (b - a < DARK / 20) break; const x = a * 20, y = b * 20; let top = 0, kind = '', at = 0;
    const weigh = (what: string, s: number, look: Look[]): void => { const had = spots.get(what) ?? [], [most, apart] = CAP[what]!; if (had.length >= most || had.some((q) => Math.abs(q - s) < apart)) return; if (BIG.has(what) && [...BIG].some((k) => spots.get(k)?.some((q) => Math.abs(q - s) < 240))) return; const seen = L.add(look, false), v = seen < 2 ? 0 : seen / (1 + had.length * 0.5); if (v > top) { top = v; kind = what; at = s; } };
    for (let s = x + 60; s < y + 260; s += 20) if (!hushed(s) && L.water(s)) { weigh('boat', s, L.boat(s)); }
    yield; for (let s = x + 40; s < y + 160; s += 20) { if (row(s, HAMLET)) weigh('hamlet', s, L.village(s, s + HAMLET)); if (s > 500 && s < leg.length - SIGNS - 80 && row(s, 80)) weigh('strung', s, L.lanterns(s, s + 80)); }
    for (const what of ['cottage', 'bath', 'yard', 'inn'] as const) { yield; for (let s = x + 40; s < y + 120; s += 20) if (homely(s, LONE[what].wide)) weigh(what, s, L.lone(what, s)); }
    yield; for (let s = Math.ceil((x + 20) / 34) * 34 + 17; s < y + 80; s += 34) if (homely(s, 6)) weigh('small', s, L.small(s));
    if (!kind) { L.lit.fill(1, a, b); continue; } // nowhere to put one: leave it dark
    note(kind, at);
    if (kind === 'boat') { P.sights.push({ kind, s: at, out: BOAT, room: 0 }); L.add(L.boat(at), true); }
    else if (kind === 'strung') { at = Math.round(at / 16) * 16; P.strung = { from: at, to: at + 80 }; L.add(L.lanterns(at, at + 80), true); }
    else if (kind === 'hamlet') {
      const j = P.uses.findIndex((u) => u.from <= at - 14 && u.to >= at + HAMLET + 14), u = P.uses[j]!; P.uses.splice(j, 1, { from: u.from, to: at, use: u.use }, { from: at, to: at + HAMLET, use: 'village' }, { from: at + HAMLET, to: u.to, use: u.use }); L.add(L.village(at, at + HAMLET), true);
    }
    else if (kind === 'small') { P.details.push({ what: small[k++ % 3]!, s: at }); P.pads.push({ s: at, side: land, out: 2.6, r: 3.4, h: 0.02, soft: 1.6 }); L.add(L.small(at), true); }
    else { alone(kind as Lone, at); L.add(L.lone(kind as Lone, at), true); }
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
