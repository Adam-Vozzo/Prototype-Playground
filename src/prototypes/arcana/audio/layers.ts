/**
 * The continuous layers a card's world is made of. Each is a small patch that writes into `out`.
 * Beds are long decorrelated noise loops moved by slow random curves; anything with an onset
 * (hooves, drops, crackles, notes) is scheduled as jittered grains, so nothing audibly repeats.
 */
import type { LayerType } from '../contracts';
import { type Samples, bubble, buffer, clamp, drive, fade, lerp, level, mix, modes, noise, pick, pluck, pluckEnv, points, poisson, rr, semis, shape, sine, strew, svf, voice } from './dsp';
import type { Kit, Scope } from './kit';
import { type Key, hz } from './music';

export interface LayerContext {
  s: Scope;
  kit: Kit;
  key: Key;
  /** Speed / density, 1 = default. */
  rate: number;
  /** 0 dark … 1 bright. */
  tone: number;
  /** `tone` as a frequency multiplier: 0.5 … 1 … 2. */
  bright: number;
}
export interface LayerDef {
  /** Output level that brings the layer, alone at gain 1, to the common loudness. */
  trim: number;
  /** How much of it the hall hears when `space` is 1. */
  wet: number;
  make(c: LayerContext): void;
}

// ---------------------------------------------------------------- prints

type Print = (kit: Kit) => AudioBuffer;
const variants = (name: string, n: number, make: (sr: number, i: number) => Samples | Samples[], half = false): Print[] =>
  Array.from({ length: n }, (_, i) => (kit) => kit.print(`${name}-${i}`, (sr) => make(sr, i), half));

/** Droplets hitting leaves and stone: thousands of tiny damped rings, folded into a seamless loop. */
const rainDrops: Print = (kit) =>
  kit.print('rain', (sr) => {
    const drop = (big: number): Samples => {
      const grain = buffer(sr, 0.0016 + 0.006 * big + rr(0, 0.0016));
      modes(grain, sr, [{ f: rr(1900, 11500) * (1 - big * 0.6), a: 0.05 + big * 0.75, d: 0.005 + 0.02 * big }]);
      return fade(grain, sr, 0, 0.001);
    };
    const mist = Array.from({ length: 180 }, () => drop(Math.random() * 0.07));
    return [0, 1].map(() => {
      const x = strew(sr, 5.3, 380, mist, () => rr(0.5, 1.5));
      // The fat drops are all different, or the ear would find them again.
      for (let t = 0; t < 5.3; t += poisson(1 / 60)) mix(x, drop(0.12 + 0.88 * Math.random() ** 3), sr, t, 1, true);
      for (let t = 0; t < 5.3; t += poisson(0.11)) bubble(x, sr, t, rr(900, 2600), rr(0.05, 0.28), true);
      return x;
    });
  });

/** Water talking over stones: gurgles are little runs of bubbles whose pitch wanders. */
const waterTexture = (kit: Kit, name: string, o: { lo: number; hi: number; runs: number; run: number }): AudioBuffer =>
  kit.print(name, (sr) => {
    const secs = 7.7;
    return [0, 1].map(() => {
      const x = buffer(sr, secs);
      for (let t = 0; t < secs; t += poisson(1 / o.runs)) {
        let f = Math.exp(rr(Math.log(o.lo), Math.log(o.hi)));
        const loud = rr(0.12, 0.6) * Math.random() ** 0.8;
        const count = 2 + Math.floor(Math.random() * o.run);
        let u = t;
        for (let i = 0; i < count; i++) {
          bubble(x, sr, u % secs, f, (loud * rr(0.4, 1) * 1400) / (f + 1100), true, 2.1);
          f = clamp(f * semis(rr(-5, 6.5)), o.lo * 0.7, o.hi * 1.5);
          u += rr(0.012, 0.055);
        }
      }
      return x;
    });
  });

const crackles = variants('crackle', 12, (sr, i) => {
  const x = buffer(sr, 0.09);
  const hits = i % 3 === 0 ? 3 : i % 3;
  for (let h = 0; h <= hits; h++) {
    const g = noise(sr, 0.02, pluckEnv(0.0002, rr(0.0007, 0.0032)));
    svf(g, sr, 'bp', rr(1500, 6200), 1.1);
    mix(x, g, sr, h ? rr(0.004, 0.05) : 0.0005, h ? rr(0.15, 0.6) : 1);
  }
  modes(x, sr, [{ f: rr(700, 1500), a: 0.12, d: rr(0.02, 0.05) }, { f: rr(1700, 2900), a: 0.1, d: 0.02 }], 0.0005);
  return level([fade(x, sr, 0, 0.02)]);
});
const pops = variants('pop', 4, (sr) => {
  const x = buffer(sr, 0.16);
  modes(x, sr, [{ f: rr(260, 420), a: 0.7, d: 0.07 }, { f: rr(700, 1100), a: 0.5, d: 0.05 }, { f: rr(1700, 2600), a: 0.3, d: 0.03 }]);
  mix(x, svf(noise(sr, 0.05, pluckEnv(0.0003, 0.006)), sr, 'bp', 2400, 0.8), sr, 0, 1.4);
  return level([fade(x, sr, 0, 0.04)]);
});
/** The fizz under a fire: very many, very small crackles. */
const fizz: Print = (kit) =>
  kit.print('fizz', (sr) => {
    const pool = Array.from({ length: 40 }, () => fade(svf(noise(sr, 0.006, pluckEnv(0.0002, rr(0.0003, 0.0012))), sr, 'bp', 4200, 0.6), sr, 0, 0.002));
    return [0, 1].map(() => strew(sr, 4.3, 46, pool, () => 0.08 + Math.random() ** 6));
  });

const cricketChirp = variants('cricket', 3, (sr, i) => {
  const x = buffer(sr, 0.18);
  const f = [4350, 4720, 4080][i]!;
  for (let p = 0; p < 3 + (i % 2); p++) {
    sine(x, sr, { start: p * 0.037, dur: 0.027, f: (t) => f * (1.012 - t * 0.9), amp: (t) => Math.sin(Math.min(1, t / 0.026) * Math.PI) ** 0.8 * (0.55 + 0.2 * p), harmonics: [1, 0.09, 0.03] });
  }
  return level([x], 0.8);
});
/**
 * Something that isn't always there: silence, then a slow swell that stays a while and goes away again.
 * All seconds; the ranges are drawn anew each time.
 */
function visits(s: Scope, level: number, o: { first: Range; stay: Range; gap: Range; rise: number; fall: number }, to: AudioNode = s.out): GainNode {
  const g = s.gain(0, to);
  s.every(rr(...o.first), (t) => {
    const stay = rr(...o.stay), peak = level * rr(0.6, 1), full = t + o.rise;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, full);
    g.gain.setValueAtTime(peak, full + stay);
    g.gain.linearRampToValueAtTime(0, full + stay + o.fall);
    return o.rise + stay + o.fall + rr(...o.gap);
  });
  return g;
}
type Range = [min: number, max: number];

/** Tree-cricket trill: whole cycles and whole pulses, so it loops exactly. */
const trill: Print = (kit) =>
  kit.print('trill', (sr) => {
    const n = Math.round(sr * 0.5);
    const s = n / sr;
    const x = new Float32Array(n);
    const cycles = Math.round(2980 * s);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      x[i] = Math.sin(2 * Math.PI * cycles * u) * (0.5 - 0.5 * Math.cos(2 * Math.PI * 21 * u)) ** 1.6 * 0.7;
    }
    return x;
  });

/** Six birds, each a phrase of whistled notes. */
const birds: Print[] = variants('bird', 7, (sr, i) => {
  const x = buffer(sr, 1.75);
  const h = [1, 0.07, 0.02];
  const note = (start: number, dur: number, f: (u: number) => number, a = 1): void => {
    sine(x, sr, { start, dur, f: (t) => f(clamp(t / dur)), amp: (t) => a * Math.sin(Math.PI * clamp(t / dur)) ** 0.6, harmonics: h });
  };
  let t = 0.02;
  if (i === 0) {
    // Robin: liquid, up-and-down warbles.
    for (let n = 0; n < 7; n++) {
      const d = rr(0.09, 0.17);
      const a = rr(2100, 3300);
      const b = a * rr(0.75, 1.35);
      const wob = rr(0.02, 0.06);
      note(t, d, (u) => lerp(a, b, u) * (1 + wob * Math.sin(u * 19)), rr(0.6, 1));
      t += d + rr(0.02, 0.09);
    }
  } else if (i === 1) {
    // Chickadee: "fee-bee".
    note(0.02, 0.4, () => 3950, 0.9);
    note(0.52, 0.2, () => 3380, 0.8);
    note(0.74, 0.26, () => 3350, 0.7);
  } else if (i === 2) {
    // Warbler: a speeding trill of falling chirps.
    for (let n = 0; n < 16; n++) {
      note(t, 0.05, (u) => lerp(5600, 3700, u ** 0.7), 0.25 + 0.05 * n);
      t += 0.092 - n * 0.0022;
    }
  } else if (i === 3) {
    // Thrush: flute notes, then a shivering tail.
    for (const [f, d] of [[2090, 0.24], [2790, 0.2], [2350, 0.3]] as const) {
      note(t, d, (u) => f * (1 + 0.012 * Math.sin(u * 12)), 0.95);
      t += d + 0.05;
    }
    for (let n = 0; n < 11; n++) note(t + n * 0.034, 0.03, (u) => lerp(4300, 5200, u), 0.3);
  } else if (i === 4) {
    // Sparrow: a few bright cheeps.
    for (let n = 0; n < 4; n++) {
      const p = rr(0.94, 1.06);
      note(t, 0.085, (u) => p * lerp(3000, 4700, Math.sin(u * Math.PI)), 0.85);
      t += rr(0.17, 0.3);
    }
  } else if (i === 5) {
    // Blackbird: a mellow slide and a scribble on top.
    note(0.02, 0.22, (u) => lerp(1750, 2250, u), 1);
    note(0.27, 0.3, (u) => lerp(2320, 1900, u) * (1 + 0.02 * Math.sin(u * 25)), 1);
    for (let n = 0; n < 5; n++) note(0.62 + n * 0.055, 0.045, (u) => rr(4600, 4700) + 900 * Math.sin(u * 6 + n), 0.28);
  } else {
    // Wren: rapid alternating pairs.
    for (let n = 0; n < 12; n++) {
      note(t, 0.055, (u) => (n % 2 ? lerp(4100, 4900, u) : lerp(3300, 2700, u)), 0.6 + 0.25 * Math.sin(n / 3));
      t += 0.082;
    }
  }
  return level([x], 0.8);
});

export const hooves = variants('hoof', 6, (sr, i) => {
  const x = buffer(sr, 0.3);
  const k = rr(0.92, 1.08);
  sine(x, sr, { f: (t) => k * (58 + 62 * Math.exp(-t / 0.022)), amp: (t) => 0.8 * pluckEnv(0.002, 0.042)(t), harmonics: [1, 0.45, 0.2] });
  modes(x, sr, [{ f: 262 * k, a: 0.5, d: 0.1 }, { f: 455 * k, a: 0.5, d: 0.08 }, { f: 740 * k, a: 0.36, d: 0.06 }, { f: 1180 * k, a: 0.22, d: 0.04 }], 0.001);
  // Turf bursting under the shoe, then a scatter of thrown grit.
  mix(x, svf(noise(sr, 0.14, pluckEnv(0.003, 0.022)), sr, 'bp', 950 * k, 0.6), sr, 0.001, 1.6);
  for (let g = 0; g < 9; g++) {
    mix(x, svf(noise(sr, 0.014, pluckEnv(0.0006, 0.0025)), sr, 'bp', rr(1300, 4200), 1), sr, 0.025 + 0.13 * Math.random() ** 1.5, rr(0.08, 0.26) * (i % 2 ? 1 : 0.6));
  }
  drive(x, 1.5);
  return level([fade(x, sr, 0, 0.06)]);
});
/** Bridle rings and buckles. */
export const jingles = variants('jingle', 5, (sr) => {
  const x = buffer(sr, 0.36);
  for (let p = 0; p < 7; p++) {
    const f = rr(3600, 7800);
    modes(x, sr, [{ f, a: rr(0.2, 0.6), d: rr(0.07, 0.24) }, { f: f * rr(1.38, 1.53), a: rr(0.1, 0.3), d: 0.1 }], 0.001 + 0.1 * Math.random() ** 1.4);
  }
  return level([fade(x, sr, 0, 0.05)], 0.7);
});
export const pant = variants('pant', 3, (sr, i) => {
  const dur = 0.24;
  const x = noise(sr, dur, points([0, 0], [0.05, 1], [0.12, 0.65], [dur, 0]));
  const y = x.slice();
  svf(x, sr, 'bp', points([0, 700], [0.07, 1150 + i * 90], [dur, 620]), 1.5);
  svf(y, sr, 'bp', 2500, 1.2);
  mix(x, y, sr, 0, 0.35);
  return level([shape(x, sr, (t) => 0.8 + 0.2 * Math.sin(t * 2 * Math.PI * 27))]);
}, true);

/** A company putting one foot down: a dozen boots, never quite together. */
const marchSteps = variants('march', 4, (sr, i) => {
  const ch = [buffer(sr, 0.5), buffer(sr, 0.5)];
  for (let f = 0; f < 13; f++) {
    const when = clamp(0.05 + 0.022 * (Math.random() + Math.random() + Math.random() - 1.5) * 1.5, 0, 0.12);
    const pan = Math.random();
    const near = 0.35 + 0.65 * Math.random() ** 2;
    const boot = buffer(sr, 0.24);
    const k = rr(0.85, 1.2) * (i % 2 ? 1.07 : 1);
    sine(boot, sr, { f: (t) => k * (66 + 50 * Math.exp(-t / 0.018)), amp: (t) => 0.75 * pluckEnv(0.002, 0.03)(t), harmonics: [1, 0.4, 0.15] });
    mix(boot, svf(noise(sr, 0.12, pluckEnv(0.002, 0.02)), sr, 'bp', 700 * k, 0.6), sr, 0, 2);
    mix(boot, svf(noise(sr, 0.16, points([0, 0], [0.03, 0.5], [0.16, 0])), sr, 'bp', 2700 * k, 0.8), sr, 0.02, 0.9);
    mix(ch[0]!, boot, sr, when, near * Math.sqrt(1 - pan));
    mix(ch[1]!, boot, sr, when, near * Math.sqrt(pan));
  }
  return level(ch);
});

const steel = [[1, 1, 0.42], [1.574, 0.7, 0.34], [2.46, 0.6, 0.28], [3.36, 0.4, 0.2], [4.48, 0.3, 0.14], [5.71, 0.2, 0.1]] as const;
/** Hammer on chisel: a dry tink with the bench under it. */
export const hammers = variants('hammer', 4, (sr, i) => {
  const x = buffer(sr, 0.7);
  const f = 1930 * semis([0, 0.4, -0.5, 0.2][i]!);
  modes(x, sr, steel.map(([r, a, d]) => ({ f: f * r * rr(0.997, 1.003), a: a * 0.34, d: d * 1.5 })), 0.001);
  modes(x, sr, [{ f: 172, a: 0.55, d: 0.12 }, { f: 318, a: 0.42, d: 0.09 }, { f: 547, a: 0.3, d: 0.06 }], 0.001);
  mix(x, svf(noise(sr, 0.03, pluckEnv(0.0002, 0.002)), sr, 'hp', 1800), sr, 0.0005, 0.7);
  if (i === 3) modes(x, sr, steel.map(([r, a, d]) => ({ f: f * r, a: a * 0.1, d: d })), 0.085);
  return level([fade(x, sr, 0, 0.1)]);
});

/** One voice in a crowd: nonsense syllables with real vowels, in a seamless ten-second loop. */
const talkers = variants(
  'talker',
  2,
  (sr, i) => {
    const vowels = [[730, 1090, 2440], [530, 1840, 2480], [390, 1990, 2550], [570, 840, 2410], [440, 1020, 2240], [640, 1190, 2390], [490, 1350, 1690]];
    const scale = i ? 1.17 : 1;
    const base = i ? 208 : 118;
    const secs = 9.4;
    const syl: { t: number; d: number; v: number[]; f: number; a: number }[] = [];
    let t = 0.1;
    while (t < secs - 0.9) {
      const count = 4 + Math.floor(Math.random() * 9);
      const mood = rr(0.9, 1.2);
      for (let n = 0; n < count && t < secs - 0.4; n++) {
        const d = rr(0.1, 0.25);
        syl.push({ t, d, v: pick(vowels), f: base * mood * (1.16 - (0.3 * n) / count) * rr(0.92, 1.12), a: rr(0.45, 1) });
        t += d + rr(0.015, 0.05);
      }
      t += rr(0.2, 0.75);
    }
    let k = 0;
    const cur = (u: number): (typeof syl)[number] => {
      if (u < syl[k]!.t) k = 0;
      while (k < syl.length - 1 && u > syl[k + 1]!.t - 0.03) k++;
      return syl[k]!;
    };
    const slew = (get: (s: (typeof syl)[number]) => number, tau: number): ((u: number) => number) => {
      let y = get(syl[0]!);
      return (u) => (y += (get(cur(u)) - y) * tau);
    };
    return voice(sr, secs, {
      f0: slew((s) => s.f, 0.03),
      amp: (u) => {
        const s = cur(u);
        const p = (u - s.t) / s.d;
        return p <= 0 || p >= 1 ? 0 : s.a * Math.sin(Math.PI * p) ** 0.7;
      },
      breath: (u) => (u - cur(u).t < 0.035 ? 0.75 : 0.1),
      rough: 0.06,
      tilt: 1900,
      formants: [0, 1, 2].map((n) => ({ f: slew((s) => s.v[n]! * scale, 0.035), bw: [90, 120, 190][n]!, g: [1, 0.62, 0.34][n]! })),
    });
  },
  true,
);

const flaps = variants('flap', 6, (sr, i) => {
  const dur = 0.26;
  const x = noise(sr, dur, (t) => {
    let a = pluckEnv(0.008, 0.035)(t);
    if (i % 2) a += 0.55 * pluckEnv(0.005, 0.025, 0.07)(t);
    if (i % 3 === 0) a += 0.4 * pluckEnv(0.004, 0.02, 0.12)(t);
    return a;
  });
  svf(x, sr, 'lp', points([0, 500], [0.02, 2600 + i * 150], [0.1, 900], [dur, 500]), 0.9);
  sine(x, sr, { f: (t) => 95 + 60 * Math.exp(-t / 0.03), amp: (t) => 0.4 * pluckEnv(0.006, 0.04)(t) });
  return level([fade(svf(x, sr, 'hp', 70), sr, 0, 0.05)]);
});

export const heart = variants('heart', 2, (sr, i) => {
  const x = buffer(sr, 0.42);
  const f = i ? 58 : 47;
  sine(x, sr, { f: (t) => f + (i ? 34 : 28) * Math.exp(-t / 0.05), amp: points([0, 0], [0.018, 1], [0.05, 0.75], [i ? 0.2 : 0.32, 0]), harmonics: [1, 0.3, 0.12] });
  // The muffled valve snap: what a phone speaker actually plays.
  mix(x, svf(noise(sr, 0.12, points([0, 0], [0.012, 1], [0.1, 0])), sr, 'bp', i ? 380 : 290, 0.9), sr, 0.004, 3);
  return level([svf(drive(x, 2.6), sr, 'lp', 1200)]);
}, true);

const ticks = variants('tick', 2, (sr, i) => {
  const x = buffer(sr, 0.2);
  const k = i ? 0.8 : 1;
  // An escapement is three small contacts, not one: unlock, impulse, drop.
  for (const [t, a] of [[0.001, 0.35], [0.0065, 1], [0.0155, 0.5]] as const) {
    modes(x, sr, [{ f: 2350 * k, a: 0.5 * a, d: 0.022 }, { f: 3820 * k, a: 0.36 * a, d: 0.016 }, { f: 5700 * k, a: 0.2 * a, d: 0.012 }], t);
    mix(x, svf(noise(sr, 0.006, pluckEnv(0.0001, 0.0008)), sr, 'bp', 4200 * k, 0.7), sr, t, 0.8 * a);
  }
  modes(x, sr, [{ f: 236 * k, a: 0.34, d: 0.14 }, { f: 418 * k, a: 0.24, d: 0.1 }, { f: 905 * k, a: 0.14, d: 0.05 }], 0.0065);
  return level([fade(x, sr, 0, 0.04)]);
});

const grind = variants('grind', 2, (sr) => {
  const dur = 2.2;
  const x = buffer(sr, dur);
  for (let t = 0; t < dur; t += poisson(0.02)) {
    const env = Math.sin((Math.PI * t) / dur);
    mix(x, svf(noise(sr, 0.05, pluckEnv(0.002, 0.009)), sr, 'bp', rr(180, 950), 1.6), sr, t, env * rr(0.2, 1));
  }
  return level([x]);
}, true);

export const harpNote = (kit: Kit, midi: number): AudioBuffer =>
  kit.print(`harp-${midi}`, (sr) => {
    const f = hz(midi);
    const x = pluck(sr, f, 3.4, 0.42);
    modes(x, sr, [{ f: 118, a: 0.05, d: 0.18 }, { f: 214, a: 0.04, d: 0.14 }]);
    return level([x], 0.7);
  });
export const tine = (kit: Kit, midi: number): AudioBuffer =>
  kit.print(`tine-${midi}`, (sr) => {
    const x = buffer(sr, 1.9);
    const f = hz(midi);
    modes(x, sr, [{ f, a: 0.5, d: 1.7 }, { f: f * 1.0021, a: 0.24, d: 1.5 }, { f: f * 2.003, a: 0.09, d: 0.8 }, { f: f * 6.27, a: 0.12, d: 0.22 }, { f: f * 9.1, a: 0.05, d: 0.08 }], 0.001);
    mix(x, svf(noise(sr, 0.02, pluckEnv(0.0003, 0.0015)), sr, 'bp', 3300, 1), sr, 0.0005, 0.14);
    return level([fade(x, sr, 0, 0.3)], 0.7);
  });
/** A wet finger on a glass rim. Printed low and high so it is never stretched far. */
export const glassTone = (kit: Kit, midi: number): { buf: AudioBuffer; rate: number } => {
  const base = midi < 90 ? 84 : 96;
  const buf = kit.print(`glass-${base}`, (sr) => {
    const f = hz(base);
    const [l, r] = [buffer(sr, 4.2), buffer(sr, 4.2)];
    modes(l, sr, [
      { f: f * 0.9994, a: 0.44, r: 0.12, d: 3.6, swell: 0.55 },
      { f: f * 1.0006, a: 0.12, r: 0.44, d: 3.6, swell: 0.55 },
      { f: f * 1.0032, a: 0.2, d: 3.2, swell: 0.9 },
      { f: f * 2.0015, a: 0.09, d: 2, swell: 0.4 },
      { f: f * 3.008, a: 0.035, d: 1.2, swell: 0.3 },
    ], 0, 1, r);
    return [l, r].map((x) => fade(x, sr, 0.01, 0.8));
  }, true);
  return { buf, rate: semis(midi - base) };
};
/** Dust of tiny high pings, looped. */
export const dust: Print = (kit) =>
  kit.print('dust', (sr) => {
    const pool = Array.from({ length: 36 }, () => {
      const d = rr(0.05, 0.16);
      return fade(modes(buffer(sr, d), sr, [{ f: rr(5200, 10800), a: 0.05 + 0.6 * Math.random() ** 3, d }], 0.0005), sr, 0, 0.03);
    });
    return [0, 1].map(() => strew(sr, 5.9, 13, pool, () => 1));
  });

// ---------------------------------------------------------------- sustained voices

export const saw = (kit: Kit): PeriodicWave => kit.wave('warm-saw', () => Array.from({ length: 40 }, (_, i) => 0.62 / (i + 1) ** 1.15));
const padWave = (kit: Kit): PeriodicWave => kit.wave('pad', () => [0.8, 0.34, 0.2, 0.09, 0.07, 0.03, 0.025, 0.012]);
const organWave = (kit: Kit): PeriodicWave => kit.wave('organ', () => [0.6, 0.34, 0.13, 0.26, 0.03, 0.13, 0.015, 0.1, 0.01, 0.03, 0, 0.04, 0, 0, 0, 0.03]);
const buzzWave = (kit: Kit): PeriodicWave => kit.wave('buzz', () => Array.from({ length: 22 }, (_, i) => (0.34 * (1 + 1.5 * Math.exp(-(((i - 3.2) / 2.2) ** 2)))) / (i + 1) ** 0.72));

interface NoteOptions {
  wave: PeriodicWave | 'sine';
  f: number;
  t: number;
  attack: number;
  hold: number;
  release: number;
  amp: number;
  /** Detuned copies and their spread in cents. */
  voices?: number;
  spread?: number;
  to: AudioNode;
  /** Vibrato or drift signals, in cents. */
  bend?: AudioNode[];
}
/** A held note: detuned oscillators under one slow envelope. */
export function hold(s: Scope, o: NoteOptions): void {
  const g = s.gain(0, o.to);
  const end = o.t + o.attack + o.hold + o.release;
  g.gain.setValueAtTime(0, o.t);
  // Two-stage curves: fast at first, then easing, as breath and bow do.
  g.gain.linearRampToValueAtTime(o.amp * 0.72, o.t + o.attack * 0.5);
  g.gain.linearRampToValueAtTime(o.amp, o.t + o.attack);
  g.gain.setValueAtTime(o.amp, o.t + o.attack + o.hold);
  g.gain.linearRampToValueAtTime(o.amp * 0.3, end - o.release * 0.5);
  g.gain.linearRampToValueAtTime(0, end);
  const n = o.voices ?? 2;
  for (let i = 0; i < n; i++) {
    const cents = n === 1 ? 0 : (o.spread ?? 8) * ((2 * i) / (n - 1) - 1) + rr(-1.5, 1.5);
    const osc = s.osc(o.wave, o.f, g, cents, o.t, end + 0.02);
    const bend = o.bend?.[i % o.bend.length];
    if (bend) {
      bend.connect(osc.detune);
      osc.addEventListener('ended', () => bend.disconnect(osc.detune));
    }
  }
}
/** Vibrato: an LFO in cents whose depth itself wanders, so no two singers agree. */
export function vibrato(s: Scope, f: number, cents: number): AudioNode {
  const g = s.kit.gain(0);
  s.wander(g.gain, cents * 0.35, cents, 0.4);
  s.osc('sine', f, g);
  return g;
}

/** Overlapping swells: keeps `count` colour notes in the air above whatever is held below. */
function swells(s: Scope, key: Key, o: { low: number; count: number; every: number; note: (midi: number, t: number, i: number) => void }): void {
  const colours = key.colours();
  let i = 0;
  let last = -1;
  const next = (t: number): number => {
    let c = i < o.count ? colours[i]! : pick(colours);
    if (c === last) c = colours[(colours.indexOf(c) + 1) % colours.length]!;
    last = c;
    o.note(key.root(o.low) + c, t, i++);
    // The first few come in quickly, so the chord is there as we arrive.
    return i < o.count ? rr(0.35, 0.9) : o.every * rr(0.75, 1.3);
  };
  s.every(0.02, next);
}

// ---------------------------------------------------------------- layers

function windBed({ s, rate, bright }: LayerContext, o: { body: number; gust: [number, number]; howl: number; air: number; speed: number }): void {
  const f = o.body * bright;
  const [calm, peak] = o.gust;
  // Slow gusts, with quicker turbulence riding on them.
  const swell = s.gain(1);
  const churn = s.gain(1, swell);
  s.wander(churn.gain, 0.72, 1.2, 1.7 * rate);
  const low = s.filter('bandpass', f, 0.55, s.gain(1, churn));
  const mid = s.filter('bandpass', f * 2.3, 0.9, s.gain(0.5, churn));
  const air = s.filter('highpass', 2400 * bright, 0.6, s.gain(o.air, churn));
  s.move('gust', o.speed * rate, [swell.gain, calm, peak], [low.frequency, f * 0.7, f * 1.7], [mid.frequency, f * 1.6, f * 4]);
  s.wander(low.detune, -300, 300, 0.5 * rate);
  const src = s.noise('pink', low);
  src.connect(mid);
  src.connect(air);
  // Howls: air finding edges to sing on. Narrow bands that climb and swell with their own gust.
  if (o.howl) {
    for (const [m, pan, speed] of [[1.45, -0.5, 1.25], [2.2, 0.45, 1.6], [3.1, 0, 1.05]] as const) {
      const g = s.gain(0, s.pan(pan, swell));
      const bp = s.filter('bandpass', f * m, 20, g);
      s.move('gust', o.speed * speed * rate, [g.gain, 0.05 * o.howl, o.howl * (1.9 / m)], [bp.frequency, f * m * 0.84, f * m * 1.42]);
      s.wander(bp.detune, -60, 60, 2.2);
      src.connect(bp);
    }
  }
}

function rainBed({ s, kit, bright, rate }: LayerContext, amount = 1): void {
  const drops = rainDrops(kit);
  const g = s.gain(2.6 * amount);
  s.wander(g.gain, 2 * amount, 3.2 * amount, 0.13);
  const lp = s.filter('lowpass', 15000 * bright, 0.7, g);
  s.loop(drops, lp, 1);
  s.loop(drops, s.filter('lowpass', 5200 * bright, 0.7, s.gain(0.8, g)), 0.79 * rate ** 0.3);
  const hiss = s.gain(0.16 * amount * rate ** 0.5);
  s.wander(hiss.gain, 0.11 * amount, 0.2 * amount, 0.2);
  s.noise('white', s.filter('highpass', 900, 0.7, s.filter('lowpass', 14000 * bright, 0.5, hiss)));
  // The ground under it.
  s.noise('pink', s.filter('bandpass', 420, 0.6, s.gain(0.35 * amount)));
}

function crowdBed({ s, kit, rate, bright }: LayerContext, voices: number, amount: number): void {
  const far = s.filter('lowpass', 2500 * bright, 0.7, s.gain(amount));
  for (let i = 0; i < voices; i++) {
    const g = s.gain(1, s.pan(((i * 0.618) % 1) * 1.6 - 0.8, far));
    s.wander(g.gain, 0.25, 1, 0.16);
    s.loop(talkers[i % 2]!(kit), g, (0.84 + 0.075 * i) * lerp(1, rate, 0.25));
  }
  s.noise('pink', s.filter('bandpass', 480, 0.7, s.gain(0.1 * amount)));
}

export const LAYERS: Record<LayerType, LayerDef> = {
  breeze: {
    trim: 0.633,
    wet: 0.15,
    make(c) {
      const { s, bright, rate } = c;
      windBed(c, { body: 420, gust: [0.16, 1.15], howl: 0, air: 0.35, speed: 0.3 });
      // Leaves answer the gust a moment later, in quick small flutters.
      const flutter = s.gain(0.6);
      s.wander(flutter.gain, 0.03, 1.3, 0.4 * rate, 'gust');
      const shake = s.gain(0.7, flutter);
      s.wander(shake.gain, 0.3, 1, 9 * rate);
      s.noise('white', s.filter('bandpass', 4300 * bright, 0.8, shake));
    },
  },
  wind: {
    trim: 0.884,
    wet: 0.25,
    make: (c) => windBed(c, { body: 330, gust: [0.28, 1.5], howl: 1.7, air: 0.16, speed: 0.33 }),
  },
  gale: {
    trim: 0.579,
    wet: 0.25,
    make(c) {
      const { s, bright, rate } = c;
      windBed(c, { body: 270, gust: [0.4, 1.6], howl: 5.5, air: 0.45, speed: 0.6 });
      // Buffeting: the low pressure thumps of air against the ear.
      const buffet = s.gain(0);
      s.wander(buffet.gain, 0.1, 2.6, 2.6 * rate, 'gust');
      s.noise('pink', s.filter('lowpass', 150 * bright, 0.8, buffet));
    },
  },
  rain: { trim: 0.28, wet: 0.2, make: (c) => rainBed(c) },
  storm: {
    trim: 0.383,
    wet: 0.35,
    make(c) {
      const { s, kit, rate } = c;
      rainBed(c, 0.85);
      windBed(c, { body: 250, gust: [0.3, 1.3], howl: 2.8, air: 0.12, speed: 0.45 });
      const lanes = s.lanes(3, 0.7, s.filter('lowpass', 1500, 0.7));
      s.every(rr(1.5, 4), (t) => {
        s.shot(thunderRoll(kit), t, { gain: rr(0.8, 1.7), rate: rr(0.75, 1.05), out: pick(lanes) });
        return rr(9, 19) / rate;
      });
    },
  },
  sea: {
    trim: 0.797,
    wet: 0.2,
    make({ s, bright, rate }) {
      s.noise('pink', s.filter('lowpass', 260 * bright, 0.7, s.gain(0.4)));
      // Three breakers taking turns: gather, fall, then a long hiss back down the sand.
      [-0.55, 0.5, 0].forEach((x, i) => {
        const side = s.pan(x);
        const body = s.gain(0, side);
        const lp = s.filter('lowpass', 350, 0.8, body);
        const hiss = s.gain(0, side);
        s.noise('pink', lp);
        s.noise('white', s.filter('highpass', 2300 * bright, 0.6, s.filter('lowpass', 8500 * bright, 0.6, hiss)));
        body.gain.setValueAtTime(0.12, s.t0);
        s.every(0.1 + i * 3.1, (t) => {
          const size = rr(0.6, 1);
          const gather = rr(1.7, 2.6) / rate;
          const crash = t + gather;
          body.gain.setTargetAtTime(0.5 * size, t, gather * 0.5);
          lp.frequency.setTargetAtTime(520 * bright, t, gather * 0.5);
          body.gain.setTargetAtTime(1.7 * size, crash, 0.36);
          lp.frequency.setTargetAtTime(3400 * bright * size, crash, 0.42);
          body.gain.setTargetAtTime(0.1, crash + 1.1, 1);
          lp.frequency.setTargetAtTime(420 * bright, crash + 1, 0.95);
          hiss.gain.setTargetAtTime(0.3 * size, crash + 0.25, 0.45);
          hiss.gain.setTargetAtTime(0.1 * size, crash + 1.5, 0.8);
          hiss.gain.setTargetAtTime(0, crash + 3, 1);
          return rr(8, 11.5) / rate;
        });
      });
    },
  },
  stream: {
    trim: 1.31,
    wet: 0.2,
    make({ s, kit, bright, rate }) {
      const talk = waterTexture(kit, 'stream', { lo: 420, hi: 2700, runs: 14, run: 9 });
      s.loop(talk, s.filter('lowpass', 5200 * bright, 0.7, s.gain(1)), rate ** 0.4);
      s.loop(talk, s.filter('lowpass', 3000 * bright, 0.7, s.gain(0.7)), 0.71 * rate ** 0.4);
      const rush = s.gain(0.2);
      s.wander(rush.gain, 0.1, 0.24, 2.3 * rate);
      const bp = s.filter('bandpass', 850 * bright, 0.7, rush);
      s.wander(bp.frequency, 600 * bright, 1250 * bright, 1.7 * rate);
      s.noise('pink', bp);
      s.noise('white', s.filter('highpass', 3600, 0.7, s.gain(0.012)));
    },
  },
  fountain: {
    trim: 1.17,
    wet: 0.35,
    make({ s, kit, bright, rate }) {
      const splash = waterTexture(kit, 'fountain', { lo: 900, hi: 4600, runs: 24, run: 4 });
      s.loop(splash, s.gain(1.7), rate ** 0.4);
      s.loop(splash, s.gain(1.3), 1.27 * rate ** 0.4);
      // The jet breaks into sheets that slap the surface unevenly.
      const jet = s.gain(0.1);
      s.wander(jet.gain, 0.05, 0.19, 9 * rate, 'gust');
      s.noise('white', s.filter('bandpass', 5200 * bright, 0.55, jet));
      const slap = s.gain(0.3);
      s.wander(slap.gain, 0.12, 0.42, 7 * rate, 'gust');
      // The stone basin answers underneath.
      const src = s.noise('pink', s.filter('bandpass', 390, 1.8, slap));
      src.connect(s.filter('bandpass', 1500 * bright, 0.7, slap));
    },
  },
  drip: {
    trim: 1.35,
    wet: 1,
    make({ s, kit, bright, rate }) {
      const drops = Array.from({ length: 6 }, (_, i) =>
        kit.print(`drip-${i}`, (sr) => {
          const x = buffer(sr, 0.35);
          const f = 620 + i * 170;
          mix(x, svf(noise(sr, 0.01, pluckEnv(0.0002, 0.0009)), sr, 'bp', 3800, 0.8), sr, 0, 0.35);
          bubble(x, sr, 0.012, f, 1, false, 9);
          if (i % 2) bubble(x, sr, rr(0.09, 0.13), f * 1.42, 0.35, false, 7);
          return level([fade(x, sr, 0, 0.05)]);
        }),
      );
      const lanes = s.lanes(4, 0.75);
      s.noise('pink', s.filter('lowpass', 300, 0.7, s.gain(0.035)));
      for (const [i, every] of [2.1, 3.3, 5.3].entries()) {
        s.every(0.2 + i * 0.6, (t) => {
          s.shot(drops[(i * 2 + Math.floor(Math.random() * 2)) % 6]!, t, { gain: rr(0.3, 1), rate: rr(0.94, 1.07) * lerp(0.85, 1.15, bright / 2), out: lanes[(i + 1) % 4] });
          return (every * rr(0.55, 1.4)) / rate;
        });
      }
    },
  },
  fire: {
    trim: 1.44,
    wet: 0.12,
    make({ s, kit, bright, rate }) {
      const roar = s.gain(0.5);
      s.wander(roar.gain, 0.22, 0.75, 1.9 * rate);
      const low = s.filter('bandpass', 130 * bright, 0.7, roar);
      s.wander(low.frequency, 95 * bright, 210 * bright, 2.7 * rate);
      const src = s.noise('pink', low);
      const flap = s.gain(0.32);
      s.wander(flap.gain, 0.04, 0.5, 5.5 * rate, 'gust');
      src.connect(s.filter('bandpass', 420 * bright, 0.8, flap));
      s.loop(fizz(kit), s.filter('lowpass', 9000 * bright, 0.7, s.gain(0.95)), 0.9 * rate ** 0.3);
      fireGrains(s, kit, 10 * rate, 1, bright);
    },
  },
  embers: {
    trim: 1.54,
    wet: 0.2,
    make({ s, kit, bright, rate }) {
      const glow = s.gain(0.1);
      s.wander(glow.gain, 0.08, 0.24, 0.7);
      s.noise('pink', s.filter('bandpass', 170 * bright, 0.6, glow));
      s.loop(fizz(kit), s.filter('bandpass', 4600 * bright, 0.7, s.gain(0.8)), 0.55);
      fireGrains(s, kit, 2.6 * rate, 0.6, bright * 1.15);
    },
  },
  crickets: {
    trim: 0.371,
    wet: 0.15,
    make({ s, kit, bright, rate }) {
      const lanes = s.lanes(4, 0.85, visits(s, 0.65, { first: [1.5, 4], stay: [4, 9], gap: [7, 16], rise: 2, fall: 3 }));
      [0.62, 0.71, 0.83, 1.02].forEach((period, i) => {
        const near = [1, 0.55, 0.7, 0.35][i]!;
        const pitch = [1, 0.97, 1.05, 1.02][i]! * lerp(0.92, 1.08, bright / 2);
        let left = 5 + Math.floor(Math.random() * 14);
        s.every(0.1 + rr(0, 1.2), (t) => {
          s.shot(cricketChirp[i % 3]!(kit), t, { gain: near * rr(0.8, 1), rate: pitch, out: lanes[(i * 3) % 4], minor: true });
          if (--left > 0) return (period / rate) * rr(0.97, 1.03);
          left = 6 + Math.floor(Math.random() * 20);
          return rr(1.2, 4);
        });
      });
      nightTrill(s, kit, 0.07);
    },
  },
  birdsong: {
    trim: 0.257,
    wet: 0.35,
    make({ s, kit, bright, rate }) {
      const lanes = s.lanes(5, 0.9);
      const far = s.filter('lowpass', 3800, 0.7, s.gain(0.5));
      // Each bird keeps to its own perch and its own song, and leaves room for the others.
      [0, 5, 1, 3, 6, 2, 4].forEach((b, i) => {
        const near = i < 4;
        s.every(i * 0.7 + rr(0.1, 1.2), (t) => {
          const again = Math.random() < 0.4;
          const rateB = rr(0.96, 1.04) * lerp(0.9, 1.1, bright / 2);
          s.shot(birds[b]!(kit), t, { gain: near ? rr(0.45, 1) : rr(0.3, 0.7), rate: rateB, out: near ? lanes[(i * 2) % 5] : far, minor: !near });
          if (again) s.shot(birds[b]!(kit), t + rr(1.9, 2.4), { gain: rr(0.3, 0.7), rate: rateB, out: near ? lanes[(i * 2) % 5] : far, minor: true });
          return (rr(4.5, 11) + (again ? 2 : 0)) / rate;
        });
      });
    },
  },
  forest: {
    trim: 0.821,
    wet: 0.4,
    make(c) {
      const { s, kit, bright, rate } = c;
      windBed(c, { body: 480, gust: [0.07, 0.4], howl: 0, air: 0.4, speed: 0.27 });
      const leaves = s.gain(0.3);
      s.wander(leaves.gain, 0.03, 0.85, 0.35 * rate, 'gust');
      const shake = s.gain(0.8, leaves);
      s.wander(shake.gain, 0.3, 1, 7);
      s.noise('white', s.filter('bandpass', 3400 * bright, 0.7, shake));
      const lanes = s.lanes(4, 0.9);
      const far = s.filter('lowpass', 3400, 0.7, s.gain(0.8));
      s.every(rr(0.5, 2), (t) => {
        s.shot(pick(birds)(kit), t, { gain: rr(0.2, 0.55), rate: rr(0.85, 1), out: Math.random() < 0.5 ? far : pick(lanes) });
        return rr(2.2, 6.5) / rate;
      });
      // A woodpecker, somewhere.
      const peck = kit.print('peck', (sr) => {
        const x = buffer(sr, 0.08);
        modes(x, sr, [{ f: 830, a: 0.6, d: 0.05 }, { f: 1290, a: 0.5, d: 0.035 }, { f: 2240, a: 0.3, d: 0.02 }], 0.0005);
        return level([x]);
      });
      s.every(rr(4, 9), (t) => {
        const n = 11 + Math.floor(Math.random() * 5);
        const out = pick(lanes);
        for (let i = 0; i < n; i++) s.shot(peck, t + i * 0.052 * (1 - i * 0.008), { gain: 0.32 * Math.sin((Math.PI * (i + 1.5)) / (n + 2)), out, lp: 2600, minor: true });
        return rr(11, 24) / rate;
      });
    },
  },
  night: {
    trim: 1.14,
    wet: 0.3,
    make(c) {
      const { s, kit, rate, bright } = c;
      windBed(c, { body: 260, gust: [0.12, 0.42], howl: 0.2, air: 0.05, speed: 0.2 });
      nightTrill(s, kit, 0.1);
      const lanes = s.lanes(3, 0.85, s.filter('lowpass', 5200 * bright, 0.7, s.gain(0.34)));
      [0.92, 1.27].forEach((period, i) => {
        let left = 4;
        s.every(rr(0.2, 1.5), (t) => {
          s.shot(cricketChirp[i]!(kit), t, { gain: rr(0.5, 1), rate: 0.93 + i * 0.05, out: lanes[i * 2], minor: true });
          if (--left > 0) return (period / rate) * rr(0.96, 1.05);
          left = 3 + Math.floor(Math.random() * 7);
          return rr(2, 6);
        });
      });
    },
  },

  pad: {
    trim: 0.36,
    wet: 0.5,
    make({ s, kit, key, rate, bright }) {
      const lp = s.filter('lowpass', 1100 * bright, 0.8);
      s.wander(lp.frequency, 650 * bright, 1700 * bright, 0.09);
      const lanes = s.lanes(3, 0.55, lp);
      const root = key.root(43);
      const bend = [vibrato(s, 0.23, 5), vibrato(s, 0.31, 5)];
      for (const [m, a] of [[root, 0.15], [root + key.fifth, 0.11]] as const) {
        const g = s.gain(a, lp);
        s.wander(g.gain, a * 0.6, a, 0.12);
        for (const cents of [-2.2, 0.2, 2.9]) bend[cents > 0 ? 1 : 0]!.connect(s.osc(padWave(kit), hz(m), g, cents).detune);
      }
      swells(s, key, {
        low: 43,
        count: 3,
        every: 4.6 / rate,
        note: (m, t, i) => hold(s, { wave: padWave(kit), f: hz(m), t, attack: 2.6, hold: rr(2, 4), release: 4.2, amp: 0.17, voices: 3, spread: 8, bend, to: lanes[i % 3]! }),
      });
    },
  },
  choir: {
    trim: 0.892,
    wet: 0.75,
    make({ s, kit, key, rate, bright }) {
      const mouth = choirMouth(s, bright);
      const sides = s.lanes(2, 0.4, mouth);
      const bend = [vibrato(s, 5.1, 16), vibrato(s, 5.62, 14), vibrato(s, 4.73, 17), vibrato(s, 5.93, 11)];
      const root = key.root(48);
      let k = 0;
      const sing = (m: number, t: number, amp: number): void =>
        hold(s, { wave: saw(kit), f: hz(m), t, attack: 1.7, hold: rr(2.4, 4), release: 2.9, amp, voices: 4, spread: 13, bend, to: sides[k++ % 2]! });
      s.every(0.02, (t) => {
        sing(root, t, 0.24);
        return rr(5, 5.6);
      });
      s.every(0.25, (t) => {
        sing(root + key.fifth, t, 0.18);
        return rr(4.9, 5.8);
      });
      swells(s, key, { low: 48, count: 2, every: 3.4 / rate, note: (m, t) => sing(m, t, 0.17) });
    },
  },
  drone: {
    trim: 0.371,
    wet: 0.3,
    make({ s, kit, key, rate, bright }) {
      const wave = kit.wave('drone', () => [0.7, 0.5, 0.32, 0.26, 0.12, 0.16, 0.07, 0.06, 0.05, 0.03, 0.02, 0.02]);
      const lp = s.filter('lowpass', 420 * bright, 1.1);
      s.wander(lp.frequency, 230 * bright, 820 * bright, 0.12 * rate);
      const root = key.root(33);
      for (const [m, a, beat] of [[root, 0.42, 3.2], [root + key.fifth, 0.2, 2.6], [root + 12, 0.22, 2.1]] as const) {
        const g = s.gain(a, lp);
        s.wander(g.gain, a * 0.45, a, 0.17 * rate);
        s.osc(wave, hz(m), g, -beat);
        s.osc(wave, hz(m), g, beat);
      }
    },
  },
  shimmer: {
    trim: 0.72,
    wet: 0.8,
    make({ s, kit, key, rate, bright }) {
      const lanes = s.lanes(5, 0.9);
      const twinkle = s.gain(0.2);
      s.wander(twinkle.gain, 0.03, 0.4, 0.5, 'gust');
      s.loop(dust(kit), twinkle, 0.9);
      const air = s.gain(0.012);
      s.wander(air.gain, 0.003, 0.02, 0.3);
      s.noise('white', s.filter('highpass', 7000, 0.7, air));
      const root = key.root(74 + Math.round((bright - 1) * 6));
      s.every(0.02, (t) => {
        const m = root + key.sweet(Math.floor(Math.random() * 9));
        const { buf, rate: r } = glassTone(kit, m);
        s.shot(buf, t, { gain: rr(0.25, 0.8) * semis((84 - m) * 0.4), rate: r, out: pick(lanes) });
        return rr(0.45, 1.7) / rate;
      });
    },
  },
  harp: {
    trim: 1.28,
    wet: 0.5,
    make({ s, kit, key, rate, bright }) {
      const lp = s.filter('lowpass', 4200 * bright, 0.7);
      const lanes = s.lanes(5, 0.5, lp);
      const root = key.root(55);
      const play = (m: number, t: number, gain: number): void => s.shot(harpNote(kit, m), t, { gain, out: lanes[Math.round(clamp((m - 48) / 36) * 4)] });
      s.every(0.15, (t) => {
        const up = Math.random() < 0.68;
        const n = 3 + Math.floor(Math.random() * 4);
        const from = Math.floor(rr(0, 4));
        const step = rr(0.17, 0.33) / rate ** 0.5;
        if (Math.random() < 0.6) play(root - 12 + (Math.random() < 0.3 ? key.fifth : 0), t, 0.8);
        let u = t;
        for (let i = 0; i < n; i++) {
          const d = up ? from + i : from + n - 1 - i;
          play(root + key.sweet(d + (i === n - 1 && up ? 1 : 0)), u, rr(0.4, 0.62) + 0.25 * Math.sin((Math.PI * (i + 1)) / (n + 1)));
          // A hand slows as it reaches the last string.
          u += step * (1 + 0.09 * i) * rr(0.94, 1.07);
        }
        return u - t + rr(1.4, 3.6) / rate;
      });
    },
  },
  organ: {
    trim: 0.554,
    wet: 0.8,
    make({ s, kit, key, rate, bright }) {
      const lp = s.filter('lowpass', 3400 * bright, 0.7);
      // Tremulant: a shallow, steady shiver on the manuals only.
      const trem = s.gain(0.92, lp);
      const depth = kit.gain(0.05);
      depth.connect(trem.gain);
      s.osc('sine', 5.3, depth);
      const sides = s.lanes(2, 0.35, trem);
      const bellows = s.gain(0.05);
      s.noise('pink', s.filter('bandpass', 1900, 0.6, bellows));
      const root = key.root(48);
      s.osc(organWave(kit), hz(root - 12), s.gain(0.17, lp));
      const road = [0, 3, 5, 3, 0, 4, 5, 1];
      let step = 0;
      let last = [root, root + 4, root + 7];
      s.every(0.02, (t) => {
        const len = rr(6.5, 9) / rate;
        const chord = key.triad(road[step++ % road.length]!).map((n) => root + n);
        // Move each voice to the nearest chord tone, as hands on a manual would.
        const free = [...chord];
        last = last.map((v) => {
          let best = 0;
          let near = Infinity;
          free.forEach((c, i) => {
            for (const o of [-12, 0, 12]) if (Math.abs(c + o - v) < Math.abs(near)) [near, best] = [c + o - v, i];
          });
          free.splice(best, 1);
          return v + near;
        });
        last.forEach((m, i) => hold(s, { wave: organWave(kit), f: hz(m), t: t + i * 0.03, attack: 0.16, hold: len - 0.1, release: 0.5, amp: 0.15, voices: 2, spread: 3.5, to: sides[i % 2]! }));
        s.shot(pant[0]!(kit), t, { gain: 0.05, rate: 1.7 });
        return len;
      });
    },
  },
  strings: {
    trim: 0.303,
    wet: 0.55,
    make({ s, kit, key, rate, bright }) {
      const out = s.filter('peaking', 1150, 1.2);
      out.gain.value = 3;
      const lp = s.filter('lowpass', 1900 * bright, 0.7, out);
      s.wander(lp.frequency, 1300 * bright, 2600 * bright, 0.2);
      const lanes = s.lanes(4, 0.6, s.filter('highpass', 150, 0.7, lp));
      const bend = [vibrato(s, 5.5, 13), vibrato(s, 5.95, 11), vibrato(s, 5.15, 14)];
      const rosin = s.gain(0.03);
      s.wander(rosin.gain, 0.01, 0.06, 0.4);
      s.noise('white', s.filter('bandpass', 3300, 0.8, rosin));
      const root = key.root(48);
      let k = 0;
      const bow = (m: number, t: number, amp: number): void =>
        hold(s, { wave: saw(kit), f: hz(m), t, attack: rr(1.2, 1.9), hold: rr(1.2, 2.6), release: 1.9, amp, voices: 3, spread: 9, bend, to: lanes[k++ % 4]! });
      s.every(0.02, (t) => {
        bow(root, t, 0.3);
        return rr(3.6, 4.2);
      });
      s.every(0.3, (t) => {
        bow(root + key.fifth, t, 0.2);
        return rr(3.4, 4.3);
      });
      swells(s, key, { low: 48, count: 2, every: 2.7 / rate, note: (m, t) => bow(m, t, 0.22) });
    },
  },
  musicbox: {
    trim: 0.757,
    wet: 0.4,
    make({ s, kit, key, rate, bright }) {
      const lp = s.filter('lowpass', 7000 * bright, 0.7);
      const lanes = s.lanes(4, 0.4, lp);
      const root = key.root(72);
      const beat = 0.4 / rate;
      let motif: (number | null)[] = [];
      let play = 0;
      let i = 0;
      s.every(0.3, (t) => {
        if (i >= motif.length || !motif.length) {
          i = 0;
          if (play++ % 3 === 0) {
            // A new eight-note tune that starts and ends at home.
            let d = pick([2, 3, 4]);
            motif = Array.from({ length: 8 }, (_, n) => {
              if (n === 7) return 0;
              if (Math.random() < 0.18) return null;
              d = clamp(d + pick([-2, -1, -1, 1, 1, 2]), -1, 7);
              return d;
            });
          } else motif = motif.map((n, k) => (n !== null && k > 1 && k < 6 && Math.random() < 0.25 ? n + pick([-1, 1]) : n));
        }
        const d = motif[i]!;
        const slow = 1 + 0.35 * (i / 8) ** 4 * (play % 3 === 0 ? 1.6 : 1);
        if (d !== null) {
          const m = root + key.sweet(d);
          s.shot(tine(kit, m), t + rr(0, 0.012), { gain: rr(0.6, 0.85), out: lanes[i % 4] });
          if (i % 4 === 0) s.shot(tine(kit, root - 12 + (i ? key.fifth : 0)), t + 0.012, { gain: 0.5, out: lanes[1] });
        }
        i++;
        return beat * slow + (i >= motif.length ? beat * (play % 3 === 0 ? 5 : 2) : 0);
      });
    },
  },
  heartbeat: {
    trim: 0.613,
    wet: 0.15,
    make({ s, kit, rate, bright }) {
      const lp = s.filter('lowpass', 1000 * bright, 0.7);
      s.every(0.1, (t) => {
        const g = rr(0.9, 1);
        s.shot(heart[0]!(kit), t, { gain: g, out: lp });
        s.shot(heart[1]!(kit), t + 0.3 / rate ** 0.35, { gain: g * 0.62, out: lp });
        return (1.06 / rate) * rr(0.975, 1.025);
      });
    },
  },

  gallop: {
    trim: 1.43,
    wet: 0.12,
    make({ s, kit, rate, bright }) {
      // Hind foot, diagonal pair, leading fore … then all four feet are off the ground.
      const gait = [
        { at: 0, g: 0.7, lane: 0 },
        { at: 0.21, g: 0.78, lane: 1, pair: true },
        { at: 0.43, g: 1, lane: 2 },
      ];
      const ground = s.filter('lowpass', 3600 * bright, 0.7);
      const lanes = s.lanes(3, 0.28, ground);
      const tack = s.pan(0.12);
      const nose = s.pan(-0.1);
      const wind = s.gain(0.12);
      s.wander(wind.gain, 0.06, 0.16, 1.9);
      s.noise('pink', s.filter('bandpass', 620 * bright, 0.6, wind));
      const stride = 0.56 / rate;
      s.every(0.08, (t) => {
        const effort = rr(0.86, 1);
        for (const h of gait) {
          const when = t + h.at * stride + rr(-0.006, 0.006);
          s.shot(pick(hooves)(kit), when, { gain: h.g * effort * rr(0.88, 1), rate: rr(0.93, 1.06), out: lanes[h.lane] });
          if (h.pair) s.shot(pick(hooves)(kit), when + rr(0.012, 0.024), { gain: 0.45 * effort, rate: rr(1.02, 1.14), out: lanes[0], minor: true });
        }
        s.shot(pick(jingles)(kit), t + 0.45 * stride, { gain: rr(0.1, 0.2), rate: rr(0.94, 1.08), out: tack, minor: true });
        if (Math.random() < 0.6) s.shot(pick(jingles)(kit), t + 0.03, { gain: rr(0.03, 0.07), out: tack, minor: true });
        // A galloping horse breathes once a stride, out as the forefoot lands.
        s.shot(pick(pant)(kit), t + 0.5 * stride, { gain: rr(0.13, 0.22), rate: rr(0.94, 1.08) * rate ** 0.4, out: nose, minor: true });
        return stride * rr(0.985, 1.015);
      });
    },
  },
  march: {
    trim: 1.95,
    wet: 0.25,
    make({ s, kit, rate, bright }) {
      const lp = s.filter('lowpass', 4800 * bright, 0.7);
      const lanes = s.lanes(3, 0.5);
      let foot = 0;
      s.every(0.05, (t) => {
        const left = foot++ % 2 === 0;
        s.shot(marchSteps[(left ? 0 : 1) + 2 * Math.floor(Math.random() * 2)]!(kit), t, { gain: (left ? 1 : 0.82) * rr(0.92, 1), rate: rr(0.97, 1.03), out: lp });
        for (let i = 0; i < 2; i++) s.shot(pick(jingles)(kit), t + rr(0.03, 0.12), { gain: rr(0.03, 0.09), rate: rr(0.6, 0.85), out: pick(lanes), minor: true });
        return (0.56 / rate) * rr(0.99, 1.01);
      });
    },
  },
  hammering: {
    trim: 2.4,
    wet: 0.3,
    make({ s, kit, rate, bright }) {
      const lp = s.filter('lowpass', 9000 * bright, 0.7);
      const bench = s.lanes(2, 0.12, lp);
      s.noise('pink', s.filter('lowpass', 420, 0.7, s.gain(0.03)));
      let left = 5;
      s.every(0.25, (t) => {
        const accent = left % 3 === 0;
        s.shot(hammers[accent ? 3 : Math.floor(Math.random() * 3)]!(kit), t, { gain: accent ? 1 : rr(0.5, 0.75), rate: rr(0.99, 1.012), out: pick(bench) });
        if (--left > 0) return (0.52 / rate) * rr(0.94, 1.06);
        left = 4 + Math.floor(Math.random() * 5);
        // He stops to blow the dust away and look.
        s.shot(pick(pant)(kit), t + 0.75, { gain: 0.05, rate: 0.9 });
        return rr(1.6, 2.9) / rate;
      });
    },
  },
  crowd: { trim: 1.21, wet: 0.4, make: (c) => crowdBed(c, 7, 1) },
  market: {
    trim: 1.57,
    wet: 0.3,
    make(c) {
      const { s, kit, rate } = c;
      crowdBed(c, 5, 0.9);
      const lanes = s.lanes(5, 0.9);
      const knock = kit.print('knock', (sr) => {
        const x = buffer(sr, 0.3);
        modes(x, sr, [{ f: 148, a: 0.6, d: 0.16 }, { f: 296, a: 0.5, d: 0.11 }, { f: 517, a: 0.35, d: 0.08 }, { f: 930, a: 0.2, d: 0.04 }], 0.001);
        mix(x, svf(noise(sr, 0.03, pluckEnv(0.0005, 0.005)), sr, 'bp', 1400, 0.7), sr, 0, 0.8);
        return level([x]);
      });
      // Crates, purses, buckles, and someone walking past.
      s.every(0.4, (t) => {
        const lane = pick(lanes);
        const what = Math.random();
        if (what < 0.4) for (let i = 0; i < 1 + Math.random() * 2; i++) s.shot(knock, t + i * rr(0.16, 0.3), { gain: rr(0.25, 0.6), rate: rr(0.75, 1.35), out: lane, minor: true });
        else if (what < 0.72) for (let i = 0; i < 2 + Math.random() * 3; i++) s.shot(pick(jingles)(kit), t + i * rr(0.07, 0.13), { gain: rr(0.14, 0.34), rate: rr(0.75, 1.1), out: lane, minor: true });
        else for (let i = 0; i < 5; i++) s.shot(pick(hooves)(kit), t + i * 0.46, { gain: 0.11 + 0.025 * i, rate: 1.5, out: lanes[clamp(i, 0, 4)], lp: 1800, minor: true });
        return rr(0.4, 1.5) / rate;
      });
    },
  },
  cloth: {
    trim: 1.42,
    wet: 0.15,
    make({ s, kit, rate, bright }) {
      const lp = s.filter('lowpass', 4200 * bright, 0.7);
      const lanes = s.lanes(3, 0.4, lp);
      // Silk hiss between the snaps.
      const rustle = s.gain(0.1);
      s.wander(rustle.gain, 0.02, 0.24, 6.5 * rate, 'gust');
      s.noise('pink', s.filter('bandpass', 2100 * bright, 0.7, rustle));
      let gust = 0.6;
      let left = 6;
      s.every(0.1, (t) => {
        if (--left <= 0) {
          gust = Math.random();
          left = 4 + Math.floor(Math.random() * 10);
        }
        s.shot(pick(flaps)(kit), t, { gain: lerp(0.28, 1, gust) * rr(0.6, 1), rate: rr(0.8, 1.15) * lerp(0.85, 1.15, gust), out: pick(lanes), minor: true });
        return (lerp(0.42, 0.13, gust) * rr(0.7, 1.35)) / rate;
      });
    },
  },
  rumble: {
    trim: 0.968,
    wet: 0.2,
    make({ s, kit, rate, bright }) {
      const deep = s.gain(1.5);
      s.wander(deep.gain, 0.8, 2.2, 0.5 * rate);
      const src = s.noise('pink', s.filter('lowpass', 95 * bright, 0.9, deep));
      const body = s.gain(0.5);
      s.wander(body.gain, 0.3, 2.4, 1.4 * rate, 'gust');
      src.connect(s.filter('bandpass', 270 * bright, 0.8, body));
      const lanes = s.lanes(3, 0.6);
      s.every(rr(0.5, 2), (t) => {
        s.shot(pick(grind)(kit), t, { gain: rr(0.3, 0.8), rate: rr(0.6, 1), out: pick(lanes), minor: true });
        return rr(2.2, 5) / rate;
      });
    },
  },
  bees: {
    trim: 0.555,
    wet: 0.12,
    make({ s, kit, rate, bright }) {
      const wave = buzzWave(kit);
      // Now and then a few bees come by, look at the flowers and are gone. Most of the time the garden is quiet.
      const here = visits(s, 0.6, { first: [5, 11], stay: [1.5, 4.5], gap: [13, 27], rise: 2.6, fall: 3.2 });
      const tone = s.filter('lowpass', 3400 * bright, 0.8, s.filter('highpass', 190, 0.7, here));
      [208, 247, 221].forEach((f, i) => {
        const place = kit.pan(0, tone);
        const near = s.gain(0, place);
        const o = s.osc(wave, f, near);
        // Coming closer is louder and a touch sharper; leaving, it falls away in pitch.
        s.move('gust', (0.75 + i * 0.09) * rate, [near.gain, 0.012, 0.62], [o.detune, -160, 260]);
        s.wander(o.detune, -170, 170, 2.4 * rate);
        s.wander(o.detune, -34, 34, 19);
        if ('pan' in place) s.wander((place as StereoPannerNode).pan, -0.95, 0.95, 0.6 * rate);
      });
    },
  },
  clock: {
    trim: 1.51,
    wet: 0.35,
    make({ s, kit, rate, bright }) {
      const lp = s.filter('lowpass', 6500 * bright, 0.7);
      let n = 0;
      s.every(0.2, (t) => {
        s.shot(ticks[n++ % 2]!(kit), t, { gain: n % 2 ? 0.9 : 0.75, out: lp });
        return 1 / rate;
      });
    },
  },
};

// ---------------------------------------------------------------- shared parts

/** Vowel shaping for sawtooth singers: five formants that drift between "ooh" and "aah". */
export function choirMouth(s: Scope, bright: number, to: AudioNode = s.out): AudioNode {
  const input = s.kit.filter('highpass', 210, 0.7);
  for (const [ooh, aah, q, g] of [[350, 720, 6, 1], [760, 1150, 9, 0.85], [2450, 2700, 12, 0.5], [3150, 3300, 14, 0.34]] as const) {
    const f = s.filter('bandpass', aah, q, s.gain(g * (ooh > 2000 ? bright : bright ** -0.25), to));
    s.wander(f.frequency, ooh, aah, 0.14);
    input.connect(f);
  }
  // A little chest below the first formant.
  input.connect(s.filter('lowpass', 280, 0.7, s.gain(0.09, to)));
  // Breath through the same mouth.
  const breath = s.gain(0.07, input);
  s.noise('white', breath);
  return input;
}

function nightTrill(s: Scope, kit: Kit, amount: number): void {
  const here = visits(s, 0.5, { first: [4, 9], stay: [3, 7], gap: [9, 20], rise: 3, fall: 4 });
  [[1, -0.7, 0.8], [0.934, 0.65, 1], [1.071, 0.1, 0.5]].forEach(([rate, pan, a]) => {
    const g = s.gain(0, s.pan(pan!, here));
    s.wander(g.gain, 0, 1.4 * amount * a!, 0.3, 'gust');
    s.loop(trill(kit), g, rate);
  });
}

/** Crackles arrive in bursts, as sap boils: a Poisson process whose rate keeps changing its mind. */
function fireGrains(s: Scope, kit: Kit, density: number, loud: number, bright: number): void {
  const lanes = s.lanes(4, 0.55, s.filter('lowpass', 9000 * bright, 0.7));
  let heat = 1;
  let left = 8;
  s.every(0.05, (t) => {
    if (--left < 0) {
      heat = Math.random() ** 1.5 * 2.2 + 0.15;
      left = 3 + Math.floor(Math.random() * 14);
    }
    const g = (0.08 + 0.92 * Math.random() ** 4) * loud;
    s.shot(pick(crackles)(kit), t, { gain: g, rate: rr(0.75, 1.3), out: pick(lanes), minor: g < 0.2 });
    if (Math.random() < 0.05) s.shot(pick(pops)(kit), t + 0.03, { gain: rr(0.4, 0.9) * loud, rate: rr(0.85, 1.2), out: pick(lanes) });
    return Math.min(1.5, poisson(1 / (density * heat)));
  });
}

/** A distant roll of thunder. Shared with the `thunder` event. */
export function thunderRoll(kit: Kit): AudioBuffer {
  return kit.print(
    'thunder-far',
    (sr) => {
      const dur = 7.5;
      const peals = Array.from({ length: 6 }, (_, i) => ({ t: 0.02 + i * rr(0.5, 0.85), a: rr(0.45, 1) * (i ? 1 - i * 0.1 : 0.6), d: rr(0.45, 1.05) }));
      const env = (t: number): number => {
        let a = 0;
        for (const p of peals) if (t > p.t) a += p.a * (1 - Math.exp(-(t - p.t) / 0.22)) * Math.exp(-(t - p.t) / p.d);
        return a * clamp((dur - t) / 2);
      };
      return level([0, 1].map(() => {
        const wob = Array.from({ length: 80 }, () => rr(0.35, 1));
        const x = noise(sr, dur, (t) => {
          const p = t * 9;
          const i = Math.floor(p);
          return env(t) * lerp(wob[i % 80]!, wob[(i + 1) % 80]!, p - i);
        });
        svf(x, sr, 'lp', (t) => 130 + 480 * Math.exp(-t / 1.8), 0.7);
        svf(x, sr, 'lp', (t) => 420 + 1100 * Math.exp(-t / 1.4), 0.6);
        svf(x, sr, 'hp', 32);
        return drive(level([x], 2.1)[0]!, 1);
      }));
    },
    true,
  );
}
