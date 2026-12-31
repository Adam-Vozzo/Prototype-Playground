import type { Leg } from '../../core/leg';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { opposite } from '../road/layout';
import { REACH, bridges, shoreAt } from './bayshore';
import { DARK, PALE, RED, STEEL, fixed, shade, type Lot, type Site } from './inner-kit';
import { cel, steam } from './inner-moments';

/** What there is out on the dark water, one thing at a time: men fishing under a lamp, a boat full of lanterns, a red gate standing in the sea. */
export type Sight = 'fishermen' | 'boat' | 'gate';
/** The first on every leg is one you would point at; the men fishing come second. */
const ORDER: Sight[][] = [['gate', 'fishermen', 'boat'], ['boat', 'fishermen', 'gate']];
interface Spot { s: number; side: -1 | 1; what: Sight }
const known = new WeakMap<Leg, Spot[]>();
export function sights(leg: Leg): Spot[] {
  let out = known.get(leg); if (out) return out; known.set(leg, (out = []));
  const order = ORDER[fixed(leg, 'sight', 0) < 0.5 ? 0 : 1]!, sea = (s: number, side: -1 | 1, reach: number): boolean => [-1, -0.4, 0, 0.5, 1].every((o) => { const w = shoreAt(leg, Math.max(1, s + o * reach), side); return w === 'sea' || w === 'ships'; });
  // Well inside one chunk, clear of the bridges, on the side with nothing in front of the water. If a leg has no such place, a bend or a nearer pylon will do.
  for (const [bend, reach, room] of [[0.004, 60, 30], [0.009, 40, -60]] as const) if (!out.length) for (let s = (leg.twin ? 960 : 200) + fixed(leg, 'sight', 1) * 160; s < leg.length - 380; s += 20) {
    const at = Math.floor(s / 160) * 160 + 80;
    if (at < s - 90 || bridges(leg).some((b) => Math.abs(b - at) < REACH + room) || leg.spec.tunnels.some(([a, b]) => at > a - 120 && at < b + 120) || Math.abs(leg.at(at).curv) > bend) continue;
    const side = sea(at, -1, reach) ? -1 : sea(at, 1, reach) && !opposite(leg, at) && !opposite(leg, at - 90) ? 1 : 0; if (!side || out.some((p) => Math.abs(p.s - at) < 420)) continue;
    out.push({ s: at, side, what: order[out.length % 3]! }); s = at + 520;
  }
  return out;
}

export function dressSight(site: Site, p: Spot): void {
  const { leg } = site, near = 6, t = site.lot(p.s, p.side * (leg.at(p.s).half + near), p.side); if (!site.clear(t, 24, 0, 12)) return;
  if (p.what === 'fishermen') fishermen(site, t); else if (p.what === 'boat') boat(site, t); else gate(site, t);
}

function fishermen(site: Site, t: Lot): void {
  const y = -0.7, g = t.ground, stone: Rgb = [0.4, 0.39, 0.42];
  // A breakwater coming in from nowhere, with its feet in concrete jacks.
  t.use({ color: stone, kind: K.CONCRETE, seed: 0.4 }).box(9, 46, -3, 3, g - 1, y).use({ color: shade(stone, 0.8), kind: K.CONCRETE }).box(9, 46, 2.3, 3, y, y + 0.5);
  for (let o = 8; o < 47; o += 3.1) { const k = fixed(site.leg, 'jack', Math.round(o * 10)); t.use({ color: shade(stone, 0.62 + k * 0.3), kind: K.CONCRETE, seed: k }).bar([o - 1.3, -5.6 + k, g - 0.6], [o + 1.2, -4, g + 2.8], 1).bar([o + 1.4, -5.8, g - 0.4], [o - 0.8, -3.6 - k, g + 2.4], 1); }
  t.use({ color: STEEL, kind: K.METAL }).tube(14.2, 1.6, y, y + 7, 0.16, 0.11, 6).bar([14.2, 1.6, y + 6.8], [16.4, -0.4, y + 7.3], 0.13).use({ color: [1, 0.86, 0.6], glow: 1 }).tube(16.4, -0.4, y + 6.9, y + 7.2, 0.5, 0.24, 7); t.lightOver(16.4, -0.6, y + 7, [1, 0.62, 0.28], 2.6).light(17, -1, y + 2.4, [0.16, 0.09, 0.04], 8, 1);
  t.use({ color: [1, 0.56, 0.24], kind: K.STEAM, glow: 0.8, seed: 0.4 }); t.m.near(t.s, t.d + t.side * 17, y); t.m.quad(t.at(10.5, -3, y + 0.05), t.at(24.5, -3, y + 0.05), t.at(24.5, 3, y + 0.05), t.at(10.5, 3, y + 0.05), { uv: [9, -0.45, 11, 0.45] });
  cel(t, site.signs.figure.fishermen, 'n', 16.6, -1.7, y, 8.8, 0.72); steam(t, 20.4, -1.6, y + 0.7, 0.9, 1.7, [0.8, 0.7, 0.6], 0.3);
  t.use({ color: [0.7, 0.16, 0.1], kind: K.PLASTER, glow: 0.12 }).tube(43.5, 0, y, y + 5.4, 1, 0.75, 8).use({ color: RED, kind: K.BLINK, seed: 0.3 }).tube(43.5, 0, y + 5.4, y + 6.2, 0.45, 0.45, 6); t.lightOver(43.5, -0.8, y + 5.8, [0.9, 0.12, 0.07], 1.5);
}

/** 屋形船: a low roof, paper windows, a party of thirty, and a row of lanterns doubled in the water. */
function boat(site: Site, t: Lot): void {
  const o = 82, L = 42, W = 7, g = t.ground, d = site.signs.figure.diners, wood: Rgb = [0.3, 0.14, 0.12]; if (!site.clear(t, o + 2, 0, L * 0.6)) return;
  t.use({ color: wood, kind: K.WOOD, seed: 0.3 }).box(o, o + W, -L / 2, L / 2, g - 0.4, g + 1.5, 'nrfot'); t.m.quad(t.at(o, -L / 2, g - 0.4), t.at(o + W, -L / 2, g - 0.4), t.at(o + W / 2, -L / 2 - 4, g + 2.3), t.at(o + W / 2, -L / 2 - 4, g + 2.3)); t.m.quad(t.at(o, -L / 2, g + 1.5), t.at(o, -L / 2, g - 0.4), t.at(o + W / 2, -L / 2 - 4, g + 2.3), t.at(o + W / 2, -L / 2 - 4, g + 2.3)); t.m.quad(t.at(o + W, -L / 2, g + 1.5), t.at(o + W, -L / 2, g - 0.4), t.at(o + W / 2, -L / 2 - 4, g + 2.3), t.at(o + W / 2, -L / 2 - 4, g + 2.3));
  const y = g + 1.5, w = L - 3; t.sign(d, 'r', o + 0.18, 0.6, y, w, 0.95); t.use({ color: [1, 0.68, 0.32], kind: K.SHOJI, glow: 0.7 }).wall(t.side > 0 ? [o + 0.3, -L / 2 + 2] : [o + W - 0.3, -L / 2 + 2], t.side > 0 ? [o + W - 0.3, -L / 2 + 2] : [o + 0.3, -L / 2 + 2], y, y + 3, [0, 0, 1.5, 1]);
  const top = y + w / d.ratio; t.use({ color: [0.2, 0.17, 0.24], kind: K.ROOFTILE, seed: 0.4, glow: 0.04 }).flat(o - 0.9, o + W / 2, -L / 2 + 1, L / 2, top - 0.1, top + 1.3).flat(o + W / 2, o + W + 0.9, -L / 2 + 1, L / 2, top + 1.3, top - 0.1);
  for (let i = 0; i < 13; i++) { const e = -L / 2 + 2 + i * 3.15, c: Rgb = i % 2 ? [1, 0.7, 0.36] : [1, 0.22, 0.1]; t.use({ color: c, glow: 0.95 }).tube(o - 0.8, e, top - 1.5, top - 0.2, 0.55, 0.55, 6); if (i % 2 === 0) t.lightOver(o - 0.9, e, top - 0.6, shade(c, 0.85), 2.2); }
  for (let e = -16; e < 17; e += 8) t.lightOver(o - 0.5, e, y + 1.2, [0.62, 0.34, 0.13], 3.4); t.use({ color: [1, 0.24, 0.12], glow: 0.9 }).tube(o + W / 2, -L / 2 - 3.6, g + 2.6, g + 3.4, 0.4, 0.4, 6); t.lightOver(o + W / 2, -L / 2 - 3.8, g + 3, [0.9, 0.2, 0.08], 1.6);
}

/** A gate with nothing behind it but the bay. */
function gate(site: Site, t: Lot): void {
  const o = 78, g = t.ground, H = 25, red: Rgb = [0.8, 0.2, 0.08], S = 9.4, tie = (a: number, b: number, y: number, h: number, w: number): void => { t.box(o + a, o + b, -w, w, y, y + h, 'nrfotb'); }; if (!site.clear(t, o, 0, 9)) return;
  t.use({ color: [0.36, 0.37, 0.42], kind: K.STONE }); for (const x of [-S, S]) t.tube(o + x, 0, g - 1, g + 1.5, 1.5, 1.15, 8);
  for (const x of [-S, S]) { t.use({ color: red, kind: K.TOWER, glow: 0.62, seed: 0.3 }).tube(o + x, 0, g + 1.4, g + H, 1.3, 0.95, 9); for (const z of [-2.2, 2.2]) { t.tube(o + x, z, g - 0.6, g + 9, 0.6, 0.55, 7); } t.box(o + x - 0.16, o + x + 0.16, -2.8, 2.8, g + 4.2, g + 4.7, 'nrfotb').box(o + x - 0.16, o + x + 0.16, -2.8, 2.8, g + 2.4, g + 2.8, 'nrfotb'); }
  t.use({ color: red, kind: K.TOWER, glow: 0.62, seed: 0.3 }); tie(-S - 1.7, S + 1.7, g + H - 5.6, 1.4, 0.55); tie(-S - 2, S + 2, g + H, 1.4, 0.9); t.box(o - 0.45, o + 0.45, -0.3, 0.3, g + H - 4.4, g + H, 'nrfo');
  for (const k of [-1, 1]) { t.box(k < 0 ? o - S - 3.4 : o + S + 2, k < 0 ? o - S - 2 : o + S + 3.4, -0.6, 0.6, g + H + 0.35, g + H + 1.75, 'nrfotb'); } t.use({ color: DARK, kind: K.ROOFTILE }).box(o - S - 3.8, o + S + 3.8, -0.85, 0.85, g + H + 1.6, g + H + 2.05, 'nrfotb');
  // Two stone lanterns on the rocks either side, and the lamps at its feet.
  for (const x of [-S - 6, S + 6]) { t.use({ color: [0.32, 0.33, 0.38], kind: K.ROCK }).tube(o + x, -1, g - 1, g + 1.7, 2.3, 1.2, 7).use({ color: PALE, kind: K.STONE }).tube(o + x, -1, g + 1.6, g + 3.6, 0.36, 0.28, 6).tube(o + x, -1, g + 4.6, g + 5.3, 0.95, 0.15, 6).use({ color: [1, 0.66, 0.3], glow: 1 }).tube(o + x, -1, g + 3.6, g + 4.6, 0.45, 0.5, 6); t.lightOver(o + x, -1.4, g + 4.1, [1, 0.52, 0.2], 2.4); }
  for (const x of [-S, S]) t.lightOver(o + x, -1.2, g + 2.4, [0.85, 0.34, 0.12], 2.6); t.lightOver(o, -0.8, g + H - 0.6, [0.22, 0.05, 0.02], 10);
}
