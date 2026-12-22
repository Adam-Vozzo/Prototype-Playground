/**
 * PLACES: stone, church, cloth and hedge for the card worlds. Thrones are in thrones.ts.
 *
 * Sizes are in figure units: a standing person is 120 tall, a seat 36 high. Figures and what they sit on or stand by share
 * one `scale` (about 2.2 where one person fills the card), so put both under the same pivot. Everything stands on y = 0,
 * is centred on x = 0 and faces +z. `(k, name, opts)`; opts take `at rot scale parent group …` as any node, `stone` one of
 * STONE (grey white black rose mauve gold clay) or your own four tones, `res` voxels per unit. Parts are called `<name>.<part>`.
 *
 * Columns, walls, floors
 *   column(kind)   plain 150 · fluted 150 · lotus 156 (major-02; letter 'B' | 'J') · cushion 190 (major-05; `cap` = height of the
 *                  carved capital, 9k triangles) · pier 200 (major-11, square) · cluster 100 (pentacles-03). `h`, `r` = shaft radius
 *   wall           w 160 × h 90 × d 12, a few drawn joints (`joints` 0…1), `teeth` for battlements, `hole` = a drawing cut through
 *   arch           frame round an opening w 70 × h 130, gothic or round. For a door in a wall: wall({ hole: poly(opening(w, h)) }) + arch
 *   steps          n × rise 7, tread 14, going back from z = 0; `landing` depth on top, `carpet`, `round`
 *   bench          slab 62 (swords-02) or block 50 (major-02), 36 high; sit on `<name>.seat`
 *   parapet        wands-02: high block with roses and lilies, low wall (41) to look over, high block (60); front face at z = 0
 *   checkers       floor paint for k.land({ color }): two colours, `size`, `turn` in degrees
 * Church
 *   stainedGlass   60 × 104, foot of the glass at y = 0; kind five (pentacles-05) or saint (swords-04); frame 11 wide; `glow` 0…5
 *   tracery        pentacles-03: opening 150 × 192, two lancets on a pier, three pentacles in the triangle above
 *   nave           bays going back into the dark from z = 0 to −bays × bay, three lit lancets at the end; behind any arch
 * Cloth
 *   veil           major-02: palms and pomegranates, 58 × 146, hangs from y = h; `sway` 2 moves it, for more triangles
 *   hanging        major-11: 84 × 168 slung between two corners at y = h; `color`, `sag`, `sway`
 * Garden
 *   hedgeGate      pentacles-01: opening 46 × 72 in a rose hedge 220 long, 44 high; `roses`, `leafy`
 * Tools for carving and drawing, used by thrones.ts too
 *   block slab carve turned petals kite   ·   outlines: arc opening flat   ·   drawings (Flat): disc stroke star bloom, union minus put
 *
 * Planes that meet are kept apart by paint, since no ink is drawn on a crease: tops are a tone lighter and edges carry a thin light line.
 */
import { poly, type Clay, type P2, type Paint, type V3 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, type Kit, type NodeOpts } from '../engine/kit';

/** One kind of stone: its faces, its tops and dressed edges, drawn joints, and the dark ground behind carvings. */
export interface Stone { base: number; top: number; line: number; dark: number }
export const STONE = {
  grey: { base: 0xbdb0b2, top: 0xe0d6d1, line: 0x7f6c7e, dark: 0x4f4560 },
  white: { base: 0xe2d8d4, top: 0xf6efe6, line: 0xa3929c, dark: 0x6d5f76 },
  black: { base: 0x37314a, top: 0x5a5370, line: 0x857d9c, dark: 0x231f33 },
  rose: { base: 0xc4909a, top: 0xe4b8b6, line: 0x85536a, dark: 0x3d2b42 },
  mauve: { base: 0xa98a97, top: 0xd0b2b7, line: 0x6b4d62, dark: 0x33283e },
  gold: { base: 0xedbd48, top: 0xfbdf82, line: 0xa8622c, dark: 0x6a3a34 },
  clay: { base: 0xdb8248, top: 0xf0a866, line: 0x9a4a34, dark: 0x4a2636 },
} satisfies Record<string, Stone>;
/** Width of a drawn edge: one voxel at the usual sampling. */
export const E = 0.6;

export const node = (o: NodeOpts): NodeOpts => { const n: Record<string, unknown> = {}; for (const q of ['at', 'rot', 'scale', 'parent', 'group', 'ink', 'pop', 'shadow', 'shade', 'turn', 'wave'] as const) if (o[q] !== undefined) n[q] = o[q]; return n as NodeOpts; };
/** Points along an arc, degrees, for outlines. */
export const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 10): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

/** A dressed block by centre x, bottom y, centre z: flat faces, lighter top, a light line along its edges. */
export function block(c: Clay, x: number, y: number, z: number, w: number, h: number, d: number, S: Stone, joints?: (u: number, v: number) => boolean, E = 0.6): void {
  c.box(x, y + h / 2, z, w, h, d, 0, (a, b, q) => {
    const X = w / 2 - Math.abs(a - x), Y = y + h - b, Z = d / 2 - Math.abs(q - z);
    if (Y < E || (X < E && Z < E)) return S.top;
    return joints && Math.min(X, Z) < E * 2 && joints(X < Z ? q - z : a - x, b - y) ? S.line : S.base;
  });
}
/** Is this point of a drawing on an edge that faces up, where the light catches it? */
const lip = (f: (x: number, y: number) => number, x: number, y: number, w = E) => f(x, y + w) > 0 && f(x, y + 0.4) - f(x, y - 0.4) > 0.5;
/**
 * A flat stone with any outline in x, y. `rim` leaves a raised border of that width round a sunken field, `sink` deep, whose
 * colour is `ground` (default: a shade deeper than the stone). `panel` gives the field an outline of its own instead.
 */
export function slab(c: Clay, out: readonly P2[], z0: number, z1: number, S: Stone, o: { rim?: number; sink?: number; ground?: Paint; foot?: number; panel?: readonly P2[] } = {}): void {
  const f = poly(out), field = o.panel && poly(o.panel), { rim = field ? 1 : 0, sink = 2, ground = mix(S.base, S.dark, 0.16) } = o, xs = out.map((p) => p[0]), ys = out.map((p) => p[1]), foot = o.foot ?? Math.min(...ys);
  // The border may be open at the foot, where the seat covers it.
  const inner = field ?? ((x: number, y: number) => Math.max(f(x, Math.max(y, foot + rim)) + rim, foot - y));
  c.prism(out, 'z', z0, z1, (x, y, z, a, b, q) => {
    if (rim) {
      const e = inner(x, y);
      if (e < 0 && z < z1 - sink) return z > z1 - sink - E * 2 ? (typeof ground === 'number' ? ground : ground(x, y, z, a, b, q)) : S.base;
      if (e < E && z > z1 - E) return S.top;
    }
    return lip(f, x, y) || (z > z1 - E && f(x, y) > -E) ? S.top : S.base;
  });
  if (rim) c.cut(() => c.shape([Math.min(...xs), foot, z1 - sink, Math.max(...xs), Math.max(...ys), z1 + 1], (x, y, z) => Math.max(inner(x, y), z1 - sink - z), S.base));
}
/** Something drawn flat: distance to its outline in x, y, negative inside. `poly(points)` is one. */
export type Flat = (x: number, y: number) => number;
export const disc = (cx: number, cy: number, r: number, ry = r): Flat => (x, y) => (Math.hypot((x - cx) / r, (y - cy) / ry) - 1) * Math.min(r, ry);
export const union = (...f: Flat[]): Flat => (x, y) => { let d = 1e9; for (const g of f) d = Math.min(d, g(x, y)); return d; };
export const minus = (f: Flat, g: Flat): Flat => (x, y) => Math.max(f(x, y), -g(x, y));
/** The same drawing somewhere else: moved, scaled, turned (degrees), and mirrored if the scale in x is negative. */
export const put = (f: Flat, x0: number, y0: number, s = 1, turn = 0, flip = 1): Flat => { const C = Math.cos(turn / 57.3), D = Math.sin(turn / 57.3); return (x, y) => { const X = (x - x0) / s, Y = (y - y0) / s; return f((X * C + Y * D) * flip, Y * C - X * D) * s; }; };
/** A brush line through points. */
export const stroke = (p: readonly P2[], w: number): Flat => (x, y) => {
  let d = 1e18;
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], ex = p[i][0] - ax, ey = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1e-9))); d = Math.min(d, (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2); }
  return Math.sqrt(d) - w / 2;
};
export const flat = (n: readonly number[]): P2[] => Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]]);
/** Carving in low relief: a drawing standing out from z0 to z1 inside [x0, y0, x1, y1], its upper edges catching the light. */
export function carve(c: Clay, f: Flat, b: readonly [number, number, number, number], z0: number, z1: number, S: Stone, marks?: Flat): void {
  c.shape([b[0], b[1], z0, b[2], b[3], z1], (x, y, z) => Math.max(f(x, y), z0 - z, z - z1), (x, y) => (marks && marks(x, y) < 0 ? S.dark : lip(f, x, y) ? S.top : S.base));
}
/** Broken courses, as a pen would hint at them: only here and there a joint is drawn. */
export const courses = (len: number, h: number, seed = 0, keep = 0.35) => (u: number, v: number): boolean => {
  const j = Math.floor(v / h), t = v - j * h, i = Math.floor(u / len + (j & 1) * 0.5), s = u / len + (j & 1) * 0.5 - i;
  if (j > 0 && t < E && hash(i, j, seed) < keep) return s > 0.08;
  return s * len < E && t > h * 0.2 && hash(i + 7, j, seed) < keep * 0.8;
};
const letters: Record<string, Flat> = {
  B: union(stroke([[-3, 0], [-3, 11]], 1.9), stroke([[-4.6, 0.6], [1, 0.6], [2.8, 1.6], [2.9, 4], [1.2, 5.6], [-2.6, 5.6]], 1.3), stroke([[-4.6, 10.4], [0.4, 10.4], [2, 9.4], [2, 7], [0.4, 5.6]], 1.3)),
  J: union(stroke([[-1.6, 10.4], [4, 10.4]], 1.3), stroke([[1.4, 10.4], [1.4, 3], [0.6, 1], [-1.4, 0.4], [-3.2, 1.6], [-3.4, 3]], 1.9)),
};
const part = (k: Kit, name: string, n: string, res: number, draw: (c: Clay) => void, o: NodeOpts & { back?: boolean } = {}) => k.clay(`${name}.${n}`, { parent: name, res, soft: 0.5, ...o }, draw);
const start = (k: Kit, name: string, o: NodeOpts) => k.pivot(name, node(o));

/** One leaf or petal of two flat triangles: from its foot A by its sides B and C to its tip D. It costs next to nothing, so a hedge can have a thousand. */
export function kite(c: Clay, A: V3, B: V3, C: V3, D: V3, col: number): void {
  const at = (P: V3, Q: V3, t: number): V3 => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t];
  // No thickness; only the first cell is kept, and a grid below zero asks the mesher for no more.
  c.sheet(Object.assign((u: number, v: number) => { const s = Math.min(1, u * 2); return at(at(A, B, s), at(C, D, s), Math.min(1, v * 2)); }, { grid: [-1e6, -1e6] as const }), 1e-9, (u, v) => (u < 0.5 && v < 0.5 ? col : -1));
}
/** Turned stone in flat planes with ruler-straight edges: rings [y, radius], n sides, a face to the front. Open at both ends, so bed them in a block. */
export function turned(c: Clay, rings: readonly P2[], n: number, col: number | ((side: number, ring: number) => number), x = 0, z = 0): void {
  const P = (i: number, j: number): V3 => { const a = ((i - 0.5) / n) * 6.28319; return [x + Math.sin(a) * rings[j][1], rings[j][0], z + Math.cos(a) * rings[j][1]]; };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) kite(c, P(i, j), P(i + 1, j), P(i, j + 1), P(i + 1, j + 1), typeof col === 'number' ? col : col(i, j));
}
/** A crown of pointed petals leaning out from a ring of radius r at height y, in two rows: lotus capitals and cups. */
export function petals(c: Clay, y: number, r: number, l: number, n: number, S: Stone, lean = 18, rows = 2): void {
  for (const [row, turn, h, tilt, out] of ([[1, 0, 0.8, lean + 9, 1.04], [0, 0.5, 1, lean, 0.98]] as const).slice(0, rows)) for (let i = 0; i < n; i++) {
    const w = ((2 * Math.PI * r) / n) * 0.62, H = l * h;
    c.at([0, y, 0], [0, ((i + turn) * 360) / n, 0], () => c.at([0, 0, r * out], [tilt, 0, 0], () => {
      kite(c, [0, -H * 0.12, 0.4], [w, H * 0.3, -0.6], [-w, H * 0.3, -0.6], [0, H, 0], row ? S.top : S.line);
      kite(c, [0, -H * 0.1, 0.9], [w * 0.62, H * 0.3, 0.1], [-w * 0.62, H * 0.3, 0.1], [0, H * 0.74, 0.6], S.base);
    }));
  }
}

// ================================================================= columns
export interface ColumnOpts extends NodeOpts {
  /** plain · fluted · lotus (major-02) · cushion (major-05) · pier (major-11, square) · cluster (pentacles-03) */
  kind?: 'plain' | 'fluted' | 'lotus' | 'cushion' | 'pier' | 'cluster';
  /** Height over all and radius of the shaft. */
  h?: number; r?: number;
  stone?: Stone;
  letter?: 'B' | 'J';
  /** cushion, pier: how high the capital sits; the shaft goes on above it. */
  cap?: number;
  res?: number;
}
/** Two scrolls and a bud: the carving in the half-round faces of the Hierophant's capitals. */
const FOLIAGE = union(poly([[0, -10], [2.6, -6], [2.2, -2], [0, 0.4], [-2.2, -2], [-2.6, -6]]), ...[-1, 1].flatMap((s) => [stroke([[s * 1.6, -9.6], [s * 5.4, -7.4], [s * 6.6, -3.6], [s * 4.8, -1.4]], 1.7), stroke([[s * 6.4, -3.6], [s * 9.6, -4.4], [s * 11.6, -2], [s * 9.6, -0.8]], 1.5)]));
export function column(k: Kit, name: string, o: ColumnOpts = {}): string {
  const { kind = 'plain', stone: S = STONE.grey, res = kind === 'cushion' ? 1.2 : 1.5 } = o, D = { plain: [150, 8], fluted: [150, 9], lotus: [156, 8], cushion: [190, 16], pier: [200, 6.6], cluster: [100, 5.6] }[kind], h = o.h ?? D[0], r = o.r ?? D[1];
  start(k, name, o);
  const round = (c: Clay, rings: readonly (readonly number[])[], p: Paint = S.base, n = 14) => c.plate(rings.map(([y, a]) => [y, a, a]), p, { n, turn: 180 / n });
  const lit = (top: number): Paint => (_x, y) => (y > top - E ? S.top : S.base);
  part(k, name, 'shaft', res, (c) => {
    if (kind === 'lotus') {
      round(c, [[0, r * 1.62], [r, r * 1.62]], lit(r)); round(c, [[r - 0.5, r * 1.36], [r * 1.5, r * 1.36]], lit(r * 1.5));
      round(c, [[r * 1.4, r], [h - 36, r * 0.94]]);
    } else if (kind === 'pier') {
      const w = r * 2; block(c, 0, 0, 0, w + 9, 6, w + 9, S); c.plate([[6, r + 3.6, r + 3.6], [9, r + 3, r + 3], [12, r, r]], S.base, { n: 4, r: 0 }); block(c, 0, 11, 0, w, h - 11, w, S);
      if (o.cap) { c.plate([[o.cap - 5, r, r], [o.cap, r + 3, r + 3]], S.base, { n: 4, r: 0 }); block(c, 0, o.cap, 0, w + 8, 5, w + 8, S); }
    } else if (kind === 'cluster') {
      round(c, [[0, r * 1.7], [4, r * 1.7]], lit(4), 8); round(c, [[3.5, r * 1.45], [7, r * 1.1]], S.base, 8);
      // Four slim shafts bound round a core.
      for (const [x, z] of [[-1, 0], [1, 0], [0, 1], [0, -1], [-0.72, 0.72], [0.72, 0.72]]) turned(c, [[6, r * 0.42], [h - 9, r * 0.42]], 8, S.base, x * r * 0.68, z * r * 0.68);
      round(c, [[6, r * 0.72], [h - 9, r * 0.72]], S.line, 8);
      round(c, [[h - 10, r * 1.2], [h - 8, r * 1.2]], S.base, 10); round(c, [[h - 8, r * 0.98], [h - 4, r * 1.5]], S.base, 10); round(c, [[h - 4, r * 1.65], [h, r * 1.65]], lit(h), 8);
    } else if (kind === 'cushion') {
      const y1 = o.cap ?? 122, a = r * 1.1, y0 = y1 - r * 1.16;
      block(c, 0, 0, 0, r * 2.7, 6, r * 2.7, S, undefined, 1 / res); round(c, [[6, r * 1.26], [10, r * 1.26]], lit(10), 18); round(c, [[10, r * 1.1], [13, r]], S.base, 18);
      round(c, [[12, r], [y0 - 3, r * 0.96]], S.base, 18); round(c, [[y0 - 7, r * 1.08], [y0 - 3, r * 1.08]], lit(y0 - 3), 18);
      // A cube whose lower corners are rounded away leaves a half disc on each face.
      c.shape([-a, y0 - 3, -a, a, y1, a], (x, y, z) => Math.max(Math.abs(x) - a, Math.abs(z) - a, y0 - 3 - y, y - y1, Math.hypot(x, z, y - y1) - a * 1.415), S.base);
      const moon = (x: number, y: number) => Math.max(Math.hypot(x, y) - a * 0.8, y + 1.6);
      for (const q of [0, 90, -90]) c.at([0, y1, 0], [0, q, 0], () => { c.cut(() => c.shape([-a, -a, a - 1.6, a, 0, a + 1], (x, y, z) => Math.max(moon(x, y), a - 1.6 - z), 0)); c.tint(() => c.shape([-a, -a, a - 3, a, 0, a], (x, y, z) => Math.max(moon(x, y) - 0.3, a - 3 - z, z - a + 1), S.dark)); c.at([0, -1.4, 0], 0, () => carve(c, put(FOLIAGE, 0, -0.6, a / 17.6), [-a, -a, a, 0], a - 2, a - 0.3, S)); });
      block(c, 0, y1, 0, a * 2 + 3, 5, a * 2 + 3, S, undefined, 1 / res);
      if (h > y1 + 6) block(c, 0, y1 + 5, 0, a * 2 - 3, h - y1 - 5, a * 2 - 3, S, undefined, 1 / res);
    } else {
      const f = kind === 'fluted', n = f ? 18 : 14;
      block(c, 0, 0, 0, r * 3, r * 0.6, r * 3, S); round(c, [[r * 0.6, r * 1.3], [r * 1.05, r * 1.3]], lit(r * 1.05), n); round(c, [[r, r * 1.12], [r * 1.35, r]], S.base, n);
      if (f) turned(c, [[r * 1.2, r], [h - r * 1.7, r * 0.88]], 28, (i) => (i & 1 ? S.line : S.base)); else round(c, [[r * 1.3, r], [h - r * 1.7, r * 0.88]], S.base, n);
      round(c, [[h - r * 1.9, r * 1.02], [h - r * 1.6, r * 1.02]], S.base, n); round(c, [[h - r * 1.6, r * 0.9], [h - r * 0.6, r * 1.36]], S.base, n); block(c, 0, h - r * 0.6, 0, r * 2.9, r * 0.6, r * 2.9, S);
    }
    if (o.letter) { const z = kind === 'pier' ? r : r * 0.98, y = h * 0.47, L = letters[o.letter], s = r / 8 * 1.3; c.tint(() => c.shape([-r, y, 0, r, y + 13 * s, z + 2], (x, b, e) => Math.max(L(x / s, (b - y) / s) * s, -e), S.line === STONE.black.line ? 0xe4dbd6 : 0x3b3048)); }
  });
  if (kind === 'lotus') {
    const y = h - 38;
    // The bell opens out of a crown of petals and rolls over at its lip.
    part(k, name, 'bell', res, (c) => {
      turned(c, ([[-2, 1], [9, 1.15], [18, 1.6], [25, 2.2], [29, 2.72], [30.4, 3.04], [33, 3.08], [35, 2.8], [35.2, 2.5], [38, 2.5], [38, 0]] as const).map(([a, q]): P2 => [y + a, q * r]), 16, (_i, j) => (j > 5 && j !== 8 ? S.top : S.base));
    });
    part(k, name, 'petals', res, (c) => { petals(c, y - 2, r, r * 2.2, 8, S); round(c, [[y - 4, r * 1.12], [y - 1, r * 1.12]], S.top, 14); });
  }
  return name;
}

// ================================================================= walls, floors, openings
/** The outline of an opening that stands on the floor: `w` wide, `h` to its highest point. */
export function opening(w: number, h: number, kind: 'gothic' | 'round' | 'square' = 'gothic', foot = 0, n = 9): P2[] {
  const a = w / 2;
  if (kind === 'square') return [[-a, foot], [a, foot], [a, h], [-a, h]];
  if (kind === 'round') return [[-a, foot], [a, foot], ...arc(0, h - a, a, a, 0, 180, n * 2)];
  // Two arcs, each struck from beyond the middle.
  const R = w * 0.92, y = h - Math.sqrt(R * R - (R - a) ** 2), top = (Math.acos((R - a) / R) * 180) / Math.PI;
  return [[-a, foot], [a, foot], ...arc(a - R, y, R, R, 0, top, n), ...arc(R - a, y, R, R, 180 - top, 180, n)];
}
export interface WallOpts extends NodeOpts { w?: number; h?: number; d?: number; stone?: Stone; /** How many joints are drawn, 0 … 1. */ joints?: number; seed?: number; /** Teeth along the top: width of each. */ teeth?: number; /** Anything drawn here is a hole through the wall. x from its middle, y from the floor. */ hole?: Flat; res?: number; back?: boolean }
/** Plain masonry with a few drawn courses. Stands on y = 0, front face at z = d / 2. */
export function wall(k: Kit, name: string, o: WallOpts = {}): string {
  const { w = 160, h = 90, d = 12, stone: S = STONE.grey, joints = 0.3, seed = 1, teeth = 0, hole, res = 1.4 } = o, J = courses(24, 10, seed, joints), t = teeth * 0.9, e = Math.max(E, 1 / res);
  // Teeth in whole numbers, one at each end.
  const N = teeth && Math.max(1, Math.round((w / teeth - 1) / 2)), pitch = teeth && w / (N * 2 + 1), rise = (x: number) => (teeth && (Math.floor((x + w / 2) / pitch) & 1) === 0 ? h + t : h);
  start(k, name, o);
  part(k, name, 'wall', res, (c) => {
    c.shape([-w / 2, 0, -d / 2, w / 2, h + t, d / 2], (x, y, z) => {
      const u = teeth ? Math.abs((((x + w / 2) / pitch / 2 + 0.25) % 1 + 1) % 1 - 0.5) * 2 * pitch - pitch / 2 : 0;
      return Math.max(Math.abs(x) - w / 2, Math.abs(z) - d / 2, -y, teeth ? Math.min(y - h, Math.max(y - h - t, u)) : y - h, hole ? -hole(x, y) : -1e9);
    }, (x, y, z) => {
      if ((y > h - e && y < h && rise(x) === h) || y > h + t - e || (w / 2 - Math.abs(x) < e && d / 2 - Math.abs(z) < e)) return S.top;
      if (hole) { const q = hole(x, y); if (q < E && Math.abs(z) > d / 2 - E) return S.top; if (q < 4) return S.base; }
      return d / 2 - Math.abs(z) < E * 2 && y < h - 6 && J(x + w, y) ? S.line : S.base;
    });
  }, { back: o.back });
  return name;
}
export interface ArchOpts extends NodeOpts { kind?: 'gothic' | 'round'; /** The opening. */ w?: number; h?: number; /** Width of its frame, and how deep it stands. */ rim?: number; d?: number; stone?: Stone; res?: number }
/** A stone frame round an opening: an outer order, a sunken one and a light bead between. Put it in a wall or let it stand alone. */
export function arch(k: Kit, name: string, o: ArchOpts = {}): string {
  const { kind = 'gothic', w = 70, h = 130, rim = 11, d = 14, stone: S = STONE.grey } = o, f = poly(opening(w, h, kind, -rim * 2, 7)), res = o.res ?? Math.min(1.6, 130 / w), E = 0.96 / res;
  start(k, name, o);
  part(k, name, 'arch', res, (c) => {
    const ring = (a: number, b: number, z: number, col: Paint) => c.shape([-w / 2 - b, 0, -z, w / 2 + b, h + b * 1.6, z], (x, y, e) => { const q = f(x, y); return Math.max(a - q, q - b, Math.abs(e) - z, -y); }, col);
    const edged = (a: number, b: number, z: number): Paint => (x, y, e) => { const q = f(x, y); return Math.abs(e) > z - E && (q < a + E || q > b - E) ? S.top : S.base; };
    ring(rim * 0.42, rim, d / 2, edged(rim * 0.42, rim, d / 2));
    ring(0, rim * 0.5, d / 2 - 3, (x, y, e) => { const q = f(x, y); return Math.abs(e) > d / 2 - 3 - E && q < E ? S.top : q > rim * 0.42 - 1.1 ? S.dark : S.base; });
    if (kind === 'round') c.tint(() => { for (let a = 0; a <= 180; a += 22.5) c.at([0, h - w / 2, 0], [0, 0, a], () => c.box(w / 2 + rim * 0.72, 0, 0, rim * 0.5, 0.7, d, 0, S.line)); });
  });
  return name;
}
export interface StepsOpts extends NodeOpts { w?: number; /** Rise and tread of each step. */ rise?: number; tread?: number; n?: number; /** Depth of the landing at the top. */ landing?: number; stone?: Stone; /** A runner up the middle. */ carpet?: { w: number; color: number; edge: number }; round?: boolean; res?: number }
/** Steps rising away from the viewer. The front edge of the first is at z = 0; the landing's top is at y = n × rise. */
export function steps(k: Kit, name: string, o: StepsOpts = {}): string {
  const { w = 150, rise = 7, tread = 14, n = 3, landing = 60, stone: S = STONE.grey, carpet, round, res = 1.4 } = o, e = Math.max(E, 1 / res);
  start(k, name, o);
  for (let i = 0; i < n; i++) {
    const z = -i * tread, back = -(n - 1) * tread - landing, W = w - (round ? i * tread * 2 : 0), y = i * rise;
    part(k, name, `step${i}`, res, (c) => {
      const skin = (x: number, up: boolean): number => (carpet && Math.abs(x) < carpet.w / 2 ? (Math.abs(x) > carpet.w / 2 - 3 ? carpet.edge : carpet.color) : up ? S.top : S.base);
      if (round) c.prism([[-W / 2, back], [W / 2, back], ...arc(0, z - W / 2, W / 2, W / 2, 0, 180, 24)], 'y', y, y + rise, (x, a) => skin(x, a > y + rise - e));
      else c.box(0, y + rise / 2, (z + back) / 2, W, rise, z - back, 0, (x, a) => skin(x, a > y + rise - e));
      if (carpet) c.box(0, y + rise / 2 + 0.6, (z + back) / 2 + 0.6, carpet.w, rise, z - back, 0, (x) => skin(x, true));
    });
  }
  return name;
}
/** Floor paint for `k.land({ color })`: squares of two colours, `turn` degrees askew, with a thin joint if `line` is given. */
export const checkers = (a: number, b: number, size = 24, turn = 0, line?: number) => {
  const C = Math.cos(turn / 57.3), D = Math.sin(turn / 57.3);
  return (x: number, z: number): number => { const u = (x * C + z * D) / size, v = (z * C - x * D) / size, i = Math.floor(u), j = Math.floor(v); return line !== undefined && Math.min(u - i, v - j) * size < 0.9 ? line : (i + j) & 1 ? a : b; };
};
/** A stone seat without a back. `block` is the High Priestess's cube; `slab` the Two of Swords' bench, its lid wider than its foot. */
export function bench(k: Kit, name: string, o: NodeOpts & { kind?: 'block' | 'slab'; w?: number; h?: number; d?: number; stone?: Stone; res?: number } = {}): string {
  const { kind = 'slab', w = kind === 'slab' ? 62 : 50, h = 36, d = 34, stone: S = STONE.grey, res = 2 } = o;
  start(k, name, o);
  part(k, name, 'stone', res, (c) => {
    if (kind === 'block') { block(c, 0, 0, 0, w, h - 4, d, S); block(c, 0, h - 4, 0, w + 3, 4, d + 3, S); return; }
    block(c, 0, 0, 0, w - 8, h - 8, d - 4, S);
    // The lid: its under-edge cut back at a slant.
    c.prism([[-w / 2 + 5, h - 10], [w / 2 - 5, h - 10], [w / 2, h - 7], [w / 2, h], [-w / 2, h], [-w / 2, h - 7]], 'z', -d / 2, d / 2, (x, y, z) => (y > h - E || (w / 2 - Math.abs(x) < E && d / 2 - Math.abs(z) < E) ? S.top : S.base));
  });
  k.pivot(`${name}.seat`, { parent: name, at: [0, h + 6, -d / 2 + 11] });
  return name;
}

// ================================================================= church
/** Leads and glass share one dark; the lights are the deck's own red, blue, yellow and green. */
const LEAD = 0x1d1826, GLASS = { red: 0xd8392e, blue: 0x5cb4d4, gold: 0xf4d95a, green: 0x6fae52, white: 0xefe6df, wine: 0x7e2432, stone: 0xa3909c, skin: 0xe9a58c };
/** Five lines of a star inside a circle of radius r. */
export const star = (x: number, y: number, r: number, w: number): Flat => { const p = [0, 2, 4, 1, 3, 0].map((i): P2 => [x + Math.sin(i * 1.25664) * r, y + Math.cos(i * 1.25664) * r]); return stroke(p, w); };
/** The five pentacles in their tree, 60 × 104 from the middle of the foot. */
function fiveGlass(): (x: number, y: number) => number {
  const G = GLASS, coins = [[0, 82], [-12.4, 56.6], [12.4, 56.6], [-12.4, 27.6], [12.4, 27.6]] as const, stars = coins.map(([x, y]) => star(x, y, 11, 1.15));
  const trunk = union(stroke([[0, 4], [0, 72]], 3.4), poly([[-9, 45], [9, 45], [3, 38], [-3, 38]]), poly([[-10, 9.6], [10, 9.6], [3, 3.6], [-3, 3.6]]), poly([[-11, 103], [11, 103], [2, 92], [-2, 92]]));
  const leaf = (x: number, y: number, a: number): Flat => put(disc(0, 0, 3.1, 1.5), x, y, 1, a);
  const leaves = union(...[-1, 1].flatMap((s) => [[14, 73, 40], [19.4, 75, 70], [15.4, 79, 10], [20, 69.4, 20], [14, 88, -50], [11, 95, -70], [21, 13.4, 40], [14, 11.6, 15], [20, 7, -15], [13, 6, 30], [6, 13.4, 60]].map(([x, y, a]) => leaf(s * x, y, s * a))));
  const rose = union(disc(-19, 84, 2.6), disc(19, 84, 2.6)), towers = union(...[-1, 1].map((s) => poly([[s * 13.6, 90], [s * 23, 90], [s * 23, 104], [s * 15, 104]]))), slits = union(...[-1, 1].map((s) => stroke([[s * 19.4, 96], [s * 19.4, 99.6]], 1.4)));
  const row = [G.red, G.gold, G.blue, G.gold, G.red, G.white, G.blue];
  return (x, y) => {
    const X = 30 - Math.abs(x), Y = Math.min(y, 104 - y), e = Math.min(X, Y);
    if (e < 1.4 || (e > 4.6 && e < 6)) return LEAD;
    if (e < 4.6) { const u = X < Y ? y / 11.5 + (x > 0 ? 3 : 0) : x / 11.5 + 9; return u - Math.floor(u) < 0.1 ? LEAD : row[((Math.floor(u) % 7) + 7) % 7]; }
    for (let i = 0; i < 5; i++) { const d = Math.hypot(x - coins[i][0], y - coins[i][1]); if (d < 12.3) return d > 11.2 || stars[i](x, y) < 0 ? LEAD : G.gold; }
    if (Math.abs(y - 41.6) < 0.7 || Math.abs(y - 13) < 0.6 || Math.abs(y - 89.6) < 0.7) return LEAD;
    if (trunk(x, y) < 0) return G.gold;
    if (rose(x, y) < 0) return G.red;
    if (leaves(x, y) < 0) return G.green;
    if (towers(x, y) < 0) return slits(x, y) < 0 ? LEAD : G.stone;
    return (y > 39 && y < 48) || (y > 12 && y < 20 && Math.abs(x) < 8) ? mix(G.blue, LEAD, 0.2) : LEAD;
  };
}
/** The blessing saint and the kneeling man, two lights of 27 × 104 in a mosaic of broken colour. */
function saintGlass(): (x: number, y: number) => number {
  const G = GLASS, bits = [G.red, G.blue, G.green, G.gold, G.wine, G.blue, G.stone, G.gold], size = 7.4;
  const spot = (i: number, j: number): P2 => [(i + 0.2 + 0.6 * hash(i, j, 3)) * size, (j + 0.2 + 0.6 * hash(i, j, 4)) * size];
  const mosaic = (x: number, y: number) => {
    const i = Math.floor(x / size), j = Math.floor(y / size); let a = 1e9, b = 1e9, c = 0;
    for (let q = i - 1; q <= i + 1; q++) for (let r = j - 1; r <= j + 1; r++) { const [px, py] = spot(q, r), d = Math.hypot(px - x, py - y); if (d < a) { b = a; a = d; c = bits[Math.floor(hash(q, r, 9) * 8)]; } else if (d < b) b = d; }
    return b - a < 1.1 ? LEAD : c;
  };
  // Painted from the front backwards: each piece keeps its own line of lead.
  const A: [Flat, number][] = [
    [union(stroke([[-19.4, 84.6], [-18, 84.8]], 0.8), stroke([[-15.4, 84.6], [-14.2, 84.4]], 0.8), stroke([[-17.4, 80.4], [-15.6, 80.4]], 0.7)), LEAD],
    [disc(-17, 83, 4.2, 5.4), G.skin], [union(disc(-17.6, 87, 5.4, 4.4), disc(-21.6, 83, 2, 5)), 0x5a2a26], [disc(-17, 84.6, 10, 10), G.gold],
    [disc(-7.4, 60.6, 3.2, 2.4), G.skin], [poly([[-25, 74], [-10, 76], [-9, 68], [-24, 66]]), G.wine], [poly([[-13, 68], [-6, 63], [-5, 58], [-14, 57]]), G.blue],
    [poly([[-16, 56], [-8, 56], [-6, 34], [-15, 30]]), G.wine], [poly([[-27, 68], [-11, 67], [-9, 40], [-12, 22], [-20, 20], [-27, 34]]), G.white], [poly([[-22, 20], [-5, 22], [-5, 8], [-22, 8]]), G.gold],
  ], B: [Flat, number][] = [
    [union(stroke([[12.2, 55], [13.6, 55]], 0.9), disc(9.4, 40, 1, 5.4)), LEAD], [disc(12.6, 54, 3.6, 4.6), G.skin], [disc(14.6, 56.4, 4.6, 4), 0x3a2430], [disc(8.6, 40, 2.2, 5), G.skin],
    [poly([[10, 48], [19, 49], [25, 40], [24, 27], [12, 28]]), G.red], [poly([[12, 27], [24, 27], [26, 8], [15, 8]]), G.red], [poly([[7, 27], [12, 27], [14, 8], [8, 8]]), G.blue],
    [poly([[11, 78], [19, 78], [19, 88], [11, 88]]), G.gold], [poly([[7, 74], [23, 74], [23, 96], [18.4, 96], [18.4, 93], [12, 93], [12, 96], [7, 96]]), G.white],
  ];
  return (x, y) => {
    if (Math.min(30 - Math.abs(x), y, 104 - y) < 1.4 || Math.abs(x) < 2.4 || Math.abs(y - 72) < 0.7) return LEAD;
    for (const [f, col] of x < 0 ? A : B) { const d = f(x, y); if (d < 0) return col; if (d < 0.9 && col !== LEAD) return LEAD; }
    return mosaic(x, y);
  };
}
export interface WindowOpts extends NodeOpts {
  /** five (pentacles-05) · saint (swords-04) */
  kind?: 'five' | 'saint';
  /** Width of the stone frame round the glass (60 × 104), and how deep it is set in: 0 leaves the glass alone. */
  frame?: number; deep?: number; stone?: Stone;
  /** 0 painted like the rest … 5 shines in the dark. */
  glow?: number;
  res?: number;
}
/** A stained-glass window, 60 × 104 clear, the foot of the glass at y = 0, its face at z = 0. The frame stands `deep` in front of it, with a sloping sill. */
export function stainedGlass(k: Kit, name: string, o: WindowOpts = {}): string {
  const { kind = 'five', frame: F = 11, deep = 9, stone: S = STONE.grey, glow = 3, res = 1.7 } = o, paint = kind === 'five' ? fiveGlass() : saintGlass();
  start(k, name, o);
  part(k, name, 'glass', res, (c) => c.glow(glow, () => c.box(0, 52, -1, 60, 104, 2, 0, (x, y) => paint(x, y))), { ink: false });
  if (!F) return name;
  part(k, name, 'frame', 1.4, (c) => {
    const ring = (a: number, b: number, z: number) => c.shape([-30 - b, -b, -3, 30 + b, 104 + b, z], (x, y, e) => { const q = Math.max(Math.abs(x) - 30, -y, y - 104); return Math.max(a - q, q - b, -3 - e, e - z); }, (x, y, e) => { const q = Math.max(Math.abs(x) - 30, -y, y - 104); return e > z - 0.8 && (q < a + 0.8 || q > b - 0.8) ? S.top : a === 0 ? S.line : S.base; });
    ring(0, F * 0.3, deep * 0.35); ring(F * 0.3, F * 0.62, deep * 0.7); ring(F * 0.6, F, deep);
    // The sill: it slopes out so the rain runs off.
    c.prism([[-3, 0], [deep * 0.4, -0.4], [deep + 3, -F * 0.8], [deep + 3, -F - 3], [-3, -F - 3]], 'x', -30 - F - 2, 30 + F + 2, (_x, y, z) => (z < deep + 2.4 && y > -F * 0.8 ? S.top : S.base));
  });
  return name;
}
/**
 * The mason's great arch (pentacles-03): opening 150 wide, 192 high, two lancets on a clustered pier, and over them the
 * curved triangle with three pentacles and a carved rose below it. Stone faces z = +4; the hollows are dark.
 */
export function tracery(k: Kit, name: string, o: NodeOpts & { stone?: Stone; dark?: number; res?: number; /** Leave the frame of the great arch out. */ frame?: boolean } = {}): string {
  const { stone: S = STONE.grey, dark = 0x2a2236, res = 1.4 } = o, great = poly(opening(150, 192, 'gothic', -20, 7)), lancet = poly(opening(63, 133, 'gothic', -20, 6));
  start(k, name, o);
  const bend = (a: P2, m: P2, b: P2, n = 9): P2[] => Array.from({ length: n }, (_, i) => { const t = i / n, u = 1 - t; return [a[0] * u * u + 2 * m[0] * u * t + b[0] * t * t, a[1] * u * u + 2 * m[1] * u * t + b[1] * t * t]; });
  const field = poly([...bend([-37, 137], [0, 125], [37, 137]), ...bend([37, 137], [28, 165], [0, 185]), ...bend([0, 185], [-28, 165], [-37, 137])]);
  const rings = [[0, 163.4], [-14.6, 145.2], [14.6, 145.2]] as const, rose = put(bloom(6.6, 5, 0.3), 0, 118.6), low = poly([[-19, 127], [19, 127], [0, 99]]);
  const inside = (x: number, y: number) => Math.min(field(x, y) + 3, low(x, y) + 1);
  const lace = union(...rings.flatMap(([x, y]) => [((a: number, b: number) => Math.abs(Math.hypot(a - x, b - y) - 10) - 1.1) as Flat, star(x, y, 9.6, 1.25)]), (x, y) => Math.abs(Math.hypot(x, y - 147.6) - 3.4) - 0.7, stroke([[0, 144.4], [0, 150.8]], 0.9), stroke([[-3.2, 147.6], [3.2, 147.6]], 0.9),
    stroke([[0, 144], [0, 134]], 1.4), stroke([[-23.6, 140.6], [-29, 139]], 1.4), stroke([[23.6, 140.6], [29, 139]], 1.4), stroke([[-9, 155], [-11, 154]], 1.6), stroke([[9, 155], [11, 154]], 1.6),
    rose, stroke([[0, 112], [0, 103]], 1), ...[-1, 1].map((s) => put(disc(0, 0, 4, 1.5), s * 9, 122, 1, s * 24)));
  part(k, name, 'plate', res, (c) => {
    const body = (x: number, y: number) => Math.max(great(x, y), -lancet(x - 38.5, y), -lancet(x + 38.5, y), (Math.abs(x) < 40 ? 79 : 0) - y);
    c.shape([-76, 0, -5, 76, 193, 4], (x, y, z) => Math.max(body(x, y), Math.abs(z + 0.5) - 4.5), (x, y, z) => {
      const l = Math.min(lancet(x - 38.5, y), lancet(x + 38.5, y)), f = field(x, y);
      return z < 3 ? S.base : l < 0.9 || (f > -3.9 && f < -3) ? S.top : (l > 3 && l < 3.8) || (f > 0.6 && f < 1.4) || (low(x, y) > 1.6 && low(x, y) < 2.4 && l > 3.8 && f > 1.4) ? S.line : S.base;
    });
    c.cut(() => c.shape([-40, 96, 0, 40, 188, 5], (x, y, z) => Math.max(inside(x, y), -z), dark));
    c.tint(() => c.shape([-40, 96, -2, 40, 188, 1], (x, y, z) => Math.max(inside(x, y), z - 1, -2 - z), dark));
    c.shape([-36, 98, -0.6, 36, 184, 2.8], (x, y, z) => Math.max(lace(x, y), inside(x, y) - 1, -0.6 - z, z - 2.8), (x, y) => (rose(x, y) < 0 && Math.hypot(x, y - 118.6) < 1.8 ? dark : S.top));
  });
  column(k, `${name}.pier`, { parent: name, kind: 'cluster', h: 80, r: 5.4, stone: S });
  if (o.frame !== false) arch(k, `${name}.arch`, { parent: name, w: 150, h: 192, rim: 11, d: 18, stone: S });
  return name;
}
/** A flower of n petals. */
export const bloom = (r: number, n: number, deep = 0.35): Flat => (x, y) => { const a = Math.abs((((Math.atan2(y, x) / 6.2832) * n + 0.5) % 1 + 1) % 1 - 0.5) * 2; return (Math.hypot(x, y) - r * (1 - deep * a ** 1.4)) * 0.7; };
/**
 * What lies behind a church arch: bays of piers and pointed ribs going back into the dark, each a shade deeper, with a
 * lit lancet at the far end. `w` between the piers, `h` to the crown; it runs from z = 0 to −bays × bay.
 */
export function nave(k: Kit, name: string, o: NodeOpts & { w?: number; h?: number; bays?: number; bay?: number; stone?: Stone; /** What the far end sinks into. */ dark?: number; light?: number; res?: number } = {}): string {
  const { w = 110, h = 170, bays = 4, bay = 60, stone: S = STONE.grey, dark = 0x2a2236, light = 0xf4d95a, res = 0.6 } = o;
  start(k, name, o);
  for (let i = 0; i < bays; i++) {
    const t = 0.3 + (0.62 * i) / bays, T: Stone = { base: mix(S.base, dark, t), top: mix(S.top, dark, t), line: mix(S.line, dark, t), dark };
    part(k, name, `bay${i}`, res, (c) => {
      const f = poly(opening(w, h, 'gothic', -20, 4));
      c.shape([-w / 2 - 14, 0, -5, w / 2 + 14, h + 16, 5], (x, y, z) => { const q = f(x, y); return Math.max(-q, q - 12, Math.abs(z) - 5, -y); }, (x, y, z) => { const q = f(x, y); return z > 3.6 && q < 1.6 ? T.top : T.base; });
      for (const s of [-1, 1]) { block(c, s * (w / 2 + 6), 0, 0, 17, 8, 15, T); block(c, s * (w / 2 + 6), h * 0.42, 0, 16, 4, 14, T); }
      // The aisle wall and the web of the vault, closing the bay behind.
      const g = poly(opening(w + 22, h + 11, 'gothic', -20, 4));
      c.shape([-w / 2 - 15, 0, -bay - 4, w / 2 + 15, h + 16, -4], (x, y, z) => { const q = g(x, y); return Math.max(-q, q - 3.4, -bay - 4 - z, z + 4, -y); }, mix(T.base, dark, 0.35));
    }, { at: [0, 0, -i * bay - 6], group: `${name}.bay${i}` });
  }
  part(k, name, 'end', 1, (c) => {
    const l = poly(opening(20, 62));
    c.box(0, h / 2, -2, w + 40, h + 30, 4, 0, dark);
    c.glow(4, () => { for (const [x, y, s] of [[0, h * 0.4, 1.15], [-26, h * 0.4, 0.9], [26, h * 0.4, 0.9]]) { const m = put(l, x, y, s); c.shape([x - 14, y - 1, -1, x + 14, y + 76 * s, 1.4], (a, b, z) => Math.max(m(a, b), -1 - z, z - 1.4), (a, b) => (Math.abs(a - x) < 0.9 || (((b - y) % 12) + 12) % 12 < 1.4 ? dark : light)); } });
  }, { at: [0, 0, -bays * bay - 8], ink: false });
  return name;
}

// ================================================================= cloth between pillars
export interface ClothOpts extends NodeOpts { w?: number; h?: number; /** How far the middle of the top edge hangs down. */ sag?: number; /** Cloth moves in the air by this much, for about twice the triangles; 0 = still. */ sway?: number; res?: number }
const swaying = (h: number, sway: number, z = 1): NodeOpts => (sway ? { wave: { from: [0, h, 0], along: [0, -h, 0], amp: [sway * 0.3, 0, sway * z], cycles: 1, waves: 0.8 } } : {});
/** The veil of the High Priestess (major-02): palms and split pomegranates on dark leaves. Hangs from y = h to 0, top edge a shallow swag. */
export function veil(k: Kit, name: string, o: ClothOpts = {}): string {
  const { w = 58, h = 146, sag = 4, sway = 0, res = 1.2 } = o, ground = 0x37304e, pale = 0x857a98, green = 0x5c9a58, leaf = 0x3d7050, gold = 0xf4d35c, red = 0xb52a30, deep = 0x5e1a2a;
  const fruit = (x: number, y: number, s: number, a: number): ((X: number, Y: number) => number) => {
    const F = (f: Flat) => put(f, x, y, s, a), skin = F(union(disc(0, 0, 8.2, 7.6), poly([[-3, 6.6], [-3.6, 11], [-1.2, 9], [0, 11.6], [1.2, 9], [3.6, 11], [3, 6.6]]))), flesh = F(poly([[0, 6.6], [3.6, 2.6], [4.4, -1.6], [2.4, -5.2], [-2.4, -5.2], [-4.4, -1.6], [-3.6, 2.6]]));
    const seeds = F((X, Y) => { const v = Math.floor(Y / 2.3), u = X / 2.4 + (v & 1) * 0.5; return Math.hypot((u - Math.floor(u) - 0.5) * 2.4, Y - (v + 0.5) * 2.3) - 0.95; });
    return (X, Y) => { const d = skin(X, Y); if (d > 0.9) return -1; if (d > 0) return ground; const e = flesh(X, Y); return e < -0.7 ? (seeds(X, Y) < 0 ? red : deep) : e < 0 ? deep : gold; };
  };
  const palm = (x: number, y: number, s: number): ((X: number, Y: number) => number) => {
    const fr = union(...[-1, 1].flatMap((q) => [[-30, 11.6], [4, 12.4], [38, 11], [68, 9]].map(([a, l]) => put(poly([[0, -1.6], [l * 0.5, -2.2], [l, -3], [l * 0.6, 1.9], [0, 1.6]]), x, y, s, q > 0 ? a : -a, q)))), stem = stroke([[x, y - 1], [x, y - 17 * s]], 2.8 * s), bud = put(disc(0, 4, 1.7, 6), x, y, s);
    return (X, Y) => (bud(X, Y) < 0 ? gold : fr(X, Y) < 0 ? green : stem(X, Y) < 0 ? (((Y % 3) + 3) % 3 < 1 ? gold : leaf) : -1);
  };
  const things = [fruit(0, h - 24, 1.25, 0), ...[-1, 1].flatMap((s) => [palm(s * 17.6, h - 21, 1.1), fruit(s * 19, h - 53, 1.16, s * -14), palm(s * 16.4, h - 74, 1.15), fruit(s * 19, h - 107, 1.16, s * -14), palm(s * 16.4, h - 127, 1.05)]), fruit(0, h - 90, 1.16, 0)];
  const paint = (x: number, y: number) => {
    if (w / 2 - Math.abs(x) < 1.3) return 0x6cb4d6;
    for (const f of things) { const c = f(x, y); if (c >= 0) return c; }
    // Leaves in the ground, two by two.
    const j = Math.floor(y / 6.4), q = x / 7.4 + (j & 1) * 0.5, i = Math.floor(q), a = (hash(i, j, 5) * 70 + (i & 1 ? 100 : 10)) / 57.3, X = (q - i - 0.5) * 7.4, Y = y - (j + 0.5) * 6.4;
    return ((X * Math.cos(a) + Y * Math.sin(a)) / 2.8) ** 2 + ((Y * Math.cos(a) - X * Math.sin(a)) / 1.1) ** 2 < 1 ? pale : ground;
  };
  start(k, name, o);
  const top = (x: number) => h - sag * (1 - (2 * x / w) ** 2);
  part(k, name, 'cloth', res, (c) => c.sheet((u, v) => { const x = (u - 0.5) * w; return [x, top(x) * (1 - v), 1.6 * Math.cos(u * 12.566)]; }, 1.1, (u, v) => { const x = (u - 0.5) * w, y = top(x) * (1 - v); return top(x) - y < 1.4 ? 0x6cb4d6 : paint(x, y); }), { turn: 0.02, ...swaying(h, sway) });
  return name;
}
/** The hanging behind Justice (major-11): heavy cloth slung from two corners, its folds falling from them. Top corners at y = h, foot at 0. */
export function hanging(k: Kit, name: string, o: ClothOpts & { color?: number; folds?: number } = {}): string {
  const { w = 84, h = 168, sag = 26, sway = 0, color = 0x9c3350, folds = 4, res = 0.8 } = o, deep = mix(color, 0x2e1238, 0.42), top = (a: number) => h - sag * (1 - a * a);
  // Pleats fan out from the corners, q counts them inward from the edge; between them the cloth hangs in chains.
  const pleat = (a: number, down: number) => ((1 - Math.abs(a)) / Math.min(1, (down + 1) / 110) ** 0.62) * folds, frac = (v: number) => v - Math.floor(v);
  start(k, name, o);
  part(k, name, 'cloth', res, (c) => c.sheet((u, v) => {
    const a = u * 2 - 1, y = top(a) * (1 - v), q = pleat(a, top(a) - y);
    return [(a * w) / 2, y, q < folds ? Math.sin(q * 6.283) * 2.4 * v * v : 0];
  }, 1.6, (u, v) => {
    const a = u * 2 - 1, down = top(a) * v, q = pleat(a, down), t = down / (1 - a * a * 0.9);
    if (q < folds) return frac(q) > 0.56 && down > 10 ? deep : color;
    return (t > 13 && t < 19) || (t > 34 && t < 42) || (t > 60 && t < 66) ? deep : color;
  }), { turn: 0.02, ...swaying(h, sway) });
  return name;
}

// ================================================================= outdoors
/** Rose hedge leaf by leaf (pentacles-01): a dark mass, leaves standing off it, red roses. The gate is `w` × `h`; clipped wings run to both sides. */
export function hedgeGate(k: Kit, name: string, o: NodeOpts & { w?: number; h?: number; /** Whole width, and the height of the wings. */ span?: number; low?: number; thick?: number; roses?: number; /** Leaves per 100 square units. */ leafy?: number; color?: number; seed?: number; res?: number } = {}): string {
  const { w = 46, h = 72, span = 220, low = 44, thick = 17, roses = 28, leafy = 11, color = 0x4c8246, seed = 1, res = 0.6 } = o, dark = 0x22342f, tints = [mix(color, dark, 0.45), color, mix(color, dark, 0.2), mix(color, 0xe6dc6a, 0.42)], R = (i: number, q: number) => hash(i, q, seed);
  const a = w / 2 + thick / 2, rise = h - w / 2, x0 = a + thick * 0.3, len = span / 2 - x0, r = thick / 2, bow = Math.PI * a, arm = rise * 2 + bow;
  start(k, name, o);
  /** A point of the arch: t from its left foot over the top to its right one, and the way out from its middle. */
  const along = (t: number): [number, number, number] => { const d = t * arm; if (d < rise) return [-a, d, Math.PI]; if (d > arm - rise) return [a, arm - d, 0]; const q = Math.PI - (d - rise) / a; return [Math.cos(q) * a, rise + Math.sin(q) * a, q]; };
  /** The clipped top of the wings: never quite level, climbing toward the gate. */
  const crest = (x: number) => low + 2.6 * Math.sin(x * 0.21 + seed) + 1.6 * Math.sin(x * 0.53) + 13 * Math.max(0, 1 - (Math.abs(x) - x0) / 13) ** 1.6;
  part(k, name, 'mass', res, (c) => {
    c.tube(Array.from({ length: 17 }, (_, i): V3 => { const [x, y] = along(i / 16); return [x, y, 0]; }), Array.from({ length: 17 }, (_, i) => r * (0.86 + 0.16 * R(i, 5))), dark);
    for (const s of [-1, 1]) c.prism([[s * (x0 - 4), 0], ...Array.from({ length: 15 }, (_, i): P2 => { const x = x0 - 4 + ((len + 4) * i) / 14; return [s * x, crest(x) - 2]; }), [s * (span / 2), 0]], 'z', -r * 0.8, r * 0.8, dark);
  });
  /** Something growing at a point of the hedge: n = way out of the leaves, turn = which way it lies. */
  const grow = (c: Clay, i: number, f: () => void): void => {
    if (R(i, 1) < (arm * 1.25) / (arm * 1.25 + len * 2)) {
      const [x, y, q] = along(R(i, 2)), p = (R(i, 3) * 1.24 - 0.62) * Math.PI, out = Math.sin(p) * r, X = x + Math.cos(q) * out, Y = y + Math.sin(q) * out;
      c.at([X, Y, Math.cos(p) * r], [-Math.sin(q) * Math.sin(p) * 60, Math.cos(q) * Math.sin(p) * 70, R(i, 4) * 360], f);
    } else {
      const s = R(i, 5) < 0.5 ? -1 : 1, x = x0 - 2 + R(i, 6) * (len + 2), t = crest(x), v = R(i, 7) * 1.2;
      if (v > 1) c.at([s * x, t - 1, (R(i, 8) * 2 - 0.8) * r * 0.8], [-62 + R(i, 9) * 40, R(i, 10) * 60 - 30, R(i, 4) * 360], f); else c.at([s * x, 1 + v * (t - 1), r * 0.85], [R(i, 9) * 50 - 34, R(i, 10) * 70 - 35, R(i, 4) * 360], f);
    }
  };
  part(k, name, 'leaves', 1, (c) => {
    const n = Math.round(((arm * thick + len * 2 * low) / 100) * leafy);
    for (let i = 0; i < n; i++) grow(c, i, () => { const l = 4.6 + 2.6 * R(i, 11), q = l * 0.32; kite(c, [0, -l * 0.4, 0.2], [q, 0, 0.7], [-q, 0, 0.7], [0, l * 0.6, 1.8], tints[Math.floor(R(i, 12) ** 1.2 * 4)]); });
  }, { turn: 0.02 });
  part(k, name, 'roses', 1, (c) => {
    for (let i = 0; i < roses; i++) grow(c, 9000 + i, () => { const l = 3.4 + 1.2 * R(i, 13); for (const [n, z, s, col] of [[5, 2, 1, 0xd8362e], [5, 2.9, 0.5, 0x8c1f2a]] as const) for (let j = 0; j < n; j++) { const t = (j / n) * 6.283 + (s < 1 ? 0.6 : 0), P = (d: number, e: number, y: number): V3 => [Math.sin(t + e) * d * l * s, Math.cos(t + e) * d * l * s, y]; kite(c, P(0, 0, z), P(0.86, 0.62, z + 0.5), P(0.86, -0.62, z + 0.5), P(1.06, 0, z), col); } });
  }, { turn: 0.02 });
  return name;
}
/** Crossed roses and lilies, 28 × 28 about the middle: which piece is where. */
const crossed = (() => {
  const each = (f: (s: 1 | -1) => Flat): Flat => union(f(1), f(-1));
  const lily = union(poly([[-1.6, 0], [1.6, 0], [2.6, 4], [6.4, 6.6], [3.6, 7], [1.4, 6], [0, 8.4], [-1.4, 6], [-3.6, 7], [-6.4, 6.6], [-2.6, 4]])), rose = bloom(4.2, 5, 0.26), leaf = disc(0, 0, 3.2, 1.3);
  const stems = union(stroke([[-8, 7], [8, -7]], 1.5), stroke([[-8, -7], [8, 7]], 1.5), each((s) => put(leaf, s * 3.4, 7, 1, s * 62)), each((s) => put(leaf, s * 3.4, -7, 1, s * -62)), each((s) => put(leaf, s * 7.6, 1.4, 1, s * 14)), put(poly([[-6, 0], [-2, -3], [0, -6.4], [2, -3], [6, 0], [2, 3], [0, 6.4], [-2, 3]]), 9.4, 8.6), put(poly([[-6, 0], [-2, -3], [0, -6.4], [2, -3], [6, 0], [2, 3], [0, 6.4], [-2, 3]]), -9.4, -8.6));
  const lilies = union(put(lily, -7.4, 5.4, 1, 40), put(lily, 7.4, -5.4, 1, 220)), roses = union(put(rose, 9.4, 8.6), put(rose, -9.4, -8.6)), hearts = union(disc(9.4, 8.6, 1.4), disc(-9.4, -8.6, 1.4));
  return { stems, lilies, roses, hearts };
})();
/**
 * The castle wall a man looks out from (wands-02): a high block to the left with roses and lilies crossed on a panel, a low
 * stretch to look over, a plain high block to the right. Its outer face is at z = −d; low part from x = −low / 2 to low / 2.
 */
export function parapet(k: Kit, name: string, o: NodeOpts & { low?: number; /** Widths of the high blocks. */ left?: number; right?: number; h?: number; dip?: number; d?: number; stone?: Stone; res?: number } = {}): string {
  const { low = 62, left = 44, right = 40, h = 60, dip = 41, d = 18, stone: S = STONE.grey, res = 1.7 } = o, L = -low / 2 - left / 2, P = Math.min(left - 10, 32) / 2, m = h * 0.5, C = crossed;
  start(k, name, o);
  const lid = (c: Clay, x: number, y: number, w: number) => block(c, x, y, -d / 2, w + 2.4, 4.6, d + 2.4, S);
  part(k, name, 'left', res, (c) => {
    block(c, L, 0, -d / 2, left, h - 4.6, d, S, (u, v) => { void u; return v < 6 || v > h - 12 ? ((u % 2.8) + 2.8) % 2.8 < 0.6 && hash(Math.floor(u / 2.8), v < 6 ? 1 : 2) < 0.6 : false; }); lid(c, L, h - 4.6, left);
    const f = (x: number, y: number) => Math.max(Math.abs(x - L), Math.abs(y - m)) - P;
    c.cut(() => c.shape([L - P, m - P, -1.4, L + P, m + P, 1], (x, y, z) => Math.max(f(x, y), -1.4 - z), 0));
    c.tint(() => c.shape([L - P - 1, m - P - 1, -3, L + P + 1, m + P + 1, 1], (x, y, z) => Math.max(f(x, y) - 0.8, -3 - z), (x, y) => (f(x, y) > 0 ? S.line : S.top)));
    const at = (g: Flat) => put(g, L, m, P / 15.4), all = at(union(C.stems, C.lilies, C.roses)), lil = at(C.lilies), ros = at(C.roses), hea = at(C.hearts);
    c.shape([L - P, m - P, -2, L + P, m + P, 0.2], (x, y, z) => Math.max(all(x, y), -2 - z, z - 0.2), (x, y) => (hea(x, y) < 0 ? 0x6a1626 : ros(x, y) < 0 ? 0xd03a30 : lil(x, y) < 0 ? (lil(x, y) > -0.7 ? 0xd2c8d0 : 0xfaf4ea) : 0x2f4a3c));
  });
  part(k, name, 'low', res, (c) => { block(c, 0, 0, -d / 2 - 1, low + 1, dip - 4.6, d - 2, S, courses(20, 9, 4, 0.3)); lid(c, 0, dip - 4.6, low - 1.8); });
  part(k, name, 'right', res, (c) => { block(c, low / 2 + right / 2, 0, -d / 2, right, h - 4.6, d, S, courses(18, 10, 6, 0.24)); lid(c, low / 2 + right / 2, h - 4.6, right); });
  return name;
}

// ================================================================= studios
const room = (sky: number, land: number | ((x: number, z: number) => number), size: number, build: (k: Kit) => void) => defineScene({ loop: 6, build(k) {
  k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.4)], [0.05, mix(sky, 0xffffff, 0.25)], [0.5, sky]] });
  k.light({ dir: [-0.6, 0.66, 0.46], tones: 'day', ink: 0.55, area: { r: 300, at: [0, 130, 0] } });
  k.land({ rect: [-600, -500, 600, 400], color: land });
  k.pivot('card', { scale: size });
  build(k);
}, audio: { layers: [] } });
const P = { parent: 'card' };
export const columns = room(0x9fd0e2, 0xe2c25a, 1.6, (k) => {
  column(k, 'b', { ...P, kind: 'lotus', stone: STONE.black, letter: 'B', at: [-140, 0, 0] }); column(k, 'j', { ...P, kind: 'lotus', stone: STONE.white, letter: 'J', at: [-86, 0, 0] });
  column(k, 'c', { ...P, kind: 'cushion', at: [-28, 0, 0] }); column(k, 'p', { ...P, kind: 'pier', at: [22, 0, 0], cap: 180 }); column(k, 'k', { ...P, kind: 'cluster', at: [54, 0, 0] });
  column(k, 'f', { ...P, kind: 'fluted', at: [90, 0, 0], stone: STONE.white }); column(k, 'o', { ...P, at: [130, 0, 0], stone: STONE.clay });
});
export const stones = room(0x9fd0e2, checkers(0xe8dcd2, 0x4a3f5c, 26, 45), 1.4, (k) => {
  wall(k, 'w', { ...P, w: 220, h: 110, at: [-60, 0, -70], teeth: 14, hole: poly(opening(44, 84)) }); arch(k, 'a', { ...P, w: 44, h: 84, at: [-60, 0, -70] });
  arch(k, 'r', { ...P, w: 60, h: 100, at: [110, 0, -60], kind: 'round', stone: STONE.rose });
  steps(k, 's', { ...P, at: [-70, 0, 70], w: 130, carpet: { w: 46, color: 0xb8322e, edge: 0xf0c24a }, landing: 30 });
  bench(k, 'b1', { ...P, at: [46, 0, 40] }); bench(k, 'b2', { ...P, kind: 'block', at: [116, 0, 40] });
});
export const glass = room(0x3a3450, 0x4a4258, 1.7, (k) => { stainedGlass(k, 'a', { ...P, at: [-50, 26, 0], stone: STONE.rose }); stainedGlass(k, 'b', { ...P, at: [50, 26, 0], kind: 'saint' }); });
export const mason = room(0x3a3450, 0x8a7a80, 1.3, (k) => { tracery(k, 't', { ...P }); wall(k, 'w', { ...P, w: 220, h: 210, at: [0, 0, -2], hole: poly(opening(150, 192)), joints: 0.45 }); nave(k, 'n', { ...P, at: [0, 0, -24], w: 130 }); });
export const cloths = room(0x9fd0e2, 0xe2c25a, 1.5, (k) => {
  veil(k, 'v', { ...P, at: [-66, 0, 0] }); column(k, 'b', { ...P, kind: 'lotus', stone: STONE.black, letter: 'B', at: [-106, 0, 8] }); column(k, 'j', { ...P, kind: 'lotus', stone: STONE.white, letter: 'J', at: [-26, 0, 8] });
  hanging(k, 'h', { ...P, at: [72, 0, 0] }); for (const x of [22, 122]) column(k, `p${x}`, { ...P, kind: 'pier', at: [x, 0, 8] });
});
export const garden = room(0xd8cec8, 0x7fae58, 1.7, (k) => { hedgeGate(k, 'g', { ...P }); });
export const castleWall = room(0xb8d8e2, 0xcfc4c2, 2, (k) => { parapet(k, 'w', { ...P }); });
/** Three cards' worth of building, to judge the parts together. */
export const asMajor02 = room(0x6cb8dc, 0xe8c84c, 1.9, (k) => {
  for (const [q, s, S] of [['B', -1, STONE.black], ['J', 1, STONE.white]] as const) column(k, q, { ...P, kind: 'lotus', stone: S, letter: q, h: 172, r: 8.6, at: [s * 45, 0, 4] });
  veil(k, 'v', { ...P, at: [0, 0, -14], w: 68, h: 160 }); bench(k, 's', { ...P, kind: 'block', at: [0, 0, 18] });
});
export const asMajor05 = room(0xcfc6c6, 0x9a8c92, 1.7, (k) => {
  for (const s of [-1, 1]) column(k, `c${s}`, { ...P, kind: 'cushion', at: [s * 54, 0, -4], cap: 140, h: 210 });
  steps(k, 's', { ...P, at: [0, 0, 76], n: 3, w: 150, landing: 90, carpet: { w: 54, color: 0xb8322e, edge: 0xf0c24a } });
});
export const asMajor11 = room(0xf0dc58, 0xbdb0b2, 1.8, (k) => {
  for (const s of [-1, 1]) column(k, `c${s}`, { ...P, kind: 'pier', r: 9, h: 230, at: [s * 48, 0, 0] });
  hanging(k, 'h', { ...P, w: 84, h: 190, at: [0, 0, -4] });
});
export const studio = columns;
