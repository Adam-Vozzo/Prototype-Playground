/** Small combinations several animals share. */
import { air, between, choir, grains, ring, tone, voice, type Tape } from '../dsp.ts';

/** Backwards metal: from nothing to an edge. */
export function drawn(d: Tape, t: number, f: number, dur: number, gain: number) {
  for (const [k, a] of [[1, 0.7], [1.83, 0.7], [2.71, 0.6], [3.17, 0.5], [4.39, 0.4]]) tone(d, t, { f0: f * k * 0.985, f1: f * k, dur, gain: gain * a * 0.3, up: dur * 0.97, down: dur * 0.03 });
  air(d, t, { f0: 2600, f1: 6200, q: 1.5, dur, gain: gain * 0.5, up: dur * 0.96, down: dur * 0.04 });
}
/** Something heavy and soft being put down. */
export const thud = (d: Tape, t: number, f: number, dur: number, gain: number) => tone(d, t, { f0: f, f1: f * 0.38, dur, gain });
export const clack = (d: Tape, t: number, f: number, gain: number, dur = 0.12) => ring(d, t, 'plank', f, { dur, gain, loose: 0.02 });
export const cloth = (d: Tape, t: number, dur: number, gain: number, f = 700) => air(d, t, { f0: f, f1: f * 1.6, q: 0.6, dur, gain, up: dur * 0.4, down: dur * 0.5 });
/** A spark that can't make up its mind. */
export function zap(d: Tape, t: number, dur: number, gain: number) {
  for (let s = 0; s < dur; s += between(d, 0.012, 0.03)) {
    tone(d, t + s, { f0: between(d, 900, 2600), f1: between(d, 80, 300), dur: 0.035, gain: gain * 0.35, type: 'square' });
    air(d, t + s, { f0: between(d, 2500, 6000), q: 2, dur: 0.028, gain: gain * 0.5 });
  }
}
/** Lamp glass and mains: two notes nearly the same. */
export function hum(d: Tape, t: number, f0: number, f1: number, dur: number, gain: number) {
  for (const [k, g] of [[1, 0.5], [1.009, 0.4], [2.003, 0.2], [3.01, 0.12]]) tone(d, t, { f0: f0 * k, f1: f1 * k, dur, gain: gain * g, up: dur * 0.2, down: dur * 0.25 });
}
/** Paper, moved. */
export function sheet(d: Tape, t: number, dur: number, gain: number) {
  air(d, t, { f0: 2200, f1: 4200, q: 0.6, dur, gain, up: dur * 0.2, down: dur * 0.6 });
  grains(d, t, { dur, rate: [90, 60], f: [3000, 4400], spread: 0.5, q: 1.4, gain: [gain * 0.4, gain * 0.2], len: 0.008, loose: 1 });
}
/** Three woven people breathing in. */
export function chord(d: Tape, t: number, dur: number, gain: number) {
  for (const f of [220, 261.6, 329.6]) choir(d, t, f, { dur, gain: gain * 0.6, vowel: 'oo', to: 'ah', up: dur * 0.9, down: dur * 0.07, many: 2, air: 0.6 });
}
/** Tatters: `n` short syllables, half of them clicks. */
export function mutter(d: Tape, n: number) {
  let t = 0;
  for (let i = 0; i < n; i++) {
    const f = between(d, 250, 360),
      dur = between(d, 0.06, 0.12);
    if (d.rand() < 0.4) air(d, t, { f0: between(d, 1500, 2600), q: 4, dur: 0.025, gain: 0.5 });
    voice(d, t + 0.02, { f: [f, f * between(d, 0.85, 1.2)], dur, gain: 0.5, v1: [between(d, 450, 950), between(d, 450, 950)], v2: [between(d, 1400, 2500), between(d, 1400, 2500)], breath: 0.3 });
    t += dur + between(d, 0.03, 0.09);
  }
  return t + 0.05;
}
