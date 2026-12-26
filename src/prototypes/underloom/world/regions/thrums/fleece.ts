/**
 * The wool the Combings are in: one fleece, combed down all round in locks as thick as a tree, from a parting overhead that the day falls through.
 * It is drawn aside like a curtain wherever somebody goes in or out. Between two locks there is less of it, so there the light comes through.
 */
import { skin } from './cloth';
import { blend } from './dress';
import { c, type Coat, type Mason, type P } from './bits';

const TAU = Math.PI * 2;
export const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Half its width and depth to the outside of the locks, and how round its corners are: north west, north east, south east, south west. */
const [A, B] = [13.34, 19.34],
  R = [5.5, 3, 0.9, 5];
type Bit = { long: number; at: (d: number) => [x: number, z: number, nx: number, nz: number] };
/** Once round, left to right as one looks at it from inside: north, east, south, west. */
const ROUND: Bit[] = (() => {
  const [nw, ne, se, sw] = R,
    side = (long: number, x: number, z: number, dx: number, dz: number, nx: number, nz: number): Bit => ({ long, at: (d) => [x + dx * d, z + dz * d, nx, nz] }),
    turn = (r: number, x: number, z: number, from: number): Bit => ({
      long: (r * TAU) / 4,
      at: (d) => {
        const a = from + d / r;
        return [x + Math.sin(a) * r, z - Math.cos(a) * r, -Math.sin(a), Math.cos(a)];
      },
    });
  return [
    side(2 * A - nw - ne, nw - A, -B, 1, 0, 0, 1),
    turn(ne, A - ne, ne - B, 0),
    side(2 * B - ne - se, A, ne - B, 0, 1, -1, 0),
    turn(se, A - se, B - se, TAU / 4),
    side(2 * A - se - sw, A - se, B, -1, 0, 0, -1),
    turn(sw, sw - A, B - sw, TAU / 2),
    side(2 * B - sw - nw, -A, B - sw, 0, -1, 1, 0),
    turn(nw, nw - A, nw - B, (TAU * 3) / 4),
  ];
})();
const LONG = ROUND.reduce((n, b) => n + b.long, 0);
const base = (s: number) => {
  let d = ((s % LONG) + LONG) % LONG;
  for (const b of ROUND) {
    if (d <= b.long) return b.at(d);
    d -= b.long;
  }
  return ROUND[0].at(0);
};
const upTo = (n: number) => ROUND.slice(0, n).reduce((s, b) => s + b.long, 0);
/** Where a way through is, along it. */
export const south = (x: number) => upTo(4) + (A - R[2]) - x,
  west = (z: number) => upTo(6) + (B - R[3]) - z;

/** A place where it is drawn aside, and half how wide at each height. */
export type Way = { s: number; open: (y: number) => number };
const REACH = 13;

/** How much of the way over to the parting it leans at a height. */
const lean = (y: number) => 0.62 * smooth(16.6, 26, y) ** 1.25;
/** How thick the locks are, by where they hang. */
function thick(x: number, z: number, y: number) {
  // Beside the comb's back there is only room for thin ones.
  const spine = x > 11 ? smooth(9, 11.4, y) * (1 - smooth(16.4, 18, y)) : 0,
    // Behind the teeth nobody walks: great ones.
    back = smooth(-8, -13, z);
  return c.mix(c.mix(1.05, 1.9, back * (1 - spine)), 0.3, spine);
}
const YS = [0, 1.3, 2.7, 4.2, 5.8, 7.4, 9, 10.6, 12.2, 13.8, 15.4, 17, 18.3, 19.5, 20.6, 21.6, 22.5, 23.3];
const LOW = 11;

/** The sun stands in the south west, and it is up. */
const sunward = (x: number, y: number, z: number) => Math.exp(-(((x + 11) / 15) ** 2 + ((z - 17) / 17) ** 2 + ((y - 15) / 11) ** 2));

export function fleece(m: Mason, ways: [Way, Way]) {
  const [one, two] = ways;
  for (const [a, b] of [[one, two], [two, one]] as const) {
    const long = (b.s - a.s + LONG) % LONG,
      N = Math.round(long / 2.2),
      K = 4,
      nu = N * K,
      rnd = c.chance(m, a.s, 1, 2, 77),
      own = Array.from({ length: N }, () => ({ fat: 0.62 + rnd() * 0.55, sway: rnd() * TAU, tint: rnd(), curl: rnd() })),
      y = (v: number, lo: number, hi: number) => {
        const q = v * (hi - lo),
          i = Math.min(hi - lo - 1, Math.floor(q));
        return c.mix(YS[lo + i], YS[lo + i + 1], q - i);
      },
      where = (u: number, h: number) => {
        const lock = Math.min(N - 1, Math.floor(u * N + 1e-9)),
          k = u * N - lock,
          near = Math.min(1, Math.min(u, 1 - u) * 5),
          // Combed hair goes in waves, and neighbours go together.
          d = u * long + (Math.sin(h * 0.36 + u * long * 0.11) * 0.75 + Math.sin(h * 0.83 + u * long * 0.31) * 0.22) * near,
          draw = (t: number) => (t >= 1 ? 0 : (1 - t) ** 2),
          s = a.s + d + a.open(h) * draw(d / REACH) - b.open(h) * draw((long - d) / REACH),
          [x, z, nx, nz] = base(s),
          o = own[lock],
          body = Math.sin(Math.PI * k) ** 0.7,
          fat = o.fat * thick(x, z, h) * (1 + 0.24 * Math.sin(h * 1.05 + o.sway)) * (1 - 0.45 * smooth(21, 23.4, h)),
          off = 0.03 + fat * body + smooth(21.6, 23.3, h) * o.curl * 0.8,
          to = lean(h);
        // Towards the parting, which runs the long way.
        return { p: [(x + nx * off) * (1 - to) - 1.5 * to, h, (z + nz * off) * (1 - to * 0.62)] as P, body, o };
      };
    for (const [lo, hi, solid] of [[0, LOW, 'cloth'], [LOW, YS.length - 1, false]] as const)
      skin(
        m,
        nu,
        hi - lo,
        (u, v) => where(u, y(v, lo, hi)).p,
        (u, v) => {
          const h = y(v, lo, hi),
            { p, body, o } = where(u, h),
            sun = sunward(...p),
            top = smooth(15, 23, h),
            thin = 1 - body,
            // Undyed: cream, oat, rose, and one lock in a while that has been near a fire.
            wool = o.tint < 0.4 ? 0xffdca4 : o.tint < 0.62 ? 0xffc27c : o.tint < 0.86 ? 0xf6a692 : 0xe08c54,
            // It goes to rose behind the comb, where the day comes last.
            cool = smooth(2, -15, p[2]) * 0.5,
            shade = blend(0x78384e, 0xc86838, Math.min(1, sun * 1.5 + top * 0.6)),
            lit = Math.min(1, sun * 1.3 + top * 0.6),
            heart = 0.18 + 0.82 * body ** 1.1;
          return [blend(blend(shade, blend(wool, 0xf09c9c, cool), heart), blend(0xffb45c, 0xff8a28, thin), lit * (0.72 + thin * 0.2)), 0.12 + 0.1 * body + sun * (0.62 + 0.6 * thin) + top * (0.24 + 0.66 * thin)];
        },
        { tex: 'roving', solid },
      );
  }
}
/** One lock that has come away from the rest, from where it is caught to its tip. */
export function tress(m: Mason, from: P, long: number, r: number, tint: number, o: { lean?: P; glow?: number; turn?: number; tie?: number } = {}) {
  const N = 11,
    turn = o.turn ?? from[0] * 1.7 + from[2],
    [lx, , lz] = o.lean ?? [0, 0, 0],
    at = (t: number): P => [from[0] + lx * t * t + Math.sin(t * 6.5 + turn) * r * 0.45 * t, from[1] - t * long, from[2] + lz * t * t + Math.cos(t * 5.3 + turn) * r * 0.45 * t],
    fat = (t: number) => r * (t < 0.1 ? 0.5 + t * 3.4 : t < 0.55 ? 0.84 + 0.16 * Math.sin(((t - 0.1) / 0.45) * Math.PI) : Math.max(0.03, 0.84 * (1 - ((t - 0.55) / 0.45) ** 1.6))),
    coat: Coat = { tex: 'roving', tint, solid: false, cell: 99, glow: o.glow ?? 0.2 };
  // Three together, wound a little round each other: that is what makes it hair and not a sausage.
  for (let q = 0; q < 3; q++)
    c.tube(m, Array.from({ length: N + 1 }, (_, i): P => {
      const t = i / N,
        [x, y, z] = at(t),
        a = (q / 3) * TAU + t * 2.6 + turn,
        out = fat(t) * 0.42;
      return [x + Math.sin(a) * out, y - (q % 2) * long * 0.05 * t, z + Math.cos(a) * out];
    }), (t) => fat(t) * 0.62, { ...coat, tint: c.shade(tint, [1, 0.9, 0.96][q]) }, { n: 6 });
  if (o.tie !== undefined) {
    const p = at(0.14);
    c.tube(m, c.ring(p[0], p[1], p[2], r * 0.9, { turns: 2, rise: r * 0.4, n: 18 }), r * 0.13, { tex: 'twist', tint: o.tie, solid: false, cell: 99, glow: 0.2 }, { n: 5 });
  }
}
