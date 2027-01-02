/**
 * Every note, drum and thump in the game, worked out as plain numbers. No Web Audio in here, so it runs in a worker (bank.worker.ts)
 * and playing a note later costs a phone next to nothing. Each instrument is made once every few semitones and shifted to fit.
 */
import { Rng, hash } from '../core/rng';

export const RATE = 32000;
const TAU = Math.PI * 2;
export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

type Wave = Float32Array<ArrayBuffer>;
export interface Clip { ch: Wave[]; /** Seconds. A held note goes round between these. */ loop?: [number, number] }
type Make = (midi: number, rng: Rng) => Clip;
export interface Instrument {
  make: Make;
  /** Semitones between the notes that are really made. 0: `midi` is a take number, not a pitch. */
  step: number;
  /** Fade in and out of a played note, seconds. */
  attack: number; release: number;
}

const buf = (secs: number): Wave => new Float32Array(Math.round(secs * RATE));
const fill = (secs: number, f: (t: number, i: number) => number): Wave => { const b = buf(secs); for (let i = 0; i < b.length; i++) b[i] = f(i / RATE, i); return b; };
/** One-pole coefficient. */
const pole = (f: number): number => 1 - Math.exp((-TAU * f) / RATE);
const tail = (b: Wave, secs = 0.02): Wave => { const n = Math.min(b.length, Math.round(secs * RATE)); for (let i = 0; i < n; i++) b[b.length - 1 - i]! *= i / n; return b; };
const mix = (...l: [Wave, number, number?][]): Wave => { const out = new Float32Array(Math.max(...l.map(([b, , at]) => b.length + Math.round((at ?? 0) * RATE)))); for (const [b, g, at] of l) { const o = Math.round((at ?? 0) * RATE); for (let i = 0; i < b.length; i++) out[o + i]! += b[i]! * g; } return out; };
/** Brings the loudest sample to `to`. */
const level = (c: Wave[], to: number): Wave[] => { let p = 1e-9; for (const b of c) for (let i = 0; i < b.length; i++) p = Math.max(p, Math.abs(b[i]!)); for (const b of c) for (let i = 0; i < b.length; i++) b[i]! *= to / p; return c; };

/** State-variable filter whose cutoff may move. mode 0 low, 1 band, 2 high. */
export function filter(b: Wave, f: number | ((t: number) => number), q = 0.7, mode: 0 | 1 | 2 = 0): Wave {
  const out = new Float32Array(b.length), k = 1 / q; let a = 0, c = 0, g = 0, d = 0;
  for (let i = 0; i < b.length; i++) {
    if (!(i & 15)) { g = Math.tan(Math.PI * Math.min(0.46, (typeof f === 'number' ? f : f(i / RATE)) / RATE)); d = 1 / (1 + g * (g + k)); }
    const h = (b[i]! - (g + k) * a - c) * d, bp = g * h + a; a = g * h + bp; const lp = g * bp + c; c = g * bp + lp;
    out[i] = mode === 0 ? lp : mode === 1 ? bp * k : h;
  }
  return out;
}
const white = (secs: number, rng: Rng): Wave => fill(secs, () => rng.next() * 2 - 1);
/** Falling-level noise: warm, no hiss on top. */
function pink(secs: number, rng: Rng): Wave { let a = 0, b = 0, c = 0; return fill(secs, () => { const w = rng.next() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; return (a + b + c + w * 0.1848) * 0.2; }); }

/** Saw without the edges that alias. `wob` bends the pitch over time (ratio). */
function saw(secs: number, f: number, phase: number, wob?: (t: number) => number): Wave {
  const out = buf(secs); let p = phase, dt = f / RATE;
  for (let i = 0; i < out.length; i++) {
    if (wob && !(i & 31)) dt = (f * wob(i / RATE)) / RATE;
    p += dt; if (p >= 1) p -= 1;
    let v = 2 * p - 1;
    if (p < dt) { const t = p / dt; v -= t + t - t * t - 1; } else if (p > 1 - dt) { const t = (p - 1) / dt; v -= t * t + t + t + 1; }
    out[i] = v;
  }
  return out;
}
/** Several saws a few cents apart. */
const stack = (secs: number, f: number, cents: number[], rng: Rng, wob?: (i: number) => (t: number) => number): Wave => mix(...cents.map((c, i): [Wave, number] => [saw(secs, f * 2 ** (c / 1200), rng.next(), wob?.(i)), 1 / Math.sqrt(cents.length)]));
/** Folds the sound before the loop into its end, so going round makes no click. */
function round(ch: Wave[], a: number, b: number, fade = 0.35): Clip {
  const A = Math.round(a * RATE), B = Math.round(b * RATE), n = Math.min(A, Math.round(fade * RATE));
  return { ch: ch.map((c) => { const o = c.slice(0, B); for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI / 2; o[B - n + i] = c[B - n + i]! * Math.cos(t) + c[A - n + i]! * Math.sin(t); } return o; }), loop: [A / RATE, B / RATE] };
}
const one = (b: Wave, to = 0.8): Clip => ({ ch: level([tail(b)], to) });
const pair = (a: Wave, b: Wave, to = 0.8): Clip => ({ ch: level([tail(a), tail(b)], to) });
const squash = (b: Wave, drive: number): Wave => { const n = 1 / Math.tanh(drive); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i]! * drive) * n; return b; };
/** Ringing parts: [ratio, level, seconds to die]. */
const ring = (secs: number, f: number, parts: [number, number, number][], hit = 0.0015): Wave => fill(secs, (t) => { let v = 0; for (const [r, a, d] of parts) if (f * r < RATE * 0.45) v += a * Math.sin(TAU * f * r * t) * Math.exp(-t / d); return v * Math.min(1, t / hit); });

// ───────────────────────── things with strings, reeds and tines ─────────────────────────

/** Electric piano: a tine rung by a hammer, pushed a little hard into its pickup. */
const ep: Make = (m) => {
  const f = hz(m), long = 2.6 * 2 ** ((60 - m) / 30);
  return one(fill(Math.min(3.6, long * 1.6), (t) => {
    const body = Math.sin(TAU * f * t + (1.25 * Math.exp(-t * 2.8) + 0.3) * Math.sin(TAU * f * t)), tine = Math.sin(TAU * Math.min(f * 14, 9000) * t) * 0.035 * Math.exp(-t * 22) + Math.sin(TAU * f * 4.02 * t) * 0.09 * Math.exp(-t * 9);
    const v = (body * Math.exp(-t / long) * (0.8 + 0.2 * Math.exp(-t * 6)) + tine) * Math.min(1, t / 0.004); return v + 0.2 * v * v - 0.06 * Math.exp((-2 * t) / long) * Math.min(1, t / 0.004);
  }), 0.8);
};
/** A felted upright: strings slightly out with each other, a soft hammer, a bit of wood. */
const piano: Make = (m, rng) => {
  const f = hz(m), B = 0.00012 * 2 ** ((m - 40) / 9), secs = Math.min(4.2, 5 * 2 ** ((55 - m) / 34)), out = buf(secs), top = Math.min(6500, f * 26), T = 5.2 * 2 ** ((52 - m) / 22);
  for (let n = 1; n <= 28; n++) {
    const fn = n * f * Math.sqrt(1 + B * n * n); if (fn > top) break;
    const a = (Math.abs(Math.sin(n * Math.PI * 0.121)) + 0.08) * Math.exp(-n * f / 1150) * (n === 1 ? 0.85 : 1) / Math.sqrt(n);
    for (const [cents, g] of [[-0.55, 0.55], [0.6, 0.45]] as const) {
      // A sine that steps itself round: no Math.sin per sample.
      const w = (TAU * fn * 2 ** ((cents + rng.range(-0.15, 0.15)) / 1200)) / RATE, c = 2 * Math.cos(w); const p0 = rng.range(-0.4, 0.4); let y1 = Math.sin(p0 - w), y2 = Math.sin(p0 - 2 * w);
      const fast = Math.exp(-1 / (RATE * T * 0.16 / (1 + 0.16 * n))), slow = Math.exp(-1 / (RATE * T * 0.9 / (1 + 0.32 * n))); let e1 = a * g * 0.62, e2 = a * g * 0.38;
      for (let i = 0; i < out.length; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; e1 *= fast; e2 *= slow; out[i]! += y * (e1 + e2); }
    }
  }
  const knock = filter(filter(fill(0.09, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 60)), 900), 95, 1.5, 1), rise = Math.round(RATE * 0.0035);
  for (let i = 0; i < rise; i++) out[i]! *= 0.5 - 0.5 * Math.cos((Math.PI * i) / rise);
  return one(mix([level([out], 1)[0]!, 1], [filter(knock, 1400), 0.5]), 0.8);
};
/** Celesta / music box: felt on steel plates. */
const bell: Make = (m) => one(ring(2.6, hz(m), [[1, 1, 0.9], [1.003, 0.35, 0.7], [2.0, 0.1, 0.35], [4.02, 0.2, 0.22], [6.7, 0.05, 0.07]]), 0.7);
/** Vibraphone, motor off (the channel adds the shimmer). */
const vibes: Make = (m) => one(ring(3, hz(m), [[1, 1, 1.4], [3.98, 0.16, 0.35], [9.9, 0.04, 0.06]], 0.003), 0.7);
/** Plucked string (Karplus–Strong), rounded off. `mute` chokes it for the chop. */
const string = (damp: number, keep: number, secs: number, bright: number): Make => (m, rng) => {
  const f = hz(m), N = RATE / f, n = Math.floor(N - 0.5), frac = N - 0.5 - n, line = new Float32Array(n + 1), b = buf(secs); let z = 0; const k = pole(bright);
  for (let i = 0; i <= n; i++) { z += k * ((rng.next() * 2 - 1) - z); line[i] = z; }
  for (let i = 0; i <= n; i++) line[i]! -= line[(i + Math.floor(n * 0.22)) % (n + 1)]! * 0.6;
  let p = 0, y1 = 0; const g = keep ** (1 / f);
  for (let i = 0; i < b.length; i++) { const q = p + 1 > n ? 0 : p + 1, v = line[p]! * (1 - frac) + line[q]! * frac; b[i] = v; const y = (v * (1 - damp) + y1 * damp) * g; y1 = v; line[p] = y; p = q; }
  return one(filter(b, 60, 0.7, 2), 0.8);
};
/** Harp-ish pluck for arpeggios: a saw behind a door that shuts. */
const pluck: Make = (m, rng) => { const f = hz(m); return one(filter(fillEnv(stack(0.9, f, [-7, 6], rng), (t) => Math.exp(-t * 5.5)), (t) => 260 + f * 0.8 + 4200 * Math.exp(-t * 16), 1.1), 0.75); };
const fillEnv = (b: Wave, e: (t: number) => number): Wave => { for (let i = 0; i < b.length; i++) b[i]! *= e(i / RATE); return b; };

/** A held voice: breath, a tremble that arrives late. Somewhere between a flute and someone whistling. */
const flute: Make = (m, rng) => {
  const f = hz(m), secs = 3.6; let p = 0; const air = filter(white(secs, rng), f * 2, 2.5, 1), late = (t: number): number => Math.min(1, Math.max(0, (t - 0.28) / 0.5));
  const b = fill(secs, (t, i) => { p += (f * (1 + 0.0048 * late(t) * Math.sin(TAU * 5.1 * t) - 0.018 * Math.exp(-t * 26))) / RATE; const a = p * TAU, trem = 1 + 0.07 * late(t) * Math.sin(TAU * 5.1 * t + 0.6); return (Math.sin(a) + 0.24 * Math.sin(2 * a + 0.3) + 0.085 * Math.sin(3 * a) + 0.02 * Math.sin(4 * a)) * trem + air[i]! * (0.1 + 0.5 * Math.exp(-t * 18)); });
  return round([level([b], 0.7)[0]!], 1.4, 3.4, 0.3);
};
const ensemble = (secs: number, open: (f: number) => number, cents: number[], vib: number, body: [number, number, number][], low: number): Make => (m, rng) => {
  const f = hz(m), side = (): Wave => {
    const raw = stack(secs, f, cents.map((c) => c + rng.range(-2, 2)), rng, () => { const a = rng.range(4.2, 5.8), ph = rng.next() * TAU, d = rng.range(0.16, 0.34), q = rng.next() * TAU; return (t) => 1 + vib * Math.sin(TAU * a * t + ph) * Math.min(1, t / 0.6) + 0.0011 * Math.sin(TAU * d * t + q); });
    const dark = filter(filter(raw, open(f), 0.6), open(f) * 1.6, 0.6), out = body.length ? mix([dark, 0.75], ...body.map(([bf, q, g]): [Wave, number] => [filter(dark, bf, q, 1), g])) : dark;
    return filter(out, low, 0.7, 2);
  };
  return round(level([side(), side()], 0.7), 1, secs - 0.05, 0.8);
};
const pad = ensemble(4.4, (f) => 700 + f * 1.3, [-11, -5, 0, 6, 12], 0.0006, [], 110);
const strings = ensemble(4.4, (f) => 1900 + f, [-9, -3, 4, 10], 0.0028, [[480, 1.4, 0.4], [1150, 1.8, 0.35]], 150);
/** People going "ooh" a long way off. */
const choir = ensemble(4.4, (f) => 900 + f, [-8, 0, 7], 0.0036, [[340, 4, 1.3], [820, 5, 0.9], [2500, 5, 0.12]], 160);
const lead: Make = (m, rng) => {
  const f = hz(m), side = (): Wave => filter(filter(stack(2.8, f, [-14, -6, 0, 7, 13], rng), (t) => 2600 + f * 1.2 + 1800 * Math.exp(-t * 7), 0.7), 170, 0.7, 2);
  return round(level([side(), side()], 0.7), 0.8, 2.75, 0.4);
};
const brass: Make = (m, rng) => { const f = hz(m), side = (): Wave => filter(stack(1.4, f, [-6, 0, 7], rng, () => (t) => 1 - 0.012 * Math.exp(-t * 28)), (t) => 420 + f * 0.6 + 3000 * (1 - Math.exp(-t * 34)) * Math.exp(-t * 4.5), 0.9); return pair(side(), side(), 0.7); };
/** House organ: a few drawbars and a click of percussion. */
const organ: Make = (m) => { const f = hz(m); return one(fill(0.7, (t) => (Math.sin(TAU * f * t) + 0.55 * Math.sin(TAU * f * 2 * t) + 0.34 * Math.sin(TAU * f * 3 * t) * Math.exp(-t * 9) + 0.22 * Math.sin(TAU * f * 4 * t) + 0.1 * Math.sin(TAU * f * 6 * t) * Math.exp(-t * 14)) * Math.exp(-t * 3.2) * Math.min(1, t / 0.003)), 0.75); };

// ───────────────────────── basses ─────────────────────────

const sub: Make = (m) => { const f = hz(m); return round([squash(fill(2.4, (t) => (0.9 * Math.sin(TAU * f * t) + 0.2 * Math.sin(TAU * f * 2 * t) + 0.07 * Math.sin(TAU * f * 3 * t))), 1.1)].map((b) => level([b], 0.8)[0]!), 1, 2.3, 0.5); };
/** Round finger on a fretless neck: the "mwah" is a resonance opening after the pluck. */
const fretless: Make = (m, rng) => {
  const f = hz(m); let p = 0; const raw = fill(2.6, (t) => { p += (f * (1 + 0.004 * Math.min(1, Math.max(0, (t - 0.25) / 0.4)) * Math.sin(TAU * 5.2 * t))) / RATE; const x = p % 1; let v = 0; for (let n = 1; n < 12; n++) v += (Math.sin(TAU * n * x) / n ** 1.25) * Math.sin(n * 0.55); return v; });
  const mwah = filter(raw, (t) => 320 + f * 1.5 + 620 * (1 - Math.exp(-t * 9)) * Math.exp(-t * 1.4), 2.6), finger = filter(fill(0.04, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 130)), 1300);
  return one(mix([fillEnv(mwah, (t) => Math.min(1, t / 0.012) * (0.35 + 0.65 * Math.exp(-t * 1.1)) * Math.exp(-t * 0.35)), 1], [finger, 0.25]), 0.8);
};
/** Short house bass: a sine with a knock of harmonics. */
const round_: Make = (m) => { const f = hz(m); return one(squash(fill(0.75, (t) => Math.sin(TAU * f * t + (1.7 * Math.exp(-t * 11) + 0.35) * Math.sin(TAU * f * 2 * t) + 0.35 * Math.sin(TAU * f * t)) * Math.exp(-t * 2) * Math.min(1, t / 0.004)), 1.3), 0.8); };
/** Two saws beating against each other in the dark. */
const reese: Make = (m, rng) => { const f = hz(m), raw = stack(4.2, f, [-19, -2, 17], rng); return round([level([squash(mix([filter(filter(raw, 430, 0.8), 900, 0.7), 1], [fill(4.2, (t) => Math.sin(TAU * f * t)), 0.55]), 1.5)], 0.8)[0]!], 1.2, 4.1, 0.8); };
/** Gallop bass for the pass. */
const saws: Make = (m, rng) => { const f = hz(m); return one(squash(mix([filter(stack(0.42, f, [-5, 5], rng), (t) => 170 + f + 2100 * Math.exp(-t * 19), 1.5), 1], [fill(0.42, (t) => Math.sin(TAU * f * t)), 0.6]), 1.2), 0.8); };

// ───────────────────────── drums ─────────────────────────

const kick = (low: number, high: number, drop: number, fall: number, click: number, drive: number): Make => (take, rng) => {
  let p = 0; const b = fill(Math.min(0.6, 5 / fall), (t) => { p += (low * (1 + 0.01 * take) + high * Math.exp(-t * drop) + 500 * Math.exp(-t * 380)) / RATE; return Math.sin(TAU * p) * Math.exp(-t * fall) * Math.min(1, t / 0.0012); });
  return one(squash(mix([b, 1], [level([filter(filter(fill(0.02, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 330)), 3600), 500, 0.7, 2)], 1)[0]!, click], [fill(0.12, (t) => Math.sin(TAU * (178 * t + 0.5 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 30)), 0.42]), drive), 0.9);
};
const snare = (tone: number, ringy: number, noise: number, dark: number, len: number): Make => (take, rng) => {
  const f = tone * (1 + 0.02 * (take % 4)), shell = fill(0.28, (t) => (Math.sin(TAU * (f * t + 1.1 * (1 - Math.exp(-t * 60)))) + 0.6 * Math.sin(TAU * f * 1.68 * t)) * Math.exp(-t * ringy)), wires = filter(filter(fill(len, (t) => (rng.next() * 2 - 1) * (Math.exp((-t * 5.5) / len) * 0.8 + 0.6 * Math.exp(-t * 90))), dark), 900, 0.8, 2);
  return one(squash(mix([level([shell], 1)[0]!, 0.62], [level([wires], 1)[0]!, noise]), 1.3), 0.85);
};
const clap: Make = (_t, rng) => one(filter(filter(fill(0.34, (t) => { let e = 0; for (const [at, k] of [[0, 190], [0.011, 190], [0.023, 190], [0.034, 17]] as const) if (t >= at) e = Math.max(e * 0.4, Math.exp(-(t - at) * k)); return (rng.next() * 2 - 1) * e; }), 1250, 1.1, 1), 5200), 0.8);
const rim: Make = (take, rng) => one(mix([ring(0.12, 1, [[470 + take * 6, 0.7, 0.014], [1660, 1, 0.012], [2480, 0.3, 0.006]], 0.0004), 1], [filter(fill(0.02, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 400)), 3500), 0.3]), 0.7);
/** Metal: six square waves that agree on nothing, with the bottom and the very top taken off. */
const metal = (secs: number, rng: Rng, low: number, top: number, body: number): Wave => { const fs = [205.3, 304.4, 369.6, 522.7, 540, 800].map((f) => f * 1.6 * rng.range(0.98, 1.02)), ph = fs.map(() => rng.next()); const b = fill(secs, (t) => { let v = 0; for (let i = 0; i < 6; i++) v += (fs[i]! * t + ph[i]!) % 1 < 0.5 ? 1 : -1; return v / 6 * body + (rng.next() * 2 - 1) * (1 - body); }); return filter(filter(filter(filter(b, low, 0.5, 2), low * 0.4, 0.5, 2), top, 0.45), top * 1.7, 0.45); };
const hat = (fall: number, secs: number): Make => (_t, rng) => { const k = fall * rng.range(0.9, 1.15); return one(fillEnv(metal(secs, rng, 3300, 7200, 0.12), (t) => Math.exp(-t * k) * Math.min(1, t / 0.0015)), 0.6); };
const ride: Make = (_t, rng) => one(mix([fillEnv(metal(1.1, rng, 3000, 7500, 0.6), (t) => 0.5 * Math.exp(-t * 4) + 0.5 * Math.exp(-t * 40)), 1], [ring(0.5, 1, [[2870, 0.3, 0.07], [4310, 0.2, 0.05]]), 0.22]), 0.55);
const crash: Make = (_t, rng) => { const side = (): Wave => fillEnv(metal(2.6, rng, 2100, 8200, 0.25), (t) => Math.exp(-t * 2.1) * Math.min(1, t / 0.004)); return pair(side(), side(), 0.6); };
const shaker: Make = (_t, rng) => one(filter(filter(fill(0.12, (t) => (rng.next() * 2 - 1) * Math.exp(-(((t - 0.028) / 0.02) ** 2))), 4300, 0.9, 1), 8500), 0.5);
const tamb: Make = (_t, rng) => one(fillEnv(metal(0.2, rng, 5600, 9000, 0.3), (t) => (0.5 + 0.5 * Math.abs(Math.sin(t * 160))) * Math.exp(-t * 24) * Math.min(1, t / 0.004)), 0.5);
const brush: Make = (_t, rng) => one(filter(filter(fill(0.3, (t) => (rng.next() * 2 - 1) * (Math.exp(-(((t - 0.05) / 0.05) ** 2)) + 0.3 * Math.exp(-t * 14))), 2300, 0.6, 1), 5200), 0.5);
/** Tom: `take` picks how low. */
const tom: Make = (take, rng) => { const f = [82, 104, 132, 168][take % 4]!; return one(squash(mix([fill(0.55, (t) => Math.sin(TAU * (f * t + 1.6 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 7.5)), 1], [filter(fill(0.05, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 90)), 1800), 0.35]), 1.2), 0.85); };
/** The break's own kit: a small room, one microphone, and a sampler with not enough bits. */
const crunch = (b: Make, room: number): Make => (t, r) => { const dry = b(t, r).ch[0]!, air = filter(fill(0.24, (s) => (r.next() * 2 - 1) * Math.exp(-s * 22)), 2600), wet = buf(dry.length / RATE + 0.12); for (let k = 0; k < 90; k++) { const at = Math.floor(r.range(0.004, 0.11) * RATE), g = r.range(-1, 1) * Math.exp(-at / RATE * 24); for (let i = 0; i < dry.length && i + at < wet.length; i++) wet[i + at]! += dry[i]! * g; } void air; const m = mix([dry, 1], [filter(wet, 3400), room * 0.16]); for (let i = 0; i < m.length; i++) m[i] = Math.round(m[i]! * 1400) / 1400; return one(filter(squash(m, 1.5), 8200), 0.85); };
/** Noise that climbs into a bar line. */
const riser: Make = (_t, rng) => { const side = (): Wave => fillEnv(filter(white(3, rng), (t) => 350 + 3800 * (t / 3) ** 2, 1.2, 1), (t) => (t / 3) ** 2.2); return pair(side(), side(), 0.5); };

// ───────────────────────── the car, the road, the desk ─────────────────────────

const thumps = (rng: Rng, secs: number, low: number, body: [number, number, number][], dirt: number, top: number): Wave => mix(
  [fill(secs, (t) => Math.sin(TAU * (low * t + 1.3 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 11)), 0.9],
  [ring(secs, 1, body.map(([f, a, d]): [number, number, number] => [f * rng.range(0.94, 1.07), a, d]), 0.0015), 0.5],
  [filter(fill(secs, (t) => (rng.next() * 2 - 1) * (Math.exp(-t * 34) + 0.22 * Math.exp(-t * 9))), top), dirt]);
/** Sheet metal and bumper: low knock, a boxy body you can hear on a phone, things rattling after. */
const hit: Make = (_t, rng) => { const rattle = (): Wave => { const b = buf(0.7); for (let k = 0; k < 9; k++) { const at = Math.floor((0.03 + rng.next() ** 1.6 * 0.5) * RATE), f = rng.range(700, 2300), g = Math.exp(-at / RATE * 5) * rng.range(0.3, 1); for (let i = 0; i + at < b.length && i < 2200; i++) b[at + i]! += Math.sin((TAU * f * i) / RATE) * Math.exp(-i / 420) * g; } return b; }; const core = thumps(rng, 0.7, 74, [[172, 1, 0.09], [263, 0.8, 0.07], [391, 0.6, 0.05], [640, 0.3, 0.03]], 1.1, 1900); return pair(squash(mix([core, 1], [rattle(), 0.14]), 1.6), squash(mix([core, 1], [rattle(), 0.14]), 1.6), 0.9); };
/** Along the barrier: concrete and paint. */
const wall: Make = (_t, rng) => { const core = thumps(rng, 0.6, 62, [[152, 1, 0.1], [231, 0.9, 0.08], [348, 0.5, 0.05]], 1.2, 1300); return one(squash(core, 1.5), 0.9); };
/** Metal folding: `n` small blows, thick at first. */
const crumple = (rng: Rng, secs: number, n: number, low: number, high: number, fade: number): Wave => { const b = buf(secs); for (let k = 0; k < n; k++) { const at = Math.floor((0.004 + rng.next() ** 2.1 * (secs - 0.15)) * RATE), f = low * (high / low) ** rng.next(), g = Math.exp((-at / RATE) * fade) * rng.range(0.25, 1), d = rng.range(140, 800), w = rng.next() * TAU; for (let i = 0; i + at < b.length && i < d * 6; i++) b[at + i]! += (Math.sin((TAU * f * i) / RATE + w) + 0.5 * Math.sin((TAU * f * 1.47 * i) / RATE)) * Math.exp(-i / d) * Math.min(1, i / 24) * g; } return b; };
const rough = (rng: Rng, secs: number, hz: number, q: number): Wave => { const n = filter(white(secs, rng), hz, q, 1), g = filter(white(secs, rng), 19); for (let i = 0; i < n.length; i++) n[i]! *= 0.4 + Math.min(1.3, Math.abs(g[i]!) * 16); return n; };
/** The one that ends the night. Takes: 0 the barrier, 1 something as big as a house, 2 head-on, 3 another car. Made long, because time slows in the middle of it. */
const smash: Make = (take, rng) => {
  const T = [
    // Concrete stops you, then the rail along the top sings.
    { low: 47, body: [[112, 1, 0.17], [171, 0.9, 0.13], [262, 0.55, 0.1], [418, 0.3, 0.06]], top: 1500, more: [] as number[], n: 70, f: [220, 1300], bend: [0.6, 2.4], rail: 0.5, grind: [0.55, 460, 2.4], crack: 0.55 },
    // A lorry hardly notices. Its box does: a big empty drum.
    { low: 33, body: [[61, 1, 0.5], [96, 0.95, 0.38], [147, 0.6, 0.26], [231, 0.6, 0.2], [334, 0.5, 0.16], [479, 0.3, 0.11]], top: 1000, more: [0.13], n: 60, f: [150, 900], bend: [0.7, 1.9], rail: 0, grind: [0.75, 260, 1.5], crack: 0.3 },
    // Two cars' worth of speed, all at once: short, bright, and everything breaks.
    { low: 58, body: [[138, 1, 0.09], [214, 1, 0.08], [345, 0.8, 0.06], [590, 0.5, 0.04]], top: 3000, more: [0.05, 0.11], n: 210, f: [320, 2400], bend: [1.25, 1.7], rail: 0, grind: [0.5, 820, 2.6], crack: 1.5 },
    // Bumpers and boot lids.
    { low: 64, body: [[156, 1, 0.1], [238, 0.9, 0.08], [372, 0.6, 0.055], [610, 0.3, 0.035]], top: 2000, more: [0.085], n: 130, f: [270, 1700], bend: [1.05, 2], rail: 0, grind: [0.4, 580, 2.6], crack: 0.8 },
  ][take % 4]!, secs = 2.6;
  const side = (): Wave => { const one_ = (): Wave => thumps(rng, 1.6, T.low, T.body.map(([f, a, d]): [number, number, number] => [f!, a!, d!]), 1.2, T.top), [gl, gf, gd] = T.grind as [number, number, number];
    const parts: [Wave, number, number?][] = [[one_(), 0.8], [level([crumple(rng, secs, T.n, T.f[0]!, T.f[1]!, T.bend[1]!)], 1)[0]!, T.bend[0]!], [level([fillEnv(rough(rng, secs, gf, 1.4), (t) => Math.min(1, t / 0.05) * Math.exp(-t * gd))], 1)[0]!, gl], [level([filter(filter(fill(0.05, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 110)), 4200), 700, 0.7, 2)], 1)[0]!, T.crack]];
    for (const at of T.more) parts.push([one_(), 0.6, at]);
    if (T.rail) parts.push([ring(secs, 1, [[143, 0.5, 0.2], [229, 0.6, 0.24], [377, 0.5, 0.19], [611, 0.3, 0.15], [902, 0.14, 0.1]], 0.006), T.rail]);
    return squash(mix(...parts), 1.5); };
  const b = [side(), side()].map((w) => fillEnv(w, (t) => Math.min(1, (secs - t) / 0.4))); return pair(b[0]!, b[1]!, 0.9);
};
/** A windscreen, and then all the pieces of it finding the road. */
const glass: Make = (_t, rng) => {
  const side = (): Wave => { const b = buf(2.2); for (let k = 0; k < 95; k++) { const at = Math.floor((0.012 + rng.next() ** 1.7 * 1.8) * RATE), f = rng.range(1500, 4700), g = Math.exp(-at / RATE * 1.9) * rng.next() ** 1.5, d = rng.range(110, 620); for (let i = 0; i + at < b.length && i < d * 6; i++) b[at + i]! += (Math.sin((TAU * f * i) / RATE) + 0.4 * Math.sin((TAU * f * 1.71 * i) / RATE)) * Math.exp(-i / d) * Math.min(1, i / 10) * g; } return filter(mix([level([b], 1)[0]!, 0.8], [level([filter(filter(fill(0.25, (t) => (rng.next() * 2 - 1) * (Math.exp(-t * 55) + 0.25 * Math.exp(-t * 16))), 3100, 0.7, 1), 5200)], 1)[0]!, 0.6]), 5600); };
  return pair(side(), side(), 0.6);
};
/** Hot metal shrinking: one tick of it. */
const tink: Make = (take, rng) => { const f = [1180, 1490, 1760, 2090, 1340, 1940][take % 6]! * rng.range(0.98, 1.02); return one(mix([ring(0.3, 1, [[f, 1, 0.03], [f * 1.53, 0.5, 0.02], [f * 2.32, 0.18, 0.01], [f * 0.41, 0.35, 0.016]], 0.0007), 1], [filter(fill(0.02, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 420)), 2200), 0.35]), 0.6); };
/** Somebody going home, heard from the edge of the road. Odd takes come from the right. */
const passby: Make = (take, rng) => {
  const secs = 5.6, mid = 2.5, near = rng.range(0.34, 0.5), hum = rng.range(74, 98); const side = (late: number): Wave => { const u = (t: number): number => (t - mid - late) / near, air = filter(pink(secs, rng), (t) => 420 + 900 / (1 + u(t) ** 2) - 130 * Math.tanh(u(t)), 0.6, 1), hiss = filter(white(secs, rng), (t) => 1500 + 700 / (1 + u(t) ** 2), 0.7, 1); let p = 0;
    return fill(secs, (t, i) => { const near_ = 1 / (1 + u(t) ** 2), e = near_ ** 0.8 * Math.min(1, t / 0.7) * Math.min(1, (secs - t) / 1.2); p += (hum * (1 - 0.09 * Math.tanh(u(t)))) / RATE; return e * (air[i]! * 2.4 + hiss[i]! * 0.5 * near_ + 0.1 * (Math.sin(TAU * p) + 0.6 * Math.sin(TAU * 2 * p) + 0.3 * Math.sin(TAU * 3 * p))); }); };
  const a = side(-0.17), b = side(0.17); return take % 2 ? pair(b, a, 0.6) : pair(a, b, 0.6);
};
/** A heavy door, from the far side of it. */
const thud: Make = (_t, rng) => one(filter(thumps(rng, 0.5, 54, [[104, 1, 0.09], [167, 0.6, 0.06], [262, 0.25, 0.03]], 0.6, 480), 700), 0.8);
/** The mystery box. A cord's knot flicking over a wooden peg. */
const peg: Make = (take, rng) => { const f = [880, 960, 820, 1010][take % 4]! * rng.range(0.98, 1.02); return one(mix([ring(0.1, 1, [[f, 1, 0.014], [f * 1.62, 0.45, 0.009], [f * 2.7, 0.2, 0.005], [f * 0.44, 0.5, 0.018]], 0.0005), 1], [filter(fill(0.02, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 380)), 2600), 0.3]), 0.7); };
/** Hardwood clappers, struck once: what a theatre goes quiet for. */
const clappers: Make = (_t, rng) => { const f = 1130 * rng.range(0.99, 1.01), dry = mix([ring(0.5, 1, [[f, 1, 0.05], [f * 1.34, 0.6, 0.04], [f * 2.1, 0.4, 0.024], [f * 0.5, 0.35, 0.05]], 0.0004), 1], [filter(fill(0.03, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 260)), 3200), 0.5]); return one(mix([dry, 1], [filter(dry, 1900), 0.28, 0.052], [filter(dry, 1300), 0.16, 0.097], [filter(dry, 900), 0.1, 0.151]), 0.85); };
/** A big drum in a wooden hall. Takes: 0 the middle of the skin, 1 softer and lower. */
const taiko: Make = (take, rng) => { const f = take % 2 ? 54 : 61, fall = take % 2 ? 3.6 : 3; return one(squash(mix([fill(1.5, (t) => (Math.sin(TAU * (f * t + 2.1 * (1 - Math.exp(-t * 22)))) + 0.34 * Math.sin(TAU * f * 1.59 * t) * Math.exp(-t * 5) + 0.2 * Math.sin(TAU * f * 2.3 * t) * Math.exp(-t * 9)) * Math.exp(-t * fall) * Math.min(1, t / 0.002)), 1], [filter(fill(0.09, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 60)), take % 2 ? 700 : 1500), take % 2 ? 0.4 : 0.9], [ring(0.3, 1, [[172, 0.5, 0.05], [263, 0.3, 0.035]]), 0.7]), take % 2 ? 1.1 : 1.7), 0.9); };
/** Rope taking a weight: fibres letting go of each other, faster as it tightens. */
const creak: Make = (_t, rng) => { const b = buf(0.55); let at = 0.01; while (at < 0.5) { const o = Math.floor(at * RATE), f = rng.range(420, 980), g = rng.range(0.4, 1) * Math.sin((at / 0.52) * Math.PI), d = rng.range(60, 170); for (let i = 0; i + o < b.length && i < d * 6; i++) b[o + i]! += Math.sin((TAU * f * i) / RATE) * Math.exp(-i / d) * g; at += 0.03 * (1 - at) * rng.range(0.5, 1.3); } return one(filter(b, 2400), 0.6); };
/** A steel shutter. Takes: 0 comes down and meets the ground, 1 goes up as if somebody had let go of a spring. */
const shutter: Make = (take, rng) => {
  const up = take % 2 === 1, roll = up ? 0.42 : 0.26, secs = up ? 0.9 : 1.1, side = (): Wave => {
    const b = buf(secs); let at = 0.002; while (at < roll) { const o = Math.floor(at * RATE), q = at / roll, g = (up ? 1 - 0.6 * q : 0.35 + 0.65 * q) * rng.range(0.5, 1); for (const [f, a, d] of [[310, 1, 240], [742, 0.7, 150], [1630, 0.35, 90]] as const) { const w = f * rng.range(0.9, 1.1); for (let i = 0; i + o < b.length && i < d * 5; i++) b[o + i]! += Math.sin((TAU * w * i) / RATE) * Math.exp(-i / d) * a * g; } at += up ? 0.021 - 0.01 * q : 0.024 - 0.011 * q; }
    return mix([level([b], 1)[0]!, up ? 0.9 : 0.5], [thumps(rng, 0.8, 58, [[118, 1, 0.16], [187, 0.8, 0.12], [296, 0.6, 0.09], [528, 0.35, 0.06]], 1.1, 1900), up ? 0.35 : 1, up ? roll : roll]);
  }; return pair(filter(squash(side(), 1.3), 5200), filter(squash(side(), 1.3), 5200), 0.85);
};
const scrape: Make = (_t, rng) => { const side = (): Wave => { const n = white(2.4, rng), g = filter(white(2.4, rng), 26); const rough = mix([filter(n, 620, 2.2, 1), 1], [filter(n, 1430, 4, 1), 0.7], [filter(n, 260, 1.5, 1), 0.9]); for (let i = 0; i < rough.length; i++) rough[i]! *= 0.45 + Math.min(1.2, Math.abs(g[i]!) * 14); return rough; }; return round(level([side(), side()], 0.7), 0.5, 2.35, 0.3); };
/** Past the mirror: a breath of air. Higher takes are used further along a chain. */
const swish: Make = (_t, rng) => one(filter(filter(fill(0.42, (t) => (rng.next() * 2 - 1) * Math.exp(-(((t - 0.13) / (t < 0.13 ? 0.045 : 0.085)) ** 2))), (t) => 700 + 1500 * Math.exp(-(((t - 0.13) / 0.09) ** 2)), 1.7, 1), 4800), 0.7);
/** Ta-dum: a joint in the deck, felt through the seat. */
const joint: Make = (_t, rng) => one(mix([ring(0.16, 1, [[88 * rng.range(0.94, 1.06), 1, 0.03], [178, 0.6, 0.022], [330, 0.25, 0.012]], 0.0015), 1], [filter(fill(0.05, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 120)), 1100), 0.6]), 0.8);
const boom: Make = (_t, rng) => one(squash(mix([fill(1.1, (t) => Math.sin(TAU * (44 * t + 1.4 * (1 - Math.exp(-t * 9)))) * Math.exp(-t * 4.2) * Math.min(1, t / 0.006)), 1], [filter(fill(1.1, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 5) * Math.min(1, t / 0.02)), 380), 1.1], [level([filter(fill(0.6, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 8) * Math.min(1, t / 0.008)), 230, 0.9, 1)], 1)[0]!, 1.2]), 1.2), 0.85);
const blow: Make = (_t, rng) => one(filter(fill(1.2, (t) => (rng.next() * 2 - 1) * Math.min(1, t / 0.09) * Math.exp(-t * 3.3)), (t) => 380 + 1500 * Math.exp(-t * 2.4), 0.9, 1), 0.7);
const steam: Make = (_t, rng) => one(filter(filter(fill(1.8, (t) => (rng.next() * 2 - 1) * Math.min(1, t / 0.03) * (0.4 * Math.exp(-t * 1.6) + 0.6 * Math.exp(-t * 7))), 2600, 0.7, 1), 5500), 0.6);
/** The speed warning of the time, two struck bars: kin, kon. Pitched to the tune that's playing. */
const chime: Make = (m) => one(ring(1.5, hz(m), [[1, 1, 0.42], [2.756, 0.12, 0.1], [5.404, 0.03, 0.03], [1.004, 0.35, 0.36]], 0.002), 0.6);
const alarm: Make = (m) => one(fill(0.22, (t) => { const f = hz(m); return (Math.sin(TAU * f * t) + 0.18 * Math.sin(TAU * f * 3 * t)) * Math.min(1, t / 0.006) * Math.min(1, Math.max(0, (0.2 - t) / 0.03)); }), 0.5);
/** A horn is two notes that don't quite get on. */
const horn = (a: number, b: number, dark: number, secs = 1): Make => (_t, rng) => { const x = rng.range(0.985, 1.015); return one(fillEnv(filter(mix([saw(secs, a * x, 0.1), 1], [saw(secs, b * x, 0.6), 0.9]), dark, 0.9), (t) => Math.min(1, t / 0.015) * Math.min(1, Math.max(0, (secs - 0.04 - t) / 0.05))), 0.7); };

// Paper, pen, stamp, tape: the desk the menus are drawn on.
const paperish = (rng: Rng, secs: number, f0: number, f1: number, grains: number): Wave => { const b = buf(secs); for (let k = 0; k < grains; k++) { const u = rng.next(), at = Math.floor(u * (secs - 0.02) * RATE), n = Math.floor(rng.range(0.002, 0.009) * RATE), g = rng.range(0.2, 1) * Math.sin(Math.PI * u) ** 0.8; for (let i = 0; i < n && at + i < b.length; i++) b[at + i]! += (rng.next() * 2 - 1) * g * Math.sin((Math.PI * i) / n); } return filter(filter(b, (t) => f0 + (f1 - f0) * (t / secs), 1, 1), 5500); };
const pen: Make = (_t, rng) => one(mix([paperish(rng, 0.07, 2600, 3400, 26), 1], [ring(0.05, 1, [[620, 0.4, 0.006]], 0.0006), 0.4]), 0.45);
const stamp: Make = (_t, rng) => one(squash(mix([thumps(rng, 0.3, 96, [[205, 1, 0.045], [318, 0.6, 0.03]], 0.8, 1500), 1], [paperish(rng, 0.12, 1700, 1100, 40), 0.5, 0.11]), 1.2), 0.75);
const slidePaper: Make = (_t, rng) => one(paperish(rng, 0.2, 2900, 1300, 120), 0.5);
const page: Make = (_t, rng) => one(mix([paperish(rng, 0.42, 1100, 3400, 300), 1], [thumps(rng, 0.12, 120, [[240, 0.5, 0.02]], 0.7, 900), 0.28, 0.36]), 0.6);
const clunk = (rng: Rng, f: number): Wave => mix([ring(0.16, 1, [[f, 1, 0.02], [f * 2.32, 0.7, 0.012], [f * 4.9, 0.35, 0.007]], 0.0005), 0.8], [filter(fill(0.05, (t) => (rng.next() * 2 - 1) * Math.exp(-t * 160)), 2600), 0.8]);
/** Cassette in, door shut, heads down. */
const cassette: Make = (_t, rng) => one(mix([clunk(rng, 240), 0.55], [clunk(rng, 330), 0.4, 0.09], [clunk(rng, 165), 1, 0.23], [ring(0.3, 1, [[98, 0.6, 0.06]], 0.002), 0.7, 0.23]), 0.75);
const deny: Make = (_t, rng) => one(mix([thumps(rng, 0.14, 130, [[262, 1, 0.03]], 0.3, 900), 1], [thumps(rng, 0.16, 110, [[220, 1, 0.035]], 0.3, 800), 0.9, 0.11]), 0.6);

// Loops that lie under everything.
const wash = (secs: number, side: (rng: Rng) => Wave, to: number): Make => (_t, rng) => round(level([side(rng), side(rng)], to), 1, secs, 0.9);
const roar = wash(5, (r) => pink(5.05, r), 0.8);
const hissy = wash(4, (r) => white(4.05, r), 0.6);
/** Rain on the roof: drops big enough to hear one by one over a fine hiss. */
const rain = wash(6, (r) => { const b = filter(filter(white(6.05, r), 2200, 0.5, 1), 5200); for (let i = 0; i < b.length; i++) b[i]! *= 0.35; for (let k = 0; k < 520; k++) { const at = Math.floor(r.next() * (b.length - 700)), f = r.range(380, 1500), g = r.next() ** 3 * 0.9; for (let i = 0; i < 640; i++) b[at + i]! += Math.sin((TAU * f * i) / RATE) * Math.exp(-i / 90) * g; } return b; }, 0.7);
const waves = wash(17, (r) => { const n = pink(17.05, r), p = r.range(0, 2); return filter(fillEnv(n, (t) => 0.16 + 0.84 * Math.max(0, Math.sin((TAU * (t + p)) / 8.5)) ** 3), (t) => 500 + 1500 * Math.max(0, Math.sin((TAU * (t + p - 0.7)) / 8.5)) ** 2, 0.6); }, 0.7);
/** Bell crickets by the road, tree frogs in the paddies below. */
const night = wash(11, (r) => {
  const b = buf(11.05), put = (at: number, f: number, secs: number, g: number, trill: number): void => { const o = Math.floor(at * RATE), n = Math.floor(secs * RATE); for (let i = 0; i < n && o + i < b.length; i++) { const t = i / RATE; b[o + i]! += Math.sin(TAU * f * t) * g * Math.sin((Math.PI * i) / n) * (0.5 + 0.5 * Math.sin(TAU * trill * t)) ** 2; } };
  for (let v = 0; v < 3; v++) { const f = r.range(3300, 4100), g = r.range(0.12, 0.3); for (let t = r.next(); t < 10; t += r.range(1.1, 2.4)) put(t, f, 0.8, g, 27); }
  for (let v = 0; v < 5; v++) { const f = r.range(900, 1900), g = r.range(0.1, 0.32), gap = r.range(0.26, 0.5); for (let t = r.next(); t < 10.6; t += gap * r.range(0.9, 1.1)) if (Math.sin(t * 0.9 + v * 1.7) > -0.35) put(t, f * r.range(0.985, 1.015), 0.13, g, 62); }
  return b;
}, 0.6);
/** Before the sun: small birds, one at a time, then several. */
const birds = wash(13, (r) => { const b = buf(13.05); for (let v = 0; v < 4; v++) { const base = r.range(2300, 3700), g = r.range(0.15, 0.5); for (let t = r.range(0, 3); t < 12; t += r.range(1.6, 3.4)) { const notes = r.int(2, 5), up = r.sign(); for (let k = 0; k < notes; k++) { const o = Math.floor((t + k * 0.13) * RATE), f = base * (1 + up * k * 0.07), n = Math.floor(r.range(0.05, 0.1) * RATE); let p = 0; for (let i = 0; i < n && o + i < b.length; i++) { p += (f * (1 + 0.12 * Math.sin((Math.PI * i) / n) * up)) / RATE; b[o + i]! += Math.sin(TAU * p) * Math.sin((Math.PI * i) / n) ** 2 * g; } } } } return b; }, 0.6);
/** Vending machines and a transformer. */
const hum = wash(4, (r) => { const n = filter(pink(4.05, r), 240); return fill(4.05, (t, i) => 0.5 * Math.sin(TAU * 100 * t) + 0.25 * Math.sin(TAU * 200 * t + 1) + 0.1 * Math.sin(TAU * 300 * t) + n[i]! * 0.9); }, 0.6);
const tape = wash(4, (r) => filter(filter(white(4.05, r), 3200, 0.5, 1), 6000), 0.5);
/** A carriage length of night train: two bogies, four axles, over and over, under a long rush. */
const train = wash(9, (r) => { const b = filter(pink(9.05, r), 520); const L = 9; for (let c = 0; c < 12; c++) for (const a of [0, 0.062, 0.42, 0.482]) { const o = Math.floor(((c * 0.75 + a) % L) * RATE); for (let i = 0; i < 2600 && o + i < b.length; i++) b[o + i]! += (Math.sin((TAU * 104 * i) / RATE) + 0.6 * Math.sin((TAU * 262 * i) / RATE) + 0.3 * (r.next() * 2 - 1)) * Math.exp(-i / 520) * 0.9; } return b; }, 0.7);
/** Rubber letting go: a note with a rough edge, not a whistle. */
const squeal = wash(2, (r) => { let p = 0, w = 0, w2 = 0; const n = filter(white(2.05, r), 1300, 1.3, 1); return fill(2.05, (_t, i) => { w += 0.012 * ((r.next() * 2 - 1) - w); w2 += 0.0006 * ((r.next() * 2 - 1) - w2); p += (640 * (1 + w * 0.55 + w2 * 1.4)) / RATE; const a = TAU * p; return (Math.sin(a) + 0.42 * Math.sin(2 * a) + 0.2 * Math.sin(3 * a) + 0.07 * Math.sin(4 * a)) * (0.75 + w * 6) + n[i]! * 1.1; }); }, 0.6);
/** Patrol car: a slow climb and fall. */
const siren = wash(8, () => { let p = 0; return filter(fill(8.05, (t) => { const u = (t % 8) / 8, k = u < 0.5 ? 1 - Math.exp(-u * 9) : Math.exp(-(u - 0.5) * 7) * (1 - Math.exp(-4.5)); p += (430 + 440 * k) / RATE; const a = TAU * p; return Math.sin(a) + 0.4 * Math.sin(3 * a) + 0.12 * Math.sin(5 * a); }), 1900); }, 0.5);

const note = (make: Make, step: number, attack: number, release: number): Instrument => ({ make, step, attack, release });
const shot = (make: Make): Instrument => ({ make, step: 0, attack: 0, release: 0.05 });
const LIST = {
  ep: note(ep, 4, 0, 0.09), piano: note(piano, 3, 0, 0.16), bell: note(bell, 6, 0, 0.4), vibes: note(vibes, 5, 0, 0.35), guitar: note(string(0.42, 0.012, 1.8, 3600), 4, 0, 0.07), chop: note(string(0.5, 1e-9, 0.22, 3000), 4, 0, 0.02), pluck: note(pluck, 5, 0, 0.08),
  flute: note(flute, 4, 0.045, 0.12), pad: note(pad, 5, 0.5, 0.6), strings: note(strings, 5, 0.28, 0.35), choir: note(choir, 5, 0.4, 0.5), lead: note(lead, 4, 0.006, 0.09), brass: note(brass, 5, 0.008, 0.07), organ: note(organ, 5, 0, 0.03),
  sub: note(sub, 5, 0.012, 0.05), fretless: note(fretless, 3, 0, 0.05), round: note(round_, 4, 0, 0.03), reese: note(reese, 4, 0.03, 0.08), saws: note(saws, 4, 0, 0.02),
  kick: shot(kick(49, 95, 30, 9, 0.16, 1.5)), kickhard: shot(kick(51, 150, 34, 11, 0.42, 2)), kickdry: shot(kick(56, 90, 36, 16, 0.34, 1.4)), kickbreak: shot(crunch(kick(62, 110, 38, 15, 0.45, 1.6), 0.9)),
  snare: shot(snare(188, 17, 1.15, 6500, 0.2)), snarebreak: shot(crunch(snare(214, 20, 1.2, 7000, 0.17), 1.3)), ghost: shot(crunch(snare(232, 40, 0.55, 4200, 0.07), 1)), clap: shot(clap), rim: shot(rim),
  hat: shot(hat(62, 0.09)), open: shot(hat(11, 0.36)), ride: shot(ride), crash: shot(crash), shaker: shot(shaker), tamb: shot(tamb), brush: shot(brush), tom: shot(tom), riser: shot(riser),
  smash: shot(smash), glass: shot(glass), tink: shot(tink), passby: shot(passby), thud: shot(thud), hit: shot(hit), wall: shot(wall), scrape: shot(scrape), swish: shot(swish), joint: shot(joint), boom: shot(boom), blow: shot(blow), steam: shot(steam), chime: note(chime, 5, 0, 0.3), alarm: note(alarm, 5, 0, 0.02),
  horn: shot(horn(415, 523, 2400)), hornkei: shot(horn(494, 587, 2800, 0.6)), horntruck: shot(horn(277, 349, 1700, 1.3)),
  peg: shot(peg), clappers: shot(clappers), taiko: shot(taiko), creak: shot(creak), shutter: shot(shutter),
  pen: shot(pen), stamp: shot(stamp), slide: shot(slidePaper), page: shot(page), cassette: shot(cassette), deny: shot(deny),
  roar: shot(roar), hiss: shot(hissy), rain: shot(rain), waves: shot(waves), night: shot(night), birds: shot(birds), hum: shot(hum), tape: shot(tape), train: shot(train), squeal: shot(squeal), siren: shot(siren),
} satisfies Record<string, Instrument>;
export type InstrumentId = keyof typeof LIST;
export const INSTRUMENTS: Record<InstrumentId, Instrument> = LIST;

/** The note that's really made for a wanted one. */
export const rootOf = (id: InstrumentId, midi: number): number => { const s = INSTRUMENTS[id].step; return s ? Math.round(midi / s) * s : midi; };
export const render = (id: InstrumentId, root: number): Clip => INSTRUMENTS[id].make(root, new Rng(hash(id, root * 7919 + 1)));
