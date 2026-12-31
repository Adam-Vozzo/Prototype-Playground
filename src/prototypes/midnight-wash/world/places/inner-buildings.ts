import type { Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { DARK, PALE, RED, RUST, STEEL, TUBE, WALLS, WARM, glassTube, shade, shift, type Lot, type Site } from './inner-kit';
import { steam } from './inner-moments';
import type { SignArt } from './inner-signs';
import { GREEN, broad, root } from './touge-plants';

/** How deep (out from the road) and long (along it) a plot is. */
export interface Plot { w: number; l: number }

// ── What stands on roofs. It makes the skyline. ──
export function tank(t: Lot, o: number, e: number, y: number, r: Rng): void {
  const legs = r.range(1.2, 2.4), rad = r.range(1.1, 1.7);
  t.use({ color: STEEL, kind: K.METAL });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) t.bar([o + a * rad * 0.7, e + b * rad * 0.7, y], [o + a * rad * 0.7, e + b * rad * 0.7, y + legs], 0.18);
  if (r.chance(0.6)) { t.use({ color: r.pick([PALE, [0.32, 0.42, 0.4], [0.5, 0.4, 0.34]] as Rgb[]), kind: K.PLASTER, seed: r.next() }).tube(o, e, y + legs, y + legs + rad * 1.7, rad, rad, 9, false).tube(o, e, y + legs + rad * 1.7, y + legs + rad * 2.2, rad, 0.15, 9, false); }
  else t.use({ color: PALE, kind: K.PLASTER, seed: r.next() }).box(o - rad, o + rad, e - rad * 1.2, e + rad * 1.2, y + legs, y + legs + rad * 1.6);
}
export function aerial(t: Lot, o: number, e: number, y: number, h: number): void {
  t.use({ color: STEEL, kind: K.METAL }).bar([o, e, y], [o, e, y + h], 0.13); const n = h > 4 ? 3 : 2;
  for (let i = 0; i < n; i++) t.bar([o - 0.9 + i * 0.2, e, y + h - 0.25 - i * 0.6], [o + 0.9 - i * 0.2, e, y + h - 0.25 - i * 0.6], 0.09);
}
function plant(t: Lot, r: Rng, p: Plot, y: number, tall: boolean): void {
  // Lift house, off-centre, with a lit door sometimes; machines in a row; a tank.
  const a = r.range(0.12, 0.5) * p.w, b = (r.chance(0.5) ? -1 : 1) * p.l * r.range(0.12, 0.28), pw = Math.min(p.w * 0.45, 6), pl = Math.min(p.l * 0.35, 7), h = r.range(2.6, 4.4);
  t.use({ color: shade(r.pick(WALLS), 0.8), kind: K.WALL, seed: r.next() }).box(a, a + pw, b - pl / 2, b + pl / 2, y, y + h);
  if (r.chance(0.7)) tank(t, a + pw * 0.5, b, y + h, r); else if (r.chance(0.6)) aerial(t, a + pw / 2, b, y + h, r.range(3, 6));
  if (!tall) for (let i = 0, n = r.int(1, 4), e = -p.l * 0.4 * Math.sign(b); i < n; i++, e += Math.sign(b) * 1.5) if (Math.abs(e - b) > pl / 2 + 1) t.use({ color: PALE, kind: K.METAL, seed: r.next() }).box(0.7, 1.6, e - 0.55, e + 0.55, y, y + 1.1);
  if (r.chance(0.4)) aerial(t, p.w * 0.8, -b, y, r.range(2.4, 4.5));
}
/** A hoarding on a steel frame, floodlit, standing on a roof. */
export function hoarding(t: Lot, faces: 'n' | 'a' | 'r', o: number, e: number, y: number, w: number, art: SignArt, r: Rng): void {
  const lift = r.range(1.1, 2), h = w / art.ratio, turn = faces === 'n' ? 0 : faces === 'r' ? Math.PI / 2 : Math.PI * 0.2, co = Math.cos(turn), se = Math.sin(turn);
  const P = (u: number, back: number, up: number): [number, number, number] => [o + co * u * w + se * back, e - se * u * w + co * back, y + up];
  const seed = shift(r, 0.3); t.sign(art, faces, o, e, y + lift, w, 0.62, seed);
  t.use({ color: DARK, kind: K.PLAIN }); const a = P(-0.5, 0.12, 0), b = P(0.5, 0.12, 0);
  t.wall([a[0], a[1]], [b[0], b[1]], y + lift - 0.1, y + lift + h + 0.1);
  t.use({ color: STEEL, kind: K.METAL });
  for (const u of [-0.42, 0, 0.42]) { t.bar(P(u, 0.3, 0), P(u, 0.3, lift + h), 0.22); t.bar(P(u, 0.3, lift + h * 0.8), P(u, 2.6, 0), 0.16); }
  t.bar(P(-0.5, -0.9, lift + h + 0.25), P(0.5, -0.9, lift + h + 0.25), 0.12);
  for (const u of [-0.3, 0.3]) { t.bar(P(u, 0, lift + h), P(u, -0.9, lift + h + 0.25), 0.1); const q = P(u, -0.9, lift + h + 0.1); t.use({ color: WARM, glow: 0.9 }).box(q[0] - 0.25, q[0] + 0.25, q[1] - 0.12, q[1] + 0.12, q[2], q[2] + 0.12, 'nrfob').use({ color: STEEL, kind: K.METAL }); }
  const mid = P(0, -0.6, lift + h / 2); t.as(seed).light(...mid, shade(art.light, 0.16), w * 0.62);
}

// ── Buildings. Each stands on the street and returns the height of its roof. ──

/** What collects on a blind wall by the oncoming driver: outdoor units on brackets, their pipes, a drain. */
export function clutter(t: Lot, o0: number, o1: number, e: number, y0: number, y1: number, r: Rng): void {
  const low = Math.max(y0, -5); t.use({ color: [0.3, 0.26, 0.3], kind: K.METAL }).bar([o0 + 0.3, e - 0.14, low], [o0 + 0.3, e - 0.14, y1 - 0.4], 0.2);
  for (let y = low + r.range(0.6, 2); y < y1 - 1.4; y += 3.1) if (r.chance(0.7)) { const o = r.range(o0 + 1, o1 - 1.2); t.use({ color: shade(PALE, r.range(0.8, 1.1)), kind: K.METAL, seed: r.next() }).box(o, o + 0.95, e - 0.5, e - 0.05, y, y + 0.75, 'nrotb').use({ color: DARK, kind: K.METAL }).box(o + 0.12, o + 0.58, e - 0.53, e - 0.5, y + 0.14, y + 0.6, 'n'); if (r.chance(0.5)) t.use({ color: PALE, kind: K.METAL }).bar([o + 0.5, e - 0.1, y + 0.7], [o + 0.5, e - 0.1, y + 2.6], 0.12); }
}

/** An advert somebody painted on the blind wall years ago, or the ivy that has had it since. Says whether the wall now has something to look at. */
function paint(site: Site, t: Lot, o0: number, o1: number, e: number, y1: number, r: Rng): boolean {
  const room = o1 - o0; if (room < 2.6 || y1 < 3) return false; const g = site.signs, z = e - 0.05, art = r.chance(0.55) ? site.mural() : null;
  if (art) { const w = Math.min(room * 0.86, 4.6), h = w / art.ratio; t.sign(art, 'n', (o0 + o1) / 2, z, Math.min(y1 - h - 0.8, r.range(1.2, 3)), w, 0.13); return true; }
  if (!r.chance(0.26)) return false;
  const w = Math.min(room, 4.8), h = w / 0.64, mid = r.chance(0.5) ? o0 + w / 2 : o1 - w / 2, top = Math.min(y1 - h, r.range(-1, 2)); // ivy, thick from below and thinning out
  t.sign(g.mural[0]!, 'n', mid, z, top - h * 0.86, w, 0.12).sign(g.mural[3]!, 'n', mid, z - 0.02, top, w, 0.12); return true;
}

/** Offices: long bands of glass, a blank core, machines on the roof. */
export function office(site: Site, t: Lot, p: Plot, storeys: number, r: Rng, far = false, own = true): number {
  const H = 3.6, color = r.pick([WALLS[2]!, WALLS[3]!, WALLS[5]!, WALLS[8]!, WALLS[9]!, WALLS[4]!]), seed = r.next(), y0 = t.ground, y1 = y0 + storeys * H, ribbon = r.chance(0.72), level = r.range(0.2, 0.62) * site.dim * (far ? 0.75 : 1), bay = ribbon ? 3.4 : 2.7;
  t.use({ color, kind: ribbon ? K.OFFICE : K.WINDOWS, seed, glow: level }).sides(0, p.w, -p.l / 2, p.l / 2, y0, y1, far ? 'nr' : 'nrfo', [Math.round(p.l / bay), Math.round(p.w / bay), storeys]);
  t.use({ color: shade(color, 0.86), kind: K.WALL, seed }).box(-0.12, p.w + 0.12, -p.l / 2 - 0.12, p.l / 2 + 0.12, y1, y1 + 1.3, far ? 'nrt' : 'nrfot');
  if (far) { if (r.chance(0.6)) t.box(p.w * 0.25, p.w * 0.8, -p.l * 0.2, p.l * 0.3, y1 + 1.3, y1 + r.range(3.5, 8)); if (y1 > 45) for (const e of [-1, 1]) t.use({ color: RED, kind: K.BLINK, seed: r.next() }).box(0, 0.7, e * p.l * 0.46 - 0.35, e * p.l * 0.46 + 0.35, y1 + 1.3, y1 + 2); return y1 + 1.3; }
  // Piers down the front and a ledge every few floors, or a long wall is only a pattern.
  const n = Math.max(2, Math.round(p.l / 7)), out = r.range(0.35, 0.7), step = r.int(3, 4); t.use({ color: shade(color, 0.96), kind: K.WALL, seed }); for (let i = 0; i <= n; i++) { const e = -p.l / 2 + 0.35 + (i / n) * (p.l - 0.7); t.box(-out, 0, e - 0.35, e + 0.35, y0, y1, 'nrf'); }
  for (let i = Math.max(1, Math.ceil((-4 - y0) / H)); i < storeys; i++) if (i % step === 0) t.box(-out - 0.25, 0, -p.l / 2 - 0.1, p.l / 2 + 0.1, y0 + i * H - 0.3, y0 + i * H + 0.1, 'nrtb');
  const core = r.range(3, 5), end = r.chance(0.6) ? -1 : 1, ce = end * (p.l / 2 - core / 2 - 0.4); // the lift and stair core, proud of the glass
  t.use({ color: shade(color, 1.12), kind: K.WALL, seed: seed * 0.5 }).box(-0.55, p.w * 0.3, ce - core / 2, ce + core / 2, y0, y1 + 3.6);
  if (r.chance(0.55)) t.use({ color: [0.3, 0.3, 0.36], kind: K.STAIRS, seed }).wall(t.side > 0 ? [-0.57, ce + 0.9] : [-0.57, ce - 0.9], t.side > 0 ? [-0.57, ce - 0.9] : [-0.57, ce + 0.9], y0, y1, [0, 0, 1, storeys]);
  plant(t, r, p, y1 + 0.4, true);
  if (own && site.dim === 1 && r.chance(0.7)) { // the tenants' own boards, out over the pavement
    const g = site.signs, wide = r.chance(0.35), a = r.pick((wide ? g.square : g.tall).filter((q) => q.vivid)), w = wide ? 2 : r.range(1.4, 1.9), h = w / a.ratio, y = Math.min(y1 - h - 0.4, r.range(1.3, 5)); t.blade(a, -0.5, -p.l / 2 + 0.35, y, w, 0.92, r.next()); t.light(-0.5 - w / 2, -p.l / 2 - 0.4, y + h / 2, shade(a.light, 0.18), 3.4); }
  if (site.dim === 1 && r.chance(0.5)) { const w = Math.min(p.w * 0.8, 9); t.sign(r.pick(site.signs.wide), 'n', p.w / 2, -p.l / 2 - 0.25, y1 - w / 4 - 0.4, w, 0.8, r.next() * 0.9); }
  if (y1 > 34) for (const [o, e] of [[0.2, -p.l / 2 + 0.4], [p.w - 0.8, p.l / 2 - 0.8]] as const) { t.use({ color: RED, kind: K.BLINK, seed: r.next() }).box(o, o + 0.5, e, e + 0.5, y1 + 1.3, y1 + 1.9); t.light(o, e, y1 + 1.7, [0.5, 0.06, 0.04], 1.4, 0); }
  return y1 + 1.3;
}

/** A pencil building: a storey per business, their boards stacked up the front, one big sign down the corner. */
export function pencil(site: Site, t: Lot, p: Plot, storeys: number, r: Rng, roof = true, own = true): number {
  const H = 3.1, color = r.pick(WALLS), seed = r.next(), y0 = t.ground, y1 = y0 + storeys * H, warm = r.chance(0.68), pick = (list: SignArt[]): SignArt => { for (let i = 0; i < 5; i++) { const a = r.pick(list); if (a.warm === warm && (a.vivid || i > 2)) return a; } return r.pick(list); };
  const cells = [Math.max(1, Math.round(p.l / 5)), Math.max(1, Math.round(p.w / 4)), storeys] as const, corner = r.chance(0.4);
  t.use({ color, kind: K.SHOPS, seed, glow: r.range(0.3, 0.9) * site.dim }).sides(0, p.w, -p.l / 2, p.l / 2, y0, y1, corner ? 'rn' : 'r', cells);
  if (!corner) { // a blind side wall, with the back stairs or a column of small lit windows
    t.use({ color: shade(color, 0.92), kind: K.WALL, seed: seed * 0.7 }).sides(0, p.w, -p.l / 2, p.l / 2, y0, y1, 'n');
    const o = p.w * r.range(0.5, 0.7), z = -p.l / 2 - 0.03, L = t.side > 0; if (!paint(site, t, 0, o - 1.6, -p.l / 2, y1, r)) clutter(t, 0, o - 1.6, -p.l / 2, y0, y1, r);
    if (r.chance(0.5)) { t.use({ color: STEEL, kind: K.STAIRS, seed }).box(o - 1.5, o + 1.5, z - 1.3, z, y0, y1 - 1, 'ro'); t.wall(L ? [o - 1.5, z - 1.3] : [o + 1.5, z - 1.3], L ? [o + 1.5, z - 1.3] : [o - 1.5, z - 1.3], y0, y1 - 1, [0, 0, 1, storeys]); }
    else t.use({ color, kind: K.WINDOWS, seed: seed * 0.9, glow: 0.7 }).wall(L ? [o - 1.3, z] : [o + 1.3, z], L ? [o + 1.3, z] : [o - 1.3, z], y0, y1, [0, 0, 1, storeys]);
  }
  t.use({ color: shade(color, 0.8), kind: K.WALL, seed }).sides(0, p.w, -p.l / 2, p.l / 2, y0, y1, 'fo').box(-0.1, p.w + 0.1, -p.l / 2 - 0.1, p.l / 2 + 0.1, y1, y1 + 0.9);
  if (site.dim < 1) { plant(t, r, p, y1 + 0.3, false); return y1 + 0.9; }
  if (r.chance(0.34)) { // neon run up the corner and round the top
    const tubeCol: Rgb = r.pick(warm ? [[1, 0.25, 0.42], [1, 0.5, 0.14], [1, 0.2, 0.14]] : [[0.2, 0.85, 0.9], [0.35, 0.45, 1], [0.3, 1, 0.6]] as Rgb[]); const ts = r.next() * 0.86; t.use(glassTube(tubeCol, ts));
    t.box(-0.22, -0.08, -p.l / 2 + 0.05, -p.l / 2 + 0.2, Math.max(y0, -8), y1 + 1, 'nr'); for (const y of [0.35, 0.85]) t.box(-0.24, -0.1, -p.l / 2, p.l / 2, y1 + y, y1 + y + 0.13, 'rb').box(-0.1, p.w, -p.l / 2 - 0.24, -p.l / 2 - 0.1, y1 + y, y1 + y + 0.13, 'nb');
    t.as(ts).light(-0.3, -p.l / 2, y1, shade(tubeCol, 0.22), 4); }
  // Boards. The corner by the oncoming driver carries them.
  const e = -p.l / 2 + 0.35, low = Math.max(y0 + H, -6), boards: { y: number; h: number; hang: () => void }[] = [];
  if (!own) { /* something bigger hangs there */ } else if (r.chance(0.55)) { let y = y1 - r.range(0.2, 1.2); const w = r.range(1.1, 1.55); for (let i = 0, n = r.int(1, 2); i < n; i++) { const a = pick(site.signs.tall), h = w / a.ratio; if (y - h < low) break; y -= h; const at = y, seed = r.next(); boards.push({ y, h, hang: () => { t.blade(a, 0, e, at, w, a.neon ? 0.95 : 0.78, seed); if (i === 0) t.light(-w / 2, e - 0.6, at + h / 2, shade(a.light, 0.2), 3.4); } }); y -= 0.35; } }
  else for (let i = storeys - 1 - r.int(0, 1), w = r.range(2, 2.7); i > 1; i--) { const y = y0 + i * H + 0.7; if (y < low) break; if (r.chance(0.82)) { const a = r.chance(0.22) ? r.pick(site.signs.square) : pick(site.signs.wide), k = a.ratio < 2 ? 1.5 : w, seed = r.next(); boards.push({ y, h: k / a.ratio, hang: () => { t.blade(a, 0, e, y, k, 0.8, seed); } }); } }
  // One wide board along the top of the front. Nothing hangs across it: from the road the corner's boards would cover its first letters.
  let clear = Infinity; if (r.chance(0.5) && y1 > 0) { const w = Math.min(p.l * 0.86, 7), y = y1 - w / 4 - 0.15, tall = boards.some((b) => b.h > 3.5), a = pick(site.signs.wide), seed = r.next(); if (!tall) { t.sign(a, 'r', -0.16, 0, y, w, 0.82, seed); clear = y - 0.3; } }
  for (const b of boards) if (b.y + b.h < clear) b.hang();
  if (!roof) return y1 + 0.9; const ad = r.chance(0.6) && p.w > 7 && site.dim === 1 ? site.poster() : null; if (ad) hoarding(t, r.chance(0.6) ? 'n' : 'a', p.w * 0.5, 0, y1 + 0.5, Math.min(p.w * 1.02, 9.5), ad, r); else plant(t, r, p, y1 + 0.3, false);
  return y1 + 0.9;
}

/** Flats: a balcony each, washing, doors along an open landing, a stair tower with every light on. */
export function flats(site: Site, t: Lot, p: Plot, storeys: number, r: Rng, near = true): number {
  const H = 2.9, color = r.pick([WALLS[0]!, WALLS[1]!, WALLS[6]!, WALLS[8]!, WALLS[10]!, WALLS[5]!]), seed = r.next(), y0 = t.ground, y1 = y0 + storeys * H, n = Math.max(2, Math.round(p.l / 4.6)), glow = r.range(0.3, 0.6) * site.dim;
  t.use({ color, kind: K.FLATS, seed, glow }).sides(0, p.w, -p.l / 2, p.l / 2, y0, y1, 'r', [n, 1, storeys]);
  t.use({ color, kind: K.WALL, seed }).sides(0, p.w, -p.l / 2, p.l / 2, y0, y1, 'nfo').box(-0.3, p.w + 0.15, -p.l / 2 - 0.15, p.l / 2 + 0.15, y1, y1 + 0.8);
  const L = t.side > 0, z = -p.l / 2 - 0.04, o = p.w * 0.62;
  t.use({ color: shade(color, 0.7), kind: K.STAIRS, seed }).wall(L ? [o - 1.4, z] : [o + 1.4, z], L ? [o + 1.4, z] : [o - 1.4, z], y0, y1, [0, 0, 1, storeys]);
  if (near) {
    const art = paint(site, t, 0, o - 1.5, -p.l / 2, y1, r); if (!art) clutter(t, 0.3, o - 1.5, -p.l / 2, y0, y1, r);
    const first = Math.max(0, Math.floor((-4 - y0) / H)); t.use({ color: shade(color, 1.14), kind: K.WALL, seed });
    for (let i = first; i < storeys; i++) { const y = y0 + i * H; t.box(-1.25, 0, -p.l / 2 + 0.25, p.l / 2 - 0.25, y - 0.15, y + 1.02, 'nrtb'); }
    // Party walls between the balconies.
    t.use({ color: shade(color, 0.95), kind: K.WALL, seed }); for (let i = 0; i <= n; i += 2) { const e = -p.l / 2 + 0.3 + (i / n) * (p.l - 0.6); t.box(-1.2, 0, e - 0.09, e + 0.09, y0 + first * H, y1, 'nr'); }
    if (!art && storeys > 5 && r.chance(0.8)) { const a = site.signs.number[r.int(0, 11)]!; t.sign(a, 'n', p.w * 0.2, z - 0.02, y1 - 4.4, 2.8, 0.1); }
  }
  if (near && site.dim === 1 && r.chance(0.4)) { const a = r.pick(site.signs.tall.filter((q) => q.vivid)), w = r.range(1.2, 1.6), h = w / a.ratio, y = r.range(1.2, 3.5); if (y + h < y1) { t.blade(a, -1.25, -p.l / 2 + 0.3, y, w, 0.9, r.next()); t.light(-1.3 - w / 2, -p.l / 2 - 0.4, y + h / 2, shade(a.light, 0.18), 3.2); } } // the shop downstairs
  plant(t, r, p, y1 + 0.4, false); if (r.chance(0.7)) tank(t, p.w * 0.5, p.l * 0.3, y1 + 0.4, r);
  return y1 + 0.8;
}

/** Two or three storeys and a tiled roof you look down on, windows on, a drying platform on top. */
export function house(t: Lot, p: Plot, storeys: number, r: Rng, glow = 0.85): number {
  const H = 2.9, color = r.pick([WALLS[0]!, WALLS[4]!, WALLS[8]!, WALLS[7]!]), seed = r.next(), y0 = t.ground, y1 = y0 + storeys * H, rise = 2.2, eave = 0.7, tile: Rgb = r.pick([[0.17, 0.24, 0.36], [0.36, 0.17, 0.14], [0.2, 0.3, 0.3]] as Rgb[]);
  t.use({ color, kind: K.WINDOWS, seed, glow }).sides(0, p.w, -p.l / 2, p.l / 2, y0, y1, 'nrfo', [Math.round(p.l / 2.4), Math.round(p.w / 2.4), storeys]);
  t.use({ color: tile, kind: K.ROOFTILE, seed }); const e0 = -p.l / 2 - eave, e1 = p.l / 2 + eave;
  t.flat(-eave, p.w / 2, e0, e1, y1, y1 + rise).flat(p.w / 2, p.w + eave, e0, e1, y1 + rise, y1);
  t.use({ color, kind: K.WALL, seed }); const m = t.m; for (const e of [e0 + eave, e1 - eave]) m.quad(t.at(0, e, y1), t.at(p.w, e, y1), t.at(p.w / 2, e, y1 + rise - 0.1), t.at(p.w / 2, e, y1 + rise - 0.1));
  return y1 + rise;
}

/** Bath-house: a big gabled roof and the chimney everyone steers by. */
export function bathhouse(site: Site, t: Lot, r: Rng): void {
  house(t, { w: 14, l: 18 }, 3, r); const y = 19;
  t.use({ color: [0.62, 0.5, 0.42], kind: K.WALL, seed: 0.4 }).tube(17, 3, t.ground, y, 1.25, 0.85, 10);
  t.use({ color: [0.7, 0.2, 0.14], kind: K.WALL }).tube(17, 3, y - 2.2, y - 0.9, 0.98, 0.94, 10, false);
  const a = site.signs.tall[15]!; t.sign(a, 'n', 17, 1.72, y - 9.6, 1.7, 0.9); t.light(17, 1, y - 6.5, [0.1, 0.18, 0.4], 5);
  steam(t, 17, 3, y - 0.3, 6.4, 14, [0.62, 0.62, 0.74], 0.3, 0.35); t.light(17, 3, y + 1.2, [0.16, 0.15, 0.2], 3, 0);
}

/** Five roofs, one over the other, each a little smaller, lamps hung at the corners. */
export function pagoda(t: Lot, o: number, e: number): void {
  const wood: Rgb = [0.52, 0.17, 0.11], tile: Rgb = [0.15, 0.25, 0.3], m = t.m; let y = t.ground; const tiers = 5, S = 1.62;
  t.use({ color: PALE, kind: K.CONCRETE }).box(o - 11, o + 11, e - 11, e + 11, y, y + 2.2); y += 2.2;
  for (let i = 0; i < tiers; i++) {
    const k = S * (1 - i * 0.115), b = 3.9 * k, eave = 7.4 * k, h = 3.9 * S * (1 - i * 0.05);
    t.use({ color: wood, kind: K.WALL, seed: 0.1, glow: 0.24 }).box(o - b, o + b, e - b, e + b, y, y + h, 'nrfo');
    t.use({ color: [1, 0.62, 0.26], kind: K.PLAIN, glow: 0.52 }); for (const u of [-0.5, 0.5]) { const L = t.side > 0; t.wall(L ? [o + (u - 0.28) * b, e - b - 0.03] : [o + (u + 0.28) * b, e - b - 0.03], L ? [o + (u + 0.28) * b, e - b - 0.03] : [o + (u - 0.28) * b, e - b - 0.03], y + h * 0.3, y + h * 0.72); t.wall(L ? [o - b - 0.03, e + (u + 0.28) * b] : [o - b - 0.03, e + (u - 0.28) * b], L ? [o - b - 0.03, e + (u - 0.28) * b] : [o - b - 0.03, e + (u + 0.28) * b], y + h * 0.3, y + h * 0.72); }
    y += h;
    // A roof with a dip in it and corners that lift: eave, waist, neck.
    const rings: [number, number, number][] = [[eave, y - 0.8, 1.6], [eave * 0.74, y + 0.6, 0.3], [b * 0.92, y + 1.9 * k, 0]];
    t.use({ color: tile, kind: K.ROOFTILE, seed: 0.3, glow: 0.05 });
    for (let j = 0; j < 2; j++) for (let q = 0; q < 4; q++) for (let h2 = 0; h2 < 4; h2++) {
      const P = (ring: [number, number, number], u: number): [number, number, number] => { const v = Math.abs(u) ** 3, lift = ring[2] * v, x = ring[0] * u, z = ring[0], c = q === 0 ? [x, -z] : q === 1 ? [z, x] : q === 2 ? [-x, z] : [-z, -x]; return t.at(o + c[0]!, e + c[1]!, ring[1] + lift); };
      const u0 = -1 + h2 / 2, u1 = u0 + 0.5; m.near(t.s, t.d + t.side * o, y); m.quad(P(rings[j]!, u0), P(rings[j]!, u1), P(rings[j + 1]!, u1), P(rings[j + 1]!, u0));
    }
    t.use({ color: [0.62, 0.3, 0.16], kind: K.WALL, glow: 0.3 }).flat(o - eave * 0.94, o + eave * 0.94, e - eave * 0.94, e + eave * 0.94, y - 0.68);
    for (const [a, c] of [[-1, -1], [1, -1]] as const) { t.use({ color: [1, 0.36, 0.16], glow: 0.7 }).tube(o + a * eave * 0.95, e + c * eave * 0.95, y - 1.4, y - 0.4, 0.42, 0.42, 6); t.light(o + a * eave * 0.95, e + c * eave * 0.95, y - 0.9, [0.7, 0.24, 0.09], 2.2); }
    y += 1.9 * k - 0.5;
  }
  t.use({ color: [0.62, 0.46, 0.2], kind: K.METAL, glow: 0.15 }).tube(o, e, y, y + 11, 0.34, 0.08, 6); for (let i = 0; i < 7; i++) t.tube(o, e, y + 2 + i * 1.05, y + 2.35 + i * 1.05, 1.15 - i * 0.1, 0.95 - i * 0.1, 8);
  t.light(o - 6, e - 6, t.ground + 6, [0.34, 0.15, 0.06], 16, 0).light(o, e - 8, y - 22, [0.24, 0.09, 0.04], 18, 0);
}

/** A broad old tree. `far` = one painted card. */
export function trees(t: Lot, o: number, e: number, size: number, r: Rng, base = t.ground, far = false): void {
  const [x, y, z] = t.at(o, e, base); root(t.s + e, t.d + t.side * o, base, y);
  broad(t.m, r, x, y, z, size, r.pick([GREEN.broad, GREEN.camphor, GREEN.shrub]), { near: !far });
}

/** The red and white tower: legs drawing together, floodlit orange, a deck with people on it. */
export function latticeTower(t: Lot, o: number, e: number): void {
  const H = 142, y0 = t.ground, half = (k: number): number => 1.2 + 21 * Math.pow(1 - k, 2.3), N = 13, m = t.m;
  for (let i = 0; i < N; i++) {
    const k0 = i / N, k1 = (i + 1) / N, a = half(k0), b = half(k1), ya = y0 + k0 * H, yb = y0 + k1 * H, red = i % 2 === 0;
    t.use({ color: red ? [0.86, 0.24, 0.1] : [0.86, 0.72, 0.58], kind: K.LATTICE, glow: 0.55, seed: 0.2 }); m.near(t.s, t.d + t.side * o, ya);
    const n = Math.max(1, Math.round((a * 2) / 9));
    for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) m.quad(t.at(o + p[0] * a, e + p[1] * a, ya), t.at(o + q[0] * a, e + q[1] * a, ya), t.at(o + q[0] * b, e + q[1] * b, yb), t.at(o + p[0] * b, e + p[1] * b, yb), { uv: [0, 0, n, Math.max(1, Math.round((yb - ya) / (a * 2 / n)))] });
    t.use({ color: red ? [0.8, 0.2, 0.09] : [0.8, 0.66, 0.52], kind: K.PLAIN, glow: 0.3 }); for (const p of [-1, 1]) for (const q of [-1, 1]) t.bar([o + p * a, e + q * a, ya], [o + p * b, e + q * b, yb], 1.5 - k0);
  }
  for (const [k, w, h] of [[0.4, 7.4, 6], [0.72, 3.6, 3.4]] as const) { const y = y0 + H * k; t.use({ color: [0.7, 0.62, 0.56], kind: K.WINDOWS, glow: 1, seed: 0.33 }).sides(o - w, o + w, e - w, e + w, y, y + h, 'nrfo', [Math.round(w * 1.4), Math.round(w * 1.4), 2]); t.use({ color: [0.75, 0.6, 0.5], kind: K.PLAIN, glow: 0.1 }).box(o - w - 0.4, o + w + 0.4, e - w - 0.4, e + w + 0.4, y + h, y + h + 0.8).flat(o - w, o + w, e - w, e + w, y); }
  t.use({ color: [0.86, 0.3, 0.14], kind: K.PLAIN, glow: 0.4 }).tube(o, e, y0 + H, y0 + H + 22, 0.8, 0.25, 6); t.use({ color: RED, kind: K.BLINK }).tube(o, e, y0 + H + 22, y0 + H + 23, 0.8, 0.8, 6); t.light(o, e, y0 + H + 22.5, [0.7, 0.09, 0.05], 4, 0);
  t.light(o, e, y0 + H * 0.42, [0.5, 0.22, 0.08], 26, 0); t.light(o, e, y0 + H * 0.75, [0.35, 0.14, 0.05], 18, 0);
}

/** A railway over the road, with a late train on it. */
export function* railway(site: Site, s: number, r: Rng): Generator<void, void> {
  const t = site.lot(s, 0, 1), y = 10.6, W = 4.4, half = site.leg.at(s).half, R = 150, seed = r.next();
  t.use({ color: [0.34, 0.36, 0.42], kind: K.WALL, seed });
  // Girder over the road, concrete either side.
  t.box(-R, R, -W, W, y - 1.1, y, 'nftb'); t.box(-R, R, -W - 0.2, -W, y - 0.2, y + 1, 'nft').box(-R, R, W, W + 0.2, y - 0.2, y + 1, 'nft');
  const span = half + 5; t.use({ color: [0.16, 0.34, 0.33], kind: K.WALL, seed: 0.8 }).box(-span, span, -W - 0.5, -W - 0.1, y - 2, y + 1.3, 'nftb').box(-span, span, W + 0.1, W + 0.5, y - 2, y + 1.3, 'nftb');
  t.use({ color: [0.2, 0.4, 0.38], kind: K.WALL, seed: 0.8 }); for (let o = -span; o <= span + 0.1; o += span / 5) t.box(o - 0.12, o + 0.12, -W - 0.62, -W - 0.5, y - 1.95, y + 1.25, 'nro');
  yield; for (let k = 0; k * 19 < R; k++) for (const side of [-1, 1]) { const o = side * (span + k * 19); if (!site.clear(t, o, 0, 1.6)) continue; t.use({ color: PALE, kind: K.WALL, seed }).box(o - 0.9, o + 0.9, -W + 0.6, W - 0.6, t.ground, y - 1.1, 'nrfo'); }
  t.use({ color: STEEL, kind: K.METAL }); for (let o = -R + 12; o < R; o += 27) { t.bar([o, -W + 0.2, y], [o, -W + 0.2, y + 6.4], 0.22).bar([o, W - 0.2, y], [o, W - 0.2, y + 6.4], 0.22).bar([o, -W, y + 6], [o, W, y + 6], 0.18); }
  t.bar([-R, -1.6, y + 5.3], [R, -1.6, y + 5.3], 0.07).bar([-R, 1.8, y + 5.3], [R, 1.8, y + 5.3], 0.07);
  yield; const line: Rgb = r.pick([[0.86, 0.3, 0.1], [0.1, 0.42, 0.3], [0.86, 0.6, 0.1], [0.12, 0.4, 0.62]] as Rgb[]), n = 6, at = -58 + r.range(-30, 24); // seldom centred
  for (let i = 0; i < n; i++) { const a = at + i * 20.2, b = a + 19.6; t.use({ color: line, kind: K.TRAIN, seed: ((seed * 7 + i * 0.31) % 1) }).sides(a, b, -3, -0.2, y + 0.9, y + 3.9, 'nfro', [2, 4, 1]); t.use({ color: [0.42, 0.44, 0.48], kind: K.METAL }).flat(a, b, -3, -0.2, y + 3.9).box(a + 5, b - 5, -2.4, -0.8, y + 3.9, y + 4.5); t.use({ color: DARK }).box(a + 0.6, b - 0.6, -2.8, -0.4, y + 0.1, y + 0.9, 'nf'); }
  for (let i = 0; i < n; i += 2) t.light(at + i * 20.2 + 10, -3.4, y + 2.6, [0.16, 0.13, 0.08], 9);
}

/** A department store on the corner: a lit clock, a stack of rings, everything a bit too bright. */
export function store(site: Site, t: Lot, r: Rng): void {
  const p = { w: 22, l: 30 }, top = office(site, t, p, 10, r), g = site.signs, clock = g.square[12]!;
  t.use({ color: WALLS[0]!, kind: K.WALL, seed: 0.6 }).box(-0.9, 7.5, -p.l / 2 - 0.9, -p.l / 2 + 7.5, t.ground, top + 9);
  t.sign(clock, 'n', 3.3, -p.l / 2 - 1.05, top + 2.2, 5.6, 0.95).sign(clock, 'r', -1.05, -p.l / 2 + 3.3, top + 2.2, 5.6, 0.95);
  const a = g.tall[r.pick([1, 2, 28])]!; t.sign(a, 'n', 3.3, -p.l / 2 - 1.05, top - 15.4, 4, 0.95).sign(a, 'r', -1.05, -p.l / 2 + 3.3, top - 15.4, 4, 0.95); t.light(3, -p.l / 2 - 2, top - 7, shade(a.light, 0.3), 8);
  for (let i = 0; i < 3; i++) t.use({ color: i % 2 ? [1, 0.35, 0.5] : [0.4, 0.9, 0.95], glow: 0.8 }).box(-1.15 - i * 0.1, 7.75 + i * 0.1, -p.l / 2 - 1.15 - i * 0.1, -p.l / 2 + 7.75 + i * 0.1, top + 9 + i * 0.75, top + 9.3 + i * 0.75, 'nrfob');
  const ad = site.poster(); if (ad) hoarding(t, 'a', 14, 4, top - 0.4, 12, ad, r);
}
export const lampWhite = TUBE, rust = RUST;
