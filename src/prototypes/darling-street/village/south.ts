import { balcony, bays, chimney, gable, glass, lean, plate, railing, sash } from '../kit';
import { ground, strip } from '../land';
import { Frame, mixHex } from '../mesher';
import { cover, mark, plan, shop, urn, type Front, type Shop } from '../parade';
import { pot, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';

const CREAM = '#ece5cf', DARK = '#35373c', LEAF = ['#7f9c5c', '#93ab62', '#6c8a55'];

// ── From the Unity Hall to Little Darling Street ────────────────────────────
/** 296: tall and cream, with battlements. */
const S296: Shop = {
  at: '296 Darling Street', p: [[-494.6, -107.7], [-498.6, -110.6], [-501.7, -96.6], [-497.9, -95]], h: 8.7, wc: '#eee6cd', trim: '#f6f1e2', rc: '#c9ccc8', sc: ['#e4dcc4', '#e6dec6'],
  up: [{ code: 'ww', y: 3.7, high: 2.1 }, { code: 'pp', y: 6.4, high: 1.6 }], fronts: [{ from: 0.05, to: 0.95, c: '#4a4d52', door: 0.8, stall: '#8d8a86', fit: 'homewares', form: 'recess', tiles: ['#7f8f86', '#e6dcc4'] }],
  awn: { d: 3.7, c: '#dfe0dc', edge: '#d8d5ca' },
};
/** 298: a pale front behind a balcony hung with blue canvas. */
const S298: Shop = {
  at: '298 Darling Street', p: [[-498.6, -110.6], [-503.4, -114], [-506.2, -101.6], [-500.8, -99.5]], h: 6.7, wc: '#dfe5e8', trim: '#f4f2ea', rc: '#8f9ba4', up: 'ff', par: { h: 0.8, ped: 'tri', w: 2.6 },
  fronts: [{ from: 0.04, to: 0.55, c: '#33405e', door: 0.9, fit: 'clothes', form: 'recess' }, { from: 0.6, to: 0.96, c: DARK, kind: 'fold', fit: 'cafe' }],
};
/** 300: a terrace turned shop, its black lace balcony standing over the footpath on thin posts. */
const S300: Shop = {
  at: '300 Darling Street', p: [[-503.4, -114], [-509.2, -118.2], [-509.3, -103.4], [-504.4, -102.6]], h: 6.8, wc: '#c9c5bb', trim: '#efe9dc', rc: '#8d99a3', roof: 'hip', pitch: 0.6, sc: ['#bdb8ae', '#c4bfb4'], up: 'fff',
  fronts: [{ from: 0.03, to: 0.56, c: '#2f3136', door: 0.75, stall: '#2f3136', fit: 'bread', goods: ['board'], hang: ['Sourdough', '#33353b', '#f1ede2'] }, { from: 0.68, to: 0.94, c: '#3d3a38', kind: 'fold', top: 2.5, fit: 'office' }], chim: [[0.96, 5]],
};
/** 302: sky blue and white, one big gable between two shoulders. */
const S302: Shop = {
  at: '302 Darling Street', p: [[-509.2, -118.2], [-516.4, -123.5], [-515.6, -100.8], [-510.5, -99]], h: 5.7, wc: '#a9d9dd', trim: '#f4f4ec', rc: '#e9ebe8', sc: ['#c8d8d6', '#d9dedb'],
  up: { code: 'WWW', y: 3.55, high: 1.1, panes: 2 }, fronts: [{ from: 0.03, to: 0.38, c: '#d9dcda', stall: '#e4e2da', door: 0.99, fit: 'hair', lead: '#b9a3cf' }, { from: 0.44, to: 0.9, c: '#e2e0d8', stall: '#5d4a44', door: -1, fit: 'bottles' }],
  awn: { d: 3.7, c: '#dcdcd8', edge: '#7a58a6', deep: 0.5, text: 'BALMAIN  Nail & Beauty Lounge' },
};
/** 304: lilac, with one wide window under a balustrade and a curved pediment. */
const S304: Shop = {
  at: '304 Darling Street', p: [[-516.4, -123.5], [-520.4, -126.3], [-519.6, -105.6], [-515.5, -105.5]], h: 7.2, wc: '#d8dae8', trim: '#e9e9ee', rc: '#b9bfc3', fronts: [{ from: 0.03, to: 0.66, c: '#26272b', kind: 'fold', fit: 'cafe', goods: ['bench'] }, { from: 0.7, to: 0.96, c: '#2b2c31', door: 0.5, fit: 'bread' }],
  tile: '#33343a', par: { h: 1.25, rail: true, ped: 'arch', w: 2.4, at: 0.36 }, bands: [[6.5, 0.1]], awn: { d: 3.8, c: '#8f9298', edge: '#6b6e75', deep: 0.52, text: 'BONFIRE BREAD' },
};
/** 306: butter yellow, its single window under a little hood. */
const S306: Shop = {
  at: '306 Darling Street', p: [[-520.4, -126.3], [-524.6, -129.3], [-524.3, -106.7], [-520.2, -106.6]], h: 7.2, wc: '#f0e8b8', trim: '#efe6c4', rc: '#8f979c', par: { h: 1.25, rail: true, ped: 'tri', w: 2.4, at: 0.6 }, bands: [[6.5, 0.1]],
  tile: '#37383d', fronts: [{ from: 0.05, to: 0.95, c: '#2b2c31', door: 0.15, stall: '#a4733f', fit: 'cafe', form: 'counter', goods: ['stools'] }], awn: { d: 3.7, c: '#dfe0dc', edge: '#e6e6e1', deep: 0.5, text: 'Coffee on Darling', fg: '#5b6066' },
};
/** 308–310: brick of the 1970s; a ribbon of brown glass under a skirt of tiles. */
const S308: Shop = {
  at: '308–310 Darling Street', p: [[-524.6, -129.3], [-537.2, -138.5], [-537.9, -118.6], [-524.6, -118.2]], h: 6.4, wall: 'brick', wc: '#8d6a58', trim: '#d6d0c0', rc: '#b3ad7c', rk: 'iron',
  tile: '#3a3b40', fronts: [{ from: 0.02, to: 0.3, c: '#2f3035', kind: 'roller' }, { from: 0.33, to: 0.64, c: '#d8d6ce', stall: '#8a8780', fit: 'papered' }, { from: 0.67, to: 0.98, c: '#c9c6bc', stall: '#b9b4a8', fit: 'office' }],
  awn: { d: 3.7, c: '#b7b184', edge: '#d3d1c7', deep: 0.45, posts: '#4a4a4c' },
};
/** 312: bare cement with a low gable; brick steps go up its far side. */
const S312: Shop = {
  at: '312 Darling Street', p: [[-537.2, -138.5], [-543.3, -142.9], [-545.4, -118.6], [-538.2, -118.6]], h: 6.2, wc: '#d8d3c4', trim: '#cfc9b9', rc: '#eceae4', sc: ['#d0cabb', '#c9c2b2'], tile: '#8d6a5a',
  fronts: [{ from: 0.06, to: 0.52, c: '#2b2c31', door: 0.95, fit: 'bottles', lead: '#9db87c', goods: ['crates'] }, { from: 0.56, to: 0.92, c: '#2b2c31', door: -1, fit: 'homewares' }], awn: { d: 3.6, c: '#a5674c', edge: '#303237', deep: 0.6, text: "Nature's Energy" },
};
/** 330: the white corner by the crossing, with a barber on the ground floor. */
const S330: Shop = {
  at: '330 Darling Street', p: [[-588.7, -173.3], [-598.6, -175.6], [-601.1, -162.3], [-590.7, -161.8]], h: 7, wc: '#eef0f1', trim: '#f7f7f4', rc: '#b9bdbf', rk: 'iron', sc: ['#eceef0', '#e4e4e2'],
  up: { code: 'ww.ww', high: 1.7 }, bands: [[3.75, 0.12], [6.2, 0.1]], par: { h: 1, ped: 'curl', w: 3.2, tops: 'pier' }, quoins: '#f6f6f2',
  fronts: [{ from: 0.04, to: 0.46, c: '#2c2d32', door: 0.99, stall: '#e4e4e0', fit: 'hair', form: 'recess', tiles: ['#f1efe8', '#3b4a63'] }, { from: 0.54, to: 0.96, c: '#33404a', door: 0.1, stall: '#3a4650', fit: 'cards', goods: ['board'] }],
  awn: { d: 3.6, c: '#d6d9d8', edge: '#d9dbda', kind: 'lean', drop: 0.75, deep: 0.26 }, chim: [[0.06, 11.4]],
};

// ── Along from the gum tree to the corner of Montague Street ────────────────
const S346: Shop = {
  at: '346 Darling Street', p: [[-668.2, -191.1], [-673.5, -192.3], [-676.2, -178.3], [-670.9, -177]], h: 7.6, wc: '#d3d1c7', trim: '#e9e5d9', rc: '#a9aeb0', sc: ['#cfccc1', '#c9c6bb'],
  up: { code: 'ww', y: 4.1, high: 2.3 }, heads: 'arch', bands: [[3.9, 0.1], [7, 0.14]], fronts: [{ from: 0.05, to: 0.7, c: '#f3f1ea', door: -1, stall: '#f3f1ea', fit: 'homewares', form: 'bay' }, { from: 0.76, to: 0.95, c: '#2c2d32', door: 0.5, goods: ['board'] }],
  awn: { d: 3.4, c: '#efeee9', edge: '#f1efe8', deep: 0.6, fg: '#2c2d32', text: 'MECQUE' },
};
const S348: Shop = {
  at: '348 Darling Street', p: [[-673.5, -192.3], [-677.8, -193.3], [-681.6, -174.6], [-677.3, -173.6]], h: 6.8, wc: '#d9d3c4', trim: '#efe9dc', rc: '#c9ccc8', roof: 'hip', pitch: 0.5, up: 'ff',
  fronts: [{ from: 0.06, to: 0.94, c: '#565a5e', door: 0.99, stall: '#c9c6bc', fit: 'homewares', lead: '#c9a06a', goods: ['pots'] }],
};
/** 350–352: a white timber balcony the width of two shops, right out to the kerb. */
const S350: Shop = {
  at: '350–352 Darling Street', p: [[-677.8, -193.3], [-688, -195.6], [-693, -170.6], [-683, -168.2]], h: 7, wc: '#efe6cc', trim: '#f4f1e6', rc: '#eceae4', sc: ['#efe7d0', '#f0e7cf'], up: 'fffff',
  tile: '#8f979d', fronts: [{ from: 0.03, to: 0.42, c: '#2c2d32', kind: 'fold', fit: 'bar' }, { from: 0.5, to: 0.97, c: '#a9c0c4', door: 0.5, stall: '#8f979d', fit: 'homewares', form: 'split', goods: ['mat'] }],
};
const S362: Shop = {
  at: '362 Darling Street', p: [[-707.4, -199.8], [-712, -200.9], [-714.6, -189.6], [-710, -188.4]], h: 6.7, wc: '#ece6d2', trim: '#f4efe0', rc: '#b5c2b2', rk: 'iron', sc: ['#c9d3bd', '#e4dec9'],
  up: 'ww', par: { h: 0.7, ped: 'tri', w: 3.4 }, tile: '#33343a', fronts: [{ from: 0.05, to: 0.95, c: '#26272b', kind: 'fold', fit: 'cafe' }], names: [["Dolly's Açaí", 0.5, 2.78, 2.6, 0.34, '#2b2c31', '#ef9ac8']],
  awn: { d: 3.5, c: '#5a5d63', edge: '#2b2c31', kind: 'lean', deep: 0.5, drop: 0.5, text: "Dolly's Açaí", fg: '#f0a3cb' },
};
const S364: Shop = {
  at: '364 Darling Street', p: [[-712, -200.9], [-716.7, -201.9], [-719.3, -190.6], [-714.6, -189.6]], h: 6.7, wc: '#dcb9da', trim: '#ecdcec', rc: '#b5c2b2', rk: 'iron', up: 'ww', par: { h: 1.05, ped: 'block', w: 2 },
  piers: '#d3acd2', fronts: [{ from: 0.06, to: 0.94, c: '#7d4f8a', door: 0.12, stall: '#c79ac8', fit: 'homewares', form: 'bay', lead: '#d7b4dc', goods: ['pots'] }], awn: { d: 3.6, c: '#c9d48a', edge: '#c8d862', deep: 0.6, text: 'JOHNSTON & BELL', fg: '#4d5a34' },
};
const SHOPS = [S296, S298, S300, S302, S304, S306, S308, S312, S330, S346, S348, S350, S362, S364];

/** 314–322: a long row of shops behind one green-cream front of the 1920s, with two humps in its parapet. */
const ROW: Shop = {
  at: '314–322 Darling Street', p: [[-546.4, -145.1], [-578.3, -168.2], [-580.9, -169.5], [-583.8, -155.4], [-553.5, -134.4], [-547.2, -133]], h: 6.9, wc: '#e2e5cf', trim: '#eceddc', rc: '#f1f0ea', sc: ['#dfe0cc', '#e4e3cf'], par: { h: 0.95 },
  fronts: ([['#35574a', '#33554a', { fit: 'toys', door: 0.95, lead: '#e0a24e' }], ['#33504a', '#33554a', { fit: 'shoes', door: 0.1, form: 'recess' }], ['#2f4b43', '#2f4b43', { fit: 'cafe', door: 0.95, form: 'counter', goods: ['board'] }], ['#3a3b40', '#33554a', { fit: 'clothes', door: 0.1, tiles: ['#46685a', '#dfe3cf'] }],
    ['#7d3a44', '#6b3a40', { fit: 'books', door: 0.5, form: 'recess', goods: ['rack'], hang: ['Books', '#6b3a40', '#f3e6c4'] }], ['#33343a', '#33343a', { fit: 'office', door: 0.1 }], ['#35574a', '#33554a', { fit: 'homewares', door: 0.95, lead: '#a9c08a', goods: ['pots'] }], ['#b0364f', '#33554a', { fit: 'toys', door: 0.1, form: 'bay' }]] as [string, string, Partial<Front>][])
    .map(([c, stall, more], k) => ({ from: k / 8 + 0.008, to: (k + 1) / 8 - 0.012, c, stall, ...more })),
};
function row(b: Brush) {
  const { f, w, m } = shop(b, ROW), W = w / 8;
  // Square windows in thick white frames, in twos.
  for (let k = 0; k < 8; k++) for (const e of [0.3, 0.7]) {
    const x = (k + e) * W, big = k % 3 !== 2 ? 0.52 : 0.42;
    m.box(f, x - big - 0.17, 4.45, 0, x + big + 0.17, 6.15, 0.09, '#f7f6ee', M.PLAIN, 'b');
    for (const s of [-1, 0]) glass(m, f, x + s * big + 0.03, 4.62, x + (s + 1) * big - 0.03, 5.98, 0.1);
    m.box(f, x - big - 0.24, 4.34, 0, x + big + 0.24, 4.46, 0.18, '#f7f6ee', M.PLAIN, 'b');
  }
  for (let k = 0; k <= 8; k++) m.box(f, Math.min(w - 0.36, Math.max(0, k * W - 0.18)), 3.7, 0, Math.min(w, Math.max(0.36, k * W + 0.18)), 7.95, 0.1, '#d6dac0', M.RENDER, 'b');
  // The humps.
  for (const x of [w * 0.31, w * 0.69]) {
    const p: P2[] = [[x, 7.75], [x + 2.6, 7.75], [x + 2.6, 8.05], [x + 1.75, 8.1], ...Array.from({ length: 9 }, (_, i): P2 => [x + Math.cos((i * Math.PI) / 8) * 1.6, 8.1 + Math.sin((i * Math.PI) / 8) * 1.05]), [x - 1.75, 8.1], [x - 2.6, 8.05], [x - 2.6, 7.75]];
    plate(m, f, p, -0.24, 0.06, '#e2e5cf', M.RENDER);
    for (let i = 4; i < 12; i++) m.rod(f.at(p[i][0], p[i][1], -0.06), f.at(p[i + 1][0], p[i + 1][1], -0.06), 0.09, 0.09, '#f3f3e6', 5);
  }
  // One awning after another, each shop's own colours.
  const own: [string | undefined, string, string, string][] = [['Kidstuff', '#d83f63', '#fbf3ee', '#e0607e'], ['BLUSH SHOES', '#f0eef0', '#c98a9d', '#e9e6e6'], ['Le Caféier', '#efe3cc', '#8f4a35', '#cfe0c4'], ['Douglas & Hanna', '#33363b', '#f1ede2', '#a9bfae'], [undefined, '#e4e5de', '#4a5550', '#a9bfae'], [undefined, '#3a3d42', '#f1ede2', '#a9bfae'], [undefined, '#2e3035', '#f1ede2', '#a9bfae'], ['Kidstuff', '#d83f63', '#fbf3ee', '#e0607e']];
  own.forEach(([text, edge, fg, c], k) => cover(b, f, k * W - (k ? 0 : 1.4), (k + 1) * W, { d: 3.7, c, edge, fg, text, deep: k && k < 7 ? 0.5 : 0.62 }));
  // Stools at the café's open counter.
  for (let k = 0; k < 6; k++) { const p = f.at(2.35 * W + k * 0.62, 0, 0.75), y = ground(p[0], p[2]); m.rod([p[0], y, p[2]], [p[0], y + 0.62, p[2]], 0.13, 0.1, '#eceae4', 5); }
  // The corner and the wall down Little Darling Street.
  const [a, e] = [ROW.p[2], ROW.p[3]], s = Frame.wall(...a, ...e, f.oy), n = Frame.wall(...ROW.p[1], ...a, f.oy);
  bays(m, s, 1.2, 13.4, 0, 'pdw.w.', { trim: '#f7f6ee', door: '#35574a', dark: '#f7f6ee', panes: 1, sill: '#f7f6ee', lift: (x) => { const p = s.at(x, 0, 0.5); return Math.max(-0.7, ground(p[0], p[2]) - f.oy); } });
  bays(m, s, 1.2, 13.4, 3.7, 'w.ww.w', { trim: '#f7f6ee', door: DARK, up: true, high: 1.4, sill: '#f7f6ee' });
  bays(m, n, 0.2, 2.7, 0, 'd', { trim: '#35574a', door: '#35574a' }); b.signs.add(n, 1.45, 3.2, 0.06, 1.3, 0.3, '314–322', '#e2e5cf', '#3a3d42');
  sash(m, n, 1.45, 4.5, 0.9, 1.4, 0, '#f7f6ee');
  for (const [q, len] of [[s, 14.4], [n, 2.9]] as const) { m.box(q, 0, 6.8, -0.2, len, 7.02, 0.2, '#eceddc', M.PLAIN); m.box(q, 0, 7, -0.24, len, 7.85, 0.02, '#e2e5cf', M.RENDER, 'd'); m.box(q, 0, 7.85, -0.3, len, 7.96, 0.07, '#eceddc', M.PLAIN); }
}

/** The battlements on 296, taller at the corners. */
function battlements(b: Brush) {
  const { f, w, m } = shop(b, S296), c = '#eee6cd';
  m.box(f, 0, 8.6, -0.25, w, 9.3, 0.04, c, M.RENDER, 'd');
  for (let k = 0; k < 7; k++) { const x = ((k + 0.5) / 7) * w, tall = k === 0 || k === 6 ? 1 : k === 3 ? 0.75 : 0.4; m.box(f, x - 0.2, 9.3, -0.25, x + 0.2, 9.3 + tall, 0.06, c, M.RENDER, 'd'); m.box(f, x - 0.25, 9.3 + tall, -0.3, x + 0.25, 9.4 + tall, 0.11, '#f6f1e2', M.PLAIN); if (tall === 1) m.blob(f.at(x, 10.55, -0.1), [0.15, 0.22, 0.15], '#f6f1e2', k, 0, 6); }
  for (const y of [3.75, 6.35, 8.5]) m.box(f, -0.02, y, 0, w + 0.02, y + 0.14, 0.12, '#f6f1e2', M.PLAIN, 'b');
}
function balconies(b: Brush) {
  { // 298, with its canvas down
    const { f, w, m } = shop(b, S298);
    balcony(m, f, [[0, 0], [w, 0]], { d: 3, y: 3.6, iron: '#3f6f9c', rail: M.BARS, edge: '#2f3f63', fascia: 0.4, foot: 0, roof: { c: '#c9ced0', kind: M.IRON, y: 6.9, drop: 0.45 }, lace: false, every: 3 });
    m.box(f, 0, 3.7, 2.99, w, 5.35, 3.02, '#5f9cc4', M.PALING); for (const x of [-0.05, w + 0.02]) m.box(f, x, 3.7, 0.3, x + 0.03, 5.35, 2.98, '#6fa8cc', M.PALING);
  }
  { // 300
    const { f, w, m } = shop(b, S300);
    balcony(m, f, [[0, 0], [w, 0]], { d: 3.6, y: 3.6, iron: '#33353b', edge: '#33353b', fascia: 0.42, foot: 0, lace: true, roof: { c: '#a9b2b6', kind: M.IRON, y: 6.75, drop: 0.5 }, every: 3.6 });
    b.signs.add(f, w * 0.3, 3.2, 3.66, 3.4, 0.38, 'BONFIRE BREAD', '#33353b', '#f1ede2'); b.signs.add(f, w * 0.79, 3.12, 3.68, 2.7, 0.5, 'chi-Energy', '#f1efe8', '#33353b');
    gable(m, new Frame(...f.at(0, 0, -1), f.ux, f.uz), w, 8, 6.8, 0.62, { c: '#8d99a3', kind: M.IRON, trim: '#d8d3c7', wall: '#bdb8ae', wallKind: M.RENDER, over: 0.1, side: 0.12 });
  }
}
/** The gable on 302, its shoulders and the balls on top of them. */
function sky(b: Brush) {
  const { f, w, m } = shop(b, S302), c = '#a9d9dd', t = '#f4f4ec', y = 5.65, mid = w / 2;
  const curve = (s: number): P2[] => Array.from({ length: 5 }, (_, i): P2 => { const q = (i / 4) * (Math.PI / 2); return [mid + s * (w / 2 - 0.5 - Math.sin(q) * 1.3), y + 1.05 - (1 - Math.cos(q)) * 0.6]; });
  const L = curve(-1), R = curve(1).reverse();
  plate(m, f, [[mid, y], [w, y], [w, y + 1.05], ...R.reverse(), [mid + 2.45, y + 0.45], [mid, y + 3.05], [mid - 2.45, y + 0.45], ...L.reverse(), [0, y + 1.05], [0, y]], -0.25, 0.02, c, M.RENDER);
  for (const [p, q] of [[[mid - 2.5, y + 0.45], [mid, y + 3.1]], [[mid, y + 3.1], [mid + 2.5, y + 0.45]]] as [P2, P2][]) m.rod(f.at(...p, 0.02), f.at(...q, 0.02), 0.13, 0.13, t, 5);
  for (const [x, h] of [[0.28, 1.35], [w - 0.28, 1.35], [mid - 2.7, 0.75], [mid + 2.7, 0.75]]) { m.box(f, x - 0.26, 3.6, -0.3, x + 0.26, y + h, 0.12, c, M.RENDER, 'd'); m.box(f, x - 0.32, y + h, -0.36, x + 0.32, y + h + 0.12, 0.18, t, M.PLAIN); m.blob(f.at(x, y + h + 0.3, -0.1), [0.2, 0.2, 0.2], t, 1, 0, 7); }
  for (const [q, h] of [[3.62, 0.16], [5.45, 0.36]]) m.box(f, -0.04, q, 0, w + 0.04, q + h, 0.14, t, M.PLAIN, 'b');
  m.box(f, w * 0.905, 0, 0, w * 0.99, 2.9, 0.1, '#7b5f55', M.STONE, 'b');
}
/** The upstairs of 304 and 306, and the brick block beyond. */
function uppers(b: Brush) {
  {
    const { f, w, m } = shop(b, S304);
    m.box(f, w * 0.3, 4.35, 0, w * 0.74, 5.85, 0.08, '#2f3136', M.PLAIN, 'b'); for (const s of [0, 1]) glass(m, f, w * (0.32 + s * 0.21), 4.45, w * (0.51 + s * 0.21), 5.75, 0.095);
    for (const x of [0.14, w - 0.14]) for (const y of [6.72, 7]) m.box(f, x - 0.1, y, 0, x + 0.1, y + 0.2, 0.24, '#e9e9ee', M.PLAIN, 'b');
    urn(m, f, 0.18, 8.55, -0.1, '#e9e9ee', 0.7);
  }
  {
    const { f, w, m } = shop(b, S306);
    sash(m, f, w * 0.52, 4.2, 0.95, 1.85, 0, '#a7805f'); lean(m, f, w * 0.52 - 0.85, w * 0.52 + 0.85, 6.55, 0.6, 0.28, '#b9a98a', '#d8c79c');
    for (const s of [-0.7, 0.7]) m.rod(f.at(w * 0.52 + s, 5.9, 0.03), f.at(w * 0.52 + s, 6.25, 0.5), 0.03, 0.03, '#8f7a56', 4);
    urn(m, f, w - 0.18, 8.55, -0.1, '#f0e8c8', 0.7);
  }
  {
    const { f, w, m } = shop(b, S308), n = 9;
    m.box(f, 0.55, 4.1, 0, w - 0.55, 5.6, 0.06, '#4a3f3a', M.PLAIN, 'b');
    for (let k = 0; k < n; k++) glass(m, f, 0.62 + ((w - 1.24) * k) / n, 4.2, 0.55 + ((w - 1.24) * (k + 1)) / n, 5.5, 0.075);
    m.poly([f.at(-0.05, 5.6, 0.85), f.at(w + 0.05, 5.6, 0.85), f.at(w + 0.05, 6.95, 0), f.at(-0.05, 6.95, 0)], '#a08b78', M.TILE); m.box(f, -0.05, 5.45, 0.78, w + 0.05, 5.62, 0.9, '#6b5a50', M.PLAIN);
    m.poly([f.at(w, 5.5, 0.85), f.at(0, 5.5, 0.85), f.at(0, 5.6, 0), f.at(w, 5.6, 0)], '#8d7f72', M.BOARD);
  }
}
/** 312 and the brick steps beside it. */
function steps(b: Brush) {
  const { f, w, m } = shop(b, S312);
  plate(m, f, [[0, 6.2], [w, 6.2], [w * 0.62, 8.1], [w * 0.3, 7.7], [0, 6.9]], -0.3, 0.02, '#d8d3c4', M.RENDER);
  for (const y of [4.3, 5.3]) m.box(f, 0.3, y, 0, w - 0.3, y + 0.05, 0.03, '#c3bcab', M.PLAIN, 'b');
  // Treads of red brick between the two buildings, and a planter against 312.
  const a: P2 = [-544.9, -144], e: P2 = [-546.3, -133], g = Frame.wall(...a, ...e, ground(...a));
  strip(m, -544.9, -144, -546.5, -131, 1.9, '#b36a52', M.BRICK, 0.05);
  for (let k = 0; k < 6; k++) { const p = g.at(1.2 + k * 1.1, 0, 0), y = ground(p[0], p[2]) - g.oy; m.box(g, 1.2 + k * 1.1, y - 0.2, -0.9, 1.5 + k * 1.1, y + 0.11, 0.9, '#c4795e', M.BRICK, 'd'); }
  m.box(g, 0.5, -0.4, 0.62, 3.6, 0.62, 0.95, '#c49a80', M.BRICK, 'd'); const p = g.at(2, 0, 0.8); spill(b, p[0], p[2], 0.95, [0.7, 0.35, 0.7], LEAF, 24, 0.3);
}
/** The side of 330, along Little Darling Street. */
function corner(b: Brush) {
  const { f, w, m, l } = shop(b, S330), L = 11.6;
  for (const x of [3.4, 5]) { sash(m, l, x, 4.7, 0.62, 1.45, 0, '#dfe2e4'); sash(m, l, x - 0.3, 1.15, 0.55, 1.3, 0, '#dfe2e4'); }
  // Plate glass turns the corner; pipes and a string course carry on along the wall.
  m.box(l, L - 2.5, 0.35, 0, L - 0.25, 3.05, 0.08, '#2c2d32', M.PLAIN, 'b'); for (const s of [0, 1]) glass(m, l, L - 2.4 + s * 1.07, 0.5, L - 1.42 + s * 1.07, 2.95, 0.095, M.SHOP);
  m.box(l, 0, 3.72, 0, L, 3.86, 0.1, '#f7f7f4', M.PLAIN, 'b'); m.box(l, 0, 6.85, -0.2, L, 7.08, 0.16, '#f7f7f4', M.PLAIN);
  m.rod(l.at(L - 2.9, 0, 0.09), l.at(L - 2.9, 6.9, 0.09), 0.05, 0.05, '#e4e6e6', 5); m.rod(l.at(1, 3.4, 0.08), l.at(L - 2.9, 3.4, 0.08), 0.04, 0.04, '#dfe1e1', 5);
  b.signs.add(f, w * 0.27, 3.32, 3.66, 2.9, 0.42, 'YASS & CO', '#33363c', '#f1ede2'); b.signs.add(f, w * 0.75, 2.8, 0.2, 3, 0.3, 'Travel Agency', '#33404a', '#f1ede2');
  for (const [x, z] of [[L - 1.4, 0.12]]) m.rod(l.at(x, 2.3, z), l.at(x, 2.3, z + 0.05), 0.52, 0.52, '#2c2d32', 14);
  for (const y of [1.3, 1.6, 1.9]) m.rod(l.at(L - 0.12, y, 0.14), l.at(L - 0.12, y + 0.2, 0.14), 0.07, 0.07, y === 1.6 ? '#b8453f' : '#4d6794', 6);
}
function lace(b: Brush) {
  { // the name again on the end of the awning, over a dark soffit and a dark base to the wall
    const { f, w, m } = shop(b, S346), p = f.at(-0.06, 0, 0.02), q = f.at(-0.06, 0, 3.4), g = Frame.wall(p[0], p[2], q[0], q[2], f.oy);
    b.signs.add(g, 1.9, 3.12, 0.02, 2.4, 0.46, 'MECQUE', '#f1efe8', '#2c2d32'); m.poly([f.at(w - 0.06, 3.085, 3.34), f.at(0.06, 3.085, 3.34), f.at(0.06, 3.085, 0.04), f.at(w - 0.06, 3.085, 0.04)], '#3a3c42', M.PLAIN); m.box(f, 0.02, -0.8, 0, w - 0.02, 0.24, 0.07, '#2c2d32', M.RENDER, 'bd');
  }
  const { f, w, m } = shop(b, S348);
  balcony(m, f, [[0, 0], [w - 0.07, 0]], { d: 3.6, y: 3.7, iron: '#3a3c42', edge: '#d8d4c8', post: '#d8d4c8', fascia: 0.36, foot: 0, lace: true, roof: { c: '#b9bfbf', kind: M.IRON, y: 6.7, drop: 0.5 }, every: 4 });
}
/** The balcony of 350: square white posts, plain bars, curved boards under the floor. */
function hunt(b: Brush) {
  const { f, w, m } = shop(b, S350), W = '#eceade';
  const [e] = balcony(m, f, [[0, 0], [w, 0]], { d: 3.7, y: 3.85, iron: '#c3cbc4', railc: '#c3cbc4', rail: M.BARS, edge: W, post: W, timber: true, fascia: 0.42, foot: 0, roof: { c: '#e4e4de', kind: M.IRON, y: 7.1, drop: 0.45 }, every: 3.4 });
  for (let k = 0; k < 3; k++) { // boards cut to a shallow arch between the posts
    const x0 = (e.len * k) / 3 + 0.075, H = e.len / 6 - 0.075, y = (i: number) => 3.36 - 0.44 * (i / 4 - 1) ** 2;
    for (let i = 0; i < 8; i++) {
      const u = x0 + (H * i) / 4, v = x0 + (H * (i + 1)) / 4;
      m.poly([e.g.at(u, y(i), 0.03), e.g.at(v, y(i + 1), 0.03), e.g.at(v, 3.43, 0.03), e.g.at(u, 3.43, 0.03)], W, M.PLAIN); m.poly([e.g.at(v, y(i + 1), -0.05), e.g.at(u, y(i), -0.05), e.g.at(u, 3.43, -0.05), e.g.at(v, 3.43, -0.05)], '#d8d6ca', M.PLAIN);
      m.poly([e.g.at(u, y(i), -0.05), e.g.at(v, y(i + 1), -0.05), e.g.at(v, y(i + 1), 0.03), e.g.at(u, y(i), 0.03)], '#d8d6ca', M.PLAIN);
    }
  }
  b.signs.add(e.g, w * 0.66, 3.5, 0.08, 3, 0.62, 'HUNT', '#33363c', '#f4f1e6'); b.signs.add(f, w * 0.75, 2.86, 0.12, 2.2, 0.4, 'HUNT', '#2c2d32', '#f4f1e6'); b.signs.add(f, w * 0.23, 2.86, 0.1, 2.4, 0.36, 'CANTINA', '#2c2d32', '#e9e4d6');
  // Oil drums for tables.
  for (const [x, c] of [[1.2, '#d9d6ca'], [2.5, '#c49a5c'], [5.2, '#4f8fae'], [6.4, '#a8483f'], [8, '#4d7b57']] as [number, string][]) { const p = f.at(x, 0, 2.3), y = ground(p[0], p[2]); m.rod([p[0], y, p[2]], [p[0], y + 0.86, p[2]], 0.29, 0.29, c, 10); m.box(new Frame(p[0], y, p[2], f.ux, f.uz), -0.42, 0.86, -0.36, 0.42, 0.92, 0.36, '#c49a6b'); b.discs.push([p[0], p[2], 0.45]); }
}

/** Shops on the even side, from the hotel to Montague Street, bar the big ones. */
export const SOUTH: Part = {
  marks: [...SHOPS.map(mark), { x: -562, z: -156.6, at: '314–322 Darling Street' }],
  plans: [...SHOPS, ROW].map(plan),
  *build(b) {
    battlements(b); yield; balconies(b); yield; sky(b); yield; uppers(b); yield; steps(b); yield;
    row(b); yield; corner(b); yield; lace(b); yield; hunt(b); yield;
    const { f, w, m } = shop(b, S362); chimney(m, f, w * 0.1, -5, 6.5, 8.6, '#b5765c', M.BRICK);
    // The sign that hangs out over the footpath from upstairs.
    m.rod(f.at(w * 0.2, 6.5, 0), f.at(w * 0.2, 6.5, 1.5), 0.025, 0.025, DARK, 4); { const g = new Frame(...f.at(w * 0.2, 0, 0.35), -f.uz, f.ux); m.box(g, 0, 5, -0.05, 1.05, 6.45, 0.05, '#f1ede2'); m.box(g, 0.08, 5.1, -0.06, 0.97, 6.0, 0.06, '#a5463f'); }
    yield;
    const q = shop(b, S364); for (const x of [0.28, 0.72]) for (const s of [-0.5, 0.5]) q.m.rod(q.f.at(q.w * x + s, 4.2, 0.02), q.f.at(q.w * x + s, 4.45, 0.24), 0.03, 0.03, '#4a3f4c', 4);
    railing(q.m, q.f.at(0.2, 4.35, 0.3), q.f.at(q.w - 0.2, 4.35, 0.3), 0.3, '#4a3f4c', M.BARS);
    // Pots along the front of 330.
    for (const t of [4.8, 9.3]) { const p = Frame.wall(...S330.p[0], ...S330.p[1], 0).at(t, 0, 0.5); pot(b, p[0], ground(p[0], p[2]), p[2], 0.3, LEAF, mixHex(CREAM, '#8a6a50', 0.5)); }
  },
};
