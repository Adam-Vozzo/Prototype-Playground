import * as T from 'three';
import type { Entity, Move, Player, V3 } from '../game/types';
import type { Loom } from '../game/game';
import type { Tuned } from '../game/tuning';
import type { Mover } from '../game/solids';
import type { Hero } from './hero';

/** The figure is modelled 1.35 m tall and stands in the world at this much of it: small, so that the world is big. */
export const SIZE = 0.8;
/** Body sizes, metres. */
export const STAND = 1.35 * SIZE,
  LOW = 0.8 * SIZE, // crouching and sliding
  HANG = 1.35 * SIZE, // hands above feet on a ledge
  REACH = 1.5 * SIZE; // hands above feet on a bar

/** Private state the hero's parts share. Others only ever see `Player`. */
export interface Me {
  p: Player;
  g: Loom;
  hero: Hero;
  t: Tuned;
  /** Camera heading this step. */
  view: number;
  /** Seconds since these were last true. */
  since: { ground: number; wall: number; hit: number; jump: number; escape: number; dash: number };
  /** Normal of the wall last touched, for late wall jumps. */
  lastWall: V3;
  /** Moving solid the hero is standing on or holding. */
  ride: Mover | null;
  /** Rising on a jump whose height the player still controls. */
  rising: boolean;
  /** Turns on the bias left before the next foothold: player/turn.ts. */
  turns: number;
  /** Speed the last of them went off at, until it is only a run again; 0 when it is. */
  flung: number;
  airDash: boolean;
  /** Highest point since leaving the ground. */
  peak: number;
  /** Seconds left in which steering is weak (after a wall jump). */
  carried: number;
  /** Seconds left of not being able to act. */
  stun: number;
  /** Seconds left before a ledge, bar or water can be taken again. */
  regrab: number;
  frozen: boolean;
  /** Speed multiplier while attacking, carrying, wading... rebuilt every step. */
  slow: number;
  safe: { pos: V3; yaw: number };
  /** The wind here, or the current, m/s: player/weather.ts, with what is worn already allowed for. */
  flow: V3;
  to(move: Move): void;
  notion(id: string): number;
  /** Has this stitch been learned? The ids are in world/plan/stitches.ts. */
  knows(id: string): boolean;
  /** Tried something not learned yet: the hand goes to where it would be, and finds nothing. */
  fumble(id: string, to?: V3 | null): void;
  /** Turn the body toward a heading. */
  face(yaw: number, dt: number, rate?: number): void;
  noise(radius: number, kind: string): void;
  /** Stop everything the hands are doing. */
  drop(): void;
}

export const UP: V3 = new T.Vector3(0, 1, 0);
export const DOWN: V3 = new T.Vector3(0, -1, 0);
export const headingOf = (v: V3) => Math.atan2(v.x, v.z);
export const ahead = (yaw: number, out: V3) => out.set(Math.sin(yaw), 0, Math.cos(yaw));
/** Smallest turn from a to b. */
export const turnTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
export const toward = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const flat = (v: V3) => Math.hypot(v.x, v.z);
/** Kilograms, guessed from size when a thing doesn't say. */
export const massOf = (e: Entity) => e.mass ?? e.radius * e.radius * e.height * 420;
