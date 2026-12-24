import { arched, glass, hip, plate, railing, sash } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import { balustrade, urn } from '../parade';
import { bench } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { archivolt, arc, column, course, dentils, dressed, gablet, joints, opening, rise, shift, sides, spot, stair, wall } from './south-kit';

/** The Town Hall stands a little askew to the street: x runs west along its front, z is 0 on it. */
const E0: P2 = [-838.7, -245.7], W0: P2 = [-855, -242.3], W = 16.65, D = 24.4;
const GREY = '#c2c8cf', WHITE = '#f3f1ec', BASE = '#a3aab3', SASH = '#e4e6e6', DOOR = '#4b5058', NIGHT = '#53606b';
const MID = 4.6, CORNICE = 8.95, PARAPET = 10.1;

const guard = (m: Mesher, f: Frame, x: number, y: number, w: number) => { railing(m, f.at(x - w / 2, y, 0.2), f.at(x + w / 2, y, 0.2), 0.55, NIGHT, M.BARS); for (const s of [-1, 1]) m.rod(f.at(x + (s * w) / 2, y, 0), f.at(x + (s * w) / 2, y, 0.2), 0.02, 0.02, NIGHT, 4); };
/** White piers, channelled below and plain above, `w` wide from x. */
function pier(m: Mesher, f: Frame, x: number, w: number, top = CORNICE - 1.15) {
  m.box(f, x, 0.55, 0, x + w, MID - 0.1, 0.14, WHITE, M.RENDER, 'bd'); joints(m, f, x, x + w, 0.55, MID - 0.15, '#cfd0d0', 0.44, 0.152);
  m.box(f, x + 0.04, MID + 0.3, 0, x + w - 0.04, top - 0.3, 0.11, WHITE, M.RENDER, 'bd'); m.box(f, x - 0.04, top - 0.3, 0, x + w + 0.04, top, 0.2, WHITE, M.PLAIN, 'b'); m.box(f, x - 0.02, MID + 0.28, 0, x + w + 0.02, MID + 0.55, 0.17, WHITE, M.PLAIN, 'b');
}

function* hall({ chunks, signs }: Brush, f: Frame) {
  const m = chunks.at(-846, -242), k = chunks.at(-842, -230), [, west, , east] = sides(f, 0, W, -D, 0);
  m.box(f, 0, -3, -D, W, CORNICE, 0, GREY, M.RENDER, 'td'); m.box(f, -0.08, -3, -D - 0.08, W + 0.08, 0.5, 0.1, BASE, M.RENDER, 'td'); m.box(f, -0.1, 0.5, -D - 0.1, W + 0.1, 0.6, 0.14, WHITE, M.PLAIN);
  hip(k, shift(f, 0.7, 0, -1), W - 1.4, D - 2, CORNICE - 0.1, 0.24, { c: '#d9ceb0', kind: M.IRON, trim: '#e9e4d6', wall: GREY, wallKind: M.RENDER, over: 0, side: 0 });
  // Bands, entablature and parapet carry on round three sides.
  for (const [g, l, main] of [[f, W, true], [west[0], west[1], false], [east[0], east[1], false]] as [Frame, number, boolean][]) {
    const q = main ? m : k;
    q.box(g, -0.08, MID - 0.1, 0, l + 0.08, MID + 0.1, 0.2, WHITE, M.PLAIN, 'b'); q.box(g, -0.12, MID + 0.1, 0, l + 0.12, MID + 0.28, 0.3, WHITE, M.PLAIN, 'b');
    q.box(g, -0.06, CORNICE - 1.15, 0, l + 0.06, CORNICE - 0.88, 0.2, WHITE, M.PLAIN, 'b'); q.box(g, 0, CORNICE - 0.88, 0, l, CORNICE - 0.45, 0.1, '#ced3d8', M.RENDER, 'bd');
    dentils(q, g, 0, l, CORNICE - 0.45, 0.22, 0.42, WHITE, main ? 0.5 : 0.75);
    q.box(g, -0.5, CORNICE - 0.22, -0.4, l + 0.5, CORNICE - 0.06, 0.5, WHITE, M.PLAIN); q.box(g, -0.6, CORNICE - 0.06, -0.4, l + 0.6, CORNICE + 0.1, 0.6, WHITE, M.PLAIN);
    if (!main) { q.box(g, 0, CORNICE + 0.1, -0.28, l, PARAPET - 0.35, 0, GREY, M.RENDER, 'd'); q.box(g, -0.05, PARAPET - 0.35, -0.34, l + 0.05, PARAPET - 0.22, 0.08, WHITE, M.PLAIN); }
  }
  yield;
  // The front: two bays, a wide one that steps forward, and two more.
  const P = [0, 2.7, 5.4, 10.55, 13.25, 15.95], at = (i: number) => (P[i] + 0.7 + P[i + 1]) / 2;
  for (const x of P) if (x !== 5.4 && x !== 10.55) pier(m, f, x, 0.7);
  for (const i of [0, 1, 3, 4]) {
    const x = at(i);
    if (i === 4) { m.box(f, x - 0.75, 0, 0, x + 0.75, 3.55, 0.1, WHITE, M.PLAIN, 'bd'); m.box(f, x - 0.55, 0.05, 0.08, x + 0.55, 2.5, 0.13, DOOR, M.PLAIN, 'bd'); for (const e of [-0.3, 0.3]) for (const [a, b] of [[0.3, 1], [1.2, 2.3]]) m.box(f, x + e - 0.17, a, 0.12, x + e + 0.17, b, 0.15, mixHex(DOOR, '#1c1a20', 0.25), M.PLAIN, 'btd'); glass(m, f, x - 0.52, 2.6, x + 0.52, 3.35, 0.115); }
    else { dressed(m, f, x, 1.25, 1.1, 2.1, SASH, WHITE, 'flat'); guard(m, shift(f, 0, 0, 0.08), x, 1.3, 1.2); }
    arched(m, f, x, 5.35, 1.05, 2.15, 0.06, WHITE, { bars: 2, sill: WHITE, edge: 0.2 }); archivolt(m, f, x, 6.975, 1.45, 0.05, WHITE, 0.14, 0.1, 9);
    for (const s of [-1, 1]) m.box(f, x + s * 0.82 - 0.16, 6.86, 0, x + s * 0.82 + 0.16, 6.99, 0.17, WHITE, M.PLAIN, 'b');
  }
  yield;
  { // The middle: an arched way in between columns, a balcony, three arched lights and a gable with the name.
    const c = shift(f, 0, 0, 0.45), x0 = 5.4, x1 = 11.25, x = (x0 + x1) / 2;
    m.box(f, x0, MID, 0, x1, CORNICE, 0.45, GREY, M.RENDER, 'btd');
    opening(m, f, x0 + 0.9, x1 - 0.9, 0, MID, 2.3, 2.75, 0, 0.45, '#d5d9dd', WHITE, false, 11); for (const a of [x0, x1 - 0.9]) m.box(f, a, -3, 0, a + 0.9, MID, 0.45, WHITE, M.RENDER, 'btd');
    joints(m, c, x0, x0 + 0.9, 0.55, MID - 0.15, '#cfd0d0', 0.44); joints(m, c, x1 - 0.9, x1, 0.55, MID - 0.15, '#cfd0d0', 0.44);
    arched(m, f, x, 0, 2.2, 3.85, 0.02, WHITE, { door: DOOR }); archivolt(m, c, x, 2.75, 2.3, 0, WHITE, 0.3, 0.1, 11);
    for (const s of [-1, 1]) { const e = x + s * 1.72; m.box(c, e - 0.4, -2, 0, e + 0.4, 0.75, 0.75, WHITE, M.RENDER, 'bd'); column(m, c, e, 0.36, 0.75, MID - 0.12, 0.26, WHITE, WHITE, 12); }
    m.box(c, x0 - 0.05, MID - 0.12, -0.1, x1 + 0.05, MID + 0.28, 0.85, WHITE, M.PLAIN); balustrade(m, c, x0 + 0.35, x1 - 0.35, MID + 0.28, 0.85, 0.82, WHITE);
    for (const e of [x0 + 0.17, x1 - 0.17]) { m.box(c, e - 0.2, MID + 0.28, 0.5, e + 0.2, MID + 1.22, 0.88, WHITE, M.RENDER, 'd'); m.box(c, e - 0.26, MID + 1.22, 0.44, e + 0.26, MID + 1.33, 0.94, WHITE, M.PLAIN); }
    for (const [e, w, h] of [[0, 1.2, 2.55], [-1.55, 0.85, 2.2], [1.55, 0.85, 2.2]]) { arched(m, c, x + e, MID + 0.35, w, h, 0.02, WHITE, { bars: 2, edge: 0.16 }); archivolt(m, c, x + e, MID + 0.35 + h - w / 2, w + 0.32, 0.02, WHITE, 0.12, 0.09, 8); }
    for (const e of [x0 + 0.02, x1 - 0.57, x - 1.0, x + 0.75]) { const w = e === x0 + 0.02 || e === x1 - 0.57 ? 0.55 : 0.25; m.box(c, e, MID + 0.3, 0, e + w, CORNICE - 1.15, 0.12, WHITE, M.RENDER, 'bd'); }
    m.box(c, x0 - 0.06, CORNICE - 1.15, 0, x1 + 0.06, CORNICE - 0.88, 0.18, WHITE, M.PLAIN, 'b'); m.box(c, x0 - 0.02, CORNICE - 0.88, -0.4, x1 + 0.02, CORNICE - 0.4, 0.08, '#dfe2e5', M.RENDER, 'bd'); signs.add(c, x, CORNICE - 0.87, 0.1, 4.4, 0.45, 'TOWN HALL', '#dfe2e5', '#4b525b');
    dentils(m, c, x0, x1, CORNICE - 0.42, 0.2, 0.4, WHITE, 0.45); m.box(c, x0 - 0.45, CORNICE - 0.22, -0.8, x1 + 0.45, CORNICE + 0.1, 0.56, WHITE, M.PLAIN);
    gablet(m, c, x, CORNICE + 0.1, x1 - x0 + 0.8, 1.75, -0.5, 0.1, '#ced3d8', WHITE, 0.42, 0.26);
    m.poly(arc(x, CORNICE + 0.72, 0.42, 0.42, 0, 340, 17).map(([a, b]) => c.at(a, b, 0.13)), WHITE); m.poly(arc(x, CORNICE + 0.72, 0.3, 0.3, 0, 340, 17).map(([a, b]) => c.at(a, b, 0.14)), GREY);
    m.rod(c.at(x, CORNICE + 1.6, -0.3), c.at(x, CORNICE + 6.2, -0.3), 0.05, 0.03, '#f1f0ea', 6);
    stair(m, c, x - 1.3, x + 1.3, -0.3, -rise(c, x, 1), '#c9c7c0', 0.32);
  }
  for (const [a, e] of [[0, 5.1], [11.55, W]]) {
    const n = 2, l = (e - a) / n;
    for (let i = 0; i < n; i++) balustrade(m, f, a + l * i + 0.32, a + l * (i + 1) - 0.32, CORNICE + 0.1, 0.92, 0.12, WHITE);
    for (let i = 0; i <= n; i++) { const x = Math.min(Math.max(a + l * i, 0.28), W - 0.28); m.box(f, x - 0.3, CORNICE + 0.1, -0.2, x + 0.3, PARAPET, 0.18, WHITE, M.RENDER, 'd'); m.box(f, x - 0.36, PARAPET, -0.26, x + 0.36, PARAPET + 0.12, 0.24, WHITE, M.PLAIN); if (i !== 1) urn(m, f, x, PARAPET + 0.12, 0, WHITE); }
  }
  yield;
  // Flanks: the lane on the east, the figs on the west.
  for (const [g, l, xs] of [[east[0], east[1], [1.9, 4.9, 7.9, 10.9, 13.7, 22.7]], [west[0], west[1], [2.2, 6.2, 10.2, 14.2, 18.2, 22.2]]] as [Frame, number, number[]][]) {
    for (const x of xs) {
      arched(k, g, x, 5.4, 0.95, 2.05, 0.03, WHITE, { bars: 2, sill: WHITE, edge: 0.16 });
      const q = rise(g, x); if (q < 0.9) { sash(k, g, x, 1.35, 0.95, 1.9, 0, SASH, { panes: 2, sill: WHITE }); m.box(g, x - 0.7, 3.42, 0, x + 0.7, 3.6, 0.18, WHITE, M.PLAIN, 'b'); }
    }
    for (const x of [0, l - 0.7]) pier(k, g, x, 0.7);
  }
  guard(m, east[0], 22.7, 1.35, 1.1);
}

/** The lobby on the lane, as tall as the hall: a side door under a curved hood. */
function lobby({ chunks }: Brush, f: Frame) {
  const m = chunks.at(-835, -240), x0 = -5.3, x1 = 0, z1 = -3.45, z0 = -9.2, top = 9.3;
  m.box(f, x0, -3, z0, x1, top, z1, GREY, M.RENDER, 'td'); course(m, f, x0, x1, z0, z1, -2.5, 0.5, 0.06, BASE); m.box(f, x0 + 0.02, top - 0.4, z0 + 0.02, x1 - 0.02, top - 0.35, z1 - 0.02, '#8d8791', M.IRON, 'fbd');
  const [N, , B, E] = sides(f, x0, x1, z0, z1);
  for (const [g, l] of [N, B, E]) {
    for (const x of [0, l - 0.85]) { m.box(g, x, 0.5, 0, x + 0.85, top - 0.9, 0.12, WHITE, M.RENDER, 'bd'); joints(m, g, x, x + 0.85, 0.5, MID - 0.1, '#cfd0d0', 0.44, 0.132); joints(m, g, x, x + 0.85, MID + 0.3, top - 0.95, '#dcdcda', 0.6, 0.132); }
    m.box(g, -0.04, MID - 0.1, 0, l + 0.04, MID + 0.16, 0.2, WHITE, M.PLAIN, 'b'); m.box(g, -0.04, top - 0.9, 0, l + 0.04, top - 0.7, 0.16, WHITE, M.PLAIN, 'b');
    dentils(m, g, 0, l, top - 0.42, 0.2, 0.3, WHITE, 0.55); m.box(g, -0.4, top - 0.2, -0.36, l + 0.4, top + 0.06, 0.4, WHITE, M.PLAIN); m.box(g, 0, top + 0.06, -0.3, l, top + 0.6, 0, GREY, M.RENDER, 'd'); m.box(g, -0.05, top + 0.6, -0.36, l + 0.05, top + 0.73, 0.07, WHITE, M.PLAIN);
  }
  { // side door, its lintel on brackets, the hood
    const [g] = N, x = 3.3;
    m.box(g, x - 0.72, 0, 0, x + 0.72, 3.0, 0.08, '#dfe1e2', M.PLAIN, 'bd'); m.box(g, x - 0.5, 0.05, 0.06, x + 0.5, 2.55, 0.12, DOOR, M.PLAIN, 'bd'); for (const e of [-0.26, 0.26]) for (const [a, b] of [[0.3, 1.1], [1.3, 2.35]]) m.box(g, x + e - 0.16, a, 0.11, x + e + 0.16, b, 0.14, '#3a3f47', M.PLAIN, 'btd');
    m.box(g, x - 0.8, 2.98, 0, x + 0.8, 3.4, 0.2, '#c9c5bb', M.STONE, 'b'); for (const s of [-1, 1]) m.box(g, x + s * 0.72 - 0.1, 2.5, 0, x + s * 0.72 + 0.1, 2.98, 0.3, WHITE, M.PLAIN, 'b');
    const a = arc(x, 3.6, 0.95, 0.95, 0, 180, 10), b = arc(x, 3.6, 0.68, 0.68, 0, 180, 10); for (let i = 0; i < 10; i++) plate(m, g, [b[i], a[i], a[i + 1], b[i + 1]], 0, 0.34, WHITE);
    m.box(g, x - 1.05, 3.42, 0, x + 1.05, 3.6, 0.36, WHITE, M.PLAIN, 'b'); m.box(g, 1.15, 1.35, 0, 1.6, 1.95, 0.05, '#5c5a5c', M.PLAIN, 'b');
    m.box(g, x - 0.75, -0.4, 0, x + 0.75, 0.04, 0.45, '#b9b8b4', M.STONE, 'bd');
  }
  for (const [g, x] of [[N[0], 2.65], [E[0], 2.87]] as [Frame, number][]) { // blind windows upstairs
    m.box(g, x - 0.62, 5.5, 0, x + 0.62, 7.6, 0.07, WHITE, M.PLAIN, 'b'); m.box(g, x - 0.44, 5.66, 0.05, x + 0.44, 7.42, 0.08, '#b4bbc3', M.PLAIN, 'b'); m.box(g, x - 0.8, 5.34, 0, x + 0.8, 5.5, 0.16, WHITE, M.PLAIN, 'b'); m.box(g, x - 0.8, 7.6, 0, x + 0.8, 7.74, 0.22, WHITE, M.PLAIN, 'b'); plate(m, g, [[x - 0.8, 7.74], [x + 0.8, 7.74], [x, 8.15]], 0, 0.18, WHITE);
  }
  sash(m, E[0], 2.87, 1.4, 1, 1.9, 0, SASH, { panes: 2, sill: WHITE }); guard(m, E[0], 2.87, 1.4, 1.15);
}

/** The Kathleen Hamey Glasshouse: white bars, a hipped glass roof with a vent along its ridge. */
function glasshouse({ chunks, solids, leaves, rand }: Brush) {
  const a: P2 = [-816.8, -230.7], b: P2 = [-821.5, -231.4], w = 4.75, d = 8.8, y = ground(-819.6, -227) + 0.05, f = wall(a, b, y), m = chunks.at(-819.6, -227), white = '#f2f3ee', pane = '#cfdeda', H = 2.35, R = 3.7;
  m.box(f, 0, -0.6, -d, w, 0.55, 0, '#e9e7df', M.RENDER, 'td');
  for (const [g, l] of sides(f, 0, w, -d, 0)) {
    const n = Math.round(l / 0.8);
    for (let i = 0; i < n; i++) glass(m, g, (l * i) / n + 0.03, 0.6, (l * (i + 1)) / n - 0.03, H - 0.05, -0.03);
    for (let i = 0; i <= n; i++) m.box(g, (l * i) / n - 0.035, 0.5, -0.06, (l * i) / n + 0.035, H, 0.03, white, M.PLAIN, 'btd');
    m.box(g, 0, 1.7, -0.03, l, 1.76, 0.02, white, M.PLAIN, 'b'); m.box(g, -0.08, H - 0.05, -0.1, l + 0.08, H + 0.08, 0.1, white, M.PLAIN); m.box(g, 0, 0.5, -0.1, l, 0.62, 0.05, white, M.PLAIN, 'b');
  }
  m.box(f, w / 2 - 0.5, 0, 0.02, w / 2 + 0.5, 2.2, 0.06, white, M.PLAIN, 'bd'); glass(m, f, w / 2 - 0.4, 0.7, w / 2 + 0.4, 2.1, 0.075);
  const e = 0.12, P = (x: number, h: number, z: number) => f.at(x, h, z), A = P(w / 2, R, -w / 2), B = P(w / 2, R, -d + w / 2), c = [P(-e, H, e), P(w + e, H, e), P(w + e, H, -d - e), P(-e, H, -d - e)];
  m.poly([c[0], c[1], A], pane); m.poly([c[1], c[2], B, A], '#d9e6e0'); m.poly([c[2], c[3], B], pane); m.poly([c[3], c[0], A, B], '#c4d5d3');
  // Bars run straight up each slope as far as the hip.
  const bars = (p: V3, q: V3, top: V3, n: number) => {
    const len = Math.hypot(q[0] - p[0], q[2] - p[2]), up = top.map((v, j) => v - (p[j] + q[j]) / 2);
    for (let i = 0; i <= n; i++) { const t = i / n, k = Math.min(1, (Math.min(t, 1 - t) * len) / (w / 2 + e)), o = p.map((v, j) => v + (q[j] - v) * t + (j === 1 ? 0.02 : 0)) as V3; m.rod(o, o.map((v, j) => v + up[j] * k) as V3, 0.022, 0.022, white, 4); }
  };
  const ridge = P(w / 2, R, -d / 2); bars(c[1], c[2], ridge, 11); bars(c[3], c[0], ridge, 11); bars(c[0], c[1], A, 6); bars(c[2], c[3], B, 6);
  m.box(f, w / 2 - 0.35, R - 0.12, -d + w / 2 + 0.2, w / 2 + 0.35, R + 0.14, -w / 2 - 0.2, white, M.PLAIN); m.rod(P(w / 2, R + 0.2, -w / 2 - 0.1), P(w / 2, R + 0.2, -d + w / 2 + 0.1), 0.26, 0.26, '#c9d4d2', 7);
  for (let i = 0; i < 7; i++) leaves.clump(f.at(0.9 + (i % 2) * 2.9, 1.25, -0.9 - i * 1.15), [0.35, 0.45, 0.35], 7, 0.36, [[127, 156, 92], [147, 171, 98]], rand, 0.4);
  solids.push({ p: [spot(f, 0, 0), spot(f, w, 0), spot(f, w, -d), spot(f, 0, -d)], top: y + R });
}

/** The bus shelter by the lane: a white roof on four posts, glass at its back, a seat. */
function shelter({ chunks, segs }: Brush) {
  const a: P2 = [-819.9, -237.5], b: P2 = [-824.2, -239.2], f = wall(a, b, ground(-822, -238.3)), m = chunks.at(-822, -238), c = '#e9e8e2', w = 4.62;
  for (const x of [0.25, w - 0.25]) for (const z of [-0.25, -1.6]) m.box(f, x - 0.05, -0.2, z - 0.05, x + 0.05, 2.45, z + 0.05, c, M.PLAIN, 'td');
  m.box(f, -0.2, 2.45, -2, w + 0.2, 2.6, 0.2, '#f3f2ec', M.PLAIN); m.poly([f.at(-0.2, 2.6, 0.2), f.at(w + 0.2, 2.6, 0.2), f.at(w / 2, 2.95, -0.9)], '#eceae2'); m.poly([f.at(w + 0.2, 2.6, -2), f.at(-0.2, 2.6, -2), f.at(w / 2, 2.95, -0.9)], '#eceae2');
  m.poly([f.at(w + 0.2, 2.6, 0.2), f.at(w + 0.2, 2.6, -2), f.at(w / 2, 2.95, -0.9)], '#dedcd4'); m.poly([f.at(-0.2, 2.6, -2), f.at(-0.2, 2.6, 0.2), f.at(w / 2, 2.95, -0.9)], '#dedcd4');
  for (let i = 0; i < 3; i++) { const x0 = 0.32 + i * 1.34; glass(m, f, x0, 0.45, x0 + 1.24, 2.2, -1.6); m.box(f, x0 - 0.05, 0.4, -1.63, x0 + 1.3, 0.46, -1.57, c, M.PLAIN); m.box(f, x0 + 1.24, 0.4, -1.63, x0 + 1.3, 2.3, -1.57, c, M.PLAIN, 'td'); }
  const [bx, bz] = spot(f, w / 2, -1.15); bench(m, bx, bz, Math.atan2(f.ux, -f.uz), 2.6, '#9a7b5c', '#5a5f63', false);
  const [p, q] = [spot(f, 0.2, -1.6), spot(f, w - 0.2, -1.6)]; segs.push([...p, ...q]);
}

export const HALL: Part = {
  houses: [
    // Behind the hall: the council's old rooms and newer ones, all under pale iron, and the hall off the lane.
    { f: [-830.2, -214.3, -831.9, -221.9], d: 18.6, s: 1, eave: 4.3, roof: 'gableF', rc: '#d6cbae', rk: 'iron', wall: 'render', wc: '#cdd1d6', trim: '#f1f0ec', dark: '#5a636d', dn: 'awa' },
    { f: [-854.6, -226.4, -863.6, -224.5], d: 9, s: 1, eave: 4, roof: 'hip', rc: '#cdbf9d', rk: 'iron', wall: 'render', wc: '#d5d3cb', trim: '#efece2', plain: true },
    { f: [-852.6, -216.7, -861, -214.9], d: 9.8, s: 1, eave: 3.6, roof: 'flat', rc: '#e9e9e4', rk: 'flat', wall: 'render', wc: '#dcd9d0', trim: '#efece2', plain: true },
    { f: [-848.2, -202, -863.4, -200.9], d: 12.8, s: 1, eave: 4.4, roof: 'gable', rc: '#d9cfb2', rk: 'iron', wall: 'brick', wc: '#b07a62', trim: '#efe8d6', plain: true },
    { f: [-822.9, -205.6, -837.6, -205.9], d: 15, s: 1, eave: 4.2, roof: 'gable', rc: '#8d7f86', rk: 'iron', wall: 'brick', wc: '#a87461', trim: '#ece6d8', plain: true },
  ],
  *build(b) {
    const y = ground(-844, -245) + 0.22, f = wall(E0, W0, y);
    yield* hall(b, f); yield;
    lobby(b, f); yield;
    glasshouse(b); shelter(b);
    const box = (x0: number, x1: number, z0: number, z1: number, top: number) => b.solids.push({ p: [spot(f, x0, z1), spot(f, x1, z1), spot(f, x1, z0), spot(f, x0, z0)], top: y + top });
    box(0, W, -D, 0, 9.6); box(5.3, 11.35, 0, 1.3, 6); box(-5.3, 0, -9.2, -3.45, 9.8);
  },
  marks: [{ x: -846, z: -244.6, at: 'Balmain Town Hall' }, { x: -835.4, z: -243.4, at: 'Balmain Town Hall' }, { x: -819, z: -231.6, at: 'Kathleen Hamey Glasshouse' }],
};
