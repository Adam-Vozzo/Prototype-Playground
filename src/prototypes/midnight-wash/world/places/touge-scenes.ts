import type { Leg } from '../../core/leg';
import type { Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K, type Glows, type Mesher } from '../../paint/mesher';
import type { Ground } from './touge-ground';
import { above, limb, root } from './touge-plants';
import { INK, TIMBER } from './touge-props';

/** Maples at their height, brighter than any leaf elsewhere on the pass. */
export const RED: Rgb = [0.5, 0.075, 0.035], GOLD: Rgb = [0.52, 0.27, 0.045];
type P3 = [number, number, number];
type Build = (m: Mesher, glows: Glows, g: Ground, r: Rng, from: number, to: number, hill: -1 | 1) => Generator<void, void>;

/** A paper lantern hanging from p: black rims, a lit belly. */
function paper(m: Mesher, glows: Glows, [x, y, z]: P3, red: boolean, k = 1): void {
  const c: Rgb = red ? [0.95, 0.13, 0.04] : [1, 0.68, 0.34];
  m.use({ color: c, kind: K.PLAIN, glow: red ? 0.5 : 0.62 }); limb(m, [[x, y - 0.66 * k, z, 0.11 * k], [x, y - 0.52 * k, z, 0.22 * k], [x, y - 0.26 * k, z, 0.23 * k], [x, y - 0.1 * k, z, 0.12 * k]], 6);
  m.use({ color: INK, kind: K.PLASTER }); limb(m, [[x, y - 0.71 * k, z, 0.1 * k], [x, y - 0.64 * k, z, 0.12 * k]], 5); limb(m, [[x, y - 0.12 * k, z, 0.12 * k], [x, y - 0.02 * k, z, 0.08 * k]], 5);
  glows.add([x, y - 0.35 * k, z], red ? [0.55, 0.09, 0.03] : [0.6, 0.34, 0.13], 0.95 * k, 0.3);
}
/** A line of them from a to b, sagging. */
function strung(m: Mesher, glows: Glows, r: Rng, a: P3, b: P3, n: number, sag: number, lead: boolean): void {
  const at = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], N = 5; m.use({ color: INK, kind: K.WOOD });
  for (let i = 0; i < N; i++) limb(m, [[...at(i / N), 0.014], [...at((i + 1) / N), 0.014]], 3);
  for (let i = 0; i < n; i++) paper(m, glows, at((i + 0.5) / n), (i % 3 === 1) !== lead, r.range(0.92, 1.08));
}

/** The night of the shrine's festival, everybody gone home: lanterns along the wall and over the road. */
export const festival: Build = function* (m, glows, g, r, from, to, hill) {
  const { leg } = g, GAP = 16, p = [0, 0, 0], post = (s: number, side: -1 | 1): { x: number; y: number; z: number; low: number } => { const h = g.at(s, side, side === hill ? 1.1 : 0.75, p); root(s, side * (leg.at(s).half + 1), h, p[1]!); return { x: p[0]!, y: p[1]!, z: p[2]!, low: Math.max(p[1]! + 2.5, leg.at(s).y + 3.1) }; };
  for (let i = Math.ceil(from / GAP); i * GAP < to; i++) {
    const s = i * GAP, a = post(s, hill), over = i % 2 === 0, top = leg.at(s).y + 7.7; yield;
    m.use({ color: TIMBER, kind: K.WOOD, seed: 0.4 }); limb(m, [[a.x, a.y - 0.6, a.z, 0.09], [a.x, over ? top + 0.2 : a.low + 0.3, a.z, 0.07]], 5);
    if (over) { const b = post(s, -hill as -1 | 1); m.use({ color: TIMBER, kind: K.WOOD, seed: 0.4 }); limb(m, [[b.x, b.y - 1.2, b.z, 0.09], [b.x, top + 0.2, b.z, 0.07]], 5); m.near(...above(top)); strung(m, glows, r, [a.x, top, a.z], [b.x, top, b.z], 6, 0.35, true); yield; }
    if (s + GAP < to) { const n = post(s + GAP, hill); m.near(...above(a.low)); strung(m, glows, r, [a.x, a.low, a.z], [n.x, n.low, n.z], 6, 0.3, false); }
  }
};
/** A damp hollow, alive with fireflies. */
export const hollow: Build = function* (_m, glows, g, r, from, to, hill) {
  const p = [0, 0, 0]; let n = 0;
  for (let s = from; s < to; s += 0.5) {
    if (++n % 50 === 0) yield; const side = (r.chance(0.6) ? -hill : hill) as -1 | 1, out = 0.8 + Math.pow(r.next(), 1.6) * 16; if (out + 0.5 > g.limit(s, side)) continue; g.at(s, side, out, p);
    const k = r.chance(0.14) ? 2.2 : 1; glows.add([p[0]!, Math.max(p[1]!, g.leg.at(s).y - 3) + r.range(0.5, 4.2), p[2]!], [0.52, 0.85, 0.14], r.range(0.13, 0.24) * k, 0);
  }
};
/** A point far out over the valley. Level: the road's camber would drop it a street's height every few hundred metres. */
export const afar = (leg: Leg, s: number, d: number, h: number): number[] => { const p = leg.place(s, d, 0) as number[]; p[1] = leg.at(s).y + h; return p; };
/** The town below, lying on the valley floor: a main street all the way along, side streets thinning out into fields, a red lamp or two. */
export function* town(glows: Glows, g: Ground, r: Rng, from: number, to: number, mid: number, side: -1 | 1): Generator<void, void> {
  const p = [0, 0, 0]; let n = 0;
  const light = (s: number, out: number, up: number, size: number, c: Rgb): void => { if (out < 70 || out > g.limit(s, side) - 6 || s < from || s >= to) return; if (++n % 20 === 0) due = true; g.at(s, side, out, p); glows.add([p[0]!, p[1]! + up, p[2]!], c, size, 0); }; let due = false;
  const street = (s: number): number => 205 + 34 * Math.sin(s * 0.013 + mid) + 12 * Math.sin(s * 0.041);
  for (let s = Math.ceil(from / 3) * 3; s < to; s += 3) { if (due) { due = false; yield; } light(s, street(s), 5, r.range(0.7, 1.05), [3, 1.55, 0.5]); }
  for (let s = Math.ceil(from / 2) * 2; s < to; s += 2) {
    if (due) { due = false; yield; } const thick = Math.exp(-(((s - mid) / 60) ** 2)); if (!r.chance(0.12 + 0.88 * thick)) continue;
    const out = street(s) + (r.next() + r.next() - 1) * (50 + 110 * thick), across = r.chance(0.6), c: Rgb = r.chance(0.74) ? [2.7, 1.45, 0.52] : r.chance(0.75) ? [1.6, 2.1, 2.5] : [0.6, 2.4, 1.7];
    for (let i = 0, k = r.int(2, 6); i < k; i++) light(s + (across ? r.range(-0.4, 0.4) : i * 3), out + (across ? i * 12 : r.range(-2, 2)), r.range(1.5, 6), r.range(0.35, 0.85), c);
    if (r.chance(0.05)) light(s, out, r.range(18, 26), 0.6, [2.2, 0.2, 0.12]);
  }
}
