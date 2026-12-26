/**
 * What the music is played on. Every place has a family of its own, made of what the place is made of. A note is made once, near enough to the
 * pitch wanted, and bent the rest of the way when played, so a region needs about forty short tapes and not four hundred.
 */
import { air, bow, choir, creak, drone, fold, grains, held, pipe, pluck, ring, rumble, strike, tone, wash, type Tape } from './dsp.ts';
import { clack, thud } from './bank/shapes.ts';

export interface Instrument {
  /** Makes the note at `f`, returns how long it is. Held ones return the length of their loop. */
  make: (d: Tape, f: number) => number;
  /** How loud a note at full strength seems, dB. */
  level: number;
  /** Semitones between the notes that are really made. 0: it has no pitch, make one. */
  every: number;
  takes: number;
  /** Goes on for as long as the note does; the player shapes its beginning and end. */
  held?: boolean;
  /** Samples a second. Dark things need fewer. */
  rate: number;
}
const on = (level: number, make: Instrument['make'], o: Partial<Instrument> = {}): Instrument => ({ make, level, every: 3, takes: 1, rate: 32000, ...o });
const DARK = { rate: 16000 };
/** Steady sound of L seconds and a bit more, made to go round: the bit more is faded over its beginning. */
function round(d: Tape, L: number, over = 0.8) {
  const n = Math.round(L * d.sr),
    m = Math.round(over * d.sr);
  for (let i = 0; i < m; i++) {
    const u = (Math.PI / 2) * (i / m);
    d.x[i] = d.x[i] * Math.sin(u) + d.x[n + i] * Math.cos(u);
  }
  d.x = d.x.slice(0, n);
  return L;
}
const hold = (level: number, make: (d: Tape, f: number, L: number) => void, L = 5, o: Partial<Instrument> = {}) => on(level, (d, f) => (make(d, f, L + 0.8), round(d, L)), { held: true, rate: 24000, ...o });
/** Harmonics with a start of their own each, as a hammer in felt gives. `dark`: how much is left of each next one. */
function hammer(d: Tape, f: number, dur: number, dark: number, felt: number) {
  for (let k = 1; k <= 9; k++) {
    const fk = f * k * Math.sqrt(1 + 0.0004 * k * k);
    if (fk > d.sr * 0.42) break;
    const a = dark ** (k - 1) / k ** 0.4;
    tone(d, 0, { f0: fk, dur: dur / (1 + (k - 1) * 0.45), gain: a * 0.5, attack: 0.004 + felt * 0.014 });
    tone(d, 0, { f0: fk * 1.0013, dur: (dur * 0.8) / (1 + (k - 1) * 0.5), gain: a * 0.28, attack: 0.004 + felt * 0.014 });
  }
  air(d, 0, { f0: 420, f1: 200, q: 0.8, dur: 0.05 + felt * 0.03, gain: 0.16, attack: 0.006 });
}

export const instruments: Record<string, Instrument> = {
  /* thread, everywhere there is a town */
  thread: on(-24, (d, f) => (pluck(d, 0, f, { gain: 0.6, dur: 2, dark: 0.55 }), 2), { takes: 2 }),
  thin: on(-26, (d, f) => (pluck(d, 0, f, { gain: 0.6, dur: 2.4, dark: 0.12, at: 0.07 }), 2.4), { takes: 2 }),
  /** Barely touched halfway along: the octave above, and nothing else. */
  harmonic: on(-28, (d, f) => (pluck(d, 0, f / 2, { gain: 0.6, dur: 3, dark: 0.35, at: 0.5, decay: 6 }), tone(d, 0, { f0: f, dur: 2.6, gain: 0.25, attack: 0.01 }), 3)),
  bell: on(-25, (d, f) => (strike(d, 0, f, 5, 0.7, 0.18), 5)),
  /* Thrums: rope and cord */
  rope: on(-22, (d, f) => (pluck(d, 0, f, { gain: 0.8, dur: 4, dark: 0.8, decay: 7, bend: 1.03 }), creak(d, 0.02, { dur: 0.35, rate: [30, 12], f: [f * 4, f * 6.7, f * 11], gain: 0.12, up: 0.02, down: 0.3 }), 4), { every: 4, takes: 2, rate: 24000 }),
  cord: on(-25, (d, f) => (pluck(d, 0, f, { gain: 0.6, dur: 3.2, dark: 0.62, at: 0.4, decay: 5 }), 3.2), { takes: 2, rate: 24000 }),
  bob: on(-22, (d, f) => (tone(d, 0, { f0: f * 1.02, f1: f, dur: 5.5, gain: 0.8, up: 0.25, down: 5 }), ring(d, 0.05, 'pan', f * 2, { dur: 4, gain: 0.14, dull: 0.4, rise: 0.12 }), 5.5), { every: 4, ...DARK }),
  drip: on(-29, (d, f) => (tone(d, 0, { f0: f, f1: f * 1.5, dur: 0.09, gain: 0.7, attack: 0.004 }), ring(d, 0.03, 'glass', f * 1.5, { dur: 0.6, gain: 0.12, click: 0 }), 0.65), { takes: 2 }),
  /* Drifts: breath and felt */
  lungs: hold(-27, (d, f, L) => (pipe(d, 0, f, { dur: L, gain: 0.6, breath: 0.62, up: 0.01, down: 0.01, over: [0.1, 0.03] }), pipe(d, 0, f * 1.004, { dur: L, gain: 0.4, breath: 0.4, up: 0.01, down: 0.01 })), 6, { every: 4 }),
  felt: on(-26, (d, f) => (hammer(d, f, 4.5, 0.32, 1), 4.6), { rate: 24000 }),
  /* Creel: knocks, and string while it is being spun */
  block: on(-24, (d, f) => (ring(d, 0, 'bar', f, { dur: 0.5, gain: 0.8, click: 0.7 }), ring(d, 0, 'plank', f * 0.5, { dur: 0.16, gain: 0.3 }), 0.5), { takes: 3 }),
  box: on(-22, (d, f) => (thud(d, 0, f, 0.22, 0.8), clack(d, 0.004, f * 2.6, 0.6, 0.14), 0.3), { every: 5, takes: 2 }),
  spun: hold(-28, (d, f, L) => {
    bow(d, 0, f, { dur: L, gain: 0.7, up: 0.01, down: 0.01, bright: 5, shake: 6.4, sway: 5, grain: 0.3 });
    bow(d, 0, f * 1.5, { dur: L, gain: 0.28, up: 0.01, down: 0.01, bright: 4, shake: 5.2, sway: 5, grain: 0.2 });
  }, 5),
  /* Dye: valves, and what the vats say */
  valve: on(-23, (d, f) => (pipe(d, 0, f, { dur: 3.4, gain: 0.8, breath: 0.42, up: 0.5, down: 1.9, sag: 0.985, over: [0.35, 0.12, 0.08], chiff: 0.5 }), air(d, 0, { f0: 1800, f1: 700, q: 0.5, dur: 2.6, gain: 0.12, up: 0.15, down: 2 }), 3.4), { takes: 2, rate: 24000 }),
  bubble: on(-30, (d, f) => (tone(d, 0, { f0: f * 0.72, f1: f * 1.15, dur: 0.12, gain: 0.8, attack: 0.02 }), tone(d, 0.13, { f0: f * 1.3, f1: f * 1.9, dur: 0.05, gain: 0.2, attack: 0.005 }), 0.2), { takes: 2, rate: 24000 }),
  kettle: on(-24, (d, f) => (ring(d, 0, 'pan', f, { dur: 1.6, gain: 0.7, dull: 0.25 }), 1.6), { every: 4, rate: 24000 }),
  hiss: on(-27, (d) => (air(d, 0, { f0: 3200, f1: 1900, q: 0.8, dur: 0.16, gain: 0.8, up: 0.015, down: 0.12 }), 0.18), { every: 0, takes: 3 }),
  /* Moth: things that glint, and wings */
  button: on(-27, (d, f) => (ring(d, 0, 'glass', f, { dur: 2.2, gain: 0.5, click: 0.15 }), tone(d, 0, { f0: f, dur: 1.6, gain: 0.25, attack: 0.006 }), 2.3), { takes: 2 }),
  wing: hold(-28, (d, f, L) => (pipe(d, 0, f, { dur: L, gain: 0.8, breath: 0.35, up: 0.01, down: 0.01, over: [0.35, 0.3, 0.14, 0.1] }), shake(d, L, 11, 0.55)), 4, { every: 4 }),
  lantern: hold(-30, (d, f, L) => {
    for (const [k, a] of [[1, 1], [2.01, 0.35], [3, 0.5], [5.02, 0.18]] as const) tone(d, 0, { f0: f * k, dur: L, gain: 0.3 * a, up: 0.01, down: 0.01 });
    shake(d, L, 2.6, 0.5);
  }, 5, { every: 4 }),
  shoe: on(-26, (d, f) => (thud(d, 0, f, 0.08, 0.8), air(d, 0.002, { f0: 1500, f1: 700, q: 1, dur: 0.03, gain: 0.4 }), 0.12), { every: 5, takes: 3 }),
  /* Harness: one string, bells in white gloves, people */
  string: hold(-25, (d, f, L) => bow(d, 0, f, { dur: L, gain: 0.8, up: 0.01, down: 0.01, bright: 4.5, sway: 6, grain: 0.07 }), 7),
  glove: on(-24, (d, f) => (ring(d, 0, 'hand', f, { dur: 3.4, gain: 0.7, dull: 0.12, click: 0.3 }), 3.5)),
  hymn: hold(-24, (d, f, L) => choir(d, 0, f, { dur: L, gain: 0.8, vowel: 'oo', to: 'oo', up: 0.01, down: 0.01, many: 6, air: 0.18 }), 6),
  open: hold(-23, (d, f, L) => choir(d, 0, f, { dur: L, gain: 0.8, vowel: 'ah', to: 'ah', up: 0.01, down: 0.01, many: 6, air: 0.22 }), 6),
  /* Treadles: under water, by lamplight */
  bowl: on(-26, (d, f) => (ring(d, 0, 'glass', f, { dur: 6, gain: 0.5, rise: 0.9, loose: 0.001 }), tone(d, 0, { f0: f, dur: 5.6, gain: 0.35, up: 1.2, down: 4 }), 6), { rate: 24000 }),
  hull: on(-24, (d, f) => (bow(d, 0, f, { dur: 7, gain: 0.8, up: 2.2, down: 3.6, bright: 5, from: 1.09, to: 0.92, grain: 0.03, sway: 14 }), tone(d, 0, { f0: f, dur: 7, gain: 0.35, up: 2.2, down: 3.6 }), 7), { every: 4, ...DARK }),
  gulp: on(-22, (d, f) => (tone(d, 0, { f0: f * 1.5, f1: f, dur: 0.5, gain: 1, attack: 0.02, type: 'triangle' }), grains(d, 0.04, { dur: 0.2, rate: [30, 12], f: [f * 3, f * 6], gain: [0.3, 0.1], len: 0.05, sort: 'bubble' }), 0.55), { every: 4, takes: 2, rate: 24000 }),
  thump: on(-20, (d) => (tone(d, 0, { f0: 78, f1: 32, dur: 1.6, gain: 1 }), rumble(d, 0.02, { dur: 2.4, f: 150, gain: 0.35 }), 2.6), { every: 0, ...DARK }),
  /* Cards: a music box, a reed organ and the reader itself */
  tine: on(-26, (d, f) => (ring(d, 0, 'tine', f, { dur: 1.9, gain: 0.7, click: 0.5 }), 1.9)),
  organ: hold(-28, (d, f, L) => {
    for (const k of [1, 1.0045]) for (let h = 1; h <= 9; h++) if (f * k * h < d.sr * 0.42) tone(d, 0, { f0: f * k * h, dur: L, gain: 0.34 / h ** (h % 2 ? 0.9 : 1.5), up: 0.01, down: 0.01 });
    air(d, 0, { f0: 900, q: 0.4, dur: L, gain: 0.02, up: 0.01, down: 0.01 });
  }, 5, { every: 4 }),
  card: on(-25, (d) => (air(d, 0, { f0: 2700, f1: 1300, q: 1, dur: 0.05, gain: 0.7 }), clack(d, 0.05, 460, 0.6, 0.06), air(d, 0.055, { f0: 700, f1: 300, q: 0.7, dur: 0.12, gain: 0.35 }), 0.25), { every: 0, takes: 4 }),
  press: on(-22, (d) => (thud(d, 0, 98, 0.24, 1), clack(d, 0.006, 520, 0.7, 0.06), 0.3), { every: 0, takes: 2 }),
  /* Crown: wind in wires, slates, weather */
  wire: hold(-27, (d, f, L) => (tone(d, 0, { f0: f, dur: L, gain: 0.5, up: 0.01, down: 0.01 }), tone(d, 0, { f0: f * 1.0021, dur: L, gain: 0.35, up: 0.01, down: 0.01 }), tone(d, 0, { f0: f * 2, dur: L, gain: 0.1, up: 0.01, down: 0.01 }), pipe(d, 0, f, { dur: L, gain: 0.22, breath: 0.9, up: 0.01, down: 0.01 }), shake(d, L, 0.6, 0.3)), 5),
  slate: on(-24, (d, f) => (ring(d, 0, 'stone', f, { dur: 1.1, gain: 0.8, loose: 0.004 }), 1.1), { takes: 3 }),
  thunder: on(-21, (d) => (rumble(d, 0, { dur: 5, f: 170, gain: 1, up: 0.5, down: 3.8, lumps: 6 }), 5.2), { every: 0, takes: 2, ...DARK }),
  /* Roll: a parlour */
  piano: on(-24, (d, f) => (hammer(d, f, 4, 0.52, 0.35), 4.1), { rate: 24000 }),
  gilt: on(-27, (d, f) => (ring(d, 0, 'tine', f, { dur: 2.4, gain: 0.5, click: 0.2, dull: 0.05 }), ring(d, 0, 'hand', f, { dur: 2, gain: 0.25, click: 0 }), 2.4)),
  cello: hold(-25, (d, f, L) => bow(d, 0, f, { dur: L, gain: 0.8, up: 0.01, down: 0.01, bright: 5, sway: 16, grain: 0.09, body: [230, 420] }), 5),
  /* drums and machinery, for being hunted and for bosses */
  drum: on(-21, (d, m) => {
    // Under 70 Hz it would only move the cone.
    let f = m;
    while (f < 72) f *= 2;
    tone(d, 0, { f0: f, f1: f * 0.55, dur: 0.3, gain: 1, attack: 0.004 });
    air(d, 0, { f0: f * 5, f1: f * 2, q: 0.7, dur: 0.05, gain: 0.45 });
    return 0.32;
  }, { every: 5, takes: 2, rate: 24000 }),
  tap: on(-24, (d, f) => (tone(d, 0, { f0: f, f1: f * 0.7, dur: 0.1, gain: 0.8 }), air(d, 0, { f0: 1900, f1: 900, q: 1, dur: 0.04, gain: 0.5 }), 0.12), { every: 5, takes: 3 }),
  sub: on(-19, (d, f) => (tone(d, 0, { f0: f * 1.35, f1: f, dur: 1.1, gain: 1.2, attack: 0.008 }), tone(d, 0, { f0: f * 2, dur: 0.5, gain: 0.2, attack: 0.01 }), 1.15), { every: 4, ...DARK }),
  strain: on(-23, (d, f) => (creak(d, 0, { dur: 1.1, rate: [14, 48], f: [f, f * 1.8, f * 3.1], gain: 1, up: 0.8, down: 0.12 }), 1.15), { every: 6, takes: 2, rate: 24000 }),
  chop: on(-22, (d, f) => (bow(d, 0, f, { dur: 0.24, gain: 1, up: 0.012, down: 0.17, bright: 9, grain: 0.4, sway: 0 }), 0.25), { takes: 2 }),
  brass: on(-20, (d, f) => (bow(d, 0, f, { dur: 2.2, gain: 0.8, up: 0.12, down: 1.2, bright: 7, grain: 0.02, sway: 4 }), bow(d, 0, f / 2, { dur: 2.2, gain: 0.5, up: 0.1, down: 1.2, bright: 9, sway: 3, grain: 0.02 }), 2.2), { rate: 24000 }),
  anvil: on(-20, (d, f) => (ring(d, 0, 'pan', f, { dur: 0.9, gain: 0.8 }), ring(d, 0, 'blade', f * 2.7, { dur: 0.4, gain: 0.35 }), 0.9), { every: 5, takes: 2 }),
  shearing: on(-20, (d, f) => (air(d, 0, { f0: 1800, f1: 6400, q: 1.8, dur: 0.2, gain: 0.6, up: 0.15, down: 0.03 }), ring(d, 0.19, 'blade', f, { dur: 1.1, gain: 0.6 }), 1.3), { every: 5, takes: 2 }),
  watch: on(-31, (d, f) => (ring(d, 0, 'blade', f, { dur: 0.035, gain: 0.7, click: 0.8 }), 0.05), { every: 6, takes: 2 }),
  stamp: on(-20, (d) => (tone(d, 0, { f0: 66, f1: 27, dur: 0.9, gain: 1.2 }), thud(d, 0, 120, 0.18, 0.7), rumble(d, 0.03, { dur: 1.6, f: 220, gain: 0.5 }), 1.8), { every: 0, takes: 2, rate: 24000 }),
  bang: on(-21, (d) => (air(d, 0, { f0: 2600, f1: 240, q: 0.4, dur: 0.5, gain: 1 }), rumble(d, 0.04, { dur: 2.2, f: 260, gain: 0.9, up: 0.03 }), 2.4), { every: 0, takes: 2 }),
};
/** Louder and softer, `hz` times a second, as near as fits the loop. */
function shake(d: Tape, L: number, hz: number, depth: number) {
  const body = L - 0.8,
    w = (Math.PI * 2 * Math.round(hz * body)) / (body * d.sr);
  for (let i = 0; i < L * d.sr && i < d.x.length; i++) d.x[i] *= 1 - depth * (0.5 - 0.5 * Math.cos(w * i));
}

/* What the beds are made of: loops with no beginning. The key is `bed.<name>`. */
export interface BedCard {
  make: (d: Tape) => number;
  level: number;
  rate: number;
}
const bed = (level: number, L: number, make: (d: Tape, L: number) => void, rate = 16000): BedCard => ({ level, rate, make: (d) => (make(d, L), fold(d, L), L) });
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export const beds: Record<string, BedCard> = {
  /** Long ropes, all still moving a little. */
  'bed.thrums': bed(-33, 14, (d, L) => {
    held(d, L, hz(26), 0.5, 5, 1, 0.8);
    held(d, L, hz(33), 0.3, 4, 1.1, 0.9);
    held(d, L, hz(38), 0.16, 3, 1.2, 0.9);
    wash(d, L, { f: 170, q: 0.6, gain: 0.7, wander: 0.7, turns: [2, 5], gust: 0.8 });
    for (const t of [3.1, 9.4]) creak(d, t, { dur: 1.7, rate: [5, 9], f: [150, 270, 460], gain: 0.14, loose: 0.6 });
  }),
  /** The wind the Combing House makes, from one side. */
  'bed.drifts': bed(-33, 16, (d, L) => {
    wash(d, L, { f: 300, q: 0.5, gain: 1, wander: 0.8, turns: [2, 3], gust: 0.85 });
    wash(d, L, { f: 900, q: 1.3, gain: 0.25, wander: 0.6, turns: [3, 5], gust: 0.95 });
    drone(d, L, hz(43), 0.05, [2, 0.9]);
    drone(d, L, hz(50), 0.03, [3, 0.9]);
  }),
  /** And after the Carder: hardly any. */
  'bed.still': bed(-39, 12, (d, L) => {
    wash(d, L, { f: 420, q: 0.4, gain: 0.8, wander: 0.4, gust: 0.5 });
    drone(d, L, hz(43), 0.05, [2, 0.8]);
    drone(d, L, hz(47), 0.02, [3, 0.9]);
  }),
  /** Every wheel in the hall, a long way off. */
  'bed.creel': bed(-34, 12, (d, L) => {
    for (const [f, n] of [[48, 7], [55, 11], [60, 5], [64, 13]] as const) for (let h = 1; h < 4; h++) drone(d, L, hz(f) * h, 0.12 / h, [n, 0.85]);
    grains(d, 0, { dur: L, rate: [9, 9], f: [520, 520], spread: 0.5, q: 6, gain: [0.22, 0.22], len: 0.02, loose: 0.5 });
    wash(d, L, { f: 700, q: 0.5, gain: 0.16, wander: 0.3 });
  }, 24000),
  /** Pipes with something in them, and the vats turning over. */
  'bed.dye': bed(-32, 12, (d, L) => {
    wash(d, L, { f: 220, q: 1.4, gain: 0.8, wander: 0.4, turns: [3, 4], gust: 0.6 });
    wash(d, L, { f: 2400, q: 0.6, gain: 0.06, wander: 0.3, gust: 0.8 });
    held(d, L, hz(31), 0.3, 6, 1, 0.7, true);
    grains(d, 0, { dur: L, rate: [5, 5], f: [210, 240], spread: 0.7, gain: [0.26, 0.26], len: 0.1, loose: 1, sort: 'bubble' });
  }),
  /** Moss drinks everything. What is left is your own ears and something with wings. */
  'bed.moth': bed(-37, 14, (d, L) => {
    drone(d, L, hz(36), 0.3, [2, 0.7]);
    drone(d, L, hz(43), 0.14, [3, 0.9]);
    drone(d, L, hz(46), 0.05, [5, 0.95]);
    wash(d, L, { f: 340, q: 1.8, gain: 0.35, wander: 0.9, turns: [5, 7], gust: 0.95 });
  }),
  /** Heddles, ten thousand, each moving by the width of a hair. */
  'bed.harness': bed(-37, 14, (d, L) => {
    for (const [i, m] of [79, 86, 91, 98].entries()) drone(d, L, hz(m), 0.03, [2 + i, 0.95]);
    grains(d, 0, { dur: L, rate: [16, 16], f: [5200, 5200], spread: 0.5, q: 14, gain: [0.05, 0.05], len: 0.05, loose: 1 });
    wash(d, L, { f: 1300, q: 0.6, gain: 0.12, wander: 0.5, gust: 0.8 });
    drone(d, L, hz(43), 0.05, [1, 0.7]);
  }, 24000),
  /** A great deal of water, standing still. */
  'bed.treadles': bed(-32, 14, (d, L) => {
    wash(d, L, { f: 110, q: 0.7, gain: 1.4, wander: 0.5, turns: [2, 3], gust: 0.7 });
    held(d, L, hz(26), 0.42, 3, 1.4, 0.8);
    grains(d, 0, { dur: L, rate: [1.6, 1.6], f: [380, 420], spread: 0.6, gain: [0.2, 0.2], len: 0.12, loose: 1, sort: 'bubble' });
  }),
  /** Paper dust, and the Reader's fan. */
  'bed.cards': bed(-33, 9, (d, L) => {
    wash(d, L, { f: 520, q: 0.5, gain: 0.4, wander: 0.15 });
    drone(d, L, hz(45), 0.16, [9, 0.35]);
    drone(d, L, hz(45) * 2.003, 0.07, [9, 0.4]);
    drone(d, L, hz(52), 0.04, [3, 0.8]);
    grains(d, 0, { dur: L, rate: [6, 6], f: [3400, 3400], spread: 0.5, q: 2, gain: [0.07, 0.07], len: 0.012, loose: 1 });
  }, 24000),
  /** Open sky, and slates to whistle over. */
  'bed.crown': bed(-32, 16, (d, L) => {
    wash(d, L, { f: 480, q: 0.45, gain: 0.9, wander: 1, turns: [2, 5], gust: 0.85 });
    wash(d, L, { f: 1500, q: 5, gain: 0.28, wander: 0.45, turns: [3, 4], gust: 0.95 });
    wash(d, L, { f: 120, q: 0.6, gain: 0.8, wander: 0.4, turns: [1, 3], gust: 0.8 });
  }),
  /** Folds of cloth, and one clock in another room. */
  'bed.roll': bed(-42, 12, (d, L) => {
    wash(d, L, { f: 300, q: 0.5, gain: 0.5, wander: 0.3, gust: 0.5 });
    drone(d, L, hz(45), 0.07, [2, 0.8]);
    drone(d, L, hz(52), 0.03, [3, 0.9]);
    for (let t = 0; t < L; t += 1) ring(d, t + 0.1, 'bar', t % 2 ? 610 : 720, { dur: 0.05, gain: 0.05, click: 0.5 });
  }, 24000),
  /** Inside the thing that hits: every reed ringing from the last one. */
  'bed.reed': bed(-33, 11, (d, L) => {
    for (const [i, m] of [38, 50, 57, 62, 69, 74, 81].entries()) drone(d, L, hz(m), 0.14 / (1 + i * 0.5), [1 + (i % 4), 0.7], [2, 0.002]);
    wash(d, L, { f: 90, q: 0.8, gain: 1.1, wander: 0.4, gust: 0.6 });
    wash(d, L, { f: 2100, q: 3, gain: 0.16, wander: 0.4, gust: 0.9 });
    for (const m of [86, 93, 98]) drone(d, L, hz(m), 0.022, [3, 0.9], [2, 0.002]);
  }, 24000),
  /** Home: a harmonium somebody left their elbow on. */
  'bed.selvage': bed(-35, 12, (d, L) => {
    held(d, L, hz(33), 0.35, 7, 1.15, 0.6);
    held(d, L, hz(40), 0.2, 5, 1.2, 0.7);
    held(d, L, hz(45), 0.13, 5, 1.3, 0.8);
    wash(d, L, { f: 420, q: 0.5, gain: 0.14, wander: 0.5, gust: 0.7 });
  }),
  'bed.sampler': bed(-35, 14, (d, L) => {
    held(d, L, hz(35), 0.35, 6, 1.2, 0.6);
    held(d, L, hz(42), 0.2, 5, 1.2, 0.8);
    wash(d, L, { f: 420, q: 0.6, gain: 0.5, wander: 0.8, gust: 0.8 });
  }),
  /** Live thread: warm, and never quite still. It comes back into the world a place at a time. */
  'bed.live': bed(-37, 10, (d, L) => {
    for (const [i, m] of [69, 76, 81, 88].entries()) for (let k = 0; k < 2; k++) drone(d, L, hz(m) * (1 + k * 0.0011), 0.05 / (1 + i * 0.6), [3 + i * 2 + k, 0.95]);
    grains(d, 0, { dur: L, rate: [5, 5], f: [3300, 4400], spread: 0.6, q: 20, gain: [0.05, 0.05], len: 0.12, loose: 1 });
  }, 24000),
  /** People under everything, humming at their work. */
  'bed.hum': bed(-35, 12, (d, L) => {
    for (const [m, n] of [[45, 2], [52, 3], [57, 5], [61, 4]] as const) for (let h = 1; h < 5; h++) drone(d, L, hz(m) * h, 0.12 / h ** 1.7, [n, 0.7], [n + 9, 0.003]);
  }),
  /* for bosses */
  'bed.dread': bed(-31, 10, (d, L) => {
    held(d, L, hz(26), 0.5, 6, 0.9, 0.7);
    held(d, L, hz(27), 0.2, 4, 1, 0.9);
    wash(d, L, { f: 130, q: 1, gain: 0.9, wander: 0.6, gust: 0.8 });
  }),
  'bed.storm': bed(-26, 12, (d, L) => {
    wash(d, L, { f: 420, q: 0.5, gain: 1.2, wander: 1.1, turns: [3, 5], gust: 0.7 });
    wash(d, L, { f: 2600, q: 0.7, gain: 0.35, wander: 0.4, turns: [4, 7], gust: 0.6 });
    wash(d, L, { f: 90, q: 0.7, gain: 1.2, wander: 0.5, gust: 0.7 });
  }),
};

/** The pitch really made for a note, and how far that must be bent. */
export function nearest(inst: Instrument, midi: number): { at: number; rate: number } {
  if (!inst.every) return { at: 60, rate: 2 ** ((midi - 60) / 12) };
  const at = Math.round(midi / inst.every) * inst.every;
  return { at, rate: 2 ** ((midi - at) / 12) };
}
export { hz };
