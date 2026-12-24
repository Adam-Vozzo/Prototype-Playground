import { balcony, bays, chimney, hipOver, lean, sash } from '../kit';
import { ground } from '../land';
import { Frame, hex, type V3 } from '../mesher';
import { hedge, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { long, shell, sill, wall } from './bits';

/** A point `back` metres behind the lots' common front line. */
const lot = (x: number, back = 0): P2 => [x, -52.5 - 0.1845 * (x - 387.2) + back];

const houses: House[] = [
  // 136: a slate-roofed cottage with white lace; 134: brown brick under steep pale iron, garages at its east end
  { f: [388.5, -49.6, 379.7, -48], d: 10.4, s: 1, roof: 'hip', rc: '#5f5c5e', rk: 'slate', wall: 'render', wc: '#e8dabb', trim: '#f5efe0', door: '#5b3f38', at: '136 Darling Street', ver: { d: 1.8, c: '#a9b8b2', lace: true }, dn: 'WdW', chim: [[0.12, 0.35], [0.7, 0.5]] },
  { f: [390.3, -39.4, 381.6, -37.8], d: 9, s: 1, roof: 'skillion', rc: '#e2e2dc', rk: 'iron', wall: 'render', wc: '#e2d6bc', plain: true },
  { f: [397.2, -52, 389.6, -50.6], d: 9.4, s: 1, roof: 'gable', rc: '#b3c4d0', rk: 'iron', wall: 'brick', wc: '#8d6a58', trim: '#e9e6dc', door: '#7c4d33', at: '134 Darling Street', eave: 3.5, pitch: 0.95, dorm: 1, big: true, ver: { d: 1.4, c: '#a9bccb', flat: true }, dn: 'rrw', dark: '#96603e' },
  { f: [399, -42.4, 391.6, -41], d: 8, s: 2, roof: 'gableF', rc: '#b3c4d0', rk: 'iron', wall: 'brick', wc: '#8d6a58', plain: true },
  // 132: the yellow pair, its east half stepping forward under a gable
  { f: [408.2, -52.7, 404.3, -52], d: 12, s: 2, roof: 'gableF', rc: '#8d9294', rk: 'iron', wall: 'render', wc: '#ecd195', trim: '#f6efdc', door: '#5c6a5e', at: '132A Darling Street', dn: 'dw', up: 'w', pitch: 0.75 },
  { f: [404.3, -50, 400.8, -49.4], d: 10, s: 2, roof: 'skillion', rc: '#8d9294', rk: 'iron', wall: 'render', wc: '#ecd195', trim: '#f6efdc', door: '#5c6a5e', at: '132B Darling Street', dn: 'wd', up: 'w' },
  // 130 is hardly to be seen under its figs
  { f: [424.2, -50.8, 411.8, -48.5], d: 8.6, s: 1, roof: 'hip', rc: '#8fb19c', rk: 'iron', wall: 'board', wc: '#e4decb', trim: '#f4eedd', door: '#4f6a5c', at: '130 Darling Street', dn: 'wWdWw', gab: [{ at: 0.4, w: 4, out: 1.63 }], ver: { d: 1.6, c: '#a3c0ad' } },
  { f: [419.4, -25.2, 409.4, -22.4], d: 9, s: 1, roof: 'hip', rc: '#b87a58', rk: 'tile', wall: 'brick', wc: '#a8705a', at: '2 Broadside Street', plain: true },
  { f: [398, -26.4, 388.8, -24.6], d: 11, s: 2, roof: 'flat', rc: '#a9adb4', rk: 'flat', wall: 'render', wc: '#dcdad4', plain: true },
  { f: [439.6, -49.4, 433.2, -48.2], d: 11, s: 1, roof: 'gableF', rc: '#6d655f', rk: 'tile', wall: 'board', wc: '#dfd7c4', plain: true },
  { f: [433, -48.4, 429.8, -47.8], d: 5, s: 1, roof: 'skillion', rc: '#7b9bbb', rk: 'iron', wall: 'board', wc: '#dfd7c4', plain: true },
  // 114 to 108: bungalows behind leaded glass
  { f: [449.3, -57.8, 441.6, -56.4], d: 8, s: 1, roof: 'hip', rc: '#8f6656', rk: 'tile', wall: 'brick', wc: '#93705f', trim: '#f4f0e6', door: '#4c5a58', at: '114 Darling Street', gab: [{ at: 0.3, w: 3.6, out: 1, c: '#e6e2d6', tudor: '#6b5a50', dn: 'W' }], dn: '..dW' },
  { f: [449.8, -49.6, 442.6, -48.4], d: 7, s: 1, roof: 'flat', rc: '#eceae3', rk: 'flat', wall: 'render', wc: '#e9e5da', plain: true },
  { f: [459.2, -61.2, 451.8, -59.8], d: 9, s: 1, roof: 'hip', rc: '#bd7858', rk: 'tile', wall: 'brick', wc: '#9c6a55', trim: '#f2ebdb', door: '#4d4a44', at: '112 Darling Street', dn: 'WdW', chim: [[0.9, 0.5]] },
  { f: [460.6, -51.6, 453.4, -50.2], d: 9.6, s: 2, roof: 'skillion', rc: '#5f75a0', rk: 'iron', wall: 'board', wc: '#d6d9d6', plain: true },
  { f: [469, -63, 460.4, -61.4], d: 14, s: 1, roof: 'gable', rc: '#d5dadb', rk: 'iron', wall: 'board', wc: '#a9bac6', trim: '#f6f3ea', door: '#4f6070', at: '110 Darling Street', dn: 'WdW', solar: true, gab: [{ at: 0.4, w: 3.8, out: 0.9, c: '#a9bac6', dn: 'W' }] },
  { f: [470.8, -48.8, 463.6, -47.4], d: 8, s: 1, roof: 'flat', rc: '#eceae3', rk: 'flat', wall: 'render', wc: '#ebe8de', plain: true },
  { f: [477.4, -64.4, 469.6, -63], d: 12, s: 1, roof: 'hip', rc: '#4d525a', rk: 'tile', wall: 'board', wc: '#b6c3cb', trim: '#f6f3ea', door: '#54687a', at: '108 Darling Street', dn: 'WdW', ver: { d: 1.4, c: '#8f999f' } },
  { f: [479.4, -52.4, 471.4, -51], d: 12, s: 2, roof: 'flat', rc: '#eceae3', rk: 'flat', wall: 'render', wc: '#e9e6dc', plain: true },
  { f: [486, -59.8, 479.6, -58.6], d: 18, s: 2, roof: 'gableF', rc: '#9f5049', rk: 'iron', wall: 'board', wc: '#9da6ad', trim: '#eceae2', plain: true },
  // 104 and 102: long and narrow under orange tiles
  { f: [490.8, -66.4, 485, -65.3], d: 13.6, s: 2, roof: 'gable', rc: '#bd7853', rk: 'tile', wall: 'render', wc: '#767a80', trim: '#dcdad4', door: '#3f4246', at: '104 Darling Street', dn: 'rd', up: 'ww', dark: '#5d6166' },
  { f: [492.4, -52.6, 486.8, -51.6], d: 8, s: 1, roof: 'flat', rc: '#d6d2c4', rk: 'flat', wall: 'render', wc: '#dcd3c0', plain: true },
  { f: [497.9, -68, 492.2, -67], d: 21, s: 2, roof: 'gableF', rc: '#cd7f52', rk: 'tile', wall: 'render', wc: '#ead9b8', trim: '#f6efdf', door: '#5b6a5a', at: '102 Darling Street', dn: 'dW', up: 'w', pitch: 0.7 },
  // 100: two low cottages under pale hips, corner of Ternen Street
  { f: [517.2, -73.2, 509, -71.7], d: 7.6, s: 1, roof: 'hip', rc: '#c3cacb', rk: 'iron', wall: 'render', wc: '#efeadd', trim: '#f8f4ea', door: '#4b5d61', at: '100 Darling Street', dn: 'WdW', ver: { d: 1.5, c: '#d5dadb' } },
  { f: [508.6, -70.4, 503.5, -69.5], d: 6, s: 1, roof: 'hip', rc: '#c3cacb', rk: 'iron', wall: 'render', wc: '#efeadd', trim: '#f8f4ea', dn: 'ww', door: '#4b5d61', at: '1 Ternen Street' },
  { f: [518, -64.4, 504.6, -62], d: 7, s: 1, roof: 'hip', rc: '#b6bec1', rk: 'iron', wall: 'render', wc: '#e8e2d3', plain: true },
  { f: [519, -56.6, 506, -54.2], d: 8, s: 1, roof: 'gable', rc: '#aeb8bd', rk: 'iron', wall: 'render', wc: '#e8e2d3', plain: true },
  { f: [540, -65.2, 521.4, -61.8], d: 6, s: 1, roof: 'skillion', rc: '#a5afb5', rk: 'iron', wall: 'render', wc: '#e6e2d8', plain: true, solar: true },
];

/** 106: a grey weatherboard garage with lamps either side of its door, and the house tucked in behind. */
function garage(b: Brush) {
  const p: P2[] = [[484.3, -65.5], [478.6, -64.4], [479.7, -58.7], [485.4, -59.7]], y = sill(p[0], p[1]) + 0.1, m = b.chunks.at(481, -62), f = wall(p[0], p[1], y), w = long(p[0], p[1]), GREY = '#8f9aa3', W = '#f3f1ea', H = 2.9;
  shell(m, p, y, H, GREY, M.BOARD);
  // A gable to the street, its ridge running back
  const at = (x: number, h: number, z: number): V3 => f.at(x, h, z), mid = w * 0.46, top = H + mid * 0.62, D = 7.4;
  m.poly([at(0, H, 0), at(w, H, 0), at(w - 0.1, H, 0), at(mid, top, 0)], GREY, M.BOARD);
  for (const [x0, x1] of [[-0.35, mid], [mid, w + 0.35]]) {
    const y0 = x0 < 0 ? H - 0.22 : top, y1 = x0 < 0 ? top : H - 0.18;
    m.poly([at(x0, y0, 0.4), at(x1, y1, 0.4), at(x1, y1, -D), at(x0, y0, -D)], '#565c64', M.TILE);
    m.rod(at(x0, y0 - 0.06, 0.38), at(x1, y1 - 0.06, 0.38), 0.12, 0.12, W, 4); m.rod(at(x0, y0 - 0.5, 0.05), at(x1, y1 - 0.5, 0.05), 0.05, 0.05, W, 4);
  }
  m.box(f, 0, H - 0.12, 0, w, H + 0.02, 0.07, W, M.PLAIN, 'b');
  m.box(f, 1, 0, 0, 4.1, 2.45, 0.09, W, M.PLAIN, 'bd'); m.box(f, 1.14, 0.02, 0.05, 3.96, 2.3, 0.11, '#dfe2e2', M.BOARD, 'bd');
  for (const x of [0.62, 4.5]) { m.box(f, x - 0.1, 1.85, 0, x + 0.1, 2.25, 0.2, '#5a5f64'); m.blob(f.at(x, 2.02, 0.24), [0.07, 0.12, 0.05], '#f3e5b4', 1, 0, 5); }
  m.box(f, w - 0.9, 0, 0, w - 0.1, 2.1, 0.06, W, M.BOARD, 'bd');
  b.solids.push({ p, top: y + H });
  // Cycads and agapanthus either side of the drive
  for (const [x, back, s] of [[484.9, 1.4, 0.7], [485, 3, 0.8], [477.4, 1.6, 0.7], [477, 3.4, 0.9]]) { const [px, pz] = lot(x, back); b.leaves.clump([px, ground(px, pz) + 0.5 * s, pz], [s, s * 0.7, s], 26, 0.5, ['#6c8a55', '#86a05a', '#9db06c'].map(hex), b.rand, 0.5); }
}

/** 122: a long low cottage under brown shingles, chimney of stone, verandah posts in white, above a bank of rubble. */
function cottage(b: Brush) {
  const p: P2[] = [[438.6, -57.4], [429.8, -55.8], [431.1, -48.4], [440, -50]], y = sill(p[0], p[1]) + 0.35, m = b.chunks.at(434, -54), f = wall(p[0], p[1], y), w = long(p[0], p[1]), W = '#efeadc', c = '#85665a';
  shell(m, p, y, 2.9, '#e4dcc8', M.STONE);
  const D = 7.4, up = 5.55;
  for (const [z0, h0, z1, h1] of [[1.95, 2.32, -D / 2, up], [-D - 0.4, 2.65, -D / 2, up]]) { const q = [f.at(-0.35, h0, z0), f.at(w + 0.35, h0, z0), f.at(w + 0.35, h1, z1), f.at(-0.35, h1, z1)]; m.poly(z0 > 0 ? q : q.reverse(), c, M.TILE); }
  m.rod(f.at(-0.35, up + 0.03, -D / 2), f.at(w + 0.35, up + 0.03, -D / 2), 0.1, 0.1, '#a08274', 5);
  m.poly([f.at(0, 2.9, -D), f.at(0, 2.9, 0), f.at(0, up - 0.08, -D / 2)], '#e4dcc8', M.STONE); m.poly([f.at(w, 2.9, 0), f.at(w, 2.9, -D), f.at(w, up - 0.08, -D / 2)], '#e4dcc8', M.STONE);
  m.box(f, 0, -2, 0, w, -0.02, 1.8, '#bfae92', M.STONE, 'bd'); m.box(f, -0.3, 2.14, 1.72, w + 0.3, 2.34, 1.86, W);
  for (let k = 0; k <= 4; k++) { const x = 0.1 + ((w - 0.2) * k) / 4; m.box(f, x - 0.06, 0, 1.68, x + 0.06, 2.16, 1.8, W, M.PLAIN, 'td'); }
  bays(m, f, 0.2, w - 0.2, -0.15, 'wWdw', { trim: W, door: '#5b4a40', high: 1.55 });
  m.box(f, -0.55, -2, -D / 2 - 0.55, 0.05, 6.6, -D / 2 + 0.55, '#c9b594', M.STONE, 'd'); m.box(f, -0.62, 6.6, -D / 2 - 0.62, 0.12, 6.78, -D / 2 + 0.62, '#ddcdb0', M.RENDER);
  const st = (x: number, z: number): P2 => { const [u, , t] = f.at(x, 0, z); return [u, t]; };
  b.solids.push({ p, top: y + 2.9 }, { p: [st(-0.55, -D / 2 + 0.55), st(0.1, -D / 2 + 0.55), st(0.1, -D / 2 - 0.55), st(-0.55, -D / 2 - 0.55)], top: y + 6.6 });
}

/** 96 and 98: a tall white pair under one slate hip, two floors of verandah looking over a hedge. */
function* tall(b: Brush) {
  const p: P2[] = [[539.2, -76.3], [519.8, -72.7], [521.9, -61.4], [541.3, -65]], y = sill(p[0], p[1]) + 0.4, m = b.chunks.at(530, -70), f = wall(p[0], p[1], y), w = long(p[0], p[1]), W = '#f1eee4', IRON = '#5c6468';
  shell(m, p, y, 6.9, W, M.RENDER, -4); hipOver(m, new Frame(0, 0, 0, 1, 0), p, y + 6.9, 0.62, 0.45, '#625c5c', M.SLATE, '#f6f2e8');
  m.box(f, 0, 6.5, 0, w, 6.7, 0.12, '#dcd6c8', M.PLAIN, 'b'); yield;
  for (const x of [0, w / 2]) { bays(m, f, x + 0.3, x + w / 2 - 0.3, 0, x ? 'WWd' : 'dWW', { trim: W, door: '#4a5a62' }); bays(m, f, x + 0.3, x + w / 2 - 0.3, 3.55, 'fff', { trim: W, door: '#565d60', dark: '#666f72' }); }
  m.box(f, w / 2 - 0.13, -0.02, 0, w / 2 + 0.13, 6.4, 2.03, W, M.RENDER, 'bd'); m.box(f, 0, -2, 0, w, -0.02, 2.05, '#cbb893', M.STONE, 'bd');
  balcony(m, f, [[0, 0], [w, 0]], { d: 2.1, y: 3.55, iron: IRON, edge: '#dad7cd', fascia: 0.3, foot: -0.2, lace: true, every: 3.2, roof: { c: '#d3d7d5', kind: M.IRON, y: 6.75, drop: 0.55 } }); yield;
  const r = wall(p[1], p[2], y), l = wall(p[3], p[0], y);
  for (const [x, h] of [[2.6, 4.3], [7.6, 4.3], [5.2, 1.1]]) { sash(m, r, x, h, 0.85, 1.6, 0, '#dfd9cb', { panes: 2, hood: true }); if (h > 4) sash(m, l, x, h, 0.85, 1.6, 0, '#dfd9cb', { panes: 2, hood: true }); }
  for (const [x, z] of [[0.6, -6], [w / 2 - 0.4, -3], [w / 2 + 0.6, -8], [w - 0.6, -6]]) chimney(m, f, x, z, 6.6, 11.2, '#d9c3a0', M.STONE);
  const v = (x: number, z: number): P2 => { const [u, , t] = f.at(x, 0, z); return [u, t]; };
  b.solids.push({ p, top: y + 6.9 }, { p: [v(0, 2.1), v(w, 2.1), v(w, -0.1), v(0, -0.1)], top: y });
}

/** The white pergola over the parking in front of 132. */
function pergola({ chunks }: Brush) {
  const a = lot(407, 0.4), e = lot(402.8, 0.4), y = sill(a, e), f = wall(a, e, y), m = chunks.at(...a), w = long(a, e), W = '#f4efdf';
  for (const x of [0.08, w - 0.08]) for (const z of [0, -3.2]) m.box(f, x - 0.06, -0.4, z - 0.06, x + 0.06, 2.4, z + 0.06, W, M.PLAIN, 'td');
  for (const z of [0, -3.2]) m.box(f, -0.35, 2.4, z - 0.05, w + 0.35, 2.58, z + 0.05, W);
  for (let k = 0; k <= 7; k++) m.box(f, (w * k) / 7 - 0.03, 2.58, -3.6, (w * k) / 7 + 0.03, 2.7, 0.4, W);
}

export const SOUTH: Part = {
  houses,
  plans: [
    { p: [[484.3, -65.5], [478.6, -64.4], [479.7, -58.7], [485.4, -59.7]], c: '#565c64' }, { p: [[438.6, -57.4], [429.8, -55.8], [431.1, -48.4], [440, -50]], c: '#85665a' },
    { p: [[539.2, -76.3], [519.8, -72.7], [521.9, -61.4], [541.3, -65]], c: '#625c5c' },
  ],
  // Drives, and the parking in front of 132 and 102
  open: [
    [[392.4, -56], [408, -58.6], [407.6, -52.8], [403, -50], [397.4, -51.4], [392.4, -51.4]],
    [[478.2, -72], [484.2, -73], [484.6, -66], [478.6, -64.6]],
    [[491, -74], [497.6, -75.4], [498.4, -68], [491.8, -67]],
    [[536.6, -82], [538.4, -82.4], [538.6, -76.6], [536.8, -76.4]],
  ],
  fences: [
    { p: [387.4, -52.6, 392.2, -53.5], h: 1.05, c: '#3f4347', k: 'bars', base: [0.3, '#cbb896', 'stone'] },
    { p: [387, -52.4, 375.6, -50.3], h: 1.05, c: '#3f4347', k: 'bars', base: [0.3, '#cbb896', 'stone'] },
    { p: [...lot(440, 0.1), ...lot(424, 0.1)], h: 0.95, c: '#f1eee3', k: 'picket', base: [0.7, '#c0ad8d', 'stone'] },
    { p: [...lot(459, 0.1), ...lot(441, 0.1)], h: 0.75, c: '#b3a288', k: 'stone', cap: '#d4c6aa' },
    { p: [...lot(477.6, 0.1), ...lot(460.4, 0.1)], h: 1, c: '#f3f0e6', k: 'picket' },
    { p: [484.3, -70.4, 484.7, -67.2], h: 0.95, c: '#f3f0e6', k: 'picket' },
    { p: [...lot(490.2, 0.1), ...lot(485.2, 0.1)], h: 1.55, c: '#575c61', k: 'paling' },
    { p: [...lot(514.6, 0.1), ...lot(502.6, 0.2)], h: 0.95, c: '#efebdf', k: 'render', cap: '#dcd5c4' },
    { p: [...lot(536.2, 0.1), ...lot(515.4, 0.1)], h: 1.35, c: '#dfe1de', k: 'board', cap: '#f2f0e8' },
    { p: [...lot(592.4, 0.3), ...lot(570, 0.3)], h: 0.75, c: '#c7ad86', k: 'stone', cap: '#dccaa6' },
  ],
  marks: [{ x: 434, z: -58, at: '122 Darling Street' }, { x: 481.4, z: -66, at: '106 Darling Street' }, { x: 534.6, z: -76.4, at: '96 Darling Street' }, { x: 524.4, z: -74.6, at: '98 Darling Street' }],
  *build(b) {
    garage(b); yield; cottage(b); yield; yield* tall(b); yield; pergola(b);
    // Hedges over the walls, and the one that hides 96 and 98
    for (const [x1, x0, back, h, fl] of [[458.6, 441.4, 0.9, 1.15], [514.2, 503.2, 0.9, 1.35], [535.6, 515.8, 0.85, 1.95, '#f1e3b8'], [591.6, 571, 1.1, 1.2]] as [number, number, number, number, string?][]) { hedge(b, ...lot(x1, back), ...lot(x0, back), h, undefined, fl); yield; }
    for (const [x, back, y, r] of [[439, 1, 1, 0.9], [430, 0.8, 0.9, 1], [426, 0.9, 1.1, 1.1], [410, 0.8, 0.9, 1.2], [418, 0.9, 1, 1.4], [403.4, 1, 0.5, 0.8], [483.4, 5.4, 0.6, 0.5]]) spill(b, ...lot(x, back), y, [r, 0.7, 0.6], ['#7f9c5c', '#93ab62', '#6c8a55'], 30, 0.45);
    // Bougainvillea-red pier where the drive of 96 comes out
    const [x, z] = lot(537, 0.2), y = ground(x, z), m = b.chunks.at(x, z), f = new Frame(x, y, z, 0.984, -0.18);
    m.box(f, -0.28, -0.4, -0.28, 0.28, 1.7, 0.28, '#c4714f', M.BRICK, 'd'); m.box(f, -0.35, 1.7, -0.35, 0.35, 1.82, 0.35, '#e0c9ab', M.RENDER);
    lean(m, wall([497.9, -68], [492.2, -67], sill([497.9, -68], [492.2, -67]) + 0.2), 0.1, 5.6, 2.95, 1.2, 0.35, '#cd7f52', '#f6efdf');
  },
};
