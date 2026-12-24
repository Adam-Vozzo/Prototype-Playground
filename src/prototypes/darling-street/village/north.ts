import { arched, glass, lean, railing } from '../kit';
import { ground } from '../land';
import { Frame, hex } from '../mesher';
import { cover, front, panes, plan } from '../parade';
import { bench, chair, pot, spill, stool } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { along, bins, clear, cooler, deep, eaves, hang, lozenge, marks, put, strips, surround, tail, trough, way, type Fronted } from './north-kit';

// Darling Street, north side, from Mort Street west to the corner of Church Street.
const STREET: P2 = way([-524.2, -153.3], [-492.3, -130.9]), OUT: P2 = [-STREET[1], STREET[0]];
/** Which way the lots run back: those by Mort Street, by College Street, and by Church Street. */
const MORT = way([-492.3, -130.9], [-477.6, -158.8]), YARD = way([-505, -139.8], [-493.4, -163.2]), COLLEGE = way([-524.2, -153.3], [-512, -176.8]), CHURCH = way([-570.1, -185.7], [-557.6, -209.4]);
/** A spot `s` metres along the front from `a` and `d` out from it. */
const off = (a: P2, s: number, d: number): P2 => along(along(a, STREET, s), OUT, d);

const A293: P2 = [-500.9, -136.9], A297: P2 = [-508.9, -142.6], A305: P2 = [-524.2, -153.3], A309: P2 = [-540.5, -164.8], A311: P2 = [-543.5, -167], A313: P2 = [-552.2, -173.1], A321: P2 = [-570.1, -185.7];
const brick = '#866359', cap = '#94776b', cement = '#b8aca0', white = '#efeee8', black = '#2f3136';
/** What the four shops under one brick parapet share. */
const terrace = { h: 6.9, wall: 'brick', wc: brick, trim: cap, rc: '#b9b3ab', heads: 'flat', par: { h: 0.95 } } as const;

const EAST: Fronted[] = [
  { at: 'Chemist Warehouse', p: deep(A293, [-492.3, -130.9], 30, way(A293, [-487.3, -163.5]), MORT), h: 3.95, roof: 'hip', pitch: 0.16, wc: '#e6dcc6', rc: '#cfbd9b', trim: '#e2c94f', sc: [undefined, '#ebe5d6'],
    fronts: [{ from: 0.36, to: 0.98, c: '#d9bb3d', door: 0.3, fit: 'chemist', form: 'split' }], awn: { d: 2.2, y: 3, deep: 0.74, c: '#cfbd9b', edge: '#3b4b87', right: 8, text: 'Chemist Warehouse' }, right: ['', '', 1, 2],
    more(b, { f, w, m }) {
      for (const y of [2.96, 3.72]) m.box(f, 0, y, 2.22, w, y + 0.07, 2.26, '#e5cc4d', M.PLAIN, 'b');
      // The wall of crazy stone squares beside its door.
      const tones = ['#c9a596', '#b98f83', '#a99486', '#d3bda4', '#9d8b86', '#bfa99a'];
      for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) m.box(f, 0.05 + i * 0.42, k * 0.43, 0, 0.44 + i * 0.42, k * 0.43 + 0.4, 0.05, tones[Math.floor(b.rand() * 6)], M.STONE, 'btdlr');
      // Its yellow board on a post above the roof reads up and down the street.
      const o = f.at(w * 0.66, 0, -2.6), g = new Frame(o[0], o[1], o[2], -f.uz, f.ux);
      m.box(g, -0.09, 4, -0.09, 0.09, 5.4, 0.09, '#6d6f74', M.PLAIN, 'td');
      m.box(g, -1.5, 5.4, -0.14, 1.5, 6.4, 0.14, '#e5cc4d', M.PLAIN);
      for (const q of [g, new Frame(o[0], o[1], o[2], f.uz, -f.ux)]) b.signs.add(q, 0, 5.52, 0.16, 2.7, 0.76, 'Discount Chemist', '#e5cc4d', '#33396a');
    } },
  { at: '295 Darling Street', p: deep([-505, -139.8], A293, 19, YARD), h: 7.1, wc: '#8f898e', trim: '#7e797e', rc: '#e4e2dc', fronts: [{ from: 0.05, to: 0.95, c: '#34373c', door: 0.6, fit: 'glasses', form: 'recess' }], tile: '#86827f',
    awn: { d: 2.2, deep: 0.46, c: '#a3a9a4', edge: '#89918b', text: 'Bailey Nelson', fg: '#f4f2ea' }, more(_, { f, m, w }) { for (const x of [0.27, 0.74]) panes(m, f, w * x - 0.75, 4.3, w * x + 0.75, 6.1, 1, 1, '#34373c'); } },
  { at: '297 Darling Street', p: deep(A297, [-505, -139.8], 17, YARD), h: 6.9, roof: 'hip', pitch: 0.22, wc: '#f0efe9', trim: '#f7f5ee', rc: '#d7dad8', up: { code: 'ww', y: 3.65, high: 2 }, fronts: [{ from: 0.12, to: 0.9, c: '#454845', fit: 'bottles', tiles: ['#cdbd9f'] }],
    awn: { d: 2.2, c: '#e6e5df', edge: '#d6d6cf', text: 'Aēsop', fg: '#3c3d3c' }, more(_, { f, m, w }) { m.rod(f.at(w - 0.2, 0, 0.07), f.at(w - 0.2, 6.8, 0.07), 0.045, 0.045, '#e3e1da', 5); for (const x of [0.4, 0.68]) cooler(m, f, w * x, 3.6); } },
  { at: '299 Darling Street', p: deep([-512.5, -145.1], A297, 13, YARD), h: 6.85, wc: '#cbc7bb', trim: '#d8d4c9', rc: '#dedcd6', par: { h: 0.75, tops: 'ball' }, fronts: [{ from: 0.05, to: 0.95, c: '#eae9e3', door: 0.2, fit: 'hair' }],
    awn: { d: 2.2, deep: 0.5, c: '#d3d0c6', edge: '#f0efea', text: 'Toni & Guy', fg: '#2f3034' }, more(_, { f, m, w }) { panes(m, f, w / 2 - 0.95, 4.3, w / 2 + 0.95, 5.9, 3, 2, '#dcdad2'); cooler(m, f, 1, 3.65); } },
  { at: '301 Darling Street', p: deep([-516.4, -147.8], [-512.5, -145.1], 13, YARD), h: 7, wc: '#81848d', trim: '#8f929a', rc: '#a9adb0', par: { h: 0.75, tops: 'pier' }, up: { code: '.w.', trim: '#eceae4', high: 1.85 }, fronts: [{ from: 0.04, to: 0.5, c: '#eceae4', fit: 'hair', lead: '#c98f86', goods: ['board'] }, { from: 0.54, to: 0.96, c: '#f1efe9', door: 0, fit: 'papered' }],
    awn: { d: 2.2, c: '#cfccc3', edge: '#c24b42', text: 'Caravella Hair' }, more(_, { f, m }) {
      const p = [f.at(3.15, 0.1, 0.14), f.at(4.45, 0.1, 0.14)] as const; railing(m, p[0], p[1], 2.5, '#f1efe9', M.LATTICE); // the white trellis door
      cooler(m, f, 0.9, 3.6); cooler(m, f, 3.4, 5.9, 0.2);
    } },
  { at: '303 Darling Street', p: deep([-519.5, -150], [-516.4, -147.8], 13, COLLEGE), h: 7.1, wc: '#eae9e5', trim: '#f4f2ec', rc: '#595f6c', par: { h: 0.8, rail: true }, up: { code: '.w', high: 1.8 }, fronts: [{ from: 0.05, to: 0.95, c: '#ecebe6', fit: 'glasses', tiles: ['#5b6f8a', '#ecebe6'] }],
    awn: { d: 2.2, c: '#dcdcda', edge: '#e6e7ea', text: 'George & Matilda', fg: '#3b3d49' }, more(_, { f, m }) { cooler(m, f, 0.8, 3.6); } },
  // Bounce, white and square on the corner of College Street, its glass turned round the corner on black tiles.
  { at: '305 Darling Street', p: deep(A305, [-519.5, -150], 22, COLLEGE), h: 7.7, wc: '#eeede8', trim: '#dfddd6', rc: '#cbd5dc', up: { code: '.w.', trim: '#43454a', high: 1.8 }, fronts: [{ from: 0.02, to: 0.98, c: '#e6e6e3', door: 0.8, stall: black, fit: 'shoes', form: 'split', tiles: ['#33353a'] }], left: ['', 'w.w..w.', 1, 21],
    more(b, { f, l, m }) {
      eaves(b, f.oy, [along(A305, COLLEGE, 5.2), A305, [-519.5, -150]], { d: 2.6, y: 2.95, deep: 0.5, c: '#686a70', edge: '#393b41', names: [[0, 0.55, 'bounce', 1.6], [1, 0.45, 'bounce', 1.9]] });
      front(m, l, 17, 21.85, { c: '#e6e6e3', door: -1, stall: black });
      m.box(l, 16.9, -1.6, 0, 22, 0.05, 0.05, black, M.TILE, 'bd');
      for (const x of [3.4, 8.8, 13.6]) panes(m, l, x - 0.42, 0.2, x + 0.42, 1.7, 1, 2, '#5a5c61');
      m.rod(l.at(15.8, -1.4, 0.07), l.at(15.8, 7.6, 0.07), 0.045, 0.045, '#d9d7d0', 5);
    } },
  // ── West of College Street ───────────────────────────────────────────────
  { at: '307–309 Darling Street', p: deep(A309, [-534.3, -160.5], 22, COLLEGE), h: 3.9, wc: '#4e5159', trim: '#5f626a', rc: '#a9adae', fronts: [{ from: 0.03, to: 0.47, c: black, kind: 'fold', fit: 'homewares' }, { from: 0.53, to: 0.97, c: black, door: 0.3, fit: 'cards' }],
    awn: { d: 2.6, y: 2.9, c: '#62656d', edge: '#383a41', text: 'Art Gallery' }, more(_, { r, m, f, w }) { m.box(r, 0, -2.8, 0, 22, 3.95, 0.05, '#4e5159', M.BOARD, 'bdt'); m.box(f, 0, 3.35, 0, w, 3.9, 0.05, '#4e5159', M.BOARD, 'bt'); } },
  { at: '311 Darling Street', p: deep(A311, A309, 15, COLLEGE), h: 4.2, wc: '#5b5552', trim: '#6d6662', rc: '#eceae5', fronts: [{ from: 0.04, to: 0.96, c: '#38312f', kind: 'fold', fit: 'cafe', goods: ['board'] }], awn: { d: 2.6, y: 2.85, c: '#e9e7e1', edge: '#dcd9d1' }, names: [['Darling Kebabs', 0.5, 3.75, 3.8, 0.9, '#b93f35', '#f7e7c4']] },
  // Two shops under one tall white parapet, with an iron gate between them.
  { at: '313–315 Darling Street', p: deep(A313, A311, 10, COLLEGE), h: 6.9, wc: white, trim: '#ddd6c0', rc: '#e9e8e3', sc: [undefined, '#a4a8ae'], par: { h: 1.55, tops: 'pier', ped: 'arch', w: 4.2 }, up: { code: 'w...w', trim: '#7f6153', high: 1.8 }, tile: '#e6e4dc', bands: [[6.3, 0.08]],
    fronts: [{ from: 0.02, to: 0.4, c: '#dcdad2', door: 0.75, stall: '#55605a', fit: 'clothes', lead: '#a9bcae' }, { from: 0.55, to: 0.98, c: '#e9e7e0', door: 0, stall: '#6b7672', fit: 'bottles', form: 'recess', tiles: ['#7f9a90', '#e9e7e0'] }],
    more(b, { f, w, m, r }) {
      arched(m, f, w * 0.475, 0, 1.15, 2.7, 0.03, '#f1efe8', { door: '#43464b' });
      for (const x of [0.6, w - 3.1]) m.box(f, x, 7.35, 0, x + 2.5, 8.15, 0.05, '#a7a888', M.RENDER, 'b');
      cover(b, f, 0, w * 0.47, { d: 2.2, c: '#a5674f', edge: '#dddce6' });
      cover(b, f, w * 0.47, w, { d: 2.2, c: '#a5674f', edge: '#b4545c', text: 'Body Library' });
      hang(b, f, w * 0.24, 'Arabella', '#ecebe5', '#34363a'); hang(b, f, w * 0.7, 'Body Library', '#7c4046');
      // Its side wall steps down towards the back above the kebab shop.
      for (const [x0, x1, y] of [[0, 3.4, 8.5], [3.4, 6.8, 7.95], [6.8, 10, 7.4]]) m.box(r, x0, 6.8, -0.25, x1, y, 0.03, '#a4a8ae', M.RENDER, 'd');
    } },
  // Four shops in brown brick; the nearest has had its front painted grey.
  { ...terrace, at: '317 Darling Street', p: deep([-556.9, -176.4], A313, 13, CHURCH), wall: 'render', wc: '#8c929b', par: { h: 0.95, c: brick }, heads: undefined, up: { code: 'ww', from: 0.2, to: 0.8, trim: '#f1efe9', high: 1.8 }, fronts: [{ from: 0.04, to: 0.96, c: '#e6e3da', door: 0.3, fit: 'hair', form: 'bay' }],
    awn: { d: 2.2, y: 2.95, c: '#4a4c50', edge: black, text: 'Beauté Lash & Nails', fg: '#dccfa4' } },
  { ...terrace, at: '319 Darling Street', p: deep([-561.6, -179.7], [-556.9, -176.4], 13, CHURCH), up: { code: 'W', trim: '#dcd8ce' }, fronts: [{ from: 0.04, to: 0.96, c: black, door: 0.7, form: 'counter', tiles: ['#f1efe6', '#b5483e'], hang: ['Butcher', '#34694f', '#f1ede2'] }], awn: { d: 2.2, y: 2.9, c: '#4f6b5c', edge: '#34694f', text: 'Quality Meats' },
    more(_, { f, m, w }) { lozenge(m, f, 0.9, 7.4, 0.22, cement); lozenge(m, f, w - 0.9, 7.4, 0.22, cement); surround(m, f, w / 2, 4.5, 1.7, 1.85, cement); cooler(m, f, w / 2 - 0.5, 3.6); cooler(m, f, w / 2 + 0.5, 3.6); } },
  { ...terrace, at: '321B Darling Street', p: deep([-565.6, -182.6], [-561.6, -179.7], 13, CHURCH), rc: '#8f8b88', up: { code: 'w.w', trim: '#dcd8ce' }, fronts: [{ from: 0.03, to: 0.97, c: black, kind: 'fold', fit: 'fruit' }], awn: { d: 2.2, y: 2.9, c: '#4a4c50', edge: '#3f4247', text: 'Living Daily' },
    more(_, { f, m, w }) { m.box(f, w / 2 - 1.2, 7.15, 0, w / 2 + 1.2, 7.65, 0.04, cement, M.RENDER, 'b'); } },
  { ...terrace, at: '321A Darling Street', p: deep(A321, [-565.6, -182.6], 13, CHURCH), rc: '#ecebe6', up: { code: 'w.w', trim: '#ecebe6', high: 1.9 }, fronts: [{ from: 0.06, to: 0.96, c: '#2c2e33', door: 0.75, fit: 'fish', form: 'counter' }], left: ['', '.w..w', 0.5, 12],
    more(b, { f, m, w, l }) {
      eaves(b, f.oy, [along(A321, CHURCH, 4.2), A321, [-565.6, -182.6]], { d: 2.6, y: 2.95, deep: 0.55, c: '#5c6b93', edge: '#33437f', fg: '#e7c550', names: [[0, 0.5, 'Sushi Man', 2], [1, 0.5, 'Sushi Man', 3]] });
      front(m, l, 9.4, 12.8, { c: '#2c2e33', door: -1 });
      m.box(l, 9.3, -1.3, 0, 13, 0.05, 0.05, '#3b3d44', M.RENDER, 'bd');
      b.signs.add(f, w * 0.45, 2.5, 0.2, 3.6, 0.36, 'Sushi Man', '#33437f', '#e7c550');
      m.rod(f.at(0.1, 0, 0.1), f.at(0.1, 2.95, 0.1), 0.05, 0.05, '#e3bf49', 6); m.rod(f.at(0.9, 3.5, 0.1), f.at(0.9, 6.7, 0.1), 0.05, 0.05, '#d8d4ca', 5);
      const o = f.at(-0.05, 0, 0.1), g = new Frame(o[0], o[1], o[2], -f.uz, f.ux); // the upright blue sign at the corner
      m.box(g, 0, 4.1, -0.07, 0.85, 6.2, 0.07, '#33437f', M.PLAIN);
      for (const q of [0, 1]) { const k = q ? new Frame(o[0], o[1], o[2], f.uz, -f.ux) : g, x = q ? -0.42 : 0.42; b.signs.add(k, x, 5.5, 0.085, 0.76, 0.34, 'Sushi', '#33437f', '#e7c550'); b.signs.add(k, x, 4.35, 0.085, 0.76, 0.34, 'Man', '#33437f', '#e7c550'); lozenge(m, k, x, 5.05, 0.24, '#c94b3e', 0.07); }
      lozenge(m, f, 1, 7.4, 0.22, cement); lozenge(m, f, w - 1, 7.4, 0.22, cement);
    } },
  // Lower rooms out the back.
  tail(A297, [-505, -139.8], YARD, 17, 24, 3.4, '#e6e3da', '#eceae5'), tail([-512.5, -145.1], A297, YARD, 13, 23, 3.6, '#ddd8cc', '#e6e4de'), tail([-516.4, -147.8], [-512.5, -145.1], YARD, 13, 21, 3.4, '#c9c6be', '#b7bbbd'), tail([-519.5, -150], [-516.4, -147.8], COLLEGE, 13, 20, 3.3, '#e3e1da', '#d3d6d6'),
  tail(along(A313, STREET, 1.5), along(A313, STREET, 8), COLLEGE, 10, 17, 3.4, '#d3d0c8', '#b9c6cf'), tail([-556.9, -176.4], A313, CHURCH, 13, 23, 3.8, '#d6d2c8', '#aeb1b2'), tail([-561.6, -179.7], [-556.9, -176.4], CHURCH, 13, 24, 4, '#dcd8ce', '#eceae5'),
  tail([-565.6, -182.6], [-561.6, -179.7], CHURCH, 13, 21, 3.8, '#c9c4ba', '#8d8a88'), tail(A321, [-565.6, -182.6], CHURCH, 13, 21, 3.9, '#d9cfc0', '#e9e7e1'),
];

// ── 323: the flats and offices at the corner of Church Street ───────────────
/** Four storeys of blond brick and strip windows between blue columns, under a red rim, on a white base of breeze blocks. */
export const CORNER: P2[] = [[-592.6, -194.3], [-583.7, -192.4], [-573.4, -212], [-582.4, -216.7]];
function* no323(b: Brush) {
  const [a, e, R, L] = CORNER, l = way(a, L), r = way(e, R), m = b.chunks.at(-584, -203), { signs } = b;
  const g0 = Frame.wall(...a, ...e, 0), mid = g0.at(4.5, 0, 0.4), y0 = ground(mid[0], mid[2]), f = Frame.wall(...a, ...e, y0), w = Math.hypot(e[0] - a[0], e[1] - a[1]), rf = Frame.wall(...e, ...R, y0);
  const T = 1.25, wall = '#e9e8e2', blue = '#93b2d6', red = '#c2574a', blond = '#c9b48d', V = ([x, z]: P2, h: number) => [x, y0 + h, z] as [number, number, number];
  const face = (p: P2, q: P2, lo: number, hi: number, c: string, kind: number) => { const g = Frame.wall(...p, ...q, y0); m.box(g, 0, lo, -0.02, Math.hypot(q[0] - p[0], q[1] - p[1]), hi, 0, c, kind, 'btdlr'); return g; };

  // The base, notched at its left end for a flight of brown brick steps.
  const s0 = 0.5, s1 = 4.3, run = 2.3, n0 = f.at(s0, 0, 0), n1 = f.at(s1, 0, 0), i0 = f.at(s0, 0, -run), i1 = f.at(s1, 0, -run), P = (v: number[]): P2 => [v[0], v[2]];
  face(a, P(n0), -3, T, wall, M.RENDER); face(P(n0), P(i0), -1, T, wall, M.RENDER); face(P(i0), P(i1), -1, T, wall, M.RENDER); face(P(i1), P(n1), -1, T, wall, M.RENDER); face(P(n1), e, -3, T, wall, M.RENDER); face(e, R, -4, T, wall, M.RENDER); face(R, L, -4, T, wall, M.RENDER); face(L, a, -3, T, wall, M.RENDER);
  const deck = '#b9aa98';
  m.poly([V(P(n1), T), V(e, T), V(R, T), V(P(i1), T)], deck, M.RENDER, undefined, [0, 1, 0]); m.poly([V(P(i0), T), V(P(i1), T), V(R, T), V(L, T)], deck, M.RENDER, undefined, [0, 1, 0]); m.poly([V(a, T), V(P(n0), T), V(P(i0), T), V(L, T)], deck, M.RENDER, undefined, [0, 1, 0]);
  for (let k = 0; k < 7; k++) m.box(f, s0, -0.3, -run, s1, (T * (k + 1)) / 7, -(run * k) / 7, k % 2 ? '#8d5c49' : '#96654f', M.BRICK, 'bdlr');
  // Panels of breeze blocks, and the way in to the cars, down where Church Street drops away.
  const screen = (g: Frame, x0: number, x1: number, lo: number, hi: number) => { m.box(g, x0, lo, 0, x1, hi, 0.03, '#a9a69e', M.RENDER, 'bdt'); railing(m, g.at(x0, lo, 0.05), g.at(x1, lo, 0.05), hi - lo, '#f5f3ec', M.LATTICE); };
  screen(f, 5, w - 0.5, 0.15, T - 0.12); screen(rf, 0.8, 3.4, -0.4, T - 0.15); screen(rf, 4, 7.2, -0.9, T - 0.15); screen(rf, 13.2, 16.6, -1.7, T - 0.15); screen(rf, 17.2, 20.4, -2.1, T - 0.15);
  m.box(rf, 8, -2.4, 0, 12.6, 0.85, 0.04, '#46474c', M.PLAIN, 'bd'); m.box(rf, 7.8, 0.85, 0, 12.8, 1.05, 0.12, '#dcdad2', M.PLAIN, 'b');
  // A rail round the terrace.
  const rail = (p: P2, q: P2, lo = T) => railing(m, V(p, lo), V(q, lo), 0.98, '#dfe2e3', M.BARS);
  rail(P(n1), e); rail(e, R); rail(P(i1), P(n1)); rail(a, P(n0));
  for (const x of [s0 + 0.1, s1 - 0.1]) { m.rod(f.at(x, 0.95, 0.05), f.at(x, T + 0.95, -run), 0.03, 0.03, '#eef0ee', 5); for (const t of [0.05, 0.5, 0.95]) m.rod(f.at(x, T * t, -run * t), f.at(x, T * t + 0.95, -run * t), 0.022, 0.022, '#eef0ee', 4); }
  yield;

  // The tower stands back from both streets.
  const A2 = along(a, l, 2.7), E2: P2 = [-583.6, -195.4], R2 = along(E2, r, 14.5), L2 = along(A2, l, 15), y1 = T + 3, top = y1 + 3 * 2.85;
  const sides: [P2, P2, number][] = [[A2, E2, 3], [E2, R2, 5], [R2, L2, 0], [L2, A2, 4]];
  for (const [i, [p, q, bays]] of sides.entries()) {
    const g = face(p, q, T, top, blond, M.BRICK), len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (bays) strips(m, g, 0, len, y1, 3, bays, blue);
    m.box(g, -0.35, top - 0.02, -0.3, len + 0.35, top + 0.36, 0.42, red, M.PLAIN);
    if (i < 2) {
      front(m, g, i ? 0.3 : 0.4, len - 0.3, { c: '#3a3d42', door: i ? 0.4 : 0.2, top: 2.55 }, T);
      m.box(g, 0, T + 2.62, 0, len, y1, 0.06, '#d9d8d1', M.RENDER, 'b');
      lean(m, g, -0.1, len + 0.1, y1 + 0.3, i ? 1.1 : 2.4, 0.45, '#b9654c', '#c8703f'); // the rusty canopy over the terrace
    }
    yield;
  }
  m.poly([V(A2, top + 0.3), V(E2, top + 0.3), V(R2, top + 0.3), V(L2, top + 0.3)], '#e6e5df', M.RENDER, undefined, [0, 1, 0]);
  const c = Frame.wall(...A2, ...E2, y0), W = Math.hypot(E2[0] - A2[0], E2[1] - A2[1]);
  m.box(c, W - 0.75, y1 + 1.4, 0.1, W - 0.1, top - 1.2, 0.34, '#ecebe6', M.PLAIN);
  signs.add(c, W * 0.66, y1 - 0.24, 2.46, 2.6, 0.3, 'Dry Cleaning', '#d08a43', '#4a3428');
  // Lower rooms and a roof garden behind.
  const back = deep(along(L2, l, 0), along(R2, r, 0), 0, l), bk: P2[] = [back[0], back[1], along(R2, r, 4.5), along(L2, l, 6.5)];
  bk.forEach((p, i) => face(p, bk[(i + 1) % 4], T, T + 2.9, '#ddd9cd', M.RENDER));
  m.poly(bk.map((p) => V(p, T + 2.9)), '#a9b08f', M.RENDER, undefined, [0, 1, 0]);
  b.solids.push({ p: CORNER, top: y0 + top });
  // Plants along the terrace.
  for (const [x, z] of [[5.4, -0.5], [6.8, -0.5], [8.2, -0.5]]) { const p = f.at(x, T + 0.35, z); b.leaves.clump(p, [0.5, 0.4, 0.3], 9, 0.34, ['#6c8a55', '#93ab62'].map(hex), b.rand, 0.6); }
}

/** Crates of fruit and flowers stepped up against a shop. */
function stall(b: Brush, at: P2, w: number) {
  const f = new Frame(at[0], ground(...at), at[1], ...STREET), m = b.chunks.at(...at), fruit = ['#d8743f', '#c9483f', '#dcb84a', '#8fae55', '#a65f8a', '#7f9c5c'];
  for (let k = 0; k < 2; k++) {
    m.box(f, -w / 2, 0, -0.35 - k * 0.45, w / 2, 0.5 + k * 0.32, 0.05 - k * 0.45, '#5d4a3c', M.BOARD, 'd');
    for (let i = 0; i < Math.round(w / 0.55); i++) m.box(f, -w / 2 + i * 0.55 + 0.04, 0.5 + k * 0.32, -0.32 - k * 0.45, -w / 2 + i * 0.55 + 0.51, 0.62 + k * 0.32, 0.02 - k * 0.45, fruit[(i * 5 + k * 3) % 6], M.STONE, 'd');
  }
  b.solids.push({ p: [f.at(-w / 2, 0, 0.1), f.at(w / 2, 0, 0.1), f.at(w / 2, 0, -0.9), f.at(-w / 2, 0, -0.9)].map((v): P2 => [v[0], v[2]]), top: f.oy + 0.9 });
}

function footpath(b: Brush) {
  const { chunks, discs } = b, m = chunks.at(-520, -150), n = chunks.at(-556, -176), shops = Math.atan2(-OUT[1], -OUT[0]);
  bins(b, ...off(A293, 1.2, 2.7), STREET); bins(b, ...off(A313, 8.2, 2.7), STREET); bins(b, ...off(A321, 10.6, 2.7), STREET, ['#3f5a4b']);
  trough(b, ...off(A297, 0.8, 1.6), STREET); trough(b, ...off(A297, 3.6, 1.6), STREET);
  // Under the big tree by the kebab shop: a long seat, a white table and yellow stools.
  const [sx, sz] = off(A311, 1.2, 2.15); bench(m, sx, sz, shops, 1.9, '#7d5a48', '#4a4b4f'); discs.push([sx, sz, 0.7]);
  const [tx, tz] = off(A311, 1.9, 0.75), ty = ground(tx, tz); m.rod([tx, ty, tz], [tx, ty + 0.72, tz], 0.03, 0.03, '#6d6c6a', 5); m.box(new Frame(tx, ty, tz, ...STREET), -0.5, 0.72, -0.28, 0.5, 0.77, 0.28, '#e6e3d9', M.PLAIN);
  for (const s of [-0.75, 0.75]) stool(m, ...off(A311, 1.9 + s, 0.75), '#dfb63f', 0.45);
  discs.push([tx, tz, 0.6]);
  // Sushi Man's counter and pale chairs; the produce next door; a seat by their tree.
  const [cx, cz] = off(A321, 1.9, 0.62), cy = ground(cx, cz); n.box(new Frame(cx, cy, cz, ...STREET), -1.4, 0.76, -0.16, 1.4, 0.82, 0.16, '#d9b27c', M.PLAIN);
  for (const s of [0.8, 1.7, 3]) chair(n, ...off(A321, s, 1.15), shops, '#dcb67c');
  discs.push([cx, cz, 0.5]);
  stall(b, off(A321, 7.4, 0.35), 3.2);
  for (const s of [6, 9.4]) { const p = off(A321, s, 0.7); pot(b, p[0], ground(...p), p[1], 0.3); }
  const [bx, bz] = off(A321, 8, 2.75); bench(n, bx, bz, shops, 1.8, '#7d5a48', '#4a4b4f'); discs.push([bx, bz, 0.7]);
  for (const [s, c] of [[10.2, '#8a5a3c'], [10.9, '#c9a06a']] as const) { const p = off(A321, s, 0.55); n.box(new Frame(p[0], ground(...p), p[1], ...STREET), -0.25, 0, -0.2, 0.25, 0.95, 0.2, c, M.BOARD, 'd'); }
  // Clothes racks outside Arabella.
  const rx = off(A313, 2, 0.8), ry = ground(...rx), g = new Frame(rx[0], ry, rx[1], ...STREET);
  for (const s of [-0.7, 0.7]) n.rod(g.at(s, 0, 0), g.at(s, 1.35, 0), 0.02, 0.02, '#6d6c6a', 4);
  n.rod(g.at(-0.7, 1.35, 0), g.at(0.7, 1.35, 0), 0.02, 0.02, '#6d6c6a', 4);
  ['#a65a62', '#d8cdb9', '#7d8fa8', '#c98f7a', '#5f6672', '#dcd6c8'].forEach((c, i) => n.box(g, -0.6 + i * 0.2, 0.45, -0.2, -0.52 + i * 0.2, 1.3, 0.2, c, M.PLAIN));
  discs.push([rx[0], rx[1], 0.6]);
  // The phone box round the corner in Church Street.
  const p: P2 = [-570.1, -189.3], q = new Frame(p[0], ground(...p), p[1], ...CHURCH), k = chunks.at(...p);
  k.box(q, -0.48, 0, -0.48, 0.48, 2.25, 0.48, '#3b3d42', M.PLAIN, 'd'); glass(k, q, -0.38, 0.6, 0.38, 1.9, 0.5); glass(k, new Frame(p[0], q.oy, p[1], -q.ux, -q.uz), -0.38, 0.6, 0.38, 1.9, 0.5);
  discs.push([p[0], p[1], 0.65]);
  spill(b, ...off(A321, 6.4, 0.4), 2.2, [0.5, 0.35, 0.3], ['#7f9c5c', '#a3b46a'], 8);
}

export const NORTH: Part = {
  trees: [
    // The elm on the build-out at College Street, and the two at the corner by Sushi Man.
    [-541, -157.4, 6.2, 'leafy', -542.2, -160.4], [-566.4, -179.6, 5, 'leafy', -566.2, -179.2], [-569.4, -196, 3.5, 'fig', -567.3, -195.6],
    // Two dark-leaved street trees in front of the flats.
    [-585.6, -189, 4.9, 'fig', -587.4, -190.2], [-578, -194.8, 3.8, 'fig', -579.2, -195.4],
  ],
  marks: [...marks(EAST), { x: -588.2, z: -193.4, at: '323 Darling Street' }], plans: [...EAST.map(plan), { p: CORNER, c: '#e6e5df' }],
  open: [...clear(along(A305, COLLEGE, 23), A305, [-492.3, -130.9]), ...clear(along(A321, CHURCH, 21), A321, [-534.3, -160.5], along([-534.3, -160.5], COLLEGE, 24)), ...clear(CORNER[3], CORNER[0], CORNER[1], CORNER[2])],
  *build(b) { yield* put(b, EAST); yield* no323(b); footpath(b); },
};
