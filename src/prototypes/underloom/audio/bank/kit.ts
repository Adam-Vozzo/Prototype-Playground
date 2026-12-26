import type { Tape } from '../dsp.ts';
import { pluck } from '../dsp.ts';

/** Where a sound goes: `hero` and `world` are the same mix, bells ride over everything, `ui` has no place and no echo. */
export type Bus = 'world' | 'hero' | 'bell' | 'ui' | 'voice';
export interface Card {
  /** Makes it, from the start of the tape; returns how long it is. `long`: how long it has been asked to be, for one with a `long` of its own. */
  make: (d: Tape, long: number) => number;
  /** Seconds it is meant to last. It is made anew for every length the caller asks for (`lasts`), so that its shape fits and its pitch doesn't move. */
  long?: number;
  /** How loud it seems at arm's length, dB (loud.ts `punch`). The oven sets it exactly, so numbers inside `make` are only a balance. */
  level: number;
  /** Different versions, so that it never comes twice the same. */
  takes: number;
  /** Pitch wanders by this much from one play to the next. Bells are tuned, so 0. */
  loose: number;
  /** Metres to silence. */
  reach: number;
  bus: Bus;
  /** Who gives way when too much is going on: 0 first .. 9 never. */
  rank: number;
  /** A warning: the music steps back while it sounds. */
  tell?: boolean;
  /** What a great opponent's warning tells one to do (warn.ts). tools/underloom/listen/fights.mjs holds it against the move. */
  way?: string;
  /** For a loop that is heard for minutes: how far its loudness, pitch and brightness wander, 0..1, never the same way twice (stray.ts). */
  stray?: number;
  /** Goes round and round: `make` returns the length of the loop. */
  loop?: boolean;
}
export type Shelf = Record<string, Card>;
export type Make = Card['make'];

export const card = (level: number, make: Make, o: Partial<Card> = {}): Card => ({ make, level, takes: 2, loose: 0.05, reach: 42, bus: 'world', rank: 4, ...o });
/** Kinds of thing, by how loud they should be against each other. */
export const idle = (make: Make, o: Partial<Card> = {}) => card(-29, make, { rank: 1, reach: 30, takes: 3, ...o });
export const alert = (make: Make, o: Partial<Card> = {}) => card(-20, make, { rank: 6, ...o });
export const tell = (make: Make, o: Partial<Card> = {}) => card(-14.5, make, { rank: 8, tell: true, loose: 0.02, reach: 50, ...o });
export const hurt = (make: Make, o: Partial<Card> = {}) => card(-19, make, { rank: 5, takes: 3, ...o });
export const death = (make: Make, o: Partial<Card> = {}) => card(-17, make, { rank: 7, takes: 1, ...o });
export const act = (make: Make, o: Partial<Card> = {}) => card(-20, make, { rank: 5, ...o });
export const loop = (level: number, make: Make, o: Partial<Card> = {}) => card(level, make, { takes: 1, loose: 0, loop: true, rank: 3, ...o });

/** A plucked thread in one breath. */
export const thread = (d: Tape, t: number, f: number, gain: number, dur = 1.6, dark = 0.5) => pluck(d, t, f, { gain, dur, dark });
export const pick = <V>(d: Tape, list: V[]) => list[(d.rand() * list.length) | 0];
