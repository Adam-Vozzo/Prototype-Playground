import type { Rgb } from '../core/types';
import type { Mesher } from '../paint/mesher';
import { limb } from './places/touge-plants';

/** Cloth for the people at the rest area: gouache colours that sit against the blue. */
export const CLOTH = {
  white: [0.82, 0.8, 0.74], cream: [0.92, 0.72, 0.28], rust: [0.85, 0.2, 0.07], sage: [0.32, 0.56, 0.4], teal: [0.1, 0.45, 0.48], plum: [0.62, 0.1, 0.16], navy: [0.09, 0.12, 0.25], denim: [0.17, 0.25, 0.42],
  ink: [0.045, 0.045, 0.075], brown: [0.2, 0.1, 0.06], grey: [0.5, 0.5, 0.52], sand: [0.55, 0.38, 0.18],
} satisfies Record<string, Rgb>;
const SKIN: Rgb = [0.8, 0.5, 0.35], MATTE = 3 as never; // cel part 3: plain, no shine

type V3 = [number, number, number];
export interface Pose {
  y?: number; top: Rgb; legs?: Rgb; hair: Rgb; long?: boolean; skirt?: boolean; cap?: boolean;
  /** Height of the seat, if sitting. */
  sit?: number; lean?: number;
  /** Hands, in the person's own space: x right, y up, -z forward. */
  handL?: V3; handR?: V3; hidden?: boolean;
}
/** One quiet person, 1.66 m tall, made of tapered limbs. */
export function person(m: Mesher, x: number, z: number, heading: number, o: Pose): void {
  const c = Math.cos(heading), n = Math.sin(heading), y0 = o.y ?? 0, legs = o.legs ?? CLOTH.navy, hip = o.sit ? o.sit + 0.1 : 0.88, tilt = o.lean ?? 0;
  const at = (a: number, h: number, f: number, r: number): number[] => [x + c * a - n * f, y0 + h, z + n * a + c * f, r];
  /** Up the spine: k metres above the hips, leaning forward. */
  const up = (a: number, k: number, f: number, r: number): number[] => at(a, hip + k * Math.cos(tilt), f - k * Math.sin(tilt), r);
  const use = (color: Rgb, seed: number): void => { m.use({ color, kind: MATTE, seed }); };
  // Legs.
  use(legs, 0.2);
  for (const s of [-1, 1]) {
    if (o.sit) limb(m, [at(s * 0.09, hip, 0, 0.095), at(s * 0.11, hip - 0.02, -0.4, 0.07), at(s * 0.11, Math.max(0.12, hip - 0.45), -0.36, 0.052)], 7);
    else if (!o.skirt) limb(m, [at(s * 0.085, hip, 0, 0.092), at(s * 0.1, 0.46, -0.02 * s, 0.066), at(s * 0.11, 0.07, 0.03 * s, 0.056)], 7);
  }
  if (o.skirt) { limb(m, [at(0, hip + 0.06, 0, 0.12), at(0, 0.62, 0, 0.2), at(0, 0.44, 0, 0.225), at(0, 0.45, 0, 0.02)], 9); use(SKIN, 0.9); for (const s of [-1, 1]) limb(m, [at(s * 0.08, 0.46, 0, 0.045), at(s * 0.085, 0.08, 0, 0.034)], 6); }
  use([0.1, 0.08, 0.1], 0.7); for (const s of [-1, 1]) { const f = o.sit ? -0.4 : 0.02 * s, h = o.sit ? Math.max(0.05, hip - 0.5) : 0.04; limb(m, [at(s * 0.11, h, f + 0.06, 0.045), at(s * 0.115, h, f - 0.13, 0.04), at(s * 0.115, h, f - 0.15, 0.01)], 6); }
  // Body: a jacket that hangs a little wide.
  use(o.top, 0.4); limb(m, [up(0, -0.1, 0, 0.02), up(0, -0.1, 0, 0.165), up(0, 0.12, 0, 0.15), up(0, 0.36, 0, 0.172), up(0, 0.5, 0, 0.12), up(0, 0.55, 0, 0.055)], 9);
  // Arms: shoulder to elbow to hand.
  for (const s of [-1, 1]) {
    const sh = up(s * 0.19, 0.44, 0, 0.062), hand = s < 0 ? o.handL : o.handR, w = hand ? at(hand[0], hand[1], hand[2], 0.04) : up(s * 0.25, -0.12, -0.03, 0.04);
    const el = [(sh[0]! + w[0]!) / 2 + c * s * 0.07, (sh[1]! + w[1]!) / 2 - (hand ? 0.1 : 0), (sh[2]! + w[2]!) / 2 + n * s * 0.07, 0.054];
    use(o.top, 0.55); limb(m, [sh, el, w], 6); use(SKIN, 0.9); limb(m, [[...w.slice(0, 3), 0.036], [w[0]! + n * 0.07, w[1]! + 0.01, w[2]! - c * 0.07, 0.03], [w[0]! + n * 0.09, w[1]! + 0.01, w[2]! - c * 0.09, 0.005]], 6);
  }
  // Head and hair: one ball in another, the hair sitting up and back.
  const ball = (a: number, k: number, f: number, r: number, tall = 1, from = -1): void => { const p: number[][] = []; for (let i = 0; i <= 6; i++) { const v = from + ((1 - from) * i) / 6; p.push(up(a, 0.7 + k + v * r * tall, f, Math.max(0.004, r * Math.sqrt(Math.max(0, 1 - v * v))))); } limb(m, p, 10); };
  use(SKIN, 0.9); limb(m, [up(0, 0.5, 0, 0.05), up(0, 0.64, -0.005, 0.047)], 7); ball(0, 0.01, -0.02, 0.1, 1.16);
  use(o.hair, 0.9); if (o.cap) { ball(0, 0.05, 0.006, 0.112, 1.25, 0.05); } else ball(0, 0.035, 0.022, 0.113, 1.06, -0.72);
  if (o.long) limb(m, [up(0, 0.4, 0.07, 0.03), up(0, 0.46, 0.062, 0.085), up(0, 0.66, 0.04, 0.104), up(0, 0.75, 0.03, 0.1)], 9);
}

/** A cat, sitting, tail round its feet. */
export function cat(m: Mesher, x: number, y: number, z: number, heading: number, color: Rgb, seed = 0.3): void {
  const c = Math.cos(heading), n = Math.sin(heading), at = (a: number, h: number, f: number, r: number): number[] => [x + c * a - n * f, y + h, z + n * a + c * f, r], B = { color, kind: MATTE, seed };
  m.use(B); limb(m, [at(0, 0, 0.05, 0.02), at(0, 0.02, 0.05, 0.1), at(0, 0.12, 0.03, 0.105), at(0, 0.24, -0.03, 0.068), at(0, 0.29, -0.05, 0.045)], 8);
  limb(m, [at(0, 0.25, -0.05, 0.02), at(0, 0.27, -0.065, 0.055), at(0, 0.325, -0.075, 0.068), at(0, 0.375, -0.07, 0.045), at(0, 0.39, -0.07, 0.005)], 8);
  for (const s of [-1, 1]) { limb(m, [at(s * 0.036, 0.365, -0.07, 0.024), at(s * 0.048, 0.43, -0.068, 0.002)], 4); limb(m, [at(s * 0.035, 0.18, -0.07, 0.026), at(s * 0.035, 0.0, -0.095, 0.02)], 5); }
  limb(m, [at(0.03, 0.03, 0.13, 0.024), at(0.13, 0.025, 0.08, 0.024), at(0.14, 0.03, -0.05, 0.021), at(0.07, 0.03, -0.14, 0.012)], 5);
}
