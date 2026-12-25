/** Things several scenes want. */
import * as T from 'three';
import type { Entity, V3 } from '../../game/types';
import { person as body, type Person } from '../../people/people';
import type { Who } from '../../people/talk';
import type { Board } from '../scenes';
import type { Stage } from '../director';

/** Somebody who is only there for this. They can't be talked to, and go when it is over unless they've been seen to. */
export async function guest(s: Stage, b: Board, who: Who, at: string | V3, look?: string, yaw?: number): Promise<Person> {
  const p = typeof at === 'string' ? b.at(at) : at,
    e = await body(b.room.game, who, p, yaw ?? (typeof at === 'string' ? b.yaw(at) : 0), look);
  e.interact = undefined;
  s.finally(() => (e.gone = true));
  return e;
}
/** From behind one person's shoulder, over to another. */
export function over(from: Entity, to: V3, back = 2.4, side = 0.75, up = 0.35): V3 {
  const d = new T.Vector3().subVectors(to, from.pos).setY(0).normalize();
  return from.pos
    .clone()
    .addScaledVector(d, -back)
    .add(new T.Vector3(-d.z * side, from.height + up, d.x * side));
}
/** Walk somebody from where they are to there, at a pace. */
export async function walk(s: Stage, e: Entity, to: V3, pace = 1.3) {
  const from = e.pos.clone(),
    yaw = e.yaw,
    turn = Math.atan2(to.x - from.x, to.z - from.z) - yaw,
    d = Math.atan2(Math.sin(turn), Math.cos(turn));
  await s.over(from.distanceTo(to) / pace, (k) => {
    e.pos.lerpVectors(from, to, k);
    e.yaw = yaw + d * Math.min(1, k * 5);
  });
}
/** Turn to face something. */
export const face = (e: Entity, at: V3) => (e.yaw = Math.atan2(at.x - e.pos.x, at.z - e.pos.z));
export const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
