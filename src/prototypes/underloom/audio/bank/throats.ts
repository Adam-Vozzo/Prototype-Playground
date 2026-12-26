/** What the great opponents' throats are made of, and how one of them is put together: `foe`. */
import { Biquad, drive, sieve, type Tape } from '../dsp.ts';
import { dials } from './dials.ts';
import type { Card, Shelf } from './kit.ts';
import { warns, type Throat, type Warn } from './warn.ts';

export type Curve = (u: number) => number;
export const TAU = Math.PI * 2;
/** Partials that slide together. `parts`: [times the note, loudness]. */
export function slide(d: Tape, t: number, dur: number, f: Curve, g: Curve, parts: readonly (readonly [number, number])[]) {
  const i0 = Math.round(t * d.sr),
    n = Math.min(d.x.length - i0, Math.round(dur * d.sr)),
    ph = parts.map(() => d.rand() * TAU),
    edge = 0.012 * d.sr;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      w = (TAU * f(u)) / d.sr;
    let y = 0;
    for (let k = 0; k < parts.length; k++) y += Math.sin((ph[k] += w * parts[k][0])) * parts[k][1];
    d.x[i0 + i] += y * g(u) * Math.min(1, i / edge, (n - i) / edge);
  }
}
/** Rope under load: it catches and slips `rate` times a second, and what it is wound round answers at `f`, which moves. */
export function strain(d: Tape, t: number, dur: number, f: Curve, g: Curve, rate: Curve, q = 11) {
  const i0 = Math.round(t * d.sr),
    n = Math.min(d.x.length - i0, Math.round(dur * d.sr)),
    box = [1, 1.62, 2.43].map((k) => ({ k, b: new Biquad() })),
    edge = 0.012 * d.sr;
  let next = 0,
    hit = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (i % 32 === 0) for (const { k, b } of box) b.set('bandpass', f(u) * k, q, d.sr);
    if (i >= next) ((hit = 0.65 + 0.35 * d.rand()), (next = i + (d.sr / rate(u)) * (0.9 + 0.2 * d.rand())));
    let y = 0;
    for (const { k, b } of box) y += b.run(hit) / k ** 0.6;
    hit *= 0.86;
    d.x[i0 + i] += y * g(u) * 3 * Math.min(1, i / edge, (n - i) / edge);
  }
}
/**
 * A whole opponent: `boss.<id>.*`. A warning for each of `moves`, out of its throat, and its other `words`; all of it as its line in dials.ts says.
 * For the words the pitch is turned by letting time run slower, so that bigger is slower as well; what has a length to keep, keeps it.
 */
export function foe(id: string, who: Throat, moves: Record<string, Warn>, words: Shelf, o: Partial<Card> = {}): Shelf {
  const { high, loud, dark, grit } = dials[id],
    out: Shelf = {},
    after = (d: Tape) => {
      if (grit > 0) drive(d, 1 + grit);
      if (dark < 15000) sieve(d, 'lowpass', dark);
    },
    tuned: Throat = {
      ...who,
      slide: (d, t, dur, k, g) => who.slide(d, t, dur, (u) => high * k(u), g),
      knock: (d, t, k, g, gap) => who.knock(d, t, high * k, g, gap),
      breath: who.breath && ((d, t, dur, k, g) => who.breath!(d, t, dur, high * k, g)),
      tock: who.tock && ((d, t, k, g) => who.tock!(d, t, high * k, g)),
    };
  const put = (name: string, card: Card, make: Card['make']) =>
    (out[`boss.${id}.${name}`] = {
      ...card,
      level: card.level + loud,
      make(d, long) {
        const dur = make(d, long);
        after(d);
        return dur;
      },
    });
  for (const [name, w] of Object.entries(moves)) {
    const card = warns(tuned, w, o);
    put(name, card, (d, long) => {
      const dur = card.make(d, long);
      if (who.press) {
        const peak = d.x.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
        for (let i = 0; i < d.x.length; i++) d.x[i] /= peak;
        // Hardly, where a tock has to stand out over the rest.
        drive(d, w.beat ? Math.min(who.press, 1.2) : who.press);
      }
      return dur;
    });
  }
  for (const [name, card] of Object.entries(words)) put(name, card, high === 1 ? card.make : (d, long) => card.make({ ...d, sr: d.sr / high }, long * high) / high);
  return out;
}
/** Under anything that costs two hearts. */
export const low: NonNullable<Throat['weight']> = (d, t, dur, g) => slide(d, t, dur, (u) => 55 + 55 * u * u, (u) => 1.4 * g(u), [[1, 1], [2, 0.7], [3, 0.35], [4, 0.2]]);
