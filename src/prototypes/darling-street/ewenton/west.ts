import { ground } from '../land';
import { mark, shop, type Shop } from '../parade';
import type { Part } from '../section';
import { M } from '../shaders';
import { box, DEEP, dwarf, GREEN, rosette, tuft } from './bits';

// The three corner shops of this end, all closed up as houses long ago but for the first.
const S155: Shop = {
  at: '155 Darling Street', p: [[137.6, -39.5], [145.6, -40], [147, -41.6], [146.2, -47.8], [138.2, -47.9]], h: 6.4, wc: '#dfd3bd', trim: '#f1ebdd', roof: 'hip', rk: 'slate', rc: '#8b98a5', pitch: 0.5, up: 'www', heads: 'flat', bands: [[3.5, 0.1]],
  fronts: [{ from: 0.06, to: 0.94, c: '#4f6b60', door: 0.8, form: 'recess', fit: 'homewares', lead: '#c99a4a', tiles: ['#6b8377', '#e6dfcc'], goods: ['bench', 'pots'] }], awn: { d: 1.8, y: 2.95, c: '#8f9ba2', edge: '#4f6b60', kind: 'lean', posts: '#efe9dc' }, right: ['w.w', 'w.w'], chim: [[0.2, 5]],
};
const S153: Shop = {
  at: '153 Darling Street', p: [[153.4, -40.4], [163, -41], [164.6, -56], [154.2, -55.4], [152.3, -42.1]], h: 6.6, wc: '#e6dcc6', trim: '#f3eee2', roof: 'hip', rk: 'iron', rc: '#b7c6d0', pitch: 0.45, up: 'wwww', heads: 'flat', bands: [[3.55, 0.12]], quoins: '#d3c5a8',
  fronts: [{ from: 0.05, to: 0.95, c: '#8a5a4e', kind: 'sash', code: 'wdww', door: 0.38, goods: ['pots', 'mat'] }], left: ['ww.w', 'wwww'], chim: [[0.16, 3], [0.8, 9]],
};
const S168: Shop = {
  at: '168 Darling Street', p: [[122, -22.65], [117.9, -22.4], [118.6, -10], [124.6, -10.4], [123.95, -20.6]], h: 6.5, wc: '#d9c7a8', trim: '#f1ebdd', roof: 'hip', rk: 'iron', rc: '#93a2ad', pitch: 0.42, up: 'ww', heads: 'arch', bands: [[3.5, 0.1]],
  fronts: [{ from: 0.08, to: 0.94, c: '#7a4b45', door: 0.2, form: 'split', fit: 'papered', stall: '#8f655c' }], awn: { d: 1.8, y: 2.9, c: '#a4aeb3', edge: '#7a4b45', kind: 'lean', posts: '#efe9dc' }, left: ['w.d.', 'w.ww'], chim: [[0.5, 5]],
};

/** Both sides from the end of the first part of town to 147, and the south as far as the club's neighbours. */
export const WEST: Part = {
  houses: [
    // North: a garage, the cottage it belongs to, and a narrow terrace against the corner shop.
    { f: [114.4, -39.6, 119.6, -40], d: 10, s: 1, eave: 2.9, roof: 'flat', rc: '#e2e0d8', rk: 'iron', wall: 'render', wc: '#eeeadf', trim: '#d8d4c8', door: '#8d979c', dn: 'g', par: 0.4, dark: '#8d979c', at: '163 Darling Street' },
    { f: [120.2, -42, 132, -42.6], d: 8, s: 1, roof: 'hip', rc: '#5c6067', rk: 'slate', wall: 'render', wc: '#e4d5b9', trim: '#f1ebdd', door: '#6d4a44', dn: 'WdW', ver: { d: 1.9, c: '#7c5850', flat: true }, chim: [[0.2, 0.4], [0.8, 0.4]], at: '161 Darling Street' },
    { f: [132.9, -39.4, 137.2, -39.6], d: 12, s: 2, roof: 'gable', rc: '#b4c6d2', rk: 'iron', wall: 'render', wc: '#cfd6cf', trim: '#f3eee2', door: '#47596b', dn: 'wd', up: 'ff', ver: { d: 1.2, c: '#a9bccb', bal: true, lace: true, iron: '#f0ece0' }, par: 0.2, at: '157 Darling Street' },
    // 149–151, flush with the footpath, its tall plain end over 147's garden.
    { f: [163.4, -41.4, 168.8, -41.7], d: 11.6, s: 2, eave: 6.7, roof: 'gable', rc: '#ab5445', rk: 'iron', wall: 'render', wc: '#d9d7d0', trim: '#f4f0e6', door: '#5b4038', dn: 'wdw', up: 'ww', pitch: 0.55, at: '151 Darling Street' },
    { f: [168.8, -41.7, 174.2, -42], d: 11.6, s: 2, eave: 6.7, roof: 'gable', rc: '#ab5445', rk: 'iron', wall: 'render', wc: '#d9d7d0', trim: '#f4f0e6', door: '#4b5a55', dn: 'wdw', up: 'ww', pitch: 0.55, chim: [[0.95, 0.35]], at: '149 Darling Street' },
    { f: [175, -46.6, 184.2, -47], d: 11, s: 2, roof: 'hip', rc: '#a88570', rk: 'tile', wall: 'brick', wc: '#c79b80', trim: '#efe8da', door: '#5b5048', dn: 'WdW', up: 'WwW', ver: { d: 1.6, c: '#a88570', flat: true }, at: '147 Darling Street' },
    // South: the last of the verandahed terraces, and the house beyond Adolphus Street.
    { f: [117.8, -22.4, 113.4, -22.2], d: 14, s: 2, roof: 'gable', rc: '#dfe3e2', rk: 'iron', wall: 'render', wc: '#e5d6bb', trim: '#f3eee2', door: '#5c4a44', dn: 'wd', up: 'ff', ver: { d: 1.9, c: '#c9cfcf', bal: true, lace: true, iron: '#efeade' }, par: 0.2, chim: [[0.5, 0.5]], at: '170 Darling Street' },
    { f: [140, -23.4, 133.4, -23], d: 5.6, s: 2, roof: 'gable', rc: '#8f9ba5', rk: 'iron', wall: 'render', wc: '#e6dfcf', trim: '#efe9dc', door: '#56605e', dn: 'wdw', up: 'ww', solar: true, at: '166 Darling Street' },
  ],
  fences: [
    { p: [120.2, -38.8, 125.2, -39], h: 0.95, c: '#f0ece0', k: 'picket' }, { p: [126.6, -39.1, 132.7, -39.4], h: 0.95, c: '#f0ece0', k: 'picket' },
    { p: [180.2, -42.55, 185.4, -42.8], h: 1.15, c: '#3b3d42', k: 'iron', base: [0.55, '#cdb083', 'stone'] },
    { p: [139.8, -25.4, 137.6, -25.2], h: 1, c: '#5b636a', k: 'bars' }, { p: [136.4, -25.1, 133.2, -24.9], h: 1, c: '#5b636a', k: 'bars' },
  ],
  open: [[[112, -36], [138, -37], [138, -41.9], [112, -41]], [[136.6, -36], [175, -38], [175, -41.6], [147, -41.8], [147, -50], [136.6, -50]], [[174.4, -40.5], [186, -41], [186, -46.4], [174.4, -46]], [[112, -26], [125.4, -26], [125.4, -19], [112, -19]], [[151, -39], [154, -39], [155, -56], [152, -56]], [[132.4, -26.6], [140.4, -27], [140.4, -23.6], [132.4, -23.2]]],
  marks: [mark(S155), mark(S153), mark(S168)].flat(),
  *build(b) {
    shop(b, S155); yield;
    shop(b, S153); yield;
    shop(b, S168); yield;
    // 147: charcoal render on a stone footing, a clipped hedge behind it, and two palms by the gate.
    dwarf(b, [[174.4, -42.2], [179, -42.45]], 0.5, '#cdb083', M.STONE, undefined, 0.36); dwarf(b, [[174.46, -42.244], [178.94, -42.487]], 1.3, '#5a5d61', M.RENDER, '#6a6d70', 0.17, 5);
    box(b, [174.6, -42.9], [178.9, -43.1], 0.8, 0.8, DEEP, 1.15); yield;
    const m = b.chunks.at(182, -44);
    for (const [x, z, r] of [[181.2, -43.6, 0.9], [183, -43.9, 1], [184.6, -43.7, 0.8]]) { const y = ground(x, z); m.rod([x, y - 0.1, z], [x, y + 0.5, z], 0.14, 0.12, '#8a7560', 6); rosette(m, x, y + 0.5, z, r, ['#6f8f55', '#86a35c', '#5d7c4c'], 13, 1.6); }
    for (const x of [121.2, 123.4, 128, 130.6]) tuft(b, [x, ground(x, -39.8) + 0.4, -39.8], [0.7, 0.4, 0.4], 20, 0.32, GREEN);
  },
};
