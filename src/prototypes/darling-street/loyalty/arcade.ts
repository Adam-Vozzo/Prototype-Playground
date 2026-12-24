import { arched, bays } from '../kit';
import { ground, lay } from '../land';
import { Frame, hex, type V3 } from '../mesher';
import { front, mark, plan, shop, type Front, type Shop } from '../parade';
import { bench, pot } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { doorstep, long, mass, NORTHWARD, wall } from './bits';

/** Balmain Village Arcade, 269 to 271, across the road from the supermarket: two long sheds of little shops, and a tiled way between them under a barrel of tinted glass. */
const A: P2 = [-424.1, -104.3], Z: P2 = [-409.2, -100.9], L = long(A, Z), U: P2 = [(Z[0] - A[0]) / L, (Z[1] - A[1]) / L];
/** A spot `s` metres along the front from its left end, `t` metres back. */
const P = (s: number, t: number): P2 => [A[0] + U[0] * s + NORTHWARD[0] * t, A[1] + U[1] * s + NORTHWARD[1] * t];
/** The way through, from `W` to `E` along the front; the sheds reach back to `BACK`; `OUT` is how far the glass comes out over the footpath. */
const W = 6.5, E = 9.5, BACK = 39.4, OUT = 2.15, D = 2.1;
const CREAM = '#efe9db', IRON = '#5b6b72', MAROON = '#8a4a4c', CLAY = '#b9705a', TILE = '#e7dcc4';

const SHOPS: Shop[] = [
  { at: '271 Darling Street', p: [P(0, 0), P(W, 0), P(W, BACK), P(0, BACK)], h: 4.4, wc: CREAM, trim: '#d5cbb8', rc: '#d3d2cb', rk: 'iron', fronts: [{ from: 0.05, to: 0.47, c: '#5a4a40', door: 0.8, form: 'recess', fit: 'hair', lead: '#a9765a' }, { from: 0.53, to: 0.95, c: '#4c6076', door: 0.2, stall: '#5f7a94', fit: 'clothes' }], awn: { d: D, y: 2.95, c: MAROON, edge: '#7b4143', kind: 'bull', drop: 0.75, deep: 0.36 } },
  { at: '269 Darling Street', p: [P(E, 0), P(L, 0), P(L, BACK - 2), P(E, BACK - 2)], h: 4.4, wc: CREAM, trim: '#d5cbb8', rc: '#c6c7c2', rk: 'iron', fronts: [{ from: 0.05, to: 0.95, c: '#6b4a38', kind: 'fold', fit: 'bread', goods: ['stools', 'board'] }], awn: { d: D, y: 2.95, c: '#cfc9ba', edge: '#7b5b45', kind: 'lean', drop: 0.5, deep: 0.4, text: 'Taste Baguette', fg: '#f3e6c8' } },
];

type Bay = Omit<Front, 'from' | 'to'> & { name?: string; sign?: string };
/** The little shops, from the street inwards: left as you walk in, then right. */
const LEFT: Bay[] = [
  { c: '#4c6076', door: -1, fit: 'clothes' }, { c: '#7a4b3c', door: 0.7, fit: 'homewares', form: 'recess', name: 'Shop 3', sign: '#7a4b3c' }, { c: '#e9e5da', door: 0.3, fit: 'chemist', stall: '#7fa0b8', name: 'PATHOLOGY', sign: '#476b8f' }, { c: '#4f6b5c', door: 0.7, fit: 'books', name: 'Shop 5', sign: '#4f6b5c' },
  { c: '#5a4a5e', door: 0.3, fit: 'office', name: 'Shop 7', sign: '#6d5b73' }, { c: '#3f4a52', door: 0.7 }, { c: '#7a5a42', door: 0.3 }, { c: '#4c6076', door: 0.7 },
], RIGHT: Bay[] = [
  { c: '#6b4a38', kind: 'fold', fit: 'bread' }, { c: '#e9e5da', door: 0.3, fit: 'hair', stall: '#d9a9a0', name: 'BEAUTY', sign: '#b0716c' }, { c: '#41515a', door: 0.7, fit: 'toys', name: 'Shop 8', sign: '#41515a' }, { c: '#7d5a3c', door: 0.3, fit: 'shoes', form: 'recess', name: 'Shop 6', sign: '#7d5a3c' },
  { c: '#4f6b5c', door: 0.7, fit: 'glasses', name: 'Shop 4', sign: '#4f6b5c' }, { c: '#7a4b3c', door: 0.3 }, { c: '#41515a', door: 0.7 }, { c: '#e9e5da', door: 0.3 },
];

function* arcade(b: Brush) {
  for (const s of SHOPS) { shop(b, s); yield; }
  const y0 = doorstep(P(W, 0), P(E, 0)), m = b.chunks.at(...P((W + E) / 2, 6)), deep = b.chunks.at(...P((W + E) / 2, 26)), f = Frame.wall(...A, ...Z, y0), mid = (W + E) / 2;
  /** The ground climbs a little on the way through, and the walls and roof with it. */
  const rise = (t: number) => ground(...P(mid, Math.max(0, t))) - y0, SPRING = 3.72, R = (E - W) / 2, HIGH = 1.2;

  // Underfoot: cream tiles with a clay border, and a row of diamonds down the middle.
  for (let t = -0.35; t < BACK; t += 3) { const q = Math.min(BACK, t + 3), o = t < 14 ? m : deep; lay(o, [P(W, t), P(E, t), P(E, q), P(W, q)], TILE, M.RENDER, 0.028, U); for (const [s0, s1] of [[W + 0.16, W + 0.34], [E - 0.34, E - 0.16]]) lay(o, [P(s0, t), P(s1, t), P(s1, q), P(s0, q)], CLAY, M.PLAIN, 0.044, U); }
  for (let t = 0.6; t < 30; t += 1.2) lay(t < 14 ? m : deep, [P(mid - 0.42, t), P(mid, t + 0.42), P(mid + 0.42, t), P(mid, t - 0.42)], Math.round(t / 1.2) % 2 ? CLAY : '#8fa39b', M.PLAIN, 0.044, U);
  yield;

  // The little shops: a glazed front to each with a painted board over it, and a cream pier between.
  const n = LEFT.length, cw = BACK / n;
  for (const [side, row] of [[wall(P(W, 0), P(W, BACK), y0), LEFT], [wall(P(E, BACK), P(E, 0), y0), RIGHT]] as [Frame, Bay[]][]) for (const [i, q] of row.entries()) {
    const x0 = row === LEFT ? i * cw : BACK - (i + 1) * cw, y = rise((i + 0.5) * cw), o = i < 3 ? m : deep, { name, sign, ...rest } = q;
    front(o, side, x0 + 0.34, x0 + cw - 0.34, { ...rest, top: 2.5 }, y);
    o.box(side, x0 - 0.2, -0.4, 0, x0 + 0.2, 4.4, 0.14, CREAM, M.RENDER, 'bd'); o.box(side, x0 + 0.24, y + 2.72, 0, x0 + cw - 0.24, y + 3.16, 0.16, sign ?? '#d8cdb8', M.PLAIN, 'b');
    if (name) b.signs.add(side, x0 + cw / 2, y + 2.77, 0.18, 2.4, 0.34, name, sign!, '#f4eedd');
    if (i % 3 === 2) yield;
  }
  yield;

  // Overhead: hoops of iron from wall to wall with glass on their shoulders, open to the sky along the crown.
  const arc = (t: number, deg: number, r = R): V3 => { const a = (deg * Math.PI) / 180, [x, z] = P(mid - Math.cos(a) * r, t); return [x, y0 + rise(t) + SPRING + Math.sin(a) * HIGH * (r / R), z]; };
  const STEPS = [0, 22, 45, 68, 90, 112, 135, 158, 180], k = Math.round((BACK + OUT) / 1.66);
  for (let i = 0; i <= k; i++) {
    const t = -OUT + ((BACK + OUT) * i) / k, u = -OUT + ((BACK + OUT) * (i + 1)) / k, o = t < 14 ? m : deep, stout = i === 0 ? 0.075 : 0.04;
    for (let j = 0; j + 1 < STEPS.length; j++) o.rod(arc(t, STEPS[j]), arc(t, STEPS[j + 1]), stout, stout, IRON, 4);
    if (i === k) break;
    for (const a of [45, 90, 135]) o.rod(arc(t, a), arc(u, a), 0.028, 0.028, IRON, 3);
    for (const j of u < 0.4 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 6, 7]) o.poly([arc(t, STEPS[j], R - 0.03), arc(u, STEPS[j], R - 0.03), arc(u, STEPS[j + 1], R - 0.03), arc(t, STEPS[j + 1], R - 0.03)], j % 2 ? '#8fa6b0' : '#7f97a3', M.PLAIN);
    if (i % 6 === 5) yield;
  }
  for (const s of [W, E]) m.box(wall(P(s, -OUT), P(s, 0), y0), 0, SPRING - 0.16, -0.07, OUT, SPRING + 0.02, 0.07, IRON, M.PLAIN);
  yield;

  // The mouth: cream piers, an arch over them with its spokes, and the name across the street end of the glass.
  const cream = '#f3eee2', ring = (r: number, h: number, a: number): P2 => [mid - Math.cos((a * Math.PI) / 180) * r, SPRING + Math.sin((a * Math.PI) / 180) * h];
  for (const s of [W, E]) m.box(f, s - 0.24, -0.5, -0.1, s + 0.24, SPRING + 0.1, 0.16, cream, M.RENDER, 'd');
  for (let j = 0; j + 1 < STEPS.length; j++) m.poly([ring(R - 0.06, HIGH - 0.06, STEPS[j]), ring(R - 0.06, HIGH - 0.06, STEPS[j + 1]), ring(R + 0.2, HIGH + 0.22, STEPS[j + 1]), ring(R + 0.2, HIGH + 0.22, STEPS[j])].map(([x, y]) => f.at(x, y, 0.12)), cream, M.PLAIN);
  for (const a of [35, 63, 90, 117, 145]) m.rod(f.at(mid, SPRING, 0.06), f.at(...ring(R, HIGH, a), 0.06), 0.03, 0.025, cream, 4);
  const lip = Frame.wall(...P(W, -OUT), ...P(E, -OUT), y0);
  m.box(lip, -0.06, SPRING - 0.6, -0.08, E - W + 0.06, SPRING + 0.02, 0.05, MAROON, M.PLAIN); b.signs.add(lip, R, SPRING - 0.54, 0.07, E - W - 0.1, 0.48, 'BALMAIN VILLAGE ARCADE', MAROON, '#f3e6c8');
  m.box(f, W + 0.24, SPRING - 0.86, -0.06, E - 0.24, SPRING - 0.02, 0.06, cream, M.PLAIN); b.signs.add(f, mid, SPRING - 0.78, 0.08, 2.3, 0.3, 'Douglass Hanly Moir', '#f1efe8', '#476b8f'); b.signs.add(f, mid, SPRING - 0.42, 0.08, 2.3, 0.3, 'Balmain Alterations', '#5f86ad', '#f4f1e6');
  yield;

  // Globes on rods down the middle, a bench, pots by the piers, and a big planter where you turn back.
  for (let t = 3.4; t < BACK - 2; t += 5) { const [x, z] = P(mid, t), h = y0 + rise(t) + SPRING, o = t < 14 ? m : deep; o.rod([x, h + HIGH, z], [x, h - 0.32, z], 0.018, 0.018, IRON, 3); o.blob([x, h - 0.5, z], [0.2, 0.2, 0.2], '#fbf0cd', 1, 0, 8); }
  { const [x, z] = P(W + 0.62, 13.6); bench(b.chunks.at(x, z), x, z, Math.atan2(U[1], U[0]), 1.7, '#a5673f', '#3b3e42', false); b.segs.push([...P(W + 0.62, 12.7), ...P(W + 0.62, 14.5)]); }
  for (const [s, t] of [[E - 0.45, 4.9], [E - 0.45, 14.8]]) { const [x, z] = P(s, t); pot(b, x, ground(x, z), z, 0.3, ['#6f9457', '#8fae66', '#567a4c']); b.discs.push([x, z, 0.28]); }
  {
    const [x, z] = P(mid, 21), y = ground(x, z), o = b.chunks.at(x, z), G = ['#6f9457', '#86a860', '#5b7f4e', '#a3bd6c'].map(hex);
    o.rod([x, y - 0.1, z], [x, y + 0.6, z], 0.72, 0.86, CLAY, 14, M.RENDER); o.poly(Array.from({ length: 12 }, (_, i): V3 => [x + Math.cos(-i * 0.5236) * 0.8, y + 0.57, z + Math.sin(-i * 0.5236) * 0.8]), '#7d6a54', M.RENDER, undefined, [0, 1, 0]);
    b.leaves.clump([x, y + 0.95, z], [0.72, 0.42, 0.72], 60, 0.34, G, b.rand, 0.4); o.rod([x, y + 0.5, z], [x + 0.06, y + 1.9, z], 0.05, 0.04, '#8f7d69', 5); b.leaves.clump([x, y + 2.1, z], [0.6, 0.5, 0.6], 44, 0.36, G, b.rand, 0.5);
    b.discs.push([x, z, 0.9]); b.segs.push([...P(W, 21), ...P(E, 21)]);
  }
  yield;

  // The block across the far end, and daylight on the wall you see from the street.
  mass(b, [P(0, BACK + 0.1), P(L, BACK + 0.1), P(L, 48.4), P(0, 48.4)], y0 + rise(BACK), 5.2, '#ddd8ca', '#eceae2', { pitch: 0.1 });
  const e = wall(P(W, BACK + 0.1), P(E, BACK + 0.1), y0 + rise(BACK)); deep.box(e, 0.05, 0, 0, E - W - 0.05, 4.6, 0.05, '#fdf3d6', M.PLAIN, 'bd'); arched(deep, e, R, 0, 1.7, 2.9, 0.06, '#8fae9d', { bars: 4 });
  const back = P(L, 48.4); bays(b.chunks.at(...back), wall(back, P(0, 48.4), y0 + rise(BACK)), 0.6, L - 0.6, 0, 'r.w.d.r', { trim: '#e6e1d5', door: '#6d7a78', dark: '#9aa5a5', panes: 1 });
  for (const s of [W + 0.12, E - 0.12]) b.segs.push([...P(s, -0.12), ...P(s, 0.1)]);
  // What keeps the walker's camera under the glass.
  b.solids.push({ p: [P(W, 0.4), P(E, 0.4), P(E, BACK), P(W, BACK)], top: y0 + 6, under: y0 + SPRING + 0.75 });
}

export const ARCADE: Part = {
  patches: [{ k: 'pave', p: [P(W, -0.4), P(E, -0.4), P(E, BACK), P(W, BACK)] }],
  marks: SHOPS.map(mark), plans: [...SHOPS.map(plan), { p: [P(W, -OUT), P(E, -OUT), P(E, BACK), P(W, BACK)], c: '#7f97a3' }],
  *build(b) { yield* arcade(b); },
};
