/** The long roll goes down across two galleries. The cards on it are
 * punched clear through. Only the holes see the light behind the roll. */
import { deco, oak, type Mason, type P } from './hall';
const ink = deco({ ...oak, tint: 0x17313d, glow: 0.29 });
const edge = deco({ tex: 'brass', tint: 0xc49053, glow: 0.44 });
const paper = deco({ tex: 'rag', tint: 0x3e8887, glow: 0.35 });

function card(m: Mason, number: number) {
  const tilt = number * 0.055;
  const p = (u: number, v: number, z = 0): P => [u + v * tilt, v, 0.13 * Math.cos(u * 1.5) + z];
  const face = (u: number, v: number, w: number, h: number) => m.quad(p(u, v), p(u + w, v), p(u + w, v + h), p(u, v + h), paper);
  const w = 4.48, h = 6.72;
  // The sheet is laid out in eighths. Each row is a different call.
  m.quad([-2.28, 0, -0.31], [2.28, 0, -0.31], [2.28 + tilt * h, h, -0.31], [-2.28 + tilt * h, h, -0.31],
    deco({ tint: 0xfedfb1, glow: 0.93 }));
  for (let i = 0; i < 8; i++) {
    const x = -w / 2 + 0.56 * i;
    for (let j = 0; j < 12; j++) {
      const y = j * 0.56;
      if (j && j < 11 && ((i + 3 * j + number * number) % 7 < 2 || ((i + number) % 4 === 0 && j % 3 === 1))) {
        face(x, y, 0.56, 0.126);
        face(x, y + 0.434, 0.56, 0.126);
        for (const t of [0, 0.434]) face(x + t, y + 0.126, 0.126, 0.308);
      } else face(x, y, 0.56, 0.56);
    }
  }
  for (const y of [0.09, h - 0.09]) m.bar(p(-2.25, y), p(2.25, y), 0.081, edge, 6);
  for (const s of [-1, 1]) {
    const a = p(s * 2.22, 0), b = p(s * 2.22, h);
    m.bar(a, b, 0.076, ink, 6);
    m.bar(b, [b[0], h + 0.54, -1.41], 0.069, edge, 6);
  }
}

export function scroll(m: Mason) {
  // A low plain band below the galleries keeps the Reader's arms clear.
  for (const [x, z, yaw] of [[5, 18.76, Math.PI], [18.76, 4, -Math.PI / 2]]) {
    m.at(x, 0, z, yaw, () => {
      m.box(0, 18, -1.61, 27.8, 0.52, 0.52, ink);
      for (let i = -2; i <= 2; i++) {
        const y = 11.11 - 1.26 * Math.abs(i);
        m.at(i * 5.25, y, 0, 0, () => card(m, i));
        for (const s of [-1, 1]) {
          const u = i * 5.25 + s * 2.22 + i * 0.055 * 6.72;
          m.bar([u, y + 7.21, -1.41], [u, 18.24, -1.41], 0.082, edge, 6);
        }
      }
    });
  }
}

// Oblique impression of the loop of cards, broken either side of the
// reading lamp. The moving cards and their warnings take the middle.
export function impression(m: Mason, x: number, z: number) {
  for (let strip = -1; strip <= 1; strip += 2) {
    for (let row = 0; row < 16; row++) for (let col = 0; col < 6; col++) {
      if ((row + col * 5) % 7 > 3 && col !== 0) continue;
      const a = row * 1.28 - 9.6, b = strip * (5.8 + col * 0.97);
      const v = (u: number, w: number): P => [x + 0.76 * (a + u) + 0.65 * (b + w), 0.017, z - 0.65 * (a + u) + 0.76 * (b + w)];
      const power = 0.47 + 0.21 * Math.sin(0.32 * row + 0.11 * col);
      m.quad(v(0, 0), v(0, 0.38), v(0.91, 0.38), v(0.91, 0), deco({ tex: 'parquet', tint: 0xf9ce96, glow: power }));
    }
  }
}
