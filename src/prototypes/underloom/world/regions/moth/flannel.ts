/**
 * The Hole in the Wood: grey flannel, the last of it, and past it is somewhere else. A door in it has been sewn shut in madder red, twice round. The
 * grubs have eaten the flannel to lace, up to the red from every side, and there they have stopped: so that the door stands in a sun of
 * holes with the day behind them. Once she has called them they are not so particular.
 */
import type { Shape } from '../../types';
import { blend, drapes, eaten, gather, laid, once, outside, puffball, skin, steps, stitching, WOOL, type Hole } from './coats';
import { awake, deco, draped, land, mix, onFace, outdoors, post, smooth, swell, tau, track, tube, type Coat, type P } from './wood';

const GREY = 0x8088a0,
  PALE = 0xd0d4e0,
  DARK = 0x3c4258,
  MADDER = 0xf02440,
  DAY = 0xfff2dc;

export const hole: Shape = (m, r) => {
  outdoors(r);
  const down = track([[-14.4, 14, -5.7], [-9, 13.8, -5.2], [-9.4, 11.4, 3], [-3, 8.4, 7.6], [4.4, 5.4, 6.4], [6, 3, 0.4], [3.6, 0.6, -5.4], [2.3, 0, -12.4]], 2.6),
    east = track([[6, 3, 0.4], [9, 1, 5.4], [10.4, 0, 8.3], [14.4, 0, 8.3]], 2.6),
    s = swell(r),
    ground = once(draped([down, east], (x, z) => s(x, z, 7) * 0.5, 2)),
    lies = laid(r, ground, { step: 1.3 }),
    door = r.doors['ro-moth'],
    at = { x: door?.at[2] ?? 8.3, y: 1.5 },
    sun = (x: number, z: number) => smooth(17, 2, Math.hypot(x - 14, z - at.x));
  /* The sun: rings of bites round the door, long ones, pointing at it. The first ring stops where the red begins. */
  const more = awake(r) ? 1.24 : 1,
    rings = [3.35, 4.75, 6.6, 9, 12.1, 16.2],
    lace = (x: number, y: number) => {
      const [dx, dy] = [x - at.x, y - at.y],
        R = Math.hypot(dx, dy),
        a = Math.atan2(dy, dx);
      // Never through the red.
      let far = 99;
      for (let n = 1; n < rings.length; n++) {
        const [r0, r1] = [rings[n - 1], rings[n]],
          mid = (r0 + r1) / 2 + 0.15 * Math.cos(a * 7 + n),
          some = [22, 26, 28, 30, 32][n - 1],
          q = (a / tau) * some + n * 0.5 + 0.24 * Math.sin(5 * a + n) + 0.21 * Math.sin(2 * a),
          cell = Math.floor(q),
          own = 0.5 + 0.5 * Math.sin(cell * 12.9 + n * 7.7),
          side = ((q - cell - 0.5) / some) * tau * mid,
          // The further out the fewer and the smaller: they started here.
          size = (n < 2 || own > (n < 4 ? 0.16 : 0.39) ? 1 : 0.02) * mix(0.56, 1.13, own) * more,
          [w, h] = [((tau * mid) / some) * 0.33 * size, (r1 - r0) * 0.4 * size],
          u = side / w,
          v = (R - mid) / h;
        far = Math.min(far, (Math.hypot(u, v) * (1 + 0.1 * Math.sin(Math.atan2(v, u) * 5 + cell)) - 1) * Math.min(w, h));
      }
      return R < rings[0] + 0.1 ? Math.max(far, rings[0] + 0.1 - R) : far;
    },
    TOP = 17;
  land(m, r, ground, {
    step: 1.3,
    uv: 3,
    dry: true,
    coat: () => ({ tex: WOOL, solid: 'cloth', foot: 0 }),
    // The same holes as in the wall. Follow each ray back to the flannel and
    // colour the slope itself, so a fold can never swallow half the light.
    detail: (x, z) => x > 1.3 && x < 13 && z > -2.5 ? 4 : 1,
    soft: (x, z, y, lean) => {
      const on = smooth(2.8, 0.9, Math.min(down.at(x, z).off, east.at(x, z).off));
      const tint = blend(blend(blend(GREY, PALE, 0.55 * on), DAY, 0.55 * sun(x, z)), DARK, smooth(0.6, 1.6, lean) * 0.45),
        d = 13 - x,
        strength = smooth(1.4, 5, x) * smooth(-2.3, 1.5, z) * smooth(12.8, 10, x) * smooth(11.4, 10, z),
        day = strength && strength * smooth(0.2, -0.25, lace(z + d * 0.06, y + d * 0.8));
      return { tint: blend(tint, 0xffe2b6, day * 0.85), glow: 0.04 + 0.05 * on + 0.2 * sun(x, z) + day * 0.62 };
    },
  });

  const back: Coat = { tex: 'plain', tint: 0x242a40, solid: 'cloth', cell: 12 },
    side = (_x: number, y: number) => blend(blend(DARK, GREY, smooth(0, 8, y)), PALE, 0.5 * smooth(8, TOP, y));
  const sewnOn = drapes(m, r, 'e', {
    top: TOP,
    over: ground,
    // The wall behind it is the day itself.
    behind: { tex: 'plain', tint: 0xf5d7b6, glow: 1.04, solid: 'cloth', cell: 99 },
    tex: WOOL,
    uv: 3,
    deep: 0.3,
    swing: 0.7,
    every: 0.42,
    rows: 0.42,
    keep: lace,
    // Thin where they have been at it.
    tint: (x, y) => blend(blend(GREY, PALE, 0.4), 0xd6976a, 0.56 * smooth(0.46, 0, lace(x, y))),
    glow: (x, y) => 0.08 + 0.14 * smooth(0.46, 0, lace(x, y)) + 0.1 * smooth(12, 3, Math.hypot(x - at.x, y - at.y)),
  });
  for (const e of ['n', 's', 'w'] as const)
    drapes(m, r, e, {
      top: TOP,
      over: ground,
      behind: back,
      tex: WOOL,
      uv: 3,
      deep: 0.7,
      swing: 0.6,
      every: 1.1,
      rows: 3.4,
      tint: side,
      glow: (x, y) => 0.03 + 0.06 * smooth(4, TOP, y) + 0.12 * (e === 'n' ? smooth(0, 14, x) : e === 's' ? smooth(0, -14, x) : 0),
      nibbles: e === 'n' ? [[11, 9, 0.5], [8.6, 11.6, 0.36], [12, 13, 0.4], [6, 13.4, 0.24]] : e === 's' ? [[-11.6, 8, 0.52], [-9, 11, 0.4], [-11, 13.6, 0.44], [-5, 12.6, 0.26]] : [],
    });

  // A beech embroidery hoop pinches the last good edge of the lace.
  // Its screw and both brass jaws are up by the left shoulder.
  const rim = (a: number, s: number, lift = 0): P => {
    const R = 7.83 + s;
    return [12.43 - lift + 0.34 * Math.cos(a) + (1.2 + lift) * smooth(1.89, 2.07, a), 7.56 + R * Math.cos(a), 3.18 + R * Math.sin(a)];
  };
  const hoop = steps(-2.53, 2.07, 0.063),
    cross = [[-0.47, -1.13], [-0.43, 0.19], [-0.37, 0.3], [-0.24, 0.32], [-0.16, 0.31], [0.22, 0.32], [0.31, 0.29], [0.38, 0.16], [0.4, -1.18]];
  skin(m, (a, i) => rim(a, cross[i][0], cross[i][1]), hoop, cross.map((_, i) => i), deco({ tex: 'plank', double: true, glow: 0.2 }), {
    sampled: true, uv: (a, i) => [a * 2, i / 8], tint: (_, i) => [0x513045, 0x92533b, 0xedb577, 0xb26538, 0x683139, 0xe2a568, 0xffd090, 0xac6346, 0x573449][i],
  });
  const brass = deco({ tex: 'iron', tint: 0xffbc65, glow: 0.34 });
  for (const a of [-1.38, -1.08]) {
    tube(m, [rim(a, -0.32, -0.34), rim(a, -0.38, 0.46), rim(a, 1.4, 0.46), rim(a, 1.4, -0.45)], 0.24, brass, { n: 8, mitre: true });
    m.bar(rim(a, 0, 0.33), rim(a, 0, 0.75), 0.13, brass, 8);
  }
  const bolt = (t: number) => rim(-1.23 + t / 9, 1 + t * t / 18, 0.36);
  m.bar(bolt(-2), bolt(2.35), 0.15, brass, 10);
  m.bar(bolt(1.88), bolt(2.45), 0.45, brass, 14);
  for (let i = -8; i < 6; i++) m.bar(bolt(i * 0.18), bolt(i * 0.18 + 0.065), 0.2, brass, 7);
  for (const a of [-2.1, -0.78, 0.5, 1.21, 1.78])
    for (let i = 0; i < 3; i++) {
      const t = a + i * 0.05;
      tube(m, [rim(t, -0.78, -1.3), rim(t, -0.54, 0.43), rim(t + 0.02, 0.49, 0.43), rim(t + 0.02, 0.78, -1.35)], 0.106, deco({ tex: 'twist', tint: MADDER, glow: 0.26 }), { n: 6, mitre: true });
    }

  /* The red: twice round, every stitch as long as an arm, doubled thread, and the knot of it. */
  const thread = deco({ tex: 'twist', tint: MADDER, uv: 0.7, glow: 0.5 }),
    arch = (R: number, d: number): [number, number] => {
      // Up one side, over, and down the other. `d` in metres from the ground.
      const up = at.y + 1.1,
        over = Math.PI * R;
      return d < up ? [at.x - R, d] : d < up + over ? [at.x - Math.cos((d - up) / R) * R, up + Math.sin((d - up) / R) * R] : [at.x + R, 2 * up + over - d];
    };
  onFace(m, r, sewnOn, (on) => {
    for (const [R, off] of [[1.95, 0], [2.6, 0.4]] as const) {
      const all = 2 * (at.y + 1.1) + Math.PI * R,
        n = Math.round(all / 0.86);
      for (let i = 0; i < n; i++) {
        const [a, b] = [((i + 0.12 + off * 0.3) / n) * all, ((i + 0.8 + off * 0.3) / n) * all];
        if (b > all) continue;
        for (const e of [-0.075, 0.075]) tube(m, [a, mix(a, b, 0.5), b].map((d, j): P => { const [x, y] = arch(R + e, Math.min(d, 2 * (at.y + 1.1) + Math.PI * (R + e))); return on(x, y, j === 1 ? 0.12 : -0.02); }), () => 0.072, thread, { n: 5 });
      }
    }
    // Crossed over the door itself, corner to corner, as one sews on a button that is not to come off again.
    tube(m, [0, 0.3, 0.6, 1].map((t): P => on(at.x + 2.6 + 0.24 * Math.sin(t * 5), 0.9 - t * 0.86, 0.2 + 0.2 * t)), () => 0.06, thread, { n: 5 });
  });

  // It has lost its red all along the way here: one follows that.
  stitching(m, lies, down.pts.filter((p) => p[0] > -12.4 && p[2] > -9.4 ), { side: 1.4, tint: MADDER, wide: 0.21, every: 2.2, glow: 0.3, hole: 0x905868 });
  stitching(m, lies, east.pts.filter((p) => p[2] > 1.8 && p[0] < 11.4), { side: 1.3, tint: MADDER, wide: 0.21, every: 2, glow: 0.3, hole: 0x905868 });

  // Where the down of the cuffs has caught, all the way home to First Fold.
  for (const [x, z, size] of [[-9, 1, 0.25], [-8.7, 1.4, 0.19], [-2, 6.2, 0.39], [4.6, 4.1, 0.34], [4.8, 3.5, 0.17], [4.5, -1.8, 0.29], [3.1, -4.6, 0.41], [2.9, -5.2, 0.24], [1.4, -8, 0.28], [1, -9.9, 0.38]]) puffball(m, [x, lies(x, z), z], size);
  m.lamp(2.2, 2.9, -10.7, 0xffcb8e, 10, 2.4);

  /* What it hangs from, gathered; and overhead. */
  for (const [x, z, t, a, b] of [[-10, 9.4, 1.3, 0.8, -0.5], [10, -8, 1.2, -0.5, 0.7], [-4, -9, 1, 0.5, 0.5]] as const) gather(m, x, ground(x, z) - 0.3, z, 16.6, t, { sampled: true, crown: Math.min(3.4, t * 3), foot: 1.8, over: ground, lean: [a, b], tex: WOOL, uv: 3, tint: (h) => blend(blend(DARK, GREY, 0.5 + h), PALE, 0.4 * h), glow: (h) => 0.03 + 0.08 * h });
  const rents: Hole[] = [{ u: 10, v: 7, r: 1.3 }, { u: 11.4, v: 2.4, r: 0.8 }, { u: 7, v: 9.6, r: 0.8 }, { u: 11, v: -3, r: 0.7 }, { u: 5.4, v: 5, r: 0.5 }, { u: 1, v: 9, r: 0.45 }];
  r.ceiling({ tex: 'plain', tint: DAY, glow: 1.3, solid: false, cell: 99 }, { y: 19.4 });
  const roof = (x: number, z: number): P => [x, 17.4 - 1.1 * Math.abs(Math.sin(x * 0.27 + 0.4)) + 0.5 * Math.sin(z * 0.34), z];
  eaten(m, steps(-13.8, 13.8, 1.3), steps(-11.8, 11.8, 1.3), roof, (x, z) => outside(rents, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 3, z / 3], { tint: (x, z) => blend(GREY, DAY, 0.6 * sun(x, z) + 0.6 * smooth(0.7, 0, outside(rents, x, z))), glow: (x, z) => 0.05 + 0.18 * sun(x, z) + 0.3 * smooth(0.7, 0, outside(rents, x, z)) });

  post(m, r, -11.4, 14, -3, { h: 2.6, cold: true });
  post(m, r, 4.8, ground(4.8, -9.6), -9.6, { h: 2.8 });
  // What comes through the lace.
  m.lamp(10.6, 6, 7.4, 0xffecc8, 26, 3);
  m.lamp(-4, 13, 0, 0xc8d4f0, 20, 1.2);
  r.halo(13, 5, at.x, 0xfff0d0, 9, 0.35, 0.05);
  r.mark('mo-page-hole', 11.4, ground(11.4, 10.4), 10.4);
  r.mark('sewn', 13.2, 0, 8.3, -Math.PI / 2);
};
