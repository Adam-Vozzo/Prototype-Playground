import { balcony, gable, plate, sash } from '../kit';
import { ground } from '../land';
import { mixHex } from '../mesher';
import { pot } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { BLACK, box, CONCRETE, DEEP, dwarf, FRESH, long, lopsided, pane, plan, rosette, rungs, shell, spot, tuft, wall, WHITE } from './bits';

// ── 127 to 135: long low roofs behind walls and hedges ──────────────────────
const BROWN = '#9d8073', SALMON = '#cf9f8a', PALE = '#9dbd9b', MOSS = '#66896f', DARK = '#4b7062', BLUE = '#93a3b2';
/** Front corner on the west, the one on the east, depth, ridge, colours front and back, brick, skylights. */
const ROWS: [a: P2, b: P2, d: number, ridge: number, rc: string, bc: string, wc: string, sky: P2[]][] = [
  [[265.6, -51.1], [273.4, -52.4], 10.6, 6.6, BLUE, '#a3b0bc', BROWN, [[2.2, 4.4], [5.8, 4.4]]],
  [[273.6, -52.3], [280, -53.4], 11.6, 6.7, '#7f9f88', PALE, SALMON, [[3.2, 4.6]]],
  [[280.1, -54.3], [286.9, -55.5], 10.8, 5.9, '#7f9f88', PALE, SALMON, [[2, 3.6], [4.8, 3.6]]],
  [[287, -55.8], [293.4, -56.9], 11, 6.1, MOSS, PALE, SALMON, [[3.4, 4]]],
  [[293.5, -58.2], [299.6, -59.3], 11.6, 5, MOSS, PALE, SALMON, [[1.8, 3], [4.4, 3]]],
  [[300.4, -63.1], [306.8, -64.2], 10.8, 5.8, DARK, '#5f8474', BROWN, [[3.2, 3.4]]],
  [[306.9, -64.6], [313.7, -65.8], 10.8, 5.4, DARK, '#5f8474', BROWN, [[2, 3], [5, 3]]],
  [[314, -66.9], [320.9, -68.1], 10, 4.3, DARK, '#5f8474', SALMON, [[3.4, 2.4]]],
  [[321, -69.2], [327.6, -70.4], 10.4, 4.6, DARK, '#5f8474', SALMON, [[2, 2.4], [4.8, 2.4]]],
];
function* rows(b: Brush) {
  for (const [i, [a, e, d, ridge, rc, bc, wc, sky]] of ROWS.entries()) {
    const mid: P2 = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2 + 1], y = ground(...mid) + 0.1, m = b.chunks.at(...mid), f = wall(a, e, y), w = long(a, e), front = 4.55, open = i > 4 && i < 7;
    const at = lopsided(m, f, { w, d, ridge, front, top: front + ridge * 0.52, back: front - 0.3, wc, wk: M.BRICK, rc, bc, trim: '#5d625f', over: 1.3, sky });
    // Party walls run out past the glass; between them a dark band under the eave, a white balcony, and doors in shade.
    for (const x of [0, w - 0.24]) m.box(f, x, -2, 0, x + 0.24, front - 0.35, 1.15, wc, M.BRICK, 'bd');
    m.box(f, 0.24, 2.55, 0, w - 0.24, 2.72, open ? 2 : 1.1, '#dcd8cc', M.RENDER);
    for (let k = 0, n = 4; k < n; k++) { const c = (w - 0.7) / n; pane(m, f, 0.35 + c * (k + 0.5), 2.85, c - 0.14, 1.35, '#575c5d', 1, M.GLASS); pane(m, f, 0.35 + c * (k + 0.5), 0.2, c - 0.14, 2.1, k === 1 ? '#6b5648' : '#575c5d', 1, k === 1 ? M.SHOP : M.GLASS); }
    if (open) rungs(m, f, 0.2, w - 0.2, 2.72, 1.95, 0.95, WHITE, 4, 1.7); else m.box(f, 0.24, 2.55, 1.1, w - 0.24, 3.5, 1.2, i % 2 ? '#efece2' : '#e2ddd0', M.BOARD);
    // A flue on every second roof, and a vent.
    { const o = at(w * 0.78, ridge - 0.5), r = at(w * 0.12, 2); m.box(f, w * 0.78 - 0.35, o[1] - y - 0.4, -ridge + 0.1, w * 0.78 + 0.35, o[1] - y + 0.9, -ridge + 0.8, i % 2 ? '#8b9490' : wc, i % 2 ? M.IRON : M.BRICK, 'd'); m.rod(r, [r[0], r[1] + 0.5, r[2]], 0.07, 0.07, '#c9ccc8', 6); }
    const p = plan(a, e, d); b.solids.push({ p, top: y + front });
    if (i % 3 === 2) yield;
  }
}
/** 135's wing at the corner: two storeys of salmon brick under its own blue roof, with a slit of a window. */
function corner(b: Brush) {
  const a: P2 = [261.4, -50.2], e: P2 = [265.7, -50.9], y = ground(263.4, -49.6) + 0.1, m = b.chunks.at(263, -52), f = wall(a, e, y), w = long(a, e), p = plan(a, e, 7);
  shell(m, p, y, 4.9, SALMON, M.BRICK); gable(m, f, w, 7, 4.9, 0.42, { c: BLUE, kind: M.IRON, trim: '#5d625f', wall: SALMON, wallKind: M.BRICK, over: 0.4, side: 0.3 });
  const g = wall(p[3], a, y); pane(m, g, 3.4, 1.4, 0.45, 2.9, '#575c5d'); pane(m, g, 5.6, 3.3, 0.9, 0.8, '#575c5d'); pane(m, f, w / 2, 2.9, 1.6, 1.3, '#575c5d', 2); pane(m, f, w / 2, 0.4, 1.4, 1.8, '#575c5d', 2);
  b.solids.push({ p, top: y + 4.9 });
}
/** What the street sees of them: a wall, a hedge or a fence apiece. */
function* fronts(b: Brush) {
  const m = (x: number, z: number) => b.chunks.at(x, z), CLIP = ['#7f9c55', '#91ad5f', '#6b8a4c', '#a3b96c'], IVY = ['#5f8048', '#7a9a52', '#4f6e42', '#8fae5b'];
  // 135: a clipped hedge right round the corner, and a ball of it over the gate.
  box(b, [262.9, -46.1], [267.6, -47], 2.2, 1, CLIP); box(b, [269.3, -47.3], [273.9, -48.2], 2.2, 1, CLIP); box(b, [260.4, -57.4], [262.2, -46.6], 2.2, 1, CLIP);
  { const x = 268.45, z = -47.15, y = ground(x, z + 0.6), f = wall([267.6, -47], [269.3, -47.3], y); m(x, z).box(f, 0.25, -0.2, -0.25, 1.45, 1.95, -0.19, '#5b6258', M.BOARD, 'd'); m(x, z).blob([x, y + 2.75, z], [0.8, 0.7, 0.7], '#5e7748', 3, 0.1, 9, M.HULL); tuft(b, [x, y + 2.75, z], [0.95, 0.85, 0.85], 110, 0.28, CLIP, 1); b.segs.push([267.6, -47, 269.3, -47.3]); }
  yield;
  // 133A and 133: brown brick with a hedge along the top.
  dwarf(b, [[274.2, -48], [279, -48.95]], 1.75, BROWN, M.BRICK, '#a98e80'); dwarf(b, [[280.2, -49.2], [285.8, -50.25]], 1.75, BROWN, M.BRICK, '#a98e80');
  box(b, [274.4, -48.45], [278.9, -49.3], 0.75, 0.6, CLIP, 1.6); box(b, [280.4, -49.6], [285.6, -50.6], 0.75, 0.6, CLIP, 1.6);
  for (const [a, e] of [[[279, -48.95], [280.2, -49.2]], [[285.8, -50.25], [287.2, -50.5]]] as [P2, P2][]) { const f = wall(a, e, ground(a[0], a[1] + 0.5)), l = long(a, e); m(...a).box(f, 0.04, -0.2, -0.16, l - 0.04, 2, -0.1, '#4d5654', M.PALING, 'd'); b.segs.push([...a, ...e]); }
  yield;
  // 131A and 131: ivy over brick, taller than anyone; a gap for each door.
  for (const [a, e] of [[[287.4, -50.6], [292.6, -51.55]], [[294, -51.8], [299.2, -52.8]]] as [P2, P2][]) { dwarf(b, [a, e], 0.8, BROWN, M.BRICK); box(b, [a[0], a[1] - 0.45], [e[0], e[1] - 0.45], 2.5, 0.9, IVY); }
  for (const [a, e, c] of [[[292.6, -51.55], [294, -51.8], '#6d5a4c'], [[299.2, -52.8], [300.8, -53.1], '#56675f']] as [P2, P2, string][]) { const f = wall(a, e, ground(a[0], a[1] + 0.5)), l = long(a, e); m(...a).box(f, 0.04, -0.2, -0.16, l - 0.04, 1.95, -0.1, c, M.BOARD, 'd'); b.segs.push([...a, ...e]); }
  // 129A and 129: dark brick, then timber, with trees leaning over.
  dwarf(b, [[301, -53.1], [307.4, -54.3]], 1.85, '#7d6860', M.BRICK, '#94807a'); 
  for (const [x, z, y, r] of [[303, -53.9, 1.9, 0.9], [306, -54.6, 1.8, 0.8], [310, -55.3, 1.75, 0.9], [313, -55.8, 1.8, 0.8]]) tuft(b, [x, ground(x, z) + y + 0.2, z], [r, 0.4, 0.5], 40, 0.36, DEEP);
  yield;
  // 127A and 127: garage doors, a white wall, and a long teal carport running back up the side.
  { const f = wall([317.4, -56.15], [320.6, -56.75], ground(319, -55.6)); m(319, -56).box(f, 0, -0.2, -2.5, 3.2, 2.75, -0.05, '#8d9aa4', M.RENDER, 'd'); m(319, -56).box(f, 0.25, -0.2, -0.05, 2.95, 2.25, 0, '#a5b1ba', M.PALING, 'bd'); b.solids.push({ p: plan([317.4, -56.15], [320.6, -56.75], 2.5), top: ground(319, -55.6) + 2.75 }); }
  dwarf(b, [[320.8, -56.8], [324.2, -57.4]], 1.6, '#eceade', M.RENDER, undefined, 0.2);
  { const a: P2 = [324.4, -60], e: P2 = [328.5, -60.8], y = ground(326.4, -59.6), f = wall(a, e, y), w = long(a, e), q = m(326, -63); m(326, -60).poly([f.at(-0.1, 2.55, 0.3), f.at(w + 0.1, 2.55, 0.3), f.at(w + 0.1, 2.85, -7.6), f.at(-0.1, 2.85, -7.6)], '#5f8f92', M.IRON); q.poly([f.at(-0.1, 2.5, 0.3), f.at(-0.1, 2.8, -7.6), f.at(w + 0.1, 2.8, -7.6), f.at(w + 0.1, 2.5, 0.3)], '#c9ccc4', M.PLAIN, undefined, [0, -1, 0]); q.box(f, -0.1, 2.3, 0.2, w + 0.1, 2.6, 0.32, '#4d7a7e', M.PLAIN);
    for (const x of [0.05, w - 0.05]) for (const z of [0.1, -3.6, -7.2]) { q.rod(f.at(x, -0.4, z), f.at(x, 2.55, z), 0.05, 0.05, '#e6e4da', 5); b.discs.push([...spot(f, x, z), 0.1]); } }
  { const o: P2 = [316.4, -63.6], y = ground(...o); m(...o).poly([[312.6, y + 3.4, -61.2], [318.4, y + 2.7, -61.8], [315, y + 3.7, -65.6]], '#e6dcc0', M.RENDER, undefined, [0, 1, 0]); m(...o).poly([[315, y + 3.68, -65.6], [318.4, y + 2.68, -61.8], [312.6, y + 3.38, -61.2]], '#d3c8ab', M.RENDER, undefined, [0, -1, 0]); }
}

// ── 125: pale blue walls stepping up the hill ───────────────────────────────
function* steps(b: Brush) {
  const HAZE = '#b1bbc4', m = b.chunks.at(334, -62), cap = '#c4ccd2';
  dwarf(b, [[328.9, -58.3], [330.4, -58.55]], 1.5, HAZE, M.RENDER, cap); dwarf(b, [[336.2, -59.7], [343, -60.95], [350.2, -62.3], [358, -63.75]], 1.05, HAZE, M.RENDER, cap, 0.3, 3.4);
  dwarf(b, [[336.2, -59.7], [335.2, -65.4]], 1.3, HAZE, M.RENDER, cap); dwarf(b, [[337.4, -61.4], [344, -62.6], [350, -63.8]], 1.75, mixHex(HAZE, '#ffffff', 0.18), M.RENDER, cap, 0.3, 3.4);
  { const f = wall([336.2, -59.7], [343, -60.95], ground(338, -59.4)); b.signs.add(f, 1.3, 0.55, 0.03, 0.8, 0.34, '125', HAZE, '#3e4652'); }
  for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9, x = 337.2 + 12.6 * t, z = -60.7 - 2.45 * t; tuft(b, [x, ground(x, z) + 1.15, z], [0.7, 0.35, 0.35], 18, 0.32, k % 3 ? ['#7f9c5c', '#9bb46a', '#6c8a55'] : ['#a57f9b', '#c0a2b5', '#7f9c5c']); }
  yield;
  // The garage at the head of the drive.
  { const a: P2 = [330.6, -66.2], e: P2 = [335.6, -67.1], y = ground(333, -65), f = wall(a, e, y), p = plan(a, e, 4); shell(m, p, y, 3, HAZE, M.RENDER); m.poly(p.map(([x, z]) => [x, y + 3, z] as [number, number, number]), CONCRETE, M.RENDER, undefined, [0, 1, 0]); m.box(f, 0.4, -0.3, 0, 4.6, 2.4, 0.05, '#dfe3e4', M.PALING, 'bd'); rungs(m, f, 0, 5, 3, -0.05, 0.95, WHITE, 4); b.solids.push({ p, top: y + 3 }); }
}

// ── 123: five taupe terraces with fins and barrel dormers ───────────────────
const TAUPE = '#d3c6ba', LEAD = '#b3b9ba', SMOKE = '#5d6063';
/** A run of them behind the front from `a` to `e`. `low` puts it over a garage. */
function terrace(b: Brush, a: P2, e: P2, n: number, d: number, low = false) {
  const mid: P2 = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2 + 0.8], y = ground(...mid) + (low ? 0.1 : 0.45), m = b.chunks.at(...mid), f = wall(a, e, y), w = long(a, e), c = w / n, p = plan(a, e, d), UP = 3.05, eave = 5.9;
  shell(m, p, y, eave, TAUPE, M.RENDER);
  const top = gable(m, f, w, d, eave, 0.52, { c: LEAD, kind: M.IRON, trim: '#8d9293', wall: TAUPE, wallKind: M.RENDER, over: 0.35, side: 0.02 });
  // Fins at the ends, their tops sloping with the roof.
  for (const x of [0, w - 0.28]) m.poly([[-1.9, -2], [1.75, -2], [1.75, 5], [0, 6.7], [-1.9, 7.6]].map(([z, h]) => f.at(x === 0 ? 0 : w, h, z)), TAUPE, M.RENDER, undefined, [f.ux * (x ? 1 : -1), 0, f.uz * (x ? 1 : -1)]), m.poly([[-1.9, -2], [-1.9, 7.6], [0, 6.7], [1.75, 5], [1.75, -2]].map(([z, h]) => f.at(x === 0 ? 0.28 : w - 0.28, h, z)), TAUPE, M.RENDER, undefined, [f.ux * (x ? -1 : 1), 0, f.uz * (x ? -1 : 1)]), m.poly([f.at(x, -2, 1.75), f.at(x + 0.28, -2, 1.75), f.at(x + 0.28, 5, 1.75), f.at(x, 5, 1.75)], TAUPE, M.RENDER), m.poly([f.at(x, 5, 1.75), f.at(x + 0.28, 5, 1.75), f.at(x + 0.28, 6.7, 0), f.at(x, 6.7, 0)], '#e2d8cc', M.RENDER), m.poly([f.at(x, 6.7, 0), f.at(x + 0.28, 6.7, 0), f.at(x + 0.28, 7.6, -1.9), f.at(x, 7.6, -1.9)], '#e2d8cc', M.RENDER);
  balcony(m, f, [[0.28, 0], [w - 0.28, 0]], { d: 1.5, y: UP, rail: M.PLAIN, iron: SMOKE, high: 0.06, edge: SMOKE, fascia: 0.24, foot: UP, every: 99, post: SMOKE, lace: false, roof: { c: '#8d9396', kind: M.IRON, y: 5.75, drop: 0.35, over: 0.12 } }); rungs(m, f, 0.28, w - 0.28, UP + 0.05, 1.44, 0.98, SMOKE, 5, c / 2);
  for (let i = 0; i < n; i++) {
    const x = c * i, flip = i % 2 ? -1 : 1, mx = x + c / 2;
    if (i) m.box(f, x - 0.06, UP, 0, x + 0.06, 5.5, 1.45, '#6d625a', M.BOARD, 'd');
    pane(m, f, mx, UP + 0.1, 2.3, 2.2, '#d9d4c6', 3, M.GLASS); 
    if (low) { m.box(f, mx - 1.35, -0.4, 0, mx + 1.35, 2.35, 0.05, '#8f8a82', M.PALING, 'bd'); }
    else {
      m.box(f, mx - flip * 0.55 - 0.7, -0.4, 0, mx - flip * 0.55 + 0.7, 2.35, 0.05, '#e4ddcc', M.PLAIN, 'bd'); for (const s of [-0.33, 0.33]) { sash(m, f, mx - flip * 0.55 + s, 0.75, 0.5, 1.45, 0.05, '#e4ddcc'); m.box(f, mx - flip * 0.55 + s - 0.24, 0.05, 0.05, mx - flip * 0.55 + s + 0.24, 0.6, 0.08, '#d3cab6', M.PLAIN, 'b'); }
      m.box(f, mx + flip * 0.95 - 0.46, -0.4, 0, mx + flip * 0.95 + 0.46, 2.35, 0.06, '#e4ddcc', M.PLAIN, 'bd'); m.box(f, mx + flip * 0.95 - 0.4, -0.05, 0.05, mx + flip * 0.95 + 0.4, 2.05, 0.09, BLACK, M.PLAIN, 'bd'); m.box(f, mx + flip * 0.95 - 0.3, 0.95, 0.09, mx + flip * 0.95 + 0.3, 1.85, 0.1, '#6c7a80', M.PLAIN, 'b');
      m.box(f, x + 0.3, -0.6, 0, x + c - 0.3, 0, 1.15, '#c4b7a8', M.RENDER, 'b'); m.box(f, mx + flip * 0.95 - 0.6, -0.8, 1.15, mx + flip * 0.95 + 0.6, -0.17, 1.5, '#c98d6c', M.RENDER, 'b');
    }
    // The dormer: a window under half a barrel.
    const dz = -1.7, dy = top(mx, dz), W = 0.95, out: P2[] = [[mx - W, dy - 0.3], [mx + W, dy - 0.3], [mx + W, dy + 0.95], ...Array.from({ length: 7 }, (_, k): P2 => [mx + Math.cos(((k + 1) * Math.PI) / 8) * W, dy + 0.95 + Math.sin(((k + 1) * Math.PI) / 8) * 0.6]), [mx - W, dy + 0.95]];
    plate(m, f, out, dz - 2.6, dz, LEAD, M.RENDER); pane(m, f, mx, dy + 0.1, 1.5, 0.95, '#e4ddcc', 2, M.GLASS, dz); m.box(f, mx - W - 0.08, dy + 1.0, dz - 0.2, mx + W + 0.08, dy + 1.1, dz + 0.12, '#8d9293', M.PLAIN);
  }
  b.solids.push({ p, top: y + eave });
}
function* taupe(b: Brush) {
  terrace(b, [355.9, -69.2], [362.2, -70.4], 1, 11, true); yield;
  terrace(b, [364.8, -67], [373.6, -68.65], 2, 13); yield;
  terrace(b, [374.5, -68.85], [383.1, -70.45], 2, 13); yield;
  // White walls, and a thin iron fence between the piers. The gates stand half open.
  const m = b.chunks.at(374, -65), lot = (x: number): P2 => [x, -63.75 - ((x - 358.2) * 4.9) / 26];
  for (const [x0, x1] of [[358.4, 359.4], [363, 364.5], [365.5, 366.8], [368.4, 370.6], [372.2, 373.5], [375.2, 376.5], [378, 380], [381.7, 383]]) {
    const a = lot(x0), e = lot(x1); dwarf(b, [a, e], 0.6, WHITE, M.RENDER, '#e4e1d6', 0.24);
    const y0 = ground(...a) + 0.7, y1 = ground(...e) + 0.7, f = wall(a, e, 0), l = long(a, e); m.poly([f.at(0, y0, -0.12), f.at(l, y1, -0.12), f.at(l, y1 + 0.75, -0.12), f.at(0, y0 + 0.75, -0.12)], BLACK, M.PICKET, [0, 0, l, 0, l, 1, 0, 1]); m.rod(f.at(0, y0 + 0.62, -0.12), f.at(l, y1 + 0.62, -0.12), 0.02, 0.02, BLACK, 4);
    for (const x of [0.12, l - 0.12]) m.box(f, x - 0.17, ground(...spot(f, x, 0)) - 0.3, -0.3, x + 0.17, ground(...spot(f, x, 0)) + 1.45, 0.05, WHITE, M.RENDER, 'd');
  }
  for (const x of [365.9, 369.6, 375.6, 379.2, 382.4]) { const z = lot(x)[1] - 0.42, g = ground(x, z); rosette(m, x, g + 0.05, z, 0.6, ['#6f8f55', '#86a35c', '#7f8a5c'], 9, 1.5); tuft(b, [x + 0.7, g + 0.3, z - 0.1], [0.5, 0.3, 0.3], 14, 0.28, FRESH); }
  pot(b, 372, ground(372, -67), -67, 0.24, ['#6f8a50', '#86a35c'], '#8f6a52');
}

/** The north side from Hart Street to the lane at 121. */
export const ROWS_NORTH: Part = {
  houses: [
    { f: [336.4, -66.6, 344.8, -68.1], d: 8, s: 2, roof: 'gable', rc: '#9b7a66', rk: 'tile', wall: 'brick', wc: SALMON, trim: '#e9e2d4', door: '#6d7f84', dn: 'Wdw', up: 'WbW', gab: [{ at: 0.72, w: 3, out: 0.8, c: SALMON }], chim: [[0.1, 0.5]], at: '125 Darling Street' },
    { f: [345.6, -71, 352.5, -72.3], d: 13, s: 2, roof: 'gableF', rc: '#94735f', rk: 'tile', wall: 'brick', wc: '#cfa283', trim: '#e9e2d4', door: '#4e5d58', dn: 'Wd', up: 'WW', at: '125 Darling Street' },
    { f: [331, -77.8, 343.4, -80], d: 7.6, s: 2, roof: 'gable', rc: '#9b7a66', rk: 'tile', wall: 'brick', wc: SALMON, plain: true },
  ],
  fences: [{ p: [307.6, -54.4, 317.2, -56.2], h: 1.85, c: '#6a5a50', k: 'board' }, { p: [328.8, -61, 327.8, -69.8], h: 1.6, c: '#a99a86', k: 'paling' }, { p: [384.4, -69.2, 382, -83], h: 1.7, c: '#a99a86', k: 'paling' }],
  open: [[[259, -43], [388, -67], [388, -72], [328, -62], [259, -60]]],
  marks: [[269.4, -51, '135'], [276.8, -52, '133A'], [283.4, -54, '133'], [290.2, -55.6, '131A'], [296.6, -58, '131'], [303.6, -63, '129A'], [310.2, -64.4, '129'], [317.4, -66.6, '127A'], [324.2, -69, '127'], [369.4, -65.4, '123'], [379, -67.6, '123']].map(([x, z, n]) => ({ x: x as number, z: z as number, at: `${n} Darling Street` })),
  *build(b) {
    yield* rows(b); corner(b); yield;
    yield* fronts(b); yield;
    yield* steps(b); yield;
    yield* taupe(b);
  },
};
