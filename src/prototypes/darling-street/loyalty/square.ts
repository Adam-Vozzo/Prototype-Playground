import { glass } from '../kit';
import { ground, strip } from '../land';
import { Frame, hex, mixHex, type Mesher, type V3 } from '../mesher';
import { bench, hedge } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { bollard, boss, doorstep, drum, lid, long, shell, taper, wall } from './bits';

/** The war memorial's middle, and the way it faces: the shops across the road. */
const MEMORIAL: P2 = [-434.1, -87.7], FACE: P2 = [-0.977, -0.215];
const GRANITE = '#c3b8a8', SANDSTONE = '#c9a07c', VERDIGRIS = '#5f9184';

/** 1916, and still called the monument: three round steps of granite, a carved base, a pillar with the names on marble, and a bronze lantern on top. */
function memorial(b: Brush) {
  const [x, z] = MEMORIAL, y = ground(x, z), m = b.chunks.at(x, z), f = new Frame(x, y, z, ...FACE);
  // Two rings of setts in the paving, and a kerb between them.
  const ring = (r: number, w: number, c: string, kind: number) => { for (let i = 0; i < 28; i++) { const p = (k: number): P2 => [x + Math.cos((k / 28) * Math.PI * 2) * r, z + Math.sin((k / 28) * Math.PI * 2) * r]; strip(m, ...p(i), ...p(i + 1.02), w, c, kind, 0.028); } };
  ring(3.55, 0.55, '#c7bda6', M.STONE); ring(3.02, 0.5, '#b3a78f', M.STONE);
  drum(m, x, z, y - 0.2, y + 0.24, 2.4, 2.4, GRANITE, 20); drum(m, x, z, y + 0.24, y + 0.46, 2, 2, mixHex(GRANITE, '#ffffff', 0.1), 20); drum(m, x, z, y + 0.46, y + 0.7, 1.6, 1.58, GRANITE, 20);
  drum(m, x, z, y + 0.7, y + 1.2, 1.22, 1.16, '#b99b84', 8); drum(m, x, z, y + 1.2, y + 1.34, 1.3, 1.24, '#cdb297', 8);
  // The base swells and draws in, with a swag on each face and a scroll at each corner.
  taper(m, f, 0.92, 1.34, 0.98, 1.56, '#a9876f'); taper(m, f, 0.98, 1.56, 0.74, 2.02, '#b8957b'); taper(m, f, 0.74, 2.02, 0.76, 2.4, '#b8957b');
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2, g = new Frame(x, y, z, FACE[0] * Math.cos(a) - FACE[1] * Math.sin(a), FACE[1] * Math.cos(a) + FACE[0] * Math.sin(a));
    for (let i = 0; i < 5; i++) { const t = (i - 2) / 2; m.blob(g.at(t * 0.5, 1.98 + t * t * 0.24, 0.84 - Math.abs(t) * 0.02), [0.1, 0.08, 0.07], '#cbaa8c', i, 0.2, 6); }
    m.blob(g.at(0.72, 2.24, 0.72), [0.13, 0.2, 0.13], '#a27f67', 3, 0, 7); m.blob(g.at(0.86, 1.6, 0.86), [0.15, 0.13, 0.15], '#a27f67', 2, 0, 7);
    // marble, lettered with the names, under a carved head
    m.box(g, -0.36, 2.74, 0.52, 0.36, 3.96, 0.655, '#efece4', M.RENDER, 'b'); m.box(g, -0.42, 3.96, 0.5, 0.42, 4.05, 0.7, '#a27f67', M.PLAIN, 'b');
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) m.box(g, e * 0.17 - 0.12, 2.86 + i * 0.115, 0.65, e * 0.17 + 0.12, 2.89 + i * 0.115, 0.67, '#a8a49c', M.PLAIN, 'blrtd');
    m.blob(g.at(0, 4.22, 0.62), [0.16, 0.15, 0.08], '#d8b896', 4, 0.2, 7); for (const e of [-0.5, 0.5]) m.blob(g.at(e, 4.18, 0.6), [0.09, 0.12, 0.08], '#d8b896', 5, 0.2, 6);
  }
  m.box(f, -0.92, 2.4, -0.92, 0.92, 2.54, 0.92, '#d0ab88', M.STONE); m.box(f, -0.84, 2.54, -0.84, 0.84, 2.66, 0.84, '#b8957b', M.STONE);
  taper(m, f, 0.7, 2.66, 0.58, 4.38, SANDSTONE);
  m.box(f, -0.72, 4.38, -0.72, 0.72, 4.52, 0.72, '#d5b08c', M.STONE); m.box(f, -0.86, 4.52, -0.86, 0.86, 4.68, 0.86, '#c49a78', M.STONE); taper(m, f, 0.62, 4.68, 0.4, 4.86, SANDSTONE);
  // The lantern: four bronze legs leaning in to a crown, and a globe between them.
  for (const [u, v] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
    m.rod(f.at(u * 0.27, 4.84, v * 0.27), f.at(u * 0.16, 5.5, v * 0.16), 0.045, 0.035, VERDIGRIS, 5); m.rod(f.at(u * 0.16, 5.5, v * 0.16), f.at(u * 0.24, 6.02, v * 0.24), 0.035, 0.035, VERDIGRIS, 5);
    m.rod(f.at(u * 0.24, 6.02, v * 0.24), f.at(u * 0.03, 6.44, v * 0.03), 0.035, 0.03, VERDIGRIS, 5); m.blob(f.at(u * 0.29, 4.98, v * 0.29), [0.08, 0.1, 0.08], VERDIGRIS, 2, 0, 5);
  }
  for (const [h, w] of [[5.46, 0.19], [6, 0.27]]) m.box(f, -w, h, -w, w, h + 0.06, w, VERDIGRIS, M.PLAIN);
  m.blob(f.at(0, 6.18, 0), [0.17, 0.2, 0.17], '#f6efd2', 1, 0, 8); m.rod(f.at(0, 6.42, 0), f.at(0, 6.8, 0), 0.07, 0.015, VERDIGRIS, 6); m.rod(f.at(0, 4.86, 0), f.at(0, 5.98, 0), 0.06, 0.05, VERDIGRIS, 6);
  b.discs.push([x, z, 2.45]);
}

const on = (r: number, deg: number): P2 => [MEMORIAL[0] + Math.cos((deg * Math.PI) / 180) * r, MEMORIAL[1] + Math.sin((deg * Math.PI) / 180) * r];
/** Clipped hedges between the ways up to it, and a chain from post to post. */
function* precinct(b: Brush) {
  for (const a of [-80, -10, 100, 170]) for (let k = 0; k < 3; k++) hedge(b, ...on(2.95, a - 19 + k * 13), ...on(2.95, a - 6 + k * 13), 0.52, ['#7da052', '#97b860', '#688a48']);
  yield;
  for (let k = 0; k < 10; k++) {
    if (k === 1 || k === 6) continue;
    const a = -100 + k * 36, [x, z] = on(3.95, a); bollard(b, x, z);
    if (k === 0 || k === 5 || k === 9) continue;
    const q = on(3.95, a + 36), m = b.chunks.at(x, z), h = (t: number): V3 => { const u = x + (q[0] - x) * t, v = z + (q[1] - z) * t; return [u, ground(u, v) + 0.78 - 1.2 * t * (1 - t), v]; };
    for (let i = 0; i < 5; i++) m.rod(h(i / 5), h((i + 1) / 5), 0.018, 0.018, '#55585c', 3);
  }
}

/** Round shrubs with coppery tips in a strip of mulch behind the kerb, a square bollard every so often. */
function* shrubs(b: Brush) {
  for (const run of [[[-444, -95.5], [-427.6, -92]], [[-422.7, -90.2], [-422.1, -88.4], [-420.4, -86.3]]] as P2[][]) for (let i = 0; i + 1 < run.length; i++) {
    const [p, q] = [run[i], run[i + 1]], l = long(p, q), n = Math.max(1, Math.round(l / 1.35));
    strip(b.chunks.at(...p), ...p, ...q, 1.1, '#b1906c', M.RENDER, 0.03);
    for (let k = 0; k < n; k++) {
      yield;
      const t = (k + 0.5) / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, y = ground(x, z), r = 0.4 + b.rand() * 0.1;
      if (k % 4 === 2) { const f = new Frame(x, y, z, 0.977, 0.215), m = b.chunks.at(x, z); m.box(f, -0.14, -0.05, -0.14, 0.14, 0.86, 0.14, '#cfc4b0', M.RENDER, 'd'); m.box(f, -0.16, 0.86, -0.16, 0.16, 0.95, 0.16, '#ddd4c2', M.PLAIN); b.discs.push([x, z, 0.2]); continue; }
      b.chunks.at(x, z).blob([x, y + r, z], [r * 0.74, r * 0.76, r * 0.74], '#8a9650', k, 0.2, 6, M.HULL);
      b.leaves.clump([x, y + r, z], [r, r, r], 34, 0.3, ['#94a44f', '#c98a4e', '#a9b45e', '#bf6d4a', '#7f9450'].map(hex), b.rand, 0.5);
      b.discs.push([x, z, r * 0.7]);
    }
  }
}

// ── Woolworths' long green wall ─────────────────────────────────────────────
const W: P2[] = [[-421.7, -78.1], [-463, -70.1], [-473.6, -46.3], [-431.8, -32]];
/** An arrowhead `<` between two heights: `x` is its tip, `w` how thick it is. */
function arrowhead(m: Mesher, f: Frame, x: number, y0: number, y1: number, w: number, z: number, c: string) {
  const h = (y0 + y1) / 2, e = (y1 - y0) * 0.62;
  m.poly([f.at(x, h, z), f.at(x + w, h, z), f.at(x + w + e, y1, z), f.at(x + e, y1, z)], c, M.RENDER); m.poly([f.at(x + e, y0, z), f.at(x + w + e, y0, z), f.at(x + w, h, z), f.at(x, h, z)], c, M.RENDER);
}
function* woolworths(b: Brush) {
  const y = doorstep([-452, -72.2], [-456, -71.4]), f = wall(W[0], W[1], y), L = long(W[0], W[1]), m = b.chunks.at(-447, -73), HI = 7.2, GREEN = '#5fae8c', DEEP = '#4f9a7b', PALE = '#ecebe3';
  shell(m, W, y, HI, GREEN, M.RENDER, -4); lid(m, W, y + HI - 0.2, '#d9d8d0', M.IRON);
  // rooftop plant
  const r = m, box = (x0: number, z0: number, x1: number, z1: number, h: number, c: string) => r.box(f, x0, HI - 0.2, z0, x1, HI + h, z1, c, M.IRON, 'd');
  box(24, -26, 31, -12, 1.5, '#dedcd3'); box(24.4, -34, 30.6, -27, 0.9, '#b9bdbb'); box(22.6, -30, 23.8, -5, 0.8, '#c6cac8');
  yield;
  const E1 = L - 9.2; // where the louvred corner begins
  // Panels, a white gutter over the mural, and brick along the bottom.
  for (let x = 7.2; x < E1; x += 2.6) m.box(f, x, 3.9, 0, x + 0.05, HI, 0.02, DEEP, M.PLAIN, 'btd');
  m.box(f, 6.6, 5.6, 0, E1, 5.65, 0.02, DEEP, M.PLAIN, 'b'); m.box(f, 0, HI - 0.14, -0.2, E1, HI + 0.06, 0.08, '#6fb99a', M.PLAIN); m.box(f, E1 - 4.6, HI, -0.3, E1, HI + 0.9, 0.03, GREEN, M.RENDER);
  m.box(f, 6.72, 3.42, 0, E1 + 0.3, 3.86, 0.95, PALE, M.PLAIN, 'b'); m.box(f, 6.6, -3, 0, E1, 0.72, 0.06, '#6f927c', M.BRICK, 'bd'); m.box(f, 6.6, 0.72, 0, E1, 0.86, 0.1, '#4c5350', M.PLAIN, 'b');
  m.box(f, 6.72, 0.86, 0, E1 - 0.1, 3.4, 0.05, '#93a03a', M.RENDER, 'b');
  const tones = ['#7f8f35', '#b9c437', '#a3ad35', '#d2d957', '#93a03a', '#c3d04a', '#8fbf52', '#f0efe8', '#74b355', '#f3f2ec', '#5fa94c', '#f0efe8', '#69b052'];
  for (const [i, c] of tones.entries()) { const x = 6.8 + i * 1.92; if (x + 3.4 < E1) arrowhead(m, f, x, 0.88, 3.38, 1.9, 0.07, c); }
  // The way in, hard up against the bank: sliding doors in a porch of red brick, with a tiled lip over it behind the glass canopy.
  const RED = '#b5694f'; for (const [x0, x1, y0] of [[0.02, 0.86, -2], [5.8, 6.66, -2], [0.86, 5.8, 3]]) m.box(f, x0, y0, 0, x1, 4.9, 0.3, RED, M.BRICK, 'b');
  m.box(f, 0.86, -1, 0, 5.8, 3, 0.04, '#46554f', M.PLAIN, 'bd'); for (let k = 0; k < 4; k++) glass(m, f, 0.98 + k * 1.19, 0.1, 2.07 + k * 1.19, 2.3, 0.08, M.SHOP); for (let k = 0; k < 4; k++) glass(m, f, 0.98 + k * 1.19, 2.42, 2.07 + k * 1.19, 2.9, 0.08); m.box(f, 0.86, 2.3, 0.04, 5.8, 2.42, 0.14, '#e9e6dc', M.PLAIN, 'b');
  m.poly([f.at(-0.05, 4.84, 0.75), f.at(6.76, 4.84, 0.75), f.at(6.76, 5.55, 0.02), f.at(-0.05, 5.55, 0.02)], '#b9604e', M.TILE); m.box(f, -0.05, 4.7, 0.3, 6.76, 4.84, 0.75, '#ecebe3', M.PLAIN, 'b'); b.signs.add(f, 3.33, 5.75, 0.04, 4.6, 0.86, 'Woolworths', GREEN, '#f4f1e6');
  yield;
  // The corner: a screen of white fins over dark arrows, carried round into Palmer Street.
  const side = wall(W[1], W[2], y), TOP = HI + 1.3;
  for (const [g, x0, x1] of [[f, E1, L], [side, 0, 7.4]] as [Frame, number, number][]) {
    m.box(g, x0, 0, 0, x1, 3.5, 0.06, '#55a05c', M.RENDER, 'bd'); for (let x = x0 + 0.3; x + 3.4 < x1; x += 2.7) arrowhead(m, g, x, 0.05, 3.45, 1.35, 0.08, '#357654');
    m.box(g, x0, 3.5, -0.3, x1, TOP, 0.3, '#3f7f66', M.RENDER, 'bd');
    for (const h of [3.5, TOP - 0.2]) m.box(g, x0 - 0.05, h, -0.3, x1 + 0.05, h + 0.24, 0.62, PALE, M.PLAIN); for (const x of [x0, x1 - 0.2]) m.box(g, x, 3.5, 0.3, x + 0.2, TOP, 0.6, PALE, M.PLAIN, 'b');
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.36) m.box(g, x, 3.74, 0.32, x + 0.12, TOP - 0.2, 0.56, '#f1f0e9', M.PLAIN, 'bd');
  }
  m.box(side, 7.4, 3.6, 0, long(W[1], W[2]), 3.66, 0.03, DEEP, M.PLAIN, 'b');
  // its emblem, its name and the way to the car park
  { const x = L - 4.7, h = 6.7; for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; m.blob(f.at(x + Math.cos(a) * 0.48, h + Math.sin(a) * 0.42, 0.66), [0.26, 0.22, 0.05], k % 2 ? '#5fae4a' : '#8cc455', k, 0, 7); } boss(m, f, x, h, 0.72, 0.24, 0.22, '#f3f2ec'); b.signs.add(f, x, 5.35, 0.64, 4.4, 0.62, 'woolworths', '#f0efe8', '#5b5f60'); b.signs.add(f, x, 4.45, 0.64, 1.7, 0.66, 'P  >', '#3f78ae', '#f4f1e6'); }
  yield;
  // A telephone on its stand.
  { const [u, , v] = f.at(L - 9.7, 0, 1.2), g = new Frame(u, ground(u, v), v, f.ux, f.uz); m.box(g, -0.08, 0, -0.1, 0.08, 1.1, 0.1, '#9ba09f', M.PLAIN, 'd'); m.box(g, -0.36, 0.95, -0.28, 0.36, 1.95, 0.3, '#e9e6dc', M.PLAIN); m.box(g, -0.24, 1.1, 0.28, 0.24, 1.8, 0.33, '#3f4247', M.PLAIN); m.box(g, -0.42, 1.95, -0.34, 0.42, 2.28, 0.36, '#c4474a', M.PLAIN); b.discs.push([u, v, 0.4]); }
  b.solids.push({ p: W, top: y + HI });

  // The pergola: concrete posts out from the wall, timber across, and wisteria over the lot.
  const VINE = ['#8fb84a', '#a6cc5a', '#7aa342', '#bcd86c', '#6f963f'].map(hex), D = 3.5, ends = [12.4, 29.2], n = 7;
  for (let k = 0; k <= n; k++) {
    const x = ends[0] + ((ends[1] - ends[0]) * k) / n, [u, , v] = f.at(x, 0, D), h = ground(u, v), p = new Frame(u, h, v, f.ux, f.uz), t = b.chunks.at(u, v);
    t.box(p, -0.2, -0.2, -0.2, 0.2, 2.5, 0.2, '#b9b4a9', M.RENDER, 'd'); t.box(p, -0.07, 2.5, -D + 0.2, 0.07, 2.68, 0.5, '#7d6b5a', M.PLAIN); b.discs.push([u, v, 0.3]);
    t.rod(p.at(0.14, 0, 0.26), p.at(-0.1, 2.6, 0.22), 0.05, 0.035, '#8f7d69', 5); t.rod(p.at(-0.22, 0, 0.2), p.at(0.05, 2.6, 0.25), 0.035, 0.03, '#8f7d69', 4);
    if (k === n) continue;
    const step = (ends[1] - ends[0]) / n; for (const o of [0.25, -1.1, -2.4]) t.box(p, 0, 2.68, o, step, 2.78, o + 0.08, '#8a7866', M.PLAIN, 'lr');
    for (const o of [0.2, -1.3, -2.6]) b.leaves.clump(p.at(step * 0.5, 3, o), [step * 0.62, 0.42, 0.95], o > 0 ? 40 : 24, 0.5, VINE, b.rand, 0.7);
    for (let i = 0; i < 4; i++) b.leaves.clump(p.at(step * (0.12 + i * 0.25), 2.5 - b.rand() * 0.25, 0.45), [0.25, 0.5 + b.rand() * 0.3, 0.22], 9, 0.34, VINE, b.rand, 0.9);
    if (k % 2 === 0) { const [s, , q] = f.at(x + step / 2, 0, D - 0.5), a = Math.atan2(f.ux, -f.uz); bench(b.chunks.at(s, q), s, q, a, 1.9, '#b9b0a2', '#77787a', false); b.segs.push([s - f.ux * 0.95, q - f.uz * 0.95, s + f.ux * 0.95, q + f.uz * 0.95]); }
    yield;
  }
  // Its near end has got away into a round green head beside the monument.
  { const [u, , v] = f.at(ends[0] - 0.6, 0, D + 0.2), h = ground(u, v), t = b.chunks.at(u, v); t.rod([u, h, v], [u + 0.2, h + 2.4, v], 0.1, 0.07, '#8f7d69', 6); t.blob([u, h + 3, v], [1.4, 0.75, 1.3], '#83a648', 2, 0.25, 8, M.HULL); b.leaves.clump([u, h + 2.9, v], [1.95, 1.05, 1.8], 170, 0.5, VINE, b.rand, 0.75); b.discs.push([u, v, 0.25]); }
}

/** The glass roof in a white frame by the supermarket's door. */
function canopy(b: Brush) {
  const p: P2[] = [[-428.4, -82.8], [-422.8, -83.9], [-421.9, -79.1], [-427.6, -78]], y = ground(-425, -81), m = b.chunks.at(-425, -81), c = '#eceae2', H = 3.5;
  p.forEach((a, i) => { const q = p[(i + 1) % 4], g = wall(a, q, y), l = long(a, q); m.box(g, 0, H, -0.3, l, H + 0.42, 0, c, M.PLAIN); });
  m.poly(p.map(([x, z]): V3 => [x, y + H + 0.3, z]), '#a9c3cb', M.PLAIN, undefined, [0, 1, 0]);
  const at = (s: number, t: number): V3 => { const l = (a: P2, q: P2, k: number): P2 => [a[0] + (q[0] - a[0]) * k, a[1] + (q[1] - a[1]) * k], [x, z] = l(l(p[0], p[1], s), l(p[3], p[2], s), t); return [x, y + H + 0.38, z]; };
  for (const s of [1 / 3, 2 / 3]) m.rod(at(s, 0), at(s, 1), 0.07, 0.07, c, 4); m.rod(at(0, 0.5), at(1, 0.5), 0.07, 0.07, c, 4);
  for (const [x, z] of [p[0], p[1]]) { const q: P2 = [x + (x < -425 ? 0.35 : -0.35), z + 0.35]; m.box(new Frame(q[0], y, q[1], 0.98, -0.19), -0.13, -0.2, -0.13, 0.13, H, 0.13, c, M.PLAIN, 'd'); b.discs.push([...q, 0.2]); }
}

/** Flagpoles, and bicycles at their hoops. */
function* odds(b: Brush) {
  for (const [x, z, c] of [[-429.8, -90, '#4d5f86'], [-441.4, -92.6, '#b8504a']] as [number, number, string][]) {
    const y = ground(x, z), m = b.chunks.at(x, z), q = (s: number, h: number): V3 => [x + 0.977 * s, y + h - s * 0.28, z + 0.215 * s + Math.sin(s * 4) * 0.1];
    m.rod([x, y, z], [x, y + 9, z], 0.075, 0.045, '#eceae3', 8); m.blob([x, y + 9.06, z], [0.08, 0.08, 0.08], '#d8b25a', 1, 0, 6); b.discs.push([x, z, 0.14]);
    for (let i = 0; i < 4; i++) m.poly([q(0.05 + i * 0.36, 7.6), q(0.41 + i * 0.36, 7.6), q(0.41 + i * 0.36, 8.6), q(0.05 + i * 0.36, 8.6)], i === 0 && c !== '#b8504a' ? '#c9605a' : c, M.PLAIN);
  }
  yield;
  for (const [i, x] of [-418, -416.2, -414.4].entries()) {
    const z = -84.6 + (x + 416) * 0.215, y = ground(x, z), m = b.chunks.at(x, z), f = new Frame(x, y, z, 0.215, -0.977);
    m.rod(f.at(-0.35, 0, 0), f.at(-0.35, 0.8, 0), 0.03, 0.03, '#b3b8b6', 5); m.rod(f.at(0.35, 0, 0), f.at(0.35, 0.8, 0), 0.03, 0.03, '#b3b8b6', 5); m.rod(f.at(-0.35, 0.8, 0), f.at(0.35, 0.8, 0), 0.03, 0.03, '#b3b8b6', 5);
    if (i === 1) continue;
    const c = i ? '#4f7398' : '#b0494a', o = 0.16;
    for (const e of [-0.52, 0.52]) for (let k = 0; k < 10; k++) { const a = k * 0.628, r = 0.33; m.rod(f.at(e + Math.cos(a) * r, 0.34 + Math.sin(a) * r, o), f.at(e + Math.cos(a + 0.628) * r, 0.34 + Math.sin(a + 0.628) * r, o), 0.02, 0.02, '#3a3b41', 3); }
    for (const [p, q] of [[[-0.52, 0.34], [-0.2, 0.86]], [[-0.2, 0.8], [0.4, 0.8]], [[0.4, 0.95], [0.52, 0.34]], [[-0.2, 0.8], [-0.02, 0.34]], [[-0.02, 0.34], [0.4, 0.78]], [[-0.52, 0.34], [-0.02, 0.34]]] as [P2, P2][]) m.rod(f.at(...p, o), f.at(...q, o), 0.02, 0.02, c, 4);
    m.box(f, -0.32, 0.88, o - 0.05, -0.1, 0.93, o + 0.05, '#3a3b41'); m.rod(f.at(0.4, 0.95, o - 0.2), f.at(0.4, 0.95, o + 0.2), 0.018, 0.018, '#3a3b41', 4);
    b.segs.push([x - 0.2, z + 0.8, x + 0.2, z - 0.8]);
  }
}

/** Where Darling, Beattie and Palmer Streets meet. */
export const SQUARE: Part = {
  trees: [[-443.6, -86, 8.6, 'fig', -444.6, -85.2], [-450.4, -81.2, 4.4, 'fig', -449.2, -81.6]],
  // Strappy grasses round the foot of the fig, inside the kerb of Beattie Street
  beds: [{ c: 'green', p: [[-449, -90.4], [-448.4, -88.6], [-448.2, -85.4], [-449.2, -82.4], [-450.4, -79.2], [-451, -79.4], [-449.8, -84], [-449.3, -88]] }],
  grounds: [{ at: 'Loyalty Square', p: [[-449.8, -97.6], [-443, -96.2], [-426, -92.8], [-420, -87.4], [-421.7, -78.1], [-456, -71.6], [-455.4, -75.8], [-451.8, -79.8], [-450, -86]] }],
  marks: [{ x: -442.3, z: -74.1, at: '276 Darling Street' }],
  *build(b) {
    memorial(b); yield;
    yield* precinct(b); yield;
    yield* shrubs(b); yield;
    yield* woolworths(b); yield;
    canopy(b); yield;
    yield* odds(b);
  },
};
