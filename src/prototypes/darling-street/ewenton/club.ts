import { gable, glass, lean, skillion, type RoofSpec } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { disc, wheelieBin } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { BLACK, dwarf, FRESH, lid, long, pane, PIPE, plan, rise, shell, skylight, spot, tuft, wall, WHITE } from './bits';

const SLATE = '#98a3ab', PALE = '#b3bcc1', DARK = '#6c757d', IRON = '#c4c9ca';

// ── Balmain Bowling Club ────────────────────────────────────────────────────
/** A long blue-grey shed of a clubhouse: blank bays between piers, a deep awning over its door, the bistro's row of windows, and a taller end by the lane. */
function* clubhouse(b: Brush) {
  const E: P2 = [217.6, -27.95], W: P2 = [171.9, -25.6], y = ground(205, -29), f = wall(E, W, y), w = long(E, W), m = b.chunks.at(205, -24), k = b.chunks.at(182, -22), D = 10.4;
  const roof: RoofSpec = { c: IRON, kind: M.IRON, trim: DARK, wall: SLATE, wallKind: M.RENDER, over: 0.32, side: 0.1 };
  const part = (x0: number, x1: number, eave: number, d: number, pitch: number, s = roof, c = SLATE) => {
    const p = plan(spot(f, x0, 0), spot(f, x1, 0), d), o = f.at(x0, 0, 0), g = new Frame(o[0], o[1], o[2], f.ux, f.uz), n = x0 > 25 ? k : m;
    shell(n, p, y, eave, c, M.RENDER); b.solids.push({ p, top: y + eave });
    return { g, top: gable(n, g, x1 - x0, d, eave, pitch, { ...s, wall: c }) };
  };
  part(0, 5.4, 4.1, 9.6, 0.24);
  part(5.4, 25, 5.4, D, 0.26);
  const bistro = part(25, 40.2, 4.7, D, 0.24);
  yield;
  // The low end, with its one high window and the door the kegs go in by.
  pane(m, f, 1.6, 2.45, 1.35, 0.8, '#5b5048', 2); m.box(f, 3.6, -0.6, 0, 5, 2.3, 0.05, '#4c5359', M.PALING, 'bd');
  // Blank bays: a beam over the top, piers between, and two mouldings along the foot.
  const bays = [5.55, 8.5, 11.6, 14.6, 17.5, 20.35];
  m.box(f, 5.4, 4.7, 0, 25, 5.35, 0.2, SLATE, M.RENDER, 'b'); m.box(f, 5.4, 5.1, 0, 25, 5.2, 0.27, PALE, M.PLAIN, 'b');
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
  for (let q = 0; q < 8; q++) { const x = 2.2 + q * 1.35; bistro.top(x, -2); const g = bistro.g, t = (s: number) => bistro.top(x, -s); k.poly([[x - 0.6, 1.4], [x + 0.6, 1.4], [x + 0.6, 3.2], [x - 0.6, 3.2]].map(([u, s]) => g.at(u, t(s) + 0.1, -s)), '#3b4762', M.SLATE); }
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
  // Kitchens and stores run back down the lane; a timber deck looks over the first green.
  const R: P2[] = [[183.4, -15.6], [172.9, -15.2], [174, 2], [184.2, 1.6]]; shell(k, R, y, 5, '#a3abaf', M.RENDER); lid(k, R, y + 5, '#8f9592'); b.solids.push({ p: R, top: y + 5 });
  const deck: P2[] = [[218.4, -16.9], [184, -15.3], [184.2, -11.9], [218.6, -13.6]], dy = level().LAWN + 0.25; m.poly(deck.map(([x, z]): V3 => [x, dy, z]), '#a9826a', M.BOARD, undefined, [0, 1, 0]);
  const g = wall([184.2, -11.9], [218.6, -13.6], dy); m.box(g, 0, -1, -0.1, 34.4, 0, 0, '#8a6a55', M.BOARD, 'btd'); for (let q = 0; q <= 11; q++) m.box(g, q * 3.12, 0, -0.1, q * 3.12 + 0.08, 2.5, -0.02, PIPE, M.PLAIN, 'td');
  m.poly([g.at(34.4, 2.5, 0.2), g.at(0, 2.5, 0.2), g.at(0, 2.9, -3.4), g.at(34.4, 2.9, -3.4)].reverse(), '#dfe1dc', M.IRON); m.poly([g.at(0, 2.45, 0.2), g.at(0, 2.85, -3.4), g.at(34.4, 2.85, -3.4), g.at(34.4, 2.45, 0.2)], '#c9c6bc', M.BOARD, undefined, [0, -1, 0]);
}

// ── The greens ──────────────────────────────────────────────────────────────
/** How high the lawns lie, and the foot of the one by the street, which tips a little to its wall. */
const level = () => { const LAWN = ground(236, -4) + 0.12; return { LAWN, EDGE: LAWN - 0.66 }; };
/** The back of the street wall, west to east. */
const FRONT: P2[] = [[218, -28.55], [236, -29.5], [255.8, -30.55], [264.9, -31.1]];
function* greens(b: Brush) {
  const { LAWN, EDGE } = level();
  const lawn = (p: P2[], h: (x: number, z: number) => number, c: string, up = 0) => b.chunks.at(...p[0]).poly(p.map(([x, z]): V3 => [x, h(x, z) + up, z]), c, M.PLAIN, undefined, [0, 1, 0]);
  const tilt = (_: number, z: number) => (z > -13 ? LAWN : EDGE + ((LAWN - EDGE) * (z + 30.2)) / 17.2);
  // Laid in strips, the way they're mown.
  for (let k = 0; k < 9; k++) { const x0 = 218.6 + k * 4.12, x1 = x0 + 4.12, z0 = (x: number) => -28.5 - (x - 218) * 0.053, c = k % 2 ? '#cfcf98' : '#d8d6a6'; lawn([[x0, -13], [x1, -13], [x1, z0(x1)], [x0, z0(x0)]], tilt, c); lawn([[x0, 9], [x1, 8.4], [x1, -13], [x0, -13]], tilt, c); }
  for (let k = 0; k < 8; k++) { const x0 = 184.4 + k * 4.27; lawn([[x0, 8.6], [x0 + 4.27, 8.4], [x0 + 4.27, -13.4], [x0, -11.6]], () => LAWN, k % 2 ? '#c6ca94' : '#d1d1a2'); }
  yield;
  // Ditches round them, the bank between, and seats along it.
  const ring = (p: P2[]) => p.forEach((a, i) => { const e = p[(i + 1) % p.length], m = b.chunks.at(...a), n = Math.ceil(long(a, e) / 6); for (let k = 0; k < n; k++) { const at = (t: number): P2 => [a[0] + ((e[0] - a[0]) * t) / n, a[1] + ((e[1] - a[1]) * t) / n], u = at(k), v = at(k + 1), g = wall(u, v, 0); m.box(g, 0, tilt(...u) - 0.1, -0.12, long(u, v), Math.max(tilt(...u), tilt(...v)) + 0.09, 0.12, '#d8d4c6', M.RENDER, 'd'); } });
  ring([[221.4, 6.6], [254.6, 5.4], [254.6, -28.6], [221.4, -27]]); ring([[185.4, 6.4], [217.8, 5], [217.8, -11.8], [185.4, -10.6]]);
  { const m = b.chunks.at(219.6, -4); m.box(wall([218.8, 7], [218.8, -14], LAWN), 0, 0, -1.6, 21, 0.12, 0, '#b9b4a4', M.RENDER, 'd'); for (let k = 0; k < 6; k++) { const z = 5 - k * 3.4; m.box(new Frame(219.6, LAWN + 0.12, z, 0, 1), -1.1, 0.4, -0.2, 1.1, 0.46, 0.2, WHITE, M.PLAIN); for (const e of [-0.9, 0.9]) m.box(new Frame(219.6, LAWN + 0.12, z + e, 0, 1), -0.04, 0, -0.18, 0.04, 0.4, 0.18, PIPE, M.PLAIN); } m.box(wall([220.6, -14.2], [220.6, -18.4], LAWN), 0, -1, -2, 4, 2.4, 0, '#5f8f86', M.IRON, 'd'); }
  yield;
  // The sandstone wall along the street, in courses of its own making.
  for (let i = 0; i + 1 < FRONT.length; i++) {
    const [a, e] = [FRONT[i], FRONT[i + 1]], l = long(a, e), n = Math.round(l / 1.7);
    for (let k = 0; k < n; k++) {
      const at = (t: number): P2 => [a[0] + ((e[0] - a[0]) * t) / n, a[1] + ((e[1] - a[1]) * t) / n], u = at(k), v = at(k + 1), m = b.chunks.at(...u), f = wall(v, u, 0), w = l / n, lo = Math.min(ground(u[0], u[1] - 0.6), ground(v[0], v[1] - 0.6)) - 0.2, hut = u[0] > 255.6, top = hut ? EDGE + 0.2 : EDGE + 0.06;
      m.box(f, 0, lo, -0.4, w, top, 0, '#cdb083', M.STONE, 'd'); m.box(f, -0.01, top, -0.46, w + 0.01, top + 0.13, 0.06, '#d9c49c', M.RENDER, 'd');
      for (let q = 0; q < 5; q++) { const x = ((k * 0.71 + q * 0.93) % (w - 0.4)), h = lo + 0.25 + ((k * 0.53 + q * 0.47) % Math.max(0.4, top - lo - 0.6)); m.box(f, x, h, 0, x + 0.38, h + 0.2, 0.022, ['#e0c79a', '#b99a70', '#c7a983', '#a9927a'][(k + q) % 4], M.RENDER, 'b'); }
      if (!hut) { // chain wire on green posts
        const y = top + 0.13; m.poly([f.at(0, y, -0.2), f.at(w, y, -0.2), f.at(w, y + 1.5, -0.2), f.at(0, y + 1.5, -0.2)], '#8fb0a2', M.LATTICE, [k * w * 1.6, 0, (k + 1) * w * 1.6, 0, (k + 1) * w * 1.6, 2.4, k * w * 1.6, 2.4]);
        m.rod(f.at(0, y + 1.5, -0.2), f.at(w, y + 1.5, -0.2), 0.022, 0.022, '#5f8a78', 4); if (k % 2 === 0) m.rod(f.at(0, y - 0.1, -0.2), f.at(0, y + 1.55, -0.2), 0.03, 0.03, '#5f8a78', 5);
      }
    }
    b.segs.push([...a, ...e]);
  }
  for (const [x, y] of [[226, 0.6], [233.4, 0.4], [239, 0.8], [246, 0.3]]) tuft(b, [x, EDGE - y, -28.9 - (x - 224) * 0.053], [0.4, 0.28, 0.12], 12, 0.24, FRESH);
  yield;
  // Scoreboards, a flagpole, and light standards.
  for (const [x, z] of [[229, -28.4], [243, -29.1], [251.5, -29.5]]) { const m = b.chunks.at(x, z), f = new Frame(x, EDGE, z, 1, 0.05); m.rod(f.at(0, 0, 0), f.at(0, 2.2, 0), 0.03, 0.03, PIPE, 5); m.box(f, -0.5, 1.7, -0.03, 0.5, 2.5, 0.03, '#a9c0b4', M.PLAIN); }
  { const x = 259.6, z = -26.4, m = b.chunks.at(x, z), y = ground(x, z); m.rod([x, y, z], [x, y + 8.4, z], 0.05, 0.03, WHITE, 6); m.rod([x - 1.2, y + 5.9, z], [x + 1.2, y + 5.9, z], 0.025, 0.025, WHITE, 4); }
  b.solids.push({ p: [[217.8, -28.6], [255.8, -30.6], [255.4, 9], [184.2, 9.4], [184.2, -14], [217.8, -16]], top: LAWN + 0.4 });
}

// ── The corner of Ewenton Street ────────────────────────────────────────────
/** A red rendered store on the sandstone, bins behind a wire gate, and a greenkeeper's shed that is all roof. */
function* yard(b: Brush) {
  const RED = '#a65551', m = b.chunks.at(260, -26), y = level().EDGE + 0.1;
  const A: P2 = [264.85, -31.05], B: P2 = [256, -30.55], p = plan(A, B, 2.9), f = wall(A, B, y), w = long(A, B);
  shell(m, p, y, 1.55, RED, M.RENDER, -1.4); skillion(m, f, w, 2.9, 1.4, 0.08, { c: '#e9eae6', kind: M.IRON, trim: '#d9d5cb', wall: RED, wallKind: M.RENDER, over: 0.18, side: 0.12 });
  b.solids.push({ p, top: y + 1.6 });
  const side = wall(p[3], A, 0); m.box(side, 0, y - 2.4, -0.3, 2.95, y + 0.05, 0.03, '#cdb083', M.STONE, 'b'); m.box(side, 0, y + 0.05, -0.3, 2.95, y + 0.16, 0.08, '#d9c49c', M.RENDER, 'b');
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
  for (const [x, z] of [[258.6, -13], [257.6, -8.4], [256.6, -3.8]]) { const y0 = ground(x, z); m.box(new Frame(x, y0, z, -0.21, 0.98), -1, 0.4, -0.2, 1, 0.46, 0.2, WHITE, M.PLAIN); }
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
  open: [[[170.6, -34], [270, -36], [262, 12], [170.6, 16]], [[139, -28], [171, -29], [171, -20], [139, -19]]],
  marks: [{ x: 194, z: -27, at: 'Balmain Bowling Club' }, { x: 207, z: -27.6, at: 'Balmain Bowling Club' }, { x: 180, z: -26.2, at: 'Balmain Bowling Club' }, ...[['158', 166.3, -24.8], ['160', 159, -24.4], ['162', 151.6, -24], ['164', 144.3, -23.6]].map(([n, x, z]) => ({ x: x as number, z: z as number, at: `${n} Darling Street` }))],
  grounds: [{ at: 'the bowling greens', p: [[218, -28.6], [256, -30.6], [255.4, 9], [184.2, 9.4], [184.2, -14], [217.8, -16]] }],
  fences: [{ p: [263.6, -24.2, 263.3, -22.8], h: 1.5, c: '#8d9a94', k: 'lattice' }, { p: [261.7, -17, 259.4, -6, 256.2, 8.4], h: 1.5, c: '#7fa38f', k: 'lattice' }],
  *build(b) {
    yield* clubhouse(b); yield;
    yield* greens(b); yield;
    yield* yard(b); yield;
    yield* struts(b);
  },
};
