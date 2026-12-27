/**
 * Where one stuff meets another. Nothing in the world was put down a moment ago: what stands in wool has sunk, and the wool has come up round
 * it; a hole in cloth has been turned over and sewn. These are for seeing only; nobody trips over them. For timber, stone and iron there is world/kits/joinery.ts.
 */
import { skin } from './cloth';
import { blend } from './dress';
import { smooth } from './fleece';
import { c, type Coat, type Mason, type P } from './bits';

const TAU = Math.PI * 2;

/** What has come up round the foot of something `w` by `d` that stands at (x, y, z): highest where it touches, gone `reach` metres out. */
export function mound(m: Mason, x: number, y: number, z: number, w: number, d: number, h: number, reach: number, coat: Coat, o: { n?: number; dark?: number; yaw?: number; p?: number } = {}) {
  const n = o.n ?? 14,
    p = 2 / (o.p ?? 5),
    seed = x * 1.7 + z * 2.3,
    tint = coat.tint ?? 0xffffff,
    dark = o.dark ?? c.shade(tint, 0.62);
  m.at(x, y, z, o.yaw ?? 0, () =>
    skin(m, n, 3, (u, v) => {
      const a = u * TAU,
        [s, q] = [Math.sin(a), Math.cos(a)],
        out = (1 - v) * reach * (1 + 0.28 * Math.sin(a * 2 + seed) + 0.14 * Math.sin(a * 5 + seed * 3)),
        k = 0.94 + v * 0.04;
      return [Math.sign(s) * Math.abs(s) ** p * (w / 2) * k + s * out, h * Math.sin((v * Math.PI) / 2) ** 1.4 * (1 + 0.22 * Math.sin(a * 3 + seed)) - (1 - v) * 0.02, Math.sign(q) * Math.abs(q) ** p * (d / 2) * k + q * out];
    }, (_, v) => [blend(tint, dark, smooth(0.35, 1, v)), coat.glow ?? 0], coat),
  );
}

/** What has gathered along the foot of something long: from `a` to `b` on the ground, `h` up its side and `out` metres out from it, to the right of the way from a to b. */
export function drift(m: Mason, a: P, b: P, h: number, out: number, coat: Coat, o: { n?: number; dark?: number; lean?: number } = {}) {
  const long = c.dist(a, b),
    n = o.n ?? Math.max(4, Math.round(long / 0.7)),
    [dx, dz] = [(b[0] - a[0]) / long, (b[2] - a[2]) / long],
    seed = a[0] * 1.3 + a[2] * 0.7,
    tint = coat.tint ?? 0xffffff,
    dark = o.dark ?? c.shade(tint, 0.62);
  skin(m, n, 3, (u, v) => {
    const l = u * long,
      end = Math.min(1, Math.min(u, 1 - u) * 5) ** 0.6,
      far = (1 - v) * out * (0.75 + 0.25 * Math.sin(l * 1.3 + seed) + 0.12 * Math.sin(l * 3.1 + seed)) * end - v * (o.lean ?? 0),
      p = c.mixP(a, b, u);
    return [p[0] - dz * far, p[1] + h * end * Math.sin((v * Math.PI) / 2) ** 1.4 * (0.85 + 0.2 * Math.sin(l * 1.9 + seed * 2)) - (1 - v) * 0.02, p[2] + dx * far];
  }, (_, v) => [blend(tint, dark, smooth(0.4, 1, v)), coat.glow ?? 0], coat);
}

/**
 * The edge of a hole in cloth, turned over and sewn down: a roll all the way round an opening `w` wide and `h` high, whose foot is at (0, 0, 0) of
 * the frame one is in, and the cloth beyond it drawn towards the roll in folds for `far` metres. `look` says what colour the cloth is there.
 */
export function cuff(m: Mason, w: number, h: number, far: number, look: (x: number, y: number) => [tint: number, glow: number], coat: Coat, o: { n?: number; fat?: number; folds?: number; over?: number; stitch?: number; foot?: boolean } = {}) {
  const n = o.n ?? 30,
    fat = o.fat ?? 0.3,
    folds = o.folds ?? 13,
    R = Math.min(w / 2, h) * 0.5,
    // Up the left, over, and down the right, with round corners.
    line = [[-w / 2, 0], [-w / 2, h - R], ...[1, 2, 3].map((i) => [-w / 2 + R * (1 - Math.cos((i * Math.PI) / 8)), h - R + R * Math.sin((i * Math.PI) / 8)]), [-w / 2 + R, h]],
    half = [...line, ...[...line].reverse().map(([x, y]) => [-x, y])],
    run = half.reduce<number[]>((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - half[i - 1][0], p[1] - half[i - 1][1]) : 0], []),
    at = (u: number): [x: number, y: number, ox: number, oy: number] => {
      const d = u * run[run.length - 1],
        i = Math.max(1, run.findIndex((q) => q >= d - 1e-6)),
        t = (d - run[i - 1]) / (run[i] - run[i - 1] || 1),
        [x, y] = [c.mix(half[i - 1][0], half[i][0], t), c.mix(half[i - 1][1], half[i][1], t)],
        up = smooth(h - R * 1.6, h, y),
        a = Math.atan2(up * (0.4 + (o.over ?? 1)), Math.sign(x) * (1 - up) + (x / (w / 2)) * up);
      return [x, y, Math.cos(a), Math.sin(a)];
    },
    // From the roll's inside, round it, and out over the cloth: how far out, and how far off the wall.
    shape = [[0.02, 0.02], [-0.05, 0.55], [0.35, 1], [0.95, 0.85], [1.25, 0.32]].map(([p, q]) => [p * fat, q * fat]),
    f = (u: number, v: number): P => {
      const [x, y, ox, oy] = at(u),
        pleat = Math.sin(u * folds * TAU + Math.sin(u * 17) * 0.8),
        k = v * 6,
        j = Math.min(3, Math.floor(k)),
        [p, q] = k <= 4 ? [c.mix(shape[j][0], shape[j + 1][0], k - j), c.mix(shape[j][1], shape[j + 1][1], k - j)] : [1.25 * fat + ((k - 4) / 2) * (far - 1.25 * fat), c.mix(0.32 * fat, 0.02, (k - 4) / 2) + 0.07 * (1 + pleat) * Math.sin(((k - 4) / 2) * Math.PI * 0.7 + 0.35)];
      return [x + ox * p, Math.max(0, y + oy * p), q * (k < 4 ? 1 + pleat * 0.09 : 1)];
    };
  skin(m, n, 6, f, (u, v) => {
    const [x, y] = f(u, v),
      [tint, glow] = look(x, y),
      pleat = Math.sin(u * folds * TAU + Math.sin(u * 17) * 0.8);
    return [c.shade(tint, v < 0.05 ? 0.55 : v < 0.6 ? 1.06 : v < 0.75 ? 0.72 : 0.92 + 0.12 * pleat), glow];
  }, coat);
  // Coarse stitches over the inner side of the roll.
  if (o.stitch !== undefined) {
    const each = Math.round(run[run.length - 1] / 0.62);
    for (let i = 1; i < each; i++) {
      const [p, q] = [f(i / each, 0.4), f(i / each + 0.01, 0.67)];
      m.bar([p[0], p[1], p[2] + 0.02], [q[0], q[1], q[2] + 0.04], 0.06, { tex: 'twist', tint: o.stitch, solid: false, cell: 99, glow: coat.glow }, 3);
    }
  }
}
