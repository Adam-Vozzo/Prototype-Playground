import type { Rgb } from '../core/types';
import type { Mesher } from '../paint/mesher';

/** Cloth for the people at the rest area: gouache colours that sit against the blue. */
export const CLOTH = {
  white: [0.82, 0.8, 0.74], cream: [0.92, 0.72, 0.28], rust: [0.85, 0.2, 0.07], sage: [0.32, 0.56, 0.4], teal: [0.1, 0.45, 0.48], plum: [0.62, 0.1, 0.16], navy: [0.09, 0.12, 0.25], denim: [0.17, 0.25, 0.42],
  ink: [0.045, 0.045, 0.075], brown: [0.2, 0.1, 0.06], grey: [0.5, 0.5, 0.52], sand: [0.55, 0.38, 0.18], khaki: [0.42, 0.33, 0.2],
} satisfies Record<string, Rgb>;
const SKIN: Rgb = [0.8, 0.5, 0.35], MATTE = 3 as never; // cel part 3: plain, no shine

/** Cel part 16: no ink between its own colours. Skin and everything drawn on a face, so eyes are paint and not outlines. */
const FACE = 16 as never;

/** A smooth limb through points [x, y, z, radius]: one frame carried along it, so joints bend without a seam and the light falls from above. */
function limb(m: Mesher, pts: number[][], sides = 8): void {
  const n = pts.length, dir = (i: number, j: number): number[] => { const a = pts[i]!, b = pts[j]!, d = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], l = Math.hypot(d[0]!, d[1]!, d[2]!); return l > 1e-5 ? d.map((v) => v / l) : [0, 0, 0]; };
  let main = dir(0, n - 1); if (!main.some((v) => v)) main = [0, 1, 0]; let ux = 1, uy = 0, uz = 0; if (Math.abs(main[0]!) > 0.8) { ux = 0; uz = 1; }
  let last: number[][] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i]!, a = i ? dir(i - 1, i) : [0, 0, 0], b = i < n - 1 ? dir(i, i + 1) : [0, 0, 0]; let d = [a[0]! + b[0]!, a[1]! + b[1]!, a[2]! + b[2]!], l = Math.hypot(d[0]!, d[1]!, d[2]!); if (l < 1e-4) { d = main; l = 1; } d = d.map((v) => v / l);
    const k = ux * d[0]! + uy * d[1]! + uz * d[2]!; ux -= k * d[0]!; uy -= k * d[1]!; uz -= k * d[2]!; const u = Math.hypot(ux, uy, uz) || 1; ux /= u; uy /= u; uz /= u;
    const wx = d[1]! * uz - d[2]! * uy, wy = d[2]! * ux - d[0]! * uz, wz = d[0]! * uy - d[1]! * ux, q = pts[i ? i - 1 : 1]!, o = pts[i < n - 1 ? i + 1 : i]!, run = Math.hypot(o[0]! - q[0]!, o[1]! - q[1]!, o[2]! - q[2]!) || 1, tip = i ? Math.max(-1.6, Math.min(1.6, (q[3]! - o[3]!) / run)) : 0, ring: number[][] = [];
    for (let s = 0; s <= sides; s++) { const t = (s / sides) * Math.PI * 2, c = Math.cos(t), e = Math.sin(t), X = ux * c + wx * e, Y = uy * c + wy * e, Z = uz * c + wz * e, N = [X + d[0]! * tip, Y + d[1]! * tip, Z + d[2]! * tip], g = Math.hypot(N[0]!, N[1]!, N[2]!); ring.push([p[0]! + X * p[3]!, p[1]! + Y * p[3]!, p[2]! + Z * p[3]!, N[0]! / g, N[1]! / g, N[2]! / g]); }
    if (i) for (let s = 0; s < sides; s++) for (const v of [last[s]!, last[s + 1]!, ring[s + 1]!, last[s]!, ring[s + 1]!, ring[s]!]) m.vert(v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!, 0, 0);
    last = ring;
  }
}

type V3 = [number, number, number];
export interface Pose {
  y?: number; top: Rgb; legs?: Rgb; hair: Rgb; long?: boolean; skirt?: boolean;
  hat?: 'cap' | 'band' | 'straw' | 'bun'; hatColor?: Rgb; apron?: Rgb; pack?: Rgb;
  /** Height of the seat, if sitting: 0.4 to 0.6, so the feet come down to the floor or a step. */
  sit?: number; lean?: number; /** 1 is a grown-up, 1.62 m. */ tall?: number; /** Which way the head turns, radians. */ turn?: number;
  /** Hands, in the person's own space: x right, y up, -z forward. */
  handL?: V3; handR?: V3;
  /** Only the top half shows (behind a counter). */
  hidden?: boolean;
}
/** One quiet person made of tapered limbs, with a face as simple as a cel's: two eyes, a nose, a fringe, warm cheeks. */
export function person(m: Mesher, x: number, z: number, heading: number, o: Pose): void {
  const T = o.tall ?? 1, c = Math.cos(heading), n = Math.sin(heading), y0 = o.y ?? 0, legs = o.legs ?? CLOTH.navy, hip = o.sit ? o.sit / T + 0.09 : 0.86, tilt = o.lean ?? 0;
  const at = (a: number, h: number, f: number, r: number): number[] => [x + (c * a - n * f) * T, y0 + h * T, z + (n * a + c * f) * T, r * T];
  /** Up the spine: k metres above the hips, leaning forward. */
  const up = (a: number, k: number, f: number, r: number): number[] => at(a, hip + k * Math.cos(tilt), f - k * Math.sin(tilt), r);
  const use = (color: Rgb, seed: number): void => { m.use({ color, kind: color === SKIN ? FACE : MATTE, seed }); }, draw = (color: Rgb): void => { m.use({ color, kind: FACE, seed: 0.9 }); };
  if (!o.hidden) {
    const shin = Math.max(0.07, hip - 0.5), bare = o.skirt ? SKIN : legs, slim = o.skirt ? 0.72 : 1;
    for (const s of [-1, 1]) {
      // One line from hip to heel: thigh, a round knee, shin, and a cuff that rests on the shoe.
      use(bare, o.skirt ? 0.9 : 0.2);
      if (o.sit) limb(m, [at(s * 0.085, hip, 0.03, 0.1 * slim), at(s * 0.1, hip + 0.015, -0.34, 0.082 * slim), at(s * 0.1, hip - 0.03, -0.41, 0.075 * slim), at(s * 0.105, (hip + shin) / 2, -0.4, 0.064 * slim), at(s * 0.105, shin, -0.38, 0.058 * slim)], 8);
      else limb(m, [at(s * 0.075, hip + 0.02, 0, 0.1 * slim), at(s * 0.085, 0.64, -0.012, 0.088 * slim), at(s * 0.092, 0.44, -0.014 * s, 0.07 * slim), at(s * 0.1, 0.24, 0.01 * s, 0.063 * slim), at(s * 0.1, 0.07, 0.02 * s, 0.06 * slim)], 8);
      // Shoes stand flat on the ground: a heel, an instep, a rounded toe.
      use([0.13, 0.09, 0.09], 0.7); const h = o.sit ? shin - 0.02 : 0.045, f = o.sit ? -0.38 : 0.02 * s, w = s * (o.sit ? 0.105 : 0.1);
      limb(m, [at(w, h, f + 0.075, 0.012), at(w, h, f + 0.06, 0.05), at(w + s * 0.008, h, f - 0.06, 0.054), at(w + s * 0.016, h - 0.006, f - 0.15, 0.044), at(w + s * 0.018, h - 0.01, f - 0.185, 0.012)], 7);
    }
    if (o.skirt) { use(legs, 0.2); if (o.sit) limb(m, [at(0, hip - 0.04, 0.1, 0.14), at(0, hip + 0.01, -0.2, 0.17), at(0, hip - 0.02, -0.42, 0.165), at(0, hip - 0.1, -0.43, 0.12)], 9); else limb(m, [at(0, hip + 0.12, 0, 0.125), at(0, 0.68, 0, 0.18), at(0, 0.42, 0, 0.225), at(0, 0.43, 0, 0.02)], 10); }
  }
  // Body: narrow waist, sloping shoulders, a jacket that hangs a little wide.
  use(o.top, 0.4); limb(m, [up(0, -0.11, 0, 0.02), up(0, -0.1, 0, 0.158), up(0, 0.1, 0, 0.142), up(0, 0.3, 0, 0.158), up(0, 0.41, 0, 0.15), up(0, 0.48, 0, 0.1), up(0, 0.52, 0, 0.052)], 10);
  if (o.apron) { use(o.apron, 0.6); limb(m, [up(0, -0.28, o.sit ? -0.02 : -0.012, 0.02), up(0, -0.27, -0.012, 0.17), up(0, 0.1, -0.016, 0.146), up(0, 0.24, -0.02, 0.146), up(0, 0.25, -0.02, 0.02)], 10); }
  if (o.pack) { use(o.pack, 0.5); limb(m, [up(0, -0.02, 0.2, 0.04), up(0, 0.0, 0.2, 0.13), up(0, 0.34, 0.2, 0.135), up(0, 0.44, 0.19, 0.09), up(0, 0.46, 0.19, 0.01)], 9); }
  // Arms: shoulder to elbow to hand, the sleeve ending short of the wrist.
  for (const s of [-1, 1]) {
    const sh = up(s * 0.155, 0.4, 0, 0.066), hand = s < 0 ? o.handL : o.handR, w = hand ? at(hand[0], hand[1], hand[2], 0.04) : up(s * 0.215, -0.1, -0.04, 0.04);
    const el = [(sh[0]! + w[0]!) / 2 + c * s * 0.07 * T, (sh[1]! + w[1]!) / 2 - (hand ? 0.1 : 0), (sh[2]! + w[2]!) / 2 + n * s * 0.07 * T, 0.055 * T], k = 0.86, cuff = [el[0]! + (w[0]! - el[0]!) * k, el[1]! + (w[1]! - el[1]!) * k, el[2]! + (w[2]! - el[2]!) * k, 0.045 * T];
    use(o.top, 0.55); limb(m, [up(s * 0.1, 0.43, 0, 0.05), sh, el, cuff], 7); use(SKIN, 0.9); limb(m, [[...cuff.slice(0, 3), 0.028 * T], [w[0]!, w[1]!, w[2]!, 0.032 * T], [w[0]! + n * 0.06 * T, w[1]! + 0.008, w[2]! - c * 0.06 * T, 0.034 * T], [w[0]! + n * 0.1 * T, w[1]! + 0.008, w[2]! - c * 0.1 * T, 0.008]], 7);
  }
  // Head: turned on its own neck. a across the face, k up from its middle, f back (- is forward).
  const hc = Math.cos(o.turn ?? 0), hn = Math.sin(o.turn ?? 0), head = (a: number, k: number, f: number, r: number): number[] => up(hc * a - hn * f, 0.665 + k, hn * a + hc * f - 0.012, r);
  const ball = (a: number, k: number, f: number, r: number, tall = 1, from = -1, to = 1): void => { const p: number[][] = []; for (let i = 0; i <= 7; i++) { const v = from + ((to - from) * i) / 7; p.push(head(a, k + v * r * tall, f, Math.max(0.003, r * Math.sqrt(Math.max(0, 1 - v * v))))); } limb(m, p, 12); };
  use(SKIN, 0.9); limb(m, [up(0, 0.48, 0, 0.05), up(0, 0.6, -0.004, 0.046)], 8); ball(0, 0, 0, 0.108, 1.12);
  for (const s of [-1, 1]) ball(s * 0.106, -0.012, 0.012, 0.022, 1.3);
  ball(0, -0.022, -0.108, 0.013, 0.9);
  draw([0.86, 0.36, 0.27]); for (const s of [-1, 1]) ball(s * 0.058, -0.042, -0.078, 0.026, 0.7);
  draw([0.05, 0.035, 0.05]); for (const s of [-1, 1]) ball(s * 0.043, 0.002, -0.096, 0.0165, 1.7);
  draw([0.42, 0.1, 0.08]); limb(m, [head(-0.024, -0.062, -0.09, 0.005), head(0, -0.066, -0.096, 0.008), head(0.024, -0.062, -0.09, 0.005)], 5);
  // Hair: a cap sitting up and back, open at the face, with a fringe that sweeps across the forehead.
  const hair = o.hair; use(hair, 0.9); { const hid = o.hat === 'cap' || o.hat === 'straw'; ball(0, 0.022, 0.022, hid ? 0.114 : 0.12, hid ? 0.9 : 1.06, hid ? -0.7 : -0.62, 1); }
  const fringe: number[][] = []; for (let i = 0; i <= 6; i++) { const u = -1.25 + (i / 6) * 2.5; fringe.push(head(Math.sin(u) * 0.1, 0.066 - Math.abs(u) * 0.034, -Math.cos(u) * 0.092, i === 0 || i === 6 ? 0.014 : 0.03)); } limb(m, fringe, 6);
  if (o.long) limb(m, [head(0, -0.27, 0.085, 0.02), head(0, -0.22, 0.075, 0.082), head(0, -0.06, 0.05, 0.108), head(0, 0.05, 0.035, 0.11)], 10);
  if (o.hat === 'bun') ball(0, 0.115, 0.07, 0.05);
  const hat = o.hatColor ?? CLOTH.white;
  if (o.hat === 'band') { use(hat, 0.5); limb(m, [head(0, 0.034, 0.012, 0.02), head(0, 0.036, 0.012, 0.125), head(0, 0.068, 0.012, 0.122), head(0, 0.07, 0.012, 0.02)], 12); }
  if (o.hat === 'cap') { use(hat, 0.5); ball(0, 0.04, 0.012, 0.132, 0.95, 0); limb(m, [head(0, 0.052, -0.06, 0.012), head(0, 0.05, -0.12, 0.062), head(0, 0.044, -0.165, 0.05), head(0, 0.042, -0.185, 0.01)], 8); }
  if (o.hat === 'straw') { use(hat, 0.5); limb(m, [head(0, 0.05, 0.01, 0.02), head(0, 0.045, 0.01, 0.235), head(0, 0.06, 0.01, 0.23), head(0, 0.075, 0.01, 0.125), head(0, 0.15, 0.01, 0.11), head(0, 0.165, 0.01, 0.01)], 12); }
}

/** A cat, sitting, tail round its feet. */
export function cat(m: Mesher, x: number, y: number, z: number, heading: number, color: Rgb, seed = 0.3): void {
  const c = Math.cos(heading), n = Math.sin(heading), at = (a: number, h: number, f: number, r: number): number[] => [x + c * a - n * f, y + h, z + n * a + c * f, r], B = { color, kind: MATTE, seed };
  m.use(B); limb(m, [at(0, 0, 0.05, 0.02), at(0, 0.02, 0.05, 0.1), at(0, 0.12, 0.03, 0.105), at(0, 0.24, -0.03, 0.068), at(0, 0.29, -0.05, 0.045)], 8);
  limb(m, [at(0, 0.25, -0.05, 0.02), at(0, 0.27, -0.065, 0.055), at(0, 0.325, -0.075, 0.068), at(0, 0.375, -0.07, 0.045), at(0, 0.39, -0.07, 0.005)], 8);
  for (const s of [-1, 1]) { limb(m, [at(s * 0.036, 0.365, -0.07, 0.024), at(s * 0.048, 0.43, -0.068, 0.002)], 4); limb(m, [at(s * 0.035, 0.18, -0.07, 0.026), at(s * 0.035, 0.0, -0.095, 0.02)], 5); }
  limb(m, [at(0.03, 0.03, 0.13, 0.024), at(0.13, 0.025, 0.08, 0.024), at(0.14, 0.03, -0.05, 0.021), at(0.07, 0.03, -0.14, 0.012)], 5);
}
