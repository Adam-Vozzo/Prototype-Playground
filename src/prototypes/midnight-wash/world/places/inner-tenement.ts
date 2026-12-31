import type { Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { aerial, clutter, tank, type Plot } from './inner-buildings';
import { DARK, PALE, RUST, STEEL, TUBE, WALLS, WARM, shade, shift, type Lot, type Site } from './inner-kit';
import type { SignArt } from './inner-signs';

const LINEN: Rgb[] = [[0.82, 0.8, 0.74], [0.66, 0.22, 0.18], [0.22, 0.38, 0.6], [0.8, 0.6, 0.28], [0.8, 0.78, 0.72], [0.36, 0.5, 0.42]];
const FRAME: Rgb = [0.2, 0.15, 0.18];

/** The window that's still lit, pushed out over the pavement in a box of its own: sill, hood, the room seen from in front and from the side, and its light on the wall below. */
export function oriel(t: Lot, art: SignArt, e: number, y: number, w: number, seed: number, wall: Rgb): void {
  const h = w / art.ratio, out = 0.95, a = e - w / 2, b = e + w / 2, [u0, v0, u1, v1] = art.uv, k = (u1 - u0) * 0.24, R = t.side > 0;
  t.use({ color: shade(wall, 1.1), kind: K.WALL, seed: 0.3 }).box(-out - 0.12, 0, a - 0.12, b + 0.12, y - 0.42, y, 'nrftb').box(-out - 0.3, 0, a - 0.25, b + 0.25, y + h, y + h + 0.22, 'nrftb');
  t.sign(art, 'r', -out, e, y, w, 0.82, seed).as(seed).light(-out - 0.5, e, y + h * 0.5, shade(art.light, 0.16), w * 0.72);
  t.use({ color: art.light, kind: K.CITYSIGN, glow: 0.74, seed }).wall(R ? [-out, a] : [0, a], R ? [0, a] : [-out, a], y, y + h, R ? [u1 - k, v0, u1, v1] : [u0, v0, u0 + k, v1]);
  t.use({ color: FRAME, kind: K.PLAIN }); for (const q of [a, b]) t.box(-out - 0.05, -out + 0.07, q - 0.06, q + 0.06, y, y + h, 'nr'); t.box(-0.06, 0.02, a - 0.05, a + 0.05, y, y + h, 'n');
  // Somebody's flowerpots.
  for (let i = 0; i < 4; i++) { const q = a + 0.4 + i * (w / 4.2); t.use({ color: i % 2 ? RUST : [0.5, 0.26, 0.18], kind: K.PLAIN }).box(-out - 0.42, -out - 0.12, q, q + 0.3, y - 0.42, y - 0.1, 'nr').use({ color: [0.16, 0.36, 0.24], kind: K.PLAIN, sway: 0.03 }).box(-out - 0.5, -out - 0.06, q - 0.08, q + 0.38, y - 0.1, y + 0.22 + (i % 3) * 0.12, 'nrt'); }
}

/** A balcony with the washing out. */
function balcony(t: Lot, e: number, y: number, w: number, wall: Rgb, r: Rng): void {
  const a = e - w / 2, b = e + w / 2, D = 1.25, top = y + 1.05; t.use({ color: shade(wall, 1.12), kind: K.WALL, seed: 0.6 }).box(-D, 0, a, b, y - 0.2, y, 'nrfb').use({ color: shade(wall, 0.4), kind: K.PLAIN }).wall(...pair(t, e, w - 0.3, -0.03), y, y + 2.15);
  t.use({ color: STEEL, kind: K.METAL }).bar([-D, a, top], [-D, b, top], 0.09).bar([-D, a, top], [0, a, top], 0.09); for (let q = a; q <= b + 0.01; q += w / 7) t.bar([-D, q, y], [-D, q, top], 0.05); for (const o of [-0.8, -0.4]) t.bar([o, a, y], [o, a, top], 0.05);
  const n = Math.floor((w - 0.5) / 0.72); t.bar([-0.75, a, y + 2.05], [-0.75, b, y + 2.05], 0.05);
  for (let i = 0; i < n; i++) { if (r.chance(0.25)) continue; const q = a + 0.35 + i * 0.72, long = r.range(0.6, 1.25), c = r.pick(LINEN); t.use({ color: c, kind: K.PLAIN, sway: 0.09, seed: r.next(), glow: 0.03 }).wall(...pair(t, q + 0.28, 0.56, -0.75), y + 2.03 - long, y + 2.03); }
}
/** Left and right end of a strip `w` long on the road face, as the driver sees it. */
const pair = (t: Lot, e: number, w: number, o: number): [[number, number], [number, number]] => (t.side > 0 ? [[o, e + w / 2], [o, e - w / 2]] : [[o, e - w / 2], [o, e + w / 2]]);

/** A corner given over to drink: an eave, three lanterns, a split curtain, level with the road. */
function nook(t: Lot, e: number, w: number, r: Rng): void {
  const a = e - w / 2, b = e + w / 2, y = 2.9; t.use({ color: [0.2, 0.22, 0.32], kind: K.ROOFTILE, seed: 0.2, glow: 0.05 }).flat(-1.5, 0, a, b, y, y + 0.6).use({ color: [0.4, 0.2, 0.12], kind: K.WOOD, glow: 0.2 }).box(-1.5, -1.38, a, b, y - 0.14, y, 'nrb').use({ color: [0.95, 0.56, 0.24], glow: 0.42 }).wall(...pair(t, e, w - 0.4, -0.05), 0.2, y - 0.25);
  for (let q = a + 0.6; q < b - 0.2; q += 1.15) t.use({ color: [1, 0.26, 0.1], glow: 0.85 }).tube(-1.25, q, y - 0.72, y - 0.24, 0.26, 0.26, 6, false).use({ color: DARK }).tube(-1.25, q, y - 0.24, y - 0.18, 0.18, 0.18, 6);
  const dye = r.pick([[0.12, 0.2, 0.44], [0.5, 0.1, 0.09], [0.14, 0.32, 0.28]] as Rgb[]); t.use({ color: dye, kind: K.PLAIN, glow: 0.12, sway: 0.05 }); for (let i = 0; i < 4; i++) t.wall(...pair(t, e - 1.2 + i * 0.8, 0.72, -0.12), y - 1.45, y - 0.3);
  t.light(-1.4, e, y - 0.6, [0.4, 0.13, 0.04], w * 0.75);
}

/**
 * An old block of rooms, built the way the lantern street is: one dark wall with ledges that throw shadows, a few windows of different sizes, a stair up the outside,
 * pipes, washing, a tank on the roof. One window is on, and it's somebody's.
 */
export function* tenement(site: Site, t: Lot, p: Plot, storeys: number, r: Rng, own = true): Generator<void, number> {
  const H = 3.15, y0 = t.ground, y1 = y0 + storeys * H, z = -p.l / 2, L = t.side > 0, seed = r.next(), color = r.pick([WALLS[1]!, WALLS[3]!, WALLS[4]!, WALLS[5]!, WALLS[6]!, WALLS[7]!, WALLS[2]!, WALLS[9]!]), trim = shade(color, 1.2), hush = site.dim < 1;
  t.use({ color, kind: K.WALL, seed }).sides(0, p.w, z, p.l / 2, y0, y1, 'nrfo').box(-0.18, p.w + 0.1, z - 0.18, p.l / 2 + 0.18, y1, y1 + 0.9);
  const first = Math.max(0, Math.ceil((-4.5 - y0) / H)), stair = p.l > 9 && r.chance(0.5) ? r.sign() : 0, sw = 2.9, a0 = z + (stair < 0 ? sw + 0.3 : 0.4), a1 = p.l / 2 - (stair > 0 ? sw + 0.3 : 0.4), bays = Math.max(1, Math.round((a1 - a0) / 4.2)), bw = (a1 - a0) / bays;
  // Ledges, each with the shadow it throws on the wall under it.
  for (let i = first; i < storeys; i++) if (i === first || (i * 7 + Math.floor(seed * 9)) % 5 < 3) { const y = y0 + i * H; t.use({ color: trim, kind: K.WALL, seed }).box(-0.36, 0, z - 0.1, p.l / 2 + 0.1, y - 0.2, y, 'nrtb').use({ color: shade(color, 0.42), kind: K.WALL, seed }).wall(...pair(t, 0, p.l, -0.02), y - 0.85, y - 0.2); }
  yield;
  if (stair) { const c = stair * (p.l / 2 - sw / 2 - 0.1); t.use({ color: STEEL, kind: K.STAIRS, seed }).wall(...pair(t, c, sw, -1.45), y0, y1 - 0.4, [0, 0, 1, storeys]).wall(L ? [-1.45, c - sw / 2] : [0, c - sw / 2], L ? [0, c - sw / 2] : [-1.45, c - sw / 2], y0, y1 - 0.4, [0, 0, 0.5, storeys]); for (let i = first + 1; i < storeys; i += 2) t.light(-1.2, c, y0 + i * H + 2.4, shade(TUBE, 0.3), 1.5); }
  // Which bay of which storey is awake: near the height of your eyes, on whichever end you see first.
  const eye = Math.max(first + 1, Math.min(storeys - 1, Math.floor((2.6 - y0) / H) + r.int(0, 1))), star = own ? Math.min(bays - 1, r.int(0, 1)) : bays - 1, two = p.l > 17 && storeys > 7, no = (Math.abs(Math.round(t.s / 19)) * 3 + (L ? 4 : 0)) % 8, tavern = !hush && own && r.chance(0.3) ? bays - 1 : -1;
  for (let i = first; i < storeys; i++) { yield; const y = y0 + i * H; for (let j = 0; j < bays; j++) {
    const e = a0 + (j + 0.5) * bw; if (i === eye && j === star && !hush) { oriel(t, site.signs.story[no]!, e, y + 0.62, Math.min(bw * 0.92, 3.5), shift(r, 0.5), color); continue; }
    if (two && i === eye + 3 && j === bays - 1 && !hush) { oriel(t, site.signs.story[(no + 5) % 8]!, e, y + 0.62, Math.min(bw * 0.86, 3.1), shift(r, 0.2), color); continue; }
    if (j === tavern && y > -1 && y < 2.4 && y + H > 3) { nook(t, e, Math.min(bw, 4.4), r); continue; }
    const k = r.next(), w = r.range(0.42, 0.72) * bw, low = r.range(0.75, 1.1), high = r.range(2.1, 2.6);
    if (k < 0.2) balcony(t, e, y + 0.02, Math.min(bw - 0.3, 3.8), color, r);
    else if (k < 0.62) { // a dark window: frame, sill, sometimes a little hood, sometimes the unit that cools it
      t.use({ color: FRAME, kind: K.PLAIN }).box(-0.07, 0, e - w / 2 - 0.1, e + w / 2 + 0.1, y + low - 0.1, y + high + 0.1, 'nr'); t.use({ color, kind: K.WINDOWS, seed: r.next(), glow: 0.12, cell: 1 }).wall(...pair(t, e, w, -0.09), y + low, y + high, [i * 2, j, i * 2 + 1, j + 1]); t.use({ color: trim, kind: K.WALL }).box(-0.26, 0, e - w / 2 - 0.2, e + w / 2 + 0.2, y + low - 0.22, y + low - 0.1, 'nrt');
      if (r.chance(0.3)) t.use({ color: r.pick([RUST, [0.2, 0.32, 0.36], [0.44, 0.34, 0.2]] as Rgb[]), kind: K.METAL }).flat(-0.8, 0, e - w / 2 - 0.2, e + w / 2 + 0.2, y + high + 0.05, y + high + 0.38);
      else if (r.chance(0.4)) t.use({ color: PALE, kind: K.METAL, seed: r.next() }).box(-0.55, -0.05, e - 0.45, e + 0.45, y + 0.02, y + 0.62, 'nrt').use({ color: DARK, kind: K.METAL }).wall(...pair(t, e - 0.08, 0.5, -0.57), y + 0.08, y + 0.55); }
    else if (k < 0.7) t.use({ color: [0.36, 0.35, 0.4], kind: K.CORRUGATED, seed: r.next() }).wall(...pair(t, e, w, -0.05), y + low - 0.4, y + high); // nailed up long ago
  } }
  yield;
  // Drains and flues find their own way down.
  for (let i = 0, n = r.int(2, 3); i < n; i++) { const e = a0 + r.int(0, bays) * bw, mid = y1 - r.range(4, 9), to = e + r.range(-1, 1) * 0.9; t.use({ color: i ? RUST : [0.3, 0.27, 0.32], kind: K.METAL }).bar([-0.2, e, y1 - 0.3], [-0.2, e, mid], 0.2).bar([-0.2, e, mid], [-0.2, to, mid - 0.9], 0.2).bar([-0.2, to, mid - 0.9], [-0.2, to, Math.max(y0, -6)], 0.2); }
  const o = p.w * r.range(0.45, 0.6); clutter(t, 0, o, z, y0, y1, r); if (own && !hush && r.chance(0.5)) { const a = r.pick(site.signs.tall.filter((q) => q.vivid)), w = r.range(1.2, 1.6), h = w / a.ratio, sd = shift(r), y = r.range(1.6, 3.4); t.blade(a, -0.4, z + 0.4, y, w, 0.92, sd); t.light(-0.4 - w / 2, z - 0.4, y + h / 2, shade(a.light, 0.18), 3.2); }
  // The roof: a hutch with its door ajar, a tank against the sky, a pole or two.
  const b = r.range(-0.2, 0.2) * p.l, hut = Math.min(p.w * 0.35, 3.6); t.use({ color: shade(color, 0.8), kind: K.WALL, seed }).box(1.2, 1.2 + hut, b, b + 3.2, y1, y1 + 2.9); if (r.chance(0.4)) { t.use({ color: WARM, glow: 0.6 }).wall(L ? [1.9, b - 0.03] : [2.8, b - 0.03], L ? [2.8, b - 0.03] : [1.9, b - 0.03], y1 + 0.5, y1 + 2.4).light(2.3, b - 0.5, y1 + 1.8, [0.22, 0.13, 0.05], 2); }
  tank(t, 1.2 + hut / 2, b + 1.6, y1 + 2.9, r); if (r.chance(0.6)) aerial(t, p.w * 0.55, -b - 2, y1 + 0.4, r.range(3, 5.5)); return y1 + 0.9;
}
