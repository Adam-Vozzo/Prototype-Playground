import { Frame, mixHex, rng, type Mesher, type V3 } from './mesher';
import type { Chunks, Solid } from './buildings';
import { ground, inside, roadAt } from './land';
import { M } from './shaders';
import type { Leaves } from './trees';
import type { Signs } from './signs';
import survey from './survey.json';
import { hex } from './mesher';
import { CARS, FENCES, HOUSES, POLES, WIRES, type CarKind, type Fence } from './town';

/** Fence lines that stop you, as segments. */
export type Seg = [number, number, number, number];

const PROFILE: Record<CarKind, { l: number; w: number; body: [number, number][]; glass: [number, number][] }> = {
  hatch: { l: 4, w: 1.74, body: [[-2, 0.32], [2, 0.32], [2.02, 0.72], [1.75, 0.92], [0.98, 1], [-1.95, 1.02], [-2.03, 0.7]], glass: [[0.98, 0.99], [0.3, 1.5], [-1.35, 1.52], [-1.9, 1.01]] },
  wagon: { l: 4.6, w: 1.84, body: [[-2.3, 0.36], [2.3, 0.36], [2.32, 0.82], [2.02, 1.04], [1.15, 1.12], [-2.28, 1.14], [-2.33, 0.76]], glass: [[1.15, 1.11], [0.5, 1.68], [-1.9, 1.72], [-2.24, 1.13]] },
  van: { l: 4.9, w: 1.92, body: [[-2.45, 0.36], [2.42, 0.36], [2.46, 0.9], [2.2, 1.16], [1.7, 1.22], [-2.46, 1.24]], glass: [[1.7, 1.21], [1.12, 1.98], [-2.36, 2.02], [-2.44, 1.23]] },
  ute: { l: 5.1, w: 1.86, body: [[-2.55, 0.42], [2.55, 0.42], [2.57, 0.9], [2.28, 1.1], [1.35, 1.16], [-2.56, 1.14]], glass: [[1.35, 1.15], [0.78, 1.72], [-0.5, 1.74], [-0.72, 1.15]] },
};

function car(m: Mesher, x: number, z: number, deg: number, c: string, kind: CarKind) {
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
function fence(m: Mesher, q: Fence, ax: number, az: number, bx: number, bz: number) {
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
function postSign(m: Mesher, x: number, z: number, h: number, c = '#9ba09f') { const y = ground(x, z); m.rod([x, y - 0.1, z], [x, y + h, z], 0.045, 0.045, c, 6); return y; }

/** Trestle tables, stools and a striped umbrella. */
function cafeTable(m: Mesher, x: number, z: number, c: string, umbrella: boolean) {
  const y = ground(x, z);
  m.rod([x, y, z], [x, y + 0.72, z], 0.04, 0.04, '#5a5550', 6);
  m.rod([x, y + 0.72, z], [x, y + 0.76, z], 0.36, 0.36, '#e6d7b8', 10);
  m.poly(Array.from({ length: 10 }, (_, i): V3 => [x + Math.cos(-i * 0.628) * 0.36, y + 0.765, z + Math.sin(-i * 0.628) * 0.36]), '#efe4cb', M.PLAIN);
  m.rod([x + 0.1, y + 0.77, z], [x + 0.1, y + 0.86, z], 0.045, 0.05, '#fbf7ec', 6);
  for (const s of [-1, 1]) {
    m.rod([x + s * 0.62, y, z + 0.05], [x + s * 0.62, y + 0.44, z + 0.05], 0.13, 0.17, c, 7);
    m.blob([x + s * 0.62, y + 0.45, z + 0.05], [0.18, 0.05, 0.18], c, 1, 0, 8);
  }
  if (umbrella) {
    m.rod([x, y + 0.7, z], [x, y + 2.5, z], 0.025, 0.025, '#d8c9a8', 5);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785, b = a + 0.785, R = 1.25;
      m.poly([[x, y + 2.6, z], [x + Math.cos(b) * R, y + 2.12, z + Math.sin(b) * R], [x + Math.cos(a) * R, y + 2.12, z + Math.sin(a) * R]], i % 2 ? '#f6efdd' : c, M.PLAIN);
    }
  }
}

function wheelieBin(m: Mesher, x: number, z: number, lid: string, face: number) {
  const f = new Frame(x, ground(x, z), z, Math.cos(face), Math.sin(face));
  m.box(f, -0.24, 0.06, -0.26, 0.24, 0.92, 0.26, '#4f5f54', M.PLAIN);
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
function streetSign(m: Mesher, signs: Signs, x: number, z: number, names: [string, number][]) {
  const y = ground(x, z);
  m.rod([x, y, z], [x, y + 2.75, z], 0.035, 0.035, '#9ba09f', 6);
  names.forEach(([t, a], i) => {
    const f = new Frame(x, y, z, Math.cos(a), Math.sin(a)), h = 2.42 + i * 0.24, w = 1.35;
    m.box(f, 0.05, h, -0.015, 0.05 + w, h + 0.21, 0.015, '#f4f1e6', M.PLAIN);
    signs.add(f, 0.05 + w / 2, h + 0.01, 0.022, w - 0.02, 0.19, t, '#f4f1e6', '#26456e');
    const b = new Frame(x, y, z, -Math.cos(a), -Math.sin(a));
    signs.add(b, -(0.05 + w / 2), h + 0.01, 0.022, w - 0.02, 0.19, t, '#f4f1e6', '#26456e');
  });
}

export function furnish(chunks: Chunks, leaves: Leaves, signs: Signs, prints: [number, number][][]): { solids: Solid[]; segs: Seg[] } {
  const solids: Solid[] = [], segs: Seg[] = [], rand = rng(77);
  const indoors = (x: number, z: number) => prints.some((p) => inside(p, x, z));

  for (const [x, z, a, c, k] of CARS) {
    car(chunks.at(x, z), x, z, a, c, k);
    const t = (a * Math.PI) / 180, l = PROFILE[k].l / 2, w = PROFILE[k].w / 2, u = Math.cos(t), v = Math.sin(t);
    solids.push({ top: ground(x, z) + 1.4, p: [[x + u * l - v * w, z + v * l + u * w], [x + u * l + v * w, z + v * l - u * w], [x - u * l + v * w, z - v * l - u * w], [x - u * l - v * w, z - v * l + u * w]] });
  }

  // Fences follow the real lot lines: palings between yards, pickets along the street.
  // Shops and the old cottage at 177 sit straight on the footpath, so no pickets there.
  // Where the real fence has been seen, it stands in for the lot line.
  const open = HOUSES.filter((h) => h.shop || (h.plain && h.dn) || (h.special && h.special !== 'watchhouse'));
  const seen = (x: number, z: number) => FENCES.some(({ p }) => { for (let i = 0; i + 3 < p.length; i += 2) if (toSeg(x, z, p[i], p[i + 1], p[i + 2], p[i + 3]) < 1.5) return true; return false; });
  const unfenced = (x: number, z: number) => open.some(({ f: [ax, az, bx, bz] }) => {
    const l = Math.hypot(bx - ax, bz - az), u = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l, v = (-(x - ax) * (bz - az) + (z - az) * (bx - ax)) / l;
    return u > -0.4 && u < l + 0.4 && v > -0.6 && v < 4;
  });
  for (const line of survey.fences) {
    const low = line[0] === 1, c = low ? ['#f1ece0', '#e9dfc6', '#dfe3dc'][Math.floor(rand() * 3)] : ['#b7a48c', '#a8978a', '#c0ae93'][Math.floor(rand() * 3)], h = low ? 0.95 : 1.75;
    for (let i = 1; i + 3 < line.length; i += 2) {
      const [ax, az, bx, bz] = line.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az);
      if (l < 0.3) continue;
      const n = Math.max(1, Math.round(l / 2.6)), m = chunks.at((ax + bx) / 2, (az + bz) / 2);
      for (let k = 0; k < n; k++) {
        const x0 = ax + ((bx - ax) * k) / n, z0 = az + ((bz - az) * k) / n, x1 = ax + ((bx - ax) * (k + 1)) / n, z1 = az + ((bz - az) * (k + 1)) / n;
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        if (indoors(mx, mz) || roadAt(mx, mz) || (low && unfenced(mx, mz)) || seen(mx, mz)) continue;
        segs.push([x0, z0, x1, z1]);
        const y0 = ground(x0, z0), y1 = ground(x1, z1), w = l / n;
        m.poly([[x0, y0 - 0.1, z0], [x1, y1 - 0.1, z1], [x1, y1 + h, z1], [x0, y0 + h, z0]], c, low ? M.PICKET : M.PALING, low ? [0, 0, w, 0, w, 1, 0, 1] : [0, 0, w, 0, w, h, 0, h]);
        m.rod([x0, y0 - 0.2, z0], [x0, y0 + h + 0.08, z0], 0.055, 0.055, c, 4);
      }
    }
  }

  for (const q of FENCES) for (let i = 0; i + 3 < q.p.length; i += 2) {
    const [ax, az, bx, bz] = q.p.slice(i, i + 4), n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.4));
    segs.push([ax, az, bx, bz]);
    for (let k = 0; k < n; k++) {
      const P = (t: number): [number, number] => [ax + (bx - ax) * t, az + (bz - az) * t], [x0, z0] = P(k / n), [x1, z1] = P((k + 1) / n);
      fence(chunks.at((x0 + x1) / 2, (z0 + z1) / 2), q, x0, z0, x1, z1);
    }
  }

  // Power poles, with a rattle of cross-arms, and the wires between them.
  const heads = POLES.map(([x, z], i) => {
    const m = chunks.at(x, z), y = ground(x, z), h = 8.6, link = WIRES.find((w) => w.includes(i)), o = link ? POLES[link[0] === i ? link[1] : link[0]] : [x + 1, z];
    const l = Math.hypot(o[0] - x, o[1] - z), ux = (o[0] - x) / l, uz = (o[1] - z) / l;
    m.rod([x, y - 0.3, z], [x, y + h, z], 0.17, 0.12, '#9c8571', 8, M.RENDER);
    const f = new Frame(x, y, z, -uz, ux);
    for (const q of [8.1, 7.3]) {
      m.box(f, -1.05, q, -0.06, 1.05, q + 0.12, 0.06, '#8a7564', M.PLAIN);
      for (const s of [-0.95, -0.4, 0.4, 0.95]) m.rod(f.at(s, q + 0.12, 0), f.at(s, q + 0.28, 0), 0.05, 0.035, '#e8e4da', 5);
    }
    if (i % 2 === 0) {
      m.rod(f.at(0, 6.4, 0), f.at(0, 6.9, roadAt(x + 2 * ux, z + 2 * uz) ? 1.4 : -1.4), 0.04, 0.03, '#8f9494', 5);
      m.blob(f.at(0, 6.86, roadAt(x + 2 * ux, z + 2 * uz) ? 1.55 : -1.55), [0.18, 0.1, 0.32], '#f5ecc8', 1, 0, 6);
    }
    return f;
  });
  for (const [a, b] of WIRES) {
    const flip = heads[a].ux * heads[b].ux + heads[a].uz * heads[b].uz < 0 ? -1 : 1;
    for (const [s, q] of [[-0.95, 8.4], [0.4, 8.4], [0.95, 8.4], [-0.4, 7.6]]) {
      const p = heads[a].at(s, q, 0), e = heads[b].at(s * flip, q, 0), n = 10, sag = Math.hypot(p[0] - e[0], p[2] - e[2]) * 0.018;
      let was = p;
      for (let k = 1; k <= n; k++) {
        const t = k / n, v: V3 = [p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (e[2] - p[2]) * t];
        chunks.at((was[0] + v[0]) / 2, (was[2] + v[2]) / 2).rod(was, v, 0.016, 0.016, '#6d6a70', 3);
        was = v;
      }
    }
  }

  // Life on the footpath.
  const table = (x: number, z: number, c: string, u = false) => { cafeTable(chunks.at(x, z), x, z, c, u); solids.push({ top: ground(x, z) + 0.8, p: [[x - 0.4, z - 0.3], [x + 0.4, z - 0.3], [x + 0.4, z + 0.3], [x - 0.4, z + 0.3]] }); };
  const oak = '#b98a5c';
  for (const z of [-11.6, -9.2, -6.8]) table(-40.1, z, oak);
  table(-33.8, -16.2, oak); table(-36, -16.1, oak);
  table(-1.4, -35, '#c2694f'); table(1.2, -35.3, '#c2694f'); table(4.6, -33.2, '#fbf9f3', true); table(7.6, -33.4, '#fbf9f3', true); table(12.6, -35, '#fbf9f3', true);
  table(-86, -15.2, '#8f9ca3');
  const bins: [number, number, string, number][] = [[-41, 6.4, '#b8433a', 0], [-40.6, 7.2, '#e3b945', 0], [-51.4, 20.4, '#b8433a', 3.1], [26.9, 30.4, '#b8433a', 0], [27, 31.2, '#e3b945', 0], [-0.4, 24.75, '#e3b945', 3.1], [0.3, 24.72, '#e3b945', 3.1], [-12.6, 29.65, '#e3b945', 0], [-13.3, 29.7, '#5d7a64', 0], [-38.8, 60.6, '#e3b945', 0], [-12.4, -64.4, '#b8433a', 0.7], [-11.8, -65.1, '#e3b945', 0.7], [44, 25.6, '#b8433a', 1.5], [-73.4, 29.6, '#7fa05a', 1.5]];
  for (const [x, z, c, a] of bins) if (!indoors(x, z)) wheelieBin(chunks.at(x, z), x, z, c, a + Math.PI / 2);
  boat(chunks.at(-78.5, 23.5), -78.5, 23.5, 1.5);

  // Red post box, bubbler and a bench by the crossing.
  {
    const x = 13.6, z = -34.6, m = chunks.at(x, z), y = ground(x, z);
    m.box(new Frame(x, y, z, 1, 0), -0.25, 0.25, -0.22, 0.25, 1.32, 0.22, '#c8372f', M.PLAIN);
    m.box(new Frame(x, y, z, 1, 0), -0.17, 0, -0.14, 0.17, 0.25, 0.14, '#7d2a26', M.PLAIN);
    m.box(new Frame(x, y, z, 1, 0), -0.17, 1.02, 0.2, 0.17, 1.1, 0.25, '#f5f0e2', M.PLAIN);
    for (const [bx, bz, a] of [[24.6, -35, 0.03], [37.6, -36.6, 0.03], [-24, -61.8, 2.4]] as const) {
      const f = new Frame(bx, ground(bx, bz), bz, Math.cos(a), Math.sin(a)), n = chunks.at(bx, bz);
      for (const s of [0, 0.16, 0.32]) n.box(f, -0.85, 0.44, s - 0.26, 0.85, 0.49, s - 0.14, '#b98a5c', M.PLAIN);
      for (const s of [0.62, 0.8]) n.box(f, -0.85, s, -0.33, 0.85, s + 0.12, -0.28, '#b98a5c', M.PLAIN);
      for (const s of [-0.7, 0.7]) n.box(f, s - 0.04, 0, -0.3, s + 0.04, 0.44, 0.18, '#53585a', M.PLAIN);
    }
  }
  const hp = Math.PI / 2;
  streetSign(chunks.at(-40.6, -19.4), signs, -40.4, -19.2, [['Darling St', -0.05], ['Ann St', hp]]);
  streetSign(chunks.at(26.4, -21.6), signs, 26.6, -21, [['Darling St', -0.06], ['Stephen St', hp]]);
  streetSign(chunks.at(17.4, 28.4), signs, 17.9, 28.6, [['Gladstone St', Math.PI - 0.06], ['Stephen St', hp]]);
  streetSign(chunks.at(-39.6, 32), signs, -39.7, 31.2, [['Gladstone St', -0.06], ['Ann St', hp]]);
  streetSign(chunks.at(24.4, -34.4), signs, 24.6, -33.4, [['Darling St', -0.05], ['Colgate Ave', -0.8]]);
  streetSign(chunks.at(-76, -30), signs, -76.4, -30.2, [['Darling St', 0.02], ['Queens Pl', Math.PI + 1.3]]);

  // Clipped hedge and pots in front of 200, planter beds either side of the crossing.
  const hedge = (ax: number, az: number, bx: number, bz: number, h: number, tones: string[], flowers?: string) => {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.55), t = tones.map(hex);
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n, x = ax + (bx - ax) * s, z = az + (bz - az) * s, y = ground(x, z);
      chunks.at(x, z).blob([x, y + h * 0.5, z], [0.36, h * 0.5, 0.36], tones[0], i, 0.2, 6);
      leaves.clump([x, y + h * 0.52, z], [0.44, h * 0.54, 0.44], 13, 0.36, t, rand, 0.5);
      if (flowers && i % 2) leaves.clump([x, y + h * 0.55, z], [0.46, h * 0.56, 0.46], 3, 0.2, [hex(flowers)], rand, 0);
    }
  };
  const green = ['#7f9c5c', '#93ab62', '#6c8a55'];
  const flax = ['#a3604a', '#b8745a', '#8e4d44', '#c08a62'], plum = ['#7d4452', '#94566a', '#6c7f52', '#a9677a'];
  // 198's railings, wrapped in purple, green and orange wool.
  for (const [k, tones] of [['#7a4fa6', '#5f3d8c'], ['#4fc07f', '#7bdc9d'], ['#e8743a', '#f29a5b']].entries()) for (let i = 0; i < 3; i++) {
    const x = 6.7 - k * 1.25 - i * 0.36, z = -16.44 + (7.2 - x) * 0.05;
    leaves.clump([x, ground(x, z) + 0.88, z - 0.03], [0.26, 0.34, 0.06], 12, 0.3, tones.map(hex), rand, 1);
  }
  // 200: clipped green behind the railings; 202: a shrub over the palings.
  hedge(1.9, -15.85, -0.4, -15.75, 1.3, green); hedge(1.7, -16, -0.3, -15.9, 1.15, green);
  hedge(-1.7, -15.7, -2.5, -15.65, 1.05, green);
  // Low islands at the corners of the crossing, and the bed behind its railing.
  for (const [ax, az, bx, bz] of [[1.2, -21.6, 3.8, -21.8], [13.6, -22.2, 15.2, -22.3], [1.6, -30, 3.6, -30.1], [13.7, -30.5, 15.3, -30.7]]) hedge(ax, az, bx, bz, 0.5, green);
  hedge(-1.2, -31.75, 5, -31.9, 0.6, plum); hedge(12.8, -32.4, 15, -33, 0.6, plum);
  // Behind the wall at 188, and the hedges at 191 and 216.
  hedge(43.8, -18.4, 53.2, -18.9, 1.25, plum);
  hedge(-39.6, -31.6, -35.8, -31.5, 1.1, green);
  hedge(-67.4, -14.7, -69.4, -14.6, 1, green); hedge(-70.8, -14.6, -72.8, -14.5, 1, green);
  // Gladstone Street: rust-red flax along number 3, then the bougainvilleas.
  hedge(14.9, 28, 5.2, 28.6, 0.95, flax);
  const blooms = (x: number, z: number, y: number, r: [number, number, number], tones: string[], n: number) => leaves.clump([x, ground(x, z) + y, z], r, n, 0.42, tones.map(hex), rand, 0.7);
  blooms(4, 28.9, 1.9, [1.2, 1.5, 0.7], ['#d6336c', '#e0527f', '#b92a5b', '#7f9c5c'], 60);
  blooms(2, 29, 1.7, [1, 1.3, 0.6], ['#b565c0', '#c98ad0', '#9a4fae', '#93ab62'], 48);
  blooms(-15.6, 30.4, 1.1, [0.8, 1, 0.5], ['#8a4bb0', '#a868c4', '#7f9c5c', '#93ab62'], 34);
  blooms(3.1, 24, 1.8, [0.95, 0.8, 0.6], ['#f1e08a', ...green, ...green], 54);
  blooms(0.2, 28.9, 0.9, [1.1, 1, 0.5], ['#d8c65a', ...green], 46);
  blooms(-9.8, 29.2, 1, [1, 1.1, 0.5], green, 44);
  blooms(-24.3, 30.7, 0.7, [0.5, 0.7, 0.4], ['#7f9c5c', '#d8627a'], 16);
  // The vine that has swallowed the white café, and its pink blossom.
  {
    const run: [number, number][] = [[3.4, -34.4], [10.2, -34.6], [16, -40.3]], vine = ['#6d9150', '#7fa35a', '#5c7f49', '#93b366'];
    for (let i = 0; i < 2; i++) {
      const [ax, az] = run[i], [bx, bz] = run[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 0.9);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
        leaves.clump([x, ground(x, z) + 3.15 + (k % 3) * 0.14, z], [0.85, 0.75, 0.6], 34, 0.46, vine.map(hex), rand, 0.9);
        if (k % 2 === 0) leaves.clump([x, ground(x, z) + 1.9, z + 0.1], [0.36, 1.25, 0.25], 24, 0.36, vine.map(hex), rand, 1);
        if (k % 4 === 1) leaves.clump([x, ground(x, z) + 3.6, z], [0.6, 0.3, 0.5], 5, 0.3, [hex('#d98aa8')], rand, 0);
      }
    }
  }
  // Plants along the balcony at 206, on the roof terrace in Stephen Street and at the grocer's.
  const pot = (x: number, y: number, z: number, r: number, tones: string[], c = '#b0694a') => {
    const m = chunks.at(x, z);
    m.rod([x, y, z], [x, y + r * 1.1, z], r * 0.55, r * 0.8, c, 7);
    leaves.clump([x, y + r * 2, z], [r * 1.2, r * 1.3, r * 1.2], 10, r * 1.05, tones.map(hex), rand, 0.5);
  };
  for (let k = 0; k < 7; k++) pot(-14.4 - k * 1.95, 5.5, -14.98 + k * 0.07, 0.24, k % 3 ? green : ['#c46c4c', '#7f9c5c']);
  for (let k = 0; k < 6; k++) pot(14.3, ground(16, 8) + 3.35, 3 + k * 2, 0.36, k % 2 ? ['#c98a4b', '#d8a35f', '#8d9a58'] : green, '#8a5a44');
  for (let k = 0; k < 4; k++) { const x = 13.2 - k * 1.5, z = -18.1 + k * 0.08; pot(x, ground(x, z), z, 0.27, k % 2 ? ['#e08aa2', '#f3d36b', '#7f9c5c'] : ['#f5efe2', '#c7a0d8', '#93ab62'], '#7d8488'); }

  // Round yellow crossing signs under disc lamps, the hump warning, bus stops and the give-way sign.
  const disc = (x: number, z: number, a: number, y: number, r: number, c: string, rim: string, sides = 18, spin = 0) => {
    const f = new Frame(x, y, z, Math.cos(a), Math.sin(a)), m = chunks.at(x, z);
    const ring = (q: number, s: number, d: number): V3[] => Array.from({ length: sides }, (_, i) => { const t = spin + (i / sides) * Math.PI * 2; return f.at(Math.cos(t) * q * s, Math.sin(t) * q, d * s); });
    for (const s of [1, -1]) { m.poly(ring(r, s, 0.03), rim, M.PLAIN); m.poly(ring(r * 0.88, s, 0.04), c, M.PLAIN); }
    return f;
  };
  for (const [x, z] of [[4.6, -31.1], [12.7, -31.5], [4.4, -20.4], [13.4, -21]] as const) {
    const m = chunks.at(x, z), y = postSign(m, x, z, 4, '#8b9296');
    m.rod([x, y + 3.95, z], [x, y + 4.05, z], 0.42, 0.42, '#b9c0c2', 12); m.blob([x, y + 3.9, z], [0.3, 0.09, 0.3], '#fff3cf', 1, 0, 8);
    const f = disc(x + (x < 9 ? -0.07 : 0.07), z, Math.PI / 2, y + 2.6, 0.36, '#f0cf2e', '#2f3134');
    for (const s of [1, -1]) for (const e of [-1, 1]) m.rod(f.at(e * 0.02, 0.18, s * 0.06), f.at(e * 0.16, -0.18, s * 0.06), 0.035, 0.035, '#2f3134', 4);
  }
  for (const [x, z] of [[-3.4, -20], [21, -33.2]] as const) { const y = postSign(chunks.at(x, z), x, z, 2.7); disc(x, z, Math.PI / 2, y + 2.35, 0.42, '#f0cf2e', '#2f3134', 4); signs.add(new Frame(x + 0.05, y, z, 0, 1), 0, 1.6, 0.04, 0.36, 0.3, '25', '#f0cf2e', '#2f3134', true); }
  for (const [x, z] of [[-9.4, -18.4], [27.2, -35]] as const) { const m = chunks.at(x, z), y = postSign(m, x, z, 2.8, '#2f6ea5'); m.box(new Frame(x, y, z, 0, 1), -0.03, 2.1, -0.24, 0.03, 2.75, 0.24, '#2f7fb8', M.PLAIN); }
  { const x = -38.9, z = 27.6, y = postSign(chunks.at(x, z), x, z, 2.3); disc(x + 0.06, z, Math.PI / 2, y + 2.15, 0.46, '#f7f3ea', '#c23a34', 3, -Math.PI / 2); }
  // White concrete bollards at Gladstone Street, a bench outside 204, crates and a bin at the grocer's.
  for (const [x, z] of [[27.6, 25.7], [18.6, 23.1]] as const) { const y = ground(x, z), m = chunks.at(x, z); m.rod([x, y, z], [x, y + 0.95, z], 0.14, 0.13, '#eeece4', 9); m.blob([x, y + 0.95, z], [0.13, 0.09, 0.13], '#f6f4ec', 1, 0, 9); }
  { const f = new Frame(-8.3, ground(-8.3, -16.4), -16.4, 1, -0.05), m = chunks.at(-8.3, -16.4); m.box(f, -0.8, 0.4, -0.2, 0.8, 0.47, 0.2, '#b9d2b4', M.PLAIN); for (const s of [-0.65, 0.65]) m.box(f, s - 0.05, 0, -0.18, s + 0.05, 0.4, 0.18, '#a6c0a2', M.PLAIN, 'td'); }
  { const x = 15.6, z = -16.6, y = ground(x, z), m = chunks.at(x, z); m.rod([x, y, z], [x, y + 0.95, z], 0.27, 0.27, '#cfc3ab', 10); m.rod([x, y + 0.95, z], [x, y + 1.05, z], 0.29, 0.2, '#8f8674', 10); }
  // The substation box in its brick planter, and the pergola on Gladstone Street.
  { const x = 30.6, z = -18, m = chunks.at(x, z); m.box(new Frame(x, ground(x, z), z, 1, 0.05), -0.45, -0.2, -0.25, 0.45, 1.25, 0.25, '#5f7a68', M.PLAIN, 'd'); }
  {
    const m = chunks.at(1, 30), y = Math.max(ground(-1.2, 29.6), ground(2.6, 29.4)), f = Frame.wall(2.8, 29.35, -1.4, 29.6, y);
    m.box(f, 0, -1, -0.6, 0.6, 2.3, 0, '#b0674d', M.BRICK, 'd');
    m.box(f, 0.7, -0.4, -0.25, 1.7, 2, -0.18, '#3a4044', M.PALING, 'd');
    for (const x of [1.8, 4.1]) m.box(f, x, -1, -0.4, x + 0.1, 2.3, -0.3, '#6a5a4c', M.PLAIN, 'd');
    for (let k = 0; k < 7; k++) m.box(f, 0.1 + k * 0.68, 2.3, -1.9, 0.18 + k * 0.68, 2.42, 0.1, '#6a5a4c', M.PLAIN);
    for (const z of [-1.5, -0.3]) m.box(f, 0, 2.2, z, 4.3, 2.3, z + 0.08, '#6a5a4c', M.PLAIN);
    for (let k = 0; k < 6; k++) leaves.clump(f.at(0.4 + k * 0.72, 2.55, -0.8), [0.5, 0.25, 0.9], 12, 0.36, green.map(hex), rand, 0.6);
  }

  // Pots by front doors here and there.
  HOUSES.forEach((h, i) => {
    if (h.plain || h.shop || h.special || h.dn || i % 3) return;
    const [ax, az, bx, bz] = h.f, l = Math.hypot(bx - ax, bz - az), f = Frame.wall(ax, az, bx, bz, 0), d = (h.ver?.d ?? 0) + 0.45;
    for (const s of [0.3, l - 0.3]) {
      const p = f.at(s, 0, d), y = ground(p[0], p[2]);
      if (indoors(p[0], p[2]) || roadAt(p[0], p[2])) continue;
      const m = chunks.at(p[0], p[2]);
      m.rod([p[0], y, p[2]], [p[0], y + 0.4, p[2]], 0.16, 0.23, '#c4694a', 7);
      m.blob([p[0], y + 0.62, p[2]], [0.24, 0.28, 0.24], '#6f8c57', i, 0.3, 6);
      leaves.clump([p[0], y + 0.64, p[2]], [0.3, 0.34, 0.3], 10, 0.3, green.map(hex), rand, 0.4);
    }
  });
  return { solids, segs };
}
