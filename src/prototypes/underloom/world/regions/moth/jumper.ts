/**
 * The Case-Makers: somebody's thick white jumper, thrown down, and on the lap of it a village. It looks as if it had snowed. The houses are what the
 * grubs could find, one window lit in each; and on the wall behind them, where the elbow went through, somebody has darned it in green.
 */
import type { Shape } from '../../types';
import { blend, drapes, eaten, gather, laid, once, outside, plate, skin, steps, stitching, WOOL, type Hole } from './coats';
import { awake, cased, chimney, deco, draped, glimmer, k, keep, land, mix, outdoors, post, shade, shine, smooth, spline, strand, swell, tau, track, tube, type Coat, type P } from './wood';

const SNOW = 0xfffaf4,
  SHADE = 0x8c84b8,
  DEEP = 0x5a5088;
/** What a place to climb is lined with, here and all the way up the shaft. */
export const CLIMB = 0x18b880;
/** The darn: where on the wall, and how far it goes each way. */
const DARN = { x: -5.4, y: 15.15, rx: 4.7, ry: 2.85 };

/** Two strands going up a wall round one another, `w` from the middle of one to the middle of the plait. Build it in a frame whose z looks into the room. */
function cable(m: Parameters<Shape>[0], x: number, y0: number, y1: number, z: number, w: number, tint: (y: number) => number, darn = false) {
  const every = w * (darn ? 0.62 : 1.15),
    ys = steps(y0, y1, every);
  for (const e of [0, Math.PI]) {
    const at = (y: number): P => [x + Math.sin((y / (w * 7.6)) * tau + e) * w, y, z + Math.cos((y / (w * 7.6)) * tau + e) * w * 0.4];
    tube(m, ys.map(at), () => w * 0.86, { tex: 'stockinet', tint: darn && e ? CLIMB : tint((y0 + y1) / 2), uv: 2, glow: darn && e ? 0.32 : 0.03, solid: darn ? 'cloth' : false }, { n: darn ? 8 : 5, caps: false });
  }
}

/** A button off something large, laid flat. */
const dish = (m: Parameters<Shape>[0], x: number, y: number, z: number, R: number, n: number) =>
  m.lathe(x, y, z, [[0, R * 0.9], [R * 0.08, R], [R * 0.2, R * 0.94], [R * 0.14, R * 0.8]], 12, deco({ tex: 'buttonhorn', uv: 1.6, tint: [0xd88a64, 0x86aabc, 0xe4c090][n % 3] }));
/** Jumpers somebody has folded and put on a pile, no two alike: its top at (x, y, z). Each is a sleeve's width thick and doubled over, so its side has two rounds. */
function folded(m: Parameters<Shape>[0], x: number, y: number, z: number, w: number, d: number, foot: number, n0: number) {
  const n = Math.max(1, Math.round((y - foot) / 0.86)),
    t = (y - foot) / n,
    N = 12,
    // A square with its corners slept on, `e` metres in.
    rim = (a: number, e: number): [number, number] => {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return [Math.sign(c) * Math.abs(c) ** 0.42 * (w / 2 - e), Math.sign(s) * Math.abs(s) ** 0.42 * (d / 2 - e)];
    },
    // Up its side: the lower half, the crease, the upper half, and in over the top.
    side: [number, number][] = [[0, 0.3], [0.12, 0.05], [0.36, 0.05], [0.49, 0.24], [0.62, 0.03], [0.86, 0.03], [1, 0.26]];
  m.clip(x, foot, z, w - 0.3, y - foot, d - 0.3, 'cloth');
  for (let i = 0; i < n; i++) {
    const own = n0 * 3 + i,
      tint = [0xf6f0f4, 0xf0b8b8, 0xc4d0f0, 0xf4dcb4, 0xd8c4e8, 0xf8f4ee, 0xb8d8d4][own % 7],
      cuff = own % 3 === 1,
      top = i === n - 1,
      Y = foot + i * t;
    m.at(x + 0.09 * Math.sin(own * 2.3) * (top ? 0.3 : 1), Y, z + 0.09 * Math.cos(own * 1.7) * (top ? 0.3 : 1), 0.06 * Math.sin(own * 5.1) * (top ? 0.3 : 1), () => {
      const at = (u: number, v: number): P => {
        const j = Math.max(0, Math.min(side.length - 2, Math.floor(v))),
          [h, e] = [mix(side[j][0], side[j + 1][0], v - j), mix(side[j][1], side[j + 1][1], v - j)],
          [X, Z] = rim(-u, e + 0.05 * Math.sin(u * 3 + own));
        return [X, h * t, Z];
      };
      skin(m, at, steps(0, tau, tau / N), side.map((_, j) => j), { tex: cuff ? 'corduroy' : 'stockinet', solid: false }, {
        feel: 0.2,
        uv: (u, v) => [(u * (w + d)) / 3 / 1.6, side[v][0] * t * 0.7],
        tint: (_u, v) => shade(blend(tint, SHADE, 0.1), v === 3 ? 0.42 : v === 0 || v === 6 ? 0.62 : v === 1 || v === 4 ? 0.88 : 1),
        glow: () => 0.05,
      });
      if (!top && i) return;
      // Its top, and the neck of it: a rolled collar with the dark in it, and a sleeve laid across that has slid off over the front.
      m.poly(Array.from({ length: N }, (_, k) => ((q): P => [q[0], t - 0.005, q[1]])(rim((-k / N) * tau, 0.24))), { tex: 'stockinet', tint: shade(tint, 0.94), solid: false, cell: 99, uv: 1.6, glow: 0.05 });
      if (!top) return;
      const wool = deco({ tex: 'stockinet', tint: shade(tint, 0.86), uv: 1.6, glow: 0.05 }),
        rib = deco({ tex: 'corduroy', tint: n0 ? [0xe88878, 0x7898c8, 0xd8a058][n0 % 3] : CLIMB, uv: 1, glow: n0 ? 0.08 : 0.5 }),
        k = n0 % 2 ? 1 : -1,
        ring = (R: number, up: number) => Array.from({ length: 13 }, (_, q): P => [Math.cos((q / 12) * tau) * R - k * 0.5, t + up, Math.sin((q / 12) * tau) * R * 0.62 - d * 0.24]);
      tube(m, ring(0.5, 0.05), () => 0.085, rib, { n: 6, caps: false });
      m.poly(ring(0.46, 0.012).slice(0, 12).reverse(), deco({ tex: 'plain', tint: 0x4a3c60 }));
      const arm = spline([[-k * w * 0.36, t + 0.05, d * 0.06], [k * w * 0.1, t + 0.07, d * 0.12], [k * w * 0.3, t + 0.07, d * 0.26], [k * w * 0.34, t + 0.04, d * 0.46], [k * w * 0.34, t - 0.3, d * 0.55], [k * w * 0.33, t - 0.8, d * 0.54]], 12);
      tube(m, arm, (q) => 0.15 + 0.05 * Math.sin(q * 9), wool, { n: 7, caps: false });
      const e = arm[arm.length - 1];
      tube(m, [e, [e[0], e[1] - 0.12, e[2]], [e[0], e[1] - 0.42, e[2] - 0.01]], () => 0.19, rib, { n: 7 });
    });
  }
}
/** A ball of the wool it was darned with, as they rolled it in here, `R` thick; a needle through it, and its end leads to where it was used. */
function ball(m: Parameters<Shape>[0], x: number, y: number, z: number, R: number) {
  m.lathe(x, y, z, [[0, R * 0.36], [R * 0.2, R * 0.72], [R * 0.6, R * 0.94], [R, R * 0.98], [R * 1.4, R * 0.94], [R * 1.8, R * 0.72], [R * 2, R * 0.36], [R * 2.06, 0.02]], 16, { tex: 'twist', tint: shade(CLIMB, 0.7), solid: 'cloth', uv: 0.8, cell: 99, glow: 0.12 }, false);
  // Wound round and round, a few turns one way and then a few another over those.
  for (const [i, [tilt, yaw]] of ([[1.25, 0.2], [0.45, 1.7], [1.15, 2.6]] as const).entries())
    for (let j = -3; j <= 3; j++) {
      const off = j * R * 0.15,
        r = Math.sqrt(R * R - off * off) * (0.95 + i * 0.075),
        half = R * 0.082,
        // Only the outside of each strand: nobody sees the other.
        at = (u: number, a: number): P => {
          const [e, l] = [off + 0.03 * Math.sin(a * 3 + j) + (u - 1) * half, r + (u === 1 ? half : 0)],
            [p, w] = [Math.cos(a) * l, Math.sin(a) * l],
            [Y, Z] = [e * Math.cos(tilt) - w * Math.sin(tilt), e * Math.sin(tilt) + w * Math.cos(tilt)];
          return [x + p * Math.cos(yaw) + Z * Math.sin(yaw), y + R + Y, z - p * Math.sin(yaw) + Z * Math.cos(yaw)];
        },
        t = shade(CLIMB, 0.92 + 0.1 * ((i * 2 + j + 9) % 3));
      skin(m, at, [0, 1, 2], steps(0, tau, tau / 20), { tex: 'twist', solid: false }, { feel: 0.1, uv: (u, a) => [u * 0.5, (a * R) / 1.2], tint: (u) => shade(t, u === 1 ? 1.1 : 0.7), glow: (u) => (u === 1 ? 0.28 : 0.16) });
    }
}

export const casemakers: Shape = (m, r) => {
  outdoors(r);
  const down = track([[18.4, 24, 9.3], [15.6, 23.6, 9.7], [11, 22.2, 12], [4, 20, 12.8], [-5, 17.6, 11.8], [-11.6, 15, 6.4], [-9, 12.6, 0], [-3, 12, 0.6]], 3),
    s = swell(r),
    lap = (x: number, z: number) => smooth(11, 8, Math.hypot((x - 2) * 0.8, z + 0.6)),
    raw = draped([down], (x, z) => s(x, z, 8) * 0.6, 2.4),
    off = once((x, z) => down.at(x, z).off),
    // From the way it falls off towards the lap, so that whoever comes in has the whole street below them.
    ground = once((x, z) => {
      const y = mix(raw(x, z), 12 + 0.5 * (1 + s(x, z, 5)) * (1 - lap(x, z)), Math.max(lap(x, z) * keep(down, x, z, 12), smooth(1.3, 4.8, off(x, z)) * smooth(11.4, 7.8, z)));
      return Math.min(y, 12 + 20 * smooth(-3.6, 3, z));
    });
  land(m, r, ground, {
    step: 1.25,
    uv: 3.1,
    z: [-7.6, 15.45],
    dry: true,
    coat: (x, z) => ({ tex: off(x, z) < 2.9 || z < -3 ? 'corduroy' : 'stockinet', solid: 'cloth', foot: 0 }),
    detail: (x, z) => Math.hypot(x + 1.4, z + 5.6) < 4.8 ? 3 : 1,
    soft: (x, z, _y, lean) => {
      const on = smooth(2.4, 0.8, off(x, z)),
        low = smooth(9, 3, Math.hypot(x - 3, z - 1)),
        sun = smooth(4.6, 0.48, Math.hypot(x + 1.5, (z + 5.6) * 1.32));
      if (sun > 0) return { tint: blend(blend(SNOW, 0xffd8b0, low * 0.45), 0xffe5a4, sun), glow: 0.05 + low * 0.1 + sun * 0.62 };
      return { tint: blend(blend(blend(SNOW, SHADE, smooth(0.35, 1.5, lean) * 0.75 + 0.12), 0xffffff, on * 0.4), 0xffd8b0, low * 0.45), glow: 0.05 + low * 0.1 };
    },
  });
  // The way down has been trodden, and marked with the wool that was left over.
  stitching(m, laid(r, ground, { step: 1.25, z: [-7.6, 15.45] }), down.pts.filter((p) => p[0] < 13.6 && p[2] > 0.8), { side: 1.5, tint: CLIMB, wide: 0.3, every: 2.4, glow: 0.16, hole: 0x4a4070 });

  /* The wall behind the street: the body of it, folded over at the top, in ribs. Behind that a slot goes down to the way on. */
  const body: Coat = { tex: 'stockinet', tint: 0xccc4dc, solid: 'cloth', cell: 6 },
    darned = (x: number, y: number) => 1 - Math.hypot((x - DARN.x) / DARN.rx, (y - DARN.y) / DARN.ry);
  m.box(-8, 0, -8.2, 19.4, 18.2, 1.2, body);
  m.box(9.6, 0, -8.2, 15.8, 24.4, 1.2, body);
  for (const [x0, x1, top] of [[-17.6, 1.7, 18.2], [1.7, 17.4, 24.4]] as const) {
    skin(m, (x, y) => [x, y, -7.555 + 0.3 * (1 - Math.abs(Math.sin(x * 1.05))) * smooth(-0.1, -0.5, darned(x, y)) * smooth(top, top - 1, y)], steps(x0, x1, 0.75), steps(11.2, top, 1.15), { tex: 'stockinet', solid: false }, {
      feel: 0.05,
      uv: (x, y) => [x / 2, y / 2],
      tint: (x, y) => blend(blend(SHADE, SNOW, 0.5 + 0.5 * (1 - Math.abs(Math.sin(x * 1.05)))), DEEP, smooth(top - 1, top - 6, y) * 0.16),
      glow: () => 0.05,
    });
    tube(m, [[x0, top - 0.44, -7.5], [(x0 + x1) / 2, top - 0.42, -7.44], [x1, top - 0.44, -7.5]], () => 0.46, deco({ tex: 'corduroy', tint: SNOW, uv: 1.6, glow: 0.06 }), { n: 8 });
  }
  // Two of its cables stand out of the wall like a chimney somebody has cut open.
  for (const x of [-7.2, -3.6]) {
    const top = x < -5 ? 20.8 : 19.6;
    // In the mouth of the flue the inner edge is straight and the two long faces are flat.
    // The same piece of knitting goes round each end and doubles over the lip.
    const rings = [[11.4, 1], [13.6, 1], [16.6, 1], [18.25, 1], [top - 0.36, 1], [top, 0.91], [top + 0.19, 0.66], [top + 0.28, 0.24], [top + 0.3, 0]],
      // Each of the two round ends has a stitch at either end of its arc.
      arc = steps(0, Math.PI, Math.PI / 8),
      rim = [...arc.map((a) => [a - Math.PI / 2, 0.77, a]), ...arc.map((a) => [a + Math.PI / 2, -0.94, a + Math.PI + 2.85]), [-Math.PI / 2, 0.77, 4 * Math.PI]],
      turn = (j: number, i: number): P => {
        const [y, width] = rings[i], [t, d] = rim[j];
        return [x + 0.55 * Math.sin(t) * width, y, -6.49 + (d + 0.5 * Math.cos(t)) * width];
      };
    skin(m, turn, rim.map((_, j) => j), rings.map((_, j) => j), { tex: 'corduroy', solid: 'cloth' }, {
      sampled: true,
      uv: (j, i) => [rim[j][2] / (Math.PI * 4 / 3), rings[i][0] / 2.4],
      tint: (j, i) => blend(0xafa2d2, SNOW, i >= 4 ? 0.94 : 0.36 + 0.18 * Math.cos(6 * rim[j][0])),
      glow: (_, i) => i >= 4 ? 0.26 : 0.06,
    });
    cable(m, x, 11.2, top - 0.24, -5.36, 0.46, (y) => blend(SNOW, SHADE, smooth(14, 11, y) * 0.5), true);
    // A few loops turned over the crown, visible from both landings.
    for (const s of [-1, 1]) {
      const edge = x + s * 0.24;
      tube(m, spline([[edge, top - 0.45, -5.43], [edge, top, -5.41], [edge, top + 0.32, -6.44], [edge, top + 0.07, -7.66], [edge, top - 0.73, -7.94], [edge, top - 1, -7.65]], 18), 0.104, deco({ tex: 'twist', tint: s === 1 ? CLIMB : 0xffdeb1, glow: 0.32 }), { n: 6, caps: false });
    }
  }
  chimney(m, [-6.65, 12, -6.3], [-4.15, 12, -6.3], 6.4, true);
  for (const [x, t] of [[-14, 18], [-10.9, 18], [0.4, 18], [5.4, 24.2], [9.4, 24.2], [13.6, 24.2]] as const) cable(m, x, 11, t - 0.6, -7.2, 0.6, (y) => blend(SNOW, SHADE, 0.2 + 0.5 * smooth(15, 11, y)));
  // The darn, over and under.
  const q = 0.56;
  for (let i = -8; i <= 8; i++)
    for (let j = -6; j <= 6; j++) {
      const [x, y] = [DARN.x + i * q, DARN.y + j * q];
      if (darned(x, y) < 0.06 + 0.05 * Math.sin(i * 5 + j * 3)) continue;
      const over = (i + j) % 2 === 0,
        z = -7.5 + (over ? 0.1 : 0.06),
        [a, b] = over ? [q * 0.56, q * 0.4] : [q * 0.4, q * 0.56],
        n: P[] = over ? [[-0.5, 0, 0.86], [0.5, 0, 0.86], [0.5, 0, 0.86], [-0.5, 0, 0.86]] : [[0, -0.5, 0.86], [0, -0.5, 0.86], [0, 0.5, 0.86], [0, 0.5, 0.86]];
      const t = shade(CLIMB, over ? 1.12 : 0.74);
      m.quad([x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z], { tex: 'twist', tint: t, solid: false, cell: 99 }, over ? [[0, 0], [0.5, 0], [0.5, 1], [0, 1]].map(([u, v]) => [v * 0.5, u]) as [number, number][] : [[0, 0], [0.5, 0], [0.5, 1], [0, 1]], { nor: n, tint: [t, t, t, t], glow: [0.34, 0.34, 0.34, 0.34] });
    }
  skin(m, (a, d) => [DARN.x - Math.cos(a) * DARN.rx * 1.04 * d, DARN.y + Math.sin(a) * DARN.ry * 1.04 * d, -7.52], steps(0, tau, tau / 20), [0.01, 1], { tex: 'plain', solid: false }, { uv: (a, d) => [a, d], tint: () => 0x0c5a44, glow: () => 0.2 });

  // This is the first wall. The grub goes up inside a border of split wool, like the two sides of a buttonhole.
  for (const s of [-1, 1]) {
    const side = -5.4 + s * 1.08;
    tube(m, spline([[side + 0.3 * s, 12, -6], [side, 12.4, -7.23], [side - 0.18 * s, 13.4, -7.29], [side, 15.3, -7.28], [side - 0.25 * s, 17, -7.23], [-5.4 + s * 0.33, 17.86, -7.08]], 20), 0.086, deco({ tex: 'twist', tint: 0x99ffce, glow: 0.52, uv: 0.65 }), { n: 6 });
  }
  // The wool runs over the rib and bites into the reverse. It shows above the climber's hands.
  for (const x of [-6.05, -5.4, -4.75]) {
    const loop: P[] = [[x, 17, -7.59], [x, 17.22, -7.28], [x, 17.78, -6.96], [x, 18.23, -7.34], [x, 18.26, -8.5], [x, 18.13, -8.84], [x, 17.55, -8.87], [x, 17.35, -8.7]];
    tube(m, spline(loop, 18), 0.12, deco({ tex: 'twist', uv: 0.55, tint: CLIMB, glow: 0.35 }), { n: 6, caps: false });
  }

  // A soft roll over the cut edge. The broad pale stripe turns down on the other side.
  tube(m, [[-17.6, 17.84, -8.52], [-9.4, 17.83, -8.55], [-5.4, 17.84, -8.58], [1.68, 17.82, -8.54]], 0.385, deco({ tex: 'corduroy', tint: 0xecd6b4, uv: 2.4 }), { n: 12, smooth: true });
  for (const x of [-7.89, -6.3, -4.5, -2.89]) {
    tube(m, spline([[x, 17.26, -7.56], [x, 17.8, -6.93], [x, 18.25, -7.38], [x, 18.27, -8.39], [x, 18.08, -8.89], [x, 17.34, -8.98], [x, 16.8, -8.69]], 20), 0.068, deco({ tex: 'twist', tint: 0xffce83, uv: 0.6, glow: 0.34 }), { n: 6, caps: false });
  }
  /* Behind it: down, fold by fold, or up again. */
  r.floor({ tex: 'stockinet', tint: 0xc0b8d8, solid: 'cloth', cell: 3 }, { y: 0.02 });
  for (let i = 0; i < 10; i++) {
    // (The first two stand the other way about, so that from the door one sees the first of them, and its cuff.)
    const [x, y, z] = [14.6 - i * 2.9, 1.7 + i * 1.72, i === 0 ? -13.3 : i === 1 ? -11.2 : -10.9 - (i % 2) * 2.2],
      foot = i < 3 ? 0 : y - 1.72;
    if (i) folded(m, x - (i === 2 ? 0.4 : 0), y, z, 2.7, 3.1, foot, i);
    else m.at(x, 0, z, -Math.PI / 2, () => folded(m, 0, y, 0, 3.1, 2.7, foot, i));
    if (!foot) continue;
    // The upper ones lie on buttons that hang by their thread, like scales.
    dish(m, x, foot - 0.36, z, 1.9, i);
    // Each hangs in a sling of thread, and one sees it go up from there.
    tube(m, [[x - 1.98, 31, z], [x - 1.98, foot - 0.2, z], [x - 1.3, foot - 0.44, z], [x + 1.3, foot - 0.44, z], [x + 1.98, foot - 0.2, z], [x + 1.98, 31, z]], () => 0.1, deco({ tex: 'twist', tint: 0xffe8d0, uv: 0.6, glow: 0.45 }), { n: 5 });
  }
  k.lanternPost(m, r, 10, 0, -15, { kind: 'post', h: 2.8 });
  stitching(m, () => 0.04, [[2.6, 0, -13], [5, 0, -13.2], [8.4, 0, -13.7], [12.4, 0, -13.5]], { side: 0, tint: CLIMB, wide: 0.3, every: 2.2, glow: 0.3, hole: 0x4a4070 });
  // The loose end comes off the first cuff, catches in the knit behind
  // it and falls in a curl beside the last floor stitch.
  tube(m, spline([[9.5, 2.3, -9.45], [8, 2.15, -8.8], [6, 1.38, -8.94],
    [3.6, 1.92, -8.92], [3.8, 2.42, -8.84], [4.2, 1.88, -8.98],
    [3, 0.38, -9.31], [2.2, 0.13, -10.6], [2.9, 0.13, -12.2], [2.65, 0.12, -12.95], [3.33, 0.045, -13.1]], 42),
    0.117, deco({ tex: 'twist', tint: CLIMB, glow: 0.62, uv: 0.65 }), { n: 7 });
  m.lamp(6, 2.6, -10.1, 0x9cf9cc, 9, 2);
  glimmer(m, 3, 9, -12, 20, 1.7, 0xf4d4c8);
  // The Case-Makers have been here too: a line of lamps along the way up.
  strand(m, r, [16.6, 7.6, -15.2], [2.6, 14.6, -15.3], 7);
  k.nook(m, r, 0.6, 0.02, -14.6, 'mushrooms', { s: 1.8 });
  m.lamp(12.2, 3.4, -13.9, 0xffc890, 8, 3);

  /* Round it. */
  const dusk = (_x: number, y: number) => blend(0xa8a0cc, 0xf4ecf0, smooth(6, 28, y)),
    back: Coat = { tex: 'plain', tint: 0x5a4450, solid: 'cloth', cell: 9 };
  for (const side of ['n', 's', 'e', 'w'] as const)
    drapes(m, r, side, { top: 31.4, ...(side === 'n' ? { swing: 0.1 } : {}), over: (x, z) => (z < -8 ? 0 : ground(x, z)), behind: back, tex: 'stockinet', uv: 2, deep: side === 'n' ? 0.34 : 0.9, every: 1.2, rows: 5, tint: dusk, glow: (_x, y) => 0.03 + 0.16 * smooth(16, 31, y), nibbles: side === 'w' ? [[-4, 24, 0.36], [6, 26.6, 0.24]] : side === 'n' ? [[-7, 27.4, 0.3], [8, 28.6, 0.36]] : [] });
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[-14.6, 13, 1.5, 3]],
    stars: Hole[] = [{ u: 3, v: 3, r: 2 }, { u: -10, v: 9, r: 1.2 }, { u: 11, v: 8, r: 1.1 }, { u: -7, v: -11, r: 1 }, { u: -1.4, v: -5.6, r: 1.55 }],
    roof = (x: number, z: number) => 31 - trunks.reduce((a, [X, Z, , w]) => a + 2.2 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) - 1.1 * Math.abs(Math.sin(x * 0.27 + 0.4)) + 0.4 * Math.sin(z * 0.4);
  r.ceiling({ tex: 'plain', tint: 0xf4ece4, glow: 1.1, solid: false, cell: 99 }, { y: 34 });
  eaten(m, steps(-17.7, 17.7, 2.2), steps(-15.7, 15.7, 2.2), (x, z) => [x, roof(x, z), z], (x, z) => outside(stars, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: () => 0xd0c8e0, glow: () => 0.2 });
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.5, z, roof(x, z) + 0.3, waist, { crown, foot: 1.9, over: ground, lobes: 6, tex: 'stockinet', uv: 2, tint: (t) => blend(0xa49cc8, 0xf0e8f0, t), glow: (t) => 0.02 + 0.1 * t });
  for (const h of stars.slice(0, 2)) {
    if (h === stars[0]) m.lamp(h.u, 78, h.v, 0xffecd4, 150, 5);
    r.mark('fall', h.u, ground(h.u, h.v), h.v);
  }

  /* The street. */
  const homes: [x: number, z: number, h: number][] = [[7.6, 3.6, 4.4], [3.4, 6, 4.8], [-9.8, -3.6, 3.8], [10.6, -2.6, 5.4], [12.6, 4.6, 3.8], [-1.8, 7.4, 5.2], [-13.8, 0.6, 4.2]];
  for (const [i, [x, z, h]] of homes.entries()) {
    const y = ground(x, z);
    cased(m, r, x, y, z, h, [0xe8c0a0, 0xd8a890, 0xc8b0a8][i % 3]);
    r.mark('case', x - 1.2, ground(x - 1.2, z + 1), z + 1);
    if (awake(r)) continue;
    // A way in and a window, towards the street, and what keeps the wet out.
    const R = h * 0.2,
      yaw = Math.atan2(1.5 - x, 0.4 - z);
    m.at(x, y, z, yaw, () => {
      const lit = deco({ tex: 'plain', tint: 0xffd08a, glow: 0.95 }),
        frame = deco({ tex: 'bone', tint: 0xe8d8c0, uv: 1 }),
        arch = [[-0.34, 0], [0.34, 0], [0.34, 0.8], [0.2, 1.1], [-0.2, 1.1], [-0.34, 0.8]].map(([a, b]): P => [a, b + 0.05, R * 1.18]);
      m.poly(arch, lit);
      tube(m, [arch[0], arch[5], arch[4], arch[3], arch[2], arch[1]].map((p): P => [p[0], p[1], R * 1.2]), () => 0.09, frame, { n: 5 });
      for (const [a, b] of i % 2 ? [[0, 0.58]] : [[-0.3, 0.52], [0.32, 0.66]]) {
        const [X, Y, Z] = [a * R, h * b, R * 1.1];
        m.poly(Array.from({ length: 8 }, (_, n): P => [X + Math.cos((n / 8) * tau) * 0.24, Y + Math.sin((n / 8) * tau) * 0.24, Z]), lit);
        tube(m, Array.from({ length: 9 }, (_, n): P => [X + Math.cos((n / 8) * tau) * 0.27, Y + Math.sin((n / 8) * tau) * 0.27, Z]), () => 0.07, frame, { n: 4, caps: false });
      }
    });
    r.halo(x + Math.sin(yaw) * R * 1.5, y + 0.9, z + Math.cos(yaw) * R * 1.5, 0xffc070, 2.2, 0.35, 0.2);
    dish(m, x, y + h - 0.2, z, R * (1.6 + (i % 3) * 0.25), i);
  }
  // Washing: what they have sorted, on a line from one to the next.
  strand(m, r, [2.6, 15.1, -5.2], [7.4, 15.4, 3.2], 6);
  const line = spline([[10.4, 15.6, -2.2], [11.9, 14.7, 1], [12.4, 14.9, 4.2]], 8);
  tube(m, line, () => 0.03, deco({ tex: 'twist', tint: 0x8a6a70 }), { n: 4 });
  for (const [i, c] of [0xe07a8a, 0x6aa8c0, 0xf0e0c0].entries()) {
    const [x, y, z] = line[2 + i * 2];
    m.at(x, y, z, 1.3, () => skin(m, (a, b) => [a, b - 1, 0.1 * Math.sin(a * 6 + b * 2)], steps(-0.36, 0.36, 0.24), [0, 0.5, 1], { tex: 'corduroy', solid: false, double: true }, { feel: 0.05, uv: (a, b) => [a, b], tint: () => c, glow: () => 0.1 }));
  }
  k.nook(m, r, 13.6, ground(13.6, -5), -5, 'buttons', { s: 2.4 });
  for (const [x, z] of [[4, 2], [-8, 9]]) shine(r, x, ground(x, z), z);
  plate(m, [2.4, 12.1 + ground(2.4, 8.6) - 12, 8.6], [0.3, 0.94, -0.2], 1.1, { tint: 0xc87a5a });

  // In the middle of it all what they are at: the wool, and a house begun.
  const [bx, bz] = [2.2, 1.6];
  ball(m, bx, ground(bx, bz) - 0.05, bz, 1.5);
  const end = laid(r, ground, { step: 1.25, z: [-7.6, 15.45] }),
    loose = spline([[bx - 1, 0, bz - 1.1], [0.4, 0, -1.4], [-1, 0, -0.6], [-0.8, 0, -3.6], [-1.4, 0, -5.4], [-2.6, 0, -4.6], [-4.6, 0, -4.45], [-5.1, 0, -6.4]], 26).map((p): P => [p[0], end(p[0], p[2]) + 0.09, p[2]]);
  tube(m, [[bx - 1.2, end(bx - 1.2, bz - 0.7) + 0.9, bz - 0.7], ...loose, [-4.5, 12.9, -7.3], [-4.6, 14, -7.35]], () => 0.11, deco({ tex: 'twist', uv: 0.5, tint: CLIMB, glow: 0.24 }), { n: 5 });
  tube(m, [[bx + 2.4, ground(bx + 2.4, bz + 1.3) + 0.12, bz + 1.4], [bx - 1.5, 15.9, bz - 0.8]], (t) => mix(0.05, 0.13, t), deco({ tex: 'bone', tint: 0xf4e4c4, uv: 0.8 }), { n: 7 });
  m.lathe(bx - 1.55, 15.86, bz - 0.83, [[0, 0.12], [0.1, 0.3], [0.32, 0.3], [0.44, 0.05]], 9, deco({ tex: 'buttonhorn', tint: 0xe07a5a, uv: 1 }));
  k.grubCase(m, null, 3.9, ground(3.9, -2.6), -2.6, 1.7, { tint: 0xe8c0a0 });
  for (const [x, z, R, n] of [[5.4, -3.6, 0.5, 0], [5.3, -3.5, 0.42, 1], [2.9, -3.9, 0.55, 2], [5, -1.7, 0.36, 2]] as const) dish(m, x, ground(x, z) + (n === 1 ? 0.12 : 0.02), z, R, n);
  // The spare button has both sides and lies on the lap with the other findings.
  k.button(m, 4.9, ground(4.9, -2.7), -2.7, 1.05, { tint: 0x86aabc, tilt: 0.09, yaw: 0.5, solid: false });

  post(m, r, 14.4, ground(14.4, 12.4), 12.4, { h: 3 });
  post(m, r, -9.6, ground(-9.6, 8.6), 8.6, { h: 3 });
  post(m, r, 2.6, 12, -5.4, { h: 3.2, reach: 18 });
  k.lanternPost(m, r, 6.2, 12, 1.6, { kind: 'post', h: 2.6 });
  glimmer(m, 0, 26, 5, 26, 0.8, 0xf4d8cc);
  m.lamp(-5.4, 15.4, -3.4, 0xc8ffe0, 8, 1.6);
  r.mark('bed', 8.8, 12.05, 0.4, -Math.PI / 2);
  // A skein unwinding under the gift. Its end goes straight into the first climb.
  const loop = (a: number, radius: number, rise: number): P => [-1.4 + Math.cos(a) * radius, 12.028 + rise, -5.6 + Math.sin(a) * radius];
  for (let j = 0; j < 9; j++) {
    const a = tau * j / 9;
    tube(m, steps(0, tau, tau / 14).map((t) => loop(a + 0.31 * Math.sin(t), 0.74 + 0.43 * Math.cos(t), 0.018 * Math.cos(t * 2) + 0.035)), 0.053,
      deco({ tex: 'twist', tint: j % 2 ? 0x48bc90 : 0x97dfae, glow: 0.23, uv: 0.7 }), { n: 6, caps: false });
  }
  for (const r0 of [0.35, 0.49]) tube(m, steps(0, tau, tau / 24).map((a) => loop(a, r0, 0.046)), 0.058, deco({ tex: 'twist', tint: 0xffcb72, glow: 0.53 }), { n: 6, caps: false });
  r.mark('fall', -1.4, 12.22, -5.6);
  m.lamp(-1.4, 16.4, -5.6, 0xffdc89, 10, 3.8);
  r.halo(-1.4, 12.59, -5.6, 0xffda79, 3.1, 0.33, 0.11);
  r.mark('ladder', -1.4, 12.05, -5.6);
  r.mark('grub', -5.4, 12, -7.3, 0);
  if (awake(r)) glimmer(m, 0, 18, 2, 22, 1.2, 0xe8efc8);
};
