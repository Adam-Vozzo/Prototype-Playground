/**
 * Lantern Hollow: inside a quilted dressing gown, buttoned up round one candle. The cloth is dark where it is far from the light and rose where it
 * is near, and that is all the light there is. One comes in where a button has been left undone.
 */
import type { Shape } from '../../types';
import { blend, crescent, drapes, plate, puff, skin, steps } from './coats';
import { deco, hung, k, land, mix, outdoors, smooth, spline, stripe, swell, tau, thread, track, tube, type Coat, type Mason, type P } from './wood';

const DARK = 0x3c2038,
  PLUM = 0x7c4460,
  ROSE = 0xe89a86,
  CORD = 0xe8506a;
/** The candle. */
const FLAME: P = [-1.7, 3.3, -3.3];
/** The glass bell: its middle, and how wide. */
const BELL = { x: 0, z: -1.4, R: 4.4 };
const Q = 3.2;

/** An old eiderdown cut round to fit the wooden base. A silk sun round the place where one takes off one's boots. */
function quiltedMat(m: Mason) {
  const hem = steps(0, tau, tau / 96),
    row = [0, 0.8, 1.9, 2.4, 2.64, 2.72, 2.81, 3.57, 3.65, 3.81, 3.95],
    at = (a: number, d: number): P => {
      const puff = Math.sin(8 * a) ** 2 * smooth(2.7, 3.5, d),
        radius = d + 0.15 * puff;
      return [Math.cos(a) * radius, 0.194 + 0.038 * puff - 0.025 * smooth(3.65, 3.95, d), Math.sin(a) * radius];
    },
    warm = (tint: number) => deco({ tex: 'twist', uv: 0.6, tint, glow: 0.28 });
  skin(m, at, hem, row, deco({ tex: 'quilting' }), {
    uv: (a, d) => [d * Math.cos(a) / 1.9, d * Math.sin(a) / 1.9],
    tint: (_, d) => d === 2.72 || d === 3.65 ? 0xffdda6 : d < 2.81 ? blend(0x97304a, 0xe38c73, d / 2.8) : d > 3.7 ? 0xdf7258 : 0x952942,
    glow: (_, d) => d < 2.7 ? 0.31 : 0.18,
  });
  tube(m, hem.map((a) => at(a, 3.95)), 0.053, warm(0xffae75), { n: 6, caps: false });
  for (let i = 0; i < 16; i++) {
    const a = (i + 0.5) * tau / 16;
    const loop = steps(0, tau, tau / 12).map((t): P => {
      const [x, y, z] = at(a + 0.092 * Math.sin(t), 3.19 + 0.32 * Math.cos(t));
      return [x, y + 0.03, z];
    });
    tube(m, loop, 0.043, warm(0xffd08c), { n: 5, caps: false });
  }
}

export const lantern: Shape = (m, r) => {
  outdoors(r);
  const s = swell(r),
    way = track([[6.3, 0, 10.4], [5.6, 0, 5], [2.6, 0, 2]], 2.8),
    // Below the open end of the pocket, a lap of the quilt catches the candlelight.
    quilt = (x: number, z: number) => Math.exp(-(((x + 5.55) / 1.6) ** 2 + ((z - 0.6) / 2.1) ** 2)),
    // It has sunk in the middle, where the weight is, and comes up all round into the sides.
    ground = (x: number, z: number) => {
      const far = Math.hypot(x - BELL.x, z - BELL.z),
        free = smooth(0.6, 3.4, way.at(x, z).off - 1.2) * smooth(4.7, 6, far),
        side = Math.max(Math.abs(x) / 9.4, Math.abs(z) / 9.4);
      return 0.8 * quilt(x, z) * smooth(4.85, 5.6, far) + free * (0.28 * puff(x, z, Q) + 0.25 * (1 + s(x, z, 6)) + 2 * smooth(0.72, 1.04, side) ** 1.6);
    },
    near = (x: number, y: number, z: number) => Math.exp(-((Math.hypot(x - FLAME[0], y - FLAME[1], z - FLAME[2]) / 9) ** 2)),
    silk = (x: number, y: number, z: number) => blend(blend(DARK, PLUM, 0.35 + smooth(15, 5, Math.hypot(x - FLAME[0], y - FLAME[1], z - FLAME[2])) * 0.65), ROSE, near(x, y, z) * 0.95);
  land(m, r, ground, {
    step: 0.8,
    uv: Q,
    dry: true,
    coat: (x, z) => (Math.hypot(x - BELL.x, z - BELL.z) < BELL.R - 0.6 ? null : { tex: 'quilting', solid: 'cloth', foot: 0 }),
    soft: (x, z, y) => ({ tint: blend(silk(x, y, z), 0xf0b49a, 0.75 * quilt(x, z) + smooth(2.2, 0.6, way.at(x, z).off) * 0.3), glow: near(x, y, z) * 0.34 + 0.58 * quilt(x, z) + 0.19 * smooth(2.6, 0.25, way.at(x, z).off) }),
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
    // At its foot it turns back under into the cloth over the door, with a rolled edge, and isn't left hanging cut square.
    const lap = (x: number, y: number): P => [x, y, 0.62 + 0.18 * Math.cos(x * 1.1) + 2.4 * smooth(11.4, 14.8, y) ** 2 - 0.55 * smooth(5.2, 3.9, y) ** 2];
    skin(m, lap, [-1.5, -0.75, 0, 0.75, 1.5], [3.9, 4.25, 4.6, ...steps(5.2, 14.2, 1.03)], { tex: 'corduroy', solid: false }, { feel: 0.05, uv: (x, y) => [x / 2, y / 2], tint: (_, y) => blend(PLUM, DARK, smooth(4, 14, y)) });
    tube(m, spline([-1.55, -0.75, 0, 0.75, 1.55].map((x) => lap(x, 3.9)), 12), () => 0.15, deco({ tex: 'corduroy', tint: PLUM, uv: 1.4 }), { n: 6 });
    for (const y of [5.4, 8, 10.6]) plate(m, lap(0, y), [0, 0, 1], 0.78, { tint: 0xd8a898 });
  });
  // The last row of quilting opens out round the wooden foot like petals.
  for (let j = 0; j < 26; j++) {
    const a = tau * j / 26;
    if (a < 0.2 || a > 4.3 || (a > 0.53 && a < 1.87)) continue;
    const points = steps(-1, 1, 0.2).map((t): P => {
      const d = 4.83 + 0.63 * (1 - t * t), x = Math.sin(a + 0.109 * t) * d, z = BELL.z + Math.cos(a + 0.109 * t) * d;
      return [x, ground(x, z) + 0.023, z];
    });
    tube(m, points, 0.032, deco({ tex: 'twist', uv: 0.5, tint: 0xf7b083, glow: 0.21 }), { n: 5, caps: false });
  }
  // The cord of it: slung round behind the bell from one side to the other, and one end of it lying by the door.
  const loop: P[] = [[8.3, 8.6, 4.4], [8.6, 6, 0], [7.8, 4.4, -4.6], [4.4, 3.8, -8], [0, 4.6, -8.7], [-3.8, 6.6, -8.5], [-6.8, 9, -7.6]],
    tail: P[] = [[8.48, 8.07, 4.92], [8.5, 5.4, 5.4], [8.3, 2.6, 5.8], [8.1, ground(8.1, 5.3) + 0.36, 5.3], [7.8, ground(7.8, 3.6) + 0.24, 3.6], [6.6, ground(6.6, 1.4) + 0.24, 1.4], [5.8, ground(5.8, -1) + 0.24, -1]],
    rope = deco({ tex: 'twist', tint: CORD, uv: 0.9, glow: 0.1 });
  tube(m, spline(loop, 26), () => 0.24, rope, { n: 6 });
  // The end that comes down to the floor is as thick as a shin: one steps over it.
  tube(m, spline([loop[0], ...tail], 44), () => 0.24, { ...rope, solid: 'cloth' }, { n: 6, caps: false });
  // A tassel at the end of it, lying where it fell: the knot, and its threads spread on the floor.
  const on = (x: number, z: number, up: number): P => [x, ground(x, z) + up, z],
    knot = [on(5.84, -0.86, 0.24), on(5.74, -1.14, 0.3), on(5.64, -1.44, 0.32), on(5.57, -1.66, 0.22)];
  tube(m, spline(knot, 9), (t) => mix(0.25, 0.4, Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.7), { ...rope, solid: 'cloth' }, { n: 8 });
  for (const [i, turn] of [-0.62, -0.4, -0.2, 0, 0.22, 0.42, 0.66].entries()) {
    const yaw = -2.83 + turn,
      long = 0.85 + (i % 3) * 0.14,
      at = (t: number, up: number) => on(5.57 + Math.sin(yaw) * long * t, -1.66 + Math.cos(yaw) * long * t, up);
    tube(m, [knot[3], at(0.3, 0.14), at(0.65, 0.07), at(1, 0.06)], 0.06, rope, { n: 5 });
  }
  for (const p of [loop[0], loop[6]]) plate(m, [p[0], p[1] + 0.1, p[2]], [p[0] > 0 ? -1 : 0.7, 0, p[0] > 0 ? 0 : 0.7], 0.6, { tint: 0xd8a898 });

  /* From the high door: along the top of its breast pocket, and a thread down the front of that. */
  const pocket = (z: number, y: number): P => {
    const v = 1 - Math.min(1, Math.abs(z + 2.7) / 4.2) ** 6;
    return [mix(-9.3, -5.95 - 0.35 * smooth(6, 0, y), v ** 0.5), y, z];
  };
  const zs = [-6.9, -6.7, -6.3, -5.4, -4, -2.7, -1.4, 0, 0.9, 1.3, 1.5];
  skin(m, pocket, zs, steps(-0.2, 9.3, 1.58), { tex: 'quilting', solid: 'cloth' }, { flip: true, feel: 0.03, uv: (z, y) => [-z / Q, y / Q], tint: (z, y) => blend(silk(-6, y, z), PLUM, 0.35), glow: () => 0.05 });
  crescent(m, (u, v) => {
    const [x, y, z] = pocket(-0.83 - u, 7.7 + v);
    return [x + 0.06, y, z];
  });
  // Its hem is the way to the high door. It goes round as the pocket does and runs into the wall at both ends: nothing of it
  // hangs out over the air.
  const lip = (z: number) => pocket(z, 9.3)[0],
    hem: Coat = { tex: 'corduroy', tint: 0xa8687c, solid: 'cloth' };
  skin(m, (z, t) => [mix(-9.45, lip(z), t), 10, z], zs, [0, 0.25, 0.5, 0.75, 1], hem, { feel: 0.03, uv: (z, t) => [z / 2, mix(-9.45, lip(z), t) / 2] });
  skin(m, (z, y) => [lip(z), y, z], zs, [9.3, 9.65, 10], hem, { flip: true, feel: 0.03, uv: (z, y) => [-z / 2, y / 2] });
  tube(m, spline(zs.map((z): P => [lip(z) + 0.05, 9.74, z]), 30), () => 0.24, deco({ tex: 'corduroy', tint: 0xc88890, uv: 1.4 }), { n: 6 });
  stripe(m, [[-7.6, 10, -6.4], [-7.6, 10, 1]], -0.9, 0.2);
  // Buttonhole stitches keep the pocket from tearing at its open end, above the soft landing.
  for (const z of [-1.1, -0.78, -0.46, -0.14, 0.18]) {
    const x = lip(z);
    tube(m, spline([[x - 0.86, 9.9, z], [x - 0.78, 10.04, z], [x, 10.04, z], [x + 0.33, 9.78, z], [x + 0.2, 9.51, z], [x - 0.12, 9.42, z]], 12), 0.075, deco({ tex: 'twist', tint: 0xffbe92, glow: 0.43, uv: 0.5 }), { n: 5, caps: false });
  }
  // The lowest rung is clear of the folds of the floor: any lower and only a red point of it showed.
  thread(m, -5.5, 1.025, 10.1, -2.7, Math.PI / 2);
  // The climbing stitches bite into the pocket on both sides and turn over the piping at the top.
  for (let i = 1; i <= 12; i++) for (const s of [-1, 1]) {
    const y = 0.2 + 9.9 * i / 12 + s * 0.065, z = -2.7 - s * 0.55;
    const into = i === 12 ? [-6.32, 9.88, z] as P : pocket(z, y);
    tube(m, [[-5.52, y, z], [-5.7, y, z - s * 0.05], [into[0] - 0.12, into[1], z]], 0.077, deco({ tex: 'twist', uv: 0.4, tint: 0xb03a32 }), { n: 5, caps: false });
  }

  /* The bell: big enough to walk in by, where a piece of it is out. */
  const { R } = BELL;
  r.mark('glass-foot', BELL.x, 0.16, BELL.z);
  r.mark('glass-size', BELL.x + R, 6.86, BELL.z);
  m.at(BELL.x, 0, BELL.z, 0, () => {
    m.lathe(0, 0, 0, [[0, R * 1.12], [0.1, R * 1.1], [0.16, R * 1.05]], 36, { tex: 'blackoak', tint: 0x985c4a, solid: 'wood' });
    quiltedMat(m);
    // A brass shoe on each side turns the rolled edge of the glass into the rebate.
    const brass = deco({ tex: 'brass', tint: 0xe2ab73, glow: 0.2 });
    const arc = steps(4 * Math.PI / 9, 19 * Math.PI / 9, Math.PI / 48);
    tube(m, arc.map((a): P => [Math.sin(a) * 4.54, 0.194, Math.cos(a) * 4.54]), 0.085, brass, { n: 8 });
    for (const a of [arc[0], arc[arc.length - 1]]) {
      const x = Math.sin(a) * 4.49, z = Math.cos(a) * 4.49;
      m.lathe(x, 0.14, z, [[0, 0.23], [0.08, 0.23], [0.12, 0.18], [0.25, 0.13], [0.3, 0.16], [0.33, 0.1]], 14, brass);
    }
    // A ferrule where the sleeping bell's lifting cable passes through the shoulder.
    m.lathe(1.2, 6.37, -1.2, [[0, 0.14], [0.23, 0.2], [0.32, 0.24], [0.38, 0.24], [0.42, 0.13], [0.52, 0.11]], 12, brass);

    // Each run swells out of the same skin as the candle, with a round toe and a shallow pool at the wick.
    const wax = { tex: 'plaster', tint: 0xffe6c8, glow: 0.4, solid: 'cloth' } as const;
    m.at(-1.7, 0.2, -1.9, 0, () => {
      m.lathe(0, 0, 0, [[0, 0.95], [0.08, 0.8], [0.2, 0.56], [0.45, 0.48], [1.8, 0.44], [2.16, 0.45], [2.26, 0.47], [2.31, 0.38], [2.24, 0.26]], 24, wax);
      for (const [a, length] of [[0.2, 1.3], [0.9, 0.6], [1.9, 0.9], [2.8, 1.5], [3.6, 0.7], [4.4, 1.2], [5.4, 0.8]]) {
        const pts = [0, 0.08, 0.31, 0.72, 0.9, 0.97, 1].map((t): P => {
          const rad = 0.412 + 0.024 * t * length, angle = a + 0.045 * Math.sin(t * 5);
          return [Math.sin(angle) * rad, 2.25 - length * t, Math.cos(angle) * rad];
        });
        tube(m, pts, (t) => [0.095, 0.115, 0.084, 0.063, 0.082, 0.062, 0.012][Math.round(t * 6)], { ...wax, solid: false }, { n: 8 });
      }
      m.bar([0, 2.23, 0], [0, 2.6, 0], 0.035, deco({ tint: 0x402732 }), 6);
      m.lathe(0, 2.46, 0, [[0, 0.04], [0.16, 0.17], [0.34, 0.15], [0.62, 0.05], [0.8, 0.01]], 8, { tint: 0xffe4b0, glow: 1.6, solid: false });
    });
  });
  r.mark('bell', 0, 0, -1.4);
  r.mark('bed', 1.2, 0.2, -2.6, 0.23);
  // Light escapes from under the bell through the open front.
  m.lamp(1.58, 1.16, -1.35, 0xff9c59, 6.5, 3.1);
  r.halo(1.54, 0.86, -1.25, 0xffad66, 2.1, 0.36, 0.12);
  m.lamp(-1.7, 3.5, -3.2, 0xffb070, 24, 6.4);
  m.lamp(6.3, 3.6, 7.6, 0xffb686, 11, 1.55);
  m.lamp(-8, 12.6, -2.6, 0xe0a8b8, 8, 1);
  r.halo(-1.7, 3, -3.3, k.hue.lamp, 4.4, 0.6, 0.5);

  hung(m, r, 3, 10, 12, (x, z) => roof(x, z), (x, z) => Math.hypot(x, z) > 5 && x > -4);
  k.button(m, -4.6, ground(-4.6, 6.6) + 0.05, 6.6, 1.7, { tilt: 0.14, yaw: 1, tint: 0xd8a898 });
  k.button(m, 5.6, ground(5.6, -5.9) + 0.02, -6.3, 1.2, { tilt: 0.7, yaw: 2.2, tint: 0xc8a0a8 });
  r.mark('mo-page-lantern', 3.4, ground(3.4, -5.6) + 0.1, -5.6);
  for (const [x, y, z] of [[2, 4, 1], [-3, 5, 0], [1, 6, -4], [4, 3.4, -2], [-2, 7, 2]]) r.mark('moth', x, y, z);
};
