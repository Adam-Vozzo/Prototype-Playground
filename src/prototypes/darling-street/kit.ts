import { roadAt } from './land';
import { Frame, Mesher, mixHex, rng, type V3 } from './mesher';
import { M } from './shaders';
import type { Signs } from './signs';
import type { House, Wall } from './town';

export const WALLS: Record<Wall, number> = { render: M.RENDER, brick: M.BRICK, board: M.BOARD, stone: M.STONE };
export const ROOFS = { iron: M.IRON, tile: M.TILE, slate: M.SLATE, flat: M.RENDER } as const;
export const PLINTH = '#cdb58c', STOREY = 3.1;

// ── Openings ────────────────────────────────────────────────────────────────
let room = 0;
export function glass(m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, z: number, kind: number = M.GLASS) {
  const r = 1 + (room = (room + 17) % 61);
  m.poly([f.at(x0, y0, z), f.at(x1, y0, z), f.at(x1, y1, z), f.at(x0, y1, z)], '#8fa3b0', kind, [r + 0.02, 0, r + 0.98, 0, r + 0.98, 1, r + 0.02, 1]);
}

export interface Sash { panes?: number; sill?: string; shutters?: string; hood?: boolean; box?: boolean }
/** A double-hung sash window standing just proud of the wall. */
export function sash(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, z: number, trim: string, o: Sash = {}) {
  const a = x - w / 2, b = x + w / 2;
  m.box(f, a - 0.09, y - 0.04, z, b + 0.09, y + h + 0.09, z + 0.06, trim, M.PLAIN, 'b');
  glass(m, f, a, y + 0.03, b, y + h, z + 0.075);
  m.box(f, a, y + h * 0.5 - 0.03, z + 0.06, b, y + h * 0.5 + 0.03, z + 0.1, trim, M.PLAIN, 'b');
  for (let i = 1; i < (o.panes ?? 1); i++) {
    const px = a + (w * i) / o.panes!;
    m.box(f, px - 0.016, y, z + 0.06, px + 0.016, y + h, z + 0.09, trim, M.PLAIN, 'btd');
  }
  m.box(f, a - 0.15, y - 0.13, z, b + 0.15, y - 0.04, z + 0.17, o.sill ?? '#e4d9c0', M.PLAIN, 'b');
  if (o.hood) m.box(f, a - 0.16, y + h + 0.09, z, b + 0.16, y + h + 0.2, z + 0.16, o.sill ?? '#e4d9c0', M.PLAIN, 'b');
  if (o.shutters) for (const s of [a - 0.36, b + 0.1]) m.box(f, s, y, z, s + 0.26, y + h, z + 0.05, o.shutters, M.BOARD, 'b');
  if (o.box) {
    m.box(f, a - 0.05, y - 0.32, z + 0.1, b + 0.05, y - 0.08, z + 0.34, '#a8583c', M.PLAIN, 'b');
    const r = rng(Math.round(x * 91 + y * 7));
    for (let i = 0; i < 5; i++) m.blob(f.at(a + (w * (i + 0.5)) / 5, y - 0.02 + r() * 0.06, z + 0.23), [0.15, 0.13, 0.13], r() < 0.5 ? '#d8627a' : r() < 0.5 ? '#6f9457' : '#f1d06a', i, 0.3, 5);
  }
}

/** Front door with a fanlight, a step and a brass knob. */
export function door(m: Mesher, f: Frame, x: number, y: number, z: number, c: string, trim: string, w = 0.92) {
  const a = x - w / 2, b = x + w / 2;
  m.box(f, a - 0.1, y, z, b + 0.1, y + 2.62, z + 0.07, trim, M.PLAIN, 'bd');
  m.box(f, a, y + 0.02, z + 0.06, b, y + 2.1, z + 0.11, c, M.PLAIN, 'bd');
  const deep = mixHex(c, '#1c1a20', 0.24);
  for (const [lo, hi] of [[0.2, 0.92], [1.08, 1.95]])
    for (const s of [0, 1]) {
      const px = a + 0.1 + s * (w / 2 - 0.03);
      m.box(f, px, y + lo, z + 0.1, px + w / 2 - 0.17, y + hi, z + 0.125, deep, M.PLAIN, 'btd');
    }
  glass(m, f, a, y + 2.18, b, y + 2.55, z + 0.08);
  m.blob(f.at(b - 0.09, y + 1.02, z + 0.15), [0.045, 0.045, 0.045], '#e4b04a', 1, 0, 5);
  m.box(f, a - 0.22, y - 0.3, z, b + 0.22, y + 0.02, z + 0.36, PLINTH, M.STONE, 'bd');
}

/** Stall riser, plate glass, transoms and a recessed-looking door. */
export function shopfront(m: Mesher, f: Frame, x0: number, x1: number, y: number, z: number, c: string, top = 2.75, doorAt = 0.5) {
  const w = x1 - x0, bays = Math.max(2, Math.round(w / 1.7)), bw = w / bays, d = Math.min(bays - 1, Math.floor(bays * doorAt));
  const lite = mixHex(c, '#ffffff', 0.16);
  m.box(f, x0 - 0.1, y + top, z, x1 + 0.1, y + top + 0.16, z + 0.16, lite, M.PLAIN, 'b');
  m.box(f, x0, y + top - 0.62, z + 0.02, x1, y + top - 0.55, z + 0.1, c, M.PLAIN, 'b');
  for (let i = 0; i <= bays; i++) m.box(f, x0 + i * bw - 0.05, y, z, x0 + i * bw + 0.05, y + top, z + 0.11, c, M.PLAIN, 'btd');
  for (let i = 0; i < bays; i++) {
    const a = x0 + i * bw + 0.05, b = a + bw - 0.1;
    glass(m, f, a, y + top - 0.55, b, y + top, z + 0.05);
    if (i === d) {
      m.box(f, a, y, z + 0.02, b, y + top - 0.62, z + 0.06, c, M.PLAIN, 'bd');
      glass(m, f, a + 0.14, y + 0.5, b - 0.14, y + top - 0.75, z + 0.075, M.SHOP);
      m.box(f, b - 0.22, y + 0.95, z + 0.07, b - 0.18, y + 1.25, z + 0.14, '#e4b04a', M.PLAIN, 'b');
    } else {
      m.box(f, a, y, z, b, y + 0.5, z + 0.09, c, M.PLAIN, 'bd');
      glass(m, f, a, y + 0.5, b, y + top - 0.62, z + 0.05, M.SHOP);
    }
  }
}

// ── Roofs ───────────────────────────────────────────────────────────────────
/** The same plan seen from its right-hand side. */
export const turn = (f: Frame, w: number) => {
  const o = f.at(w, 0, 0);
  return new Frame(o[0], o[1], o[2], f.uz, -f.ux);
};
export interface RoofSpec { c: string; kind: number; trim: string; wall: string; wallKind: number; over: number; side: number }

/** Ridge along x over a w × d plan whose front edge is z = 0. Returns the roof's height anywhere above the plan. */
export function gable(m: Mesher, f: Frame, w: number, d: number, y: number, pitch: number, s: RoofSpec) {
  const o = s.over, k = s.side, zm = -d / 2, yr = y + (pitch * d) / 2, ye = y - pitch * o;
  m.poly([f.at(-k, ye, o), f.at(w + k, ye, o), f.at(w + k, yr, zm), f.at(-k, yr, zm)], s.c, s.kind);
  m.poly([f.at(w + k, ye, -d - o), f.at(-k, ye, -d - o), f.at(-k, yr, zm), f.at(w + k, yr, zm)], s.c, s.kind);
  m.poly([f.at(0, y, -d), f.at(0, y, 0), f.at(0, yr, zm)], s.wall, s.wallKind);
  m.poly([f.at(w, y, 0), f.at(w, y, -d), f.at(w, yr, zm)], s.wall, s.wallKind);
  m.box(f, -k, ye - 0.13, o - 0.02, w + k, ye + 0.02, o + 0.09, s.trim, M.PLAIN);
  m.box(f, -k, ye - 0.13, -d - o - 0.09, w + k, ye + 0.02, -d - o + 0.02, s.trim, M.PLAIN);
  m.rod(f.at(-k, yr + 0.02, zm), f.at(w + k, yr + 0.02, zm), 0.08, 0.08, mixHex(s.c, '#fff8ea', 0.25), 5);
  for (const x of [-k, w + k]) {
    m.rod(f.at(x, ye - 0.02, o), f.at(x, yr - 0.02, zm), 0.07, 0.07, s.trim, 4);
    m.rod(f.at(x, ye - 0.02, -d - o), f.at(x, yr - 0.02, zm), 0.07, 0.07, s.trim, 4);
  }
  return (_x: number, z: number) => yr - pitch * Math.abs(z - zm);
}

export function hip(m: Mesher, f: Frame, w: number, d: number, y: number, pitch: number, s: RoofSpec) {
  const o = s.over, r = d / 2, yr = y + pitch * r, ye = y - pitch * o, a = Math.min(r, w / 2), b = Math.max(w - r, w / 2);
  const P = [f.at(-o, ye, o), f.at(w + o, ye, o), f.at(w + o, ye, -d - o), f.at(-o, ye, -d - o)] as V3[];
  const A = f.at(a, yr, -r), B = f.at(b, yr, -r);
  m.poly([P[0], P[1], B, A], s.c, s.kind);
  m.poly([P[1], P[2], B], s.c, s.kind);
  m.poly([P[2], P[3], A, B], s.c, s.kind);
  m.poly([P[3], P[0], A], s.c, s.kind);
  const cap = mixHex(s.c, '#fff8ea', 0.28);
  for (const [p, q] of [[P[0], A], [P[3], A], [P[1], B], [P[2], B], [A, B]] as [V3, V3][]) if (Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.2) m.rod(p, q, 0.08, 0.08, cap, 5);
  for (let i = 0; i < 4; i++) {
    const p = P[i], q = P[(i + 1) % 4], g = Frame.wall(p[0], p[2], q[0], q[2], p[1]);
    m.box(g, 0, -0.13, -0.02, Math.hypot(q[0] - p[0], q[2] - p[2]), 0.02, 0.09, s.trim, M.PLAIN);
  }
  return (x: number, z: number) => y + pitch * Math.max(0, Math.min(x, w - x, -z, d + z, r));
}

/** One slope, high at the front, falling to the back. */
export function skillion(m: Mesher, f: Frame, w: number, d: number, y: number, pitch: number, s: RoofSpec) {
  const o = s.over, k = s.side, yt = y + pitch * d;
  m.poly([f.at(w + k, y - pitch * o, -d - o), f.at(-k, y - pitch * o, -d - o), f.at(-k, yt + pitch * 0.1, 0.1), f.at(w + k, yt + pitch * 0.1, 0.1)], s.c, s.kind);
  m.poly([f.at(0, y, 0), f.at(w, y, 0), f.at(w, yt, 0), f.at(0, yt, 0)], s.wall, s.wallKind);
  m.poly([f.at(0, y, -d), f.at(0, y, 0), f.at(0, yt, 0)], s.wall, s.wallKind);
  m.poly([f.at(w, y, 0), f.at(w, y, -d), f.at(w, yt, 0)], s.wall, s.wallKind);
  m.box(f, -k, y - pitch * o - 0.12, -d - o - 0.08, w + k, y - pitch * o + 0.02, -d - o + 0.02, s.trim, M.PLAIN);
  m.box(f, -k, yt - 0.08, 0, w + k, yt + pitch * 0.1 + 0.02, 0.12, s.trim, M.PLAIN);
  return (_x: number, z: number) => yt + pitch * z;
}

export function chimney(m: Mesher, f: Frame, x: number, z: number, y0: number, top: number, c: string, kind: number) {
  m.box(f, x - 0.27, y0, z - 0.42, x + 0.27, top, z + 0.42, c, kind, 'd');
  m.box(f, x - 0.35, top - 0.24, z - 0.5, x + 0.35, top - 0.08, z + 0.5, mixHex(c, '#fff4e0', 0.35), M.PLAIN);
  m.box(f, x - 0.31, top - 0.08, z - 0.46, x + 0.31, top + 0.02, z + 0.46, c, M.PLAIN, 'd');
  for (const s of [-0.2, 0.2]) m.rod(f.at(x, top, z + s), f.at(x, top + 0.42, z + s), 0.12, 0.095, '#c4694a', 7);
}

/** A small gabled window sitting on the front slope. */
export function dormer(m: Mesher, f: Frame, x: number, z: number, back: number, y: number, s: RoofSpec, w = 1.15) {
  const h = w > 1.5 ? 1.5 : 1.25;
  m.box(f, x - w / 2, y - 0.5, back, x + w / 2, y + h, z, s.trim, M.BOARD, 'dtb');
  for (const e of w > 1.5 ? [-0.36, 0.36] : [0]) sash(m, f, x + e, y + 0.18, e ? 0.6 : 0.72, h - 0.33, z, s.trim);
  const o = f.at(x - w / 2, 0, z), g = new Frame(o[0], o[1], o[2], f.ux, f.uz);
  gable(m, turn(g, w), z - back, w, y + h, 0.75, { ...s, wall: s.trim, wallKind: M.BOARD, over: 0.14, side: 0.1 });
}

// ── Verandahs, balconies, awnings ───────────────────────────────────────────
export const lace = (m: Mesher, a: V3, b: V3, drop: number, c: string) => {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
  m.poly([[a[0], a[1] - drop, a[2]], [b[0], b[1] - drop, b[2]], b, a], c, M.LACE, [0, 0, l, 0, l, drop, 0, drop]);
};
/** Curls of iron where a post meets the frieze. */
export function bracket(m: Mesher, f: Frame, x: number, y: number, z: number, dir: number, c: string) {
  const r = 0.46;
  const p = [f.at(x, y, z), f.at(x, y - r, z), f.at(x + dir * r, y, z)];
  m.poly(dir > 0 ? p : [p[0], p[2], p[1]], c, M.LACE, [0, r, 0, 0, r, r]);
}
/** Corrugated iron that curls over at the front, bullnose fashion. */
export function bullnose(m: Mesher, f: Frame, x0: number, x1: number, y: number, z0: number, z1: number, drop: number, c: string, kind: number) {
  const pts: [number, number][] = [[0, 0], [0.62, 0.36], [0.88, 0.62], [1, 1]];
  for (let i = 0; i < 3; i++) {
    const [a, p] = pts[i], [b, q] = pts[i + 1], za = z0 + (z1 - z0) * a, zb = z0 + (z1 - z0) * b;
    m.poly([f.at(x0, y - drop * q, zb), f.at(x1, y - drop * q, zb), f.at(x1, y - drop * p, za), f.at(x0, y - drop * p, za)], c, kind);
  }
}

/** A plain slope of iron off a wall, with a gutter along its edge. */
export function lean(m: Mesher, f: Frame, x0: number, x1: number, y: number, out: number, drop: number, c: string, trim: string) {
  m.poly([f.at(x0, y - drop, out), f.at(x1, y - drop, out), f.at(x1, y, 0), f.at(x0, y, 0)], c, M.IRON);
  m.poly([f.at(x1, y - drop, out), f.at(x0, y - drop, out), f.at(x0, y - 0.03, 0), f.at(x1, y - 0.03, 0)], mixHex(trim, '#6a6460', 0.4), M.PLAIN);
  m.box(f, x0, y - drop - 0.09, out - 0.05, x1, y - drop + 0.03, out + 0.05, trim, M.PLAIN);
}

/** An iron hood over the footpath, held up on brackets. */
export function hood(m: Mesher, f: Frame, w: number, y: number, d: number, c: string, trim: string) {
  lean(m, f, -0.08, w + 0.08, y, d, 0.34, c, trim);
  for (let k = 0, n = Math.max(1, Math.round(w / 2.2)); k <= n; k++) {
    const x = 0.12 + ((w - 0.24) * k) / n;
    m.rod(f.at(x, y - 0.95, 0.03), f.at(x, y - 0.36, d - 0.1), 0.035, 0.035, trim, 4);
  }
}

/** A gabled wing that steps forward of the front: boarded, or half-timbered in black and white. */
export function wing(m: Mesher, f: Frame, lo: number, eave: number, g: NonNullable<House['gab']>[number], s: RoofSpec, wall: string, kind: number) {
  const out = g.out ?? 0.7, o = f.at(g.at, 0, out), F = new Frame(o[0], o[1], o[2], f.ux, f.uz), pitch = 0.62, y = eave - (g.low ?? 0), H = (g.w / 2) * pitch, fill = g.c ?? wall;
  m.box(F, 0, lo, -out - 0.2, g.w, y, 0, wall, kind, 'td');
  gable(m, turn(F, g.w), out + 3.4, g.w, y, pitch, { ...s, wall: fill, wallKind: g.c ? M.BOARD : kind, over: 0.32, side: 0.3 });
  if (g.tudor) for (let x = 0.35; x < g.w - 0.2; x += 0.46) {
    const top = H * (1 - Math.abs(x - g.w / 2) / (g.w / 2)) - 0.12;
    if (top > 0.12) m.box(F, x - 0.045, y, 0, x + 0.045, y + top, 0.045, g.tudor, M.PLAIN, 'btd');
  }
  if (g.c) m.box(F, 0, y - 0.1, 0, g.w, y + 0.06, 0.06, g.tudor ?? s.trim, M.PLAIN, 'b');
  return F;
}

export function verandah(m: Mesher, f: Frame, w: number, h: House, lo: number, eave: number) {
  const v = h.ver!, d = v.d, trim = h.trim ?? '#f4efe2', iron = v.iron ?? (v.lace ? mixHex(trim, '#ffffff', 0.2) : trim), kind = M.IRON;
  m.box(f, 0.02, lo, 0, w - 0.02, -0.005, d, v.base ?? '#c9a98c', v.base ? M.STONE : M.TILE, 'bd');
  const cols = w > 7.4 ? [0.14, w * 0.33, w * 0.67, w - 0.14] : w > 5.6 ? [0.14, w / 2, w - 0.14] : [0.14, w - 0.14];
  const z = d - 0.12, blade = !!v.bal && w < 7.4;
  const post = (y0: number, y1: number) => {
    if (v.wing) return; // the walls between the houses do the work
    for (const x of cols) {
      if (v.lace) m.rod(f.at(x, y0, z), f.at(x, y1, z), 0.055, 0.05, iron, 6);
      else m.box(f, x - 0.07, y0, z - 0.07, x + 0.07, y1, z + 0.07, iron, M.PLAIN, 'td');
    }
    if (v.lace && !v.iron) {
      lace(m, f.at(0.14, y1, z), f.at(w - 0.14, y1, z), 0.3, iron);
      cols.forEach((x, i) => {
        if (i < cols.length - 1) bracket(m, f, x, y1 - 0.3, z, 1, iron);
        if (i) bracket(m, f, x, y1 - 0.3, z, -1, iron);
      });
    }
  };
  if (v.bal) {
    const s = STOREY;
    post(0, s - 0.18);
    m.box(f, 0.012, s - 0.18, 0, w - 0.012, s, d, mixHex(trim, '#d8c9aa', 0.4), M.BOARD, 'b');
    m.box(f, 0.1, s + 0.92, z - 0.04, w - 0.1, s + 1, z + 0.04, iron, M.PLAIN);
    lace(m, f.at(0.12, s + 0.93, z), f.at(w - 0.12, s + 0.93, z), 0.9, iron);
    if (v.blind) m.box(f, 0.22, eave - 1.02, z, w - 0.22, eave - 0.6, z + 0.05, v.blind, M.PALING);
    post(s, eave - 0.62);
    m.box(f, 0.02, eave - 0.64, z - 0.05, w - 0.02, eave - 0.52, z + 0.08, trim, M.PLAIN);
    bullnose(m, f, -0.02, w + 0.02, eave - 0.06, 0, d + 0.18, 0.56, v.c, kind);
  } else {
    post(0, 2.5);
    m.box(f, 0.02, 2.48, z - 0.05, w - 0.02, 2.6, z + 0.08, trim, M.PLAIN);
    if (v.rail) railing(m, f.at(0.1, 0.02, z), f.at(w - 0.1, 0.02, z), 0.95, v.rail[1], v.rail[0] === 'lattice' ? M.LATTICE : M.BARS);
    if (v.drop) m.box(f, w * 0.62, 0.85, z - 0.02, w - 0.24, 2.48, z + 0.02, v.drop, M.PLAIN);
    if (v.slats) m.poly([f.at(0.1, 2.08, z), f.at(w - 0.1, 2.08, z), f.at(w - 0.1, 2.48, z), f.at(0.1, 2.48, z)], v.slats, M.BARS, [0, 0, w - 0.2, 0, w - 0.2, 1, 0, 1]);
    if (v.flat) lean(m, f, -0.06, w + 0.06, 3.02, d + 0.2, 0.46, v.c, trim);
    else bullnose(m, f, -0.06, w + 0.06, 3.02, 0, d + 0.2, 0.5, v.c, kind);
  }
  // The walls between terraces step forward to hold up the balconies.
  if (blade) for (const [x, l, r] of [[0, 0, 0.04], [w - 0.2, 0.04, 0]]) {
    // They keep to their own side of the boundary, where next door's stand against them.
    const top = eave - 0.1;
    m.box(f, x, lo, 0, x + 0.2, top - 0.3, d - 0.02, v.wing ?? h.wc, v.wing ? M.RENDER : WALLS[h.wall], 'bd');
    m.box(f, x - l, STOREY - 0.05, d - 0.05, x + 0.2 + r, STOREY + 0.12, d + 0.05, trim, M.PLAIN, 'b');
    m.box(f, x - l, top - 0.34, d - 0.5, x + 0.2 + r, top - 0.2, d + 0.06, trim, M.PLAIN);
  }
}

export function awning(m: Mesher, f: Frame, w: number, h: House, signs: Signs) {
  const a = h.awn!, y = 3.05, d = a.d, c = a.c;
  const x0 = a.side === 'l' ? -Math.min(d, 1.8) : 0, x1 = w + (a.side === 'r' ? Math.min(d, 1.8) : 0);
  if (a.stripe) {
    // Canvas blinds in cream and grey-green, hung from a rail.
    const s = a.stripe, y1 = y + 0.35, drop = 0.75;
    m.poly([f.at(x0, y1 - drop, d), f.at(x1, y1 - drop, d), f.at(w, y1, 0.02), f.at(0, y1, 0.02)], s, M.STRIPE);
    m.poly([f.at(x0, y1 - drop - 0.28, d), f.at(x1, y1 - drop - 0.28, d), f.at(x1, y1 - drop, d), f.at(x0, y1 - drop, d)], s, M.STRIPE);
    if (a.side) {
      const r = a.side === 'r', X = r ? x1 : x0, W = r ? w : 0, b = -h.d * 0.82;
      const q = [f.at(X, y1 - drop, d), f.at(X, y1 - drop, b), f.at(W, y1, b), f.at(W, y1, 0.02)];
      const e = [f.at(X, y1 - drop - 0.28, d), f.at(X, y1 - drop - 0.28, b), f.at(X, y1 - drop, b), f.at(X, y1 - drop, d)];
      for (const p of [q, e]) m.poly(r ? p : [p[1], p[0], p[3], p[2]], s, M.STRIPE);
    }
    return;
  }
  const fascia = 0.34, lip = a.lip ?? mixHex(c, '#fffaf0', 0.45);
  const slab = (ax: number, az: number, bx: number, bz: number) => {
    m.box(f, ax, y, az, bx, y + 0.1, bz, lip, M.RENDER);
    m.poly([f.at(ax, y + 0.12, bz), f.at(bx, y + 0.12, bz), f.at(bx, y + 0.34, az), f.at(ax, y + 0.34, az)], c, M.IRON);
  };
  slab(x0, 0, x1, d);
  m.box(f, x0 - 0.02, y - 0.05, d - 0.06, x1 + 0.02, y - 0.05 + fascia, d + 0.04, lip, M.PLAIN);
  if (a.side) {
    const b = -h.d * 0.72;
    if (a.side === 'l') { slab(x0, b, 0, 0); m.box(f, x0 - 0.04, y - 0.05, b, x0 + 0.06, y - 0.05 + fascia, d, lip, M.PLAIN); }
    else { slab(w, b, x1, 0); m.box(f, x1 - 0.06, y - 0.05, b, x1 + 0.04, y - 0.05 + fascia, d, lip, M.PLAIN); }
  }
  const n = Math.max(2, Math.round((x1 - x0) / 3.2));
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.25 + ((x1 - x0 - 0.5) * i) / n;
    if (d >= 2.4) {
      // Posts stand on the footpath, never in the side street the awning turns into.
      const p = f.at(x, 0, d - 0.3);
      if (!roadAt(p[0], p[2])) m.rod(f.at(x, -0.6, d - 0.3), f.at(x, y, d - 0.3), 0.07, 0.06, lip, 7);
    }
    else if (x > 0 && x < w) m.rod(f.at(x, y + 0.3, d - 0.1), f.at(x, y + 1.5, 0.02), 0.02, 0.02, '#8d8a86', 4);
  }
  if (h.sign) signs.add(f, w / 2, y - 0.02, d + 0.05, Math.min(w * 0.8, 4.4), fascia - 0.06, h.sign, h.shop ?? h.door ?? '#4a4a4e', '#f7f1df');
}

// ── Shapes for the fronts seen up close ─────────────────────────────────────
type P2 = [number, number];
/** A flat silhouette standing off a wall: x and y in the wall's frame, starting from a point it fans out from. */
export function plate(m: Mesher, f: Frame, p: P2[], z0: number, z1: number, c: string, kind: number = M.PLAIN) {
  m.poly(p.map(([x, y]) => f.at(x, y, z1)), c, kind, p.flat());
  const back = [...p].reverse();
  m.poly(back.map(([x, y]) => f.at(x, y, z0)), c, kind, back.flat());
  p.forEach(([x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    m.poly([f.at(x, y, z1), f.at(x, y, z0), f.at(u, v, z0), f.at(u, v, z1)], c, M.PLAIN);
  });
}
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

interface Arch { rise?: number; spokes?: number; bars?: number; door?: string; sill?: string; kind?: number; edge?: number }
/** A round- or segment-headed opening: glazing bars, spokes from a hub, or a door under a fanlight. */
export function arched(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, z: number, c: string, o: Arch = {}) {
  const r = w / 2, rise = o.rise ?? r, s = y + h - rise, g = o.edge ?? 0.1;
  const shape = (e: number): P2[] => [[x, y], [x + r + e, y], ...arc(x, s, r + e, rise + e, 0, 180, 12), [x - r - e, y]];
  plate(m, f, shape(g), z, z + 0.05, c);
  const pane = shape(0), id = 1 + (room = (room + 17) % 61);
  m.poly(pane.map(([a, b]) => f.at(a, b, z + 0.07)), '#8fa3b0', o.kind ?? M.GLASS, pane.flatMap(([a, b]) => [id + 0.02 + (0.96 * (a - x + r)) / w, (b - y) / h]));
  const n = o.bars ?? 0;
  for (let i = 1; i < n; i++) {
    const a = -r + (w * i) / n, top = s + rise * Math.sqrt(Math.max(0, 1 - (a / r) ** 2));
    m.box(f, x + a - 0.03, y, z + 0.06, x + a + 0.03, top, z + 0.11, c, M.PLAIN, 'btd');
  }
  if (n) m.box(f, x - r, s - 0.03, z + 0.06, x + r, s + 0.03, z + 0.11, c, M.PLAIN, 'b');
  if (o.spokes) {
    const hub = 0.2 * w, cy = y + h * 0.42;
    for (let i = 0; i < 12; i++) { const a = i * 0.5236, b = a + 0.5236; m.rod(f.at(x + Math.cos(a) * hub * 0.5, cy + Math.sin(a) * hub * 0.5, z + 0.1), f.at(x + Math.cos(b) * hub * 0.5, cy + Math.sin(b) * hub * 0.5, z + 0.1), 0.035, 0.035, c, 4); }
    for (let i = 0; i < o.spokes; i++) {
      const a = Math.PI * ((i + 0.5) / o.spokes), ux = Math.cos(a), uy = Math.sin(a), k = Math.min(rise / Math.max(0.3, uy), r / Math.max(0.05, Math.abs(ux))) * 0.93;
      m.rod(f.at(x + ux * hub * 0.5, cy + uy * hub * 0.5, z + 0.1), f.at(x + ux * k, Math.min(cy + uy * k, y + h - 0.04), z + 0.1), 0.035, 0.035, c, 4);
    }
    m.box(f, x - r, y + h * 0.26, z + 0.06, x + r, y + h * 0.26 + 0.07, z + 0.12, c, M.PLAIN, 'b');
    for (const a of [-0.5, 0, 0.5]) m.box(f, x + a * r - 0.03, y, z + 0.06, x + a * r + 0.03, y + h * 0.3, z + 0.12, c, M.PLAIN, 'btd');
  }
  if (o.door) {
    m.box(f, x - r, y, z + 0.06, x + r, s - 0.05, z + 0.12, o.door, M.PLAIN, 'bd');
    const deep = mixHex(o.door, '#1c1a20', 0.25);
    for (const k of [-1, 1]) {
      glass(m, f, x + k * r * 0.5 - r * 0.36, y + 1.05, x + k * r * 0.5 + r * 0.36, s - 0.22, z + 0.13);
      m.box(f, x + k * r * 0.5 - r * 0.36, y + 0.2, z + 0.11, x + k * r * 0.5 + r * 0.36, y + 0.88, z + 0.14, deep, M.PLAIN, 'btd');
    }
    m.box(f, x - 0.02, y, z + 0.11, x + 0.02, s - 0.05, z + 0.145, deep, M.PLAIN, 'btd');
  }
  if (o.sill) m.box(f, x - r - 0.16, y - 0.12, z, x + r + 0.16, y, z + 0.18, o.sill, M.PLAIN, 'b');
}

/** A curvy Dutch gable: shoulders sweeping up to a square crown, or to a narrow one with its own small pediment and a roundel below. */
export function dutch(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, z: number, c: string, trim: string, fancy = false) {
  const H = w / 2, k = fancy ? 0.3 : 0.5, sweep = arc(H, h * 0.68, H * (1 - k), h * 0.56, -90, -180, 7);
  const half: P2[] = [[H, 0], ...sweep, ...(fancy ? [[H * k, h * 0.84], [H * (k + 0.1), h * 0.84], [0.01, h]] as P2[] : [[H * 0.46, h * 0.95] as P2])];
  const full: P2[] = [[0, 0], ...half, ...half.map(([a, b]): P2 => [-a, b]).reverse()], P = full.map(([a, b]): P2 => [x + a, y + b]);
  plate(m, f, P, z - 0.26, z, c, M.RENDER);
  for (let i = 1; i < P.length - 1; i++) m.rod(f.at(P[i][0], P[i][1], z - 0.1), f.at(P[i + 1][0], P[i + 1][1], z - 0.1), 0.09, 0.09, trim, 5);
  m.box(f, x - H * (k + 0.08), y + h * 0.66, z - 0.3, x + H * (k + 0.08), y + h * 0.71, z + 0.1, trim, M.PLAIN);
  if (fancy) {
    m.box(f, x - H * 0.44, y + h * 0.82, z - 0.32, x + H * 0.44, y + h * 0.86, z + 0.12, trim, M.PLAIN);
    plate(m, f, arc(x, y + h * 0.36, H * 0.26, H * 0.26, 0, 330, 11), z, z + 0.05, mixHex(c, '#8a8f98', 0.4));
    for (const s of [-1, 1]) m.blob(f.at(x + s * H * 0.94, y + h * 0.24, z - 0.1), [0.15, 0.24, 0.15], trim, 2, 0, 7);
  } else m.box(f, x - H * 0.56, y + h * 0.94, z - 0.32, x + H * 0.56, y + h, z + 0.12, trim, M.PLAIN);
}

/** Dressed stones around an arched opening. */
export function voussoirs(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, z: number, c: string, wide = 0.3) {
  const r = w / 2, s = y + h - r, a = arc(x, s, r, r, 0, 180, 11), b = arc(x, s, r + wide, r + wide, 0, 180, 11);
  for (let i = 0; i < 11; i++) m.poly([f.at(...a[i], z), f.at(...b[i], z), f.at(...b[i + 1], z), f.at(...a[i + 1], z)], i % 2 ? c : mixHex(c, '#8d6a45', 0.16), M.RENDER);
}

/** A crest in the middle of a parapet. */
export function crest(m: Mesher, f: Frame, x: number, y: number, w: number, kind: 'arch' | 'tri' | 'curl', c: string, trim: string) {
  const H = w / 2, h = kind === 'tri' ? w * 0.27 : w * 0.21;
  const top: P2[] = kind === 'tri' ? [[H, 0], [0, h], [-H, 0]] : kind === 'arch' ? arc(0, 0, H, h, 0, 180, 12) : [[H * 1.5, 0], ...arc(H * 1.5, h * 0.7, H * 0.55, h * 0.7, -90, -180, 4), ...arc(0, h * 0.7, H * 0.8, h * 0.6, 0, 180, 9), ...arc(-H * 1.5, h * 0.7, H * 0.55, h * 0.7, 0, -90, 4)];
  const P = ([[0, 0], ...top] as P2[]).map(([a, b]): P2 => [x + a, y + b]);
  plate(m, f, P, -0.24, 0.03, c, M.RENDER);
  for (let i = 1; i < P.length - 1; i++) m.rod(f.at(P[i][0], P[i][1], -0.06), f.at(P[i + 1][0], P[i + 1][1], -0.06), 0.085, 0.085, trim, 5);
  m.box(f, x - H, y - 0.06, -0.2, x + H, y + 0.05, 0.12, trim, M.PLAIN);
}

/** A strip of striped canvas hanging straight down. */
export function blind(m: Mesher, f: Frame, x0: number, x1: number, top: number, drop: number, z: number, c: string) {
  m.poly([f.at(x0, top - drop, z), f.at(x1, top - drop, z), f.at(x1, top, z), f.at(x0, top, z)], c, M.STRIPE, [0, 0, (x1 - x0) * 2.4, 0, (x1 - x0) * 2.4, drop, 0, drop]);
  m.rod(f.at(x0, top - drop, z), f.at(x1, top - drop, z), 0.03, 0.03, '#e9e4d8', 5);
}

/** Railing of a given pattern between two points at floor level. */
export function railing(m: Mesher, a: V3, b: V3, h: number, c: string, kind: number, cap = c) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), unit = kind === M.BARS || kind === M.PICKET ? 1 : h;
  m.poly([a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]]], c, kind, [0, 0, l, 0, l, unit, 0, unit]);
  if (kind !== M.PICKET) m.rod([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.04, 0.04, cap, 5);
}

export interface Balcony {
  /** How far it reaches out, and the height of its floor. */
  d: number; y: number;
  iron: string; rail?: number; railc?: string; high?: number;
  edge?: string; fascia?: number;
  /** Bottom of the ground-floor posts; leave out for a balcony that hangs off the wall. */
  foot?: number;
  roof?: { c: string; kind: number; y: number; drop: number; over?: number };
  timber?: boolean; post?: string; brace?: string; lace?: boolean; every?: number; corbels?: string; ends?: boolean;
}
/** A balcony along a run of wall, turning corners. The run goes left to right as seen from the street. Returns a frame along each outer edge. */
export function balcony(m: Mesher, f: Frame, run: P2[], o: Balcony): { g: Frame; len: number }[] {
  const nor = run.slice(1).map(([x, z], i): P2 => { const dx = x - run[i][0], dz = z - run[i][1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; });
  const out = (r: number) => run.map(([x, z], i): P2 => {
    const a = nor[Math.max(0, i - 1)], b = nor[Math.min(nor.length - 1, i)], k = r / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k];
  });
  const O = out(o.d), E = out(o.d + (o.roof?.over ?? 0.25)), y = o.y, high = o.high ?? 0.98, rail = o.rail ?? M.LACE, fh = o.fascia ?? 0.24, edge = o.edge ?? o.iron;
  const at = (p: P2, h: number) => f.at(p[0], h, p[1]), eave = o.roof ? o.roof.y - o.roof.drop : y + high;
  const stand = (p: P2, y0: number, y1: number) => o.timber ? m.box(new Frame(...at(p, 0), f.ux, f.uz), -0.075, y0, -0.075, 0.075, y1, 0.075, o.post ?? o.iron, M.PLAIN, 'td') : m.rod(at(p, y0), at(p, y1), 0.055, 0.05, o.post ?? o.iron, 7);
  const edges = nor.map((_, i) => {
    const A = run[i], B = run[i + 1], P = O[i], Q = O[i + 1], a = at(P, 0), b = at(Q, 0), len = Math.hypot(a[0] - b[0], a[2] - b[2]), g = Frame.wall(a[0], a[2], b[0], b[2], f.oy);
    m.poly([at(P, y), at(Q, y), at(B, y), at(A, y)], '#c9b8a0', M.BOARD);
    m.poly([at(A, y - fh + 0.016), at(B, y - fh + 0.016), at(Q, y - fh + 0.016), at(P, y - fh + 0.016)], mixHex(edge, '#8a8378', 0.35), M.BOARD);
    m.box(g, 0, y - fh, -0.06, len, y + 0.03, 0.03, edge, M.PLAIN, 'b');
    railing(m, g.at(0, y + 0.06, -0.06), g.at(len, y + 0.06, -0.06), high, o.railc ?? o.iron, rail, o.iron);
    const n = Math.max(1, Math.round(len / (o.every ?? 2.6)));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const p: P2 = [P[0] + ((Q[0] - P[0]) * k) / n, P[1] + ((Q[1] - P[1]) * k) / n];
      if (o.foot !== undefined) stand(p, o.foot, y - fh);
      if (o.roof) stand(p, y, eave);
      const t = (len * k) / n;
      if (o.brace) for (const e of [-1, 1]) if ((k > 0 || e > 0) && (k < n || e < 0)) m.rod(g.at(t, y - fh - 0.95, 0), g.at(t + e * 0.75, y - fh, 0), 0.05, 0.05, o.brace, 5);
    }
    if (o.corbels) for (let x = 0.2; x < len; x += 0.62) m.box(g, x - 0.05, y - fh - 0.2, -o.d, x + 0.05, y - fh, -0.12, o.corbels, M.PLAIN, 'bt');
    if (o.roof) {
      const w = 0.14;
      m.poly([at(E[i], eave - 0.03), at(E[i + 1], eave - 0.03), at(B, o.roof.y), at(A, o.roof.y)], o.roof.c, o.roof.kind);
      m.box(g, 0, eave - w, -0.06, len, eave, 0.06, edge, M.PLAIN);
      if (o.lace) {
        lace(m, g.at(0, eave - w, -0.02), g.at(len, eave - w, -0.02), 0.26, o.iron);
        for (let k = 0; k <= n; k++) { if (k < n) bracket(m, g, (len * k) / n, eave - w - 0.26, -0.02, 1, o.iron); if (k) bracket(m, g, (len * k) / n, eave - w - 0.26, -0.02, -1, o.iron); }
      }
    }
    return { g, len };
  });
  if (o.ends !== false) for (const i of [0, run.length - 1]) {
    railing(m, at(run[i], y + 0.06), at(O[i], y + 0.06), high, o.railc ?? o.iron, rail, o.iron);
    m.poly([at(run[i], y - fh), at(O[i], y - fh), at(O[i], y), at(run[i], y)], edge, M.PLAIN);
    if (o.roof) m.poly([at(run[i], eave - 0.03), at(E[i], eave - 0.03), at(run[i], o.roof.y)], edge, M.PLAIN);
  }
  return edges;
}

/** Walls round a plan with cut corners. Points run left to right along the front, then round the back. */
export function prism(m: Mesher, f: Frame, plan: P2[], lo: number, top: number, c: string, kind: number) {
  plan.forEach(([x, z], i) => {
    const [u, v] = plan[(i + 1) % plan.length], a = f.at(x, 0, z), b = f.at(u, 0, v), g = Frame.wall(a[0], a[2], b[0], b[2], f.oy);
    m.box(g, 0, lo, -0.02, Math.hypot(u - x, v - z), top, 0, c, kind, 'btdlr');
  });
}
/** A hipped roof over any plan with no dents in it: every edge gets the part of the roof nearest to it. */
export function hipOver(m: Mesher, f: Frame, plan: P2[], y: number, pitch: number, over: number, c: string, kind: number, trim: string) {
  const n = plan.length, side = plan.map(([x, z], i) => { const [u, v] = plan[(i + 1) % n], l = Math.hypot(u - x, v - z); return { x, z, nx: -(v - z) / l, nz: (u - x) / l }; });
  const deep = (i: number, [x, z]: P2) => over - ((x - side[i].x) * side[i].nx + (z - side[i].z) * side[i].nz);
  const eaves = plan.map(([x, z], i): P2 => { const a = side[(i + n - 1) % n], b = side[i], k = over / (1 + a.nx * b.nx + a.nz * b.nz); return [x + (a.nx + b.nx) * k, z + (a.nz + b.nz) * k]; });
  const cap = mixHex(c, '#fff8ea', 0.25), Y = (i: number, p: P2) => y + pitch * (deep(i, p) - over);
  for (let i = 0; i < n; i++) {
    let p = eaves;
    for (let j = 0; j < n; j++) if (j !== i) {
      const q: P2[] = [], gap = (v: P2) => deep(j, v) - deep(i, v);
      p.forEach((a, k) => {
        const b = p[(k + 1) % p.length], s = gap(a), t = gap(b);
        if (s >= 0) q.push(a);
        if (s >= 0 !== t >= 0) q.push([a[0] + ((b[0] - a[0]) * s) / (s - t), a[1] + ((b[1] - a[1]) * s) / (s - t)]);
      });
      p = q;
    }
    if (p.length < 3) continue;
    const V = p.map((v) => f.at(v[0], Y(i, v), v[1])), run = Math.hypot(1, pitch);
    m.poly(V, c, kind, p.flatMap((v) => [v[0] * side[i].nz - v[1] * side[i].nx, deep(i, v) * run]));
    V.forEach((a, k) => {
      const j = (k + 1) % V.length, b = V[j], gutter = deep(i, p[k]) < 0.01 && deep(i, p[j]) < 0.01;
      if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.3) m.rod(a, b, 0.07, 0.07, gutter ? trim : cap, 5);
    });
  }
}

/** One letter per bay: w window, W pair, s shuttered, b barred, a arched, A arched pair, v big dark-framed glazing, V one great shop window, H window under a canvas hood, p small, d door, f French doors, g garage, r roller door, . blank wall. */
export interface Bays { trim: string; door: string; up?: boolean; panes?: number; hood?: boolean; dark?: string; sill?: string; z?: number; high?: number; lift?: (x: number) => number }
export function bays(m: Mesher, f: Frame, x0: number, x1: number, y0: number, code: string, o: Bays) {
  const cw = (x1 - x0) / code.length, z = o.z ?? 0, dark = o.dark ?? '#3a3f46', s = { panes: o.panes ?? 1, hood: o.hood, sill: o.sill };
  [...code].forEach((k, i) => {
    const x = x0 + cw * (i + 0.5), y = y0 + (o.lift?.(x) ?? 0), sill = y + (o.up ? 0.62 : 0.7), hi = o.high ?? (o.up ? 1.7 : 1.8), wide = Math.min(cw * 0.6, 1.05);
    if (k === 'w' || k === 'H') sash(m, f, x, sill, wide, hi, z, o.trim, s);
    if (k === 'H') lean(m, f, x - wide * 0.72, x + wide * 0.72, sill + hi + 0.18, 0.7, 0.55, '#f3f2ec', '#e2e0d8');
    else if (k === 'W') for (const e of [-0.44, 0.44]) sash(m, f, x + e, sill, 0.66, hi, z, o.trim, s);
    else if (k === 's') {
      sash(m, f, x, sill, wide, hi, z, o.trim, s);
      for (const e of [-0.26, 0.26]) m.box(f, x + e * wide * 1.9 - wide * 0.24, sill, z + 0.07, x + e * wide * 1.9 + wide * 0.24, sill + hi, z + 0.12, dark, M.BOARD, 'b');
    } else if (k === 'b') {
      sash(m, f, x, sill + 0.1, Math.min(cw * 0.62, 1.15), hi - 0.2, z, dark, { panes: 2, sill: o.sill });
      const W = Math.min(cw * 0.62, 1.15) / 2 + 0.08;
      m.poly([f.at(x - W, sill, z + 0.2), f.at(x + W, sill, z + 0.2), f.at(x + W, sill + hi, z + 0.2), f.at(x - W, sill + hi, z + 0.2)], dark, M.BARS, [0, 0, W * 2, 0, W * 2, 1, 0, 1]);
    } else if (k === 'p') sash(m, f, x, sill + 0.35, Math.min(wide, 0.62), hi * 0.55, z, dark, { sill: o.sill });
    else if (k === 'a') arched(m, f, x, sill, wide, hi + 0.15, z, o.trim, { bars: 2, sill: o.sill });
    else if (k === 'A') for (const e of [-0.42, 0.42]) arched(m, f, x + e, sill, 0.62, hi + 0.15, z, o.trim, { sill: o.sill });
    else if (k === 'd') door(m, f, x, y, z, o.door, o.trim);
    else if (k === 'V') { // one great shop window, divided in four
      const W = cw * 0.45;
      m.box(f, x - W - 0.08, y + 0.72, z, x + W + 0.08, y + 2.95, z + 0.07, dark, M.PLAIN, 'b');
      for (const e of [-1, 0]) for (const [p, q] of [[0.8, 2.12], [2.18, 2.87]]) glass(m, f, x + e * W + 0.04, y + p, x + (e + 1) * W - 0.04, y + q, z + 0.085, p < 1 ? M.SHOP : M.GLASS);
    }
    else if (k === 'f') {
      const W = Math.min(cw * 0.66, 1.5) / 2;
      m.box(f, x - W - 0.09, y, z, x + W + 0.09, y + 2.42, z + 0.07, dark, M.PLAIN, 'bd');
      const n = W > 0.55 ? 3 : 2;
      for (let q = 0; q < n; q++) glass(m, f, x - W + (2 * W * q) / n + 0.05, y + 0.32, x - W + (2 * W * (q + 1)) / n - 0.05, y + 2.32, z + 0.085);
    } else if (k === 'v') {
      const W = cw * 0.4;
      m.box(f, x - W - 0.08, y + 0.5, z, x + W + 0.08, y + 2.58, z + 0.08, dark, M.PLAIN, 'b');
      for (const e of [-1, 0]) { glass(m, f, x + e * W + 0.05, y + 0.58, x + (e + 1) * W - 0.05, y + 1.98, z + 0.095); glass(m, f, x + e * W + 0.05, y + 2.06, x + (e + 1) * W - 0.05, y + 2.5, z + 0.095); }
    } else if (k === 'g' || k === 'r') {
      const W = Math.min(cw * 0.44, 1.35);
      m.box(f, x - W - 0.08, y - 0.4, z, x + W + 0.08, y + 2.3, z + 0.05, o.trim, M.PLAIN, 'bd');
      m.box(f, x - W, y - 0.4, z + 0.04, x + W, y + 2.2, z + 0.09, dark, k === 'g' ? M.PALING : M.BOARD, 'bd');
      if (k === 'g') for (const e of [0.5, 1.05, 1.6]) m.box(f, x - W, y + e, z + 0.08, x + W, y + e + 0.04, z + 0.11, mixHex(dark, '#14141a', 0.35), M.PLAIN, 'b');
    }
  });
}
