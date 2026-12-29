/** Work too large to clear away. Each piece belongs to the room around it. */
import type { Mason, P } from '../../../areas/mason';
import { beam, deco, drape, sag, tau, tube } from '../../kits/common';
import { bars, stock, web } from './broadcloth';

const oak = deco({ tex: 'beech', tint: 0x542e38 });
const gilt = deco({ tex: 'beech', tint: 0xffbc67, glow: 0.36 });
const linen = (tint: number, glow = 0.39) => deco({ tex: 'cloth', tint, glow, double: true, uv: 3.4 });

/** The last wage sheet, unrolled from the edge of the desk down all three
 * open drawers. The bottom corner is still curling round the brass weight. */
export function wages(m: Mason) {
  const wine = 0x9c2144;
  const paper = (tint: number, glow = 0.38) => deco({ tex: 'cloth', tint, glow, double: false, uv: 3.4 });
  const path: P[] = [[-5.8, 4.94, 3.42], [-3.3, 4.94, 3.42], [-3.03, 4.88, 3.42], [-2.85, 4.7, 3.42],
    [-2.5, 3.82, 3.42], [-2.15, 3.61, 3.42], [-1.74, 3.56, 3.42], [-1.51, 3.4, 3.42],
    [-1, 2.4, 3.48], [-0.78, 2.19, 3.51], [-0.18, 2.09, 3.57], [0.1, 1.93, 3.58],
    [0.73, 1.11, 3.61], [0.98, 0.97, 3.68], [1.4, 0.9, 3.75], [1.69, 0.72, 3.83],
    [1.81, 0.3, 3.98], [2.12, 0.1, 4.1], [3.1, 0.08, 4.32], [4.35, 0.08, 4.5],
    [5.6, 0.08, 4.55], [6.32, 0.14, 4.72], [6.55, 0.32, 4.82], [6.67, 0.59, 4.85]];
  const point = (u: number, t: number, lift = 0): P => {
    const k = Math.min(Math.floor(t), path.length - 2), p = path[k], q = path[k + 1];
    const x = p[0] + (q[0] - p[0]) * (t - k), y = p[1] + (q[1] - p[1]) * (t - k);
    return [x + lift, y + lift + 0.026 * Math.cos(u * 6 + t), p[2] + (q[2] - p[2]) * (t - k) + (u - 0.5) * 1.59];
  };
  for (const [a, b, tint] of [[0, 0.09, wine], [0.09, 0.12, 0xd6893e], [0.12, 0.82, 0xffe9b2], [0.82, 1, wine]]) {
    drape(m, 5, path.length - 1, (u, v) => point(a + u * (b - a), v * (path.length - 1)), { ...paper(tint, 0.63), solid: 'cloth' }, { wide: 1.59 * (b - a), high: 14 });
  }
  for (let i = 0; i < 48; i++) {
    const t = 0.3 + i * 0.47;
    const p = (u: number, v: number) => point(u, t + v * 0.091, 0.026);
    drape(m, 4, 1, (u, v) => p(0.18 + (0.22 + 0.24 * Math.abs(Math.sin(i * 5))) * u, v), paper(0x653946), { wide: 0.52, high: 0.06 });
    drape(m, 1, 1, (u, v) => p(0.71 + 0.06 * u, v), paper(wine), { wide: 0.09, high: 0.07 });
  }
  m.bar([6.34, 0.33, 3.99], [6.34, 0.33, 5.69], 0.23, { ...gilt, solid: 'wood' }, 14);
  for (const [x, y] of [[1.34, 0.46], [-0.26, 1.76], [-1.76, 3.18]]) {
    // The brass pulls are a child's span below the gilt lip.
    for (const z of [0.66, 4.13]) m.bar([x, y, z], [x + 0.19, y, z], 0.17, gilt, 8);
    m.box(x, y + 0.19, 2.4, 0.06, 0.064, 3.9, gilt);
    m.box(x - 0.16, y + 0.266, 2.4, 0.47, 0.08, 4.18, oak);
  }
  bars(m, 4.82, 0, 2.32, 7.1, 6, 1.1, 0xffb976);
  m.lamp(2.7, 3.12, 4.73, 0xffce86, 7.6, 4.8);
  m.lamp(-2.2, 3.2, -4.5, 0x7db5ff, 12, 3.1);
  m.lamp(1.44, 1.56, 10.04, 0xffaf6a, 5, 2.7);
}

/** Empty bobbins on a plumb line, each too small for the next tenant.
 * The queue winds down beside them, and the last is the size of a fist. */
export function shells(m: Mason) {
  const centre = (h: number): P => [-0.9 + 0.95 * Math.cos(h * 0.39), h, 1 + 0.91 * Math.sin(h * 0.39)];
  beam(m, [-15.5, 23.26, 1], [15.5, 23.26, 1], 0.48, 0.56, oak);
  tube(m, Array.from({ length: 50 }, (_, i) => centre(0.1 + i * 23.3 / 49)), 0.099, linen(0xee8747), { n: 7 });
  for (const [i, h] of [20.23, 16.3, 12.8, 9.82, 7.3, 5.22, 3.53, 2.16, 1.02].entries()) {
    const r = 2.39 - 0.25 * i;
    const [x, y, z] = centre(h);
    const at = (w: number, a: number, d: number): P =>
      [x + d * r, y + r * (w * Math.sin(a) + 0.22 * d), z + r * (w * Math.cos(a) + 0.24 * d)];
    for (const [a, b] of [[-0.77, -0.59], [0.56, 0.74]]) {
      const face = (v: number, d: number, t: number) => at(v, t * tau, d);
      drape(m, 28, 1, (u, v) => face(1, a + (b - a) * v, u), linen(0x5c2a31), { wide: 6.28 * r, high: 0.18 * r });
      for (const d of [a, b]) {
        for (const [lo, hi, tint] of [[0.28, 0.39, 0x56282d], [0.39, 0.86, 0xf35b31], [0.86, 0.94, 0xffce80], [0.94, 1, 0x672732]]) {
          drape(m, 28, 1, (u, v) => face(lo + (hi - lo) * v, d, u), linen(tint, 0.51), { wide: 5 * r, high:(hi - lo) * r });
        }
      }
    }
    for (const w of [0.28, 0.49]) drape(m, 24, 1, (u, v) => at(w, tau * u, 1.51 * v - 0.77), linen(w < 0.4 ? 0x35182a : 0xa86142), { wide: 2.8 * r, high: r });
    for (let j = 0; j < 8; j++) m.bar(at(0.76, j * tau / 8, -0.76), at(0.76, j * tau / 8, -0.8), 0.047 * r, gilt, 5);
  }
  // The tail was drawn across the well to the handrail. The fringe stops
  // short of the turn, leaving the slope and the crabs in sight below it.
  for (const [a, b, tint] of [[0, 0.08, 0x752937], [0.08, 0.16, 0xffd38c], [0.16, 0.9, 0xcf4927], [0.9, 1, 0xffc776]]) {
    drape(m, 3, 32, (u, v) => {
      const t = a + (b - a) * u;
      return [-2.25 - 6 * v + (1 - v) * t * 1.57, 19.99 - 1.09 * v - 0.56 * Math.sin(v * Math.PI) + 0.12 * Math.sin(t * 15 + 9 * v),
        2.99 + 11.45 * v + 1.48 * t * v];
    }, linen(tint, 0.56), { wide: b - a, high: 13.4 });
  }
  beam(m, [-8.22, 18.94, 14.19], [-8.22, 18.94, 16.33], 0.14, 0.16, oak);
  bars(m, -12.1, 18, 7.08, 6.3, 5, 1.65, 0xffb275);
  m.lamp(-6.56, 20.6, 7.2, 0xffb05f, 11, 4.9);
  m.lamp(-0.16, 16.4, -3, 0x789dff, 20, 4.1);
  m.lamp(-5.7, 4, -5.2, 0xffc479, 10, 3.7);
  // The inside of the tool press. Brass pigeonholes line its back,
  // a set of square keys with their turned handles facing the light.
  for (let i = 0; i < 5; i++) {
    const z = -9.96 + i * 1.54;
    m.box(-11.4, 0.05, z, 0.18, 5.73, 0.16, oak);
    if (!i) continue;
    for (let j = 0; j < 4; j++) {
      const y = 0.15 + 1.39 * j;
      m.box(-11.43, y, z - 0.77, 0.32, 0.17, 1.48, gilt);
      m.box(-11.36, y + 0.22, z - 0.77, 0.09, 1.12, 1.31, linen(j === i ? 0xc74c27 : 0x284356));
      m.bar([-11.47, y + 0.88, z - 0.77], [-11.67, y + 0.88, z - 0.77], 0.17, gilt, 8);
    }
  }
  m.lamp(-13.7, 2.66, -6.47, 0xffb158, 5.1, 4.4);
}

/** The first three pieces all came off the same roll. A rose madder sun
 * takes all three sheets to print. The lines and the pegs stay level. */
export function damask(m: Mason, i: number, put: (u: number, v: number, out?: number) => P) {
  for (const side of [-1, 1]) {
    const at = (u: number, v: number, off = 0.072) => put(u, v, side * off);
    const part = (a: number, b: number, c: number, d: number, tint: number) =>
      drape(m, 10, 3, (u, v) => at(a + u * (b - a), c + (d - c) * v), linen(tint, 0.65), { wide: 3 * (b - a), high: 4 * (d - c) });
    part(0.035, 0.963, 0.046, 0.104, 0x61204b);
    part(0.035, 0.963, 0.107, 0.125, 0xffdfac);
    part(0.035, 0.963, 0.84, 0.86, 0xffdfac);
    part(0.035, 0.963, 0.862, 0.927, 0x8c1f46);
    for (let j = 0; j < 32; j++) {
      const tooth = j % 2, a = tau * j / 32;
      const flower = (w: number, t: number): P => at(1.5 - i + 1.12 * w * Math.cos(t), 0.476 + 0.29 * w * Math.sin(t), 0.11);
      for (const [lo, hi, c] of [[0.01, 0.37, 0x872553], [0.37, 0.46, 0xffdfa1], [0.48, tooth ? 0.72 : 1, 0xffcf8a]]) {
        // Clip each petal to its own sheet before bending it with the weave.
        const ray = (t: number, w: number) => {
          const p = flower(w, t);
          const u = 1.5 - i + 1.12 * w * Math.cos(t);
          return u < 0 || u > 1 ? at(Math.max(0, Math.min(1, u)), 0.476 + 0.29 * w * Math.sin(t), 0.11) : p;
        };
        if ([a, a + tau / 32].every(t => [lo, hi].every(w => 1.5 - i + 1.12 * w * Math.cos(t) < 0)) ||
            [a, a + tau / 32].every(t => [lo, hi].every(w => 1.5 - i + 1.12 * w * Math.cos(t) > 1))) continue;
        drape(m, 3, 4, (u, v) => ray(a + (0.06 + u * 0.88) * tau / 32, lo + v * (hi - lo)), linen(c, 0.74), { wide: 0.21, high: 0.45 });
      }
    }
  }
}

export function rinse(m: Mason) {
  // Sunlight from the open side, broken by the lengths on the line.
  bars(m, 25.5, 0.011, 0.25, 10.2, 7, 1.88, 0xffcf98);
  bars(m, -9.4, 0, 1.1, 10.4, 8, 1.53, 0xedb981);
  stock(m, -8.4, 0, -15.26, 0, 8, 3, 1.56, 0xb34c61);
  stock(m, 31.4, 0, 0, -Math.PI / 2, 4, 3, 1.7, 0x9c3d63);
  m.lamp(23.26, 3.42, 7.66, 0xffb680, 11, 4.2);
  m.lamp(16.76, 3.24, 0.6, 0x689aff, 15, 4.1);
  m.lamp(-8, 4, 6, 0xffacc4, 12, 3.9);
  // The other end of the wash lifts in one piece, letting the light under it.
  const line = sag([-16, 5.2, 6], [-3, 5.2, 1], 0.72, 24);
  tube(m, line, 0.056, oak, { n: 6 });
  for (const [a, b, tint] of [[0, 0.09, 0x852153], [0.09, 0.14, 0xffe8b7], [0.14, 0.93, 0xdf3659], [0.93, 1, 0xffd2a5]]) {
    drape(m, 36, 5, (u, v) => {
      const k = (1 - a) - (b - a) * v;
      return [-16 + 13 * u + k * Math.sin(u * 10) * 0.45, 5.2 - 2.88 * u * (1 - u) - k * (1.44 + 0.52 * Math.cos(u * 7)),
        6 - 5 * u + k * (0.38 * Math.sin(u * 39) + 1.8 * Math.sin(u * Math.PI))];
    }, linen(tint, 0.53), { wide: 13, high: 2 * (b - a) });
  }
}

/** The mouth of the updraught. The tilted louvres grow smaller as they
 * turn up towards the first hoop. Leave the square of lift quite open. */
export function draught(m: Mason) {
  const fire = 0xff6925, sky = 0x6881ff;
  for (const [y, colour] of [[3.08, fire], [22, fire], [52, sky]]) {
    const at = (a: number, r: number, h: number): P => [Math.sin(a) * r, y + h, Math.cos(a) * r - 1];
    const n = 32;
    for (const [r, h, width] of [[4.8, 0, 0.18], [5.2, 0.34, 0.08], [6.37, 0.98, 0.19]]) {
      tube(m, Array.from({ length: 49 }, (_, i) => at(i * tau / 48, r, h)), width, h ? linen(colour, 0.88) : oak, { n: 7, caps: false });
    }
    for (let i = 0; i < n; i++) {
      const a = i * tau / n;
      const blade = (u: number, v: number): P => at(a + 0.22 * v + 0.15 * u, 4.87 + 1.54 * v, 0.02 + 0.88 * v + u * 0.36);
      drape(m, 3, 4, blade, i % 4 ? linen(0x71363f) : linen(colour, 0.8), { wide: 0.82, high: 1.84 });
      beam(m, blade(1, 0), blade(1, 1), 0.08, 0.09, gilt);
      if (i % 4 === 0) {
        const reach = i % 8 ? (19.78 + Math.sign(Math.cos(a))) / Math.SQRT2 : 11.46 + Math.round(Math.cos(a));
        beam(m, at(a, 6.28, 0.99), at(a, reach, 1.63), 0.24, 0.27, oak);
      }
    }
    m.lamp(0, y + 1.46, -1, colour, 11, 4);
  }
  // The feet of the louvres are bolted through a hot, square rim.
  for (let i = 0; i < 4; i++) m.at(0, 0, -1, i * Math.PI / 2, () => {
    m.box(0, 0.015, 4.59, 8.94, 0.102, 0.18, linen(0xff902c, 1.34));
    for (let k = -7; k <= 7; k++) {
      const x = 0.6 * k;
      m.box(x, 0.019, 4.96, 0.46, 0.081, 0.44, linen(k % 3 ? 0x713337 : 0xff7d2e, 0.56));
      m.bar([x, 0.089, 4.96], [x, 0.13, 4.96], 0.08, gilt, 6);
    }
  });
  for (const y of [13.1, 45.44]) m.at(y < 20 ? 11.31 : 0, y, y < 20 ? -1 : -11.31, y < 20 ? -Math.PI / 2 : 0, () => {
    for (const x of [-5.43, 0, 5.43]) beam(m, [x, -2.63, -0.1], [x, 0, 1.84], 0.29, 0.36, oak);
  });
  web(m, -10.98, 20, 5.16, 3.55, 5.62, 0xda4926, Math.PI / 2);
  web(m, 0.3, 50, 5.15, 3.48, 5.88, 0x704aba);
  bars(m, 0, 0, 6.8, 9.1, 4, 0.87, 0xff9156);
  stock(m, 11.21, 13.1, -1, -Math.PI / 2, 7, 4, 1.67, 0x823c51);
  stock(m, 0, 45.44, -11.21, 0, 7, 4, 1.92, 0x643a69);
  m.lamp(-6.2, 22.3, 4.82, 0xffaf57, 9, 3.7);
  m.lamp(2.22, 7.21, -8.6, 0x638bff, 15, 4.6);
}
