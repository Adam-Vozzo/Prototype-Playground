import * as T from 'three';
import type { Mason } from '../areas/mason';
import { mists, type Mist } from './air';

/**
 * A box of thicker air: a sump full of fog, the damp over a pond, dust under a floor. Everything drawn through it is
 * hidden by how much of it lies in between, so it needs no geometry and has no edge. Coordinates like `m.box`.
 * `amount` is how much a metre of it hides (0.05 thin, 0.3 soup). `amount` and `color` can change while playing.
 */
export function mist(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, color: number, amount: number): Mist {
  const box = new T.Box3();
  for (const i of [-0.5, 0.5]) for (const j of [0, 1]) for (const k of [-0.5, 0.5]) box.expandByPoint(m.world(x + w * i, y + h * j, z + d * k));
  const it: Mist = { box, color: new T.Color(color), amount };
  (m.mists ?? mists).push(it);
  return it;
}
