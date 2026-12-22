import type { Clay, P2, V3 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, held, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';

/** Metals and marks every emblem shares. GOLD is the deck's yellow; BRONZE is the line drawn on it. */
export const GOLD = 0xf2be40, BRONZE = 0x6e3522, STEEL = 0xc4d2dc, WOOD = 0xb84f2d, LEAF = 0x63a040;
const HOLLOW = 0x5a2a26, RUBY = 0xb3263a, WATER = 0x6cb6d6;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = (n: number, r: number, from = 90, r2 = r): P2[] => Array.from({ length: n }, (_, i) => { const a = (from / 180 + (i * 2) / n) * Math.PI, q = i & 1 ? r2 : r; return [Math.cos(a) * q, Math.sin(a) * q] as const; });

type Rings = readonly (readonly number[])[];
type Tint = number | ((facet: number, ring: number) => number);
const lerp3 = (A: V3, B: V3, t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
/** One flat facet: A, B along one edge, C, D along the opposite one (AC and BD are its sides). Both faces show. */
const face4 = (c: Clay, A: V3, B: V3, C: V3, D: V3, col: number): void => {
  // It has no thickness, only its first cell is kept, and a grid below zero asks the mesher for no more than that.
  c.sheet(Object.assign((u: number, v: number) => { const s = Math.min(1, u * 2); return lerp3(lerp3(A, B, s), lerp3(C, D, s), Math.min(1, v * 2)); }, { grid: [-1e6, -1e6] as const }), 1e-9, (u, v) => (u < 0.5 && v < 0.5 ? col : -1));
};
const ringAt = (rings: Rings, sides: number, spin: number) => (i: number, j: number): V3 => { const [y, a, b = a, dx = 0, dz = 0] = rings[j], t = (spin / 180 - (i * 2) / sides) * Math.PI; return [dx + Math.cos(t) * a, y, dz + Math.sin(t) * b]; };
/**
 * Turned and cut: flat facets through rings [y, radius x, radius z?, dx?, dz?] of `sides` corners. Like `plate`, but
 * drawn from corner to corner instead of carved from cells, so every plane is one tone with ruler-straight
 * edges at any size. `spin` in degrees; 180 / sides puts a face to +x, 0 a corner. Radius 0 closes an end.
 */
function gem(c: Clay, rings: Rings, sides: number, col: Tint, spin = 0): void {
  const at = ringAt(rings, sides, spin);
  for (let j = 0; j < rings.length - 1; j++) {
    const lid = rings[j][1] === 0 || rings[j + 1][1] === 0, e = rings[j][1] === 0 ? j + 1 : j;
    // A flat end is cut in slices, not like a cake: half the facets.
    if (lid && rings[j][0] === rings[j + 1][0]) { for (let i = 0; i < (sides >> 1) - (sides & 1 ? 0 : 1); i++) face4(c, at(i, e), at(sides - 1 - i, e), at(i + 1, e), at(sides - 2 - i, e), typeof col === 'number' ? col : col(i, j)); continue; }
    for (let i = 0; i < sides; i++) face4(c, at(i + 1, j), at(i, j), at(i + 1, j + 1), at(i, j + 1), typeof col === 'number' ? col : col(i, j));
  }
}
/** A flat stroke between two points of the plane z, pointed or blunt at its ends: the drawn line. */
const stroke = (c: Clay, [ax, ay]: P2, [bx, by]: P2, w0: number, w1: number, z: number, col: number): void => {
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
function blade(c: Clay, l: number, col: number, w = 0.36): void {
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
  ].sort((a, b) => a[0] - b[0]).filter((q, i, a) => !i || q[0] - a[i - 1][0] > R * 0.6).map(([y, r, s]) => [y, r, r, off(y, 0) + s, off(y, 1)]);
  k.clay(n, { ...node, res }, (c) => {
    gem(c, [[rings[0][0], 0, 0, rings[0][3], rings[0][4]], ...rings, [y0 + L, 0, 0, off(y0 + L, 0), off(y0 + L, 1)]], sides, wood, spin);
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
  /** Origin at the hand, just under the knop (default), or under the foot. */
  stand?: boolean;
  /** How full, 0–1 (nothing drawn at 0). */
  water?: number;
  gold?: number; liquid?: number; res?: number;
}
/** The letter of the ace: a W upside down, as Smith drew it. Strokes [x, y, x, y, width], in a box ±1. */
const LETTER = [[-0.86, -1, -0.8, 1, 0.34], [-0.8, 1, 0.05, -0.45, 0.2], [0.05, -0.45, 0.72, 1, 0.34], [0.72, 1, 0.9, -1, 0.2], [-1.12, -1, -0.56, -1, 0.14], [0.62, -1, 1.18, -1, 0.14], [-1.0, 1, -0.6, 1, 0.14], [0.5, 1, 0.94, 1, 0.14]] as const;
export function cup(k: Kit, n: string, o: CupOpts = {}): string {
  const { kind = 'plain', h = kind === 'plain' ? 26 : kind === 'ace' ? 111 : 60, stand, water = 0, gold = GOLD, liquid = WATER, res = 2, ...node } = o;
  const S = (p: Rings) => p.map(([y, r]) => [y * h, r * h, r * h]), T = Math.max(0.7, 0.02 * h) / h;
  return k.clay(n, { ...node, res }, (c) => c.at([0, stand ? h * 0.52 : 0, 0], 0, () => {
    /** The lip, the dark within, and what it holds. `bowl` = outside rings, lowest first. */
    const inside = (bowl: Rings, sides: number, spin: number) => {
      const [top, r] = bowl[bowl.length - 1], well = [[bowl[0][0] + 0.05, 0], ...bowl.slice(1).map(([y, q]) => [y, Math.min(q, r - 0.02) - T])];
      c.metal(() => gem(c, S([[top, r], [top, r - T]]), sides, gold, spin));
      gem(c, S(well), sides, HOLLOW, spin);
      if (!water) return;
      const y = top - 0.02 - 0.24 * (1 - water), i = Math.max(1, well.findIndex((e) => e[0] >= y)), A = well[i - 1], B = well[i], q = A[1] + ((B[1] - A[1]) * (y - A[0])) / (B[0] - A[0]), glint = mix(liquid, 0xffffff, 0.65);
      gem(c, S([[y, 0], [y, q]]), sides, liquid, spin);
      c.at([0, y * h + 0.12, 0], [-90, 0, 0], () => { stroke(c, [-q * h * 0.5, -q * h * 0.25], [q * h * 0.3, -q * h * 0.45], 0.4, q * h * 0.14, 0, glint); stroke(c, [q * h * 0.1, q * h * 0.42], [q * h * 0.52, q * h * 0.3], q * h * 0.1, 0.3, 0, glint); });
    };
    if (kind === 'plain') {
      const bowl = [[0.06, 0.05], [0.14, 0.1], [0.42, 0.205], [0.43, 0.228], [0.48, 0.228]];
      c.metal(() => {
        gem(c, S(bowl), 8, gold, 22.5);
        gem(c, S([[-0.52, 0], [-0.52, 0.215], [-0.48, 0.215], [-0.3, 0.1], [0.0, 0.05]]), 6, gold, 0);
        gem(c, S([[-0.01, 0.05], [0.03, 0.1], [0.07, 0.05]]), 6, gold, 0);
      });
      inside(bowl, 8, 22.5);
    }
    if (kind === 'ace') {
      const bowl = [[0.1, 0.05], [0.125, 0.14], [0.175, 0.215], [0.395, 0.268], [0.405, 0.29], [0.465, 0.29], [0.48, 0.28]];
      c.metal(() => {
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
      c.metal(() => {
        gem(c, S([[-0.52, 0], [-0.52, 0.15], [-0.49, 0.15], [-0.42, 0.06], [-0.3, 0.045]]), 8, gold, 22.5);
        gem(c, S([[-0.32, 0.04], [-0.29, 0.075], [-0.26, 0.04], [-0.15, 0.04]]), 8, gold, 22.5);
        gem(c, S([[-0.18, 0.045], [-0.15, 0.08], [-0.08, 0.08], [-0.05, 0.05]]), 8, gold, 22.5);
        gem(c, S([[-0.05, 0.05], [0.0, 0.13], [0.0, 0.165], [0.02, 0.165], [0.02, drum], [0.145, drum], [0.145, 0.17], [0.17, 0.17], [0.265, 0.065]]), 8, gold, 22.5);
        for (const [y, q] of [[0.265, 0.058], [0.305, 0.046], [0.338, 0.034]]) gem(c, S([[y - 0.004, q * 0.6], [y + 0.018, q], [y + 0.042, q * 0.6]]), 8, gold, 22.5);
        gem(c, S([[0.37, 0.018], [0.41, 0.014], [0.41, 0]]), 6, gold);
        c.box(0, 0.445 * h, 0, 0.026 * h, 0.09 * h, 0.026 * h, 0, gold); c.box(0, 0.452 * h, 0, 0.082 * h, 0.026 * h, 0.026 * h, 0, gold);
        c.mirror(() => {
          c.box(0.17 * h, -0.115 * h, 0, 0.21 * h, 0.032 * h, 0.036 * h, 0, gold); c.box(0.262 * h, -0.085 * h, 0, 0.034 * h, 0.09 * h, 0.036 * h, 0, gold);
          c.at([0.262 * h, -0.045 * h, 0], 0, () => gem(c, S([[0, 0], [0, 0.05], [0.016, 0.05], [0.016, 0.042], [0.09, 0.026], [0.125, 0.014], [0.125, 0]]), 6, gold));
          c.ball(0.255 * h, 0.1 * h, 0, 0.022 * h, gold);
        });
      });
      for (let i = 0; i < 8; i++) { const d = 0.034; face4(c, side(i, 0.035, -d), side(i, 0.035, d), side(i, 0.1, -d), side(i, 0.1, d), HOLLOW); face4(c, side(i, 0.1, -d), side(i, 0.1, d), side(i, 0.13, 0), side(i, 0.13, 0), HOLLOW); }
      c.gloss(() => c.at([0, -0.115 * h, 0.074 * h], [90, 0, 0], () => gem(c, S([[0, 0.028], [0.018, 0.012], [0.018, 0]]), 6, RUBY, 30)));
      // The angels' wings, one to each arm, folded up like a new moon.
      c.mirror(() => { const w: P2[] = [[0.268, 0.03], [0.3, -0.005], [0.345, 0.06], [0.355, 0.15], [0.31, 0.24]], e: P2[] = [[0.268, 0.03], [0.284, 0.045], [0.304, 0.08], [0.314, 0.14], [0.31, 0.24]]; for (let i = 0; i < 4; i++) for (const z of [0.008, -0.008]) face4(c, [e[i][0] * h, e[i][1] * h, z * h], [w[i][0] * h, w[i][1] * h, z * h * 0.2], [e[i + 1][0] * h, e[i + 1][1] * h, z * h], [w[i + 1][0] * h, w[i + 1][1] * h, z * h * 0.2], i & 1 ? 0xf3e2bd : 0xe2c78e); });
    }
  }));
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
  return k.clay(n, { ...node, res }, (c) => c.at([0, hold === 'rim' ? r : 0, 0], 0, () => {
    const f = big ? t - r * 0.025 : t;
    c.metal(() => c.at([0, 0, 0], [90, 0, 0], () => {
      gem(c, [[-t + b, r], [t - b, r]], sides, dark);
      for (const s of [1, -1]) gem(c, big ? [[s * (t - b), r], [s * t, r - b], [s * t, step], [s * f, step - (t - f)], [s * f, 0]] : [[s * (t - b), r], [s * t, r - b], [s * t, 0]], sides, gold);
    }));
    c.mirrorZ(() => {
      // Points and inner corners of the star; `in` = its outline moved inward by the width of the line.
      const P = turn(10, R, 90, R * 0.382), Q = turn(10, R - w / Math.sin(Math.PI / 10), 90, R * 0.382 - w / Math.sin(Math.PI * 0.3)), V = R * 0.382 - w / Math.cos(Math.PI / 5), z = f + 0.15;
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
}
/** Blade [from, length, half width at the hilt and near the tip, half thickness], guard [half length, half height in the middle and at the ends], grip [length below the guard, radius], pommel radius. */
const SWORDS = {
  plain: { blade: [9, 76, 3.1, 2.3, 0.9], guard: [11.5, 1.2, 2.3], hilt: [11, 1.5], pommel: 2.7 },
  ace: { blade: [9, 76, 2.9, 2.5, 0.8], guard: [17.5, 1.5, 3.1], hilt: [15, 1.7], pommel: 2.6 },
  great: { blade: [8, 100, 3.0, 2.6, 0.9], guard: [10.5, 1.5, 1.5], hilt: [19, 1.5], pommel: 2.6 },
  justice: { blade: [8, 82, 2.7, 2.2, 0.9], guard: [10.5, 1.0, 1.0], hilt: [13, 1.4], pommel: 2.5 },
} as const;
/** A sword. The grip is at the origin, the blade rises along +y, its flat to +z. ~96 units long at size 1. */
export function sword(k: Kit, name: string, o: SwordOpts = {}): string {
  const { kind = 'arming', size = 1, res = kind === 'arming' ? 1.6 : 2, ...rest } = o;
  if (kind !== 'arming') {
    const { steel = 0x8cc0d6, gold = GOLD, grip = kind === 'justice' ? 0x6a2638 : 0x35415f, ...node } = rest, d = SWORDS[kind], [y0, L, w0, w1, th] = d.blade, [gx, g0, g1] = d.guard, [hl, hr] = d.hilt, white = mix(steel, 0xf4f8f6, 0.82), fit = kind === 'justice' ? gold : steel;
    // The hand closes under the guard.
    return k.clay(name, { ...node, res }, (c) => c.at([0, 0, 0], 0, () => {
      const tip = y0 + L, guard = 6.6;
      c.metal(() => {
        // One half of the blade is drawn dark, the other light, on both faces.
        for (const z of [1, -1]) for (const s of [1, -1]) {
          const at = (q: number, y: number, t = th): [V3, V3] => [[0, y, z * t], [s * q, y, 0]], A = at(w0, y0), B = at(w1, tip - w1 * 2.4), C = at(0, tip, 0), col = s * z < 0 ? steel : white;
          face4(c, A[0], A[1], B[0], B[1], col); face4(c, B[0], B[1], C[0], C[1], col);
        }
        // Collar, guard, pommel.
        if (kind !== 'justice') { const u = kind === 'ace' ? 1.35 : 1, a = [[guard, w0 * 1.75, 2.2], [y0 + 3.2 * u, w0 * 1.3, 1.8], [y0 + 3.2 * u, w0 * 1.5, 2.0], [y0 + 4.2 * u, w0 * 1.5, 2.0], [y0 + 4.2 * u, 0, 0]].map(([y, a, b]) => [y, a / 0.924, b / 0.924]); gem(c, a, 8, (i, j) => (j === 2 || i === 6 ? white : steel), 22.5); }
        const bar = [[-gx, 0], [-gx, g1], [-gx * 0.45, g0 * 1.05], [0, g0], [gx * 0.45, g0 * 1.05], [gx, g1], [gx, 0]].map(([x, h]) => [x, h * 1.414, h ? (kind === 'ace' ? 2.4 : 1.9) * 1.414 : 0]);
        c.at([0, guard, 0], [0, 0, -90], () => gem(c, bar, 4, fit, 45));
        if (kind === 'justice') c.mirror(() => { for (const [x, y] of [[gx + 1.6, 0], [gx, 1.9], [gx, -1.9]]) c.at([x, guard + y, 0], [90, 0, 0], () => gem(c, [[-1.2, 0], [-1.2, 1.2], [0, 1.7], [1.2, 1.2], [1.2, 0]], 8, gold, 22.5)); });
        const p = d.pommel; c.at([0, guard - hl - p * 0.8, 0], 0, () => gem(c, [[-p, 0], [-p, p * 0.45], [-p * 0.45, p], [p * 0.45, p], [p, p * 0.45]], 8, kind === 'justice' ? gold : (i) => (i === 5 ? white : steel), 22.5));
      });
      gem(c, [[guard - hl, hr * 0.9], [guard - hl * 0.45, hr * 1.12], [guard, hr * 0.95]], 6, grip, 0);
      if (kind === 'ace') c.mirrorZ(() => c.mirror(() => { for (let i = 0; i < 3; i++) stroke(c, [gx - 1.4 - i * 1.5, guard - g1 * 0.72 + i * 0.25], [gx - 1.4 - i * 1.5, guard + g1 * 0.72 - i * 0.25], 0.5, 0.5, 2.55, 0x2c4a66); }));
    }, size));
  }
  const { steel = STEEL, gold = 0xe0b24a, grip = 0x3a2230, ...node } = rest;
  return k.clay(name, { ...node, res }, (c) => c.at([0, 0, 0], 0, () => {
    const L = 76, y0 = 8;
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
  cup(k, 'tiny', { h: 18, at: [86, -30, 0] });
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
  const row = (n: string, y: number, q: number) => { wand(k, `${n}w`, { length: 150 * q, thick: 2.6 * q, at: [-70, y, 0], grip: 75 * q }); wand(k, `${n}x`, { length: 150 * q, thick: 2.6 * q, seed: 4, at: [-50, y, 0], rot: [0, 0, -24], grip: 75 * q }); sword(k, `${n}s`, { kind: 'plain', size: q * 1.2, at: [-24, y - 42 * q, 0] }); sword(k, `${n}a`, { size: q * 1.2, at: [-4, y + 42 * q, 0], rot: [0, 0, 180] }); cup(k, `${n}c`, { h: 40 * q, at: [18, y, 0] }); cup(k, `${n}d`, { h: 40 * q, water: 1, at: [38, y, 0], rot: [18, 0, 0] }); pentacle(k, `${n}p`, { r: 14 * q, at: [62, y, 0] }); pentacle(k, `${n}q`, { r: 14 * q, at: [84, y, 0], rot: [0, 38, 0] }); };
  row('a', 80, 1); row('b', -5, 0.65); row('c', -62, 0.4);
});
