/**
 * First Fold: the inside of a tablecloth folded in two and hung up. One comes in at its open edge, where there is day, and walks down between the
 * two halves of it to the crease, where it is dark and somebody has lit lamps. Whose it is stands on the south half in marking thread, forty metres
 * from end to end, and that is the one loud thing: from the door one sees that there is something, and from half way down it is a word.
 */
import type { Shape } from '../../types';
import { blend, curtain, doorstep, drapes, eaten, facing, gather, laid, once, outside, rolled, skin, steps, stitching, WOOL, type Hole } from './coats';
import { along, CREAM, fringe, knitted, LOUD as RASP } from './knit';
import { awake, deco, fell, hung, k, land, marking, mix, mothball, outdoors, post, shade, smooth, swell, thread, track, tube, type Coat, type Ground, type Mason, type P, wings } from './wood';

const LINEN = 0x8c96be,
  WORN = 0xd0d2e2,
  DEEP = 0x3c4270,
  PEARL = 0xfbe6c8,
  DAY = 0xfff2dc,
  GOLD = 0xffe0a0,
  LOUD = 0xf0466e;
/** Where the day is to lie: on the way, one after another, down to the bottom. [x, z, size] */
const SPOTS: [number, number, number][] = [[20.6, -5, 2.6], [4.8, 8.6, 1.7], [-5, -1.4, 1.5], [-9.4, 8, 1.8], [-17.2, 2.3, 1.7]],
  /** Where her children got out: low down, so that afterwards there is day in the crease as well. */
  OUT: [number, number, number][] = [[-18.4, 8.6, 1.8], [-13.6, -3.6, 1.6], [-6, 5, 1.2]];
/** The sun, one step of it. */
const SUNWARD: P = [-0.62, 0.42, 0.66];

/** A napkin standing by itself over a way, from `a` to `b`: two leaves of it and a crease along the top, damask rose inside. */
function napkin(m: Mason, ground: Ground, a: [number, number], b: [number, number], half: number, high: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    [cx, cz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    at = (u: number, v: number): P => {
      // Square cloth: where it is highest it reaches out furthest, and its corners drag behind.
      const w = Math.abs(u),
        // Past its foot it lies on the ground a little.
        far = half * w * (1 + 0.1 * Math.sin(v * 5 + u * 2)) + 0.42 * smooth(0.45, 0.95, w) * Math.sin(v * 9 + Math.sin(v * 4 + u) * 1.3 + (u > 0 ? 0 : 2)),
        // The ridge droops and turns towards the scarf. The near corners have been spread apart to let people through.
        turn = smooth(-0.08, 1, v),
        s = v * (l / 2) * (1.19 - 0.23 * w),
        up = Math.max(0, 1 - w / 0.88),
        rise = (high - 3.2 * turn) * up ** 1.3 * (1 + 0.1 * v * v) - 0.35 * Math.exp(-((w / 0.1) ** 2)),
        x = mix(cx + dx * s - dz * far * Math.sign(u), b[0] + 1.7 + u * 4.6, turn),
        z = mix(cz + dz * s + dx * far * Math.sign(u), b[1] + 1.75 + u * 3.55 - w * 0.45, turn),
        // Its foot lies down softly on whatever is there, and only the very hem goes under.
        y = mix(ground(x, z), ground(cx + dx * s, cz + dz * s), up * smooth(0.95, 0.5, w)) + rise + 0.16 * smooth(1, 0.8, w) - 0.36 * smooth(0.87, 1, w) + 0.16 * Math.sin(v * 7 + w * 3) * up * (1 - up);
      return [x, y, z];
    },
    lining = (u: number, v: number): P => { const [p, n] = [at(u, v), facing(at, u, v, 0.02, true)]; return [p[0] - n[0] * 0.09, p[1] - n[1] * 0.09, p[2] - n[2] * 0.09]; },
    us = [-1, -0.94, -0.88, -0.81, -0.73, -0.63, -0.5, -0.36, -0.2, -0.07, 0, 0.07, 0.2, 0.36, 0.5, 0.63, 0.73, 0.81, 0.88, 0.94, 1],
    vs = steps(-1, 1, 0.125),
    uv = (u: number, v: number): [number, number] => [(u * 7) / 2.6, (v * l) / 5.2],
    cloth: Coat = { tex: 'herringbone', solid: 'cloth', cell: 99 },
    lit = (u: number, v: number) => Math.exp(-((Math.abs(u) - 0.2) ** 2) / 0.24 - (v - 0.25) ** 2 * 0.5);
  // The lamp shows through it from outside; from inside it is a lampshade.
  skin(m, at, us, vs, cloth, { feel: 0.02, uv, sampled: true, flip: true, tint: (u, v) => blend(0xb88aa0, 0xffc4a0, lit(u, v)), glow: (u, v) => 0.1 + 0.42 * lit(u, v) });
  skin(m, lining, us, vs, { ...cloth, solid: false }, { sampled: true, uv, tint: (u, v) => blend(0xc86a6a, 0xffb888, lit(u, v)), glow: (u, v) => 0.16 + 0.6 * lit(u, v) });
  // Two drawn threads in the hem, with the darker one turned towards the light inside.
  for (const v of [-1, 1]) for (const d of [0.81, 0.87]) {
    const line = us.map((u): P => {
      const p = at(u, v * d), n = facing(at, u, v * d, 0.02, true);
      return [p[0] + n[0] * 0.024, p[1] + n[1] * 0.024, p[2] + n[2] * 0.024];
    });
    tube(m, line, d < 0.84 ? 0.044 : 0.083, deco({ tex: 'twist', tint: d < 0.84 ? 0xffddbc : 0x913854, uv: 0.8, glow: 0.23 }), { n: 5 });
  }
  // Its two edges.
  for (const v of [-1, 1]) {
    const edge = us.map((u) => at(u, v * 0.995));
    tube(m, edge, 0.12, deco({ tex: 'twist', tint: 0xf4d8c4, uv: 0.8, glow: 0.15 }), { n: 4, caps: false });
  }
  return at(0, 1);
}

/** A deep scalloped border, pulled taut at the ends. Each scallop has a sprig of three open stitches.
 * The high road is the very edge of the linen. From underneath one can follow it back to the climbing thread. */
function picot(m: Mason, a: P, b: P, n: number, drop: number) {
  const span = Math.hypot(b[0] - a[0], b[2] - a[2]),
    at = (u: number, v: number): P => {
      const t = u / n, wave = Math.sin(t * Math.PI), scallop = Math.sin(u * Math.PI) ** 2,
        sag = drop * (0.28 + 0.72 * wave) + (0.35 + 0.6 * wave) * scallop,
        bow = wave * (0.17 * Math.sin(u * 4.8) + v * 0.08) * (1 - v);
      return [mix(a[0], b[0], t) - (b[2] - a[2]) * bow / span, mix(a[1], b[1], t) - sag * (1 - v), mix(a[2], b[2], t) + (b[0] - a[0]) * bow / span];
    },
    edge = steps(0, n, 0.1),
    yarn = (tint: number) => deco({ tex: 'twist', uv: 0.75, tint, glow: 0.22 });
  skin(m, at, edge, [0, 0.09, 0.18, 0.24, 0.55, 1], { tex: 'twist', solid: 'cloth', double: true }, {
    uv: (u, v) => [u * span / n / 2.6, at(u, v)[1] / 2.6],
    tint: (u, v) => shade(v < 0.1 ? 0xe2c3c2 : v === 0.18 ? 0x965170 : blend(0xb5abd4, 0x565686, v), 0.9 + 0.1 * Math.cos(u * 4.8)),
    glow: (_, v) => 0.08 + 0.22 * (1 - v),
  });
  tube(m, edge.map((u) => at(u, 0)), 0.082, yarn(0xfce2ce), { n: 5 });
  for (let i = 0; i < n; i++) for (const s of [-1, 0, 1]) {
    const x = i + 0.5;
    tube(m, [at(x, 0.28), at(x + 0.12 * s - 0.06, 0.405), at(x + 0.2 * s, s ? 0.49 : 0.63), at(x + 0.12 * s + 0.06, 0.405), at(x, 0.28)], 0.049, yarn(0xffdbc8), { n: 4, caps: false, mitre: true });
  }
  return at;
}

export const firstfold: Shape = (m, r) => {
  outdoors(r);
  const up = awake(r);
  const main = track([[36.4, 26, -13.7], [27, 26, -12.4], [20.5, 24.4, -5], [24, 21.6, 5], [15, 18.4, 11.4], [4.4, 15, 8.6], [5, 12.2, -0.6], [-5, 9, -1.4], [-9, 6, 8.6], [-18, 3, 10], [-24.5, 1.3, 4.6], [-36.4, 0, -0.7]], 3),
    south = track([[-19, 2.8, 10], [-23, 2.1, 13.6], [-23.7, 2, 18.4]], 2.6),
    north = track([[-25.5, 1.2, 4], [-17, 1, -5], [-9, 0.3, -11.6], [-3.7, 0, -15], [-3.7, 0, -18.4]], 2.6),
    ways = [main, south, north],
    n = main.pts.length - 1,
    at = (f: number) => Math.round(f * n),
    // In pieces, as in the Hem, so that the ground between two laps leans from one to the other.
    laps = [[0, 0.27], [0.27, 0.45], [0.45, 0.64], [0.64, 1]].map(([a, b]) => track(main.pts.slice(at(a), at(b) + 1), 3, false)).concat(south, north),
    s = swell(r),
    ground = once((x: number, z: number) => {
      let [sum, w, near] = [0, 0, 99];
      for (const l of laps) {
        const q = l.at(x, z),
          off = Math.max(0, q.off - 1.4),
          f = 1 / (off + 0.05) ** 2.4;
        near = Math.min(near, off);
        sum += q.y * f;
        w += f;
      }
      // Level at the split in the north: it is five metres wide.
      return Math.max(0, sum / w + smooth(0, 3, near) * (s(x, z, 9) * 0.8 + 0.3 + 1.8 * smooth(6, 0, 18 - Math.abs(z)))) * (1 - smooth(4.6, 3.2, Math.abs(x + 3.7)) * smooth(-13, -16, z));
    }),
    off = once((x: number, z: number) => Math.min(...ways.map((q) => q.at(x, z).off))),
    pools = (up ? [...SPOTS, ...OUT] : SPOTS).map(([x, z, R]) => {
      const y = ground(x, z),
        t = (16.9 - z) / SUNWARD[2];
      return { x, y, z, R, hole: { u: -(x + SUNWARD[0] * t), v: y + SUNWARD[1] * t, r: R } };
    }),
    pool = (x: number, z: number) => pools.reduce((v, p) => Math.max(v, smooth(p.R * 1.7, p.R * 0.5, Math.hypot(x - p.x, z - p.z))), 0);
  land(m, r, ground, {
    step: 1.6,
    uv: 3.4,
    dry: true,
    coat: () => ({ tex: WOOL, solid: 'cloth', foot: 0 }),
    detail: (x, z) => pool(x, z) > 0.01 || Math.hypot(x + 27, z + 12) < 4 ? 2 : 1,
    soft: (x, z, y, lean) => {
      const on = smooth(2.9, 0.6, off(x, z)),
        p = pool(x, z) * smooth(1.5, 0.7, lean),
        lit = smooth(4.3, 0.4, Math.hypot(x + 27.5, (z + 12.4) * 0.9));
      if (lit > 0) return { tint: blend(up ? 0x908fc6 : 0x686b98, 0xffc18b, lit), glow: 0.06 + 0.45 * lit };
      // The further down, the less day.
      return { tint: blend(blend(blend(blend(DEEP, LINEN, 0.23 + (0.32 * y) / 26), DEEP, smooth(0.4, 1.6, lean) * 0.55), WORN, on * 0.8), DAY, p * 0.85), ...(up ? { tint: blend(blend(blend(0x5c5c98, 0xc8c0e4, 0.3 + (0.3 * y) / 26 + on * 0.3), 0x443c78, smooth(0.5, 1.8, lean) * 0.5), GOLD, smooth(0, 0.7, p) * 0.9) } : {}), glow: p * (up ? 0.75 : 0.4) + (up ? 0.04 + 0.09 * on : 0.085 * on) };
    },
  });
  // The same thread as in the Hem goes on, and where it goes there is a way.
  const free = (x: number, z: number) => Math.abs(x) < 34.6 && Math.abs(z) < 16.6;
  const lies = laid(r, ground, { step: 1.6 });
  // (At the north door it goes on over the sill.)
  doorstep(m, -3.7, 0, 2.5, -17, -18, lies, { tex: 'herringbone' }, { uv: 2.65, tint: (x) => blend(blend(DEEP, LINEN, 0.45), WORN, 0.62 * smooth(3.4, 0.8, Math.abs(x + 3.7))) });
  // Down the inner side of the way, but round the outside of the bend half way: there it goes by in front of whoever comes down to it.
  const seam = main.pts.map((p, i): P => {
    const [a, b] = [main.pts[Math.max(0, i - 1)], main.pts[Math.min(n, i + 1)]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      w = mix(1.5, -2.1, smooth(7.4, 3.6, Math.hypot(p[0] - 3.4, p[2] + 0.4)));
    return [p[0] + ((b[2] - a[2]) / l) * w, p[1], p[2] - ((b[0] - a[0]) / l) * w];
  });
  // The marking thread runs along a narrow tape. It wears pale between the stitches.
  const tape = (pts: P[], side: number) => {
    const fine = track(pts, 1).pts;
    let along = 0;
    const rows = fine.map(([x, , z], i) => {
      const a = fine[Math.max(0, i - 1)], b = fine[Math.min(i + 1, fine.length - 1)],
        dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz) || 1;
      along += Math.hypot(x - a[0], z - a[2]);
      return { x, z, dx: dx / len, dz: dz / len, along };
    });
    const face = (u: number, v: number): P => {
      const q = rows[v], w = u * 0.51 + side, x = q.x + w * q.dz, z = q.z - w * q.dx;
      return [x, lies(x, z) + 0.026 - 0.012 * u * u, z];
    };
    skin(m, face, [-1, -0.83, -0.72, 0, 0.72, 0.83, 1], rows.map((_, i) => i), deco({ tex: 'herringbone' }), {
      sampled: true, flip: true, uv: (u, v) => [u / 5.2, rows[v].along / 2.6],
      tint: (u) => Math.abs(u) === 0.83 ? 0x865976 : blend(0xe6c6b6, 0x9f8eb0, Math.abs(u)), glow: () => 0.11,
    });
  };
  tape(seam.map(([x, y, z]) => [Math.min(35.6, Math.max(-35.6, x)), y, z]), 0);
  tape(north.pts.filter(([x, , z]) => free(x, z)), 1.3);
  stitching(m, lies, seam, { side: 0, tint: 0xca7686, wide: 0.26, loose: [13, 40, 71], every: 2.4, free, cloth: blend(DEEP, LINEN, 0.72) });
  // (Lit, so that whoever comes in by the north sees where the next one is; and up on the ledge, for whoever comes out of the Hollow.)
  stitching(m, lies, north.pts, { side: 1.3, tint: 0xf48888, wide: 0.28, every: 2.4, free, glow: 0.29, cloth: blend(DEEP, LINEN, 0.72) });

  /* The two halves of it, and the ends. */
  const back: Coat = { tex: 'plain', tint: 0x2a2c48, solid: 'cloth', cell: 40 },
    sun = { u: 8, v: 27 },
    through = (u: number, v: number) => {
      const d = Math.hypot((u - sun.u) * 0.7, v - sun.v);
      // Round each of the new holes the cloth is thin, and the day is in it.
      const by = up ? pools.reduce((a, p) => Math.max(a, 0.85 * Math.exp(-((u - p.hole.u) ** 2 + (v - p.hole.v) ** 2) / 26)), 0) : 0;
      return Math.max(by, (0.6 * Math.exp(-((d / 7) ** 2)) + 0.7 * Math.exp(-((d / 17) ** 2)) + 0.12) * smooth(-2, 20, v));
    },
    high = (_: number, y: number) => (up ? blend(0x54549c, 0xffdcc4, smooth(1, 40, y) ** 1.1) : blend(0x343a6c, 0xc4c8ea, smooth(3, 44, y) ** 1.2)),
    more = up ? 0.12 : 0,
    half = { tex: WOOL, uv: 3.3, top: 47, over: ground, behind: back } as const;
  drapes(m, r, 'n', { ...half, own: ['mo-10'], tint: high, glow: (_, y) => 0.04 + more + 0.3 * smooth(12, 44, y), deep: 1.5, every: 1.9, rows: 6.6, nibbles: [[-24, 31, 0.4], [-22.6, 33, 0.24], [-9, 36, 0.45], [6, 30.6, 0.36], [7.2, 32, 0.2], [21, 34, 0.4], [14, 12, 0.3]] });
  const holes: Hole[] = [...pools.map((p) => p.hole), { u: -16, v: 38, r: 1.7 }, { u: 25, v: 35, r: 1.5 }],
    day = (tint: number, glow: number): Coat => ({ tex: 'plain', tint, glow, solid: false, cell: 99 });
  // The day itself behind each of them, close, so that nobody sees past its edge.
  for (const [i, h] of holes.entries()) {
    // (Each a little in front of the last: two of them can lie side by side. Not behind: there is the backing.)
    const z = 17.37 - i * 0.012;
    m.quad([h.r * 1.5 - h.u, h.v - h.r * 1.5, z], [-h.r * 1.5 - h.u, h.v - h.r * 1.5, z], [-h.r * 1.5 - h.u, h.v + h.r * 1.5, z], [h.r * 1.5 - h.u, h.v + h.r * 1.5, z], day(PEARL, 1.5));
  }
  const face = drapes(m, r, 's', {
    ...half,
    holes,
    tint: (u, v) => (up ? blend(blend(0x5c5494, 0xf0b8a4, through(u, v) * 1.6), GOLD, through(u, v) * 1.2 - 0.2) : blend(blend(0x363c72, 0xb0aed6, through(u, v) * 1.5), PEARL, through(u, v) * 1.15 - 0.2)),
    glow: (u, v) => mix(0.08 + more, 0.8, Math.min(1, through(u, v) * 1.4)),
    deep: 0.8,
    every: 1.4,
    rows: 2.3,
  });
  for (const side of ['e', 'w'] as const) drapes(m, r, side, { ...half, tint: high, glow: (_, y) => 0.04 + more + 0.26 * smooth(14, 44, y), deep: 1.2, every: 1.9, rows: 6.6 });
  // Where the two edges of it come together overhead, they don't quite.
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[30, 6, 1.9, 4.6], [13, 1, 1.7, 7], [-15, 2, 1.6, 7], [-32.9, 13.6, 1.2, 2.4], [-33.5, -8, 1.1, 2], [8, -9, 1.4, 6]],
    rent: Hole[] = [-29, -21, -13.4, -4, 4, 12.6, 21, 29].map((u, i) => ({ u, v: -2 + 2.4 * Math.sin(i * 2.1), r: 2.6 + (i % 3) * 0.7 })),
    roof = (x: number, z: number) => 41 + 5.4 * Math.exp(-((z + 2) ** 2) / 60) - trunks.reduce((a, [X, Z, , w]) => a + 2.4 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) + 0.6 * Math.sin(x * 0.5 + z * 0.3);
  r.ceiling(day(0xdce2f6, 1.3), { y: 47.9 });
  const shine = (x: number, z: number) => 0.14 + 0.5 * Math.exp(-((z + 2) ** 2) / 50) + 0.2 * smooth(20, 0, Math.hypot(x + 8, z - 17));
  eaten(m, steps(-35.7, 35.7, 3), steps(-17.7, 17.7, 2.9), (x, z) => [x, roof(x, z), z], (x, z) => outside(rent, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: (x, z) => blend(up ? 0x9c8cc4 : 0x6e78b8, up ? 0xfff0d8 : 0xd8d8ec, shine(x, z)), glow: (x, z) => shine(x, z) * 0.75 });
  // The ones near the bottom are nearly black there: what is lit beyond them is seen past them.
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.5, z, roof(x, z) + 0.3, waist, { crown, foot: 2.1, over: ground, lobes: 6, tex: WOOL, uv: 3.3, tint: (t) => (up ? blend(x < 0 ? 0x40407c : 0x545494, 0xf4d0c0, smooth(0.1, 1, t)) : blend(x < 0 ? 0x23264e : 0x3e4478, 0x9ca4d4, smooth(x < 0 ? 0.2 : 0.05, 1, t))), glow: (t) => more * 0.6 + 0.3 * smooth(0.6, 1, t) });

  // Whose it is.
  marking(m, r, face, 'BEST 12', -20.5, 31.4, 1, LOUD, 0.5);

  // Along the north half, one fold after another, to the candle. You see it all from the door.
  const run: P[][] = [[[24.5, 26, -15.4], [19, 25.3, -15.6], [13, 24.6, -15.4]], [[10.2, 24, -15.6], [4, 23.4, -15.4], [-1.6, 22.8, -15.6]], [[-4.6, 22.2, -15.5], [-10, 21.6, -15.4], [-15, 21, -15.6]], [[-18, 20.6, -15.5], [-25, 20, -15.4], [-28.5, 20, -15.6], [-31.7, 20, -14.8], [-35.2, 20, -15.6]]];
  // A double turn of the cloth under the high door. The outer lip looks down the valley.
  fell(m, [[-31.7, 19.98, -15.7], [-31.7, 19.98, -18]], 3.5, { thick: 0.8, coat: { tex: 'herringbone', tint: 0xb4bcdc, solid: 'cloth', uv: 2.65 } });
  const red = { side: 0, tint: 0xec929c, wide: 0.26, every: 2.2, glow: 0.35 };
  for (const pts of run) {
    fell(m, pts, 3.6, { coat: { tex: 'herringbone', tint: 0xb4bcdc, solid: 'cloth', uv: 2.65 }, under: { tex: 'herringbone', tint: 0x6c76a4, solid: 'cloth', uv: 2.65, cell: 5 } });
    // Six cut ends, turned under and overcast. Leave the jumping edge at the crease.
    for (const end of [0, pts.length - 1]) {
      if ((!end && pts === run[0]) || (end && pts === run[3])) continue;
      const [x, y, z] = pts[end], [ax, , az] = pts[end ? end - 1 : 1],
        angle = Math.atan2(az - z, x - ax);
      m.at(x, y - 0.53, z, angle, () => {
        const roll = deco({ tex: 'herringbone', tint: 0x949fc9, uv: 2.65, glow: 0.16 });
        tube(m, [[-0.28, 0, -1.76], [-0.06, 0, -1.41], [0, 0, 0], [-0.06, 0, 1.41], [-0.28, 0, 1.76]], (t) => 0.31 + 0.24 * Math.sin(Math.PI * t) ** 0.36, roll, { n: 10 });
        for (let i = -3; i <= 3; i++) {
          const h = i * 0.43, rad = 0.575 - 0.08 * (i / 3) ** 2;
          tube(m, steps(0, 1, 0.125).map((t): P => [
            -0.1 * Math.abs(i / 3) + rad * Math.sin(Math.PI * t), rad * Math.cos(Math.PI * t), h + 0.14 * t,
          ]), 0.049, deco({ tex: 'twist', tint: i ? 0xf2c0af : red.tint, glow: 0.36 }), { n: 5 });
        }
      });
    }
    const seam = track(pts, 1, false);
    const path: P[] = pts === run[3]
      ? [[-31.7, 20, -17.5], [-31.5, 20, -15.6], [-30.4, 20, -15], [-26, 20, -14.7], [-19, 20.5, -15.4]]
      : pts;
    stitching(m, (x, z) => seam.at(x, z).y, path, red);
  }
  for (const x of [17, 1.7, -11, -30]) {
    const y = ground(x, -15.6) - 0.5;
    gather(m, x, y, -15.8, (x > 10 ? 25 : x > -2 ? 23 : x > -16 ? 21.6 : 20) - 0.9, 0.95, { crown: 1.9, foot: 2, over: ground, tex: WOOL, uv: 3.3, tint: (t) => blend(0x3e4478, 0x7c84b8, t) });
  }
  for (const [i, pts] of run.entries()) {
    const [x, y, z] = pts[0], [X, Y, Z] = pts[i === 3 ? 2 : pts.length - 1];
    const edge = picot(m, [X, Y - 0.5, Z + 1.82], [x, y - 0.5, z + 1.82], i === 2 ? 3 : 4, [3.8, 5.6, 4.4, 3.3][i]);
    if (i === 1 || i === 3) {
      const [lx, ly, lz] = edge(i === 1 ? 2.5 : 1.5, 0);
      k.lanternPost(m, r, lx, ly, lz, { kind: 'hang', drop: ly - (i === 1 ? 14.6 : 5), power: 3.8, reach: 15 });
    }
  }
  // The first length still hangs from the line, high enough to walk beneath at the turn.
  const ends: [P, P] = [[23.5, 35, -17.45], [13, 34, 1]];
  m.bar(...ends, 0.16, deco({ tex: 'twist', tint: 0x987da0 }), 7);
  const lace = picot(m, ...ends, 6, 4.2);
  k.lanternPost(m, r, ...lace(1.5, 0), { kind: 'hang', drop: 2.85, power: 3.6, reach: 14 });
  // And from the bottom, up the thread. Each end of the lacing turns over the edge of the linen.
  const foot = lies(-27.4, -13.35);
  for (const x of [-27.93, -26.87]) {
    tube(m, [[x, foot - 0.1, -13.4], [x, 19.6, -13.4], [x, 20.55, -13.4], [x, 20.64, -13.55], [x, 20.05, -14.25], [x, 19.93, -14.43]], 0.063, deco({ tex: 'twist', tint: 0xedaf98, uv: 0.8, glow: 0.18 }), { n: 5 });
  }
  thread(m, -27.4, ground(-27.4, -13) + 0.2, 20.7, -13.35, 0, 0xe86752);
  // A light for the foot, another under the high hem. Both low enough to see from below.
  const toe = post(m, r, -29, lies(-29, -12.9), -12.9, { h: 2.7, yaw: 1.1, reach: 10, power: 5.2 });
  r.halo(...toe, 0xffaf64, 2.8, 0.7, 0.12);
  m.bar([-29.5, 19.8, -14.35], [-29.5, 19.8, -12.94], 0.068, deco({ tex: 'twist', tint: 0xffac6c }), 6);
  const highLight = k.lanternPost(m, r, -29.5, 19.8, -12.97, { kind: 'hang', drop: 2.6, reach: 13, power: 5.8 });
  r.halo(...highLight, 0xffac5c, 4.8, 0.88, 0.15);
  // A little of the rose lining of the Hollow has caught under the turn. Its loose corner points to the bed.
  const flap = (u: number, v: number): P => [-29.99 + u * 1.68 + v * 0.44, 19.97 - (1 - v) * (1.2 + 2.55 * (1 - u) ** 2), -13.55 + 0.23 * (1 - v) * Math.sin(7 * u + 3 * v) - v ** 8 * 0.62];
  skin(m, flap, steps(0, 1, 0.1), steps(0, 1, 0.125), deco({ tex: 'twist', double: true }), {
    uv: (u, v) => [u * 0.75, flap(u, v)[1] / 2.6], tint: (u, v) => v < 0.1 || u < 0.08 || u > 0.92 ? 0xffcd86 : 0xbc4949, glow: () => 0.34,
  });

  // Under the second jump the cloth has been drawn aside, five metres of it, and something quite different comes out from there.
  const REST = 15;
  for (const [pts, q] of [[[[-1.34, -18.1], [-1.2, -16.8], [-1.1, -15.2], [-0.6, -13.7], [0.5, -13], [2.6, -13.7], [4.4, -12.4], [6, -11.2], [8, -12.4], [9.8, -15], [11, -17.6]], -1], [[[-6.06, -18.1], [-6.2, -17], [-6.9, -16.2], [-8.4, -16.4], [-9.8, -17], [-11, -17.6]], 1]] as [[number, number][], number][]) {
    const hue = (v: number, f: number, u: number) => shade(blend(blend(DEEP, LINEN, 0.35 + 0.4 * v), 0xb88aa0, 0.5 * smooth(0.3, 0, u) * smooth(0.6, 0, v)), 0.72 + 0.42 * f),
      at = curtain(m, pts, {
      foot: (x, z) => ground(x, z) - 0.6,
      top: () => REST,
      flip: q > 0,
      deep: 0.6,
      tex: WOOL,
      uv: 4,
      // It falls back to the wall as it goes up, and above the opening its two edges come together.
      draw: (u, v, z) => [q * 2.7 * smooth(0.16, 0.5, v) * smooth(0.45, 0, u), (-17.5 - z) * smooth(0.1, 1, v) ** 1.3],
      tint: hue,
      glow: (v) => 0.04 + 0.05 * v,
    });
    rolled(m, at, 0.05, lies, { into: 1, side: -q, thick: 0.32, tint: (v) => hue(v, 0.8, 0), glow: (v) => 0.05 + 0.05 * v });
  }
  {
    // The end of a scarf. Its other end is a long way down.
    const rows = along([[-3.7, 0, -18.1], [-3.7, 0, -16.4], [-3.9, 0, -14.9]], 0.45, lies);
    knitted(m, rows, (j) => ((j + 4) % 6 < 2 ? CREAM : RASP), 0.4);
    fringe(m, rows, -1, lies, 1.2);
  }

  // Somebody's napkin, folded once and stood over the way north. There is a lamp in it, and it is the only warm thing as big as a house.
  const ridge = napkin(m, lies, [-12.6, -8.5], [-7, -12.9], 3.9, 7.6);

  /* Light. */
  for (const p of pools) r.mark('ray', p.x, p.y, p.z);
  for (const h of [rent[2], rent[5]]) {
    m.lamp(h.u, 90, h.v, 0xdce4f8, 150, 5);
    r.mark('fall', h.u, ground(h.u, h.v), h.v);
  }
  // Warm where people have been.
  post(m, r, 23.6, ground(23.6, -10.4), -10.4, { h: 3.4, reach: 18 });
  post(m, r, 11.6, ground(11.6, 13.6), 13.6, { h: 3.2, power: 2.6 });
  post(m, r, -20.4, ground(-20.4, 12.6), 12.6, { h: 3.2, reach: 18, power: 3.6 });
  post(m, r, -33, ground(-33, 2.2), 2.2, { h: 3.2, reach: 17, power: 3.4 });
  // In the napkin, nearer its far mouth: from the mushrooms one sees it at the end of the tent, and from the split it is what one goes home to.
  const flame = k.lanternPost(m, r, ...ridge, { kind: 'hang', drop: 2.4, reach: 17, power: 5.2 });
  r.halo(...flame, 0xffb468, 1.72, 0.46, 0.09);
  // The hoop of the shade catches the light, even from below the napkin.
  const [fx, fy, fz] = flame;
  m.lathe(fx, fy + 0.18, fz, [[0, 0.48], [0.07, 0.5], [0.22, 0.28], [0.29, 0.04]], 12,
    deco({ tex: 'iron', tint: 0xa95538, glow: 0.13 }));
  stitching(m, lies, [[-4.4, 0, -14.8], [-5.3, 0, -12.4], [-7.5, 0, -10.9], [-10.5, 0, -8.1], [-14, 0, -5.5]],
    { side: 0, tint: 0xffc98b, wide: 0.18, every: 1.7, glow: 0.57, free });
  k.lanternPost(m, r, -29.4, 20, -14.3, { kind: 'post', h: 3, reach: 18, power: 4.6 });
  m.lamp(-31.6, 21.5, -16.3, 0xff995d, 9, 4.8);
  m.lamp(33.4, 30, -13.4, 0xe4e0f8, 13, 1.7);
  m.lamp(-33.6, 3.6, -1, 0xf2e2e6, 12, 1.4);
  r.mist(-14, 0, 0, 44, 6, 34, up ? 0xc0a8d0 : 0x6c74b4, up ? 0.004 : 0.007);
  if (up) {
    // What day comes in low down, spread about; and those who are resting from it.
    m.lamp(-24, 9, 9, 0xffcc88, 26, 2.4);
    m.lamp(-18, 10, -6, 0xffc488, 24, 2);
    m.lamp(-2, 16, 2, 0xffd49c, 24, 1.6);
    for (const [x, y, z, s, yaw, open] of [[-10.8, 7.7, -9.95, 0.9, 0.7, 0.5], [-9.2, 7.5, -11.15, 0.7, 2.4, 0.8], [-19.2, 3.1, -7.2, 0.6, 1.2, 0.3], [-22.2, 2.2, -1.8, 0.5, 4, 0.7], [-12.6, 11.8, 0.6, 0.6, 2, 0.4], [-20.2, 6, 12.9, 0.4, 1, 0.9]]) wings(m, x, ground(x, z) * (y > 11 ? 0 : 1) + y, z, s, { yaw, open });
  }
  // Two of the lights at the bottom are mushrooms.
  for (const [x, z, w] of [[-19.4, -7.4, 2], [-22, -2, 1.4]]) {
    const y = ground(x, z);
    k.mushroom(m, r, x, y, z, w, { h: w * 1.64, lean: -0.22, yaw: 0, lit: 1.2, tint: 0xffbf57 });
    r.halo(x, y + w * 1.54, z - 0.31 * w, 0xffc956, w * 2.05, 0.67, 0.16);
  }

  /* What has been left. */
  for (const [x, z, w, tilt] of [[-16, 6.4, 2, 0.16], [29.4, 0.4, 1.7, 0.2]]) k.button(m, x, ground(x, z) + 0.06, z, w, { tilt, tint: 0xb8b0a4, yaw: x });
  for (const [x, z, w] of [[-20.6, -9.6, 0.9], [-19.6, -10.2, 0.6], [25.6, -9.4, 0.78]]) mothball(m, x, ground(x, z), z, w);
  hung(m, r, 3, 28, 38, roof, (_x, z) => z > -9);
  // A good look down from a button sewn to a trunk, higher than anybody jumps and too far from the ledge. Fall off that, and turn it into a flight.
  k.button(m, -13.2, 11.6, -0.2, 3, { thread: 0xd8486c });
  r.mark('mo-lint-1', -16, ground(-16, 6.4) + 0.48, 6.4);
  r.mark('den', -30, ground(-30, 8), 8);
  r.mark('lure', -11, ground(-11, -9.7), -9.7);
  r.mark('case', 14, ground(14, -11), -11);
  r.mark('case', -8, ground(-8, 13), 13);
  r.mark('moth', -30, 24, -12);
  r.mark('moth', 23.6, ground(23.6, -10.4) + 4, -9);
};
