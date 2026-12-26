/**
 * The stroke. Everything in the Reed that moves goes by this one count, which is the game's own clock, so that two rooms seen through a door keep time.
 * The comb stands back, shivers, comes forward, beats, stays, and goes back; and it takes a little less long about it in every room.
 *
 *   stroke(r, seconds)   the count for one room; `.on(f)` runs every step with where the comb is, 0 back, 1 beaten up
 */
import * as T from 'three';
import type { Mason } from '../../../areas/mason';
import type { V3 } from '../../../game/types';
import type { P3, Room } from '../../types';

export type Part = ReturnType<Mason['part']>;
export const ease = (u: number) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};
/** Shares of a stroke: it stands back until SHY, gathers, comes forward till BLOW, stays till LET, and is back by the end. */
export const SHY = 0.46,
  GO = 0.54,
  BLOW = 0.6,
  LET = 0.8;

export interface Beat {
  /** 0..1 through the stroke. */
  readonly u: number;
  /** 0 back, 1 beaten up. */
  readonly k: number;
  readonly long: number;
  on(f: (k: number, dt: number, u: number) => void): void;
  /** At the blow itself. */
  blow(f: () => void): void;
}
export function stroke(r: Room, long: number, o: { loud?: number; at?: V3 } = {}): Beat {
  const { game: g } = r,
    each: ((k: number, dt: number, u: number) => void)[] = [],
    blows: (() => void)[] = [],
    loud = o.loud ?? 1;
  const beat = { u: 0, k: 0, long, on: (f: (typeof each)[0]) => void each.push(f), blow: (f: () => void) => void blows.push(f) };
  r.every((dt) => {
    // The row behind the door may still be awake in the silent Shed.
    const sounding = loud && g.area.room === r.id;
    const was = beat.u,
      u = (beat.u = (g.time / long) % 1);
    beat.k = u < SHY ? 0 : u < GO ? Math.sin(((u - SHY) / (GO - SHY)) * Math.PI * 6) * 0.012 : u < BLOW ? ((u - GO) / (BLOW - GO)) ** 2 : u < LET ? 1 : 1 - ease((u - LET) / (1 - LET));
    if (sounding && was < SHY && u >= SHY) g.sound.play('chain', o.at ?? null, { gain: 0.18 * loud, pitch: 0.6 });
    if (sounding && was < GO && u >= GO) g.sound.play('reed.swish', o.at ?? null, { gain: 0.5 * loud });
    if (was < BLOW && u >= BLOW) {
      if (sounding) {
        g.sound.play('beat', o.at ?? null, { gain: 0.4 * loud, pitch: 0.8 });
        g.shake(0.07 * loud);
      }
      // What is loose in the air goes with it.
      const p = g.player.pos;
      for (const q of [-3, 0, 3]) g.fx.burst('lint', new T.Vector3(p.x + q * 1.4, p.y + 2 + Math.abs(q) * 0.4, p.z - 3), { count: 4, color: 0xffffff, speed: 3, dir: new T.Vector3(0, 0.1, 1) });
      for (const f of blows) f();
    }
    for (const f of each) f(beat.k, dt, u);
  });
  return beat;
}
/** A mark in the room's own numbers. */
export function local(r: Room, m: { at: V3 }): P3 {
  const o = r.p(0, 0, 0);
  return [m.at.x - o.x, m.at.y - o.y, m.at.z - o.z];
}
/** Put a part at a place of the room and go on moving it from there: returns what sets it, in the room's own numbers. */
export function moving(r: Room, part: Part, x: number, y: number, z: number, yaw = 0) {
  r.m.place(part, x, y, z, yaw);
  const o = r.p(0, 0, 0),
    p = new T.Vector3();
  return (a: number, b: number, c: number) => void part.node.position.copy(p.set(o.x + a, o.y + b, o.z + c));
}
