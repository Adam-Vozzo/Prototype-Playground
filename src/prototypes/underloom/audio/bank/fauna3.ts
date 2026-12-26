/** The water, the paper, the sky and the finished cloth: Glim, Eel, Pike, Deckle, Punch, Kite, Filament, Bristletail, Rubbing. */
import { air, bow, choir, creak, drone, fold, grains, pipe, pluck, ring, rumble, sieve, tone, voice } from '../dsp.ts';
import { act, alert, card, death, hurt, idle, loop, tell, type Shelf } from './kit.ts';
import { chord, clack, cloth, sheet, thud, zap } from './shapes.ts';

export const fauna3: Shelf = {
  /* Glim: a fish that is mostly lamp */
  'glim.idle': idle((d) => (grains(d, 0, { dur: 0.35, rate: [14, 9], f: [2600, 3100], spread: 0.25, gain: [0.3, 0.2], len: 0.12, sort: 'sine' }), 0.5), { level: -34 }),
  'glim.alert': alert((d) => (grains(d, 0, { dur: 0.3, rate: [26, 40], f: [2200, 3600], spread: 0.15, gain: [0.3, 0.4], len: 0.08, sort: 'sine' }), 0.42), { level: -25 }),
  'glim.tell': tell((d) => (grains(d, 0, { dur: 0.32, rate: [48, 48], f: [4200, 1300], spread: 0.06, gain: [0.5, 0.4], len: 0.09, loose: 0.1, sort: 'sine' }), 0.4), { level: -19 }),
  'glim.hurt': hurt((d) => (ring(d, 0, 'glass', 2800, { dur: 0.2, gain: 0.5 }), 0.2), { level: -25 }),
  'glim.death': death((d) => (tone(d, 0, { f0: 2600, f1: 500, dur: 0.4, gain: 0.4 }), 0.42), { level: -26 }),
  /** The whole shoal swings round, away from something. */
  'glim.turn': act((d) => {
    for (let i = 0; i < 16; i++) tone(d, i * 0.022, { f0: 3400 * 0.93 ** i, f1: 3300 * 0.93 ** i, dur: 0.28, gain: 0.2 });
    air(d, 0, { f0: 900, f1: 300, q: 0.8, dur: 0.5, gain: 0.3, up: 0.1, down: 0.35 });
    return 0.65;
  }),

  /* Eel: hangs like washing */
  'eel.idle': idle((d) => (tone(d, 0, { f0: 58, f1: 66, dur: 0.9, gain: 0.5, up: 0.3, down: 0.5, type: 'square', beat: [7, 0.7] }), sieve(d, 'lowpass', 700), 0.95)),
  'eel.alert': alert((d) => (tone(d, 0, { f0: 74, f1: 110, dur: 0.35, gain: 0.5, up: 0.2, down: 0.05, type: 'square' }), sieve(d, 'lowpass', 1600), zap(d, 0.3, 0.08, 0.5), 0.42)),
  'eel.tell': tell((d) => {
    // Mains hum in five steps, each a notch up, each dirtier.
    for (let i = 0; i < 5; i++) tone(d, i * 0.14, { f0: 55 * (1 + i * 0.12), dur: 0.13, gain: 0.3 + i * 0.14, up: 0.008, down: 0.03, type: 'square' });
    sieve(d, 'lowpass', 1500);
    grains(d, 0, { dur: 0.7, rate: [8, 130], f: [3000, 4200], q: 2, gain: [0.2, 0.7], len: 0.006, loose: 1 });
    return 0.7;
  }),
  'eel.hurt': hurt((d) => (zap(d, 0, 0.12, 0.7), tone(d, 0, { f0: 180, f1: 70, dur: 0.2, gain: 0.5, type: 'triangle' }), 0.24)),
  'eel.death': death((d) => (tone(d, 0, { f0: 90, f1: 24, dur: 1, gain: 0.6, type: 'square', beat: [40, 0.8, 2] }), sieve(d, 'lowpass', 1100), zap(d, 0, 0.1, 0.4), zap(d, 0.5, 0.05, 0.3), 1.05)),
  'eel.charge': loop(-24, (d) => {
    for (const [f, g] of [[55, 0.5], [110, 0.35], [165, 0.3], [220, 0.12], [275, 0.2], [385, 0.12]]) drone(d, 2, f, g, [22, 0.5]);
    grains(d, 0, { dur: 1.95, rate: [22, 22], f: [3600, 3600], spread: 0.5, q: 2, gain: [0.3, 0.3], len: 0.006, loose: 1 });
    fold(d, 2);
    return 2;
  }),
  'eel.shock': card(-13, (d) => (zap(d, 0, 0.45, 1), tone(d, 0, { f0: 110, f1: 40, dur: 0.5, gain: 0.7 }), 0.55), { rank: 8 }),

  /* Pike: nine metres. One to a water. */
  'pike.idle': idle((d) => (tone(d, 0, { f0: 52, f1: 41, dur: 2.4, gain: 0.8, up: 1, down: 1.2 }), creak(d, 0.6, { dur: 1.2, rate: [7, 4], f: [180, 310, 520], gain: 0.35, q: 12 }), 2.5), { reach: 70 }),
  'pike.alert': alert((d) => (tone(d, 0, { f0: 48, f1: 70, dur: 0.9, gain: 0.9, up: 0.6, down: 0.2 }), creak(d, 0.2, { dur: 0.6, rate: [12, 28], f: [220, 390, 640], gain: 0.5 }), 0.95), { reach: 70 }),
  'pike.tell': tell((d) => {
    tone(d, 0, { f0: 130, f1: 34, dur: 0.9, gain: 1, up: 0.12, down: 0.1 });
    creak(d, 0.12, { dur: 0.75, rate: [34, 11], f: [330, 560, 940], gain: 0.8, up: 0.25, down: 0.08, q: 12 });
    air(d, 0.3, { f0: 1500, f1: 260, q: 1, dur: 0.6, gain: 0.8, up: 0.5, down: 0.05 });
    return 0.9;
  }, { reach: 80 }),
  'pike.hurt': hurt((d) => (voice(d, 0, { f: [88, 52], dur: 0.55, gain: 1, v1: [330, 210], v2: [800, 520], rough: 0.4 }), thud(d, 0, 120, 0.25, 0.6), 0.55), { reach: 60 }),
  'pike.death': death((d) => {
    voice(d, 0, { f: [74, 30], dur: 2.6, gain: 1, v1: [320, 160], v2: [760, 340], rough: 0.35, up: 0.1, down: 1.8 });
    rumble(d, 0.8, { dur: 2.6, f: 140, gain: 0.7, up: 0.6 });
    grains(d, 0.6, { dur: 2.6, rate: [20, 4], f: [240, 160], gain: [0.3, 0.1], len: 0.12, sort: 'bubble' });
    return 3.5;
  }, { reach: 80 }),
  /** It goes by. */
  'pike.pass': card(-21, (d) => (rumble(d, 0, { dur: 2.6, f: 120, gain: 0.9, up: 1.1, down: 1.3, lumps: 3 }), air(d, 0.2, { f0: 260, f1: 180, q: 0.8, dur: 2.2, gain: 0.5, up: 1, down: 1.1 }), 2.7), { reach: 70 }),
  'pike.lunge': card(-12, (d) => (tone(d, 0, { f0: 170, f1: 28, dur: 0.6, gain: 1.1 }), air(d, 0, { f0: 1800, f1: 240, q: 0.4, dur: 0.5, gain: 1, attack: 0.02 }), clack(d, 0.18, 240, 1, 0.2), 0.7), { rank: 9 }),

  /* Deckle: a wolf made of offcuts */
  'deckle.idle': idle((d) => (sheet(d, 0, 0.3, 0.3), 0.32), { takes: 4 }),
  'deckle.alert': alert((d) => (sheet(d, 0, 0.12, 0.8), voice(d, 0.08, { f: [290, 240], dur: 0.3, gain: 0.25, v1: [1400, 1100], v2: [3200, 2800], rough: 0.5, breath: 0.8 }), 0.4)),
  'deckle.tell': tell((d) => {
    for (const [t, g] of [[0, 0.8], [0.3, 0.9], [0.43, 1.1]]) (air(d, t, { f0: 4600, f1: 2200, q: 0.7, dur: 0.05, gain: g }), tone(d, t, { f0: 340, f1: 200, dur: 0.05, gain: g * 0.35 }), sheet(d, t + 0.03, 0.06, 0.25));
    return 0.55;
  }),
  'deckle.hurt': hurt((d) => (sheet(d, 0, 0.18, 1), air(d, 0, { f0: 1800, f1: 4800, q: 1.2, dur: 0.16, gain: 0.5 }), 0.2)),
  'deckle.death': death((d) => {
    air(d, 0, { f0: 1400, f1: 5200, q: 1.4, dur: 0.5, gain: 0.8, up: 0.03, down: 0.1, beat: [55, 0.6] });
    for (let i = 0; i < 6; i++) sheet(d, 0.5 + i * 0.16, 0.12, 0.4 - i * 0.05);
    return 1.5;
  }),
  /** Turning side on: there, and then a line, and then not. */
  'deckle.fold': act((d) => (air(d, 0, { f0: 3000, f1: 6000, q: 1, dur: 0.07, gain: 0.8, attack: 0.03 }), air(d, 0.07, { f0: 5200, f1: 2600, q: 1, dur: 0.05, gain: 0.5 }), 0.13)),
  'deckle.tear': act((d) => (air(d, 0, { f0: 1600, f1: 4600, q: 1.3, dur: 0.4, gain: 0.8, up: 0.04, down: 0.06, beat: [60, 0.6, 110] }), 0.4), { level: -18 }),
  'deckle.step': card(-31, (d) => (air(d, 0, { f0: 2800, f1: 1600, q: 0.9, dur: 0.03, gain: 0.5 }), 0.05), { takes: 5, rank: 2, reach: 26 }),

  /* Punch: stamps where the card says */
  'punch.idle': idle((d) => (clack(d, 0, 520, 0.4, 0.04), clack(d, 0.12, 420, 0.4, 0.05), 0.2), { loose: 0 }),
  'punch.alert': alert((d) => (ring(d, 0, 'hand', 1568, { dur: 0.5, gain: 0.5 }), 0.5), { loose: 0 }),
  'punch.tell': tell((d) => {
    for (const t of [0, 0.15, 0.3]) (clack(d, t, 1250, 0.8, 0.05), ring(d, t, 'blade', 1900, { dur: 0.09, gain: 0.5 }));
    air(d, 0.42, { f0: 500, f1: 1500, q: 1.5, dur: 0.16, gain: 0.9, up: 0.13, down: 0.02 });
    return 0.6;
  }, { loose: 0 }),
  'punch.hurt': hurt((d) => (ring(d, 0, 'pan', 540, { dur: 0.3, gain: 0.7, loose: 0.02 }), clack(d, 0, 800, 0.5), 0.3)),
  'punch.death': death((d) => {
    // Runs down.
    for (let i = 0, t = 0; i < 9; i++, t += 0.09 * 1.2 ** i) clack(d, t, 900 - i * 60, 0.6, 0.05);
    ring(d, 0.1, 'blade', 700, { dur: 1.2, gain: 0.35, bend: 0.7 });
    return 1.9;
  }),
  'punch.stamp': card(-16, (d) => (tone(d, 0, { f0: 150, f1: 46, dur: 0.16, gain: 1 }), air(d, 0, { f0: 2600, f1: 900, q: 0.8, dur: 0.05, gain: 0.7 }), ring(d, 0, 'pan', 310, { dur: 0.18, gain: 0.4 }), 0.2), { loose: 0.01, takes: 3 }),
  'punch.jam': act((d) => (creak(d, 0, { dur: 0.6, rate: [70, 18], f: [700, 1300, 2100], gain: 0.8 }), 0.6)),

  /* Kite: a cloth ray with a string nobody is holding */
  'kite.idle': idle((d) => (air(d, 0, { f0: 200, f1: 360, q: 0.7, dur: 1.4, gain: 0.8, up: 0.6, down: 0.7, beat: [6, 0.4] }), 1.45), { reach: 60 }),
  'kite.alert': alert((d) => (pipe(d, 0, 523, { dur: 0.7, gain: 0.5, breath: 0.4, up: 0.1, down: 0.4, sag: 1.33, sway: [6, 0.02] }), 0.7), { reach: 70 }),
  'kite.tell': tell((d) => {
    // The rope hums, stops humming, and then the whole sail cracks.
    bow(d, 0, 98, { dur: 0.5, gain: 0.8, up: 0.3, down: 0.05, bright: 10, from: 0.7, to: 1.35, grain: 0.05 });
    air(d, 0.6, { f0: 900, f1: 300, q: 0.6, dur: 0.15, gain: 1.6, attack: 0.004 });
    tone(d, 0.6, { f0: 190, f1: 70, dur: 0.15, gain: 1 });
    return 0.75;
  }, { reach: 70 }),
  'kite.hurt': hurt((d) => (pipe(d, 0, 880, { dur: 0.35, gain: 0.5, breath: 0.45, up: 0.01, down: 0.25, sag: 0.6 }), air(d, 0, { f0: 800, f1: 400, q: 0.6, dur: 0.12, gain: 0.7 }), 0.36)),
  'kite.death': death((d) => {
    pipe(d, 0, 659, { dur: 1.8, gain: 0.5, breath: 0.4, up: 0.05, down: 1.4, sag: 0.4, sway: [5, 0.03] });
    for (let i = 0; i < 7; i++) air(d, 0.4 + i * 0.17, { f0: 420 - i * 30, f1: 220, q: 0.7, dur: 0.14, gain: 0.7 - i * 0.07 });
    return 2;
  }),
  'kite.string': act((d) => (pluck(d, 0, 98, { gain: 0.8, dur: 1.3, dark: 0.35, decay: 3 }), creak(d, 0, { dur: 0.25, rate: [40, 70], f: [500, 900, 1500], gain: 0.2 }), 1.3)),
  'kite.flap': act((d) => (air(d, 0, { f0: 260, f1: 620, q: 0.6, dur: 0.3, gain: 1, up: 0.06, down: 0.2 }), tone(d, 0, { f0: 90, f1: 55, dur: 0.18, gain: 0.3 }), 0.32), { level: -23, takes: 4, reach: 60 }),
  /** Calling: up a fourth, and a wait. Its chick answers at the octave (pitch 2). */
  'kite.cry': card(-17, (d) => {
    pipe(d, 0, 587.33, { dur: 0.6, gain: 0.6, breath: 0.3, up: 0.08, down: 0.2 });
    pipe(d, 0.5, 784, { dur: 1.3, gain: 0.7, breath: 0.3, up: 0.1, down: 0.9, sway: [5.5, 0.012] });
    return 1.8;
  }, { reach: 120, loose: 0, rank: 7 }),

  /* Filament: a bit of lightning looking for somewhere to land */
  'filament.idle': idle((d) => (grains(d, 0, { dur: 0.3, rate: [30, 20], f: [4200, 5200], q: 6, gain: [0.3, 0.2], len: 0.004, loose: 1 }), 0.32), { level: -33, takes: 4 }),
  'filament.alert': alert((d) => (tone(d, 0, { f0: 1800, f1: 2700, dur: 0.3, gain: 0.3, up: 0.2, down: 0.05, beat: [50, 0.6] }), 0.32), { level: -24 }),
  'filament.tell': tell((d) => (zap(d, 0, 0.05, 0.6), zap(d, 0.15, 0.09, 0.8), zap(d, 0.32, 0.22, 1), 0.55)),
  'filament.hurt': hurt((d) => (zap(d, 0, 0.1, 0.8), 0.12)),
  'filament.death': death((d) => (zap(d, 0, 0.06, 0.8), tone(d, 0.05, { f0: 3400, f1: 300, dur: 0.4, gain: 0.35 }), 0.46)),
  'filament.tick': act((d) => (air(d, 0, { f0: 5200, q: 4, dur: 0.008, gain: 1 }), 0.03), { level: -28, takes: 3 }),
  'filament.strike': card(-13, (d) => (zap(d, 0, 0.3, 1), air(d, 0, { f0: 6000, f1: 500, q: 0.4, dur: 0.5, gain: 1, attack: 0.001 }), 0.5), { rank: 8, reach: 70 }),

  /* Bristletail: eats history, tidily */
  'bristletail.idle': idle((d) => (grains(d, 0, { dur: 0.6, rate: [20, 20], f: [3300, 3500], q: 4, gain: [0.35, 0.3], len: 0.009, loose: 0.1 }), 0.62), { takes: 3 }),
  'bristletail.alert': alert((d) => (air(d, 0, { f0: 3800, f1: 5000, q: 2, dur: 0.24, gain: 0.7, up: 0.03, down: 0.18, beat: [48, 0.7] }), 0.25)),
  'bristletail.tell': tell((d) => {
    air(d, 0, { f0: 1600, f1: 4200, q: 1.8, dur: 0.24, gain: 0.9, up: 0.06, down: 0.05, beat: [70, 0.75] });
    air(d, 0.29, { f0: 4200, f1: 1600, q: 1.8, dur: 0.25, gain: 1.1, up: 0.06, down: 0.04, beat: [70, 0.75] });
    return 0.55;
  }),
  'bristletail.hurt': hurt((d) => (grains(d, 0, { dur: 0.12, rate: [200, 100], f: [4200, 2600], q: 3, gain: [0.6, 0.3], len: 0.006 }), tone(d, 0, { f0: 1400, f1: 700, dur: 0.1, gain: 0.2, type: 'triangle' }), 0.15)),
  'bristletail.death': death((d) => (grains(d, 0, { dur: 0.8, rate: [130, 10], f: [4200, 2200], q: 3, gain: [0.6, 0.2], len: 0.008 }), ring(d, 0.02, 'hand', 2637, { dur: 0.7, gain: 0.25, bend: 0.9 }), 0.9)),
  'bristletail.eat': loop(-28, (d) => (grains(d, 0, { dur: 1.95, rate: [16, 16], f: [2600, 2600], spread: 0.2, q: 2.2, gain: [0.35, 0.35], len: 0.014, loose: 0.08 }), fold(d, 2), 2), { reach: 24 }),
  'bristletail.scuttle': act((d) => (grains(d, 0, { dur: 0.35, rate: [46, 60], f: [3000, 3600], q: 5, gain: [0.35, 0.25], len: 0.007, loose: 0.1 }), 0.37), { level: -28, takes: 4, rank: 2 }),

  /* Rubbing: a woven person. Moves only behind you. */
  'rubbing.idle': idle((d) => (cloth(d, 0, 0.7, 0.4, 900), voice(d, 0.2, { f: [150, 140], dur: 0.35, gain: 0.05, v1: [400, 520], v2: [1200, 1400], breath: 1, up: 0.1, down: 0.2 }), 0.75), { takes: 4 }),
  'rubbing.alert': alert((d) => (cloth(d, 0, 0.14, 0.8, 1100), chord(d, 0.1, 0.5, 0.35), 0.65)),
  'rubbing.tell': tell((d) => {
    for (const t of [0, 0.2]) (air(d, t, { f0: 640, f1: 300, q: 0.7, dur: 0.08, gain: 0.7 }), tone(d, t, { f0: 150, f1: 70, dur: 0.09, gain: 0.5 }));
    air(d, 0.3, { f0: 700, f1: 2400, q: 1.1, dur: 0.4, gain: 0.9, up: 0.36, down: 0.03 });
    chord(d, 0.3, 0.4, 0.5);
    return 0.7;
  }),
  'rubbing.hurt': hurt((d) => (air(d, 0, { f0: 1200, f1: 500, q: 0.8, dur: 0.18, gain: 0.8 }), pluck(d, 0, 220, { gain: 0.4, dur: 0.3, dark: 0.7, bend: 0.85 }), 0.3)),
  'rubbing.death': death((d) => {
    // Unravels, and it sounds like a sigh of relief.
    grains(d, 0, { dur: 1, rate: [26, 70], f: [1000, 2200], q: 3, gain: [0.3, 0.15], len: 0.012, loose: 0.1 });
    choir(d, 0.3, 220, { dur: 1.5, gain: 0.4, vowel: 'ah', to: 'oo', up: 0.2, down: 1.2, air: 0.7 });
    return 1.9;
  }),
  /** Your own footstep, late. */
  'rubbing.step': card(-29, (d) => (air(d, 0, { f0: 600, f1: 280, q: 0.6, dur: 0.12, gain: 0.5, up: 0.02, down: 0.09 }), tone(d, 0, { f0: 120, f1: 64, dur: 0.08, gain: 0.25 }), 0.14), { takes: 4, rank: 3 }),
  'rubbing.turn': act((d) => (cloth(d, 0, 0.3, 0.8, 800), 0.32), { level: -24, takes: 3 }),
  /** Would you care to. */
  'rubbing.ask': act((d) => {
    for (const [i, k] of [0, 5, 9].entries()) pluck(d, i * 0.2, 220 * 2 ** (k / 12), { gain: 0.35, dur: 1.2, dark: 0.75, at: 0.4 });
    cloth(d, 0.1, 0.6, 0.12, 700);
    return 1.6;
  }, { loose: 0, takes: 1 }),
};
