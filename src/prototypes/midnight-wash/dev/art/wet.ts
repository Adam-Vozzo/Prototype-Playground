import { Rng } from '../../core/rng';

/**
 * Watercolour, one wash at a time. Every shape a design draws (pen.ts) is laid here as real paint would go down: the edge wanders and here and there lets go and bleeds,
 * pigment pools against the rim, a big wash dries uneven with tide marks where a drop ran back into it, the hue drifts, and a dry edge breaks up on the tooth of the paper.
 * Slow, and only ever run by scripts/midnight-wash/liveries.mjs: the game loads the finished sheets.
 */
const sm = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Smooth noise in three dimensions, -1 to 1, so that two pieces of the sheet that meet on the car agree where they meet. */
const GRID = (() => { const r = new Rng(4127); return Float32Array.from({ length: 64 * 64 * 64 }, () => r.next() * 2 - 1); })();
function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w);
  const g = (p: number, q: number, r: number): number => GRID[(((i + p) & 63) << 12) | (((j + q) & 63) << 6) | ((k + r) & 63)]!;
  const f = (q: number, r: number): number => { const s = g(0, q, r); return s + (g(1, q, r) - s) * a; }, m = f(0, 0), n = f(0, 1), o = m + (f(1, 0) - m) * b, p = n + (f(1, 1) - n) * b; return o + (p - o) * c;
}
/** How a wash behaves. `thick`: how wide the shape is at its usual, in dots. */
export interface Lay { thick: number; /** A line of ink: thin, no pooling, broken where the brush skipped. */ line?: boolean; /** Written words: they keep their edges. */ word?: boolean }
export type Colour = readonly [number, number, number] | Uint8ClampedArray;

/** Room round a piece, so that no wash ever ends where the sheet does. */
export const MARGIN = 40;
/** One piece of the sheet: paint thinned by how much of it there is, and everything about the paper that varies. */
export class Paper {
  readonly W: number; readonly H: number; readonly rgb: Float32Array; readonly a: Float32Array;
  private deep: Float32Array; private wet: Float32Array; private hue: Float32Array; private dx: Float32Array; private dy: Float32Array; private tooth: Float32Array; private skip: Float32Array;
  /** `where`: the place on the car a dot of this piece is (metres). `mid`: dots from the middle of the car if the piece runs across it, to keep both halves joined. */
  constructor(readonly w: number, readonly h: number, k: number, where: (x: number, y: number) => readonly [number, number, number], mid: (x: number, y: number) => number, along: readonly [number, number, number, number], seed: number) {
    const W = this.W = w + MARGIN * 2, H = this.H = h + MARGIN * 2, n = W * H, F = (): Float32Array => new Float32Array(n); this.rgb = new Float32Array(n * 3); this.a = F();
    this.deep = F(); this.wet = F(); this.hue = F(); this.dx = F(); this.dy = F(); this.tooth = F(); this.skip = F(); const s = (seed * 7.31) % 61, rng = new Rng(seed + 5), K = k / 280;
    // Everything soft is worked out on every other dot.
    const hw = (W >> 1) + 2, hh = (H >> 1) + 2, G = Array.from({ length: 5 }, () => new Float32Array(hw * hh));
    for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) {
      const [x, y, z] = where(i * 2 - MARGIN, j * 2 - MARGIN), o = j * hw + i, N = (f: number, t: number): number => noise(x * f + s + t, y * f + t * 1.7, z * f - s + t * 0.6);
      const big = N(1.9, 3) * 0.62 + N(4.3, 9) * 0.45 + N(10, 17) * 0.22, rough = N(23, 5) * 0.5 + N(52, 8) * 0.35;
      // Tide marks: a wet drop ran back into a drying wash. Pale inside, a dark crinkled line where it stopped.
      const q = N(2.7, 31) * 0.8 + N(6, 37) * 0.35 + rough * 0.2 - 0.3, tide = q > 0 ? -0.55 * sm(0, 0.1, q) * (0.45 + 0.55 * Math.exp(-q * 3)) : 0.75 * Math.exp(-((q / 0.035) ** 2));
      // And the marks of the brush's own hairs, along the car.
      const hair = noise(x * 20 + s, y * 20, z * 1.6) * 0.14 + noise(x * 55, y * 55 + s, z * 2.6) * 0.1;
      G[0]![o] = big + tide + hair + rough * 0.1; G[1]![o] = N(2.4, 41) * 0.75 + N(7, 47) * 0.4; G[2]![o] = N(1.7, 53) * 0.8 + N(5, 59) * 0.45;
      const ax = Math.abs(x), M = (f: number, t: number): number => noise(ax * f + t, y * f + t * 1.3, z * f + s), c = sm(0, 0.16, Math.abs(mid(i * 2 - MARGIN, j * 2 - MARGIN)) / k); // the same on both halves, and still at the middle
      const u = M(5, 2) * 0.75 + M(15, 12) * 0.42 + M(42, 22) * 0.2, v = M(5, 32) * 0.75 + M(15, 42) * 0.42 + M(42, 52) * 0.2, sx = mid(i * 2 - MARGIN, j * 2 - MARGIN) < 0 ? -1 : 1;
      // u runs on along the car and round its corners, v up it and in over its shoulders.
      G[3]![o] = (u * along[0] * (along[0] && along[2] ? sx * c : 1) + 0) ; G[4]![o] = v * along[1] * (along[3] ? sx * c : 1);
    }
    [this.deep, this.wet, this.hue, this.dx, this.dy].forEach((to, q) => { const g = G[q]!; for (let y = 0; y < H; y++) { const r = (y >> 1) * hw, v = (y & 1) * 0.5; for (let x = 0; x < W; x++) { const i = r + (x >> 1), u = (x & 1) * 0.5, a = g[i]! + (g[i + 1]! - g[i]!) * u, b = g[i + hw]! + (g[i + hw + 1]! - g[i + hw]!) * u; to[y * W + x] = a + (b - a) * v; } } });
    // The tooth of the paper, in dots: fine, with a coarser cockle under it.
    const t = 128, A = Float32Array.from({ length: t * t }, () => rng.next() * 2 - 1), at = (x: number, y: number): number => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = A[(j & 127) * t + (i & 127)]!, b = A[(j & 127) * t + ((i + 1) & 127)]!, c = A[((j + 1) & 127) * t + (i & 127)]!, d = A[((j + 1) & 127) * t + ((i + 1) & 127)]!; return a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; this.tooth[o] = at(x / (1.7 * K), y / (1.7 * K)) * 0.6 + at(x / (3.9 * K) + 40, y / (3.9 * K) + 9) * 0.6; this.skip[o] = at(x / (70 * K) + 3, y / (22 * K) + 77); }
  }
  /** Lays one wash. `mask`, `clip`: where it goes, 0–255, over the box x0, y0, w, h of this piece (margin and all). */
  lay(mask: Uint8ClampedArray, clip: Uint8ClampedArray | null, col: Colour, x0: number, y0: number, w: number, h: number, o: Lay): void {
    const W = this.W, n = w * h, m = new Float32Array(n), cl = clip ? new Float32Array(n) : null, size = o.thick, amp = o.word ? Math.min(0.9, size * 0.05) : Math.min(8, 0.2 * size);
    // Where the hand really went.
    const pick = (q: Uint8ClampedArray, x: number, y: number): number => { x = x < 0 ? 0 : x > w - 1.001 ? w - 1.001 : x; y = y < 0 ? 0 : y > h - 1.001 ? h - 1.001 : y; const i = x | 0, j = y | 0, u = x - i, v = y - j, k = (j * w + i) * 4 + 3, a = q[k]!, b = q[k + 4]!, c = q[k + w * 4]!, d = q[k + w * 4 + 4]!; return (a + (b - a) * u + (c - a + (d - c - b + a) * u) * v) / 255; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, g = (y + y0) * W + x + x0, px = x + this.dx[g]! * amp, py = y + this.dy[g]! * amp; m[i] = pick(mask, px, py); if (cl) cl[i] = pick(clip!, px, py); }
    const reach = o.line || o.word ? 0 : Math.max(1.2, Math.min(15, size * 0.3)), b = reach ? blur(m, w, h, reach) : m, large = sm(14, 60, size), some = sm(3, 16, size), flat = typeof col[3] === 'undefined';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, q = m[i]!, near = b[i]!; if (q < 0.004 && near < 0.02) continue; const g = (y + y0) * W + x + x0, tooth = this.tooth[g]!, skip = this.skip[g]!; let a = q, d = 1, wet = 0;
      if (o.line) { a = q * sm(-0.75, -0.2, skip * 0.9 + tooth * 0.55 + 0.25); d = 0.85 + this.deep[g]! * 0.4; }
      else if (o.word) d = 1 + this.deep[g]! * 0.32 + tooth * 0.08;
      else {
        wet = large * sm(0.12, 0.5, this.wet[g]!); const run = sm(0.16, 0.86, near + this.deep[g]! * 0.16 + tooth * 0.1); a = q + (run - q) * wet;
        const rim = Math.max(0, Math.min(1, (1 - near) * 2.1)) ** 1.6 * (1 - wet); // pigment carried out to where the wash stopped
        d = 1 + rim * 0.85 * some + this.deep[g]! * (0.3 + 0.42 * some) + tooth * 0.1 - 0.1 * some;
        // The brush ran dry here: the edge is only on the high spots of the paper.
        const dry = sm(0.3, 0.62, skip) * (1 - wet) * some * sm(0.1, 0.55, 1 - near); a *= 1 - dry * sm(-0.1, 0.35, tooth);
      }
      if (cl) a *= cl[i]!; if (a < 0.004) continue;
      let r: number, v: number, u: number; if (flat) { r = col[0]!; v = col[1]!; u = col[2]!; } else { const k = i * 4; r = col[k]!; v = col[k + 1]!; u = col[k + 2]!; } r /= 255; v /= 255; u /= 255;
      // The hue wanders a little either way, more where the paint is wet.
      const Y = 0.3 * r + 0.59 * v + 0.11 * u, I = 0.6 * r - 0.27 * v - 0.32 * u, Q = 0.21 * r - 0.52 * v + 0.31 * u, /* a yellow goes to orange, never to green */ yellow = Math.max(0, Math.min(1, (Math.min(r, v) - u) * 1.6)), h = this.hue[g]! * (o.word || o.line ? 0.12 : 0.26 + 0.14 * wet), t = h < 0 ? h * (1 - yellow) : h * (1 - 0.3 * yellow), c = Math.cos(t), s = Math.sin(t), I2 = I * c - Q * s, Q2 = I * s + Q * c;
      r = Y + 0.956 * I2 + 0.621 * Q2; v = Y - 0.272 * I2 - 0.647 * Q2; u = Y - 1.106 * I2 + 1.703 * Q2;
      d = d < 0.3 ? 0.3 : d > 2.3 ? 2.3 : d; const thin = Math.max(0, 1 - d), pool = Math.max(0, d - 1); const P = (z: number): number => Math.pow(z < 0.012 ? 0.012 : z > 1 ? 1 : z, 0.35 + d * 0.65);
      // White paint has no pigment to pool: its shade is the blue of the evening.
      r = P(r) * (1 - 0.2 * pool) ; v = P(v) * (1 - 0.17 * pool); u = P(u) * (1 - 0.06 * pool);
      a *= o.word ? 0.98 : 0.96 - 0.32 * thin * (1 - Math.max(0, Y - 0.75) * 2); const keep = 1 - a; this.rgb[g * 3] = this.rgb[g * 3]! * keep + r * a; this.rgb[g * 3 + 1] = this.rgb[g * 3 + 1]! * keep + v * a; this.rgb[g * 3 + 2] = this.rgb[g * 3 + 2]! * keep + u * a; this.a[g] = this.a[g]! * keep + a;
    }
  }
  /** Becomes the mirror image of another piece. */
  mirror(o: Paper): void { const { W, H } = this; for (const [to, from, k] of [[this.rgb, o.rgb, 3], [this.a, o.a, 1], [this.deep, o.deep, 1], [this.hue, o.hue, 1]] as const) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < k; c++) to[(y * W + x) * k + c] = from[(y * W + W - 1 - x) * k + c]!; }
  /** The piece without its margin, as dots. */
  out(to: Uint8ClampedArray, tw: number, x0: number, y0: number): void { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const g = (y + MARGIN) * this.W + x + MARGIN, a = this.a[g]!, i = ((y + y0) * tw + x + x0) * 4; if (a < 0.004) continue; for (let c = 0; c < 3; c++) to[i + c] = (this.rgb[g * 3 + c]! / a) * 255; to[i + 3] = a * 255; } }
}
function blur(m: Float32Array, w: number, h: number, r: number): Float32Array {
  let a = m, b: Float32Array = new Float32Array(m.length); const R = Math.max(1, Math.round(r * 0.7)), k = 1 / (R * 2 + 1);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) { const o = y * w; let s = 0; for (let i = -R; i <= R; i++) s += a[o + Math.max(0, Math.min(w - 1, i))]!; for (let x = 0; x < w; x++) { b[o + x] = s * k; s += a[o + Math.min(w - 1, x + R + 1)]! - a[o + Math.max(0, x - R)]!; } }
    const c: Float32Array = a === m ? new Float32Array(m.length) : a; for (let x = 0; x < w; x++) { let s = 0; for (let i = -R; i <= R; i++) s += b[Math.max(0, Math.min(h - 1, i)) * w + x]!; for (let y = 0; y < h; y++) { c[y * w + x] = s * k; s += b[Math.min(h - 1, y + R + 1) * w + x]! - b[Math.max(0, y - R) * w + x]!; } } a = c;
  }
  return a;
}
