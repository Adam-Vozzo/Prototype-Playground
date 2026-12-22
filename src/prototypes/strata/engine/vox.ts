// A window onto the voxel world, and the primitives everything is drawn with.
// Generators only write masks (solid or not) plus a colour slot. Light and dark edges are derived at the end.
import { D } from './world.ts';

/** Low bits of the shape byte. AUTO gets its tone from its neighbours; the rest are fixed. */
export const AUTO = 1;
export const DARK = 2;
export const FLAT = 3;
export const LIT = 4;
/** Flags on the shape byte. */
export const HARD = 8; // wear leaves it alone
export const SOFT = 16; // drips and growth: they don't seed more drips and growth
export const TONE = 7;

/** Paint byte: slot | shade << 2 | strength << 4 */
export const A = 1; // accent A (plants)
export const B = 2; // accent B (bloom, paint)
export const GLOW = 3; // gives off light
export const SHADE = { none: 0, deep: 1, pale: 2, rust: 3 } as const;
export const paint = (slot: number, strength = 0, shade = 0) =>
  slot | (shade << 2) | (Math.max(0, Math.min(15, strength | 0)) << 4);

export class Vox {
  ox: number;
  oy: number;
  w: number;
  h: number;
  n: number;
  a: Uint8Array;
  b: Uint8Array;
  // Clip box in window pixels. Each generator draws inside its declared reach, and this enforces it.
  l = 0;
  t = 0;
  rr = 0;
  bb = 0;
  constructor(x: number, y: number, w: number, h: number) {
    this.ox = x;
    this.oy = y;
    this.w = w;
    this.h = h;
    this.n = w * h;
    this.a = new Uint8Array(w * h * D);
    this.b = new Uint8Array(w * h * D);
    this.clip();
  }
  clip(r?: { x: number; y: number; w: number; h: number }): void {
    this.l = r ? Math.max(0, Math.floor(r.x) - this.ox) : 0;
    this.t = r ? Math.max(0, Math.floor(r.y) - this.oy) : 0;
    this.rr = r ? Math.min(this.w, Math.ceil(r.x + r.w) - this.ox) : this.w;
    this.bb = r ? Math.min(this.h, Math.ceil(r.y + r.h) - this.oy) : this.h;
  }
  /** Take a copy of a block through all slices, and put one back. */
  copy(x: number, y: number, w: number, h: number): { a: Uint8Array; b: Uint8Array } {
    if (x + w <= this.ox || y + h <= this.oy || x >= this.ox + this.w || y >= this.oy + this.h) return { a: new Uint8Array(0), b: new Uint8Array(0) };
    const a = new Uint8Array(w * h * D);
    const b = new Uint8Array(w * h * D);
    this.each(x, y, w, h, (i, o) => {
      a[o] = this.a[i];
      b[o] = this.b[i];
    });
    return { a, b };
  }
  paste(x: number, y: number, w: number, h: number, a: Uint8Array, b: Uint8Array): void {
    this.each(x, y, w, h, (i, o) => {
      this.a[i] = a[o];
      this.b[i] = b[o];
    });
  }
  private each(x: number, y: number, w: number, h: number, fn: (i: number, o: number) => void): void {
    let o = 0;
    for (let z = 0; z < D; z++)
      for (let j = y - this.oy; j < y - this.oy + h; j++)
        for (let i = x - this.ox; i < x - this.ox + w; i++, o++) if (i >= 0 && j >= 0 && i < this.w && j < this.h) fn((z * this.h + j) * this.w + i, o);
  }
  has(x: number, y: number, z: number): number {
    x -= this.ox;
    y -= this.oy;
    return x < 0 || y < 0 || x >= this.w || y >= this.h || z < 0 || z >= D ? 0 : this.a[(z * this.h + y) * this.w + x];
  }
  set(x: number, y: number, z: number, a = AUTO, b = 0): void {
    x = Math.floor(x) - this.ox;
    y = Math.floor(y) - this.oy;
    if (x < this.l || y < this.t || x >= this.rr || y >= this.bb || z < 0 || z >= D) return;
    const i = (z * this.h + y) * this.w + x;
    this.a[i] = a;
    this.b[i] = b;
  }
  /** Growth only fills air, so it never eats what it grows on. */
  add(x: number, y: number, z: number, a = AUTO | SOFT, b = 0): void {
    x = Math.floor(x) - this.ox;
    y = Math.floor(y) - this.oy;
    if (x < this.l || y < this.t || x >= this.rr || y >= this.bb || z < 0 || z >= D) return;
    const i = (z * this.h + y) * this.w + x;
    if (this.a[i]) return;
    this.a[i] = a;
    this.b[i] = b;
  }
  box(x: number, y: number, w: number, h: number, z0: number, z1: number, a = AUTO, b = 0): void {
    x = Math.round(x) - this.ox;
    y = Math.round(y) - this.oy;
    const x1 = Math.min(this.rr, x + Math.round(w));
    const y1 = Math.min(this.bb, y + Math.round(h));
    x = Math.max(this.l, x);
    y = Math.max(this.t, y);
    if (x1 <= x || y1 <= y) return;
    for (let z = Math.max(0, z0); z <= Math.min(D - 1, z1); z++)
      for (let j = y; j < y1; j++) {
        const i = (z * this.h + j) * this.w;
        this.a.fill(a, i + x, i + x1);
        this.b.fill(b, i + x, i + x1);
      }
  }
  cut(x: number, y: number, w: number, h: number, z0: number, z1: number): void {
    this.box(x, y, w, h, z0, z1, 0, 0);
  }
  /** Fill wherever `inside(dx, dy)` holds, in a box around a centre. */
  shape(cx: number, cy: number, rx: number, ry: number, z0: number, z1: number, inside: (dx: number, dy: number) => boolean, a = AUTO, b = 0): void {
    cx = Math.round(cx);
    cy = Math.round(cy);
    rx = Math.ceil(rx);
    ry = Math.ceil(ry);
    if (cx + rx < this.ox || cy + ry < this.oy || cx - rx >= this.ox + this.w || cy - ry >= this.oy + this.h) return;
    for (let j = -ry; j <= ry; j++) {
      let from = NaN;
      for (let i = -rx; i <= rx + 1; i++) {
        const on = i <= rx && inside(i, j);
        if (on && from !== from) from = i;
        else if (!on && from === from) {
          this.box(cx + from, cy + j, i - from, 1, z0, z1, a, b);
          from = NaN;
        }
      }
    }
  }
  disc(cx: number, cy: number, r: number, z0: number, z1: number, a = AUTO, b = 0, inner = -1): void {
    const o = r * r + r * 0.6;
    const n = inner < 0 ? -1 : inner * inner + inner * 0.6;
    this.shape(cx, cy, r, r, z0, z1, (x, y) => x * x + y * y <= o && x * x + y * y > n, a, b);
  }
  line(x0: number, y0: number, x1: number, y1: number, t: number, z0: number, z1: number, a = AUTO, b = 0): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    const o = (t - 1) / 2;
    for (let i = 0; i <= n; i++) this.box(x0 + ((x1 - x0) * i) / n - o, y0 + ((y1 - y0) * i) / n - o, t, t, z0, z1, a, b);
  }
  /** Round pipes: each slice is as wide as the circle is there, so parallax reveals a curved side. */
  pipeH(x: number, y: number, w: number, r: number, z: number, a = AUTO, b = 0): void {
    for (let k = -r; k <= r; k++) {
      const s = Math.round(Math.sqrt(r * r - k * k + r * 0.6));
      this.box(x, y - s, w, s * 2 + 1, z + k + r, z + k + r, a, b);
    }
  }
  pipeV(x: number, y: number, h: number, r: number, z: number, a = AUTO, b = 0): void {
    for (let k = -r; k <= r; k++) {
      const s = Math.round(Math.sqrt(r * r - k * k + r * 0.6));
      this.box(x - s, y, s * 2 + 1, h, z + k + r, z + k + r, a, b);
    }
  }
}

/**
 * Masks in, bevels out. The scene is always lit from the upper left at the pixel level, whatever the sun does:
 * an edge facing up or left is light, one facing down or right is dark. Packs two bytes per voxel for the GPU:
 * tone | slot << 2 | strength << 4, then shade.
 */
export function finish(v: Vox, keep: { x: number; y: number; w: number; h: number }): Uint8Array {
  const { a, b, w, h } = v;
  const out = new Uint8Array(keep.w * keep.h * D * 2);
  const kx = keep.x - v.ox;
  const ky = keep.y - v.oy;
  let o = 0;
  for (let z = 0; z < D; z++)
    for (let y = ky; y < ky + keep.h; y++) {
      let i = (z * h + y) * w + kx;
      for (let x = kx; x < kx + keep.w; x++, i++, o += 2) {
        const m = a[i];
        if (!m) continue;
        let tone = (m & TONE) - 1;
        if (!tone) {
          // The world's own border counts as solid, so nothing gets a false rim there.
          const up = y > 0 ? a[i - w] : 1;
          const left = x > 0 ? a[i - 1] : 1;
          const down = y < h - 1 ? a[i + w] : 1;
          const right = x < w - 1 ? a[i + 1] : 1;
          tone = !up || (!left && down) ? 3 : !down || !right ? 1 : 2;
        }
        const p = b[i];
        out[o] = tone | ((p & 3) << 2) | (p & 0xf0);
        out[o + 1] = (p >> 2) & 3;
      }
    }
  return out;
}
