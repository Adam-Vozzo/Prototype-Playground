import { bays, bracket, door, hipOver } from '../kit';
import { ground, strip } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import { mark, panes, shop, type Shop } from '../parade';
import { bench, hedge, wheelieBin } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { blade, bollard, doorstep, lid, long, mass, shell, wall } from './bits';

const CREAM = '#efe6cf', TRIM = '#f6f0e0', MAROON = '#864753', STONE = '#cfae86', TILE = '#8d4b3f';
/** Round the point from Beattie Street to Darling Street, left to right as you walk by. */
const NOSE: P2[] = [[-485.6, -80.14], [-468.1, -83.9], [-465.6, -85.9], [-465.6, -88.2], [-467.6, -90.1], [-478.6, -96.2]];
const JOIN: [P2, P2] = [[-472.7, -82.91], [-472.6, -92.87]]; // where the corner block stops and the eaves begin, on each street
/** The same line moved out, each side by its own distance. */
function out(run: P2[], d: number[]): P2[] {
  const side = run.slice(1).map((q, i) => { const [x, z] = run[i], l = long(run[i], q), n: P2 = [-(q[1] - z) / l, (q[0] - x) / l]; return { x: x + n[0] * d[i], z: z + n[1] * d[i], u: (q[0] - x) / l, v: (q[1] - z) / l, l }; });
  return run.map((_, i) => {
    const a = side[Math.max(0, i - 1)], b = side[Math.min(side.length - 1, i)];
    if (a === b) return i ? [a.x + a.u * a.l, a.z + a.v * a.l] : [b.x, b.z];
    const t = ((b.x - a.x) * b.v - (b.z - a.z) * b.u) / (a.u * b.v - a.v * b.u);
    return [a.x + a.u * t, a.z + a.v * t];
  });
}

/** One face of the bar at street level: glazed brick to the sills, sandstone above, cream lines between. */
function bar(m: Mesher, f: Frame, w: number, code: string) {
  m.box(f, 0.02, -2, 0, w - 0.02, 3.3, 0.04, STONE, M.STONE, 'bd'); m.box(f, 0, -2, 0, w, 1.12, 0.1, TILE, M.BRICK, 'bd'); m.box(f, 0, 1.12, 0, w, 1.24, 0.17, mixHex(TILE, '#d9a58c', 0.35), M.PLAIN, 'b'); m.box(f, 0, 2.86, 0, w, 3.02, 0.09, CREAM, M.PLAIN, 'b');
  const n = code.length, cw = w / n;
  [...code].forEach((k, i) => {
    const x = cw * (i + 0.5), W = Math.min(cw - 0.35, 1.5) / 2;
    if (k === 'w') { m.box(f, x - W - 0.13, 1.18, 0.04, x + W + 0.13, 2.8, 0.13, CREAM, M.PLAIN, 'b'); panes(m, f, x - W, 1.3, x + W, 2.68, 2, 1, MAROON, M.GLASS, 0.1); }
    else if (k === 'd') { m.box(f, x - W - 0.14, 0, 0, x + W + 0.14, 2.8, 0.13, CREAM, M.PLAIN, 'bd'); for (const e of [-1, 1]) door(m, f, x + (e * W) / 2, 0.02, 0.13, '#7c3a45', '#7c3a45', W - 0.1); }
    else if (k === 'p') { m.box(f, x - 0.45, 1.35, 0.04, x + 0.45, 2.65, 0.1, MAROON, M.PLAIN, 'b'); m.box(f, x - 0.38, 1.42, 0.1, x + 0.38, 2.58, 0.11, i % 2 ? '#e9d7a8' : '#9fb7c4', M.RENDER, 'btdlr'); }
    else if (k === 'h') {
      // a racehorse at full stretch, painted on a board
      m.box(f, x - 1.05, 1.32, 0.04, x + 1.05, 2.72, 0.1, CREAM, M.PLAIN, 'b'); m.box(f, x - 0.97, 1.4, 0.1, x + 0.97, 2.64, 0.11, '#a8b98a', M.RENDER, 'btdlr'); m.box(f, x - 0.97, 2.1, 0.11, x + 0.97, 2.64, 0.145, '#c9dce2', M.RENDER, 'btdlr');
      const C = '#7d4f38', B = (dx: number, y: number, a: number, c: number) => m.blob(f.at(x + dx, y, 0.15), [a, c, 0.03], C, 1, 0, 7); B(0, 2.08, 0.42, 0.15); B(0.36, 2.16, 0.18, 0.16); B(-0.36, 2.12, 0.18, 0.16);
      for (const [p, q, r] of [[[0.42, 2.2], [0.68, 2.44], 0.06], [[0.66, 2.45], [0.86, 2.34], 0.05], [[0.36, 2.02], [0.74, 1.8], 0.03], [[0.3, 2], [0.56, 1.66], 0.03], [[-0.4, 2.04], [-0.72, 1.74], 0.035], [[-0.34, 2], [-0.5, 1.62], 0.03], [[-0.5, 2.2], [-0.86, 2.22], 0.03]] as [P2, P2, number][]) m.rod(f.at(x + p[0], p[1], 0.14), f.at(x + q[0], q[1], 0.14), r, r * 0.7, C, 4);
      m.blob(f.at(x + 0.05, 2.36, 0.15), [0.11, 0.16, 0.03], '#c9505a', 1, 0, 6);
    }
  });
}

function* unity(b: Brush) {
  const m = b.chunks.at(-471, -89), y = doorstep(NOSE[4], NOSE[5]) + 0.05, W = NOSE.slice(1).map((q, i) => ({ f: wall(NOSE[i], q, y), w: long(NOSE[i], q) })), EAVE = 7.6, TOP = 8.7;
  const block: P2[] = [JOIN[0], ...NOSE.slice(1, 5), JOIN[1]], wing: P2[] = [NOSE[0], JOIN[0], JOIN[1], NOSE[5]];
  shell(m, wing, y, EAVE, CREAM, M.RENDER); shell(m, block, y, TOP, CREAM, M.RENDER); lid(m, block, y + TOP - 0.3, '#b9b3a6');
  hipOver(m, new Frame(0, 0, 0, 1, 0), wing, y + EAVE, 0.5, 0.5, '#b0604e', M.TILE, '#e9e0cb');
  b.solids.push({ p: wing, top: y + EAVE }, { p: block, top: y + TOP });
  for (const [i, code] of ['w.w.d.w', 'w', 'd', 'w', 'wwpdhdpd'].entries()) bar(m, W[i].f, W[i].w, code);
  yield;
  // Upstairs: the corner block, with its cornice, panel and plain parapet
  const lines = (g: Frame, x0: number, x1: number, top = true) => { m.box(g, x0, 4.35, 0, x1, 4.5, 0.12, TRIM, M.PLAIN, 'b'); if (!top) return; m.box(g, x0, 7.3, 0, x1, 7.55, 0.24, TRIM, M.PLAIN, 'b'); m.box(g, x0, 7.12, 0, x1, 7.3, 0.12, TRIM, M.PLAIN, 'b'); m.box(g, x0 - 0.03, TOP, -0.28, x1 + 0.03, TOP + 0.16, 0.1, TRIM, M.PLAIN); };
  const j0 = long(NOSE[0], JOIN[0]), j1 = long(NOSE[4], JOIN[1]); lines(W[0].f, j0, W[0].w); for (const i of [1, 2, 3]) lines(W[i].f, 0, W[i].w); lines(W[4].f, 0, j1); lines(W[0].f, 0, j0, false); lines(W[4].f, j1, W[4].w, false);
  const win = { trim: TRIM, door: MAROON, up: true, high: 1.75, panes: 2, sill: TRIM };
  bays(m, W[0].f, j0 + 0.5, W[0].w - 0.4, 4.5, 'W', win); bays(m, W[0].f, 0.6, j0 - 0.5, 4.5, 'w.w.w', win); bays(m, W[1].f, 0.4, W[1].w - 0.4, 4.5, 'w', win); bays(m, W[3].f, 0.4, W[3].w - 0.4, 4.5, 'w', win);
  panes(m, W[2].f, 0.35, 5, W[2].w - 0.35, 6.9, 2, 2, TRIM); panes(m, W[4].f, 0.7, 5, 2.7, 6.9, 2, 2, TRIM); panes(m, W[4].f, 3.7, 5.1, 4.4, 6.8, 1, 2, TRIM); bays(m, W[4].f, j1 + 0.7, W[4].w - 0.4, 4.5, 'www', win);
  for (const [i, x, w] of [[4, j1 / 2, 4.6], [2, W[2].w / 2, 1.9], [0, (j0 + W[0].w) / 2, 3.6]]) { m.box(W[i].f, x - w / 2, 7.7, 0, x + w / 2, 8.55, 0.07, TRIM, M.PLAIN, 'b'); b.signs.add(W[i].f, x, 7.82, 0.09, w - 0.3, 0.6, i === 2 ? 'UNITY' : 'UNITY HALL HOTEL', TRIM, '#8a4a50'); }
  blade(b, W[4].f, j1, 4.7, 7, 0.8, 'UNITY HALL', MAROON, '#f3e6c8');
  for (const [k, [p, c]] of ([[W[1].f.at(0.3, TOP, -0.5), '#5a6b93'], [W[4].f.at(0.4, TOP, -0.5), '#b8504a']] as [V3, string][]).entries()) { m.rod(p, [p[0], p[1] + 3.6, p[2]], 0.05, 0.03, '#eceae3', 6); for (let i = 0; i < 3; i++) { const q = (s: number, h: number): V3 => [p[0] - s * 0.95, p[1] + h - s * 0.2, p[2] + s * 0.25 + Math.sin(s * 4 + k) * 0.08]; m.poly([q(i * 0.45, 2.5), q(i * 0.45 + 0.45, 2.5), q(i * 0.45 + 0.45, 3.5), q(i * 0.45, 3.5)], i || k ? c : '#c9606a', M.PLAIN); } }
  yield;
  // The awning: maroon, all the way round the point, on cream brackets.
  const run: P2[] = NOSE.map((q, i) => (i ? q : [-480.4, -81.26])), O = out(run, [1.25, 1.35, 2.2, 2.6, 2.9]), lo = y + 3.25, hi = y + 4.05;
  for (let i = 0; i < 5; i++) {
    const f = wall(O[i], O[i + 1], 0), w = long(O[i], O[i + 1]), v = ([x, z]: P2, h: number): V3 => [x, h, z];
    m.poly([v(O[i], hi - 0.06), v(O[i + 1], hi - 0.06), v(run[i + 1], hi + 0.22), v(run[i], hi + 0.22)], mixHex(MAROON, '#a79a98', 0.45), M.IRON); m.poly([v(run[i], lo + 0.06), v(run[i + 1], lo + 0.06), v(O[i + 1], lo + 0.06), v(O[i], lo + 0.06)], '#ece2ca', M.BOARD);
    m.box(f, 0, lo, -0.05, w, hi, 0, MAROON, M.PLAIN); m.box(f, -0.02, hi - 0.07, 0, w + 0.02, hi + 0.03, 0.06, CREAM, M.PLAIN, 'b'); m.box(f, -0.02, lo, 0, w + 0.02, lo + 0.08, 0.05, CREAM, M.PLAIN, 'b');
    if (w > 2.2) b.signs.add(f, i === 4 ? w * 0.36 : w / 2, lo + 0.15, 0.03, Math.min(w * 0.85, 6), 0.5, i === 1 ? 'UNITY HALL' : i === 3 ? 'HOTEL' : 'UNITY HALL HOTEL', MAROON, '#f5ecd6');
    const g = W[i].f; for (let x = i ? 0.3 : 5.8; x < W[i].w; x += 1.9) for (const s of [1, -1]) bracket(m, new Frame(...g.at(x, 0, 0.05), -g.uz, g.ux), 0, 3.22, 0.02 * s, 1, CREAM);
  }
}

/** The bulge in the footpath outside: clipped hedges, a chain along the kerb, somewhere to sit. */
function* forecourt(b: Brush) {
  const beds: [P2, P2][] = [[[-466.4, -97.9], [-469.6, -98.9]], [[-471.2, -99.1], [-474.8, -99.3]]];
  for (const [p, q] of beds) { const m = b.chunks.at(...p), l = long(p, q), f = wall(q, p, ground(...p)); m.box(f, -0.4, -0.3, -0.75, l + 0.4, 0.2, 0.75, '#d3b48c', M.STONE, 'd'); m.box(f, -0.25, 0.2, -0.6, l + 0.25, 0.23, 0.6, '#a98a68', M.RENDER, 'bd'); for (const s of [-0.28, 0.28]) hedge(b, p[0] + s * 0.25, p[1] + s, q[0] + s * 0.25, q[1] + s, 0.78, ['#7da052', '#98b862', '#6b8c4a']); b.segs.push([...p, ...q]); yield; }
  const posts: P2[] = [[-461.7, -89.4], [-461.8, -91.4], [-461.9, -93.2], [-464, -98.4], [-465.6, -99.2], [-467.4, -99.9]];
  for (const [i, p] of posts.entries()) {
    bollard(b, ...p); const q = posts[i + 1]; if (!q || long(p, q) > 3) continue;
    const m = b.chunks.at(...p), h = (t: number): V3 => { const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; return [x, ground(x, z) + 0.78 - 1.1 * t * (1 - t), z]; }; for (let k = 0; k < 5; k++) m.rod(h(k / 5), h((k + 1) / 5), 0.018, 0.018, '#55585c', 3);
  }
  yield;
  for (const [x, z] of [[-471.6, -93.9], [-475.4, -96]] as P2[]) { bench(b.chunks.at(x, z), x, z, -1.065, 1.7, '#8d5a44', '#3f4247'); b.segs.push([x - 0.75, z - 0.42, x + 0.75, z + 0.42]); }
  strip(b.chunks.at(-471, -95.5), -466, -94.4, -479.6, -99.4, 1.6, '#d9d2c2', M.RENDER, 0.028);
}

const HALL: Shop = { at: '294 Darling Street', p: [[-484.3, -100.3], [-494.6, -107.7], [-496.3, -92.9], [-487.8, -88]], h: 7.2, wc: '#eee4cc', trim: '#dccfb0', rc: '#dedcd3', rk: 'iron', up: { code: 'w.ww.w', high: 1.8, trim: '#f7f2e4' }, bands: [[3.85], [6.7, 0.1]], fronts: [{ from: 0.04, to: 0.4, c: '#4a4e55', door: 0.8, fit: 'hair', form: 'recess', lead: '#8fa8b5' }, { from: 0.45, to: 0.62, c: '#6d3f42', kind: 'sash', code: 'd' }, { from: 0.66, to: 0.96, c: '#6d3f42', door: 0.2, stall: '#6d3f42', fit: 'homewares', goods: ['pots'] }], awn: { d: 2.6, c: '#c9ccc9', edge: '#e4e2da' } };
/** 292 west of the hotel: a low white front with steps, then a hall with battlements. */
function* neighbours(b: Brush) {
  const { f, w, m } = shop(b, HALL), C = '#eee4cc', T = '#dccfb0'; yield;
  m.box(f, 0, 7.1, -0.26, w, 7.9, 0.02, C, M.RENDER); const n = 7, cw = w / (n + 0.5); // merlons, tallest in the middle
  for (let i = 0; i < n; i++) { const x = cw * (i + 0.25), k = 1 - Math.abs(i - 3) / 3, h = 8.35 + (k > 0.6 ? 0.8 : k > 0.3 ? 0.4 : 0); m.box(f, x, 7.9, -0.26, x + cw * 0.62, h, 0.02, C, M.RENDER); m.box(f, x - 0.05, h, -0.32, x + cw * 0.62 + 0.05, h + 0.1, 0.08, T, M.PLAIN); } m.box(f, -0.02, 7.8, -0.3, w + 0.02, 7.92, 0.08, T, M.PLAIN);
  mass(b, [[-487.8, -88], [-496.3, -92.9], [-498, -77.6], [-485.9, -80.2]], ground(-491, -84) + 0.3, 4.6, '#e6e0d0', '#e4e2da', { lo: -4 });
  const p: P2[] = [[-478.6, -96.2], [-484.3, -100.3], [-487.8, -88], [-483.4, -85.2]], y = doorstep(p[0], p[1]) + 0.5, g = wall(p[0], p[1], y), l = long(p[0], p[1]), k = b.chunks.at(-483, -94);
  shell(k, p, y, 4, '#f1efe7', M.RENDER, -4); lid(k, p, y + 3.75, '#9cae8c'); b.solids.push({ p, top: y + 4 }); k.box(g, -0.02, 3.95, -0.25, l + 0.02, 4.15, 0.12, '#e0dccf', M.PLAIN); panes(k, g, 0.7, 0.9, 4, 2.9, 3, 1, '#e9e6dc'); bays(k, g, 4.6, l - 0.5, 0, 'd', { trim: '#e9e6dc', door: '#5f7f78', panes: 1 });
  for (const [i, d] of [1.05, 0.7, 0.35].entries()) k.box(g, 4.5, -1, 0, l - 0.3, -0.32 + i * 0.16, d + 0.1, '#c9c2b2', M.RENDER, 'bd'); for (const x of [4.45, l - 0.3]) { k.rod(g.at(x, -0.5, 1.1), g.at(x, 0.5, 1.1), 0.025, 0.025, '#6b7278', 4); k.rod(g.at(x, 0.5, 1.1), g.at(x, 0.9, 0.05), 0.025, 0.025, '#6b7278', 4); }
  // the beer garden on its roof
  for (const [x, z, c] of [[-483.4, -92.4, '#f0e8d4'], [-485.4, -93.8, '#a7545a'], [-484.6, -89.8, '#f0e8d4']] as [number, number, string][]) { k.rod([x, y + 3.7, z], [x, y + 6, z], 0.04, 0.04, '#8b9296', 5); k.rod([x, y + 5.6, z], [x, y + 6.15, z], 1.35, 0.03, c, 8); }
  for (const [i, x] of [1.2, 2, 2.8].entries()) { const [u, , v] = g.at(x, 0, 0.7), d = Math.atan2(g.uz, g.ux); wheelieBin(b.chunks.at(u, v), u, v, ['#c9b25a', '#a8504a', '#c9b25a'][i], d, '#4f5a52'); b.discs.push([u, v, 0.35]); }
}

/** The Unity Hall Hotel, on the point between Beattie and Darling Streets, and its neighbours up to 294. */
export const HOTEL: Part = {
  marks: [{ x: -470.4, z: -91.6, at: 'Unity Hall Hotel' }, { x: -481.4, z: -98.2, at: '292 Darling Street' }, mark(HALL)],
  *build(b) { yield* unity(b); yield; yield* forecourt(b); yield; yield* neighbours(b); },
};

