/**
 * Tape and scissors. Everything heard in the block starts as a `Tape`: a strip of samples you draw tones, noise and
 * struck metal onto. Plain arithmetic, no browser audio, so it all runs in a Worker.
 */
import { makeRng, type Rng } from '../core/rng';

export const TAU = Math.PI * 2;
export type Wave = Float32Array<ArrayBuffer>;
export const db = (v: number): number => 10 ** (v / 20);
export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export type FilterKind = 'lp' | 'hp' | 'bp' | 'pk' | 'hs';
/** One pass of a second-order filter, in place. `gain` in dB for pk and hs. */
export function filt(x: Wave, sr: number, kind: FilterKind, f: number, q = 0.707, gain = 0): Wave {
  const w = (TAU * Math.min(f, sr * 0.48)) / sr;
  const c = Math.cos(w);
  const a = Math.sin(w) / (2 * q);
  const A = 10 ** (gain / 40);
  let b0 = 0, b1 = 0, b2 = 0, a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  if (kind === 'lp') (b1 = 1 - c), (b0 = b2 = b1 / 2);
  else if (kind === 'hp') (b1 = -(1 + c)), (b0 = b2 = -b1 / 2);
  else if (kind === 'bp') (b0 = a), (b2 = -a);
  else if (kind === 'pk') (b0 = 1 + a * A), (b1 = -2 * c), (b2 = 1 - a * A), (a0 = 1 + a / A), (a2 = 1 - a / A);
  else {
    const s = 2 * Math.sqrt(A) * a;
    b0 = A * (A + 1 + (A - 1) * c + s);
    b1 = -2 * A * (A - 1 + (A + 1) * c);
    b2 = A * (A + 1 + (A - 1) * c - s);
    a0 = A + 1 - (A - 1) * c + s;
    a1 = 2 * (A - 1 - (A + 1) * c);
    a2 = A + 1 - (A - 1) * c - s;
  }
  b0 /= a0;
  b1 /= a0;
  b2 /= a0;
  a1 /= a0;
  a2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2 + 1e-20;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}
export const peakOf = (x: Wave): number => {
  let m = 0;
  for (let i = 0; i < x.length; i++) if (x[i] > m) m = x[i];
    else if (-x[i] > m) m = -x[i];
  return m;
};
export function scale(x: Wave, k: number): Wave {
  for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
}
export const norm = (x: Wave, peak = 1): Wave => scale(x, peak / (peakOf(x) || 1));

/** [frequency ratio, level, decay in seconds] */
export type Modes = readonly (readonly [number, number, number])[];
/** How things ring. Ratios are to the lowest strong mode. */
export const RING = {
  /** Cast iron: radiators, pipes. A clump of close modes, quickly gone. */
  iron: [[1, 1, 0.16], [1.48, 0.7, 0.13], [2.31, 0.55, 0.1], [2.94, 0.45, 0.08], [4.17, 0.3, 0.05], [5.43, 0.2, 0.035]],
  /** Thin sheet: chutes, letterboxes. Dense and rattly. */
  sheet: [[1, 0.9, 0.2], [1.27, 0.8, 0.18], [1.71, 0.8, 0.15], [2.38, 0.6, 0.12], [3.12, 0.6, 0.1], [4.6, 0.4, 0.07], [6.3, 0.3, 0.05]],
  /** Free bar: pipes, spanners. */
  bar: [[1, 1, 0.5], [2.756, 0.6, 0.28], [5.404, 0.35, 0.14], [8.933, 0.18, 0.07]],
  /** Lift bell. */
  bell: [[0.5, 0.35, 1.5], [1, 1, 1.2], [1.19, 0.5, 0.9], [1.5, 0.28, 0.6], [2, 0.6, 0.55], [2.74, 0.3, 0.3], [4.1, 0.14, 0.14]],
  wood: [[1, 1, 0.045], [1.63, 0.6, 0.034], [2.57, 0.45, 0.022], [4.1, 0.2, 0.012]],
  glass: [[1, 0.8, 0.12], [1.38, 1, 0.1], [2.21, 0.7, 0.08], [3.03, 0.6, 0.06], [4.4, 0.35, 0.04]],
  /** Clamped tine: music box. */
  tine: [[1, 1, 0.9], [2, 0.25, 0.5], [6.27, 0.2, 0.1], [17.55, 0.05, 0.03]],
} satisfies Record<string, Modes>;

export interface ToneOpts {
  f: number;
  /** Slides to this, with time constant `glide`. */
  to?: number;
  glide?: number;
  a?: number;
  tau?: number;
  attack?: number;
  /** Hold at full before decaying. */
  hold?: number;
  shape?: 'sine' | 'tri' | 'saw' | 'sq';
  /** Vibrato: depth as a fraction, rate in Hz. */
  vib?: number;
  vibHz?: number;
}
export interface NoiseOpts {
  f: number;
  to?: number;
  glide?: number;
  q?: number;
  a?: number;
  tau?: number;
  attack?: number;
  hold?: number;
  kind?: 'lp' | 'hp' | 'bp';
  /** Granular: chance per second of a grain instead of steady hiss. */
  grit?: number;
}

export class Tape {
  readonly x: Wave;
  readonly r: Rng;
  constructor(readonly sr: number, readonly seconds: number, seed = 1) {
    this.x = new Float32Array(Math.max(1, Math.floor(sr * seconds)));
    this.r = makeRng(seed * 7919 + 13);
  }
  /** Raw drawing: fn gets seconds from `at`. */
  draw(at: number, seconds: number, fn: (t: number) => number): this {
    const o = Math.max(0, Math.round(at * this.sr));
    const n = Math.min(this.x.length - o, Math.ceil(seconds * this.sr));
    for (let i = 0; i < n; i++) this.x[o + i] += fn(i / this.sr);
    return this;
  }
  tone(at: number, o: ToneOpts): this {
    const { sr, x } = this;
    const { f, to = f, glide = 0.02, a = 1, tau = 0.1, attack = 0.001, hold = 0, shape = 'sine', vib = 0, vibHz = 5 } = o;
    const s = Math.max(0, Math.round(at * sr));
    const n = Math.min(x.length - s, Math.ceil((hold + attack + tau * 7) * sr));
    const kd = Math.exp(-1 / (tau * sr));
    const kg = Math.exp(-1 / (glide * sr));
    const nA = Math.max(1, attack * sr);
    const nH = nA + hold * sr;
    let env = 1, off = f - to, p = 0;
    for (let i = 0; i < n; i++) {
      const fr = (to + off) * (vib ? 1 + vib * Math.sin((TAU * vibHz * i) / sr) : 1);
      off *= kg;
      p += fr / sr;
      if (p >= 1) p -= Math.floor(p);
      let v: number;
      if (shape === 'sine') v = Math.sin(TAU * p);
      else if (shape === 'tri') v = 1 - 4 * Math.abs(p - 0.5);
      else {
        const d = fr / sr;
        v = 2 * p - 1 - blep(p, d);
        if (shape === 'sq') {
          const q = (p + 0.5) % 1;
          v -= 2 * q - 1 - blep(q, d);
        }
      }
      if (i > nH) env *= kd;
      x[s + i] += v * a * env * (i < nA ? i / nA : 1);
    }
    return this;
  }
  noise(at: number, o: NoiseOpts): this {
    const { sr, x, r } = this;
    const { f, to = f, glide = 0.05, q = 0.8, a = 1, tau = 0.05, attack = 0.0006, hold = 0, kind = 'bp', grit = 0 } = o;
    const s = Math.max(0, Math.round(at * sr));
    const n = Math.min(x.length - s, Math.ceil((hold + attack + tau * 7) * sr));
    const kd = Math.exp(-1 / (tau * sr));
    const nA = Math.max(1, attack * sr);
    const nH = nA + hold * sr;
    const damp = 1 / q;
    let env = 1, lo = 0, ba = 0, g = 0;
    const kg = Math.exp(-16 / (glide * sr));
    let off = f - to;
    for (let i = 0; i < n; i++) {
      if (!(i & 15)) {
        g = Math.tan((Math.PI * Math.min(to + off, sr * 0.45)) / sr);
        off *= kg;
      }
      let v = r() * 2 - 1;
      if (grit) v = r() < grit / sr ? v * 14 : 0;
      const h = (v - lo - (g + damp) * ba) / (1 + g * (g + damp));
      const b = ba + g * h;
      const l = lo + g * b;
      ba = b + g * h;
      lo = l + g * b;
      if (i > nH) env *= kd;
      x[s + i] += (kind === 'bp' ? b * damp : kind === 'lp' ? l : h) * a * env * (i < nA ? i / nA : 1);
    }
    return this;
  }
  /** Something struck. `long` stretches the ring; `loose` detunes each mode a little. */
  ring(at: number, f: number, m: Modes, a = 1, long = 1, loose = 0.01): this {
    for (const [k, lev, tau] of m) if (f * k < this.sr * 0.45) this.tone(at, { f: f * k * (1 + (this.r() * 2 - 1) * loose), a: a * lev, tau: tau * long, attack: 0.0004 });
    return this;
  }
  mix(o: Tape | Wave, at = 0, g = 1): this {
    const y = o instanceof Tape ? o.x : o;
    const s = Math.round(at * this.sr);
    for (let i = Math.max(0, -s); i < y.length && s + i < this.x.length; i++) this.x[s + i] += y[i] * g;
    return this;
  }
  filt(kind: FilterKind, f: number, q?: number, gain?: number): this {
    filt(this.x, this.sr, kind, f, q, gain);
    return this;
  }
  drive(k: number, bias = 0): this {
    const z = Math.tanh(bias);
    for (let i = 0; i < this.x.length; i++) this.x[i] = Math.tanh(this.x[i] * k + bias) - z;
    return this;
  }
  /** Fewer bits and a slower converter: the sound of a machine that remembers sounds. */
  crush(bits: number, rate: number): this {
    const q = 2 ** (bits - 1);
    const st = this.sr / rate;
    let next = 0, v = 0;
    for (let i = 0; i < this.x.length; i++) {
      if (i >= next) {
        v = Math.round(this.x[i] * q) / q;
        next += st;
      }
      this.x[i] = v;
    }
    return this;
  }
  /** A small hard room: early slaps and four short combs. */
  room(amount: number, tail = 0.07, bright = 5000): this {
    const { sr, x } = this;
    const wet = new Float32Array(x.length);
    for (const [d, g] of [[0.0041, 0.5], [0.0077, -0.42], [0.0113, 0.36], [0.0171, -0.3], [0.0239, 0.26], [0.0317, -0.2]]) {
      const n = Math.round(d * sr);
      for (let i = n; i < x.length; i++) wet[i] += x[i - n] * g;
    }
    for (const d of [0.0137, 0.0191, 0.0229, 0.0283]) {
      const n = Math.round(d * sr);
      const line = new Float32Array(n);
      const fb = Math.exp(-d / tail);
      let lp = 0;
      for (let i = 0, p = 0; i < x.length; i++) {
        const y = line[p];
        lp += (y - lp) * 0.55;
        line[p] = x[i] * 0.4 + lp * fb;
        wet[i] += y * 0.5;
        if (++p === n) p = 0;
      }
    }
    filt(wet, sr, 'lp', bright);
    for (let i = 0; i < x.length; i++) x[i] += wet[i] * amount;
    return this;
  }
  /** Peak to `peak`, with the ends brought to zero so nothing clicks. */
  done(peak = 0.95, fade = 0.02): Wave {
    norm(this.x, peak);
    const n = Math.min(this.x.length >> 1, Math.round(fade * this.sr));
    for (let i = 0; i < n; i++) this.x[this.x.length - 1 - i] *= i / n;
    return this.x;
  }
}
/** Rounds the corner of a saw so it doesn't squeal at low sample rates. */
export function blep(p: number, d: number): number {
  if (p < d) {
    const t = p / d;
    return 2 * t - t * t - 1;
  }
  if (p > 1 - d) {
    const t = (p - 1) / d;
    return t * t + 2 * t + 1;
  }
  return 0;
}
export function reversed(x: Wave): Wave {
  const y = new Float32Array(x.length);
  for (let i = 0, n = x.length - 1; i <= n; i++) y[i] = x[n - i];
  return y;
}
