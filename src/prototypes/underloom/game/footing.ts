/** Ground one can be sent to, or leave something on, without coming to harm. */
import * as T from 'three';
import type { Solids } from './solids';
import { SURFACES } from './surfaces';
import type { V3 } from './types';

const down = new T.Vector3(0, -1, 0),
  v = new T.Vector3(),
  q = new T.Vector3(),
  way = new T.Vector3();
/** How far from anything that hurts a thing has to lie, for somebody to fetch it from any side of it and not be touched. */
export const CLEAR = 1.9;

/** The dry, level, harmless ground under a point, if there is any. Nothing that moves counts. */
export function firm(solids: Solids, p: V3, fall = 1.2): V3 | null {
  const h = solids.ray(v.copy(p).setY(p.y + 0.6), down, fall + 0.6);
  if (!h || h.mover || h.normal.y < 0.8 || SURFACES[h.surface].hurt) return null;
  q.copy(h.point).y += 0.25;
  return solids.zone('water', q) || solids.zone('hurt', q) ? null : h.point.clone();
}
/** Enough of it to put something down on. */
export function broad(solids: Solids, p: V3): boolean {
  for (const [x, z] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) {
    const h = solids.ray(v.set(p.x + x, p.y + 0.5, p.z + z), down, 1);
    if (!h || h.mover) return false;
  }
  return true;
}
/** Does nothing hurt within `r` of somebody's knees here? */
export const calm = (solids: Solids, p: V3, r = CLEAR) => !solids.harm(q.copy(p).setY(p.y + 0.5), r);

/**
 * The nearest good ground round `from` that a body can be thrown to: in one arc, over whatever hurts, and nothing in the way. `lean`: which way
 * would be best, if it makes little difference.
 */
export function refuge(solids: Solids, from: V3, lean: V3, o: { r: number; h: number; far?: number; clear?: number }): V3 | null {
  let best: V3 | null = null,
    least = Infinity;
  for (let d = 1.2; d <= (o.far ?? 8) && d - 1 < least; d += 0.6)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      way.set(Math.sin(a), 0, Math.cos(a));
      const at = firm(solids, v.copy(from).addScaledVector(way, d).setY(from.y + 0.4).clone(), 9);
      if (!at) continue;
      const cost = d + Math.max(0, from.y - at.y) * 0.35 - way.dot(lean) * 0.8;
      if (cost >= least || !broad(solids, at) || !calm(solids, at, o.clear ?? 1.1) || !solids.fits(q.copy(at).setY(at.y + 0.05), o.r, o.h)) continue;
      // Nothing between, at the waist or over the head, on the way up and over; and a low thing only if it does no harm.
      if ([0.9, 1.9].some((y) => solids.ray(q.copy(from).setY(from.y + y), way, d + o.r))) continue;
      const low = solids.ray(q.copy(from).setY(from.y + 0.35), way, d);
      if (low && SURFACES[low.surface].hurt) continue;
      least = cost;
      best = at;
    }
  return best;
}
