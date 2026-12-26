/**
 * How the great ones say what is coming. The gesture says what to do about it and is the same for all of them; whose throat it comes out of says who it is.
 *
 *   jump     one smooth slide upwards, unbroken                            the floor is about to be no place to be
 *   duck     a slide downwards that flutters, faster and faster            something is coming round overhead
 *   away     knocks on one note, closer and closer together                it is coming here; don't be here
 *   behind   a breath filling, no note and no beat in it                   it faces you, and shouldn't
 *   close    two notes far apart, sliding into one                      the only place without any is at its feet
 *   beat     a steady pull, a tock, and a held shiver                      strike between the tock and the end
 *
 * All of them begin at once and nearly as loud as they get, because half a second is all there is; and all of them stop dead just before the blow, `HUSH` seconds
 * early, so that the silence is the last warning. A blow that costs two hearts has the same gesture an octave down, twice, with weight under it.
 * They are made at the very length of the move (Card.long): slowed down for somebody who has asked for time, they are longer and not lower.
 */
import { air, creak, grains, type Tape } from '../dsp.ts';
import { card, type Card } from './kit.ts';

export type Way = 'jump' | 'duck' | 'away' | 'behind' | 'close' | 'beat';
/** Silence before the blow, seconds. */
export const HUSH = 0.07;
type Curve = (u: number) => number;
/** What a body can do with itself. `k` is how high, against its usual note. All loudness is about 1 at `g` 1. */
export interface Throat {
  /** One note becoming another, unbroken. */
  slide(d: Tape, t: number, dur: number, k: Curve, g: Curve): void;
  knock(d: Tape, t: number, k: number, g: number, gap: number): void;
  /** Not a note. */
  breath?(d: Tape, t: number, dur: number, k: number, g: Curve): void;
  /** Only needed for 'beat'. */
  tock?(d: Tape, t: number, k: number, g: number): void;
  /** Under a blow of two hearts. */
  weight?(d: Tape, t: number, dur: number, g: Curve): void;
  /** How far its peaks are pushed into the ceiling, for a voice that is all peaks and would drown in its own fight's music. 1 and less: not at all. */
  press?: number;
}
export interface Warn {
  way: Way;
  /** Usual length, s. The fight says how long it really has to be. */
  long: number;
  /** Against its usual note, so that two moves answered alike aren't one move. */
  k?: number;
  /** The slide's end over its beginning, for 'jump'; upside down for 'duck'. */
  far?: number;
  /** Seconds before the blow from which it can be beaten back. Something else can be the first answer: then the knocks are done before it, and the tock comes after them. */
  beat?: number;
  /** Two hearts. */
  heavy?: boolean;
  /**
   * From where, for what is answered by not being there: what is heard between one knock and the next. Down from `above`: it trickles. `past`, on its way
   * by: it swings there and back. `along` the floor: it drags. From `below`: it bubbles up. Out of a clear sky, a `spark`: it crackles.
   */
  comes?: 'above' | 'past' | 'along' | 'below' | 'spark';
  /** What it does meanwhile that is loud enough to be heard: air going in, a fire coming up. Always under the gesture. */
  with?(d: Tape, dur: number): void;
  /** Two hands to every knock, not quite together: still one knock, or the closing up couldn't be counted. */
  pairs?: boolean;
}
/** Dead stop: 12 ms down, and then nothing. */
export function stop(d: Tape, t: number) {
  const n = Math.round(0.012 * d.sr),
    i0 = Math.round(t * d.sr) - n;
  for (let i = Math.max(0, i0); i < d.x.length; i++) d.x[i] *= Math.max(0, 1 - (i - i0) / n);
}
/** Trembling between 1 and 1 - depth, from `a` to `b` times a second over `dur`. */
export const shiver = (a: number, b: number, depth: number, dur: number): Curve => (u) => 1 - depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * dur * (a * u + ((b - a) * u * u) / 2)));

/**
 * What fills a gap. It is even, and well under the knocks, which are what one counts; and it thins out as they close up: the first half says from where, the
 * second half when.
 */
const between: Record<NonNullable<Warn['comes']>, (d: Tape, t: number, gap: number, i: number, g: number) => void> = {
  // Dust and bits.
  above: (d, t, gap, _, g) => grains(d, t, { dur: gap, rate: [150, 150], f: [4200, 2600], spread: 0.4, q: 3, gain: [0.5 * g, 0.5 * g], len: 0.012, loose: 0.6 }),
  // One way higher, the other way lower.
  past: (d, t, gap, i, g) => air(d, t, { f0: i % 2 ? 1500 : 480, f1: i % 2 ? 480 : 1500, q: 1.6, dur: gap, gain: 0.42 * g, up: 0.02, down: 0.02 }),
  below: (d, t, gap, i, g) => grains(d, t, { dur: gap, rate: [60, 60], f: [170 + 14 * i, 210 + 14 * i], spread: 0.2, gain: [0.17 * g, 0.17 * g], len: 0.05, loose: 0.7, sort: 'bubble' }),
  spark: (d, t, gap, _, g) => grains(d, t, { dur: gap, rate: [70, 110], f: [5200, 6400], spread: 0.3, q: 5, gain: [0.6 * g, 0.7 * g], len: 0.005, loose: 1 }),
  along: (d, t, gap, _, g) => creak(d, t, { dur: gap, rate: [75, 48], f: [900, 1400, 2100], gain: 0.34 * g, up: 0.02, down: 0.02 }),
};

export const gesture = (who: Throat, w: Warn): Card['make'] => (d, long) => {
  const end = Math.max(0.2, long - HUSH),
    k = (w.k ?? 1) * (w.heavy ? 0.5 : 1),
    far = w.far ?? 2.6,
    at = long - (w.beat ?? 0.26),
    // Now: a tock, by far the loudest thing in it, and it holds itself, shivering, to the end.
    now = (k: number, g: number) => {
      const f = shiver(26, 26, 0.7, end - at);
      who.tock!(d, at, k, g);
      who.slide(d, at + 0.02, end - at - 0.02, () => k * 1.5, (u) => 0.5 * f(u));
    };
  if (w.way === 'jump') {
    // Slow to begin with and steep at the end: one hears where it is going.
    const up: Curve = (u) => far ** (u * u * 0.65 + u * 0.35),
      g: Curve = (u) => 0.62 + 0.38 * u;
    who.slide(d, 0, end, (u) => k * up(u), g);
    if (w.heavy) (who.slide(d, 0, end, (u) => k * 1.5 * up(u), (u) => 0.6 * g(u)), who.weight?.(d, 0, end, g));
  } else if (w.way === 'duck') {
    const f = shiver(5, 17, 0.85, end);
    who.slide(d, 0, end, (u) => k * far ** (1 - u) * 0.8, (u) => (0.72 + 0.28 * u) * f(u));
  } else if (w.way === 'away') {
    // Each gap is three quarters of the last, down to where they would run together.
    const r = 0.76,
      n = end > 0.75 ? 8 : 6,
      // What can be beaten back as well has done with its knocks before the tock.
      last = w.beat ? at - 0.12 : end - 0.05,
      first = (last * (1 - r)) / (1 - r ** (n - 1));
    for (let i = 0, t = 0, gap = first; i < n; i++, t += gap, gap *= r) {
      const g = 0.88 + (0.12 * i) / (n - 1);
      who.knock(d, t, k, g, gap);
      if (w.pairs) who.knock(d, t + 0.026, k * 1.5, g * 0.6, gap * 0.7);
      // The weight comes down with every knock and is gone before the next, or one couldn't count them.
      if (w.heavy) who.weight?.(d, t, Math.max(0.05, gap * 0.8), (u) => 0.8 * (1 - u) ** 2);
      if (w.comes && i < n - 1) between[w.comes](d, t, gap, i, 1 - 0.8 * (i / (n - 2)));
    }
    if (w.beat) now(k * 2, 1.2);
  } else if (w.way === 'behind') {
    who.breath!(d, 0, end, k, (u) => 0.55 + 0.45 * u);
  } else if (w.way === 'close') {
    // From above and from below, and by the end there is only one of them.
    const near: Curve = (u) => (w.far ?? 2) ** ((1 - u) ** 0.8),
      g: Curve = (u) => 0.75 + 0.25 * u;
    who.slide(d, 0, end, (u) => k * near(u), g);
    who.slide(d, 0, end, (u) => k / near(u), g);
  } else {
    who.slide(d, 0, at - 0.03, () => k, (u) => 0.5 + 0.05 * u);
    now(k, 1.2);
  }
  w.with?.(d, end);
  stop(d, end);
  return long;
};
/** The whole card. The last thing to give way when too much is going on, and one version only: a warning is learnt. */
export const warns = (who: Throat, w: Warn, o: Partial<Card> = {}) => card(-12, gesture(who, w), { rank: 9, tell: true, loose: 0, takes: 1, reach: 60, long: w.long, way: w.way, ...o });
