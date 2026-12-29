/** One family under each picture. Each generation sees the one above it
 * measured against the very same tape. No lettering needs to be read. */
import { deco, oak, tau, tube, type Kit, type Mason, type P } from './bed';

const gilt = deco({ tex: 'brass', tint: 0xffc764, glow: 0.74, cell: 99 });
const red = deco({ tex: 'stockinet', tint: 0xff4934, glow: 0.58, cell: 99 });
const ivory = deco({ tex: 'twist', tint: 0xffebb8, glow: 0.69, cell: 99 });
const slate = deco({ tex: 'plank', tint: 0x203849, glow: 0.18, cell: 3 });

/** An oxblood spoke and its bright end can be followed round the cage. */
export function spoke(m: Mason, n: number) {
  for (const x of [-2.82, -1.39]) {
    const around = Array.from({ length: n + 1 }, (_, i): P => [x, 1.61 * Math.cos(i * tau / n), 1.61 * Math.sin(i * tau / n)]);
    tube(m, around, 0.053, gilt, { n: 5, caps: false });
    m.box(x, 0.25, 0, 0.21, 1.43, 0.34, red);
    m.bar([x - 0.15, 1.35, 0], [x + 0.15, 1.35, 0], 0.127, ivory, 10);
  }
}

export function family(m: Mason, face: (z: number, y: number) => P, y: number, i: number) {
  const p = (z: number, h: number, d: number): P => {
    const u = face(z, y + h);
    return [u[0] - d, u[1], u[2]];
  };
  const patch = (z: number, h: number, w: number, height: number, coat = ivory, d = 0.127) => {
    m.quad(p(z, h, d), p(z + w, h, d), p(z + w, h + height, d), p(z, h + height, d), coat);
  };
  const tall = i === 10 ? 12 : 18;
  for (let j = 0; j < tall; j++) {
    for (const s of [-1, 1]) {
      const u = s * 3.14;
      tube(m, [p(u, j, 0.03), p(u + s * 0.09, j + 0.5, 0.035), p(u, j + 1, 0.03)], 0.095, j % 3 ? gilt : ivory, { n: 5, caps: false });
    }
  }
  // A knitted-in strip of dark wool under the light stitchwork.
  patch(-3.1, 0.15, 6.2, 2.69, slate, 0.07);
  patch(-2.66, 0.36, 5.32, 0.085);
  patch(-2.45, 0.42, 0.135, 2.16);
  for (let j = 0; j < 10; j++) patch(-2.33, 0.52 + j * 0.215, j % 2 ? 0.24 : 0.39, 0.058);
  for (let j = 0; j < 3; j++) {
    const z = -1.36 + j * 1.52, h = 0.9 + j * 0.48 + 0.095 * Math.sin(i + j);
    const wool = j === 0 ? red : ivory;
    const stitch = (u: number, v: number, w: number, t: number) => patch(z + u * h, 0.46 + v * h, w * h, t * h, wool);
    stitch(-0.115, 0.74, 0.23, 0.23);
    stitch(-0.14, 0.31, 0.28, 0.4);
    for (const s of [-1, 1]) {
      stitch(s * 0.09 - 0.044, 0, 0.088, 0.31);
      stitch(s * 0.21 - 0.044, 0.39, 0.088, 0.26);
    }
    patch(z - 0.41, h + 0.52, 0.82, 0.08, gilt);
  }
  // Keep the first two needles and the unfinished face clear.
  if (i < 10) for (let n = 0; n <= i; n++) patch(-2.6 + n * 0.47, 14.84, 0.22, 0.56);
}

export function footfall(m: Mason, r: Kit, h: number) {
  r.mark('spawn.tr-climb', -4.7, 192.06, 6.4, 2.07);
  r.mark('spawn.tr-14', -6.84, 0.04, 0.33, 1.86);
  // Tile in the shape of the wheel. The two brass strips lead to its tread.
  for (const [y, z, span] of [[0.038, 0, 7.36], [192.038, 6.38, 5.18]]) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 11; j++) {
        const x = -span + (span - 2.4) * (j + 0.5) / 11;
        m.box(x, y, z + s * 0.605, (span - 2.4) / 11 - 0.017, 0.015, 1.21, { ...slate, tex: 'stockinet', tint: j % 3 ? 0x246975 : 0x2a747c }, 'b');
      }
      m.box(-(span + 2.4) / 2, y + 0.026, z + s * 1.13, span - 2.4, 0.018, 0.07, gilt, 'b');
    }
  }
  // A board for the chalk portraits. Their marks on the other board
  // were made at the same height. The little one is marked in red.
  m.box(-1.43, h, -9.28, 1.62, 2.35, 0.64, slate, 'b');
  for (const [x, a, tint] of [[-1.91, 1.72, 0xfff2cd], [-1.38, 1.4, 0xffd674], [-0.95, 1.07, 0xff5c38]]) {
    const chalk = { ...ivory, tint };
    const k = (u: number, v: number): P => [x + u * a, h + v * a, -8.91];
    const line = (u: number, v: number, w: number, t: number) => m.bar(k(u, v), k(w, t), 0.021, chalk, 4);
    for (const s of [-1, 1]) {
      line(0.08 * s, 0.05, 0, 0.38);
      line(0, 0.65, 0.117 * s, 0.43);
    }
    line(0, 0.38, 0, 0.81);
    tube(m, Array.from({ length: 11 }, (_, j) => k(0.096 * Math.cos(j * tau / 10), 0.881 + 0.096 * Math.sin(j * tau / 10))), 0.023, chalk, { n: 4, caps: false });
    line(-0.14, 1.016, 0.14, 1.016);
  }
  for (const x of [-4.65, -0.56]) m.box(x, h, -9.07, 0.14, 2.44, 0.35, { ...oak, solid: false }, 'b');
  m.box(-2.59, h + 2.49, -9.18, 4.4, 0.13, 0.63, gilt);
  m.lamp(-2.6, h + 1.94, -7.8, 0xffbc61, 4.5, 2.8);
  m.lamp(-3.2, 3.3, -1.4, 0xffb854, 9, 4.4);
  m.lamp(6.8, 4.1, -1.6, 0xffb37a, 10, 3.6);
}
