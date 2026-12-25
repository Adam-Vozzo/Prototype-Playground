/**
 * What every sound in the game is made with: noise, tones, struck things, plucked and bowed thread, breath and voices, written
 * straight into a strip of samples. No Web Audio here and no game, so it runs in a worker (the page never waits for a sound to
 * be made) and in plain Node (tools/underloom/listen.mjs measures the very samples the player hears).
 *
 * A Tape is one sound being made. Every tool adds to it at `t` seconds. Same seed, same sound.
 */
export interface Tape {
  x: Float32Array;
  sr: number;
  rand: () => number;
}
const TAU = Math.PI * 2;

export function random(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export const tape = (sr: number, seconds: number, seed: number): Tape => ({ x: new Float32Array(Math.ceil(sr * seconds)), sr, rand: random(seed) });
export const between = (d: Tape, a: number, b: number) => a + d.rand() * (b - a);
/** From where to where, inside the tape. */
const span = (d: Tape, t: number, dur: number) => {
  const i = Math.max(0, Math.round(t * d.sr));
  return [i, Math.max(0, Math.min(d.x.length - i, Math.round(dur * d.sr)))] as const;
};

/* ---------- shapes of loudness ---------- */

/** Up fast and away again, as struck and blown things go: straight lines in decibels. */
function fall(peak: number, attack: number, n: number, sr: number) {
  const a = Math.max(2, Math.min(n * 0.9, attack * sr)),
    p = Math.max(2e-4, peak),
    up = (p / 1e-4) ** (1 / a),
    down = (1e-4 / p) ** (1 / Math.max(1, n - a));
  let e = 1e-4;
  return (i: number) => (e *= i < a ? up : down);
}
/** Swell, stay, go. Seconds. For anything with a bow or lungs. */
function swell(peak: number, up: number, down: number, n: number, sr: number) {
  const a = Math.max(1, up * sr),
    r = Math.max(1, down * sr);
  return (i: number) => {
    const u = i < a ? i / a : i > n - r ? (n - i) / r : 1;
    return peak * u * u * (3 - 2 * u);
  };
}

/* ---------- filters ---------- */

export type Pass = 'lowpass' | 'highpass' | 'bandpass' | 'peak' | 'shelf';
export class Biquad {
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private z1 = 0;
  private z2 = 0;
  /** `gain` in dB, for 'peak' and 'shelf' (a high shelf). */
  set(type: Pass, f: number, q: number, sr: number, gain = 0) {
    const w = TAU * Math.min(0.49, Math.max(1e-5, f / sr)),
      c = Math.cos(w),
      al = Math.sin(w) / (2 * q);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'peak') {
      const A = 10 ** (gain / 40);
      [b0, b1, b2, a0, a1, a2] = [1 + al * A, -2 * c, 1 - al * A, 1 + al / A, -2 * c, 1 - al / A];
    } else if (type === 'shelf') {
      const A = 10 ** (gain / 40),
        s = 2 * Math.sqrt(A) * al;
      [b0, b1, b2] = [A * (A + 1 + (A - 1) * c + s), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - s)];
      [a0, a1, a2] = [A + 1 - (A - 1) * c + s, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - s];
    } else {
      [a0, a1, a2] = [1 + al, -2 * c, 1 - al];
      if (type === 'lowpass') [b0, b1, b2] = [(1 - c) / 2, 1 - c, (1 - c) / 2];
      else if (type === 'highpass') [b0, b1, b2] = [(1 + c) / 2, -1 - c, (1 + c) / 2];
      else [b0, b1, b2] = [al, 0, -al];
    }
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
    return this;
  }
  run(x: number) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}
/** Filter all of it, from `t` on. */
export function sieve(d: Tape, type: Pass, f: number, q = 0.7, gain = 0, t = 0) {
  const b = new Biquad().set(type, f, q, d.sr, gain);
  for (let i = Math.round(t * d.sr); i < d.x.length; i++) d.x[i] = b.run(d.x[i]);
}
/** Push it into the ceiling: warmer first, then torn. */
export function drive(d: Tape, k: number) {
  const m = 1 / Math.tanh(k);
  for (let i = 0; i < d.x.length; i++) d.x[i] = Math.tanh(d.x[i] * k) * m;
}
/** Play the first `seconds` backwards. */
export function reverse(d: Tape, seconds: number) {
  d.x.subarray(0, Math.round(seconds * d.sr)).reverse();
}

/* ---------- noise ---------- */

/** [rate, depth, rate at the end] */
type Flutter = [number, number, number?];
const flutter = (b: Flutter, u: number, s: number) => 1 - b[1] * (0.5 + 0.5 * Math.cos(TAU * s * (b[0] + ((b[2] ?? b[0]) - b[0]) * u * 0.5)));

export interface Air {
  f0: number;
  f1?: number;
  q?: number;
  dur: number;
  gain: number;
  attack?: number;
  type?: Pass;
  /** Swell and go instead of struck: seconds up and down. */
  up?: number;
  down?: number;
  beat?: Flutter;
}
/** Filtered noise sweeping from f0 to f1. Cloth, air, grit, breath. */
export function air(d: Tape, t: number, o: Air) {
  const [i0, n] = span(d, t, o.dur),
    e = o.up !== undefined ? swell(o.gain, o.up, o.down ?? o.up, n, d.sr) : fall(o.gain, o.attack ?? 0.004, n, d.sr),
    b = new Biquad(),
    k = (o.f1 ?? o.f0) / o.f0;
  for (let i = 0; i < n; i++) {
    if (i % 32 === 0) b.set(o.type ?? 'bandpass', o.f0 * k ** (i / n), o.q ?? 1, d.sr);
    let v = b.run(d.rand() * 2 - 1) * e(i);
    if (o.beat) v *= flutter(o.beat, i / n, i / d.sr);
    d.x[i0 + i] += v;
  }
}

export interface Grains {
  dur: number;
  /** How many a second, at the start and at the end. */
  rate: [number, number];
  /** Pitch of each, at the start and at the end, and how far they scatter (0..1). */
  f: [number, number];
  spread?: number;
  q?: number;
  gain: [number, number];
  /** Seconds each lasts. */
  len?: number;
  /** 0 a clock, 1 rain. */
  loose?: number;
  sort?: 'noise' | 'sine' | 'bubble';
}
/** Many small knocks: rattles, rain, chewing, crumpling, a ratchet winding up. */
export function grains(d: Tape, t: number, o: Grains) {
  const len = o.len ?? 0.012,
    loose = o.loose ?? 0.4,
    spread = o.spread ?? 0.3;
  for (let s = 0; s < o.dur; ) {
    const u = s / o.dur,
      f = o.f[0] * (o.f[1] / o.f[0]) ** u * (1 + (d.rand() * 2 - 1) * spread),
      g = (o.gain[0] + (o.gain[1] - o.gain[0]) * u) * (0.55 + 0.45 * d.rand());
    if (o.sort === 'sine') tone(d, t + s, { f0: f, f1: f * 0.9, dur: len, gain: g, attack: 0.001 });
    else if (o.sort === 'bubble') tone(d, t + s, { f0: f, f1: f * 1.9, dur: len, gain: g, attack: 0.004 });
    else air(d, t + s, { f0: f, q: o.q ?? 3, dur: len, gain: g * 2, attack: 0.0007 });
    const gap = 1 / (o.rate[0] + (o.rate[1] - o.rate[0]) * u);
    s += gap * (1 - loose + loose * 2 * d.rand());
  }
}

/* ---------- tones ---------- */

/** Rounds the corner of a wave that jumps, so that it doesn't fold back down as grit. */
const blep = (p: number, i: number) => (p < i ? ((p /= i), p + p - p * p - 1) : p > 1 - i ? ((p = (p - 1) / i), p * p + p + p + 1) : 0);
export interface Tone {
  f0: number;
  f1?: number;
  dur: number;
  gain: number;
  attack?: number;
  type?: 'sine' | 'triangle' | 'sawtooth' | 'square';
  up?: number;
  down?: number;
  beat?: Flutter;
  /** Vibrato: rate, and depth as a part of the pitch. */
  sway?: [number, number];
}
export function tone(d: Tape, t: number, o: Tone) {
  const [i0, n] = span(d, t, o.dur),
    e = o.up !== undefined ? swell(o.gain, o.up, o.down ?? o.up, n, d.sr) : fall(o.gain, o.attack ?? 0.003, n, d.sr),
    k = (Math.max(20, o.f1 ?? o.f0) / o.f0) ** (1 / Math.max(1, n));
  let ph = 0,
    inc = o.f0 / d.sr;
  for (let i = 0; i < n; i++) {
    let v;
    if (o.type === 'sawtooth') v = 2 * ph - 1 - blep(ph, inc);
    else if (o.type === 'square') v = (ph < 0.5 ? 1 : -1) + blep(ph, inc) - blep((ph + 0.5) % 1, inc);
    else if (o.type === 'triangle') v = 1 - 4 * Math.abs(ph - 0.5);
    else v = Math.sin(TAU * ph);
    v *= e(i);
    if (o.beat) v *= flutter(o.beat, i / n, i / d.sr);
    d.x[i0 + i] += v;
    inc *= k;
    ph += o.sway ? inc * (1 + o.sway[1] * Math.sin((TAU * o.sway[0] * i) / d.sr)) : inc;
    if (ph >= 1) ph -= 1;
  }
}

/* ---------- struck ---------- */

/** What a thing rings with when hit: [pitch, loudness, how long], against its own note. */
export const bodies = {
  /** A cast bell: hum, prime, tierce, quint, nominal and up. */
  bell: [[0.5, 0.5, 1], [1, 0.9, 0.8], [1.19, 0.7, 0.62], [1.5, 0.35, 0.45], [2, 0.8, 0.4], [2.67, 0.3, 0.24], [3.01, 0.24, 0.2], [4.1, 0.16, 0.12], [5.43, 0.1, 0.08]],
  /** A handbell: tuned clean, the twelfth over the note. */
  hand: [[1, 1, 1], [1.002, 0.4, 0.9], [3, 0.45, 0.5], [6.1, 0.12, 0.2], [8.4, 0.05, 0.12]],
  /** A bar of wood, tuned. */
  bar: [[1, 1, 1], [3.93, 0.28, 0.32], [9.2, 0.1, 0.12]],
  /** A plank nobody tuned. */
  plank: [[1, 1, 1], [1.47, 0.55, 0.7], [2.09, 0.4, 0.55], [2.95, 0.3, 0.4], [4.6, 0.2, 0.25]],
  /** A tine held at one end: thumb piano, music box. */
  tine: [[1, 1, 1], [1.001, 0.3, 0.8], [6.27, 0.22, 0.22], [17.5, 0.05, 0.08]],
  glass: [[1, 1, 1], [1.004, 0.6, 0.9], [2.32, 0.45, 0.6], [4.25, 0.22, 0.4], [6.63, 0.1, 0.25]],
  stone: [[1, 1, 1], [2.76, 0.5, 0.45], [5.4, 0.35, 0.25], [8.93, 0.2, 0.15]],
  /** A gong or a pan: close, wrong and slow. */
  pan: [[1, 0.8, 1], [1.41, 0.7, 0.9], [1.98, 0.6, 0.8], [2.27, 0.5, 0.7], [2.99, 0.4, 0.5], [3.6, 0.3, 0.45], [4.71, 0.25, 0.3], [6.2, 0.15, 0.2]],
  /** Scissors, chain, knives. */
  blade: [[1, 0.7, 1], [1.83, 0.7, 0.8], [2.71, 0.6, 0.65], [3.17, 0.5, 0.6], [4.39, 0.4, 0.4], [5.81, 0.3, 0.3]],
} satisfies Record<string, [number, number, number][]>;
export type Body = keyof typeof bodies;

export interface Ring {
  dur: number;
  gain: number;
  /** 0 bright, 1 wrapped in felt. */
  dull?: number;
  /** Seconds to swell instead of being struck: a bowl rubbed, a blade drawn. */
  rise?: number;
  /** How far each partial may be out of tune. */
  loose?: number;
  /** The knock itself, 0..1. */
  click?: number;
  /** End pitch over start pitch. */
  bend?: number;
}
export function ring(d: Tape, t: number, body: Body, f: number, o: Ring) {
  const dull = o.dull ?? 0,
    loose = o.loose ?? 0.002;
  for (const [k, a, l] of bodies[body]) {
    const amp = o.gain * a * 0.34 * Math.exp(-dull * k);
    if (amp < 0.0006 || f * k > d.sr * 0.42) continue;
    const [i0, n] = span(d, t, o.dur * l),
      bend = (o.bend ?? 1) ** (1 / Math.max(1, n)),
      e = fall(amp, o.rise ?? 0.0015, n, d.sr);
    let w = (TAU * f * k * (1 + (d.rand() * 2 - 1) * loose)) / d.sr,
      ph = 0;
    for (let i = 0; i < n; i++) {
      d.x[i0 + i] += Math.sin(ph) * e(i);
      ph += w;
      w *= bend;
    }
  }
  const click = o.click ?? 1;
  if (click && !o.rise) air(d, t, { f0: Math.min(d.sr * 0.4, 3200), f1: 1400, q: 0.8, dur: 0.03, gain: o.gain * 0.35 * click * (1 - Math.min(0.8, dull)) });
}
/** The bell most of the prototype was voiced with. */
export const strike = (d: Tape, t: number, f: number, dur: number, gain: number, dull = 0) => ring(d, t, 'bell', f, { dur, gain, dull });

/* ---------- thread ---------- */

export interface Pluck {
  gain: number;
  /** Seconds until it is cut off, and until it has died of itself. */
  dur?: number;
  decay?: number;
  /** 0 a wire picked hard .. 1 a rope thumbed. */
  dark?: number;
  /** Where along it: 0.5 in the middle (hollow), 0.05 by the bridge (thin). */
  at?: number;
  /** How sharp it starts, over its note. */
  bend?: number;
}
/** Plucked thread: a burst of noise going round and round a loop exactly one wave long. */
export function pluck(d: Tape, t: number, f: number, o: Pluck) {
  const dur = o.dur ?? 1.6,
    dark = o.dark ?? 0.5,
    [i0, n] = span(d, t, dur);
  if (n < 8) return;
  const P = d.sr / f,
    S = 0.5,
    N = Math.max(2, Math.floor(P - S - 0.02)),
    c = P - N - S,
    C = (1 - c) / (1 + c),
    rho = 10 ** ((-3 * P) / (d.sr * (o.decay ?? dur * 1.5))),
    y = new Float32Array(n),
    burst = new Float32Array(N);
  let low = 0,
    mean = 0;
  for (let i = 0; i < N; i++) mean += burst[i] = low += (d.rand() * 2 - 1 - low) * (1 - dark * 0.82);
  const pick = Math.max(1, Math.round(N * (o.at ?? 0.18)));
  let last = 0,
    ap = 0,
    top = 0;
  for (let i = 0; i < n; i++) {
    let v = 0;
    if (i < N) v = burst[i] - mean / N - (i >= pick ? burst[i - pick] - mean / N : 0) * 0.9;
    else {
      const s = rho * ((1 - S) * y[i - N] + S * (i > N ? y[i - N - 1] : 0));
      ap = C * s + last - C * ap;
      last = s;
      v = ap;
    }
    y[i] = v;
    top = Math.max(top, Math.abs(v));
  }
  const e = fall(o.gain / (top || 1), 0.0015, n, d.sr);
  if (o.bend) {
    let r = 0;
    for (let i = 0; i < n && r < n - 2; i++) {
      const j = r | 0;
      d.x[i0 + i] += (y[j] + (y[j + 1] - y[j]) * (r - j)) * e(i);
      r += 1 + (o.bend - 1) * Math.exp((-i / d.sr) * 14);
    }
  } else for (let i = 0; i < n; i++) d.x[i0 + i] += y[i] * e(i);
}

export interface Bow {
  dur: number;
  gain: number;
  up?: number;
  down?: number;
  /** How bright at the height of the swell: harmonics let through. */
  bright?: number;
  /** Vibrato, cents. */
  sway?: number;
  /** Rosin and grit. */
  grain?: number;
  /** Pitch at the start and the end against the middle. */
  from?: number;
  to?: number;
  /** Fast short bows: times a second. */
  shake?: number;
  /** Where the box resonates, Hz. */
  body?: [number, number];
}
/** Bowed thread: two strings a hair apart, darker when soft. */
export function bow(d: Tape, t: number, f: number, o: Bow) {
  const [i0, n] = span(d, t, o.dur),
    e = swell(1, o.up ?? o.dur * 0.3, o.down ?? o.dur * 0.35, n, d.sr),
    low = new Biquad(),
    low2 = new Biquad(),
    b1 = new Biquad().set('peak', o.body?.[0] ?? 290, 2.5, d.sr, 5),
    b2 = new Biquad().set('peak', o.body?.[1] ?? 460, 3, d.sr, 4),
    hiss = new Biquad().set('bandpass', Math.min(f * 6, d.sr * 0.4), 0.8, d.sr),
    bright = o.bright ?? 6,
    sway = (o.sway ?? 9) / 1200,
    rate = between(d, 4.4, 5.6),
    from = o.from ?? 1,
    to = o.to ?? 1;
  let p1 = d.rand(),
    p2 = d.rand(),
    p3 = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      s = i / d.sr,
      v = e(i);
    if (i % 32 === 0) {
      const c = Math.min(d.sr * 0.44, f * (1 + bright * v));
      low.set('lowpass', c, 0.6, d.sr);
      low2.set('lowpass', c * 1.3, 0.9, d.sr);
    }
    const glide = u < 0.25 ? from + (1 - from) * Math.sin((u / 0.25) * Math.PI * 0.5) : u > 0.7 ? 1 + (to - 1) * ((u - 0.7) / 0.3) ** 2 : 1,
      inc = (f * glide * (1 + sway * Math.min(1, s / 0.9) * Math.sin(TAU * rate * s) + 0.0006 * Math.sin(TAU * 0.31 * s))) / d.sr;
    p1 += inc;
    if (p1 >= 1) p1 -= 1;
    p2 += inc * 1.0021;
    if (p2 >= 1) p2 -= 1;
    let w = 2 * p1 - 1 - blep(p1, inc) + (2 * p2 - 1 - blep(p2, inc)) * 0.6;
    w += hiss.run(d.rand() * 2 - 1) * (o.grain ?? 0.12) * 4;
    w = b2.run(b1.run(low2.run(low.run(w))));
    if (o.shake) {
      p3 += o.shake / d.sr;
      w *= 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * p3));
    }
    d.x[i0 + i] += w * v * o.gain * 0.4;
  }
}

/* ---------- breath ---------- */

export interface Pipe {
  dur: number;
  gain: number;
  up?: number;
  down?: number;
  /** 0 pure .. 1 mostly wind. */
  breath?: number;
  /** Harmonics after the first. */
  over?: number[];
  /** Pitch at the end over pitch at the start: a valve running out of steam. */
  sag?: number;
  /** The spit at the front of the note. */
  chiff?: number;
  sway?: [number, number];
}
/** Air pushed through a hole of the right size. */
export function pipe(d: Tape, t: number, f: number, o: Pipe) {
  const [i0, n] = span(d, t, o.dur),
    e = swell(o.gain, o.up ?? 0.08, o.down ?? o.dur * 0.4, n, d.sr),
    over = o.over ?? [0.18, 0.1, 0.03],
    breath = o.breath ?? 0.3,
    a = new Biquad(),
    b = new Biquad(),
    sag = o.sag ?? 1;
  let ph = d.rand();
  for (let i = 0; i < n; i++) {
    const u = i / n,
      now = f * (1 + (sag - 1) * u * u);
    if (i % 64 === 0) {
      a.set('bandpass', now, 14, d.sr);
      b.set('bandpass', Math.min(now * 2.02, d.sr * 0.45), 9, d.sr);
    }
    ph += (now * (o.sway ? 1 + o.sway[1] * Math.sin((TAU * o.sway[0] * i) / d.sr) : 1)) / d.sr;
    if (ph >= 1) ph -= 1;
    let w = Math.sin(TAU * ph);
    for (let h = 0; h < over.length; h++) w += over[h] * Math.sin(TAU * ph * (h + 2));
    const z = d.rand() * 2 - 1;
    d.x[i0 + i] += (w * (1 - breath) + (a.run(z) * 5 + b.run(z) * 2.4) * breath) * e(i) * 0.6;
  }
  if (o.chiff) air(d, t, { f0: Math.min(f * 5, 6000), f1: f * 3, q: 1.2, dur: 0.07, gain: o.gain * o.chiff, attack: 0.01 });
}

export interface Voice {
  f: [number, number];
  dur: number;
  gain: number;
  /** Two vowels, each from .. to. */
  v1: [number, number];
  v2: [number, number];
  rough?: number;
  breath?: number;
  up?: number;
  down?: number;
}
/** A throat: buzz through two moving vowels. Everything that lives and talks uses it. */
export function voice(d: Tape, t: number, o: Voice) {
  const [i0, n] = span(d, t, o.dur),
    e = o.up !== undefined ? swell(o.gain, o.up, o.down ?? o.up, n, d.sr) : fall(o.gain, Math.min(0.05, o.dur * 0.2), n, d.sr),
    a = new Biquad(),
    b = new Biquad(),
    rate = between(d, 24, 38),
    k = o.f[1] / o.f[0];
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (i % 32 === 0) {
      a.set('bandpass', o.v1[0] * (o.v1[1] / o.v1[0]) ** u, 7, d.sr);
      b.set('bandpass', o.v2[0] * (o.v2[1] / o.v2[0]) ** u, 5, d.sr);
    }
    const inc = Math.max(1e-6, (o.f[0] * k ** u + (o.rough ? o.f[0] * o.rough * Math.sin((TAU * rate * i) / d.sr) : 0)) / d.sr);
    ph += inc;
    if (ph >= 1) ph -= 1;
    const w = 2 * ph - 1 - blep(ph, inc);
    d.x[i0 + i] += (a.run(w) + b.run(w)) * e(i);
  }
  if (o.breath) air(d, t, { f0: o.v2[0], f1: o.v2[1], q: 2, dur: o.dur, gain: o.gain * o.breath, attack: 0.02 });
}
const vowels = { ah: [700, 1150, 2600], oh: [430, 820, 2500], oo: [320, 700, 2300], mm: [250, 500, 2100], ee: [300, 2100, 2900] } as const;
export type Vowel = keyof typeof vowels;
/** Several people on one note, none of them quite together. */
export function choir(d: Tape, t: number, f: number, o: { dur: number; gain: number; vowel?: Vowel; to?: Vowel; up?: number; down?: number; many?: number; air?: number }) {
  const [i0, n] = span(d, t, o.dur),
    e = swell(o.gain, o.up ?? o.dur * 0.3, o.down ?? o.dur * 0.35, n, d.sr),
    many = o.many ?? 4,
    a = vowels[o.vowel ?? 'ah'],
    b = vowels[o.to ?? o.vowel ?? 'ah'],
    fs = a.map(() => new Biquad()),
    ph = Array.from({ length: many }, () => d.rand()),
    off = ph.map(() => 1 + (d.rand() * 2 - 1) * 0.006),
    rate = ph.map(() => between(d, 4.3, 6.1)),
    mix = [1, 0.5, 0.18],
    size = f > 500 ? 1.18 : 1;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      s = i / d.sr;
    if (i % 64 === 0) for (let v = 0; v < 3; v++) fs[v].set('bandpass', Math.max(f, (a[v] + (b[v] - a[v]) * u) * size), v ? 8 : 4, d.sr);
    let w = 0;
    for (let v = 0; v < many; v++) {
      const inc = (f * off[v] * (1 + 0.006 * Math.min(1, s) * Math.sin(TAU * rate[v] * s + v * 2))) / d.sr;
      ph[v] += inc;
      if (ph[v] >= 1) ph[v] -= 1;
      w += 2 * ph[v] - 1 - blep(ph[v], inc);
    }
    w = w / Math.sqrt(many) + (d.rand() * 2 - 1) * (o.air ?? 0.25);
    let y = 0;
    for (let v = 0; v < 3; v++) y += fs[v].run(w) * mix[v];
    d.x[i0 + i] += y * e(i);
  }
}

/* ---------- things under strain ---------- */

/** Stick and slip: a rope, a hinge, a hull. `rate` is catches a second, from start to end. */
export function creak(d: Tape, t: number, o: { dur: number; rate: [number, number]; f: [number, number, number]; gain: number; up?: number; down?: number; q?: number; loose?: number }) {
  const [i0, n] = span(d, t, o.dur),
    e = swell(o.gain, o.up ?? o.dur * 0.25, o.down ?? o.dur * 0.3, n, d.sr),
    fs = o.f.map((f) => new Biquad().set('bandpass', f, o.q ?? 9, d.sr)),
    loose = o.loose ?? 0.35;
  let next = 0,
    hit = 0;
  for (let i = 0; i < n; i++) {
    if (i >= next) {
      hit = 0.5 + 0.5 * d.rand();
      const r = o.rate[0] * (o.rate[1] / o.rate[0]) ** (i / n);
      next = i + (d.sr / r) * (1 + (d.rand() * 2 - 1) * loose);
    }
    let y = 0;
    for (const f of fs) y += f.run(hit);
    hit *= 0.82;
    d.x[i0 + i] += y * e(i) * 3;
  }
}
/** Thunder, avalanches, water behind a door: low noise that can't decide how loud to be. */
export function rumble(d: Tape, t: number, o: { dur: number; f: number; gain: number; up?: number; down?: number; lumps?: number }) {
  const [i0, n] = span(d, t, o.dur),
    e = swell(o.gain, o.up ?? 0.05, o.down ?? o.dur * 0.7, n, d.sr),
    b = new Biquad().set('lowpass', o.f, 0.7, d.sr),
    c = new Biquad().set('lowpass', o.f * 1.6, 0.7, d.sr),
    every = Math.round(d.sr / (o.lumps ?? 7));
  let k = 0.6,
    want = 1;
  for (let i = 0; i < n; i++) {
    if (i % every === 0) want = 0.2 + d.rand() ** 1.5 * 1.1;
    k += (want - k) * (12 / d.sr);
    d.x[i0 + i] += c.run(b.run(d.rand() * 2 - 1)) * k * e(i) * 4;
  }
}

/* ---------- loops ---------- */

/** One steady partial that ends exactly where it began, L seconds later. `sway` = [times it swells in the loop, depth]. */
export function drone(d: Tape, L: number, f: number, gain: number, sway: [number, number] = [0, 0], bend: [number, number] = [0, 0]) {
  const n = Math.round(L * d.sr),
    w = (TAU * Math.max(1, Math.round(f * L))) / n,
    a = (TAU * sway[0]) / n,
    b = (TAU * bend[0]) / n,
    p0 = d.rand() * TAU,
    p1 = d.rand() * TAU,
    p2 = d.rand() * TAU,
    dip = bend[0] ? (bend[1] * f * L) / bend[0] : 0;
  for (let i = 0; i < n; i++) d.x[i] += gain * (1 - sway[1] * (0.5 + 0.5 * Math.sin(p1 + a * i))) * Math.sin(p0 + w * i + (dip ? dip * Math.sin(p2 + b * i) : 0));
}
/** A bowed or blown note held for ever: harmonics 1..h falling by `slope`, each swelling on its own. */
export function held(d: Tape, L: number, f: number, gain: number, h: number, slope = 1.2, sway = 0.6, odd = false) {
  for (let k = 1; k <= h; k += odd ? 2 : 1) if (f * k < d.sr * 0.42) drone(d, L, f * k, gain / k ** slope, [1 + Math.floor(d.rand() * 4), sway]);
}
/** Wind for ever: noise whose pitch wanders and comes home, faded over its own beginning. */
export function wash(d: Tape, L: number, o: { f: number; q?: number; gain: number; type?: Pass; wander?: number; turns?: [number, number]; gust?: number }) {
  const n = Math.round(L * d.sr),
    fade = Math.round(Math.min(L * 0.25, 1.5) * d.sr),
    b = new Biquad(),
    [t1, t2] = o.turns ?? [2, 3],
    p = d.rand() * TAU,
    q = d.rand() * TAU;
  for (let i = 0; i < n + fade; i++) {
    const u = (i / n) * TAU,
      m = 0.6 * Math.sin(u * t1 + p) + 0.4 * Math.sin(u * t2 + q);
    if (i % 32 === 0) b.set(o.type ?? 'bandpass', o.f * 2 ** ((o.wander ?? 0.5) * m), o.q ?? 0.7, d.sr);
    let y = b.run(d.rand() * 2 - 1) * o.gain * (1 - (o.gust ?? 0.4) * (0.5 - 0.5 * m));
    if (i < fade) y *= Math.sin((Math.PI / 2) * (i / fade));
    else if (i >= n) y *= Math.cos((Math.PI / 2) * ((i - n) / fade));
    d.x[i < n ? i : i - n] += y;
  }
}
/** What rang on past the end of the loop belongs at its beginning. */
export function fold(d: Tape, L: number) {
  const n = Math.round(L * d.sr);
  for (let i = n; i < d.x.length; i++) d.x[(i - n) % n] += d.x[i];
  d.x = d.x.slice(0, n);
}
