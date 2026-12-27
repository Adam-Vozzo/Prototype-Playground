/**
 * The Ravelled Root: the end of a shawl that has slipped off and hangs down a well. Knotted along its edge, and below that all fringe, in tassels as
 * thick as trees, with their ends in dark water. It has been drinking: the dye goes up out of the water into every thread of it, and is spent
 * before it gets to the top.
 */
import type { Shape } from '../../types';
import { blend, drapes, skin, steps, WOOL } from './coats';
import { deco, fell, k, mix, outdoors, shade, smooth, spline, tau, tube, type Coat, type Mason, type P } from './wood';

const LINEN = 0xe4e0dc,
  DYE = 0x00dcc8,
  INK = 0x0c4c88,
  WELL = 0x44305c;

/** What the dye has done to a thread at a height: the water's colour in the water, and hardly a blush forty metres up. */
const dyed = (y: number, wet: number, q = 0) => {
  const t = (y - wet) / (23 + 7 * Math.sin(q * 2.3));
  return blend(blend(INK, DYE, smooth(-0.3, 0.06, t)), LINEN, smooth(0.08, 1, t) ** 0.8);
};

/** Threads bound together under a knot, from there down: a head, a neck, and a skirt of strands that sways out and comes to its end. */
function tassel(m: Mason, x: number, z: number, y1: number, y0: number, R: number, wet: number, o: { sway?: [number, number]; solid?: boolean; n?: number } = {}) {
  const [sx, sz] = o.sway ?? [0, 0],
    H = y1 - y0,
    n = o.n ?? 10,
    fine = 2,
    wide = (t: number) => R * (t < 0.03 ? mix(0.55, 1, t / 0.03) : t < 0.075 ? mix(1, 0.62, (t - 0.03) / 0.045) : mix(0.62, 1.12, smooth(0.075, 0.5, t)) - 0.18 * smooth(0.7, 1, t)),
    at = (i: number, t: number): P => {
      const a = (i / (n * fine)) * tau + 0.5 * t * Math.sin(x),
        w = wide(t) * (1 + (i % fine ? -0.16 : 0.1) * smooth(0.06, 0.16, t)),
        b = Math.sin(t * Math.PI) + t * 0.4;
      return [x + Math.sin(a) * w + sx * b, y1 - t * H, z + Math.cos(a) * w + sz * b];
    };
  skin(m, at, Array.from({ length: n * fine + 1 }, (_, i) => i), [0, 0.02, 0.045, 0.075, 0.12, 0.24, 0.38, 0.52, 0.66, 0.78, 0.88, 0.95, 1].map((t) => t), { tex: WOOL, solid: o.solid === false ? false : 'cloth', cell: 99 }, {
    flip: true,
    feel: 0.02,
    uv: (i, t) => [(i / (n * fine)) * Math.round(R * 3), (t * H) / 4],
    tint: (i, t) => shade(dyed(y1 - t * H, wet, x + z), i % fine ? 0.74 : 1.06),
    glow: (i, t) => (i % fine ? 0.5 : 1) * (0.06 + 0.46 * smooth(30, 0, y1 - t * H - wet)),
  });
  // Bound round and round.
  for (const t of [0.066, 0.078]) tube(m, Array.from({ length: 11 }, (_, i): P => [x + Math.sin((i / 10) * tau) * R * 0.72 + sx * 0.3 * t, y1 - t * H, z + Math.cos((i / 10) * tau) * R * 0.72]), () => R * 0.12, deco({ tex: 'twist', tint: LINEN, uv: 1, glow: 0.1 }), { n: 5, caps: false });
}

export const rootdrop: Shape = (m, r) => {
  outdoors(r);
  const low = r.flag('#treadler'),
    y = low ? 10 : 21,
    // It has stood where it stands now long enough; what it was higher is still to be seen.
    wool = (tint: number, more: Coat = {}): Coat => ({ tex: WOOL, tint, solid: 'cloth', uv: 3, cell: 4, ...more });
  r.floor({ tex: WOOL, tint: INK, solid: 'cloth', cell: 8, uv: 4 }, { y: 0.02 });
  const back: Coat = { tex: 'plain', tint: 0x20143c, solid: 'cloth', cell: 16 };
  for (const e of ['n', 's', 'e', 'w'] as const)
    drapes(m, r, e, {
      top: 78,
      behind: back,
      tex: WOOL,
      uv: 4,
      deep: 1,
      swing: 0.4,
      every: 1.6,
      rows: 5.2,
      tint: (_x, h) => blend(blend(INK, WELL, smooth(y - 2, y + 9, h)), 0xc8b8d8, smooth(34, 76, h) * 0.9),
      glow: (_x, h) => 0.04 + 0.16 * smooth(y + 5, y, h) + 0.34 * smooth(44, 78, h),
    });
  r.ceiling({ tex: 'plain', tint: 0xecf4f0, glow: 1.3, solid: false, cell: 99 }, { y: 79.4 });

  /* The shelf: the edge of the shawl itself, that caught on something here as it went down. */
  const edge = { thick: 0.9, coat: wool(0xf0e8e0, { glow: 0.12, tex: 'stockinet', uv: 1.6 }), under: wool(0xa898c0, { cell: 5 }) },
    west: P[] = [[-13, 32, 13], [-12.6, 32, 6], [-13, 32, -8]],
    north: P[] = [[-13, 32, -11.6], [-2, 31.4, -13], [8, 30.6, -13]];
  fell(m, west, 5, edge);
  fell(m, north, 4, edge);
  // Turned over along the edge, or it would be a plank.
  for (const line of [west.map((p): P => [p[0] + 2.45, p[1] - 0.3, p[2]]), north.map((p): P => [p[0], p[1] - 0.3, p[2] + 1.95])]) tube(m, spline(line, 10), () => 0.4, { ...wool(0xf0e8e0), glow: 0.12, solid: false }, { n: 8 });
  // Its border in the dye it was meant to have, along the way; knots along the edge of it, and out of each the ends hang down.
  for (const [pts, off, up] of [[west, 1.5, 0.05], [north, 1.2, 0.05]] as const)
    for (const [a, w] of [[off, 0.3], [off - 0.42, 0.1]] as const) {
      const at = (t: number, k2: number): P => {
        const i = Math.min(pts.length - 2, Math.floor(t)),
          [p, q] = [pts[i], pts[i + 1]],
          l = Math.hypot(q[0] - p[0], q[2] - p[2]),
          s = t - i,
          e = a + k2 * w;
        // To the side where it is open: east of the west one, south of the north one.
        return [mix(p[0], q[0], s) - ((q[2] - p[2]) / l) * e, mix(p[1], q[1], s) + up, mix(p[2], q[2], s) + ((q[0] - p[0]) / l) * e];
      };
      skin(m, (u, v) => at(v, u), [1, -1], steps(0.02, pts.length - 1.02, 0.1), { tex: WOOL, solid: false, cell: 99, double: true }, { feel: 0.02, uv: (u, v) => [u, v * 8], tint: () => DYE, glow: () => 0.34 });
    }
  const fringe = (p: P, len: number, i: number) => {
    m.lathe(p[0], p[1] - 0.9, p[2], [[0, 0.14], [0.16, 0.42], [0.5, 0.46], [0.8, 0.26]], 8, deco({ tex: 'twist', tint: 0xf0e8e0, uv: 1, glow: 0.12 }));
    for (const s of [-1, 0, 1]) {
      const pts: P[] = [0, 0.35, 0.7, 1].map((t) => [p[0] + s * (0.16 + 0.2 * t) + 0.12 * Math.sin(i * 2 + t * 4), p[1] - 0.8 - t * len * (1 - 0.06 * Math.abs(s)), p[2] + s * 0.14 + 0.12 * Math.cos(i * 3 + t * 3)]);
      for (let j = 1; j < pts.length; j++) m.bar(pts[j - 1], pts[j], 0.12, deco({ tex: 'twist', tint: dyed((pts[j - 1][1] + pts[j][1]) / 2, y, i), uv: 1, glow: 0.12 + 0.2 * smooth(12, 0, pts[j][1] - y) }), 5);
    }
  };
  for (let i = 0; i < 9; i++) fringe([-10.45 + 0.12 * Math.sin(i), 31.7, 11.6 - i * 2.3], 7 + 2 * Math.sin(i * 1.7), i);
  for (let i = 0; i < 8; i++) fringe([-8.4 + i * 2.2, 31.3 - i * 0.12, -11.1], 7.4 + 2 * Math.sin(i * 2.1), i + 20);

  // The torn corner. Both borders turn down with the cut, leaving the jump clear.
  // Tie the ends with the same knots as the long fringe.
  for (const [pts, i, width, band] of [[west, 2, 2.5, 1.5], [north, 0, 2, 1.2]] as const) {
    const [x, h, z] = pts[i], other = pts[1], l = Math.hypot(x - other[0], z - other[2]),
      dx = (x - other[0]) / l, dz = (z - other[2]) / l, side = i === 0 ? -1 : 1,
      at = (u: number, out: number, down: number): P => [x + dx * out - side * dz * u, h - down, z + dz * out + side * dx * u];
    tube(m, [at(-width, -0.09, 0.26), at(0, -0.045, 0.26), at(width, -0.08, 0.26)], 0.35, deco({ tex: 'stockinet', tint: LINEN, uv: 1.6 }), { n: 9 });
    for (const [u, w] of [[band, 0.3], [band - 0.42, 0.1]]) {
      const turn = [[-l * 0.02, -0.05 + (h - other[1]) * 0.02], [-0.085, -0.116], [0.1, -0.078], [0.284, 0.05], [0.33, 0.29], [0.245, 0.62], [0.06, 0.8], [-0.2, 0.96]];
      for (let i = 1; i < turn.length; i++) {
        const p = (side: number, j: number) => at(u + side * w, turn[j][0], turn[j][1]);
        m.quad(p(-1, i - 1), p(1, i - 1), p(1, i), p(-1, i), deco({ tex: WOOL, tint: DYE, glow: 0.34, double: true }));
      }
    }
    for (let i = 0; i < 4; i++) fringe(at(band - i * 0.82, 0, 0), 1.4 + 0.8 * Math.sin(i * 4 + z), 39 + i);
  }

  /* The fringe: threads as thick as trees, from up where it is day into the water. */
  for (const [x, z, R, top, sx, sz] of [[-6, 2, 1.7, 74, 1.4, -0.6], [5, -5, 2.1, 72, -1, 1.2], [9, 6, 1.6, 74, 0.6, -1.2], [-3, 10, 1.4, 74, -0.8, -1], [2, -2, 1.1, 60, 1, 1]] as const) {
    tassel(m, x, z, top, low ? 4 : 14, R, y, { sway: [sx * 0.6, sz * 0.6] });
    m.bar([x, top - 0.6, z], [x * 0.9, 79.6, z * 0.9], 0.34, deco({ tex: 'twist', tint: LINEN, uv: 1.4, glow: 0.2 }), 7);
  }
  // Twisted ones, no thicker than an arm. Whoever falls can climb out by them.
  for (const [x, z] of [[-9.9, 3], [-7, -10.4], [10.6, -10.8]] as const) {
    const foot = low ? 8 : 18,
      rope = (a: number, b: number, tint: number, glow: number) => m.bar([x, a, z], [x, b, z], 0.17, deco({ tex: 'twist', tint, uv: 1, glow }), 7);
    for (let i = 0, n = Math.ceil((34.4 - foot) / 3); i < n; i++) {
      const [a, b] = [mix(foot, 34.4, i / n), mix(foot, 34.4, (i + 1) / n)];
      rope(a, b, dyed((a + b) / 2, y, 1), 0.3);
    }
    m.hold([x, low ? 8.4 : 19, z], [x, 34, z], 'pole');
    tube(m, spline([[x, 34.3, z], [x - 0.6, 37, z], [x - 2, 40, z], [x * 0.75, 58, z * 0.8], [x * 0.7, 79, z * 0.7]], 12), () => 0.17, deco({ tex: 'twist', tint: 0xf0e4e8, uv: 1, glow: 0.2 }), { n: 6 });
  }
  r.water(0, y, 0, 30.8, 30.8, y - 0.1, 0x0c4c70, {});
  k.lanternPost(m, r, -13.6, 32, 3, { kind: 'post', h: 3, reach: 18 });
  // Day from above, and the dye throws a little of it back.
  m.lamp(3, 72, 3, 0xdceef0, 46, 2.6);
  m.lamp(4, 46, 2, 0xc8e0ec, 30, 1.6);
  m.lamp(2, y + 4, 2, 0x50f0e0, 24, 1.8);
  r.mist(0, y, 0, 30, 9, 30, 0x70d8d8, 0.01);
  for (const [x, z] of [[4, 4], [-4, -6], [8, 10], [-8, 8]]) r.mark('glim', x, y - 3, z);
  for (const [x, h, z] of [[7.6, 0.88, -1.4], [11.8, 0.82, 3], [12.8, 0.64, 8], [13, 0.36, 12.4], [13.3, 0.13, 15.2]]) r.mark('dive', x, y * h, z);
  r.mark('den', 7, 30.7, -13);
  r.mark('den', -13, 32, 12);
};
