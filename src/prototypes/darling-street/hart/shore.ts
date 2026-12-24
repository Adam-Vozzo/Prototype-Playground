import { lay } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { hedge } from '../props';
import type { Brush, Deck, P2, Part } from '../section';
import { M } from '../shaders';
import { afloat, bar, flight, hull, lid, lights, long, mix, rail, rock, skin, spot, wall } from './bits';

export const SEA = -20.9, STONE = '#d3c09a', CAP = '#e0d3b4';
const WEED = '#8c9468', OYSTER = '#b9b3a2', CONCRETE = '#c9c3b5', DECK = -18.05, DEEP = 0.5;

/** The sand slopes evenly to the north-east. How far down it a spot is, in metres: the water's edge is at 312. */
const down = (x: number, z: number) => 0.59 * x - 0.807 * z;
const TOP: [number, number, number] = [240.6, -198.6, -20.05], FOOT: [number, number, number] = [248.86, -209.9, -21.29];
export const sand = (x: number, z: number) => -20.05 - 0.0885 * Math.min(14, Math.max(0, down(x, z) - 302.2));
/** Where the water's edge crosses a line of longitude, or a line `out` metres further down the sand. */
const tide = (x: number, out = 0): P2 => [x, -(312 + out - 0.59 * x) / 0.807];

const SAND: P2[] = [
  [223.5, -221], [232, -212.6], [232.1, -208.4], [232.3, -207], [232.6, -206], [233.2, -205], [234.3, -204], [235.1, -203], [235.3, -201], [235, -197.2], [236.6, -196.05],
  [245.8, -191.95], [253.5, -189.85], [258, -187.2], [258.4, -187.05], [264, -186.45], [275, -184.95], [275, -189.4], [223.5, -227],
];
/** From Colgate's promenade down to the sand, and from the sand up to the park. */
const DOWN: [P2, P2, P2, P2] = [[231.35, -212.5], [230.95, -208.45], [234, -208.15], [234.4, -212.2]], UP: [P2, P2, P2, P2] = [[261, -186.4], [258.3, -186.5], [258.3, -188.5], [261, -188.5]];
/** The boatyard's hardstanding, held up over the sand by a wall. */
const EDGE: P2[] = [[231, -198.45], [245.8, -191.95], [253.5, -189.85], [257.8, -187.2], [257.8, -183.2]], YARD: P2[] = [[238.2, -195.3], ...EDGE.slice(1), [241.4, -185], [238.2, -185.4]];
const slope = ([a, b, c, d]: P2[], from: number, to: number): Deck => ({ level: 1, p: [a, b, c, d], line: [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, from], [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2, to]] });

function* beach(b: Brush) {
  const { chunks, rand } = b, m = chunks.at(246, -200);
  flight(b, DOWN, -19.96, -20.52, 3, STONE); flight(b, UP, -19.6, -20.3, 4, STONE);
  bar(b, [231.4, -212.6], [233.4, -212.4]);
  yield;
  // Wet sand, then the last thin wash of each wave.
  for (let x = 224; x < 274; x += 2.4) {
    const w = (t: number) => Math.sin(t * 0.43) * 0.32 + Math.sin(t * 1.13) * 0.14, u = Math.min(274.4, x + 2.4);
    if (tide(u)[1] < -225.6) continue;
    lay(m, [tide(x, -2.3 + w(x) * 1.6), tide(u, -2.3 + w(u) * 1.6), tide(u, 1), tide(x, 1)], '#c9b18a', M.RENDER, 0.016);
    lay(m, [tide(x, -0.72 + w(x)), tide(u, -0.72 + w(u)), tide(u, 1), tide(x, 1)], '#a9b0a0', M.RENDER, 0.032);
    lay(m, [tide(x, -0.82 + w(x)), tide(u, -0.82 + w(u)), tide(u, -0.6 + w(u)), tide(x, -0.6 + w(x))], '#f3efe4', M.RENDER, 0.046);
  }
  yield;
  // Weed and shell left along the last tide's line, with a few stones.
  for (let k = 0; k < 46; k++) { const x = 226 + rand() * 47, o = -3 + Math.sin(x * 0.4) * 0.5 + rand() * 0.6, [, z] = tide(x, o); if (z < -219 || (x > 257 && z > -189)) continue; b.leaves.add(x, sand(x, z) + 0.05, z, 0.16 + rand() * 0.24, [0, 1, 0], -(0.02 + rand() * 0.9), k % 3 ? [120, 116, 78] : [226, 216, 196]); }
  for (const [x, z, u, v, h, a, s] of [
    [226.6, -219.6, 1.1, 0.8, 0.5, 0.8, 1], [229, -217.3, 0.8, 0.6, 0.36, 0.7, 4], [231.6, -215.2, 1, 0.7, 0.42, 1, 7], [234.3, -213.7, 0.6, 0.45, 0.28, 0.3, 2], // under Colgate's wall
    [236.6, -200.4, 1.2, 0.7, 0.5, 0.5, 3], [238.8, -197.4, 1, 0.8, 0.62, 0.3, 5], [241.2, -196.2, 0.9, 0.6, 0.4, 0.5, 8], // under the figs
    [243.4, -198.3, 0.8, 0.6, 0.62, 0.3, 4], [245, -198, 0.95, 0.7, 0.74, 0.1, 9], [246.8, -197.5, 0.8, 0.6, 0.6, 0.4, 1], // tipped in where the wharf is too low to walk beneath
    [269.4, -187.4, 1, 0.7, 0.34, 0.1, 6], [271.6, -187.9, 1.2, 0.8, 0.3, 0.2, 2], [273.4, -186.8, 0.9, 0.9, 0.4, 0.4, 9], [267.2, -188.6, 0.6, 0.45, 0.2, 0.9, 5],
  ] as number[][]) { const c = z < -213 || x > 266 ? '#b3a582' : STONE; rock(m, x, sand(x, z), z, u, v, h, a, c, s); b.discs.push([x, z, Math.max(u, v) * 0.85]); }
  yield;
  // The boatyard's wall: big sawn blocks with ferns along the top, and a wire fence.
  EDGE.slice(1).forEach((e, i) => {
    const a = EDGE[i], f = wall(e, a), L = long(a, e), q = chunks.at(...e);
    q.box(f, 0, -21.6, -0.5, L, -18.98, 0, i === 3 ? '#c9c0ab' : STONE, M.STONE, 'bd'); q.box(f, 0, -18.98, -0.55, L, -18.84, 0.05, CAP, M.RENDER, 'bd');
    if (i < 3) q.box(f, 0, -21.6, 0, L, -20 - i * 0.05, 0.015, '#a9a582', M.STONE, 'btdlr');
    bar(b, a, e);
  });
  const mesh = (a: P2, e: P2) => rail(b, [[a[0], -18.86, a[1]], [e[0], -18.86, e[1]]], { h: 1.45, c: '#8d9894', rails: [1, 0.06], bars: '#aab3ae', every: 2.4 });
  mesh(EDGE[0], [240.8, -194.15]); mesh([246.6, -191.75], EDGE[2]); mesh(EDGE[2], EDGE[3]); mesh(EDGE[3], EDGE[4]);
  yield;
  hedge(b, 247.6, -190.6, 253.2, -189, 0.8, ['#7d9457', '#96a866', '#667f4c']); hedge(b, 253.8, -188.8, 256.8, -187, 0.7, ['#7d9457', '#96a866', '#667f4c']);
  for (let k = 0; k < 14; k++) { const [x, z] = mix(EDGE[1], EDGE[2], k / 14); b.leaves.clump([x + 0.25, -19.05 - (k % 3) * 0.16, z - 0.3], [0.42, 0.32, 0.24], 11, 0.3, [[122, 146, 82], [150, 168, 98], [98, 122, 72]], rand, 0.8); }
  bar(b, [225.4, -219.2], tide(230.4), tide(246), tide(262), tide(264.4)); bar(b, tide(265.8), tide(270), [275, -187]);
  yield;
}

/** The stem of the wharf, seen from the east: along it from the boatyard, and across it from its west side. */
const STEM = Frame.wall(241.3, -194.1, 249.9, -227, 0), LEN = 28.4, WIDE = 5.3;
const over = (l: number, s: number): P2 => spot(STEM, l, s);
/** How high its deck is, `l` metres out: up from the yard, then level. */
const rise = (l: number) => (l < 0 ? -18.95 : l < 5 ? -18.95 + (DECK + 18.95) * (l / 5) : DECK);
const HEAD: P2[] = [[248.5, -221.6], [252.9, -237.2], [254.3, -237.2], [260.6, -225.6], [264.4, -225.5], [266.4, -224.6], [262.5, -218], [253.9, -220.1]];

function* wharf(b: Brush) {
  const { chunks } = b, soffit = '#8d897f', side = '#b4ae9f', edge = '#ded8c8';
  // The stem: slab, two deep beams, and a cross-beam over every pair of piles.
  for (let l = 0; l < LEN; l += 5) {
    const n = Math.min(l + 5, LEN), m = chunks.at(...over(l + 2, 2.6)), y0 = rise(l), y1 = rise(n), P = (x: number, s: number, o: number): V3 => STEM.at(x, (x === l ? y0 : y1) + o, s);
    m.poly([P(l, WIDE, 0), P(n, WIDE, 0), P(n, 0, 0), P(l, 0, 0)], (l / 5) % 2 ? CONCRETE : '#c4bdad', M.RENDER); m.poly([P(l, 0, -0.24), P(n, 0, -0.24), P(n, WIDE, -0.24), P(l, WIDE, -0.24)], soffit, M.RENDER);
    for (const s of [0, WIDE]) {
      const e = s ? 1 : -1, q = (z: number, a: number, c: number, col: string) => { const v = [P(l, z, a), P(n, z, a), P(n, z, c), P(l, z, c)]; m.poly(z === s ? (e > 0 ? v : v.reverse()) : e > 0 ? v.reverse() : v, col, M.RENDER); };
      q(s, -DEEP, 0.16, side); q(s - e * 0.36, -DEEP, -0.24, soffit);
      const u = [P(l, s, 0.16), P(n, s, 0.16), P(n, s - e * 0.24, 0.16), P(l, s - e * 0.24, 0.16)], d = [P(l, s, -DEEP), P(n, s, -DEEP), P(n, s - e * 0.36, -DEEP), P(l, s - e * 0.36, -DEEP)];
      m.poly(e > 0 ? u : u.reverse(), edge, M.RENDER); m.poly(e > 0 ? d.reverse() : d, soffit, M.RENDER); q(s - e * 0.24, 0, 0.16, edge);
    }
    yield;
  }
  const pile = (x: number, z: number, y: number, r = 0.24) => {
    const m = chunks.at(x, z), g = Math.max(-22.4, sand(x, z) - 0.6);
    m.rod([x, g, z], [x, y, z], r, r, '#b5ad9c', 9, M.RENDER);
    if (down(x, z) > 309) { m.rod([x, SEA - 0.3, z], [x, SEA + 0.24, z], r + 0.03, r + 0.045, WEED, 9, M.RENDER); m.rod([x, SEA + 0.24, z], [x, SEA + 0.78, z], r + 0.045, r + 0.02, OYSTER, 9, M.RENDER); }
    b.discs.push([x, z, r + 0.05]);
  };
  for (let l = 6.6; l < 28; l += 4.6) { const m = chunks.at(...over(l, 2.6)); m.box(STEM, l - 0.22, DECK - DEEP + 0.02, 0.37, l + 0.22, DECK - 0.25, WIDE - 0.37, '#a49e90', M.RENDER, 't'); for (const s of [0.55, WIDE - 0.55]) pile(...over(l, s), DECK - DEEP + 0.08); }
  yield;
  // The abutment the stem springs from, and what's too low to walk under.
  chunks.at(...over(1, 2)).box(STEM, -0.6, -21.6, 0.02, 0.5, -19.3, WIDE - 0.02, STONE, M.STONE, 'd');
  const plan = (l0: number, l1: number, s0 = 0, s1 = WIDE): P2[] => [over(l0, s0), over(l1, s0), over(l1, s1), over(l0, s1)];
  b.solids.push({ p: plan(-0.6, 4.8), top: DECK }, { p: plan(4.8, LEN), top: DECK + 0.16, under: DECK - DEEP }, { p: HEAD, top: DECK, under: DECK - DEEP });
  // The head: a broad raft of concrete on more piles, with tyres along it for boats to lean on.
  const h = chunks.at(256, -228), Q = [HEAD.slice(0, 4), [HEAD[0], HEAD[3], HEAD[4], HEAD[5], HEAD[7]], [HEAD[7], HEAD[5], HEAD[6]]];
  for (const q of Q) { lid(h, q, DECK - 0.016, '#c4bdad'); lid(h, q, DECK - 0.4, soffit, M.RENDER, false); }
  HEAD.forEach((a, i) => { const e = HEAD[(i + 1) % HEAD.length], f = wall(e, a), L = long(a, e); if (i === 7) return; h.box(f, 0, DECK - 0.48, -0.3, L, DECK + 0.14, 0, side, M.RENDER, 'btd'); h.box(f, 0, DECK + 0.14, -0.28, L, DECK + 0.17, 0.012, edge, M.RENDER, 'd'); });
  for (const [x, z] of [[250.6, -226], [253, -234], [256.6, -230.4], [259.4, -225.2], [261.8, -219.6], [257, -220.6]] as P2[]) pile(x, z, DECK - 0.39);
  yield;
  // The long thin jetty, dog-legging away over the bay.
  for (const [a, e, y] of [[[265.3, -225], [278.1, -248.4], DECK], [[278.1, -248.4], [300.4, -275.2], DECK + 0.016], [[278, -248.9], [269, -265.4], DECK - 0.016]] as [P2, P2, number][]) {
    const f = wall(a, e), L = long(a, e), n = Math.round(L / 6);
    for (let k = 0; k < n; k++) {
      const x0 = (L * k) / n, x1 = (L * (k + 1)) / n, [px, pz] = spot(f, (x0 + x1) / 2, 0), m = chunks.at(px, pz);
      m.box(f, x0, y - 0.42, -1.15, x1, y - 0.01, 1.15, k % 2 ? CONCRETE : '#c4bdad', M.RENDER, 'lr'); for (const s of [-1.15, 0.95]) m.box(f, x0, y - 0.01, s, x1, y + 0.14, s + 0.2, edge, M.RENDER, 'dlr');
      for (const s of [-0.75, 0.75]) pile(...spot(f, (x0 + x1) / 2, s), DECK - 0.4, 0.19);
    }
    yield;
  }
  // Worn paint down the middle and a gate where the yard begins.
  for (let l = 6; l < 27; l += 2.6) { const m = chunks.at(...over(l, 3)); m.box(STEM, l, DECK, 2.6, l + 1.3, DECK + 0.018, 2.72, '#ece6d6', M.PLAIN, 'd'); }
  const g = chunks.at(...over(0, 2)), G = '#7f8c8a', y = rise(0.3);
  for (const s of [0.05, 2.65, WIDE - 0.05]) g.rod(STEM.at(0.3, y - 0.2, s), STEM.at(0.3, y + 1.9, s), 0.05, 0.05, G, 6);
  for (const [s, e] of [[0.1, 2.6], [2.7, WIDE - 0.1]]) { for (const q of [0.12, 1, 1.78]) g.rod(STEM.at(0.3, y + q, s), STEM.at(0.3, y + q, e), 0.028, 0.028, G, 5); g.poly([STEM.at(0.3, y + 0.12, s), STEM.at(0.3, y + 0.12, e), STEM.at(0.3, y + 1.78, e), STEM.at(0.3, y + 1.78, s)], '#97a29f', M.BARS, [0, 0, e - s, 0, e - s, 1, 0, 1]); }
  b.signs.add(new Frame(...STEM.at(0.24, 0, 1.35), -STEM.uz, STEM.ux), 0, y + 1.05, 0.03, 1, 0.42, 'PRIVATE WHARF', '#f3f0e4', '#a0453e', true);
  // A pipe rail over the sand.
  for (const s of [0.12, WIDE - 0.12]) rail(b, [0.4, 5, 16.5].map((l): V3 => STEM.at(l, rise(l) + 0.16, s)), { h: 0.95, c: '#aeb6b2', rails: [1, 0.52], every: 2.3, seg: false });
  yield;
  tackle(b);
  yield;
}

/** What people have left about on the wharf. */
function tackle(b: Brush) {
  const m = b.chunks.at(252, -222), y = DECK, at = (x: number, z: number, h: number): V3 => [x, y + h, z];
  const tyre = (x: number, h: number, z: number, u: number, v: number, r = 0.42) => { const ring = (t: number, q: number): V3 => [x + u * Math.cos(t) * q, h + Math.sin(t) * q, z + v * Math.cos(t) * q]; for (let k = 0; k < 10; k++) m.rod(ring(k * 0.6283, r), ring((k + 1) * 0.6283, r), 0.13, 0.13, '#4b4a4c', 6); };
  // Tyres hung along the sides
  for (const [x, z, u, v] of [[249.25, -224.8, 0.25, -0.97], [250.55, -229.4, 0.25, -0.97], [251.75, -233.8, 0.25, -0.97], [256.4, -219.2, 0.97, 0.24], [260, -218.3, 0.97, 0.24]]) tyre(x, y - 0.55, z, u, v);
  // and a heap of them, stacked flat
  for (const [x, z, n] of [[259.2, -222, 3], [260.2, -221.4, 2]]) for (let k = 0; k < n; k++) for (let i = 0; i < 9; i++) { const P = (t: number): V3 => at(x + Math.cos(t * 0.698) * 0.42, z + Math.sin(t * 0.698) * 0.42, 0.13 + k * 0.25); m.rod(P(i), P(i + 1), 0.13, 0.13, k % 2 ? '#55545a' : '#48484b', 6); }
  // A blue umbrella over a table and two stools
  const ux = 248.6, uz = -217.4, round = (x: number, z: number, r: number, h: number) => Array.from({ length: 12 }, (_, i) => at(x + Math.cos(-i * 0.5236) * r, z + Math.sin(-i * 0.5236) * r, h));
  skin(m, Array.from({ length: 11 }, (_, i): V3[] => [[1.25, 2.02], [1, 2.2], [0.5, 2.42], [0.02, 2.5]].map(([r, h]) => at(ux + Math.cos(-i * 0.6283) * r, uz + Math.sin(-i * 0.6283) * r, h))), (i) => (i % 2 ? '#7fa9cc' : '#9dc0da'));
  m.rod(at(ux, uz, 0), at(ux, uz, 2.5), 0.03, 0.03, '#d9d4c6', 6); m.rod(at(ux, uz, 0.7), at(ux, uz, 0.75), 0.42, 0.42, '#d6b98a', 12); m.poly(round(ux, uz, 0.42, 0.755), '#e6cda2');
  for (const e of [-0.75, 0.75]) { m.rod(at(ux + e, uz + 0.2, 0), at(ux + e, uz + 0.2, 0.44), 0.17, 0.19, '#c98f5c', 9); m.poly(round(ux + e, uz + 0.2, 0.19, 0.445), '#dba974'); }
  // A crate, drums, a coil of rope and a davit with its hook
  const f = new Frame(256.6, y, -226, 0.94, 0.34); m.box(f, -0.6, 0, -0.5, 0.6, 0.85, 0.5, '#f0ede4', M.PLAIN, 'd'); m.box(f, -0.65, 0.85, -0.55, 0.65, 0.93, 0.55, '#dcd8cc');
  for (const [x, z, c] of [[258.2, -226.9, '#5f86a0'], [257.7, -227.7, '#c46a48']] as const) { m.rod(at(x, z, 0), at(x, z, 0.88), 0.3, 0.3, c, 12); m.poly(round(x, z, 0.3, 0.885), mixHex(c, '#ffffff', 0.2)); }
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const P = (t: number): V3 => at(254.4 + Math.cos(t * 0.698) * (0.36 - k * 0.03), -223.4 + Math.sin(t * 0.698) * (0.36 - k * 0.03), 0.05 + k * 0.08); m.rod(P(i), P(i + 1), 0.045, 0.045, '#d9c69a', 5); }
  for (const [p, q, r, s] of [[at(252.6, -235, 0), at(252.6, -235, 3.1), 0.1, 0.07], [at(252.6, -235, 3.05), at(250.9, -235.5, 3.5), 0.055, 0.045], [at(252.6, -235, 1.7), at(251.5, -235.3, 3.32), 0.04, 0.04]] as [V3, V3, number, number][]) m.rod(p, q, r, s, '#c9a24a', 7);
  m.rod(at(250.95, -235.5, 3.45), at(250.95, -235.5, 1.9), 0.014, 0.014, '#6d6a70', 4); m.blob(at(250.95, -235.5, 1.82), [0.08, 0.11, 0.08], '#6d6a70');
  // Bollards
  for (const [x, z] of [[251, -228], [253.6, -236.2], [258.2, -229.1], [263, -219.6], [247.4, -213.5]]) { m.rod(at(x, z, 0), at(x, z, 0.38), 0.12, 0.1, '#4c5054', 8); m.rod(at(x, z, 0.38), at(x, z, 0.46), 0.17, 0.15, '#4c5054', 8); }
  // A gangway laid down to the water beside the head
  const A: V3 = [256.4, y + 0.06, -234.8], B: V3 = [260.9, SEA + 0.4, -227.6], u = 0.42, v = 0.27, p = (t: number, s: number, h = 0): V3 => [A[0] + (B[0] - A[0]) * t + u * s, A[1] + (B[1] - A[1]) * t + h, A[2] + (B[2] - A[2]) * t + v * s];
  for (const s of [-1, 1]) { m.rod(p(0, s), p(1, s), 0.045, 0.045, '#dcdfda', 5); m.rod(p(0, s, 0.9), p(1, s, 0.9), 0.03, 0.03, '#dcdfda', 5); }
  for (let k = 0; k <= 14; k++) { m.rod(p(k / 14, -1), p(k / 14, 1), 0.03, 0.03, '#c3c9c6', 4); if (k % 4 === 0) for (const s of [-1, 1]) m.rod(p(k / 14, s), p(k / 14, s, 0.9), 0.022, 0.022, '#dcdfda', 4); }
}

/** An old launching way: two rails and their rungs, from the lawn out over the sand and into the water. */
function slip(b: Brush) {
  const A: P2 = [264.35, -186.6], E: P2 = [265.25, -194.8], f = wall(A, E), L = long(A, E), m = b.chunks.at(...A), y = (l: number) => -19.5 - (l / L) * 1.75, c = '#aab2ac';
  for (const s of [-0.72, 0.72]) {
    for (const h of [0, 0.3]) m.rod(f.at(0, y(0) + h, s), f.at(L, y(L) + h, s), 0.05, 0.05, c, 6);
    for (let k = 0; k <= 6; k++) { const l = (L * k) / 6; m.rod(f.at(l, y(l), s), f.at(l, y(l) + 0.3, s), 0.03, 0.03, c, 4); if (k && k < 6) { const [x, z] = spot(f, l, s); m.rod([x, sand(x, z) - 0.3, z], [x, y(l), z], 0.05, 0.05, '#8f8674', 6); } }
  }
  for (let l = 0.25; l < L; l += 0.42) m.rod(f.at(l, y(l) + 0.02, -0.72), f.at(l, y(l) + 0.02, 0.72), 0.035, 0.035, l > 5 ? '#8f9a7c' : '#b9a98a', 5);
  b.solids.push({ p: [spot(f, 0, -0.8), spot(f, L, -0.8), spot(f, L, 0.8), spot(f, 0, 0.8)], top: -19.3 });
}

interface Skiff { c: string; band: string; L?: number; w?: number; under?: string }
/** An open rowing boat, right way up on the sand or turned over on its gunwales. */
function dinghy(b: Brush, x: number, z: number, a: number, o: Skiff, turned = false) {
  const { L = 2.9, w = 1.36, c, band, under } = o, m = b.chunks.at(x, z), P = afloat(x, sand(x, z) + (turned ? 0.42 : 0.26), z, a, turned ? Math.PI : 0.16, turned ? 0.05 : 0.02);
  const rim = hull(m, P, { L, w, free: 0.3, deep: 0.24, sheer: 0.3, c, band, under }), dark = mixHex(c, '#8a7a63', 0.45), WOOD = '#a97c50';
  for (const e of [0, 1]) for (let i = 0; i + 1 < rim.length; i++) m.rod(rim[i][e], rim[i + 1][e], 0.028, 0.028, WOOD, 5);
  m.rod(rim[0][0], rim[0][1], 0.03, 0.03, WOOD, 5); b.discs.push([x, z, L * 0.36]);
  if (turned) return;
  // Inside: the floor, thwarts to sit on, and a pair of oars
  const floor = (l: number, s: number) => P(l, -0.12, s);
  m.poly([floor(-L * 0.48, w * 0.3), floor(-L * 0.48, -w * 0.3), floor(L * 0.12, -w * 0.36), floor(L * 0.12, w * 0.36)].reverse(), dark); m.poly([floor(L * 0.12, w * 0.36), floor(L * 0.12, -w * 0.36), floor(L * 0.38, 0)].reverse(), dark);
  for (const l of [-L * 0.33, 0, L * 0.26]) { const s = w * (l > 0.4 ? 0.3 : 0.42); m.poly([P(l - 0.12, 0.16, s), P(l + 0.12, 0.16, s), P(l + 0.12, 0.16, -s), P(l - 0.12, 0.16, -s)], '#cfa877'); m.poly([P(l - 0.12, 0.12, s), P(l - 0.12, 0.12, -s), P(l - 0.12, 0.16, -s), P(l - 0.12, 0.16, s)], WOOD); }
  for (const s of [-0.2, 0.24]) m.rod(P(-L * 0.4, 0.2, s), P(L * 0.36, 0.34, s * 0.4), 0.018, 0.018, '#d9b98a', 5);
}

/** A flat top inside a gunwale. */
const planked = (rim: [V3, V3][], y: number): V3[] => [...rim.map(([p]) => p), ...[...rim].reverse().map(([, s]) => s)].map((p): V3 => [p[0], y, p[2]]).reverse();

function* boats(b: Brush) {
  const WHITE = '#f1eee4';
  dinghy(b, 250.6, -194.8, -0.75, { c: WHITE, band: '#5f86a0' }); dinghy(b, 254.4, -193.3, -0.5, { c: '#8fb0ae', band: WHITE, L: 2.6 }); dinghy(b, 238.2, -203.4, -0.95, { c: '#c8604c', band: WHITE, L: 2.7 });
  yield;
  // Tinnies and tubs turned over along the foot of the wall
  dinghy(b, 249.2, -192.4, 0.3, { c: '#c4cbc8', band: '#aab4b2', L: 3.1 }, true); dinghy(b, 252.4, -191.3, 0.3, { c: '#e3c873', band: WHITE, L: 2.7 }, true); dinghy(b, 240.4, -199.8, 0.42, { c: '#6f8fa8', band: WHITE, L: 2.8 }, true);
  yield;
  // A rack of kayaks against the park's end of the wall
  { const m = b.chunks.at(255, -190), f = wall([256.8, -188.9], [254, -190.4]), y = -20.2, wood = '#9a7b58';
    for (const x of [0.2, 2.6]) { for (const s of [0.1, 0.75]) m.rod(f.at(x, y - 0.3, s), f.at(x, y + 1.5, s), 0.04, 0.04, wood, 5); for (const h of [0.45, 1]) m.rod(f.at(x, y + h, 0.05), f.at(x, y + h, 0.85), 0.035, 0.035, wood, 5); }
    for (const [h, c] of [[0.62, '#d9863f'], [1.17, '#d8bc45']] as const) { const p = f.at(1.4, y + h, 0.45), a = Math.atan2(f.uz, f.ux); hull(m, afloat(p[0], p[1], p[2], a), { L: 3.4, w: 0.62, free: 0.1, deep: 0.16, sheer: 0.7, stern: 0.12, c }); hull(m, afloat(p[0], p[1] + 0.17, p[2], a, Math.PI), { L: 3.36, w: 0.6, free: 0.03, deep: 0.08, sheer: 0.3, stern: 0.12, c: mixHex(c, '#fff3dc', 0.25) }); }
    b.solids.push({ p: [spot(f, -0.1, 0), spot(f, 3.1, 0), spot(f, 3.1, 0.95), spot(f, -0.1, 0.95)], top: y + 1.4 }); }
  yield;
  // A stout old workboat tied up on the park side of the wharf
  { const x = 255.7, z = -211.6, a = 1.82, m = b.chunks.at(x, z), P = afloat(x, SEA, z, a), L = 8.6, w = 2.9, rim = hull(m, P, { L, w, free: 0.95, sheer: 0.4, stern: 0.78, c: '#3f6470', band: '#e9d9a8', under: '#9c4f3e' }), wood = '#d9b98a';
    m.poly(planked(rim, SEA + 0.86), '#d3b78c', M.BOARD, undefined, [0, 1, 0]);
    for (const e of [0, 1]) for (let i = 0; i + 1 < rim.length; i++) m.rod(rim[i][e], rim[i + 1][e], 0.06, 0.06, wood, 6);
    const [cx, , cz] = P(-0.5, 0, 0), f = new Frame(cx, SEA, cz, Math.cos(a), Math.sin(a));
    m.box(f, -1.7, 0.86, -0.85, 1.2, 2.75, 0.85, '#f1ecdc', M.PLAIN, 'd'); m.box(f, -2.7, 2.75, -1.05, 1.45, 2.87, 1.05, '#e3dcc6');
    for (const [q, n, k] of [[new Frame(...f.at(-1.7, 0, 0.85), f.ux, f.uz), 2.9, 3], [new Frame(...f.at(1.2, 0, -0.85), -f.ux, -f.uz), 2.9, 3], [new Frame(...f.at(1.2, 0, 0.85), f.uz, -f.ux), 1.7, 2]] as [Frame, number, number][]) for (let i = 0; i < k; i++) lights(m, q, (n * (i + 0.5)) / k, 1.75, n / k - 0.28, 0.65, 1, '#8a6a4c');
    for (const s of [-0.95, 0.95]) m.rod(f.at(-2.6, 0.9, s), f.at(-2.6, 2.75, s), 0.04, 0.04, wood, 5); m.rod(f.at(0.3, 2.87, 0), f.at(0.2, 4.6, 0), 0.05, 0.03, wood, 6); m.rod(f.at(-1.2, 2.87, 0.4), f.at(-1.2, 3.5, 0.4), 0.09, 0.09, '#4c5054', 8);
    for (const [l, s] of [[L * 0.44, -0.3], [-L * 0.46, -0.9]]) { const p = P(l, 1.05, s); m.rod(p, [p[0] - 3.3, DECK + 0.2, p[2] + (l > 0 ? 0.6 : -1.2)], 0.02, 0.02, '#cdbb95', 4); } }
  yield;
  // Yachts on moorings in the bay
  for (const [x, z, a, L, c, cover] of [[291.4, -214.2, 0.9, 8.4, WHITE, '#4f6f95'], [317.4, -230.6, 0.75, 7.2, '#54708c', '#c9b48a'], [277.6, -211.4, 1.1, 6.4, '#f0e6c8', '#a0584a'], [338.4, -243.6, 0.85, 9.2, WHITE, '#5d7f6b']] as [number, number, number, number, string, string][]) {
    const m = b.chunks.at(x, z), P = afloat(x, SEA, z, a), w = L * 0.31, rim = hull(m, P, { L, w, free: L * 0.105, sheer: 0.24, stern: 0.66, c, band: c === WHITE ? '#c9a468' : WHITE, under: '#8d4a44' }), d = L * 0.1, SPAR = '#e4e6e4';
    m.poly(planked(rim, SEA + d), '#e3d8c0', M.PLAIN, undefined, [0, 1, 0]);
    // A rounded coachroof with a dark window along each side
    const top = Array.from({ length: 7 }, (_, i) => { const t = i / 6, l = -L * 0.12 + L * 0.42 * t, q = w * 0.33 * (1 - t ** 3 * 0.75), h = d + 0.42 - 0.2 * t * t; return ([[-q, d - 0.05], [-q * 0.96, h * 0.93], [-q * 0.6, h * 1.04], [0, h * 1.08], [q * 0.6, h * 1.04], [q * 0.96, h * 0.93], [q, d - 0.05]] as P2[]).map(([s, y]): V3 => P(l, y, s)); });
    skin(m, [...top].reverse(), '#f5f2e8'); m.poly([...top[0]], '#8d9a9c');
    for (const e of [-1, 1]) { const q = [P(-L * 0.06, d + 0.12, e * w * 0.345), P(L * 0.12, d + 0.12, e * w * 0.33), P(L * 0.11, d + 0.3, e * w * 0.325), P(-L * 0.06, d + 0.3, e * w * 0.34)]; m.poly(e > 0 ? q : q.reverse(), '#5f7078'); }
    const mast = L * 1.2; m.rod(P(L * 0.13, d, 0), P(L * 0.12, mast, 0), 0.065, 0.04, SPAR, 6); m.rod(P(L * 0.12, 1.75, 0), P(-L * 0.36, 1.7, 0), 0.05, 0.05, SPAR, 5); m.rod(P(L * 0.1, 1.88, 0), P(-L * 0.34, 1.82, 0), 0.14, 0.1, cover, 7);
    for (const [l, s] of [[L / 2, 0], [-L * 0.49, 0], [L * 0.1, w * 0.46], [L * 0.1, -w * 0.46]]) m.rod(P(l, d, s), P(L * 0.12, mast - 0.1, 0), 0.016, 0.016, '#b9bcbb', 3, M.WIRE);
    const [bx, , bz] = P(L * 0.72, 0, 0); m.blob([bx, SEA + 0.1, bz], [0.3, 0.26, 0.3], '#e08a4a', 1, 0, 9);
    yield;
  }
}

export const SHORE: Part = {
  decks: [
    slope(DOWN, -19.96, -20.52), slope(UP, -19.6, -20.3),
    { level: 1, p: YARD, line: [[238, -190, -18.97], [258, -188, -18.97]] },
    { level: 1, p: SAND, line: [TOP, FOOT] },
  ],
  patches: [
    { k: 'gravel', p: [[222, -219], [231.4, -212.6], [230.95, -208.4], [230.6, -205], [233.4, -203.6], [235, -196.6], [245.8, -191.8], [253.6, -189.6], [258.2, -186.8], [264, -186.2], [276, -184.8], [276, -192], [222, -230]] },
    { k: 'pave', p: [[238, -195.6], [245.8, -191.95], [253.5, -189.85], [257.8, -187.2], [257.8, -183], [238, -183]] },
  ],
  trees: [[235, -201.6, 4.6, 'fig', 234.2, -200.8], [239.4, -199.4, 3.4, 'leafy', 238.2, -198.6]],
  grounds: [{ at: 'The little beach', p: [[231, -209], [233, -205], [236, -196.4], [245.8, -192], [258, -187.4], [264, -188.6], [275, -188], [275, -192], [246, -210], [229, -222], [232.4, -212.6]] }],
  marks: ([[234.5, -208], [240, -205.5], [246, -203.5], [252, -199], [257, -193]] as P2[]).map(([x, z]) => ({ x, z, at: 'The little beach' })),
  *build(b) {
    yield* beach(b);
    yield* wharf(b);
    slip(b); yield;
    yield* boats(b);
  },
};
