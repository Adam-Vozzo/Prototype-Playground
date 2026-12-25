/** Turns a card, a note or a room into samples at the right loudness. The oven (worker) and listen.mjs call the same thing. Pure. */
import { bank } from './bank/index.ts';
import type { Card } from './bank/kit.ts';
import { hash, sieve, tape, type Tape } from './dsp.ts';
import { overall, punch } from './loud.ts';

export interface Baked {
  x: Float32Array;
  sr: number;
}
/** Samples a second for one-shots and loops: nothing here lives above 14 kHz, and it is a third less to keep. */
export const RATE = 32000;

/** Bring it to `level` dB as heard, and round off what would clip. */
export function settle(d: Tape, level: number, long = false) {
  sieve(d, 'highpass', 24);
  let peak = 1e-6;
  for (const v of d.x) peak = Math.max(peak, Math.abs(v));
  // A dry click would have to be enormous to seem loud. It isn't made to.
  const k = Math.min(1.8 / peak, 10 ** ((level - (long ? overall(d.x, d.sr) : punch(d.x, d.sr))) / 20));
  for (let i = 0; i < d.x.length; i++) {
    const v = d.x[i] * k,
      a = Math.abs(v);
    d.x[i] = a > 0.7 ? Math.sign(v) * (0.7 + 0.26 * Math.tanh((a - 0.7) / 0.4)) : v;
  }
}
export function bakeCard(card: Card, name: string, take = 0, sr = RATE): Baked {
  const d = tape(sr, 12, hash(name + take)),
    dur = card.make(d);
  if (!card.loop) {
    d.x = d.x.slice(0, Math.min(d.x.length, Math.round((dur + 0.03) * sr)));
    const out = Math.min(d.x.length, Math.round(0.012 * sr));
    settle(d, card.level);
    for (let i = 0; i < out; i++) d.x[d.x.length - 1 - i] *= i / out;
  } else settle(d, card.level, true);
  return { x: d.x, sr };
}
export const bakeSound = (name: string, take = 0, sr = RATE) => (bank[name] ? bakeCard(bank[name], name, take, sr) : null);
