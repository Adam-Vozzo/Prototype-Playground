/**
 * DRAWN: more pencil on people from people.ts. The figure stays the library's; the scene adds Smith's folds, seams, laces and creases to
 * its parts, or draws a part its own way. For big robes cut to the card use cloth.ts.
 *
 *   const FOLD = 0x4d1b36, view = facing(POSE, PLACE, 'body');        // the side of the chest that shows
 *   const jerkin = (c: Clay) => {                                     // points: [degrees round from the front, height]
 *     inkOn(c, 9.6, FOLD, 0.62, [view + 3, 6.7], [view + 1, 13], [view + 2, 21]);
 *     inkOn(c, 9.6, FOLD, 0.5, [view - 20, 6.7], [view - 24, 8.4], [view - 23, 11.4]);
 *   };
 *   person(drawnOn(k, { '+p.body.s': jerkin, 'p.legL.s': thigh }, { 'p.body.s': { res: 3 } }), 'p', POSE, { ...PLACE, … });
 *
 * Every stroke is thick where it starts and runs dry. A few per garment, no two of one length, none side by side like a comb. `R` is
 * about 9.6 for a chest, 4.6 for an arm or a leg. Lines need `res` 2–3 to stay whole; it costs build time, so raise it only for that part.
 */
import { curve, type Clay, type P2, type V3 } from '../engine/clay';
import type { Kit } from '../engine/kit';
import type { Joint } from './figure';
import { spot, type Place, type Pose } from './people';

const RAD = Math.PI / 180;
/** Inks what is already there along a line on a flattened surface: `across` tells where a point lies sideways, height is y. Only in front of `z0`. */
export const inkLine = (c: Clay, ink: number, w: number, line: readonly P2[], across: (x: number, y: number, z: number) => number, z0 = -14): void => {
  const n = 7, path = line.map(([a, y]): V3 => [a, y, 0]), at = Array.from({ length: n + 1 }, (_, i) => curve(path, (i / n) * (path.length - 1))), ys = line.map((q) => q[1]), xs = at.map((q) => q[0]), x0 = Math.min(...xs) - 1.4, x1 = Math.max(...xs) + 1.4;
  c.tint(() => c.shape([-14, Math.min(...ys) - 1.4, z0, 14, Math.max(...ys) + 1.4, 14], (x, y, z) => {
    const X = across(x, y, z); let best = 9;
    if (X < x0 || X > x1) return Math.max(x0 - X, X - x1) + 0.4;
    for (let i = 0; i < n; i++) { const a = at[i], b = at[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((X - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), p = X - a[0] - dx * t, q = y - a[1] - dy * t; best = Math.min(best, Math.sqrt(p * p + q * q) - w * (1 - 0.85 * ((i + t) / n) ** 1.6)); }
    return best;
  }, ink));
};
/** The same round a limb about `R` thick: points [degrees round from the front, height], two at least. `w` = half its width where it starts. */
export const inkOn = (c: Clay, R: number, ink: number, w: number, ...p: P2[]): void => { const mid = p[1][0], m = R * RAD; inkLine(c, ink, w, p.map(([a, y]): P2 => [(a - mid) * m, y]), (x, _y, z) => (((Math.atan2(x, z) / RAD - mid + 900) % 360) - 180) * m); };
/** A kit to hand to `person`: its parts get more drawn on them (`+name`) or are drawn otherwise (`name`), and may take other settings (`res`, `turn`, …). */
export const drawnOn = (k: Kit, own: Record<string, (c: Clay) => void>, set: Record<string, Partial<Parameters<Kit['clay']>[1]>> = {}): Kit => Object.create(k, { clay: { value: (n: string, o: Parameters<Kit['clay']>[1], draw: (c: Clay) => void) => k.clay(n, { ...o, ...set[n] }, own[n] ?? ((c) => { draw(c); own[`+${n}`]?.(c); })) } });
/** Which side of a limb faces the viewer, in degrees round it. */
export const facing = (pose: Pose, place: Place, joint: Joint): number => { const z = (p: V3) => spot(pose, place, joint, p)[2] - spot(pose, place, joint)[2]; return Math.atan2(z([1, 0, 0]), z([0, 0, 1])) / RAD; };
