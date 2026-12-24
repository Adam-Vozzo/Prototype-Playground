import { plate, sash } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import type { P2 } from '../section';
import { M } from '../shaders';

/** The frame of a wall between two points on the ground, left to right as seen from outside. */
export const wall = (a: P2, b: P2, y: number) => Frame.wall(a[0], a[1], b[0], b[1], y);
export const long = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** The same frame moved along. */
export const shift = (f: Frame, x: number, y: number, z: number) => { const p = f.at(x, y, z); return new Frame(p[0], p[1], p[2], f.ux, f.uz); };
/** A spot in a frame, on the map. */
export const spot = (f: Frame, x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };
/** Bare walls round a plan, from below ground to `top`. */
export function shell(m: Mesher, p: P2[], y: number, top: number, c: string, kind: number, lo = -3) {
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; m.box(wall(a, b, y), 0, lo, -0.02, long(a, b), top, 0, c, kind, 'btdlr'); });
}
/** A flat lid over a plan with no dents in it. */
export const lid = (m: Mesher, p: P2[], y: number, c: string, kind: number = M.RENDER) => m.poly(p.map(([x, z]): V3 => [x, y, z]), c, kind, undefined, [0, 1, 0]);
/** How far the ground stands above a floor, just outside a wall. */
export const rise = (f: Frame, x: number, z = 0.5) => { const p = f.at(x, 0, z); return ground(p[0], p[2]) - f.oy; };
export const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

/** The four walls of a rectangle in a frame, each with its own frame and length: front, right, back, left. */
export function sides(f: Frame, x0: number, x1: number, z0: number, z1: number): [Frame, number][] {
  const p = ([[x0, z1], [x1, z1], [x1, z0], [x0, z0]] as P2[]).map(([x, z]) => spot(f, x, z));
  return p.map((a, i) => { const b = p[(i + 1) % 4]; return [wall(a, b, f.oy), long(a, b)]; });
}
/** The joints of channelled stucco. */
export function joints(m: Mesher, f: Frame, x0: number, x1: number, y0: number, y1: number, c: string, step = 0.42, z = 0.012) {
  for (let y = y0 + step; y < y1 - 0.08; y += step) m.box(f, x0, y, z - 0.01, x1, y + 0.035, z, c, M.PLAIN, 'btdlr');
}
/** A moulding right round a rectangle. */
export const course = (m: Mesher, f: Frame, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, out: number, c: string) =>
  m.box(f, x0 - out, y0, z0 - out, x1 + out, y1, z1 + out, c, M.PLAIN);
/** Dentils under a cornice. */
export function dentils(m: Mesher, f: Frame, x0: number, x1: number, y: number, h: number, out: number, c: string, step = 0.46, z = 0) {
  const n = Math.max(1, Math.round((x1 - x0) / step));
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n, w = step * 0.24; m.box(f, x - w, y, z, x + w, y + h, z + out, c, M.PLAIN, 'bt'); }
}
/** A column on its base, swelling into a capital under a square slab. */
export function column(m: Mesher, f: Frame, x: number, z: number, y0: number, y1: number, r: number, c: string, trim: string, sides = 10) {
  const b = r * 1.36, cap = r * 1.5;
  m.box(f, x - b, y0, z - b, x + b, y0 + r * 0.5, z + b, trim, M.PLAIN, 'd');
  m.rod(f.at(x, y0 + r * 0.5, z), f.at(x, y0 + r * 0.95, z), r * 1.28, r * 1.1, trim, sides);
  m.rod(f.at(x, y0 + r * 0.95, z), f.at(x, y1 - r * 1.5, z), r, r * 0.86, c, sides, M.RENDER);
  m.rod(f.at(x, y1 - r * 1.5, z), f.at(x, y1 - r * 0.42, z), r * 0.88, r * 1.3, trim, sides);
  m.box(f, x - cap, y1 - r * 0.42, z - cap, x + cap, y1, z + cap, trim, M.PLAIN);
}
/** A stretch of wall with a round-headed way through it, from z0 to z1. */
export function opening(m: Mesher, f: Frame, x0: number, x1: number, y0: number, y1: number, w: number, spring: number, z0: number, z1: number, c: string, inner = c, back = true, seg = 9) {
  const x = (x0 + x1) / 2, r = w / 2, a = arc(x, spring, r, r, 180, 0, seg);
  m.box(f, x0, y0, z0, x - r, y1, z1, c, M.RENDER, back ? 'tdlr' : 'btdlr'); m.box(f, x + r, y0, z0, x1, y1, z1, c, M.RENDER, back ? 'tdlr' : 'btdlr');
  m.poly([f.at(x - r, y0, z1), f.at(x - r, y0, z0), f.at(x - r, spring, z0), f.at(x - r, spring, z1)], inner, M.RENDER);
  m.poly([f.at(x + r, y0, z0), f.at(x + r, y0, z1), f.at(x + r, spring, z1), f.at(x + r, spring, z0)], inner, M.RENDER);
  for (let i = 0; i < seg; i++) {
    const [p, q] = [a[i], a[i + 1]];
    m.poly([f.at(p[0], p[1], z1), f.at(q[0], q[1], z1), f.at(q[0], y1, z1), f.at(p[0], y1, z1)], c, M.RENDER, [p[0], p[1], q[0], q[1], q[0], y1, p[0], y1]);
    if (back) m.poly([f.at(q[0], q[1], z0), f.at(p[0], p[1], z0), f.at(p[0], y1, z0), f.at(q[0], y1, z0)], c, M.RENDER, [q[0], q[1], p[0], p[1], p[0], y1, q[0], y1]);
    m.poly([f.at(p[0], p[1], z1), f.at(p[0], p[1], z0), f.at(q[0], q[1], z0), f.at(q[0], q[1], z1)], inner, M.RENDER);
  }
}
/** The moulding round the head of an arch, and its keystone. */
export function archivolt(m: Mesher, f: Frame, x: number, spring: number, w: number, z: number, c: string, wide = 0.2, out = 0.07, seg = 9, key = true) {
  const r = w / 2, a = arc(x, spring, r, r, 0, 180, seg), b = arc(x, spring, r + wide, r + wide, 0, 180, seg);
  for (let i = 0; i < seg; i++) {
    m.poly([f.at(...a[i], z + out), f.at(...b[i], z + out), f.at(...b[i + 1], z + out), f.at(...a[i + 1], z + out)], c);
    m.poly([f.at(...b[i], z + out), f.at(...b[i], z), f.at(...b[i + 1], z), f.at(...b[i + 1], z + out)], c);
  }
  if (key) plate(m, f, [[x - 0.1, spring + r - 0.04], [x + 0.1, spring + r - 0.04], [x + 0.15, spring + r + wide + 0.12], [x - 0.15, spring + r + wide + 0.12]], z, z + out + 0.08, c);
}
/** A triangular gable standing on a cornice: a sunken field between raking mouldings. */
export function gablet(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, z0: number, z1: number, c: string, trim: string, out = 0.26, thick = 0.2) {
  const H = w / 2, e = (thick * H) / h;
  plate(m, f, [[x - H, y + 0.02], [x + H, y + 0.02], [x, y + h]], z0, z1, c, M.RENDER);
  plate(m, f, [[x + H - e, y], [x + H + 0.12, y], [x, y + h + 0.06], [x, y + h - thick]], z0 - 0.03, z1 + out, trim);
  plate(m, f, [[x - H - 0.12, y], [x - H + e, y], [x, y + h - thick], [x, y + h + 0.06]], z0 - 0.03, z1 + out, trim);
}
/** The same with a curved top. */
export function segment(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, z0: number, z1: number, c: string, trim: string, out = 0.3, thick = 0.3, n = 12) {
  const H = w / 2, a = arc(x, y, H, h, 0, 180, n), b = arc(x, y, H - thick, h - thick, 0, 180, n);
  plate(m, f, [[x, y + 0.02], ...arc(x, y + 0.02, H - 0.03, h - 0.04, 0, 180, n)], z0, z1, c, M.RENDER);
  for (let i = 0; i < n; i++) plate(m, f, [b[i], a[i], a[i + 1], b[i + 1]], z1 - 0.1, z1 + out, trim);
}
/** Something turned: rings of radius r at height y, from the bottom up. */
export function turned(m: Mesher, x: number, z: number, prof: P2[], seg: number, c: string | ((i: number, j: number) => string), kind: number = M.PLAIN) {
  const at = (i: number, [r, y]: P2): V3 => { const a = (i / seg) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  for (let j = 0; j + 1 < prof.length; j++) for (let i = 0; i < seg; i++) {
    const lo = prof[j], hi = prof[j + 1], col = typeof c === 'string' ? c : c(i, j);
    if (hi[0] < 0.02) m.poly([at(i, hi), at(i + 1, lo), at(i, lo)], col, kind);
    else m.poly([at(i, hi), at(i + 1, hi), at(i + 1, lo), at(i, lo)], col, kind);
  }
}
/** Steps down from a floor to the ground: x0 to x1, the top one ending at z. */
export function stair(m: Mesher, f: Frame, x0: number, x1: number, z: number, drop: number, c: string, tread = 0.32) {
  const n = Math.max(1, Math.round(drop / 0.17));
  for (let i = 0; i < n; i++) m.box(f, x0, -drop - 0.4, i ? z + tread * i : z - 0.1, x1, (-drop * i) / n, z + tread * (i + 1), i % 2 ? c : mixHex(c, '#ffffff', 0.12), M.STONE, 'bd');
  return z + tread * n;
}
/** A sash in a moulded surround, with a cornice, a gable or an arch for a hat. */
export function dressed(m: Mesher, f: Frame, x: number, y: number, w: number, h: number, sashc: string, trim: string, hat: 'flat' | 'tri' | 'arch' | 'none' = 'flat', panes = 2) {
  const W = w / 2 + 0.2;
  m.box(f, x - W, y - 0.02, 0, x + W, y + h + 0.24, 0.07, trim, M.PLAIN, 'b');
  sash(m, shift(f, 0, 0, 0.06), x, y, w, h, 0, sashc, { panes, sill: trim });
  for (const s of [-1, 1]) m.box(f, x + s * (W - 0.12) - 0.08, y - 0.42, 0, x + s * (W - 0.12) + 0.08, y - 0.13, 0.13, trim, M.PLAIN, 'bt');
  if (hat === 'none') return;
  const q = y + h + 0.24;
  m.box(f, x - W - 0.1, q, 0, x + W + 0.1, q + 0.13, 0.24, trim, M.PLAIN, 'b');
  if (hat === 'tri') plate(m, f, [[x - W - 0.08, q + 0.13], [x + W + 0.08, q + 0.13], [x, q + 0.13 + W * 0.55]], 0, 0.2, trim);
  else if (hat === 'arch') plate(m, f, [[x, q + 0.13], ...arc(x, q + 0.13, W + 0.06, W * 0.5, 0, 180, 8)], 0, 0.2, trim);
}
