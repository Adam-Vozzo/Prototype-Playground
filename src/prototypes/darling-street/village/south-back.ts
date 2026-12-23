import { bays } from '../kit';
import { ground } from '../land';
import { Frame } from '../mesher';
import { cafeTable, chair, pot, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import type { Block, House } from '../town';

const TILE = '#b8604a', WHITE = '#eceae4', GREY = '#b3b9ba', LEAF = ['#7f9c5c', '#93ab62', '#6c8a55'];
/** West of Little Darling Street everything is square to a front that runs 12 degrees off east–west: a wall from its east end, `w` long. */
const square = (x: number, z: number, w: number): House['f'] => [x, z, x - w * 0.977, z - w * 0.215];
/** The back of a building: its north-east corner, how wide, how deep. */
const rear = (x: number, z: number, w: number, d: number, eave: number, roof: House['roof'], rc: string, wc: string, more: Partial<House> = {}): House => ({ f: square(x, z, w), d, s: eave > 5 ? 2 : 1, eave, roof, rc, rk: 'iron', wall: 'render', wc, plain: true, ...more });
/** A flat-roofed one on Beattie Street, square to the compass. */
const flat = (x0: number, x1: number, z0: number, z1: number, h: number, rc: string, wc: string, wall: Block['wall'] = 'render', at?: string): Block => ({ p: [[x1, z0], [x0, z0], [x0, z1], [x1, z1]], h, storeys: h > 5 ? 2 : 1, wall, wc, rc, at });

const houses: House[] = [
  // ── Terraces on Darling Street ───────────────────────────────────────────
  { f: square(-620, -177.8, 4.9), d: 9, s: 2, roof: 'gable', rc: TILE, rk: 'tile', wall: 'render', wc: '#efe3b4', trim: '#f6f0dc', door: '#8c3f44', at: '334 Darling Street', ver: { d: 1.5, c: '#d8b7ae', bal: true, lace: true, iron: '#f3eee0', base: '#e2b3ab' }, dn: 'aad', up: 'ff', chim: [[0, 0.4]] },
  { f: square(-624.8, -179.2, 4.9), d: 9.6, s: 2, roof: 'gable', rc: TILE, rk: 'tile', wall: 'brick', wc: '#7d6457', trim: '#4a413d', door: '#3b3634', at: '336 Darling Street', ver: { d: 1.4, c: '#8d6a5a', bal: true, lace: true, iron: '#3a3634', base: '#7d6457' }, dn: 'dW', up: 'ff', chim: [[1, 0.4]] },
  { f: square(-651.1, -178.9, 9.8), d: 9.4, s: 2, roof: 'gable', rc: TILE, rk: 'tile', wall: 'render', wc: '#c3cbbd', trim: '#f4f1e6', door: '#4f5b52', at: '342 Darling Street', ver: { d: 1.8, c: '#b0603f', bal: true, lace: true, iron: '#f4f1e6', base: '#c3cbbd' }, dn: 'wdww', up: 'fwwf', chim: [[0.04, 0.4]] },
  { f: square(-660.8, -181, 9), d: 9.4, s: 2, roof: 'gable', rc: TILE, rk: 'tile', wall: 'render', wc: '#cdd4c4', trim: '#f4f1e6', door: '#4f5b52', at: '344 Darling Street', ver: { d: 1.8, c: '#b0603f', bal: true, lace: true, iron: '#f4f1e6', base: '#cdd4c4' }, dn: 'wwdw', up: 'fwwf', chim: [[0.96, 0.4]] },
  { f: square(-688.7, -192.5, 4.4), d: 6, s: 1, eave: 3.5, roof: 'gable', rc: '#7a6a64', rk: 'tile', wall: 'render', wc: '#e6ded0', trim: '#f4f1e6', door: '#3d4a44', at: '354 Darling Street', shop: '#3d4a44', awn: { d: 2, c: '#e793b2', lip: '#d97a9e' } },
  { f: square(-693.1, -193, 4.8), d: 6.4, s: 2, eave: 5.6, roof: 'gable', rc: '#7a6a64', rk: 'tile', wall: 'render', wc: '#dfe3d8', trim: '#f4f1e6', door: '#54705c', at: '356 Darling Street', ver: { d: 1.3, c: '#8f9a94', bal: true, iron: '#f1efe6' }, dn: 'wd', up: 'ff' },
  { f: square(-697.9, -195, 5), d: 6.4, s: 2, roof: 'gable', rc: '#8f969a', rk: 'iron', wall: 'render', wc: '#f1e7cb', trim: '#f7f2e2', door: '#4a5550', at: '358 Darling Street', ver: { d: 1.6, c: '#c9b48c', bal: true, lace: true, iron: '#f4efe0', base: '#e9ddbc' }, dn: 'Wd', up: 'ff', chim: [[0, 0.5]] },
  { f: square(-702.9, -196.2, 4.9), d: 6.4, s: 2, roof: 'gable', rc: '#8f969a', rk: 'iron', wall: 'render', wc: '#d9d6cc', trim: '#b8483f', door: '#b8483f', at: '360 Darling Street', deck: { d: 1.4, c: '#5a5d62', railc: '#4a4d52', roof: '#a9b0b2', foot: true }, dn: 'Wd', up: 'WW' },
  // ── Behind them ──────────────────────────────────────────────────────────
  rear(-590.9, -161.8, 7.6, 3.6, 4.2, 'skillion', GREY, '#e6e4de'), rear(-592.6, -157, 7, 7.8, 3, 'skillion', '#c9cdca', '#dcd5c6'),
  rear(-604.2, -156.4, 16.6, 6.6, 3.6, 'gable', WHITE, '#d8d0be'),
  rear(-622.2, -168.6, 4.4, 6, 3.2, 'skillion', WHITE, '#efe3b4'), rear(-626.8, -169.4, 4.2, 5, 3.2, 'skillion', GREY, '#9a7d6c'), rear(-629.6, -159.8, 4, 6.4, 2.6, 'gable', GREY, '#cfc6b4'),
  rear(-653.4, -169.4, 5, 5, 3.4, 'skillion', GREY, '#c3cbbd'), rear(-656.6, -164, 7.6, 7.4, 3, 'hip', TILE, '#d8d3c4', { rk: 'tile' }), rear(-664, -171.6, 7, 9.6, 3.6, 'skillion', WHITE, '#cdd4c4'),
  rear(-671.4, -176.8, 5, 6.6, 5.4, 'gable', GREY, '#cfccc1'), rear(-677.6, -173.4, 3.8, 5, 3.4, 'skillion', GREY, '#cfc8b8'),
  rear(-690.4, -186, 3.6, 6, 3, 'skillion', GREY, '#e0d9ca'), rear(-694.6, -186.4, 3.8, 8.6, 5.2, 'skillion', GREY, '#dfe3d8'), rear(-700, -188.4, 3.8, 12, 5, 'gable', GREY, '#e9ddbc'), rear(-705, -189.6, 3.4, 13, 3.4, 'skillion', WHITE, '#d0cdc2'),
  rear(-711, -188.2, 7.4, 9.6, 5.2, 'hip', '#b5c2b2', '#e4dec9'),
  // ── Little Darling Street ────────────────────────────────────────────────
  { f: [-587.4, -134.8, -588.4, -118.8], d: 9.4, s: 1, roof: 'hip', rc: TILE, rk: 'tile', wall: 'brick', wc: '#a8705c', trim: '#f1ede0', door: '#4f6455', at: '2 Little Darling Street', dn: 'WdW', ver: { d: 1.3, c: TILE }, chim: [[0.2, 0.5]] },
  { f: [-577.4, -115.6, -567.6, -115], d: 9.4, s: 2, roof: 'gable', rc: GREY, rk: 'iron', wall: 'render', wc: '#e0d6c2', plain: true },
  { f: [-700.6, -154.4, -708.8, -155.7], d: 11, s: 1, roof: 'gable', rc: GREY, rk: 'iron', wall: 'board', wc: '#dfe2dc', trim: '#f4f1e6', door: '#5b6f7f', at: '20 Little Darling Street', dn: 'wdw', ver: { d: 1.3, c: GREY } },
  { f: [-689.4, -152.6, -696.6, -153.7], d: 10, s: 1, roof: 'gable', rc: '#9a5f4c', rk: 'iron', wall: 'board', wc: '#ece3cb', trim: '#f4f1e6', door: '#8a4a42', at: '22 Little Darling Street', dn: 'wdw', ver: { d: 1.3, c: GREY } },
  { f: [-658.8, -147.6, -663, -148.2], d: 5.6, s: 1, eave: 2.6, roof: 'hip', rc: '#7f8a84', rk: 'iron', wall: 'board', wc: '#d8d0bd', plain: true },
  // Montague Street
  { f: [-737.9, -159.6, -738.8, -153.8], d: 11, s: 1, roof: 'hip', rc: TILE, rk: 'tile', wall: 'brick', wc: '#a8705c', trim: '#f1ede0', door: '#4f6455', at: '2 Montague Street', dn: 'Wd', ver: { d: 1.2, c: TILE } },
  { f: [-739, -152.6, -740, -146.6], d: 19, s: 2, roof: 'gable', rc: GREY, rk: 'iron', wall: 'render', wc: '#e6d9bb', trim: '#f4efe0', door: '#4a5560', at: '4 Montague Street', dn: 'dw', up: 'ff', ver: { d: 1.4, c: GREY, bal: true, lace: true, iron: '#f1ede0' } },
  { f: [-740.4, -145.8, -742.2, -134.4], d: 21, s: 2, roof: 'gable', rc: WHITE, rk: 'iron', wall: 'render', wc: '#d5cfc0', trim: '#f1ede0', door: '#4a5560', at: '6 Montague Street', dn: 'wdwdw', up: 'wwwww' },
  // Beattie Street
  { f: [-548.4, -69.8, -537.9, -71.6], d: 15.6, s: 2, roof: 'hip', rc: '#a9b0b3', rk: 'iron', wall: 'render', wc: '#dcd5c4', trim: '#f1ede0', door: '#4f5b69', at: '13 Beattie Street', dn: 'wwdww', up: 'wwwww' },
  { f: [-537.4, -73.4, -530.4, -74.8], d: 10.4, s: 2, roof: 'gable', rc: '#c9c2b2', rk: 'iron', wall: 'brick', wc: '#b9836a', trim: '#f1ede0', door: '#4f5b69', at: '11 Beattie Street', dn: 'wdw', up: 'ww', ver: { d: 1.6, c: '#c9c2b2' } },
];

const blocks: Block[] = [
  { p: [[-524.8, -118], [-537.6, -118.4], [-537.4, -103.2], [-524.6, -103]], h: 4, storeys: 1, wall: 'brick', wc: '#a47a66', rc: WHITE },
  flat(-548.2, -538.8, -118.2, -105.8, 4.4, '#b3ad7c', '#cfc6b4'),
  flat(-526.6, -520.3, -98, -72.6, 6.2, WHITE, '#d6a47c', 'brick', '9 Beattie Street'), flat(-519.8, -511.8, -98.6, -80.5, 6.6, '#c3c7c8', '#d8d4c8', 'render', '7 Beattie Street'),
  flat(-511, -506.2, -90, -81.4, 3.4, GREY, '#cfc8b8', 'render', '5 Beattie Street'), flat(-505.6, -500.4, -88, -77.4, 6, WHITE, '#e0d8c6', 'render', '3 Beattie Street'), flat(-505.8, -499.8, -97.6, -88.2, 3.6, '#b8584a', '#d8c9ae'),
  flat(-548, -537.8, -107.4, -94.4, 4, '#eeece6', '#d8d0be'),
  { p: [[-712.6, -174.4], [-723.4, -176.2], [-721.8, -165.8], [-711, -164.2]], h: 6.4, storeys: 2, wall: 'render', wc: '#d9d5ca', rc: '#eeece6', at: '1 Little Darling Street' },
];

/** Houses, back buildings, gardens, and the trees over them. */
export const BACK: Part = {
  houses, blocks,
  trees: [
    [-664.6, -190.4, 7.6, 'gum', -665.3, -188.4], [-695.3, -195.7, 2.7, 'magnolia'], [-652.3, -183.6, 2.4, 'magnolia'], [-656.2, -184.6, 1.7, 'jac'],
    [-626.8, -181, 1.3, 'leafy'], [-695.9, -168.8, 4.4, 'palm'], [-677.3, -166.2, 4, 'leafy'], [-691.2, -161.6, 2.5, 'lime'], [-687.9, -154.6, 2.8, 'leafy', -687.8, -153.4],
    [-604.3, -145.2, 8.6, 'gum', -603.6, -141.6], [-628.6, -146.4, 4, 'jac', -628.2, -144.6], [-639.3, -147.6, 3.8, 'leafy', -639, -146], [-650.4, -148.4, 4.6, 'leafy', -650, -147],
    [-562.5, -135.7, 4.5, 'leafy'], [-549.6, -123.9, 4.6, 'gum'], [-564.3, -125, 3, 'lime'], [-572.8, -105.7, 6, 'fig'], [-552.4, -73.5, 6.4, 'fig', -550.4, -74.4],
    [-532.9, -101.2, 3.8, 'leafy'], [-530.4, -93.6, 3.4, 'palm'], [-520.2, -101.6, 2.4, 'lime'], [-534, -88.4, 3, 'leafy'], [-510, -98.4, 2.2, 'jac'], [-509, -78.6, 1.6, 'shrub'], [-536.4, -71.6, 1.9, 'palm'],
    [-584.6, -139.6, 2.2, 'leafy'], [-571.6, -128, 3.2, 'jac'], [-599.6, -150.6, 2.2, 'lime'], [-623.8, -157, 2, 'shrub'],
  ],
  fences: [
    { p: [-619.7, -180.1, -624.2, -181.1], h: 0.8, c: '#f4f1e6', k: 'picket', base: [0.55, '#dba9a4', 'render'] },
    { p: [-624.8, -181.3, -628.9, -182.2], h: 0.9, c: '#3a3634', k: 'bars', base: [0.5, '#8a7065', 'brick'] },
    { p: [-693, -196.6, -697.2, -197.5], h: 1, c: '#a9c0a2', k: 'render', cap: '#dfe6d6' },
    { p: [-697.6, -197.6, -702.2, -198.6], h: 0.75, c: '#efe5c8', k: 'render', cap: '#f7f2e2' },
    { p: [-590, -118.6, -589, -134.8], h: 0.9, c: '#f1efe6', k: 'picket' },
    { p: [-642.6, -154.4, -668.6, -158.2], h: 1.7, c: '#a8978a', k: 'paling' },
  ],
  // The fronts keep to their own walls.
  open: [
    [[-493, -104], [-524, -126], [-547, -141], [-580, -165.6], [-590, -170.6], [-650, -183.6], [-730, -201.6], [-731, -207], [-650, -190], [-588, -176.6], [-578, -171], [-545, -147], [-493, -110.4]],
    [[-543, -146], [-548, -146], [-549.5, -117], [-543.5, -117]], [[-712, -186], [-734, -186], [-737.4, -167.6], [-722, -165]], [[-620, -160], [-634, -160], [-636, -151], [-620, -149]],
  ],
  *build(b) { yield* forecourts(b); },
};

/** What the shops and houses put out in front of themselves. */
function* forecourts(b: Brush) {
  const wall = (p: House['f']) => Frame.wall(p[0], p[1], p[2], p[3], ground((p[0] + p[2]) / 2, (p[1] + p[3]) / 2)), at = (f: Frame, x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };
  const f334 = wall(houses[0].f), f336 = wall(houses[1].f), f354 = wall(houses[4].f), f358 = wall(houses[6].f), f360 = wall(houses[7].f);
  b.signs.add(f334, 2.45, 2.85, 1.62, 3.6, 0.52, 'Chinese Herbal Centre', '#7d3a44', '#f6e6c4');
  { const m = b.chunks.at(-627, -180), z = 1.45; m.poly([f336.at(0.2, 2.35, z + 1.1), f336.at(4.7, 2.35, z + 1.1), f336.at(4.7, 2.95, z), f336.at(0.2, 2.95, z)], '#d8674a', 4); }
  yield;
  // 354: baskets under the awning, chairs beneath them.
  for (const x of [0.6, 1.8, 3, 4]) { const p = at(f354, x, 1.7); spill(b, ...p, 2.05, [0.32, 0.34, 0.32], LEAF, 11, 0.26); }
  for (const [x, z] of [[0.7, 2.9], [3.7, 2.7]]) { const p = at(f354, x, z); pot(b, p[0], ground(...p), p[1], 0.3, LEAF, '#8d6f62'); b.discs.push([...p, 0.35]); }
  yield;
  const m = b.chunks.at(-701, -198);
  for (const x of [1.3, 3.4]) { const p = at(f358, x, 2.1); cafeTable(m, ...p, { top: '#c9a06b', chairs: [0.3, 3.44], tone: '#6d5a4c' }); b.discs.push([...p, 0.5]); }
  for (const x of [0.8, 2.6, 4.2]) { const p = at(f360, x, 2.3); cafeTable(m, ...p, { top: '#ece7da', chairs: [0, 3.14], tone: '#a5463f' }); b.discs.push([...p, 0.5]); }
  b.signs.add(f360, 2.45, 2.72, 1.5, 1.7, 0.4, 'posto', '#4a4d52', '#f4f1e6');
  yield;
  // 362's stools stand out under its awning.
  const s = Frame.wall(-707.4, -199.8, -712, -200.9, 0); for (const x of [0.9, 1.7, 3.1, 3.9]) { const p = at(s, x, 1.1); chair(m, ...p, x, '#e08a4a'); }
  // Doors and windows along the lane, on the back of 366's neighbour.
  bays(b.chunks.at(-717, -165), Frame.wall(-721.8, -165.8, -711, -164.2, ground(-716, -164)), 0.6, 10.2, 0, 'g.dw', { trim: '#f1ede0', door: '#6d7a82', dark: '#9aa4a8' });
}
