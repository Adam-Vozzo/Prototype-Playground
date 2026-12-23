import { arched, balcony } from '../kit';
import { ground, strip } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { bench, block, disc, hedge, postSign, spill } from '../props';
import { panes } from '../parade';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { bar, lid, lights, long, louvre, pipes, shell, wall } from './bits';

// The Colgate-Palmolive works of 1923, now flats: two blocks either side of Colgate Avenue, joined by the bridge with its name on it.
// Heights are metres above 200 Darling Street, whose floor is 18 m higher than the footpath here.
const W = { s: [145.9, -165.5] as P2, e: [192.4, -217.7] as P2, n: [177.8, -231.1] as P2, w: [130.4, -179.6] as P2 };
const E = { w: [173.6, -182.8] as P2, s: [192.4, -165.4] as P2, e: [218.1, -193.4] as P2, n: [199.7, -210.2] as P2 };
const BAND = -13, STOREY = 3.45, EAVE = 0.8, FLOORS = [0, 1, 2, 3].map((i) => BAND + STOREY * i);
const STEEL = '#58636f', PALE = '#e4e8e6';

interface Skin { wall: string; pier: string; base: string; trim: string; frame: string }
const BLUE: Skin = { wall: '#b3bccc', pier: '#ccd3da', base: '#aca79f', trim: PALE, frame: '#eef0ee' };
const SLATE: Skin = { wall: '#8fa0b0', pier: '#aebac3', base: '#a9ab9f', trim: '#dde2de', frame: '#e6eae6' };

/** One long face: a rusticated base, a band, four rows of steel windows between piers, a cornice and a plain parapet. */
function* face(b: Brush, a: P2, e: P2, n: number, s: Skin, o: { arch?: number[]; stack?: number[]; blank?: number[]; pair?: number[]; ends?: boolean } = {}) {
  const f = wall(a, e), L = long(a, e), bay = L / n, at = (x: number) => { const p = f.at(x, 0, 0); return b.chunks.at(p[0], p[2]); }, dark = mixHex(s.base, '#5b5a5c', 0.35);
  for (let i = 0; i < n; i++) {
    const x0 = bay * i, x1 = x0 + bay, x = (x0 + x1) / 2, m = at(x), l = i ? 0 : -0.14, r = i < n - 1 ? 0 : 0.14;
    m.box(f, x0, BAND - 0.5, -0.02, x1, EAVE, 0, s.wall, M.RENDER, 'btdlr');
    m.box(f, x0 + l, -23, 0, x1 + r, BAND - 0.34, 0.13, s.base, M.RENDER, 'bd');
    m.box(f, x0 + l * 2, BAND - 0.34, 0, x1 + r * 2, BAND, 0.3, s.trim, M.PLAIN, 'b');
    m.box(f, x0 + l, BAND - 1.2, 0, x1 + r, BAND - 1.06, 0.2, s.trim, M.PLAIN, 'b');
    // Cornice and parapet
    m.box(f, x0 + l, EAVE - 0.5, 0, x1 + r, EAVE - 0.34, 0.16, s.trim, M.PLAIN, 'b');
    m.box(f, x0 + l * 2.4, EAVE, -0.3, x1 + r * 2.4, EAVE + 0.32, 0.34, s.trim, M.PLAIN, 'b');
    m.box(f, x0 + l * 4, EAVE + 0.32, -0.3, x1 + r * 4, EAVE + 0.58, 0.56, s.trim, M.PLAIN, 'b');
    m.box(f, x0, EAVE + 0.58, -0.3, x1, EAVE + 1.2, 0.06, s.pier, M.RENDER, 'd');
    // A pier on each side of the bay, and grooves in the base at the corners
    m.box(f, x0 + l, BAND, 0, x0 + 0.5, EAVE - 0.5, 0.16, s.pier, M.RENDER, 'bdt'); m.box(f, x1 - 0.5, BAND, 0, x1 + r, EAVE - 0.5, 0.16, s.pier, M.RENDER, 'bdt');
    if (o.ends !== false && (!i || i === n - 1)) for (let y = -19.4; y < BAND - 1.3; y += 0.62) m.box(f, i ? x1 - 1.7 : x0 + l, y, 0.13, i ? x1 + r : x0 + 1.7, y + 0.06, 0.145, dark, M.PLAIN, 'btdlr');
    const iw = bay - 1.5;
    FLOORS.forEach((y, k) => {
      if (o.blank?.includes(i)) { if (k) panes(m, f, x - 0.55, y + 0.55, x + 0.55, y + 2.7, 2, 2, s.frame); return; }
      if (o.stack?.includes(i)) { lights(m, f, x, y + 0.12, iw * 0.92, 2.6, 4, s.frame, 0, 0.78); return; }
      if (o.pair?.includes(i)) { for (const q of [-1.45, 1.45]) { panes(m, f, x + q - 0.72, y + 0.55, x + q + 0.72, y + 2.7, 3, 2, s.frame); m.box(f, x + q - 0.88, y + 0.36, 0, x + q + 0.88, y + 0.48, 0.12, s.trim, M.PLAIN, 'blr'); } return; }
      if (o.arch?.includes(i) && k === 2) for (const q of [-1, 0, 1]) arched(m, f, x + (q * iw) / 3, y + 0.55, iw / 3 - 0.3, q ? 2.05 : 2.4, 0, s.frame, { bars: 2, rise: q ? 0.35 : 0.5 });
      else for (const q of [-1, 0, 1]) panes(m, f, x + (q * iw) / 3 - iw / 6 + 0.16, y + 0.55, x + (q * iw) / 3 + iw / 6 - 0.16, y + 2.75, 2, 2, s.frame);
      m.box(f, x0 + 0.6, y + 0.32, 0, x1 - 0.6, y + 0.46, 0.13, s.trim, M.PLAIN, 'blr');
    });
    if (o.stack?.includes(i)) for (const y of FLOORS.slice(1)) {
      const g = new Frame(...f.at(x - bay * 0.36, 0, 0), f.ux, f.uz);
      balcony(m, g, [[0, 0], [bay * 0.72, 0]], { d: 1.25, y: y + 0.08, iron: STEEL, rail: M.BARS, high: 1.02, edge: STEEL, fascia: 0.2 });
    }
    yield;
  }
}

/** The windows and doors along the foot of a wall, each bay standing on its own bit of footpath. */
function foot(b: Brush, a: P2, e: P2, n: number, kinds: string[], s: Skin) {
  const f = wall(a, e), L = long(a, e), bay = L / n, top = BAND - 1.25, z = 0.13, dark = '#6a6b6e';
  kinds.forEach((kind, i) => {
    const x = bay * (i + 0.5), p = f.at(x, 0, 0.8), m = b.chunks.at(p[0], p[2]), y = ground(p[0], p[2]), h = top - y;
    if (kind === 'w') for (const q of [-1.5, 0, 1.5]) panes(m, f, x + q - 0.52, Math.max(y + 0.9, top - 2.3), x + q + 0.52, top - 0.1, 1, 2, '#dfe2de', M.GLASS, z);
    else if (kind === 'l') for (const q of [-1.62, 0, 1.62]) louvre(m, f, x + q - 0.66, x + q + 0.66, y + 0.75, top, dark, z);
    else if (kind === 'g') { // the car park, behind a grille
      m.box(f, x - 2.35, y - 0.4, z, x + 2.35, top, z + 0.05, '#55575c', M.PLAIN, 'bd');
      for (let q = -2.2; q < 2.3; q += 0.55) m.box(f, x + q, y, z + 0.05, x + q + 0.06, top, z + 0.1, '#8b8c8d', M.PLAIN, 'btd');
      for (let q = y + 0.3; q < top; q += 0.42) m.box(f, x - 2.35, q, z + 0.05, x + 2.35, q + 0.05, z + 0.1, '#8b8c8d', M.PLAIN, 'blr');
    } else if (kind === 'd') { // the loading dock
      m.box(f, x - 2.4, y - 0.4, z, x + 2.4, top, z + 0.04, '#5c5b5e', M.PLAIN, 'bd'); louvre(m, f, x - 0.95, x + 1.85, y, Math.min(top - 0.6, y + 3), '#75767a', z + 0.04);
      m.box(f, x - 2.15, y, z + 0.04, x - 1.2, y + 2.1, z + 0.08, '#6d6f74', M.PLAIN, 'bd');
    } else if (kind === 'c' || kind === 'e') { // a lobby up three steps, under a flat canopy
      const u = y + 0.62;
      m.box(f, x - 1.5, y - 0.4, z, x + 1.5, u + 2.75, z + 0.06, '#5d6468', M.PLAIN, 'bd'); lights(m, f, x, u, 2.3, 2.5, 3, '#747c80', z + 0.06);
      for (let k = 0; k < 4; k++) m.box(f, x - 1.6, y - 0.4, z, x + 1.6, u - k * 0.155, z + 0.62 + k * 0.28, '#d2cfc6', M.STONE, 'bd');
      for (const q of [-1.55, 1.55]) pipes(m, f.at(x + q, u, z + 0.3), f.at(x + q, y + 0.05, z + 1.55), 0.95, STEEL, 1);
      m.box(f, x - 2.2, u + 3, 0, x + 2.2, u + 3.3, 1.75, kind === 'c' ? '#7f8b89' : '#a9b3ad', M.PLAIN);
      for (const q of [-2.4, 2.4]) panes(m, f, x + q - 0.4, top - 2.1, x + q + 0.4, top - 0.1, 1, 2, '#dfe2de', M.GLASS, z);
      b.solids.push({ top: u, p: [f.at(x - 1.6, 0, 0), f.at(x + 1.6, 0, 0), f.at(x + 1.6, 0, 1.3), f.at(x - 1.6, 0, 1.3)].map((v): P2 => [v[0], v[2]]) });
    } else if (kind === 'p') { // French windows over a planter
      for (const q of [-1.3, 1.3]) lights(m, f, x + q, y + 0.7, 1.7, top - y - 0.9, 3, '#7a7d80', z, 0.78);
      m.box(f, x - 2.4, y - 0.4, z, x + 2.4, y + 0.75, z + 0.75, s.base, M.RENDER, 'bd');
      for (let q = -2; q < 2.3; q += 0.8) { const v = f.at(x + q, 0, 0.62); spill(b, v[0], v[2], 0.85, [0.42, 0.24, 0.24], ['#8aa06a', '#6f8a5c', '#a8b27a'], 9, 0.28); }
    }
    if (h > 5.4 && kind !== 'g' && kind !== 'd') m.box(f, x - bay / 2 + 0.7, top + 0.02, z, x + bay / 2 - 0.7, top + 0.08, z + 0.03, mixHex(s.base, '#5b5a5c', 0.3), M.PLAIN, 'blr');
  });
}

/** The front door of the works: six steps up to a pair of panelled leaves in a stone frame, and the name over it. */
function palmolive(b: Brush) {
  const f = wall(W.s, W.e), x = 2.7, p = f.at(x, 0, 1), m = b.chunks.at(p[0], p[2]), y = ground(p[0], p[2]) + 0.95, grey = '#8d98a2', pale = '#dfe3e2';
  m.box(f, x - 1.55, y - 1.6, 0, x + 1.55, y + 3.9, 0.2, '#c3cad2', M.RENDER, 'bd');
  m.box(f, x - 0.95, y, 0.2, x + 0.95, y + 2.5, 0.24, grey, M.PLAIN, 'bd');
  for (const q of [-0.86, 0.06]) for (const [lo, hi] of [[0.15, 0.7], [0.82, 1.5], [1.62, 2.35]]) m.box(f, x + q, y + lo, 0.24, x + q + 0.8, y + hi, 0.27, mixHex(grey, '#59636d', 0.35), M.PLAIN, 'btd');
  lights(m, f, x, y + 2.68, 1.8, 0.72, 1, pale, 0.2);
  for (const q of [-0.6, -0.2, 0.2, 0.6]) m.rod(f.at(x + q - 0.2, y + 2.7, 0.3), f.at(x + q + 0.2, y + 3.38, 0.3), 0.02, 0.02, pale, 4);
  for (const q of [-1.38, 1.38]) { m.box(f, x + q - 0.2, y - 0.6, 0.2, x + q + 0.2, y + 3.5, 0.38, pale, M.RENDER, 'bd'); m.box(f, x + q - 0.27, y + 3.36, 0.2, x + q + 0.27, y + 3.6, 0.46, pale, M.PLAIN, 'b'); }
  m.box(f, x - 1.7, y + 3.6, 0, x + 1.7, y + 4.35, 0.42, pale, M.RENDER, 'b');
  m.box(f, x - 1.95, y + 4.35, 0, x + 1.95, y + 4.55, 0.72, pale, M.PLAIN, 'b'); m.box(f, x - 2.08, y + 4.55, 0, x + 2.08, y + 4.72, 0.86, pale, M.PLAIN, 'b');
  b.signs.add(f, x, y + 3.66, 0.44, 2.9, 0.6, 'PALMOLIVE', '#dfe3e2', '#7d8791');
  for (let k = 0; k < 6; k++) m.box(f, x - 1.5, y - 1.8, 0.2, x + 1.5, y - k * 0.16, 0.8 + k * 0.22, '#cdcac3', M.STONE, 'bd');
  for (const q of [-1.75, 1.75]) { m.box(f, x + q - 0.2, y - 2.6, 0, x + q + 0.2, y - 0.35, 1.9, '#b6b2ab', M.RENDER, 'bd'); pipes(m, f.at(x + q, y - 0.35, 0.3), f.at(x + q, y - 0.7, 1.8), 0.85, STEEL); }
  b.solids.push({ top: y, p: [f.at(x - 1.95, 0, 0), f.at(x + 1.95, 0, 0), f.at(x + 1.95, 0, 1.75), f.at(x - 1.95, 0, 1.75)].map((v): P2 => [v[0], v[2]]) });
}

/** Two floors of corridor over the street, COLGATE above PALMOLIVE in raised letters between strips of window. */
function bridge(b: Brush) {
  const q = wall(W.s, W.e).at(40, 0, 0), r = wall(W.s, W.e).at(43.6, 0, 0), over = 9.3, n: P2 = [0.747, 0.665], lo = -10.3, hi = -2.35, skin = '#b9c6bf', pale = '#d5deda';
  const across = (p: V3): P2 => [p[0] + n[0] * over, p[2] + n[1] * over], A: P2 = [q[0], q[2]], B = across(q), C = across(r), D: P2 = [r[0], r[2]], m = b.chunks.at(...A);
  lid(m, [A, B, C, D], hi - 0.1, '#ccd2d0'); m.poly([A, B, C, D].map(([x, z]): V3 => [x, lo, z]), '#97a49f', M.RENDER, undefined, [0, -1, 0]);
  for (const [s, e] of [[A, B], [C, D]]) {
    const f = wall(s, e), w = long(s, e), x = w / 2;
    m.box(f, 0, lo, -0.02, w, hi, 0, skin, M.RENDER, 'btdlr');
    m.box(f, 0, hi - 0.12, -0.2, w, hi + 0.14, 0.24, pale, M.PLAIN); m.box(f, 0, lo - 0.04, -0.2, w, lo + 0.2, 0.1, pale, M.PLAIN);
    for (const [y, name] of [[-9.85, 'PALMOLIVE'], [-6.25, 'COLGATE']] as const) {
      m.box(f, 0.45, y - 0.12, 0, w - 0.45, y + 1.52, 0.09, pale, M.RENDER, 'b'); m.box(f, 0.62, y + 0.04, 0.09, w - 0.62, y + 1.36, 0.1, '#9fb0ab', M.PLAIN, 'b');
      b.signs.add(f, x, y + 0.14, 0.12, name === 'COLGATE' ? w * 0.7 : w * 0.84, 1.12, name, '#9fb0ab', '#fbfaf3');
      for (const k of [-1, 0, 1]) lights(m, f, x + k * 2.85, y + 1.88, 2.2, 0.92, 4, '#9aa8a4', 0);
      m.box(f, 0.3, y + 1.6, 0, w - 0.3, y + 1.72, 0.12, pale, M.PLAIN, 'blr'); 
    }
  }
  const c: V3 = [(A[0] + B[0]) / 2, lo, (A[1] + B[1]) / 2];
  m.rod(c, [c[0], lo - 0.5, c[2]], 0.03, 0.03, '#4a5056', 5); m.rod([c[0], lo - 0.95, c[2]], [c[0], lo - 0.5, c[2]], 0.1, 0.16, '#5c6268', 6);
}

function* roofs(b: Brush) {
  const { chunks, leaves, rand } = b;
  // The western block: a penthouse behind a terrace, plant room on top, then a long pool.
  const f = wall(W.s, W.e), P = (s: number, t: number): P2 => { const p = f.at(s, 0, -t); return [p[0], p[2]]; }, plan = (s0: number, s1: number, t0: number, t1: number): P2[] => [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], y = EAVE + 0.75;
  for (const [s0, s1] of [[0, 35], [35, 69.8]]) lid(chunks.at(...P((s0 + s1) / 2, 10)), plan(s0, s1, 0, 19.8), y, '#dcd6c8');
  const box = (s0: number, s1: number, t0: number, t1: number, lo: number, h: number, c: string, roof: string, kind: number = M.RENDER) => { const m = chunks.at(...P((s0 + s1) / 2, (t0 + t1) / 2)), p = plan(s0, s1, t0, t1); shell(m, p, lo, lo + h, c, kind); lid(m, p, lo + h, roof); return [m, p] as const; };
  const [m, p] = box(5, 27, 3.6, 16.6, y, 3.1, '#c3ccd4', '#cfd8dd');
  p.forEach((a, i) => { const e = p[(i + 1) % 4], w = long(a, e), n = Math.round(w / 3.4), g = wall(a, e); for (let k = 0; k < n; k++) lights(m, g, (w * (k + 0.5)) / n, y + 0.2, (w / n) * 0.8, 2.4, 3, '#eef0ee'); m.box(g, -0.4, y + 3, -0.3, w + 0.4, y + 3.24, 0.4, PALE, M.PLAIN, 'b'); });
  box(8.5, 23, 5.4, 14.6, y + 3.1, 2.6, '#a9b4bd', '#b9c2c6', M.PALING);
  yield;
  box(42, 53, 3, 10, y, 2.7, '#8d959c', '#6d7478'); box(54, 66, 3.6, 9.4, y, 2.7, '#a9b0b4', '#767d80');
  const pool = chunks.at(...P(55, 16.5)); lid(pool, plan(41, 69, 12.6, 19.4), y + 0.35, '#cdc8bd'); lid(pool, plan(42, 68, 14.2, 18.6), y + 0.4, '#4f8fd0', M.WATER);
  for (let k = 0; k < 14; k++) { const [x, z] = P(3 + k * 2.6, 1.6 + rand() * 0.7); leaves.clump([x, y + 0.5, z], [0.7, 0.5, 0.7], 10, 0.4, [[142, 164, 108], [112, 140, 96]], rand, 0.5); }
  yield;
  // The eastern one carries another storey, arched at its corners, round an open court.
  const q = [E.w, E.s, E.e, E.n], top = EAVE + 6.4, lo = EAVE + 0.75;
  lid(chunks.at(...E.s), q, lo, '#d8d4c8');
  const c: P2 = [q.reduce((t, v) => t + v[0], 0) / 4, q.reduce((t, v) => t + v[1], 0) / 4], pull = (k: number, d = 0): P2 => { const v = q[k], l = long(v, c); return [v[0] + ((c[0] - v[0]) * d) / l, v[1] + ((c[1] - v[1]) * d) / l]; }, in4 = [0, 1, 2, 3].map((k) => pull(k, 0.9));
  for (let i = 0; i < 4; i++) {
    const a = in4[i], e = in4[(i + 1) % 4], w = long(a, e), n = i % 2 ? 6 : 4, g = wall(a, e), h = b.chunks.at((a[0] + e[0]) / 2, (a[1] + e[1]) / 2);
    h.box(g, 0, lo, -0.02, w, top, 0, SLATE.wall, M.RENDER, 'btdlr');
    for (let k = 0; k < n; k++) {
      const bay = w / n, x = bay * (k + 0.5);
      if (k && k < n - 1) for (const s of [-1, 0, 1]) panes(h, g, x + s * 1.5 - 0.62, lo + 0.7, x + s * 1.5 + 0.62, lo + 3.5, 2, 3, SLATE.frame);
      else arched(h, g, x, lo + 0.4, 4.4, 3.7, 0, SLATE.frame, { bars: 5, rise: 1.5, kind: M.GLASS });
      h.box(g, bay * k, lo, 0, bay * k + 0.5, top - 0.6, 0.18, SLATE.pier, M.RENDER, 'bd'); h.box(g, bay * (k + 1) - 0.5, lo, 0, bay * (k + 1), top - 0.6, 0.18, SLATE.pier, M.RENDER, 'bd');
    }
    h.box(g, -0.3, top - 0.95, 0, w + 0.3, top - 0.75, 0.26, SLATE.trim, M.PLAIN, 'b'); h.box(g, -0.6, top - 0.3, -0.4, w + 0.6, top, 0.55, SLATE.trim, M.PLAIN, 'b'); h.box(g, -0.8, top, -0.4, w + 0.8, top + 0.3, 0.8, SLATE.trim, M.PLAIN, 'b');
    yield;
  }
  const h = chunks.at(...c), court = (d: number) => [0, 1, 2, 3].map((k) => pull(k, d));
  lid(h, in4, top + 0.25, '#e3e6e4', M.IRON);
  shell(h, court(12.4), top, top + 1.1, '#b7bdbd'); lid(h, court(12.4), top + 1.1, '#8b9292'); lid(h, court(14), top + 1.14, '#cfd1ca'); lid(h, court(17.4), top + 1.18, '#7f8a78');
}

/** The gravel court at the works' front, held up over the footpath by a banded wall. */
function court(b: Brush) {
  const a: P2 = [135.4, -154.7], e: P2 = [145.5, -165.1], y = -12.5, m = b.chunks.at(...e), f = wall(a, e), L = long(a, e), grey = '#c3cad0';
  const plan: P2[] = [a, [145.9, -165.5], [129, -181.2], [113.2, -177.2]];
  lid(m, plan, y, '#e0c793'); lid(m, [[131, -170.6], [135.6, -166.4], [140, -171], [135.4, -175.2]], y + 0.03, '#d49c6c'); lid(m, [[128.4, -161.6], [132, -158.2], [135.8, -162.4], [132, -165.6]], y + 0.03, '#dbab7c');
  m.box(f, 0, -20, -0.3, L, y + 0.85, 0, grey, M.RENDER, 'd');
  for (const q of [0.5, 0.1, -0.3]) m.box(f, 0, y + q, 0, L, y + q + 0.07, 0.02, '#8e979f', M.PLAIN, 'btdlr');
  m.box(f, 0, y + 0.85, -0.38, L, y + 0.98, 0.08, '#e2e5e2', M.PLAIN);
  pipes(m, f.at(0.2, y + 0.95, -0.15), f.at(L - 0.1, y + 0.95, -0.15), 0.75, '#7d868c', 3);
  const p = f.at(L - 2.1, 0, 0.6), g = ground(p[0], p[2]);
  m.box(f, L - 2.65, g - 0.3, 0, L - 1.55, g + 2.15, 0.05, '#737a82', M.PLAIN, 'bd');
  for (const s of [3, 8.5]) { const v = f.at(s, y, -1.2), n = new Frame(v[0], v[1], v[2], f.ux, f.uz); m.box(n, -0.35, 0, -0.3, 0.35, 0.7, 0.3, '#8d8f8e', M.PLAIN); }
  // Something left over from the soap works, on its own pad
  lid(m, [[131.2, -166.4], [133.2, -167.6], [134.6, -165], [132.6, -163.8]], y + 0.05, '#b8866a'); m.rod([132.2, y + 0.75, -166.2], [133.5, y + 0.75, -164.9], 0.62, 0.62, '#7d5f50', 10);
  for (let k = 0; k < 12; k++) { const t = k / 11; b.leaves.clump([134 - 19.6 * t, y + 0.9 - (k % 3) * 0.2, -156.4 - 19 * t], [1.3, 1.2, 1.3], 34, 0.5, [[116, 138, 88], [142, 156, 96], [94, 116, 80]], b.rand, 0.7); }
  b.solids.push({ p: plan, top: y }); bar(b, a, e);
}

/** The podium garden over the car park: grooved cream walls, a lawn, brick paths, and an old soap press for a monument. */
function podium(b: Brush) {
  const A: P2 = [156, -163.2], B: P2 = [164, -172.2], C: P2 = [168.6, -171.3], D: P2 = [178.3, -160.9], E1: P2 = [166, -148.4], y = -15.45, m = b.chunks.at(170, -163), wallc = '#e6ddc6', trim = '#bcc7c1';
  const rim: P2[] = [A, [160.4, -156.6], [163.4, -152.4], E1, D, C, B];
  lid(m, rim, y, '#a3b86e');
  const path = (ax: number, az: number, bx: number, bz: number, w: number, c = '#c98a68') => { const l = Math.hypot(bx - ax, bz - az), u = (-(bz - az) / l) * (w / 2), v = ((bx - ax) / l) * (w / 2); lid(m, [[ax + u, az + v], [bx + u, bz + v], [bx - u, bz - v], [ax - u, az - v]], y + 0.03, c, M.BRICK); };
  path(157.4, -161.6, 161.4, -158.6, 2.2); path(161, -159.2, 164.4, -154.6, 2.2); path(163.9, -155.3, 167, -149.6, 2.2); path(162.6, -158.6, 164.6, -171, 1.3); path(170.7, -161.3, 170.7, -157.9, 3.4, '#cf9676');
  for (const [a, e] of [[B, A], [C, B], [D, C], [E1, D]] as [P2, P2][]) {
    const f = wall(a, e), L = long(a, e);
    m.box(f, 0, -20, -0.3, L, y + 0.7, 0, wallc, M.RENDER, 'd'); m.box(f, 0, -20, 0, L, y - 1.35, 0.03, '#cbb99c', M.RENDER, 'btdlr');
    for (const q of [0.28, -0.12, -0.52, -0.92]) m.box(f, 0, y + q, 0, L, y + q + 0.07, 0.02, '#a8a294', M.PLAIN, 'btdlr');
    m.box(f, -0.05, y + 0.7, -0.4, L + 0.05, y + 0.84, 0.07, trim, M.PLAIN); bar(b, a, e);
    for (const s of [0.05, 0.95]) { const v = f.at(L * s, y + 0.8, -0.15), w = f.at(L * (s < 0.5 ? 0.45 : 0.55), y + 0.8, -0.15); if (a !== C) pipes(m, v, w, 0.55, '#7f8a88', 2); }
  }
  const g = (f: Frame, x: number) => { const p = f.at(x, 0, 0.6); return ground(p[0], p[2]); }, nw = wall(B, A), ne = wall(D, C), n = wall(C, B);
  louvre(m, nw, 6.6, 8, g(nw, 7) + 0.5, y - 1.1, '#8a857b', 0.03); louvre(m, nw, 3.4, 4.8, g(nw, 4) + 0.5, y - 1.1, '#8a857b', 0.03);
  louvre(m, ne, 10.6, 12.2, g(ne, 11.4) + 0.6, y - 1, '#77736c', 0.03); m.box(ne, 5.6, g(ne, 7) - 0.3, 0.03, 9, y - 0.95, 0.07, '#5e6064', M.PLAIN, 'bd');
  for (let x = 5.7; x < 9; x += 0.55) m.box(ne, x, g(ne, 7), 0.07, x + 0.06, y - 0.95, 0.12, '#a19d92', M.PLAIN, 'btd');
  m.box(n, 1.2, g(n, 1.7) - 0.3, 0.03, 2.2, g(n, 1.7) + 2.1, 0.08, '#5d5557', M.PLAIN, 'bd');
  // The press: two cast cheeks, rollers between
  for (const z of [-160.7, -158.7]) { m.box(new Frame(170.7, y, z, 1, 0), -1, 0, -0.16, 1, 2.3, 0.16, '#8f6c5c', M.PLAIN, 'd'); m.box(new Frame(170.7, y, z, 1, 0), -1.25, 0, -0.26, 1.25, 0.45, 0.26, '#a5806a', M.PLAIN, 'd'); }
  for (const h of [0.75, 1.35, 1.95]) m.rod([170.7, y + h, -160.6], [170.7, y + h, -158.8], 0.33, 0.33, '#5a4c4b', 9);
  m.box(new Frame(170.7, y, -159.7, 1, 0), -0.75, 2.3, -1.1, 0.75, 2.65, 1.1, '#9a7564', M.PLAIN, 'd');
  const green: [number, number, number][] = [[142, 160, 92], [116, 142, 84], [165, 178, 104]];
  const shrub = (x: number, z: number, r: number, h: number, k: number) => b.leaves.clump([x, y + h * 0.5, z], [r, h * 0.6, r], k, 0.42, green, b.rand, 0.6);
  for (let t = 0; t <= 1; t += 0.09) { shrub(162 + 2 * t, -159.6 - 11.6 * t, 0.42, 0.6, 9); shrub(163.6 + 2 * t, -159 - 11.6 * t, 0.42, 0.6, 9); }
  for (let t = 0; t <= 1; t += 0.1) shrub(158.4 + 5 * t, -163.4 + 3.4 * t, 0.55, 1, 16);
  for (const [x, z, r] of [[161.6, -156.2, 1.1], [164.2, -151.4, 1], [167.4, -152.2, 0.9], [159.6, -159, 0.8], [172, -164.6, 0.6], [175.6, -161, 0.6]]) shrub(x, z, r, r * 1.6, Math.round(r * 40));
  b.solids.push({ p: rim, top: y + 0.7 });
}

/** The lawn, the gravel promenade and the sea wall between the works and the harbour. */
function* shore(b: Brush) {
  const { chunks, leaves, rand } = b, line: P2[] = [[230.6, -208.6], [232.2, -212.5], [200.6, -243.4], [197.2, -239.5], [178.8, -253.9]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], e = line[i], f = wall(a, e), L = long(a, e), n = Math.ceil(L / 8.7), m = chunks.at((a[0] + e[0]) / 2, (a[1] + e[1]) / 2);
    m.box(f, 0, -23, -0.5, L, -20.02, 0, '#c9b48e', M.STONE, 'd'); m.box(f, 0, -20.02, -0.62, L, -19.86, 0.06, '#dccfb0', M.RENDER, 'd');
    if (L > 20) for (let k = 0; k < n; k++) { const p = f.at((L * (k + 0.5)) / n, -19.9, -0.35); m.box(new Frame(...p, f.ux, f.uz), -0.22, 0, -0.18, 0.22, 0.34, 0.18, '#8a7f70', M.PLAIN, 'd'); }
    bar(b, a, e);
  }
  yield;
  // Brick paving where the street gives out
  const m = chunks.at(202, -222); strip(m, 196.8, -217.4, 206.4, -228.2, 7.4, '#b98a76', M.BRICK, 0.03);
  for (const [x, z, a] of [[210.6, -223.4, -0.8], [219.4, -214.6, -0.8], [192.6, -238.6, -0.8]] as const) { bench(chunks.at(x, z), x, z, a, 1.8, '#b98f62', '#5a5f62'); block(b, x, z, 0.8, 0.8); }
  const grass = ['#a5ad72', '#c0bd84', '#7f945e'];
  for (let k = 0; k < 9; k++) { spill(b, 207.6 + k * 1.7, -223.2 + k * 1.5, 0.45, [1, 0.55, 0.8], grass, 22, 0.42); if (k < 7) spill(b, 201.6 + k * 2.6, -211 + k * 2.75 - 1.6, 0.6, [1, 0.8, 1], ['#7a9660', '#93a86c', '#667f58'], 24, 0.42); }
  yield;
  // The children's corner
  const g = chunks.at(216, -176.4), y = ground(216, -176.4) + 0.05;
  lid(g, Array.from({ length: 16 }, (_, i): P2 => [216 + Math.cos(i * 0.3927) * 4.3, -176.4 + Math.sin(i * 0.3927) * 4.3]), y, '#7f9d70');
  for (const [x, z] of [[214.6, -175.6], [216.2, -175.2], [214.9, -177.1], [216.5, -176.7]]) g.rod([x, y, z], [x, y + 2, z], 0.05, 0.05, '#c9a14c', 5);
  g.box(new Frame(215.5, y, -176.1, 1, 0.1), -0.9, 1, -0.8, 0.9, 1.1, 0.8, '#5b8a94', M.PLAIN); g.poly([[216.5, y + 1.1, -176.6], [216.5, y + 1.1, -175.6], [218.6, y + 0.15, -175.8], [218.6, y + 0.15, -176.8]], '#d06a4e', M.PLAIN);
  // Strappy grasses along Walumil Street
  for (let k = 0; k < 17; k++) { const x = 195.4 + k * 1.45, z = -160.3 + k * 0.19, tall = k % 3; leaves.clump([x, ground(x, z) + 0.6 + tall * 0.3, z - (k % 2) * 0.8], [0.95, 0.7 + tall * 0.3, 0.8], 24, 0.42, [[164, 172, 106], [128, 148, 88], [196, 186, 128]], rand, 0.6); }
}

/** Red discs that turn cars away from under the bridge, the lamps, and lines on the road. */
function signs(b: Brush) {
  const { chunks } = b;
  for (const [x, z] of [[165.2, -186.2], [172.4, -181.7], [162.6, -174.4]]) {
    const m = chunks.at(x, z), y = postSign(m, x, z, 2.75), f = new Frame(x, y, z, 0.731, 0.682);
    m.box(f, -0.24, 1.98, 0.03, 0.24, 2.3, 0.045, '#f3f1ea', M.PLAIN, 'b'); b.signs.add(f, 0, 2, 0.05, 0.44, 0.27, 'NO ENTRY', '#f3f1ea', '#3b3c40', true);
    const g = disc(m, x, z, Math.atan2(0.682, 0.731), y + 2.6, 0.27, '#c8434a', '#f3f1ea'); m.box(g, -0.17, -0.045, 0.04, 0.17, 0.045, 0.055, '#f6f3ec', M.PLAIN, 'b');
  }
  for (const [x, z] of [[164, -174.7], [148.4, -158], [192.3, -160.2]]) { // black heritage posts
    const m = chunks.at(x, z), y = ground(x, z);
    m.rod([x, y - 0.1, z], [x, y + 1, z], 0.13, 0.11, '#3c4147', 8); m.rod([x, y + 1, z], [x, y + 5, z], 0.055, 0.045, '#3c4147', 6);
    m.rod([x, y + 5.05, z], [x, y + 5.4, z], 0.1, 0.18, '#f0e6c2', 6); m.rod([x, y + 5.4, z], [x, y + 5.7, z], 0.24, 0.03, '#3c4147', 6);
  }
  const m = chunks.at(164, -182);
  strip(m, 153.9, -170.5, 157.8, -167.1, 3.4, '#b99584', M.BRICK, 0.028);
  for (const s of [31, 34, 47, 50, 63]) for (let k = 0; k < 4; k++) { const t = wall(W.s, W.e).at(s, 0, 2.7 + k * 0.85); strip(chunks.at(t[0], t[2]), t[0], t[2], t[0] + 0.55, t[2] - 0.62, 0.42, '#f3f0e6', M.MARK, 0.034); }
  strip(m, 167.4, -186.2, 170.7, -183.2, 0.18, '#f3f0e6', M.MARK, 0.034); strip(m, 169.5, -188.5, 172.8, -185.5, 0.18, '#f3f0e6', M.MARK, 0.034);
}

export const FACTORY: Part = {
  marks: [
    { x: 160, z: -181.5, at: 'The Palmolive works' }, { x: 183, z: -174, at: 'The Palmolive works' },
    { x: 176, z: -192, at: 'The Colgate Palmolive bridge' },
  ],
  plans: [{ p: [W.s, W.e, W.n, W.w], c: '#dcd6c8' }, { p: [E.w, E.s, E.e, E.n], c: '#e3e6e4' }],
  grounds: [{ at: 'Colgate foreshore', p: [[193, -219], [200, -212], [219, -194], [222, -165], [229, -170], [229, -206], [232, -212.5], [200.6, -243.4], [178.8, -253.9], [166, -243], [178, -232]] }],
  // Level all along the sea wall, whatever the shore does behind it
  decks: [
    { level: 1, p: [[178.8, -253.9], [197.2, -239.5], [200.6, -243.4], [232.2, -212.5], [230.5, -211], [227.7, -213.8], [221.6, -219.1], [218.7, -221.9], [215.4, -224.2], [211.8, -226.3], [208.1, -228.2], [204.5, -230.2], [201.1, -232.4], [197.6, -234.5], [194.6, -237.3], [192.3, -238.7], [188.7, -240.5], [186.1, -243.7], [183.4, -246.8], [180.5, -249.4], [177.8, -252.6]], line: [[178, -252, -19.93], [232, -210, -19.93]] },
  ],
  patches: [
    { k: 'grass', p: [[196, -219.6], [204, -229.4], [196, -238], [178, -253], [156, -231], [147.8, -206.4], [154, -206.6], [177.6, -232.6], [192.8, -218.6]] },
    { k: 'grass', p: [[200.8, -214], [208.8, -225.6], [220.7, -215], [225, -203], [224, -186], [219, -157], [196, -160.2], [194, -165], [219.4, -193.6]] },
    { k: 'gravel', p: [[178.8, -253.9], [197.2, -239.5], [200.6, -243.4], [232.2, -212.5], [230.4, -207], [227.4, -200], [226.4, -188], [224.6, -176], [223, -165], [221, -165.4], [222.4, -177], [224, -190], [224.6, -204], [220.7, -214], [214.5, -221.4], [204.6, -230.2], [196, -238.4], [177.2, -253]] },
    { k: 'pave', p: [[145.9, -165.5], [192.4, -217.7], [196, -219.8], [201, -215], [199.7, -210.2], [173.6, -182.8], [170.4, -180.4], [150, -160]] },
    { k: 'pave', p: [[173.6, -182.8], [192.4, -165.4], [194.6, -160.4], [190, -162.6], [171, -180.6]] },
  ],
  trees: [
    [172.6, -181.4, 3.6, 'leafy', 174, -179.8], [180.8, -174.6, 2.6, 'leafy', 182, -173.6], [188.8, -166.8, 2.4, 'leafy', 190.4, -166], [163.4, -176, 2.8, 'leafy', 164.6, -173.6], [170.4, -172, 2.8, 'leafy', 171.6, -170.4], [178, -164.4, 2, 'leafy', 178.6, -163],
    // the foreshore
    [173.6, -235.4, 3, 'palm'], [164, -224.4, 2.6, 'palm'], [160, -216, 2.4, 'palm'], [186.4, -229.4, 2.2, 'palm'], [196.4, -223, 2, 'palm'], [202.4, -215.8, 1.9, 'palm'], [154.6, -227.4, 5, 'fig'], [163.4, -238, 4.4, 'leafy'], [171.6, -245.6, 4.6, 'leafy'], [148.4, -211.4, 3.4, 'leafy'],
    [208.6, -223.8, 1.1, 'shrub'], [221.6, -210.6, 1.2, 'shrub'], [222.6, -205.4, 1.1, 'shrub'], [229.8, -199, 2.6, 'leafy'], [235, -203.4, 4.6, 'fig'], [240, -199.6, 3.8, 'leafy'], [221.6, -181, 2.8, 'leafy'], [220.8, -173.6, 3.4, 'gum'], [220.6, -167.4, 3, 'leafy'], [228.4, -188, 2, 'leafy'], [228, -181, 2, 'leafy'], [227.4, -174.6, 2, 'leafy'], [226.6, -167.6, 2.2, 'leafy'], [226, -160.6, 2, 'leafy'], [212, -163, 2.4, 'leafy'], [204, -164, 2.4, 'leafy'],
  ],
  *build(b) {
    const w = [W.s, W.e, W.n, W.w], e = [E.w, E.s, E.e, E.n];
    yield* face(b, W.s, W.e, 12, BLUE, { stack: [1, 5, 9], blank: [0] });
    foot(b, W.s, W.e, 12, ['', 'g', 'l', 'd', 'w', 'c', 'w', 'p', 'p', 'w', 'c', 'w'], BLUE); yield;
    yield* face(b, W.w, W.s, 3, BLUE, { arch: [1], pair: [0, 2], ends: false });
    yield* face(b, W.e, W.n, 3, BLUE, { arch: [1] }); foot(b, W.e, W.n, 3, ['p', 'p', 'p'], BLUE);
    yield* face(b, W.n, W.w, 11, BLUE, { stack: [2, 7] });
    yield* face(b, E.w, E.s, 4, SLATE, { stack: [1] }); foot(b, E.w, E.s, 4, ['w', 'l', 'l', 'w'], SLATE); yield;
    yield* face(b, E.n, E.w, 6, SLATE); foot(b, E.n, E.w, 6, ['p', 'e', 'p', 'p', 'w', 'e'], SLATE); yield;
    yield* face(b, E.s, E.e, 6, SLATE, { stack: [4] }); foot(b, E.s, E.e, 6, ['w', 'w', 'p', 'p', 'w', 'w'], SLATE); yield;
    yield* face(b, E.e, E.n, 4, SLATE, { stack: [1, 2] }); foot(b, E.e, E.n, 4, ['p', 'p', 'p', 'p'], SLATE); yield;
    yield* roofs(b);
    for (const x of [16.9, 28.4, 57.9]) { const r = wall(W.s, W.e), p = r.at(x, 0, 0.24), g = ground(p[0], p[2]); b.chunks.at(p[0], p[2]).rod([p[0], g, p[2]], [p[0], EAVE - 0.4, p[2]], 0.07, 0.07, '#dfe2e2', 5); }
    palmolive(b); bridge(b); yield;
    court(b); yield;
    podium(b); yield;
    yield* shore(b);
    signs(b);
    hedge(b, 219.8, -158.4, 222.6, -165.6, 1.3, ['#8b9660', '#a3a86c', '#74865a']);
    b.solids.push({ p: w, top: EAVE }, { p: e, top: EAVE });
  },
};
