/** Everything Ravel does, and everything Ravel is handed. */
import { air, between, bow, choir, creak, drone, fold, grains, pipe, pluck, ring, strike, tone, wash, type Tape } from '../dsp.ts';
import { card, loop, pick, thread, type Card, type Shelf } from './kit.ts';

const hero = { bus: 'hero' as const, rank: 6, takes: 3 };
const step = (level: number, f: number, q: number, dur: number, tink = 0, low = 130): Card =>
  card(
    level,
    (d) => {
      air(d, 0, { f0: f * between(d, 0.85, 1.15), f1: f * 0.5, q, dur, gain: 0.3 });
      tone(d, 0, { f0: low, f1: 60, dur: 0.06, gain: 0.24 });
      if (tink) strike(d, 0, tink * between(d, 0.95, 1.05), 0.16, 0.1, 0.3);
      return dur;
    },
    { ...hero, takes: 5, rank: 2, reach: 26, loose: 0.07 },
  );
/** Small rising figure on thread: what being given something sounds like. More notes for better things. */
const given = (d: Tape, notes: number[], gap: number, root = 293.66, dark = 0.35, dur = 1.5) => notes.forEach((k, i) => thread(d, i * gap, root * 2 ** (k / 12), 0.36 + 0.02 * i, dur, dark));

export const heroBank: Shelf = {
  'step-stone': step(-33, 900, 1.2, 0.07),
  'step-metal': step(-33, 1500, 2.4, 0.08, 620),
  'step-wood': step(-32, 420, 1.6, 0.09),
  'step-cloth': step(-38, 500, 0.6, 0.1),
  'step-earth': step(-35, 330, 0.7, 0.11),
  /** Lead soles: slow, low, and the floor knows. */
  'step-lead': card(-25, (d) => {
    tone(d, 0, { f0: 96, f1: 38, dur: 0.24, gain: 0.9 });
    ring(d, 0.012, 'pan', 172 * between(d, 0.96, 1.04), { dur: 0.35, gain: 0.35, dull: 0.4 });
    air(d, 0, { f0: 420, f1: 140, q: 0.6, dur: 0.16, gain: 0.3 });
    return 0.4;
  }, { ...hero, rank: 3 }),
  jump: card(-28, (d) => {
    air(d, 0, { f0: 500, f1: 1500, q: 0.9, dur: 0.16, gain: 0.16, attack: 0.02 });
    strike(d, 0.02, 1240, 0.25, 0.05);
    return 0.3;
  }, hero),
  // A short twang under the ordinary jump, like a loose end pulled taut.
  'jump-thread': card(-31, (d) => {
    thread(d, 0, between(d, 460, 490), 0.18, 0.16, 0.35);
    air(d, 0, { f0: 980, f1: 3200, q: 1.8, dur: 0.12, gain: 0.14 });
    return 0.18;
  }, hero),
  land: card(-26, (d) => {
    tone(d, 0, { f0: 160, f1: 52, dur: 0.12, gain: 0.5 });
    air(d, 0, { f0: 700, f1: 240, q: 0.7, dur: 0.12, gain: 0.22 });
    strike(d, 0.03, 1180, 0.3, 0.06);
    return 0.35;
  }, hero),
  'land-hard': card(-18, (d) => {
    tone(d, 0, { f0: 120, f1: 36, dur: 0.28, gain: 0.9 });
    air(d, 0, { f0: 500, f1: 120, q: 0.6, dur: 0.3, gain: 0.4 });
    strike(d, 0.02, 880, 0.7, 0.14);
    return 0.75;
  }, hero),
  dash: card(-23, (d) => {
    air(d, 0, { f0: 420, f1: 2600, q: 1.3, dur: 0.2, gain: 0.4, attack: 0.03 });
    air(d, 0.05, { f0: 2400, f1: 500, q: 0.8, dur: 0.22, gain: 0.16 });
    return 0.28;
  }, hero),
  slide: card(-26, (d) => (air(d, 0, { f0: 900, f1: 380, q: 0.8, dur: 0.42, gain: 0.24, attack: 0.03 }), 0.45), hero),
  cling: step(-29, 620, 0.8, 0.1),
  grab: card(-25, (d) => {
    air(d, 0, { f0: 760, f1: 300, q: 1, dur: 0.07, gain: 0.3 });
    thread(d, 0, 98, 0.18, 0.3);
    return 0.32;
  }, hero),
  'glide-open': card(-23, (d) => {
    air(d, 0, { f0: 260, f1: 900, q: 0.7, dur: 0.34, gain: 0.32, attack: 0.05 });
    strike(d, 0, 520, 1.2, 0.12);
    return 1.2;
  }, hero),
  splash: card(-22, (d) => {
    air(d, 0, { f0: 900, f1: 2600, q: 0.6, dur: 0.3, gain: 0.45, attack: 0.02 });
    for (let i = 0; i < 6; i++) tone(d, between(d, 0.05, 0.4), { f0: between(d, 400, 900), f1: between(d, 900, 1700), dur: 0.05, gain: 0.08 });
    return 0.5;
  }),

  /* the Crook, four heads */
  swing: card(-25, (d) => (air(d, 0, { f0: 700, f1: 3000, q: 1.8, dur: 0.15, gain: 0.32, attack: 0.04 }), 0.18), hero),
  'swing-teasel': card(-26, (d) => {
    // A comb: the same stroke, split into teeth.
    grains(d, 0, { dur: 0.09, rate: [110, 150], f: [2400, 4200], q: 2.5, gain: [0.2, 0.3], len: 0.006, loose: 0.15 });
    air(d, 0, { f0: 1100, f1: 3800, q: 2, dur: 0.1, gain: 0.2, attack: 0.02 });
    return 0.12;
  }, hero),
  'swing-gaff': card(-25, (d) => {
    // Straight out: no arc in it, a thin note that stops dead.
    air(d, 0, { f0: 2600, f1: 5200, q: 5, dur: 0.12, gain: 0.5, attack: 0.05 });
    tone(d, 0, { f0: 620, f1: 1240, dur: 0.12, gain: 0.05, attack: 0.05, type: 'triangle' });
    return 0.13;
  }, hero),
  'swing-weight': card(-21, (d) => {
    air(d, 0, { f0: 140, f1: 520, q: 1.1, dur: 0.42, gain: 0.6, up: 0.28, down: 0.12 });
    creak(d, 0.02, { dur: 0.3, rate: [18, 40], f: [310, 540, 900], gain: 0.12 });
    return 0.44;
  }, hero),
  hit: card(-15.5, (d) => {
    tone(d, 0, { f0: 240, f1: 60, dur: 0.12, gain: 0.7, type: 'triangle' });
    air(d, 0, { f0: 1900, f1: 500, q: 0.7, dur: 0.09, gain: 0.5 });
    thread(d, 0, 146, 0.3, 0.4, 0.2);
    return 0.4;
  }, hero),
  'hit-teasel': card(-17, (d) => {
    grains(d, 0, { dur: 0.05, rate: [160, 160], f: [3000, 1500], q: 1.5, gain: [0.6, 0.3], len: 0.008, loose: 0.1 });
    tone(d, 0, { f0: 310, f1: 110, dur: 0.07, gain: 0.5, type: 'triangle' });
    return 0.12;
  }, hero),
  'hit-gaff': card(-16, (d) => {
    tone(d, 0, { f0: 520, f1: 90, dur: 0.06, gain: 0.8, type: 'triangle' });
    air(d, 0, { f0: 3400, f1: 900, q: 1.2, dur: 0.05, gain: 0.6 });
    ring(d, 0.004, 'blade', 1430, { dur: 0.35, gain: 0.25 });
    return 0.36;
  }, hero),
  'hit-weight': card(-13, (d) => {
    tone(d, 0, { f0: 150, f1: 34, dur: 0.34, gain: 1 });
    ring(d, 0, 'pan', 118, { dur: 0.7, gain: 0.5, dull: 0.2 });
    air(d, 0, { f0: 900, f1: 180, q: 0.5, dur: 0.16, gain: 0.7 });
    return 0.72;
  }, hero),
  clink: card(-19, (d) => (strike(d, 0, 1500 * between(d, 0.94, 1.06), 0.6, 0.4), 0.55), { takes: 4 }),
  plunge: card(-23, (d) => (air(d, 0, { f0: 2400, f1: 300, q: 1.2, dur: 0.26, gain: 0.35, attack: 0.02 }), 0.28), hero),
  'plunge-gaff': card(-21, (d) => {
    air(d, 0, { f0: 5200, f1: 700, q: 4, dur: 0.24, gain: 0.5, attack: 0.02 });
    tone(d, 0, { f0: 1500, f1: 300, dur: 0.24, gain: 0.08, type: 'triangle' });
    return 0.26;
  }, hero),
  'plunge-weight': card(-14, (d) => {
    tone(d, 0, { f0: 105, f1: 24, dur: 0.6, gain: 1.1 });
    air(d, 0, { f0: 420, f1: 70, q: 0.4, dur: 0.5, gain: 0.7, type: 'lowpass' });
    grains(d, 0.05, { dur: 0.5, rate: [60, 12], f: [900, 400], gain: [0.25, 0.05] });
    ring(d, 0, 'pan', 86, { dur: 1.3, gain: 0.5, dull: 0.3 });
    return 1.2;
  }, hero),
  'hero.head': card(-24, (d) => {
    creak(d, 0, { dur: 0.22, rate: [30, 70], f: [900, 1600, 2600], gain: 0.25 });
    ring(d, 0.24, 'blade', 880, { dur: 0.5, gain: 0.3 });
    return 0.7;
  }, hero),
  pogo: card(-19, (d) => {
    tone(d, 0, { f0: 180, f1: 460, dur: 0.16, gain: 0.5, type: 'triangle' });
    strike(d, 0, 980, 0.7, 0.3);
    return 0.65;
  }, hero),

  /* thread and pins */
  'pin-throw': card(-23, (d) => (air(d, 0, { f0: 1200, f1: 4200, q: 3, dur: 0.14, gain: 0.35, attack: 0.02 }), 0.16), hero),
  'pin-stick': card(-19, (d) => {
    tone(d, 0, { f0: 210, f1: 90, dur: 0.08, gain: 0.6 });
    // The pin shivers.
    for (let i = 0; i < 11; i++) ring(d, i * 0.058, 'tine', 640, { dur: 0.09, gain: 0.5 * 0.72 ** i, click: i ? 0 : 1 });
    return 0.7;
  }, hero),
  'pin-recall': card(-25, (d) => {
    air(d, 0, { f0: 3600, f1: 900, q: 3, dur: 0.18, gain: 0.25, attack: 0.05 });
    strike(d, 0.16, 1320, 0.3, 0.25);
    return 0.45;
  }, hero),
  'line-fire': card(-22, (d) => {
    thread(d, 0, 392, 0.4, 0.35, 0.1);
    air(d, 0, { f0: 1600, f1: 5200, q: 2, dur: 0.16, gain: 0.2 });
    return 0.35;
  }, hero),
  'line-latch': card(-20, (d) => {
    thread(d, 0, 196, 0.6, 1, 0.2);
    strike(d, 0, 1170, 0.4, 0.2);
    return 1;
  }, hero),
  'line-snap': card(-18, (d) => {
    thread(d, 0, 880, 0.6, 0.18, 0);
    air(d, 0, { f0: 5200, f1: 900, q: 1, dur: 0.12, gain: 0.5 });
    return 0.2;
  }, hero),
  zip: card(-24, (d) => {
    tone(d, 0, { f0: 220, f1: 900, dur: 0.28, gain: 0.12, type: 'sawtooth', attack: 0.04 });
    air(d, 0, { f0: 900, f1: 3800, q: 2, dur: 0.3, gain: 0.28, attack: 0.06 });
    return 0.32;
  }, hero),
  'mend-start': card(-26, (d) => {
    [1, 1.125, 1.25, 1.5].forEach((k, i) => thread(d, i * 0.22, 294 * k, 0.22, 0.4, 0.4));
    return 1.1;
  }, { ...hero, loose: 0 }),
  mend: card(-20, (d) => {
    [1, 1.25, 1.5, 2].forEach((k, i) => thread(d, i * 0.05, 294 * k, 0.34, 1.6, 0.4));
    strike(d, 0.15, 588, 1.8, 0.2);
    return 1.9;
  }, { ...hero, loose: 0 }),
  hurt: card(-14, (d) => {
    tone(d, 0, { f0: 330, f1: 70, dur: 0.3, gain: 0.6, type: 'sawtooth' });
    strike(d, 0, 466, 0.9, 0.45);
    strike(d, 0, 494, 0.8, 0.3);
    air(d, 0, { f0: 1200, f1: 200, q: 0.6, dur: 0.25, gain: 0.5 });
    return 0.95;
  }, { ...hero, rank: 9 }),
  death: card(-15, (d) => {
    for (let i = 0; i < 5; i++) thread(d, i * 0.16, 392 * 0.84 ** i, 0.5, 1.6, 0.4);
    strike(d, 0.8, 110, 5, 0.8, 0.1);
    return 5;
  }, { ...hero, takes: 1, rank: 9, loose: 0 }),
  'lens-up': card(-27, (d) => (tone(d, 0, { f0: 520, f1: 1560, dur: 0.24, gain: 0.12, attack: 0.05 }), strike(d, 0, 2080, 0.7, 0.1), 0.6), { ...hero, takes: 1 }),
  'lens-down': card(-29, (d) => (tone(d, 0, { f0: 1300, f1: 420, dur: 0.18, gain: 0.1, attack: 0.02 }), 0.2), { ...hero, takes: 1 }),
  // A thread drawn off a reel, very far away, and two notes of it caught.
  'fate.catch': card(-28, (d) => {
    air(d, 0, { f0: 2600, f1: 5200, q: 3, dur: 0.5, gain: 0.08 });
    [1, 1.5, 2.25, 2].forEach((k, i) => thread(d, 0.05 + i * 0.11, 588 * k, 0.16, 1.7, 0.25));
    return 2;
  }, { ...hero, takes: 2, loose: 0 }),
  scan: card(-22, (d) => {
    [1, 1.5, 2.25].forEach((k, i) => strike(d, i * 0.09, 784 * k, 1.1, 0.16));
    return 1.2;
  }, { ...hero, takes: 1, loose: 0 }),
  eat: card(-25, (d) => {
    for (let i = 0; i < 3; i++) air(d, i * 0.13, { f0: between(d, 600, 1200), f1: 300, q: 2, dur: 0.07, gain: 0.35 });
    return 0.4;
  }),
  sleep: card(-23, (d) => {
    [1.5, 1.25, 1, 0.75].forEach((k, i) => strike(d, i * 0.5, 294 * k, 2.6, 0.22, 0.4));
    return 4;
  }, { takes: 1, loose: 0 }),

  /* what is learned on the way */
  /** Small Toll: your own hat. The Provost's clapper in a much smaller bell: hum first, then the ring going out. */
  'hero.toll': card(-13.5, (d) => {
    ring(d, 0, 'bell', 293.66, { dur: 3.2, gain: 0.9 });
    ring(d, 0.008, 'hand', 587.3, { dur: 2.2, gain: 0.5 });
    air(d, 0.02, { f0: 700, f1: 3400, q: 0.9, dur: 0.5, gain: 0.3, up: 0.03, down: 0.4 });
    tone(d, 0, { f0: 146.8, f1: 146.8, dur: 1.4, gain: 0.35, attack: 0.02 });
    return 3;
  }, { ...hero, bus: 'bell', takes: 1, loose: 0, rank: 9, reach: 70 }),
  'hero.wick-light': card(-22, (d) => {
    grains(d, 0, { dur: 0.09, rate: [90, 50], f: [3800, 2600], gain: [0.4, 0.2], len: 0.008 });
    air(d, 0.07, { f0: 260, f1: 900, q: 0.6, dur: 0.4, gain: 0.7, up: 0.07, down: 0.3, type: 'lowpass' });
    thread(d, 0.12, 587.3, 0.12, 0.7, 0.4);
    return 0.7;
  }, hero),
  'hero.wick-out': card(-26, (d) => {
    air(d, 0, { f0: 1600, f1: 240, q: 0.8, dur: 0.22, gain: 0.4, up: 0.03, down: 0.18 });
    air(d, 0.12, { f0: 6200, f1: 3000, q: 0.7, dur: 0.5, gain: 0.08, up: 0.05, down: 0.4 });
    return 0.6;
  }, hero),
  'hero.plumb-on': card(-20, (d) => {
    for (const t of [0, 0.2]) {
      creak(d, t, { dur: 0.1, rate: [60, 90], f: [500, 900, 1500], gain: 0.2 });
      tone(d, t + 0.1, { f0: 130, f1: 46, dur: 0.22, gain: 0.8 });
      ring(d, t + 0.1, 'pan', 190, { dur: 0.4, gain: 0.35, dull: 0.3 });
    }
    return 0.75;
  }, hero),
  'hero.plumb-off': card(-23, (d) => {
    for (const t of [0, 0.14]) {
      ring(d, t, 'pan', 250, { dur: 0.3, gain: 0.3, dull: 0.2 });
      tone(d, t, { f0: 60, f1: 130, dur: 0.12, gain: 0.5 });
    }
    return 0.45;
  }, hero),
  /** One breath under water, up past the ear. */
  'hero.bubble': card(-26, (d) => {
    grains(d, 0, { dur: 0.7, rate: [26, 9], f: [260, 620], spread: 0.35, gain: [0.5, 0.15], len: 0.07, loose: 0.7, sort: 'bubble' });
    return 0.8;
  }, { ...hero, takes: 4 }),
  'hero.air-low': card(-20, (d) => {
    ring(d, 0, 'bell', 220, { dur: 0.5, gain: 0.6, dull: 0.5 });
    ring(d, 0.16, 'bell', 220, { dur: 0.7, gain: 0.4, dull: 0.6 });
    return 0.8;
  }, { ...hero, takes: 1, loose: 0, rank: 9 }),
  'hero.air-full': card(-22, (d) => {
    air(d, 0, { f0: 500, f1: 1700, q: 0.8, dur: 0.7, gain: 0.4, up: 0.3, down: 0.35 });
    grains(d, 0.05, { dur: 0.5, rate: [30, 12], f: [500, 1200], gain: [0.2, 0.1], len: 0.05, sort: 'bubble' });
    return 0.8;
  }, hero),
  'hero.stroke': card(-28, (d) => {
    air(d, 0, { f0: 320, f1: 700, q: 0.7, dur: 0.5, gain: 0.4, up: 0.16, down: 0.3 });
    grains(d, 0.2, { dur: 0.25, rate: [14, 8], f: [500, 900], gain: [0.1, 0.05], len: 0.04, sort: 'bubble' });
    return 0.55;
  }, hero),
  'hero.under': card(-19, (d) => {
    air(d, 0, { f0: 2400, f1: 160, q: 0.6, dur: 0.5, gain: 0.7, attack: 0.02 });
    tone(d, 0.05, { f0: 120, f1: 44, dur: 0.6, gain: 0.7, attack: 0.05 });
    grains(d, 0.1, { dur: 0.7, rate: [40, 8], f: [300, 800], gain: [0.35, 0.05], len: 0.06, loose: 0.7, sort: 'bubble' });
    return 0.9;
  }, hero),
  'hero.surface': card(-20, (d) => {
    air(d, 0, { f0: 300, f1: 3600, q: 0.6, dur: 0.35, gain: 0.6, up: 0.12, down: 0.2 });
    // Water running off a bell.
    grains(d, 0.18, { dur: 0.7, rate: [36, 7], f: [2400, 3600], q: 5, gain: [0.16, 0.05], loose: 0.8 });
    voice2(d, 0.1);
    return 0.95;
  }, hero),
  /** A seam being pulled: thread through cloth, one stitch at a time. Level is how far along you are. */
  'hero.unpick': loop(-23, (d) => {
    const L = 1.6;
    for (let i = 0; i < 8; i++) {
      creak(d, i * 0.2, { dur: 0.15, rate: [120, 260], f: [1100, 1900, 3100], gain: 0.16, up: 0.05, down: 0.03 });
      pluck(d, i * 0.2 + 0.15, 220 * (1 + (i % 4) * 0.06), { gain: 0.35, dur: 0.24, dark: 0.3, bend: 1.12 });
    }
    fold(d, L);
    return L;
  }, { bus: 'hero' }),
  'hero.unpicked': card(-18, (d) => {
    grains(d, 0, { dur: 0.45, rate: [28, 90], f: [900, 2600], gain: [0.25, 0.4], len: 0.014, loose: 0.15 });
    [0, 2, 5, 7, 12].forEach((k, i) => pluck(d, 0.1 + i * 0.075, 440 * 2 ** (-k / 12), { gain: 0.35, dur: 1.1, dark: 0.2, bend: 1.05 }));
    air(d, 0.42, { f0: 500, f1: 180, q: 0.6, dur: 0.5, gain: 0.4, up: 0.04, down: 0.4 });
    return 1.5;
  }, { ...hero, takes: 1, loose: 0, rank: 8 }),
  /** The feather: a jump off nothing. One wing-beat, and the hat lifts. */
  'hero.feather': card(-22, (d) => {
    air(d, 0, { f0: 240, f1: 1100, q: 0.8, dur: 0.24, gain: 0.7, up: 0.07, down: 0.15 });
    air(d, 0.06, { f0: 3000, f1: 5200, q: 1, dur: 0.26, gain: 0.16, up: 0.08, down: 0.16 });
    tone(d, 0.02, { f0: 440, f1: 880, dur: 0.22, gain: 0.12, attack: 0.05, type: 'triangle' });
    return 0.34;
  }, hero),
  /** Cold gets into the thread: small ticks, tightening. */
  'hero.thread-stiff': card(-24, (d) => {
    grains(d, 0, { dur: 0.5, rate: [14, 46], f: [2600, 5200], q: 7, gain: [0.15, 0.3], len: 0.01 });
    ring(d, 0.45, 'glass', 2093, { dur: 0.7, gain: 0.2 });
    return 1.1;
  }, hero),
  'hero.thread-warm': card(-25, (d) => {
    grains(d, 0, { dur: 0.5, rate: [30, 6], f: [3200, 1400], q: 5, gain: [0.15, 0.05], len: 0.012 });
    thread(d, 0.2, 196, 0.35, 1.2, 0.75);
    thread(d, 0.32, 294, 0.3, 1.2, 0.75);
    return 1.4;
  }, hero),

  /* being handed things: a word, a line, and once in a while the whole room */
  'pickup-lint': card(-29, (d) => (thread(d, 0, 880 * pick(d, [1, 1.125, 1.25, 1.5]), 0.22, 0.35, 0.3), 0.32), { ...hero, takes: 4, loose: 0 }),
  'get.lint': card(-26, (d) => {
    [0, 4, 7].forEach((k, i) => thread(d, i * 0.045, 880 * 2 ** (k / 12), 0.22, 0.35, 0.3));
    return 0.45;
  }, { ...hero, takes: 2, loose: 0 }),
  'pickup-notion': card(-19, (d) => {
    given(d, [0, 3, 7, 10, 15], 0.11);
    strike(d, 0.55, 588, 3, 0.35);
    strike(d, 0.55, 882, 2.4, 0.2);
    return 3.2;
  }, { ...hero, takes: 1, loose: 0, rank: 9 }),
  'get.page': card(-22, (d) => {
    paper(d, 0, 0.35);
    paper(d, 0.3, 0.2);
    [0, 5].forEach((k, i) => ring(d, 0.45 + i * 0.16, 'bar', 440 * 2 ** (k / 12), { dur: 0.7, gain: 0.4, dull: 0.2 }));
    return 1.3;
  }, { ...hero, takes: 1, loose: 0 }),
  'get.pin': card(-20, (d) => {
    ring(d, 0, 'blade', 1320, { dur: 1.2, gain: 0.35, rise: 0.18 });
    ring(d, 0.2, 'hand', 1174.7, { dur: 1.6, gain: 0.45 });
    ring(d, 0.32, 'hand', 1760, { dur: 1.6, gain: 0.35 });
    return 1.8;
  }, { ...hero, takes: 1, loose: 0, rank: 8 }),
  'get.key': card(-20, (d) => {
    for (const [i, f] of [2100, 2480, 1890, 2600].entries()) ring(d, i * 0.07, 'blade', f, { dur: 0.3, gain: 0.25 });
    [0, 7].forEach((k, i) => ring(d, 0.4 + i * 0.2, 'bell', 440 * 2 ** (k / 12), { dur: 1.8, gain: 0.5 }));
    return 2.2;
  }, { ...hero, takes: 1, loose: 0, rank: 8 }),
  'get.pocket': card(-19, (d) => {
    creak(d, 0, { dur: 0.3, rate: [80, 140], f: [700, 1300, 2300], gain: 0.2 });
    given(d, [0, 5, 7, 12], 0.12, 293.66, 0.55);
    return 2;
  }, { ...hero, takes: 1, loose: 0, rank: 9 }),
  'get.head': card(-18, (d) => {
    ring(d, 0, 'blade', 660, { dur: 1.6, gain: 0.5, rise: 0.4 });
    tone(d, 0.42, { f0: 150, f1: 50, dur: 0.3, gain: 0.7 });
    [0, 7, 12].forEach((k, i) => pluck(d, 0.44 + i * 0.1, 146.8 * 2 ** (k / 12), { gain: 0.5, dur: 1.8, dark: 0.15, at: 0.08 }));
    return 2.3;
  }, { ...hero, takes: 1, loose: 0, rank: 9 }),
  /** A patch, a spool, a temper: the town's tune with its last note left off. */
  'get.patch': card(-18, (d) => (tune(d, 'thread', 5), 3.4), { ...hero, takes: 1, loose: 0, rank: 9 }),
  'get.spool': card(-18, (d) => {
    grains(d, 0, { dur: 1.4, rate: [22, 60], f: [700, 1400], gain: [0.05, 0.1], len: 0.01, loose: 0.05 });
    tune(d, 'bar', 5);
    return 3.2;
  }, { ...hero, takes: 1, loose: 0, rank: 9 }),
  'get.temper': card(-18, (d) => (tune(d, 'blade', 5), 3.4), { ...hero, takes: 1, loose: 0, rank: 9 }),
  /** The needle goes through for the last time: the note that was missing. */
  'get.sewn': card(-17, (d) => {
    for (let i = 0; i < 3; i++) {
      creak(d, i * 0.42, { dur: 0.3, rate: [150, 300], f: [1200, 2200, 3300], gain: 0.12, up: 0.1, down: 0.05 });
      thread(d, i * 0.42 + 0.3, [293.66, 440, 587.33][i], 0.4, 1.8, 0.4);
    }
    strike(d, 1.3, 587.33, 3.4, 0.4);
    strike(d, 1.3, 293.66, 3.4, 0.4);
    choir(d, 1.3, 293.66, { dur: 2.6, gain: 0.12, vowel: 'oo', up: 0.5, down: 1.6 });
    return 4.2;
  }, { ...hero, takes: 1, loose: 0, rank: 9 }),
  /**
   * A stitch, timed to the light: it goes up at 0.75 s, is held to 1.95, and comes home into the chest at 2.25. A thread is drawn up from the bottom,
   * holds its breath with it, and then everything on it rings. The tail runs on after the hero can move again.
   */
  'get.stitch': card(-15, (d) => {
    const HOME = 2.25;
    bow(d, 0, 73.42, { dur: 2.1, gain: 0.4, up: 0.75, down: 0.35, bright: 5, from: 0.84 });
    tone(d, 0, { f0: 73.42, f1: 440, dur: 0.75, gain: 0.16, type: 'sawtooth', up: 0.6, down: 0.12 });
    grains(d, 0, { dur: 0.8, rate: [10, 70], f: [500, 2600], gain: [0.05, 0.2], len: 0.01, loose: 0.1 });
    for (const [i, f] of [440, 659.26, 880].entries()) bow(d, 0.7 + i * 0.04, f, { dur: 1.3, gain: 0.13 - i * 0.03, up: 0.15, down: 0.3, bright: 5, shake: 11 });
    ring(d, 0.75, 'hand', 1760, { dur: 1.4, gain: 0.25 });
    strike(d, HOME, 146.83, 4.6, 0.8);
    tone(d, HOME, { f0: 73.42, dur: 3, gain: 0.6, attack: 0.015 });
    [7, 5, 0, 2, 7, 12].forEach((k, i) => {
      const t = HOME + [0, 0.42, 0.63, 1.26, 1.47, 1.89][i],
        f = 293.66 * 2 ** (k / 12);
      pluck(d, t, f, { gain: 0.5, dur: 2.6, dark: 0.2 });
      ring(d, t, 'hand', f * 2, { dur: 2, gain: 0.22 });
    });
    for (const f of [146.83, 220, 293.66, 440]) choir(d, HOME + 1.5, f, { dur: 3.4, gain: 0.16, vowel: 'oo', to: 'ah', up: 0.5, down: 2.4 });
    strike(d, HOME + 1.89, 293.66, 3.4, 0.4);
    return 7.2;
  }, { ...hero, takes: 1, loose: 0, rank: 9 }),
  /** Trying what you haven't learned: a pat on cloth. Nobody is cross. */
  'hero.fumble': card(-31, (d) => (air(d, 0, { f0: 520, f1: 300, q: 0.8, dur: 0.13, gain: 0.5, up: 0.02, down: 0.09 }), tone(d, 0, { f0: 150, f1: 100, dur: 0.09, gain: 0.2 }), 0.15), hero),
  /** The Pocket Metronome. */
  'notion.tick': card(-25, (d) => (ring(d, 0, 'bar', 1050, { dur: 0.05, gain: 0.7, click: 0.6 }), 0.06), { ...hero, takes: 1, loose: 0, rank: 7 }),
  'notion.tick-hit': card(-18, (d) => (ring(d, 0, 'bar', 1050, { dur: 0.1, gain: 0.8 }), ring(d, 0, 'bar', 1575, { dur: 0.22, gain: 0.6 }), 0.24), { ...hero, takes: 1, loose: 0, rank: 7 }),

  /* loops on or round the hero */
  wick: loop(-34, (d) => {
    wash(d, 5, { f: 300, q: 0.5, gain: 0.5, wander: 0.6, turns: [11, 17], gust: 0.7 });
    grains(d, 0, { dur: 4.9, rate: [5, 5], f: [2600, 2600], spread: 0.5, gain: [0.18, 0.18], loose: 1 });
    fold(d, 5);
    return 5;
  }, { bus: 'hero' }),
  /** Something to pick up: one held harmonic, and a glint now and then. */
  item: loop(-31, (d) => {
    for (const [f, g, n] of [[880, 0.35, 2], [1320, 0.2, 3], [1760, 0.14, 5], [2640, 0.05, 4]] as const) drone(d, 9, f, g, [n, 0.7]);
    for (const [t, f] of [[1.2, 3520], [4.6, 2637], [6.7, 3951]] as const) ring(d, t, 'glass', f, { dur: 1.3, gain: 0.5, click: 0 });
    fold(d, 9);
    return 9;
  }, { reach: 22 }),
  updraft: loop(-26, (d) => {
    wash(d, 7, { f: 520, q: 0.6, gain: 0.7, wander: 0.4, turns: [3, 5] });
    wash(d, 7, { f: 1700, q: 1.2, gain: 0.25, wander: 0.5, turns: [2, 7], gust: 0.8 });
    fold(d, 7);
    return 7;
  }, { bus: 'hero' }),
  /** Cold in the thread: a thin high whistle over ticking frost. */
  cold: loop(-31, (d) => {
    wash(d, 8, { f: 1900, q: 9, gain: 1.1, wander: 0.35, turns: [2, 3], gust: 0.8 });
    wash(d, 8, { f: 500, q: 0.6, gain: 0.3, wander: 0.4 });
    grains(d, 0, { dur: 7.9, rate: [4, 4], f: [4600, 4600], spread: 0.35, q: 8, gain: [0.14, 0.14], loose: 1 });
    fold(d, 8);
    return 8;
  }, { bus: 'hero' }),
  /** Under water: your own heart, and the bell round your ears. One second a beat; pitch is how afraid. */
  heart: loop(-27, (d) => {
    for (const t of [0.05, 1.05, 2.05, 3.05]) {
      tone(d, t, { f0: 74, f1: 42, dur: 0.17, gain: 1, attack: 0.012 });
      tone(d, t + 0.24, { f0: 62, f1: 38, dur: 0.15, gain: 0.6, attack: 0.012 });
      air(d, t, { f0: 260, f1: 120, q: 1, dur: 0.09, gain: 0.12 });
    }
    fold(d, 4);
    return 4;
  }, { bus: 'hero' }),
  deep: loop(-31, (d) => {
    wash(d, 9, { f: 160, q: 0.6, gain: 0.8, type: 'lowpass', wander: 0.4, turns: [2, 5] });
    drone(d, 9, 88, 0.05, [3, 0.7]);
    drone(d, 9, 131, 0.03, [2, 0.8]);
    for (let i = 0; i < 7; i++) grains(d, d.rand() * 8, { dur: 0.35, rate: [16, 7], f: [280, 560], gain: [0.05, 0.02], len: 0.06, sort: 'bubble' });
    fold(d, 9);
    return 9;
  }, { bus: 'hero' }),
};
heroBank['swing-plain'] = heroBank.swing;
heroBank['hit-plain'] = heroBank.hit;
for (const [k, v] of Object.entries({ notion: 'pickup-notion' })) heroBank['get.' + k] = heroBank[v];

/** First breath after a long time under. */
function voice2(d: Tape, t: number) {
  pipe(d, t, 640, { dur: 0.4, gain: 0.16, breath: 0.95, up: 0.18, down: 0.2, sag: 1.4 });
}
export function paper(d: Tape, t: number, dur: number, gain = 0.4) {
  grains(d, t, { dur, rate: [160, 70], f: [2400, 4200], spread: 0.6, q: 1.2, gain: [gain * 0.5, gain * 0.25], len: 0.012, loose: 1 });
  air(d, t, { f0: 1500, f1: 3200, q: 0.7, dur, gain: gain * 0.35, up: dur * 0.4, down: dur * 0.5 });
}
/** The town's six notes (see score.ts), the first `n` of them. */
function tune(d: Tape, on: 'thread' | 'bar' | 'blade', n: number) {
  const at = [0, 0.4, 0.6, 1.2, 1.4, 1.8];
  [7, 5, 0, 2, 7, 12].slice(0, n).forEach((k, i) => {
    const f = 293.66 * 2 ** (k / 12);
    if (on === 'thread') pluck(d, at[i], f, { gain: 0.5, dur: 2, dark: 0.35 });
    if (on === 'bar') ring(d, at[i], 'bar', f, { dur: 1.3, gain: 0.7 });
    if (on === 'blade') ring(d, at[i], 'tine', f * 2, { dur: 1.8, gain: 0.5 });
    if (i === n - 1) strike(d, at[i], f / 2, 2.6, 0.3, 0.2);
  });
}
