import { balcony, bays, chimney, door, hipOver, lean, sash } from '../kit';
import { ground } from '../land';
import { Frame, mixHex } from '../mesher';
import { mark, plan, shop, type Shop } from '../parade';
import { hedge, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { long, shell, sill, wall } from './bits';

/** A point `back` metres behind the lots' common front line. */
const lot = (x: number, back = 0): P2 => [x, -69.5 - 0.1831 * (x - 389.2) - back];
const span = (x0: number, x1: number, back: number): House['f'] => [...lot(x0, back), ...lot(x1, back)];

/** The terrace west of The Avenue. Each sits a step above the last behind two floors of iron lace. */
const terrace = (x0: number, x1: number, no: number, wc: string, rc: string, iron: string, more: Partial<House> = {}): House => ({
  f: span(x0, x1, 1.7), d: 10.5, s: 2, roof: 'gable', rc, rk: 'iron', wall: 'render', wc, trim: '#f3ecdc', door: '#4b4a4c', at: `${no} Darling Street`,
  ver: { d: 1.5, c: mixHex(rc, '#a9b0b2', 0.55), bal: true, lace: true, iron }, par: 0.7, ped: 'arch', dn: 'dw', up: 'ff', dark: '#5a6064', chim: [[0.97, 0.3], [0.97, 0.7]], ...more,
});
const houses: House[] = [
  terrace(389.3, 394, 121, '#e6dabf', '#a9b8c0', '#6b7276', { ped: undefined, chim: [[0.03, 0.4]] }),
  terrace(394, 398.4, 119, '#eadfc3', '#d2bfa3', '#5a6064'),
  terrace(398.4, 402.8, 117, '#e2cdb0', '#a5584a', '#4d5a55'),
  terrace(402.8, 407.1, 115, '#d6d9d6', '#59616b', '#3f464b', { solar: true, ped: 'tri' }),
  terrace(407.1, 411.2, 113, '#ecd9b6', '#a5584a', '#f2ece0'),
  // Their back wings
  ...([[390, 393.6, '#e6dabf'], [394.8, 397.6, '#eadfc3'], [399.4, 402.2, '#e2cdb0'], [403.6, 406.5, '#d6d9d6'], [407.8, 410.6, '#ecd9b6']] as const).map(([a, e, wc]): House => ({ f: span(a - 2.2, e - 2.2, 12.2), d: 8, s: 1, roof: 'skillion', rc: '#c9ccc8', rk: 'iron', wall: 'render', wc, plain: true })),
  // East of The Avenue: 109 is a corner shop-house (below), then three narrow terraces under white iron
  { f: span(440.9, 445.3, 1.8), d: 11, s: 2, roof: 'hipF', rc: '#eceae2', rk: 'iron', wall: 'render', wc: '#e8dcc8', trim: '#f6f0e2', door: '#4c5d62', at: '107 Darling Street', ver: { d: 1.5, c: '#d3d6d2', bal: true, lace: true, iron: '#f1ece0' }, dn: 'wd', up: 'ff', dark: '#6a7174', solar: true },
  { f: span(445.3, 449.9, 1.8), d: 11, s: 2, roof: 'hipF', rc: '#eceae2', rk: 'iron', wall: 'render', wc: '#dcdcd4', trim: '#f6f0e2', door: '#7a3f3c', at: '105 Darling Street', ver: { d: 1.5, c: '#d3d6d2', bal: true, lace: true, iron: '#59636a' }, dn: 'dw', up: 'ff', dark: '#6a7174' },
  { f: span(449.9, 454, 1.8), d: 11, s: 2, roof: 'hipF', rc: '#8f9698', rk: 'iron', wall: 'render', wc: '#cfc6b6', trim: '#eee6d6', door: '#4a4d50', at: '103 Darling Street', ver: { d: 1.5, c: '#a9afae', bal: true, lace: true, iron: '#5e6468' }, dn: 'dw', up: 'ww', chim: [[0.95, 0.3]] },
  { f: span(438.6, 446.6, 13.4), d: 7, s: 1, roof: 'skillion', rc: '#dfe0dc', rk: 'iron', wall: 'render', wc: '#e2d9c8', plain: true },
  { f: span(447.4, 453, 13.4), d: 9, s: 1, roof: 'gableF', rc: '#b8604e', rk: 'iron', wall: 'render', wc: '#d9cdb8', plain: true },
  // 97 and 99: garages on a shared brick forecourt, the big slate-dark pair behind them
  { f: [461.4, -87.9, 466.9, -88.9], d: 6, s: 1, roof: 'hip', rc: '#4b5057', rk: 'tile', wall: 'render', wc: '#e6dbc2', trim: '#f1e8d3', eave: 2.7, dn: 'r', dark: '#96724a', plain: true, pitch: 0.62 },
  { f: [470.7, -93, 476.3, -94], d: 6.4, s: 1, roof: 'hip', rc: '#4b5057', rk: 'tile', wall: 'render', wc: '#e6dbc2', trim: '#f1e8d3', eave: 2.7, dn: 'r', dark: '#96724a', plain: true, pitch: 0.62 },
  { f: [458.8, -95.6, 465.8, -99.4], d: 15, s: 2, roof: 'gable', rc: '#454a52', rk: 'slate', wall: 'render', wc: '#ddd0b4', trim: '#f3ead6', door: '#5b4436', at: '99 Darling Street', dorm: 2, dn: 'wdw', up: 'ww', ver: { d: 1.5, c: '#5d636a', bal: true, lace: true, iron: '#5a6064' }, chim: [[0.02, 0.5]] },
  { f: [465.8, -99.4, 472.8, -103.2], d: 15, s: 2, roof: 'gable', rc: '#454a52', rk: 'slate', wall: 'render', wc: '#ddd0b4', trim: '#f3ead6', door: '#5b4436', at: '97 Darling Street', dorm: 2, dn: 'wdw', up: 'ww', ver: { d: 1.5, c: '#5d636a', bal: true, lace: true, iron: '#5a6064' }, chim: [[0.98, 0.5]] },
  // 87: a court of orange-tiled villas at the corner of Stack Street
  { f: [486.6, -91, 495, -92.6], d: 8.4, s: 2, roof: 'hip', rc: '#cb7c50', rk: 'tile', wall: 'render', wc: '#e8d6b4', trim: '#f5ecd8', door: '#54645e', at: '87 Darling Street', dn: 'WdW', up: 'www' },
  { f: [478.6, -91.6, 484.6, -93.6], d: 7.6, s: 1, roof: 'gable', rc: '#c4754c', rk: 'tile', wall: 'render', wc: '#e8d6b4', trim: '#f5ecd8', dn: 'gg', dark: '#8d7a62', plain: true },
  { f: [473.6, -99.8, 486, -103.6], d: 8, s: 2, roof: 'hip', rc: '#cb7c50', rk: 'tile', wall: 'render', wc: '#e2cda8', trim: '#f5ecd8', door: '#54645e', n: 4 },
  { f: [469.6, -108.4, 477, -111], d: 8, s: 2, roof: 'hip', rc: '#c97a4e', rk: 'tile', wall: 'render', wc: '#e8d6b4', trim: '#f5ecd8', n: 3, plain: true },
  { f: [483.6, -106, 490, -108.6], d: 13, s: 2, roof: 'hip', rc: '#cb7c50', rk: 'tile', wall: 'render', wc: '#e2cda8', trim: '#f5ecd8', n: 2, plain: true },
  // Stack Street, from behind
  { f: [446.6, -115.6, 455.2, -118.8], d: 14, s: 2, roof: 'hip', rc: '#d08250', rk: 'tile', wall: 'render', wc: '#e6d5b5', trim: '#f3ead6', plain: true },
  { f: [456.6, -119.6, 466.4, -123], d: 12, s: 2, roof: 'hip', rc: '#7b6c64', rk: 'tile', wall: 'render', wc: '#ddd3c0', trim: '#f3ead6', plain: true },
  // The Avenue, west side then east
  { f: [404, -99.2, 401, -106.2], d: 15, s: 2, roof: 'gable', rc: '#eceae2', rk: 'iron', wall: 'render', wc: '#e6e2d6', trim: '#f6f1e4', door: '#4c5c5a', at: '2 The Avenue', dn: 'wdw', up: 'www', par: 0.5 },
  { f: [401, -106.2, 398, -113.6], d: 10, s: 2, roof: 'gable', rc: '#5a5c62', rk: 'slate', wall: 'brick', wc: '#a8644e', trim: '#efe6d4', door: '#37514a', at: '4 The Avenue', dn: 'wdw', up: 'fff', ver: { d: 1.5, c: '#9aa3a4', bal: true, lace: true, iron: '#f0eadc' }, chim: [[0.96, 0.4]] },
  { f: [397.8, -114, 394.8, -121], d: 9, s: 2, roof: 'gable', rc: '#a5503f', rk: 'iron', wall: 'render', wc: '#dfcdb0', trim: '#f3ead8', door: '#5a3a35', at: '6 The Avenue', dn: 'wdw', up: 'fff', ver: { d: 1.5, c: '#b1a294', bal: true, lace: true, iron: '#5a6064' } },
  { f: [393.4, -123.6, 388.6, -134], d: 14, s: 2, roof: 'hip', rc: '#b25f45', rk: 'tile', wall: 'brick', wc: '#a8664f', trim: '#efe6d4', door: '#3c4c48', at: '8–10 The Avenue', n: 4 },
  { f: [385.6, -103.6, 392, -101], d: 9, s: 1, roof: 'skillion', rc: '#c1c6c4', rk: 'iron', wall: 'render', wc: '#e2dccd', plain: true },
  { f: [425.4, -106.2, 427.2, -102], d: 13, s: 2, roof: 'gable', rc: '#8a4f42', rk: 'iron', wall: 'render', wc: '#e6cdb2', trim: '#f3ead8', door: '#3e4f4a', at: '1 The Avenue', dn: 'wd', up: 'ff', dark: '#4f625c', ver: { d: 1.6, c: '#5b6663', bal: true, lace: true, iron: '#445852' }, par: 0.6 },
  { f: [423, -112, 425.4, -106.2], d: 13, s: 2, roof: 'gable', rc: '#77787a', rk: 'iron', wall: 'render', wc: '#d8d2c4', trim: '#f3ead8', door: '#6b3f3c', at: '3 The Avenue', dn: 'wdw', up: 'fff', ver: { d: 1.6, c: '#8d9593', bal: true, lace: true, iron: '#f0eadc' }, par: 0.6 },
  { f: [419, -122.4, 422.2, -114.2], d: 12, s: 2, roof: 'flat', rc: '#e8e6de', rk: 'flat', wall: 'render', wc: '#eae6da', trim: '#f6f1e6', door: '#4a5358', at: '5–7 The Avenue', modern: true },
  { f: [416.4, -129.4, 418.4, -124], d: 16, s: 1, roof: 'skillion', rc: '#bfc3c1', rk: 'iron', wall: 'brick', wc: '#a96e58', at: '9 The Avenue', n: 2 },
];

// ── The corners of The Avenue ───────────────────────────────────────────────
/** White, with heavy mouldings along the parapet and round the side. */
const S111: Shop = {
  at: '111 Darling Street', p: [lot(411.3, 1.5), lot(415.6, 1.3), [410, -91.6], [405.6, -90.8]], h: 6.7, wc: '#ebe8e3', trim: '#dad6d6', rc: '#6a7078', rk: 'iron', bands: [[3.35], [5.95, 0.08]], heads: 'arch',
  par: { h: 0.75, c: '#ebe8e3', ped: 'tri', tops: 'pier' }, fronts: [], right: ['w.w.w', 'w.w.w', 1.2, 15.4], chim: [[0.06, 5], [0.06, 10]],
};
/** Biscuit pink; its corner is cut to the angle of the street. */
const S109: Shop = {
  at: '109 Darling Street', p: [lot(436.3, 0.2), lot(440.8, 0.2), [435, -92.9], [430.6, -92]], h: 6.5, wc: '#e0c5ad', trim: '#d2b299', roof: 'hip', rk: 'slate', rc: '#565a60', pitch: 0.6, up: { code: 'ww', y: 3.7, high: 1.8, trim: '#4c5a55' }, heads: 'flat',
  bands: [[3.3, 0.2], [6.1, 0.12]], quoins: '#d2b299', fronts: [{ from: 0.06, to: 0.94, c: '#4c5a55', kind: 'sash', code: 'dw', goods: ['pots', 'mat'] }], chim: [[0.9, 8]],
};
function corners(b: Brush) {
  {
    const { f, w, m, r } = shop(b, S111), IRON = '#8c9494';
    bays(m, f, 0.2, w - 0.2, 0, 'dw', { trim: '#f6f2ea', door: '#4c5a62' }); bays(m, f, 0.2, w - 0.2, 3.45, 'ff', { trim: '#f6f2ea', door: '#4c5a62', dark: '#6b7477' });
    balcony(m, f, [[0, 0], [w, 0]], { d: 1.35, y: 3.4, iron: IRON, edge: '#dcd9d2', foot: -0.6, lace: true, every: 2.2, roof: { c: '#a3b3a8', kind: M.IRON, y: 6.3, drop: 0.5 } });
    door(m, r, 5.4, 0, 0, '#454c52', '#f6f2ea'); lean(m, r, 4.6, 6.2, 3.1, 0.8, 0.35, '#7c8488', '#dcd9d2');
    m.box(r, 0, -2.6, 0, 16.6, 0.35, 0.08, '#cfcbc8', M.RENDER, 'bd');
  }
  {
    const { m, l, f, w } = shop(b, S109), len = 15.2, k = '#4c5a55';
    for (const [y, out] of [[3.3, 0.2], [6.1, 0.12]]) m.box(l, 0, y, 0, len, y + 0.17, out, '#d2b299', M.PLAIN, 'b');
    m.box(l, 0, -2.6, 0, len, 0.6, 0.12, '#d2b299', M.RENDER, 'bd');
    for (const [x0, x1] of [[0.02, 0.62], [2, w - 0.02]]) m.box(f, x0, 0.55, 0, x1, 0.67, 0.12, '#d2b299', M.PLAIN, 'b');
    for (const x of [2.4, 6.2, 9.8, 13.2]) { sash(m, l, x, 4.25, 1.05, 1.75, 0, k, { panes: 1, sill: '#d2b299', hood: true }); if (x !== 6.2) sash(m, l, x, 0.95, 1.05, 1.85, 0, k, { sill: '#d2b299', hood: true }); }
  }
}

/** 101: white timber on two floors, a frieze of iron, orange tiles. */
function white(b: Brush) {
  const p: P2[] = [lot(454.7, 3.5), lot(462, 3.5), [457.6, -101.4], [450.4, -100]], y = sill(p[0], p[1]) + 0.35, m = b.chunks.at(456, -92), f = wall(p[0], p[1], y), w = long(p[0], p[1]), W = '#f5f2e9';
  shell(m, p, y, 6.5, '#ebe8de', M.RENDER); hipOver(m, new Frame(0, 0, 0, 1, 0), p, y + 6.5, 0.58, 0.35, '#d27c49', M.TILE, W);
  bays(m, f, 0.2, w - 0.2, 0, 'WdW', { trim: W, door: '#4d5a5e' }); bays(m, f, 0.2, w - 0.2, 3.35, 'fff', { trim: W, door: '#565d60', dark: '#666e70' });
  balcony(m, f, [[0, 0], [w, 0]], { d: 1.9, y: 3.35, iron: W, rail: M.BARS, railc: W, edge: W, fascia: 0.3, foot: -0.8, lace: true, every: 2.4, high: 0.95, roof: { c: '#c9ceca', kind: M.IRON, y: 6.45, drop: 0.5 } });
  m.box(f, 0.02, -2, 0, w - 0.02, -0.02, 1.85, '#d9d0bd', M.STONE, 'bd');
  const l = wall(p[3], p[0], y), r = wall(p[1], p[2], y);
  for (const x of [3, 7, 10.6]) for (const h of [0.9, 4.1]) sash(m, r, x, h, 0.95, 1.6, 0, W, { panes: 2 });
  for (const x of [6, 10]) sash(m, l, x, 4.1, 0.9, 1.5, 0, W, { panes: 2 });
  chimney(m, f, 0.5, -3.4, 6, 9.6, '#d8c6ae', M.RENDER);
  b.solids.push({ p, top: y + 6.5 });
}

/** The wall of 99: cream render, iron spears, and square piers either side of the drive. */
function gate(b: Brush) {
  const { chunks, signs, solids } = b, m = chunks.at(467, -84), CREAM = '#e9dfc8';
  const pier = (x: number, z: number, h: number, w: number, no?: string) => {
    const y = ground(x, z), f = new Frame(x, y, z, 0.984, -0.18);
    m.box(f, -w, -0.4, -w, w, h, w, CREAM, M.RENDER, 'd'); m.box(f, -w - 0.07, h, -w - 0.07, w + 0.07, h + 0.12, w + 0.07, '#f3ebd9', M.PLAIN);
    if (no) signs.add(f, 0, h * 0.7, w + 0.02, 0.42, 0.28, no, CREAM, '#6b6257', true);
    solids.push({ p: [[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]], top: y + h });
  };
  for (const [x, h, w, no] of [[463.4, 1.55, 0.22], [470.5, 2.05, 0.36, '99'], [478.6, 1.7, 0.26]] as [number, number, number, string?][]) pier(x, lot(x, 0.35)[1], h, w, no);
  // Curled brackets under the coping of the end pier, and lilies along the foot of the wall
  for (const x of [464.6, 466.4, 468.6]) spill(b, x, lot(x, 0.9)[1], 1, [0.7, 0.55, 0.5], ['#7f9c5c', '#93ab62', '#6c8a55'], 26, 0.4);
}

export const NORTH: Part = {
  houses,
  open: [
    [[410.8, -71.6], [417, -72.6], [417.4, -76], [411.6, -90.6], [409.4, -89.4], [415.2, -75.4], [410.8, -74.8]],
    [[435.2, -75], [441, -76.6], [441, -79.8], [436.6, -79], [431.2, -91.4], [429.2, -90.4], [435.2, -77.4]],
    [[470.8, -82], [495, -88], [494.6, -93], [478, -90.6], [471, -92]],
  ],
  fences: [
    { p: [...lot(463.6, 0.35), ...lot(470.2, 0.35)], h: 0.72, c: '#4a4d50', k: 'bars', base: [0.85, '#e9dfc8', 'render'] },
    { p: [...lot(454.6, 0.2), ...lot(463.1, 0.2)], h: 1.35, c: '#4d5256', k: 'paling' },
    { p: [...lot(441, 0.1), ...lot(454.4, 0.1)], h: 0.8, c: '#5a6266', k: 'bars', base: [0.35, '#d8ccb4', 'render'] },
    { p: [430.2, -92.6, 426.2, -101.6], h: 1.7, c: '#d9c2ab', k: 'render', cap: '#c9ad95' },
    { p: [409.8, -92, 405.9, -98.2], h: 1.8, c: '#e2dfd8', k: 'render' },
  ],
  plans: [plan(S111), plan(S109), { p: [lot(454.7, 3.5), lot(462, 3.5), [457.6, -101.4], [450.4, -100]], c: '#d27c49' }],
  marks: [mark(S111), mark(S109), { x: 458.4, z: -85.6, at: '101 Darling Street' }],
  *build(b) {
    corners(b); yield; white(b); yield; gate(b); yield;
    for (const [x0, x1, h] of [[455, 462.6, 1.2], [485.9, 494.6, 1.1]]) { hedge(b, ...lot(x0, 0.9), ...lot(x1, 0.9), h); yield; }
    spill(b, 456.4, lot(456.4, 0.6)[1], 1.5, [1.3, 0.6, 0.5], ['#8a9a6a', '#7b8d5e', '#a3ad78'], 34, 0.4);
  },
};
