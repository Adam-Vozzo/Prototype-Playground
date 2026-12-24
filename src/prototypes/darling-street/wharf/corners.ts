import { arched, balcony, bays, blind, chimney, crest, gable, hip, hipOver, lean, sash, voussoirs, type RoofSpec } from '../kit';
import { ground } from '../land';
import { hex, mixHex, type Frame } from '../mesher';
import { balustrade, panes, urn } from '../parade';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';
import { course, georgian, into, lid, long, plan, porch, rise, shell, wall, type Line } from './tools';

const SAND = '#d6c096', PALE = '#e4d2aa', ROCK = '#c4ab7e';

/** 68: two new storeys of rock-faced sandstone, with iron gates in a carriage arch and dark glass between stone piers. */
export function rockFaced(b: Brush, F: Line) {
  const p = plan(F, 13), f = wall(p[0], p[1], ground(p[0][0], p[0][1] - 0.4) + 0.12), w = long(p[0], p[1]), m = b.chunks.at(...p[0]), top = 6.5, y = f.oy, DARK = '#4b4a4c';
  shell(m, p, y, top, SAND, M.STONE); hip(m, f, w, 13, top, 0.36, { c: '#5d6066', kind: M.IRON, trim: DARK, wall: SAND, wallKind: M.STONE, over: 0.85, side: 0.3 });
  // Rough courses below, dressed piers above.
  m.box(f, 0, -2, 0, w, 3.2, 0.1, ROCK, M.STONE, 'bd');
  for (const x of [0.345, 3.35, 5.7, w - 0.345]) { m.box(f, x - 0.32, -2, 0, x + 0.32, 3.2, 0.26, '#cdb488', M.STONE, 'bd'); m.box(f, x - 0.26, 3.6, 0, x + 0.26, top - 0.1, 0.18, PALE, M.STONE, 'bd'); }
  arched(m, f, 1.84, -0.4, 2.3, 3.2, 0.12, '#5b5450', { rise: 0.75, door: '#5b5450' }); voussoirs(m, f, 1.84, -0.4, 2.3, 3.6, 0.14, PALE, 0.3);
  m.poly([f.at(0.72, -0.3, 0.24), f.at(2.96, -0.3, 0.24), f.at(2.96, 2.3, 0.24), f.at(0.72, 2.3, 0.24)], DARK, M.BARS, [0, 0, 2.24, 0, 2.24, 1, 0, 1]);
  m.box(f, 3.85, 0, 0.1, 5.2, 2.6, 0.14, DARK, M.PLAIN, 'bd'); panes(m, f, 3.97, 0.9, 5.08, 2.45, 2, 1, DARK, M.GLASS, 0.12); panes(m, f, 6.15, 0.85, w - 0.8, 2.5, 2, 1, DARK, M.GLASS, 0.1);
  bays(m, f, 0.6, w - 0.6, 3.5, 'fff', { trim: DARK, dark: DARK, door: DARK });
  balcony(m, f, [[0.1, 0], [w - 0.1, 0]], { d: 1.3, y: 3.5, iron: DARK, edge: DARK, rail: M.BARS, fascia: 0.3 });
  for (const x of [0.8, 2.2, 5.2, 6.8]) { const q = f.at(x, 3.75, 1.05); m.rod(q, [q[0], q[1] + 0.34, q[2]], 0.16, 0.2, '#8f8478', 7); b.leaves.clump([q[0], q[1] + 0.66, q[2]], [0.4, 0.36, 0.3], 14, 0.3, ['#7f9c5c', '#93ab62'].map(hex), b.rand, 0.4); }
  b.solids.push({ p, top: y + top });
}

/** The corner café: three cream storeys with moulded frames, over a sagging awning and a striped blind. */
export function* cornucopia(b: Brush) {
  const J: P2 = [707.9, -105.2], K: P2 = [706.9, -110], L: P2 = [705, -112.3], Q: P2 = [695.8, -110.5], R: P2 = [697, -103.3], p = [J, K, L, Q, R];
  const m = b.chunks.at(702, -108), y = ground(697, -111.4) + 0.1, side = wall(J, K, y), nose = wall(K, L, y), front = wall(L, Q, y), A = long(J, K), B = long(K, L), C = long(L, Q), all: [Frame, number][] = [[side, A], [nose, B], [front, C]];
  const c = '#ead9ae', FR = '#f6edd4', top = 10.1;
  shell(m, p, y, top, c, M.RENDER, -4); hipOver(m, front, p.map((q) => into(front, q)), top + 0.26, 0.42, 0.1, '#b9bfc0', M.IRON, FR);
  course(m, all, 3.6, 3.8, 0.12, FR, M.RENDER); course(m, all, 6.86, 7.02, 0.1, FR, M.RENDER); course(m, all, top - 0.5, top - 0.3, 0.14, FR, M.RENDER); course(m, all, top - 0.06, top + 0.24, 0.42, FR, M.RENDER);
  for (const [f, w] of all) for (let x = 0.3; x < w - 0.1; x += 0.7) m.box(f, x - 0.07, top - 0.3, 0, x + 0.07, top - 0.06, 0.3, FR, M.PLAIN, 'bt');
  yield;
  for (const [f, xs] of [[side, [1.3, 3.5]], [nose, [B / 2]], [front, [1.4, 3.9, 6.4, 8.3]]] as [Frame, number[]][]) for (const x of xs) for (const s of [4.35, 7.5]) {
    m.box(f, x - 0.72, s - 0.24, 0, x + 0.72, s + 2.06, 0.06, FR, M.RENDER, 'b'); sash(m, f, x, s, 0.98, 1.75, 0.06, '#8a8278', { panes: 1 });
    m.box(f, x - 0.84, s + 2.06, 0, x + 0.84, s + 2.2, 0.24, FR, M.RENDER, 'b'); m.box(f, x - 0.8, s - 0.34, 0, x + 0.8, s - 0.22, 0.18, FR, M.RENDER, 'b');
  }
  yield;
  // Café windows, the door on the corner, then the awning: maroon board, paint going grey, and stripes below.
  const D = '#5f4a40';
  panes(m, front, 0.6, 0.7, 3.4, 2.7, 3, 1, D, M.SHOP); b.signs.add(front, 4.75, 1.45, 0.02, 2, 0.5, 'Cafe Cornucopia', c, '#4a4440'); m.box(front, 6.1, 0.9, 0, 7.1, 2.4, 0.05, '#7a5c48'); m.box(front, 6.17, 0.97, 0.05, 7.03, 2.33, 0.06, '#4a4d50'); m.box(front, 7.8, -0.1, 0, 8.7, 2.6, 0.06, '#7d3b40', M.PLAIN, 'bd');
  m.box(nose, B / 2 - 0.65, -0.4, 0, B / 2 + 0.65, 2.7, 0.06, D, M.PLAIN, 'bd'); m.box(nose, B / 2 - 0.45, 0.7, 0.06, B / 2 + 0.45, 2.5, 0.08, '#8fa3b0', M.GLASS, 'b');
  panes(m, side, 0.9, rise(side, 1) + 0.75, 4, 2.6, 3, 1, D, M.SHOP);
  for (const [f, w] of all) m.box(f, 0, -3, 0, w, Math.min(0.5, rise(f, 0.4) + 0.5), 0.05, '#c9ae86', M.RENDER, 'bd');
  const out = porch(b, [J, K, L, Q], { d: 2.2, y: y + 3.1, top: y + 3.35, c: '#b7b4ae', edge: '#8e6468', deep: 0.42, stays: 1.9 });
  for (let i = 0; i < 3; i++) { const g = wall(out[i], out[i + 1], y), w = long(out[i], out[i + 1]); blind(m, g, 0.06, i === 2 ? w * 0.45 : w - 0.06, 2.7, 0.5, -0.02, '#54555a'); if (i < 2) m.box(g, 0, 2.7, 0.02, w, 3.12, 0.05, '#7f8589'); else for (const [x, k, h] of [[1.4, 1.5, 0.3], [4.2, 1.1, 0.24], [6.6, 1.7, 0.2]]) m.box(g, x, 2.74, 0.025, x + k, 2.74 + h, 0.04, '#d9cfc6', M.RENDER); }
  chimney(m, front, 7.6, -5.4, top, top + 2.6, '#a87a62', M.BRICK);
  b.solids.push({ p, top: y + top });
}

/** 54–56: a splayed corner that has seen better days, white over pink over cream, under terracotta balusters. */
export function* worn(b: Brush) {
  const A: P2 = [733.4, -117], B: P2 = [722.6, -115], C: P2 = [721.3, -112.6], D: P2 = [724.3, -99.5], E: P2 = [736.6, -101.7], p = [A, B, C, D, E];
  const m = b.chunks.at(727, -110), y = ground(723, -115.8) + 0.1, front = wall(A, B, y), nose = wall(B, C, y), side = wall(C, D, y), W = long(A, B), N = long(B, C), S = long(C, D), all: [Frame, number][] = [[front, W], [nose, N], [side, S]];
  const c = '#ece6da', TERRA = '#c79a7e', RED = '#a9493f', BROWN = '#7d6250', top = 6.9;
  shell(m, p, y, top, c, M.RENDER, -4); lid(m, p, y + top - 0.1, '#b7bbb8', M.IRON);
  for (const [f, w] of all) {
    m.box(f, 0, -3, 0, w, 0.62, 0.05, '#c98a62', M.RENDER, 'bd');
    // Patches of older paint showing through.
    for (const [t, h, u, v, k] of [[0.22, 1.3, 1.6, 1.2, '#ead0c4'], [0.64, 4.1, 1.8, 0.9, '#e8dcc0'], [0.85, 0.9, 0.9, 1.6, '#e2d3bd']] as [number, number, number, number, string][]) if (w > 4) m.poly([f.at(w * t - u / 2, h, 0.02), f.at(w * t + u * 0.4, h - 0.1, 0.02), f.at(w * t + u / 2, h + v * 0.8, 0.02), f.at(w * t - u * 0.3, h + v, 0.02)], k, M.RENDER);
    balustrade(m, f, 0.2, w - 0.2, top + 0.1, 0.85, 0.02, TERRA);
    for (const x of [0.1, w - 0.1]) { m.box(f, x - 0.22, top, -0.3, x + 0.22, top + 1.05, 0.1, '#d9ae92', M.RENDER, 'd'); }
  }
  course(m, all, 3.55, 3.75, 0.12, '#dfd2c0', M.RENDER); course(m, all, top - 0.12, top + 0.12, 0.26, TERRA, M.RENDER);
  crest(m, nose, N / 2, top + 1, N * 0.9, 'arch', '#d9ae92', TERRA); urn(m, front, 0.1, top + 1.05, -0.1, TERRA, 0.8); urn(m, side, S - 0.1, top + 1.05, -0.1, TERRA, 0.8);
  yield;
  arched(m, nose, N / 2, 0.05, 1.35, 3.05, 0.03, RED, { door: '#4f78a0', spokes: 4, edge: 0.2 });
  for (const [f, x, w] of [[front, 1.6, 1.2], [front, 3.7, 1.2], [front, 8.6, 1.5], [side, 2.4, 1.5], [side, 5.4, 1.2], [side, 11.4, 1.2]] as [Frame, number, number][]) { arched(m, f, x, 0.85, w, 2.15, 0, '#efe9dc', { bars: 1, sill: '#dfd2c0' }); voussoirs(m, f, x, 0.85, w + 0.2, 2.27, 0.03, '#dfc9b4', 0.18); }
  arched(m, front, 6.2, 0, 1.05, 2.9, 0, RED, { door: '#8c4a40' }); arched(m, side, 8.4, 0.1, 1.05, 2.9, 0, RED, { door: '#6d5647' });
  yield;
  for (const [f, xs] of [[front, [2.4, 6, 9]], [nose, [N / 2]], [side, [2.3, 6.4, 10.6]]] as [Frame, number[]][]) for (const x of xs) { const w = f === nose ? 0.62 : 1.05; panes(m, f, x - w + 0.05, 4.43, x + w - 0.05, 5.87, 2, 1, BROWN); m.box(f, x - w - 0.14, 4.22, 0, x + w + 0.14, 4.35, 0.12, '#dfd2c0', M.PLAIN, 'b'); }
  b.solids.push({ p, top: y + top });
}

/** 12: sandstone on a rock-faced base, with a balcony of dark crossed timbers wrapped round its corner. */
export function* timberCorner(b: Brush) {
  const A: P2 = [866.1, -141.8], B: P2 = [860.9, -140.8], C: P2 = [863.7, -127.1], D: P2 = [869.1, -128.2], p = [A, B, C, D];
  const m = b.chunks.at(865, -135), y = ground(862, -141.4) + 0.16, front = wall(A, B, y), side = wall(D, A, y), W = long(A, B), S = long(D, A), top = 6.4, TIMB = '#5f5048', SH = '#efece4', all: [Frame, number][] = [[side, S], [front, W]];
  shell(m, p, y, top, SAND, M.STONE, -4); for (const [f, w] of all) m.box(f, 0, -3.4, 0, w, 0.35, 0.09, ROCK, M.STONE, 'bd');
  const s: RoofSpec = { c: '#a9afb2', kind: M.IRON, trim: '#efece4', wall: SAND, wallKind: M.STONE, over: 0.5, side: 0.2 };
  gable(m, side, S, 5.35, top, 0.72, s); course(m, all, 3.2, 3.4, 0.08, PALE, M.RENDER);
  yield;
  const shut = (f: Frame, x: number, h: number) => { georgian(m, f, x, h, 0.9, 1.75, '#f3f0e6', PALE, 2, 4); for (const e of [-0.72, 0.72]) m.box(f, x + e - 0.21, h, 0, x + e + 0.21, h + 1.75, 0.07, SH, M.BOARD, 'b'); };
  shut(front, 3.9, 0.85); for (const x of [1.5, 3.8]) shut(front, x, 4.15); for (const x of [2.4, 6.2]) shut(side, x, Math.max(0.85, rise(side, x) + 0.7)); for (const x of [2.4, 6.2, 9.6, 12.2]) shut(side, x, 4.15);
  m.box(front, 1.1, -0.2, 0, 2.15, 2.7, 0.12, PALE, M.RENDER, 'bd'); m.box(front, 1.2, 0, 0.12, 2.05, 2.1, 0.15, '#54685c', M.PLAIN, 'bd'); m.box(front, 1.2, 2.16, 0.12, 2.05, 2.58, 0.14, '#8fa3b0', M.GLASS, 'b'); m.box(front, 1, -1, 0, 2.25, 0, 0.45, PALE, M.STONE, 'd');
  yield;
  const run: P2[] = [[S - 4.6, 0], [S, 0], into(side, B)];
  const edges = balcony(m, side, run, { d: 0.95, y: 3.45, iron: TIMB, edge: TIMB, rail: M.BARS, railc: TIMB, timber: true, post: TIMB, brace: TIMB, every: 1.9, roof: { c: '#a9afb2', kind: M.IRON, y: 6.36, drop: 0.35, over: 0.2 } });
  for (const { g, len } of edges) for (let x = 0.1, n = Math.max(1, Math.round(len / 1.9)), k = 0; k < n; k++, x = 0.1 + ((len - 0.2) * k) / n) { const u = x + (len - 0.2) / n; m.rod(g.at(x, 3.52, 0), g.at(u, 4.42, 0), 0.035, 0.035, TIMB, 4); m.rod(g.at(x, 4.42, 0), g.at(u, 3.52, 0), 0.035, 0.035, TIMB, 4); }
  chimney(m, side, 9.6, -2.7, top + 1, top + 3.4, SAND, M.STONE); chimney(m, side, 1.2, -2.7, top + 1, top + 3.4, SAND, M.STONE);
  b.solids.push({ p, top: y + top });
}

/** 10: the big sandstone house at the bottom of the hill, green sashes under a green roof, with a glazed end that looks at the harbour. */
export function* greenRoof(b: Brush) {
  const A: P2 = [884.6, -146], B: P2 = [871.6, -143.8], C: P2 = [875, -127], D: P2 = [882, -128], E: P2 = [886.7, -136.4], p = [A, B, C, D, E];
  const m = b.chunks.at(878, -137), y = ground(873, -144.6) + 0.12, front = wall(A, B, y), west = wall(B, C, y), east = wall(E, A, y), back = wall(D, E, y), W = long(A, B), S = long(B, C), L = long(E, A), K = long(D, E), top = 6.7, G = '#4f7361', CREAM = '#ece1c6', ROOF = '#b7cbb8';
  shell(m, p, y, top, SAND, M.STONE, -5); hipOver(m, front, p.map((q) => into(front, q)), top + 0.05, 0.5, 0.55, ROOF, M.IRON, '#e4dcc8');
  // The eastern end is rendered cream, all glass above.
  const CUT = 4.1;
  for (const [f, x0, x1] of [[front, 0, CUT], [east, 0, L], [back, 0, K]] as [Frame, number, number][]) {
    m.box(f, x0, -4.6, 0, x1, top, 0.04, CREAM, M.RENDER, 'bd'); m.box(f, x0, 3.3, 0.04, x1, 3.5, 0.12, '#f6efdc', M.PLAIN, 'b');
    const n = Math.max(2, Math.round((x1 - x0) / 1.25)), w = (x1 - x0 - 0.3) / n; for (let k = 0; k < n; k++) panes(m, f, x0 + 0.22 + k * w, 4.7, x0 + 0.08 + (k + 1) * w, 6.25, 1, 2, G, M.GLASS, 0.04);
  }
  yield;
  course(m, [[front, W], [west, S]], -4, 0.3, 0.08, ROCK, M.STONE); course(m, [[west, S]], 3.3, 3.48, 0.07, PALE, M.RENDER); m.box(front, CUT, 3.3, 0, W, 3.48, 0.07, PALE, M.RENDER, 'b');
  for (const x of [5.4, 7.7, 10.2]) georgian(m, front, x, 4.05, 1, 1.95, G, PALE);
  for (const x of [5.4, 8]) georgian(m, front, x, 0.85, 1, 1.95, G, PALE);
  m.box(front, 10.55, -0.2, 0, 11.95, 3, 0.07, PALE, M.RENDER, 'bd'); m.box(front, 10.75, -0.2, 0.07, 11.75, 2.35, 0.11, '#4a5f54', M.PLAIN, 'bd'); m.box(front, 10.75, 2.42, 0.07, 11.75, 2.85, 0.1, '#8fa3b0', M.GLASS, 'b'); m.box(front, 10.4, -1.2, 0, 12.1, -0.06, 0.5, PALE, M.STONE, 'd');
  // The wall behind the bus shelter: one wide window, two slots.
  panes(m, east, L - 4.4, 0.3, L - 2, 1.5, 3, 2, G, M.GLASS, 0.04); for (const x of [2.2, 3.2]) panes(m, east, x, 0.5, x + 0.5, 1.6, 1, 2, '#f6efdc', M.GLASS, 0.04);
  yield;
  for (const [x, s] of [[2.6, 4.05], [7.4, 4.05], [12.4, 4.05], [12.4, 0.95], [7.4, 0.95]]) { if (rise(west, x) > s - 0.1) continue; georgian(m, west, x, s, 0.95, 1.85, G, PALE); }
  for (const x of [1.6, 3.4]) georgian(m, front, x - 0.2, 0.5, 0.9, 1.6, G, '#f6efdc', 2, 3);
  // The green balcony on the harbour corner.
  balcony(m, back, [[0.4, 0], [K, 0]], { d: 1.5, y: 3.55, iron: G, edge: G, rail: M.BARS, timber: true, post: G, foot: -4.2, every: 2.6, brace: G });
  for (const x of [K * 0.3, K * 0.72]) { georgian(m, back, x, 0.8, 1, 1.9, G, '#f6efdc'); panes(m, back, x - 0.55, 3.72, x + 0.55, 6.03, 2, 1, G, M.GLASS, 0.115); }
  chimney(m, front, 6.2, -5, top + 1, top + 4, mixHex(SAND, '#c98a62', 0.25), M.STONE); chimney(m, front, 10.6, -9, top + 1, top + 4, mixHex(SAND, '#c98a62', 0.25), M.STONE);
  m.rod(front.at(CUT + 0.12, 0, 0.14), front.at(CUT + 0.12, top, 0.14), 0.05, 0.05, G, 5);
  b.solids.push({ p, top: y + top });
}

/** 2–8 Weston Street: one low storey of sandstone below the turning circle, facing the water. */
export function boatshed(b: Brush) {
  const A: P2 = [908.9, -126.8], B: P2 = [896.1, -123.2], C: P2 = [897.5, -114.9], D: P2 = [909.9, -117.5], p = [A, B, C, D], m = b.chunks.at(903, -121), y = -16.5, front = wall(A, B, y), west = wall(B, C, y), east = wall(D, A, y), W = long(A, B), top = 3.3, G = '#5f7a86';
  shell(m, p, y, top, SAND, M.STONE, -4);
  gable(m, front, W, 8.6, top, 0.62, { c: '#93a1ad', kind: M.IRON, trim: '#f1ede2', wall: SAND, wallKind: M.STONE, over: 0.4, side: 0.15 });
  course(m, [[front, W], [west, long(B, C)], [east, long(D, A)]], -4, 0.2, 0.07, ROCK, M.STONE);
  for (const x of [1.8, 4.6, 10.9]) georgian(m, front, x, 0.8, 1, 1.75, '#f1ede2', PALE); m.box(front, 7.2, -0.6, 0, 8.4, 2.6, 0.095, G, M.PLAIN, 'bd'); m.box(front, 7.35, 0.9, 0.095, 8.25, 2.3, 0.12, '#8fa3b0', M.GLASS, 'b');
  for (const x of [2.4, 6.2]) { georgian(m, west, x, 0.9, 0.95, 1.7, '#f1ede2', PALE); georgian(m, east, x, 0.7, 1.05, 1.8, '#f1ede2', PALE); }
  chimney(m, front, 0.5, -4.3, top + 1.6, top + 4.6, SAND, M.STONE); chimney(m, front, W - 0.5, -4.3, top + 1.6, top + 4.6, SAND, M.STONE);
  lean(m, east, 0.2, long(D, A) - 0.2, 2.9, 1.8, 0.5, '#93a1ad', '#f1ede2'); for (const x of [0.4, 4, 8.4]) m.rod(east.at(x, -4, 1.7), east.at(x, 2.4, 1.7), 0.07, 0.07, '#f1ede2', 6);
  b.solids.push({ p, top: y + top });
}
