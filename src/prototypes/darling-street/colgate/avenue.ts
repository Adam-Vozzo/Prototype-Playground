import { arched, chimney, dormer, plate, sash } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { hedge, pot, spill, wheelieBin } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { bar, lights, louvre, wall } from './bits';

const BRICK = '#7b5349', CREAM = '#ece6d6';

/** The terrace of five on the low side, each a step further down the hill: a canted bay under a high parapet, an arched door beside it, a steep slate roof behind. */
interface Bay { no: number; y: number; l: P2; r: P2; c: string; trim: string; sash: string; door: string; flowers?: boolean }
const BAYS: Bay[] = [
  { no: 5, y: -9.55, l: [120.2, -121], r: [115.4, -121.6], c: '#e39a8d', trim: '#e8a99b', sash: '#5b4744', door: '#6a4a44' },
  { no: 7, y: -10.4, l: [124.9, -126.6], r: [120.4, -127.2], c: '#e9e4d6', trim: '#f3efe3', sash: '#40464c', door: '#7e3a40', flowers: true },
  { no: 9, y: -11.2, l: [129.6, -131.7], r: [125.3, -132.3], c: '#ead7b0', trim: '#f0e2c2', sash: '#3f7257', door: '#3f7257' },
  { no: 11, y: -12.05, l: [134.4, -136.7], r: [129.9, -137.3], c: '#a9bccb', trim: '#7f93a5', sash: '#4a5561', door: '#4a5561' },
  { no: 13, y: -11.9, l: [139.5, -141.8], r: [134.7, -142.4], c: '#e6c9a5', trim: '#cda27f', sash: '#eee8da', door: '#4b4038' },
];
const DEEP = 8.4, EAVE = 4.6;

function bayHouse(b: Brush, q: Bay) {
  const p = wall(q.l, q.r).at(2, 0, 1.6), { y } = q, f = wall(q.l, q.r, y), w = Math.hypot(q.r[0] - q.l[0], q.r[1] - q.l[1]), m = b.chunks.at(p[0], p[2]);
  const x0 = w - 3.55, x1 = w - 0.08, plan: P2[] = [[x0, 0], [x0 + 0.75, 1.45], [x1 - 0.75, 1.45], [x1, 0]], TOP = 4.95, dark = mixHex(q.c, '#6d6058', 0.18);
  for (let i = 0; i < 3; i++) {
    const [ax, az] = plan[i], [bx, bz] = plan[i + 1], A = f.at(ax, 0, az), B = f.at(bx, 0, bz), g = wall([A[0], A[2]], [B[0], B[2]], y), L = Math.hypot(bx - ax, bz - az), ends = i === 1 ? 0.06 : 0;
    m.box(g, 0, -3, -0.02, L, TOP, 0, q.c, M.RENDER, 'btdlr'); m.box(g, -0.02, -3, 0, L + 0.02, 0.35, 0.08, dark, M.RENDER, 'bd');
    const panes = i === 1 ? [L * 0.27, L * 0.73] : [L / 2], W = i === 1 ? 0.6 : 0.52, edges = [-ends - 0.04, ...panes.flatMap((x) => [x - W / 2 - 0.1, x + W / 2 + 0.1]), L + ends + 0.04];
    for (const [h, t, o] of [[2.12, 0.1, 0.07], [2.3, 0.07, 0.1]]) for (let k = 0; k < edges.length; k += 2) m.box(g, edges[k], h, 0, edges[k + 1], h + t, o, q.trim, M.PLAIN, 'b');
    for (const [h, t, o] of [[0.35, 0.12, 0.14], [3.55, 0.12, 0.12], [3.72, 0.1, 0.24], [TOP - 0.14, 0.16, 0.18]]) m.box(g, -ends - 0.04, h, 0, L + ends + 0.04, h + t, o, q.trim, M.PLAIN, 'b');
    for (const x of panes) {
      sash(m, g, x, 0.62, W, 2.05, 0, q.sash, { sill: q.trim });
      for (const e of [-1, 1]) m.box(g, x + e * (W / 2 + 0.17) - 0.07, 2.4, 0, x + e * (W / 2 + 0.17) + 0.07, 2.92, 0.09, q.trim, M.PLAIN, 'b');
      m.box(g, x - W / 2 - 0.24, 2.86, 0, x + W / 2 + 0.24, 2.97, 0.12, q.trim, M.PLAIN, 'b'); m.box(g, x - 0.1, 2.84, 0, x + 0.1, 3.3, 0.17, q.trim, M.PLAIN, 'b'); m.box(g, x - 0.17, 3.3, 0, x + 0.17, 3.4, 0.21, q.trim, M.PLAIN, 'b');
    }
    m.box(g, 0.22, 3.98, 0, L - 0.22, 4.62, 0.05, mixHex(q.c, '#ffffff', 0.22), M.RENDER, 'b');
  }
  m.poly(plan.map(([x, z]): V3 => f.at(x, TOP - 0.55, z)).reverse(), '#b9b2a4', M.RENDER, undefined, [0, 1, 0]);
  // The door, and the steps up to it where the hill has dropped away
  arched(m, f, x0 / 2 + 0.02, 0, 0.98, 2.75, 0.03, q.trim, { door: q.door }); m.box(f, 0.02, 2.95, 0, x0 - 0.04, 3.05, 0.09, q.trim, M.PLAIN, 'b');
  const n = Math.max(1, Math.round((y - ground(p[0], p[2])) / 0.17));
  for (let k = 0; k < n; k++) m.box(f, 0.1, -2.4, 0, x0 - 0.04, -k * 0.17, 0.5 + k * 0.29, '#cfc8b8', M.STONE, 'bd');
  if (n > 3) { m.box(f, -0.16, -2.6, 0, 0.1, 0.1, 0.6 + n * 0.29, q.c, M.RENDER, 'bd'); m.rod(f.at(0.16, 0.9, 0.3), f.at(0.16, 0.9 - n * 0.17, 0.4 + n * 0.29), 0.03, 0.03, '#b79d7c', 5); }
  const deep = 0.5 + (n - 1) * 0.29, spot = (x: number, z: number): P2 => { const v = f.at(x, 0, z); return [v[0], v[2]]; };
  b.solids.push({ p: plan.map(([x, z]) => spot(x, z)), top: y + TOP }, { p: [spot(-0.16, 0), spot(x0 - 0.04, 0), spot(x0 - 0.04, deep), spot(-0.16, deep)], top: y });
  // A window in the roof behind the parapet, under a flap, with pots along the ledge
  const pitch = 3.05 / (DEEP / 2), xd = (x0 + x1) / 2;
  dormer(m, f, xd, -0.55, -3, EAVE + 0.75, { c: '#5b616a', kind: M.SLATE, trim: q.no === 5 ? q.c : CREAM, wall: CREAM, wallKind: M.BOARD, over: 0.1, side: 0.1 }, 1.7);
  m.poly([f.at(xd - 1, EAVE + 2, 0.45), f.at(xd + 1, EAVE + 2, 0.45), f.at(xd + 0.95, EAVE + 2.35, -0.5), f.at(xd - 0.95, EAVE + 2.35, -0.5)], '#565b60', M.IRON);
  if (q.flowers) for (let k = 0; k < 6; k++) { const v = f.at(x0 + 0.9 + k * 0.36, TOP + 0.03, 1.32); pot(b, v[0], v[1], v[2], 0.14, k % 2 ? ['#c9584c', '#7f9c5c'] : ['#7f9c5c', '#d8747a']); }
  // Party walls stand above the slates, each with its chimney
  for (const [x, out] of [[0, 0], [w - 0.24, 0.02]]) {
    const o = f.at(x + out, 0, 0), g = new Frame(o[0], o[1], o[2], -f.uz, f.ux), e = EAVE - 0.1, r = EAVE + pitch * (DEEP / 2) + 0.42; // runs back to front
    for (const [a, c] of [[-DEEP - 0.15, -DEEP / 2], [-DEEP / 2, 0.15]] as P2[]) { const up = a < -DEEP + 0.1; plate(m, g, [[a, up ? e : r - 0.55], [c, up ? r - 0.55 : e], [c, up ? r : e + 0.5], [a, up ? e + 0.5 : r]], -0.24, 0, q.no === 5 && x ? q.c : mixHex(q.c, CREAM, 0.4), M.RENDER); }
  }
  chimney(m, f, w - 0.3, -DEEP * 0.33, EAVE + 1.6, EAVE + pitch * DEEP * 0.5 + 1.5, mixHex(q.c, CREAM, q.no === 5 ? 0 : 0.35), M.RENDER);
}

/** Verandahs that stand up off the hill, and the walls that carry balconies out between houses, are as solid as what's behind them. */
function porches(b: Brush) {
  for (const [l, r, d, whole] of [[[120.9, -142.1], [129.2, -151], 1.7, 1], [[129.3, -151.1], [133.4, -155.5], 1.5, 1], [[109.8, -130.5], [113.6, -134.6], 1.5, 0], [[111.6, -86.6], [110.8, -82], 1.5, 0], [[110.7, -81.6], [109.9, -77.1], 1.5, 0], [[155.6, -120], [156.3, -125.2], 1.5, 0]] as [P2, P2, number, number][]) {
    const f = wall(l, r), w = Math.hypot(r[0] - l[0], r[1] - l[1]), at = (x: number, z: number): P2 => { const v = f.at(x, 0, z); return [v[0], v[2]]; };
    if (whole) b.solids.push({ p: [at(0, 0), at(w, 0), at(w, d), at(0, d)], top: Math.max(ground(...at(0, 0.4)), ground(...at(w, 0.4))) + 0.28 });
    else for (const x of [0.1, w - 0.1]) bar(b, at(x, 0), at(x, d));
  }
}

function* build(b: Brush) {
  const { chunks, leaves, rand } = b;
  porches(b);
  for (const q of BAYS) { bayHouse(b, q); yield; }
  // Number 5's long pink flank on St John Street: a pipe, a dish, and the green box on the corner
  const side = wall([113.2, -106.7], [115.4, -121.6]), m = chunks.at(114, -115);
  for (const s of [5.6, 14.6]) { const p = side.at(s, 0, 0.12); m.rod([p[0], ground(p[0], p[2]), p[2]], [p[0], -5.6, p[2]], 0.05, 0.05, '#c98479', 5); }
  const box = side.at(12.2, 0, 0.95), y = ground(box[0], box[2]); m.box(new Frame(box[0], y, box[2], side.ux, side.uz), -0.45, 0, -0.25, 0.45, 1.3, 0.25, '#5f8c78', M.PLAIN, 'd');
  for (let s = 0.6; s < 14.6; s += 0.8) { const p = side.at(s, 0, 0.5); spill(b, p[0], p[2], 0.18, [0.4, 0.2, 0.3], ['#9a8a62', '#7f8a5c', '#a7745a'], 7, 0.26); }
  // 7 St John Street's garage: a flat black box with a pale lintel
  const g = wall([113.4, -106.1], [112.5, -99.9]), gy = ground(112.6, -103), gm = chunks.at(114, -103);
  gm.box(g, 0, gy - 1, -6.5, 6.25, gy + 3.1, 0, '#54585d', M.RENDER, 'd'); gm.box(g, 1, gy - 0.4, 0, 5.8, gy + 2.55, 0.05, '#6b6e74', M.BOARD, 'bd'); gm.box(g, 0.6, gy + 2.55, -0.1, 6.29, gy + 3.2, 0.14, '#a4abb2', M.RENDER, 'b');
  b.solids.push({ p: [[113.4, -106.1], [112.5, -99.9], [118.9, -99], [119.8, -105.2]], top: gy + 3.1 }); yield;

  // Gardens on the high side
  hedge(b, 96.6, -114.6, 104, -121.7, 2.3, ['#6f7350', '#7f7a52', '#5c6a48']); hedge(b, 104, -122.3, 96, -130.4, 1.8, ['#6f7350', '#7f7a52', '#5c6a48']);
  hedge(b, 109.2, -128.8, 100.4, -137.7, 2.4, ['#5f6b48', '#77794f', '#4f5f43']); hedge(b, 112, -130, 117.4, -135.8, 1.7, ['#7c9f55', '#8fb060', '#6a8d4c']); yield;
  for (const [x, z, r] of [[119.6, -138, 1.5], [121, -139.6, 1.2]]) leaves.clump([x, ground(x, z) + 1.9, z], [r, 1.5, r], 90, 0.3, [[238, 178, 188], [226, 150, 168], [247, 206, 208], [134, 156, 104]], rand, 0.5); // the oleander
  for (const [x, z] of [[122.2, -141.6], [122.9, -142.6]]) leaves.clump([x, ground(x, z) + 1.9, z], [0.8, 1.3, 0.8], 40, 0.42, [[190, 198, 96], [150, 172, 82]], rand, 0.5);
  // The jungle along the low side, where there's no footpath
  for (const [x, z, h, k] of [[119.4, -126.4, 1.2, 40], [121.6, -128.6, 1.1, 40], [123, -130.2, 1.6, 50], [124.6, -131.4, 2.4, 60], [127.6, -134.4, 1.2, 36], [129, -136, 1.8, 50], [130.8, -138, 1.2, 36], [132, -139.4, 1.4, 34], [134.4, -141.9, 0.8, 20]]) leaves.clump([x, ground(x, z) + h * 0.55, z], [1.05, h * 0.62, 1.05], k, 0.42, k > 45 ? [[150, 166, 92], [120, 142, 80], [176, 186, 118]] : [[186, 196, 148], [150, 170, 104], [120, 146, 86]], rand, 0.7);
  for (const [x, z] of [[133, -149.6], [133.8, -150.8], [130.2, -147.2]]) leaves.clump([x, ground(x, z) + 1.5, z], [0.9, 1.2, 0.9], 40, 0.4, [[110, 140, 84], [142, 164, 98], [206, 120, 124]], rand, 0.6);
  for (const [x, z] of [[127.7, -145.9], [128.3, -146.6], [129.8, -148.2], [130.3, -148.8]]) spill(b, x - 0.3, z - 0.1, 0.55, [0.45, 0.7, 0.45], ['#9fae78', '#86976a', '#b4bd8a'], 16, 0.34);
  wheelieBin(chunks.at(131, -148), 130.6, -148.2, '#c9a53e', -0.75); yield;

  // Townhouses on the corner above the garden: box windows in the roof, terraces, and the walls along Colgate Avenue
  for (const [l, r] of [[[153.4, -151.9], [147.5, -151.4]], [[158.4, -152.3], [153.3, -151.9]]] as [P2, P2][]) {
    const f = wall(l, r), x = 2.4, cm = chunks.at(...l), t = -7.7;
    cm.box(f, x - 1.05, t - 0.6, -4, x + 1.05, t + 1.75, -1.5, '#d9c0a0', M.RENDER, 'db'); lights(cm, f, x, t + 0.35, 1.6, 1.15, 2, '#5b5248', -1.5);
    cm.poly([f.at(x - 1.3, t + 1.65, -1), f.at(x + 1.3, t + 1.65, -1), f.at(x + 1.3, t + 2.1, -4.2), f.at(x - 1.3, t + 2.1, -4.2)], '#8d9a9a', M.IRON);
  }
  const gate = wall([155.4, -162.5], [149.3, -156.3]), G = chunks.at(151, -159), at = (x: number) => { const p = gate.at(x, 0, 0.6); return ground(p[0], p[2]); };
  G.box(gate, 5.6, at(6) - 0.3, 0.1, 6.8, at(6) + 2.1, 0.16, '#5f6568', M.PLAIN, 'bd'); G.box(gate, 2.2, at(2.8) - 0.3, 0.1, 3.4, at(2.8) + 2.2, 0.16, '#4f5559', M.PLAIN, 'bd'); louvre(G, gate, 0.5, 1.5, at(1) + 1.7, at(1) + 2.3, '#8c918e', 0.12);
  for (const q of [2.35, 2.6]) G.box(gate, 0, at(0) + q, 0.11, 8.9, at(0) + q + 0.08, 0.125, '#8b9693', M.PLAIN, 'btdlr');
  hedge(b, 142.6, -149.8, 147.8, -155, 2.5, ['#9fae5c', '#b7bd6a', '#84984e']);
  bar(b, [149.3, -156.3], [155.4, -162.5], [156, -163.2]);
}

export const AVENUE: Part = {
  marks: BAYS.map((q) => ({ x: (q.l[0] + q.r[0]) / 2, z: (q.l[1] + q.r[1]) / 2, at: `${q.no} Colgate Avenue` })),
  houses: [
    // ── Colgate Avenue, high side ────────────────────────────────────────────
    { f: [76.9, -100.7, 84.3, -107.5], d: 14, s: 1, eave: 3.2, roof: 'hip', rc: '#8d6051', rk: 'tile', wall: 'brick', wc: BRICK, trim: CREAM, door: '#55423a', at: '12 Colgate Avenue', gab: [{ at: 0.4, w: 4.6, out: 0.9, c: '#f0ece1', dn: 'W' }], dn: '..dw', chim: [[0.9, 0.4]] },
    { f: [84.8, -108.5, 92.3, -115.7], d: 14.4, s: 1, eave: 3.2, roof: 'hip', rc: '#d07a4e', rk: 'tile', wall: 'brick', wc: BRICK, trim: '#efe8d6', door: '#55423a', at: '14 Colgate Avenue', gab: [{ at: 4.6, w: 5.2, out: 1, dn: 'W' }], dn: 'dw..', chim: [[0.1, 0.4]] },
    { f: [94, -117.4, 100.7, -124.5], d: 14.8, s: 1, eave: 3.2, roof: 'hip', rc: '#d6814f', rk: 'tile', wall: 'brick', wc: '#8a5d4c', trim: '#efe8d6', door: '#55423a', at: '16 Colgate Avenue', gab: [{ at: 0.4, w: 4.6, out: 0.9, dn: 'W' }], dn: '..wd' },
    { f: [109.8, -130.5, 113.6, -134.6], d: 12.5, s: 2, roof: 'gable', rc: '#7f8f9c', rk: 'iron', wall: 'render', wc: '#b9b49e', trim: '#9a9886', door: '#5d5e58', at: '16A Colgate Avenue', ver: { d: 1.5, c: '#8b959b', bal: true, lace: true, iron: '#4a4f52' }, dark: '#5c5f5a', dn: 'wd', up: 'ff', chim: [[0.02, 0.6], [0.98, 0.6]], blank: true, lone: [[0, 9.6, 4.2]] },
    { f: [100.7, -139, 104.6, -143.2], d: 9.6, s: 2, eave: 5.2, roof: 'gable', rc: '#7f8f9c', rk: 'iron', wall: 'render', wc: '#b9b49e', trim: '#9a9886', plain: true },
    { f: [114, -135, 117.2, -138.4], d: 7, s: 1, roof: 'skillion', rc: '#8d9aa3', rk: 'iron', wall: 'render', wc: '#d7d4c8', trim: '#8f9088', dark: '#6b6f6c', plain: true, dn: 'f' },
    { f: [116.7, -138.3, 120.6, -142.5], d: 16.5, s: 2, roof: 'skillion', rc: '#575a5e', rk: 'iron', wall: 'brick', wc: '#957f69', trim: '#d9d2c2', door: '#4a4d4f', at: '16B Colgate Avenue', deck: { d: 1.2, c: '#44484b', roof: '#5d6165' }, dark: '#4a4d4f', dn: 'wd', up: 'ff', lone: [[1, 6, 4]] },
    { f: [120.9, -142.1, 129.2, -151], d: 17.6, s: 1, eave: 3.15, pitch: 0.46, roof: 'gableF', rc: '#d9dee1', rk: 'iron', wall: 'board', wc: '#e4e2da', trim: '#f4f2ea', door: '#4c4f55', at: '18–18A Colgate Avenue', ver: { d: 1.7, c: '#c3cfd9', flat: true, iron: '#4e5358' }, dark: '#4c4f55', dn: 'wd.wdw' },
    { f: [129.3, -151.1, 133.4, -155.5], d: 21, s: 1, eave: 3.1, roof: 'hipF', rc: '#8b98a2', rk: 'iron', wall: 'board', wc: '#9a4149', trim: '#efe8d8', door: '#4a4245', at: '20 Colgate Avenue', solar: true, ver: { d: 1.5, c: '#c9bab6', flat: true, iron: '#5a4a4c' }, dn: 'dw' },
    // ── Low side: the mass behind each bay front, and what's built out at the back ──
    ...BAYS.flatMap((q): Part['houses'] & object => {
      const [ax, az] = q.l, [bx, bz] = q.r, w = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / w, nz = (bx - ax) / w, back = (d: number, t: number): P2 => [ax + (bx - ax) * t - nx * d, az + (bz - az) * t - nz * d], floor = q.y, [cx, cz] = back(DEEP, 0.35), [ex, ez] = back(DEEP, 1);
      const o = { rk: 'slate', wall: 'render', trim: q.trim, plain: true, blank: true, floor } as const;
      return [
        { ...o, f: [ax, az, bx, bz], d: DEEP, s: 1, eave: EAVE, roof: 'gable', rc: '#5d636d', ...(q.no === 7 || q.no === 9 ? { wall: 'brick', wc: '#ebe6da' } : { wc: q.no === 5 ? q.c : mixHex(q.c, '#eae6da', 0.45) }) },
        { ...o, f: [cx, cz, ex, ez], d: q.no === 5 ? 6.2 : 8, s: 1, eave: 3.9, roof: 'skillion', rk: 'iron', rc: q.no === 7 ? '#c9d6cc' : '#7d8893', wc: q.no === 5 ? q.c : mixHex(q.c, '#eae6da', 0.6) },
      ];
    }),
    // ── Townhouses where the hill turns down to the works ─────────────────────
    { f: [143.2, -147.3, 139, -146.9], d: 7, s: 2, floor: -13.7, eave: 5.7, roof: 'hip', rc: '#84918f', rk: 'iron', wall: 'render', wc: '#e8c9a6', trim: '#8f9490', dark: '#574a42', door: '#574a42', dn: 'W', up: 'W' },
    { f: [147.35, -150.6, 143, -150.2], d: 10.6, s: 2, floor: -13.9, eave: 5.9, roof: 'hip', rc: '#84918f', rk: 'iron', wall: 'render', wc: '#e8c9a6', trim: '#8f9490', dark: '#574a42', door: '#574a42', at: '15 Colgate Avenue', dn: 'dv', up: 'Ww' },
    { f: [153.4, -151.9, 147.5, -151.4], d: 11.4, s: 2, floor: -14.2, eave: 6.2, roof: 'hip', rc: '#84918f', rk: 'iron', wall: 'render', wc: '#e4c39d', trim: '#8f9490', dark: '#574a42', door: '#574a42', at: '17 Colgate Avenue', gab: [{ at: 1, w: 2.6, out: 0.9, low: 0.4, dn: 'v' }], dn: '.a', up: 'fw' },
    { f: [158.4, -152.3, 153.3, -151.9], d: 11.6, s: 2, floor: -14.4, eave: 6.2, roof: 'hip', rc: '#84918f', rk: 'iron', wall: 'render', wc: '#e8c9a6', trim: '#8f9490', dark: '#574a42', door: '#574a42', at: '18 St Andrew Street', gab: [{ at: 1, w: 2.6, out: 0.9, low: 0.4, dn: 'v' }], dn: '.d', up: 'fw' },
    { f: [160, -148.6, 158.4, -148.4], d: 6, s: 1, floor: -14.4, eave: 3.4, roof: 'skillion', rc: '#84918f', rk: 'iron', wall: 'render', wc: '#e8c9a6', trim: '#8f9490', plain: true },
    // ── St John Street, east side ─────────────────────────────────────────────
    { f: [112.7, -97, 111.5, -87.6], d: 11, s: 2, roof: 'hip', rc: '#dfe3e4', rk: 'iron', wall: 'render', wc: '#949fac', trim: '#f0f0ea', door: '#4a525c', at: '7 St John Street', dn: 'wdw', up: 'wWw' },
    { f: [111.6, -86.6, 110.8, -82], d: 11.6, s: 2, roof: 'gable', rc: '#8f979e', rk: 'iron', wall: 'render', wc: '#d9d3c4', trim: '#f0ece0', door: '#4a525c', at: '5 St John Street', ver: { d: 1.5, c: '#9aa3a8', bal: true, lace: true }, dn: 'wd', up: 'ff', chim: [[0.02, 0.5]] },
    { f: [110.7, -81.6, 109.9, -77.1], d: 11.6, s: 2, roof: 'gable', rc: '#7f8890', rk: 'iron', wall: 'render', wc: '#c9ccc6', trim: '#f0ece0', door: '#6a4a44', at: '3 St John Street', ver: { d: 1.5, c: '#8f989d', bal: true, lace: true }, dn: 'dw', up: 'ff', chim: [[0.98, 0.5]] },
    { f: [110, -76.2, 108.7, -67.8], d: 8.6, s: 1, eave: 3.6, roof: 'hip', rc: '#a9aeb0', rk: 'iron', wall: 'render', wc: '#ddd8cb', trim: '#f0ece0', door: '#4a525c', at: '1 St John Street', solar: true, ver: { d: 1.6, c: '#9aa3a8', flat: true }, dn: 'wdw' },
    // ── Caroline Street ───────────────────────────────────────────────────────
    { f: [76.2, -127.9, 80.7, -139], d: 9.3, s: 1, eave: 3.3, roof: 'hip', rc: '#c9714f', rk: 'tile', wall: 'brick', wc: BRICK, trim: CREAM, door: '#55423a', at: '2A Caroline Street', dn: 'wdw' },
    { f: [105.4, -182.9, 113.6, -190.7], d: 7.6, s: 2, roof: 'hip', rc: '#4f545b', rk: 'slate', wall: 'render', wc: '#ddd8cb', trim: '#f0ece0', door: '#4a525c', at: '2 Caroline Street', n: 3 },
    { f: [97.4, -188.4, 107.4, -198.6], d: 7, s: 1, roof: 'gable', rc: '#7d5a4c', rk: 'tile', wall: 'brick', wc: BRICK, trim: CREAM, door: '#55423a', at: '4 Caroline Street', n: 3 },
  ],
  fences: [
    { p: [79.2, -97.4, 87, -104.9], h: 0.7, c: '#cdb28a', k: 'stone' }, { p: [87.4, -105.5, 90.4, -108.4], h: 0.6, c: '#8a6052', k: 'brick', cap: '#d9cdb6' }, { p: [95.8, -113.6, 104, -121.4, 95.4, -130], h: 0.55, c: '#cdb794', k: 'stone' },
    { p: [110.4, -127.6, 118.2, -136], h: 0.95, c: '#8f958a', k: 'picket', base: [0.75, '#cdb58e', 'stone'] }, { p: [109.7, -128, 88, -149.8], h: 0.5, c: '#cdb58e', k: 'stone' },
    { p: [118.8, -136.6, 122.2, -140.2], h: 1.35, c: '#dccfb2', k: 'paling', base: [0.55, '#b9b6ab', 'render'] },
    { p: [122.6, -140.7, 123.6, -141.8], h: 0.95, c: '#f2f0e8', k: 'picket' }, { p: [124.6, -142.8, 126.7, -145.1], h: 0.95, c: '#f2f0e8', k: 'picket' }, { p: [127, -145.4, 128.4, -146.9], h: 1.1, c: '#e9e7de', k: 'render' }, { p: [129.4, -148, 130.7, -149.4], h: 1.1, c: '#e9e7de', k: 'render' },
    { p: [130.9, -149.6, 132, -150.8], h: 1.05, c: '#474b52', k: 'picket' }, { p: [133, -151.9, 135.1, -154.2], h: 1.05, c: '#474b52', k: 'picket' },
    { p: [120.2, -127.4, 118.4, -125.6], h: 1.1, c: '#5a5f63', k: 'bars' }, { p: [135.3, -143.5, 137.4, -145.8], h: 0.8, c: '#a4aca6', k: 'bars' },
    // the banded walls below the townhouses
    { p: [140.4, -148.8, 147.8, -156.2, 149.3, -156.3], h: 1.9, c: '#e2cba9', k: 'render', cap: '#9db0b2' }, { p: [149.3, -156.3, 155.4, -162.5], h: 2.8, c: '#c3cbc6', k: 'render', cap: '#a5b2ae' },
    { p: [109.9, -87.2, 108.4, -76.8], h: 1.2, c: '#5a5f63', k: 'bars', base: [0.3, '#cfc8b8', 'render'] },
  ],
  trees: [
    [74, -102.4, 2.6, 'leafy'], [82.6, -104, 1.8, 'lime'], [85.8, -107, 1.6, 'shrub'], [74.6, -124.4, 3.4, 'leafy'], [88.4, -138.6, 2.4, 'leafy'], [83.6, -146, 1.4, 'shrub'], [86, -120.4, 1.4, 'shrub'],
    [112, -171.6, 7, 'fig'], [105.8, -161.8, 3.4, 'gum'], [102.6, -174.8, 3.2, 'leafy'], [108.6, -178, 4, 'fig'], [101, -156.4, 1.4, 'shrub'], [119.4, -139.4, 1.4, 'shrub'], [131.4, -152.6, 1.4, 'magnolia'], [131.9, -157.5, 1.6, 'palm'],
    [126.6, -136, 2.7, 'gum', 127.8, -135.2], [131.2, -141.4, 1.4, 'shrub', 132.6, -139.8],
    [119.6, -110.4, 3, 'gum'], [129.4, -110.4, 5, 'fig'], [133.4, -122.2, 4.2, 'gum'], [138.8, -118.8, 3.2, 'leafy'], [110.8, -84.8, 1.8, 'magnolia'], [111, -92.4, 1.6, 'shrub'], [137, -105.6, 1.4, 'shrub'], [126.4, -120, 1.3, 'shrub'], [150.4, -138, 3.6, 'leafy'], [151.6, -133.8, 2.6, 'leafy'], [158, -140.6, 3.4, 'leafy'],
  ],
  build,
};
