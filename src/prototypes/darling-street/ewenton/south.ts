import { gable, prism, sash } from '../kit';
import { ground } from '../land';
import type { V3 } from '../mesher';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { cypress } from './corner';
import { box, COAL, dwarf, FRESH, GREEN, lid, long, lopsided, pane, plan, rosette, rungs, shell, skylight, tuft, wall, WHITE } from './bits';

const CREAM = '#ece4d2', CHALK = '#e7e6e0', PEACH = '#d6a283', MINT = '#c7d6cb', TIMBER = '#8d6a52';
const HEDGE = ['#7f9c55', '#91ad5f', '#6b8a4c', '#a3b96c'];

// ── 150: the white house with a round corner on Jubilee Place ───────────────
function* round(b: Brush) {
  const O: P2 = [302, -33.2], arc = (r: number, a0: number, a1: number, n: number, o = O) => Array.from({ length: n + 1 }, (_, k): P2 => { const a = a0 + ((a1 - a0) * k) / n; return [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r]; });
  const p: P2[] = [[305, -28.4], ...arc(3, 0, -Math.PI / 2 - 0.12, 7), [297.4, -35.5], [297.4, -28.4]], y = ground(302, -37.4) + 0.15, m = b.chunks.at(301, -33), eave = 6;
  shell(m, p, y, eave, CHALK, M.BRICK);

  lid(m, p, y + eave, '#8d9498'); for (let i = 0; i + 2 < p.length; i++) m.box(wall(p[i], p[i + 1], y), -0.05, eave - 0.05, -0.2, long(p[i], p[i + 1]) + 0.05, eave + 0.28, 0.16, '#f3f1ea', M.PLAIN);
  // Low roof set in from the gutter.
  { const c: V3 = [301.2, y + eave + 1.5, -31.8]; for (let i = 0; i < p.length; i++) { const a = p[i], e = p[(i + 1) % p.length]; m.poly([[a[0], y + eave + 0.2, a[1]], [e[0], y + eave + 0.2, e[1]], c], '#8d9498', M.IRON); } }
  yield;
  for (const k of [1, 3, 5]) { const g = wall(p[k], p[k + 1], y), l = long(p[k], p[k + 1]) / 2; for (const h of [0.75, 3.7]) sash(m, g, l, h, 0.72, 1.55, 0, '#4a4f55'); }
  { const g = wall(p[0], p[1], y); for (const x of [1.3, 3.4]) for (const h of [0.75, 3.7]) sash(m, g, x, h, 0.85, 1.55, 0, '#4a4f55'); }
  { const g = wall(p[8], p[9], y), l = long(p[8], p[9]); sash(m, g, l * 0.7, 3.7, 0.85, 1.55, 0, '#4a4f55'); m.box(g, l * 0.4 - 0.5, -0.4, 0, l * 0.4 + 0.5, 2.3, 0.05, '#4a4f55', M.PLAIN, 'bd'); m.box(g, l * 0.4 - 0.8, 2.45, 0, l * 0.4 + 0.8, 2.56, 0.9, '#dfe0dc', M.PLAIN); }
  b.solids.push({ p, top: y + eave }); yield;
  // The drum on the corner: a round white wall with a round hedge in it.
  const D: P2 = [304.6, -36.3], q = arc(1.85, 0.5, -Math.PI - 0.1, 11, D), dy = ground(305.6, -37.8);
  for (let i = 0; i + 1 < q.length; i++) { const u = wall(q[i], q[i + 1], dy), l = long(q[i], q[i + 1]); m.box(u, -0.01, -0.6, -0.2, l + 0.01, 1.25, 0, WHITE, M.RENDER, 'd'); if (i === 4) b.signs.add(u, l / 2, 0.55, 0.02, 0.4, 0.26, '150', WHITE, '#4a4f55'); }
  prism(m, wall([302, -36.3], [303, -36.3], dy), arc(1.6, 0, 2 * Math.PI - 0.45, 13, [2.6, 0]), 0, 1.75, '#66824f', M.HULL); for (const [x, z] of arc(1.55, 0, 2 * Math.PI, 14, D)) tuft(b, [x, dy + 1.5, z], [0.5, 0.35, 0.5], 14, 0.28, HEDGE, 0.4); tuft(b, [D[0], dy + 1.8, D[1]], [1.5, 0.1, 1.5], 50, 0.3, HEDGE, 0.3);
  b.solids.push({ p: q, top: dy + 1.7 }); yield;
  // White wing curving away down Jubilee Place.
  const w: P2[] = [[307.6, -14], [310.4, -17.6], [310.2, -22], [308, -26], [304.8, -28.4], [300.4, -28.4], [300.4, -14]], wy = ground(309, -24) + 0.1; shell(m, w, wy, 5.6, '#eeece5', M.RENDER); lid(m, w, wy + 5.6, '#dcdbd4'); b.solids.push({ p: w, top: wy + 5.6 });
  for (let i = 0; i < 4; i++) { const g = wall(w[i], w[i + 1], wy), l = long(w[i], w[i + 1]); for (const h of [0.8, 3.5]) pane(m, g, l / 2, h, Math.min(1.5, l * 0.5), 1.3, COAL, 2); }
}

// ── 138 to 142: brick townhouses stepping up the hill under pale green roofs ─
const UNITS: [a: P2, e: P2, d: number][] = [[[346.6, -42.4], [340.1, -38], 9], [[354, -44.5], [347.8, -40.6], 9], [[361.6, -45.6], [355.3, -41.6], 9.4], [[369.5, -46], [364, -41.5], 9.4]];
function* units(b: Brush) {
  for (const [i, [a, e, d]] of UNITS.entries()) {
    const x = (a[0] + e[0]) / 2, z = (a[1] + e[1]) / 2, y = ground(x - 0.4, z - 0.7) + 0.15, m = b.chunks.at(x, z), f = wall(a, e, y), w = long(a, e);
    lopsided(m, f, { w, d, ridge: d * 0.48, front: 5.5, top: 7.9, back: 5.5, wc: PEACH, wk: M.BRICK, rc: MINT, trim: '#8b8f8a', over: 0.45, sky: [[w * 0.3, 2.2], [w * 0.7, 2.2]] });
    // Upstairs a timber deck with white rails; below it the car and the door.
    m.box(f, 0.4, 2.7, 0, w - 0.4, 2.9, 1.5, '#e4e0d4', M.RENDER); rungs(m, f, 0.4, w - 0.4, 2.9, 1.42, 0.95, '#f0ede4', 4, 1.8); for (const u of [0.5, w - 0.5]) m.box(f, u - 0.06, -0.6, 1.3, u + 0.06, 2.7, 1.42, TIMBER, M.PLAIN, 'td');
    pane(m, f, w * 0.32, 2.95, 2.3, 2, '#eeeae0', 3); pane(m, f, w * 0.76, 3.7, 1, 1.25, '#eeeae0', 2); m.box(f, w * 0.12, -0.4, 0, w * 0.12 + 2.6, 2.2, 0.05, i % 2 ? '#a88f78' : '#c9c4b6', M.PALING, 'bd'); m.box(f, w * 0.7, -0.4, 0, w * 0.7 + 0.95, 2.1, 0.05, ['#4f6058', '#6b4a44', '#4c5866', '#5f5a50'][i], M.BOARD, 'bd');
    const p = plan(a, e, d), g = wall(p[1], p[2], y); // the west gable
    pane(m, g, d * 0.35, 3.4, 0.7, 1.3, '#eeeae0'); pane(m, g, d * 0.66, 3.4, 0.7, 1.3, '#eeeae0'); pane(m, g, d * 0.5, 6.1, 0.8, 0.7, '#eeeae0');
    b.solids.push({ p, top: y + 5.5 }); yield;
  }
  // Their brick walls along the footpath, gates of timber between, planting over the top.
  const A: P2 = [368.7, -49.6], E: P2 = [337.4, -43.9], L = long(A, E), at = (t: number): P2 => [A[0] + ((E[0] - A[0]) * t) / L, A[1] + ((E[1] - A[1]) * t) / L];
  for (const [t0, t1] of [[0, 3.4], [6.6, 10], [11.4, 14.2], [17.2, 20.6], [22, 24.6], [27.8, 31.8]]) { dwarf(b, [at(t0), at(t1)], 1.25, '#c99676', M.BRICK, '#d9b096', 0.24); for (let t = t0 + 0.6; t < t1; t += 1.1) { const q = at(t), z = q[1] + 0.6; tuft(b, [q[0], ground(q[0], z) + 1.25, z], [0.7, 0.4, 0.4], 18, 0.32, Math.round(t) % 3 ? GREEN : FRESH); } }
  for (const [t0, t1] of [[10, 11.4], [20.6, 22]]) { const u = at(t0), v = at(t1), f = wall(u, v, ground(u[0], u[1] - 0.5)); b.chunks.at(...u).box(f, 0.05, -0.2, -0.16, long(u, v) - 0.05, 1.75, -0.1, TIMBER, M.PALING, 'd'); b.segs.push([...u, ...v]); }
}
/** 142A: a tall white gable with a dark roof, and in front of it a car deck, bamboo, and a clump of flax. */
function* gabled(b: Brush) {
  const a: P2 = [334.1, -35.8], e: P2 = [328, -31.9], d = 7, y = ground(330.6, -34.6) + 0.15, m = b.chunks.at(330, -33), f = wall(a, e, y), w = long(a, e), p = plan(a, e, d);
  shell(m, p, y, 6.4, WHITE, M.RENDER); const top = gable(m, f, w, d, 6.4, 0.72, { c: '#565b62', kind: M.IRON, trim: '#e6e4dc', wall: WHITE, wallKind: M.RENDER, over: 0.35, side: 0.12 });
  const g = wall(p[1], p[2], y); for (const [x, h, s, t] of [[1.6, 3.6, 0.6, 1.3], [3.5, 3.6, 0.6, 1.3], [5.4, 3.6, 0.6, 1.3], [3.5, 6.7, 0.7, 0.9], [2.2, 0.9, 1.4, 1.2]]) pane(m, g, x, h, s, t, COAL);
  for (const x of [w * 0.3, w * 0.7]) skylight(m, (u, s, up = 0) => f.at(u, top(u, -s) + up, -s), x, 1.7, 0.8, 1);
  pane(m, f, w * 0.5, 2.95, 4.4, 2.1, COAL, 4); m.box(f, 0.3, 2.65, 0, w - 0.3, 2.85, 1.4, TIMBER, M.BOARD); for (let x = 0.4; x < w - 0.3; x += 0.34) m.box(f, x, 2.65, 1.34, x + 0.09, 3.85, 1.42, '#a47c60', M.PLAIN, 'd'); m.box(f, 0.3, 3.85, 1.3, w - 0.3, 3.95, 1.45, '#a47c60', M.PLAIN);
  m.box(f, 1, -0.4, 0, 3.6, 2.2, 0.05, '#6b6e70', M.PALING, 'bd'); pane(m, f, 5.4, 0.8, 1.6, 1.2, COAL, 2); b.solids.push({ p, top: y + 6.4 }); yield;
  dwarf(b, [[335.4, -43.6], [331.4, -42.9]], 1.7, WHITE, M.RENDER, undefined, 0.22); dwarf(b, [[328.6, -42.4], [325.6, -41.9], [322.9, -39.4], [321.6, -36.6]], 1.55, WHITE, M.RENDER, undefined, 0.22);
  { const u: P2 = [331.4, -42.9], v: P2 = [328.6, -42.4], k = wall(u, v, ground(330, -43.4)); m.box(k, 0.05, -0.2, -0.16, long(u, v) - 0.05, 1.7, -0.1, '#a47c60', M.PALING, 'd'); b.segs.push([...u, ...v]); }
  for (const [x, z] of [[332.6, -42], [334.2, -42.1], [327.4, -41.4], [325, -40.2], [323.6, -38.6]]) { const h = ground(x, z); for (let k = 0; k < 7; k++) { const u = x + Math.cos(k * 2.4) * 0.35, v = z + Math.sin(k * 2.4) * 0.35, t = 2.6 + (k % 3) * 0.5; m.rod([u, h, v], [u + 0.2 * Math.cos(k), h + t, v + 0.2 * Math.sin(k)], 0.025, 0.015, '#a9b36a', 3); } tuft(b, [x, h + 2.3, z], [0.75, 0.95, 0.6], 40, 0.3, FRESH, 0.8); }
  rosette(m, 324.4, ground(324.4, -42.3) + 0.05, -42.3, 1, ['#6f8f55', '#8a7f5c', '#5d7c4c'], 15, 1.9);
}

// ── Ewenton Street and the walls round its corner ───────────────────────────
function* courts(b: Brush) {
  // Rendered walls either side of white gates, then a hedge inside a picket fence.
  dwarf(b, [[279.6, -33.35], [276.3, -32.6], [275.4, -29.4]], 1.6, '#eceade', M.RENDER, '#f6f3ea', 0.24); dwarf(b, [[287.4, -34.8], [283, -33.95]], 1.6, '#eceade', M.RENDER, '#f6f3ea', 0.24);
  for (const [u, v] of [[[283, -33.95], [279.6, -33.35]]] as [P2, P2][]) { const k = wall(u, v, ground(u[0], u[1] - 0.5) - 0.1), l = long(u, v), m = b.chunks.at(...u); for (const x of [0.04, l / 2 + 0.02]) m.box(k, x, 0.05, -0.16, x + l / 2 - 0.06, 1.75, -0.1, '#f1eee4', M.PALING, 'd'); b.segs.push([...u, ...v]); }
  yield;
  box(b, [302, -37.0], [296.4, -35.9], 1.35, 0.7, HEDGE); box(b, [294.8, -35.6], [288, -34.3], 1.35, 0.7, HEDGE); box(b, [274.2, -24.4], [274.9, -28.6], 1.4, 0.7, HEDGE);
  yield;
  // The dormered cottage's gate, and pots along the row.
  for (const [x, z] of [[272.4, -19.6], [271.4, -14.4], [270.1, -8.4], [268.8, -2.6]]) tuft(b, [x, ground(x, z) + 0.45, z], [0.4, 0.5, 0.7], 26, 0.32, GREEN);
}

const row = (z0: number, z1: number, out = 0): [number, number, number, number] => { const x = (z: number) => 275.6 - out - (z + 24.2) * 0.221; return [x(z0), z0, x(z1), z1]; };
/** The south side from Ewenton Street to 136. */
export const SOUTH: Part = {
  houses: [
    { f: row(-24.2, -17.2), d: 8.4, s: 1, roof: 'gable', rc: '#dfe2e1', rk: 'iron', wall: 'board', wc: CREAM, trim: '#f6f2e8', door: '#56605e', dn: 'WdW', ver: { d: 1.4, c: '#dfe2e1' }, dorm: 1, at: '2 Ewenton Street' },
    { f: row(-17, -10.8), d: 8.7, s: 2, roof: 'gable', rc: '#dfe2e1', rk: 'iron', wall: 'render', wc: CREAM, trim: '#f6f2e8', door: '#4e5d6a', dn: 'Wd', up: 'WW', gab: [{ at: 0.3, w: 3, out: 0.6, c: '#f1ebdc' }], at: '4 Ewenton Street' },
    { f: row(-10.74, -4.66, 0.07), d: 8.6, s: 2, roof: 'gable', rc: '#dfe2e1', rk: 'iron', wall: 'render', wc: '#e8ddc8', trim: '#f6f2e8', door: '#6b4a44', dn: 'Wd', up: 'WW', gab: [{ at: 0.3, w: 3, out: 0.6, c: '#efe6d3' }], at: '4 Ewenton Street' },
    { f: row(-4.6, 1.6), d: 8.7, s: 2, roof: 'gable', rc: '#dfe2e1', rk: 'iron', wall: 'render', wc: CREAM, trim: '#f6f2e8', door: '#56605e', dn: 'Wd', up: 'WW', gab: [{ at: 0.3, w: 3, out: 0.6, c: '#f1ebdc' }], at: '6 Ewenton Street' },
    { f: [297.2, -33.6, 290.6, -32.3], d: 7.4, s: 2, roof: 'gable', rc: '#d9dedd', rk: 'iron', wall: 'board', wc: '#eee7d8', trim: '#f6f2e8', door: '#5a6a74', dn: 'WdW', up: 'www', chim: [[0.9, 0.5]], at: '152 Darling Street' },
    { f: [290.2, -31.6, 283.4, -30.3], d: 7, s: 2, roof: 'gable', rc: '#d9dedd', rk: 'iron', wall: 'render', wc: CREAM, trim: '#f6f2e8', door: '#6b4a44', dn: 'WdW', up: 'www', at: '154 Darling Street' },
    { f: [282.4, -26.6, 282, -14], d: 7, s: 2, roof: 'gable', rc: '#dfe2e1', rk: 'iron', wall: 'render', wc: '#e8ddc8', plain: true },
    { f: [341, -38.4, 335, -34.6], d: 8, s: 2, roof: 'gable', rc: MINT, rk: 'iron', wall: 'brick', wc: PEACH, trim: '#eeeae0', door: '#56605e', dn: 'gd', up: 'WW', dark: '#b9b0a0', at: '142 Darling Street' },
    { f: [370.8, -21.6, 361.6, -20], d: 9, s: 2, roof: 'gable', rc: '#dde1df', rk: 'iron', wall: 'brick', wc: PEACH, plain: true }, { f: [381, -23.2, 371.4, -21.6], d: 9, s: 2, roof: 'gable', rc: '#dde1df', rk: 'iron', wall: 'brick', wc: PEACH, plain: true },
  ],
  fences: [
    { p: [302.4, -37.65, 296.2, -36.45], h: 0.95, c: '#f4f1e7', k: 'picket' }, { p: [294.9, -36.2, 287.8, -34.85], h: 0.95, c: '#f4f1e7', k: 'picket' },
    { p: [274.3, -28.9, 273.5, -24.3], h: 0.95, c: '#f4f1e7', k: 'picket' }, { p: [273.3, -23.4, 271.9, -17.4], h: 0.95, c: '#f4f1e7', k: 'picket' }, { p: [271.7, -16.6, 268.2, -0.6], h: 0.9, c: '#f4f1e7', k: 'picket' },
  ],
  open: [[[262, -36], [322, -47], [316, -28], [262, -20]], [[266, -36], [277.5, -36], [274, 4], [262, 4]], [[319, -46], [372, -54], [372, -44], [340, -36], [319, -33]]],
  marks: [{ x: 303.4, z: -34, at: '150 Darling Street' }, { x: 331.4, z: -35, at: '142A Darling Street' }, ...UNITS.map(([a, e], i) => ({ x: (a[0] + e[0]) / 2, z: (a[1] + e[1]) / 2 - 0.8, at: i < 2 ? '140 Darling Street' : '138 Darling Street' }))],
  *build(b) {
    yield* round(b); yield;
    yield* courts(b); yield;
    yield* gabled(b); yield;
    yield* units(b); yield;
    for (const [x, z, h, r] of [[336.8, -41.6, 9.5, 1.3], [338.6, -41.2, 8, 1.1]]) cypress(b, x, z, h, r);
  },
};
