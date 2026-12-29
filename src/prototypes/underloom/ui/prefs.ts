/** Settings the interface looks after, all optional: unset means as it always was. */
import type { Binds } from '../game/input';

export interface Prefs {
  /** Automatic, Full or Light (look/picture.ts). */
  picture?: number;
  /** Type size, 1 .. 1.4. */
  text?: number;
  /** How much of the camera's shaking to keep, 0 .. 1. `shake` off is none. */
  shakeBy?: number;
  /** Less movement, whatever the device asks for. */
  still?: boolean;
  /** Where the keys and the pad's buttons have been moved to, and which holds are taps instead. */
  binds?: Binds;
  /** How loud bells are, and the interface, against everything else: 0 .. 1. */
  bells?: number;
  taps?: number;
  /** Bells are also drawn at the side they are heard from. On anyway while they are turned down: see `ringsShown`. */
  shown?: boolean;
  /** Help. `hurt`: share of damage taken. `breath`: how long air lasts, times. */
  assist?: { hurt?: number; breath?: number };
}
/** Bells are how this place gives warning, so nobody can turn them down and be left without. */
export const ringsShown = (s: Prefs & { sound: number }) => !!s.shown || s.sound * (s.bells ?? 1) < 0.4;
