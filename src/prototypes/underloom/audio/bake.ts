/** Turns a card, a note or a room into samples at the right loudness. The oven (worker) and listen.mjs call the same thing. Pure. */
import { bank } from './bank/index.ts';
import type { Card } from './bank/kit.ts';
import { hash, sieve, tape, type Tape } from './dsp.ts';
import { beds, hz, instruments } from './instruments.ts';
import { overall, punch } from './loud.ts';

export interface Baked {
  x: Float32Array;
  sr: number;
}
/** Samples a second for one-shots and loops: nothing here lives above 14 kHz, and it is a third less to keep. */
export const RATE = 32000;

/** Bring it to `level` dB as heard, and round off what would clip. */
export function settle(d: Tape, level: number, long = false, top = 0.96) {
  sieve(d, 'highpass', 24);
  let peak = 1e-6;
  for (const v of d.x) peak = Math.max(peak, Math.abs(v));
  // A dry click would have to be enormous to seem loud. It isn't made to.
  const knee = top * 0.72,
    k = Math.min(1.8 / peak, 10 ** ((level - (long ? overall(d.x, d.sr) : punch(d.x, d.sr))) / 20));
  for (let i = 0; i < d.x.length; i++) {
    const v = d.x[i] * k,
      a = Math.abs(v);
    d.x[i] = a > knee ? Math.sign(v) * (knee + (top - knee) * Math.tanh((a - knee) / (top - knee) / 1.5)) : v;
  }
}
export function bakeCard(card: Card, name: string, take = 0, sr = RATE, long = card.long ?? 0): Baked {
  const d = tape(sr, 12, hash(name + take)),
    dur = card.make(d, long);
  if (!card.loop) {
    d.x = d.x.slice(0, Math.min(d.x.length, Math.round((dur + 0.03) * sr)));
    const out = Math.min(d.x.length, Math.round(0.012 * sr));
    settle(d, card.level);
    for (let i = 0; i < out; i++) d.x[d.x.length - 1 - i] *= i / out;
  } else settle(d, card.level, true);
  return { x: d.x, sr };
}
export const bakeSound = (name: string, take = 0, sr = RATE, long?: number) => (bank[name] ? bakeCard(bank[name], name, take, sr, long) : null);
/** One note of an instrument, at the pitch it is really made at (instruments.ts `nearest`). */
export function bakeNote(name: string, at: number, take = 0): Baked | null {
  const inst = instruments[name];
  if (!inst) return null;
  const d = tape(inst.rate, 9, hash(name + at + take)),
    dur = inst.make(d, hz(at));
  if (!inst.held) d.x = d.x.slice(0, Math.round((dur + 0.03) * d.sr));
  // Drums are flattened a little: louder for the same height, and they can be heard on a telephone.
  settle(d, inst.level, inst.held, 0.5);
  if (!inst.held) for (let i = 0, n = Math.round(0.02 * d.sr); i < n; i++) d.x[d.x.length - 1 - i] *= i / n;
  return { x: d.x, sr: d.sr };
}
export function bakeBed(name: string): Baked | null {
  const b = beds[name];
  if (!b) return null;
  const d = tape(b.rate, 20, hash(name));
  b.make(d);
  settle(d, b.level, true);
  return { x: d.x, sr: d.sr };
}
