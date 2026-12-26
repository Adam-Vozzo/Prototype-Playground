/** The great opponents who are made of wood, iron and wet: the Straw Man, the Carder, Dowager Shears, Master Murrey. What the words are: foes.ts. */
import { air, creak, grains, ring, rumble, sieve, tone, type Tape } from '../dsp.ts';
import { act, card, type Shelf } from './kit.ts';
import { clack, cloth, thud } from './shapes.ts';
import { foe, low, slide, strain } from './throats.ts';
import type { Throat } from './warn.ts';

const soft = { rank: 7, takes: 3 },
  once = { rank: 8, takes: 1, loose: 0 };

/* ---------- the Straw Man: a post, a plank, and nobody ---------- */

const post: Throat = {
  slide(d, t, dur, k, g) {
    strain(d, t, dur, (u) => 330 * k(u), g, (u) => 58 * k(u), 14);
    slide(d, t, dur, (u) => 165 * k(u), (u) => 0.45 * g(u), [[1, 0.7], [3, 0.4], [5, 0.2]]);
  },
  knock: (d, t, k, g, gap) => (clack(d, t, 370 * k, 1.5 * g, Math.min(0.16, gap + 0.04)), clack(d, t + 0.004, 610 * k, 0.7 * g, 0.07), thud(d, t, 170 * k, 0.08, 0.6 * g)),
  tock: (d, t, k, g) => clack(d, t, 760 * k, 2.3 * g, 0.14),
};
const straw = foe('straw', post, {
  chop: { way: 'beat', long: 0.75, beat: 0.265 },
  spin: { way: 'away', long: 0.8, k: 1.2, comes: 'past' },
  stamp: { way: 'jump', long: 0.8 },
  hop: { way: 'away', long: 0.8, comes: 'above' },
}, {
  wake: card(-18, (d, long) => (creak(d, 0, { dur: long * 0.8, rate: [9, 40], f: [330, 560, 900], gain: 0.8, up: long * 0.4, down: 0.1 }), clack(d, long * 0.86, 370, 1.2, long * 0.12), long), { ...once, long: 1.5 }),
  hurt: card(-19, (d) => (cloth(d, 0, 0.14, 1, 500), thud(d, 0, 190, 0.1, 0.8), 0.16), soft),
  armour: card(-19, (d) => (clack(d, 0, 820, 1.4, 0.16), clack(d, 0, 1230, 0.6, 0.1), 0.2), soft),
  down: card(-17, (d) => (clack(d, 0, 260, 1.4, 0.24), clack(d, 0.12, 340, 0.9, 0.16), clack(d, 0.21, 300, 0.5, 0.14), thud(d, 0, 120, 0.25, 0.9), 0.5), { rank: 8 }),
  turn: card(-17, (d) => (creak(d, 0, { dur: 0.7, rate: [50, 12], f: [300, 520, 840], gain: 0.8, up: 0.05, down: 0.2 }), clack(d, 0.74, 330, 1.3, 0.2), 1), once),
  end: card(-24, (d) => (creak(d, 0, { dur: 1.1, rate: [20, 4], f: [260, 430, 700], gain: 0.7, up: 0.1, down: 0.5 }), cloth(d, 0.7, 0.9, 0.5, 420), 1.7), once),
  settle: card(-25, (d) => (clack(d, 0, 330, 0.7, 0.16), cloth(d, 0.2, 0.6, 0.5, 420), 0.9), { ...once, rank: 6 }),
});

/* ---------- the Carder: gears, rollers and teeth. It doesn't mean anything by it ---------- */

const teeth = [[1, 0.6], [2, 0.5], [3, 0.55], [4, 0.35], [6, 0.3], [9, 0.16]] as const;
const engine: Throat = {
  slide(d, t, dur, k, g) {
    // The note is how fast the teeth go by.
    slide(d, t, dur, (u) => 131 * k(u), g, teeth);
    strain(d, t, dur, (u) => 1250 * k(u) ** 0.5, (u) => 0.35 * g(u), (u) => 131 * k(u), 5);
  },
  knock(d, t, k, g, gap) {
    ring(d, t, 'pan', 294 * k, { dur: Math.min(0.32, gap + 0.05), gain: 1.3 * g, dull: 0.08 });
    clack(d, t, 640 * k, 0.6 * g, 0.06);
    thud(d, t, 150 * k, Math.min(0.2, gap + 0.05), 0.7 * g);
  },
  weight: low,
};
const carder = foe('carder', engine, {
  rake: { way: 'away', long: 1, k: 1.15 },
  card: { way: 'jump', long: 0.95 },
  lap: { way: 'away', long: 1, k: 0.85, comes: 'along' },
  // The air goes in, and one hears it going.
  draw: { way: 'away', long: 1.9, heavy: true, with: (d, dur) => air(d, 0, { f0: 260, f1: 2400, q: 1.1, dur, gain: 0.3, up: dur * 0.9, down: 0.02 }) },
  burst: { way: 'jump', long: 0.9, k: 0.7, far: 3 },
  whirl: { way: 'duck', long: 1 },
  bale: { way: 'away', long: 1.1, k: 0.7, comes: 'above' },
}, {
  /** It is oiled, it is on, it has somebody to do. */
  wake: card(-15, (d, long) => {
    strain(d, 0, long * 0.94, (u) => 700 + 500 * u, (u) => 0.25 + 0.4 * u, (u) => 5 + 110 * u * u, 6);
    slide(d, long * 0.2, long * 0.74, (u) => 40 + 91 * u, (u) => 0.7 * u, teeth);
    for (const u of [0.05, 0.36, 0.58, 0.74, 0.85, 0.93]) ring(d, long * u, 'pan', 220, { dur: long * 0.07 + 0.05, gain: 0.9, dull: 0.1 });
    return long;
  }, { ...once, long: 2.6, reach: 70 }),
  /** Wool, behind the iron. */
  hurt: card(-18, (d) => (thud(d, 0, 150, 0.18, 1), air(d, 0, { f0: 700, f1: 260, q: 0.6, dur: 0.16, gain: 0.9, attack: 0.006 }), sieve(d, 'lowpass', 1000), 0.22), soft),
  armour: card(-18, (d) => (ring(d, 0, 'pan', 523, { dur: 0.6, gain: 1.2, loose: 0.01 }), ring(d, 0, 'blade', 1240, { dur: 0.3, gain: 0.5 }), 0.6), soft),
  /** A pin in the gear: three teeth, a shriek that is only metal, and it stands. */
  jam: card(-14, (d) => {
    for (const [t, g] of [[0, 1], [0.05, 0.8], [0.11, 0.9]]) (ring(d, t, 'pan', 392, { dur: 0.16, gain: 1.2 * g, loose: 0.02 }), clack(d, t, 700, 0.8 * g, 0.06));
    strain(d, 0.12, 0.5, (u) => 1100 - 500 * u, (u) => 0.6 * (1 - u), (u) => 120 - 100 * u, 8);
    ring(d, 0.62, 'pan', 165, { dur: 0.4, gain: 0.9, dull: 0.2 });
    return 1;
  }, { rank: 8, takes: 2 }),
  down: card(-14, (d) => (thud(d, 0, 110, 0.4, 1.3), ring(d, 0, 'pan', 165, { dur: 0.6, gain: 1, dull: 0.1 }), strain(d, 0.05, 0.75, (u) => 900 - 400 * u, (u) => 0.4 * (1 - u), (u) => 70 - 62 * u, 6), 0.95), { rank: 8, reach: 60 }),
  /** Without the arm it runs lighter, and so faster. */
  turn: card(-15, (d) => {
    slide(d, 0, 0.7, (u) => 131 - 70 * u, (u) => 1 - 0.7 * u, teeth);
    slide(d, 0.8, 1, (u) => 61 + 120 * u, (u) => 0.4 + 0.5 * u, teeth);
    for (const t of [0.74, 1.05, 1.28, 1.46, 1.6, 1.72]) ring(d, t, 'pan', 247, { dur: 0.12, gain: 0.8, dull: 0.1 });
    return 1.85;
  }, { ...once, reach: 70 }),
  /** It runs down. The last tooth, the one after the last. */
  end: card(-24, (d) => {
    slide(d, 0, 1.6, (u) => 98 * 0.4 ** u, (u) => 0.5 * (1 - u) ** 1.5, teeth);
    for (const [t, g] of [[0, 0.7], [0.26, 0.6], [0.6, 0.5], [1.05, 0.42], [1.65, 0.34], [2.5, 0.26]]) ring(d, t, 'pan', 220, { dur: 0.22, gain: g, dull: 0.35 });
    return 3;
  }, once),
  settle: card(-25, (d) => ([0, 0.3, 0.75].forEach((t, i) => ring(d, t, 'pan', 220, { dur: 0.25, gain: 0.7 - 0.15 * i, dull: 0.35 })), cloth(d, 0.7, 0.9, 0.5, 380), 1.7), { ...once, rank: 6 }),
}, { reach: 65 });

/* ---------- Dowager Shears: the oldest pair there is, and its edge has gone ---------- */

const old = [[1, 0.8], [1.83, 0.6], [2.71, 0.35]] as const;
const blunt: Throat = {
  press: 1.4,
  slide(d, t, dur, k, g) {
    slide(d, t, dur, (u) => 466 * k(u), (u) => 0.8 * g(u), old);
    // It doesn't cut any more, it scrapes.
    strain(d, t, dur, (u) => 1500 * k(u) ** 0.7, (u) => 0.55 * g(u), (u) => 78 * k(u) ** 0.5, 4);
  },
  knock(d, t, k, g, gap) {
    ring(d, t, 'blade', 620 * k, { dur: Math.min(0.26, gap + 0.05), gain: 1.2 * g, loose: 0.01 });
    air(d, t, { f0: 2600, f1: 1300, q: 1.6, dur: Math.min(0.09, gap), gain: 0.9 * g, attack: 0.004 });
    thud(d, t, 190 * k, 0.09, 0.5 * g);
  },
  weight: low,
};
const dowager = foe('dowager', blunt, {
  snip: { way: 'away', long: 0.85 },
  shear: { way: 'duck', long: 0.95 },
  buffet: { way: 'jump', long: 0.95 },
  stoop: { way: 'away', long: 1.35, k: 0.8, comes: 'above' },
  pass: { way: 'duck', long: 1.1, k: 0.85, far: 3 },
  drop: { way: 'away', long: 1.3, k: 1.2, comes: 'above' },
  gust: { way: 'jump', long: 1.1, k: 0.8 },
  // Whetted on the boards, both sides, quicker and quicker: every knock is a stroke of it.
  cut: { way: 'away', long: 1.5, heavy: true, comes: 'along', with: (d, dur) => grains(d, 0, { dur, rate: [30, 160], f: [3400, 5200], spread: 0.4, q: 3, gain: [0.05, 0.2], len: 0.008, loose: 1 }) },
  snap: { way: 'away', long: 0.62, k: 1.3 },
}, {
  /** She opens, as far as she goes, and it takes her a while. */
  wake: card(-16, (d, long) => {
    creak(d, 0, { dur: long * 0.7, rate: [8, 34], f: [420, 760, 1300], gain: 0.6, up: long * 0.3, down: 0.2 });
    slide(d, long * 0.3, long * 0.6, (u) => 330 + 136 * u, (u) => 0.8 * u * u, old);
    ring(d, long * 0.92, 'blade', 466, { dur: Math.max(0.06, long * 0.08), gain: 1 });
    return long;
  }, { ...once, long: 2.8, reach: 65 }),
  /** Black taffeta. */
  hurt: card(-18, (d) => (cloth(d, 0, 0.16, 1.1, 620), thud(d, 0, 200, 0.14, 0.9), sieve(d, 'lowpass', 1500), 0.2), soft),
  armour: card(-18, (d) => (ring(d, 0, 'blade', 932, { dur: 0.7, gain: 1.1, loose: 0.008 }), clack(d, 0, 700, 0.4, 0.05), 0.65), soft),
  down: card(-14.5, (d) => {
    for (const [t, f, g] of [[0, 392, 1], [0.15, 523, 0.7], [0.3, 440, 0.45]]) ring(d, t, 'blade', f, { dur: 0.5, gain: g, loose: 0.015 });
    (thud(d, 0, 125, 0.32, 1.1), cloth(d, 0.1, 0.6, 0.5, 520));
    return 0.9;
  }, { rank: 8, reach: 60 }),
  turn: card(-15, (d) => (slide(d, 0, 0.6, (u) => 392 + 74 * u, (u) => u, old), ring(d, 0.6, 'blade', 466, { dur: 0.9, gain: 0.9 }), cloth(d, 0.5, 0.35, 1, 420), cloth(d, 0.95, 0.35, 0.8, 420), 1.6), { ...once, reach: 65 }),
  /** She shuts, once, carefully, on nothing; and folds her wings. */
  end: card(-24, (d) => (slide(d, 0, 0.9, (u) => 440 - 90 * u, (u) => 0.5 * Math.sin(Math.PI * u), old), clack(d, 0.95, 420, 0.6, 0.1), ring(d, 0.95, 'blade', 349, { dur: 1.2, gain: 0.6, dull: 0.35 }), cloth(d, 1.5, 0.9, 0.5, 420), 2.7), once),
  settle: card(-25, (d) => (ring(d, 0, 'blade', 349, { dur: 1, gain: 0.6, dull: 0.35 }), cloth(d, 0.4, 0.8, 0.5, 420), 1.5), { ...once, rank: 6 }),
}, { level: -11.5 });

/* ---------- Master Murrey: a paddle, a vat, and somebody up to the waist in it ---------- */

const glug = (d: Tape, t: number, f: number, g: number) => tone(d, t, { f0: f, f1: f * 2, dur: 0.1, gain: g, attack: 0.01 });
const vat: Throat = {
  press: 1.4,
  slide(d, t, dur, k, g) {
    slide(d, t, dur, (u) => 147 * k(u), g, [[1, 0.6], [2, 0.15], [3, 0.6], [4, 0.2], [5, 0.4], [7, 0.2]]);
    // It bubbles at the pitch it is at.
    grains(d, t, { dur, rate: [70, 70], f: [520 * k(0), 520 * k(1)], spread: 0.18, gain: [0.4, 0.4], len: 0.045, loose: 0.7, sort: 'bubble' });
    air(d, t, { f0: 1100 * k(0) ** 0.5, f1: 1100 * k(1) ** 0.5, q: 0.8, dur, gain: 0.3, up: 0.03, down: 0.03 });
  },
  knock(d, t, k, g, gap) {
    clack(d, t, 280 * k, 1.3 * g, Math.min(0.2, gap + 0.04));
    glug(d, t + 0.006, 300 * k, 0.8 * g);
    air(d, t, { f0: 1500, f1: 520, q: 0.7, dur: Math.min(0.1, gap), gain: 0.8 * g });
  },
  weight: (d, t, dur, g) => (low(d, t, dur, g), rumble(d, t, { dur, f: 240, gain: 0.6, up: dur * 0.8, down: 0.03, lumps: 14 })),
};
const murrey = foe('murrey', vat, {
  slap: { way: 'away', long: 1 },
  stir: { way: 'jump', long: 1 },
  ladle: { way: 'away', long: 1.3, k: 1.3, comes: 'above' },
  wring: { way: 'duck', long: 1.05 },
  slop: { way: 'jump', long: 1.1, k: 0.75 },
  // It boils.
  steam: { way: 'away', long: 1.7, heavy: true, with: (d, dur) => air(d, 0, { f0: 900, f1: 5200, q: 0.8, dur, gain: 0.3, up: dur * 0.95, down: 0.02 }) },
  slap2: { way: 'away', long: 0.75, k: 1.2 },
}, {
  /** He gives it a stir. */
  wake: card(-16, (d, long) => {
    for (const u of [0, 0.3, 0.56]) (air(d, long * u, { f0: 420, f1: 1100, q: 0.7, dur: long * 0.28, gain: 0.8, up: long * 0.12, down: long * 0.14 }), clack(d, long * (u + 0.2), 260, 0.7, 0.16));
    grains(d, 0, { dur: long * 0.86, rate: [10, 60], f: [260, 520], spread: 0.3, gain: [0.3, 0.55], len: 0.06, loose: 0.9, sort: 'bubble' });
    (clack(d, long * 0.88, 280, 1.3, long * 0.1), glug(d, long * 0.89, 280, 0.8));
    return long;
  }, { ...once, long: 2.4, reach: 65 }),
  hurt: card(-18, (d) => (thud(d, 0, 170, 0.16, 1), air(d, 0, { f0: 1000, f1: 380, q: 0.6, dur: 0.16, gain: 0.8, attack: 0.006 }), glug(d, 0.05, 220, 0.4), sieve(d, 'lowpass', 1300), 0.22), soft),
  /** Staves and hoops. */
  armour: card(-18, (d) => (clack(d, 0, 590, 1.5, 0.24), ring(d, 0, 'pan', 880, { dur: 0.45, gain: 0.8, loose: 0.01 }), 0.45), soft),
  down: card(-14, (d) => (thud(d, 0, 115, 0.35, 1.1), air(d, 0, { f0: 1500, f1: 380, q: 0.5, dur: 0.6, gain: 1.1 }), clack(d, 0.05, 240, 1, 0.24), grains(d, 0.15, { dur: 0.7, rate: [44, 12], f: [600, 1100], spread: 0.5, gain: [0.3, 0.1], len: 0.045, loose: 1, sort: 'bubble' }), 0.95), { rank: 8, reach: 60 }),
  /** The next colour goes in. */
  turn: card(-15, (d) => {
    for (const [i, t] of [0, 0.22, 0.4, 0.54, 0.66].entries()) glug(d, t, 190 + 45 * i, 0.9);
    (air(d, 0.7, { f0: 500, f1: 2200, q: 0.6, dur: 0.9, gain: 0.8, up: 0.15, down: 0.7 }), slide(d, 0.7, 0.9, (u) => 156 + 52 * u, (u) => 0.7 * Math.sin(Math.PI * u), [[1, 1], [2, 0.3], [3, 0.3]]));
    return 1.7;
  }, { ...once, reach: 65 }),
  /** Off the boil, and he puts the paddle down across it. */
  end: card(-24, (d) => (grains(d, 0, { dur: 1.9, rate: [34, 3], f: [420, 240], spread: 0.3, gain: [0.5, 0.3], len: 0.07, loose: 1, sort: 'bubble' }), clack(d, 2.05, 262, 0.8, 0.26), clack(d, 2.2, 262, 0.35, 0.2), 2.6), once),
  settle: card(-25, (d) => (clack(d, 0, 262, 0.7, 0.24), grains(d, 0.2, { dur: 1, rate: [14, 4], f: [330, 240], spread: 0.3, gain: [0.5, 0.3], len: 0.07, loose: 1, sort: 'bubble' }), 1.4), { ...once, rank: 6 }),
}, { level: -10.5 });

/** With what comes off them and what they go through. */
export const foes2: Shelf = {
  ...straw,
  ...carder,
  ...dowager,
  ...murrey,
  /** An arm as long as a cart, off its bolt, on to the boards. */
  'carder.arm-off': act((d) => {
    (ring(d, 0, 'blade', 700, { dur: 0.25, gain: 1 }), clack(d, 0, 520, 1, 0.1));
    creak(d, 0.03, { dur: 0.3, rate: [60, 20], f: [420, 900, 1600], gain: 0.6, up: 0.02, down: 0.15 });
    for (const [t, g] of [[0.42, 1], [0.66, 0.5], [0.8, 0.28]]) (ring(d, t, 'pan', 196, { dur: 0.7, gain: 1.2 * g, dull: 0.08, loose: 0.01 }), thud(d, t, 105, 0.3, 1.2 * g));
    return 1.4;
  }, { level: -14, rank: 8, takes: 1, reach: 65 }),
  /** Glass, brass and a lot of it: a chandelier, or a lamp somebody has flown into. */
  'crate-smash': act((d) => {
    (thud(d, 0, 115, 0.35, 1.1), clack(d, 0, 240, 1.2, 0.24), clack(d, 0.03, 370, 0.8, 0.16), air(d, 0, { f0: 3200, f1: 700, q: 0.5, dur: 0.22, gain: 1.1, attack: 0.001 }));
    grains(d, 0.03, { dur: 0.8, rate: [90, 10], f: [2600, 3900], spread: 0.5, q: 9, gain: [0.6, 0.15], len: 0.04, loose: 1 });
    for (const [t, f] of [[0.1, 660], [0.19, 930], [0.33, 780]]) ring(d, t, 'pan', f, { dur: 0.3, gain: 0.5, loose: 0.03 });
    return 1.05;
  }, { level: -14, rank: 8, takes: 2, reach: 60 }),
  /** Boards, given way: a hatch. No glass in it. */
  'crate-break': act((d) => {
    (clack(d, 0, 300, 1.4, 0.2), clack(d, 0.025, 440, 1, 0.14), clack(d, 0.07, 350, 0.8, 0.16), thud(d, 0, 140, 0.22, 0.9));
    creak(d, 0, { dur: 0.12, rate: [170, 80], f: [700, 1200, 2100], gain: 0.8, up: 0.004, down: 0.08 });
    grains(d, 0.1, { dur: 0.4, rate: [44, 10], f: [900, 1400], spread: 0.5, q: 5, gain: [0.5, 0.15], len: 0.025, loose: 1 });
    return 0.6;
  }, { level: -16, rank: 6, takes: 2, reach: 50 }),
};
