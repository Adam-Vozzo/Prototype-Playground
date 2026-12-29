/**
 * The Gully: down the inside of a buttoned duffel coat at night. Its two fronts lean together overhead, held by toggles as long as boats, and what day
 * there is comes down through the slit between them. Down there somebody's scarf has been laid, striped, from the door to the bottom of it, over
 * the cloth that stands across the end and out at the other side. That is the way. There are lights, too: they know a different one.
 */
import type { Shape } from '../../types';
import { blend, curtain, doorstep, drapes, laid, once, plate, rolled, skin, steps, stitching, WOOL } from './coats';
import { across, along, CREAM, fringe, knitted, LOUD } from './knit';
import { awake, c, chimney, deco, draped, k, land, mix, outdoors, post, shade, smooth, spline, swell, track, tube, type Coat, type Ground, type Mason, type P, type Track, wings } from './wood';

const LODEN = 0x3f6a58,
  MOSS = 0x7ea68c,
  DARK = 0x1c3a34,
  LINING = 0x6c5880,
  WARM = 0xffb468;

/**
 * The groove under the lip, lined. Striped cotton, dark, that has slipped and bunched; its edges bound, one seam across it, the maker's label, and
 * down in the corners the lint and the things that nobody has missed.
 */
function pocket(m: Mason, cut: Track, broad: (z: number) => number, ground: Ground, main: Track) {
  const pts = cut.pts.filter((p) => p[2] < -2.6 && p[2] > -17.8),
    // Beyond the hem, where one looks down on it, nothing of it stands over the edge of the coat.
    past = (z: number) => smooth(-12.6, -13.6, z),
    // `u` along it by points, `v` metres to the right of its middle, going down.
    on = (u: number, v: number, up = 0.07): P => {
      const i = Math.max(0, Math.min(pts.length - 1.001, u)),
        [n, t] = [Math.floor(i), i % 1],
        [a, b] = [pts[n], pts[n + 1]],
        [e, f] = [pts[Math.max(0, n - 1)], pts[Math.min(pts.length - 1, n + 2)]],
        l = Math.hypot(f[0] - e[0], f[2] - e[2]) || 1,
        [px, pz] = [mix(a[0], b[0], t), mix(a[2], b[2], t)],
        // Up the sides it hangs in gathers.
        wall = smooth(1.9, 2.6, Math.abs(v)) * smooth(4, 3.3, Math.abs(v)),
        w = v - Math.sign(v) * wall * 0.16 * (1 + Math.sin(i * 3.1 + Math.sin(i * 1.3) * 1.4)),
        at = (d: number): [number, number] => [px - ((f[2] - e[2]) / l) * d, pz + ((f[0] - e[0]) / l) * d],
        [x, z] = at(w),
        [X, Z] = at(v);
      // Its edges are turned under, and beside the scarf it goes in under the cloth.
      return [x, ground(X, Z) + up - 0.4 * smooth(3.4, 3.9, Math.abs(v)) - 0.5 * past(Z) * smooth(2.9, 3.3, Math.abs(v)) - 0.7 * past(Z) * smooth(2.9, 2.1, main.at(X, Z).off), z];
    },
    last = pts.length - 1,
    vs = [-3.9, -3.5, -3.1, -2.75, -2.4, -2.1, -1.7, -0.9, 0, 0.9, 1.7, 2.1, 2.4, 2.75, 3.1, 3.5, 3.9],
    half = (u: number) => broad(on(u, 0)[2]) - 2;
  skin(m, (u, v) => on(u, v + Math.sign(v) * half(u) * Math.min(1, Math.abs(v) / 2)), steps(0, last, 0.5), vs, { tex: 'chalkstripe', solid: 'cloth', cell: 99 }, {
    sampled: true,
    flip: true,
    uv: (u, v) => [u / 3.4, v / 3],
    // Worn pale where the lights go, and black in the corners.
    tint: (u, v) => shade(LINING, (0.78 + 0.34 * smooth(1.6, 0.4, Math.abs(v)) - 0.3 * smooth(0.5, 0, Math.abs(Math.abs(v) - 2.1))) * (0.92 + 0.1 * Math.sin(u * 3.1 + Math.sin(u * 1.3) * 1.4))),
    glow: (_u, v) => 0.05 + 0.04 * smooth(1.6, 0.4, Math.abs(v)),
  });
  const bias = deco({ tex: WOOL, tint: 0x4c6c60, uv: 1.4, glow: 0.05 }),
    thread = deco({ tex: 'twist', tint: 0xb8a888, uv: 1, glow: 0.08 });
  for (const q of [-1, 1]) tube(m, steps(0, last, 1).map((u) => on(u, q * 3.45, 0.06)), () => 0.1, bias, { n: 5, caps: false });
  tube(m, steps(-3.85, 3.85, 0.35).map((v) => on(last, v, 0.02)), () => 0.08, bias, { n: 4, caps: false });
  tube(m, steps(-3.85, 3.85, 0.35).map((v) => on(0, v, 0.02)), () => 0.08, bias, { n: 4, caps: false });
  // The seam, and its stitches to either side.
  const S = last * 0.62;
  tube(m, steps(-3, 3, 0.3).map((v) => on(S, v, 0.08)), () => 0.07, deco({ tex: 'chalkstripe', tint: shade(LINING, 0.8), uv: 1 }), { n: 5 });
  for (const e of [-0.32, 0.32]) for (let v = -3; v < 2.8; v += 0.62) tube(m, [0, 0.18, 0.36].map((t, i) => on(S + e, v + t, i === 1 ? 0.12 : 0.07)), () => 0.035, thread, { n: 4 });

  /* The label, on the west side, where one sees it going down. How to wash what nobody will wash again. */
  {
    const far = Math.max(1, pts.findIndex((p) => p[2] < -9.4)),
      near = Math.max(0, pts.findIndex((p) => p[2] < -6.3)),
      // Sewn down flat: from corner to corner, whatever the lining does under it.
      [A, B, C, E] = [on(near, -2.34, 0), on(far, -2.34, 0), on(near, -2.98, 0), on(far, -2.98, 0)],
      l = (a: number, b: number, up = 0.24): P => { const [p, q] = [c.mixP(A, B, a), c.mixP(C, E, a)]; return [mix(p[0], q[0], b) + up, mix(p[1], q[1], b) + up * 0.3, mix(p[2], q[2], b)]; },
      ink = deco({ tex: 'twist', tint: 0x2c4a48, uv: 1 }),
      line = (list: [number, number][], r = 0.05) => tube(m, list.map(([a, b]) => l(a, b, 0.31)), () => r, ink, { n: 4 });
    skin(m, (a, b) => l(a, b, 0.24 + 0.05 * Math.sin(a * 7)), steps(0, 1, 0.125), [0, 0.5, 1], { tex: WOOL, solid: false, cell: 99, double: true }, { flip: true, uv: (a, b) => [a * 3, b * 1.4], tint: () => 0xe4d8b8, glow: () => 0.15 });
    // A tub with water in it, an iron, and a ring one may do anything at all to, crossed out.
    line([[0.08, 0.74], [0.12, 0.28], [0.3, 0.28], [0.34, 0.74]]);
    line([[0.1, 0.6], [0.15, 0.68], [0.21, 0.58], [0.27, 0.68], [0.32, 0.6]]);
    line([[0.41, 0.3], [0.61, 0.3], [0.61, 0.5], [0.46, 0.5], [0.41, 0.3]]);
    line([[0.46, 0.5], [0.48, 0.7], [0.62, 0.7]]);
    line(Array.from({ length: 13 }, (_, i): [number, number] => [0.8 + 0.09 * Math.cos((i / 6) * Math.PI), 0.5 + 0.24 * Math.sin((i / 6) * Math.PI)]));
    for (const s of [-1, 1]) line([[0.71, 0.5 - s * 0.26], [0.89, 0.5 + s * 0.26]]);
    for (const a of [0.015, 0.985]) for (const b of [0.06, 0.3, 0.54, 0.78]) tube(m, [l(a, b, 0.28), l(a, b + 0.13, 0.28)], () => 0.04, thread, { n: 4 });
  }

  /* What was in it. */
  const fluff = (u: number, v: number, s: number, tint: number) => {
    const [x, y, z] = on(u, v, 0);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.4 + u, w = s * (0.62 + 0.2 * Math.sin(i * 5 + u));
      m.lathe(x + Math.sin(a) * s * 0.55 * Math.min(1, i), y - 0.05 - i * 0.03, z + Math.cos(a) * s * 0.55 * Math.min(1, i), [[0, w * 0.8], [w * 0.5, w], [w * 1.05, w * 0.6], [w * 1.25, w * 0.1]], 7, deco({ tex: WOOL, tint: shade(tint, 0.9 + 0.1 * i), uv: 0.7 }));
      tube(m, spline([[x, y + w * 0.6, z], [x + Math.sin(a + 1) * s * 1.3, y + w * 1.6, z + Math.cos(a + 1) * s * 1.3], [x + Math.sin(a + 1.7) * s * 1.9, y + 0.1, z + Math.cos(a + 1.7) * s * 1.9]], 4), () => 0.018, deco({ tex: 'twist', tint: shade(tint, 1.3), uv: 1 }), { n: 3, caps: false });
    }
  };
  for (const [u, v, s, t] of [[last * 0.3, 1.85, 0.42, 0x8a86a0], [last * 0.55, -1.9, 0.55, 0x74809a], [last * 0.6, -1.5, 0.3, 0x9a8494], [last * 0.83, 1.9, 0.6, 0x8a86a0], [last * 0.88, 1.45, 0.34, 0x74809a]]) fluff(u, v, s, t);
  // A penny on its edge against the side, a sweet, and half of a ticket.
  { const p = on(last * 0.71, 1.95, 0.72); plate(m, p, [-0.86, 0.42, 0.28], 0.78, { tint: 0xa8764c, holes: false, thick: 0.1, tex: 'iron' }); }
  {
    const [x, y, z] = on(last * 0.93, -1.7, 0.21),
      paper = deco({ tex: 'silk', tint: 0xc89a54, uv: 0.8, double: true, glow: 0.06 });
    tube(m, [-1, -0.62, -0.42, -0.2, 0, 0.2, 0.42, 0.62, 1].map((t): P => [x + t * 0.5, y + 0.04 * Math.sin(t * 9), z + t * 0.62]), (t) => [0.21, 0.13, 0.05, 0.16, 0.21, 0.16, 0.05, 0.13, 0.21][Math.round(t * 8)], paper, { n: 8, caps: false });
  }
  {
    const p = (a: number, b: number) => { const q = on(last * 0.5 + a * 1.6 + b * 0.3, 0.75 + b * 0.7 - a * 0.25, 0.1); return [q[0], q[1] + 0.05 * Math.sin(a * 6), q[2]] as P; };
    skin(m, p, [0, 0.3, 0.6, 0.85, 1], [0, 0.5, 1], { tex: 'plain', solid: false, cell: 99, double: true }, { flip: true, tint: (a) => (a > 0.84 && a < 0.86 ? 0x6a5a50 : 0xb09c84), glow: () => 0.05 });
  }
}

export const gully: Shape = (m, r) => {
  outdoors(r);
  const main = track([[0.3, 20, 32.4], [0.3, 20, 26.6], [6.6, 18, 19], [2.4, 16, 10], [-4.6, 14.4, 2], [2.6, 11.4, -5], [7.8, 9.9, -7], [8.6, 8, -11.4], [1, 4.6, -16.4], [-7.6, 1.8, -20.4], [-7, 0.2, -26.4], [0.6, 0, -26]], 3),
    // The lip of a pocket turned inside out: from the second bend over to the other door, and the groove worn down under it.
    lip = track([[-4.6, 14.4, 2], [-3.5, 14.1, -1.6], [-2.9, 14, -5], [-2.9, 14, -8.8], [-4.8, 14, -11.8], [-8.8, 14, -12.2], [-12, 14, -9.6], [-16.4, 14, -7.7]], 3.6),
    cut = track([[-4.6, 14.4, 2], [-5.5, 13.5, 0.2], [-7, 11.2, -5.4], [-7.6, 8.1, -11.6], [-8.8, 4.6, -17], [-9, 2, -20.4]], 4),
    pass = track([[6.6, 18, 19], [11.4, 14.6, 10], [12, 10.4, 0], [8.6, 8, -11.4]], 2),
    // The way out east, behind the standing fold.
    out = track([[7.2, 0, -26.4], [12.4, 0, -25], [16.4, 0, -21.7]], 2.6),
    s = swell(r),
    // Half of the groove: it opens as it goes in under.
    broad = (z: number) => mix(1.2, 2, smooth(0, -5, z)),
    bare = draped([main, pass, out], (x, z) => s(x, z, 8) * 0.8, 2.6),
    ground = once((x, z) => {
      // The cloth is drawn up to the lip on both sides of the groove, and between them there is none.
      const [on, l, q] = [bare(x, z), lip.at(x, z), cut.at(x, z)],
        off = main.at(x, z).off,
        // Under the hem it lies a little lower, and towards the door less and less: there the hem runs out into it.
        lies = l.y - mix(-0.07, 0.3, smooth(-14.6, -10.4, x)),
        // (Further down the scarf has room, and the bank keeps off its edge; but not in the groove, which needs its floor.)
        room = 1.1 * smooth(-12.8, -14.4, z) * smooth(1.7, 2.7, q.off),
        up = mix(on, mix(Math.max(on, lies), lies, smooth(3.4, 2, l.off)), smooth(7.5, 1.9, l.off) * smooth(1.2 + room, 3 + room, off));
      return mix(up, Math.min(up, q.y), smooth(broad(z) + 1.3, broad(z), q.off) * smooth(1.2, 2.6, off));
    }),
    lies = laid(r, ground, { step: 1.2 }),
    // What one stands on up there.
    aloft = (x: number, z: number) => { const q = lip.at(x, z); return q.off < 1.8 ? Math.max(q.y, lies(x, z)) : lies(x, z); };
  land(m, r, ground, {
    step: 1.2,
    uv: 3,
    dry: true,
    // Not where the lining is.
    coat: (x, z) => (z < -5.5 && z > -15.4 && cut.at(x, z).off < 2.6 ? null : { tex: WOOL, solid: 'cloth', foot: 0 }),
    soft: (x, z, _y, lean) => {
      const on = Math.max(smooth(3.6, 1, main.at(x, z).off), 0.7 * smooth(3, 1, out.at(x, z).off), smooth(4.4, 1.6, lip.at(x, z).off), 0.35 * smooth(2.6, 1, cut.at(x, z).off)),
        lit = smooth(9, 0, Math.abs(x));
      return { tint: blend(blend(blend(DARK, LODEN, 0.4 + 0.6 * lit), MOSS, 0.6 * on + 0.15 * lit), DARK, smooth(0.6, 1.6, lean) * 0.6), glow: 0.03 + 0.07 * on };
    },
  });

  /* The coat. Its sides, and its fronts that lean in over one until they nearly meet. */
  const back: Coat = { tex: 'plain', tint: 0x0c1c1a, solid: 'cloth', cell: 14 },
    high = (x: number) => 21.6 + 4.6 * (1 - (Math.abs(x) / 15.6) ** 2.2);
  for (const e of ['e', 'w', 'n', 's'] as const)
    drapes(m, r, e, {
      own: ['mo-10'],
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
    // One fastening hangs almost to hat height. From the door you can
    // see daylight between the two halves of its loop.
    const dropped = z === 12.4, y = dropped ? 21.42 : high(1) - 0.5;
    if (dropped) {
      const wrap = deco({ tex: 'twist', tint: 0xffcb81, glow: 0.35, uv: 1.2 });
      for (const s of [-1, 1]) {
        tube(m, spline([[s * 6.4, high(6.4) - 0.18, z], [s * 5.7, 23.37, z + 0.38], [s * 3.4, 21.42, z + 0.76], [s * 0.92, y - 0.32, z + 0.91], [0.15, y - 0.92, z + 0.75], [-s * 0.87, y - 0.24, z + 0.77]], 27), 0.178, wrap, { n: 9, smooth: true });
        tube(m, steps(0, 2 * Math.PI, 0.24).map((a): P => [0.15 + 0.46 * s + 0.86 * Math.cos(a), y - 0.1 + 0.86 * Math.sin(a), z + 0.74 * s - 0.48 * Math.cos(a)]), 0.12, wrap, { n: 7, caps: false, mitre: true });
      }
      m.lamp(0.2, 21.4, z + 3.8, 0xffce8a, 14, 2.4);
    }
    tube(m, spline([[dropped ? -1.7 : 0.2, y + 0.27, z - 2.6], [0.1, y - 0.16, z], [dropped ? 1.86 : 0.2, y + 0.06, z + 2.6]], 16), (t) => (dropped ? 0.86 : 0.62) * Math.sin(0.35 + t * 2.44) ** 0.6, horn, { n: 9 });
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
      skin(m, at, steps(from, to, 0.38), [0, 0.08, 0.12, 0.16, 0.21, 0.25, 0.55, 0.85, 1], { tex: WOOL, solid: false, cell: 99 }, {
        flip, feel: 0.02, uv: (u, v) => [u / 3, v * 3],
        tint: (u, v) => shade(v === 0.12 || v === 0.21 ? 0xc5ce89 : blend(0x5d9877, MOSS, v), 0.89 + 0.43 * Math.sin(u * 2.1 + Math.sin(u))),
        glow: (u, v) => 0.19 + 0.13 * v + 0.12 * Math.sin(u * 2.1 + Math.sin(u)),
      }),
    pleat = (u: number, v: number) => 0.06 + 0.26 * (0.5 + 0.5 * Math.sin(u * 2.1 + Math.sin(u))) * (1.2 - v);
  m.box(5.4, 0, -25.6, 0.9, 9.4, 12.4, wool(LODEN), 'b', wool(MOSS));
  m.box(11.04, 0, -19.4, 10.3, 9.36, 0.9, wool(LODEN), 'b', wool(MOSS));
  face((u, v) => [u, v * 9.3, -18.95 + pleat(u, v)], 5, 16);
  face((u, v) => [u, v * 9.3, -19.85 - pleat(u, v)], 5.8, 16, true);
  face((u, v) => [4.95 - pleat(u, v), v * 9.3, u], -27, -19, false);
  face((u, v) => [5.85 + pleat(u, v), v * 9.3, u], -27, -19.8, true);
  for (const line of [[[5.4, 9.2, -31.6], [5.4, 9.2, -25], [5.4, 9.2, -19.4]], [[5.9, 9.13, -19.4], [11, 9.13, -19.4], [16, 9.13, -19.4]]] as P[][]) tube(m, line, () => 0.5, { ...wool(MOSS), solid: false }, { n: 8, caps: false });
  // The lining turns over with the roll, then down the outside corner.
  for (const x of [5.38, 5.76, 14.84]) {
    const points = steps(0, 1, 0.08).map((v): P => [x, v * 9.3, -18.913 + pleat(x, v)]);
    points.push([x, 9.58, -19.1], [x, 9.65, -19.47], [x, 9.31, -19.87]);
    tube(m, points, x === 5.38 ? 0.123 : 0.065, deco({ tex: 'twist', tint: 0xb4d596, glow: 0.42 }), { n: 6 });
  }
  // Gather the cloth into the binding, in little scallops.
  for (let i = 0; i < 6; i++) {
    tube(m, steps(0, 1, 0.1).map((t): P => {
      const x = 5.55 + 1.56 * (i + t), v = 0.96 - 0.12 * Math.sin(Math.PI * t);
      return [x, v * 9.3, -18.86 + pleat(x, v)];
    }), 0.068, deco({ tex: 'twist', tint: 0xa8cb95, glow: 0.48 }), { n: 6 });
  }
  m.lamp(8.1, 6.8, -16.2, 0x9addb3, 14, 3.5);
  m.lamp(11.8, 3.3, -17.1, 0xb4e89c, 9, 2.9);
  // Folds beside it, near enough to go up between, on both sides of it.
  for (const x of [2.35, 8.95]) {
    m.box(x, 0, -29.8, 1, 8.2, 3.4, wool(LODEN), 'b', wool(MOSS));
    tube(m, [[x, 8, -28.2], [x, 8, -31.5]], () => 0.55, { ...wool(MOSS), solid: false }, { n: 8, caps: false });
    tube(m, [[x, 0, -28.2], [x, 7.9, -28.2]], () => 0.5, { ...wool(LODEN), solid: false }, { n: 8, caps: false });
  }
  // Yarn that has worked loose from the scarf lies along the top of it, and its ends stand up in the air that comes over.
  tube(m, spline([[4.9, 9.72, -24.5], [5.05, 9.76, -23.8], [4.88, 9.72, -22.9], [5.1, 9.76, -22], [4.95, 9.7, -21.2], [5.3, 9.74, -20.4]], 20), () => 0.055, deco({ tex: WOOL, tint: LOUD, uv: 1, glow: 0.3 }), { n: 5 });
  for (const [y, z] of [[9.7, -26.7], [9.72, -26.2], [9.74, -25.3], [9.72, -24.7], [9.74, -24.1], [9.74, -23.5], [9.72, -23], [9.74, -22.5], [9.74, -22], [9.72, -21.5], [9.72, -20.9]]) r.mark('end', 4.95, y, z);
  chimney(m, [2.85, 0, -29.2], [4.95, 0, -29.2], 8);
  chimney(m, [5.85, 0, -29.2], [8.45, 0, -29.2], 8);
  for (const [x, z] of [[3.6, -22.6], [8, -24]]) {
    m.zone('updraft', x, 0, z, 2, 13, 2, { force: 30 });
    r.mark('breath', x, 0.1, z);
  }

  /* The lip: a hem as thick as somebody is tall, rolled along both edges. It lies on the cloth but for the four metres over the groove. */
  {
    const long = lip.pts.filter((p) => p[0] > -15),
      at = (u: number, v: number): P => {
        const i = Math.max(0, Math.min(long.length - 1.001, u)),
          [n, t] = [Math.floor(i), i % 1],
          p = [0, 1, 2].map((k) => mix(long[n][k], long[n + 1][k], t)),
          [a, b] = [long[Math.max(0, n - 1)], long[Math.min(long.length - 1, n + 2)]],
          l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
          // Round it: flat on top, a roll at each edge, hollow beneath.
          A = v * Math.PI * 2,
          // Between the scarf and the mouth of the groove there is less room.
          room = p[2] > -6 ? (Math.cos(A) < 0 ? cut.at(p[0], p[2]).off - broad(p[2]) + 0.1 : main.at(p[0], p[2]).off - 1.5) : 9,
          half = Math.max(0.1, Math.min(1.8, room)),
          w = half * Math.sign(Math.cos(A)) * Math.abs(Math.cos(A)) ** 0.45,
          h = 0.42 * Math.sign(Math.sin(A)) * Math.abs(Math.sin(A)) ** 0.6,
          // Both its ends go in under the cloth.
          dip = Math.max(0.6 * smooth(1.8, 0.5, Math.min(cut.at(p[0], p[2]).off - broad(p[2]), main.at(p[0], p[2]).off - 1.5) + (p[2] < -6 ? 9 : 0.6)), 0.2 * smooth(long.length - 3, long.length - 1, i));
        return [p[0] - ((b[2] - a[2]) / l) * w, p[1] - 0.42 + h - dip, p[2] + ((b[0] - a[0]) / l) * w];
      };
    skin(m, at, long.map((_, i) => i), steps(0, 1, 1 / 14), { tex: WOOL, solid: 'cloth', cell: 99 }, {
      sampled: true,
      uv: (u, v) => [u / 3, v * 3],
      tint: (_u, v) => blend(blend(LODEN, MOSS, 0.75), DARK, smooth(0.5, 0.75, v) * smooth(1, 0.75, v)),
      glow: (_u, v) => 0.1 * smooth(0.6, 0.4, v),
    });
    const hem = steps(1.4, long.length - 4.1, 0.55);
    for (const v of [0.02, 0.47]) tube(m, spline(hem.map((u) => at(u, v)), 38), 0.11, deco({ tex: WOOL, uv: 0.8, tint: 0xc39c72, glow: 0.27 }), { n: 7 });
    // Whipped over the far edge with the same thread, so that whoever stands underneath knows it again.
    for (let i = 0; i < long.length - 5; i++)
      for (const e of [0.2, 0.7])
        if (long[i][2] < -10.6 && long[i][0] > -12) tube(m, [0.15, 0.06, -0.03, -0.12, -0.2, -0.27].map((v, n): P => {
          const [p, q] = [at(i + e + n * 0.05, v), at(i + e + n * 0.05, v + 0.5)],
            l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
          return [0, 1, 2].map((k) => p[k] + ((p[k] - q[k]) / l) * 0.05) as P;
        }), (t) => 0.085 - 0.04 * Math.abs(t * 2 - 1) ** 4, deco({ tex: WOOL, tint: LOUD, uv: 1, glow: 0.3 }), { n: 6 });
  }
  /* Its two fronts, drawn in from both sides to the sill, so that one comes in between them and the place opens as one goes down. */
  const fronts = { tint: (v: number, f: number) => shade(blend(blend(DARK, LODEN, 0.3 + v), MOSS, smooth(0.3, 1, v) * 0.7), 0.74 + 0.4 * f), glow: (v: number) => 0.03 + 0.12 * v };
  for (const [pts, q] of [[[[-15.7, 16.4], [-13, 19], [-9.4, 22.6], [-5.8, 26], [-3.4, 29], [-2.3, 30.8], [-2.06, 32.1]], 1], [[[15.7, 17.6], [10, 21], [7.6, 24.4], [5, 27.6], [3.5, 29.6], [2.86, 30.9], [2.66, 32.1]], -1]] as [[number, number][], number][]) {
    const at = curtain(m, pts, { foot: (x, z) => ground(x, z) - 0.8, top: (x) => high(x) + 0.3, flip: q > 0, deep: 0.55, uv: 3, draw: (u, v) => [q * 2.5 * smooth(0.35, 0.95, v) * smooth(0.6, 1, u), 0], ...fronts });
    rolled(m, at, 0.965, lies, { into: -1, side: -q, thick: 0.34, tint: (v) => fronts.tint(v, 0.75), glow: fronts.glow });
  }
  doorstep(m, 0.3, 20, 2.5, 31.1, 32, lies, { tex: WOOL }, { uv: 3, tint: () => blend(LODEN, MOSS, 0.6) });
  /* The pocket itself. It has been turned out: this is its lining, and what was in the corners of it. */
  pocket(m, cut, broad, ground, main);
  /* Two cheeks of the coat's side: one holds the landing up, the other keeps the end of the low way to itself. */
  for (const [z0, wide, deep] of [[1, 4.6, 6.9], [-15.4, 4, 3.9]]) {
    // It hangs in folds, deeper the further down.
    const fold = (u: number) => 0.5 + 0.5 * Math.sin(u * wide * 2.3 + Math.sin(u * 5 + z0) * 1.2),
      cheek = (u: number, v: number): P => {
      const z = z0 + u * wide,
        body = Math.max(0, Math.cos((u * Math.PI) / 2)) ** 1.3,
        x = -15.7 + (deep - 0.5) * body + (0.65 - 0.35 * v) * fold(u) * smooth(0, 0.3, body),
        foot = Math.max(-0.2, ground(x, z) - 1.4);
      return [x, mix(foot, high(x) + 0.2, v), z];
    };
    skin(m, cheek, steps(-1, 1, 0.06), [0, 0.12, 0.3, 0.55, 0.8, 1], { tex: WOOL, solid: 'cloth', cell: 99 }, {
      feel: 0.01,
      flip: true,
      uv: (u, v) => [u * 3, v * 6],
      tint: (u, v) => shade(blend(blend(DARK, LODEN, smooth(0, 0.5, v)), MOSS, smooth(0.4, 1, v) * 0.8), 0.74 + 0.4 * fold(u)),
      glow: (_u, v) => 0.03 + 0.14 * smooth(0.3, 1, v),
    });
    // Sewn down twice where two widths of the coat meet.
    for (const e of [-0.02, 0.05])
      for (let i = 0; i < 15; i++) tube(m, [0, 1].map((t): P => { const p = cheek(-0.3 + e, 0.06 + (i + t * 0.55) * 0.06); return [p[0] + 0.05, p[1], p[2] - 0.03]; }), () => 0.045, deco({ tex: 'twist', tint: 0x9cbca0, uv: 1, glow: 0.08 }), { n: 4 });
  }

  /* The scarf. */
  const over = (x: number, y: number): P[] => across.map((w) => {
      const fall = Math.sin(Math.PI * y / 9.82), lean = 0.34 * Math.sin(y * 0.6 + 2.7) * fall;
      return [x + Math.sign(x - 5.4) * (0.09 * Math.sin(w * 4 + y * 0.36) + 0.22 * fall), y + 0.18 * w * w * smooth(7, 9.8, y) + 0.14 * Math.sin(w * 2.3) * fall, -25.6 + lean + w * (1 + 0.11 * Math.sin(1.2 * y))];
    }),
    rows = [
      ...along([[0.3, 20, 32.15] as P, ...main.pts.filter((p) => p[2] < 31.4 && !(p[2] < -25 && p[0] > 0.4)), [3.8, 0, -25.6]], 0.45, lies),
      over(4.5, 0.14),
      ...steps(1, 9, 0.45).map((y) => over(4.58, y)),
      over(4.75, 9.6),
      over(5.1, 9.82),
      over(5.7, 9.82),
      over(6.05, 9.6),
      ...steps(1, 9, 0.45).reverse().map((y) => over(6.22, y)),
      over(6.3, 0.14),
      ...along([[7, 0, -25.6], [9, 0, -25.7], [12, 0, -25], [13.9, 0, -23.2]], 0.45, lies),
    ],
    // It comes in by the door: the end of it lies next door, in the tablecloth.
    stripe = (j: number) => (j % 6 > 3 ? CREAM : LOUD);
  knitted(m, rows, stripe, 0.4);
  fringe(m, rows, -1, lies, 1.5);
  const selvedge = deco({ tex: 'twist', tint: 0xffb798, glow: 0.27, uv: 0.5 });
  for (const i of [0, across.length - 1]) {
    const edge = rows.map((row) => row[i]).filter(([x, y, z]) => x > 3 && x < 8 && y < 11 && z < -23);
    tube(m, edge, (t) => 0.062 + 0.036 * Math.sin(t * Math.PI), selvedge, { n: 7 });
  }
  // From the foot of either chimney the next handhold is picked out in
  // cream thread. Only the ends go into the wall.
  for (const [x, side] of [[2.85, 1], [4.95, -1], [5.85, 1], [8.45, -1]]) {
    for (const s of [-1, 1]) {
      tube(m, steps(0.2, 8.1, 0.4).map((y): P => [x + 0.042 * side, y, -29.3 + s * (0.95 + 0.06 * Math.cos(3 * y))]), 0.063, selvedge, { n: 5 });
    }
  }
  m.lamp(4.1, 4.8, -29.3, 0xb7f4d2, 11, 2.6);
  m.lamp(7.2, 6.2, -29.3, 0xb7f4d2, 11, 2.2);
  // A thread of it has been pulled out as far as the other door.
  stitching(m, aloft, lip.pts.filter((p) => p[2] < 0.4 && p[0] > -14.4), { side: 0, tint: LOUD, wide: 0.3, every: 2, glow: 0.3, hole: 0x0c1c1a, cloth: blend(LODEN, MOSS, 0.6) });

  // The very end of the lining comes up over the rim, with something
  // round still in it. It rests against the outside of the lip.
  const lining = (u: number, v: number): P => {
    const full = Math.sqrt(Math.max(0, 1 - u ** 2)), belly = full * Math.sin(Math.PI * v);
    return [-10.54 + u * (1.32 - 0.2 * v), 13.32 + v * (2.14 - 0.32 * u * u), -12.47 + 0.46 * belly + 0.17 * v];
  };
  const us = steps(-1, 1, 0.1);
  skin(m, lining, us, steps(0, 1, 0.1), { tex: 'stockinet', double: true, solid: 'cloth' }, { sampled: true, tint: () => LINING, glow: () => 0.32 });
  for (const s of [-1, 1]) {
    const welt = steps(0, 1, 0.08).map((v) => lining(s, v));
    tube(m, welt, 0.09, selvedge, { n: 6 });
  }
  tube(m, us.map((u) => lining(u, 1)), 0.094, selvedge, { n: 7 });
  // Turn the little bag under itself and sew the back down onto the coat.
  const backFold = (u: number, t: number): P => {
    const [x, y, z] = lining(u, 1);
    return [x, mix(y, 13.25, t), z - Math.sqrt(t) * 0.82 * (1 - u * u) - t * 0.12];
  };
  skin(m, backFold, us, [0, 0.04, 0.2, 0.5, 1], { tex: 'stockinet', solid: 'cloth', double: true }, { sampled: true, tint: () => LINING, glow: () => 0.16 });
  m.lamp(-10.46, 14.8, -11.53, 0xffc077, 6, 1.24);
  m.lamp(-6.6, 11, -9.4, 0xbaa2ed, 12, 2.35);
  /* A real lamp at every door. */
  post(m, r, 3.2, 20, 24, { h: 3 });
  {
    const at = post(m, r, -8.8, 14, -13.5, { h: 3, yaw: Math.PI });
    r.halo(at[0], at[1], at[2], WARM, 3, 0.75, 0.12);
    // Somebody has let another down over the edge, for whoever is underneath and turns round.
    tube(m, spline([[-8.8, 14.5, -13.44], [-8.6, 14.12, -13.6], [-8.4, 14.06, -13.95], [-8.3, 13.6, -14.2], [-8.3, 12.6, -14.2]], 12), () => 0.024, deco({ tex: 'twist', tint: 0xc8a878, uv: 1, glow: 0.1 }), { n: 5 });
    k.lanternPost(m, r, -8.3, 12.7, -14.2, { kind: 'hang', drop: 0.7, reach: 10, power: 2 });
    r.halo(-8.3, 12, -14.2, WARM, 5.2, 1, 0.12);
  }
  post(m, r, 13.4, ground(13.4, -24.4), -24.4, { h: 2.6 });
  for (const [x, z] of [[-6, 6], [13.4, -11.6], [-1.9, -15.4], [-13.4, -27.8]]) k.mushroom(m, r, x, ground(x, z), z, 1.8, { tint: 0xa8b494 });
  // The day, down through the slit, brighter the further down one looks back from.
  for (const z of [20, 0, -20]) m.lamp(0, 25.4, z, 0xd0f0dc, 32, 1.7);
  m.lamp(-5, 7, -22, 0x90d8c8, 16, 0.9);
  // Where the slit is widest it comes down on the standing cloth, and on the air in front of it.
  m.lamp(2.6, 13.4, -22.8, 0xdcf4dc, 15, 2.2);
  m.lamp(10.6, 6.4, -24.4, 0xa8e0c8, 13, 1.5);
  // (From under the floor up: where it began in the air, one saw its underside as a line across the room.)
  r.mist(0, -1, -14, 30, 17, 34, 0x6ca898, 0.011);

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
  if (awake(r)) {
    // It has been put down on a button, among them.
    const [x, z] = [-10.2, -19.4];
    k.button(m, x, ground(x, z) + 0.12, z, 0.8, { tilt: 0.12, tint: 0xb8b0a4, yaw: 0.6 });
    r.mark('rest', x, ground(x, z) + 0.55, z);
    for (const [a, b, s, yaw] of [[-11.6, -21.6, 0.5, 1], [-12.6, -23.2, 0.42, 3.4], [-9.4, -21.4, 0.36, 5]]) wings(m, a, ground(a, b) + 0.38, b, s, { yaw, open: 0.6 });
  }
  r.mark('mo-notion-candle', -12.2, ground(-12.2, -24.6), -24.6);
  r.mark('den', -11.6, ground(-11.6, -22), -22);
  r.mark('den', 13, ground(13, 14), 14);
  r.mark('den', -9, ground(-9, 13), 13);
  r.mark('crumb', 6, ground(6, 16), 16);
  r.mark('crumb', -6, ground(-6, -22), -22);
};
