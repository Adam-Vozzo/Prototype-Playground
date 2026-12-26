/** Matter, machines, doors, the Beat, and the bells the world talks with. */
import { air, between, bow, choir, creak, fold, grains, held, pipe, pluck, ring, rumble, strike, tone, wash, type Tape } from '../dsp.ts';
import { card, loop, thread, type Card, type Shelf } from './kit.ts';
import { clack, cloth, thud, zap } from './shapes.ts';

/**
 * Bells. A small language, and the grammar is always the same: a figure that FALLS and closes in is a warning, one that RISES a fifth is safe, one
 * that stops on the way up is a question, and two bells that don't agree are the Office. Every bell here is louder in the band 700 to 2,500 Hz
 * than any music is, and goes by its own way to the ear, so it can be heard under anything.
 */
const bell = (level: number, make: Card['make'], o: Partial<Card> = {}) => card(level, make, { bus: 'bell', takes: 1, loose: 0, rank: 9, reach: 120, ...o });
/** A cast bell with its strike note doubled by a hard, high edge, so that it is still a bell on a telephone. */
function cast(d: Tape, t: number, f: number, dur: number, gain: number, dull = 0) {
  strike(d, t, f, dur, gain, dull);
  ring(d, t, 'hand', f * 4, { dur: dur * 0.3, gain: gain * 0.4 * (1 - dull) });
  ring(d, t + 0.001, 'hand', f * 5.98, { dur: dur * 0.16, gain: gain * 0.2 * (1 - dull) });
}

export const worldBank: Shelf = {
  /* the bells */
  /** Somebody is ringing, a long way off: one huge stroke, and the next a third lower. Time to look up. */
  'bell.toll-far': bell(-16, (d) => {
    cast(d, 0, 110, 8, 0.8, 0.12);
    cast(d, 1.5, 92.5, 7.5, 0.8, 0.15);
    tone(d, 0, { f0: 55, dur: 5, gain: 0.3, attack: 0.05 });
    return 8.5;
  }),
  /** Now: the same bell, close, with its iron in it, and no gap between the two. */
  'bell.toll-near': bell(-11, (d) => {
    cast(d, 0, 110, 6, 1.1);
    cast(d, 0.42, 92.5, 7, 1.2);
    ring(d, 0, 'pan', 220, { dur: 1.2, gain: 0.5 });
    ring(d, 0.42, 'pan', 185, { dur: 1.4, gain: 0.5 });
    tone(d, 0.42, { f0: 46, dur: 3, gain: 0.6, attack: 0.03 });
    return 7;
  }),
  /** All clear: up a fifth, up a fourth, lightly. */
  'bell.clear': bell(-15, (d) => {
    cast(d, 0, 293.66, 3.5, 0.6);
    cast(d, 0.45, 440, 3.5, 0.6);
    cast(d, 1.1, 587.33, 4.5, 0.65);
    return 5.4;
  }),
  /** A bed: three soft ones going down to the note they started from. Everything in felt. */
  'bell.bed': bell(-21, (d) => {
    for (const [i, k] of [0, 7, 0].entries()) ring(d, i * 0.55, 'bell', 220 * 2 ** (k / 12), { dur: 3, gain: 0.6, dull: 0.35 });
    ring(d, 1.65, 'bell', 110, { dur: 3.6, gain: 0.7, dull: 0.3 });
    return 5;
  }, { rank: 8, reach: 50 }),
  /** A lock that wants a bell: up, up, and it waits for you. */
  'bell.lock': bell(-19, (d) => {
    ring(d, 0, 'hand', 587.33, { dur: 1.6, gain: 0.5 });
    ring(d, 0.3, 'hand', 783.99, { dur: 2.2, gain: 0.5 });
    return 2.4;
  }, { rank: 8, reach: 34 }),
  /** The answer it was waiting for. */
  'bell.unlock': bell(-15, (d) => {
    for (const [i, k] of [0, 5, 7, 12].entries()) cast(d, i * 0.16, 293.66 * 2 ** (k / 12), 2.6, 0.5);
    return 3.2;
  }),
  /** The Office calling: two bells a semitone apart, three times, the last one twice as long. */
  'bell.beadle': bell(-13, (d) => {
    for (const [i, t] of [0, 0.34, 0.68].entries()) (cast(d, t, 233, i === 2 ? 2.6 : 1.4, 0.7), strike(d, t, 247, i === 2 ? 2.2 : 1.2, 0.5));
    return 3;
  }),
  /** Selvage: its own six notes less one, on the town bell, over the roofs. */
  'bell.selvage': bell(-17, (d) => {
    for (const [i, k] of [7, 5, 0, 2, 7].entries()) cast(d, [0, 0.8, 1.2, 2.4, 2.8][i], 220 * 2 ** (k / 12), 4, 0.6, 0.08);
    return 6.8;
  }, { rank: 8, reach: 200 }),
  'bell-low': bell(-17, (d) => (strike(d, 0, 146.8, 5, 0.8), 5), { rank: 6, reach: 60 }),
  'bell-mid': bell(-17.5, (d) => (strike(d, 0, 293.7, 3.6, 0.7), 3.6), { rank: 6, reach: 60 }),
  'bell-high': bell(-18, (d) => (strike(d, 0, 587.3, 2.4, 0.55), 2.4), { rank: 6, reach: 60 }),

  /* the Beat */
  /** The reed comes down. */
  beat: card(-9, (d) => {
    tone(d, 0, { f0: 90, f1: 22, dur: 1.4, gain: 1.4 });
    air(d, 0, { f0: 900, f1: 60, q: 0.6, dur: 1.2, gain: 0.9, type: 'lowpass' });
    for (let i = 0; i < 9; i++) thread(d, between(d, 0, 0.12), 36.7 * (1 + ((d.rand() * 8) | 0)), 0.16, 1.4, 0.3);
    grains(d, 0.05, { dur: 1.1, rate: [90, 8], f: [2200, 900], gain: [0.2, 0.03], loose: 1 });
    return 1.8;
  }, { rank: 9, reach: 400, takes: 3 }),
  /** The breath in before it. Nearly two seconds, and then the floor. */
  'beat.gather': card(-19, (d) => {
    air(d, 0, { f0: 140, f1: 1500, q: 0.8, dur: 1.9, gain: 0.7, up: 1.8, down: 0.08 });
    for (const f of [36.7, 55, 82.4]) bow(d, 0, f, { dur: 1.9, gain: 0.4, up: 1.75, down: 0.1, bright: 7, from: 0.8 });
    grains(d, 0, { dur: 1.85, rate: [4, 60], f: [700, 2600], gain: [0.03, 0.25], loose: 0.8 });
    return 1.9;
  }, { rank: 9, reach: 400, takes: 2, loose: 0.02 }),

  /* matter */
  'jar-break': card(-17, (d) => {
    air(d, 0, { f0: 3800, f1: 1600, q: 0.8, dur: 0.14, gain: 0.5 });
    for (let i = 0; i < 9; i++) ring(d, between(d, 0, 0.24), 'glass', between(d, 1300, 3400), { dur: 0.2, gain: 0.2, click: 0.3 });
    return 0.5;
  }, { takes: 3 }),
  ignite: card(-19, (d) => (air(d, 0, { f0: 180, f1: 1200, q: 0.7, dur: 0.5, gain: 0.6, attack: 0.08, type: 'lowpass' }), 0.52)),
  burn: card(-26, (d) => {
    for (let i = 0; i < 5; i++) air(d, between(d, 0, 0.4), { f0: between(d, 1200, 4200), q: 3, dur: 0.02, gain: 0.3 });
    air(d, 0, { f0: 300, f1: 420, q: 0.6, dur: 0.5, gain: 0.14, attack: 0.1 });
    return 0.52;
  }, { takes: 4 }),
  shock: card(-17, (d) => (zap(d, 0, 0.22, 0.9), 0.28), { takes: 4 }),
  steam: card(-24, (d) => (air(d, 0, { f0: 5200, f1: 2200, q: 0.5, dur: 0.9, gain: 0.26, attack: 0.05 }), 0.92)),

  /* doors: six kinds, and what each says is in the last thing you hear */
  /** A reed shutter going up: thirty teeth, faster, and it knocks at the top. */
  'door.shutter-up': card(-21, (d) => {
    grains(d, 0, { dur: 0.95, rate: [18, 44], f: [620, 1250], spread: 0.08, q: 5, gain: [0.35, 0.3], len: 0.02, loose: 0.05 });
    air(d, 0, { f0: 220, f1: 420, q: 0.7, dur: 1, gain: 0.35, up: 0.3, down: 0.3 });
    clack(d, 0.97, 300, 0.8, 0.2);
    return 1.2;
  }),
  /** And down: slower at first, and shut. */
  'door.shutter-down': card(-21, (d) => {
    grains(d, 0, { dur: 0.6, rate: [26, 60], f: [1150, 560], spread: 0.08, q: 5, gain: [0.3, 0.4], len: 0.02, loose: 0.05 });
    thud(d, 0.62, 130, 0.3, 1);
    clack(d, 0.62, 210, 0.8, 0.2);
    return 0.95;
  }),
  /** Passing under one: the air of a different room. */
  'door.arch': card(-31, (d) => (air(d, 0, { f0: 260, f1: 560, q: 0.6, dur: 0.9, gain: 0.5, up: 0.4, down: 0.45 }), 0.92), { rank: 2 }),
  /** A short cut, open for good: bar, bolt, hinge, and somewhere you know on the other side. */
  'door.latch': card(-17, (d) => {
    creak(d, 0, { dur: 0.45, rate: [16, 40], f: [420, 760, 1320], gain: 0.6 });
    ring(d, 0.46, 'pan', 210, { dur: 0.6, gain: 0.7 });
    clack(d, 0.46, 380, 0.9, 0.2);
    creak(d, 0.75, { dur: 1.1, rate: [30, 12], f: [240, 430, 720], gain: 0.6 });
    for (const [i, k] of [0, 7].entries()) ring(d, 1.35 + i * 0.22, 'bell', 293.66 * 2 ** (k / 12), { dur: 2.2, gain: 0.45, dull: 0.1 });
    return 3.6;
  }, { takes: 1, loose: 0, rank: 8, reach: 60 }),
  /** A seal giving way: what held it is thread. */
  'door.seal': card(-17, (d) => {
    for (let i = 0; i < 9; i++) pluck(d, 0.75 * (1 - 0.8 ** i), 330 * 0.9 ** i, { gain: 0.5, dur: 0.4, dark: 0.15, bend: 1.2 });
    rumble(d, 0.6, { dur: 1.4, f: 180, gain: 0.8, up: 0.4 });
    ring(d, 0.95, 'pan', 98, { dur: 2, gain: 0.7, dull: 0.2 });
    return 2.7;
  }, { takes: 1, rank: 8, reach: 60 }),
  /** One way, down: the floor of your stomach. */
  'door.drop': card(-22, (d) => (air(d, 0, { f0: 900, f1: 160, q: 0.7, dur: 1.2, gain: 0.7, up: 0.15, down: 0.9 }), tone(d, 0, { f0: 196, f1: 60, dur: 1.1, gain: 0.2, up: 0.1, down: 0.8 }), 1.2)),
  gate: card(-16, (d) => {
    for (let i = 0; i < 12; i++) strike(d, i * 0.13 + between(d, 0, 0.03), between(d, 180, 420), 0.2, 0.16, 0.5);
    tone(d, 0, { f0: 52, f1: 70, dur: 1.8, gain: 0.4, type: 'triangle', attack: 0.2 });
    strike(d, 1.75, 98, 3, 0.7, 0.2);
    return 4;
  }, { takes: 1, rank: 7 }),

  /* machines */
  'lift.start': card(-20, (d) => (ring(d, 0, 'pan', 180, { dur: 0.6, gain: 0.6 }), creak(d, 0.1, { dur: 0.8, rate: [8, 34], f: [260, 470, 820], gain: 0.6 }), tone(d, 0.1, { f0: 48, f1: 74, dur: 0.9, gain: 0.5, up: 0.5, down: 0.3, type: 'triangle' }), 1.05)),
  'lift.stop': card(-20, (d) => (creak(d, 0, { dur: 0.5, rate: [34, 9], f: [260, 470, 820], gain: 0.5 }), thud(d, 0.45, 110, 0.35, 0.9), ring(d, 0.47, 'bell', 440, { dur: 1.4, gain: 0.35 }), 1.7)),
  'lift.ride': loop(-26, (d) => {
    held(d, 4, 74, 0.25, 5, 1);
    grains(d, 0, { dur: 3.98, rate: [7, 7], f: [420, 420], spread: 0.1, q: 4, gain: [0.35, 0.35], len: 0.03, loose: 0.04 });
    wash(d, 4, { f: 340, q: 0.6, gain: 0.3 });
    fold(d, 4);
    return 4;
  }, { reach: 50 }),
  /* what sound.layer() was always called with */
  /** Air past your ears. */
  rush: loop(-22, (d) => (wash(d, 5, { f: 900, q: 0.7, gain: 1, wander: 0.35, turns: [3, 7] }), wash(d, 5, { f: 260, q: 0.6, gain: 0.7, wander: 0.4, turns: [2, 5] }), 5), { bus: 'hero', reach: 60 }),
  slide: loop(-25, (d) => (wash(d, 3, { f: 700, q: 0.8, gain: 0.8, wander: 0.2, turns: [5, 8] }), grains(d, 0, { dur: 2.99, rate: [70, 70], f: [1300, 1300], spread: 0.4, q: 3, gain: [0.2, 0.2], len: 0.012, loose: 1 }), fold(d, 3), 3), { bus: 'hero' }),
  fire: loop(-24, (d) => {
    wash(d, 6, { f: 260, q: 0.5, gain: 0.8, type: 'lowpass', wander: 0.4, turns: [13, 19], gust: 0.7 });
    grains(d, 0, { dur: 5.95, rate: [11, 11], f: [2200, 2200], spread: 0.9, q: 2, gain: [0.5, 0.5], len: 0.012, loose: 1 });
    fold(d, 6);
    return 6;
  }),
  water: loop(-26, (d) => {
    wash(d, 6, { f: 620, q: 0.5, gain: 0.6, wander: 0.4, turns: [3, 5] });
    grains(d, 0, { dur: 5.9, rate: [9, 9], f: [500, 640], spread: 0.6, gain: [0.3, 0.3], len: 0.06, loose: 1, sort: 'bubble' });
    fold(d, 6);
    return 6;
  }),
  /** The Beat, while it is on you: the whole works, through the floor. */
  'beat.drone': loop(-19, (d) => {
    held(d, 6, 36.7, 1, 7, 0.9, 0.6);
    wash(d, 6, { f: 85, q: 0.7, gain: 1.6, type: 'lowpass', wander: 0.5, turns: [5, 8], gust: 0.6 });
    wash(d, 6, { f: 700, q: 0.6, gain: 0.25, wander: 0.4, turns: [3, 5] });
    return 6;
  }, { reach: 400 }),
  'shuttle.arrive': card(-17, (d) => {
    grains(d, 0, { dur: 3.4, rate: [16, 4], f: [480, 300], spread: 0.1, q: 3, gain: [0.3, 0.4], len: 0.04, loose: 0.05 });
    air(d, 0, { f0: 900, f1: 240, q: 0.6, dur: 3.4, gain: 0.4, up: 0.8, down: 1.6 });
    creak(d, 2.4, { dur: 1.1, rate: [40, 8], f: [520, 940, 1500], gain: 0.4 });
    thud(d, 3.45, 90, 0.5, 0.9);
    air(d, 3.6, { f0: 4200, f1: 1800, q: 0.5, dur: 1, gain: 0.3, up: 0.05, down: 0.9 });
    for (const [i, k] of [7, 0].entries()) ring(d, 3.9 + i * 0.35, 'bell', 440 * 2 ** (k / 12), { dur: 2, gain: 0.4 });
    return 6;
  }, { takes: 1, rank: 8, reach: 120, loose: 0 }),
  'shuttle.leave': card(-18, (d) => {
    for (const [i, k] of [0, 7].entries()) ring(d, i * 0.35, 'bell', 440 * 2 ** (k / 12), { dur: 2, gain: 0.4 });
    grains(d, 0.8, { dur: 3.4, rate: [3, 18], f: [300, 520], spread: 0.1, q: 3, gain: [0.4, 0.25], len: 0.04, loose: 0.05 });
    air(d, 0.8, { f0: 240, f1: 800, q: 0.6, dur: 3.4, gain: 0.4, up: 1.4, down: 1.6 });
    return 4.4;
  }, { takes: 1, rank: 8, reach: 120, loose: 0 }),
  'shuttle.ride': loop(-26, (d) => {
    for (let i = 0; i < 8; i++) (clack(d, i * 0.6, 240, 0.4, 0.09), clack(d, i * 0.6 + 0.14, 280, 0.3, 0.09));
    wash(d, 4.8, { f: 300, q: 0.5, gain: 0.5, wander: 0.4 });
    held(d, 4.8, 98, 0.08, 4);
    fold(d, 4.8);
    return 4.8;
  }, { reach: 60 }),
  'water.down': card(-17, (d) => {
    rumble(d, 0, { dur: 6, f: 260, gain: 0.9, up: 1.2, down: 3 });
    air(d, 0.2, { f0: 1600, f1: 420, q: 0.5, dur: 5.6, gain: 0.7, up: 1, down: 3.2 });
    grains(d, 2.4, { dur: 3.8, rate: [22, 4], f: [300, 160], gain: [0.3, 0.3], len: 0.14, sort: 'bubble' });
    return 6.4;
  }, { takes: 1, rank: 8, reach: 160 }),
  'water.up': card(-17, (d) => {
    rumble(d, 0, { dur: 5, f: 320, gain: 0.9, up: 2.4, down: 1.6 });
    air(d, 0, { f0: 420, f1: 1500, q: 0.5, dur: 5, gain: 0.7, up: 2.8, down: 1.4 });
    grains(d, 0.3, { dur: 4, rate: [6, 24], f: [180, 420], gain: [0.3, 0.2], len: 0.1, sort: 'bubble' });
    return 5.2;
  }, { takes: 1, rank: 8, reach: 160 }),
  'water.pump': card(-23, (d) => (air(d, 0, { f0: 180, f1: 520, q: 0.8, dur: 0.9, gain: 0.8, up: 0.4, down: 0.3 }), thud(d, 0.9, 96, 0.25, 0.8), air(d, 1, { f0: 700, f1: 200, q: 0.7, dur: 0.8, gain: 0.6, up: 0.05, down: 0.6 }), 1.85)),
  /** A loom, after eleven generations: catch, catch, and then the whole room is a clock. */
  'loom.start': card(-15, (d) => {
    creak(d, 0, { dur: 1.2, rate: [4, 14], f: [180, 320, 560], gain: 0.8 });
    let t = 1;
    for (let i = 0; i < 9; i++) {
      thud(d, t, 100, 0.2, 0.9);
      clack(d, t + 0.02, 330, 0.8, 0.14);
      ring(d, t + 0.16, 'pan', 440, { dur: 0.2, gain: 0.3 });
      t += 0.62 * 0.88 ** i;
    }
    for (const f of [73.4, 110, 146.8]) bow(d, 1, f, { dur: 4, gain: 0.25, up: 2.4, down: 1.2 });
    return 5.2;
  }, { takes: 1, rank: 8, reach: 120 }),
  'loom.stop': card(-18, (d) => {
    let t = 0;
    for (let i = 0; i < 6; i++) {
      thud(d, t, 96, 0.22, 0.9 - i * 0.1);
      clack(d, t + 0.02, 310, 0.7 - i * 0.08, 0.14);
      t += 0.24 * 1.4 ** i;
    }
    creak(d, t - 0.6, { dur: 1, rate: [14, 4], f: [180, 320, 560], gain: 0.5 });
    return t + 0.5;
  }, { takes: 1, rank: 7, reach: 120 }),
  'loom.run': loop(-25, (d) => {
    for (let i = 0; i < 6; i++) {
      const t = i * 0.5;
      thud(d, t, 100, 0.16, 0.8);
      clack(d, t + 0.02, 330 + (i % 3) * 30, 0.6, 0.12);
      ring(d, t + 0.25, 'pan', 440, { dur: 0.16, gain: 0.25 });
      grains(d, t + 0.3, { dur: 0.15, rate: [60, 60], f: [1500, 1500], q: 4, gain: [0.12, 0.12], len: 0.01 });
    }
    fold(d, 3);
    return 3;
  }, { reach: 70 }),

  /* moments the story asks for */
  'moment.hat': card(-20, (d) => (cloth(d, 0, 0.5, 0.35, 900), ring(d, 0.5, 'blade', 1046, { dur: 1.2, gain: 0.35, click: 0.3 }), ring(d, 0.72, 'blade', 932, { dur: 1.6, gain: 0.3, click: 0.3 }), 2.2), { takes: 1, loose: 0, rank: 9 }),
  'moment.snip': card(-12, (d) => {
    air(d, 0, { f0: 1600, f1: 6800, q: 1.6, dur: 0.22, gain: 0.6, up: 0.16, down: 0.03 });
    ring(d, 0.21, 'blade', 1244, { dur: 2.4, gain: 0.8 });
    tone(d, 0.21, { f0: 420, f1: 80, dur: 0.12, gain: 0.5 });
    return 2.5;
  }, { takes: 1, loose: 0, rank: 9, bus: 'bell' }),
  /** A Hand gives up a stay: a knot, eleven generations tight, and then a very long breath out. */
  'moment.stay': card(-15, (d) => {
    creak(d, 0, { dur: 1.3, rate: [10, 60], f: [300, 540, 940], gain: 0.7, up: 0.8, down: 0.1 });
    pluck(d, 1.3, 73.4, { gain: 0.9, dur: 4, dark: 0.3, decay: 8, bend: 1.12 });
    ring(d, 1.3, 'pan', 73.4, { dur: 4, gain: 0.5, dull: 0.2 });
    for (const f of [146.83, 220, 329.63]) choir(d, 1.5, f, { dur: 4, gain: 0.25, vowel: 'ah', to: 'oo', up: 0.8, down: 2.8, air: 0.6 });
    return 5.8;
  }, { takes: 1, loose: 0, rank: 9 }),
  /** The loom takes one step, and everything there is moves along by a row. */
  'moment.row': card(-10, (d) => {
    creak(d, 0, { dur: 2.4, rate: [3, 22], f: [120, 210, 380], gain: 1, up: 1.6, down: 0.2 });
    tone(d, 2.4, { f0: 82, f1: 20, dur: 2.6, gain: 1.6 });
    ring(d, 2.4, 'pan', 55, { dur: 5, gain: 1.1 });
    rumble(d, 2.4, { dur: 5, f: 200, gain: 1, up: 0.02 });
    for (let i = 0; i < 20; i++) strike(d, 2.6 + i * 0.19 + between(d, 0, 0.1), between(d, 180, 700), 1.6, 0.12);
    return 8;
  }, { takes: 1, loose: 0, rank: 9 }),
  'moment.truth': card(-19, (d) => {
    for (const [i, k] of [7, 5, 0, 2, 7].entries()) pluck(d, [0, 0.9, 1.4, 2.8, 3.3][i], 146.83 * 2 ** (k / 12), { gain: 0.5, dur: 3, dark: 0.8, at: 0.45, decay: 6 });
    choir(d, 3.2, 220, { dur: 3.4, gain: 0.2, vowel: 'mm', to: 'oo', up: 1.2, down: 1.9 });
    return 6.8;
  }, { takes: 1, loose: 0, rank: 9 }),
  'moment.kettle': card(-23, (d) => (wash1(d, 2.6), pipe(d, 1.2, 880, { dur: 1.6, gain: 0.35, breath: 0.6, up: 1, down: 0.3, sag: 1.3, sway: [7, 0.02] }), clack(d, 2.7, 600, 0.4, 0.1), 2.9), { takes: 1, rank: 7 }),
  /** Tea, from a height. */
  'moment.tea': card(-25, (d) => {
    grains(d, 0.1, { dur: 2.4, rate: [46, 52], f: [620, 1500], spread: 0.25, gain: [0.35, 0.3], len: 0.05, loose: 0.8, sort: 'bubble' });
    air(d, 0, { f0: 1500, f1: 2400, q: 0.9, dur: 2.5, gain: 0.14, up: 0.2, down: 0.2 });
    ring(d, 2.75, 'hand', 1760, { dur: 0.6, gain: 0.3 });
    return 3.3;
  }, { takes: 1, rank: 7 }),
  /** The first wind there has ever been: washing fills, one thing at a time, along a line. */
  'moment.wind': card(-20, (d) => {
    air(d, 0, { f0: 240, f1: 620, q: 0.5, dur: 7, gain: 0.7, up: 3, down: 3 });
    air(d, 1, { f0: 1100, f1: 1900, q: 0.8, dur: 5.5, gain: 0.2, up: 2.4, down: 2.6 });
    for (let i = 0; i < 9; i++) (air(d, 1.6 + i * 0.42, { f0: 420, f1: 260, q: 0.6, dur: 0.24, gain: 0.7 - i * 0.03, up: 0.03, down: 0.2 }), cloth(d, 1.75 + i * 0.42, 0.4, 0.25, 800));
    for (let i = 0; i < 5; i++) ring(d, 3 + i * 0.5, 'hand', 880 * [1, 1.5, 1.125, 2, 1.333][i], { dur: 1.6, gain: 0.08 });
    return 7.2;
  }, { takes: 1, loose: 0, rank: 9 }),
};
const wash1 = (d: Tape, dur: number) => (air(d, 0, { f0: 500, f1: 1300, q: 0.7, dur, gain: 0.5, up: dur * 0.7, down: 0.4 }), grains(d, 0, { dur, rate: [10, 46], f: [260, 420], gain: [0.15, 0.3], len: 0.06, sort: 'bubble' }));
worldBank.toll = worldBank['bell.toll-near'];
worldBank.lift = worldBank['lift.start'];
worldBank['beadle.call'] = worldBank['bell.beadle'];
