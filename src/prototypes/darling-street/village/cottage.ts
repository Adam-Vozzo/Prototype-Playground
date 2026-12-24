import { arched, bracket, chimney, door, lace, lean, plate, prism, railing, voussoirs } from '../kit';
import { ground } from '../land';
import { Frame, hex, mixHex, type Mesher, type V3 } from '../mesher';
import { bench, cafeTable, pot, spill, stool } from '../props';
import type { Brush, Deck, P2, Part } from '../section';
import { M } from '../shaders';

// ── 342: the Cottage ────────────────────────────────────────────────────────
// A sandstone cottage of the 1880s, now a bar: a gabled wing beside a verandah, seven metres back from the footpath behind a
// walled terrace of tables. The plan is the aerial's; the heights come from the fall of the hill between footpath and front door.

/** The corner by the Atrium, the far corner, and the way the front runs between them. */
const A: P2 = [-649, -186.8], E: P2 = [-658.9, -189], WIDE = Math.hypot(E[0] - A[0], E[1] - A[1]), U: P2 = [(E[0] - A[0]) / WIDE, (E[1] - A[1]) / WIDE];
/** A spot `t` metres along the front from the Atrium and `d` back from the footpath. */
const at = (t: number, d: number): P2 => [A[0] + U[0] * t + U[1] * d, A[1] + U[1] * t - U[0] * d];
/** True heights: the footpath at the foot of the steps, the terrace, the verandah. */
const FOOT = 17.16, TERRACE = 18.3, FLOOR = TERRACE + 0.16;
/** The steps, from and to along the front; the first stands out on the footpath, the last is the terrace. */
const S0 = 4.2, S1 = 6.6, OUT = 0.32, TREAD = 0.3, N = 7, TOP = TREAD * (N - 2);
/** How far back the wing and the verandah's wall stand, where one meets the other, the far end, and the back of the house. */
const WING = 6.7, WALL = 8.9, MID = 4.6, END = 8.55, BACK = 14.6, EAVE = 3.35;

const flat = (y: number, ...p: P2[]): Deck => ({ level: 1, p: p.map(([t, d]) => at(t, d)), line: [[...at(0, 0), y], [...at(WIDE, 0), y]] });
const decks: Deck[] = [
  flat(TERRACE, [0, 0.35], [S0, 0.35], [S0, WING + 0.1], [0, WING + 0.1]), flat(TERRACE, [S1, 0.35], [WIDE, 0.35], [WIDE, WING + 0.1], [S1, WING + 0.1]), flat(TERRACE, [S0, TOP], [S1, TOP], [S1, WING + 0.1], [S0, WING + 0.1]),
  // The slope under the steps keeps just below them.
  { level: 1, p: [at(S0, -OUT), at(S1, -OUT), at(S1, TOP), at(S0, TOP)], line: [[...at((S0 + S1) / 2, -OUT), FOOT - 0.03], [...at((S0 + S1) / 2, TOP), TERRACE - 0.03]] },
  flat(FLOOR, [MID, WING + 0.1], [END, WING + 0.1], [END, WALL], [MID, WALL]),
];

const STONE = '#dcc296', PALE = '#ecdcb8', DEEP = '#c9ab7c', IRON = '#33363b', CREAM = '#f4eedd', TIN = '#a9b3b4', TILE = '#b8604a', GREEN = '#40594d', GLOW = '#ffe6a6', LEAF = ['#6c8a55', '#7f9c5c', '#93ab62'];

/** A market umbrella: eight ribs, a short skirt, the pole and its foot. */
function umbrella(m: Mesher, [x, z]: P2, r: number, rim: number, top: number) {
  const y = ground(x, z), q = (j: number, k: number, h: number): V3 => [x + Math.cos(j * 0.785) * k, y + h, z + Math.sin(j * 0.785) * k];
  m.rod([x, y, z], [x, y + top + 0.12, z], 0.03, 0.028, '#a08a6c', 6); m.rod([x, y, z], [x, y + 0.1, z], 0.3, 0.26, '#8b8780', 10);
  for (let k = 0; k < 8; k++) {
    m.poly([q(k + 1, r, rim), q(k, r, rim), [x, y + top, z]], k % 2 ? '#f3efe4' : '#e8e3d6', M.PLAIN); m.poly([q(k, r, rim), q(k + 1, r, rim), [x, y + top - 0.05, z]], '#d6cfbf', M.PLAIN);
    m.poly([q(k + 1, r, rim - 0.16), q(k, r, rim - 0.16), q(k, r, rim), q(k + 1, r, rim)], '#eee9dc', M.PLAIN);
  }
}
/** Bulbs strung from one point to another. */
function festoon(m: Mesher, a: V3, e: V3, n: number, sag: number) {
  const p = (k: number): V3 => { const t = k / n; return [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (e[2] - a[2]) * t]; };
  for (let k = 0; k < n; k++) { const q = p(k + 0.5); m.rod(p(k), p(k + 1), 0.012, 0.012, '#5b5850', 3, M.WIRE); m.blob([q[0], q[1] - 0.09, q[2]], [0.05, 0.065, 0.05], GLOW, 1, 0, 5); }
}

/** The wall along the footpath, its spears, and the steps up between lantern-topped piers. */
function* front(b: Brush, f: Frame, m: Mesher) {
  const low = FOOT - TERRACE - 0.5, bar = (t: number, d: number, y = 0.1): V3 => f.at(t, y, -d);
  for (const [x0, x1] of [[0.06, S0 - 0.5], [S1 + 0.5, WIDE]]) {
    m.box(f, x0, low, -0.4, x1, 0, 0, STONE, M.STONE, 'd'); m.box(f, x0, 0, -0.46, x1, 0.1, 0.05, PALE, M.RENDER, 'd');
    railing(m, bar(x0, 0.2), bar(x1, 0.2), 1.02, IRON, M.BARS);
    m.box(f, x0, 0.26, -0.215, x1, 0.29, -0.185, IRON);
    // Spearheads on every other bar, and a heavier upright now and then.
    const n = Math.round((x1 - x0) / 0.24), at4 = Math.round(n / 3);
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; if (i % at4 === 0) m.box(f, x - 0.03, 0.1, -0.23, x + 0.03, 1.2, -0.17, IRON, M.PLAIN, 'd'); m.rod(f.at(x, 1.12, -0.2), f.at(x, 1.28, -0.2), 0.035, 0.004, IRON, 4); }
    b.solids.push({ p: [at(x0, 0), at(x1, 0), at(x1, 0.4), at(x0, 0.4)], top: TERRACE + 0.1 });
    yield;
  }
  // Seven steps: the lowest wraps the feet of the piers.
  const rise = (TERRACE - FOOT) / N;
  for (let k = 0; k < N; k++) {
    const wrap = k ? 0 : 0.62, y = FOOT - TERRACE + rise * (k + 1), z = k ? -TREAD * (k - 1) : OUT;
    m.box(f, S0 - wrap, low, k ? -TOP - 0.02 : -TREAD, S1 + wrap, y, z, k % 2 ? '#d9c199' : '#d3b98e', M.RENDER, wrap ? 'bd' : 'bdlr');
    m.box(f, S0 - wrap - (wrap ? 0.03 : 0), y - 0.05, z - 0.07, S1 + wrap + (wrap ? 0.03 : 0), y + 0.014, z + 0.035, PALE, M.PLAIN, 'b');
  }
  yield;
  for (const [x, s] of [[S0, -1], [S1, 1]]) {
    const w = (q: number) => x + s * q, box = (p: number, q: number, y0: number, z0: number, y1: number, z1: number, c: string, kind: number, skip = '') => m.box(f, Math.min(w(p), w(q)), y0, z0, Math.max(w(p), w(q)), y1, z1, c, kind, skip);
    // The cheek beside the steps, railed along the top.
    box(0, 0.28, low, -TOP - 0.1, 0, -0.42, STONE, M.STONE, 'd'); box(-0.03, 0.31, 0, -TOP - 0.14, 0.1, -0.42, PALE, M.RENDER, 'd');
    railing(m, f.at(w(0.14), 0.1, -0.44), f.at(w(0.14), 0.1, -TOP - 0.06), 0.96, IRON, M.BARS); m.box(f, w(0.14) - 0.03, 0.1, -TOP - 0.09, w(0.14) + 0.03, 1.14, -TOP - 0.03, IRON, M.PLAIN, 'd'); m.blob(f.at(w(0.14), 1.2, -TOP - 0.06), [0.05, 0.06, 0.05], IRON, 1, 0, 6);
    // A handrail down the steps.
    const h = (d: number, y: number): V3 => f.at(w(-0.12), y, -d), foot = FOOT - TERRACE;
    m.rod(h(-0.1, foot + 1.02), h(TOP + 0.1, 0.98), 0.028, 0.028, IRON, 6); m.rod(h(-0.1, foot + 0.12), h(-0.1, foot + 1.02), 0.024, 0.024, IRON, 5); m.rod(h(TOP + 0.1, 0), h(TOP + 0.1, 0.98), 0.024, 0.024, IRON, 5);
    // The pier: a base, a shaft, a cap, and a lantern on top.
    box(-0.02, 0.56, low, -0.5, 0.02 - 0.35, 0.09, DEEP, M.STONE, 'd'); box(0.02, 0.52, -0.33, -0.46, 1.32, 0.05, STONE, M.STONE, 'd'); box(-0.05, 0.59, 1.32, -0.53, 1.44, 0.12, PALE, M.RENDER); box(0.06, 0.48, 1.44, -0.42, 1.52, 0.01, PALE, M.RENDER, 'd');
    const c = (y: number): V3 => f.at(w(0.27), y, -0.205);
    m.rod(c(1.52), c(1.6), 0.1, 0.07, IRON, 6); m.rod(c(1.6), c(1.94), 0.09, 0.14, GLOW, 6); m.rod(c(1.94), c(2.1), 0.18, 0.03, IRON, 6); m.blob(c(2.13), [0.03, 0.04, 0.03], IRON, 1, 0, 5);
    b.solids.push({ p: [at(w(-0.02), -0.1), at(w(0.56), -0.1), at(w(0.56), 0.5), at(w(-0.02), 0.5)], top: TERRACE + 1.4 });
    b.segs.push([...at(w(0.14), 0.4), ...at(w(0.14), TOP + 0.05)]);
    yield;
  }
  // Its name, on a board let into the wall beside the steps and on the pier.
  m.box(f, S1 + 0.95, -0.72, 0, S1 + 3.05, -0.14, 0.05, IRON); b.signs.add(f, S1 + 2, -0.68, 0.066, 2, 0.5, 'The Cottage', IRON, '#f3e6c4');
  yield;
  // Greenery thick behind the spears, some of it let down over the wall.
  for (const [x0, x1] of [[0.4, S0 - 0.7], [S1 + 0.8, WIDE - 0.3]]) for (let x = x0; x <= x1; x += 0.5) {
    const p = at(x, 0.62); b.leaves.clump([p[0], TERRACE + 0.42, p[1]], [0.4, 0.46, 0.34], 15, 0.32, LEAF.map(hex), b.rand, 0.7);
    if (Math.round(x * 2) % 4 === 1) { const q = at(x, 0.02); b.leaves.clump([q[0], TERRACE + 0.02, q[1]], [0.36, 0.3, 0.12], 9, 0.24, [[124, 150, 86], [160, 180, 106], [244, 240, 226]], b.rand, 0.8); }
  }
}

function* house(b: Brush, f: Frame, m: Mesher) {
  const lift = FLOOR - TERRACE, P = (t: number, y: number, d: number): V3 => f.at(t, y, -d), top = lift + EAVE;
  const plan: P2[] = [[0.05, -WING], [MID, -WING], [MID, -WALL], [END, -WALL], [END, -BACK], [0.05, -BACK]];
  prism(m, f, plan, -2.2, top, STONE, M.STONE);
  b.solids.push({ p: [at(0.05, WING), at(MID, WING), at(MID, BACK), at(0.05, BACK)], top: TERRACE + top + 1.4 }, { p: [at(MID, WALL), at(END, WALL), at(END, BACK), at(MID, BACK)], top: TERRACE + top + 1.2 });
  // The wing's roof runs back from the street, the other lies along it and is hipped at the far end.
  const R = 2.33, steep = 0.98, peak = top + steep * R, over = 0.35, ye = top - steep * over, low = top - 0.76 * 0.3, ridge = top + 0.76 * (BACK - WALL) / 2, dm = (WALL + BACK) / 2, F = WING - 0.42;
  m.poly([P(MID + over, ye, F), P(MID + over, ye, BACK + 0.2), P(R, peak, BACK + 0.2), P(R, peak, F)], TILE, M.TILE); m.poly([P(0, top - steep * 0.05, BACK + 0.2), P(0, top - steep * 0.05, F), P(R, peak, F), P(R, peak, BACK + 0.2)], mixHex(TILE, '#8a4a40', 0.25), M.TILE);
  m.poly([P(R, low, WALL - 0.3), P(END + 0.3, low, WALL - 0.3), P(END - 2.5, ridge, dm), P(R, ridge, dm)], TILE, M.TILE); m.poly([P(END + 0.3, low, WALL - 0.3), P(END + 0.3, low, BACK + 0.3), P(END - 2.5, ridge, dm)], TILE, M.TILE);
  m.poly([P(END + 0.3, low, BACK + 0.3), P(R, low, BACK + 0.3), P(R, ridge, dm), P(END - 2.5, ridge, dm)], TILE, M.TILE);
  const cap = mixHex(TILE, '#fff8ea', 0.25);
  m.rod(P(R, peak, F), P(R, peak, BACK + 0.2), 0.08, 0.08, cap, 5); m.rod(P(R, ridge, dm), P(END - 2.5, ridge, dm), 0.08, 0.08, cap, 5); for (const d of [WALL - 0.3, BACK + 0.3]) m.rod(P(END + 0.3, low, d), P(END - 2.5, ridge, dm), 0.07, 0.07, cap, 5);
  m.rod(P(END + 0.3, low - 0.02, WALL - 0.3), P(END + 0.3, low - 0.02, BACK + 0.3), 0.07, 0.07, CREAM, 5); m.rod(P(MID + over, ye, F), P(MID + over, ye, WALL), 0.06, 0.06, CREAM, 5);
  chimney(m, f, MID + 0.9, -dm, ridge - 0.6, ridge + 1.35, '#c08a68', M.BRICK);
  m.poly([P(MID, top, BACK), P(0.05, top, BACK), P(R, peak - 0.03, BACK)], STONE, M.STONE);
  yield;
  // The gable over the street: carved bargeboards, a finial, a little round vent.
  const g = new Frame(...f.at(0, 0, -WING), f.ux, f.uz);
  m.poly([g.at(0.05, top, 0), g.at(MID, top, 0), g.at(R, peak - 0.04, 0)], STONE, M.STONE, [0.05, top, MID, top, R, peak]);
  m.poly([P(0, ye + steep * 0.3 - 0.03, F), P(0, ye + steep * 0.3 - 0.03, WING), P(R, peak - 0.03, WING), P(R, peak - 0.03, F)], '#d8ceb8', M.BOARD); m.poly([P(MID + over, ye - 0.03, WING), P(MID + over, ye - 0.03, F), P(R, peak - 0.03, F), P(R, peak - 0.03, WING)], '#cfc5af', M.BOARD);
  for (const s of [-1, 1]) {
    const w = s < 0 ? R : MID + over - R, n = Math.round(w / 0.3), y = (q: number) => peak - steep * q, edge: P2[] = Array.from({ length: n * 2 + 1 }, (_, i): P2 => { const q = (w * i) / (n * 2); return [R + s * q, y(q) - (i % 2 ? 0.36 : 0.25)]; });
    for (let i = 0; i < n; i++) { const q: P2[] = [edge[i * 2], edge[i * 2 + 1], edge[i * 2 + 2], [R + s * (w * (i + 1)) / n, y((w * (i + 1)) / n) + 0.03], [R + s * (w * i) / n, y((w * i) / n) + 0.03]]; m.poly((s > 0 ? q.reverse() : q).map(([x, h]) => g.at(x, h, 0.45)).reverse(), CREAM, M.PLAIN); }
  }
  m.rod(g.at(R, peak - 0.75, 0.47), g.at(R, peak + 0.75, 0.47), 0.05, 0.03, CREAM, 6); m.blob(g.at(R, peak + 0.42, 0.47), [0.08, 0.09, 0.08], CREAM, 1, 0, 6); m.box(g, R - 0.62, peak - 0.72, 0.42, R + 0.62, peak - 0.62, 0.49, CREAM);
  for (const [r, c, z] of [[0.36, PALE, 0.03], [0.26, '#6d5a4a', 0.045]] as const) plate(m, g, Array.from({ length: 14 }, (_, i): P2 => [R + Math.cos(i * 0.449) * r, top + 0.95 + Math.sin(i * 0.449) * r]), z - 0.045, z, c);
  // Under it, two round-headed windows in dressed stone; paler blocks up the corners, and a plinth.
  for (const x of [R - 0.72, R + 0.72]) { arched(m, g, x, lift + 0.8, 0.82, 2.05, 0.02, CREAM, { bars: 2, sill: PALE }); voussoirs(m, g, x, lift + 0.8, 1.04, 2.17, 0.035, PALE, 0.2); for (const s of [-0.62, 0.62]) m.box(g, x + s - 0.1, lift + 0.72, 0, x + s + 0.1, lift + 2.33, 0.035, PALE, M.RENDER, 'b'); }
  for (let k = 0, y = lift + 0.42; y < top - 0.35; y += 0.36, k++) for (const r of [0, 1]) { const w = k % 2 ? 0.26 : 0.42; m.box(g, r ? MID - w : 0.05, y, 0, r ? MID + 0.03 : 0.05 + w, y + 0.31, 0.03, PALE, M.RENDER, 'b'); }
  m.box(g, 0.05, -0.1, 0, MID + 0.05, lift + 0.36, 0.06, DEEP, M.STONE, 'bd');
  for (const x of [R - 0.72, R + 0.72]) { m.box(g, x - 0.5, lift + 0.42, 0.06, x + 0.5, lift + 0.66, 0.3, GREEN, M.PLAIN, 'b'); const p = g.at(x, lift + 0.78, 0.18); b.leaves.clump(p, [0.48, 0.16, 0.16], 12, 0.2, [[216, 98, 122], [241, 208, 106], [111, 148, 87], [147, 171, 98]], b.rand, 0.6); }
  yield;
  // The verandah: boards, a lean of old iron, posts and lace; the front door straight up from the steps, a pair of French doors by it.
  const v = new Frame(...f.at(0, lift, -WALL), f.ux, f.uz), D = WALL - WING - 0.1;
  m.box(v, MID, -0.4, 0, END, 0.02, D, '#b79a78', M.BOARD, 'bdl'); m.box(v, MID, -0.12, D - 0.02, END + 0.04, 0.034, D + 0.05, CREAM, M.PLAIN, 'b');
  m.box(v, S0 + 0.35, -0.5, D + 0.05, S1 - 0.35, -0.075, D + 0.38, PALE, M.RENDER, 'bd');
  lean(m, v, MID + 0.02, END + 0.25, 3.02, D + 0.22, 0.5, TIN, CREAM);
  const posts = [MID + 0.14, S1 + 0.02, END - 0.06], eave = 2.42;
  lace(m, v.at(MID + 0.05, eave, D), v.at(END, eave, D), 0.27, CREAM); m.box(v, MID + 0.03, eave - 0.02, D - 0.05, END + 0.02, eave + 0.1, D + 0.05, CREAM);
  posts.forEach((x, i) => { m.box(v, x - 0.07, 0.02, D - 0.07, x + 0.07, 0.85, D + 0.07, CREAM, M.PLAIN, 'd'); m.rod(v.at(x, 0.85, D), v.at(x, eave, D), 0.055, 0.045, CREAM, 7); m.box(v, x - 0.09, 2.12, D - 0.09, x + 0.09, 2.2, D + 0.09, CREAM); if (i < 2) bracket(m, v, x, eave - 0.27, D, 1, CREAM); if (i) bracket(m, v, x, eave - 0.27, D, -1, CREAM); });
  railing(m, v.at(posts[1] + 0.07, 0.05, D), v.at(posts[2] - 0.07, 0.05, D), 0.86, CREAM, M.BARS); b.segs.push([...at(posts[1], WING + 0.1), ...at(posts[2], WING + 0.1)]);
  railing(m, v.at(END - 0.06, 0.05, D - 0.05), v.at(END - 0.06, 0.05, 0.02), 0.86, CREAM, M.BARS); b.segs.push([...at(END - 0.06, WING + 0.1), ...at(END - 0.06, WALL)]);
  const X = (S0 + S1) / 2 + 0.12;
  door(m, v, X, 0.02, 0, GREEN, CREAM, 1); for (const x of [X - 0.72, X + 0.72]) { m.box(v, x - 0.17, 0.02, 0, x + 0.17, 2.64, 0.05, CREAM, M.PLAIN, 'bd'); m.poly([v.at(x - 0.11, 0.8, 0.065), v.at(x + 0.11, 0.8, 0.065), v.at(x + 0.11, 2.5, 0.065), v.at(x - 0.11, 2.5, 0.065)], '#e6b765', M.PLAIN); }
  m.box(v, 6.72, 0.02, 0, 8.18, 2.64, 0.05, CREAM, M.PLAIN, 'bd');
  for (const s of [0, 1]) for (const [y0, y1] of [[0.5, 1.95], [2.05, 2.55]]) { const x = 6.8 + s * 0.68, r = 3 + s; m.poly([v.at(x, y0, 0.065), v.at(x + 0.62, y0, 0.065), v.at(x + 0.62, y1, 0.065), v.at(x, y1, 0.065)], '#8fa3b0', M.GLASS, [r + 0.02, 0, r + 0.98, 0, r + 0.98, 1, r + 0.02, 1]); }
  b.signs.add(v, (MID + END) / 2 + 0.1, 2.535, D + 0.315, 2.3, 0.3, 'The Cottage', IRON, '#f3e6c4'); m.box(v, (MID + END) / 2 - 1.12, 2.48, D + 0.21, (MID + END) / 2 + 1.32, 2.87, D + 0.3, IRON);
  bench(m, ...at(7.45, WALL - 0.42), Math.atan2(U[0], -U[1]), 1.5, '#a9784f', IRON); { const p = at(8.2, WALL - 0.4); pot(b, p[0], FLOOR, p[1], 0.2, LEAF, GREEN); }
  // A lamp by the door, and the lower rooms behind.
  m.rod(v.at(X + 1.08, 1.95, 0.02), v.at(X + 1.08, 1.95, 0.16), 0.02, 0.02, IRON, 4); m.rod(v.at(X + 1.08, 1.78, 0.18), v.at(X + 1.08, 2.02, 0.18), 0.05, 0.08, GLOW, 6); m.rod(v.at(X + 1.08, 2.02, 0.18), v.at(X + 1.08, 2.1, 0.18), 0.1, 0.02, IRON, 6);
  const rear: P2[] = [[8.3, -BACK - 0.02], [7.9, -23], [0.1, -23], [0.1, -BACK - 0.02]];
  prism(m, f, rear, -2, 2.9, '#d8d2c4', M.RENDER); m.poly(rear.map(([t, z]) => f.at(t, 2.88, z)).reverse(), '#c3c8c6', M.IRON, undefined, [0, 1, 0]); b.solids.push({ p: rear.map(([t, z]) => at(t, -z)), top: TERRACE + 2.9 });
}

/** Everything out on the terrace. */
function* terrace(b: Brush, f: Frame, m: Mesher) {
  // Sandstone flags, a course darker along the way in.
  const flag = (t0: number, t1: number, d0: number, d1: number, c: string, y = 0.04) => m.poly([f.at(t0, y, -d0), f.at(t1, y, -d0), f.at(t1, y, -d1), f.at(t0, y, -d1)], c, M.STONE, undefined, [0, 1, 0]);
  flag(0.02, S0 - 0.02, 0.4, WING, '#d9c8a6'); flag(S1 + 0.02, WIDE - 0.02, 0.4, WING + 0.1, '#d9c8a6'); flag(S0, S1, TOP + 0.05, WING + 0.05, '#cdb68c');
  // A hedge between it and 344's garden, and a gate to the side passage.
  m.box(f, WIDE - 0.24, -0.6, -WING - 0.3, WIDE - 0.02, 0.62, -0.42, STONE, M.STONE, 'd'); m.box(f, WIDE - 0.28, 0.62, -WING - 0.34, WIDE + 0.02, 0.7, -0.42, PALE, M.RENDER, 'd'); b.segs.push([...at(WIDE - 0.13, 0.2), ...at(WIDE - 0.13, WALL)]);
  for (let d = 0.8; d < WING; d += 0.55) { const p = at(WIDE - 0.12, d); b.leaves.clump([p[0], TERRACE + 1.02, p[1]], [0.3, 0.42, 0.4], 13, 0.32, LEAF.map(hex), b.rand, 0.7); }
  m.box(f, END, 0.02, -WING - 0.45, WIDE - 0.24, 1.75, -WING - 0.4, GREEN, M.BOARD, 'd'); b.segs.push([...at(END, WING + 0.4), ...at(WIDE, WING + 0.4)]);
  yield;
  // White umbrellas where the aerial has them, tables under and between, stools at two tall ones by the fence.
  umbrella(m, at(2.25, 2.35), 1.75, 2.3, 2.95); umbrella(m, at(8.05, 4.4), 1.4, 2.35, 2.9);
  yield;
  for (const [t, d, a] of [[1.35, 2.5, 0.3], [3.2, 2.5, 1.2], [3.1, 5, 0.7], [8, 5.4, 0.2], [7.9, 3.5, 1.1]]) { const p = at(t, d); cafeTable(m, ...p, { top: '#c79a63', chairs: [a, a + Math.PI], tone: GREEN, r: 0.38 }); b.discs.push([...p, 0.5]); yield; }
  for (const t of [7.6, 9]) { const p = at(t, 1.6), y = ground(...p); m.rod([p[0], y, p[1]], [p[0], y + 1.02, p[1]], 0.03, 0.03, IRON, 6); m.rod([p[0], y, p[1]], [p[0], y + 0.04, p[1]], 0.22, 0.2, IRON, 8); m.rod([p[0], y + 1.02, p[1]], [p[0], y + 1.07, p[1]], 0.32, 0.32, '#b98a58', 12); for (const s of [-0.55, 0.55]) stool(m, ...at(t + s, 1.75), '#8a5f41', 0.74); b.discs.push([...p, 0.45]); }
  yield;
  // A frangipani by the wall: bare grey elbows, a mop of leaves, white flowers with yellow hearts.
  const [x, z] = at(9.2, 2.9);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3, r = 0.6 + (i % 3) * 0.2, j: V3 = [x + Math.cos(a) * r * 0.6, TERRACE + 1.45, z + Math.sin(a) * r * 0.6], k: V3 = [x + Math.cos(a) * r * 1.4, TERRACE + 2.5 + (i % 2) * 0.5, z + Math.sin(a) * r * 1.4];
    m.rod([x, TERRACE - 0.1, z], j, 0.11, 0.075, '#a59c90', 5); m.rod(j, k, 0.075, 0.045, '#ada498', 5);
    b.leaves.clump([k[0], k[1] + 0.3, k[2]], [0.8, 0.42, 0.8], 20, 0.4, [[126, 160, 88], [148, 176, 96], [104, 142, 78]], b.rand, 0.7); b.leaves.clump([k[0], k[1] + 0.52, k[2]], [0.72, 0.28, 0.72], 8, 0.18, [[250, 244, 224], [246, 226, 150]], b.rand, 0.7);
  }
  b.discs.push([x, z, 0.4]);
  for (const [t, d, r] of [[S0 - 0.45, TOP + 0.5, 0.34], [S1 + 0.45, TOP + 0.5, 0.34], [S0 - 0.1, WING - 0.35, 0.28], [0.5, WING - 0.4, 0.3], [2.35, WING - 0.35, 0.24]]) { const p = at(t, d); pot(b, p[0], TERRACE, p[1], r, LEAF, '#a8685a'); b.discs.push([...p, r]); }
  yield;
  // Lights on iron poles at the corners, looped to the verandah and the gable, and more wound through the tree.
  const poles = [[0.3, 0.75], [WIDE - 0.45, 0.75]].map(([t, d]) => { m.rod(f.at(t, 0, -d), f.at(t, 3.15, -d), 0.035, 0.03, IRON, 5); return f.at(t, 3.12, -d); });
  const eave = [f.at(0.3, 3.2, -WING + 0.4), f.at(MID + 0.3, 2.95, -WING + 0.3), f.at(END, 2.7, -WING + 0.1)], door2 = [f.at(S0 - 0.27, 2.12, -0.2), f.at(S1 + 0.27, 2.12, -0.2)];
  for (const [p, q, n, s] of [[poles[0], eave[1], 12, 0.3], [poles[1], eave[1], 12, 0.3], [poles[0], eave[0], 9, 0.25], [poles[1], eave[2], 9, 0.25], [poles[0], door2[0], 7, 0.18], [door2[1], poles[1], 6, 0.16]] as [V3, V3, number, number][]) { festoon(m, p, q, n, s); yield; }
  const t = at(...TREE); b.leaves.clump([t[0], TERRACE + 2.7, t[1]], [1.3, 1.1, 1.3], 40, 0.065, [hex(GLOW), hex('#fff3cf')], b.rand, 0.8);
  spill(b, ...at(0.7, 5.6), 0.35, [0.5, 0.4, 0.5], LEAF, 14, 0.32);
}
/** The round tree in the corner by the Atrium. */
const TREE: P2 = [1.05, 4.7];

export const COTTAGE: Part = {
  decks,
  patches: [{ k: 'pave', p: [at(0, -0.4), at(WIDE, -0.4), at(WIDE, WALL), at(0, WALL)] }],
  trees: [[...at(...TREE), 1.45, 'lime', ...at(...TREE)]],
  open: [[at(-0.9, -1), at(WIDE + 0.9, -1), at(WIDE + 0.9, 23), at(-0.9, 23)]],
  marks: [{ x: at(5, WING)[0], z: at(5, WING)[1], at: 'The Cottage' }],
  plans: [{ p: [at(0, WING), at(MID, WING), at(MID, WALL - 2), at(END, WALL - 2), at(END, BACK), at(0, BACK)], c: TILE }],
  grounds: [{ at: 'The Cottage', p: [at(0, 0), at(WIDE, 0), at(WIDE, WALL), at(0, WALL)] }],
  *build(b) {
    const f = Frame.wall(...A, ...E, TERRACE), mid = at(5, 5), m = b.chunks.at(...mid);
    yield* front(b, f, m); yield; yield* house(b, f, m); yield; yield* terrace(b, f, m);
  },
};
