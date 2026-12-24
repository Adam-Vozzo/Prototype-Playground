import { arched, balcony, plate, voussoirs } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { front, mark, panes, shop, type Shop } from '../parade';
import { cafeTable, pot, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { dot, long, mass, skirt, umbrella, type Mass } from './north-kit';

// ── South side, west of Jacques Street ──────────────────────────────────────
const RED = '#b06a52', TAN = '#cfa777', COPING = '#e9dfc6';
const SHOPS: Shop[] = [
  // The sandy brick corner with a splayed door.
  { at: '374 Darling Street', p: [[-912.3, -257.05], [-921.2, -258.4], [-923.1, -242.5], [-912, -240.7], [-910.2, -254.4]], h: 6.9, wall: 'brick', wc: TAN, sc: [TAN, undefined], trim: COPING, rc: '#e6e4dd', up: { code: '.w.w', high: 1.7, y: 3.7, panes: 1 }, par: { h: 0.75, c: COPING }, fronts: [] },
  { at: '382 Darling Street', p: [[-932.1, -260], [-937.9, -260.9], [-939.6, -248], [-933.8, -247]], h: 7, wall: 'brick', wc: RED, trim: '#e3d3b0', rc: '#c98a72', rk: 'iron', up: { code: 'ff', y: 3.7, high: 2.2 }, tile: '#8a6f55', par: { h: 0.8, tops: 'pier' },
    fronts: [{ from: 0.06, to: 0.4, c: '#8a5b34', kind: 'sash', code: 'W' }, { from: 0.42, to: 0.6, c: '#8a5b34', door: 0, top: 2.5 }, { from: 0.68, to: 0.96, c: '#5e6d4f', fit: 'bread', form: 'counter' }] },
  { at: '384 Darling Street', p: [[-937.9, -260.9], [-943.5, -261.7], [-945.4, -248.6], [-939.6, -248]], h: 7.1, wall: 'brick', wc: RED, trim: '#cdb793', rc: '#c98a72', rk: 'iron', tile: '#7f7257', par: { h: 0.7, tops: 'pier' },
    fronts: [{ from: 0.05, to: 0.55, c: '#6b5b45', door: -1, fit: 'fruit', tiles: ['#dfe3cf', '#86a072'], goods: ['crates', 'buckets'] }, { from: 0.6, to: 0.95, c: '#6b5b45', door: 0, fit: 'fruit' }], awn: { d: 2.7, c: '#c6c4bc', edge: '#ebe8df', deep: 0.6, text: 'FRUIT & VEGETABLES', fg: '#5c6a5a' } },
  { at: '386 Darling Street', p: [[-943.5, -261.7], [-951.9, -262.9], [-954, -248], [-945.4, -246.8]], h: 7.1, wall: 'brick', wc: '#a9634c', trim: '#cdb793', rc: '#e2e0d9', tile: '#5f6a70', par: { h: 0.6, tops: 'pier' },
    fronts: [{ from: 0.04, to: 0.46, c: '#42474b', door: 0.7, fit: 'hair', form: 'recess', goods: ['pots'] }, { from: 0.54, to: 0.96, c: '#5b6f7c', door: 0.2, fit: 'hair', lead: '#8fb0c4' }], awn: { d: 2.7, c: '#b9c9d2', edge: '#9fc0d6', deep: 0.6, text: 'ALFONSO FOR HAIR', fg: '#3f5668' } },
  { at: '388–390A Darling Street', p: [[-951.9, -262.9], [-966.5, -265.1], [-968.4, -249.4], [-954, -247.6]], h: 6.8, wall: 'brick', wc: '#9a5f4c', trim: '#c9b08a', rc: '#8d9196', rk: 'iron', up: { code: '.w.w.w.w.', high: 1.5, y: 3.8 }, bands: [[6.2, 0.1]], tile: '#6f6358', par: { h: 0.8 },
    fronts: [{ from: 0.03, to: 0.3, c: '#3f4448', kind: 'fold', top: 2.6, fit: 'cafe', goods: ['stools'] }, { from: 0.35, to: 0.62, c: '#6f5a45', door: 0.2, fit: 'homewares', form: 'bay', lead: '#b5604f' }, { from: 0.68, to: 0.97, c: '#3f4448', door: 0.6, fit: 'cards' }], awn: { d: 2.6, c: '#a8a49b', edge: '#5b5650', deep: 0.45 } },
  { at: '392 Darling Street', p: [[-966.5, -265.1], [-976.3, -266.5], [-978, -252], [-968.4, -250.4]], h: 6.4, wc: '#e2d3b6', trim: '#f0e7d3', rc: '#8a6a5c', rk: 'tile', roof: 'hip', up: 'W.W', fronts: [{ from: 0.05, to: 0.46, c: '#4c5a55', stall: '#8a9a8c', fit: 'books', form: 'recess', goods: ['rack', 'mat'] }, { from: 0.54, to: 0.95, c: '#7a5148', fit: 'papered' }], awn: { d: 2.4, c: '#8f9a96', edge: '#5d6f69', deep: 0.4, kind: 'lean' } },
];
const houses: House[] = [
  { f: [-976.8, -264.6, -985.4, -265.8], d: 12.6, s: 2, eave: 6, roof: 'hip', rc: '#b75b45', rk: 'tile', wall: 'brick', wc: '#b1705a', trim: '#efe6d4', door: '#4c4038', at: '394 Darling Street', dn: 'WdW', up: 'W.W', ver: { d: 1.8, c: '#a4574a', iron: '#ece4d4' }, chim: [[0.92, 0.4]] },
  { f: [-986.2, -265.9, -990.8, -266.6], d: 14, s: 2, roof: 'gable', rc: '#8fa3b4', rk: 'iron', wall: 'render', wc: '#e6dcc6', trim: '#f4eee0', door: '#46566e', at: '396 Darling Street', dn: 'wd', up: 'ff', ver: { d: 1.7, c: '#9fb0bd', bal: true, lace: true, iron: '#4b5a66' }, chim: [[0.05, 0.4]] },
  { f: [-991.4, -266.7, -996.2, -267.4], d: 14, s: 2, roof: 'gable', rc: '#b9705a', rk: 'iron', wall: 'render', wc: '#d9c1a4', trim: '#f4eee0', door: '#5b3a34', at: '398 Darling Street', dn: 'wd', up: 'ff', ver: { d: 1.7, c: '#b9826e', bal: true, lace: true, iron: '#5b4a44' }, chim: [[0.95, 0.4]] },
  { f: [-997, -267, -1005.6, -268.2], d: 20, s: 2, roof: 'gableF', rc: '#93a89f', rk: 'iron', wall: 'brick', wc: '#ad7461', trim: '#e9dfcb', door: '#3f4b46', at: '400 Darling Street', n: 3 },
  // Behind the shops: long wings, then the lane.
  { f: [-924.6, -248, -931.4, -249], d: 18.5, s: 2, eave: 5, roof: 'gable', rc: '#7f9d86', rk: 'iron', wall: 'brick', wc: '#a87b66', plain: true }, { f: [-934.6, -246.8, -939, -247.4], d: 9.4, s: 1, roof: 'skillion', rc: '#a6adb1', rk: 'iron', wall: 'render', wc: '#ded5c3', plain: true },
  { f: [-946.4, -245.4, -951, -246], d: 6, s: 1, roof: 'skillion', rc: '#e3e1d9', rk: 'iron', wall: 'render', wc: '#dcd2c0', plain: true }, { f: [-959.4, -247.2, -966.6, -248.2], d: 8, s: 1, roof: 'gable', rc: '#8d9196', rk: 'iron', wall: 'brick', wc: '#a87b66', plain: true },
  { f: [-915.8, -212, -916.8, -220.6], d: 14.6, s: 2, roof: 'gable', rc: '#a3b1b6', rk: 'iron', wall: 'render', wc: '#dfd6c4', trim: '#f1ebdc', door: '#44525a', at: '1 Jacques Street', dn: 'wdw', up: 'www' }, { f: [-914.8, -201, -915.8, -211.2], d: 15.5, s: 2, roof: 'hip', rc: '#b9beb9', rk: 'iron', wall: 'render', wc: '#d6c7ad', trim: '#f1ebdc', door: '#5b3a34', at: '3 Jacques Street', dn: 'wdwdw', up: 'wwwww' },
  { f: [-938, -224.4, -949, -226], d: 6.6, s: 1, roof: 'gable', rc: '#93a89f', rk: 'iron', wall: 'board', wc: '#dcd2c0', plain: true }, { f: [-950, -226.2, -959.6, -227.6], d: 6, s: 1, roof: 'skillion', rc: '#a89a8c', rk: 'iron', wall: 'brick', wc: '#a87b66', plain: true }, { f: [-973, -229.6, -985.6, -231.4], d: 6, s: 1, roof: 'flat', rc: '#e9e7e1', rk: 'flat', wall: 'render', wc: '#e2dccd', plain: true },
  // ── Birchgrove Road and King Street ──────────────────────────────────────
  { f: [-951.6, -322, -944.8, -311.2], d: 13, s: 2, eave: 6.4, roof: 'gableF', rc: '#9db0ba', rk: 'iron', wall: 'render', wc: '#dccaa8', trim: '#efe6d2', door: '#4b5a55', at: '3–5 Birchgrove Road', dn: 'wdwd', up: 'wwww', par: 0.8, chim: [[0.5, 0.3]] },
  { f: [-917.4, -311.6, -909.2, -318.8], d: 12, s: 2, roof: 'hip', rc: '#5f656d', rk: 'iron', wall: 'render', wc: '#dcd4c4', trim: '#f1ebdc', door: '#3f4b52', at: '2 King Street', dn: 'wdw', up: 'www' }, { f: [-908, -319.6, -899.6, -326.8], d: 14, s: 2, roof: 'hip', rc: '#a9bac4', rk: 'iron', wall: 'render', wc: '#e6dfd0', trim: '#f1ebdc', door: '#4b4b55', at: '4 King Street', dn: 'wdw', up: 'www' },
  { f: [-996.4, -291.2, -986.6, -289.8], d: 15, s: 1, eave: 3.6, roof: 'hip', rc: '#9fb0ba', rk: 'iron', wall: 'render', wc: '#ded3bd', trim: '#f1ebdc', door: '#43565c', at: '427 Darling Street', dn: 'WdW', ver: { d: 1.8, c: '#8fa3b0', iron: '#efe8d8' } }, { f: [-1008.6, -293.2, -998.2, -291.6], d: 16, s: 1, eave: 3.6, roof: 'hip', rc: '#dfe1de', rk: 'iron', wall: 'board', wc: '#dfe3da', trim: '#f4f1e8', door: '#5b6b5e', at: '429 Darling Street', dn: 'WdW', ver: { d: 1.8, c: '#cfd3d0', iron: '#f1ece0' } },
];
const flats: Mass[] = [
  // Red-brick flats up Birchgrove Road, and pale ones across from them.
  { p: [[-957.4, -330.4], [-951.8, -321.6], [-922, -341.6], [-927.6, -350]], h: 11.2, wall: 'brick', wc: '#a8553f', rc: '#5f5a5a', pitch: 0.36, over: 0.7, trim: '#e6ded0', on: { 0: [{ code: 'w.w', y: 0.6 }, { code: 'w.w', y: 3.4 }, { code: 'w.w', y: 6.2 }], 1: [{ code: 'w.v.w.v.w.v', y: 3.4 }, { code: 'w.v.w.v.w.v', y: 6.2 }, { code: 'w.v.w.v.w.v', y: 8.8, high: 1.4 }] } },
  { p: [[-985.6, -309.4], [-977.4, -323.8], [-989.4, -331], [-997.4, -317.6]], h: 8.8, wc: '#dcc7a4', rc: '#e6d3b0', trim: '#c9b48f', on: { 3: [{ code: 'v.v', y: 3 }], 0: [{ code: 'v.v.v', y: 0.4 }, { code: 'v.v.v', y: 3.2 }, { code: 'v.v.v', y: 6 }] } },
];

/** 374's ground floor, its umbrellas, and what grows on either side. */
function* corner(b: Brush) {
  const { f, w, m, l } = shop(b, SHOPS[0]), WHITE = '#f1eee6', lw = 3.38;
  const lite = (g: Frame, x0: number, x1: number, n: number) => {
    m.box(g, x0 - 0.18, -0.4, 0, x1 + 0.18, 0.62, 0.16, WHITE, M.RENDER, 'bd'); panes(m, g, x0, 0.72, x1, 2.55, n, 1, WHITE, M.SHOP, 0.05); m.box(g, x0 - 0.18, 0, 0, x0, 2.7, 0.14, WHITE, M.RENDER, 'b'); m.box(g, x1, 0, 0, x1 + 0.18, 2.7, 0.14, WHITE, M.RENDER, 'b');
    // A flared lead hood.
    m.poly([g.at(x0 - 0.4, 2.7, 0.5), g.at(x1 + 0.4, 2.7, 0.5), g.at(x1 + 0.15, 3.25, 0.02), g.at(x0 - 0.15, 3.25, 0.02)], '#e6e4dd', M.IRON); m.box(g, x0 - 0.4, 2.6, 0, x1 + 0.4, 2.72, 0.5, WHITE);
  };
  lite(f, w * 0.1, w * 0.54, 3); lite(f, w * 0.7, w * 0.92, 2);
  // The splay: a white door with glass over it, up one step.
  m.box(l, lw * 0.3 - 0.15, 0, 0, lw * 0.3 + 1.15, 3, 0.05, WHITE, M.PLAIN, 'b'); m.box(l, lw * 0.3, 0.1, 0.04, lw * 0.3 + 1, 2.2, 0.09, '#e2e0da', M.PLAIN, 'b'); panes(m, l, lw * 0.3 + 0.12, 1.1, lw * 0.3 + 0.88, 2.05, 2, 1, WHITE, M.GLASS, 0.08); panes(m, l, lw * 0.3 + 0.08, 2.35, lw * 0.3 + 0.92, 2.85, 1, 1, WHITE, M.GLASS, 0.04); m.box(l, lw * 0.3 - 0.2, -0.4, 0, lw * 0.3 + 1.2, 0.1, 0.35, '#d9cfb8', M.STONE);
  const q: P2 = [-912, -240.7], r: P2 = [-910.2, -254.4], g = Frame.wall(...q, ...r, ground(-911, -254)), L = long(q, r);
  lite(g, L - 3.6, L - 1.4, 2); for (const x of [L - 2.5, L - 6.6, L - 10.4]) panes(m, g, x - 0.5, 4.35, x + 0.5, 6, 1, 2, COPING); for (const x of [L - 6.4, L - 10.6]) panes(m, g, x - 0.45, 1, x + 0.45, 2.6, 1, 2, COPING);
  for (const [a, W] of [[l, lw], [g, L]] as [Frame, number][]) { m.box(a, -0.02, 6.78, 0, W + 0.02, 7, 0.24, COPING); m.box(a, 0, 7, -0.2, W, 7.65, 0.02, COPING, M.RENDER); m.box(a, -0.03, 7.65, -0.28, W + 0.03, 7.76, 0.09, COPING); }
  m.box(l, -0.05, -0.5, 0, lw + 0.05, 0.22, 0.05, WHITE, M.RENDER, 'b');
  yield;
  for (const [t, a] of [[2.2, 0.4], [5, 1.3], [7.6, 0.7]]) { const p = f.at(t, 0, 2), o = f.at(t + 0.7, 0, 1.5); umbrella(b, p[0], p[2], '#f0eadb', 1.2, a); cafeTable(b.chunks.at(o[0], o[2]), o[0], o[2], { chairs: [a, a + 1.6, a + 3.2], tone: '#8a7258', top: '#c99f66' }); b.discs.push([p[0], p[2], 0.25], [o[0], o[2], 0.6]); }
}
/** 380: three floors of dark flats over shops, its left half standing a little higher. */
function* slab(b: Brush) {
  const A: P2 = [-921.2, -258.4], E: P2 = [-932.1, -260], w = long(A, E), y = 21.03, f = Frame.wall(...A, ...E, y), m = b.chunks.at(-926, -255), C = '#878b8d', W = '#efede6', at = (x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };
  mass(b, { p: [A, E, at(w, -10.4), at(0, -10.4)], h: 9.3, y, wc: C, rc: '#b1a698', rk: 'iron', trim: '#6d7173', on: { 3: [{ code: 'w.w.', y: 6 }] } });
  for (const [x0, x1, top] of [[-0.03, 0.5, 10.1], [w * 0.5 - 0.25, w * 0.5 + 0.25, 10.1], [w - 0.5, w + 0.03, 9.9]]) m.box(f, x0, 3.6, -0.3, x1, top, 0.35, '#7b7f82', M.RENDER, 'd');
  m.box(f, 0.5, 9.4, -0.28, w * 0.5, 9.9, 0.08, C, M.RENDER);
  for (const [x0, x1] of [[0.9, w * 0.5 - 0.7], [w * 0.5 + 0.7, w - 0.9]]) for (const h of [4.2, 7.1]) { panes(m, f, x0, h, x1, h + 1.6, 4, 1, W, M.GLASS, 0.03); m.box(f, x0 - 0.15, h - 0.2, 0, x1 + 0.15, h - 0.08, 0.16, W, M.PLAIN, 'b'); }
  yield;
  m.box(f, 0, -0.5, 0, w, 3.2, 0.03, '#6b6f71', M.RENDER, 'bd');
  front(m, f, 0.4, 3.6, { c: '#7d8183', door: 0.8, fit: 'office' }); front(m, f, 4, 4.9, { c: '#5b5f62', door: 0 }); front(m, f, 5.3, 10.6, { c: '#7d8183', door: 0.5, fit: 'chemist', form: 'split', goods: ['pots'] }, 0, b);
  const lip = skirt(b, [A, E], [y + 3.08, y + 2.95], 2.7, 0.6, '#a9adad', '#c9ccca'); b.signs.add(lip[0].f, lip[0].w * 0.32, 0.1, 0.03, 4.4, 0.4, 'SKIN & LASER EXPERTS', '#c9ccca', '#4d5457');
}
/** 382's two-storey verandah to the kerb: black lace between yellow posts, over the bakery. */
function bakery(b: Brush, f: Frame, w: number) {
  const m = b.chunks.at(-935, -262), foot = (x: number) => { const p = f.at(x, 0, 3); return ground(p[0], p[2]) - f.oy; }, D = '#46494c', Y = '#dcb553';
  const [{ g, len }] = balcony(m, f, [[0, 0], [w, 0]], { d: 3, y: 3.75, iron: '#4b4d50', edge: D, fascia: 0.55, foot: Math.min(foot(0), foot(w)) - 0.1, roof: { c: '#d9c49b', kind: M.STRIPE, y: 7, drop: 0.55, over: 0.15 }, post: Y, brace: D, lace: true, every: 2.9 });
  // Below the deck the posts are dark, on fat turned feet.
  for (let k = 0; k <= 2; k++) { const x = (len * k) / 2, z = -0.03, p = g.at(x, 0, z), h = ground(p[0], p[2]) - f.oy; m.rod(g.at(x, h, z), g.at(x, h + 0.9, z), 0.14, 0.13, D, 8); m.rod(g.at(x, h + 0.9, z), g.at(x, 3.2, z), 0.1, 0.08, D, 7); for (const y of [0.9, 1.05, 2.5]) m.rod(g.at(x, h + y, z), g.at(x, h + y + 0.07, z), 0.15, 0.15, D, 8); m.rod(g.at(x, 3.8, z), g.at(x, 6.4, z), 0.085, 0.075, Y, 7); b.discs.push([p[0], p[2], 0.2]); }
  b.signs.add(g, len * 0.3, 3.22, 0.06, 2.5, 0.46, 'Melio bakery', '#eba392', '#4a4140');
  m.box(f, 0.3, 0, 0, w * 0.4, 0.7, 0.12, '#8d5a48', M.BRICK, 'bd');
}
/** The brick fronts beside it: great round-headed windows, and a little gable with a roundel. */
function brick(b: Brush, f: Frame, w: number, two: boolean) {
  const m = b.chunks.at(f.ox, f.oz), R = '#8f4f3f';
  for (const t of two ? [0.22, 0.78] : [0.5]) { arched(m, f, t * w, 4.2, 2.2, 2.35, 0.02, '#ece6d8', { bars: 3, sill: '#cdb793' }); voussoirs(m, f, t * w, 4.2, 2.2, 2.35, 0.03, R, 0.32); }
  if (!two) return;
  plate(m, f, [[w * 0.3, 7.6], [w * 0.7, 7.6], [w * 0.5, 9.1]], -0.24, 0.05, '#a9634c', M.BRICK);
  for (const s of [-1, 1]) m.rod(f.at(w * (0.5 + s * 0.21), 7.65, -0.08), f.at(w * 0.5, 9.16, -0.08), 0.1, 0.1, '#cdb793', 5);
  dot(m, f, w * 0.5, 8.1, 0.08, 0.3, '#cdb793'); m.box(f, w * 0.42, 4.7, 0, w * 0.58, 6.8, 0.06, '#6d7a80', M.PLAIN, 'b');
}

// ── 415–417: banded brick and concrete, with two pointed towers ─────────────
const BAND = '#a59589', PALE = '#cbc3b9';
/** A square tower: walls in bands, a slot of a window, a glass collar and a steep pyramid. */
function spire(b: Brush, p: P2[], y: number, h: number, tip: number, slot: number[]) {
  const m = b.chunks.at(...p[0]), n = p.length, c = p.reduce((t, v): P2 => [t[0] + v[0] / n, t[1] + v[1] / n], [0, 0] as P2), inn = (k: number) => p.map(([x, z]): P2 => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]), T = ([x, z]: P2, q: number): V3 => [x, y + q, z];
  p.forEach((a, i) => {
    const e = p[(i + 1) % n], f = Frame.wall(...a, ...e, y), w = long(a, e);
    m.poly([f.at(0, -3, 0), f.at(w, -3, 0), f.at(w, h, 0), f.at(0, h, 0)], BAND, M.BRICK, [0, -3, w, -3, w, h, 0, h]);
    for (const q of [0.5, 3.1, 3.9, 5.3, h - 0.9]) m.box(f, -0.02, q, 0, w + 0.02, q + 0.24, 0.05, PALE, M.RENDER, 'b');
    m.box(f, -0.05, h - 0.2, -0.3, w + 0.05, h + 0.12, 0.08, PALE, M.RENDER);
    if (slot.includes(i)) { panes(m, f, w / 2 - 0.35, 4.3, w / 2 + 0.35, 6.4, 1, 3, '#5d5348', M.GLASS, 0.03); panes(m, f, w * 0.14, 0.4, w * 0.86, 2.7, 3, 2, '#5d655f', M.SHOP, 0.02); }
  });
  const A = inn(0.82), B = inn(0.9);
  A.forEach((a, i) => {
    const e = A[(i + 1) % n], w = long(a, e), f = Frame.wall(...a, ...e, y);
    panes(m, f, 0.05, h + 0.1, w - 0.05, h + 0.95, 4, 1, '#c3c8ca');
    m.poly([T(B[i], h + 0.95), T(B[(i + 1) % n], h + 0.95), T(c, tip)], i % 2 ? '#aab0b6' : '#bfc4c8', M.IRON);
    m.rod(T(B[i], h + 0.95), T(c, tip), 0.05, 0.04, '#d9dcdc', 4);
  });
  m.poly(p.map((q) => T(q, h)), PALE, M.RENDER, undefined, [0, 1, 0]);
  m.rod(T(c, tip - 0.1), T(c, tip + 0.9), 0.05, 0.02, '#8d9498', 4);
}
function* towers(b: Brush) {
  const y = 21.13, f = Frame.wall(-983.8, -287.9, -948.6, -282.8, y), w = 35.5, at = (x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };
  const m = b.chunks.at(-960, -288), sq = (x: number, z: number, s: number): P2[] => [at(x, z), at(x + s, z), at(x + s, z - s), at(x, z - s)];
  // The corner tower stands square to Darling Street with a cut toward Birchgrove Road.
  spire(b, sq(w - 8.2, -1.6, 6), y, 8.2, 12.9, [0, 1]); b.solids.push({ p: sq(w - 8.2, -1.6, 6), top: y + 8 });
  spire(b, sq(w - 20.4, -3.2, 4.4), y, 9.9, 14.2, [0]);
  yield;
  // Two floors between and beyond them, with a white awning and decks above.
  const low: [number, number, number][] = [[w - 16, w - 8.2, -2.4], [w - 33, w - 20.4, -3]];
  for (const [x0, x1, z] of low) {
    const p = [at(x0, z), at(x1, z), at(x1, -13), at(x0, -13)];
    mass(b, { p, h: 6.4, y, wall: 'brick', wc: BAND, rc: '#dcd8cf', trim: PALE, on: { 0: [{ code: x1 - x0 > 9 ? 'v.vv.v' : 'v.v', y: 3.2 }] } });
    front(m, f, x0 + 0.4, x1 - 0.4, { c: '#4d5552', door: 0.4, fit: 'office' }, 0); const s = Frame.wall(...p[0], ...p[1], y); front(m, s, 0.4, x1 - x0 - 0.4, { c: '#4d5552', door: 0.4, fit: 'homewares' });
    m.box(s, 0, 3.2, 0, x1 - x0, 3.42, 0.06, PALE, M.RENDER, 'b'); skirt(b, [p[0], p[1]], [y + 2.95, y + 2.95], 1.8, 0.3, '#dcdad4', '#eae7e0', 0);
  }
  yield;
  // Up Birchgrove Road: flats with deep balconies, in the same bands.
  const back: P2[] = [[-951.6, -290.4], [-967.4, -316.2], [-978.6, -309.6], [-963.4, -291.6]];
  mass(b, { p: back, h: 9, y, wall: 'brick', wc: BAND, rc: '#e3e0d8', trim: PALE });
  const s = Frame.wall(...back[0], ...back[1], y), n = b.chunks.at(-960, -304);
  for (let k = 0; k < 5; k++) for (const h of [0.2, 3.1, 6]) {
    const x = 0.8 + k * 5.9; panes(n, s, x + 0.5, h + 0.2, x + 3.6, h + 2.35, 3, 1, '#5d655f', M.GLASS, 0.02);
    if (h > 1) { n.box(s, x, h - 0.25, 0, x + 4.2, h, 1.3, PALE, M.RENDER); n.box(s, x, h, 1.2, x + 4.2, h + 0.9, 1.3, k % 2 ? PALE : mixHex(BAND, '#ffffff', 0.2), M.RENDER, 'd'); }
  }
  yield;
  // The nursery of pots at the foot of the corner tower, and vines up its corner.
  for (let k = 0; k < 9; k++) { const p = f.at(w - 7.8 + k * 0.72, 0, -0.9 + (k % 3) * 0.3); pot(b, p[0], ground(p[0], p[2]), p[2], 0.22 + (k % 4) * 0.05, k % 2 ? ['#6c8a55', '#93ab62'] : ['#5d7c50', '#7f9c5c'], k % 3 ? '#8d8478' : '#b0694a'); }
  for (const [u, v, h] of [[w - 2.1, -1.2, 1.3], [w - 1.8, -3.6, 1.6], [w - 5.4, -1.3, 1]]) { const p = f.at(u, 0, v); spill(b, p[0], p[2], h, [0.6, h, 0.6], ['#5d7c50', '#7f9c5c', '#93ab62'], 34); }
}

/** 1 Birchgrove Road: a white weatherboard shop on the corner with a pink hipped roof behind it. */
function* cottage(b: Brush) {
  const N: P2 = [-941.9, -300.8], C: P2 = [-936.6, -292.2], S: P2 = [-930.8, -297.2], K: P2 = [-936.2, -305.6], y = 21.48, BOARD = '#e9ebe8';
  const [f, k] = mass(b, { p: [N, C, S, K], h: 3.9, y, wall: 'board', wc: BOARD, rc: '#e6e3dc', trim: '#f6f4ee' }), m = b.chunks.at(-937, -297), w = long(N, C), kw = long(C, S);
  for (const [g, x0, x1] of [[f, 0.7, 2.2], [f, 6, 9], [k, 1, 3.2], [k, 4.6, 6.6]] as [Frame, number, number][]) { panes(m, g, x0, 0.75, x1, 2.6, 3, 2, '#f6f4ee', M.SHOP, 0.03); m.box(g, x0 - 0.2, 0.55, 0, x1 + 0.2, 0.66, 0.2, '#f6f4ee'); }
  m.box(f, 3.5, 0, 0, 4.9, 2.6, 0.06, '#f6f4ee', M.PLAIN, 'b'); m.box(f, 3.7, 0.05, 0.05, 4.7, 2.2, 0.1, '#d9dcda', M.PLAIN, 'b'); panes(m, f, 3.85, 1, 4.55, 2.05, 1, 1, '#f6f4ee', M.GLASS, 0.09);
  // A round striped hood over the door.
  for (let j = 0; j < 6; j++) { const t0 = (j / 6) * Math.PI / 2, t1 = ((j + 1) / 6) * Math.PI / 2, q = (t: number, x: number): V3 => f.at(x, 2.35 + Math.sin(t) * 0.8, 0.95 * Math.cos(t)); m.poly([q(t0, 3.3), q(t0, 5.1), q(t1, 5.1), q(t1, 3.3)], '#6d7072', M.STRIPE); }
  m.box(f, -0.05, 3.5, 0, w + 0.05, 3.62, 0.14, '#f6f4ee', M.PLAIN, 'b'); m.box(k, -0.05, 3.5, 0, kw + 0.05, 3.62, 0.14, '#f6f4ee', M.PLAIN, 'b');
  yield;
  mass(b, { p: [S, [-919.8, -306.6], [-925.4, -313.4], K], h: 4, y: 21.78, wall: 'brick', wc: '#cba487', rc: '#dcb7a2', rk: 'iron', pitch: 0.45, over: 0.4, trim: '#efe6d4', on: { 0: [{ code: 'w.dw.', high: 1.7 }] } });
}

const trees: Part['trees'] = [
  [-921.4, -302.4, 4.4, 'lime', -920.4, -304.4], [-932.4, -294.6, 1.9, 'palm', -932.2, -294.8], [-929, -297.4, 2, 'palm', -928.8, -297.6], [-947.6, -307, 4.6, 'plane', -947.4, -307.4], [-967.4, -327.4, 3.6, 'leafy', -973.4, -325],
  [-1000.8, -286.4, 2.8, 'leafy', -1000.8, -288.6], [-990.6, -307.6, 3, 'gold'], [-918, -231, 3, 'jac'], [-928.4, -221, 2.4, 'gold'], [-951, -236.4, 2.2, 'leafy'], [-982, -243, 4, 'leafy'], [-990.4, -226, 4.6, 'leafy'], [-960.8, -224.6, 3.4, 'leafy'], [-971.4, -334, 3.4, 'leafy', -978, -334],
];

/** Both sides of the far west end: the shops past Jacques Street, and the corners of Birchgrove Road. */
export const END: Part = {
  houses, trees,
  open: [[[-908.8, -254], [-911.6, -258], [-986, -269], [-988, -250], [-923, -241], [-911, -239.6]], [[-943, -301.6], [-936.8, -291.4], [-918, -307.6], [-925.6, -314.6]], [[-984.6, -288.6], [-948, -281.8], [-969, -318.6], [-984, -318]]],
  fences: [{ p: [-976.4, -266.6, -985.7, -267.9], h: 0.9, c: '#b1705a', k: 'brick' }, { p: [-986, -268, -996.4, -269.5], h: 1, c: '#4b5a66', k: 'bars', base: [0.35, '#e0d3b8', 'render'] }, { p: [-986.2, -288.3, -1008.8, -291.6], h: 1, c: '#f1ece0', k: 'picket' }, { p: [-942, -301.2, -944.4, -305.2, -944.9, -311], h: 1.5, c: '#dcd6c8', k: 'render' }],
  patches: [{ k: 'pave', p: [[-921.6, -240.6], [-976, -248.6], [-974.4, -235.4], [-914.6, -226.6]] }, { k: 'pave', p: [[-984, -288], [-986, -300], [-970, -318], [-964, -308]] }],
  marks: [{ x: -926.6, z: -259.2, at: '380 Darling Street' }, { x: -962, z: -285, at: '415–417 Darling Street' }, { x: -952.6, z: -290, at: '415–417 Darling Street' }, { x: -939.2, z: -296.6, at: '1 Birchgrove Road' }, ...SHOPS.map(mark)],
  *build(b) {
    yield* corner(b); yield;
    yield* slab(b); yield;
    for (const s of SHOPS.slice(1)) {
      const { f, w } = shop(b, s);
      if (s.at!.startsWith('382')) bakery(b, f, w); else if (/^38[46]/.test(s.at!)) brick(b, f, w, s.at!.startsWith('386'));
      yield;
    }
    for (const [x, z, a] of [[-954.4, -264.8, 0.3], [-957.6, -265.4, 0.9]]) { umbrella(b, x, z, '#f0eadb', 1.15, a); b.discs.push([x, z, 0.25]); const [u, v] = [x + 0.7, z + 0.9]; cafeTable(b.chunks.at(u, v), u, v, { chairs: [a, a + 2.4], tone: '#8a7258' }); b.discs.push([u, v, 0.6]); }
    yield* towers(b); yield;
    yield* cottage(b); yield;
    for (const q of flats) { mass(b, q); yield; }
  },
};
