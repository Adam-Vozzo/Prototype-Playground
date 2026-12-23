import { gable, glass, hip, railing, type RoofSpec } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type Mesher } from '../mesher';
import { panes } from '../parade';
import { spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { lid, long, rise, segment, shell, wall } from './south-kit';

// ── 366A: the telephone exchange, brick, 1960s ──────────────────────────────
const X0: P2 = [-745.6, -199.7], X1: P2 = [-759.4, -202.1], X2: P2 = [-763.3, -184.4], X3: P2 = [-749.2, -181.2];
/** Three tall storeys of orange brick, long windows on Montague Street, and on the side towards Darling Street a screen of concrete cells with a porthole in each. */
function* exchange(b: Brush) {
  const { chunks, solids, leaves, rand } = b, m = chunks.at(-752, -196), y = ground(-746, -198) + 0.1, BRICK = '#ad7459', TOP = 10.4, PALE = '#dcdad2';
  const f = wall(X0, X1, y), W = long(X0, X1), g = wall(X3, X0, y), L = long(X3, X0);
  shell(m, [X0, X1, X2, X3], y, TOP, BRICK, M.BRICK); lid(m, [X0, X1, X2, X3], y + TOP - 0.1, '#e6e0d2');
  for (const [p, q] of [[X0, X1], [X3, X0], [X1, X2]] as [P2, P2][]) m.box(wall(p, q, y), -0.05, TOP, -0.3, long(p, q) + 0.05, TOP + 0.16, 0.08, '#e4dfd3', M.PLAIN);
  // The screen
  const s0 = 3.3, cols = 9, rows = 4, cell = (W - 0.5 - s0) / cols, lo = 2.1, high = 1.5;
  m.box(f, s0 - 0.12, lo - 0.12, 0, W - 0.38, lo + rows * high + 0.12, 0.16, PALE, M.RENDER, 'b'); m.box(f, s0, lo, 0.1, W - 0.5, lo + rows * high, 0.2, '#747d86', M.RENDER, 'b');
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = s0 + cell * (i + 0.5), q = lo + high * (j + 0.5), ring = (r: number, z: number, turn = 0) => Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2 + turn; return f.at(x + Math.cos(a) * r, q + Math.sin(a) * r, z); });
    m.poly(ring(0.52, 0.27, 0.39), '#eeece4', M.RENDER); m.poly(ring(0.33, 0.29, 0.39), '#5c7488');
    for (const [a, c] of [[0, 0.16], [Math.PI / 2, 0.16]]) m.poly([[-0.33, -c / 2], [0.33, -c / 2], [0.33, c / 2], [-0.33, c / 2]].map(([u, v]) => f.at(x + (a ? -v : u) * 0.98, q + (a ? u : v) * 0.98, 0.295)), j % 2 ? '#8ba0ae' : '#7d94a4');
  }
  yield;
  for (const q of [2.2, 5.2, 8.0]) m.box(f, 0.4, q - 0.1, 0, 2.7, q + 1.5, 0.05, PALE, M.PLAIN, 'b'), panes(m, f, 0.5, q, 2.6, q + 1.4, 3, 1, '#e9e6dd', M.GLASS, 0.04);
  // Montague Street: three rows of wide windows between brick piers, and the loading door.
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
    const x = 1.9 + i * 3.7, q = 1.1 + r * 3.15;
    if (!r && i === 1) { m.box(g, x - 1.4, -0.4, 0, x + 1.4, 3, 0.06, '#7d868c', M.PALING, 'bd'); continue; }
    m.box(g, x - 1.5, q - 0.16, 0, x + 1.5, q, 0.16, PALE, M.PLAIN, 'b'); panes(m, g, x - 1.35, q + 0.05, x + 1.35, q + 1.55, 3, 1, '#ece9e0', M.GLASS, 0.02);
  }
  for (const q of [3.9, 7.05]) m.box(g, 0, q, 0, L, q + 0.18, 0.05, PALE, M.PLAIN, 'b');
  // The stair and lift rise above the roof, with aerials and ducts for company.
  const t = wall([-748.6, -196.2], [-757.6, -197.8], y); m.box(t, 0, TOP - 0.2, -5.4, 5, 13.2, 0, BRICK, M.BRICK, 'd'); m.box(t, -0.1, 13.2, -5.5, 5.1, 13.36, 0.1, '#e4dfd3', M.PLAIN); m.box(t, 5, TOP - 0.2, -5, 9.1, 12, -0.6, mixHex(BRICK, '#8d5a48', 0.4), M.BRICK, 'd');
  for (const x of [0.7, 1.5, 2.4]) m.rod(t.at(x, 13.3, -1), t.at(x, 15.4 + (x % 1), -1), 0.05, 0.04, '#b9bcbc', 4);
  const h = wall([-752, -186], [-758, -187.2], y); m.box(h, 0, TOP, -2.6, 5, TOP + 1.3, 0, '#c8cbc8', M.IRON, 'd');
  solids.push({ p: [X0, X1, X2, X3], top: y + TOP });
  yield;
  // The corner garden: a wall of creeper, beds of strappy things, a young tree.
  for (const [ax, az, bx, bz] of [[-747.2, -203.6, -750.6, -205], [-750.6, -205, -756.4, -206.6]]) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 0.8), q = Frame.wall(ax, az, bx, bz, ground((ax + bx) / 2, (az + bz) / 2));
    m.box(q, 0, -0.6, -0.12, len, 2.5, 0, '#6f8558', M.RENDER, 'd');
    for (let i = 0; i < n; i++) for (const v of [0.6, 1.5, 2.4]) leaves.clump(q.at((len * (i + 0.5)) / n, v, 0.05), [0.6, 0.6, 0.3], 11, 0.46, [[108, 146, 84], [134, 167, 92], [92, 126, 74], [159, 181, 104]], rand, 0.8);
    b.segs.push([ax, az, bx, bz]);
  }
  const strap = ['#a7b98f', '#93ab62', '#7f9c5c'], red = ['#8a4b55', '#a5606a', '#6f8a52'];
  for (const [ax, az, bx, bz] of [[-747.6, -205.6, -750.6, -209.4], [-751.6, -208.8, -756.6, -210.8]]) {
    const len = Math.hypot(bx - ax, bz - az), q = Frame.wall(ax, az, bx, bz, ground((ax + bx) / 2, (az + bz) / 2)), k = chunks.at(ax, az);
    k.box(q, 0, -0.4, -0.75, len, 0.3, 0.75, '#c9c2b2', M.STONE, 'd'); k.box(q, 0.12, 0.28, -0.63, len - 0.12, 0.33, 0.63, '#6d5a47', M.RENDER, 'd');
    for (let i = 0, n = Math.round(len / 0.75); i < n; i++) { const [px, , pz] = q.at((len * (i + 0.5)) / n, 0, (i % 2) * 0.5 - 0.25); spill(b, px, pz, 0.62, [0.5, 0.42, 0.5], i % 3 ? strap : red, 15, 0.4); }
    solids.push({ p: ([[0, 0.75], [len, 0.75], [len, -0.75], [0, -0.75]] as P2[]).map(([x, z]): P2 => { const v = q.at(x, 0, z); return [v[0], v[2]]; }), top: q.oy + 0.4 });
  }
}

// ── 372: the long brick works on the corner of Jacques Street ───────────────
const F0: P2 = [-865.1, -249.5], F1: P2 = [-898.4, -254.7], F2: P2 = [-901.7, -224.4], F3: P2 = [-868.2, -219.2];
const lerp = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** A window of small panes in a buttery frame, on a stone sill. */
const works = (m: Mesher, f: Frame, x: number, y: number, w: number, h: number, dark = false) => {
  panes(m, f, x - w / 2, y, x + w / 2, y + h, w > 0.9 ? 3 : 2, 4, dark ? '#c9b685' : '#e6d59c', M.GLASS, 0.01);
  m.box(f, x - w / 2 - 0.16, y - 0.2, 0, x + w / 2 + 0.16, y - 0.06, 0.16, '#dccba0', M.STONE, 'b'); m.box(f, x - w / 2 - 0.12, y + h + 0.07, 0, x + w / 2 + 0.12, y + h + 0.3, 0.03, '#7a4a3c', M.PLAIN, 'btd');
};
function* factory({ chunks, signs, solids }: Brush) {
  const m = chunks.at(-878, -248), k = chunks.at(-898, -236), y = ground(-875, -251.6) + 0.15, f = wall(F0, F1, y), W = long(F0, F1), g = wall(F1, F2, y), L = long(F1, F2), e = wall(F3, F0, y), BRICK = '#96705f', STRING = '#d9c89c', TOP = 8.5;
  const R1 = lerp(F1, F2, 0.5), S1 = lerp(F0, F3, 0.5), R2 = lerp(F1, F2, 0.63), S2 = lerp(F0, F3, 0.63);
  shell(m, [F0, F1, R1, S1], y, TOP, BRICK, M.BRICK); shell(k, [S1, R1, F2, F3], y, 6.9, BRICK, M.BRICK);
  // Two long roofs and the flat between them.
  const iron: RoofSpec = { c: '#8b929a', kind: M.IRON, trim: '#c9c5ba', wall: BRICK, wallKind: M.BRICK, over: 0.1, side: 0.1 };
  hip(m, wall([-865.6, -249], [-898.2, -254.1], y), W - 0.8, long(F1, R1) - 0.6, TOP - 0.4, 0.26, iron);
  lid(k, [S1, R1, R2, S2], y + 6.8, '#c6cacb', M.IRON); gable(k, wall(S2, R2, y), long(S2, R2), long(R2, F2), 6.9, 0.26, { ...iron, over: 0.3 });
  yield;
  for (const [q, l] of [[f, W], [g, L / 2], [e, L]] as [Frame, number][]) {
    const x0 = q === e ? L / 2 : 0;
    m.box(q, x0 - 0.05, TOP, -0.3, l + 0.05, TOP + 0.16, 0.09, STRING, M.PLAIN); m.box(q, x0, 7.55, 0, l, 7.75, 0.07, STRING, M.PLAIN, 'b'); m.box(q, x0, 4.02, 0, l, 4.2, 0.07, '#70503f', M.BRICK, 'b'); m.box(q, x0, -2, 0, l, 0.42, 0.06, '#6f5044', M.BRICK, 'bd');
  }
  // Eleven bays: the way in is the fourth, with a curved stone head over a pair of maroon doors.
  const n = 11, step = W / n;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5); works(m, f, x, 5.0, i ? 1.15 : 1.5, 2.05);
    if (i === 3) {
      m.box(f, x - 1.05, -0.3, 0, x + 1.05, 3.05, 0.12, '#dcc9a0', M.STONE, 'bd'); m.box(f, x - 0.75, 0, 0.1, x + 0.75, 2.45, 0.16, '#8a3440', M.PLAIN, 'bd'); glass(m, f, x - 0.72, 2.52, x + 0.72, 2.95, 0.14);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) m.box(f, x - 0.7 + c * 0.36, 0.15 + r * 0.56, 0.15, x - 0.42 + c * 0.36, 0.6 + r * 0.56, 0.185, '#a04753', M.PLAIN, 'btd');
      m.box(f, x - 1.25, 3.05, 0, x + 1.25, 3.2, 0.3, '#e6d6b0', M.PLAIN, 'b'); segment(m, f, x, 3.2, 2.5, 0.62, 0, 0.16, '#dcc9a0', '#e6d6b0', 0.14, 0.16, 8); m.box(f, x - 1.05, -0.8, 0, x + 1.05, 0.02, 0.4, '#cbb994', M.STONE, 'bd');
    } else if (i === 7) { m.box(f, x - 0.62, rise(f, x) - 0.2, 0, x + 0.62, 2.75, 0.08, '#e6d59c', M.PLAIN, 'bd'); m.box(f, x - 0.48, rise(f, x), 0.06, x + 0.48, 2.1, 0.12, '#5c4a44', M.BOARD, 'bd'); glass(m, f, x - 0.46, 2.2, x + 0.46, 2.65, 0.1); }
    else works(m, f, x, 1.05, i ? 1.15 : 1.5, 2.1);
  }
  yield;
  { // the gym's banner between the floors
    const x0 = step * 1.1, x1 = step * 6.2; m.box(f, x0, 3.78, 0, x1, 4.62, 0.12, '#4a4558', M.PLAIN, 'b'); signs.add(f, (x0 + x1) / 2, 3.86, 0.13, 5, 0.68, 'affordable FITNESS', '#4a4558', '#e58b4e');
  }
  for (const x of [step * 0.98, step * 5.02, step * 9.0]) { m.rod(f.at(x, -1, 0.1), f.at(x, 7.4, 0.1), 0.05, 0.05, '#7d5548', 5); }
  for (const [x, q] of [[step * 1.5 + 0.9, 5.1], [step * 5.5 - 1, 2.6]]) m.box(f, x - 0.4, q, 0, x + 0.4, q + 0.55, 0.42, '#d9d8d2', M.PLAIN, 'b');
  // Down Jacques Street
  for (let i = 0; i < 5; i++) { const x = 1.7 + i * 2.95; works(m, g, x, 5.0, 1.1, 1.95, true); const q = Math.max(0, rise(g, x)); if (i === 2) { m.box(g, x - 0.6, q - 1.2, 0, x + 0.6, 2.4, 0.07, '#5c3a36', M.BOARD, 'bd'); } else works(m, g, x, 1.1, 1.1, 1.9, true); }
  for (let i = 0; i < 4; i++) { const x = L * 0.63 + 1.5 + i * 2.7; works(k, g, x, 4.4, 1.05, 1.5, true); if (i === 1) m.box(g, x - 1.3, rise(g, x) - 0.4, 0, x + 1.3, 2.6, 0.07, '#8d959a', M.PALING, 'bd'); else works(k, g, x, 1.0, 1.05, 1.6, true); }
  const back = wall(F2, F3, y); for (let i = 0; i < 9; i++) works(k, back, 2.2 + i * 3.65, 3.9, 1.1, 1.7, true);
  solids.push({ p: [F0, F1, F2, F3], top: y + 7.6 });
}

/** Under the figs between the works and the hall: a path to the back, leaf litter, ferns, and an iron gate. */
function figs(b: Brush) {
  const m = b.chunks.at(-862, -244);
  // Old figs are bundles of stems: pale ones leaning out of the trunk, and roots let down from the boughs.
  for (const [cx, cz, n] of [[-858.6, -245.2, 9], [-862.8, -240.2, 8]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4 * b.rand(), r = 0.75 + b.rand() * 0.55, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = ground(x, z), t = 0.13 + b.rand() * 0.14, top = 6.2 + b.rand() * 1.4, lean = 0.9 + b.rand() * 1.3, c = i % 2 ? '#b3a68f' : '#9f927e';
    m.rod([x, y - 0.2, z], [x + Math.cos(a) * 0.1, y + top * 0.42, z + Math.sin(a) * 0.1], t * 1.5, t, c, 6, M.RENDER); m.rod([x + Math.cos(a) * 0.1, y + top * 0.42, z + Math.sin(a) * 0.1], [x + Math.cos(a) * lean, y + top, z + Math.sin(a) * lean], t, t * 0.35, c, 5, M.RENDER);
  }
  for (const [x, z, r] of [[-857.6, -247.6, 0.7], [-858.8, -240.4, 0.6], [-863.9, -246.4, 0.8], [-864.6, -243, 0.8], [-864.8, -238.6, 0.7], [-857.4, -236, 0.6], [-864.9, -232, 0.7]]) spill(b, x, z, r * 0.6, [r, r * 0.8, r], ['#5f7a4c', '#7f9c5c', '#8a9a55', '#a88f55'], 22, 0.42);
  const p: P2 = [-856.4, -234.5], q: P2 = [-866.4, -233], y = ground(-861, -234), g = wall(p, q, y), l = long(p, q);
  railing(m, g.at(0, 0.05, 0), g.at(l, 0.05, 0), 1.9, '#474d4c', M.BARS); for (const x of [0, l * 0.42, l * 0.6, l]) m.box(g, x - 0.12, -0.4, -0.12, x + 0.12, 2.15, 0.12, '#d3cfc4', M.RENDER, 'd');
  b.segs.push([...p, ...q]);
}

/** The south side from Montague Street to Jacques Street, but for the great buildings, which have files of their own. */
export const SOUTH: Part = {
  blocks: [
    { p: [[-750.9, -170.5], [-785.5, -177.1], [-781.9, -186.9], [-749.2, -181.2]], h: 9.6, wall: 'brick', wc: '#a76f56', rc: '#ecebe6', trim: '#ddd8cb', storeys: 3 },
    { p: [[-763.4, -183.8], [-776.6, -186], [-774, -191], [-763.2, -189.6]], h: 7, wall: 'brick', wc: '#a76f56', rc: '#ecebe6', trim: '#ddd8cb', storeys: 2 },
  ],
  houses: [
    // Jacques Street, behind the works
    { f: [-900.4, -219.2, -901.3, -214.2], d: 14, s: 2, roof: 'gableF', rc: '#ecebe6', rk: 'iron', wall: 'render', wc: '#d9d6cc', trim: '#f3f0e6', door: '#46525c', at: '2 Jacques Street', dn: 'dw', up: 'ww' },
    { f: [-886.6, -217, -887.4, -212.6], d: 10, s: 1, roof: 'skillion', rc: '#e4e4e0', rk: 'iron', wall: 'render', wc: '#d9d6cc', plain: true },
    { f: [-901.4, -213.6, -902.2, -208.9], d: 15, s: 2, roof: 'gableF', rc: '#d7dadb', rk: 'iron', wall: 'render', wc: '#c9ccca', trim: '#f1eee4', door: '#6b4a40', at: '4 Jacques Street', dn: 'wd', up: 'ww', ver: { d: 1.4, c: '#aab0b1', bal: true, lace: true, iron: '#53595c' } },
    { f: [-901.8, -208.2, -902.6, -204.2], d: 13, s: 2, roof: 'gable', rc: '#a9adb0', rk: 'iron', wall: 'render', wc: '#e6dcc4', trim: '#f4efe2', door: '#4d6158', at: '6 Jacques Street', dn: 'dw', up: 'w' },
    { f: [-902.8, -203.6, -903.6, -199], d: 13, s: 1, roof: 'gable', rc: '#a8463c', rk: 'iron', wall: 'board', wc: '#e9e4d6', trim: '#f6f3ea', door: '#7d3f38', at: '8 Jacques Street', dn: 'dw', ver: { d: 1.5, c: '#b45a4c', rail: ['bars', '#f3f0e6'] } },
  ],
  patches: [
    { k: 'pave', p: [[-742, -212], [-745.8, -199.6], [-759.4, -202.1], [-763.8, -190], [-758.4, -209.8], [-758, -219]] },
    { k: 'pave', p: [[-757, -213.4], [-778.4, -221.8], [-776.2, -216], [-757, -208.6]] },
    { k: 'pave', p: [[-787.6, -224.2], [-798.6, -228.6], [-797.4, -231.4], [-786.6, -227.2]] },
    // The lane by the hall, the yard behind it, the police yard and the court's.
    { k: 'pave', p: [[-833.6, -248], [-826.8, -245.4], [-829.4, -238], [-827.2, -223.4], [-824, -219.4], [-825.4, -207.4], [-849, -207], [-848.4, -210.6], [-830, -214.2], [-833.4, -222], [-838.6, -246]] },
    { k: 'pave', p: [[-838, -248], [-866, -251], [-865.4, -246.6], [-855.4, -243], [-838.6, -246]] },
    { k: 'pave', p: [[-800, -219.6], [-809.9, -223.5], [-811.6, -219.8], [-816.2, -196.4], [-808, -181.5], [-785.7, -177.1], [-789, -188], [-803.6, -196], [-805.6, -207]] },
    { k: 'gravel', p: [[-860.2, -249], [-862.4, -249.2], [-862.6, -234], [-863.8, -224.6], [-866.8, -224.6], [-864.4, -236], [-861.6, -236]] },
    { k: 'pave', p: [[-811, -231.8], [-809.4, -224], [-811.4, -223.6], [-813.6, -232.8]] },
  ],
  trees: [
    // Two great figs fill the gap between the hall and the works.
    [-859.6, -247.2, 7.4, 'fig', -858.6, -245.2], [-861.2, -236.6, 8, 'fig', -862.8, -240.2], [-860.8, -228.4, 6, 'fig', -863.6, -229.6],
    // The police garden, and the shade in front of the porch.
    [-800.2, -231.6, 3.3, 'leafy'], [-804.4, -226.6, 3.6, 'leafy'], [-814.6, -236.2, 6.2, 'gum', -813.6, -233.6], [-808.4, -229.4, 2.8, 'leafy'], [-803.4, -231.4, 1.5, 'shrub'], [-807, -225.4, 1.6, 'shrub'], [-818.4, -234.6, 1.4, 'shrub'], [-824.6, -226, 1.6, 'shrub'], [-815.6, -226.6, 1.7, 'shrub'],
    [-814.6, -215.4, 4.8, 'leafy'], [-820.2, -211.6, 5.6, 'leafy'], [-821.6, -218, 4, 'leafy'], [-827.4, -236.2, 2.8, 'leafy'], [-826.2, -231, 2.4, 'leafy'], [-817.4, -240.4, 1.4, 'leafy'],
    // Before the arcade, and at the corner
    [-777.4, -225.4, 1.5, 'leafy'], [-784.4, -219.4, 1.7, 'shrub'], [-780.8, -219.4, 1, 'shrub'], [-753.4, -209.4, 2.5, 'leafy', -753.4, -207.6],
    // Outside the works
    [-870.4, -253.2, 2, 'leafy'], [-884.2, -255.2, 2.2, 'leafy'],
    // Behind
    [-847.4, -205.4, 5.6, 'leafy'], [-866.4, -211.4, 6, 'leafy'], [-868.6, -202.4, 5.4, 'leafy'], [-856.8, -207.6, 2.8, 'leafy'], [-844.8, -196.6, 4.6, 'leafy'], [-830.6, -189.6, 6, 'gum'], [-877.4, -207.6, 3.4, 'leafy'], [-883.6, -201.6, 2.8, 'jac'], [-818, -200.4, 4, 'leafy'],
  ],
  cars: [
    [-833.2, -233.4, 78, '#c3c7c8', 'hatch'], [-832, -227.6, 78, '#f1efe8', 'wagon'], [-829.2, -217, 78, '#4a4e55', 'wagon'], [-838.4, -208.4, -8, '#a8483f', 'hatch'],
    [-811.4, -209.6, 102, '#f1efe8', 'wagon'], [-790.4, -186.6, 108, '#5f84a6', 'wagon'], [-794.4, -184.4, 108, '#c3c7c8', 'wagon'],
  ],
  fences: [
    { p: [-800.6, -219.9, -809.9, -223.6, -811.6, -219.9, -816.4, -196.6], h: 1.2, c: '#f0eadb', k: 'render', cap: '#ded6c2' },
    { p: [-869.6, -218.6, -868.4, -186], h: 1.7, c: '#a8978a', k: 'paling' }, { p: [-900.2, -221.4, -887, -219.4, -869, -216.6], h: 1.7, c: '#a59384', k: 'paling' },
  ],
  open: [[[-740, -214], [-766, -221], [-812, -238.6], [-834, -249], [-862, -254], [-905, -261], [-903.4, -221.8], [-868.6, -218.9], [-867, -186], [-812, -174], [-785, -174], [-744, -166]]],
  *build(b) { yield* exchange(b); yield; yield* factory(b); yield; figs(b); },
  marks: [{ x: -750, z: -204, at: 'Telephone Exchange' }, { x: -748.2, z: -190, at: 'Telephone Exchange' }, { x: -873, z: -250.8, at: '372 Darling Street' }, { x: -890, z: -253.4, at: '372 Darling Street' }],
  grounds: [{ at: 'Balmain Police Station', p: [[-798.6, -229], [-812.4, -234], [-811.4, -221], [-800, -219.8]] }],
};
