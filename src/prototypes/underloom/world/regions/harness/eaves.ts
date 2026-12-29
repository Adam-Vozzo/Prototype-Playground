/** The ends of the cable sheds one can see below the mooring stage. */
import { beam, deco, timber, tube, type Mason, type P } from './office';

export function sheds(m: Mason) {
  const tar = deco({ ...timber, tint: 0x37202b, glow: 0.09 });
  const brass = deco({ tex: 'bellmetal', tint: 0xe18b41, glow: 0.42 });
  // The ring stands against the return of the high beam, clear of the hawse.
  m.box(8, 25.69, -5.76, 11.94, 1.69, 0.46, tar);
  for (const x of [2.18, 13.78]) {
    beam(m, [x, 26.51, -5.76], [x, 23.69, -2], 0.42, 0.51, tar);
    m.box(x, 25.61, -5.76, 0.23, 1.85, 0.55, brass);
  }
  for (const [x, z] of [[-15.2, -14], [-15.2, 10.8], [15, 10.8], [-9.4, -5.52], [-1, -5.52], [-9.4, 5.54], [-1, 5.54]]) {
    m.box(x, 0.74, z, 0.26, 1.58, 0.26, tar);
    m.box(x, 2.26, z, 0.33, 0.12, 0.33, brass);
  }
  // The porch below the high landing takes one steep slate roof.
  // Cantilever it from the two existing 13 m posts over the red towline.
  const lead = deco({ tex: 'washedoak', tint: 0x63798b, glow: 0.28, double: true });
  for (const x of [-14.2, -7.2]) {
    beam(m, [x, 9.11, -14.55], [x, 14.12, -7.48], 0.46, 0.52, tar);
    beam(m, [x, 14.1, -14.55], [x, 14.1, -6.63], 0.52, 0.54, tar);
  }
  for (const s of [-1, 1]) {
    const roof = (u: number, z: number): P => [-10.7 + s * u * 4.63, 19.48 - 5.53 * u, z];
    m.quad(roof(0, -15.48), roof(1, -15.48), roof(1, -6.54), roof(0, -6.54), lead);
    for (let j = 1; j <= 8; j++) m.bar(roof(j / 8, -15.46), roof(j / 8, -6.56), 0.068, lead, 6);
    for (const z of [-15.4, -6.63]) beam(m, roof(0, z), roof(1, z), 0.28, 0.27, tar);
  }
  for (const z of [-15.37, -6.68]) {
    m.tri([-15.26, 14, z], [-6.14, 14, z], [-10.7, 19.4, z], { ...tar, double: true });
    for (let j = -2; j <= 2; j++) m.box(-10.7 + j * 0.68, 14.76, z, 0.51, 1.94 - 0.14 * j * j, 0.14, { ...brass, glow: 1.22 });
  }
  beam(m, [-10.7, 19.45, -15.44], [-10.7, 19.45, -6.65], 0.37, 0.32, brass);
  for (const s of [-1, 1]) {
    const z = -10.9 + 2.62 * s;
    m.box(-10.7, 18.76, z, 0.59, 2.74, 0.64, tar);
    m.box(-10.7, 21.24, z, 0.76, 0.21, 0.8, brass);
    const p = (t: number): P => [2 - 12.7 * t, 21 - 5.9 * t * (1 - t), -8 + 6 * s + t * (z + 8 - 6 * s)];
    tube(m, Array.from({ length: 19 }, (_, i) => p(i / 18)), 0.15, deco({ tex: 'twist', tint: 0xdd4929, glow: 0.49 }), { n: 8 });
    for (let j = 1; j < 5; j++) m.bar(p(j / 5), p(j / 5 + 0.017), 0.2, brass, 8);
  }
  // At the height of the upper cable the western sky shows between
  // the sheds. The harbour signal hangs from the outermost pair of posts.
  const signal = deco({ tex: 'greyfelt', tint: 0x8c3333, glow: 0.42, double: true });
  for (const z of [-11, 10.8]) {
    m.bar([-15.3, 0.7, z], [-15.3, 22.79, z], 0.21, tar, 9);
    for (const y of [1.53, 17.4, 21.74, 22.63]) m.bar([-15.3, y, z], [-15.3, y + 0.22, z], 0.31, brass, 9);
  }
  const flag = (i: number, v: number): P => {
    const u = i / 32;
    return [-15.24 + 0.18 * Math.sin(26 * u) * v, 21.91 - 0.45 * Math.sin(u * Math.PI) - v * (3.85 + 0.37 * Math.sin(u * 12)), 10.8 - 21.8 * u];
  };
  tube(m, Array.from({ length: 33 }, (_, i) => flag(i, 0)), 0.085, tar, { n: 6 });
  for (let i = 0; i < 32; i++) {
    for (const [a, b] of [[0, 0.9], [0.9, 1]]) m.quad(flag(i, a), flag(i + 1, a), flag(i + 1, b), flag(i, b),
      b === 1 || i % 8 === 1 ? { ...signal, tint: 0xe8aa53 } : signal);
  }
  // Slates, chimney pots and the last warm line under each gable.
  for (let i = 0; i < 5; i++) {
    const x = -12.24 + i * 6.04, y = [4.1, 2.86, 3.62, 5.47, 3.14][i];
    const slate = deco({ tex: 'washedoak', tint: [0x445064, 0x744043, 0x353c52][i % 3], double: true, glow: 0.16 });
    m.box(x, -0.64, 14.73, 5.6, y + 0.64, 2.26, tar);
    m.tri([x - 2.8, y, 13.58], [x + 2.8, y, 13.58], [x, y + 2.16, 13.58], { ...tar, double: true });
    for (const s of [-1, 1]) {
      const pt = (t: number, z: number): P => [x + s * 3 * t, y + 2.25 - 2.4 * t, z];
      m.quad(pt(0, 13.25), pt(1, 13.25), pt(1, 15.96), pt(0, 15.96), slate);
      for (let j = 1; j <= 6; j++) m.bar(pt(j / 6, 13.25), pt(j / 6, 15.96), 0.063, slate, 5);
      beam(m, pt(0, 13.26), pt(1, 13.26), 0.14, 0.16, tar);
    }
    for (let j = -2; j <= 2; j++) m.box(x + j * 0.68, y - 1.1, 13.56, 0.49, 0.68, 0.11, { ...brass, glow: 1.14 });
    m.box(x + 1.4, y + 0.78, 15, 0.61, 2.17, 0.73, tar);
    m.box(x + 1.4, y + 2.94, 15, 0.79, 0.21, 0.89, brass);
    beam(m, [x, 0.43, 10.6], [x, 0.43, 13.8], 0.42, 0.47, tar);
  }
  for (const side of [-1, 1]) {
    const p = (t: number): P => [2 - 14.2 * t + side * 0.26, 21 - 21 * t + 8.38 * t * t, -2 + 16.8 * t];
    tube(m, Array.from({ length: 25 }, (_, i) => p(i / 24)), 0.108, deco({ tex: 'twist', tint: 0xa93728, glow: 0.37 }), { n: 7 });
    beam(m, p(1), [-12.2 + side * 0.26, 5.8, 14.8], 0.26, 0.29, tar);
    for (let i = 1; i < 7; i++) m.bar(p(i / 7), p(i / 7 + 0.008), 0.16, brass, 7);
  }
}
