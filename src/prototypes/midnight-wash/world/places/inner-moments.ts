import type { Rng } from '../../core/rng';
import type { Leg } from '../../core/leg';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { crossings, walled } from '../road/layout';
import { landmarks, quarter } from './inner';
import { house, tank } from './inner-buildings';
import { DARK, PALE, SODIUM, STEEL, WALLS, WARM, fixed, shade, type Lot, type Site } from './inner-kit';
import type { SignArt } from './inner-signs';
import { GREEN, broad, root } from './touge-plants';

/**
 * Small things worth noticing, one at a time, each lit in a dark stretch so the eye finds it: a room with somebody in it, a shrine on a roof, a noodle
 * cart on a terrace, a cat, a beer garden. They stand halfway between landmarks, never two together, and no kind of room comes twice on a leg.
 */
export type Moment = 'room' | 'shrine' | 'cart' | 'cat' | 'garden';
export interface Spot { s: number; side: -1 | 1; what: Moment; no: number }
const ORDER: Moment[] = ['cart', 'room', 'shrine', 'room', 'garden', 'cat', 'room'];
const known = new WeakMap<Leg, Spot[]>();
export function moments(leg: Leg): Spot[] {
  let out = known.get(leg); if (out) return out; known.set(leg, (out = []));
  const marks = landmarks(leg), edges = [90, ...marks.map((m) => m.s), leg.length - 90], cross = crossings(leg), start = Math.floor(fixed(leg, 'moment', 0) * ORDER.length), first = Math.floor(fixed(leg, 'scene', 0) * 8); let n = 0, rooms = 0;
  for (let i = 0; i + 1 < edges.length; i++) {
    const a = edges[i]!, b = edges[i + 1]!, count = b - a > 520 ? 2 : b - a > 190 ? 1 : 0;
    for (let k = 0; k < count; k++) {
      const aim = a + ((b - a) * (k + 1)) / (count + 1), bend = leg.at(Math.max(1, aim - 45)).curv, prefer: -1 | 1 = Math.abs(bend) > 0.0012 ? (bend > 0 ? -1 : 1) : fixed(leg, 'near', n) < 0.62 ? -1 : 1; // on the outside of a bend it lies straight ahead of you
      const fits = (s: number, side: -1 | 1): boolean => {
        const q = quarter(leg, Math.floor(s / 160), side), f = leg.at(s); if (q === 'canal' || q === 'grove' || Math.floor((s - 14) / 160) !== Math.floor((s + 14) / 160)) return false;
        return Math.abs(f.curv) < 0.007 && !leg.spec.tunnels.some(([t0, t1]) => s > t0 - 60 && s < t1 + 90) && cross.every((c) => Math.abs(c.s - s) > 70) && [-80, -50, -20, 0, 12].every((o) => walled(leg, s + o, side) !== 'clear');
      };
      search: for (const o of [0, 20, -20, 40, -40, 60, -60]) for (const side of [prefer, -prefer as -1 | 1]) if (aim + o > a + 70 && aim + o < b - 70 && fits(aim + o, side)) { const what = ORDER[(start + n) % ORDER.length]!; out.push({ s: aim + o, side, what, no: what === 'room' ? (first + rooms++ * 3) % 8 : n }); n++; break search; }
    }
  }
  return out;
}

/** The ground a moment needs (out from the road, half along it), so nothing else is built there. */
export const SPACE: Record<Moment, [number, number]> = { room: [9, 9], shrine: [9, 10], cart: [14, 13.5], cat: [8, 8], garden: [11, 11] };

export function* dressMoment(site: Site, m: Spot, r: Rng): Generator<void, void> {
  const t = site.lot(m.s, m.side * (site.leg.at(m.s).half + 4), m.side); if (!site.clear(t, SPACE[m.what][0], 0, SPACE[m.what][1])) return;
  if (m.what === 'room') room(site, t, m.no, r); else if (m.what === 'shrine') yield* shrine(site, t, r); else if (m.what === 'cart') yield* cart(site, t, r); else if (m.what === 'cat') cat(site, t, r); else yield* garden(site, t, r);
}

/** A cut-out figure standing up, facing the oncoming driver (or half-way to the road). (o, e, y) = its middle foot. */
export const cel = (t: Lot, art: SignArt, faces: 'n' | 'a' | 'r', o: number, e: number, y: number, w: number, lit = 0.5, flip = false): Lot => t.sign(flip ? { ...art, uv: [art.uv[2], art.uv[1], art.uv[0], art.uv[3]] } : art, faces, o, e, y, w, lit);
/** Steam going up: painted, cut out, always moving. Foot at (o, e, y). */
export function steam(t: Lot, o: number, e: number, y: number, w: number, h: number, lit: Rgb = [0.5, 0.5, 0.62], glow = 0.3, seed = 0.4): void {
  const c = 0.81 * (w / 2), n = 0.59 * (w / 2), L = t.side > 0; t.use({ color: lit, kind: K.STEAM, glow, seed }).wall(L ? [o - c, e + n] : [o + c, e - n], L ? [o + c, e - n] : [o - c, e + n], y, y + h, [-1, 0, 1, 1]);
}
/** A block of town whose flat top is a stage: dark, so what stands on it is what you see. */
function block(t: Lot, w: number, l: number, top: number, color: Rgb, r: Rng): void {
  const n = Math.max(2, Math.round((top - t.ground) / 3.1)); t.use({ color, kind: K.WINDOWS, seed: r.next(), glow: 0.1 }).sides(0, w, -l / 2, l / 2, t.ground, top, 'nrfo', [Math.round(l / 3.4), Math.round(w / 3.4), n]);
  t.use({ color: shade(color, 0.62), kind: K.WALL, seed: r.next() }).flat(0, w, -l / 2, l / 2, top);
}
const parapet = (t: Lot, w: number, l: number, y: number, color: Rgb, h = 0.7): void => { t.use({ color, kind: K.WALL, seed: 0.4 }).box(0, 0.25, -l / 2, l / 2, y, y + h).box(w - 0.25, w, -l / 2, l / 2, y, y + h).box(0.25, w - 0.25, -l / 2, -l / 2 + 0.25, y, y + h * 0.5).box(0.25, w - 0.25, l / 2 - 0.25, l / 2, y, y + h); };
/** A patch of ground under a lamp. */
export const pool = (t: Lot, o: number, e: number, y: number, rad: number, c: Rgb, glow: number): void => { t.use({ color: c, kind: K.STEAM, glow, seed: 0.4 }); t.m.near(t.s + e, t.d + t.side * o, y); t.m.quad(t.at(o - rad, e - rad, y), t.at(o + rad, e - rad, y), t.at(o + rad, e + rad, y), t.at(o - rad, e + rad, y), { uv: [9, -1, 11, 1] }); };
const pot = (t: Lot, o: number, e: number, y: number, r: Rng): void => { t.use({ color: r.pick([[0.52, 0.24, 0.16], [0.24, 0.34, 0.5], [0.6, 0.56, 0.48]] as Rgb[]), kind: K.PLASTER, seed: r.next() }).tube(o, e, y, y + 0.42, 0.2, 0.28, 6); const [x, yy, z] = t.at(o, e, y + 0.3); root(t.s + e, t.d + t.side * o, y + 0.3, yy); broad(t.m, r, x, yy, z, r.range(1.1, 1.7), GREEN.shrub, { near: false }); };

/** Everyone else has gone home. One window, as big as a cinema screen, and somebody in it. */
function room(site: Site, t: Lot, no: number, r: Rng): void {
  const art = site.signs.room[no]!, w = 13.5, l = 13, y0 = 0.7, y1 = 9.4, wall = r.pick([WALLS[2]!, WALLS[3]!, WALLS[5]!, WALLS[1]!]), z = -l / 2, W = 9, h = W / art.ratio, o = 5.4, lit = shade(art.light, 1);
  t.use({ color: wall, kind: K.WALL, seed: r.next() * 0.2 + 0.4 }).sides(0, w, -l / 2, l / 2, t.ground, y1, 'nfo'); t.use({ color: wall, kind: K.WINDOWS, seed: r.next(), glow: 0.05 }).sides(0, w, -l / 2, l / 2, t.ground, y1, 'r', [4, 4, 7]);
  t.use({ color: shade(wall, 0.7), kind: K.WALL }).flat(0, w, -l / 2, l / 2, y1).box(-0.2, w + 0.2, -l / 2 - 0.2, l / 2 + 0.2, y1, y1 + 0.5);
  t.sign(art, 'n', o, z - 0.06, y0 + 1.1, W, 0.66, r.next() * 0.9);
  // Frame, sill, an awning over it, and what the light does outside.
  t.use({ color: shade(wall, 0.5), kind: K.METAL }).box(o - W / 2 - 0.2, o + W / 2 + 0.2, z - 0.55, z, y0 + 0.86, y0 + 1.1, 'nrotb').box(o - W / 2 - 0.2, o - W / 2, z - 0.2, z, y0 + 1.1, y0 + 1.1 + h, 'nro').box(o + W / 2, o + W / 2 + 0.2, z - 0.2, z, y0 + 1.1, y0 + 1.1 + h, 'nro');
  t.use({ color: r.pick([[0.62, 0.2, 0.14], [0.16, 0.36, 0.34], [0.7, 0.5, 0.2]] as Rgb[]), kind: K.CORRUGATED, glow: 0.1 }).box(o - W / 2 - 0.4, o + W / 2 + 0.4, z - 1.1, z, y0 + 1.3 + h, y0 + 1.5 + h, 'nrotb');
  for (let i = 0; i < 4; i++) if (r.chance(0.75)) pot(t, o - 2.8 + i * 1.8, z - 0.34, y0 + 1.1, r);
  t.light(o, z - 1.6, y0 + 3.2, shade(lit, 0.022), 10).light(0.4, z - 3, 0.6, shade(lit, 0.1), 9, 1); tank(t, w * 0.6, 2, y1 + 0.3, r);
  const ivy = site.signs.mural[r.chance(0.5) ? 0 : 3]!; cel(t, { ...ivy, uv: [ivy.uv[0], ivy.uv[3], ivy.uv[2], ivy.uv[1]] }, 'n', w - 1.9, z - 0.05, y1 - 5.6, 3.6, 0.1);
}

/** On top of an ordinary building, a god has kept his address: red gate, two foxes, a light left on. */
function* shrine(site: Site, t: Lot, r: Rng): Generator<void, void> {
  const w = 13, l = 17, y = 0.5, red: Rgb = [0.78, 0.17, 0.07], g = site.signs.figure; block(t, w, l, y, WALLS[9]!, r); parapet(t, w, l, y, WALLS[9]!, 0.55); yield;
  // Gate: two posts, a tie, a curved lintel with a black cap.
  const gate = (o: number, e: number, k: number, glow: number): void => { t.use({ color: red, kind: K.PLAIN, glow }).tube(o - 1.5 * k, e, y, y + 3.5 * k, 0.19 * k, 0.16 * k, 7).tube(o + 1.5 * k, e, y, y + 3.5 * k, 0.19 * k, 0.16 * k, 7).box(o - 1.95 * k, o + 1.95 * k, e - 0.1 * k, e + 0.1 * k, y + 2.65 * k, y + 2.9 * k, 'nrfotb'); t.box(o - 2.2 * k, o + 2.2 * k, e - 0.17 * k, e + 0.17 * k, y + 3.4 * k, y + 3.68 * k, 'nrfotb').use({ color: DARK }).box(o - 2.4 * k, o + 2.4 * k, e - 0.24 * k, e + 0.24 * k, y + 3.68 * k, y + 3.84 * k, 'nrfotb'); };
  gate(5, -4.6, 1.28, 0.34); gate(5, -1.8, 1.06, 0.26); gate(5, 0.4, 0.94, 0.3);
  // The house of the god: a box on a plinth, light behind its lattice, a tiled roof with a lift to it.
  t.use({ color: [0.5, 0.48, 0.52], kind: K.STONE }).box(2.9, 7.1, 2.6, 6.8, y, y + 0.8).use({ color: [0.46, 0.2, 0.12], kind: K.WOOD, seed: 0.3 }).box(3.4, 6.6, 3.2, 6.4, y + 0.8, y + 3.2);
  const L = t.side > 0; t.use({ color: [1, 0.62, 0.26], glow: 0.9 }).wall(L ? [3.9, 3.17] : [6.1, 3.17], L ? [6.1, 3.17] : [3.9, 3.17], y + 1.1, y + 2.8); t.use({ color: [0.3, 0.12, 0.08] }); for (let i = 0; i < 6; i++) t.box(3.9 + i * 0.42, 3.98 + i * 0.42, 3.08, 3.14, y + 1.1, y + 2.8, 'n'); t.box(3.9, 6.1, 3.06, 3.12, y + 1.9, y + 2, 'n');
  t.use({ color: [0.17, 0.32, 0.32], kind: K.ROOFTILE, seed: 0.3, glow: 0.05 }).flat(2.3, 5, 2, 7.2, y + 3, y + 4.7).flat(5, 7.7, 2, 7.2, y + 4.7, y + 3); t.use({ color: [0.62, 0.3, 0.14], kind: K.WOOD, glow: 0.12 }); t.m.near(t.s, t.d, y + 4); t.m.quad(t.at(2.6, 2.3, y + 3.05), t.at(7.4, 2.3, y + 3.05), t.at(5, 2.3, y + 4.6), t.at(5, 2.3, y + 4.6)); yield;
  cel(t, g.fox, 'n', 2.5, 1.7, y, 1.35, 0.5); cel(t, g.fox, 'n', 7.6, 1.7, y, 1.35, 0.5, true);
  for (const o of [1.9, 8.2]) { t.use({ color: [0.52, 0.5, 0.54], kind: K.STONE }).tube(o, -2.6, y, y + 1.3, 0.22, 0.18, 6).tube(o, -2.6, y + 1.9, y + 2.25, 0.52, 0.1, 6).use({ color: [1, 0.66, 0.3], glow: 1 }).tube(o, -2.6, y + 1.3, y + 1.9, 0.27, 0.3, 6); t.light(o, -2.9, y + 1.6, [0.95, 0.48, 0.17], 2); }
  for (let i = 0; i < 5; i++) { const e = -6.6 + i * 2.6; t.use({ color: STEEL }).bar([10.6, e, y], [10.6, e, y + 3.4], 0.08).use({ color: [0.8, 0.14, 0.08], kind: K.PLAIN, glow: 0.16, sway: 0.2, seed: r.next() }).wall(L ? [10.6, e] : [11.4, e], L ? [11.4, e] : [10.6, e], y + 0.7, y + 3.3); }
  pool(t, 5, 0.6, y + 0.03, 6.2, [1, 0.52, 0.22], 0.55); t.light(5, 1.4, y + 2.4, [0.3, 0.12, 0.04], 5, 1); yield;
  const [x, yy, z] = t.at(10.2, 5.2, y); root(t.s + 5, t.d + t.side * 10, y, yy); broad(t.m, r, x, yy, z, 8.5, GREEN.camphor, { near: true });
}

/** Where the town climbs a little hill, a terrace with one lamp on it and the last noodle cart of the night. */
function* cart(site: Site, t: Lot, r: Rng): Generator<void, void> {
  const y = -0.1, w = 25, l = 27, g = site.signs, stone: Rgb = [0.33, 0.33, 0.39];
  t.use({ color: stone, kind: K.STONE, seed: 0.4 }).box(0, w, -l / 2, l / 2, t.ground, y, 'nrfo').use({ color: [0.24, 0.23, 0.29], kind: K.PLASTER, seed: 0.3 }).flat(0, w, -l / 2, l / 2, y).use({ color: STEEL, kind: K.METAL });
  for (let e = -l / 2 + 1; e < l / 2; e += 2.8) t.bar([0.4, e, y], [0.4, e, y + 0.9], 0.08); t.bar([0.4, -l / 2, y + 0.9], [0.4, l / 2, y + 0.9], 0.07); yield;
  // Behind it an old garden wall with ivy, and houses going to sleep above.
  t.use({ color: [0.46, 0.4, 0.42], kind: K.PLASTER, seed: 0.7 }).box(3, 17, 8.6, 9.1, y, y + 3).use({ color: [0.17, 0.24, 0.34], kind: K.ROOFTILE, seed: 0.2 }).flat(2.7, 17.3, 8.2, 8.85, y + 2.95, y + 3.4).flat(2.7, 17.3, 8.85, 9.5, y + 3.4, y + 2.95);
  cel(t, g.mural[3]!, 'n', 15, 8.5, y, 2.5, 0.12); cel(t, g.figure.cat, 'n', 12.2, 8.55, y + 3.3, 0.85, 0.16);
  for (const [o, e] of [[19.5, -5], [20, 4.4]] as const) { const h = site.lot(t.s + e, t.d + t.side * o, t.side); house(h, { w: 9, l: 7.6 }, r.int(6, 7), r, 0.25); } yield;
  t.use({ color: STEEL, kind: K.METAL }).tube(12.6, 2.4, y, y + 6.6, 0.12, 0.09, 6).bar([12.6, 2.4, y + 6.4], [10.9, 1.6, y + 6.8], 0.1).use({ color: [1, 0.86, 0.6], glow: 1 }).tube(10.9, 1.6, y + 6.45, y + 6.7, 0.42, 0.2, 7); t.light(10.9, 1.4, y + 6.5, [1, 0.6, 0.26], 2.2);
  pool(t, 8.4, 0, y + 0.04, 7.5, [1, 0.54, 0.22], 0.9);
  t.use({ color: [0.36, 0.17, 0.12], kind: K.WOOD }).box(5.4, 10.6, 1.4, 3.1, y + 0.5, y + 2.6, 'rfo'); cel(t, g.figure.cart, 'a', 7.6, 0.4, y, 6.4, 0.7); t.light(9.3, -1.2, y + 2, [0.6, 0.13, 0.05], 1.6).light(7, -1, y + 1.9, [0.17, 0.09, 0.03], 6, 1); steam(t, 8.2, 0.2, y + 2.7, 2.6, 4.2, [0.86, 0.66, 0.5], 0.34); yield;
  t.use({ color: [0.24, 0.38, 0.52], kind: K.PLASTER }).box(2.6, 4.4, -6.8, -6.3, y + 0.4, y + 0.52, 'nrotb').box(2.6, 2.75, -6.8, -6.3, y, y + 0.4).box(4.25, 4.4, -6.8, -6.3, y, y + 0.4);
  const [x, yy, z] = t.at(16.4, -1.4, y); root(t.s, t.d + t.side * 16, y, yy); broad(t.m, r, x, yy, z, 11.5, GREEN.broad, { near: true, lean: [-t.c * t.side * 2.2, -t.n * t.side * 2.2] });
}

/** A landlady's rooms on a roof, a paper window, and the only one awake. */
function cat(site: Site, t: Lot, r: Rng): void {
  const w = 14, l = 15, y = 0.4, wall: Rgb = WALLS[3]!, L = t.side > 0; block(t, w, l, y, wall, r); parapet(t, w, l, y, wall, 0.9);
  t.use({ color: [0.36, 0.26, 0.22], kind: K.WOOD, seed: 0.3 }).box(2.6, 9.6, 0.4, 6.4, y, y + 3.3, 'nrfo').use({ color: [0.2, 0.27, 0.36], kind: K.ROOFTILE, seed: 0.2 }).flat(1.6, 6.1, -0.7, 7.2, y + 3.1, y + 4.9).flat(6.1, 10.6, -0.7, 7.2, y + 4.9, y + 3.1); t.use({ color: [0.4, 0.28, 0.24], kind: K.WOOD }); t.m.quad(t.at(2.6, 0.4, y + 3.3), t.at(9.6, 0.4, y + 3.3), t.at(6.1, 0.4, y + 4.8), t.at(6.1, 0.4, y + 4.8));
  t.use({ color: [1, 0.72, 0.36], kind: K.SHOJI, glow: 0.62 }).wall(L ? [3.2, 0.36] : [7.6, 0.36], L ? [7.6, 0.36] : [3.2, 0.36], y + 0.5, y + 2.7, [0, 0, 1.6, 0.8]); t.light(5.4, -0.6, y + 1.7, [0.4, 0.23, 0.09], 5, 1);
  cel(t, site.signs.figure.cat, 'n', 4.6, -4.4, y + 1.35, 1.9, 0.1); t.use({ color: [0.34, 0.36, 0.42], kind: K.PLASTER }).box(3.2, 6.6, -4.6, -4.2, y, y + 1.35).use({ color: [0.2, 0.22, 0.3] }).box(3.1, 6.7, -4.7, -4.1, y + 1.28, y + 1.36);
  for (let i = 0; i < 3; i++) pot(t, 7.6 + i * 1.1, -4 + r.range(-0.4, 0.4), y, r); t.use({ color: STEEL, kind: K.METAL }).bar([10.8, -3, y], [10.8, -3, y + 2.2], 0.09).bar([10.8, 3, y], [10.8, 3, y + 2.2], 0.09).bar([10.8, -3, y + 2.1], [10.8, 3, y + 2.1], 0.05);
  for (const [i, c] of ([[0.78, 0.78, 0.74], [0.3, 0.42, 0.62], [0.78, 0.78, 0.74], [0.72, 0.3, 0.22]] as Rgb[]).entries()) t.use({ color: c, kind: K.PLAIN, sway: 0.14, seed: r.next() }).wall([10.8, -2.6 + i * 1.3], [10.8, -1.6 + i * 1.3], y + 0.9, y + 2.08);
}

/** Beer on the roof, July to September: three strings of lanterns and a joke somebody has just finished. */
function* garden(site: Site, t: Lot, r: Rng): Generator<void, void> {
  const w = 17, l = 21, y = 0.3, art = site.signs.figure.drinkers; block(t, w, l, y, WALLS[7]!, r); parapet(t, w, l, y, WALLS[7]!, 0.5); yield;
  t.use({ color: STEEL, kind: K.METAL }); for (const o of [0.8, 8.2, 15.6]) for (const e of [-9, 8.6]) t.bar([o, e, y], [o, e, y + 4.6], 0.12);
  const bulbs: Rgb[] = [[1, 0.24, 0.12], [1, 0.72, 0.36], [1, 0.24, 0.12], [1, 0.5, 0.16]];
  for (const [j, o] of [0.8, 8.2, 15.6].entries()) { for (let i = 0; i <= 9; i++) { const k = i / 9, e = -9 + k * 17.6, h = y + 4.5 - 3.2 * k * (1 - k), c = bulbs[(i + j) % 4]!; t.use({ color: c, glow: 0.92 }).tube(o, e, h - 0.62, h - 0.12, 0.23, 0.23, 6, false); if (i % 3 === j) t.light(o, e, h - 0.4, shade(c, 0.11), 2.2); if (i) { const p = (i - 1) / 9; t.use({ color: DARK }).bar([o, -9 + p * 17.6, y + 4.5 - 3.2 * p * (1 - p)], [o, e, h], 0.05); } } yield; }
  for (let i = 0; i < 8; i++) { const k = (i + 0.5) / 8, h = y + 4.5 - 2 * k * (1 - k), c = bulbs[i % 4]!; t.use({ color: c, glow: 0.92 }).tube(0.8 + k * 14.8, -9, h - 0.6, h - 0.1, 0.23, 0.23, 6, false); }
  pool(t, 7, -3.4, y + 0.04, 8, [1, 0.46, 0.18], 0.9); cel(t, art, 'n', 5.4, -5.2, y, 6.2, 0.6); cel(t, art, 'n', 10.4, 0.6, y, 5.8, 0.42, true); t.light(5.4, -5.6, y + 1.8, [0.16, 0.08, 0.03], 7, 1);
  t.use({ color: PALE, kind: K.PLASTER }).box(11, 15, 5, 8.6, y, y + 2.8).use({ color: WARM, glow: 0.8 }).wall(t.side > 0 ? [11.6, 4.96] : [14.4, 4.96], t.side > 0 ? [14.4, 4.96] : [11.6, 4.96], y + 1, y + 2.3); void SODIUM;
}
