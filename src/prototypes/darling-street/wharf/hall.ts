import { arched, balcony, blind, chimney, crest, dormer, hipOver, plate, sash, type RoofSpec } from '../kit';
import { ground } from '../land';
import { mixHex, type Frame } from '../mesher';
import { panes } from '../parade';
import { spill } from '../props';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';
import { course, georgian, into, lid, long, pediment, porch, rail, shell, wall } from './tools';

const STONE = '#ded0b2', CHAR = '#55585c', INK = '#4b5660';

/** 51 Darling Street: one storey in a classical mood, pale grey picked out in charcoal, with a terrace on its roof. */
export function annexe(b: Brush) {
  const A: P2 = [674.7, -122.25], B: P2 = [690.3, -125.05], m = b.chunks.at(682, -124), L = long(A, B), y = ground(677, -122) + 0.05, f = wall(A, B, y), c = '#dcdeda', top = 4.05;
  const C: P2 = [688.7, -133.6], D: P2 = [673.1, -130.8], p = [A, B, C, D];
  shell(m, p, y, top, c, M.RENDER); lid(m, p, y + top - 0.35, '#c3c0b6', M.TILE);
  course(m, [[f, L]], 3.2, 3.32, 0.12, CHAR); course(m, [[f, L]], top - 0.08, top + 0.06, 0.18, CHAR);
  // Pilasters between the bays, and three small pediments.
  const bays = [0, 3.1, 6.2, 9.3, 12.2, L];
  for (const x of bays) { const u = Math.min(L - 0.2, Math.max(0.2, x)); m.box(f, u - 0.2, -1.4, 0, u + 0.2, 3.2, 0.12, '#eceded', M.RENDER, 'bd'); m.box(f, u - 0.27, 2.98, 0, u + 0.27, 3.2, 0.18, CHAR, M.PLAIN, 'b'); m.box(f, u - 0.26, -1.4, 0, u + 0.26, 0.25, 0.16, '#c3c6c4', M.RENDER, 'bd'); }
  for (const i of [0, 2, 4]) { const x = (bays[i] + bays[i + 1]) / 2; pediment(m, f, x, top + 0.06, 2.7, 0.72, c, CHAR); }
  panes(m, f, 0.55, 0.55, 2.75, 2.75, 3, 3, CHAR, M.SHOP); panes(m, f, 6.6, 0.25, 8.9, 2.75, 3, 3, CHAR, M.SHOP);
  for (const x of [3.45, 9.6]) { const w = x < 5 ? 2.4 : 2.25; m.box(f, x, -1, 0.01, x + w, 2.7, 0.05, '#8c9092', M.PALING, 'bd'); m.box(f, x - 0.1, 2.7, 0, x + w + 0.1, 2.84, 0.09, CHAR, M.PLAIN, 'b'); }
  // Black doors under a round head, with the number on the wall.
  const dx = (12.2 + L) / 2;
  plate(m, f, [[dx, -0.6], [dx + 0.95, -0.6], ...Array.from({ length: 11 }, (_, i): P2 => [dx + Math.cos((i / 10) * Math.PI) * 0.95, 1.75 + Math.sin((i / 10) * Math.PI) * 0.95]), [dx - 0.95, -0.6]], 0, 0.05, '#eceded');
  arched(m, f, dx, -0.5, 1.6, 3.05, 0.05, '#3e4146', { door: '#3e4146' });
  b.signs.add(f, dx + 1.25, 1.7, 0.03, 0.4, 0.3, '51', c, CHAR);
  // The rail of the terrace, set back, and the dark pavilion behind it.
  rail(b, [[675.2, -123.4], [689.6, -126]], { h: 1, c: CHAR, rails: [1, 0.12], mesh: CHAR, at: () => y + top - 0.35, seg: false });
  const P: P2[] = [[674, -127.4], [680.4, -128.6], [679.2, -135], [672.8, -133.8]], g = wall(P[0], P[1], y);
  shell(m, P, y, 6.2, '#d3d5d1', M.RENDER); hipOver(m, g, P.map((q) => into(g, q)), 6.2, 0.62, 0.45, '#5a5e64', M.SLATE, '#eceded');
  for (const x of [1.4, 3.3, 5.2]) sash(m, g, x, 4.1, 0.95, 1.6, 0, '#eceded', { panes: 1 });
  b.solids.push({ p, top: y + top }, { p: P, top: y + 8 });
}

/** The Oddfellows Hall: two storeys of squared sandstone on the corner of Nicholson Street, its corner cut off for the door. */
export function* hall(b: Brush) {
  const A: P2 = [690.4, -125], B: P2 = [699.9, -126.75], C: P2 = [701.2, -128.8], D: P2 = [692.7, -141.9], E: P2 = [684.9, -136.8], p = [A, B, C, D, E];
  const m = b.chunks.at(695, -130), y = ground(695, -124.6) + 0.06, front = wall(A, B, y), nose = wall(B, C, y), side = wall(C, D, y), W = long(A, B), Q = long(B, C), S = long(C, D), top = 7.5, all: [Frame, number][] = [[front, W], [nose, Q], [side, S]];
  shell(m, p, y, top, STONE, M.STONE);
  course(m, all, 3.72, 3.92, 0.1, '#c9b083', M.RENDER); course(m, all, top - 0.34, top - 0.14, 0.16, '#cbb388', M.RENDER); course(m, all, top - 0.14, top + 0.04, 0.32, '#e0cda4', M.RENDER); course(m, all, -1.6, 0.42, 0.06, '#cfbf9d', M.STONE);
  hipOver(m, front, p.map((q) => into(front, q)), top + 0.04, 0.58, 0.42, '#ccd2d2', M.IRON, '#e4dcc8');
  // Paler stones up the corners.
  for (const [f, x] of [[front, 0.22], [front, W - 0.22], [nose, 0.2], [nose, Q - 0.2], [side, 0.22], [side, S - 0.22]] as [Frame, number][]) for (let k = 0; k < 15; k++) { const w = k % 2 ? 0.2 : 0.3; if (k * 0.48 + 0.9 > top - 0.4) break; m.box(f, Math.max(0, x - w), 0.46 + k * 0.48, 0, x + w, 0.46 + k * 0.48 + 0.44, 0.045, '#e4d1a8', M.RENDER, 'b'); }
  yield;
  // A shopfront in ink blue: three great windows of many panes under its name.
  m.box(front, 0.5, 0, 0, W - 0.5, 3.6, 0.09, INK, M.PLAIN, 'bd'); m.box(front, 0.36, 3.55, 0, W - 0.36, 3.72, 0.3, mixHex(INK, '#ffffff', 0.12), M.PLAIN, 'b');
  for (let k = 0; k < 3; k++) { const x0 = 0.85 + k * 2.7, x1 = x0 + 2.35; if (k === 1) { panes(m, front, x0 + 0.95, 0.75, x1, 2.8, 3, 5, '#e6e2d4', M.SHOP, 0.09); m.box(front, x0, 0, 0.09, x0 + 0.85, 2.6, 0.13, '#3d4852', M.PLAIN, 'bd'); m.box(front, x0 + 0.12, 1.1, 0.13, x0 + 0.73, 2.4, 0.15, '#8fa3b0', M.GLASS, 'b'); } else panes(m, front, x0, 0.75, x1, 2.8, 5, 5, '#e6e2d4', M.SHOP, 0.09); m.box(front, x0, 0.12, 0.09, x1, 0.6, 0.12, mixHex(INK, '#ffffff', 0.1), M.PLAIN, 'b'); }
  b.signs.add(front, W / 2, 2.98, 0.1, 6.6, 0.48, 'ODDFELLOWS HALL', INK, '#ece4cf');
  for (const x of [W * 0.28, W * 0.72]) { georgian(m, front, x, 4.65, 1.05, 1.95, '#4d5258', '#e0cda4', 2, 4); m.box(front, x - 0.78, 6.68, 0, x + 0.78, 6.98, 0.06, '#e4d1a8', M.RENDER, 'b'); }
  yield;
  // The corner door, and the arched window beside it.
  arched(m, nose, Q / 2, 0, 1.25, 3.15, 0.02, '#e4d1a8', { door: '#4a3f3a', spokes: 5, edge: 0.18 }); georgian(m, nose, Q / 2, 4.65, 0.95, 1.95, '#4d5258', '#e0cda4', 2, 4);
  arched(m, side, 2, 0.95, 1.35, 2.35, 0.02, '#4d5258', { bars: 2, edge: 0.12, sill: '#e0cda4' });
  for (const x of [4.9, 7.2, 9.8, 12.6]) georgian(m, side, x, 1.35, 0.8, 1.45, '#4d5258', '#e0cda4', 2, 4);
  for (let k = 0; k < 6; k++) { const x = 1.5 + k * 2.5; georgian(m, side, x, 4.7, 0.78, 1.85, '#4d5258', '#e0cda4', 2, 4); m.box(side, x - 0.6, 6.63, 0, x + 0.6, 6.88, 0.05, '#e4d1a8', M.RENDER, 'b'); }
  const s: RoofSpec = { c: '#ccd2d2', kind: M.IRON, trim: '#e4dcc8', wall: '#e4dcc8', wallKind: M.BOARD, over: 0.2, side: 0.12 };
  for (const x of [5.2, 9.8]) dormer(m, side, x, -1.1, -3.4, top + 0.72, s);
  yield;
  chimney(m, side, 13.6, -2.2, top, top + 3, '#cdb488', M.STONE);
  for (const [f, x] of [[front, W - 0.14], [side, S - 0.4]] as [Frame, number][]) m.rod(f.at(x, 0, 0.12), f.at(x, top - 0.3, 0.12), 0.05, 0.05, '#8d9294', 5);
  b.solids.push({ p, top: y + top });
}

/** 49: the shop on the other corner, taupe above and panelled white along the top, with a verandah and a balcony that turn with the street. */
export function* corner(b: Brush) {
  const A: P2 = [713, -138.8], B: P2 = [717.6, -132], C: P2 = [719.4, -130.9], D: P2 = [723.4, -131.75], E: P2 = [722, -142], p = [A, B, C, D, E];
  const m = b.chunks.at(717, -134), y = ground(719.4, -130.2) + 0.1, S = wall(A, B, y), N = wall(B, C, y), F = wall(C, D, y), SL = long(A, B), NL = long(B, C), FL = long(C, D), all: [Frame, number][] = [[S, SL], [N, NL], [F, FL]];
  const c = '#b5a999', CREAM = '#eee3c9', BAND = '#8c7360', top = 6.8;
  shell(m, p, y, top + 1.2, c, M.RENDER, -4); lid(m, p, y + top + 0.5, '#a9adab', M.IRON);
  // The white parapet in panels, between brown mouldings.
  for (const [f, w] of all) {
    m.box(f, -0.02, top, 0, w + 0.02, top + 1.2, 0.05, '#efece2', M.RENDER, 'b');
    const n = Math.max(1, Math.round(w / 1.7)); for (let k = 0; k < n; k++) for (const [q, col, z] of [[0.14, BAND, 0.065], [0.2, '#f4f1e8', 0.075]] as [number, string, number][]) m.box(f, (w * k) / n + q, top + 0.12 + q, 0.05, (w * (k + 1)) / n - q, top + 1.12 - q, z, col, M.PLAIN, 'b');
  }
  course(m, all, top - 0.08, top + 0.1, 0.16, BAND); course(m, all, top + 1.12, top + 1.28, 0.16, BAND);
  crest(m, N, NL / 2, top + 1.28, NL * 0.92, 'tri', '#efece2', BAND);
  yield;
  // Shop windows in dark timber, the door on the corner.
  for (const [f, x0, x1, nx] of [[S, 4.4, 7.7, 4], [S, 0.6, 2.4, 2], [F, 0.5, 3.6, 4]] as [Frame, number, number, number][]) { const lo = Math.max(0.6, ground(f.at(x0, 0, 0.5)[0], f.at(x0, 0, 0.5)[2]) - y + 0.45); panes(m, f, x0, lo, x1, 2.7, nx, 1, '#6b4f3f', M.SHOP); m.box(f, x0 - 0.1, lo - 0.55, 0, x1 + 0.1, lo - 0.08, 0.08, '#7a5c48', M.BOARD, 'bd'); m.box(f, x0 - 0.05, 2.16, 0.05, x1 + 0.05, 2.23, 0.1, '#6b4f3f', M.PLAIN, 'b'); }
  m.box(N, 0.35, -0.1, 0, NL - 0.35, 2.75, 0.06, '#6b4f3f', M.PLAIN, 'bd'); panes(m, N, 0.55, 0.5, NL - 0.55, 2.1, 2, 1, '#6b4f3f', M.SHOP, 0.05);
  for (const x of [1.6, 3.9]) sash(m, S, x, 4.2, 0.95, 1.75, 0, CREAM, { panes: 2, sill: BAND });
  for (const [f, x] of [[S, 6.6], [N, NL / 2], [F, 1.2], [F, 3]] as [Frame, number][]) sash(m, f, x, 3.7, 0.95, 2.25, 0, CREAM, { panes: 2 });
  yield;
  // Cream posts and curved brackets carry a roof right round, and a balcony over its corner.
  porch(b, [A, B, C, D], { d: 2.1, y: y + 3, top: y + 3.42, c: '#b9beb9', edge: CREAM, deep: 0.26, posts: CREAM, every: 2.7, brace: true });
  const at = into(S, C), run: P2[] = [[SL - 3.6, 0], [SL, 0], [at[0], at[1]], into(S, [C[0] + (D[0] - C[0]) * 0.72, C[1] + (D[1] - C[1]) * 0.72])];
  const edges = balcony(m, S, run, { d: 1.85, y: 3.5, iron: CREAM, edge: CREAM, rail: M.PICKET, railc: CREAM, timber: true, post: CREAM, high: 1, every: 1.9, roof: { c: '#b9beb9', kind: M.IRON, y: 6.62, drop: 0.5, over: 0.25 } });
  for (const { g, len } of edges) blind(m, g, 0.1, len - 0.1, 6, 0.85, 0.02, '#cdbb98');
  for (const [q, h, r] of [[B, 5.8, 0.9], [A, 5, 1.1], [[716, -134.2], 3.6, 0.8]] as [P2, number, number][]) spill(b, q[0] - 0.2, q[1] + 0.2, h, [r, 0.6, r * 0.8], ['#7f9c5c', '#93ab62', '#b98a6a'], 26, 0.3);
  chimney(m, F, 1.4, -6, top, top + 2.8, '#a87a62', M.BRICK);
  b.solids.push({ p, top: y + top });
}
