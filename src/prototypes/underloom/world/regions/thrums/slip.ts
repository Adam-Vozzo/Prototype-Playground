/**
 * The Slipway: the shed they built a ship in and couldn't get it out of. It is a hull itself, turned over: tarred ribs that lean in and meet
 * at a keel under the roof, and hardly a board left on them, so that the evening stands between. The one red thing is what was built. The
 * lift goes up past the whole length of it, and the run over it is the only pale wood in here: that is the way.
 */
import { blend } from './dress';
import { flat, silhouettes } from './air';
import { SIGNAL } from './knot';
import { apron } from './wayside';
import { baulk, c, k, net, onWall, planks, windowed, type Coat, type Mason, type P, type ShapeKit } from './bits';

const TAU = Math.PI * 2,
  TAR = 0x5c4650,
  HEMP = 0xf8c488,
  CREAM = 0xf6e6c4,
  tar: Coat = { tex: 'roving', tint: TAR, solid: 'wood', cell: 2.4, glow: 0.08 },
  /** Sawn, not tarred yet: the run, and what it stands on where one can see that. */
  sawn: Coat = { tex: 'plank', tint: 0xffd8a8, solid: 'wood', cell: 1.6, glow: 0.06 },
  /** The same, squared: rails, casings, blocks. */
  spar: Coat = { ...sawn, tex: 'roving' },
  prop: Coat = { ...tar, tint: 0x8a6660, solid: false };

/** How much of the haze shines by itself. The lamps do the rest, and they are strong in here. */
const AIR = 0.62;
/** Where the open side is, along the south wall: the same place as ever, for what is seen out there is made for it. */
export const GATE = { x0: -21, x1: 27, y0: 7, y1: 21 };
/** The ribs stand here. Under every trestle there is one on either side. */
const RIBS = [-31, -24, -15, -7.6, 0, 10, 18, 25, 31],
  /** But one on the south makes room for the door up there. */
  stands = (x: number, s: number) => (s > 0 && x === -7.6 ? -6.3 : x);

/** How far south the lift's cable runs: beside the cage, not over it, so that who gets on has the bow before them. */
export const CABLE = 2.3;

/** What lies on the stocks: short enough, and low enough, for the lift to clear its bow. */
const SHIP = { x: -11, long: 36 };

/** A shuttle on the stocks, `long` from tip to tip along x and `R` half as wide. Gives back where its skin is: `t` along it, `a` round it from its deck's edge at 0. */
function ship(m: Mason, x: number, y: number, long: number, R: number) {
  const N = 26,
    at = (t: number, a: number): P => {
      const q = Math.max(0, 1 - Math.abs(t * 2 - 1) ** 2.6) ** 0.8;
      return [x + (t - 0.5) * long, y + Math.sin(a) * R * 0.92 * q + (1 - q) * R * 0.42, Math.cos(a) * R * q];
    },
    red = (i: number): Coat => ({ tex: 'plank', tint: c.shade(0xe8482c, 1 + (i % 2) * 0.05), solid: 'wood', cell: 2, glow: 0.14 }),
    cream: Coat = { tex: 'roving', tint: 0xf0d8b4, solid: 'wood', cell: 2 },
    half = [0.32, 0.04, -0.24, -0.52, -0.8, -1.08, -1.34],
    line = [...half, -Math.PI / 2, ...half.map((a) => -Math.PI - a).reverse()],
    ends = (i: number) => 0.012 + (i / N) * 0.976;
  for (let i = 0; i < N; i++) {
    const [a, b] = [ends(i), ends(i + 1)];
    for (let j = 1; j < line.length; j++) m.quad(at(a, line[j - 1]), at(a, line[j]), at(b, line[j]), at(b, line[j - 1]), j === 1 || j === line.length - 1 ? cream : red(j), [[j * 0.35, a * 10], [j * 0.35 + 0.35, a * 10], [j * 0.35 + 0.35, b * 10], [j * 0.35, b * 10]]);
    // Its deck, let down in the middle for what it carries.
    const [p, q, s, t] = [at(a, 0.32), at(b, 0.32), at(a, -Math.PI - 0.32), at(b, -Math.PI - 0.32)],
      deep = i > 6 && i < N - 7 ? 2 : 0.06,
      dip = (v: P): P => [v[0], v[1] - deep, v[2] * (deep > 1 ? 0.74 : 1)];
    m.quad(dip(p), dip(q), dip(t), dip(s), { ...sawn, tint: 0xd8a880 });
    if (deep > 1) {
      m.quad(p, q, dip(q), dip(p), { ...sawn, tint: 0xb88468 });
      m.quad(dip(s), dip(t), t, s, { ...sawn, tint: 0xb88468 });
    }
  }
  for (const i of [7, N - 7]) {
    // The ends of the well.
    const [p, s] = [at(ends(i), 0.32), at(ends(i), -Math.PI - 0.32)];
    m.quad([p[0], p[1] - 2, p[2] * 0.74], [s[0], s[1] - 2, s[2] * 0.74], s, p, { ...sawn, tint: 0xb88468, solid: false, double: true });
  }
  for (const s of [-1, 1]) {
    c.tube(m, Array.from({ length: 21 }, (_, i) => at(0.05 + (i / 20) * 0.9, s > 0 ? -0.24 : -Math.PI + 0.24)), 0.13, { ...flat(CREAM, 0.2) }, { n: 5, caps: false });
    const e = at(s > 0 ? 0.985 : 0.015, 0);
    c.tube(m, [[e[0] - s * 2.4, e[1] - 0.12, 0], [e[0] - s * 1, e[1] - 0.03, 0], [e[0] + s * 1.3, e[1] + 0.1, 0]], (t) => c.mix(1.35, 0.1, t ** 1.4), { tex: 'roving', tint: 0xc8aca0, solid: false, cell: 99 }, { n: 12 });
  }
  // Wound, and never unwound: turn beside turn on its spindle, with the last of the red at one end, and the loose end left hanging out.
  {
    const [half, Y, n] = [long * 0.193, y + R * 0.24, 14],
      turns = 0.42,
      full = (u: number) => R * (0.2 + Math.max(0, 1 - Math.abs(u) ** 3) * 0.28) * Math.min(1, (1 - Math.abs(u)) * 9 + 0.35),
      // Three samples per turn even at the widest part. With fewer than
      // two the winding appeared to reverse as the cage went over it.
      stops = [-1, -0.985, -0.955, ...Array.from({ length: 109 }, (_, i) => -0.93 + (i * 1.86) / 108), 0.955, 0.985, 1],
      // It climbs round as it goes along.
      lift = (u: number, a: number) => Math.cos(((u * half) / turns + a / TAU) * TAU),
      pt = (u: number, a: number): P => {
        const q = full(u) * (1 + 0.022 * lift(u, a));
        return [x + u * half, Y + Math.sin(a) * q, Math.cos(a) * q];
      },
      hue = (u: number, a: number) => c.shade(u > 0.52 && u < 0.74 ? 0xcf442b : blend(0xe8c996, 0xc99965, 0.5 + 0.5 * Math.sin(u * 9 + 1)), 0.87 + 0.095 * lift(u, a)),
      out = (u: number, a: number): P => {
        const l = full(Math.min(1, u + 0.01)) - full(Math.max(-1, u - 0.01)),
          q = -l / (0.02 * half),
          k = Math.hypot(1, q);
        return [q / k, Math.sin(a) / k, Math.cos(a) / k];
      };
    for (let i = 1; i < stops.length; i++)
      for (let k0 = 0; k0 < n; k0++) {
        const [u, v] = [stops[i - 1], stops[i]],
          [a, b] = [(k0 / n) * TAU, ((k0 + 1) / n) * TAU],
          four = [[u, a], [v, a], [v, b], [u, b]] as const;
        const [p0, p1, p2, p3] = four.map(([s, w]) => pt(s, w));
        m.quad(p0, p1, p2, p3, { tex: 'roving', solid: 'cloth', cell: 99 },
          four.map(([s, w]) => [s * half / 3, w * 5 / TAU]),
          { nor: four.map(([s, w]) => out(s, w)), tint: four.map(([s, w]) => hue(s, w)) });
      }
    // The spindle's two ends: a collar, a neck, a knob.
    for (const e of [-1, 1]) {
      const knob = [[-0.3, 0.6], [0.12, 0.66], [0.2, 0.92], [0.42, 0.92], [0.5, 0.5], [1.15, 0.4], [1.3, 0.54], [1.5, 0.5], [1.6, 0.2]];
      for (let i = 1; i < knob.length; i++) {
        const [[a, p], [b, q]] = [knob[i - 1], knob[i]];
        for (let f = 0; f < 12; f++) {
          const on = (d: number, rad: number, w: number): P => [x + e * (half + d), Y + Math.sin((w / 12) * TAU) * rad, Math.cos((w / 12) * TAU) * rad * e];
          m.quad(on(a, p, f), on(b, q, f), on(b, q, f + 1), on(a, p, f + 1), { ...sawn, tex: 'roving', tint: i % 2 ? 0xc08860 : 0xd8a070, solid: false, cell: 99 });
        }
      }
    }
    // From the last turn over the side, and down to the floor.
    const from = pt(0.6, 0.5),
      rim = at(0.64, 0.32);
    c.tube(m, c.spline([from, [from[0] + 1.2, from[1] + 0.15, c.mix(from[2], rim[2], 0.5)], [rim[0], rim[1] + 0.12, rim[2] + 0.1], [rim[0] + 0.3, y - 1.4, rim[2] + 0.5], [rim[0] + 0.1, y - 3.4, rim[2] + 0.4]], 18), 0.09, { tex: 'twist', tint: 0xd85038, solid: false, cell: 99 }, { n: 5 });
  }
  return at;
}

/**
 * What a ship stands on while it is a ship to be: two ways along the floor, a pair of timbers across them at every station, cribs of squared
 * logs as high as the keel is there, and on each a pair of wedges under a cap, to be knocked out on the day. They never were.
 * `skin` gives the ship's side at x, `a` round it.
 */
function stocks(m: Mason, skin: (x: number, a: number) => P) {
  const rnd = c.chance(m, 11, 5, 8, 2),
    log = (dark = 1): Coat => ({ ...tar, tex: 'plank', tint: c.shade(0xb88c78, dark * (0.86 + rnd() * 0.26)), cell: 1.1 }),
    saw = 0x987058,
    iron: Coat = { tex: 'plain', tint: 0x4c4248, solid: false, cell: 99 },
    KEEL = 0.44,
    keel = (x: number) => skin(x, -Math.PI / 2)[1] + 0.1;

  // The ways, each of three lengths, end to end, with pins at the joints; and down the middle of them what is left of the tallow.
  for (const s of [-1, 1])
    for (const [a, b] of [[-30, -17.42], [-17.3, -3.22], [-3.1, 9]]) {
      baulk(m, [a, 0.25, s * 2.4], [b, 0.25, s * 2.4], 0.9, 0.5, { ...log(0.78), cell: 2 }, { end: 0xa07a60, cut: 0.07 });
      m.quad([a + 0.6, 0.507, s * 2.4 + 0.2], [b - 0.6, 0.507, s * 2.4 + 0.2], [b - 0.6, 0.507, s * 2.4 - 0.2], [a + 0.6, 0.507, s * 2.4 - 0.2], { tex: 'plain', solid: false, cell: 99 }, undefined, sheen([a + 0.6, b - 0.6, b - 0.6, a + 0.6].map((x) => 18 - x * 0.9)));
      for (const x of [a + 0.35, b - 0.35]) for (const t of [-0.28, 0.28]) c.turned(m, x, 0.48, s * 2.4 + t, [[0, 0.07], [0.09, 0.07]], 6, { ...iron, tint: 0xa8846c });
    }

  // The keel, let into the bottom of it: that is what rests on all this.
  const bow = 5.6,
    stern = -27.6,
    n = 22;
  for (let i = 0; i < n; i++) {
    const [a, b] = [stern + ((bow - stern) * i) / n, stern + ((bow - stern) * (i + 1)) / n],
      thin = (x: number) => Math.min(1, 0.35 + Math.min(x - stern, bow - x) / 3);
    m.quad([a, keel(a) - KEEL * thin(a), 0.27], [b, keel(b) - KEEL * thin(b), 0.27], [b, keel(b) + 0.35, 0.27], [a, keel(a) + 0.35, 0.27], { ...tar, tint: 0x8a5a4c, cell: 2 });
    m.quad([b, keel(b) - KEEL * thin(b), -0.27], [a, keel(a) - KEEL * thin(a), -0.27], [a, keel(a) + 0.35, -0.27], [b, keel(b) + 0.35, -0.27], { ...tar, tint: 0x8a5a4c, cell: 2 });
    m.quad([a, keel(a) - KEEL * thin(a), -0.27], [b, keel(b) - KEEL * thin(b), -0.27], [b, keel(b) - KEEL * thin(b), 0.27], [a, keel(a) - KEEL * thin(a), 0.27], { ...tar, tint: 0x70504a, cell: 2 });
  }

  for (const x of [-24.5, -18, -11.5, -5, 1.5]) {
    // Two timbers side by side across both ways, strapped, and chocked so that they stay.
    for (const s of [-1, 1]) baulk(m, [x + s * 0.33, 0.9, -3.7 + rnd() * 0.12], [x + s * 0.33, 0.9, 3.7 - rnd() * 0.12], 0.64, 0.8, log(), { end: saw, cut: 0.08 });
    for (const s of [-1, 1]) {
      for (const [w, h, d, y] of [[1.38, 0.05, 0.2, 1.28], [0.05, 0.82, 0.2, 0.5]]) for (const q of w > 1 ? [0] : [-1, 1]) m.box(x + q * 0.66, y, s * 2.95, w, h, d, iron, 'b');
      for (const q of [-1, 1]) c.turned(m, x + q * 0.33, 1.32, s * 2.95, [[0, 0.07], [0.05, 0.06], [0.07, 0.01]], 6, iron, { caps: false });
      for (const q of [-1, 1]) wedge(m, [x + q * 0.68, 0.5, s * 2.4], [x + q * 1.3, 0.5, s * 2.4], 0.5, 0.4, log(1.15));
    }

    // The crib: logs two and two, crosswise, notched into one another by a hand's breadth.
    const top = Math.min(keel(x - 0.5), keel(x + 0.5)) - KEEL,
      room = top - 1.3 - 0.52,
      rows = Math.max(0, Math.round(room / 0.46)),
      high = rows ? room / rows : 0;
    m.clip(x, 1.3, 0, 1.9, top - 1.3, 2.2, 'wood');
    for (let i = 0; i < rows; i++)
      for (const s of [-1, 1]) {
        const y = 1.3 + (i + 0.5) * high,
          e = () => 1.02 + rnd() * 0.16,
          skew = (rnd() - 0.5) * 0.08,
          t: Coat = { ...log(1.06), solid: false };
        if (i % 2) baulk(m, [x - e() * 0.95, y, s * 0.72 + skew], [x + e() * 0.95, y, s * 0.72 - skew], 0.5, high + 0.05, t, { end: saw });
        else baulk(m, [x + s * 0.42 + skew, y, -e() * 1.12], [x + s * 0.42 - skew, y, e() * 1.12], 0.5, high + 0.05, t, { end: saw });
      }
    // Iron dogs, from one row into the next.
    for (let i = 0; i + 1 < rows; i++)
      for (const s of [-1, 1]) {
        const [y, z] = [1.3 + (i + 0.5) * high, s * 0.72 * (i % 2 ? 1 : 0.7)],
          X = x + (i % 4 < 2 ? 1 : -1) * 0.7;
        c.tube(m, [[X - 0.06, y, z], [X + 0.05, y + 0.02, z], [X + 0.05, y + high - 0.02, z + s * 0.12], [X - 0.06, y + high, z + s * 0.12]], 0.035, iron, { n: 4 });
      }
    // Two wedges, driven at each other, and the cap they lift. Whoever painted the ship wasn't sparing with it.
    const foot = rows ? top - 0.52 : 1.3,
      thick = top - 0.3 - foot;
    for (const s of [-1, 1]) for (const q of [-1, 1]) wedge(m, [x + q * 0.4, s > 0 ? foot : top - 0.3, s * 1.45], [x + q * 0.4, s > 0 ? foot : top - 0.3, -s * 1.02], 0.4, (s > 0 ? 1 : -1) * thick, { ...log(1.25), solid: false }, 0xb08a6a);
    baulk(m, [x, top - 0.14, -1.2], [x, top - 0.14, 1.2], 1.25, 0.32, { ...log(1.1), solid: false }, { end: saw, cut: 0.07 });
    for (const [z, w, l] of [[-0.62, 0.16, 0.26], [-0.44, 0.09, 0.2], [0.5, 0.2, 0.28], [0.78, 0.07, 0.14]]) for (const q of [-1, 1]) m.quad([x + q * 0.632, top - l, z * q - w / 2], [x + q * 0.632, top - l, z * q + w / 2], [x + q * 0.632, top - 0.05, z * q + w / 2], [x + q * 0.632, top - 0.05, z * q - w / 2], { tex: 'plain', tint: 0xb83c28, solid: false, cell: 99, double: true });

    // And a shore on either side, with a pad between it and the paint, so that she can't lie down. Its foot is wedged on a plate.
    for (const s of [-1, 1]) {
      const p = skin(x, s > 0 ? -0.62 : -Math.PI + 0.62),
        a: P = [x, 0.24, p[2] + s * 1.9],
        b: P = [x, p[1], p[2] - s * 0.1];
      baulk(m, a, b, 0.5, 0.5, log(0.95), { end: saw });
      // The plate and its wedge are low enough to step up on, and hold.
      baulk(m, [x - 0.75, 0.13, a[2]], [x + 0.75, 0.13, a[2]], 0.95, 0.26, log(0.9), { end: saw, cut: 0.05 });
      wedge(m, [x, 0.26, a[2] + s * 0.62], [x, 0.26, a[2] + s * 0.12], 0.36, 0.3, log(1.2), 0xb08a6a);
      const [up, out] = [p[1] - 0.24, p[2] - s * 0.1 - a[2]],
        l = Math.hypot(up, out),
        on = (t: number): P => [x, b[1] - (up / l) * t, b[2] - (out / l) * t];
      baulk(m, c.mixP(on(0.36), [x - 1.6, on(0.36)[1], on(0.36)[2]], 0.5), c.mixP(on(0.36), [x + 1.6, on(0.36)[1], on(0.36)[2]], 0.5), 0.62, 0.24, { ...log(1.1), solid: false }, { end: saw, cut: 0.05, up: [0, up / l, out / l] });
      // Bound where it has begun to split.
      for (const t of [l * 0.55, l * 0.55 + 0.1, l * 0.55 + 0.2]) {
        const q = on(t);
        c.tube(m, Array.from({ length: 5 }, (_, i): P => [q[0] + [-1, 1, 1, -1, -1][i] * 0.27, q[1] + ([-1, -1, 1, 1, -1][i] * 0.27 * Math.abs(out)) / l, q[2] - ([-1, -1, 1, 1, -1][i] * 0.27 * up * s * -1) / l]), 0.05, { tex: 'twist', tint: HEMP, solid: false, cell: 99 }, { n: 4, caps: false });
      }
    }
  }
  // The maul for the day, still leaning where it was to begin.
  c.beam(m, [3.3, 0.36, -1.9], [2.24, 1.36, -1.7], 0.09, 0.09, { ...sawn, tint: 0xe0b088, solid: false });
  baulk(m, [3.36, 0.24, -2.24], [3.24, 0.24, -1.56], 0.42, 0.42, { ...log(1.1), solid: false }, { end: saw, cut: 0.1 });
}
/**
 * The ways she would have gone down: a bank of squared timber on either side, begun beside the stocks as high as a chest, that comes towards whoever boards the lift, sinks to an
 * ankle and opens like two arms. Every course of it stops a stride before the one it lies on, so one can walk up by their ends. Between them the red bow stands still.
 */
const BANK = { from: 8, to: 25, high: 1.6, courses: 5 },
  /** Its inner edge, and how broad it is, along the shed. */
  inner = (x: number) => 3.05 + 2.5 * Math.max(0, (x - BANK.from) / (BANK.to - BANK.from)) ** 1.5,
  broad = (x: number) => c.mix(2.1, 1.3, Math.min(1, Math.max(0, (x - BANK.from) / (BANK.to - BANK.from))));
/** Grease on wood with the low sun in it: brighter and brighter towards the bow. One tint and one glow for each corner, by where it is along the shed. */
const sheen = (xs: number[]) => {
  const near = xs.map((x) => Math.min(1, Math.max(0, (24 - x) / 17)) ** 1.2);
  return { tint: near.map((q) => blend(0xd88c48, 0xffa838, q)), glow: near.map((q) => 0.3 + q * 0.65) };
};
function banks(m: Mason) {
  const rnd = c.chance(m, 17, 3, 9, 4),
    one = BANK.high / BANK.courses,
    iron: Coat = { tex: 'plain', tint: 0x4c4248, solid: false, cell: 99 };
  for (const s of [-1, 1]) {
    // How far each course comes: the lowest all the way.
    const ends = Array.from({ length: BANK.courses }, (_, k) => BANK.to - k * 3.3 - (k ? rnd() * 0.5 : 0));
    ends.forEach((to, k) => {
      const [y, under] = [(k + 0.5) * one, ends[k + 1] ?? BANK.from],
        // It leans back a little from the lane as it rises.
        Z = (x: number, t: number) => s * (inner(x) + k * 0.07 + (broad(x) - k * 0.1) * t),
        lay = (a: number, b: number, t: number, w: number, tint: number) =>
          baulk(m, [a + 0.02, y, Z(a, t)], [b - 0.02, y, Z(b, t)], (broad((a + b) / 2) - k * 0.1) * w - 0.03, one, { ...sawn, tint: c.shade(tint, 0.9 + rnd() * 0.2), cell: 1.1 }, { end: t === 0.5 ? 0x8a6450 : 0xc4946c, cut: 0.05 });
      // What lies under others is one timber broad; where one sees its top there are two.
      const first = BANK.from - 0.1 + (k % 2) * 0.35,
        parts = Math.max(1, Math.round((under - first) / 5));
      if (under > first + 1) for (let i = 0; i < parts; i++) lay(c.mix(first, under - 0.6, i / parts), c.mix(first, under - 0.6, (i + 1) / parts), 0.5, 1, 0xa87c6c);
      for (const t of [0.25, 0.75]) lay(under > first + 1 ? under - 0.6 : first, to, t, 0.5, 0xd09c80);
    });
    // Stakes hold it on both sides, driven through the floor, and a cord goes from one to the other over the top.
    for (const x of [9.4, 13, 16.6, 20.2]) {
      const k = ends.filter((e) => e > x + 0.3).length,
        top = k * one,
        z = [inner(x) - 0.14, inner(x) + broad(x) + 0.16];
      z.forEach((q, i) => baulk(m, [x, 0, s * q], [x, top + 0.26 + rnd() * 0.16, s * (q + (i ? -0.02 : 0.1))], 0.26, 0.26, { ...tar, tex: 'plank', tint: 0x7c5a50, cell: 1.1, solid: false }, { end: 0xd0a080, up: [1, 0, 0] }));
      c.tube(m, [[x + 0.02, top - 0.12, s * (z[0] - 0.14)], [x, top + 0.05, s * (z[0] + 0.2)], [x, top + 0.05, s * (z[1] - 0.2)], [x + 0.02, top - 0.12, s * (z[1] + 0.14)]], 0.055, { tex: 'twist', tint: HEMP, solid: false, cell: 99 }, { n: 5 });
      c.tube(m, Array.from({ length: 7 }, (_, i): P => [x + Math.cos((i / 6) * TAU) * 0.17, top - 0.1, s * z[0] + Math.sin((i / 6) * TAU) * 0.17]), 0.05, { tex: 'twist', tint: HEMP, solid: false, cell: 99 }, { n: 5, caps: false });
    }
    // Where she would have slid: a strip of tallow on the inner timbers, and an iron at the end of each course.
    ends.forEach((to, k) => {
      const a = k === BANK.courses - 1 ? BANK.from + 0.6 : ends[k + 1] + 0.1,
        z = (x: number, t: number) => s * (inner(x) + k * 0.07 + (broad(x) - k * 0.1) * t),
        y = (k + 1) * one + 0.008;
      const four: P[] = [[a, y, z(a, 0.36)], [to - 0.25, y, z(to - 0.25, 0.36)], [to - 0.25, y, z(to - 0.25, 0.14)], [a, y, z(a, 0.14)]];
      m.quad(...((s > 0 ? four : [...four].reverse()) as [P, P, P, P]), { tex: 'plain', solid: false, cell: 99 }, undefined, sheen([a, to, to, a]));
      for (const t of [0.25, 0.75]) m.box(to - 0.5, y - 0.002, z(to - 0.5, t), 0.09, 0.02, broad(to) / 2 - 0.1, iron, 'b');
    });
  }
}
/**
 * What holds the cable down at its foot: a post let into the floor, with a knee to the wall and a shoe of two timbers, and the cable four times round it.
 */
function bitts(m: Mason, x: number, z: number) {
  const oak: Coat = { ...tar, tex: 'plank', tint: 0x9c7264, cell: 1.1 },
    iron: Coat = { tex: 'plain', tint: 0x4c4248, solid: false, cell: 99 },
    end = 0xc4946c;
  baulk(m, [x, 0, z], [x, 5.5, z], 0.68, 0.68, oak, { end, up: [1, 0, 0], cut: 0.1 });
  for (const s of [-1, 1]) {
    baulk(m, [x - 0.7, 0.16, z + s * 0.48], [31.6, 0.16, z + s * 0.48], 0.36, 0.32, oak, { end });
    baulk(m, [x, 0.3, z + s * 1.5], [x, 1.7, z + s * 0.26], 0.26, 0.26, { ...oak, solid: false }, { end: 0 });
  }
  baulk(m, [x, 0.16, z - 1.75], [x, 0.16, z + 1.75], 0.4, 0.3, oak, { end });
  baulk(m, [x + 0.1, 3.7, z], [31.6, 5, z], 0.34, 0.4, { ...oak, solid: false }, { end: 0 });
  baulk(m, [x - 0.62, 5.2, z], [31.6, 5.2, z], 0.4, 0.46, oak, { end });
  const band = (y: number, r: number, thick: number, coat: Coat) => c.tube(m, Array.from({ length: 13 }, (_, i): P => [x + Math.cos((i / 12) * TAU) * r, y, z + Math.sin((i / 12) * TAU) * r]), thick, coat, { n: 5, caps: false });
  for (const y of [2.1, 4.7]) band(y, 0.37, 0.05, iron);
  // Round and round, and what is left of it laid down in a coil beside.
  const rope: Coat = { tex: 'twist', tint: HEMP, solid: false, cell: 99 },
    turns = Array.from({ length: 41 }, (_, i): P => [x + Math.cos(Math.PI + (i / 40) * TAU * 3.7) * 0.43, 0.46 + (i / 40) * 0.8, z + Math.sin(Math.PI + (i / 40) * TAU * 3.7) * 0.43]),
    l = turns[40];
  c.tube(m, turns, 0.12, rope, { n: 6 });
  c.tube(m, c.spline([l, [l[0] - 0.1, 0.7, l[2] + 0.5], [x - 0.5, 0.13, z + 1.5]], 8), 0.11, rope, { n: 6 });
  k.coil(m, x - 0.5, 0, z + 2.4, 0.9, { tint: HEMP, high: 2 });
}
/** And up there: two timbers out from the wall, a wheel between them for the cable to go over, and a knee under each. */
function sheave(m: Mason, z: number) {
  const oak: Coat = { ...tar, tex: 'plank', tint: 0x8a6660, cell: 1.1, solid: false },
    [x, y] = [-27.1, 34.72];
  for (const s of [-1, 1]) {
    baulk(m, [-31.4, y, z + s * 0.42], [-26.1, y, z + s * 0.42], 0.3, 0.52, oak, { end: 0xd0a080, cut: 0.06 });
    baulk(m, [-31.3, 33, z + s * 0.42], [-29.2, y - 0.2, z + s * 0.42], 0.26, 0.34, oak, { end: 0 });
    c.tube(m, [[x, y, z + s * 0.56], [x, y, z + s * 0.68]], 0.13, { tex: 'plain', tint: 0x4c4248, solid: false, cell: 99 }, { n: 8 });
  }
  c.tube(m, [[x, y, z - 0.24], [x, y, z - 0.15], [x, y, z], [x, y, z + 0.15], [x, y, z + 0.24]], (t) => 0.32 + 0.3 * Math.abs(t * 2 - 1), { tex: 'roving', tint: 0xb07c60, solid: false, cell: 99 }, { n: 16 });
}
/** A wedge: from its butt at a, `high` there (hanging down where that is less than nothing), to its edge at b. */
function wedge(m: Mason, a: P, b: P, w: number, high: number, coat: Coat, end = 0xd8a47c) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
    [sx, sz] = [(-(b[2] - a[2]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)],
    at = (p: P, s: number, y: number): P => [p[0] + sx * s, p[1] + y, p[2] + sz * s],
    [t, o] = high > 0 ? [high, 0] : [0, high],
    [e, f] = high > 0 ? [0.03, 0] : [0, -0.03],
    g: Coat = { ...coat, cell: 1 },
    // One board of the sheet, clear of its joint.
    uv: [number, number][] = [[0.24, 0.3], [0.34, 0.3], [0.34, 0.3 + l / 3], [0.24, 0.3 + l / 3]];
  m.quad(at(a, -1, t), at(a, 1, t), at(b, 1, e), at(b, -1, e), { ...g, tint: c.shade(coat.tint!, 1.1), double: true }, uv);
  m.quad(at(a, 1, o), at(a, -1, o), at(b, -1, f), at(b, 1, f), { ...g, double: true }, uv);
  for (const s of [-1, 1]) m.quad(at(a, s, o), at(a, s, t), at(b, s, e), at(b, s, f), { ...g, double: true }, uv);
  m.quad(at(a, -1, o), at(a, 1, o), at(a, 1, t), at(a, -1, t), { tex: 'plain', tint: end, solid: coat.solid, cell: 99, double: true });
}

/** The room itself. 64 x 36 x 24. */
export function slip(m: Mason, r: ShapeKit) {
  const out = r.doors['th-5'].at,
    rnd = c.chance(m, 7, 7, 7, 7);
  r.outlook();
  r.daylight();
  r.floor({ tex: 'plank', tint: 0xb0908c, solid: 'wood', uv: 3.8, cell: 1.6 });

  /* The evening between the ribs: gold in the west, where the sun has got to, and slate behind the ship. */
  const haze = (x: number, y: number, z: number): number => {
    const up = Math.min(1, Math.max(0, (y - 7) / 25)),
      cool = Math.min(1, Math.max(0, (8 - z) / 18)),
      sun = Math.exp(-((Math.hypot((x + 32) * 0.5, (y - 20) * 0.9, (z - 3) * 0.7) / 15) ** 2)),
      dark = Math.min(1, Math.max(0, (y - 28) / 7)) ** 1.5;
    return blend(blend(blend(blend(0xe89250, 0xc88068, cool), blend(0xbc6c50, 0x8c6474, cool), up), 0xffb858, sun * 0.95), 0x46303a, dark * 0.8);
  };
  const hidden: Coat = { ...flat(0x3a2c38, 0.6), solid: 'wood' },
    reveal: Coat = { ...tar, cell: 1.5 };
  for (const s of ['n', 'e', 'w'] as const) r.wall(s, hidden, { reveal });
  windowed(m, r, 's', hidden, GATE.x0, GATE.x1, GATE.y0, GATE.y1, { frame: { ...tar, tint: 0x7a5c5c } });
  r.ceiling({ ...flat(0x3a2a32, 0.6), solid: 'wood' }, { y: 35.4 });
  const airy: [side: 'n' | 's' | 'e' | 'w', lo: number][] = [['n', 6.6], ['s', 22.4], ['e', 6.6], ['w', 6.6]];
  for (const [side, lo] of airy)
    onWall(r, m, side, (long, doors) => {
      const n = Math.round((long * 2) / 2.9),
        w = (long * 2) / n;
      for (let i = 0; i < n; i++)
        for (let y = lo; y < 35.3; y += 0.8) {
          const [a, b, t] = [-long + i * w, -long + (i + 1) * w, Math.min(35.38, y + 0.8)],
            u = (a + b) / 2,
            [x, z] = side === 'n' ? [u, -11.4] : side === 's' ? [-u, 11.4] : side === 'e' ? [31.4, u] : [-31.4, -u],
            d = doors.find((d) => t > d.y && y < d.y + d.h && a < d.x + d.w / 2 && b > d.x - d.w / 2);
          for (const [p, q] of d ? [[a, d.x - d.w / 2 - 0.02], [d.x + d.w / 2 + 0.02, b]] : [[a, b]]) if (q - p > 0.02) m.quad([p, y, 0.02], [q, y, 0.02], [q, t, 0.02], [p, t, 0.02], flat(haze(x, y + 0.4, z), AIR));
        }
    });

  /* What stands out there. */
  const far = silhouettes(m, r, AIR);
  // The sun, going down behind the crane.
  far.round('w', -2.6, 21, 7.6, 7.6, 0xffce7c, 26);
  far.band('w', [[-11.4, 7, 13.4], [-7, 7, 12.6], [-4, 7, 14.2], [0, 7, 14.8], [5, 7, 13], [11.4, 7, 11.6]], 0xd08c60);
  far.line('w', [[3.4, 8], [3.4, 30]], 0.9, 0x9c6458);
  far.line('w', [[4.6, 27.4], [-8.4, 24.6]], 0.7, 0x9c6458);
  far.line('w', [[3.4, 30], [-8, 24.8]], 0.18, 0x9c6458);
  far.line('w', [[-7.6, 24.6], [-7.6, 17.4]], 0.2, 0x9c6458);
  far.band('w', [[-9.6, 16.2, 17], [-8.6, 15.2, 17.4], [-6.6, 15.2, 17.4], [-5.6, 16.2, 17]], 0x9c6458);
  // North: two that did get out, or never will.
  far.band('n', [[-31, 7, 17], [-24, 7, 19], [-15, 7, 17.6], [-6, 7, 19.6], [4, 7, 18], [14, 7, 20], [24, 7, 17.4], [31, 7, 18.6]], 0xa88890);
  const hull = (x: number, w: number, lo: number, hi: number, tint: number) =>
    far.band('n', Array.from({ length: 17 }, (_, i): [number, number, number] => {
      const t = i / 8 - 1;
      return [x + t * w, lo + (hi - lo) * 0.8 * Math.abs(t) ** 2.6, hi - (1 - t * t) * 1.2];
    }), tint);
  hull(-17, 13, 8.6, 17.4, 0x8a6c7a);
  for (const [x, h] of [[-23, 29], [-14, 32.4]]) {
    far.line('n', [[x, 15.6], [x, h]], 0.6, 0x7e6676);
    far.line('n', [[x - 4.4, h - 5], [x + 4.4, h - 4.4]], 0.4, 0x7e6676);
    for (const s of [-1, 1]) far.line('n', [[x, h - 0.6], [x + s * 5.4, 16.4]], 0.13, 0x7e6676);
  }
  // One in frame: its keel, and the ribs of it.
  far.line('n', Array.from({ length: 15 }, (_, i): [number, number] => [15.5 + (i / 7 - 1) * 12, 9 + 6.6 * Math.abs(i / 7 - 1) ** 2.6]), 0.9, 0x8a6c7a);
  for (let i = 1; i < 12; i++) {
    const t = i / 6 - 1;
    far.line('n', [[15.5 + t * 12, 9 + 6.6 * Math.abs(t) ** 2.6], [15.5 + t * 12.4, 13.6 + Math.abs(t)], [15.5 + t * 12.2, 18 + t * t * 1.4]], 0.42, 0x8a6c7a);
  }
  for (const s of [-1, 1]) far.line('n', [[10 + s * 6, 8], [10, 30.4]], 0.5, 0x786074);
  far.line('n', [[10, 30], [10, 20.6]], 0.16, 0x786074);
  far.line('n', [[7.4, 20.6], [12.6, 20.6]], 0.7, 0x786074);
  // And a crane beyond, over a bank of cloud, for whoever looks back from the turn.
  far.band('n', [[2, 21, 23.6], [8, 21, 25.4], [13, 21, 25], [18, 21, 27.2], [24, 21, 26.6], [31.4, 21, 28.8]], 0xa07880);
  far.line('n', [[25.6, 18], [25.6, 33]], 0.9, 0x785c70);
  far.line('n', [[29.4, 31.6], [14.4, 28.6]], 0.6, 0x785c70);
  far.line('n', [[25.6, 33], [15, 28.8]], 0.16, 0x785c70);
  far.line('n', [[15.4, 28.6], [15.4, 24.8]], 0.16, 0x785c70);
  far.band('n', [[13.6, 23.8, 24.6], [14.4, 23, 24.9], [16.4, 23, 24.9], [17.2, 23.8, 24.6]], 0x785c70);
  // South over the gate: masts of whoever lies outside, and a yard with its sail made up.
  far.band('s', [[13, 22, 24.6], [17, 22, 25.4], [22, 22, 25.8], [27, 22, 27.6], [31.4, 22, 28.4]], 0xc0784c);
  for (const [x, h] of [[-19, 31], [-6, 34], [18.4, 33], [27.4, 31]]) {
    far.line('s', [[x, 22.4], [x, h]], 0.62, 0xc08460);
    far.line('s', [[x - 4.6, h - 4], [x + 4.6, h - 4.6]], 0.42, 0xc08460);
    for (const s of [-1, 1]) far.line('s', [[x, h - 0.5], [x + s * 5, 22.4]], 0.13, 0xc08460);
  }
  far.band('s', Array.from({ length: 9 }, (_, i): [number, number, number] => [-10.4 + i * 1.1, 28.9 - Math.sin((i / 8) * Math.PI) * 0.8, 29.9 - (i / 8) * 0.3]), 0xd09468);
  // And in the gate itself, out where the day is: who lies at anchor there. One goes up past all of it in the lift.
  const road = silhouettes(m, r, AIR, -0.5),
    moored = (x: number, w: number, deck: number, tint: number, masts: [number, number, number][]) => {
      road.band('s', Array.from({ length: 13 }, (_, i): [number, number, number] => {
        const t = i / 6 - 1;
        return [x + t * w, 7, deck + t * t * 1.5];
      }), tint);
      for (const [q, top, yard] of masts) {
        road.line('s', [[x + q, 7], [x + q, top]], 0.5, tint);
        road.line('s', [[x + q - yard, top - 3.4], [x + q + yard, top - 3]], 0.32, tint);
        // Its sail, let down to dry.
        road.band('s', Array.from({ length: 9 }, (_, i): [number, number, number] => {
          const t = i / 4 - 1;
          return [x + q + t * yard * 0.9, top - 7.4 + (1 - t * t) * 1.1, top - 3.3 + t * 0.2];
        }), blend(tint, 0xf4d0a4, 0.4));
        for (const s of [-1, 1]) road.line('s', [[x + q, top - 0.4], [x + q + s * (yard + 1.6), deck + 0.6]], 0.1, tint);
      }
    };
  road.band('s', [[-21, 7, 9.4], [-12, 7, 10.2], [-4, 7, 9.6], [6, 7, 11], [15, 7, 10], [27, 7, 11.6]], 0xe0b088);
  moored(-13.4, 7, 9.4, 0xc89070, [[-3, 18.4, 3], [3, 20.6, 3.4]]);
  moored(4, 6, 8.8, 0xd4a07c, [[0, 19.2, 3.2]]);
  moored(18.6, 7.6, 10, 0xbe8468, [[-3.4, 20.8, 3.6], [3.8, 18.8, 3]]);
  // East: the town at the top of the road, with people in.
  for (const [x, w, y, tint] of [[-8, 5, 21, 0xb08480], [7.4, 5.6, 24, 0xa67a7c], [-0.4, 4.6, 18.4, 0x94707a]] as const) {
    far.band('e', [[x - w, 6.6, y], [x + w, 6.6, y]], tint);
    far.band('e', [[x - w - 0.7, y, y + 0.3], [x, y, y + w * 0.95], [x + w + 0.7, y, y + 0.3]], blend(tint, 0x5a4460, 0.25));
    far.band('e', [[x + w * 0.4, y, y + w * 1.1], [x + w * 0.4 + 1.1, y, y + w * 1.1]], blend(tint, 0x5a4460, 0.25));
    for (const [a, b] of [[-0.5, 3.6], [0.4, 3.6], [-0.5, 7.4]]) if (y - b > 14) far.band('e', [[x + w * a - 0.45, y - b, y - b + 1.5], [x + w * a + 0.45, y - b, y - b + 1.5]], 0xffe0a0);
  }

  /* The shed. */
  // Boards as high as anybody ever had to lean on, and some that are left above.
  const strakes = (side: 'n' | 's' | 'e' | 'w', to: number) =>
    onWall(r, m, side, (long, doors) => {
      for (let y = 0; y < to - 0.1; y += 1.15) {
        let a = -long;
        for (const d of [...doors.filter((d) => d.y < y + 1.15 && d.y + d.h > y).sort((p, q) => p.x - q.x), { x: 1e3, w: 0 }]) {
          const b = Math.min(long, d.x - d.w / 2);
          if (b - a > 0.1) m.quad([a, y, 0.16], [b, y, 0.16], [b, Math.min(to, y + 1.15), 0.05], [a, Math.min(to, y + 1.15), 0.05], { ...tar, solid: false, tint: c.shade(0x7c5e62, 0.9 + rnd() * 0.18), foot: y ? 0 : 0.3 });
          a = d.x + d.w / 2;
        }
      }
      m.box(0, to - 0.1, 0.2, long * 2, 0.34, 0.4, { ...tar, tint: 0x7a5c5c, solid: false }, 'ewn');
    });
  strakes('n', 6.9);
  strakes('s', 6.9);
  strakes('e', 9.2);
  strakes('w', 9.2);
  onWall(r, m, 's', (long) => {
    // Under the eaves over the gate, and round the door up there.
    m.box(0, 21.4, 0.16, long * 2, 1.1, 0.3, { ...tar, tint: 0x7a5c5c, solid: false }, 'ewn');
  });
  const town = 13.2,
    /** How far in the ribs are at a height, from the middle of the shed; under the town they stay upright. */
    lean = (y: number, x: number) => (x > town - 1 ? 10.95 : y < 27 ? 10.95 : 10.95 * Math.sqrt(Math.max(0, 1 - ((y - 27) / 8.3) ** 2.6)));
  for (const rib of RIBS)
    for (const s of [-1, 1]) {
      const x = stands(rib, s);
      const heights = x > town - 1 ? [0, 12, 24, 33.6] : [0, 12, 24, 28, 30, 31.6, 32.8, 33.8, 34.5],
        pts = [...heights.map((y): P => [x, y, s * lean(y, x)]), ...(x > town - 1 ? [] : ([[x, 34.86, s * 2.4], [x, s > 0 ? 34.98 : 34.92, 0]] as P[]))];
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]],
          l = c.dist(a, b);
        // Each a little into the next, so that the bend has no notches.
        c.beam(m, a, c.mixP(a, b, 1 + (i > 2 && x < town - 1 ? 0.22 / l : 0)), 0.66 + (i % 2) * 0.14 + (s > 0 ? 0.07 : 0), 0.76 + (i % 2) * 0.14, { ...tar, solid: i < 3 ? 'wood' : false, cell: 3, foot: i === 1 ? 0.4 : 0 }, i > 1 ? '' : 'n');
      }
      if (x > town - 1) c.beam(m, [x, 30.8, s * 10.8], [x, 33.4, s * 8.4], 0.5, 0.6, prop);
    }
  // Over the start of the run, two more that only come down as far as the eaves.
  for (const x of [-28.4, -19.4])
    for (const s of [-1, 1]) {
      const pts = [...[27, 29.4, 31.6, 33, 34, 34.5].map((y): P => [x, y, s * lean(y, x)]), [x, 34.86, s * 2.4] as P, [x, s > 0 ? 34.98 : 34.92, 0] as P];
      for (let i = 1; i < pts.length; i++) c.beam(m, pts[i - 1], c.mixP(pts[i - 1], pts[i], 1.06), 0.5, 0.6 + (i % 2) * 0.1, { ...tar, tint: 0x7a5c5c, solid: false, cell: 3 }, i > 1 ? '' : 'n');
    }
  // Along them, inside: three stringers a side. What is left of the planking is up in the turn, and the light comes in where it isn't.
  for (const s of [-1, 1]) {
    for (const y of s < 0 ? [12.6, 18.4, 24.4] : [24.4]) m.box(0, y, s * 11.2, 62.6, 0.7, 0.36, { ...tar, solid: false }, 'ew');
    for (const [y, h] of [[29, 1.1], [30.7, 1], [32.2, 0.9], [33.3, 0.8], [34.2, 0.9]])
      for (let i = 0; i < 5; i++) {
        if (rnd() < 0.42 && i > 1) continue;
        const [a, b] = [stands(RIBS[i], s), stands(RIBS[i + 1], s)],
          [p, q] = [lean(y, 0) + 0.3, lean(y + h, 0) + 0.3];
        const e = [Math.min(b - 0.02, town), a + 0.02];
        m.quad([e[s > 0 ? 0 : 1], y, s * p], [e[s > 0 ? 1 : 0], y, s * p], [e[s > 0 ? 1 : 0], y + h, s * q], [e[s > 0 ? 0 : 1], y + h, s * q], { ...tar, solid: false, double: true, tint: c.shade(0x6c5058, 0.9 + rnd() * 0.2) });
      }
  }
  // Its keel is the ridge. It stops short of where the lift comes up.
  m.box((town - 24.5) / 2, 34.45, 0, town + 24.5, 0.95, 1.3, { ...tar, cell: 3, solid: false }, 't');
  // Over the east end the town begins: its floor, lying on its own joists (world/frame.ts puts those in).
  m.box(22.4, 34.01, 0, 18, 0.3, 22.8, { ...tar, tint: 0x6c5058 }, 'ensw');
  m.box(town, 33.6, 0, 0.5, 1.8, 22.8, tar, 'ns');

  /* What was built here last, and never went out. */
  const skin = ship(m, SHIP.x, 7, SHIP.long, 5);
  stocks(m, (x, a) => skin((x - SHIP.x) / SHIP.long + 0.5, a));

  banks(m);
  apron(m);

  /* On the floor: what they were at when somebody measured the door. */
  for (const [x, z, yaw] of [[12.4, -7.9, 0.08], [10.4, 8.3, -0.12]] as const)
    m.hand(x, 0, z, yaw, () => {
      m.box(0, 1.3, 0, 7, 0.24, 1, { ...sawn, cell: 2 });
      for (const s of [-1, 1]) for (const t of [-1, 1]) c.beam(m, [s * 2.6, 1.32, t * 0.2], [s * 2.8, 0, t * 0.75], 0.2, 0.2, prop);
    });
  // Three ribs for the next one, bent and left to dry against the wall.
  for (const [x, t] of [[19.4, 0], [20.7, 0.06], [22, -0.05]])
    for (let i = 0; i < 7; i++) {
      const at = (q: number): P => [x + t * q * 6 + 2.6 * Math.sin((q / 7) * Math.PI), 0.1 + q * 1.16, -8.2 - (q / 7) * 2.95];
      c.beam(m, at(i), at(i + 1.08), 0.42, 0.42, c.deco({ ...spar, tint: 0xd8a484 }));
    }
  c.stain(m, -2, 0.02, 7.6, 3.6, 0x8a3a30, 0.4);
  c.clutter(m, 0.4, 0, 7.4, 0.3, ['bucket'], { tint: 0xe0482f, n: 4, wide: 2.4 });
  // Lidded line baskets alongside the loose coils. Their rims and lids carry at the height of the weave.
  for (const [x, z, h, radius] of [[12.5, -9.85, 0.48, 0.53], [13.65, -9.55, 0.63, 0.58], [15, -9.8, 0.45, 0.64]])
    c.turned(m, x, 0, z, [[0, radius * 0.86], [h - 0.12, radius], [h - 0.08, radius + 0.035], [h, radius]], 10, { tex: 'twist', tint: 0xc89c80, solid: 'cloth' }, { caps: 'top' });
  c.clutter(m, 24, 0, 9.2, 3, ['basket', 'reel'], { tint: 0xc89c80, n: 5, wide: 3.4 });
  for (const [x, z, s] of [[-28, 8, 3], [18, 8.4, 2.6], [15.6, 9.4, 1.8], [-28.4, -8.4, 2.4]]) k.coil(m, x, 0, z, s, { tint: HEMP, high: 4 });

  /* The run. Every plank of it on a beam from side to side, and the beam on two ribs. */
  const N = -6.6,
    S = 6.6,
    W = 4.4,
    trestle = (x: number, y: number) => {
      // Leave a lane for the rising cage, and the drop into the second net.
      const lane = x < -10 || x === 0,
        beam: Coat = { ...tar, tint: 0x8a6660 };
      if (lane) {
        m.box(x, y - 1.1, -6.7, 0.7, 0.8, 9.4, beam, 'n');
        if (x !== 0) m.box(x, y - 1.1, 7, 0.7, 0.8, 8.8, beam, 's');
      } else m.box(x, y - 1.1, 0, 0.7, 0.8, 22.8, beam, 'ns');
      // None where it would come down through the floor by the door.
      for (const s of [0, -7.6, -12.4, -15].includes(x) ? [-1] : [-1, 1]) c.beam(m, [x, y - 1, s * 6.6], [x, y - 6, s * 10.9], 0.4, 0.5, prop);
    },
    // `open`: how much of its south side has no kerb, because one comes on to it from there.
    plank = (a: P, b: P, open = 0) => {
      c.ramp(m, a, b, W, 0.62, sawn);
      for (const s of [-1, 1]) c.beam(m, c.mixP([a[0], a[1] + 0.2, a[2] + (s * (W + 0.3)) / 2], [b[0], b[1] + 0.2, b[2] + (s * (W + 0.3)) / 2], s > 0 ? open : 0), [b[0], b[1] + 0.2, b[2] + (s * (W + 0.3)) / 2], 0.3, 0.9, { ...spar, tint: 0xd8a484, cell: 3 });
    },
    // A yard laid across, with its sail made up on it, to get under: one metre.
    low = (x: number, y: number, z: number) => {
      m.box(x, y + 1.02, z, 0.8, 1.5, W + 1.4, { ...tar, tint: 0x8a6660, cell: 1.5 });
      for (const s of [-1, 1]) m.box(x, y - 0.3, z + s * (W / 2 + 0.45), 0.8, 1.4, 0.5, { ...tar, tint: 0x8a6660 });
      const roll: P[] = Array.from({ length: 9 }, (_, i): P => [x, y + 2.86 + Math.sin(i * 1.9) * 0.04, z + (i / 8 - 0.5) * (W + 1.1)]);
      c.tube(m, roll, (t) => 0.42 + Math.sin(t * 25) * 0.05, { tex: 'rag', tint: CREAM, solid: false, cell: 99, glow: 0.3 }, { n: 10 });
      for (const q of [-1.9, -0.7, 0.6, 1.8]) c.tube(m, [[x - 0.45, y + 1.3, z + q], [x - 0.48, y + 2.8, z + q], [x - 0.2, y + 3.3, z + q], [x + 0.2, y + 3.3, z + q], [x + 0.48, y + 2.8, z + q], [x + 0.45, y + 1.3, z + q]], 0.06, c.deco({ tex: 'twist', tint: HEMP }), { n: 4 });
      for (const f of [-1, 1]) m.box(x + f * 0.41, y + 1.04, z, 0.03, 0.34, W, flat(CREAM, 0.3), 'tbns');
    },
    bed = { tint: HEMP };
  planks(m, -29.7, 32, 0, 3.4, 22.7, sawn, { open: 'w', ...bed });
  plank([-28, 32, N], [-14, 30.7, N], 0.307);
  // And the corner between the walk, the run and where the lift stands: straight on from the lift there are boards. The run's kerb goes round it.
  m.box(-25.85, 31.38, -2.76, 4.3, 0.62, 3.32, { ...sawn, foot: 0.4 }, 'w');
  m.box(-24, 31.2, -3, 0.7, 0.18, 2, prop);
  const kerb: Coat = { ...spar, tint: 0xd8a484, cell: 3 };
  c.beam(m, [-23.9, 32.21, -4.38], [-23.9, 32.21, -1.14], 0.3, 0.9, kerb);
  c.beam(m, [-24, 32.19, -1.31], [-24.9, 32.19, -1.31], 0.29, 0.88, kerb);
  // The first lamp on the run sits on the end of the kerb, just where the boards turn.
  m.box(-23.9, 32.59, -4.23, 0.34, 0.11, 0.34, prop);
  k.light(m, r, -23.9, 32.69, -4.23, { kind: 'post', h: 1.44, yaw: -1.2, reach: 8, power: 2.8, size: 1.25 });
  plank([-8.6, 30, N], [8, 28.3, N]);
  low(-1.4, 29.3, N);
  planks(m, 10.4, 28.3, 0, 4.8, 19, sawn, bed);
  plank([8, 28.3, S], [3.6, 27.9, S]);
  plank([-1.6, 27.3, S], [-4.6, 27, S]);
  planks(m, -9.6, 26, 7, 10.2, 8.7, sawn, { open: 's', ...bed });
  planks(m, -18.4, 26, 7, 7.4, 5, sawn, bed);
  c.beam(m, [-4.75, 26.4, S - W / 2], [-4.75, 26.4, S + W / 2], 0.3, 1.2, { ...tar, tint: 0x8a6660 });
  for (const [x, y] of [[-24, 31.5], [-15, 30.7], [-7.6, 29.8], [0, 29], [10, 27.9], [-12.4, 26]]) trestle(x, y);
  // And across the end of the long run, or whoever comes down it on soap goes on to the foot of the lift, twenty-eight metres down.
  c.beam(m, [12.6, 28.7, N - W / 2 - 0.3], [12.6, 28.7, N + W / 2 + 0.3], 0.3, 1.2, { ...tar, tint: 0x8a6660 });
  // Under each gap a net, and a cord to go back up by.
  net(m, -11.3, 26.6, N, 7, 6.4, 1.2, [[-15, 29.8, N - 3], [-7.6, 29, N - 3], [-7.6, 29, N + 3], [-15, 29.8, N + 3]], 0xd0a888);
  net(m, 1, 24, S, 7, 6.4, 1.2, [[-3, 26.64, S - 2], [4, 27.36, S - 2], [4, 27.36, S + 2], [-3, 26.64, S + 2]], 0xd0a888);
  for (const [x, z, y] of [[-13.2, N + 1.6, 26.4], [2.8, S - 1.6, 23.8]]) {
    m.box(x, 34.62, z, 0.48, 0.8, 0.49, prop);
    k.cord(m, [x, 34.8, z], [x, y, z], { r: 0.1, hold: 'pole', knots: 4, tint: HEMP });
  }
  // On the turn: kegs, out of the way of whoever is running.
  for (const [x, z] of [[11.9, -8.4], [11.9, 8.3]]) c.turned(m, x, 28.3, z, [[0, 0.38], [0.32, 0.5], [0.68, 0.5], [1, 0.38]], 12, { ...sawn, tint: 0xd89c7c }, { caps: 'top' });
  k.coil(m, -30.3, 32, -9.4, 1.6, { tint: HEMP, high: 3 });

  /* The way out. A pennant over it like the one next door. */
  onWall(r, m, 's', () => {
    const [x, y] = [-out[0], out[1]],
      wood: Coat = { ...spar, tint: 0xd8a484, solid: false };
    for (const s of [-1, 1]) m.box(x + s * 1.62, y, 0.24, 0.62, 3.2, 0.5, wood, 'nb');
    m.box(x, y + 3.1, 0.28, 4.4, 0.62, 0.62, wood, 'n');
    // Boards about it, or it would be a door in the sky.
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.box(x + s * (2.5 + i * 1.2), y - 1.4, 0.16, 1.16, 6 - i * 0.5 - rnd() * 0.6, 0.18, { ...tar, solid: false, tint: c.shade(0x7c5e62, 0.9 + rnd() * 0.2) }, 'n');
    c.beam(m, [x + 2.2, y + 3.4, 0.2], [x + 2.2, y + 5.4, 1.7], 0.14, 0.14, wood);
    const cloth = (tint: number): Coat => ({ tex: 'rag', tint, glow: 0.4, double: true, solid: false, cell: 99 }),
      at = (t: number, v: number): P => [x + 2.2 + t * 3.4, y + 5.3 - v * (1.5 - t * 0.5) - t * 0.9 - t * t * 0.5, 1.62 - v * 0.8 + Math.sin(t * 6) * 0.14];
    for (let i = 0; i < 8; i++) for (const [v0, v1] of [[0, 0.5], [0.5, 1]]) m.quad(at(i / 8, v1), at((i + 1) / 8, v1), at((i + 1) / 8, v0), at(i / 8, v0), cloth(i === 3 ? CREAM : SIGNAL));
  });

  /* The lift: its cable, in one straight line past both its stops, 2.7 m above its floor and beside it. */
  sheave(m, CABLE);
  bitts(m, 30.4, CABLE);
  k.cord(m, [30.4, 0.4, CABLE], [-27.1, 35, CABLE], { r: 0.135, tint: HEMP });
  r.mark('cage', 26, 0.35, 0.6);
  r.mark('cage', -26.6, 32, 0.6);
  r.mark('lintwall', -4.7, 27, S, -Math.PI / 2);
  r.mark('lintwall', -14.8, 26, 7, -Math.PI / 2);
  r.mark('notion', -20, 26, 7);
  // On the second plank, before the yard one has to get under: from here it is fifteen metres downhill, and one is about to sit down anyway.
  r.mark('soap', -6.4, 29.78, N);
  for (const p of [[29, 0, -6.7], [26, 0, -2.6]] as P[]) r.mark('farthing', ...p);

  /* Lamps, climbing with it, one to a rib. */
  k.light(m, r, 29, 0, -9.6, { kind: 'post', power: 3, reach: 13 });
  for (const [x, y] of [[25, 4.6], [18, 8.6], [10, 13], [0, 18.6], [-15, 26.4]]) k.light(m, r, x, y, -10.5, { kind: 'wall', yaw: 0, power: 3, reach: 13, size: 1.3 });
  k.light(m, r, out[0] - 2.4, out[1], out[2] - 1.4, { kind: 'post', power: 3, reach: 11 });
  /* The day: through the gate on to the ship; along the run from the west; and slate from nowhere. */
  for (const [x, y, z] of [[-46, 44, 70], [-43, 46, 72]]) m.lamp(x, y, z, 0xffc078, 190, 20);
  m.lamp(-22, 33.6, 2, 0xffb468, 36, 3.6);
  m.lamp(3, 32.6, 9.6, 0xffb468, 28, 4);
  m.lamp(-16, 33.4, -1, 0xffc088, 24, 3);
  m.lamp(12, 3, 5, 0xffa468, 30, 2);
  m.lamp(4, 20, -9, 0x9890c0, 44, 1.5);
}
