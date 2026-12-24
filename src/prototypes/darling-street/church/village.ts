import { arched, balcony, bays, door, glass, plate, sash } from '../kit';
import { ground } from '../land';
import { Frame, hex, mixHex } from '../mesher';
import { cover, mark, panes, plan, shop, type Shop } from '../parade';
import { cafeTable, pot } from '../props';
import { arc } from '../loyalty/bits';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';

const STONE = '#d3b48a', DRESSED = '#e2cda6', WHITE = '#f1ede3', BLACK = '#33343a';

// ── The East Village Hotel, 82–84 ───────────────────────────────────────────
const PUB: Shop = {
  at: '82–84 Darling Street', p: [[612.9, -94.7], [594.9, -91.4], [597.4, -79.4], [615.6, -82.6]], h: 6.9, wc: WHITE, trim: '#4b464a', roof: 'hip', rk: 'tile', rc: '#b5583f', pitch: 0.55,
  tile: '#e2c67c', fronts: [{ from: 0.022, to: 0.18, c: '#3b3d43', door: 0.72, top: 2.55, fit: 'bottles', goods: ['barrel', 'crates'] }], left: ['', 'w.ss.w'], right: ['ww', 'ss'], chim: [[0.3, 6], [0.62, 6.4]],
};
function* hotel(b: Brush) {
  const { f, w, m, l } = shop(b, PUB), { signs, chunks, leaves, rand } = b, WINE = '#5a343a', SHUT = '#453a3f';
  // Six sashes upstairs, the first two set apart from the rest by the downpipe, each between dark shutters
  for (const t of [0.075, 0.235, 0.43, 0.59, 0.75, 0.91]) {
    const x = t * w; sash(m, f, x, 4.55, 1.08, 1.75, 0, WHITE, { panes: 3, sill: '#dcd6c8' });
    for (const s of [-1, 1]) m.box(f, x + s * 0.92 - 0.24, 4.5, 0, x + s * 0.92 + 0.24, 6.38, 0.07, SHUT, M.BOARD, 'b');
  }
  m.box(f, -0.36, 6.72, 0.2, w + 0.36, 6.88, 0.42, '#3e3c42'); m.rod(f.at(0.33 * w, 3.9, 0.08), f.at(0.33 * w, 6.75, 0.08), 0.05, 0.05, '#e6e1d6', 5);
  yield;
  // Yellow tiles over a dark dado, with a dark course through them
  const past = 0.19 * w; m.box(f, past, -0.6, 0.03, w, 0.62, 0.07, WINE, M.RENDER, 'bd'); m.box(f, past, 0.62, 0.03, w, 0.71, 0.08, '#6e4a3e', M.PLAIN, 'b'); m.box(f, 0, 2.66, 0.03, w, 2.75, 0.08, '#6e4a3e', M.PLAIN, 'b');
  for (const y of [1.02, 1.42, 1.82, 2.22]) m.box(f, past, y, 0.03, w, y + 0.018, 0.045, '#b99c5a', M.PLAIN, 'btdlr');
  const lb = new Frame(...l.at(0, 0, 0), l.ux, l.uz); m.box(lb, 6.4, -0.6, 0, 12.3, 3.2, 0.03, '#e2c67c', M.RENDER, 'bdl'); m.box(lb, 6.4, -0.6, 0.03, 12.3, 0.62, 0.07, WINE, M.RENDER, 'bd');
  arched(m, lb, 9.6, 0.95, 1.5, 1.75, 0.03, '#6e4a3e', { rise: 0.25, bars: 2 });
  { // The painted wall round the side: a calm sea, a sandy point and a few gulls
    const x0 = 0.5, x1 = 6.1, y0 = 0.7, y1 = 3.3, at = (t: number, v: number, z: number) => lb.at(x0 + t * (x1 - x0), y0 + v * (y1 - y0), z);
    m.box(lb, x0, y0, 0, x1, y1, 0.02, '#b9d6e0', M.PLAIN, 'b'); m.box(lb, x0, y0, 0.02, x1, y0 + 1.15, 0.034, '#5f9db0', M.PLAIN, 'b'); m.box(lb, x0, y0, 0.034, x1, y0 + 0.5, 0.048, '#3f7f98', M.PLAIN, 'b');
    m.poly([at(0, 0.44, 0.05), at(0.42, 0.44, 0.05), at(0.3, 0.56, 0.05), at(0.12, 0.66, 0.05), at(0, 0.68, 0.05)], '#d9c08c', M.PLAIN); m.poly([at(0.62, 0, 0.062), at(1, 0, 0.062), at(1, 0.24, 0.062), at(0.84, 0.17, 0.062)], '#e6d3a4', M.PLAIN);
    for (const [t, v, s] of [[0.36, 0.8, 0.24], [0.56, 0.7, 0.32], [0.8, 0.84, 0.2], [0.72, 0.58, 0.16]]) for (const e of [-1, 1]) { const o = at(t, v, 0.06); m.rod(o, lb.at(x0 + t * (x1 - x0) + e * s, y0 + v * (y1 - y0) + s * 0.42, 0.06), 0.035, 0.014, '#fbfaf4', 4); }
  }
  // Bar doors and windows, left to right, past the bottle shop
  signs.add(f, 1.85, 2.68, 0.1, 2.5, 0.3, 'BOTTLE SHOP', BLACK, '#e8d9a8');
  for (const [x, W] of [[5.1, 1.25], [10.7, 1.35], [15.2, 1.25]]) { m.box(f, x - W / 2 - 0.08, 0, 0.05, x + W / 2 + 0.08, 2.6, 0.1, BLACK, M.PLAIN, 'bd'); for (const s of [-1, 0]) glass(m, f, x + (s * W) / 2 + 0.05, 0.45, x + ((s + 1) * W) / 2 - 0.05, 2.45, 0.115, M.SHOP); m.box(f, x - W / 2 - 0.2, -0.4, 0.05, x + W / 2 + 0.2, 0.02, 0.4, '#c9b795', M.STONE, 'bd'); }
  for (const x of [6.85, 12.7, 16.9]) panes(m, f, x - 0.62, 0.8, x + 0.62, 2.5, 2, 2, '#5b2f33', M.SHOP, 0.05);
  // The blackboard, chalked
  m.box(f, 8.0, 0.95, 0.05, 9.5, 2.55, 0.12, '#8e3a3c'); m.box(f, 8.1, 1.05, 0.1, 9.4, 2.45, 0.135, BLACK, M.PLAIN, 'b');
  for (const [i, t] of ['EAT', 'DRINK', 'RELAX'].entries()) signs.add(f, 8.75, 1.98 - i * 0.42, 0.145, 1.1, 0.36, t, BLACK, '#f3efe2');
  yield;
  // The awning: a deep black board all along with the name in white, sand-coloured on top, on fine rods
  const d = 3, y = 3.02, deep = 0.95;
  cover(b, f, -0.2, w + 0.1, { d, y, deep, drop: 0.25, c: '#d9c49b', edge: BLACK });
  const wide = (t: string) => [...t].join('\u2009');
  signs.add(f, w * 0.375, y + 0.09, d + 0.05, w * 0.43, 0.78, wide('THE EAST VILLAGE'), BLACK, '#f5f1e6'); signs.add(f, w * 0.7, y + 0.05, d + 0.05, w * 0.2, 0.86, wide('HOTEL'), BLACK, '#f5f1e6');
  for (let i = 0; i < 24; i++) { const x = 0.3 + (i * (w - 0.6)) / 23; m.blob(f.at(x, y - 0.13 - (i % 4 === 0 ? 0 : i % 4 === 2 ? 0.12 : 0.08), d - 0.12), [0.055, 0.07, 0.055], '#fbe7ae', i, 0, 4); }
  // Hanging baskets, tables and a bay tree by the door
  for (const x of [6.0, 11.7]) { const p = f.at(x, 2.35, 1.1); m.rod(f.at(x, 3.05, 1.1), p, 0.012, 0.012, '#6b665f', 3); m.blob(p, [0.24, 0.16, 0.24], '#7d5f48', 3, 0.1, 6); leaves.clump([p[0], p[1] + 0.12, p[2]], [0.38, 0.28, 0.38], 22, 0.3, ['#7f9c5c', '#93ab62', '#d8627a', '#f1d06a'].map(hex), rand, 0.7); }
  for (const x of [3.9, 7.6, 9.4, 13.9]) { const p = f.at(x, 0, 1.35); cafeTable(chunks.at(p[0], p[2]), p[0], p[2], { top: '#b98a5a', stools: [0.2, 2.2, 4.2], tone: '#8a6242' }); b.discs.push([p[0], p[2], 0.45]); }
  const t = f.at(11.95, 0, 0.62), g = ground(t[0], t[2]); pot(b, t[0], g, t[2], 0.3, ['#55724e', '#668257', '#7a9162'], '#54555a'); m.rod([t[0], g, t[2]], [t[0], g + 1.4, t[2]], 0.04, 0.03, '#7c6650', 5); leaves.clump([t[0], g + 1.55, t[2]], [0.42, 0.62, 0.42], 46, 0.36, ['#55724e', '#668257', '#7a9162'].map(hex), rand, 0.8);
  yield;
  // The kitchens behind, white and flat
  const rear: P2[] = [[597.5, -79.2], [607.6, -80.9], [609.4, -71.2], [599.4, -69.4]].map(([x, z]): P2 => [x, z]).reverse();
  shop(b, { p: rear, h: 3.6, wc: '#e9e6dc', rc: '#d9d8d2', fronts: [], left: ['', ''], up: [] });
}

// ── The sandstone pair at Datchett Street ───────────────────────────────────
const S90: Shop = { at: '90 Darling Street', p: [[553.3, -83.6], [547.5, -82.5], [549.8, -70.4], [555.7, -71.6]], h: 6.7, wall: 'stone', wc: STONE, trim: DRESSED, roof: 'hip', rk: 'tile', rc: '#7a6152', pitch: 0.62, fronts: [], chim: [[0.86, 3.4]] };
function ninety(b: Brush) {
  const { f, w, m, l } = shop(b, S90);
  // Two great frosted panes and a door between dressed piers
  for (const x of [1.35, 3.15]) { panes(m, f, x - 0.68, 0.42, x + 0.68, 2.85, 2, 1, '#4a4d50', M.SHOP); m.poly([[x - 0.64, 0.46], [x + 0.64, 0.46], [x + 0.64, 2.35], [x - 0.64, 2.35]].map(([u, v]) => f.at(u, v, 0.075)), '#cfdcdc'); m.box(f, x - 0.84, 0.24, 0, x + 0.84, 0.4, 0.14, DRESSED, M.RENDER, 'b'); }
  door(m, f, 4.85, 0, 0, '#3f4a4c', DRESSED, 1);
  for (const x of [0.05, 2.08, 3.92, w - 0.42]) m.box(f, x, -0.4, 0, x + 0.36, 3.1, 0.07, mixHex(STONE, DRESSED, 0.5), M.STONE, 'bd');
  bays(m, f, 0.15, w - 0.15, 3.5, 'fff', { trim: DRESSED, door: '#4a4d50', dark: '#4a4d50' });
  m.box(f, 0, 6.35, 0, w, 6.6, 0.12, DRESSED, M.RENDER, 'b');
  // White iron lace all round a balcony that hangs clear of the footpath
  balcony(m, f, [[0.04, 0], [w - 0.04, 0]], { d: 1.15, y: 3.5, iron: '#f6f3ea', high: 1.05, edge: DRESSED, fascia: 0.28, corbels: DRESSED });
  for (let k = 0; k <= 4; k++) { const x = 0.1 + ((w - 0.2) * k) / 4; m.rod(f.at(x, 3.5, 1.09), f.at(x, 4.75, 1.09), 0.04, 0.03, '#f6f3ea', 5); m.blob(f.at(x, 4.8, 1.09), [0.06, 0.08, 0.06], '#f6f3ea', 1, 0, 5); }
  // Down the lane the wall is blind but for a few slits
  for (const [x, y] of [[8.8, 4.3], [9.8, 1.1], [4.2, 4.3], [3.2, 1.3]]) sash(m, l, x, y, 0.52, 1.35, 0, '#54504a', { sill: DRESSED });
  for (const y of [0.55]) m.box(l, 0, -2, 0, 12.3, y, 0.05, mixHex(STONE, '#8d6a45', 0.2), M.STONE, 'bd');
}
const S88: Shop = { at: '88 Darling Street', p: [[569.4, -86.8], [558.5, -84.8], [560.7, -74.6], [571.7, -76.7]], h: 6.8, wall: 'stone', wc: STONE, trim: DRESSED, roof: 'hip', rk: 'slate', rc: '#5f6066', pitch: 0.6, fronts: [{ from: 0.045, to: 0.46, c: '#3e4246', door: 0.85, top: 2.7, fit: 'hair', form: 'bay', goods: ['pots', 'mat'] }, { from: 0.523, to: 0.939, c: '#4a5f58', door: 0.1, top: 2.7, fit: 'homewares', lead: '#7fa39a', goods: ['bench'] }], chim: [[0.93, 2.6], [0.9, 8.4]], sc: ['#ddd2bd'] };
function eightyEight(b: Brush) {
  const { f, w, m, r } = shop(b, S88), DARK = '#37423f', PANEL = '#4b5254';
  for (const [x0, x1] of [[0.045 * w, 0.46 * w], [0.523 * w, 0.939 * w]]) { m.box(f, x0 - 0.12, 2.73, 0, x1 + 0.12, 3, 0.05, DARK, M.RENDER, 'b'); for (const x of [x0 - 0.12, x1]) m.box(f, x, -0.4, 0, x + 0.12, 2.73, 0.05, DARK, M.RENDER, 'bdt'); }
  bays(m, f, 0.3, w - 0.3, 3.55, 'ffff', { trim: DRESSED, door: DARK, dark: '#565b5e' });
  balcony(m, f, [[0, 0], [w, 0]], { d: 2.85, y: 3.55, iron: DARK, edge: '#37423f', fascia: 0.55, rail: M.PALING, railc: PANEL, high: 0.98, foot: -0.6, timber: true, every: 3.65, roof: { c: '#c3c9c9', kind: M.IRON, y: 6.7, drop: 0.55, over: 0.2 } });
  // Along the lane: a rendered base, dressed stone over it, small high windows and a green downpipe
  m.box(r, 0, -2.4, 0, 9.8, 2.35, 0.05, '#ded3be', M.RENDER, 'bd'); m.box(r, 0, 2.35, 0, 9.8, 2.5, 0.09, DRESSED, M.RENDER, 'b');
  for (const x of [2.3, 5, 7.9]) sash(m, r, x, 4.35, 0.8, 1.55, 0, '#e9dfc8', { panes: 2, sill: DRESSED });
  sash(m, r, 6.4, 0.95, 0.8, 1.2, 0.05, '#e9dfc8', { panes: 2 });
  for (const x of [0.55, 6.9]) m.rod(r.at(x, -0.4, 0.12), r.at(x, 6.7, 0.12), 0.055, 0.055, '#4d7d62', 5);
}

/** 92 and 94: a dark two-storey verandah over the footpath in front of white walls. */
const PAIR: Shop = { at: '92–94 Darling Street', p: [[547.2, -80.6], [536.9, -78.7], [538.3, -70.6], [548.7, -72.5]], h: 6.2, wc: '#ebe7dc', roof: 'hip', rc: '#7e8d99', pitch: 0.5, fronts: [], chim: [[0.02, 4], [0.98, 4]] };
function pair(b: Brush) {
  const { f, w, m } = shop(b, PAIR), D = '#54585c', half = w / 2;
  for (const x0 of [0, half]) {
    bays(m, f, x0 + 0.15, x0 + half - 0.15, 0, x0 ? 'Wd' : 'dW', { trim: '#f4f1e8', door: '#4c5a62' }); bays(m, f, x0 + 0.15, x0 + half - 0.15, 3.25, 'ff', { trim: '#f4f1e8', door: D, dark: '#5d6468' });
    // barrel-roofed dormers
    const o = f.at(x0 + half / 2, 0, -1.4), g = new Frame(o[0], o[1], o[2], f.ux, f.uz); arched(m, g, 0, 6.6, 1.15, 1.35, 0.02, '#e9e6dc', { rise: 0.4, bars: 2 });
    for (let k = 0; k < 6; k++) { const q = (i: number): P2 => { const t = Math.PI * (i / 6); return [Math.cos(t) * 0.78, 7.35 + Math.sin(t) * 0.72]; }, [u, v] = q(k), [s, t] = q(k + 1); m.poly([g.at(u, v, 0.15), g.at(u, v, -2), g.at(s, t, -2), g.at(s, t, 0.15)], '#93a1ab', M.IRON); }
    for (const s of [-1, 1]) m.box(g, s * 0.76 - 0.03, 6.2, -2, s * 0.76 + 0.03, 7.38, 0.05, '#93a1ab', M.IRON);
  }
  m.box(f, half - 0.11, -0.6, 0, half + 0.11, 6, 1.7, '#ebe7dc', M.RENDER, 'bd');
  balcony(m, f, [[0, 0], [w, 0]], { d: 1.75, y: 3.25, iron: D, rail: M.BARS, railc: '#e3e1d9', edge: D, fascia: 0.36, foot: -0.6, every: 2.6, lace: true, roof: { c: '#6b747b', kind: M.IRON, y: 6.15, drop: 0.5, over: 0.2 } });
}

// ── Duke Street corner: 81, 79 and 77 ───────────────────────────────────────
const NIGHT = '#3b3d43';
const S81: Shop = {
  at: '81 Darling Street', p: [[591.9, -106.4], [597.8, -107.5], [595, -121.2], [587.2, -119.6], [584.8, -116.8]], h: 6.5, wc: '#e6e4e0', trim: '#d6d5d3', rc: '#efece4', up: { code: 'ww', trim: '#4a4c52', high: 1.7 }, par: { h: 0.55 },
  tile: NIGHT, fronts: [{ from: 0.05, to: 0.95, c: '#33353b', door: 0.2, fit: 'office', stall: '#3f4249', goods: ['board'] }], left: ['.wdw', 'w.ww', 0.4, 11.6], awn: { d: 2.05, y: 3, deep: 0.62, c: '#75787c', edge: '#4b4e55', left: 5.4, text: 'Chiropractor', bg: '#4b4e55', fg: '#f1efe6' },
};
const S79: Shop = {
  at: '79 Darling Street', p: [[597.9, -107.6], [602.6, -108.4], [600.6, -121.4], [596.2, -120.6]], h: 6.1, wc: '#b9b2bd', trim: '#e4e3e0', rc: '#9fb8cc', rk: 'iron', up: { code: 'ww', trim: '#4a4c52', high: 1.7 }, par: { h: 0.4 },
  tile: NIGHT, fronts: [{ from: 0.06, to: 0.94, c: '#2b2c31', door: 0.8, form: 'recess', fit: 'hair', goods: ['mat'] }], awn: { d: 2.05, y: 3, deep: 0.62, c: '#4b4e55', edge: '#2b2c31', text: 'Cappello', bg: '#2b2c31', fg: '#f1efe6' },
};
function* corner(b: Brush) {
  { // round badges on the chiropractor's glass
    const { f, w, m } = shop(b, S81); for (const t of [0.5, 0.78]) { plate(m, f, arc(t * w, 1.75, 0.34, 0.34, 0, 345, 15), 0.1, 0.115, '#f1efe6'); plate(m, f, arc(t * w, 1.75, 0.25, 0.25, 0, 345, 15), 0.115, 0.128, '#7f93a3'); }
  }
  yield; const { f, w, m } = shop(b, S79);
  for (let k = 0; k < 4; k++) m.box(f, 0.3, 2.66 + k * 0.085, 0.06, w - 0.3, 2.72 + k * 0.085, 0.12, '#3a3c42', M.PLAIN, 'b');
  for (const [x, z] of [[593.8, -106.2], [596.4, -106.6]] as P2[]) { cafeTable(m, x, z - 0.1, { top: '#8c6a4c', stools: [0.4, 3.4], tone: '#4d4b4c' }); b.discs.push([x, z, 0.4]); }
  const p = f.at(w - 0.3, 0, 0.5); pot(b, p[0], ground(p[0], p[2]), p[2], 0.26, ['#6c8a55', '#7f9c5c'], '#53555b'); yield;
}
/** What’s left of the verandah of 77 in rust and oxide red. */
function rust(b: Brush) {
  const f = Frame.wall(602.9, -110, 611.7, -111.6, ground(607.4, -109.6) + 0.2), m = b.chunks.at(607, -110);
  for (let k = 0; k < 6; k++) { const x = 0.4 + k * 1.42; m.poly([f.at(x, 3.24 + 0.1, -0.5), f.at(x + 0.8, 3.24 + 0.1, -0.5), f.at(x + 0.9, 4.35, -2.4), f.at(x + 0.1, 4.35, -2.4)], ['#b9744a', '#c98a5c', '#a8623f'][k % 3], M.IRON); }
  m.box(f, 0.1, -0.5, 1.3, 3.2, 0.55, 1.45, '#96574a', M.BRICK, 'd'); m.box(f, 5.2, -0.5, 1.3, 8.7, 0.55, 1.45, '#96574a', M.BRICK, 'd');
}

export const VILLAGE: Part = {
  plans: [PUB, S90, S88, PAIR, S81, S79].map(plan),
  // Everything here stands right on the footpath
  open: [
    [[594, -90], [594.4, -97], [614.4, -100.4], [621, -64], [617, -64], [612, -92]],
    [[536, -78.4], [536, -84], [570.6, -90.4], [570, -86.2], [559, -84.4], [565, -58], [558.4, -58], [552.8, -83]],
    [[591, -103.6], [613, -108], [612.4, -111.4], [592.4, -107], [580.6, -127.4], [577.4, -125.6]],
  ],
  houses: [
    { f: [602.9, -110, 611.7, -111.6], d: 7.6, s: 1, roof: 'gable', rc: '#c08a63', rk: 'iron', wall: 'brick', wc: '#a0604c', trim: '#7e453a', door: '#4c3a34', at: '77 Darling Street', ver: { d: 1.4, c: '#a85d48', flat: true }, dn: 'wdw', chim: [[0.96, 0.6]], blank: true },
    { f: [604.3, -118.75, 612.5, -120.25], d: 10.6, s: 1, roof: 'skillion', rc: '#c3c4be', rk: 'iron', wall: 'render', wc: '#ddd5c6', plain: true },
    { f: [579.7, -127.6, 584.4, -119.8], d: 8, s: 1, roof: 'gable', rc: '#b4bcc0', rk: 'iron', wall: 'render', wc: '#d9d3c6', plain: true, dn: 'wrw' },
    // Behind 88, 90 and the pair, lower and later
    { f: [571.6, -76.4, 560.9, -74.4], d: 11, s: 5.2, roof: 'skillion', rc: '#d5dadb', rk: 'iron', wall: 'stone', wc: '#cfb48c', plain: true },
    { f: [555.7, -71.4, 549.9, -70.3], d: 5, s: 1, roof: 'skillion', rc: '#8d8378', rk: 'iron', wall: 'render', wc: '#d5c9b2', plain: true },
    { f: [548.6, -72.3, 538.4, -70.4], d: 7, s: 1, roof: 'skillion', rc: '#8fa0ab', rk: 'iron', wall: 'render', wc: '#e3ded2', plain: true },
    // 86: a wide house well back, almost lost behind its trees
    { f: [594.4, -80.6, 583.8, -78.7], d: 17, s: 2, roof: 'hipF', rc: '#5d5a5d', rk: 'slate', wall: 'brick', wc: '#b98a6c', trim: '#ece5d6', door: '#4c5550', at: '86 Darling Street', ver: { d: 1.8, c: '#cfd0ca', bal: true, iron: '#ece5d6' }, dn: 'WdW', up: 'fff', chim: [[0.2, 0.4], [0.8, 0.6]] },
    { f: [583.6, -78.6, 572.9, -76.7], d: 17, s: 2, roof: 'hipF', rc: '#5d5a5d', rk: 'slate', wall: 'brick', wc: '#b98a6c', trim: '#ece5d6', door: '#4c5550', ver: { d: 1.8, c: '#cfd0ca', bal: true, iron: '#ece5d6' }, dn: 'WdW', up: 'fff', chim: [[0.2, 0.6]] },
    // Datchett Street, running down to the water
    { f: [569.4, -61.6, 571, -54.4], d: 7, s: 1, roof: 'gable', rc: '#7d7470', rk: 'iron', wall: 'board', wc: '#c9c3b4', at: '4 Datchett Street', plain: true },
    { f: [568.4, -51.4, 570.3, -42.6], d: 8.6, s: 1, roof: 'hip', rc: '#8a6a58', rk: 'tile', wall: 'brick', wc: '#a3705a', at: '4A Datchett Street', n: 3 },
    { f: [561.2, -46, 559.6, -54.2], d: 9.4, s: 1, roof: 'gable', rc: '#7f909d', rk: 'iron', wall: 'board', wc: '#d5d3c6', at: '3 Datchett Street', n: 3 },
    { f: [565, -32.4, 563.4, -39.6], d: 10.4, s: 2, roof: 'gable', rc: '#cfc3a4', rk: 'iron', wall: 'board', wc: '#e2dac6', at: '5 Datchett Street', n: 2 },
    // Duke Street
    { f: [574.7, -136.4, 580.5, -128.6], d: 12.4, s: 2, roof: 'hip', rc: '#4f7f6d', rk: 'iron', wall: 'render', wc: '#e6dcc6', at: '1–3 Duke Street', n: 4 },
    ...([[569.2, -142.8, 571.9, -138.6, '5', '#e2d3bb', '#b9c1c5'], [566.5, -147.1, 569.2, -142.8, '7', '#d9dbd6', '#c4cbcc'], [563.8, -151.4, 566.5, -147.1, '9', '#e6c9ad', '#e6e4dc'], [561.2, -155.6, 563.8, -151.4, '11', '#cfd8d8', '#aab5ba']] as const).map(([ax, az, bx, bz, no, wc, rc]) => (
      { f: [ax, az, bx, bz] as [number, number, number, number], d: no === '7' || no === '11' ? 11.8 : 12, s: 2, roof: 'gable' as const, rc, rk: 'iron' as const, wall: 'render' as const, wc, trim: '#f3eee2', door: '#4b5a5c', at: `${no} Duke Street`, ver: { d: 1.4, c: '#9aa6aa', bal: true, lace: true, iron: '#5a6165' }, par: 0.6, dn: 'dw', up: 'ff', dark: '#566065' })),
    { f: [559.6, -145, 553.8, -154.2], d: 8.6, s: 1, roof: 'gable', rc: '#b98d70', rk: 'iron', wall: 'board', wc: '#d3cbb9', at: '2 Duke Street', n: 3 },
  ],
  marks: [mark(PUB), mark(S90), mark(S88), mark(PAIR), mark(S81), mark(S79)],
  *build(b) {
    yield* hotel(b); yield; ninety(b); yield; eightyEight(b); yield; pair(b); yield; yield* corner(b); rust(b);
  },
};
