/** The winding stair goes round the outside of the organ. Its low rank
 * faces the penitent. Each mouth stands above one blind arch of the chest. */
import { beam, deco, k, timber, tube, turned, type Mason, type P } from './office';

const oak = deco({ ...timber, tint: 0x54232a, glow: 0.16 });
const gilt = deco({ tex: 'bellmetal', tint: 0xffbd57, glow: 0.64 });
const black = deco({ tex: 'iron', tint: 0x241829, glow: 0.1 });
const felt = deco({ tex: 'greyfelt', tint: 0x882638, glow: 0.29 });

export function bellAt(i: number): P {
  const a = i * Math.PI * 2 / 13;
  return [5.51 * Math.sin(a), 4.22 + i * 1.28, 5.51 * Math.cos(a) - 1];
}

function rank(m: Mason, n: number, step: number, height: number) {
  const width = step * n;
  m.box(0, 0, 0, width, 1.43, 1.24, { ...oak, solid: 'wood' }, 'b');
  for (const y of [0.09, 1.27, 1.47]) m.box(0, y, 0, width + 0.16, 0.09, 1.39, y < 1 ? black : gilt);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * step;
    const a = Math.abs(2 * i / (n - 1) - 1);
    const h = height * (1 - 0.43 * a) - (i % 2) * 1.12;
    const r = step * (0.46 - 0.048 * a);
    m.clip(x, 1.43, 0, 1.74 * r, h, 1.74 * r, 'metal');
    const metal = deco({ tex: 'bellmetal', tint: i % 3 ? 0xd3b27d : 0xc16c34, glow: 0.29, cell: 3 });
    turned(m, x, 1.49, 0, [[0, r * 0.28], [1.04, r], [h - 0.16, r], [h, r * 1.1]], 10, metal, { caps: 'top', cap: black });
    for (const y of [1.53, 2.48, 3.76]) m.bar([x, y, 0], [x, y + 0.083, 0], y < 2 ? r * 0.42 : r * 1.06, gilt, 10);
    m.box(x, 2.88, r * 0.91, 1.2 * r, 0.61, r * 0.23, black);
    m.box(x, 2.82, r, 1.4 * r, 0.083, 0.14, gilt);
    m.box(x, 0.25, 0.63, step * 0.7, 0.79, 0.045, felt);
    const arch = Array.from({ length: 9 }, (_, j): P => [x + 0.35 * step * Math.cos(j * Math.PI / 8), 0.97 + 0.26 * Math.sin(j * Math.PI / 8), 0.68]);
    tube(m, [[x + 0.35 * step, 0.2, 0.68], ...arch, [x - 0.35 * step, 0.2, 0.68]], 0.04, gilt, { n: 4 });
  }
  for (const y of [4.29, height * 0.47]) m.box(0, y, -0.39, width, 0.23, 0.42, oak);
}

export function greatOrgan(m: Mason) {
  // Stand inside the turn of the steps, clear of their strings.
  for (const side of [-1, 1]) {
    for (const z of [-6.85, 1.66, 7.69]) {
      const back = z < 0;
      m.at(side * 6.82, 0, z, -side * Math.PI / 2, () => rank(m, back ? 9 : 7, back ? 0.89 : 0.81, back ? 31 : z < 5 ? 22 : 16));
    }
    m.at(side * 4.26, 0, -10.86, 0, () => rank(m, 4, 0.862, 35));
    m.lamp(side * 4.16, 4.3, -8.4, 0xffb343, 8, 3.5);
    m.lamp(side * 5.4, 2.8, 5, 0xffbc64, 8, 2.7);
  }
  // A gilded sun in a red field. The final bell hangs before it.
  m.box(0, 0, -11.13, 5.12, 17, 0.52, { ...felt, solid: 'wood' }, 'b');
  for (const s of [-1, 1]) {
    beam(m, [s * 2.51, 0, -10.78], [s * 2.51, 12.3, -10.78], 0.26, 0.34, oak);
    beam(m, [s * 2.51, 12.3, -10.78], [0, 17, -10.78], 0.26, 0.34, gilt);
  }
  const face = (t: number, d: number, z = -10.67): P => [d * Math.cos(t), 5.07 + d * Math.sin(t), z];
  for (let i = 0; i < 32; i++) {
    const t = i * Math.PI / 16;
    m.tri(face(t - 0.082, 0.88), face(t + 0.082, 0.88), face(t, i % 2 ? 1.6 : 2.17), { ...gilt, double: true });
  }
  m.bar(face(0, 0, -10.91), face(0, 0, -10.6), 0.98, oak, 24);
  m.bar(face(0, 0, -10.62), face(0, 0, -10.51), 0.8, gilt, 24);
  k.bell(m, 0, 6.22, -9.6, 2.1, { solid: false, tint: 0xffd27a });
  m.bar([0, 6.18, -9.6], [0, 13, -9.6], 0.076, gilt, 8);
  m.bar([0, 13, -9.6], [0, 13, -11], 0.16, oak, 8);
  m.lamp(0, 5, -8.1, 0xffb431, 9, 5.14);
  // The bright ends of a flight of keys on the floor, broken by the dark intervals.
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.77;
    const end = (u: number, v: number): P => [x + u + v * 0.56, 0.012, v];
    m.quad(end(0, -4.6), end(0, 4.6), end(0.43, 4.6), end(0.43, -4.6), deco({ tex: 'washedoak', tint: 0xe6a657, glow: 0.33 }));
  }
}
