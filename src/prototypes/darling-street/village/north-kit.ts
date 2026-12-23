import { glass, plate } from '../kit';
import { ground } from '../land';
import { Frame, hex, mixHex, type Mesher, type V3 } from '../mesher';
import { mark, shop, type Shop } from '../parade';
import { block, kerb } from '../props';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';

/** What `shop` gives back: the frame of its front, how wide that is, its mesh, and the frames of its left and right walls. */
export type Built = ReturnType<typeof shop>;
/** A shop, and whatever makes it itself. */
export interface Fronted extends Shop { more?(b: Brush, s: Built): void }

export const way = ([ax, az]: P2, [bx, bz]: P2): P2 => { const l = Math.hypot(bx - ax, bz - az); return [(bx - ax) / l, (bz - az) / l]; };
export const along = ([x, z]: P2, [u, v]: P2, d: number): P2 => [x + u * d, z + v * d];
/** A plan `d` deep behind a front from `a` to `e`. The lots lean, so their sides run `l` and `r` rather than square to the street. */
export const deep = (a: P2, e: P2, d: number, l: P2, r: P2 = l): P2[] => [a, e, along(e, r, d), along(a, l, d)];
/** The lower rooms behind a shop: its front, from and to metres back, height, walls, roof. */
export const tail = (a: P2, e: P2, l: P2, from: number, to: number, h: number, wc: string, rc: string): Shop => ({ p: deep(along(a, l, from), along(e, l, from), to - from, l), h, wc, rc, trim: wc, fronts: [] });

export function* put(b: Brush, all: Fronted[]) { for (const s of all) { const made = shop(b, s); s.more?.(b, made); yield; } }
export const marks = (all: Shop[]) => all.filter((s) => s.at).map(mark);

export interface Eaves {
  d: number; y?: number; deep?: number; drop?: number; c: string; edge: string; fg?: string;
  /** Lettering: which side of the building, how far along it 0..1, the words, their width. */
  names?: [side: number, at: number, text: string, w: number][];
}
/** An awning that turns corners. `run` is the wall it hangs from, left to right as seen from the street; `y0` the shop's floor. */
export function eaves({ chunks, signs }: Brush, y0: number, run: P2[], o: Eaves) {
  const nor = run.slice(1).map((e, i): P2 => { const [u, v] = way(run[i], e); return [-v, u]; }), y = o.y ?? 3.05, high = y + (o.deep ?? 0.42), top = high + (o.drop ?? 0.14), m = chunks.at(...run[1]);
  const out = run.map(([x, z], i): P2 => { const p = nor[Math.max(0, i - 1)], q = nor[Math.min(nor.length - 1, i)], k = o.d / (1 + p[0] * q[0] + p[1] * q[1]); return [x + (p[0] + q[0]) * k, z + (p[1] + q[1]) * k]; });
  const V = ([x, z]: P2, h: number): V3 => [x, y0 + h, z], under = mixHex(o.edge, '#8b8580', 0.4);
  nor.forEach((_, i) => {
    const a = run[i], e = run[i + 1], A = out[i], E = out[i + 1], g = Frame.wall(...A, ...E, y0), w = Math.hypot(E[0] - A[0], E[1] - A[1]);
    m.poly([V(A, high - 0.03), V(E, high - 0.03), V(e, top), V(a, top)], o.c, M.IRON);
    m.poly([V(E, y + 0.05), V(A, y + 0.05), V(a, y + 0.05), V(e, y + 0.05)], under, M.RENDER);
    m.box(g, 0, y, -0.05, w, high, 0.03, o.edge, M.PLAIN);
    const f = Frame.wall(...a, ...e, y0), l = Math.hypot(e[0] - a[0], e[1] - a[1]);
    for (let k = 0, n = Math.max(1, Math.round(l / 3)); k < n; k++) m.rod(f.at((l * (k + 0.5)) / n, high, o.d - 0.12), f.at((l * (k + 0.5)) / n, high + 1.35, 0.02), 0.018, 0.018, '#8d8a86', 3);
    for (const [k, at, text, W] of o.names ?? []) if (k === i) signs.add(g, w * at, y + 0.05, 0.05, W, high - y - 0.09, text, o.edge, o.fg ?? '#f5f1e6');
  });
  for (const k of [0, run.length - 1]) m.box(Frame.wall(...run[k], ...out[k], y0), 0, y, -0.025, o.d, high, 0.025, o.edge, M.PLAIN);
}

/** A board hanging under an awning, square to the wall, so that you read it as you walk along. */
export function hang({ signs, chunks }: Brush, f: Frame, x: number, text: string, bg: string, fg = '#f5f1e6', y = 2.55, w = 1.35, h = 0.36) {
  const o = f.at(x, 0, 1.25), g = new Frame(o[0], o[1], o[2], -f.uz, f.ux), m = chunks.at(o[0], o[2]);
  m.box(g, -w / 2, y, -0.05, w / 2, y + h, 0.05, bg, M.PLAIN);
  signs.add(g, 0, y + 0.03, 0.065, w - 0.08, h - 0.06, text, bg, fg);
  signs.add(new Frame(o[0], o[1], o[2], f.uz, -f.ux), 0, y + 0.03, 0.065, w - 0.08, h - 0.06, text, bg, fg);
  for (const s of [-1, 1]) m.rod(g.at(s * w * 0.4, y + h, 0), g.at(s * w * 0.4, y + h + 0.25, 0), 0.012, 0.012, '#6d6c6a', 3);
}
/** Brackets under a cornice: `n` of them from x0 to x1, or pairs at the places given. */
export const corbels = (m: Mesher, f: Frame, xs: number[], y: number, h: number, out: number, c: string, w = 0.16) => { for (const x of xs) { m.box(f, x - w / 2, y - h * 0.55, 0, x + w / 2, y, out, c, M.PLAIN); m.box(f, x - w / 2, y - h, 0, x + w / 2, y - h * 0.55, out * 0.5, c, M.PLAIN, 'bt'); } };
export const spread = (x0: number, x1: number, n: number) => Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1));
/** A moulded surround standing off the wall round a window. */
export function surround(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, c: string, out = 0.1, wide = 0.16) {
  const a = x - w / 2, b = x + w / 2;
  for (const s of [a - wide, b]) m.box(f, s, y, 0, s + wide, y + h, out, c, M.PLAIN, 'bt');
  m.box(f, a - wide - 0.05, y + h, 0, b + wide + 0.05, y + h + wide, out + 0.05, c, M.PLAIN, 'b');
}
/** An air conditioner on top of an awning. */
export function cooler(m: Mesher, f: Frame, x: number, y: number, z = 0.75) {
  m.box(f, x - 0.42, y, z - 0.17, x + 0.42, y + 0.62, z + 0.17, '#dcdbd4', M.PLAIN, 'd');
  const o = f.at(x - 0.1, y + 0.31, z + 0.18);
  m.poly(Array.from({ length: 10 }, (_, i): V3 => [o[0] + f.ux * Math.cos(i * 0.628) * 0.24, o[1] + Math.sin(i * 0.628) * 0.24, o[2] + f.uz * Math.cos(i * 0.628) * 0.24]), '#9c9d9b');
}
/** A lozenge of tile let into brickwork. */
export const lozenge = (m: Mesher, f: Frame, x: number, y: number, r: number, c: string, z = 0) => plate(m, f, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]], z, z + 0.04, c);
/** A great arched window whose foot is hidden by the awning. */
export function fanlight(m: Mesher, f: Frame, x: number, y: number, r: number, c: string, bars: number, pane?: string) {
  const pts = Array.from({ length: 15 }, (_, i): P2 => { const a = (Math.PI * i) / 14; return [x + Math.cos(a) * r, y + 0.3 + Math.sin(a) * r]; });
  const ring = pts.map(([u, v]): P2 => [x + (u - x) * 1.06, v + (v - y - 0.3) * 0.06]);
  plate(m, f, [[x, y], [x + r * 1.06, y], ...ring, [x - r * 1.06, y]], 0, 0.06, c);
  if (pane) { plate(m, f, [[x, y], [x + r * 0.97, y], ...pts.map(([u, v]): P2 => [x + (u - x) * 0.97, v]), [x - r * 0.97, y]], 0.05, 0.075, pane, M.RENDER); return; }
  const cut: P2[] = [[x, y], [x + r, y], ...pts, [x - r, y]];
  m.poly(cut.map(([u, v]) => f.at(u, v, 0.08)), '#8fa3b0', M.GLASS, cut.flatMap(([u, v]) => [7.02 + (0.96 * (u - x + r)) / (2 * r), (v - y) / (r + 0.3)]));
  for (let i = 1; i < bars; i++) { const u = -r + (2 * r * i) / bars; m.box(f, x + u - 0.04, y, 0.07, x + u + 0.04, y + 0.3 + Math.sqrt(r * r - u * u), 0.12, c, M.PLAIN, 'btd'); }
}

// ── On the footpath ─────────────────────────────────────────────────────────
/** The council's litter bins, a green one and a grey, side by side along the kerb. */
export function bins({ chunks, discs }: Brush, x: number, z: number, [u, v]: P2, tones = ['#3f5a4b', '#a39a8c']) {
  tones.forEach((c, i) => {
    const p = kerb(x + u * i * 0.85, z + v * i * 0.85, 0.45), y = ground(...p), m = chunks.at(...p);
    m.rod([p[0], y, p[1]], [p[0], y + 0.98, p[1]], 0.31, 0.31, c, 10);
    m.rod([p[0], y + 0.98, p[1]], [p[0], y + 1.08, p[1]], 0.34, 0.3, mixHex(c, '#2b2d32', 0.25), 10);
    m.blob([p[0], y + 1.09, p[1]], [0.22, 0.03, 0.22], '#3a3b3e', 1, 0, 8);
    discs.push([p[0], p[1], 0.36]);
  });
}
/** A ticket machine for the parking, facing along `a`. */
export function ticket({ chunks, discs }: Brush, x: number, z: number, a: number) {
  const p = kerb(x, z, 0.4), f = new Frame(p[0], ground(...p), p[1], Math.sin(a), -Math.cos(a)), m = chunks.at(...p);
  m.box(f, -0.17, 0, -0.14, 0.17, 1.15, 0.14, '#9aa3a8', M.PLAIN, 'd');
  m.box(f, -0.19, 1.15, -0.16, 0.19, 1.62, 0.16, '#e4e6e4', M.PLAIN);
  m.box(f, -0.15, 1.42, 0.16, 0.15, 1.58, 0.17, '#4f6fa8', M.PLAIN, 'b'); m.box(f, -0.1, 1.2, 0.16, 0.1, 1.36, 0.17, '#d8c24a', M.PLAIN, 'b');
  discs.push([p[0], p[1], 0.25]);
}
/** A long concrete trough of clipped shrubs. */
export function trough(b: Brush, x: number, z: number, [u, v]: P2, w = 1.5) {
  const p = kerb(x, z, 0.5), y = ground(...p), f = new Frame(p[0], y, p[1], u, v), m = b.chunks.at(...p);
  m.box(f, -w / 2, 0, -0.26, w / 2, 0.42, 0.26, '#cfc3a6', M.RENDER);
  m.box(f, -w / 2 - 0.04, 0.42, -0.3, w / 2 + 0.04, 0.5, 0.3, '#ddd2b8', M.RENDER);
  for (const s of [-0.3, 0.3]) b.leaves.clump(f.at(s * w, 0.75, 0), [0.32, 0.3, 0.26], 9, 0.34, ['#7f9c5c', '#a3b46a', '#6c8a55'].map(hex), b.rand, 0.5);
  block(b, p[0], p[1], 0.42, 0.42, 0.6);
}
/** A timber table with a bench either side. */
export function picnic(b: Brush, x: number, z: number, [u, v]: P2, c = '#c79a63') {
  const f = new Frame(x, ground(x, z), z, u, v), m = b.chunks.at(x, z);
  m.box(f, -0.8, 0.7, -0.36, 0.8, 0.76, 0.36, c, M.BOARD);
  for (const s of [-0.62, 0.62]) { m.box(f, -0.8, 0.42, s - 0.13, 0.8, 0.47, s + 0.13, c, M.BOARD); for (const e of [-0.6, 0.6]) m.box(f, e - 0.04, 0, s - 0.1, e + 0.04, 0.42, s + 0.1, mixHex(c, '#6b4a30', 0.3), M.PLAIN, 'd'); }
  for (const e of [-0.6, 0.6]) m.box(f, e - 0.04, 0, -0.26, e + 0.04, 0.7, 0.26, mixHex(c, '#6b4a30', 0.3), M.PLAIN, 'd');
  block(b, x, z, 0.8, 0.7);
}
/** Strip windows between brick, with a painted column at every bay: one wall of the flats at the corner of Church Street. */
export function strips(m: Mesher, f: Frame, x0: number, x1: number, y: number, floors: number, bays: number, blue: string) {
  const bw = (x1 - x0) / bays, tall = 2.85;
  for (let k = 0; k < floors; k++) {
    const s = y + k * tall + 1.2, t = y + (k + 1) * tall - 0.05;
    for (let i = 0; i < bays; i++) {
      const a = x0 + bw * i + 0.14, w = bw - 0.28;
      m.box(f, a, s, 0, a + w, t, 0.05, '#dfe3e2', M.PLAIN, 'b');
      for (let q = 0; q < 2; q++) glass(m, f, a + 0.07 + (w * q) / 2, s + 0.08, a + (w * (q + 1)) / 2 - 0.05, t - 0.08, 0.065);
    }
    m.box(f, x0, s - 0.1, 0, x1, s, 0.1, '#cfd4d3', M.PLAIN, 'b');
  }
  for (let i = 0; i <= bays; i++) { const x = Math.min(x1 - 0.13, Math.max(x0 + 0.13, x0 + bw * i)); m.box(f, x - 0.13, y, 0, x + 0.13, y + floors * tall, 0.22, blue, M.PLAIN, 'bd'); }
}
/** Clears the lot-line fences off a run of shop walls: a strip either side of each. */
export const clear = (...run: P2[]): P2[][] => run.slice(1).map((e, i) => { const a = run[i], [u, v] = way(a, e), at = ([x, z]: P2, s: number, o: number): P2 => [x + u * s - v * o, z + v * s + u * o]; return [at(a, -0.8, -1.3), at(e, 0.8, -1.3), at(e, 0.8, 1.6), at(a, -0.8, 1.6)]; });
