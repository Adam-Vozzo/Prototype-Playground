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
const DARN = { x: -5.4, y: 15.5, rx: 4.7, ry: 3.4 };

/** Two strands going up a wall round one another, `w` from the middle of one to the middle of the plait. Build it in a frame whose z looks into the room. */
function cable(m: Parameters<Shape>[0], x: number, y0: number, y1: number, z: number, w: number, tint: (y: number) => number) {
  const every = w * 1.15,
    ys = steps(y0, y1, every);
  for (const e of [0, Math.PI]) {
    const at = (y: number): P => [x + Math.sin((y / (w * 7.6)) * tau + e) * w, y, z + Math.cos((y / (w * 7.6)) * tau + e) * w * 0.4];
    tube(m, ys.map(at), () => w * 0.86, deco({ tex: 'stockinet', tint: tint((y0 + y1) / 2), uv: 2, glow: 0.03 }), { n: 5, caps: false });
  }
}

/** A button off something large, laid flat. */
const dish = (m: Parameters<Shape>[0], x: number, y: number, z: number, R: number, n: number) =>
  m.lathe(x, y, z, [[0, R * 0.9], [R * 0.08, R], [R * 0.2, R * 0.94], [R * 0.14, R * 0.8]], 12, deco({ tex: 'buttonhorn', uv: 1.6, tint: [0xd88a64, 0x86aabc, 0xe4c090][n % 3] }));
/** Knitting, folded and put on a pile: its top at (x, y, z), and the folds to the south and the east, where one comes from. */
function folded(m: Parameters<Shape>[0], x: number, y: number, z: number, w: number, d: number, foot: number, tint: number) {
  const n = Math.max(1, Math.round((y - foot) / 0.86)),
    t = (y - foot) / n;
  m.box(x, foot, z, w - 0.36, y - foot, d - 0.36, { tex: 'stockinet', tint: shade(tint, 0.8), solid: 'cloth', cell: 3 }, '', { tex: 'stockinet', tint, solid: 'cloth', cell: 3 });
  for (let i = 0; i < n; i++) {
    const Y = foot + (i + 0.5) * t - 0.02,
      coat = deco({ tex: 'stockinet', tint: shade(tint, 0.86 + 0.14 * ((i * 7) % 3) * 0.5), uv: 2 }),
      [a, b] = [w / 2 - 0.4 - (i % 2) * 0.05, d / 2 - 0.4 - (i % 2) * 0.05];
    tube(m, [[x - a, Y, z + b], [x + a - 0.6, Y, z + b], [x + a - 0.18, Y, z + b - 0.18], [x + a, Y, z + b - 0.6], [x + a, Y, z - b]], () => t * 0.52, coat, { n: 6 });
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
    uv: 2,
    z: [-7.6, 15.45],
    dry: true,
    coat: () => ({ tex: 'stockinet', solid: 'cloth', foot: 0 }),
    soft: (x, z, _y, lean) => {
      const on = smooth(2.4, 0.8, off(x, z)),
        low = smooth(9, 3, Math.hypot(x - 3, z - 1));
      return { tint: blend(blend(blend(SNOW, SHADE, smooth(0.35, 1.5, lean) * 0.75 + 0.12), 0xffffff, on * 0.4), 0xffd8b0, low * 0.45), glow: 0.05 + low * 0.1 };
    },
  });
  // The way down has been trodden, and marked with the wool that was left over.
  stitching(m, laid(r, ground, { step: 1.25, z: [-7.6, 15.45] }), down.pts.filter((p) => p[0] < 13.6 && p[2] > 0.8), { side: 1.5, tint: CLIMB, wide: 0.3, every: 2.4, glow: 0.16, hole: 0x4a4070 });

  /* The wall behind the street: the body of it, folded over at the top, in ribs. Behind that a slot goes down to the way on. */
  const body: Coat = { tex: 'stockinet', tint: 0xccc4dc, solid: 'cloth', cell: 4 },
    darned = (x: number, y: number) => 1 - Math.hypot((x - DARN.x) / DARN.rx, (y - DARN.y) / DARN.ry);
  m.box(-8, 0, -8.2, 19.4, 18.2, 1.2, body);
  m.box(9.6, 0, -8.2, 15.8, 24.4, 1.2, body);
  for (const [x0, x1, top] of [[-17.6, 1.7, 18.2], [1.7, 17.4, 24.4]] as const) {
    skin(m, (x, y) => [x, y, -7.58 + 0.3 * (1 - Math.abs(Math.sin(x * 1.05))) * smooth(-0.1, -0.5, darned(x, y)) * smooth(top, top - 1, y)], steps(x0, x1, 0.75), steps(11.2, top, 1.15), { tex: 'stockinet', solid: false }, {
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
    m.box(x, 11.4, -6.5, 1.1, top - 11.4, 2.4, body);
    cable(m, x, 11.2, top + 0.2, -5.3, 0.54, (y) => blend(SNOW, SHADE, smooth(14, 11, y) * 0.5));
    m.lathe(x, top - 0.1, -6.4, [[0, 0.9], [0.3, 0.86], [0.56, 0.5], [0.62, 0.05]], 8, deco({ tex: 'stockinet', tint: SNOW, uv: 2 }));
  }
  chimney(m, [-6.65, 12, -6.3], [-4.15, 12, -6.3], 6.4);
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

  /* Behind it: down, fold by fold, or up again. */
  r.floor({ tex: 'stockinet', tint: 0xc0b8d8, solid: 'cloth', cell: 3 }, { y: 0.02 });
  for (let i = 0; i < 10; i++) {
    const [x, y, z] = [14.6 - i * 2.9, 1.7 + i * 1.72, -10.9 - (i % 2) * 2.2],
      foot = i < 3 ? 0 : i * 1.72 - 3;
    folded(m, x, y, z, 2.8, 3, foot, [0xf6f0f4, 0xf0c8c4, 0xd8d8f0, 0xf6e4d0][i % 4]);
    if (!foot) continue;
    // The upper ones lie on buttons that hang by their thread, like scales.
    dish(m, x, foot - 0.36, z, 2, i);
    for (const e of [-1, 1]) m.bar([x + e * 1.6, foot - 0.1, z + 0.3], [x + e * 0.1, 31, z + 0.1], 0.04, deco({ tex: 'plain', tint: 0x8a7a98 }), 4);
  }
  k.lanternPost(m, r, 5.2, 0, -14.4, { kind: 'post', h: 2.8 });
  glimmer(m, 3, 9, -12, 20, 1.7, 0xf4d4c8);

  /* Round it. */
  const dusk = (_x: number, y: number) => blend(0xa8a0cc, 0xf4ecf0, smooth(6, 28, y)),
    back: Coat = { tex: 'plain', tint: 0x5a4450, solid: 'cloth', cell: 9 };
  for (const side of ['n', 's', 'e', 'w'] as const)
    drapes(m, r, side, { top: 31.4, ...(side === 'n' ? { swing: 0.1 } : {}), over: (x, z) => (z < -8 ? 0 : ground(x, z)), behind: back, tex: 'stockinet', uv: 2, deep: side === 'n' ? 0.34 : 0.9, every: 1.2, rows: 5, tint: dusk, glow: (_x, y) => 0.03 + 0.16 * smooth(16, 31, y), nibbles: side === 'w' ? [[-4, 24, 0.36], [6, 26.6, 0.24]] : side === 'n' ? [[-7, 27.4, 0.3], [8, 28.6, 0.36]] : [] });
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[-14.6, 13, 1.5, 3]],
    stars: Hole[] = [{ u: 3, v: 3, r: 2 }, { u: -10, v: 9, r: 1.2 }, { u: 11, v: 8, r: 1.1 }, { u: -7, v: -11, r: 1 }],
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
    dish(m, x, y + h - 0.1, z, R * (1.6 + (i % 3) * 0.25), i);
  }
  // Washing: what they have sorted, on a line from one to the next.
  strand(m, r, [2.6, 15.1, -5.2], [7.4, 15.4, 3.2], 6);
  strand(m, r, [-9.6, 17.4, -6.9], [-1, 17.2, -6.9], 7);
  const line = spline([[10.4, 15.6, -2.2], [11.9, 14.7, 1], [12.4, 14.9, 4.2]], 8);
  tube(m, line, () => 0.03, deco({ tex: 'twist', tint: 0x8a6a70 }), { n: 4 });
  for (const [i, c] of [0xe07a8a, 0x6aa8c0, 0xf0e0c0].entries()) {
    const [x, y, z] = line[2 + i * 2];
    m.at(x, y, z, 1.3, () => skin(m, (a, b) => [a, b - 1, 0.1 * Math.sin(a * 6 + b * 2)], steps(-0.36, 0.36, 0.24), [0, 0.5, 1], { tex: 'corduroy', solid: false, double: true }, { feel: 0.05, uv: (a, b) => [a, b], tint: () => c, glow: () => 0.1 }));
  }
  k.nook(m, r, 13.6, ground(13.6, -5), -5, 'buttons', { s: 2.4 });
  k.nook(m, r, -14, ground(-14, 4.4), 4.4, 'cases', { s: 2.2 });
  for (const [x, z] of [[4, 2], [-8, 9]]) shine(r, x, ground(x, z), z);
  plate(m, [2.4, 12.1 + ground(2.4, 8.6) - 12, 8.6], [0.3, 0.94, -0.2], 1.1, { tint: 0xc87a5a });

  post(m, r, 14.4, ground(14.4, 12.4), 12.4, { h: 3 });
  post(m, r, -9.6, ground(-9.6, 8.6), 8.6, { h: 3 });
  post(m, r, 2.6, 12, -5.4, { h: 3.2, reach: 18 });
  k.lanternPost(m, r, 6.2, 12, 1.6, { kind: 'post', h: 2.6 });
  glimmer(m, 0, 26, 5, 26, 0.8, 0xf4d8cc);
  m.lamp(-5.4, 15.4, -3.4, 0xc8ffe0, 8, 1.6);
  r.mark('bed', 8.8, 12.05, 0.4, -Math.PI / 2);
  r.mark('ladder', -1.4, 12.05, -5.6);
  r.mark('grub', -5.4, 12, -7.3, 0);
  if (awake(r)) glimmer(m, 0, 18, 2, 22, 1.2, 0xe8efc8);
};
