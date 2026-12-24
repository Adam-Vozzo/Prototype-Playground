import { ground } from '../land';
import { Frame, type V3 } from '../mesher';
import { cafeTable, pot, spill, wheelieBin } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { box, CONCRETE, DEEP, dwarf, FRESH, GREEN, long, rosette, tuft, wall, WHITE } from './bits';

const HEDGE = ['#7f9c55', '#91ad5f', '#6b8a4c', '#a3b96c'], JASMINE = ['#6f8f55', '#86a35c', '#5d7c4c', '#f1ece0'], CREEPER = ['#7f9c4c', '#9ab556', '#688a48', '#c9688a'];

/** The west side: a white court wall under a creeper, then the gardens of 2 and 4 behind pickets and a low stone wall. */
function* west(b: Brush) {
  for (const [x, z, r] of [[249.5, -65.4, 0.8], [249.7, -67.2, 1], [249.9, -69, 0.8]]) spill(b, x, z, 1.72, [0.4, 0.4, r], CREEPER, 40, 0.3);
  for (const [x, z] of [[247.4, -65.6], [247, -67], [247.4, -68.4]]) { const m = b.chunks.at(x, z), y = ground(x, z), f = new Frame(x, y, z, 1, 0); m.box(f, -0.45, -0.1, -0.3, 0.45, 0.05, 0.3, '#d3cfc4', M.STONE, 'd'); }
  yield;
  // 2 Hart Street: a box hedge behind white pickets, a gate, and lavender by the path.
  box(b, [249.9, -83.5], [250.15, -87.6], 0.95, 0.7, HEDGE);
  for (const [x, z] of [[248.9, -81], [247.6, -80.9], [249, -83.2], [247.7, -83.2], [246.6, -83.3]]) tuft(b, [x, ground(x, z) + 0.3, z], [0.45, 0.3, 0.28], 18, 0.26, ['#8d9fc0', '#a99cc4', '#7f9c6c', '#93a87a']);
  gate(b, [250.5, -81.55], [250.55, -82.85], 1.05, WHITE, M.PICKET);
  pots(b, [[247.3, -81.3], [247.35, -83]], '#8b9296');
  yield;
  // 4 Hart Street: a course of sandstone with ferns over it, all under trees.
  dwarf(b, [[250.95, -88.2], [251.25, -92.4]], 0.62, '#cdb083', M.STONE, '#d9c49c', 0.3); dwarf(b, [[251.35, -93.8], [251.6, -97.8]], 0.62, '#cdb083', M.STONE, '#d9c49c', 0.3);
  for (const [z, r] of [[-88.9, 0.7], [-90.4, 0.9], [-91.7, 0.7], [-94.6, 0.8], [-96.2, 0.9], [-97.3, 0.6]]) { const x = 250.5 + (z + 88) * -0.07; tuft(b, [x, ground(x, z) + 0.62, z], [0.4, 0.4, r], 34, 0.34, z < -94 ? ['#b9bf58', '#cfc865', '#9aa84c'] : DEEP); }
  for (const [x, z] of [[248.6, -90.6], [247.4, -92.8], [249, -96.4]]) rosette(b.chunks.at(x, z), x, ground(x, z) + 0.05, z, 0.8, ['#6f8f55', '#86a35c', '#5d7c4c'], 13, 1.4);
  gate(b, [251.27, -92.45], [251.34, -93.75], 1.15, '#5b736c', M.BARS);
  yield;
  wheelieBin(b.chunks.at(250.9, -79.4), 251, -80.8, '#a8483f', Math.PI / 2); b.discs.push([251, -80.8, 0.36]);
}
function gate(b: Brush, a: P2, e: P2, h: number, c: string, kind: number) {
  const y = Math.max(ground(...a), ground(...e)) + 0.06, f = wall(a, e, y), l = long(a, e), m = b.chunks.at(...a), quad = (z: number): V3[] => [f.at(0.06, 0, z), f.at(l - 0.06, 0, z), f.at(l - 0.06, h, z), f.at(0.06, h, z)];
  for (const x of [0, l]) m.box(f, x - 0.06, -0.4, -0.06, x + 0.06, h + 0.14, 0.06, c, M.PLAIN, 'd');
  m.poly(quad(0), c, kind, [0, 0, l, 0, l, 1, 0, 1]); for (const y1 of [0.18, h - 0.22]) m.box(f, 0.06, y1, -0.05, l - 0.06, y1 + 0.07, -0.015, c, M.PLAIN);
  b.segs.push([...a, ...e]);
}
/** Stops the eye as well as the feet, so that the view from behind doesn't back through a fence. */
const screen = (b: Brush, a: P2, e: P2, h: number) => { const l = long(a, e), n: P2 = [((e[1] - a[1]) / l) * 0.2, ((a[0] - e[0]) / l) * 0.2]; b.solids.push({ p: [a, e, [e[0] + n[0], e[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], top: Math.min(ground(...a), ground(...e)) + h }); };
const pots = (b: Brush, at: P2[], c: string) => { for (const [x, z] of at) { pot(b, x, ground(x, z), z, 0.26, ['#6f8a50', '#86a35c', '#a4bd66'], c); b.discs.push([x, z, 0.3]); } };

/** The east side: 135's white wall and terrace, the gates of its yard, and an old garden that has got over its fence. */
function* east(b: Brush) {
  const A: P2 = [260.75, -57.6], B: P2 = [261.2, -62.4], C: P2 = [261.75, -66.3], D: P2 = [262.15, -69.4], K: P2 = [262.95, -76], L: P2 = [264.9, -79.3], Q: P2 = [269, -80.6], R: P2 = [281.4, -85.8], cream = '#e9e4d6';
  for (const [a, e] of [[B, A], [C, B], [D, C], [K, D], [L, K], [Q, L]] as [P2, P2][]) screen(b, a, e, 1.7);
  dwarf(b, [B, A], 1.8, cream, M.RENDER, '#d9d3c2', 0.22); dwarf(b, [C, B], 1.8, cream, M.RENDER, '#d9d3c2', 0.22);
  for (const [x, z, r] of [[261.15, -58.6, 0.9], [261.35, -60.6, 1.1], [261.7, -64, 0.9], [261.95, -65.4, 0.7]]) spill(b, x, z, 1.9, [0.4, 0.45, r], JASMINE, 46, 0.3);
  { // a table on the terrace
    const x = 262.9, z = -59.6, m = b.chunks.at(x, z); cafeTable(m, x, z, { top: '#d9d3c2', chairs: [0.6, 2.7, 4.7], tone: '#5b736c' }); b.discs.push([x, z, 0.9]);
    pots(b, [[261.9, -61], [263.4, -61]], '#b0694a');
  }
  yield;
  { // Timber gates on the yard, between white piers.
    const y = ground(261.4, -67.9), f = wall(D, C, y), l = long(C, D), m = b.chunks.at(...C);
    for (const x of [0, l]) { m.box(f, x - 0.2, -0.6, -0.2, x + 0.2, 2.15, 0.2, cream, M.RENDER, 'd'); m.box(f, x - 0.25, 2.15, -0.25, x + 0.25, 2.27, 0.25, '#d9d3c2', M.RENDER); }
    for (const [u, v] of [[0.22, l / 2 - 0.02], [l / 2 + 0.02, l - 0.22]]) { m.box(f, u, 0.06, -0.06, v, 1.95, 0, '#9c7a62', M.PALING, 'd'); for (const h of [0.3, 1.62]) m.box(f, u, h, 0, v, h + 0.1, 0.03, '#8a6a55', M.PLAIN, 'b'); }
    b.segs.push([...C, ...D]);
  }
  yield;
  // Grey palings on a course of stone, the garden leaning out over them as far as the lane.
  for (const [a, e] of [[K, D], [L, K], [Q, L], [R, Q]] as [P2, P2][]) {
    dwarf(b, [a, e], 0.45, '#c3a988', M.STONE, undefined, 0.3);
    const l = long(a, e), n = Math.max(1, Math.round(l / 2.3));
    for (let k = 0; k < n; k++) {
      const at = (t: number): P2 => [a[0] + ((e[0] - a[0]) * t) / n, a[1] + ((e[1] - a[1]) * t) / n], u = at(k), v = at(k + 1), y = Math.max(ground(...u), ground(...v)), f = wall(u, v, y), m = b.chunks.at(...u), w = l / n;
      m.box(f, 0.01, 0.1, -0.12, w - 0.01, 1.7 + ((k * 7) % 3) * 0.03, -0.08, ['#a99a86', '#b5a793', '#9f917f'][k % 3], M.PALING, 'd');
      if ((k * 5 + Math.round(a[0])) % 4) { const p = f.at(w * 0.5, 0, -0.35); spill(b, p[0], p[2], 1.8, [0.9, 0.5, 0.5], k % 2 ? GREEN : FRESH, 40, 0.36); }
    }
  }
  yield;
  // Ferns and flax along the foot of it.
  for (const [x, z] of [[261.95, -71], [262.3, -74.4], [263.4, -77.4]]) rosette(b.chunks.at(x, z), x, ground(x, z), z, 0.42, ['#7f9c5c', '#93ab62', '#6f8f55'], 9, 1.3);
}

/** Hart Street, from the crossing down to the lane. */
export const HARTSIDE: Part = {
  houses: [
    { f: [245.2, -80, 245.5, -87.65], d: 3.4, s: 2, roof: 'flat', rc: '#e4e4de', rk: 'iron', par: 0.35, wall: 'render', wc: '#ece7da', trim: '#f7f3ea', door: '#5b736c', dn: 'Wd', up: 'ff', ver: { d: 1.6, c: '#c9d0cd', bal: true, lace: true, iron: '#f4f0e6' }, at: '2 Hart Street' },
    { f: [245.95, -88.1, 246.25, -97.7], d: 2.8, s: 2, roof: 'skillion', rc: '#d9dfdf', rk: 'iron', wall: 'board', wc: '#c3cfd0', trim: '#f4f1e8', door: '#a65f4a', dn: 'WdW', up: 'wfw', ver: { d: 1.5, c: '#b9c4c6' }, at: '4 Hart Street' },
    // The white wing behind 135
    { f: [265, -66.6, 264.2, -61.75], d: 6.2, s: 1, eave: 3, roof: 'skillion', rc: '#93a3b2', rk: 'iron', wall: 'render', wc: '#ecebe4', trim: '#f7f5ee', plain: true, dn: 'WW' },
  ],
  fences: [{ p: [250.4, -79.9, 250.5, -81.5], h: 1, c: WHITE, k: 'picket' }, { p: [250.55, -82.9, 250.8, -87.9], h: 1, c: WHITE, k: 'picket' }, { p: [250.6, -88, 246.6, -87.9], h: 1.3, c: '#a99a86', k: 'paling' }],
  open: [[[244, -98], [252.4, -98], [252.4, -79], [243.6, -79]], [[259.6, -57], [273, -57], [273, -70], [282, -84], [282, -88], [262, -81]], [[243.4, -64], [251.4, -64], [251.4, -81], [243.4, -81]]],
  patches: [
    { k: 'grass', p: [[243.8, -65.2], [249.2, -64.8], [249.7, -69.7], [244, -69.9]] }, { k: 'pave', p: [[249.7, -69.9], [251.6, -69.9], [251.6, -80.2], [249.6, -80.2]] }, { k: 'grass', p: [[246, -80], [250.4, -80], [250.8, -88], [246.4, -88]] },
    { k: 'pave', p: [[260.8, -57.3], [264.8, -57.9], [264, -61.7], [265, -66.6], [271.2, -67.6], [271.4, -70], [262.2, -69.4]] },
  ],
  slabs: [[250.5, -82.2, 246.8, -82.1, 1.2, CONCRETE], [251.3, -92.9, 247.6, -92.9, 1.2, '#cdb58c'], [262.1, -68, 271, -69, 2.4, '#b98f78'], [251.35, -83.4, 251.7, -88, 0.7, '#b98f78']],
  trees: [
    [247.4, -66.6, 1.6, 'lime', 246.6, -67.2], [248.6, -92, 3.2, 'leafy', 248.8, -91.6], [247.8, -89.6, 2.2, 'fig', 248.2, -89.4], [249.2, -95.6, 2.4, 'leafy', 249, -95.4], [252.2, -96.4, 1.9, 'leafy', 252, -96],
    [264.8, -73.4, 3.2, 'leafy', 265.2, -73.4], [265.6, -77.6, 2.6, 'fig', 266, -77.4], [276.8, -82.6, 3.4, 'leafy', 276.8, -81.8],
  ],
  *build(b) { yield* west(b); yield; yield* east(b); },
};
