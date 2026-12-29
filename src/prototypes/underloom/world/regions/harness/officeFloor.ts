/** Reading at floor level. A page, a dropped tongue, the first key of the stair. */
import { beam, deco, lampHung, timber, tube, turned, type Kit, type Mason, type P } from './office';

const brass = deco({ tex: 'bellmetal', tint: 0xfbb049, glow: 0.56 });
const wood = deco({ ...timber, tint: 0x6b3632 });
const ink = deco({ tint: 0x361f37, double: true });
const paper = deco({ tex: 'plaster', tint: 0xffda9d, glow: 0.7, double: true });
const leather = deco({ tex: 'greyfelt', tint: 0x9d213b, glow: 0.38 });

export function lectern(m: Mason, r: Kit) {
  m.at(6.6, 0, 12, 0, () => {
    m.box(0, 0, 0, 0.9, 0.13, 0.4, { ...timber, tint: 0x431f32 }, 'b');
    for (const x of [-0.32, 0.32]) {
      turned(m, x, 0.13, 0, [[0, 0.132], [0.13, 0.115], [0.21, 0.06], [0.72, 0.067], [0.8, 0.14], [0.9, 0.14]], 10, wood);
      for (const y of [0.24, 0.91]) m.bar([x, y, 0], [x, y + 0.059, 0], 0.142, brass, 10);
    }
    m.box(0, 0.97, 0, 0.92, 0.09, 0.46, wood);
    const at = (x: number, z: number, h: number): P => [x, 1.14 - 0.32 * z + h, z];
    for (const s of [-1, 1]) {
      const leaf = (x: number, z: number): P => at(s * x, z, 0.13 * Math.sin(4 * x) + 0.056 * x);
      beam(m, at(s * 0.371, -0.42, -0.02), at(s * 0.371, 0.42, -0.02), 0.747, 0.09, wood);
      beam(m, at(s * 0.32, -0.37, 0.044), at(s * 0.32, 0.37, 0.044), 0.64, 0.055, leather);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.074, b = a + 0.074;
        m.quad(leaf(a, -0.326), leaf(a, 0.326), leaf(b, 0.326), leaf(b, -0.326), paper);
        for (const z of [-0.326, 0.326]) m.quad(leaf(a, z), leaf(b, z), at(s * b, z, 0.052), at(s * a, z, 0.052), paper);
        if (i > 0 && i < 7) for (let j = 0; j < 6; j++) {
          const z = -0.21 + j * 0.08;
          const p = (u: number, v: number): P => { const [x, y, w] = leaf(u, v); return [x, y + 0.01, w] };
          if (j !== 2 && !(i === 6 && j % 2)) m.quad(p(a, z), p(b, z), p(b, z + 0.015), p(a, z + 0.015), j === 0 ? leather : ink);
        }
      }
    }
    m.box(0, 0.97, 0.418, 1.56, 0.12, 0.052, brass);
    m.quad([-0.04, 1.09, 0.33], [0.04, 1.09, 0.33], [0.04, 0.78, 0.51], [-0.04, 0.82, 0.51], { ...leather, double: true });
    // Two low piles. The hero can step up on either cover without a jump.
    for (let j = 0; j < 4; j++) m.at(-1.22 + (j % 2) * 0.036, (j % 2) * 0.137, j < 2 ? -0.24 : 0.49, 0.23 * Math.sin(3.76 * j), () => {
      const cover = { ...leather, tint: [0x265451, 0xa33336, 0x36243f, 0x93502d][j] };
      m.clip(0, 0, 0, 0.78, 0.137, 0.51, 'wood');
      m.box(0, 0.018, 0, 0.73, 0.095, 0.47, paper);
      for (const y of [0, 0.114]) m.box(0, y, 0, 0.78, 0.023, 0.51, cover);
      m.bar([-0.39, 0.068, 0.24], [0.39, 0.068, 0.24], 0.071, cover, 8);
      for (const x of [-0.29, -0.24, 0.25]) m.bar([x, 0.068, 0.24], [x + 0.025, 0.068, 0.24], 0.079, brass, 8);
    });
    for (const s of [-1, 1]) m.box(s * 0.32, 0.128, 0, 0.084, 0.86, 0.11, { ...timber, tint: 0x5c3032 }, 'tb');
  });
  lampHung(m, r, 6.63, 23.41, 11.86, 20.86, { reach: 5.4, power: 3.2 });
}

export function footwell(m: Mason, r: Kit) {
  // The foot of the procession has polished a curve through the felt.
  const worn = deco({ tex: 'greyfelt', tint: 0xbb713f, double: true, glow: 0.42 });
  const step = (t: number, s: number): P => [0.27 + 3.13 * t + s * Math.cos(t * 1.54), 0.041, 14.66 - 1.26 * Math.sin(1.6 * t) - s * Math.sin(t * 1.54)];
  for (let i = 0; i < 14; i++) for (const [l, h] of [[-0.85, -0.73], [-0.73, 0.73], [0.73, 0.85]]) {
    const a = i / 14, b = (i + 1) / 14;
    m.quad(step(a, l), step(b, l), step(b, h), step(a, h), { ...worn, tint: l === -0.73 ? 0x8d3430 : 0xe9a45d });
  }
  // Fallen brass tongues, a length of lashing still tied through one.
  for (const [x, z, a, s] of [[1.73, 11.98, 0.44, 1], [-1.23, 6.13, -0.45, 1.3], [4.35, 4.48, 1.6, 1.16], [-4.8, -1, 1.22, 0.9]]) {
    m.at(x, 0, z, a, () => {
      m.bar([-0.44 * s, 0.068, 0], [0.49 * s, 0.12, 0], 0.062 * s, wood, 8);
      m.bar([0.36 * s, 0.12, 0], [0.57 * s, 0.12, 0], 0.127 * s, brass, 10);
      for (const y of [0.043, 0.086]) tube(m, Array.from({ length: 14 }, (_, i): P => [-0.59 * s + 0.16 * Math.cos(2 * i * Math.PI / 13), y, 0.13 * Math.sin(2 * i * Math.PI / 13)]), 0.031, brass, { n: 5, caps: false });
    });
  }
  // Two turns round the eye and a frayed end. Leave air between the loops.
  const lace = deco({ tex: 'twist', tint: 0xc79756, glow: 0.24 });
  const coil = Array.from({ length: 54 }, (_, i): P => {
    const a = i * 0.25, d = 0.42 - i * 0.0025;
    return [0.74 + d * Math.cos(a), 0.069 + 0.11 * (i / 53) + 0.032 * Math.cos(a * 2), 11.48 + d * Math.sin(a)];
  });
  tube(m, [[1.11, 0.04, 12.21], [1.24, 0.19, 12.17], [1.39, 0.045, 12.13], [1.55, 0.061, 11.62], [1.46, 0.074, 11.32], [1.28, 0.09, 11.22], [1.16, 0.094, 11.31], ...coil,
  [1.11, 0.21, 11.9], [0.89, 0.14, 12.17], [0.36, 0.054, 12.24], [-0.07, 0.056, 12.11]], 0.051, lace, { n: 7 });
  for (let i = -2; i <= 2; i++) tube(m, [[-0.06, 0.05, 12.11], [-0.27, 0.035, 12.07 + i * 0.025], [-0.51 + i * 0.035, 0.025, 12.12 + i * 0.06]], 0.017, lace, { n: 4 });
  // The long pull of the winding stair, scored on the boards by the swinging end.
  for (let n = 0; n < 4; n++) {
    const pos = (i: number, d: number): P => [Math.sin(i * 0.098) * d, 0.013 + 0.003 * n, -1 + Math.cos(i * 0.098) * d];
    for (let j = 0; j < 58; j++) {
      const i = j + n * 4;
      const d = 4.14 + n * 0.41;
      if ((i + n) % 9 !== 0) m.quad(pos(i, d), pos(i, d + 0.066), pos(i + 1, d + 0.066), pos(i + 1, d), { ...worn, tint: n % 2 ? 0x97603f : 0x402838 });
    }
  }
  for (let i = 0; i < 44; i++) {
    const t = i * 2.395, d = 4.2 + 1.6 * Math.sin(i * 4.12) ** 2, x = d * Math.sin(t), z = d * Math.cos(t) - 1;
    turned(m, x, 0.012, z, [[0, 0.084], [0.029, 0.088], [0.043, 0.045]], 8, i % 3 ? brass : wood);
  }
  lampHung(m, r, 1.72, 47.4, 11.64, 44.1, { reach: 6, power: 3.6 });
}
