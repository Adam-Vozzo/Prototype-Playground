import type { Rgb } from '../../core/types';
import { K, type Brush, type Mesher } from '../../paint/mesher';
import type { ChunkCtx } from '../chunk';
import { signs } from '../signs';
import { PAINT } from './edges';
import { board, cut, patch, post, put, sweep, tube, type Cut, type Profile, type Vec } from './kit';
import { moundHeight } from './layout';

const LEDGE: Profile = [[0, 0], [0, 0.86], [0.06, 0.92], [0.6, 0.92]], BORE: Profile = [[0.6, 0.92], [0.66, 2.6], [0.5, 3.6], [0.05, 4.5], [-0.75, 5.25], [-1.9, 5.85]];
const CROWN = 6.15, TOP = 10.5;
const LINING: Record<string, Rgb> = { bayshore: [0.62, 0.62, 0.6], inner: [0.6, 0.57, 0.5], touge: [0.42, 0.41, 0.4], coast: [0.56, 0.58, 0.56] };

/** Inside of a tunnel over these cross-sections. Goes to its own mesh, which is lit by tunnel lamps. */
export function bore(c: ChunkCtx, m: Mesher, list: Cut[]): void {
  const { leg, glows } = c, a = list[0]!.s, b = list[list.length - 1]!.s, tile: Brush = { color: LINING[leg.spec.place]!, kind: K.BORE, seed: leg.spec.place === 'bayshore' || leg.spec.place === 'coast' ? 0 : 1 };
  for (const side of [-1, 1] as const) { sweep(m, list, side, LEDGE, PAINT.concrete); sweep(m, list, side, BORE, tile); }
  m.use(tile);
  for (let i = 0; i + 1 < list.length; i++) { const p = list[i]!, q = list[i + 1]!, e = 1.9; patch(m, p, q, p.half - e, 5.85, 0, CROWN, q.half - e, 5.85, 0, CROWN, 6, 10); patch(m, p, q, 0, CROWN, -p.half + e, 5.85, 0, CROWN, -q.half + e, 5.85, 10, 6); }
  const every = (gap: number, off: number, f: (q: Cut, i: number) => void): void => { for (let i = Math.ceil((a - off) / gap); i * gap + off < b; i++) f(cut(leg, i * gap + off), i); };
  every(14, 0, (q) => { for (const side of [-1, 1]) { const d = side * (q.half - 1.8); post(m, q, d, 5.42, 0.42, 0.26, 1.7, PAINT.dark); m.near(q.s, 98, 5).use({ color: [1, 0.74, 0.4], glow: 1 }); const [x, y, z] = put(q, d, 5.36); m.box(x, y, z, q.heading, 0.32, 0.07, 1.5, { top: false, bottom: true }); glows.add(put(q, d, 5.3), [1, 0.58, 0.24], 0.85, 0.7); } });
  every(98, 49, (q) => { for (const x of leg.spec.place === 'touge' ? [0] : [-1.35, 1.35]) { const B: Brush = { color: [0.42, 0.45, 0.48], kind: K.STEEL }; tube(m, q, [[x, 5.0, -2.3], [x, 5.0, 2.3]], 0.56, 0.56, B, 9); tube(m, q, [[x, 5.0, -2.31], [x, 5.0, -2.25]], 0.02, 0.5, { color: [0.05, 0.06, 0.09] }, 9); post(m, q, x, 5.5, 0.1, 0.6, 2.4, PAINT.dark); } });
  const S = signs();
  every(56, 28, (q) => {
    const d = -q.half - 0.12; m.near(q.s, 98, 2).use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.85 }); board(m, q, d - 0.42, 2.35, d + 0.42, 2.77, S.uv('exitway'), -0.09); post(m, q, d, 2.33, 0.88, 0.46, 0.14, { color: [0.1, 0.3, 0.2] }, 0);
    glows.add(put(q, d, 2.56, -0.2), [0.25, 0.9, 0.5], 0.7, 0.6);
  });
  every(112, 42, (q) => { const d = -q.half - 0.42; post(m, q, d, 0.92, 0.5, 1.5, 0.5, { color: [0.12, 0.42, 0.26], kind: K.METAL }); m.near(q.s, 98, 2).use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.7 }); board(m, q, d - 0.24, 1.5, d + 0.24, 2.14, S.uv('sos'), -0.27); post(m, q, d, 2.44, 0.14, 0.14, 0.14, { color: [1, 0.16, 0.1], glow: 1 }); glows.add(put(q, d, 2.5), [1, 0.16, 0.08], 0.45, 0.5); });
}

/** The tower an undersea tunnel breathes through: two striped sails standing on the island, lit from below. */
function vent(c: ChunkCtx, s: number): void {
  const m = c.solid, q = cut(c.leg, s), d = -q.half - 15;
  m.near(s, 98, 10); post(m, q, d + 3, 5, 22, 4.4, 15, PAINT.concrete);
  for (const [dx, tall, lean] of [[-2.5, 38, 1.6], [7, 27, -1.2]] as const) for (let i = 0; i < 9; i++) {
    const a = i / 9, b = (i + 1) / 9, r = (k: number): number => 4.6 * (1 - 0.52 * k), x = (k: number): number => d + dx + lean * k, warm = 0.1 + 0.32 * Math.pow(1 - a, 2);
    tube(m, q, [[x(a), 8.5 + tall * a, 0], [x(b), 8.5 + tall * b, 0]], r(a), r(b), { color: i % 2 ? [0.12, 0.3, 0.62] : [0.8, 0.79, 0.74], kind: K.PARAPET, glow: warm * 0.5 }, 10);
    if (i === 8) for (const e of [-1, 1]) c.glows.add(put(q, x(1) + e * 1.6, 9.2 + tall, 0), [1, 0.12, 0.08], 1.5, 0.2);
  }
  for (const e of [-6, 3, 12]) c.glows.add(put(q, d + e, 9.6, -5), [0.9, 0.62, 0.34], 2.2, 0.3);
}

/** The mouth: a wall with depth, a collar round the opening, a name plate and lamps on it. `out` is 1 at the way in, -1 at the way out. */
export function portal(c: ChunkCtx, s: number, out: 1 | -1): void {
  const { leg, solid: m, glows } = c, q = cut(leg, s), h = q.half, touge = leg.spec.place === 'touge', skin: Brush = touge ? PAINT.stone : PAINT.concrete;
  const open: [number, number][] = [[h + 0.6, -3], ...BORE.map(([o, y]) => [h + o, y] as [number, number]), [0, CROWN]], arch = [...open.map(([d, y]) => [-d, y] as [number, number]), ...open.reverse().slice(1)];
  const at = (d: number, y: number, ds: number): Vec => put(q, d, y, ds * out);
  const face = (a: Vec, b: Vec, e: Vec, f: Vec, r: [number, number][]): void => { const R = r.map(([d, y]) => [s, d * q.k, y] as [number, number, number]), uv: [number, number, number, number] = [r[0]![0], r[0]![1], r[1]![0], r[2]![1]]; m.quad(a, b, e, f, { uv, roads: R }); };
  const wing = h + 14, plate = Math.min(4.6, h * 0.8);
  /** A strip of the front, two lamps' light running down it. */
  const lit = (d: number, y: number): void => {
    const r = Math.hypot((Math.abs(d) - plate * 0.7) * 0.75, (9.8 - y) * 0.42), k = out > 0 ? Math.exp(-r * r * 0.22) : 0, C = skin.color, [x, Y, z] = at(d, y, 0), n = q.heading;
    m.use({ color: [C[0] + k * 0.42, C[1] + k * 0.2, C[2] - k * 0.12], kind: skin.kind, glow: k * 0.3 }); m.vert(x, Y, z, -Math.sin(n) * out, 0, Math.cos(n) * out, d, y, [s, d * q.k, y]);
  };
  const wall = (d0: number, y0: number, t0: number, d1: number, y1: number, t1: number): void => {
    for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, p = y0 + (t0 - y0) * a, P = y0 + (t0 - y0) * b, r = y1 + (t1 - y1) * a, R = y1 + (t1 - y1) * b; lit(d0, p); lit(d1, r); lit(d1, R); lit(d0, p); lit(d1, R); lit(d0, P); }
  };
  for (let i = 0; i + 1 < arch.length; i++) {
    const [d0, y0] = arch[i]!, [d1, y1] = arch[i + 1]!; m.use(skin);
    if (d1 > d0 + 0.01) wall(d0, y0, TOP, d1, y1, TOP);
    // Collar: a lip standing 1.3 m proud, half a metre thick.
    const g = (d: number, y: number): [number, number] => [d * (1 + 0.55 / h), y + (y > 0 ? 0.5 * Math.min(1, y / 4) : 0)], [e0, z0] = g(d0, y0), [e1, z1] = g(d1, y1);
    m.use({ color: [0.56, 0.55, 0.55], kind: K.PARAPET });
    face(at(d0, y0, -1.3), at(d1, y1, -1.3), at(e1, z1, -1.3), at(e0, z0, -1.3), [[d0, y0], [d1, y1], [e1, z1], [e0, z0]]);
    face(at(d0, y0, 0), at(d1, y1, 0), at(d1, y1, -1.3), at(d0, y0, -1.3), [[d0, y0], [d1, y1], [d1, y1], [d0, y0]]); face(at(e0, z0, -1.3), at(e1, z1, -1.3), at(e1, z1, 0), at(e0, z0, 0), [[e0, z0], [e1, z1], [e1, z1], [e0, z0]]);
  }
  m.use(skin);
  for (const e of [-1, 1]) {
    const d0 = h + 0.6; for (let i = 0; i < 9; i++) { const u = d0 + ((wing - d0) * i) / 9, v = d0 + ((wing - d0) * (i + 1)) / 9, top = (d: number): number => TOP - ((d - d0) / (wing - d0)) * (TOP - 7.6); if (e > 0) wall(u, -4, top(u), v, -4, top(v)); else wall(-v, -4, top(v), -u, -4, top(u)); }
    // Wings lean forward to hold the bank back.
    face(at(e * wing, -4, 0), at(e * (wing + 9), -6, -13), at(e * (wing + 9), 1.5, -13), at(e * wing, 7.6, 0), [[e * wing, -4], [e * (wing + 9), -6], [e * (wing + 9), 1.5], [e * wing, 7.6]]);
  }
  // Coping along the top.
  m.use({ color: [0.6, 0.59, 0.57], kind: K.PARAPET }); { const [x, y, z] = put(q, 0, TOP, -0.2 * out); m.near(s, 0, TOP).box(x, y, z, q.heading, h * 2 + 9, 0.5, 1); }
  if (out < 0) return;
  if (leg.spec.place === 'bayshore') vent(c, s + 34);
  const S = signs(), w = plate; m.near(s, 0, 7).use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.42 }); board(m, q, -w, 7.5, w, 7.5 + w * 0.4375, S.uv(`bore:${leg.spec.place}`), -0.12);
  for (const e of [-1, 1]) {
    tube(m, q, [[e * w * 0.7, 10, 0], [e * w * 0.7, 10.2, -1.3], [e * w * 0.7, 9.9, -1.6]], 0.04, 0.04, PAINT.dark, 3); m.near(s, 98, 9).use({ color: [1, 0.85, 0.6], glow: 1 }); { const [x, y, z] = put(q, e * w * 0.7, 9.8, -1.6); m.box(x, y, z, q.heading, 0.4, 0.1, 0.2, { top: false, bottom: true }); } glows.add(put(q, e * w * 0.7, 9.7, -1.7), [1, 0.66, 0.34], 0.9, 0.5);
    // Striped ends on the ledges, so nobody drives into them.
    m.near(s, e * h, 1).use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.1 }); const [u0, v0, u1, v1] = S.uv('stripes'); m.quad(put(q, e * (h + 0.3) - 0.3, 0, -1.34), put(q, e * (h + 0.3) + 0.3, 0, -1.34), put(q, e * (h + 0.3) + 0.3, 2.4, -1.34), put(q, e * (h + 0.3) - 0.3, 2.4, -1.34), { uv: [u0, v0, u0 + (u1 - u0) * 0.5, v1] });
  }
}

/** The earth on top. */
export function mound(c: ChunkCtx, list: Cut[]): void {
  const wild = c.leg.spec.place === 'touge' || c.leg.spec.place === 'coast', P: Profile = [[-c.leg.half, TOP + 0.4], [2, TOP], [4, moundHeight(4)], [16, moundHeight(16)], [36, moundHeight(36)]];
  for (const side of [-1, 1] as const) sweep(c.solid, list, side, (q) => P.map(([o, h], i) => (i ? [o, h] : [-q.half, h]) as [number, number]), { color: wild ? [0.1, 0.16, 0.1] : [0.15, 0.19, 0.15], kind: K.VERGE });
}
