import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { signs } from '../signs';
import { PAINT, TARMAC } from './edges';
import { board, cut, post, put, tube, type Cut } from './kit';

/** Metres the ground between two branches is filled in for: until they're this far apart. */
const APART = 15;

/** The end of a road that splits: crash barrels, a flashing arrow each way, and the blunt nose of the two barriers behind them. */
export function nose(c: ChunkCtx): void {
  const { leg, solid: m, glows } = c, L = leg.length, S = signs();
  // Yellow barrels in a wedge, narrow end first.
  const rows: [number, number[]][] = [[9.2, [0]], [8.1, [0]], [7, [-0.52, 0.52]], [5.9, [-0.52, 0.52]], [4.8, [-0.95, 0, 0.95]], [3.7, [-0.95, 0, 0.95]]];
  for (const [back, ds] of rows) {
    const q = cut(leg, L - back);
    for (const d of ds) {
      tube(m, q, [[d, 0, 0], [d, 0.95, 0]], 0.42, 0.46, { color: [0.93, 0.62, 0.08], kind: K.STEEL }, 8); tube(m, q, [[d, 0.4, 0], [d, 0.62, 0]], 0.465, 0.465, { color: [0.9, 0.9, 0.85], kind: K.REFLECT }, 8);
      tube(m, q, [[d, 0.95, 0], [d, 0.98, 0]], 0.46, 0.05, { color: [0.18, 0.18, 0.2] }, 8);
    }
  }
  const q = cut(leg, L - 2.2), [u0, v0, u1, v1] = S.uv('beacon');
  // The board: two arrows back to back over black and yellow.
  post(m, q, 0, 0, 2.5, 1.05, 0.5, PAINT.concrete, 1.4); for (const e of [-1, 1]) tube(m, q, [[e * 0.8, 0, 0.3], [e * 0.8, 3.1, 0.3]], 0.06, 0.06, PAINT.steel, 4);
  m.near(q.s, 98, 2).use({ color: [0.1, 0.1, 0.13], kind: K.METAL }); { const [x, y, z] = put(q, 0, 1.25, 0.18); m.box(x, y, z, q.heading, 2.7, 1.85, 0.12); }
  m.use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.75 }); board(m, q, -1.3, 1.9, -0.02, 3.05, [u0, v0, u1, v1], 0.06); board(m, q, 0.02, 1.9, 1.3, 3.05, [u1, v0, u0, v1], 0.06);
  m.use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.3 }); const [a, b, d, e] = S.uv('stripes'); board(m, q, -1.3, 1.3, 1.3, 1.84, [a, b, d, e], 0.06);
  for (const s of [-1, 1]) { const [x, y, z] = put(q, s * 1.05, 3.12, 0.2); m.use({ color: [1, 0.55, 0.05], kind: K.FLASH, glow: 1, seed: s < 0 ? 0 : 0.5 }).box(x, y, z, q.heading, 0.26, 0.26, 0.2); glows.add(put(q, s * 1.05, 3.25, 0), [1, 0.5, 0.06], 1.1, 1); }
}

/** Ground between the twins from the nose to where they've really parted. Built by the left one. */
export function wedge(c: ChunkCtx): void {
  const { leg, from, to, solid: m } = c, B = leg.twin; if (!B || leg.offset > 0) return;
  const step = 5, isWild = (l: typeof leg): boolean => l.spec.place === 'touge' || l.spec.place === 'coast', wild = isWild(leg), CONC = { color: [0.3, 0.3, 0.33] as Rgb, kind: K.CONCRETE };
  for (let s = from; s < Math.min(to, 200); s += step) {
    const p = cut(leg, s), q = cut(leg, s + step), p2 = cut(B, s), q2 = cut(B, s + step);
    const a = put(p, p.half, 0), b = put(p2, -p2.half, 0), e = put(q2, -q2.half, 0), f = put(q, q.half, 0), gap = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const lay = (h0: number, h1: number): void => m.quad([a[0], a[1] + h0, a[2]], [b[0], b[1] + h0, b[2]], [e[0], e[1] + h1, e[2]], [f[0], f[1] + h1, f[2]], { uv: [30, s, 30 + gap, s + step], roads: [[s, p.half * p.k, 0], [s, p.half * p.k + 1, 0], [s + step, q.half * q.k + 1, 0], [s + step, q.half * q.k, 0]] });
    // Each branch brings its own ground as far as the middle: paving on the town's half, grass on the hill's.
    const halves = (far: boolean): void => {
      const h = (u: number[], v: number[]): [number, number, number] => [(u[0]! + v[0]!) / 2, (u[1]! + v[1]!) / 2 + 0.01, (u[2]! + v[2]!) / 2], M = h(a, b), Q = h(e, f), up = (u: number[]): [number, number, number] => [u[0]!, u[1]! + 0.01, u[2]!];
      const R = { roads: [[s, p.half * p.k, 0], [s, p.half * p.k + 1, 0], [s + step, q.half * q.k + 1, 0], [s + step, q.half * q.k, 0]] as [number, number, number][] };
      m.use(far ? CONC : PAINT.grass); m.quad(up(a), M, Q, up(f), { uv: [30, s, 30 + gap / 2, s + step], ...R }); m.use(far ? PAINT.grass : CONC); m.quad(M, up(b), up(e), Q, { uv: [30 + gap / 2, s, 30 + gap, s + step], ...R });
    };
    if (s < 40) m.use({ color: TARMAC[leg.spec.place], kind: K.ASPHALT, glow: 0, seed: 0.4 }); else m.use(wild ? PAINT.grass : CONC);
    if (s >= 40 && wild !== isWild(B)) halves(isWild(B)); else lay(0.01, 0.01);
    if (gap > APART) { // the deck stops here: close it off down to the ground
      m.use(wild ? PAINT.dirt : PAINT.concrete); m.quad([f[0], f[1] - (wild ? 6 : 2.4), f[2]], [e[0], e[1] - (wild ? 6 : 2.4), e[2]], e, f, { roads: [[s, 99, 0], [s, 99, 0], [s, 99, 1], [s, 99, 1]] });
      m.use(PAINT.concrete); { const w = Math.hypot(e[0] - f[0], e[2] - f[2]), x = (e[0] + f[0]) / 2, z = (e[2] + f[2]) / 2; m.near(s, 99, 1).box(x, Math.min(e[1], f[1]) - 0.3, z, Math.atan2(e[2] - f[2], e[0] - f[0]), w, 1.3, 0.3); }
      break;
    }
  }
}

/** Where the road changes hands, the two styles of barrier meet at a stout striped post on each side. */
export function join(c: ChunkCtx): void {
  const { leg, solid: m } = c, q: Cut = cut(leg, 0), S = signs(), [u0, v0, u1, v1] = S.uv('stripes');
  for (const side of leg.offset ? [leg.offset < 0 ? -1 : 1] : [-1, 1]) {
    const d = side * (q.half + 0.42); post(m, q, d, -0.4, 0.84, 1.75, 1.5, PAINT.concrete);
    m.near(q.s, 98, 1).use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.12 }); board(m, q, d - 0.36, 0.25, d + 0.36, 1.25, side < 0 ? [u0, v0, u0 + (u1 - u0) * 0.5, v1] : [u0 + (u1 - u0) * 0.5, v0, u0, v1], -0.77);
  }
}
