/**
 * The town as a pencil drawing on linen: nothing has a colour, and nothing the light of a lamp or the soot of one. One soft light from high up on the
 * south-east makes a bright side, a middle and a shaded side of every house; whatever is thin (beams, stairs, bars, ropes, the edge of a roof) is a line.
 */
import type { Batch } from '../mason';
import { palettes } from '../palettes';

type Tone = [number, number, number];
const linear = (hex: number): Tone => [16, 8, 0].map((s) => (((hex >> s) & 255) / 255) ** 2.2) as Tone;
/** Light and shade of a wall, of a roof, and of what one walks on; and the pencil. */
const WALL = [linear(0xd2c6b2), linear(0xfffaec).map((k) => k * 1.12) as Tone] as const,
  ROOF = [linear(0xb4a690), linear(0xe8dcc6)] as const,
  GROUND = linear(0xeadfca),
  PENCIL = linear(0x6c5c4a);
/** Above this, metres in the world, what lies flat is a roof. */
const EAVES = -8.4;
const smooth = (x: number, a: number, b: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export function undyed(b: Batch) {
  const { pos, nor, rgb, index, glow } = b,
    [sx, sy, sz] = palettes.dream.sunDir,
    s = Math.hypot(sx, sy, sz),
    n = pos.length / 3,
    line = new Float32Array(n);
  // How thin the piece is that a corner belongs to: the height of its triangle, if that is a long one.
  const far = (i: number, j: number) => Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]);
  for (let t = 0; t < index.length; t += 3) {
    const [i, j, k] = [index[t], index[t + 1], index[t + 2]],
      [p, q, r] = [far(i, j), far(j, k), far(k, i)],
      long = Math.max(p, q, r, 1e-4),
      half = (p + q + r) / 2,
      high = (2 * Math.sqrt(Math.max(0, half * (half - p) * (half - q) * (half - r)))) / long,
      is = (1 - smooth(high, 0.16, 0.36)) * smooth(long / Math.max(high, 1e-4), 1.7, 3);
    // A corner that two pieces share, and nothing between them.
    if (high < 0.004) continue;
    for (const v of [i, j, k]) line[v] = Math.max(line[v], is);
  }
  for (let v = 0; v < n; v++) {
    const [x, y, z] = [nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]],
      lit = smooth((x * sx + y * sy + z * sz) / s, -0.35, 0.75),
      dark = Math.sqrt(Math.min(1, rgb[v * 3] * 0.3 + rgb[v * 3 + 1] * 0.59 + rgb[v * 3 + 2] * 0.11)),
      slope = smooth(y, 0.2, 0.45),
      flat = smooth(y, 0.92, 0.98),
      // What was dark wood or iron is drawn harder than what was pale.
      hard = line[v] * (0.95 - 0.55 * smooth(dark, 0.45, 0.9)),
      own = 0.9 + 0.1 * smooth(dark, 0.2, 0.7);
    for (let c = 0; c < 3; c++) {
      let k = WALL[0][c] + (WALL[1][c] - WALL[0][c]) * lit;
      k += (ROOF[0][c] + (ROOF[1][c] - ROOF[0][c]) * lit - k) * slope;
      // Up there it is the top of a wall that looks out between the slates: let nobody see it.
      k += ((pos[v * 3 + 1] > EAVES ? (ROOF[0][c] + ROOF[1][c]) / 2 : GROUND[c]) - k) * flat;
      k *= own;
      rgb[v * 3 + c] = k + (PENCIL[c] - k) * hard;
    }
    // It is all light already: the baking adds nothing to it.
    glow[v] = 1;
  }
}
