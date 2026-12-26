/**
 * Lantern Hollow: inside a quilted dressing gown, buttoned up round one candle. The cloth is dark where it is far from the light and rose where it
 * is near, and that is all the light there is. One comes in where a button has been left undone.
 */
import type { Shape } from '../../types';
import { blend, drapes, plate, puff, skin, steps } from './coats';
import { deco, hung, k, land, mix, outdoors, smooth, spline, stripe, swell, thread, track, tube, type Coat, type P } from './wood';

const DARK = 0x3c2038,
  PLUM = 0x7c4460,
  ROSE = 0xe89a86,
  CORD = 0xe8506a;
/** The candle. */
const FLAME: P = [-1.7, 3.3, -3.3];
/** The glass bell: its middle, and how wide. */
const BELL = { x: 0, z: -1.4, R: 4.4 };
const Q = 3.2;

export const lantern: Shape = (m, r) => {
  outdoors(r);
  const s = swell(r),
    way = track([[6.3, 0, 10.4], [5.6, 0, 5], [2.6, 0, 2]], 2.8),
    // It has sunk in the middle, where the weight is, and comes up all round into the sides.
    ground = (x: number, z: number) => {
      const far = Math.hypot(x - BELL.x, z - BELL.z),
        free = smooth(0.6, 3.4, way.at(x, z).off - 1.2) * smooth(4.7, 6, far),
        side = Math.max(Math.abs(x) / 9.4, Math.abs(z) / 9.4);
      return free * (0.28 * puff(x, z, Q) + 0.25 * (1 + s(x, z, 6)) + 2 * smooth(0.72, 1.04, side) ** 1.6);
    },
    near = (x: number, y: number, z: number) => Math.exp(-((Math.hypot(x - FLAME[0], y - FLAME[1], z - FLAME[2]) / 9) ** 2)),
    silk = (x: number, y: number, z: number) => blend(blend(DARK, PLUM, 0.35 + smooth(15, 5, Math.hypot(x - FLAME[0], y - FLAME[1], z - FLAME[2])) * 0.65), ROSE, near(x, y, z) * 0.95);
  land(m, r, ground, {
    step: 0.8,
    uv: Q,
    dry: true,
    coat: (x, z) => (Math.hypot(x - BELL.x, z - BELL.z) < BELL.R - 0.6 ? null : { tex: 'quilting', solid: 'cloth', foot: 0 }),
    soft: (x, z, y) => ({ tint: blend(silk(x, y, z), 0xf0b49a, smooth(2.2, 0.6, way.at(x, z).off) * 0.3), glow: near(x, y, z) * 0.34 }),
  });

  /* The gown. */
  const TOP = 14.6,
    room = { n: (x: number, y: number) => silk(x, y, -9.4), s: (x: number, y: number) => silk(-x, y, 9.4), e: (x: number, y: number) => silk(9.4, y, x), w: (x: number, y: number) => silk(-9.4, y, -x) },
    lit = { n: (x: number, y: number) => near(x, y, -9.4), s: (x: number, y: number) => near(-x, y, 9.4), e: (x: number, y: number) => near(9.4, y, x), w: (x: number, y: number) => near(-9.4, y, -x) },
    back: Coat = { tex: 'plain', tint: 0x1c0e1c, solid: 'cloth', cell: 9 };
  for (const side of ['n', 's', 'e', 'w'] as const) drapes(m, r, side, { top: TOP, over: ground, behind: back, quilt: Q, round: 3, deep: 0.55, tex: 'quilting', uv: Q, every: 0.8, rows: 0.8, tint: room[side], glow: (x, y) => 0.04 + 0.55 * lit[side](x, y) });
  // Drawn together overhead into one button, as a cushion is.
  const roof = (x: number, z: number) => {
    const d = Math.hypot(x, z);
    return 14.7 - 0.5 * puff(x, z, Q) - 1.9 * Math.exp(-((d / 2.2) ** 2)) - 1.6 * smooth(6.6, 9.8, Math.max(Math.abs(x), Math.abs(z))) ** 2;
  };
  skin(m, (x, z) => [x, roof(x, -z), -z], steps(-9.6, 9.6, 0.8), steps(-9.6, 9.6, 0.8), { tex: 'quilting', solid: 'cloth' }, { flip: true, feel: 0.1, uv: (x, z) => [x / Q, z / Q], tint: (x, z) => silk(x, 13.4, -z), glow: (x, z) => 0.05 + 0.6 * near(x, 13, -z) });
  plate(m, [0, 12.75, 0], [0.02, -0.999, 0.02], 1, { tint: 0xc89a8c });
  // Its front: where the two sides of it lap over, one button above the other from the door to the top.
  m.at(6.3, 0, 9.4, Math.PI, () => {
    const lap = (x: number, y: number): P => [x, y, 0.62 + 0.18 * Math.cos(x * 1.1) + 2.4 * smooth(11.4, 14.8, y) ** 2];
    skin(m, lap, [-1.5, -0.75, 0, 0.75, 1.5], steps(3.9, 14.2, 1.03), { tex: 'corduroy', solid: false }, { feel: 0.05, uv: (x, y) => [x / 2, y / 2], tint: (_, y) => blend(PLUM, DARK, smooth(4, 14, y)) });
    for (const y of [5.4, 8, 10.6]) plate(m, lap(0, y), [0, 0, 1], 0.78, { tint: 0xd8a898 });
  });
  // The cord of it: slung round behind the bell from one side to the other, and one end of it lying by the door.
  const loop: P[] = [[8.3, 8.6, 4.4], [8.6, 6, 0], [7.8, 4.4, -4.6], [4.4, 3.8, -8], [0, 4.6, -8.7], [-3.8, 6.6, -8.5], [-6.8, 9, -7.6]],
    tail: P[] = [[8.6, 8.8, 4.8], [8.5, 5.4, 5.4], [8.3, 2.6, 5.8], [8, ground(8, 6.4) + 0.3, 6.4], [7.8, ground(7.8, 3.6) + 0.24, 3.6], [6.6, ground(6.6, 1.4) + 0.24, 1.4], [5.8, ground(5.8, -1) + 0.24, -1]],
    rope = deco({ tex: 'twist', tint: CORD, uv: 0.9, glow: 0.1 });
  tube(m, spline(loop, 26), () => 0.24, rope, { n: 6 });
  tube(m, spline(tail, 26), () => 0.24, rope, { n: 6, caps: false });
  // A tassel at the end of it.
  const [tx, tz] = [5.8, -1.2];
  m.lathe(tx, ground(tx, tz), tz, [[0, 0.62], [0.2, 0.6], [0.7, 0.34], [0.9, 0.4], [1.12, 0.3], [1.2, 0.05]], 9, { ...rope, solid: 'cloth' });
  for (const p of [loop[0], loop[6]]) plate(m, [p[0], p[1] + 0.1, p[2]], [p[0] > 0 ? -1 : 0.7, 0, p[0] > 0 ? 0 : 0.7], 0.6, { tint: 0xd8a898 });

  /* From the high door: along the top of its breast pocket, and a thread down the front of that. */
  const pocket = (z: number, y: number): P => {
    const v = 1 - Math.min(1, Math.abs(z + 2.7) / 4.2) ** 6;
    return [mix(-9.3, -5.95 - 0.35 * smooth(6, 0, y), v ** 0.5), y, z];
  };
  skin(m, pocket, [-6.88, -6.7, -6.3, -5.4, -4, -2.7, -1.4, 0, 0.9, 1.3, 1.48], steps(-0.2, 9.3, 1.58), { tex: 'quilting', solid: 'cloth' }, { flip: true, feel: 0.03, uv: (z, y) => [-z / Q, y / Q], tint: (z, y) => blend(silk(-6, y, z), PLUM, 0.35), glow: () => 0.05 });
  m.box(-7.62, 9, -2.7, 3.36, 1, 8.3, { tex: 'corduroy', tint: 0xa8687c, solid: 'cloth', cell: 2 });
  tube(m, spline([[-6, 9.7, -6.7], [-5.86, 9.72, -2.7], [-6, 9.7, 1.3]], 10), () => 0.26, deco({ tex: 'corduroy', tint: 0xc88890, uv: 1.4 }), { n: 6 });
  stripe(m, [[-7.6, 10, -6.4], [-7.6, 10, 1]], -0.9, 0.2);
  thread(m, -5.5, 0.2, 10.1, -2.7, Math.PI / 2);

  /* The bell: big enough to walk in by, where a piece of it is out. */
  const { R } = BELL,
    dome: [number, number][] = [[0.16, 1], [1.8, 1.02], [3.4, 1], [4.9, 0.9], [6, 0.66], [6.7, 0.3], [6.86, 0.04]],
    along = (j: number) => {
      const i = Math.min(dome.length - 2, Math.floor(j));
      return [mix(dome[i][0], dome[i + 1][0], j - i), mix(dome[i][1], dome[i + 1][1], j - i)];
    };
  m.at(BELL.x, 0, BELL.z, 0, () => {
    const at = (i: number, j: number): P => {
        const [y, w] = along(Math.max(0, j)),
          a = (i / 18) * Math.PI * 2;
        return [Math.sin(a) * w * R, y, Math.cos(a) * w * R];
      },
      shine = deco({ tex: 'plain', tint: 0xf4d4cc, glow: 0.34 });
    m.lathe(0, 0, 0, [[0, R * 1.12], [0.1, R * 1.1], [0.16, R * 1.05]], 24, { tex: 'blackoak', tint: 0xb89080, solid: 'wood' });
    // Glass is not to be seen, only felt (index.ts, `glass`: it would stop the light if it were here). What one sees of it is its edges, and the light
    // that runs along it.
    for (const [i, j0, j1, w] of [[5.4, 0.5, 4.6, 0.07], [5.75, 1.6, 3.8, 0.035], [8.6, 1.2, 4.9, 0.05], [12.3, 0.4, 4.4, 0.06], [12.65, 1, 3, 0.03], [15.4, 0.8, 4.8, 0.05], [17.8, 2.4, 4.9, 0.06], [18.2, 2.8, 4.2, 0.03]]) tube(m, steps(j0, j1, (j1 - j0) / 9).map((j) => at(i, j)), (t) => w * Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, t))), shine, { n: 4, caps: false });
    // The edge of it, blown thick, round its foot and round the way in.
    const rim = deco({ tex: 'plain', tint: 0xe8b8a8, glow: 0.24 });
    tube(m, steps(4, 19, 0.75).map((i) => at(i, 0.06)), () => 0.09, rim, { n: 5 });
    tube(m, spline([at(4, 0), at(4.02, 0.8), at(3.8, 1.6), at(3.2, 2), at(2.5, 2.1), at(1.8, 2), at(1.2, 1.6), at(0.98, 0.8), at(1, 0)], 22), () => 0.075, rim, { n: 5 });
    tube(m, steps(0, 18, 0.75).map((i) => at(i, 4)), () => 0.045, rim, { n: 4, caps: false });
    m.lathe(0, 6.8, 0, [[0, 0.2], [0.2, 0.44], [0.6, 0.4], [0.8, 0.12]], 10, { tint: 0xf4dcd4, glow: 0.3, solid: false });
    // The candle, taller than you, and it has been burning for a while.
    m.lathe(-1.7, 0.16, -1.9, [[0, 0.95], [0.08, 0.8], [0.2, 0.56], [1, 0.47], [2, 0.44], [2.24, 0.46], [2.3, 0.36]], 12, { tex: 'plaster', tint: 0xffe6c8, glow: 0.4, solid: 'cloth' });
    for (const [a, l] of [[0.2, 1.3], [0.9, 0.6], [1.9, 0.9], [2.8, 1.5], [3.6, 0.7], [4.4, 1.2], [5.4, 0.8]]) tube(m, [2.44, 2.38 - l * 0.5, 2.36 - l].map((y, n): P => [-1.7 + Math.sin(a) * (0.42 + 0.03 * n), y, -1.9 + Math.cos(a) * (0.42 + 0.03 * n)]), (t) => 0.045 + 0.05 * t * t, deco({ tex: 'plain', tint: 0xffecd4, glow: 0.4 }), { n: 5 });
    m.lathe(-1.7, 2.62, -1.9, [[0, 0.04], [0.16, 0.17], [0.34, 0.15], [0.62, 0.05], [0.8, 0.01]], 8, { tint: 0xffe4b0, glow: 1.6, solid: false });
  });
  r.mark('bell', 0, 0, -1.4);
  r.mark('bed', 1.2, 0.18, -2.6, Math.PI / 2);
  m.lamp(-1.7, 3.5, -3.2, 0xffb070, 24, 6.4);
  m.lamp(6.3, 3.6, 7.6, 0xf0a890, 8, 0.8);
  m.lamp(-8, 12.6, -2.6, 0xe0a8b8, 8, 1);
  r.halo(-1.7, 3, -3.3, k.hue.lamp, 4.4, 0.6, 0.5);

  hung(m, r, 3, 10, 12, (x, z) => roof(x, z), (x, z) => Math.hypot(x, z) > 5 && x > -4);
  k.button(m, -4.6, ground(-4.6, 6.6) + 0.05, 6.6, 1.7, { tilt: 0.14, yaw: 1, tint: 0xd8a898 });
  k.button(m, 5.6, ground(5.6, -5.9) + 0.02, -6.3, 1.2, { tilt: 0.7, yaw: 2.2, tint: 0xc8a0a8 });
  r.mark('mo-page-lantern', 3.4, ground(3.4, -5.6) + 0.1, -5.6);
  for (const [x, y, z] of [[2, 4, 1], [-3, 5, 0], [1, 6, -4], [4, 3.4, -2], [-2, 7, 2]]) r.mark('moth', x, y, z);
};
