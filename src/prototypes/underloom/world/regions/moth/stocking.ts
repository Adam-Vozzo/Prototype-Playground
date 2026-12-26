/**
 * The Silk Shaft: the inside of a silk stocking that hangs by its top. Down in the foot of it it is night, and with every ladder one gets up it is more
 * day. It has laddered in four places, one above the other, and the light comes in there: where it has, one can climb.
 */
import type { Shape } from '../../types';
import { blend, drapes, eaten, outside, skin, steps, WOOL, type Hole } from './coats';
import { CLIMB } from './jumper';
import { awake, cap, chimney, deco, fell, k, mix, outdoors, shade, smooth, thread, tube, wings, type Coat, type P } from './wood';

/** How light the silk is, by how high: ink, slate, dove, pearl. */
const silk = (y: number) => (y < 34 ? blend(0x2c3c78, 0x6484c4, smooth(0, 34, y)) : y < 62 ? blend(0x6484c4, 0xb4c8e8, smooth(34, 62, y)) : blend(0xb4c8e8, 0xe6eefa, smooth(62, 84, y))),
  through = (y: number) => 0.12 + 0.74 * smooth(4, 80, y),
  TOPS = [28, 44, 62, 78];

/** A ladder: what is left when one thread of it has gone. Light, and the rungs across it, running out to nothing at both ends. In a frame whose z looks into the room. */
function ladder(m: Parameters<Shape>[0], y0: number, y1: number, wide: number, bright = 1.5) {
  const n = Math.round((y1 - y0) / 1.1),
    half = (t: number) => (wide / 2) * Math.min(1, 4.4 * t, 4.4 * (1 - t)) ** 0.7,
    edge = (t: number, s: number) => s * (half(t) + 0.07 * Math.sin(t * 40 + s)),
    row = (i: number): [number, number] => [i / n, mix(y0, y1, i / n)];
  for (let i = 0; i < n; i++) {
    const [[a, A], [b, B]] = [row(i), row(i + 1)],
      c = [0, 1].map((e) => blend(CLIMB, 0xc8ffe0, 0.4 + 0.45 * smooth(20, 84, e ? B : A)));
    m.quad([edge(a, -1), A, 0], [edge(a, 1), A, 0], [edge(b, 1), B, 0], [edge(b, -1), B, 0], { tex: WOOL, tint: CLIMB, solid: false, cell: 99 }, undefined, { nor: [0, 1, 2, 3].map(() => [0, 0, 1] as P), tint: [c[0], c[0], c[1], c[1]], glow: [bright, bright, bright, bright] });
  }
  for (let y = y0 + 0.5; y < y1 - 0.3; y += 0.62) {
    const w = half((y - y0) / (y1 - y0)) + 0.06;
    m.bar([-w, y + 0.05, 0.075], [w, y - 0.05, 0.075], 0.045, deco({ tex: 'plain', tint: shade(silk(y), 0.7) }), 4);
  }
  // Its two edges have rolled.
  for (const s of [-1, 1]) tube(m, steps(0, 1, 0.1).map((t): P => [edge(t, s) + s * 0.04, mix(y0, y1, t), 0.05]), () => 0.09, deco({ tex: 'silk', tint: silk((y0 + y1) / 2), uv: 1 }), { n: 5, caps: false });
}

export const silkshaft: Shape = (m, r) => {
  outdoors(r);
  const back: Coat = { tex: 'plain', tint: 0x0e1630, solid: 'cloth', cell: 12 };
  for (const side of ['n', 's', 'e', 'w'] as const) drapes(m, r, side, { top: 86.6, behind: back, tex: WOOL, uv: 4, deep: 0.3, swing: 0.12, every: 0.8, rows: 5.5, tint: (_x, y) => silk(y), glow: (_x, y) => through(y) });
  r.floor({ tex: WOOL, tint: 0x3a4c84, solid: 'cloth', cell: 6 }, { y: 0.02 });

  /* The way in, a web below it for whoever slips, and the thread back up. */
  const shelf = (y: number) => ({ coat: { tex: 'herringbone' as const, tint: blend(silk(y), 0xffffff, 0.6), solid: 'cloth' as const, uv: 2.6 }, under: { tex: WOOL, tint: silk(y), solid: 'cloth' as const, uv: 4, cell: 6 } });
  fell(m, [[-6, 16, 9.4], [11.2, 16, 9.4]], 4.4, shelf(16));
  fell(m, [[9.9, 16.03, 7.6], [9.9, 16.03, 3]], 2.8, shelf(16));
  m.box(0, 8.4, -2, 22.8, 0.2, 18, { tex: 'web', tint: 0x8ca0d8, solid: 'web', cell: 6, uv: 7 });
  thread(m, 1.4, 8.7, 16.8, 6.95, Math.PI, CLIMB);

  /*
   * Four great folds of it, each going up further than the last. Between each and the side is a chimney; its top is where you get your breath, and from
   * there a ledge goes round the corner to the foot of the next.
   */
  const turn = (n: number, x: number, z: number): [number, number] => (n === 0 ? [x, z] : n === 1 ? [z, -x] : n === 2 ? [-x, -z] : [-z, x]);
  TOPS.forEach((top, i) => {
    const [px, pz] = turn(i, 6.2, 6.1),
      foot = i ? TOPS[i - 1] : 16,
      [ax, az] = turn(i, 8.95, 5.8),
      [bx, bz] = turn(i, 11.15, 5.8),
      [sx, sz] = turn(i, 11.4, 5.8),
      on = i % 2,
      body: Coat = { tex: WOOL, tint: shade(silk(foot + 4), 0.8), solid: 'cloth', cell: 9 };
    m.box(px, 0, pz, 5.5, top, 5.5, body, 'b' + 'enws'[i], { ...shelf(top).coat, cell: 2.8 });
    m.box(sx, foot, sz, on ? 5.4 : 0.5, top - foot + 3, on ? 0.5 : 5.4, { ...body, tint: silk((foot + top) / 2) }, 'wsen'[i]);
    // Its folds, all round but where one climbs, and rolled over at the top.
    const R = 2.75,
      yaw = i * (Math.PI / 2),
      pleat = (s: number) => 0.13 + 0.12 * Math.sin(s * 3.4 + i),
      at = (s: number, y: number): P => {
        // Along three sides, from the back of the chimney round to the front of it.
        const e = Math.max(0, Math.min(3, (s + 0) / (2 * R))),
          n = Math.min(2, Math.floor(e)),
          t = (e - n) * 2 - 1,
          out = R + pleat(s) * (1 - Math.abs(t) ** 6) * smooth(0, 0.4, Math.min(s, 6 * R - s)),
          [a, b] = n === 0 ? [-t * R, -out] : n === 1 ? [-out, t * R] : [t * R, out];
        return [px + Math.cos(yaw) * a + Math.sin(yaw) * b, y, pz - Math.sin(yaw) * a + Math.cos(yaw) * b];
      },
      low = Math.max(0, foot - 22);
    skin(m, at, steps(0, 6 * R, R / 4), [...steps(low, top - 0.5, 5.5), top - 0.02], { tex: WOOL, solid: false }, { feel: 0.05, uv: (s, y) => [s / 4, y / 4], tint: (s, y) => shade(silk(y), 0.72 + 0.5 * (0.5 + 0.5 * Math.sin(s * 3.4 + i))), glow: (_s, y) => through(y) * 0.9 });
    // The ladders in it: one on either side of whoever is in between, and one to be seen from everywhere.
    const face = (x: number, z: number, y: number, build: () => void) => m.at(x, 0, z, y, build),
      side = (w: number, off: number, y0: number, y1: number) => {
        for (const [a, b] of y0 < foot ? [[y0, foot], [foot, y1]] : [[y0, y1]]) m.quad([off - w / 2, a, 0], [off + w / 2, a, 0], [off + w / 2, b, 0], [off - w / 2, b, 0], { tex: WOOL, tint: silk(b), glow: 0.5 * through(b), solid: 'cloth', uv: 4, cell: a < foot ? 9 : 1.8 });
      };
    face(ax, az, yaw + Math.PI / 2, () => (side(5.5, -0.3, 0, top), m.at(0, 0, 0.015, 0, () => ladder(m, foot + 0.2, top - 0.3, 2.6, 1.1))));
    face(bx, bz, yaw - Math.PI / 2, () => (side(5.4, 0, foot, top + 3), m.at(0, 0, 0.015, 0, () => ladder(m, foot + 0.2, top + 2.4, 2.6, 1.1))));
    const [qx, qz] = turn(i, 6.2 - R - 0.3, 6.1),
      [vx, vz] = turn(i, 6.4, 6.1 + R + 0.3);
    face(qx, qz, yaw - Math.PI / 2, () => ladder(m, foot + 1, top - 0.8, 1.5));
    face(vx, vz, yaw, () => ladder(m, foot + 0.6, top - 1.2, 1.9));
    chimney(m, [ax, foot, az], [bx, foot, bz], top - foot);
    const [mx, mz] = turn(i, 10, 5.8);
    for (const y of [foot + 3, top - 2]) m.lamp(mx, y, mz, 0x9cf4cc, 13, 3.2);
    if (i < 3) fell(m, ([[9.9, 2.4], [9.9, -9.9], [3.4, -9.9]] as const).map(([x, z]) => turn(i, x, z)).map(([x, z]): P => [x, top, z]), 2.9, shelf(top));
    const [lx, lz] = turn(i, 4.6, 4.4);
    k.lanternPost(m, r, lx, top, lz, { kind: 'post', h: 2.6, reach: 17, power: 2.4 });
    r.mark('ledge', px, top, pz);
  });

  /* Down the middle, on threads as long as the shaft: whoever went up it before and stopped for a rest. */
  for (const [i, [x, y, z, s]] of ([[0.8, 26, 1, 2.2], [-1.6, 40, -0.8, 1.6], [1.4, 57, -1, 2.4], [-1, 72, 0.6, 1.8]] as const).entries()) {
    k.cocoon(m, i % 2 ? null : r, x, 85, z, awake(r) ? s * 0.6 : s, { thread: 85 - y - s, lit: i % 2 === 0 });
    if (awake(r)) wings(m, x, y + s * 0.5, z, s * 0.7, { yaw: i * 1.7, open: 0.6 });
  }
  // Each ledge has a mushroom at its far end: that is where to go next, and the dark hasn't got that far.
  TOPS.slice(0, 3).forEach((top, i) => {
    const [x, z] = turn(i, 10.9, -10.9);
    k.mushroom(m, r, x, top, z, 1, { solid: false });
    const [gx, gz] = turn(i, 9.9, -4);
    m.lamp(gx, top + 4, gz, 0xc0d4f4, 13, 1.2);
  });

  /* The last goes along to the moon; one up from there is the hall's back door. */
  fell(m, [[-2.8, 78, 9.9], [9.9, 78, 9.9], [9.9, 78, 1.6]], 2.9, shelf(78));
  fell(m, [[-4.6, 82, 10], [1.4, 82, 10]], 2.9, { thick: 0.5, ...shelf(82) });
  cap(m, r, -4.6, 79.8, 6.6, 2, 78);
  k.lanternPost(m, r, -3.4, 16, 10.6, { kind: 'post', h: 2.8 });
  k.lanternPost(m, r, 10.6, 78, 7, { kind: 'post', h: 2.6 });
  k.lanternPost(m, r, 1.2, 82, 10.6, { kind: 'post', h: 2.6 });
  // Its top: gathered on a cord, and the day comes in by what the moths have had of the lace.
  const rent: Hole[] = [{ u: 0, v: 0, r: 2.6 }, { u: 6, v: -5, r: 1.5 }, { u: -6.4, v: -4, r: 1.2 }, { u: -4, v: 6, r: 1 }, { u: 7, v: 5, r: 1 }];
  r.ceiling({ tex: 'plain', tint: 0xf4f6f4, glow: 1.2, solid: false, cell: 99 }, { y: 87.8 });
  eaten(m, steps(-11.7, 11.7, 1.8), steps(-11.7, 11.7, 1.8), (x, z) => [x, 86.4 - 0.5 * Math.abs(Math.sin(Math.atan2(z, x) * 6)) + 0.1 * Math.hypot(x, z) * 0.4, z], (x, z) => outside(rent, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: () => 0xe0e8f0, glow: () => 0.7 });
  m.lamp(0, 130, 0, 0xeef6ff, 190, 3.4);
  for (let y = 10; y < 88; y += 16) m.lamp(0, y, 0, blend(0x9cb4f0, 0xf0f0f0, y / 88), 20, mix(1.7, 2, y / 88));
  r.mark('light', 0, 3, 0);
  for (const y of [36, 58, 76]) r.mark('moth', 0, y, 0);
};
