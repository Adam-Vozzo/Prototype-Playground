import { Frame, mixHex, type Mesher, type V3 } from './mesher';
import { finish, TOWN, type Brush, type Job, type P2, type Section } from './section';
import { among, ground, heir, inside, joined, roadAt, verge } from './land';
import { M } from './shaders';
import type { Signs } from './signs';
import { hex } from './mesher';
import type { CarKind, Fence } from './town';

/** Fence lines that stop you, as segments. */
export type Seg = [number, number, number, number];

const PROFILE: Record<CarKind, { l: number; w: number; body: [number, number][]; glass: [number, number][] }> = {
  hatch: { l: 4, w: 1.74, body: [[-2, 0.32], [2, 0.32], [2.02, 0.72], [1.75, 0.92], [0.98, 1], [-1.95, 1.02], [-2.03, 0.7]], glass: [[0.98, 0.99], [0.3, 1.5], [-1.35, 1.52], [-1.9, 1.01]] },
  wagon: { l: 4.6, w: 1.84, body: [[-2.3, 0.36], [2.3, 0.36], [2.32, 0.82], [2.02, 1.04], [1.15, 1.12], [-2.28, 1.14], [-2.33, 0.76]], glass: [[1.15, 1.11], [0.5, 1.68], [-1.9, 1.72], [-2.24, 1.13]] },
  van: { l: 4.9, w: 1.92, body: [[-2.45, 0.36], [2.42, 0.36], [2.46, 0.9], [2.2, 1.16], [1.7, 1.22], [-2.46, 1.24]], glass: [[1.7, 1.21], [1.12, 1.98], [-2.36, 2.02], [-2.44, 1.23]] },
  ute: { l: 5.1, w: 1.86, body: [[-2.55, 0.42], [2.55, 0.42], [2.57, 0.9], [2.28, 1.1], [1.35, 1.16], [-2.56, 1.14]], glass: [[1.35, 1.15], [0.78, 1.72], [-0.5, 1.74], [-0.72, 1.15]] },
};

export function car(m: Mesher, x: number, z: number, deg: number, c: string, kind: CarKind) {
  const q = PROFILE[kind], a = (deg * Math.PI) / 180, ux = Math.cos(a), uz = Math.sin(a), e = q.l * 0.4;
  const y = ground(x, z), slope = (ground(x + ux * e, z + uz * e) - ground(x - ux * e, z - uz * e)) / (2 * e);
  const P = (l: number, h: number, s: number): V3 => [x + ux * l - uz * s, y + h + l * slope + 0.02, z + uz * l + ux * s];
  const W = q.w / 2, dark = '#5d6a78', lite = mixHex(c, '#ffffff', 0.25);
  // Extrude a side profile; the cabin leans in towards the roof.
  const shell = (p: [number, number][], wa: number, wb: number, y0: number, y1: number, col: string, kindOf: (i: number) => [string, number]) => {
    const wid = (h: number) => wa + (wb - wa) * Math.min(1, Math.max(0, (h - y0) / (y1 - y0)));
    m.poly(p.map(([l, h]) => P(l, h, wid(h))), col, M.PLAIN);
    m.poly([...p].reverse().map(([l, h]) => P(l, h, -wid(h))), col, M.PLAIN);
    p.forEach(([l0, h0], i) => {
      const [l1, h1] = p[(i + 1) % p.length], [cc, k] = kindOf(i);
      m.poly([P(l0, h0, wid(h0)), P(l0, h0, -wid(h0)), P(l1, h1, -wid(h1)), P(l1, h1, wid(h1))], cc, k, [0, 0, 1, 0, 1, 1, 0, 1]);
    });
  };
  const top = Math.max(...q.glass.map((p) => p[1])), sill = q.glass[0][1];
  shell(q.body, W, W * 0.96, 0.3, sill, c, () => [c, M.PLAIN]);
  shell(q.glass, W * 0.95, W * 0.78, sill, top, c, (i) => (i === 1 ? [lite, M.PLAIN] : [dark, M.GLASS]));
  // Side windows sit just outside the cabin.
  const inset = q.glass.map(([l, h], i): [number, number] => [l + (i === 0 ? -0.28 : i === 1 ? -0.1 : i === 2 ? 0.1 : 0.2), h + (i === 1 || i === 2 ? -0.1 : 0.04)]);
  const wid = (h: number) => W * 0.95 + (W * 0.78 - W * 0.95) * ((h - sill) / (top - sill)) + 0.012;
  const panes = kind === 'van' ? [[0.62, 1]] : [[0, 0.46], [0.5, 1]];
  for (const [t0, t1] of panes) {
    const L = (t: number, hi: boolean): [number, number] => hi ? [inset[2][0] + (inset[1][0] - inset[2][0]) * t, inset[1][1]] : [inset[3][0] + (inset[0][0] - inset[3][0]) * t, inset[0][1]];
    const w4 = [L(t0, false), L(t1, false), L(t1, true), L(t0, true)];
    m.poly(w4.map(([l, h]) => P(l, h, wid(h))), dark, M.GLASS, [0, 0, 1, 0, 1, 1, 0, 1]);
    m.poly([...w4].reverse().map(([l, h]) => P(l, h, -wid(h))), dark, M.GLASS, [1, 1, 0, 1, 0, 0, 1, 0]);
  }
  for (const s of [-1, 1]) {
    for (const l of [q.l * 0.31, -q.l * 0.31]) {
      m.rod(P(l, 0.33, s * (W - 0.2)), P(l, 0.33, s * (W + 0.02)), 0.33, 0.33, '#3b3b41', 10);
      const hub = Array.from({ length: 8 }, (_, i): V3 => P(l + Math.cos(i * 0.785) * 0.19, 0.33 + Math.sin(i * 0.785) * 0.19, s * (W + 0.03)));
      m.poly(s > 0 ? hub : hub.reverse(), '#c9c6be', M.PLAIN);
      const tyre = Array.from({ length: 10 }, (_, i): V3 => P(l + Math.cos(i * 0.628) * 0.33, 0.33 + Math.sin(i * 0.628) * 0.33, s * (W + 0.02)));
      m.poly(s > 0 ? tyre : tyre.reverse(), '#3b3b41', M.PLAIN);
    }
    const f = q.l / 2 + 0.03, b = -q.l / 2 - 0.04, s0 = s * W * 0.62, s1 = s * W * 0.94, hi = sill - 0.24;
    m.poly([P(f, hi - 0.16, s0), P(f, hi - 0.16, s1), P(f - 0.05, hi, s1), P(f - 0.05, hi, s0)], '#fff3c9', M.PLAIN);
    m.poly([P(b, hi - 0.16, s0), P(b, hi - 0.16, s1), P(b + 0.04, hi + 0.06, s1), P(b + 0.04, hi + 0.06, s0)], '#c8493d', M.PLAIN);
    // Door seams, handles, a dark sill, and yellow New South Wales plates.
    const side = (l0: number, l1: number, h0: number, h1: number, col: string) => m.poly([P(l0, h0, s * (W + 0.008)), P(l1, h0, s * (W + 0.008)), P(l1, h1, s * (W * 0.985 + 0.008)), P(l0, h1, s * (W * 0.985 + 0.008))], col, M.PLAIN);
    const seam = mixHex(c, '#2b2a33', 0.55), hinge = kind === 'van' || kind === 'ute' ? [0.62 * q.l * 0.36, -0.02 * q.l] : [q.l * 0.19, -q.l * 0.045, -q.l * 0.24];
    for (const l of hinge) side(l - 0.012, l + 0.012, 0.42, sill - 0.02, seam);
    side(hinge[1] + 0.1, hinge[1] + 0.26, sill - 0.16, sill - 0.12, seam);
    side(-q.l * 0.2, q.l * 0.2, 0.31, 0.4, '#4a4a52');
    const e = s > 0 ? f : b, py = kind === 'ute' || s < 0 ? sill - 0.42 : 0.42;
    m.poly([P(e, py, -0.24), P(e, py, 0.24), P(e, py + 0.13, 0.24), P(e, py + 0.13, -0.24)], '#efc94c', M.PLAIN);
  }
  if (kind === 'ute') {
    const p = [[-0.8, 1.16], [-2.45, 1.16]];
    m.poly([P(p[0][0], 1.165, W * 0.82), P(p[0][0], 1.165, -W * 0.82), P(p[1][0], 1.155, -W * 0.82), P(p[1][0], 1.155, W * 0.82)], '#4e5056', M.PLAIN);
  }
}

const toSeg = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const FENCE_KIND = { bars: M.BARS, picket: M.PICKET, paling: M.PALING, board: M.BOARD, lattice: M.LATTICE, render: M.RENDER, iron: M.IRON, stone: M.STONE, brick: M.BRICK } as const;
/** One stretch of fence, stepping or sloping with the footpath. Cut-out patterns get rails and posts; solid ones get a cap. */
export function fence(m: Mesher, q: Fence, ax: number, az: number, bx: number, bz: number) {
  const l = Math.hypot(bx - ax, bz - az), y0 = ground(ax, az), y1 = ground(bx, bz), b = q.base?.[0] ?? 0, kind = FENCE_KIND[q.k], thick = q.k === 'render' || q.k === 'stone' || q.k === 'brick';
  const slab = (lo: number, hi: number, t: number, c: string, k: number) => {
    const nx = (-(bz - az) / l) * t, nz = ((bx - ax) / l) * t, A = (x: number, z: number, y: number, s: number): V3 => [x + nx * s, y, z + nz * s];
    for (const s of [1, -1]) {
      const v = [A(ax, az, y0 + lo, s), A(bx, bz, y1 + lo, s), A(bx, bz, y1 + hi, s), A(ax, az, y0 + hi, s)], uv = [0, 0, l, 0, l, hi - lo, 0, hi - lo];
      if (s > 0) m.poly(v, c, k, uv); else m.poly(v.reverse(), c, k, [0, hi - lo, l, hi - lo, l, 0, 0, 0]);
    }
    m.poly([A(ax, az, y0 + hi, 1), A(bx, bz, y1 + hi, 1), A(bx, bz, y1 + hi, -1), A(ax, az, y0 + hi, -1)], mixHex(c, '#ffffff', 0.18), M.PLAIN);
    for (const [x, z, y, s] of [[ax, az, y0, 1], [bx, bz, y1, -1]]) m.poly([A(x, z, y + lo, -s), A(x, z, y + lo, s), A(x, z, y + hi, s), A(x, z, y + hi, -s)], c, k);
  };
  if (q.base) slab(-0.2, b, 0.13, q.base[1], FENCE_KIND[q.base[2]]);
  if (thick) { slab(b - (b ? 0 : 0.2), b + q.h, 0.11, q.c, kind); if (q.cap) slab(b + q.h, b + q.h + 0.08, 0.16, q.cap, M.STONE); return; }
  const unit = q.k === 'bars' || q.k === 'picket' ? 1 : q.h;
  m.poly([[ax, y0 + b - (b ? 0 : 0.05), az], [bx, y1 + b - (b ? 0 : 0.05), bz], [bx, y1 + b + q.h, bz], [ax, y0 + b + q.h, az]], q.c, kind, [0, 0, l, 0, l, unit, 0, unit]);
  const post = q.cap ?? q.c, r = q.k === 'bars' ? 0.03 : 0.055;
  for (const [x, z, y] of [[ax, az, y0], [bx, bz, y1]]) m.rod([x, y - 0.1, z], [x, y + b + q.h + (q.k === 'picket' ? 0.02 : 0.05), z], r, r, post, 5);
  if (q.k !== 'picket' && q.k !== 'paling') m.rod([ax, y0 + b + q.h, az], [bx, y1 + b + q.h, bz], r * 0.9, r * 0.9, post, 5);
}

/** A sign or two on a galvanised pole. */
export function postSign(m: Mesher, x: number, z: number, h: number, c = '#9ba09f') { const y = ground(x, z); m.rod([x, y - 0.1, z], [x, y + h, z], 0.033, 0.033, c, 6); return y; }

/** A bentwood café chair. `a` is the way its sitter looks: 0 is east, a quarter turn is south. */
export function chair(m: Mesher, x: number, z: number, a: number, c: string) {
  const f = new Frame(x, ground(x, z), z, Math.sin(a), -Math.cos(a)), dark = mixHex(c, '#3a2a22', 0.3);
  for (const s of [-1, 1]) {
    m.rod(f.at(s * 0.18, 0, 0.17), f.at(s * 0.15, 0.45, 0.14), 0.018, 0.02, dark, 4);
    m.rod(f.at(s * 0.18, 0, -0.2), f.at(s * 0.17, 0.45, -0.15), 0.018, 0.02, dark, 4);
    m.rod(f.at(s * 0.17, 0.45, -0.15), f.at(s * 0.13, 0.84, -0.22), 0.02, 0.02, c, 4);
  }
  m.rod(f.at(-0.13, 0.84, -0.22), f.at(0.13, 0.84, -0.22), 0.026, 0.026, c, 4);
  m.box(f, -0.1, 0.52, -0.2, 0.1, 0.8, -0.17, c, M.PLAIN, 'td');
  m.rod(f.at(0, 0.43, 0), f.at(0, 0.47, 0), 0.21, 0.21, dark, 8);
  m.poly(Array.from({ length: 8 }, (_, i): V3 => f.at(Math.cos(i * 0.785) * 0.21, 0.472, Math.sin(i * 0.785) * 0.21)), c, M.PLAIN);
}
export function stool(m: Mesher, x: number, z: number, c: string, h = 0.66) {
  const y = ground(x, z);
  for (let k = 0; k < 4; k++) m.rod([x + Math.cos(k * 1.571 + 0.785) * 0.2, y, z + Math.sin(k * 1.571 + 0.785) * 0.2], [x + Math.cos(k * 1.571 + 0.785) * 0.12, y + h, z + Math.sin(k * 1.571 + 0.785) * 0.12], 0.018, 0.018, c, 4);
  m.blob([x, y + h, z], [0.17, 0.035, 0.17], c, 1, 0, 8);
}

export interface Seating { top?: string; chairs?: number[]; stools?: number[]; tone?: string; r?: number }
/** A round café table with chairs drawn up at the given angles, a cup and a jar of something. */
export function cafeTable(m: Mesher, x: number, z: number, { top = '#d9b27c', chairs = [], stools = [], tone = '#c08a4e', r = 0.34 }: Seating) {
  const y = ground(x, z);
  m.rod([x, y, z], [x, y + 0.72, z], 0.035, 0.035, '#4c4a48', 6);
  m.rod([x, y, z], [x, y + 0.03, z], 0.2, 0.17, '#4c4a48', 8);
  m.rod([x, y + 0.72, z], [x, y + 0.76, z], r, r, top, 12);
  m.poly(Array.from({ length: 12 }, (_, i): V3 => [x + Math.cos(-i * 0.5236) * r, y + 0.765, z + Math.sin(-i * 0.5236) * r]), mixHex(top, '#fff6e2', 0.3), M.PLAIN);
  m.rod([x + 0.1, y + 0.77, z + 0.06], [x + 0.1, y + 0.85, z + 0.06], 0.036, 0.042, '#fbf7ec', 6);
  m.rod([x - 0.1, y + 0.77, z - 0.08], [x - 0.1, y + 0.88, z - 0.08], 0.03, 0.03, '#a7b98f', 6);
  for (const a of chairs) chair(m, x + Math.cos(a) * 0.62, z + Math.sin(a) * 0.62, a + Math.PI, tone);
  for (const a of stools) stool(m, x + Math.cos(a) * 0.58, z + Math.sin(a) * 0.58, tone);
}

/** A slatted street bench `w` metres long, looking along `a`; `back` leaves the backrest off for a plain seat. */
export function bench(m: Mesher, x: number, z: number, a: number, w: number, slat: string, leg: string, back = true) {
  const f = new Frame(x, ground(x, z), z, Math.sin(a), -Math.cos(a)), e = w / 2;
  for (let k = 0; k < 4; k++) m.box(f, -e, 0.43, -0.2 + k * 0.115, e, 0.47, -0.11 + k * 0.115, slat, M.PLAIN);
  if (back) for (let k = 0; k < 3; k++) m.box(f, -e, 0.56 + k * 0.12, -0.26 - k * 0.025, e, 0.65 + k * 0.12, -0.22 - k * 0.025, slat, M.PLAIN);
  for (const s of [-e * 0.66, e * 0.66]) {
    m.box(f, s - 0.03, 0, -0.2, s + 0.03, 0.43, -0.13, leg, M.PLAIN, 'd'); m.box(f, s - 0.03, 0, 0.16, s + 0.03, 0.43, 0.23, leg, M.PLAIN, 'd');
    if (back) m.rod(f.at(s, 0.42, -0.2), f.at(s, 0.92, -0.31), 0.028, 0.028, leg, 5);
  }
}

export function wheelieBin(m: Mesher, x: number, z: number, lid: string, face: number, body = '#4f5f54') {
  const f = new Frame(x, ground(x, z), z, Math.cos(face), Math.sin(face));
  m.box(f, -0.24, 0.06, -0.26, 0.24, 0.92, 0.26, body, M.PLAIN);
  m.box(f, -0.27, 0.92, -0.32, 0.27, 1, 0.31, lid, M.PLAIN);
  for (const s of [-0.2, 0.2]) m.rod(f.at(s - 0.03, 0.1, -0.28), f.at(s + 0.03, 0.1, -0.28), 0.1, 0.1, '#38383c', 7);
}

/** The runabout under its cover in the yard at 11 Gladstone Street. */
function boat(m: Mesher, x: number, z: number, a: number) {
  const f = new Frame(x, ground(x, z), z, Math.cos(a), Math.sin(a));
  const rib = (l: number, w: number, k: number, d: number): V3[] => [f.at(l, 1.25, w), f.at(l, 0.62 + k, w * 0.7), f.at(l, 0.5 + d, 0), f.at(l, 0.62 + k, -w * 0.7), f.at(l, 1.25, -w)];
  const R = [rib(-2.4, 0.85, 0, 0), rib(-0.6, 0.95, 0, 0), rib(1.2, 0.8, 0.05, 0.05), rib(2.5, 0.03, 0.5, 0.6)];
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) m.poly([R[i][k], R[i + 1][k], R[i + 1][k + 1], R[i][k + 1]], k === 0 || k === 3 ? '#f4efe4' : '#6fa0b4', M.PLAIN);
  m.poly(R[0], '#f4efe4', M.PLAIN);
  const ridge = [f.at(-2.4, 1.5, 0), f.at(2.5, 1.35, 0)];
  for (const k of [0, 4]) for (let i = 0; i < 3; i++) {
    const t = (q: number): V3 => { const s = q / 3; return [ridge[0][0] + (ridge[1][0] - ridge[0][0]) * s, ridge[0][1] + (ridge[1][1] - ridge[0][1]) * s, ridge[0][2] + (ridge[1][2] - ridge[0][2]) * s]; };
    m.poly([R[i][k], R[i + 1][k], t(i + 1), t(i)], '#7fa8a6', M.PLAIN);
  }
  for (const s of [-0.75, 0.75]) m.rod(f.at(-0.7, 0.3, s), f.at(-0.7, 0.3, s * 1.25), 0.3, 0.3, '#3b3b41', 9);
  m.rod(f.at(-2.2, 0.4, 0), f.at(3.4, 0.4, 0), 0.05, 0.05, '#8f9294', 5);
}

/** Blue-and-white council street names on a pole. */
export function streetSign(m: Mesher, signs: Signs, x: number, z: number, names: [string, number][], pole = true) {
  const y = ground(x, z);
  if (pole) m.rod([x, y, z], [x, y + 2.75, z], 0.035, 0.035, '#9ba09f', 6);
  names.forEach(([t, a], i) => {
    const f = new Frame(x, y, z, Math.cos(a), Math.sin(a)), h = 2.42 + i * 0.24, w = 1.35;
    m.box(f, 0.05, h, -0.015, 0.05 + w, h + 0.21, 0.015, '#f4f1e6', M.PLAIN);
    signs.add(f, 0.05 + w / 2, h + 0.01, 0.022, w - 0.02, 0.19, t, '#f4f1e6', '#26456e');
    const b = new Frame(x, y, z, -Math.cos(a), -Math.sin(a));
    signs.add(b, -(0.05 + w / 2), h + 0.01, 0.022, w - 0.02, 0.19, t, '#f4f1e6', '#26456e');
  });
}

/** Nothing with a foot on the ground stands in the road: a spot that maps there moves to the nearest kerb, unless it's a bed built out into it. */
export const kerb = (x: number, z: number, room = 0.3): [number, number] => joined.some((s) => s.beds.some((b) => inside(b.p, x, z))) ? [x, z] : verge(x, z, room);

/** A clipped hedge between two points, `h` high; `flowers` dots a second colour through it. */
export function hedge({ chunks, leaves, rand }: Brush, ax: number, az: number, bx: number, bz: number, h: number, tones: string[] = GREEN, flowers?: string) {
  const l = Math.hypot(bx - ax, bz - az) || 1, n = Math.ceil(l / 0.55), t = tones.map(hex), ux = (bx - ax) / l, uz = (bz - az) / l, core = mixHex(tones[0], '#4a5a48', 0.3);
  // One long clipped body, rounded along the top, for the leaves to sit on.
  const rib = (s: number): V3[] => { const x = ax + (bx - ax) * s, z = az + (bz - az) * s, y = ground(x, z); return [[0.33, -0.05], [0.34, 0.7], [0.2, 0.9], [-0.2, 0.9], [-0.34, 0.7], [-0.33, -0.05]].map(([q, k]): V3 => [x - uz * q, y + h * k, z + ux * q]); };
  for (let i = 0, was = rib(0); i < n; i++) {
    const s = (i + 0.5) / n, x = ax + (bx - ax) * s, z = az + (bz - az) * s, y = ground(x, z), next = rib((i + 1) / n), m = chunks.at(x, z);
    for (let k = 0; k < 5; k++) m.poly([was[k], next[k], next[k + 1], was[k + 1]], core, M.HULL);
    if (!i) m.poly(was, core, M.HULL);
    if (i === n - 1) m.poly([...next].reverse(), core, M.HULL);
    was = next;
    leaves.clump([x, y + h * 0.52, z], [0.44, h * 0.54, 0.44], Math.round(10 + h * 6), 0.36, t, rand, 0.5);
    if (flowers && i % 2) leaves.clump([x, y + h * 0.55, z], [0.46, h * 0.56, 0.46], 3, 0.2, [hex(flowers)], rand, 0);
  }
}
export const GREEN = ['#7f9c5c', '#93ab62', '#6c8a55'];
/** Foliage hanging over a wall or along a front: `y` above the ground, `r` half-sizes, `n` dabs. */
export const spill = ({ leaves, rand }: Brush, x: number, z: number, y: number, r: V3, tones: string[], n: number, size = 0.36) => leaves.clump([x, ground(x, z) + y, z], r, n, size, tones.map(hex), rand, 0.7);
/** A potted plant; `y` is the true height of its base. */
export function pot({ chunks, leaves, rand }: Brush, x: number, y: number, z: number, r: number, tones: string[] = GREEN, c = '#b0694a') {
  chunks.at(x, z).rod([x, y, z], [x, y + r * 1.1, z], r * 0.55, r * 0.8, c, 7);
  leaves.clump([x, y + r * 2, z], [r * 1.2, r * 1.3, r * 1.2], 10, r * 1.05, tones.map(hex), rand, 0.5);
}
/** A flat plate on a pole, both sides painted: round, or with fewer `sides` and a `spin` a diamond or triangle. `y` is its true height, `a` the way its face runs. */
export function disc(m: Mesher, x: number, z: number, a: number, y: number, r: number, c: string, rim: string, sides = 18, spin = 0) {
  const f = new Frame(x, y, z, Math.cos(a), Math.sin(a));
  const ring = (q: number, s: number, d: number): V3[] => Array.from({ length: sides }, (_, i) => { const t = spin + (i / sides) * Math.PI * 2; return f.at(Math.cos(t) * q * s, Math.sin(t) * q, d * s); });
  for (const s of [1, -1]) { m.poly(ring(r, s, 0.035), rim, M.PLAIN); m.poly(ring(r * 0.88, s, 0.041), c, M.PLAIN); }
  return f;
}
/** Something solid but low, `u` by `v` metres either side of a point. */
export const block = ({ solids }: Brush, x: number, z: number, u: number, v: number, h = 0.8) => solids.push({ top: ground(x, z) + h, p: [[x - u, z - v], [x + u, z - v], [x + u, z + v], [x - u, z + v]] });

/** What every street has, from its section's tables: parked cars, fences, lamps, poles and wires. `built` is what fences stop at, and `put` where they're drawn. */
export function* kerbside(b: Brush, sec: Section, built: P2[][], put = (x: number, z: number) => b.chunks.at(x, z)): Job {
  const { chunks, solids, segs, rand } = b, first = sec === TOWN;
  const indoors = among(built);
  for (const [x, z, a, c, k] of sec.cars) {
    yield;
    car(chunks.at(x, z), x, z, a, c, k);
    const t = (a * Math.PI) / 180, l = PROFILE[k].l / 2, w = PROFILE[k].w / 2, u = Math.cos(t), v = Math.sin(t);
    solids.push({ top: ground(x, z) + 1.4, p: [[x + u * l - v * w, z + v * l + u * w], [x + u * l + v * w, z + v * l - u * w], [x - u * l + v * w, z - v * l - u * w], [x - u * l - v * w, z - v * l + u * w]] });
  }

  // Fences follow the real lot lines: palings between yards, pickets along the street.
  // Shops and the old cottage at 177 sit straight on the footpath, so no pickets there.
  // Where the real fence has been seen, it stands in for the lot line.
  const open = joined.flatMap((s) => s.houses).filter((h) => h.shop || (h.plain && h.dn) || h.special);
  const seen = (x: number, z: number) => joined.some((s) => s.fences.some(({ p }) => { for (let i = 0; i + 3 < p.length; i += 2) if (toSeg(x, z, p[i], p[i + 1], p[i + 2], p[i + 3]) < 1.5) return true; return false; }));
  const unfenced = (x: number, z: number) => open.some(({ f: [ax, az, bx, bz] }) => {
    const l = Math.hypot(bx - ax, bz - az), u = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l, v = (-(x - ax) * (bz - az) + (z - az) * (bx - ax)) / l;
    return u > -0.4 && u < l + 0.4 && v > -0.6 && v < 4;
  });
  const lawn = (x: number, z: number) => joined.some((s) => s.open.some((p) => inside(p, x, z)));
  const posts = new Set<string>();
  for (const line of sec.survey.fences) {
    const low = line[0] === 1, c = low ? ['#f1ece0', '#e9dfc6', '#dfe3dc'][Math.floor(rand() * 3)] : ['#b7a48c', '#a8978a', '#c0ae93'][Math.floor(rand() * 3)], h = low ? 0.95 : 1.75;
    for (let i = 1; i + 3 < line.length; i += 2) {
      const [ax, az, bx, bz] = line.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az);
      if (l < 0.3) continue;
      yield;
      const n = Math.max(1, Math.round(l / 2.6)), m = put((ax + bx) / 2, (az + bz) / 2);
      for (let k = 0; k < n; k++) {
        const x0 = ax + ((bx - ax) * k) / n, z0 = az + ((bz - az) * k) / n, x1 = ax + ((bx - ax) * (k + 1)) / n, z1 = az + ((bz - az) * (k + 1)) / n;
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (indoors(mx, mz) || roadAt(mx, mz) || roadAt(x0, z0) || roadAt(x1, z1) || lawn(mx, mz) || (low && unfenced(mx, mz)) || seen(mx, mz)) continue;
        // Nobody can walk this far until the next stretch brings its own.
        if (!first || !heir(mx, mz, -108)) segs.push([x0, z0, x1, z1]);
        const y0 = ground(x0, z0), y1 = ground(x1, z1), w = l / n;
        m.poly([[x0, y0 - 0.1, z0], [x1, y1 - 0.1, z1], [x1, y1 + h, z1], [x0, y0 + h, z0]], c, low ? M.PICKET : M.PALING, low ? [0, 0, w, 0, w, 1, 0, 1] : [0, 0, w, 0, w, h, 0, h]);
        // One post where fences meet.
        const spot = `${Math.round(x0 * 4)},${Math.round(z0 * 4)}`;
        if (posts.has(spot)) continue;
        posts.add(spot);
        m.rod([x0, y0 - 0.2, z0], [x0, y0 + h + 0.08, z0], 0.055, 0.055, c, 4);
      }
    }
  }

  for (const q of sec.fences) for (let i = 0; i + 3 < q.p.length; i += 2) {
    yield;
    const [ax, az, bx, bz] = q.p.slice(i, i + 4), n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.4));
    segs.push([ax, az, bx, bz]);
    for (let k = 0; k < n; k++) {
      const P = (t: number): [number, number] => [ax + (bx - ax) * t, az + (bz - az) * t], [x0, z0] = P(k / n), [x1, z1] = P((k + 1) / n);
      fence(chunks.at((x0 + x1) / 2, (z0 + z1) / 2), q, x0, z0, x1, z1);
    }
  }

  // Which way the road lies from a pole beside it.
  const towards = (x: number, z: number): [number, number] => {
    let u = 0, v = 0;
    for (let k = 0; k < 24; k++) for (const r of [1.5, 3]) if (roadAt(x + Math.cos(k * 0.2618) * r, z + Math.sin(k * 0.2618) * r)) { u += Math.cos(k * 0.2618); v += Math.sin(k * 0.2618); }
    const l = Math.hypot(u, v) || 1;
    return [u / l, v / l];
  };
  // Steel street lights: a pale painted foot and a long curved arm.
  for (const [x, z] of sec.lamps) {
    yield;
    const m = chunks.at(x, z), y = ground(x, z), [dx, dz] = towards(x, z), at = (q: number, h: number): V3 => [x + dx * q, y + h, z + dz * q];
    m.rod(at(0, -0.2), at(0, 1.5), 0.15, 0.14, '#dedbd0', 9); m.rod(at(0, 1.5), at(0, 7), 0.12, 0.08, '#8d9698', 8);
    const arm = [at(0, 7), at(0.35, 7.7), at(1, 8.1), at(2.4, 8.25)];
    for (let k = 0; k < 3; k++) m.rod(arm[k], arm[k + 1], 0.05, 0.045, '#8d9698', 5);
    m.blob(at(2.7, 8.22), [0.2 + Math.abs(dx) * 0.2, 0.09, 0.2 + Math.abs(dz) * 0.2], '#f5ecc8', 1, 0, 7);
  }

  // Power poles, with a rattle of cross-arms, and the wires between them.
  // A wire may run to a pole next door; its cross-arms lie along whichever wire that pole was given first.
  const spot = (q: Section, i: number | P2): P2 => (typeof i === 'number' ? [q.poles[i][0], q.poles[i][1]] : i);
  const head = (q: Section, i: number) => {
    const [x, z] = spot(q, i), w = q.wires.find((v) => v.includes(i)), o = w ? spot(q, w[0] === i ? w[1] : w[0]) : [x + 1, z], l = Math.hypot(o[0] - x, o[1] - z);
    return new Frame(x, ground(x, z), z, -(o[1] - z) / l, (o[0] - x) / l);
  };
  const pole = ([x, z, lamp]: Section['poles'][number], i: number) => {
    const m = chunks.at(x, z), y = ground(x, z), h = 8.6, f = head(sec, i);
    m.rod([x, y - 0.3, z], [x, y + h, z], 0.17, 0.12, '#b7a68f', 8, M.RENDER);
    for (const q of [8.1, 7.3]) {
      m.box(f, -1.05, q, -0.06, 1.05, q + 0.12, 0.06, '#8a7564', M.PLAIN);
      for (const s of [-0.95, -0.4, 0.4, 0.95]) m.rod(f.at(s, q + 0.12, 0), f.at(s, q + 0.28, 0), 0.05, 0.035, '#e8e4da', 5);
    }
    if (lamp) {
      const [dx, dz] = towards(x, z);
      m.rod([x, y + 6.3, z], [x + dx * 1.7, y + 6.9, z + dz * 1.7], 0.045, 0.035, '#8f9494', 5);
      m.blob([x + dx * 1.9, y + 6.88, z + dz * 1.9], [0.24 + Math.abs(dx) * 0.14, 0.1, 0.24 + Math.abs(dz) * 0.14], '#f5ecc8', 1, 0, 7);
    }
    return f;
  };
  const heads: Frame[] = [];
  for (const [i, p] of sec.poles.entries()) { yield; heads.push(pole(p, i)); }
  /** The head of a pole over the border, or of whatever else a wire is tied to there. */
  const abroad = ([x, z]: P2, [u, v]: P2) => {
    for (const q of joined) { const i = q.poles.findIndex((p) => Math.hypot(p[0] - x, p[1] - z) < 1.2); if (i >= 0) return head(q, i); }
    const l = Math.hypot(u - x, v - z);
    return new Frame(x, ground(x, z), z, -(v - z) / l, (u - x) / l);
  };
  for (const [i, j] of sec.wires) {
    yield;
    const a = typeof i === 'number' ? heads[i] : abroad(i, spot(sec, j)), b = typeof j === 'number' ? heads[j] : abroad(j, spot(sec, i));
    const flip = a.ux * b.ux + a.uz * b.uz < 0 ? -1 : 1;
    for (const [s, q] of [[-0.95, 8.4], [0.4, 8.4], [0.95, 8.4], [-0.4, 7.6]]) {
      const p = a.at(s, q, 0), e = b.at(s * flip, q, 0), n = 10, sag = Math.hypot(p[0] - e[0], p[2] - e[2]) * 0.018;
      let was = p;
      for (let k = 1; k <= n; k++) {
        const t = k / n, v: V3 = [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (e[2] - p[2]) * t];
        chunks.at((was[0] + v[0]) / 2, (was[2] + v[2]) / 2).rod(was, v, 0.016, 0.016, '#6d6a70', 3, M.WIRE);
        was = v;
      }
    }
  }

}

/** Clipped or flowering plants in the beds built out from the kerb. */
export function* planting({ chunks, leaves, rand }: Brush, sec: Section): Job {
  for (const { p, c } of sec.beds) {
    yield;
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), tones = c === 'plum' ? ['#6d3f4a', '#7f4a55', '#6c7f52', '#8b5560', '#5f7a4a'] : GREEN, t = tones.map(hex);
    for (let x = Math.min(...xs) + 0.2; x < Math.max(...xs); x += 0.46) for (let z = Math.min(...zs) + 0.2; z < Math.max(...zs); z += 0.46) {
      if (!inside(p, x, z)) continue;
      if (c === 'plum' && rand() < 0.2) continue;
      const y = ground(x, z), h = (c === 'plum' ? 0.36 : 0.5) + rand() * 0.16;
      chunks.at(x, z).blob([x, y + h * 0.55, z], [0.28, h * 0.5, 0.28], tones[0], Math.round(x * 9 + z), 0.2, 5);
      leaves.clump([x, y + h * 0.6, z], [0.34, h * 0.55, 0.34], 10, 0.32, t, rand, 0.4);
    }
  }
}

/** Pots by front doors here and there. */
export function doorsteps({ chunks, leaves, rand }: Brush, sec: Section, built: P2[][]) {
  const indoors = among(built);
  sec.houses.forEach((h, i) => {
    if (h.plain || h.shop || h.special || h.dn || i % 3) return;
    const [ax, az, bx, bz] = h.f, l = Math.hypot(bx - ax, bz - az), f = Frame.wall(ax, az, bx, bz, 0), d = (h.ver?.d ?? 0) + 0.45;
    for (const s of [0.3, l - 0.3]) {
      const p = f.at(s, 0, d), y = ground(p[0], p[2]);
      if (indoors(p[0], p[2]) || roadAt(p[0], p[2])) continue;
      const m = chunks.at(p[0], p[2]);
      m.rod([p[0], y, p[2]], [p[0], y + 0.4, p[2]], 0.16, 0.23, '#c4694a', 7);
      m.blob([p[0], y + 0.62, p[2]], [0.24, 0.28, 0.24], '#6f8c57', i, 0.3, 6);
      leaves.clump([p[0], y + 0.64, p[2]], [0.3, 0.34, 0.3], 10, 0.3, GREEN.map(hex), rand, 0.4);
    }
  });
}

/** Everything on the footpaths of the first part of town. */
export function furnish(brush: Brush, built: P2[][], put?: (x: number, z: number) => Mesher) {
  const { chunks, leaves, signs, rand } = brush;
  const indoors = among(built);
  finish(kerbside(brush, TOWN, built, put));

  // Life on the footpath. Chairs, stools and benches are where the street-level footage has them.
  const E = 0, S = Math.PI / 2, W = Math.PI, N = -Math.PI / 2;
  const table = (x: number, z: number, o: Seating) => { cafeTable(chunks.at(x, z), x, z, o); block(brush, x, z, 0.4, 0.4); };
  const seat = (x: number, z: number, a: number, w: number, slat: string, leg: string, back?: boolean) => {
    bench(chunks.at(x, z), x, z, a, w, slat, leg, back);
    if (Math.abs(Math.sin(a)) > 0.7) block(brush, x, z, w / 2, 0.25, 0.5); else block(brush, x, z, 0.25, w / 2, 0.5);
  };
  // 212: bentwood chairs along Darling Street; stools, an orange table and a long bench round in Ann Street.
  for (const x of [-34.3, -35.9, -37.7]) table(x, -16.75, { chairs: x < -37 ? [E, W, N] : [E, W] });
  table(-41.45, -13.5, { stools: [S], tone: '#e3b32e', top: '#c98f56' });
  table(-41.4, -11.6, { stools: [N, S], tone: '#a9713f', top: '#c98f56' });
  table(-41.35, -9.7, { chairs: [S, N], tone: '#b88a5a', top: '#e0702f', r: 0.38 });
  table(-41.2, -7.4, { chairs: [N, S], tone: '#c08a4e' });
  table(-41.1, -5.6, { chairs: [N], tone: '#8fd0b4', top: '#e6d3ae' });
  // The white café by the crossing: a furled umbrella over one table, another along the railing.
  table(5, -32.15, { chairs: [E, W], tone: '#6f8f78', top: '#f1ede2' }); table(7.5, -32.2, { chairs: [E, W], tone: '#5c6b62', top: '#f1ede2' });
  {
    const x = 5, z = -32.15, m = chunks.at(x, z), y = ground(x, z);
    m.rod([x, y + 0.7, z], [x, y + 2.75, z], 0.025, 0.025, '#d8c9a8', 5);
    m.rod([x, y + 1.35, z], [x, y + 1.6, z], 0.17, 0.2, '#f4f1e8', 8); m.rod([x, y + 1.6, z], [x, y + 2.7, z], 0.2, 0.03, '#fbf9f3', 8);
  }
  table(-86, -15.2, { chairs: [E, W], tone: '#8f9ca3' });
  const bins: [number, number, string, number, string?][] = [[-40.7, 5.7, '#f0c63a', 0, '#2f74b5'], [-50.7, 7.5, '#e3b945', 3.1], [-50.7, 8.3, '#b8433a', 3.1], [-51.4, 20.4, '#b8433a', 3.1], [26.9, 30.4, '#b8433a', 0], [27, 31.2, '#e3b945', 0], [-0.4, 24.75, '#e3b945', 3.1], [0.3, 24.72, '#e3b945', 3.1], [-12.6, 29.65, '#e3b945', 0], [-13.3, 29.7, '#5d7a64', 0], [-38.8, 60.6, '#e3b945', 0], [-12.4, -64.4, '#b8433a', 0.7], [-11.8, -65.1, '#e3b945', 0.7], [44, 25.6, '#b8433a', 1.5], [-73.4, 29.6, '#7fa05a', 1.5],
    // the row outside number 189, then along Colgate Avenue and Waterview Street
    [14.5, -34.1, '#c9405a', 3.7], [13.3, -35.1, '#e3b945', 3.93], [14.4, -36.2, '#e3b945', 3.93], [15.2, -37, '#e3b945', 3.8], [16.1, -37.9, '#c9405a', 3.93], [17.5, -39.4, '#c9405a', 3.93], [18.3, -40, '#c9405a', 4.1],
    [70.7, -80.7, '#e3b945', 0.78, '#e3b945'], [71.3, -81.3, '#4c7a64', 0.78], [-48.4, -87.6, '#e3b945', 3.93], [-62.6, -73.1, '#e3b945', 3.93], [-24.5, -101.1, '#e3b32e', 0.78, '#e3b32e']];
  for (const [bx, bz, c, a, body] of bins) if (!indoors(bx, bz)) { const [x, z] = kerb(bx, bz, 0.35); wheelieBin(chunks.at(x, z), x, z, c, a + Math.PI / 2, body); }
  boat(chunks.at(-78.5, 23.5), -78.5, 23.5, 1.5);

  // The bus-stop bench at the reserve, its back to the lawn; one more behind number 189; the pale green seat at 202.
  seat(41, -34.75, S, 2, '#b98a5c', '#4b4f52'); seat(-24, -61.8, 0.83, 1.7, '#b98a5c', '#53585a'); seat(-8.95, -16.35, N, 1.9, '#b9d2b4', '#8fae8d');
  // A sandstone plinth on the lawn, and a council bin on the corner of Colgate Avenue.
  { const x = 35.3, z = -41.8, m = chunks.at(x, z), f = new Frame(x, ground(x, z), z, 1, 0.05); m.box(f, -0.5, -0.2, -0.4, 0.5, 0.35, 0.4, '#cdb58c', M.STONE, 'd'); m.box(f, -0.34, 0.35, -0.26, 0.34, 1.1, 0.26, '#d9c39a', M.STONE, 'd'); m.box(f, -0.24, 0.55, 0.25, 0.24, 0.9, 0.28, '#8b7a55', M.PLAIN, 'b'); block(brush, x, z, 0.5, 0.4, 1.1); }
  { const x = 26.4, z = -33.2, m = chunks.at(x, z), f = new Frame(x, ground(x, z), z, 1, 0); m.box(f, -0.3, 0, -0.3, 0.3, 1.05, 0.3, '#33513f', M.PLAIN, 'd'); m.box(f, -0.34, 1.05, -0.34, 0.34, 1.16, 0.34, '#2a4335', M.PLAIN); m.box(f, -0.2, 0.78, 0.29, 0.2, 0.94, 0.32, '#16241d', M.PLAIN, 'b'); block(brush, x, z, 0.3, 0.3, 1.1); }

  const hp = Math.PI / 2, m0 = (x: number, z: number) => chunks.at(x, z);
  streetSign(chunks.at(-38.7, -17.6), signs, -38.7, -17.6, [['Darling St', Math.PI - 0.05], ['Ann St', 0.6]], false);
  streetSign(chunks.at(27.6, -20.6), signs, 27.6, -20.6, [['Darling St', -0.06], ['Stephen St', hp]], false);
  streetSign(chunks.at(27.5, 21.7), signs, 27.5, 21.7, [['Stephen St', -hp], ['Gladstone St', Math.PI - 0.06]], false);
  streetSign(chunks.at(-49.3, 26.2), signs, -49.3, 26.2, [['Gladstone St', Math.PI - 0.06], ['Ann St', -hp]], false);
  streetSign(chunks.at(24.4, -34.4), signs, 24.6, -33.4, [['Darling St', -0.05], ['Colgate Ave', -0.8]]);
  streetSign(chunks.at(-76, -30), signs, -76.4, -30.2, [['Darling St', 0.02], ['Queens Pl', Math.PI + 1.3]]);
  streetSign(chunks.at(-93, -37.4), signs, -93, -37.4, [['East Balmain', 0.62]], false);
  streetSign(chunks.at(-82.2, -52.8), signs, -82.2, -52.8, [['Waterview St', -0.8]], false);
  streetSign(chunks.at(56.6, -76.4), signs, 56.6, -76.4, [['Colgate Ave', -0.78], ['Duncan St', Math.PI + 0.77]]);
  // One way, on the pole outside number 3.
  for (const s of [1, -1]) { const x = 54.9, z = -66.7, f = new Frame(x, ground(x, z), z, 0.7 * s, -0.7 * s); m0(x, z).box(f, -0.17, 2.1, 0.17, 0.17, 2.65, 0.19, '#f4f1e6', M.PLAIN); signs.add(f, 0, 2.28, 0.2, 0.3, 0.24, 'ONE WAY', '#f4f1e6', '#2f3134'); }

  // Clipped hedge and pots in front of 200, planter beds either side of the crossing.
  const trim = (ax: number, az: number, bx: number, bz: number, h: number, tones: string[], flowers?: string) => hedge(brush, ax, az, bx, bz, h, tones, flowers);
  const green = GREEN;
  const flax = ['#a3604a', '#b8745a', '#8e4d44', '#c08a62'], plum = ['#7d4452', '#94566a', '#6c7f52', '#a9677a'];
  // 198's railings, wrapped in purple, green and orange wool.
  for (const [k, tones] of [['#7a4fa6', '#5f3d8c'], ['#4fc07f', '#7bdc9d'], ['#e8743a', '#f29a5b']].entries()) for (let i = 0; i < 3; i++) {
    const x = 6.7 - k * 1.25 - i * 0.36, z = -16.44 + (7.2 - x) * 0.05;
    leaves.clump([x, ground(x, z) + 0.88, z - 0.03], [0.26, 0.34, 0.06], 12, 0.3, tones.map(hex), rand, 1);
  }
  // 200: clipped green behind the railings; 202: a shrub over the palings.
  trim(1.9, -15.85, -0.4, -15.75, 1.3, green); trim(1.7, -16, -0.3, -15.9, 1.15, green);
  trim(-1.7, -15.7, -2.5, -15.65, 1.05, green);
  finish(planting(brush, TOWN));
  // Behind the wall at 188, and the hedges at 191 and 216.
  trim(43.8, -18.4, 53.2, -18.9, 1.25, plum);
  trim(-39.6, -31.6, -35.8, -31.5, 1.1, green);
  // The Watch House's front garden, behind the yellow pickets.
  trim(55.6, -35.4, 60, -35.9, 0.7, green, '#f3e6c4'); trim(60.4, -36, 65.4, -36.4, 0.85, ['#6c8a55', '#7f9c5c', '#8f7fae'], '#d98aa8');
  trim(-67.4, -14.7, -69.4, -14.6, 1, green); trim(-70.8, -14.6, -72.8, -14.5, 1, green);
  // Gladstone Street: rust-red flax along number 3, then the bougainvilleas.
  trim(14.9, 28, 5.2, 28.6, 0.95, flax);
  // Colgate Avenue: the banks of shrubs either side of the courtyard, the overgrown corner of Duncan Street
  trim(22.8, -47.4, 28.6, -52.6, 0.95, ['#a9b58a', '#8fa06e', '#c2c79c'], '#f3e6c4'); trim(30, -53, 35, -57.7, 1.5, green); trim(40.2, -63.3, 43.2, -66.1, 1.1, green); trim(46, -68.7, 47, -69.6, 1.5, green);
  trim(43, -87.6, 52.8, -78.1, 1.8, ['#7d9a4e', '#93ab58', '#6c8a4c']); trim(53.8, -77.6, 57.2, -80.8, 1.7, ['#7d9a4e', '#93ab58', '#6c8a4c']); trim(61.4, -69.9, 59.2, -68, 0.95, green);
  trim(67.4, -78.1, 63.8, -74.6, 1.05, green, '#f3e6c4'); trim(94.6, -102.6, 90.4, -98.7, 1.2, green);
  // Waterview Street: clipped tops over the pickets, bamboo by the yard, ferns behind the pierced wall
  trim(-81.6, -56, -75.2, -62.4, 0.95, ['#75874f', '#8a985a', '#657a4a']); trim(-73, -63.8, -69.2, -67.6, 1.5, ['#8d7a5a', '#7c7050', '#9a8a62']); trim(-51.2, -86, -47, -90.2, 1.25, green);
  trim(-23.9, -98.3, -19.8, -93.6, 2.7, ['#9fb552', '#b3c566', '#87a24a']); trim(-32.2, -92, -36.4, -88, 1.6, green); trim(-37.4, -87, -41.6, -82.8, 1.3, green); trim(-44, -80.6, -47, -77.6, 1.2, green); trim(-64, -62.3, -68.4, -57.9, 0.6, ['#8fb25a', '#a4c169', '#6f934e']);
  // Bougainvillea at the end of the pickets, and red flowers over the wall behind the old post office.
  const over = (x: number, z: number, y: number, r: V3, tones: string[], n: number) => spill(brush, x, z, y, r, tones, n);
  over(36.6, -63.2, 3.35, [2.2, 0.45, 2], green, 60); { const x = 29.4, z = -54, y = ground(x, z); m0(x, z).rod([x, y, z], [x, y + 5.6, z], 0.06, 0.05, '#c4c6c2', 6); }
  over(-63.3, -62.9, 1.25, [0.8, 0.9, 0.7], ['#8fb25a', '#a4c169', '#6f934e'], 44);
  over(30.4, -54.2, 1.9, [1, 0.8, 0.9], ['#d8447f', '#e2609a', '#7f9c5c'], 46); over(-84.1, -52.6, 1.75, [0.8, 0.5, 1], ['#c8404c', '#6f8f52', '#7d9a5e', '#d8606a'], 50);
  const blooms = (x: number, z: number, y: number, r: V3, tones: string[], n: number) => spill(brush, x, z, y, r, tones, n, 0.42);
  blooms(4, 28.9, 1.9, [1.2, 1.5, 0.7], ['#d6336c', '#e0527f', '#b92a5b', '#7f9c5c'], 60);
  blooms(2, 29, 1.7, [1, 1.3, 0.6], ['#b565c0', '#c98ad0', '#9a4fae', '#93ab62'], 48);
  blooms(-15.6, 30.4, 1.1, [0.8, 1, 0.5], ['#8a4bb0', '#a868c4', '#7f9c5c', '#93ab62'], 34);
  blooms(3.1, 24, 1.8, [0.95, 0.8, 0.6], ['#f1e08a', ...green, ...green], 54);
  blooms(0.2, 28.9, 0.9, [1.1, 1, 0.5], ['#d8c65a', ...green], 46);
  blooms(-9.8, 29.2, 1, [1, 1.1, 0.5], green, 44);
  blooms(-24.3, 30.7, 0.7, [0.5, 0.7, 0.4], ['#7f9c5c', '#d8627a'], 16);
  // The vine that has swallowed the white café, and its pink blossom.
  {
    const run: [number, number][] = [[2.8, -32.75], [10.1, -33.05], [16.5, -39.9]], vine = ['#6d9150', '#7fa35a', '#5c7f49', '#93b366'];
    for (let i = 0; i < 2; i++) {
      const [ax, az] = run[i], [bx, bz] = run[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 0.9);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
        leaves.clump([x, ground(x, z) + 2.45 + (k % 3) * 0.12, z], [0.85, 0.6, 0.6], 30, 0.44, vine.map(hex), rand, 0.9);
        if (k % 3 === 0) leaves.clump([x, ground(x, z) + 1.8, z + 0.1], [0.3, 1.1, 0.2], 18, 0.36, vine.map(hex), rand, 1);
        if (!i && k < 3) leaves.clump([x, ground(x, z) + 1.35, z + 0.15], [0.6, 1.2, 0.4], 40, 0.4, vine.map(hex), rand, 1);
        if (k % 4 === 1) leaves.clump([x, ground(x, z) + 2.9, z], [0.6, 0.3, 0.5], 5, 0.3, [hex('#d98aa8')], rand, 0);
      }
    }
  }
  // Plants along the balcony at 206, on the roof terrace in Stephen Street and at the grocer's.
  for (const [x, z] of [[-44.7, -94.1], [-43.8, -95], [-41, -97.8]]) pot(brush, x, ground(x, z), z, 0.2, green, '#d9d7d0');
  for (let k = 0; k < 7; k++) pot(brush, -14.4 - k * 1.95, 5.5, -14.98 + k * 0.07, 0.24, k % 3 ? green : ['#c46c4c', '#7f9c5c']);
  for (let k = 0; k < 6; k++) pot(brush, 14.3, ground(16, 8) + 3.35, 3 + k * 2, 0.36, k % 2 ? ['#c98a4b', '#d8a35f', '#8d9a58'] : green, '#8a5a44');
  for (let k = 0; k < 4; k++) { const x = 14.4 - k * 0.5, z = -19.5; pot(brush, x, ground(x, z), z, 0.27, k % 2 ? ['#e08aa2', '#f3d36b', '#7f9c5c'] : ['#f5efe2', '#c7a0d8', '#93ab62'], '#7d8488'); }

  // Round yellow crossing signs under disc lamps, the hump warning, bus stops and the give-way sign.
  // Dark green lamp posts at the four corners; the crossing signs hang on two of them, one for each way.
  for (const [px, pz, sign] of [[5.7, -30.4, 1], [11.6, -30.2, 0], [5.9, -21.3, 0], [12.7, -21.8, 1]] as const) {
    const [x, z] = kerb(px, pz), m = chunks.at(x, z), y = postSign(m, x, z, 4.3, '#3c4f49');
    m.rod([x, y + 4.02, z], [x, y + 4.22, z], 0.12, 0.44, '#b9b49a', 12); m.rod([x, y + 4.22, z], [x, y + 4.27, z], 0.47, 0.47, '#4a5c55', 12);
    if (!sign) continue;
    const f = disc(chunks.at(x, z), x + (x < 9 ? -0.07 : 0.07), z, Math.PI / 2, y + 2.6, 0.36, '#f0cf2e', '#2f3134');
    for (const s of [1, -1]) for (const e of [-1, 1]) m.rod(f.at(e * 0.02, 0.18, s * 0.06), f.at(e * 0.16, -0.18, s * 0.06), 0.035, 0.035, '#2f3134', 4);
  }
  // Hump ahead, 25, one by the café and one on the grocer's corner; and the yellow chevrons that keep cars off the beds.
  for (const p of [[1.2, -30.9], [16.6, -20.2]] as const) { const [x, z] = kerb(p[0], p[1]), m = chunks.at(x, z), y = postSign(m, x, z, 2.9), a = 0.75, f = disc(chunks.at(x, z), x, z, a, y + 2.55, 0.44, '#f0cf2e', '#2f3134', 4), n = new Frame(x, y + 2.55, z, -Math.cos(a), -Math.sin(a));
    for (const q of [f, n]) { m.box(q, -0.2, -0.08, 0.045, 0.2, -0.04, 0.055, '#2f3134', M.PLAIN); m.poly(Array.from({ length: 8 }, (_, i): V3 => q.at(Math.cos(i * 0.449) * 0.15, -0.05 + Math.sin(i * 0.449) * 0.12, 0.052)), '#2f3134', M.PLAIN); m.box(new Frame(x, y, z, q.ux, q.uz), -0.2, 1.68, 0.02, 0.2, 2.1, 0.045, '#f0cf2e', M.PLAIN); signs.add(new Frame(x, y, z, q.ux, q.uz), 0, 1.76, 0.05, 0.34, 0.28, '25', '#f0cf2e', '#2f3134', true); } }
  for (const p of [[1.1, -29.5], [12.4, -21.7]] as const) { const [x, z] = kerb(p[0], p[1]), m = chunks.at(x, z), f = new Frame(x, ground(x, z), z, 0, 1); m.box(f, -0.26, 0.45, -0.02, 0.26, 0.97, 0.02, '#f0cf2e', M.PLAIN); for (const s of [-1, 1]) for (const e of [-1, 1]) m.rod(f.at(-0.12, 0.71 + e * 0.2, s * 0.025), f.at(0.12, 0.71, s * 0.025), 0.03, 0.03, '#2f3134', 4); m.rod(f.at(0, 0, 0), f.at(0, 0.5, 0), 0.03, 0.03, '#8b9296', 5); }
  // Bus stops: a blue flag, a timetable, and the yellow pad you wait on.
  for (const p of [[41.1, -32.35], [-13.2, -18.6]] as const) {
    const [x, z] = kerb(p[0], p[1]), m = chunks.at(x, z), y = postSign(m, x, z, 2.9, '#8b9296'), f = new Frame(x, y, z, 0, 1);
    m.box(f, -0.24, 2.2, -0.025, 0.24, 2.85, 0.025, '#2f7fb8', M.PLAIN); m.box(f, -0.16, 2.5, 0.02, 0.16, 2.75, 0.04, '#f4f1e6', M.PLAIN); m.box(f, -0.16, 2.5, -0.04, 0.16, 2.75, -0.02, '#f4f1e6', M.PLAIN);
    m.box(new Frame(x, y, z, 1, 0), -0.16, 1.15, 0.04, 0.16, 1.7, 0.09, '#e9ecec', M.PLAIN);
  }
  // Small parking plates: red for no stopping, green for limited parking, white with a red band for the rest.
  for (const [px, pz, c, lean = 0] of [[-2.5, -18.9, '#c23a34', 0.35], [-1.2, -31.2, '#c23a34'], [-32, -17.6, '#c23a34'], [-42, -5, '#c23a34'], [27.4, -32.9, '#c23a34'], [27.6, 16.8, '#c23a34'], [46.2, -34.6, '#3f7d56'], [15.5, -18.3, '#3f7d56'], [-53.4, -16.6, '#3f7d56'], [-55.8, -16.5, '#3f7d56'], [-22, -18.3, '#3f7d56'],
    [18.2, -41.4, '#c23a34', -0.55], [42, -62.6, '#c23a34'], [57.6, -77.8, '#c23a34'], [95.2, -106.2, '#c23a34'], [-35.9, -90.2, '#c23a34'], [-81.6, -54, '#3f7d56'], [-97.2, -42.2, '#c23a34']] as [number, number, string, number?][]) {
    const [x, z] = kerb(px, pz), m = chunks.at(x, z), y = ground(x, z), t: V3 = [x + lean, y + 2.35, z], a = lean < 0 ? -0.58 : pz < -36 ? (px > 0 ? 0.55 : -0.55) : 0, f = new Frame(t[0], y, z, Math.cos(a), Math.sin(a));
    m.rod([x, y - 0.1, z], t, 0.03, 0.03, '#9ba09f', 6);
    if (c === '#c23a34') { m.box(f, -0.22, 1.76, -0.012, 0.22, 2.32, 0.012, '#f7f4ea', M.PLAIN); for (const [q, e] of [[-0.02, 1], [0.014, -1]]) { m.box(f, Math.min(0, e * 0.22), 1.76, q, Math.max(0, e * 0.22), 2.32, q + 0.006, c, M.PLAIN); m.rod(f.at(e * -0.11, 2.16, q < 0 ? -0.024 : 0.024), f.at(e * -0.11, 2.16, q < 0 ? -0.018 : 0.018), 0.07, 0.07, '#2f3134', 10); } }
    else { m.box(f, -0.15, 1.86, -0.012, 0.15, 2.32, 0.012, '#f7f4ea', M.PLAIN); for (const q of [-0.022, 0.016]) m.box(f, -0.12, 2.06, q, 0.12, 2.28, q + 0.006, c, M.PLAIN); }
  }
  { const [x, z] = kerb(-41, 26.2), y = postSign(chunks.at(x, z), x, z, 2.3); disc(chunks.at(x, z), x + 0.06, z, hp, y + 2.15, 0.46, '#f7f3ea', '#c23a34', 3, -hp); }
  // White concrete bollards on the corners, and a stand of flowers and a bin at the grocer's.
  for (const p of [[28, 20.8], [26.6, 27], [17.3, 23.7], [15, -20.4], [52.4, -75.2]] as const) { const [x, z] = kerb(p[0], p[1]), y = ground(x, z), m = chunks.at(x, z); m.rod([x, y, z], [x, y + 0.95, z], 0.14, 0.13, '#eeece4', 9); m.blob([x, y + 0.95, z], [0.13, 0.09, 0.13], '#f6f4ec', 1, 0, 9); }
  { const x = 13.6, z = -19.25, f = new Frame(x, ground(x, z), z, 1, -0.05), m = chunks.at(x, z); for (const [y, q] of [[0.12, -0.42], [0.42, -0.1], [0.72, 0.22]]) { m.box(f, -1, y, q - 0.16, 1, y + 0.18, q + 0.16, '#b48a5c', M.BOARD); for (let k = 0; k < 6; k++) leaves.clump(f.at(-0.82 + k * 0.33, y + 0.26, q), [0.17, 0.12, 0.17], 7, 0.17, [['#e08aa2', '#f3d36b', '#7f9c5c'], ['#f5efe2', '#c7a0d8', '#93ab62'], ['#d8453c', '#e8743a', '#7f9c5c']][k % 3].map(hex), rand, 0.2); } block(brush, x, z, 1, 0.5, 0.9); }
  { const x = 15.6, z = -16.6, y = ground(x, z), m = chunks.at(x, z); m.rod([x, y, z], [x, y + 0.95, z], 0.27, 0.27, '#cfc3ab', 10); m.rod([x, y + 0.95, z], [x, y + 1.05, z], 0.29, 0.2, '#8f8674', 10); }
  // The substation box in its brick planter, and the pergola on Gladstone Street.
  { const x = 29, z = -17.2, m = chunks.at(x, z); m.box(new Frame(x, ground(x, z), z, 1, 0.05), -0.45, -0.2, -0.25, 0.45, 1.25, 0.25, '#5f7a68', M.PLAIN, 'd'); }
  {
    const m = chunks.at(1, 30), y = Math.max(ground(-1.2, 29.6), ground(2.6, 29.4)), f = Frame.wall(2.8, 29.35, -1.4, 29.6, y);
    m.box(f, 0, -1, -0.6, 0.6, 2.3, 0, '#b0674d', M.BRICK, 'd');
    m.box(f, 0.7, -0.4, -0.25, 1.7, 2, -0.18, '#3a4044', M.PALING, 'd');
    for (const x of [1.8, 4.1]) m.box(f, x, -1, -0.4, x + 0.1, 2.3, -0.3, '#6a5a4c', M.PLAIN, 'd');
    for (let k = 0; k < 7; k++) m.box(f, 0.1 + k * 0.68, 2.3, -1.9, 0.18 + k * 0.68, 2.42, 0.1, '#6a5a4c', M.PLAIN);
    for (const z of [-1.5, -0.3]) m.box(f, 0, 2.2, z, 4.3, 2.3, z + 0.08, '#6a5a4c', M.PLAIN);
    for (let k = 0; k < 6; k++) leaves.clump(f.at(0.4 + k * 0.72, 2.55, -0.8), [0.5, 0.25, 0.9], 12, 0.36, green.map(hex), rand, 0.6);
  }

  doorsteps(brush, TOWN, built);
}
