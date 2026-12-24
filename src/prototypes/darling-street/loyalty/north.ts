import { arched, bays, glass, plate } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type Mesher } from '../mesher';
import { cover, front, mark, panes, shop, urn, type Shop } from '../parade';
import { cafeTable } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { ARCH, blade, bollard, boss, dentils, doorstep, finial, lid, long, mass, NORTHWARD, pilaster, plot, shaped, shell, SWOOP, wall, type Lot } from './bits';

const D = 2.1; // the footpath here is barely wider
const lot = (l: Lot, d = 14) => plot(l, 0, d, NORTHWARD);
/** Lots, left end then right end of the front, and what fills them behind the shop: how far back it runs, how high, wall, roof, pitch. */
const LOTS: Record<string, [Lot, ...[number, number, number, string, string, number?][]]> = {
  243: [[-316.1, -80.2, -309, -78.6], [15, 25, 4.6, '#d8d2c6', '#a8594d', 0.35]],
  245: [[-323.3, -81.9, -316.1, -80.2], [14, 24, 4, '#e6e1d5', '#d6d3c8']],
  247: [[-330.2, -83.5, -323.3, -81.9], [14, 27, 4.2, '#ddd3b4', '#c9ccc8']],
  249: [[-337.8, -85.2, -330.2, -83.5], [14, 23, 3.6, '#d3cbbd', '#aeb4b4', 0.3]],
  251: [[-349.1, -87.8, -337.8, -85.2], [16, 39, 4.4, '#c7c7c4', '#e0ded6']],
  263: [[-391.8, -97, -385.3, -95.5], [14, 26, 4.2, '#c8d3d8', '#d9d7cf']],
  265: [[-402, -99.3, -391.8, -97], [15, 27, 4.4, '#d2c6b2', '#b7bbb9', 0.3]],
  267: [[-409.2, -100.9, -402, -99.3], [11.4, 25, 4, '#8d6b58', '#9a5148', 0.32]],
  273: [[-431.6, -106, -424.1, -104.3], [13, 23.5, 3.8, '#e6e2d8', '#c4c9c8', 0.25]],
  275: [[-439, -107.6, -431.6, -106], [14, 24, 4.4, '#e6e2d8', '#d9d7cf']],
  279: [[-444.8, -108.9, -439, -107.6], [13, 24, 4, '#d9bd84', '#b7bbb9', 0.3]],
  281: [[-450.4, -110.2, -444.8, -108.9], [14, 25, 4.2, '#a9aaae', '#c9ccc8']],
  283: [[-457.6, -111.8, -450.4, -110.2], [14, 26, 4.4, '#c5ccd1', '#a7564c', 0.3]],
  287: [[-461.9, -112.8, -457.6, -111.8], [13, 26, 3.8, '#e4e0d6', '#d6d3c8']],
  289: [[-469.3, -116.2, -461.9, -112.8], [13, 26, 4.2, '#ded4bf', '#c4c9c8', 0.2]],
};
const of = (n: number, d?: number) => lot(LOTS[n][0], d);
const DARK = '#33363c', SMOKE = '#5a5e64';

const SHOPS: Shop[] = [
  { at: '243 Darling Street', p: of(243, 15), h: 7.9, wc: '#76869a', trim: '#8f9dae', rc: '#7da083', roof: 'flat', rk: 'iron', sc: ['#76869a'], up: { code: 'w.w', y: 4, high: 1.9, trim: '#c9d0d6' }, heads: 'flat', piers: '#6b7b8f', bands: [[3.7]], fronts: [{ from: 0.04, to: 0.68, c: '#2c2f35', kind: 'fold', top: 2.85, fit: 'bar' }], awn: { d: D, c: '#cdd3d6', edge: '#dfe2e1', deep: 0.3 } },
  { at: '245 Darling Street', p: of(245), h: 7, wc: '#f0eee6', trim: '#4c5057', rc: '#857a5e', rk: 'iron', up: { code: 'bbb', high: 1.6, trim: '#e2dfd5' }, par: { h: 0.75, c: '#f0eee6' }, fronts: [{ from: 0.04, to: 0.62, c: '#3a3d43', door: 0.55, stall: '#4a4e55', fit: 'books', form: 'bay', lead: '#8fa8b5', goods: ['crates'] }, { from: 0.67, to: 0.97, c: '#26282d', door: 0.8, stall: '#26282d', fit: 'clothes', form: 'recess', hang: ['Vintage', '#26282d', '#e9d9b4'], goods: ['rack'] }], awn: { d: D, c: SMOKE, edge: '#2f3339', text: 'Hill of Content Bookshop' } },
  { at: '247 Darling Street', p: of(247), h: 7.1, wc: '#e7c964', trim: '#d3b552', rc: '#c9ccc8', par: { h: 0.6 }, fronts: [{ from: 0.13, to: 0.97, c: DARK, door: 0.75, fit: 'shoes', form: 'split', goods: ['rack'] }], awn: { d: D, c: '#4a4d52', edge: '#2f3238', text: 'THE VILLAGE SPORT', fg: '#efce55' }, names: [['247', 0.065, 2.2, 0.62, 0.34, '#e7c964', '#33363c']] },
  { at: '249 Darling Street', p: of(249), h: 7.1, wc: '#cfc8bb', trim: '#e4dfd3', rc: '#8f9698', roof: 'hip', pitch: 0.42, up: { code: 'w.w', high: 1.6, trim: '#8497a6' }, tile: '#eeebe2', fronts: [{ from: 0.06, to: 0.44, c: '#2f3338', kind: 'sash', code: 'v' }, { from: 0.5, to: 0.97, c: '#2f3338', kind: 'fold', top: 2.7, fit: 'cafe', goods: ['stools', 'board'] }], awn: { d: D, c: '#565a61', edge: '#3f434a', text: 'Cafe Berlin' } },
  { at: '251 Darling Street', p: of(251, 16), h: 7.4, wc: '#c3c4c3', trim: '#d5d5d1', rc: '#dcdad1', up: { code: 'v.v.v', y: 3.8, high: 1.5, trim: '#a9acad', dark: '#8c9092' }, fronts: [{ from: 0.03, to: 0.36, c: '#363a40', door: -1, stall: '#5b5f64', fit: 'office' }, { from: 0.38, to: 0.68, c: '#efece3', door: 0.12, stall: '#e4e0d5', fit: 'hair', form: 'recess' }, { from: 0.72, to: 0.97, c: '#43474d', kind: 'sash', code: 'd.' }], awn: { d: D, c: '#8f9ea3', edge: '#43474d', deep: 0.3 } },
  { at: '263 Darling Street', p: of(263), h: 7.2, wc: '#bfcfd8', trim: '#f1eee5', rc: '#a5604e', rk: 'iron', up: { code: 'aaaa', high: 1.5 }, heads: 'arch', bands: [[3.75]], par: { h: 0.8 }, fronts: [{ from: 0.05, to: 0.95, c: '#4b4f55', kind: 'fold', top: 2.8, fit: 'bottles', goods: ['crates'] }], awn: { d: D, c: '#8b9093', edge: '#4a4d52', deep: 0.55, text: 'BWS', fg: '#f0a04b' } },
  { at: '265A Darling Street', p: of(265, 15), h: 7.5, wall: 'stone', wc: '#dccfb6', trim: '#efe7d5', rc: '#96584f', roof: 'hip', pitch: 0.4, sc: ['#d5c7ae', '#d5c7ae'], up: { code: 'AAA', high: 1.8, trim: '#efe7d5' }, heads: 'arch', bands: [[3.75, 0.16]], fronts: [{ from: 0.04, to: 0.47, c: '#383b41', door: 0.8, fit: 'papered' }, { from: 0.53, to: 0.96, c: '#4a4238', door: 0.2, fit: 'clothes', form: 'recess' }], awn: { d: D, c: '#9ba09f', edge: '#6b7074' } },
  { at: '273 Darling Street', p: of(273, 13), h: 7, wc: '#f1efe8', trim: '#dfdcd2', rc: '#bdc3c2', rk: 'iron', up: { code: 'bWW', high: 1.5, trim: '#f7f5ee', panes: 3 }, par: { h: 0.5 }, tile: '#e08a4e', fronts: [{ from: 0.05, to: 0.22, c: '#4a4d52', door: 0.5, top: 2.4 }, { from: 0.26, to: 0.96, c: '#e0733c', kind: 'fold', top: 2.4, fit: 'chemist', goods: ['rack', 'buckets'] }], awn: { d: D, c: '#e0733c', edge: '#dd6a35', deep: 0.56, text: 'BALMAIN COMMUNITY PHARMACY', fg: '#fdf6e8' }, names: [['COMMUNITY PHARMACY', 0.61, 2.47, 3.6, 0.36, '#dd6a35', '#fdf6e8']] },
  { at: '275 Darling Street', p: of(275), h: 7.3, wc: '#efece4', trim: '#d9d5c9', rc: '#d9d7cf', up: { code: 'bbb', high: 1.7, trim: '#f7f5ee' }, bands: [[3.8]], par: { h: 0.7, ped: 'block', w: 2.8 }, fronts: [{ from: 0.05, to: 0.95, c: '#f0eee6', door: 0.35, stall: '#e4e0d5', fit: 'office', form: 'recess', goods: ['pots'] }], awn: { d: D, c: '#dcdad2', edge: '#f1efe8', text: 'Balmain Village Health', fg: '#4f7f86' } },
  { at: '279 Darling Street', p: of(279, 13), h: 7.4, wc: '#e6c27a', trim: '#8e4d42', rc: '#b7bbb9', up: [], piers: '#dcb66c', bands: [[3.8, 0.14], [7, 0.13]], par: { h: 0.55, c: '#e6c27a' }, fronts: [{ from: 0.06, to: 0.94, c: '#393b40', door: 0.75, fit: 'fish', form: 'counter', tiles: ['#5d6f66'], goods: ['stools'] }], awn: { d: D, c: '#4a4d52', edge: '#2f3238', deep: 0.5, text: 'SUSHI HUB', fg: '#f2efe6' } },
  { at: '281 Darling Street', p: of(281), h: 7.3, wc: '#62656c', trim: '#e9e6dc', rc: '#c9ccc8', up: { code: 'w.w', high: 1.8, trim: '#f3f1ea' }, heads: 'flat', bands: [[3.8, 0.1]], par: { h: 0.95, rail: true, c: '#dcd9cf', tops: 'urn' }, fronts: [{ from: 0.05, to: 0.95, c: '#33363c', kind: 'fold', top: 2.8, fit: 'cafe' }], awn: { d: D, c: '#cfd0cc', edge: '#dcdcd7', text: 'BERTONI', fg: '#3f434a' } },
  { at: '283 Darling Street', p: of(283), h: 7.3, wc: '#b9c4cd', trim: '#e6e8e6', rc: '#a7564c', rk: 'iron', quoins: '#d6dcde', up: { code: 'a.a', high: 1.7, trim: '#f1f0ea' }, heads: 'arch', bands: [[3.8]], par: { h: 0.9, tops: 'pier', ped: 'arch', w: 2 }, fronts: [{ from: 0.04, to: 0.55, c: '#4a4e55', kind: 'fold', fit: 'cafe' }, { from: 0.6, to: 0.93, c: '#b2453f', door: 0.5, stall: '#b2453f', fit: 'bread', tiles: ['#f1efe8', '#b2453f'], goods: ['board'] }], awn: { d: D, c: '#dcdad2', edge: '#f1efe8', text: 'Darling Pies & Cakes', fg: '#a34a3f' } },
  { at: '287 Darling Street', p: of(287, 13), h: 7.1, wc: '#efede6', trim: '#d5d2c8', rc: '#d6d3c8', up: { code: 'a', high: 1.8, trim: '#f7f5ee' }, heads: 'arch', bands: [[3.8]], par: { h: 0.7 }, fronts: [{ from: 0.08, to: 0.92, c: '#f1efe8', door: 0.85, stall: '#e4e0d5', fit: 'clothes', form: 'bay', lead: '#9fb8a6' }], awn: { d: D, c: '#a9adad', edge: '#8a8f92' } },
  { at: '289 Darling Street', p: of(289, 13), h: 7, wc: '#eadfc6', trim: '#cdbd9d', rc: '#c4c9c8', rk: 'iron', up: { code: 'W.W', high: 1.6, trim: '#f5f1e6', panes: 2 }, bands: [[3.8]], fronts: [{ from: 0.03, to: 0.97, c: '#8f4a42', kind: 'fold', top: 2.8, fit: 'homewares', goods: ['buckets', 'rack'] }], awn: { d: D, c: '#b5584f', edge: '#b0453f', deep: 0.5, text: 'My Choice Variety Store' } },
];

/** The Cricketers Arms' long run of parapet over the corner of Ford Street. */
function* cricketers(b: Brush) {
  const p: P2[] = [[-356.2, -89.36], [-349.1, -87.8], [-340.6, -104.6], [-349.4, -110.2], [-357.4, -93.6]], WALL = '#d8d8d4', TRIM = '#565a62', INK = '#34363c';
  const { f, w, m, l } = shop(b, { p, h: 7.3, wc: WALL, trim: '#b9bab7', rc: '#8fa0ab', rk: 'iron', sc: [WALL], up: { code: 'w.w', high: 1.5, y: 4, trim: '#efede5' }, fronts: [{ from: 0.13, to: 0.9, c: INK, kind: 'sash', code: 'vv' }], awn: { d: 1.95, c: '#565a61', edge: '#2f3238', text: 'THE CRICKETERS', fg: '#efce55' } });
  const side = wall(p[3], p[4], f.oy), sl = long(p[3], p[4]), cl = long(p[4], p[0]);
  // the splayed corner, and the wall along Ford Street
  front(m, l, 0.5, cl - 0.5, { c: INK, door: 0.5 }); bays(m, l, 0.6, cl - 0.6, 4, 'w', { trim: '#efede5', door: INK, up: true, high: 1.5, panes: 1 });
  bays(m, side, 1, sl - 0.6, 0, '.v.dvv', { trim: INK, door: INK, dark: INK, panes: 1 }); bays(m, side, 1, sl - 0.6, 4, 'w.w.w', { trim: '#efede5', door: INK, up: true, high: 1.5, panes: 1 });
  const plain = { d: 1.7, c: '#565a61', edge: '#2f3238' }; cover(b, l, -0.4, cl + 0.5, plain); cover(b, side, sl - 11, sl + 0.3, { ...plain, d: 1.3 });
  for (const [g, x0, x1] of [[f, 0, w], [l, 0, cl], [side, 0, sl]] as [Frame, number, number][]) { m.box(g, x0 - 0.02, 7.1, 0, x1 + 0.02, 7.36, 0.2, TRIM, M.PLAIN, 'b'); m.box(g, x0, 7.36, -0.24, x1, 7.8, 0, WALL, M.RENDER); m.box(g, x0 - 0.02, 7.8, -0.3, x1 + 0.02, 7.92, 0.08, TRIM, M.PLAIN); m.box(g, x0, 3.72, 0, x1, 3.88, 0.12, TRIM, M.PLAIN, 'b'); }
  yield;
  // Hoods like flat boxes over the upstairs windows, and a parapet that swoops up between ball finials.
  for (const [g, x0, x1, n] of [[f, 0.05 * w, 0.95 * w, 3], [l, 0.6, cl - 0.6, 1], [side, 1, sl - 0.6, 5]] as [Frame, number, number, number][]) for (let i = 0; i < n; i += 2) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; m.box(g, x - 0.85, 6.24, 0, x + 0.85, 6.46, 0.34, TRIM, M.PLAIN, 'b'); for (const e of [-0.68, 0.68]) m.box(g, x + e - 0.09, 5.98, 0, x + e + 0.09, 6.24, 0.24, TRIM, M.PLAIN, 'b'); }
  shaped(m, f, w / 2, 7.8, SWOOP(w * 0.42, 1.7), WALL, TRIM); shaped(m, l, cl / 2, 7.8, SWOOP(cl * 0.46, 1.3), WALL, TRIM); shaped(m, side, sl - 5.2, 7.8, SWOOP(3.6, 1.6), WALL, TRIM);
  boss(m, f, w / 2, 8.75, 0.05, 0.34, 0.34, TRIM);
  for (const [g, x] of [[f, 0.16], [f, w - 0.22], [l, 0.16], [side, sl - 10]] as [Frame, number][]) { m.box(g, x - 0.22, 7.36, -0.33, x + 0.22, 8.2, 0.1, WALL, M.RENDER); finial(m, g, x, 8.2, -0.1, TRIM, 0.85); }
  // a sandstone pier by its neighbour, and the brewery's lamp over the door
  pilaster(m, f, w - 0.36, 0.7, -0.3, 2.95, '#c9ab84', 0.12); blade(b, l, cl / 2, 4.1, 5.3, 0.75, 'HOTEL', INK, '#efce55');
  mass(b, [[-340.4, -104.6], [-332.4, -121], [-341, -126.8], [-349.2, -110.2]], ground(-342, -112) + 0.6, 4.4, '#e3e1da', '#9aa8b0', { pitch: 0.3 });
  for (const t of [0.3, 0.72]) { const [x, , z] = f.at(w * t, 0, 1.3); cafeTable(b.chunks.at(x, z), x, z, { top: '#d9c9a8', chairs: [0.4, 3.5], tone: '#55585c' }); b.discs.push([x, z, 0.6]); }
}

/** Two banks in one long, low building. */
function* banks(b: Brush) {
  const p: P2[] = [[-385.3, -95.5], [-369.3, -92], [-357.4, -117.2], [-373.6, -121.4]], H = 5.3, y = doorstep(p[0], p[1]), f = wall(p[0], p[1], y), L = long(p[0], p[1]), m = b.chunks.at(-377, -98), BLOND = '#cdb896', COAL = '#45484f', GOLD = '#efc94c';
  shell(m, p, y, H, BLOND, M.BRICK, -5); lid(m, p, y + H - 0.25, '#d9d7cf', M.IRON); b.solids.push({ p, top: y + H });
  p.forEach((a, i) => { const q = p[(i + 1) % 4]; m.box(wall(a, q, y), -0.05, H - 0.1, -0.3, long(a, q) + 0.05, H + 0.1, 0.12, '#e7e4da', M.PLAIN); });
  const half = L - 8.4;
  // Left, weatherboards over a red and white band.
  for (const [x0, y0, x1, y1] of [[0.12, 2.95, half - 0.02, H - 0.1], [0.12, -0.4, 0.34, 2.95], [half - 0.34, -0.4, half - 0.02, 2.95]]) m.box(f, x0, y0, 0, x1, y1, 0.07, '#f0eee7', M.BOARD, 'bd'); m.box(f, 0.1, 2.95, 0, half, 3.55, 0.24, '#f3f1ea', M.PLAIN, 'b'); m.box(f, 0.1, 3.55, 0, half, 3.68, 0.28, '#c9453f', M.PLAIN, 'b');
  b.signs.add(f, half * 0.4, 3, 0.26, 3, 0.5, 'st.george', '#f3f1ea', '#b9403b'); front(m, f, 0.4, half - 0.4, { c: '#5a5e64', door: 0.86, stall: '#eceae2', fit: 'bank' }, 0.02); m.box(f, 0.4, 2.7, 0.06, half - 0.4, 2.95, 0.16, '#b9403b', M.PLAIN, 'b');
  yield;
  // Right, charcoal panels round a white wall, with the way in cut back at the corner.
  m.box(f, half, -0.4, 0, L, H - 0.1, 0.1, COAL, M.PLAIN, 'bd'); m.box(f, half, 3.0, 0.1, L + 0.02, 3.18, 0.2, GOLD, M.PLAIN, 'b'); b.signs.add(f, half + 3.6, 3.6, 0.12, 5, 0.62, 'CommonwealthBank', COAL, '#f4f1e6');
  { const x = L - 1.2, h = 3.94; m.poly([f.at(x - 0.45, h, 0.13), f.at(x, h - 0.45, 0.13), f.at(x + 0.45, h, 0.13), f.at(x, h + 0.45, 0.13)], GOLD, M.PLAIN); m.poly([f.at(x, h - 0.45, 0.14), f.at(x + 0.45, h, 0.14), f.at(x + 0.12, h + 0.02, 0.14)], '#5b5a55', M.PLAIN); }
  m.box(f, half + 0.3, 0, 0.1, L - 3, 2.95, 0.16, '#eceae3', M.RENDER, 'b'); panes(m, f, half + 0.8, 0.7, half + 4.4, 2.7, 3, 1, COAL, M.SHOP, 0.175); front(m, new Frame(...f.at(0, 0, 0.11), f.ux, f.uz), L - 2.7, L - 0.3, { c: '#33363c', door: 0.5, fit: 'bank' });
  const g = wall(p[1], p[2], y), gl = long(p[1], p[2]);
  m.box(g, 0, -0.6, 0, 3.4, H - 0.1, 0.1, COAL, M.PLAIN, 'bd'); m.box(g, 0, 3, 0.1, 3.4, 3.18, 0.2, GOLD, M.PLAIN, 'b'); panes(m, g, 0.5, 0.6, 3, 2.7, 2, 1, COAL, M.SHOP, 0.1);
  m.box(g, 4.4, 2.6, 0, gl - 3, 3.9, 0.03, '#e7e4da', M.RENDER, 'b'); for (let x = 5; x < gl - 5; x += 2.9) panes(m, g, x, 2.72, x + 2.4, 3.78, 2, 1, '#6b7074', M.GLASS, 0.03); bays(m, g, gl - 7, gl - 2, 0, 'd.', { trim: '#6b7074', door: '#7b7f82', lift: (x) => { const q = g.at(x, 0, 0.5); return ground(q[0], q[2]) - y; } });
  yield;
  // Louvres round the plant on the roof.
  const q = new Frame(-371.5, y + H - 0.2, -99, f.ux, f.uz); for (const [x0, z0, x1, z1] of [[-3, -3, 2.4, 2.2]]) { m.box(q, x0, 0, z0, x1, 1.7, z1, '#dfddd5', M.BOARD, 'd'); }
  m.box(q, -10, 0, -14, -6, 0.9, -9, '#c4c8c6', M.IRON, 'd'); m.box(q, -2, 0, -16, 1, 0.8, -12, '#c4c8c6', M.IRON, 'd');
}

/** The glass bank on the corner of Mort Street. */
function* anz(b: Brush) {
  const p: P2[] = [[-479.2, -122.6], [-472.8, -117.8], [-469.3, -116.2], [-457, -142.2], [-465.2, -149.2], [-468.2, -147.6]], H = 4.5, y = doorstep(p[0], p[1]), m = b.chunks.at(-469, -128), NAVY = '#4b5f86', STEEL = '#6b7278';
  shell(m, p, y, H, '#b9bbb9', M.RENDER, -4); lid(m, p, y + H - 0.15, '#dddbd2', M.IRON); b.solids.push({ p, top: y + H });
  for (const [i, x0, x1] of [[5, 6, long(p[5], p[0])], [0, 0, long(p[0], p[1])], [1, 0, long(p[1], p[2])]]) {
    const f = wall(p[i], p[(i + 1) % 6], y);
    m.box(f, x0, -2.4, 0, x1, 0.4, 0.09, '#a9a49a', M.STONE, 'bd'); panes(m, f, x0 + 0.15, 0.4, x1 - 0.15, 3.2, Math.max(2, Math.round((x1 - x0) / 1.5)), 1, STEEL, M.SHOP, 0.03); m.box(f, x0, 3.3, -0.1, x1, H + 0.15, 0.22, NAVY, M.PLAIN, 'b');
    cover(b, f, x0, x1, { d: i === 5 ? 1.9 : 2, y: 3, deep: 0.24, drop: 0.06, c: '#c9cdcb', edge: '#8b9296' });
    yield;
  }
  const f = wall(p[0], p[1], y), g = wall(p[5], p[0], y), gl = long(p[5], p[0]);
  b.signs.add(f, 3.6, 3.5, 0.24, 2.4, 0.78, 'ANZ', NAVY, '#f4f1e6'); b.signs.add(g, gl - 4, 3.5, 0.24, 2.4, 0.78, 'ANZ', NAVY, '#f4f1e6'); front(m, new Frame(...f.at(0, 0, 0.14), f.ux, f.uz), 5.2, 7.6, { c: STEEL, door: 0.5, form: 'split', fit: 'bank' });
  bays(m, g, 0.6, 6, 0, 'd.w', { trim: STEEL, door: '#7b7f82', panes: 1, lift: (x) => { const q = g.at(x, 0, 0.5); return ground(q[0], q[2]) - y; } });
  m.box(f, 1, H - 0.2, -16, 5, H + 1, -11, '#c4c8c6', M.IRON, 'd'); m.box(f, 6.5, H - 0.2, -12, 9, H + 0.8, -8, '#cfd2cf', M.IRON, 'd');
}

/** Dark fine-lined lamps, clocks and gables that the plain shopfronts want on top. */
function* trimmings(b: Brush) {
  const built = new Map<string, ReturnType<typeof shop>>();
  for (const s of SHOPS) { built.set(s.at!.slice(0, 3), shop(b, s)); yield; }
  const get = (n: number) => built.get(String(n))!;
  { // 243: slate blue under a green shaped gable, a gilded door at the corner, arches along McDonald Street
    const { f, w, m, l, r } = get(243), ll = 15, MOSS = '#7da083', CAP = '#94b397', GOLD = '#d9b25f'; shaped(m, f, w / 2, 7.9, ARCH(w * 0.36, 1.9, 0.36), MOSS, CAP); m.box(f, 0, 7.96, -0.24, w, 8.5, 0, MOSS, M.RENDER); m.box(f, -0.04, 8.5, -0.3, w + 0.04, 8.62, 0.08, CAP, M.PLAIN);
    m.box(r, 0, 7.96, -0.24, 15, 8.5, 0, MOSS, M.RENDER); m.box(r, -0.04, 8.5, -0.3, 15.04, 8.62, 0.08, CAP, M.PLAIN); m.box(r, 0, 3.7, 0, 15, 3.88, 0.1, '#8f9dae', M.PLAIN, 'b'); m.box(r, 0, 7.5, 0, 15, 7.7, 0.12, '#8f9dae', M.PLAIN, 'b');
    const d0 = w * 0.76, d1 = w * 0.95; m.box(f, d0 - 0.08, 0, 0, d1 + 0.08, 2.75, 0.06, '#26282d', M.PLAIN, 'bd'); m.box(f, (d0 + d1) / 2 - 0.02, 0.05, 0.06, (d0 + d1) / 2 + 0.02, 2.65, 0.09, GOLD, M.PLAIN, 'b'); for (const s of [0.27, 0.73]) for (const [y, q] of [[0.7, 0.26], [1.4, 0.2], [2.05, 0.26]]) { boss(m, f, d0 + (d1 - d0) * s, y, 0.075, q, q, GOLD, 14); boss(m, f, d0 + (d1 - d0) * s, y, 0.09, q * 0.62, q * 0.62, '#26282d', 12); boss(m, f, d0 + (d1 - d0) * s, y, 0.105, q * 0.28, q * 0.28, GOLD, 8); }
    for (const x of [0.24, w - 0.24]) { m.box(f, x - 0.26, 7.9, -0.33, x + 0.26, 9, 0.1, MOSS, M.RENDER); m.box(f, x - 0.34, 9, -0.38, x + 0.34, 9.12, 0.18, CAP, M.PLAIN); m.blob(f.at(x, 9.36, -0.1), [0.22, 0.24, 0.22], CAP, 1, 0, 8); }
    for (const x of [2.4, 5.6, 8.8, 12]) { arched(m, r, x, 0.9, 1.3, 2.3, 0.02, '#c9d0d6', { bars: 2, sill: '#8f9dae', edge: 0.1 }); arched(m, r, x, 4.6, 1.1, 2, 0.02, '#c9d0d6', { bars: 2, sill: '#8f9dae', edge: 0.1 }); }
    m.poly([l.at(ll, 7.8, 0.01), l.at(ll, 9, 0.01), l.at(ll - 0.8, 8.95, 0.01), l.at(ll - 1.6, 8.6, 0.01), l.at(ll - 2.4, 8.25, 0.01), l.at(ll - 3.6, 8.2, 0.01), l.at(ll - 3.6, 7.8, 0.01)], '#76869a', M.RENDER); boss(m, f, w / 2, 8.9, 0.06, 0.4, 0.3, CAP);
  }
  blade(b, get(245).f, get(245).w * 0.97, 3.9, 6.3, 0.62, '', '#2f3339', '#f2efe6');
  yield;
  { // 247: one big window with a clock in it
    const { f, w, m } = get(247), x = w * 0.5; panes(m, f, x - 1.35, 4, x + 1.35, 6.5, 3, 2, DARK); boss(m, f, x, 5.3, 0.14, 0.78, 0.78, DARK, 20); boss(m, f, x, 5.3, 0.16, 0.7, 0.7, '#f4f2ea', 20);
    m.rod(f.at(x, 5.3, 0.18), f.at(x + 0.02, 5.82, 0.18), 0.03, 0.025, DARK, 4); m.rod(f.at(x, 5.3, 0.18), f.at(x + 0.36, 5.44, 0.18), 0.035, 0.03, DARK, 4); for (let i = 0; i < 12; i++) { const a = i * 0.5236; m.blob(f.at(x + Math.cos(a) * 0.58, 5.3 + Math.sin(a) * 0.58, 0.17), [0.04, 0.04, 0.02], DARK, 1, 0, 4); }
    blade(b, f, 0.4, 3.9, 6, 0.6, 'SPORT', '#2f3238', '#efce55'); pilaster(m, f, 0.45, 0.8, -0.4, 3, '#e7c964', 0.07);
  }
  { const { f, w, m } = get(249); dentils(m, f, 0.1, w - 0.1, 6.82, '#e4dfd3', 0.36, 0.2, 0.22); m.box(f, 0, 6.6, 0, w, 6.76, 0.1, '#e4dfd3', M.PLAIN, 'b'); m.blob(f.at(w * 0.47, 2.25, 0.16), [0.15, 0.15, 0.12], '#f6efd2', 1, 0, 8); }
  { const { f, w, m } = get(251); for (let x = 0.7; x < w * 0.35; x += 0.42) m.box(f, x, 0.5, 0.14, x + 0.05, 2.6, 0.18, '#4b4f55', M.PLAIN, 'btd'); m.box(f, w * 0.7, -0.4, 0, w, 3.2, 0.03, '#a9abaa', M.RENDER, 'bd'); }
  yield;
  { // 265A: a deep eave on brackets, all round
    const { f, w, m } = get(265); m.box(f, -0.3, 7.3, -0.2, w + 0.3, 7.6, 0.62, '#efe7d5', M.PLAIN); m.box(f, -0.1, 6.98, 0, w + 0.1, 7.3, 0.14, '#e6dcc7', M.RENDER, 'b'); dentils(m, f, 0, w, 6.94, '#d5c7ae', 0.78, 0.36, 0.5);
    for (const x of [0.2, w / 2, w - 0.2]) m.box(f, x - 0.2, 3.9, 0, x + 0.2, 6.96, 0.08, '#e6dcc7', M.STONE, 'bd');
  }
  { // 267: the bakery's front under its brick gable
    const l = LOTS[267][0], q: [P2, P2] = [[l[0], l[1]], [l[2], l[3]]], f = wall(...q, doorstep(...q)), w = long(...q), m = b.chunks.at(...q[0]); m.box(f, 0.05, -0.5, 0, w - 0.05, 3.2, 0.03, '#efe6d2', M.RENDER, 'bd');
    front(m, new Frame(...f.at(0, 0, 0.03), f.ux, f.uz), 0.4, w - 0.4, { c: '#6a2f42', door: 0.8, fit: 'bread', tiles: ['#efe6d2', '#6a2f42'], goods: ['board'] }, 0, b); cover(b, f, 0, w, { d: D, c: '#7a3c4e', edge: '#6a2f42', deep: 0.62 }); for (const t of [0.27, 0.73]) b.signs.add(f, w * t, 3.12, D + 0.05, w * 0.42, 0.5, 'Bakers Delight', '#6a2f42', '#f7e9d0');
  }
  { // 273: tin hoods over the casements, and a green cross at either end of the awning
    const { f, w, m } = get(273); for (const t of [0.5, 0.835]) m.poly([f.at(w * t - 1.15, 5.75, 0.55), f.at(w * t + 1.15, 5.75, 0.55), f.at(w * t + 1.05, 6.05, 0.02), f.at(w * t - 1.05, 6.05, 0.02)], '#dfe0da', M.IRON);
    for (const x of [0.36, w - 0.36]) { m.box(f, x - 0.34, 3.06, D + 0.03, x + 0.34, 3.6, D + 0.07, '#2f5a45', M.PLAIN); for (const [a, c] of [[0.08, 0.21], [0.21, 0.08]]) m.box(f, x - a, 3.33 - c, D + 0.07, x + a, 3.33 + c, D + (a > c ? 0.09 : 0.1), '#e2764a', M.PLAIN); }
  }
  { // 279: a triple window, round-headed in the middle, under a shallow pediment with an urn
    const { f, w, m } = get(279), T = '#f1ead8'; arched(m, f, w / 2, 4.5, 1.3, 2.3, 0.02, T, { bars: 2, sill: '#8e4d42', edge: 0.14 }); for (const e of [-1, 1]) { panes(m, f, w / 2 + e * 1.35 - 0.42, 4.5, w / 2 + e * 1.35 + 0.42, 6.2, 1, 2, T); m.box(f, w / 2 + e * 1.35 - 0.6, 6.3, 0, w / 2 + e * 1.35 + 0.6, 6.42, 0.16, '#8e4d42', M.PLAIN, 'b'); }
    m.box(f, 0.5, 4.3, 0, w - 0.5, 4.42, 0.14, '#8e4d42', M.PLAIN, 'b'); shaped(m, f, w / 2, 8, ARCH(w * 0.34, 1.05, 0.12), '#e6c27a', '#8e4d42'); urn(m, f, w / 2, 9.05, -0.1, '#e9d9b4', 1); for (const x of [0.2, w - 0.2]) urn(m, f, x, 8.06, -0.1, '#e9d9b4', 0.8);
  }
  { const { f, w, m } = get(281); shaped(m, f, w / 2, 7.4, [[1.25, 0], [1.25, 0.5], [1, 0.62], [0.86, 0.95], [0.7, 1.15], [0.6, 1.5], [0.3, 1.72], [0, 1.8]], '#dcd9cf', '#f3f1ea'); urn(m, f, w / 2, 9.2, -0.1, '#e9e6dc', 0.8); for (const t of [0.25, 0.62]) { const [x, , z] = f.at(w * t, 0, 1.35); cafeTable(b.chunks.at(x, z), x, z, { top: '#d9c9a8', chairs: [0.4, 3.5], tone: '#a5673f' }); b.discs.push([x, z, 0.6]); } }
  { // 289: steps up to a round-headed panel
    const { f, w, m } = get(289), C = '#eadfc6', T = '#cdbd9d'; for (const [x0, x1, h] of [[0, w, 0.5], [w * 0.16, w * 0.84, 1.05]]) { m.box(f, x0, 7, -0.24, x1, 7 + h, 0, C, M.RENDER); m.box(f, x0 - 0.05, 7 + h, -0.3, x1 + 0.05, 7 + h + 0.12, 0.08, T, M.PLAIN); } shaped(m, f, w / 2, 7.05, ARCH(w * 0.2, 1.95, 0.55), C, T, { z: 0.06 }); arched(m, f, w / 2, 7.3, 1.5, 1.2, 0.07, T, { kind: M.RENDER, edge: 0.05 });
  }
  yield;
  const row = (l: Lot, t: number, s = 0.35): P2 => [l[0] + (l[2] - l[0]) * t + 0.21 * s, l[1] + (l[3] - l[1]) * t + 0.98 * s];
  for (const t of [0.12, 0.88]) bollard(b, ...row(LOTS[273][0], t, 0.5), '#8a8f90', 0.9);
}

/** On the side streets: a shed behind the banks, 1 Mort Street, and the cottages down Trivetts Lane. */
const SIDE: [P2[], number, string, string, number, number][] = [
  [[[-374, -122], [-357.8, -117.9], [-353.8, -126.4], [-370, -132]], 3.8, '#c3c4bf', '#aeb6b8', 0.12, M.IRON],
  [[[-445.6, -143.9], [-461.4, -152.2], [-459, -157.2], [-443, -149.2]], 3.6, '#e4d8c4', '#b8604c', 0.55, M.TILE],
  [[[-419.2, -135.6], [-413.6, -133], [-407.6, -146], [-412.6, -149.2]], 4.2, '#d8cdbd', '#9a5650', 0.4, M.IRON],
];
/** Behind the shops. */
function* rears(b: Brush) {
  for (const [p, h, wc, rc, pitch, roof] of SIDE) {
    const y = Math.max(...p.map((q) => ground(...q))) + 0.15; mass(b, p, y, h, wc, rc, { pitch, roof });
    p.forEach((a, i) => { const q = p[(i + 1) % 4], w = long(a, q); if (w > 7) bays(b.chunks.at(...p[0]), wall(a, q, y), 0.6, w - 0.6, 0, w > 12 ? 'w.wdw.w' : 'wdw', { trim: '#efe9dc', door: '#5f7f78', panes: 2, sill: '#d9d0bd' }); });
    yield;
  }
  for (const [l, ...rest] of Object.values(LOTS)) for (const [from, to, h, wc, rc, pitch] of rest) {
    const p = plot([l[0] + 0.15, l[1], l[2] - 0.15, l[3]], from, to, NORTHWARD), m = b.chunks.at(...p[2]), y = Math.max(...p.map((q) => ground(...q))) + 0.1;
    mass(b, p, y, h, wc, rc, { pitch, lo: -4 });
    // the back wall: a door, a couple of windows, and a grille
    const g = wall(p[2], p[3], y), w = long(p[2], p[3]); bays(m, g, 0.5, w - 0.5, 0, w > 9 ? 'dw.w.r' : 'dw.b', { trim: '#e6e1d5', door: '#6d7a78', dark: '#8b9296', panes: 1 }); glass(m, g, w * 0.4, h - 0.9, w * 0.4 + 0.7, h - 0.5, 0.04);
    yield;
  }
}
/** A roller door in a paling fence, along the lane. */
const lane = (m: Mesher, a: P2, b: P2) => { const f = wall(a, b, ground(...a)), l = long(a, b); m.box(f, l * 0.3, -0.3, -0.1, l * 0.3 + 2.8, 2.5, 0.05, '#b9c2c0', M.IRON, 'bd'); plate(m, f, [[l * 0.3 - 0.2, 2.5], [l * 0.3 + 3, 2.5], [l * 0.3 + 3, 2.7], [l * 0.3 - 0.2, 2.7]], -0.12, 0.08, mixHex('#b9c2c0', '#6b7074', 0.4)); };

/** Numbers 243 to 291, from the bookshop past Ford Street to the glass bank at Mort Street, but for the arcade. */
export const NORTH: Part = {
  houses: [
    // 267: brown brick under a tiled gable, end on to its neighbours
    { f: [-409.2, -100.9, -402, -99.3], d: 11, s: 7, roof: 'gable', rc: '#a85a4c', rk: 'tile', wall: 'brick', wc: '#7d5a49', trim: '#efe9dc', door: '#6d3f38', at: '267 Darling Street', dn: '..', up: 'WW' },
  ],
  marks: [...SHOPS.map(mark), { x: -352.6, z: -88.6, at: '255 Darling Street' }, { x: -373, z: -92.8, at: '257 Darling Street' }, { x: -381.4, z: -94.6, at: '257 Darling Street' }, { x: -475, z: -119.6, at: '291 Darling Street' }],
  fences: [
    { p: [-456, -142.5, -449.4, -139.4, -440.6, -135.6], h: 1.9, c: '#a8957f', k: 'paling' }, { p: [-433.6, -132.4, -429, -130.4, -424.6, -133], h: 1.9, c: '#b5a48e', k: 'paling' },
    { p: [-332, -121.4, -329.6, -126.4, -338, -131.2], h: 1.8, c: '#d9d3c4', k: 'render' },
  ],
  *build(b) {
    yield* trimmings(b); yield;
    yield* cricketers(b); yield;
    yield* banks(b); yield;
    yield* anz(b); yield;
    yield* rears(b);
    lane(b.chunks.at(-444, -137), [-449.4, -139.4], [-440.6, -135.6]);
  },
};
