/**
 * What lives in each place besides the thirty: things you never see, on a line, up a beam, inside a pipe. `life.<region>.<n>`. audio/life.ts decides when.
 * Small, and all of them things that stop when something large comes near.
 */
import { air, between, bow, choir, creak, grains, pipe, pluck, ring, tone, voice, type Tape } from '../dsp.ts';
import { card, type Make, type Shelf } from './kit.ts';
import { clack, cloth, hum, mutter, thud } from './shapes.ts';

const small = (make: Make, level = -30) => card(level, make, { takes: 3, loose: 0.07, rank: 0, reach: 60 });
/** A wren made of thread: a string of chirps, each a slide. */
function chirps(d: Tape, t: number, f: number, n: number, gap: number, slide: number, gain = 0.5) {
  for (let i = 0; i < n; i++) {
    const k = f * between(d, 0.94, 1.07);
    tone(d, t + i * gap, { f0: k, f1: k * slide, dur: gap * 0.7, gain: gain * between(d, 0.6, 1), attack: gap * 0.15 });
    tone(d, t + i * gap, { f0: k * 2, f1: k * 2 * slide, dur: gap * 0.5, gain: gain * 0.16, attack: gap * 0.1 });
  }
}
export const lifeBank: Shelf = {
  /** Lint coming down after the blow: hardly a sound. */
  'life.dust': small((d) => (grains(d, 0, { dur: 2.6, rate: [40, 4], f: [3600, 1900], spread: 0.5, q: 3, gain: [0.2, 0.05], len: 0.012, loose: 1 }), air(d, 0, { f0: 1500, f1: 500, q: 0.6, dur: 2.4, gain: 0.12, up: 0.3, down: 2 }), 2.7), -35),
  /** The first thing to make a noise again. It asks. */
  'life.first': small((d) => (chirps(d, 0, 2300, 2, 0.13, 1.25), chirps(d, 0.55, 2500, 1, 0.16, 1.4), 0.8)),
  /** Where thread is alive again there are wrens. */
  'life.wren': small((d) => {
    let t = 0;
    for (let i = 0; i < 3; i++) (chirps(d, t, between(d, 2300, 3100), 3 + ((d.rand() * 5) | 0), between(d, 0.055, 0.09), i % 2 ? 0.8 : 1.2), (t += between(d, 0.35, 0.6)));
    return t + 0.3;
  }),

  'life.selvage.0': small((d) => (thud(d, 0, 210, 0.08, 0.6), clack(d, 0, 700, 0.5, 0.07), thud(d, 0.42, 210, 0.08, 0.5), clack(d, 0.42, 720, 0.4, 0.07), thud(d, 0.84, 200, 0.09, 0.7), 1), -31),
  'life.selvage.1': small((d) => (creak(d, 0, { dur: 0.7, rate: [16, 30], f: [480, 860, 1500], gain: 0.4 }), clack(d, 0.75, 330, 0.7, 0.12), 0.95)),
  'life.selvage.2': small((d) => mutter(d, 7), -33),
  'life.selvage.3': small((d) => (chirps(d, 0, 2700, 4, 0.08, 1.15), 0.4)),

  'life.thrums.0': small((d) => (tone(d, 0, { f0: 900, f1: 1500, dur: 0.06, gain: 0.6, attack: 0.004 }), ring(d, 0.02, 'glass', 1500, { dur: 0.7, gain: 0.12, click: 0 }), 0.75)),
  'life.thrums.1': small((d) => (creak(d, 0, { dur: 1.6, rate: [4, 11], f: [240, 430, 780], gain: 0.6, loose: 0.5 }), 1.65)),
  'life.thrums.2': small((d) => {
    // Something with a lot of legs, on a rope.
    grains(d, 0, { dur: 0.9, rate: [22, 34], f: [1500, 2100], spread: 0.2, q: 6, gain: [0.3, 0.12], len: 0.008 });
    return 0.95;
  }, -33),

  'life.drifts.0': small((d) => (air(d, 0, { f0: 380, f1: 620, q: 5, dur: 2.6, gain: 0.8, up: 1.1, down: 1.3 }), 2.65), -33),
  'life.drifts.1': small((d) => (air(d, 0, { f0: 700, f1: 260, q: 0.6, dur: 1.3, gain: 0.6, up: 0.15, down: 1 }), thud(d, 0.9, 90, 0.25, 0.4), 1.35), -32),
  'life.drifts.2': small((d) => (voice(d, 0, { f: [175, 150], dur: 0.9, gain: 0.4, v1: [500, 420], v2: [1150, 1000], rough: 0.05, up: 0.1, down: 0.5 }), 0.95), -35),

  'life.creel.0': small((d) => {
    // A bobbin rolls along a shelf, and stops against another.
    grains(d, 0, { dur: 1.1, rate: [24, 9], f: [760, 560], spread: 0.08, q: 7, gain: [0.3, 0.3], len: 0.02, loose: 0.08 });
    clack(d, 1.13, 640, 0.8, 0.12);
    return 1.3;
  }),
  'life.creel.1': small((d) => {
    for (let i = 0; i < 7; i++) ring(d, i * 0.115, 'bar', 1850, { dur: 0.04, gain: 0.5, click: 0.8 });
    return 0.8;
  }, -33),
  'life.creel.2': small((d) => (creak(d, 0, { dur: 0.35, rate: [60, 95], f: [900, 1700, 2900], gain: 0.35 }), creak(d, 0.5, { dur: 0.4, rate: [60, 110], f: [950, 1800, 3000], gain: 0.35 }), 0.95)),

  'life.dye.0': small((d) => (ring(d, 0, 'pan', 310, { dur: 0.5, gain: 0.6, dull: 0.2 }), ring(d, 0.21, 'pan', 300, { dur: 0.6, gain: 0.35, dull: 0.3 }), 0.8)),
  'life.dye.1': small((d) => (grains(d, 0, { dur: 1.1, rate: [10, 20], f: [190, 380], spread: 0.2, gain: [0.4, 0.3], len: 0.09, sort: 'bubble' }), 1.2)),
  'life.dye.2': small((d) => (air(d, 0, { f0: 2600, f1: 1100, q: 0.6, dur: 1.7, gain: 0.5, up: 0.1, down: 1.4 }), pipe(d, 0, 392, { dur: 1.2, gain: 0.12, breath: 0.8, sag: 0.93 }), 1.75), -34),

  'life.moth.0': small((d) => {
    const f = between(d, 4100, 4700);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) tone(d, i * 0.24 + j * 0.034, { f0: f, dur: 0.026, gain: 0.5, attack: 0.006 });
    return 1;
  }, -36),
  'life.moth.1': small((d) => (pluck(d, 0, 98, { gain: 0.7, dur: 0.3, dark: 0.7, bend: 1.5 }), pluck(d, 0.36, 92, { gain: 0.5, dur: 0.35, dark: 0.7, bend: 1.4 }), 0.75), -31),
  'life.moth.2': small((d) => (hum(d, 0, 150, 168, 0.9, 0.6), 0.95), -34),

  'life.harness.0': small((d) => {
    for (let i = 0; i < 3; i++) voice(d, i * 0.42, { f: [470, 430], dur: i === 1 ? 0.5 : 0.28, gain: 0.5, v1: [470, 430], v2: [950, 900], rough: 0.035, breath: 0.1, up: 0.05, down: 0.15 });
    return 1.3;
  }, -33),
  'life.harness.1': small((d) => (ring(d, 0, 'hand', between(d, 1900, 3100), { dur: 1.6, gain: 0.3, click: 0.3 }), 1.65), -35),
  'life.harness.2': small((d) => {
    // Ten thousand heddles settle, one after another, away down the hall.
    grains(d, 0, { dur: 1.8, rate: [60, 14], f: [3800, 5200], spread: 0.15, q: 16, gain: [0.2, 0.06], len: 0.05, loose: 0.3 });
    return 1.9;
  }, -35),

  'life.treadles.0': small((d) => (ring(d, 0, 'glass', 830, { dur: 1.8, gain: 0.5, rise: 0.03 }), ring(d, 0.5, 'glass', 830, { dur: 1.4, gain: 0.16, rise: 0.05 }), 2)),
  'life.treadles.1': small((d) => (bow(d, 0, 98, { dur: 2.6, gain: 0.7, up: 0.8, down: 1.4, bright: 4, from: 0.82, to: 0.7, sway: 30 }), 2.65), -31),
  'life.treadles.2': small((d) => (grains(d, 0, { dur: 1.7, rate: [9, 26], f: [420, 820], spread: 0.15, gain: [0.3, 0.16], len: 0.06, sort: 'bubble' }), 1.8)),

  'life.cards.0': small((d) => {
    for (let i = 0; i < 9; i++) air(d, 0.055 * i * (1 + i * 0.06), { f0: 2300 - i * 90, f1: 1300, q: 1.2, dur: 0.035, gain: 0.7 - i * 0.05 });
    return 0.85;
  }),
  'life.cards.1': small((d) => {
    for (let i = 0; i < 5; i++) clack(d, i * 0.19, 1500, 0.4, 0.025);
    return 0.85;
  }, -35),
  'life.cards.2': small((d) => (clack(d, 0, 560, 0.7, 0.05), clack(d, 0.09, 660, 0.7, 0.05), air(d, 0.12, { f0: 900, f1: 400, q: 0.8, dur: 0.3, gain: 0.3 }), 0.45)),

  'life.crown.0': small((d) => {
    // Swifts, or what does for them.
    for (let i = 0; i < 3; i++) {
      const f = between(d, 3000, 3700);
      tone(d, i * 0.23, { f0: f * 1.12, f1: f * 0.86, dur: 0.34, gain: 0.35, type: 'triangle', up: 0.04, down: 0.2, beat: [38, 0.6] });
    }
    return 0.9;
  }, -33),
  'life.crown.1': small((d) => (creak(d, 0, { dur: 1.3, rate: [26, 40], f: [1050, 1900, 3100], gain: 0.35, loose: 0.1 }), 1.35), -34),
  'life.crown.2': small((d) => {
    for (let i = 0; i < 6; i++) ring(d, 0.11 * i * (1 + i * 0.08), 'stone', 760 - i * 24, { dur: 0.16, gain: 0.5 - i * 0.05 });
    return 1.1;
  }),

  'life.roll.0': small((d) => (ring(d, 0, 'hand', 1046, { dur: 1.8, gain: 0.35, dull: 0.1 }), ring(d, 0.55, 'hand', 784, { dur: 2, gain: 0.35, dull: 0.1 }), 2.6), -36),
  'life.roll.1': small((d) => (cloth(d, 0, 1.4, 0.5, 500), 1.45), -35),
  'life.roll.2': small((d) => (thud(d, 0, 170, 0.1, 0.5), creak(d, 0.05, { dur: 0.5, rate: [9, 5], f: [300, 540, 900], gain: 0.4 }), 0.6), -34),

  'life.reed.0': small((d) => (ring(d, 0, 'blade', between(d, 1300, 2000), { dur: 1.2, gain: 0.4, rise: 0.02 }), 1.25), -34),
  'life.reed.1': small((d) => {
    for (let i = 0; i < 10; i++) pluck(d, i * 0.05, 587 * 1.06 ** i, { gain: 0.3, dur: 0.5, dark: 0.15, at: 0.07 });
    return 1.05;
  }, -34),
  'life.reed.2': small((d) => (choir(d, 0, 146.8, { dur: 2.4, gain: 0.4, vowel: 'mm', to: 'oo', up: 0.9, down: 1.3, air: 0.5 }), 2.45), -37),
};
