import * as THREE from 'three';
import { ground, inside } from './land';
import { Frame, Mesher, mixHex, rng, type V3 } from './mesher';
import { M } from './shaders';
import type { Signs } from './signs';
import survey from './survey.json';
import { BLOCKS, HOUSES, type Block, type House, type Wall } from './town';

/** Something you can't walk through, and how high it stands. */
export interface Solid { p: [number, number][]; top: number }
export interface Label { x: number; z: number; at: string }

const WALLS: Record<Wall, number> = { render: M.RENDER, brick: M.BRICK, board: M.BOARD, stone: M.STONE };
const ROOFS = { iron: M.IRON, tile: M.TILE, slate: M.SLATE, flat: M.RENDER } as const;
const PLINTH = '#cdb58c', STOREY = 3.1;

/** Splits the town into tiles so whatever is behind you isn't drawn. */
export class Chunks {
  private cells = new Map<string, Mesher>();
  at(x: number, z: number): Mesher {
    const k = `${Math.floor(x / 56)},${Math.floor(z / 56)}`;
    let m = this.cells.get(k);
    if (!m) this.cells.set(k, (m = new Mesher()));
    return m;
  }
  *all() { yield* this.cells.values(); }
}

const footprint = (h: House): [number, number][] => {
  const [ax, az, bx, bz] = h.f, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
  return [[ax, az], [bx, bz], [bx + uz * h.d, bz - ux * h.d], [ax + uz * h.d, az - ux * h.d]];
};
export const PRINTS = HOUSES.map(footprint);
const covered = (x: number, z: number, self: number) =>
  PRINTS.some((p, i) => i !== self && inside(p, x, z)) || BLOCKS.some((b) => !b.awning && inside(b.p, x, z));

// ── Openings ────────────────────────────────────────────────────────────────
let room = 0;
function glass(m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, z: number, kind: number = M.GLASS) {
  const r = 1 + (room = (room + 17) % 61);
  m.poly([f.at(x0, y0, z), f.at(x1, y0, z), f.at(x1, y1, z), f.at(x0, y1, z)], '#8fa3b0', kind, [r + 0.02, 0, r + 0.98, 0, r + 0.98, 1, r + 0.02, 1]);
}

interface Sash { panes?: number; sill?: string; shutters?: string; hood?: boolean; box?: boolean }
/** A double-hung sash window standing just proud of the wall. */
function sash(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, z: number, trim: string, o: Sash = {}) {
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
function door(m: Mesher, f: Frame, x: number, y: number, z: number, c: string, trim: string, w = 0.92) {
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
function shopfront(m: Mesher, f: Frame, x0: number, x1: number, y: number, z: number, c: string, top = 2.75, doorAt = 0.5) {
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
const turn = (f: Frame, w: number) => {
  const o = f.at(w, 0, 0);
  return new Frame(o[0], o[1], o[2], f.uz, -f.ux);
};
interface RoofSpec { c: string; kind: number; trim: string; wall: string; wallKind: number; over: number; side: number }

/** Ridge along x over a w × d plan whose front edge is z = 0. Returns the roof's height anywhere above the plan. */
function gable(m: Mesher, f: Frame, w: number, d: number, y: number, pitch: number, s: RoofSpec) {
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

function hip(m: Mesher, f: Frame, w: number, d: number, y: number, pitch: number, s: RoofSpec) {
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
function skillion(m: Mesher, f: Frame, w: number, d: number, y: number, pitch: number, s: RoofSpec) {
  const o = s.over, k = s.side, yt = y + pitch * d;
  m.poly([f.at(w + k, y - pitch * o, -d - o), f.at(-k, y - pitch * o, -d - o), f.at(-k, yt + pitch * 0.1, 0.1), f.at(w + k, yt + pitch * 0.1, 0.1)], s.c, s.kind);
  m.poly([f.at(0, y, 0), f.at(w, y, 0), f.at(w, yt, 0), f.at(0, yt, 0)], s.wall, s.wallKind);
  m.poly([f.at(0, y, -d), f.at(0, y, 0), f.at(0, yt, 0)], s.wall, s.wallKind);
  m.poly([f.at(w, y, 0), f.at(w, y, -d), f.at(w, yt, 0)], s.wall, s.wallKind);
  m.box(f, -k, y - pitch * o - 0.12, -d - o - 0.08, w + k, y - pitch * o + 0.02, -d - o + 0.02, s.trim, M.PLAIN);
  m.box(f, -k, yt - 0.08, 0, w + k, yt + pitch * 0.1 + 0.02, 0.12, s.trim, M.PLAIN);
  return (_x: number, z: number) => yt + pitch * z;
}

function chimney(m: Mesher, f: Frame, x: number, z: number, y0: number, top: number, c: string, kind: number) {
  m.box(f, x - 0.27, y0, z - 0.42, x + 0.27, top, z + 0.42, c, kind, 'd');
  m.box(f, x - 0.35, top - 0.24, z - 0.5, x + 0.35, top - 0.08, z + 0.5, mixHex(c, '#fff4e0', 0.35), M.PLAIN);
  m.box(f, x - 0.31, top - 0.08, z - 0.46, x + 0.31, top + 0.02, z + 0.46, c, M.PLAIN, 'd');
  for (const s of [-0.2, 0.2]) m.rod(f.at(x, top, z + s), f.at(x, top + 0.42, z + s), 0.12, 0.095, '#c4694a', 7);
}

/** A small gabled window sitting on the front slope. */
function dormer(m: Mesher, f: Frame, x: number, z: number, back: number, y: number, s: RoofSpec) {
  const w = 1.15, h = 1.25;
  m.box(f, x - w / 2, y - 0.5, back, x + w / 2, y + h, z, s.trim, M.BOARD, 'dtb');
  sash(m, f, x, y + 0.18, 0.72, 0.92, z, s.trim);
  const o = f.at(x - w / 2, 0, z), g = new Frame(o[0], o[1], o[2], f.ux, f.uz);
  gable(m, turn(g, w), z - back, w, y + h, 0.75, { ...s, wall: s.trim, wallKind: M.BOARD, over: 0.14, side: 0.1 });
}

// ── Verandahs, balconies, awnings ───────────────────────────────────────────
const lace = (m: Mesher, a: V3, b: V3, drop: number, c: string) => {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
  m.poly([[a[0], a[1] - drop, a[2]], [b[0], b[1] - drop, b[2]], b, a], c, M.LACE, [0, 0, l, 0, l, drop, 0, drop]);
};
/** Curls of iron where a post meets the frieze. */
function bracket(m: Mesher, f: Frame, x: number, y: number, z: number, dir: number, c: string) {
  const r = 0.46;
  const p = [f.at(x, y, z), f.at(x, y - r, z), f.at(x + dir * r, y, z)];
  m.poly(dir > 0 ? p : [p[0], p[2], p[1]], c, M.LACE, [0, r, 0, 0, r, r]);
}
/** Corrugated iron that curls over at the front, bullnose fashion. */
function bullnose(m: Mesher, f: Frame, x0: number, x1: number, y: number, z0: number, z1: number, drop: number, c: string, kind: number) {
  const pts: [number, number][] = [[0, 0], [0.62, 0.36], [0.88, 0.62], [1, 1]];
  for (let i = 0; i < 3; i++) {
    const [a, p] = pts[i], [b, q] = pts[i + 1], za = z0 + (z1 - z0) * a, zb = z0 + (z1 - z0) * b;
    m.poly([f.at(x0, y - drop * q, zb), f.at(x1, y - drop * q, zb), f.at(x1, y - drop * p, za), f.at(x0, y - drop * p, za)], c, kind);
  }
}

function verandah(m: Mesher, f: Frame, w: number, h: House, lo: number, eave: number) {
  const v = h.ver!, d = v.d, trim = h.trim ?? '#f4efe2', iron = v.lace ? mixHex(trim, '#ffffff', 0.2) : trim;
  const kind = h.at === '200 Darling Street' ? M.STRIPE : M.IRON;
  m.box(f, 0.02, lo, 0, w - 0.02, -0.02, d, '#c9a98c', M.TILE, 'bd');
  const cols = w > 7.4 ? [0.14, w * 0.33, w * 0.67, w - 0.14] : w > 5.6 ? [0.14, w / 2, w - 0.14] : [0.14, w - 0.14];
  const z = d - 0.12, blade = !!v.bal && w < 7.4;
  const post = (y0: number, y1: number) => {
    for (const x of cols) {
      if (v.lace) m.rod(f.at(x, y0, z), f.at(x, y1, z), 0.055, 0.05, iron, 6);
      else m.box(f, x - 0.07, y0, z - 0.07, x + 0.07, y1, z + 0.07, iron, M.PLAIN, 'td');
    }
    if (v.lace) {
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
    m.box(f, 0, s - 0.18, 0, w, s, d, mixHex(trim, '#d8c9aa', 0.4), M.BOARD, 'b');
    m.box(f, 0.1, s + 0.92, z - 0.04, w - 0.1, s + 1, z + 0.04, iron, M.PLAIN);
    lace(m, f.at(0.12, s + 0.93, z), f.at(w - 0.12, s + 0.93, z), 0.9, iron);
    post(s, eave - 0.62);
    m.box(f, 0.02, eave - 0.64, z - 0.05, w - 0.02, eave - 0.52, z + 0.08, trim, M.PLAIN);
    bullnose(m, f, -0.02, w + 0.02, eave - 0.06, 0, d + 0.18, 0.56, v.c, kind);
  } else {
    post(0, 2.5);
    m.box(f, 0.02, 2.48, z - 0.05, w - 0.02, 2.6, z + 0.08, trim, M.PLAIN);
    bullnose(m, f, -0.06, w + 0.06, 3.02, 0, d + 0.2, 0.5, v.c, kind);
  }
  // The walls between terraces step forward to hold up the balconies.
  if (blade) for (const x of [-0.02, w - 0.2]) {
    const top = eave - 0.1;
    m.box(f, x, lo, 0, x + 0.22, top - 0.3, d - 0.02, h.wc, WALLS[h.wall], 'bd');
    m.box(f, x - 0.03, STOREY - 0.05, d - 0.05, x + 0.25, STOREY + 0.12, d + 0.05, trim, M.PLAIN, 'b');
    m.box(f, x - 0.02, top - 0.34, d - 0.5, x + 0.24, top - 0.2, d + 0.06, trim, M.PLAIN);
  }
}

function awning(m: Mesher, f: Frame, w: number, h: House, signs: Signs) {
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
  const fascia = 0.34, lip = mixHex(c, '#fffaf0', 0.45);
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
    if (d >= 2.4) m.rod(f.at(x, -0.2, d - 0.3), f.at(x, y, d - 0.3), 0.07, 0.06, lip, 7);
    else if (x > 0 && x < w) m.rod(f.at(x, y + 0.3, d - 0.1), f.at(x, y + 1.5, 0.02), 0.02, 0.02, '#8d8a86', 4);
  }
  if (h.sign) signs.add(f, w / 2, y - 0.02, d + 0.05, Math.min(w * 0.8, 4.4), fascia - 0.06, h.sign, h.shop ?? h.door ?? '#4a4a4e', '#f7f1df');
}

// ── A house ─────────────────────────────────────────────────────────────────
function numberOf(at?: string) {
  return at?.match(/^(\d+[A-Z]?)/)?.[1];
}

function house(m: Mesher, h: House, i: number, signs: Signs): Solid {
  const [ax, az, bx, bz] = h.f, w = Math.hypot(bx - ax, bz - az), d = h.d, r = rng(i * 7919 + 13);
  const probe = Frame.wall(ax, az, bx, bz, 0), g = (x: number, z: number) => { const p = probe.at(x, 0, z); return ground(p[0], p[2]); };
  const front = [0, 0.25, 0.5, 0.75, 1].map((t) => g(w * t, 0.4)), all = [...front, g(0, -d), g(w, -d), g(0, -d / 2), g(w, -d / 2)];
  const shop = !!h.shop, base = Math.max(...front) + (shop ? 0.06 : h.plain ? 0.1 : 0.28);
  const f = Frame.wall(ax, az, bx, bz, base), lo = Math.min(...all) - base - 0.35;
  const storeys = h.s > 5 ? 1 : h.s, eave = h.s > 5 ? h.s : h.s * STOREY + (h.plain ? -0.2 : 0.25);
  const trim = h.trim ?? '#f1ebdc', wk = WALLS[h.wall], P = PRINTS[i];
  const out = (p: V3): Solid => ({ p: P, top: p[1] });

  m.box(f, 0, lo, -d, w, eave, 0, h.wc, wk, 'td');
  if (!h.plain) m.box(f, -0.05, lo, -d - 0.04, w + 0.05, shop ? 0.02 : -0.02, 0.06, PLINTH, M.STONE, 'd');

  // Roof
  const spec: RoofSpec = { c: h.rc, kind: ROOFS[h.rk], trim, wall: h.wc, wallKind: wk, over: h.par ? 0.02 : h.plain ? 0.2 : 0.32, side: h.wall === 'board' || h.roof === 'gableF' ? 0.22 : 0.06 };
  const across = h.roof === 'gable', long = across ? d : h.roof === 'gableF' ? w : Math.min(w, d);
  const pitch = h.rk === 'iron' ? Math.min(0.62, 2.9 / (long / 2)) : Math.min(0.72, 3.2 / (long / 2));
  let top: (x: number, z: number) => number;
  if (h.roof === 'gable') top = gable(m, f, w, d, eave, pitch, spec);
  else if (h.roof === 'gableF') { const t = gable(m, turn(f, w), d, w, eave, pitch, spec); top = (x, z) => t(-z, x - w); }
  else if (h.roof === 'hip' || h.roof === 'hipF') {
    if (w >= d && h.roof === 'hip') top = hip(m, f, w, d, eave, pitch, spec);
    else if (d >= w) { const t = hip(m, turn(f, w), d, w, eave, pitch, spec); top = (x, z) => t(-z, x - w); }
    else top = hip(m, f, w, d, eave, pitch, spec);
  } else if (h.roof === 'skillion') top = skillion(m, f, w, d, eave, Math.min(0.16, 1.4 / d), spec);
  else {
    m.poly([f.at(0, eave - 0.05, 0), f.at(w, eave - 0.05, 0), f.at(w, eave - 0.05, -d), f.at(0, eave - 0.05, -d)], h.rc, M.RENDER);
    const e = 0.28, c = h.plain ? h.wc : trim;
    m.box(f, -0.04, eave - 0.05, -0.18, w + 0.04, eave + e, 0.04, c, M.RENDER);
    m.box(f, -0.04, eave - 0.05, -d - 0.04, w + 0.04, eave + e, -d + 0.18, c, M.RENDER);
    m.box(f, -0.04, eave - 0.05, -d, 0.18, eave + e, 0, c, M.RENDER);
    m.box(f, w - 0.18, eave - 0.05, -d, w + 0.04, eave + e, 0, c, M.RENDER);
    top = () => eave;
  }
  if (h.par) {
    const y = eave + h.par, k = h.roof === 'skillion' ? Math.max(y, top(0, 0) + 0.35) : y;
    m.box(f, 0, eave - 0.02, -0.24, w, k, 0.02, h.wc, wk, 'd');
    m.box(f, -0.08, k - 0.06, -0.3, w + 0.08, k + 0.09, 0.14, trim, M.PLAIN);
    m.box(f, -0.04, eave - 0.1, 0, w + 0.04, eave + 0.04, 0.12, trim, M.PLAIN);
    for (const x of [0.02, w - 0.42]) m.box(f, x, k, -0.28, x + 0.4, k + 0.32, 0.1, trim, M.PLAIN);
    if (h.wall !== 'brick' && w < 8) m.blob(f.at(w / 2, k + 0.12, -0.1), [w * 0.17, 0.42, 0.1], trim, 2, 0, 10);
  }
  if (h.solar) {
    const z0 = h.roof === 'gable' ? -d * 0.62 : -d * 0.3, z1 = h.roof === 'gable' ? -d * 0.86 : -d * 0.62;
    const flat = h.roof === 'gable' || h.roof === 'skillion';
    const xs = flat ? [w * 0.18, w * 0.82] : [w * 0.58, w * 0.88];
    const q = [[xs[1], z1], [xs[0], z1], [xs[0], z0], [xs[1], z0]].map(([x, z]) => f.at(x, top(x, z) + 0.1, z));
    m.poly(flat ? q : [q[2], q[1], q[0], q[3]].reverse(), '#33405c', M.SLATE);
  }
  for (const [cx, cz] of h.chim ?? []) {
    const x = 0.32 + cx * (w - 0.64), z = -0.5 - cz * (d - 1), t = top(x, z);
    chimney(m, f, x, z, Math.min(t, eave) - 0.1, top(w / 2, -d / 2) + 0.75, h.wall === 'render' ? mixHex(h.wc, '#c9a98c', 0.35) : '#ad6350', h.wall === 'render' ? M.RENDER : M.BRICK);
  }
  if (h.dorm && h.roof === 'gable') for (let k = 0; k < h.dorm; k++) {
    const x = (w * (k + 0.5)) / h.dorm, z = -d * 0.16;
    dormer(m, f, x, z, -d * 0.42, top(x, z), { ...spec, trim });
  }

  // Windows on any side that isn't hard against a neighbour.
  const side = (sf: Frame, len: number, blank: number) => {
    const mid = sf.at(len / 2, 0, 0.9), q = sf.at(len * 0.2, 0, 0.9), e = sf.at(len * 0.8, 0, 0.9);
    if ([mid, q, e].filter((p) => covered(p[0], p[2], i)).length > 1) return;
    const n = Math.max(1, Math.floor(len / 3.1));
    for (let s = 0; s < storeys; s++)
      for (let k = 0; k < n; k++) {
        const x = (len * (k + 0.5)) / n, p = sf.at(x, 0, 0.5), y = s * STOREY + 1;
        if (r() < blank || covered(p[0], p[2], i) || ground(p[0], p[2]) > base + y - 0.4) continue;
        sash(m, sf, x, y, 0.85 + r() * 0.25, 1.35, 0, trim, { shutters: r() < 0.12 ? mixHex(h.rc, '#4a5a58', 0.5) : undefined });
      }
  };
  const rf = turn(f, w), bo = f.at(w, 0, -d), lf0 = f.at(0, 0, -d);
  const back = new Frame(bo[0], bo[1], bo[2], -f.ux, -f.uz), left = new Frame(lf0[0], lf0[1], lf0[2], -f.uz, f.ux);
  side(rf, d, 0.35);
  side(left, d, 0.35);
  side(back, w, 0.2);
  if (h.plain) { side(f, w, 0.3); return out(f.at(0, eave, 0)); }

  // Front
  const n = h.n ?? 2, num = numberOf(h.at), dc = h.door ?? '#4a5a58';
  if (h.special === 'watchhouse') watchHouse(m, f, w, d, lo, signs);
  else if (h.special === 'cottage177') cottage177(m, f, w, h, signs);
  else if (h.special === 'postoffice') postOffice(m, f, w, d, h, signs);
  else if (h.special === 'warehouse') {
    const by = w / 3;
    for (let k = 0; k < 3; k++) {
      const x = by * (k + 0.5);
      if (k === 1) {
        m.box(f, x - 1.5, lo, 0, x + 1.5, 3.1, 0.08, '#5b6a73', M.BOARD, 'bd');
        m.box(f, x - 1.65, 3.1, 0, x + 1.65, 3.35, 0.14, trim, M.PLAIN, 'b');
      } else {
        m.box(f, x - 1.36, 0.9, 0, x + 1.36, 3.35, 0.06, trim, M.PLAIN, 'b');
        glass(m, f, x - 1.28, 0.98, x + 1.28, 3.27, 0.075, M.SHOP);
        for (let j = 1; j < 5; j++) m.box(f, x - 1.28 + j * 0.512 - 0.02, 0.98, 0.06, x - 1.28 + j * 0.512 + 0.02, 3.27, 0.1, '#4c555b', M.PLAIN, 'btd');
        for (const y of [1.55, 2.12, 2.7]) m.box(f, x - 1.28, y - 0.02, 0.06, x + 1.28, y + 0.02, 0.1, '#4c555b', M.PLAIN, 'b');
      }
    }
    for (let k = 0; k <= 3; k++) m.box(f, Math.min(k * by, w - 0.5), lo, 0, Math.min(k * by, w - 0.5) + 0.5, eave, 0.14, h.wc, M.BRICK, 'bd');
    signs.add(f, w / 2, 4.05, 0.16, 5.4, 0.72, h.sign!, '#ddd6c4', '#3b4850');
  } else if (h.special === 'hall') {
    for (let k = 0; k < 3; k++) {
      const x = (w * (k + 0.5)) / 3;
      sash(m, f, x, STOREY + 0.8, 1.3, 1.7, 0, trim, { panes: 3, hood: true });
      if (k === 1) door(m, f, x, 0, 0, dc, trim, 1.5);
      else sash(m, f, x, 0.8, 1.3, 1.7, 0, trim, { panes: 3 });
    }
    m.box(f, 0, STOREY + 0.1, 0, w, STOREY + 0.32, 0.08, trim, M.PLAIN, 'b');
    if (num) signs.add(f, w / 2 + 1.2, 1.6, 0.03, 0.4, 0.26, '192', '#f4efe2', '#3a4440', true);
  } else if (h.modern) {
    const dark = '#4b5257', dx = w * (r() < 0.5 ? 0.2 : 0.8), gx0 = dx < w / 2 ? w * 0.36 : 0.35, gx1 = dx < w / 2 ? w - 0.35 : w * 0.64;
    m.box(f, dx - 0.75, lo, 0, dx + 0.75, eave - 0.2, 0.05, '#c69a6b', M.PALING, 'bd');
    door(m, f, dx, 0, 0.05, dc, dark);
    m.box(f, dx - 0.95, 2.72, 0, dx + 0.95, 2.86, 0.9, dark, M.PLAIN, 'b');
    for (let s = 0; s < storeys; s++) {
      const y = s * STOREY + (s ? 0.25 : 0.5), t = s * STOREY + 2.5;
      m.box(f, gx0 - 0.08, y - 0.08, 0, gx1 + 0.08, t + 0.08, 0.07, dark, M.PLAIN, 'b');
      const c = Math.max(1, Math.round((gx1 - gx0) / 1.3));
      for (let k = 0; k < c; k++) glass(m, f, gx0 + ((gx1 - gx0) * k) / c + 0.03, y, gx0 + ((gx1 - gx0) * (k + 1)) / c - 0.03, t, 0.085);
      if (s) for (let x = gx0; x <= gx1 + 0.01; x += (gx1 - gx0) / 8) m.box(f, x - 0.015, y - 0.05, 0.3, x + 0.015, y + 0.95, 0.33, dark, M.PLAIN, 'td');
      if (s) m.box(f, gx0 - 0.05, y + 0.93, 0.28, gx1 + 0.05, y + 0.99, 0.35, dark, M.PLAIN);
      if (s) m.box(f, gx0 - 0.05, y - 0.14, 0, gx1 + 0.05, y - 0.05, 0.36, trim, M.PLAIN, 'b');
    }
    if (num) signs.add(f, dx + (dx < w / 2 ? 0.8 : -0.8), 1.5, 0.08, 0.34, 0.22, num, dark, '#f7f1df', true);
  } else {
    const right = r() < 0.5, cells = Math.max(2, n), cw = w / cells, dk = right ? cells - 1 : 0;
    // Pairs of terraces mirror each other; the survey's chimneys show which side the hall is on.
    const hallX = cw * (dk + 0.5) + (n === 2 ? (right ? 0.28 : -0.28) * Math.min(1, cw - 1.6) : 0);
    if (h.ver) verandah(m, f, w, h, lo, eave);
    if (h.awn) awning(m, f, w, h, signs);
    if (shop) {
      shopfront(m, f, 0.28, w - 0.28, 0, 0.02, h.shop!, 2.7, right ? 0.75 : 0.3);
      if (h.sign && !h.awn) signs.add(f, w / 2, 2.98, 0.12, Math.min(w * 0.8, 4.6), 0.42, h.sign, h.shop!, '#f7f1df');
    } else {
      door(m, f, hallX, 0, 0, dc, trim);
      for (let k = 0; k < cells; k++) if (k !== dk) {
        const x = cw * (k + 0.5) + (n === 2 ? (right ? -0.1 : 0.1) : 0), wide = Math.min(cw * 0.52, 1.15);
        sash(m, f, x, 0.62, wide, 1.85, 0, trim, { panes: h.wall === 'board' || h.wall === 'stone' ? 2 : 1, hood: h.wall === 'render' && !h.ver, box: !h.ver && r() < 0.4, shutters: h.wall === 'board' && !h.ver && r() < 0.3 && cw > 2.6 ? dc : undefined });
      }
      if (h.sign && h.ver) signs.add(f, w * 0.3, 2.42, h.ver.d + 0.02, Math.min(w * 0.42, 3), 0.36, h.sign, '#3a3230', '#f7f1df');
    }
    if (num) {
      const x = shop ? w - 0.42 : hallX + (right ? -0.72 : 0.72);
      signs.add(f, x, shop ? 2.2 : 1.62, shop ? 0.14 : 0.02, 0.32, 0.21, num, '#f6f1e4', '#33424a', true);
    }
    for (let s = 1; s < storeys; s++)
      for (let k = 0; k < n; k++) {
        const x = (w * (k + 0.5)) / n, y = s * STOREY;
        if (h.ver?.bal) sash(m, f, x, y + 0.08, Math.min(w / n - 0.7, 1), 2.1, 0, trim, { panes: 2 });
        else sash(m, f, x, y + 0.7, Math.min(w / n - 0.6, 1.02), 1.65, 0, trim, { hood: h.wall !== 'board', panes: h.wall === 'stone' ? 2 : 1, box: r() < 0.18 });
      }
    if (storeys > 1 && !h.ver?.bal && h.wall !== 'board') m.box(f, 0, STOREY + 0.18, 0, w, STOREY + 0.34, 0.07, trim, M.PLAIN, 'b');
    if (storeys === 1 && h.roof === 'gableF') m.box(f, w / 2 - 0.3, eave + 0.5, 0, w / 2 + 0.3, eave + 1.05, 0.06, trim, M.BOARD, 'b');
  }
  return out(f.at(0, eave, 0));
}

// ── The ones with photographs ───────────────────────────────────────────────
/** Balmain Watch House, 1854: banded sandstone, dark green plank doors, butter-yellow verandah. */
function watchHouse(m: Mesher, f: Frame, w: number, d: number, lo: number, signs: Signs) {
  const cut = '#ecdcb9', green = '#22463b', post = '#ecd48a', cap = '#8d4a34';
  m.box(f, -0.02, lo, -d, w + 0.02, STOREY - 0.05, 0.03, '#e6d9bd', M.STONE, 'bd');
  m.box(f, -0.05, STOREY - 0.08, -d - 0.05, w + 0.05, STOREY + 0.14, 0.09, cut, M.PLAIN);
  for (let k = 0; k < 3; k++) {
    const x = (w * (k + 0.5)) / 3;
    m.box(f, x - 0.68, STOREY + 0.62, 0, x + 0.68, STOREY + 2.72, 0.05, cut, M.PLAIN, 'b');
    sash(m, f, x, STOREY + 0.8, 0.88, 1.65, 0.04, '#f3ecd6', { panes: 2, sill: cut });
  }
  const plank = (x: number) => {
    m.box(f, x - 0.62, 0, 0.02, x + 0.62, 2.45, 0.08, cut, M.PLAIN, 'bd');
    m.box(f, x - 0.48, 0.02, 0.07, x + 0.48, 2.25, 0.13, green, M.PALING, 'bd');
    for (const y of [0.5, 1.7]) m.box(f, x - 0.48, y, 0.12, x + 0.3, y + 0.07, 0.15, '#1a2f28', M.PLAIN, 'b');
  };
  plank(w / 2);
  for (const x of [w * 0.17, w * 0.83]) {
    sash(m, f, x, 0.95, 0.72, 1.15, 0.03, cut, { sill: cut });
    for (let k = 0; k < 5; k++) m.rod(f.at(x - 0.3 + k * 0.15, 0.98, 0.14), f.at(x - 0.3 + k * 0.15, 2.1, 0.14), 0.016, 0.016, '#3a3f42', 4);
  }
  // Verandah, running on past the right-hand corner over the cell wing.
  const vx = w + 3.1, vd = 2;
  m.box(f, -0.1, lo, 0, vx, 0, vd, '#d9c39a', M.STONE, 'bd');
  for (let k = 0; k < 5; k++) {
    const x = 0.05 + (k * (vx - 0.15)) / 4;
    m.box(f, x - 0.075, 0, vd - 0.2, x + 0.075, 2.36, vd - 0.05, post, M.PLAIN, 'td');
    m.box(f, x - 0.12, 2.12, vd - 0.24, x + 0.12, 2.28, vd - 0.01, cap, M.PLAIN);
  }
  m.box(f, -0.1, 2.36, vd - 0.2, vx + 0.05, 2.5, vd - 0.04, post, M.PLAIN);
  m.poly([f.at(-0.2, 2.44, vd + 0.12), f.at(vx + 0.15, 2.44, vd + 0.12), f.at(vx + 0.15, 3.02, 0), f.at(-0.2, 3.02, 0)], '#a9b0ae', M.IRON);
  m.box(f, w, lo, -2.8, vx, 2.75, -0.05, '#e6d9bd', M.STONE, 'd');
  m.poly([f.at(vx + 0.2, 2.72, -3), f.at(w, 2.72, -3), f.at(w, 3.02, 0), f.at(vx + 0.2, 3.02, 0)], '#a9b0ae', M.IRON);
  signs.add(f, w * 0.5, 2.52, vd + 0.13, 3.4, 0.34, 'Balmain Watch House', '#f6f2e6', '#2c3a36');
}

/** 177 Darling Street: a miniature sandstone cottage right on the footpath. */
function cottage177(m: Mesher, f: Frame, w: number, h: House, signs: Signs) {
  const frame = '#5a3a2c', x = w * 0.5;
  for (const s of [w * 0.2, w * 0.8]) sash(m, f, s, 0.85, 0.95, 1.4, 0, frame, { panes: 3, sill: '#e8d8b4' });
  door(m, f, x, 0, 0, h.door!, '#f2ecdc', 0.86);
  // A little white pediment on brackets.
  for (const s of [-0.72, 0.6]) m.box(f, x + s, 2.42, 0, x + s + 0.12, 2.74, 0.34, '#f5f0e2', M.PLAIN, 'b');
  m.box(f, x - 0.85, 2.74, 0, x + 0.85, 2.86, 0.46, '#f5f0e2', M.PLAIN, 'b');
  m.poly([f.at(x - 0.88, 2.86, 0.44), f.at(x + 0.88, 2.86, 0.44), f.at(x, 3.3, 0.44)], '#f5f0e2', M.PLAIN);
  m.poly([f.at(x - 0.9, 2.86, 0.48), f.at(x, 3.33, 0.48), f.at(x, 3.33, 0), f.at(x - 0.9, 2.86, 0)].reverse(), '#e4dcc6', M.PLAIN);
  m.poly([f.at(x + 0.9, 2.86, 0.48), f.at(x + 0.9, 2.86, 0), f.at(x, 3.33, 0), f.at(x, 3.33, 0.48)].reverse(), '#e4dcc6', M.PLAIN);
  signs.add(f, x - 0.96, 2.02, 0.02, 0.78, 0.2, 'Grougar Row', '#f5f0e2', '#4a3130');
  signs.add(f, x + 0.78, 1.62, 0.02, 0.32, 0.21, '177', '#f6f1e4', '#4a3130', true);
}

/** The old post office at Queens Place: pale sandstone, red doors, a blind window over the corner. */
function postOffice(m: Mesher, f: Frame, w: number, d: number, h: House, signs: Signs) {
  const cut = '#e9e3d2', red = h.door!;
  m.box(f, -0.04, STOREY + 0.05, -d - 0.04, w + 0.04, STOREY + 0.28, 0.1, cut, M.PLAIN);
  const xs = [w * 0.16, w * 0.5, w * 0.84];
  xs.forEach((x, k) => {
    if (k === 0) { m.box(f, x - 0.5, STOREY + 0.75, 0, x + 0.5, STOREY + 2.4, 0.05, mixHex(h.wc, '#8d836a', 0.25), M.STONE, 'b'); }
    else sash(m, f, x, STOREY + 0.75, 0.95, 1.65, 0, '#f3eee0', { panes: 3, sill: cut, hood: true });
  });
  door(m, f, xs[0], 0, 0, red, cut, 1.3);
  sash(m, f, xs[1], 0.75, 1.05, 1.75, 0, '#f3eee0', { panes: 3, sill: cut, hood: true });
  door(m, f, xs[2], 0, 0, red, cut);
  signs.add(f, xs[1], STOREY - 0.42, 0.04, 2.3, 0.3, 'Old Post Office', '#e9e3d2', '#6b4a3a');
}

// ── Buildings with awkward plans ────────────────────────────────────────────
function block(m: Mesher, b: Block, signs: Signs): Solid {
  const kind = WALLS[b.wall], n = b.p.length, trim = b.trim ?? '#efe8d8';
  const key = b.shopEdges?.[0] ?? 0, K = b.p[key], L = b.p[(key + 1) % n];
  const base = (ground(K[0], K[1]) + ground(L[0], L[1])) / 2 + 0.06, y0 = b.y ?? 0;
  const lo = b.awning ? y0 : Math.min(...b.p.map(([x, z]) => ground(x, z))) - base - 0.4, top = y0 + b.h;
  const walls = (ring: [number, number][], outer: boolean) => ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], len = Math.hypot(bx - ax, bz - az), f = Frame.wall(bx, bz, ax, az, base);
    m.box(f, 0, lo, -0.01, len, top, 0, b.wc, kind, 'btdlr');
    if (b.awning) return;
    m.box(f, -0.05, top - 0.1, -0.25, len + 0.05, top + 0.45, 0.02, b.wc, kind, 'd');
    m.box(f, -0.08, top + 0.4, -0.3, len + 0.08, top + 0.55, 0.1, trim, M.PLAIN);
    const st = b.storeys ?? 2, sh = b.h / st;
    for (let s = 1; s < st; s++) m.box(f, 0, s * sh - 0.02, 0, len, s * sh + 0.18, 0.07, trim, M.PLAIN, 'b');
    const shop = outer && b.shopEdges?.includes(i);
    if (shop && len > 2.4) shopfront(m, f, 0.4, len - 0.4, 0, 0.02, '#46544f', 2.65, 0.4);
    const c = Math.max(1, Math.floor(len / 2.7));
    if (len > 1.6) for (let s = shop ? 1 : 0; s < st; s++)
      for (let k = 0; k < c; k++) {
        const x = (len * (k + 0.5)) / c, p = f.at(x, 0, 0.6);
        if (ground(p[0], p[2]) > base + s * sh + 0.6) continue;
        sash(m, f, x, s * sh + 0.8, Math.min(1.25, len / c - 0.7), 1.6, 0, trim, { panes: 2, hood: s > 0, shutters: undefined });
      }
  });
  walls(b.p, true);
  if (b.hole) walls(b.hole, false);
  const V = (p: [number, number][]) => p.map(([x, z]) => new THREE.Vector2(x, z));
  const outer = V(b.p), hole = b.hole ? [V(b.hole)] : [], pts = [...b.p, ...(b.hole ?? [])];
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(outer, hole)) {
    const T = [i, j, k].map((q): V3 => [pts[q][0], base + top, pts[q][1]]);
    const up = (T[1][2] - T[0][2]) * (T[2][0] - T[0][0]) - (T[1][0] - T[0][0]) * (T[2][2] - T[0][2]) > 0;
    m.poly(up ? T : T.reverse(), b.rc, b.awning ? M.IRON : M.RENDER);
    if (b.awning) m.poly(T.map(([x, y, z]): V3 => [x, y - b.h, z]).reverse(), b.wc, M.RENDER);
  }
  for (const [e, along, text] of b.signs ?? []) {
    const [ax, az] = b.p[e], [bx, bz] = b.p[(e + 1) % n], len = Math.hypot(bx - ax, bz - az);
    signs.add(Frame.wall(bx, bz, ax, az, base), len * along, 2.86, 0.2, 3.6, 0.44, text, '#46544f', '#f7f1df');
  }
  return { p: b.p, top: base + top };
}

/** Everything beyond the survey, as plain masses fading into the paper. */
function backdrop(chunks: Chunks) {
  const tones = ['#e4d8c4', '#d8c9c0', '#cfd3d0', '#dfc9b2'], roofs = ['#b98a72', '#a9aeb4', '#c4beb4', '#8c7f7c'];
  survey.far.forEach((b, i) => {
    const p = [0, 1, 2, 3].map((k): [number, number] => [b[k * 2], b[k * 2 + 1]]);
    let area = 0;
    p.forEach(([x, z], k) => { const [u, v] = p[(k + 1) % 4]; area += x * v - u * z; });
    if (area > 0) p.reverse(); // so each edge, read backwards, runs left to right from outside
    const cx = p.reduce((s, q) => s + q[0], 0) / 4, cz = p.reduce((s, q) => s + q[1], 0) / 4, m = chunks.at(cx, cz);
    const y = ground(cx, cz), h = Math.max(3.2, Math.min(b[8], 9));
    const [a, e] = [p[1], p[0]], f = Frame.wall(a[0], a[1], e[0], e[1], y), w = Math.hypot(a[0] - e[0], a[1] - e[1]), d = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
    m.box(f, 0, -3, -d, w, h, 0, tones[i % 4], M.RENDER, 'td');
    const s: RoofSpec = { c: roofs[i % 4], kind: M.IRON, trim: '#efe8d8', wall: tones[i % 4], wallKind: M.RENDER, over: 0.3, side: 0.3 }, pit = Math.min(0.5, 2.6 / (Math.min(w, d) / 2));
    if (w >= d) hip(m, f, w, d, h, pit, s);
    else hip(m, turn(f, w), d, w, h, pit, s);
  });
}

export function buildings(chunks: Chunks, signs: Signs): { solids: Solid[]; labels: Label[] } {
  const solids: Solid[] = [], labels: Label[] = [];
  HOUSES.forEach((h, i) => {
    const p = PRINTS[i], cx = (p[0][0] + p[2][0]) / 2, cz = (p[0][1] + p[2][1]) / 2;
    solids.push(house(chunks.at(cx, cz), h, i, signs));
    if (h.at) labels.push({ x: (h.f[0] + h.f[2]) / 2, z: (h.f[1] + h.f[3]) / 2, at: h.at });
  });
  for (const b of BLOCKS) {
    const s = block(chunks.at(b.p[0][0], b.p[0][1]), b, signs);
    if (b.awning) continue;
    solids.push(s);
    if (b.at) for (const e of b.shopEdges ?? [0]) {
      const [ax, az] = b.p[e], [bx, bz] = b.p[(e + 1) % b.p.length];
      labels.push({ x: (ax + bx) / 2, z: (az + bz) / 2, at: b.at });
    }
  }
  backdrop(chunks);
  return { solids, labels };
}
