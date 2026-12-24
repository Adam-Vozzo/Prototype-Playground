import { arched, chimney, crest, plate, railing } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { front, mark, panes, shop, type Shop } from '../parade';
import { cafeTable, hedge, pot, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { dot, long, mass, scribble, skirt, type Mass } from './north-kit';

const COAL = '#3f4247', WHITE = '#ece8e2', OLIVE = '#c5c695', JOIN = '#6d7670';

// ── 367–371: the long white parade that bends into Rowntree Street ──────────
/** A stretch of its front: where it starts and ends, the height of the footpath there, its windows (across 0..1, width), and what makes it different. */
interface Face { a: P2; e: P2; y: number; win: [number, number][]; k?: 'arch' | 'crest' | 'tower' }
const Q = (t: number): P2 => [-785.2 + 0.9335 * t, -246 + 0.3587 * t]; // t metres along the front from North Street
const BEND: P2[] = [[-747.2, -231.4], [-742.5, -231.6], [-738.3, -233.8], [-734.9, -236.5], [-733.7, -238.1]];
const FACES: Face[] = [
  { a: [-781.9, -256.8], e: [-783.7, -250.9], y: 22.08, win: [[0.5, 2.6]] }, { a: [-783.7, -250.9], e: [-785.2, -246], y: 22.23, win: [], k: 'tower' },
  { a: Q(0), e: Q(4.7), y: 22.28, win: [], k: 'tower' }, { a: Q(4.7), e: Q(13.2), y: 22.13, win: [[0.26, 2.5], [0.74, 2.5]] }, { a: Q(13.2), e: Q(21.7), y: 21.88, win: [[0.26, 2.5], [0.74, 2.5]] },
  { a: Q(21.7), e: Q(30.3), y: 21.68, win: [[0.5, 4.4]], k: 'arch' }, { a: Q(30.3), e: BEND[0], y: 21.38, win: [[0.27, 3], [0.74, 2.6]] },
  { a: BEND[0], e: BEND[1], y: 21.08, win: [[0.5, 1.7]] }, { a: BEND[1], e: BEND[2], y: 20.88, win: [[0.5, 1.9]], k: 'crest' }, { a: BEND[2], e: BEND[3], y: 20.68, win: [[0.5, 1.7]] }, { a: BEND[3], e: BEND[4], y: 20.53, win: [] },
];
function* parade(b: Brush) {
  const TOP = 8.3, back: P2 = [-733.9, -238.7], plan = [...FACES.filter((_, i) => i !== 1).map((q) => q.a), BEND[4], back];
  for (const [i, q] of FACES.entries()) {
    const w = long(q.a, q.e), f = Frame.wall(...q.a, ...q.e, q.y), m = b.chunks.at((q.a[0] + q.e[0]) / 2, (q.a[1] + q.e[1]) / 2), high = q.k === 'tower' ? TOP + 0.5 : TOP;
    m.poly([f.at(0, -3, 0), f.at(w, -3, 0), f.at(w, high, 0), f.at(0, high, 0)], WHITE, M.RENDER);
    m.poly([f.at(w, high - 1, -0.3), f.at(0, high - 1, -0.3), f.at(0, high, -0.3), f.at(w, high, -0.3)], WHITE, M.RENDER);
    m.box(f, -0.03, high, -0.34, w + 0.03, high + 0.1, 0.1, OLIVE); m.box(f, 0, high - 1.1, 0, w, high - 0.98, 0.16, OLIVE, M.PLAIN, 'b'); m.box(f, 0, high - 1.3, 0, w, high - 1.1, 0.08, WHITE, M.RENDER, 'b'); m.box(f, 0, 3.95, 0, w, 4.07, 0.1, OLIVE, M.PLAIN, 'b');
    if (w > 3) for (const x of [0, w - 0.5]) { m.box(f, x, 3.6, -0.3, x + 0.5, high + 0.28, 0.13, WHITE, M.RENDER, 'd'); m.box(f, x - 0.05, high + 0.28, -0.35, x + 0.55, high + 0.38, 0.18, OLIVE); }
    for (const [t, W] of q.win) { panes(m, f, t * w - W / 2, 4.75, t * w + W / 2, 6.75, W > 3.5 ? 5 : W > 2 ? 3 : 2, 2, JOIN, M.GLASS, 0.01); m.box(f, t * w - W / 2 - 0.15, 4.56, 0, t * w + W / 2 + 0.15, 4.67, 0.16, OLIVE, M.PLAIN, 'b'); }
    if (q.k === 'tower') {
      arched(m, f, w / 2, 4.6, 1.35, 3, 0.02, JOIN, { bars: 2, sill: OLIVE });
      crest(m, f, w / 2, high + 0.08, w * 0.7, 'arch', WHITE, OLIVE);
      // Plaster scrolls under the crest.
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const g = (r: number): V3 => f.at(w / 2 + s * (0.2 + r * 0.22), high - 0.15 + Math.sin(r * 1.7) * 0.2, 0.05); m.rod(g(k), g(k + 1), 0.045, 0.045, '#d6d2c6', 4); }
    } else if (q.k === 'crest') {
      m.box(f, w * 0.24, 7.35, 0, w * 0.76, 8.05, 0.05, '#d5d6ae', M.RENDER, 'b'); crest(m, f, w / 2, high + 0.05, w * 0.78, 'arch', WHITE, OLIVE);
    } else if (q.k === 'arch') {
      const c = w / 2, R = 3.5, y = 7.5, arc = Array.from({ length: 15 }, (_, k): P2 => [c + Math.cos((k / 14) * Math.PI) * R, y + Math.sin((k / 14) * Math.PI) * R]);
      plate(m, f, [[c, y], ...arc], -0.32, 0.12, WHITE, M.RENDER);
      for (let k = 0; k < 14; k++) m.rod(f.at(...arc[k], -0.05), f.at(...arc[k + 1], -0.05), 0.13, 0.13, OLIVE, 5);
      arched(m, f, c, 7.05, 4.4, 2.9, 0.13, JOIN, { rise: 2.2, bars: 5, sill: OLIVE });
      // The barrel roof that runs back from it.
      for (let k = 0; k < 14; k++) { const [x0, y0] = arc[k], [x1, y1] = arc[k + 1]; m.poly([f.at(x0, y0, -0.3), f.at(x0, y0, -11.2), f.at(x1, y1, -11.2), f.at(x1, y1, -0.3)].reverse(), '#c6ccce', M.IRON); }
      const rear = arc.map(([x, h]) => f.at(x, h, -11.2)); m.poly([f.at(c, y, -11.2), ...rear.reverse()], WHITE, M.RENDER);
    }
    if (i % 3 === 2) yield;
  }
  const m = b.chunks.at(-762, -243), at = (p: P2, y: number): V3 => [p[0], y, p[1]];
  m.poly([at(back, 17), at(FACES[0].a, 17), at(FACES[0].a, 30.1), at(back, 28.7)], '#dedad4', M.RENDER);
  // The roof falls with the street.
  const roof = [...FACES.map((q) => at(q.a, q.y + 7.35)), at(BEND[4], 27.9), at(back, 27.9)];
  m.poly(roof, '#eceae5', M.RENDER, undefined, [0, 1, 0]);
  for (const [x, z] of [[-747, -237], [-751, -237.6], [-777, -249]]) { const f = new Frame(x, 28.2, z, 0.93, 0.36); m.box(f, -0.8, 0, -0.5, 0.8, 0.9, 0.5, '#cfd2d1'); }
  b.solids.push({ p: plan, top: 30 });
  yield;
  // Ground floor.
  const on = (i: number, x0: number, x1: number, o: Parameters<typeof front>[4], tile?: string) => { const q = FACES[i], w = long(q.a, q.e), f = Frame.wall(...q.a, ...q.e, q.y), n = b.chunks.at(...q.a); if (tile) n.box(f, 0, -0.6, 0, w, 3.7, 0.03, tile, M.RENDER, 'bd'); front(n, f, x0 * w, x1 * w, o, 0, b); return { f, w, n }; };
  on(0, 0.55, 0.8, { c: '#8b8d8f', kind: 'sash', code: 'w' }, '#55585d'); on(1, 0.35, 0.95, { c: '#2f3237', door: -1, fit: 'office' }, '#55585d'); on(2, 0.05, 0.95, { c: '#2f3237', door: 0, fit: 'cards' }, '#55585d');
  on(3, 0.03, 0.47, { c: '#4b4f53', stall: '#5d6165', fit: 'cafe', form: 'counter', goods: ['stools'] }, '#6d6f72'); on(3, 0.53, 0.97, { c: '#58706a', stall: '#6d827b', door: 0.2, fit: 'clothes', form: 'recess', goods: ['rack'] });
  yield;
  on(4, 0.03, 0.97, { c: '#3a3636', kind: 'fold', top: 2.9, fit: 'bar' }, '#4a4546'); on(5, 0.03, 0.42, { c: '#7a4a3c', kind: 'fold', top: 2.9, fit: 'cafe' }, COAL); on(5, 0.47, 0.55, { c: '#33363b', door: 0 }); on(5, 0.6, 0.97, { c: '#2f3237', kind: 'fold', top: 2.5, fit: 'cafe' });
  const { f, w, n } = on(6, 0.04, 0.44, { c: '#2f3237', kind: 'fold', top: 2.4, fit: 'fish' }, '#36383d'); front(n, f, w * 0.52, w * 0.96, { c: '#5b4a40', kind: 'fold', top: 2.4, fit: 'bar' });
  b.signs.add(f, w * 0.27, 2.62, 0.08, 2.6, 0.46, 'MARINA', '#36383d', '#e4e1d8'); b.signs.add(f, w * 0.73, 2.62, 0.08, 2.4, 0.46, 'LUNGA', '#36383d', '#e4e1d8');
  { const c = f.at(w / 2, 2.85, 0.08), r = Array.from({ length: 14 }, (_, k) => f.at(w / 2 + Math.cos(k * 0.449) * 0.3, 2.85 + Math.sin(k * 0.449) * 0.3, 0.08)); for (let k = 0; k < 14; k++) n.rod(r[k], r[(k + 1) % 14], 0.025, 0.025, '#e4e1d8', 4); n.blob(c, [0.1, 0.12, 0.04], '#e4e1d8', 1, 0, 6); }
  { const g = Frame.wall(...FACES[5].a, ...FACES[5].e, FACES[5].y), W = long(FACES[5].a, FACES[5].e); n.poly([g.at(W * 0.6, 2.55, 0.8), g.at(W * 0.97, 2.55, 0.8), g.at(W * 0.97, 3, 0.05), g.at(W * 0.6, 3, 0.05)], '#e4e1d8', M.STRIPE); n.poly([g.at(W * 0.6, 2.3, 0.8), g.at(W * 0.97, 2.3, 0.8), g.at(W * 0.97, 2.55, 0.8), g.at(W * 0.6, 2.55, 0.8)], '#5b5d61', M.STRIPE); }
  on(7, 0.06, 0.94, { c: '#dedcd6', stall: '#e9e7e1', door: 0.5, fit: 'chemist' }); on(8, 0.06, 0.94, { c: '#8a9ba0', door: 0.5, fit: 'glasses', form: 'split' }); on(9, 0.06, 0.94, { c: '#6f8a72', stall: '#e9e7e1', door: 0.2, fit: 'flowers', form: 'bay', goods: ['buckets'] });
  yield;
  // One dark awning all the way round.
  const run = [FACES[1].a, ...FACES.slice(2).map((q) => q.a), BEND[4]], ys = [22.23, 22.28, ...FACES.slice(3).map((q, i) => (q.y + FACES[i + 2].y) / 2), 20.48].map((y) => y + 3.12);
  const lip = skirt(b, run, ys, 2.7, 0.56, '#8e9497', COAL);
  const say = (i: number, t: number, W: number, H: number, text: string, dy = 0.1) => b.signs.add(lip[i].f, lip[i].w * t, dy, 0.03, W, H, text, COAL, '#f1eee6');
  say(3, 0.5, 2.4, 0.44, 'Contessa'); say(5, 0.4, 5.2, 0.36, 'WOOD FIRED PIZZA & PASTA BAR'); say(7, 0.5, 4.2, 0.36, 'dermalogica');
  for (const [t, c] of [[15.4, 0.4], [17.6, 2.1], [19.8, -0.6], [22.6, 1.3]]) { const g = Frame.wall(...Q(0), ...Q(1), 0), p = g.at(t, 0, 1.15); cafeTable(b.chunks.at(p[0], p[2]), p[0], p[2], { chairs: [c, c + 2.2], tone: '#4a4546', top: '#8f7358' }); b.discs.push([p[0], p[2], 0.6]); }
}

// ── 2–2A Rowntree Street: the tall white building behind, and its back on North Street ──
function* tower(b: Brush) {
  const S: P2 = [-732.7, -238.9], N: P2 = [-724.6, -263], w = long(S, N), y = 19.88, H = 13.2, f = Frame.wall(...S, ...N, y), m = b.chunks.at(-733, -252), D = 13.6, C = '#e9e7e6', DARK = '#4a4f55';
  const wall = (g: Frame, l: number, h: number) => m.poly([g.at(0, -3, 0), g.at(l, -3, 0), g.at(l, h, 0), g.at(0, h, 0)], C, M.RENDER);
  wall(f, w, H);
  const at = (x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; }, NW = at(w, -D), SW = at(0, -D);
  wall(Frame.wall(...N, ...NW, y), D, H); wall(Frame.wall(...NW, ...SW, y), w, 9.6);
  // Towards Darling Street its top sweeps down in a curve.
  const g = Frame.wall(...SW, ...S, y), curve = Array.from({ length: 9 }, (_, k): P2 => { const t = (k / 8) * Math.PI / 2; return [D - 3.4 - Math.sin(t) * 5.4, H - (1 - Math.cos(t)) * 3.4]; });
  // Two pieces, as the curve is hollow.
  m.poly([[0, -3], [D, -3], [D, 9.8], [0, 9.8]].map(([a, c]) => g.at(a, c, 0)), C, M.RENDER);
  for (let k = 0; k < 8; k++) m.poly([[curve[k + 1][0], 9.8], [curve[k][0], 9.8], curve[k], curve[k + 1]].map(([a, c]) => g.at(a, c, 0)), C, M.RENDER);
  m.poly([[D - 3.4, 9.8], [D, 9.8], [D, H], [D - 3.4, H]].map(([a, c]) => g.at(a, c, 0)), C, M.RENDER);
  const lid = [[D, H], [D - 3.4, H], ...curve.slice(1), [0, 9.8]] as P2[];
  for (let k = 0; k + 1 < lid.length; k++) m.poly([g.at(lid[k + 1][0], lid[k + 1][1], 0), g.at(lid[k][0], lid[k][1], 0), g.at(lid[k][0], lid[k][1], -w), g.at(lid[k + 1][0], lid[k + 1][1], -w)], k ? '#6a717a' : '#d9d8d4', k ? M.IRON : M.RENDER);
  yield;
  // Five tall slots between white fins, and shops below.
  for (let k = 0; k < 6; k++) {
    const x = 3.4 + k * 4;
    m.box(f, x - 0.62, 4.7, 0, x + 0.62, 12.3, 0.05, DARK, M.PLAIN, 'b');
    for (let j = 0; j < 3; j++) panes(m, f, x - 0.5, 4.9 + j * 2.5, x + 0.5, 7 + j * 2.5, 1, 2, DARK, M.GLASS, 0.04);
    for (const s of [-0.85, 0.85]) m.box(f, x + s - 0.13, 4.4, 0, x + s + 0.13, 12.8, 0.42, '#f1efec', M.RENDER, 'b');
  }
  for (let k = 0; k < 4; k++) front(m, f, 0.8 + k * 6.3, 6.3 + k * 6.3, { c: ['#5a5f64', '#7b5a4c', '#5a5f64', '#4f6672'][k], door: k % 2 ? 0 : 0.9, top: 2.9, fit: (['office', 'homewares', 'papered', 'toys'] as const)[k], goods: k === 1 ? ['pots'] : undefined }, 0, b);
  skirt(b, [S, N], [y + 3.3, y + 3.1], 1.9, 0.4, '#8e9497', COAL, 0);
  b.solids.push({ p: [S, N, NW, SW], top: y + H });
  yield;
  const pale = '#d3d6d9', row = (code: string, from: number, high = 1.5) => [{ code, y: 0.6, high, from }, { code, y: 3.5, high, from }, { code, y: 6.4, high, from }];
  mass(b, { p: [[-770.4, -253], SW, NW, [-763.4, -277.6]], h: 10.4, y: 20.78, wc: '#e2e0dc', rc: '#666d76', rk: 'iron', pitch: 0.16, over: 0.5, trim: '#7a828a' });
  yield;
  mass(b, { p: [[-774.4, -281.4], [-782.1, -257.5], [-770.7, -253.2], [-763.6, -277.4]], h: 9.4, y: 21.38, wc: pale, rc: '#e6e4df', trim: '#c3c7ca', on: { 0: row('w.ww.ww.w', 0.03), 3: row('w..w', 0.1) } });
  // Plant and a dark pergola on the roof.
  for (const [x, z, u, v, h] of [[-748, -250, 2.6, 1.6, 1.4], [-757.6, -254.6, 3, 1.8, 1.2], [-768, -262, 2, 2.6, 1.3]]) { const q = new Frame(x, 32, z, 0.93, 0.36); m.box(q, -u, 0, -v, u, h, v, '#bfc3c4'); }
}

// ── North Street to the lane beside the Fire Station ────────────────────────
const LOW: Shop[] = [
  { at: '379 Darling Street', p: [[-801.3, -251.5], [-793.8, -248.6], [-784.5, -277.6], [-792, -280.5]], h: 3.9, wc: '#e08b66', trim: '#efe9dc', rc: '#eceae5', sc: [undefined, '#e6e1d8'], tile: '#eae6dc', par: { h: 1.75 },
    fronts: [{ from: 0.05, to: 0.31, c: '#e9e5da', kind: 'fold', top: 2.6, fit: 'bar' }, { from: 0.38, to: 0.62, c: '#e9e5da', kind: 'fold', top: 2.6, fit: 'cafe' }, { from: 0.69, to: 0.95, c: '#e9e5da', kind: 'fold', top: 2.6, fit: 'cafe', goods: ['pots'] }],
    awn: { d: 2.6, c: '#6d7073', edge: '#3a3c40', deep: 0.5, right: 3, text: 'Forli', fg: '#e4e1d8' }, right: ['V..w.d..w..', '', 1, 29] },
  { at: '381 Darling Street', p: [[-806, -253.4], [-801.3, -251.5], [-792, -280.5], [-796.8, -282.4]], h: 3.9, wc: '#5b5a5c', trim: '#6f6e70', rc: '#e4e2dd', tile: '#3f4044', par: { h: 1.6 }, fronts: [{ from: 0.06, to: 0.94, c: '#35373b', door: 0.6, fit: 'cards', form: 'recess', tiles: ['#4a4d52', '#b0574a'], hang: ['TATTOO', '#2f3135', '#e39a4c'] }],
    awn: { d: 2.6, c: '#77797c', edge: '#2f3135', deep: 0.62, text: 'TATTOO', fg: '#e39a4c' } },
];
/** 383A: a pair of old brick shops with flats in dark boxes stacked behind them, and grass on top. */
function* boxes(b: Brush) {
  const A: P2 = [-821.3, -259.3], E: P2 = [-806.1, -253.5], w = long(A, E), y = 22.73, f = Frame.wall(...A, ...E, y), m = b.chunks.at(-813, -262), at = (x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };
  const brick = '#d3c4b2', D = 3.4, mid = w / 2, green = '#4a5f55';
  for (const [x0, x1, high, col] of [[0, mid, 3.75, '#f0eee8'], [mid, w, 3.05, '#e2e1dc']] as [number, number, number, string][]) {
    shop(b, { p: [at(x0, 0), at(x1, 0), at(x1, -D), at(x0, -D)], h: 4.6, floor: y, wall: 'brick', wc: brick, trim: '#e6ddcf', rc: '#cfccc4', par: { h: 1.3, tops: 'pier' }, bands: [[4.15, 0.1]],
      fronts: x0 ? [{ from: 0.05, to: 0.4, c: green, kind: 'fold', top: 2.5, fit: 'bread', goods: ['bench'] }, { from: 0.46, to: 0.62, c: green, door: 0, top: 2.5 }, { from: 0.68, to: 0.95, c: green, kind: 'fold', top: 2.5, fit: 'cafe' }] : [{ from: 0.04, to: 0.96, c: '#3b3e42', kind: 'fold', top: 2.9, fit: 'bar', goods: ['barrel'] }],
      awn: { d: 2.6, c: '#d9d8d3', edge: col, deep: 0.4, y: high } });
  }
  yield;
  const back = 21, H = 8.7, p: P2[] = [at(0, -D), at(w, -D), at(w, -back), at(0, -back)];
  mass(b, { p, h: H, y, wc: '#ddd9d1', rc: '#d6d3ca', trim: '#c8c5bd' });
  // Gold-grey sheeting down the lane.
  { const q = Frame.wall(...at(0, -back), ...at(0, 0), y); m.box(q, 0, -0.4, 0, back - D, H + 0.3, 0.06, '#aea387', M.IRON, 'bd'); m.box(q, back - D, -0.4, 0, back, 5.9, 0.06, '#aea387', M.IRON, 'bd'); }
  for (let k = 0; k < 5; k++) {
    const x0 = 0.35 + k * ((w - 0.5) / 5), x1 = x0 + (w - 0.5) / 5 - 0.35, z = -D;
    for (const [a, c, e, g] of [[x0, 5.3, x0 + 0.2, 8.4], [x1 - 0.2, 5.3, x1, 8.4], [x0, 8.2, x1, 8.5], [x0, 5.1, x1, 5.35]]) m.box(f, a, c, z, e, g, z + 1.5, '#4f5358', M.PLAIN, 'b');
    panes(m, f, x0 + 0.25, 5.45, x1 - 0.25, 8.1, 2, 1, '#3d4146', M.GLASS, z + 0.3);
    railing(m, f.at(x0 + 0.2, 5.4, z + 1.45), f.at(x1 - 0.2, 5.4, z + 1.45), 0.9, '#5b6065', M.BARS);
  }
  yield;
  // The lawn, hedged, behind a glass edge.
  const h0 = y + H + 0.06, G = [[1.4, -6], [w - 1.4, -6], [w - 1.4, -15.5], [1.4, -15.5]] as P2[], r = (a: number, c: number) => f.at(a, H + 0.06, c);
  m.poly(G.map(([a, c]) => r(a, c)), '#9db76a', M.RENDER, undefined, [0, 1, 0]);
  for (let k = 0; k < 4; k++) { const a = G[k], c = G[(k + 1) % 4]; for (let t = 0; t < 1; t += 0.08) { const q = r(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t); b.leaves.clump([q[0], h0 + 0.4, q[2]], [0.5, 0.4, 0.5], 7, 0.36, [[127, 156, 92], [147, 171, 98]], b.rand, 0.5); } }
  m.poly([f.at(0.2, H + 0.3, -D - 0.2), f.at(w - 0.2, H + 0.3, -D - 0.2), f.at(w - 0.2, H + 1.3, -D - 0.2), f.at(0.2, H + 1.3, -D - 0.2)], '#b9cfcb', M.GLASS, [70.02, 0, 70.98, 0, 70.98, 1, 70.02, 1]);
  m.rod(f.at(0.2, H + 1.3, -D - 0.2), f.at(w - 0.2, H + 1.3, -D - 0.2), 0.03, 0.03, '#c3ccca', 4);
  // The back of the same flats, round a glazed court.
  mass(b, { p: [at(2, -back - 1), at(w + 3, -back - 1), at(w + 3, -40), at(2, -40)], h: 8.2, y: 22.18, wc: '#e6e3dc', rc: '#5b6a7c', rk: 'iron', pitch: 0.18, over: 0.3, on: { 0: [{ code: 'v.v.v', y: 3.2 }], 1: [{ code: 'w.w.w', y: 3.2 }] } });
}

// ── West of the Fire Station ────────────────────────────────────────────────
const houses: House[] = [
  { f: [-851.3, -278.8, -838.2, -275.4], d: 13, s: 2, eave: 5.7, roof: 'hip', rc: '#767d85', rk: 'slate', wall: 'render', wc: '#d6c6bd', trim: '#ece6dc', door: '#4b4f54', at: '393 Darling Street', dn: 'ssdss', up: 'sssss', dark: '#7d797a', ver: { d: 1.8, c: '#8d9398', iron: '#e4ded2' }, chim: [[0.97, 0.4], [0.04, 0.4]] },
  { f: [-845.4, -297.2, -835, -294.6], d: 7.6, s: 1, roof: 'flat', rc: '#eceae5', rk: 'flat', wall: 'render', wc: '#e1ddd3', plain: true },
  // A pair of dark terraces behind iron railings.
  { f: [-880.7, -276.3, -875.7, -275.5], d: 9.8, s: 2, eave: 6, roof: 'gable', rc: '#cd6a48', rk: 'tile', wall: 'render', wc: '#747b78', trim: '#a9aca6', door: '#33383b', at: '397 Darling Street', dn: 'Vd', up: 'ff', dark: '#3b4044', ver: { d: 2, c: '#5b6165', bal: true, iron: '#3b4044', rail: ['bars', '#3b4044'] }, chim: [[0.95, 0.5]] },
  { f: [-885.6, -277, -880.7, -276.3], d: 9.8, s: 2, eave: 6, roof: 'gable', rc: '#b9523a', rk: 'tile', wall: 'render', wc: '#676d6b', trim: '#a9aca6', door: '#33383b', at: '399 Darling Street', dn: 'dV', up: 'ff', dark: '#3b4044', ver: { d: 2, c: '#53595d', bal: true, iron: '#33383b', rail: ['bars', '#33383b'] }, chim: [[0.05, 0.5]] },
  { f: [-883.4, -291.6, -875, -290.6], d: 6, s: 1, roof: 'flat', rc: '#eceae5', rk: 'flat', wall: 'render', wc: '#dcd9d0', plain: true },
  // Up North Street.
  { f: [-768.6, -300, -772.4, -287.6], d: 12, s: 1, roof: 'hip', rc: '#7d9c86', rk: 'iron', wall: 'render', wc: '#e4dccb', trim: '#f1ebdc', door: '#4a5a52', at: '5 North Street', dn: 'wdww', ver: { d: 1.5, c: '#7d9c86' } },
  { f: [-783.4, -298.6, -780.4, -307.6], d: 17, s: 2, roof: 'hip', rc: '#c9744f', rk: 'tile', wall: 'brick', wc: '#b5715a', trim: '#ece4d4', door: '#3f4448', at: '4–6 North Street', dn: 'wdwdw', up: 'wwwww' },
  // Behind the shops at the west end.
  { f: [-900.6, -292.6, -894.6, -291.8], d: 6.6, s: 1, roof: 'skillion', rc: '#bb5540', rk: 'iron', wall: 'brick', wc: '#b27a62', plain: true },
];
const flats: Mass[] = [
  { p: [[-872, -283], [-866, -276.8], [-848, -302.6], [-854.5, -308]], h: 8.4, wall: 'brick', wc: '#ae6a53', rc: '#8d7567', pitch: 0.42, over: 0.6, trim: '#e6ded0', on: { 0: [{ code: 'w.w', y: 0.4 }, { code: 'w.w', y: 3.1 }, { code: 'w.w', y: 5.7, high: 1.4 }], 1: [{ code: 'w.WwW.w.WwW.w', y: 0.4 }, { code: 'w.WwW.w.WwW.w', y: 3.1 }, { code: 'w.WwW.w.WwW.w', y: 5.7, high: 1.4 }], 3: [{ code: 'w.w.w.w.w', y: 3.1 }] } },
  { p: [[-875, -309], [-868.6, -302.4], [-857, -312], [-863.4, -319.4]], h: 8.4, y: 22.38, wall: 'brick', wc: '#ae6a53', rc: '#8d7567', pitch: 0.42, over: 0.6, trim: '#e6ded0', on: { 0: [{ code: 'w.w', y: 3.1 }] } },
  // 385–387, turning its side to North Street.
  { p: [[-779.4, -297.4], [-784.4, -281.4], [-792.6, -284], [-788, -300]], h: 8.6, y: 21.18, wc: '#eceae4', rc: '#dcd9d1', trim: '#cfccc4', on: { 0: [{ code: 'v.vv.v', y: 0.3 }, { code: 'v.vv.v', y: 3 }, { code: 'v.vv.v', y: 5.8 }] } },
];
const PINK = '#ecc9cd', END: Shop[] = [
  { at: '401 Darling Street', p: [[-895.7, -274.3], [-885.7, -272.8], [-883.9, -286.4], [-893.8, -287.8]], h: 6.4, wc: '#8d8475', trim: '#b9b1a2', rc: '#a3adb3', rk: 'iron', tile: '#55534f', par: { h: 0.6 },
    fronts: [{ from: 0.03, to: 0.3, c: '#3c3f43', fit: 'bottles', tiles: ['#d9893f'] }, { from: 0.36, to: 0.6, c: '#3c3f43', door: 0, fit: 'office' }, { from: 0.66, to: 0.97, c: '#5b5f62', kind: 'fold', top: 2.6, fit: 'cafe', goods: ['stools'] }], awn: { d: 2.6, c: '#c9c6bd', edge: '#e9a04a', deep: 0.5 } },
  { at: '403–405 Darling Street', p: [[-903.8, -275.5], [-895.7, -274.3], [-893.7, -288], [-901.8, -289.2]], h: 7, wc: '#a5abae', trim: '#efede7', rc: '#b9bdbe', sc: ['#d9d8d3', undefined], up: { code: 'www', high: 1.9, y: 3.95 }, heads: 'flat', bands: [[6.65, 0.14]], par: { h: 0.75 }, tile: '#54585c',
    fronts: [{ from: 0.04, to: 0.62, c: '#35383c', door: 0.5, fit: 'hair', form: 'recess', tiles: ['#e3e2dc', '#4a4f55'], goods: ['bench'] }, { from: 0.68, to: 0.97, c: '#5d6f78', door: 0, fit: 'clothes' }], awn: { d: 2.6, c: '#8b9093', edge: '#3a3d42', deep: 0.6, text: 'BLOKES' } },
  { at: '407 Darling Street', p: [[-908.9, -276.3], [-903.8, -275.5], [-901.8, -289.2], [-906.6, -293]], h: 3.7, wc: '#f0e4cb', trim: '#e3d3b3', rc: '#dcdad4', tile: '#5d6165', par: { h: 1.7, tops: 'pier' }, fronts: [{ from: 0.05, to: 0.95, c: '#5d6e62', stall: '#8c9a86', door: 0.72, fit: 'homewares', form: 'bay', goods: ['pots'] }], awn: { d: 2.6, c: '#8b9093', edge: '#44474c', deep: 0.62, text: 'Burrow & Be' } },
  { at: '409 Darling Street', p: [[-913.9, -277.1], [-908.9, -276.3], [-906.6, -293], [-911, -290]], h: 3.7, wc: PINK, trim: '#f3e2e2', rc: '#e6e4df', tile: '#ead5d5', par: { h: 1.25, ped: 'arch', w: 2.6, tops: 'pier' }, fronts: [{ from: 0.05, to: 0.95, c: '#ecdcd9', stall: PINK, door: 0.7, fit: 'bottles', lead: '#cf93a4', goods: ['pots', 'mat'] }], awn: { d: 2.6, c: '#dcdad4', edge: '#efece4', deep: 0.44, text: 'ANGEL AROMATICS', fg: '#6b6a68' } },
  { at: '411 Darling Street', p: [[-919, -277.8], [-913.9, -277.1], [-911, -290], [-917.2, -287.9]], h: 3.7, wc: '#5d6064', trim: '#75787c', rc: '#dcdad4', tile: '#3c3e42', par: { h: 1.25, ped: 'curl', w: 1.9, tops: 'ball' }, fronts: [{ from: 0.04, to: 0.96, c: '#35373b', stall: '#33353a', door: 0.75, fit: 'cafe', form: 'counter' }], awn: { d: 2.6, c: '#77797c', edge: '#33353a', deep: 0.62, text: 'HUNGRY BULL COFFEE', fg: '#e9e6de' } },
];
/** 413: a dark shop scribbled over in white, filling the sharp corner of King Street. */
function* wedge(b: Brush) {
  const A: P2 = [-925.9, -278.9], E: P2 = [-919, -277.8], S: P2 = [-917.4, -287.8], K: P2 = [-926.2, -280.3], y = 21.33, dark = '#404247';
  const { f, w, m, l } = shop(b, { p: [A, E, S, K], h: 3.7, floor: y, wc: '#5a5c61', trim: '#74777b', rc: '#d9a79b', tile: dark, par: { h: 1.25, tops: 'ball' }, fronts: [{ from: 0.03, to: 0.97, c: '#2f3135', kind: 'fold', top: 2.6, fit: 'bar' }] });
  const k = Frame.wall(...S, ...K, y), kw = long(S, K);
  m.box(k, 0, -0.5, 0, kw, 3.3, 0.03, dark, M.RENDER, 'bd'); m.box(k, -0.03, 3.7, -0.2, kw + 0.03, 4.95, 0.02, '#5a5c61', M.RENDER); m.box(k, -0.05, 4.95, -0.26, kw + 0.05, 5.07, 0.1, '#74777b'); m.box(l, 0, 3.7, -0.2, long(K, A), 4.95, 0.02, '#5a5c61', M.RENDER); m.box(l, -0.05, 4.95, -0.26, long(K, A) + 0.05, 5.07, 0.1, '#74777b');
  for (const x of [0.12, 0.5, 0.88]) { dot(m, f, x * w, 4.45, 0.05, 0.24, '#8b8e91'); }
  front(m, k, kw * 0.45, kw * 0.97, { c: '#2f3135', kind: 'fold', top: 2.6 }); front(m, k, kw * 0.24, kw * 0.36, { c: '#2f3135', door: 0, top: 2.5 });
  yield;
  // Scribbles over the folding panes' lower halves and the piers.
  scribble(m, f, 0.1, w - 0.1, 0.05, 1.05, 0.15, 90, 5); scribble(m, f, 0.1, w - 0.1, 2.62, 3.05, 0.06, 40, 6); scribble(m, k, kw * 0.4, kw - 0.05, 0.05, 1.05, 0.15, 90, 7); scribble(m, k, 0.1, kw * 0.22, 0.05, 2.9, 0.06, 60, 8); scribble(m, l, 0.02, long(K, A) - 0.02, 0.05, 3, 0.06, 45, 9);
  const lip = skirt(b, [[-921.2, -284.5], K, A, E], [y + 3.02, y + 3.02, y + 3.02, y + 3.02], 2.4, 0.5, '#e4e2dc', '#f0eee8', 1.1);
  b.signs.add(lip[2].f, lip[2].w * 0.45, 0.06, 0.03, 2.6, 0.38, 'TIPO “00”', '#f0eee8', '#4a4b4e'); b.signs.add(lip[0].f, lip[0].w * 0.6, 0.06, 0.03, 2.4, 0.38, 'TIPO “00”', '#f0eee8', '#4a4b4e');
  // Benches and tables outside, and next door.
  for (const [u, v, a] of [[-922.8, -277.2, 0.15], [-916.6, -276, 0.14], [-914.4, -275.7, 0.14]]) { const g = new Frame(u, ground(u, v), v, Math.cos(a), Math.sin(a)), n = b.chunks.at(u, v); n.box(g, -0.8, 0.68, -0.3, 0.8, 0.74, 0.3, '#c9a877'); for (const s of [-0.65, 0.65]) n.box(g, s - 0.04, 0, -0.26, s + 0.04, 0.68, 0.26, '#a08258', M.PLAIN, 'td'); n.box(g, -0.8, 0.42, 0.4, 0.8, 0.46, 0.66, '#c9a877'); for (const s of [-0.65, 0.65]) n.box(g, s - 0.04, 0, 0.42, s + 0.04, 0.42, 0.62, '#a08258', M.PLAIN, 'td'); b.solids.push({ top: g.oy + 0.8, p: [g.at(-0.8, 0, -0.3), g.at(0.8, 0, -0.3), g.at(0.8, 0, 0.66), g.at(-0.8, 0, 0.66)].map((q): P2 => [q[0], q[2]]) }); }
}
function* west(b: Brush) {
  for (const s of END) {
    const { f, w, m } = shop(b, s);
    if (s.at!.startsWith('401')) {
      // Dark panes and an orange panel on one side, a recessed balcony on the other, and a sign hung out over the street.
      panes(m, f, 0.7, 4.35, 2.7, 6.1, 2, 1, '#45484b', M.GLASS, 0.01); m.box(f, 3.3, 4.3, 0, 4.1, 6.1, 0.06, '#e58a44', M.PLAIN, 'b');
      m.box(f, w * 0.55, 3.95, 0, w * 0.97, 6.3, 0.02, '#4e4d4b', M.RENDER, 'b'); panes(m, f, w * 0.6, 4.1, w * 0.92, 6, 3, 1, '#6d6b66', M.GLASS, 0.03); railing(m, f.at(w * 0.55, 3.95, 0.35), f.at(w * 0.97, 3.95, 0.35), 1, '#4a4d50', M.BARS); m.box(f, w * 0.55, 3.8, 0, w * 0.97, 3.95, 0.4, '#77716a');
      for (const x of [w * 0.55, w * 0.97]) m.box(f, x - 0.12, 3.8, 0, x + 0.12, 6.4, 0.4, s.wc, M.RENDER, 'b');
      m.box(f, w * 0.5 - 0.1, 4.3, 0.25, w * 0.5 + 0.1, 6, 1.5, '#e58a44'); m.box(f, w * 0.55, 3.05, 2.62, w, 3.55, 2.66, '#efece4');
    } else if (s.at!.startsWith('403')) for (const z of [4.2, 9.4]) chimney(m, f, 0.45, -z, 6.8, 9.3, '#dcd8cf', M.RENDER);
    else if (s.at!.startsWith('407')) for (let k = 0; k < 3; k++) m.box(f, 0.4 + k * ((w - 0.6) / 3), 4.35, 0, 0.2 + (k + 1) * ((w - 0.6) / 3), 4.95, 0.03, '#b58468', M.RENDER, 'b');
    else if (s.at!.startsWith('411')) { m.box(f, w * 0.36 - 0.5, 4.75, 0.3, w * 0.36 + 0.5, 5.85, 0.38, '#5d6064'); dot(m, f, w * 0.36, 5.3, 0.4, 0.4, '#efece4'); m.blob(f.at(w * 0.36, 5.28, 0.42), [0.18, 0.24, 0.03], '#5d6064', 1, 0, 7); }
    yield;
  }
  yield* wedge(b);
}

const garden: Part['trees'] = [
  // The overgrown ground in front of 393 and the flats.
  [-838.8, -265.8, 3.5, 'leafy', -839, -267], [-845.4, -268.4, 3, 'leafy'], [-856.6, -272.6, 5, 'fig', -857, -273.4], [-862, -270.4, 3, 'leafy', -862, -271.4], [-866.6, -274, 3.3, 'jac'], [-872, -274.4, 2.4, 'magnolia'], [-846.6, -275, 2.6, 'palm', -847.6, -274], [-842.4, -271.8, 2.4, 'palm'],
  [-855, -285.6, 5, 'jac'], [-833.4, -282.6, 3.6, 'leafy'], [-829.6, -291.8, 3, 'jac'], [-836, -303.6, 5, 'leafy'], [-846, -311, 4.6, 'leafy'], [-880, -297.6, 3.8, 'leafy'], [-889, -301.8, 5, 'jac'], [-892.6, -308.6, 3.6, 'jac'], [-907.4, -297.2, 2, 'shrub'], [-876.6, -326, 5, 'leafy'], [-884, -287, 1.8, 'shrub'],
];

/** The north side of Darling Street, from Rowntree Street to King Street, and what stands behind it. */
export const NORTH: Part = {
  houses, trees: garden,
  open: [[[-786, -245], [-746, -230], [-731, -236], [-722, -264], [-764, -283], [-776, -283]], [[-824, -260], [-793, -247.6], [-783.6, -278], [-797, -284], [-816, -286]], [[-931.5, -278.6], [-927, -277], [-885.4, -271.2], [-883.6, -288.4], [-917, -289.6], [-926, -283.6]], [[-835.4, -263], [-867, -267], [-867, -272], [-836, -268]]],
  fences: [{ p: [-836.4, -265.6, -851, -267.8, -866, -270.1], h: 1.75, c: '#7d8386', k: 'bars' }, { p: [-866.2, -270.1, -875.7, -271.6], h: 1.75, c: '#a8937d', k: 'paling' }, { p: [-876, -271.6, -885.6, -273.1], h: 1.1, c: '#3b4044', k: 'bars', base: [0.3, '#6d6f70', 'render'] }],
  patches: [{ k: 'gravel', p: [[-836.6, -266], [-840, -266.4], [-838.8, -275], [-834.6, -274]] }, { k: 'pave', p: [[-835, -284], [-820.6, -280], [-812, -304], [-829, -309]] }, { k: 'pave', p: [[-895.6, -288.6], [-885.8, -287], [-884, -305.6], [-894, -307]] }, { k: 'pave', p: [[-823.6, -260.4], [-821.2, -259.2], [-814, -282], [-817, -283.4]] }],
  marks: [
    { x: -743, z: -231.8, at: '363 Darling Street' }, { x: -752, z: -233, at: '367 Darling Street' }, { x: -768, z: -239.4, at: '369 Darling Street' }, { x: -780, z: -244, at: '371 Darling Street' }, { x: -728.6, z: -250.6, at: '2A Rowntree Street' },
    { x: -813.6, z: -256.4, at: '383A Darling Street' }, { x: -868, z: -279, at: '1 King Street' }, { x: -923, z: -278.4, at: '413 Darling Street' }, { x: -921, z: -285.6, at: '413 Darling Street' }, ...LOW.map(mark), ...END.map(mark),
  ],
  *build(b) {
    yield* parade(b); yield;
    yield* tower(b); yield;
    for (const s of LOW) { const { f, w, m } = shop(b, s); if (s.at!.startsWith('379')) for (const x of [0.02, 0.33, 0.64, 0.96]) m.box(f, x * w, 0, 0, x * w + 0.3, 3.1, 0.14, '#f3f0e8', M.RENDER, 'bd'); yield; }
    yield* boxes(b); yield;
    for (const q of flats) { mass(b, q); yield; }
    yield* west(b); yield;
    // Pots and tables outside the café on the corner of North Street.
    for (const [x, z, c] of [[-800.2, -249.7, 0.5], [-797.8, -248.8, 1.6], [-795.6, -247.9, 0.2]]) { cafeTable(b.chunks.at(x, z), x, z, { chairs: [c, c + 3], tone: '#b99b72', top: '#e4ddcf' }); b.discs.push([x, z, 0.6]); }
    pot(b, -801.6, ground(-801.6, -250), -250, 0.34, undefined, '#e9e5da');
    // What grows through the fence.
    for (let i = 0; i < 13; i++) { const x = -838 - i * 2.15, z = -266.6 + (x + 838) * 0.155; spill(b, x, z, 0.7 + (i % 3) * 0.25, [1.1, 0.8 + (i % 3) * 0.25, 0.7], ['#6c8a55', '#7f9c5c', '#5d7c50'], 16); }
    hedge(b, -876.6, -272.5, -879.4, -272.9, 0.9); hedge(b, -881.6, -273.3, -885, -273.8, 0.8);
    for (const [x, z] of [[-878.6, -273.6], [-883, -274.2]]) spill(b, x, z, 0.6, [1.2, 0.6, 0.5], [mixHex('#7f9c5c', '#b9c46a', 0.4), '#93ab62'], 14);
  },
};
