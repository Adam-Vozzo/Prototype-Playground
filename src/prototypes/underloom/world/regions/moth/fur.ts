/**
 * Dam Tinea: somebody's fur coat, thrown down in the lap of the wood with its lining turned out. That is violet satin, quilted, and it is her bed. One
 * comes round behind it through the fur, in the dark, and sees her from above: white, on violet, and the light stands on her.
 */
import type { Shape } from '../../types';
import { blend, drapes, eaten, gather, laid, once, outside, puffball, skin, steps, stitching, WOOL, type Hole } from './coats';
import { awake, c, draped, k, keep, land, mix, outdoors, post, shade, smooth, swell, tau, track, wings, type Coat, type Ground, type Mason, type P } from './wood';

const SABLE = 0x74606c,
  TIP = 0xd8c4c8,
  PIT = 0x281e2e,
  SATIN = 0x8a3cf4,
  SHEEN = 0xc09cff,
  INNER = 0x3a1a78;
/** Her bed: its middle, and how far it is level. */
const BED = { x: 1, z: 4, r: 17.4 };

/** Long hair on a ground, all lying one way: in locks of a few hairs each, dark at the root, and they catch the light at their tips. */
function fur(m: Mason, y: Ground, spots: [x: number, z: number, long: number][], lie: (x: number, z: number) => [number, number]) {
  for (const [i, [x, z, long]] of spots.entries()) {
    const [a, b] = lie(x, z),
      way = Math.atan2(a, b) + Math.sin(i * 7.7) * 0.4,
      n: P = [Math.sin(way) * 0.4, 0.9, Math.cos(way) * 0.4],
      tone = 0.84 + 0.26 * Math.abs(Math.sin(i * 1.9));
    for (let j = 0; j < 4; j++) {
      const f = way + (j - 1.5) * 0.34,
        [dx, dz] = [Math.sin(f), Math.cos(f)],
        l = long * (0.75 + 0.25 * Math.sin(i * 3 + j * 2.1)),
        [X, Z] = [x + dz * (j - 1.5) * 0.17, z - dx * (j - 1.5) * 0.17],
        g = y(X, Z) - 0.08,
        w = 0.09,
        mid: P = [X + dx * l * 0.4, g + l * 0.44, Z + dz * l * 0.4],
        tip: P = [X + dx * l * 0.98, g + l * 0.6, Z + dz * l * 0.98],
        [lo, on, hi] = [shade(SABLE, tone * 0.8), shade(blend(SABLE, TIP, 0.4), tone), shade(TIP, tone)],
        side = (q: P, k2: number): P => [q[0] + dz * w * k2, q[1], q[2] - dx * w * k2];
      m.quad(side([X, g, Z], 1), side([X, g, Z], -1), side(mid, -0.7), side(mid, 0.7), HAIR, HAIRS, { nor: [n, n, n, n], tint: [lo, lo, on, on], glow: [0.02, 0.02, 0.06, 0.06] });
      m.quad(side(mid, 0.7), side(mid, -0.7), side(tip, -0.1), side(tip, 0.1), HAIR, HAIRS, { nor: [n, n, n, n], tint: [on, on, hi, hi], glow: [0.06, 0.06, 0.16, 0.16] });
    }
  }
}
const HAIR: Coat = { tex: WOOL, solid: false, cell: 99, double: true },
  HAIRS: [number, number][] = [[0, 0], [0.1, 0], [0.1, 0.3], [0, 0.3]];

/** An eye from her wing, stitched into silk. Draw in cloth coordinates
 * so both the gold thread and the pupil follow the folds. */
function eyespot(m: Mason, at: (x: number, y: number) => P) {
  const turns = steps(0, tau, tau / 36),
    widths = [0.008, 0.34, 0.4, 0.68, 0.79, 0.83, 0.98, 1.08],
    hues = [0xffd5a5, 0x271638, 0x493565, 0xdd9158, 0xf1c390, 0x9a5270, 0x311941, 0x956b9a];
  skin(m, (a, j) => {
    const r = widths[j], bow = Math.cos(a) * r;
    return at(bow * 1.16 - 0.12 * (1 - r), Math.sin(a) * r * (0.96 - 0.22 * Math.abs(bow)) + 0.24 * bow);
  }, turns, widths.map((_, j) => j), c.deco({ tex: 'plain', double: true }), {
    sampled: true,
    tint: (_, j) => hues[j], glow: (_, j) => j === 4 || !j ? 0.86 : 0.42,
  });
}

export const tinea: Shape = (m, r) => {
  outdoors(r);
  const down = track([[-24.4, 18, -7.7], [-18.6, 17.8, -9.4], [-15, 15, -17], [-4, 11, -20], [-0.4, 9.5, -14.4], [7, 7, -19.6], [16.6, 3, -16], [17, 0.6, -8.4], [12, 0, -3]], 3),
    east = track([[14, 0, 14], [24.4, 0, 18.3]], 3.4),
    s = swell(r),
    from = (x: number, z: number) => Math.hypot(x - BED.x, z - BED.z),
    // Where the lining is: her bed, and all of the south-east of it, where it goes up the sides.
    satin = (x: number, z: number) => Math.max(smooth(BED.r + 1.6, BED.r, from(x, z)), smooth(-16.4, -14, x) * smooth(-1.6, 0.8, z)),
    raw = draped([down], (x, z) => s(x, z, 9) * 0.6 + smooth(18, 24, Math.hypot(x, z)) * 1.4, 2.4),
    off = once((x, z) => Math.min(down.at(x, z).off, east.at(x, z).off)),
    ground = once((x, z) => {
      const q = satin(x, z),
        // The edge of the coat is as thick as a wall, and rolled.
        rim = 5.6 * q * (1 - q) * smooth(1.8, 3.6, off(x, z));
      return mix(raw(x, z), 0, Math.max(smooth(22.6, 17, from(x, z)) * keep(down, x, z), smooth(3.4, 1.8, east.at(x, z).off), smooth(-16.4, -14, x) * smooth(-1.6, 0.8, z) * keep(down, x, z))) + rim;
    }),
    near = (x: number, z: number) => smooth(11, 2, from(x, z));
  r.floor({ tex: 'plain', tint: INNER, solid: 'cloth', cell: 24 }, { y: -0.1 });
  land(m, r, (x, z) => ground(x, z) - 0.14 * smooth(BED.r - 0.8, BED.r - 2, from(x, z)), {
    step: 1.6,
    uv: 3.2,
    dry: true,
    coat: () => ({ tex: WOOL, solid: 'cloth', foot: 0 }),
    soft: (x, z, _y, lean) => {
      const q = satin(x, z),
        on = smooth(2.8, 0.8, down.at(x, z).off) * (1 - q),
        hair = blend(blend(SABLE, PIT, smooth(0.3, 1.5, lean) * 0.7), TIP, on * 0.8),
        silk = blend(blend(SATIN, INNER, smooth(16, 24, from(x, z)) * 0.6 + smooth(0.2, 0.9, lean) * 0.4), SHEEN, near(x, z) * 0.6);
      return { tint: blend(hair, silk, smooth(0.35, 0.65, q)), glow: mix(0.03 + on * 0.06, 0.24 + 0.16 * near(x, z), q) };
    },
  });

  // Satin, and she has drawn it in round herself: every fold of it runs to where she lies.
  const crease = (a: number, l: number) => Math.sin(a * 13 + Math.sin(a * 4) * 1.6 + l * 0.06) * 0.7 + Math.sin(a * 29 + l * 0.1) * 0.3,
    rings = [0.02, 2.2, 4.6, 7, 9.4, 11.8, 14, BED.r - 1],
    N = 104,
    lying = (a: number, l: number) => {
      const deep = smooth(1, 9, l),
        k0 = crease(a + 0.02, l) - crease(a - 0.02, l),
        t = -k0 * 1.5 * deep,
        q0 = Math.hypot(t, 1),
        up = 0.5 + 0.5 * crease(a, l);
      return {
        p: [BED.x + Math.sin(a) * l, 0, BED.z + Math.cos(a) * l] as P,
        n: [(Math.cos(a) * t) / q0, 1 / q0, (-Math.sin(a) * t) / q0] as P,
        t: blend(blend(blend(SATIN, INNER, (1 - up) * 0.62 * deep), SHEEN, up ** 3 * 0.55 * deep), 0xdcc8ff, smooth(8.4, 2, l) * 0.75),
        g: 0.16 + 0.24 * up * deep + 0.34 * smooth(8, 2, l),
        uv: [(a / tau) * 14, l / 3.2] as [number, number],
      };
    };
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < N; i++) {
      const c4 = [lying((i / N) * tau, rings[j]), lying(((i + 1) / N) * tau, rings[j]), lying(((i + 1) / N) * tau, rings[j - 1]), lying((i / N) * tau, rings[j - 1])];
      m.quad(c4[0].p, c4[1].p, c4[2].p, c4[3].p, { tex: WOOL, solid: 'cloth', cell: 99 }, c4.map((e) => e.uv), { nor: c4.map((e) => e.n), tint: c4.map((e) => e.t), glow: c4.map((e) => e.g) });
    }

  /* Fur: along the edge of the lining and over all the rest, but not where one walks. */
  const q = c.chance(m, 48, 48, 7, 331),
    locks: [number, number, number][] = [];
  for (let i = 0; i < 4200 && locks.length < 1000; i++) {
    const [x, z] = [(q() - 0.5) * 45, (q() - 0.5) * 45],
      e = satin(x, z),
      w = off(x, z);
    // From the bend above her nothing stands between.
    if (z < 0 && z > -16 && Math.abs(x + 0.4) < 2.2 + (z + 16) * 0.12) continue;
    if (e > 0.86 || w < 2 || (e < 0.02 && q() < 0.45)) continue;
    locks.push([x, z, (0.8 + q() * 0.9) * smooth(1.6, 3.4, w) + 0.3]);
  }
  // It lies downhill, and over the edge of the lining.
  fur(m, ground, locks, (x, z) => [ground(x - 0.6, z) - ground(x + 0.6, z) + (BED.x - x) * 0.05, ground(x, z - 0.6) - ground(x, z + 0.6) + (BED.z - z) * 0.05]);
  stitching(m, laid(r, ground, { step: 1.6 }), down.pts.filter((p) => p[0] > -22.6 && p[1] > 0.8), { side: -1.35, tint: SATIN, wide: 0.42, every: 2.6, glow: 0.6, hole: PIT });

  /* The sides: fur on the north and the west, and on the other two the lining, drawn up in folds as high as one can see. */
  const back: Coat = { tex: 'plain', tint: 0x160e1a, solid: 'cloth', cell: 12 },
    furry = (_x: number, y: number) => blend(blend(PIT, SABLE, smooth(0, 16, y)), 0x8c7090, smooth(14, 30, y)),
    silken = (_x: number, y: number) => blend(blend(0x432077, 0x231747, smooth(2, 15, y)), 0x6a5488, smooth(14, 30, y));
  for (const side of ['n', 'w'] as const) drapes(m, r, side, { top: 30, over: ground, behind: back, tex: WOOL, uv: 3, deep: 1.1, every: 1.3, rows: 4.4, tint: furry, glow: (_x, y) => 0.02 + 0.14 * smooth(14, 30, y), nibbles: side === 'n' ? [[-8, 23, 0.4], [5, 25, 0.3], [6.4, 24.2, 0.2]] : [[8, 26, 0.36]] });
  for (const side of ['s', 'e'] as const) drapes(m, r, side, { top: 30, over: ground, behind: back, tex: WOOL, uv: 4, deep: 1.2, every: 1.3, rows: 4.4, tint: silken, glow: (_x, y) => 0.05 + 0.16 * smooth(9, 0, y) + 0.12 * smooth(14, 30, y), nibbles: side === 's' ? [[-9, 24, 0.36], [11, 26, 0.3]] : [] });
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[-19.6, 14, 1.9, 4], [20, -20, 1.8, 3.6], [-20.4, -19.4, 1.7, 3.4], [21, 3, 1.4, 2.6], [-12, 20.6, 1.6, 2.9], [6, 21, 1.5, 2.6]],
    open: Hole[] = [{ u: BED.x, v: BED.z, r: 4.6 }, { u: -14, v: -8, r: 1.1 }, { u: 13, v: -13, r: 1.3 }, { u: -8, v: 13, r: 0.9 }, { u: 16, v: 12, r: 1 }],
    roof = (x: number, z: number) => 29 - trunks.reduce((a, [X, Z, , w]) => a + 2.6 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) - 1.3 * Math.abs(Math.sin(x * 0.24)) + 0.6 * Math.sin(z * 0.3) + 1.2 * smooth(9, 4, from(x, z));
  r.ceiling({ tex: 'plain', tint: 0xe8dcf4, glow: 1.2, solid: false, cell: 99 }, { y: 31.6 });
  const halo = (x: number, z: number) => smooth(12, 4.4, from(x, z));
  eaten(m, steps(-23.7, 23.7, 2.4), steps(-23.7, 23.7, 2.4), (x, z) => [x, roof(x, z), z], (x, z) => outside(open, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: (x, z) => blend(0x54405c, 0xe0ccf0, halo(x, z)), glow: (x, z) => 0.06 + 0.5 * halo(x, z) });
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.5, z, roof(x, z) + 0.3, waist, { sampled: true, crown, foot: 2.2, over: ground, lobes: 7, tex: WOOL, uv: 3, tint: (t) => blend(x > -13 && z > 0 ? 0x321858 : 0x302038, 0x604578, t), glow: (t) => 0.03 + 0.06 * t });

  /* The great sleeves trail from the roof. One cuff has slipped further
   * down the wall. A turned band of pale fur goes round each dark mouth. */
  for (const hand of [-1, 1]) {
    const end = hand < 0 ? 15.4 : 12.2,
      sleeve = (a: number, t: number, lift = 0): P => {
        const fold = Math.sin(7 * a + 1.7 * t) + 0.45 * Math.sin(11 * a - 2 * t),
          w = 4.8 + 0.9 * t + 0.25 * fold + lift,
          rim = end + Math.sin(a) * 2.25 + 0.85 * Math.cos(a) * hand;
        return [20.75 + Math.sin(a) * w * 0.5 - 2.85 * t * t, mix(29.4, rim, t), -6.6 + hand * (6.3 + 0.72 * Math.sin(t * 4)) + Math.cos(a) * w];
      },
      circle = steps(0, tau, tau / 48);
    skin(m, sleeve, circle, [0, 0.25, 0.55, 0.73, 0.77, 0.79, 0.82, 0.91, 1], { ...HAIR, tex: 'herringbone' }, {
      flip: true, uv: (a, t) => [a * 1.9, t * 5],
      tint: (a, t) => t > 0.8 ? blend(0xa17a88, 0xecd0b5, 0.64 + 0.3 * Math.sin(13 * a)) : t === 0.77 ? 0xfbc582 : blend(0x402459, 0x9540a8, t),
      glow: (_, t) => t > 0.74 ? 0.32 : 0.42,
    });
    eyespot(m, (u, v) => sleeve(tau * 0.75 + hand * 0.49 * u, 0.49 - 0.16 * v, 0.48));
    // The long veins go all the way back into the shoulder.
    for (const s of [-1, 1]) {
      const thread = steps(0, 1, 0.045).map((t) =>
        sleeve(tau * 0.75 + s * (0.18 + 0.53 * Math.sin(t * 2.6)), 0.75 * t, 0.28));
      c.tube(m, thread, 0.068, c.deco({ tex: 'twist', tint: 0xd497ad, glow: 0.43 }), { n: 5 });
    }
    for (const t of [0.82, 1]) c.tube(m, circle.map((a) => sleeve(a, t)), t === 1 ? 0.48 : 0.24, c.deco({ tex: WOOL, tint: 0xffdfbc, glow: 0.29 }), { n: 7, caps: false });
    const mouth = (a: number, t: number): P => {
      const [x, y, z] = sleeve(a, 1);
      return [mix(x, 17.9, t), y + 1.4 * t, mix(z, -6.6 + hand * 5.75, t)];
    };
    skin(m, mouth, circle, [0, 0.27, 0.998], { ...HAIR, tint: PIT }, { tint: (_, t) => blend(0x624256, 0x23152e, Math.min(1, t * 3)) });
    for (let i = 0; i < 34; i++) {
      const a = 3.34 + 2.72 * i / 34;
      c.tube(m, [sleeve(a, 0.84), sleeve(a + 0.02, 0.94, 0.44), sleeve(a + 0.06, 1.04 + 0.045 * Math.sin(i * 7), 0.58)], (t) => 0.22 * (1.03 - t), c.deco({ tex: WOOL, tint: i % 5 === 1 ? 0x533551 : 0xffdab5, glow: 0.24 }), { n: 5 });
      if (i % 7 === 0) puffball(m, sleeve(a, 0.9, 0.51), 0.83);
    }
  }

  // A small hollow in the satin, outlined in the same silk as the cuffs.
  // Only embroidery here. The fighting surface is the original lining.
  const hollow = (a: number, t: number): P => {
    const l = (1 + 0.055 * Math.cos(6 * a)) * t;
    return [8.2 + Math.sin(a) * l * 1.51, 0.025 + 0.033 * Math.sin(t * 2.9), 7.2 + Math.cos(a) * l * 1.17];
  };
  const around = steps(0, tau, tau / 40);
  skin(m, hollow, around, [0.001, 0.38, 0.8, 0.87, 0.97, 1], { ...HAIR, tex: 'silk', glow: 0.35 }, {
    flip: true, tint: (_, t) => t === 0.87 ? 0xffd295 : t > 0.9 ? 0x643160 : blend(0xda88ad, 0xffd0a6, t),
    uv: (a, t) => [a * 0.95, t],
  });
  for (let j = 0; j < 8; j++) {
    const a = j * tau / 8;
    c.tube(m, [hollow(a - 0.11, 0.88), hollow(a, 0.53), hollow(a + 0.11, 0.88)], 0.032, c.deco({ tex: 'twist', tint: 0xf9e5c1, glow: 0.55 }), { n: 5, mitre: true });
  }
  c.tube(m, around.map((a) => hollow(a, 1)), 0.052, c.deco({ tex: 'twist', tint: 0xffe8b0, glow: 0.64 }), { n: 5, caps: false });
  for (const [x, z, s] of [[9.53, 7.86, 0.34], [9.38, 8.12, 0.19], [9.62, 8.35, 0.12], [9.56, 8.76, 0.11]]) puffball(m, [x, 0.02, z], s);

  // Scallops of the same silk drop down the far lining, below the
  // sleeves. The long hems lie behind the standing lamps.
  for (const hand of [-1, 1]) {
    const hem = (u: number) => 7.1 + 2.3 * Math.cos(3.1 * u) + 0.42 * Math.cos(19 * u),
      border = (u: number, y: number, lift = 0): P => [1 + hand * (0.3 + 16.1 * u), y,
        22.1 + 0.38 * Math.cos(18 * u + y * 0.12) + 0.18 * Math.cos(32 * u) - lift],
      run = steps(0, 1, 0.025);
    skin(m, (u, t) => border(u, mix(hem(u), 29.15, t)), run, [0, 0.025, 0.045, 0.17, 0.34, 0.6, 0.85, 1],
      c.deco({ tex: 'herringbone', double: true }), {
        uv: (u, t) => [u * 7, t * 9], glow: (_, t) => t < 0.04 ? 0.36 : 0.17,
        tint: (u, t) => t < 0.04 ? 0xb07194 : blend(0x371951, 0x70339c, 0.5 + 0.42 * Math.cos(18 * u)),
      });
    eyespot(m, (u, v) => border(0.58 + u * 0.159, 11.45 + v * 2.34, 0.19));
    for (let i = 1; i < 10; i++) {
      const u = i / 10;
      c.tube(m, [border(u, hem(u) + 0.15), border(u, hem(u) - 0.3), border(u, hem(u) - 0.81)],
        (t) => t < 0.49 ? 0.06 : 0.13, c.deco({ tex: 'twist', tint: 0xb5849e, glow: 0.27 }), { n: 5 });
    }
  }

  /* Her children, on the great pole and under the roof. */
  for (const [i, [x, long]] of ([[-15, 4], [-10.4, 6.6], [-3, 3.4], [2.6, 7.4], [9, 4.6], [15, 6]] as const).entries()) k.cocoon(m, i % 2 ? r : null, x, 23.8, -21 + 0.4 * Math.sin(i * 2), awake(r) ? 0.9 : 1.6 + (i % 3) * 0.5, { thread: long + 0.6, lit: i % 2 === 1 });
  for (const [i, [x, z, y]] of ([[-13, 4, 14], [-9, 15.6, 16], [12, 17, 15], [16, -5, 17], [-6, -9, 18]] as const).entries()) {
    k.cocoon(m, i % 2 ? null : r, x, roof(x, z), z, awake(r) ? 0.9 : 1.9 - (i % 2) * 0.5, { thread: roof(x, z) - y, lit: i % 2 === 0 });
    if (awake(r)) wings(m, x, y, z, 1.1, { yaw: i * 2, open: 0.6 });
  }
  /* Light: one, from over her. */
  m.lamp(BED.x + 2, 96, BED.z - 3, 0xf0e4ff, 150, 5.4);
  m.lamp(BED.x, 8, BED.z, 0xc8a0ff, 26, 2.6);
  m.lamp(-10, 21, -15, 0xc0a8d8, 22, 1.2);
  m.lamp(18, 9, -14, 0xb090e0, 20, 1.2);
  post(m, r, -18.4, ground(-18.4, -12), -12, { h: 3 });
  post(m, r, 20.6, ground(20.6, 14.4), 14.4, { h: 3 });
  r.mist(BED.x, 0, BED.z, 44, 5, 38, 0x6c48b0, 0.007);

  r.mark('tinea', 1, 0.02, 4, 1.15);
  r.mark('sit', 8.2, 0.02, 7.2);
  r.mark('stitch', 1, 0.1, 9);
  // The lamps are put up by whoever puts them out (`snuffer`). Here it is only their place.
  for (const [x, z] of [[7, -8.8], [-9, -5], [-9.6, 12], [10, 13.4]]) r.mark('lamp', x, 0.02, z);
  r.mark('mo-patch-tinea', 1, 0.1, 9);
  r.mark('mo-notion-spore', 2.8, 0.1, 9.2);
  for (let i = 0; i < 6; i++) r.mark('moth', Math.sin(i * 1.05) * 12, 10 + (i % 3) * 2, 4 + Math.cos(i * 1.05) * 12);
};
