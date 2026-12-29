/** The last open shed. The picked-up warp passes over two hooks.
 * The other threads run straight down to the breast beam. Only the
 * first pressed strip has a weft tight enough to take a foot. */
import { beam, deco, k, tube, type Mason, type P } from './comb';

const night = deco({ tex: 'reedSteel', tint: 0x393048, glow: 0.35 });
const gold = deco({ tex: 'reedSteel', tint: 0xe6ae71, glow: 0.69 });
const shades = [0x4f2748, 0x804457, 0xba795d, 0xefbe85, 0xa2a7c7, 0x49779a, 0x343868, 0x573b73];
const pick = (i: number) => deco({ tex: 'twist', tint: shades[i % shades.length], glow: 0.64, double: true, cell: 5 });

export function firstCloth(m: Mason) {
  k.web(m, 0, 22, -31.7, 9, 7.4, 0x968ba2, 0x87374c);
  k.web(m, 0, 22, -20.5, 5, 15, 0xd7bdad, 0x823451);
  // The whole shed is the eye of a needle, split down the middle.
  // The ends bear on the rollers. The sky stays clear between them.
  for (const s of [-1, 1]) {
    const edge = (i: number, v: number, d: number): P => {
      const a = Math.PI * i / 28, w = Math.sin(a);
      return [s * (7 + Math.sin(2 * a) * 1.8 - 6.5 * (1 - Math.cos(a)) + v * (0.26 + 1.32 * Math.sin(2 * a))),
        24.08 + 13.88 * w, 13.05 + 4.4 * w + d * (0.48 - 0.29 * w)];
    };
    const steel = deco({ ...night, tint: 0x243351, double: true }),
      shine = deco({ ...gold, tint: 0xcd9660, glow: 0.51, double: true });
    for (let i = 0; i < 14; i++) {
      for (const d of [-1, 1]) {
        m.quad(edge(i, 0, d), edge(i + 1, 0, d), edge(i + 1, 0.12, d), edge(i, 0.12, d), shine);
        m.quad(edge(i, 0.12, d), edge(i + 1, 0.12, d), edge(i + 1, 1, d), edge(i, 1, d), steel);
      }
      for (const v of [0, 1]) m.quad(edge(i, v, -1), edge(i, v, 1), edge(i + 1, v, 1), edge(i + 1, v, -1), v ? steel : shine);
    }
    for (const i of [0, 14]) m.quad(edge(i, 0, -1), edge(i, 1, -1), edge(i, 1, 1), edge(i, 0, 1), steel);
  }
  // Eight picks close up at the shoulders. The same colours come
  // loose at the other end, still in the order the dyer gave them.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const line = (j: number): P => {
        const t = j * Math.PI / 24;
        return [s * (2.55 + (1.86 - i * 0.19) * Math.cos(t)), 22.037, -28.03 - (2.9 - i * 0.29) * (1 - Math.sin(t))];
      };
      tube(m, Array.from({ length: 13 }, (_, j) => line(j)), 0.069, pick(i), { n: 6 });
      m.bar(line(0), [line(0)[0], 22.037, -35.38], 0.069, pick(i), 5);
    }
    // The outer roller and its suspension. A bend in the bundle at
    // each roller keeps the taut strings distinct from the slack folds.
    const at = (u: number, h = 0): P => [s * (7 + u * 11), 24 + 7.6 * u + h, 13 + 6 * u];
    m.bar(at(-0.04), at(1.04), 0.53, night, 16);
    for (const u of [0, 1]) {
      m.bar(at(u - 0.034), at(u + 0.034), 0.74, gold, 16);
      m.bar(at(u), at(u, 39.58 - at(u)[1]), 0.135, night, 8);
      for (const h of [1.2, 1.64]) m.bar(at(u, h), at(u, h + 0.24), 0.27, gold, 8);
    }
    const point = (u: number, j: number): P => {
      const t = j / 12, c = at(u);
      const fold = Math.sin(t * Math.PI), gather = 0.36 * Math.sin(14 * Math.PI * u) * fold;
      return [s * ((2.22 - 0.87 * u) * (1 - t) + Math.abs(c[0]) * t + 3.1 * fold),
        (21.79 - u * 0.14) * (1 - t) + (c[1] + 0.48) * t - fold * (3.34 - 2.96 * u) + gather,
        -13.08 * (1 - t) + c[2] * t];
    };
    for (let j = 0; j < 56; j++) {
      const u = 0.05 + j * 0.9 / 56, v = u + (j % 7 < 5 ? 0.015 : 0.008);
      const yarn = pick(Math.floor(j / 7));
      for (let n = 0; n < 12; n++) {
        const a = point(u, n), b = point(u, n + 1);
        m.quad(a, b, point(v, n + 1), point(v, n), yarn, [[0, n], [0, n + 1], [0.1, n + 1], [0.1, n]]);
        if (j % 7 === 0) m.bar(a, b, 0.057, j % 14 ? gold : yarn, 4);
      }
      const far: P = [s * (6.5 + 11.3 * u), 0.57, 35];
      m.bar(point(u, 12), far, 0.051, yarn, 3);
    }
    for (let i = 0; i < 32; i++) {
      const u = i / 32;
      const a: P = [s * 2.49, 21.72, -27.94 + 14.84 * u], b: P = [s * (17.85 - 13.6 * u), 0.57, 35];
      m.bar(a, b, i % 4 ? 0.054 : 0.106, pick(7 - Math.floor(i / 4)), 4);
    }
  }
  m.bar([-19, 0.55, 35], [19, 0.55, 35], 0.54, night, 14);
  for (let i = -4; i <= 4; i++) m.bar([i * 4.4 - 0.16, 0.55, 35], [i * 4.4 + 0.16, 0.55, 35], 0.78, gold, 14);
  // The take-up drum below his feet and the cheeks that carry it.
  // Crossed stays keep the two raised rollers apart under tension.
  const timber = deco({ tex: 'cradleOak', tint: 0x6c6064, cell: 4 });
  m.bar([-18.8, 11.54, -13.45], [18.8, 11.54, -13.45], 2.13, timber, 24);
  for (const s of [-1, 1]) {
    const x = 17.88 * s;
    beam(m, [x, 11.54, -13.45], [x, 1.98, 35], 1.22, 3.92, timber);
    m.bar([x - 0.82, 11.54, -13.45], [x + 0.82, 11.54, -13.45], 2.32, night, 24);
    // Look up from the sealed door. Each roller hangs from its own
    // jib, stayed back to the axle. Leave the light over him open.
    const crown: P = [x, 39.28, 19];
    beam(m, [x, 5.1, 19], crown, 0.94, 1.06, timber);
    beam(m, crown, [6.56 * s, 39.28, 12.76], 0.87, 1.13, timber);
    beam(m, [x, 11.54, -13.45], crown, 0.47, 0.52, night);
    beam(m, [x, 31.6, 19], [12.5 * s, 39.28, 16], 0.48, 0.55, night);
    for (const [a, z] of [[7 * s, 13], [x, 19]]) {
      m.bar([a, 38.57, z], [a, 39.92, z], 0.71, night, 10);
      m.bar([a, 38.47, z], [a, 38.73, z], 0.74, gold, 10);
    }
    m.bar([7 * s, 24, 13], [-4 * s, 0.55, 35], 0.16, night, 8);
    for (let j = 0; j < 16; j++) {
      const a = s * (0.1 + 0.16 * j);
      m.bar([a, 21.61, -14], [a, 11.54, -15.55], 0.077, pick(j >> 1), 5);
    }
  }
  // The last pass still in the beating groove, under his chair.
  for (let i = 0; i < 8; i++) m.bar([-2.52, 21.99, -13.05 - i * 0.114], [2.52, 21.99, -13.05 - i * 0.114], 0.064, pick(i), 6);
  m.lamp(0, 27.2, -14, 0xffdbad, 14, 3.15);
}
