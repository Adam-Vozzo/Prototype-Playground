/**
 * PLANTS, cut from flat paper leaves: big readable shapes in three greens over a dark mass. All stand on y = 0, face +z, stir by
 * themselves (`wind`, 0 = still) and take `at rot scale parent group`, `seed`, `h`, `w`, `greens`.
 *
 *   roundTree(k, 'a', { h, w, trunk, fruit, open, far })   clipped round tree; `fruit: [5, 0xe2622e, 5.5]` major-06; `open` the bird's
 *                                              tree of major-17; `far` a clean outline under 700 triangles
 *   cypress(k, 'c', { kind, far })             'cypress' slim flame · 'fir' dark tiers of boughs (major-03) · 'pine' flat clouds on a stem (swords court)
 *   shadeTree(k, 't', { h, w, r })             cups-04: broad scored trunk; `h` = where its hanging leaves end below, `w` = breadth of the crown
 *   bareTree(k, 'b', { forks, lean })          winter · palm(k, 'p', { n, lean, dates })
 *   flameTree(k, 'f') + burnTree(r, 'f', t)    twelve flames for leaves (major-06)
 *
 *   flower(k, 'f', { kind, r, h, face })       rose lily star daisy poppy sunflower on a stem; `far` for few triangles; turn `f.head` or call `nod`
 *   bloom(c, spot, kind, r, { color })         the same drawn inside a part of your own; also grapes, pomegranate, orange
 *   bush(k, 'b', { form, shape, leaf, deck, trellis })   leaves in a mass: rose bush, bed of roses and lilies (major-01), vine on poles
 *                                              (`shape: 'vine', deck: [['grapes', 6]]`). deck: [kind, how many | [x, y], size, colour]
 *   garland(k, 'g', points, { r, leaf, thin, part, ties, deck, loose })   leaves along a line: festoon (wands-04), arbour (major-01),
 *                                              wreath (major-21: closed line, `part: 0.5, ties: [0, 0.5], loose: 0.15`), `thin` shoot or ivy
 *   bow(k, 'b', { w, h })                      ribbon tied in a bow, tails hanging
 *   wheat(k, 'w', { w, d, h, rows })           ripe corn, the wind running through it; `far` for the rest of a wide field · meadow(k, 'm', { rect, ground, n, blades }) small flowers and grass
 *   waterLily(k, 'l', { n, flowers, r })       pads and blooms afloat on y = 0
 *
 *   sway(r, 'a', t, { amp, cycles })           a whole plant bends · nod(r, 'f', t) a flower · bob(r, 'l', t, { flowers }) water lilies
 *   to draw your own: leaf(c, spot, SHAPE.x, length, colour, { edge, fold, droop }), stem, lump, tri; places: spot(origin, up, face),
 *   shift, spin, tip, swing, at. Colours: GREENS.leaf olive pine gold; BARK.
 *   studios: trees trees2 flowers masses fields wreath; asMajor1 3 6 17 19 21, asCups1 4, asPentacles9, asWands4 beside the scans
 */
import { curve, type Clay, type P2, type V3 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, held, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { burn } from './fire';
import { kite } from './places';

// ================================================================= drawing with cut paper
/** A place to grow something: origin, and three axes. A leaf grows along y and shows its face to z. */
export interface Spot { o: V3; x: V3; y: V3; z: V3 }
const RAD = Math.PI / 180;
const add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** At a point, growing toward `y`, facing `z` as well as it can. */
export const spot = (o: V3 = [0, 0, 0], y: V3 = [0, 1, 0], z: V3 = [0, 0, 1]): Spot => { const Y = unit(y), q = add(z, Y, -dot(z, Y)), Z = unit(Math.hypot(...q) < 1e-3 ? [Y[2], 0.01, -Y[0]] : q); return { o, x: cross(Y, Z), y: Y, z: Z }; };
export const at = (f: Spot, x: number, y: number, z = 0): V3 => add(add(add(f.o, f.x, x), f.y, y), f.z, z);
export const shift = (f: Spot, x: number, y: number, z = 0): Spot => ({ ...f, o: at(f, x, y, z) });
const turn2 = (a: V3, b: V3, deg: number): [V3, V3] => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [add([a[0] * c, a[1] * c, a[2] * c], b, s), add([b[0] * c, b[1] * c, b[2] * c], a, -s)]; };
/** Round its face (clockwise as we look at it); forward out of its face; sideways. */
export const spin = (f: Spot, deg: number): Spot => { const [y, x] = turn2(f.y, f.x, deg); return { ...f, x, y }; };
export const tip = (f: Spot, deg: number): Spot => { const [y, z] = turn2(f.y, f.z, deg); return { ...f, y, z }; };
export const swing = (f: Spot, deg: number): Spot => { const [z, x] = turn2(f.z, f.x, deg); return { ...f, x, z }; };

/** A flat three-cornered piece (a kite with two corners in one place has no face to light). */
export const tri = (c: Clay, A: V3, B: V3, C: V3, col: number): void => kite(c, A, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], C, B, col);
/** Right halves of leaves and petals, from the foot to the tip, one long. */
export const SHAPE = {
  kite: [[0, 0], [0.27, 0.42], [0, 1]],
  slim: [[0, 0], [0.13, 0.4], [0, 1]],
  leaf: [[0, 0], [0.26, 0.24], [0.27, 0.55], [0, 1]],
  round: [[0, 0], [0.36, 0.22], [0.42, 0.55], [0.2, 0.88], [0, 1]],
  heart: [[0, 0.08], [0.26, -0.08], [0.5, 0.1], [0.46, 0.45], [0.2, 0.78], [0, 1]],
  vine: [[0, 0.06], [0.24, -0.12], [0.5, 0], [0.36, 0.2], [0.62, 0.5], [0.3, 0.56], [0.22, 0.8], [0, 1.04]],
  petal: [[0, 0], [0.42, 0.55], [0.27, 0.97], [0, 0.94]],
  oak: [[0, 0], [0.26, 0.24], [0.2, 0.42], [0.32, 0.58], [0.14, 0.8], [0, 1]],
  lily: [[0, 0], [0.16, 0.3], [0.2, 0.62], [0, 1]],
} satisfies Record<string, readonly P2[]>;
export interface LeafOpts { /** Height of the fold along its middle; negative = a trough. */ fold?: number; /** How far the tip bends back. */ droop?: number; wide?: number; /** Colour of a dark line drawn all round it, and how broad. */ edge?: number; line?: number; /** Colour of a line down its middle. */ vein?: number }
/** A leaf or petal cut from paper, `s` long. The simplest (`kite`) is 4 triangles, 8 with an edge. */
export function leaf(c: Clay, f: Spot, shape: readonly P2[], s: number, col: number, o: LeafOpts = {}): void {
  const { fold = 0.22, droop = 0.15, wide = 1, edge, line = 0.8, vein } = o, n = shape.length;
  const draw = (e: number, dz: number, color: number) => {
    const g = 1 + (e * 2.2) / s, P = (i: number, side: number): V3 => { const [x, y] = shape[i], X = i && i < n - 1 ? x * wide * s * g + (x > 0.05 ? e * 0.35 : 0) : 0, Y = ((y - 0.5) * g + 0.5) * s; return at(f, side * X, Y, dz - fold * (X + (i ? 0 : 0)) - (droop * s * y * Math.abs(y))); };
    const rib = (i: number): V3 => { const y = clamp(shape[i][1]), Y = ((y - 0.5) * g + 0.5) * s; return at(f, 0, Y, dz - droop * s * y * y); };
    if (n === 3) { kite(c, P(0, 1), P(1, 1), P(1, -1), P(2, 1), color); return; }
    // The dark behind it needs no fold.
    if (e) { tri(c, rib(0), P(1, 1), P(1, -1), color); for (let i = 1; i < n - 2; i++) kite(c, P(i, -1), P(i, 1), P(i + 1, -1), P(i + 1, 1), color); tri(c, P(n - 2, -1), P(n - 2, 1), rib(n - 1), color); return; }
    for (const side of [1, -1]) for (let i = 0; i < n - 1; i++) if (!i) tri(c, rib(0), P(1, side), rib(1), color); else if (i === n - 2) tri(c, rib(i), P(i, side), rib(i + 1), color); else kite(c, rib(i), P(i, side), rib(i + 1), P(i + 1, side), color);
  };
  if (edge !== undefined) draw(line, -0.35, edge);
  draw(0, 0, col);
  if (vein !== undefined) kite(c, at(f, -line * 0.5, 0.02 * s, 0.3), at(f, line * 0.5, 0.02 * s, 0.3), at(f, -line * 0.3, s * 0.8, 0.3 - droop * s * 0.64), at(f, line * 0.3, s * 0.8, 0.3 - droop * s * 0.64), vein);
}
/** A stem, branch or trunk in flat planes through points: `r` radii along it, `n` sides, `marks` = colour of a few strokes in the bark. */
export function stem(c: Clay, pts: readonly V3[], r: readonly number[], col: number, o: { n?: number; steps?: number; marks?: number; seed?: number } = {}): void {
  const { n = 5, steps = 2, marks, seed = 1 } = o, N = (pts.length - 1) * steps, rad = (t: number) => { const u = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(u)); return r[i] + (r[i + 1] - r[i]) * (u - i); };
  let side: V3 = [0, 0, 1];
  const rings = Array.from({ length: N + 1 }, (_, j) => {
    const t = j / N, u = t * (pts.length - 1), p = curve(pts, u), q = curve(pts, Math.min(pts.length - 1, u + 0.05)), q0 = curve(pts, Math.max(0, u - 0.05)), f = spot(p, [q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]], side), R = rad(t); side = f.z;
    return Array.from({ length: n + 1 }, (_, i): V3 => { const a = ((i + 0.5) / n) * 6.28319; return add(add(p, f.x, Math.sin(a) * R), f.z, Math.cos(a) * R); });
  });
  for (let j = 0; j < N; j++) for (let i = 0; i < n; i++) kite(c, rings[j][i], rings[j][i + 1], rings[j + 1][i], rings[j + 1][i + 1], col);
  // Strokes: long thin splinters lying on the bark.
  if (marks !== undefined) for (let j = 0; j < N; j++) for (let i = 0; i < n; i++) {
    if (hash(i, j, seed) > 0.62) continue;
    const [A, B, C, D] = [rings[j][i], rings[j][i + 1], rings[j + 1][i], rings[j + 1][i + 1]], mid = (p: V3, q: V3, t: number): V3 => add([p[0] * (1 - t), p[1] * (1 - t), p[2] * (1 - t)], q, t), lift = unit(cross(add(B, A, -1), add(C, A, -1))), w = Math.min(0.2, 0.6 / Math.hypot(...add(B, A, -1)) + 0.02);
    const m = 0.2 + 0.6 * hash(i, j, seed + 1), v0 = 0.05 + 0.3 * hash(i, j, seed + 2), v1 = v0 + 0.4 + 0.25 * hash(i, j, seed + 3), P = (u: number, v: number) => add(mid(mid(A, B, u), mid(C, D, u), v), lift, 0.3);
    kite(c, P(m - w, v0), P(m + w, v0 + 0.08), P(m - w, v1 - 0.08), P(m + w, v1), marks);
  }
}
/** A lump in flat planes, for the dark inside of a crown, for fruit. */
export function lump(c: Clay, p: V3, r: V3, col: number | ((ring: number, side: number) => number), n = 7, rows = 4, twist = 0): void {
  const P = (i: number, j: number): V3 => { const b = (j / rows - 0.5) * Math.PI, a = ((i + j * 0.5) / n) * 6.28319 + twist; return [p[0] + Math.sin(a) * Math.cos(b) * r[0], p[1] + Math.sin(b) * r[1], p[2] + Math.cos(a) * Math.cos(b) * r[2]]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const q = typeof col === 'number' ? col : col(j, i), A = P(i, j), B = P(i + 1, j), C = P(i, j + 1), D = P(i + 1, j + 1); if (!j) tri(c, A, D, C, q); else if (j === rows - 1) tri(c, A, B, C, q); else kite(c, A, B, C, D, q); }
}

/** Three greens for leaves, light, middle, dark, and what is behind them. */
export type Greens = readonly [number, number, number, number];
export const GREENS = {
  leaf: [0x7fb158, 0x4f8a4c, 0x3a6d4a, 0x24403a],
  olive: [0xa9b860, 0x7f9a4c, 0x587544, 0x303f36],
  pine: [0x5a8f58, 0x3c6e50, 0x2b5447, 0x1c3335],
  gold: [0xf0cf5a, 0xd9a23c, 0xb0742f, 0x5f3a30],
} satisfies Record<string, Greens>;
export const BARK = 0x9a6a48, BARK_DARK = 0x573a3c;
const LIGHT: V3 = unit([-0.55, 0.75, 0.35]);
/** Even dots on a ball, number i of n. */
const dotOn = (i: number, n: number, twist = 0): V3 => { const y = 1 - ((i + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996 + twist; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
/** Plants bend with the air unless told not to: a wave from their foot to `len` along `up`. */
const air = (wind: number, len: number, seed: number, above = 0): Pick<NodeOpts, 'wave'> => (wind ? { wave: { from: [0, -above, 0], along: [0, len, 0], amp: [len * 0.028 * wind, 0, len * 0.018 * wind], cycles: 2, waves: 0.5, phase: hash(seed, 77) } } : {});
export interface PlantOpts extends NodeOpts { seed?: number; h?: number; w?: number; /** Colours of its leaves. */ greens?: Greens; /** How much it stirs by itself, 0–3. Default 1. */ wind?: number; res?: number }
const split = (o: PlantOpts): NodeOpts => { const n: Record<string, unknown> = {}; for (const q of ['at', 'rot', 'scale', 'parent', 'group', 'ink', 'pop', 'shade'] as const) if (o[q] !== undefined) n[q] = o[q]; return n as NodeOpts; };

// ================================================================= trees
interface Clump { p: V3; r: V3 }
/** Leaves lying like shingles over lumps: they hang down over the front and stand out round the edge. Light above on the left, dark below on the right. */
function foliage(c: Clay, clumps: readonly Clump[], l: number, G: Greens, o: { seed?: number; shape?: readonly P2[]; cover?: number; edge?: boolean; back?: boolean; hang?: number } = {}): void {
  const { seed = 1, shape = SHAPE.kite, cover = 1, edge = true, back = false, hang = 0.7 } = o, top = Math.max(...clumps.map((q) => q.p[1] + q.r[1])), low = Math.min(...clumps.map((q) => q.p[1] - q.r[1]));
  clumps.forEach(({ p, r }, m) => {
    const R = (r[0] + r[1] + r[2]) / 3, n = Math.round((cover * 16 * R * R) / (l * l));
    for (let i = 0; i < n; i++) {
      const d = dotOn(i, n, m * 1.7 + seed);
      if (!back && d[2] < -0.3) continue;
      const P: V3 = [p[0] + d[0] * r[0], p[1] + d[1] * r[1], p[2] + d[2] * r[2]];
      if (clumps.some((q, j) => j !== m && ((P[0] - q.p[0]) / q.r[0]) ** 2 + ((P[1] - q.p[1]) / q.r[1]) ** 2 + ((P[2] - q.p[2]) / q.r[2]) ** 2 < 0.8)) continue;
      const out = 1 - Math.abs(d[2]), T = unit([d[0] * 1.2 + (hash(i, m, seed) - 0.5) * 0.7, d[1] * 0.8 - hang, d[2] * 0.15]), N = unit(add(d, [0, 0, 1], 0.5)), v = dot(d, LIGHT) + 0.35 * ((P[1] - low) / (top - low) - 0.5) + 0.35 * (hash(i, m, seed + 3) - 0.5);
      leaf(c, shift(spot(P, add(T, d, 0.5 * out), N), 0, -l * 0.35, l * 0.12), shape, l * (0.85 + 0.35 * hash(i, m, seed + 1)), v > 0.5 ? G[0] : v > -0.1 ? G[1] : G[2], { edge: edge ? G[3] : undefined, line: l * 0.07, fold: 0.3 });
    }
  });
}
export interface TreeOpts extends PlantOpts {
  /** Length of a leaf; default a tenth of the width. */
  leaf?: number;
  /** Where the crown begins, 0–1 of the height. */
  trunk?: number;
  bark?: number;
  /** Under 700 triangles, for the distance: few, big leaves. */
  far?: boolean;
  /** Fruit hanging in it: how many, colour, size. */
  fruit?: readonly [n: number, color: number, r: number];
  /** Clumps apart from each other at the ends of bare boughs (the Star's little tree), instead of one mass. */
  open?: boolean;
}
/** A tree with a round clipped crown: major-03, pentacles-04, -08, -09, -10; `open` for major-17; `fruit` for major-06. h 150, w 90. */
export function roundTree(k: Kit, name: string, o: TreeOpts = {}): string {
  const { seed = 1, h = 150, far = false, open = false, w = h * 0.6, trunk = open ? 0.3 : 0.36, greens: G = GREENS.leaf, bark = BARK, wind = 1, fruit } = o, l = o.leaf ?? w * (far ? 0.24 : 0.17), R = (i: number, q: number) => hash(i, q, seed), res = o.res ?? clamp(150 / h, 0.3, 1.4);
  const base = h * trunk, H = h - base, mid = base + H * 0.5, n = open ? 7 : 8;
  if (far) {
    // Far off a tree is its outline: a few round masses in the middle tone, light on one shoulder, dark under the other, and a handful of big leaves.
    k.pivot(name, split(o));
    const R3 = [w * 0.5, H * 0.5], group = o.group ?? name, balls: Clump[] = [[0, 0.02, 0.62], [-0.5, -0.12, 0.44], [0.5, -0.16, 0.42], [-0.22, 0.42, 0.46], [0.3, 0.36, 0.44]].map(([x, y, q], i) => ({ p: [x * R3[0], mid + y * R3[1], i ? -w * 0.05 : w * 0.06] as V3, r: [q * R3[0] * (0.94 + 0.12 * R(i, 1)), q * R3[1] * (0.94 + 0.12 * R(i, 2)), q * w * 0.42] as V3 }));
    k.clay(`${name}.trunk`, { parent: name, group, res, turn: 0.3 }, (c) => stem(c, [[0, -h * 0.02, 0], [0, Math.max(base * 1.4, mid - H * 0.2), 0]], [w * 0.06, w * 0.045], bark, { n: 4, steps: 1 }));
    k.clay(`${name}.crown`, { parent: name, group, res, turn: -0.6, ...air(wind, h, seed) }, (c) => {
      for (const q of balls) lump(c, q.p, q.r, (j, i) => { const b = ((j + 0.5) / 4 - 0.5) * Math.PI, a = ((i + 0.75 + j * 0.5) / 8) * 6.2832, v = dot([Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)], LIGHT) + 0.25 * ((q.p[1] - mid) / H); return v > 0.78 ? G[0] : v > -0.12 ? G[1] : G[2]; }, 8, 4);
      for (let i = 0; i < 7; i++) { const q = balls[i % 5], a = R(i, 21) * 1.6 - 0.8, b = R(i, 22) * 1.2 - 0.6, d: V3 = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; leaf(c, spot([q.p[0] + d[0] * q.r[0] * 0.9, q.p[1] + d[1] * q.r[1] * 0.9, q.p[2] + d[2] * q.r[2] + w * 0.03], [d[0], -0.8, 0.2], d), SHAPE.kite, l, i % 2 ? G[2] : G[0], { wide: 1.2 }); }
    });
    return name;
  }
  // One heart, and lumps round it that break the outline.
  const clumps: Clump[] = open ? [] : [{ p: [0, mid, 0], r: [w * 0.34, H * 0.4, w * 0.3] }], q0 = clumps.length;
  for (let i = 0; i < n - q0; i++) { const a = ((i + 0.5 * R(i, 1)) / (n - q0)) * 6.2832 + 0.6, s = (open ? 0.17 : 0.21) * (0.85 + 0.35 * R(i, 2)); clumps.push({ p: [Math.sin(a) * w * (0.48 - s * 0.7), mid + Math.cos(a) * H * (0.5 - s * 0.8), (R(i, 3) - 0.35) * w * 0.3], r: [w * s, w * s * 0.86, w * s * 0.9] }); }
  const node = split(o), group = o.group ?? name;
  k.pivot(name, node);
  k.clay(`${name}.trunk`, { parent: name, group, res, turn: 0.3 }, (c) => {
    const r = w * 0.055, x = (R(0, 5) - 0.5) * w * 0.12;
    stem(c, [[0, -h * 0.02, 0], [x, base * 0.6, 0], [0, base * 1.25, 0]], [r * 1.5, r, r * 0.9], bark, { n: 6, steps: 3, marks: BARK_DARK, seed });
    for (const [i, q] of clumps.slice(q0).entries()) if (open || i % 2) stem(c, [[0, base * (open ? 0.7 + 0.3 * R(i, 6) : 0.95), 0], [q.p[0] * 0.55, base + (q.p[1] - base) * 0.35, q.p[2] * 0.4], [q.p[0], q.p[1] - q.r[1] * 0.3, q.p[2] * 0.7]], [r * 0.75, r * 0.5, r * 0.3], bark, { n: 4 });
  });
  const wv = air(wind, h, seed);
  k.clay(`${name}.crown`, { parent: name, group, res, turn: 0.1, ...wv }, (c) => { for (const [i, q] of clumps.entries()) lump(c, q.p, [q.r[0] * 0.9, q.r[1] * 0.9, q.r[2] * 0.9], G[3], 8, 4, i); });
  k.clay(`${name}.leaves`, { parent: name, group, res, turn: -0.4, shadow: false, ...wv }, (c) => foliage(c, clumps, l, G, { seed, back: true }));
  if (fruit) k.clay(`${name}.fruit`, { parent: name, group, res, turn: 0.3, shadow: false, ...wv }, (c) => {
    const [m, col, s] = fruit;
    for (let i = 0; i < m; i++) { const a = i * 2.4 + seed, q = Math.sqrt((i + 0.5) / m), x = Math.sin(a) * q * w * 0.4, y = mid + Math.cos(a) * q * H * 0.38, z = w * 0.3 * Math.sqrt(1 - q * q * 0.8) + s * 0.8; lump(c, [x, y, z], [s, s, s], col, 7, 4); leaf(c, spot([x, y + s * 0.7, z + s * 0.4], [0.8, 0.5, 0.3]), SHAPE.kite, s * 1.5, G[0], { edge: G[3] }); }
  });
  return name;
}
/** Trees that stand like dark flames: `cypress` one slim flame, `fir` dark tiers of hanging boughs, narrow and airy (major-03), `pine` flat clouds of needles on a bare stem (swords court). h 160. */
export function cypress(k: Kit, name: string, o: TreeOpts & { kind?: 'cypress' | 'fir' | 'pine' } = {}): string {
  const { kind = 'cypress', seed = 1, h = 160, far = false, greens: G = GREENS.pine, bark = kind === 'pine' ? 0x5a4038 : BARK, wind = 1 } = o, w = o.w ?? h * { cypress: 0.2, fir: 0.28, pine: 0.6 }[kind], res = o.res ?? clamp(150 / h, 0.3, 1.4), group = o.group ?? name, wv = air(wind, h, seed), R = (i: number, q: number) => hash(i, q, seed);
  k.pivot(name, split(o));
  if (kind === 'pine') {
    // Flat clouds of needles, one over the other, the widest a third from the top.
    const n = far ? 3 : 5, tiers = Array.from({ length: n }, (_, i) => { const v = i / (n - 1); return { p: [(i % 2 ? 1 : -1) * w * (0.1 + 0.1 * R(i, 1)) * (1 - v), h * (0.46 + 0.46 * v), (R(i, 2) - 0.5) * w * 0.2] as V3, a: w * (0.3 + 0.14 * Math.sin(v * 3.1) - 0.13 * v * v) }; });
    k.clay(`${name}.trunk`, { parent: name, group, res, turn: 0.2, ...wv }, (c) => {
      stem(c, [[w * 0.05, -h * 0.02, 0], [-w * 0.03, h * 0.4, 0], [0, h * 0.94, 0]], [h * 0.034, h * 0.02, h * 0.01], bark, { n: 5, steps: 2 });
      for (const q of tiers) { stem(c, [[0, q.p[1] - h * 0.07, 0], [q.p[0] * 1.6, q.p[1], q.p[2]]], [h * 0.012, h * 0.008], bark, { n: 3, steps: 1 }); lump(c, q.p, [q.a * 0.92, h * 0.036, q.a * 0.6], G[3], 7, 2, q.a); }
    });
    k.clay(`${name}.leaves`, { parent: name, group, res, turn: -0.4, shadow: false, ...wv }, (c) => {
      for (const [j, q] of tiers.entries()) for (let i = 0, m = far ? 7 : 13; i < m; i++) {
        const a = (i / m) * 6.2832 + R(j, 7), d: V3 = [Math.sin(a), 0, Math.cos(a)], s = h * (far ? 0.12 : 0.1) * (0.8 + 0.5 * R(i, j + 10)), up = R(i, j + 20) < 0.55;
        leaf(c, spot([q.p[0] + d[0] * q.a * 0.7, q.p[1] - h * 0.012 + (up ? h * 0.02 : 0), q.p[2] + d[2] * q.a * 0.5], [d[0] * 1.2, up ? 0.55 : -0.12, d[2] * 0.6], [d[0] * 0.2, 0.9, 0.7]), SHAPE.kite, s, up ? G[d[0] < 0.2 ? 0 : 1] : G[2], { edge: far ? undefined : G[3], line: h * 0.006, wide: 0.9 });
      }
    });
    return name;
  }
  if (kind === 'fir') {
    // Tiers of boughs round a thin stem: each goes out, hangs down at its end and frays; dark under every tier, and air between them.
    const n = far ? 6 : 13, m = far ? 6 : 7, y0 = h * (o.trunk ?? 0.1), H = h * 0.95 - y0, R0 = w / 2, tier = (j: number) => { const q = j / n, v = q + 0.42 * q * (1 - q) + (R(j, 5) - 0.5) * 0.35 / n; return { y: y0 + H * v * 0.97 + R0 * 0.45 * (1 - q), r: R0 * ((1 - v) ** 0.85 * 0.96 + 0.1) * (0.84 + 0.32 * R(j, 3)) }; };
    k.clay(`${name}.trunk`, { parent: name, group, res, turn: 0.1, ...wv }, (c) => {
      stem(c, [[0, -h * 0.02, 0], [w * 0.02, h * 0.5, 0], [0, h * 0.94, 0]], [w * 0.06, w * 0.035, w * 0.012], bark, { n: 4, steps: 1 });
      for (let j = 0; j < n; j++) { const { y, r } = tier(j), P = (i: number, q: number, dy: number): V3 => { const a = (i / 6) * 6.2832 + j; return [Math.sin(a) * r * q, y + dy * r, Math.cos(a) * r * q]; }; for (let i = 0; i < 6; i++) { tri(c, [0, y + r * 0.12, 0], P(i, 0.62, -0.34), P(i + 1, 0.62, -0.34), G[3]); } }
    });
    k.clay(`${name}.leaves`, { parent: name, group, res, turn: -0.5, shadow: false, ...wv }, (c) => {
      for (let j = 0; j < n; j++) { const { y, r } = tier(j); for (let i = 0; i < m; i++) {
        const a = ((i + (j % 2) * 0.5 + 0.5 * (R(i, j) - 0.5)) / m) * 6.2832 + seed, X = Math.sin(a), Z = Math.cos(a), l = r * (0.72 + 0.5 * R(i, j + 30)), b = l * (far ? 0.66 : 0.42), sag = 0.42 + 0.4 * R(i, j + 60), P = (out: number, side: number, y1: number): V3 => [X * out * l + Z * side * b, y + y1 * l, Z * out * l - X * side * b];
        if (Z < -0.6) continue;
        const light = X * -0.6 + Z * 0.15 + 0.7 * (R(i, j + 90) - 0.5), top = light > 0.3 ? G[2] : mix(G[2], G[3], 0.5), end = light > 0.42 ? G[0] : light > -0.12 ? G[1] : G[2];
        // Out from the stem, over the shoulder, and three hanging fingers.
        const O = P(0.06, 0, 0.16), S0 = P(0.62, -1, -sag * 0.42), S1 = P(0.62, 1, -sag * 0.42), M = P(0.68, 0, -sag * 0.34);
        tri(c, O, S0, M, top); tri(c, O, M, S1, top);
        tri(c, S0, M, P(0.86, -0.72, -sag * 1.02), end); tri(c, M, S1, P(0.84, 0.76, -sag * 0.96), end); kite(c, P(0.64, -0.55, -sag * 0.38), P(0.64, 0.55, -sag * 0.38), P(1, 0, -sag * 1.08), P(0.99, 0.12, -sag * 1.04), end);
      } }
      for (const s of [-1, 0, 1]) leaf(c, spot([0, h * 0.885, 0], [s * 0.5, 1, 0]), SHAPE.slim, h * (s ? 0.055 : 0.115), s < 0 ? G[0] : G[1], { fold: 0.3, wide: 1.1 });
    });
    return name;
  }
  const rows = far ? 4 : 7, n = far ? 5 : 7, y0 = h * (o.trunk ?? 0.07), H = h * 0.93 - y0;
  /** Half its width at height v: a flame. */
  const half = (v: number) => (w / 2) * Math.min(1, 0.62 + v * 1.7) * (1 - Math.max(0, v - 0.15) ** 1.7 * 1.28) + w * 0.02;
  k.clay(`${name}.trunk`, { parent: name, group, res, turn: far ? -0.6 : 0.2, ...wv }, (c) => {
    stem(c, [[0, -h * 0.02, 0], [0, y0 * 1.6, 0]], [w * 0.09, w * 0.07], bark, { n: 4, steps: 1 });
    for (let j = 0, m = far ? 4 : 5; j < m; j++) { const P = (i: number, v: number): V3 => { const a = (i / 6) * 6.2832, r = half(v) * (far ? 1 : 0.8); return [Math.sin(a) * r, y0 + H * v, Math.cos(a) * r]; }; for (let i = 0; i < 6; i++) kite(c, P(i, j / m), P(i + 1, j / m), P(i, (j + 1) / m), P(i + 1, (j + 1) / m), far ? G[[1, 2, 2, 1, 0, 1][i]] : G[3]); }
  });
  k.clay(`${name}.leaves`, { parent: name, group, res, turn: -0.4, shadow: false, ...wv }, (c) => {
    for (let j = rows - 1; j >= 0; j--) for (let i = 0; i < n; i++) {
      const v = (j + 0.5 * (R(i, j + 40) - 0.5)) / rows, a = ((i + (j % 2) * 0.5 + 0.7 * (R(i, j) - 0.5)) / n) * 6.2832, r = half(Math.max(0, v + 0.02)), d: V3 = [Math.sin(a), 0, Math.cos(a)];
      if (d[2] < -0.5) continue;
      const s = h * 0.2 * (0.75 + 0.6 * R(i, j + 60)) * (1 - 0.35 * v), t = d[0] * -0.7 + d[2] * 0.15 + 0.8 * (R(i, j + 80) - 0.5), lean = far ? 0.06 : 0.1 + 0.2 * R(i, j + 90);
      leaf(c, spot([d[0] * r * 0.86, y0 + H * v, d[2] * r * 0.86], [d[0] * lean, 1, d[2] * lean], d), SHAPE.kite, s, t > 0.32 ? G[0] : t > -0.3 ? G[1] : G[2], { edge: far ? undefined : G[3], line: h * 0.007, wide: (w * 0.62) / s, droop: -0.1, fold: 0.35 });
    }
    leaf(c, spot([0, y0 + H * 0.88, 0]), SHAPE.kite, h * 0.17, G[1], { edge: far ? undefined : G[3], line: h * 0.007, wide: 0.45 });
  });
  return name;
}

/** The great shade tree of cups-04: a broad scored trunk, and hanging bunches of lobed leaves that reach out of the picture. `h` = height of the lowest leaves, `r` = radius of the trunk, `w` = width of the crown. */
export function shadeTree(k: Kit, name: string, o: PlantOpts & { r?: number; bark?: number; n?: number; leaf?: number } = {}): string {
  const { seed = 1, h = 230, w = 210, r = 17, n = 8, greens: G = GREENS.leaf, bark = 0xc9a468, wind = 1 } = o, l = o.leaf ?? 19, res = o.res ?? 1, group = o.group ?? name, R = (i: number, q: number) => hash(i, q, seed), wv = air(wind * 0.7, h * 1.2, seed);
  const clumps: Clump[] = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n - 0.5, s = 0.8 + 0.4 * R(i, 1), long = 0.12 + 0.16 * R(i, 4); return { p: [u * w + (R(i, 2) - 0.5) * 8, h + w * (0.05 + long * 0.5 + (1 - (2 * u) ** 2) * 0.08 + (i % 2) * 0.05), (R(i, 3) - 0.35) * w * 0.3], r: [w * 0.09 * s, w * long, w * 0.08 * s] }; });
  k.pivot(name, split(o));
  k.clay(`${name}.trunk`, { parent: name, group, res, turn: 0.3 }, (c) => {
    stem(c, [[0, -2, 0], [r * 0.12, h * 0.3, 0], [-r * 0.1, h * 0.75, 0], [0, h * 1.12, 0]], [r * 1.45, r * 1.05, r * 0.96, r * 1.0, r * 1.15], bark, { n: 8, steps: 3, marks: BARK_DARK, seed });
    for (const [x, z, q] of [[-1, 0.5, 1], [1, 0.7, 0.8], [0.25, 1.2, 0.7]] as const) stem(c, [[x * r * 0.7, r * 1.3, z * r * 0.5], [x * r * 1.25, r * 0.35, z * r * 0.9], [x * r * (1.5 + q * 0.5), -r * 0.3, z * r * 1.4]], [r * 0.55, r * 0.42, r * 0.28], bark, { n: 5 });
    for (const [i, q] of clumps.entries()) if (i % 2 || i === 0) stem(c, [[0, h * 1.02, 0], [q.p[0] * 0.5, h * 1.08 + 6, q.p[2] * 0.4], q.p], [r * 0.5, r * 0.3, r * 0.14], bark, { n: 5 });
  });
  k.clay(`${name}.crown`, { parent: name, group, res, turn: 0.1, back: false, ...wv }, (c) => { for (const [i, q] of clumps.entries()) lump(c, q.p, [q.r[0] * 0.88, q.r[1] * 0.88, q.r[2] * 0.88], G[3], 7, 4, i); });
  k.clay(`${name}.leaves`, { parent: name, group, res, turn: -0.4, shadow: false, back: false, ...wv }, (c) => foliage(c, clumps, l, G, { seed, shape: SHAPE.oak, hang: 1.5, cover: 0.85 }));
  return name;
}
/** Bare boughs against the sky: winter, barren land. h 120. */
export function bareTree(k: Kit, name: string, o: PlantOpts & { bark?: number; /** How often it forks, 2–5. */ forks?: number; lean?: number } = {}): string {
  const { seed = 1, h = 120, bark = 0x5a4348, forks = 4, lean = 0.1, wind = 0.6 } = o, R = (i: number, q: number) => hash(i, q, seed);
  k.pivot(name, split(o));
  return k.clay(`${name}.tree`, { parent: name, group: o.group ?? name, res: o.res ?? clamp(150 / h, 0.3, 1.4), turn: 0.2, ...air(wind, h, seed) }, (c) => {
    let id = 0;
    const grow = (p: V3, d: V3, len: number, r: number, left: number) => {
      const me = ++id, bend: V3 = [(R(me, 1) - 0.5) * 0.5, 0.12, (R(me, 2) - 0.5) * 0.4], m = add(p, d, len * 0.5), e = add(add(m, unit(add(d, bend)), len * 0.5), [0, 0, 0]);
      stem(c, [p, m, e], left ? [r, r * 0.76, r * 0.6] : [r, r * 0.7, Math.max(0.45, r * 0.3)], bark, { n: left > 2 ? 6 : left ? 4 : 3, steps: left > 2 ? 2 : 1, marks: left > 2 ? 0x2c2030 : undefined, seed });
      if (left) for (let i = 0, n = left > forks - 1 ? 3 : 2; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.5 + (R(me, i + 3) - 0.5) * 0.4, [Y] = turn2(unit(add(d, bend)), [Math.sign(d[1] || 1), 0, 0], a * 57); grow(add(e, d, -len * 0.06 * i), unit([Y[0], Y[1] + 0.1, Y[2] + (R(me, i + 6) - 0.5) * 0.8]), len * (0.66 + 0.2 * R(me, i + 9)), r * 0.58, left - 1); }
    };
    grow([0, -h * 0.02, 0], unit([lean, 1, 0]), h * 0.36, h * 0.05, forks);
  });
}
/** A date palm: ringed stem, feathered fronds that arch over. h 150. */
export function palm(k: Kit, name: string, o: PlantOpts & { bark?: number; n?: number; lean?: number; dates?: boolean } = {}): string {
  const { seed = 1, h = 150, w = h * 0.8, n = 9, greens: G = GREENS.leaf, bark = 0xb48a52, lean = 0.12, dates = true, wind = 1 } = o, res = o.res ?? clamp(150 / h, 0.3, 1.4), group = o.group ?? name, top: V3 = [h * lean, h * 0.72, 0], wv = air(wind, h, seed);
  k.pivot(name, split(o));
  k.clay(`${name}.trunk`, { parent: name, group, res, turn: 0.3, ...wv }, (c) => {
    // Old leaf feet: short cups set one in the other.
    const m = 11; for (let i = 0; i < m; i++) { const q = (v: number): V3 => curve([[0, -2, 0], [h * lean * 0.3, h * 0.36, 0], top], v * 2), a = q(i / m), b = q((i + 1.12) / m), r = h * 0.032 * (1.25 - 0.5 * (i / m)); stem(c, [a, b], [r * 0.82, r * 1.18], bark, { n: 6, steps: 1 }); }
    if (dates) for (const x of [-1, 0.7]) for (let i = 0; i < 6; i++) lump(c, add(top, [x * h * 0.05 + (i % 3 - 1) * h * 0.02, -h * 0.07 - Math.floor(i / 3) * h * 0.03, h * 0.045]), [h * 0.014, h * 0.02, h * 0.014], 0xc8642c, 5, 3);
  });
  for (const side of [0, 1]) k.clay(`${name}.leaves${side}`, { parent: name, group, res, turn: -0.4, shadow: !side, ...wv }, (c) => {
    for (let i = side; i < n; i += 2) {
      const a = ((i + 0.3 * hash(i, 1, seed)) / n) * 6.2832 + 0.4, L = w * 0.56 * (0.9 + 0.2 * hash(i, 2, seed)), d: V3 = [Math.sin(a), 0, Math.cos(a) * 0.75], up = 0.5 + 0.5 * hash(i, 3, seed), P = (u: number): V3 => [top[0] + d[0] * L * u, top[1] + L * (up * u - 1.15 * u * u), top[2] + d[2] * L * u], g = G[d[0] < -0.2 ? 0 : d[0] < 0.6 ? 1 : 2];
      for (let j = 0, m = 8; j < m; j++) { const u = (j + 0.4) / m, p = P(u), f = spot(p, add(P(u + 0.05), p, -1), [d[0] * 0.3, 1, 0.5]); for (const s of [-1, 1]) leaf(c, spin({ ...f, y: f.y }, s * (52 - 26 * u)), SHAPE.kite, L * 0.34 * Math.sin(0.55 + 2 * u), g, { wide: 0.62, droop: 0.35 }); kite(c, at(f, -h * 0.006, 0, 0.2), at(f, h * 0.006, 0, 0.2), at(spot(P(u + 1 / m), f.y, f.z), -h * 0.004, 0, 0.2), at(spot(P(u + 1 / m), f.y, f.z), h * 0.004, 0, 0.2), G[3]); }
      leaf(c, spot(P(0.96), add(P(1), P(0.95), -1), [0, 1, 0.5]), SHAPE.slim, L * 0.2, g);
    }
  });
  return name;
}

// ================================================================= flowers
export type Kind = 'rose' | 'lily' | 'star' | 'daisy' | 'poppy' | 'sunflower' | 'grapes' | 'pomegranate' | 'orange';
interface Bloom { color: number; dark: number; line: number; /** Rings from the back: petals, shape, length, degrees they lift toward us, width, 0–1 toward `dark`. */ rings: readonly (readonly [n: number, shape: keyof typeof SHAPE, l: number, tip: number, wide: number, tone: number, droop?: number])[]; heart?: readonly [color: number, r: number] }
export const BLOOM: Record<'rose' | 'lily' | 'star' | 'daisy' | 'poppy' | 'sunflower', Bloom> = {
  rose: { color: 0xdc3a32, dark: 0x8c1f2a, line: 0x5c1626, rings: [[5, 'petal', 1, 8, 1.3, 0, 0.1], [5, 'petal', 0.7, 34, 1.35, 0.25, 0], [3, 'petal', 0.42, 58, 1.6, 0.6, 0]], heart: [0x8c1f2a, 0.16] },
  lily: { color: 0xfffaf0, dark: 0xc9bfd0, line: 0x6a5f78, rings: [[3, 'lily', 1.05, 24, 1.3, 0.35, 0.4], [3, 'lily', 1.05, 32, 1.45, 0, 0.4]] },
  star: { color: 0xfffaf0, dark: 0xd8c6b0, line: 0x5a4a5a, rings: [[5, 'leaf', 1, 6, 1.15, 0, 0.1]], heart: [0xf0bc3c, 0.24] },
  daisy: { color: 0xfffaf0, dark: 0xc9bfd0, line: 0x6a5f78, rings: [[9, 'kite', 1, 4, 0.9, 0, 0.1]], heart: [0xf0bc3c, 0.32] },
  poppy: { color: 0xe2452f, dark: 0x9c2430, line: 0x5c1626, rings: [[4, 'round', 1, 22, 1.4, 0, 0.1]], heart: [0x2c2030, 0.26] },
  sunflower: { color: 0xf9d43e, dark: 0xd98a24, line: 0x7a4420, rings: [[13, 'kite', 1, -2, 0.85, 0.5, 0.08], [13, 'kite', 0.94, 12, 0.85, 0, 0.1]], heart: [0x6b3a24, 0.48] },
};
/** One flower drawn at a spot, facing its z, `r` big. `far` = a few triangles only. */
export function bloom(c: Clay, f: Spot, kind: Kind, r: number, o: { color?: number; far?: boolean; edge?: boolean } = {}): void {
  if (kind === 'grapes') { grapes(c, f, r, o.color); return; }
  if (kind === 'pomegranate') { pomegranate(c, f, r, { color: o.color }); return; }
  if (kind === 'orange') { lump(c, f.o, [r, r, r], o.color ?? 0xf08a34, 7, 4); leaf(c, spot(at(f, 0, r * 0.7, r * 0.4), [0.8, 0.5, 0.3]), SHAPE.kite, r * 1.5, GREENS.leaf[0], { edge: GREENS.leaf[3] }); return; }
  const B = BLOOM[kind], col = o.color ?? B.color, dark = o.color === undefined ? B.dark : mix(o.color, 0x6a2438, 0.45), line = o.color === undefined ? B.line : mix(o.color, 0x3a1430, 0.7), { far = false, edge = true } = o;
  B.rings.slice(0, far ? 2 : 9).forEach(([n, shape, l, up, wide, tone, droop = 0.1], j) => {
    for (let i = 0; i < n; i++) leaf(c, shift(tip(spin(shift(f, 0, 0, j * r * 0.1), (i * 360) / n + j * (180 / n) + (n < 6 ? 12 : 0)), up), 0, r * 0.04), far && n < 7 ? SHAPE.kite : SHAPE[shape], r * l, mix(col, dark, tone), { wide: far ? wide * 1.4 : wide, droop, fold: 0.12, edge: edge && !far ? line : undefined, line: Math.max(0.35, r * 0.05) });
  });
  if (kind === 'lily' && !far) for (let i = 0; i < 5; i++) { const g = tip(spin(f, i * 72 + 30), 66); kite(c, at(g, -r * 0.02, 0, 0.2), at(g, r * 0.03, 0, 0.2), at(g, -r * 0.02, r * 0.55, 0.2), at(g, r * 0.03, r * 0.55, 0.2), 0x8fae5c); leaf(c, shift(g, 0, r * 0.5, 0.4), SHAPE.kite, r * 0.2, 0xe08a2c, { wide: 1.3 }); }
  if (B.heart) {
    const [h, q] = B.heart, R = r * q, z = r * (0.06 + 0.1 * B.rings.length);
    if (kind === 'sunflower') {
      // Rings of seeds: a dark dish with a lighter lip and rows of dots.
      const n = far ? 8 : 14, P = (i: number, q1: number, dz: number) => at(f, Math.sin((i / n) * 6.2832) * R * q1, Math.cos((i / n) * 6.2832) * R * q1, z + dz * r);
      for (let i = 0; i < n; i++) { kite(c, P(i, 0.62, 0.1), P(i + 1, 0.62, 0.1), P(i, 1, 0), P(i + 1, 1, 0), 0x8f5428); tri(c, P(0, 0, 0.05), P(i, 0.62, 0.1), P(i + 1, 0.62, 0.1), h); }
      if (!far) for (const [m, q1, col1] of [[14, 0.82, 0x4a2620], [9, 0.46, 0xb87a34], [4, 0.2, 0xb87a34]] as const) for (let i = 0; i < m; i++) { const a = ((i + 0.5) / m) * 6.2832; leaf(c, { ...f, o: at(f, Math.sin(a) * R * q1, Math.cos(a) * R * q1 - R * 0.09, z + r * (q1 > 0.6 ? 0.1 : 0.13)) }, SHAPE.kite, R * 0.18, col1, { wide: 1.8, fold: 0, droop: 0 }); }
    } else if (far) leaf(c, shift(f, 0, -R, z + 0.4), SHAPE.kite, R * 2, h, { wide: 1.8, fold: 0, droop: 0 });
    else lump(c, at(f, 0, 0, z), [R, R, R * 0.7], h, 7, 3);
  }
}
/** A bunch of grapes hanging down from the spot, `s` long. */
export function grapes(c: Clay, f: Spot, s: number, col = 0x6f3f86): void {
  const r = s * 0.15; let i = 0;
  for (const [row, n] of [3, 4, 3, 2, 1].entries()) for (let j = 0; j < n; j++, i++) lump(c, at(f, (j - (n - 1) / 2) * r * 1.62, -r - row * r * 1.35, (row < 4 ? (j % 2) * 0.5 + 0.4 * Math.cos((j - (n - 1) / 2) * 1.2) : 0.2) * r), [r, r, r], mix(col, [0x2c1c4a, 0xffffff, col][i % 3], i % 3 === 1 ? 0.14 : 0.25), 5, 3, i);
  stem(c, [at(f, 0, s * 0.14, -r), at(f, 0, -r, 0)], [s * 0.03, s * 0.025], 0x6a7a3a, { n: 3, steps: 1 });
}
/** A pomegranate with its crown up; `open` shows a cleft full of seeds. */
export function pomegranate(c: Clay, f: Spot, r: number, o: { color?: number; open?: boolean } = {}): void {
  const { color = 0xd2452e, open = false } = o;
  lump(c, f.o, [r, r * 0.95, r], (_j, i) => (i % 4 === 3 ? mix(color, 0xf2a83c, 0.45) : color), 8, 5);
  for (let i = 0; i < 6; i++) { const a = i * 60 + 10, g = spot(at(f, Math.sin(a * RAD) * r * 0.16, r * 0.82, Math.cos(a * RAD) * r * 0.16), add(f.y, add([f.x[0] * Math.sin(a * RAD), f.x[1] * Math.sin(a * RAD), f.x[2] * Math.sin(a * RAD)], f.z, Math.cos(a * RAD)), 0.5), f.z); leaf(c, g, SHAPE.kite, r * 0.5, mix(color, 0xf2a83c, 0.6), { wide: 1.1 }); }
  if (open) {
    leaf(c, shift(f, 0, -r * 0.62, r * 0.98), SHAPE.leaf, r * 1.24, 0xf6dfae, { wide: 1.2, fold: 0.1, droop: 0 }); leaf(c, shift(f, 0, -r * 0.5, r * 1.02), SHAPE.leaf, r, 0x8e1c30, { wide: 1.1, fold: 0.1, droop: 0 });
    for (let i = 0; i < 9; i++) leaf(c, shift(f, ((i % 3) - 1) * r * 0.17 * (i > 2 && i < 6 ? 1 : 0.7), (Math.floor(i / 3) - 1.5) * r * 0.26 + (i % 2) * r * 0.06, r * 1.05), SHAPE.kite, r * 0.22, i % 2 ? 0xf2707a : 0xd8344a, { wide: 1.7, droop: 0 });
  }
}
export interface FlowerOpts extends PlantOpts { kind?: Kind; color?: number; /** Size of the bloom. */ r?: number; /** Which way the bloom looks. */ face?: V3; /** How many leaves on its stem. */ leaves?: number; /** How far the stem bows, −1…1. */ lean?: number; far?: boolean }
/** One flower on its stem, standing on its origin, `h` high; parts `.stem`, `.head` (a pivot: turn it to make it nod), `.bloom`. h 0 = the bloom alone. */
export function flower(k: Kit, name: string, o: FlowerOpts = {}): string {
  const { kind = 'rose', seed = 1, greens: G = GREENS.leaf, lean = 0.15, far = false, wind = 1, color } = o, big = kind === 'sunflower', r = o.r ?? (big ? 17 : 8), h = o.h ?? (big ? 70 : 34), face = o.face ?? (kind === 'lily' ? [0.35, 0.5, 0.8] : [0.1, 0.25, 1]), res = o.res ?? clamp(12 / r, 0.7, 1.6), group = o.group ?? name, n = o.leaves ?? (big ? 4 : 5), top: V3 = [h * lean, h, 0], P = (u: number) => curve([[0, 0, 0], [h * lean * 0.2, h * 0.5, 0], top], u * 2);
  k.pivot(name, split(o));
  if (h) k.clay(`${name}.stem`, { parent: name, group, res, turn: -0.3, ...air(wind, h, seed) }, (c) => {
    stem(c, [P(0), P(0.5), top], big ? [r * 0.12, r * 0.09, r * 0.08] : [r * 0.12, r * 0.09, r * 0.07], G[2], { n: 4, steps: 2 });
    for (let i = 0; i < n; i++) {
      const u = big ? 0.12 + 0.62 * (i / n) : 0.06 + 0.76 * (i / n), s = i % 2 ? 1 : -1, p = P(u);
      if (big) leaf(c, spot(add(p, [s * 1.5, 0, 0]), [s, 0.35 - 0.3 * hash(i, 5, seed), 0.35], [0, 0.55, 0.8]), SHAPE.heart, r * (1.25 - 0.4 * u), G[i % 2 ? 1 : 0], { edge: far ? undefined : G[3], line: 0.8, droop: 0.4, vein: far ? undefined : G[2] });
      else if (kind === 'lily') for (const q of [-1, 0, 1]) leaf(c, spot(p, [s * 0.7 + q * 0.5, 0.8, 0.5 - Math.abs(q) * 0.3], [0, 0.2, 1]), SHAPE.slim, r * (1.3 - 0.6 * u), G[(i + q + 3) % 3], { droop: 0.3, wide: 1.2 });
      else leaf(c, spot(p, [s, 0.7, 0.3], [0, 0.4, 1]), SHAPE.leaf, r * 1.1, G[i % 3], { edge: far ? undefined : G[3], line: 0.6, droop: 0.3 });
    }
  });
  k.pivot(`${name}.head`, { parent: name, group, at: top });
  k.clay(`${name}.bloom`, { parent: `${name}.head`, group, res, turn: kind === 'lily' ? -0.45 : -0.2, ...(h ? air(wind, h, seed, h) : {}) }, (c) => bloom(c, spot([0, 0, r * 0.12], [0, 1, 0], face), kind, r, { color, far }));
  return name;
}

// ================================================================= leaves in masses
/** A flower or fruit in a mass of leaves: what, then how many scattered over it or the exact place [x, y] (garland: [0–1 along it, −1…1 across]), size, colour. */
export type Deck = readonly [kind: Kind, where: number | P2, r?: number, color?: number];
const SIZE: Record<Kind, number> = { rose: 7, lily: 11, star: 8, daisy: 6, poppy: 7, sunflower: 15, grapes: 22, pomegranate: 7, orange: 6 };
/** Even random places in 0–1 × 0–1. */
const strew = (n: number, seed: number): P2[] => Array.from({ length: n }, (_, i): P2 => [(i + 0.5 + 0.6 * (hash(i, 31, seed) - 0.5)) / n, ((i * 0.618 + seed * 0.37) % 1) * 0.86 + 0.07]);
export interface BushOpts extends PlantOpts { d?: number; leaf?: number; shape?: keyof typeof SHAPE; deck?: readonly Deck[]; /** Rounded bush, or a hedge with an even top. */ form?: 'bush' | 'hedge'; /** Poles and rails behind the leaves, and stems that climb them. */ trellis?: number; cover?: number; far?: boolean }
/**
 * Leaves in a mass, w × h, standing on y = 0: rose bush, the bed of roses and lilies in front of the Magician, vines.
 * Parts `.mass`, `.leaves`, `.deck`.
 */
export function bush(k: Kit, name: string, o: BushOpts = {}): string {
  const { seed = 1, w = 90, h = 50, form = 'bush', shape = 'leaf', deck = [], greens: G = GREENS.leaf, wind = 1, cover = 1, far = false, trellis } = o, d = o.d ?? Math.min(30, h * 0.5), l = o.leaf ?? 13, res = o.res ?? 1, group = o.group ?? name, R = (i: number, q: number) => hash(i, q, seed), wv = air(wind, h * 1.4, seed);
  const s = Math.min(h * 0.36, w * 0.24), cols = Math.max(2, Math.round(w / (s * 1.35))), rows = Math.max(1, Math.round(h / (s * 1.5))), clumps: Clump[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const u = cols > 1 ? (i + (rows > 1 && j % 2 ? 0.5 : 0) * (cols > 2 ? 0.6 : 0)) / (cols - 1) - 0.5 : 0, q = 0.85 + 0.35 * R(i, j), v = (j + 0.5) / rows, top = form === 'bush' ? 1 - 1.5 * u * u : 1; clumps.push({ p: [u * (w - s * 1.6), Math.max(s * 0.4, h * v * top * (0.94 + 0.12 * R(i, j + 9)) - (rows > 1 ? 0 : s * 0.3)), (R(i, j + 20) - 0.5) * d * 0.3 - j * d * 0.1], r: [s * q, s * 0.9 * q, d * 0.5 * q] }); }
  const front = (x: number, y: number) => Math.max(0, ...clumps.map((q) => q.p[2] + q.r[2] * Math.sqrt(Math.max(0, 1 - ((x - q.p[0]) / q.r[0]) ** 2 - ((y - q.p[1]) / q.r[1]) ** 2))));
  k.pivot(name, split(o));
  k.clay(`${name}.mass`, { parent: name, group, res, turn: 0.1, back: false, ...wv }, (c) => {
    for (const [i, q] of clumps.entries()) lump(c, q.p, [q.r[0] * 0.92, q.r[1] * 0.92, q.r[2] * 0.9], G[3], 7, 4, i);
    if (trellis !== undefined) { const n = Math.max(2, Math.round(w / 34)); for (let i = 0; i < n; i++) stem(c, [[(i / (n - 1) - 0.5) * w * 0.94, -1, -d * 0.2], [(i / (n - 1) - 0.5) * w * 0.94, h * 1.1, -d * 0.2]], [1.5, 1.3], trellis, { n: 4, steps: 1 }); for (const y of [0.36, 0.72, 1.02]) stem(c, [[-w * 0.52, h * y, -d * 0.1], [w * 0.52, h * y, -d * 0.1]], [1.1, 1.1], trellis, { n: 4, steps: 1 }); }
  });
  k.clay(`${name}.leaves`, { parent: name, group, res, turn: -0.35, shadow: false, back: false, ...wv }, (c) => foliage(c, clumps, l, G, { seed, shape: SHAPE[shape], cover, edge: !far, hang: 0.4 }));
  if (deck.length) k.clay(`${name}.deck`, { parent: name, group, res: Math.max(res, 1.2), turn: -0.3, shadow: false, ...wv }, (c) => {
    deck.forEach(([kind, where, r = SIZE[kind], color], m) => (typeof where === 'number' ? strew(where, seed + m * 3).map(([u, v]): P2 => [(u - 0.5) * w * 0.88, h * (0.12 + 0.82 * v) * (form === 'bush' ? 1 - 1.3 * (u - 0.5) ** 2 : 1)]) : [where]).forEach(([x, y], i) => {
      const q = r * (typeof where === 'number' ? 0.85 + 0.3 * R(i, m + 40) : 1), hang = kind === 'grapes', face: V3 = [(x / w) * 0.9, hang ? 0 : 0.35 + 0.2 * R(i, m + 50), 1], z = front(x, y) + l * 0.22 + (kind === 'lily' ? q * 0.4 : q * 0.2);
      if (kind === 'lily') stem(c, [[x * 0.96, y - q * 2.6, z - q * 0.8], [x, y, z]], [q * 0.09, q * 0.08], G[1], { n: 3, steps: 1 });
      bloom(c, spin(spot([x, y, z], [0, 1, 0], face), hang ? 0 : (R(i, m + 60) - 0.5) * 50), kind, q, { color, far: far || (q < 4.5) });
    }));
  });
  return name;
}
export interface GarlandOpts extends PlantOpts { /** Half its thickness. */ r?: number; leaf?: number; shape?: keyof typeof SHAPE; /** No dark core: leaves in pairs on a stem, for sprigs, ivy, a laurel branch. */ thin?: boolean; deck?: readonly Deck[]; /** Where the leaves part and run both ways, 0–1 along it (a wreath grows up both sides from its foot). */ part?: number; /** Where a ribbon is wound round it, 0–1, and its colour. */ ties?: readonly number[]; tie?: number; /** How dense, default 1. */ cover?: number; /** 0 every leaf in its row (the World's wreath) … 1 loose. */ loose?: number; far?: boolean }
/** Leaves, flowers and fruit along a line of points: festoon, arbour, laurel wreath, ivy, hanging shoot. The first and last point may be the same. Parts `.core`, `.leaves`, `.deck`. */
export function garland(k: Kit, name: string, path: readonly V3[], o: GarlandOpts = {}): string {
  const { seed = 1, r = 7, thin = false, shape = 'leaf', greens: G = GREENS.leaf, deck = [], part, ties = [], tie = 0xd23a30, cover = 1, loose = 1, wind = 0.5, far = false } = o, l = o.leaf ?? r * 1.7, res = o.res ?? clamp(14 / l, 0.7, 1.4), group = o.group ?? name, R = (i: number, q: number) => hash(i, q, seed);
  // Points at even steps along it.
  const raw = Array.from({ length: (path.length - 1) * 12 + 1 }, (_, i) => curve(path, i / 12)), run = [0]; for (let i = 1; i < raw.length; i++) run.push(run[i - 1] + Math.hypot(...add(raw[i], raw[i - 1], -1)));
  const L = run[run.length - 1], closed = Math.hypot(...add(path[0], path[path.length - 1], -1)) < 0.5, P = (u: number): V3 => { const q = (closed ? ((u % 1) + 1) % 1 : clamp(u)) * L; let i = 1; while (i < run.length - 1 && run[i] < q) i++; const v = (q - run[i - 1]) / (run[i] - run[i - 1] || 1); return add(raw[i - 1], add(raw[i], raw[i - 1], -1), v); };
  const along = (u: number): V3 => unit(add(P(u + 0.01), P(u - 0.01), -1)), wv = wind ? air(wind, Math.max(40, L * 0.4), seed) : {}, thick = (u: number) => (closed || thin ? 1 : 0.55 + 0.45 * Math.sin(Math.PI * clamp(u, 0.04, 0.96)));
  k.pivot(name, split(o));
  k.clay(`${name}.core`, { parent: name, group, res, turn: 0.1, ...wv }, (c) => {
    const n = Math.max(3, Math.round(L / (thin ? l * 0.9 : r * 2.2)));
    stem(c, Array.from({ length: n + 1 }, (_, i) => P(i / n)), Array.from({ length: n + 1 }, (_, i) => (thin ? Math.max(0.5, l * 0.07 * (1.2 - 0.7 * (i / n))) : r * 0.74 * thick(i / n))), thin ? mix(G[2], BARK, 0.35) : G[3], { n: thin ? 3 : 5, steps: 1 });
    // A ribbon crossed over it, one band over the other.
    for (const u of ties) { const f = spot(P(u), along(u), [0, 0, 1]), q = r * 1.3 * thick(u), b = r * 0.55, z = r * 1.45 * thick(u); for (const s of [1, -1]) for (const e of [-1, 0]) kite(c, at(f, s * e * q, e * q - b, z * (e ? 0.2 : 1) + s * 0.5), at(f, s * e * q, e * q + b, z * (e ? 0.2 : 1) + s * 0.5), at(f, s * (e + 1) * q, (e + 1) * q - b, z * (e ? 1 : 0.2) + s * 0.5), at(f, s * (e + 1) * q, (e + 1) * q + b, z * (e ? 1 : 0.2) + s * 0.5), s > 0 ? tie : mix(tie, 0x3a1430, 0.28)); }
  });
  k.clay(`${name}.leaves`, { parent: name, group, res, turn: -0.35, shadow: thin, back: false, ...wv }, (c) => {
    const step = (l * (thin ? 0.85 : 0.5)) / cover, n = Math.round(L / step);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, way = part !== undefined && u < part ? -1 : 1, t = along(u), dir: V3 = [t[0] * way, t[1] * way, t[2] * way], f = spot(P(u), dir, [0, 0, 1]), q = r * thick(u);
      if (ties.some((v) => Math.min(Math.abs(v - u), closed ? 1 - Math.abs(v - u) : 9) * L < r * 0.7)) continue;
      for (const s of thin ? [-1, 1] : [-1, 1, 0]) {
        if (!thin && s === 0 && i % 2) continue;
        const e = (R(i, s + 5) - 0.5) * loose, z = thin ? 0.3 * s : s ? q * 0.3 : q * 0.72, g = tip(spin(shift(f, s * (thin ? 0.4 : q * 0.62), thin ? s * step * 0.25 : e * step, z), s * (thin ? 52 : 22 + 14 * loose) + e * 30), s ? 13 : 16), light = dot(add(g.y, [0, 0.2, 0.2]), LIGHT) + (R(i, s + 5) - 0.5) * (loose < 0.5 ? 1.6 : 0.7);
        leaf(c, g, SHAPE[shape], l * (1 + 0.3 * loose * (R(i, s + 8) - 0.5)) * (thin ? 1 - 0.35 * u : Math.sqrt(thick(u))), light > 0.3 ? G[0] : light > -0.35 ? G[1] : G[2], { edge: far || (thin && l < 9) ? undefined : G[3], line: Math.max(0.5, l * 0.06), fold: loose < 0.5 ? 0.16 : 0.28, droop: loose < 0.5 ? 0.02 : 0.12 });
      }
    }
    if (thin) leaf(c, spot(P(1), along(1), [0, 0, 1]), SHAPE[shape], l * 0.75, G[0], { edge: l < 9 ? undefined : G[3], line: Math.max(0.5, l * 0.06) });
  });
  if (deck.length) k.clay(`${name}.deck`, { parent: name, group, res: Math.max(res, 1.2), turn: -0.3, shadow: false, ...wv }, (c) => deck.forEach(([kind, where, size = SIZE[kind], color], m) => (typeof where === 'number' ? strew(where, seed + m * 3).map(([u, v]): P2 => [u, (v - 0.5) * 1.1]) : [where]).forEach(([u, v], i) => {
    const f = spot(P(u), along(u), [0, 0, 1]), hang = kind === 'grapes' || kind === 'pomegranate' || kind === 'orange', q = size * (typeof where === 'number' ? 0.85 + 0.3 * R(i, m + 40) : 1), p = at(f, v * r, 0, r * 0.8 * thick(u) + q * 0.2);
    bloom(c, hang ? spot(p) : spin(spot(p, [0, 1, 0], [(R(i, m + 50) - 0.5) * 0.7, 0.2, 1]), i * 40), kind, q, { color, far: far || q < 4.5 });
  })));
  return name;
}
/** A ribbon tied in a bow, knot at the origin, tails hanging `h` long and stirring. */
export function bow(k: Kit, name: string, o: PlantOpts & { color?: number } = {}): string {
  const { w = 26, h = 40, color = 0xd23a30, wind = 1, res = 1.2 } = o, dark = mix(color, 0x3a1430, 0.32), group = o.group ?? name;
  k.pivot(name, split(o));
  k.clay(`${name}.loops`, { parent: name, group, res, turn: -0.2 }, (c) => {
    for (const s of [-1, 1]) { const P = (x: number, y: number, z: number): V3 => [s * x * w, y * w, z * w]; kite(c, P(0, -0.04, 0.06), P(0.34, -0.12, 0.1), P(0, 0.06, 0.06), P(0.3, 0.26, 0.1), color); tri(c, P(0.34, -0.12, 0.1), P(0.52, 0.12, 0.02), P(0.3, 0.26, 0.1), color); tri(c, P(0.02, 0.0, 0.0), P(0.5, 0.13, -0.02), P(0.26, 0.33, -0.02), dark); }
    lump(c, [0, 0, w * 0.06], [w * 0.09, w * 0.1, w * 0.07], color, 6, 3);
  });
  k.clay(`${name}.tails`, { parent: name, group, res, turn: -0.2, ...(wind ? { wave: { from: [0, 0, 0], along: [0, -h, 0], amp: [h * 0.08 * wind, 0, h * 0.05 * wind], cycles: 2, waves: 0.9 } } : {}) }, (c) => {
    for (const s of [-1, 1]) { const n = 6, L = h * (s > 0 ? 1 : 0.8), P = (i: number, e: number): V3 => [s * (w * 0.05 + (i / n) * w * 0.3) + Math.sin(i * 1.5 + s) * w * 0.07 + e * w * 0.075, -(i / n) * L - (i === n ? e * w * 0.1 : 0), (i % 2) * w * 0.05]; for (let i = 0; i < n; i++) kite(c, P(i, -1), P(i, 1), P(i + 1, -1), P(i + 1, 1), i % 2 ? dark : color); }
  });
  return name;
}

/** Ripe wheat, w wide and d deep, standing on y = 0 (the Empress, sheaves for pentacles). Rows of bowed ears; the air runs through it from left to right. */
export function wheat(k: Kit, name: string, o: PlantOpts & { d?: number; rows?: number; n?: number; colors?: readonly [number, number, number]; /** For the rest of a wide field: half the triangles, calm. */ far?: boolean } = {}): string {
  const { far = false, seed = 1, w = 208, d = 60, h = 46, rows = 6, n = Math.round(w / 9), wind = 1, colors: [A, B, C] = [0xfbe58a, 0xe2ae48, 0x9a5c34] } = o, group = o.group ?? name, bays = 4, R = (i: number, q: number) => hash(i, q, seed);
  k.pivot(name, split(o));
  for (let j = 0; j < rows; j++) for (let b = 0; b < bays; b++) {
    const back = j / Math.max(1, rows - 1), plain = far || j > 1, x0 = (b / bays - 0.5) * w, like = j > (far ? 1 : 3) ? `${name}.${j - 2}.${b}` : '', wv: NodeOpts = { parent: name, group: `${group}.${j}`, turn: -0.3, shadow: j < 2 && !far, ink: 'soft', wave: { from: [0, h * 0.25, 0], along: [0, h * 0.75, 0], amp: [h * 0.09 * wind, -h * 0.02 * wind, 0], cycles: 2, waves: 0.12, phase: -(b / bays) * 0.8 - back * 0.3 } };
    const spotAt: V3 = [x0, back * h * 0.16, -back * d];
    if (like) { for (const q of ['', 'w']) k.copy(`${name}.${j}.${b}${q}`, like + q, { ...wv, at: [x0 + (j % 2 ? 4 : -4), spotAt[1], spotAt[2]], ...(q ? { ink: false } : {}) }); continue; }
    const whiskers: [V3, V3, V3, V3, number][] = [];
    k.clay(`${name}.${j}.${b}`, { ...wv, at: spotAt, res: 1.2, back: false }, (c) => {
      // Deep down between the stalks it is brown; above that more stalks, strips of two golds with a ragged top.
      const W = w / bays, m = Math.round((n / bays) * (plain ? 1 : 1.5)), D = mix(B, C, 0.4), e = h * 0.45, strips = plain ? 6 : 16;
      for (let i = 0; i < strips; i++) { const X = (i / strips) * W, X1 = X + W / strips, end = (b === 0 && i < 2) || (b === bays - 1 && i > strips - 3) ? 0.6 : 1, H = end * h * (0.46 + 0.2 * R(i, b * 9 + j)), L = end * h * (0.12 + 0.3 * R(i, b * 9 + j + 50)), Z = -3 - (i % 2); if (plain) { kite(c, [X - 0.6, -2, Z], [X1 + 0.6, -2, Z], [X + 0.3, H, Z], [X1 - 0.3, H + 3, Z], i % 2 ? D : mix(D, B, 0.5)); continue; } kite(c, [X - 1, -2, Z], [X1 + 1, -2, Z], [X - 0.6, L, Z], [X1 + 0.6, L + 2, Z], C); kite(c, [X - 0.6, L, Z], [X1 + 0.6, L + 2, Z], [X + 0.3, H, Z], [X1 - 0.3, H + 3, Z], [D, B, mix(A, B, 0.6), B][i % 4]); }
      for (let i = 0; i < m; i++) {
        const q = b * 50 + j * 400 + i, low = !plain && i % 4 === 2, nod = R(q, 6) < (plain ? 0.1 : 0.24), x = ((i + 0.5 + 0.6 * (R(q, 1) - 0.5)) / m) * W, H = h * (low ? 0.62 : 0.88 + 0.22 * R(q, 2)), bow = (0.3 + 0.7 * R(q, 3)) * h * 0.12, z = (low ? 2 : -1) + (R(q, 4) - 0.5) * 3, light = plain || R(q, 5) < 0.6, col = light ? A : mix(A, B, 0.35), s = nod ? 0.75 : 1;
        // The stalk, and at its top the place where the ear begins: upright, or hanging over to one side.
        const foot = H - e * 0.72, neck: V3 = [x + bow * 0.5, foot, z], over: V3 = [x + bow * 0.5 + h * 0.1, foot + h * 0.08, z + 0.6];
        kite(c, [x - 0.7, -2, z], [x + 0.7, -2, z], [neck[0] - 0.55, foot, z], [neck[0] + 0.55, foot, z], i % 2 ? A : mix(A, B, 0.55));
        if (nod) kite(c, [neck[0] - 0.55, foot, z], [neck[0] + 0.55, foot - 0.4, z], [over[0], over[1] + 0.6, over[2]], [over[0], over[1] - 0.6, over[2]], A);
        const f = nod ? spot(over, [0.9, -0.5 - 0.5 * R(q, 7), 0.25]) : spot([neck[0], foot, z + 0.5], [bow, e, 0]), l = e * 0.6 * s, N = plain ? 2 : 5, g = l / N;
        // The ear: a dark spine, grains set against each other like a herringbone, light on the left, and whiskers fanning out over the tip.
        if (!plain) leaf(c, shift(f, 0, -0.5, -0.5), SHAPE.slim, l * 1.12, D, { wide: 0.9, fold: 0 });
        for (let u = 0; u < N; u++) for (const t of [-1, 1]) { const y = (u + (t > 0 ? 0.45 : 0)) * g, fat = 0.052 * e * (u === N - 1 ? 0.75 : 1); kite(c, at(f, t * 0.15, y, 0.2), at(f, t * fat * 2, y + g * 0.75, 0.1), at(f, t * 0.2, y + g * 0.8, 0.6), at(f, t * fat * 1.35, y + g * 1.42, 0.2), t < 0 ? col : mix(col, B, plain ? 0.6 : 0.85)); }
        tri(c, at(f, -e * 0.05, l * 0.94, 0.3), at(f, e * 0.05, l * 0.94, 0.3), at(f, 0, l * 1.22, 0.3), A);
        // They are a part of their own, without an outline, or they would be nothing but outline.
        for (const t of plain ? [-1, 0.5] : [-1, -0.45, 0.05, 0.5, 1]) { const v = spin(shift(f, t * e * 0.05, l * (1.02 - 0.24 * Math.abs(t)), -0.2), t * 19), r = plain ? 0.5 : 0.42; whiskers.push([at(v, -r, 0), at(v, r, 0), at(v, -r * 0.5, e * 0.52 * s), at(v, r * 0.5, e * 0.52 * s), t < -0.2 ? A : mix(A, B, 0.45)]); }
        if (!plain && i % 4 === 0) leaf(c, spot([x, h * 0.12, z + 1], [i % 8 ? -0.5 : 0.55, 1, 0.2]), SHAPE.slim, h * 0.36, light ? B : A, { droop: 0.35, wide: 0.9 });
      }
    });
    k.clay(`${name}.${j}.${b}w`, { ...wv, at: spotAt, res: 1.2, ink: false, shadow: false }, (c) => { for (const [p, q, u, v, col] of whiskers) kite(c, p, q, u, v, col); });
  }
  return name;
}
/** Lotus or water lily afloat on y = 0: notched round pads, and flowers that open upward. `n` pads, `flowers` blooms of radius r. */
export function waterLily(k: Kit, name: string, o: PlantOpts & { n?: number; flowers?: number; r?: number; color?: number; pad?: number; far?: boolean } = {}): string {
  const { seed = 1, n = 5, flowers: m = 2, r = 9, pad = r * 1.35, w = r * 7, color = 0xef7f94, greens: G = GREENS.leaf, far = false } = o, d = w * 0.5, group = o.group ?? name, res = o.res ?? clamp(12 / r, 0.7, 1.6), R = (i: number, q: number) => hash(i, q, seed);
  const place = (i: number, of: number): V3 => { const a = i * 2.4 + seed, q = Math.sqrt((i + 0.4) / of) * 0.5; return [Math.sin(a) * q * w, 0, Math.cos(a) * q * d]; };
  k.pivot(name, split(o));
  k.clay(`${name}.pads`, { parent: name, group, res, turn: -0.2 }, (c) => {
    for (let i = 0; i < n; i++) {
      const [x, , z] = place(i + m, n + m), q = pad * (0.75 + 0.5 * R(i, 1)), a0 = R(i, 2) * 6.28, s = far ? 6 : 9, y = 0.7 + i * 0.12, E = (j: number, rr = 1, dy = 0): V3 => { const a = a0 + 0.24 + (j / s) * 5.8; return [x + Math.sin(a) * q * rr, y + dy + (rr > 0.9 ? 0.5 : 0), z + Math.cos(a) * q * rr]; };
      for (let j = 0; j < s; j++) { tri(c, [x, y, z], E(j), E(j + 1), j % 3 ? G[i % 2] : mix(G[i % 2], G[2], 0.4)); if (!far) kite(c, E(j), E(j + 1), E(j, 1.03, -1.6), E(j + 1, 1.03, -1.6), G[2]); }
    }
  });
  for (let i = 0; i < m; i++) {
    const [x, , z] = place(i, n + m), q = r * (1 - 0.25 * R(i, 4) * (i ? 1 : 0));
    k.pivot(`${name}.f${i}`, { parent: name, group, at: [x, 0, z] });
    k.clay(`${name}.bloom${i}`, { parent: `${name}.f${i}`, group, res, turn: -0.6 }, (c) => {
      // Cups of pointed petals, one in the other, the inner ones paler and more upright.
      for (const [cnt, up, l, tone, off] of (far ? [[7, 30, 1, 0, 0], [5, 62, 1, 0.45, 0.5]] : [[8, 16, 1.05, 0, 0], [7, 42, 1.08, 0.35, 0.5], [5, 68, 1.05, 0.7, 0.2]]) as [number, number, number, number, number][]) for (let j = 0; j < cnt; j++) {
        const a = ((j + off) / cnt) * 6.2832, dir: V3 = [Math.sin(a), 0, Math.cos(a)], u = up * RAD;
        leaf(c, spot([dir[0] * q * 0.16, q * 0.12, dir[2] * q * 0.16], [dir[0] * Math.cos(u), Math.sin(u), dir[2] * Math.cos(u)], [-dir[0] * 0.3, 1, -dir[2] * 0.3 + 0.2]), far ? SHAPE.kite : SHAPE.leaf, q * l, mix(color, 0xfff2ea, tone), { edge: far ? undefined : mix(color, 0x5a1a40, 0.6), line: 0.5, fold: -0.15, droop: -0.12, wide: 1.35 });
      }
      lump(c, [0, q * 0.42, 0], [q * 0.2, q * 0.16, q * 0.2], 0xf0bc3c, 6, 2);
    });
  }
  return name;
}
/** Small flowers and blades strewn over ground: `n` of each kind in a rect [x0, z0, x1, z1] on `ground`. One mesh, a few triangles each. */
export function meadow(k: Kit, name: string, o: PlantOpts & { rect?: readonly [number, number, number, number]; n?: number; blades?: number; colors?: readonly number[]; size?: number; ground?: (x: number, z: number) => number; /** Where they may grow. */ keep?: (x: number, z: number) => boolean } = {}): string {
  const { seed = 1, rect: [x0, z0, x1, z1] = [-100, -60, 100, 40], n = 30, blades = 30, colors = [0xfffaf0, 0xf4c83e, 0xdc3a32], size = 3, ground: g = () => 0, keep = () => true, greens: G = GREENS.leaf, wind = 1, res = 1 } = o, R = (i: number, q: number) => hash(i, q, seed);
  return k.clay(name, { ...split(o), group: o.group ?? name, res, turn: -0.3, shadow: false, ink: false, ...(wind ? { wave: { from: [0, 0, 0], along: [(x1 - x0) * 2, size * 2, 0], amp: [size * 0.22 * wind, 0, 0], cycles: 2, waves: 4 } } : {}) }, (c) => {
    for (let i = 0; i < n + blades; i++) {
      const x = x0 + (x1 - x0) * R(i, 1), z = z0 + (z1 - z0) * R(i, 2), y = g(x, z), s = size * (0.75 + 0.5 * R(i, 3));
      if (!keep(x, z)) continue;
      if (i >= n) { for (const [q, e] of [[-0.5, 1.7], [0.05, 2.5], [0.55, 1.9]] as const) leaf(c, spot([x + q * s * 0.4, y - 0.3, z], [q, 1, 0.1]), SHAPE.slim, s * e, G[(i + (q > 0 ? 1 : 0)) % 3], { wide: 1.3 }); continue; }
      const h = s * (1.6 + 1.2 * R(i, 4)), col = colors[i % colors.length], top: V3 = [x + (R(i, 5) - 0.5) * s, y + h, z];
      kite(c, [x - 0.35, y - 0.3, z], [x + 0.35, y - 0.3, z], add(top, [-0.3, 0, 0]), add(top, [0.3, 0, 0]), G[1]); leaf(c, spot([x, y + h * 0.2, z], [i % 2 ? 0.8 : -0.8, 0.7, 0.3]), SHAPE.kite, s * 1.1, G[i % 2]);
      for (let j = 0; j < 5; j++) leaf(c, spin(spot(add(top, [0, 0, 0.3]), [0, 1, 0], [0, 0.6, 1]), j * 72 + i * 20), SHAPE.kite, s * 0.85, col, { wide: 1.9, droop: 0, fold: 0 });
      leaf(c, spot(add(top, [0, -s * 0.28, 0.8])), SHAPE.kite, s * 0.55, mix(col, i % 3 === 1 ? 0x7a4420 : 0xe0952c, 0.8), { wide: 1.9, droop: 0, fold: 0 });
    }
  });
}
/** Three drawings of a small flame, cut with few cuts: the parts are named like those of `flame`, so `burn` runs them. */
const TONGUES: readonly (readonly P2[])[] = [
  [[-0.16, 0], [-0.36, 0.16], [-0.36, 0.52], [-0.18, 0.4], [-0.1, 0.72], [0.06, 1], [0.1, 0.62], [0.2, 0.42], [0.36, 0.68], [0.36, 0.2], [0.16, 0]],
  [[-0.16, 0], [-0.36, 0.2], [-0.28, 0.72], [-0.12, 0.44], [-0.06, 0.7], [-0.02, 0.96], [0.14, 0.6], [0.2, 0.32], [0.4, 0.48], [0.36, 0.18], [0.16, 0]],
  [[-0.16, 0], [-0.38, 0.14], [-0.42, 0.42], [-0.2, 0.32], [-0.08, 0.6], [0.08, 0.88], [0.12, 0.5], [0.18, 0.5], [0.28, 0.8], [0.38, 0.24], [0.16, 0]],
];
const tongue = (c: Clay, j: number, h: number): void => { ([[1, 0.05, 0xd83c2a], [0.68, 0.08, 0xf68b2c], [0.38, 0.11, 0xffe07a]] as const).forEach(([s, d, col]) => c.prism(TONGUES[(j + (s < 0.5 ? 1 : 0)) % 3].map(([x, y]): P2 => [x * h * 0.95 * s, y * h * s]), 'z', -h * d, h * d, col)); };
/** The Tree of Life behind Adam (major-06): a dark forked stem with twelve flames for leaves. Animate it with `burnTree`. h 150. */
export function flameTree(k: Kit, name: string, o: PlantOpts & { bark?: number; n?: number; size?: number } = {}): string {
  const { seed = 1, h = 150, w = h * 0.42, bark = 0x4a5a34, n = 12, size = h * 0.15 } = o, group = o.group ?? name, tips: V3[] = [];
  k.pivot(name, split(o));
  k.clay(`${name}.trunk`, { parent: name, group, res: o.res ?? 1.2, turn: 0.2 }, (c) => {
    const S = (u: number): V3 => curve([[0, -2, 0], [w * 0.1, h * 0.3, 0], [-w * 0.06, h * 0.62, 0], [0, h * 0.86, 0]], u * 3);
    stem(c, [S(0), S(0.33), S(0.66), S(1)], [h * 0.028, h * 0.02, h * 0.014, h * 0.008], bark, { n: 5, steps: 3 });
    tips.push(S(1));
    for (let i = 0; i < n - 1; i++) { const u = 0.2 + 0.74 * (i / (n - 1)), s = i % 2 ? 1 : -1, p = S(u), q: V3 = [p[0] + s * w * (0.46 - 0.24 * u) * (0.85 + 0.3 * hash(i, 1, seed)), p[1] + h * 0.055, (hash(i, 2, seed) - 0.4) * w * 0.3]; stem(c, [p, [(p[0] + q[0]) / 2, p[1] + h * 0.004, q[2] * 0.6], q], [h * 0.011, h * 0.009, h * 0.007], bark, { n: 4 }); tips.push(q); for (const e of [-1, 1]) leaf(c, spot(add(q, [0, -h * 0.004, 0]), [e, 0.7, 0.2]), SHAPE.kite, h * 0.05, GREENS.leaf[e > 0 ? 1 : 0], { edge: GREENS.leaf[3], line: 0.6 }); }
  });
  tips.forEach((p, i) => { const s = size * (0.85 + 0.3 * hash(i, 3, seed)), f = `${name}.flame${i}`; k.pivot(f, { at: [p[0], p[1] - size * 0.04, p[2] + 0.6], parent: name, group: `${group}.fire`, scale: i ? s / size : 1 }); for (let j = 0; j < 3; j++) { const node: NodeOpts = { parent: f, group: `${group}.fire`, shadow: false, ink: 'soft' }; if (i) k.copy(`${f}.${j}`, `${name}.flame0.${j}`, node); else k.clay(`${f}.${j}`, { ...node, res: 0.5 }, (c) => c.glow(4, () => tongue(c, j, size))); } });
  return name;
}
export const burnTree = (r: Rig, name: string, t: number, o: { n?: number; beats?: number } = {}): void => { const { n = 12, beats = 6 } = o; for (let i = 0; i < n; i++) burn(r, `${name}.flame${i}`, t, { beats, phase: ((i * 5) % 12) / 12 / beats }); };

// ================================================================= moving
/** A whole plant bends about its foot: `amp` degrees, `cycles` whole sways per loop, a second small one on top. Call with a held t. */
export function sway(r: Rig, name: string, t: number, o: { amp?: number; cycles?: number; phase?: number } = {}): void {
  const { amp = 2, cycles = 2, phase = 0 } = o; r.turn(name, 0, 0, amp * (wave(t, cycles, phase) + 0.35 * wave(t, cycles * 3, phase * 2)));
}
/** A flower nods: its stem leans and its head follows a little late. */
export function nod(r: Rig, name: string, t: number, o: { amp?: number; cycles?: number; phase?: number } = {}): void {
  const { amp = 3, cycles = 1, phase = 0 } = o; r.turn(name, 0, 0, amp * 0.6 * wave(t, cycles, phase)); r.turn(`${name}.head`, amp * 1.6 * (0.5 - 0.5 * Math.cos(6.2832 * (cycles * t + phase - 0.12))), 0, amp * wave(t, cycles, phase - 0.12));
}
/** Water lilies rise and turn on the swell. */
export function bob(r: Rig, name: string, t: number, o: { flowers?: number; amp?: number; cycles?: number } = {}): void {
  const { flowers: m = 2, amp = 0.8, cycles = 2 } = o; r.move(name, 0, amp * 0.5 * wave(t, cycles)); for (let i = 0; i < m; i++) { r.move(`${name}.f${i}`, 0, amp * wave(t, cycles, i * 0.37)); r.turn(`${name}.f${i}`, 3 * wave(t, cycles, i * 0.37 + 0.2), 0, 3 * wave(t, cycles, i * 0.37)); }
}

// ================================================================= studios
const scene = (build: (k: Kit) => void, tick?: (r: Rig, t: number) => void, loop = 6) => defineScene({ loop, build(k) { k.sky({ stops: [[-0.3, 0xe9e2d2], [0.2, 0xd6dfe2], [1, 0x9cc4d8]] }); k.light({ dir: [-0.5, 0.6, 0.65], tones: 'day', area: { r: 260, at: [0, 90, 0] } }); k.hold(48); build(k); }, tick: tick && ((r, t) => tick(r, held(t, 48))), audio: { root: 'C4', scale: 'major', layers: [], events: [] } });
const ground = (k: Kit) => k.land({ rect: [-400, -300, 400, 200], cell: 20, color: 0xa9bd66 });
export const trees = scene((k) => {
  ground(k);
  roundTree(k, 'a', { at: [-110, 0, 0] });
  roundTree(k, 'b', { at: [-20, 0, 0], open: true, h: 110, w: 100, seed: 3 });
  cypress(k, 'c', { at: [40, 0, 0] }); cypress(k, 'c1', { at: [82, 0, 0], kind: 'fir' }); cypress(k, 'c2', { at: [245, 0, 0], kind: 'pine' });
  roundTree(k, 'd', { at: [155, 0, 0], h: 140, w: 96, seed: 5, fruit: [6, 0xf08a34, 5], greens: GREENS.olive });
  roundTree(k, 'e', { at: [-185, 0, -10], h: 60, far: true }); cypress(k, 'f', { at: [-215, 0, 0], h: 70, far: true }); cypress(k, 'g', { at: [-200, 0, -10], h: 60, far: true, seed: 2, kind: 'fir' });
});
export const flowers = scene((k) => {
  ground(k);
  flower(k, 'a', { at: [-110, 0, 0], kind: 'rose', r: 14, h: 60 }); flower(k, 'b', { at: [-70, 0, 0], kind: 'lily', r: 20, h: 70 }); flower(k, 'c', { at: [-20, 0, 0], kind: 'sunflower' }); flower(k, 'd', { at: [35, 0, 0], kind: 'star', r: 12, h: 40 });
  flower(k, 'e', { at: [65, 0, 0], kind: 'daisy', r: 9, h: 34 }); flower(k, 'f', { at: [90, 0, 0], kind: 'poppy', r: 10, h: 44 });
  k.clay('g', { at: [118, 40, 0], group: 'g' }, (c) => grapes(c, spot(), 34)); k.clay('h', { at: [150, 30, 0], group: 'h' }, (c) => { pomegranate(c, spot(), 12, { open: true }); pomegranate(c, spot([-4, 26, -4], [0.4, 1, 0]), 9); });
  flower(k, 'i', { at: [-135, 0, 0], kind: 'rose', r: 6, h: 30, far: true, color: 0xfff4ea });
}, (r, t) => 'abcdef'.split('').forEach((n, i) => nod(r, n, t, { phase: i * 0.17, amp: 5 })));
export const masses = scene((k) => {
  ground(k);
  bush(k, 'a', { at: [-150, 0, 0], w: 110, h: 60, deck: [['rose', 7]] });
  bush(k, 'b', { at: [-20, 0, 0], w: 120, h: 34, d: 24, deck: [['rose', 5], ['lily', 4]], form: 'hedge' });
  bush(k, 'c', { at: [110, 0, 0], w: 110, h: 110, form: 'hedge', shape: 'vine', leaf: 17, deck: [['grapes', 6]], trellis: 0xa87848 });
  garland(k, 'd', [[-90, 130, 0], [-40, 95, 0], [20, 95, 0], [60, 135, 0]], { r: 7, deck: [['rose', [0.2, 0]], ['rose', [0.5, 0.2]], ['rose', [0.8, 0]], ['orange', [0.33, 0.3]], ['orange', [0.4, -0.3]], ['orange', [0.66, 0]], ['star', [0.58, -0.4]], ['star', [0.1, 0]]], part: 0, ties: [0.04, 0.96], leaf: 14 });
  garland(k, 'e', [[-190, 145, 0], [-175, 110, 4], [-190, 80, 0], [-180, 50, 0]], { thin: true, leaf: 13 });
});
export const wreath = scene((k) => {
  const p = Array.from({ length: 13 }, (_, i): V3 => [Math.sin((i / 12) * 6.2832 + 0) * -62, 90 - Math.cos((i / 12) * 6.2832) * 84, 0]);
  garland(k, 'a', p, { r: 8, part: 0.5, ties: [0, 0.5], leaf: 16, wind: 0 }); flameTree(k, 'b', { at: [110, 0, 0], h: 170 });
}, (r, t) => burnTree(r, 'b', t));
export const fields = scene((k) => {
  ground(k); k.water({ y: 0.4, rect: [60, -40, 260, 80], colors: [0x4f9ab8, 0x79bccb, 0xe6f2ee], scale: 4 });
  wheat(k, 'a', { at: [-100, 0, 0], w: 200 }); wheat(k, 'a2', { at: [-310, 0, 0], w: 200, far: true }); waterLily(k, 'b', { at: [120, 0, 10], r: 12 }); waterLily(k, 'c', { at: [185, 0, -10], r: 6, far: true, color: 0xf0c8d0 }); meadow(k, 'd', { rect: [-200, 30, 50, 90], n: 40 });
}, (r, t) => { bob(r, 'b', t); });
export const trees2 = scene((k) => {
  ground(k);
  shadeTree(k, 'a', { at: [-150, 0, 0], h: 120, w: 150 }); bareTree(k, 'b', { at: [0, 0, 0] }); palm(k, 'c', { at: [120, 0, 0] });
});
// ---- as on the card: only the plants, to be laid beside the scan
const onCardView = (build: (k: Kit) => void, sky: number, tick?: (r: Rig, t: number) => void, h = 341) => defineScene({ loop: 8, build(k) { k.sky({ stops: [[0, sky]] }); k.light({ dir: [-0.5, 0.7, 0.6], tones: 'day', area: { r: 240, at: [0, 120, 0] } }); k.world({ eye: [0, h / 2, 760], at: [0, h / 2, 0], fit: [208, h] }); k.hold(64); build(k); }, tick: tick && ((r, t) => tick(r, held(t, 64))), audio: { layers: [] } });
export const asMajor1 = onCardView((k) => {
  garland(k, 'top', [[-118, 330, 0], [-60, 344, 0], [0, 348, 0], [60, 344, 0], [118, 326, 0]], { r: 11, leaf: 15, part: 0.5, deck: [['rose', [0.3, 0.4], 10], ['rose', [0.72, 0.3], 9], ['rose', [0.12, 0], 9], ['rose', [0.9, 0.1], 9], ['rose', [0.52, -0.6], 7]] });
  garland(k, 'left', [[-98, 332, 4], [-93, 300, 6], [-97, 268, 6], [-92, 244, 4]], { thin: true, leaf: 15, deck: [['rose', [0.35, 0], 7], ['rose', [0.96, 0], 5]] });
  garland(k, 'right', [[92, 332, 4], [86, 292, 6], [94, 250, 6], [86, 210, 4]], { thin: true, leaf: 15, seed: 3, deck: [['rose', [0.3, 0], 8], ['rose', [0.85, 0], 5]] });
  bush(k, 'bed', { at: [0, -8, 30], w: 226, h: 58, d: 26, form: 'hedge', seed: 2, leaf: 14, deck: [['rose', [-62, 22], 10], ['rose', [-2, 66], 11], ['rose', [66, 48], 9], ['rose', [-28, 8], 8], ['rose', [96, 30], 6], ['lily', [-84, 44], 15], ['lily', [-14, 36], 17], ['lily', [30, 52], 18], ['lily', [18, 18], 14]] });
}, 0xf5dc55);
export const asMajor3 = onCardView((k) => {
  k.land({ rect: [-500, -700, 500, 0], cell: 20, color: 0xb9ab6a, height: (_x, z) => 60 - z * 0.1 });
  [[-150, 120], [-128, 150], [-108, 130], [78, 150], [104, 176], [126, 190], [142, 184]].forEach(([x, h], i) => cypress(k, `f${i}`, { at: [x, 98, -300 - (i % 3) * 30], h, kind: 'fir', seed: i, greens: GREENS.pine, w: h * 0.3 }));
  roundTree(k, 'round', { at: [74, 110, -160], h: 116, w: 66, greens: GREENS.olive });
  wheat(k, 'wheat', { at: [0, 2, 40], w: 220, h: 62, d: 50, rows: 5 });
}, 0xf5dc55);
export const asCups4 = onCardView((k) => {
  k.land({ rect: [-500, -700, 500, 60], cell: 20, color: 0x7f9a55, height: (x, z) => 20 + 70 * Math.exp(-(((x - 60) / 90) ** 2)) - z * 0.05 });
  shadeTree(k, 'tree', { at: [30, 106, -60], h: 196, w: 230, r: 18, n: 8 });
}, 0x84c4dc, undefined, 366);
export const asPentacles9 = onCardView((k) => {
  k.land({ rect: [-500, -700, 500, 60], cell: 20, color: 0xd8b458 });
  roundTree(k, 'a', { at: [-104, 180, -200], h: 138, w: 58, trunk: 0.32, greens: GREENS.olive }); roundTree(k, 'b', { at: [104, 180, -200], h: 138, w: 58, trunk: 0.32, seed: 4, greens: GREENS.olive });
  bush(k, 'l', { at: [-72, 20, -40], w: 90, h: 200, d: 24, form: 'hedge', shape: 'vine', leaf: 20, greens: GREENS.olive, deck: [['grapes', 5, 24, 0x7a2c3c]], trellis: 0x8a5a38 });
  bush(k, 'r', { at: [80, 20, -40], w: 84, h: 200, d: 24, form: 'hedge', shape: 'vine', leaf: 20, seed: 5, greens: GREENS.olive, deck: [['grapes', 7, 24, 0x7a2c3c]], trellis: 0x8a5a38 });
}, 0xf5dc55, undefined, 366);
export const asMajor19 = onCardView((k) => {
  ([[-90, 128, 17], [-60, 122, 17], [-22, 124, 18], [90, 86, 16]] as const).forEach(([x, h, r], i) => flower(k, `s${i}`, { kind: 'sunflower', at: [x, 60, -30], h, r, lean: i % 2 ? 0.04 : -0.04, seed: i, leaves: 5, face: [0.2 - 0.1 * i, 0.2, 1] }));
  bush(k, 'leaves', { at: [0, 102, -44], w: 230, h: 46, d: 16, form: 'hedge', shape: 'heart', leaf: 22 });
}, 0x86c5dd, (r, t) => { for (let i = 0; i < 4; i++) nod(r, `s${i}`, t, { phase: i * 0.21 }); });
export const asCups1 = onCardView((k) => {
  k.tilt(6); k.water({ y: 0, rect: [-600, -900, 600, 60], colors: [0x24506c, 0x3a7390, 0xbfe0e4], scale: 5 });
  ([[-70, -20, 11, 5, 1], [64, -40, 10, 6, 2], [-10, -160, 9, 5, 1], [90, -240, 9, 5, 2], [-96, -260, 9, 5, 1], [10, 24, 12, 3, 1]] as const).forEach(([x, z, r, n, flowers], i) => waterLily(k, `l${i}`, { at: [x, 0, z], r, n, flowers, seed: i, w: 90, far: z < -200, color: 0xe2506a }));
}, 0xb8aab2, (r, t) => { for (let i = 0; i < 6; i++) bob(r, `l${i}`, t, { flowers: [1, 2, 1, 2, 1, 1][i] }); });
export const asWands4 = onCardView((k) => {
  garland(k, 'g', [[-72, 296, 0], [-46, 270, 6], [0, 250, 10], [46, 268, 6], [74, 296, 0]], { r: 13, leaf: 17, part: 0, ties: [0.02, 0.98], deck: [['rose', [0.28, 0.4], 8], ['rose', [0.5, -0.5], 10], ['rose', [0.62, 0.3], 9], ['rose', [0.42, 0.2], 8], ['orange', [0.2, 0], 7], ['orange', [0.74, -0.2], 7], ['grapes', [0.55, -1], 20], ['grapes', [0.36, -1], 18]] });
  bow(k, 'b', { at: [-74, 300, 8] }); bow(k, 'b2', { at: [76, 300, 8] });
}, 0xf5dc55, undefined, 366);
export const asMajor21 = onCardView((k) => {
  const p = Array.from({ length: 17 }, (_, i): V3 => { const a = (i / 16) * 6.2832; return [Math.sin(a) * 78, 176 + Math.cos(a) * 128, 0]; });
  garland(k, 'w', p, { r: 9, leaf: 15, part: 0.5, ties: [0, 0.5], loose: 0.15, cover: 1.25, wind: 0, greens: [0x9ac464, 0x6fa04c, 0x4c8246, 0x274534] });
}, 0x9fd0e0);
export const asMajor6 = onCardView((k) => {
  k.land({ rect: [-500, -700, 500, 60], cell: 20, color: 0x8fae5c, height: (_x, z) => 60 - z * 0.06 });
  roundTree(k, 'know', { at: [-82, 62, -30], h: 176, w: 92, trunk: 0.46, seed: 7, fruit: [5, 0xe2622e, 5.5] });
  flameTree(k, 'life', { at: [84, 62, -30], h: 176, w: 66 });
}, 0x86c5dd, (r, t) => burnTree(r, 'life', t));
export const asMajor17 = onCardView((k) => {
  k.land({ rect: [-500, -700, 500, 60], cell: 20, color: 0x7f9f56, height: (x, z) => 40 + 100 * Math.exp(-(((x - 80) / 60) ** 2) - (((z + 120) / 90) ** 2)) });
  roundTree(k, 'tree', { at: [74, 138, -120], h: 74, w: 62, open: true, seed: 5, bark: 0xb7a26a });
  meadow(k, 'm', { rect: [-100, -60, 40, 50], ground: (x, z) => 40 + 100 * Math.exp(-(((x - 80) / 60) ** 2) - (((z + 120) / 90) ** 2)), n: 14, blades: 30, size: 4 });
}, 0x6fb4d4);
export const studio = trees;
