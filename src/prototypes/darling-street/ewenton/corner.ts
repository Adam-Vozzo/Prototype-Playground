import { arched, balcony, bays, bullnose, chimney, gable, glass, lean, prism, sash, type RoofSpec } from '../kit';
import { ground } from '../land';
import { type Frame, hex, mixHex, type Mesher, type V3 } from '../mesher';
import { spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { box, dwarf, FRESH, GREEN, lid, long, pane, plan, rise, rosette, shell, spot, tuft, wall, WHITE } from './bits';

// ── 145: the ochre building on the corner of Cooper Street ──────────────────
const OCHRE = '#e2ca82', CREAM = '#e0d8c2', DOVE = '#a9b2ae';
/** A sash behind white bars, with an eared label mould and a bracketed sill. */
function dressed(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, barred = true) {
  const W = w / 2 + 0.26, t = y + h + 0.2;
  sash(m, f, x, y, w, h, 0, '#8d877c');
  if (barred) { m.poly([f.at(x - w / 2, y, 0.17), f.at(x + w / 2, y, 0.17), f.at(x + w / 2, y + h, 0.17), f.at(x - w / 2, y + h, 0.17)], '#efece2', M.BARS, [0, 0, w, 0, w, 1, 0, 1]); m.box(f, x - w / 2, y + h * 0.48, 0.14, x + w / 2, y + h * 0.5 + 0.02, 0.19, '#efece2', M.PLAIN, 'b'); }
  m.box(f, x - W, t, 0, x + W, t + 0.13, 0.17, CREAM, M.PLAIN, 'b'); m.box(f, x - 0.17, t + 0.13, 0, x + 0.17, t + 0.27, 0.17, CREAM, M.PLAIN, 'b');
  for (const e of [-1, 1]) { m.box(f, x + e * W - 0.09, t - 0.4, 0, x + e * W + 0.09, t + 0.05, 0.14, CREAM, M.PLAIN, 'b'); m.box(f, x + e * (w / 2 - 0.08) - 0.09, y - 0.36, 0, x + e * (w / 2 - 0.08) + 0.09, y - 0.14, 0.13, CREAM, M.PLAIN, 'bt'); }
  m.box(f, x - w / 2 - 0.2, y - 0.16, 0, x + w / 2 + 0.2, y - 0.04, 0.2, CREAM, M.PLAIN, 'b');
}
/** A raised frame round a blank panel. */
function mould(m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, c: string, t = 0.08) {
  for (const [a, b, u, v] of [[x0, y0, x1, y0 + t], [x0, y1 - t, x1, y1], [x0, y0, x0 + t, y1], [x1 - t, y0, x1, y1]]) m.box(f, a, b, 0, u, v, 0.07, c, M.PLAIN, 'b');
}
function* ochre(b: Brush) {
  const A: P2 = [185.7, -44.45], B: P2 = [202.8, -45.4], C: P2 = [203.9, -46.5], D: P2 = [206.6, -67.9], E: P2 = [188.4, -67.9], p = [A, B, C, D, E];
  const m = b.chunks.at(196, -50), y = ground(190, -42.8) + 0.1, front = wall(A, B, y), nose = wall(B, C, y), side = wall(C, D, y), W = long(A, B), N = long(B, C), S = long(C, D), TOP = 7.9, STR = 3.45;
  shell(m, p, y, TOP, OCHRE, M.RENDER, -4);
  lid(m, p, y + TOP - 0.4, '#cfd7cb');
  for (const [f, w] of [[front, W], [nose, N], [side, S]] as const) {
    m.box(f, -0.04, STR, 0, w + 0.04, STR + 0.1, 0.12, CREAM, M.PLAIN, 'b'); m.box(f, -0.03, STR - 0.26, 0, w + 0.03, STR - 0.18, 0.08, CREAM, M.PLAIN, 'b');
    m.box(f, -0.05, TOP - 0.62, 0, w + 0.05, TOP - 0.52, 0.09, CREAM, M.PLAIN, 'b'); m.box(f, -0.08, TOP, -0.35, w + 0.08, TOP + 0.12, 0.12, CREAM, M.PLAIN);
  }
  for (const i of [3, 4]) { const a = p[i], e = p[(i + 1) % 5]; m.box(wall(a, e, y), 0.12, TOP + 0.02, -0.33, long(a, e) - 0.12, TOP + 0.1, 0.05, CREAM, M.RENDER); }
  yield;
  // Two bays by the corner, one above the other; the rest of the front stands behind its verandah.
  for (const x of [13.3, 15.1]) { dressed(m, front, x, 1.0, 0.95, 1.85); dressed(m, front, x, 4.45, 0.95, 1.85); }
  for (const x of [7.9, 9.4, 10.9]) dressed(m, front, x, 0.95, 0.72, 1.6);
  m.box(front, 3.5, -0.6, 0, 6.6, 2.75, 0.06, mixHex(OCHRE, '#a98f4e', 0.35), M.PALING, 'bd'); mould(m, front, 3.38, -0.5, 6.72, 2.87, mixHex(OCHRE, '#a98f4e', 0.2), 0.12);
  m.box(front, 1.1, -0.6, 0, 2.3, 2.5, 0.05, '#4c4a45', M.BOARD, 'bd');
  bays(m, front, 0.5, 11.6, STR + 0.02, 'ffff', { trim: CREAM, door: CREAM, dark: '#8a6a52', up: true });
  mould(m, nose, 0.42, 4.2, N - 0.42, 6.5, CREAM); mould(m, nose, 0.42, 0.95, N - 0.42, 3, CREAM);
  for (const q of [0.05, 0.75]) m.box(nose, 0.1, q, 0, N - 0.1, q + 0.07, 0.07, CREAM, M.PLAIN, 'b');
  yield;
  // Down Cooper Street the ground falls away, and there's room for a garage under the last bays.
  for (let k = 0; k < 8; k++) dressed(m, side, 1.7 + k * 2.6, 4.45, 0.95, 1.75, false);
  for (let k = 0; k < 4; k++) dressed(m, side, 1.7 + k * 2.6, 1, 0.95, 1.7);
  for (const x of [4.3, 9.5]) m.rod(side.at(x, -1.5, 0.12), side.at(x, TOP - 0.7, 0.12), 0.055, 0.055, mixHex(OCHRE, '#6d5a3a', 0.3), 5);
  { const x0 = 16, x1 = 20.6, lo = rise(side, 18.3) - 0.1; m.box(side, x0 - 0.2, lo, 0, x1 + 0.2, 2.7, 0.05, '#b8a468', M.RENDER, 'bd'); m.box(side, x0, lo, 0.03, x1, 2.5, 0.07, '#4b4843', M.PLAIN, 'bd');
    m.poly([side.at(x0, lo, 0.1), side.at(x1, lo, 0.1), side.at(x1, 2.5, 0.1), side.at(x0, 2.5, 0.1)], '#8b8983', M.LATTICE, [0, 0, x1 - x0, 0, x1 - x0, 2.5 - lo, 0, 2.5 - lo]); m.rod(side.at(x0, lo + 0.5, 0.14), side.at(x1, 2.3, 0.14), 0.05, 0.05, '#c9c6bc', 4);
    for (let k = 0; k < 4; k++) m.box(side, 12.4 + k * 0.7, 0.3, 0, 13 + k * 0.7, 1.4, 0.05, '#5a5750', M.IRON, 'b'); }
  yield;
  // The verandah: timber posts on yellow feet, weatherboards along its edge, scrolled iron between the posts.
  const lo = Math.min(rise(front, 0.2, 2.5), rise(front, 11.8, 2.5)) - 0.1, d = 2.5, eave = 6.35;
  for (const { g, len } of balcony(m, front, [[0, 0], [11.9, 0]], { d, y: STR, iron: '#7b8783', railc: '#56635f', post: DOVE, edge: '#b4bdb8', fascia: 0.46, foot: lo, timber: true, every: 3, high: 0.95, roof: { c: '#7b7f85', kind: M.IRON, y: eave + 0.5, drop: 0.5, over: 0.3 }, lace: false }))
    for (let k = 0, n = Math.round(len / 3); k <= n; k++) {
      const x = (len * k) / n, at = Math.min(Math.max(x, 0.1), len - 0.1); m.box(g, at - 0.13, lo, -0.13, at + 0.13, rise(g, at, 0) + 0.42, 0.13, OCHRE, M.RENDER, 'd');
      for (const e of [-1, 1]) if ((k || e > 0) && (k < n || e < 0)) m.rod(g.at(at, eave - 0.65, -0.05), g.at(at + e * 0.42, eave - 0.18, -0.05), 0.035, 0.035, DOVE, 4);
    }
  m.poly([front.at(0, eave + 0.44, 0), front.at(11.9, eave + 0.44, 0), front.at(12.1, eave - 0.08, d + 0.28), front.at(-0.2, eave - 0.08, d + 0.28)], '#c4beb0', M.BOARD);
  m.box(front, 0, STR + 1.05, d - 0.08, 11.9, STR + 1.13, d, '#efece2', M.PLAIN);
  // The planter under the corner windows: bromeliads the colour of beetroot, and a shrub grown into a tree.
  const q: P2[] = [[11.98, 2.3], [15.7, 2.3], [17.1, 0.75], [17.1, 0], [11.98, 0]], top = rise(front, 14, 2.4) + 1.12;
  prism(m, front, q, -2, top, OCHRE, M.RENDER); m.poly(q.map(([x, z]) => front.at(x, top - 0.06, z)), '#8b7a5c', M.RENDER, undefined, [0, 1, 0]);
  for (const [x, z, r] of [[12.8, 1.5, 0.75], [13.9, 1.6, 0.85], [15, 1.3, 0.5]]) { const o = front.at(x, top, z); m.rod(o, [o[0], o[1] + 0.3, o[2]], 0.07, 0.05, '#8a7560', 5); rosette(m, o[0], o[1] + 0.28, o[2], r, ['#5d4757', '#74566a', '#4c4552', '#6d6a5c'], 13, 1.2); }
  for (const x of [12.4, 13.4, 14.4, 15.4, 16.2]) tuft(b, front.at(x, top + 0.1, x > 15.8 ? 1.1 : 1.9), [0.55, 0.26, 0.42], 26, 0.26, GREEN);
  { const o = front.at(15.9, top, 0.95); m.rod(o, front.at(15.8, top + 0.9, 0.95), 0.05, 0.04, '#7d6a55', 5); m.blob(front.at(15.8, top + 1.55, 1), [0.7, 0.7, 0.62], '#5a7350', 3, 0.2, 7, M.HULL); tuft(b, front.at(15.8, top + 1.55, 1), [0.95, 0.95, 0.85], 95, 0.36, ['#6d8f4e', '#86a257', '#557a48', '#a3b566']); }
  for (const [x, z, w, d1, h] of [[191.6, -58.4, 2.4, 2, 1.3], [193, -63.6, 1.8, 1.4, 1], [199.6, -62.8, 3.4, 1.4, 1.1], [194.2, -53, 1.1, 2.6, 0.7]]) m.box(wall([x, z], [x + 1, z - 0.05], y + TOP - 0.42), 0, 0, -d1, w, h, 0, '#c9cbc6', M.IRON, 'd');
  b.solids.push({ p, top: y + TOP }, { p: q.map(([x, z]) => spot(front, x, z)), top: y + top });
}

// ── The sandstone cottage behind the corner of Cooper Street ────────────────
/** One room deep, its gable hard on the footpath, and a verandah of dark timber down the garden side. */
function* cottage(b: Brush) {
  // The verandah wall, seen from the garden to the north: from the back of the block to the street.
  const E: P2 = [220.85, -64.6], W: P2 = [213.62, -65.3], q = plan(E, W, 4.9), m = b.chunks.at(217, -63), y = ground(213.4, -66.4) + 0.12, f = wall(E, W, y), w = long(E, W), gold = '#dcb478', dark = '#5d4638';
  const spec: RoofSpec = { c: '#c4ccd0', kind: M.IRON, trim: '#6a625c', wall: gold, wallKind: M.STONE, over: 0.12, side: 0.16 };
  shell(m, q, y, 2.75, gold, M.STONE);
  gable(m, f, w, 4.9, 2.75, 0.78, spec);
  for (const [x, z] of [[w - 0.75, -1.35], [1.3, -1.7]]) {
    chimney(m, f, x, z, 3, 5.25, '#d9c9a6', M.STONE);
    for (const e of [-0.2, 0.2]) { m.rod(f.at(x, 5.25, z + e), f.at(x, 5.65, z + e), 0.13, 0.11, '#b98a72', 7); m.rod(f.at(x, 5.65, z + e), f.at(x, 5.98, z + e), 0.13, 0.015, '#8f7f7c', 7); }
  }
  yield;
  const g = wall(W, q[2], y); // the gable on the street
  m.box(g, 2.15, 3.15, 0, 2.75, 3.85, 0.06, '#6e6152', M.PLAIN, 'b'); m.poly([g.at(2.2, 3.2, 0.09), g.at(2.7, 3.2, 0.09), g.at(2.7, 3.8, 0.09), g.at(2.2, 3.8, 0.09)], '#4a443e', M.BARS, [0, 0, 0.5, 0, 0.5, 1, 0, 1]);
  // Long blocks, no two alike.
  for (let k = 0; k < 26; k++) { const x = 0.1 + ((k * 1.73) % 4), h = 0.05 + ((k * 0.61) % 2.5), l = 0.4 + ((k * 0.37) % 0.6); if (x + l < 4.8) m.box(g, x, h, 0, x + l, h + 0.24, 0.018, ['#e6c48c', '#cfa468', '#d6b88c', '#c89f6e'][k % 4], M.RENDER, 'b'); }
  sash(m, f, 1.6, 0.8, 0.85, 1.4, 0, dark, { panes: 2 }); sash(m, f, 5.6, 0.8, 0.85, 1.4, 0, dark, { panes: 2 }); m.box(f, 3.2, 0, 0, 4.15, 2.05, 0.06, '#4a3a30', M.BOARD, 'bd');
  const d = 2.35, foot = Math.min(rise(f, 0.2, d), rise(f, w - 0.2, d)) - 0.2;
  lean(m, f, -0.15, w + 0.15, 2.82, d + 0.2, 0.62, spec.c, '#6a5a4e');
  m.box(f, 0, foot, 0, w, 0, d, '#8a6f56', M.BOARD, 'b');
  for (let k = 0; k <= 5; k++) { const x = 0.08 + ((w - 0.16) * k) / 5; m.box(f, x - 0.06, 0, d - 0.14, x + 0.06, 2.2, d - 0.02, dark, M.PLAIN, 'td'); }
  const cross = (a: V3, e: V3) => { const u = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]]; for (const h of [0.12, 0.88]) m.rod(u(a, h), u(e, h), 0.035, 0.035, dark, 4); m.rod(u(a, 0.12), u(e, 0.88), 0.025, 0.025, dark, 4); m.rod(u(a, 0.88), u(e, 0.12), 0.025, 0.025, dark, 4); };
  for (let k = 0; k < 5; k++) if (k !== 2) cross(f.at(0.08 + ((w - 0.16) * k) / 5, 0, d - 0.06), f.at(0.08 + ((w - 0.16) * (k + 1)) / 5, 0, d - 0.06));
  cross(f.at(w - 0.08, 0, d - 0.06), f.at(w - 0.08, 0, 1.15)); cross(f.at(w - 0.08, 0, 1.15), f.at(w - 0.08, 0, 0.05)); m.box(f, w - 0.14, 0, 1.05, w - 0.02, 2.4, 1.2, dark, M.PLAIN, 'td');
  yield;
  // Furniture under sheets, agapanthus along the edge, and the woodpile by the drive.
  for (const x of [5.2, 6.3]) { m.box(f, x - 0.4, 0, 0.5, x + 0.4, 0.45, 1.2, '#8a7a68', M.PLAIN, 'd'); m.blob(f.at(x, 0.62, 0.8), [0.45, 0.3, 0.4], '#dfe0dc', 5, 0.25, 6); }
  for (const x of [0.6, 1.8, 3, 5.6, 6.6]) { const p = spot(f, x, d + 0.55); rosette(m, p[0], ground(...p) + 0.04, p[1], 0.75, ['#6f8f55', '#86a35c', '#5d7c4c'], 12, 1.5); }
  for (let k = 0; k < 46; k++) { // cut ends to the street
    const tier = Math.floor(k / 12), z = -69.75 + (k % 12) * 0.2 + (tier % 2) * 0.1, r = 0.085 + ((k * 7) % 5) * 0.012, x = 214.5 + ((k * 5) % 7) * 0.03, yy = ground(214.6, -68.8) + 0.12 + tier * 0.19, c = ['#a08a74', '#8d7864', '#b19c84'][k % 3];
    m.rod([x, yy, z], [x + 0.9, yy, z], r, r, c, 6); m.poly(Array.from({ length: 6 }, (_, i): V3 => [x - 0.01, yy + Math.sin(i * 1.047) * r, z + Math.cos(i * 1.047) * r]), ['#dcc6a0', '#cfb48c', '#e4d3b2'][k % 3], M.PLAIN, undefined, [-1, 0, 0]);
  }
  for (const [x, z, l, r] of [[216.6, -69.4, 1.6, 0.2], [216.9, -68.7, 1.3, 0.16], [217.3, -69.1, 1.5, 0.18]]) { const yy = ground(x, z) + r; m.rod([x, yy, z], [x + l, yy + 0.05, z + 0.5], r, r * 0.85, '#a08a74', 7, M.RENDER); }
  b.solids.push({ p: q, top: y + 2.8 }, { p: [spot(f, 0, d), spot(f, w, d), spot(f, w, 0), spot(f, 0, 0)], top: y + 1 }, { p: [[214.4, -69.9], [215.5, -69.9], [215.5, -67.4], [214.4, -67.4]], top: ground(214.6, -68.8) + 0.8 });
}

// ── 143: a ruinous stone pair behind dry walls and creepers ─────────────────
const houses: Part['houses'] = [
  { f: [217, -45.6, 224.6, -46], d: 7.4, s: 1, eave: 2.9, roof: 'gable', rc: '#a9674c', rk: 'iron', wall: 'render', wc: '#d8ccb4', trim: '#b9ad98', door: '#7c6a58', dn: 'wdw', pitch: 0.52, ver: { d: 1.3, c: '#9b5b43', flat: true }, blank: true, at: '143 Darling Street' },
  { f: [224.8, -45, 230.3, -45.3], d: 5.4, s: 2, eave: 5.5, roof: 'gable', rc: '#8b6a5c', rk: 'iron', wall: 'stone', wc: '#bda084', trim: '#a08a72', door: '#6d5a4c', dn: '.b', up: 'ww', dark: '#7d7166', pitch: 0.8, chim: [[0.98, 0.5], [0.02, 0.5]], at: '143 Darling Street' },
  { f: [225.1, -50.5, 230.6, -50.8], d: 5.2, s: 2, eave: 5.9, roof: 'gable', rc: '#7d7470', rk: 'slate', wall: 'stone', wc: '#b6987c', trim: '#a08a72', pitch: 0.85, plain: true, chim: [[0.02, 0.7]] },
  { f: [222.9, -56.3, 230.8, -56.8], d: 6.6, s: 2, roof: 'hip', rc: '#a9b6bf', rk: 'iron', wall: 'render', wc: '#dccfb6', plain: true },
  // 137: the pink weatherboard shop. Its front is drawn below.
  { f: [231.35, -44.85, 239.75, -45.3], d: 10.6, s: 1, eave: 3.25, roof: 'gable', rc: '#7f9c8c', rk: 'iron', wall: 'board', wc: '#d8b3a6', trim: '#efe7dc', pitch: 0.66, dn: '.', blank: true, at: '137 Darling Street' },
  { f: [232, -55.7, 239.4, -56.1], d: 5, s: 1, eave: 3.1, roof: 'skillion', rc: '#cfd8cf', rk: 'iron', wall: 'board', wc: '#d8b3a6', plain: true },
];


function garden(b: Brush) {
  dwarf(b, [[212.4, -57.6], [210.75, -44.6], [211.6, -43.4], [221.2, -43.9]], 1.55, '#c3a988', M.STONE, undefined, 0.4, 2.2);
  // Creeper over the top of it, from the lilly pilly behind.
  for (const [x, z, y, r] of [[211.6, -46, 1.7, 0.8], [212.4, -44.4, 1.75, 0.9], [214.4, -44.6, 1.8, 1.1], [216.6, -44.8, 1.75, 1], [219, -44.9, 1.7, 0.9], [211.8, -49.4, 1.7, 0.7], [212.2, -53.4, 1.7, 0.8]]) spill(b, x, z, y, [r, 0.5, 0.6], ['#7f9c4c', '#9ab556', '#688a48'], 46, 0.34);
}
/** 137's front: two arched sashes behind curly bars, a maroon hood over the door, and a painted board. */
function pink(b: Brush) {
  const a: P2 = [231.35, -44.85], e: P2 = [239.75, -45.3], m = b.chunks.at(235, -46), top = Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => ground(a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t + 0.4))) + 0.28, f = wall(a, e, top), white = '#f1ebe0';
  for (const [x, w] of [[1.35, 1.5], [6.95, 1.35]]) {
    m.box(f, x - w / 2 - 0.12, 0.42, 0, x + w / 2 + 0.12, 2.75, 0.07, white, M.PLAIN, 'b'); m.box(f, x - w / 2 - 0.2, 0.32, 0, x + w / 2 + 0.2, 0.42, 0.18, white, M.PLAIN, 'b');
    arched(m, f, x, 0.55, w - 0.1, 2.08, 0.07, '#d9cfc4', { bars: 2 });
    m.poly([f.at(x - w / 2, 0.55, 0.24), f.at(x + w / 2, 0.55, 0.24), f.at(x + w / 2, 2.62, 0.24), f.at(x - w / 2, 2.62, 0.24)], '#77716f', M.LACE, [0, 0, w * 1.6, 0, w * 1.6, 3.3, 0, 3.3]);
  }
  pane(m, f, 2.95, 1, 0.95, 1.15, '#6a5a56', 1, M.SHOP);
  m.box(f, 3.95, -0.4, 0, 5.05, 2.4, 0.08, white, M.PLAIN, 'bd'); m.box(f, 4.06, -0.4, 0.04, 4.94, 2.05, 0.1, '#55504e', M.PLAIN, 'bd'); glass(m, f, 4.06, 2.1, 4.94, 2.34, 0.1);
  m.box(f, 5.2, 0.55, 0, 6.05, 1.75, 0.05, '#7f98ae', M.PLAIN, 'b'); m.box(f, 5.2, 0.55, 0.04, 6.05, 0.98, 0.06, '#c99a80', M.PLAIN, 'b'); m.box(f, 5.2, 1.05, 0.04, 6.05, 1.25, 0.06, '#dbc27e', M.PLAIN, 'b');
  bullnose(m, f, 2.3, 5.55, 3.05, 0.02, 0.85, 0.42, '#8f4650', M.IRON);
  for (const x of [2.3, 5.55]) m.poly([f.at(x, 3.05, 0.02), f.at(x, 2.62, 0.02), f.at(x, 2.62, 0.85)], '#7d3c46', M.PLAIN, undefined, [x > 3 ? 1 : -1, 0, 0].map((v) => v * f.ux) as V3);
  b.signs.add(f, 5.62, 1.92, 0.03, 0.3, 0.2, '137', '#d8b3a6', '#8c5a52', true);
  // The maroon side gate.
  const g = wall([239.78, -45.25], [240.95, -45.32], ground(240.4, -44.8)); m.box(g, 0, -0.3, -0.08, 1.17, 2.15, 0, '#8b414b', M.BOARD, 'd'); b.segs.push([239.7, -45.2, 241, -45.3]);
}

// ── 2A Hart Street ──────────────────────────────────────────────────────────
/** Three white storeys of the present century, all recesses and blades, behind a white wall. */
function modern(b: Brush) {
  const p: P2[] = [[241.6, -50.8], [249.1, -50.4], [249.6, -64.1], [242.1, -64.5]], m = b.chunks.at(245, -56), y = ground(245, -49.6) + 0.1, f = wall(p[0], p[1], y), s = wall(p[1], p[2], y), w = 7.5, white = '#eff0ee', shade = '#dfe1e0';
  shell(m, p, y, 6.3, white, M.RENDER); lid(m, p, y + 6.3, '#d8dad6');
  m.box(f, 3.3, -3, 0, w + 0.02, 7.5, 0.95, white, M.RENDER, 'd'); // the blade
  m.box(f, 0, 6.3, -13.5, 0.25, 9.3, 0, white, M.RENDER, 'd'); m.box(f, 3.1, 6.3, -13.5, w, 9.3, -0.6, white, M.RENDER, 'd'); m.box(f, 0.25, 6.3, -13.5, 3.1, 9.3, -1.3, shade, M.RENDER, 'd'); m.box(f, 0.25, 8.9, -1.3, 3.1, 9.3, 0, white, M.RENDER);
  for (const x of [4.3, 6]) m.box(f, x, 9.3, -3, x + 0.9, 10.2, -1.6, white, M.RENDER, 'd');
  pane(m, f, 1.6, 6.5, 2.3, 1.5, '#b9c1c2', 2, M.GLASS, -1.3); pane(m, f, 1.6, 8.3, 2.5, 0.35, '#8f9799', 2, M.GLASS, -1.3); glass(m, f, 0.25, 6.3, 3.1, 7.15, 0.01);
  pane(m, f, 1.6, 3.35, 1.8, 1.75, '#9aa2a4'); pane(m, f, 1.7, 0.5, 2.2, 2, '#8b9294', 2, M.SHOP);
  m.box(f, 0.1, 2.65, 0, 3.2, 2.75, 1.3, '#a9bab5', M.IRON);
  // Hart Street: slits, and a gate like a garden trellis under a deep opening.
  for (const [x, h, t] of [[4.4, 2.6, 3.3], [9.2, 1.4, 4.4]]) pane(m, s, x, h, 0.28, t, '#7d8587');
  const lo = rise(s, 1.7) - 0.05; m.box(s, 0.8, lo, 0, 2.7, 4.6, 0.04, '#8b8d8c', M.PLAIN, 'bd'); pane(m, s, 1.75, 2.5, 1.6, 1.9, '#6f7779', 2, M.GLASS, 0.03);
  m.box(s, 0.83, lo, 0.03, 2.67, 2.08, 0.09, '#a5836c', M.BOARD, 'bd'); for (const x of [0.85, 1.42, 2, 2.58]) m.box(s, x, lo, 0.08, x + 0.07, 2.1, 0.13, WHITE, M.PLAIN, 'bd'); for (const h of [0.7, 1.4, 2.06]) m.box(s, 0.85, h, 0.08, 2.65, h + 0.06, 0.13, WHITE, M.PLAIN, 'b');
  b.solids.push({ p, top: y + 9 }, { p: [spot(f, 3.3, 0.95), spot(f, w, 0.95), spot(f, w, -0.1), spot(f, 3.3, -0.1)], top: y + 7.5 });
  // The garden wall round the corner, its slatted gate, and the frangipani that leans over it.
  dwarf(b, [[241.05, -44.85], [242.4, -44.92]], 2.1, white, M.RENDER, undefined, 0.22); dwarf(b, [[243.5, -44.98], [246.2, -45.15], [248.5, -47.7], [249.05, -50.4]], 2.1, white, M.RENDER, undefined, 0.22, 9);
  const g = wall([242.4, -44.92], [243.5, -44.98], ground(243, -44.4)); m.box(g, 0, -0.2, -0.12, 1.1, 2.15, -0.04, '#a9b0b0', M.PLAIN, 'd'); for (const h of [0.15, 1.15]) m.box(g, 0.12, h, -0.05, 0.98, h + 0.88, 0, '#a98a62', M.PALING, 'b');
  b.segs.push([242.4, -44.92, 243.5, -44.98]);
  { const x = 243.2, z = -47.6, y0 = ground(x, z); m.rod([x, y0, z], [x, y0 + 1.5, z], 0.13, 0.1, '#b3aa9b', 6); for (let k = 0; k < 9; k++) { const a = k * 0.7, r = 0.9 + (k % 3) * 0.3, t: V3 = [x + Math.cos(a) * r, y0 + 2.3 + (k % 4) * 0.22, z + Math.sin(a) * r]; m.rod([x, y0 + 1.45, z], t, 0.06, 0.04, '#b3aa9b', 5); tuft(b, [t[0], t[1] + 0.15, t[2]], [0.3, 0.2, 0.3], 6, 0.3, ['#8fae5b', '#a4bd66', '#f3ead2']); } }
  // Its garage, further down.
  const G: P2[] = [[247.9, -70], [249.8, -69.9], [249.6, -80.2], [244.3, -79.6]], gy = ground(250.4, -75) + 0.02, q = b.chunks.at(248, -75), d = wall(G[1], G[2], gy); shell(q, G, gy, 3, white, M.RENDER); lid(q, G, gy + 3.02, '#eceeec'); b.solids.push({ p: G, top: gy + 3 });
  m.box(d, 4.9, -0.5, 0, 9.7, 2.4, 0.03, '#8d9596', M.PLAIN, 'bd'); for (let k = 0; k < 7; k++) q.box(d, 5.02, rise(d, 7.3) + 0.06 + k * 0.33, 0.03, 9.58, rise(d, 7.3) + 0.35 + k * 0.33, 0.06, k % 2 ? '#c3c9c8' : '#ccd1cf', M.PLAIN, 'b');
  q.box(d, 1.1, -0.5, 0, 2.2, 2.1, 0.05, '#a5836c', M.BOARD, 'bd'); q.box(d, 0.8, 2.3, 0, 2.5, 2.4, 0.7, '#a9bab5', M.IRON); b.signs.add(d, 2.75, 1.5, 0.02, 0.5, 0.26, '2A', white, '#6f7779', true);
  dwarf(b, [[249.4, -64.2], [250, -69.9]], 1.7, white, M.RENDER, undefined, 0.22);
}

/** A Norfolk Island pine: tier on tier of level boughs, each a little shorter than the last. */
function pine(b: Brush, x: number, z: number, h: number, r: number) {
  const m = b.chunks.at(x, z), y = ground(x, z), n = 15, tones = ['#5f7a58', '#6f8a60', '#50694f', '#7d946a'].map(hex);
  m.rod([x, y - 0.3, z], [x, y + h * 0.55, z], 0.38, 0.22, '#8b7a69', 7, M.RENDER); m.rod([x, y + h * 0.55, z], [x, y + h, z], 0.22, 0.04, '#8b7a69', 6, M.RENDER);
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), q = r * Math.pow(1 - t, 0.75) + 0.35, H = y + h * (0.2 + t * 0.78), c = 6;
    for (let i = 0; i < c; i++) {
      const a = i * 1.047 + k * 0.5, dx = Math.cos(a), dz = Math.sin(a), up = 0.12 * q;
      m.rod([x, H, z], [x + dx * q, H + up, z + dz * q], 0.05, 0.015, '#6f6656', 3);
      for (let s = 1; s <= 3; s++) { const e = q * (s / 3) * 0.95; b.leaves.clump([x + dx * e, H + (up * s) / 3 + 0.05, z + dz * e], [q * 0.2, 0.16, q * 0.2], q > 2 ? 5 : 3, 0.5, tones, b.rand, 0.4); }
    }
  }
  b.discs.push([x, z, 0.5]);
}
/** A dark column of a cypress. */
export function cypress(b: Brush, x: number, z: number, h: number, r: number) {
  const m = b.chunks.at(x, z), y = ground(x, z), tones = ['#4f6b4c', '#5d7a54', '#425c46', '#6d8659'];
  m.rod([x, y - 0.2, z], [x, y + 1.4, z], 0.16, 0.14, '#7d6c5c', 6, M.RENDER);
  for (let k = 0, n = Math.round(h / 1.5); k < n; k++) { const t = k / n, q = r * Math.sin(Math.min(1, 0.35 + (1 - t) * 0.9) * 1.5), c: V3 = [x, y + 1 + t * (h - 1), z]; m.blob([c[0], c[1] + 0.4, c[2]], [q * 0.75, 1.15, q * 0.75], '#48604a', k, 0.2, 6, M.HULL); tuft(b, [c[0], c[1] + 0.4, c[2]], [q, 1, q], Math.round(20 + q * 22), 0.5, tones, 0.8); }
  b.discs.push([x, z, 0.4]);
}

/** The north side from Cooper Street to Hart Street, and the cottage down the hill. */
export const CORNER: Part = {
  houses,
  fences: [
    { p: [221.2, -43.95, 230.7, -44.45], h: 1.55, c: '#466a58', k: 'board', cap: '#3d5a4c' },
    { p: [212.4, -57.6, 213.1, -60.3], h: 1.6, c: '#a99a86', k: 'paling' },
  ],
  open: [[[209, -42], [232, -42], [232, -70], [212, -78], [209, -60]], [[230, -42], [252, -43], [252, -82], [240, -82], [240, -46.5], [230, -46]], [[183, -40], [208, -40], [208, -69], [183, -69]]],
  marks: [{ x: 194, z: -43, at: '145 Darling Street' }, { x: 204.8, z: -55, at: '145 Darling Street' }, { x: 213.2, z: -63, at: '1 Cooper Street' }, { x: 249.2, z: -56, at: '2A Hart Street' }],
  *build(b) {
    yield* ochre(b); yield;
    yield* cottage(b); yield;
    garden(b); yield;
    pink(b); yield;
    modern(b); yield;
    pine(b, 240.6, -67.6, 23, 4.2); yield;
    cypress(b, 236.2, -66.8, 13, 1.5); yield;
    box(b, [241.6, -46.4], [243.6, -46.5], 1, 0.7, FRESH);
  },
};
