/**
 * Sample-level DSP for sounds that are "printed" once into a buffer and then played cheaply:
 * struck metal, hooves, animal calls, foil grains, noise beds. Pure functions on Float32Array.
 */
export type Samples = Float32Array;
/** A value that is fixed, or a function of time in seconds. */
export type Curve = number | ((t: number) => number);

export const TAU = Math.PI * 2;
export const rr = (a: number, b: number): number => a + (b - a) * Math.random();
export const clamp = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
/** Exponentially distributed interval: the gaps of a Poisson process. */
export const poisson = (mean: number): number => -Math.log(1 - Math.random()) * mean;
export const at = (c: Curve, t: number): number => (typeof c === 'number' ? c : c(t));
export const semis = (n: number): number => 2 ** (n / 12);

/** Smooth (cosine) interpolation through `[time, value]` points; flat outside them. */
export function points(...p: [number, number][]): (t: number) => number {
  return (t) => {
    if (t <= p[0]![0]) return p[0]![1];
    for (let i = 1; i < p.length; i++) {
      const [t1, v1] = p[i]!;
      if (t < t1) {
        const [t0, v0] = p[i - 1]!;
        return lerp(v0, v1, 0.5 - 0.5 * Math.cos((Math.PI * (t - t0)) / (t1 - t0)));
      }
    }
    return p[p.length - 1]![1];
  };
}

/** Attack then exponential decay; `decay` is the time constant. */
export const pluckEnv =
  (attack: number, decay: number, start = 0): ((t: number) => number) =>
  (t) => {
    const x = t - start;
    return x < 0 ? 0 : x < attack ? x / attack : Math.exp(-(x - attack) / decay);
  };

export const buffer = (sr: number, seconds: number): Samples => new Float32Array(Math.ceil(sr * seconds));

let seed = 0x9e3779b9 ^ Math.floor(Math.random() * 0xffffffff);
/** Fast white noise (xorshift), optionally shaped by an amplitude curve. */
export function white(out: Samples, sr: number, amp: Curve = 1): Samples {
  let s = seed | 1;
  let a = at(amp, 0);
  const moving = typeof amp === 'function';
  for (let i = 0; i < out.length; i++) {
    if (moving && (i & 15) === 0) a = amp(i / sr);
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    out[i]! += s * 4.656612873e-10 * a;
  }
  seed = s;
  return out;
}
export const noise = (sr: number, seconds: number, amp: Curve = 1): Samples => white(buffer(sr, seconds), sr, amp);

/** Pink noise that loops without a seam: the overshoot is cross-faded back over the start. */
export function pinkLoop(sr: number, seconds: number): Samples {
  const n = Math.floor(sr * seconds);
  const f = Math.floor(sr * 0.25);
  const w = white(new Float32Array(n + f), sr);
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  for (let i = 0; i < w.length; i++) {
    const x = w[i]!;
    a = 0.99765 * a + x * 0.099046;
    b = 0.963 * b + x * 0.2965164;
    c = 0.57 * c + x * 1.0526913;
    const y = (a + b + c + x * 0.1848) * 0.16;
    d += (y - d) * 0.0012; // take out the very bottom so nothing drifts
    w[i] = y - d;
  }
  const out = w.slice(0, n);
  for (let i = 0; i < f; i++) out[i] = w[i]! * Math.sqrt(i / f) + w[n + i]! * Math.sqrt(1 - i / f);
  return out;
}

/** Zero-delay state-variable filter, in place. The cutoff may move. Band-pass has unity peak gain. */
export function svf(x: Samples, sr: number, kind: 'lp' | 'bp' | 'hp', freq: Curve, q = 0.707): Samples {
  const k = 1 / q;
  const moving = typeof freq === 'function';
  let g = 0;
  let a1 = 0;
  let a2 = 0;
  let a3 = 0;
  const set = (f: number): void => {
    g = Math.tan((Math.PI * clamp(f, 10, sr * 0.47)) / sr);
    a1 = 1 / (1 + g * (g + k));
    a2 = g * a1;
    a3 = g * a2;
  };
  set(at(freq, 0));
  let s1 = 0;
  let s2 = 0;
  for (let i = 0; i < x.length; i++) {
    if (moving && (i & 15) === 0) set(freq(i / sr));
    const v0 = x[i]!;
    const v3 = v0 - s2;
    const v1 = a1 * s1 + a2 * v3;
    const v2 = s2 + a2 * s1 + a3 * v3;
    s1 = 2 * v1 - s1;
    s2 = 2 * v2 - s2;
    x[i] = kind === 'lp' ? v2 : kind === 'bp' ? k * v1 : v0 - k * v1 - v2;
  }
  return x;
}

export interface Mode {
  f: number;
  a: number;
  /** Seconds to fall by 60 dB. */
  d: number;
  /** Optional bloom: seconds for the partial to swell in after the strike. */
  swell?: number;
  /** Level in the right channel, when there is one. */
  r?: number;
}
/** Adds a bank of ringing modes (struck metal, wood, glass) starting at `start` seconds. */
export function modes(out: Samples, sr: number, bank: readonly Mode[], start = 0, gain = 1, right?: Samples): Samples {
  const from = Math.max(0, Math.floor(start * sr));
  for (const m of bank) {
    if (m.f > sr * 0.46) continue;
    const tilt = right ? (m.r ?? m.a) / m.a : 0;
    ring(out, right, tilt, from, sr, m.f, m.a * gain, m.d);
    if (m.swell) ring(out, right, tilt, from, sr, m.f, -m.a * gain, 1 / (1 / m.d + 1 / (m.swell * 3)));
  }
  return out;
}
/** One damped sine, as a two-term recursion. */
function ring(out: Samples, right: Samples | undefined, tilt: number, from: number, sr: number, f: number, a: number, d: number): void {
  const r = 10 ** (-3 / (d * sr));
  const w = (TAU * f) / sr;
  const c1 = 2 * r * Math.cos(w);
  const c2 = r * r;
  let y1 = 0;
  let y2 = (-a * Math.sin(w)) / r;
  const end = Math.min(out.length, from + Math.ceil(d * sr * 1.3));
  for (let i = from; i < end; i++) {
    const y = c1 * y1 - c2 * y2;
    y2 = y1;
    y1 = y;
    out[i]! += y;
    if (right) right[i]! += y * tilt;
  }
}

/** A seamless loop strewn with grains from a small pool: `rate` a second, each at its own level. */
export function strew(sr: number, seconds: number, rate: number, pool: readonly Samples[], level: () => number): Samples {
  const x = buffer(sr, seconds);
  for (let t = 0; t < seconds; t += poisson(1 / rate)) mix(x, pick(pool), sr, t, level(), true);
  return x;
}

/** Adds `src` into `dst` at `start` seconds; with `wrap` the end folds round to the beginning. */
export function mix(dst: Samples, src: Samples, sr: number, start = 0, gain = 1, wrap = false): Samples {
  const o = Math.floor(start * sr);
  const n = dst.length;
  for (let i = 0; i < src.length; i++) {
    let j = o + i;
    if (j >= n) {
      if (!wrap) break;
      j %= n;
    }
    if (j >= 0) dst[j]! += src[i]! * gain;
  }
  return dst;
}

/** A single sine with moving pitch and level, plus optional harmonics. */
export function sine(
  out: Samples,
  sr: number,
  opts: { f: Curve; amp: Curve; start?: number; dur?: number; harmonics?: readonly number[]; phase?: number },
): Samples {
  const from = Math.floor((opts.start ?? 0) * sr);
  const n = Math.min(out.length - from, Math.floor((opts.dur ?? 1e9) * sr));
  const hs = opts.harmonics ?? [1];
  let ph = opts.phase ?? 0;
  let f = at(opts.f, 0);
  let a = at(opts.amp, 0);
  for (let i = 0; i < n; i += 16) {
    const t1 = (i + 16) / sr;
    const f1 = at(opts.f, t1);
    const a1 = at(opts.amp, t1);
    const m = Math.min(16, n - i);
    for (let j = 0; j < m; j++) {
      const u = j / 16;
      ph += (TAU * (f + (f1 - f) * u)) / sr;
      let s1 = Math.sin(ph);
      let y = hs[0]! * s1;
      if (hs.length > 1) {
        // sin(nx) from the two before it, so harmonics cost next to nothing.
        const c = 2 * Math.cos(ph);
        let s0 = 0;
        for (let h = 1; h < hs.length; h++) {
          const s2 = c * s1 - s0;
          s0 = s1;
          s1 = s2;
          y += hs[h]! * s2;
        }
      }
      out[from + i + j]! += y * (a + (a1 - a) * u);
    }
    f = f1;
    a = a1;
  }
  return out;
}

/** A collapsing water bubble: a short sine that chirps upward as it dies. */
export function bubble(out: Samples, sr: number, start: number, f: number, amp: number, wrap = false, ring = 1): void {
  const damp = (0.13 * f + 0.0072 * f ** 1.5) / ring;
  const rise = damp * rr(0.02, 0.12);
  const n = Math.min(Math.floor((6 / damp) * sr), out.length);
  const o = Math.floor(start * sr);
  const fall = Math.exp(-damp / sr);
  // A rotating phasor, re-aimed every 32 samples as the pitch climbs.
  let re = amp;
  let im = 0;
  let c = 1;
  let s = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 31) === 0) {
      const w = (TAU * f * (1 + rise * (i / sr))) / sr;
      c = Math.cos(w) * fall;
      s = Math.sin(w) * fall;
    }
    const r = re * c - im * s;
    im = re * s + im * c;
    re = r;
    let j = o + i;
    if (j >= out.length) {
      if (!wrap) return;
      j -= out.length;
    }
    out[j]! += i < 24 ? (im * i) / 24 : im;
  }
}

/** Harmonic series where every partial has its own moving level: `amps(t, n)` for partial n ≥ 1. */
export function additive(out: Samples, sr: number, f: (t: number) => number, partials: number, amps: (t: number, n: number) => number): Samples {
  const now = new Float64Array(partials + 1);
  const step = new Float64Array(partials + 1);
  let ph = 0;
  for (let n = 1; n <= partials; n++) now[n] = amps(0, n);
  for (let i = 0; i < out.length; i += 32) {
    const t = (i + 32) / sr;
    for (let n = 1; n <= partials; n++) step[n] = (amps(t, n) - now[n]!) / 32;
    const w = (TAU * f(t)) / sr;
    const end = Math.min(32, out.length - i);
    for (let j = 0; j < end; j++) {
      ph += w;
      const c = 2 * Math.cos(ph);
      let s0 = 0;
      let s1 = Math.sin(ph);
      let y = 0;
      for (let n = 1; n <= partials; n++) {
        y += s1 * now[n]!;
        now[n]! += step[n]!;
        const s2 = c * s1 - s0;
        s0 = s1;
        s1 = s2;
      }
      out[i + j]! += y;
    }
  }
  return out;
}

export interface Formant {
  f: Curve;
  /** Bandwidth in Hz. */
  bw: number;
  g: number;
}
/** Source–filter voice: glottal saw + breath through parallel formants. Animals, laughter, murmurs. */
export function voice(
  sr: number,
  dur: number,
  v: {
    f0: Curve;
    amp: Curve;
    formants: readonly Formant[];
    /** Noise mixed with the buzz, 0–1. */
    breath?: Curve;
    /** Cycle-to-cycle irregularity, 0 pure … 1 growl. */
    rough?: Curve;
    /** Source low-pass in Hz. */
    tilt?: number;
  },
): Samples {
  const out = buffer(sr, dur);
  const nf = v.formants.length;
  const s1 = new Float64Array(nf);
  const s2 = new Float64Array(nf);
  const a1 = new Float64Array(nf);
  const a2 = new Float64Array(nf);
  const a3 = new Float64Array(nf);
  const kg = new Float64Array(nf);
  const lpk = 1 - Math.exp((-TAU * (v.tilt ?? 3000)) / sr);
  let lp = 0;
  let ph = Math.random();
  let jit = 1;
  let shim = 1;
  let amp = at(v.amp, 0);
  let s = seed | 1;
  for (let i = 0; i < out.length; i += 32) {
    const t = i / sr;
    const inc0 = at(v.f0, t) / sr;
    const breath = at(v.breath ?? 0.1, t);
    const rough = at(v.rough ?? 0.02, t);
    const amp1 = at(v.amp, t + 32 / sr);
    for (let k = 0; k < nf; k++) {
      const fm = v.formants[k]!;
      const f = clamp(at(fm.f, t), 20, sr * 0.45);
      const g = Math.tan((Math.PI * f) / sr);
      const kk = fm.bw / f;
      a1[k] = 1 / (1 + g * (g + kk));
      a2[k] = g * a1[k]!;
      a3[k] = g * a2[k]!;
      kg[k] = kk * fm.g;
    }
    const end = Math.min(32, out.length - i);
    for (let j = 0; j < end; j++) {
      const inc = inc0 * jit;
      ph += inc;
      if (ph >= 1) {
        ph -= 1;
        jit = 1 + rough * rr(-0.35, 0.35);
        shim = 1 - rough * Math.random() * 0.8;
      }
      let saw = 1 - 2 * ph;
      if (ph < inc) {
        const x = ph / inc;
        saw += x + x - x * x - 1;
      } else if (ph > 1 - inc) {
        const x = (ph - 1) / inc;
        saw += x * x + x + x + 1;
      }
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      const air = s * 4.656612873e-10;
      const src = saw * shim * (1 - breath) + air * breath * (1.6 - ph);
      lp += (src - lp) * lpk;
      let y = 0;
      for (let k = 0; k < nf; k++) {
        const v3 = lp - s2[k]!;
        const b = a1[k]! * s1[k]! + a2[k]! * v3;
        const l = s2[k]! + a2[k]! * s1[k]! + a3[k]! * v3;
        s1[k] = 2 * b - s1[k]!;
        s2[k] = 2 * l - s2[k]!;
        y += b * kg[k]!;
      }
      out[i + j] = y * lerp(amp, amp1, j / 32);
    }
    amp = amp1;
  }
  seed = s;
  return out;
}

/** Karplus–Strong string with a soft fingertip pluck. */
export function pluck(sr: number, f: number, dur: number, bright: number): Samples {
  const out = buffer(sr, dur);
  const period = sr / f - 0.5;
  const n = Math.floor(period);
  const frac = period - n;
  const line = noise(sr, (n + 1) / sr);
  svf(line, sr, 'lp', 900 + bright * 5200 + f, 0.6);
  // Pluck position: comb out the partials a finger a sixth of the way along would damp.
  const comb = Math.max(1, Math.floor(n / 6));
  for (let i = line.length - 1; i >= comb; i--) line[i]! -= line[i - comb]! * 0.8;
  const loss = 10 ** (-3 / (f * clamp(1700 / f, 2, 6.5)));
  let p = 0;
  let prev = 0;
  const len = n + 1;
  for (let i = 0; i < out.length; i++) {
    const a = line[p]!;
    const b = line[(p + 1) % len]!;
    const y = a + (b - a) * (1 - frac);
    out[i] = y;
    line[p] = (y * 0.5 + prev * 0.5) * loss;
    prev = y;
    p = (p + 1) % len;
  }
  return fade(out, sr, 0.001, dur * 0.3);
}

/** Linear fades at both ends so nothing starts or stops with a step. */
export function fade(x: Samples, sr: number, inS: number, outS: number): Samples {
  const a = Math.min(x.length, Math.floor(inS * sr));
  const b = Math.min(x.length, Math.floor(outS * sr));
  for (let i = 0; i < a; i++) x[i]! *= i / a;
  for (let i = 0; i < b; i++) x[x.length - 1 - i]! *= i / b;
  return x;
}

export function shape(x: Samples, sr: number, amp: (t: number) => number): Samples {
  let a = amp(0);
  for (let i = 0; i < x.length; i += 16) {
    const a1 = amp((i + 16) / sr);
    const n = Math.min(16, x.length - i);
    for (let j = 0; j < n; j++) x[i + j]! *= a + ((a1 - a) * j) / 16;
    a = a1;
  }
  return x;
}

/** Soft saturation, for weight and for overtones small speakers can reproduce. */
export function drive(x: Samples, amount: number): Samples {
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i]! * amount);
  return x;
}

/** Scales one or more channels together to a common peak. */
export function level(chs: Samples[], peak = 0.9): Samples[] {
  let m = 1e-9;
  for (const x of chs) for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]!));
  for (const x of chs) for (let i = 0; i < x.length; i++) x[i]! *= peak / m;
  return chs;
}
