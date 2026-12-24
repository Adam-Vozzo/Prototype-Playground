import { arched, bays, chimney, lean, plate, voussoirs } from '../kit';
import { ground } from '../land';
import { hex, type V3 } from '../mesher';
import { mark, panes, plan as roof, shop, urn, type Shop } from '../parade';
import { spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { annexe, corner, hall } from './hall';
import { along, long, plan, set, stand, wall, type Line } from './tools';

/** The north side's lot fronts, west to east. */
const lot = along([[612, -110.3], [620.7, -111.9], [638.5, -115.3], [656.2, -118.7], [674.4, -122.1], [700, -126.9], [718, -129.7], [723.1, -130.7], [740.1, -133.9], [751, -135.9], [765.5, -138.7], [789.5, -143], [801.6, -145.2], [814.1, -147.4], [820.2, -148.6], [834.1, -151.1], [847.5, -153.6]]);
const N = (a: number, b: number, back = 0): Line => set([...lot(a), ...lot(b)] as Line, back);
const WHITE = '#f1ede2', IRON = '#b9bfc0', BLACK = '#4a4b52', TILE = '#c46f4a', TAUPE = '#c2b8ab';

const cottage = (a: number, b: number, h: Partial<House>): House => ({ f: N(a, b, 3.5), d: 8.6, s: 1, eave: 3.3, roof: 'gable', rc: IRON, rk: 'iron', wall: 'board', wc: '#c3c8c8', trim: WHITE, dorm: 2, dn: 'wdw', ver: { d: 1.8, c: IRON, iron: WHITE }, ...h });
/** The six terraces below James Lane: arched windows under black lace, and a parapet with an urn at each end. */
const terrace = (a: number, b: number, n: number, wc: string): House => ({ f: N(a, b, n % 4 === 1 ? 1.7 : 1.725), d: n % 4 === 1 ? 12.4 : 12.43, s: 2, roof: 'skillion', rc: '#cdd1cd', rk: 'iron', wall: 'render', wc, trim: '#e4ddd0', door: ['#3f4a55', '#5b3a3a', '#44574c'][n % 3], par: 0.85, at: `${n} Darling Street`, dn: 'ad', up: 'ff', dark: '#5a5650', ver: { d: 1.35, c: '#7a7d80', bal: true, lace: true, iron: BLACK }, chim: [[n % 4 === 1 ? 0.04 : 0.96, 0.35]], blank: n === 31 });
const ROW: [number, number, number, string][] = [[820.7, 824.4, 31, TAUPE], [824.4, 829.1, 29, '#c9c0b3'], [829.1, 834.1, 27, '#bcb2a6'], [834.1, 838.3, 25, '#c6bdb1'], [838.3, 842.6, 23, '#bfb5aa'], [842.6, 847.2, 21, '#c8bfb2']];

const houses: House[] = [
  cottage(621.4, 629.2, { door: '#b0493f', at: '67 Darling Street' }),
  cottage(630.4, 638.2, { rc: '#a3ada6', wc: '#d9d6c8', door: '#3f5a55', at: '65 Darling Street', ver: { d: 1.8, c: '#a3ada6', iron: WHITE, slats: WHITE }, chim: [[1.03, 0.5]] }),
  cottage(639.4, 647.2, { rc: '#e4e6e1', wc: '#ded9cc', door: '#4a4f55', at: '63 Darling Street', ver: { d: 1.8, c: '#d9dcd8', iron: '#8d9296' } }),
  { f: N(665.9, 670.6), d: 12.6, s: 2, roof: 'gable', rc: '#5a5d63', rk: 'slate', pitch: 0.8, wall: 'render', wc: WHITE, trim: '#4c4e52', at: '55 Darling Street', shop: '#a29c80', awn: { d: 2.1, c: '#c9c6b8' }, up: 'ww', dorm: 1 },
  { f: N(670.6, 674.3), d: 12.6, s: 2, roof: 'gable', rc: '#5a5d63', rk: 'slate', pitch: 0.8, wall: 'render', wc: '#ece3cd', trim: '#4c4e52', at: '53 Darling Street', shop: '#a29c80', awn: { d: 2.1, c: '#c9c6b8' }, up: 'w', dorm: 1 },
  // over the hall's back fence, facing Nicholson Street
  { f: [690, -144.4, 682.6, -155.6], d: 9, s: 2, roof: 'hip', rc: '#bf6a4a', rk: 'tile', wall: 'render', wc: '#e6dcc6', trim: WHITE, door: '#5b4436', n: 4, dn: 'wwdw', up: 'wwww' },
  { f: [706, -156, 710.8, -147.6], d: 9, s: 2, roof: 'hip', rc: '#8f9698', rk: 'iron', wall: 'render', wc: '#ddd3c0', trim: WHITE, door: '#44574c', dn: 'wdw', up: 'ww' },
  // 47 and 45, one pair under brown tiles, half hidden
  { f: N(724.6, 731.2, 4.6), d: 11, s: 2, roof: 'gable', rc: '#86695c', rk: 'tile', wall: 'brick', wc: '#8f6a5c', trim: WHITE, door: '#44574c', at: '47 Darling Street', dn: 'Wd', up: 'WW', chim: [[0.98, 0.5]], ver: { d: 1.5, c: '#86695c', iron: WHITE } },
  { f: N(731.2, 738.6, 4.6), d: 11, s: 2, roof: 'gable', rc: '#86695c', rk: 'tile', wall: 'brick', wc: '#8f6a5c', trim: WHITE, door: '#5b3a3a', at: '45 Darling Street', dn: '.d', up: '.w', gab: [{ at: 0.4, w: 3.9, out: 1.2, c: '#ece6d8', tudor: '#4f4642', dn: 'W' }] },
  { f: N(741.6, 748.6, 3.6), d: 11.6, s: 2, roof: 'gable', rc: '#5d6066', rk: 'slate', wall: 'render', wc: '#ded8cb', trim: WHITE, door: '#3f4a55', at: '43 Darling Street', dn: 'gdw', up: 'www', dark: '#7f7568' },
  { f: N(791, 801.2, 2.2), d: 10, s: 2, roof: 'hip', rc: '#8f9a96', rk: 'iron', wall: 'render', wc: '#e7dfcf', trim: '#f2ecdf', door: '#3f6652', at: '35–37 Darling Street', dn: 'wdwd', up: '.', blank: true },
  { f: N(803, 813.2, 3), d: 10.4, s: 1, roof: 'hip', rc: TILE, rk: 'tile', wall: 'render', wc: '#ece1c8', trim: '#f4ecd9', door: '#5b4436', at: '33–33A Darling Street', dn: 'WdW', pitch: 0.62, chim: [[0.2, 0.6]] },
  { f: [800.6, -163.6, 808, -165], d: 7, s: 1, roof: 'skillion', rc: '#a9584a', rk: 'iron', wall: 'board', wc: '#d9cdb8', plain: true },
  ...ROW.map((r) => terrace(...r)),
  // up James Lane and Gallimore Avenue
  { f: [812, -186, 830, -190.6], d: 9, s: 2, roof: 'gable', rc: IRON, rk: 'iron', wall: 'board', wc: '#cfd3d0', trim: WHITE, door: '#44574c', n: 5 },
  { f: [789.6, -166.8, 787.6, -159], d: 9, s: 2, roof: 'gable', rc: '#8f9698', rk: 'iron', wall: 'render', wc: '#ddd6c6', trim: WHITE, door: '#5b3a3a', at: '7 James Lane', dn: 'wdw', up: 'ww' },
  { f: [791, -178, 790.4, -169.4], d: 9, s: 2, roof: 'gable', rc: '#8f9698', rk: 'iron', wall: 'render', wc: '#d3cbbb', trim: WHITE, door: '#3f4a55', n: 3 },
  // lean-tos behind the shops
  { f: N(613, 620, 14), d: 6, s: 1, roof: 'skillion', rc: IRON, rk: 'iron', wall: 'brick', wc: '#b08f7c', plain: true },
  { f: N(666, 674, 13.4), d: 6, s: 1, roof: 'skillion', rc: IRON, rk: 'iron', wall: 'render', wc: '#ddd6c6', plain: true },
];

const SHOPS: Shop[] = [
  { at: '69–71 Darling Street', p: plan(N(612.1, 620.6), 13), h: 6.7, wc: '#e2dbbf', trim: '#96503f', roof: 'hip', pitch: 0.42, rc: '#9aa1a3', rk: 'iron', up: { code: 'wbw', panes: 2, dark: '#96503f' }, bands: [[3.75, 0.1, '#cfc7a8'], [6.45, 0.18, '#cfc7a8']], tile: '#d3cbb0',
    fronts: [{ from: 0.03, to: 0.97, c: '#8a6e50', door: 0.5, stall: '#a8a294', fit: 'fruit', goods: ['crates', 'buckets'], tiles: ['#d9d0b4', '#7f9a78'] }], awn: { d: 2.2, y: 3.05, deep: 0.62, c: '#5d83b2', edge: '#4470a6', kind: 'flat', text: 'JT Darling Supermarket – Deli', bg: '#4470a6', fg: '#f6f4ec' }, right: ['.', 'w', 2, 10] },
  { at: '59–61 Darling Street', p: plan(N(647.8, 656.1), 15), h: 6.9, wall: 'stone', wc: '#a9a9a4', trim: '#d9d9d2', roof: 'flat', rc: '#b7bbba', up: [], par: { h: 0.35, c: '#c9c8c0' }, tile: '#9c9c98',
    fronts: [{ from: 0.04, to: 0.96, c: '#4c5157', door: 0.62, kind: 'fold', top: 2.8, fit: 'cafe', goods: ['stools', 'board'] }], awn: { d: 2.3, y: 3.2, deep: 0.26, c: '#dfe0da', edge: '#d3d5d0', kind: 'flat' } },
  { at: '57 Darling Street', p: plan(N(656.3, 665.8), 15), h: 6.3, wc: '#cbb582', trim: '#ece2c6', roof: 'flat', rc: '#b7bbba', up: [], par: { h: 0.9, c: '#d3bf90' }, bands: [[6.2, 0.1, '#ddcb9f']], tile: '#c2ab7a',
    fronts: [{ from: 0.08, to: 0.92, c: '#e8e4d8', door: 0.8, stall: '#b59d6e', fit: 'homewares', form: 'recess', lead: '#8fb0a6', goods: ['pots', 'mat'] }], awn: { d: 2.2, y: 3.1, deep: 0.3, c: '#d9dad3', edge: '#ccceca', kind: 'flat' } },
];

const fences: Part['fences'] = [
  ...([[621.4, 624.6], [626, 629.6], [630.4, 633.6], [635, 638.4]] as P2[]).map(([a, b]) => ({ p: [...lot(a), ...lot(b)], h: 0.95, c: WHITE, k: 'picket' as const })),
  { p: [...lot(638.9), ...lot(642.4)], h: 0.5, c: WHITE, k: 'picket', base: [0.5, '#a5a8a6', 'render'] }, { p: [...lot(643.8), ...lot(647.4)], h: 0.5, c: WHITE, k: 'picket', base: [0.5, '#a5a8a6', 'render'] },
  { p: [...lot(724.2), ...lot(731)], h: 1.05, c: WHITE, k: 'picket' }, { p: [...lot(732.4), ...lot(739.8)], h: 1.05, c: WHITE, k: 'picket' },
  // white rails round the garden of the flats, above a stepped wall
  { p: [751.6, -135.9, 765, -138.4, 767.2, -139.6, 768.4, -141.2, 769.8, -150], h: 0.95, c: WHITE, k: 'board', base: [0.55, '#e6e0cf', 'render'] },
  { p: [789.8, -143.1, 794.4, -143.9], h: 1.2, c: '#d9a66a', k: 'paling' }, { p: [796, -144.2, 801.4, -145.2], h: 1.2, c: '#8fae9c', k: 'paling' },
  { p: [801.8, -145.3, 806.8, -146.2], h: 1.35, c: '#ece1c8', k: 'render', cap: TILE }, { p: [808.4, -146.5, 814, -147.5], h: 1.35, c: '#ece1c8', k: 'render', cap: TILE },
  { p: [814, -147.6, 812.6, -153.8], h: 1.7, c: '#cdb98f', k: 'stone' }, { p: [812.5, -154.4, 810.5, -163.4], h: 1.5, c: '#dcd3c0', k: 'paling' },
  ...ROW.flatMap(([a, b], i) => { const door = i ? b - 1.7 : b - 1.6; return [{ p: [...lot(a + 0.1), ...lot(door)], h: 0.85, c: BLACK, k: 'bars' as const, base: [0.35, '#b8aa93', 'stone'] as [number, string, 'stone'] }, { p: [...lot(b - 0.5), ...lot(b)], h: 0.85, c: BLACK, k: 'bars' as const, base: [0.35, '#b8aa93', 'stone'] as [number, string, 'stone'] }]; }),
];

/** Union Street to the park wall: shops, the Oddfellows Hall, cottages, flats and terraces. */
export const NORTH: Part = {
  houses, fences,
  blocks: [{ p: [[754.4, -142.5], [766.3, -145.4], [762.9, -160], [750.9, -157.3]], h: 11.6, wall: 'board', wc: '#d5d8d6', rc: '#a9aeac', trim: '#f4f3ec', storeys: 4, at: '41 Darling Street' }],
  // no fences across the shopfronts, or round what has walls of its own
  open: [[[611, -108], [621, -109.8], [620.4, -114], [610.6, -112]], [[647.6, -115.2], [675, -120.2], [674.4, -124], [647, -119]], [[673.8, -120], [702, -125.4], [703, -130], [686, -156], [668, -150]], [[711, -139], [717, -128.6], [724, -129.6], [724, -138], [716, -144]], [[740.4, -132], [750.6, -134], [750, -139], [741, -137.6]], [[751.6, -134.6], [768, -137], [770, -142], [768, -150], [750, -148]]],
  marks: [...SHOPS.map(mark), { x: 682, z: -123, at: '51 Darling Street' }, { x: 695.4, z: -125.6, at: 'Oddfellows Hall' }, { x: 719, z: -131, at: '49 Darling Street' }],
  plans: [...SHOPS.map(roof), { p: [[674.6, -122.2], [690.3, -125], [688.6, -133.6], [673, -130.8]], c: '#a9adad' }, { p: [[690.4, -125], [699.9, -126.8], [701.2, -128.8], [692.7, -141.9], [684.9, -136.8]], c: '#c3c9c8' }, { p: [[713, -138.8], [717.6, -132], [719.4, -130.9], [723.4, -131.7], [722, -142]], c: '#a89c8c' }],
  *build(b) {
    for (const s of SHOPS) { const { f, w } = shop(b, s); yield; if (s.at?.startsWith('59')) tall(b, f, w); if (s.at?.startsWith('57')) wide(b, f, w); yield; }
    annexe(b); yield;
    yield* hall(b); yield;
    yield* corner(b); yield;
    yield* extras(b);
  },
};

type F = ReturnType<typeof wall>;
/** Three slots of dark glass, floor to ceiling. */
function tall(b: Brush, f: F, w: number) {
  const m = b.chunks.at(f.ox, f.oz);
  for (const t of [0.2, 0.5, 0.8]) bays(m, f, w * t - 1.1, w * t + 1.1, 3.55, 'v', { trim: '#4c5157', dark: '#4c5157', door: '#4c5157' });
}
/** Two wide white sliding windows over rows of vents. */
function wide(b: Brush, f: F, w: number) {
  const m = b.chunks.at(f.ox, f.oz);
  for (const t of [0.27, 0.73]) { panes(m, f, w * t - 1.42, 4.43, w * t + 1.42, 5.67, 2, 1, '#f2efe6'); for (let k = 0; k < 6; k++) m.box(f, w * t - 1.3 + k * 0.45, 4, 0, w * t - 1 + k * 0.45, 4.16, 0.02, '#a08a5c', M.PLAIN, 'b'); }
  // Piers of small tiles set on their points, either side of the shopfront.
  for (const x of [0.06, w - 0.72]) for (let k = 0; k < 11; k++) for (let q = 0; q < 3; q++) { const u = x + 0.11 + q * 0.22, v = 0.35 + k * 0.23; m.poly([f.at(u, v - 0.1, 0.02), f.at(u + 0.095, v, 0.02), f.at(u, v + 0.1, 0.02), f.at(u - 0.095, v, 0.02)], (k + q) % 2 ? '#8f7a52' : '#e4d6ac', M.PLAIN); }
}

function* extras(b: Brush) {
  // 53's end wall is rough brown sandstone.
  { const [ax, az, bx, bz] = N(670.6, 674.35), [cx, cz] = set([ax, az, bx, bz], 12.6).slice(2), { f } = stand([ax, az, bx, bz], 0.06), g = wall([bx + 0.02, bz], [cx + 0.02, cz], f.oy), m = b.chunks.at(bx, bz); m.box(g, 0, -2, 0, 12.6, 6.4, 0.03, '#b89a74', M.STONE, 'b'); }
  yield;
  // 35–37: the upper floor is all dark green boards and glass, under an iron roof on blue-grey posts.
  {
    const { f, w } = stand(N(791, 801.2, 2.2)), m = b.chunks.at(f.ox, f.oz), G = '#4a6b5a';
    m.box(f, 0.05, 3.2, 0, w - 0.05, 6.15, 0.04, G, M.BOARD, 'b');
    for (const t of [0.19, 0.5, 0.81]) { panes(m, f, w * t - 1.28, 4.02, w * t + 1.28, 5.68, 4, 1, '#dfe3da', M.GLASS, 0.04); }
    lean(m, f, -0.1, w + 0.1, 3.3, 1.7, 0.55, G, '#3f5c4d');
    for (let k = 0; k <= 4; k++) { const x = 0.1 + ((w - 0.2) * k) / 4; m.rod(f.at(x, -0.6, 1.6), f.at(x, 2.66, 1.6), 0.05, 0.05, '#6f8796', 6); }
    for (const t of [0.12, 0.62]) { const p = f.at(w * t, 0.62, 0.22); m.box(f, w * t - 0.55, 0.42, 0.02, w * t + 0.55, 0.62, 0.32, '#6d5647'); spill(b, p[0], p[2], p[1] - ground(p[0], p[2]) + 0.1, [0.5, 0.2, 0.24], ['#d0587c', '#e59ab0', '#7f9c5c'], 14, 0.2); }
    // its fence in all colours
    const a = lot(789.8), e = lot(801.4), g = wall(a, e, 0), l = long(a, e), C = ['#d98d7a', '#e3bd6a', '#a9bf7c', '#86abb8', '#a294b8', '#d79ab0'];
    for (let x = 0.1, k = 0; x < l; x += 0.24, k++) { if (x > 4.6 && x < 6.2) continue; const p = g.at(x, 0, 0.07), y = ground(p[0], p[2]); m.box(g, x, y + 0.08, 0.05, x + 0.17, y + 1.16 + (k % 3) * 0.05, 0.08, C[k % 6], M.PLAIN, 'b'); }
  }
  // the red brushes of the tree in front
  for (let k = 0; k < 16; k++) { const a = k * 2.4, q = 1.5 + (k % 4) * 0.55, x = 792.4 + Math.cos(a) * q, z = -143 + Math.sin(a) * q; b.leaves.clump([x, ground(792.4, -143.6) + 3.6 + (k % 5) * 0.6, z], [0.3, 0.42, 0.3], 7, 0.3, ['#c8473c', '#d8665a'].map(hex), b.rand, 0); }
  yield;
  // 33: a deep verandah of the same orange tiles on stout piers.
  {
    const { f, w } = stand(N(803, 813.2, 3)), m = b.chunks.at(f.ox, f.oz), P = (x: number, y: number, z: number): V3 => f.at(x, y, z);
    m.poly([P(-0.2, 2.5, 2.3), P(w + 0.2, 2.5, 2.3), P(w + 0.2, 3.35, 0), P(-0.2, 3.35, 0)], TILE, M.TILE); m.box(f, -0.2, 2.32, 2.1, w + 0.2, 2.5, 2.32, '#f4ecd9'); m.poly([P(w + 0.2, 2.45, 2.3), P(-0.2, 2.45, 2.3), P(-0.2, 3.2, 0), P(w + 0.2, 3.2, 0)], '#d9ccb2', M.BOARD);
    for (const x of [0.2, w * 0.36, w * 0.64, w - 0.2]) { m.box(f, x - 0.24, -0.8, 1.75, x + 0.24, 1.05, 2.2, '#e2d5b8', M.RENDER, 'd'); m.box(f, x - 0.15, 1.05, 1.84, x + 0.15, 2.32, 2.12, '#f4ecd9', M.RENDER, 'td'); }
    m.box(f, 0.1, -0.8, 0, w - 0.1, -0.02, 2.17, '#c9b295', M.TILE, 'd');
    for (const [t, y, r] of [[811.4, 1.5, 0.7], [813.2, 1.6, 0.8]]) { const [x, z] = lot(t); spill(b, x, z - 0.5, y, [r, 0.5, 0.45], ['#c95f8f', '#d983ab', '#8aa35e'], 26, 0.28); }
  }
  yield;
  // The end wall of the terraces, where James Lane comes out: round-headed sashes, and a stair of string courses.
  {
    const [ax, az, bx, bz] = N(820.7, 824.4, 1.7), [cx, cz] = set([ax, az, bx, bz], 12.4), { f } = stand([ax, az, bx, bz]), g = wall([cx - 0.02, cz], [ax - 0.02, az], f.oy), m = b.chunks.at(ax, az);
    for (const x of [2.6, 5.6, 9.6]) for (const y of [0.8, 4]) { arched(m, g, x, y, 0.95, 1.9, 0, '#e9e3d6', { bars: 2, sill: '#d9d1c2' }); voussoirs(m, g, x, y, 1.12, 1.98, 0.03, '#d6ccbd', 0.18); }
    m.box(g, 0, 3.3, 0, 12.4, 3.46, 0.07, '#d6ccbd', M.RENDER, 'b');
    lean(m, g, 6.6, 8.8, 3, 1.1, 0.4, '#7a7d80', '#e4ddd0');
  }
  yield;
  // Urns and little pointed finials along the row's parapets.
  for (const [i, [a, e]] of ROW.entries()) {
    const { f, w } = stand(N(a, e, 1.7)), m = b.chunks.at(f.ox, f.oz), top = 6.45 + 0.85;
    m.box(f, -0.16, 3.3, -0.3, 0.16, top + 0.1, 0.12, '#d3c9bb', M.RENDER, 'd'); urn(m, f, 0, top + 0.1, -0.1, '#dfd7ca', 0.85);
    if (i === 5) { m.box(f, w - 0.16, 3.3, -0.3, w + 0.16, top + 0.1, 0.12, '#d3c9bb', M.RENDER, 'd'); urn(m, f, w, top + 0.1, -0.1, '#dfd7ca', 0.85); }
    plate(m, f, [[w / 2 - 0.9, top - 0.02], [w / 2 + 0.9, top - 0.02], [w / 2, top + 0.42]], -0.2, 0.05, '#d3c9bb', M.RENDER);
    m.box(f, 0.1, top - 0.5, 0, w - 0.1, top - 0.38, 0.12, '#ded5c8', M.RENDER, 'b');
    yield;
  }
  // Strappy plants on the stepped garden of the flats, and jars of white by the picket gates.
  for (const [x, z] of [[755, -138.4], [758.4, -139.2], [762, -140], [765.2, -141], [767, -143.6], [768, -147]]) spill(b, x, z, 0.75, [1, 0.6, 0.9], ['#7f9c56', '#94ad62', '#6d8a4e', '#a9b76a'], 26, 0.44);
  for (const [t, c] of [[622.4, '#e9b3c0'], [627.6, '#f1ede2'], [632, '#c9a7cf'], [637, '#e9b3c0'], [641, '#7f9c5c'], [645.6, '#93ab62'], [727, '#7f9c5c'], [736, '#93ab62']] as [number, string][]) { const [x, z] = lot(t); spill(b, x + 0.3, z - 1, 0.5, [0.9, 0.5, 0.6], ['#7f9c5c', '#93ab62', c], 20, 0.26); }
  yield;
  { const m = b.chunks.at(740, -136), { f } = stand(N(738.7, 741.4, 3)); chimney(m, f, 0.4, -6, 0, 8.6, '#a0705c', M.BRICK); }
}
