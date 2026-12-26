/**
 * What the first hour is made of besides fights: cloth, hinges, lint, chain, and the wind of the opening. All of it small, and on the frame of what one sees.
 * Everybody asks for these by their plain names, at pitches from 0.5 to 1.6, so they are made in the middle.
 */
import { air, between, creak, fold, grains, pluck, ring, rumble, tone, wash } from '../dsp.ts';
import { act, card, loop, type Shelf } from './kit.ts';
import { clack, cloth, thud } from './shapes.ts';

const hero = { bus: 'hero' as const, rank: 6, takes: 3 };
export const hourBank: Shelf = {
  /** A sash going over an edge, a cloth over a plate. It takes a breath, and there is a corner at the end of it. */
  cloth: card(-27, (d) => {
    const t = between(d, 0.2, 0.28);
    air(d, 0, { f0: 560, f1: between(d, 900, 1200), q: 0.7, dur: t, gain: 0.5, up: t * 0.7, down: t * 0.25 });
    air(d, t, { f0: 1500, f1: 500, q: 0.9, dur: 0.07, gain: 0.55, attack: 0.004 });
    air(d, t, { f0: 420, f1: 260, q: 0.7, dur: 0.14, gain: 0.35, attack: 0.02 });
    return t + 0.16;
  }, { takes: 4, rank: 3, reach: 30 }),
  /** A board, a hinge, a pawl: wood or iron that would rather not. */
  creak: card(-24, (d) => {
    const f = between(d, 0.88, 1.12),
      t = between(d, 0.34, 0.5);
    creak(d, 0, { dur: t, rate: [between(d, 16, 26), between(d, 44, 70)], f: [360 * f, 640 * f, 1130 * f], gain: 0.8, up: 0.05, down: 0.12 });
    creak(d, t + 0.05, { dur: 0.14, rate: [60, 30], f: [420 * f, 700 * f, 1250 * f], gain: 0.4, up: 0.02, down: 0.09 });
    return t + 0.22;
  }, { takes: 5, rank: 3, reach: 34, loose: 0.07 }),
  /** Seven bits of thread, jumping to the hand. The bell has the note; this has none. */
  'hero.gather': card(-27, (d) => {
    grains(d, 0, { dur: 0.22, rate: [38, 22], f: [2300, 3600], spread: 0.2, q: 3, gain: [0.3, 0.16], len: 0.014, loose: 0.7 });
    air(d, 0, { f0: 1100, f1: 2700, q: 1, dur: 0.24, gain: 0.35, attack: 0.03 });
    return 0.28;
  }, { ...hero, takes: 4 }),
  /** A whole turn, and held. As short as the shortest hang (player/turn.ts), so it is over by the time one goes. */
  'hero.turn': card(-24, (d) => {
    air(d, 0, { f0: 520, f1: 1700, q: 1.3, dur: 0.07, gain: 0.8, up: 0.045, down: 0.02 });
    pluck(d, 0, 220, { gain: 0.3, dur: 0.075, dark: 0.7, bend: 0.8 });
    return 0.08;
  }, hero),
  /** Let go: the thread that was wound up runs out. `dash` comes with it and has the wind, so this is only string. */
  'hero.fling': card(-22, (d) => {
    pluck(d, 0, 165, { gain: 0.9, dur: 0.3, dark: 0.35, at: 0.12, bend: 1.5 });
    grains(d, 0.01, { dur: 0.16, rate: [150, 60], f: [1500, 3400], spread: 0.1, q: 3, gain: [0.3, 0.1], len: 0.008, loose: 0.15 });
    return 0.32;
  }, hero),
  /** Leant on: it gives, and gives you back. */
  'lint.push': card(-26, (d) => {
    air(d, 0, { f0: 300, f1: 190, q: 0.6, dur: 0.26, gain: 0.9, up: 0.06, down: 0.18 });
    tone(d, 0.01, { f0: 105, f1: 70, dur: 0.16, gain: 0.4, attack: 0.03 });
    air(d, 0.2, { f0: 210, f1: 380, q: 0.6, dur: 0.22, gain: 0.35, up: 0.1, down: 0.1 });
    return 0.44;
  }, { takes: 3, rank: 5, reach: 30 }),
  /** Straight through it. Soft, and a lot of it; then it comes down for a second. */
  'lint.burst': card(-15, (d) => {
    tone(d, 0, { f0: 130, f1: 38, dur: 0.4, gain: 1.2, attack: 0.004 });
    air(d, 0, { f0: 900, f1: 220, q: 0.4, dur: 0.38, gain: 1.4, attack: 0.006 });
    air(d, 0.08, { f0: 1500, f1: 500, q: 0.6, dur: 1.1, gain: 0.35, up: 0.06, down: 1 });
    grains(d, 0.15, { dur: 0.9, rate: [34, 6], f: [700, 420], spread: 0.5, q: 1.2, gain: [0.18, 0.04], len: 0.05, loose: 1 });
    return 1.2;
  }, { rank: 8, takes: 2, reach: 46 }),
  /** Farthing, arriving. Two toes and hardly any weight. */
  'step-nib': card(-34, (d) => {
    for (const [t, g] of [[0, 1], [between(d, 0.022, 0.034), 0.6]]) (air(d, t, { f0: between(d, 1700, 2200), f1: 1100, q: 2.4, dur: 0.022, gain: 0.7 * g, attack: 0.001 }), tone(d, t, { f0: 330, f1: 210, dur: 0.028, gain: 0.35 * g }));
    return 0.07;
  }, { rank: 2, takes: 6, reach: 22, loose: 0.09 }),
  /** Two carding combs, back to back. */
  clack: card(-23, (d) => {
    const f = between(d, 590, 640);
    clack(d, 0, f, 1, 0.13);
    clack(d, 0.006, f * 1.5, 0.5, 0.08);
    grains(d, 0.004, { dur: 0.05, rate: [150, 90], f: [3200, 2600], q: 3, gain: [0.25, 0.1], len: 0.006 });
    return 0.16;
  }, { takes: 3, rank: 5, reach: 32, loose: 0.02 }),
  /** Wax, a card, a thing that isn't going to do anything about it. */
  'hit-soft': card(-22, (d) => {
    thud(d, 0, between(d, 170, 200), 0.11, 1);
    air(d, 0, { f0: 640, f1: 280, q: 0.7, dur: 0.09, gain: 0.7, attack: 0.003 });
    return 0.13;
  }, { ...hero, takes: 4 }),
  /** Over a wheel or off a hook: links, one after another, and then its own weight. */
  chain: act((d) => {
    let t = 0;
    for (let i = 0; i < 11; i++) {
      const f = between(d, 1050, 1500);
      ring(d, t, 'blade', f, { dur: 0.11, gain: 0.5 + 0.03 * i, loose: 0.02 });
      ring(d, t + 0.018, 'blade', f * 0.72, { dur: 0.09, gain: 0.3, loose: 0.02 });
      t += between(d, 0.045, 0.085);
    }
    ring(d, t, 'pan', 300, { dur: 0.4, gain: 0.8, dull: 0.2 });
    thud(d, t, 140, 0.2, 0.7);
    return t + 0.42;
  }, { level: -21, takes: 3, reach: 50 }),
  /** The bag of the Harness, six seconds out and six in; it rises for four and a half (world/regions/harness/moving.ts). `moment.wind` is the air, this the leather. */
  'harness.breath-out': card(-22, (d) => {
    rumble(d, 0, { dur: 4.8, f: 150, gain: 0.6, up: 1.2, down: 2.6, lumps: 3 });
    creak(d, 0.2, { dur: 3.9, rate: [7, 17], f: [150, 260, 430], gain: 0.7, up: 1.4, down: 1.2, q: 12 });
    air(d, 0, { f0: 210, f1: 420, q: 0.8, dur: 4.7, gain: 0.7, up: 1.3, down: 2.4 });
    return 5;
  }, { takes: 2, rank: 5, reach: 80, loose: 0.03 }),
  'harness.breath-in': card(-24, (d) => {
    air(d, 0.3, { f0: 480, f1: 190, q: 0.9, dur: 4.7, gain: 0.7, up: 1.8, down: 1.4 });
    creak(d, 0.5, { dur: 4.2, rate: [15, 5], f: [170, 290, 480], gain: 0.6, up: 1, down: 2, q: 12 });
    // Folds, coming to lie on each other.
    for (let i = 0; i < 5; i++) cloth(d, 1 + i * between(d, 0.7, 0.85), 0.5, 0.35, 300);
    return 5.1;
  }, { takes: 2, rank: 5, reach: 80, loose: 0.03 }),
  /** A careful broom, three strokes, over whoever is lying there. The caption stays for 3.4 s. */
  'moment.sweep': card(-25, (d) => {
    for (const [i, t] of [0, 1.08, 2.2].entries()) {
      air(d, t, { f0: 1500 - 200 * i, f1: 2700 - 200 * i, q: 0.8, dur: 0.68, gain: 0.7, up: 0.22, down: 0.36 });
      grains(d, t + 0.04, { dur: 0.58, rate: [120, 70], f: [2300, 3300], spread: 0.4, q: 2, gain: [0.16, 0.05], len: 0.007, loose: 1 });
    }
    return 3;
  }, { takes: 1, loose: 0, rank: 8 }),
  /** The opening, and nothing else: the air one flies in. As even as it can be; what it does comes from stray.ts, and never comes again. `rush` is the speed. */
  wind: loop(-25, (d) => {
    const L = 11;
    wash(d, L, { f: 340, q: 0.5, gain: 1, wander: 0, gust: 0 });
    wash(d, L, { f: 1300, q: 0.6, gain: 0.55, wander: 0, gust: 0 });
    wash(d, L, { f: 3600, q: 0.8, gain: 0.22, wander: 0, gust: 0 });
    fold(d, L);
    return L;
  }, { stray: 1, rank: 4 }),
};
