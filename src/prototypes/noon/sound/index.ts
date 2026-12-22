/** Placeholder until the real thing lands. */
import type { Day } from '../time';

export interface SoundFrame {
  hour: number;
  /** Signed change in hour since last frame. */
  dHour: number;
  day: Day;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** 0 standing, 1 walking, about 1.8 running. */
  pace: number;
  /** What is underfoot: land, solid, shadow, sea or air. */
  on: string;
  dt: number;
  time: number;
  /** Ids of the moments found so far, in the order found. */
  found: string[];
  /** Untouched red balls near the player. heat: 0–1, how nearly your shadow reaches it. */
  orbs: { x: number; y: number; z: number; heat: number; moment: boolean }[];
}
export interface Sound {
  /** Call from a tap or key handler. Safe to call again. */
  start(): void;
  setOn(on: boolean): void;
  setPaused(paused: boolean): void;
  update(f: SoundFrame): void;
  /** Point sounds by name; unknown names are ignored. */
  play(name: string, x: number, y: number, z: number, gain?: number, pitch?: number): void;
  /** One of the thirteen was just found. */
  moment(id: string): void;
  /** Crossing midnight into another day. */
  cross(day: Day): void;
}
export function createSound(_signal: AbortSignal): Sound {
  return { start() {}, setOn() {}, setPaused() {}, update() {}, play() {}, moment() {}, cross() {} };
}
