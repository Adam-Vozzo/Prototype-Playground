import { arched, balcony, bays, chimney, crest, glass, plate, railing } from '../kit';
import { ground } from '../land';
import { Frame, hex, mixHex, type Mesher } from '../mesher';
import { balustrade, cover, front, mark, panes, shop, urn, type Front, type Shop } from '../parade';
import { cafeTable } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { boss, cooler, dentils, doorstep, DUTCH, finial, fret, lid, long, mass, pilaster, plot, SCROLL, shaped, shell, SOUTHWARD, wall, type Lot } from './bits';

const D = 3;
/** Lots, left end then right end of the front, and what stands behind each shop: from, to, height, wall, roof, pitch. */
type Rear = [number, number, number, string, string, number?];
const LOTS: Record<string, [Lot, ...Rear[]]> = {
  husk: [[-337.1, -65.3, -341.7, -66.3], [14, 24, 4, '#d3dade', '#d9d7cf']],
  decjuba: [[-341.7, -66.3, -346.3, -67.3], [14, 26, 4, '#cfc6bc', '#b9bfbd', 0.3]],
  254: [[-346.3, -67.3, -351.1, -68.4], [14, 25, 4.2, '#c2c4bf', '#d6d3c8']],
  256: [[-351.1, -68.4, -356.8, -69.6], [13, 24, 3.8, '#d3cfd4', '#e0ded6', 0.2]],
  258: [[-356.8, -69.6, -362.1, -70.7], [13, 27, 3.8, '#dcd8d2', '#dcdad1']],
  260: [[-362.1, -70.7, -367.5, -71.9], [13, 25, 3.8, '#d3cfd4', '#d6d3c8', 0.2]],
  262: [[-367.5, -71.9, -373, -73.1], [14, 27, 4.2, '#c9c9c5', '#dedcd3', 0.25]],
  264: [[-373, -73.1, -383.6, -75.3], [15, 28, 4.6, '#c08a72', '#dcdad1', 0.2]],
  268: [[-383.6, -75.3, -388.9, -76.5], [14, 25, 4, '#cfcac6', '#dfddd4']],
  270: [[-388.9, -76.5, -394.6, -77.7], [14, 24, 4.2, '#cdd3cd', '#c4c9c8', 0.3], [27, 39, 3.4, '#c6cbc8', '#b9c0c4', 0.2]],
  272: [[-394.6, -77.7, -404.8, -79.8]],
};
const of = (n: number | string, d = 14) => plot(LOTS[n][0], 0, d, SOUTHWARD);
const INK = '#33363c';

const SHOPS: Shop[] = [
  { at: '244 Darling Street', p: [[-314.4, -60.42], [-337.1, -65.3], [-339.9, -50.8], [-326.8, -46.9], [-312.6, -58.6]], h: 6.9, wc: '#efe7d3', trim: '#dccfb2', rc: '#b9c9bd', rk: 'iron', up: { code: 'wwwwwwww', from: 0.02, y: 4, high: 1.35, trim: '#5b5f64' }, bands: [[3.8]], fronts: [{ from: 0.01, to: 0.21, c: '#c5c9c8', door: 0.2, fit: 'office' }, { from: 0.24, to: 0.47, c: INK, door: 0.8, fit: 'hair', form: 'recess' }, { from: 0.5, to: 0.73, c: '#efece3', door: 0.2, stall: '#c5b89c', fit: 'flowers', goods: ['buckets'] }, { from: 0.76, to: 0.98, c: '#454a50', kind: 'fold', fit: 'cafe' }], awn: { d: D, c: '#d5d3ca', edge: '#f1efe8' } },
  { at: '252 Darling Street', p: of('husk'), h: 7, wc: '#cfdde5', trim: '#eef1ee', rc: '#d9d7cf', up: { code: 'w..', high: 1.6, trim: '#f3f2ec' }, fronts: [{ from: 0.05, to: 0.95, c: '#2f3238', door: 0.75, top: 2.9, fit: 'clothes', form: 'recess' }], awn: { d: D, c: '#54585e', edge: '#2f3238', deep: 0.5, text: 'HUSK' } },
  { at: '252 Darling Street', p: of('decjuba'), h: 7, wc: '#cdc0b3', trim: '#e6ddd0', rc: '#c4c9c8', up: { code: '..w', high: 1.6, trim: '#efe8dc' }, fronts: [{ from: 0.05, to: 0.95, c: '#2f3238', door: 0.25, top: 2.9, fit: 'clothes', form: 'split' }], awn: { d: D, c: '#8e969b', edge: '#6b747b', deep: 0.5, text: 'DECJUBA' } },
  { at: '254 Darling Street', p: of(254), h: 7.3, wc: '#7c8885', trim: '#efece2', rc: '#d6d3c8', bands: [[3.8, 0.14]], fronts: [{ from: 0.05, to: 0.95, c: '#efd9c2', kind: 'fold', top: 2.8, fit: 'cafe', goods: ['stools'] }], tile: '#f0c49f', awn: { d: D, c: '#f3cfad', edge: '#f4d6b8', deep: 0.5, text: 'Gelatissimo', fg: '#d9743c' } },
  // Three alike: a boutique behind leadlight, pale blue double doors, and a coffee window in green tiles.
  ...([[256, 'Boutique', '#dcdad2', '#f1efe8', '#5a5e64', { c: '#3f434a', door: 0.75, fit: 'clothes', form: 'bay', lead: '#c98f8a' }], [258, 'blue illusion', '#b5cfdc', '#c3dae4', '#4f6f86', { c: '#7f98a8', door: 0.25, stall: '#a9bfcb', fit: 'clothes', form: 'split' }], [260, 'KAFEINE', '#4d5157', '#2f3238', '#f2efe6', { c: '#5a4638', door: 0.75, fit: 'cafe', form: 'counter', tiles: ['#7fae98'], goods: ['stools'] }]] as [number, string, string, string, string, Omit<Front, 'from' | 'to'>][])
    .map(([n, text, c, edge, fg, q]): Shop => ({ at: `${n} Darling Street`, p: of(n, 13), h: 8.7, wc: '#cbc6d0', trim: '#e9e6ea', rc: '#b9b7bb', up: { code: 'w.w', high: 1.6, trim: '#f1eff0' }, bands: [[3.8], [6.55, 0.14]], fronts: [{ from: 0.06, to: 0.94, ...q }], awn: { d: D, c, edge, text, fg } })),
  { at: '262 Darling Street', p: of(262), h: 7.4, wc: '#7f858a', trim: '#efece2', rc: '#c4c9c8', rk: 'iron', bands: [[3.8]], fronts: [{ from: 0.05, to: 0.95, c: '#6b5a48', door: 0.5, stall: '#8a735b', fit: 'fruit', form: 'split', goods: ['barrel', 'crates'] }], awn: { d: D, c: '#dcdad2', edge: '#f1efe8', text: 'the source BULK FOODS', fg: '#4d5a4a' } },
  { at: '264 Darling Street', p: of(264, 15), h: 7.5, wall: 'brick', wc: '#bf7458', trim: '#ead9bf', rc: '#dcdad1', bands: [[3.8, 0.12]], fronts: [{ from: 0.03, to: 0.47, c: '#5b4a3e', kind: 'fold', top: 2.8, fit: 'bar', goods: ['board'] }, { from: 0.53, to: 0.97, c: '#4a6453', door: 0.5, stall: '#4a6453', fit: 'cafe', form: 'recess', goods: ['pots'] }] },
  { at: '268 Darling Street', p: of(268), h: 7.7, wc: '#8d7f8e', trim: '#e6d3cf', rc: '#c4c9c8', up: { code: 'FwF', y: 3.95, high: 2.1, trim: '#c8495c', dark: '#b9445a' }, fronts: [{ from: 0.05, to: 0.95, c: '#4a5a78', door: 0.5, stall: '#4a5a78', fit: 'books', form: 'recess', lead: '#c98a4e', goods: ['crates'] }], names: [['ROARING STORIES', 0.5, 2.98, 4.2, 0.44, '#4a5a78', '#f2e9d6']] },
  { at: '270 Darling Street', p: of(270), h: 7.9, wc: '#a6b6b2', trim: '#dfe6df', rc: '#c4c9c8', rk: 'iron', up: { code: 'F.F', y: 3.95, high: 2.1, trim: '#eef0ea', dark: '#7d908c' }, fronts: [{ from: 0.05, to: 0.95, c: '#6f8078', door: 0.3, fit: 'glasses' }], names: [['OPSM', 0.5, 2.98, 2.2, 0.44, '#bcd3dc', '#4a5f6b']] },
  { at: '272 Darling Street', p: of(272, 17), h: 7.5, wc: '#e2e0da', trim: '#bd5049', rc: '#b9c4ca', up: { code: 'www.www', high: 1.9, trim: '#f3f1ea' }, bands: [[3.7, 0.16], [4.35, 0.08], [6.7, 0.13]], piers: '#efede6', fronts: [{ from: 0.05, to: 0.47, c: '#bd5049', door: 0.8, stall: '#cfcac0', fit: 'homewares', form: 'recess', tiles: ['#bd5049', '#efede6'] }, { from: 0.53, to: 0.95, c: '#bd5049', door: 0.2, stall: '#cfcac0', fit: 'papered', form: 'recess', tiles: ['#bd5049', '#efede6'] }], names: [['272', 0.5, 3.05, 0.9, 0.4, '#e2e0da', '#a5433d']] },
];

/** What makes each front its own: gables, cartouches, balconies. */
function* fronts(b: Brush) {
  const made: ReturnType<typeof shop>[] = [];
  for (const s of SHOPS) { made.push(shop(b, s)); yield; }
  const [corner, husk, decjuba, gelato, t0, t1, t2, source, brick, books, optician, twin] = made;
  { // 244 to 250: a long pierced parapet on consoles, turned round the corner of Booth Street
    const { f, w, m } = corner, C = '#efe7d3', T = '#dccfb2', ll = long([-326.8, -46.9], [-312.6, -58.6]), tip = wall([-312.6, -58.6], [-314.4, -60.42], f.oy), tl = long([-312.6, -58.6], [-314.4, -60.42]);
    // The last point of the plan is the splayed tip, so the long side is the wall before it.
    const side = wall([-326.8, -46.9], [-312.6, -58.6], f.oy);
    fret(m, f, 0, w, 6.95, 1.05, C, T, [0.185, w * 0.25, w * 0.5, w * 0.75, w - 0.215]); fret(m, side, 0, ll, 6.95, 1.05, C, T, [0.185, ll / 3, (ll * 2) / 3, ll - 0.185]); fret(m, tip, 0, tl, 6.95, 1.05, C, T);
    m.box(tip, 0.1, 3.8, 0, tl - 0.1, 3.96, 0.12, T, M.PLAIN, 'b'); panes(m, tip, 0.4, 0.3, tl - 0.4, 2.7, 2, 1, '#8b9296', M.SHOP); cover(b, side, ll - 6, ll + 0.4, { d: 1.8, y: 3.02, c: '#5a5e64', edge: '#3f434a' }); cover(b, tip, -0.3, tl + 0.6, { d: 1.8, y: 3.08, c: '#5a5e64', edge: '#3f434a' });
    front(m, side, ll - 5.6, ll - 0.4, { c: '#c5c9c8', door: 0.8 }); bays(m, side, 1, ll - 6.4, 0, 'w.d.w', { trim: '#5b5f64', door: '#6d7a78', panes: 1 }); bays(m, side, 1, ll - 1, 4, 'w.w.w.w', { trim: '#5b5f64', door: INK, up: true, high: 1.35, panes: 1 });
  }
  for (const [s, c] of [[husk, '#cfdde5'], [decjuba, '#cdc0b3']] as const) { fret(s.m, s.f, 0, s.w, 7.05, 0.95, c, mixHex(c, '#ffffff', 0.5), [0.215, s.w - 0.215]); cooler(s.m, s.f, s.w * (s === husk ? 0.7 : 0.25), 3.66, 0.75); }
  yield;
  { // 254: a Dutch gable with an oval cartouche, over one blind arch between two narrow windows
    const { f, w, m } = gelato, C = '#7c8885', T = '#efece2'; shaped(m, f, w / 2, 7.35, DUTCH(w * 0.47, 3.1), C, T, { r: 0.1 }); m.box(f, -0.04, 7.2, 0, w + 0.04, 7.42, 0.26, T, M.PLAIN, 'b');
    boss(m, f, w / 2, 8.85, 0.05, 0.5, 0.7, T, 18); boss(m, f, w / 2, 8.85, 0.07, 0.36, 0.55, '#a9b3af', 18); for (const e of [-1, 1]) { finial(m, f, w / 2 + e * w * 0.44, 7.8, -0.1, T, 0.75); boss(m, f, w / 2 + e * 1.35, 8, 0.05, 0.24, 0.24, T); }
    finial(m, f, w / 2, 10.42, -0.1, T, 0.8);
    arched(m, f, w / 2, 4.4, 1.7, 2.3, 0.02, T, { kind: M.RENDER, edge: 0.14, sill: T }); for (const e of [-1, 1]) arched(m, f, w / 2 + e * 1.65, 4.5, 0.72, 1.9, 0.02, T, { sill: T }); for (const x of [0.16, w - 0.16]) pilaster(m, f, x, 0.32, 3.96, 7.2, T, 0.08);
    // a striped blind hanging from the awning's edge
    for (let i = 0; i < 12; i++) m.box(f, 0.3 + i * 0.36, 2.35, D - 0.05, 0.66 + i * 0.36, 3.05, D - 0.02, ['#e58d55', '#f3e8d2', '#a9adab'][i % 3], M.PLAIN, 'tdlr');
  }
  yield;
  // 256 to 260: three together, with little round-headed windows up in the parapet and a pediment over each pair.
  for (const { f, w, m } of [t0, t1, t2]) {
    for (const x of [w * 0.26, w * 0.74]) arched(m, f, x, 7.05, 0.62, 1.05, 0.02, '#f1eff0', { sill: '#e9e6ea' }); m.box(f, 0, 8.6, -0.24, w, 9.05, 0.02, '#cbc6d0', M.RENDER); m.box(f, -0.02, 9.05, -0.3, w + 0.02, 9.18, 0.12, '#e9e6ea', M.PLAIN);
    crest(m, f, w / 2, 9.16, 1.7, 'tri', '#cbc6d0', '#e9e6ea'); for (const x of [0.12, w - 0.12]) pilaster(m, f, x, 0.2, 3.96, 9, '#dcd8de', 0.14);
  }
  chimney(b.chunks.at(-353, -62), t0.f, 0.42, -6, 8.4, 10.6, '#b87a62', M.BRICK);
  { // 262: three windows, the middle one taller, under a gable of white fretwork
    const { f, w, m } = source, T = '#efece2'; for (const [x, W, h] of [[0.2, 0.8, 1.6], [0.5, 1.15, 2], [0.8, 0.8, 1.6]]) { m.box(f, x * w - W / 2 - 0.16, 4.35, 0, x * w + W / 2 + 0.16, 4.6 + h + 0.2, 0.06, T, M.PLAIN, 'b'); panes(m, f, x * w - W / 2, 4.55, x * w + W / 2, 4.55 + h, 1, 2, '#dcd9cf', M.GLASS, 0.04); }
    m.box(f, 0, 7.35, -0.24, w, 7.8, 0.02, '#7f858a', M.RENDER); m.box(f, -0.04, 7.8, -0.3, w + 0.04, 7.92, 0.12, T, M.PLAIN); const tri: P2[] = [[w * 0.12, 7.92], [w * 0.88, 7.92], [w / 2, 9.9]];
    m.poly(tri.map(([x, y]) => f.at(x, y, -0.06)), T, M.LATTICE, tri.flat()); m.rod(f.at(...tri[0], -0.04), f.at(...tri[2], -0.04), 0.1, 0.1, T, 4); m.rod(f.at(...tri[1], -0.04), f.at(...tri[2], -0.04), 0.1, 0.1, T, 4); boss(m, f, w / 2, 8.55, 0, 0.42, 0.42, T); finial(m, f, w / 2, 9.8, -0.05, T, 0.8); for (const x of [0.18, w - 0.18]) finial(m, f, x, 7.92, -0.1, T, 0.75);
  }
  yield;
  { // 264 and 266: hot red brick, a great segmental arch at one end, and a scrolled pediment over the middle
    const { f, w, m } = brick, C = '#bf7458', T = '#ead9bf', G = '#5f8a6c', x = w * 0.2; arched(m, f, x, 4.3, 2.7, 2.6, 0.02, G, { rise: 0.8, bars: 4, sill: T, edge: 0.12 }); for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.16 + (0.68 * i) / 12); m.box(f, x - Math.cos(a) * 1.72 - 0.11, 5.75 + Math.sin(a) * 1.35 - 0.12, 0, x - Math.cos(a) * 1.72 + 0.11, 5.75 + Math.sin(a) * 1.35 + 0.16, 0.09, mixHex(C, '#8f4a3a', 0.35), M.PLAIN, 'b'); }
    panes(m, f, w * 0.64 - 1.3, 4.5, w * 0.64 + 1.3, 6.4, 4, 2, G); m.box(f, w * 0.64 - 1.6, 6.5, 0, w * 0.64 + 1.6, 6.72, 0.16, T, M.PLAIN, 'b'); m.box(f, w * 0.64 - 1.5, 4.3, 0, w * 0.64 + 1.5, 4.44, 0.18, T, M.PLAIN, 'b');
    m.box(f, 0, 7.45, -0.24, w, 8, 0, C, M.BRICK); m.box(f, -0.04, 8, -0.3, w + 0.04, 8.14, 0.14, T, M.PLAIN); m.box(f, 0, 7.2, 0, w, 7.4, 0.14, T, M.PLAIN, 'b'); shaped(m, f, w * 0.38, 8.1, SCROLL(2.4, 1.9), C, T, { kind: M.BRICK, r: 0.1 });
    for (const [e, y, r] of [[0, 9, 0.42], [-1.5, 8.55, 0.24], [1.5, 8.55, 0.24]]) { boss(m, f, w * 0.38 + e, y, 0.05, r, r, T); boss(m, f, w * 0.38 + e, y, 0.06, r * 0.65, r * 0.65, mixHex(C, T, 0.4)); } for (const x of [0.2, w * 0.13, w * 0.66, w - 0.2]) { m.box(f, x - 0.22, 7.45, -0.28, x + 0.22, 8.3, 0.12, C, M.BRICK); finial(m, f, x, 8.3, -0.08, T, 0.8); }
    cover(b, f, 0, w * 0.48, { d: D, c: '#f0cfae', edge: '#f2d6b8', deep: 0.5, text: 'THE CHAR ROTISSERIE', fg: '#a04a34' }); cover(b, f, w * 0.52, w, { d: D, c: '#777c80', edge: '#4d5157', deep: 0.5, text: 'Big Tree House' }); m.box(f, w * 0.53, 2.3, D - 0.05, w * 0.99, 3.05, D - 0.02, '#6a9a72', M.PLAIN, 'tdlr');
  }
  yield;
  { // 268: a crimson crown over the balcony of a bookshop
    const { f, w, m } = books, R = '#c8495c', T = '#f0d9d2', H = w * 0.47; m.box(f, -0.04, 7.6, -0.27, w + 0.04, 7.84, 0.26, T, M.PLAIN);
    shaped(m, f, w / 2, 7.8, [[H, 0], [H, 0.7], [H * 0.86, 0.78], [H * 0.8, 1.15], [H * 0.68, 1.36], [H * 0.62, 1.4], [H * 0.62, 1.8], [H * 0.48, 1.92], [H * 0.4, 2.3], [H * 0.26, 2.62], [H * 0.2, 2.66], [H * 0.2, 2.86], [0, 3]], R, T, { r: 0.09 });
    m.box(f, w / 2 - 1.5, 9.12, 0, w / 2 + 1.5, 9.24, 0.14, T, M.PLAIN, 'b'); arched(m, f, w / 2, 8, 1.3, 1, 0.04, T, { kind: M.RENDER, edge: 0.08 }); boss(m, f, w / 2, 9.85, 0.06, 0.32, 0.36, T); for (const e of [-1, 1]) { finial(m, f, w / 2 + e * H * 0.95, 8.5, -0.1, T, 0.8); boss(m, f, w / 2 + e * 1.7, 8.36, 0.05, 0.28, 0.28, T); } finial(m, f, w / 2, 10.76, -0.1, T, 0.75);
    balcony(m, f, [[0, 0], [w, 0]], { d: 2.7, y: 3.75, iron: '#a9cdb4', rail: M.LACE, high: 1, edge: '#3f4a63', fascia: 0.34, foot: street(f, w, 2.7), post: '#46567a', every: 1.8, roof: { c: '#b9c6bd', kind: M.STRIPE, y: 7.15, drop: 0.5, over: 0.2 }, lace: true });
  }
  yield;
  { // 270: iron lace and pot plants under a tall sage gable
    const { f, w, m } = optician, C = '#a6b6b2', T = '#e4eae2', H = w * 0.48; m.box(f, -0.04, 7.8, -0.24, w + 0.04, 8.02, 0.24, T, M.PLAIN); shaped(m, f, w / 2, 8, [[H, 0], [H, 0.5], [H * 0.82, 0.62], [H * 0.72, 1], [H * 0.66, 1.5], [H * 0.5, 1.7], [H * 0.5, 1.95], [H * 0.36, 2.15], [H * 0.3, 2.6], [H * 0.12, 2.95], [0, 3]], C, T); arched(m, f, w / 2, 8.3, 0.9, 1.4, 0.04, T, { kind: M.RENDER, edge: 0.1 }); finial(m, f, w / 2, 10.95, -0.1, T, 0.8); for (const e of [-1, 1]) { finial(m, f, w / 2 + e * H * 0.94, 8.5, -0.1, T, 0.75); m.blob(f.at(w / 2 + e * H * 0.6, 9.3, 0.05), [0.24, 0.3, 0.1], T, 2, 0.1, 8); }
    balcony(m, f, [[0, 0], [w - 0.04, 0]], { d: 2.7, y: 3.75, iron: '#dfe6df', rail: M.LACE, high: 1, edge: '#b9d0da', fascia: 0.4, foot: street(f, w, 2.7), post: '#dfe6df', every: 1.8, roof: { c: '#c9d3cc', kind: M.IRON, y: 7.2, drop: 0.5, over: 0.2 }, lace: true });
    for (const [t, h, r] of [[0.12, 1.2, 0.35], [0.3, 0.5, 0.3], [0.52, 0.8, 0.36], [0.7, 0.45, 0.3], [0.9, 1.05, 0.34]]) { const x = t * w; m.rod(f.at(x, 3.8, 2.35), f.at(x, 4.12, 2.35), 0.14, 0.18, '#c07a5a', 7); b.leaves.clump(f.at(x, 4.2 + h / 2, 2.35), [r, h / 2, r], 15, 0.32, ['#7fa062', '#94b36c', '#678a58'].map(hex), b.rand, 0.4); }
  }
  yield;
  { // 272: two pediments with a balustrade between, picked out in red
    const { f, w, m } = twin, C = '#e2e0da', T = '#bd5049'; m.box(f, 0, 7.45, -0.24, w, 8, 0, C, M.RENDER); m.box(f, -0.04, 8, -0.3, w + 0.04, 8.14, 0.18, T, M.PLAIN); for (const x of [w * 0.22, w * 0.78]) { const p: P2[] = [[x - 1.9, 8.14], [x + 1.9, 8.14], [x, 9.75]]; plate(m, f, p, -0.24, 0.02, C, M.RENDER); m.rod(f.at(...p[0], 0), f.at(...p[2], 0), 0.09, 0.09, T, 4); m.rod(f.at(...p[1], 0), f.at(...p[2], 0), 0.09, 0.09, T, 4); boss(m, f, x, 8.72, 0.04, 0.27, 0.27, T); finial(m, f, x, 9.7, -0.1, '#efede6', 0.7); for (const e of [-1.98, 1.98]) urn(m, f, x + e, 8.14, -0.1, '#efede6', 0.65); }
    balustrade(m, f, w * 0.22 + 2.2, w * 0.78 - 2.2, 8.14, 0.8, 0, '#efede6'); m.box(f, w / 2 - 0.12, 3.9, 0, w / 2 + 0.12, 7.45, 0.14, '#efede6', M.RENDER, 'b'); dentils(m, f, 0.1, w - 0.1, 7.2, '#efede6', 0.3, 0.2, 0.18);
  }
  for (const [s, t] of [[t2, 0.3], [t2, 0.75], [gelato, 0.3]] as const) { const [x, , z] = s.f.at(s.w * t, 0, 1.9); cafeTable(b.chunks.at(x, z), x, z, { top: '#d9c9a8', chairs: [0.6, 3.6], tone: '#a5673f' }); b.discs.push([x, z, 0.6]); }
}
/** How far below the shop's floor the foot of a verandah post stands. */
const street = (f: Frame, w: number, d: number) => { const p = f.at(w / 2, 0, d); return ground(p[0], p[2]) - f.oy - 0.15; };

/** A fluted column with a leafy capital. */
function column(m: Mesher, f: Frame, x: number, z: number, y0: number, y1: number, r: number, c: string) {
  m.box(f, x - r * 1.45, y0, z - r * 1.45, x + r * 1.45, y0 + 0.16, z + r * 1.45, c, M.PLAIN); m.rod(f.at(x, y0 + 0.16, z), f.at(x, y0 + 0.36, z), r * 1.35, r * 1.12, c, 12);
  const cap = y1 - 0.72; m.rod(f.at(x, y0 + 0.36, z), f.at(x, cap, z), r, r * 0.86, c, 12); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; m.rod(f.at(x + Math.cos(a) * r, y0 + 0.44, z + Math.sin(a) * r), f.at(x + Math.cos(a) * r * 0.87, cap - 0.06, z + Math.sin(a) * r * 0.87), 0.03, 0.026, mixHex(c, '#ffffff', 0.4), 3); }
  m.rod(f.at(x, cap, z), f.at(x, cap + 0.08, z), r * 1.02, r * 1.02, c, 12); m.rod(f.at(x, cap + 0.08, z), f.at(x, y1 - 0.12, z), r * 0.9, r * 1.4, c, 10);
  for (const [n, h, R, k] of [[8, 0.24, 1.05, 0], [8, 0.42, 1.25, 0.39]]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k; m.blob(f.at(x + Math.cos(a) * r * R, cap + h, z + Math.sin(a) * r * R), [0.09, 0.13, 0.09], mixHex(c, '#ffffff', 0.25), i, 0.2, 5); }
  m.box(f, x - r * 1.5, y1 - 0.12, z - r * 1.5, x + r * 1.5, y1, z + r * 1.5, c, M.PLAIN);
}
/** What stands behind the bank: plan, height, wall, roof, pitch. */
const YARD: [P2[], number, string, string, number][] = [
  [[[-416.4, -66], [-424, -66.6], [-425.4, -60.6], [-417.2, -60.2]], 3.4, '#cdbfb0', '#b0524a', 0.12],
  [[[-417.6, -60], [-425.6, -60.4], [-427.8, -48], [-419.6, -46.8]], 5.6, '#cfd3d2', '#b9c8d2', 0.18],
  [[[-409.3, -59.8], [-414.6, -60], [-417.4, -46.4], [-412.2, -46.4]], 3.4, '#cfd3cb', '#c9d8cd', 0.14],
];
/** Westpac's own corner is where its lot turns away from the street to face the monument, in line with the supermarket next door. */
const BANK: P2[] = [[-404.8, -79.8], [-421.4, -76.5], [-423.9, -66.4], [-407.7, -65.8]];
/** 274, built for a bank: giant columns and a pediment step out to the edge of the square, between wings of brick set back on either side. */
function* bank(b: Brush) {
  const A: P2 = [-405.17, -81.38], Z: P2 = [-421.7, -78.1], y = doorstep(A, Z) + 0.12, f = wall(A, Z, y), L = long(A, Z), m = b.chunks.at(-413, -74), W = '#efebe0', BRICK = '#a87562', SHADE = '#dcd6c8', a = 3.3, z = L - 3.3, IN = -1.62;
  const g = new Frame(...f.at(0, 0, IN), f.ux, f.uz); // the line of the wings
  shell(m, BANK, y, 9.2, BRICK, M.BRICK); lid(m, BANK, y + 9, '#bcc8ce', M.IRON);
  b.solids.push({ p: BANK, top: y + 9.6 }, { p: [f.at(a, 0, IN), f.at(z, 0, IN), f.at(z, 0, 0), f.at(a, 0, 0)].map((q): P2 => [q[0], q[2]]), top: y + 9 });
  for (const [x0, x1] of [[0.04, a], [z, L - 0.04]]) {
    // A courses-and-joints base in cream, an arched window in it, and one square one in the brick above.
    m.box(g, x0, -1, 0, x1, 4.1, 0.1, W, M.RENDER, 'bd'); for (let h = 0.55; h < 4; h += 0.5) m.box(g, x0 - 0.015, h, 0, x1 + 0.015, h + 0.05, 0.116, SHADE, M.PLAIN, 'b'); m.box(g, x0 - 0.04, 4.1, -0.2, x1 + 0.04, 4.36, 0.26, W, M.PLAIN);
    const x = (x0 + x1) / 2; arched(m, g, x, 1, 1.5, 2.5, 0.12, W, { bars: 5, sill: W }); m.box(g, x - 0.14, 3.32, 0.1, x + 0.14, 3.78, 0.28, W, M.PLAIN, 'b');
    bays(m, g, x - 0.95, x + 0.95, 4.3, 'w', { trim: W, door: W, up: true, high: 1.7, panes: 2, sill: W }); m.box(g, x - 0.8, 6.78, 0, x + 0.8, 6.98, 0.24, W, M.PLAIN, 'b'); for (const e of [-0.62, 0.62]) m.box(g, x + e - 0.07, 6.5, 0, x + e + 0.07, 6.78, 0.16, W, M.PLAIN, 'b');
    m.box(g, x0 - 0.06, 7.5, -0.3, x1 + 0.06, 7.78, 0.2, W, M.PLAIN); m.box(g, x0 - 0.1, 8.24, -0.3, x1 + 0.1, 8.5, 0.34, W, M.PLAIN);
    // The tower over it: brick panels in a cream frame, a roundel, and a low cap.
    m.box(g, x0 + 0.1, 8.5, -3.4, x1 - 0.1, 10.4, -0.02, BRICK, M.BRICK, 'd'); for (const [u, v, s, t] of [[x0 + 0.1, 8.5, x0 + 0.5, 10.4], [x1 - 0.5, 8.5, x1 - 0.1, 10.4], [x0 + 0.5, 8.5, x1 - 0.5, 8.8], [x0 + 0.5, 10.14, x1 - 0.5, 10.4]]) m.box(g, u, v, -0.02, s, t, 0.04, W, M.RENDER, 'b');
    boss(m, g, x, 9.48, 0.02, 0.44, 0.44, W); boss(m, g, x, 9.48, 0.04, 0.3, 0.3, SHADE); m.box(g, x0 - 0.02, 10.4, -3.5, x1 + 0.02, 10.64, 0.18, W, M.PLAIN); m.box(g, x0 + 0.35, 10.64, -3, x1 - 0.35, 10.92, -0.2, W, M.RENDER, 'd');
  }
  yield;
  // Under the portico: glass, and French doors in the brick over it, behind a rail.
  m.box(f, a + 0.05, -1.2, IN, z - 0.05, 0.02, 0.12, '#c9c2b2', M.STONE, 'b'); m.box(f, a + 1.2, -1.2, 0.12, z - 1.2, -0.08, 0.5, '#d3ccbc', M.STONE, 'b');
  front(m, g, a + 1, z - 1, { c: '#3a3d43', door: 0.5, form: 'split', fit: 'bank' }); m.box(g, a + 0.1, 2.95, 0, z - 0.1, 3.9, 0.12, SHADE, M.RENDER, 'b');
  bays(m, g, a + 0.9, z - 0.9, 4.2, 'F.F.F', { trim: W, door: W, dark: '#5a4a42', up: true, high: 2.2, panes: 2 });
  m.box(f, a + 0.1, 3.9, IN, z - 0.1, 4.2, -0.2, W, M.PLAIN, 'b'); railing(m, f.at(a + 0.6, 4.2, -0.28), f.at(z - 0.6, 4.2, -0.28), 0.95, '#4a4e55', M.BARS, '#4a4e55');
  for (const x of [a + 0.34, z - 0.34]) { m.box(f, x - 0.34, -1, IN, x + 0.34, 6.9, 0.02, W, M.RENDER, 'bd'); for (let h = 0.55; h < 6.6; h += 0.5) m.box(f, x - 0.355, h, IN, x + 0.355, h + 0.05, 0.036, SHADE, M.PLAIN, 'b'); }
  for (const x of [a + (z - a) * 0.33, a + (z - a) * 0.67]) column(m, f, x, -0.5, 0.02, 6.9, 0.46, '#e6dfd0');
  yield;
  m.box(f, a - 0.05, 6.9, IN, z + 0.05, 7.3, 0.12, W, M.PLAIN, 'b'); m.box(f, a - 0.03, 7.3, IN, z + 0.03, 7.98, 0.06, W, M.RENDER, 'b'); b.signs.add(f, L / 2, 7.32, 0.09, 4.6, 0.64, 'Westpac', W, '#b9403b'); dentils(m, f, a, z, 7.98, W, 0.32, 0.16, 0.24); m.box(f, a - 0.36, 8.14, IN - 0.1, z + 0.36, 8.36, 0.42, W, M.PLAIN);
  const foot = [a - 0.3, z + 0.3], top = 10.5, tri: P2[] = [[foot[0], 8.36], [foot[1], 8.36], [L / 2, top]]; plate(m, f, tri, IN, 0.05, W, M.RENDER);
  for (const x of foot) for (const o of [0.12, IN]) m.rod(f.at(x, 8.42, o), f.at(L / 2, top + 0.07, o), 0.15, 0.15, W, 4);
  for (const [p, q] of [[tri[2], tri[0]], [tri[1], tri[2]]]) m.poly([f.at(p[0], p[1] + 0.12, 0.2), f.at(q[0], q[1] + 0.12, 0.2), f.at(q[0], q[1] + 0.12, IN - 0.1), f.at(p[0], p[1] + 0.12, IN - 0.1)].reverse(), '#e4dfd2', M.RENDER, undefined, [0, 1, 0]);
  // The relief in the pediment: a shield among scrolls.
  m.blob(f.at(L / 2, 9.2, 0.08), [0.46, 0.54, 0.12], '#d9cfba', 2, 0.1, 9); for (const e of [-1, 1]) for (let i = 1; i < 6; i++) m.blob(f.at(L / 2 + e * (0.4 + i * 0.52), 9.04 - i * 0.09, 0.07), [0.34 - i * 0.025, 0.3 - i * 0.04, 0.1], '#ddd3bf', i, 0.3, 7);
  finial(m, f, L / 2, top + 0.1, -0.2, W, 0.8);
}

/** Numbers 244 to 274: from Booth Street to the supermarket. */
export const SOUTH: Part = {
  marks: [...SHOPS.map(mark), { x: -413.4, z: -79.6, at: '274 Darling Street' }],
  fences: [
    { p: [-340.6, -46, -343.6, -34.6, -349, -28.6, -354, -30.2], h: 1.9, c: '#c9b79c', k: 'paling' }, { p: [-354.2, -30.3, -375.4, -37.7], h: 2, c: '#b5a48e', k: 'paling' }, { p: [-375.6, -37.8, -385.8, -41.4, -392.8, -43.8], h: 1.9, c: '#d9d3c4', k: 'render' },
  ],
  *build(b) {
    yield* fronts(b); yield;
    yield* bank(b); yield;
    for (const [l, ...rest] of Object.values(LOTS)) for (const [from, to, h, wc, rc, pitch] of rest) {
      const p = plot(l, from, to, SOUTHWARD), y = Math.max(...p.map((q) => ground(...q))) + 0.1, g = wall(p[2], p[3], y), w = long(p[2], p[3]);
      mass(b, p, y, h, wc, rc, { pitch, lo: -4 }); bays(b.chunks.at(...p[2]), g, 0.4, w - 0.4, 0, w > 9 ? 'dw.w.r' : 'dw', { trim: '#e6e1d5', door: '#6d7a78', dark: '#8b9296', panes: 1 }); glass(b.chunks.at(...p[2]), g, w * 0.4, h - 0.9, w * 0.4 + 0.7, h - 0.5, 0.04);
      yield;
    }
    // In the bank's yard: a red iron link, and two long sheds beyond it.
    for (const [p, h, wc, rc, pitch] of YARD) { mass(b, p, Math.max(...p.map((q) => ground(...q))) + 0.1, h, wc, rc, { pitch, lo: -4 }); yield; }
  },
};
