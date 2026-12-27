/**
 * What goes through the two mouths of the Eaves' broken gable, on both sides of the line between the rooms: through the upper the water, through the lower the tie.
 * Each room lays its own half, up to its own sill.
 */
import { beam, chance, copper, deco, dist, duck, mix, mixP, shade, type Coat, type Mason, type P } from './roof';

/** The beasts' own colour. */
export const GREEN = 0x9adcc4;
/** How far east of its middle the tie's boards cross the sill of the lower mouth. */
export const SILL = 0.15;
const S = 2.4,
  metal: Coat = { tex: 'brass', solid: false, cell: 99, glow: 0.1 },
  patina: Coat = { ...copper, solid: false, cell: 99 },
  planks: Coat = { ...duck, tint: 0xf6eee0, solid: false, cell: 99, glow: 0.3 };

/** A strip along a line, `w` wide at each of its points, cut square at a sill (z of its last two points decides). */
function strip(m: Mason, pts: P[], w: number[], coat: Coat, tint: (t: number) => number) {
  const n = 3,
    line: P[] = [],
    wide: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) for (let j = i ? 1 : 0; j <= n; j++) line.push(mixP(pts[i], pts[i + 1], j / n)), wide.push(w[i] + ((w[i + 1] - w[i]) * j) / n);
  const last = line.length - 1,
    side = (i: number, s: number): P => {
      const [a, e] = [line[Math.max(0, i - 1)], line[Math.min(last, i + 1)]],
        l = Math.hypot(e[0] - a[0], e[2] - a[2]) || 1,
        // Straight across at the sill, or the two halves don't meet.
        [x, z] = i === last ? [Math.sign(e[2] - a[2]), 0] : [(e[2] - a[2]) / l, -(e[0] - a[0]) / l];
      return [line[i][0] + (x * s * wide[i]) / 2, line[i][1], line[i][2] + (z * s * wide[i]) / 2];
    };
  let u = 0;
  for (let i = 0; i < last; i++) {
    const v = u + dist(line[i], line[i + 1]) / S,
      [a, e] = [tint(i / last), tint((i + 1) / last)],
      [p, q] = [wide[i] / S / 2, wide[i + 1] / S / 2];
    m.quad(side(i, -1), side(i + 1, -1), side(i + 1, 1), side(i, 1), coat, [[u, -p], [v, -q], [v, q], [u, p]], { tint: [a, e, e, a] });
    u = v;
  }
}
const blend = (a: number, b: number, t: number) => [16, 8, 0].reduce((s, k) => s | (Math.round(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k), 0);

/** A shallow copper on the boards, for the water: `bright` where it hurries, `green` where it only stands. From its first colour to its second. */
export function wet(m: Mason, sort: 'bright' | 'green', pts: P[], w: number[], [a, b]: [number, number]) {
  strip(m, pts, w, sort === 'bright' ? metal : patina, (t) => blend(a, b, t));
}
/** The tie's own boards, as they lie on the beam: the one dry line down there. */
export function tie(m: Mason, pts: P[], w = 1.24) {
  const far = [0];
  pts.slice(1).forEach((p, i) => far.push(far[i] + dist(pts[i], p)));
  const long = far[far.length - 1],
    r = chance(m, ...pts[0], 41),
    at = (d: number, side: number): P => {
      const i = Math.min(pts.length - 2, Math.max(0, far.findIndex((f) => f > d) - 1)),
        [a, e] = [pts[i], pts[i + 1]],
        l = Math.hypot(e[0] - a[0], e[2] - a[2]) || 1,
        p = mixP(a, e, (d - far[i]) / (far[i + 1] - far[i]));
      return [p[0] - ((e[2] - a[2]) / l) * side, p[1], p[2] + ((e[0] - a[0]) / l) * side];
    },
    lane = w / 3;
  // Three abreast, none as long as the next, each with a thickness: something laid down, and not a pattern on the floor.
  for (let j = 0; j < 3; j++) {
    let d = 0;
    for (let n = 0; d < long - 0.05; n++) {
      const e = Math.min(long, d + (n ? 1.5 : 0.7 + j * 0.45) + r() * 0.5),
        [side, skew] = [(j - 1) * lane, (r() - 0.5) * 0.06],
        up = 0.004 * ((j + n) % 3),
        [p, q] = [at(d + 0.012, side + skew), at(e - 0.012, side - skew)];
      beam(m, [p[0], p[1] - 0.012 + up, p[2]], [q[0], q[1] - 0.012 + up, q[2]], lane - 0.02, 0.05, { ...planks, tint: shade(0xf6eee0, 0.86 + r() * 0.22) });
      d = e;
    }
  }
}
/** Where it runs over: copper lapped over the edge of a floor that looks north, and hanging from there in tongues, green for as long as it has been wet. */
export function spill(m: Mason, x0: number, x1: number, y: number, z: number) {
  const cuts = [0, 0.16, 0.3, 0.52, 0.64, 0.85, 1],
    at = (u: number) => x0 + (x1 - x0) * u,
    out = z - 0.16,
    coat = deco(patina),
    both = (q: [P, P, P, P], tint?: [number, number, number, number]) => {
      m.quad(q[0], q[1], q[2], q[3], coat, undefined, tint && { tint });
      m.quad(q[3], q[2], q[1], q[0], coat, undefined, tint && { tint: [tint[3], tint[2], tint[1], tint[0]] });
    };
  cuts.slice(1).forEach((u, i) => {
    const [a, e] = [at(cuts[i]), at(u)],
      long = [1.5, 2.6, 0.9, 3.3, 1.7, 0.8][i];
    both([[a, y, z + 0.8], [e, y, z + 0.8], [e, y + 0.02, out], [a, y + 0.02, out]]);
    both([[a, y + 0.02, out], [e, y + 0.02, out], [e, y - 0.6, out], [a, y - 0.6, out]], [0xd2f4e4, 0xd2f4e4, GREEN, GREEN]);
    both([[a, y - 0.6, out], [e, y - 0.6, out], [mix(a, e, 0.75), y - 0.6 - long, out + 0.05], [mix(a, e, 0.25), y - 0.6 - long, out + 0.05]], [GREEN, GREEN, 0x4e7868, 0x4e7868]);
  });
}
/**
 * The foot of the launder: a tongue beaten down on the lead, worn bright in its middle, ragged at its end; under it and round it the green that the water has left, and
 * the way the water takes from there, to the edge. `at(t, side)`: along the launder, uphill, on the lead.
 */
export function tongue(m: Mason, at: (t: number, side: number) => P, w: number) {
  const n = 8,
    lay = (up: number, wide: number, long: (i: number) => number, coat: Coat, near: (i: number) => number, far: (i: number) => number) => {
      for (let i = 0; i < n; i++) {
        const on = (j: number, t: number, k: number): P => {
          const p = at(t, (j / n - 0.5) * w * k);
          return [p[0], p[1] + up, p[2]];
        };
        const [a, e] = [-long(i), -long(i + 1)],
          mid = (j: number, t: number): P => on(j, t / 2, 1 + (wide - 1) * 0.75);
        m.quad(mid(i, a), mid(i + 1, e), on(i + 1, 0.25, wide > 1.3 ? 1.35 : 1.2), on(i, 0.25, wide > 1.3 ? 1.35 : 1.2), coat, undefined, { tint: [near(i), near(i + 1), near(i + 1), near(i)] });
        m.quad(on(i, a, wide), on(i + 1, e, wide), mid(i + 1, e), mid(i, a), coat, undefined, { tint: [far(i), far(i + 1), near(i + 1), near(i)] });
      }
    },
    worn = (i: number) => blend(0xffb070, 0xb0683c, Math.abs(i / n - 0.5) * 2);
  lay(0.014, 1.5, (i) => [0.8, 1.5, 1.9, 2.3, 2.9, 2.6, 1.8, 1.2, 0.6][i], deco(patina), () => GREEN, (i) => (i % 2 ? 0x4e6a60 : 0x6c8c80));
  lay(0.034, 1.22, (i) => [0.6, 1, 1.15, 1.5, 1.65, 1.6, 1.25, 1.1, 0.5][i], { ...metal, glow: 0.12 }, worn, (i) => blend(worn(i), 0x5e7a64, 0.55));
}
