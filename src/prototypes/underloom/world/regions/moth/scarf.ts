/**
 * The Gully: down the inside of a buttoned duffel coat at night. Its two fronts lean together overhead, held by toggles as long as boats, and what day
 * there is comes down through the slit between them. Down there somebody's scarf has been laid, striped, from the door to the bottom of it, over
 * the cloth that stands across the end and out at the other side. That is the way. There are lights, too: they know a different one.
 */
import type { Shape } from '../../types';
import { blend, drapes, laid, once, skin, steps, stitching, WOOL } from './coats';
import { chimney, deco, draped, k, land, mix, outdoors, post, shade, smooth, spline, swell, track, tube, type Coat, type Mason, type P } from './wood';

const LODEN = 0x3f6a58,
  MOSS = 0x7ea68c,
  DARK = 0x1c3a34,
  LOUD = 0xff3c88,
  CREAM = 0xfff2dc;

/** A knitted band over rows of points from its left edge to its right, one colour a row: stripes as they are knitted, not as they are painted. */
function knitted(m: Mason, rows: P[][], tint: (row: number) => number, glow: number) {
  const n = rows.map((row, j) =>
    row.map((_, i): P => {
      const [a, b, e, f] = [row[Math.max(0, i - 1)], row[Math.min(row.length - 1, i + 1)], rows[Math.max(0, j - 1)][i], rows[Math.min(rows.length - 1, j + 1)][i]],
        [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        [X, Y, Z] = [f[0] - e[0], f[1] - e[1], f[2] - e[2]],
        q: P = [y * Z - z * Y, z * X - x * Z, x * Y - y * X],
        l = Math.hypot(...q) || 1;
      return [q[0] / l, q[1] / l, q[2] / l];
    }),
  );
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < rows[0].length; i++) {
      const at = [[j - 1, i - 1], [j - 1, i], [j, i], [j, i - 1]] as const,
        t = tint(j);
      m.quad(...(at.map(([a, b]) => rows[a][b]) as [P, P, P, P]), { tex: 'stockinet', solid: false, cell: 99, double: true }, at.map(([a, b]) => [b * 0.25, a * 0.45] as [number, number]), {
        nor: at.map(([a, b]) => n[a][b]),
        // Ribs: dark between two of them.
        tint: at.map(([, b]) => shade(t, b % 2 ? 1.08 : 0.8)),
        glow: at.map(([, b]) => glow * (b % 2 ? 1 : 0.7)),
      });
    }
}

export const gully: Shape = (m, r) => {
  outdoors(r);
  const main = track([[0.3, 20, 32.4], [0.3, 20, 26.6], [6.6, 18, 19], [2.4, 16, 10], [-4.6, 14.4, 2], [2.6, 11.4, -5], [8.6, 8, -11.4], [1, 4.6, -16.4], [-7.6, 1.8, -20.4], [-7, 0.2, -26.4], [0.6, 0, -26]], 3),
    side = track([[-4.6, 14.4, 2], [-8.4, 14, -4.6], [-11.4, 14, -7.7], [-16.4, 14, -7.7]], 2.8),
    pass = track([[6.6, 18, 19], [11.4, 14.6, 10], [12, 10.4, 0], [8.6, 8, -11.4]], 2),
    // The way out east, behind the standing fold.
    out = track([[7.2, 0, -26.4], [12.4, 0, -25], [16.4, 0, -21.7]], 2.6),
    s = swell(r),
    ways = [main, side, pass, out],
    ground = once(draped(ways, (x, z) => s(x, z, 8) * 0.8, 2.6)),
    lies = laid(r, ground, { step: 1.6 });
  land(m, r, ground, {
    step: 1.6,
    uv: 3,
    dry: true,
    coat: () => ({ tex: WOOL, solid: 'cloth', foot: 0 }),
    soft: (x, z, _y, lean) => {
      const on = Math.max(smooth(3.6, 1, main.at(x, z).off), 0.7 * smooth(3, 1, Math.min(side.at(x, z).off, out.at(x, z).off))),
        lit = smooth(9, 0, Math.abs(x));
      return { tint: blend(blend(blend(DARK, LODEN, 0.4 + 0.6 * lit), MOSS, 0.6 * on + 0.15 * lit), DARK, smooth(0.6, 1.6, lean) * 0.6), glow: 0.03 + 0.07 * on };
    },
  });

  /* The coat. Its sides, and its fronts that lean in over one until they nearly meet. */
  const back: Coat = { tex: 'plain', tint: 0x0c1c1a, solid: 'cloth', cell: 14 },
    high = (x: number) => 21.6 + 4.6 * (1 - (Math.abs(x) / 15.6) ** 2.2);
  for (const e of ['e', 'w', 'n', 's'] as const)
    drapes(m, r, e, {
      top: e === 'n' || e === 's' ? 27.4 : 23,
      over: ground,
      behind: back,
      tex: WOOL,
      uv: 3,
      deep: 0.9,
      swing: 0.8,
      every: 1.5,
      rows: 5,
      tint: (_x, y) => blend(blend(DARK, LODEN, smooth(0, 12, y)), MOSS, smooth(10, 27, y) * 0.8),
      glow: (_x, y) => 0.03 + 0.16 * smooth(8, 27, y),
    });
  const SLIT = (z: number) => 2 + 0.5 * Math.sin(z * 0.21 + 1) - 1.2 * Math.max(0, Math.cos((z / 12.4) * Math.PI)) ** 6;
  r.ceiling({ tex: 'plain', tint: 0xd4f0dc, glow: 1.35, solid: false, cell: 99 }, { y: 27.7 });
  for (const q of [-1, 1]) {
    const lip = (u: number, z: number): P => {
      const x = mix(16, SLIT(z) * (q > 0 ? 1 : 0.8), u);
      return [q * x, high(x) + 0.35 * Math.sin(z * 0.7 + x * 0.3 + q) * smooth(1, 0.6, u) + (u > 0.97 ? 0.35 : 0), z];
    };
    skin(m, lip, [0, 0.16, 0.34, 0.52, 0.7, 0.85, 0.95, 1], steps(-31.6, 31.6, 1.55), { tex: WOOL, solid: 'cloth', cell: 99 }, {
      flip: q > 0,
      feel: 0.02,
      uv: (u, z) => [u * 5, z / 3],
      tint: (u, z) => shade(blend(blend(DARK, LODEN, 0.5 + 0.5 * u), 0xc4e4c4, smooth(0.72, 1, u) * 0.75), 0.92 + 0.12 * Math.sin(z * 0.7 + q)),
      glow: (u) => 0.03 + 0.5 * smooth(0.7, 1, u) ** 2,
    });
    // Turned in along the edge, and sewn.
    for (let i = 0; i < 26; i++) {
      const [a, b] = [lip(0.86, -31 + i * 2.4), lip(0.86, -29.6 + i * 2.4)];
      tube(m, [a, b].map((p): P => [p[0], p[1] - 0.06, p[2]]), () => 0.07, deco({ tex: 'twist', tint: 0xb8d4b0, uv: 1, glow: 0.12 }), { n: 4 });
    }
  }
  // Toggles, each through its loop.
  const horn = deco({ tex: 'buttonhorn', tint: 0xe8d8b8, uv: 1.4, glow: 0.12 }),
    cord = deco({ tex: 'twist', tint: 0xa88c68, uv: 1, glow: 0.05 });
  for (const z of [-24.8, -12.4, 0, 12.4, 24.8]) {
    const y = high(1) - 0.5;
    tube(m, spline([[0.2, y, z - 2.6], [0.1, y - 0.16, z], [0.2, y, z + 2.6]], 9), (t) => 0.62 * Math.sin(0.35 + t * 2.44) ** 0.6, horn, { n: 9 });
    for (const q of [-1, 1]) for (const d of [-0.5, 0.5]) tube(m, spline([[q * 6.4, high(6.4) - 0.1, z + d * 2.2], [q * 3.4, high(3.4) - 0.2, z + d * 1.4], [q * 1, y + 0.3, z + d * 0.9], [-q * 0.5, y + 0.2, z + d * 0.4]], 9), () => 0.17, cord, { n: 5 });
    for (const q of [-1, 1]) m.lathe(q * 6.4, high(6.4) - 0.5, z, [[0, 0.1], [0.12, 1.3], [0.6, 1.4]], 12, deco({ tex: WOOL, tint: 0x8c6c4c, uv: 2 }));
  }

  // One that came off lies where it rolled to.
  {
    const [x, z] = [-2.6, -23],
      y = (a: number, b: number) => ground(a, b) + 0.46;
    tube(m, spline([[x - 2.2, y(x - 2.2, z - 0.8), z - 0.8], [x, y(x, z) - 0.04, z], [x + 2.2, y(x + 2.2, z + 0.8), z + 0.8]], 9), (t) => 0.62 * Math.sin(0.35 + t * 2.44) ** 0.6, { ...horn, solid: 'wood' }, { n: 9 });
    tube(m, spline([[x, y(x, z) + 0.6, z], [x + 0.8, y(x + 0.8, z - 0.8) - 0.3, z - 0.8], [x - 0.2, y(x - 0.2, z - 2) - 0.3, z - 2], [x - 1.8, y(x - 1.8, z - 1.6) - 0.32, z - 1.6]], 12), () => 0.14, cord, { n: 5 });
  }

  /* One cloth still standing, from side to side: over it with `ladder`, or on the breath that comes up in front of it. */
  const wool = (tint: number): Coat => ({ tex: WOOL, tint, solid: 'cloth', cell: 3, uv: 3 }),
    face = (at: (u: number, v: number) => P, from: number, to: number, flip = false) =>
      skin(m, at, steps(from, to, 0.62), [0, 0.25, 0.55, 0.85, 1], { tex: WOOL, solid: false, cell: 99 }, { flip, feel: 0.02, uv: (u, v) => [u / 3, v * 3], tint: (u, v) => shade(blend(LODEN, MOSS, 0.2 + 0.7 * v), 0.8 + 0.36 * Math.sin(u * 2.1 + Math.sin(u))), glow: (_u, v) => 0.04 + 0.14 * v }),
    pleat = (u: number, v: number) => 0.06 + 0.26 * (0.5 + 0.5 * Math.sin(u * 2.1 + Math.sin(u))) * (1.2 - v);
  m.box(5.4, 0, -25.6, 0.9, 9.4, 12.4, wool(LODEN), 'b', wool(MOSS));
  m.box(11.04, 0, -19.4, 10.3, 9.36, 0.9, wool(LODEN), 'b', wool(MOSS));
  face((u, v) => [u, v * 9.3, -18.95 + pleat(u, v)], 5, 16);
  face((u, v) => [u, v * 9.3, -19.85 - pleat(u, v)], 5.8, 16, true);
  face((u, v) => [4.95 - pleat(u, v), v * 9.3, u], -27, -19, false);
  face((u, v) => [5.85 + pleat(u, v), v * 9.3, u], -27, -19.8, true);
  for (const line of [[[5.4, 9.2, -31.6], [5.4, 9.2, -25], [5.4, 9.2, -19.4]], [[5.9, 9.13, -19.4], [11, 9.13, -19.4], [16, 9.13, -19.4]]] as P[][]) tube(m, line, () => 0.5, { ...wool(MOSS), solid: false }, { n: 8, caps: false });
  // Folds beside it, near enough to go up between, on both sides of it.
  for (const x of [2.35, 8.95]) {
    m.box(x, 0, -29.8, 1, 8.2, 3.4, wool(LODEN), 'b', wool(MOSS));
    tube(m, [[x, 8, -28.2], [x, 8, -31.5]], () => 0.55, { ...wool(MOSS), solid: false }, { n: 8, caps: false });
    tube(m, [[x, 0, -28.2], [x, 7.9, -28.2]], () => 0.5, { ...wool(LODEN), solid: false }, { n: 8, caps: false });
  }
  chimney(m, [2.85, 0, -29.2], [4.95, 0, -29.2], 8);
  chimney(m, [5.85, 0, -29.2], [8.45, 0, -29.2], 8);
  for (const [x, z] of [[3.6, -22.6], [8, -24]]) {
    m.zone('updraft', x, 0, z, 2, 13, 2, { force: 30 });
    r.mark('breath', x, 0.1, z);
  }

  /* The scarf. */
  const HALF = 1.25,
    across = steps(-HALF, HALF, 0.25),
    along = (pts: P[], every: number) => {
      const long: P[] = [];
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]],
          n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / every));
        for (let j = i === 1 ? 0 : 1; j <= n; j++) long.push([mix(a[0], b[0], j / n), 0, mix(a[2], b[2], j / n)]);
      }
      return long.map((p, i) => {
        const [a, b] = [long[Math.max(0, i - 3)], long[Math.min(long.length - 1, i + 3)]],
          l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
          [dx, dz] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
        return across.map((w, n): P => {
          const [x, z] = [p[0] - dz * w, p[2] + dx * w];
          // Thick, and it has rucked up here and there as it was walked on.
          return [x, lies(x, z) + (n === 0 || n === across.length - 1 ? 0.03 : 0.13) + 0.05 * Math.sin(i * 0.9 + w), z];
        });
      });
    },
    over = (x: number, y: number): P[] => across.map((w) => [x + 0.06 * Math.sin(w * 3 + y), y, -25.6 + w]),
    rows = [
      ...along(main.pts.filter((p) => p[2] < 30 && !(p[2] < -25 && p[0] > 0.4)).concat([[3.8, 0, -25.6]]), 0.45),
      over(4.5, 0.5),
      ...steps(1, 9, 0.45).map((y) => over(4.58, y)),
      over(4.75, 9.6),
      over(5.1, 9.82),
      over(5.7, 9.82),
      over(6.05, 9.6),
      ...steps(1, 9, 0.45).reverse().map((y) => over(6.22, y)),
      over(6.3, 0.5),
      ...along([[7, 0, -25.6], [9, 0, -25.7], [12, 0, -25], [13.9, 0, -23.2]], 0.45),
    ],
    stripe = (j: number) => (j % 6 > 3 ? CREAM : LOUD);
  knitted(m, rows, stripe, 0.4);
  for (const [end, to] of [[rows[0], 1.2], [rows[rows.length - 1], 1.5]] as const) {
    const next = end === rows[0] ? rows[1] : rows[rows.length - 2];
    for (const [i, p] of end.entries()) {
      const [dx, dz] = [p[0] - next[i][0], p[2] - next[i][2]],
        l = Math.hypot(dx, dz) || 1,
        on = (t: number): P => {
          const [x, z] = [p[0] + (dx / l) * t * to + 0.1 * Math.sin(i * 2 + t * 3), p[2] + (dz / l) * t * to + 0.1 * Math.cos(i * 3 + t * 2)];
          return [x, lies(x, z) + 0.09, z];
        };
      tube(m, [0, 0.4, 0.75, 1].map(on), (t) => 0.06 + 0.05 * t, deco({ tex: 'twist', tint: i % 2 ? CREAM : LOUD, uv: 1, glow: 0.3 }), { n: 5 });
    }
  }
  // A thread of it has been pulled out as far as the other door.
  stitching(m, lies, side.pts.filter((p) => p[0] < -6.4 && p[0] > -14.4), { side: 0, tint: LOUD, wide: 0.3, every: 2, glow: 0.3, hole: 0x0c1c1a });

  /* A real lamp at every door. */
  post(m, r, 3.2, 20, 24, { h: 3 });
  post(m, r, -11.8, 14, -5, { h: 3 });
  post(m, r, 13.4, ground(13.4, -24.4), -24.4, { h: 2.6 });
  for (const [x, z] of [[-6, 6], [5, -8], [-3, -17], [-9.6, -24]]) k.mushroom(m, r, x, ground(x, z), z, 1.8, { tint: 0xa8b494 });
  // The day, down through the slit, brighter the further down one looks back from.
  for (const z of [20, 0, -20]) m.lamp(0, 25.4, z, 0xd0f0dc, 32, 1.7);
  m.lamp(-5, 7, -22, 0x90d8c8, 16, 0.9);
  m.lamp(10.6, 6.4, -24.4, 0xa8e0c8, 13, 1.5);
  r.mist(0, 4, -14, 30, 12, 34, 0x6ca898, 0.012);

  /* What the lights lead to, on the left. Nothing here was in a hurry: they lie one behind the other. */
  const bone: Coat = deco({ tex: 'bone', tint: 0xece6d8, glow: 0.12 });
  for (let i = 0; i < 6; i++) {
    const [x, z] = [-9.2 - i * 0.62, -20.2 - i * 0.72 + Math.sin(i * 2) * 0.12],
      y = ground(x, z);
    m.lathe(x, y + 0.02, z, [[0, 0.12], [0.1, 0.2], [0.24, 0.2], [0.34, 0.08]], 8, bone);
    for (const d of [0.28, 0.44]) tube(m, [-0.34, 0, 0.34].map((e): P => [x - d + e * 0.72, y + 0.1 + 0.12 * (1 - Math.abs(e) * 2.6), z - d - e * 0.6]), () => 0.045, bone, { n: 5 });
    tube(m, [[x - 0.2, y + 0.08, z - 0.22], [x - 0.6, y + 0.08, z - 0.66]], () => 0.05, bone, { n: 5 });
  }
  // And the light that goes there: along the scarf with you as far as its second bend, and there it doesn't turn.
  for (const [x, z] of [[5.8, 16.6], [2.4, 10], [-1.4, 5.6], [-5.4, 0.6], [-7, -5.4], [-7.6, -11.6], [-8.8, -17], [-11.4, -21.4]]) r.mark('lead', x, ground(x, z), z);
  r.mark('mo-notion-candle', -12.2, ground(-12.2, -24.6), -24.6);
  r.mark('den', -11.6, ground(-11.6, -22), -22);
  r.mark('den', 13, ground(13, 14), 14);
  r.mark('den', -9, ground(-9, 13), 13);
  r.mark('crumb', 6, ground(6, 16), 16);
  r.mark('crumb', -6, ground(-6, -22), -22);
};
