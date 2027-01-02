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
  /** Worn open over a shirt of this colour. */
  under?: Rgb;
  /** Height of the seat, if sitting: 0.4 to 0.6, so the feet come down to the floor or a step. */
  sit?: number; lean?: number; /** 1 is a grown-up, 1.66 m. */ tall?: number; /** Which way the head turns, radians. */ turn?: number;
  /** The leg that carries them when they stand: -1 left, 1 right. The other knee is loose. */
  weight?: -1 | 1;
  /** Wrists, in the person's own space: x right, y up, -z forward. Without one the arm hangs. */
  handL?: V3; handR?: V3;
  /** That hand is in the jacket pocket. */
  pocket?: -1 | 1;
  /** A can of coffee in the right hand, its colour. */
  can?: Rgb;
  /** Only the top half shows (behind a counter). */
  hidden?: boolean;
}

/** One slice through a body: middle [x, y, z], and the two half-widths as directions. */
type Slice = [c: V3, u: V3, v: V3];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => add(a, b, -1), dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-7 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0]; };
/** A skin over slices that needn't be round: chests, shoes, hands, faces. `square` above 2 fills the corners out. */
function skin(m: Mesher, slices: Slice[], put: (p: V3, n: boolean) => V3, sides = 10, square = 2): void {
  const n = slices.length, pow = 2 / square, bend = (v: number): number => Math.sign(v) * Math.abs(v) ** pow, P: V3[][] = slices.map(([c, u, v]) => Array.from({ length: sides }, (_, s) => { const t = (s / sides) * Math.PI * 2; return add(add(c, u, bend(Math.cos(t))), v, bend(Math.sin(t))); }));
  const [, u0, v0] = slices[n >> 1]!, way = Math.sign(dot(cross(u0, v0), sub(slices[n - 1]![0], slices[0]![0]))) || 1;
  const N = P.map((ring, i) => ring.map((p, s): V3 => { const along = sub(P[Math.min(n - 1, i + 1)]![s]!, P[Math.max(0, i - 1)]![s]!), round = sub(ring[(s + 1) % sides]!, ring[(s + sides - 1) % sides]!), o = unit(cross(round, along)); return Math.hypot(round[0], round[1], round[2]) < 4e-3 ? unit(sub(p, slices[i ? i - 1 : 1]![0])) : way > 0 ? o : [-o[0], -o[1], -o[2]]; }));
  for (let i = 1; i < n; i++) for (let s = 0; s < sides; s++) { const e = (s + 1) % sides, Q = way > 0 ? [[i - 1, s], [i - 1, e], [i, e], [i - 1, s], [i, e], [i, s]] : [[i - 1, e], [i - 1, s], [i, e], [i, e], [i - 1, s], [i, s]]; for (const [a, b] of Q) { const p = put(P[a!]![b!]!, false), q = put(N[a!]![b!]!, true); m.vert(p[0], p[1], p[2], q[0], q[1], q[2], 0, 0); } }
}

const SHOE: Rgb = [0.16, 0.1, 0.09], SOLE: Rgb = [0.6, 0.56, 0.48], BLUSH: Rgb = [0.84, 0.43, 0.31], EYE: Rgb = [0.05, 0.035, 0.05], LIP: Rgb = [0.45, 0.14, 0.1], UPPER = 0.265, FORE = 0.245;
/**
 * One quiet person, six heads tall, drawn the way a background figure is: shoulders that slope, cloth that hangs from them and is caught at the hem,
 * the weight on one leg, and a face of a few marks. All in the person's own space (x right, y up, -z forward, metres), then put where they stand.
 */
export function person(m: Mesher, x: number, z: number, heading: number, o: Pose): void {
  const T = o.tall ?? 1, C = Math.cos(heading), E = Math.sin(heading), y0 = o.y ?? 0, legs = o.legs ?? CLOTH.navy, girl = !!(o.skirt || o.long), hip = o.sit ? o.sit / T + 0.09 : 0.87, tilt = o.lean ?? 0;
  const put = (p: V3, dir: boolean): V3 => (dir ? [C * p[0] - E * p[2], p[1], E * p[0] + C * p[2]] : [x + (C * p[0] - E * p[2]) * T, y0 + p[1] * T, z + (E * p[0] + C * p[2]) * T]);
  const use = (color: Rgb, seed: number): void => { m.use({ color, kind: color === SKIN ? FACE : MATTE, seed }); }, draw = (color: Rgb): void => { m.use({ color, kind: FACE, seed: 0.9 }); };
  const tube = (p: number[][], sides = 7): void => { limb(m, p.map((q) => { const a = put([q[0]!, q[1]!, q[2]!], false); return [a[0], a[1], a[2], q[3]! * T]; }), sides); }, form = (s: Slice[], sides = 10, square = 2): void => skin(m, s, put, sides, square);
  // Standing easy: the hips go out over the leg that carries them, and the shoulders drop back that way.
  const w = o.sit || o.hidden || tilt > 0.15 ? 0 : o.weight ?? (Math.sin(x * 7.3 + z * 3.1) > 0 ? 1 : -1), hx = w * 0.032, drop = w * 0.05;
  /** Up the spine: k metres above the hips, a across and f back at that height. */
  const up = (a: number, k: number, f = 0): V3 => { const e = Math.max(0, k) / 0.5, s = hx * (1 - e * 0.85), r = (w ? drop * (e - 0.45) * 1.4 : 0) * Math.min(1, e + 0.3); return [a + s, hip + (k > 0 ? k * Math.cos(tilt) : k) - a * r, f - Math.max(0, k) * Math.sin(tilt) + 0.012 * Math.sin(e * 3)]; };
  const ring = (k: number, rx: number, rz: number, f = 0): Slice => { const c = up(0, k, f), e = up(1, k, f); return [c, [rx, (e[1] - c[1]) * rx, 0], [0, -rz * Math.sin(tilt), -rz * Math.cos(tilt)]]; };
  const broad = girl ? 0.9 : 1;

  if (!o.hidden) {
    const bare = o.skirt ? SKIN : legs, slim = o.skirt ? 0.68 : girl ? 0.93 : 1, flat = (c: V3, rx: number, rz: number): Slice => [c, [rx * slim, 0, 0], [0, 0, -rz * slim]];
    for (const s of [-1, 1]) {
      const on = s === w, out = o.sit ? 0.04 : on ? 0.1 : 0.34; let foot: V3;
      use(bare, o.skirt ? 0.9 : 0.2);
      if (o.sit) { // thighs along the seat, knees a little apart, shins down and back
        const g = Math.max(0.07, hip - 0.5), kx = s * (girl ? 0.085 : 0.125); foot = [s * 0.11, g - 0.065, -0.37];
        form([[[s * 0.08, hip, 0.05], [0.1 * slim, 0, 0], [0, 0.085 * slim, 0]], [[s * 0.1, hip + 0.01, -0.16], [0.09 * slim, 0, 0], [0, 0.082 * slim, 0]], [[kx, hip + 0.012, -0.34], [0.074 * slim, 0, 0], [0, 0.07 * slim, 0.02]], [[kx, hip - 0.012, -0.41], [0.07 * slim, 0, 0], [0, 0.05 * slim, 0.05]], [[kx, hip - 0.09, -0.415], [0.068 * slim, 0, 0], [0, 0, 0.066 * slim]], [[(kx + foot[0]) / 2, (hip + g) / 2 - 0.02, -0.395], [0.064 * slim, 0, 0], [0, 0, 0.07 * slim]], [[foot[0], g, -0.375], [0.06 * slim, 0, 0], [0, 0, 0.068 * slim]], [[foot[0], g - 0.005, -0.375], [0.03, 0, 0], [0, 0, 0.03]]], 8, 2.2);
      } else {
        foot = w === 0 ? [s * 0.095, 0, 0.01 * s] : on ? [hx + s * 0.055, 0, 0.02] : [hx + s * (o.skirt ? 0.115 : 0.16), 0, o.skirt ? -0.05 : -0.07];
        const top: V3 = [hx + s * 0.078, 0.84 + (on ? 0.008 : -0.008), 0], knee: V3 = [(top[0] + foot[0]) / 2 + s * (w && !on ? 0.012 : 0), 0.465, (top[2] + foot[2]) / 2 - (w && !on && !o.skirt ? 0.05 : 0.008)], mid = (a: V3, b: V3, k: number): V3 => add(a, sub(b, a), k);
        if (o.skirt) form([flat(top, 0.1, 0.1), flat(knee, 0.076, 0.082), flat(add(mid(knee, foot, 0.35), [0, 0, 0.014]), 0.078, 0.088), flat(add(mid(knee, foot, 0.78), [0, 0, 0.012]), 0.052, 0.058), flat([foot[0], 0.07, foot[2] + 0.014], 0.05, 0.056)], 8);
        else form([flat(add(top, [-s * 0.014, 0.05, 0]), 0.064, 0.09), flat(add(top, [-s * 0.008, -0.05, 0]), 0.082, 0.102), flat(mid(top, knee, 0.5), 0.081, 0.095), flat(knee, 0.067, 0.078), flat(add(mid(knee, foot, 0.4), [0, 0, 0.012]), 0.067, 0.081), flat([foot[0], 0.1, foot[2] + 0.012], 0.061, 0.075), flat([foot[0], 0.05, foot[2] + 0.002], 0.066, 0.086), flat([foot[0], 0.052, foot[2] + 0.002], 0.04, 0.05)], 9, 2.3); // the cuff sits on the shoe and breaks there
      }
      // Shoes: heel, instep, a round toe, turned out on the loose foot, flat on a pale sole.
      const c = Math.cos(out * s), e = Math.sin(out * s), at = (l: number, h: number, wide: number, high: number): Slice => [[foot[0] + e * l, foot[1] + h, foot[2] - c * l], [wide * c, 0, wide * e], [0, high, 0]];
      use(SOLE, 0.1); form([at(-0.088, 0.011, 0.012, 0.01), at(-0.078, 0.011, 0.04, 0.011), at(0.02, 0.011, 0.043, 0.011), at(0.12, 0.011, 0.05, 0.011), at(0.166, 0.011, 0.033, 0.011), at(0.176, 0.011, 0.01, 0.009)], 8, 2.6);
      use(SHOE, 0.7); form([at(-0.082, 0.05, 0.008, 0.02), at(-0.074, 0.05, 0.034, 0.036), at(-0.02, 0.055, 0.04, 0.042), at(0.05, 0.045, 0.042, 0.034), at(0.12, 0.037, 0.046, 0.026), at(0.165, 0.033, 0.032, 0.021), at(0.18, 0.03, 0.006, 0.008)], 8, 2.4);
    }
    if (o.skirt) { use(legs, 0.2); if (o.sit) form([[[0, hip - 0.02, 0.13], [0.13, 0, 0], [0, 0.07, 0]], [[0, hip + 0.01, -0.1], [0.185, 0, 0], [0, 0.1, 0]], [[0, hip, -0.38], [0.19, 0, 0], [0, 0.095, 0]], [[0, hip - 0.05, -0.47], [0.185, 0, 0], [0, 0.07, 0.05]], [[0, hip - 0.16, -0.47], [0.18, 0, 0], [0, 0, 0.06]], [[0, hip - 0.15, -0.46], [0.03, 0, 0], [0, 0, 0.02]]], 12); else form([ring(0.13, 0.128, 0.095), ring(0, 0.168, 0.13), ring(-0.2, 0.19, 0.16), [[hx * 0.9, 0.44, 0.004], [0.226, 0, 0], [0, 0, -0.195]], [[hx * 0.9, 0.45, 0], [0.03, 0, 0], [0, 0, -0.03]]], 12); }
  }

  // The coat: full at the hem, easy at the waist, and no corner where the shoulder runs up into the neck.
  const hem = o.skirt || o.apron ? -0.03 : -0.115, chest = broad * (o.skirt ? 0.96 : 1);
  const g = girl ? 0.97 : 1, COAT: [k: number, rx: number, rz: number, f: number][] = [[hem + 0.02, 0.06, 0.05, 0], [hem, 0.184 * g, 0.136, 0], [hem + 0.035, 0.186 * g, 0.138, 0], [0.1, 0.156 * chest, 0.117, 0], [0.24, 0.164 * chest, 0.122, -0.004], [0.34, 0.172 * chest, 0.116, 0], [0.4, 0.162 * chest, 0.1, 0.004], [0.44, 0.128 * chest, 0.083, 0.006], [0.475, 0.084, 0.067, 0.006], [0.505, 0.058, 0.056, 0.004]];
  use(o.top, 0.4); form(COAT.map((q) => ring(...q)), 14, 2.25);
  /** The front of it, a across and k up. */
  const coat = (a: number, k: number): V3 => { let i = 2; while (i < COAT.length - 1 && COAT[i]![0] < k) i++; const p = COAT[i - 1]!, q = COAT[i]!, e = Math.max(0, Math.min(1, (k - p[0]) / (q[0] - p[0]))), L = (j: 1 | 2 | 3): number => p[j] + (q[j] - p[j]) * e; return up(a, k, L(3) - L(2) * Math.max(0, 1 - Math.abs(a / L(1)) ** 2.25) ** (1 / 2.25)); };
  /** A band down the front, `out` proud: [height, half width]. */
  const front = (rows: [number, number][], out: number): void => form(rows.map(([k, half]): Slice => [add(coat(0, k), [0, 0, 0.01]), [half, 0, 0], [0, 0, -0.01 - out]]), 8, 3);
  // Collar: turned down round the neck, open at the throat. Down the front, the shirt underneath, or the line of the buttons.
  { const P = (t: number, k: number, r: number): V3 => up(Math.sin(t) * r, k + 0.006 * Math.cos(t), -Math.cos(t) * r * 0.95 + 0.004); use(o.top, 0.62); const c: number[][] = []; for (let i = 0; i <= 8; i++) { const t = 0.42 + (i / 8) * (Math.PI * 2 - 0.84), e = Math.abs(i - 4) / 4; c.push([...P(t, 0.5 - e * e * 0.036, 0.066 + e * 0.008), 0.021 + 0.006 * e]); } tube(c, 6); }
  if (o.under) { use(o.under, 0.3); front([[hem + 0.004, 0.052], [hem + 0.035, 0.052], [0.1, 0.04], [0.24, 0.036], [0.34, 0.043], [0.4, 0.05], [0.44, 0.052], [0.475, 0.044]], 0.008); } else if (!o.apron && !o.skirt) { m.use({ color: [o.top[0] * 0.5, o.top[1] * 0.5, o.top[2] * 0.56], kind: MATTE, seed: 0.4 }); front([[hem + 0.01, 0.0045], [hem + 0.035, 0.005], [0.1, 0.005], [0.24, 0.005], [0.34, 0.005], [0.4, 0.005], [0.44, 0.004]], 0.004); }
  if (o.apron) { // tied over whatever they have on: as wide as their front, a finger proud of it
    const over = (k: number, rx: number, rz: number, f = 0, wide = 0.9, out = 0.014): Slice => ring(k, rx * wide, rz + out, f);
    use(o.apron, 0.6); form([ring(-0.3, 0.05, 0.05), ...(o.sit ? [] : o.skirt ? [over(-0.31, 0.209, 0.178), over(-0.2, 0.19, 0.16)] : [over(-0.31, 0.196, 0.125), over(-0.2, 0.19, 0.132)]), over(hem, COAT[1]![1], COAT[1]![2]), over(hem + 0.035, COAT[2]![1], COAT[2]![2]), over(0.1, COAT[3]![1], COAT[3]![2], 0, 0.84, 0.018), over(0.24, COAT[4]![1], COAT[4]![2], -0.004, 0.72, 0.024), over(0.31, COAT[5]![1], COAT[5]![2], -0.002, 0.64, 0.024), ring(0.315, 0.02, 0.1)], 14, 2.25); 
    for (const s of [-1, 1]) tube([[...coat(s * 0.075, 0.29), 0.012], [...coat(s * 0.07, 0.4), 0.012], [...coat(s * 0.062, 0.45), 0.012], [...up(s * 0.05, 0.495, 0.03), 0.012]], 4); }
  if (o.pack) { use(o.pack, 0.5); form([ring(-0.03, 0.06, 0.04, 0.2), ring(-0.02, 0.125, 0.085, 0.205), ring(0.16, 0.14, 0.1, 0.205), ring(0.34, 0.13, 0.085, 0.195), ring(0.42, 0.08, 0.05, 0.18), ring(0.43, 0.01, 0.01, 0.18)], 10, 2.8); for (const s of [-1, 1]) tube([[...up(s * 0.09, 0.02, -0.13), 0.016], [...up(s * 0.1, 0.25, -0.135), 0.017], [...up(s * 0.1, 0.42, -0.07), 0.017], [...up(s * 0.09, 0.44, 0.07), 0.016]], 5); }

  // Arms with a real elbow: as long as they are, however far the hand has to go.
  for (const s of [-1, 1]) {
    const sh = up(s * 0.152 * broad, 0.392, 0.004), pocket = o.pocket === s, ask = s < 0 ? o.handL : o.handR, want: V3 = pocket ? up(s * 0.128, -0.035, -0.075) : ask ? [...ask] : up(s * (0.222 + (s === w ? 0.012 : 0)), -0.075, -0.05);
    let d = sub(want, sh), far = Math.hypot(d[0], d[1], d[2]); if (far > UPPER + FORE - 0.012) { d = d.map((v) => (v * (UPPER + FORE - 0.012)) / far) as V3; far = UPPER + FORE - 0.012; } const wr = add(sh, d), dir = unit(d);
    const back = unit(pocket ? [s * 1, -0.3, 0.75] : [s * 0.55, -1, 0.35]), a = (UPPER * UPPER - FORE * FORE + far * far) / (2 * far), pole = unit(add(back, dir, -dot(back, dir))), el = add(add(sh, dir, a), pole, Math.sqrt(Math.max(0, UPPER * UPPER - a * a)));
    const fore = unit(sub(wr, el)), on = (p: V3, q: V3, k: number): V3 => add(p, sub(q, p), k), r = (p: V3, v: number): number[] => [...p, v * (girl ? 0.9 : 1)], cuff = add(wr, fore, pocket ? 0.03 : -0.012);
    use(o.top, 0.47); tube([r(up(s * 0.085, 0.418, 0.004), 0.05), r(on(up(s * 0.085, 0.418, 0.004), sh, 0.72), 0.064), r(add(on(sh, el, 0.12), [s * 0.004, 0, 0]), 0.066), r(on(sh, el, 0.55), 0.059), r(on(sh, el, 0.9), 0.056), r(on(el, wr, 0.14), 0.055), r(on(el, wr, 0.55), 0.05), r(add(cuff, fore, -0.018), 0.046), r(cuff, 0.047), r(add(cuff, fore, -0.004), 0.02)], 9);
    if (pocket) continue;
    // A hand: a wrist, a palm that is wider than it is thick, fingers together and a little curled, and the thumb on its own.
    const grip = s > 0 && !!o.can, hang = !ask, ahead = unit(hang ? [s * -0.06, -1, -0.28] : add(fore, [0, 0.1, -0.9])), inward = unit(hang ? [-s, 0, -0.15] : add([-s * 0.55, -0.75, 0], ahead, -dot([-s * 0.55, -0.75, 0], ahead))), wide = cross(ahead, inward);
    const H = (l: number, curl: number, half: number, thick: number): Slice => [add(add(wr, ahead, l), inward, curl), [wide[0] * half, wide[1] * half, wide[2] * half], [inward[0] * thick, inward[1] * thick, inward[2] * thick]];
    use(SKIN, 0.9);
    if (grip) { // round a can: knuckles outside it, thumb across the front
      const c = add(add(wr, fore, 0.065), [-0.012, 0.012, -0.022]); form([[add(wr, fore, -0.03), [0.024, 0, 0], [0, 0.02, 0.014]], [add(wr, fore, 0.02), [0.03, 0, 0], [0, 0.028, 0.014]], [add(c, [0.016, 0, 0.008]), [0.034, 0, 0], [0, 0.04, 0]], [add(c, [0.012, 0, -0.03]), [0.036, 0, 0], [0, 0.036, 0]], [add(c, [-0.004, 0, -0.048]), [0.026, 0, 0], [0, 0.026, 0]]], 8, 2.6);
      tube([[...add(c, [-0.01, 0.012, 0.03]), 0.013], [...add(c, [-0.036, 0.022, 0.004]), 0.012], [...add(c, [-0.034, 0.024, -0.026]), 0.008]], 5);
      use(o.can!, 0.15); tube([[...add(c, [0, -0.062, -0.006]), 0.004], [...add(c, [0, -0.06, -0.006]), 0.029], [...add(c, [0, 0.064, -0.006]), 0.029]], 10); use([0.72, 0.72, 0.7], 0.3); tube([[...add(c, [0, 0.064, -0.006]), 0.029], [...add(c, [0, 0.074, -0.006]), 0.024], [...add(c, [0, 0.0745, -0.006]), 0.002]], 10);
    } else { const big = girl ? 0.92 : 1; form([H(-0.035, 0, 0.024, 0.022), H(0.004, 0, 0.026, 0.02), H(0.045, 0.002, 0.039 * big, 0.019), H(0.082, 0.007, 0.037 * big, 0.017), H(0.12, 0.022, 0.03 * big, 0.014), H(0.145, 0.038, 0.02 * big, 0.011), H(0.152, 0.043, 0.004, 0.003)], 8, 2.5); const side = dot(wide, hang ? [0, 0, -1] : [-s, 0.3, 0]) > 0 ? 1 : -1; tube([[...add(add(wr, ahead, 0.018), wide, side * 0.02), 0.013], [...add(add(add(wr, ahead, 0.05), wide, side * 0.045), inward, 0.012), 0.012], [...add(add(add(wr, ahead, 0.082), wide, side * 0.05), inward, 0.022), 0.008]], 5); }
  }

  // Head: turned on its own neck. a across the face, k up from its middle, f back (- is forward); everything in it is 7 % over life, so it reads from across the lot.
  const B = 1.07, hc = Math.cos(o.turn ?? 0), hn = Math.sin(o.turn ?? 0), nod = w * -0.05, set = (a: number, k: number, f: number): V3 => { const X = hc * a - hn * f, F = hn * a + hc * f; return up((X + k * nod) * B, 0.648 + (k - X * nod) * B, F * B - 0.018); }, head = (a: number, k: number, f: number, r: number): number[] => [...set(a, k, f), r * B];
  const slice = (k: number, rx: number, rz: number, f: number, a = 0): Slice => { const c = set(a, k, f); return [c, sub(set(a + rx, k, f), c), sub(set(a, k, f - rz), c)]; };
  const ball = (a: number, k: number, f: number, r: number, tall = 1, from = -1, to = 1): void => { const p: number[][] = []; for (let i = 0; i <= 7; i++) { const v = from + ((to - from) * i) / 7; p.push(head(a, k + v * r * tall, f, Math.max(0.003, r * Math.sqrt(Math.max(0, 1 - v * v))))); } limb(m, p.map((q) => { const e = put([q[0]!, q[1]!, q[2]!], false); return [e[0], e[1], e[2], q[3]! * T]; }), 12); };
  use(SKIN, 0.9); form([[up(0, 0.46, 0.004), [0.05, 0, 0], [0, 0, -0.05]], [up(0, 0.53, 0), [0.046, 0, 0], [0, 0, -0.048]], [up(0, 0.6, -0.006), [0.046, 0, 0], [0, 0, -0.05]]], 9);
  // A skull, a soft cheek, a small chin.
  const FACE_ROWS: [k: number, rx: number, rz: number, f: number][] = [[-0.126, 0.012, 0.012, -0.05], [-0.12, 0.034, 0.03, -0.05], [-0.1, 0.06, 0.056, -0.036], [-0.07, 0.083, 0.082, -0.018], [-0.03, 0.099, 0.1, -0.005], [0.015, 0.105, 0.107, 0], [0.06, 0.098, 0.102, 0.002], [0.1, 0.07, 0.076, 0.006], [0.118, 0.03, 0.03, 0.008]];
  form(FACE_ROWS.map(([k, rx, rz, f]) => slice(k, rx, rz, f)), 14);
  /** How far forward the face is, at a across and k up. */
  const skinAt = (a: number, k: number): number => { let i = 1; while (i < FACE_ROWS.length - 1 && FACE_ROWS[i]![0] < k) i++; const p = FACE_ROWS[i - 1]!, q = FACE_ROWS[i]!, e = Math.max(0, Math.min(1, (k - p[0]) / (q[0] - p[0]))), L = (j: 1 | 2 | 3): number => p[j] + (q[j] - p[j]) * e; return L(3) - L(2) * Math.sqrt(Math.max(0.05, 1 - (a / L(1)) ** 2)); };
  const dab = (a: number, k: number, rx: number, ry: number, out = 0.0025): void => { const f = skinAt(a, k), e = 0.01, sa = (skinAt(a + e, k) - skinAt(a - e, k)) / (2 * e), sk = (skinAt(a, k + e) - skinAt(a, k - e)) / (2 * e), c = set(a, k, f), u = sub(set(a + rx, k, f + sa * rx), c), v = sub(set(a, k + ry, f + sk * ry), c), n = unit(cross(u, v)), S = Math.sign(dot(n, sub(c, set(0, k, 0)))) || 1, R = (h: number, q: number): Slice => [add(c, n, S * h), [u[0] * q, u[1] * q, u[2] * q], [v[0] * q, v[1] * q, v[2] * q]]; form([R(-0.004, 1), R(out, 0.9), R(out + 0.001, 0.05)], 8); };
  for (const s of [-1, 1]) { form([slice(-0.045, 0.006, 0.01, 0.016, s * 0.101), slice(-0.03, 0.014, 0.02, 0.014, s * 0.107), slice(0, 0.016, 0.024, 0.012, s * 0.11), slice(0.02, 0.006, 0.01, 0.012, s * 0.108)], 7); }
  ball(0, -0.034, skinAt(0, -0.034) + 0.004, 0.0115, 1.1);
  draw(BLUSH); for (const s of [-1, 1]) dab(s * 0.061, -0.046, 0.02, 0.0125, 0.0015);
  draw(EYE); for (const s of [-1, 1]) { dab(s * 0.041, -0.008, 0.0115, 0.0195, 0.003); tube([head(s * 0.024, 0.03, skinAt(s * 0.024, 0.03) - 0.001, 0.003), head(s * 0.042, 0.037, skinAt(s * 0.042, 0.037) - 0.001, 0.0045), head(s * 0.06, 0.031, skinAt(s * 0.06, 0.031) - 0.001, 0.0025)], 5); }
  draw(LIP); tube([head(-0.02, -0.07, skinAt(-0.02, -0.07), 0.0025), head(0.002, -0.0755, skinAt(0, -0.0755), 0.0045), head(0.022, -0.0685, skinAt(0.022, -0.0685), 0.0025)], 5);
  // Hair: a cap with some body to it, sitting back off the face, and locks that fall from the crown across the forehead and down by the ears.
  const hair = o.hair, hid = o.hat === 'cap' || o.hat === 'straw'; use(hair, 0.9);
  form([slice(-0.085, 0.05, 0.03, 0.055), slice(-0.07, 0.08, 0.055, 0.04), slice(-0.03, 0.108, 0.088, 0.028), slice(0.02, 0.119, 0.112, 0.016), slice(0.065, 0.114, 0.118, 0.012), slice(hid ? 0.085 : 0.105, 0.09, 0.096, 0.012), slice(hid ? 0.1 : 0.132, 0.052, 0.058, 0.014), slice(hid ? 0.104 : 0.142, 0.01, 0.012, 0.014)], 13);
  const lock = (pts: [a: number, k: number, f: number, r: number][]): void => tube(pts.map(([a, k, f, r]) => head(a, k, f, r)), 6), crown = hid ? 0.07 : 0.098;
  for (const [a, e, d] of [[-0.07, -0.088, 0.03], [-0.04, -0.056, 0.036], [-0.008, -0.026, 0.044], [0.024, 0.014, 0.05], [0.052, 0.056, 0.042], [0.074, 0.09, 0.03]] as const) lock([[a * 0.7, crown, -0.062, 0.022], [a, 0.082, skinAt(a * 0.9, 0.06) - 0.006, 0.026], [(a + e) / 2, 0.06, skinAt((a + e) / 2, 0.06) - 0.007, 0.02], [e, d, skinAt(e, d) - 0.004, 0.004]]);
  for (const s of [-1, 1]) if (o.long) lock([[s * 0.092, 0.07, -0.035, 0.022], [s * 0.108, 0, -0.03, 0.02], [s * 0.104, -0.09, -0.03, 0.019], [s * 0.088, -0.17, -0.045, 0.005]]); else lock([[s * 0.1, 0.05, -0.03, 0.02], [s * 0.106, 0, -0.028, 0.013], [s * 0.102, -0.032, -0.03, 0.003]]);
  if (o.long) form([slice(-0.285, 0.02, 0.01, 0.1), slice(-0.27, 0.065, 0.026, 0.098), slice(-0.2, 0.088, 0.04, 0.088), slice(-0.1, 0.106, 0.056, 0.064), slice(0, 0.116, 0.075, 0.045), slice(0.07, 0.1, 0.07, 0.04)], 11, 2.3);
  if (o.hat === 'bun') { ball(0, 0.118, 0.07, 0.05); }
  const hat = o.hatColor ?? CLOTH.white;
  if (o.hat === 'band') { use(hat, 0.5); form([slice(0.046, 0.112, 0.112, 0.008), slice(0.048, 0.13, 0.136, 0.004), slice(0.084, 0.126, 0.132, 0.004), slice(0.086, 0.1, 0.1, 0.006)], 13); lock([[0.03, 0.065, 0.13, 0.014], [0.05, 0.03, 0.15, 0.016], [0.055, 0, 0.15, 0.006]]); }
  if (o.hat === 'cap') { use(hat, 0.5); form([slice(0.045, 0.118, 0.12, 0.01), slice(0.048, 0.126, 0.128, 0.01), slice(0.09, 0.12, 0.124, 0.014), slice(0.13, 0.088, 0.096, 0.018), slice(0.15, 0.04, 0.046, 0.02), slice(0.154, 0.006, 0.006, 0.02)], 13); form([[set(0, 0.052, -0.09), sub(set(0.098, 0.05, -0.09), set(0, 0.05, -0.09)), sub(set(0, 0.056, -0.09), set(0, 0.05, -0.09))], [set(0, 0.046, -0.15), sub(set(0.085, 0.05, -0.15), set(0, 0.05, -0.15)), sub(set(0, 0.055, -0.15), set(0, 0.05, -0.15))], [set(0, 0.036, -0.192), sub(set(0.05, 0.05, -0.19), set(0, 0.05, -0.19)), sub(set(0, 0.054, -0.19), set(0, 0.05, -0.19))], [set(0, 0.034, -0.2), sub(set(0.01, 0.05, -0.2), set(0, 0.05, -0.2)), sub(set(0, 0.051, -0.2), set(0, 0.05, -0.2))]], 10); }
  if (o.hat === 'straw') { use(hat, 0.5); form([slice(0.055, 0.1, 0.1, 0.01), slice(0.04, 0.232, 0.228, 0.01), slice(0.046, 0.234, 0.23, 0.01), slice(0.07, 0.126, 0.13, 0.01), slice(0.13, 0.11, 0.114, 0.01), slice(0.158, 0.075, 0.08, 0.01), slice(0.165, 0.01, 0.01, 0.01)], 14); use([0.2, 0.1, 0.08], 0.3); form([slice(0.068, 0.12, 0.124, 0.01), slice(0.07, 0.131, 0.135, 0.01), slice(0.09, 0.125, 0.129, 0.01), slice(0.092, 0.1, 0.1, 0.01)], 13); }
}

/** A cat, sitting, tail round its feet. */
export function cat(m: Mesher, x: number, y: number, z: number, heading: number, color: Rgb, seed = 0.3): void {
  const c = Math.cos(heading), n = Math.sin(heading), at = (a: number, h: number, f: number, r: number): number[] => [x + c * a - n * f, y + h, z + n * a + c * f, r], B = { color, kind: MATTE, seed };
  m.use(B); limb(m, [at(0, 0, 0.05, 0.02), at(0, 0.02, 0.05, 0.1), at(0, 0.12, 0.03, 0.105), at(0, 0.24, -0.03, 0.068), at(0, 0.29, -0.05, 0.045)], 8);
  limb(m, [at(0, 0.25, -0.05, 0.02), at(0, 0.27, -0.065, 0.055), at(0, 0.325, -0.075, 0.068), at(0, 0.375, -0.07, 0.045), at(0, 0.39, -0.07, 0.005)], 8);
  for (const s of [-1, 1]) { limb(m, [at(s * 0.036, 0.365, -0.07, 0.024), at(s * 0.048, 0.43, -0.068, 0.002)], 4); limb(m, [at(s * 0.035, 0.18, -0.07, 0.026), at(s * 0.035, 0.0, -0.095, 0.02)], 5); }
  limb(m, [at(0.03, 0.03, 0.13, 0.024), at(0.13, 0.025, 0.08, 0.024), at(0.14, 0.03, -0.05, 0.021), at(0.07, 0.03, -0.14, 0.012)], 5);
}
