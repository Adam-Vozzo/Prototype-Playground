/** Foil, card and star: everything the hands touch, close to the ear. In D, like the room it happens in. */
import type { Sound, Suit } from '../contracts';
import { type Samples, bubble, buffer, clamp, fade, lerp, level, mix, modes, noise, pluckEnv, points, rr, semis, sine, strew, svf } from './dsp';
import { bellAt, bladePrint, coinPrint, drumPrint, rattle, tubeAt } from './events';
import { type Kit, Scope, type ShotOptions } from './kit';
import { choirMouth, dust, glassTone, hold, saw, tine, vibrato } from './layers';
import { hz, Key } from './music';

type Make = (sr: number, i: number) => Samples | Samples[];
const tk = (sr: number, f: number, decay: number, q = 0.8): Samples => fade(svf(noise(sr, decay * 8 + 0.002, pluckEnv(0.00015, decay)), sr, 'bp', f, q), sr, 0, decay);

// ---------------------------------------------------------------- prints

/** A nail over one crimped foil edge: two or three ridges, a millisecond or two apart. */
const foilTick: Make = (sr, i) => {
  const light = i >= 6;
  const x = buffer(sr, 0.055);
  const ridges = light ? 2 : 3;
  let t = 0.0006;
  for (let r = 0; r < ridges; r++) {
    mix(x, tk(sr, rr(4800, 8800), rr(0.0002, 0.0005), 0.9), sr, t, (r === 0 ? 1 : rr(0.35, 0.75)) * 1.3);
    t += rr(0.0011, 0.0029);
  }
  // The foil film shivers after the nail has gone.
  mix(x, svf(noise(sr, 0.03, pluckEnv(0.0008, light ? 0.0024 : 0.0046)), sr, 'bp', rr(3300, 4700), 1.3), sr, 0.0012, light ? 0.3 : 0.42);
  // Finger and card behind it.
  modes(x, sr, [{ f: rr(1050, 1350), a: 0.16, d: 0.016 }, { f: rr(1900, 2300), a: 0.13, d: 0.011 }], 0.0008, light ? 0.45 : 1);
  if (!light) modes(x, sr, [{ f: rr(300, 380), a: 0.075, d: 0.02 }], 0.0008);
  return level([fade(svf(x, sr, 'hp', 260), sr, 0, 0.012)]);
};
/** Crushed-foil texture for tearing: `rate` crackles a second, loud ones rare, folded into a loop. */
const foilTexture = (kit: Kit, name: string, rate: number, sharp: number): AudioBuffer =>
  kit.print(name, (sr) => {
    const pool = Array.from({ length: 64 }, () => {
      const g = noise(sr, 0.007, pluckEnv(0.00015, rr(0.0003, 0.0012)));
      modes(g, sr, [{ f: rr(2600, 7600), a: 0.35, d: 0.007 }]);
      return fade(svf(g, sr, 'hp', 1300), sr, 0, 0.002);
    });
    return [0, 1].map(() => strew(sr, 1.9, rate, pool, () => 0.06 + 0.94 * Math.random() ** sharp));
  });
/** Material dragged over an edge: noise that catches and lets go. */
const fibre = (kit: Kit): AudioBuffer =>
  kit.print('fibre', (sr) =>
    [0, 1].map(() => {
      const x = noise(sr, 1.7);
      const step = Math.floor(sr / 170);
      let a = 0.5;
      let b = 0.5;
      const first = a;
      for (let i = 0; i < x.length; i++) {
        const k = i % step;
        if (!k) {
          a = b;
          b = i + step * 2 > x.length ? first : 0.15 + 0.85 * Math.random() ** 1.7;
        }
        x[i]! *= a + ((b - a) * k) / step;
      }
      return x;
    }),
  );
const lift: Make = (sr, i) => {
  const d = 0.44;
  const x = noise(sr, d, points([0, 0], [0.04, 0.3], [0.17, 0.5], [0.25, 0.16], [d, 0]));
  svf(x, sr, 'bp', points([0, 1700], [0.2, 4300 + 300 * i], [d, 3000]), 0.9);
  // Foil flexing out from between its neighbours: crinkles that crowd together, then thin out.
  for (let n = 0; n < 58; n++) {
    const t = 0.012 + 0.4 * clamp(0.42 + 0.27 * (Math.random() + Math.random() - 1) * 1.6);
    const g = tk(sr, rr(2400, 7800), rr(0.0004, 0.0016), 1);
    modes(g, sr, [{ f: rr(1800, 5200), a: 0.3, d: 0.008 }]);
    mix(x, g, sr, t, 0.2 + 1.5 * Math.random() ** 3.5);
  }
  // Thumb and finger taking the weight.
  mix(x, svf(noise(sr, 0.1, pluckEnv(0.004, 0.018)), sr, 'bp', 360, 0.9), sr, 0.006, 1.8);
  return level([fade(x, sr, 0.001, 0.08)]);
};
const flight: Make = (sr) => {
  const d = 0.72;
  const pass = points([0, 0], [0.12, 0.3], [0.34, 1], [0.5, 0.35], [d, 0]);
  return level([0, 1].map((c) => {
    let ph = c * 0.3;
    // The pack's fins flutter in the air, slowing as it slows.
    const x = noise(sr, d, (t) => {
      ph += (16 / sr) * lerp(46, 22, t / d);
      return pass(t) * (0.62 + 0.38 * Math.cos(ph * 2 * Math.PI)) * (c ? 0.6 + 0.4 * (t / d) : 1 - 0.4 * (t / d));
    });
    const y = x.slice();
    svf(x, sr, 'bp', points([0, 380], [0.34, 1500], [d, 420]), 1);
    svf(y, sr, 'bp', points([0, 1800], [0.34, 5600], [d, 2200]), 0.8);
    return fade(mix(x, y, sr, 0, 0.3), sr, 0, 0.06);
  }));
};
const landing: Make = (sr) =>
  level([0, 1].map(() => {
    const x = buffer(sr, 1.1);
    sine(x, sr, { f: (t) => 46 + 46 * Math.exp(-t / 0.04), amp: pluckEnv(0.004, 0.105), harmonics: [1, 0.36, 0.16] });
    modes(x, sr, [{ f: 158, a: 0.46, d: 0.18 }, { f: 243, a: 0.4, d: 0.14 }, { f: 391, a: 0.7, d: 0.1 }, { f: 620, a: 0.55, d: 0.07 }], 0.002);
    mix(x, svf(noise(sr, 0.2, pluckEnv(0.003, 0.03)), sr, 'lp', 1300, 0.7), sr, 0, 2.6);
    // Felt under it, foil settling over it.
    for (let n = 0; n < 60; n++) {
      const t = 0.004 + 0.5 * Math.random() ** 2.4;
      mix(x, tk(sr, rr(2800, 8200), rr(0.0004, 0.0016), 1), sr, t, (0.14 + 1.1 * Math.random() ** 2.5) * Math.exp(-t / 0.2));
    }
    mix(x, svf(noise(sr, 0.4, pluckEnv(0.004, 0.075)), sr, 'bp', 4200, 0.8), sr, 0.004, 0.16);
    return fade(x, sr, 0, 0.3);
  }));
const ripOff: Make = (sr) => {
  const ch = [0, 1].map((c) => {
    const x = buffer(sr, 0.85);
    // The last crimps go in a rush, then the strip is free.
    let t = 0.001;
    let gap = 0.0105;
    while (t < 0.074) {
      mix(x, tk(sr, rr(3000, 7600), rr(0.0004, 0.001), 0.9), sr, t, rr(0.5, 1) * (0.7 + t * 9));
      t += gap * rr(0.75, 1.2);
      gap *= 0.86;
      gap = Math.max(gap, 0.0022);
    }
    const snap = 0.08;
    mix(x, tk(sr, 3100, 0.0042, 0.6), sr, snap, 3.6);
    mix(x, tk(sr, 7200, 0.0016, 0.7), sr, snap + 0.0006, 2.2);
    modes(x, sr, [{ f: 640, a: 0.4, d: 0.05 }, { f: 1180, a: 0.36, d: 0.036 }, { f: 1960, a: 0.26, d: 0.026 }], snap);
    // A breath of air let out of the pack.
    sine(x, sr, { start: snap, dur: 0.2, f: (u) => 118 + 120 * Math.exp(-u / 0.022), amp: (u) => 0.6 * pluckEnv(0.002, 0.034)(u) });
    mix(x, svf(noise(sr, 0.3, pluckEnv(0.008, 0.055)), sr, 'bp', points([0, 1500], [0.3, 620]), 0.8), sr, snap + 0.004, 0.55);
    // The strip wobbles in the fingers: foil flutter, slowing.
    let u = snap + 0.05;
    let g = 0.026;
    while (u < 0.6) {
      const a = Math.exp(-(u - snap) / 0.17);
      mix(x, svf(noise(sr, 0.03, pluckEnv(0.0015, 0.005)), sr, 'bp', rr(3400, 5600), 0.9), sr, u + c * 0.001, 0.85 * a * rr(0.6, 1));
      u += g;
      g *= 1.09;
    }
    return fade(x, sr, 0, 0.15);
  });
  return level(ch);
};
const slip: Make = (sr, i) => {
  const d = 0.2;
  const x = noise(sr, d, points([0, 0], [0.05, 0.4], [0.1, 1], [0.125, 0.1], [d, 0]));
  svf(x, sr, 'bp', points([0, 1300], [0.11, 4600 + 350 * i], [d, 3800]), 1.1);
  mix(x, tk(sr, 2500, 0.002, 0.8), sr, 0.112, 1.1);
  modes(x, sr, [{ f: 760, a: 0.2, d: 0.03 }, { f: 1430, a: 0.16, d: 0.02 }], 0.112);
  return level([fade(x, sr, 0.001, 0.03)]);
};
const cardFlip: Make = (sr, i) => {
  const x = buffer(sr, 0.42);
  const s = 0.105;
  const k = 1 + 0.05 * (i - 1);
  // Air folding round the card…
  mix(x, svf(noise(sr, 0.17, points([0, 0], [0.09, 1], [0.112, 0.35], [0.17, 0])), sr, 'bp', points([0, 480], [0.1, 1900 * k], [0.17, 900]), 0.9), sr, 0, 0.62);
  // …then stock springing flat.
  mix(x, tk(sr, 2700 * k, 0.0026, 0.7), sr, s, 2.5);
  mix(x, tk(sr, 6100, 0.0008, 0.8), sr, s + 0.0004, 1);
  modes(x, sr, [{ f: 415 * k, a: 0.3, d: 0.055 }, { f: 905 * k, a: 0.36, d: 0.04 }, { f: 1520 * k, a: 0.28, d: 0.03 }, { f: 2380 * k, a: 0.18, d: 0.02 }], s);
  mix(x, svf(noise(sr, 0.14, pluckEnv(0.004, 0.026)), sr, 'lp', 520, 0.8), sr, s, 1.2);
  mix(x, tk(sr, 3300 * k, 0.0012, 0.9), sr, s + 0.062, 0.36);
  mix(x, tk(sr, 2900 * k, 0.001, 0.9), sr, s + 0.098, 0.18);
  return level([fade(x, sr, 0, 0.08)]);
};
const settle: Make = (sr, i) => {
  const x = buffer(sr, 0.36);
  const s = 0.045;
  mix(x, svf(noise(sr, 0.09, points([0, 0], [0.04, 1], [0.09, 0])), sr, 'bp', 760, 0.8), sr, 0, 0.35);
  modes(x, sr, [{ f: 112 + 6 * i, a: 0.5, d: 0.12 }, { f: 187, a: 0.46, d: 0.1 }, { f: 322, a: 0.42, d: 0.08 }, { f: 560, a: 0.3, d: 0.05 }, { f: 910, a: 0.24, d: 0.035 }], s);
  mix(x, svf(noise(sr, 0.08, pluckEnv(0.0012, 0.009)), sr, 'bp', 1250, 0.6), sr, s, 2.4);
  mix(x, tk(sr, 3000, 0.0014, 0.8), sr, s, 1);
  mix(x, svf(noise(sr, 0.16, pluckEnv(0.01, 0.03)), sr, 'bp', 2600, 0.7), sr, s + 0.004, 0.3);
  return level([fade(x, sr, 0, 0.08)]);
};
const touch: Make = (sr) => {
  const x = buffer(sr, 0.11);
  modes(x, sr, [{ f: 587, a: 0.4, d: 0.06 }, { f: 1190, a: 0.4, d: 0.038 }, { f: 2420, a: 0.22, d: 0.02 }], 0.0006);
  mix(x, tk(sr, 3100, 0.0007, 0.8), sr, 0.0003, 0.55);
  return level([fade(x, sr, 0, 0.03)]);
};
/** Standing bell, struck with a felt mallet: few partials, each a slow beat. */
const bowl: Make = (sr) => {
  const f = hz(50);
  const both: [Samples, Samples] = [buffer(sr, 5.2), buffer(sr, 5.2)];
  const bank = [[1, 0.62, 7.5, 0.5], [2.74, 0.42, 5.4, 0.9], [5.12, 0.2, 3.4, 1.4], [8.03, 0.085, 2, 2.1], [11.3, 0.035, 1.1, 2.6]] as const;
  modes(both[0], sr, bank.flatMap(([r, a, d, beat]) => [
    { f: f * r - beat / 2, a: a * 0.6, r: a * 0.44, d, swell: 0.012 },
    { f: f * r + beat / 2, a: a * 0.44, r: a * 0.58, d, swell: 0.012 },
  ]), 0, 1, both[1]);
  const mallet = svf(noise(sr, 0.08, pluckEnv(0.004, 0.012)), sr, 'lp', 700, 0.7);
  return level(both.map((x) => fade(mix(x, mallet, sr, 0, 0.35), sr, 0, 1.6)));
};
const woodBar: Make = (sr) => {
  const f = hz(74);
  const x = buffer(sr, 0.9);
  modes(x, sr, [{ f, a: 0.66, d: 0.75 }, { f: f * 3.93, a: 0.26, d: 0.2 }, { f: f * 9.4, a: 0.1, d: 0.07 }], 0.0008);
  modes(x, sr, [{ f: 210, a: 0.2, d: 0.1 }], 0.0008);
  mix(x, tk(sr, 1500, 0.002, 0.8), sr, 0, 0.5);
  return level([fade(x, sr, 0, 0.2)]);
};
/** A flame catching: a soft puff that flutters and spits. */
const flare: Make = (sr) => {
  const x = noise(sr, 1.3, points([0, 0], [0.09, 1], [0.3, 0.6], [0.7, 0.3], [1.3, 0]));
  const flick = Array.from({ length: 40 }, () => rr(0.35, 1));
  for (let i = 0; i < x.length; i++) {
    const p = (i / sr) * 17;
    x[i]! *= lerp(flick[Math.floor(p) % 40]!, flick[(Math.floor(p) + 1) % 40]!, p % 1);
  }
  svf(x, sr, 'bp', points([0, 190], [0.12, 620], [1.3, 260]), 0.8);
  svf(x, sr, 'lp', points([0, 900], [0.12, 2200], [1.3, 700]));
  for (let n = 0; n < 17; n++) mix(x, tk(sr, rr(1700, 5600), rr(0.0005, 0.002), 1), sr, 0.08 + Math.random() ** 1.4, 0.05 + 0.4 * Math.random() ** 2.5);
  return level([fade(x, sr, 0.004, 0.3)]);
};
const drops: Make = (sr) => {
  const x = buffer(sr, 1.4);
  [880, 1174, 1480, 1760, 1318].forEach((f, i) => bubble(x, sr, 0.02 + i * 0.13 + rr(0, 0.05), f, 0.8 - 0.12 * i, false, 9));
  return level([fade(x, sr, 0, 0.1)]);
};
/** Falling into the card. `up` prints the way back: the same air, the other way round. */
const plunge = (sr: number, up: boolean): Samples[] => {
  const d = up ? 1.9 : 2.7;
  const amp = up ? points([0, 0], [0.12, 0.7], [0.5, 1], [1.2, 0.35], [d, 0]) : points([0, 0], [0.5, 0.35], [1.35, 1], [1.7, 0.75], [d, 0]);
  const cut = up ? points([0, 5200], [0.4, 2600], [1.2, 520], [d, 240]) : points([0, 260], [0.9, 620], [1.4, 1300], [2, 8200], [d, 9500]);
  const core = up ? points([0, 420], [0.7, 1250], [d, 2100]) : points([0, 1250], [1.35, 330], [d, 520]);
  // Things rushing past on the way: shorter and closer together the faster we go.
  const passes = up ? [0.08, 0.24, 0.46, 0.76] : [0.42, 0.74, 0.98, 1.16, 1.3, 1.41];
  const rushing = passes.map((t) => {
    const w = up ? 0.16 + t * 0.3 : 0.34 - t * 0.15;
    const p = noise(sr, w * 2, points([0, 0], [w * 0.9, 1], [w * 1.2, 0.4], [w * 2, 0]));
    return { p: svf(p, sr, 'bp', points([0, 1500], [w, 1100], [w * 2, 520]), 1.8), at: Math.max(0, t - w) };
  });
  return level([0, 1].map((c) => {
    const x = noise(sr, d, amp);
    const y = x.slice();
    svf(x, sr, 'lp', cut, 0.8);
    svf(y, sr, 'bp', core, 2.4);
    mix(x, y, sr, 0, 1.3);
    rushing.forEach(({ p, at }, i) => mix(x, p, sr, at, (i % 2 === c ? 1 : 0.35) * 0.9));
    // The floor of the stomach.
    if (up) sine(x, sr, { f: points([0, 38], [1.1, 104]), amp: points([0, 0], [0.12, 0.5], [0.6, 0.35], [1.2, 0]), harmonics: [1, 0.25] });
    else {
      sine(x, sr, { f: points([0, 148], [1.5, 37]), amp: points([0, 0], [0.5, 0.35], [1.35, 0.95], [1.65, 0.6], [d, 0]), harmonics: [1, 0.3, 0.1] });
      sine(x, sr, { start: 1.44, f: (t) => 38 + 40 * Math.exp(-t / 0.06), amp: (t) => 1.1 * pluckEnv(0.012, 0.28)(t), harmonics: [1, 0.28] });
    }
    return fade(x, sr, 0.01, 0.3);
  }));
};

// ---------------------------------------------------------------- continuous friction

interface FrictionShape {
  /** Loops, their level and speed at (progress, velocity), and the filter they pass through. */
  parts: {
    buf: (kit: Kit) => AudioBuffer;
    type: BiquadFilterType;
    q: number;
    f: (p: number, v: number) => number;
    gain: (p: number, v: number) => number;
    rate: (p: number, v: number) => number;
  }[];
}

/**
 * A sound that exists only while something moves. Levels are written to the audio clock with an
 * automatic decay, so it falls silent on its own if the caller stops calling mid-drag.
 */
class Friction {
  private live: { srcs: AudioBufferSourceNode[]; filters: BiquadFilterNode[]; gains: GainNode[] } | null = null;
  private last = 0;
  constructor(
    private kit: Kit,
    private out: AudioNode,
    private look: FrictionShape,
  ) {}
  drive(progress: number, velocity: number): void {
    const p = clamp(Number.isFinite(progress) ? progress : 0);
    const v = clamp(Number.isFinite(velocity) ? velocity : 0);
    const t = this.kit.now;
    if (!this.live) {
      if (v < 0.004) return;
      this.live = this.start(t);
    }
    this.last = t;
    const { srcs, filters, gains } = this.live;
    this.look.parts.forEach((part, i) => {
      const g = gains[i]!.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(v < 0.004 ? 0 : part.gain(p, v), t, v < 0.004 ? 0.025 : 0.014);
      g.setTargetAtTime(0, t + 0.11, 0.035);
      filters[i]!.frequency.setTargetAtTime(part.f(p, v), t, 0.03);
      srcs[i]!.playbackRate.setTargetAtTime(part.rate(p, v), t, 0.03);
    });
  }
  private start(t: number): NonNullable<Friction['live']> {
    const { kit, look } = this;
    const srcs: AudioBufferSourceNode[] = [];
    const filters: BiquadFilterNode[] = [];
    const gains: GainNode[] = [];
    for (const part of look.parts) {
      const g = kit.gain(0, this.out);
      const f = kit.filter(part.type, part.f(0, 0.3), part.q, g);
      const s = kit.ctx.createBufferSource();
      s.buffer = part.buf(kit);
      s.loop = true;
      s.connect(f);
      s.start(t, Math.random() * s.buffer.duration);
      srcs.push(s);
      filters.push(f);
      gains.push(g);
    }
    return { srcs, filters, gains };
  }
  /** Frees the loops once they have been silent for a while. */
  rest(): void {
    if (this.live && this.kit.now - this.last > 1.2) {
      this.live.srcs.forEach((s) => s.stop());
      this.live.gains.forEach((g) => g.disconnect());
      this.live = null;
    }
  }
}

const TEAR: FrictionShape = {
  parts: [
    // Sparse, loud ticks: the crimp letting go tooth by tooth.
    { buf: (k) => foilTexture(k, 'foil-sparse', 75, 3), type: 'highpass', q: 0.7, f: (p) => 900 + 700 * p, gain: (_p, v) => 1 * v ** 0.55, rate: (p, v) => (0.5 + 0.85 * v) * (1 + 0.28 * p) },
    // Dense crackle that takes over at speed.
    { buf: (k) => foilTexture(k, 'foil-dense', 520, 5), type: 'bandpass', q: 0.6, f: (p, v) => 3200 + 1500 * p + 2600 * v, gain: (_p, v) => 1.35 * v ** 1.35, rate: (p, v) => (0.62 + 0.55 * v) * (1 + 0.32 * p) },
    // The ripping hiss itself.
    { buf: fibre, type: 'bandpass', q: 1.1, f: (p, v) => 1700 + 1500 * p + 2400 * v, gain: (_p, v) => 0.2 * v ** 1.25, rate: (p, v) => 0.6 + 0.7 * v + 0.35 * p },
    // The pack resonating in the hand.
    { buf: fibre, type: 'bandpass', q: 2.2, f: (p, v) => 430 + 260 * p + 160 * v, gain: (_p, v) => 0.34 * v ** 1.1, rate: (p, v) => 0.28 + 0.3 * v + 0.12 * p },
  ],
};
const SLIDE: FrictionShape = {
  parts: [
    { buf: fibre, type: 'bandpass', q: 0.9, f: (p, v) => 1350 + 950 * p + 1300 * v, gain: (_p, v) => 0.3 * v ** 0.9, rate: (p, v) => 0.75 + 0.4 * v + 0.3 * p },
    { buf: (k) => k.bed('white'), type: 'bandpass', q: 0.6, f: (p, v) => 4300 + 1400 * p + 1800 * v, gain: (_p, v) => 0.11 * v ** 1.2, rate: () => 1 },
    { buf: (k) => foilTexture(k, 'foil-sparse', 75, 3), type: 'highpass', q: 0.7, f: () => 2200, gain: (_p, v) => 0.09 * v, rate: (_p, v) => 0.5 + 0.5 * v },
    { buf: fibre, type: 'bandpass', q: 1.6, f: (p) => 330 + 170 * p, gain: (_p, v) => 0.3 * v, rate: () => 0.3 },
  ],
};

// ---------------------------------------------------------------- the interface

type SfxApi = Sound['sfx'];
const D = 62;
/** Seconds between ticks at which separate packs blur into a purr. */
const TICK_GAP = 0.021;

export class Sfx implements SfxApi {
  private dry: GainNode;
  private room: GainNode;
  private hall: GainNode;
  private tearing: Friction;
  private sliding: Friction;
  private lastTick = -1;
  private scopes = new Set<Scope>();

  constructor(
    private kit: Kit,
    private bus: AudioNode,
  ) {
    const send = (amount: number): GainNode => {
      const g = kit.gain(1, bus);
      if (amount) g.connect(kit.gain(amount, kit.hall));
      return g;
    };
    this.dry = send(0.02);
    this.room = send(0.1);
    this.hall = send(0.42);
    this.tearing = new Friction(kit, send(0.05), TEAR);
    this.sliding = new Friction(kit, send(0.05), SLIDE);
    // Print everything the hands can touch in idle moments, soonest needed first.
    const jobs: (() => unknown)[] = [
      () => {
        for (let i = 0; i < 10; i++) this.print('foil-tick', i, foilTick);
      },
      () => this.print('touch', 0, touch),
      () => this.print('lift', 0, lift),
      () => this.print('lift', 1, lift),
      () => kit.bed('pink'),
      () => glassTone(kit, 86),
      () => glassTone(kit, 98),
      () => this.print('flight', 0, flight),
      () => this.print('landing', 0, landing),
      () => dust(kit),
      () => foilTexture(kit, 'foil-sparse', 75, 3),
      () => foilTexture(kit, 'foil-dense', 520, 5),
      () => fibre(kit),
      () => this.print('rip', 0, ripOff),
      ...[86, 88, 90, 93, 95, 98, 100, 102, 105, 81, 74].map((m) => () => tine(kit, m)),
      () => kit.bed('white'),
      ...[0, 1].map((i) => () => this.print('slip', i, slip)),
      ...[0, 1, 2].map((i) => () => this.print('flip', i, cardFlip)),
      ...[0, 1].map((i) => () => this.print('settle', i, settle)),
      () => this.print('bowl', 0, bowl),
      () => bellAt(kit, D),
      () => this.print('bar', 0, woodBar),
      () => this.print('flare', 0, flare),
      () => this.print('drops', 0, drops),
      () => tubeAt(kit, D),
      ...Array.from({ length: 5 }, () => [() => drumPrint(kit), () => coinPrint(kit), () => bladePrint(kit)]).flat(),
      ...[84, 92, 94, 96, 104].map((m) => () => tine(kit, m)),
      () => this.back('bowl', this.print('bowl', 0, bowl)),
      () => this.back('glass', glassTone(kit, 86).buf),
      () => this.back('tine-86', tine(kit, 86)),
      () => kit.print('dive', (sr) => plunge(sr, false), true),
      () => kit.print('surface', (sr) => plunge(sr, true), true),
    ];
    kit.prewarm(...jobs.map((job) => () => void job()));
  }

  private print(name: string, i: number, make: Make): AudioBuffer {
    return this.kit.print(`${name}-${i}`, (sr) => make(sr, i), name === 'bowl' || name === 'flare');
  }
  private back(name: string, buf: AudioBuffer): AudioBuffer {
    return this.kit.backwards(name, buf);
  }
  private any(name: string, n: number, make: Make): AudioBuffer {
    return this.print(name, Math.floor(Math.random() * n), make);
  }
  private play(buf: AudioBuffer, out: AudioNode, delay = 0, o: ShotOptions = {}): AudioBufferSourceNode | null {
    return this.kit.shot(buf, this.kit.now + delay, { ...o, out });
  }
  /** Star tones from D lydian, `step` seconds apart. */
  private stars(notes: number[], delay: number, step: number, gain: number): void {
    notes.forEach((m, i) => {
      const at = delay + i * step * rr(0.85, 1.15);
      this.play(tine(this.kit, m), this.hall, at, { gain: gain * rr(0.6, 1), pan: rr(-0.6, 0.6), minor: true });
    });
  }
  private glow(m: number, delay: number, gain: number): AudioBufferSourceNode | null {
    const { buf, rate } = glassTone(this.kit, m);
    return this.play(buf, this.hall, delay, { gain, rate });
  }

  /** Housekeeping, called now and then by the engine. */
  rest(): void {
    this.tearing.rest();
    this.sliding.rest();
  }
  stopAll(): void {
    for (const s of this.scopes) s.stop(this.kit.now);
    this.scopes.clear();
  }

  riffle(index: number, speed: number): void {
    const v = clamp(Number.isFinite(speed) ? speed : 0);
    const t = this.kit.now;
    // Several packs can pass within one frame. Spread them out; drop what would fall behind.
    const when = Math.max(t, this.lastTick + TICK_GAP * rr(0.85, 1.2));
    if (when > t + 0.05) return;
    this.lastTick = when;
    const i = Math.abs(Math.round(index)) || 0;
    const quick = v > 0.45;
    const take = quick ? 6 + ((i * 3) % 4) : (i * 5) % 6;
    // Neighbouring packs differ by a repeatable shade, so running back and forth feels like an object.
    const shade = 1 + 0.075 * Math.sin(i * 2.399) + rr(-0.012, 0.012);
    this.kit.shot(this.print('foil-tick', take, foilTick), when, {
      gain: lerp(0.62, 0.34, v ** 0.7) * rr(0.86, 1),
      rate: shade * lerp(0.92, 1.22, v),
      pan: 0.12 * Math.sin(i * 1.1),
      out: this.dry,
    });
  }
  packLift(): void {
    this.play(this.any('lift', 2, lift), this.room, 0, { gain: 0.42, rate: rr(0.96, 1.05) });
  }
  packWhoosh(): void {
    this.play(this.print('flight', 0, flight), this.room, 0, { gain: 0.38, rate: rr(0.95, 1.05) });
  }
  packLand(): void {
    this.play(this.print('landing', 0, landing), this.room, 0, { gain: 1.25, rate: rr(0.98, 1.02) });
    this.stars([86, 93, 88, 98, 90, 95, 100], 0.09, 0.062, 0.085);
    this.glow(86, 0.05, 0.07);
    this.play(dust(this.kit), this.hall, 0.05, { gain: 0.1, dur: 0.6, offset: rr(0, 4) });
  }
  tear(progress: number, velocity: number): void {
    this.tearing.drive(progress, velocity);
  }
  tearDone(): void {
    this.tearing.drive(1, 0);
    this.play(this.print('rip', 0, ripOff), this.room, 0, { gain: 0.9, rate: rr(0.98, 1.03) });
    // Light gets out.
    [74, 81, 86, 90].forEach((m, i) => this.glow(m, 0.1 + i * 0.07, 0.11 - i * 0.014));
    this.stars([93, 98, 100, 105, 102], 0.2, 0.085, 0.045);
  }
  slide(progress: number, velocity: number): void {
    this.sliding.drive(progress, velocity);
  }
  cardOut(kind: 'major' | 'minor' = 'minor'): void {
    this.sliding.drive(1, 0);
    this.play(this.any('slip', 2, slip), this.room, 0, { gain: 0.36, rate: rr(0.95, 1.05) });
    this.glow(93, 0.09, 0.045);
    if (kind === 'major') this.chime(0.14, 1);
  }
  /** The major arcana's own three notes, from a small set of bells a long way up: "oh, one of those". */
  private chime(delay: number, size: number, astray = false): void {
    (astray ? [86, 92, 96] : [86, 93, 98]).forEach((m, i) => {
      const at = delay + i * 0.135, a = size * [0.8, 0.85, 1][i]!, pan = [-0.25, 0.25, 0][i]!;
      this.play(tine(this.kit, m), this.hall, at, { gain: 0.2 * a, pan });
      const ring = this.glow(m, at + 0.004, 0.1 * a);
      if (astray) this.wobble(ring, at + 0.05, 1.6, 0.35, 3);
    });
    this.play(tine(this.kit, astray ? 104 : 105), this.hall, delay + 0.5, { gain: 0.05 * size, pan: 0.35, minor: true });
  }
  flip(): void {
    this.play(this.any('flip', 3, cardFlip), this.room, 0, { gain: 0.78, rate: rr(0.96, 1.04) });
  }
  cardDown(): void {
    this.play(this.any('settle', 2, settle), this.room, 0, { gain: 0.85, rate: rr(0.96, 1.04) });
  }
  ui(): void {
    this.play(this.print('touch', 0, touch), this.room, 0, { gain: 0.3, rate: rr(0.985, 1.015) });
    this.play(tine(this.kit, 98), this.hall, 0.004, { gain: 0.022 });
  }
  dive(): void {
    this.play(this.kit.print('dive', (sr) => plunge(sr, false), true), this.room, 0, { gain: 0.85, lp: 10500 });
    // The room's stars smear downward as they go by.
    [98, 93, 90, 86].forEach((m, i) => {
      const s = this.glow(m, i * 0.12, 0.13);
      if (s) s.playbackRate.exponentialRampToValueAtTime(s.playbackRate.value * 0.3, this.kit.now + 1.5);
    });
  }
  surface(): void {
    this.play(this.kit.print('surface', (sr) => plunge(sr, true), true), this.room, 0, { gain: 0.42, lp: 10500 });
    this.stars([74, 81, 86, 93, 98], 0.75, 0.09, 0.065);
    this.glow(86, 0.8, 0.1);
    this.glow(93, 0.95, 0.07);
  }

  /**
   * Every card keeps the motif of its kind and suit. `mood` leans on the end of it: glad cards climb one step further,
   * dark ones sag. A reversed card is neither: it plays the same motif in a room where something isn't right.
   */
  reveal(kind: 'major' | 'minor', reversed: boolean, suit?: Suit, mood = 0): void {
    const m = clamp(Number.isFinite(mood) ? mood : 0, -1, 1) * (reversed ? 0.6 : 1);
    if (reversed) this.askew(kind === 'major' ? 1 : 0.45);
    if (kind === 'major') this.major(reversed, m);
    else this.minor(reversed, suit ?? 'wands', m);
  }
  /** The card spins round in the hand: air, and two notes that change places. */
  turn(reversed: boolean): void {
    this.play(this.print('flight', 0, flight), this.room, 0, { gain: 0.24, rate: 1.12 });
    this.play(this.any('flip', 3, cardFlip), this.room, 0.52, { gain: 0.3, rate: 0.92 });
    const notes = reversed ? [86, 92, 88] : [88, 86, 93];
    notes.forEach((m, i) => {
      const src = this.glow(m, 0.06 + i * 0.2, 0.13 - i * 0.02);
      if (reversed) this.wobble(src, 0.06 + i * 0.2, 1.6, 0.45, 3.4);
    });
    if (reversed) this.play(this.back('tine-86', tine(this.kit, 86)), this.hall, 0, { gain: 0.09, offset: 1.2 });
    this.stars(reversed ? [96, 92, 94] : [93, 98, 102], 0.5, 0.07, 0.045);
  }
  /** Inside a card, its own key; set when its world opens. */
  key = new Key('D3', 'lydian');
  /** Something in the picture was touched, and answers. */
  note(index: number): void {
    const i = Math.abs(Math.round(index)) || 0, root = this.key.root(74), m = root + this.key.sweet((i * 3) % 7);
    this.play(this.print('touch', 0, touch), this.room, 0, { gain: 0.22, rate: 1.1 });
    this.play(tine(this.kit, m), this.hall, 0.005, { gain: 0.32 });
    this.play(tine(this.kit, m + 12), this.hall, 0.09, { gain: 0.1, pan: rr(-0.4, 0.4) });
    this.glow(m, 0.02, 0.11);
  }

  /** Lets a playing note go from its pitch by `semitones`, slowly: a small sigh. */
  private sag(src: AudioBufferSourceNode | null, delay: number, over: number, semitones: number): void {
    if (!src || !semitones) return;
    const p = src.playbackRate, r = p.value, t = this.kit.now + delay;
    p.setValueAtTime(r, t);
    p.exponentialRampToValueAtTime(r * semis(semitones), t + over);
  }
  /** A note that can't keep still: it swims `depth` semitones either side of where it belongs, and settles beside it. */
  private wobble(src: AudioBufferSourceNode | null, delay: number, over: number, depth: number, rate = 2.6): void {
    if (!src) return;
    const n = 64, r = src.playbackRate.value, ph = rr(0, 1);
    const curve = Float32Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1), t = u * over;
      return r * semis(depth * (Math.sin((ph + t * rate) * 2 * Math.PI) * Math.min(1, u * 5) * (1 - 0.7 * u) + 0.4 * u));
    });
    src.playbackRate.setValueCurveAtTime(curve, this.kit.now + delay, over);
  }
  /** Time running the wrong way for a moment: a bell and a glass that swell up out of nothing and stop where they should start. */
  private askew(size: number): void {
    const bowlBack = this.back('bowl', this.print('bowl', 0, bowl)), glassBack = this.back('glass', glassTone(this.kit, 86).buf);
    this.play(bowlBack, this.hall, 0, { gain: 0.3 * size, rate: 2, offset: bowlBack.duration - 1.1 });
    this.play(glassBack, this.hall, 0.1, { gain: 0.2 * size, rate: semis(8), offset: glassBack.duration - 1.5 });
  }

  private major(reversed: boolean, mood: number): void {
    const { kit } = this;
    const t = kit.now, glad = Math.max(0, mood), dark = Math.max(0, -mood);
    const bowlSrc = this.play(this.print('bowl', 0, bowl), this.hall, 0, { gain: 0.38 });
    const { buf, rate } = bellAt(kit, D);
    const bell = this.play(buf, this.hall, 0.012, { gain: reversed ? 0.12 : 0.2, rate });
    if (reversed) {
      this.wobble(bowlSrc, 0.05, 3.4, 0.5, 1.5);
      this.wobble(bell, 0.05, 3.4, 0.7, 1.9);
    } else if (dark) {
      this.sag(bowlSrc, 0.5, 2.6, -dark);
      this.play(buf, this.hall, 0.42, { gain: 0.11 * dark, rate: rate * semis(-11) });
    }
    this.play(drumPrint(kit), this.room, 0, { gain: 0.4, rate: 0.62 - 0.08 * dark });
    // The chime it came out of the pack with, further off.
    this.chime(0.62, 0.6, reversed);

    // The choir opens behind it.
    const s = new Scope(kit, t);
    this.scopes.add(s);
    const g = kit.gain(reversed ? 0.56 : 0.64, this.bus);
    g.connect(kit.gain(0.6, kit.hall));
    s.out.connect(g);
    const mouth = choirMouth(s, reversed ? 0.85 : 1.15 + 0.2 * glad - 0.4 * dark);
    const sides = s.lanes(2, 0.45, mouth);
    const line = kit.ctx.createConstantSource();
    line.offset.setValueAtTime(-45, t);
    line.offset.linearRampToValueAtTime(0, t + 0.7);
    if (reversed) {
      // The whole choir leans one way, then the other, like a picture hung on one nail.
      for (const [at, cents] of [[1.3, 55], [2.1, -45], [2.9, 40], [3.9, 10]] as const) line.offset.linearRampToValueAtTime(cents, t + at);
    } else if (dark) line.offset.linearRampToValueAtTime(-45 * dark, t + 3.6);
    line.start(t);
    line.stop(t + 5.6);
    // Whole tones for a reversed card: no home to fall to and none to rise to.
    const chord = reversed ? [50, 56, 62, 66, 70, 72] : dark ? [50, 57, 62, 65, 69, 76] : glad ? [50, 57, 62, 66, 71, 76] : [50, 57, 62, 66, 69, 76];
    // Each singer follows the same line with a vibrato of their own.
    const bend = [5.2, 5.75, 4.8, 6.1].map((f) => {
      const b = vibrato(s, f, 17);
      line.connect(b);
      return b;
    });
    chord.forEach((m, i) =>
      hold(s, { wave: saw(kit), f: hz(m), t: t + 0.05 + i * 0.09, attack: 0.95, hold: 0.7, release: 2.4, amp: (0.2 - i * 0.017) * (reversed ? 0.85 : 1), voices: 4, spread: 11, bend, to: sides[i % 2]! }),
    );
    // A glad card gets one voice more, late and high.
    if (glad) hold(s, { wave: saw(kit), f: hz(81), t: t + 0.85, attack: 0.8, hold: 0.5, release: 2, amp: 0.08 * glad, voices: 4, spread: 11, bend, to: sides[0]! });
    s.stop(t + 5.6);
    setTimeout(() => this.scopes.delete(s), 5800);

    const up = [86, 88, 90, 93, 95, 98, 100, 102, 105];
    if (reversed) this.stars([86, 96, 88, 104, 90, 94, 92], 0.3, 0.115, 0.08);
    else if (dark) this.stars([98, 93, 89, 86, 81], 0.4, 0.13, 0.08);
    else this.stars(up, 0.35, 0.085, 0.1);
    if (glad) this.stars([98, 102, 105, 100, 105], 1.15, 0.075, 0.075 * glad);
    const low = this.glow(81, 0.15, 0.16);
    if (reversed) this.wobble(low, 0.2, 2.8, 0.6, 2.2);
    else this.sag(low, 0.5, 2.2, -dark);
    if (!reversed && !dark) this.glow(90, 0.5, 0.12);
    if (reversed) this.wobble(this.glow(92, 0.5, 0.09), 0.5, 2.4, 0.8, 2.9);
  }

  private minor(reversed: boolean, suit: Suit, mood: number): void {
    const { kit } = this;
    const glad = Math.max(0, mood), dark = Math.max(0, -mood);
    // A rising fourth. Reversed, it starts from the wrong side, a tritone off, and the note it reaches won't stand still.
    // A glad card goes on up to the third above; a dark one slips back from where it got to.
    const notes = reversed ? [68, 74] : [69, 74];
    const second = 0.13;
    const pair = (make: (m: number) => { buf: AudioBuffer; rate: number }, out: AudioNode, gain: number, shift = 0): void => {
      const strike = (m: number, delay: number, k: number, pan: number) => {
        const { buf, rate } = make(m + shift);
        return this.play(buf, out, delay, { gain: gain * k, rate, pan });
      };
      notes.forEach((m, i) => {
        const src = strike(m, i * second, i ? 1 : 0.7, i ? 0.12 : -0.12);
        if (i && reversed) this.wobble(src, second + 0.04, 1.5, 0.55, 3.1);
        else if (i) this.sag(src, second + 0.22, 0.9, -dark);
      });
      if (reversed) strike(74.55, second * 2.4, 0.4, 0.4);
      if (glad) strike(78, second * 2, 0.75 * glad, 0.2);
      if (glad > 0.65) strike(81, second * 3, 0.55 * glad, -0.2);
      if (dark) strike(65, second * 2.6, 0.38 * dark, -0.2);
    };
    if (suit === 'wands') {
      pair((m) => ({ buf: this.print('bar', 0, woodBar), rate: semis(m - 74) }), this.room, 0.42);
      pair((m) => ({ buf: this.print('bar', 0, woodBar), rate: semis(m - 74) }), this.hall, 0.2, -12);
      const fire = this.play(this.print('flare', 0, flare), this.room, 0.02, { gain: 0.34 });
      if (reversed) this.wobble(fire, 0.05, 1, 3, 4);
    } else if (suit === 'cups') {
      pair((m) => glassTone(kit, m + 12), this.hall, 0.42);
      pair((m) => ({ buf: tine(kit, Math.round(m) + 12), rate: semis(m - Math.round(m)) }), this.hall, 0.12);
      const drip = this.play(this.print('drops', 0, drops), this.hall, 0.06, { gain: 0.2 });
      if (reversed) this.wobble(drip, 0.08, 1.1, 3.5, 3.3);
    } else if (suit === 'swords') {
      const blade = this.play(bladePrint(kit), this.hall, 0, { gain: 0.34, rate: 1.03 });
      if (reversed) this.wobble(blade, 0.15, 1.6, 1.1, 3.6);
      else this.sag(blade, 0.3, 1.2, -2 * dark);
      pair((m) => tubeAt(kit, m + 12), this.hall, 0.13);
    } else {
      const coin = this.play(coinPrint(kit), this.room, 0, { gain: 0.32 });
      if (reversed) this.wobble(coin, 0.03, 0.9, 1.2, 5);
      this.play(drumPrint(kit), this.room, 0, { gain: 0.2, rate: 1.2 });
      pair((m) => ({ buf: tine(kit, Math.round(m) - 12), rate: semis(m - Math.round(m)) }), this.hall, 0.3);
      this.play(rattle(kit), this.hall, 0.3, { gain: 0.05, rate: 0.8 });
    }
    if (dark) this.play(drumPrint(kit), this.room, 0.02, { gain: 0.09 * dark, rate: 0.5 });
    this.stars(reversed ? [92, 88, 94] : dark ? [93, 89, 86] : [86, 93, 98], 0.24, 0.08, 0.05);
    if (glad) this.stars([98, 102, 105], 0.52, 0.075, 0.05 * glad);
  }
}
