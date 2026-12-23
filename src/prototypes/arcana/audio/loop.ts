// Moments of a picture's loop, 0–1. Compared as they are, never by a difference: `(at - was + 1) % 1` rounds, and an event
// that lay exactly on a frame could fall between two of them.

/** Any number as a moment of the loop: always at least 0 and below 1. */
export const moment = (x: number): number => ((x % 1) + 1) % 1;

/** Whether `at` lies in the stretch from `from` up to, but not including, `to`; the stretch may run over the end of the loop. */
export const between = (at: number, from: number, to: number): boolean => (from <= to ? at >= from && at < to : at >= from || at < to);

/** A stretch as a recipe gives it, put in terms `between` understands: `[0.9, 1.1]` is `[0.9, 0.1]`, and a whole loop or more is all of it. */
export const stretch = ([from, to]: readonly [number, number]): readonly [number, number] => (to - from >= 1 ? [0, 1] : [moment(from), moment(to) || 1]);
