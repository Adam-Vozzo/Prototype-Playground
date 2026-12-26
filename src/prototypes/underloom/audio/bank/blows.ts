/**
 * Blows, landing: `blow.<stuff>.<how>`. bosses/landing.ts says who is made of what. Five things can happen to thirteen kinds of stuff:
 *
 *   hit     something comes down, and that is that                0.4 s
 *   slam    the same with all its weight, and the floor as well   0.6 s
 *   round   goes round: comes, is here, is gone                   as long as the blow
 *   past    goes by, and the floor under it                       as long as the blow
 *   out     comes down, and something runs out from it            as long as the blow
 *
 * A stuff is two things: what it says when it strikes, and what it says when it is dragged or flung. The rest is arithmetic, so a fourteenth is five lines.
 */
import { air, Biquad, creak, grains, pluck, ring, rumble, tone, type Tape } from '../dsp.ts';
import { card, type Card, type Shelf } from './kit.ts';
import { clack, thud } from './shapes.ts';

interface Stuff {
  /** `k`: how high; 1 for something as big as a person, less for more. */
  hit(d: Tape, t: number, k: number, g: number): void;
  /** Between two pitches; `up` and `down`: seconds of coming and going. */
  fling(d: Tape, t: number, dur: number, k: [number, number], g: number, up: number, down: number): void;
  /** Heard through water, so everything over 460 Hz is lost: louder and lower. */
  wet?: boolean;
}
/** Air and whatever is in it. */
const flung = (d: Tape, t: number, dur: number, f: [number, number], q: number, g: number, up: number, down: number) => air(d, t, { f0: f[0], f1: f[1], q, dur, gain: g, up, down });
const stuffs: Record<string, Stuff> = {
  wood: {
    hit: (d, t, k, g) => (clack(d, t, 260 * k, 1.6 * g, 0.28), clack(d, t + 0.012, 390 * k, 0.7 * g, 0.16), thud(d, t, 130 * k, 0.22, g)),
    fling: (d, t, dur, k, g, up, down) => flung(d, t, dur, [420 * k[0], 420 * k[1]], 1.1, 1.3 * g, up, down),
  },
  /** On boards. */
  rope: {
    hit(d, t, k, g) {
      thud(d, t, 125 * k, 0.3, 1.3 * g);
      clack(d, t, 210 * k, 0.9 * g, 0.2);
      air(d, t, { f0: 1100, f1: 260, q: 0.6, dur: 0.16, gain: 0.9 * g });
      // The rest of the coil, lying down after it.
      for (const [s, v] of [[0.07, 0.4], [0.13, 0.22]]) (thud(d, t + s, 150 * k, 0.12, v * g), air(d, t + s, { f0: 700, f1: 300, q: 0.7, dur: 0.08, gain: v * 0.6 * g }));
    },
    fling(d, t, dur, k, g, up, down) {
      flung(d, t, dur, [300 * k[0], 300 * k[1]], 0.9, 1.5 * g, up, down);
      creak(d, t, { dur, rate: [50, 34], f: [330 * k[0], 540 * k[0], 860 * k[0]], gain: 0.5 * g, up, down });
    },
  },
  iron: {
    hit: (d, t, k, g) => (ring(d, t, 'pan', 330 * k, { dur: 0.36, gain: 0.9 * g, dull: 0.12 }), grains(d, t, { dur: 0.05, rate: [170, 170], f: [2600, 1900], q: 2, gain: [0.5 * g, 0.2 * g], len: 0.012 }), clack(d, t, 230 * k, g, 0.18), thud(d, t, 120 * k, 0.25, g)),
    fling: (d, t, dur, k, g, up, down) => (flung(d, t, dur, [700 * k[0], 700 * k[1]], 1.6, g, up, down), flung(d, t, dur, [2300 * k[0], 2300 * k[1]], 5, 0.7 * g, up, down)),
  },
  /** On boards, and on Mr Snell's cloth. */
  blade: {
    hit: (d, t, k, g) => (ring(d, t, 'blade', 980 * k, { dur: 0.36, gain: g }), clack(d, t, 330 * k, 1.2 * g, 0.14), thud(d, t, 150 * k, 0.16, 0.8 * g)),
    fling: (d, t, dur, k, g, up, down) => (flung(d, t, dur, [1500 * k[0], 1500 * k[1]], 2.4, 1.2 * g, up, down), flung(d, t, dur, [3900 * k[0], 3900 * k[1]], 9, 1.1 * g, up, down)),
  },
  bronze: {
    hit: (d, t, k, g) => (ring(d, t, 'bell', 196 * k, { dur: 0.55, gain: 1.3 * g }), thud(d, t, 110 * k, 0.3, g), clack(d, t, 260 * k, 0.7 * g, 0.1)),
    fling: (d, t, dur, k, g, up, down) => (flung(d, t, dur, [240 * k[0], 240 * k[1]], 1.2, 1.3 * g, up, down), [1, 1.19, 2].forEach((h, i) => tone(d, t, { f0: 196 * k[0] * h, f1: 196 * k[1] * h, dur, gain: (0.3 - 0.07 * i) * g, up, down, beat: [9, 0.4] }))),
  },
  /** A paddle, and a vat of dye. */
  wet: {
    hit: (d, t, k, g) => (air(d, t, { f0: 1700, f1: 420, q: 0.5, dur: 0.22, gain: 1.3 * g }), clack(d, t, 240 * k, 1.1 * g, 0.14), thud(d, t, 120 * k, 0.2, g), drops(d, t + 0.06, 0.26, g)),
    fling: (d, t, dur, k, g, up, down) => (flung(d, t, dur, [800 * k[0], 800 * k[1]], 0.6, 1.2 * g, up, down), drops(d, t + up * 0.5, dur * 0.7, g)),
  },
  /** Felt, the size of a boat, on iron, under water. */
  slipper: {
    wet: true,
    hit: (d, t, k, g) => (tone(d, t, { f0: 170 * k, f1: 62, dur: 0.42, gain: 1.6 * g, attack: 0.008 }), ring(d, t + 0.015, 'pan', 205 * k, { dur: 0.45, gain: 0.8 * g, dull: 0.35 }), bubbles(d, t + 0.08, 0.36, g)),
    fling: (d, t, dur, k, g, up, down) => (rolling(d, t, dur, [260 * k[0], 260 * k[1]], g, up, down), bubbles(d, t + up * 0.5, dur * 0.8, 0.6 * g)),
  },
  stone: {
    hit: (d, t, k, g) => (ring(d, t, 'stone', 290 * k, { dur: 0.22, gain: 1.4 * g, loose: 0.02 }), thud(d, t, 140 * k, 0.26, 1.2 * g), grains(d, t + 0.03, { dur: 0.26, rate: [60, 18], f: [900, 520], spread: 0.5, q: 2.5, gain: [0.5 * g, 0.12 * g], len: 0.02, loose: 1 })),
    fling: (d, t, dur, k, g, up, down) => (rolling(d, t, dur, [240 * k[0], 240 * k[1]], g, up, down), grains(d, t, { dur, rate: [40, 26], f: [700, 420], spread: 0.5, q: 3, gain: [0.5 * g, 0.2 * g], len: 0.02, loose: 1 })),
  },
  /** A pack of them, as tall as a door. */
  cards: {
    hit: (d, t, k, g) => (air(d, t, { f0: 2600, f1: 900, q: 0.7, dur: 0.12, gain: 0.8 * g }), clack(d, t, 520 * k, 0.7 * g, 0.12), thud(d, t, 170 * k, 0.14, 0.7 * g), grains(d, t + 0.04, { dur: 0.22, rate: [70, 26], f: [2100, 1500], q: 2, gain: [0.45 * g, 0.1 * g], len: 0.01, loose: 0.5 })),
    fling: (d, t, dur, k, g, up, down) => (flung(d, t, dur, [1300 * k[0], 1300 * k[1]], 0.8, 0.7 * g, up, down), riffle(d, t, dur, k, g, up, down)),
  },
  /** Wings, sails and a skirt. */
  cloth: {
    hit: (d, t, k, g) => (air(d, t, { f0: 620 * k, f1: 180, q: 0.5, dur: 0.26, gain: 1.6 * g, attack: 0.012 }), thud(d, t, 105 * k, 0.26, 1.1 * g)),
    fling: (d, t, dur, k, g, up, down) => (flung(d, t, dur, [230 * k[0], 230 * k[1]], 0.7, 1.7 * g, up, down), air(d, t, { f0: 640 * k[0], f1: 520 * k[1], q: 0.8, dur, gain: 0.7 * g, up, down, beat: [13, 0.8, 7] })),
  },
  /** Lint, in bales. */
  wool: {
    hit: (d, t, k, g) => (tone(d, t, { f0: 120 * k, f1: 48, dur: 0.28, gain: 1.2 * g, attack: 0.012 }), air(d, t, { f0: 420, f1: 170, q: 0.5, dur: 0.3, gain: 1.4 * g, attack: 0.02 })),
    fling: (d, t, dur, k, g, up, down) => rolling(d, t, dur, [340 * k[0], 340 * k[1]], 1.1 * g, up, down),
  },
  /** Jaws, shutting. */
  bone: {
    wet: true,
    hit: (d, t, k, g) => (clack(d, t, 230 * k, 1.4 * g, 0.24), clack(d, t + 0.035, 310 * k, 0.9 * g, 0.18), tone(d, t, { f0: 150 * k, f1: 60, dur: 0.3, gain: 1.1 * g, attack: 0.005 }), bubbles(d, t + 0.06, 0.3, 0.8 * g)),
    fling: (d, t, dur, k, g, up, down) => (rolling(d, t, dur, [250 * k[0], 250 * k[1]], g, up, down), creak(d, t, { dur, rate: [18, 30], f: [180, 270, 400], gain: 0.5 * g, up, down })),
  },
  water: {
    wet: true,
    hit: (d, t, k, g) => (tone(d, t, { f0: 140 * k, f1: 60, dur: 0.3, gain: g, attack: 0.02 }), bubbles(d, t, 0.3, g)),
    fling: (d, t, dur, k, g, up, down) => (rolling(d, t, dur, [230 * k[0], 230 * k[1]], 1.3 * g, up, down), bubbles(d, t, dur, 0.7 * g)),
  },
};
const drops = (d: Tape, t: number, dur: number, g: number) => grains(d, t, { dur, rate: [48, 14], f: [900, 1500], spread: 0.5, gain: [0.22 * g, 0.08 * g], len: 0.04, loose: 1, sort: 'bubble' });
const bubbles = (d: Tape, t: number, dur: number, g: number) => grains(d, t, { dur, rate: [34, 12], f: [180, 300], spread: 0.4, gain: [0.35 * g, 0.12 * g], len: 0.08, loose: 1, sort: 'bubble' });
/** Low, and lumpy. */
function rolling(d: Tape, t: number, dur: number, f: [number, number], g: number, up: number, down: number) {
  rumble(d, t, { dur, f: (f[0] + f[1]) / 2, gain: 0.55 * g, up, down, lumps: 11 });
  flung(d, t, dur, f, 1.2, g, up, down);
}
/** One card after another over a thumb. */
function riffle(d: Tape, t: number, dur: number, k: [number, number], g: number, up: number, down: number) {
  const b = new Biquad();
  let next = 0,
    hit = 0;
  const i0 = Math.round(t * d.sr),
    n = Math.round(dur * d.sr);
  for (let i = 0; i < n; i++) {
    const s = i / d.sr;
    if (i % 64 === 0) b.set('bandpass', 1500 * (k[0] + ((k[1] - k[0]) * i) / n), 2.5, d.sr);
    if (i >= next) ((hit = 1), (next = i + d.sr / (52 * (0.9 + 0.2 * d.rand()))));
    const e = Math.min(1, s / up, (dur - s) / down);
    d.x[i0 + i] += b.run(hit * (d.rand() * 2 - 1)) * g * 3 * e * e;
    hit *= 0.994;
  }
}
const o = { rank: 8, reach: 60, loose: 0.04 };
/** Two that aren't made of anything. */
const own: Shelf = {
  /** The Old Kite's, and the Crown's. The crack is the blow; what rolls after it is well under the next warning. */
  thunder: card(-11.5, (d) => {
    air(d, 0, { f0: 4200, f1: 600, q: 0.4, dur: 0.16, gain: 1.4, attack: 0.001 });
    grains(d, 0, { dur: 0.2, rate: [150, 50], f: [3000, 900], spread: 0.6, q: 1, gain: [0.8, 0.3], len: 0.014, loose: 1 });
    tone(d, 0.02, { f0: 96, f1: 30, dur: 0.5, gain: 1.1 });
    rumble(d, 0.05, { dur: 2.4, f: 130, gain: 0.32, up: 0.1, down: 2.1, lumps: 5 });
    return 2.5;
  }, { rank: 9, reach: 140, takes: 3, loose: 0.08 }),
  /** A string of the Provost's court, as thick as a wrist, let go under one's feet. */
  pluck: card(-14.5, (d) => (pluck(d, 0, 110, { gain: 1.2, dur: 0.6, dark: 0.3, at: 0.14, bend: 1.3 }), clack(d, 0, 420, 0.6, 0.08), air(d, 0, { f0: 1600, f1: 400, q: 0.8, dur: 0.1, gain: 0.6 }), 0.62), { ...o, takes: 2 }),
};
export const blows: Shelf = Object.fromEntries([
  ...Object.entries(own),
  ...Object.entries(stuffs).flatMap(([name, s]) => {
    const up = s.wet ? 1.5 : 0,
      far = s.wet ? { reach: 85 } : {},
      long = { ...o, ...far, takes: 1, loose: 0 };
    return [
      [`blow.${name}.hit`, card(-15 + up, (d) => (s.hit(d, 0, 1.1, 1), 0.42), { ...o, ...far, takes: 3 })],
      [
        `blow.${name}.slam`,
        card(-13 + up, (d) => {
          s.hit(d, 0, 0.68, 1.2);
          tone(d, 0, { f0: 84, f1: 36, dur: 0.5, gain: 0.7 });
          rumble(d, 0, { dur: 0.55, f: 220, gain: 0.45, up: 0.01 });
          return 0.6;
        }, { ...o, ...far, takes: 2 }),
      ],
      // Loudest in the middle, and lower once it has gone by.
      [`blow.${name}.round`, card(-16.5 + up, (d, t) => (s.fling(d, 0, t, [1.25, 0.8], 1, t * 0.45, t * 0.5), t), { ...long, long: 0.45 })],
      [`blow.${name}.past`, card(-15 + up, (d, t) => (s.fling(d, 0, t, [1.15, 0.75], 1, t * 0.4, t * 0.5), rumble(d, 0, { dur: t, f: 170, gain: 0.35, up: t * 0.4, down: t * 0.5 }), t), { ...long, long: 0.8 })],
      // The blow itself, and then what it has set going, thinner the further it has got.
      [`blow.${name}.out`, card(-13 + up, (d, t) => (s.hit(d, 0, 0.8, 1.2), tone(d, 0, { f0: 90, f1: 40, dur: 0.4, gain: 0.6 }), s.fling(d, 0.03, t, [0.8, 1.3], 0.55, 0.08, t * 0.85), t + 0.1), { ...long, long: 0.7 })],
    ] as [string, Card][];
  }),
]);
