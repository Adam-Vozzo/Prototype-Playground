import * as T from 'three';
import { clamp, UP } from './pose';

/**
 * The Crook's strokes. The hook sweeps clockwise seen from the plane's `up` (UP rolled about the way Ravel faces),
 * from `from` to `to` radians either side of straight ahead, and passes straight ahead at `hitAt`.
 */
export interface Stroke {
  roll: number;
  from: number;
  to: number;
  /** Seconds the hook takes to cross, and how sharply it starts. */
  time: number;
  snap: number;
  /** Fist's distance from the middle of the chest, and how far down the shaft it holds. */
  arm: number;
  choke: number;
  both: boolean;
  /** How far it carries on once spent. */
  drift: number;
  /** The foot that steps into it: 0 left, 1 right. */
  lead: number;
  /** Straight out from the hip instead of round. */
  thrust?: boolean;
  /** The whole body goes round with it. */
  spin?: boolean;
}
export const strokes: Record<'slash1' | 'slash2' | 'slash3' | 'rise', Stroke> = {
  slash1: { roll: Math.PI - 0.35, from: 2.1, to: -2.2, time: 0.15, snap: 2.2, arm: 0.3, choke: 0.14, both: false, drift: 0.2, lead: 0 },
  slash2: { roll: -0.4, from: 2.2, to: -2.1, time: 0.15, snap: 2.2, arm: 0.3, choke: 0.14, both: false, drift: 0.2, lead: 1 },
  slash3: { roll: 1.4, from: 2.5, to: -0.62, time: 0.13, snap: 1.6, arm: 0.31, choke: 0.3, both: true, drift: 0, lead: 0 },
  rise: { roll: -1.5, from: 2.0, to: -2.3, time: 0.19, snap: 2.1, arm: 0.31, choke: 0.18, both: false, drift: 0.2, lead: 1 },
};
const FORWARD = new T.Vector3(0, 0, 1);

/** Angle of the hook `t` seconds into a stroke, in radians from straight ahead. */
export function sweep(s: Stroke, t: number, hitAt: number) {
  // Share of the time spent getting to straight ahead: 1 - (1 - k)^snap = from / (from - to).
  const mid = 1 - Math.pow(s.to / (s.to - s.from), 1 / s.snap);
  const start = hitAt - mid * s.time;
  const k = clamp((t - start) / s.time);
  // A little wind-up before, a slow drift after.
  const before = clamp((start - t) / 0.05) * 0.18,
    after = clamp((t - start - s.time) / 0.25) * s.drift;
  return s.from + (s.to - s.from) * (1 - Math.pow(1 - k, s.snap)) + before - after;
}
/** Direction of the hook at an angle, and the way it is travelling, facing +Z. */
export function blade(s: Stroke, angle: number, dir: T.Vector3, travel: T.Vector3) {
  const up = travel.copy(UP).applyAxisAngle(FORWARD, s.roll);
  dir.copy(FORWARD).applyAxisAngle(up, angle);
  return travel.cross(dir).negate();
}
