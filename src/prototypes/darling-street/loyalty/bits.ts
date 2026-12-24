import { hipOver } from '../kit';
import { ground } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import type { Brush, P2 } from '../section';
import { M } from '../shaders';

export type Lot = [number, number, number, number];
/** Which way the lots run back from the street: north of it, and south of it. */
export const NORTHWARD: P2 = [0.455, -0.89], SOUTHWARD: P2 = [-0.21, 0.978];
/** A lot's plan, from `from` to `to` metres back along its own slant: front left, front right, and round the back. */
export const plot = ([ax, az, bx, bz]: Lot, from: number, to: number, [u, v]: P2): P2[] =>
  [[ax + u * from, az + v * from], [bx + u * from, bz + v * from], [bx + u * to, bz + v * to], [ax + u * to, az + v * to]];
export const wall = (a: P2, b: P2, y: number) => Frame.wall(a[0], a[1], b[0], b[1], y);
export const long = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const mid = (p: P2[]): P2 => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
export const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
/** The level of the footpath outside a wall. */
export const doorstep = (a: P2, b: P2) => { const p = wall(a, b, 0).at(long(a, b) / 2, 0, 0.4); return ground(p[0], p[2]); };
export const shell = (m: Mesher, p: P2[], y: number, top: number, c: string, kind: number, lo = -3) =>
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; m.box(wall(a, b, y), 0, lo, -0.02, long(a, b), top, 0, c, kind, 'btdlr'); });
export const lid = (m: Mesher, p: P2[], y: number, c: string, kind: number = M.RENDER) => m.poly(p.map(([x, z]): V3 => [x, y, z]), c, kind, undefined, [0, 1, 0]);
const flat = new Frame(0, 0, 0, 1, 0);

/** A plain building: walls, and a roof that's flat or hipped. `y` is its floor. */
export function mass(b: Brush, p: P2[], y: number, h: number, wc: string, rc: string, o: { pitch?: number; kind?: number; roof?: number; lo?: number } = {}) {
  const m = b.chunks.at(...mid(p));
  shell(m, p, y, h, wc, o.kind ?? M.RENDER, o.lo ?? -5);
  if (o.pitch) hipOver(m, flat, p, y + h, o.pitch, 0.25, rc, o.roof ?? M.IRON, '#d9d5c8');
  else { lid(m, p, y + h - 0.12, rc, o.roof ?? M.IRON); p.forEach((a, i) => { const q = p[(i + 1) % p.length]; m.box(wall(a, q, y), 0, h - 0.2, -0.18, long(a, q), h + 0.04, 0.03, mixHex(wc, '#ffffff', 0.3), M.PLAIN, 'd'); }); }
  b.solids.push({ p, top: y + h });
}

/** A shaped top to a wall: its right-hand outline from the foot up, mirrored, with a moulding along it. */
export function shaped(m: Mesher, f: Frame, x: number, y: number, half: P2[], c: string, trim: string, o: { z?: number; back?: number; r?: number; kind?: number } = {}) {
  const P = ([[0, 0], ...half, ...half.filter((q) => q[0] > 0.02).map(([a, b]): P2 => [-a, b]).reverse()] as P2[]).map(([a, b]): P2 => [x + a, y + b]);
  const z = o.z ?? 0.03, back = o.back ?? -0.21, r = o.r ?? 0.08;
  m.poly(P.map(([a, b]) => f.at(a, b, z)), c, o.kind ?? M.RENDER, P.flat());
  m.poly([P[0], ...P.slice(1).reverse()].map(([a, b]) => f.at(a, b, back)), c, o.kind ?? M.RENDER);
  for (let i = 1; i < P.length - 1; i++) {
    const [a, b] = P[i], [u, v] = P[i + 1];
    m.poly([f.at(a, b, z), f.at(a, b, back), f.at(u, v, back), f.at(u, v, z)], trim, M.PLAIN);
    if (r) m.rod(f.at(a, b, z), f.at(u, v, z), r, r, trim, 4);
  }
}
/** A flat round boss. */
export const boss = (m: Mesher, f: Frame, x: number, y: number, z: number, rx: number, ry: number, c: string, n = 14) => m.poly(arc(x, y, rx, ry, 0, 360 - 360 / n, n - 1).map(([a, b]) => f.at(a, b, z)), c, M.PLAIN);
/** A turned finial: a ball on a stem with a spike. */
export function finial(m: Mesher, f: Frame, x: number, y: number, z: number, c: string, s = 1) {
  m.box(f, x - 0.15 * s, y, z - 0.15 * s, x + 0.15 * s, y + 0.2 * s, z + 0.15 * s, c, M.PLAIN, 'd');
  m.blob(f.at(x, y + 0.42 * s, z), [0.2 * s, 0.22 * s, 0.2 * s], c, 1, 0, 7);
  m.rod(f.at(x, y + 0.6 * s, z), f.at(x, y + 0.98 * s, z), 0.07 * s, 0.015, c, 5);
}
/** A pierced parapet between a plinth and a coping, with a pier every so often. */
export function fret(m: Mesher, f: Frame, x0: number, x1: number, y: number, h: number, c: string, trim: string, piers: number[] = []) {
  m.box(f, x0, y, -0.24, x1, y + 0.16, 0.12, trim, M.PLAIN);
  m.box(f, x0, y + h - 0.14, -0.26, x1, y + h, 0.1, trim, M.PLAIN);
  const w = x1 - x0, t = h - 0.3;
  m.poly([f.at(x0, y + 0.16, -0.05), f.at(x1, y + 0.16, -0.05), f.at(x1, y + h - 0.14, -0.05), f.at(x0, y + h - 0.14, -0.05)], c, M.LATTICE, [0, 0, w, 0, w, t, 0, t]);
  for (const x of piers) { m.box(f, x - 0.2, y - 0.02, -0.28, x + 0.2, y + h + 0.06, 0.135, c, M.RENDER); m.box(f, x - 0.13, y - 0.55, 0, x + 0.13, y, 0.2, trim, M.PLAIN, 'b'); }
}
/** A row of small blocks under a cornice. */
export const dentils = (m: Mesher, f: Frame, x0: number, x1: number, y: number, c: string, step = 0.34, h = 0.16, out = 0.16) => {
  const n = Math.max(1, Math.round((x1 - x0) / step));
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; m.box(f, x - step * 0.24, y, 0, x + step * 0.24, y + h, out, c, M.PLAIN, 'b'); }
};
/** An air conditioner's outdoor unit, sitting on an awning. */
export function cooler(m: Mesher, f: Frame, x: number, y: number, z: number) {
  m.box(f, x - 0.42, y, z - 0.17, x + 0.42, y + 0.66, z + 0.17, '#e6e5dd', M.PLAIN, 'd');
  boss(m, f, x - 0.1, y + 0.33, z + 0.18, 0.25, 0.25, '#a9aba6', 10);
}
/** A panelled bulkhead-to-pavement pilaster. */
export const pilaster = (m: Mesher, f: Frame, x: number, w: number, y0: number, y1: number, c: string, out = 0.1) => { m.box(f, x - w / 2, y0, 0, x + w / 2, y1, out, c, M.RENDER, 'bd'); m.box(f, x - w / 2 - 0.06, y1 - 0.24, 0, x + w / 2 + 0.06, y1, out + 0.08, c, M.PLAIN, 'b'); };

/** A frame stood on its end, so that lettering reads up a board. */
class Upended extends Frame { override at(x: number, y: number, z: number): V3 { return super.at(-y, x, z); } }
/** A narrow board standing out from a wall, lettered up both sides. */
export function blade({ chunks, signs }: Brush, f: Frame, x: number, y0: number, y1: number, w: number, text: string, bg: string, fg: string) {
  const [px, py, pz] = f.at(x, 0, 0.12), m = chunks.at(px, pz);
  for (const s of [1, -1]) {
    // One face looks each way along the street.
    const o = s > 0 ? new Upended(px, py, pz, -f.uz, f.ux) : new Upended(px - f.uz * w, py, pz + f.ux * w, f.uz, -f.ux);
    if (text) signs.add(o, (y0 + y1) / 2, -w + 0.02, 0.06, y1 - y0 - 0.06, w - 0.04, text, bg, fg);
  }
  m.box(new Frame(px, py, pz, -f.uz, f.ux), 0, y0, -0.05, w, y1, 0.05, bg, M.PLAIN);
}
/** A drum with a lid. */
export function drum(m: Mesher, x: number, z: number, y0: number, y1: number, r0: number, r1: number, c: string, n = 18, kind: number = M.STONE) {
  m.rod([x, y0, z], [x, y1, z], r0, r1, c, n, kind);
  m.poly(Array.from({ length: n }, (_, i): V3 => { const a = (-i / n) * Math.PI * 2; return [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1]; }), mixHex(c, '#ffffff', 0.12), M.RENDER, undefined, [0, 1, 0]);
}
/** A square block about a frame's origin that narrows as it rises. */
export function taper(m: Mesher, f: Frame, w0: number, y0: number, w1: number, y1: number, c: string, kind: number = M.STONE) {
  for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const at = (s: number, w: number, y: number): V3 => f.at(a * w + b * s * w, y, b * w - a * s * w);
    m.poly([at(1, w0, y0), at(-1, w0, y0), at(-1, w1, y1), at(1, w1, y1)], c, kind, [0, 0, w0 * 2, 0, w0 + w1, y1 - y0, w0 - w1, y1 - y0]);
  }
  m.poly([f.at(-w1, y1, w1), f.at(w1, y1, w1), f.at(w1, y1, -w1), f.at(-w1, y1, -w1)], mixHex(c, '#ffffff', 0.12), M.RENDER);
}
/** A post in the footpath that you walk round. */
export function bollard(b: Brush, x: number, z: number, c = '#33363b', h = 0.95, r = 0.075) {
  const y = ground(x, z), m = b.chunks.at(x, z);
  m.rod([x, y - 0.1, z], [x, y + h, z], r, r * 0.9, c, 7); m.rod([x, y + h - 0.16, z], [x, y + h - 0.1, z], r * 1.35, r * 1.35, mixHex(c, '#ffffff', 0.15), 7); m.blob([x, y + h, z], [r, r * 0.8, r], c, 1, 0, 6);
  b.discs.push([x, z, r + 0.05]);
}

/** Outlines for shaped gables, right-hand half from the foot up. `W` is half the width. */
export const DUTCH = (W: number, h: number): P2[] => [[W, 0], [W, h * 0.16], [W * 0.9, h * 0.2], [W * 0.8, h * 0.29], [W * 0.75, h * 0.42], [W * 0.68, h * 0.53], [W * 0.54, h * 0.58], [W * 0.54, h * 0.67], [W * 0.46, h * 0.8], [W * 0.32, h * 0.91], [W * 0.16, h * 0.98], [0, h]];
export const SCROLL = (W: number, h: number): P2[] => [[W, 0], [W, h * 0.2], [W * 0.93, h * 0.36], [W * 0.8, h * 0.44], [W * 0.68, h * 0.42], [W * 0.62, h * 0.52], [W * 0.58, h * 0.72], [W * 0.46, h * 0.86], [W * 0.26, h * 0.96], [0, h]];
export const SWOOP = (W: number, h: number): P2[] => [[W, 0], [W, h * 0.1], [W * 0.8, h * 0.13], [W * 0.62, h * 0.24], [W * 0.48, h * 0.46], [W * 0.38, h * 0.76], [W * 0.3, h * 0.86], [W * 0.3, h * 0.95], [W * 0.15, h], [0, h]];
export const ARCH = (W: number, h: number, foot = 0.3): P2[] => [[W, 0], [W, h * foot], ...arc(0, h * foot, W * 0.86, h * (1 - foot), 0, 90, 7)];
