/** Which thing in a card's world a finger is on. */
import type { Diorama, SpotOnScreen } from '../contracts';

/** Nothing is harder to hit than this, in px from its middle; and a near miss still counts. */
const LEAST = 24, NEAR = 18;

/** Index into `d.notes.notes`, or −1. `x`, `y` in px on a screen of `w` × `h`, over the last picture drawn. */
export function noteAt(d: Diorama, x: number, y: number, w: number, h: number): number {
  let near = -1, best = NEAR;
  for (const [i, n] of d.notes.notes.entries()) for (const spot of n.spots) {
    const s = d.locate(spot);
    if (!s.seen) continue;
    const off = miss(s, x, y, w, h);
    if (off <= 0) return i;
    if (off < best) [near, best] = [i, off];
  }
  return near;
}
/** Which of a note's places to ring: the one nearest to the finger or, without a finger, the first that can be seen. */
export function spotOf(d: Diorama, i: number, w: number, h: number, at?: { x: number; y: number }): number {
  let pick = 0, best = Infinity;
  for (const [k, spot] of d.notes.notes[i].spots.entries()) {
    const s = d.locate(spot);
    if (!s.seen) continue;
    if (!at) return k;
    const off = miss(s, at.x, at.y, w, h);
    if (off < best) [pick, best] = [k, off];
  }
  return pick;
}
/** Px outside the ellipse, about; 0 or less is inside. */
function miss(s: SpotOnScreen, x: number, y: number, w: number, h: number): number {
  const rx = Math.max(LEAST, s.rx * w), ry = Math.max(LEAST, s.ry * h), k = Math.hypot((x - s.x * w) / rx, (y - s.y * h) / ry);
  return (k - 1) * Math.min(rx, ry);
}
