import { lerp, type Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K, type Brush, type Mesher } from '../../paint/mesher';
import { FALL, footOf, type Ground } from './touge-ground';
import { LEAF } from '../../paint/surfaces/nature-atlas';

/** Second pigment of a card (see surfaces/nature.ts). */
export const BARK = 0, PLUME = 0.25, HYDRANGEA = 0.5, SUN = 0.75, FOAM = 1;
/** Middle tones of leaves, linear. Night blues are added by the light, so these stay a little warm. */
export const GREEN = {
  sugi: [0.055, 0.125, 0.115] as Rgb, broad: [0.075, 0.17, 0.1] as Rgb, camphor: [0.1, 0.2, 0.1] as Rgb, bamboo: [0.13, 0.24, 0.11] as Rgb, fern: [0.09, 0.22, 0.1] as Rgb,
  grass: [0.13, 0.2, 0.1] as Rgb, pine: [0.05, 0.12, 0.09] as Rgb, shrub: [0.07, 0.15, 0.09] as Rgb, maple: [0.34, 0.075, 0.045] as Rgb, gold: [0.36, 0.2, 0.05] as Rgb,
};
export const tone = (c: Rgb, r: Rng, by = 0.16): Rgb => { const k = 1 + (r.next() - 0.5) * 2 * by, w = (r.next() - 0.5) * by; return [c[0] * k * (1 + w), c[1] * k, c[2] * k * (1 - w)]; };

/** Where the thing being built stands: its road space, and the world height of its foot, so every part knows how high above the road it is. */
const foot = { h: 0, y: 0, road: [0, 99, 0] as [number, number, number] };
export function root(s: number, d: number, h: number, y: number): void { foot.road[0] = s; foot.road[1] = d; foot.h = h; foot.y = y; }
/** Road space for something at world height y above the current foot. The same array every time: use it at once. */
export const above = (y: number): [number, number, number] => { foot.road[2] = foot.h + y - foot.y; return foot.road; };

const brush: Brush = { color: [0, 0, 0], kind: K.CARD, glow: 0, seed: 0, sway: 0, cell: 0 };
/** One leaf-atlas picture standing in the world: middle at x, y, z; hw, hh half its size; n the way its mass faces. */
export function card(m: Mesher, x: number, y: number, z: number, hw: number, hh: number, cell: number, color: Rgb, seed: number, nx = 0, ny = 1, nz = 0, sway = 0, second = BARK): void {
  brush.color = color; brush.cell = cell; brush.seed = seed; brush.sway = sway; brush.glow = second; m.use(brush); const q = above(y);
  m.vert(x, y, z, nx, ny, nz, -hw, -hh, q); m.vert(x, y, z, nx, ny, nz, hw, -hh, q); m.vert(x, y, z, nx, ny, nz, hw, hh, q);
  m.vert(x, y, z, nx, ny, nz, -hw, -hh, q); m.vert(x, y, z, nx, ny, nz, hw, hh, q); m.vert(x, y, z, nx, ny, nz, -hw, hh, q);
}
/** A card whose foot is on the ground at y. */
export const stand = (m: Mesher, x: number, y: number, z: number, hw: number, hh: number, cell: number, color: Rgb, seed: number, sway = 0, second = BARK): void => card(m, x, y + hh * 0.97, z, hw, hh, cell, color, seed, 0, 1, 0, sway, second);

/** A point of a limb: x, y, z, radius, and how far roots stand out of it there, as a part of the radius. */
export type Joint = number[];
/** The rings of the limb being built, one after another: a place and an outward normal per corner. */
let rings = new Float64Array(16 * 14 * 6);
const way = (pts: readonly Joint[], i: number, out: number[]): number[] => { const a = pts[i]!, b = pts[i + 1]!, x = b[0]! - a[0]!, y = b[1]! - a[1]!, z = b[2]! - a[2]!, l = Math.hypot(x, y, z); if (l > 1e-5) { out[0] = x / l; out[1] = y / l; out[2] = z / l; } return out; };
/**
 * A round limb through points. Each ring lies halfway between the two pieces it joins and is turned no further than they are, so a bend has no notch in it
 * and no flat side that jumps round. uv = (metres round, metres along from v0).
 */
export function limb(m: Mesher, pts: readonly Joint[], sides = 5, v0 = 0): void {
  const n = pts.length, C = sides + 1, was = [0, 1, 0], next = [0, 1, 0]; if (n * C * 6 > rings.length) rings = new Float64Array(n * C * 6);
  for (let i = n - 2; i >= 0; i--) way(pts, i, was); // ends on the first piece with any length to it
  next[0] = was[0]!; next[1] = was[1]!; next[2] = was[2]!;
  let ux = Math.abs(was[1]!) > 0.75 ? 1 : -was[2]!, uy = 0, uz = Math.abs(was[1]!) > 0.75 ? 0 : was[0]!;
  for (let i = 0; i < n; i++) {
    if (i < n - 1) way(pts, i, next);
    let tx = was[0]! + next[0]!, ty = was[1]! + next[1]!, tz = was[2]! + next[2]!; const tl = Math.hypot(tx, ty, tz); if (tl < 1e-3) { tx = next[0]!; ty = next[1]!; tz = next[2]!; } else { tx /= tl; ty /= tl; tz /= tl; }
    was[0] = next[0]!; was[1] = next[1]!; was[2] = next[2]!;
    const on = ux * tx + uy * ty + uz * tz; ux -= on * tx; uy -= on * ty; uz -= on * tz; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, p = pts[i]!, toe = p[4] ?? 0;
    for (let k = 0; k <= sides; k++) {
      const t = ((k % sides) / sides) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), nx = ux * c + wx * s, ny = uy * c + wy * s, nz = uz * c + wz * s, r = p[3]! * (1 + (k % sides % 2 ? 0 : toe)), o = (i * C + k) * 6;
      rings[o] = p[0]! + nx * r; rings[o + 1] = p[1]! + ny * r; rings[o + 2] = p[2]! + nz * r; rings[o + 3] = nx; rings[o + 4] = ny; rings[o + 5] = nz;
    }
  }
  const circ = Math.PI * 2 * pts[0]![3]!; let v = v0; // one width for the whole limb, so the paint runs on across its joints
  const put = (i: number, k: number, w: number): void => { const o = (i * C + k) * 6, R = rings; m.vert(R[o]!, R[o + 1]!, R[o + 2]!, R[o + 3]!, R[o + 4]!, R[o + 5]!, (k / sides) * circ, w, above(pts[i]![1]!)); };
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i]!, b = pts[i + 1]!, e = v + Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!);
    for (let k = 0; k < sides; k++) { put(i, k + 1, v); put(i, k, v); put(i + 1, k, e); put(i, k + 1, v); put(i + 1, k, e); put(i + 1, k + 1, e); }
    v = e;
  }
}
/** How high up a trunk the shade of its own crown begins, as BARK's glow takes it (surfaces/nature.ts). */
const shade = (metres: number): number => Math.min(1, metres / 20);

/** Cedar: a straight bare trunk on spreading roots, then heavy hanging masses that narrow to a soft point. `old`: one of the giants, its trunk as thick as a door is high. */
export function sugi(m: Mesher, r: Rng, x: number, y: number, z: number, h: number, near: boolean, floor?: (x: number, z: number, size: number, y?: number) => number, old = false): void {
  const seed = r.next(), c = tone(GREEN.sugi, r);
  if (!near) { card(m, x, y + h * 0.5 - 0.5, z, h * 0.25, h * 0.5, r.pick(LEAF.SUGI), c, seed, 0, 1, 0, 0.12); return; }
  const rad = (old ? 0.018 : 0.012) * h + r.range(0, 0.1), lx = r.range(-0.4, 0.4), lz = r.range(-0.4, 0.4), bare = h * r.range(0.3, 0.44);
  m.use({ color: [0.145, 0.105, 0.105], kind: K.BARK, seed, glow: shade(bare + 0.4) });
  const up = bare + (h - bare) * 0.22; limb(m, [...(old ? [[x, y - 0.9, z, rad * 1.9, 0.5], [x, y + 0.1, z, rad * 1.45, 0.3]] : [[x, y - 0.5, z, rad * 1.8, 0.4]]), [x + lx * 0.05, y + 1.3, z + lz * 0.05, rad], [x + lx * 0.7, y + up, z + lz * 0.7, rad * 0.58]], old ? 8 : 5);
  const n = 11, turn = r.next() * 6.3;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = turn + i * 2.4, w = h * 0.12 * Math.pow(1 - t, 0.62) + 0.5, R = w * (i === n - 1 || i === 0 ? 0 : 0.62), nx = Math.cos(a), nz = Math.sin(a), size = (w * 0.86 + 0.75) * r.range(0.9, 1.15);
    const cx = x + lx * 0.8 + nx * R, cz = z + lz * 0.8 + nz * R, cy = y + bare + (h - bare) * t * 0.96 + size * 0.25;
    const cell = r.pick(LEAF.CEDAR), top = floor ? Math.max(cy, floor(cx, cz, size, cy - size) + size) : cy; if (top < 1e8) card(m, cx, top, cz, size, size * 1.05, cell, c, seed, nx * 0.85, 0.15 + t * 0.7, nz * 0.85, 0.12);
  }
}

/** Camphor, oak, maple: a leaning trunk that forks, crowned with overlapping round masses. */
export function broad(m: Mesher, r: Rng, x: number, y: number, z: number, h: number, color: Rgb, o: { lean?: [number, number]; near?: boolean; cells?: readonly number[]; /** Lowest a leaf may hang at (x, z), in world height: keeps the road clear. Given how low it hangs now, Infinity means it's better left out than lifted that far. */ floor?: (x: number, z: number, size: number, y?: number) => number } = {}): void {
  const seed = r.next(), c = tone(color, r), [lx, lz] = o.lean ?? [r.range(-1, 1), r.range(-1, 1)];
  if (o.near === false) { stand(m, x, y - 0.4, z, h * 0.52, h * 0.52, r.pick(LEAF.TREE), c, seed, 0.15); return; }
  const fork = [x + lx * 0.35, y + h * 0.42, z + lz * 0.35], rad = 0.028 * h, top = [x + lx, y + h * 0.66, z + lz], cells = o.cells ?? LEAF.BROAD, wide = h * 0.4;
  m.use({ color: [0.15, 0.115, 0.125], kind: K.BARK, seed, glow: shade(h * 0.42 + 0.9) });
  // Out of the ground on its roots and straight up, and only then over to where it leans.
  limb(m, [[x - lx * 0.01, y - 0.5, z - lz * 0.01, rad * 1.95, 0.4], [x + lx * 0.04, y + h * 0.1, z + lz * 0.04, rad], [x + lx * 0.16, y + h * 0.27, z + lz * 0.16, rad * 0.84], [fork[0]!, fork[1]!, fork[2]!, rad * 0.78]], 6);
  const turn = r.next() * 6.3;
  for (let i = 0; i < 3; i++) {
    // Boughs bend up out of the fork and end inside the leaves.
    const a = turn + i * 2.1, ex = top[0]! + Math.cos(a) * wide * 0.5, ez = top[2]! + Math.sin(a) * wide * 0.5, e0 = top[1]! + r.range(-0.2, 1), ey = Math.max(e0, o.floor ? o.floor(ex, ez, 1, e0 - 1.6) + 1.6 : -1e9), mx = lerp(fork[0]!, ex, 0.42) + r.range(-0.3, 0.3), mz = lerp(fork[2]!, ez, 0.42) + r.range(-0.3, 0.3);
    if (ey > 1e8) continue;
    m.use({ color: [0.075, 0.06, 0.08], kind: K.BARK, seed }); limb(m, [[fork[0]!, fork[1]! - rad * 0.9, fork[2]!, rad * 0.56], [mx, lerp(fork[1]!, ey, 0.62), mz, rad * 0.4], [ex, ey, ez, rad * 0.14]], 3, 3);
    const size = h * 0.15, a_ = Math.max(ey + size * 0.2, o.floor ? o.floor(ex, ez, size, ey - size * 0.7) + size * 0.94 : -1e9); if (a_ < 1e8) card(m, ex, a_, ez, size, size * 0.94, cells[i % cells.length]!, c, seed, Math.cos(a) * 0.6, 0.3, Math.sin(a) * 0.6, 0.16);
  }
  // Leaves gather where the boughs part, or the trunk would end in mid-air.
  for (const k of [0, 1]) { const size = h * 0.17, a = turn + k * 3.1, cx = fork[0]! + Math.cos(a) * size * 0.35, cz = fork[2]! + Math.sin(a) * size * 0.35, y0 = fork[1]! + size * (0.35 + k * 0.5); const cell = r.pick(cells), up = o.floor ? Math.max(y0, o.floor(cx, cz, size, y0 - size) + size) : y0; if (up < 1e8) card(m, cx, up, cz, size, size * 0.9, cell, c, seed, Math.cos(a) * 0.5, 0.1, Math.sin(a) * 0.5, 0.12); }
  const n = Math.round(11 + h * 0.35);
  for (let i = 0; i < n; i++) {
    // Spread evenly over a squashed ball; the underside stays thin so boughs show.
    const v = 1 - (1.62 * (i + 0.5)) / n, q = Math.sqrt(1 - v * v), a = turn + i * 2.399, nx = Math.cos(a) * q, nz = Math.sin(a) * q, size = h * r.range(0.13, 0.19);
    const px = top[0]! + nx * wide * 0.86, py = top[1]! + v * h * 0.24, pz = top[2]! + nz * wide * 0.86;
    const cell = r.pick(cells), up = o.floor ? Math.max(py, o.floor(px, pz, size, py - size * 0.94) + size * 0.94) : py; if (up < 1e8) card(m, px, up, pz, size, size * 0.94, cell, c, seed, nx * 0.8, 0.25 + v * 0.7, nz * 0.8, 0.18);
  }
}

/** How thick pine foliage lies, by what it's for. */
const PAD = 0.46;
/** Coast pine: a trunk the wind has bent, in one long curve, and flat dark pads of needles each on a bough that leaves the trunk where the trunk is. `foot`: with grass and scrub round it, and low boughs; without, it's fit to stand close to the road. */
export function pine(m: Mesher, r: Rng, x: number, y: number, z: number, h: number, far: boolean, lean: [number, number] = [r.range(-1.6, 1.6), r.range(-1.6, 1.6)], foot = true, stout = 1): void {
  const seed = r.next(), c = tone(GREEN.pine, r); if (far) { stand(m, x, y - 0.3, z, h * 0.5, h * 0.5, r.pick(LEAF.PINE), c, seed, 0.1); return; }
  const k = r.range(0.25, 0.5) * r.sign(), rad = 0.0225 * h * stout, turn = seed * 6, len = Math.hypot(lean[0], lean[1]) || 1, ox = lean[1] / len, oz = -lean[0] / len;
  // Where the middle of the trunk is, t of the way up, and how thick it is there: it leans, more as it goes, with one slow bend across the lean and back.
  const bow = (t: number): number => k * h * 0.11 * Math.sin(t * Math.PI * 1.55) * Math.min(1, t * 2.5), at = (t: number): Joint => [x + lean[0] * t ** 1.25 + ox * bow(t), y + h * 0.94 * t, z + lean[1] * t ** 1.25 + oz * bow(t), rad * (1 - 0.8 * t ** 1.15)];
  const bark: Brush = { color: [0.15, 0.1, 0.095], kind: K.BARK, seed, glow: shade(h * 1.25) };
  m.use(bark); limb(m, [[x - lean[0] * 0.03, y - 1.2, z - lean[1] * 0.03, rad * 1.8, 0.45], [x, y + 0.1, z, rad * 1.42, 0.3], at(0.1), at(0.33), at(0.6), at(1)], stout > 1.2 ? 8 : foot ? 5 : 6);
  // Grass and scrub about the foot, so it grows out of the slope instead of standing on it.
  if (foot) for (let i = 0; i < 3; i++) { const a = turn + i * 2.1, w = rad * r.range(3, 4.6); stand(m, x + Math.cos(a) * rad * 2, y - 0.3, z + Math.sin(a) * rad * 2, w, w * 0.8, r.pick(i ? LEAF.TUFT : LEAF.SHRUB), tone(i ? GREEN.grass : GREEN.shrub, r), r.next(), 0.15); }
  const low = foot ? 0.4 : Math.min(0.8, Math.max(0.42, 7.6 / h)); // no bough low enough to hang over a lane
  for (let i = 0; i < 6; i++) {
    const t = lerp(low, 0.97, i / 5), q = at(t), a = turn + i * 2.5, reach = i === 5 ? 0 : h * 0.25 * (1.22 - t), px = q[0]! + Math.cos(a) * reach, pz = q[2]! + Math.sin(a) * reach, py = q[1]! + reach * 0.22, size = h * r.range(0.17, 0.23) * (1.28 - t * 0.5);
    if (reach) { const s = at(t - 0.07), mid = 0.5; m.use(bark); limb(m, [[s[0]!, s[1]!, s[2]!, s[3]! * 0.5], ...(i < 2 ? [[lerp(s[0]!, px, mid), lerp(s[1]!, py, 0.66), lerp(s[2]!, pz, mid), s[3]! * 0.36]] : []), [px, py, pz, s[3]! * 0.14]], 3, h * t); }
    for (let j = 0; j < 2; j++) { const w = size * (1 - j * 0.28), back = j ? 0.3 : 0; card(m, lerp(px, q[0]!, back) + r.range(-0.3, 0.3) * size * j, py + size * (0.02 + j * 0.27), lerp(pz, q[2]!, back) + r.range(-0.3, 0.3) * size * j, w, w * PAD, r.pick(LEAF.PAD), c, seed, Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3, 0.08); }
  }
}

/** Woods on the fall at the back of the land (Ground.fall), from its last column at `edge` down to the water, thinning out on the way: only the next road along ever sees them. */
export function* beyond(m: Mesher, g: Ground, r: Rng, from: number, to: number, side: -1 | 1, edge: number, color: Rgb): Generator<void, void> {
  const p = [0, 0, 0]; let n = 0;
  for (let s = from + r.next() * 7; s < to; s += r.range(4, 9)) {
    const t = r.next() ** 1.5, k = r.range(10, 16) * (1 - 0.35 * t), cell = r.pick(LEAF.FOREST), c = tone(color, r), seed = r.next(); if (g.limit(s, side) < edge + 40) continue; if (++n % 12 === 0) yield;
    const o = g.fall(s, side, edge, FALL, footOf(g.leg), t, p), f = g.leg.at(s); root(s, side * (f.half + o), p[1]! - f.y, p[1]!); stand(m, p[0]!, p[1]! - 5, p[2]!, k, k, cell, c, seed);
  }
}

/** Between two branches of a fork the trees close in on the shoulder, so the other road's world sinks behind them. */
export function* thicket(m: Mesher, g: Ground, r: Rng, from: number, to: number, side: -1 | 1, color: Rgb, spot: (s: number, side: -1 | 1, out: number, room?: number) => number | null, p: number[]): Generator<void, void> {
  let n = 0;
  for (const [lane, gap, tall] of [[0.6, 4.2, 0.85], [0.85, 3.6, 1.1], [1.15, 4.2, 1.2]] as const) for (let s = Math.max(from, 78) + r.next() * gap; s < Math.min(to, 500); s += gap * r.range(0.7, 1.3)) {
    if (++n % 30 === 0) yield; const c = g.crest(s, side); if (c < 3.4) continue;
    const h = Math.min(21, 6 + c * 0.75) * tall * r.range(0.8, 1.15), out = c * lane + r.range(-0.12, 0.12) * c, w = h * 0.25; if (out < w + 0.6 || spot(s, side, out, 1) === null) continue;
    if (r.chance(0.7)) card(m, p[0]!, p[1]! + h * 0.5 - 0.8, p[2]!, w, h * 0.5, r.pick(LEAF.SUGI), tone(color, r), r.next(), 0, 1, 0, 0.12); else stand(m, p[0]!, p[1]! - 0.6, p[2]!, h * 0.4, h * 0.4, r.pick(LEAF.TREE), tone(GREEN.broad, r), r.next(), 0.15);
    const k = r.range(1, 1.7); if (spot(s + gap * 0.4, side, Math.max(k * 1.5, out * 0.6), 1) !== null) stand(m, p[0]!, p[1]! - 0.3, p[2]!, 1.5 * k, k, r.pick(LEAF.SHRUB), tone(GREEN.shrub, r), r.next(), 0.1);
  }
}
