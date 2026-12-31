import type { Rng } from '../../core/rng';
import type { Leg } from '../../core/leg';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { crossings } from '../road/layout';
import type { Quarter } from './inner';
import { tank, type Plot } from './inner-buildings';
import { DARK, STEEL, WALLS, WARM, fixed, glassTube, shade, shift, type Lot, type Site } from './inner-kit';
import type { SignArt } from './inner-signs';

/**
 * A leg has chapters: once each, both sides of the road turn into one street with a character of its own. A row of bars under strings of red lanterns,
 * an electronics street with a board on every storey, and before one of them a canyon of offices where it all goes quiet for three seconds.
 */
export type Chapter = 'bars' | 'electric' | 'canyon' | 'gap' | 'crest' | 'under';
const known = new WeakMap<Leg, Map<number, Chapter>>();
export function chapters(leg: Leg): Map<number, Chapter> {
  let out = known.get(leg); if (out) return out; known.set(leg, (out = new Map()));
  const n = Math.floor(leg.length / 160), swap = fixed(leg, 'chapters', 0) < 0.5, dry = (i: number): boolean => i > 1 && i < n - 2 && !out!.has(i) && !leg.spec.tunnels.some(([a, b]) => i * 160 < b + 60 && (i + 1) * 160 > a - 60);
  const lay = (what: Chapter[], aim: number): void => { for (const o of [0, 1, -1, 2, -2, 3, -3]) if (what.every((_, k) => dry(aim + o + k))) { what.forEach((w, k) => out!.set(aim + o + k, w)); return; } };
  const a = Math.round(n * (0.2 + 0.1 * fixed(leg, 'chapters', 1))), b = Math.round(n * (0.56 + 0.12 * fixed(leg, 'chapters', 2)));
  lay(swap ? ['bars', 'bars'] : ['canyon', 'gap', 'electric', 'electric'], a); lay(swap ? ['canyon', 'gap', 'electric', 'electric'] : ['bars', 'bars'], b);
  // Where the road itself does something, the town makes room for it: over the top of the highest rise everything drops away, and under a flyover on a bend one side closes.
  let top = -1, best = 0.012; for (let i = 2; i < n - 2; i++) { const fall = leg.at(i * 160 - 50).slope - leg.at(i * 160 + 90).slope; if (dry(i) && !out.has(i - 1) && fall > best) { best = fall; top = i; } } if (top > 0) out.set(top, 'crest');
  const over = crossings(leg).filter((c) => c.h > 0 && dry(Math.floor(c.s / 160)) && Math.abs(leg.at(c.s).curv) > 0.0016).sort((p, q) => Math.abs(leg.at(q.s).curv) - Math.abs(leg.at(p.s).curv))[0]; if (over) out.set(Math.floor(over.s / 160), 'under');
  return out;
}
/** Which side opens in a chapter with two different sides: the outside of the bend, where you're looking. */
export const openSide = (leg: Leg, i: number): -1 | 1 => { const bend = leg.at(i * 160 + 70).curv; return Math.abs(bend) > 0.0008 ? (bend > 0 ? -1 : 1) : fixed(leg, 'opens', i) < 0.5 ? -1 : 1; };
export const chapterAt = (leg: Leg, s: number): Chapter | undefined => chapters(leg).get(Math.floor(s / 160));

/** The next big sign down the road: every second and a half or so, on whichever side has a building to carry it. */
export interface Shout { s: number; side: -1 | 1; what: 'neon' | 'blade' | 'mark'; no: number; /** No building by the road can carry it: it gets a mast of its own. */ back: boolean }
const loud = new WeakMap<Leg, Shout[]>();
export function shouts(leg: Leg, quarter: (leg: Leg, i: number, side: -1 | 1) => Quarter, open: (side: -1 | 1, s: number) => boolean): Shout[] {
  let out = loud.get(leg); if (out) return out; loud.set(leg, (out = []));
  const start = Math.floor(fixed(leg, 'neon', 0) * 12); let neon = 0, marks = Math.floor(fixed(leg, 'marks', 0) * 16);
  for (let i = 0, s = 40 + fixed(leg, 'shout', 0) * 40; s < leg.length - 30; i++, s += 36 + fixed(leg, 'shout', i + 1) * 20) {
    if (leg.spec.tunnels.some(([a, b]) => s > a - 10 && s < b + 10)) continue;
    const bend = (leg.at(Math.max(1, s - 35)).curv + leg.at(Math.max(1, s - 80)).curv) / 2, first: -1 | 1 = Math.abs(bend) > 0.0012 ? // the outside of a bend is where you look
      (bend > 0 ? -1 : 1) : i % 2 ? 1 : -1;
    const side = ([first, -first] as (-1 | 1)[]).find((d) => { const q = quarter(leg, Math.floor(s / 160), d); return q !== 'canal' && q !== 'grove' && q !== 'canyon' && q !== 'vista' && !open(d, s); });
    if (!side && ['canyon', 'gap'].includes(chapterAt(leg, s) ?? '')) continue; // three seconds of quiet
    const big = neon < 12 && (i % 5 === 0 || (!side && i % 2 === 0)), what = big ? 'neon' : !side || i % 4 === 2 ? 'mark' : 'blade';
    out.push({ s, side: side ?? first, what, no: big ? (start + neon++ * 5) % 12 : what === 'mark' ? marks++ : i, back: !side });
  }
  return out;
}

/** Bent glass on a steel frame, standing on a roof and seen from a long way off. */
export function neon(t: Lot, art: SignArt, faces: 'n' | 'a', o: number, e: number, y: number, w: number, r: Rng): void {
  const seed = shift(r, 0.4), lift = 1.5, h = w / art.ratio, turn = faces === 'n' ? 0 : Math.PI * 0.2, co = Math.cos(turn), se = Math.sin(turn), P = (u: number, back: number, up: number): [number, number, number] => [o + co * u * w + se * back, e - se * u * w + co * back, y + up];
  t.sign(art, faces, o, e, y + lift, w, 1, seed).use({ color: [0.24, 0.22, 0.32], kind: K.METAL });
  for (const u of [-0.4, -0.13, 0.13, 0.4]) { t.bar(P(u, 0.25, 0), P(u, 0.25, lift + h * 0.94), 0.2); t.bar(P(u, 0.3, lift + h * 0.72), P(u, 2.8, 0), 0.15); }
  for (const k of [0.12, 0.5, 0.88]) t.bar(P(-0.45, 0.3, lift + h * k), P(0.45, 0.3, lift + h * k), 0.13); t.bar(P(-0.42, 0.25, 0.1), P(-0.13, 0.25, lift), 0.12).bar(P(0.42, 0.25, 0.1), P(0.13, 0.25, lift), 0.12);
  const q = P(0, -0.7, lift + h / 2); t.as(seed).light(q[0], q[1], q[2], shade(art.light, 0.1), w * 0.7);
}
/** Where there is only water, trees or low roofs: a sign on a steel mast from the ground, up over the treetops. */
export function mast(site: Site, c: Shout, open: (side: -1 | 1, s: number) => boolean, built: { side: number; a: number; b: number }[]): void {
  const { leg, rng: r } = site, art = artOf(site, c) ?? r.pick(site.signs.tall.filter((a) => a.vivid)), w = c.what === 'neon' ? 8 : c.what === 'mark' ? (art.ratio > 1.4 ? 8 : 6) : 2.9, h = w / art.ratio, o = 0.7 + w / 2;
  for (const side of open(c.side, c.s) ? [-c.side, c.side] : [c.side, -c.side]) for (const ds of [0, -9, 9, -18, 18]) {
    const s = c.s + ds, f = leg.at(s), d = side * (f.half + 3.6); if (s < site.from + 4 || s > site.to - 4 || built.some((b) => b.side === side && s > b.a - 2 && s < b.b + 7) || leg.inTunnel(s) || !site.free(s, d, side as -1 | 1, w + 2, 5)) continue;
    const t = site.lot(s, d, side as -1 | 1), y = r.range(3.4, 5.2); if (!site.clear(t, o, 0, w / 2 + 1)) continue;
    const seed = shift(r, 0.4); t.sign(art, 'n', o, -0.7, y, w, 1, seed).use({ color: STEEL, kind: K.METAL }); const legs = [0.9, 2.1] as const, top = y + h * 0.92; // two legs close together by the road, the sign held out from them
    for (const u of legs) t.bar([u, 0, t.ground], [u, 0, top], 0.34); for (const k of [0.12, 0.5, 0.88]) t.bar([0.7, -0.3, y + h * k], [0.5 + w, -0.3, y + h * k], 0.2);
    for (let z = t.ground + 1, k = 0; z < y - 1.5; z += 3.4, k++) t.bar([legs[k % 2]!, 0, z], [legs[(k + 1) % 2]!, 0, Math.min(z + 3.4, y)], 0.14);
    t.box(o - w * 0.46, o + w * 0.46, -0.6, 0.5, y - 0.28, y - 0.16, 'nrftb'); t.as(seed).light(o, -1.4, y + h / 2, shade(art.light, 0.1), w * 0.8); return;
  }
}
/** Which picture a call wants on its roof. */
export const artOf = (site: Site, c: Shout): SignArt | null => {
  if (c.what === 'neon') return site.signs.roof[c.no]!; if (c.what === 'blade') return null; const all = site.signs.square.filter((a) => a.vivid); return (c.no % 2 ? site.poster() : null) ?? all[(c.no >> 1) % all.length]!; // every other one a painted hoarding
};
/** A board as tall as three storeys, out over the pavement where the whole street can read it. */
export function banner(site: Site, t: Lot, l: number, y1: number, r: Rng, solid = r.chance(0.7), art = r.pick(site.signs.tall.filter((a) => a.vivid && a.neon !== solid))): void {
  const seed = shift(r, 0.35), w = r.range(2.6, 3.1), h = w / art.ratio, y = Math.max(0.9, Math.min(y1 - h - 0.3, r.range(1.4, 4.5))), e = -l / 2 + 0.4; t.blade(art, 0, e, y, w, 1, seed);
  t.use({ color: STEEL, kind: K.METAL }).bar([0, e, y + h + 0.3], [-w, e, y + h + 0.1], 0.12); t.as(seed).light(-w / 2, e - 0.7, y + h * 0.5, shade(art.light, 0.2), 5);
}

const RED: Rgb = [1, 0.24, 0.09];
/** One paper lantern. */
const lamp = (t: Lot, o: number, e: number, y: number, k: number, c: Rgb = RED): void => { t.use({ color: c, glow: 0.9 }).tube(o, e, y - 0.42 * k, y, 0.3 * k, 0.3 * k, 6, false).use({ color: DARK }).tube(o, e, y, y + 0.07 * k, 0.2 * k, 0.2 * k, 6); };

/** A bar on every floor, eaves along the pavement, lanterns under the eaves. */
export function bar(site: Site, t: Lot, p: Plot, r: Rng): number {
  const H = 3.1, n = r.int(6, 8), y0 = t.ground, y1 = y0 + n * H, color = r.pick([WALLS[1]!, WALLS[4]!, WALLS[7]!, WALLS[10]!, WALLS[0]!]), seed = r.next(), g = site.signs, z = -p.l / 2, L = t.side > 0;
  t.use({ color, kind: K.SHOPS, seed, glow: 0.93 }).sides(0, p.w, z, p.l / 2, y0, y1, 'rn', [Math.max(1, Math.round(p.l / 4)), Math.max(1, Math.round(p.w / 4)), n]); t.use({ color: shade(color, 0.8), kind: K.WALL, seed }).sides(0, p.w, z, p.l / 2, y0, y1, 'fo').box(-0.1, p.w + 0.1, z - 0.1, p.l / 2 + 0.1, y1, y1 + 0.7);
  // Tiled eaves just above the parapet of the road, a row of lanterns, a split curtain in the door of the first bar.
  const y = 2.7 + r.range(0, 0.7), dye: Rgb = r.pick([[0.56, 0.12, 0.09], [0.12, 0.2, 0.42], [0.66, 0.42, 0.14]] as Rgb[]); t.use({ color: [0.2, 0.22, 0.32], kind: K.ROOFTILE, seed: 0.2, glow: 0.05 }).flat(-1.7, 0, z, p.l / 2, y, y + 0.75).use({ color: [0.62, 0.26, 0.12], kind: K.WOOD, glow: 0.25 }).box(-1.7, -1.55, z, p.l / 2, y - 0.16, y, 'nrb');
  const big = g.lantern[r.int(0, 1)]!; for (let e = z + 0.7, i = 0; e < p.l / 2 - 0.3; e += 1.25, i++) lamp(t, -1.4, e, y - 0.22, 1.05, i % 4 === 2 ? [1, 0.7, 0.34] : RED); t.light(-1.6, 0, y - 0.5, [0.46, 0.13, 0.04], p.l * 0.55);
  t.use({ color: dye, kind: K.PLAIN, glow: 0.22, sway: 0.05, seed: r.next() }); for (let i = 0; i < 4; i++) { const e = -1.6 + i * 0.82; t.wall(L ? [-0.12, e + 0.74] : [-0.12, e], L ? [-0.12, e] : [-0.12, e + 0.74], y - 1.5, y - 0.3); }
  t.sign(big, 'n', -1.15, z - 0.12, 0.7, 1.15, 0.9, 0.92); // the big one with the shop's word on it
  const art = r.pick(g.tall.filter((a) => a.vivid)), w = r.range(1.2, 1.6), h = w / art.ratio; if (y + 1 + h < y1 + 2.5) { t.blade(art, 0, z + 0.4, y + 1, w, 0.95, 0.92); if (r.chance(0.5)) t.light(-w / 2, z - 0.4, y + 1 + h / 2, shade(art.light, 0.2), 3.2); }
  if (r.chance(0.55)) t.sign(r.pick(g.wide.filter((a) => a.vivid)), 'r', -0.14, 0.6, y + 1.2, Math.min(p.l * 0.8, 5), 0.85, 0.92); if (r.chance(0.6)) tank(t, p.w * 0.6, r.range(-1, 1), y1 + 0.4, r); return y1 + 0.7;
}
/** Lanterns right across the road from post to post, well over the lorries. */
export function* strings(site: Site): Generator<void, void> {
  const { leg, from, to } = site, near = crossings(leg);
  for (let s = from + 14; s < to - 6; s += 33) {
    if (near.some((c) => Math.abs(c.s - s) < 34) || leg.inTunnel(s)) continue; yield;
    const t = site.lot(s, 0, 1), D = leg.at(s).half + 4.1, top = 9.4; if (!site.clear(t, D, 0, 0.3) || !site.clear(t, -D, 0, 0.3)) continue;
    t.use({ color: [0.3, 0.2, 0.24], kind: K.METAL }); for (const d of [-D, D]) t.tube(d, 0, t.ground, top + 0.5, 0.2, 0.13, 6);
    const n = 15, y = (k: number): number => top - 1.7 * 4 * k * (1 - k); let last: [number, number, number] = [-D, 0, top];
    for (let i = 1; i <= n + 1; i++) { const k = i / (n + 1), at: [number, number, number] = [-D + 2 * D * k, 0, y(k)]; t.use({ color: DARK }).bar(last, at, 0.06); last = at; if (i <= n) lamp(t, at[0], 0, at[2] - 0.1, 1.35, i % 5 === 3 ? [1, 0.72, 0.36] : RED); if (i % 4 === 0) t.light(at[0], 0, at[2] - 0.4, [0.42, 0.11, 0.04], 3); }
  }
}

/** Radio parts, valves, television sets: a board on every storey, one down the corner, and something in tubes on the roof. */
export function* electronics(site: Site, t: Lot, p: Plot, r: Rng, top: SignArt | null, wide = 1): Generator<void, void> {
  const H = 3.4, n = top ? r.int(7, 8) : r.int(8, 12), y0 = t.ground, y1 = y0 + n * H, color = r.pick([WALLS[2]!, WALLS[3]!, WALLS[8]!, WALLS[9]!, WALLS[5]!]), seed = r.next(), g = site.signs, z = -p.l / 2, order = r.int(0, 7), rim = r.pick([[0.2, 0.9, 1], [1, 0.3, 0.5], [1, 0.75, 0.2], [0.35, 1, 0.6]] as Rgb[]);
  t.use({ color, kind: K.SHOPS, seed, glow: 0.74 }).sides(0, p.w, z, p.l / 2, y0, y1, 'rn', [Math.max(1, Math.round(p.l / 4.6)), Math.max(1, Math.round(p.w / 4.6)), n]); t.use({ color: shade(color, 0.8), kind: K.WALL, seed }).sides(0, p.w, z, p.l / 2, y0, y1, 'fo').box(-0.12, p.w + 0.12, z - 0.12, p.l / 2 + 0.12, y1, y1 + 0.9); yield;
  for (let i = 5, k = 0; i < n; i++, k++) { const y = y0 + i * H - 0.35, art = g.part[(order + k * 3) % 8]!, w = Math.min(p.l * 0.94, 7.6); if (k % 2 === 0) t.sign(art, 'r', -0.2, 0, y, w, 0.68, r.next() * 0.9); else t.sign(art, 'n', Math.min(p.w * 0.5, 3.6), z - 0.16, y, Math.min(p.w * 0.9, 6.6), 0.7, r.next() * 0.9); }
  for (let i = 0, y = 1.4 + r.range(0, 1); i < 4 && y < y1 - 1; i++, y += 1.12) { const a = g.part[(order + 1 + i * 5) % 8]!; t.blade(a, 0, z + 0.4, y, 2.5, 0.72, r.next() * 0.9); } yield;
  banner2(site, t, p, y1, r); const rs = r.next() * 0.85; t.use(glassTube(rim, rs)); for (const u of [0.3, 0.75]) t.box(-0.26, -0.12, z, p.l / 2, y1 + u, y1 + u + 0.13, 'rb').box(-0.12, p.w, z - 0.26, z - 0.12, y1 + u, y1 + u + 0.13, 'nb'); t.as(rs).light(-0.4, z, y1 + 0.5, shade(rim, 0.16), 4);
  if (top) neon(t, top, 'n', Math.min(p.w * 0.45, 5), z + 1.2, y1 + 0.7, Math.min(p.w * 0.95, 11.5) * wide, r); else if (r.chance(0.7)) tank(t, p.w * 0.6, 1, y1 + 0.5, r);
}
const banner2 = (site: Site, t: Lot, p: Plot, y1: number, r: Rng): void => { const a = r.pick([13, 21, 25, 30, 1].map((i) => site.signs.tall[i]!)), w = 1.7, h = w / a.ratio; if (y1 > 8 + h * 0.4) t.blade(a, 0, p.l / 2 - 0.6, Math.min(y1 - h - 0.2, 6.2), w, 0.78, r.next() * 0.9); };

/** Twenty storeys of everybody gone home, close on both sides: one cleaner, one insomniac, the moon at the end. */
export function* canyon(t: Lot, p: Plot, r: Rng): Generator<void, void> {
  const H = 3.6, n = r.int(13, 20), y0 = t.ground, y1 = y0 + n * H, color = r.pick([WALLS[3]!, WALLS[9]!, WALLS[5]!, WALLS[2]!]), seed = r.next(), z = -p.l / 2;
  t.use({ color, kind: K.OFFICE, seed, glow: r.range(0.36, 0.5) }).sides(0, p.w, z, p.l / 2, y0, y1, 'nrfo', [Math.round(p.l / 3.6), Math.round(p.w / 3.6), n]); yield;
  t.use({ color: shade(color, 1.1), kind: K.WALL, seed }); for (let e = z; e <= p.l / 2 + 0.1; e += p.l / Math.max(2, Math.round(p.l / 7.2))) t.box(-0.7, 0, e - 0.45, e + 0.45, y0, y1 + 1.2, 'nrf'); t.box(-0.75, p.w + 0.1, z - 0.1, p.l / 2 + 0.1, y1, y1 + 1.6);
  // A lobby left lit at the level of the road, and its light on the deck.
  t.use({ color: [0.92, 0.6, 0.32], glow: 0.36 }).wall(t.side > 0 ? [-0.06, 3.2] : [-0.06, -3.2], t.side > 0 ? [-0.06, -3.2] : [-0.06, 3.2], 0.2, 3.3).use({ color: WARM, glow: 0.8 }); for (const e of [-2.1, 0, 2.1]) t.box(-0.09, -0.06, e - 0.4, e + 0.4, 2.85, 3, 'r');
  t.use({ color: DARK }).box(-0.1, -0.06, -2.4, 0.2, 0.2, 1.3, 'r').box(-0.1, -0.06, -1.5, -1, 1.3, 1.75, 'r').box(-0.1, -0.06, 2.1, 2.5, 0.2, 1.1, 'r').box(-0.1, -0.06, 1.8, 2.8, 1.1, 2.1, 'r'); for (const e of [-3.2, -1.07, 1.07, 3.2]) t.box(-0.16, -0.05, e - 0.08, e + 0.08, 0.2, 3.35, 'nrf'); t.light(-1, 0, 2, [0.2, 0.13, 0.06], 5);
}
