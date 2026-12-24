import { arched, awning, balcony, bays, blind, crest, door, dormer, dutch, gable, glass, hipOver, lean, plate, prism, railing, ROOFS, sash, STOREY, turn, voussoirs, type RoofSpec } from './kit';
import { Frame, mixHex, type Mesher } from './mesher';
import { chance, setOut } from './fit';
import { front } from './parade';
import { M } from './shaders';
import type { Signs } from './signs';
import type { House, Special } from './town';

/** What a one-off front gets to work with. x runs along the front, z out to the street, y up from the floor. */
export interface Site {
  m: Mesher; f: Frame; h: House; w: number; d: number; lo: number; eave: number; signs: Signs; trim: string; pitch: number;
  /** Ground level at a spot on the plan, measured from the floor. */
  g: (x: number, z: number) => number;
}
type Plan = [number, number][];

/** The plan with one front corner sliced off: positive cuts the right-hand corner, negative the left. */
export const corner = (w: number, d: number, cut = 0): Plan =>
  cut > 0 ? [[0, 0], [w - cut, 0], [w, -cut], [w, -d], [0, -d]] : cut < 0 ? [[-cut, 0], [w, 0], [w, -d], [0, -d], [0, cut]] : [[0, 0], [w, 0], [w, -d], [0, -d]];
/** A wall's frame between two points of a plan. */
const face = (f: Frame, [ax, az]: [number, number], [bx, bz]: [number, number]) => {
  const a = f.at(ax, 0, az), b = f.at(bx, 0, bz);
  return { g: Frame.wall(a[0], a[2], b[0], b[2], f.oy), len: Math.hypot(bx - ax, bz - az) };
};
const spec = (c: string, kind: number, trim: string): RoofSpec => ({ c, kind, trim, wall: trim, wallKind: M.BOARD, over: 0.2, side: 0.1 });

/** Buildings drawn from the ground up. Each returns how high its walls stand above the floor. */
export const WHOLE: Partial<Record<Special, (s: Site) => number>> = {
  /** 212: the café on the corner of Ann Street, with its balcony hung round three sides of the footpath. */
  cafe({ m, f, h, w, d, lo }) {
    const cut = h.cut!, eave = 6.35, iron = '#7f8b8a', dark = '#463d39', plan = corner(w, d, cut), kind = ROOFS[h.rk];
    prism(m, f, plan, lo, eave, h.wc, M.RENDER);
    hipOver(m, f, plan, eave, 0.62, 0.08, h.rc, kind, iron);
    const C = face(f, plan[1], plan[2]), A = face(f, plan[2], plan[3]);
    bays(m, f, 0.1, w - cut - 0.1, 0, 'dvv', { trim: dark, door: '#33302f', dark });
    bays(m, f, 0.1, w - cut - 0.1, STOREY, 'ff', { trim: dark, door: dark, dark: '#3d4346', up: true });
    door(m, C.g, C.len / 2, 0, 0, '#b8894f', '#8d6a42', 0.95);
    bays(m, C.g, 0, C.len, STOREY, 'f', { trim: dark, door: dark, dark: '#3d4346', up: true });
    bays(m, A.g, 0.1, A.len, 0, 'vvdb', { trim: dark, door: '#33302f', dark });
    bays(m, A.g, 0.1, A.len, STOREY, 'fwf', { trim: dark, door: dark, dark: '#3d4346', up: true });
    const E = balcony(m, f, [[0, 0], plan[1], plan[2], [w, -d + 0.4]], { d: 1.15, y: STOREY, iron, every: 2.4, lace: true, fascia: 0.3, roof: { c: h.rc, kind, y: eave, drop: 0.5, over: 0.2 } });
    // Striped canvas either side of the corner door, and the picture sign between them.
    blind(m, E[0].g, E[0].len - 2.7, E[0].len - 0.05, STOREY - 0.3, 0.9, 0, '#a3a3a4');
    blind(m, E[2].g, 0.05, 2.8, STOREY - 0.3, 0.9, 0, '#a3a3a4');
    m.box(E[1].g, E[1].len / 2 - 0.72, STOREY - 1.2, -0.06, E[1].len / 2 + 0.72, STOREY - 0.42, 0, '#767a7b', M.RENDER);
    m.blob(E[1].g.at(E[1].len / 2, STOREY - 0.86, 0.02), [0.36, 0.2, 0.05], '#d9a95c', 3, 0.1, 9);
    for (const x of [2.4, 5.9]) dormer(m, A.g, x, -1.2, -3.6, eave + 1.45, spec(h.rc, kind, '#dccfa8'));
    return eave;
  },
  /** 214: the pale house on the other corner, black door on the splay, scrolled gables over the balcony. */
  splay({ m, f, h, w, d, lo, g }) {
    const cut = h.cut!, k = -cut, eave = 6.3, iron = '#45494d', plan = corner(w, d, cut), kind = ROOFS[h.rk], white = '#f7eedb';
    prism(m, f, plan, lo, eave, h.wc, M.RENDER);
    hipOver(m, f, plan, eave, 0.6, 0.1, h.rc, kind, '#6d6a66');
    const C = face(f, plan[4], plan[0]), A = face(f, plan[3], plan[4]), lift = (x: number) => Math.max(0, g(x, 0.4));
    const o = { trim: white, door: '#3a3d42', dark: '#33373c', sill: '#f3f0e8' };
    bays(m, f, k + 0.1, w, 0, 'b.d', { ...o, lift });
    bays(m, f, k + 0.1, 5.6, STOREY, 'ww', { ...o, up: true, high: 1.9 });
    door(m, C.g, C.len / 2, 0, 0, '#26282c', '#3a3d42', 0.98);
    bays(m, C.g, 0, C.len, STOREY, 'f', { ...o, dark: white });
    bays(m, A.g, 0.3, A.len, 0, 'bb', { ...o, lift: (x) => Math.max(0, g(0, x - d)) });
    bays(m, A.g, 0.3, A.len, STOREY, 'ww', { ...o, up: true, high: 1.9 });
    balcony(m, f, [[0, -d + 0.6], plan[4], plan[0], [6, 0]], { d: 1.1, y: STOREY, iron, rail: M.BARS, every: 2.5, lace: true, fascia: 0.42, roof: { c: h.rc, kind, y: eave - 0.1, drop: 0.42, over: 0.15 } });
    dutch(m, f, 4.3, eave - 0.2, 4.4, 2.9, 0.04, white, '#e6dcc6', true);
    dutch(m, A.g, A.len * 0.45, eave - 0.2, 4.4, 2.9, 0.04, white, '#e6dcc6', true);
    m.box(f, k, STOREY + 0.05, 0, w, STOREY + 0.2, 0.06, white, M.PLAIN, 'b');
    return eave;
  },
  /** The old post office at Queens Place: two storeys of pale sandstone with red doors, and one of them on the splay. */
  postoffice({ m, f, h, w, d, lo, g }) {
    const cut = h.cut!, band = 3.45, top = 6.95, stone = h.wc, pale = mixHex(stone, '#ffffff', 0.3), dark = '#39403f', red = h.door!, plan = corner(w, d, cut);
    prism(m, f, plan, lo, top, stone, M.RENDER);
    hipOver(m, f, plan, top - 0.5, 0.12, -0.2, h.rc, ROOFS[h.rk], '#8f979a');
    const [Q, C, S] = [0, 1, 2].map((i) => face(f, plan[i], plan[i + 1]));
    for (const { g: q, len } of [Q, C, S]) {
      m.box(q, -0.03, lo, 0, len + 0.03, 0.42, 0.05, mixHex(stone, '#a8977a', 0.35), M.STONE, 'bd');
      m.box(q, -0.05, band, 0, len + 0.05, band + 0.17, 0.13, pale, M.PLAIN, 'b');
      m.box(q, -0.1, top - 0.36, 0, len + 0.1, top - 0.16, 0.2, pale, M.PLAIN, 'b');
      m.box(q, 0, top - 0.2, -0.3, len, top + 0.2, 0.05, stone, M.RENDER, 'd');
      m.box(q, -0.06, top + 0.16, -0.34, len + 0.06, top + 0.28, 0.12, pale, M.PLAIN);
    }
    // White shutters behind small dark panes, on a deep sill.
    const panes = (q: Frame, x: number, y: number, W: number, H: number, nx: number, ny: number, blooms?: boolean) => {
      m.box(q, x - W / 2 - 0.06, y - 0.05, 0, x + W / 2 + 0.06, y + H + 0.05, 0.04, dark, M.PLAIN, 'b');
      m.box(q, x - W / 2, y, 0.03, x + W / 2, y + H, 0.055, '#e6e5dc', M.BOARD, 'b');
      for (let i = 1; i < nx; i++) m.box(q, x - W / 2 + (W * i) / nx - 0.018, y, 0.05, x - W / 2 + (W * i) / nx + 0.018, y + H, 0.08, dark, M.PLAIN, 'btd');
      for (let i = 1; i < ny; i++) m.box(q, x - W / 2, y + (H * i) / ny - 0.018, 0.05, x + W / 2, y + (H * i) / ny + 0.018, 0.08, dark, M.PLAIN, 'b');
      m.box(q, x - W / 2 - 0.16, y - 0.22, 0, x + W / 2 + 0.16, y - 0.05, 0.2, pale, M.PLAIN, 'b');
      if (!blooms) return;
      m.box(q, x - W / 2 - 0.05, y - 0.05, 0.1, x + W / 2 + 0.05, y + 0.13, 0.3, '#4c4a42', M.PLAIN, 'b');
      for (let i = 0; i < 6; i++) m.blob(q.at(x - W / 2 + (W * (i + 0.5)) / 6, y + 0.2, 0.24), [0.12, 0.12, 0.1], i % 2 ? '#c8404c' : '#7d9a5e', i, 0.2, 6);
    };
    panes(Q.g, 1.2, 1, 0.82, 1.75, 2, 4); panes(Q.g, 1.2, 4.35, 0.85, 1.6, 2, 4, true);
    door(m, Q.g, 3.35, 0.05, 0, red, pale, 1);
    panes(Q.g, 3.35, 3.72, 1.05, 2.5, 3, 6);
    railing(m, Q.g.at(2.75, 3.72, 0.2), Q.g.at(3.95, 3.72, 0.2), 0.9, '#2f3334', M.BARS);
    panes(Q.g, 6.4, 0.72, 2.5, 2.3, 6, 5); panes(Q.g, 6.4, 4.3, 1.3, 1.75, 3, 4, true);
    door(m, C.g, C.len / 2, 0.05, 0, red, pale, 1.45);
    for (const s of [-0.36, 0.36]) glass(m, C.g, C.len / 2 + s - 0.2, 1.05, C.len / 2 + s + 0.2, 1.95, 0.135);
    m.box(C.g, C.len / 2 - 0.72, 4.45, 0, C.len / 2 + 0.72, 6.05, 0.05, mixHex(stone, '#8d836a', 0.2), M.STONE, 'b');
    m.box(C.g, C.len / 2 - 0.85, 4.28, 0, C.len / 2 + 0.85, 4.45, 0.18, pale, M.PLAIN, 'b');
    panes(S.g, 1.3, 0.72, 1.7, 2.3, 4, 4); panes(S.g, 3.45, 0.85, 1.05, 2.05, 3, 4);
    panes(S.g, 1.3, 4.35, 0.9, 1.65, 2, 4); panes(S.g, 3.45, 4.35, 1.1, 1.65, 3, 4, true);
    // Barred windows into the basement, where the footpath drops away.
    for (const [x, W] of [[1.3, 0.8], [3.45, 1.3]]) {
      const y = g(w, -cut - x) + 0.12;
      if (y < -0.24) { m.box(S.g, x - W / 2, y, 0, x + W / 2, -0.08, 0.05, '#3f4240', M.PLAIN, 'b'); for (let i = 0; i <= 7; i++) m.rod(S.g.at(x - W / 2 + (W * i) / 7, y, 0.08), S.g.at(x - W / 2 + (W * i) / 7, -0.08, 0.08), 0.014, 0.014, '#6d6f6a', 4); }
    }
    return top;
  },
  /** The lean-to beside the glass-fronted house, its roof sliding down towards the hedge. */
  leanto({ m, f, h, w, d, lo }) {
    const y0 = 4.7, y1 = 2.9;
    m.poly([f.at(0, lo, 0), f.at(w, lo, 0), f.at(w, y1, 0), f.at(0, y0, 0)], h.wc, M.BOARD, [0, lo, w, lo, w, y1, 0, y0]);
    m.poly([f.at(w, lo, 0), f.at(w, lo, -d), f.at(w, y1, -d), f.at(w, y1, 0)], h.wc, M.BOARD);
    m.poly([f.at(w, lo, -d), f.at(0, lo, -d), f.at(0, y0, -d), f.at(w, y1, -d)], h.wc, M.BOARD);
    m.poly([f.at(-0.05, y0 + 0.1, 0.2), f.at(w + 0.25, y1 - 0.1, 0.2), f.at(w + 0.25, y1 - 0.1, -d), f.at(-0.05, y0 + 0.1, -d)], h.rc, M.IRON);
    m.rod(f.at(-0.05, y0 + 0.08, 0.2), f.at(w + 0.25, y1 - 0.12, 0.2), 0.07, 0.07, '#4a5056', 5);
    sash(m, f, 0.62, 2.55, 0.62, 0.7, 0, '#3c4248');
    sash(m, f, 1.45, 1.6, 0.6, 0.62, 0, '#3c4248');
    return y1;
  },
  /** 20–26 Gladstone Street: orange flats standing on piers over their parking, turquoise glass on the balconies. */
  piers({ m, f, h, w, d, lo, g }) {
    const y0 = 2.45, eave = 8.2, open = 6.6, pier = mixHex(h.wc, '#8a4a34', 0.15);
    m.box(f, 0, y0, -d, w, eave, 0, h.wc, M.BRICK, 'td');
    m.box(f, open, lo, -d, w, y0, 0, h.wc, M.BRICK, 'td');
    m.box(f, -0.04, y0 - 0.14, -d - 0.04, w + 0.04, y0 + 0.08, 0.05, '#ece6d8', M.PLAIN);
    for (const [x, z] of [[0, 0], [2.9, 0], [5.6, 0], [0, -d / 2], [2.9, -d / 2], [0, -d + 0.6]]) m.box(f, x + 0.02, lo, z - 0.62, x + 0.62, y0 - 0.14, z - 0.02, pier, M.BRICK, 'td');
    hipOver(m, f, corner(w, d), eave, 0.36, 0.55, h.rc, ROOFS[h.rk], '#efe9dc');
    const L = face(f, [0, -d], [0, 0]), o = { trim: '#eef0ee', door: h.door!, dark: '#6d747a' };
    for (const s of [0, 1]) {
      const y = y0 + s * 2.85 - 0.1;
      bays(m, L.g, 0.4, L.len - 0.4, y, 'www', { ...o, high: 1.6, panes: 2 });
      bays(m, f, 0.4, 4.6, y + 0.1, 'v', o);
      for (let x = 6; x + 3 < w; x += 3.4) bays(m, f, x, x + 3, y, s ? 'wp' : 'pw', { ...o, high: 1.5, panes: 2 });
      const G = balcony(m, f, [[-0.1, 0], [4.7, 0]], { d: 1.15, y: y + 0.1, iron: '#7fb9b6', rail: M.PLAIN, railc: '#8ccfc9', edge: '#f1ece0', fascia: 0.2 });
      m.rod(G[0].g.at(0, y, 0), G[0].g.at(0, y + 2.75, 0), 0.04, 0.04, '#e8e4da', 6);
    }
    for (let x = open + 1; x + 2.6 < w; x += 3.4) if (g(x + 1.5, 0.5) < 0.6) bays(m, f, x, x + 2.6, 0, 'w', { ...o, high: 1.3 });
    return eave;
  },
  /** 1 Stephen Street's garage, with a garden terrace on its roof. */
  terrace({ m, f, h, w, d, lo }) {
    const y = 3;
    m.box(f, 0, lo, -d, w, y, 0, h.wc, M.RENDER, 'd');
    m.box(f, -0.05, y - 0.1, -d - 0.05, w + 0.05, y + 0.1, 0.08, mixHex(h.wc, '#ffffff', 0.25), M.RENDER);
    m.box(f, 2.7, lo, 0, 7.1, 2.35, 0.05, '#4c3f3b', M.BOARD, 'bd');
    for (const q of [0.55, 1.15, 1.75]) for (let i = 0; i < 6; i++) m.box(f, 2.82 + i * 0.72, q, 0.04, 3.42 + i * 0.72, q + 0.42, 0.075, '#5b4c47', M.PLAIN, 'b');
    door(m, f, 1.4, 0, 0, '#4c3f3b', h.wc, 0.9);
    railing(m, f.at(0.1, y + 0.1, -0.15), f.at(w - 0.1, y + 0.1, -0.15), 0.95, '#33363a', M.BARS);
    return y;
  },
  /** A white carport on the lane, open at the front. */
  carport({ m, f, h, w, d, lo, g }) {
    for (const [x, z] of [[0.1, -0.1], [w - 0.1, -0.1], [0.1, -d + 0.1], [w - 0.1, -d + 0.1]]) m.box(f, x - 0.07, lo, z - 0.07, x + 0.07, 2.5, z + 0.07, '#f2efe6', M.PLAIN, 'td');
    m.box(f, -0.2, 2.45, -d, w + 0.2, 2.72, 0.2, h.wc, M.IRON);
    m.poly([f.at(0, g(0, -d) - 0.1, -d), f.at(w, g(w, -d) - 0.1, -d), f.at(w, 1.9, -d), f.at(0, 1.9, -d)], '#f2efe6', M.LATTICE, [0, 0, w, 0, w, 2, 0, 2]);
    m.poly([f.at(w, g(w, 0) - 0.1, 0), f.at(w, g(w, -d) - 0.1, -d), f.at(w, 1.7, -d), f.at(w, 1.7, 0)], '#f2efe6', M.LATTICE, [0, 0, d, 0, d, 2, 0, 2]);
    return 2.7;
  },
};

/** Fronts added to an ordinary body and roof. */
export const FACES: Partial<Record<Special, (s: Site) => void>> = {
  /** Shops down below, each as its table says, and rooms over them. */
  shops({ m, f, h, w, signs, trim }) {
    const { deck, awn } = h, up = deck?.y ?? STOREY, ink = '#f7f1df', num = /^\d+\w*/.exec(h.at ?? '')?.[0];
    if (awn) awning(m, f, w, h, signs);
    for (const s of h.fronts ?? []) front(m, f, s.from * w, s.to * w, s);
    if (h.sign && !awn) signs.add(f, w / 2, up - 0.46, deck ? deck.d + 0.05 : 0.12, Math.min(w * 0.8, 4.6), 0.42, h.sign, h.shop!, ink);
    if (num) signs.add(f, w - 0.17, 1.9, 0.14, 0.26, 0.19, num, '#f6f1e4', '#33424a', true);
    if (h.up) bays(m, f, 0.12, w - 0.12, up, h.up, { trim, door: h.door!, dark: h.dark, up: true, hood: h.wall === 'render' && !deck, high: deck ? 1.75 : undefined });
    if (!deck) m.box(f, 0, STOREY + 0.18, 0, w, STOREY + 0.34, 0.07, trim, M.PLAIN, 'b');
  },
  /** 3A Colgate Avenue: pale terraces on a podium that rises as the street falls, with garages underneath. */
  row({ m, f, h, w, lo, eave, g }) {
    const deep = 1.9, rail = '#56616b', pale = mixHex(h.wc, '#ffffff', 0.35), n = Math.round(w / 6.2), b = w / n, o = { trim: '#f6f6f1', door: h.door!, dark: '#f2f2ec' };
    m.box(f, 0, lo, 0, w, -0.02, deep, pale, M.RENDER, 'bd');
    m.box(f, -0.03, -0.24, 0, w + 0.03, 0, deep + 0.05, '#f4f3ee', M.PLAIN, 'b');
    m.box(f, 0, eave - 0.05, -0.24, w, eave + 0.5, 0.03, h.wc, M.RENDER, 'd');
    m.box(f, -0.05, eave + 0.46, -0.3, w + 0.05, eave + 0.6, 0.13, pale, M.PLAIN);
    lean(m, f, 0, w, 3.15, deep + 0.15, 0.5, '#cdd2d5', rail);
    for (let k = 0; k < n; k++) {
      // Neighbours mirror each other, so their stairs come down side by side.
      const x0 = k * b, flip = k % 2 === 1, at = (u: number) => x0 + (flip ? b - u : u), sx = at(1.35);
      bays(m, f, x0 + 0.1, x0 + b - 0.1, 0, flip ? 'fd' : 'df', o);
      bays(m, f, x0 + 0.1, x0 + b - 0.1, STOREY + 0.15, 'www', { ...o, up: true, high: 1.65, panes: 2 });
      crest(m, f, at(b * 0.36), eave + 0.55, 2.5, (k + (h.n ?? 0)) % 2 ? 'arch' : 'tri', h.wc, pale);
      for (const u of [0.12, 0.55, 2.15, b - 0.12]) m.box(f, at(u) - 0.06, 0, deep - 0.14, at(u) + 0.06, 2.7, deep - 0.02, rail, M.PLAIN, 'td');
      // The porch: its own little gable over the head of the stairs.
      const p = f.at(sx - 1, 0, deep + 0.3), F = new Frame(p[0], p[1], p[2], f.ux, f.uz);
      gable(m, turn(F, 2), deep + 0.3, 2, 2.72, 0.75, { c: '#cdd2d5', kind: M.IRON, trim: rail, wall: '#eef0ee', wallKind: M.PLAIN, over: 0.08, side: 0.12 });
      const [r0, r1] = [at(2.15), at(b)].sort((p0, p1) => p0 - p1);
      railing(m, f.at(r0, 0, deep - 0.06), f.at(r1, 0, deep - 0.06), 0.95, rail, M.BARS);
      const drop = -g(sx, deep + 1.6), steps = Math.max(2, Math.ceil(drop / 0.18)), run = Math.min(0.28, 2.5 / steps), rise = drop / steps;
      for (let i = 1; i < steps; i++) m.box(f, sx - 0.62, lo, deep + (i - 1) * run, sx + 0.62, -i * rise, deep + i * run, i % 2 ? '#bb6f52' : '#b0664b', M.PLAIN, 'bd');
      for (const s of [-0.68, 0.68]) {
        const a = f.at(sx + s, 0, deep), e = f.at(sx + s, -drop, deep + (steps - 1) * run);
        railing(m, a, e, 0.95, rail, M.BARS); m.rod([e[0], e[1] - 0.1, e[2]], [e[0], e[1] + 1.02, e[2]], 0.05, 0.05, rail, 5);
      }
      // Where there is height enough, a pierced garage door beside them.
      const gx = at(b * 0.67), y = g(gx, deep);
      if (y < -2.1) {
        m.box(f, gx - 1.5, y, deep - 0.05, gx + 1.5, -0.42, deep + 0.05, '#d6d3c8', M.PLAIN, 'bd');
        m.box(f, gx - 1.42, y, deep, gx + 1.42, -0.5, deep + 0.07, '#4a4845', M.PLAIN, 'bd');
        for (const q of [0, 1, 2, 3]) { const a = y + ((-0.5 - y) * q) / 4 + 0.05, e = y + ((-0.5 - y) * (q + 1)) / 4 - 0.05; m.poly([f.at(gx - 1.4, a, deep + 0.09), f.at(gx + 1.4, a, deep + 0.09), f.at(gx + 1.4, e, deep + 0.09), f.at(gx - 1.4, e, deep + 0.09)], '#d6d3c8', M.LATTICE, [0, a * 2, 5.6, a * 2, 5.6, e * 2, 0, e * 2]); }
      }
    }
  },
  /** 201 Darling Street round the corner in Queens Place: charcoal render over a sandstone plinth. */
  charcoal({ m, f, w, lo, eave }) {
    const dark = '#2b2d32', x1 = w * 0.62, stone = '#d6c0a8';
    m.box(f, 0, lo, 0, w, 0.95, 0.12, stone, M.STONE, 'bd');
    const pane = (x: number, y: number, W: number, H: number, n: number) => { m.box(f, x - W / 2 - 0.07, y - 0.07, 0, x + W / 2 + 0.07, y + H + 0.07, 0.05, dark, M.PLAIN, 'b'); for (let i = 0; i < n; i++) glass(m, f, x - W / 2 + (W * i) / n + 0.03, y, x - W / 2 + (W * (i + 1)) / n - 0.03, y + H, 0.065); };
    pane(x1 * 0.43, 1.35, 2.9, 1.9, 3);
    lean(m, f, 0.1, x1, 4.75, 0.75, 0.4, '#3c3e45', dark);
    for (let k = 0; k < 4; k++) pane(x1 * (0.17 + k * 0.21), 5.25, 0.85, 1.45, 1);
    m.rod(f.at(x1 - 0.12, -0.2, 0.1), f.at(x1 - 0.12, 4, 0.1), 0.06, 0.06, dark, 6);
    pane(w * 0.8, 3, 1.9, 1.6, 3); pane(w * 0.8, 5.7, 1.9, 1.6, 3);
    for (const x of [0.72, 0.88]) { m.box(f, w * x - 0.5, 0.35, 0.02, w * x + 0.5, 2.15, 0.09, dark, M.PALING, 'b'); }
    for (let x = 0.3; x < w; x += 0.55) m.blob(f.at(x, eave + 0.36, -0.12), [0.34, 0.2, 0.2], x % 1.1 < 0.55 ? '#9ab35a' : '#86a254', Math.round(x * 9), 0.25, 6);
  },
  /** 196: the grocer's on the corner of Stephen Street, wrapped in a two-storey steel verandah. */
  papajoe({ m, f, h, w, d, lo, eave, signs }) {
    const dark = '#3b4047', steel = '#4f565e';
    m.box(f, 0.3, 0, 0, w - 1, 2.75, 0.04, '#2f3236', M.PLAIN, 'bd');
    for (let i = 0; i < 3; i++) glass(m, f, 0.45 + i * 1.85, 0.05, 2.15 + i * 1.85, 2.6, 0.06, M.SHOP);
    setOut(m, f, 3.2, w - 1.1, { c: dark, goods: ['crates', 'buckets'], fit: 'fruit' }, { doors: [], clear: [] }, undefined, chance(f, 3));
    bays(m, f, 0.2, w - 0.6, STOREY, 'fwf', { trim: dark, door: dark, dark, up: true });
    const E = balcony(m, f, [[0, -d - 7.6], [0, 0], [w + 0.05, 0]], { d: 2.2, y: STOREY, iron: steel, rail: M.BARS, foot: lo, every: 3.3, fascia: 0.24, roof: { c: h.rc, kind: M.IRON, y: eave - 0.12, drop: 0.5, over: 0.2 } });
    // Boards below the balcony, lettered in white.
    const sign = (e: { g: Frame; len: number }, a: number, b: number) => {
      m.box(e.g, a, STOREY - 1.12, -0.05, b, STOREY - 0.26, 0.01, '#3f454c', M.PLAIN);
      signs.add(e.g, (a + b) / 2, STOREY - 0.98, 0.03, b - a - 0.3, 0.6, h.sign!, '#3f454c', '#f3efe4');
    };
    for (let i = 0; i < 3; i++) sign(E[1], 0.06 + (i * E[1].len) / 3, ((i + 1) * E[1].len) / 3 - 0.06);
    sign(E[0], E[0].len - 3.1, E[0].len - 0.06);
  },
  /** 206–208: one long house under a crimson roof, planted balcony over a sandstone street front. */
  redrow({ m, f, h, w, eave, signs, g }) {
    const dark = '#33383d', o = { trim: dark, door: '#3d2f2e', dark };
    m.box(f, 0, STOREY, 0, w, eave, 0.03, '#8d918f', M.BOARD, 'b');
    bays(m, f, 0.2, w - 0.2, 0, 'wdwdvd', { ...o, lift: (x) => g(x, 0.4) + 0.12 });
    bays(m, f, 0.2, w - 0.2, STOREY, 'wfwwfwfw', { ...o, up: true, z: 0.03 });
    balcony(m, f, [[0.05, 0], [w - 0.05, 0]], { d: 1.15, y: STOREY, iron: '#4a5054', rail: M.BARS, timber: true, every: 2, fascia: 0.3, edge: '#575c60', roof: { c: h.rc, kind: M.IRON, y: eave - 0.02, drop: 0.45, over: 0.2 } });
    for (let k = 0; k < 3; k++) dormer(m, f, w * (0.17 + 0.32 * k), -1.05, -3.5, eave + 0.62, { ...spec(h.rc, M.IRON, '#b4343d') });
    signs.add(f, w * 0.72, g(w * 0.72, 0.4) + 1.7, 0.05, 1.1, 0.26, h.sign!, '#4a3a33', '#e9dcc0');
  },
  /** The white house with a scrolled gable, next to the corner. */
  scroll({ m, f, w, eave, trim, h, g }) {
    const o = { trim: '#8f979c', door: h.door!, sill: trim };
    bays(m, f, 0.2, w - 0.2, 0, 'wd', { ...o, lift: (x) => Math.max(-0.2, g(x, 0.4)) });
    for (const x of [0, w - 0.34]) m.box(f, x, 0, 0, x + 0.34, eave + 0.5, 0.12, trim, M.RENDER, 'bd');
    m.box(f, 0, STOREY + 0.1, 0, w, STOREY + 0.28, 0.1, trim, M.PLAIN, 'b');
    sash(m, f, w / 2, STOREY + 0.75, 1.15, 1.8, 0, o.trim, { panes: 2, hood: true, sill: trim });
    for (const s of [-1, 1]) plate(m, f, Array.from({ length: 10 }, (_, i): [number, number] => [w / 2 + s * w * 0.3 + Math.cos(i * 0.628) * 0.24, STOREY + 1.7 + Math.sin(i * 0.628) * 0.24]), 0, 0.05, '#7b8c9a');
    m.box(f, -0.05, eave, -0.2, w + 0.05, eave + 0.16, 0.18, trim, M.PLAIN);
    dutch(m, f, w / 2, eave + 0.1, w * 0.86, 2.7, 0.06, h.wc, trim, true);
  },
  /** North side: the blue-grey house with the big glazed room and a tall curved gable. */
  glazed({ m, f, h, w, lo, eave }) {
    const dark = '#3c4248', X = [0, w * 0.29, w * 0.71, w], pale = mixHex(h.wc, '#ffffff', 0.16);
    m.box(f, 0, lo, 0, w, 1.05, 0.16, pale, M.BOARD, 'bd');
    m.box(f, X[1], 1.05, 0, X[2], 3.5, 0.03, '#50575e', M.PLAIN, 'bd');
    glass(m, f, X[1] + 0.95, 1.7, X[2] - 0.6, 3, 0.05, M.SHOP);
    for (const [a, b] of [[X[0], X[1]], [X[2], X[3]]]) {
      m.box(f, a + 0.12, 1.1, 0, b - 0.12, 3.5, 0.06, dark, M.PLAIN, 'bd');
      glass(m, f, a + 0.2, 1.2, b - 0.2, 2.9, 0.075, M.SHOP);
      glass(m, f, a + 0.2, 2.96, b - 0.2, 3.42, 0.075);
      glass(m, f, a + 0.16, 5.35, b - 0.16, 6, 0.05);
    }
    for (let i = 0; i < 4; i++) m.blob(f.at(X[1] + 0.35 + i * 0.52, 2.85 + (i % 2) * 0.25, 0.14), [0.09, 0.09, 0.09], '#fff3d6', i, 0, 6);
    m.box(f, 0, 3.5, 0, w, 3.72, 0.14, dark, M.PLAIN, 'b');
    railing(m, f.at(X[1], 1.08, 0.12), f.at(X[2], 1.08, 0.12), 0.5, dark, M.BARS);
    arched(m, f, w / 2, 3.95, 1.9, 2, 0.04, dark, { rise: 0.28, bars: 2 });
    m.box(f, w / 2 - 0.95, 4.95, 0.1, w / 2 + 0.95, 5.65, 0.16, '#e9ecea', M.BOARD, 'b');
    for (const s of [-1, 1]) m.box(f, w / 2 + s * 1.2 - 0.17, 3.9, 0.02, w / 2 + s * 1.2 + 0.17, 5.95, 0.08, '#e9ecea', M.BOARD, 'b');
    for (const x of X) m.box(f, Math.max(-0.015, x - 0.09), lo, 0, Math.min(w + 0.015, x + 0.09), eave + 0.1, 0.24, dark, M.PLAIN, 'bd');
    m.box(f, -0.05, eave - 0.1, -0.2, w + 0.05, eave + 0.08, 0.26, dark, M.PLAIN);
    dutch(m, f, w / 2, eave, w * 0.74, 2.5, 0.06, '#c2b0a8', dark);
  },
  /** North side: a pair with great half-round windows, a loggia above, and twin curved gables. */
  halfround({ m, f, h, w, lo, eave }) {
    const dark = '#3a3f45', wing = '#6c727a', b = (w - 1) / 2;
    m.box(f, 0.5, lo, 0, w - 0.5, 0.95, 0.07, mixHex(h.wc, '#ffffff', 0.1), M.RENDER, 'bd');
    for (const k of [0, 1]) {
      const x = 0.5 + b * (k + 0.5);
      arched(m, f, x, 1, 2.75, 2, 0.03, dark, { spokes: 5, kind: M.SHOP });
      m.box(f, x - 0.18, 3.42, 0, x + 0.18, 3.86, 0.08, '#cfe2ea', M.PLAIN, 'b');
      m.box(f, x - b / 2 + 0.1, 4.45, 0, x + b / 2 - 0.1, 5.85, 0.03, '#4a3d3c', M.PLAIN, 'b');
      for (const s of [-0.28, 0.28]) glass(m, f, x + s * b - 0.6, 4.5, x + s * b + 0.6, 5.75, 0.05);
      m.box(f, x - b / 2, 4.3, 0, x + b / 2, 4.46, 0.18, '#e6e3da', M.PLAIN, 'b');
      m.box(f, x - b / 2, 5.85, 0, x + b / 2, 6.05, 0.3, dark, M.PLAIN, 'b');
      dutch(m, f, x, eave - 0.1, b * 0.88, 2.3, 0.06, '#c4b4ac', '#8f959a');
    }
    m.box(f, w / 2 - 0.12, lo, 0, w / 2 + 0.12, eave, 0.16, wing, M.PLAIN, 'bd');
    for (const x of [0, w - 0.5]) { m.box(f, x, lo, 0, x + 0.5, eave + 0.3, 0.55, wing, M.RENDER, 'bd'); m.blob(f.at(x + 0.25, eave + 0.55, 0.2), [0.2, 0.28, 0.2], '#8b8f92', 2, 0, 7); }
  },
  /** North side: near-black, with two storeys of dark-framed glass between plum piers. */
  darkglass({ m, f, h, w, lo, eave }) {
    const dark = '#2f3338';
    for (let k = 0; k < 3; k++) {
      const a = 0.45 + (k * (w - 0.9)) / 3, b = a + (w - 0.9) / 3;
      m.box(f, a + 0.05, 0.1, 0, b - 0.05, 5.7, 0.05, dark, M.PLAIN, 'bd');
      for (const [p, q] of [[0.7, 2.6], [2.7, 3.3], [3.6, 5.6]]) glass(m, f, a + 0.12, p, b - 0.12, q, 0.07, p < 2.6 ? M.SHOP : M.GLASS);
      m.box(f, a, lo, 0, a + 0.1, eave, 0.14, dark, M.PLAIN, 'bd');
    }
    for (const x of [0, w - 0.45]) m.box(f, x, lo, 0, x + 0.45, eave + 0.3, 0.4, '#54434a', M.RENDER, 'bd');
    m.box(f, -0.05, eave + 0.2, -0.2, w + 0.05, eave + 0.36, 0.44, dark, M.PLAIN);
    dutch(m, f, w * 0.6, eave + 0.1, w * 0.5, 1.9, 0.05, h.wc, '#6b727a');
  },
  /** 191: three sandstone arches with a blue door in the middle and French doors onto an iron balcony. */
  arches({ m, f, w, lo, eave }) {
    const red = '#8c2c36', stone = '#dcc49a', dark = '#2f2b2b';
    m.box(f, -0.02, lo, 0, w + 0.02, 1.28, 0.05, red, M.RENDER, 'bd');
    for (const [x, ww, hh, blue] of [[w * 0.2, 2.05, 2.75, 0], [w * 0.51, 1.45, 2.8, 1], [w * 0.79, 1.7, 2.7, 0]]) {
      const y = blue ? 0.05 : 0.38;
      voussoirs(m, f, x, y, ww + 0.1, hh, 0.035, stone, 0.34);
      arched(m, f, x, y, ww, hh, 0.05, dark, blue ? { door: '#2f4a94' } : { bars: 2, kind: M.SHOP });
    }
    const y = 3.75;
    bays(m, f, 0.4, w - 0.4, y, 'fff', { trim: dark, door: dark, dark: '#4d2c2b', up: true });
    balcony(m, f, [[-0.05, 0], [w + 0.05, 0]], { d: 0.95, y, iron: '#36383a', every: 2.9, fascia: 0.2, corbels: '#2f3032', roof: { c: '#8f8d84', kind: M.IRON, y: 6.75, drop: 0.32, over: 0.15 } });
    for (let x = 0.3; x < w; x += 0.62) m.box(f, x - 0.05, eave - 0.3, 0, x + 0.05, eave - 0.04, 0.42, '#3a3b3d', M.PLAIN, 'bt');
    // Dressed stones up the far corner of the plain painted wing beside it.
    for (let i = 0, q = lo; q < eave - 0.5; i++, q += 0.42) m.box(f, w + 2.8 - (i % 2 ? 0.5 : 0.3), q, 0, w + 2.83, q + 0.4, 0.05, i % 3 ? stone : '#c9a978', M.RENDER, 'b');
  },
  /** The red-brick flats on the other corner of Stephen Street: garages below, two decks of balconies above. */
  garages({ m, f, w, eave, signs }) {
    const white = '#ece7da';
    bays(m, f, 0.1, w - 0.1, 0.1, 'ggg', { trim: '#6e4a3e', door: '#4a3630', dark: '#4e3932' });
    for (const y of [2.55, 5.25]) {
      m.box(f, 0, y - 0.12, 0, w, y + 0.1, 1.05, white, M.RENDER, 'b');
      railing(m, f.at(0.1, y + 0.1, 0.98), f.at(w - 0.1, y + 0.1, 0.98), 0.9, '#54524f', M.BARS);
      for (const [a, b] of [[0.5, 3.9], [6.1, 9.6]]) {
        m.box(f, a - 0.08, y + 0.15, 0, b + 0.08, y + 2.3, 0.06, white, M.PLAIN, 'b');
        for (let i = 0; i < 3; i++) glass(m, f, a + ((b - a) * i) / 3 + 0.04, y + 0.25, a + ((b - a) * (i + 1)) / 3 - 0.04, y + 2.2, 0.075);
      }
    }
    m.box(f, -0.1, eave - 0.14, 0, w + 0.1, eave + 0.04, 1.15, white, M.PLAIN, 'b');
    signs.add(f, w / 2, 1.7, 0.07, 0.4, 0.26, '190', white, '#3a4440', true);
  },
  /** 188–190: stone below, a long boarded balcony above, and a steel-framed room on the roof. */
  boarded({ m, f, h, w, lo, eave }) {
    const dark = '#3c3834', timber = '#5d4638';
    m.box(f, 0, lo, 0, w, 2.85, 0.05, h.wc, M.STONE, 'bd');
    bays(m, f, 0.2, w - 0.2, 0, 'dwwdww', { trim: '#cbb98f', door: '#3d3431', dark, z: 0.05, sill: '#e4d6b4' });
    bays(m, f, 0.2, w - 0.2, 2.95, 'fwfwf', { trim: dark, door: dark, dark, up: true });
    balcony(m, f, [[0, 0], [w, 0]], { d: 1.25, y: 2.95, iron: dark, rail: M.BOARD, railc: timber, edge: timber, timber: true, every: 2.7, high: 1.05, fascia: 0.2, roof: { c: '#57524d', kind: M.IRON, y: eave - 0.05, drop: 0.35 } });
    const y = eave + 0.2, steel = '#454b51';
    m.box(f, 0.4, eave, -7.4, 5.2, y + 2.4, -3.2, '#d9dbd8', M.BOARD, 'd');
    glass(m, f, 1, y + 0.2, 4.6, y + 2, -3.15);
    for (const x of [0.2, 5.2]) for (const z of [-0.4, -3.2]) m.box(f, x - 0.07, eave, z - 0.07, x + 0.07, y + 2.7, z + 0.07, steel, M.PLAIN, 'd');
    for (const z of [-0.4, -3.2]) m.box(f, 0.13, y + 2.55, z - 0.07, 5.27, y + 2.72, z + 0.07, steel, M.PLAIN);
    for (let i = 0; i <= 6; i++) { const x = 0.2 + (i * 5) / 6; m.box(f, x - 0.05, y + 2.56, -3.2, x + 0.05, y + 2.7, -0.4, steel, M.PLAIN); }
    railing(m, f.at(0.2, y, -0.4), f.at(5.2, y, -0.4), 1, steel, M.BARS);
  },
  /** 216: a little gabled house with a dark timber balcony over the footpath. */
  porch({ m, f, h, w, lo, trim }) {
    bays(m, f, 0.3, w - 0.3, 0, 'wdw', { trim, door: h.door! });
    bays(m, f, 1.2, w - 1.2, 2.9, 'f', { trim, door: h.door!, dark: trim, up: true });
    balcony(m, f, [[0.9, 0], [w - 0.9, 0]], { d: 1.3, y: 2.9, iron: '#4d3d33', rail: M.BARS, timber: true, foot: lo, every: 2.4, brace: '#4d3d33' });
  },
  /** 4 Stephen Street: the old Pacific hotel, butter yellow, with blue-grey lace. */
  pacific({ m, f, h, w, d, lo, eave, signs }) {
    const gold = '#dfb055', blue = '#6f8896', cream = '#f1e3bd', L = face(f, [0, -d], [0, 0]).g;
    const o = { trim: blue, door: blue, dark: blue, sill: cream };
    bays(m, f, 2.4, w - 0.2, 0, 'vdv', o);
    bays(m, f, 0.4, w - 0.4, 3.45, 'fwf', { ...o, up: true });
    signs.add(f, 1.25, 2.25, 0.02, 1.7, 0.24, 'PACIFIC', h.wc, '#8d7446');
    bays(m, L, 0.6, d - 0.5, 3.45, 'wwwww', { ...o, up: true, high: 1.55 });
    bays(m, L, 0.6, d - 0.5, 0, 'wppdv', o);
    balcony(m, f, [[0.1, 0], [w - 0.1, 0]], { d: 2, y: 3.45, iron: blue, post: gold, edge: gold, timber: true, brace: blue, foot: lo, every: 2.9, fascia: 0.34, high: 1.05, roof: { c: '#9aa09c', kind: M.IRON, y: 6.75, drop: 0.5, over: 0.2 } });
    // Cornice and parapet, stepping up to a pediment on each face of the corner, with urns.
    const urn = (g: Frame, x: number, y: number) => { m.box(g, x - 0.16, y, -0.24, x + 0.16, y + 0.24, 0.08, cream, M.PLAIN, 'd'); m.blob(g.at(x, y + 0.44, -0.08), [0.17, 0.2, 0.17], cream, 1, 0, 8); m.blob(g.at(x, y + 0.7, -0.08), [0.06, 0.12, 0.06], cream, 1, 0, 6); };
    for (const [g, len, near] of [[f, w, 1.55], [L, d, d - 1.55]] as [Frame, number, number][]) {
      m.box(g, 0, eave, -0.26, len, eave + 0.72, 0.02, h.wc, M.RENDER, 'd');
      m.box(g, -0.1, eave - 0.1, -0.1, len + 0.1, eave + 0.08, 0.2, cream, M.PLAIN);
      m.box(g, -0.08, eave + 0.68, -0.32, len + 0.08, eave + 0.84, 0.14, cream, M.PLAIN);
      m.box(g, near - 1.5, eave + 0.8, -0.3, near + 1.5, eave + 1.4, 0.06, h.wc, M.RENDER, 'd');
      m.box(g, near - 1.6, eave + 1.34, -0.34, near + 1.6, eave + 1.5, 0.16, cream, M.PLAIN);
      crest(m, g, near, eave + 1.5, 1.9, 'tri', h.wc, cream);
      for (const x of [near - 1.35, near + 1.35, g === f ? len - 0.25 : 0.25]) urn(g, x, x === near - 1.35 || x === near + 1.35 ? eave + 1.5 : eave + 0.84);
      m.box(g, 0, 3.2, 0, len, 3.36, 0.07, cream, M.PLAIN, 'b');
    }
  },
  /** 1 Stephen Street: a cream gable with blue woodwork, a lattice balcony and a rose-pink ledge. */
  trellis({ m, f, w, d, lo }) {
    const blue = '#4f7ea3', rose = '#bf7a79', cane = '#eee3c8', o = { trim: blue, door: blue, dark: blue };
    bays(m, f, 0.7, 2.5, 0.2, 'f', o);
    m.box(f, 2.9, 0.55, 0, 6, 2.55, 0.08, blue, M.PLAIN, 'b');
    for (let i = 0; i < 3; i++) glass(m, f, 3.05 + i * 0.97, 0.7, 3.95 + i * 0.97, 2.42, 0.095, M.SHOP);
    bays(m, f, 6.2, w - 0.2, 0.2, 'f', o);
    bays(m, f, 3.4, w - 0.8, 3.3, 'f', o);
    balcony(m, f, [[2.7, 0], [w - 0.15, 0]], { d: 1, y: 3.25, iron: blue, rail: M.LATTICE, railc: cane, edge: rose, timber: true, fascia: 0.28, high: 1.05 });
    const R = turn(f, w);
    // The lane wall is blank but for one tall recess.
    const L = face(f, [0, -d], [0, 0]).g;
    m.box(L, d - 3.9, lo, 0, d - 2.9, 3.1, 0.03, '#a88c78', M.RENDER, 'bd');
    for (const [g, len] of [[f, w], [R, d], [L, d]] as [Frame, number][]) m.box(g, 0, lo, 0, len, 0.14, 0.09, rose, M.RENDER, 'bd');
  },
  /** 3 Stephen Street: white weatherboard, dormers looking over the lane, a dark hood along the front. */
  barn({ m, f, h, w, eave, pitch }) {
    const dark = '#3e4851', o = { trim: '#f4f1e8', door: h.door!, dark, sill: '#f4f1e8' };
    bays(m, f, 0.2, w - 0.2, 0, 'wdw', o);
    sash(m, f, w * 0.3, STOREY + 0.6, 0.95, 1.5, 0, o.trim, { panes: 2, box: true });
    sash(m, f, w * 0.7, STOREY + 0.6, 0.95, 1.5, 0, o.trim, { panes: 2, box: true });
    m.poly([f.at(-0.1, 2.62, 1.3), f.at(w + 0.1, 2.62, 1.3), f.at(w + 0.1, 3.05, 0), f.at(-0.1, 3.05, 0)], dark, M.IRON);
    m.box(f, -0.1, 2.4, 1.24, w + 0.1, 2.64, 1.3, dark, M.PLAIN);
    for (const x of [0.05, w / 2, w - 0.05]) m.box(f, x - 0.05, -0.4, 1.18, x + 0.05, 2.5, 1.28, '#f4f1e8', M.PLAIN, 'td');
    const R = turn(f, w);
    for (const x of [2.6, 7.6]) dormer(m, R, x, -0.6, -2.6, eave + pitch * 0.6, spec(h.rc, ROOFS[h.rk], '#eceeec'));
  },
  /** 16 Gladstone Street: pale green boards, a dark timber balcony and a roller door on the lane. */
  lane({ m, f, h, w, lo, eave }) {
    const dark = '#3c4443', o = { trim: dark, door: '#39403f', dark };
    // The roller door comes right down to the lane, below the floor of the house.
    m.box(f, 0.2, lo, 0, 2.86, 1.98, 0.05, '#eef0ea', M.PLAIN, 'bd');
    m.box(f, 0.3, lo, 0.04, 2.76, 1.88, 0.09, h.door!, M.BOARD, 'bd');
    bays(m, f, 3, w - 0.1, 0, 'wd', o);
    bays(m, f, 0.1, w - 0.1, 2.85, 'fwf', { ...o, up: true });
    balcony(m, f, [[0, 0], [w, 0]], { d: 0.95, y: 2.85, iron: dark, rail: M.BARS, timber: true, every: 2.2, fascia: 0.26, roof: { c: h.rc, kind: M.IRON, y: eave - 0.2, drop: 0.3 } });
  },
  /** The twins at Ann and Gladstone: raised verandahs over the garage, paired gablets in the roof. */
  twin({ m, f, h, w, lo, eave, trim }) {
    const deck = 1.45, white = '#f3f1ea', x0 = w - 3.1;
    m.box(f, 0, lo, 0, w, -0.28, deck, h.wc, M.RENDER, 'bd');
    m.box(f, x0, lo, deck, x0 + 2.5, -0.42, deck + 0.05, mixHex(h.wc, '#2f3338', 0.4), M.BOARD, 'bd');
    bays(m, f, 0.2, w - 0.2, 0, 'dww', { trim, door: h.door! });
    balcony(m, f, [[0, 0], [w, 0]], { d: deck, y: 0, iron: white, rail: M.BARS, timber: true, every: w / 2, fascia: 0.28, roof: { c: '#dfe3e2', kind: M.IRON, y: 2.98, drop: 0.35 } });
    for (const x of [w * 0.29, w * 0.71]) {
      dormer(m, f, x, 0.16, -2.4, eave - 0.75, spec(h.rc, M.IRON, white));
      m.box(f, x - 0.62, 3.05, 0, x + 0.62, eave - 0.6, 0.15, white, M.BOARD, 'b');
    }
  },
  /** Grey boards over a cream wall, with steel posts between. */
  clad({ m, f, w, eave, lo, signs }) {
    m.box(f, -0.05, 2.75, -0.05, w + 0.05, eave, 0.12, '#8b8d90', M.PALING, 'b');
    for (const x of [0.12, w * 0.36, w * 0.68, w - 0.12]) m.box(f, x - 0.12, lo, 0, x + 0.12, 2.8, 0.1, '#5b5e62', M.PLAIN, 'bd');
    signs.add(f, w * 0.84, 1.35, 0.03, 1.15, 0.2, 'NO PARKING', '#a9ada6', '#3c4146');
  },
};
