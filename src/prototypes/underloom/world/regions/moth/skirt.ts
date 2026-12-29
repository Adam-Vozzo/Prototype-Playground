/**
 * The Tatter Market: held under a crinoline. It stands on its hoops in a dark wood with all its lamps lit, and shines through; one comes down round it
 * and goes in where the front of it has been drawn apart. Outside there is hardly anything to see, and inside there is everything.
 */
import type { Shape } from '../../types';
import { blend, drapes, eaten, gather, laid, once, outside, skin, steps, stitching, WOOL, type Hole } from './coats';
import { deco, draped, hung, k, keep, land, mix, outdoors, post, red, shade, smooth, spline, swell, tau, track, tube, type Coat, type P } from './wood';

/** Its middle, how far it stands out at the hem, how high its band is, and which way it is open. */
const SKIRT = { x: 1.4, z: -5.4, rx: 11.2, rz: 9.7, top: 13.6, open: Math.PI - 0.8, slit: 6.4, gap: 0.42 };
const HOOPS = [0.5, 2.9, 5.5, 8.1, 10.4, 12.2, 13.6];
const LOUD = 0xf2476c;

/** A double loop of bias-cut silk. Bow the section towards the light and
 * pinch the ribbon in the middle, with a pale thread at either selvedge. */
function bow(m: Parameters<Shape>[0], front: boolean) {
  const satin = deco({ tex: 'heather', double: true, glow: 0.46 }),
    edge = deco({ tex: 'twist', tint: 0xffaba1, glow: 0.54, uv: 0.55 });
  for (const s of [-1, 1]) {
    const loop = spline([[0, 0, 0], [s, 0.91, 0.14], [2.36 * s, 0.93 + 0.24 * s, 0.53], [2.48 * s, 0.04, 0.86], [1.46 * s, -0.37, 0.84], [0, 0, 0.24]], 24);
    const strip = (path: P[], tail: boolean) => {
      const seq = path.map((_, i) => i),
        point = (i: number, u: number): P => {
          const [x, y, z] = path[i], a = path[Math.max(0, i - 1)], b = path[Math.min(i + 1, path.length - 1)],
            t = i / (path.length - 1), bend = Math.atan2(b[1] - a[1], b[0] - a[0]),
            roll = tail ? 0.9 * Math.sin(8 * t) : 0.65 * Math.cos(6 * t),
            w = u * (0.2 + (tail ? 0.25 * t : 0.23 * Math.sin(Math.PI * t)));
          return [x - w * Math.sin(bend) * Math.cos(roll), y + w * Math.cos(bend) * Math.cos(roll) + (tail && t === 1 ? 0.38 * (1 - Math.abs(u)) : 0), z + w * Math.sin(roll) + 0.1 * (1 - u * u)];
        };
      skin(m, point, seq, [-1, -0.68, 0, 0.68, 1], satin, { sampled: true, uv: (i, u) => [i / 6, u * 0.28], tint: (i, u) => blend(0x951039, 0xff4769, 0.62 + 0.25 * Math.sin(i * 0.43) + u * 0.18) });
      for (const u of [-1, 1]) tube(m, seq.map((i) => point(i, u)), 0.04, edge, { n: 5 });
    };
    strip(loop, false);
    if (front || s === 1) strip(spline([[0, 0, 0.1], [0.72 * s, -0.8, 1.02], [s, -1.66, 1.87], [1.62 * s, -2.44, 2.42], [1.8 * s, -3.21 + 0.42 * s, 2.78]], 18), true);
  }
  m.lathe(0, -0.53, 0.36, [[0, 0.23], [0.13, 0.46], [0.48, 0.51], [0.91, 0.46], [1.04, 0.29]], 16, { ...satin, tint: LOUD });
}

export const market: Shape = (m, r) => {
  outdoors(r);
  const down = track([[0.3, 8, 16.4], [0.2, 8, 11.6], [-6.4, 6.2, 9.4], [-11.2, 4, 7], [-10.8, 2.2, 3.4], [-6.6, 0.4, 0.4], [-2.6, 0, -2.6], [2, 0, -4]], 3),
    up = track([[0.2, 8, 11.6], [8, 8.6, 11.4], [14, 9.4, 6], [14.6, 10, -4], [15.4, 10, -10.7], [18.4, 10, -10.7]], 2.6),
    s = swell(r),
    from = (x: number, z: number) => Math.hypot((x - SKIRT.x) / SKIRT.rx, (z - SKIRT.z) / SKIRT.rz),
    square = (x: number, z: number) => smooth(1.2, 1, from(x, z)),
    // How wide it is at a height: 1 at the hem, hardly anything at the band.
    wide = (y: number) => 0.13 + 0.87 * Math.cos((Math.PI / 2) * Math.max(0, Math.min(1, y / SKIRT.top)) ** 1.25),
    ways = [down, up],
    raw = draped(ways, (x, z) => s(x, z, 8) * 0.5, 2.2),
    // Between the way and the foot of it the bank falls off, so that one sees it standing on the ground, and the light it throws there.
    bank = (x: number, z: number) => mix(raw(x, z), Math.min(raw(x, z), mix(0.8, 8, smooth(1.12, 1.95, from(x, z)))), smooth(1.4, 3, Math.min(down.at(x, z).off, up.at(x, z).off))),
    ground = once((x, z) => mix(bank(x, z), 0, square(x, z) * Math.min(keep(up, x, z), keep(down, x, z))));
  land(m, r, ground, {
    step: 1.2,
    uv: 2.4,
    dry: true,
    coat: (x, z, y) => ({ tex: from(x, z) < wide(y) ? 'herringbone' : 'heather', solid: 'cloth', foot: 0 }),
    soft: (x, z, y, lean) => {
      const on = smooth(2.6, 0.7, Math.min(down.at(x, z).off, up.at(x, z).off)),
        inn = smooth(1.04, 0.94, from(x, z) / wide(y)),
        // What comes out by the slit lies on the ground there.
        spill = Math.max(Math.exp(-(((x + 9.4) / 4.2) ** 2) - ((z - 3.6) / 3.8) ** 2),
          0.95 * Math.exp(-(((x + 5) / 5.6) ** 2) - ((z - 9.4) / 2.8) ** 2));
      return { tint: blend(blend(blend(blend(0x66527e, 0x2c1e40, smooth(0.5, 1.6, lean) * 0.6), 0xb898bc, on * 0.75), 0xf0a888, spill * 0.7), 0xeed2c8, inn), glow: 0.09 * inn + 0.17 * spill + 0.18 * on };
    },
  });
  // The ribbon it is tied with was longer than that. Somebody has sewn the rest of it down along the bank, all the way up.
  stitching(m, laid(r, ground, { step: 1.2 }), down.pts.filter((p) => p[2] < 13 && p[2] > 1.6), { side: 1.36, tint: 0xff8481, wide: 0.42, every: 1.9, glow: 0.86, hole: 0x522943 });

  stitching(m, laid(r, ground, { step: 1.2 }), up.pts.slice(1), { side: -1.22, tint: 0xb45b71, wide: 0.24, every: 2.2, glow: 0.31, hole: 0x522943 });

  /* The wood, and it is late. */
  const dusk = (_x: number, y: number) => blend(0x33264c, 0x6a5c8c, smooth(4, 20, y)),
    back: Coat = { tex: 'plain', tint: 0x1a1226, solid: 'cloth', cell: 9 };
  for (const side of ['n', 's', 'e', 'w'] as const) drapes(m, r, side, { top: 19.4, over: ground, behind: back, tex: 'chalkstripe', uv: 3, deep: side === 'n' ? 0.3 : 0.9, every: 1.1, rows: 3.4, tint: dusk, glow: (_x, y) => 0.02 + 0.1 * smooth(9, 19, y), nibbles: side === 'e' ? [[7, 15.4, 0.3], [8, 16.4, 0.18]] : side === 'w' ? [[-3, 13, 0.34], [4, 14.6, 0.22]] : [] });
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[-15, -11, 1.2, 2.3], [-14.8, 11.4, 1.3, 2.5], [14.6, 12.6, 1.2, 2.5]],
    rent: Hole[] = [{ u: -9, v: 6, r: 1.2 }, { u: 8, v: 9, r: 0.9 }, { u: -13, v: -4, r: 0.8 }],
    roof = (x: number, z: number) => 18.9 - trunks.reduce((a, [X, Z, , w]) => a + 2 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) + 0.4 * Math.sin(x * 0.6 + z * 0.3);
  r.ceiling({ tex: 'plain', tint: 0xd8d0ea, glow: 1.1, solid: false, cell: 99 }, { y: 19.8 });
  eaten(m, steps(-17.7, 17.7, 1.9), steps(-15.7, 15.7, 1.9), (x, z) => [x, roof(x, z), z], (x, z) => outside(rent, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: () => 0x54467c, glow: () => 0.07 });
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.5, z, roof(x, z) + 0.3, waist, { crown, foot: 2.1, over: ground, lobes: 6, tex: 'chalkstripe', uv: 3, tint: (t) => blend(0x2a1e40, 0x5c4c80, t), glow: () => 0.03 });

  /* The crinoline. */
  const { top, slit } = SKIRT,
    gap = (y: number) => (y < slit ? SKIRT.gap * (1 - Math.max(0, y) / slit) ** 0.5 : 0),
    // Between one hoop and the next it hangs in a little, and in flutes.
    slack = (y: number) => {
      const i = Math.max(1, HOOPS.findIndex((h) => h >= y));
      return Math.sin(Math.PI * Math.max(0, Math.min(1, (y - HOOPS[i - 1]) / (HOOPS[i] - HOOPS[i - 1]))));
    },
    at = (u: number, y: number, out = 0): P => {
      const g = gap(y),
        a = SKIRT.open + g + u * (tau - 2 * g),
        w = wide(y) - 0.022 * slack(y) * (1 + Math.cos(a * 26)) + 0.004 * Math.cos(a * 26),
        [x, z] = [SKIRT.x + Math.cos(a) * (SKIRT.rx * w + out), SKIRT.z + Math.sin(a) * (SKIRT.rz * w + out)];
      return [x, y < 0.5 ? mix(ground(x, z) - 0.3, Math.max(y, ground(x, z) - 0.2), Math.max(0, y) * 2) : y, z];
    },
    us = steps(0, 1, 1 / 72),
    // The top of it is far off from everywhere.
    ys = [0, ...HOOPS.slice(1).flatMap((h, i) => (i < 4 ? [0.02, 0.2, 0.5, 0.8] : [0.05, 0.5]).map((t) => mix(HOOPS[i], h, t))), top],
    hoop = (y: number) => HOOPS.reduce((v, h) => Math.max(v, smooth(0.3, 0.05, Math.abs(y - h))), 0),
    // Brightest where the lamps hang.
    lit = (y: number) => 0.35 + 0.65 * Math.exp(-(((y - 5.4) / 4.4) ** 2)),
    lawn: Coat = { tex: WOOL, solid: 'cloth', cell: 99 },
    uv = (u: number, y: number): [number, number] => [u * 16, y / 4];
  skin(m, (u, y) => at(u, y), us, ys, lawn, { flip: true, sampled: true, uv, tint: (_, y) => shade(blend(0xc0607e, 0xffdcbc, lit(y)), 1 - 0.4 * hoop(y)), glow: (_, y) => 0.75 * lit(y) * (1 - 0.6 * hoop(y)) });
  skin(m, (u, y) => at(u, y, -0.12), us, ys, { ...lawn, solid: false }, { sampled: true, uv, tint: (_, y) => shade(blend(0xc87888, 0xffe8cc, lit(y)), 1 - 0.3 * hoop(y)), glow: (_, y) => 0.34 * lit(y) });
  for (const [i, h] of HOOPS.entries()) tube(m, steps(0, 1, h > 9 ? 1 / 16 : 1 / 30).map((u) => at(u, h, -0.26)), () => (i === 0 ? 0.13 : 0.1), deco({ tex: 'iron', tint: 0xa88c94, glow: 0.05 }), { n: 4, caps: false });
  // A flounce round the foot of it, and the ribbon it is gathered on. It runs all the way round to where one goes in.
  const frill = (u: number, v: number): P => {
      const a = at(u, mix(0.5, 2.7, v), 0.16 + (1 - v) * (0.5 + 0.22 * Math.sin(u * 245)));
      return v < 0.5 ? [a[0], Math.min(2.3, Math.max(0, ground(a[0], a[2])) + 0.06 + 2.4 * v), a[2]] : a;
    },
    ribbon = deco({ tex: WOOL, tint: LOUD, glow: 0.42, uv: 3 });
  skin(m, frill, steps(0, 1, 1 / 156), [0, 0.5, 1], { tex: WOOL, solid: 'cloth' }, { flip: true, sampled: true, uv: (u, v) => [u * 20, v], tint: (u, v) => shade(LOUD, 0.8 + 0.25 * Math.sin(u * 245) + 0.1 * v), glow: () => 0.42 });
  tube(m, steps(0, 1, 1 / 48).map((u) => at(u, 2.75, 0.22)), () => 0.16, ribbon, { n: 5 });
  // Scalloped braid follows the drawstring around the two widest hoops.
  for (const [y, n] of [[5.5, 18], [10.4, 12]]) {
    const arc = (u: number, v: number): P => at(u, y - (0.14 + 0.8 * Math.sin(u * Math.PI * n) ** 2) * v, 0.18 + 0.13 * v),
      run = steps(0, 1, 1 / (n * 10));
    skin(m, arc, run, [0, 0.4, 0.87, 1], deco({ tex: 'damask', double: true }), { sampled: true, uv: (u, v) => [u * n, v * 0.4], tint: (_, v) => v > 0.86 ? 0xf6be96 : 0xb74865, glow: () => 0.36 });
    tube(m, run.map((u) => arc(u, 1)), 0.058, deco({ tex: 'silk', tint: 0xffe1b8, glow: 0.54 }), { n: 5 });
  }
  // Its two edges, turned back and tied: a bow over the way in.
  for (const u of [0, 1]) tube(m, steps(0, slit + 0.2, 0.55).map((y) => at(u, Math.max(0.5, y), 0.06)), (t) => 0.34 - 0.18 * t, { ...lawn, tint: 0xffd8bc, glow: 0.4, solid: false, uv: 3 }, { n: 6 });
  const knot = at(0, slit + 0.5, 0.45),
    yaw = Math.atan2(Math.cos(SKIRT.open), Math.sin(SKIRT.open));
  tube(m, [at(0, slit + 0.5), knot], 0.22, ribbon, { n: 6 });
  m.at(...knot, yaw, () => bow(m, true));
  // The band it hangs by, and its strings going up into the roof.
  const band = (a: number, y: number): P => [SKIRT.x + Math.cos(a) * (SKIRT.rx * 0.13 + 0.12), y, SKIRT.z + Math.sin(a) * (SKIRT.rz * 0.13 + 0.12)];
  skin(m, (i, y) => band((-i / 16) * tau, y), steps(0, 16, 1), [13.2, 14.4], { tex: 'herringbone', tint: 0xf0c8b0, solid: 'cloth' }, { uv: (i, y) => [i / 4, y / 2], glow: () => 0.2 });
  for (let i = 0; i < 6; i++) tube(m, [band((i / 6) * tau, 14.3), [SKIRT.x + Math.cos((i / 6) * tau) * 0.5, 16.6, SKIRT.z + Math.sin((i / 6) * tau) * 0.5], [SKIRT.x, roof(SKIRT.x, SKIRT.z) + 0.2, SKIRT.z]], () => 0.07, deco({ tex: 'twist', tint: 0xf0c8b0, uv: 0.8 }), { n: 4 });

  // Another at the back, for whoever comes from the Cup: one end of it runs off along the skirt, downhill, the way round to the front.
  const tied = at(0.585, 10.9, 0.67),
    ends = [[0.6, 10.2], [0.63, 9.1], [0.66, 8.5], [0.69, 7.4], [0.72, 6.9], [0.75, 5.8], [0.78, 5.2], [0.81, 4]] as const;
  tube(m, [at(0.585, 10.9), tied], 0.22, ribbon, { n: 6 });
  m.at(...tied, Math.PI / 2 + 0.36, () => bow(m, false));
  tube(m, spline([tied, ...ends.map(([u, y]) => at(u, y, 0.48))], 26), (t) => 0.13 + 0.17 * t, ribbon, { n: 5 });

  /* Lamps, on its hoops from one end to the other. */
  for (const [y, n] of [[5.5, 20], [8.1, 12]])
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, p = at(u, y, -0.58),
        t = [0xffc070, 0xff9a68, 0xffe0a8][i % 3];
      tube(m, [at(u, y, -0.2), p, [p[0], y - 0.2, p[2]]], 0.055, deco({ tex: 'iron', tint: 0x987458 }), { n: 5, caps: false });
      m.lathe(p[0], p[1] - 0.86, p[2], [[0, 0.1], [0.2, 0.29], [0.48, 0.25], [0.69, 0.1], [0.74, 0.08]], 7, deco({ tint: t, glow: 0.95 }));
      if (i % 3 === 0) r.halo(p[0], p[1] - 0.6, p[2], t, 1.7, 0.45, 0.3);
    }
  for (const [x, y, z] of [[-3.6, 5.4, -8.2], [6.6, 5.6, -7.6], [1.6, 6, -1.6]]) {
    // Stop the cord at the sloping silk. Its distance from the waist gives the drop.
    const h = top * (2 * Math.acos((from(x, z) - 0.13) / 0.87) / Math.PI) ** 0.8;
    k.lanternPost(m, r, x, h, z, { kind: 'hang', drop: h - y, reach: 15, power: 2.5 });
  }

  // The inside of the high bank folds over a cane hoop. Short ties
  // follow it down the steep side, all the way round the turn.
  const bankTop = laid(r, ground, { step: 1.2 }),
    cane = deco({ tex: 'twist', tint: 0xdc9f87, glow: 0.24, uv: 0.9 }),
    arc = spline([[3.6, 0, 9.66], [7, 0, 9.54], [9.12, 0, 8.32], [12.14, 0, 5.08],
      [12.53, 0, 1], [12.9, 0, -4.3], [13.4, 0, -9.9]], 60);
  tube(m, arc.map(([x, , z]): P => [x, bankTop(x, z) - 0.048, z]), 0.165, cane, { n: 7 });
  for (let i = 3; i < arc.length - 2; i += 5) {
    const [x, , z] = arc[i], [a, , b] = arc[i + 1], len = Math.hypot(a - x, b - z);
    tube(m, steps(-0.34, 2.82, 0.22).map((t): P => {
      const u = x + t * (b - z) / len, v = z - t * (a - x) / len;
      return [u, bankTop(u, v) + 0.118 * Math.cos(t * 0.56), v];
    }), 0.081, deco({ tex: 'twist', tint: 0x985768, glow: 0.29 }), { n: 5 });
  }

  /* What is under it. */
  k.button(m, 1.4, 0.02, -5.4, 5.2, { thick: 0.24 });
  for (const s of [-1, 1]) tube(m, spline([[0.88, 0.225, -5.4 + s * 0.52], [1.4, 0.315 + s * 0.032, -5.4], [1.92, 0.225, -5.4 - s * 0.52]], 8), 0.09, deco({ tex: 'twist', tint: red, uv: 0.55 }), { n: 7 });
  // Low, and far enough off that whoever is behind one sees who has come, and that what is pushed across the mat doesn't end up under it.
  k.stallTable(m, r, -5.1, -0.26, -9.5, { yaw: 0.3 });
  k.stallTable(m, r, 1.6, -0.26, -10.7, { yaw: 0 });
  k.stallTable(m, r, 6.7, -0.26, -9.1, { yaw: -0.4 });

  /* And outside. */
  post(m, r, 3.2, 8, 13.2, { h: 2.8 });
  post(m, r, 12.9, ground(12.9, -7.4), -7.4, { h: 2.6 });
  m.lamp(-9.6, ground(-9.6, 3.6) + 2.4, 3.6, 0xffb088, 9, 2);
  m.lamp(13.8, 13.2, -9.8, 0xffbf96, 12, 3.2);
  m.lamp(-6.1, 4.1, 0.8, 0xffb272, 11, 3.6);
  // It shines on the bank as well.
  k.lanternPost(m, r, -4.5, ground(-4.5, 8), 8, { kind: 'post', h: 3.25, power: 4.2, reach: 13 });
  m.lamp(-4.1, 9.1, 8.6, 0xffbc83, 10, 2.8);
  for (const h of rent.slice(0, 1)) {
    m.lamp(h.u, 62, h.v, 0xcfd0f0, 150, 4.8);
    r.mark('fall', h.u, ground(h.u, h.v), h.v);
  }
  k.nook(m, r, -13, ground(-13, -12.6), -12.6, 'mushrooms', { s: 2.4 });
  k.nook(m, r, -15, ground(-15, 1), 1, 'mushrooms', { s: 2.4 });
  hung(m, r, 5, 12, 15.5, roof, (x, z) => from(x, z) > 1.05);

  // The tradespeople have made miniature awnings of scraps from the
  // flounce. Two stakes hold each one up clear of the stock.
  for (const [x, z, yaw, colour] of [[-5.1, -9.5, 0.3, 0xde6048], [1.6, -10.7, 0, 0x4c969a], [6.7, -9.1, -0.4, 0xcc7f36]]) {
    m.at(x, 0, z, yaw, () => {
      const arc = (u: number, v: number): P => [u * 2.34, 3.65 - 0.47 * (1 - u * u) + 0.64 * v - 0.12 * Math.sin(Math.PI * v), 0.6 - 1.68 * v],
        us = steps(-1, 1, 1 / 12);
      skin(m, arc, us, [0, 0.36, 0.77, 1], deco({ tex: 'heather', double: true }), { sampled: true, tint: (u) => Math.abs(Math.sin(u * 4.71)) < 0.6 ? 0xffdaa4 : colour, glow: () => 0.35 });
      tube(m, us.map((u) => arc(u, 0)), 0.075, deco({ tex: 'twist', tint: 0xffd08c, glow: 0.3 }), { n: 6 });
      for (const s of [-1, 1]) {
        const wood = deco({ tex: 'twist', tint: 0xa8634b, uv: 0.7 });
        m.bar([s * 2.34, -0.04, -1.08], arc(s, 1), 0.095, wood, 7);
        m.bar(arc(s, 0), arc(s, 1), 0.075, wood, 6);
      }
    });
  }

  // The Three's stall: three metres of flat floor against the west side.
  m.lamp(-7.8, 2.7, -7.5, 0xffb266, 9.4, 1.85);
  r.mark('stall', -8.6, 0, -8, Math.PI / 2 + 0.4);
  r.mark('farthing-in', 3.6, 0, -9.4, 0.2);
  r.mark('trader', -5.9, 0, -12, 0.3);
  r.mark('trader', 1.6, 0, -13.3, 0);
  r.mark('trader', 7.7, 0, -11.6, -0.4);
  r.mark('mo-pin-market', 6.4, 0.95, -8.6);
  r.mark('pin-shown', 6.8, 0.54, -9.3);
  for (const [x, z] of [[-1.6, -1.6], [5.4, -2.6], [4.6, -8]]) r.mark('goer', x, 0, z);
};
