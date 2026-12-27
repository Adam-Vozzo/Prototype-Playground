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
const SPOTS: [number, number, number][] = [[20.6, -5, 1.9], [4.8, 8.6, 1.7], [-5, -1.4, 1.5], [-9.4, 8, 1.3]],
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
        // To the north one side of it has been turned back a little: whoever comes home by there is to see the lamp.
        s = v * (l / 2) * (1.24 - 0.3 * w - (u < 0 ? 0.56 * smooth(-0.6, 1, v) * smooth(0.06, 0.34, w) : 0)),
        up = Math.max(0, 1 - w / 0.88),
        rise = high * up ** 1.3 * (1 + 0.1 * v * v) - 0.35 * Math.exp(-((w / 0.1) ** 2)),
        [x, z] = [cx + dx * s - dz * far * Math.sign(u), cz + dz * s + dx * far * Math.sign(u)],
        // Its foot lies down softly on whatever is there, and only the very hem goes under.
        y = mix(ground(x, z), ground(cx + dx * s, cz + dz * s), up * smooth(0.95, 0.5, w)) + rise + 0.16 * smooth(1, 0.8, w) - 0.4 * smooth(0.9, 1, w) + 0.16 * Math.sin(v * 7 + w * 3) * up * (1 - up);
      return [x, y, z];
    },
    lining = (u: number, v: number): P => { const [p, n] = [at(u, v), facing(at, u, v, 0.02, true)]; return [p[0] - n[0] * 0.09, p[1] - n[1] * 0.09, p[2] - n[2] * 0.09]; },
    us = [-1, -0.94, -0.88, -0.81, -0.73, -0.63, -0.5, -0.36, -0.2, -0.07, 0, 0.07, 0.2, 0.36, 0.5, 0.63, 0.73, 0.81, 0.88, 0.94, 1],
    vs = steps(-1, 1, 0.125),
    uv = (u: number, v: number): [number, number] => [(u * 7) / 2.6, (v * l) / 5.2],
    cloth: Coat = { tex: 'herringbone', solid: 'cloth', cell: 99 },
    lit = (u: number, v: number) => Math.exp(-((Math.abs(u) - 0.2) ** 2) / 0.24 - (v - 0.25) ** 2 * 0.5);
  // The lamp shows through it from outside; from inside it is a lampshade.
  skin(m, at, us, vs, cloth, { feel: 0.02, uv, flip: true, tint: (u, v) => blend(0xb88aa0, 0xffc4a0, lit(u, v)), glow: (u, v) => 0.1 + 0.42 * lit(u, v) });
  skin(m, lining, us, vs, { ...cloth, solid: false }, { feel: 0.02, uv, tint: (u, v) => blend(0xc86a6a, 0xffb888, lit(u, v)), glow: (u, v) => 0.16 + 0.6 * lit(u, v) });
  // Its edge, hemmed in red, both ends.
  for (const v of [-1, 1]) {
    const edge = us.map((u) => at(u, v * 0.995));
    tube(m, edge, 0.12, deco({ tex: 'twist', tint: 0xf4d8c4, uv: 0.8, glow: 0.15 }), { n: 4, caps: false });
  }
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
    uv: 1.7,
    dry: true,
    coat: () => ({ tex: 'herringbone', solid: 'cloth', foot: 0 }),
    soft: (x, z, y, lean) => {
      const on = smooth(3.4, 0.8, off(x, z)),
        p = pool(x, z) * smooth(1.5, 0.7, lean);
      // The further down, the less day.
      return { tint: blend(blend(blend(blend(DEEP, LINEN, 0.45 + (0.4 * y) / 26), DEEP, smooth(0.4, 1.6, lean) * 0.55), WORN, on * 0.62), DAY, p * 0.85), ...(up ? { tint: blend(blend(blend(0x5c5c98, 0xc8c0e4, 0.3 + (0.3 * y) / 26 + on * 0.3), 0x443c78, smooth(0.5, 1.8, lean) * 0.5), GOLD, smooth(0, 0.7, p) * 0.9) } : {}), glow: p * (up ? 0.75 : 0.4) + (up ? 0.04 + 0.05 * on : 0) };
    },
  });
  // The same thread as in the Hem goes on, and where it goes there is a way.
  const free = (x: number, z: number) => Math.abs(x) < 34.6 && Math.abs(z) < 16.6;
  const lies = laid(r, ground, { step: 1.6 });
  // (At the north door it goes on over the sill.)
  doorstep(m, -3.7, 0, 2.5, -17, -18, lies, { tex: 'herringbone' }, { uv: 1.7, tint: (x) => blend(blend(DEEP, LINEN, 0.45), WORN, 0.62 * smooth(3.4, 0.8, Math.abs(x + 3.7))) });
  // Down the inner side of the way, but round the outside of the bend half way: there it goes by in front of whoever comes down to it.
  const seam = main.pts.map((p, i): P => {
    const [a, b] = [main.pts[Math.max(0, i - 1)], main.pts[Math.min(n, i + 1)]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      w = mix(1.5, -2.1, smooth(7.4, 3.6, Math.hypot(p[0] - 3.4, p[2] + 0.4)));
    return [p[0] + ((b[2] - a[2]) / l) * w, p[1], p[2] - ((b[0] - a[0]) / l) * w];
  });
  stitching(m, lies, seam, { side: 0, tint: 0xd896a6, loose: [13, 40, 71], every: 2.4, free, cloth: blend(DEEP, LINEN, 0.72) });
  // (Lit, so that whoever comes in by the north sees where the next one is; and up on the ledge, for whoever comes out of the Hollow.)
  stitching(m, lies, north.pts, { side: 1.3, tint: LOUD, every: 2.4, free, glow: 0.42, cloth: blend(DEEP, LINEN, 0.72) });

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
    half = { tex: WOOL, uv: 4, top: 47, over: ground, behind: back } as const;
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
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[30, 6, 1.9, 4.6], [13, 1, 1.7, 7], [-15, 2, 1.6, 7], [-32.9, 14, 1.2, 2.5], [-34.5, -8, 1.1, 2.8], [8, -9, 1.4, 6]],
    rent: Hole[] = [-29, -21, -13.4, -4, 4, 12.6, 21, 29].map((u, i) => ({ u, v: -2 + 2.4 * Math.sin(i * 2.1), r: 2.6 + (i % 3) * 0.7 })),
    roof = (x: number, z: number) => 41 + 5.4 * Math.exp(-((z + 2) ** 2) / 60) - trunks.reduce((a, [X, Z, , w]) => a + 2.4 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) + 0.6 * Math.sin(x * 0.5 + z * 0.3);
  r.ceiling(day(0xdce2f6, 1.3), { y: 47.9 });
  const shine = (x: number, z: number) => 0.14 + 0.5 * Math.exp(-((z + 2) ** 2) / 50) + 0.2 * smooth(20, 0, Math.hypot(x + 8, z - 17));
  eaten(m, steps(-35.7, 35.7, 3), steps(-17.7, 17.7, 2.9), (x, z) => [x, roof(x, z), z], (x, z) => outside(rent, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: (x, z) => blend(up ? 0x9c8cc4 : 0x6e78b8, up ? 0xfff0d8 : 0xd8d8ec, shine(x, z)), glow: (x, z) => shine(x, z) * 0.75 });
  // The ones near the bottom are nearly black there: what is lit beyond them is seen past them.
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.5, z, roof(x, z) + 0.3, waist, { crown, foot: 2.1, over: ground, lobes: 6, tex: WOOL, uv: 4, tint: (t) => (up ? blend(x < 0 ? 0x40407c : 0x545494, 0xf4d0c0, smooth(0.1, 1, t)) : blend(x < 0 ? 0x23264e : 0x3e4478, 0x9ca4d4, smooth(x < 0 ? 0.2 : 0.05, 1, t))), glow: (t) => more * 0.6 + 0.3 * smooth(0.6, 1, t) });

  // Whose it is.
  marking(m, r, face, 'BEST 12', -20.5, 31.4, 1, LOUD, 0.5);

  // Along the north half, one fold after another, to the candle. You see it all from the door.
  const run: P[][] = [[[24.5, 26, -15.4], [19, 25.3, -15.6], [13, 24.6, -15.4]], [[10.2, 24, -15.6], [4, 23.4, -15.4], [-1.6, 22.8, -15.6]], [[-4.6, 22.2, -15.5], [-10, 21.6, -15.4], [-15, 21, -15.6]], [[-18, 20.6, -15.5], [-25, 20, -15.4], [-28.5, 20, -15.6], [-31.7, 20, -14.8], [-35.2, 20, -15.6]]];
  // A double turn of the cloth under the high door. The outer lip looks down the valley.
  fell(m, [[-31.7, 19.98, -15.7], [-31.7, 19.98, -18]], 3.5, { thick: 0.8, coat: { tex: 'herringbone', tint: 0xb4bcdc, solid: 'cloth', uv: 1.7 } });
  const red = { side: 0, tint: LOUD, every: 2.2, glow: 0.42 };
  for (const pts of run) {
    fell(m, pts, 3.6, { coat: { tex: 'herringbone', tint: 0xb4bcdc, solid: 'cloth', uv: 1.7 }, under: { tex: 'herringbone', tint: 0x6c76a4, solid: 'cloth', uv: 1.7, cell: 5 } });
    const seam = track(pts, 1, false);
    const path: P[] = pts === run[3]
      ? [[-31.7, 20, -17.5], [-31.7, 20, -14.7], [-30.4, 20, -14.2], [-26, 20, -14.7], [-19, 20.5, -15.4]]
      : pts;
    stitching(m, (x, z) => seam.at(x, z).y, path, red);
  }
  for (const x of [17, 1.7, -11, -30]) {
    const y = ground(x, -15.6) - 0.5;
    gather(m, x, y, -15.8, (x > 10 ? 25 : x > -2 ? 23 : x > -16 ? 21.6 : 20) - 0.9, 0.95, { crown: 1.9, foot: 2, over: ground, tex: WOOL, uv: 4, tint: (t) => blend(0x3e4478, 0x7c84b8, t) });
  }
  // And from the bottom, up the thread.
  thread(m, -27.4, ground(-27.4, -13) + 0.2, 20.7, -13.35, 0);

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
  napkin(m, lies, [-12.6, -8.5], [-7, -12.9], 3.7, 7.6);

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
  k.lanternPost(m, r, -7.44, ground(-7.44, -12.55) + 7.5, -12.55, { kind: 'hang', drop: 3.8, reach: 21, power: 4 });
  r.halo(-7.44, ground(-7.44, -12.55) + 3.5, -12.55, 0xffb468, 4.4, 0.8, 0.1);
  k.lanternPost(m, r, -29.4, 20, -16.6, { kind: 'post', h: 3, reach: 18, power: 2.8 });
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
  for (const [x, z, w] of [[-19.4, -7.4, 2], [-22, -2, 1.4]]) k.mushroom(m, r, x, ground(x, z), z, w, {});

  /* What has been left. */
  for (const [x, z, w, tilt] of [[-16, 6.4, 2, 0.16], [29.4, 0.4, 1.7, 0.2]]) k.button(m, x, ground(x, z) + 0.06, z, w, { tilt, tint: 0xb8b0a4, yaw: x });
  for (const [x, z, w] of [[-20.6, -9.6, 0.9], [-19.6, -10.2, 0.6], [25.6, -9.4, 0.6]]) mothball(m, x, ground(x, z), z, w);
  hung(m, r, 3, 28, 38, roof, (_x, z) => z > -9);
  // Somebody's lint, on a button sewn to a trunk, higher than anybody jumps and too far from the ledge. Fall off that, and turn it into a flight.
  k.button(m, -13.2, 11.6, -0.2, 3, { thread: 0xd8486c });
  r.mark('mo-lint-1', -13, 12.1, -0.5);
  r.mark('den', -30, ground(-30, 8), 8);
  r.mark('lure', -11, ground(-11, -9.7), -9.7);
  r.mark('case', 14, ground(14, -11), -11);
  r.mark('case', -8, ground(-8, 13), 13);
  r.mark('moth', -30, 24, -12);
  r.mark('moth', 23.6, ground(23.6, -10.4) + 4, -9);
};
