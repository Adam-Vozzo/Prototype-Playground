import { gable, glass, lean, skillion } from '../kit';
import { ground, land } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import { bench, disc, wheelieBin } from '../props';
import type { Brush, Deck, P2, Part } from '../section';
import { M } from '../shaders';
import { BLACK, dwarf, FRESH, lid, long, lopsided, pane, PIPE, plan, rise, shell, skylight, spot, tuft, wall, WHITE } from './bits';

const SLATE = '#98a3ab', PALE = '#b3bcc1', DARK = '#6c757d', IRON = '#c4c9ca', TEAL = '#4f7a73', CREAM = '#e8e1cf';

// ── The lie of the land ─────────────────────────────────────────────────────
/** True heights: the paths round the greens, the strip along the street, the two lawns, and the ditches round them. */
const PATH = -8, LOW = -8.2, EAST = -8.1, WEST = -8.27, DITCH = -8.24, DITCH_W = -8.42;
/** Each lawn and, half a metre outside it, the kerb of its ditch: north-west corner first, then clockwise. */
const LAWN_E: P2[] = [[221.1, -26.9], [254.1, -28.7], [255.2, 5], [221.9, 6.9]], KERB_E: P2[] = [[220.65, -27.35], [254.55, -29.2], [255.67, 5.43], [221.45, 7.37]];
const LAWN_W: P2[] = [[185.3, -11.3], [218.15, -13.18], [218.9, 6.9], [186.8, 8]], KERB_W: P2[] = [[184.85, -11.75], [218.6, -13.65], [219.35, 7.35], [186.35, 8.45]];
/** The street face of the sandstone wall, west to east. */
const FRONT: P2[] = [[218, -28.95], [236, -29.9], [255.8, -30.75], [264.9, -31.25]];
const ring = (lawn: P2[], kerb: P2[]) => lawn.map((a, i): P2[] => { const k = (i + 1) % 4; return [a, lawn[k], kerb[k], kerb[i]]; });
const flat = (p: P2[], y: number): Deck => ({ p, line: [[0, 0, y], [1, 0, y]], level: 1 });
const ramp = (p: P2[], ...line: [number, number, number][]): Deck => ({ p, line, level: 1 });
const decks: Deck[] = [
  flat(LAWN_E, EAST), flat(LAWN_W, WEST), ...ring(LAWN_E, KERB_E).map((p) => flat(p, DITCH)), ...ring(LAWN_W, KERB_W).map((p) => flat(p, DITCH_W)),
  // Behind the street wall, a little below the rest, with a ramp up at either end.
  flat([[217.7, -28.62], [220.65, -28.78], [220.65, -27.35], [217.75, -27.35]], LOW), flat([[220.65, -28.78], [236, -29.58], [236, -28.19], [220.65, -27.35]], LOW), flat([[236, -29.58], [256, -30.42], [256.05, -29.27], [254.55, -29.2], [236, -28.19]], LOW), flat([[254.55, -29.2], [256.05, -29.27], [256.15, -27.6], [254.6, -27.6]], LOW),
  ramp([[254.6, -27.6], [257.35, -27.6], [257.35, -24.6], [254.7, -24.6]], [256, -27.6, LOW], [256, -24.6, PATH]), ramp([[217.75, -27.35], [220.65, -27.35], [220.72, -24.4], [217.85, -24.4]], [219, -27.35, LOW], [219, -24.4, PATH]),
  // The apron on the Ewenton Street side, and the ramp up to it from the gate.
  flat([[254.7, -24.6], [257.35, -24.6], [257.2, -16.9], [254.95, -16.9]], PATH), flat([[254.95, -16.9], [258.3, -16.9], [258.3, -14.6], [255.02, -14.6]], PATH), flat([[255.02, -14.6], [261.05, -14.6], [259.25, -6], [255.3, -6]], PATH), flat([[255.3, -6], [259.25, -6], [256.3, 7.6], [255.67, 5.43]], PATH),
  ramp([[258.3, -16.9], [261.6, -16.9], [261.1, -14.6], [258.3, -14.6]], [258.4, -15.7, PATH], [261.2, -15.7, -8.5]),
  // Under the shelters, between the greens, the timber deck, and along the far side of the west green.
  flat([[221.45, 7.37], [255.67, 5.43], [256.3, 7.6], [221.5, 9.6]], PATH), flat([[217.85, -24.4], [220.72, -24.4], [220.97, -13.65], [218.6, -13.65], [218.05, -18.6]], PATH), flat([[218.6, -13.65], [220.97, -13.65], [221.45, 7.37], [219.35, 7.35]], PATH), flat([[219.35, 7.35], [221.45, 7.37], [221.5, 9.6], [219.4, 9.4]], PATH),
  flat([[182.9, -16.9], [218.05, -18.6], [218.6, -13.65], [184.85, -11.75]], PATH), flat([[183.2, -11.75], [184.85, -11.75], [186.35, 8.45], [184.3, 8.6]], -8.15),
];
/** Something laid on one of those levels: each layer 15 mm over the last. */
function sheet(b: Brush, p: P2[], y: number, c: string, kind: number = M.PLAIN, up = 1) {
  const turn = p.reduce((t, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return t + x * v - u * z; }, 0), q = p.map(([x, z]): V3 => [x, y + 0.02 + up * 0.015, z]);
  b.chunks.at(...p[0]).poly(turn > 0 ? q.reverse() : q, c, kind, undefined, [0, 1, 0]);
}
const mix = (a: P2, e: P2, t: number): P2 => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t];

// ── Balmain Bowling Club ────────────────────────────────────────────────────
/** A long blue-grey shed of a clubhouse: blank bays between piers, a deep awning over its door, the bistro's row of windows, and a taller end by the lane. The street is a storey below the greens behind it. */
function* clubhouse(b: Brush) {
  const E: P2 = [217.6, -27.95], W: P2 = [171.9, -25.6], y = land(205, -29), f = wall(E, W, y), w = long(E, W), m = b.chunks.at(205, -24), k = b.chunks.at(182, -22);
  /** One length of it: the ridge near the street, the back slope long and shallow. */
  const part = (x0: number, x1: number, front: number, ridge: number, top: number, back: number, d: number, deep = d) => {
    const o = f.at(x0, 0, 0), g = new Frame(o[0], o[1], o[2], f.ux, f.uz);
    b.solids.push({ p: plan(spot(f, x0, 0), spot(f, x1, 0), deep), top: y + front });
    return lopsided(x0 > 25 ? k : m, g, { w: x1 - x0, d, ridge, front, top, back, wc: SLATE, wk: M.RENDER, rc: IRON, bc: '#9da8b0', trim: DARK, over: 0.32 });
  };
  part(0, 5.4, 4.1, 4, 5.2, 5.1, 7.2);
  part(5.4, 25, 5.4, 3.7, 6.36, 5.85, 7.2, 10.6);
  const bistro = part(25.02, 40.2, 4.7, 4.2, 5.71, 5.3, 10.2);
  yield;
  // The low end, with its one high window and the door the kegs go in by.
  pane(m, f, 1.6, 2.45, 1.35, 0.8, '#5b5048', 2); m.box(f, 3.6, -0.6, 0, 5, 2.3, 0.05, '#4c5359', M.PALING, 'bd');
  // Blank bays: a beam over the top, piers between, and two mouldings along the foot.
  const bays = [5.55, 8.5, 11.6, 14.6, 17.5, 20.35];
  m.box(f, 5.4, 4.7, 0, 25, 5.35, 0.2, SLATE, M.RENDER, 'b'); m.box(f, 5.36, 5.1, 0, 25.04, 5.2, 0.27, PALE, M.PLAIN, 'b');
  for (const x of bays) { m.box(f, x - 0.26, -1, 0, x + 0.26, 4.7, 0.2, PALE, M.RENDER, 'bdt'); m.box(f, x - 0.34, -1, 0, x + 0.34, 0.75, 0.25, SLATE, M.RENDER, 'bd'); }
  for (let i = 0; i + 1 < bays.length; i++) { const a = bays[i] + 0.26, e = bays[i + 1] - 0.26; m.box(f, a, 4.5, 0, e, 4.7, 0.12, DARK, M.PLAIN, 'b'); m.box(f, a, 0.75, 0, a + 0.1, 4.5, 0.1, DARK, M.PLAIN, 'b'); m.box(f, a, 0.2, 0, e, 0.62, 0.08, PALE, M.RENDER, 'b'); m.box(f, a, 0.62, 0, e, 0.7, 0.14, PALE, M.PLAIN, 'b'); m.box(f, a + 0.7, 0.86, 0, a + 1.15, 1, 0.05, DARK, M.PLAIN, 'b'); }
  for (const x of [8.5, 14.6, 17.5]) { m.box(f, x - 0.08, 3.6, 0.2, x + 0.08, 3.85, 0.42, '#5b646b', M.PLAIN); }
  b.signs.add(f, 13.1, 2.95, 0.03, 1.5, 0.24, 'DARLING ST', '#e9ede8', '#3f5a48');
  yield;
  // The way in, under a corrugated box of an awning on black posts.
  const x0 = 20.7, x1 = 26.8, d = 2.5, lo = rise(f, 23.7), ay = lo + 2.95;
  m.box(f, 20.6, -0.5, 0, 26.8, ay, 0.05, '#7c868d', M.RENDER, 'bd'); m.box(f, 22, -0.5, 0.03, 25.4, lo + 2.6, 0.07, '#4a5055', M.PLAIN, 'bd');
  for (let q = 0; q < 4; q++) glass(m, f, 22.08 + q * 0.82, lo + 0.1, 22.82 + q * 0.82, lo + 2.15, 0.085, M.SHOP); glass(m, f, 22.08, lo + 2.22, 25.32, lo + 2.55, 0.085);
  m.box(f, x0, ay, 0, x1, ay + 0.75, d, '#878f95', M.IRON); m.box(f, x0 - 0.03, ay + 0.75, -0.05, x1 + 0.03, ay + 0.83, d + 0.05, '#5b636a', M.PLAIN); m.box(f, x0 - 0.02, ay - 0.05, 0, x1 + 0.02, ay, d + 0.02, '#e2e0d8', M.RENDER, 't');
  for (const x of [x0 + 0.12, (x0 + x1) / 2, x1 - 0.12]) { m.box(f, x - 0.06, rise(f, x, d - 0.15) - 0.2, d - 0.21, x + 0.06, ay, d - 0.09, BLACK, M.PLAIN, 'td'); b.discs.push([...spot(f, x, d - 0.15), 0.12]); }
  const flip = wall(spot(f, x0 - 0.04, d), spot(f, x0 - 0.04, 0), y); // the end of it that meets you coming up from the east
  m.box(flip, 0.12, ay + 0.02, -0.02, d - 0.12, ay + 0.8, 0.05, '#e8eef0', M.PLAIN); b.signs.add(flip, d / 2 + 0.3, ay + 0.52, 0.06, 1.5, 0.22, 'BALMAIN', '#e8eef0', '#3b3f48'); b.signs.add(flip, d / 2 + 0.3, ay + 0.29, 0.06, 1.5, 0.22, 'BOWLING', '#e8eef0', '#3b3f48'); b.signs.add(flip, d / 2 + 0.1, ay + 0.07, 0.06, 1.1, 0.2, 'CLUB', '#e8eef0', '#3b3f48');
  m.blob(flip.at(0.42, ay + 0.42, 0.06), [0.2, 0.24, 0.03], '#a3b34c', 1, 0, 8);
  m.box(f, 21, lo + 0.2, 0.05, 21.55, lo + 2.6, 0.12, BLACK, M.PLAIN, 'b');
  yield;
  // The bistro: five wide windows under little iron hoods, between dark piers.
  for (let q = 0; q < 5; q++) {
    const x = 28.4 + q * 2.55, g = rise(f, x); if (x > 39.6) break;
    pane(k, f, x, g + 1.05, 1.75, 1.45, '#4a5157', 3, M.SHOP); lean(k, f, x - 1, x + 1, g + 2.95, 0.42, 0.32, '#5d666d', '#4d555c');
    k.box(f, x + 1.12, -0.5, 0, x + 1.42, 4.5, 0.13, DARK, M.RENDER, 'bdt'); k.box(f, x - 1, g + 0.42, 0, x + 1.1, g + 0.5, 0.1, PALE, M.PLAIN, 'b');
  }
  { const p = f.at(27.1, rise(f, 27.1) + 2.55, 0.75); disc(k, p[0], p[2], Math.PI / 2 + 0.05, p[1], 0.42, '#3f5a4c', '#33463d', 16); k.rod(f.at(27.1, p[1] - y + 0.45, 0), f.at(27.1, p[1] - y + 0.45, 0.8), 0.02, 0.02, BLACK, 4); for (const s of [0, Math.PI]) b.signs.add(new Frame(p[0], p[1], p[2], Math.cos(Math.PI / 2 + 0.05 + s), Math.sin(Math.PI / 2 + 0.05 + s)), 0, -0.1, 0.05, 0.6, 0.2, 'BISTRO', '#3f5a4c', '#c8d6a4'); }
  for (let q = 0; q < 8; q++) { const x = 2.2 + q * 1.35; k.poly([[x - 0.6, 1.4], [x + 0.6, 1.4], [x + 0.6, 3.2], [x - 0.6, 3.2]].map(([u, s]) => bistro(u, s, 0.1)), '#3b4762', M.SLATE); }
  // The taller end by the lane, with ventilators through its roof.
  const T = plan(spot(f, 40.2, 0.05), spot(f, w, 0.05), 10); shell(k, T, y, 6.6, '#7c868e', M.RENDER); lid(k, T, y + 6.6, '#b9afa0'); b.solids.push({ p: T, top: y + 6.6 });
  k.box(f, 40.1, 6.6, -10, w + 0.1, 6.8, 0.15, DARK, M.PLAIN, 'd'); for (const x of [41.6, 43.9]) pane(k, f, x, 4.7, 0.9, 1, '#4a5157', 2, M.GLASS, 0.05); k.box(f, 41, 0.6, 0.05, 42.2, 3.4, 0.1, '#59626a', M.BOARD, 'bd');
  for (const [x, z] of [[39.6, -1.4], [39.5, -3.6], [39.6, -6.2]]) { const o = f.at(x, 5, z); k.rod(o, [o[0], o[1] + 1.5, o[2]], 0.28, 0.28, '#d3d6d4', 9); k.rod([o[0], o[1] + 1.5, o[2]], [o[0], o[1] + 1.75, o[2]], 0.42, 0.16, '#dfe1de', 9); }
  yield;
  // Aerials on the ridge, and three vents.
  const mast = f.at(5.6, 6, -5); m.rod(mast, [mast[0], mast[1] + 3.6, mast[2]], 0.06, 0.05, '#8d9396', 5);
  for (let q = 0; q < 3; q++) { const a = q * 2.09 + 0.4, o: V3 = [mast[0] + Math.cos(a) * 0.75, mast[1] + 1.9, mast[2] + Math.sin(a) * 0.75]; m.rod([mast[0], o[1] + 0.8, mast[2]], [o[0], o[1] + 0.8, o[2]], 0.035, 0.035, '#8d9396', 4); m.box(new Frame(o[0], o[1], o[2], -Math.sin(a), Math.cos(a)), -0.14, 0, -0.07, 0.14, 1.7, 0.07, '#e1e3e0', M.PLAIN); }
  for (const x of [8, 9.4, 11.6]) { const o = f.at(x, 6.2, -3.4); m.rod(o, [o[0], o[1] + 0.8, o[2]], 0.12, 0.12, '#cfd2cf', 7); m.rod([o[0], o[1] + 0.8, o[2]], [o[0], o[1] + 1, o[2]], 0.24, 0.08, '#cfd2cf', 7); }
  // Kegs waiting for the dray.
  for (let q = 0; q < 11; q++) { const x = 0.25 + (q % 8) * 0.42, up = q > 7 ? 0.58 : 0, p = f.at(q > 7 ? 1 + (q - 8) * 0.44 : x, 0, 0.35), g = ground(p[0], p[2]) + up, c = q > 7 || q === 2 ? '#b9524a' : '#c5cacb'; m.rod([p[0], g, p[2]], [p[0], g + 0.56, p[2]], 0.19, 0.19, c, 8); m.rod([p[0], g + 0.56, p[2]], [p[0], g + 0.57, p[2]], 0.19, 0.02, mixHex(c, '#ffffff', 0.2), 8); }
  b.solids.push({ p: [spot(f, 0, 0.6), spot(f, 3.6, 0.6), spot(f, 3.6, 0), spot(f, 0, 0)], top: y + 1 });
  // The wing down the lane, flat and mossy, its machinery at one end; a cream store beyond.
  const wing = (p: P2[], top: number, c: string, cap: string, m = k) => { const o = land(...p[0]); shell(m, p, o, top - o, c, M.RENDER); lid(m, p, top - 0.25, cap); p.forEach((a, i) => { const e = p[(i + 1) % p.length]; m.box(wall(a, e, 0), 0, top - 0.3, -0.22, long(a, e), top + 0.04, 0.05, mixHex(c, '#ffffff', 0.25), M.RENDER, 'd'); }); b.solids.push({ p, top }); };
  wing([[182.5, -16.1], [172.9, -15.7], [174.2, 2.2], [182.9, 1.8]], -4.6, '#a3abaf', '#8b948d'); wing([[183, 1.9], [176, 2.2], [176.1, 4.3], [183.1, 4]], -5.6, '#98a3ab', '#b4bcc0'); wing([[183.2, 4.1], [175.8, 4.4], [176.1, 9.9], [183.5, 9.5]], -4.9, '#cfc7b4', '#d8d0ba');
  for (const [x, z] of [[177.4, -13.9], [179.6, -14], [177.6, -11.9], [180, -12.1]]) { const o = new Frame(x, -4.8, z, 1, -0.05); k.box(o, -0.8, 0, -0.7, 0.8, 1, 0.7, '#d3d5d0', M.PLAIN, 'd'); k.rod(o.at(0, 1, 0), o.at(0, 1.05, 0), 0.5, 0.46, '#8b9396', 10); k.poly(Array.from({ length: 10 }, (_, i): V3 => o.at(Math.cos(i * 0.628) * 0.46, 1.06, -Math.sin(i * 0.628) * 0.46)), '#747d82', M.PLAIN, undefined, [0, 1, 0]); }
  yield;
  // The side that faces the green: a long white lean-to of folding doors, and a hatch to the bar.
  const L = spot(f, 25, -10.6), R = spot(f, 2.3, -10.6), r = wall(L, R, PATH), q = long(L, R), white = '#e6e8e3';
  m.box(r, 0, -1, -0.1, q, 2.6, 0, white, M.RENDER, 'bd');
  m.poly([r.at(-0.1, 2.52, 0.5), r.at(q + 0.1, 2.52, 0.5), r.at(q + 0.1, 3.06, -3.7), r.at(-0.1, 3.06, -3.7)], '#e4e6e2', M.IRON); m.poly([r.at(q + 0.1, 2.46, 0.5), r.at(-0.1, 2.46, 0.5), r.at(-0.1, 2.54, 0), r.at(q + 0.1, 2.54, 0)], '#c9c8c0', M.PLAIN); m.rod(r.at(-0.12, 2.5, 0.52), r.at(q + 0.12, 2.5, 0.52), 0.07, 0.07, DARK, 5);
  for (const x of [0, q]) { const v = [r.at(x, -1, 0), r.at(x, -1, -3.5), r.at(x, 3, -3.5), r.at(x, 2.5, 0)]; m.poly(x ? v : v.reverse(), white, M.RENDER); }
  b.solids.push({ p: [L, R, spot(f, 2.3, -7.1), spot(f, 25, -7.1)], top: PATH + 2.6 });
  for (const x of [2.1, 5.7, 12.9, 16.5]) pane(m, r, x, 0.06, 3.1, 2.1, '#59636b', 4, M.SHOP);
  pane(m, r, 9.3, 1.02, 2.7, 1.15, '#59636b', 3, M.SHOP); m.box(r, 7.8, 0.92, 0, 10.8, 1, 0.42, '#a98468', M.BOARD); m.box(r, 7.95, 0.05, 0, 10.65, 0.86, 0.06, TEAL, M.BOARD, 'bd');
  m.box(r, 19.4, 0, 0, 20.4, 2.1, 0.05, TEAL, M.BOARD, 'bd'); pane(m, r, 21.6, 1, 1.2, 1.1, '#59636b', 2);
  b.signs.add(r, 9.3, 2.2, 0.03, 1.5, 0.24, 'BAR', white, TEAL);
  { // the gable end, looking over the first green
    const g = wall(spot(f, 0, -7.2), spot(f, 0, 0), PATH); m.box(g, 1.1, -0.2, 0, 2.1, 1.95, 0.05, TEAL, M.BOARD, 'bd'); b.signs.add(g, 3.6, 1.42, 0.03, 2.5, 0.34, 'BALMAIN BOWLING CLUB', SLATE, '#f3f1e8');
    pane(m, g, 3.6, 0.55, 2, 0.75, '#59636b', 3);
  }
  yield;
}
/** The timber deck over the west green: a black awning at one end, tables under umbrellas, and brick paving by the corner. */
function* terrace(b: Brush) {
  const m = b.chunks.at(200, -14), OAK = '#ab8569';
  sheet(b, [[185.1, -12.05], [213.2, -13.65], [213.2, -17.1], [193, -16.15], [185.1, -15.6]], PATH, OAK, M.BOARD); sheet(b, [[213.2, -13.65], [218.35, -13.95], [217.95, -17.9], [213.2, -17.5]], PATH, '#c78f72', M.BRICK);
  // A low fence between it and the lawn, with a gap to go down by.
  for (const [x0, x1] of [[185, 199.4], [201.2, 217.2]]) {
    const at = (x: number): P2 => [x, -12 - ((x - 185) * 1.9) / 33.75], a = at(x0), e = at(x1), g = wall(a, e, PATH), l = long(a, e);
    for (const h of [0.12, 0.86]) m.box(g, 0, h, -0.03, l, h + 0.07, 0.03, TEAL, M.PLAIN); m.poly([g.at(0, 0.1, 0), g.at(l, 0.1, 0), g.at(l, 0.9, 0), g.at(0, 0.9, 0)], TEAL, M.BARS, [0, 0, l, 0, l, 1, 0, 1]);
    for (let k = 0, n = Math.round(l / 2.4); k <= n; k++) m.box(g, (l * k) / n - 0.04, 0, -0.045, (l * k) / n + 0.04, 0.98, 0.045, TEAL, M.PLAIN, 'd');
    b.segs.push([...a, ...e]);
  }
  { // The awning.
    const g = wall([186.4, -12.35], [195.4, -12.85], PATH), l = 9, C = '#4a5058', U = '#5d636b';
    for (let k = 0; k < 3; k++) { const x0 = k * 3 + 0.02, x1 = k * 3 + 2.98; m.poly([g.at(x0, 2.35, 0.2), g.at(x1, 2.35, 0.2), g.at(x1, 2.95, -2.9), g.at(x0, 2.95, -2.9)], k % 2 ? '#545a63' : C); m.poly([g.at(x1, 2.33, 0.2), g.at(x0, 2.33, 0.2), g.at(x0, 2.93, -2.9), g.at(x1, 2.93, -2.9)], U); m.box(g, x0, 2.1, 0.18, x1, 2.36, 0.21, C, M.PLAIN, 'b'); }
    for (const x of [0.06, 3, 6, l - 0.06]) { m.rod(g.at(x, 0, 0.12), g.at(x, 2.36, 0.12), 0.035, 0.035, BLACK, 5); b.discs.push([...spot(g, x, 0.12), 0.07]); }
    for (const x of [1.6, 4.5, 7.4]) picnic(b, ...spot(g, x, -1.35), -0.05, OAK);
  }
  yield;
  for (const [x, z, c] of [[199, -14.7, CREAM], [204, -14.9, '#5f8f80'], [209, -15.2, CREAM], [215.8, -15.8, '#5f8f80']] as [number, number, string][]) { picnic(b, x, z, -0.05, OAK); brolly(m, x, z, PATH, 1.5, c); }
  for (const [x, z] of [[196.7, -13.2], [212.4, -14.2], [185.6, -15]]) { const y = PATH + 0.03; m.box(new Frame(x, y, z, 1, -0.05), -0.45, 0, -0.22, 0.45, 0.5, 0.22, '#8d6f58', M.BOARD, 'd'); tuft(b, [x, y + 0.7, z], [0.5, 0.3, 0.28], 26, 0.28, FRESH); b.discs.push([x, z, 0.4]); }
}
function picnic(b: Brush, x: number, z: number, a: number, c: string) {
  const f = new Frame(x, ground(x, z) + 0.03, z, Math.cos(a), Math.sin(a)), m = b.chunks.at(x, z), leg = mixHex(c, '#4a3c34', 0.35);
  m.box(f, -0.85, 0.7, -0.36, 0.85, 0.76, 0.36, c, M.BOARD);
  for (const s of [-1, 1]) { m.box(f, -0.85, 0.41, s * 0.7 - 0.13, 0.85, 0.46, s * 0.7 + 0.13, c, M.PLAIN); m.box(f, s * 0.6 - 0.03, 0.33, -0.8, s * 0.6 + 0.03, 0.41, 0.8, leg, M.PLAIN); for (const e of [-1, 1]) m.rod(f.at(s * 0.6, 0, e * 0.66), f.at(s * 0.6, 0.7, e * 0.22), 0.035, 0.035, leg, 4); }
  b.solids.push({ p: [[-0.85, 0.8], [0.85, 0.8], [0.85, -0.8], [-0.85, -0.8]].map(([u, v]) => spot(f, u, v)), top: f.oy + 0.76 });
}
/** A market umbrella, eight-sided. */
function brolly(m: Mesher, x: number, z: number, y: number, r: number, c: string) {
  const at = (k: number, h = 2.2, q = r): V3 => [x + Math.cos(k * 0.785) * q, y + h, z + Math.sin(k * 0.785) * q], top: V3 = [x, y + 2.85, z], dark = mixHex(c, '#6f6a70', 0.25);
  m.rod([x, y, z], top, 0.035, 0.03, '#8a6f56', 5);
  for (let k = 0; k < 8; k++) { m.poly([at(k + 1), at(k), top], k % 2 ? c : mixHex(c, '#ffffff', 0.12)); m.poly([at(k, 2.18), at(k + 1, 2.18), [x, y + 2.8, z]], dark); m.poly([at(k + 1, 2), at(k, 2), at(k), at(k + 1)], c); }
}

// ── The greens ──────────────────────────────────────────────────────────────
/** Cloth or iron on cantilevered frames along a line, and unless told otherwise a seat under each length: `a` to `e` is the back of it, left to right as seen from the lawn. A gap in `tones` is a bare frame. */
function shade(b: Brush, a: P2, e: P2, tones: (string | 0)[], iron = false, d = 1.45, seats = true) {
  const y = ground(...mix(a, e, 0.5)), f = wall(a, e, y), l = long(a, e), c = l / tones.length, POST = '#5b746e';
  for (let i = 0; i <= tones.length; i++) { const x = Math.min(l - 0.05, Math.max(0.05, c * i)), p = spot(f, x, 0.08), m = b.chunks.at(...p); m.rod(f.at(x, -0.1, 0.08), f.at(x, 2.16, 0.08), 0.045, 0.045, POST, 5); m.rod(f.at(x, 2.14, 0.08), f.at(x, 2.4, d), 0.035, 0.03, POST, 4); b.discs.push([...p, 0.08]); }
  tones.forEach((t, i) => {
    const x0 = c * i + 0.03, x1 = c * (i + 1) - 0.03, mid = spot(f, (x0 + x1) / 2, 0.42), m = b.chunks.at(...mid), n = iron ? 1 : 5;
    if (seats) { bench(m, ...mid, Math.atan2(f.ux, -f.uz), Math.min(3.4, c - 0.7), WHITE, '#8f9a98'); b.segs.push([...spot(f, x0 + 0.4, 0.4), ...spot(f, x1 - 0.4, 0.4)]); }
    if (!t) return;
    const at = (u: number, z: number, lift = 0) => f.at(x0 + (x1 - x0) * u, 2.2 + (z / d) * 0.24 - (iron ? 0 : 0.8 * u * (1 - u)) + lift, z);
    for (let k = 0; k < n; k++) { const u = k / n, v = (k + 1) / n; m.poly([at(u, d + 0.08), at(v, d + 0.08), at(v, 0), at(u, 0)], t, iron ? M.IRON : M.PLAIN); m.poly([at(v, d + 0.08, -0.02), at(u, d + 0.08, -0.02), at(u, 0, -0.02), at(v, 0, -0.02)], mixHex(t, '#59606b', 0.3)); m.poly([at(u, d + 0.08, -0.16), at(v, d + 0.08, -0.16), at(v, d + 0.08), at(u, d + 0.08)], mixHex(t, '#ffffff', 0.15)); }
  });
}
/** Chain wire on green posts, its foot at a true height. */
function wire(b: Brush, a: P2, e: P2, y: number, h: number, back = 0) {
  const l = long(a, e), n = Math.max(1, Math.round(l / 3)), f = wall(a, e, y);
  for (let k = 0; k < n; k++) { const x0 = (l * k) / n, x1 = (l * (k + 1)) / n, m = b.chunks.at(...spot(f, x0, 0)); m.poly([f.at(x0, 0, -back), f.at(x1, 0, -back), f.at(x1, h, -back), f.at(x0, h, -back)], '#8fb0a2', M.LATTICE, [x0 * 1.6, 0, x1 * 1.6, 0, x1 * 1.6, h * 1.6, x0 * 1.6, h * 1.6]); m.rod(f.at(x0, h, -back), f.at(x1, h, -back), 0.022, 0.022, '#5f8a78', 4); m.rod(f.at(x0, -0.1, -back), f.at(x0, h + 0.05, -back), 0.03, 0.03, '#5f8a78', 5); }
  b.segs.push([...a, ...e]);
}
/** A wall whose top keeps one true height while the ground outside it falls away; its face is on the left of `a` to `e` as you look at it. */
function bank(b: Brush, a: P2, e: P2, top: number, c: string, kind: number, t = 0.24) {
  const l = long(a, e), n = Math.max(1, Math.round(l / 3));
  for (let k = 0; k < n; k++) { const u = mix(a, e, k / n), v = mix(a, e, (k + 1) / n), f = wall(u, v, 0), m = b.chunks.at(...u), lo = Math.min(land(...u), land(...v), PATH) - 0.4; m.box(f, 0, lo, -t, l / n, top, 0, c, kind, 'dlr'); if (!k) m.box(f, 0, lo, -t, 0.01, top, 0, c, kind, 'tdr'); if (k === n - 1) m.box(f, l / n - 0.01, lo, -t, l / n, top, 0, c, kind, 'tdl'); }
}
function* greens(b: Brush) {
  // Mown up and down, a light stripe and a dark one.
  for (const [p, y, n, c0, c1] of [[LAWN_E, EAST, 18, '#c9d08c', '#b9c57c'], [LAWN_W, WEST, 17, '#b5c07e', '#a5b46f']] as [P2[], number, number, string, string][])
    for (let k = 0; k < n; k++) sheet(b, [mix(p[0], p[1], k / n), mix(p[0], p[1], (k + 1) / n), mix(p[3], p[2], (k + 1) / n), mix(p[3], p[2], k / n)], y, k % 2 ? c1 : c0);
  yield;
  // The ditches: the lawn's edge held up by a board, coarse sand at the bottom, a pale kerb outside.
  for (const [lawn, kerb, y, floor, W] of [[LAWN_E, KERB_E, EAST, DITCH, false], [LAWN_W, KERB_W, WEST, DITCH_W, true]] as [P2[], P2[], number, number, boolean][]) {
    ring(lawn, kerb).forEach((p) => sheet(b, p, floor, '#b3a488', M.RENDER));
    lawn.forEach((e, i) => {
      const a = lawn[(i + 1) % 4], f = wall(a, e, 0), l = long(a, e), u = kerb[i], v = kerb[(i + 1) % 4], g = wall(u, v, 0), w = long(u, v), m = b.chunks.at(...mix(a, e, 0.5));
      m.poly([f.at(0, floor, 0), f.at(l, floor, 0), f.at(l, y + 0.036, 0), f.at(0, y + 0.036, 0)].reverse(), '#8a775f', M.BOARD); m.poly([f.at(0, floor, 0), f.at(l, floor, 0), f.at(l, y + 0.036, 0), f.at(0, y + 0.036, 0)], '#8a775f', M.BOARD);
      const timber = W && i % 2 === 0, o = timber ? 0.075 : -0.06; m.box(g, o, floor - 0.6, -0.06, w - o, (W && i === 2 ? WEST + 0.1 : PATH) + (timber ? 0.05 : 0.07), 0.07, timber ? '#93775f' : CREAM, timber ? M.BOARD : M.RENDER, 'd');
    });
  }
  yield;
  // Numbers for the seven rinks on the kerbs at both ends, and pegs between them.
  for (const [a, e, z] of [[KERB_E[0], KERB_E[1], 1], [KERB_E[2], KERB_E[3], -1]] as [P2, P2, number][]) {
    const f = wall(z > 0 ? a : e, z > 0 ? e : a, PATH + 0.05), l = long(a, e), g = new Frame(f.ox, f.oy, f.oz, f.ux, f.uz);
    for (let k = 0; k < 7; k++) { const x = ((k + 0.5) * l) / 7, p = g.at(x, 0, 0), m = b.chunks.at(p[0], p[2]), h = z > 0 ? g : new Frame(p[0], p[1], p[2], -g.ux, -g.uz), u = z > 0 ? x : 0; m.box(h, u - 0.17, 0, -0.02, u + 0.17, 0.3, 0.02, WHITE, M.PLAIN, 'd'); b.signs.add(h, u, 0.03, 0.035, 0.28, 0.22, `${k + 1}`, WHITE, '#3f5a4c', true); if (k) { const o = g.at((k * l) / 7, 0, 0); m.rod(o, [o[0], o[1] + 0.34, o[2]], 0.03, 0.03, '#c9574a', 5); } }
  }
  yield;
  // Games going on, or just left: a mat, a jack, and bowls gathered round it.
  const bowl = (x: number, z: number, y: number, c: string, r = 0.085) => b.chunks.at(x, z).blob([x, y + 0.035 + r * 0.9, z], [r, r * 0.9, r], c, 1, 0, 7);
  const SETS = [['#4a5f86', '#9c4a47'], ['#3f6b5c', '#c98f3c'], ['#54505c', '#7a4f80']];
  for (const [i, [x, z, way, y]] of ([[228.4, 1.6, -1, EAST], [238.2, -23.4, 1, EAST], [247.6, -0.8, -1, EAST], [203.6, 3, -1, WEST]] as [number, number, number, number][]).entries()) {
    bowl(x, z, y, '#f6f1dc', 0.055); for (let k = 0; k < 9; k++) { const t = k * 2.4 + i, r = 0.28 + k * 0.17; bowl(x + Math.cos(t) * r * 0.8, z + Math.sin(t) * r, y, SETS[i % 3][k % 2]); }
    const far = y === EAST ? 26 : 13, u = x + (way * far) / 80, v = z + way * far; sheet(b, [[u - 0.18, v - 0.3], [u + 0.18, v - 0.3], [u + 0.18, v + 0.3], [u - 0.18, v + 0.3]], y, '#4d5256', M.PLAIN, 2);
    for (const e of [0.42, 0.62, 0.82]) bowl(u + e, v + 0.1, y, SETS[i % 3][e > 0.6 ? 1 : 0]);
  }
  yield;
  // The sandstone wall along the street, in courses of its own making.
  for (let i = 0; i + 1 < FRONT.length; i++) {
    const [a, e] = [FRONT[i], FRONT[i + 1]], l = long(a, e), n = Math.round(l / 1.7), hut = i > 1, top = hut ? HUT + 0.1 : LOW + 0.14;
    for (let k = 0; k < n; k++) {
      const u = mix(a, e, k / n), v = mix(a, e, (k + 1) / n), m = b.chunks.at(...u), f = wall(v, u, 0), w = l / n, lo = Math.min(land(u[0], u[1] - 0.6), land(v[0], v[1] - 0.6)) - 0.2;
      m.box(f, 0, lo, -0.34, w, top, 0, '#cdb083', M.STONE, 'dlr'); m.box(f, -0.01, top, -0.4, w + 0.01, top + 0.13, 0.06, '#d9c49c', M.RENDER, 'd');
      for (let q = 0; q < 5; q++) { const x = ((k * 0.71 + q * 0.93) % (w - 0.4)), h = lo + 0.25 + ((k * 0.53 + q * 0.47) % Math.max(0.4, top - lo - 0.6)); m.box(f, x, h, 0, x + 0.38, h + 0.2, 0.016 + q * 0.013, ['#e0c79a', '#b99a70', '#c7a983', '#a9927a'][(k + q) % 4], M.RENDER, 'b'); }
    }
    if (hut) b.segs.push([...a, ...e]); else wire(b, [e[0], e[1]], [a[0], a[1]], top + 0.13, 1.35, 0.18);
  }
  for (const [x, y] of [[226, 0.6], [233.4, 0.4], [239, 0.8], [246, 0.3]]) tuft(b, [x, LOW - y, -29.45 - (x - 224) * 0.05], [0.4, 0.28, 0.12], 12, 0.24, FRESH);
  for (const x of [225, 230.4, 234.6, 239.6, 244.8, 249.6]) { const z = -28.42 - (x - 220.65) * 0.0495; bench(b.chunks.at(x, z), x, z, Math.PI / 2 + 0.05, 2.2, WHITE, '#8f9a98'); b.segs.push([x - 1, z, x + 1, z - 0.1]); }
  yield;
  // Scoreboards along the street, a big one on the apron, and lights on tall poles.
  for (const [x, t] of [[227.6, '12  9'], [242.2, '7  15'], [252.6, '21  18']] as [number, string][]) { const z = -28.68 - (x - 220.65) * 0.0495, m = b.chunks.at(x, z), f = new Frame(x, LOW, z, 1, -0.05); for (const e of [-0.4, 0.4]) m.rod(f.at(e, 0, 0), f.at(e, 2.4, 0), 0.03, 0.03, PIPE, 5); m.box(f, -0.55, 1.65, -0.03, 0.55, 2.45, 0.03, '#a9c0b4', M.PLAIN); b.signs.add(f, 0, 1.8, 0.045, 0.9, 0.5, t, '#4d6f62', '#f1efe6'); }
  { const f = wall([253.3, 8.05], [255.95, 5.95], PATH), m = b.chunks.at(254, 7); for (const x of [0.15, 3.25]) m.box(f, x - 0.06, -0.2, -0.06, x + 0.06, 2.5, 0.06, WHITE, M.PLAIN, 'd'); m.box(f, 0, 1, -0.05, 3.4, 2.4, 0.05, TEAL, M.BOARD); b.signs.add(f, 1.7, 2, 0.065, 3, 0.3, 'BALMAIN  1880', TEAL, '#f1efe6'); for (const [x, t] of [[0.9, 'HOME'], [2.5, 'VISITORS']] as [number, string][]) { b.signs.add(f, x, 1.72, 0.065, 1.2, 0.2, t, TEAL, '#dfe6d6'); b.signs.add(f, x, 1.12, 0.065, 0.62, 0.52, x < 1 ? '21' : '18', WHITE, '#3b4a46'); } b.segs.push([253.3, 8.05, 255.95, 5.95]); }
  for (const [x, z, a] of [[232.4, -29.05, 1], [247.2, -29.8, 1], [232.8, 9.05, -1], [247.6, 8.2, -1]]) {
    const y = ground(x, z), m = b.chunks.at(x, z); m.rod([x, y - 0.1, z], [x, y + 7, z], 0.075, 0.05, '#a3aeab', 6); m.rod([x - 0.9, y + 6.9, z], [x + 0.9, y + 6.9, z], 0.03, 0.03, '#a3aeab', 4); b.discs.push([x, z, 0.12]);
    for (const e of [-0.7, 0.7]) { const f = new Frame(x + e, y + 6.95, z, a, 0); m.poly([f.at(-0.24, -0.1, 0.3), f.at(0.24, -0.1, 0.3), f.at(0.24, 0.28, 0.12), f.at(-0.24, 0.28, 0.12)], '#fbf3d6'); m.box(f, -0.27, -0.12, -0.1, 0.27, 0.3, 0.1, '#7f8a88', M.PLAIN); }
  }
  yield;
  // Shelters: iron down the west side, one iron and the rest cloth between the greens, a run of cloth along the south.
  shade(b, [184.5, 7.6], [183.4, -10.7], ['#5f8f95', '#6b9aa0', '#5f8f95', '#6b9aa0'], true); yield;
  shade(b, [219.25, -13.9], [219.15, -17.9], ['#5d9189'], true, 1.45, false); shade(b, [219.75, 5.6], [219.3, -13.7], [0, '#6fa39a', 0, '#6f87a0', 0], false, 1.5); yield;
  shade(b, [252.9, 7.6], [225.3, 9.2], ['#73879a', '#6fa39a', '#62768f', '#6f87a0', '#62768f', '#6b7f9a']); yield;
  for (const z of [-11.4, -7.4, -2.6, 1.8]) { const x = 258.5 - (z + 6) * 0.2; bench(b.chunks.at(x, z), x, z, Math.PI, 2.2, WHITE, '#8f9a98'); b.segs.push([x, z - 1, x, z + 1]); }
}
/** The Ewenton Street side: brick under chain wire, a gate and a ramp, and boards under more wire along the south. */
function* bounds(b: Brush) {
  const RUST = '#b9745c', S: P2 = [256.35, 7.75], K: P2 = [259.4, -6], N: P2 = [261.15, -14.5], Q: P2 = [221.5, 9.75], T: P2 = [219.3, 9.6];
  for (const [a, e] of [[S, K], [K, N]] as [P2, P2][]) { bank(b, a, e, PATH + 0.16, RUST, M.BRICK); wire(b, a, e, PATH + 0.16, 1.2, 0.12); }
  // Geraniums in tubs along it, and shrubs outside.
  for (const [x, z] of [[260.3, -13.2], [259.3, -8.8], [258.5, -4.2], [257.4, 0.4]]) { const m = b.chunks.at(x, z), y = PATH; m.rod([x, y, z], [x, y + 0.42, z], 0.26, 0.32, '#b0694a', 9); tuft(b, [x, y + 0.6, z], [0.36, 0.24, 0.36], 20, 0.24, ['#7f9c5c', '#93ab62', '#d0655a', '#e08a78']); b.discs.push([x, z, 0.32]); }
  yield;
  for (const [a, e] of [[Q, S], [T, Q]] as [P2, P2][]) {
    const l = long(a, e), n = Math.round(l / 2.4) || 1;
    for (let k = 0; k < n; k++) { const u = mix(a, e, k / n), v = mix(a, e, (k + 1) / n), f = wall(u, v, 0), m = b.chunks.at(...u), lo = Math.min(land(...u), land(...v)) - 0.3; m.box(f, 0, lo, -0.05, l / n, PATH + 0.4, 0, '#6f8f86', M.BOARD, 'dlr'); m.box(f, -0.05, lo, -0.08, 0.05, PATH + 0.46, 0.03, TEAL, M.PLAIN, 'd'); }
    wire(b, a, e, PATH + 0.4, 0.95);
  }
  yield;
  { // The gate stands open.
    const m = b.chunks.at(261, -15), H: P2 = [261.6, -16.75];
    bank(b, [261.1, -14.62], [258.5, -14.62], PATH + 0.14, RUST, M.BRICK, 0.18); b.segs.push([261, -14.55, 258.5, -14.55]);
    for (const [x, z] of [[261.2, -14.5], H]) { const y = land(x, z), f = new Frame(x, y, z, 1, 0); m.box(f, -0.2, -0.4, -0.2, 0.2, 1.75, 0.2, RUST, M.BRICK, 'd'); m.box(f, -0.26, 1.75, -0.26, 0.26, 1.87, 0.26, CREAM, M.RENDER); b.discs.push([x, z, 0.24]); }
    const y = land(261, -16), g = wall([259.6, -16.55], [261.35, -16.7], y + 0.1); for (const h of [0.1, 0.75, 1.4]) m.box(g, 0, h, -0.025, 1.7, h + 0.06, 0.025, TEAL, M.PLAIN); m.poly([g.at(0, 0.1, 0), g.at(1.7, 0.1, 0), g.at(1.7, 1.42, 0), g.at(0, 1.42, 0)], TEAL, M.BARS, [0, 0, 1.7, 0, 1.7, 1, 0, 1]); b.segs.push([259.6, -16.55, 261.35, -16.7]);
    const s = wall([260.15, -9.6], [260.95, -13.5], PATH + 0.5); m.box(s, 0.6, 0, 0.02, 3.4, 0.75, 0.08, TEAL, M.PLAIN); b.signs.add(s, 2, 0.32, 0.095, 2.5, 0.34, 'BALMAIN BOWLING CLUB', TEAL, '#f3f1e8'); b.signs.add(s, 2, 0.08, 0.095, 1.7, 0.22, 'VISITORS WELCOME', TEAL, '#dfe6d6');
  }
  // What holds the path up over the yard behind the sheds.
  bank(b, [257.4, -17.2], [257.45, -24.6], PATH + 0.12, '#cdb083', M.STONE); bank(b, [257.45, -24.6], [257.45, -27.5], PATH + 0.12, '#cdb083', M.STONE); { const g = wall([257.4, -17.2], [257.45, -27.5], PATH + 0.12), m = b.chunks.at(257, -22); m.rod(g.at(0, 0.85, -0.12), g.at(10.3, 0.85, -0.12), 0.026, 0.026, PIPE, 5); m.rod(g.at(0, 0.45, -0.12), g.at(10.3, 0.45, -0.12), 0.018, 0.018, PIPE, 4); for (let k = 0; k <= 5; k++) m.rod(g.at(k * 2.05, 0, -0.12), g.at(k * 2.05, 0.85, -0.12), 0.026, 0.026, PIPE, 4); b.segs.push([257.35, -17.2, 257.4, -27.5]); }
  yield;
  // A hose left in a coil on the concrete, the greenkeeper's roller, a bin.
  { const x = 258.3, z = -12.4, m = b.chunks.at(x, z); for (const [r, h] of [[0.5, 0.05], [0.42, 0.1]]) for (let k = 0; k < 12; k++) { const p = (i: number): V3 => [x + Math.cos(i * 0.5236) * r, PATH + 0.03 + h, z + Math.sin(i * 0.5236) * r]; m.rod(p(k), p(k + 1), 0.035, 0.035, '#e9e4d2', 5); } }
  { const x = 256.4, z = -26.6, y = ground(x, z), m = b.chunks.at(x, z); m.rod([x - 0.5, y + 0.32, z], [x + 0.5, y + 0.32, z], 0.3, 0.3, '#7f9a5a', 12); for (const e of [-0.5, 0.5]) m.poly(Array.from({ length: 12 }, (_, i): V3 => [x + e, y + 0.32 + Math.sin(i * 0.5236 * -Math.sign(e)) * 0.3, z + Math.cos(i * 0.5236 * -Math.sign(e)) * 0.3]).reverse(), '#5f7a48', M.PLAIN, undefined, [Math.sign(e), 0, 0]); for (const e of [-0.42, 0.42]) m.rod([x + e, y + 0.32, z], [x + e * 0.7, y + 1, z + 1], 0.025, 0.025, '#5b636a', 4); m.rod([x - 0.3, y + 1, z + 1], [x + 0.3, y + 1, z + 1], 0.03, 0.03, BLACK, 5); b.discs.push([x, z + 0.3, 0.55]); }
  wheelieBin(b.chunks.at(258.8, -9.6), 258.8, -9.6, '#5a8fb4', Math.PI / 2); b.discs.push([258.8, -9.6, 0.4]);
}

// ── The corner of Ewenton Street ────────────────────────────────────────────
/** A red rendered store on the sandstone, bins behind a wire gate, and a greenkeeper's shed that is all roof. */
const HUT = -8.8;
function* yard(b: Brush) {
  const RED = '#a65551', m = b.chunks.at(260, -26), y = HUT;
  const A: P2 = [264.85, -31.05], B: P2 = [256, -30.55], p = plan(A, B, 2.9), f = wall(A, B, y), w = long(A, B);
  shell(m, p, y, 1.55, RED, M.RENDER, -1.4); skillion(m, f, w, 2.9, 1.4, 0.08, { c: '#e9eae6', kind: M.IRON, trim: '#d9d5cb', wall: RED, wallKind: M.RENDER, over: 0.18, side: 0.12 });
  b.solids.push({ p, top: y + 1.6 });
  const side = wall(p[3], A, 0); m.box(side, -0.03, y - 2.4, -0.3, 2.95, y + 0.05, 0.03, '#cdb083', M.STONE, 'b'); m.box(side, -0.05, y + 0.05, -0.3, 2.95, y + 0.16, 0.08, '#d9c49c', M.RENDER, 'b');
  for (const [g, l] of [[f, w], [side, 2.95]] as const) { const h = g === f ? 0 : y; m.rod(g.at(0, h + 0.95, 0.14), g.at(l, h + 0.95, 0.14), 0.025, 0.025, PIPE, 4); for (let x = 0; x <= l; x += 2.2) m.rod(g.at(x, h + 0.1, 0.14), g.at(x, h + 0.95, 0.14), 0.025, 0.025, PIPE, 4); }
  yield;
  // The shed: an A of red boards facing the street, roofed in dark green nearly to the ground.
  const S: P2 = [261.9, -17.6], N: P2 = [262.9, -22.5], g = wall(S, N, ground(262, -20) + 0.05), sw = long(N, S), H = 4.7, back = 4.6;
  const tri: P2[] = [[0, -0.6], [sw, -0.6], [sw, 0.3], [sw / 2, H], [0, 0.3]];
  m.poly(tri.map(([x, h]) => g.at(x, h, 0)), RED, M.BOARD, tri.flat()); m.poly([...tri].reverse().map(([x, h]) => g.at(x, h, -back)), RED, M.BOARD, [...tri].reverse().flat());
  m.poly([g.at(-0.2, 0, 0.25), g.at(sw / 2, H + 0.1, 0.25), g.at(sw / 2, H + 0.1, -back - 0.2), g.at(-0.2, 0, -back - 0.2)], '#55705f', M.IRON); m.poly([g.at(sw + 0.2, 0, 0.25), g.at(sw + 0.2, 0, -back - 0.2), g.at(sw / 2, H + 0.1, -back - 0.2), g.at(sw / 2, H + 0.1, 0.25)], '#4c6656', M.IRON);
  for (const e of [-0.2, sw + 0.2]) m.rod(g.at(e, 0, 0.25), g.at(sw / 2, H + 0.12, 0.25), 0.07, 0.07, '#4c6656', 4);
  m.box(g, 0.9, -0.3, 0, sw - 0.9, 2.45, 0.05, '#c4ae90', M.PALING, 'bd'); m.box(g, sw / 2 - 0.3, 3.1, 0, sw / 2 + 0.3, 3.5, 0.05, '#7d3f3f', M.PLAIN, 'b');
  b.solids.push({ p: plan(S, N, back), top: ground(262, -20) + 3 });
  yield;
  for (const [x, z, lid2] of [[263.2, -26.6, '#6d5a8f'], [263.05, -25.9, '#6d5a8f'], [262.9, -25.2, '#5a8fb4'], [262.2, -26.5, '#6d5a8f'], [262.7, -24.4, '#4f7a58']] as [number, number, string][]) wheelieBin(m, x, z, lid2, -1.4, lid2 === '#6d5a8f' ? '#7a6a96' : undefined);
  skylight(m, (x, s, up = 0) => f.at(x, 1.55 + s * 0.08 + up, -s), 3, 1.4, 0.5, 0.5);
  { const x = 259.6, z = -26.4, y0 = ground(x, z); m.rod([x, y0, z], [x, y0 + 8.4, z], 0.05, 0.03, WHITE, 6); m.rod([x - 1.2, y0 + 5.9, z], [x + 1.2, y0 + 5.9, z], 0.025, 0.025, WHITE, 4); }
}

// ── The row of townhouses west of the club ──────────────────────────────────
/** Cream upstairs, sandstone below; the eaves reach out over the garden on long dark struts. */
function* struts(b: Brush) {
  const E: P2 = [170, -24.9], W: P2 = [140.6, -23.4], n = 4, l = long(E, W), cream = '#e3dcc9', T = '#54504c';
  for (let i = 0; i < n; i++) {
    const at = (t: number): P2 => [E[0] + ((W[0] - E[0]) * t) / n, E[1] + ((W[1] - E[1]) * t) / n], a = at(i), e = at(i + 1), y = ground((a[0] + e[0]) / 2, (a[1] + e[1]) / 2 - 1) + 0.15, f = wall(a, e, y), w = l / n, m = b.chunks.at((a[0] + e[0]) / 2, -21), p = plan(a, e, 6.6), eave = 5.75;
    shell(m, p, y, eave, cream, M.RENDER); m.box(f, 0, -1.5, 0, w, 2.6, 0.08, '#cdb48a', M.STONE, 'bd'); m.box(f, 0, 2.6, 0, w, 2.72, 0.14, T, M.PLAIN, 'b');
    const top = gable(m, f, w, 6.6, eave, 0.5, { c: '#8f9ba5', kind: M.IRON, trim: '#6a6f75', wall: cream, wallKind: M.RENDER, over: 1.05, side: 0.02 });
    for (let k = 0; k <= 3; k++) { const x = 0.35 + ((w - 0.7) * k) / 3; m.rod(f.at(x, 3.5, 0.03), f.at(x, 5.35, 0.95), 0.06, 0.06, T, 4); }
    m.box(f, 0.02, 5.2, 0.86, w - 0.02, 5.36, 1, T, M.PLAIN);
    for (const x of [w * 0.27, w * 0.73]) { pane(m, f, x, 3.35, 1.5, 1.5, T, 2); m.box(f, x - 0.85, 3.12, 0, x + 0.85, 3.24, 0.3, T, M.PLAIN, 'b'); }
    m.box(f, w * 0.2 - 0.5, -0.3, 0.08, w * 0.2 + 0.5, 2.15, 0.13, ['#6d5a4c', '#4e5d58', '#5b4a50', '#55606c'][i], M.BOARD, 'bd'); pane(m, f, w * 0.66, 0.7, 2, 1.35, T, 3, M.GLASS, 0.08);
    // A broad dormer in each roof.
    const dx = w * 0.52, dz = -1.5, dy = top(dx, dz); m.box(f, dx - 1.1, dy - 0.4, -3.3, dx + 1.1, dy + 1.1, dz, '#a7b0b6', M.IRON, 'db'); pane(m, f, dx, dy + 0.12, 1.8, 0.8, '#6a6f75', 3, M.GLASS, dz);
    b.solids.push({ p, top: y + eave });
    // Fence and planting on the street.
    const q = (x: number) => spot(f, x, 1.25); dwarf(b, [q(w * 0.32), q(w)].map((v) => [...v] as P2), 0.75, '#cdb48a', M.STONE, undefined, 0.3); for (let k = 0; k < 4; k++) { const v = spot(f, w * 0.42 + k * 1.2, 0.75); tuft(b, [v[0], ground(...v) + 0.6, v[1]], [0.6, 0.45, 0.35], 16, 0.32, ['#7f9c5c', '#93ab62', '#8a9a6c', '#d8c8a4']); }
    yield;
  }
  // A long mews of garages closes the yards behind.
  const p: P2[] = [[169.6, -9.8], [134.2, -8.6], [134.4, -4.4], [169.8, -5.6]], m = b.chunks.at(152, -7), y = ground(152, -8); shell(m, p, y, 3.1, '#d5cdbb', M.RENDER); hipish(b, p, y + 3.1);
  b.solids.push({ p, top: y + 3.2 });
}
/** A low dark gable over a long thin plan. */
function hipish({ chunks }: Brush, p: P2[], y: number) { const f = wall(p[0], p[1], y); gable(chunks.at(152, -7), f, long(p[0], p[1]), 4.2, 0, 0.4, { c: '#7f8991', kind: M.IRON, trim: '#6a6f75', wall: '#d5cdbb', wallKind: M.RENDER, over: 0.25, side: 0.1 }); }

/** The south side from the terraces to Ewenton Street: the bowling club and its greens. */
export const CLUB: Part = {
  decks,
  patches: [{ k: 'pave', p: [[172, -28.6], [218, -28.6], [264.4, -31], [262, -16], [256.4, 7.8], [221.4, 9.8], [219.2, 8], [186.4, 9], [186.4, 11], [172.6, 12]] }],
  trees: [
    // Shrubs grown tall along Charles Street, and one golden one.
    [184.8, 11, 3.3, 'fig'], [190, 10.2, 2.4, 'leafy'], [195.8, 10.3, 2.2, 'leafy'], [206.2, 10.4, 1.9, 'leafy'], [210.6, 9.6, 2.2, 'leafy'], [214, 9.5, 1.8, 'leafy'], [218.4, 9.6, 1.2, 'gold'],
  ],
  open: [[[170.6, -34], [270, -36], [262, 12], [170.6, 16]], [[139, -28], [171, -29], [171, -20], [139, -19]]],
  marks: [{ x: 194, z: -27, at: 'Balmain Bowling Club' }, { x: 207, z: -27.6, at: 'Balmain Bowling Club' }, { x: 180, z: -26.2, at: 'Balmain Bowling Club' }, ...[['158', 166.3, -24.8], ['160', 159, -24.4], ['162', 151.6, -24], ['164', 144.3, -23.6]].map(([n, x, z]) => ({ x: x as number, z: z as number, at: `${n} Darling Street` }))],
  grounds: [{ at: 'the bowling greens', p: [[218, -28.8], [256, -30.6], [261.4, -16.8], [256.4, 7.8], [221.4, 9.8], [184.2, 9.4], [184.2, -16], [217.8, -18]] }],
  fences: [{ p: [263.6, -24.2, 263.3, -22.8], h: 1.5, c: '#8d9a94', k: 'lattice' }, { p: [219.2, 9.9, 203.6, 11], h: 1.1, c: '#7fa38f', k: 'lattice' }, { p: [201.6, 11.1, 184, 12.2], h: 1.1, c: '#7fa38f', k: 'lattice' }],
  *build(b) {
    yield* clubhouse(b); yield;
    yield* terrace(b); yield;
    yield* greens(b); yield;
    yield* bounds(b); yield;
    yield* yard(b); yield;
    yield* struts(b);
  },
};
