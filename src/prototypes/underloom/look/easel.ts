/**
 * The easel every painted texture is made on. A sheet of texels holds a tone, a height and a second pigment;
 * strokes change those, then `done()` maps the result through a short ramp of mixed colours, the way a painter
 * with a dozen tubes would. No canvas, so it also runs outside a browser. Y runs down the sheet.
 */
import type * as T from 'three';
import { clamp, field, random } from './noise';
import { mix, texels, type Ramp } from './pigments';

type Along = (i: number, t: number, x: number, y: number, a: number) => void;

export class Easel {
  readonly w: number;
  readonly h: number;
  /** 0 black .. 1 white. Around 0.62 is a clean mid. */
  readonly tone: Float32Array;
  /** Relief, any unit; about 1 is a chunky step. */
  readonly z: Float32Array;
  /** How much of the second pigment: rust, damp, moss, dye. */
  readonly pig: Float32Array;
  readonly solid: Uint8Array;
  readonly r: () => number;
  private seed: number;

  constructor(w: number, h: number, seed: number, tone = 0.62) {
    this.w = w;
    this.h = h;
    this.seed = seed * 97;
    this.r = random(seed);
    this.tone = new Float32Array(w * h).fill(tone);
    this.z = new Float32Array(w * h);
    this.pig = new Float32Array(w * h);
    this.solid = new Uint8Array(w * h).fill(1);
  }
  /** Start from nothing: cutouts. */
  clear() {
    this.solid.fill(0);
    return this;
  }
  /** Texel index, wrapping at the edges. */
  at(x: number, y: number) {
    const { w, h } = this;
    x = Math.floor(x) % w;
    y = Math.floor(y) % h;
    return (y < 0 ? y + h : y) * w + (x < 0 ? x + w : x);
  }
  each(fn: (i: number, x: number, y: number) => void) {
    for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i++) fn(i, x, y);
    return this;
  }
  /** A layer of noise around zero, -0.5..0.5, with `sx` by `sy` lumps across the sheet. */
  noise(sx: number, sy = Math.max(1, Math.round((sx * this.h) / this.w))): Float32Array {
    const out = new Float32Array(this.w * this.h),
      s = this.seed++;
    return this.each((i, x, y) => (out[i] = field(x / this.w, y / this.h, sx, sy, s) - 0.5)) && out;
  }
  /** Four sizes of grime at once: what makes a flat colour look handled. `tall` stretches it into streaks. */
  grime(amount: number, big = 4, tall = 1) {
    const k = this.h / this.w,
      a = this.noise(big, Math.max(1, Math.round((big * k) / tall))),
      b = this.noise(big * 3, Math.max(1, Math.round((big * 3 * k) / tall))),
      c = this.noise(Math.round(this.w / 4.6), Math.max(2, Math.round(this.h / 4.6 / tall))),
      d = this.noise(Math.round(this.w / 2), Math.max(2, Math.round(this.h / 2 / Math.sqrt(tall))));
    return this.each((i) => {
      let v = a[i] * 0.95 + b[i] * 0.62 + c[i] * 0.5 + d[i] * 0.34;
      if (this.r() < 0.03) v -= 0.22;
      this.tone[i] += v * amount;
    });
  }
  rect(x: number, y: number, w: number, h: number, fn: (i: number, dx: number, dy: number) => void) {
    x = Math.round(x);
    y = Math.round(y);
    for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) fn(this.at(x + k, y + j), k, j);
    return this;
  }
  /** A line of texels that wanders; `fn` sees how far along it is, 0..1. */
  walk(x: number, y: number, angle: number, length: number, wander: number, fn: Along) {
    for (let k = 0; k < length; k++) {
      fn(this.at(x, y), k / length, x, y, angle);
      angle += (this.r() - 0.5) * wander;
      x += Math.cos(angle);
      y += Math.sin(angle);
    }
    return this;
  }
  /** Hairline crack with a lit lip and now and then a branch. */
  crack(x: number, y: number, angle: number, length: number, depth = 0.24): this {
    return this.walk(x, y, angle, length, 1.1, (i, t, px, py, a) => {
      this.tone[i] -= depth * (1 - t * 0.6);
      this.tone[this.at(px + 1, py + 1)] += depth * 0.3 * (1 - t);
      if (this.r() < 0.06 && length > 9) this.crack(px, py, angle + (a > angle ? -1 : 1) * (0.5 + this.r() * 0.6), length * 0.45, depth * 0.8);
    });
  }
  /** Water has run down from here and left something behind. */
  drip(x: number, y: number, length: number, width: number, tone: number, pigment = 0) {
    let drift = x;
    for (let j = 0; j < length; j++) {
      const t = j / length,
        w = Math.max(1, Math.round(width * (1 - t * 0.6) + this.r() * 0.8 - 0.4)),
        k = (1 - t) ** 0.8 * (0.75 + this.r() * 0.35);
      if (this.r() < 0.05) drift += this.r() < 0.5 ? -1 : 1;
      for (let i = 0; i < w; i++) {
        const n = this.at(drift - w / 2 + i + 0.5, y + j);
        this.tone[n] += tone * k;
        this.pig[n] = Math.max(this.pig[n], pigment * k);
      }
    }
    return this;
  }
  /** Round brush for ironwork, stems and beads: opaque, and domed so it catches light. */
  dab(x: number, y: number, r: number, tone: number, wrap = true, height = 1) {
    if (r <= 0.6) {
      // A hair is always exactly one texel, wherever it falls.
      if (!wrap && (x < 0 || y < 0 || x >= this.w || y >= this.h)) return this;
      const i = this.at(x, y);
      if (this.solid[i] && this.z[i] > height * 0.5) return this;
      this.solid[i] = 1;
      this.tone[i] = tone;
      this.z[i] = height * 0.5;
      return this;
    }
    const n = Math.ceil(r);
    for (let j = -n; j <= n; j++)
      for (let k = -n; k <= n; k++) {
        const px = Math.floor(x) + k,
          py = Math.floor(y) + j;
        if (!wrap && (px < 0 || py < 0 || px >= this.w || py >= this.h)) continue;
        const d = Math.hypot(px + 0.5 - x, py + 0.5 - y) / r;
        if (d > 1.02) continue;
        const i = this.at(px, py),
          up = height * Math.sqrt(Math.max(0, 1 - d * d));
        if (this.solid[i] && this.z[i] > up) continue;
        this.solid[i] = 1;
        this.tone[i] = tone;
        this.z[i] = up;
      }
    return this;
  }
  /** Drag the round brush along a curve; radius and tone may change on the way. */
  curve(at: (t: number) => [number, number], length: number, r: (t: number) => number, tone: number | ((t: number) => number), wrap = true) {
    const n = Math.max(2, Math.ceil(length * 1.6));
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        [x, y] = at(t);
      this.dab(x, y, Math.max(0.5, r(t)), typeof tone === 'number' ? tone : tone(t), wrap);
    }
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, r: number, tone: number, wrap = true) {
    return this.curve((t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], Math.hypot(x1 - x0, y1 - y0), () => r, tone, wrap);
  }

  /** Light the relief from the upper left and darken the hollows. */
  relief(light: number, hollow = light * 0.6) {
    const { z, w, h, tone, solid } = this,
      add = new Float32Array(w * h);
    this.each((i, x, y) => {
      if (!solid[i]) return;
      const at = (dx: number, dy: number) => {
        const k = this.at(x + dx, y + dy);
        return solid[k] ? z[k] : 0;
      };
      const slope = (at(1, 0) - at(-1, 0)) * 0.4 + (at(0, 1) - at(0, -1)) * 0.75;
      const round = (at(0, -2) + at(-2, 0) + at(2, 0) + at(0, 2) + at(-1, -1) + at(1, -1)) / 6 - z[i];
      add[i] = clamp(slope, -1.2, 1) * light - Math.max(0, round) * hollow;
    });
    for (let i = 0; i < add.length; i++) tone[i] += add[i];
    return this;
  }
  /** Move the average tone of what is visible to `mean`, and optionally its spread (standard deviation) to `spread`. */
  level(mean: number, spread?: number) {
    let n = 0,
      s = 0,
      q = 0;
    this.each((i) => {
      if (!this.solid[i]) return;
      n++;
      s += this.tone[i];
      q += this.tone[i] ** 2;
    });
    const m = s / n,
      k = spread ? spread / Math.sqrt(Math.max(1e-9, q / n - m * m)) : 1;
    return this.each((i) => (this.tone[i] = mean + (this.tone[i] - m) * k));
  }

  /**
   * Mix the colours. `tubes` is how many steps the ramp has: fewer looks more hand-painted. With several pigments the whole
   * part of `pig` says which: 2.5 is the third one at half strength.
   */
  done(ramp: Ramp, pigment?: Ramp | Ramp[], tubes = 20): T.DataTexture {
    const { w, h, tone, pig, solid } = this,
      a = mix(ramp, tubes),
      many = pigment && typeof pigment[0] !== 'string' ? (pigment as Ramp[]).map((p) => mix(p, tubes)) : null,
      one = pigment && !many ? mix(pigment as Ramp, tubes) : a,
      data = new Uint8Array(w * h * 4);
    this.each((i, x, y) => {
      const k = Math.round(clamp(tone[i]) * (tubes - 1)),
        which = many ? Math.min(many.length - 1, Math.floor(pig[i])) : 0,
        b = many ? many[which] : one,
        // Pigment goes on in four strengths, so its edges are shapes and not a blur.
        p = Math.round(clamp(many ? pig[i] - which : pig[i]) * 4) / 4,
        o = ((h - 1 - y) * w + x) * 4;
      for (let c = 0; c < 3; c++) data[o + c] = a[k][c] + (b[k][c] - a[k][c]) * p;
      data[o + 3] = solid[i] ? 255 : 0;
    });
    return texels(data, w, h);
  }
}
