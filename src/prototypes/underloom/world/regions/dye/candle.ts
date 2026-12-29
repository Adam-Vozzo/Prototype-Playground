/**
 * The Wax Room: the inside of a candle. The walls have run, and set, and run again, and where they are thin one sees that something is alight behind
 * them; in the middle is a well of day. They are the only walls in the works that give light instead of taking it. One burns the ways open and climbs
 * round the inside, as the flame would have.
 *
 * 36 x 24 x 36. In at 8 and at the floor, both from the east; up and round against the clock to the round door at 14 in the west.
 */
import type { Shape } from '../../types';
import { c, chance, deco, eye, mix, portal, shelf, steamMain, tap, tau, tube, turned, type Coat, type P } from './cellar';
import { hollow, limb, lumps, skin, smooth, type Dab } from './skin';
import { blend } from './steam';

const HONEY = 0xff8e22;
/** Wax by candle-light: rose at the foot, cream where the flame would be. `up` 0..1 is how high, `out` 0..1 whether it is a crest or a crease. */
const tallow = (up: number, out: number) => blend(up < 0.5 ? blend(0xa85038, 0xdc8450, up * 2) : blend(0xdc8450, 0xf4c088, up * 2 - 1), up < 0.5 ? blend(0xf0a070, 0xffd49c, up * 2) : blend(0xffd49c, 0xfff4d4, up * 2 - 1), out);
/** Where a flame stands behind the wall: x, y, z, how far it shows. */
const FLAMES: [number, number, number, number][] = [
  [-18, 5, 9, 6.5], [-18, 10, -11, 6], [-6, 7, -18, 7], [8, 4.4, -18, 5], [18, 15, 9, 6], [18, 5, -13, 5.5], [2, 9, 18, 8], [-12, 15, 18, 6], [-18, 17.5, 3, 6],
];
/** The well: where the day comes down, and what the wax has run away from. */
const [WX, WZ, WR] = [-1, 0, 4.6];

const lit = (x: number, y: number, z: number) => FLAMES.reduce((k, [a, b, e, R]) => Math.max(k, Math.exp(-(((x - a) ** 2 + ((y - b) * 0.8) ** 2 + (z - e) ** 2) / (R * R * 0.42)))), 0);
/** How high the hem of the last run is at this side of the room, and how the folds go: 0 in a crease, 1 on a crest. */
const hem = (x: number, z: number) => {
    const a = Math.atan2(x, z);
    return 7.6 + 2.6 * Math.sin(a * 9 + 1) + 1.8 * Math.sin(a * 17);
  },
  fold = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, z);
    return 0.5 + 0.3 * Math.sin(a * 21 + 1.2 * Math.sin(a * 4) + 0.12 * y) + 0.2 * Math.sin(a * 11 + 2 - 0.1 * y);
  };
const wall: Dab = ([x, y, z], n) => {
  const h = hem(x, z),
    k = lit(x, y, z) * (y > h ? 0.75 : 1),
    day = Math.exp(-Math.max(0, Math.hypot(x - WX, z - WZ) - WR) / 6) * smooth(14, 21, y),
    // Dark just under a hem, bright on it.
    edge = y > h - 0.2 && y < h + 1.4 ? 0.35 : y > h - 2 && y <= h - 0.2 ? -0.3 : 0;
  return [blend(blend(tallow(Math.min(1, y / 21), Math.max(0, fold(x, y, z) + edge - 0.25 * Math.max(0, -n[1]))), HONEY, k * 0.9), 0xfffdf2, day), 0.85];
};
/** What stands free of the wall: day on the side that has it, honey on the other. */
const free: Dab = ([x, y, z], n) => {
  const l = Math.hypot(x - WX, z - WZ) || 1,
    to = 0.5 - 0.5 * ((n[0] * (x - WX) + n[2] * (z - WZ)) / l);
  return [blend(tallow(Math.min(1, 0.12 + y / 24), to), HONEY, lit(x * 1.25, y, z * 1.25) * 0.5 * (1 - to)), 0.85];
};

export const waxworks: Shape = (m, r) => {
  const q = chance(m, 3, 1, 3, 1),
    wax: Coat = { tex: 'planished', solid: 'stone', cell: 99 },
    flow: Coat = { tex: 'runwax', solid: 'stone', cell: 99 };
  r.floor({ tex: 'roving', tint: 0xf0b48c, solid: 'stone', cell: 3, glow: 0.5 });
  // It is nothing but what has dripped: pool over pool, each with a pale edge, and light in the middle.
  skin(m, Array.from({ length: 24 }, (_, j) => Array.from({ length: 24 }, (_, i): P => [-17.4 + (i * 34.8) / 23, 0.012, 17.4 - (j * 34.8) / 23])), { tex: 'plain', solid: false, cell: 99 }, ([x, , z]) => {
    const l = Math.hypot(x - WX, z - WZ),
      a = 0.5 + 0.5 * lumps(x, 0, z, 9),
      rim = Math.max(0, 1 - Math.abs(((a * 3.5) % 1) - 0.5) * 3.4);
    return [blend(blend(blend(0xb46044, 0xf0ac78, a), 0xffe4b8, rim * 0.6), 0xfffae6, Math.exp(-((l / 5.5) ** 4)) * 0.8 + Math.exp(-l / 8) * 0.25), 0.85];
  });
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, { tex: 'plaster', tint: 0xd8b494, cell: 14, glow: 0.4 }, { reveal: { tex: 'plaster', tint: 0xe0c0a0, glow: 0.4 } });
  r.ceiling({ tex: 'plaster', tint: 0xf0dcc0, cell: 14, glow: 0.4 });

  /* What has run down it: thick folds that hang free in places, and at the top it closes in to the well. */
  const crown = (x: number, z: number) => mix(19.4, 22.8, smooth(16, 4, Math.hypot(x - WX, z - WZ))) + 0.5 * lumps(x, 3, z, 6);
  hollow(m, r, flow, wall, {
    round: [5, 1.4, 2.4, 5],
    each: 1.18,
    ys: [0, 0.8, 2.4, 4.2, 5.6, 7, 8.4, 9.8, 11.4, 13.6, 16.6],
    off: (x, y, z) => fold(x, y, z) * 0.55 + 0.62 * smooth(-0.5, 0.5, y - hem(x, z)) + 0.4 * Math.max(0, 1 - y / 1.6) ** 2 * (x > 14 ? 0.3 : 1),
    crown,
    rings: 6,
    bend: 0.45,
    open: (x, z) => Math.hypot(x - WX, z - WZ) < WR - 0.5,
  });
  // Melted stumps have left pools nested in one another. Follow
  // their scalloped edges from the cold bed to the dipping pan.
  for (const [x, z, R] of [[-9.6, -9.4, 3.6], [-10.6, 10.4, 4.2], [7.4, -7.6, 3.5], [8.6, 1.2, 2.8], [-1, 8, 4.9]]) {
    const rim = (t: number, h: number) => Array.from({ length: 48 }, (_, i): P => {
      const a = tau * i / 48, r = t * (R + 0.3 * Math.cos(a * 4 + x) + 0.15 * Math.sin(a * 7 + z));
      return [x + r * Math.sin(a), h, z + r * Math.cos(a)];
    });
    skin(m, [rim(1, 0.02), rim(0.976, 0.084), rim(0.85, 0.054), rim(0.77, 0.086), rim(0.74, 0.11), rim(0.25, 0.12)],
      { tex: 'planished', solid: 'stone' }, ([, h]) => [blend(0xb46839, 0xffdc9e, smooth(0.04, 0.1, h)), 0.64], { closed: true });
  }
  // Its lip, all drips, and the day over it.
  turned(m, WX, 21.4, WZ, [[0, WR + 0.5], [2, WR + 0.1]], 24, { ...flow, tint: 0xfffaec, glow: 0.95 }, { inner: true, caps: false });
  eye(m, r, [WX - 4.4, WX + 4.4, WZ - 4.4, WZ + 4.4], { down: 21, power: 2, bars: false, color: 0xfff4e0 });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * tau + q() * 0.12,
      R = WR + 0.3 + q() * 0.7,
      long = 1.2 + q() ** 2 * 5.4,
      [x, z] = [WX + Math.sin(a) * R, WZ + Math.cos(a) * R],
      k = 0.24 + q() * 0.26;
    limb(m, [[x, 22.9, z], [x, 21.8 - long * 0.4, z], [x + 0.05, 21.8 - long, z]], (t) => (t > 0.96 ? 0.02 : k * (1.15 - 0.75 * t)), { ...flow, solid: false }, free, { n: 5, fine: 2 });
  }

  /* Columns: from the floor and from the roof, and where they met they have gone on running. */
  const column = (x: number, z: number, R: number, o: { to?: number; from?: number; lean?: [number, number]; twin?: boolean } = {}) => {
    const [y0, y1] = [o.from ?? -0.05, o.to ?? 22.4],
      [a, b] = o.lean ?? [0, 0],
      at = (t: number): P => [x + a * Math.sin(t * 2.6), mix(y0, y1, t), z + b * Math.sin(t * 2.6)];
    limb(m, [0, 0.04, 0.12, 0.3, 0.5, 0.7, 0.86, 1].map(at), (t, k) => {
      const flare = 0.62 + 0.95 * Math.exp(-t * 11) + (o.to ? -0.35 * t : 1.3 * Math.exp((t - 1) * 8));
      return R * flare * (1 + 0.14 * Math.sin(k * 5 + t * 3) + 0.07 * Math.sin(k * 9 - t * 5));
    }, wax, free, { n: 15, fine: 1, caps: o.to ? 'b' : '' });
  };
  // A thick buttress where the low west fold meets the floor.
  turned(m, -15.4, 0, 9.6, [[0, 2.12], [0.18, 2.16], [0.94, 1.83], [1.36, 1.48], [1.6, 0.95], [1.7, 0.24]], 24,
    { ...flow, tint: 0xd68753, glow: 0.54 }, { caps: 'top' });
  column(-9.6, -9.4, 1.5, { lean: [0.9, 0.5] });
  column(-10.6, 10.4, 1.7, { lean: [-0.6, 0.8] });
  column(7.4, -7.6, 1.15, { lean: [-0.7, 0.4] });
  column(4, 13.6, 1.25, { lean: [0.6, -0.5] });
  column(8.6, 1.2, 0.8, { lean: [0.4, 0.9] });
  // Stubs that were on their way up, and the ends that were on their way down to them.
  for (const [x, z, R, h, d] of [[-12.6, -1.6, 0.8, 1.9, 12], [6.6, -13, 0.7, 2.6, 13], [12.2, 3.4, 0.55, 1.4, 14.4], [-6.4, 13.6, 0.7, 1.7, 11.4], [-4.8, -12.2, 0.9, 1.2, 16]] as const) {
    column(x, z, R, { to: h });
    const cooled = { ...flow, tint: 0xffc78e, glow: 0.58, solid: false as const };
    turned(m, x, h - R * 0.34, z, [[0, R * 0.37], [R * 0.3, R * 0.41], [R * 0.48, R * 0.31], [R * 0.59, R * 0.07]], 10, cooled, { caps: 'top' });
    for (const k of [-1, 1]) turned(m, x + 0.82 * k * R, 0, z + R * 0.52, [[0, R], [0.07, R * 0.84], [0.13, R * 0.5]], 9, cooled, { caps: 'top' });
    limb(m, [[x, crown(x, z) + 0.6, z], [x + 0.1, mix(crown(x, z), d, 0.5), z], [x, d, z]], (t) => (t > 0.97 ? 0.03 : R * (1.1 - 0.8 * t)), { ...wax, solid: false }, free, { n: 8, fine: 3 });
  }

  /* The pan the main keeps warm: it has boiled over more than once. */
  const pan: P = [-1, 0, 8];
  // The main stops a hand above the lip. A reducer takes it down into
  // the side of the pan, below the wax, with a bolted union at the joint.
  const feed = { tex: 'roving', tint: 0xb96a42, glow: 0.42 };
  tube(m, [[4.18, 3, 8], [3.85, 3, 8], [3.5, 2.8, 8], [3.15, 2.26, 8], [2.58, 2.15, 8]], (t) => 0.92 - 0.52 * t, deco(feed), { n: 12, caps: false });
  // A bolted sleeve where the main disappears into the wax stair.
  for (const x of [13.76, 14]) m.bar([x, 3, 8], [x + 0.21, 3, 8], 1.21, deco({ tex: 'iron', tint: 0x764e38, glow: 0.37 }), 16);
  for (let j = 0; j < 10; j++) {
    const y = 3 + 1.06 * Math.sin(j * tau / 10), z = 8 + 1.06 * Math.cos(j * tau / 10);
    m.bar([13.65, y, z], [14.1, y, z], 0.085, deco({ ...feed, tint: 0xffcb85 }), 6);
  }
  for (const x of [4.04, 4.26]) m.bar([x, 3, 8], [x + 0.18, 3, 8], 1.08, deco({ ...feed, tint: 0x8e4d34 }), 12);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8, y = 3 + Math.sin(a), z = 8 + Math.cos(a);
    m.bar([3.97, y, z], [4.51, y, z], 0.065, deco({ ...feed, tint: 0xe6b578 }), 5);
  }
  turned(m, pan[0], 0, pan[2], [[0, 3], [0.3, 3.1], [0.5, 2.7], [1.4, 3.7], [2.6, 4.1], [3.1, 4.25], [3.2, 4.1]], 22, { tex: 'roving', tint: 0xc87c50, solid: 'metal', cell: 99, glow: 0.4 }, { caps: false });
  turned(m, pan[0], 2.7, pan[2], [[0, 4.05], [0.02, 0.05]], 22, { tex: 'plain', tint: 0xffdc9c, glow: 0.95, solid: 'stone', cell: 99 }, { caps: false });
  for (const [a, w, h] of [[0.4, 0.5, 2.7], [1.5, 0.8, 2.9], [2.6, 0.45, 1.6], [3.9, 0.7, 2.9], [4.6, 0.4, 1.9], [5.6, 0.6, 2.4]] as const) {
    const at = (o: number, y: number): P => [pan[0] + Math.sin(a) * o, y, pan[2] + Math.cos(a) * o];
    limb(m, [at(3.8, 3.16), at(4.35, 3.1), at(4.25, 2.4), at(3.7, Math.max(3.2 - h, 1.2)), ...(h > 2.6 ? [at(3.4, 0.5), at(3.9, 0)] : [])], (t) => w * (0.55 + 0.35 * Math.sin(t * 3.1)), { ...flow, solid: false }, free, { n: 6, fine: 2 });
  }
  r.halo(pan[0], 3.2, pan[2], 0xffc878, 4, 0.18, 0.05);

  // The last dip is still on the crown over the pan. Pairs of
  // candles hang from a common wick, some scarcely thicker than it.
  const bronze = deco({ tex: 'iron', tint: 0x9d582b, glow: 0.5 });
  const crownAt = (a: number, y: number, rad = 3.5): P => [-1 + Math.sin(a) * rad, y, 8 + Math.cos(a) * rad];
  for (let i = 0; i < 36; i++) {
    const a = i * tau / 36, b = (i + 1) * tau / 36;
    m.bar(crownAt(a, 11.6), crownAt(b, 11.6), 0.144, bronze, 8);
    if (i % 9 === 0) {
      const [x, , z] = crownAt(a, 11.6);
      m.bar([x, 11.6, z], [x, crown(x, z) + 0.14, z], 0.059, bronze, 7);
    }
    if (i % 2 || i === 8 || i === 10) continue;
    const start = 10.6 - Math.cos(7 * a) * 0.36;
    for (const sign of [-1, 1]) {
      const p = crownAt(a + sign * 0.052, start);
      const height = 2.2 + Math.sin(3 * a + sign) * 1.22 + 2.8 * Math.cos(a) ** 2;
      m.bar(crownAt(a, 11.67), p, 0.034, bronze, 6);
      turned(m, p[0], start - height, p[2], [[0, 0.07], [0.16, 0.17], [height * 0.88, 0.14], [height, 0.05]], 10,
        { ...flow, tint: i % 3 ? 0xffca77 : 0xffe7b6, glow: 0.85, solid: false });
    }
  }
  m.lamp(-1, 5, 8, 0xff8816, 15, 6.4);
  r.halo(-1, 3.6, 8, 0xff9825, 8, 0.58, 0.06);
  // Candles, where people have stood them: on the steps, by the bed, along the pan. Nobody has ever run out.
  const candle = (x: number, y: number, z: number, h: number, on: boolean) => {
    turned(m, x, y - 0.01, z, [[0, 0.2], [0.05, 0.13], [0.1, 0.075], [h, 0.07]], 7, deco({ tex: 'runwax', tint: on ? 0xffb04e : 0xb27554, glow: 0.68 }));
    if (!on) return;
    turned(m, x, y + h, z, [[0.02, 0.012], [0.09, 0.045], [0.24, 0.006]], 6, deco({ tint: 0xffd070, glow: 1 }), { caps: false });
    r.halo(x, y + h + 0.12, z, 0xffb858, 1.72, 0.88, 0.25);
  };

  /* The way up: laid in stone once, and dripped on ever since. A step is dark at its foot and pale along its edge, so that one can count them. */
  const EDGE = 0xfff0cc,
    CREASE = 0xb4623c,
    tread: Coat = { ...wax, tint: 0xc48955 },
    /** Over the ground from a to e: right is +x, on is -z. */
    along = (a: P, e: P, build: (run: number, rise: number) => void) => m.at(a[0], a[1], a[2], Math.atan2(a[0] - e[0], a[2] - e[2]), () => build(Math.hypot(e[0] - a[0], e[2] - a[2]), e[1] - a[1])),
    level = (a: P, e: P) => {
      shelf(m, a, e, 3.2, { coat: { ...flow, tint: 0xd88c64, glow: 0.55 }, top: { ...wax, tint: 0xc37645, glow: 0.62 } });
      along(a, e, (run) => {
        const n = Math.max(2, Math.round(run / 1.4)),
          at = (i: number, k: number): P => [-1.6 + k * 0.8, 0.008, (-run * i) / n],
          // Trodden pale down the middle, and pools of what fell since.
          c = ([x, , z]: P) => blend(0xc87c50, EDGE, Math.max(0, Math.min(1, 0.72 - Math.abs(x) * 0.3 + 0.42 * lumps(a[0] + x * 2, 0, a[2] + z * 2, 3))));
        for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
          const q: [P, P, P, P] = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)];
          m.quad(...q, { ...tread, solid: false }, undefined, { tint: q.map(c) as [number, number, number, number], glow: [0.57, 0.57, 0.57, 0.57] });
        }
      });
    },
    steps = (a: P, e: P, foot = false) =>
      along(a, e, (run, rise) => {
        const n = Math.ceil(rise / 0.34),
          h = (rise - 0.012) / n,
          d = run / n,
          W = 1.6,
          glow: [number, number, number, number] = [0.72, 0.72, 0.85, 0.85];
        for (let i = 0; i < n; i++) {
          const [y, z] = [i * h, -i * d];
          m.quad([-W, y, z], [W, y, z], [W, y + h, z], [-W, y + h, z], tread, undefined, { tint: [CREASE, CREASE, 0xe09a68, 0xe09a68], glow });
          m.quad([-W, y + h, z], [W, y + h, z], [W, y + h, z - d], [-W, y + h, z - d], tread, undefined, { tint: [EDGE, EDGE, 0xdc9466, 0xdc9466], glow: [0.85, 0.85, 0.72, 0.72] });
        }
        const low = (y: number) => (foot ? -a[1] : Math.max(y - 0.7, -a[1])),
          side: Coat = { ...tread, foot: 0 };
        for (const s of [-W, W]) for (let i = 0; i < n; i += 4) {
          const [t0, t1] = [i / n, Math.min(1, (i + 4) / n)],
            q: [P, P, P, P] = [[s, low(t0 * rise), -run * t0], [s, low(t1 * rise), -run * t1], [s, t1 * rise - 0.02, -run * t1], [s, t0 * rise + 0.02, -run * t0]];
          m.quad(...((s > 0 ? q : [q[1], q[0], q[3], q[2]]) as [P, P, P, P]), side, undefined, { tint: [0xa85038, 0xa85038, 0xf0b888, 0xf0b888], glow });
        }
        if (foot) m.quad([W, -a[1], -run], [-W, -a[1], -run], [-W, rise - 0.02, -run], [W, rise - 0.02, -run], { ...side, tint: 0xb86a48, glow: 0.6 });
        else m.quad([W, low(0), 0], [-W, low(0), 0], [-W, rise - 0.7, -run], [W, rise - 0.7, -run], { ...side, tint: 0xb86a48, glow: 0.6 });
      });
  level([15.8, 8, 3.4], [15.8, 8, -2.6]);
  steps([15.8, 0, 15.6], [15.8, 8, 3.4], true);
  steps([15.8, 8, -2.6], [15.8, 11, -8.6]);
  level([15.8, 11, -8.6], [15.8, 11, -17.4]);
  level([14.2, 11, -15.8], [6, 11, -15.8]);
  steps([6, 11, -15.8], [0, 14, -15.8]);
  level([0, 14, -15.8], [-17.4, 14, -15.8]);
  level([-15.8, 14, -14.2], [-15.8, 14, -1.4]);
  // A taper set down on each landing has melted into a puddle.
  // Three curls cool on the boards below the wick.
  for (const [x, y, z, side] of [[14.46, 8, -0.62, 1], [-14.46, 14, -3.74, -1]]) {
    const at = (a: number, w: number, h: number): P => [x + side * Math.cos(a) * w, y + h, z + (0.7 + 0.22 * Math.sin(3 * a)) * Math.sin(a) * w];
    for (const rad of [1.46, 1.03, 0.63]) {
      const band = (k: number, h: number) => Array.from({ length: 25 }, (_, i) => at((i / 24 - 0.5) * 3.18, rad * k, h));
      skin(m, [band(1, 0.018), band(0.96, 0.084), band(0.8, 0.036), band(0.67, 0.022)],
        { tex: 'planished', solid: false }, ([, height]) => [blend(0xb67537, 0xffde8b, smooth(y, y + 0.08, height)), 0.76], { flip: side > 0 });
    }
    candle(x, y, z, 0.47, true);
    candle(x + side * 0.2, y, z - 0.27, 0.26, false);
    m.lamp(x, y + 0.72, z, 0xffa13b, 4.6, 2.8);
  }
  // What has run off its edge has set under it, thick, down and back to the wall: that is what holds it up by now.
  const edge: [P, P][] = [[[14.2, 8, 3.6], [14.2, 8, -2.6]], [[14.2, 8, -2.6], [14.2, 11, -8.6]], [[14.2, 11, -8.6], [14.2, 11, -14.2]], [[14.2, 11, -14.2], [6, 11, -14.2]], [[6, 11, -14.2], [0, 14, -14.2]], [[0, 14, -14.2], [-14.2, 14, -14.2]], [[-14.2, 14, -14.2], [-14.2, 14, -1.4]]];
  for (const [a, b] of edge) {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.round(long / 0.9),
      dz = Math.abs(b[2] - a[2]) > 1,
      s = dz ? (a[0] > 0 ? 1 : -1) : -1,
      rows: P[][] = [[], [], [], [], []];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        [x, y, z] = [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
        k = 0.5 + 0.5 * Math.sin((dz ? z : x) * 2.6 + y),
        low = 2.6 + 1.6 * k + 0.8 * Math.sin((dz ? z : x) * 0.9);
      // Back from the edge, and down.
      for (const [j, [back, down]] of ([[3.1, low], [2.1, low * 0.8], [0.7, 1.5 + 0.5 * k], [-0.16 * k, 0.8 + 0.2 * k], [-0.1, -0.03]] as const).entries()) rows[j].push(dz ? [x + s * back, y - down, z] : [x, y - down, z + s * back]);
    }
    skin(m, rows, { ...flow, double: true }, free);
  }
  // Candles for a railing all the way up, and wick between them. The first steps have none: one hops on there.
  const way: P[] = [[14.35, 1.1, 13.9], [14.35, 8, 3.4], [14.35, 8, -2.6], [14.35, 11, -8.6], [14.35, 11, -14.35], [6, 11, -14.35], [0, 14, -14.35], [-14.35, 14, -14.35], [-14.35, 14, -1.6], [-17.2, 14, -1.6]];
  let stood = 0,
    last: P | null = null;
  for (let k = 1; k < way.length; k++) {
    const [a, b] = [way[k - 1], way[k]],
      n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5);
    for (let i = k > 1 ? 1 : 0; i <= n; i++) {
      const [x, y, z]: P = [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), mix(a[2], b[2], i / n)];
      candle(x, y, z, 0.72 + 0.22 * q(), stood++ % 3 === 1);
      if (last) {
        const [u, v, w] = last;
        for (const h of [0.34, 0.6]) {
          const low: P = [(x + u) / 2, (y + v) / 2 + h - 0.09, (z + w) / 2];
          m.bar([u, v + h, w], low, 0.022, deco({ tex: 'twist', tint: 0x602515, glow: 0.34 }), 4);
          m.bar(low, [x, y + h, z], 0.022, deco({ tex: 'twist', tint: 0xd89868, glow: 0.4 }), 4);
        }
        m.clip((x + u) / 2, Math.min(y, v), (z + w) / 2, Math.abs(x - u) + 0.1, 0.85 + Math.abs(y - v), Math.abs(z - w) + 0.1, 'stone');
      }
      last = [x, y, z];
    }
  }

  steamMain(m, r, { tex: 'roving', tint: 0xc87c50, glow: 0.4 });
  portal(m, r, 'dy-12', { lamp: false, tint: 0xfff0d8 });
  portal(m, r, 'dy-13', { lamp: false, tint: 0xfff0d8 });
  portal(m, r, 'dy-14', { lamp: 9, tint: 0xfff0d8 });
  tap(m, r, -17.3, 0, 9, Math.PI / 2);
  // It was put in before most of this had run down: the wax has closed over where the pipe leaves the wall, and lies round the basin.
  const over = (pts: P[], R: (t: number) => number) => limb(m, pts, R, { ...flow, solid: false }, wall, { n: 7, fine: 2, caps: 'b' });
  over([[-17.6, 7.4, 8.2], [-17.2, 5.4, 8.3], [-17, 4.2, 8.5], [-16.75, 3.6, 8.7], [-16.55, 3.36, 8.95]], (t) => (t > 0.97 ? 0.13 : 0.85 - 0.62 * t ** 1.6));
  over([[-17.5, 6.6, 10], [-17.15, 4.6, 9.9], [-17, 3, 9.8], [-17.05, 1.6, 9.9], [-16.8, 0.5, 10.2]], (t) => 0.56 + 0.12 * Math.sin(t * 8));
  for (const [x, y, z, l] of [[-16.72, 3.46, 8.66, 0.9], [-16.86, 3.6, 8.42, 1.4], [-16.62, 3.3, 8.9, 0.5]] as const) limb(m, [[x, y, z], [x, y - l * 0.6, z], [x, y - l, z]], (t) => (t > 0.95 ? 0.02 : 0.11 * (1.1 - 0.6 * t)), { ...flow, solid: false }, free, { n: 5, fine: 2 });
  over([[-17.6, 0.5, 7.6], [-16.6, 0.12, 7.75], [-15.6, 0.08, 7.8], [-15.2, 0.06, 8.4], [-15.24, 0.08, 9.3], [-15.4, 0.06, 10.1], [-16.4, 0.12, 10.25], [-17.6, 0.5, 10.4]], (t) => 0.3 + 0.07 * Math.sin(t * 19) + 0.2 * Math.abs(2 * t - 1) ** 3);
  r.mark('bed', -8.4, 0.02, -4.4, Math.PI / 2);
  r.mark('wax', 9.6, 0.32, 16.2);
  r.mark('red', 9.4, 0.02, 6);
  r.mark('yellow', 11.6, 0.02, 11);
  r.mark('blue', -8, 0.02, 4.4);
  r.mark('embers', 9, 6.4, 6.6);
  r.mark('wire', -8.6, 2.1, 4.6);
  m.box(9.6, 0, 16.4, 5, 0.3, 2, { ...wax, tint: 0xfff0d4, glow: 0.5 }, 'b');
  for (const [x, y, z, h, on] of [[-9.6, 0, -5.8, 0.5, 1], [-9.9, 0, -5.4, 0.3, 0], [-9.3, 0, -6.1, 0.24, 0], [17, 0, 16.6, 0.5, 1], [14.5, 11, -17, 0.6, 1], [14.9, 11, -17.1, 0.3, 0], [-17, 14, -17, 0.6, 1], [-16.5, 14, -17.1, 0.34, 0], [-17, 14, -0.9 - 5.9, 0.45, 1], [11.9, 0.3, 17, 0.5, 1], [7.4, 0.3, 17, 0.36, 0]] as const) candle(x, y, z, h, !!on);
  c.clutter(m, -6, 0, 16, 3, ['bucket', 'reel', 'bucket'], { n: 3 });
  for (const [x, y, z, R] of FLAMES) m.lamp(x * 0.86, y, z * 0.86, 0xffb868, R * 2, 1.2);
  m.lamp(WX, 10, WZ, 0xfff0dc, 20, 1.6);
  r.mist(WX, 0.4, WZ, 8, 23, 8, 0xfff6e4, 0.006);
  for (const [x, y, z] of [[-10, 5, 4], [2, 9, 0], [8, 6, -4]] as const) r.mark('den', x, y, z);
  for (const [x, z] of [[-9, 4], [4, 0], [8, 10]] as const) r.mark('haunt', x, 0, z);
};
