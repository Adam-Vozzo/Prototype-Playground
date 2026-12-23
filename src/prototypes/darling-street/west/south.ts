import { ground } from '../land';
import { arched, bays, chimney, gable, glass, hip, lean, plate, railing, sash, turn, voussoirs, type RoofSpec } from '../kit';
import { Frame, hex, mixHex, type Mesher, type V3 } from '../mesher';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';

const MAROON = '#5e2b32', BLACK = '#2b2c31', STONE = '#d6c5b3', PALE = '#ece8dd';
const GREEN = ['#7f9c5c', '#93ab62', '#6c8a55'];

/** The frame of a wall between two points on the ground, left to right as seen from outside. */
const wall = (a: P2, b: P2, y: number) => Frame.wall(a[0], a[1], b[0], b[1], y);
const long = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** Bare walls round a plan, from below ground to `top`. */
function shell(m: Mesher, p: P2[], y: number, top: number, c: string, kind: number, lo = -3) {
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; m.box(wall(a, b, y), 0, lo, -0.02, long(a, b), top, 0, c, kind, 'btdlr'); });
}
/** A flat lid over a plan with no dents in it. */
const lid = (m: Mesher, p: P2[], y: number, c: string, kind: number = M.RENDER) => m.poly(p.map(([x, z]): V3 => [x, y, z]), c, kind, undefined, [0, 1, 0]);
/** How far the ground stands above a floor, just outside a wall. */
const rise = (f: Frame, x: number) => { const p = f.at(x, 0, 0.5); return ground(p[0], p[2]) - f.oy; };
/** A side-hung or sliding window: a pale frame round two sheets of glass. */
function slider(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, c = '#e8ecee') {
  m.box(f, x - w / 2 - 0.06, y - 0.06, 0, x + w / 2 + 0.06, y + h + 0.06, 0.05, c, M.PLAIN, 'b');
  for (const e of [-1, 0]) glass(m, f, x + (e * w) / 2 + 0.03, y, x + ((e + 1) * w) / 2 - 0.03, y + h, 0.065);
  m.box(f, x - w / 2 - 0.12, y - 0.16, 0, x + w / 2 + 0.12, y - 0.06, 0.13, c, M.PLAIN, 'b');
}
/** Turned balusters between a plinth and a coping. */
function balustrade(m: Mesher, f: Frame, x0: number, x1: number, y: number, h: number, z: number, c: string) {
  m.box(f, x0, y, z - 0.24, x1, y + 0.12, z, c, M.RENDER);
  m.box(f, x0, y + h - 0.14, z - 0.28, x1, y + h, z + 0.05, c, M.RENDER);
  const n = Math.max(2, Math.round((x1 - x0) / 0.3));
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; m.rod(f.at(x, y + 0.12, z - 0.12), f.at(x, y + h - 0.14, z - 0.12), 0.085, 0.06, c, 5); }
}
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const bars = (m: Mesher, f: Frame, x: number, y: number, w: number, h: number, c: string) =>
  m.poly([f.at(x - w / 2, y, 0.16), f.at(x + w / 2, y, 0.16), f.at(x + w / 2, y + h, 0.16), f.at(x - w / 2, y + h, 0.16)], c, M.BARS, [0, 0, w, 0, w, 1, 0, 1]);

// ── The London Hotel ────────────────────────────────────────────────────────
/** 1870: two storeys of sandstone on the corner of Jane Street, under a white parapet with its name on it three times. */
function hotel({ chunks, signs, solids, leaves, rand }: Brush) {
  const m = chunks.at(-133, -4), y = ground(-140.4, -8.4) + 0.08, white = '#efece4';
  const A: P2 = [-125.6, -8], B: P2 = [-137.7, -8], C: P2 = [-139.4, -6.3], D: P2 = [-139.4, 2.6], E: P2 = [-125.6, 2.6];
  const front = wall(A, B, y), nose = wall(B, C, y), side = wall(C, D, y), W = 12.1, N = long(B, C), S = 8.9;
  const CORNICE = 6.5, TOP = 7.75;
  shell(m, [A, B, C, D, E], y, CORNICE, STONE, M.STONE);
  // The eastern half of the front upstairs is rougher, older work.
  m.box(front, 0, 3.4, 0, 7.2, CORNICE, 0.02, '#c9b6a2', M.BRICK, 'bdt');
  lid(m, [A, B, C, D, E], y + CORNICE + 0.25, '#aeb3b6', M.IRON);
  hip(m, wall([-126.2, -7.2], [-138.4, -7.2], y), 12.2, 9.2, CORNICE + 0.28, 0.24, { c: '#aeb5ba', kind: M.IRON, trim: '#c9ccc8', wall: white, wallKind: M.RENDER, over: 0, side: 0 });

  // Dentils, cornice and parapet.
  for (const [f, w] of [[front, W], [nose, N], [side, S]] as const) {
    const n = Math.round(w / 0.52);
    for (let i = 0; i < n; i++) { const x = (w * (i + 0.5)) / n; m.box(f, x - 0.13, CORNICE - 0.36, 0, x + 0.13, CORNICE - 0.06, 0.32, '#e4e0d4', M.PLAIN, 'bt'); }
    m.box(f, -0.1, CORNICE - 0.62, 0, w + 0.1, CORNICE - 0.42, 0.1, white, M.PLAIN, 'b');
    m.box(f, -0.16, CORNICE - 0.06, -0.3, w + 0.16, CORNICE + 0.12, 0.42, white, M.PLAIN);
    m.box(f, -0.18, CORNICE + 0.12, -0.3, w + 0.18, CORNICE + 0.22, 0.48, MAROON, M.PLAIN);
    m.box(f, -0.04, CORNICE + 0.2, -0.26, w + 0.04, TOP, 0.04, white, M.RENDER, 'd');
    m.box(f, -0.1, TOP, -0.32, w + 0.1, TOP + 0.13, 0.12, MAROON, M.PLAIN);
  }
  // The crests: a square shoulder, an arch in maroon, three teeth under it.
  const crown = (f: Frame, x: number, w: number, tall: number, name: boolean) => {
    const H = w / 2, r = H * 0.72, q = CORNICE + 0.2, up = TOP - q + tall;
    const p: P2[] = [[0, 0], [H, 0], [H, up], ...arc(0, up, r, r * 0.82, 0, 180, 10), [-H, up], [-H, 0]], P = p.map(([a, b]): P2 => [x + a, q + b]);
    plate(m, f, P, -0.34, 0.12, white, M.RENDER);
    for (let i = 2; i < P.length - 2; i++) m.rod(f.at(P[i][0], P[i][1], -0.08), f.at(P[i + 1][0], P[i + 1][1], -0.08), 0.1, 0.1, MAROON, 5);
    for (const e of [-0.42, 0, 0.42]) m.box(f, x + e * r - 0.05, q + up + r * (e ? 0.02 : -0.1), 0.12, x + e * r + 0.05, q + up + r * (e ? 0.62 : 0.74), 0.17, MAROON, M.PLAIN, 'b');
    if (!name) return;
    signs.add(f, x, q + up - 0.62, 0.14, w - 0.06, 0.56, 'LONDON', white, '#403c40');
    signs.add(f, x, q + up - 1.18, 0.14, w - 0.06, 0.56, 'HOTEL', white, '#403c40');
  };
  crown(front, 0.55, 0.95, 0.35, false); crown(front, 6.2, 2.2, 0.75, true); crown(nose, N / 2, 2.2, 1.15, true); crown(side, 5.2, 2.2, 0.75, true);
  m.rod(nose.at(N / 2, TOP + 1.6, -0.2), nose.at(N / 2, TOP + 5, -0.2), 0.04, 0.025, '#f1f0ea', 6);

  // Upstairs: tall sashes behind maroon bars.
  const barred = (f: Frame, x: number, q: number, w = 0.9, h = 1.65) => { sash(m, f, x, q, w, h, 0, MAROON, { sill: '#d9c4a4' }); bars(m, f, x, q - 0.04, w + 0.14, h + 0.1, MAROON); };
  for (const x of [1.3, 2.9, 5.1, 7.1, 10.1]) barred(front, x, 4.15);
  for (const x of [1.5, 4.3, 6.3, 8.1]) barred(side, x, 4.15);
  for (const [f, x] of [[front, 3.9], [side, 8.75]] as const) { m.rod(f.at(x, -1, 0.1), f.at(x, 5.3, 0.1), 0.05, 0.05, MAROON, 6); m.box(f, x - 0.14, 5.3, 0, x + 0.14, 5.75, 0.24, MAROON, M.PLAIN, 'b'); }

  // Street level. Doors and dark openings on to the terrace, then the corner, then down Jane Street.
  const gap = (f: Frame, x: number, w: number, h: number, q = 0) => { m.box(f, x - w / 2 - 0.12, q, 0, x + w / 2 + 0.12, q + h + 0.14, 0.05, '#3a3033', M.PLAIN, 'bd'); for (const e of [-1, 0]) glass(m, f, x + (e * w) / 2 + 0.04, q + 0.12, x + ((e + 1) * w) / 2 - 0.04, q + h, 0.065, M.SHOP); };
  gap(front, 2.2, 1.7, 2.5, 0.3); gap(front, 5, 1.7, 2.7); gap(front, 7.6, 1.5, 2.5, 0.3); gap(front, 10.3, 1.7, 2.9);
  m.blob(front.at(10.3, 2.75, 0.55), [0.11, 0.15, 0.11], '#ffd27a', 2, 0, 6);
  m.box(front, 11.5, 0.9, 0, 11.95, 2.2, 0.06, '#8f8b7d', M.PLAIN, 'b');
  m.box(nose, N / 2 - 0.78, -0.3, 0, N / 2 + 0.78, 3.05, 0.06, '#33282b', M.PLAIN, 'bd');
  glass(m, nose, N / 2 - 0.62, 1.35, N / 2 + 0.62, 2.45, 0.075, M.SHOP); glass(m, nose, N / 2 - 0.62, 2.55, N / 2 + 0.62, 2.95, 0.075);
  m.box(nose, N / 2 - 0.64, -0.05, 0.05, N / 2 + 0.64, 1.15, 0.09, '#8b3a44', M.PLAIN, 'b');
  for (const e of [-0.64, -0.2, 0.2, 0.6]) m.box(nose, N / 2 + e, -0.05, 0.08, N / 2 + e + 0.05, 1.15, 0.12, MAROON, M.PLAIN, 'b');
  for (const q of [0.3, 0.75]) m.box(nose, N / 2 - 0.64, q, 0.08, N / 2 + 0.64, q + 0.05, 0.12, MAROON, M.PLAIN, 'b');
  {
    const q = Math.max(0, rise(side, 1.6));
    m.box(side, 0.85, q - 0.4, 0, 2.35, q + 2.85, 0.06, '#3a3033', M.PLAIN, 'bd');
    for (const e of [0, 1]) { m.box(side, 0.95 + e * 0.67, q, 0.05, 1.58 + e * 0.67, q + 2.1, 0.11, '#94603a', M.PLAIN, 'b'); m.box(side, 1.04 + e * 0.67, q + 0.2, 0.1, 1.49 + e * 0.67, q + 0.85, 0.13, '#734828', M.PLAIN, 'b'); glass(m, side, 1.04 + e * 0.67, q + 1.05, 1.49 + e * 0.67, q + 1.95, 0.125); }
    glass(m, side, 0.95, q + 2.2, 2.25, q + 2.7, 0.075);
    barred(side, 3.9, 1.35, 0.75, 1.7);
    m.box(side, 5.3, 1.15, 0, 7.7, 3.05, 0.06, '#33282b', M.PLAIN, 'b');
    for (let k = 0; k < 3; k++) glass(m, side, 5.4 + k * 0.76, 1.25, 6.08 + k * 0.76, 2.95, 0.075, M.SHOP);
    m.box(side, 5.3, 0.75, 0, 7.7, 1.15, 0.1, '#7d343d', M.PLAIN, 'b');
  }
  for (const [f, x] of [[front, 11.1], [nose, 0.25], [side, 3], [side, 0.35]] as const) { m.rod(f.at(x, 2.55, 0.02), f.at(x, 2.6, 0.28), 0.02, 0.02, BLACK, 4); m.rod(f.at(x, 2.38, 0.28), f.at(x, 2.6, 0.28), 0.13, 0.04, '#d9d6cc', 7); }

  // The awning: iron on brackets, carried round the corner in a curve, with a white fascia.
  const inner: P2[] = [], outer: P2[] = [], put = (i: P2, o: P2) => { inner.push(i); outer.push(o); };
  for (let k = 0; k <= 5; k++) { const x = -125.9 - (11.8 * k) / 5; put([x, -8], [x, -13]); }
  for (let k = 1; k <= 8; k++) { const a = (k / 8) * (Math.PI / 2), t = k / 8; put([B[0] + (C[0] - B[0]) * t, B[1] + (C[1] - B[1]) * t], [-137.7 - Math.sin(a) * 3.8, -9.2 - Math.cos(a) * 3.8]); }
  for (let k = 1; k <= 4; k++) { const z = -6.3 + (11.5 * k) / 4; put([-139.4, z], [-141.5, z]); }
  const roof = 3.95, eave = 3.42, V = ([x, z]: P2, h: number): V3 => [x, y + h, z];
  for (let k = 0; k + 1 < outer.length; k++) {
    m.poly([V(outer[k], eave), V(outer[k + 1], eave), V(inner[k + 1], roof), V(inner[k], roof)], '#c9cdcb', M.IRON);
    m.poly([V(outer[k + 1], eave - 0.05), V(outer[k], eave - 0.05), V(inner[k], roof - 0.08), V(inner[k + 1], roof - 0.08)], '#7d7472', M.BOARD);
    const g = wall(outer[k], outer[k + 1], y), l = long(outer[k], outer[k + 1]);
    m.box(g, -0.01, eave - 0.42, -0.05, l + 0.01, eave + 0.06, 0.03, white, M.PLAIN);
    m.box(g, -0.02, eave + 0.06, -0.12, l + 0.02, eave + 0.15, 0.08, MAROON, M.PLAIN);
    // a strut from the wall, and the stay that holds the edge up
    const p = inner[k], o = outer[k], mid: P2 = [p[0] + (o[0] - p[0]) * 0.62, p[1] + (o[1] - p[1]) * 0.62];
    if (k < 5 || k === 6 || k === 9 || k > 12) {
      m.rod(V(p, 2.35), V(mid, eave - 0.02), 0.05, 0.05, '#4a3035', 5); m.rod(V(p, eave - 0.06), V(o, eave - 0.12), 0.05, 0.05, '#4a3035', 5);
      if (k !== 4) m.rod(V(p, 5.55), V(mid, 3.6), 0.02, 0.02, '#6b5a5a', 4);
    }
  }
  // Its name, a word at a time, follows the curve round the corner.
  for (const [word, deg, w] of [['THE', 21, 0.9], ['LONDON', 40.5, 1.55], ['HOTEL', 63, 1.3]] as [string, number, number][]) {
    const a = (deg * Math.PI) / 180, g = new Frame(-137.7 - Math.sin(a) * 3.8, y, -9.2 - Math.cos(a) * 3.8, -Math.cos(a), Math.sin(a));
    signs.add(g, 0, eave - 0.4, 0.06, w, 0.44, word, white, '#8b3a44');
  }
  { // the round board that hangs from the edge
    const o = front.at(5, 2.55, 4.75), ring = (r: number, z: number, s: number): V3[] => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return [o[0] + z * s, o[1] + Math.sin(a) * r, o[2] + Math.cos(a) * r * s]; });
    for (const s of [1, -1]) { m.poly(ring(0.52, 0.06, s).reverse(), '#a33a3c', M.PLAIN, undefined, [s, 0, 0]); m.poly(ring(0.4, 0.075, s).reverse(), '#e2cf9f', M.PLAIN, undefined, [s, 0, 0]); m.poly(ring(0.2, 0.09, s).reverse(), '#b98d57', M.PLAIN, undefined, [s, 0, 0]); }
    m.rod([o[0], o[1] + 0.5, o[2]], [o[0], y + eave, o[2]], 0.02, 0.02, BLACK, 4);
  }

  // The terrace on the Darling Street side: a rendered wall, and a barrier of maroon lace.
  const T0: P2 = [-125.7, -11.2], T1: P2 = [-135.4, -11.2], lipF = wall(T0, T1, y), tw = 9.7, foot = Math.min(ground(-126, -11.6), ground(-135, -11.6)) - y - 0.4;
  m.box(lipF, 0, foot, -3.2, tw, 0.02, 0, '#cbc9c4', M.RENDER, 'btd'); m.box(lipF, 0, -0.05, -3.2, tw, 0.03, 0, '#9d6a54', M.TILE, 'fbd');
  m.box(lipF, -0.02, 0, -0.16, tw + 0.02, 0.14, 0.03, '#dad8d2', M.RENDER, 'd');
  m.box(lipF, tw - 0.35, foot, -0.7, tw + 0.04, 0.45, 0.04, '#d6d3cc', M.RENDER, 'd');
  const n = 7;
  for (let k = 0; k < n; k++) {
    const x0 = (tw * k) / n, x1 = (tw * (k + 1)) / n;
    railing(m, lipF.at(x0 + 0.05, 0.16, -0.06), lipF.at(x1 - 0.05, 0.16, -0.06), 0.88, '#6b343c', M.LACE, MAROON);
    m.box(lipF, x0, 0.12, -0.1, x0 + 0.08, 1.1, -0.02, MAROON, M.PLAIN, 'd');
  }
  railing(m, lipF.at(tw, 0.16, -0.1), lipF.at(tw, 0.16, -1.6), 0.88, '#6b343c', M.LACE, MAROON);
  m.box(lipF, -0.15, foot, -3.2, 0.05, 2.9, -0.2, '#d8d6cf', M.RENDER, 'd'); // the neighbour's flank
  for (const x of [1.6, 3.9, 6.2, 8.3]) {
    m.rod(lipF.at(x, 0.03, -1.4), lipF.at(x, 0.98, -1.4), 0.05, 0.05, BLACK, 6); m.box(lipF, x - 0.38, 0.98, -1.75, x + 0.38, 1.04, -1.05, '#8a5d3c', M.BOARD);
    for (const e of [-0.65, 0.65]) { m.rod(lipF.at(x + e, 0.03, -1.4), lipF.at(x + e, 0.7, -1.4), 0.16, 0.12, '#3b3436', 6); m.rod(lipF.at(x + e, 0.7, -1.4), lipF.at(x + e, 0.76, -1.4), 0.19, 0.19, '#8a5d3c', 8); }
  }
  leaves.clump(lipF.at(0.7, 1.1, -2.2), [0.5, 0.75, 0.5], 22, 0.42, ['#5f7a4c', '#74874f'].map(hex), rand, 0.8);

  // Behind: the long lower wing under slate, down the slope of Jane Street.
  const w0: P2 = [-139.3, 2.6], w1: P2 = [-139.3, 17.4], back = wall(w0, w1, y), L = 14.8, EAVE = 6.15;
  const k = chunks.at(-135, 10), slate: RoofSpec = { c: '#76857b', kind: M.SLATE, trim: '#d8d4c8', wall: '#cfbda6', wallKind: M.STONE, over: 0.3, side: 0.05 };
  k.box(back, 0, -1, -8.8, L, EAVE, 0, '#cfbda6', M.STONE, 'td');
  gable(k, back, L, 8.8, EAVE, 0.5, slate);
  chimney(k, back, 0.5, -4.4, 6, 9.6, PALE, M.RENDER); chimney(k, back, L - 0.6, -4.4, 6, 9.4, '#bfa98d', M.STONE);
  for (let i = 0; i < 7; i++) sash(k, back, 1.2 + i * 2.06, 4.1, 0.78, 1.5, 0, '#4d3438', { sill: '#d9c4a4' });
  for (const [x, w, isDoor] of [[1.6, 1.5, 0], [4.2, 1.1, 1], [6.6, 0.8, 0], [9, 0.8, 0]]) {
    const q = Math.max(0, rise(back, x)), h = Math.min(isDoor ? 2.2 : 1.5, 3.75 - q - (isDoor ? 0 : 0.6));
    if (h < 0.8) continue;
    if (isDoor) k.box(back, x - w / 2, q - 0.4, 0, x + w / 2, q + h, 0.07, '#5d3338', M.BOARD, 'bd');
    else { sash(k, back, x, q + 0.6, w, h, 0, MAROON, { sill: '#d9c4a4', panes: w > 1 ? 2 : 1 }); bars(k, back, x, q + 0.55, w + 0.12, h + 0.12, MAROON); }
  }
  k.box(back, 0, 3.55, 0, L, 3.65, 0.05, '#b89f82', M.PLAIN, 'b');

  solids.push({ p: [A, B, C, w1, [-130.5, 17.4], [-130.5, 2.6], E], top: y + 7.5 }, { p: [[-125.7, -8], T0, T1, [-135.4, -8]], top: y + 1 });
}

// ── Jane Street's closed end ────────────────────────────────────────────────
/** Picnic tables and market umbrellas where the cars used to turn, hedged with planters in ribbed drums. */
function beerGarden({ chunks, leaves, rand, solids, discs }: Brush) {
  const at = (x: number, z: number) => chunks.at(x, z);
  const table = (x: number, z: number, a: number) => {
    const y = ground(x, z), m = at(x, z), f = new Frame(x, y, z, Math.cos(a), Math.sin(a)), c = '#c39a6b', d = '#a77d50';
    for (let k = 0; k < 4; k++) m.box(f, -0.9, 0.72, -0.4 + k * 0.205, 0.9, 0.77, -0.21 + k * 0.205, k % 2 ? c : '#cda678', M.BOARD);
    for (const s of [-0.75, 0.75]) m.box(f, -0.9, 0.42, s - 0.13, 0.9, 0.47, s + 0.13, c, M.BOARD);
    for (const e of [-0.62, 0.62]) { for (const s of [-1, 1]) m.rod(f.at(e, 0, s * 0.66), f.at(e, 0.74, s * 0.2), 0.045, 0.045, d, 4); m.box(f, e - 0.04, 0.36, -0.85, e + 0.04, 0.43, 0.85, d, M.PLAIN); }
    const P = (u: number, v: number): P2 => { const p = f.at(u, 0, v); return [p[0], p[2]]; };
    solids.push({ p: [P(-0.9, -0.85), P(0.9, -0.85), P(0.9, 0.85), P(-0.9, 0.85)], top: y + 0.8 });
  };
  const umbrella = (x: number, z: number, r: number, turnBy: number) => {
    const y = ground(x, z), m = at(x, z), ring = (q: number, h: number) => Array.from({ length: 8 }, (_, i): V3 => { const a = turnBy + (i / 8) * Math.PI * 2; return [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q]; });
    m.rod([x, y, z], [x, y + 2.95, z], 0.03, 0.03, '#3c3c40', 6);
    const lo = ring(r, 2.2), mid = ring(r * 0.5, 2.62), hem = ring(r, 2.04), tip: V3 = [x, y + 2.95, z];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      m.poly([lo[j], lo[i], mid[i], mid[j]], i % 2 ? '#303238' : '#373940'); m.poly([mid[j], mid[i], tip], i % 2 ? '#34363c' : '#3c3e45');
      m.poly([hem[j], hem[i], lo[i], lo[j]], '#26272c');
    }
  };
  for (const [x, z, a, r] of [[-142.7, -6.3, 1.45, 1.55], [-145.5, -6.1, 1.6, 1.6], [-148.3, -6.3, 1.7, 1.55], [-145.8, -3.4, 0.1, 1.45]]) { table(x, z, a); umbrella(x, z, r, a); }
  const drum = (x: number, z: number, tall: number) => {
    const y = ground(x, z), m = at(x, z);
    m.rod([x, y - 0.1, z], [x, y + 0.95, z], 0.33, 0.33, '#565a5e', 12);
    for (const h of [0.04, 0.3, 0.58, 0.88]) m.rod([x, y + h, z], [x, y + h + 0.06, z], 0.36, 0.36, '#6c7074', 12);
    m.blob([x, y + 1.2, z], [0.44, 0.34, 0.44], '#6c8a55', Math.round(x * 7), 0.25, 7);
    leaves.clump([x, y + 1.25, z], [0.62, 0.48, 0.62], 40, 0.34, ['#8fae5b', '#a4bd66', '#7b9c55', '#b7c874'].map(hex), rand, 0.6);
    if (tall) { m.rod([x, y + 1, z], [x + 0.06, y + 2, z], 0.025, 0.015, '#8a7560', 4); leaves.clump([x, y + 1.95, z], [0.45, 0.6, 0.45], 16, 0.24, ['#8d7a6a', '#7f9c5c', '#a06a58'].map(hex), rand, 0.9); }
    discs.push([x, z, 0.38]);
  };
  for (const [x, z, t] of [[-144.1, -7.7, 1], [-146.9, -7.7, 1], [-149.7, -7.2, 0], [-149.8, -4.6, 0], [-142.2, -3.9, 1], [-148, -3.2, 0]]) drum(x, z, t);
  // Strings of lights, from posts by the old wall across to the pub.
  const posts: P2[] = [[-150.6, -8.2], [-150.6, -3.4]];
  for (const [x, z] of posts) { const y = ground(x, z); at(x, z).rod([x, y, z], [x, y + 3.5, z], 0.05, 0.05, BLACK, 6); discs.push([x, z, 0.1]); }
  for (const [p, q] of [[posts[0], [-141.6, -8.4]], [posts[1], [-141.6, -2.2]], [posts[0], posts[1]]] as [P2, P2][]) {
    const y0 = ground(...p) + 3.42, y1 = q === posts[1] ? ground(...q) + 3.42 : ground(-140.4, -8.4) + 3.3, n = 12;
    let was: V3 = [p[0], y0, p[1]];
    for (let k = 1; k <= n; k++) {
      const t = k / n, v: V3 = [p[0] + (q[0] - p[0]) * t, y0 + (y1 - y0) * t - 1.6 * t * (1 - t), p[1] + (q[1] - p[1]) * t], m = at(v[0], v[2]);
      m.rod(was, v, 0.012, 0.012, BLACK, 3);
      if (k < n) m.blob([v[0], v[1] - 0.07, v[2]], [0.05, 0.07, 0.05], '#ffe3a0', 1, 0, 5);
      was = v;
    }
  }
}

// ── 236: the old stone store across Jane Street ─────────────────────────────
function store({ chunks, solids }: Brush) {
  const m = chunks.at(-156, -4), y = ground(-157.6, -8.6) + 0.1, wood = '#4b3230', white = '#e9e4d8', dark = '#3d4347';
  const A: P2 = [-151.2, -7.8], B: P2 = [-161, -7.8], C: P2 = [-161, 16.2], D: P2 = [-151.2, 16.2], W = 9.8, L = 24, TOP = 6.75;
  const f = wall(A, B, y), jane = wall(D, A, y);
  shell(m, [A, B, C, D], y, TOP, '#d5c3ab', M.STONE);
  hip(m, turn(f, W), L, W, TOP + 0.05, 0.64, { c: '#b3bcc1', kind: M.IRON, trim: wood, wall: STONE, wallKind: M.STONE, over: 0.42, side: 0 });
  // Bracketed eaves all down Jane Street, and a string course that runs level while the hill climbs.
  for (let x = 0.4; x < L - 0.3; x += 0.62) m.box(jane, x, TOP - 0.28, 0, x + 0.16, TOP - 0.06, 0.4, '#e2dccd', M.PLAIN, 'bt');
  m.box(jane, 0, TOP - 0.42, 0, L, TOP - 0.28, 0.08, wood, M.PLAIN, 'b');
  m.box(jane, 0, 3.55, 0, L, 3.63, 0.05, '#b79f84', M.PLAIN, 'b');
  for (const x of [2.4, 6.6, 10.8, 15, 20.6]) sash(m, jane, x, 4.15, 0.85, 1.6, 0, wood, { panes: 2, sill: '#dccbb0' });
  for (const [x, h, isDoor] of [[17.2, 2.3, 0], [15, 2.6, 1], [12.4, 1.8, 0], [9.6, 1.6, 0], [6.4, 1.4, 0]]) {
    const q = Math.max(0.1, rise(jane, x)), t = Math.min(h, 3.45 - q - (isDoor ? 0 : 0.5));
    if (t < 0.7) continue;
    if (isDoor) m.box(jane, x - 0.5, q - 0.4, 0, x + 0.5, q + t, 0.05, '#4a3c3a', M.BOARD, 'bd'); else sash(m, jane, x, q + 0.5, 0.8, t, 0, wood, { panes: 2, sill: '#dccbb0' });
  }
  for (const x of [L - 0.35, 12.6]) m.rod(jane.at(x, -1.5, 0.1), jane.at(x, TOP - 0.3, 0.1), 0.055, 0.055, '#a9bac6', 6);
  m.box(jane, L - 0.55, TOP - 0.5, 0, L - 0.15, TOP - 0.05, 0.3, '#b9c7d0', M.PLAIN, 'b');

  // The front: cornice, balustrades, and a scrolled pediment with a date panel.
  m.box(f, -0.3, TOP - 0.08, -0.3, W + 0.1, TOP + 0.1, 0.42, wood, M.PLAIN); m.box(f, -0.2, TOP - 0.3, 0, W + 0.05, TOP - 0.08, 0.2, wood, M.PLAIN, 'b');
  const P = TOP + 0.1;
  for (const [a, b] of [[0, 0.45], [2.45, 2.95], [6.85, 7.35], [9.35, 9.8]]) { m.box(f, a, P, -0.34, b, P + 1.05, 0.08, white, M.RENDER, 'd'); m.box(f, a - 0.06, P + 1.05, -0.4, b + 0.06, P + 1.17, 0.14, white, M.RENDER); }
  balustrade(m, f, 0.45, 2.45, P, 0.98, 0.02, white); balustrade(m, f, 7.35, 9.35, P, 0.98, 0.02, white);
  const half: P2[] = [[1.9, 0], [1.9, 0.35], ...arc(1.9, 1.3, 0.95, 0.95, -90, -180, 6), [0.95, 1.75]];
  const ped: P2[] = [[0, 0], ...half, ...half.map(([a, b]): P2 => [-a, b]).reverse()].map(([a, b]) => [4.9 + a, P + b] as P2);
  plate(m, f, ped, -0.28, 0.02, white, M.RENDER);
  for (let i = 2; i < ped.length - 2; i++) m.rod(f.at(ped[i][0], ped[i][1], 0), f.at(ped[i + 1][0], ped[i + 1][1], 0), 0.08, 0.08, '#d6cfc0', 5);
  m.box(f, 4.9 - 0.72, P + 0.5, 0.02, 4.9 + 0.72, P + 1.4, 0.07, '#f5f2ea', M.RENDER, 'b');
  m.box(f, 4.9 - 1.15, P + 1.75, -0.36, 4.9 + 1.15, P + 1.88, 0.16, wood, M.PLAIN);
  plate(m, f, [[4.9, P + 1.88], [6.05, P + 1.88], [4.9, P + 2.5], [3.75, P + 1.88]], -0.3, 0.1, '#8d6f66', M.RENDER);
  for (const s of [-1, 1]) m.rod(f.at(4.9 + s * 1.2, P + 1.88, 0), f.at(4.9, P + 2.54, 0), 0.09, 0.09, wood, 5);
  for (const x of [3.3, 6.6]) sash(m, f, x, 4.35, 0.92, 1.8, 0, wood, { panes: 2, sill: '#dccbb0' });

  // Shopfront: two sheets of glass either side of a recessed door, between cream iron columns.
  m.box(f, 0.9, 0.55, 0, 9, 3.05, 0.03, '#23272b', M.PLAIN, 'b'); m.box(f, 0.7, 2.95, 0, 9.2, 3.35, 0.14, dark, M.PLAIN, 'b');
  m.box(f, 0.9, -1.6, 0, 9, 0.02, 0.05, '#cdb99f', M.STONE, 'b');
  for (const [a, b] of [[1, 3.7], [6.5, 8.9]]) { m.box(f, a, 0.02, 0, b, 0.6, 0.1, '#cdb99f', M.STONE, 'b'); m.box(f, a, 0.55, 0.03, b, 0.68, 0.14, dark, M.PLAIN, 'b'); const c = (a + b) / 2; for (const [p, q] of [[a + 0.05, c - 0.04], [c + 0.04, b - 0.05]]) { glass(m, f, p, 0.7, q, 1.95, 0.06, M.SHOP); glass(m, f, p, 2.03, q, 2.92, 0.06); } }
  for (const x of [3.95, 6.25]) m.rod(f.at(x, 0.02, 0.16), f.at(x, 2.95, 0.16), 0.1, 0.09, '#dcc88f', 8);
  for (const e of [0, 1]) { m.box(f, 4.3 + e * 0.6, 0.02, 0.02, 4.86 + e * 0.6, 2.3, 0.07, '#4f5a63', M.PLAIN, 'b'); glass(m, f, 4.38 + e * 0.6, 1.05, 4.78 + e * 0.6, 2.15, 0.08); }
  m.box(f, 3.8, -1.4, 0, 6.4, 0.02, 0.3, '#a8655c', M.RENDER, 'bd'); m.box(f, 3.6, -1.4, 0, 6.6, -0.16, 0.62, '#cdb99f', M.STONE, 'bd'); m.box(f, 3.4, -1.4, 0, 6.8, -0.34, 0.94, '#cdb99f', M.STONE, 'bd');

  // The white bay with the arched passage, and the iron gates that close the gap to 238.
  const w0: P2 = [-161, -7.75], w1: P2 = [-163.4, -7.75], g = wall(w0, w1, y), k = chunks.at(-162, -2);
  shell(k, [w0, w1, [-163.4, 5.4], [-161, 5.4]], y, 6.2, '#efece8', M.RENDER); lid(k, [w0, w1, [-163.4, 5.4], [-161, 5.4]], y + 6.15, '#b9bfc0', M.IRON);
  k.box(g, -0.05, 6.1, -0.3, 2.5, 6.4, 0.24, wood, M.PLAIN); sash(k, g, 1.2, 4, 0.8, 1.6, 0, wood, { panes: 2 });
  arched(k, g, 1.2, 0.05, 1.35, 2.75, 0.01, '#d9d2c2', { edge: 0.14, door: '#4d4a48' });
  const G = wall([-163.4, -7.9], [-167, -7.9], ground(-165, -8.4));
  for (const x of [0.05, 1.75, 1.85, 3.55]) k.box(G, x - 0.04, -0.4, -0.04, x + 0.04, 2.5, 0.04, BLACK, M.PLAIN);
  railing(k, G.at(0, 0.05, 0), G.at(3.6, 0.05, 0), 1.2, BLACK, M.BARS); railing(k, G.at(0, 1.25, 0), G.at(3.6, 1.25, 0), 1.15, BLACK, M.LACE);

  // The awning, purple-brown, right across both.
  const n = 8, wide = 12.4, d = 3.1, ay = 3.62;
  lean(m, f, -0.35, wide, ay + 0.28, d, 0.16, '#a9a3a6', '#7a5a68');
  m.box(f, -0.38, ay - 0.05, d - 0.05, wide + 0.02, ay + 0.3, d + 0.06, '#8a6877', M.PLAIN); m.box(f, -0.4, ay + 0.3, d - 0.12, wide + 0.04, ay + 0.36, d + 0.1, '#d9cfd4', M.PLAIN);
  m.box(f, -0.4, ay - 0.02, 0, -0.32, ay + 0.3, d, '#8a6877', M.PLAIN); m.box(f, wide - 0.05, ay - 0.02, 0.1, wide + 0.03, ay + 0.3, d, '#8a6877', M.PLAIN);
  for (let i = 0; i <= n; i++) {
    const x = 0.1 + ((wide - 0.6) * i) / n;
    m.rod(f.at(x, ay - 0.1, 0.05), f.at(x, ay, d - 0.05), 0.035, 0.035, '#4e3d42', 4); m.rod(f.at(x, ay - 0.45, 0.05), f.at(x, ay - 0.02, d * 0.75), 0.03, 0.03, '#4e3d42', 4);
    if (i % 2 === 1) m.rod(f.at(x, 5.4, 0.05), f.at(x, ay + 0.3, d - 0.3), 0.018, 0.018, '#8f8a88', 4);
  }
  solids.push({ p: [A, [-163.4, -7.75], [-163.4, 5.4], [-161, 5.4], C, D], top: y + 7.5 }, { p: [[-163.4, -8], [-167, -8], [-167, -7.7], [-163.4, -7.7]], top: y + 2.4 });
}

// ── 238: arches below, balustrade above ─────────────────────────────────────
function bank({ chunks, solids, leaves, rand }: Brush) {
  const m = chunks.at(-172, -3), A: P2 = [-167, -8], B: P2 = [-176.75, -8], C: P2 = [-176.75, 3], D: P2 = [-167, 3], W = 9.75;
  const y = Math.max(ground(-168, -8.6), ground(-176, -8.6)) + 0.05, f = wall(A, B, y), cream = '#e6dcc6', white = '#efebdf', TOP = 6.95;
  shell(m, [A, B, C, D], y, TOP, '#dac5ab', M.STONE); lid(m, [A, B, C, D], y + TOP + 0.2, '#cfc6b6');
  m.box(f, 0, -2, 0, W, 3.45, 0.05, cream, M.RENDER, 'b');
  for (let q = 0.45; q < 3.2; q += 0.42) m.box(f, 0, q, 0.045, W, q + 0.035, 0.055, '#c6b99f', M.PLAIN, 'btd');
  const n = 6, bay = W / n;
  for (let k = 0; k < n; k++) { const x = bay * (k + 0.5); arched(m, f, x, k === 1 ? 0.02 : 0.45, 0.98, k === 1 ? 2.75 : 2.32, 0.05, '#f0eadb', { bars: 2, edge: 0.08 }); voussoirs(m, f, x, 0.3, 1.14, 2.55, 0.125, '#f3ecdc', 0.2); }
  m.box(f, -0.06, 3.42, 0, W + 0.06, 3.66, 0.2, '#efe6d2', M.PLAIN, 'b');
  for (const t of [0.14, 0.35, 0.65, 0.86]) { sash(m, f, W * t, 4.1, 0.82, 2.05, 0, '#39302f', { panes: 2, sill: '#e3d6bb' }); m.box(f, W * t - 0.55, 3.98, 0, W * t + 0.55, 4.06, 0.14, '#e3d6bb', M.PLAIN, 'b'); }
  m.box(f, -0.06, TOP - 0.5, -0.2, W + 0.06, TOP - 0.12, 0.08, white, M.RENDER); m.box(f, -0.14, TOP - 0.12, -0.3, W + 0.14, TOP + 0.12, 0.4, white, M.PLAIN);
  const piers = [0, 3.1, 6.25, W - 0.4];
  for (const x of piers) { m.box(f, x, TOP + 0.12, -0.36, x + 0.4, TOP + 1.12, 0.06, white, M.RENDER, 'd'); m.box(f, x - 0.05, TOP + 1.12, -0.4, x + 0.45, TOP + 1.22, 0.1, white, M.PLAIN); }
  for (let i = 0; i < 3; i++) balustrade(m, f, piers[i] + 0.4, piers[i + 1], TOP + 0.12, 0.92, 0.02, white);
  for (const [p, q] of [[D, A], [B, C]] as [P2, P2][]) { const g = wall(p, q, y); m.box(g, 0, TOP, -0.25, 11, TOP + 0.95, 0.02, white, M.RENDER, 'd'); m.box(g, 0, TOP + 0.95, -0.3, 11, TOP + 1.05, 0.08, white, M.PLAIN); }
  const rear = wall(C, D, y);
  for (const x of [1.7, 4.9, 8.1]) for (const q of [Math.max(1, rise(rear, x) + 0.5), 4.2]) sash(m, rear, x, q, 0.95, 1.6, 0, '#39302f', { panes: 2, sill: '#e3d6bb' });
  // A dark glassy room on the roof, behind its garden.
  const u = wall([-168.4, -2.6], [-176, -2.6], y + TOP + 0.2);
  m.box(u, 0, 0, -5, 7.6, 2.5, 0, '#5a6166', M.RENDER, 'd'); m.box(u, -0.3, 2.5, -5.2, 7.9, 2.66, 0.9, '#474c50', M.PLAIN);
  for (let k = 0; k < 4; k++) glass(m, u, 0.3 + k * 1.8, 0.1, 1.9 + k * 1.8, 2.3, 0.02);
  for (const x of [1, 4.4, 7]) leaves.clump(f.at(x, TOP + 1.25, -1.2), [0.5, 0.5, 0.4], 14, 0.34, ['#8dab62', '#7c9a5a', '#a9bd86'].map(hex), rand, 0.6);
  solids.push({ p: [A, B, C, D], top: y + 8 });
}

// ── 240: white flats with grey ribs ─────────────────────────────────────────
function deco({ chunks, solids }: Brush) {
  const m = chunks.at(-180, -3), A: P2 = [-176.9, -7.6], B: P2 = [-184.3, -7.6], C: P2 = [-184.3, 4.4], D: P2 = [-176.9, 4.4], W = 7.4;
  const y = ground(-181, -8.2) + 0.06, f = wall(A, B, y), white = '#f0f1ef', rib = '#cfd1c2', TOP = 12.3, lev = (s: number) => 3.6 + (s - 1) * 2.9;
  shell(m, [A, B, C, D], y, TOP, white, M.RENDER); lid(m, [A, B, C, D], y + TOP, '#d3a184', M.TILE);
  const ribs = [0, 2.3, 4.65, W - 0.45];
  for (const x of ribs) m.box(f, x, 3.6, 0, x + 0.45, TOP + 0.75, 0.16, rib, M.RENDER, 'b');
  for (let i = 0; i < 3; i++) { const a = ribs[i] + 0.45, b = ribs[i + 1]; if (i === 1) { m.box(f, a, TOP - 0.3, -0.25, b, TOP + 0.75, 0.04, white, M.RENDER, 'd'); plate(m, f, [[(a + b) / 2, TOP + 0.75], ...arc((a + b) / 2, TOP + 0.75, 0.78, 0.7, 0, 180, 10)], -0.22, 0.05, white, M.RENDER); } else balustrade(m, f, a, b, TOP + 0.02, 0.75, 0.05, white); }
  for (let s = 1; s <= 3; s++) {
    const q = lev(s);
    for (const x of [1.38, 6]) { sash(m, f, x, q + 0.75, 0.85, 1.35, 0, '#e2e4e2', { sill: '#dfe1de' }); if (s > 1) m.box(f, x - 0.6, q - 0.12, 0, x + 0.6, q + 0.02, 0.06, rib, M.PLAIN, 'b'); }
    m.box(f, 2.95, q + 0.05, 0, 4.45, q + 2.35, 0.03, '#33383c', M.PLAIN, 'b'); for (const e of [0, 1]) glass(m, f, 3.02 + e * 0.7, q + 0.15, 3.66 + e * 0.7, q + 2.25, 0.04);
    railing(m, f.at(2.85, q + 0.02, 0.2), f.at(4.55, q + 0.02, 0.2), 0.95, '#2f3236', M.BARS);
  }
  bays(m, f, 0.4, W - 0.3, 0, 'Vf.', { trim: '#e2e4e2', door: '#33383c', dark: '#33383c' });
  const rear = wall(C, D, y);
  for (let s = 0; s < 4; s++) for (const x of [1.4, 3.7, 6]) if (rise(rear, x) < 0.7 + s * 2.9) slider(m, rear, x, 1.1 + s * 2.9, 1.2, 1.15, '#e2e4e2');
  // The rusted-steel canopy.
  m.box(f, -0.1, 3.05, 0, W + 0.1, 3.42, 1.5, '#8d4a35', M.IRON); 
  for (const x of [1, 3.6, 6.3]) m.rod(f.at(x, 4.7, 0.05), f.at(x, 3.42, 1.35), 0.015, 0.015, '#8f8a88', 4);
  solids.push({ p: [A, B, C, D], top: y + TOP });
}

// ── 242: the blue corner ────────────────────────────────────────────────────
function corner242({ chunks, solids, segs }: Brush) {
  const m = chunks.at(-192, -3), y = ground(-196, -8) + 0.06, blue = '#6f859c', deep = '#2f3338', white = '#eceeee';
  const A: P2 = [-184.4, -7.3], B: P2 = [-196, -6.8], C: P2 = [-199.3, -3.6], D: P2 = [-199.3, 0.3], E: P2 = [-184.4, 0.3];
  const f = wall(A, B, y), nose = wall(B, C, y), side = wall(C, D, y), W = long(A, B), N = long(B, C), S = 3.9, BLUE = 9.9, TOP = 12.4;
  shell(m, [A, B, C, D, E], y, BLUE, blue, M.RENDER);
  // Shops: charcoal below a thin steel canopy.
  for (const [g, w] of [[f, W], [nose, N], [side, S]] as const) m.box(g, 0, -3, 0, w, 3.35, 0.03, deep, M.RENDER, 'b');
  const pane = (g: Frame, x0: number, x1: number, c: string, lo = 0.55, hi = 2.55) => { m.box(g, x0 - 0.06, lo - 0.08, 0.03, x1 + 0.06, hi + 0.08, 0.07, c, M.PLAIN, 'b'); const n = Math.max(1, Math.round((x1 - x0) / 1.3)); for (let k = 0; k < n; k++) glass(m, g, x0 + ((x1 - x0) * k) / n + 0.03, lo, x0 + ((x1 - x0) * (k + 1)) / n - 0.03, hi, 0.085, M.SHOP); };
  const doorway = (g: Frame, x: number, c: string) => { m.box(g, x - 0.55, -0.1, 0.03, x + 0.55, 2.6, 0.07, c, M.PLAIN, 'bd'); glass(m, g, x - 0.42, 0.15, x + 0.42, 2.1, 0.085, M.SHOP); glass(m, g, x - 0.42, 2.18, x + 0.42, 2.5, 0.085); };
  pane(f, 0.5, 2.2, white, 0.4, 2.5); doorway(f, 2.95, white); pane(f, 4.7, 6.7, '#4a4f55'); doorway(f, 7.5, '#4a4f55'); pane(f, 9.4, 11.4, '#8a3350', 0.6);
  pane(nose, 0.2, 3, '#4a4f55', 0.6); doorway(nose, 3.85, '#4a4f55');
  m.box(f, -0.05, 3.3, 0, W + 0.1, 3.42, 1.5, '#4b5259', M.PLAIN); m.box(nose, 0, 3.36, 0, N, 3.46, 0.95, '#5c6b7a', M.PLAIN); m.box(side, 0, 3.36, 0, 0.6, 3.46, 0.5, '#5c6b7a', M.PLAIN);
  for (const x of [1, 3.8, 6.6]) m.rod(f.at(x, 4.8, 0.05), f.at(x, 3.42, 1.4), 0.015, 0.015, '#98a0a6', 4);
  { // a pink canvas blind over the corner shop, its lettering long gone
    const pink = '#dd86b4', x0 = 0.05, x1 = N - 0.02;
    m.poly([nose.at(x0, 2.45, 1), nose.at(x1, 2.45, 1), nose.at(x1, 3.36, 0.55), nose.at(x0, 3.36, 0.55)], pink, M.RENDER);
    m.poly([nose.at(x0, 2.16, 1), nose.at(x1, 2.16, 1), nose.at(x1, 2.45, 1), nose.at(x0, 2.45, 1)], '#c8558f', M.RENDER);
    for (const [x, s] of [[x0, -1], [x1, 1]]) { const t = [nose.at(x, 2.16, 1), nose.at(x, 2.45, 1), nose.at(x, 3.36, 0.55), nose.at(x, 3.3, 0.02)]; m.poly(s > 0 ? t : t.reverse(), '#cf73a4', M.RENDER); }
    for (const x of [0.7, N - 0.7]) m.rod(nose.at(x, 2.2, 1.02), nose.at(x, 3.36, 0.58), 0.02, 0.02, '#8b5c70', 4);
  }
  // Two floors of sliding windows, then a third cut down through the parapet.
  for (let s = 0; s < 2; s++) { const q = 4.3 + s * 2.9; for (const x of [1.5, 5.8, 10.1]) slider(m, f, x, q, x > 9 ? 1.9 : 1.5, 1.4); slider(m, nose, N / 2, q, 1.6, 1.4); slider(m, side, 1.7, q + 0.2, 0.9, 1); }
  const top = (g: Frame, w: number, cuts: number[]) => {
    let x = 0;
    for (const c of [...cuts, w + 9]) { const e = Math.min(w, c - 0.85); if (e > x) { m.box(g, x, BLUE - 0.02, -0.28, e, BLUE + 1.15, 0, blue, M.RENDER, 'd'); m.box(g, x, BLUE + 1.15, -0.32, e, BLUE + 1.25, 0.05, '#8fa0b0', M.PLAIN); } x = c + 0.85; }
    for (const c of cuts) railing(m, g.at(c - 0.85, BLUE + 0.02, -0.08), g.at(c + 0.85, BLUE + 0.02, -0.08), 0.95, '#34404c', M.BARS);
  };
  top(f, W, [1.5, 10.1]); top(nose, N, []); top(side, S, []);
  const back = (p: P2, d: number): P2 => [p[0], p[1] + d], a: P2 = [-184.7, -6.6], b: P2 = [-195.6, -6.1], c: P2 = [-198.6, -3.2], d: P2 = [-198.6, 0.3], e = back(E, 0), up = [a, b, c, d, e];
  shell(m, up, y, TOP, white, M.RENDER, BLUE - 0.1); lid(m, [A, B, C, D, E], y + BLUE, '#a9aeb0');
  const uf = wall(a, b, y); for (const x of [1.2, 9.8]) slider(m, uf, x, BLUE + 0.15, 1.5, 1.9); slider(m, uf, 5.5, BLUE + 1.35, 1.5, 0.8);
  slider(m, wall(b, c, y), 2.1, BLUE + 1.3, 1.4, 0.85);
  // A low dark roof with a wide eave, hipped to a ridge.
  const E2 = [[-184, -7.4], [-196.1, -6.9], [-199.6, -3.6], [-199.6, 1], [-184, 1]] as P2[], r0: P2 = [-187.4, -3.1], r1: P2 = [-195.6, -2.9], RY = y + TOP + 1.7, EY = y + TOP;
  const R = (p: P2): V3 => [p[0], RY, p[1]], Q = (p: P2): V3 => [p[0], EY, p[1]], tile = '#5d5b5f';
  m.poly([Q(E2[0]), Q(E2[1]), R(r1), R(r0)], tile, M.TILE); m.poly([Q(E2[1]), Q(E2[2]), R(r1)], tile, M.TILE); m.poly([Q(E2[2]), Q(E2[3]), R(r1)], tile, M.TILE); m.poly([Q(E2[3]), Q(E2[4]), R(r0), R(r1)], tile, M.TILE); m.poly([Q(E2[4]), Q(E2[0]), R(r0)], tile, M.TILE);
  E2.forEach((p, i) => { const q = E2[(i + 1) % 5], g = wall(p, q, EY); m.box(g, 0, -0.18, -0.6, long(p, q), 0.02, 0.05, '#e4e6e6', M.PLAIN, 'b'); });

  // The long wing behind, dark brick, with three decks of balconies towards Eaton Street.
  const k = chunks.at(-191, 14), w0: P2 = [-195.9, 0.3], w1: P2 = [-195.9, 32], g = wall(w0, w1, y), L = 31.7, EAVE = 9.9, brick = '#6f5a53';
  k.box(g, 0, -1, -9, L, EAVE, 0, brick, M.BRICK, 'td');
  gable(k, g, L, 9, EAVE, 0.42, { c: '#6b6a6e', kind: M.TILE, trim: '#4a4143', wall: brick, wallKind: M.BRICK, over: 0.35, side: 0.1 });
  for (let s = 0; s < 3; s++) {
    const q = 1.1 + s * 2.85;
    for (let i = 0; i < 8; i++) {
      const x = 2 + i * 3.95, h = rise(g, x);
      if (h > q + 0.6) continue;
      k.box(g, x - 1.5, q - 0.16, 0, x + 1.5, q, 1.25, '#4a4044', M.PLAIN, 'b'); railing(k, g.at(x - 1.5, q, 1.2), g.at(x + 1.5, q, 1.2), 0.95, '#3a3639', M.BARS);
      for (const o of [-1.5, 1.5]) railing(k, g.at(x + o, q, 0), g.at(x + o, q, 1.2), 0.95, '#3a3639', M.BARS);
      k.box(g, x - 1, q, 0, x + 1, q + 2.15, 0.04, '#d9dcda', M.PLAIN, 'b'); for (const o of [-1, 0]) glass(k, g, x + o + 0.05, q + 0.08, x + o + 0.95, q + 2.07, 0.055);
    }
  }
  const yard = wall([-186.9, 32], [-186.9, 0.3], y);
  for (let s = 0; s < 3; s++) for (let i = 0; i < 9; i++) { const x = 1.8 + i * 3.5, q = 1.9 + s * 2.85; if (rise(yard, x) < q - 0.3) slider(k, yard, x, q, 1.3, 1.15, '#d9dcda'); }
  // Its wall along Eaton Street.
  const e0: P2 = [-199.1, 0.6], e1: P2 = [-199.1, 31];
  for (let i = 0; i < 12; i++) { const z0 = 0.6 + (30.4 * i) / 12, z1 = 0.6 + (30.4 * (i + 1)) / 12, q = Math.max(ground(-199.5, z0), ground(-199.5, z1)); chunks.at(-199, z0).box(wall([-199.1, z0], [-199.1, z1], q), 0, -0.9, -0.12, 30.4 / 12 + 0.02, 1.15, 0.05, '#565c63', M.PALING, 'd'); }
  segs.push([e0[0], e0[1], e1[0], e1[1]]);
  solids.push({ p: [A, B, C, D, w0, w1, [-186.9, 32], [-186.9, 0.3], E], top: y + 11 });
}

// ── 226 to 230: details over the ordinary houses ────────────────────────────
function terraces({ chunks, signs }: Brush) {
  const at = (h: number[]) => { const g = (t: number) => ground(h[0] + (h[2] - h[0]) * t, h[1] - 0.4), base = Math.max(...[0, 0.25, 0.5, 0.75, 1].map(g)) + 0.28; return [chunks.at((h[0] + h[2]) / 2, h[1]), Frame.wall(h[0], h[1], h[2], h[3], base)] as const; };
  { // 226's white security gate and barred windows
    const [m, f] = at(F226);
    arched(m, f, 4.45, -0.1, 1.05, 2.75, 0.02, '#efece6', { edge: 0.12 }); bars(m, f, 4.45, -0.1, 1.05, 2.15, '#f4f2ec');
    m.box(f, 3.92, 2.02, 0.09, 4.98, 2.12, 0.17, '#f4f2ec', M.PLAIN, 'b');
  }
  { // the tailor's scalloped white blind, under a dark name board
    const [m, f] = at(F228);
    m.box(f, 0.15, 2.95, 0, 3.5, 3.35, 0.1, '#3a3e44', M.PLAIN, 'b'); signs.add(f, 1.8, 2.98, 0.12, 3.1, 0.34, 'Tailoring', '#3a3e44', '#f1ede2');
    m.box(f, 0.12, -1.2, 0, 2.85, 0.72, 0.09, '#f1efe8', M.BOARD, 'bd');
    for (const x of [0.12, 1.4, 2.73]) m.box(f, x, 0.6, 0, x + 0.12, 2.95, 0.12, '#f4f2ec', M.PLAIN, 'b');
    const X0 = 0.1, X1 = 2.9, cloth = '#f6f5f0', prof: P2[] = [[2.96, 0.05], [2.86, 0.42], [2.62, 0.74], [2.3, 0.92]];
    for (let i = 0; i < 3; i++) m.poly([f.at(X0, prof[i + 1][0], prof[i + 1][1]), f.at(X1, prof[i + 1][0], prof[i + 1][1]), f.at(X1, prof[i][0], prof[i][1]), f.at(X0, prof[i][0], prof[i][1])], cloth, M.RENDER);
    for (let i = 0; i < 8; i++) { const a = X0 + ((X1 - X0) * i) / 8, w = (X1 - X0) / 8; m.poly([f.at(a, 2.3, 0.92), f.at(a + w * 0.25, 2.14, 0.92), f.at(a + w * 0.75, 2.14, 0.92), f.at(a + w, 2.3, 0.92)], '#e4e2da', M.RENDER); }
    for (const x of [X0, X1]) { const q = [[x, 2.96, 0.05], [x, 2.3, 0.05], [x, 2.3, 0.92], [x, 2.62, 0.74], [x, 2.86, 0.42]].map(([a, b, c]) => f.at(a, b, c)); m.poly(x === X0 ? q : q.reverse(), '#e9e7df', M.RENDER); }
  }
  { // 230's square black hood over the door
    const [m, f] = at(F230);
    m.box(f, 2.1, 2.72, 0, 4.2, 3.05, 1, '#2d3036', M.PLAIN); m.box(f, 4.05, 2.72, 0.98, 4.2, 3.05, 1.02, '#e3b945', M.PLAIN);
  }
}
const F226: [number, number, number, number] = [-110.9, -11.5, -116.1, -11.35], F228: [number, number, number, number] = [-116.2, -11.3, -120.85, -11.15], F230: [number, number, number, number] = [-120.95, -11.1, -125.4, -10.95];

/** The south side: the London Hotel, 226 to 242, and Jane Street. */
export const SOUTH: Part = {
  houses: [
    // Darling Street
    { f: F226, d: 8.4, s: 2, roof: 'gable', rc: '#66656a', rk: 'iron', wall: 'render', wc: '#ece7e0', trim: '#f6f2ea', door: '#e6e3dc', dark: '#dcd9d2', at: '226 Darling Street', deck: { d: 0.95, c: '#e9e6de', railc: '#f8f5ee', roof: '#b4babb' }, dn: 'bb.', up: 'ff', dorm: 1, chim: [[0, 0.5], [1, 0.5]] },
    { f: F228, d: 8.4, s: 2, roof: 'gable', rc: '#7c8894', rk: 'iron', wall: 'render', wc: '#f4f2ec', trim: '#fbf9f3', door: '#e9e8e2', dark: '#474d54', at: '228 Darling Street', dn: 'Vd', up: 'ss', dorm: 1, chim: [[1, 0.5]] },
    { f: F230, d: 9, s: 2, roof: 'gable', rc: '#b7886f', rk: 'iron', wall: 'render', wc: '#737b82', trim: '#dfe2e0', door: '#25282d', dark: '#33373d', at: '230 Darling Street', deck: { d: 0.8, c: '#33373d', railc: '#25282d', roof: '#8a9298' }, dn: 'wd', up: 'ff', dorm: 1, chim: [[0, 0.5]] },
    { f: [-111.1, -2.9, -115, -2.8], d: 8, s: 1, roof: 'skillion', rc: '#b9ccd3', rk: 'iron', wall: 'render', wc: '#e6e1d6', plain: true },
    { f: [-116.5, -2.7, -120.2, -2.6], d: 8.8, s: 1, roof: 'skillion', rc: '#b9bfbe', rk: 'iron', wall: 'render', wc: '#e9e4d8', plain: true },
    { f: [-121.2, -2, -124.4, -1.9], d: 8, s: 1, roof: 'skillion', rc: '#a5583c', rk: 'iron', wall: 'brick', wc: '#b0614a', plain: true },
    // the shed behind the pub
    { f: [-124.9, 3.6, -130.2, 3.7], d: 12.8, s: 1, eave: 3.6, roof: 'gableF', rc: '#4f7a66', rk: 'iron', wall: 'board', wc: '#b9c6ae', plain: true, blank: true },
    // Jane Street
    { f: [-138.3, 17.9, -138.3, 31.1], d: 8.6, s: 2, floor: 14.6, roof: 'hip', rc: '#dfe4e6', rk: 'iron', wall: 'render', wc: '#ddd5c4', trim: '#f4f1e8', door: '#4f665a', at: '2–6 Jane Street', deck: { d: 1.25, c: '#dfe3dc', railc: '#f6f3ec', roof: '#c4ced2' }, dn: 'dwdwwd', up: 'fwfwwf', chim: [[0.02, 0.5], [0.34, 0.4], [0.67, 0.4]] },
    { f: [-129.3, 18, -129.3, 28.4], d: 4, s: 1, roof: 'skillion', rc: '#efebe0', rk: 'iron', wall: 'render', wc: '#e3ddcf', plain: true },
    { f: [-137, 35.6, -137, 51.4], d: 5, s: 2, roof: 'gable', rc: '#b7a08a', rk: 'tile', wall: 'brick', wc: '#a8705a', trim: '#efe6d3', door: '#46555c', at: '8–12 Jane Street', dn: 'dwwdwwd', up: 'wwwwww', chim: [[0.02, 0.6], [0.5, 0.6], [1, 0.6]] },
    { f: [-131.8, 35.8, -131.8, 41], d: 12.5, s: 1, roof: 'gable', rc: '#7f6f68', rk: 'tile', wall: 'brick', wc: '#a8705a', plain: true },
    { f: [-135.8, 51.9, -135.8, 62.3], d: 25, s: 1, roof: 'hip', rc: '#a9aeb0', rk: 'iron', wall: 'render', wc: '#ddd6c8', trim: '#f1ece2', door: '#46555c', at: '14A Jane Street', n: 3 },
    { f: [-152.4, 31, -152.4, 22.2], d: 8.4, s: 1, roof: 'hip', rc: '#d6cfc6', rk: 'iron', wall: 'board', wc: '#e9dfc6', trim: '#f4efe2', door: '#5b6b4a', at: '1 Jane Street', ver: { d: 1.4, c: '#8f9aa3' }, n: 3, chim: [[0.5, 0.5]] },
    // Gladstone Street, running on past the back of the pub
    { f: [-123.3, 29.4, -116.9, 29.2], d: 9.4, s: 1, roof: 'hip', rc: '#b9bfc3', rk: 'iron', wall: 'render', wc: '#e3cf9e', trim: '#efebe0', door: '#4a5058', at: '23 Gladstone Street', solar: true, n: 2 },
    { f: [-122.6, 19.8, -118, 19.7], d: 5.6, s: 1, roof: 'skillion', rc: '#efebe0', rk: 'iron', wall: 'render', wc: '#e3cf9e', plain: true },
    { f: [-116.4, 29.1, -109.5, 28.8], d: 10.6, s: 2, eave: 5.4, roof: 'gable', rc: '#c9614f', rk: 'iron', wall: 'render', wc: '#efe6d6', trim: '#f8f3e8', door: '#3f4b52', at: '21 Gladstone Street', n: 3, chim: [[0.98, 0.5]] },
    { f: [-116, 18.3, -110.4, 18.2], d: 4, s: 1, roof: 'skillion', rc: '#7a6a64', rk: 'iron', wall: 'board', wc: '#d8cdb9', plain: true },
    { f: [-174.7, 32.1, -166.2, 31.9], d: 6.6, s: 1, roof: 'hip', rc: '#e9ebea', rk: 'iron', wall: 'render', wc: '#e6dfd0', trim: '#f4efe2', door: '#5b6b72', n: 3 },
    // 2 Eaton Street: the school hall under orange tiles
    { f: [-166.9, 38.6, -185, 38.6], d: 24, s: 2, roof: 'hip', rc: '#cf8258', rk: 'tile', wall: 'brick', wc: '#b8694f', trim: '#efe6d3', door: '#46555c', at: '2 Eaton Street', dn: 'wwdwwdww', up: 'wwwwwwww' },
    { f: [-151, 38.4, -165.6, 38.4], d: 12, s: 1, eave: 3.4, roof: 'hip', rc: '#4f7f70', rk: 'iron', wall: 'board', wc: '#dfe3dc', plain: true },
  ],
  patches: [
    { k: 'pave', p: [[-186.8, 4.6], [-177, 4.6], [-176.2, 32], [-186.8, 32.4]] },
    { k: 'pave', p: [[-163.4, -8], [-167, -8], [-167, 6], [-163.4, 6]] },
    { k: 'gravel', p: [[-124.8, 16.8], [-130.4, 16.8], [-130.4, 18], [-124.8, 28]] },
    { k: 'pave', p: [[-201, -5], [-199.2, -3.4], [-199.2, 32], [-201, 32]] },
  ],
  trees: [
    [-199.2, 15, 4.4, 'lime', -197.9, 15], [-197.8, 7.4, 2.1, 'plum'], [-197.8, 3.6, 1.2, 'shrub'], [-197.8, 21.6, 1.7, 'shrub'], [-197.8, 25, 1.6, 'shrub'], [-197.8, 28.8, 1.7, 'leafy'],
    [-165.6, 11.6, 4.7, 'gum'], [-162.8, 17.6, 3.6, 'gum'], [-168.8, 17, 3, 'gum'], [-164.9, 1.2, 2.9, 'palm'], [-176.4, 7.6, 2.8, 'palm'], [-173.2, 7.4, 1.7, 'leafy'],
    [-123.6, 7.4, 1.4, 'shrub'], [-123.6, 11.4, 1.6, 'leafy'], [-117.8, 9.8, 1.8, 'leafy'], [-112.4, 9.4, 1.3, 'shrub'], [-114, 14.6, 1.2, 'shrub'],
    [-126.6, 19.4, 1.4, 'leafy'], [-140.4, 38.8, 3, 'gum'],
  ],
  cars: [[-183.6, 14, 0, '#4d5b56', 'hatch'], [-183.7, 16.7, 180, '#eceae4', 'hatch'], [-183.5, 21.4, 0, '#4b5058', 'wagon'], [-183.6, 24, 180, '#8b9299', 'hatch']],
  open: [[[-187, 0], [-176.6, 0], [-176.2, 33], [-187, 33]], [[-201, -9], [-150, -9], [-150, 0.5], [-201, 0.5]], [[-152, -11], [-125, -11], [-125, 32], [-152, 32]], [[-201, 0], [-198, 0], [-198, 33], [-201, 33]], [[-125.6, -13], [-109, -13], [-109, -3], [-125.6, -3]]],
  places: [{ name: 'The London Hotel', note: 'Sandstone pub on the corner of Jane Street', x: -149.7, z: -14.7, look: [-138.4, -7.6] }],
  marks: [
    { x: -138.6, z: -8, at: 'the London Hotel' }, { x: -128.6, z: -8, at: 'the London Hotel' }, { x: -156, z: -7.8, at: '236 Darling Street' }, { x: -171.9, z: -8, at: '238 Darling Street' },
    { x: -180.6, z: -7.6, at: '240 Darling Street' }, { x: -192, z: -7, at: '242 Darling Street' },
  ],
  *build(b) {
    for (const part of [hotel, beerGarden, store, bank, deco, corner242, terraces]) { part(b); yield; }
    // Creeper over the flats' wall, and the hedge behind the pub.
    const hedge = (x0: number, z0: number, x1: number, z1: number, h: number, w = 0.5) => {
      const n = Math.ceil(long([x0, z0], [x1, z1]) / 0.6);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = ground(x, z); b.chunks.at(x, z).blob([x, y + h / 2, z], [w * 0.8, h / 2, 0.42], mixHex(GREEN[2], '#4a5560', 0.15), i, 0.2, 6); b.leaves.clump([x, y + h * 0.52, z], [w, h * 0.55, 0.5], 14, 0.38, GREEN.map(hex), b.rand, 0.5); }
    };
    hedge(-198.6, 1, -198.6, 11, 1.7); hedge(-198.6, 19.5, -198.6, 24, 1.3); hedge(-124.3, 4, -124.3, 12.6, 2.2); hedge(-123.8, 13.1, -115.6, 12.7, 1.8);
  },
};
