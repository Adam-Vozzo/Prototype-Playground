/**
 * The Hole in the Wood: grey flannel, the last of it, and past it is somewhere else. A door in it has been sewn shut in madder red, twice round. The
 * grubs have eaten the flannel to lace, up to the red from every side, and there they have stopped: so that the door stands in a sun of
 * holes with the day behind them. Once she has called them they are not so particular.
 */
import type { Shape } from '../../types';
import { blend, drapes, eaten, gather, laid, once, outside, steps, stitching, WOOL, type Hole } from './coats';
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
  land(m, r, ground, {
    step: 1.3,
    uv: 3,
    dry: true,
    coat: () => ({ tex: WOOL, solid: 'cloth', foot: 0 }),
    soft: (x, z, _y, lean) => {
      const on = smooth(2.8, 0.9, Math.min(down.at(x, z).off, east.at(x, z).off));
      return { tint: blend(blend(blend(GREY, PALE, 0.55 * on), DAY, 0.55 * sun(x, z)), DARK, smooth(0.6, 1.6, lean) * 0.45), glow: 0.04 + 0.05 * on + 0.2 * sun(x, z) };
    },
  });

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
          mid = (r0 + r1) / 2,
          some = [22, 26, 28, 30, 32][n - 1],
          q = (a / tau) * some + n * 0.5,
          cell = Math.floor(q),
          own = 0.5 + 0.5 * Math.sin(cell * 12.9 + n * 7.7),
          side = ((q - cell - 0.5) / some) * tau * mid,
          // The further out the fewer and the smaller: they started here.
          size = (n < 4 || own > 0.36 ? 1 : 0.02) * mix(0.8, 1.12, own) * more,
          [w, h] = [((tau * mid) / some) * 0.33 * size, (r1 - r0) * 0.4 * size],
          u = side / w,
          v = (R - mid) / h;
        far = Math.min(far, (Math.hypot(u, v) * (1 + 0.1 * Math.sin(Math.atan2(v, u) * 5 + cell)) - 1) * Math.min(w, h));
      }
      return R < rings[0] + 0.1 ? Math.max(far, rings[0] + 0.1 - R) : far;
    },
    TOP = 17;
  const back: Coat = { tex: 'plain', tint: 0x242a40, solid: 'cloth', cell: 12 },
    side = (_x: number, y: number) => blend(blend(DARK, GREY, smooth(0, 8, y)), PALE, 0.5 * smooth(8, TOP, y));
  const sewnOn = drapes(m, r, 'e', {
    top: TOP,
    over: ground,
    // The wall behind it is the day itself.
    behind: { tex: 'plain', tint: 0xffecd0, glow: 1.5, solid: 'cloth', cell: 99 },
    tex: WOOL,
    uv: 3,
    deep: 0.3,
    swing: 0.7,
    every: 0.42,
    rows: 0.42,
    keep: lace,
    // Thin where they have been at it.
    tint: (x, y) => blend(blend(GREY, PALE, 0.4), DAY, 0.8 * smooth(0.34, 0, lace(x, y))),
    glow: (x, y) => 0.1 + 0.4 * smooth(0.34, 0, lace(x, y)) + 0.1 * smooth(12, 3, Math.hypot(x - at.x, y - at.y)),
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
  stitching(m, lies, down.pts.filter((p) => p[0] > -12.4 && p[2] > -9.4 ), { side: 1.4, tint: MADDER, wide: 0.3, every: 2.2, glow: 0.26, hole: 0x1c2034 });
  stitching(m, lies, east.pts.filter((p) => p[2] > 1.8 && p[0] < 11.4), { side: 1.3, tint: MADDER, wide: 0.3, every: 2, glow: 0.3, hole: 0x1c2034 });

  /* What it hangs from, gathered; and overhead. */
  for (const [x, z, t, a, b] of [[-10, 9.4, 1.3, 0.8, -0.5], [10, -8, 1.2, -0.5, 0.7], [-4, -9, 1, 0.5, 0.5]] as const) gather(m, x, ground(x, z) - 0.3, z, 16.6, t, { crown: Math.min(3.4, t * 3), foot: 1.8, over: ground, lean: [a, b], tex: WOOL, uv: 3, tint: (h) => blend(blend(DARK, GREY, 0.5 + h), PALE, 0.4 * h), glow: (h) => 0.03 + 0.08 * h });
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
  // And lies on the slope, every bite of it, drawn out long.
  const falls = (x: number, y: number): P => {
    let t = 0;
    for (; t < 24; t += 0.05) if (lies(13 - t, x - t * 0.06) > y - t * 0.8) break;
    return [13 - t, lies(13 - t, x - t * 0.06) + 0.035, x - t * 0.06];
  };
  for (let n = 1; n < 5; n++) {
    const [some, r0, r1] = [[22, 26, 28, 30][n - 1], rings[n - 1], rings[n]];
    for (let i = 0; i < some; i++) {
      const a = ((i + 0.5 - n * 0.5) / some) * tau,
        R = (r0 + r1) / 2,
        [w, h] = [((tau * R) / some) * 0.3, (r1 - r0) * 0.36],
        rim = Array.from({ length: 9 }, (_, j): [number, number] => {
          const [u, v] = [Math.cos((j / 8) * tau) * w, R + Math.sin((j / 8) * tau) * h];
          return [at.x + Math.cos(a) * v - Math.sin(a) * u, at.y + Math.sin(a) * v + Math.cos(a) * u];
        });
      if (rim.some(([x, y]) => y < 3.4 || y > TOP - 1 || Math.abs(x) > 10.6)) continue;
      const q = rim.map(([x, y]) => falls(x, y)),
        mid = falls(at.x + Math.cos(a) * R, at.y + Math.sin(a) * R);
      mid[1] += 0.03;
      if (q.some((e) => Math.hypot(e[0] - mid[0], e[1] - mid[1], e[2] - mid[2]) > 3 || e[0] < -9)) continue;
      const soft = smooth(-9, 6, mid[0]),
        half = rim.map(([x, y]) => falls(mix(at.x + Math.cos(a) * R, x, 0.55), mix(at.y + Math.sin(a) * R, y, 0.55)));
      for (const f of Array.from({ length: 8 }, (_, j): [P, P, P, P][] => [[half[j], q[j], q[j + 1], half[j + 1]], ...(j % 2 ? [] : [[mid, half[j], half[j + 1], half[j + 2]] as [P, P, P, P]])]).flat()) m.quad(...f, { tex: WOOL, tint: blend(PALE, 0xfff0d8, 0.4 + 0.6 * soft), glow: 0.16 + 0.34 * soft, solid: false, double: true, cell: 99 }, undefined, { nor: [0, 1, 2, 3].map(() => [0, 1, 0] as P) });
    }
  }
  r.mark('mo-page-hole', 11.4, ground(11.4, 10.4), 10.4);
  r.mark('sewn', 13.2, 0, 8.3, -Math.PI / 2);
};
