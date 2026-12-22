/**
 * The instruments and the noises of the world, each drawn sample by sample into
 * a short buffer once, then replayed. Cheap to play, and the same everywhere.
 */
export const RATE = 32000;
const TAU = Math.PI * 2;

let seed = 7;
const rnd = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const hiss = () => rnd() * 2 - 1;
const make = (s: number) => new Float32Array(Math.ceil(s * RATE));
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Decaying sines. Each partial: ratio, level, seconds to fade by 60 dB. */
function modes(out: Float32Array, f: number, parts: number[][], attack = 0.002, at = 0): Float32Array {
  const o0 = Math.floor(at * RATE);
  for (const [r, a, t60] of parts) {
    const w = (TAU * f * r) / RATE;
    if (w > 2.9) continue;
    const d = 10 ** (-3 / (t60 * RATE)), c = Math.cos(w) * d, s = Math.sin(w) * d;
    const ph = rnd() * 0.6;
    let x = a * Math.cos(ph), y = a * Math.sin(ph);
    const n = Math.min(out.length, o0 + Math.ceil(t60 * 1.2 * RATE)), up = attack * RATE;
    for (let i = o0; i < n; i++) {
      const k = i - o0;
      out[i] += y * (k < up ? k / up : 1);
      const nx = x * c - y * s;
      y = x * s + y * c;
      x = nx;
    }
  }
  return out;
}
/** State variable filter. */
class Svf {
  l = 0;
  b = 0;
  h = 0;
  run(x: number, f: number, q: number): this {
    const g = Math.tan(Math.min(1.45, (Math.PI * f) / RATE)), k = 1 / q, a = 1 / (1 + g * (g + k));
    const v3 = x - this.i2, v1 = a * (this.i1 + g * v3), v2 = this.i2 + g * v1;
    this.i1 = 2 * v1 - this.i1;
    this.i2 = 2 * v2 - this.i2;
    this.l = v2;
    this.b = v1 * k;
    this.h = x - k * v1 - v2;
    return this;
  }
  private i1 = 0;
  private i2 = 0;
}
/** A plucked string. */
function pluck(out: Float32Array, f: number, bright: number, t60: number, amp = 1): Float32Array {
  const n = RATE / f, N = Math.floor(n - 0.5), frac = n - 0.5 - N;
  const line = new Float32Array(N + 1);
  let lp = 0;
  for (let i = 0; i <= N; i++) line[i] = lp += (hiss() - lp) * bright;
  const loss = 10 ** (-3 / (t60 * f));
  let p = 0, prev = 0;
  for (let i = 0; i < out.length; i++) {
    const a = line[p], q = (p + 1) % (N + 1), b = line[q];
    const v = a + (b - a) * (1 - frac);
    const y = (v + prev) * 0.5;
    prev = v;
    out[i] += a * amp * Math.min(1, i / 40);
    line[p] = y * loss;
    p = q;
  }
  return out;
}
/** Slow swelling voice: harmonics shaped by `body(freq)`, two or three players slightly apart, a little vibrato. */
function sustained(out: Float32Array, f: number, harm: number, body: (hz: number, n: number) => number, env: (u: number) => number, vib = 0.004, spread = 0.002): Float32Array {
  const T = 2048, tab = new Float32Array(T + 1);
  for (let n = 1; n <= harm && f * n < 9000; n++) {
    const a = body(f * n, n), ph = rnd() * TAU;
    for (let i = 0; i <= T; i++) tab[i] += Math.sin((TAU * n * i) / T + ph) * a;
  }
  for (const side of [-1, 0.25, 1.2]) {
    let ph = rnd() * T, inc = 0, e = 0, de = 0;
    const off = rnd() * TAU, rate = 4.4 + rnd() * 0.7, w = (T * f * (1 + side * spread)) / RATE;
    for (let i = 0; i < out.length; i++) {
      if ((i & 31) === 0) {
        const t = i / RATE;
        inc = w * (1 + vib * Math.min(1, t * 1.2) * Math.sin(TAU * rate * t + off));
        de = (env(Math.min(1, (i + 32) / out.length)) - e) / 32;
      }
      e += de;
      ph += inc;
      if (ph >= T) ph -= T;
      const k = ph | 0;
      out[i] += (tab[k] + (tab[k + 1] - tab[k]) * (ph - k)) * e;
    }
  }
  return out;
}
const swell = (a: number, r: number) => (u: number) => {
  const v = u < a ? u / a : u > 1 - r ? (1 - u) / r : 1;
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};

function finish(b: Float32Array, peak: number, tail = 0.03): Float32Array {
  let m = 1e-6, dc = 0;
  for (let i = 0; i < b.length; i++) {
    dc += (b[i] - dc) * 0.0015;
    b[i] -= dc;
    m = Math.max(m, Math.abs(b[i]));
  }
  const k = peak / m, n = tail * RATE;
  for (let i = 0; i < b.length; i++) b[i] *= k * Math.min(1, (b.length - 1 - i) / n);
  for (let i = 0; i < 32; i++) b[i] *= i / 32;
  return b;
}

const oo = (f: number) => Math.exp(-(((f - 360) / 170) ** 2)) + 0.42 * Math.exp(-(((f - 780) / 180) ** 2)) + 0.05 * Math.exp(-(((f - 2500) / 500) ** 2)) + 0.25 * Math.exp(-(((f - 200) / 120) ** 2));
const violin = (f: number) => 0.4 * Math.exp(-(((f - 290) / 130) ** 2)) + 0.6 * Math.exp(-(((f - 520) / 260) ** 2)) + 0.3 * Math.exp(-(((f - 1250) / 500) ** 2)) + 0.13 * Math.exp(-(((f - 2500) / 800) ** 2)) + 0.12;

/** Instruments. `zones` are the MIDI notes that get their own recording. */
export const INSTRUMENTS = {
  /** A soft old piano. The tune. */
  felt: {
    zones: [40, 52, 64, 76], level: 0.9,
    draw(m: number) {
      const f = hz(m), b = make(3.6), parts: number[][] = [], long = 3.4 * 2 ** ((60 - m) / 30);
      for (let n = 1; n <= 12; n++) {
        const r = n * Math.sqrt(1 + 0.0004 * n * n), a = (1 / n ** 1.55) * Math.exp((-f * n) / 2600);
        parts.push([r * 0.9994, a, long / (1 + n * 0.32)], [r * 1.0007, a * 0.8, (long * 0.7) / (1 + n * 0.3)]);
      }
      modes(b, f, parts, 0.006);
      const s = new Svf();
      for (let i = 0; i < 0.05 * RATE; i++) b[i] += s.run(hiss() * Math.exp(-i / (0.008 * RATE)), 420, 1).l * 0.7;
      return finish(b, 0.7, 0.4);
    },
  },
  /** The hours themselves. Tuned like no real bell: only octaves and fifths, so it agrees with everything. */
  bell: {
    zones: [40, 50, 60], level: 1,
    draw(m: number) {
      const b = make(7);
      modes(b, hz(m), [[0.5, 0.55, 7], [0.5015, 0.35, 6], [1, 1, 6], [1.0021, 0.6, 5], [1.5, 0.42, 3.6], [2, 0.8, 4], [2.004, 0.5, 3.4], [3, 0.42, 2.6], [4.01, 0.34, 1.9], [6.02, 0.2, 1.1], [8.05, 0.12, 0.7], [11.1, 0.06, 0.35]], 0.0015);
      const s = new Svf();
      for (let i = 0; i < 0.1 * RATE; i++) b[i] += s.run(hiss() * Math.exp(-i / (0.012 * RATE)), 1500, 1.5).b * 0.5;
      return finish(b, 0.8, 1);
    },
  },
  gong: {
    zones: [38, 50], level: 1,
    draw(m: number) {
      const b = make(7);
      modes(b, hz(m), [[1, 1, 7], [1.004, 0.7, 6.5], [1.5, 0.3, 6], [2, 0.6, 5], [2.006, 0.4, 5], [3.003, 0.36, 4], [4.01, 0.24, 3], [5.99, 0.16, 2]], 0.09);
      return finish(b, 0.75, 1.5);
    },
  },
  kalimba: {
    zones: [48, 60, 72, 84], level: 0.75,
    draw(m: number) {
      const b = make(1.5), f = hz(m), s = new Svf();
      modes(b, f, [[1, 1, 1.4], [2.0, 0.16, 0.7], [5.4, 0.16, 0.12], [8.9, 0.05, 0.06]], 0.0015);
      for (let i = 0; i < 0.02 * RATE; i++) b[i] += s.run(hiss() * Math.exp(-i / 60), 900, 2).b * 0.4;
      return finish(b, 0.7, 0.2);
    },
  },
  glass: {
    zones: [72, 84, 94], level: 0.6,
    draw(m: number) {
      return finish(modes(make(2.8), hz(m), [[1, 1, 2.6], [1.0025, 0.5, 2.2], [2.0, 0.18, 1.2], [3.01, 0.1, 0.6], [5.42, 0.05, 0.16]], 0.003), 0.6, 0.5);
    },
  },
  harp: { zones: [46, 58, 70, 82], level: 0.85, draw: (m: number) => finish(pluck(make(2.6), hz(m), 0.42, 2.4), 0.8, 0.5) },
  pizz: {
    zones: [36, 48, 60], level: 1,
    draw(m: number) {
      const b = pluck(make(0.8), hz(m), 0.16, 0.55);
      modes(b, hz(m), [[1, 0.5, 0.45], [2, 0.12, 0.2]], 0.002);
      return finish(b, 0.85, 0.2);
    },
  },
  box: { zones: [66, 78, 90], level: 0.6, draw: (m: number) => finish(modes(make(1.6), hz(m), [[1, 1, 1.5], [2.0, 0.24, 0.8], [3.94, 0.18, 0.3], [6.8, 0.1, 0.12]], 0.001), 0.6, 0.3) },
  bow: {
    zones: [50, 62, 74], level: 0.9,
    draw(m: number) {
      return finish(sustained(make(4.2), hz(m), 14, (f, n) => violin(f) / n ** 0.8, swell(0.3, 0.45), 0.0042, 0.0012), 0.55, 0.1);
    },
  },
  choir: { zones: [50, 60, 70, 82], level: 0.9, draw: (m: number) => finish(sustained(make(4.4), hz(m), 12, (f, n) => (oo(f) + 0.12 / n) / n ** 0.35, swell(0.32, 0.5), 0.005, 0.0035), 0.5, 0.1) },
  horn: { zones: [36, 48, 60], level: 1, draw: (m: number) => finish(sustained(make(3.4), hz(m), 9, (f, n) => Math.exp(-f / 420) / n ** 0.5 + 0.02 / n, swell(0.22, 0.55), 0.002, 0.0015), 0.65, 0.1) },
  reed: { zones: [52, 64, 76], level: 0.7, draw: (m: number) => finish(sustained(make(0.9), hz(m), 12, (f, n) => ((n & 1 ? 1 : 0.45) / n ** 0.9) * Math.exp(-f / 2600), swell(0.07, 0.5), 0.001, 0.0035), 0.5, 0.05) },
  drop: {
    zones: [59, 71, 83], level: 0.8,
    draw(m: number) {
      const b = make(1.2), f = hz(m);
      let ph = 0;
      for (let i = 0; i < b.length; i++) {
        const t = i / RATE;
        ph += (TAU * f * (1 - 0.32 * Math.exp(-t * 46))) / RATE;
        b[i] = Math.sin(ph) * Math.exp(-t * 6.5) * Math.min(1, t * 500) + 0.12 * Math.sin(ph * 2) * Math.exp(-t * 16);
      }
      return finish(b, 0.65, 0.2);
    },
  },
  tube: { zones: [62, 74, 86], level: 0.8, draw: (m: number) => finish(modes(make(4), hz(m), [[1, 1, 3.8], [1.0016, 0.6, 3.2], [2, 0.5, 2.4], [3, 0.3, 1.6], [4.02, 0.2, 1], [6.1, 0.1, 0.4]], 0.001), 0.65, 0.8) },
  wood: {
    zones: [74], level: 0.6,
    draw() {
      return finish(modes(make(0.16), 1150, [[1, 1, 0.09], [1.62, 0.5, 0.05], [2.9, 0.25, 0.03]], 0.0006), 0.6, 0.03);
    },
  },
} satisfies Record<string, { zones: number[]; level: number; draw(midi: number): Float32Array }>;
export type Inst = keyof typeof INSTRUMENTS;

/** Ring a few short modes at a time inside an existing buffer. */
const ping = (b: Float32Array, at: number, f: number, amp: number, t60: number) => modes(b, f, [[1, amp, t60], [2.71, amp * 0.4, t60 * 0.5]], 0.0008, at);

/** One-shot noises, by the names places use. */
export const NOISES: Record<string, () => Float32Array> = {
  stone() {
    const b = make(5.6), a = new Svf(), c = new Svf(), d = new Svf(), e = new Svf();
    let hit = 0, next = 0, slip = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE, u = t / 5.6, env = clamp01(t / 0.7) * clamp01((5.1 - t) / 0.5);
      if (i > next) {
        hit = 0.5 + rnd();
        next = i + RATE * (0.02 + 0.09 * rnd() * rnd());
      }
      hit *= 0.9965;
      slip += (hiss() - slip) * 0.2;
      const x = slip * (0.25 + hit) * env;
      const f = 1 + 0.12 * Math.sin(t * 1.7);
      b[i] = a.run(x, 58 * f, 5).b * 2.6 + c.run(x, 104 * f, 6).b * 1.7 + d.run(x, 190 * f, 4).b + e.run(x, 700 + 300 * u, 1).b * 0.32;
    }
    for (let i = 0; i < 0.7 * RATE; i++) {
      const o = Math.floor(5.02 * RATE) + i;
      if (o < b.length) b[o] += Math.sin(TAU * (48 * (i / RATE) + 5 * (1 - Math.exp(-i / 700)) * 0.4)) * Math.exp(-i / (0.16 * RATE)) * 1.1;
    }
    return finish(b, 0.9, 0.1);
  },
  rise() {
    const b = make(3.2), s = new Svf(), s2 = new Svf();
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length, e = u ** 1.6 * clamp01((1 - u) * 6);
      const n = hiss();
      b[i] = (s.run(n, 160 * 14 ** u, 5).b + 0.6 * s2.run(n, 240 * 14 ** u, 9).b) * e;
    }
    return finish(b, 0.7, 0.2);
  },
  fall() {
    const b = make(1.5), s = new Svf();
    let ph = 0;
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length, e = Math.sin(Math.PI * u ** 0.6) ** 1.5;
      ph += (TAU * (240 * 0.2 ** u)) / RATE;
      b[i] = s.run(hiss(), 1500 * 0.08 ** u, 1.6).b * e + 0.35 * Math.sin(ph) * e;
    }
    return finish(b, 0.7, 0.1);
  },
  shatter() {
    const b = make(3), s = new Svf();
    for (let i = 0; i < 0.09 * RATE; i++) b[i] += s.run(hiss() * Math.exp(-i / 500), 2600, 0.8).h * 1.1;
    for (let i = 0; i < 74; i++) {
      const t = 1.9 * rnd() ** 2.4;
      ping(b, t, 1300 + 5200 * rnd() ** 1.4, (0.32 * rnd() + 0.08) * Math.exp(-t * 0.9), 0.08 + 0.4 * rnd());
    }
    return finish(b, 0.75, 0.4);
  },
  creak() {
    const b = make(1.9), a = new Svf(), c = new Svf(), d = new Svf();
    let ph = 0;
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length, f = 34 + 62 * Math.sin(Math.PI * u) ** 2 + 9 * Math.sin(u * 23);
      ph += f / RATE;
      let x = 0;
      if (ph > 1) {
        ph -= 1 + rnd() * 0.16;
        x = 6 * (0.6 + 0.4 * rnd());
      }
      const e = Math.sin(Math.PI * u) ** 0.6;
      b[i] = (a.run(x, 410, 9).b + 0.8 * c.run(x, 930, 11).b + 0.4 * d.run(x, 1840, 9).b) * e;
    }
    return finish(b, 0.6, 0.1);
  },
  bloom() {
    const b = make(4), s = new Svf(), s2 = new Svf();
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length, e = Math.sin(Math.PI * u ** 0.7) ** 2, n = hiss();
      b[i] = (s.run(n, 500 + 1800 * u, 1.2).b * 0.5 + s2.run(n, 3000 + 2500 * u, 2).b * 0.2) * e;
    }
    return finish(b, 0.4, 0.4);
  },
  whisper() {
    const b = make(2.6), a = new Svf(), c = new Svf(), d = new Svf();
    let f1 = 500, f2 = 1500, g1 = 500, g2 = 1500, gate = 0, want = 1, next = 0;
    for (let i = 0; i < b.length; i++) {
      if (i > next) {
        next = i + RATE * (0.07 + 0.14 * rnd());
        f1 = 320 + 560 * rnd();
        f2 = 1000 + 1500 * rnd();
        want = rnd() < 0.24 ? 0 : 0.5 + 0.5 * rnd();
      }
      g1 += (f1 - g1) * 0.0012;
      g2 += (f2 - g2) * 0.0012;
      gate += (want - gate) * 0.0025;
      const u = i / b.length, n = hiss();
      b[i] = (a.run(n, g1, 5).b * 0.7 + c.run(n, g2, 8).b + d.run(n, 5200, 1.5).b * 0.16) * gate * Math.sin(Math.PI * u) ** 0.7;
    }
    return finish(b, 0.5, 0.2);
  },
  splash() {
    const b = make(1.8), s = new Svf(), s2 = new Svf();
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE;
      b[i] = s.run(hiss(), 900 + 2600 * Math.exp(-t * 5), 0.8).b * Math.min(1, t * 160) * Math.exp(-t * 5.5) + s2.run(hiss(), 260, 1).l * Math.exp(-t * 14) * 0.8;
    }
    for (let k = 0; k < 16; k++) {
      const o = Math.floor((0.08 + 1.1 * rnd()) * RATE), f = 380 + 900 * rnd(), a = 0.16 * rnd();
      let ph = 0;
      for (let i = 0; i < 0.07 * RATE && o + i < b.length; i++) {
        ph += (TAU * f * (1 + (i / RATE) * 9)) / RATE;
        b[o + i] += Math.sin(ph) * a * Math.sin((Math.PI * i) / (0.07 * RATE));
      }
    }
    return finish(b, 0.7, 0.3);
  },
  wind() {
    const b = make(5), s = new Svf(), s2 = new Svf();
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length, m = Math.sin(u * 9) * 0.5 + Math.sin(u * 23 + 1) * 0.3, n = hiss();
      b[i] = (s.run(n, 480 + 260 * m, 3).b + 0.5 * s2.run(n, 1150 + 500 * m, 7).b) * Math.sin(Math.PI * u) ** 1.4 * (0.75 + 0.25 * m);
    }
    return finish(b, 0.55, 0.4);
  },
  tick: () => finish(modes(make(0.2), 1900, [[1, 1, 0.05], [1.48, 0.6, 0.04], [0.42, 0.7, 0.09]], 0.0004), 0.6, 0.05),
  thud() {
    const b = make(0.9), s = new Svf();
    let ph = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE;
      ph += (TAU * (46 + 70 * Math.exp(-t * 26))) / RATE;
      b[i] = Math.sin(ph) * Math.exp(-t * 7) * Math.min(1, t * 400) + s.run(hiss() * Math.exp(-t * 34), 340, 0.8).l * 0.9 + 0.2 * Math.sin(ph * 3) * Math.exp(-t * 18);
    }
    return finish(b, 0.9, 0.2);
  },
  cloth() {
    const b = make(1.6), s = new Svf(), s2 = new Svf();
    let ph = 0;
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length;
      ph += (7 + 6 * Math.sin(u * 5)) / RATE;
      const flap = Math.max(0, Math.sin(TAU * ph)) ** 3, e = Math.sin(Math.PI * u ** 0.6), n = hiss();
      b[i] = (s.run(n, 700 + 900 * flap, 0.9).b * (0.18 + flap) + s2.run(n, 150, 1).l * flap * 1.3) * e;
    }
    return finish(b, 0.6, 0.2);
  },
  chime: () => finish(make(0.05), 0.001),
  switch() {
    const b = make(0.7), s = new Svf();
    modes(b, 196, [[1, 0.8, 0.25], [2.3, 0.4, 0.16], [4.1, 0.3, 0.08]], 0.001);
    for (let i = 0; i < 0.03 * RATE; i++) b[i] += s.run(hiss() * Math.exp(-i / 130), 1700, 1).b;
    return finish(b, 0.6, 0.2);
  },
  /** A folding seat dropping shut. */
  clap() {
    const b = make(0.35), s = new Svf();
    modes(b, 330, [[1, 0.8, 0.09], [1.7, 0.6, 0.06], [3.2, 0.4, 0.04]], 0.0005);
    modes(b, 300, [[1, 0.4, 0.09], [2.2, 0.3, 0.05]], 0.0005, 0.045);
    for (let i = 0; i < 0.05 * RATE; i++) b[i] += s.run(hiss() * Math.exp(-i / 200), 1300, 1).b * 1.2;
    return finish(b, 0.75, 0.05);
  },
  /** Hundreds of them. */
  applause() {
    const b = make(6.5), one = NOISES.clap();
    for (let k = 0; k < 420; k++) {
      const t = 5.8 * rnd(), dens = Math.min(1, t / 1.4) * Math.min(1, (6.2 - t) / 2.6);
      if (rnd() > dens) continue;
      const o = Math.floor(t * RATE), a = 0.12 + 0.3 * rnd() ** 2, sp = 0.8 + 0.5 * rnd();
      for (let i = 0; i < one.length / sp - 2 && o + i < b.length; i++) b[o + i] += one[Math.floor(i * sp)] * a;
    }
    return finish(b, 0.75, 0.5);
  },
  /** A lamp coming on: a click, then a filament settling. */
  lamp() {
    const b = make(2.6);
    modes(b, 900, [[1, 0.6, 0.05], [2.4, 0.4, 0.03]], 0.0004);
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE, e = Math.min(1, t / 0.5) * Math.exp(-t * 1.5);
      b[i] += (Math.sin(TAU * 100 * t) + 0.5 * Math.sin(TAU * 200 * t) + 0.35 * Math.sin(TAU * 400.4 * t) + 0.16 * Math.sin(TAU * 1201 * t)) * 0.16 * e;
    }
    return finish(b, 0.5, 0.3);
  },
  /** Heavy cloth on rings. */
  curtain() {
    const b = make(4.6), s = new Svf(), s2 = new Svf();
    for (let i = 0; i < b.length; i++) {
      const u = i / b.length, n = hiss(), e = Math.sin(Math.PI * u ** 0.8) ** 0.8;
      b[i] = (s.run(n, 380 + 260 * Math.sin(u * 7), 0.8).b * 0.8 + s2.run(n, 90, 1).l * 1.6) * e * (0.75 + 0.25 * Math.sin(u * 60));
    }
    for (let k = 0; k < 46; k++) ping(b, 0.3 + 3.6 * rnd(), 1900 + 1600 * rnd(), 0.05 + 0.06 * rnd(), 0.12);
    return finish(b, 0.65, 0.4);
  },
  /** Something very large, breathing. */
  breath() {
    const b = make(5.2), s = new Svf(), s2 = new Svf();
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE, n = hiss();
      const inn = t < 2.2 ? Math.sin((Math.PI * t) / 2.2) ** 1.4 : 0, out = t > 2.4 ? Math.sin((Math.PI * Math.min(1, (t - 2.4) / 2.7)) ** 1) ** 1.2 : 0;
      b[i] = s.run(n, inn ? 420 + 260 * (t / 2.2) : 380 - 60 * (t - 2.4), 1.6).b * (inn * 0.6 + out) + s2.run(n, 120, 2).b * out * 1.4;
    }
    return finish(b, 0.6, 0.2);
  },
  /** A slow heavy step in an empty room. */
  step() {
    const b = make(0.7), s = new Svf();
    modes(b, 74, [[1, 1, 0.3], [2.1, 0.3, 0.14], [5.1, 0.1, 0.06]], 0.002);
    for (let i = 0; i < 0.12 * RATE; i++) b[i] += s.run(hiss() * Math.exp(-i / 900), 600, 0.8).b * 0.5;
    return finish(b, 0.8, 0.2);
  },
  // Beds and feet.
  '~land0': () => crunch(0), '~land1': () => crunch(1), '~land2': () => crunch(2), '~land3': () => crunch(3),
  '~solid0': () => tap(0), '~solid1': () => tap(1), '~solid2': () => tap(2),
  '~shadow0': () => hollow(0), '~shadow1': () => hollow(1), '~shadow2': () => hollow(2),
  '~sea0': () => plash(0), '~sea1': () => plash(1), '~sea2': () => plash(2), '~sea3': () => plash(3),
  '~drip': () => {
    const b = make(0.5);
    let ph = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE;
      ph += (TAU * 900 * (1 + 2.4 * t)) / RATE;
      b[i] = Math.sin(ph) * Math.exp(-t * 22) * Math.min(1, t * 600);
    }
    return finish(b, 0.6, 0.1);
  },
};
function crunch(k: number) {
  const b = make(0.2), s = new Svf(), s2 = new Svf();
  for (let i = 0; i < b.length; i++) {
    const t = i / RATE, e = Math.min(1, t * 90) * Math.exp(-t * 32) + 0.5 * Math.exp(-(((t - 0.075) / 0.022) ** 2));
    b[i] = s.run(hiss() * (0.4 + rnd()), 1500 + 260 * k, 0.8).b * e + s2.run(hiss(), 230, 1).l * Math.exp(-t * 40) * 0.9;
  }
  return finish(b, 0.5, 0.04);
}
function tap(k: number) {
  const b = make(0.24), s = new Svf();
  modes(b, 190 + 24 * k, [[1, 1, 0.12], [2.6, 0.4, 0.06], [5.2, 0.2, 0.03]], 0.001);
  for (let i = 0; i < 0.05 * RATE; i++) b[i] += s.run(hiss() * Math.exp(-i / 220), 1900, 0.8).b * 0.5;
  return finish(b, 0.5, 0.05);
}
function hollow(k: number) {
  const b = make(0.55), s = new Svf();
  modes(b, 98 + 9 * k, [[1, 1, 0.5], [2.02, 0.35, 0.3], [3.4, 0.12, 0.14]], 0.006);
  for (let i = 0; i < b.length; i++) b[i] += s.run(hiss() * Math.exp(-i / 2600), 520, 2).b * 0.22 * Math.min(1, i / 500);
  return finish(b, 0.5, 0.1);
}
function plash(k: number) {
  const b = make(0.45), s = new Svf();
  for (let i = 0; i < b.length; i++) {
    const t = i / RATE;
    b[i] = s.run(hiss(), 1100 + 300 * k + 1800 * Math.exp(-t * 20), 1).b * Math.min(1, t * 120) * Math.exp(-t * 13);
  }
  const f = 420 + 130 * k;
  let ph = 0;
  for (let i = 0; i < 0.09 * RATE; i++) {
    ph += (TAU * f * (1 + (i / RATE) * 11)) / RATE;
    b[i + 1300] += Math.sin(ph) * 0.4 * Math.sin((Math.PI * i) / (0.09 * RATE));
  }
  return finish(b, 0.5, 0.1);
}

/** A big soft room: two ears of fading noise that darkens as it goes. */
export function room(seconds: number, rate: number): [Float32Array, Float32Array] {
  const ear = () => {
    const b = new Float32Array(Math.ceil(seconds * rate));
    let lp = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / rate, u = t / seconds;
      lp += (hiss() - lp) * ((0.62 * (1 - u) ** 2 + 0.05) * RATE) / rate;
      b[i] = lp * 10 ** ((-3 * t) / seconds) * Math.min(1, t * 26) * (1 - u) ** 0.4;
    }
    for (let k = 0; k < 9; k++) b[Math.floor((0.011 + 0.07 * rnd()) * rate)] += (rnd() - 0.5) * 0.7;
    let e = 0;
    for (const v of b) e += v * v;
    const g = 1 / Math.sqrt(e);
    for (let i = 0; i < b.length; i++) b[i] *= g;
    return b;
  };
  return [ear(), ear()];
}
/** Pink-ish noise that loops without a seam. */
export function air(seconds: number): Float32Array {
  const n = Math.ceil(seconds * RATE), x = 4096, b = new Float32Array(n + x);
  let p0 = 0, p1 = 0, p2 = 0;
  for (let i = 0; i < b.length; i++) {
    const w = hiss();
    p0 = 0.99765 * p0 + w * 0.099046;
    p1 = 0.963 * p1 + w * 0.2965164;
    p2 = 0.57 * p2 + w * 1.0526913;
    b[i] = (p0 + p1 + p2 + w * 0.1848) * 0.16;
  }
  for (let i = 0; i < x; i++) {
    const k = i / x;
    b[i] = b[i] * Math.sqrt(k) + b[n + i] * Math.sqrt(1 - k);
  }
  return b.slice(0, n);
}
