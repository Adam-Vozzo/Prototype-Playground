import { bays, bullnose, chimney, crest, plate, voussoirs } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import { balustrade, cover, front, panes, plan, shop, urn } from '../parade';
import { bench, cafeTable, chair, pot, wheelieBin } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { along, bins, clear, cooler, corbels, deep, eaves, fanlight, hang, marks, picnic, put, spread, surround, tail, ticket, way, type Built, type Fronted } from './north-kit';

// Darling Street, north side, from Church Street west to the corner of Rowntree Street.
const STREET: P2 = way([-721.1, -222.9], [-583.7, -192.4]), OUT: P2 = [-STREET[1], STREET[0]];
/** Which way the lots run back: by Church Street, by Phillip Street, and by Short and Rowntree Streets. */
const CHURCH = way([-592.6, -194.3], [-582.4, -216.7]), PHILLIP = way([-622.7, -200.5], [-610.3, -229.2]), SHORT = way([-664.1, -210], [-654.8, -240.9]);
const off = (a: P2, s: number, d: number): P2 => along(along(a, STREET, s), OUT, d);
const A323: P2 = [-597, -195.2], A325: P2 = [-603.4, -196.5], A327: P2 = [-609.7, -197.8], A329: P2 = [-613.7, -198.7], A331: P2 = [-618.1, -199.6], A333: P2 = [-622.7, -200.5];
const E335: P2 = [-634, -203.4], A335: P2 = [-639.1, -204.5], A337: P2 = [-643.9, -205.5], A339: P2 = [-649.3, -206.7], A341: P2 = [-654.6, -207.9], A345: P2 = [-664.1, -210], A347: P2 = [-671.5, -211.6];
const E349: P2 = [-681.9, -213.9], A351: P2 = [-691.6, -216.1], A353: P2 = [-697.4, -217.4], A355: P2 = [-703.5, -218.8], A357: P2 = [-709.1, -220.1], CORNER: P2 = [-721.1, -222.9];
const black = '#2f3136', brick = '#80615a', clay = '#a65d47', cement = '#a3968a';

/** A stem curling up a wall with leaves either side, in white iron. */
function vine(m: Mesher, f: Frame, x: number, y: number, h: number, flip: number) {
  const at = (t: number): [number, number] => [x + flip * Math.sin(t * 7) * 0.17, y + h * t];
  for (let i = 0; i < 9; i++) { const [a, b] = at(i / 9), [c, d] = at((i + 1) / 9); m.rod(f.at(a, b, 0.06), f.at(c, d, 0.06), 0.024, 0.024, '#eceae4', 4); if (i) for (const s of [-1, 1]) { const k = 0.13 + (i % 3) * 0.04; plate(m, f, [[a, b], [a + s * k, b + 0.06], [a + s * k * 1.5, b + 0.24], [a + s * k * 0.4, b + 0.17]], 0.04, 0.07, '#eceae4'); } }
}
/** A label mould: a flat drip over a window with short ears down its sides. */
function label(m: Mesher, f: Frame, x: number, y: number, w: number, c: string) { m.box(f, x - w / 2 - 0.2, y, 0, x + w / 2 + 0.2, y + 0.24, 0.16, c, M.PLAIN, 'b'); for (const s of [x - w / 2 - 0.2, x + w / 2]) m.box(f, s, y - 0.36, 0, s + 0.2, y, 0.14, c, M.PLAIN, 'bt'); }

// ── 335: the cream corner of Phillip Street ─────────────────────────────────
const cream = '#ebdfc4', gold = '#c8b88e', plum = '#6f3f3c', CORNICE = 7.9;
function no335(b: Brush, { f, w, m, r }: Built) {
  for (const x of [w * 0.275, w * 0.725]) label(m, f, x, 6.6, 1.1, gold);
  corbels(m, f, [0.3, 0.62, w / 2 - 0.16, w / 2 + 0.16, w - 0.62, w - 0.3], CORNICE - 0.28, 0.5, 0.2, gold);
  eaves(b, f.oy, [A335, E335, along(E335, PHILLIP, 5.4)], { d: 2.3, y: 3.05, deep: 0.78, c: '#7d739a', edge: '#4b3c74', names: [[0, 0.45, 'Aussie', 2.6], [1, 0.5, 'Aussie', 2.6]] });
  hang(b, f, w * 0.75, 'Aussie', '#4b3c74');
  // Round the corner: grey tiles and a window, then cream, with pairs of windows under label moulds.
  const len = 13;
  m.box(r, 0, -1.6, 0, 3.7, 3.1, 0.04, '#7f828a', M.RENDER, 'bd'); panes(m, r, 1, 0.7, 2.5, 2.55, 1, 2, '#4b4d53', M.SHOP, 0.04);
  bays(m, r, 0.6, 9.4, 4, 'WW', { trim: plum, door: plum, up: true, high: 1.9, sill: gold }); bays(m, r, 9.6, 12.4, 4, 'w', { trim: plum, door: plum, up: true, high: 1.9, sill: gold });
  for (const x of [2.8, 7.2]) label(m, r, x, 6.6, 1.7, gold); label(m, r, 11, 6.6, 1, gold);
  m.box(r, 8.4, 0.5, 0, 9, 1.6, 0.06, plum, M.PLAIN, 'b');
  m.box(r, -0.04, CORNICE - 0.12, -0.2, len, CORNICE + 0.1, 0.24, '#e2d5b6', M.PLAIN); m.box(r, 0, CORNICE - 0.28, 0, len, CORNICE - 0.12, 0.12, '#e2d5b6', M.PLAIN, 'b');
  corbels(m, r, [0.3, 0.62, 4.6, 4.92, 8.9, 9.22, 12.4, 12.7], CORNICE - 0.28, 0.5, 0.2, gold);
  balustrade(m, r, 0.4, 4.3, CORNICE + 0.1, 1.05, 0.02, cream); balustrade(m, r, 9.4, 12.6, CORNICE + 0.1, 1.05, 0.02, cream);
  m.box(r, 4.3, CORNICE + 0.1, -0.28, 9.4, CORNICE + 1.15, 0.04, cream, M.RENDER, 'd'); m.box(r, 4.7, CORNICE + 0.35, 0.04, 9, CORNICE + 0.9, 0.07, '#f3ead3', M.RENDER, 'b'); m.box(r, 4.2, CORNICE + 1.15, -0.34, 9.5, CORNICE + 1.28, 0.1, '#e2d5b6', M.PLAIN);
  for (const x of [4.3, 9.4, 12.8]) { m.box(r, x - 0.22, CORNICE + 0.1, -0.3, x + 0.22, CORNICE + 1.3, 0.07, cream, M.RENDER); urn(m, r, x, CORNICE + 1.3, -0.12, '#e2d5b6'); }

  // Behind, a lower wing goes down the hill: three floors of the same windows by the end of it.
  const p: P2[] = [[-634.7, -215], along(E335, PHILLIP, len), along(E335, PHILLIP, 26), [-629.9, -229.2]], q = shop(b, { p, h: 7, floor: f.oy, wc: cream, trim: '#e2d5b6', rc: '#cf8a5c', fronts: [] }).r, o = { trim: plum, door: plum, up: true, sill: gold };
  bays(m, q, 0.5, 12.6, 3.4, 'WWw', { ...o, high: 1.75 }); bays(m, q, 0.5, 12.6, -0.6, 'pWW', { ...o, high: 1.75, dark: plum });
  for (const y of [5.85, 1.85]) for (const [x, W] of [[2.5, 1.7], [6.55, 1.7], [10.6, 1]] as const) if (y > 2 || x > 3) label(m, q, x, y, y < 2 && x > 10 ? 1.7 : W, gold);
  m.box(q, 0, 6.6, 0, 13, 6.85, 0.18, '#e2d5b6', M.PLAIN, 'b'); corbels(m, q, spread(0.4, 12.6, 5), 6.6, 0.4, 0.16, gold);
  m.box(q, 0, 7, -0.24, 13, 7.75, 0.02, cream, M.RENDER, 'd'); m.box(q, -0.03, 7.75, -0.3, 13.03, 7.87, 0.08, '#e2d5b6', M.PLAIN);
  for (const x of [3, 9, 12.8]) m.blob(q.at(x, 8.05, -0.12), [0.2, 0.22, 0.2], '#e2d5b6', 1, 0, 8);
}

// ── 337–341: three brick shops, each with a great arched window ─────────────
function arch(m: Mesher, f: Frame, w: number, r: number, middle?: boolean) {
  const x = w / 2;
  fanlight(m, f, x, 3.6, r, middle ? '#8f8a93' : '#f1f0ea', 3, middle ? '#c4bdc6' : undefined);
  voussoirs(m, f, x, 3.6, 2 * r + 0.12, r + 0.36, 0.05, middle ? '#8f8a93' : '#a18f8a', 0.34);
  m.box(f, x - 0.14, 3.9 + r, 0.04, x + 0.14, 4.42 + r, 0.16, '#c7bbab', M.PLAIN, 'b');
  m.box(f, 0, 6.35, 0, w, 6.6, 0.16, cement, M.RENDER, 'b'); m.box(f, 0, 6.2, 0, w, 6.35, 0.08, cement, M.RENDER, 'b');
  if (middle) {
    m.box(f, x - 0.75, 4.1, 0.07, x + 0.75, 4.75, 0.12, '#eceae4', M.PLAIN, 'b'); panes(m, f, x - 0.68, 4.15, x + 0.68, 4.7, 2, 1, '#e4e2dc', M.GLASS, 0.1);
    m.poly([f.at(x - 0.95, 4.68, 0.75), f.at(x + 0.95, 4.68, 0.75), f.at(x + 0.95, 5.05, 0.1), f.at(x - 0.95, 5.05, 0.1)], '#dcd4d8', M.STRIPE);
    for (let i = 0; i < 5; i++) { const u = x + (i - 2) * 0.72, c = '#5c4642', q = Array.from({ length: 7 }, (_, k): P2 => [u + Math.cos((k * Math.PI) / 6) * 0.2, 7.3 + Math.sin((k * Math.PI) / 6) * 0.2]); plate(m, f, [[u, 6.85], [u + 0.2, 6.85], ...q, [u - 0.2, 6.85]], 0, 0.03, c); m.box(f, u - 0.27, 6.72, 0, u + 0.27, 6.84, 0.1, cement, M.PLAIN, 'b'); }
  }
}
/** A red brick pier with a domed cap, standing on the line between two shops. */
function pier(m: Mesher, f: Frame, x: number, top: number) {
  m.box(f, x - 0.25, 0, -0.27, x + 0.25, 3, 0.1, '#6b5a57', M.RENDER, 'bd'); m.box(f, x - 0.25, 3.6, -0.27, x + 0.25, top, 0.2, clay, M.BRICK, 'd');
  m.box(f, x - 0.34, 6.3, -0.34, x + 0.34, 6.65, 0.27, cement, M.PLAIN); m.box(f, x - 0.36, top, -0.4, x + 0.36, top + 0.14, 0.3, cement, M.PLAIN); m.box(f, x - 0.28, top + 0.14, -0.32, x + 0.28, top + 0.3, 0.22, clay, M.PLAIN); m.blob(f.at(x, top + 0.32, -0.05), [0.24, 0.2, 0.24], cement, 1, 0, 8);
}

// ── 343–345: dark grey, with a balustrade, a pediment and urns ──────────────
function no343(_: Brush, { f, w, m }: Built) {
  const dark = '#6b696f', stone = '#77757b';
  for (const x of [0.14, 0.38, 0.62, 0.86]) surround(m, f, x * w, 4.5, 1.05, 1.95, stone, 0.12, 0.2);
  corbels(m, f, [0.35, 0.75, w * 0.32, w * 0.32 + 0.4, w * 0.68 - 0.4, w * 0.68, w - 0.75, w - 0.35], 7.72, 0.62, 0.3, stone, 0.2);
  for (const [a, e] of [[1.2, 2.7], [3.9, 5.8], [7, 8.6]]) m.box(f, a, 7.25, 0, e, 7.5, 0.06, stone, M.PLAIN, 'b');
  m.box(f, w * 0.32, 8.1, -0.24, w * 0.68, 9.15, 0.085, '#62606a', M.RENDER, 'd'); crest(m, f, w / 2, 9.15, w * 0.38, 'tri', dark, stone);
  for (const x of [w * 0.32, w * 0.68]) { m.box(f, x - 0.22, 8.1, -0.3, x + 0.22, 9.4, 0.1, dark, M.RENDER, 'd'); m.box(f, x - 0.28, 9.4, -0.36, x + 0.28, 9.52, 0.16, stone, M.PLAIN); }
  urn(m, f, w * 0.68, 9.52, -0.1, '#3f4046', 1.1);
  panes(m, f, 0.5, 0.75, 1.2, 1.9, 1, 1, '#e2dfd7');
}

// ── 347: a bell gable on the corner of Short Street ─────────────────────────
function no347(b: Brush, { f, w, m, l }: Built) {
  const wall = '#838b9b', deepBlue = '#6f7788', paint = '#e7e2d5', len = 14;
  const half: P2[] = [[w / 2 - 0.5, 0], [w / 2 - 0.5, 0.25], [w * 0.36, 0.32], [w * 0.29, 0.52], [w * 0.235, 0.86], [w * 0.195, 1.22], [w * 0.15, 1.52], [w * 0.08, 1.72], [0, 1.8]];
  const P: P2[] = [[w / 2, 7.4], ...half.map(([x, y]): P2 => [w / 2 + x, 7.4 + y]), ...half.slice(0, -1).reverse().map(([x, y]): P2 => [w / 2 - x, 7.4 + y])];
  plate(m, f, P, -0.24, 0.02, wall, M.RENDER);
  for (let i = 2; i < P.length - 2; i++) m.rod(f.at(P[i][0], P[i][1], -0.1), f.at(P[i + 1][0], P[i + 1][1], -0.1), 0.09, 0.09, deepBlue, 5);
  m.box(f, 0.5, 7.2, 0, w - 0.5, 7.42, 0.3, deepBlue, M.PLAIN); for (const x of spread(0.75, w - 0.75, 19)) m.box(f, x - 0.08, 6.98, 0, x + 0.08, 7.2, 0.24, deepBlue, M.PLAIN, 'b');
  for (const x of [-0.24, 0, 0.24]) m.box(f, w / 2 + x - 0.05, 8.1, 0.02, w / 2 + x + 0.05, 8.75, 0.05, '#4d5361', M.PLAIN, 'b');
  for (const x of [0, w - 0.5]) { m.box(f, x, 6.6, -0.26, x + 0.2, 8.05, 0.16, wall, M.RENDER); m.box(f, x + 0.29, 6.6, -0.26, x + 0.49, 8.05, 0.16, wall, M.RENDER); m.box(f, x - 0.04, 6.5, 0, x + 0.54, 6.66, 0.22, deepBlue, M.PLAIN); m.box(f, x - 0.04, 8.05, -0.3, x + 0.54, 8.18, 0.2, deepBlue, M.PLAIN); }
  // Short Street side: cream below, blue above, a tall slot of a window, and a parapet that steps down past the chimney.
  m.box(l, 0, -2.6, 0, len, 3.3, 0.03, paint, M.RENDER, 'bd');
  panes(m, l, len - 3.1, 0.25, len - 1.9, 3, 1, 1, '#4b4a48', M.SHOP, 0.03); b.signs.add(l, len - 2.5, 3.05, 0.06, 1.1, 0.2, 'Witchery', paint, '#3a3b3d');
  for (const [x, W] of [[len - 3, 1.05], [len - 9.4, 0.7]]) { surround(m, l, x, 4.5, W, 1.95, '#8b93a3', 0.085, 0.1); panes(m, l, x - W / 2, 4.5, x + W / 2, 6.45, W > 1 ? 3 : 2, 2, '#f1f0ea'); }
  m.box(l, len - 5, 7.4, -0.25, len - 0.5, 8, 0.02, wall, M.RENDER, 'd'); m.box(l, len - 5.05, 8, -0.3, len - 0.45, 8.1, 0.07, deepBlue, M.PLAIN);
  plate(m, l, [[len - 7, 7.4], [len - 5, 7.4], [len - 5, 7.95], [len - 5.7, 7.72]], -0.24, 0.02, wall, M.RENDER);
  chimney(m, l, len - 8, -0.6, 7, 8.9, '#7d8595', M.RENDER);
  m.rod(l.at(len - 0.15, -0.3, 0.08), l.at(len - 0.15, 3.2, 0.08), 0.05, 0.05, '#f1f0ea', 5);
}

/** The gabled roof over 349 and 351, its ridge running back from the street. */
function ridged(m: Mesher, p: P2[], y: number, rise: number, c: string) {
  const V = ([x, z]: P2, h: number): V3 => [x, y + h, z], mid = (a: P2, e: P2): P2 => [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], [a, e, R, L] = p, F = mid(a, e), B = mid(R, L);
  m.poly([V(e, 0), V(R, 0), V(B, rise), V(F, rise)], c, M.TILE); m.poly([V(L, 0), V(a, 0), V(F, rise), V(B, rise)], c, M.TILE); m.poly([V(R, 0), V(L, 0), V(B, rise)], '#d9d9d0', M.RENDER); m.rod(V(F, rise), V(B, rise), 0.1, 0.1, mixHex(c, '#fff0dc', 0.3), 5);
}
function no349(b: Brush, { f, w, m, r }: Built) {
  const wall = '#eef0ea', green = '#5e9264';
  plate(m, f, [[w / 2, 6.7], [w - 1.15, 6.7], [w - 1.15, 7], [w / 2, 9.1], [1.15, 7], [1.15, 6.7]], -0.24, 0, wall, M.RENDER);
  m.rod(f.at(w - 1.15, 7.04, -0.1), f.at(w / 2, 9.14, -0.1), 0.08, 0.08, '#7fa181', 4); m.rod(f.at(w / 2, 9.14, -0.1), f.at(1.15, 7.04, -0.1), 0.08, 0.08, '#7fa181', 4);
  for (const x of [0, w - 1.15]) { m.box(f, x, 6.65, -0.5, x + 1.15, 7.35, 0.05, wall, M.RENDER, 'd'); m.box(f, x - 0.05, 7.35, -0.55, x + 1.2, 7.48, 0.12, green, M.PLAIN); }
  for (const [x0, x1] of [[0.5, w * 0.46], [w * 0.53, w - 0.7]]) m.box(f, x0, 3.95, 0, x1, 4.4, 0.05, green, M.RENDER, 'b');
  cover(b, f, 0, w * 0.48, { d: 2.3, y: 3, deep: 0.5, c: '#c4d5e0', edge: '#a9c5da', text: 'Darling Dogs', fg: '#f4f3ee' });
  eaves(b, f.oy, [along(A351, STREET, w * 0.5), E349, along(E349, SHORT, 1.2)], { d: 2.3, y: 3.05, deep: 0.5, c: '#cfccc2', edge: '#dddad1', fg: '#3b3a38', names: [[0, 0.45, 'Bakery on Darling', 4]] });
  hang(b, f, w * 0.72, 'Bakery', '#e6e3da', '#3b3a38'); hang(b, f, w * 0.3, 'Darling Dogs', '#a9c5da', '#f4f3ee');
  ridged(m, deep(A351, E349, 20, SHORT), f.oy + 6.6, 2.1, '#9a5f4d');
  // The Short Street wall: pale green, a tall pink poster in a white frame, and small windows.
  m.box(r, 1.1, 0.1, 0, 4.4, 2.95, 0.05, '#f1efe8', M.PLAIN, 'b'); m.box(r, 1.2, 0.2, 0.04, 4.3, 2.85, 0.07, '#d76f96', M.PLAIN, 'b');
  for (const [x, t] of [[1.8, '#e79ab5'], [2.6, '#c4527f'], [3.5, '#eab1c4']] as const) m.box(r, x - 0.22, 0.2, 0.06, x + 0.22, 2.2, 0.08, t, M.RENDER, 'b');
  m.box(r, 0, 6.5, 0, 20, 6.68, 0.16, '#7f8a7f', M.PLAIN, 'b'); m.rod(r.at(5, -0.6, 0.08), r.at(5, 6.5, 0.08), 0.05, 0.05, '#dcdcd3', 5);
}

// ── 361: Sportscraft, on the corner of Rowntree Street ──────────────────────
const SIDE = way(CORNER, [-712.8, -250.1]), A361: P2 = [-718.2, -222.2], S361 = along(CORNER, SIDE, 3.2);
/** White parapets between piers, each rising in a shallow curve. */
function no361(b: Brush, { f, w, m, l }: Built) {
  const paint = '#f1f1ed', shade = '#dcdcd8', H = 5.9, L = along(CORNER, SIDE, 24), back = Frame.wall(...L, ...S361, f.oy), len = Math.hypot(L[0] - S361[0], L[1] - S361[1]), sl = Math.hypot(A361[0] - S361[0], A361[1] - S361[1]);
  const hump = (g: Frame, x0: number, x1: number, y: number, rise: number) => {
    const n = 8, top = Array.from({ length: n + 1 }, (_, i): P2 => [x1 - ((x1 - x0) * i) / n, y + rise * Math.sin((Math.PI * i) / n)]);
    plate(m, g, [[(x0 + x1) / 2, H - 0.3], [x1, H - 0.3], ...top, [x0, H - 0.3]], -0.26, 0.01, paint, M.RENDER);
    for (let i = 0; i < n; i++) { m.rod(g.at(...top[i], -0.1), g.at(...top[i + 1], -0.1), 0.08, 0.08, shade, 4); m.rod(g.at(top[i][0], top[i][1] - 0.75, 0.02), g.at(top[i + 1][0], top[i + 1][1] - 0.75, 0.02), 0.05, 0.05, shade, 4); }
  };
  const post = (g: Frame, x: number, top: number, W = 0.5) => { m.box(g, x - W / 2, 3.6, -0.3, x + W / 2, top, 0.12, paint, M.RENDER, 'd'); m.box(g, x - W / 2 - 0.06, top, -0.36, x + W / 2 + 0.06, top + 0.14, 0.18, shade, M.PLAIN); for (const s of [-0.12, 0.12]) m.box(g, x + s - 0.03, 4, 0.12, x + s + 0.03, top - 0.3, 0.15, shade, M.PLAIN, 'bt'); };
  hump(f, 0.4, w * 0.47, 6.5, 0.5); hump(f, w * 0.5, w - 0.3, 6.05, 0.42); hump(l, 0.3, sl - 0.3, 6.5, 0.45); hump(back, len - 6.4, len - 0.3, 6.3, 0.4); hump(back, len - 13.4, len - 6.9, 5.9, 0.35);
  post(f, 0.28, 7.05); post(f, w * 0.485, 6.75, 0.42); post(f, w - 0.25, 6.35); post(l, 0.2, 7.05, 0.4); post(back, len - 6.65, 6.7); post(back, len - 13.6, 6.3);
  eaves(b, f.oy, [along(S361, SIDE, 9.5), S361, A361, A357], { d: 2.3, y: 2.95, deep: 0.44, drop: 0.5, c: '#9aa1a8', edge: '#3d4046', names: [[2, 0.42, 'Sportscraft', 3.2]] });
  const o = { c: '#2d2e33', top: 2.65 };
  front(m, l, sl / 2 - 0.75, sl / 2 + 0.75, { ...o, door: 0 }); front(m, back, len - 3.6, len - 1.2, { ...o, door: -1 }); front(m, back, len - 8, len - 5, { ...o, door: -1 });
  for (const x of [w * 0.24, w * 0.74]) b.signs.add(f, x, 2.28, 0.2, 1.7, 0.22, 'Sportscraft', '#2d2e33', '#d9b96a');
  chimney(m, f, w * 0.8, -5, 5.4, 7.4, clay, M.BRICK);
}

const WEST: Fronted[] = [
  { at: '323B Darling Street', p: deep(A323, [-592.6, -194.3], 19, CHURCH), h: 3.9, wc: '#54565c', trim: '#6b6d73', rc: '#8fa9c2', par: { h: 0.85 }, fronts: [{ from: 0.05, to: 0.95, c: '#2d2f34', kind: 'fold', fit: 'cafe', goods: ['board'] }], awn: { d: 2.3, c: '#5c5e64', edge: '#34363b', text: 'Andiamo', fg: '#e9e4d6' } },
  { at: '325 Darling Street', p: deep(A325, A323, 13, CHURCH), h: 7.2, wc: '#8f97a6', trim: '#a5adb9', rc: '#d6d0c0', tile: '#e6e4dc', par: { h: 0.95, ped: 'tri', w: 3.9, tops: 'pier' }, bands: [[6.5, 0.1]], fronts: [{ from: 0.05, to: 0.95, c: '#c3dbcf', door: 0.5, fit: 'cafe', tiles: ['#c3dbcf', '#f1efe6'] }],
    awn: { d: 2.3, y: 3, c: '#d6d4cc', edge: '#e6e4de', text: 'Shila Kitchen', fg: '#3d3f43' },
    more(_, { f, m, w }) {
      for (const x of [0.29, 0.71]) { panes(m, f, w * x - 0.6, 4.35, w * x + 0.6, 6, 2, 2, '#f3f2ec', M.GLASS, 0.08); m.box(f, w * x - 0.85, 6.08, 0, w * x + 0.85, 6.22, 0.42, '#f3f2ec', M.PLAIN); m.box(f, w * x - 0.75, 4.1, 0, w * x + 0.75, 4.24, 0.24, '#f3f2ec', M.PLAIN); }
      corbels(m, f, spread(0.5, w - 0.5, 8), 6.92, 0.34, 0.2, '#a5adb9', 0.14); m.blob(f.at(0.18, 8.65, -0.12), [0.24, 0.26, 0.24], '#a5adb9', 1, 0, 9);
    } },
  { at: '327 Darling Street', p: deep(A327, A325, 20, CHURCH), h: 6.3, wc: '#585b64', trim: '#4c4f58', rc: '#dedcd6', fronts: [{ from: 0.03, to: 0.97, c: '#2c2e33', kind: 'fold', top: 2.85, fit: 'flowers', goods: ['buckets'] }], awn: { d: 2.3, deep: 0.62, c: '#d9d7d0', edge: '#eceae5', text: 'strelitzia', fg: '#3a3b3f' },
    more(_, { f, m, w }) { vine(m, f, 0.95, 4.1, 1.9, 1); vine(m, f, w - 0.95, 4.1, 1.9, -1); } },
  { at: '329 Darling Street', p: deep(A329, A327, 22, PHILLIP), h: 6.7, wc: '#dfe0e2', trim: '#ecedee', rc: '#eceae6', piers: '#ecedee', up: { code: 'ww', from: 0.16, to: 0.84, high: 1.75 }, fronts: [{ from: 0.06, to: 0.94, c: '#e9e8e3', door: 0.1, fit: 'hair', form: 'recess', tiles: ['#ecebe6', '#33353a'] }], awn: { d: 2.3, y: 3.15, deep: 0.52, c: '#74706c', edge: '#332f2f', text: 'Moj Barber', fg: '#e2624a' },
    more(_, { f, m, w }) { for (const x of [0, w - 0.42]) m.box(f, x, 6.6, -0.42, x + 0.42, 7.1, 0.12, '#ecedee', M.RENDER, 'd'); m.rod(f.at(0.12, 1.5, 0.16), f.at(0.12, 2.1, 0.16), 0.07, 0.07, '#c9564b', 7); } },
  { at: '331 Darling Street', p: deep(A331, A329, 22, PHILLIP), h: 6.45, wall: 'brick', wc: '#4a4c51', trim: '#5a5c61', rc: '#e6e4de', fronts: [{ from: 0.05, to: 0.95, c: '#33302f', kind: 'fold', fit: 'bar' }], awn: { d: 2.3, y: 3.15, deep: 0.52, c: '#6f5a55', edge: '#4e302d', text: 'Atom', fg: '#e29a4a' },
    more(b, { f, m, w }) { m.box(f, 0.5, 4.35, 0, w - 0.5, 5.75, 0.03, '#5d6066', M.BRICK, 'b'); for (const [x0, y0, x1, y1] of [[0.4, 4.2, w - 0.4, 4.35], [0.4, 5.75, w - 0.4, 5.9]]) m.box(f, x0, y0, 0, x1, y1, 0.1, '#5a5c61', M.BRICK, 'b'); hang(b, f, w * 0.7, 'Atom', '#4e302d', '#e29a4a'); } },
  { at: '333 Darling Street', p: deep(A333, A331, 24, PHILLIP), h: 6.9, wc: '#e8e8ea', trim: '#d3d4d6', rc: '#eceae6', tile: '#63666d', fronts: [{ from: 0.08, to: 0.94, c: '#2e323b', door: 0.7, fit: 'fish', form: 'counter', tiles: ['#eef0ee', '#5b7fb0'] }], awn: { d: 2.3, deep: 0.56, c: '#6d7aa3', edge: '#32427a', text: "Santorini's" },
    more(b, { f, m, w, l }) {
      panes(m, f, w / 2 - 1, 4.25, w / 2 + 1, 5.9, 2, 1, '#6d6f74'); cooler(m, f, 1, 3.7); cooler(m, f, 2.6, 3.7); hang(b, f, w * 0.55, 'Seafood', '#32427a');
      m.box(l, 0, -3, 0, 24, 3.3, 0.04, '#666a72', M.RENDER, 'bd'); // dark to head height all the way down Phillip Street
      for (const [x, y, W, H] of [[20.6, 4.4, 1, 1.35], [17.6, 4.7, 0.7, 0.8], [14.2, 4.4, 0.8, 1.3], [10, 4.4, 0.8, 1.3], [7, 4.7, 0.7, 0.8], [3.4, 4.4, 0.8, 1.3], [19.6, 0.6, 1.1, 1.3], [15, 0.4, 0.5, 1.1], [6, -0.5, 1, 1.2]]) panes(m, l, x - W / 2, y, x + W / 2, y + H, 1, 1, '#5a5d63', M.GLASS, 0.05);
      m.box(l, 11, -2.4, 0.03, 12, -0.1, 0.08, '#4a4d54', M.PLAIN, 'bd');
      chimney(m, l, 5, -0.5, 6.5, 8, '#d9d8d4', M.RENDER);
    } },
  // ── West of Phillip Street ───────────────────────────────────────────────
  { at: '335 Darling Street', p: [A335, E335, along(E335, PHILLIP, 13), [-634.7, -215]], h: CORNICE, wc: cream, trim: '#e2d5b6', rc: '#8a97a6', tile: '#7f828a', par: { h: 1.15, rail: true, tops: 'urn' }, up: { code: 'ww', y: 4, high: 1.9, trim: plum }, bands: [[3.95, 0.08]], fronts: [{ from: 0.08, to: 0.92, c: '#e4e2da', door: 0.72, fit: 'cards', goods: ['mat'] }], more: no335 },
  { at: '337 Darling Street', p: [A337, A335, [-635.6, -212.4], [-640.6, -218]], h: 7.3, wall: 'brick', wc: brick, trim: cement, rc: '#ecebe7', fronts: [{ from: 0.06, to: 0.94, c: '#4b4d53', door: 0.12, stall: black, fit: 'bottles', form: 'bay', lead: '#a9c9cf' }], tile: '#5b5d63', awn: { d: 2.3, y: 3, deep: 0.56, c: '#7d6a68', edge: '#e9e8e4', text: 'saltsoak', fg: '#45474c' },
    more(b, { f, m, w }) { arch(m, f, w, 1.55); pier(m, f, w - 0.27, 7.95); m.box(f, w / 2 - 1, 2.9, 2.3, w / 2 + 1, 3.72, 2.34, '#e9e8e4', M.PLAIN); hang(b, f, w * 0.15, 'saltsoak', '#e9e8e4', '#45474c'); } },
  { at: '339 Darling Street', p: [A339, A337, [-640.4, -218.6], [-645.6, -219]], h: 7.95, wall: 'brick', wc: brick, trim: cement, rc: '#e3e1da', fronts: [{ from: 0.28, to: 0.94, c: '#dcd9d0', door: 0.75, stall: '#a8473f', fit: 'books', goods: ['rack'] }], awn: { d: 2.3, y: 3.05, deep: 0.46, c: '#7d6a68', edge: black, text: 'Newsagency' },
    more(b, { f, m, w }) {
      arch(m, f, w, 1.45, true); pier(m, f, w, 8.4); pier(m, f, 0, 8.4);
      m.box(f, 0.45, 0, 0, 1.45, 2.8, 0.05, '#46433f', M.PLAIN, 'bd'); for (let i = 0; i < 6; i++) m.box(f, 0.5 + i * 0.17, 0.1, 0.05, 0.54 + i * 0.17, 2.7, 0.08, '#d8d5cc', M.PLAIN, 'btd'); // folding gate
      // The front pages, along the awning's edge and in the window.
      b.signs.add(f, w * 0.79, 3.1, 2.36, 1.6, 0.36, 'Daily Telegraph', '#3a62a8', '#f3f1ea'); b.signs.add(f, w * 0.14, 3.1, 2.36, 1.4, 0.36, 'Sun-Herald', '#e6e4dc', '#33343a');
      for (let i = 0; i < 10; i++) m.box(f, 1.75 + (i % 5) * 0.62, 0.62 + Math.floor(i / 5) * 0.75, 0.14, 2.2 + (i % 5) * 0.62, 1.24 + Math.floor(i / 5) * 0.75, 0.17, ['#c24b42', '#f1efe6', '#d9b84c', '#8fa9c2', '#e6d3b8'][(i * 3) % 5], M.RENDER, 'b');
    } },
  { at: '341 Darling Street', p: deep(A341, A339, 12.5, SHORT), h: 7.3, wall: 'brick', wc: brick, trim: cement, rc: '#b9b7b2', fronts: [{ from: 0.06, to: 0.94, c: '#e4e0d4', door: 0.1, stall: '#3d3f44', fit: 'clothes', form: 'recess', lead: '#c9b06a' }], tile: '#d3ccc0', awn: { d: 2.3, y: 2.95, deep: 0.56, c: '#8a8f98', edge: '#c2d5e8', text: 'Acte 3', fg: '#4a5f7a' },
    more(b, { f, m, w }) { arch(m, f, w, 1.6); pier(m, f, 0.27, 7.95); hang(b, f, w * 0.8, 'Acte 3', '#e9e6dc', '#4a5f7a'); } },
  { at: '343–345 Darling Street', p: deep(A345, A341, 22, SHORT), h: 8, wc: '#5f5d63', trim: '#6b696f', rc: '#a9abaa', tile: '#e6e4de', par: { h: 1.15, rail: true, tops: 'urn' }, up: { code: 'wwww', y: 3.9, high: 1.9, trim: '#e3e1da', from: 0.02, to: 0.98 }, bands: [[4, 0.1]],
    fronts: [{ from: 0.13, to: 0.47, c: '#d8d6ce', door: 0.35, fit: 'chemist', form: 'split' }, { from: 0.55, to: 0.74, c: '#dedcd4', door: 0.5, fit: 'bottles' }, { from: 0.76, to: 0.97, c: '#8e3641', door: -1, fit: 'papered' }], names: [["Wall's Pharmacy", 0.27, 2.83, 3.6, 0.42, '#f1efe8', '#3f4146']], more(b, s) {
      const { f, w, m } = s; no343(b, s);
      cover(b, f, 0, w * 0.55, { d: 2.3, y: 3.1, deep: 0.58, c: '#cfd0cf', edge: '#f1f0eb', text: "Wall's Pharmacy", fg: '#3f4146' }); cover(b, f, w * 0.55, w, { d: 2.3, y: 3.1, deep: 0.58, c: '#cfd0cf', edge: '#edecea', text: 'Rationale', fg: '#4a4c52' });
      m.box(f, w * 0.1, 3.17, 2.36, w * 0.42, 3.23, 2.38, '#d9803f', M.PLAIN, 'b');
      const o = f.at(w * 0.3, 0, 1.3), g = new Frame(o[0], o[1], o[2], -f.uz, f.ux); m.box(g, -1, 5.7, -0.09, 1, 6.25, 0.09, '#f1efe8', M.PLAIN); m.rod(g.at(0, 3.7, 0), g.at(0, 5.7, 0), 0.04, 0.04, '#e3e1da', 5); // a second name board up on a pole
      for (const q of [g, new Frame(o[0], o[1], o[2], f.uz, -f.ux)]) b.signs.add(q, 0, 5.76, 0.1, 1.9, 0.42, "Wall's Pharmacy", '#f1efe8', '#3f4146');
    } },
  { at: '347 Darling Street', p: deep(A347, A345, 14, SHORT), h: 7.4, wc: '#838b9b', trim: '#6f7788', rc: '#7f95ae', tile: '#e7e2d5', up: { code: 'ww', y: 3.8, high: 1.95, trim: '#f1f0ea', from: 0.1, to: 0.9 }, fronts: [{ from: 0.06, to: 0.38, c: '#a39a8c', door: 0.5, fit: 'shoes' }, { from: 0.44, to: 0.96, c: '#b7ae9f', door: -1, fit: 'clothes' }],
    awn: { d: 2.3, y: 3.05, deep: 0.56, c: '#cfcdc6', edge: '#e6e4dc', text: 'Witchery', fg: '#45464a' }, more: no347 },
  // ── West of Short Street ─────────────────────────────────────────────────
  { at: '349–351 Darling Street', p: deep(A351, E349, 20, SHORT), h: 6.6, wc: '#eef0ea', trim: '#e2e6dd', rc: '#d9d9d0', sc: [undefined, '#cbd0c8'], up: { code: 'ww.ww', y: 4.05, high: 1.45, trim: '#7d9a80', panes: 1 }, right: ['', 'w..ww', 3, 19], fronts: [{ from: 0.03, to: 0.46, c: '#bcd3e2', door: 0.7, fit: 'toys', goods: ['board'] }, { from: 0.52, to: 0.97, c: '#33343a', kind: 'fold', fit: 'bread', goods: ['crates'] }], more: no349 },
  { at: '353 Darling Street', p: deep(A353, A351, 24, SHORT), h: 4.2, wc: '#ecebe7', trim: '#dcdad4', rc: '#e9e8e4', par: { h: 1.05, tops: 'pier' }, fronts: [{ from: 0.02, to: 0.98, c: '#2f3136', door: 0.3, fit: 'fruit', goods: ['crates'] }], awn: { d: 2.3, deep: 0.56, c: '#6b6e74', edge: '#33353a', text: 'QE Foodstores', fg: '#e9e8e2' }, chim: [[0.75, 3]] },
  { at: '355 Darling Street', p: deep(A355, A353, 24, SHORT), h: 4.2, wc: '#e6e4df', trim: '#a87762', rc: '#efeeea', par: { h: 0.45, ped: 'tri', w: 4.4 }, fronts: [{ from: 0.02, to: 0.98, c: '#2f3136', door: 0.6, fit: 'bottles', goods: ['barrel'] }], awn: { d: 2.3, deep: 0.56, c: '#6b6e74', edge: '#33353a', text: 'QE Foodstores', fg: '#e9e8e2' } },
  { at: '357 Darling Street', p: deep(A357, A355, 12, SHORT), h: 6.7, wc: '#825456', trim: '#94696a', rc: '#e3e1da', sc: ['#a7a5a6', '#b1b2b8'], par: { h: 0.85, ped: 'arch', w: 4.2, tops: 'pier' }, bands: [[4.1, 0.1]], fronts: [{ from: 0.05, to: 0.95, c: '#34363b', door: 0.7, fit: 'cafe', form: 'recess', tiles: ['#7a3f44', '#e3d3b4'] }],
    more(b, { f, m, w }) {
      m.box(f, w / 2 - 1.5, 4.5, 0, w / 2 + 1.5, 6.1, 0.03, '#4a3638', M.PLAIN, 'b'); panes(m, f, w / 2 - 1.3, 4.7, w / 2 + 1.3, 5.95, 3, 1, '#e3e0d8', M.GLASS, 0.03);
      m.poly([f.at(w / 2 - 1.45, 5.7, 0.6), f.at(w / 2 + 1.45, 5.7, 0.6), f.at(w / 2 + 1.45, 6.1, 0.05), f.at(w / 2 - 1.45, 6.1, 0.05)], '#e9e2d6', M.STRIPE);
      m.box(f, w / 2 - 1.5, 4.25, 0, w / 2 + 1.5, 4.5, 0.4, '#6d4648', M.PLAIN); for (let i = 0; i < 6; i++) m.blob(f.at(w / 2 - 1.2 + i * 0.48, 4.6, 0.25), [0.24, 0.16, 0.16], ['#7f9c5c', '#d98aa0', '#93ab62'][i % 3], i, 0.3, 6);
      bullnose(m, f, 0, w, 3.85, 0.02, 2.3, 0.55, '#b9505a', M.IRON); m.box(f, 0, 2.95, 2.25, w, 3.34, 2.37, '#3a3134', M.PLAIN); m.poly([f.at(w, 3, 2.25), f.at(0, 3, 2.25), f.at(0, 3, 0.02), f.at(w, 3, 0.02)], '#8f8480', M.RENDER);
      b.signs.add(f, w / 2, 2.99, 2.4, 2.6, 0.3, 'Andiamo', '#3a3134', '#e9e4d6');
    } },
  { at: '361 Darling Street', p: [A361, A357, along(A357, SHORT, 25), along(CORNER, SIDE, 26), S361], h: 5.9, wc: '#f1f1ed', trim: '#dcdcd8', rc: '#c9c6bf', bands: [[4.05, 0.07]], fronts: [{ from: 0.06, to: 0.43, c: '#2d2e33', door: 0.5, fit: 'clothes' }, { from: 0.55, to: 0.93, c: '#2d2e33', door: 0.5, fit: 'clothes' }], more: no361 },
  // Lower rooms out the back.
  tail(A325, A323, CHURCH, 13, 21, 4, '#dcd3bd', '#d9ccb2'), { ...tail([-640.6, -218], [-635.6, -213], SHORT, 0.1, 15, 4, '#e3e1da', '#ecebe7') }, tail([-645.6, -219], [-640.6, -218.2], SHORT, 0.1, 14, 3.9, '#dcd9d0', '#efeeea'), tail(A341, A339, SHORT, 12.5, 27, 4.4, '#c9c8c4', '#8d959c'),
  tail(A347, A345, SHORT, 14, 19.5, 3, '#7a8292', '#8aa0b8'), { p: deep(along(A347, SHORT, 19.5), along(A345, SHORT, 19.5), 6.5, SHORT), h: 5.6, fronts: [], trim: '#8b93a3', wc: '#6f7788', rc: '#6d8199', up: { code: '.', y: 2.7, high: 1.9 }, left: ['', '.v', 0.5, 6] }, tail(A351, E349, SHORT, 20, 24.5, 5, '#dfe1da', '#eceae5'), tail(A357, A355, SHORT, 12, 26, 3.3, '#e6e4de', '#efeeea'),
];

function footpath(b: Brush) {
  const { chunks, discs } = b, m = chunks.at(-612, -197), n = chunks.at(-655, -206), k = chunks.at(-690, -214), shops = Math.atan2(-OUT[1], -OUT[0]), road = shops + Math.PI;
  bins(b, ...off(A339, 0.9, 2.7), STREET); bins(b, ...off(A361, 5.6, 2.7), STREET); bins(b, ...off([-592.6, -194.3], 5.6, 2.8), STREET, ['#5a4a42', '#3f5a4b']);
  ticket(b, ...off(A345, 3, 2.7), road); ticket(b, ...off(A327, 5.6, 2.7), road);
  // Cane chairs outside Atom, pale tables outside Shila Kitchen.
  for (const s of [2.4, 3.4]) { const p = off(A331, s, 0.8); chair(m, ...p, s > 3 ? shops + 1.6 : shops - 1.6, '#c98f56'); discs.push([...p, 0.3]); }
  for (const s of [1.4, 4.9]) { const p = off(A325, s, 0.95); cafeTable(m, ...p, { top: '#e6ddc6', chairs: [Math.atan2(STREET[1], STREET[0]), Math.atan2(-STREET[1], -STREET[0])], tone: '#c9d6cb', r: 0.36 }); discs.push([...p, 0.75]); }
  // The red seat outside the corner shop, and the newsagent's racks of cards.
  const s: P2 = off(A335, 3.2, 1.05); bench(n, ...s, road, 2.2, '#a4584a', '#4a4b4f'); discs.push([...s, 0.8]);
  for (const x of [1.55, 5.1]) { const p = off(A339, x, 0.45), y = ground(...p); n.rod([p[0], y, p[1]], [p[0], y + 1.65, p[1]], 0.2, 0.2, '#8b8f93', 6); for (let i = 0; i < 4; i++) n.rod([p[0], y + 0.3 + i * 0.36, p[1]], [p[0], y + 0.56 + i * 0.36, p[1]], 0.24, 0.24, ['#e3dccb', '#c98f7a', '#a9bccb', '#dcc27a'][i], 6); discs.push([...p, 0.3]); }
  // The bakery's picnic table, with a yellow chair beside it, and black tables next door.
  const t = off(A351, 7.6, 1.15); picnic(b, ...t, STREET); chair(k, ...off(A351, 6, 1), shops, '#e0bb45'); { const p = off(A351, 4.6, 0.9); cafeTable(k, ...p, { top: '#4b4c50', chairs: [0.3, 3.4], tone: '#45464a' }); discs.push([...p, 0.75]); }
  for (const [x, lid] of [[-670.9, '#a8463c'], [-670.6, '#a8463c']] as const) { const q = along(along(A347, SHORT, 6.4 + (x + 670.9) * 2.6), [SHORT[1], -SHORT[0]], 0.55); wheelieBin(n, ...q, lid, Math.atan2(SHORT[0], -SHORT[1]) + Math.PI / 2, '#5a4442'); discs.push([...q, 0.4]); }
  for (const x of [0.5, 4.2]) { const p = off(A333, x, 0.5); pot(b, p[0], ground(...p), p[1], 0.26, undefined, '#7d8087'); }
}

export const NORTHWEST: Part = {
  marks: marks(WEST), plans: WEST.map(plan),
  open: [...clear(along(A333, PHILLIP, 24), A333, [-592.6, -194.3]), ...clear(along(A347, SHORT, 26), A347, E335, along(E335, PHILLIP, 26)), ...clear(along(CORNER, SIDE, 26), CORNER, E349, along(E349, SHORT, 24.5))],
  *build(b) { yield* put(b, WEST); footpath(b); },
};
