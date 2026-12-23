/**
 * FURNITURE: tombs, tables, benches, tents: what stands about on the cards. Figure units (person 120, seat 36), on y = 0,
 * centred, facing +z. Flat planes: 1000 to 3500 triangles each. `stone` or `wood` take any four tones (STONE, TIMBER).
 *
 *   coffin(k, n)      major-20: open stone chest 46 × 112, 26 high, long side along z, dark inside; who rises from it stands on `.floor`
 *                     (y 3). `lid`: 'beside' leans on its right, 'askew' lies across the foot, 'none'. The lid is a part, `.lid`
 *   tomb(k, n)        swords-04: yellow tomb 150 × 46, 43 high, the long side to us, a sword in relief on the front. Lay the knight on
 *                     `.slab` (top, y 43; head toward +x)
 *   workbench(k, n)   pentacles-08: plank 92 × 24, top at 36, four splayed legs, a block at its right end (`block: false` for pentacles-03,
 *                     where the mason stands on it: `h` 30)
 *   plankPost(k, n)   pentacles-08: the grained post the coins hang on, 17 wide, `h` 170
 *   table(k, n)       major-01: 96 × 46, 56 high, thick top, carved panels under it, square legs; things stand on `.top`
 *   tent(k, n, { kind })   swords-07: 'chevron' red-white-blue cone 64 × 92 · 'pavilion' great round tent 96 × 86, green below, with its flap open ·
 *                     'striped' any plain camp tent in `colors`. Pennant part `.flag` (`waveFlag(r, n, t)`)
 *   trellis(k, n)     lattice of thin laths on posts, 70 × 70; `cols`, `rows`, `arch` bends the top
 *   plinth(k, n, { kind })   cups-06: 'shield' 40 × 46 with the saltire · major-15: 'ring' black block 56 × 44 with the iron ring at `.ring`
 *   studios           stones, wood, camp
 */
import type { Clay, P2, V3 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { arc, cloth, crate, kite, node, ribbon, STONE, turned, type Stone } from './places';

export const WOOD = { base: 0xb5502e, top: 0xdc8250, line: 0x74302a, dark: 0x3a1f28 } satisfies Stone;
export const TOMB = { base: 0xe2c866, top: 0xf6e7a0, line: 0x94743c, dark: 0x33272c } satisfies Stone;
const INK = 0x2e2438;
const quad = (c: Clay, x0: number, y0: number, x1: number, y1: number, z: number, col: number): void => kite(c, [x0, y0, z], [x1, y0, z], [x0, y1, z], [x1, y1, z], col);
const start = (k: Kit, name: string, o: NodeOpts): string => k.pivot(name, node(o));
/** Short pen strokes hanging from the line y on a face at z, as shade under an edge. */
const hatch = (c: Clay, x0: number, x1: number, y: number, z: number, step: number, long: number, col: number, seed = 1): void => { for (let i = 0, x = x0; x < x1; i++, x += step * (0.7 + 0.6 * hash(i, 1, seed))) quad(c, x, y - long * (0.3 + 0.7 * hash(i, 2, seed)), x + 0.6, y, z, col); };

export function coffin(k: Kit, name: string, o: NodeOpts & { stone?: Stone; lid?: 'beside' | 'askew' | 'none'; w?: number; l?: number; h?: number } = {}): string {
  const { stone: S = STONE.grey, lid = 'none', w = 46, l = 112, h = 26 } = o, W = w / 2, L = l / 2, T = 4.4;
  start(k, name, o);
  k.clay(`${name}.chest`, { parent: name, res: 1 }, (c) => {
    // Outside splayed a little toward the top, rim, and the dark within.
    const ring = (q: number, y: number): V3[] => [[-W + q, y, L - q], [W - q, y, L - q], [W - q, y, -L + q], [-W + q, y, -L + q]];
    const band = (a: V3[], b: V3[], col: (i: number) => number) => { for (let i = 0; i < 4; i++) kite(c, a[i], a[(i + 1) % 4], b[i], b[(i + 1) % 4], col(i)); };
    band(ring(2.4, 0), ring(0.8, h - 4), () => S.base); band(ring(-0.6, h - 4), ring(-0.6, h), () => mix(S.base, S.top, 0.4)); band(ring(-0.6, h), ring(T, h), () => S.top); band(ring(T, h), ring(T, 3), (i) => (i % 2 ? S.dark : mix(S.dark, S.line, 0.35)));
    const f = ring(T, 3); kite(c, f[0], f[1], f[3], f[2], S.dark); const b = ring(-0.6, h - 4), g = ring(0.8, h - 4); band(b, g, () => S.line);
    // Hatching on all four sides, denser at the corners.
    for (let q = 0; q < 4; q++) c.at([0, 0, 0], [0, q * 90, 0], () => { const X = q % 2 ? L : W, Z = q % 2 ? W : L; for (let i = 0; i < X / 1.6; i++) { const x = -X + 2.4 + i * 3.2; if (x < X - 2 && hash(i, q, 5) < 0.35 + 0.6 * Math.abs(x / X) ** 2) { const y0 = 2 + 8 * hash(i, q, 6), y1 = h - 5; kite(c, [x, y0, Z - 2.2 + (1.6 * y0) / h], [x + 0.6, y0, Z - 2.2 + (1.6 * y0) / h], [x, y1, Z - 0.5], [x + 0.6, y1, Z - 0.5], S.line); } } });
  });
  if (lid !== 'none') k.clay(`${name}.lid`, { parent: name, res: 1, ...(lid === 'beside' ? { at: [W + 4.8, 19.2, -4] as V3, rot: [0, 3, -55] as V3 } : { at: [5, h, -L + 26] as V3, rot: [0, 24, 0] as V3 }) }, (c) => {
    const box = lid === 'beside' ? [w + 1, l + 1] : [w + 2, l * 0.92]; crate(c, 0, 0, 0, box[0], 5, box[1], S, 1.2);
    for (const s of [-1, 1]) kite(c, [s * (W - 5), 5.2, -l * 0.42], [s * (W - 5.8), 5.2, -l * 0.42], [s * (W - 5), 5.2, l * 0.42], [s * (W - 5.8), 5.2, l * 0.42], S.line);
  });
  k.pivot(`${name}.floor`, { parent: name, at: [0, 3, 0] });
  return name;
}

export function tomb(k: Kit, name: string, o: NodeOpts & { stone?: Stone; w?: number; sword?: boolean } = {}): string {
  const { stone: S = TOMB, w = 150, sword = true } = o, X = w / 2;
  start(k, name, o);
  k.clay(`${name}.block`, { parent: name, res: 1 }, (c) => {
    // From the ground up: foot, panel between two mouldings, a deep dark groove, the row of teeth, the slab.
    crate(c, 0, 0, 0, w, 3.2, 44, S, 0.6); crate(c, 0, 3.2, 0, w - 2, 1.8, 42, { ...S, base: S.top }); crate(c, 0, 5, 0, w - 5, 17, 39, S); crate(c, 0, 22, 0, w - 2, 1.6, 42, { ...S, base: S.top }); crate(c, 0, 23.6, 0, w - 4, 2.4, 40, S); crate(c, 0, 26, 0, w - 1, 1.6, 43, { ...S, base: S.top });
    crate(c, 0, 27.6, 0, w - 12, 6, 32, { ...S, base: S.dark, top: S.dark }); crate(c, 0, 33.6, 0, w - 5, 2.8, 39, { ...S, base: S.dark }); crate(c, 0, 36.4, 0, w, 6.6, 46, S, 0.8);
    for (let i = 0; i < w / 2.4 - 2; i++) quad(c, -X + 3.6 + i * 2.4, 33.6, -X + 4.9 + i * 2.4, 36.3, 19.8, S.top);
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) kite(c, [s * (X - 2.3), 33.6, -18 + i * 2.4], [s * (X - 2.3), 33.6, -16.7 + i * 2.4], [s * (X - 2.3), 36.3, -18 + i * 2.4], [s * (X - 2.3), 36.3, -16.7 + i * 2.4], S.top);
  });
  if (sword) k.clay(`${name}.sword`, { parent: name, at: [0, 13.5, 19.5], res: 1 }, (c) => {
    // Lying on its side, point to our left: half the blade in light, half in shade.
    const a = -X * 0.72, b = X * 0.44, z = 1.2;
    kite(c, [a - 4, 0, z], [a, 1.9, z], [a, 0, z], [a, 1.9, z], S.top); kite(c, [a, 0, z], [b, 0, z], [a, 1.9, z], [b, 2.7, z], S.top); kite(c, [a, -1.9, z], [b, -2.7, z], [a, 0, z], [b, 0, z], S.line); kite(c, [a - 4, 0, z], [a, 0, z], [a, -1.9, z], [a, 0, z], S.line);
    crate(c, b + 1, -3.4, z - 0.4, 2, 6.8, 2, { ...S, base: S.top }); crate(c, b + 4.6, -7.4, z, 3.4, 14.8, 2.8, { ...S, base: S.top }); crate(c, b + 11, -1.5, z - 0.4, 10, 3, 2.2, S); for (let i = 0; i < 4; i++) quad(c, b + 7.6 + i * 2.2, -1.5, b + 8.3 + i * 2.2, 1.5, z + 0.9, S.line);
    c.at([b + 18, 0, z], [90, 0, 0], () => turned(c, [[-1, 2.9], [1.2, 2.9], [1.2, 0]], 8, (_i, j) => (j ? S.top : S.base)));
  });
  k.pivot(`${name}.slab`, { parent: name, at: [0, 43, 0] });
  return name;
}

/** Wood grain on a face: long lines that part round a knot, as in a woodcut. Between x0 and x1, y0 to y1, at z. */
export function grain(c: Clay, x0: number, x1: number, y0: number, y1: number, z: number, n: number, col: number, seed = 1): void {
  const w = x1 - x0, knots = [0.24, 0.62, 0.88].map((v, i) => [x0 + w * (0.32 + 0.36 * hash(i, 1, seed)), y0 + (y1 - y0) * (v + 0.1 * (hash(i, 2, seed) - 0.5))] as const), r = w * 0.2;
  for (let i = 0; i < n; i++) {
    const x = x0 + (w * (i + 0.5)) / n, a = y0 + (y1 - y0) * 0.16 * hash(i, 3, seed), b = y1 - (y1 - y0) * 0.16 * hash(i, 4, seed), m = Math.max(6, Math.round((b - a) / (w * 0.34)));
    ribbon(c, Array.from({ length: m + 1 }, (_, j): P2 => { const y = a + ((b - a) * j) / m; let X = x; for (const [kx, ky] of knots) { const e = Math.exp(-(((y - ky) / (r * 1.5)) ** 2)), d = x - kx; X += (d < 0 ? -1 : 1) * r * 0.9 * e * Math.exp(-Math.abs(d) / r); } return [Math.max(x0 + 0.4, Math.min(x1 - 0.4, X)), y]; }), Math.min(0.9, w * 0.06), z, col);
  }
  for (const [x, y] of knots) ribbon(c, arc(x, y, r * 0.42, r * 0.7, 0, 360, 8), w * 0.05, z, col);
}
export function workbench(k: Kit, name: string, o: NodeOpts & { wood?: Stone; w?: number; h?: number; d?: number; block?: boolean } = {}): string {
  const { wood: S = WOOD, w = 92, h = 36, d = 24, block = true } = o, X = w / 2, y0 = h - 5;
  start(k, name, o);
  k.clay(`${name}.top`, { parent: name, res: 1 }, (c) => { crate(c, 0, y0, 0, w, 5, d, S); hatch(c, -X + 1, X - 2, h - 0.6, d / 2 + 0.15, 2.1, 4, S.line, 3); ribbonTop(c, -X + 4, X - 4, d * 0.18, h + 0.15, S.base); ribbonTop(c, -X + 10, X - 16, -d * 0.2, h + 0.15, S.base); });
  k.clay(`${name}.legs`, { parent: name, res: 1 }, (c) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const P = (y: number, a: number, b: number): V3 => { const t = 1 - y / y0; return [sx * (X - 9 + t * 5) + a * 2.6, y, sz * (d / 2 - 4 + t * 3.4) + b * 2.4]; };
      kite(c, P(0, -1, 1), P(0, 1, 1), P(y0, -1, 1), P(y0, 1, 1), S.base); kite(c, P(0, -1, -1), P(0, 1, -1), P(y0, -1, -1), P(y0, 1, -1), S.base); for (const q of [-1, 1]) kite(c, P(0, q, -1), P(0, q, 1), P(y0, q, -1), P(y0, q, 1), S.base);
      if (sz > 0) for (let i = 0; i < 6; i++) { const y = 4 + i * 4.6; kite(c, [P(y, -1, 1)[0], y, P(y, 0, 1)[2] + 0.2], [P(y, -0.1 + 0.6 * hash(i, sx + 2), 1)[0], y, P(y, 0, 1)[2] + 0.2], [P(y, -1, 1)[0], y + 0.7, P(y, 0, 1)[2] + 0.2], [P(y, 0, 1)[0], y + 0.7, P(y, 0, 1)[2] + 0.2], S.line); }
    }
  });
  if (block) k.clay(`${name}.block`, { parent: name, at: [X * 0.62, h, -1], res: 1 }, (c) => crate(c, 0, 0, 0, 19, 5, 13, S));
  k.pivot(`${name}.seat`, { parent: name, at: [-X * 0.35, h + 6, 0] });
  return name;
}
const ribbonTop = (c: Clay, x0: number, x1: number, z: number, y: number, col: number): void => kite(c, [x0, y, z], [x1, y, z], [x0, y, z + 0.7], [x1, y, z + 0.7], col);
export function plankPost(k: Kit, name: string, o: NodeOpts & { wood?: Stone; w?: number; h?: number; d?: number } = {}): string {
  const { wood: S = { base: 0x9a4430, top: 0xc06a48, line: 0x4c2028, dark: 0x3a1f28 }, w = 17, h = 170, d = 9 } = o;
  start(k, name, o);
  k.clay(`${name}.post`, { parent: name, res: 1 }, (c) => { crate(c, 0, 0, 0, w, h, d, S); grain(c, -w / 2, w / 2, 0, h, d / 2 + 0.15, 6, S.line, 4); quad(c, -w / 2, 0, -w / 2 + 0.9, h, d / 2 + 0.1, S.top); });
  return name;
}
export function table(k: Kit, name: string, o: NodeOpts & { wood?: Stone; w?: number; h?: number; d?: number } = {}): string {
  const { wood: S = { base: 0xc0452e, top: 0xe2683c, line: 0x6e2628, dark: 0x3a1c26 }, w = 96, h = 56, d = 46 } = o, X = w / 2, Z = d / 2;
  start(k, name, o);
  k.clay(`${name}.board`, { parent: name, res: 1 }, (c) => {
    crate(c, 0, h - 5, 0, w, 5, d, { ...S, dark: S.dark }, 0.9); crate(c, 0, h - 6.4, 0, w - 3, 1.4, d - 3, { ...S, base: S.dark }); crate(c, 0, h - 15, 0, w - 7, 8.6, d - 7, S);
    // Carved panels: a dark field and in it a curl, a leaf or a little sun by turns.
    const face = (n: number, half: number, z: number) => { for (let i = 0; i < n; i++) { const a = -half + 1.6 + (i * (half * 2 - 1.6)) / n, b = a + (half * 2 - 1.6) / n - 1.6, m = (a + b) / 2; quad(c, a, h - 13.6, b, h - 7.8, z, S.line); const u = Math.min(2.2, (b - a) * 0.2); if (i % 3 === 0) ribbon(c, [[m - u * 2, h - 11.8], [m - u, h - 9.4], [m, h - 11], [m + u, h - 12.4], [m + u * 2, h - 9.8]], 0.9, z + 0.1, S.top); else if (i % 3 === 1) for (const s of [-1, 1]) { kite(c, [m, h - 12.8, z + 0.1], [m + s * u, h - 10.8, z + 0.1], [m, h - 10.4, z + 0.1], [m + s * u * 1.7, h - 8.6, z + 0.1], S.top); } else for (let q = 0; q < 5; q++) { const e = (q / 4) * Math.PI; ribbon(c, [[m + Math.cos(e) * 0.8, h - 12.6 + Math.sin(e) * 0.8], [m + Math.cos(e) * u * 1.5, h - 12.6 + Math.sin(e) * 4]], 0.8, z + 0.1, S.top); } } };
    face(6, X - 3.5, Z - 3.3); for (const s of [-1, 1]) c.at([0, 0, 0], [0, s * 90, 0], () => face(3, Z - 3.5, X - 3.3));
  });
  k.clay(`${name}.legs`, { parent: name, res: 1 }, (c) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (X - 9), z = sz * (Z - 9); crate(c, x, h - 19, z, 11, 4, 11, S, 0.7); crate(c, x, h - 22, z, 9, 3, 9, { ...S, base: S.line }); crate(c, x, 5, z, 7, h - 27, 7, S); crate(c, x, 0, z, 10, 5, 10, S, 0.7); } });
  k.pivot(`${name}.top`, { parent: name, at: [0, h, 0] });
  return name;
}

// ================================================================= the camp
const CREAM = 0xf0e2ba, BLUE = 0x4f8fb4, NAVY = 0x33466e, RED = 0xb8322e, GREEN = 0x7fae52;
export function tent(k: Kit, name: string, o: NodeOpts & { kind?: 'chevron' | 'pavilion' | 'striped'; colors?: readonly number[]; flag?: number } = {}): string {
  const { kind = 'chevron', flag = RED } = o, N = 12, col = o.colors ?? (kind === 'chevron' ? [RED, 0xf2ece0, BLUE] : kind === 'pavilion' ? [0xc9bdb8, 0xb3a5a8] : [RED, CREAM]);
  start(k, name, o);
  const P = (i: number, r: number, y: number): V3 => { const a = ((i + 0.5) / N) * 6.28319; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  // A ring of panels between two heights; gap 1 leaves out the last one, which is the front.
  const band = (c: Clay, y0: number, r0: number, y1: number, r1: number, f: (i: number) => number, gap = 0) => { for (let i = 0; i < N - gap; i++) kite(c, P(i, r0, y0), P(i + 1, r0, y0), P(i, r1, y1), P(i + 1, r1, y1), f(i)); };
  const scallop = (c: Clay, y: number, r: number, h: number, f: (i: number) => number, m = 2) => { for (let i = 0; i < N; i++) for (let q = 0; q < m; q++) { const L = (t: number, yy: number, rr: number): V3 => { const A = P(i, rr, yy), B = P(i + 1, rr, yy); return [A[0] + (B[0] - A[0]) * t, yy, A[2] + (B[2] - A[2]) * t]; }; kite(c, L(q / m, y, r), L((q + 1) / m, y, r), L((q + 0.22) / m, y - h, r + 0.6), L((q + 0.78) / m, y - h, r + 0.6), f(i * m + q)); } };
  /** The opening in the front panel: darkness, and the cloth of its two sides turned back. */
  const door = (c: Clay, r: number, y1: number, r1: number, w: number, lining: number, outer: number) => { const z = r * Math.cos(Math.PI / N), z1 = r1 * Math.cos(Math.PI / N), hw = r * Math.sin(Math.PI / N), h1 = r1 * Math.sin(Math.PI / N);
    kite(c, [-hw, 0, z - 3], [hw, 0, z - 3], [-h1, y1, z1 - 3], [h1, y1, z1 - 3], INK);
    for (const s of [-1, 1]) { kite(c, [s * w, 0, z + 0.3], [s * hw, 0, z], [0, y1, z1 + 0.3], [s * h1, y1, z1], outer); kite(c, [s * w, 0, z + 0.4], [s * w * 1.05, 0, z + 5], [0, y1, z1 + 0.4], [s * w * 0.6, y1 * 0.45, z1 + 3], lining); } };
  k.clay(`${name}.walls`, { parent: name, res: 1 }, (c) => {
    if (kind === 'chevron') {
      // One steep cone with zigzag bands, the valance high up under the cap.
      const R = 32, H = 92, r = (y: number) => R * (1 - y / H) ** 0.92, rows = 7;
      for (let j = 0; j < rows; j++) for (let i = 0; i < N * 2; i++) if (Math.floor(i / 2) !== N - 1) { const y = (t: number) => (j + t) * 9.2, z = (q: number) => (q % 2 ? 0.62 : 0), at = (q: number, yy: number): V3 => { const a = ((q / 2 + 0.5) / N) * 6.28319, Y = Math.max(0, yy); return [Math.sin(a) * r(Y), Y, Math.cos(a) * r(Y)]; }; kite(c, at(i, y(z(i) - 0.62)), at(i + 1, y(z(i + 1) - 0.62)), at(i, Math.min(64, y(z(i) + 0.38))), at(i + 1, Math.min(64, y(z(i + 1) + 0.38))), col[j % 3]); }
      band(c, 60, r(60) + 0.8, H - 3, 0.6, (i) => (i % 2 ? CREAM : 0xc9bdb8)); door(c, r(0), 60, r(60), 5.4, col[2], col[1]);
    } else if (kind === 'pavilion') {
      band(c, 0, 48, 30, 45, () => GREEN, 1); band(c, 30, 45.4, 58, 43, (i) => (i % 2 ? BLUE : mix(BLUE, NAVY, 0.4))); door(c, 48, 30, 45, 8, RED, GREEN);
      for (let i = 0; i < N; i++) if (i !== N - 1) { const A = P(i, 47.2, 15), B = P(i + 1, 47.2, 15), m: V3 = [(A[0] + B[0]) / 2, 15, (A[2] + B[2]) / 2], a = ((i + 1) / N) * 6.28319, ex: P2 = [Math.cos(a), -Math.sin(a)]; for (let q = 0; q < 4; q++) { const V = (t: number): V3 => [m[0] * 1.012 + ex[0] * Math.sin(t) * 5.4, 15 + Math.cos(t) * 5.4, m[2] * 1.012 + ex[1] * Math.sin(t) * 5.4], t0 = (q * Math.PI) / 2; kite(c, [m[0] * 1.012, 15, m[2] * 1.012], V(t0), V(t0 + Math.PI / 2), V(t0 + Math.PI / 4), RED); } }
      // Waves round the blue band.
      for (const y of [38, 46]) for (let i = 0; i < N * 4; i++) { const y0 = y + (i % 2 ? 1.6 : -1.6), y1 = y + (i % 2 ? -1.6 : 1.6), L = (q: number, yy: number): V3 => { const e = q / 4, i0 = Math.floor(e), f = e - i0, r = 45.9 - (yy - 30) * 0.086, A = P(i0, r, yy), B = P(i0 + 1, r, yy); return [A[0] + (B[0] - A[0]) * f, yy, A[2] + (B[2] - A[2]) * f]; }; kite(c, L(i, y0), L(i + 1, y1), L(i, y0 + 1.5), L(i + 1, y1 + 1.5), CREAM); }
    } else { band(c, 0, 34, 40, 31, (i) => col[i % 2], 1); door(c, 34, 40, 31, 7, col[1], col[0]); }
  });
  k.clay(`${name}.roof`, { parent: name, res: 1 }, (c) => {
    if (kind === 'chevron') { scallop(c, 63, 10.4, 5.4, () => BLUE, 1); band(c, 62.6, 10.5, 65, 10, () => BLUE); }
    else if (kind === 'pavilion') { scallop(c, 31.6, 47, 4.6, () => RED, 2); band(c, 31.2, 47, 33.4, 46.2, () => 0x8c2430); scallop(c, 59, 45.6, 6, (i) => (i % 2 ? CREAM : 0xe0cf9c), 2); band(c, 58.6, 45.8, 62, 44.6, () => CREAM); band(c, 61.8, 45, 78, 14, (i) => col[i % 2]); band(c, 78, 14, 86, 0.6, (i) => col[i % 2]); }
    else { scallop(c, 41, 33.6, 5, (i) => col[(i + 1) % 2], 1); band(c, 40.6, 33.8, 62, 11, (i) => col[i % 2]); band(c, 62, 11, 76, 0.6, (i) => col[i % 2]); }
  });
  const tip = kind === 'chevron' ? 88 : kind === 'pavilion' ? 85 : 75;
  k.clay(`${name}.pole`, { parent: name, res: 1 }, (c) => { crate(c, 0, tip, 0, 0.9, 22, 0.9, { base: INK, top: INK, line: INK, dark: INK }); turned(c, [[tip + 1, 0.4], [tip + 2.6, 1.8], [tip + 4.4, 0.4]], 6, STONE.gold.base); });
  k.clay(`${name}.flag`, { parent: name, at: [0, tip + 21, 0], res: 1 }, (c) => { const f = (u: number, v: number): V3 => [0.5 + u * 17, -v * (8 - u * 2) - u * 1.5 - 1.2 * Math.sin(u * 5), 2.2 * Math.sin(u * 5.5)]; cloth(c, f, 4, 3, (_i, j) => (kind === 'chevron' ? [INK, 0xf6f0e8, flag][j] : flag)); });
  return name;
}
export function waveFlag(r: Rig, name: string, t: number, beats = 3, phase = 0): void { r.turn(`${name}.flag`, 5 * wave(t, beats, phase + 0.2), 14 * wave(t, beats, phase), 4 * wave(t, beats, phase + 0.5)); }

export function trellis(k: Kit, name: string, o: NodeOpts & { wood?: Stone; w?: number; h?: number; cols?: number; rows?: number; arch?: number } = {}): string {
  const { wood: S = { base: 0xb07a48, top: 0xd8a468, line: 0x6e4630, dark: 0x4a2e2a }, w = 70, h = 70, cols = 5, rows = 5, arch = 0 } = o, X = w / 2, top = (x: number) => h + arch * Math.sqrt(Math.max(0, 1 - (x / X) ** 2));
  start(k, name, o);
  k.clay(`${name}.laths`, { parent: name, res: 1 }, (c) => {
    for (const s of [-1, 1]) crate(c, s * X, 0, 0, 3.4, h + 4, 3.4, S);
    for (let i = 1; i < cols; i++) { const x = -X + (w * i) / cols; crate(c, x, 0, -0.8, 1.5, top(x), 1.2, S); }
    for (let j = 0; j < rows; j++) { const y = 6 + ((h - 7) * j) / (rows - 1); if (j < rows - 1 || !arch) crate(c, 0, y, 0.7, w, 1.6, 1.4, { ...S, base: mix(S.base, S.top, 0.4) }); }
    if (arch) ribbon(c, Array.from({ length: 13 }, (_, i): P2 => { const a = Math.PI * (1 - i / 12); return [Math.cos(a) * X, h + Math.sin(a) * arch]; }), 2, 1.4, S.top);
  });
  return name;
}

export function plinth(k: Kit, name: string, o: NodeOpts & { kind?: 'shield' | 'ring'; stone?: Stone; w?: number; h?: number } = {}): string {
  const { kind = 'shield', stone: S = kind === 'ring' ? STONE.black : STONE.grey, w = kind === 'ring' ? 56 : 40, h = kind === 'ring' ? 44 : 46 } = o;
  start(k, name, o);
  k.clay(`${name}.block`, { parent: name, res: 1 }, (c) => {
    if (kind === 'ring') { crate(c, 0, 0, 0, w * 0.82, h - 7, w * 0.62, S); crate(c, 0, h - 9, 0, w * 0.9, 2.4, w * 0.7, { ...S, base: S.top }); crate(c, 0, h - 6.6, 0, w, 6.6, w * 0.8, S, 0.8); hatch(c, -w * 0.38, w * 0.38, h - 9.4, w * 0.31 + 0.2, 2.6, 12, S.top, 6); return; }
    crate(c, 0, 0, 0, w, 5, w, S, 0.8); crate(c, 0, 5, 0, w - 5, h - 13, w - 5, S); crate(c, 0, h - 8, 0, w - 2, 2.6, w - 2, { ...S, base: S.line }); crate(c, 0, h - 5.4, 0, w + 3, 5.4, w + 3, S, 0.8); hatch(c, -w / 2 + 3, w / 2 - 3, h - 8.4, w / 2 - 2.3, 2, 6, S.line, 2);
    // Shield with the saltire.
    const z = w / 2 - 2.2, rim: P2[] = [[-10, 32], [10, 32], [10, 20], [7, 13.4], [0, 9], [-7, 13.4], [-10, 20], [-10, 32]], shift = (h - 46) / 2, at = (p: P2, g: number): V3 => [p[0] * g, 21 + shift + (p[1] - 21) * g, z + (1 - g)];
    for (const [g, col] of [[1, INK], [0.86, S.line]] as const) for (let i = 0; i < 7; i++) kite(c, at([0, 21], g), at(rim[i], g), at(rim[i + 1], g), at(rim[i + 1], g), col);
    ribbon(c, [[-7, 29 + shift], [6.6, 13.4 + shift]], 3.6, z + 0.5, S.top); ribbon(c, [[7, 29 + shift], [-6.6, 13.4 + shift]], 3.6, z + 0.6, S.top);
  });
  if (kind === 'ring') k.clay(`${name}.ring`, { parent: name, at: [0, h - 14, w * 0.31 + 1.4], res: 1 }, (c) => { ribbon(c, arc(0, -5, 5.4, 5.4, 0, 360, 14), 1.9, 0, 0x9aa0ac); crate(c, 0, -1.6, -0.6, 2.4, 3.2, 2, { ...S, base: 0x9aa0ac, top: 0xd0d4da }); });
  return name;
}

// ================================================================= studios
const room = (sky: number, land: number, build: (k: Kit) => void, tick?: (r: Rig, t: number) => void) => defineScene({ loop: 6, build(k) {
  k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.4)], [0.05, mix(sky, 0xffffff, 0.2)], [0.5, sky]] });
  k.light({ dir: [-0.6, 0.66, 0.46], tones: 'day', ink: 0.55, area: { r: 260, at: [0, 50, 0] } });
  k.land({ rect: [-500, -400, 500, 500], color: land });
  build(k);
}, tick: tick && ((r, t) => tick(r, t)), audio: { layers: [] } });
export const stones = room(0x9fcfe0, 0x7fb0c4, (k) => { coffin(k, 'a', { at: [-130, 0, 20], lid: 'beside', rot: [0, -8, 0] }); coffin(k, 'b', { at: [-34, 0, 20], lid: 'askew' }); tomb(k, 't', { at: [84, 0, 10] }); });
export const wood = room(0xd8cfd0, 0xdcc87c, (k) => { workbench(k, 'w', { at: [-104, 0, 0] }); plankPost(k, 'p', { at: [-46, 0, -20], h: 120 }); table(k, 't', { at: [24, 0, 0] }); trellis(k, 'l', { at: [122, 0, 0], arch: 20, h: 60 }); });
export const camp = room(0xf2dc54, 0xdcc070, (k) => { tent(k, 'a', { at: [-90, 0, 0] }); tent(k, 'b', { kind: 'pavilion', at: [6, 0, 0], flag: INK }); tent(k, 'c', { kind: 'striped', at: [100, 0, 0] }); }, (r, t) => { for (const [i, n] of ['a', 'b', 'c'].entries()) waveFlag(r, n, t, 2, i * 0.3); });
export const blocks = room(0x9fcfe0, 0xd8c07a, (k) => { plinth(k, 'a', { at: [-40, 0, 0] }); plinth(k, 'b', { kind: 'ring', at: [40, 0, 0] }); });
export const studio = stones;
