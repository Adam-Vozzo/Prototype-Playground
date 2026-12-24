import { arched, balcony, plate, voussoirs } from '../kit';
import { mark, plan as roof, shop, type Shop } from '../parade';
import { hedge, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { boatshed, cornucopia, greenRoof, rockFaced, timberCorner, worn } from './corners';
import { along, plan, set, stand, type Line } from './tools';

/** The south side's lot fronts, west to east. */
const lot = along([[615.8, -95.5], [621.4, -96.5], [631.1, -98.4], [641, -100.2], [655.8, -103], [674.9, -106.6], [684.6, -108.4], [706.3, -112.5], [720.8, -114.7], [739.2, -118], [751.2, -120.3], [767.4, -123.5], [782.1, -126.2], [797.2, -129], [813, -131.9], [826.5, -134.5], [843.9, -137.7], [854.6, -139.7], [866.3, -141.9]]);
/** A front between two points along the street. It faces north, so its left end is the eastern one. */
const S = (a: number, b: number, back = 0): Line => set([...lot(b), ...lot(a)] as Line, back);
const WHITE = '#f1ede2', IRON = '#b9bfc0', BLACK = '#4a4b52', SLATE = '#5d6066', SAND = '#d4bf97';

const terrace = (a: number, b: number, no: string, h: Partial<House>): House => ({ f: S(a, b, 2.5), d: 11, s: 2, roof: 'gable', rc: IRON, rk: 'iron', wall: 'render', wc: '#e6e3da', trim: WHITE, door: '#4a5560', at: `${no} Darling Street`, dn: 'wd', up: 'ff', dark: '#e9e6dc', ver: { d: 1.4, c: '#8f9698', bal: true, lace: true, iron: '#f1ece0' }, ...h });

const houses: House[] = [
  terrace(621.6, 626.1, '78', { wc: '#d3d5d2', ver: { d: 1.4, c: '#8f9698', bal: true, lace: true, iron: '#8a7462' } }),
  terrace(626.3, 631, '76', { wc: '#e9e6dc', door: '#6b4a40', chim: [[0.02, 0.4]] }),
  terrace(631.2, 636.5, '74', { wc: '#c9cdcc', ver: { d: 1.4, c: '#8f9698', bal: true, lace: true, iron: '#8a7462' } }),
  terrace(636.7, 640.9, '72', { wc: '#e9e6dc', door: '#44574c', chim: [[0.02, 0.4]] }),
  terrace(641.2, 647.4, '70', { f: S(641.2, 647.4, 1.7), wc: '#c9b8ac', trim: '#e6dccf', par: 0.95, ped: 'arch', door: '#5b4436', dn: 'sd', up: 'ss', dark: '#8d8078', ver: { d: 1.4, c: '#6d7074', bal: true, lace: true, iron: BLACK } }),
  { f: S(739.4, 751, 1.4), d: 11.5, s: 2, roof: 'hip', rc: '#9aa1a3', rk: 'iron', wall: 'render', wc: '#e8d9b8', trim: '#f4ecd9', door: '#7a3a3a', at: '50 Darling Street', dn: 'wwdw', up: 'wwww', chim: [[0.06, 0.3], [0.94, 0.3]] },
  // 48 to 44: three grey-green terraces with bare timber edges under their iron lace
  ...([[751.4, 756.2, '48', '#a9b09c'], [756.4, 762.2, '46', '#b4baa6'], [762.4, 767.2, '44', '#a4ac9a']] as [number, number, string, string][]).map(([a, b, no, wc], i) => terrace(a, b, no, { f: S(a, b, 2.2), wc, trim: '#ecebdf', roof: 'skillion', par: 0.95, wing: '#9da392', door: '#efece0', dn: 'ds', up: 'ff', dark: '#efece0', ver: { d: 1.4, c: '#7d8a80', bal: true, lace: true, iron: '#8b6f55', base: SAND }, chim: i === 1 ? [[0.97, 0.4]] : undefined })),
  terrace(767.6, 774.3, '42', { f: S(767.6, 774.3, 3), roof: 'gable', rc: SLATE, rk: 'slate', pitch: 0.9, wc: WHITE, door: '#4a5560', dn: '.dw', up: '.ff', gab: [{ at: 3.9, w: 2.7, out: 1.1, c: WHITE, dn: 'W' }], ver: { d: 1.2, c: '#6d7074', bal: true, lace: true, iron: BLACK } }),
  terrace(774.7, 781.8, '40', { f: S(774.7, 781.8, 3), roof: 'gable', rc: SLATE, rk: 'slate', pitch: 0.9, wc: WHITE, door: '#6b4a40', dn: 'wdw', up: 'vv', dark: BLACK, dorm: 1, ver: { d: 1.5, c: '#6d7074', bal: true, lace: true, iron: BLACK }, chim: [[0.97, 0.4]] }),
  // 38 and 36 stand high behind their gardens
  terrace(782.6, 789.3, '38', { f: S(782.6, 789.3, 7), roof: 'gable', rc: '#77665d', rk: 'slate', pitch: 0.85, wc: WHITE, dn: 'wd', up: 'ff', dark: '#5a5650', dorm: 2, ver: { d: 1.5, c: '#77665d', bal: true, lace: true, iron: BLACK }, chim: [[0.03, 0.4]] }),
  terrace(789.7, 796.8, '36', { f: S(789.7, 796.8, 7), roof: 'gable', rc: '#77665d', rk: 'slate', pitch: 0.85, wc: WHITE, dn: 'dw', up: 'ff', dark: '#5a5650', dorm: 2, ver: { d: 1.5, c: '#77665d', bal: true, lace: true, iron: BLACK }, chim: [[0.02, 0.2], [0.02, 0.7]] }),
  ...([[797.4, 802.6, '34', '#4a5560'], [802.8, 807.7, '32', '#6b3f3f'], [807.9, 812.8, '30', '#44574c']] as [number, number, string, string][]).map(([a, b, no, door], i) => terrace(a, b, no, { f: S(a, b, 2.4), wc: '#efece2', roof: 'skillion', par: 0.8, door, dn: 'Ad', up: 'ff', dark: '#5a5650', ver: { d: 1.4, c: '#6d7074', bal: true, lace: true, iron: BLACK }, chim: i ? [[0.98, 0.4]] : undefined })),
  { f: S(813.2, 818.3, 2.8), d: 11, s: 1, eave: 3.4, roof: 'gable', rc: IRON, rk: 'iron', wall: 'render', wc: '#ece0c4', trim: '#f4ecd9', door: '#5b4436', at: '28 Darling Street', dn: 'wd', ver: { d: 1.7, c: IRON, iron: '#f4ecd9' }, chim: [[0.98, 0.5]] },
  { f: S(818.7, 826.2, 2.8), d: 11, s: 1, eave: 3.4, roof: 'gable', rc: IRON, rk: 'iron', wall: 'render', wc: '#efe4cb', trim: '#f4ecd9', door: '#44574c', at: '26 Darling Street', dn: 'wdw', ver: { d: 1.7, c: IRON, iron: '#f4ecd9' }, chim: [[0.05, 0.5]] },
  { f: S(826.8, 833.6, 3.2), d: 10, s: 1, eave: 3.1, roof: 'hip', rc: '#969ca0', rk: 'iron', wall: 'board', wc: '#d3cfcf', trim: WHITE, door: '#5b3a3a', at: '24 Darling Street', dn: 'wdw', ver: { d: 1.7, c: '#969ca0', iron: WHITE } },
  // 22 to 16: grey boards, their verandahs glazed in
  { f: S(836.6, 843.6, 2.6), d: 11, s: 2, roof: 'hip', rc: IRON, rk: 'iron', wall: 'board', wc: '#b7bdc0', trim: WHITE, door: '#4a5560', at: '22 Darling Street', dn: 'vd', up: 'vv', dark: WHITE, deck: { d: 1.5, c: WHITE, rail: 'board', railc: '#a9b0b4', roof: IRON, foot: true } },
  { f: S(844.1, 849.1, 2.2), d: 11, s: 2, roof: 'gable', rc: IRON, rk: 'iron', wall: 'board', wc: '#c3c8c8', trim: WHITE, door: '#6b4a40', at: '18 Darling Street', dn: 'dw', up: 'vv', dark: WHITE, deck: { d: 1.4, c: WHITE, rail: 'board', railc: '#b7bdc0', roof: IRON, foot: true } },
  { f: S(849.5, 854.4, 2.2), d: 11, s: 2, roof: 'gable', rc: IRON, rk: 'iron', wall: 'board', wc: '#aeb5b9', trim: WHITE, door: '#44574c', at: '16 Darling Street', dn: 'wd', up: 'vv', dark: WHITE, deck: { d: 1.4, c: WHITE, rail: 'board', railc: '#a3abb0', roof: IRON, foot: true } },
  // 14: a steep white gable over a deck and a sandstone garage
  { f: S(855, 860.4, 2), d: 11, s: 2, roof: 'gableF', rc: IRON, rk: 'iron', pitch: 1.05, wall: 'board', wc: WHITE, trim: '#f7f5ee', door: '#5b4436', at: '14 Darling Street', dn: 'rd', up: 'f', dark: '#8f7a66', deck: { d: 1.7, c: WHITE, rail: 'bars', railc: '#8f7a66', foot: true } },
  // Johnston Street, Union Street and Weston Street
  ...([[708.3, -103.6, 707.4, -107.6], [709.3, -99, 708.4, -103.4], [710.4, -94.2, 709.4, -98.8], [712.2, -86, 710.5, -94]] as Line[]).map((f, i): House => ({ f: set(f, i ? 0.6 : 0.4), d: 8.6, s: 2, roof: 'gable', rc: '#b9604a', rk: 'tile', wall: 'render', wc: ['#e2d6bf', '#d6c7b3', '#e6dfd0', '#d9d3c6'][i], trim: '#f4ecd9', door: ['#5b4436', '#44574c', '#4a5560', '#6b3f3f'][i], dorm: 1, at: `${i * 2 + 1} Johnston Street`, dn: 'wd', up: 'ff', dark: '#5a5650', ver: { d: 0.95, c: '#6d7074', bal: true, iron: BLACK } })),
  { f: set([724.7, -97.8, 726.4, -90.2], 1.8), d: 10, s: 2, roof: 'gable', rc: IRON, rk: 'iron', wall: 'render', wc: '#d9d0c0', trim: WHITE, door: '#44574c', at: '4 Johnston Street', dn: 'wdw', up: 'ww', ver: { d: 1.4, c: IRON, iron: WHITE } },
  { f: set([726.6, -89.4, 728.2, -82.2], 1.8), d: 10, s: 2, roof: 'gable', rc: '#a9584a', rk: 'tile', wall: 'brick', wc: '#a9705c', trim: WHITE, door: '#4a5560', at: '6 Johnston Street', dn: 'wdw', up: 'ww' },
  { f: [622, -69, 623.6, -62], d: 9, s: 1, roof: 'gable', rc: IRON, rk: 'iron', wall: 'board', wc: '#d3cfc0', trim: WHITE, door: '#5b3a3a', at: '2 Union Street', dn: 'wdw' },
  { f: set([871.8, -116.3, 870.8, -121], 1), d: 9, s: 2, roof: 'gable', rc: IRON, rk: 'iron', wall: 'render', wc: '#e2d6bf', trim: WHITE, door: '#44574c', at: '1 Weston Street', dn: 'wd', up: 'ff', dark: '#5a5650', ver: { d: 0.9, c: IRON, bal: true, lace: true, iron: WHITE } },
  { f: set([873, -111.1, 871.8, -116], 1), d: 9, s: 2, roof: 'gable', rc: IRON, rk: 'iron', wall: 'render', wc: '#d3cfc6', trim: WHITE, door: '#6b3f3f', at: '3 Weston Street', dn: 'wd', up: 'ff', dark: '#5a5650', ver: { d: 0.9, c: IRON, bal: true, lace: true, iron: WHITE } },
];

const SHOPS: Shop[] = [
  { at: '80 Darling Street', p: [[621.3, -96.5], [615.9, -95.5], [619.3, -80.6], [624.7, -81.8]], h: 6.7, wc: '#dfe0dc', trim: '#c9b48c', roof: 'flat', rc: IRON, up: { code: 'ss', dark: '#59605f' }, bands: [[3.6, 0.1, '#eceae2'], [6.5, 0.16, '#eceae2'], [0.5, 0.05, '#c9cbc7'], [1.1, 0.04, '#c9cbc7'], [1.7, 0.04, '#c9cbc7'], [2.3, 0.04, '#c9cbc7']], quoins: '#eceae2',
    par: { h: 0.95, c: '#e6e6e0', ped: 'curl', w: 2.6, tops: 'urn' }, fronts: [{ from: 0.08, to: 0.92, c: '#59605f', kind: 'sash', code: 'wd' }], awn: { d: 1.9, y: 3, c: '#6f767b', edge: '#59605f', kind: 'lean' }, right: ['..w..w', '.w..w.', 0.6, 14] },
  { at: '66 Darling Street', p: plan(S(656, 664.7), 13), h: 6.4, wc: '#ece4cc', trim: WHITE, roof: 'flat', rc: IRON, up: { code: '.p.', dark: '#6d7276' }, par: { h: 0.55, c: '#e2d9bf' }, fronts: [{ from: 0.3, to: 0.96, c: '#4d5054', door: 0.75, stall: '#d3caae', fit: 'hair', form: 'recess', goods: ['mat'] }], awn: { d: 1.9, y: 3.05, deep: 0.5, c: '#5a5c60', edge: '#46474b', kind: 'flat', text: 'HAIRLAB', bg: '#46474b', fg: '#f1efe6' } },
  { at: '62 Darling Street', p: plan(S(665.6, 674.8), 12), h: 6.5, wall: 'render', wc: WHITE, trim: '#f7f5ee', roof: 'hip', pitch: 0.5, rc: '#e6e8e3', rk: 'iron', up: { code: 'wfw', dark: '#7f9db0' }, tile: '#dcdcd6', fronts: [{ from: 0.05, to: 0.5, c: '#c8473c', door: 0.8, stall: '#c8473c', fit: 'flowers', form: 'bay', goods: ['buckets', 'pots'] }, { from: 0.54, to: 0.96, c: '#a5abae', door: 0.2, stall: '#c3c6c4', fit: 'office' }] },
  { at: '60 Darling Street', p: plan(S(675, 684.4), 12), h: 6.3, wall: 'brick', wc: '#b67a55', trim: '#5a4a42', roof: 'hip', pitch: 0.5, rc: '#5d6066', rk: 'tile', up: { code: 'ff', dark: '#5a4a42' }, tile: '#a96f4e', fronts: [{ from: 0.05, to: 0.95, c: '#5a4a42', door: 0.35, kind: 'fold', top: 2.7, fit: 'bar', lead: '#c08a4e', goods: ['barrel', 'board'] }], awn: { d: 1.8, y: 2.95, c: '#7d3b40', edge: '#7d3b40', kind: 'canvas', drop: 0.5 } },
  { at: '58A Darling Street', p: plan(S(684.8, 695.4), 11), h: 6.5, wc: '#ecdfbd', trim: '#f4ecd9', roof: 'hip', pitch: 0.42, rc: '#8f9698', rk: 'iron', up: { code: 'sff', dark: '#5f665f' }, fronts: [{ from: 0.03, to: 0.2, c: '#5b4436', kind: 'sash', code: 'd' }], bands: [[0.35, 0.06, '#d9cba6']] },
  { at: '52B Darling Street', p: plan(S(733.7, 739.1), 12), h: 6.7, wc: '#efece4', trim: '#5a5650', roof: 'flat', rc: IRON, up: 'aa', par: { h: 1.25, c: '#e9e6dc', rail: true, tops: 'pier' }, fronts: [{ from: 0.05, to: 0.95, c: '#5a5650', kind: 'arch', code: 'ad' }] },
];

const fence = (a: number, b: number, h: number, c: string, k: NonNullable<Part['fences']>[number]['k'], base?: [number, string, 'render' | 'brick' | 'stone']) => ({ p: [...lot(a), ...lot(b)], h, c, k, base });
const STONED: [number, string, 'stone'] = [0.45, SAND, 'stone'];
const fences: Part['fences'] = [
  ...([[621.6, 624.6], [625.6, 629.4], [630.4, 634.8], [635.8, 639.4], [640.4, 645.4]] as P2[]).map(([a, b]) => fence(a, b, 0.95, BLACK, 'bars', [0.3, '#c9c7bf', 'render'])),
  fence(739.6, 743.6, 0.7, BLACK, 'bars', STONED), fence(745, 751, 0.7, BLACK, 'bars', STONED),
  ...([[751.4, 754.6], [755.8, 760.4], [761.6, 765.4], [766.6, 767.2]] as P2[]).map(([a, b]) => fence(a, b, 0.85, '#6b675f', 'bars', STONED)),
  fence(767.6, 770.6, 0.6, BLACK, 'bars', [0.75, SAND, 'stone']), fence(771.8, 777.6, 0.6, BLACK, 'bars', [0.75, SAND, 'stone']), fence(778.8, 784.6, 0.6, BLACK, 'bars', [0.75, SAND, 'stone']), fence(785.8, 792.2, 0.8, BLACK, 'bars', [0.6, SAND, 'stone']), fence(793.4, 797.2, 0.8, BLACK, 'bars', [0.6, SAND, 'stone']),
  ...([[797.4, 800.6], [801.8, 805.6], [806.8, 810.8], [812, 812.9]] as P2[]).map(([a, b]) => fence(a, b, 0.75, BLACK, 'bars', [0.5, SAND, 'stone'])),
  fence(813.2, 816, 0.95, WHITE, 'picket'), fence(817.2, 821.6, 0.95, WHITE, 'picket'), fence(822.8, 826.3, 0.95, WHITE, 'picket'), fence(826.7, 829.6, 0.95, '#c3b7bd', 'picket'), fence(830.8, 833.4, 0.95, '#c3b7bd', 'picket'), fence(833.6, 836.2, 1.05, WHITE, 'board'),
  fence(836.6, 839, 0.95, '#a9b0b4', 'picket'), fence(840.2, 846.6, 0.95, '#a9b0b4', 'picket'), fence(847.8, 853.2, 0.95, '#b7bdc0', 'picket'),
];

/** Union Street to the turning circle: terraces, corner shops, and sandstone by the water. */
export const SOUTH: Part = {
  houses, fences,
  open: [[[612, -97.5], [623.6, -99.6], [626, -72], [617, -72]], [[647, -103.4], [686, -110.8], [686.6, -106], [648, -98.6]], [[684, -110], [706, -114.5], [709.4, -112], [716, -84], [690, -84]], [[718.6, -112], [721, -117], [740, -120], [742, -100], [722.6, -95]], [[854.3, -137.6], [854.3, -141.4], [866, -144.6], [887, -148], [889, -124], [869, -118]]],
  marks: [...SHOPS.map(mark), { x: 651.7, z: -102.2, at: '68 Darling Street' }, { x: 700.4, z: -111.4, at: '58 Darling Street' }, { x: 727, z: -115.8, at: '54–56 Darling Street' }, { x: 863.6, z: -141.3, at: '12 Darling Street' }, { x: 878, z: -144.9, at: '10 Darling Street' }, { x: 902.4, z: -125, at: '2–8 Weston Street' }],
  plans: [...SHOPS.map(roof), { p: plan(S(647.7, 655.7), 13), c: SLATE }, { p: [[707.9, -105.2], [706.9, -110], [705, -112.3], [695.8, -110.5], [697, -103.3]], c: '#b9bfc0' }, { p: [[733.4, -117], [722.6, -115], [721.3, -112.6], [724.3, -99.5], [736.6, -101.7]], c: '#c9b9a4' }, { p: [[866.1, -141.8], [860.9, -140.8], [863.7, -127.1], [869.1, -128.2]], c: '#a9afb2' }, { p: [[884.6, -146], [871.6, -143.8], [875, -127], [882, -128], [886.7, -136.4]], c: '#b9c9b8' }, { p: [[908.9, -126.8], [896.1, -123.2], [897.5, -114.9], [909.9, -117.5]], c: '#93a1ad' }],
  *build(b) {
    for (const s of SHOPS) { const made = shop(b, s); yield; dress(b, s.at!, made); yield; }
    rockFaced(b, S(647.7, 655.7)); yield;
    yield* cornucopia(b); yield;
    yield* worn(b); yield;
    yield* timberCorner(b); yield;
    yield* greenRoof(b); yield;
    boatshed(b); yield;
    yield* gardens(b);
  },
};

/** What the shops' own table leaves out: balconies, mostly. */
function dress(b: Brush, at: string, { f, w, m, r }: ReturnType<typeof shop>) {
  const no = at.split(' ')[0], run: P2[] = [[0.1, 0], [w - 0.1, 0]];
  if (no === '80') {
    balcony(m, f, run, { d: 1, y: 3.62, iron: '#f1ece0', edge: '#6f767b' });
    for (const x of [0.4, w / 2, w - 0.4]) m.rod(f.at(x, 2.2, 0.05), f.at(x, 2.86, 1.7), 0.03, 0.03, '#59605f', 4);
    arched(m, r, 7.4, 0.9, 1.5, 2.3, 0, '#8a6e50', { bars: 3, sill: '#eceae2' }); voussoirs(m, r, 7.4, 0.9, 1.7, 2.42, 0.03, '#eceae2', 0.26);
  } else if (no === '62') {
    // White boards all round the balcony, curved brackets below, a hipped roof over it
    balcony(m, f, run, { d: 1.9, y: 3.5, iron: WHITE, edge: WHITE, rail: M.BOARD, railc: WHITE, timber: true, post: WHITE, high: 1.02, every: 3, brace: WHITE, roof: { c: '#e6e8e3', kind: M.IRON, y: 6.5, drop: 0.55 } });
    m.box(f, w * 0.36, 3.7, 0.02, w * 0.64, 4.5, 0.05, '#a9c4d3', M.BOARD, 'b');
  } else if (no === '60') balcony(m, f, run, { d: 1.2, y: 3.4, iron: '#54565b', edge: '#54565b', rail: M.BARS });
  else if (no === '58A') {
    balcony(m, f, run, { d: 1.9, y: 3.45, iron: BLACK, edge: BLACK, foot: -1.4, lace: true, every: 2.6, roof: { c: '#5f6468', kind: M.IRON, y: 6.4, drop: 0.55 } });
    for (let k = 0; k <= 4; k++) { const p = f.at(0.1 + ((w - 0.2) * k) / 4, 0, 1.9); b.discs.push([p[0], p[2], 0.1]); }
  } else if (no === '52B') {
    const O = { d: 1.5, iron: BLACK, edge: BLACK, rail: M.BARS, every: 1.7 };
    balcony(m, f, run, { ...O, y: 3.5, foot: -1.2, roof: { c: '#9aa1a3', kind: M.IRON, y: 6.75, drop: 0.7, over: 0.3 }, lace: true });
    for (const x of [0.1, w / 2, w - 0.1]) { const p = f.at(x, 0, 1.5); b.discs.push([p[0], p[2], 0.1]); }
  } else if (no === '66') {
    // A planted recess up a few steps, at the eastern end.
    m.box(f, 0.2, -0.9, 0, 2.3, 0.35, 0.7, '#d3caae', M.RENDER, 'd'); m.box(f, 0.45, 0.35, 0.01, 1.45, 2.5, 0.06, '#7a5c48', M.PLAIN, 'bd');
    const p = f.at(1.9, 0.5, 0.4); spill(b, p[0], p[2], 0.95, [0.5, 0.45, 0.35], ['#7f9c5c', '#93ab62', '#6c8a55'], 18, 0.3);
  }
}

function* gardens(b: Brush) {
  // 50 has a fanlight; 34 to 30 have sandstone gateposts.
  { const { f, w } = stand(S(739.4, 751, 1.4)), m = b.chunks.at(f.ox, f.oz); arched(m, f, w * 0.625, 2.62, 0.92, 0.5, 0.02, '#f4ecd9', { spokes: 4 }); m.box(f, 0, 3.3, 0, w, 3.46, 0.08, '#f4ecd9', M.RENDER, 'b'); }
  yield;
  for (const x of [800.6, 801.8, 805.6, 806.8, 810.8, 812]) { const { f } = stand([...lot(x + 0.2), ...lot(x - 0.2)] as Line, 0), m = b.chunks.at(x, -130); m.box(f, 0, -0.5, -0.4, 0.4, 1.45, 0, SAND, M.STONE, 'd'); m.box(f, -0.06, 1.45, -0.46, 0.46, 1.55, 0.06, '#e2d0a8', M.RENDER); plate(m, f, [[0, 1.55], [0.4, 1.55], [0.2, 1.78]], -0.4, 0, '#e2d0a8', M.RENDER); }
  yield;
  // Clipped hedges inside the walls, and what spills over the fences.
  for (const [a, e, h, back] of [[621.8, 624.4, 0.8, 1], [630.6, 634.6, 0.9, 1], [768, 770.4, 1.2, 1], [774.8, 777.4, 1.1, 1], [797.6, 800.4, 1.1, 0.9], [802, 805.4, 1, 0.9], [807, 810.6, 1.1, 0.9], [836.8, 839, 0.8, 1]]) { const [ax, az, bx, bz] = S(a, e, back); hedge(b, ax, az, bx, bz, h); yield; }
  for (const [x, y, r, c] of [[628, 0.8, 1, '#e9e2d0'], [638, 0.7, 0.9, '#c9a7cf'], [643.4, 0.8, 0.9, '#7f9c5c'], [742, 0.6, 0.9, '#d0587c'], [753, 0.8, 0.8, '#93ab62'], [758.4, 0.7, 0.8, '#e9e2d0'], [764, 0.8, 0.8, '#7f9c5c'], [782.6, 1.5, 1.2, '#93ab62'], [786.4, 1.7, 1.4, '#7f9c5c'], [790.6, 1.6, 1.4, '#c9a7cf'], [794.6, 1.6, 1.3, '#93ab62'], [815, 0.6, 0.8, '#e9b3c0'], [820.4, 0.6, 0.9, '#f1ede2'], [824.6, 0.6, 0.8, '#e9b3c0'], [828.6, 0.6, 0.8, '#7f9c5c'], [842, 0.7, 1, '#a9b76a'], [850.4, 0.7, 0.9, '#7f9c5c']] as [number, number, number, string][]) {
    const [ax, az] = S(x, x + 0.1, 1.2); spill(b, ax, az, y, [r, 0.6, 0.6], ['#7f9c5c', '#93ab62', '#6c8a55', c], 24, 0.3); yield;
  }
  // A blind, and the timber screens under the deck of 14.
  { const { f, w } = stand(S(855, 860.4, 2)), m = b.chunks.at(f.ox, f.oz); m.box(f, 0.2, 5.4, 1.6, w - 0.2, 5.55, 1.72, '#8a5a4a'); m.box(f, 0.05, -1.2, 0, w * 0.52, 3, 0.02, '#d0bb93', M.STONE, 'bd'); }
}
