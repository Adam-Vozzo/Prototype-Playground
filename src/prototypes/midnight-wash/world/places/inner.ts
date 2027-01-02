import { clamp } from '../../core/rng';
import type { Leg } from '../../core/leg';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import type { Dresser } from '../chunk';
import { crossings } from '../road/layout';
import { tenement } from './inner-tenement';
import { bar, artOf, banner, canyon, chapterAt, chapters, electronics, neon, mast, openSide, shouts, strings, type Shout } from './inner-chapters';
import { bathhouse, flats, hoarding, house, latticeTower, office, pagoda, pencil, railway, store, tank, trees, type Plot } from './inner-buildings';
import { SPACE, dressMoment, moments } from './inner-moments';
import { DARK, GROUND, PALE, SEA as WATER, SODIUM, STEEL, Site, TUBE, WALLS, WARM, fixed, shade, type Lot } from './inner-kit';

/**
 * 都心環状: an elevated road at third-floor height. Each side of each 160 m has a quarter of its own (a business street, a drinking street, homes,
 * low roofs with hoardings, a canal, a wooded precinct). Three rows stand behind each other: what brushes past the car, what fills the gaps, what stands
 * against the sky. Landmarks come every 400–600 m.
 */
export type Quarter = 'offices' | 'neon' | 'homes' | 'roofs' | 'canal' | 'grove' | 'vista' | 'bars' | 'electric' | 'canyon';
const ORDER: Quarter[][] = [['neon', 'roofs', 'offices', 'homes', 'canal', 'neon', 'grove', 'offices'], ['offices', 'canal', 'neon', 'roofs', 'homes', 'offices', 'neon', 'roofs'], ['homes', 'offices', 'roofs', 'neon', 'canal', 'homes', 'neon', 'grove']];
/** Which quarter is on this side here. The two sides run through different lists, so the pairs keep changing. */
export function quarter(leg: Leg, i: number, side: -1 | 1): Quarter { const own = chapters(leg).get(i); if (own === 'crest') return 'vista'; if (own === 'gap' || own === 'under') return openSide(leg, i) === side ? 'vista' : own === 'gap' ? 'offices' : 'canyon'; if (own) return own; const list = ORDER[Math.floor(fixed(leg, `list${side}`, 0) * 3)]!, at = Math.floor(fixed(leg, `at${side}`, 0) * 8); return list[(at + i * (side > 0 ? 1 : 3)) % 8]!; }

type Mark = 'rail' | 'pagoda' | 'tower' | 'bath' | 'store';
const MARKS: Mark[] = ['rail', 'store', 'pagoda', 'rail', 'bath', 'tower', 'rail', 'pagoda', 'store', 'bath'];
interface Landmark { s: number; side: -1 | 1; what: Mark }
const known = new WeakMap<Leg, Landmark[]>();
export function landmarks(leg: Leg): Landmark[] {
  let out = known.get(leg); if (out) return out; known.set(leg, (out = []));
  const start = Math.floor(fixed(leg, 'mark', 0) * MARKS.length), cross = crossings(leg);
  for (let i = 0, s = 250 + fixed(leg, 'mark', 1) * 220; s < leg.length - 420; i++, s += 330 + fixed(leg, 'gap', i) * 240) {
    if (leg.spec.tunnels.some(([a, b]) => s > a - 70 && s < b + 70)) continue;
    const what = MARKS[(start + i) % MARKS.length]!; let at = s; if (what !== 'rail' && [-110, -40, 24].some((o) => chapterAt(leg, s + o))) continue; // a street with a character of its own keeps its row whole
    if (what === 'rail') { const ok = [0, 60, -60, 120, -120].map((k) => s + k).find((q) => cross.every((c) => Math.abs(c.s - q) > 80) && Math.abs(leg.at(q).curv) < 0.004); if (ok === undefined) continue; at = ok; }
    out.push({ s: at, side: fixed(leg, 'side', i) < 0.5 ? -1 : 1, what });
  }
  return out;
}

const ROOM: Record<Mark, [number, number]> = { rail: [0, 0], pagoda: [27, 21], tower: [96, 27], bath: [16, 15], store: [17, 17] };

export const dressInner: Dresser = function* (ctx) {
  const site = new Site(ctx), { leg, from, to } = ctx, r = site.rng, i = Math.round(from / 160), marks = landmarks(leg);
  for (const m of marks) if (m.s > from - 260 && m.s < to + 260) { if (m.what === 'rail') site.bands.push({ s: m.s, r: 7 }); else { const [out, rad] = ROOM[m.what]; site.taken.push({ s: m.s, d: m.side * (leg.at(m.s).half + 4 + out), r: rad }); } }
  const small = moments(leg); for (const p of small) if (p.s > from - 60 && p.s < to + 60) { const [out, rad] = SPACE[p.what]; site.taken.push({ s: p.s, d: p.side * (leg.at(p.s).half + 4 + out), r: rad }); }
  // Low roofs lead up to anything worth seeing, so it opens out before you reach it.
  const views = marks.flatMap((m) => (m.what === 'pagoda' || m.what === 'bath' || m.what === 'tower' ? [{ side: m.side, a: m.s - (m.what === 'tower' ? 190 : 125), b: m.s + ROOM[m.what][1] + 4 }] : []));
  for (const p of small) views.push({ side: p.side, a: p.s - 78, b: p.s + SPACE[p.what][1] + 3 });
  const open = (side: -1 | 1, s: number): boolean => views.some((v) => v.side === side && s > v.a && s < v.b);
  streets(site); yield; const wide = openAnywhere(leg), calls = shouts(leg, quarter, wide).filter((c) => c.s >= from && c.s < to), spare = calls.filter((c) => c.back), built: Built = [];
  for (const side of [-1, 1] as const) {
    const q = quarter(leg, i, side);
    if (q === 'vista') { yield* vista(site, side, chapters(leg).get(i) === 'gap', r); continue; } if (q === 'canal') yield* canal(site, side, r); else if (q === 'grove') yield* grove(site, side, r); else { const mine = calls.filter((c) => !c.back && c.side === side); yield* front(site, side, q, open, mine, built); spare.push(...mine); }
    yield* behind(site, side, q, open);
  }
  for (const c of spare) { yield; mast(site, c, wide, built); }
  if (chapters(leg).get(i) === 'bars') yield* strings(site);
  for (const m of marks) if (m.s >= from && m.s < to) {
    yield; const half = leg.at(m.s).half, t = site.lot(m.s, m.side * (half + 4), m.side);
    if (m.what === 'rail') { yield* railway(site, m.s, r); continue; }
    const [out, rad] = ROOM[m.what]; if (!site.clear(t, out, 0, rad * 0.8)) continue;
    if (m.what === 'pagoda') { pagoda(t, out, 0); for (let k = 0; k < 7; k++) { yield; const a = -1.9 + k * 0.62, d = 15.5; trees(t, out + Math.cos(a) * d, Math.sin(a) * d, r.range(16, 21), r); } }
    else if (m.what === 'tower') latticeTower(t, out, 0);
    else if (m.what === 'bath') bathhouse(site, t, r);
    else store(site, t, r);
  }
  for (const p of small) if (p.s >= from && p.s < to) { yield; yield* dressMoment(site, p, r); }
};

/** Every stretch kept low for a landmark or a moment, along the whole leg. */
function openAnywhere(leg: Leg): Open {
  const v = [...landmarks(leg).flatMap((m) => (m.what === 'pagoda' || m.what === 'bath' || m.what === 'tower' ? [{ side: m.side, a: m.s - (m.what === 'tower' ? 190 : 125), b: m.s + ROOM[m.what][1] + 4 }] : m.what === 'store' ? [{ side: m.side, a: m.s - 24, b: m.s + 24 }] : [])), ...moments(leg).map((p) => ({ side: p.side, a: p.s - 78, b: p.s + SPACE[p.what][1] + 3 }))];
  return (side, s) => v.some((o) => o.side === side && s > o.a && s < o.b);
}

/**
 * One side falls away: roofs a long way below with two or three windows left on, a river with the moon in it, and past them the towers, standing together,
 * with one of them lit. Nothing near the road is higher than the wall you drive behind.
 */
function* vista(site: Site, side: -1 | 1, tower: boolean, r: typeof site.rng): Generator<void, void> {
  const { leg, from, to } = site, mid = (from + to) / 2; site.dim = 1;
  for (let s = from + 6; s < to - 4; s += r.range(11, 15)) for (const out of [9, 26, 44, 63]) {
    if (hidden(leg, s) || r.chance(0.16)) continue; const f = leg.at(s), d = side * (f.half + out + r.next() * 5); if (!site.free(s, d, side, 11, 10)) continue; yield;
    const t = site.lot(s, d, side); if (r.chance(0.16)) trees(t, 5, 0, r.range(8, 11), r); else house(t, { w: r.range(8, 11), l: r.range(7.5, 9.5) }, out < 20 ? 2 : r.int(2, 3), r, r.chance(0.2) ? 0.7 : 0.12);
  }
  // The towers: a clump, tallest in the middle, never a fence. Not where the road begins: from up on the pass they'd stand in the mist on nothing.
  const one = r.int(1, 3); if (from > 0) for (let k = 0; k < 5; k++) { const s = from + 18 + k * 30 + r.range(-6, 6), f = leg.at(s), d = side * (f.half + 118 + (k % 2) * 46 + r.next() * 24), w = r.range(18, 26), l = r.range(17, 23); if (hidden(leg, s) || !site.free(s, d, side, w, l)) continue; yield;
    const t = site.lot(s, d, side), n = 13 + Math.round(17 * Math.exp(-((k - 2) ** 2) / 2.2)) + r.int(-2, 3), y1 = office(site, t, { w, l }, n, r, true); if (k === one) { const c: Rgb = r.pick([[1, 0.62, 0.28], [1, 0.36, 0.3], [0.5, 0.9, 0.86]] as Rgb[]); t.use({ color: c, kind: K.PLAIN, glow: 0.6 }).box(-0.3, w + 0.3, -l / 2 - 0.3, l / 2 + 0.3, y1 - 5.4, y1 - 1.6, 'nrfo').light(0, -l / 2, y1 - 3, shade(c, 0.4), 13); } }
  if (!tower) { // no tower to look at, so a sign on a roof of its own, standing up out of the dark
    const s = from + r.range(70, 110), f = leg.at(s), d = side * (f.half + 27); if (!hidden(leg, s) && site.free(s, d, side, 14, 12)) { yield; const t = site.lot(s, d, side), y1 = yield* tenement(site, t, { w: 14, l: 12 }, 6, r, false); neon(t, site.signs.roof[(Math.round(s / 40) + (side > 0 ? 6 : 0)) % 12]!, 'n', 6.6, -4.6, y1, 13, r); } }
  if (tower) { const f = leg.at(mid), t = site.lot(mid + 20, side * (f.half + 4), side); if (!hidden(leg, mid) && !landmarks(leg).some((m) => m.what === 'tower') && site.clear(t, 92, 0, 26)) { yield; latticeTower(t, 92, 0); } }
}

/** Inside a tunnel nothing outside can be seen; near its mouths the town should still close over it. */
const hidden = (leg: Leg, s: number): boolean => leg.spec.tunnels.some(([a, b]) => s > a + 50 && s < b - 30);

/** The row that brushes past: read at speed as a rhythm of fronts, corners and gaps. */
type Built = { side: number; a: number; b: number }[];
type Open = (side: -1 | 1, s: number) => boolean;
function* front(site: Site, side: -1 | 1, q: Quarter, open: Open, calls: Shout[], built: Built): Generator<void, void> {
  const { leg, from, to, rng: r } = site, still = moments(leg).filter((p) => p.side === side && p.s > from - 60 && p.s < to + 110);
  let s = from + (q === 'neon' || q === 'bars' || q === 'electric' ? 0 : 1.5), alley = from + r.range(45, 100);
  while (s < to - 6) {
    if (s > alley) { const w = r.range(9, 14); street(site, side, s + w / 2); s += w; alley = s + r.range(60, 110); continue; }
    const long = q === 'bars' ? r.range(5.4, 8.4) : q === 'electric' ? r.range(8, 13) : q === 'canyon' ? r.range(22, 34) : q === 'offices' ? r.range(16, 30) : q === 'neon' ? r.range(6.5, 11) : q === 'homes' ? r.range(17, 32) : r.range(10, 18), l0 = Math.min(long, to - s), mid = s + l0 / 2; s += l0;
    if (l0 < 6 || hidden(leg, mid)) continue;
    if (open(side, mid)) { for (let e = 5; e < l0; e += 9.5) for (const out of [6, 18]) { const at = mid - l0 / 2 + e, d = side * (leg.at(at).half + out + r.next() * 2); if (!site.free(at, d, side, 10, 8.4)) continue; yield; const t = site.lot(at, d, side); if (r.chance(0.2)) trees(t, 5, 0, r.range(11, 15), r); else house(t, { w: 9, l: 7.6 }, r.int(2, 4), r); } continue; }
    const f = leg.at(mid), set = (q === 'bars' ? r.range(5.2, 5.9) : q === 'electric' ? r.range(5, 5.8) : q === 'canyon' ? r.range(4.6, 5.2) : q === 'offices' ? r.range(5, 8) : q === 'neon' ? r.range(4.6, 6.2) : r.range(5, 9)), d = side * (f.half + set), w = q === 'neon' || q === 'bars' ? r.range(9, 15) : q === 'homes' ? r.range(9, 12) : r.range(13, 21);
    const l = l0 * Math.min(1.15, 1 - f.curv * d, 1 - f.curv * (d + side * w)) - (q === 'homes' ? 3 : 0.5); if (l < 5) continue;
    if (!site.free(mid, d, side, w, l + 0.6)) continue;
    yield; built.push({ side, a: mid - l0 / 2, b: mid + l0 / 2 }); const t = site.lot(mid, d, side), p: Plot = { w, l }; site.dim = still.some((o) => mid > o.s - 48 && mid < o.s + 26) ? 0.3 : 1;
    if (q === 'canyon') { yield* canyon(t, p, r); continue; }
    // The next big sign due on this side goes on whatever is built here.
    const call = calls[0] && calls[0].s < s + 4 ? calls.shift()! : null, art = call && artOf(site, call), wide = call?.what === 'neon' ? 1 : 0.6; if (call) site.dim = 1;
    if (q === 'bars') { const y1 = bar(site, t, p, r); if (art) { yield; neon(t, art, 'n', 4.8, 0, y1 - 0.1, 9.5 * wide, r); } continue; }
    if (q === 'electric') { yield* electronics(site, t, p, r, art, wide); continue; }
    if (call) { // a building the right height to carry it
      const plot: Plot = { w: Math.min(w, 15), l: Math.min(l, 17) }, tall = !!art, high = tall ? r.int(7, 8) : r.int(8, 11), y1 = r.chance(0.7) || q === 'neon' ? pencil(site, t, plot, high, r, false, tall) : yield* tenement(site, t, plot, high, r, tall); yield;
      if (art) neon(t, art, r.chance(0.7) ? 'n' : 'a', plot.w * 0.44, -plot.l / 2 + 1.4, y1 - 0.2, Math.min(plot.w * 0.98, 12.5) * wide, r); else banner(site, t, plot.l, y1, r); continue;
    }
    if (q === 'offices') { { const k = r.next(); if (k < 0.14) pencil(site, t, p, r.int(8, 11), r); else if (k < 0.62) yield* tenement(site, t, { w: Math.min(w, 15), l }, r.int(7, 11), r); else office(site, t, p, r.int(8, 15), r); } }
    else if (q === 'neon') { if (r.chance(0.12)) lowRoof(site, t, p); else if (r.chance(0.35)) yield* tenement(site, t, p, r.int(7, 10), r); else pencil(site, t, p, r.int(7, 13), r); }
    else if (q === 'homes') { const k = r.next(); if (k < 0.42) flats(site, t, p, r.int(6, 10), r); else if (k < 0.76) yield* tenement(site, t, p, r.int(6, 9), r); else for (let e = -l / 2 + 5; e < l / 2 - 3; e += 9) house(site.lot(mid + e, d, side), { w: 9, l: 7.5 }, r.int(2, 4), r); }
    else if (r.chance(0.75)) lowRoof(site, t, p); else yield* tenement(site, t, { w: Math.min(w, 13), l: Math.min(l, 11) }, r.int(6, 8), r);
  }
}

/** Four or five storeys, so its roof is level with the road: tanks, washing, machines, and the hoarding it is really there for. */
function lowRoof(site: Site, t: Lot, p: Plot): void {
  const r = site.rng, n = Math.max(3, Math.min(6, Math.round((-t.ground + r.range(-2.5, 1.5)) / 3.1))), y0 = t.ground, y1 = y0 + n * 3.1, color = r.pick(WALLS), seed = r.next();
  t.use({ color, kind: r.chance(0.5) ? K.SHOPS : K.WINDOWS, seed, glow: 0.7 }).sides(0, p.w, -p.l / 2, p.l / 2, y0, y1, 'nrfo', [Math.round(p.l / 3.4), Math.round(p.w / 3.4), n]);
  t.use({ color: shade(color, 0.7), kind: K.WALL, seed }).flat(0, p.w, -p.l / 2, p.l / 2, y1).use({ color, kind: K.WALL, seed });
  t.box(0, 0.25, -p.l / 2, p.l / 2, y1, y1 + 0.9).box(p.w - 0.25, p.w, -p.l / 2, p.l / 2, y1, y1 + 0.9).box(0.25, p.w - 0.25, -p.l / 2, -p.l / 2 + 0.25, y1, y1 + 0.9).box(0.25, p.w - 0.25, p.l / 2 - 0.25, p.l / 2, y1, y1 + 0.9);
  // Lift house with its door ajar, tank, a row of outdoor units, washing.
  const o = p.w * 0.55; t.box(o, o + 3.6, p.l * 0.14, p.l * 0.14 + 3.4, y1, y1 + 2.8); t.use({ color: WARM, glow: 0.75 }).wall(t.side > 0 ? [o + 0.8, p.l * 0.14 - 0.03] : [o + 1.8, p.l * 0.14 - 0.03], t.side > 0 ? [o + 1.8, p.l * 0.14 - 0.03] : [o + 0.8, p.l * 0.14 - 0.03], y1, y1 + 2.1); t.light(o + 1.3, p.l * 0.14 - 0.5, y1 + 1.8, [0.3, 0.18, 0.08], 2.2);
  tank(t, o + 1.8, p.l * 0.14 + 1.7, y1 + 2.8, r);
  for (let k = 0; k < 3; k++) t.use({ color: PALE, kind: K.METAL, seed: r.next() }).box(1, 2, -p.l * 0.35 + k * 1.6, -p.l * 0.35 + k * 1.6 + 1.1, y1, y1 + 1.2);
  const ad = r.chance(0.86) && p.w > 9 && site.dim === 1 ? site.poster() : null; if (ad) hoarding(t, r.chance(0.5) ? 'n' : 'a', p.w * 0.5, -p.l * 0.2, y1, clamp(p.w * 0.85, 8, 13), ad, r);
  else { t.use({ color: STEEL, kind: K.METAL }); const e0 = -p.l * 0.3, e1 = p.l * 0.05; t.bar([3.4, e0, y1], [3.4, e0, y1 + 2.1], 0.12).bar([3.4, e1, y1], [3.4, e1, y1 + 2.1], 0.12).bar([3.4, e0, y1 + 2], [3.4, e1, y1 + 2], 0.07); for (let e = e0 + 0.5; e < e1 - 0.8; e += 1.1) t.use({ color: r.pick([[0.8, 0.8, 0.76], [0.7, 0.25, 0.2], [0.25, 0.4, 0.62], [0.8, 0.62, 0.3]] as Rgb[]), kind: K.PLAIN, sway: 0.12, seed: r.next() }).wall([3.4, e], [3.4, e + 0.85], y1 + 0.7 + r.next() * 0.4, y1 + 1.98); }
}

/** A gap you look down: lamps getting smaller, signs on the corners, a crossing of wires. */
function street(site: Site, side: -1 | 1, s: number): void {
  const { leg, rng: r } = site, half = leg.at(s).half; if (hidden(leg, s) || leg.inTunnel(s)) return;
  const t = site.lot(s, side * (half + 4), side), g = t.ground, bulb: Rgb = r.chance(0.7) ? SODIUM : TUBE;
  t.use({ color: [0.25, 0.23, 0.28], kind: K.PLAIN, glow: 0.05 }).flat(0, 150, -4, 4, g + 0.25);
  for (let o = 6; o < 150; o += 17) { if (!site.clear(t, o, 0, 6)) break; t.use({ color: STEEL, kind: K.METAL }).bar([o, -3.6, g], [o, -3.6, g + 7.5], 0.18); t.use({ color: bulb, glow: 0.9 }).box(o - 0.3, o + 0.3, -3.6, -2.4, g + 7.4, g + 7.6, 'nrfob'); t.light(o, -3, g + 7.4, shade(bulb, 0.6), 1.8); t.light(o, 0, g + 1, shade(bulb, 0.12), 8, 0); }
  // Poles and slack wires at the near end, about level with the car.
  if (site.clear(t, 3, 0, 5)) { t.use({ color: shade(PALE, 0.6), kind: K.CONCRETE }).tube(2.5, 4.4, g, 2.6, 0.22, 0.16, 6); t.use({ color: STEEL, kind: K.METAL }).bar([1.4, 4.4, 1.9], [3.6, 4.4, 1.9], 0.14).tube(3.4, 4.4, 0.2, 1.4, 0.32, 0.32, 7);
    t.use({ color: DARK }); for (const [o, y] of [[1.6, 2], [3.4, 2], [2.5, 1.2]] as const) { t.bar([o, 4.4, y], [o + 14, 0, y - 1.6], 0.07); t.bar([o + 14, 0, y - 1.6], [o + 30, -3.6, y - 1.2], 0.07); } }
}

/** Water between stone banks, a walk with willows on the far side, lit fronts beyond it. */
function* canal(site: Site, side: -1 | 1, r: typeof site.rng): Generator<void, void> {
  const { leg, from, to } = site, n = 4, step = (to - from) / n;
  for (let k = 0; k < n; k++) {
    const s = from + (k + 0.5) * step, f = leg.at(s); if (hidden(leg, s) || !site.free(s, side * (f.half + 5), side, 42, step - 1)) continue;
    const t = site.lot(s, side * (f.half + 5), side), g = t.ground, far = 1 - f.curv * side * (f.half + 47), near = 1 - f.curv * side * (f.half + 5), hl = (step / 2) * Math.max(near, far) + 0.3;
    t.use({ color: [0.1, 0.16, 0.24], kind: K.SEA, glow: 0 }); const m = t.m; m.near(s, 999, 0).quad(t.at(2, -hl, g + 0.3), t.at(36, -hl, g + 0.3), t.at(36, hl, g + 0.3), t.at(2, hl, g + 0.3));
    t.use({ color: [0.36, 0.34, 0.36], kind: K.ROCK, seed: 0.4 }).box(36, 39.5, -hl, hl, g, g + 3.6, 'nrft').use({ color: STEEL, kind: K.METAL }).box(36.3, 36.42, -hl, hl, g + 4.3, g + 4.45, 'rt');
    for (let e = -hl + 4; e < hl; e += 13) { t.use({ color: STEEL, kind: K.METAL }).bar([37, e, g + 3.6], [37, e, g + 7.8], 0.16).use({ color: WARM, glow: 1 }).tube(37, e, g + 7.8, g + 8.4, 0.35, 0.35, 6); t.light(37, e, g + 8.1, [0.8, 0.5, 0.22], 1.7); t.light(33, e, g + 0.6, [0.3, 0.17, 0.06], 3.4, 0); }
    if (r.chance(0.8)) trees(t, 39, r.range(-10, 10), r.range(7, 10), r, g + 3.4);
    for (let e = -hl + 6; e < hl - 4; e += 12.5) { yield; const lot = site.lot(s + e / Math.max(0.6, far), side * (f.half + 46), side); if (site.free(lot.s, lot.d, side, 12, 10)) { if (r.chance(0.6)) pencil(site, lot, { w: 12, l: 9 }, r.int(5, 10), r); else flats(site, lot, { w: 10, l: 11 }, r.int(5, 8), r, false); } }
  }
}

/** A wooded precinct: dark treetops at road level, a red gate, stone lanterns, sky. */
function* grove(site: Site, side: -1 | 1, r: typeof site.rng): Generator<void, void> {
  const { leg, from, to } = site;
  for (let s = from + 5; s < to; s += r.range(6, 9)) for (let k = 0; k < 3; k++) {
    if (hidden(leg, s)) continue; const f = leg.at(s), d = side * (f.half + 11 + k * 13 + r.next() * 7); if (!site.free(s, d - side * 5, side, 10, 9)) continue; yield;
    { const l = site.lot(s, d, side); trees(l, 0, 0, r.range(15, 21) + k * 2, r, l.ground, k === 2); }
  }
  const s = from + r.range(50, 110), f = leg.at(s), t = site.lot(s, side * (f.half + 6), side), g = t.ground; if (!site.clear(t, 6, 0, 4)) return;
  t.use({ color: [0.72, 0.16, 0.08], kind: K.PLAIN, glow: 0.12 }).tube(0, -0.5, g, g + 14.4, 0.75, 0.62, 8).tube(11, -0.5, g, g + 14.4, 0.75, 0.62, 8).box(-1.6, 12.6, -0.9, -0.1, g + 11.2, g + 12.3, 'nrfotb'); t.box(-2.8, 13.8, -1.2, 0.2, g + 14.4, g + 15.5, 'nrfotb').use({ color: DARK }).box(-3.3, 14.3, -1.4, 0.4, g + 15.5, g + 16, 'nrfotb');
  t.light(5.5, -1, g + 11, [0.3, 0.09, 0.04], 5, 0); for (const o of [1.5, 9.5]) t.light(o, -4, g + 3, [0.6, 0.32, 0.12], 2);
}

/** The second row fills the gaps; the third stands against the sky, with holes in it. */
function* behind(site: Site, side: -1 | 1, q: Quarter, clear: Open): Generator<void, void> {
  site.dim = 1;
  const { leg, from, to, rng: r } = site, open = q === 'canal' ? 34 : q === 'grove' ? 26 : 0;
  for (let s = from; s < to - 9;) {
    const l0 = Math.min(r.range(14, 27), to - s), mid = s + l0 / 2; s += l0; site.dim = moments(leg).some((p) => p.side === side && Math.abs(mid - p.s - 18) < 48) ? 0.25 : 1; if (hidden(leg, mid) || clear(side, mid) || r.chance(q === 'roofs' || q === 'homes' ? 0.38 : 0.2)) continue;
    const f = leg.at(mid), w = r.range(13, 20), d = side * (f.half + 33 + open + r.next() * 9), l = l0 * Math.min(1.1, 1 - f.curv * d, 1 - f.curv * (d + side * w)) - 2; if (l < 8 || !site.free(mid, d, side, w, l)) continue;
    yield; const t = site.lot(mid, d, side), n = q === 'offices' ? r.int(11, 21) : q === 'neon' ? r.int(9, 17) : r.int(6, 13);
    if (r.chance(q === 'homes' ? 0.3 : 0.4)) { // a lit board along the edge of a roof, over the heads of the front row
      const y1 = office(site, t, { w, l }, r.int(8, 13), r, r.chance(0.5)), a = r.pick(site.signs.wide.filter((s) => s.vivid)), W = Math.min(w * 0.9, 13); t.sign(a, 'n', w * 0.46, -l / 2 + 0.6, y1 + 0.7, W, 1, r.next() * 0.9).use({ color: STEEL, kind: K.METAL }); for (const u of [-0.4, 0, 0.4]) t.bar([w * 0.46 + u * W, -l / 2 + 0.75, y1 - 0.2], [w * 0.46 + u * W, -l / 2 + 0.75, y1 + 0.7 + (W / a.ratio) * 0.9], 0.18); t.light(w * 0.46, -l / 2, y1 + 2, shade(a.light, 0.14), W * 0.5); continue; }
    if (q === 'homes' || r.chance(0.3)) flats(site, t, { w: 11, l }, n, r, false); else if ((q === 'neon' || q === 'bars' || q === 'electric') && r.chance(0.55)) pencil(site, t, { w, l: Math.min(l, 12) }, n, r); else office(site, t, { w, l }, n, r, r.chance(0.5));
  }
  site.dim = 1;
  for (const [near, deep, gap, tall] of [[82, 60, 46, 1], [185, 150, 60, 1.35]] as const) if (from > 0 || near < 100) for (let s = from + r.range(0, 20); s < to - 14; s += gap * r.range(0.7, 1.3)) {
    if (hidden(leg, s) || r.chance(0.3)) continue; const f = leg.at(s), w = r.range(18, 34), l = r.range(18, 38), d = side * (f.half + near + r.next() * deep + open * 0.6); if (!site.free(s, d, side, w, Math.max(l, 1))) continue; yield;
    office(site, site.lot(s, d, side, r.range(-0.3, 0.3)), { w, l }, Math.round((q === 'homes' || q === 'grove' ? r.range(9, 22) : r.range(14, 33)) * (from > 0 ? tall : 0.35)), r, true);
  }
}

/** The ground: a sheet of streets, as wide as you can see over the barrier. */
function streets(site: Site): void {
  const { leg, from, to, m } = site, y = leg.at(0).y + GROUND, mid = leg.at((from + to) / 2);
  m.use({ color: [0.2, 0.19, 0.26], kind: K.STREETS }).near(0, 999, -14);
  const c = Math.cos(mid.heading), n = Math.sin(mid.heading), L = 110, P = (a: number, e: number): [number, number, number] => [mid.x + c * a + n * e, y - (Math.round(from / 160) % 3) * 0.04, mid.z + n * a - c * e];
  for (const [a, b] of [[-420, 0], [0, 420]] as const) m.quad(P(a, -L), P(b, -L), P(b, L), P(a, L));
  // The town ends in a quay: only the bay ever sees it.
  const drop = (a: [number, number, number], b: [number, number, number]): void => { m.quad([a[0], y - 5, a[2]], [b[0], y - 5, b[2]], [b[0], y + 0.6, b[2]], [a[0], y + 0.6, a[2]]); }; m.use({ color: [0.36, 0.34, 0.38], kind: K.WALL, seed: 0.5 }).near(0, 999, -14);
  for (const a of [-420, 420]) drop(P(a, -L), P(a, L));
  for (const [e, end] of [[-L, from === 0], [L, to >= leg.length]] as const) if (end) { drop(P(-420, e), P(420, e)); for (let a = -400; a <= 400; a += 34) { const p = P(a, e); if (Math.abs(a) < 26) continue; m.use({ color: STEEL, kind: K.METAL }).box(p[0], y, p[2], mid.heading, 0.2, 5, 0.2); site.glows.add([p[0], y + 5.2, p[2]], shade(SODIUM, 0.8), 1, 0.5); site.glows.add([p[0], y + 5.2, p[2]], shade(SODIUM, 0.8), 1, 10 + 5.2 + GROUND - WATER); m.use({ color: [0.36, 0.34, 0.38], kind: K.WALL, seed: 0.5 }); } }
}
