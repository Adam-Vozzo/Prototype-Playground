/** Settings the interface looks after, all optional: unset means as it always was. */
import type { Binds } from '../game/input';

export interface Prefs {
  /** Type size, 1 .. 1.6. */
  text?: number;
  /** How much of the camera's shaking to keep, 0 .. 1. `shake` off is none. */
  shakeBy?: number;
  /** Where the keys and the pad's buttons have been moved to, and which holds are taps instead. */
  binds?: Binds;
  /** Sounds that matter are also shown: bells, the Toll, something behind you. */
  bells?: boolean;
  /** Warnings carry a shape as well as a colour. */
  marks?: boolean;
  /** Help. `hurt`: share of damage taken. `beat`: how long the Beat waits, times. `breath`: how long air lasts, times. */
  assist?: { hurt?: number; beat?: number; breath?: number };
}
