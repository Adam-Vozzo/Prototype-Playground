/** One syllable of everybody, and the glass. Words are never spoken; you hear what sort of person it is. */
import { air, between, bow, creak, grains, pluck, ring, tone, voice, type Tape } from '../dsp.ts';
import { card, thread, type Make, type Shelf } from './kit.ts';
import { paper } from './hero.ts';

/** Base pitch, how far it wanders, size of the mouth, length, roughness. */
const talk =
  (f: number, spread: number, size: number, dur: number, rough = 0): ((d: Tape) => number) =>
  (d) => {
    const a = f * between(d, 1 - spread, 1 + spread),
      v = between(d, 320, 820) * size,
      w = between(d, 1000, 2300) * size,
      n = dur * between(d, 0.7, 1.2);
    voice(d, 0, { f: [a, a * between(d, 0.82, 1.15)], dur: n, gain: 0.5, v1: [v, v * between(d, 0.7, 1.4)], v2: [w, w * between(d, 0.7, 1.3)], rough, breath: 0.12 });
    return n + 0.01;
  };
const says = (level: number, make: Make, takes = 8) => card(level, make, { bus: 'voice', takes, loose: 0.02, rank: 6, reach: 24 });

export const peopleBank: Shelf = {
  'talk-oakum': says(-22, talk(92, 0.12, 0.72, 0.16, 0.08)),
  'talk-quillon': says(-24, talk(196, 0.2, 1.05, 0.08)),
  'talk-threes': says(-24, (d) => talk([420, 520, 350][(d.rand() * 3) | 0], 0.14, 1.5, 0.075)(d), 12),
  'talk-hob': says(-22, (d) => (ring(d, 0, 'bell', 175 * between(d, 0.94, 1.06), { dur: 0.3, gain: 0.1, dull: 0.5 }), Math.max(0.3, talk(74, 0.08, 0.6, 0.19, 0.05)(d)))),
  /** A Nib's squeak through gritted teeth: one note, falling. */
  'talk-farthing': says(-24, (d) => (voice(d, 0, { f: [between(d, 900, 1000), 640], dur: 0.13, gain: 0.5, v1: [520, 420], v2: [3300, 2900], rough: 0.12 }), 0.14)),
  /** Wire over wood, two notes, no tail. */
  'talk-wray': says(-23, (d) => {
    const f = between(d, 150, 185);
    for (const [i, k] of [1, 0.84].entries()) (bow(d, i * 0.08, f * k, { dur: 0.075, gain: 0.7, up: 0.012, down: 0.012, bright: 9, grain: 1.4, sway: 0 }), creak(d, i * 0.08, { dur: 0.07, rate: [90, 70], f: [520, 980, 1700], gain: 0.3, up: 0.005, down: 0.01 }));
    return 0.17;
  }),
  /** A dry rope taking weight. The game raises the pitch through a sentence. */
  'talk-pim': says(-23, (d) => (creak(d, 0, { dur: 0.13, rate: [55, 120], f: [560 * between(d, 0.9, 1.1), 1020, 1900], gain: 0.8, up: 0.02, down: 0.03, q: 6 }), voice(d, 0, { f: [230, 290], dur: 0.12, gain: 0.25, v1: [600, 900], v2: [1700, 2200], breath: 0.4 }), 0.14)),
  /** Wet cloth, squeezed, and sometimes a drip after. */
  'talk-madder': says(-25, (d) => {
    air(d, 0, { f0: between(d, 700, 1000), f1: between(d, 1300, 1900), q: 2.5, dur: 0.11, gain: 0.7, up: 0.03, down: 0.05, beat: [60, 0.5] });
    if (d.rand() < 0.35) tone(d, 0.15, { f0: between(d, 900, 1300), f1: 1900, dur: 0.05, gain: 0.25, attack: 0.004 });
    return 0.21;
  }),
  /** Two light taps of metal, soft and close, the second a little lower. */
  'talk-snell': says(-26, (d) => {
    const f = between(d, 1180, 1320);
    ring(d, 0, 'blade', f, { dur: 0.13, gain: 0.35, dull: 0.15, click: 0.2 });
    ring(d, 0.085, 'blade', f * 0.92, { dur: 0.17, gain: 0.3, dull: 0.15, click: 0.2 });
    return 0.25;
  }),
  /** A very large bell, barely touched. */
  'talk-provost': says(-20, (d) => (ring(d, 0, 'bell', 196 * [1, 1, 1.12, 0.89][(d.rand() * 4) | 0], { dur: 1.5, gain: 0.7, dull: 0.25, rise: 0.02 }), 1.4), 5),
  /** A paddle in thick liquid. */
  'talk-murrey': says(-21, (d) => {
    const f = between(d, 105, 150);
    tone(d, 0, { f0: f, f1: f * 1.7, dur: 0.16, gain: 0.8, attack: 0.03 });
    air(d, 0, { f0: 320, f1: 700, q: 1.6, dur: 0.2, gain: 0.8, up: 0.05, down: 0.1 });
    return 0.21;
  }),
  /** One long low breath of bubbles. Call it once a line. */
  'talk-treadler': says(-20, (d) => {
    grains(d, 0, { dur: 1.7, rate: [13, 8], f: [170, 120], spread: 0.3, gain: [0.6, 0.4], len: 0.13, loose: 0.8, sort: 'bubble' });
    voice(d, 0, { f: [58, 49], dur: 1.8, gain: 0.7, v1: [230, 180], v2: [560, 460], breath: 0.4, up: 0.4, down: 0.9 });
    return 1.85;
  }, 4),
  /** A card, flicked. */
  'talk-reader': says(-24, (d) => (air(d, 0, { f0: between(d, 2400, 3400), f1: 1500, q: 1.3, dur: 0.035, gain: 0.9 }), tone(d, 0.004, { f0: between(d, 260, 330), f1: 180, dur: 0.04, gain: 0.4 }), 0.05)),
  'talk-linkman': says(-25, (d) => (ring(d, 0, 'glass', between(d, 900, 1100), { dur: 0.3, gain: 0.4, dull: 0.1 }), voice(d, 0, { f: [120, 112], dur: 0.16, gain: 0.25, v1: [360, 420], v2: [1100, 1000], breath: 0.8 }), 0.3)),
};
const glass = (level: number, make: Make) => card(level, make, { bus: 'ui', takes: 1, loose: 0, rank: 5 });
export const uiBank: Shelf = {
  'ui-move': glass(-32, (d) => (thread(d, 0, 587, 0.12, 0.12, 0.6), 0.12)),
  'ui-open': glass(-27, (d) => (air(d, 0, { f0: 500, f1: 1500, q: 0.8, dur: 0.14, gain: 0.12, attack: 0.03 }), thread(d, 0, 294, 0.2, 0.5, 0.6), 0.5)),
  'ui-close': glass(-28, (d) => (air(d, 0, { f0: 1400, f1: 400, q: 0.8, dur: 0.12, gain: 0.1, attack: 0.02 }), thread(d, 0, 220, 0.18, 0.4, 0.6), 0.4)),
  'ui-ok': glass(-26, (d) => (thread(d, 0, 440, 0.24, 0.5, 0.4), thread(d, 0.07, 660, 0.24, 0.6, 0.4), 0.65)),
  'ui-no': glass(-25, (d) => (thread(d, 0, 196, 0.3, 0.25, 0.8), thread(d, 0.09, 185, 0.3, 0.3, 0.8), 0.38)),
  'ui-tab': glass(-29, (d) => (paper(d, 0, 0.09, 0.4), thread(d, 0.02, 392, 0.12, 0.2, 0.5), 0.22)),
  'ui-slide': glass(-34, (d) => (thread(d, 0, 784, 0.12, 0.06, 0.5), 0.07)),
  'ui-page': glass(-27, (d) => (paper(d, 0, 0.28, 0.5), 0.3)),
  /** The map is cloth: shaken out, and folded away. */
  'ui-map-open': glass(-25, (d) => {
    air(d, 0, { f0: 500, f1: 1300, q: 0.6, dur: 0.3, gain: 0.5, up: 0.05, down: 0.2 });
    air(d, 0.2, { f0: 900, f1: 500, q: 0.6, dur: 0.25, gain: 0.4, up: 0.02, down: 0.2 });
    [0, 5, 7].forEach((k, i) => thread(d, 0.12 + i * 0.07, 293.66 * 2 ** (k / 12), 0.2, 0.8, 0.5));
    return 1.1;
  }),
  'ui-map-close': glass(-27, (d) => (air(d, 0, { f0: 1000, f1: 420, q: 0.6, dur: 0.28, gain: 0.5, up: 0.05, down: 0.18 }), thread(d, 0.1, 220, 0.2, 0.4, 0.6), 0.5)),
  'ui-map-pin': glass(-24, (d) => (tone(d, 0, { f0: 260, f1: 120, dur: 0.05, gain: 0.5 }), ring(d, 0.01, 'tine', 880, { dur: 0.35, gain: 0.4 }), 0.36)),
  'ui-map-turn': glass(-33, (d) => (air(d, 0, { f0: 500, f1: 800, q: 0.7, dur: 0.12, gain: 0.4, up: 0.04, down: 0.07 }), 0.13)),
  'ui-sew': card(-24, (d) => (creak(d, 0, { dur: 0.12, rate: [160, 320], f: [1200, 2200, 3300], gain: 0.2, up: 0.04, down: 0.02 }), pluck(d, 0.12, 293.66, { gain: 0.4, dur: 0.5, dark: 0.4 }), 0.6), { bus: 'ui', takes: 3, loose: 0, rank: 8 }),
  'ui-equip': glass(-24, (d) => (ring(d, 0, 'blade', 1500, { dur: 0.12, gain: 0.3 }), thread(d, 0.06, 440, 0.3, 0.5, 0.4), 0.55)),
  'ui-unequip': glass(-26, (d) => (thread(d, 0, 440, 0.3, 0.3, 0.5), ring(d, 0.06, 'blade', 1200, { dur: 0.1, gain: 0.25 }), 0.32)),
};
