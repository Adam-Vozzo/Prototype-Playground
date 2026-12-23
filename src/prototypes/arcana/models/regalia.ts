/**
 * REGALIA: the four suits and the hand from the cloud. Crowns and wreaths are in crowns.ts; sceptres, scales, flags, trumpet … in trappings.ts.
 *
 * Every builder takes (k, name, options), returns the name, and accepts the usual `at rot scale parent group ink shade pop`.
 * Units as everywhere: a person is 120 tall. What is held has its ORIGIN IN THE FIST AND ITS AXIS ALONG +y, face to +z, so it drops
 * into a hand: `k.pivot('p.grip', { parent: 'p.handR', at: [0, -4.6, 0], rot: [90, 0, 0] })`, then `{ parent: 'p.grip' }`
 * (see `.sword` in knight.ts; add rot [0, 90, 0] to turn its flat to the side). `stand` / `grip: 0` / `hold: 'rim'` put the origin at the foot instead.
 * Marks and facets keep a readable width by themselves: ask for the real size (length, h, r) rather than scaling a big one down.
 *
 * SUITS
 *   wand      living staff. length 150, thick 2.6 (radius), leaves 0–5 sprigs, bend, seed, grip (hand above foot). Ace: length 262, thick 7.6, grip 72.
 *             The shaft runs dead straight through the origin. Parts `.leaf0…`. Move with `rustle(r, name, t)`. ~1.9k triangles.
 *   cup       chalice. h 26 in a person's hand, origin just under the knop, foot 0.52 h below, lip 0.48 h above; `stand: true` = origin under the foot.
 *             water 0–1, wide 1 (breadth). kind 'plain' (all minors) · 'ace' (h 111, letter, lip radius 0.29 h) · 'queen' (cups-13: lidded, angels on its arms; h 60). ~1–2k.
 *             queen with `alive: true`: angels and wings on parts of their own, light within; stir(r, 'cup', { light, lift }) every frame.
 *   pentacle  coin facing +z, both sides alike. r 10–14 in patterns, 18 held, 50 the ace. hold 'middle' (default) or 'rim'. ~1k, 5k at r > 30.
 *   sword     blade up +y, flat to +z. size 1 = 96 long. kind 'arming' (gold curved hilt, the Knight's) · 'plain' (steel, all minors) ·
 *             'ace' (size 2.65; tip 90, pommel −15 before size) · 'great' (swords-13) · 'justice' (major-11, gold cross). ~1k.
 *             Below size ~0.6 use 'plain': the thin blade of 'arming' breaks up and vanishes.
 * THE HAND
 *   cloudHand the aces' great hand, wrist → fingertip ~140 at scale 1 (aces 1; cups-04 about 0.24 with a skin colour). Always a right hand.
 *             pose 'grip' (origin = axis of a shaft up +y, best radius 7.6 / scale; thumb 'up' for the wand, 'over' for the sword) ·
 *             'palm' (origin = where a cup's foot stands) · 'offer' (origin = where the rim of an r 50 coin rests; use pentacle hold 'rim').
 *             from 'left' | 'right' = side its arm comes from. The arm ends ~100 units out from the origin: bury it in the cloud (aces.ts)
 *             (`cuff: true` puts a white cuff on it). ~7k.
 *             Light round it: parts `.rays0 .rays1`, call `radiate(r, name, t)` every frame, or rays: false.
 * JEWELLER'S TOOLS (for things of your own that must match)
 *   gem       lathe with flat facets, `face4` one facet, `stroke` a drawn line, `blade` a leaf; inside `polish(() => …)` gold flashes toward the sun
 *             and goes amber away from it. Use `polish`, not `c.metal`, for gold: metal turns olive in the shade.
 */
import type { Clay, P2, V3 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, held, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';

/** Metals and marks every emblem shares. GOLD is the deck's yellow; BRONZE is the line drawn on it. */
export const GOLD = 0xf4c540, BRONZE = 0x6e3522, STEEL = 0xc4d2dc, WOOD = 0xb84f2d, LEAF = 0x63a040;
const CUFF = 0xe6dccb, HOLLOW = 0x5a2a26, RUBY = 0xb3263a, WATER = 0x6cb6d6;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = (n: number, r: number, from = 90, r2 = r): P2[] => Array.from({ length: n }, (_, i) => { const a = (from / 180 + (i * 2) / n) * Math.PI, q = i & 1 ? r2 : r; return [Math.cos(a) * q, Math.sin(a) * q] as const; });

export type Rings = readonly (readonly number[])[];
type Tint = number | ((facet: number, ring: number) => number);
export const lerp3 = (A: V3, B: V3, t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
const cross = (A: V3, B: V3, C: V3): V3 => { const [a, b, c] = [0, 1, 2].map((i) => B[i] - A[i]), [d, e, f] = [0, 1, 2].map((i) => C[i] - A[i]); return [b * f - c * e, c * d - a * f, a * e - b * d]; };
let shine = false;
/** Inside, facets are polished. Use it instead of `c.metal`: steel stays cold in the shade, gold goes to deep amber instead of olive. */
export const polish = (f: () => void): void => { const was = shine; shine = true; f(); shine = was; };
/** Where the sun stands in nearly every card. Only decides which gold facets may flash. */
const SUN: V3 = [-0.66, 0.66, 0.36];
/**
 * One flat facet: A, B along one edge, C, D along the opposite one (AC and BD are its sides). Both faces show, `inner` colours
 * the back one. `out` = roughly the way its front looks (default +z).
 */
export const face4 = (c: Clay, A: V3, B: V3, C: V3, D: V3, col: number, out: V3 = [0, 0, 1], inner?: number): void => {
  let n = cross(A, B, C); if (Math.hypot(...n) < 1e-9) n = cross(D, C, B);
  const back = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0, draw = (a: number, b = inner ?? a) => {
    // It has no thickness, only its first cell is kept, and a grid below zero asks the mesher for no more than that.
    c.sheet(Object.assign((u: number, v: number) => { const s = Math.min(1, u * 2); return lerp3(lerp3(A, B, s), lerp3(C, D, s), Math.min(1, v * 2)); }, { grid: [-1e6, -1e6] as const }), 1e-9, (u, v, side) => (u < 0.5 && v < 0.5 ? ((side > 0) === back ? b : a) : -1));
  };
  if (!shine) { draw(col); return; }
  if ((col >> 16) < (col & 255) * 1.5) { c.metal(() => draw(col)); return; }
  // Gold: a facet that can flash is metal; the others are lacquer that turns amber where it looks away from the sun.
  const M = (c as unknown as { M: ArrayLike<number> | null }).M ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], w = [0, 1, 2].map((r) => M[r * 4] * n[0] + M[r * 4 + 1] * n[1] + M[r * 4 + 2] * n[2]);
  const sun = ((back ? -1 : 1) * (w[0] * SUN[0] + w[1] * SUN[1] + w[2] * SUN[2])) / (Math.hypot(...w) || 1);
  if (sun > 0.78) c.metal(() => draw(col)); else draw(sun < -0.2 ? mix(col, 0xf08418, 0.42) : col);
};
export const ringAt = (rings: Rings, sides: number, spin: number) => (i: number, j: number): V3 => { const [y, a, b = a, dx = 0, dz = 0, w = 0] = rings[j], t = ((spin + w) / 180 - (i * 2) / sides) * Math.PI; return [dx + Math.cos(t) * a, y, dz + Math.sin(t) * b]; };
/**
 * Turned and cut: flat facets through rings [y, radius x, radius z?, dx?, dz?, twist?] of `sides` corners. Like `plate`, but
 * drawn from corner to corner instead of carved from cells, so every plane is one tone with ruler-straight
 * edges at any size. `spin` in degrees; 180 / sides puts a face to +x, 0 a corner. Radius 0 closes an end.
 */
export function gem(c: Clay, rings: Rings, sides: number, col: Tint, spin = 0): void {
  const at = ringAt(rings, sides, spin), way = rings[rings.length - 1][0] < rings[0][0] ? -1 : 1;
  for (let j = 0; j < rings.length - 1; j++) {
    const lid = rings[j][1] === 0 || rings[j + 1][1] === 0, e = rings[j][1] === 0 ? j + 1 : j, dy = (rings[j + 1][0] - rings[j][0]) * way, dr = (rings[j + 1][1] - rings[j][1]) * way;
    // A flat end is cut in slices, not like a cake: half the facets.
    if (lid && rings[j][0] === rings[j + 1][0]) { for (let i = 0; i < (sides >> 1) - (sides & 1 ? 0 : 1); i++) face4(c, at(i, e), at(sides - 1 - i, e), at(i + 1, e), at(sides - 2 - i, e), typeof col === 'number' ? col : col(i, j), [0, -dr, 0]); continue; }
    for (let i = 0; i < sides; i++) { const a = (spin / 180 - (i * 2 + 1) / sides) * Math.PI; face4(c, at(i + 1, j), at(i, j), at(i + 1, j + 1), at(i, j + 1), typeof col === 'number' ? col : col(i, j), [Math.cos(a) * dy, -dr, Math.sin(a) * dy]); }
  }
}
/** A flat stroke between two points of the plane z, pointed or blunt at its ends: the drawn line. */
export const stroke = (c: Clay, [ax, ay]: P2, [bx, by]: P2, w0: number, w1: number, z: number, col: number): void => {
  const L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L / 2, ny = (bx - ax) / L / 2;
  face4(c, [ax + nx * w0, ay + ny * w0, z], [ax - nx * w0, ay - ny * w0, z], [bx + nx * w1, by + ny * w1, z], [bx - nx * w1, by - ny * w1, z], col);
};

// ================================================================= wands
export interface WandOpts extends NodeOpts {
  /** Whole length and radius of the shaft. A king's staff is 150 × 2.6, the ace 262 × 7.6. */
  length?: number; thick?: number;
  /** Sprigs of leaves, 0–5: the first on top, then down the sides. */
  leaves?: number;
  /** How far it bows sideways in the middle, in units. */
  bend?: number;
  seed?: number;
  /** Distance from its foot up to the hand (the origin). Default 0.42 of the length. 0 = stands on the origin. */
  grip?: number;
  wood?: number; leaf?: number; res?: number;
}
/** One pointed leaf from the origin along +y, raised on its midrib: a light half and a dark half. Faces +z. */
export function blade(c: Clay, l: number, col: number, w = 0.36): void {
  const dark = mix(col, 0x1f4a3a, 0.45), rib: V3[] = [[0, 0, 0], [0, l * 0.34, l * 0.1], [0, l * 0.68, l * 0.07], [0, l, -l * 0.1]], half = [0.05, 0.96, 0.72, 0];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const e = (j: number): V3 => [s * half[j] * w * l, rib[j][1] - (j === 1 ? l * 0.02 : 0), rib[j][2] - half[j] * w * l * 0.34]; face4(c, rib[i], e(i), rib[i + 1], e(i + 1), s < 0 ? col : dark); }
}
/** Three leaves on a twig, from the origin along +y. */
function sprig(c: Clay, l: number, twig: number, leaf: number, bark: number): void {
  gem(c, [[-l * 0.2, twig, twig], [l * 0.42, twig * 0.75, twig * 0.75, l * 0.06], [l * 0.86, twig * 0.5]], 4, bark, 45);
  c.at([0, l * 0.8, 0], [10, 0, -6], () => blade(c, l, leaf));
  c.at([l * 0.05, l * 0.48, twig * 0.6], [8, 10, 64], () => blade(c, l * 0.9, leaf));
  c.at([l * 0.05, l * 0.6, twig * 0.6], [8, -10, -66], () => blade(c, l * 0.84, leaf));
}
/** A living staff: a cut branch in long flat planes, thick at the head, with lopped stubs and a few big leaves. */
export function wand(k: Kit, n: string, o: WandOpts = {}): string {
  const { length: L = 150, thick: R = 2.6, leaves = 3, bend = 0, seed = 1, wood = WOOD, leaf = LEAF, res = 2, grip = (o.length ?? 150) * 0.42, ...node } = o;
  const y0 = -grip, rnd = (i: number) => hash(i, seed * 17, 5), sides = R > 4 ? 7 : 6, spin = 17 + seed * 29, bark = mix(wood, 0x3a1622, 0.62), pale = 0xe9b777;
  // Straight through the hand, a little crooked elsewhere.
  const off = (y: number, q: number) => smooth(R * 3, R * 12, Math.abs(y)) * (q ? 0 : bend * Math.sin((Math.PI * (y - y0)) / L)) + smooth(R * 2, R * 7, Math.abs(y)) * (hash(Math.round((y - y0) / R), seed, q + 3) - 0.5) * R * 0.55;
  // Where branches were: each leaves a swelling on its side. Sprigs grow from some, the others were lopped.
  const nodes = [0.985, 0.7, 0.54, 0.83, 0.2].map((f, i) => [y0 + L * (f + (i ? (rnd(i) - 0.5) * 0.06 : 0)), (i & 1 ? -1 : 1) * (seed & 1 ? 1 : -1)] as const);
  const rings = [
    ...[[0, 0.66], [0.025, 0.9], [0.36, 0.96]].map(([f, r]) => [y0 + L * f, R * r, 0]),
    ...nodes.slice(1).flatMap(([y, s]) => [[y - R * 2.6, R * 0.95, 0], [y, R * 1.2, s * R * 0.3], [y + R * 2.4, R * 0.98, 0]]),
    [y0 + L - R * 4, R * 1.0, 0], [y0 + L - R * 2.7, R * 1.55, 0], [y0 + L - R * 1.2, R * 1.6, 0], [y0 + L, R * 0.9, 0],
  ].sort((a, b) => a[0] - b[0]).filter((q, i, a) => !i || q[0] - a[i - 1][0] > R * 0.6).map(([y, r, s], i) => [y, r, r, off(y, 0) + s, off(y, 1), i * 9]);
  k.clay(n, { ...node, res }, (c) => {
    gem(c, [[rings[0][0], 0], ...rings, [y0 + L, 0]], sides, wood, spin);
    for (const [i, [y, s]] of nodes.entries()) if (i && i >= leaves) c.at([off(y, 0) + s * R * 0.7, y, R * 0.25], [0, 0, -50 * s], () => gem(c, [[-R * 0.4, R * 0.7], [R * 1.5, R * 0.5], [R * 1.5, 0]], 6, (_i, j) => (j ? pale : wood)));
    // Drawn on the bark: an eye where a branch died, a few long nicks.
    const at = ringAt(rings, sides, spin), lie = (i: number, j: number, u: number, v: number): V3 => { const p = lerp3(lerp3(at(i + 1, j), at(i, j), u), lerp3(at(i + 1, j + 1), at(i, j + 1), u), v), cx = rings[j][3] + (rings[j + 1][3] - rings[j][3]) * v, cz = rings[j][4] + (rings[j + 1][4] - rings[j][4]) * v, q = 1 + 0.15 / R; return [cx + (p[0] - cx) * q, p[1], cz + (p[2] - cz) * q]; };
    const nick = (i: number, j: number, u: number, v0: number, v1: number, w: number, col: number) => { const m = (v0 + v1) / 2; face4(c, lie(i, j, u, v0), lie(i, j, u - w, m), lie(i, j, u + w, m), lie(i, j, u, v1), col); };
    let front = 0, eye = false;
    for (let i = 0; i < sides; i++) { const p = lerp3(at(i, 2), at(i + 1, 2), 0.5), q = lerp3(at(front, 2), at(front + 1, 2), 0.5); if (p[2] > q[2]) front = i; }
    rings.slice(0, -1).forEach(([y], j) => {
      if (!eye && y > y0 + L * 0.7 && rings[j + 1][0] - y > R * 1.6) { eye = true; const q = (R * 0.8) / (rings[j + 1][0] - y); nick(front, j, 0.5, 0.5 - q, 0.5 + q, 0.42, bark); c.at([0, 0, 0.12], 0, () => nick(front, j, 0.5, 0.5 - q * 0.55, 0.5 + q * 0.55, 0.22, pale)); return; }
      const len = rings[j + 1][0] - y; if (len < R * 2.6) return;
      for (let m = 0; m < Math.min(4, len / (R * 5)); m++) { const l = (R * (2 + 3 * rnd(j * 9 + m))) / len, v = 0.06 + (0.88 - l) * rnd(j * 7 + m + 50); nick(front + ((m + j) % 3) - 1, j, 0.3 + 0.4 * rnd(m + j * 5 + 90), v, v + l, R > 4 ? 0.09 : 0.16, bark); }
    });
  });
  const l = 2.4 * R + 3;
  for (let i = 0; i < leaves; i++) {
    const [y, s] = nodes[i], at: V3 = i ? [off(y, 0) + s * R * 0.9, y, R * 0.4] : [off(y0 + L, 0), y0 + L, 0], rot: V3 = i ? [6, s * 12, -54 * s] : [4, 0, 12], name = `${n}.leaf${i}`, scale = [1, 1.05, 0.95, 0.85, 0.85][i];
    if (i) k.copy(name, `${n}.leaf0`, { parent: n, at, rot, scale }); else k.clay(name, { parent: n, at, rot, scale, res, turn: -0.5 }, (c) => sprig(c, l, Math.max(0.55, R * 0.2), leaf, bark));
  }
  return n;
}
/** Leaves stirring. `beats` whole times per loop. */
export function rustle(r: Rig, n: string, t: number, o: { leaves?: number; beats?: number; amp?: number } = {}): void {
  const { leaves = 3, beats = 2, amp = 7 } = o;
  for (let i = 0; i < leaves; i++) r.turn(`${n}.leaf${i}`, amp * 0.8 * wave(t, beats, i * 0.31), 0, amp * wave(t, beats, i * 0.23 + 0.2));
}

// ================================================================= cups
export interface CupOpts extends NodeOpts {
  /** plain: the deck's chalice. ace: the great cup with its letter. queen: covered, with angels (cups-13). */
  kind?: 'plain' | 'ace' | 'queen';
  /** Whole height: 26 in a person's hand, 111 on the ace. */
  h?: number;
  /** Broader or slimmer for the same height (1). */
  wide?: number;
  /** Origin at the hand, just under the knop (default), or under the foot. */
  stand?: boolean;
  /** For the queen's cup when it is the hero (h 60 and more): real angels on parts of their own, and light within. Then call `stir` in every tick. */
  alive?: boolean;
  /** How full, 0–1 (nothing drawn at 0). */
  water?: number;
  gold?: number; liquid?: number; res?: number;
}
/** The letter of the ace as Smith drew it, a W like an M upside down. Strokes [x, y, x, y, width], in a box ±1. */
const LETTER = [[-0.72, -1, -0.76, 1, 0.42], [-0.62, -0.18, 0.05, 0.62, 0.2], [0.0, 0.62, 0.78, -0.86, 0.4], [0.84, -1, 0.78, 1, 0.28], [-1.12, 1, -0.55, 1, 0.13], [0.45, 1, 1.05, 1, 0.13], [-1.08, -1, -0.38, -1, 0.13], [0.42, -1, 1.2, -1, 0.13]] as const;
export function cup(k: Kit, n: string, o: CupOpts = {}): string {
  const { kind = 'plain', h = kind === 'plain' ? 26 : kind === 'ace' ? 111 : 60, wide = 1, stand, water = 0, gold = GOLD, liquid = WATER, res = 2, ...node } = o;
  const S = (p: Rings) => p.map(([y, r]) => [y * h, r * h * wide, r * h * wide]), T = Math.max(0.7, 0.02 * h) / h;
  const alive = kind === 'queen' && o.alive;
  k.clay(n, { ...node, res }, (c) => c.at([0, stand ? h * 0.52 : 0, 0], 0, () => {
    /** The lip, the dark within, and what it holds. `bowl` = outside rings, lowest first. */
    const inside = (bowl: Rings, sides: number, spin: number) => {
      const [top, r] = bowl[bowl.length - 1], well = [[bowl[0][0] + 0.05, 0], ...bowl.slice(1).map(([y, q]) => [y, Math.min(q, r - 0.02) - T])];
      polish(() => gem(c, S([[top, r], [top, r - T]]), sides, gold, spin));
      gem(c, S(well), sides, HOLLOW, spin);
      if (!water) return;
      const y = top - 0.02 - 0.24 * (1 - water), i = Math.max(1, well.findIndex((e) => e[0] >= y)), A = well[i - 1], B = well[i], q = A[1] + ((B[1] - A[1]) * (y - A[0])) / (B[0] - A[0]), glint = mix(liquid, 0xffffff, 0.65);
      gem(c, S([[y, 0], [y, q]]), sides, liquid, spin);
      c.at([0, y * h + 0.12, 0], [-90, 0, 0], () => { stroke(c, [-q * h * 0.5, -q * h * 0.25], [q * h * 0.3, -q * h * 0.45], 0.4, q * h * 0.14, 0, glint); stroke(c, [q * h * 0.1, q * h * 0.42], [q * h * 0.52, q * h * 0.3], q * h * 0.1, 0.3, 0, glint); });
    };
    if (kind === 'plain') {
      const bowl = [[0.06, 0.05], [0.14, 0.1], [0.42, 0.205], [0.43, 0.228], [0.48, 0.228]];
      polish(() => {
        gem(c, S(bowl), 8, gold, 22.5);
        gem(c, S([[-0.52, 0], [-0.52, 0.215], [-0.48, 0.215], [-0.3, 0.1], [0.0, 0.05]]), 6, gold, 0);
        gem(c, S([[-0.01, 0.05], [0.03, 0.1], [0.07, 0.05]]), 6, gold, 0);
      });
      inside(bowl, 8, 22.5);
    }
    if (kind === 'ace') {
      const bowl = [[0.1, 0.05], [0.125, 0.14], [0.175, 0.215], [0.395, 0.268], [0.405, 0.29], [0.465, 0.29], [0.48, 0.28]];
      polish(() => {
        gem(c, S(bowl), 8, gold, 22.5);
        gem(c, S([[-0.02, 0.05], [0.02, 0.1], [0.08, 0.1], [0.11, 0.06]]), 8, gold, 22.5);
        gem(c, S([[-0.52, 0], [-0.52, 0.275], [-0.495, 0.275], [-0.43, 0.15], [-0.28, 0.075], [0, 0.052]]), 6, gold, 0);
        // A curl of leaf on either side of the collar.
        c.mirror(() => c.tube([[0.09, 0.09, 0], [0.13, 0.1, 0], [0.165, 0.075, 0], [0.165, 0.035, 0], [0.13, 0.02, 0], [0.115, 0.045, 0], [0.132, 0.06, 0]].map((p) => p.map((v) => v * h) as unknown as V3), [0.022 * h, 0.02 * h, 0.016 * h, 0.014 * h, 0.012 * h, 0.012 * h, 0.014 * h], gold));
      });
      c.gloss(() => c.at([0, 0.05 * h, 0.09 * h], [90, 0, 0], () => gem(c, S([[0, 0.034], [0.012, 0.03], [0.024, 0.014], [0.024, 0]]), 6, RUBY, 30)));
      for (const [y, q] of [[-0.09, 0.05], [-0.17, 0.0565], [-0.25, 0.062]]) c.at([0, y * h, q * h * 1.0 + 0.25], [-4, 0, 0], () => { stroke(c, [0, -0.02 * h], [0, 0], 0.1, 0.022 * h, 0, BRONZE); stroke(c, [0, 0], [0, 0.02 * h], 0.022 * h, 0.1, 0, BRONZE); });
      inside(bowl, 8, 22.5);
      const cos = Math.cos(Math.PI / 8), z0 = 0.215 * h * cos, z1 = 0.268 * h * cos, a = 0.29 * h;
      c.at([0, a, z0 + ((z1 - z0) * (a - 0.175 * h)) / (0.22 * h) + 0.15], [(Math.atan2(z1 - z0, 0.22 * h) * 180) / Math.PI, 0, 0], () => { for (const [x, y, X, Y, w] of LETTER) stroke(c, [x * 0.072 * h, y * 0.07 * h], [X * 0.072 * h, Y * 0.07 * h], w * 0.07 * h, w * 0.07 * h, 0, 0x4a2030); });
    }
    if (kind === 'queen') {
      const drum = 0.15, side = (e: number, y: number, x: number): V3 => { const a = (e * Math.PI) / 4, q = drum * Math.cos(Math.PI / 8) * h + 0.15; return [Math.sin(a) * q + Math.cos(a) * x * h, y * h, Math.cos(a) * q - Math.sin(a) * x * h]; };
      polish(() => {
        gem(c, S([[-0.52, 0], [-0.52, 0.15], [-0.49, 0.15], [-0.42, 0.06], [-0.3, 0.045]]), 8, gold, 22.5);
        gem(c, S([[-0.32, 0.04], [-0.29, 0.075], [-0.26, 0.04], [-0.15, 0.04]]), 8, gold, 22.5);
        gem(c, S([[-0.18, 0.045], [-0.15, 0.08], [-0.08, 0.08], [-0.05, 0.05]]), 8, gold, 22.5);
        gem(c, S([[-0.05, 0.05], [0.0, 0.13], [0.0, 0.165], [0.02, 0.165], [0.02, drum], [0.145, drum], [0.145, 0.17], [0.17, 0.17], [0.265, 0.065]]), 8, gold, 22.5);
        for (const [y, q] of [[0.265, 0.058], [0.305, 0.046], [0.338, 0.034]]) gem(c, S([[y - 0.004, q * 0.6], [y + 0.018, q], [y + 0.042, q * 0.6]]), alive ? 12 : 8, alive ? (i: number) => (i & 1 ? mix(gold, 0x7a3a1c, 0.55) : mix(gold, 0xfff4d0, 0.4)) : gold, 22.5);
        gem(c, S([[0.37, 0.018], [0.41, 0.014], [0.41, 0]]), 6, gold);
        c.box(0, 0.445 * h, 0, 0.026 * h, 0.09 * h, 0.026 * h, 0, gold); c.box(0, 0.452 * h, 0, 0.082 * h, 0.026 * h, 0.026 * h, 0, gold);
        c.mirror(() => {
          c.box(0.17 * h, -0.115 * h, 0, 0.21 * h, 0.032 * h, 0.036 * h, 0, gold); c.box(0.262 * h, -0.085 * h, 0, 0.034 * h, 0.09 * h, 0.036 * h, 0, gold);
          c.at([0.262 * h, -0.045 * h, 0], 0, () => gem(c, S(alive ? [[0, 0], [0, 0.05], [0.022, 0.056], [0.03, 0.05], [0.03, 0]] : [[0, 0], [0, 0.05], [0.016, 0.05], [0.016, 0.042], [0.09, 0.026], [0.125, 0.014], [0.125, 0]]), 6, gold));
          if (!alive) c.ball(0.255 * h, 0.1 * h, 0, 0.022 * h, gold);
        });
      });
      if (alive) { roofs(c, h, 0.25, 1.5, 0x8a5220); roofs(c, h, 0.45, 1, mix(gold, 0xfff4d0, 0.45)); }
      for (let i = 0; i < 8; i++) { const d = 0.034; face4(c, side(i, 0.035, -d), side(i, 0.035, d), side(i, 0.1, -d), side(i, 0.1, d), HOLLOW); face4(c, side(i, 0.1, -d), side(i, 0.1, d), side(i, 0.13, 0), side(i, 0.13, 0), HOLLOW); }
      c.gloss(() => c.at([0, -0.115 * h, 0.074 * h], [90, 0, 0], () => gem(c, S([[0, 0.028], [0.018, 0.012], [0.018, 0]]), 6, RUBY, 30)));
      // The angels' wings, one to each arm, folded up like a new moon.
      if (!alive) c.mirror(() => { const w: P2[] = [[0.268, 0.03], [0.3, -0.005], [0.345, 0.06], [0.355, 0.15], [0.31, 0.24]], e: P2[] = [[0.268, 0.03], [0.284, 0.045], [0.304, 0.08], [0.314, 0.14], [0.31, 0.24]]; for (let i = 0; i < 4; i++) for (const z of [0.008, -0.008]) face4(c, [e[i][0] * h, e[i][1] * h, z * h], [w[i][0] * h, w[i][1] * h, z * h * 0.7], [e[i + 1][0] * h, e[i + 1][1] * h, z * h], [w[i + 1][0] * h, w[i + 1][1] * h, z * h * 0.7], i & 1 ? 0xf3e2bd : 0xe2c78e); });
    }
  }));
  if (alive) angels(k, n, h, stand ? h * 0.52 : 0, gold, res);
  return n;
}

/** The roof of the covered cup: a triangle in each of its eight faces, `out` in front of the metal. */
function roofs(c: Clay, h: number, out: number, grow: number, col: number): void {
  const K = Math.cos(Math.PI / 8), slope = (y: number) => 0.17 + ((0.065 - 0.17) * (y - 0.17)) / 0.095, lo = 0.19 - 0.006 * grow, hi = 0.238 + 0.006 * grow;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, p = (x: number, y: number): V3 => { const q = slope(y) * K * h + out; return [Math.sin(a) * q + Math.cos(a) * x * h, y * h, Math.cos(a) * q - Math.sin(a) * x * h]; };
    face4(c, p(-0.034 * grow, lo), p(0.034 * grow, lo), p(-0.006, hi), p(0.006, hi), col);
  }
}
/** Panes of the covered cup, all round: the pointed windows of the drum and the roof above them, `out` in front of the metal. */
function panes(c: Clay, h: number, out: number, grow: number, col: number, roof = col): void {
  const K = Math.cos(Math.PI / 8), d = 0.034 * grow;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, p = (x: number, y: number): V3 => { const q = 0.15 * K * h + out; return [Math.sin(a) * q + Math.cos(a) * x * h, y * h, Math.cos(a) * q - Math.sin(a) * x * h]; };
    face4(c, p(-d, 0.035), p(d, 0.035), p(-d, 0.1), p(d, 0.1), col); face4(c, p(-d, 0.1), p(d, 0.1), p(0, 0.13), p(0, 0.13), col);
  }
  roofs(c, h, out + 0.25, grow, roof);
}
/** Two small angels that watch over the lid, hands folded, wings folded up like a new moon; and the light in its windows, in two strengths. */
function angels(k: Kit, n: string, h: number, y0: number, gold: number, res: number): void {
  const dark = mix(gold, 0x7a3a1c, 0.5), pale = mix(gold, 0xfff4d0, 0.55);
  for (const [q, s] of [['L', -1], ['R', 1]] as const) {
    k.clay(`${n}.angel${q}`, { parent: n, group: n, at: [s * 0.262 * h, y0 - 0.02 * h, 0], rot: [0, -s * 50, 0], res: Math.max(res, 3) }, (c) => {
      gem(c, [[0, 0.046], [0.03, 0.036], [0.066, 0.026], [0.088, 0.031], [0.1, 0.014]].map(([y, r]) => [y * h, r * h, r * h * 0.82]), 7, (i, j) => (j < 2 && i % 2 ? dark : gold), 20);
      // Folded hands, and a bowed head with short curls.
      c.mirror(() => c.limb([0.028 * h, 0.082 * h, 0.004 * h], [0.004 * h, 0.066 * h, 0.036 * h], 0.011 * h, 0.009 * h, pale));
      c.ball(0, 0.122 * h, 0.006 * h, 0.0235 * h, pale); c.ball(0, 0.131 * h, -0.004 * h, 0.024 * h, dark);
    });
    for (const [i, z, turn] of [[0, -0.014, 9], [1, 0.01, 0]] as const) k.clay(`${n}.wing${q}${i}`, { parent: n, group: n, at: [s * 0.272 * h, y0 + 0.055 * h, z * h], rot: [0, 0, s * turn], res: Math.max(res, 3) }, (c) => {
      // Three feathers, the outer the longest, all bent the same way.
      for (const [j, len, wide, lift] of [[0, 1, 1, 0], [1, 0.82, 0.86, 0.008], [2, 0.64, 0.7, 0.016]] as const) {
        const p = ([[0, -0.012], [0.05, -0.012], [0.086, 0.04], [0.094, 0.1], [0.07, 0.156], [0.024, 0.186], [0.052, 0.14], [0.06, 0.09], [0.044, 0.042], [0.018, 0.02]] as const).map(([x, y]): P2 => [s * x * wide * h, (y * len + lift) * h]);
        c.prism(p, 'z', (-0.005 + 0.004 * j) * h, (0.003 + 0.004 * j) * h, [dark, gold, pale][j]);
      }
    });
  }
  for (const [i, glow, col, roof] of [[0, 4, 0xe88a2c, 0xf3b23c], [1, 6, 0xfff4c4, 0xfffbe2]] as const) k.clay(`${n}.light${i}`, { parent: n, group: n, res, ink: false, shadow: false }, (c) => c.at([0, y0, 0], 0, () => c.glow(glow, () => { if (i) panes(c, h, 0.35, 1.45, 0xd96f1c); panes(c, h, 0.7, 1.05, col, roof); })));
}
/** The covered cup with its angels: `light` 0–1 behind the openwork, `lift` 0–1 how far they raise their wings. Every frame. */
export function stir(r: Rig, n: string, o: { light?: number; lift?: number } = {}): void {
  const { light = 0, lift = light } = o; r.show(`${n}.light0`, light > 0.12 && light <= 0.6); r.show(`${n}.light1`, light > 0.6);
  for (const [q, s] of [['L', 1], ['R', -1]] as const) { r.turn(`${n}.wing${q}0`, 0, 0, s * 26 * lift); r.turn(`${n}.wing${q}1`, 0, 0, s * 15 * lift); r.turn(`${n}.angel${q}`, 0, 0, s * 2 * lift); }
}

// ================================================================= pentacles
export interface CoinOpts extends NodeOpts {
  /** Radius: 10–14 in a pattern, 18 in the hands, 50 on the ace. */
  r?: number;
  /** Origin at its middle (default), or at its lower rim where fingers hold it. */
  hold?: 'middle' | 'rim';
  gold?: number; line?: number; res?: number;
}
/** A thick gold coin facing +z, the same on both sides, with a five-pointed star. */
export function pentacle(k: Kit, n: string, o: CoinOpts = {}): string {
  const { r = 12, hold = 'middle', gold = GOLD, line = BRONZE, res = 2, ...node } = o;
  const t = Math.max(1, r * 0.075), sides = r > 30 ? 48 : r > 15 ? 28 : 20, big = r > 15, b = Math.max(0.5, r * 0.05), step = r * 0.86, R = r * (big ? 0.72 : 0.8), w = Math.max(1, r * 0.075), dark = mix(gold, 0xb8641e, 0.55), light = mix(gold, 0xfff2b0, 0.6);
  return k.clay(n, { turn: -0.2, ...node, res }, (c) => c.at([0, hold === 'rim' ? r : 0, 0], 0, () => {
    const f = big ? t - r * 0.025 : t;
    polish(() => c.at([0, 0, 0], [90, 0, 0], () => {
      gem(c, [[-t + b, r], [t - b, r]], sides, dark);
      for (const s of [1, -1]) gem(c, big ? [[s * (t - b), r], [s * t, r - b], [s * t, step], [s * f, step - (t - f)], [s * f, 0]] : [[s * (t - b), r], [s * t, r - b], [s * t, 0]], sides, gold);
    }));
    c.mirrorZ(() => {
      // The ring drawn inside the rim.
      if (big) for (let i = 0; i < sides; i++) { const e = (q: number, u: number): V3 => { const a = (q * 2 * Math.PI) / sides; return [Math.cos(a) * u, Math.sin(a) * u, t + 0.22]; }, g = Math.max(0.45, r * 0.018); face4(c, e(i, step + g), e(i + 1, step + g), e(i, step), e(i + 1, step), line); }
      // Points and inner corners of the star; `in` = its outline moved inward by the width of the line.
      const P = turn(10, R, 90, R * 0.382), Q = turn(10, R - w / Math.sin(Math.PI / 10), 90, R * 0.382 - w / Math.sin(Math.PI * 0.3)), V = R * 0.382 - w / Math.cos(Math.PI / 5), z = f + (big && r > 30 ? 0.5 : 0.15);
      for (let i = 0; i < 10; i += 2) face4(c, [0, 0, z - 0.06], [...P[(i + 9) % 10], z - 0.06], [...P[i + 1], z - 0.06], [...P[i], z - 0.06], light);
      for (let i = 0; i < 10; i++) { const j = (i + 1) % 10; face4(c, [...P[i], z], [...P[j], z], [...Q[i], z], [...Q[j], z], line); }
      if (big) for (let i = 1; i < 10; i += 2) { const e = P[i], g = P[(i + 2) % 10], q = V / (R * 0.382); face4(c, [...e, z], [...g, z], [e[0] * q, e[1] * q, z], [g[0] * q, g[1] * q, z], line); }
    });
  }));
}

// ================================================================= swords
export interface SwordOpts extends NodeOpts {
  /**
   * arming: the Knight's, gold hilt with curved guard (default). plain: the deck's steel sword, collar, flared bar, round
   * pommel. ace: the same, hero size and cut. great: long-bladed two-hander (swords-13). justice: gold cross with ringed ends (major-11).
   */
  kind?: 'arming' | 'plain' | 'ace' | 'great' | 'justice';
  size?: number; steel?: number; gold?: number; grip?: number; res?: number;
  /** Length of the blade before `size`. Default 76 (great 100, justice 82). */
  long?: number;
}
/** Height of the guard, blade [from, length, half width at the hilt and near the tip, half thickness], guard [half length, half height in the middle and at the ends], grip [length below the guard, radius], pommel radius. */
const SWORDS = {
  plain: { at: 6.6, blade: [9, 76, 3.1, 2.3, 0.9], guard: [11.5, 1.2, 2.3], hilt: [11, 1.5], pommel: 2.7 },
  ace: { at: 11.4, blade: [13.6, 76, 2.9, 2.5, 0.8], guard: [16.5, 1.5, 3.1], hilt: [21.6, 1.7], pommel: 2.7 },
  great: { at: 6.6, blade: [8, 100, 3.0, 2.6, 0.9], guard: [10.5, 1.5, 1.5], hilt: [19, 1.5], pommel: 2.6 },
  justice: { at: 6.6, blade: [8, 82, 2.7, 2.2, 0.9], guard: [10.5, 1.0, 1.0], hilt: [13, 1.4], pommel: 2.5 },
} as const;
/** A sword. The grip is at the origin, the blade rises along +y, its flat to +z. ~96 units long at size 1. */
export function sword(k: Kit, name: string, o: SwordOpts = {}): string {
  const { kind = 'arming', size = 1, long, res = kind === 'arming' ? 1.6 : 2, ...rest } = o;
  if (kind !== 'arming') {
    const { steel = 0x8cc0d6, gold = GOLD, grip = kind === 'justice' ? 0x6a2638 : 0x35415f, ...node } = rest, d = SWORDS[kind], [y0, , w0, w1, th] = d.blade, L = long ?? d.blade[1], [gx, g0, g1]: readonly number[] = d.guard, [hl, hr] = d.hilt, white = mix(steel, 0xf4f8f6, 0.82), fit = kind === 'justice' ? gold : steel;
    const p: number = d.pommel, knob = (c: Clay) => c.at([0, d.at - hl - p * 0.8, 0], 0, () => gem(c, [[-p, 0], [-p, p * 0.45], [-p * 0.45, p], [p * 0.45, p], [p, p * 0.45]], 8, kind === 'justice' ? gold : (i) => (i === 5 ? white : steel), 22.5));
    // The hand closes under the guard.
    k.clay(name, { turn: -0.15, ...node, res }, (c) => c.at([0, 0, 0], 0, () => {
      const tip = y0 + L, guard = d.at;
      polish(() => {
        // One half of the blade is drawn dark, the other light, on both faces.
        for (const z of [1, -1]) for (const s of [1, -1]) {
          const at = (q: number, y: number, t: number = th): [V3, V3] => [[0, y, z * t], [s * q, y, 0]], A = at(w0, y0), B = at(w1, tip - w1 * 2.4), C = at(0, tip, 0), col = s * z < 0 ? steel : white;
          face4(c, A[0], A[1], B[0], B[1], col); face4(c, B[0], B[1], C[0], C[1], col);
        }
        // Collar, guard, pommel.
        if (kind === 'plain') gem(c, [[guard, w0 * 1.86, 2.5], [y0 + 0.9, w0 * 1.8, 2.4], [y0 + 4, w0 * 1.6, 2.2], [y0 + 5, w0 * 1.6, 2.2], [y0 + 5, 0, 0]], 8, (_i, j) => (j === 0 || j === 2 ? mix(steel, 0x16304a, 0.5) : steel), 22.5);
        else if (kind !== 'justice') { const u = kind === 'ace' ? 1.35 : 1, a = [[guard, w0 * 1.75, 2.2], [y0 + 3.2 * u, w0 * 1.3, 1.8], [y0 + 3.2 * u, w0 * 1.5, 2.0], [y0 + 4.2 * u, w0 * 1.5, 2.0], [y0 + 4.2 * u, 0, 0]].map(([y, a, b]) => [y, a / 0.924, b / 0.924]); gem(c, a, 8, (i, j) => (j === 2 || i === 6 ? white : steel), 22.5); }
        const bar = [[-gx, 0], [-gx, g1], [-gx * 0.45, g0 * 1.05], [0, g0], [gx * 0.45, g0 * 1.05], [gx, g1], [gx, 0]].map(([x, h]) => [x, h * 1.414, h ? (kind === 'ace' ? 2.4 : 1.9) * 1.414 : 0]);
        c.at([0, guard, 0], [0, 0, -90], () => gem(c, bar, 4, fit, 45));
        if (kind === 'justice') c.mirror(() => { for (const [x, y] of [[gx + 1.6, 0], [gx, 1.9], [gx, -1.9]]) c.at([x, guard + y, 0], [90, 0, 0], () => gem(c, [[-1.2, 0], [-1.2, 1.2], [0, 1.7], [1.2, 1.2], [1.2, 0]], 8, gold, 22.5)); });
        if (kind !== 'ace') knob(c);
      });
      gem(c, [[guard - hl, hr * 0.9], [guard - hl * 0.45, hr * 1.12], [guard, hr * 0.95]], 6, grip, 0);
      if (kind === 'ace') c.mirrorZ(() => c.mirror(() => { for (let i = 0; i < 3; i++) stroke(c, [gx - 1.4 - i * 1.5, guard - g1 * 0.72 + i * 0.25], [gx - 1.4 - i * 1.5, guard + g1 * 0.72 - i * 0.25], 0.5, 0.5, 2.55, 0x2c4a66); }));
    }, size));
    // It shows below the great fist, in its shadow, and must still read as steel.
    if (kind === 'ace') k.clay(`${name}.pommel`, { parent: name, shade: 0.12, res }, (c) => c.at([0, 0, 0], 0, () => knob(c), size));
    return name;
  }
  const { steel = STEEL, gold = 0xe0b24a, grip = 0x3a2230, ...node } = rest;
  return k.clay(name, { ...node, res }, (c) => c.at([0, 0, 0], 0, () => {
    const L = long ?? 76, y0 = 8;
    c.metal(() => {
      // Diamond section with a fuller two thirds of the way up.
      c.shape([-3.1, y0, -1, 3.1, y0 + L, 1], (x, y, z) => {
        const v = (y - y0) / L, w = (3.2 - 1.3 * v) * Math.min(1, Math.sqrt(Math.max(0, 1 - v) / 0.2)), th = 1.0 - 0.2 * v;
        return Math.max((Math.abs(x) / Math.max(w, 0.05) + Math.abs(z) / th - 1) * th * 0.7, y0 - y, y - y0 - L);
      }, steel);
      c.cut(() => { c.limb([0, y0 + 1, 1.15], [0, y0 + L * 0.62, 1.0], 0.55, 0.4, steel); c.limb([0, y0 + 1, -1.15], [0, y0 + L * 0.62, -1.0], 0.55, 0.4, steel); });
      c.soft(0.8, () => { c.tube([[-10.5, 7.6, 0], [-5, 6.5, 0], [0, 6.3, 0], [5, 6.5, 0], [10.5, 7.6, 0]] as V3[], [1.25, 1.0, 1.4, 1.0, 1.25], gold); c.ball(0, 6.6, 0, [2.6, 1.7, 1.7], gold); });
      c.mirror(() => c.ball(11, 7.8, 0, 1.6, gold));
      c.at([0, -7.6, 0], 0, () => { c.lathe(0, 0, 0, [[-0.2, 0.2], [0, 0]], gold); c.ball(0, 0, 0, [3.0, 3.0, 1.7], gold); c.ring(0, 0, 1.2, 1.7, 0.3, 'z', gold); });
    });
    c.gloss(() => c.ball(0, -7.6, 1.4, [1.1, 1.1, 0.8], 0x8f2338));
    c.lathe(0, 0, 0, [[-5.4, 1.25], [0, 1.55], [5.4, 1.35]], (_x, y) => (((y * 0.9) % 1) + 1) % 1 < 0.3 ? gold : grip);
  }, size));
}

// ================================================================= the hand from the cloud
/** A length of finger: origin, axes (y along it, z to the palm side), length, half widths and depths at both ends. */
interface Bone { o: V3; x: V3; y: V3; z: V3; l: number; w0: number; w1: number; h0: number; h1: number; cap: number }
const add = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const melt = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Bones end to end. aim = [spread to the thumb side, roll] in degrees; then how far each joint closes. */
function chain(o: V3, aim: P2, bend: readonly number[], len: readonly number[], w: readonly number[], deep = 0.94): Bone[] {
  let x: V3 = [1, 0, 0], y: V3 = [0, 1, 0], z: V3 = [0, 0, 1];
  const spin = (a: V3, b: V3, d: number): [V3, V3] => { const c = Math.cos(d / 57.2958), s = Math.sin(d / 57.2958); return [add([a[0] * c, a[1] * c, a[2] * c], b, s), add([b[0] * c, b[1] * c, b[2] * c], a, -s)]; };
  [y, x] = spin(y, x, aim[0]); [x, z] = spin(x, z, aim[1]);
  return bend.map((d, i) => {
    [y, z] = spin(y, z, d);
    const b: Bone = { o, x, y, z, l: len[i], w0: w[i], w1: w[i + 1], h0: w[i] * deep, h1: w[i + 1] * deep, cap: w[i + 1] * (i === bend.length - 1 ? 0.95 : 0.75) };
    o = add(o, y, len[i]);
    return b;
  });
}
/** Distance to a bone: eight flat sides, tapering, rounded at the ends. Asked millions of times, so it makes no arrays. */
function boneAt(b: Bone, x: number, y: number, z: number): number {
  const dx = x - b.o[0], dy = y - b.o[1], dz = z - b.o[2], X = Math.abs(dx * b.x[0] + dy * b.x[1] + dz * b.x[2]), Y = dx * b.y[0] + dy * b.y[1] + dz * b.y[2], Z = Math.abs(dx * b.z[0] + dy * b.z[1] + dz * b.z[2]), t = Math.max(0, Math.min(1, Y / b.l)), w = b.w0 + (b.w1 - b.w0) * t, h = b.h0 + (b.h1 - b.h0) * t;
  const s = Math.max(X - w, Z - h, (X + Z) * 0.7071 - (w + h) * 0.7071 * 0.78), e = Y < 0 ? -Y : Y - b.l;
  if (e <= 0) return s;
  const q = Math.max(s + b.cap, 0); return Math.sqrt(q * q + e * e) - b.cap;
}
/** A ball round some bones, to leave them out when they cannot matter: a number surely less than their distance. */
function ballOf(bones: readonly Bone[]): (x: number, y: number, z: number) => number {
  const P = bones.flatMap((b) => [b.o, add(b.o, b.y, b.l)]), c = [0, 1, 2].map((i) => (Math.min(...P.map((p) => p[i])) + Math.max(...P.map((p) => p[i]))) / 2), R = Math.max(...bones.flatMap((b) => [b.o, add(b.o, b.y, b.l)].map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) + Math.hypot(Math.max(b.w0, b.w1), Math.max(b.h0, b.h1)))));
  return (x, y, z) => { const X = x - c[0], Y = y - c[1], Z = z - c[2]; return (Math.sqrt(X * X + Y * Y + Z * Z) - R) * 0.7; };
}
export type HandPose = 'grip' | 'palm' | 'offer';
/** The same through given points, `pad` = the way its soft side faces. */
function rod(p: readonly V3[], pad: V3, w: readonly number[], deep: number, tip = 0.95): Bone[] {
  return p.slice(1).map((e, i) => {
    const o = p[i], d = add(e, o, -1), l = Math.hypot(...d), y: V3 = [d[0] / l, d[1] / l, d[2] / l], k = dot(pad, y), zz = add(pad, y, -k), q = Math.hypot(...zz), z: V3 = [zz[0] / q, zz[1] / q, zz[2] / q], x: V3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
    return { o, x, y, z, l, w0: w[i], w1: w[i + 1], h0: w[i] * deep, h1: w[i + 1] * deep, cap: w[i + 1] * (i === p.length - 2 ? tip : 0.75) };
  });
}
/** Spread and bends of index, middle, ring and little finger; the thumb's joints and the way its pad faces; where the thing is held. */
const HANDS: Record<HandPose | 'over', { f: readonly (readonly number[])[]; thumb: readonly V3[]; pad: V3; hold: V3 }> = {
  grip: { f: [[-3, 74, 94, 34], [-1, 76, 96, 36], [2, 78, 97, 36], [5, 80, 96, 36]], thumb: [[13, 12, 5], [29, 25, 12.5], [43, 32.5, 17.6], [55.5, 35, 18.6]], pad: [0, 0.7, -0.7], hold: [2, 53, 17] },
  over: { f: [[-3, 74, 94, 34], [-1, 76, 96, 36], [2, 78, 97, 36], [5, 80, 96, 36]], thumb: [[12, 12, 4], [19, 33, 20], [15, 54, 38], [0, 65, 46]], pad: [0, 0, -1], hold: [1, 53, 17] },
  palm: { f: [[9, 19, 9, 6], [2, 10, 12, 8], [-5, 1, 14, 11], [-13, -7, 14, 12]], thumb: [[13, 12, 4], [31, 33, 10], [43, 55, 15], [49, 75, 17]], pad: [-0.6, 0, 0.8], hold: [0, 55, 12.5] },
  offer: { f: [[4, 22, 30, 18], [0, 26, 30, 18], [-3, 30, 30, 18], [-8, 34, 32, 18]], thumb: [[13, 12, 6], [28, 33, 13], [27, 57, 20], [17.5, 76, 23]], pad: [-1, 0, 0], hold: [2, 44, 9] },
};
const FINGERS = { o: [[20, 62, 0], [6.8, 66, -0.8], [-6.8, 63.5, -0.4], [-19.2, 57, 1]] as V3[], len: [[32, 20, 14], [35, 23, 15], [32, 21, 15], [24, 15, 13]], w: [[6.9, 6.1, 5.4, 4.2], [7.1, 6.3, 5.6, 4.3], [6.8, 6.0, 5.3, 4.1], [6.0, 5.2, 4.6, 3.7]] };
export interface HandOpts extends NodeOpts {
  /** grip: a fist round an upright shaft (wands, swords, cups-04). palm: open, palm up (cups). offer: palm up, fingers curled behind a standing coin (pentacles). */
  pose?: HandPose;
  /** Which side of the picture the arm comes from. Always a right hand: from the right you see the inside of a grip, from the left its back. */
  from?: 'left' | 'right';
  /** grip only: thumb laid up along the shaft, or closed over the fingers. */
  thumb?: 'up' | 'over';
  skin?: number; line?: number;
  rays?: boolean;
  /** A turned-back sleeve round the wrist; on the cards the bare arm goes into the cloud. */
  cuff?: boolean;
  res?: number;
}
/** Drawn on the back of the closed hand, [x, y] to [x, y], thin to thick; +x is the thumb's side, +y the knuckles. */
const BACK = [[10.5, 40, 13.4, 58], [-0.5, 36, 0.2, 60], [-10.5, 42, -13, 57], [13, -2, 22, 34], [-9, -34, -13.5, -12]] as const;
/** Everything about a hand that the clay and the rays need: distance, and which mark is drawn where. `ink` = width of the lines. */
function handForm(pose: HandPose, thumb: 'up' | 'over', ink: number) {
  const P = HANDS[pose === 'grip' && thumb === 'over' ? 'over' : pose];
  const fingers = P.f.map(([spread, ...bend], i) => chain(FINGERS.o[i], [spread, 0], bend, FINGERS.len[i], FINGERS.w[i].map((w) => w * (pose === 'grip' ? 1.1 : 1))));
  const thumbs = rod(P.thumb, P.pad, [10.5, 8.4, 7.9, 5.8], 0.86);
  const flat = (a: V3, b: V3, w0: number, w1: number, h0: number, h1: number, cap: number): Bone => { const d = add(b, a, -1), l = Math.hypot(...d), y = d.map((v) => v / l) as unknown as V3, q = Math.hypot(y[0], y[1]), x: V3 = [y[1] / q, -y[0] / q, 0]; return { o: a, x, y, z: [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l, w0, w1, h0, h1, cap }; };
  const palm = [
    ...FINGERS.o.map((o, i) => flat([[8, 3, -1], [3, 2, -2], [-3, 2, -2], [-8, 3, -1]][i] as unknown as V3, o, 9, 7.6, 9, 7.6, 4)),
    flat([-10, -6, 0.5], [-19, 42, 3], 10, 7.8, 10, 7.4, 5), flat([0, -4, 2.8], [1, 50, 2.6], 15, 22, 8.4, 7, 4), flat([11, 10, 5], [17, 38, 4], 10, 9, 8, 7, 6),  thumbs[0],
    flat([0, -50, -1], [0, 18, -1], 17, 17, 13, 10, 2),
  ];
  const groups = [...fingers, thumbs.slice(1)], near0 = palm.map((m) => ballOf([m])), near1 = groups.map((f) => ballOf(f));
  let kx = NaN, ky = NaN, kz = NaN, last = 0, body = 0, a = 0, b = 0, who = 0, joint = 0;
  const probe = (x: number, y: number, z: number): number => {
    if (x === kx && y === ky && z === kz) return last;
    kx = x; ky = y; kz = z;
    let near = 1e9; body = a = b = 1e9; who = -1; joint = 0;
    for (let i = 0; i < palm.length; i++) if (near0[i](x, y, z) < body + 11) body = melt(body, boneAt(palm[i], x, y, z), 11);
    groups.forEach((f, i) => {
      if (near1[i](x, y, z) > Math.min(a, body) + 12) return;
      let d = 1e9, j = 0, min = 1e9;
      f.forEach((m, n) => { const e = boneAt(m, x, y, z); if (n === 0) near = Math.min(near, e); if (e < min) { min = e; j = n; } d = melt(d, e, 3); });
      if (d < a) { b = a; a = d; who = i; joint = j; } else b = Math.min(b, d);
    });
    last = Math.min(melt(body, near, pose === 'palm' ? 12 : 6), a);
    return last;
  };
  /** What is drawn here: 0 nothing, 1 a line, 2 a nail. */
  const markAt = (x: number, y: number, z: number): number => {
    probe(x, y, z);
    const p: V3 = [x, y, z];
    let mark = 0;
    const flat = pose === 'palm';
    if (!flat && a < 1.2 && b - a < 1.3 * ink) mark = 1;
    if (!flat && a < 1.2 && joint > 0 && Math.abs(body - a) < 0.9 * ink) mark = 1;
    // The line of life, from under the forefinger round the ball of the thumb.
    if (pose === 'grip' && a > 3 && z > 2 && x < 24 && y < 46 && Math.abs(Math.hypot(x - 27, y - 14) - 27) < 0.6 * ink && y > 10) mark = 1;
    // Smith's few strokes on the back of the fist: between the knuckles, along the thumb, one crease at the wrist.
    if (thumb === 'over' && z < 2 && a > 1.5 && BACK.some(([x0, y0, x1, y1]) => { const ex = x1 - x0, ey = y1 - y0, t = ((x - x0) * ex + (y - y0) * ey) / (ex * ex + ey * ey); return t > 0 && t < 1 && Math.hypot(x - x0 - ex * t, y - y0 - ey * t) < (0.35 + 0.55 * t) * ink; })) mark = 1;
    // An open hand is seen edge-on, finger behind finger: each is parted from the one behind it by a line along its far edge.
    if (flat && who > 0 && who < 4 && a < body) { const m = groups[who][joint], q = add(p, m.o, -1), X = dot(q, m.x) / m.w0; if (X > 0.12 && X < 0.8 && dot(q, m.z) > 0 && (joint < 2 || dot(q, m.y) < m.l * 0.5)) mark = 1; }
    if (who >= 0 && a < body) {
      const f = groups[who], m = f[f.length - 1], q = add(p, m.o, -1), X = Math.abs(dot(q, m.x)), Y = dot(q, m.y), Z = dot(q, m.z), w = m.w1 * 0.86;
      // One crease on the back of the knuckle.
      if (who < 4) { const b = f[f.length - 2], u = add(p, b.o, -1); if (Math.abs(dot(u, b.y) + 0.4) < 0.4 * ink && dot(u, b.z) < -b.h0 * 0.5 && Math.abs(dot(u, b.x)) < b.w0 * 0.42) mark = 1; }
      if (joint === f.length - 1 && Z < 0) {
        const e = Math.max(X - w, m.l * 0.42 - Y, Math.hypot(X, Math.max(0, Y - m.l * 0.9)) - w * 1.15);
        if (e < 0) mark = e > -1 * ink ? 1 : 2;
      }
    }
    return mark;
  };
  // The box it all fits in; the arm is cut off straight at −40.
  const ends = [...palm, ...groups.flat()].flatMap((m) => [[m.o, Math.max(m.w0, m.h0)], [add(m.o, m.y, m.l), Math.max(m.w1, m.h1)]] as [V3, number][]), side = (s: number) => [0, 1, 2].map((i) => s * Math.max(...ends.map(([p, r]) => s * p[i] + r)) + s);
  return { probe, mark: markAt, box: [...side(-1).map((v, i) => (i === 1 ? -40 : v)), ...side(1)], hold: P.hold };
}
/**
 * The great hand of the aces. Origin = the thing it holds: the axis of the shaft (grip), the middle of the palm (palm), where the
 * coin's rim rests (offer). ~140 units from wrist to fingertip at scale 1, for a shaft of radius 7.6 and a coin of 50.
 */
export function cloudHand(k: Kit, n: string, o: HandOpts = {}): string {
  const { pose = 'grip', from = pose === 'offer' ? 'left' : 'right', thumb = 'up', skin = 0xf6f0e6, line = 0x4a3148, rays = true, cuff = false, res = 1.6, ...node } = o;
  const up = pose === 'grip', { probe, mark, box, hold } = handForm(pose, thumb, Math.max(up ? 1 : 1.5, 0.5 / (o.scale ?? 1))), left = from === 'left';
  // A fist seen from the back turns its knuckles a little to us.
  const yaw = left ? (up ? 146 : 180) : 0, C = Math.cos(yaw / 57.29578), S = Math.sin(yaw / 57.29578);
  k.pivot(n, { shade: 0.62, ...node });
  k.pivot(`${n}.side`, { parent: n, rot: [0, yaw, 0] });
  const seat: NodeOpts = { parent: `${n}.side`, rot: up ? [0, 0, 90] : [-90, 0, 90], at: up ? [hold[1], -hold[0], -hold[2]] : [hold[1], -hold[2], hold[0]] };
  k.clay(`${n}.skin`, { ...seat, ...(node.shadow === false ? { shadow: false } : {}), res, soft: 4, turn: 0.16 }, (c) => c.shape(box, probe, (x, y, z) => [skin, line, mix(skin, 0xe9b9a6, 0.3)][mark(x, y, z)]));
  // A turned-back cuff with a gold hem; the cloud closes round its open end.
  if (cuff) k.clay(`${n}.cuff`, { ...seat, res: 2, turn: 0 }, (c) => {
    const hem = [[-46, 24.5, 20.5, 0, -1], [-27, 21.5, 17.5, 0, -1]];
    gem(c, hem, 12, CUFF, 15);
    polish(() => gem(c, [[-27, 21.5, 17.5, 0, -1], [-27, 23, 19, 0, -1], [-20.5, 22.2, 18.2, 0, -1], [-20.5, 17, 12.8, 0, -1]], 12, GOLD, 15));
  });
  if (rays) {
    /** Distance from the outline of the hand as we see it. */
    const flat = (X: number, Y: number): number => {
      let m = 1e9;
      for (let Z = -90; Z < 110;) { const x = X * C - Z * S, z = X * S + Z * C, d = up ? probe(Y + hold[0], hold[1] - x, z + hold[2]) : probe(hold[0] - z, hold[1] - x, Y + hold[2]); m = Math.min(m, d); Z += Math.max(2, d * 0.8); }
      return m;
    };
    const dir = left ? -1 : 1, end = (hold[1] + 12) * Math.abs(C), way: P2[] = [], at: [number, number, number, number][] = [], gap = 13;
    let X = end * dir, Y = 90;
    for (let i = 0; i < 60; i++) Y -= flat(X, Y) - gap;
    // Walk round it at arm's length, where the gaps between the fingers no longer show, from the top of the wrist to the underside.
    for (let i = 0; i < 400; i++) {
      const d = flat(X, Y), gx = flat(X + 1.5, Y) - flat(X - 1.5, Y), gy = flat(X, Y + 1.5) - flat(X, Y - 1.5), g = Math.hypot(gx, gy) || 1, a = gx / g, b = gy / g;
      way.push([X, Y]);
      X += -b * dir * 1.8 - a * (d - gap) * 0.7; Y += a * dir * 1.8 - b * (d - gap) * 0.7;
      if (i > 20 && X * dir > end) break;
    }
    // The bumps ironed out of that line, a ray stands on it at every even step, counted half-way up the rays so that they stay apart in the hollows.
    const even = (i: number): P2 => { let x = 0, y = 0, m = 0; for (let j = -9; j <= 9; j++) { const q = way[i + j], w = 10 - Math.abs(j); if (q) { x += q[0] * w; y += q[1] * w; m += w; } } return [x / m, y / m]; };
    let run = 9, was: P2 | undefined;
    for (let i = 4; i < way.length - 4; i++) {
      const [x, y] = even(i), p = even(i - 3), q = even(i + 3), l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = ((q[1] - p[1]) / l) * dir, b = (-(q[0] - p[0]) / l) * dir, mid: P2 = [x + a * 6, y + b * 6];
      if (was) run += Math.max(0, (mid[0] - was[0]) * -b * dir + (mid[1] - was[1]) * a * dir);
      was = mid;
      if (run > 5) { run = 0; at.push([x - a * 6, y - b * 6, a, b]); }
    }
    // Two drawings of the same light, long and short changing places.
    for (const f of [0, 1]) k.clay(`${n}.rays${f}`, { parent: n, at: pose === 'palm' ? [0, -9, -36] : [0, 0, up ? -8 : -17], ink: false, shadow: false, res: 2 }, (c) => c.glow(7, () => at.forEach(([x, y, a, b], i) => {
      const l = (i + f) % 2 ? 11.5 : 17; stroke(c, [x, y], [x + a * l, y + b * l], 2.7, 1.5, 0, 0xfffaea);
    })));
  }
  return n;
}
/** The light round the hand: call every frame. `beats` changes per loop, about one a second. */
export function radiate(r: Rig, n: string, t: number, beats = 6): void { const f = Math.floor(t * beats) % 2; r.show(`${n}.rays0`, f === 0); r.show(`${n}.rays1`, f === 1); }

// ================================================================= studio
/** The pale field of the aces, lit like the Knight. */
const studioOf = (draw: (k: Kit) => void, tick?: (r: Rig, t: number) => void, loop = 6) => defineScene({ loop, build(k) {
  k.sky({ stops: [[-1, 0xcfc6c4], [1, 0xc6bbbb]] });
  k.light({ dir: [-0.66, 0.66, 0.36], tones: 'day', ink: 0.55, area: { r: 200, at: [0, 60, 0] } });
  k.hold(loop * 8);
  draw(k);
}, tick, audio: { layers: [] } });
export const studioWand = studioOf((k) => {
  wand(k, 'ace', { length: 262, thick: 7.6, grip: 118, at: [-70, 0, 0] });
  wand(k, 'king', { at: [0, -40, 0] });
  wand(k, 'b', { at: [34, -40, 0], seed: 2, leaves: 2 });
  wand(k, 'c', { at: [64, -40, 0], seed: 3, leaves: 4, bend: 5 });
  wand(k, 'd', { at: [90, -40, 0], seed: 5, leaves: 1, length: 100, thick: 2 });
}, (r, t) => { for (const n of ['ace', 'king']) rustle(r, n, held(t, 48)); });
export const studioCup = studioOf((k) => {
  cup(k, 'hero', { kind: 'ace', at: [-64, 0, 0], water: 1 });
  cup(k, 'queen', { kind: 'queen', h: 100, at: [14, 0, 0] });
  cup(k, 'held', { h: 40, at: [64, 30, 0] });
  cup(k, 'full', { h: 40, at: [64, -30, 0], water: 0.8 });
  cup(k, 'small', { h: 26, at: [86, 30, 0] });
  cup(k, 'wide', { h: 26, wide: 1.25, at: [88, -30, 0] });
});
export const studioCoin = studioOf((k) => {
  pentacle(k, 'ace', { r: 50, at: [-50, 0, 0] });
  pentacle(k, 'held', { r: 20, at: [28, 24, 0] });
  pentacle(k, 'mid', { r: 14, at: [28, -24, 0] });
  pentacle(k, 'small', { r: 10, at: [62, 24, 0] });
  pentacle(k, 'tiny', { r: 5, at: [62, -24, 0] });
});
export const studioSword = studioOf((k) => {
  sword(k, 'ace', { kind: 'ace', size: 2.7, at: [-70, -70, 0] });
  (['arming', 'plain', 'great', 'justice'] as const).forEach((kind, i) => sword(k, kind, { kind, at: [-6 + i * 32, -40, 0] }));
});
/** The sizes they are printed at: a held row, a pattern row, and smaller still. */
export const studioSmall = studioOf((k) => {
  const row = (n: string, y: number, q: number) => {
    wand(k, `${n}w`, { length: 150 * q, thick: 2.6 * q, at: [-88, y, 0], grip: 75 * q, leaves: 2 }); wand(k, `${n}x`, { length: 150 * q, thick: 2.6 * q, seed: 4, at: [-62, y, 0], grip: 75 * q });
    sword(k, `${n}s`, { kind: 'plain', size: q * 1.3, at: [-34, y - 50 * q, 0] }); sword(k, `${n}a`, { size: q * 1.3, at: [-10, y + 50 * q, 0], rot: [0, 0, 180] });
    cup(k, `${n}c`, { h: 40 * q, at: [14, y, 0] }); cup(k, `${n}d`, { h: 40 * q, water: 1, at: [36, y, 0], rot: [18, 0, 0] });
    pentacle(k, `${n}p`, { r: 14 * q, at: [62, y, 0] }); pentacle(k, `${n}q`, { r: 14 * q, at: [92, y, 0], rot: [0, 38, 0] });
  };
  row('a', 90, 1); row('b', -38, 0.6); row('c', -112, 0.33);
});
export const studioGrip = studioOf((k) => { cloudHand(k, 'g'); wand(k, 'w', { length: 262, thick: 7.6, grip: 72 }); }, (r, t) => radiate(r, 'g', t));
export const studioFist = studioOf((k) => { cloudHand(k, 'g', { from: 'left', thumb: 'over' }); sword(k, 'w', { kind: 'ace', size: 2.7 }); }, (r, t) => radiate(r, 'g', t));
export const studioPalm = studioOf((k) => { cloudHand(k, 'g', { pose: 'palm' }); cup(k, 'c', { kind: 'ace', stand: true }); }, (r, t) => radiate(r, 'g', t));
export const studioTiny = studioOf((k) => { cloudHand(k, 'g', { from: 'left', scale: 0.24, thumb: 'over', skin: 0xe8b98a, rays: false }); cup(k, 'c', { h: 26 }); cloudHand(k, 'g2', { scale: 0.24, at: [60, 0, 0] }); wand(k, 'w', { at: [60, 0, 0], length: 80, thick: 1.8 }); });
export const studioOffer = studioOf((k) => { cloudHand(k, 'g', { pose: 'offer' }); pentacle(k, 'p', { r: 50, hold: 'rim' }); }, (r, t) => radiate(r, 'g', t));
