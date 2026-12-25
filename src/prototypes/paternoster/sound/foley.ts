/**
 * The prop cupboard: every noise in the block, made from tones, hiss and struck things. Each entry draws itself onto a
 * short tape. `v` is the take number, so nothing is ever quite the same twice running.
 * Phones can't play deep bass, so anything heavy also has a body between 150 and 400 Hz.
 */
import { RING, Tape, type NoiseOpts, type ToneOpts } from './dsp';

export const FOLEY_SR = 32000;
export interface Prop {
  /** Seconds. */
  s: number;
  /** Takes to print. */
  n: number;
  /** Loudness in dB; every print peaks at the same height before this. */
  lev: number;
  draw(t: Tape, v: number): void;
}
const T = (t: Tape, at: number, f: number, to: number, glide: number, tau: number, a: number, o: Partial<ToneOpts> = {}) => t.tone(at, { f, to, glide, tau, a, ...o });
const N = (t: Tape, at: number, f: number, q: number, tau: number, a: number, o: Partial<NoiseOpts> = {}) => t.noise(at, { f, q, tau, a, ...o });
/** The part of a blow you feel. */
const body = (t: Tape, f: number, a: number, tau = 0.06, at = 0) => T(t, at, f * 1.9, f, 0.014, tau, a).tone(at, { f: f * 3.1, to: f * 1.9, glide: 0.01, tau: tau * 0.6, a: a * 0.5 });
/** Small things landing at random, thinning out. */
const scatter = (t: Tape, at: number, len: number, n: number, one: (at: number, k: number) => void) => {
  for (let i = 0; i < n; i++) {
    const k = t.r() ** 1.7;
    one(at + k * len, 1 - k * 0.75);
  }
};
/** Clicks that speed up or slow down: ratchets, chains, meters. */
const ticks = (_t: Tape, at: number, len: number, n: number, bend: number, one: (at: number, k: number, i: number) => void) => {
  for (let i = 0; i < n; i++) one(at + len * (i / n) ** bend, i / n, i);
};
/** Roughly. */
const j = (t: Tape, v: number, by = 0.08) => v * (1 + (t.r() * 2 - 1) * by);

export const FOLEY = {
  // ── blows, by what they land on ──
  'hit-metal': { s: 0.45, n: 3, lev: -9, draw(t, v) {
    body(t, 170, 1);
    t.ring(0, j(t, 430 + v * 60), RING.iron, 0.55, 0.9, 0.03);
    N(t, 0, 3200, 0.7, 0.007, 1.1);
    t.drive(1.8);
  } },
  'hit-wood': { s: 0.3, n: 3, lev: -9, draw(t, v) {
    body(t, 185, 1, 0.045);
    t.ring(0, j(t, 340 + v * 45), RING.wood, 0.9, 1.3, 0.04);
    N(t, 0, 1500, 0.8, 0.01, 1);
    N(t, 0.012, 2600, 0.9, 0.02, 0.35, { grit: 2200 });
    t.drive(1.7);
  } },
  'hit-cloth': { s: 0.3, n: 3, lev: -9, draw(t) {
    body(t, 150, 1, 0.05);
    N(t, 0, 520, 0.7, 0.035, 1.2);
    N(t, 0.004, 2100, 0.6, 0.014, 0.4);
    t.drive(1.6);
  } },
  'hit-glass': { s: 0.5, n: 3, lev: -10, draw(t, v) {
    body(t, 190, 0.9, 0.04);
    t.ring(0, j(t, 1500 + v * 220), RING.glass, 0.4, 1.2, 0.05);
    N(t, 0, 5200, 0.7, 0.012, 0.8);
    scatter(t, 0.02, 0.2, 6, (at, k) => t.ring(at, 2200 + t.r() * 3200, RING.glass, 0.13 * k, 0.6, 0.05));
    t.drive(1.4);
  } },
  'hit-meat': { s: 0.3, n: 3, lev: -9, draw(t) {
    body(t, 140, 1.1, 0.06);
    N(t, 0, 380, 0.9, 0.03, 1.4);
    N(t, 0.008, 1300, 1.4, 0.016, 0.5);
    t.drive(1.9);
  } },
  'hit-stone': { s: 0.4, n: 3, lev: -9, draw(t) {
    body(t, 160, 1, 0.045);
    N(t, 0, 1100, 0.6, 0.02, 1.3);
    N(t, 0.01, 2400, 0.8, 0.07, 0.4, { grit: 1500 });
    t.drive(1.9);
  } },
  'hit-paper': { s: 0.35, n: 3, lev: -10, draw(t) {
    body(t, 175, 0.9, 0.04);
    N(t, 0, 1700, 0.6, 0.018, 1.1);
    N(t, 0.01, 3400, 0.7, 0.07, 0.55, { grit: 2600 });
    t.drive(1.4);
  } },
  'hit-rubber': { s: 0.35, n: 3, lev: -9, draw(t, v) {
    body(t, 150, 1, 0.055);
    T(t, 0.004, 330 + v * 30, 190, 0.05, 0.07, 0.6);
    N(t, 0, 800, 1.1, 0.014, 0.9);
    t.drive(1.7);
  } },
  'hit-electric': { s: 0.45, n: 3, lev: -10, draw(t, v) {
    body(t, 175, 0.9, 0.045);
    t.ring(0, 620 + v * 70, RING.sheet, 0.3, 0.5, 0.04);
    T(t, 0.005, 210, 200, 0.1, 0.05, 0.5, { shape: 'sq' });
    N(t, 0.004, 4300, 0.8, 0.07, 0.8, { grit: 1200 });
    t.drive(1.6);
  } },
  // ── the weight put under them ──
  thump: { s: 0.4, n: 3, lev: -8, draw(t, v) {
    T(t, 0, 260 - v * 12, 72, 0.022, 0.085, 1).tone(0, { f: 420, to: 205, glide: 0.016, tau: 0.055, a: 0.75 });
    N(t, 0, 300, 0.8, 0.03, 0.9);
    N(t, 0, 2000, 0.8, 0.003, 0.7);
    t.drive(2.2);
  } },
  crunch: { s: 0.6, n: 2, lev: -7, draw(t, v) {
    T(t, 0, 300, 62, 0.028, 0.12, 1.1).tone(0, { f: 520, to: 190 + v * 14, glide: 0.02, tau: 0.08, a: 0.9 });
    N(t, 0, 420, 0.7, 0.05, 1.1);
    N(t, 0, 2300, 0.6, 0.012, 1);
    N(t, 0.02, 1500, 0.7, 0.09, 0.45, { grit: 1800 });
    t.drive(2.8).room(0.3, 0.09);
  } },
  crit: { s: 0.6, n: 2, lev: -12, draw(t, v) {
    t.ring(0, 1180 + v * 70, RING.bar, 0.8, 0.5, 0.004).ring(0.035, 1770 + v * 105, RING.bar, 0.6, 0.45, 0.004);
    N(t, 0, 5200, 0.8, 0.01, 0.6);
  } },
  clang: { s: 0.7, n: 3, lev: -12, draw(t, v) {
    T(t, 0, 340, 215, 0.02, 0.05, 0.8);
    t.ring(0, 505 + v * 58, RING.sheet, 0.6, 1.5, 0.03).ring(0, 1290 + v * 130, RING.bar, 0.35, 0.4, 0.03);
    N(t, 0, 3900, 0.7, 0.008, 1.2);
    t.drive(2).room(0.2, 0.08);
  } },
  // ── air ──
  swish: { s: 0.28, n: 3, lev: -19, draw(t, v) {
    N(t, 0, 520 + v * 50, 1.1, 0.045, 1, { to: 2500, glide: 0.07, attack: 0.055 });
    N(t, 0, 260, 1, 0.05, 0.6, { to: 420, attack: 0.05 });
  } },
  swoosh: { s: 0.42, n: 2, lev: -16, draw(t, v) {
    N(t, 0, 300 + v * 40, 1.1, 0.07, 1, { to: 1700, glide: 0.12, attack: 0.1 });
    N(t, 0, 190, 1.2, 0.08, 0.9, { to: 330, attack: 0.09 });
  } },
  whiff: { s: 0.24, n: 2, lev: -24, draw(t) {
    N(t, 0, 1500, 0.9, 0.05, 1, { to: 520, glide: 0.06, attack: 0.02 });
  } },
  // ── the hero getting about ──
  'step-walk': { s: 0.16, n: 4, lev: -24, draw(t, v) {
    T(t, 0, 210 + v * 9, 120, 0.012, 0.022, 0.8);
    N(t, 0, 620 + v * 40, 0.8, 0.016, 1);
    N(t, 0.03, 1500, 0.8, 0.014, 0.35, { attack: 0.01 });
  } },
  'step-bounce': { s: 0.3, n: 3, lev: -22, draw(t, v) {
    T(t, 0, 205 + v * 16, 355 + v * 24, 0.05, 0.055, 1, { vib: 0.05, vibHz: 31 });
    t.ring(0, 940 + v * 40, RING.bar, 0.12, 0.3);
    N(t, 0, 700, 0.9, 0.012, 0.8);
  } },
  'step-roll': { s: 0.3, n: 3, lev: -25, draw(t, v) {
    ticks(t, 0, 0.2, 7, 1, (at) => N(t, at + t.r() * 0.01, 900 + v * 90, 1.2, 0.006, 0.7));
    N(t, 0, 240, 1.2, 0.05, 1.4, { attack: 0.03, hold: 0.06 });
  } },
  'step-stilt': { s: 0.2, n: 3, lev: -23, draw(t, v) {
    t.ring(0, 520 + v * 45, RING.wood, 1, 1.6, 0.02);
    T(t, 0, 250, 180, 0.01, 0.03, 0.7);
    N(t, 0, 2600, 0.9, 0.003, 0.7);
  } },
  'step-stomp': { s: 0.42, n: 3, lev: -19, draw(t, v) {
    body(t, 135, 1, 0.055);
    t.ring(0.004, 310 + v * 28, RING.iron, 0.5, 0.8, 0.03);
    N(t, 0.05, 1900, 0.9, 0.03, 0.5, { attack: 0.02 });
    t.drive(1.5);
  } },
  // what's underfoot: a wet stairwell, a grating, snow
  'floor-1': { s: 0.2, n: 3, lev: -32, draw(t) {
    N(t, 0, 2400, 0.8, 0.02, 1, { attack: 0.006 });
    scatter(t, 0.01, 0.12, 5, (at, k) => T(t, at, 900 + t.r() * 900, 1500 + t.r() * 800, 0.01, 0.006, 0.4 * k));
  } },
  'floor-2': { s: 0.3, n: 3, lev: -29, draw(t, v) {
    t.ring(0, 370 + v * 44, RING.sheet, 0.7, 0.4, 0.05);
    N(t, 0, 2600, 0.8, 0.006, 0.8);
  } },
  'floor-3': { s: 0.24, n: 3, lev: -28, draw(t) {
    N(t, 0, 1500, 0.7, 0.04, 1, { grit: 3000, attack: 0.02 });
    N(t, 0.02, 520, 0.9, 0.03, 0.8, { attack: 0.02 });
  } },
  'dodge-roll': { s: 0.5, n: 2, lev: -14, draw(t) {
    N(t, 0, 420, 0.8, 0.06, 1, { to: 900, attack: 0.05 });
    T(t, 0.16, 190, 105, 0.02, 0.04, 0.8);
    N(t, 0.17, 650, 0.8, 0.03, 0.9);
    N(t, 0.02, 2300, 0.8, 0.08, 0.3, { grit: 900 });
  } },
  'dodge-dash': { s: 0.4, n: 2, lev: -16, draw(t) {
    N(t, 0, 380, 1, 0.08, 1, { to: 2300, glide: 0.07, attack: 0.018 });
    T(t, 0, 160, 330, 0.06, 0.06, 0.6);
  } },
  'dodge-hop': { s: 0.5, n: 2, lev: -16, draw(t, v) {
    T(t, 0, 160 + v * 12, 540, 0.09, 0.09, 1, { vib: 0.06, vibHz: 26 });
    t.ring(0, 760, RING.bar, 0.18, 0.5);
    N(t, 0, 500, 0.9, 0.05, 0.6, { to: 1700, attack: 0.03 });
  } },
  'dodge-skate': { s: 0.6, n: 2, lev: -17, draw(t, v) {
    ticks(t, 0, 0.4, 24, 1.15, (at, k) => N(t, at, 1100 + v * 120, 1.4, 0.005, 0.8 * (1 - k * 0.7)));
    N(t, 0, 300, 1.3, 0.12, 1.5, { to: 210, glide: 0.2, attack: 0.02 });
  } },
  'dodge-ram': { s: 0.6, n: 2, lev: -13, draw(t, v) {
    T(t, 0, 74, 128 + v * 6, 0.12, 0.13, 0.9, { shape: 'saw' });
    T(t, 0, 148, 262, 0.12, 0.1, 0.6, { shape: 'sq' });
    N(t, 0, 420, 0.8, 0.12, 1, { attack: 0.03 });
    t.drive(2.2).filt('lp', 2600);
  } },
  land: { s: 0.26, n: 3, lev: -18, draw(t, v) {
    T(t, 0, 230, 105 + v * 6, 0.016, 0.035, 1);
    N(t, 0, 480, 0.8, 0.03, 1);
    N(t, 0.015, 1900, 0.7, 0.03, 0.25);
  } },
  // ── soup ──
  soup: { s: 1.35, n: 1, lev: -12, draw(t) {
    // lid, three swallows, a warm fizz
    t.ring(0, 1650, RING.bar, 0.18, 0.2);
    for (const [i, at] of [0.06, 0.2, 0.33].entries()) {
      T(t, at, 210 + i * 26, 390 + i * 40, 0.035, 0.035, 1, { attack: 0.012 });
      N(t, at, 520, 2.4, 0.03, 0.7, { to: 900, attack: 0.012 });
    }
    N(t, 0.42, 2600, 0.7, 0.24, 0.5, { grit: 1500, attack: 0.08 });
    T(t, 0.42, 278, 280, 0.1, 0.24, 0.3, { attack: 0.09 }).tone(0.46, { f: 350, tau: 0.24, a: 0.24, attack: 0.09 }).tone(0.5, { f: 415, tau: 0.26, a: 0.2, attack: 0.09 });
  } },
  // ── shoulder guns ──
  'shot-rivet': { s: 0.3, n: 3, lev: -13, draw(t, v) {
    N(t, 0, 1500, 0.7, 0.012, 1.3);
    T(t, 0, 520, 185, 0.014, 0.04, 1);
    t.ring(0.022, 1950 + v * 130, RING.bar, 0.25, 0.16);
    N(t, 0.03, 4200, 0.8, 0.02, 0.4);
    t.drive(2);
  } },
  'shot-pop': { s: 0.26, n: 3, lev: -14, draw(t, v) {
    T(t, 0, 300 + v * 20, 720, 0.016, 0.028, 1);
    N(t, 0, 900, 1, 0.014, 0.9);
    T(t, 0.002, 180, 150, 0.02, 0.04, 0.7);
  } },
  'shot-hose': { s: 0.4, n: 3, lev: -17, draw(t) {
    N(t, 0, 900, 0.7, 0.08, 1, { to: 1700, attack: 0.012 });
    N(t, 0, 330, 1, 0.07, 0.8, { attack: 0.012 });
    scatter(t, 0.02, 0.25, 7, (at, k) => T(t, at, 500 + t.r() * 500, 900 + t.r() * 700, 0.012, 0.012, 0.3 * k));
  } },
  'shot-whirr': { s: 0.36, n: 3, lev: -14, draw(t, v) {
    T(t, 0, 230 + v * 14, 520, 0.05, 0.07, 0.8, { shape: 'saw' });
    ticks(t, 0, 0.16, 9, 0.8, (at) => N(t, at, 2100, 1.3, 0.004, 0.7));
    t.filt('lp', 3800);
  } },
  'shot-thump': { s: 0.5, n: 2, lev: -10, draw(t, v) {
    T(t, 0, 330 - v * 20, 88, 0.024, 0.09, 1.1).tone(0, { f: 560, to: 230, glide: 0.02, tau: 0.05, a: 0.7 });
    N(t, 0, 480, 0.8, 0.05, 1.1);
    N(t, 0.02, 1600, 0.7, 0.06, 0.25);
    t.drive(2.2);
  } },
  'shot-zap': { s: 0.4, n: 3, lev: -11, draw(t, v) {
    T(t, 0, 1500 + v * 120, 210, 0.03, 0.06, 0.8, { shape: 'saw' });
    T(t, 0, 205, 200, 0.1, 0.06, 0.6, { shape: 'sq' });
    N(t, 0, 4200, 0.8, 0.06, 1, { grit: 1600 });
    t.filt('lp', 6500);
  } },
  'shot-twang': { s: 0.6, n: 3, lev: -14, draw(t, v) {
    T(t, 0, 205 + v * 10, 196 + v * 10, 0.05, 0.16, 0.9, { shape: 'tri', vib: 0.03, vibHz: 17 }).tone(0, { f: 590 + v * 24, to: 560, tau: 0.09, a: 0.45 });
    N(t, 0, 2300, 0.9, 0.007, 0.8);
  } },
  dry: { s: 0.14, n: 2, lev: -17, draw(t, v) {
    N(t, 0, 2300 + v * 150, 1.3, 0.004, 1).ring(0, 860, RING.iron, 0.25, 0.25);
    N(t, 0.045, 1500, 1.3, 0.005, 0.7);
  } },
  denied: { s: 0.24, n: 1, lev: -19, draw(t) {
    T(t, 0, 208, 208, 1, 0.03, 0.8, { shape: 'sq', hold: 0.04 }).tone(0.09, { f: 175, tau: 0.04, hold: 0.05, a: 0.8, shape: 'sq' });
    t.filt('lp', 1500, 1);
  } },
  // ── things you pick up ──
  coupon: { s: 0.35, n: 1, lev: -17, draw(t) {
    // a ticket torn off a roll, and a till that approves
    N(t, 0, 3000, 0.9, 0.012, 0.6, { grit: 4000 });
    t.ring(0.004, 1174.7, [[1, 1, 0.09], [2, 0.3, 0.05], [3.01, 0.14, 0.03]], 0.9, 1, 0);
  } },
  ammo: { s: 0.4, n: 2, lev: -17, draw(t, v) {
    ticks(t, 0, 0.16, 5, 1, (at, _k, i) => t.ring(at, 1300 + ((i * 370 + v * 90) % 900), RING.bar, 0.35, 0.12, 0.02));
    T(t, 0.16, 300, 210, 0.02, 0.05, 1);
    N(t, 0.16, 1000, 0.8, 0.012, 0.8);
  } },
  jar: { s: 0.5, n: 1, lev: -16, draw(t) {
    t.ring(0, 1020, RING.glass, 0.4, 1, 0.01);
    T(t, 0.05, 240, 420, 0.05, 0.05, 1, { attack: 0.01 }).tone(0.14, { f: 290, to: 500, glide: 0.05, tau: 0.06, a: 0.9, attack: 0.01 });
  } },
  'drop-item': { s: 0.55, n: 2, lev: -15, draw(t, v) {
    T(t, 0, 240, 140, 0.02, 0.045, 1);
    t.ring(0, 590 + v * 60, RING.iron, 0.5, 0.7, 0.03);
    N(t, 0, 1800, 0.8, 0.008, 0.8);
    T(t, 0.12, 230, 150, 0.02, 0.03, 0.4);
    t.ring(0.12, 640 + v * 60, RING.iron, 0.2, 0.5, 0.03);
  } },
  equip: { s: 0.5, n: 3, lev: -13, draw(t, v) {
    // bracket on, two turns of the spanner, tight
    T(t, 0, 330, 170, 0.014, 0.05, 1);
    t.ring(0, 465 + v * 50, RING.iron, 0.6, 0.6, 0.02);
    N(t, 0, 1700, 0.8, 0.008, 1);
    ticks(t, 0.09, 0.12, 6, 1, (at) => N(t, at, 2700, 1.5, 0.004, 0.55));
    T(t, 0.24, 260, 195, 0.01, 0.04, 0.9);
    N(t, 0.24, 1100, 1, 0.007, 0.9);
    t.drive(1.5);
  } },
  solder: { s: 1.1, n: 1, lev: -17, draw(t) {
    N(t, 0, 3600, 0.7, 0.2, 1, { attack: 0.02, hold: 0.12, grit: 5200 });
    N(t, 0, 5200, 0.8, 0.12, 0.35, { attack: 0.02, hold: 0.1 });
    T(t, 0, 240, 236, 0.1, 0.1, 0.35, { hold: 0.12, attack: 0.03, vib: 0.02, vibHz: 50 });
    t.ring(0.42, 988, RING.bar, 0.3, 0.6, 0.004);
  } },
  scrap: { s: 0.8, n: 1, lev: -13, draw(t) {
    T(t, 0, 150, 92, 0.05, 0.14, 0.9, { shape: 'saw' });
    N(t, 0, 700, 0.7, 0.13, 1.1);
    scatter(t, 0.02, 0.45, 16, (at, k) => t.ring(at, 380 + t.r() * 1500, RING.sheet, 0.35 * k, 0.3, 0.05));
    t.drive(1.7).filt('lp', 6500);
  } },
  // ── the building ──
  'gate-shut': { s: 1.3, n: 1, lev: -6, draw(t) {
    ticks(t, 0, 0.13, 6, 0.8, (at) => N(t, at, 1300, 1.2, 0.007, 0.5));
    const at = 0.14;
    T(t, at, 260, 58, 0.035, 0.18, 1.2).tone(at, { f: 480, to: 176, glide: 0.024, tau: 0.13, a: 1 });
    t.ring(at, 214, RING.sheet, 0.8, 1.6, 0.02).ring(at, 402, RING.iron, 0.5, 1.4, 0.02);
    N(t, at, 2200, 0.6, 0.02, 1.4);
    ticks(t, at + 0.14, 0.4, 5, 0.7, (q, k) => t.ring(q, 300 + t.r() * 60, RING.sheet, 0.25 * (1 - k), 0.5, 0.04));
    t.drive(2.2).room(0.5, 0.2);
  } },
  'gate-open': { s: 1.2, n: 1, lev: -12, draw(t) {
    T(t, 0, 330, 190, 0.02, 0.06, 1);
    N(t, 0, 1500, 0.8, 0.014, 1);
    ticks(t, 0.08, 0.75, 17, 1.1, (at, k) => N(t, at, 1150 + 240 * k, 1.6, 0.007, 0.7 * (1 - k * 0.5)));
    N(t, 0.06, 330, 1.2, 0.3, 1.2, { to: 210, glide: 0.4, attack: 0.08 });
    t.room(0.4, 0.16);
  } },
  chest: { s: 1, n: 1, lev: -13, draw(t) {
    // a tin locker that has been waiting
    N(t, 0, 1800, 1.4, 0.006, 1).ring(0, 620, RING.iron, 0.4, 0.4);
    T(t, 0.07, 320, 520, 0.14, 0.09, 0.4, { shape: 'saw', vib: 0.12, vibHz: 23, attack: 0.03 });
    T(t, 0.27, 250, 125, 0.03, 0.09, 1);
    t.ring(0.27, 260, RING.sheet, 0.6, 1, 0.03);
    N(t, 0.27, 900, 0.7, 0.03, 0.9);
    t.filt('lp', 5600).room(0.3, 0.12);
  } },
  lever: { s: 0.7, n: 1, lev: -12, draw(t) {
    N(t, 0, 1500, 1.3, 0.008, 1);
    T(t, 0.05, 190, 260, 0.05, 0.05, 0.4, { shape: 'saw' });
    T(t, 0.13, 290, 128, 0.02, 0.08, 1.1);
    t.ring(0.13, 380, RING.iron, 0.8, 1, 0.02);
    N(t, 0.13, 2000, 0.7, 0.012, 1);
    t.drive(1.7).room(0.3, 0.12);
  } },
  'lift-bell': { s: 2.2, n: 1, lev: -14, draw(t) {
    t.ring(0, 1108.7, RING.bell, 0.7, 1.1, 0.001);
    N(t, 0, 3600, 0.9, 0.005, 0.5);
    t.room(0.4, 0.2);
  } },
  creak: { s: 1, n: 2, lev: -24, draw(t, v) {
    T(t, 0, 260 + v * 80, 420 + v * 90, 0.35, 0.2, 0.7, { shape: 'saw', vib: 0.3, vibHz: 19 + v * 6, attack: 0.15, hold: 0.25 });
    t.filt('bp', 900, 1.2).room(0.7, 0.25);
  } },
  use: { s: 0.25, n: 1, lev: -15, draw(t) {
    N(t, 0, 1700, 1.2, 0.006, 1);
    T(t, 0, 330, 240, 0.01, 0.04, 0.9);
    N(t, 0.06, 1200, 1.2, 0.006, 0.6);
  } },
  // ── breaking things ──
  'smash-wood': { s: 0.9, n: 2, lev: -9, draw(t, v) {
    body(t, 150, 1.1, 0.07);
    N(t, 0, 1200, 0.6, 0.03, 1.3);
    scatter(t, 0, 0.42, 13, (at, k) => t.ring(at, 260 + t.r() * 700, RING.wood, 0.55 * k, 1.5, 0.05));
    N(t, 0.01, 2600, 0.8, 0.1, 0.5, { grit: 900 + v * 200 });
    t.drive(1.9).room(0.15, 0.08);
  } },
  'smash-metal': { s: 1, n: 2, lev: -10, draw(t, v) {
    body(t, 150, 1, 0.07);
    t.ring(0, 270 + v * 30, RING.sheet, 0.8, 1.3, 0.03);
    N(t, 0, 2700, 0.6, 0.014, 1.3);
    scatter(t, 0.03, 0.55, 11, (at, k) => t.ring(at, 420 + t.r() * 1500, RING.iron, 0.3 * k, 0.6, 0.05));
    t.drive(2).room(0.2, 0.1);
  } },
  'smash-glass': { s: 1, n: 2, lev: -11, draw(t) {
    body(t, 180, 0.8, 0.04);
    N(t, 0, 4800, 0.6, 0.03, 1.2);
    scatter(t, 0, 0.6, 26, (at, k) => t.ring(at, 1500 + t.r() * 3800, RING.glass, 0.3 * k, 0.8, 0.05));
    t.drive(1.3).room(0.2, 0.1);
  } },
  'smash-stone': { s: 0.9, n: 2, lev: -9, draw(t) {
    body(t, 135, 1.1, 0.07);
    N(t, 0, 800, 0.6, 0.05, 1.4);
    scatter(t, 0.02, 0.5, 14, (at, k) => N(t, at, 700 + t.r() * 1600, 1, 0.012, 0.9 * k));
    t.drive(2).room(0.2, 0.1);
  } },
  'smash-paper': { s: 0.9, n: 2, lev: -12, draw(t) {
    body(t, 165, 0.9, 0.05);
    N(t, 0, 2100, 0.6, 0.04, 1);
    N(t, 0.02, 3200, 0.7, 0.22, 0.8, { grit: 1900 });
    scatter(t, 0.05, 0.6, 9, (at, k) => N(t, at, 1500 + t.r() * 1500, 1.1, 0.02, 0.4 * k, { attack: 0.012 }));
  } },
  bits: { s: 0.8, n: 3, lev: -19, draw(t, v) {
    // washers going under the furniture
    scatter(t, 0, 0.5, 8, (at, k) => t.ring(at, 1200 + t.r() * 2200 + v * 100, RING.bar, 0.4 * k, 0.16, 0.05));
    const s = 0.3 + v * 0.05;
    ticks(t, s, 0.3, 9, 0.6, (at, k) => t.ring(at, 1900 + v * 160, RING.bar, 0.25 * (1 - k), 0.07, 0.01));
  } },
  // ── staff, coming apart ──
  'kill-sweeper': { s: 0.9, n: 2, lev: -13, draw(t, v) {
    // the broom snaps, the bristles go everywhere, the handle rolls away
    body(t, 170, 1, 0.05);
    t.ring(0, 420 + v * 40, RING.wood, 1, 2, 0.03).ring(0.03, 660, RING.wood, 0.8, 1.6, 0.03);
    N(t, 0.01, 2700, 0.6, 0.1, 0.9, { grit: 3200 });
    ticks(t, 0.2, 0.38, 6, 0.75, (at, k) => t.ring(at, 500 + v * 30, RING.wood, 0.5 * (1 - k), 1.4, 0.03));
    t.drive(1.6).room(0.12, 0.08);
  } },
  'kill-meter': { s: 0.8, n: 2, lev: -12, draw(t, v) {
    // a spring lets go and it pays out
    body(t, 215, 0.9, 0.04);
    T(t, 0, 380 + v * 30, 1300, 0.12, 0.09, 0.4, { vib: 0.14, vibHz: 37 });
    scatter(t, 0.03, 0.42, 12, (at, k) => t.ring(at, 1500 + t.r() * 1500, RING.bar, 0.32 * k, 0.13, 0.03));
    t.drive(1.3);
  } },
  'kill-clerk': { s: 1.1, n: 2, lev: -12, draw(t, v) {
    // the carriage hits the end, ding, and the forms come down
    body(t, 180, 1, 0.045);
    ticks(t, 0, 0.12, 5, 1, (at) => N(t, at, 1700, 1.3, 0.006, 0.8));
    t.ring(0.13, 1865 + v * 60, RING.bell, 0.3, 0.45, 0.004);
    N(t, 0.05, 3000, 0.6, 0.26, 0.7, { grit: 1500, attack: 0.03 });
    scatter(t, 0.15, 0.7, 8, (at, k) => N(t, at, 1300 + t.r() * 1400, 1, 0.03, 0.4 * k, { attack: 0.02 }));
    t.drive(1.4);
  } },
  'kill-radiator': { s: 1.6, n: 1, lev: -7, draw(t) {
    // cast iron on concrete, then all the steam at once
    T(t, 0, 240, 55, 0.04, 0.16, 1.2).tone(0, { f: 420, to: 160, glide: 0.03, tau: 0.12, a: 1 });
    t.ring(0, 196, RING.iron, 0.9, 2.4, 0.02).ring(0.05, 247, RING.iron, 0.6, 2, 0.02).ring(0.16, 220, RING.iron, 0.45, 1.6, 0.02);
    N(t, 0, 1500, 0.6, 0.03, 1.2);
    N(t, 0.05, 3400, 0.6, 0.32, 0.6, { attack: 0.05, hold: 0.1 });
    ticks(t, 0.35, 0.6, 7, 0.8, (at, k) => T(t, at, 190 + t.r() * 90, 300, 0.03, 0.03, 0.4 * (1 - k)));
    t.drive(2).room(0.3, 0.16);
  } },
  'kill-doorman': { s: 1.2, n: 1, lev: -8, draw(t) {
    // the door comes off, hits the floor flat, keys follow
    T(t, 0, 300, 620, 0.09, 0.05, 0.4, { shape: 'saw', vib: 0.2, vibHz: 29 });
    const at = 0.11;
    T(t, at, 250, 74, 0.03, 0.11, 1.2).tone(at, { f: 400, to: 190, glide: 0.02, tau: 0.07, a: 0.9 });
    N(t, at, 900, 0.6, 0.04, 1.3);
    t.ring(at, 300, RING.wood, 0.9, 2.4, 0.03);
    scatter(t, at + 0.12, 0.4, 9, (q, k) => t.ring(q, 2300 + t.r() * 1700, RING.bar, 0.18 * k, 0.12, 0.03));
    t.drive(1.8).room(0.25, 0.12);
  } },
  'kill-tannoy': { s: 1.3, n: 1, lev: -11, draw(t) {
    // feedback, a cone tearing, and quiet
    T(t, 0, 1750, 210, 0.22, 0.2, 0.7, { vib: 0.02, vibHz: 43 }).tone(0, { f: 2630, to: 320, glide: 0.2, tau: 0.14, a: 0.3 });
    body(t, 165, 1, 0.07);
    N(t, 0, 1500, 0.7, 0.14, 0.9, { grit: 700 });
    t.ring(0.28, 330, RING.sheet, 0.6, 0.9, 0.03);
    N(t, 0.28, 800, 0.8, 0.03, 0.8);
    t.drive(1.8).filt('lp', 5200).room(0.25, 0.12);
  } },
  'kill-chute': { s: 1.4, n: 1, lev: -8, draw(t) {
    body(t, 140, 1.1, 0.09);
    for (const [at, f, a] of [[0, 168, 1], [0.12, 205, 0.7], [0.27, 188, 0.6], [0.39, 240, 0.35]]) {
      t.ring(at, f, RING.sheet, a * 0.8, 1.5, 0.03);
      N(t, at, 1700, 0.7, 0.016, a);
    }
    scatter(t, 0.1, 0.8, 14, (at, k) => N(t, at, 600 + t.r() * 1300, 1, 0.014, 0.6 * k));
    t.drive(2).room(0.35, 0.16);
  } },
  'kill-geyser': { s: 1.2, n: 2, lev: -8, draw(t, v) {
    T(t, 0, 330 - v * 20, 66, 0.035, 0.13, 1.2).tone(0, { f: 520, to: 185, glide: 0.024, tau: 0.09, a: 0.9 });
    N(t, 0, 700, 0.5, 0.09, 1.4);
    N(t, 0.02, 3000, 0.5, 0.26, 0.8, { to: 1500, glide: 0.2 });
    t.ring(0, 480, RING.sheet, 0.4, 0.8, 0.03);
    scatter(t, 0.15, 0.7, 10, (at, k) => T(t, at, 700 + t.r() * 900, 1200, 0.01, 0.012, 0.25 * k));
    t.drive(2).room(0.2, 0.1);
  } },
  'kill-linesman': { s: 1, n: 2, lev: -11, draw(t, v) {
    // the cable parts
    T(t, 0, 160, 152, 0.1, 0.17, 1, { shape: 'tri', vib: 0.06, vibHz: 13 }).tone(0, { f: 710 + v * 50, to: 420, glide: 0.1, tau: 0.1, a: 0.5 });
    N(t, 0, 2700, 0.7, 0.02, 1);
    for (const at of [0.06, 0.17, 0.3]) N(t, at, 620, 0.9, 0.035, 0.8, { attack: 0.02 });
    t.drive(1.4).room(0.15, 0.1);
  } },
  'kill-boss': { s: 3.4, n: 1, lev: -3, draw(t) {
    // five storeys of plumbing deciding to sit down
    for (const [at, k] of [[0, 1], [0.34, 0.7], [0.62, 0.8], [1.05, 1.1]]) {
      T(t, at, 260 * k, 48, 0.05, 0.22, 1.1).tone(at, { f: 460, to: 150 + 30 * k, glide: 0.03, tau: 0.15, a: 0.9 });
      N(t, at, 900, 0.5, 0.08, 1.2);
      t.ring(at, 130 + 60 * t.r(), RING.sheet, 0.7, 2.2, 0.04).ring(at + 0.02, 240 + 90 * t.r(), RING.iron, 0.5, 2, 0.04);
    }
    scatter(t, 0.1, 2.3, 34, (at, k) => t.ring(at, 240 + t.r() * 1500, RING.iron, 0.28 * k, 0.8, 0.05));
    N(t, 0.2, 2400, 0.5, 0.7, 0.5, { attack: 0.3, hold: 0.5 });
    t.drive(2.2).room(0.4, 0.24);
  } },
  // ── wind-ups: you should know who it is with your eyes shut ──
  'tell-sweeper': { s: 0.55, n: 2, lev: -13, draw(t, v) {
    // bristles drawn back over concrete
    N(t, 0, 1500 + v * 160, 0.9, 0.05, 1, { to: 3400, glide: 0.25, attack: 0.3, grit: 5200 });
    T(t, 0.02, 210, 390, 0.25, 0.05, 0.6, { shape: 'tri', attack: 0.28, vib: 0.05, vibHz: 24 });
  } },
  'tell-meter': { s: 0.5, n: 2, lev: -15, draw(t, v) {
    ticks(t, 0, 0.4, 13, 0.6, (at, k) => {
      N(t, at, 2500 + v * 200, 1.6, 0.004, 0.5 + 0.5 * k);
      T(t, at, 420 + 500 * k, 420 + 500 * k, 1, 0.01, 0.4);
    });
  } },
  'tell-clerk': { s: 0.7, n: 2, lev: -12, draw(t, v) {
    // three keys and a carriage return
    for (const at of [0, 0.1, 0.19]) {
      N(t, at, 1900 + v * 120, 1.2, 0.007, 1);
      T(t, at, 330, 260, 0.01, 0.02, 0.8);
    }
    ticks(t, 0.27, 0.24, 11, 0.9, (at) => N(t, at, 2900, 1.5, 0.004, 0.55));
    t.ring(0.52, 1760, RING.bell, 0.25, 0.14, 0.004);
  } },
  'tell-radiator': { s: 1.1, n: 2, lev: -12, draw(t, v) {
    // knocking pipes, and pressure behind them
    for (const [i, at] of [0, 0.24, 0.42, 0.55].entries()) {
      t.ring(at, 205 + v * 14 + i * 12, RING.iron, 0.7, 1.2, 0.02);
      N(t, at, 1200, 1, 0.008, 0.8);
    }
    N(t, 0, 1200, 0.9, 0.07, 0.8, { to: 3800, glide: 0.5, attack: 0.72 });
    T(t, 0, 110, 178, 0.6, 0.08, 0.8, { shape: 'saw', attack: 0.6 });
    t.drive(1.6).filt('lp', 5200);
  } },
  'tell-doorman': { s: 0.8, n: 2, lev: -11, draw(t, v) {
    // hinge, then a shoulder set against the wood
    T(t, 0, 240 + v * 20, 430, 0.3, 0.06, 0.7, { shape: 'saw', vib: 0.22, vibHz: 21, attack: 0.1, hold: 0.24 });
    t.filt('bp', 850, 0.9);
    scatter(t, 0, 0.3, 6, (at, k) => t.ring(at, 2600 + t.r() * 1300, RING.bar, 0.12 * k, 0.1, 0.03));
    T(t, 0.38, 230, 135, 0.02, 0.06, 1);
    N(t, 0.38, 600, 0.9, 0.03, 0.8);
  } },
  'tell-tannoy': { s: 1, n: 1, lev: -17, draw(t) {
    // switched on: thunk, hum, feedback creeping up
    N(t, 0, 900, 1.2, 0.01, 1);
    T(t, 0, 185, 185, 1, 0.1, 0.5, { shape: 'sq', hold: 0.55, attack: 0.01 });
    T(t, 0.08, 900, 1480, 0.4, 0.05, 0.6, { attack: 0.5, hold: 0.1, vib: 0.01, vibHz: 9 });
    t.filt('lp', 3600);
  } },
  'tell-chute': { s: 0.9, n: 1, lev: -12, draw(t) {
    // something is coming down the inside
    ticks(t, 0, 0.7, 9, 0.7, (at, k) => {
      t.ring(at, 190 + 90 * k, RING.sheet, 0.3 + 0.4 * k, 0.7, 0.04);
      N(t, at, 900 + 700 * k, 1, 0.012, 0.6);
    });
    N(t, 0, 260, 1, 0.08, 1, { to: 520, glide: 0.4, attack: 0.6 });
    t.room(0.4, 0.12);
  } },
  'tell-geyser': { s: 1.15, n: 1, lev: -14, draw(t) {
    // a kettle that means it
    T(t, 0, 620, 1500, 0.4, 0.05, 0.6, { attack: 0.35, hold: 0.7, vib: 0.02, vibHz: 14 }).tone(0, { f: 935, to: 2240, glide: 0.4, tau: 0.05, a: 0.3, attack: 0.4, hold: 0.65 });
    N(t, 0, 1800, 0.8, 0.05, 0.6, { to: 3600, glide: 0.4, attack: 0.5, hold: 0.55 });
    ticks(t, 0, 1.05, 15, 0.62, (at, k) => T(t, at, 250 + 90 * k, 200, 0.02, 0.022, 0.5 + 0.5 * k));
  } },
  'tell-linesman': { s: 0.7, n: 2, lev: -14, draw(t, v) {
    // cable paying out from above
    ticks(t, 0, 0.5, 26, 0.75, (at, k) => N(t, at, 1500 + 1100 * k, 1.6, 0.004, 0.5));
    T(t, 0, 175 + v * 12, 370, 0.3, 0.06, 0.8, { shape: 'tri', attack: 0.4 });
    T(t, 0.45, 520, 480, 0.1, 0.08, 0.5, { vib: 0.05, vibHz: 18 });
  } },
  'tell-melee': { s: 0.5, n: 2, lev: -15, draw(t, v) {
    T(t, 0, 180 + v * 14, 360, 0.2, 0.05, 0.9, { shape: 'saw', attack: 0.25 });
    N(t, 0, 700, 1, 0.05, 0.8, { to: 2000, glide: 0.2, attack: 0.28 });
    t.filt('lp', 3000);
  } },
  'tell-ranged': { s: 0.55, n: 2, lev: -17, draw(t, v) {
    T(t, 0, 430 + v * 30, 1050, 0.22, 0.05, 0.7, { attack: 0.3, vib: 0.03, vibHz: 28 });
    ticks(t, 0, 0.36, 7, 0.7, (at) => N(t, at, 2100, 1.4, 0.005, 0.6));
    T(t, 0, 215, 300, 0.2, 0.05, 0.6, { attack: 0.2 });
  } },
  'tell-slam': { s: 1, n: 1, lev: -10, draw(t) {
    T(t, 0, 96, 205, 0.35, 0.05, 1, { shape: 'saw', attack: 0.55, hold: 0.12 });
    T(t, 0, 192, 412, 0.35, 0.05, 0.5, { shape: 'sq', attack: 0.55, hold: 0.12 });
    N(t, 0, 420, 0.9, 0.06, 1, { to: 1500, glide: 0.35, attack: 0.6 });
    ticks(t, 0, 0.66, 12, 0.7, (at) => N(t, at, 1200, 1.3, 0.01, 0.6));
    t.drive(1.8).filt('lp', 3400).room(0.2, 0.1);
  } },
  // ── what they do ──
  'act-melee': { s: 0.35, n: 2, lev: -12, draw(t, v) {
    N(t, 0, 400 + v * 40, 1, 0.06, 1, { to: 1900, glide: 0.06, attack: 0.03 });
    T(t, 0.02, 260, 150, 0.03, 0.04, 0.7);
  } },
  'act-throw': { s: 0.35, n: 2, lev: -13, draw(t, v) {
    N(t, 0, 1900 + v * 150, 0.8, 0.03, 1, { grit: 3500 });
    T(t, 0, 330, 210, 0.02, 0.035, 0.9);
    N(t, 0.02, 900, 1, 0.06, 0.6, { to: 2100, attack: 0.02 });
  } },
  'act-slam': { s: 0.9, n: 2, lev: -7, draw(t, v) {
    T(t, 0, 290 - v * 20, 56, 0.035, 0.15, 1.2).tone(0, { f: 470, to: 165, glide: 0.024, tau: 0.1, a: 1 });
    N(t, 0, 700, 0.5, 0.07, 1.4);
    N(t, 0.02, 1700, 0.7, 0.16, 0.5, { grit: 1200 });
    t.drive(2.4).room(0.35, 0.14);
  } },
  'act-steam': { s: 1, n: 2, lev: -13, draw(t, v) {
    N(t, 0, 2900 - v * 300, 0.5, 0.2, 1, { attack: 0.015, hold: 0.2 });
    N(t, 0, 420, 0.8, 0.14, 0.9, { attack: 0.01, hold: 0.12 });
    T(t, 0, 330, 210, 0.05, 0.05, 0.6);
  } },
  'tell-shock': { s: 1, n: 2, lev: -11, draw(t, v) {
    // something filling up with mains
    T(t, 0, 150 + v * 9, 330, 0.5, 0.06, 0.9, { shape: 'sq', attack: 0.3, hold: 0.55 });
    T(t, 0, 900, 2300, 0.5, 0.05, 0.35, { attack: 0.4, hold: 0.5, vib: 0.02, vibHz: 31 });
    ticks(t, 0.1, 0.82, 16, 0.55, (at, k) => N(t, at, 3000, 0.9, 0.006, 0.3 + 0.7 * k, { grit: 1200 }));
    t.filt('lp', 4200);
  } },
  'act-zap': { s: 0.6, n: 2, lev: -11, draw(t, v) {
    T(t, 0, 205 + v * 10, 200, 0.1, 0.12, 0.7, { shape: 'sq', hold: 0.05 });
    N(t, 0, 3800, 0.7, 0.12, 1, { grit: 1400, hold: 0.05 });
    T(t, 0, 1900, 260, 0.03, 0.04, 0.5, { shape: 'saw' });
    t.filt('lp', 6500);
  } },
  'act-blare': { s: 1.5, n: 2, lev: -12, draw(t, v) {
    // an announcement with no words left in it: syllables of a horn
    const base = 233 - v * 16;
    for (const [at, k, d] of v ? [[0, 1, 0.2], [0.27, 1.19, 0.12], [0.44, 1, 0.12], [0.6, 0.84, 0.42]] : [[0, 1.19, 0.12], [0.17, 1, 0.12], [0.34, 1.34, 0.26], [0.68, 1, 0.34]]) {
      T(t, at, base * k * 0.94, base * k, 0.03, 0.03, 0.7, { shape: 'saw', hold: d, attack: 0.012, vib: 0.012, vibHz: 7 });
      T(t, at, base * k * 1.51, base * k * 1.5, 0.03, 0.03, 0.35, { shape: 'sq', hold: d, attack: 0.012 });
      N(t, at, 1700, 1.2, 0.03, 0.3, { hold: d, attack: 0.01 });
    }
    // a horn has no lows and no highs
    t.filt('hp', 260).filt('pk', 1150, 1.6, 9).filt('lp', 3300).drive(3).crush(8, 11000).room(0.6, 0.22);
  } },
  'act-spawn': { s: 0.7, n: 2, lev: -14, draw(t, v) {
    T(t, 0, 230, 120, 0.02, 0.06, 1);
    t.ring(0, 250 + v * 26, RING.sheet, 0.7, 0.8, 0.03);
    N(t, 0, 1300, 0.8, 0.012, 1);
    N(t, 0.05, 420, 1, 0.1, 0.8, { to: 800, attack: 0.05 });
  } },
  wake: { s: 0.32, n: 3, lev: -23, draw(t, v) {
    T(t, 0, 330 + v * 60, 610 + v * 70, 0.05, 0.03, 0.8, { shape: 'tri', hold: 0.05 }).tone(0.11, { f: 520 + v * 60, to: 460, tau: 0.05, a: 0.6, shape: 'tri' });
    N(t, 0, 1900, 1.3, 0.006, 0.6);
  } },
  spawn: { s: 0.6, n: 3, lev: -18, draw(t, v) {
    // a hatch, a drop, feet
    N(t, 0, 1100, 1, 0.012, 0.8).ring(0, 330 + v * 30, RING.sheet, 0.35, 0.5, 0.04);
    T(t, 0.13, 220, 110, 0.02, 0.05, 1);
    N(t, 0.13, 600, 0.8, 0.03, 0.9);
  } },
  hype: { s: 0.5, n: 1, lev: -20, draw(t) {
    T(t, 0, 330, 660, 0.12, 0.08, 0.7, { shape: 'sq', attack: 0.05 });
    t.filt('bp', 1000, 0.8);
  } },
  // ── the management ──
  'boss-concierge': { s: 2.4, n: 1, lev: -8, draw(t) {
    // the desk bell, struck by a fist, inside a grandfather clock
    t.ring(0, 740, RING.bell, 0.7, 1.4, 0.002).ring(0, 1480, RING.bell, 0.3, 0.7, 0.002);
    N(t, 0, 3500, 0.8, 0.006, 0.8);
    T(t, 0.04, 130, 62, 0.06, 0.4, 1, { shape: 'saw' });
    T(t, 0.04, 262, 180, 0.2, 0.35, 0.6, { shape: 'saw', vib: 0.03, vibHz: 11 });
    ticks(t, 0.2, 1.5, 11, 0.8, (at, k) => t.ring(at, 520, RING.wood, 0.5 * (1 - k * 0.6), 1.2, 0.02));
    t.drive(1.8).filt('lp', 5600).room(0.5, 0.24);
  } },
  'boss-boiler': { s: 2.6, n: 1, lev: -6, draw(t) {
    // a furnace door opened from the inside
    T(t, 0, 58, 88, 0.7, 0.35, 1, { shape: 'saw', attack: 0.3, hold: 0.9, vib: 0.05, vibHz: 17 });
    T(t, 0, 176, 262, 0.7, 0.3, 0.7, { shape: 'saw', attack: 0.3, hold: 0.9, vib: 0.05, vibHz: 17 });
    N(t, 0, 500, 0.6, 0.35, 1.3, { to: 1300, glide: 0.7, attack: 0.35, hold: 0.8 });
    N(t, 0.9, 3000, 0.5, 0.3, 0.7, { attack: 0.1, hold: 0.3 });
    t.ring(0, 150, RING.sheet, 0.9, 2, 0.02).ring(1.25, 180, RING.iron, 0.8, 2, 0.02);
    t.drive(2.6).filt('lp', 4800).room(0.5, 0.26);
  } },
  'boss-longlift': { s: 2.6, n: 1, lev: -7, draw(t) {
    // chain, brake, a long complaint down the shaft
    ticks(t, 0, 2, 30, 0.85, (at, k) => {
      N(t, at, 1500, 1.4, 0.01, 0.7 * (1 - k * 0.5));
      if (!(Math.floor(k * 30) % 3)) t.ring(at, 330, RING.iron, 0.3, 0.5, 0.05);
    });
    T(t, 0.1, 520, 215, 0.6, 0.35, 0.7, { shape: 'saw', attack: 0.1, hold: 0.9, vib: 0.025, vibHz: 23 });
    T(t, 0.1, 786, 322, 0.6, 0.3, 0.35, { shape: 'saw', attack: 0.1, hold: 0.9, vib: 0.03, vibHz: 19 });
    T(t, 0, 92, 60, 0.5, 0.4, 0.9, { shape: 'saw', hold: 0.8 });
    t.drive(2.2).filt('lp', 4600).room(0.6, 0.28);
  } },
  'tell-boss': { s: 1.1, n: 3, lev: -9, draw(t, v) {
    const f = [150, 118, 176][v];
    T(t, 0, f * 0.7, f * 1.5, 0.45, 0.07, 1, { shape: 'saw', attack: 0.6, hold: 0.18 });
    T(t, 0, f * 1.42, f * 3.02, 0.45, 0.07, 0.5, { shape: 'saw', attack: 0.6, hold: 0.18 });
    N(t, 0, 600, 0.8, 0.08, 0.9, { to: 2300, glide: 0.45, attack: 0.65, hold: 0.1 });
    ticks(t, 0, 0.8, [6, 14, 24][v], 0.7, (at, k) => t.ring(at, [560, 230, 390][v] * (1 + k * 0.2), v ? RING.iron : RING.wood, 0.35 + 0.3 * k, 0.8, 0.03));
    t.drive(2).filt('lp', 4200).room(0.3, 0.14);
  } },
  // ── the hero, badly ──
  hurt: { s: 0.5, n: 3, lev: -7, draw(t, v) {
    T(t, 0, 310 - v * 18, 112, 0.024, 0.075, 1.2).tone(0, { f: 540, to: 245, glide: 0.02, tau: 0.05, a: 0.8 });
    N(t, 0, 700, 0.7, 0.03, 1.1);
    t.ring(0, 700 + v * 50, RING.sheet, 0.35, 0.6, 0.04);
    N(t, 0.03, 2600, 0.8, 0.06, 0.35, { grit: 900 });
    t.drive(2.4);
  } },
  down: { s: 1.7, n: 1, lev: -8, draw(t) {
    // the bulb goes, then the rest of him
    t.ring(0, 2100, RING.glass, 0.4, 0.8, 0.02);
    T(t, 0, 330, 52, 0.42, 0.4, 0.9, { shape: 'tri' }).tone(0, { f: 660, to: 104, glide: 0.42, tau: 0.3, a: 0.4, shape: 'saw' });
    for (const [at, a] of [[0.36, 1], [0.58, 0.6]]) {
      body(t, 135, a, 0.08, at);
      t.ring(at, 270, RING.iron, 0.5 * a, 1.2, 0.04);
      N(t, at, 1000, 0.7, 0.03, a);
    }
    t.drive(1.7).filt('lp', 5200).room(0.4, 0.2);
  } },
  up: { s: 1.3, n: 1, lev: -11, draw(t) {
    // new fuse: clunk, hum climbing, lamp
    T(t, 0, 330, 190, 0.012, 0.05, 1);
    N(t, 0, 1600, 1, 0.01, 1);
    T(t, 0.08, 92, 278, 0.2, 0.12, 0.7, { shape: 'saw', attack: 0.2, hold: 0.25 }).tone(0.08, { f: 185, to: 556, glide: 0.2, tau: 0.14, a: 0.4, attack: 0.2, hold: 0.25 });
    t.ring(0.5, 1108.7, RING.bar, 0.35, 0.6, 0.002);
    N(t, 0.5, 4200, 0.8, 0.02, 0.4);
    t.filt('lp', 6000).room(0.3, 0.14);
  } },
  // ── voices and paper ──
  blip: { s: 0.12, n: 3, lev: -28, draw(t, v) {
    T(t, 0, 392 + v * 60, 370 + v * 60, 0.02, 0.025, 1, { shape: 'tri', hold: 0.02 });
    N(t, 0, 1500, 1.3, 0.004, 0.3);
  } },
  'say-building': { s: 0.7, n: 1, lev: -20, draw(t) {
    T(t, 0, 554, 554, 1, 0.09, 0.7).tone(0.16, { f: 440, tau: 0.14, a: 0.7 });
    N(t, 0, 1700, 1.2, 0.2, 0.12);
    t.filt('hp', 250).filt('lp', 3000).drive(1.6).crush(9, 12000);
  } },
  hello: { s: 0.6, n: 2, lev: -17, draw(t, v) {
    // a bicycle horn, as a greeting
    for (const [at, d] of v ? [[0, 0.06], [0.13, 0.16]] : [[0, 0.18]]) T(t, at, 285, 296, 0.02, 0.03, 0.8, { shape: 'saw', hold: d, attack: 0.012, vib: 0.02, vibHz: 24 }).tone(at, { f: 432, to: 444, tau: 0.03, hold: d, a: 0.4, shape: 'sq', attack: 0.012 });
    t.filt('pk', 950, 1.4, 8).filt('lp', 3000);
  } },
  // ── the interface: a light switch, an off switch ──
  click: { s: 0.09, n: 3, lev: -20, draw(t, v) {
    N(t, 0, 2100 + v * 130, 1.2, 0.0045, 1);
    T(t, 0, 520, 350, 0.008, 0.014, 0.8);
  } },
  tock: { s: 0.12, n: 1, lev: -21, draw(t) {
    N(t, 0, 1200, 1.2, 0.006, 1);
    T(t, 0, 360, 230, 0.01, 0.02, 1);
  } },
  // ── small things a long way off ──
  drip: { s: 0.5, n: 3, lev: -28, draw(t, v) {
    T(t, 0, 760 + v * 190, 1250 + v * 230, 0.018, 0.02, 1);
    N(t, 0, 3000, 1, 0.003, 0.3);
    t.room(1.1, 0.28);
  } },
  knock: { s: 0.9, n: 2, lev: -27, draw(t, v) {
    for (const at of v ? [0, 0.17, 0.42] : [0, 0.21]) t.ring(at, 235, RING.iron, 0.8, 1, 0.02);
    t.filt('lp', 1500).room(1.2, 0.3);
  } },
  hiss: { s: 1.4, n: 2, lev: -30, draw(t, v) {
    N(t, 0, 3200 - v * 600, 0.6, 0.3, 1, { attack: 0.1, hold: 0.3 });
    t.room(0.8, 0.2);
  } },
  coo: { s: 1.1, n: 2, lev: -27, draw(t, v) {
    // a pigeon who has seen the plans
    for (const [at, d] of v ? [[0, 0.13], [0.2, 0.3]] : [[0, 0.1], [0.16, 0.1], [0.34, 0.3]]) T(t, at, 318, 288 + v * 20, 0.1, 0.05, 0.8, { hold: d, attack: 0.04, vib: 0.05, vibHz: 27 });
    t.room(0.6, 0.2);
  } },
  twang: { s: 1.4, n: 2, lev: -28, draw(t, v) {
    T(t, 0, 176 + v * 41, 170 + v * 41, 0.2, 0.34, 0.8, { vib: 0.02, vibHz: 6 }).tone(0, { f: 531 + v * 120, to: 520, tau: 0.2, a: 0.4 });
    t.room(1, 0.28);
  } },
} satisfies Record<string, Prop>;
export type FoleyName = keyof typeof FOLEY;

export function printFoley(name: FoleyName, take: number) {
  const p: Prop = FOLEY[name];
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) | 0;
  const t = new Tape(FOLEY_SR, p.s, (h >>> 0) % 100000 + take * 37);
  p.draw(t, take);
  t.filt('hp', 45);
  return t.done(0.95, Math.min(0.05, p.s * 0.2));
}

// ── beds: long loops for a place ──
export type BedName = 'rain' | 'furnace' | 'gale' | 'chain' | 'shaft';
const SEAM = 0.6;
export function printBed(name: BedName): { sr: number; x: Tape['x'] } {
  const sr = 22050;
  const len = { rain: 7.1, furnace: 6.3, gale: 9.7, chain: 4.0, shaft: 6.7 }[name];
  const t = new Tape(sr, len + SEAM, name.length * 101);
  const { x, r } = t;
  const all = len + SEAM;
  if (name === 'rain') {
    N(t, 0, 2600, 0.5, 9, 0.16, { hold: all });
    N(t, 0, 750, 0.6, 9, 0.12, { hold: all });
    for (let i = 0; i < 230; i++) N(t, r() * (all - 0.05), 1100 + r() * 3200, 1.4, 0.004 + r() * 0.006, 0.12 + 0.35 * r() ** 3);
    // a gutter that has opinions
    for (let i = 0; i < 26; i++) T(t, r() * (all - 0.05), 480 + r() * 500, 900 + r() * 500, 0.01, 0.014, 0.12);
  } else if (name === 'furnace') {
    N(t, 0, 130, 0.8, 9, 0.9, { hold: all });
    N(t, 0, 330, 0.9, 9, 0.35, { hold: all });
    for (let i = 0; i < 60; i++) N(t, r() * (all - 0.1), 260 + r() * 420, 1, 0.03 + r() * 0.05, 0.25 * r(), { attack: 0.02 });
    for (const [f, a] of [[82.4, 0.12], [164.8, 0.09], [247.2, 0.05]]) T(t, 0, f, f, 1, 9, a, { hold: all });
  } else if (name === 'gale') {
    N(t, 0, 460, 1.1, 9, 0.8, { hold: all });
    N(t, 0, 1400, 0.8, 9, 0.2, { hold: all });
    // gusts: slow swells that come out even at the seam
    for (let i = 0; i < x.length; i++) {
      const k = (i / sr / len) * Math.PI * 2;
      x[i] *= 0.55 + 0.25 * Math.sin(k * 2) + 0.2 * Math.sin(k * 5 + 1);
    }
  } else if (name === 'chain') {
    // the paternoster itself: eight links to a turn, and one of them is worn
    N(t, 0, 210, 1.2, 9, 0.18, { hold: all });
    for (let i = 0; i < 9; i++) {
      const at = i * 0.5 + 0.01;
      if (at > all - 0.2) break;
      const worn = i % 8 === 5;
      t.ring(at, worn ? 285 : 352, RING.iron, worn ? 0.55 : 0.3, 0.9, 0.004);
      N(t, at, 1500, 1.2, 0.01, worn ? 0.6 : 0.35);
      N(t, at + 0.16, 900, 1.4, 0.012, 0.18);
    }
    t.room(0.5, 0.16);
  } else {
    // the shaft breathing: air moving a long way below
    N(t, 0, 180, 1, 9, 0.8, { hold: all });
    N(t, 0, 620, 2.2, 9, 0.16, { hold: all });
    for (const [f, a] of [[92.5, 0.1], [185, 0.06], [277.5, 0.03]]) T(t, 0, f, f, 1, 9, a, { hold: all });
  }
  const n = Math.round(SEAM * sr);
  const y = x.slice(0, Math.round(len * sr));
  // the furnace and shaft hums don't fit the loop exactly; an equal-power join hides it
  for (let i = 0; i < n; i++) {
    const k = i / n;
    y[i] = y[i] * Math.sqrt(k) + (x[y.length + i] ?? 0) * Math.sqrt(1 - k);
  }
  let m = 0;
  for (const v of y) m += v * v;
  // beds are matched by loudness, not by peak
  const g = Math.min(0.12 / Math.sqrt(m / y.length), 1.4);
  for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * g);
  return { sr, x: y };
}
