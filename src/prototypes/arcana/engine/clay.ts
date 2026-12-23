/**
 * Clay: sculpting with smooth solids. Shapes are distance fields that can melt into each other, so
 * muscles, cloth and clouds come out as one continuous form, whose skin is then meshed (mesh.ts).
 *
 * Units are scene units (one card pixel or so). `res` on the part decides how finely it is sampled.
 * +x right, +y up, +z toward the viewer. Pure: runs in the builder worker.
 *
 *   c.limb([0, 0, 0], [0, 40, 0], 8, 5, skin)            tapered capsule
 *   c.soft(6, () => c.ball(0, 40, 0, 9, skin))           melts 6 voxels into what is already there
 *   c.cut(() => c.box(...))                              carve away
 *   c.tint(() => c.ball(0, 44, 8, 3, red))               recolour what is already there
 *   c.at([x, y, z], [rx, ry, rz], () => ..., scale)      local frame, degrees
 *   c.mirror(() => ...)                                  also draws the copy at −x
 */

export type V3 = readonly [number, number, number];
/** 0xRRGGBB, or a function of the voxel centre: local x, y, z, then part-space x, y, z. −1 = leave empty. */
export type Paint = number | ((x: number, y: number, z: number, wx: number, wy: number, wz: number) => number);
/** Surface flags, one byte per voxel: 3 bits of glow, then these. */
export const METAL = 8;
export const GLOSS = 16;
export interface Grid {
  x0: number; y0: number; z0: number;
  nx: number; ny: number; nz: number;
  col: Uint32Array; // 0 empty, else colour + 1
  flag: Uint8Array;
  /** Distance to the surface in cells, negative inside. Only trustworthy within a few cells of it. */
  dist: Float32Array;
  sheets: Sheet[];
}
/** A thin surface as a grid of points: positions and directions in cells, thickness, and a colour per square and side. */
export interface Sheet { nu: number; nv: number; p: Float32Array; n: Float32Array; th: Float32Array; paint: (i: number, j: number, side: 1 | -1) => number; flag: number }

type Sdf = (x: number, y: number, z: number) => number;
interface Op { d: Sdf; m: Float64Array | null; s: number; c: Paint; mode: 0 | 1 | 2; k: number; flags: number; b: number[] }
export type P2 = readonly [number, number];

const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const mul = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  const o = new Float64Array(12);
  for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) o[r * 4 + q] = a[r * 4] * b[q] + a[r * 4 + 1] * b[4 + q] + a[r * 4 + 2] * b[8 + q] + (q === 3 ? a[r * 4 + 3] : 0);
  return o;
};
const inv = (m: ArrayLike<number>) => {
  const [a, b, c, tx, d, e, f, ty, g, h, i, tz] = Array.from(m), A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C);
  const n = [A * k, (c * h - b * i) * k, (b * f - c * e) * k, B * k, (a * i - c * g) * k, (c * d - a * f) * k, C * k, (b * g - a * h) * k, (a * e - b * d) * k];
  return new Float64Array([n[0], n[1], n[2], -(n[0] * tx + n[1] * ty + n[2] * tz), n[3], n[4], n[5], -(n[3] * tx + n[4] * ty + n[5] * tz), n[6], n[7], n[8], -(n[6] * tx + n[7] * ty + n[8] * tz)]);
};
/** Catmull-Rom point on a polyline, u = 0 … points−1. */
export const curve = (p: readonly V3[], u: number): V3 => {
  const i = Math.max(0, Math.min(p.length - 2, Math.floor(u))), f = u - i, q = (n: number) => p[Math.max(0, Math.min(p.length - 1, n))];
  const g = (a: number) => { const [A, B, C, D] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]]; return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); };
  return [g(0), g(1), g(2)];
};
const lerpAt = (r: number | readonly number[], t: number) => {
  if (typeof r === 'number') return r;
  const u = Math.max(0, Math.min(1, t)) * (r.length - 1), i = Math.min(r.length - 2, Math.floor(u));
  return r.length === 1 ? r[0] : r[i] + (r[i + 1] - r[i]) * (u - i);
};
/** Signed distance to a closed outline, negative inside. */
export const poly = (p: readonly P2[]) => (x: number, y: number) => {
  let d = 1e18, s = 1;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1], wx = x - p[i][0], wy = y - p[i][1], t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9)));
    const bx = wx - ex * t, by = wy - ey * t; d = Math.min(d, bx * bx + by * by);
    const a = y >= p[i][1], b = y < p[j][1], c = ex * wy > ey * wx;
    if ((a && b && c) || (!a && !b && !c)) s = -s;
  }
  return s * Math.sqrt(d);
};

/** Points of a surface for u, v = 0…1. `grid` = its natural squares, if it has any. */
export type Surface = ((u: number, v: number) => V3) & { grid?: readonly [number, number]; /** Those squares and no finer. */ exact?: boolean };
/** Turns a smooth surface for `sheet` into flat planes, nu × nv folds each cut in two: stiff cloth, paper, wings. */
export const facet = (f: Surface, nu: number, nv: number): Surface => {
  // Every sample in a square asks for the same corners: work each out once.
  const seen: (V3 | undefined)[] = [], p = (i: number, j: number): V3 => (seen[j * (nu + 1) + i] ??= f(i / nu, j / nv));
  return Object.assign((u: number, v: number): V3 => {
    const x = Math.min(u * nu, nu - 1e-6), y = Math.min(v * nv, nv - 1e-6), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, up = (i + j) % 2 === 0;
    const [A, B, C, U, V] = (up ? (a + b < 1 ? [p(i, j), p(i + 1, j), p(i, j + 1), a, b] : [p(i + 1, j + 1), p(i, j + 1), p(i + 1, j), 1 - a, 1 - b]) : a > b ? [p(i + 1, j), p(i, j), p(i + 1, j + 1), 1 - a, b] : [p(i, j + 1), p(i + 1, j + 1), p(i, j), a, 1 - b]) as [V3, V3, V3, number, number];
    return [0, 1, 2].map((q) => A[q] + (B[q] - A[q]) * U + (C[q] - A[q]) * V) as unknown as V3;
  }, { grid: [nu, nv] as const });
};

export class Clay {
  private ops: Op[] = [];
  private sheets: { f: Surface; th: number | ((u: number, v: number) => number); c: number | ((u: number, v: number, side: 1 | -1) => number); m: Float64Array | null; flags: number; nu: number; nv: number }[] = [];
  private M: Float64Array | null = null;
  private S = 1;
  private mode: 0 | 1 | 2 = 0;
  private k = 0;
  private flags = 0;

  private scope(set: () => void, f: () => void): this { const { mode, k, flags, M, S } = this; set(); f(); Object.assign(this, { mode, k, flags, M, S }); return this; }
  cut(f: () => void): this { return this.scope(() => { this.mode = 1; }, f); }
  tint(f: () => void): this { return this.scope(() => { this.mode = 2; }, f); }
  /** Blend radius: how far shapes melt into what is already there (and carvings round off). */
  soft(k: number, f: () => void): this { return this.scope(() => { this.k = k; }, f); }
  /** Self-lit, 1–7. */
  glow(level: number, f: () => void): this { return this.scope(() => { this.flags = (this.flags & ~7) | (level & 7); }, f); }
  /** Polished gold / steel / glass: mirrors the sky and the sun. */
  metal(f: () => void): this { return this.scope(() => { this.flags |= METAL; }, f); }
  /** Lacquer, wet stone, eyes, polished wood: keeps its colour with a tight highlight. */
  gloss(f: () => void): this { return this.scope(() => { this.flags |= GLOSS; }, f); }
  at(p: V3, r: V3 | number, f: () => void, s = 1): this {
    const [rx, ry, rz] = (typeof r === 'number' ? [0, 0, r] : r).map((v) => (v * Math.PI) / 180);
    const [a, b, c, d, e, g] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    const L = [(c * e + d * b * g) * s, (d * b * e - c * g) * s, a * d * s, p[0], a * g * s, a * e * s, -b * s, p[1], (c * b * g - d * e) * s, (d * g + c * b * e) * s, a * c * s, p[2]];
    return this.scope(() => { this.M = mul(this.M ?? I, L); this.S *= s; }, f);
  }
  /** Draw it, and its mirror image across x = 0 of the current frame. */
  mirror(f: () => void): this { f(); return this.scope(() => { this.M = mul(this.M ?? I, [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); }, f); }

  /** The same across z = 0. */
  mirrorZ(f: () => void): this { f(); return this.scope(() => { this.M = mul(this.M ?? I, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0]); }, f); }

  /** Any distance field. Must not overestimate distance; bounds are local. */
  shape(b: readonly number[], d: Sdf, c: Paint): this {
    const F = this.M ?? I, o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = 0; i < 8; i++) for (let a = 0; a < 3; a++) {
      const w = F[a * 4] * b[i & 1 ? 3 : 0] + F[a * 4 + 1] * b[i & 2 ? 4 : 1] + F[a * 4 + 2] * b[i & 4 ? 5 : 2] + F[a * 4 + 3];
      o[a] = Math.min(o[a], w); o[a + 3] = Math.max(o[a + 3], w);
    }
    this.ops.push({ d, m: this.M && inv(this.M), s: this.S, c, mode: this.mode, k: this.k, flags: this.flags, b: o });
    return this;
  }
  ball(x: number, y: number, z: number, r: number | V3, c: Paint): this {
    if (typeof r === 'number') return this.shape([x - r, y - r, z - r, x + r, y + r, z + r], (a, b, d) => Math.hypot(a - x, b - y, d - z) - r, c);
    const [p, q, s] = r, lo = Math.min(p, q, s);
    return this.shape([x - p, y - q, z - s, x + p, y + q, z + s], (a, b, d) => {
      const X = a - x, Y = b - y, Z = d - z, k0 = Math.hypot(X / p, Y / q, Z / s), k1 = Math.hypot(X / (p * p), Y / (q * q), Z / (s * s));
      return k1 < 1e-9 ? -lo : (k0 * (k0 - 1)) / k1;
    }, c);
  }
  /** Tapered capsule. `flat` squashes it along z (blades, leaves, ribbons of muscle). */
  limb(a: V3, b: V3, r0: number, r1: number, c: Paint, flat = 1): this {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = dx * dx + dy * dy + dz * dz || 1e-9, R = Math.max(r0, r1), sl = 1 / Math.hypot(1, (r0 - r1) / Math.sqrt(L));
    return this.shape([0, 1, 2].map((i) => Math.min(a[i], b[i]) - R).concat([0, 1, 2].map((i) => Math.max(a[i], b[i]) + R)), (x, y, z) => {
      const X = x - a[0], Y = y - a[1], Z = z - a[2], t = Math.max(0, Math.min(1, (X * dx + Y * dy + Z * dz) / L));
      return (Math.hypot(X - dx * t, Y - dy * t, (Z - dz * t) / flat) - (r0 + (r1 - r0) * t)) * sl * Math.min(1, flat);
    }, c);
  }
  /** Smooth tube through points; radii spread evenly along it. */
  tube(pts: readonly V3[], r: number | readonly number[], c: Paint, flat = 1): this {
    const n = Math.max(4, (pts.length - 1) * 5), P: V3[] = [], Rr: number[] = [], B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let i = 0; i <= n; i++) { const p = curve(pts, (i / n) * (pts.length - 1)), q = lerpAt(r, i / n); P.push(p); Rr.push(q); for (let a = 0; a < 3; a++) { B[a] = Math.min(B[a], p[a] - q); B[a + 3] = Math.max(B[a + 3], p[a] + q); } }
    return this.shape(B, (x, y, z) => {
      let m = 1e9;
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], X = x - a[0], Y = y - a[1], Z = z - a[2], t = Math.max(0, Math.min(1, (X * dx + Y * dy + Z * dz) / (dx * dx + dy * dy + dz * dz || 1e-9)));
        m = Math.min(m, Math.hypot(X - dx * t, Y - dy * t, (Z - dz * t) / flat) - (Rr[i] + (Rr[i + 1] - Rr[i]) * t));
      }
      return m * 0.92 * Math.min(1, flat);
    }, c);
  }
  /** Rounded box by centre and full size. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, r: number, c: Paint): this {
    return this.shape([x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2], (a, b, e) => {
      const X = Math.abs(a - x) - w / 2 + r, Y = Math.abs(b - y) - h / 2 + r, Z = Math.abs(e - z) - d / 2 + r;
      return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(0, Math.max(X, Y, Z)) - r;
    }, c);
  }
  /**
   * A sharp-edged block between two corners, cut from flat squares instead of voxels: floors, steps, platforms, walls, however large, cost next to nothing.
   * `n` = how many squares along x, y and z; each takes one colour, from its middle. The underside is left open.
   */
  slab(a: V3, b: V3, n: readonly [number, number, number], c: (x: number, y: number, z: number) => number): this {
    const at = (k: 0 | 1 | 2, t: number) => a[k] + (b[k] - a[k]) * t;
    /** A side at `t` along axis k, spanned by axes p and q so that it faces outward. */
    const face = (k: 0 | 1 | 2, t: number, p: 0 | 1 | 2, q: 0 | 1 | 2) => { const f = (u: number, v: number): V3 => { const o = [0, 0, 0]; o[k] = at(k, t); o[p] = at(p, u); o[q] = at(q, v); return o as unknown as V3; }; this.sheet(Object.assign(f, { grid: [n[p], n[q]] as const, exact: true }), 1e-7, (u, v) => c(...f(u, v))); };
    face(2, 1, 0, 1); face(2, 0, 1, 0); face(0, 1, 1, 2); face(0, 0, 2, 1); face(1, 1, 2, 0);
    return this;
  }
  /** Turned shape: [height, radius] profile about y. `folds` pleats it: [count, depth 0–1, phase, growth downward]. sz squashes depth. */
  lathe(x: number, y: number, z: number, prof: readonly P2[], c: Paint, o: { sz?: number; folds?: readonly number[]; r?: number } = {}): this {
    const { sz = 1, folds, r = 0 } = o, h0 = prof[0][0], h1 = prof[prof.length - 1][0], R = Math.max(...prof.map((p) => p[1])), f = poly([[-1, h0], ...prof.map((p) => [p[1], p[0]] as P2), [-1, h1]]);
    const F = 1 + (folds?.[1] ?? 0);
    return this.shape([x - R * F - r, y + h0 - r, z - R * F * sz - r, x + R * F + r, y + h1 + r, z + R * F * sz + r], (a, b, e) => {
      const X = a - x, Z = (e - z) / sz;
      let q = Math.hypot(X, Z), s = 1;
      if (folds) {
        const t = 1 - (b - y - h0) / (h1 - h0 || 1), A = Math.atan2(X, Z), w = Math.sin(A * folds[0] + (folds[2] ?? 0) + Math.sin(A * 2.3 + t * 2) * 0.8);
        q /= 1 + folds[1] * (w * 0.7 + Math.abs(w) * 0.3) * Math.max(0, t) ** (folds[3] ?? 1); s = 0.55;
      }
      return (f(q, b - y) - r) * s * Math.min(1, sz);
    }, c);
  }
  /**
   * Cut planes, like a gem or a plate of armour: rings [y, half width, half depth, x?, z?] joined by flat faces.
   * `n` sides, `turn` degrees (0 puts a face to +x; 180 / n an edge).
   */
  plate(rings: readonly (readonly number[])[], c: Paint, o: { n?: number; turn?: number; r?: number } = {}): this {
    const { n = 6, turn = 0, r = 0.3 } = o, R = [...rings].sort((a, b) => a[0] - b[0]).map((q) => [q[0], q[1], q[2], q[3] ?? 0, q[4] ?? 0]), dir = Array.from({ length: n }, (_, i) => { const a = (turn / 180 + (i * 2) / n) * Math.PI; return [Math.cos(a), Math.sin(a)]; });
    const y0 = R[0][0], y1 = R[R.length - 1][0], k = 1 / Math.cos(Math.PI / n), box = [0, 1].map((s) => [3, 4].map((i) => (s ? Math.max : Math.min)(...R.map((q) => q[i] + (s ? 1 : -1) * q[i - 2] * k))));
    let steep = 0;
    for (let i = 1; i < R.length; i++) for (const a of [1, 2]) steep = Math.max(steep, Math.min(2.5, (Math.abs(R[i][a] - R[i - 1][a]) + Math.abs(R[i][a + 2] - R[i - 1][a + 2])) / (R[i][0] - R[i - 1][0])));
    const f = 1 / Math.hypot(1, steep);
    return this.shape([box[0][0], y0, box[0][1], box[1][0], y1, box[1][1]], (x, y, z) => {
      let i = 1;
      while (i < R.length - 1 && y > R[i][0]) i++;
      const A = R[i - 1], B = R[i], t = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0]))), v = (j: number) => A[j] + (B[j] - A[j]) * t, rx = v(1), rz = v(2), X = x - v(3), Z = z - v(4);
      let q = -1e9;
      for (const [a, b] of dir) q = Math.max(q, (X * a + Z * b - Math.hypot(rx * a, rz * b)) * f);
      const e = Math.max(y0 - y, y - y1) + r;
      q += r;
      return Math.hypot(Math.max(q, 0), Math.max(e, 0)) + Math.min(0, Math.max(q, e)) - r;
    }, c);
  }
  /** Extruded outline with rounded edges. axis z: points are (x,y); x: (z,y); y: (x,z). */
  prism(p: readonly P2[], axis: 'x' | 'y' | 'z', from: number, to: number, c: Paint, r = 0): this {
    const f = poly(p), u = p.map((q) => q[0]), v = p.map((q) => q[1]), [a, b, d, e] = [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)], mid = (from + to) / 2, hw = Math.abs(to - from) / 2 - r;
    const D = (U: number, V: number, W: number) => { const q = f(U, V), w = Math.abs(W - mid) - hw; return Math.hypot(Math.max(q, 0), Math.max(w, 0)) + Math.min(0, Math.max(q, w)) - r; };
    if (axis === 'z') return this.shape([a - r, d - r, from, b + r, e + r, to], (x, y, z) => D(x, y, z), c);
    if (axis === 'x') return this.shape([from, d - r, a - r, to, e + r, b + r], (x, y, z) => D(z, y, x), c);
    return this.shape([a - r, from, d - r, b + r, to, e + r], (x, y, z) => D(x, z, y), c);
  }
  /** A side view (outline of [z, y]) given width: solid where `half(x, z)` < 0, so it can narrow to a point. */
  profile(p: readonly P2[], half: (x: number, z: number) => number, c: Paint, r = 0.25): this {
    const f = poly(p), z = p.map((q) => q[0]), y = p.map((q) => q[1]);
    let w = 0;
    for (const e of z) for (let x = 0; x < 40; x += 0.5) if (half(x, e) < 0) w = Math.max(w, x + 0.5);
    return this.shape([-w, Math.min(...y) - r, Math.min(...z) - r, w, Math.max(...y) + r, Math.max(...z) + r], (a, b, e) => { const q = f(e, b), h = half(a, e) + r; return Math.hypot(Math.max(q, 0), Math.max(h, 0)) + Math.min(0, Math.max(q, h)) - r; }, c);
  }
  /** Torus; axis = the way the hole points. */
  ring(x: number, y: number, z: number, R: number, r: number, axis: 'x' | 'y' | 'z', c: Paint): this {
    const e = R + r, B = (['x', 'y', 'z'] as const).map((a) => (a === axis ? r : e));
    return this.shape([x - B[0], y - B[1], z - B[2], x + B[0], y + B[1], z + B[2]], (a, b, d) => {
      const X = a - x, Y = b - y, Z = d - z, [p, q, h] = axis === 'x' ? [Y, Z, X] : axis === 'y' ? [X, Z, Y] : [X, Y, Z];
      return Math.hypot(Math.hypot(p, q) - R, h) - r;
    }, c);
  }
  /** Ground / anything given as a height: solid below y = h(x, z). `steep` = the greatest slope (default 1). */
  hill(x0: number, z0: number, x1: number, z1: number, base: number, top: number, h: (x: number, z: number) => number, c: Paint, steep = 1): this {
    const s = 1 / Math.hypot(1, steep);
    return this.shape([x0, base, z0, x1, top, z1], (x, y, z) => Math.max((y - h(x, z)) * s, base - y, x0 - x, x - x1, z0 - z, z - z1), c);
  }
  /**
   * A thin curved surface: cloak, banner, wing, petal, scroll. f(u, v) with u, v = 0…1 gives points;
   * `th` is thickness. paint(u, v, side) may differ on the two faces (lining!).
   */
  sheet(f: Surface, th: number | ((u: number, v: number) => number), c: number | ((u: number, v: number, side: 1 | -1) => number)): this {
    let nu = 0, nv = 0;
    for (let i = 0; i < 24; i++) {
      const t = i / 24, n = (i + 1) / 24;
      for (const s of [0, 0.5, 1]) { nu = Math.max(nu, dist(f(t, s), f(n, s)) * 24); nv = Math.max(nv, dist(f(s, t), f(s, n)) * 24); }
    }
    this.sheets.push({ f, th, c, m: this.M, flags: this.flags, nu: nu * this.S, nv: nv * this.S });
    return this;
  }

  /** Sample the sculpture, `res` cells per unit. */
  bake(res = 1): Grid | null {
    const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], grow = (b: number[], e: number) => { for (let a = 0; a < 3; a++) { B[a] = Math.min(B[a], Math.floor((b[a] - e) * res)); B[a + 3] = Math.max(B[a + 3], Math.ceil((b[a + 3] + e) * res)); } };
    for (const o of this.ops) if (!o.mode) grow(o.b, o.k * 0.3 + 0.5);
    const T = (m: Float64Array | null, p: V3): V3 => (m ? [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]] : p);
    for (const s of this.sheets) for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) { const p = T(s.m, s.f(i / 16, j / 16)); grow([...p, ...p], 3); }
    if (B[3] < B[0]) return null;
    const [x0, y0, z0] = B, nx = B[3] - x0 + 1, ny = B[4] - y0 + 1, nz = B[5] - z0 + 1;
    if (nx * ny * nz > 40e6) throw new Error(`part too large: ${nx}×${ny}×${nz} voxels; split it up or lower res`);
    const col = new Uint32Array(this.ops.length ? nx * ny * nz : 0), flag = new Uint8Array(col.length), dist = new Float32Array(col.length).fill(2), N = 8, h = (N * Math.sqrt(3) * 0.5 + 2.5) / res, iv = 1 / res;
    const D = (o: Op, x: number, y: number, z: number) => { const m = o.m; return m ? o.d(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]) * o.s : o.d(x, y, z); };
    const P = (o: Op, x: number, y: number, z: number) => { if (typeof o.c === 'number') return o.c; const m = o.m; return m ? o.c(m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11], x, y, z) : o.c(x, y, z, x, y, z); };
    const act: Op[] = [];
    if (this.ops.length) for (let bz = 0; bz < nz; bz += N) for (let by = 0; by < ny; by += N) for (let bx = 0; bx < nx; bx += N) {
      const cx = (bx + N / 2 + x0) * iv, cy = (by + N / 2 + y0) * iv, cz = (bz + N / 2 + z0) * iv;
      act.length = 0;
      let any = false;
      for (const o of this.ops) {
        const e = h + o.k;
        if (cx < o.b[0] - e || cx > o.b[3] + e || cy < o.b[1] - e || cy > o.b[4] + e || cz < o.b[2] - e || cz > o.b[5] + e) continue;
        if (D(o, cx, cy, cz) > e) continue;
        act.push(o); if (!o.mode) any = true;
      }
      if (!any) continue;
      for (let k = bz; k < Math.min(nz, bz + N); k++) for (let j = by; j < Math.min(ny, by + N); j++) for (let i = bx; i < Math.min(nx, bx + N); i++) {
        const x = (i + x0 + 0.5) * iv, y = (j + y0 + 0.5) * iv, z = (k + z0 + 0.5) * iv;
        let d = 1e9, own: Op | null = null, od = 1e9;
        for (const o of act) {
          const e = D(o, x, y, z);
          if (o.mode === 0) {
            if (e < od || (e < 0.6 && o.k === 0 && e <= d)) { od = e; own = o; }
            const q = o.k ? Math.max(o.k - Math.abs(d - e), 0) / o.k : 0;
            d = Math.min(d, e) - q * q * o.k * 0.25;
          } else if (o.mode === 1) {
            const q = o.k ? Math.max(o.k - Math.abs(d + e), 0) / o.k : 0;
            d = Math.max(d, -e) + q * q * o.k * 0.25;
          } else if (e <= 0 && d <= 0) { const v = P(o, x, y, z); if (v >= 0) { own = { ...o, c: v }; } }
        }
        const id = (k * ny + j) * nx + i;
        dist[id] = Math.max(-4, Math.min(4, d * res));
        if (d > 0 || !own) continue;
        const v = P(own, x, y, z);
        if (v < 0) { dist[id] = 0.5; continue; }
        col[id] = v + 1; flag[id] = own.flags;
      }
    }
    const sheets = this.sheets.map((s): Sheet => {
      const [gu, gv] = s.f.grid ?? [1, 1], fit = (n: number, g: number) => s.f.exact ? g : Math.max(2, Math.min(200, Math.ceil((n * res) / g) * g)), nu = fit(s.nu, gu), nv = fit(s.nv, gv), W = nu + 1, p = new Float32Array(W * (nv + 1) * 3), n = new Float32Array(p.length), th = new Float32Array(W * (nv + 1)), e = 1e-3;
      for (let j = 0, o = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, o += 3) {
        const u = i / nu, v = j / nv, q = T(s.m, s.f(u, v)), a = T(s.m, s.f(Math.min(1, u + e), v)), a0 = T(s.m, s.f(Math.max(0, u - e), v)), b = T(s.m, s.f(u, Math.min(1, v + e))), b0 = T(s.m, s.f(u, Math.max(0, v - e)));
        const U = [a[0] - a0[0], a[1] - a0[1], a[2] - a0[2]], V = [b[0] - b0[0], b[1] - b0[1], b[2] - b0[2]], N3 = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]], l = Math.hypot(N3[0], N3[1], N3[2]) || 1;
        for (let c = 0; c < 3; c++) { p[o + c] = q[c] * res; n[o + c] = N3[c] / l; }
        th[o / 3] = Math.max(typeof s.th === 'number' ? s.th : s.th(u, v), 0) * res;
      }
      const c = s.c;
      return { nu, nv, p, n, th, flag: s.flags, paint: typeof c === 'number' ? () => c : (i, j, side) => c((i + 0.5) / nu, (j + 0.5) / nv, side) };
    });
    return { x0, y0, z0, nx, ny, nz, col, flag, dist, sheets };
  }
}
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
