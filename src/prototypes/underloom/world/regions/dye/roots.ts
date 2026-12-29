/**
 * The Madder Vat: a cave of roots. The plant the red was boiled out of has come down through the roof as thick as houses, bent over the lake and drunk.
 * One root crosses it, up out of the red and down again, six times, and its knuckles are the way over; the lake is the only light. When it has been let
 * out the root stands on its own feet, red to a line as straight as a ruler and brown over that, and one walks underneath.
 *
 * 44 x 24 x 44. Rim at 7, the lake at 6.2, knuckles at 6.7 whether there is a lake or not.
 */
import { bag } from '../../kits/red';
import type { Shape } from '../../types';
import { c, chance, deco, drained, eye, flight, portal, shade, shelf, slab, tap, tau, tub, turned, type Mason, type Coat, type P } from './cellar';
import { hollow, limb, lumps, skin, smooth, type Dab } from './skin';
import { blend } from './steam';

/** Where the plug lets by: x, z of the first of the red pools on the way to the wax. */
export const LEAK = [-15.4, 2.4] as const;
export const TRICKLE = [[LEAK[0], LEAK[1], 1.5], [-17, 4.4, 1.4], [-19, 5.4, 1.2], [-20.75, 5.35, 1.1]] as const;
export const LEVEL = 6.2;
const RIM = 7,
  TOP = 6.7,
  inner: [number, number, number, number] = [-8.65, 21.4, -12.4, 21.4];
/** Where the root comes up: x, z, how wide it is there. */
export const KNUCKLES: [number, number, number][] = [[1, -8, 3.4], [6, -8, 4.4], [11, -4, 2.8], [15.6, 1, 3.2], [10.6, 4.4, 2.6], [6, 8, 5.4]];
/** Fibres along it, and what is left of the ground once a plant like this has been through it: more thread than earth. */
const bark: Coat = { tex: 'skein', solid: 'wood', cell: 99, uv: 2.1 },
  mat: Coat = { tex: 'planished', solid: 'stone', cell: 99 },
  earth: Coat = { tex: 'planished', solid: 'stone', cell: 99 };

/** Red from below, and less of it the higher one looks. Outside the vat its wall is in the way, and there is only what comes back off the roof. */
const lakelight =
  (own: number, dark: number): Dab =>
  ([x, y, z], n) => {
    const out = Math.max(-9.5 - x, -13 - z, 0),
      shade = out > 0 ? smooth(out * 0.35 + 5, out * 0.55 + 9, y) : 1,
      high = Math.exp(-Math.max(0, y - LEVEL) / 9),
      under = 0.5 - 0.5 * n[1],
      lit = shade * high * (0.1 + 0.9 * under ** 1.4);
    return [blend(blend(dark, own, out > 0 ? 0.6 + 0.4 * n[1] : 0.2 + 0.5 * under), 0xff4718, Math.min(1, lit * 1.76)), 0.82];
  };
/** By day: as far up as it stood, everything is the one red. */
const daylight =
  (own: number, dark: number): Dab =>
  ([x, , z], n, over) => {
    const wet = !over && x > inner[0] - 0.4 && z > inner[2] - 0.4,
      near = Math.exp(-(((x - 8) ** 2 + (z - 12) ** 2) / 260)),
      k = (0.25 + 0.4 * (0.5 + 0.5 * n[1])) * (0.7 + 0.8 * near);
    return [wet ? blend(0x8c2028, 0xff5238, k + 0.1) : blend(dark, own, k + 0.12), 0.8];
  };

/** The vat is all root. Here, where it splits, the scales of bark open
 * like a poppy and the red wells up between them. */
function bloom(m: Mason, dry: boolean) {
  const husk: Coat = { ...bark, tex: 'plain', solid: false, double: true },
    red = dry ? 0xad3043 : 0xff062d;
  // The swollen foot props up the lower petals, and carries a boot too.
  turned(m, -9.08, 0, -16.69, [[-0.1, 1.48], [0.36, 1.44], [0.92, 1.17], [1.21, 0.85], [1.99, 0.79], [2.84, 0.63]], 13,
    { ...bark, tint: 0x872134, glow: 0.48 }, { caps: 'top' });
  m.at(-8.99, 1.76, -16.96, Math.PI + 0.28, () => {
    // Each scale turns back at its own height. One thin edge catches the light.
    for (let i = 0; i < 17; i++) {
      const inner = i >= 10, a = i * (inner ? tau / 7 : tau / 10) + 0.3,
        length = (inner ? 0.93 : 1.46) * (1 + 0.13 * Math.cos(i * 7.3));
      const rows = Array.from({ length: 14 }, (_, j) => Array.from({ length: 13 }, (_, k): P => {
        const t = j / 13, u = k / 6 - 1, crease = Math.sin(5 * u + a + 0.93 * t),
          h = a + 0.34 * t + (inner ? 0.58 : 0.44) * u * (1 - 0.52 * t ** 6),
          r = 0.09 + length * t * (1 - 0.18 * u ** 2 + 0.04 * crease),
          cup = 0.21 * u ** 2 + 0.06 * crease + 0.12 * Math.sin(a * 5);
        return [r * Math.cos(h), r * Math.sin(h) * 0.94, (inner ? 0.28 : -0.04)
          + 0.48 * Math.sin(t * 3.28) + t * (0.42 + cup) - 0.39 * t ** 6];
      }));
      const lip = new Set(rows[13]);
      skin(m, rows, husk, (p, n) => {
        const t = Math.hypot(p[0], p[1]) / length,
          rim = lip.has(p) ? 1 : smooth(0.77, 1.12, t),
          base = blend(0x4c0629, red, smooth(0.24, 0.85, t - 0.12 * n[0]));
        return [shade(blend(base, 0xff9973, rim * 0.55), 0.94 + 0.16 * n[1]), dry ? 0.65 : 1];
      });
    }
    const seed = deco({ tex: 'planished', tint: 0x4b0b21, glow: 0.69 });
    m.bar([0, 0, -1.45], [0, 0, 0.77], 0.42, seed, 16, 0.29);
    for (let i = 0; i < 38; i++) {
      const a = i * 2.4, k = Math.sqrt((i + 1) / 38), r = k * 0.428,
        end: P = [r * Math.sin(a), r * Math.cos(a), 0.94 - 0.17 * k + 0.063 * Math.cos(i)];
      m.bar([end[0] * 0.52, end[1] * 0.52, 0.54], end, 0.025, seed, 6);
      m.bar(end, [end[0] * 1.07, end[1] * 1.07, end[2] + 0.085], 0.067,
        { ...seed, tint: k > 0.67 ? 0xffd764 : 0xff5216, glow: 1 }, 7, 0.046);
    }
  });
}

export const madder: Shape = (m, r) => {
  const low = drained(r),
    light = low ? daylight : lakelight,
    cut = low ? LEVEL : undefined,
    q = chance(m, 4, 4, 4, 4),
    wood = light(low ? 0xffc890 : 0xe09a68, low ? 0x9a6448 : 0x5a302c),
    soil = light(low ? 0xf4bc8c : 0x734052, low ? 0x90604a : 0x241829),
    bank = light(low ? 0xffcc98 : 0xa44536, low ? 0xb07c58 : 0x381a20);
  r.floor({ ...mat, tint: low ? 0xc8906c : 0x643741, glow: 0.34, cell: 1.7 });
  // Clay ground to powder under the roots. Where the dye sinks in,
  // a pale crust survives the fire and marks the old edge of the run.
  const mud: Dab = ([x, , z]) => {
    const grit = lumps(x, 0, z, 1.8), slope = lumps(x, 0, z, 7),
      path = smooth(2.4, 0, Math.abs(x + 17.32 + 0.68 * Math.sin(z * 0.72)) + grit * 0.36),
      ash = smooth(2.85, 0.24, Math.hypot(x + 15, z + 2) + 0.52 * grit),
      root = smooth(-18, -12, x + slope),
      rim = Math.min(...TRICKLE.map(([a, b, r]) => Math.hypot(x - a, z - b) / r)) + 0.14 * grit + 0.06 * slope,
      stain = smooth(1.64, 0.74, rim), salt = smooth(0.18, 0.025, Math.abs(rim - 1.14));
    let ground = blend(low ? 0x885338 : 0x301e28, low ? 0xecbd8c : 0xb5764b, 0.31 + 0.25 * slope + 0.09 * grit + 0.23 * path + 0.16 * root);
    ground = blend(ground, 0x241619, ash * 0.9);
    ground = blend(ground, low ? 0x8b4734 : 0xb42c25, stain * 0.9);
    return [blend(ground, 0xffb576, salt * (0.36 + grit * 0.22)), 0.53 + 0.18 * stain];
  };
  const clay: Coat = { ...mat, tex: 'wetcobble', solid: false };
  skin(m, Array.from({ length: 125 }, (_, j) => Array.from({ length: 39 }, (_, i): P => [-21.45 + i * 0.34, 0.007, 21.4 - 42.8 * j / 124])), clay, mud);
  skin(m, Array.from({ length: 16 }, (_, j) => Array.from({ length: 62 }, (_, i): P => [-8.53 + 29.93 * i / 61, 0.007, -14.4 - j * 7 / 15])), clay, mud);
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, { ...earth, tint: 0x5a4038, cell: 14 }, { reveal: { ...earth, tint: 0x9a7460 } });
  // The last fold at the south wall is narrower than a finger.
  // Back it with earth above the roots, well clear of the light well.
  m.box(0, 18, 20, 42.86, 0.32, 3.1, { ...earth, tint: 0x39202a }, 'st');
  const crown = (x: number, z: number) => 13.6 + 1.5 * lumps(x, 0, z, 13) + 2.4 * Math.exp(-((x - 8) ** 2 + (z - 2) ** 2) / 120),
    hole = (x: number, z: number, more = 0) => low && Math.hypot(x - 8, z - 12) < 3.7 + more;
  hollow(m, r, mat, soil, {
    round: [6, 2.6, 7, 6],
    each: 2.3,
    ys: [0, 1.6, 3.4, 5.2, LEVEL, 8, 10],
    off: (x, y, z) => (0.7 + 0.75 * lumps(x, y, z, 7)) * (z < -14 && x > 3 ? 0.35 : 1) + 0.5 * (1 - y / 10) ** 3,
    crown,
    rings: 8,
    open: (x, z) => hole(x, z),
    cut,
  });
  if (low) {
    // A hole somebody has opened, up through the bank to the yard.
    turned(m, 8, 13, 12, [[0, 4.4], [2, 4.2], [10.4, 3.4]], 16, { ...mat, tint: 0xffecd0, glow: 0.8 }, { inner: true, caps: false });
    for (const [R0, y, k] of [[4.5, 13.7, 0.9], [4.3, 12.9, 0.5]] as const) limb(m, Array.from({ length: 15 }, (_, i): P => {
      // Once round and a bit, past its own beginning: no seam.
      const a = (i / 12) * tau,
        R = R0 + 0.05 * i;
      return [8 + Math.sin(a) * R, y + 0.7 * Math.sin(a * 2 + y) + 0.3 * lumps(Math.sin(a) * 5, y, Math.cos(a) * 5, 5), 12 + Math.cos(a) * R];
    }), (t, a) => k * (1 + 0.14 * Math.sin(3 * a)) * Math.min(1, 0.05 + t * 7, 0.05 + (1 - t) * 7), { ...bark, solid: false }, wood, { n: 7, fine: 2 });
    eye(m, r, [4.7, 11.3, 8.7, 15.3], { down: 17, power: 2.4, bars: false });
  }

  /* The vat: its brick on the inside, and a bank of what was dug out for it on the outside. */
  tub(m, r, { in: inner, sides: 'nw', thick: 2.7, rim: RIM, level: LEVEL, dye: 'red', coat: { ...earth, tint: low ? 0xe8b080 : 0xd08c6c, foot: 0, cell: 3, glow: 0.4 }, over: { ...mat, tint: low ? 0xf8cc9c : 0xf0a880, glow: 0.5, cell: 3 }, gate: { side: 'n', at: -1, w: 4, h: 3.8 }, bare: true });
  if (!low) r.water(6.4, LEVEL, 4.5, 30, 33.8, LEVEL, 0xc8402a, { murk: 0.94, dye: 'red', mirror: 0xf0593a, glow: 0.5 });
  // Its inside, red to the line. (The tub's own stain is for rooms with less day in them.)
  if (low) for (const [y0, y1, t] of [[0.02, LEVEL, 0xe04a38], [LEVEL, RIM, 0xf0b484]] as const) {
    const coat: Coat = { ...mat, tint: t, glow: 0.65, solid: false, cell: 99 },
      [x0, x1, z0, z1] = [inner[0] + 0.03, inner[1], inner[2] + 0.03, inner[3]];
    m.quad([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], coat);
    for (const [a, e, lo] of [[x0, -3, y0], [-3, 1, Math.max(y0, 3.8)], [1, x1, y0]] as const) m.quad([a, lo, z0], [e, lo, z0], [e, y1, z0], [a, y1, z0], coat);
  }
  const foot: [number, number, number, number][] = [];
  for (const x of [-3.4, -5.4, -7.6, -9.6]) foot.push([x, -15.1, 0, -1]);
  foot.push([-11.35, -15.1, -0.7, -0.7]);
  for (let z = -13; z < 21.5; z += 2.15) foot.push([-11.35, z, -1, 0]);
  const slope = (y: number, x: number, z: number) => 0.03 + (1 - y / RIM) * (1.1 + 0.9 * lumps(x, y, z, 5)) + 0.8 * Math.max(0, 1 - y / 2) ** 2;
  skin(m, [0, 0.8, 2, 3.6, 5.4, RIM].map((y) => foot.map(([x, z, a, e]): P => {
    const out = slope(y, x, z) * (x > -4 ? 0.1 : x > -6 ? 0.6 : 1);
    return [x + a * out, y, z + e * out];
  })), earth, bank);
  bloom(m, low);
  // A half-burnt root has split the face of the bank just inside
  // the door. The live grain leads round the corner to the leak.
  const char: P[] = [[-3.5, 6.6, -15.22], [-5.8, 4.2, -15.66], [-7.6, 3.1, -16.32],
    [-10.8, 2.21, -16.68], [-12.85, 1.67, -14.4], [-13.46, 1.31, -10.5], [-13.22, 1.93, -6.2], [-12.95, 3.35, -2.6], [-11.8, 5, 2.2]];
  limb(m, char, (t, a) => (0.63 - 0.4 * t) * (1 + 0.13 * Math.sin(a * 4 + t * 19)), bark,
    (_, n) => [blend(0x280f22, 0xb32434, Math.abs(n[0]) * 0.4 + 0.42 * (1 - n[1])), 0.66], { n: 13, fine: 4 });
  for (let i = 0; i < 3; i++) {
    const path = char.map(([x, y, z], j): P => {
      const t = j / (char.length - 1), radius = 0.66 - 0.4 * t;
      return [x - radius * smooth(2.2, 4, j), y + 0.16 * Math.sin(j * 5 + i * 2), z - radius * smooth(4, 2.2, j)];
    });
    limb(m, path, t => 0.038 + 0.087 * Math.sin(19 * t + i) ** 2, deco(bark),
      ([, y]) => [low ? 0x952932 : blend(0xee0126, 0xff8052, Math.sin(y * 4 + i) ** 2), 1], { n: 6, fine: 5 });
  }
  if (!low) {
    m.lamp(-9.4, 1.82, -18.2, 0xff1232, 8.4, 6.6);
    m.lamp(-14.3, 1.86, -11.81, 0xff1431, 7, 4);
    r.halo(-9.21, 1.72, -17.92, 0xff5024, 1.3, 0.36, 0.22);
    r.halo(-9, 2.7, -16.6, 0xff511b, 3.4, 0.46, 0.16);
  }
  // Where it weeps: out of the bank, and over to the wax.
  if (!low) {
    const at = (y: number, w: number): P => [-11.35 - slope(y, -11.35, 4) - 0.12 - 0.1 * (y > 4 ? 0 : 1), y, 4 + w],
      red: Coat = { tint: 0xff5236, glow: 0.9, solid: false, cell: 99, double: true };
    for (const [y0, y1, w0, w1] of [[0.02, 0.8, 0.8, 0.42], [0.8, 2, 0.42, 0.24], [2, 3.6, 0.24, 0.14], [3.6, 4.6, 0.14, 0.02]]) m.quad(at(y0, -w0), at(y0, w0), at(y1, w1), at(y1, -w1), red);
    m.lamp(-14, 1.6, 4, 0xff3216, 10, 6);
  }

  // Thread by thread it has found its way through the bank as well: red all along the way from the one door to the other.
  if (!low) for (const [x0, y0, z1, y1, k] of [[-5, 4.6, -6, 2.4, 0.13], [-7.4, 2.6, 0.6, 3.6, 0.1], [-6.4, 5.6, 2.6, 4.9, 0.08]] as const) {
    const pts: P[] = [];
    for (let i = 0; i <= 9; i++) {
      // Along the north face to the corner, and south from there.
      const far = (i / 9) * (x0 + 11.35 + z1 + 15.1),
        y = y0 + (y1 - y0) * (i / 9) + 0.5 * Math.sin(i * 2.1 + y0),
        round = far > x0 + 11.35,
        [x, z] = round ? [-11.35, -15.1 + far - x0 - 11.35] : [x0 - far, -15.1],
        out = slope(y, x, z) * (round || x < -6 ? 1 : 0.6) + 0.02;
      pts.push(round ? [x - out, y, z] : [x, y, z - out]);
    }
    limb(m, pts, (t) => k * (0.4 + 1.2 * Math.sin(t * 3)), { ...bark, solid: false }, () => [0xff5a38, 0.9], { n: 4, fine: 2 });
  }

  /* The root. */
  const gnarl = (t: number, a: number) => 1 + 0.1 * Math.sin(3 * a + t * 11) + 0.06 * Math.sin(5 * a - t * 31);
  limb(m, [[-7.4, 16.5, -10.4], [-6, 11, -9.8], [-3.4, 6.9, -8.8], [1, 5.2, -8], [3.4, 4.6, -8.4], [6, 5.2, -8], [8.7, 4.6, -6.7], [11, 5.2, -4], [13.8, 4.6, -1.8], [15.6, 5.2, 1], [13.6, 4.6, 3.6], [10.6, 5.2, 4.4], [8.3, 4.7, 5.4], [6, 5, 8], [4.6, 6.4, 13], [4, 11, 17.4], [4.8, 17, 20]], (t, a) => (1.3 + 1.5 * Math.abs(2 * t - 1) ** 4) * gnarl(t, a), bark, wood, { n: 10, fine: 4, cut });
  for (const [x, z, w] of KNUCKLES) {
    const R = w * 0.54;
    turned(m, x, TOP - 1.5, z, [[0, R * 0.55], [0.7, R * 0.98], [1.25, R * 1.04], [1.5, R * 0.93]], 12, { ...bark, tint: low ? 0xc49c80 : 0xd0805c, glow: 0.42 }, { cap: { ...bark, tint: 0xffdcb8, glow: low ? 0.45 : 0.55 }, caps: 'top' });
    // Its rings: it has been worn flat by feet.
    turned(m, x, TOP, z, [[0.004, R * 0.62], [0.012, R * 0.56]], 12, deco({ tint: 0xc48a64, glow: 0.3 }), { cap: deco({ tex: 'skein', tint: 0xfff0d4, glow: low ? 0.5 : 0.6 }), caps: 'top' });
    // It holds on with these, and with the lake gone it stands on them.
    for (let i = 0, k = w > 3 ? 5 : 4; i < k; i++) {
      const a = (i / k) * tau + q() * 0.7,
        s = R * (1.45 + q() * 0.35),
        at = (o: number, y: number): P => [x + Math.sin(a) * o, y, z + Math.cos(a) * o];
      limb(m, [at(R * 0.4, 6), at(R * 1.05, 5.95), at(s, 4.7), at(s * 1.08, 2), at(s + 1.2, -0.1)].slice(0, low ? 5 : 3), (t) => (0.24 * R + 0.12) * (1 - (low ? 0.55 : 0.3) * t), bark, wood, { n: 6, fine: 2, cut });
    }
  }
  // A copper point for the Woad Vat. The pale canvas catches the light above the red.
  bag(m, r, 'firebag', [4.68, TOP + 0.01, 8.92], 2.26, 1.45, 0.94, 0.76, 0x72e6f8);
  for (const [x, z, w] of KNUCKLES) {
    const radius = w * 0.54;
    for (let j = 0; j < 9; j++) {
      const a = tau * j / 9 + x, foot = (k: number, y: number): P => [x + radius * Math.sin(a) * k, y, z + radius * Math.cos(a) * k];
      m.bar(foot(1.015, LEVEL - 0.06), foot(1.041, TOP - 0.24), 0.052, deco({ tint: low ? 0xa33520 : 0xff751a, glow: 0.97 }), 5, 0.016);
    }
    if (!low) {
      m.lamp(x, LEVEL + 0.28, z, 0xff390e, 9, 4);
      r.halo(x, LEVEL + 0.22, z, 0xff421c, radius * 2.8, 0.4, 0.08);
    }
  }
  // Those that only came to drink.
  const drinks: [P[], number, number][] = [
    [[[-2.5, 17, 20], [-2.6, 11, 17.6], [-4.6, 6, 15.6], [-5.6, 2.4, 14.4], [-7.4, -0.4, 13]], 2.9, 1.3],
    [[[17.6, 18, 16.4], [17, 11, 15.4], [18, 6.4, 13.4], [17, 2.6, 11.6], [15, -0.4, 10.4]], 3.2, 1.5],
    [[[21.4, 14, 5], [20.6, 10.4, 5.6], [20, 6.6, 6], [18.8, 2.4, 6.4], [18.4, -0.4, 7]], 1.5, 0.8],
    // Out of the west wall, over the rim and in: one goes under it.
    [[[-21.2, 9.6, -9.6], [-18, 10.4, -8.2], [-13.4, 9.6, -5.4], [-9.8, 7.4, -3], [-7.4, 5.2, -1], [-6.6, 2.4, 0], [-6.4, -0.4, 1]], 1.7, 1.1],
    [[[-21.2, 11.8, 10], [-18, 12.2, 11], [-13, 10, 12.4], [-9.6, 7.6, 11.4], [-7.6, 5, 9.6], [-6.6, 2, 8.6], [-6.2, -0.4, 8]], 1.3, 0.8],
    // Down the outside to the floor by the way in.
    [[[-16, 17, -21], [-15.6, 11, -19.4], [-16.6, 5, -18.6], [-17.8, 1.4, -17], [-19.6, -0.4, -14.8]], 1.3, 0.7],
  ];
  for (const [pts, a, b] of drinks) limb(m, pts, (t, k) => (a + (b - a) * t ** 0.7) * gnarl(t, k), bark, wood, { n: 10, fine: 3, cut });
  // Over the edge of the vat and down, with the bank between their toes.
  for (const [z, a, dz] of [[-9.6, 0.62, 1.6], [8.4, 0.8, -1.4], [15.4, 0.55, 1]] as const) limb(m, [[-8.4, 5.4, z - dz], [-9.8, 7.1, z - dz * 0.6], [-11.7, 7, z], [-13.2, 4.6, z + dz * 0.4], [-13.8, 2, z + dz], [-15.4, 0.2, z + dz * 1.8], [-17, -0.3, z + dz * 2.6]], (t, k) => a * (1.15 - 0.8 * t) * gnarl(t, k), bark, wood, { n: 8, fine: 2, cut });
  for (const [x, a] of [[-6.4, 0.7], [-9.9, 0.45]] as const) limb(m, [[x + 0.6, 5.4, -12.2], [x + 0.4, 7.1, -13.4], [x, 7, -15.2], [x - 0.5, 4.6, -16.4], [x - 0.9, 2, -16.9], [x - 0.4, 0.3, -17.8], [x + 0.6, -0.3, -18.8]], (t, k) => a * (1.15 - 0.8 * t) * gnarl(t, k), bark, wood, { n: 8, fine: 2, cut });
  // Where one goes into the ground the ground has come up round it, and a few thin ones go on along the top of it.
  for (const [x, z, a, k] of [[-15.7, -6.4, -1.2, 1], [-15.7, 5.6, -1.9, 1.1], [-15.7, 17, -1.2, 0.9], [-6.7, -18.1, 2.75, 1.1], [-10.2, -18.1, 2.75, 0.8], [-18.6, -15.9, -0.7, 1.4]] as const) {
    const up = 0.52 * k;
    // Longer the way the root goes than across, and no two of its sides alike.
    skin(m, [1, 0.72, 0.4, 0.02].map((t, j) => Array.from({ length: 11 }, (_, i): P => {
      const b = (i / 11) * tau,
        o = t * k * (1.5 + 0.22 * Math.sin(b * 3 + x) + 0.16 * Math.sin(b * 5 + z)),
        [u, v] = [Math.sin(b) * o * 0.85, Math.cos(b) * o * 1.3];
      return [x + u * Math.cos(a) + v * Math.sin(a), [-0.05, 0.42, 0.86, 1][j] * up, z - u * Math.sin(a) + v * Math.cos(a)];
    })), mat, soil, { closed: true });
    for (const [w, long] of [[-0.8, 1.9], [0.2, 2.4], [0.95, 1.7]] as const) {
      const at = (t: number, y: number): P => [x + Math.sin(a + w + 0.5 * Math.sin(t * 6 + x + w * 3)) * t * long * k, y, z + Math.cos(a + w + 0.5 * Math.sin(t * 6 + x + w * 3)) * t * long * k];
      limb(m, [at(0.2, up * 0.95), at(0.42, up * 0.7), at(0.62, up * 0.3), at(0.82, 0.03), at(1, -0.04)], (t) => 0.1 * k * (1.15 - t), { ...bark, solid: false }, wood, { n: 5, fine: 2 });
    }
  }
  // And along the roof, to where the water is.
  for (const [x0, z0, x1, z1, R] of [[-17, 17, -3, 4, 0.9], [20, -9, 8, -3, 1], [2, -20, 6, -6, 0.7], [-20, 0, -8, -8, 0.8], [20, 10, 11, 5, 0.7], [-10, 20, 3, 10, 0.6]] as const) {
    const pts: P[] = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const [x, z] = [x0 + (x1 - x0) * t + 1.6 * Math.sin(t * 6), z0 + (z1 - z0) * t];
      return [x, crown(x, z) - (t === 0 || t === 1 ? -0.8 : 0.1) - 3.4 * Math.max(0, Math.max(Math.abs(x), Math.abs(z)) / 21.4 - 0.72) * 2.4, z];
    });
    if (!hole(x1, z1, 2)) limb(m, pts, (t, a) => R * (1 - 0.6 * t) * gnarl(t, a), { ...bark, solid: false }, wood, { n: 7, fine: 3 });
  }
  // Hair.
  for (let i = 0; i < 46; i++) {
    const [x, z] = [-19 + q() * 38, -18 + q() * 37];
    if (hole(x, z, 1.4) || (z < -13 && x > 2)) continue;
    const y = crown(x, z) + 0.4 - (Math.max(Math.abs(x), Math.abs(z)) > 17 ? 1.6 : 0),
      long = 1.2 + q() * 3.4;
    limb(m, [[x, y, z], [x + q() - 0.5, y - long * 0.6, z + q() - 0.5], [x + (q() - 0.5) * 1.6, y - long, z + (q() - 0.5) * 1.6]], (t) => 0.09 * (1.1 - t), { ...bark, solid: false }, wood, { n: 3, fine: 1 });
  }

  // Up to the rim: the stokers' stair in the north-east.
  const step = { foot: 0, coat: { ...earth, tint: low ? 0xc4a48c : 0xb07a60, glow: 0.2 }, top: { ...slab, tint: low ? 0xe8d0b8 : 0xf0b890, glow: 0.25, cell: 3 } };
  flight(m, [6, 0, -16.45], [19.4, RIM, -16.45], 2.6, { ...step, rail: 'l' });
  shelf(m, [19.4, RIM, -16.45], [21.5, RIM, -16.45], 2.6, step);
  portal(m, r, 'dy-3');
  portal(m, r, 'dy-12', { lamp: false, tint: 0xffce84 });
  // Bleached wax left on the jambs even after the curtain has run away.
  const wax = r.doors['dy-12'];
  for (const s of [-1, 1]) {
    const z = wax.at[2] + s * (wax.wide * 0.5 + 0.24);
    for (let i = 0; i < 7; i++) {
      const h = 0.48 + 0.86 * Math.sin(i * 7 + s) ** 2;
      turned(m, -21.23 + 0.12 * Math.cos(i), 0, z + s * i * 0.16,
        [[0, 0.31], [0.17, 0.28], [0.3, 0.14], [h, 0.062], [h + 0.06, 0.024]], 9,
        deco({ tex: 'planished', tint: 0xffd286, glow: 0.95 }), { caps: 'top' });
    }
    m.lamp(-20.62, 1.42, z, 0xffb647, 4, 5);
    r.halo(-20.89, 0.74, z, 0xffb137, 1.84, 0.34, 0.15);
  }
  tap(m, r, -21.3, 0, -14, Math.PI / 2);
  // What spits: ends that have been smouldering since somebody dropped a pipe.
  for (const [x, z] of [[-15, -2], [-15, 12], [2, -16.6], [17.7, -2.6]] as const) {
    const y = x > 10 ? 12 : TOP - 0.1,
      up = crown(x, z) + 0.4;
    limb(m, [[x + 0.6, up, z + 0.4], [x - 0.3, (up + y) / 2 + 0.5, z - 0.2], [x, y + 0.12, z]], (t) => 0.26 * (1.2 - t), { ...bark, solid: false }, (p, n) => (p[1] < y + 0.9 ? [0xffa040, 1] : wood(p, n, true)), { n: 6, fine: 3, caps: 'b' });
    // A split seed head, charcoal outside, an ember caught in the
    // fingers. The sparks fall from the lowest point of the split.
    const R = x > 10 ? 0.58 : 0.96, height = Math.min(3.4, up - y);
    turned(m, x, y, z, [[0.04, 0.04], [0.46, 0.43 * R], [height * 0.44, 0.56 * R], [height * 0.74, 0.1]], 18,
      deco({ tex: 'planished', tint: 0xff8028, glow: 1 }));
    for (let i = 0; i < 11; i++) {
      const a = i * tau / 11, toe = 0.11 + 0.28 * Math.sin(7 * a) ** 2;
      const pts = [0, 0.16, 0.42, 0.72, 1].map((t): P => {
        const width = R * (0.12 + 0.78 * Math.sin(t * 3.1) + (1 - t) * toe);
        return [x + width * Math.sin(a + t), y + toe + t * (height - toe), z + width * Math.cos(a + t)];
      });
      limb(m, pts, t => R * (0.044 + 0.17 * Math.sin(t * 2.7)), deco(bark),
        ([, h]) => [blend(0xff5012, 0x341521, smooth(y, y + 1.35, h)), 0.86], { n: 7, fine: 2, caps: 'ab' });
    }
    m.lamp(x, y - 0.4, z, 0xff461b, 10.4, 5);
    r.halo(x, y + 0.6, z, 0xff6a17, 3.4, 0.65, 0.18);
    if (x < 10) {
      // A burnt patch directly under each shower. A few glowing cinders
      // lie in the joint that leads to the spill.
      for (let j = 0; j < 36; j++) {
        const t = j / 36, a = j * 2.4, w = 0.04 + 0.11 * (1 - t);
        const dx = x + Math.cos(a) * t * 1.24, dz = z + Math.sin(a) * t * 1.3;
        turned(m, dx, 0.01, dz, [[0, w], [w * 0.49, w * 0.78]], 6, deco({ tint: j % 4 ? 0x35161a : 0xff7d26, glow: 0.92 }), { caps: 'top' });
      }
      m.lamp(x, 0.6, z, 0xff4818, 6.6, 4);
    }
    r.mark('sparks', x, x > 10 ? 12 : 6.6, z);
  }
  r.mark('leak', LEAK[0], 0.02, LEAK[1]);
  for (const [x, z] of [[-16, 15], [-18, -8], [17.8, -18.6]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[-14, 8], [-16, -4], [0, -18]] as const) r.mark('haunt', x, 0, z);
  // Root goes in by the basket: cut to length on the bench, and as red inside as this.
  for (const [x, z, k] of [[-19.2, 17.6, 1], [-17.2, 18.8, 0.8], [-5.2, -19.8, 0.8]] as const) {
    turned(m, x, 0, z, [[0, 0.6 * k], [1 * k, 0.86 * k], [1.04 * k, 0.76 * k]], 12, { tex: 'plank', tint: 0x8c7258, cell: 1.6, solid: 'wood' });
    for (let i = 0; i < 9; i++) {
      const a = q() * tau;
      m.bar([x + Math.sin(a) * 0.2 * k, 0.9 * k, z + Math.cos(a) * 0.2 * k], [x + Math.sin(a) * 0.9 * k, (1.3 + q() * 0.3) * k, z + Math.cos(a) * 0.9 * k], 0.06, deco({ tint: shade(0xc85a48, 0.7 + q() * 0.5), glow: 0.2 }), 4, 0.02);
    }
  }
  // A stack of root hampers breaks the long sightline from the
  // Mordants' den to the dry corner where one waits for the fuse.
  for (const [x, z, h] of [[-5.7, -18.7, 1.92], [-5.6, -20.1, 1.36], [-5.8, -17.38, 1.54]]) {
    turned(m, x, 0, z, [[0, 0.59], [0.11, 0.66], [h - 0.12, 0.74], [h, 0.71]], 16,
      { tex: 'plank', tint: 0xb98154, solid: 'wood', glow: 0.38 }, { caps: 'top' });
    for (const y of [0.24, h - 0.21]) turned(m, x, y, z, [[0, 0.76], [0.095, 0.76]], 16,
      deco({ ...bark, tint: 0x75453a, glow: 0.34 }), { caps: false });
  }
  c.rubble(m, -13.6, 0, -11, 1.6, { ...earth, tint: 0x8a6450 }, { n: 7 });
  if (low) {
    m.quad([inner[0], 0.02, inner[3]], [inner[1], 0.02, inner[3]], [inner[1], 0.02, inner[2]], [inner[0], 0.02, inner[2]], { ...mat, tint: 0xe0503e, glow: 0.55, solid: false });
    r.mist(8, 1, 12, 7, 15, 7, 0xfff0d8, 0.05);
    m.lamp(8, 9, 12, 0xffe8cc, 26, 2.2);
    m.lamp(4, 4, -2, 0xffd8c0, 18, 1.2);
    r.mist(8, 0.1, 8, 26, 4, 26, 0xffc8a8, 0.015);
  } else {
    m.lamp(6, 9.4, 4, 0xff7048, 26, 1.8);
    m.lamp(-6, 9.4, 4, 0xff7048, 18, 1.4);
    r.mist(6, LEVEL - 0.2, 5, 28, 2.6, 30, 0xff6a30, 0.023);
  }
  m.lamp(0, 4.4, -18.4, 0xffa078, 11, 2);
  m.lamp(-9, 5, -18.6, 0xffb48c, 13, 2.2);
  m.lamp(-16, 5, -8, 0xffa884, 15, 1.8);
  m.lamp(-16, 5, 10, 0xffa884, 15, 1.8);
};
