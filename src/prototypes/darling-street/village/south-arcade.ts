import { arched, balcony, bays, hipOver, plate, prism, railing, sash, voussoirs } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import { balustrade, cover, front, panes, urn, type Fit } from '../parade';
import { bench, cafeTable, pot, spill } from '../props';
import type { Brush, Deck, P2, Part } from '../section';
import { way } from './north-kit';
import { M } from '../shaders';

const LEAF = ['#7f9c5c', '#93ab62', '#6c8a55'];
/** A frame along a front, its floor level with the footpath at the higher end, and how long the front is. */
const facing = ([ax, az]: P2, [bx, bz]: P2, up = 0): [Frame, number] => [Frame.wall(ax, az, bx, bz, Math.max(ground(ax, az), ground(bx, bz)) + up), Math.hypot(bx - ax, bz - az)];
/** Points on part of an ellipse, in degrees. */
const arc = (x: number, y: number, rx: number, ry: number, a: number, b: number, n = 12): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const solid = (b: Brush, f: Frame, plan: P2[], top: number) => b.solids.push({ p: plan.map(([x, z]): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; }), top: f.oy + top });
const lid = (m: Mesher, f: Frame, plan: P2[], y: number, c: string, kind: number = M.RENDER) => m.poly(plan.map(([x, z]) => f.at(x, y, z)), c, kind, undefined, [0, 1, 0]);

// ── 332: the Institute Arcade ───────────────────────────────────────────────
const A332: P2 = [-598.6, -175.6], E332: P2 = [-619.5, -180.2];
/** Its way in: the true height of the doorstep, and the slope under the five steps to it, which keeps just below them. */
const DOOR = 15.69, U332 = way(A332, E332), step = (t: number, z: number): P2 => [A332[0] + U332[0] * t - U332[1] * z, A332[1] + U332[1] * t + U332[0] * z];
const STEPS: Deck = { level: 1, p: [step(8.1, 1.65), step(8.1, 0), step(11.9, 0), step(11.9, 1.65)], line: [[...step(10, 1.65), DOOR - 0.88], [...step(10, 0.53), DOOR - 0.22], [...step(10, 0.36), DOOR - 0.02]] };
const BODY = '#ece2c9', PALE = '#f8f1df', SHADE = '#ddcfb0', WINE = '#8c4a4a', GREEN = '#4d6a58';
/** All swags, pilasters and pediments, with a lane of shops through the middle. */
function* arcade(b: Brush) {
  const [f, W] = facing(A332, E332), m = b.chunks.at(-609, -170), D = 18, plan: P2[] = [[0, 0], [W, 0], [W, -D], [0, -D]];
  prism(m, f, plan, -3, 10.3, BODY, M.RENDER); lid(m, f, plan, 10.2, '#c9ccc9'); solid(b, f, plan, 11);
  // Four roofs in a row behind the parapet.
  for (let k = 0; k < 4; k++) {
    const x0 = 0.4 + (k * (W - 0.8)) / 4, x1 = x0 + (W - 0.8) / 4, x = (x0 + x1) / 2, P = (u: number, y: number, z: number) => f.at(u, y, z);
    m.poly([P(x0, 10.25, -1), P(x, 11.6, -1), P(x, 11.6, 0.4 - D), P(x0, 10.25, 0.4 - D)].reverse(), '#b9bfc0', M.IRON); m.poly([P(x1, 10.25, 0.4 - D), P(x, 11.6, 0.4 - D), P(x, 11.6, -1), P(x1, 10.25, -1)].reverse(), '#c6cbca', M.IRON);
    m.poly([P(x0, 10.25, -1), P(x1, 10.25, -1), P(x, 11.6, -1)], '#e2d8c0', M.RENDER); m.poly([P(x1, 10.25, 0.4 - D), P(x0, 10.25, 0.4 - D), P(x, 11.6, 0.4 - D)], '#e2d8c0', M.RENDER);
  }
  yield;
  // Along the front: a pavilion, two bays, the entrance, two wider bays, a pavilion.
  const cut = [0, 3.6, 8, 12, 17.2, W], out = [0.16, 0, 0.22, 0, 0.16];
  const strip = (x0: number, x1: number, y0: number, y1: number, z: number, c: string, kind: number = M.PLAIN) => m.box(f, x0, y0, 0, x1, y1, z, c, kind, y0 < 0 ? 'bd' : 'b');
  for (const i of [0, 2, 4]) strip(cut[i], cut[i + 1], -1.5, 10, out[i], BODY, M.RENDER);
  for (let i = 0; i < 5; i++) {
    const [x0, x1, o] = [cut[i], cut[i + 1], out[i]], e = i % 2 ? 0 : 0.05;
    strip(x0 - e, x1 + e, -1.5, 0.78, o + 0.1, WINE, M.RENDER); strip(x0 - e, x1 + e, 0.78, 0.9, o + 0.14, PALE);
    for (const [y, h, p] of [[4.95, 0.16, 0.16], [5.4, 0.2, 0.24], [9.35, 0.12, 0.12], [9.95, 0.2, 0.42], [9.75, 0.2, 0.28]]) strip(x0 - e, x1 + e, y, y + h, o + p, PALE);
    // Little blocks under the cornice.
    for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.5) m.box(f, x, 9.56, o, x + 0.18, 9.76, o + 0.3, SHADE, M.PLAIN, 'bt');
  }
  yield;
  // Banded piers at every change of plane, with a diamond on each at the spring of the arches.
  const pier = (x: number, o: number) => {
    for (let y = 0.92, k = 0; y < 4.85; y += 0.42, k++) m.box(f, x - (k % 2 ? 0.27 : 0.32), y, 0, x + (k % 2 ? 0.27 : 0.32), y + 0.37, o + 0.14, k % 2 ? BODY : PALE, M.RENDER, 'b');
    for (const [y0, y1, w, p] of [[5.6, 5.95, 0.325, 0.2], [5.95, 8.85, 0.27, 0.12], [8.85, 9.35, 0.33, 0.24]]) m.box(f, x - w, y0, 0, x + w, y1, o + p, PALE, M.RENDER, 'b');
    m.poly([f.at(x, 3.05, o + 0.17), f.at(x + 0.24, 3.36, o + 0.17), f.at(x, 3.67, o + 0.17), f.at(x - 0.24, 3.36, o + 0.17)], '#c98f5f', M.PLAIN);
    for (const y of [6.4, 7.1, 7.8]) m.box(f, x - 0.13, y, 0, x + 0.13, y + 0.45, o + 0.15, SHADE, M.PLAIN, 'b');
  };
  for (const [x, o] of [[0.36, 0.16], [3.26, 0.16], [8.36, 0.22], [11.64, 0.22], [17.56, 0.16], [W - 0.36, 0.16]]) { pier(x, o); yield; }
  // A window in a moulded surround: a hood on brackets, and a swag on the panel below.
  const grand = (x: number, y: number, w: number, h: number, o: number, up: boolean) => {
    const s = w / 2 + 0.17;
    m.box(f, x - s, y - 0.1, o, x + s, y + h + 0.16, o + 0.07, PALE, M.PLAIN, 'b');
    panes(m, f, x - w / 2, y, x + w / 2, y + h, w > 1.1 ? 2 : 1, 2, GREEN, M.GLASS, o + 0.075);
    m.box(f, x - s - 0.1, y - 0.24, o, x + s + 0.1, y - 0.08, o + 0.22, PALE, M.PLAIN, 'b');
    m.box(f, x - s - 0.12, y + h + 0.36, o, x + s + 0.12, y + h + 0.5, o + 0.3, PALE, M.PLAIN, 'b'); m.box(f, x - s, y + h + 0.16, o, x + s, y + h + 0.36, o + 0.05, SHADE, M.PLAIN, 'b');
    for (const e of [-1, 1]) m.box(f, x + e * (s - 0.02) - 0.07, y + h + 0.06, o, x + e * (s - 0.02) + 0.07, y + h + 0.36, o + 0.22, PALE, M.PLAIN, 'b');
    if (up) for (let i = 0; i < 6; i++) { const t = -1 + i / 3, r = (q: number) => f.at(x + q * (s - 0.12), y - 0.34 - 0.2 * (1 - q * q), o + 0.05); m.rod(r(t), r(t + 1 / 3), 0.055, 0.055, PALE, 4); }
    else m.box(f, x - w / 2, 0.2, o, x + w / 2, 0.62, o + 0.115, '#4b4644', M.BARS, 'b');
  };
  for (const x of [4.75, 6.85]) { grand(x, 1.65, 1, 2.35, 0, false); grand(x, 6.35, 1, 2.2, 0, true); yield; }
  for (const x of [13.35, 15.85]) { grand(x, 1.65, 1.4, 2.35, 0, false); grand(x, 6.35, 1.4, 2.2, 0, true); yield; }
  // The east pavilion: a pair of small arches, and a pair of narrow windows over them.
  for (const x of [1.2, 2.4]) { arched(m, f, x, 1.6, 0.72, 2.45, 0.17, GREEN, { bars: 2, sill: PALE, edge: 0.05 }); voussoirs(m, f, x, 1.6, 0.8, 2.49, 0.2, PALE, 0.18); grand(x, 6.35, 0.62, 2.2, 0.16, true); }
  yield;
  // The west pavilion: a shop under one wide arch, and a window in three lights.
  const X = (cut[4] + W) / 2;
  arched(m, f, X, 0.95, 2, 3.3, 0.17, GREEN, { bars: 2, edge: 0.08, sill: PALE }); voussoirs(m, f, X, 0.95, 2.16, 3.38, 0.2, PALE, 0.26);
  m.box(f, X - 1.25, 6.05, 0.16, X + 1.25, 8.75, 0.25, PALE, M.PLAIN, 'b'); for (const [a, e] of [[-1.08, -0.62], [-0.5, 0.5], [0.62, 1.08]]) panes(m, f, X + a, 6.6, X + e, 8.55, 1, 2, GREEN, M.GLASS, 0.255);
  balustrade(m, f, X - 1.2, X + 1.2, 5.62, 0.75, 0.5, PALE); m.box(f, X - 1.4, 8.75, 0.16, X + 1.4, 8.92, 0.5, PALE, M.PLAIN, 'b'); plate(m, f, [[X - 1.4, 8.92], [X + 1.4, 8.92], [X, 9.45]], 0.16, 0.42, PALE);
  yield;
  // The way in: red doors under a fanlight, dressed stones, and its name bent round the arch.
  const C = 10, S = 3.05, R = 1.2, SILL = DOOR - f.oy;
  arched(m, f, C, SILL, R * 2, S - SILL + R, 0.24, PALE, { door: '#a03c40', edge: 0.1, bars: 4 });
  voussoirs(m, f, C, SILL, R * 2 + 0.16, S - SILL + R + 0.08, 0.3, PALE, 0.22);
  const band = arc(C, S, R + 0.72, R + 0.72, 24, 156, 14), inner = arc(C, S, R + 0.3, R + 0.3, 24, 156, 14);
  for (let i = 0; i < 14; i++) m.poly([f.at(...inner[i], 0.41), f.at(...band[i], 0.41), f.at(...band[i + 1], 0.41), f.at(...inner[i + 1], 0.41)], '#f3e9d0', M.PLAIN);
  for (let i = 0; i < 14; i++) m.rod(f.at(...band[i], 0.38), f.at(...band[i + 1], 0.38), 0.07, 0.07, PALE, 5);
  [...'INSTITUTE ARCADE'].forEach((ch, i) => {
    if (ch === ' ') return;
    const a = (147 - i * 7.6) * (Math.PI / 180), r = R + 0.51, cx = C + Math.cos(a) * r, cy = S + Math.sin(a) * r, u = Math.sin(a), v = -Math.cos(a);
    const tilt: Frame = Object.create(f, { at: { value: (x: number, y: number, z: number): V3 => f.at(cx + x * u - y * v, cy + x * v + y * u, z) } });
    b.signs.add(tilt, 0, -0.17, 0.425, 0.24, 0.34, ch, '#f3e9d0', '#7d3b3b', true);
  });
  for (let k = 0; k < 5; k++) m.box(f, C - 1.9 + k * 0.05, -1.5, 0.2, C + 1.9 - k * 0.05, SILL - (4 - k) * 0.164, 1.65 - k * 0.28, mixHex(WINE, '#c08a80', 0.25 + (k % 2) * 0.1), M.RENDER, 'bd');
  yield;
  // Over it a round-headed window behind balusters, a pediment on brackets, and a broken one on the skyline.
  arched(m, f, C, 6.5, 1.3, 2.3, 0.24, GREEN, { bars: 2, edge: 0.06 }); voussoirs(m, f, C, 6.5, 1.42, 2.36, 0.3, PALE, 0.2);
  balustrade(m, f, C - 1.15, C + 1.15, 5.62, 0.78, 0.62, PALE);
  for (const s of [-1, 1]) { m.box(f, C + s * 1.12 - 0.12, 6.4, 0.2, C + s * 1.12 + 0.12, 8.9, 0.42, PALE, M.RENDER, 'b'); m.box(f, C + s * 1.12 - 0.15, 8.75, 0.2, C + s * 1.12 + 0.15, 9.15, 0.6, SHADE, M.PLAIN, 'b'); }
  plate(m, f, [[C - 1.55, 9.12], [C + 1.55, 9.12], [C + 1.55, 9.26], [C, 9.92], [C - 1.55, 9.26]], 0.2, 0.68, PALE);
  // Balustrades and piers along the top.
  for (const [i, x0, x1] of [[0, 0.7, 2.9], [1, 3.8, 7.8], [3, 12.2, 17], [4, 17.95, W - 0.72]]) { balustrade(m, f, x0, x1, 10.15, 0.95, out[i] + 0.2, PALE); yield; }
  for (const [x, o] of [[0.36, 0.16], [3.26, 0.16], [8.36, 0.22], [11.64, 0.22], [17.56, 0.16], [W - 0.36, 0.16]]) { m.box(f, x - 0.3, 10.15, -0.2, x + 0.3, 11.2, o + 0.26, BODY, M.RENDER, 'd'); m.box(f, x - 0.38, 11.2, -0.26, x + 0.38, 11.36, o + 0.34, PALE, M.PLAIN); urn(m, f, x, 11.36, 0.1, PALE, 0.85); }
  m.box(f, 8.7, 10.15, -0.2, 11.3, 11.9, 0.4, BODY, M.RENDER, 'd'); m.box(f, 8.6, 11.9, -0.26, 11.4, 12.06, 0.52, PALE, M.PLAIN);
  for (const s of [-1, 1]) { const a = arc(C, 11.9, 1.45, 1.35, 90 - s * 90, 90 - s * 22, 6); plate(m, f, s > 0 ? [[C + 0.45, 12.06], ...a] : [...a.reverse(), [C - 0.45, 12.06]].map(([x, y]): P2 => [x, y]), -0.1, 0.4, PALE); }
  m.blob(f.at(C, 12.6, 0.15), [0.28, 0.5, 0.28], PALE, 2, 0, 8);
  yield;
  for (const s of [-1, 1]) { const p = f.at(C + s * 2.25, 0, 0.7); pot(b, p[0], ground(p[0], p[2]), p[2], 0.34, LEAF, '#a8685a'); b.discs.push([p[0], p[2], 0.35]); }
}

// ── 338–340: the Atrium ─────────────────────────────────────────────────────
const A338: P2 = [-629.1, -182.4], E338: P2 = [-649, -186.8];
/** A timber verandah two floors high out to the kerb, with an arch in the middle of its roof and a red rail. */
function* atrium(b: Brush) {
  const [f, W] = facing(A338, E338), m = b.chunks.at(-640, -172), TIMBER = '#5c6b7c', RED = '#b5483e', GREY = '#dcdcd4', plan: P2[] = [[0, 0], [W, 0], [W, -30], [0, -30]], mid = W / 2;
  prism(m, f, plan, -3, 7.6, GREY, M.RENDER); lid(m, f, plan, 7.55, '#e4e4de'); solid(b, f, plan, 9.6);
  const E = Frame.wall(...(([x, , z]): P2 => [x, z])(f.at(W, 0, 0)), ...(([x, , z]): P2 => [x, z])(f.at(W, 0, -30)), f.oy); // its brick side, over the garden next door
  m.box(E, 0, -3, 0, 30, 9.4, 0.04, '#c07a58', M.BRICK, 'bd'); bays(m, E, 9, 29, 4.2, 'w..w.w', { trim: '#eae6da', door: '#4f5b69', up: true });
  // The top floor steps up to a curved crest.
  const top: P2[] = [[0.6, -4], [W - 0.6, -4], [W - 0.6, -27], [0.6, -27]]; prism(m, f, top, 7, 10.1, GREY, M.RENDER); lid(m, f, top, 10, '#d8dad6');
  const g = new Frame(...f.at(0, 0, -4), f.ux, f.uz);
  bays(m, g, 1.2, W - 1.2, 7.75, 'ww.w.ww', { trim: '#f1efe6', door: TIMBER, up: true, high: 1.15 });
  plate(m, g, [[mid - 4.6, 10], [mid + 4.6, 10], [mid + 4.6, 10.7], [mid + 2.6, 10.7], ...arc(mid, 10.9, 2.3, 1.25, 0, 180), [mid - 2.6, 10.7], [mid - 4.6, 10.7]], -0.25, 0.04, GREY, M.RENDER);
  for (const [x0, x1, y] of [[0.5, mid - 4.6, 10.05], [mid + 4.6, W - 0.5, 10.05], [mid - 4.7, mid - 2.5, 10.7], [mid + 2.5, mid + 4.7, 10.7]]) m.box(g, x0, y, -0.3, x1, y + 0.12, 0.1, '#f1efe6', M.PLAIN);
  yield;
  // Shops on the ground floor either side of the way in, a gallery at the west end.
  m.box(f, 0, -0.6, 0, W, 3.7, 0.03, '#c9cbc6', M.RENDER, 'bd');
  for (const [p, q, c, door, fit] of [[0.02, 0.2, '#2f3238', 0.9, 'clothes'], [0.22, 0.4, '#3a4048', 0.1, 'glasses'], ] as [number, number, string, number, Fit][]) front(m, f, p * W, q * W, { c, door, fit, stall: '#59636d' });
  // The gallery: three black windows over a tiled sill and a bench, a smile in two of them, and a red door.
  front(m, f, 0.62 * W, 0.92 * W, { c: '#26282d', door: -1, fit: 'cards', tiles: ['#3a3d43', '#2b2d32'] }); bays(m, f, 0.935 * W, W - 0.05, 0, 'd', { trim: '#a9473f', door: '#c04a42' });
  for (const [t, c, ink] of [[0.685, '#ee8a3c', '#4a2f2a'], [0.86, '#d8578f', '#f8e4ec']] as const) {
    const x = t * W, y = 1.62, z = 0.15, r = 0.42; m.box(f, x - 0.62, 0.98, 0.1, x + 0.62, 2.28, z, c, M.PLAIN); for (const e of [-0.17, 0.17]) m.blob(f.at(x + e, y + 0.13, z + 0.01), [0.05, 0.08, 0.02], ink, 1, 0, 6);
    for (let i = 0; i < 8; i++) { const a = Math.PI * (1.14 + i * 0.09), n = Math.PI * (1.14 + (i + 1) * 0.09); m.rod(f.at(x + Math.cos(a) * r, y + 0.08 + Math.sin(a) * r * 0.8, z + 0.01), f.at(x + Math.cos(n) * r, y + 0.08 + Math.sin(n) * r * 0.8, z + 0.01), 0.028, 0.028, ink, 4); }
  }
  { const p = f.at(0.77 * W, 0, 0.5); bench(m, p[0], p[2], Math.atan2(f.ux, -f.uz), 2.2, '#33363c', '#33363c', false); }
  arched(m, f, mid + 0.2, 0.02, 2.3, 2.78, 0.05, '#eceade', { edge: 0.14, bars: 4, kind: M.SHOP, door: '#4a4e55' }); m.box(f, mid - 1.85, 2.84, 0.02, mid + 2.25, 3.42, 0.1, '#efe9d6', M.PLAIN); b.signs.add(f, mid + 0.2, 3.1, 0.115, 3.9, 0.3, 'THE ATRIUM BUSINESS CENTRE', '#efe9d6', '#3f4a58'); b.signs.add(f, mid + 0.2, 2.86, 0.115, 3, 0.24, '340 Darling Street Balmain', '#efe9d6', '#3f4a58');
  for (const s of [-1, 1]) { const x = mid + 0.2 + s * 1.5; m.rod(f.at(x, 2.02, 0.03), f.at(x, 2.02, 0.28), 0.025, 0.025, '#33363c', 4); m.blob(f.at(x, 2.18, 0.28), [0.15, 0.17, 0.15], '#8fc0a0', 1, 0, 8); }
  bays(m, f, 0.4, W - 0.4, 4.15, 'ffwffwff', { trim: '#eceade', door: '#4f5b69', dark: '#4f5b69', up: true });
  yield;
  // The verandah
  const [e] = balcony(m, f, [[0, 0], [W, 0]], { d: 3.4, y: 4, iron: RED, railc: TIMBER, rail: M.LATTICE, high: 1.05, edge: TIMBER, fascia: 0.46, foot: -0.8, timber: true, post: TIMBER, brace: TIMBER, roof: { c: '#d5dad6', kind: M.IRON, y: 8.1, drop: 0.7 }, every: 2.95 });
  const n = Math.round(W / 2.95);
  for (let k = 0; k <= n; k++) { const x = (W * k) / n, p = e.g.at(x, 0, 0), y = ground(p[0], p[2]) - f.oy; m.box(e.g, x - 0.17, y - 0.2, -0.17, x + 0.17, y + 0.95, 0.17, TIMBER, M.PLAIN, 'd'); m.box(e.g, x - 0.12, 4.02, -0.12, x + 0.12, 5.25, 0.12, TIMBER, M.PLAIN, 'd'); b.discs.push([p[0], p[2], 0.2]); }
  yield;
  // The arch: a barrel of iron from the wall out to a broad curved board.
  const H = 3.15, base = 7.25, hoop = arc(mid, base, H, 2.5, 0, 180, 12), under = arc(mid, base, H - 0.42, 2.08, 0, 180, 12), back = new Frame(...f.at(0, 0, 0), f.ux, f.uz);
  for (let i = 0; i < 12; i++) {
    m.poly([back.at(...hoop[i], 3.75), back.at(...hoop[i + 1], 3.75), back.at(...hoop[i + 1], -4), back.at(...hoop[i], -4)].reverse(), '#cfd5d1', M.IRON);
    m.poly([f.at(...under[i], 3.72), f.at(...hoop[i], 3.72), f.at(...hoop[i + 1], 3.72), f.at(...under[i + 1], 3.72)], TIMBER, M.PLAIN);
    m.poly([f.at(...under[i], 3.72), f.at(...under[i + 1], 3.72), f.at(...under[i + 1], 3.55), f.at(...under[i], 3.55)], mixHex(TIMBER, '#2b2d32', 0.2), M.PLAIN);
    m.rod(f.at(...hoop[i], 3.74), f.at(...hoop[i + 1], 3.74), 0.06, 0.06, '#e4e2d8', 5);
  }
  plate(m, f, [[mid - H + 0.4, base], [mid + H - 0.4, base], ...under.slice(1, -1)], 3.5, 3.56, '#e3e2d8', M.BOARD);
  for (const x of [-1.5, 0, 1.5]) m.box(f, mid + x - 0.06, base, 3.56, mid + x + 0.06, base + 2.02 * Math.sqrt(1 - (x / 2.73) ** 2), 3.66, TIMBER, M.PLAIN, 'bd');
  m.box(f, mid - H, base - 0.24, 3.3, mid + H, base + 0.04, 3.76, TIMBER, M.PLAIN);
  yield;
  // Ferns hung along the balcony, and the gallery's sign on its bracket.
  for (const x of [2.2, 5.1, 13.6, 16.4, 18.6]) { const p = f.at(x, 0, 3.15), y = f.oy + 6.35 - ground(p[0], p[2]); m.rod(f.at(x, 6.5, 3.15), f.at(x, 7.4, 3.15), 0.012, 0.012, '#6b6f70', 3); spill(b, p[0], p[2], y, [0.42, 0.42, 0.36], LEAF, 14, 0.28); }
  { // read from both ways along the footpath
    const x = W - 0.75, y = 2.72; m.rod(f.at(x, 3.42, 0.9), f.at(x, 3.42, 2.9), 0.025, 0.025, '#33363c', 5); for (const z of [1.1, 2.7]) m.rod(f.at(x, 3.42, z), f.at(x, y + 0.44, z), 0.014, 0.014, '#33363c', 3);
    for (const s of [1, -1]) { const p = f.at(x + s * 0.03, 0, s > 0 ? 2.8 : 1), q = f.at(x + s * 0.03, 0, s > 0 ? 1 : 2.8), g = Frame.wall(p[0], p[2], q[0], q[2], f.oy); m.box(g, 0, y, -0.03, 1.8, y + 0.46, 0, '#f4f1e8', M.PLAIN); m.box(g, s > 0 ? 0 : 1.48, y, 0, s > 0 ? 0.32 : 1.8, y + 0.46, 0.012, '#d8578f', M.PLAIN, 'b'); b.signs.add(g, s > 0 ? 1.06 : 0.74, y + 0.04, 0.015, 1.3, 0.38, 'PUNCH', '#f4f1e8', '#26282d'); }
  }
  for (const x of [3.2, 15]) { const p = f.at(x, 0, 1.5); cafeTable(m, p[0], p[2], { top: '#4c5058', chairs: [0.4, 3.5], tone: '#4c5058' }); b.discs.push([p[0], p[2], 0.55]); }
}

// ── 344: a terrace behind a garden ──────────────────────────────────────────
const YARD = 18.62, A344: P2 = [-658.9, -189], E344: P2 = [-668.2, -191.1];
const W344 = Math.hypot(E344[0] - A344[0], E344[1] - A344[1]), S0 = 3.5, S1 = 5, U344 = way(A344, E344);
/** A spot in the garden: `t` metres west along its front, `d` back from the footpath. */
const plot344 = (t: number, d: number): P2 => [A344[0] + U344[0] * t + U344[1] * d, A344[1] + U344[1] * t - U344[0] * d];
const lawn = (...p: P2[]): Deck => ({ level: 1, p: p.map(([t, d]) => plot344(t, d)), line: [[...A344, YARD], [...E344, YARD]] });
const GARDEN: Deck[] = [
  lawn([0.05, 0.4], [S0, 0.4], [S0, 7.6], [0.05, 7.6]), lawn([S1, 0.4], [W344 - 0.05, 0.4], [W344 - 0.05, 7.6], [S1, 7.6]), lawn([S0, 1.7], [S1, 1.7], [S1, 7.6], [S0, 7.6]),
  { level: 1, p: [plot344(S0, 0), plot344(S1, 0), plot344(S1, 1.7), plot344(S0, 1.7)], line: [[...plot344(4.2, 0), YARD - 1.02], [...plot344(4.2, 1.7), YARD - 0.17]] },
];
/** The church hall's garden: white pickets on a big-block sandstone wall, and steps up through it between white handrails. */
function* garden(b: Brush) {
  const f = Frame.wall(...A344, ...E344, YARD), W = W344, m = b.chunks.at(-664, -188), WHITE = '#f1efe6';
  for (const [x0, x1] of [[0.12, S0], [S1, W]]) {
    m.box(f, x0, -1.7, -0.42, x1, 0, 0, '#d0b58a', M.STONE, 'd'); m.box(f, x0 - 0.02, 0, -0.46, x1 + 0.02, 0.1, 0.05, '#dcc7a2', M.RENDER);
    railing(m, f.at(x0 + 0.08, 0.1, -0.2), f.at(x1 - 0.08, 0.1, -0.2), 0.95, WHITE, M.PICKET);
    for (let x = x0 + 0.08; x <= x1; x += (x1 - x0 - 0.16) / Math.max(1, Math.round((x1 - x0) / 2.4))) m.box(f, x - 0.06, 0.1, -0.26, x + 0.06, 1.19, -0.14, WHITE, M.PLAIN, 'd');
    solid(b, f, [[x0, 0], [x1, 0], [x1, -0.42], [x0, -0.42]], 0.1);
  }
  yield;
  for (let k = 0; k < 6; k++) m.box(f, S0, -1.7, -2.1, S1, 0.02 - (5 - k) * 0.17, -k * 0.34, k % 2 ? '#d8c39c' : '#cbb287', M.RENDER, 'bdlr');
  for (const [x, o] of [[S0, -0.24], [S1, 0.24]]) {
    m.box(f, Math.min(x, x + o), -1.7, -2.1, Math.max(x, x + o), 0.02, -0.4, '#cdb184', M.STONE, 'd'); b.segs.push([...plot344(x - o * 0.3, 0), ...plot344(x - o * 0.3, 2.1)]);
    // The pickets turn in beside the steps, and a painted rail runs down to the footpath.
    railing(m, f.at(x + o / 2, 0.1, -0.2), f.at(x + o / 2, 0.1, -2), 0.95, WHITE, M.PICKET);
    const h = (d: number, y: number): V3 => f.at(x - o * 0.3, y, -d); m.rod(h(-0.15, 0.02), h(1.85, 0.95), 0.05, 0.05, WHITE, 5); for (const [d, y0, y1] of [[-0.05, -1.05, 0.08], [1.8, 0, 1.02]]) m.box(f, x - o * 0.3 - 0.045, y0, -d - 0.045, x - o * 0.3 + 0.045, y1, -d + 0.045, WHITE, M.PLAIN, 'd');
  }
  // A timber plaque on the stones, and the congregation's board on the pickets.
  m.box(f, 1.75, -0.62, 0, 3.05, -0.2, 0.04, '#6d5a44', M.BOARD, 'b'); m.box(f, 1.82, -0.55, 0.04, 2.98, -0.27, 0.052, '#7f6a50', M.PLAIN, 'b');
  m.box(f, 5.7, 0.3, -0.17, 7.2, 1.12, -0.12, '#f7f5ee', M.PLAIN); b.signs.add(f, 6.45, 0.6, -0.105, 1.4, 0.24, 'BALMAIN', '#f7f5ee', '#33363c'); b.signs.add(f, 6.45, 0.34, -0.105, 1.4, 0.24, 'UNITING CHURCH', '#f7f5ee', '#33363c'); plate(m, f, arc(6.45, 0.97, 0.11, 0.11, 0, 330, 11), -0.13, -0.105, '#b8433c');
  yield;
  // Tables outside for whoever's in, and a plain white cross on the balcony.
  for (const [t, d, a] of [[2.2, 3.1, 0.4], [6.3, 2.6, 1.3]]) { const p = plot344(t, d); cafeTable(m, ...p, { top: '#efece2', chairs: [a, a + 2.1, a + 4.2], tone: '#efece2', r: 0.4 }); b.discs.push([...p, 0.6]); }
  { const g = new Frame(-660.8, 18.9, -181, -0.977, -0.215); m.box(g, 2.85, 3.15, 1.92, 2.97, 4.35, 1.99, '#fbfaf4', M.PLAIN); m.box(g, 2.62, 3.85, 1.92, 3.2, 3.97, 1.985, '#fbfaf4', M.PLAIN); }
  yield;
  // A bushy small tree at the west end, all elbows.
  const s = 0.8, p = f.at(8.1, 0, -1.5), y = YARD; b.discs.push([p[0], p[2], 0.45]);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3, r = (0.7 + (i % 3) * 0.25) * s, j: V3 = [p[0] + Math.cos(a) * r * 0.6, y + 1.35 * s, p[2] + Math.sin(a) * r * 0.6], k: V3 = [p[0] + Math.cos(a) * r * 1.5, y + (2.3 + (i % 2) * 0.5) * s, p[2] + Math.sin(a) * r * 1.5];
    m.rod([p[0], y - 0.4, p[2]], j, 0.12 * s, 0.08 * s, '#8d8073', 5); m.rod(j, k, 0.08 * s, 0.05 * s, '#968a7c', 5);
    b.leaves.clump([k[0], k[1] + 0.35 * s, k[2]], [0.95 * s, 0.6 * s, 0.95 * s], 30, 0.4, [[96, 128, 74], [118, 150, 84], [80, 110, 64]], b.rand, 0.7);
  }
}

// ── 366: the corner of Montague Street ──────────────────────────────────────
/** The old Town Hall Hotel: cream below, brick above, twisted white columns, and a great red roof. */
function* hotel(b: Brush) {
  const [f, W] = facing([-716.7, -201.9], [-728.9, -204.7], 0.05), m = b.chunks.at(-725, -194), D = 18, CREAM = '#efe6cc', BROWN = '#7a5a48', WHITE = '#f6f2e6', BRICK = '#a08672', H = 7.2;
  const plan: P2[] = [[0, 0], [W, 0], [W - 0.45, -D], [0.2, -D]], wing: P2[] = [[0.6, -D], [W - 0.45, -D], [W - 0.9, -D - 17.4], [0.8, -D - 17]];
  prism(m, f, plan, -3, 3.75, CREAM, M.RENDER); prism(m, f, plan, 3.75, H, BRICK, M.BRICK); solid(b, f, plan, H + 1); hipOver(m, f, plan, H, 0.62, 0.65, '#b8573f', M.TILE, WHITE);
  prism(m, f, wing, -3, 3.9, '#d6d2c6', M.RENDER); lid(m, f, wing, 3.85, '#d9dad5'); solid(b, f, wing, 3.9); hipOver(m, f, [[4, -D - 3.4], [9.6, -D - 3.4], [9.7, -D - 10.4], [4.1, -D - 10.4]], 3.9, 0.45, 0.2, '#b8573f', M.TILE, WHITE);
  const p0 = f.at(W, 0, 0), p1 = f.at(W - 0.45, 0, -D), s = Frame.wall(p0[0], p0[2], p1[0], p1[2], f.oy);
  yield;
  // Tall brown-framed windows, a dark line round the wall, and the door on the corner.
  for (const [g, len, n] of [[f, W, 5], [s, D, 6]] as [Frame, number, number][]) {
    for (let k = 0; k < n; k++) { const x = (len * (k + 0.5)) / n, h = Math.min(1.05, len / n / 2 - 0.35); if (g === f && k === 3) { bays(m, g, x - 1, x + 1, 0, 'f', { trim: BROWN, door: BROWN, dark: BROWN }); continue; } panes(m, g, x - h, 0.85, x + h, 2.95, 3, 1, BROWN, M.SHOP); panes(m, g, x - h, 3.05, x + h, 3.5, 3, 1, BROWN); }
    m.box(g, 0, -1.2, 0, len, 0.42, 0.06, '#8d7663', M.RENDER, 'bd'); m.box(g, 0, 3.6, 0, len, 3.8, 0.12, '#6b5145', M.PLAIN, 'b'); m.box(g, 0, H - 0.3, 0, len, H, 0.3, WHITE, M.PLAIN, 'b'); m.box(g, 0, 4.2, 0, len, 4.32, 0.08, WHITE, M.PLAIN, 'b');
    yield;
  }
  cover(b, f, 0, W + 1.5, { d: 3.3, y: 3.15, deep: 0.62, c: '#4a4744', edge: '#3c3a3a', text: 'ORANGETHEORY  FITNESS', fg: '#ef9a55' }); cover(b, s, 0, 11, { d: 1.5, y: 3.15, deep: 0.62, c: '#4a4744', edge: '#3c3a3a', text: 'ORANGETHEORY', fg: '#ef9a55' });
  // The loggia: a deep shade behind barley-sugar columns.
  const x0 = 2.6, x1 = W - 2.6;
  m.box(f, x0, 4.2, 0, x1, 6.75, 0.03, '#77685c', M.BRICK, 'b'); bays(m, new Frame(...f.at(0, 0, 0.03), f.ux, f.uz), x0 + 0.2, x1 - 0.2, 4.2, 'fwf', { trim: WHITE, door: WHITE, dark: WHITE, up: true });
  m.box(f, x0 - 0.2, 4, 0, x1 + 0.2, 4.2, 0.95, WHITE, M.PLAIN, 'b'); m.box(f, x0 - 0.2, 6.65, 0, x1 + 0.2, 6.95, 0.95, WHITE, M.PLAIN, 'b');
  railing(m, f.at(x0, 4.2, 0.82), f.at(x1, 4.2, 0.82), 0.95, '#4a4240', M.BARS);
  for (let k = 0; k < 5; k++) {
    const x = x0 + ((x1 - x0) * k) / 4; m.box(f, x - 0.16, 4.2, 0.62, x + 0.16, 4.5, 0.94, WHITE, M.PLAIN); m.box(f, x - 0.16, 6.42, 0.62, x + 0.16, 6.66, 0.94, WHITE, M.PLAIN);
    for (const o of [0, Math.PI]) for (let i = 0; i < 9; i++) { const q = (j: number): V3 => f.at(x + Math.cos(o + j * 1.05) * 0.055, 4.5 + j * 0.2135, 0.78 + Math.sin(o + j * 1.05) * 0.055); m.rod(q(i), q(i + 1), 0.075, 0.075, WHITE, 4); }
  }
  for (const x of [1.3, W - 1.3]) sash(m, f, x, 4.75, 1.1, 1.65, 0, WHITE, { panes: 2, sill: WHITE });
  yield;
  // Along Montague Street, a white gable with curved shoulders.
  for (const x of [2, 4.4, 14.2, 16.4]) sash(m, s, x, 4.75, 1.05, 1.65, 0, WHITE, { panes: 2, sill: WHITE });
  const G = 9.3; plate(m, s, [[G - 3, 3.9], [G + 3, 3.9], [G + 3, 7.4], ...arc(G + 3, 8.9, 1.4, 1.5, -90, -180, 5), [G + 1.35, 9.3], ...arc(G, 9.3, 1.1, 0.95, 0, 180, 8), [G - 1.35, 9.3], ...arc(G - 3, 8.9, 1.4, 1.5, 0, -90, 5), [G - 3, 7.4]], -0.3, 0.1, WHITE, M.RENDER);
  bays(m, new Frame(...s.at(0, 0, 0.1), s.ux, s.uz), G - 2.6, G + 2.6, 4.2, 'www', { trim: BROWN, door: BROWN, up: true }); m.rod(s.at(G, 8.7, 0.1), s.at(G, 8.7, 0.16), 0.42, 0.42, '#c9b591', 14);
  const w0 = f.at(W - 0.45, 0, -D), w1 = f.at(W - 0.9, 0, -D - 17.4); bays(m, Frame.wall(w0[0], w0[2], w1[0], w1[2], f.oy), 1, 16.5, 0, 'w.dw.g', { trim: '#8d8a80', door: BROWN, dark: '#8a9296', lift: () => 0.05 });
}

export const ARCADE: Part = {
  decks: [STEPS, ...GARDEN],
  patches: [{ k: 'pave', p: [plot344(S0, 0), plot344(S1, 0), plot344(S1, 6.8), plot344(S0, 6.8)] }],
  marks: [{ x: -609, z: -177.9, at: 'The Institute Arcade' }, { x: -639, z: -184.6, at: '338–340 Darling Street' }, { x: -722.8, z: -203.3, at: '366 Darling Street' }],
  plans: [
    { p: [A332, E332, [-623.4, -162.6], [-602.5, -158]], c: '#c0c5c4' },
    { p: [A338, E338, [-655.4, -157.4], [-635.5, -153]], c: '#d8dad6' },
    { p: [[-716.7, -201.9], [-728.9, -204.7], [-732.2, -187], [-720.6, -184.3]], c: '#b8573f' }, { p: [[-721, -184.4], [-732.2, -187], [-735.7, -169.8], [-724.8, -167.4]], c: '#d9dad5' },
  ],
  *build(b) { yield* arcade(b); yield; yield* atrium(b); yield; yield* garden(b); yield; yield* hotel(b); },
};
