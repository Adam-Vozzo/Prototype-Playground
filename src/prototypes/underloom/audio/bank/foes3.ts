/** The great opponents who sing, more or less: the Provost, the Reader, Dam Tinea, the Old Kite, Old Pike. What the words are: foes.ts. */
import { air, Biquad, bow, creak, grains, pipe, pluck, ring, rumble, sieve, tone, type Tape } from '../dsp.ts';
import { act, card, type Shelf } from './kit.ts';
import { clack, cloth, sheet, thud } from './shapes.ts';
import { foe, low, slide, strain, TAU } from './throats.ts';
import type { Throat } from './warn.ts';

const soft = { rank: 7, takes: 3 },
  once = { rank: 8, takes: 1, loose: 0 };

/* ---------- the Provost: a bell four metres tall that would like some quiet ---------- */

/** A bell's own partials: the hum, the note, the third that is always minor, the fifth, the octave. */
const lip = [[0.5, 0.5], [1, 0.9], [1.19, 0.45], [1.5, 0.3], [2, 0.5], [2.67, 0.2]] as const;
const bell: Throat = {
  press: 2.2,
  slide: (d, t, dur, k, g) => (slide(d, t, dur, (u) => 262 * k(u), g, lip), air(d, t, { f0: 1600 * k(0), f1: 1600 * k(1), q: 3, dur, gain: 0.3, up: 0.03, down: 0.02 })),
  // Struck, and a hand laid on it, or one wouldn't hear the next.
  knock: (d, t, k, g, gap) => (ring(d, t, 'bell', 330 * k, { dur: Math.min(0.4, gap * 0.9 + 0.04), gain: 1.5 * g }), clack(d, t, 780 * k, 0.6 * g, 0.05)),
  /** Shh. */
  breath(d, t, dur, k, g) {
    const i0 = Math.round(t * d.sr),
      n = Math.round(dur * d.sr),
      a = new Biquad();
    for (let i = 0; i < n; i++) {
      const u = i / n;
      if (i % 64 === 0) a.set('bandpass', 1500 * k * (1 + 0.6 * u), 0.8, d.sr);
      d.x[i0 + i] += a.run(d.rand() * 2 - 1) * 2 * g(u) * Math.min(1, i / 600);
    }
  },
  weight: low,
};
const provost = foe('provost', bell, {
  lid: { way: 'away', long: 1.25, k: 0.75, comes: 'above' },
  bow: { way: 'behind', long: 1 },
  hush: { way: 'jump', long: 1.05 },
  tongue: { way: 'duck', long: 1 },
  string: { way: 'away', long: 1.1, k: 1.2, comes: 'along' },
  roll: { way: 'away', long: 1.25, comes: 'past' },
  peal: { way: 'jump', long: 0.95, k: 1.12 },
  peal2: { way: 'jump', long: 0.8, k: 1.35 },
}, {
  /** Rubbed round the lip until it sings, and then once, properly. */
  wake: card(-16, (d, long) => (slide(d, 0, long * 0.7, () => 196, (u) => 0.8 * u * u, lip), ring(d, long * 0.7, 'bell', 196, { dur: long * 0.3, gain: 1.6 }), long), { ...once, long: 2.4, reach: 80 }),
  /** The felt on its clapper. */
  hurt: card(-18, (d) => (thud(d, 0, 165, 0.2, 1.1), air(d, 0, { f0: 520, f1: 240, q: 0.6, dur: 0.16, gain: 0.8, attack: 0.008 }), sieve(d, 'lowpass', 800), 0.24), soft),
  armour: card(-19, (d) => (ring(d, 0, 'bell', 523, { dur: 1, gain: 1.4, loose: 0.004 }), clack(d, 0, 900, 0.4, 0.05), 0.9), soft),
  down: card(-16, (d) => (ring(d, 0, 'bell', 147, { dur: 0.9, gain: 1.6, loose: 0.01 }), thud(d, 0, 100, 0.4, 1.2), ring(d, 0.22, 'bell', 165, { dur: 0.5, gain: 0.6, dull: 0.2 }), 1), { rank: 8, reach: 70 }),
  turn: card(-15, (d) => ([[0, 262], [0.36, 233], [0.72, 196]].forEach(([t, f]) => ring(d, t, 'bell', f, { dur: 1, gain: 1.3 })), 1.8), { ...once, reach: 80 }),
  /** One, a long way down, with a hand on it; and it listens to that until there is nothing left, and is content. */
  end: card(-24, (d) => (ring(d, 0, 'bell', 131, { dur: 3, gain: 1.4, dull: 0.35 }), air(d, 1.2, { f0: 900, f1: 500, q: 0.8, dur: 1.5, gain: 0.12, up: 0.7, down: 0.7 }), 3.1), once),
  settle: card(-25, (d) => (ring(d, 0, 'bell', 196, { dur: 1.6, gain: 1.2, dull: 0.35 }), 1.6), { ...once, rank: 6 }),
}, { reach: 65, level: -12 });

/* ---------- the Reader: paper. A card held into a turning wheel has a note, and that is the only one it has ---------- */

const buzz = [[1, 0.6], [2, 0.35], [3, 0.4], [4, 0.35], [5, 0.5], [6, 0.5], [7, 0.4], [9, 0.25], [11, 0.15]] as const;
const flick = (d: Tape, t: number, g: number) => (air(d, t, { f0: 4200, f1: 1500, q: 0.8, dur: 0.05, gain: g, attack: 0.001 }), clack(d, t, 940, 0.5 * g, 0.05));
const paper: Throat = {
  press: 1.8,
  slide: (d, t, dur, k, g) => (slide(d, t, dur, (u) => 165 * k(u), (u) => 0.8 * g(u), buzz), air(d, t, { f0: 2900 * k(0) ** 0.6, f1: 2900 * k(1) ** 0.6, q: 1.1, dur, gain: 0.28, up: 0.02, down: 0.02 })),
  knock: (d, t, k, g, gap) => (air(d, t, { f0: 3000, f1: 1000, q: 0.7, dur: Math.min(0.07, gap), gain: 1.5 * g, attack: 0.001 }), clack(d, t, 860 * k, 1.1 * g, Math.min(0.2, gap + 0.03)), tone(d, t, { f0: 330 * k, f1: 240 * k, dur: Math.min(0.14, gap), gain: 0.9 * g })),
};
const reader = foe('reader', paper, {
  low: { way: 'jump', long: 1.05 },
  fan: { way: 'duck', long: 1.15 },
  pack: { way: 'away', long: 1.2, k: 0.85, comes: 'above' },
  fence: { way: 'close', long: 1.5, far: 2.6 },
  low2: { way: 'jump', long: 0.85, k: 1.25 },
  row: { way: 'away', long: 1.1, k: 1.1, comes: 'along' },
  flail: { way: 'away', long: 0.95, k: 0.7, comes: 'above' },
  grasp: { way: 'away', long: 0.95, k: 1.3 },
  clap: { way: 'jump', long: 0.95, k: 0.8 },
}, {
  /** The pack, shuffled: apart, together, and squared on the table. */
  wake: card(-16, (d, long) => {
    grains(d, 0, { dur: long * 0.36, rate: [24, 70], f: [2300, 2900], spread: 0.15, q: 2.5, gain: [0.5, 0.7], len: 0.012, loose: 0.1 });
    grains(d, long * 0.44, { dur: long * 0.36, rate: [80, 34], f: [2900, 2100], spread: 0.15, q: 2.5, gain: [0.7, 0.6], len: 0.012, loose: 0.1 });
    for (const u of [0.86, 0.93]) (clack(d, long * u, 620, 1, 0.08), flick(d, long * u, 0.7));
    return long;
  }, { ...once, long: 2.4 }),
  hurt: card(-18, (d) => (cloth(d, 0, 0.15, 1.1, 700), thud(d, 0, 230, 0.11, 0.8), sieve(d, 'lowpass', 1700), 0.18), soft),
  /** The edge of a pack, squared. */
  armour: card(-18.5, (d) => (clack(d, 0, 1240, 1.6, 0.16), flick(d, 0, 1.2), ring(d, 0, 'plank', 1870, { dur: 0.14, gain: 0.7 }), 0.2), soft),
  down: card(-16, (d) => (thud(d, 0, 150, 0.22, 0.9), air(d, 0, { f0: 2400, f1: 800, q: 0.6, dur: 0.3, gain: 1 }), grains(d, 0.06, { dur: 0.75, rate: [70, 12], f: [2500, 1700], spread: 0.3, q: 2.5, gain: [0.6, 0.25], len: 0.014, loose: 0.7 }), 0.9), { rank: 8 }),
  /** It turns the page, and there is another. */
  turn: card(-16, (d) => (sheet(d, 0, 0.5, 1), sheet(d, 0.65, 0.35, 1), slide(d, 0.95, 0.5, (u) => 165 + 80 * u, (u) => 0.6 * u, buzz), flick(d, 1.47, 1.2), 1.6), once),
  /** The last one, laid down, face up. */
  end: card(-25, (d) => (sheet(d, 0, 0.9, 0.7), flick(d, 1.4, 0.8), air(d, 1.42, { f0: 900, f1: 500, q: 0.8, dur: 0.5, gain: 0.3 }), 2), once),
  settle: card(-26, (d) => (flick(d, 0, 0.8), sheet(d, 0.3, 0.5, 0.5), 0.9), { ...once, rank: 6 }),
}, { level: -10.5 });

/* ---------- Dam Tinea: a hum, wings, and dust ---------- */

const moth: Throat = {
  slide(d, t, dur, k, g) {
    // Her wings go too fast to be counted, which is what keeps it from being a flutter.
    slide(d, t, dur, (u) => 233 * k(u), (u) => g(u) * (1 - 0.35 * (0.5 - 0.5 * Math.cos(TAU * 38 * u * dur))), [[1, 1], [2, 0.28], [3, 0.3], [4, 0.1]]);
    air(d, t, { f0: 930 * k(0), f1: 930 * k(1), q: 1.6, dur, gain: 0.6, up: 0.05, down: 0.04 });
  },
  knock(d, t, k, g, gap) {
    air(d, t, { f0: 1400 * k, f1: 210 * k, q: 0.6, dur: Math.min(0.2, gap + 0.03), gain: 2.1 * g, attack: 0.012 });
    tone(d, t, { f0: 190 * k, f1: 85 * k, dur: Math.min(0.18, gap + 0.04), gain: 1.1 * g, attack: 0.004 });
    // Dust, off both of them.
    air(d, t + 0.004, { f0: 6800, f1: 5200, q: 0.9, dur: Math.min(0.2, gap), gain: 0.5 * g, attack: 0.012 });
  },
  weight: low,
};
const tinea = foe('tinea', moth, {
  beat: { way: 'jump', long: 1.1 },
  fan: { way: 'duck', long: 1.15 },
  feel: { way: 'away', long: 0.95, k: 1.5, comes: 'above' },
  rush: { way: 'away', long: 1, comes: 'along' },
  dive: { way: 'away', long: 1.6, k: 0.8, comes: 'above' },
  pass: { way: 'duck', long: 1.3, k: 0.8, far: 3 },
  gust: { way: 'jump', long: 1.2, k: 0.8 },
  flop: { way: 'away', long: 1.7, heavy: true, comes: 'past' },
  beat2: { way: 'jump', long: 0.85, k: 1.25 },
}, {
  /** Who was that? */
  wake: card(-16, (d, long) => {
    slide(d, 0, long * 0.55, (u) => 147 - 14 * u, (u) => 0.7 * Math.sin(Math.PI * u), [[1, 1], [2, 0.3], [3, 0.2]]);
    slide(d, long * 0.5, long * 0.48, (u) => 165 + 68 * u * u, (u) => (0.3 + 0.7 * u) * Math.min(1, (1 - u) * 12) * (1 - 0.5 * (0.5 - 0.5 * Math.cos(TAU * long * 0.48 * (4 * u + 17 * u * u)))), [[1, 1], [2, 0.3], [3, 0.3]]);
    for (const u of [0.5, 0.64, 0.76, 0.86]) air(d, long * u, { f0: 260, f1: 620, q: 0.6, dur: long * 0.11, gain: 1.2, up: long * 0.04, down: long * 0.06 });
    return long;
  }, { ...once, long: 3, reach: 70 }),
  /** Fur. */
  hurt: card(-18, (d) => (thud(d, 0, 140, 0.18, 1), air(d, 0, { f0: 480, f1: 220, q: 0.5, dur: 0.18, gain: 1, attack: 0.012 }), sieve(d, 'lowpass', 700), 0.22), soft),
  /** The hard front of her head. */
  armour: card(-18, (d) => (clack(d, 0, 990, 1.6, 0.2), clack(d, 0, 1480, 0.8, 0.12), ring(d, 0, 'plank', 2210, { dur: 0.1, gain: 0.5 }), 0.24), soft),
  down: card(-14, (d) => (tone(d, 0, { f0: 120, f1: 44, dur: 0.45, gain: 1.2, attack: 0.012 }), air(d, 0, { f0: 700, f1: 190, q: 0.5, dur: 0.55, gain: 1.4, attack: 0.015 }), air(d, 0.35, { f0: 420, f1: 260, q: 0.6, dur: 0.4, gain: 0.6, up: 0.1, down: 0.25 }), 0.9), { rank: 8, reach: 60 }),
  turn: card(-15, (d) => {
    for (const [i, t] of [0, 0.3, 0.55, 0.76, 0.94, 1.1].entries()) air(d, t, { f0: 230 + 25 * i, f1: 600, q: 0.6, dur: 0.24, gain: 1.2, up: 0.07, down: 0.15 });
    slide(d, 0.5, 1.1, (u) => 175 + 58 * u, (u) => 0.7 * Math.sin(Math.PI * u), [[1, 1], [2, 0.3], [3, 0.3]]);
    return 1.65;
  }, { ...once, reach: 70 }),
  /** Two notes of a lullaby, and she has put her head down. */
  end: card(-24, (d) => (slide(d, 0, 0.9, () => 196, (u) => 0.8 * Math.sin(Math.PI * Math.sqrt(u)), [[1, 1], [2, 0.25]]), slide(d, 0.85, 1.7, (u) => 165 - 5 * u, (u) => 0.8 * Math.sin(Math.PI * Math.sqrt(u)), [[1, 1], [2, 0.25]]), cloth(d, 1.7, 1.2, 0.5, 300), 3), once),
  settle: card(-25, (d) => (slide(d, 0, 0.6, () => 196, (u) => Math.sin(Math.PI * Math.sqrt(u)), [[1, 1], [2, 0.25]]), slide(d, 0.55, 1, () => 165, (u) => Math.sin(Math.PI * Math.sqrt(u)), [[1, 1], [2, 0.25]]), 1.6), { ...once, rank: 6 }),
});

/* ---------- the Old Kite: a cry, a fourth upwards, as its kind have it (fauna3.ts, kite.*), but low, for it is large ---------- */

const cry = [[1, 1], [2, 0.24], [3, 0.12]] as const;
const storm: Throat = {
  slide(d, t, dur, k, g) {
    slide(d, t, dur, (u) => 392 * k(u) * (1 + 0.012 * Math.sin(TAU * 6 * u * dur)), g, cry);
    air(d, t, { f0: 392 * k(0), f1: 392 * k(1), q: 7, dur, gain: 1.6, up: 0.04, down: 0.03 });
    // The rope it is on.
    slide(d, t, dur, (u) => 98 * k(u) ** 0.5, (u) => 0.4 * g(u), [[1, 1], [2, 0.6], [3, 0.5], [4, 0.3], [5, 0.2]]);
  },
  knock(d, t, k, g, gap) {
    const dur = Math.min(0.26, gap * 0.75 + 0.03);
    slide(d, t, dur, (u) => 392 * k * 1.333 ** Math.min(1, u * 1.6), (u) => 1.1 * g * (1 - u) ** 0.7, cry);
    air(d, t, { f0: 900, f1: 280, q: 0.6, dur: Math.min(0.12, gap), gain: 1.1 * g, attack: 0.003 });
    tone(d, t, { f0: 190, f1: 90, dur: Math.min(0.12, gap), gain: 0.6 * g });
  },
};
const kite = foe('kite', storm, {
  bolt: { way: 'away', long: 1.6, k: 1.12, comes: 'spark' },
  stoop: { way: 'away', long: 1.5, k: 0.8, comes: 'above' },
  pass: { way: 'duck', long: 1.25 },
  trail: { way: 'jump', long: 1.2 },
  swing: { way: 'jump', long: 1.4, k: 0.8 },
  bolt2: { way: 'away', long: 0.95, k: 1.4, comes: 'spark' },
  lash: { way: 'jump', long: 1.15, k: 1.15 },
  shrug: { way: 'jump', long: 1, k: 0.7, far: 3 },
  clap: { way: 'duck', long: 1.4, k: 0.8 },
  peck: { way: 'away', long: 1, k: 1.25 },
}, {
  /** It calls, as it has every evening; and this time it gets up. */
  wake: card(-15, (d, long) => {
    pipe(d, 0, 392, { dur: long * 0.25, gain: 0.7, breath: 0.35, up: long * 0.04, down: long * 0.08 });
    pipe(d, long * 0.2, 523, { dur: long * 0.48, gain: 0.8, breath: 0.35, up: long * 0.05, down: long * 0.3, sway: [5.5, 0.012] });
    for (const u of [0.56, 0.72, 0.86]) (air(d, long * u, { f0: 200, f1: 560, q: 0.6, dur: long * 0.13, gain: 1.5, up: long * 0.03, down: long * 0.09 }), tone(d, long * u, { f0: 90, f1: 50, dur: long * 0.1, gain: 0.6 }));
    return long;
  }, { ...once, long: 3, reach: 110 }),
  /** Sailcloth. */
  hurt: card(-18, (d) => (cloth(d, 0, 0.18, 1.3, 480), thud(d, 0, 150, 0.16, 1), sieve(d, 'lowpass', 1100), 0.22), soft),
  /** Its spars. */
  armour: card(-18, (d) => (clack(d, 0, 740, 1.6, 0.24), pluck(d, 0, 494, { gain: 0.7, dur: 0.5, dark: 0.08, decay: 3 }), 0.5), soft),
  down: card(-14, (d) => (tone(d, 0, { f0: 125, f1: 42, dur: 0.5, gain: 1.2, attack: 0.01 }), air(d, 0, { f0: 800, f1: 200, q: 0.5, dur: 0.5, gain: 1.4, attack: 0.01 }), clack(d, 0.05, 220, 1, 0.26), creak(d, 0.2, { dur: 0.6, rate: [40, 10], f: [300, 520, 860], gain: 0.5, up: 0.05, down: 0.3 }), 0.95), { rank: 8, reach: 80 }),
  /** The rope takes the strain, and the cry goes up over it. */
  turn: card(-14.5, (d) => (bow(d, 0, 98, { dur: 1.1, gain: 0.8, up: 0.5, down: 0.2, bright: 9, from: 0.7, to: 1.3 }), slide(d, 0.7, 0.9, (u) => 392 * 1.333 ** Math.min(1, u * 2), (u) => Math.sin(Math.PI * Math.sqrt(u)), cry), 1.8), { ...once, reach: 110 }),
  /** The cry, and for once it isn't a question: it comes down again. */
  end: card(-23, (d) => (pipe(d, 0, 523, { dur: 0.7, gain: 0.7, breath: 0.35, up: 0.1, down: 0.3 }), pipe(d, 0.6, 392, { dur: 1.7, gain: 0.7, breath: 0.35, up: 0.1, down: 1.2, sway: [5, 0.01] }), cloth(d, 1.9, 1, 0.8, 260), 3), { ...once, reach: 80 }),
  settle: card(-24, (d) => (pipe(d, 0, 392, { dur: 1.1, gain: 0.7, breath: 0.35, up: 0.1, down: 0.7 }), cloth(d, 0.7, 0.8, 0.8, 260), 1.6), { ...once, rank: 6, reach: 80 }),
}, { reach: 80, level: -12 });

/* ---------- Old Pike: something very large that is only having lunch. Under water, like the Treadler, so all of it is between 100 and 450 Hz ---------- */

const growl = [[1, 0.6], [2, 0.9], [3, 0.5], [4, 0.35], [5, 0.2]] as const;
const bubbles = (d: Tape, t: number, dur: number, rate: [number, number], g: number) => grains(d, t, { dur, rate, f: [190, 270], spread: 0.35, gain: [g, g * 0.5], len: 0.09, loose: 0.8, sort: 'bubble' });
const jaw: Throat = {
  press: 2.1,
  slide(d, t, dur, k, g) {
    slide(d, t, dur, (u) => 92 * k(u), (u) => g(u) * (1 - 0.45 * (0.5 - 0.5 * Math.cos(TAU * 33 * u * dur))), growl);
    strain(d, t, dur, (u) => 210 * k(u) ** 0.8, (u) => 0.7 * g(u), () => 33, 6);
  },
  knock(d, t, k, g, gap) {
    clack(d, t, 285 * k, 1.5 * g, Math.min(0.34, gap + 0.05));
    tone(d, t, { f0: 175 * k, f1: 95 * k, dur: Math.min(0.3, gap + 0.05), gain: 0.5 * g, attack: 0.006 });
  },
  tock: (d, t, k, g) => (clack(d, t, 350 * k ** 0.3, 2.8 * g, 0.17), tone(d, t, { f0: 360, f1: 250, dur: 0.15, gain: 1.6 * g, attack: 0.002 })),
  weight: (d, t, dur, g) => slide(d, t, dur, (u) => 62 + 50 * u, (u) => 1.1 * g(u), [[1, 0.8], [2, 1], [3, 0.6]]),
};
const pike = foe('pike', jaw, {
  rise: { way: 'away', long: 1.9, k: 0.9, comes: 'below' },
  snap: { way: 'beat', long: 1.2, beat: 0.28 },
  pass: { way: 'away', long: 1.3, k: 1.1, comes: 'past' },
  tail: { way: 'jump', long: 1.2, far: 2.4 },
  // Everything in the water stops, and one stream of bubbles doesn't.
  rush: { way: 'away', long: 1.5, with: (d, dur) => bubbles(d, 0, dur, [26, 40], 0.12) },
  drop: { way: 'away', long: 1.6, k: 0.75, comes: 'above' },
  gulp: { way: 'away', long: 2.2, k: 1.5, beat: 0.3, heavy: true, with: (d, dur) => rumble(d, 0, { dur, f: 300, gain: 0.3, up: dur * 0.9, down: 0.03, lumps: 6 }) },
  rush2: { way: 'away', long: 1.15, k: 1.25, with: (d, dur) => bubbles(d, 0, dur, [34, 50], 0.09) },
}, {
  /** The floor of the pool has turned over, and it has an eye. */
  wake: card(-13, (d, long) => (slide(d, 0, long * 0.9, (u) => 58 + 50 * u * u, (u) => 0.4 + 0.6 * u, growl), strain(d, long * 0.2, long * 0.7, (u) => 180 + 80 * u, (u) => 0.6 * u, (u) => 8 + 24 * u, 6), clack(d, long * 0.92, 240, 2, long * 0.07), long), { ...once, long: 2.8, reach: 90 }),
  hurt: card(-15, (d) => (tone(d, 0, { f0: 170, f1: 75, dur: 0.22, gain: 1.2, attack: 0.008 }), bubbles(d, 0.03, 0.2, [40, 20], 0.4), 0.26), { ...soft, reach: 70 }),
  /** Teeth, or the back, which is as good as slate. */
  armour: card(-14, (d) => (clack(d, 0, 330, 2, 0.3), ring(d, 0, 'stone', 425, { dur: 0.3, gain: 0.8 }), ring(d, 0, 'pan', 262, { dur: 0.4, gain: 0.5 }), 0.4), { ...soft, reach: 70 }),
  down: card(-13, (d) => (tone(d, 0, { f0: 150, f1: 58, dur: 0.6, gain: 1.2, attack: 0.02 }), rumble(d, 0, { dur: 0.8, f: 260, gain: 0.7, up: 0.03 }), clack(d, 0.04, 220, 1.2, 0.24), bubbles(d, 0.1, 0.8, [30, 8], 0.5), 1), { rank: 8, reach: 90 }),
  turn: card(-12.5, (d) => (slide(d, 0, 1.2, (u) => 110 - 45 * u, (u) => Math.sin(Math.PI * Math.sqrt(u)), growl), rumble(d, 0.4, { dur: 1.2, f: 220, gain: 0.8, up: 0.5, down: 0.6 }), 1.7), { ...once, reach: 90 }),
  /** It has had enough, in both senses. */
  end: card(-19, (d) => (slide(d, 0, 1.6, (u) => 98 * 0.62 ** u, (u) => 0.8 * Math.sin(Math.PI * Math.sqrt(u)), growl), bubbles(d, 0.6, 2.2, [18, 3], 0.45), clack(d, 1.75, 215, 0.8, 0.2), 3), { ...once, reach: 90 }),
  settle: card(-19, (d) => (slide(d, 0, 0.8, (u) => 92 - 14 * u, (u) => Math.sin(Math.PI * Math.sqrt(u)), growl), bubbles(d, 0.5, 1, [10, 3], 0.4), 1.6), { ...once, rank: 6, reach: 90 }),
}, { reach: 85, level: -9 });

export const foes3: Shelf = {
  ...provost,
  ...reader,
  ...tinea,
  ...kite,
  ...pike,
  /** One of its cards, turned over; or gone. */
  'card-flip': card(-24, (d) => (air(d, 0, { f0: 1800, f1: 3600, q: 0.9, dur: 0.05, gain: 0.7, up: 0.035, down: 0.01 }), flick(d, 0.05, 1), 0.14), { rank: 4, takes: 4 }),
  /** All of the string, at once, and the key on the end of it. */
  'line-taut': act((d) => (creak(d, 0, { dur: 0.3, rate: [30, 150], f: [480, 900, 1500], gain: 0.7, up: 0.2, down: 0.05 }), pluck(d, 0.3, 131, { gain: 1.2, dur: 1, dark: 0.25, at: 0.15, decay: 2.5, bend: 1.15 }), clack(d, 0.3, 480, 0.6, 0.08), 1.25), { level: -16, rank: 7, takes: 1, reach: 90 }),
  /** A card's worth of floor, there all of a sudden, and the light that reads it. One every step of the Cards' great machine, so it is quiet. */
  level: card(-24, (d) => (clack(d, 0, 520, 0.9, 0.09), ring(d, 0.01, 'bell', 1047, { dur: 0.4, gain: 0.4, dull: 0.25 }), 0.4), { rank: 3, takes: 2, loose: 0.01 }),
};
