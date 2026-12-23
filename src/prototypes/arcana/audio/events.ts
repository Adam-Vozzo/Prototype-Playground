/**
 * Sparse one-shots scattered through a world. Each is printed once (a few milliseconds of maths),
 * then replayed with small changes of pitch, level, distance and position.
 */
import type { EventType } from '../contracts';
import { type Mode, type Samples, additive, bubble, buffer, clamp, drive, fade, lerp, level, mix, modes, noise, pluckEnv, points, rr, semis, shape, sine, svf, voice } from './dsp';
import { glassTone, hammers, heart, hooves, jingles, pant, thunderRoll, tine } from './layers';
import type { Kit, ShotOptions } from './kit';
import { type Key, hz } from './music';

export interface EventContext {
  kit: Kit;
  key: Key;
  t: number;
  /** It belongs to something we see: one clean hit, now, rather than a cluster somewhere near. */
  exact?: boolean;
  /** Seconds, for what has a length of its own. */
  pace?: number;
  play(buf: AudioBuffer, delay?: number, o?: ShotOptions): void;
}
export interface EventDef {
  trim: number;
  wet: number;
  play(e: EventContext): void;
}

type Make = (sr: number, i: number) => Samples | Samples[];
/** Picks one of `n` printed takes. */
const take = (kit: Kit, name: string, n: number, make: Make, half = false): AudioBuffer => {
  const i = Math.floor(Math.random() * n);
  return kit.print(`${name}-${i}`, (sr) => make(sr, i), half);
};
const click = (sr: number, f: number, decay: number, q = 0.8): Samples => fade(svf(noise(sr, decay * 8 + 0.002, pluckEnv(0.0002, decay)), sr, 'bp', f, q), sr, 0, decay);

// ---------------------------------------------------------------- struck metal and glass (shared with sfx)

const BELL_REF = 57;
/** A cast bell, hum note to upper partials, each split into a slowly beating pair. */
export const bellAt = (kit: Kit, midi: number): { buf: AudioBuffer; rate: number } => {
  const buf = kit.print('bell', (sr) => {
    const f = hz(BELL_REF);
    const bank: [number, number, number][] = [
      [0.5, 0.42, 7.5], [1, 0.5, 5.4], [1.19, 0.52, 4.6], [1.5, 0.2, 3.4], [2, 0.7, 3.6], [2.51, 0.24, 2.2],
      [2.66, 0.2, 2], [3.01, 0.32, 1.9], [4.17, 0.24, 1.3], [5.43, 0.17, 0.95], [6.8, 0.12, 0.65], [8.21, 0.08, 0.45], [9.7, 0.05, 0.3],
    ];
    const both: [Samples, Samples] = [buffer(sr, 5.6), buffer(sr, 5.6)];
    modes(both[0], sr, bank.flatMap(([r, a, d]): Mode[] => {
      const split = 0.35 + 0.25 * r;
      return [{ f: f * r - split, a: a * 0.6, r: a * 0.44, d }, { f: f * r + split, a: a * 0.42, r: a * 0.58, d: d * 0.92 }];
    }), 0.001, 1, both[1]);
    const strike = click(sr, 2300, 0.004);
    return level(both.map((x) => fade(mix(x, strike, sr, 0, 0.9), sr, 0, 1.2)));
  }, true);
  return { buf, rate: semis(midi - BELL_REF) };
};
/** A large tam-tam: a dark strike, then the upper partials wake up and wash outward. */
export const gongPrint = (kit: Kit): AudioBuffer =>
  kit.print(
    'gong',
    (sr) =>
      level([0, 1].map(() => {
        const x = buffer(sr, 7);
        const bank: Mode[] = [
          { f: 73.4, a: 0.36, d: 8.5 }, { f: 73.8, a: 0.24, d: 8 }, { f: 110.2, a: 0.3, d: 7 }, { f: 146.6, a: 0.34, d: 6.5 }, { f: 147.3, a: 0.2, d: 6 },
        ];
        for (let i = 0; i < 44; i++) {
          const f = 175 * (6200 / 175) ** ((i + rr(-0.4, 0.4)) / 44);
          bank.push({ f, a: (0.85 * rr(0.5, 1)) / (1 + i * 0.04), d: clamp(6.6 - i * 0.085, 2.4, 6.5), swell: 0.04 + Math.min(2.4, (f / 1000) ** 1.1) });
        }
        modes(x, sr, bank, 0.001);
        mix(x, svf(noise(sr, 0.2, pluckEnv(0.004, 0.03)), sr, 'lp', 420, 0.8), sr, 0, 1.2);
        return fade(x, sr, 0, 1.6);
      })),
    true,
  );
/** Suspended metal tubes. */
export const tubeAt = (kit: Kit, midi: number): { buf: AudioBuffer; rate: number } => {
  const buf = kit.print('tube', (sr) => {
    const f = hz(86);
    const x = buffer(sr, 3);
    modes(x, sr, [
      { f, a: 0.6, d: 2.8 }, { f: f * 1.0017, a: 0.32, d: 2.6 }, { f: f * 2.756, a: 0.26, d: 1.3 }, { f: f * 2.762, a: 0.12, d: 1.1 },
      { f: f * 5.404, a: 0.13, d: 0.5 }, { f: f * 8.933, a: 0.05, d: 0.22 },
    ], 0.001);
    mix(x, click(sr, 5200, 0.0009), sr, 0, 0.2);
    return level([fade(x, sr, 0, 0.7)]);
  });
  return { buf, rate: semis(midi - 86) };
};

/** A blade leaving its scabbard, then left singing. */
export const bladePrint = (kit: Kit): AudioBuffer =>
  take(kit, 'blade', 2, (sr, i) => {
    const k = i ? 1.08 : 1;
    const sides: [Samples, Samples] = [buffer(sr, 2.4), buffer(sr, 2.4)];
    for (const x of sides) {
      const scrape = noise(sr, 0.4, points([0, 0], [0.03, 0.35], [0.2, 0.6], [0.29, 1], [0.34, 0]));
      const upper = scrape.slice();
      mix(x, svf(scrape, sr, 'bp', points([0, 2300 * k], [0.3, 6900 * k]), 3.2), sr);
      mix(x, svf(upper, sr, 'bp', points([0, 3900 * k], [0.3, 9800 * k]), 5), sr, 0, 0.7);
    }
    const ring = [[1, 0.26, 1.9], [1.51, 0.3, 2.3], [2.09, 0.24, 1.9], [2.87, 0.2, 1.5], [3.71, 0.14, 1.1], [4.6, 0.09, 0.8]] as const;
    modes(sides[0], sr, ring.flatMap(([r, a, d], n): Mode[] => {
      const f = 1880 * k * r;
      const lean = n % 2 ? 0.8 : 1.25;
      return [{ f, a: a * 0.5, r: a * 0.5 * lean, d, swell: 0.03 }, { f: f * 1.0024, a: a * 0.36, r: (a * 0.36) / lean, d: d * 0.9, swell: 0.05 }];
    }), 0.2, 1, sides[1]);
    return level(sides.map((x) => fade(x, sr, 0.002, 0.6)));
  });
const clashPrint = (kit: Kit): AudioBuffer =>
  take(kit, 'clash', 3, (sr, i) => {
    const x = buffer(sr, 1.4);
    const hit = (t: number, a: number): void => {
      const k = rr(0.92, 1.1);
      modes(x, sr, [720, 1130, 1580, 2210, 2890, 3570, 4480, 5630, 7040, 8850].map((f, n) => ({ f: f * k * rr(0.98, 1.02), a: (a * 0.3 * rr(0.6, 1)) / (1 + n * 0.09), d: clamp(0.75 - n * 0.055, 0.15, 1) * rr(0.8, 1.3) })), t);
      mix(x, click(sr, 3600, 0.003), sr, t, a * 1.3);
      mix(x, svf(noise(sr, 0.05, pluckEnv(0.0005, 0.008)), sr, 'bp', 900, 0.7), sr, t, a * 0.7);
    };
    hit(0.001, 1);
    if (i !== 1) hit(0.13 + 0.05 * i, 0.55);
    // Edges dragging apart.
    mix(x, svf(noise(sr, 0.22, points([0, 0], [0.04, 1], [0.22, 0])), sr, 'bp', points([0, 3200], [0.22, 6200]), 3), sr, 0.03, 0.5);
    return level([fade(x, sr, 0, 0.4)]);
  });
/** A coin dropped on a wooden table: bounces that crowd together, then a last quick spin. */
export const coinPrint = (kit: Kit): AudioBuffer =>
  take(kit, 'coin', 3, (sr, i) => {
    const x = buffer(sr, 1.5);
    const f = [2480, 2790, 2210][i]!;
    const bank = (a: number): Mode[] => [[1, 0.5, 0.5], [1.012, 0.25, 0.42], [1.73, 0.42, 0.42], [2.31, 0.34, 0.33], [2.97, 0.28, 0.26], [3.84, 0.18, 0.18]].map(([r, g, d]) => ({ f: f * r!, a: g! * a, d: d! * lerp(0.6, 1, a) }));
    let t = 0.002;
    let gap = rr(0.2, 0.27);
    let a = 1;
    for (let b = 0; b < 12; b++) {
      modes(x, sr, bank(a), t, 0.6);
      mix(x, click(sr, 5200, 0.0007), sr, t, a * 0.5);
      modes(x, sr, [{ f: 330, a: 0.2 * a, d: 0.05 }, { f: 610, a: 0.14 * a, d: 0.03 }], t);
      t += gap;
      gap *= b < 3 ? 0.62 : 0.86;
      a *= b < 3 ? 0.7 : 0.8;
      if (t > 1.1) break;
    }
    return level([fade(x, sr, 0, 0.35)]);
  });

// ---------------------------------------------------------------- creatures

const crow: Make = (sr, i) => {
  const calls = [3, 2, 4][i]!;
  const x = buffer(sr, calls * 0.56 + 0.1);
  for (let c = 0; c < calls; c++) {
    const d = rr(0.3, 0.38);
    const k = rr(0.96, 1.04);
    const caw = voice(sr, d, {
      f0: points([0, 470 * k], [0.05, 590 * k], [d * 0.6, 540 * k], [d, 400 * k]),
      amp: points([0, 0], [0.02, 1], [d * 0.55, 0.85], [d, 0]),
      breath: points([0, 0.5], [0.05, 0.14], [d * 0.7, 0.2], [d, 0.5]),
      rough: 0.38,
      tilt: 5200,
      formants: [{ f: points([0, 1050], [0.07, 1480], [d, 1120]), bw: 260, g: 1 }, { f: 2150, bw: 420, g: 0.6 }, { f: 3500, bw: 700, g: 0.3 }, { f: 620, bw: 200, g: 0.25 }],
    });
    mix(x, caw, sr, 0.01 + c * rr(0.52, 0.56), 1 - 0.1 * c);
  }
  return level([x]);
};
/** Tawny owl: one long hoot, a held breath, then the quavering answer. */
const owl: Make = (sr, i) => {
  const k = i ? 0.93 : 1;
  const x = buffer(sr, 4.3);
  const h = [1, 0.1, 0.035];
  const breathy = (start: number, dur: number, f: number): void => {
    mix(x, svf(noise(sr, dur, points([0, 0], [0.08, 1], [dur, 0])), sr, 'bp', f, 9), sr, start, 0.16);
  };
  sine(x, sr, { start: 0.02, dur: 0.95, harmonics: h, f: points([0, 690 * k], [0.18, 800 * k], [0.6, 790 * k], [0.95, 660 * k]), amp: points([0, 0], [0.16, 0.85], [0.55, 0.9], [0.95, 0]) });
  breathy(0.02, 0.95, 780 * k);
  sine(x, sr, { start: 1.95, dur: 0.17, harmonics: h, f: points([0, 700 * k], [0.08, 770 * k], [0.17, 700 * k]), amp: points([0, 0], [0.06, 0.45], [0.17, 0]) });
  const quaver = points([0, 0], [0.1, 0.5], [0.8, 1], [1.2, 0.8], [1.65, 0]);
  sine(x, sr, {
    start: 2.42,
    dur: 1.65,
    harmonics: h,
    f: points([0, 720 * k], [0.7, 815 * k], [1.2, 790 * k], [1.65, 640 * k]),
    amp: (t) => quaver(t) * (1 - 0.62 * (0.5 + 0.5 * Math.cos(2 * Math.PI * 13.5 * t)) * clamp(1.25 - t * 1.1)),
  });
  breathy(2.42, 1.65, 780 * k);
  return level([x]);
};
const hawk: Make = (sr, i) => {
  const d = i ? 1.7 : 2.1;
  const f = points([0, 1900], [0.09, 3050], [0.35, 2920], [d * 0.7, 2380], [d, 1750]);
  const wob = (t: number): number => f(t) * (1 + 0.012 * Math.sin(t * 97) + 0.008 * Math.sin(t * 61));
  const x = buffer(sr, d + 0.05);
  const amp = points([0, 0], [0.05, 0.9], [0.4, 1], [d * 0.75, 0.6], [d, 0]);
  sine(x, sr, { f: wob, amp: (t) => amp(t) * 0.7, harmonics: [1, 0.36, 0.2, 0.08] });
  // The rasp: noise riding on the same falling line.
  mix(x, svf(noise(sr, d, amp), sr, 'bp', f, 4), sr, 0, 0.75);
  mix(x, svf(noise(sr, d, amp), sr, 'bp', (t) => f(t) * 2, 5), sr, 0, 0.32);
  return level([shape(x, sr, (t) => 0.82 + 0.18 * Math.sin(t * 2 * Math.PI * 71))]);
};
const dove: Make = (sr, i) => {
  const x = buffer(sr, 3.4);
  const k = i ? 1.05 : 1;
  const coo = (start: number, d: number, f: (t: number) => number, a: number): void => {
    sine(x, sr, { start, dur: d, f: (t) => k * f(t), amp: points([0, 0], [d * 0.25, a], [d * 0.7, 0.8 * a], [d, 0]), harmonics: [1, 0.16, 0.05] });
    mix(x, svf(noise(sr, d, points([0, 0], [d * 0.3, 1], [d, 0])), sr, 'bp', 560, 6), sr, start, 0.12 * a);
  };
  coo(0.02, 0.42, points([0, 470], [0.42, 500]), 0.6);
  coo(0.42, 0.62, points([0, 520], [0.16, 700], [0.62, 520]), 1);
  for (let n = 0; n < 3; n++) coo(1.3 + n * 0.66, 0.46, points([0, 500], [0.1, 520], [0.46, 478]), 0.8 - n * 0.08);
  return level([x]);
};
const wolf: Make = (sr, i) => {
  const d = [4.2, 3.5][i]!;
  const k = [1, 1.2][i]!;
  const line = points([0, 260 * k], [0.55, 505 * k], [0.8, 560 * k], [1.5, 540 * k], [d * 0.68, 515 * k], [d * 0.85, 440 * k], [d, 300 * k]);
  const f0 = (t: number): number => line(t) * (1 + 0.011 * Math.sin(t * 2 * Math.PI * 4.6) * clamp(t - 0.8) + 0.006 * Math.sin(t * 13.7));
  return level([voice(sr, d, {
    f0,
    amp: points([0, 0], [0.35, 0.55], [0.9, 1], [d * 0.7, 0.85], [d, 0]),
    breath: points([0, 0.25], [0.6, 0.06], [d * 0.7, 0.08], [d, 0.35]),
    rough: 0.03,
    tilt: 950,
    // The muzzle narrows to an "ooo" that tracks just above the note.
    formants: [{ f: (t) => f0(t) * 1.08, bw: 170, g: 1 }, { f: (t) => f0(t) * 2.05, bw: 240, g: 0.55 }, { f: 1700, bw: 300, g: 0.35 }],
  })]);
};
const dog: Make = (sr, i) => {
  const n = [2, 3, 1][i]!;
  const x = buffer(sr, n * 0.42 + 0.1);
  for (let b = 0; b < n; b++) {
    const d = rr(0.15, 0.2);
    const k = rr(0.94, 1.06);
    const bark = voice(sr, d, {
      f0: points([0, 260 * k], [0.035, 520 * k], [0.08, 440 * k], [d, 230 * k]),
      amp: points([0, 0], [0.012, 1], [d * 0.45, 0.7], [d, 0]),
      breath: points([0, 0.45], [0.04, 0.16], [d, 0.5]),
      rough: 0.5,
      tilt: 3400,
      formants: [{ f: points([0, 520], [0.05, 940], [d, 560]), bw: 170, g: 1 }, { f: points([0, 1150], [0.05, 1620], [d, 1200]), bw: 240, g: 0.7 }, { f: 2700, bw: 380, g: 0.4 }],
    });
    mix(x, bark, sr, 0.01 + b * rr(0.36, 0.42), 1 - 0.12 * b);
  }
  return level([drive(level([x], 1.6)[0]!, 1)]);
};
const snort = (sr: number, d: number): Samples => {
  const x = noise(sr, d, points([0, 0], [0.04, 1], [d * 0.4, 0.75], [d, 0]));
  const y = x.slice();
  svf(x, sr, 'bp', points([0, 620], [0.1, 900], [d, 420]), 1.1);
  svf(y, sr, 'bp', 2300, 1);
  mix(x, y, sr, 0, 0.35);
  // Loose lips: a slowing flutter.
  let ph = 0;
  let last = 0;
  return shape(x, sr, (t) => {
    ph += (t - last) * lerp(31, 19, t / d);
    last = t;
    return 0.18 + 0.82 * Math.max(0, Math.cos(ph * 2 * Math.PI)) ** 1.4;
  });
};
const horse: Make = (sr, i) => {
  if (i === 1) return level([snort(sr, 0.75)]);
  const d = i ? 1.35 : 1.75;
  const x = buffer(sr, d + 0.6);
  const line = points([0, 520], [0.12, 1080], [0.4, 1220], [d * 0.6, 930], [d * 0.85, 620], [d, 380]);
  const shake = points([0, 0.01], [0.3, 0.05], [0.6, 0.12], [d, 0.17]);
  // The whinny is one falling line shaken harder and harder by the breath.
  const trem = (t: number): number => Math.sin(2 * Math.PI * (12.5 * t - 1.1 * t * t));
  const swell = points([0, 0], [0.05, 0.8], [0.35, 1], [d * 0.7, 0.7], [d, 0]);
  mix(x, voice(sr, d, {
    f0: (t) => line(t) * (1 + shake(t) * trem(t)),
    amp: (t) => swell(t) * (1 - 3.6 * shake(t) * (0.5 - 0.5 * trem(t))),
    breath: points([0, 0.35], [0.2, 0.1], [d, 0.35]),
    rough: points([0, 0.12], [d, 0.4]),
    tilt: 4200,
    formants: [{ f: points([0, 900], [0.3, 1350], [d, 800]), bw: 300, g: 1 }, { f: 2350, bw: 420, g: 0.7 }, { f: 3700, bw: 600, g: 0.4 }, { f: 520, bw: 260, g: 0.35 }],
  }), sr, 0.01);
  mix(x, snort(sr, 0.5), sr, d + 0.05, 0.3);
  return level([x]);
};
const lion: Make = (sr, i) => {
  const roars = i ? 1 : 2;
  const x = buffer(sr, roars * 1.75 + 1.5);
  const roar = (start: number, d: number, a: number): void => {
    const k = rr(0.94, 1.05);
    const r = voice(sr, d, {
      f0: points([0, 88 * k], [d * 0.25, 178 * k], [d * 0.5, 158 * k], [d, 72 * k]),
      amp: points([0, 0], [d * 0.22, 0.95], [d * 0.45, 1], [d, 0]),
      breath: points([0, 0.5], [d * 0.3, 0.4], [d, 0.65]),
      rough: 0.9,
      tilt: 2400,
      formants: [{ f: points([0, 280], [d * 0.3, 560], [d, 260]), bw: 170, g: 1 }, { f: points([0, 750], [d * 0.3, 1180], [d, 700]), bw: 300, g: 0.62 }, { f: 2350, bw: 700, g: 0.22 }, { f: 130, bw: 90, g: 0.7 }],
    });
    // Two membranes fighting each other: the rattle inside the roar.
    let ph = 0;
    shape(r, sr, (t) => {
      ph += (16 / sr) * lerp(47, 24, t / d);
      return 0.55 + 0.45 * Math.cos(ph * 2 * Math.PI);
    });
    mix(x, r, sr, start, a);
  };
  for (let n = 0; n < roars; n++) roar(0.01 + n * 1.72, 1.6, 1 - n * 0.15);
  for (let n = 0; n < 3; n++) roar(roars * 1.72 + n * 0.46, 0.36, 0.5 - n * 0.12);
  return level([drive(level([x], 2.2)[0]!, 1)]);
};
const laugh: Make = (sr, i) => {
  const n = [6, 5][i]!;
  const base = [390, 335][i]!;
  const x = buffer(sr, n * 0.2 + 0.4);
  let t = 0.01;
  for (let h = 0; h < n; h++) {
    const f = base * semis(5 * Math.exp(-h * 0.45) - h * 0.55) * rr(0.98, 1.02);
    const d = 0.105 + 0.008 * h;
    mix(x, voice(sr, d + 0.06, {
      f0: points([0, f * 0.94], [0.06, f * 1.05], [d + 0.06, f * 0.88]),
      amp: points([0, 0], [0.03, 0.18], [0.055, 1], [0.1, 0.75], [d + 0.06, 0]),
      breath: points([0, 0.95], [0.04, 0.85], [0.065, 0.16], [d, 0.3], [d + 0.06, 0.8]),
      rough: 0.06,
      tilt: 2300,
      formants: [{ f: 790 - 14 * h, bw: 110, g: 1 }, { f: 1330, bw: 140, g: 0.75 }, { f: 2850, bw: 220, g: 0.34 }, { f: 3900, bw: 300, g: 0.15 }],
    }), sr, t, 1 - 0.1 * h);
    t += 0.172 + 0.007 * h;
  }
  return level([x]);
};
const sigh: Make = (sr, i) => {
  const d = [1.7, 1.45][i]!;
  const x = voice(sr, d, {
    f0: points([0, 265], [0.25, 285], [d, 170]),
    amp: points([0, 0], [0.22, 0.9], [0.5, 1], [d * 0.7, 0.45], [d, 0]),
    breath: points([0, 0.97], [0.3, 0.8], [0.7, 0.88], [d, 1]),
    rough: 0.04,
    tilt: 3600,
    formants: [{ f: points([0, 520], [0.4, 760], [d, 480]), bw: 140, g: 1 }, { f: points([0, 1500], [0.4, 1250], [d, 1050]), bw: 190, g: 0.9 }, { f: 2700, bw: 300, g: 0.6 }, { f: 4200, bw: 700, g: 0.3 }],
  });
  return level([x]);
};

// ---------------------------------------------------------------- things

const thunderNear = (kit: Kit): AudioBuffer =>
  kit.print(
    'thunder-near',
    (sr) => {
      const dur = 6.5;
      // The channel tears first, then its far ends arrive one after another.
      const claps = [{ t: 0.02, a: 1, d: 0.16 }, { t: 0.13, a: 0.8, d: 0.2 }, { t: 0.3, a: 0.95, d: 0.5 }, { t: 0.95, a: 0.6, d: 0.8 }, { t: 1.9, a: 0.45, d: 1 }, { t: 3, a: 0.26, d: 1.1 }];
      const env = (t: number): number => {
        let a = 0;
        for (const p of claps) if (t > p.t) a += p.a * Math.min(1, (t - p.t) / (0.004 + p.t * 0.05)) * Math.exp(-(t - p.t) / p.d);
        return a * clamp((dur - t) / 2);
      };
      return level([0, 1].map(() => {
        const wob = Array.from({ length: 90 }, () => rr(0.3, 1));
        const roll = (t: number): number => {
          const p = t * 11;
          return lerp(wob[Math.floor(p) % 90]!, wob[(Math.floor(p) + 1) % 90]!, p % 1);
        };
        const x = noise(sr, dur, (t) => env(t) * roll(t));
        const bite = noise(sr, 0.9, (t) => env(t) * (Math.random() ** 3 * 2) * Math.exp(-t / 0.22));
        svf(x, sr, 'lp', (t) => 110 + 1500 * Math.exp(-t / 0.42), 0.8);
        svf(x, sr, 'lp', (t) => 240 + 2600 * Math.exp(-t / 0.5), 0.6);
        mix(x, svf(svf(bite, sr, 'hp', 700), sr, 'lp', 5200), sr, 0, 0.22);
        svf(x, sr, 'hp', 30);
        return drive(level([x], 2.4)[0]!, 1);
      }));
    },
    true,
  );
const brass = (kit: Kit, midi: number, dur: number): AudioBuffer =>
  kit.print(`brass-${midi}-${dur}`, (sr) => {
    const f = hz(midi);
    const x = buffer(sr, dur);
    const amp = points([0, 0], [0.035, 0.85], [0.09, 0.7], [dur - 0.12, 0.82], [dur, 0]);
    const lip = (t: number): number => f * (1 - 0.035 * Math.exp(-t / 0.018) + 0.0045 * Math.sin(t * 2 * Math.PI * 5.4) * clamp((t - 0.35) * 3));
    // Brass gets brighter as it gets louder: every harmonic has its own opening point.
    const count = Math.min(20, Math.floor(9000 / f));
    const tone = Array.from({ length: count + 1 }, (_, h) => 1 / (1 + ((f * h) / 1500) ** 2.1) / (1 + (1150 / (f * h || 1)) ** 1.2));
    let at = -1;
    let a = 0;
    additive(x, sr, lip, count, (t, h) => {
      if (t !== at) [at, a] = [t, amp(t)];
      return tone[h]! * a ** (1 + h * 0.22);
    });
    mix(x, svf(noise(sr, 0.05, pluckEnv(0.004, 0.012)), sr, 'bp', 1500, 0.8), sr, 0, 0.12);
    return level([x]);
  });
export const splashPrint = (sr: number, big: number): Samples => {
  const dur = 0.7 + 0.7 * big;
  const x = noise(sr, dur, (t) => pluckEnv(0.006, 0.05 + 0.09 * big)(t) + 0.32 * pluckEnv(0.05, 0.16 + 0.1 * big, 0.06)(t));
  svf(x, sr, 'bp', points([0, 900], [0.05, 2900], [dur, 1500]), 0.55);
  // The hole closing: a deep gulp, then a spray of small drops falling back.
  bubble(x, sr, 0.03, 300 - 70 * big, 0.55 + 0.4 * big, false, 1.5);
  const drops = 16 + Math.floor(26 * big);
  for (let i = 0; i < drops; i++) bubble(x, sr, 0.05 + (dur - 0.2) * Math.random() ** 1.6, rr(600, 3400), rr(0.05, 0.32), false, 3);
  return level([fade(x, sr, 0, 0.2)])[0]!;
};
const fish: Make = (sr) => {
  const x = buffer(sr, 1.1);
  mix(x, svf(noise(sr, 0.09, pluckEnv(0.003, 0.016)), sr, 'bp', 2100, 0.7), sr, 0, 0.55);
  bubble(x, sr, 0.012, rr(420, 520), 0.9, false, 5);
  const back = rr(0.34, 0.46);
  bubble(x, sr, back, rr(330, 400), 1, false, 5.5);
  mix(x, svf(noise(sr, 0.16, pluckEnv(0.006, 0.035)), sr, 'bp', 1500, 0.6), sr, back, 0.75);
  for (let i = 0; i < 11; i++) bubble(x, sr, back + 0.04 + 0.5 * Math.random() ** 1.7, rr(700, 2300), rr(0.06, 0.34), false, 4);
  return level([fade(x, sr, 0, 0.1)]);
};
/** Whatever the take and its speed, a whoosh is loudest this many seconds after it is asked for: that is when the thing goes by. */
const WHOOSH_PEAK = 0.4;
const WHOOSH_SPREAD = 0.12;
const WHOOSHES = [0.9, 0.65, 1.2].map((d) => ({ d, mid: Math.min(d * 0.45, WHOOSH_PEAK * (1 - WHOOSH_SPREAD)) }));
const whoosh: Make = (sr, i) => {
  const { d, mid } = WHOOSHES[i]!;
  const pass = points([0, 0], [mid * 0.6, 0.25], [mid, 1], [mid + (d - mid) * 0.4, 0.4], [d, 0]);
  return level([0, 1].map((c) => {
    // Crosses from left to right as it passes.
    const side = (t: number): number => Math.sqrt(c ? clamp(t / d, 0.12, 0.9) : clamp(1 - t / d, 0.12, 0.9));
    const x = noise(sr, d, (t) => pass(t) * side(t));
    const y = x.slice();
    svf(x, sr, 'bp', points([0, 240], [mid, 1250], [d, 260]), 2.6);
    svf(y, sr, 'bp', points([0, 700], [mid, 3300], [d, 700]), 2.2);
    return mix(x, y, sr, 0, 0.4);
  }));
};
const crack: Make = (sr, i) => {
  const x = buffer(sr, 0.75);
  const snaps = [4, 6, 3][i]!;
  let t = 0.002;
  for (let n = 0; n < snaps; n++) {
    const main = n === snaps - 2;
    const a = main ? 1 : rr(0.15, 0.4);
    mix(x, click(sr, rr(1500, 3200), main ? 0.004 : 0.0015), sr, t, a * 1.5);
    modes(x, sr, [{ f: rr(170, 240), a: 0.5 * a, d: 0.12 }, { f: rr(420, 620), a: 0.45 * a, d: 0.08 }, { f: rr(980, 1400), a: 0.4 * a, d: 0.05 }, { f: rr(2100, 2900), a: 0.25 * a, d: 0.03 }], t);
    t += main ? rr(0.05, 0.09) : rr(0.025, 0.1);
  }
  // Splinters pattering down.
  for (let n = 0; n < 9; n++) mix(x, click(sr, rr(1800, 4600), 0.0012), sr, t + 0.32 * Math.random() ** 1.4, rr(0.05, 0.2));
  return level([fade(x, sr, 0, 0.1)]);
};
const creak: Make = (sr, i) => {
  const d = [1.5, 1.1, 1.9][i]!;
  const x = buffer(sr, d + 0.2);
  // Stick and slip: each release is a tiny knock; as the hinge moves faster they fuse into a groan.
  const pace = [points([0, 26], [d * 0.35, 92], [d * 0.6, 70], [d, 21]), points([0, 60], [d * 0.5, 128], [d, 44]), points([0, 19], [d * 0.3, 52], [d * 0.55, 34], [d * 0.8, 83], [d, 30])][i]!;
  const amp = points([0, 0], [0.12, 0.7], [d * 0.6, 1], [d, 0]);
  const k = [1, 1.25, 0.82][i]!;
  for (let t = 0.01; t < d; t += rr(0.88, 1.12) / pace(t)) {
    x[Math.floor(t * sr)]! += amp(t) * rr(0.6, 1);
    x[Math.floor(t * sr) + 1]! -= amp(t) * 0.5;
  }
  const dry = x.slice();
  svf(x, sr, 'bp', 540 * k, 9);
  const out = buffer(sr, d + 0.2);
  mix(out, x, sr, 0, 6);
  for (const [f, q, g] of [[930, 14, 6.5], [1420, 16, 5.5], [2260, 14, 3.4], [3300, 10, 1.6]] as const) mix(out, svf(dry.slice(), sr, 'bp', f * k, q), sr, 0, g);
  return level([out]);
};
export const glassPing = (kit: Kit): AudioBuffer =>
  take(kit, 'ping', 3, (sr, i) => {
    const x = buffer(sr, 2);
    const f = [1710, 1920, 1525][i]!;
    modes(x, sr, [[1, 0.55, 1.7], [1.0027, 0.3, 1.5], [2.32, 0.3, 1], [4.25, 0.24, 0.55], [6.63, 0.12, 0.25], [9.38, 0.06, 0.12]].map(([r, a, d]) => ({ f: f * r!, a: a!, d: d! })), 0.001);
    mix(x, click(sr, 6000, 0.0006), sr, 0, 0.3);
    return level([fade(x, sr, 0, 0.5)]);
  });
const page: Make = (sr, i) => {
  const d = [0.72, 0.6, 0.85][i]!;
  const x = noise(sr, d, points([0, 0], [0.05, 0.35], [d * 0.45, 0.5], [d * 0.62, 1], [d * 0.72, 0.3], [d, 0]));
  svf(x, sr, 'bp', points([0, 1500], [d * 0.5, 3600], [d * 0.65, 2300], [d, 1300]), 0.7);
  // Fibres: the sheet crackles as it bends.
  const grain = Array.from({ length: 260 }, () => 0.25 + 0.75 * Math.random() ** 1.6);
  shape(x, sr, (t) => grain[Math.floor(t * 240) % 260]!);
  mix(x, svf(noise(sr, 0.12, pluckEnv(0.004, 0.022)), sr, 'bp', 520, 0.8), sr, d * 0.6, 0.8);
  for (let n = 0; n < 14; n++) mix(x, click(sr, rr(2500, 6500), 0.0008), sr, rr(0.03, d * 0.9), rr(0.1, 0.35));
  return level([fade(svf(x, sr, 'hp', 180), sr, 0.004, 0.08)]);
};
const footstep: Make = (sr, i) => {
  const x = buffer(sr, 0.42);
  const k = rr(0.94, 1.06);
  sine(x, sr, { f: (t) => k * (74 + 60 * Math.exp(-t / 0.016)), amp: pluckEnv(0.002, 0.03), harmonics: [0.8, 0.25] });
  mix(x, svf(noise(sr, 0.09, pluckEnv(0.002, 0.014)), sr, 'bp', 520 * k, 0.8), sr, 0, 0.9);
  // Heel, roll, toe over loose gravel.
  const grit = 26 + 6 * i;
  for (let g = 0; g < grit; g++) {
    const t = 0.012 + 0.27 * Math.random() ** 1.15;
    const w = 0.35 + 0.65 * Math.exp(-(((t - 0.17) / 0.06) ** 2));
    mix(x, click(sr, rr(1300, 5200), rr(0.0008, 0.003), 1.1), sr, t, w * rr(0.12, 0.62));
  }
  return level([fade(x, sr, 0, 0.08)]);
};
/** Two staves meeting: a dry knock with the ring of the wood in it. */
const knock: Make = (sr, i) => {
  const x = buffer(sr, 0.5);
  const k = [1, 0.88, 1.13, 0.95][i]!;
  modes(x, sr, [{ f: 412 * k, a: 0.9, d: 0.075 }, { f: 690 * k, a: 0.6, d: 0.055 }, { f: 1130 * k, a: 0.5, d: 0.04 }, { f: 1890 * k, a: 0.28, d: 0.024 }, { f: 3050 * k, a: 0.14, d: 0.014 }], 0.001);
  mix(x, click(sr, 2100 * k, 0.0022), sr, 0, 1.1);
  // They grate along one another as they part.
  mix(x, svf(noise(sr, 0.12, pluckEnv(0.012, 0.026)), sr, 'bp', 1500 * k, 1.1), sr, 0.02, 0.16);
  return level([fade(x, sr, 0, 0.06)]);
};
/** Something heavy put down on earth. */
const thud: Make = (sr, i) => {
  const x = buffer(sr, 0.7);
  const k = [1, 0.9, 1.1][i]!;
  sine(x, sr, { f: (t) => k * (48 + 54 * Math.exp(-t / 0.03)), amp: pluckEnv(0.003, 0.085), harmonics: [1, 0.35, 0.12] });
  mix(x, svf(noise(sr, 0.2, pluckEnv(0.003, 0.03)), sr, 'bp', 330 * k, 0.7), sr, 0, 1.3);
  for (let g = 0; g < 14; g++) mix(x, click(sr, rr(900, 3600), rr(0.001, 0.003)), sr, 0.03 + 0.3 * Math.random() ** 1.4, rr(0.04, 0.16));
  return level([fade(drive(x, 1.3), sr, 0, 0.12)]);
};
export const drumPrint = (kit: Kit): AudioBuffer =>
  take(kit, 'drum', 2, (sr, i) => {
    const x = buffer(sr, 1.6);
    const f = i ? 88 : 82;
    sine(x, sr, { f: (t) => f * (1 + 0.42 * Math.exp(-t / 0.028)), amp: (t) => 0.8 * pluckEnv(0.0015, 0.22)(t), harmonics: [1, 0.22, 0.1] });
    // Skin modes over a frame.
    modes(x, sr, [[1.594, 0.5, 0.55], [2.136, 0.42, 0.42], [2.296, 0.36, 0.36], [2.653, 0.32, 0.32], [2.918, 0.4, 0.28], [3.6, 0.46, 0.22], [4.9, 0.42, 0.16], [6.4, 0.36, 0.12], [8.7, 0.28, 0.08]].map(([r, a, d]) => ({ f: f * r!, a: a!, d: d! })), 0.001);
    mix(x, svf(noise(sr, 0.12, pluckEnv(0.0008, 0.015)), sr, 'bp', 900, 0.5), sr, 0, 1.9);
    return level([fade(drive(x, 1.6), sr, 0, 0.4)]);
  });

// ---------------------------------------------------------------- how each one is played

const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
const once = (mix: { trim: number; wet: number }, name: string, takes: number, make: Make, spread = 0.06, half = false): EventDef => ({
  ...mix,
  play: (e) => e.play(take(e.kit, name, takes, make, half), 0, { rate: rr(1 - spread, 1 + spread) }),
});

export const EVENTS: Record<EventType, EventDef> = {
  thunder: {
    trim: 0.608,
    wet: 0.5,
    play: (e) => (e.exact || Math.random() < 0.55 ? e.play(thunderNear(e.kit), 0, { rate: rr(0.82, 1.08) }) : e.play(thunderRoll(e.kit), 0, { rate: rr(0.8, 1.1), gain: 0.9 })),
  },
  bell: {
    trim: 1.12,
    wet: 0.6,
    play(e) {
      const { buf, rate } = bellAt(e.kit, e.key.root(52));
      const tolls = e.exact || Math.random() < 0.35 ? 1 : 2;
      for (let i = 0; i < tolls; i++) e.play(buf, i * 2.6, { rate, gain: 1 - i * 0.22 });
    },
  },
  gong: { trim: 0.674, wet: 0.5, play: (e) => e.play(gongPrint(e.kit), 0, { rate: rr(0.94, 1.04) }) },
  chime: {
    trim: 0.382,
    wet: 0.6,
    play(e) {
      const root = e.key.root(79);
      const n = 3 + Math.floor(Math.random() * 5);
      let t = 0;
      for (let i = 0; i < n; i++) {
        const { buf, rate } = tubeAt(e.kit, root + e.key.sweet(Math.floor(rr(0, 7))));
        e.play(buf, t, { rate, gain: rr(0.3, 0.85), pan: rr(-0.3, 0.3) });
        t += rr(0.05, 0.42);
      }
    },
  },
  crow: once({ trim: 0.441, wet: 0.4 }, 'crow', 3, crow),
  owl: once({ trim: 0.119, wet: 0.6 }, 'owl', 2, owl, 0.03, true),
  hawk: once({ trim: 0.137, wet: 0.6 }, 'hawk', 2, hawk),
  dove: once({ trim: 0.119, wet: 0.35 }, 'dove', 2, dove, 0.03, true),
  wolf: {
    trim: 0.175,
    wet: 0.8,
    play(e) {
      e.play(e.kit.print('wolf-0', (sr) => wolf(sr, 0), true), 0, { rate: rr(0.95, 1.04) });
      if (Math.random() < 0.5) e.play(e.kit.print('wolf-1', (sr) => wolf(sr, 1), true), rr(1.3, 2.2), { rate: rr(0.96, 1.05), gain: 0.4, pan: rr(-0.6, 0.6) });
    },
  },
  dog: once({ trim: 0.442, wet: 0.4 }, 'dog', 3, dog),
  horse: once({ trim: 0.239, wet: 0.3 }, 'horse', 3, horse),
  lion: once({ trim: 0.354, wet: 0.4 }, 'lion', 2, lion, 0.05, true),
  swordRing: { trim: 0.443, wet: 0.45, play: (e) => e.play(bladePrint(e.kit), 0, { rate: rr(0.96, 1.05) }) },
  swordClash: { trim: 0.837, wet: 0.35, play: (e) => e.play(clashPrint(e.kit), 0, { rate: rr(0.93, 1.07) }) },
  trumpet: {
    trim: 0.254,
    wet: 0.6,
    play(e) {
      const root = e.key.root(57);
      const f = e.key.fifth;
      // Calls a natural trumpet can play: roots, fifths and octaves only.
      const calls: [number, number, number][][] = [
        [[f, 0, 0.16], [f, 0.18, 0.16], [12, 0.36, 1.15]],
        [[0, 0, 0.42], [f, 0.45, 0.16], [f, 0.63, 0.16], [12, 0.82, 1.15]],
        [[f, 0, 0.42], [12, 0.45, 0.16], [f, 0.63, 0.16], [12, 0.82, 1.15]],
      ];
      for (const [n, t, d] of calls[Math.floor(Math.random() * 3)]!) {
        const buf = brass(e.kit, root + n, d);
        e.play(buf, t, { gain: 0.8 });
        e.play(buf, t + 0.017, { gain: 0.42, rate: 1.0035, pan: 0.3 });
      }
    },
  },
  coin: { trim: 0.51, wet: 0.25, play: (e) => e.play(coinPrint(e.kit), 0, { rate: rr(0.93, 1.08) }) },
  splash: once({ trim: 0.524, wet: 0.3 }, 'splash', 2, (sr, i) => splashPrint(sr, i), 0.1),
  fish: once({ trim: 0.434, wet: 0.3 }, 'fish', 3, fish, 0.08),
  whoosh: {
    trim: 0.283,
    wet: 0.3,
    play(e) {
      const i = Math.floor(Math.random() * WHOOSHES.length);
      const rate = rr(1 - WHOOSH_SPREAD, 1 + WHOOSH_SPREAD);
      e.play(e.kit.print(`whoosh-${i}`, (sr) => whoosh(sr, i)), WHOOSH_PEAK - WHOOSHES[i]!.mid / rate, { rate });
    },
  },
  crack: once({ trim: 2.69, wet: 0.35 }, 'crack', 3, crack, 0.08),
  creak: once({ trim: 1.07, wet: 0.35 }, 'creak', 3, creak, 0.08),
  laugh: once({ trim: 0.305, wet: 0.55 }, 'laugh', 2, laugh, 0.05),
  sigh: once({ trim: 0.214, wet: 0.6 }, 'sigh', 2, sigh, 0.06),
  glass: {
    trim: 0.324,
    wet: 0.45,
    play(e) {
      const buf = glassPing(e.kit);
      const rate = rr(0.95, 1.06);
      e.play(buf, 0, { rate });
      if (!e.exact && Math.random() < 0.5) e.play(buf, rr(0.06, 0.12), { rate: rate * 1.122, gain: 0.5 });
    },
  },
  page: once({ trim: 0.313, wet: 0.15 }, 'page', 3, page, 0.08),
  sparkle: {
    trim: 0.308,
    wet: 0.8,
    play(e) {
      const root = e.key.root(84);
      const n = 7 + Math.floor(Math.random() * 5);
      const up = Math.random() < 0.6;
      let t = 0;
      for (let i = 0; i < n; i++) {
        const m = root + e.key.sweet(up ? i : n - 1 - i);
        const { buf, rate } = i % 3 === 2 ? tubeAt(e.kit, m) : { buf: tine(e.kit, m), rate: 1 };
        e.play(buf, t, { rate, gain: 0.7 * Math.sin((Math.PI * (i + 1)) / (n + 1)) ** 0.7 * rr(0.6, 1), pan: rr(-0.5, 0.5), minor: true });
        t += rr(0.045, 0.1);
      }
      const { buf, rate } = glassTone(e.kit, root + e.key.fifth);
      e.play(buf, 0.1, { rate, gain: 0.3 });
    },
  },
  footstep: {
    trim: 1.44,
    wet: 0.25,
    play(e) {
      const n = e.exact ? 1 : 2 + Math.floor(Math.random() * 3);
      const pace = rr(0.5, 0.62);
      for (let i = 0; i < n; i++) e.play(take(e.kit, 'footstep', 4, footstep), i * pace * rr(0.96, 1.04), { rate: rr(0.94, 1.06), gain: rr(0.75, 1), pan: i % 2 ? 0.08 : -0.08 });
    },
  },
  hoof: { trim: 0.85, wet: 0.2, play: (e) => e.play(any(hooves)(e.kit), 0, { rate: rr(0.94, 1.06), gain: rr(0.85, 1), pan: rr(-0.1, 0.1) }) },
  stride: {
    trim: 0.72,
    wet: 0.12,
    play(e) {
      // Hind foot, diagonal pair, leading fore; then all four are off the ground, and the horse breathes out.
      const s = e.pace ?? 0.5;
      for (const [t, g, pan] of [[0, 0.7, -0.2], [0.21, 0.78, 0.05], [0.43, 1, 0.2]] as const) e.play(any(hooves)(e.kit), t * s + rr(0, 0.008), { gain: g * rr(0.88, 1), rate: rr(0.93, 1.06), pan });
      e.play(any(hooves)(e.kit), 0.21 * s + rr(0.014, 0.026), { gain: 0.4, rate: rr(1.02, 1.14), pan: -0.15, minor: true });
      e.play(any(jingles)(e.kit), 0.45 * s, { gain: rr(0.1, 0.2), rate: rr(0.94, 1.08), pan: 0.12, minor: true });
      e.play(any(pant)(e.kit), 0.5 * s, { gain: rr(0.13, 0.22), rate: rr(0.96, 1.1), pan: -0.1, minor: true });
    },
  },
  hammer: { trim: 0.75, wet: 0.3, play: (e) => e.play(any(hammers)(e.kit), 0, { rate: rr(0.985, 1.015), gain: rr(0.85, 1) }) },
  heart: { trim: 0.62, wet: 0.2, play(e) { e.play(heart[0]!(e.kit), 0); e.play(heart[1]!(e.kit), 0.27, { gain: 0.62 }); } },
  chain: {
    trim: 0.5,
    wet: 0.4,
    play(e) { for (let i = 0; i < 6; i++) e.play(any(jingles)(e.kit), i * 0.055 + rr(0, 0.03), { rate: rr(0.42, 0.62), gain: (1 - i * 0.12) * rr(0.7, 1), pan: rr(-0.2, 0.2) }); },
  },
  knock: once({ trim: 1.1, wet: 0.35 }, 'knock', 4, knock, 0.05),
  thud: once({ trim: 0.8, wet: 0.25 }, 'thud', 3, thud, 0.05),
  drum: {
    trim: 0.457,
    wet: 0.4,
    play(e) {
      const pattern = [[0], [0, 0.62], [0, 0.21, 0.62]][e.exact ? 0 : Math.floor(Math.random() * 3)]!;
      pattern.forEach((t, i) => e.play(drumPrint(e.kit), t, { rate: rr(0.985, 1.015), gain: i === 1 && pattern.length === 3 ? 0.55 : 1 }));
    },
  },
};

/** Loose foil and metal, used to season other sounds. */
export const rattle = (kit: Kit): AudioBuffer => jingles[Math.floor(Math.random() * jingles.length)]!(kit);
