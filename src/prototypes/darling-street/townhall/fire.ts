import { arched, glass, plate, sash } from '../kit';
import { ground } from '../land';
import { mixHex } from '../mesher';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { arc, dentils, lid, long, rise, shell, wall } from './south-kit';

const BUTTER = '#ffe49a', PALE = '#fff1cb', TAN = '#d6b878', RED = '#94504a', ENGINE = '#8b3338', INK = '#4a3f3a', BROWN = '#5a4238';

/** 389–391, Balmain Fire Station: put up by the Metropolitan Fire Brigades in 1894. */
function station({ chunks, signs, solids }: Brush) {
  const A: P2 = [-834.9, -264.55], B: P2 = [-823.9, -260.35], C: P2 = [-819.8, -273.5], D: P2 = [-830.9, -277.4], E: P2 = [-818, -279.3], F: P2 = [-829.1, -283], W = long(A, B);
  const m = chunks.at(-827, -268), y = ground(-829.6, -261.8) + 0.06, f = wall(A, B, y), TOP = 9.75, PAR = 10.75;
  shell(m, [A, B, C, D], y, 10.1, RED, M.BRICK); shell(m, [D, C, E, F], y, 6.6, mixHex(RED, '#c9a184', 0.3), M.BRICK);
  lid(m, [A, B, C, D], y + 9.7, '#d6d4cc', M.IRON); lid(m, [D, C, E, F], y + 6.6, '#dccaa8', M.IRON);
  for (const [p, q, h] of [[D, A, 10.1], [B, C, 10.1], [C, D, 10.1], [C, E, 6.6], [F, D, 6.6]] as [P2, P2, number][]) m.box(wall(p, q, y), 0, h, -0.28, long(p, q), h + 0.12, 0.05, '#c9c3b6', M.PLAIN);
  m.box(f, 0, -3, 0, W, TOP, 0.05, BUTTER, M.RENDER, 'bt'); m.box(f, -0.03, -3, 0, W + 0.03, 0.55, 0.12, TAN, M.RENDER, 'bd');
  // Quoins, string courses, and the cornice on its row of little brackets.
  for (let q = 0.65, k = 0; q < 8.6; q += 0.4, k++) for (const r of [0, 1]) { const w = k % 2 ? 0.42 : 0.68; if (q > 4.7 && q < 5.4) continue; m.box(f, r ? W - w : 0, q, 0.05, r ? W : w, q + 0.35, 0.12, PALE, M.RENDER, 'b'); }
  m.box(f, -0.05, 4.95, 0, W + 0.05, 5.12, 0.22, PALE, M.PLAIN, 'b'); m.box(f, -0.05, 5.12, 0, W + 0.05, 5.26, 0.14, TAN, M.PLAIN, 'b'); m.box(f, 0.7, 5.78, 0, W - 0.7, 5.9, 0.12, TAN, M.PLAIN, 'b');
  m.box(f, -0.04, 8.68, 0, W + 0.04, 8.82, 0.16, PALE, M.PLAIN, 'b'); m.box(f, -0.04, 9.42, 0, W + 0.04, 9.54, 0.16, PALE, M.PLAIN, 'b');
  signs.add(f, W / 2, 8.85, 0.07, W - 0.7, 0.55, 'BALMAIN FIRE STATION', BUTTER, INK);
  dentils(m, f, 0, W, 9.54, 0.26, 0.24, TAN, 0.34, 0.05); m.box(f, -0.14, 9.8, -0.3, W + 0.14, 10.0, 0.42, PALE, M.PLAIN);
  m.box(f, 0, 10.0, -0.28, W, PAR, 0.04, BUTTER, M.RENDER, 'd'); m.box(f, -0.06, PAR, -0.34, W + 0.06, PAR + 0.13, 0.12, PALE, M.PLAIN); dentils(m, f, 0.1, W - 0.1, PAR - 0.17, 0.17, 0.1, TAN, 0.34, 0.04);
  { // The crest: a square shoulder, an arch, and the date.
    const x = W / 2, H = 1.85, q = 10.0;
    plate(m, f, [[x - H, q], [x + H, q], [x + H, 11.1], [x - H, 11.1]], -0.3, 0.14, BUTTER, M.RENDER); plate(m, f, [[x, 11.1], ...arc(x, 11.1, 1.62, 1.35, 0, 180, 12)], -0.3, 0.14, BUTTER, M.RENDER);
    m.box(f, x - H - 0.1, 11.03, -0.34, x - 1.5, 11.18, 0.22, PALE, M.PLAIN); m.box(f, x + 1.5, 11.03, -0.34, x + H + 0.1, 11.18, 0.22, PALE, M.PLAIN);
    const a = arc(x, 11.1, 1.78, 1.5, 0, 180, 12), b = arc(x, 11.1, 1.58, 1.3, 0, 180, 12); for (let i = 0; i < 12; i++) plate(m, f, [b[i], a[i], a[i + 1], b[i + 1]], -0.34, 0.24, PALE);
    signs.add(f, x, 11.42, 0.16, 1.7, 0.5, 'M.F.B.', BUTTER, INK); signs.add(f, x, 10.93, 0.16, 2.3, 0.42, 'ERECTED', BUTTER, INK); signs.add(f, x, 10.4, 0.16, 1.9, 0.46, '1894.', BUTTER, INK);
  }
  // Upstairs, three pairs of round-shouldered windows under linked hoods.
  for (const x of [2.55, W / 2, W - 2.55]) {
    m.box(f, x - 1.28, 5.9, 0.05, x + 1.28, 8.0, 0.09, PALE, M.RENDER, 'bd');
    for (const s of [-0.58, 0.58]) {
      arched(m, f, x + s, 6.05, 0.82, 1.95, 0.08, BROWN, { rise: 0.24, sill: PALE, edge: 0.08 }); m.box(f, x + s - 0.41, 6.95, 0.14, x + s + 0.41, 7.02, 0.18, BROWN, M.PLAIN, 'b');
      const a = arc(x + s, 7.76, 0.66, 0.44, 0, 180, 8), b = arc(x + s, 7.76, 0.5, 0.3, 0, 180, 8); for (let i = 0; i < 8; i++) plate(m, f, [b[i], a[i], a[i + 1], b[i + 1]], 0.05, 0.22, TAN);
      m.box(f, x + s - 0.09, 8.08, 0.05, x + s + 0.09, 8.42, 0.28, PALE, M.PLAIN, 'b');
    }
    for (const s of [-1.24, 0, 1.24]) m.box(f, x + s - 0.13, 7.55, 0.05, x + s + 0.13, 7.78, 0.24, TAN, M.PLAIN, 'b');
  }
  // The street floor: a window, the engine bay, a window, the door, a window.
  const eyebrow = (x: number, w: number, yy: number, r: number) => { const a = arc(x, yy, w / 2 + 0.3, r + 0.2, 0, 180, 9), b = arc(x, yy, w / 2 + 0.1, r, 0, 180, 9); for (let i = 0; i < 9; i++) plate(m, f, [b[i], a[i], a[i + 1], b[i + 1]], 0.05, 0.2, TAN); for (const s of [-1, 1]) m.box(f, x + s * (w / 2 + 0.2) - 0.14, yy - 0.2, 0.05, x + s * (w / 2 + 0.2) + 0.14, yy + 0.02, 0.25, TAN, M.PLAIN, 'b'); };
  for (const x of [1.45, 7.05, 10.25]) { arched(m, f, x, 1.25, 1.08, 2.7, 0.06, BROWN, { rise: 0.3, sill: PALE, edge: 0.1 }); m.box(f, x - 0.54, 2.45, 0.12, x + 0.54, 2.53, 0.17, BROWN, M.PLAIN, 'b'); eyebrow(x, 1.08, 3.66, 0.4); for (const s of [-0.5, 0.5]) m.box(f, x + s - 0.08, 0.86, 0.05, x + s + 0.08, 1.13, 0.2, TAN, M.PLAIN, 'b'); }
  { // engine bay: folding doors with a row of small panes and a red cross-braced foot
    const x = 4.2, w = 3.3;
    arched(m, f, x, -0.1, w, 4.1, 0.06, ENGINE, { rise: 0.55, edge: 0.14, kind: M.SHOP }); eyebrow(x, w, 3.45, 0.62);
    m.box(f, x - w / 2, -0.4, 0.12, x + w / 2, 3.3, 0.18, ENGINE, M.PLAIN, 'bd');
    for (let i = 0; i < 4; i++) { const a = x - w / 2 + (w * i) / 4; m.box(f, a + 0.76, -0.2, 0.17, a + 0.83, 3.3, 0.215, mixHex(ENGINE, '#2a1518', 0.4), M.PLAIN, 'btd'); for (const [p, q] of [[0.1, 1.05], [1.15, 2.05]]) m.box(f, a + 0.1, p, 0.17, a + 0.7, q, 0.2, mixHex(ENGINE, '#ffffff', 0.08), M.PLAIN, 'btd'); for (const e of [0, 1]) glass(m, f, a + 0.1 + e * 0.32, 2.2, a + 0.38 + e * 0.32, 3.1, 0.19); }
  }
  { // the front door, in the same red
    const x = 8.65, q = Math.max(-0.1, rise(f, x));
    arched(m, f, x, q, 1.05, 3.95 - q, 0.06, BROWN, { rise: 0.3, edge: 0.12 }); eyebrow(x, 1.05, 3.66, 0.4); m.box(f, x - 0.5, q, 0.12, x + 0.5, 2.75, 0.17, ENGINE, M.PLAIN, 'bd');
    for (const e of [-0.24, 0.24]) for (const [a, b] of [[0.3, 1.1], [1.35, 2.5]]) m.box(f, x + e - 0.17, a, 0.16, x + e + 0.17, b, 0.19, mixHex(ENGINE, '#2a1518', 0.35), M.PLAIN, 'btd');
    m.box(f, x - 0.7, q - 0.4, 0, x + 0.7, q + 0.06, 0.4, '#c9bfa8', M.STONE, 'bd');
  }
  m.box(f, 7.72, 1.5, 0.05, 8.0, 1.9, 0.2, '#c23a37', M.PLAIN, 'b'); // the alarm by the door
  signs.add(f, 7.6, 4.25, 0.1, 1.5, 0.36, 'FIRE + RESCUE', '#f3eee0', '#a8322f');
  // Flanks: a few windows on the lane, and a wall that has nothing to say to the garden next door.
  const lane = wall(B, C, y), rearLane = wall(C, E, y);
  for (const x of [3.2, 7.2, 11.2]) { sash(m, lane, x, 6, 0.85, 1.7, 0, BROWN, { sill: '#c9a890' }); if (x > 4) sash(m, lane, x, 1.5, 0.85, 1.6, 0, BROWN, { sill: '#c9a890' }); }
  m.box(rearLane, 1.6, -0.5, 0, 2.6, 2.1, 0.06, ENGINE, M.PLAIN, 'bd'); m.rod(lane.at(0.35, -1, 0.1), lane.at(0.35, 9.6, 0.1), 0.05, 0.05, '#c9b28a', 6);
  m.rod(f.at(W / 2, 11.9, -0.1), f.at(W / 2, 15.2, -0.1), 0.035, 0.02, '#eceae2', 5);
  solids.push({ p: [A, B, C, D], top: y + 10.7 }, { p: [D, C, E, F], top: y + 6.6 });
}

export const FIRE: Part = {
  houses: [{ f: [-817, -285.6, -816, -282.4], d: 5.2, s: 1, roof: 'flat', rc: '#e6e4dc', rk: 'flat', wall: 'render', wc: '#dcd6c6', plain: true }],
  patches: [{ k: 'pave', p: [[-829.4, -283.4], [-817.6, -279.6], [-811, -301], [-823.6, -304.6]] }],
  cars: [[-817.7, -294, 100, '#4a4e55', 'wagon']],
  // The lane beside it runs open from the street to the yard.
  open: [[[-835.6, -268], [-837, -262], [-820, -256.6], [-806, -303.6], [-822.6, -304], [-828.6, -284]]],
  build(b) { station(b); },
  marks: [{ x: -829.4, z: -262.4, at: 'Balmain Fire Station' }],
};
