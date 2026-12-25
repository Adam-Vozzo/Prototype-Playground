/** Everything with a pitch, and the air it hangs in. Chords are printed as seamless loops, so a note can last for ever. */
import { blep, filt, hz, norm, RING, Tape, TAU, type Wave } from './dsp';
import { makeRng } from '../core/rng';

/** Pads need nothing above 5 kHz, so they're kept at a third of the rate. */
export const PAD_SR = 16000;
const LOOP = 3; // seconds

/** Nearest pitch that fits the loop a whole number of times: under 3 cents out, and no seam. */
const fit = (f: number): number => Math.max(1, Math.round(f * LOOP)) / LOOP;

/** Adds one endless saw to a loop. */
function saw(x: Wave, sr: number, f: number, a: number, phase: number, wow: number): void {
  const d = f / sr;
  let p = phase;
  for (let i = 0; i < x.length; i++) {
    // the wow turns whole circles per loop, so it comes back to where it started
    const k = p + wow * Math.sin((TAU * 2 * i) / x.length);
    const q = k - Math.floor(k);
    x[i] += (2 * q - 1 - blep(q, d)) * a;
    p += d;
    if (p >= 1) p -= 1;
  }
}
/** Filters a loop as if it had been going round already. */
function around(x: Wave, fn: (y: Wave) => void): Wave {
  const y = new Float32Array(x.length * 2);
  y.set(x);
  y.set(x, x.length);
  fn(y);
  return y.slice(x.length);
}

/** Two channels of slow detuned saws. */
export function printPad(notes: readonly number[], seed: number): Wave[] {
  const r = makeRng(seed);
  return [0, 1].map((ch) => {
    const x = new Float32Array(PAD_SR * LOOP);
    for (const m of notes) for (const c of [-7, 0, 7]) saw(x, PAD_SR, fit(hz(m) * 2 ** ((c + (ch ? 2.5 : -2.5)) / 1200)), 0.08, r(), 0.06 + r() * 0.08);
    return norm(around(x, (y) => {
      filt(y, PAD_SR, 'lp', 2600, 0.6);
      filt(y, PAD_SR, 'hp', 170);
    }), 0.9);
  });
}
/** A crowd humming in a stairwell. Vowel 0 = "oo", 1 = "ah". No words, ever. */
export function printChoir(notes: readonly number[], vowel: 0 | 1, seed: number): Wave[] {
  const r = makeRng(seed);
  const FORM = vowel ? [[720, 5.5, 1], [1180, 9, 0.6], [2600, 12, 0.3], [3300, 14, 0.12]] : [[330, 4, 1], [720, 8, 0.35], [2480, 14, 0.1]];
  return [0, 1].map(() => {
    const x = new Float32Array(PAD_SR * LOOP);
    for (const m of notes) for (let v = 0; v < 3; v++) {
      const f = fit(hz(m) * 2 ** (((v - 1) * 9 + r() * 6 - 3) / 1200));
      const turns = 18 + Math.floor(r() * 5); // vibrato: 4.5 to 5.5 a second
      const depth = (0.004 * f * LOOP) / (TAU * turns);
      const d = f / PAD_SR;
      const a = 0.1, ph = r() * TAU;
      let p = r();
      for (let i = 0; i < x.length; i++) {
        const k = p + depth * Math.sin(ph + (TAU * turns * i) / x.length);
        const q = k - Math.floor(k);
        x[i] += (2 * q - 1 - blep(q, d)) * a;
        p += d;
        if (p >= 1) p -= 1;
      }
    }
    for (let i = 0; i < x.length; i++) x[i] += (r() * 2 - 1) * 0.05;
    const dry = filt(x, PAD_SR, 'lp', 5000);
    return norm(around(dry, (y) => {
      const sum = new Float32Array(y.length);
      for (const [f, q, a] of FORM) {
        const z = y.slice();
        filt(z, PAD_SR, 'bp', f, q);
        for (let i = 0; i < z.length; i++) sum[i] += z[i] * a;
      }
      filt(sum, PAD_SR, 'hp', 150);
      y.set(sum);
    }), 0.9);
  });
}
/** A chord struck once: short, buzzy, closing. */
export function printStab(notes: readonly number[], sr: number, seed: number): Wave {
  const t = new Tape(sr, 0.8, seed);
  for (const m of notes) for (const c of [-9, 9]) t.tone(0, { f: hz(m) * 2 ** (c / 1200), shape: 'saw', tau: 0.16, attack: 0.002, a: 0.2 });
  for (const m of notes.slice(0, 2)) t.tone(0, { f: hz(m - 12), shape: 'sq', tau: 0.1, attack: 0.002, a: 0.1 });
  // a filter that shuts: crossfade from bright to dull
  const dull = t.x.slice();
  filt(dull, sr, 'lp', 700, 1.4);
  filt(t.x, sr, 'lp', 4200, 1.1);
  for (let i = 0; i < t.x.length; i++) {
    const k = Math.exp(-i / sr / 0.06);
    t.x[i] = t.x[i] * k + dull[i] * (1 - k);
  }
  return t.filt('hp', 180).drive(1.8).room(0.4, 0.09).done(0.95, 0.08);
}

/** Two teeth are printed, A4 and A5, and every other note is one of those bent. */
/** The music box in the lift: a worn comb, one tooth slightly flat. */
export function printBell(sr: number, note: number): Wave {
  const t = new Tape(sr, 2.6, 77);
  const f = hz(note);
  t.ring(0, f, RING.tine, 1, 1, 0).ring(0, f * 1.0035, [[1, 0.35, 0.7], [2, 0.12, 0.4]], 1, 1, 0);
  t.noise(0, { f: 3200, q: 1, tau: 0.004, a: 0.35 }).tone(0, { f: 420, to: 260, tau: 0.02, a: 0.12 });
  return t.filt('lp', 7000).done(0.95, 0.2);
}
export const PIPE_NOTE = 52; // E3
/** The same tune on the central heating. */
export function printPipe(sr: number): Wave {
  const t = new Tape(sr, 1.8, 78);
  const f = hz(PIPE_NOTE);
  t.tone(0, { f, tau: 0.5, a: 0.9, attack: 0.003 }).tone(0, { f: f * 2.004, tau: 0.4, a: 0.6 }).tone(0, { f: f * 3.01, tau: 0.25, a: 0.4 }).tone(0, { f: f * 5.43, tau: 0.12, a: 0.25 }).tone(0, { f: f * 8.9, tau: 0.05, a: 0.14 });
  t.noise(0, { f: 900, q: 2, tau: 0.02, a: 1.1 }).noise(0, { f: 3000, q: 0.8, tau: 0.004, a: 0.8 });
  return t.drive(1.9).room(0.5, 0.16).done(0.95, 0.2);
}
export const LEAD_NOTE = 57; // A3
/** Something large, calling down the shaft. Boss themes. */
export function printLead(sr: number): Wave {
  const t = new Tape(sr, 1.7, 79);
  const f = hz(LEAD_NOTE);
  for (const [k, a] of [[1, 0.5], [1.006, 0.5], [0.5, 0.35], [2.003, 0.16]]) t.tone(0, { f: f * k * 0.965, to: f * k, glide: 0.035, shape: 'saw', a, attack: 0.012, hold: 0.55, tau: 0.22, vib: 0.0035, vibHz: 5.2 });
  t.filt('lp', 2600, 0.9).filt('pk', 850, 1.6, 7).filt('hp', 160).drive(3).filt('lp', 4200);
  return t.room(0.5, 0.2).done(0.95, 0.15);
}
export const BOOM_NOTE = 30; // F#1
/** Long bass drum with a note in it. */
export function printBoom(sr: number): Wave {
  const t = new Tape(sr, 1.6, 80);
  const f = hz(BOOM_NOTE);
  t.tone(0, { f: f * 3, to: f, glide: 0.025, tau: 0.4, attack: 0.002 }).noise(0, { f: 1800, q: 0.7, tau: 0.004, a: 0.6 });
  t.drive(4, 0.3).filt('hp', 28).filt('lp', 3200);
  return t.done(0.95, 0.1);
}
/** Air rushing in for one bar and stopping dead. */
export function printSwell(sr: number): Wave {
  const s = 1.4;
  const t = new Tape(sr, s, 81);
  t.noise(0, { f: 500, to: 5200, glide: 0.9, q: 0.9, tau: 9, hold: s });
  for (let i = 0; i < t.x.length; i++) t.x[i] *= (i / t.x.length) ** 2.4;
  norm(t.x, 0.95);
  const n = Math.round(0.004 * sr);
  for (let i = 0; i < n; i++) t.x[t.x.length - 1 - i] *= i / n;
  return t.x;
}
/** Dust in the groove. Seven and a bit seconds, so it never lines up with the bars. */
export function printCrackle(sr: number): Wave {
  const t = new Tape(sr, 7.3, 82);
  const { x, r } = t;
  for (let i = 0; i < x.length; i++) x[i] = (r() * 2 - 1) * 0.022;
  filt(x, sr, 'lp', 5200);
  for (let n = 0; n < 46; n++) {
    const big = r() < 0.12;
    t.noise(r() * 7.2, { f: 900 + r() * 3600, q: 1.2, tau: big ? 0.0016 : 0.0006, a: (big ? 1 : 0.25 + r() * 0.35) * 1.3 });
  }
  x[0] = x[x.length - 1] = 0;
  return norm(x, 0.8);
}
/** A concrete stairwell with somebody's washing in it. */
export function printStairwell(sr: number): Wave[] {
  const s = 1.15;
  return [1, 2].map((seed) => {
    const t = new Tape(sr, s, 900 + seed);
    const { x, r } = t;
    let lp = 0;
    for (let i = 0; i < x.length; i++) {
      const k = i / sr;
      // highs die sooner than lows
      const c = 0.55 * Math.exp(-k * 2.4) + 0.06;
      lp += (r() * 2 - 1 - lp) * c;
      x[i] = lp * Math.exp(-k / 0.24) * Math.min(1, k / 0.006) * (1 - k / s);
    }
    for (let n = 0; n < 9; n++) x[Math.floor((0.006 + r() * 0.055) * sr)] += (r() * 2 - 1) * 0.6;
    filt(x, sr, 'hp', 220);
    let e = 0;
    for (const v of x) e += v * v;
    const k = 1 / Math.sqrt(e);
    for (let i = 0; i < x.length; i++) x[i] *= k;
    return x;
  });
}
export function printNoise(sr: number): Wave {
  const r = makeRng(5);
  const x = new Float32Array(sr * 3);
  // pink enough: three leaky averages and some white
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < x.length; i++) {
    const w = r() * 2 - 1;
    a = 0.997 * a + w * 0.03;
    b = 0.96 * b + w * 0.08;
    c = 0.6 * c + w * 0.2;
    x[i] = a + b + c + w * 0.08;
  }
  // blend the last quarter second into the first so the loop has no seam
  const n = sr >> 2;
  const y = x.slice(0, x.length - n);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    y[i] = x[i] * Math.sqrt(k) + x[y.length + i] * Math.sqrt(1 - k);
  }
  return norm(y, 0.95);
}
