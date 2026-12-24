import { arched, bays, gable, hipOver, railing, sash } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { block, hedge, spill, wheelieBin } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { bar, lid, lights, long, louvre, pipes, shell, wall } from './bits';

const WHITE = '#eeece4', DARK = '#4c5055', TIMBER = '#915a4c';
const low = (f: Frame, x: number, z = 0.6) => { const p = f.at(x, 0, z); return ground(p[0], p[2]); };

/** 19–23 St Andrew Street and 14–18 Cooper Street: six townhouses on a planted deck over their garages, with boxy windows raked out of the roof. */
function* row(b: Brush) {
  const A: P2 = [214.9, -141.5], B: P2 = [183.7, -145.8], f = wall(A, B), L = long(A, B), w = L / 6, y = -15.35, up = y + 2.95, eave = y + 5.75;
  const at = (x: number) => { const p = f.at(x, 0, -4); return b.chunks.at(p[0], p[2]); }, tones = ['#e6d3b4', '#c9ccc9', '#eae8e0', '#c4d3c9', '#e2d5c0', '#b9bfc2'];
  const plan = [f.at(0, 0, 0), f.at(L, 0, 0), f.at(L, 0, -14.2), f.at(0, 0, -14.2)].map((v): P2 => [v[0], v[2]]);
  for (let i = 0; i < 6; i++) {
    const x0 = w * i, x1 = x0 + w, x = x0 + w / 2, m = at(x), c = tones[i], g = low(f, x);
    // Garages in shadow, then the edge of the deck
    m.box(f, x0, g - 1, -1.35, x1, y - 0.5, -1.3, '#8d9699', M.RENDER, 'btdlr');
    louvre(m, f, x0 + 0.5, x0 + 3, g + 0.25, y - 0.85, '#6d7476', -1.3); m.box(f, x0 + 3.5, g - 0.2, -1.3, x0 + 4.5, g + 2.05, -1.24, '#59666a', M.PLAIN, 'bd');
    m.box(f, x0, y - 0.62, -1.5, x1, y + 0.32, 0.02, '#c1ccc8', M.RENDER, 'tlr'); m.box(f, x0, y + 0.05, 0.02, x1, y + 0.13, 0.05, '#8f9d9b', M.PLAIN, 'btdlr'); m.box(f, x0, y - 0.28, 0.02, x1, y - 0.18, 0.05, '#8f9d9b', M.PLAIN, 'btdlr');
    m.poly([f.at(x0, y, 0), f.at(x1, y, 0), f.at(x1, y, -2.7), f.at(x0, y, -2.7)], '#cdbfa8', M.RENDER);
    for (let k = 0; k < 6; k++) { const p = f.at(x0 + (w * (k + 0.5)) / 6, y + 0.42, -0.36); b.leaves.clump(p, [0.55, 0.36, 0.34], 17, 0.34, [[146, 172, 96], [118, 148, 84], [178, 190, 116]], b.rand, 0.6); }
    // Glass and doors behind piers, a timber balcony above
    m.box(f, x0, y, -2.65, x1, eave, -2.6, c, M.RENDER, 'btdlr');
    lights(m, f, x0 + 1.9, y + 0.05, 2.9, 2.25, 3, DARK, -2.6); m.box(f, x1 - 1.55, y, -2.6, x1 - 0.65, y + 2.15, -2.53, i % 3 === 1 ? '#8d3b41' : '#5d6a6c', M.PLAIN, 'bd');
    lights(m, f, x0 + 2.1, up + 0.05, 3.1, 2.2, 3, DARK, -2.6);
    m.box(f, x0 + 0.2, up - 0.3, -2.6, x1 - 0.2, up + 0.04, -0.95, mixHex(c, '#8f8b84', 0.25), M.RENDER, 'b');
    m.box(f, x0 + 0.4, up + 0.04, -1.02, x1 - 0.4, up + 0.95, -0.96, TIMBER, M.BOARD, 'dl');
    m.box(f, x1 - 1.6, up + 0.04, -2.55, x1 - 1.2, eave, -1, mixHex(TIMBER, '#4a3a36', 0.2), M.BOARD, 'bd');
    m.box(f, x0, y, -2.6, x0 + 0.4, eave, -0.75, c, M.RENDER, i ? 'bd' : 'bdl'); m.box(f, x1 - 0.12, y, -2.6, x1, eave, -0.75, c, M.RENDER, i < 5 ? 'bd' : 'bdr');
    m.box(f, x0 + 0.4, y, -1.15, x0 + 0.8, eave, -0.8, i % 2 ? '#6d5a52' : c, M.RENDER, 'd');
    // Raked box windows, one to the front and one behind
    for (const [z, back] of [[-3.4, -6], [-9.4, -12]]) {
      const d = x + (back < -10 ? 0.9 : 0), r = eave + 0.2 + (back < -10 ? 1.1 : 0.6);
      m.poly([f.at(d - 0.85, r, z), f.at(d + 0.85, r, z), f.at(d + 0.85, r + 1.5, z + 0.35), f.at(d - 0.85, r + 1.5, z + 0.35)], '#e7e5dc', M.PLAIN); lights(m, f, d, r + 0.5, 1.35, 0.85, 2, DARK, z + 0.27);
      m.poly([f.at(d + 0.85, r, z), f.at(d + 0.85, r, back), f.at(d + 0.85, r + 0.9, back), f.at(d + 0.85, r + 1.5, z + 0.35)], '#dcdad0', M.RENDER); m.poly([f.at(d - 0.85, r, back), f.at(d - 0.85, r, z), f.at(d - 0.85, r + 1.5, z + 0.35), f.at(d - 0.85, r + 0.9, back)], '#dcdad0', M.RENDER);
      m.poly([f.at(d - 1, r + 1.52, z + 0.6), f.at(d + 1, r + 1.52, z + 0.6), f.at(d + 1, r + 0.85, back), f.at(d - 1, r + 0.85, back)], '#8d9b9d', M.IRON);
    }
    if (i % 2) yield;
  }
  const m = at(L / 2), q = f.at(0, 0, -1.5), g = new Frame(q[0], 0, q[2], f.ux, f.uz);
  gable(m, g, L, 12.7, eave, 0.26, { c: '#8d9b9d', kind: M.IRON, trim: '#5b5f62', wall: '#dcd6c8', wallKind: M.RENDER, over: 0.9, side: 0.15 });
  for (const [a, e] of [[plan[1], plan[2]], [plan[2], plan[3]], [plan[3], plan[0]]]) { const h = wall(a, e), n = long(a, e); m.box(h, 0, -21, -0.02, n, eave, 0, '#dcd6c8', M.RENDER, 'btdlr'); if (a === plan[2]) for (let k = 0; k < 12; k++) lights(m, h, (n * (k + 0.5)) / 12, k % 2 ? y + 0.6 : up + 0.7, 1.3, 1.5, 2, DARK); }
  const end = wall(plan[3], plan[0]); for (const [x, v] of [[4, y + 0.8], [8.5, y + 0.8], [4, up + 0.7], [10, up + 0.7]]) lights(m, end, x, v, 1.2, 1.4, 2, DARK);
  b.solids.push({ p: plan, top: eave });
}

/** 12 Cooper Street: charcoal, with a black garage door on the street and a dark timber balcony over it. */
function twelve(b: Brush) {
  const A: P2 = [211.6, -101.9], B: P2 = [212.1, -107.2], f = wall(A, B), L = long(A, B), m = b.chunks.at(...A), y = low(f, 3, 0.4), c = '#5d6067', deep = '#45484e';
  const plan = (z0: number, z1: number, n = L): P2[] => [f.at(0, 0, z0), f.at(n, 0, z0), f.at(n, 0, z1), f.at(0, 0, z1)].map((v): P2 => [v[0], v[2]]);
  shell(m, plan(0, -4.6), y - 1.5, y + 3.6, c); lid(m, plan(0, -4.6), y + 3, '#a08d7c', M.BOARD);
  louvre(m, f, 0.7, 4.1, y - 0.1, y + 2.6, '#4a4d52'); m.box(f, 0.5, y + 2.6, 0, 4.3, y + 2.95, 0.1, '#777a80', M.PLAIN, 'b'); m.box(f, 4.35, y + 0.9, 0, 5.05, y + 1.25, 0.05, '#efe9d8', M.PLAIN, 'b'); b.signs.add(f, 4.7, y + 0.93, 0.06, 0.6, 0.28, '12', '#efe9d8', '#4b4d52', true);
  m.box(f, 0.1, y + 3.4, -0.1, L - 0.1, y + 4.4, 0.03, TIMBER, M.BOARD, 'd');
  shell(m, plan(-4.6, -21), y - 2, y + 6.4, deep); const h = new Frame(...f.at(0, 0, -4.6), f.ux, f.uz);
  lights(m, h, 1.7, y + 3.15, 2.7, 2.5, 3, '#7a4a42'); lights(m, h, 4.1, y + 3.15, 1.6, 2.5, 2, '#7a4a42');
  m.poly([f.at(-0.2, y + 6.3, -3), f.at(L + 0.2, y + 6.3, -3), f.at(L + 0.2, y + 7.3, -21.2), f.at(-0.2, y + 7.3, -21.2)], '#c6cac9', M.IRON); m.box(f, -0.2, y + 6.14, -3.1, L + 0.2, y + 6.34, -2.95, TIMBER, M.PLAIN);
  for (const x of [0.2, 1.9, 3.6, L - 0.2]) m.rod(f.at(x, y + 4.4, -0.2), f.at(x, y + 6.2, -3), 0.05, 0.05, TIMBER, 4);
  // The lower north wing and its shaded wall
  const N = wall([212.1, -107.2], [191.2, -109.4]); for (let x = 5.6; x < 20; x += 3.2) lights(m, N, x, y + 3.4, 1.4, 1.5, 2, '#80858c');
  for (let k = 0; k < 6; k++) b.leaves.clump(N.at(0.8 + k * 0.8, y + 0.4 + (k % 3) * 0.3, 0.6), [0.7, 0.6 + (k % 3) * 0.25, 0.5], 24, 0.42, [[126, 156, 84], [152, 176, 100], [98, 128, 74]], b.rand, 0.6);
  b.solids.push({ p: plan(0, -21), top: y + 6 });
}

/** 8 Cooper Street: a white box open at the top, a long balcony between its walls and a wide panelled garage door beneath. */
function eight(b: Brush) {
  const A: P2 = [210.2, -89.2], B: P2 = [210.9, -95.2], f = wall(A, B), L = long(A, B), m = b.chunks.at(...A), y = low(f, 3, 0.4), t = y + 7;
  const plan = [f.at(0, 0, 0), f.at(L, 0, 0), f.at(L, 0, -19), f.at(0, 0, -19)].map((v): P2 => [v[0], v[2]]);
  shell(m, [plan[1], plan[2], plan[3], plan[0]].slice(0, 4), y - 1.5, y + 3.2, WHITE);
  m.box(f, 0.5, y - 0.2, 0, L - 0.5, y + 2.5, 0.05, '#d9dbd9', M.BOARD, 'bd'); for (const q of [0.65, 1.25, 1.85]) m.box(f, 0.5, y + q, 0.05, L - 0.5, y + q + 0.04, 0.07, '#b9bcbb', M.PLAIN, 'blr');
  m.box(f, 0, y + 2.75, -0.2, L, y + 3.25, 0.16, WHITE, M.RENDER);
  for (const x of [0, L - 0.4]) m.box(f, x, y + 3.2, -19, x + 0.4, t, 0.06, WHITE, M.RENDER);
  m.box(f, 0.4, y + 3.2, -2.5, L - 0.4, t, -2.4, '#dfdbcf', M.RENDER, 'btdlr'); lights(m, f, L / 2, y + 3.3, L - 1.6, 2.4, 5, '#8f9796', -2.4); lights(m, f, L / 2, y + 5.9, L - 1.6, 0.7, 5, '#8f9796', -2.4);
  m.poly([f.at(0.4, y + 3.26, -0.1), f.at(L - 0.4, y + 3.26, -0.1), f.at(L - 0.4, y + 3.26, -2.4), f.at(0.4, y + 3.26, -2.4)], '#cdbfa8', M.RENDER);
  pipes(m, f.at(0.4, y + 3.26, 0), f.at(L - 0.4, y + 3.26, 0), 1.05, '#9ea5a5', 5);
  m.poly([f.at(-0.3, t, 0.5), f.at(L + 0.3, t, 0.5), f.at(L + 0.3, t + 0.5, -19.2), f.at(-0.3, t + 0.5, -19.2)], '#dcdfde', M.IRON); m.poly([f.at(L + 0.3, t - 0.1, 0.5), f.at(-0.3, t - 0.1, 0.5), f.at(-0.3, t + 0.3, -19.2), f.at(L + 0.3, t + 0.3, -19.2)], '#e2d3c4', M.RENDER);
  m.box(f, -0.3, t - 0.12, 0.42, L + 0.3, t + 0.1, 0.55, '#a8564c', M.PLAIN); m.box(f, 0, t - 0.7, -19, L, t + 0.2, -18.9, WHITE, M.RENDER, 'btd');
  b.signs.add(f, 0.25, y + 1.7, 0.08, 0.3, 0.42, '8', WHITE, '#54585c', true);
  for (let k = 0; k < 9; k++) b.leaves.clump(f.at(L - 0.1 + (k % 2) * 0.3, y + 0.6 + k * 0.72, 0.14), [0.5, 0.6, 0.24], 24, 0.3, [[112, 140, 82], [136, 160, 98], [240, 238, 226]], b.rand, 0.5);
  b.solids.push({ p: plan, top: t });
}

/** 2 to 6 Cooper Street: three pale houses that lean their balconies out over a hedge-green wall. */
function* trio(b: Brush) {
  for (const [z, no, c] of [[-81.8, 6, '#dfe2e2'], [-75.2, 4, '#e9e8e1'], [-68.4, 2, '#d9dddd']] as [number, number, string][]) {
    const x = 206 + (z + 68.4) * -0.13, f = wall([x, z], [x + 0.75, z - 6.2]), L = 6.25, p = f.at(3, 0, 2.6), y = ground(p[0], p[2]), m = b.chunks.at(x, z);
    const plan = [f.at(0, 0, 0), f.at(L, 0, 0), f.at(L, 0, -13), f.at(0, 0, -13)].map((v): P2 => [v[0], v[2]]);
    shell(m, plan, y - 1.5, y + 8.6, c); lid(m, plan, y + 8.6, '#d6d8d4');
    m.box(f, -0.05, y + 8.5, -0.3, L + 0.05, y + 8.8, 0.9, '#c6cccd', M.PLAIN);
    for (const [q, d] of [[2.9, 2.1], [5.8, 1.5]]) {
      m.box(f, 0.25, y + q - 0.75, -0.02, L - 0.9, y + q, d, '#cfd6da', M.RENDER, 'b'); lights(m, f, 2.7, y + q + 0.05, 4, 2.35, 4, DARK);
      railing(m, f.at(0.25, y + q, d - 0.05), f.at(L - 0.9, y + q, d - 0.05), 0.95, '#6d757b', M.BARS); for (const u of [0.25, L - 0.9]) railing(m, f.at(u, y + q, 0), f.at(u, y + q, d - 0.05), 0.95, '#6d757b', M.BARS);
      for (const u of [0.45, L - 1.1]) m.box(f, u - 0.07, y + q, d - 0.4, u + 0.07, y + q + 2.7, d - 0.25, '#5e666d', M.PLAIN, 'td');
    }
    for (const u of [0.45, L - 1.1]) m.rod(f.at(u, y + 5, 2), f.at(u, y + 8.5, 0.8), 0.07, 0.07, '#5e666d', 5);
    // The wall on the street, grown over from end to end but for the gate
    const e = wall([x + 2.15, z + 0.2], [x + 2.95, z - 6.5]), W = 6.7;
    m.box(e, 0, y - 1, -0.25, 2.2, y + 2, -0.02, '#7a7360', M.RENDER, 'd'); m.box(e, 3.2, y - 1, -0.25, W, y + 2, -0.02, '#7a7360', M.RENDER, 'd'); m.box(e, 2.2, y - 0.2, -0.16, 3.2, y + 2.05, -0.1, '#9a7250', M.PALING, 'd'); m.box(e, 2.15, y + 2.05, -0.3, 3.25, y + 2.2, 0.04, '#d8d2c2', M.PLAIN);
    b.signs.add(e, 1.9, y + 1.3, 0.24, 0.3, 0.34, String(no), '#efe9d8', '#4b4d52', true);
    for (let k = 0; k < 13; k++) { const u = 0.25 + k * 0.52; if (u > 2.05 && u < 3.35) continue; for (const h of [0.5, 1.5]) b.leaves.clump(e.at(u, y + h, 0), [0.42, 0.62, 0.13], 17, 0.32, [[126, 134, 78], [104, 120, 74], [150, 142, 84]], b.rand, 0.5); }
    for (let k = 0; k < 5; k++) b.leaves.clump(e.at(0.8 + k * 1.3, y + 2.3 + (k % 2) * 0.3, -0.7), [0.8, 0.6, 0.55], 22, 0.4, [[140, 166, 88], [114, 146, 78]], b.rand, 0.6);
    b.solids.push({ p: plan, top: y + 8.6 }); bar(b, [x + 2.15, z + 0.2], [x + 2.95, z - 6.5]);
    yield;
  }
}

/** 14 Hart Street, seen across its yard: three storeys of salmon render with an eight-sided stair tower under a glass cap. */
function salmon(b: Brush) {
  const p: P2[] = [[240.4, -149], [239.4, -135], [250.6, -134.2], [251.6, -148.2]], m = b.chunks.at(240, -142), y = -18.4, top = y + 7.4, c = '#e59c84', trim = '#a4584c';
  shell(m, p, y - 1, top, c); hipOver(m, new Frame(0, 0, 0, 1, 0), p, top, 0.42, 0.5, '#6b5b56', M.TILE, trim);
  const f = wall(p[0], p[1]);
  for (const [x, w] of [[2.2, 1.1], [4.6, 1.1], [11.8, 1.3]]) for (const q of [0.8, 4.2]) sash(m, f, x, y + q, w, 1.4, 0, '#7a4a42', { sill: trim });
  for (const [x, w] of [[3.4, 3.4], [11.9, 3]]) { const o = f.at(x - w / 2, 0, 0.7), g = new Frame(o[0], o[1], o[2], f.ux, f.uz); m.box(g, 0, y + 3.4, -0.7, w, top - 0.7, 0, c, M.RENDER, 'bt'); m.poly([g.at(0, top - 0.7, 0), g.at(w, top - 0.7, 0), g.at(w / 2, top + 0.5, 0)], c, M.RENDER); for (const [a, e] of [[-0.3, w / 2], [w + 0.3, w / 2]]) m.poly(a < e ? [g.at(a, top - 0.85, 0.3), g.at(e, top + 0.55, 0.3), g.at(e, top + 0.55, -3), g.at(a, top - 0.85, -3)] : [g.at(e, top + 0.55, 0.3), g.at(a, top - 0.85, 0.3), g.at(a, top - 0.85, -3), g.at(e, top + 0.55, -3)], '#6b5b56', M.TILE); sash(m, g, w / 2, y + 4.2, 1.2, 1.4, 0, '#7a4a42', { sill: trim }); }
  const t = f.at(7.9, 0, 0.3), R = 1.7, ring = Array.from({ length: 8 }, (_, i): P2 => [t[0] + Math.cos(-i * 0.7854) * R, t[2] + Math.sin(-i * 0.7854) * R]), hi = top + 2;
  const loop = [...ring].reverse(); shell(m, loop, y - 1, hi, c); loop.forEach((a, i) => { const e = loop[(i + 1) % 8], g = wall(a, e), w = long(a, e); for (const q of [1.2, 4.4, 7.6]) lights(m, g, w / 2, y + q, 0.62, 1.05, 1, '#7a4a42'); m.box(g, -0.15, hi, -0.2, w + 0.15, hi + 0.16, 0.16, trim, M.PLAIN); m.poly([[a[0], hi + 0.16, a[1]], [e[0], hi + 0.16, e[1]], [t[0], hi + 1.4, t[2]]], '#b9d0d2', M.PLAIN); });
  // Towards Hart Street: the same salmon walls, two rows of windows and a door
  { const e = wall(p[2], p[3]), L = long(p[2], p[3]), g = b.chunks.at(...p[2]), u = Math.max(low(e, 2), low(e, L - 2)) + 0.25; for (const x of [1.6, 4.4, 9.6, 12.4]) { sash(g, e, x, u + 0.8, 1.15, 1.5, 0, '#7a4a42', { sill: trim }); if (u + 5.2 < top) sash(g, e, x, u + 3.5, 1.15, 1.4, 0, '#7a4a42', { sill: trim }); } g.box(e, 6.3, u - 0.6, 0, 7.7, u + 2.3, 0.08, trim, M.RENDER, 'bd'); g.box(e, 6.5, u, 0.08, 7.5, u + 2.12, 0.12, '#6b4640', M.BOARD, 'bd'); g.box(e, 6, u + 2.45, 0, 8, u + 2.6, 0.9, trim, M.PLAIN, 'b'); }
  const q = (x: number, z: number): P2 => { const v = f.at(x, 0, z); return [v[0], v[2]]; };
  b.solids.push({ p, top }, { p: loop, top: hi }, { p: [q(1.7, 0), q(5.1, 0), q(5.1, 0.7), q(1.7, 0.7)], top }, { p: [q(10.4, 0), q(13.4, 0), q(13.4, 0.7), q(10.4, 0.7)], top });
}

/** The street fronts of 2 to 12 Hart Street, whose backs are what Cooper Street sees: rendered walls, wide windows, a door under a hood, each standing on its own bit of garden. */
function* hart(b: Brush) {
  // The front each has on Cooper Street in the table below, how deep the house is, and what faces Hart Street
  const rows: [f: [number, number, number, number], d: number, dn: string, up: string, c: string, dark: string, hood: string][] = [
    [[236.6, -134.2, 236, -124.8], 15, 'vdv', 'vfv', '#eceae3', DARK, '#8d9598'], [[229.8, -123, 229.4, -115.6], 17.4, 'gd', 'ff', '#e6e7e2', '#5d676b', '#c4c9c9'], [[234.6, -115.4, 234.2, -106.8], 13, 'wdg', 'ww.', '#dfe0db', '#5d676b', '#9ba7ad'],
    [[235, -105.4, 234.7, -99], 11.4, 'dW', 'ff', '#eceae3', DARK, '#c4c9c9'], [[232.8, -97.9, 232.5, -88.7], 13, 'Wdw', 'www', '#efeee8', '#6d757b', '#c9ceca'], [[232.2, -87.8, 231.9, -80.6], 10, 'dv', 'ww', '#efeee8', '#6d757b', '#c9ceca'],
  ];
  for (const [[ax, az, bx, bz], d, dn, up, c, dark, porch] of rows) {
    const t = Frame.wall(ax, az, bx, bz, 0), L = long([ax, az], [bx, bz]), P = (x: number): P2 => { const p = t.at(x, 0, -d); return [p[0], p[2]]; }, l = P(L), r = P(0);
    const f0 = wall(l, r), w = L, y = Math.max(low(f0, 0.6), low(f0, w / 2), low(f0, w - 0.6)) + 0.22, f = wall(l, r, y), m = b.chunks.at(...l), o = { trim: '#f4f2ea', door: '#5d4a44', dark, sill: '#f4f2ea' };
    bays(m, f, 0.2, w - 0.2, 0, dn, { ...o, lift: (x) => (dn[Math.min(dn.length - 1, Math.floor((x / w) * dn.length))] === 'g' ? -0.18 : 0) }); bays(m, f, 0.2, w - 0.2, 2.62, up, { ...o, up: true, high: 1.5 });
    m.box(f, 0.02, 2.52, 0, w - 0.02, 2.68, 0.115, mixHex(c, '#8f8b84', 0.2), M.PLAIN, 'b');
    const at = dn.indexOf('d'), x = 0.2 + ((w - 0.4) * (at + 0.5)) / dn.length; m.box(f, x - 0.95, 2.5, 0.115, x + 0.95, 2.64, 1.15, porch, M.PLAIN, 'b'); m.box(f, x - 0.8, -0.8, 0, x + 0.8, -0.02, 0.95, '#cfc8b8', M.STONE, 'bd');
    yield;
  }
}

/** The yard behind 139 Darling Street: a rusty iron barn, stacks of logs, and a lean-to on posts. */
function yard(b: Brush) {
  const A: P2 = [220.4, -79.4], B: P2 = [220.2, -74.4], y = -15, o = wall(A, B, y), m = b.chunks.at(221, -77), rust = ['#a8705a', '#8f6656'], L = 5, D = 8.4, h = 3.5, plan = [o.at(0, 0, 0), o.at(L, 0, 0), o.at(L, 0, -D), o.at(0, 0, -D)].map((v): P2 => [v[0], v[2]]);
  shell(m, plan, y - 1, y + h, rust[0], M.IRON);
  m.poly([o.at(0, h, 0), o.at(L, h, 0), o.at(L / 2, h + 1.7, 0)], rust[0], M.IRON); m.poly([o.at(L, h, -D), o.at(0, h, -D), o.at(L / 2, h + 1.7, -D)], rust[1], M.IRON);
  m.poly([o.at(-0.25, h - 0.15, 0.3), o.at(L / 2, h + 1.75, 0.3), o.at(L / 2, h + 1.75, -D - 0.3), o.at(-0.25, h - 0.15, -D - 0.3)], '#b98a72', M.IRON); m.poly([o.at(L / 2, h + 1.75, 0.3), o.at(L + 0.25, h - 0.15, 0.3), o.at(L + 0.25, h - 0.15, -D - 0.3), o.at(L / 2, h + 1.75, -D - 0.3)], '#a87862', M.IRON);
  m.box(o, 0.6, -1, 0, 2.6, 2.4, 0.04, '#6f5a52', M.PALING, 'bd');
  b.solids.push({ p: plan, top: y + h });
  // Logs, cut ends to the street
  for (let r = 0; r < 4; r++) for (let k = 0; k < 9 - r * 2; k++) {
    const z = -83.4 + r * 0.28 + k * 0.56, x = 217.4 + b.rand() * 0.4, R = 0.2 + b.rand() * 0.1, h0 = ground(x, z) + 0.24 + r * 0.44, len = 1.8 + b.rand() * 1.4, c = ['#8a7464', '#75675c', '#9c8470'][(k + r) % 3];
    m.rod([x, h0, z], [x + len, h0 + 0.1, z + 0.12], R, R * 0.92, c, 7); m.poly(Array.from({ length: 7 }, (_, i): V3 => [x - 0.01, h0 + Math.cos(i * 0.898) * R, z + Math.sin(i * 0.898) * R]), '#d3b892', M.PLAIN, undefined, [-1, 0, 0]);
  }
  b.solids.push({ p: [[217.2, -84], [221, -84], [221, -79.6], [217.2, -79.6]], top: -14 });
  for (const [x, z] of [[224.6, -73.4], [226.4, -73.6], [228.2, -73.8]]) m.rod([x, ground(x, z) - 0.2, z], [x, -12.2, z], 0.06, 0.06, '#6f5d50', 5);
  m.poly([[224.2, -12.3, -73.2], [228.6, -12.3, -73.6], [228.9, -11.6, -70.8], [224.5, -11.6, -70.4]].reverse() as V3[], '#6f7480', M.IRON);
  for (const [x, z] of [[222, -73.4], [223.4, -72.9], [217, -78.6]]) spill(b, x, z, 0.5, [0.7, 0.5, 0.7], ['#86a05c', '#9fb46a', '#6d8a50'], 22, 0.45);
}

function* build(b: Brush) {
  const { chunks, leaves, rand } = b;
  yield* row(b); twelve(b); yield; eight(b); yield; yield* trio(b); salmon(b); yield; yard(b); yield; yield* hart(b);
  // 10 Cooper Street: its pergola on the street, and what grows on it
  const m = chunks.at(209, -98), y = ground(208, -98);
  for (const x of [207.6, 210.8]) for (const z of [-96.2, -98.4, -100.8]) m.rod([x, y - 0.5, z], [x, y + 2.6, z], 0.06, 0.06, '#5c6166', 4);
  for (let z = -95.8; z > -101.4; z -= 0.6) m.box(new Frame(207.2, y + 2.6, z, 1, 0), 0, 0, -0.04, 4, 0.12, 0.04, '#6d7276', M.PLAIN, 'd');
  for (let k = 0; k < 7; k++) leaves.clump([207.8 + (k % 3) * 1.2, y + 2.9, -96.4 - k * 0.7], [0.9, 0.35, 0.7], 26, 0.34, [[126, 156, 84], [152, 176, 100]], rand, 0.5);
  hedge(b, 211.4, -95.8, 212.1, -99.6, 1.4, ['#6f8a5c', '#86a06a', '#5f7850']);
  // White gables across the street, behind the pools: a half-moon in one, two small lights in the other
  for (const [l, r, moon] of [[[232.8, -97.9], [232.5, -88.7], true], [[232.2, -87.8], [231.9, -80.6], false]] as [P2, P2, boolean][]) {
    const f = wall(l, r), w = long(l, r), p = f.at(w / 2, 0, 0), g = chunks.at(p[0], p[2]), q = ground(p[0], p[2]);
    if (moon) { arched(g, f, w / 2, q + 6.4, 2.6, 1.3, 0.02, '#8d979c', { bars: 3 }); for (const x of [1.6, 4.2, 6.8]) lights(g, f, x, q + 3.7, 1.5, 1.4, 2, '#8d979c'); }
    else { for (const x of [2.7, 4.7]) lights(g, f, x, q + 6.4, 0.6, 0.9, 1, '#6d757b'); lights(g, f, 2, q + 3.6, 2, 1.3, 2, '#6d757b'); lights(g, f, 5.4, q + 3.4, 1.9, 2.2, 2, '#6d757b'); }
  }
  yield;
  // The verge below them: hedges, an electricity box, bins
  hedge(b, 223.6, -98.4, 222.9, -91.6, 2.3, ['#8a9552', '#a3a75e', '#6f8248']); hedge(b, 222.6, -106.4, 219.6, -106.8, 1, ['#9cb35f', '#b3c46f', '#7f9c50']); hedge(b, 224.4, -114, 223.2, -108.4, 1.6, ['#86a05c', '#9fb46a', '#6d8a50']);
  const e = chunks.at(223, -90), h = ground(222.8, -90); e.box(new Frame(222.7, h, -90.9, 0.1, 0.995), 0, 0, -0.6, 2, 1.5, 0.6, '#7f9d84', M.PLAIN, 'd'); for (const x of [0.62, 1.3]) e.box(new Frame(222.7, h, -90.9, -0.1, 0.995), x, 0.1, 0.55, x + 0.04, 1.4, 0.68, '#5f7a66', M.PLAIN, 'btd'); block(b, 222.8, -89.9, 0.65, 1.05, 1.5);
  wheelieBin(chunks.at(225, -104), 224, -104.4, '#a8443e', Math.PI / 2 + 0.1); wheelieBin(chunks.at(225, -104), 224.1, -105.1, '#c9a53e', Math.PI / 2 + 0.1);
  // Gates and a bluestone wall where the street ends at the boatyard
  const G = chunks.at(228, -150), stone = '#8d9294', P = (x: number, z: number): V3 => [x, ground(x, z), z];
  for (const [a, c] of [[[229.9, -147.4], [228.9, -142.4]]] as [P2, P2][]) { const f = wall(a, c), w = long(a, c); G.box(f, 0, -19.4, -0.2, w, -16.7, 0.05, stone, M.STONE, 'd'); bar(b, a, c); }
  for (const [a, c] of [[[222, -156.4], [225.4, -153.8]], [[225.6, -153.6], [229.7, -148]]] as [P2, P2][]) { railing(G, P(...a), P(...c), 2, '#5c6268', M.BARS); for (const q of [a, c]) G.rod(P(...q), [q[0], ground(...q) + 2.2, q[1]], 0.07, 0.07, '#5c6268', 6); bar(b, a, c); }
}

const plain = { rk: 'iron', wall: 'render', trim: '#f0eee6', plain: true } as const;
export const COOPER: Part = {
  marks: [
    ...['14 Cooper Street', '16 Cooper Street', '18 Cooper Street', '23 St Andrew Street', '21 St Andrew Street', '19 St Andrew Street'].map((at, i) => ({ x: 212.3 - i * 5.2, z: -141.9 - i * 0.72, at })),
    { x: 211.8, z: -104.5, at: '12 Cooper Street' }, { x: 210.5, z: -92.2, at: '8 Cooper Street' }, { x: 209.4, z: -84.8, at: '6 Cooper Street' }, { x: 208.6, z: -78.2, at: '4 Cooper Street' }, { x: 207.8, z: -71.4, at: '2 Cooper Street' }, { x: 239.9, z: -142, at: '14 Hart Street' },
  ],
  plans: [
    { p: [[214.9, -141.5], [183.7, -145.8], [185.6, -131.7], [216.8, -127.4]], c: '#8d9b9d' }, { p: [[211.6, -101.9], [212.1, -107.2], [191.2, -109.2], [190.7, -103.9]], c: '#c6cac9' }, { p: [[210.2, -89.2], [210.9, -95.2], [192, -97.4], [191.3, -91.4]], c: '#dcdfde' },
    { p: [[206, -68.4], [208.5, -88], [195.6, -89.6], [193.1, -70]], c: '#d6d8d4' }, { p: [[240.4, -149], [239.4, -135], [250.6, -134.2], [251.6, -148.2]], c: '#6b5b56' }, { p: [[220.4, -79.4], [220.2, -74.4], [228.6, -74.1], [228.8, -79.1]], c: '#b98a72' },
  ],
  houses: [
    // Behind the townhouses, and round the corner into St Andrew Street
    { ...plain, f: [212.2, -121.9, 186.4, -125.5], d: 7, s: 2, eave: 5.6, roof: 'gable', rc: '#8d9b9d', wc: '#c9c4cf', lone: [[0, 3.4, 3.6], [0, 3.4, 0.9], [1, 3.4, 3.6]] },
    { f: [177.5, -139.1, 176, -128.7], d: 5.4, s: 2, eave: 5.4, roof: 'gable', rc: '#8d9b9d', rk: 'iron', wall: 'render', wc: '#e2d5c0', trim: '#6d7476', dark: DARK, door: '#8d3b41', at: '17 St Andrew Street', deck: { d: 1.2, c: '#6b4a42', rail: 'board', railc: TIMBER }, dn: 'fdf', up: 'ff', dorm: 2 },
    { ...plain, f: [170.2, -129, 169.4, -122.6], d: 11, s: 2, eave: 5.2, roof: 'gable', rc: '#8d9b9d', wc: '#d9d3c4' },
    { f: [163.8, -120.8, 163, -112.4], d: 10.4, s: 2, roof: 'hip', rc: '#5f6a78', rk: 'iron', wall: 'render', wc: '#ddd6c6', trim: '#f0ece0', door: '#4a525c', at: '15 St Andrew Street', ver: { d: 1.5, c: '#8f989d', bal: true, lace: true }, dn: 'wdw', up: 'fff' },
    { f: [164.8, -109, 163.7, -100.8], d: 10.6, s: 2, roof: 'hip', rc: '#a9afb2', rk: 'iron', wall: 'board', wc: '#e6e4db', trim: '#f6f4ec', door: '#5d7080', at: '7 St Andrew Street', n: 3 },
    { f: [163.5, -96.2, 162.5, -88.2], d: 11.6, s: 2, roof: 'hip', rc: '#8b949b', rk: 'iron', wall: 'render', wc: '#d8cbb2', trim: '#f0ece0', door: '#5d4a44', at: '5 St Andrew Street', n: 3 },
    { f: [162.8, -83.2, 161.9, -75.2], d: 10.8, s: 2, roof: 'gable', rc: '#73808d', rk: 'iron', wall: 'render', wc: '#e2ded2', trim: '#f0ece0', door: '#4a525c', at: '3 St Andrew Street', n: 3 },
    { f: [152.4, -126, 153.2, -133.8], d: 14.6, s: 1, eave: 3.4, roof: 'hip', rc: '#cdd2d3', rk: 'iron', wall: 'board', wc: '#e6e0cf', trim: '#f6f4ec', door: '#5d7080', at: '16 St Andrew Street', ver: { d: 1.7, c: '#d9dcdb', flat: true }, dn: 'wdw' },
    { f: [155.6, -120, 156.3, -125.2], d: 12.6, s: 2, roof: 'gable', rc: '#5f6b7d', rk: 'iron', wall: 'render', wc: '#d6d9d6', trim: '#f0ece0', door: '#4a525c', at: '14 St Andrew Street', ver: { d: 1.5, c: '#7d8894', bal: true, lace: true }, dn: 'dw', up: 'ff' },
    { f: [153, -113.8, 153.6, -119.2], d: 11.6, s: 2, roof: 'flat', rc: '#e4e4de', rk: 'flat', wall: 'render', wc: '#ebe9e1', trim: '#c9ccca', door: '#4a525c', at: '12 St Andrew Street', modern: true },
    { f: [152, -104.4, 152.9, -112.8], d: 12.6, s: 2, roof: 'hip', rc: '#c9ccca', rk: 'iron', wall: 'render', wc: '#dcd3c0', trim: '#f0ece0', door: '#5d4a44', at: '10 St Andrew Street', n: 3 },
    { f: [146.6, -95.2, 147.4, -103.4], d: 13.6, s: 1, eave: 3.4, roof: 'hip', rc: '#cfd3d2', rk: 'iron', wall: 'board', wc: '#dfe0da', trim: '#f6f4ec', door: '#5d7080', at: '8 St Andrew Street', solar: true, n: 3 },
    { f: [148.2, -84, 149, -92.6], d: 13, s: 1, eave: 3.6, roof: 'hip', rc: '#d3d6d5', rk: 'iron', wall: 'render', wc: '#e2dccd', trim: '#f0ece0', door: '#4a525c', at: '6 St Andrew Street', n: 3 },
    { f: [149.8, -76.8, 150.4, -82.4], d: 11, s: 1, eave: 3.3, roof: 'hip', rc: '#bd6d50', rk: 'tile', wall: 'brick', wc: '#9a6a58', trim: '#ece6d6', door: '#4a525c', at: '4 St Andrew Street', n: 2 },
    // Cooper Street, west side, and the white cubes behind it
    { f: [205.9, -95.5, 206.1, -101.8], d: 12.6, s: 2, roof: 'flat', rc: '#dadcd8', rk: 'flat', wall: 'render', wc: '#dcdedb', trim: '#c4c9c9', door: DARK, dark: DARK, at: '10 Cooper Street', deck: { d: 1.2, c: '#6d757b' }, dn: 'vd', up: 'vf' },
    { ...plain, f: [188.4, -81.9, 188.6, -88.6], d: 7, s: 2, roof: 'flat', rk: 'flat', rc: '#dfe1dd', wc: '#e4e3dc', solar: true }, { ...plain, f: [187.4, -75.3, 187.6, -81.6], d: 7.4, s: 2, roof: 'flat', rk: 'flat', rc: '#e2e3df', wc: '#e4e3dc' }, { ...plain, f: [186.8, -69.4, 186.9, -75], d: 7, s: 2, roof: 'flat', rk: 'flat', rc: '#dfe1dd', wc: '#e4e3dc' },
    // East side, behind the verge
    { ...plain, f: [229.2, -141, 228.6, -136.2], d: 7.4, s: 1, eave: 2.6, roof: 'gable', rk: 'tile', rc: '#a8735c', wall: 'brick', wc: '#cf9a80', dark: '#d9c9b4', at: '14 Hart Street', dn: 'g' },
    { ...plain, f: [228.8, -131, 228.2, -123.4], d: 5.4, s: 1, eave: 2.9, roof: 'skillion', rc: '#a9b0b2', wc: '#d4d6d2', dark: '#a9adac', dn: 'gd' }, { f: [236.6, -134.2, 236, -124.8], d: 15, s: 2, roof: 'flat', rc: '#e9eae6', rk: 'flat', wall: 'render', wc: '#eceae3', trim: '#c4c9c9', door: DARK, at: '12 Hart Street', blank: true, solar: true, modern: true },
    { f: [229.8, -123, 229.4, -115.6], d: 17.4, s: 2, roof: 'gableF', rc: '#e2e5e4', rk: 'iron', wall: 'render', wc: '#e6e7e2', trim: '#c4c9c9', door: DARK, dark: DARK, at: '10 Hart Street', blank: true, deck: { d: 1.4, c: '#8d9598' }, dn: 'ff', up: 'fv' },
    { ...plain, f: [227.2, -114.8, 226.8, -107.6], d: 6, s: 1, eave: 2.8, roof: 'skillion', rc: '#a9b0b2', wc: '#d9d6cc', dark: '#b4ab9c', dn: 'g.' }, { f: [234.6, -115.4, 234.2, -106.8], d: 13, s: 2, roof: 'gable', rc: '#9ba7ad', rk: 'iron', wall: 'render', wc: '#dfe0db', trim: '#f0eee6', door: DARK, dark: DARK, at: '8 Hart Street', blank: true, dn: 'vd', up: 'ww' },
    { ...plain, f: [225, -103.4, 224.7, -98.8], d: 6.6, s: 1, eave: 2.6, roof: 'hip', rk: 'tile', rc: '#b06a50', wall: 'brick', wc: '#a87862', dark: '#8a6a55', dn: 'g' }, { f: [235, -105.4, 234.7, -99], d: 11.4, s: 2, roof: 'gableF', rc: '#e4e6e4', rk: 'iron', wall: 'render', wc: '#eceae3', trim: '#c4c9c9', door: DARK, dark: DARK, at: '6 Hart Street', blank: true, dn: 'vd', up: 'vw' },
    { ...plain, f: [232.8, -97.9, 232.5, -88.7], d: 13, s: 2, eave: 5.6, roof: 'gableF', rc: '#e6e8e6', wc: '#efeee8', at: '4 Hart Street', blank: true, dn: '..' }, { ...plain, f: [232.2, -87.8, 231.9, -80.6], d: 10, s: 2, eave: 5.6, roof: 'gableF', rc: '#e6e8e6', wc: '#efeee8', at: '2 Hart Street', blank: true, dn: '..' },
    { f: [235, -79, 235, -68.4], d: 7.6, s: 2, eave: 5.4, roof: 'hip', rc: '#a9b1b4', rk: 'iron', wall: 'render', wc: '#e6dcc4', trim: '#f4f0e4', door: '#6d5a4c', dark: '#eae6da', gab: [{ at: 0.6, w: 4.2, out: 1.4 }, { at: 6.6, w: 3.7, out: 0.9 }], dn: 'fdf', up: 'f.f' },
  ],
  blocks: [
    { p: [[241.2, -184.8], [255.6, -183.2], [255.2, -177], [245.8, -177.2], [246, -174.4], [255, -171.8], [254.2, -158.2], [252, -158.6], [251.4, -154.8], [244.8, -155.4], [244.4, -151.8], [238.2, -152.6]], h: 4.8, wall: 'render', rc: '#eceeec', wc: '#dfe0db', trim: '#c4c9c9', storeys: 1, at: '7 Cooper Street' },
  ],
  fences: [
    { p: [224.2, -89, 222, -88.4, 220.9, -80.4], h: 1.9, c: '#ebe9e1', k: 'render' }, { p: [226, -119.6, 225.2, -115.6], h: 1.6, c: '#a98d74', k: 'paling' }, { p: [228.6, -134.8, 228.9, -131.4], h: 1.7, c: '#a98d74', k: 'paling' },
    { p: [213.2, -119.6, 212.2, -108], h: 1.8, c: '#9a9da0', k: 'board' }, { p: [215.6, -141, 213.8, -127.4], h: 1.1, c: '#c4cbc8', k: 'render' }, { p: [208.4, -67.6, 208.2, -67], h: 1, c: '#c4cbc8', k: 'render' },
    { p: [185.6, -147, 179.4, -141.2], h: 1.1, c: '#c4cbc8', k: 'render', cap: '#a9b6b2' },
  ],
  build,
};
