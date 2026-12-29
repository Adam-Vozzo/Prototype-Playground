/**
 * One fire and two rooms. In the Boiler a pot as big as a chapel's nave stands on four legs over one flame, and everything else there is soot. The Steam
 * Lift is the chimney over the same fire: white all the way up, and through the grate at its foot, a long way down, there is that flame again.
 */
import type { Shape } from '../../types';
import { beam, d, deco, eye, flight, mix, piers, portal, roof, shelf, steamMain, tap, tau, tube, turned, WALL, type Coat, type Kit, type Mason, type P } from './cellar';
import { blind, paving, pale } from './bones';
import { vessel, haunch, landing, pressure } from './borne';
import { limb, lumps, skin, smooth, type Dab } from './skin';
import { arcade, blend, flat, shapes, steam, type Tone } from './steam';
import { boilerWork, liftWork } from './work';

const AMBER = 0xffa23c;
/** It stands on a candle end, and it is as big as somebody's thumb. */
function flame(m: Mason, x: number, y: number, z: number, h: number) {
  turned(m, x, y, z, [[0, 0.05], [0.16, 0.19], [0.36, 0.22], [0.66, 0.1], [1, 0.004]].map(([v, r]) => [v * h, r * h] as [number, number]), 9, deco({ tex: 'plain', tint: 0xffb648, glow: 1 }), { caps: false });
  turned(m, x, y - 0.01, z, [[0, 0.03], [0.1, 0.235], [0.3, 0.27], [0.44, 0.225]].map(([v, r]) => [v * h, r * h] as [number, number]), 9, deco({ tex: 'plain', tint: 0xfff2c4, glow: 1 }), { caps: false });
}

/* ---------- The Boiler ---------- */
const [X, Z] = [4, 8],
  FIRE: P = [X, 1.3, Z];
/** Soot, and what one flame can do about it. */
const soot: Tone = (x, y, z) => {
  const l = Math.hypot(x - FIRE[0], (y - FIRE[1]) * 1.15, z - FIRE[2]);
  return l < 9 ? blend(0xffb551, 0xb35835, smooth(1.5, 9, l)) : blend(0xb35835, 0x352237, smooth(9, 30, l));
};
const POT: [number, number][] = [[4.7, 0.05], [4.86, 1.4], [5.5, 2.9], [6.8, 4.3], [8.6, 5.4], [10.8, 5.95], [13.4, 5.8], [16, 4.9], [18.2, 3.4], [19.6, 2], [21, 1.35], [24.6, 1.25]];

/** Out of the white and into the soot: the flame reaches as far as the inner edge of a doorway, and loses itself in its thickness. */
function jambs(m: Mason, r: Kit, id: string, tint: number) {
  const { at, yaw, wide, high } = r.doors[id],
    coat: Coat = { tex: 'plain', solid: false, cell: 99, foot: 0, double: true },
    dim = 0x140b0a;
  // Its own frame: z 0 is the face of the wall towards the room, and the wall is WALL thick on this side of it.
  m.at(at[0] + Math.sin(yaw) * WALL, at[1], at[2] + Math.cos(yaw) * WALL, yaw, () => {
    for (const s of [-1, 1]) {
      const x = s * (wide / 2 - 0.012),
        zs = [0.23, 0.1, -0.12, -0.62],
        ts = [tint, blend(tint, dim, 0.42), blend(tint, dim, 0.9), dim];
      for (let i = 1; i < zs.length; i++) for (const [y0, y1, a, b] of [[0.02, high * 0.5, 1, 0.86], [high * 0.5, high, 0.86, 0.5]] as const) {
        const k = (t: number, v: number) => blend(dim, t, v);
        m.quad([x, y0, zs[i - 1]], [x, y0, zs[i]], [x, y1, zs[i]], [x, y1, zs[i - 1]], coat, undefined, { tint: [k(ts[i - 1], a), k(ts[i], a), k(ts[i], b), k(ts[i - 1], b)], glow: [0.95, 0.9, 0.9, 0.95] });
      }
    }
  });
}

export const boiler: Shape = (m, r) => {
  const dark: Coat = { tex: 'plaster', tint: 0x3a2622, solid: 'stone', cell: 14, foot: 0 },
    iron: Coat = { ...d.iron, tint: 0x7a5c48, cell: 3, glow: 0.12 };
  r.floor({ ...dark, solid: 'stone' });
  for (const s of ['n', 's', 'e', 'w'] as const) {
    r.wall(s, dark);
    steam(m, r, s, soot, { y0: 0.02, y1: 27.3, w: 3, h: 2.6, glow: 0.82, on: { tex: 'leached', solid: false, cell: 99 } });
    // A chapel: long windows, and nobody has ever washed them.
    const far = shapes(m, r, s, 0.7);
    far.band(arcade([-17, -8.6, 0, 8.6, 17], 2, 0, 13.5, 27), (u, y) => {
      const [x, z] = s === 'n' ? [u, -17.4] : s === 's' ? [-u, 17.4] : s === 'e' ? [17.4, u] : [-17.4, -u];
      return blend(soot(x, y, z), 0x0c0708, 0.5 - 0.44 * smooth(14, 23, y));
    }, 5);
  }
  // Its light on the floor, and where that stops.
  // The stoker has pushed the barrow up this aisle every day. The slate
  // between the two wheel tracks is where the flame is reflected.
  skin(m, Array.from({ length: 44 }, (_, j) => Array.from({ length: 71 }, (_, i): P => [-17.4 + i * 34.8 / 70, 0.012, 17.4 - j * 34.8 / 43])), { ...paving, tex: 'slab', solid: false }, (p) => {
    const [x, , z] = p, length = Math.hypot(x - X, z - Z),
      way = Math.abs(x - 4.3 + 0.11 * z - 0.33 * Math.sin(z / 4)),
      cart = smooth(0.52, 0, Math.abs(way - 1)) * smooth(4, 1, z),
      fire = smooth(4.8, 0, way) * smooth(-18, 5, z) * smooth(8, 1, z);
    return [blend(soot(...p), 0xffce7c, 0.56 * smooth(9, 2, length) + 0.21 * cart + 0.32 * fire), 0.57 + 0.34 * fire];
  });
  const vault = roof(m, r, 20, { coat: { ...dark, solid: false }, paint: (x, y, z) => ({ tint: blend(soot(x, y - 4, z), 0xffaf71, 0.16 + 0.52 * smooth(25, 2, Math.hypot(x + 10, z - 7))), glow: 0.86 }) });
  piers(m, r, 20, () => 0, { coat: { ...paving, tex: 'slab', tint: 0x5c3a2c, glow: 0.1 } });

  /* The pot. What one sees of it is its belly, from underneath. */
  const belly: Dab = (p, n) => {
    const to = [FIRE[0] - p[0], FIRE[1] - p[1], FIRE[2] - p[2]],
      l = Math.hypot(...to),
      face = Math.max(0, (n[0] * to[0] + n[1] * to[1] + n[2] * to[2]) / l);
    // From the gallery one is above its middle: what the flame throws against the west wall comes back on its shoulder, and stops where it turns away.
    const rim = Math.max(0, -0.94 * n[0] + 0.34 * n[2]) ** 1.3 * smooth(8.6, 12, p[1]) * smooth(20.6, 17.4, p[1]);
    const a = Math.atan2(p[0] - X, p[2] - Z);
    const fire = smooth(4.8, 7, p[1]) * smooth(14, 6, p[1]),
      bright = Math.max(rim, fire * 0.72, face * smooth(15, 5, l)),
      edge = smooth(0.36, 0, Math.abs(p[1] - 8.6)),
      burn = smooth(6.9, 4.8, p[1]),
      body = blend(blend(0x863618, 0xff9841, 0.24 + 0.7 * bright), 0x341925, burn);
    return [blend(body, 0xffda72, 0.54 * edge), 0.88 + 0.07 * Math.cos(12 * a) + 0.04 * lumps(...p, 3)];
  };
  const n = 48,
    ring = (y: number, R: number): P[] => Array.from({ length: n }, (_, i) => [X + Math.sin((i / n) * tau) * R, y, Z + Math.cos((i / n) * tau) * R]);
  skin(m, POT.map(([y, R]) => ring(y, R)), { tex: 'planished', solid: 'metal', cell: 99 }, belly, { closed: true, uv: (i, j) => [i * 16 / n, POT[j][0] / 2] });
  // Each gore of copper is turned over the next one, then riveted
  // through the strap. From the high door one sees the steam dome.
  const seam = deco({ tex: 'iron', tint: 0x984b25, glow: 0.57 }),
    brass = deco({ tex: 'planished', tint: 0xffb659, glow: 0.85 });
  for (let i = 0; i < n; i++) {
    const a = tau * i / n, at = (y: number, R: number): P => [X + Math.sin(a) * R, y, Z + Math.cos(a) * R];
    if (i % 12 === 4) {
      const oxide = deco({ tex: 'iron', tint: 0x528779, glow: 0.61 });
      m.bar(at(13.3, 5.83), at(10.8, 5.99), 0.076, oxide, 6, 0.02);
    }
    if (i % 4 === 0) tube(m, POT.slice(1, -1).map(([y, R]) => at(y, R + 0.012)), 0.065, seam, { n: 6 });
    for (const [y, R] of [[8.6, 5.55], [13.4, 5.96], [18.2, 3.6]]) m.bar(at(y, R), at(y, R + 0.12), 0.105, brass, 7);
  }
  for (const y of [20.96, 23.44]) turned(m, X, y, Z, [[0, 1.26], [0.1, 1.62], [0.35, 1.62], [0.45, 1.26]], 28, brass, { caps: false });
  // Feed the vent from the dome. The round handwheel stands above the
  // last landing, with its shaft seated in the rising main.
  tube(m, [[3, 22.2, 8], [-3.5, 22.2, 8], [-4.3, 22.36, 8], [-4.9, 23, 8], [-5, 24, 8], [-5, 27.5, 8]], 0.42, { ...iron, tex: 'planished', tint: 0xe48a46, glow: 0.48 }, { n: 14 });
  m.bar([-5, 23.4, 8], [-6.65, 23.4, 8], 0.24, brass, 12);
  const wheel = (i: number): P => [-6.5, 23.4 + 1.47 * Math.sin(i * tau / 30), 8 + 1.47 * Math.cos(i * tau / 30)];
  for (let i = 0; i < 30; i++) {
    m.bar(wheel(i), wheel(i + 1), 0.125, brass, 7);
    if (i % 5 === 0) m.bar([-6.5, 23.4, 8], wheel(i), 0.076, seam, 6);
  }
  m.lamp(-5.8, 22.8, 10, 0xff9838, 13, 2.3);
  for (const [y, R] of [[8.6, 5.46], [13.4, 5.86], [18.2, 3.5]] as const) skin(m, [ring(y - 0.2, R), ring(y - 0.12, R + 0.12), ring(y + 0.14, R + 0.12), ring(y + 0.24, R - 0.06)], { tex: 'plain', solid: false, cell: 99 }, (p, k) => [blend(soot(...p), 0xffb466, 0.5 * Math.max(0, 0.3 - k[1]) + (y > 10 ? 0.75 * Math.max(0, -k[0]) * Math.max(0, 0.75 - k[1]) : 0)), 0.8], { closed: true });
  // Four legs, bent under it, and what stands on the floor round them.
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2,
      at = (R: number, y: number): P => [X + Math.sin(a) * R, y, Z + Math.cos(a) * R];
    limb(m, [at(5, 8), at(6.4, 6.6), at(6.2, 3.4), at(5.8, 1.5), at(6.05, 0.3)], (t) => 0.62 - 0.3 * t + (t > 0.93 ? 0.3 : 0), { tex: 'plain', solid: 'metal', cell: 99 }, belly, { n: 8, fine: 2 });
    // It ends in a foot as broad as it is thick at the top, on a block let into the floor, and round that the stone has gone black.
    const [x, , z] = at(6.05, 0);
    m.at(x, 0, z, a, () => m.box(0, 0, 0, 2.5, 0.16, 2.5, { ...paving, tex: 'slab', tint: 0x6a4434, cell: 2, glow: 0.12 }, 'b'));
    turned(m, x, 0.16, z, [[0, 1.02], [0.12, 1.04], [0.24, 0.94], [0.46, 0.6], [0.62, 0.46]], 12, { tex: 'plain', tint: 0x2c1812, solid: 'metal', cell: 99, glow: 0.4 }, { cap: { tex: 'plain', tint: 0x2c1812, cell: 99, glow: 0.4 }, caps: 'top' });
  }
  turned(m, X, 0, Z, [[0.013, 3.9], [0.2, 3.7], [0.24, 3.2], [0.1, 2.9]], 24, { ...paving, tex: 'slab', tint: 0x9a6040, cell: 2, glow: 0.3 }, { caps: false });
  // It has eaten candle ends for eleven generations, and here is what is left of them.
  turned(m, X, 0.02, Z, [[0, 1.3], [0.16, 1.15], [0.24, 0.62], [0.66, 0.5], [0.72, 0.42]], 12, { tex: 'plain', tint: 0xf0b878, solid: 'stone', cell: 99, glow: 0.8 });
  for (let i = 0; i < 9; i++) {
    const [a, R] = [i * 2.4, 1.5 + ((i * 7) % 5) * 0.26];
    turned(m, X + Math.sin(a) * R, 0.1, Z + Math.cos(a) * R, [[0, 0.17], [0.16 + ((i * 3) % 4) * 0.1, 0.14]], 7, deco({ tex: 'plain', tint: i % 3 ? 0xd89a60 : 0xf0c090, glow: 0.7 }));
  }
  // A tall, solid wick holds the flame above one's head.
  turned(m, X, 0.69, Z, [[0, 0.24], [0.21, 0.21], [0.49, 0.12]], 12, { tex: 'roving', solid: 'wood', tint: 0x54251c, glow: 0.54 });
  flame(m, X, 1.18, Z, 0.81);
  r.mark('wick', X, 0.14, Z - 2.1);
  m.lamp(X, 1.6, Z, AMBER, 22, 7);
  m.lamp(X - 4, 2.4, Z - 6, AMBER, 16, 1.6);
  r.halo(X, 1.2, Z, 0xffb454, 2.6, 0.55, 0.16);
  r.halo(X, 1.6, Z, 0xff832c, 6.2, 0.24, 0.13);
  r.mist(X, 0, Z, 14, 6, 13, 0xff9848, 0.024);

  // The stokers' gallery, up beside it to where the hole is: an edge of light on every step, and nothing else of it.
  const deck = { coat: iron, top: { tex: 'grate', tint: 0xd89860, solid: 'metal', cell: 3, glow: 0.3 } as Coat, thick: 0.24, edge: 0xb8642a };
  // The keeper leaves a light on each newel. Let it graze the treads.
  for (const [y, z] of [[0, -13.48], [7.2, 1.86]])
    d.light(m, r, -14.56, y - 0.026, z, { kind: 'post', h: 2.18, yaw: -Math.PI / 2, color: 0xffbe74, size: 1.5, reach: 10, power: 6.8 });
  flight(m, [-15.9, 0, -13.5], [-15.9, 7.2, -0.8], 2.7, { ...deck, rail: 'l' });
  shelf(m, [-15.9, 7.2, -0.8], [-15.9, 7.2, 2.1], 2.8, { ...deck, hold: 'r', rail: 'l' });
  flight(m, [-15.9, 7.2, 2.1], [-15.9, 14.2, 14.5], 2.7, { ...deck, rail: 'l' });
  shelf(m, [-15.9, 14.2, 14.5], [-15.9, 14.2, 17.4], 2.8, { ...deck });
  flight(m, [-14.5, 14.2, 15.95], [-7, 18.4, 15.95], 2.8, { ...deck, rail: 'l' });
  shelf(m, [-5.6, 18.4, 17.4], [-5.6, 18.4, 11.7], 2.8, { ...deck, rail: 'r' });
  flight(m, [-7, 18.4, 13], [-13.4, 22, 13], 2.6, { ...deck, rail: 'r' });
  shelf(m, [-15.35, 22, 14.3], [-15.35, 22, 7.8], 3.9, { ...deck, hold: 'l', rail: 'r' });
  for (const [x, y, z] of [[-14, 9.6, 1], [-13, 16.6, 15], [-12, 24, 11]] as const) m.lamp(x, y, z, 0xffb070, 13, 2.2);
  // The gallery is slung from iron shoes let into the vault.
  m.lamp(-10.4, 25.1, 6, 0xffbd83, 20, 4.3);
  m.lamp(-14, 21.1, 0, 0xea8e50, 18, 3.8);
  for (const [x, z, y] of [[-13.52, 8.2, 22], [-13.52, 11.52, 22], [-4.36, 16.8, 18.4], [-6.78, 12.1, 18.4]]) {
    const top = vault(x, z);
    m.bar([x, y - 0.19, z], [x, top, z], 0.07, iron, 8);
    for (const h of [y - 0.16, top - 0.45]) turned(m, x, h, z, [[0, 0.14], [0.28, 0.16], [0.38, 0.26]], 10, brass);
  }
  // The little shade is folded sheet brass, on the right jamb.
  const [sx, sy, sz] = [-16.89, 22.95, 12.75];
  m.box(-17.1, sy - 0.48, sz, 0.76, 0.12, 1.14, iron, 'w');
  turned(m, sx, sy - 0.36, sz, [[0, 0.26], [0.09, 0.22], [0.14, 0.08], [0.47, 0.07]], 12, brass);
  m.bar([sx, sy + 0.65, sz], [-17.45, sy + 0.65, sz], 0.05, iron, 7);
  const fold = (k: number, h: number): P => {
    const a = k * tau / 24, r = (k % 2 ? 0.42 : 0.54) * (1 - h * 0.74);
    return [sx + Math.sin(a) * r, sy + 0.19 + h * 0.49, sz + Math.cos(a) * r];
  };
  for (let i = 0; i < 24; i++) m.quad(fold(i, 0), fold(i + 1, 0), fold(i + 1, 1), fold(i, 1), { ...brass, double: true, tint: i % 2 ? 0x995237 : 0xe7ac66 });
  r.mark('shade', sx, sy, sz);
  steamMain(m, r, { tex: 'plain', tint: 0x5c3222, glow: 0.4 });
  portal(m, r, 'dy-10', { tint: 0x8a6048 });
  portal(m, r, 'dy-11', { tint: 0x8a6048 });
  jambs(m, r, 'dy-10', 0xd87c34);
  jambs(m, r, 'dy-11', 0x7c421e);
  tap(m, r, -17.3, 0, -6, Math.PI / 2);
  for (const [x, z] of [[-10, 2], [-6, -10], [12, 14]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[-4, 6], [4, -6], [-10, 12]] as const) r.mark('haunt', x, 0, z);
  boilerWork(m, r);
};

/* ---------- The Steam Lift ---------- */
const GREEN = 0x426256;
const patina: Dab = ([x, y, z], n) => {
  const streak = lumps(x * 4, y * 0.52, z * 4, 2.6),
    rubbed = smooth(-0.23, 0.42, streak - 0.28 * n[0] + 0.13 * Math.sin(y * 1.25));
  return [blend(blend(0x382722, 0xae6840, 0.52 - 0.31 * n[2]), blend(0x233d38, 0x609381, 0.55 - 0.31 * n[0]), rubbed), 0.52];
};

export const steamlift: Shape = (m, r) => {
  const wall: Coat = { tex: 'plaster', tint: 0x333239, solid: 'stone', cell: 14, foot: 0, glow: 0.2 },
    ground: Coat = { ...paving, tint: 0x92614a, glow: 0.18, cell: 1.6, solid: 'stone' },
    H = 4;
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, wall);
  vessel(m);
  pressure(m, r);
  /* The floor has a hole in it, the hole has a grate on it, and a long way down it isn't dark. */
  for (const [x0, x1, z0, z1] of [[-12, 12, -12, -H], [-12, 12, H, 12], [-12, -H, -H, H], [H, 12, -H, H]] as const) m.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], ground);
  const n = 16,
    ring = (R: number, y: number, box: number): P[] =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * tau + tau / 8,
          [s, c] = [Math.sin(a), Math.cos(a)],
          k = mix(1, 1 / Math.max(Math.abs(s), Math.abs(c)), box);
        return [s * R * k, y, c * R * k];
      });
  skin(m, [ring(1.5, -6, 0), ring(2.4, -3.7, 0), ring(2.9, -2.4, 0.2), ring(3.4, -1.1, 0.6), ring(H, 0, 1)], { tex: 'plain', solid: 'stone', cell: 99, foot: 0 }, ([, y]) => [y < -3.6 ? blend(0xff9430, 0xa84c1c, smooth(-6, -3.6, y)) : blend(0xa84c1c, 0x241618, smooth(-3.6, -0.8, y)), 1], { closed: true, flip: true, bands: true });
  m.poly(ring(1.5, -5.96, 0), flat(0xc8601c));
  flame(m, 0, -5.9, 0, 3.4);
  m.clip(0, -0.1, 0, 2 * H, 0.12, 2 * H, 'grate');
  for (let i = -5; i <= 5; i++) (m.box(i * 0.7, -0.08, 0, 0.09, 0.1, 2 * H, deco({ tex: 'plain', tint: 0x4a5250, cell: 99, glow: 0.3 }), 'bns'), i % 5 || m.box(0, -0.12, i * 0.7, 2 * H, 0.09, 0.09, deco({ tex: 'plain', tint: 0x4a5250, cell: 99, glow: 0.3 }), 'bew'));
  for (const [a, e] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) beam(m, [a[0] * H, 0.04, a[1] * H], [e[0] * H, 0.04, e[1] * H], 0.3, 0.14, deco({ tex: 'iron', tint: 0x5c6a68, cell: 99 }));
  m.lamp(0, 1, 0, 0xff9c42, 16, 7);
  r.halo(0, 0.27, 0, AMBER, 7, 0.48, 0.1);
  r.halo(0, -4.4, 0, AMBER, 7, 0.6, 0.15);

  // Round the wall, four sides to a turn, with a bite out of every one where a jet has been at it. What bears it: borne.ts.
  const W = 2.7,
    e = 10,
    out = 2.75,
    way = { coat: { ...pale, tint: 0x957569, glow: 0.2, cell: 2 }, top: { ...pale, tint: 0xf5d7ae, glow: 0.4, cell: 2 }, thick: 0.5 };
  shelf(m, [6, 2, e], [-11.4, 2, e], W, { ...way, foot: 0 });
  // The first is brick down to the floor, with two arches in it one could keep a barrow under.
  flight(m, [-e, 2, 8.4], [-e, 7, -1.6], W, { ...way, foot: 0, rail: '' });
  haunch(m, r, 'w', [-8.4, 2], [1.6, 7], out, true);
  m.at(-8.65, 0, 0, Math.PI / 2, () => blind(m, [[-5, 1.05, 1.2], [-1.4, 1.25, 2.7]], 0));
  // The landings are gratings, so that one can see what is under one: from the top of the works to the fire.
  landing(m, r, 'w', 1.6, 4, 7, out, [3.3]);
  landing(m, r, 'w', 6.8, 11.4, 7.8, out, [7.3, 9.6]);
  flight(m, [-8.6, 7.8, -e], [1.6, 13.4, -e], W, way);
  haunch(m, r, 'n', [-8.6, 7.8], [1.6, 13.4], out);
  landing(m, r, 'n', 3.8, 11.4, 14.4, out, [4.3, 6.6, 9]);
  flight(m, [e, 14.4, -8.6], [e, 20.4, 2], W, way);
  haunch(m, r, 'e', [-8.6, 14.4], [2, 20.4], out);
  landing(m, r, 'e', 4.6, 11.4, 21.2, out, [5.1, 7.6]);
  landing(m, r, 's', -8.56, -6.6, 21.2, out, [-7.2]);
  flight(m, [6.6, 21.2, e], [-3, 26.8, e], W, way);
  haunch(m, r, 's', [-6.6, 21.2], [3, 26.8], out);
  landing(m, r, 's', 3, 11.4, 26.8, out, [4, 6.4, 8.8]);
  flight(m, [-e, 26.8, 8.6], [-e, 30, 2.6], W, way);
  haunch(m, r, 'w', [-8.6, 26.8], [-2.6, 30], out);
  landing(m, r, 'w', -2.6, 3, 30, out, [-1.6, 0.3, 2.3]);
  const strut = deco({ tex: 'iron', tint: 0x5c706e, cell: 99, glow: 0.2 });

  // The iron strings take the thin ends of the flights on the same crossbars as the grates.
  const string = (a: P, b: P, dx: number, dz: number) => {
    for (const side of [-1, 1]) {
      const at = ([x, y, z]: P, h: number): P => [x + dx * side, y - h, z + dz * side];
      beam(m, at(a, 0.27), at(b, 0.27), 0.25, 0.42, strut);
      for (const p of [a, b]) {
        const [x, y, z] = at(p, 0.59);
        m.box(x, y, z, 0.41, 0.56, 0.41, strut);
        m.bar([x - dx * 0.22, y + 0.34, z - dz * 0.22], [x + dx * 0.22, y + 0.34, z + dz * 0.22], 0.091, deco({ tex: 'iron', tint: 0xe0ac70, glow: 0.48 }), 6);
      }
    }
  };
  string([-8.6, 7.8, -e], [1.6, 13.4, -e], 0, 1.33);
  string([e, 14.4, -8.6], [e, 20.4, 2], 1.33, 0);
  string([6.6, 21.2, e], [-3, 26.8, e], 0, 1.33);
  string([-e, 26.8, 8.6], [-e, 30, 2.6], 1.33, 0);

  /* One green pipe, out of the floor and up beside one all the way. */
  const [px, pz] = [7.3, 7.3];
  limb(m, [[px, -0.05, pz], [px, 9, pz], [px, 18, pz], [px, 26.4, pz], [px + 0.8, 28.6, pz + 0.8], [10.4, 30, 10.4]], () => 0.84, { tex: 'planished', solid: 'metal', cell: 99 }, patina, { n: 16, fine: 5 });
  const flange = deco({ tex: 'planished', tint: 0x975b35, glow: 0.42 });
  for (const y of [0, 6.4, 12.8, 19.2, 25.6]) {
    turned(m, px, y, pz, [[0, 0.82], [0.06, 1.09], [0.19, 1.09], [0.22, 1], [0.26, 1.09], [0.4, 1.09], [0.46, 0.82]], 18, flange, { caps: false });
    for (let j = 0; j < 10; j++) {
      const a = tau * j / 10, x = px + 0.96 * Math.sin(a), z = pz + 0.96 * Math.cos(a);
      m.bar([x, y + 0.01, z], [x, y + 0.46, z], 0.078, strut, 6);
      if (y && j % 4 === 1) m.bar([x, y + 0.14, z], [px + 0.837 * Math.sin(a), y - 1.64 - j * 0.23, pz + 0.837 * Math.cos(a)], 0.053, { ...flange, tint: 0x457b61 }, 6, 0.012);
    }
  }
  steamMain(m, r, { tex: 'planished', tint: GREEN, glow: 0.39 }, 'both');
  for (const y of [9, 19.8]) beam(m, [px, y, pz], [11.4, y, 11.4], 0.2, 0.3, strut);

  // The feed screws round the shoulder, then disappears into the neck.
  const coil = Array.from({ length: 89 }, (_, j): P => {
    const t = j / 88, a = tau * (0.125 + (Math.sqrt((t - 0.33) ** 2 + 0.004) + t - 0.33) * 0.91),
      R = 10.25 - 2.4 * smooth(0, 0.19, t) - 4.14 * smooth(0.41, 0.87, t);
    // Take the first bend high enough to clear the crown of the dial.
    const rise = 2.45 * smooth(0.23, 0.4, t) * smooth(0.83, 0.43, t);
    return [R * Math.sin(a), 26 + 20 * t + rise, R * Math.cos(a)];
  });
  limb(m, coil, () => 0.48, { tex: 'planished', solid: 'metal' }, patina, { n: 14, fine: 1 });
  for (let i = 1; i < 88; i += 7) {
    const [x, y, z] = coil[i];
    const [dx, dy, dz] = coil[i + 1].map((p, k) => p - coil[i][k]);
    const len = Math.hypot(dx, dy, dz), h = Math.hypot(dx, dz);
    const at = (v: number, u = 0, w = 0): P => [x + dx * v / len + dz * u / h - dx * dy * w / (h * len),
      y + dy * v / len + h * w / len, z + dz * v / len - dx * u / h - dz * dy * w / (h * len)];
    for (const k of [-1, 1]) m.bar(at(k * 0.012), at(k * 0.113), 0.644, flange, 16);
    for (let j = 0; j < 8; j++) {
      const a = j * tau / 8, u = 0.557 * Math.cos(a), w = 0.557 * Math.sin(a);
      m.bar(at(-0.151, u, w), at(0.151, u, w), 0.053, strut, 6);
    }
    if (i > 34) m.bar([x, y, z], [x * 1.44, y, z * 1.44], 0.11, strut, 7);
  }
  m.bar(coil[88], [coil[88][0] * 1.5, 46, coil[88][2] * 1.5], 0.48, { tex: 'iron', tint: GREEN, solid: 'metal' }, 12);
  // The lid of the sky, far up.
  eye(m, r, [-3.5, 3.5, -3.5, 3.5], { y: 55.4, down: 24, power: 1.6 });
  r.ceiling(wall, { y: 55.45 });
  r.mark('breath', 0, 0.4, 0);
  r.mist(0, 0.2, 0, 7, 12, 7, 0xffc27c, 0.048);
  r.mist(0, 9, 0, 9, 26, 9, 0x42e6b7, 0.022);
  r.mist(0, 20, 0, 11, 26, 11, 0x70ffda, 0.013);
  portal(m, r, 'dy-9', { tint: 0xd8dcd4 });
  portal(m, r, 'dy-10', { tint: 0xf3ba76 });
  m.lamp(0.5, 3.4, 9.4, 0xff732a, 10, 6);
  for (const [y, k] of [[14, 0.36], [28, 0.42], [42, 2.5]] as const) m.lamp(0, y, 0, 0xfff4e8, 19, 1.3 * k);
  for (const [x, z] of [[5.6, 3], [-5.8, 3], [3, -5.8]] as const) r.mark('den', x, 0, z);
  for (const [x, y, z] of [[0, 8, 0], [2, 18, 2], [-2, 27, -1]] as const) r.mark('haunt', x, y, z);
  liftWork(m, r);
};
