/** Bristletail Galleries: the lowest turns, eaten. Round holes through forty layers, one behind the other, and at the end of them the first light. */
import { turns } from './turn';
import type { Shape } from '../../types';
import { bite, c as c2, chance, deco, facing, k, lump, mix, put, slab, tau, tube, type Coat, type P } from './wound';

const PI = Math.PI,
  /** Where the holes lead to: the last of them, in the east. */
  MOON = { x: 19, y: 4.4, z: 1.2 },
  moss = (tint: number): Coat => ({ tex: 'worsted', tint, solid: 'cloth', foot: 0, cell: 2.4 }),
  /** Layers, the way they lie in the wall: lichen, slate, silver, moss. */
  layer = [0x7a9992, 0x63828c, 0xa8b6aa, 0x78988a, 0x899ea6];

/**
 * 60 x 28 x 28. A shelf along the north side at y 16 and terraces down round the east end; a ledge to the press at y 14 with nothing between. In from the
 * lake at the south, y 0.
 */
export const galleries: Shape = (m, r) => {
  // Forty layers were not forty of the same cloth.
  const weaves = ['rollDamask', 'rollSprig', 'worsted', 'rollTwill', 'rollSprig'] as const,
    side = (i: number): Coat => ({ tex: weaves[((i % 5) + 5) % 5], solid: 'cloth', foot: 0.25, cell: 4, tint: layer[((i % 5) + 5) % 5], glow: 0.035 }),
    top = moss(0xc0d4a4),
    silver = (glow = 0.12): Coat => deco({ tex: 'plain', tint: 0xb4c8b8, glow });
  // The room is a hole itself: its walls are the next layers out, one over the other, and what ate the rest has been along the top of each.
  const laps = [0, 4.6, 10, 15, 20.6, 28];
  for (let j = 0; j < 5; j++) r.walls({ ...side(j), foot: j ? 0 : 0.34, tint: [0x63777a, 0x526663, 0x677a7d, 0x647475, 0x475963][j] },
    { from: laps[j], to: laps[j + 1], reveal: { ...k.edge, tint: 0x9cc0ac } });
  turns(m, 29.42, 13.42, -13.42, 11.4, 25.8, [0x678587, 0xa0b4a0, 0x728f90, 0xb0bfa8, 0x6d8b94, 0x576f78, 0x889b94]);
  // Where the roll is cut, the same laps turn up at both sides of the well.
  // Keep the bottom courses behind the people in the wall and leave the seam to the press open.
  for (const s of [-1, 1]) {
    const levels = s > 0 ? [11.4, 13.1, 15, 16.2, 18.8, 21, 22.5, 25.1] : [18.5, 20.1, 22.6, 24, 26];
    const on = (z: number, y: number, o: number): P => {
      const radius = 44 - y;
      const rise = radius - Math.sqrt(radius ** 2 - (z - 2) ** 2);
      return [s * (29.41 - o), y + rise * Math.min(1, (27.8 - y) / 9), z];
    };
    for (let j = 1; j < levels.length; j++) {
      const edge: P[] = [], tint = layer[(j + 1) % 5];
      for (let i = 0; i <= 24; i++) {
        const at = (u: number, v: number, d = 0): P => on(mix(-13.39, 13.39, u / 24), mix(levels[j - 1], levels[j], v), 0.04 + (1 - v) * 0.19 + d);
        edge.push(at(i, 0));
        if (!i) continue;
        facing(m, [at(i - 1, 0), at(i, 0), at(i, 1), at(i - 1, 1)], [0, 15, 0], { ...side(j), solid: false, tint });
        facing(m, [at(i - 1, 0, -0.24), at(i, 0, -0.24), at(i, 0), at(i - 1, 0)], [0, 0, 0], deco({ tex: 'rolledge', tint: 0x495c60 }));
      }
      tube(m, edge, 0.065, deco({ tex: 'worsted', tint: 0xb7c9b8, glow: 0.11 }), { n: 5, caps: false });
    }
  }
  r.floor(moss(0x728a86));
  r.ceiling({ ...k.edge, foot: 0, tint: 0x5c6c5c, cell: 8 });

  /**
   * Some layers with a hole through them. `to(u, y, o)` puts a point: along, up, and into it. `steps`: how far in, and how wide the hole still is there; if it gets
   * wider again at the end one can go through, or else `end` closes it. A crest, if it stands by itself: that has been eaten too.
   */
  const eaten = (to: (u: number, y: number, o: number) => P, [u0, u1, y0, y1]: [number, number, number, number], h: { u: number; y: number; R: number }, steps: [o: number, R: number][], o: { end?: Coat; crest?: number; salt?: number; ends?: number[] } = {}) => {
    const salt = o.salt ?? 0,
      angles = [...Array.from({ length: 28 }, (_, i) => (i / 28) * tau), ...[[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, y]) => (Math.atan2(u - h.u, y - h.y) + tau) % tau)].sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 0.001),
      n = angles.length,
      out = (a: number): [number, number] => {
        const [s, c] = [Math.sin(a), Math.cos(a)],
          t = Math.min(s > 1e-4 ? (u1 - h.u) / s : s < -1e-4 ? (u0 - h.u) / s : 99, c > 1e-4 ? (y1 - h.y) / c : c < -1e-4 ? (y0 - h.y) / c : 99);
        return [h.u + s * t, h.y + c * t];
      },
      edge = angles.map(out),
      rim = steps.map(([, q]) =>
        angles.map((a, i): [number, number] => {
          const f = q * (1 + 0.055 * Math.sin(a * 5 + salt) + 0.035 * Math.sin(a * 11 + salt * 2)),
            most = Math.hypot(edge[i][0] - h.u, edge[i][1] - h.y) - 0.04;
          return [h.u + Math.sin(a) * Math.min(f, most), Math.max(y0, h.y + Math.cos(a) * Math.min(f, most))];
        }),
      ),
      last = steps.length - 1,
      deep = steps[last][0],
      front = to(h.u, h.y, -20),
      back = to(h.u, h.y, 20),
      ok = (f: [number, number][]) => f.some(([, y]) => y > y0 + 0.02);
    for (let i = 0; i < n; i++) {
      const e = (i + 1) % n;
      if (ok([rim[0][i], rim[0][e], edge[i], edge[e]])) facing(m, [to(...rim[0][i], 0), to(...rim[0][e], 0), to(...edge[e], 0), to(...edge[i], 0)], front, side(salt));
      for (let j = 1; j <= last; j++) {
        const [p, q, a, b] = [rim[j - 1][i], rim[j - 1][e], rim[j][i], rim[j][e]],
          [oa, ob] = [steps[j - 1][0], steps[j][0]];
        if (!ok([p, q])) continue;
        // Its edge: where it has been bitten it is pale, and shines a little.
        facing(m, [to(...p, oa), to(...q, oa), to(...q, ob), to(...p, ob)], to(h.u, h.y, (oa + ob) / 2), { tex: 'worsted', solid: 'cloth', foot: 0, cell: 3, tint: j % 2 ? 0xe5e8ce : 0xbed9d1, glow: 0.12 });
        const narrower = steps[j][1] < steps[j - 1][1];
        if (ok([p, q, a, b])) facing(m, [to(...p, ob), to(...q, ob), to(...b, ob), to(...a, ob)], narrower ? front : back, side(salt + j));
      }
      // Loose warp at a bite, with the edge curling towards the light.
      if (!o.end && h.R > 2.9 && rim[0][i][1] > h.y + 0.7 && i % 3 !== 1) {
        const [u, y] = rim[0][i], d = 0.18 + 0.32 * Math.sin(i * 12 + salt) ** 2;
        tube(m, [to(u, y, 0.09), to(u, y - 0.06, -0.08), to(u + d * 0.15, y - d, -0.13)], 0.022, silver(0.22), { n: 4 });
      }
      if (o.end) facing(m, [to(...rim[last][i], deep), to(...rim[last][e], deep), to(h.u, h.y, deep), to(h.u, h.y, deep)], front, o.end);
      else if (ok([rim[last][i], rim[last][e], edge[i], edge[e]])) facing(m, [to(...rim[last][i], deep), to(...rim[last][e], deep), to(...edge[e], deep), to(...edge[i], deep)], back, side(salt + last + 1));
    }
    for (const u of o.ends ?? []) facing(m, [to(u, y0, 0), to(u, y0, deep), to(u, y1, deep), to(u, y1, 0)], to(u + (u === u0 ? -9 : 9), h.y, deep / 2), side(salt + 2));
    if (o.crest === undefined) return;
    const c = chance(m, h.u, h.y, deep, 40 + salt),
      cuts = Math.max(3, Math.round((u1 - u0) / 1.3)),
      high = Array.from({ length: cuts + 1 }, (_, i) => o.crest! * (0.25 + 0.55 * Math.abs(Math.sin(i * 1.27 + salt)) + c() * 0.35) + (u1 - u0 > 12 ? 0.018 * (mix(u0, u1, i / cuts) - 2) ** 2 : 0));
    for (let i = 0; i < cuts; i++) {
      const [a, b] = [mix(u0, u1, i / cuts), mix(u0, u1, (i + 1) / cuts)],
        [ya, yb] = [y1 + high[i], y1 + high[i + 1]];
      facing(m, [to(a, y1, 0), to(b, y1, 0), to(b, yb, 0), to(a, ya, 0)], front, side(salt));
      facing(m, [to(a, y1, deep), to(b, y1, deep), to(b, yb, deep), to(a, ya, deep)], back, side(salt + last + 1));
      facing(m, [to(a, ya, 0), to(b, yb, 0), to(b, yb, deep), to(a, ya, deep)], to((a + b) / 2, y1 + 40, deep / 2), { ...top, tint: 0xd4e0c4 });
    }
    // Above the high bites the ribs of the roll are still whole. A turned welt
    // lies on either face, level with the bottom of the frayed edge at the centre.
    if (u1 - u0 > 12) {
      for (const [o, sign] of [[0, -1], [deep, 1]]) {
        const stitch: P[] = [];
        for (let j = 0; j <= cuts; j++) {
          const u = mix(u0, u1, j / cuts), y = y1 + 0.018 * (u - 2) ** 2;
          stitch.push(to(u, y, o + sign * 0.03));
          if (!j) continue;
          const [a, b] = [stitch[j - 1], stitch[j]];
          facing(m, [a, b, to(u, y + 0.4, o + sign * 0.03), to(mix(u0, u1, (j - 1) / cuts), a[1] + 0.4, o + sign * 0.03)], sign > 0 ? back : front, deco({ tex: 'rollTwill', tint: 0x9cae95, glow: 0.06 }));
        }
        tube(m, stitch, 0.066, deco({ tex: 'worsted', tint: 0xbbccaa, glow: 0.16 }), { n: 6, caps: false });
      }
    }
    for (const [i, u] of [[0, u0], [cuts, u1]]) if (o.ends?.includes(u)) facing(m, [to(u, y1, 0), to(u, y1, deep), to(u, y1 + high[i], deep), to(u, y1 + high[i], 0)], to(u + (u === u0 ? -9 : 9), y1, 0), side(salt + 2));
  };
  const night: Coat = { tex: 'plain', tint: 0x141c16, solid: 'cloth', foot: 0, cell: 99 };

  /** Moss over an edge from a to b, hanging; `n` which way is out. */
  const lip = (a: P, b: P, out: [number, number], most = 0.9, torn = false) => {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
      s = Math.max(2, Math.round(l / 0.8)),
      c = chance(m, ...a, 71),
      drop = Array.from({ length: s + 1 }, () => 0.15 + c() ** 2 * most),
      p = (i: number, y: number, o: number): P => [mix(a[0], b[0], i / s) + out[0] * o, a[1] + y, mix(a[2], b[2], i / s) + out[1] * o];
    for (let i = 0; i < s; i++) {
      const eye = p(i, 0, 9),
        green = torn ? silver(0.34) : deco({ ...moss(i % 3 ? 0xa8c484 : 0xc4d89c), solid: false, cell: 4 });
      facing(m, [p(i, 0.03, -0.35), p(i + 1, 0.03, -0.35), p(i + 1, 0.04, 0.05), p(i, 0.04, 0.05)], p(i, 9, 0), green);
      facing(m, [p(i, 0.04, 0.05), p(i + 1, 0.04, 0.05), p(i + 1, -0.14, 0.13), p(i, -0.14, 0.13)], eye, green);
      facing(m, [p(i, -0.14, 0.13), p(i + 1, -0.14, 0.13), p(i + 1, -drop[i + 1], 0.06), p(i, -drop[i], 0.06)], eye, { ...green, tint: torn ? 0xa8c0a8 : 0x84a06c, double: true });
    }
  };
  /** A riser from a to b, `h` high, as what it is: the ends of layers, each gnawed back further than the one under it. */
  const strata = (a: P, b: P, out: [number, number], h: number, i0: number, far = 0.46, under = false) => {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
      s = Math.max(3, Math.round(l / 0.95)),
      c = chance(m, ...a, 53),
      n = h > 3 ? 4 : 3;
    for (let j = 0; j < n; j++) {
      const o = far * (1 - j / n) + 0.03,
        ys = Array.from({ length: s + 1 }, () => h * Math.min(0.96, (j + 0.45 + c() * 0.75) / n)),
        // Round the corners, or one sees the box again.
        p = (i: number, y: number, q: number): P => [mix(a[0], b[0], (i / s) * (1 + (2 * o) / l) - o / l) + out[0] * q, a[1] + y, mix(a[2], b[2], (i / s) * (1 + (2 * o) / l) - o / l) + out[1] * q];
      for (let i = 0; i < s; i++) {
        facing(m, [p(i, 0, o), p(i + 1, 0, o), p(i + 1, ys[i + 1], o), p(i, ys[i], o)], p(i, 1, 9), { ...side(i0 + j), solid: false });
        // Bitten, so pale; where one stands under it, on its face as well.
        if (under) facing(m, [p(i, ys[i], o + 0.01), p(i + 1, ys[i + 1], o + 0.01), p(i + 1, ys[i + 1] + 0.13, o - 0.02), p(i, ys[i] + 0.13, o - 0.02)], p(i, 1, 9), silver(0.2));
        facing(m, [p(i, ys[i], o), p(i + 1, ys[i + 1], o), p(i + 1, ys[i + 1] + 0.05, o - far / n - 0.04), p(i, ys[i] + 0.05, o - far / n - 0.04)], p(i, 19, 5), silver(0.16));
      }
    }
  };
  /** Where one layer has been eaten off a wall, and in the middle of that the next. In the wall's own measure, z out of it. */
  const worn = (x: number, y: number, z: number, yaw: number, R: number, i0: number) =>
    m.at(x, y, z, yaw, () => {
      const c = chance(m, x, y, z, 91),
        N = 16,
        [p, q0] = [c() * 6, c() * 6],
        // Eaten from its edge inwards by many small mouths.
        rim = Array.from({ length: N }, (_, i) => 0.86 + 0.16 * Math.sin((i / N) * tau * 2 + p) + 0.1 * Math.sin((i / N) * tau * 3 + q0) + (i % 2 ? 0.05 : -0.05) + (c() - 0.5) * 0.14);
      for (const [j, f] of [1.035, 1, 0.6].entries()) {
        const at = (i: number): P => ((a, q) => [Math.cos(a) * q * 1.25, Math.sin(a) * q, 0.03 + j * 0.045])((i / N) * tau, R * f * rim[(i + (j === 2 ? 9 : 0)) % N]);
        for (let i = 0; i < N; i++) m.tri([0, 0, 0.03 + j * 0.045], at(i), at(i + 1), j ? { ...side(i0 + j), solid: false, cell: 99, glow: 0.2 + j * 0.12 } : silver(0.12));
      }
    });
  /** What is left of a layer, still hanging. */
  const strip = (x: number, y: number, z: number, yaw: number, w: number, h: number, i0: number) =>
    m.at(x, y, z, yaw, () => {
      const c = chance(m, x, y, z, 97),
        q = Array.from({ length: 7 }, (_, i): [number, number, number] => [(c() - 0.5) * 0.3 * w - w / 2 + i * 0.03 * w, (c() - 0.5) * 0.3 * w + w / 2 - i * 0.05 * w, 0.12 + Math.sin(i * 1.1) * 0.16]);
      for (let i = 1; i < 7; i++) {
        const [a, b, ya, yb] = [q[i - 1], q[i], -((i - 1) / 6) * h, -(i / 6) * h];
        m.quad([b[0], yb - (i === 6 ? c() * 0.8 : 0), b[2]], [b[1], yb, b[2]], [a[1], ya, a[2]], [a[0], ya, a[2]], { ...side(i0), tex: 'worsted', solid: false, double: true, cell: 99 });
      }
    });
  const bare = { hem: false, top, side: { ...k.edge, tint: 0x9cac94, foot: 0 } };

  // The shelf, and the cliff it is the top of.
  slab(m, -22.6, -13.4, 14, -10.2, 16, 1.4, { open: 'ne', ...bare });
  // Outside the station's door it has been eaten nearly to the wall.
  slab(m, -29.4, -13.4, -27.5, -12.3, 16, 1.4, { open: 'nwe', ...bare });
  slab(m, -24.5, -13.4, -22.6, -11.5, 16, 1.4, { open: 'nwe', ...bare });
  slab(m, 14, -13.4, 29.4, -4, 16, 16, { open: 'ne', ...bare });
  (lip([-22.6, 16, -10.2], [14, 16, -10.2], [0, 1], 1.4), lip([14, 16, -10.2], [14, 16, -4], [-1, 0], 1.4), lip([14, 16, -4], [29.4, 16, -4], [0, 1], 0.6));
  const cliff = (u: number, y: number, o: number): P => [u, y, -10.2 - o];
  eaten((u, y, o) => [u, y, -12.4 - o], [-29.4, -22.6, 0, 16], { u: -26, y: 7.4, R: 2.9 }, [[0, 2.9], [0.4, 2.4], [0.8, 1.8]], { end: night, salt: 1 });
  facing(m, [[-22.6, 0, -12.4], [-22.6, 0, -10.2], [-22.6, 14.6, -10.2], [-22.6, 14.6, -12.4]], [-40, 8, -11], side(2));
  // One at the bottom, deep enough to sit in; somebody has.
  eaten(cliff, [-22.6, -6.5, 0, 5.6], { u: -13.4, y: 1.9, R: 2.9 }, [[0, 2.9], [0.5, 2.65], [1, 2.75], [1.6, 2.4], [2.9, 2]], { end: { ...side(3), tint: 0x6c7c64 }, salt: 3 });
  eaten(cliff, [-22.6, -6.5, 5.6, 14.6], { u: -12, y: 10.4, R: 3.9 }, [[0, 3.9], [0.4, 3.5], [0.8, 3], [1.3, 2.7], [1.8, 2.1], [2.6, 1.7]], { end: night, salt: 0 });
  eaten(cliff, [-6.5, 0, 0, 14.6], { u: -2.6, y: 9.4, R: 2 }, [[0, 2], [0.5, 1.7], [1.2, 1.3]], { end: night, salt: 2 });
  eaten(cliff, [0, 6.4, 0, 14.6], { u: 3.6, y: 6.6, R: 2.4 }, [[0, 2.4], [0.5, 2.05], [1, 1.7], [1.7, 1.4]], { end: night, salt: 4 });
  eaten(cliff, [6.4, 14, 0, 14.6], { u: 10.2, y: 10.2, R: 2.6 }, [[0, 2.6], [0.4, 2.2], [0.9, 1.9], [1.5, 1.2]], { end: night, salt: 1 });
  // What is left of the layer that went across: a tongue, long enough to run along, and to both sides of it nothing.
  slab(m, -27.5, -13.4, -24.5, -12.1, 16, 1.4, { open: 'new', ...bare });
  // It hangs, and it has lost its moss: over the end of it one sees what it does not reach.
  const N = 6,
    on = (i: number, u: number, y = 0): P => [-26 + u * (1.5 - 0.5 * (i / N) + (i % 2) * 0.08), 16 - 0.7 * (i / N) ** 2 + y, mix(-12.1, -8.5, i / N) + (i === N ? 0.22 * Math.sin(u * 5) : 0)],
    bark: Coat = { ...side(1), foot: 0, tint: 0xa89c78 };
  for (let i = 0; i < N; i++) {
    for (const [u0, u1, coat] of [[-1, -0.84, 1], [-0.84, 0, 0], [0, 0.84, 0], [0.84, 1, 1]]) {
      facing(m, [on(i, u0), on(i, u1), on(i + 1, u1), on(i + 1, u0)], [-26, 99, -10], coat ? { ...silver(0.12), solid: 'cloth' } : bark);
      facing(m, [on(i, u0, -0.3), on(i, u1, -0.3), on(i + 1, u1, -0.3), on(i + 1, u0, -0.3)], [-26, -99, -10], { ...bark, tint: 0x5c5c4c });
    }
    for (const u of [-1, 1]) facing(m, [on(i, u), on(i + 1, u), on(i + 1, u, -0.3), on(i, u, -0.3)], [-26 + u * 99, 15, -10], { ...side(4), foot: 0 });
  }
  for (const [a, b] of [[-1, -0.84], [-0.84, 0], [0, 0.84], [0.84, 1]]) facing(m, [on(N, a), on(N, b), on(N, b, -0.3), on(N, a, -0.3)], [-26, 15, 99], silver(0.16));
  (lip([-27.5, 16, -12.1], [-24.5, 16, -12.1], [0, 1], 0.4));
  (lip([-29.4, 16, -12.3], [-27.5, 16, -12.3], [0, 1], 0.9), lip([-24.5, 16, -11.5], [-22.6, 16, -11.5], [0, 1], 0.9), lip([-22.6, 16, -11.5], [-22.6, 16, -10.2], [-1, 0], 0.9));
  /** Moss torn off an edge from a to b, and the bare layers under it in steps, palest at the edge; `n` how far in each goes. */
  const torn = (a: P, b: P, into: [number, number], deep: number[]) => {
    const s = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.85);
    for (const [j, l] of deep.entries()) {
      const c = chance(m, ...a, 31 + j),
        far = Array.from({ length: s + 1 }, () => l * (0.7 + c() * 0.6)),
        p = (i: number, o: number): P => [mix(a[0], b[0], i / s) + into[0] * o, a[1] + 0.018 + j * 0.016, mix(a[2], b[2], i / s) + into[1] * o];
      for (let i = 0; i < s; i++) facing(m, [p(i, 0), p(i + 1, 0), p(i + 1, far[i + 1]), p(i, far[i])], p(i, 0).map((v, q) => (q === 1 ? 99 : v)) as P, deco({ tex: 'plain', tint: [0x7c9484, 0xb4c8b4, 0xe8f4e0][j], glow: 0.12 + j * 0.16 }));
    }
  };

  // The way to the press: a ledge, on the far side of a bite.
  slab(m, -29.4, -3, -22.6, 13.4, 14, 1.4, { open: 'ws', ...bare, side: { ...bare.side, tint: 0x6c7c68 } });
  (lip([-29.4, 14, -3], [-22.6, 14, -3], [0, -1], 1, true), lip([-22.6, 14, -3], [-22.6, 14, 13.4], [1, 0], 1.4));
  facing(m, [[-29.4, 0, -3], [-22.6, 0, -3], [-22.6, 12.6, -3], [-29.4, 12.6, -3]], [-26, 6, -20], { ...side(4), tint: 0x44584c, glow: 0.01 });
  // From the floor under it: what it was cut out of, each layer gnawed off lower than the next one in, up to where it has to be dark for whoever jumps.
  strata([-28.45, 0, -3], [-22.6, 0, -3], [0, -1], 11, 2, 0.95, true);
  m.lamp(-25.4, 4.4, -7.4, 0xd4e8d8, 9, 1.6);
  // Where one lands: bare, and lit, against the dark under it.
  torn([-29.4, 14, -3], [-22.6, 14, -3], [0, 1], [3, 1.9, 0.9]);
  m.lamp(-26, 16, -3.6, 0xf0f8d8, 8, 3);
  eaten((u, y, o) => [-22.6 - o, y, u], [-3, 13.4, 0, 12.6], { u: 4.4, y: 6.2, R: 4.1 }, [[0, 4.1], [0.45, 3.7], [0.9, 3.2], [1.4, 2.9], [2, 2.3], [2.8, 1.9]], { end: night, salt: 2 });

  // Down the east end and along the south, a turn at a time.
  let y = 16;
  for (const [x0, z0, x1, z1, open] of [[19, -4, 29.4, 0, 'ne'], [19, 0, 29.4, 4, 'ne'], [19, 4, 29.4, 8, 'ne'], [19, 8, 29.4, 13.4, 'nes'], [15.5, 6.5, 19, 13.4, 'es'], [12, 6.5, 15.5, 13.4, 'es'], [8.5, 6.5, 12, 13.4, 'es'], [5, 6.5, 8.5, 13.4, 'es'], [1.5, 6.5, 5, 13.4, 'es']] as const) {
    y -= 1.6;
    slab(m, x0, z0, x1, z1, y, x0 === 19 ? 1.6 : y, { open, ...bare, top: moss(shadeOf(y)), side: side(Math.round(y / 1.6)) });
    const n = Math.round(y / 1.6);
    if (x0 === 19) strata([19, y - 1.6, z0], [19, y - 1.6, z1], [-1, 0], 1.6, n);
    else (strata([x0, y - 1.6, z0], [x0, y - 1.6, z1], [-1, 0], 1.6, n), strata([x0, 0, z0], [x1, 0, z0], [0, -1], y, n + 2, 0.46 - (n % 3) * 0.037));
    if (x0 === 19) (lip([19, y, z0], [19, y, z1], [-1, 0], 0.7), z1 < 13 && lip([19, y, z1], [29.4, y, z1], [0, 1], 0.6));
    else (lip([x0, y, z0], [x0, y, z1], [-1, 0], 0.6), lip([x0, y, z0], [x1, y, z0], [0, -1], 0.8));
  }
  // Under the first of those: the last hole, and the light. It is particular about where.
  const east = (u: number, yy: number, o: number): P => [19 + o, yy, u];
  for (const [a, b, lo, hi] of [[-4, 0, 9.6, 12.9], [0, 4, 9.6, 11.3], [6.5, 8, 7.9, 9.7]]) facing(m, [east(a, lo, 0), east(b, lo, 0), east(b, hi, 0), east(a, hi, 0)], [0, 8, 0], side(1));
  eaten(east, [-4, 6.5, 0, 9.6], { u: MOON.z, y: MOON.y, R: 3.9 }, [[0, 3.9], [0.35, 3.55], [0.7, 3.25], [1.1, 2.9], [1.6, 2.65], [2.3, 2.3]], { end: { tex: 'plain', tint: 0xf4fce8, glow: 1, solid: 'cloth', foot: 0 }, salt: 2 });
  m.clip(19.6, MOON.y - 3.2, MOON.z, 0.2, 7, 7, 'glass');
  m.lamp(16.6, 4.6, MOON.z, 0xe4f4d8, 24, 5.8);
  r.halo(20.6, MOON.y, MOON.z, 0xdcf0d0, 11, 0.5, 0.02);

  // Four turns still stand across. Whatever ate them went straight on, and came out in the light.
  // The webs bow away at the top. The two halves of each web share the same bend.
  const web = (x: number, scale = 1) => (u: number, yy: number, o: number): P =>
      [x + o * scale + 0.105 * yy, yy, u],
    across = (x: number) => (u: number, yy: number, o: number): P => [x + o, yy, u],
    thro = (R: number, n: number): [number, number][] => Array.from({ length: n }, (_, i): [number, number] => [i * 0.28, R * (1 - 0.17 * Math.sin((i / (n - 1)) * PI))]);
  // And beside each of its ways through, one it gave up, or another took.
  const other = (R: number): [number, number][] => [[0, R], [0.4, R * 0.84], [0.8, R * 0.88], [1.2, R]];
  eaten(web(-6.5, 1.4), [-10.2, 0, 0, 6.6], { u: -5.2, y: 2, R: 2.4 }, other(2.4), { salt: 0 });
  eaten(web(0, 1.17), [-10.2, -0.6, 0, 6.2], { u: -6.2, y: 3.6, R: 1.5 }, other(1.5), { salt: 3 });
  eaten(web(6.4, 1.4), [-10.2, -0.8, 0, 5.8], { u: -4.6, y: 1.8, R: 2.2 }, other(2.2), { salt: 1 });
  eaten(web(12.2, 0.934), [-10.2, -2.4, 0, 9.4], { u: -6.6, y: 5.4, R: 2.3 }, other(2.3), { salt: 4, crest: 2 });
  eaten(web(-6.5), [0, 13.4, 0, 6.6], { u: 4.8, y: 2.5, R: 3.5 }, thro(3.5, 7), { salt: 0 });
  eaten(web(-6.5), [-10.2, 13.4, 6.6, 13], { u: 1.9, y: 10.4, R: 2.7 }, thro(2.7, 7), { salt: 0, crest: 2.2 });
  eaten(web(0), [-0.6, 13.4, 0, 6.2], { u: 3.9, y: 2.6, R: 3.4 }, thro(3.4, 6), { salt: 3 });
  eaten(web(0), [-10.2, 13.4, 6.2, 12], { u: 1.8, y: 8.9, R: 2.4 }, thro(2.4, 6), { salt: 3, crest: 2.6 });
  eaten(web(6.4), [-0.8, 6.5, 0, 5.8], { u: 3, y: 2.6, R: 2.88 }, thro(2.88, 7), { salt: 1, ends: [6.5] });
  eaten(web(6.4), [-10.2, 6.5, 5.8, 10.6], { u: 1.5, y: 7.8, R: 1.9 }, thro(1.9, 7), { salt: 1, crest: 2.4, ends: [6.5] });
  eaten(web(12.2), [-2.4, 6.5, 0, 9.4], { u: 2.1, y: 3.5, R: 3.7 }, thro(3.7, 5), { salt: 4, crest: 2.2, ends: [6.5] });
  // Along the shelf the same in small: one walks through.
  for (const [x, s] of [[-17.4, 2], [-9.6, 4], [-1.6, 0], [6.6, 3]]) eaten(across(x), [-13.4, -10.2, 16, 19.4], { u: -11.8, y: 17, R: 1.46 }, [[0, 1.46], [0.24, 1.36], [0.48, 1.3], [0.72, 1.32], [0.96, 1.5]], { salt: s, crest: 1.7, ends: [-10.2] });

  // The wet seam opens on the tracks of the things that ate the cloth. The worn nap
  // bends towards the light, then forks at the first mouth to follow the climb.
  for (const [path, w] of [
    [[[-12.7, 13.4], [-12.9, 10], [-12.5, 8.1], [-10.8, 6.1], [-8.8, 5.2], [-6, 4.8], [0, 3.9], [7, 3], [14, 2], [19, 1.2]], 1.2],
    [[[-3, 4.2], [-2.3, 5.1], [-1.3, 7.2], [0.2, 8.5], [1.55, 9.4]], 0.75],
  ] as const) {
    const worn = (i: number, s: number): P => {
      const [x, z] = path[i], a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)],
        yaw = Math.atan2(b[1] - a[1], b[0] - a[0]), d = s * w * (1 + 0.16 * Math.sin(i * 5 + s));
      return [x - d * Math.sin(yaw), w * 0.01, z + d * Math.cos(yaw)];
    };
    for (let i = 1; i < path.length; i++) for (const s of [-1, 1]) {
      const a = worn(i - 1, 0), b = worn(i, 0), c = worn(i, s), d = worn(i - 1, s);
      m.quad(a, s < 0 ? b : d, c, s < 0 ? d : b, deco({ ...moss(0xffffff), cell: 1.2 }),
        undefined, { tint: s < 0 ? [0xb2bbaa, 0xb2bbaa, 0x728a86, 0x728a86] : [0xb2bbaa, 0x728a86, 0x728a86, 0xb2bbaa] });
    }
  }
  // Silver: the dust that comes off them, thick on the floor along the way they go, and what they have dropped.
  const c = chance(m, 4, 4, 4, 19), fluff = chance(m, 3, 0, 1, 79);
  for (let i = 0; i < 30; i++) {
    const t = i / 30,
      [x, z, s] = [mix(-17, 18, t) + c() * 0.6, mix(6.2, 1.4, t) + (c() - 0.5) * 3.2, 0.05 + c() ** 2 * 0.18];
    // Piles of cut fibres thin out to a few hairs caught in the nap.
    for (let j = 0; j < 8; j++) {
      const u = x + (fluff() - 0.5) * s * 3, v = z + (fluff() - 0.5) * s * 2,
        a = fluff() * PI, d = 0.08 + fluff() * s;
      // A sliver laid in the nap only shows its upper face.
      const dx = Math.cos(a), dz = Math.sin(a);
      m.quad([u, 0.017 + j * 0.001, v], [u + dx * d * 0.5 - dz * 0.025, 0.033, v + dz * d * 0.5 + dx * 0.025],
        [u + d * Math.cos(a + 0.12), 0.018, v + d * Math.sin(a + 0.12)], [u + dx * d * 0.5, 0.032, v + dz * d * 0.5], silver(0.12 + t * 0.18));
    }
  }
  for (const [x, z, w, h] of [[-19.6, -9, 2.6, 0.9], [-8.2, -9, 2, 0.7], [-21.4, 11.6, 3, 1.1], [3.8, -8.8, 2.8, 1], [10.6, -8.6, 2.2, 0.8], [-3, 12.2, 2.6, 0.9]]) lump(m, x, 0, z, w, h, w * 0.8, { ...moss(0xdce4d8), cell: 99 }, c, 8);
  // On the walls nobody goes near, more of the same, small.
  for (let i = 0; i < 3; i++) bite(m, 29.28, 18.4 + c() * 5, -10 + i * 4.6 + c() * 2, -PI / 2, 0.5 + c() * 1.1);
  for (let i = 0; i < 4; i++) bite(m, -19 + i * 9 + c() * 2, 9 + c() * 12, 13.28, PI, 0.7 + c() * 1.5);
  for (let i = 0; i < 4; i++) bite(m, -27 + i * 11 + c(), 20.6 + c() * 4, -13.28, 0, 0.6 + c() * 1.2);

  // Where it doesn't go through it has been at them as well: every wall in its own places, and here and there a strip still holds on by its top.
  for (const [i, [x, yy, R]] of ([[-24, 4.4, 2.2], [-13.6, 7.4, 3], [-3.4, 16.6, 2.6], [9.6, 17, 3.1], [-24.6, 20.6, 2.6]] as const).entries()) worn(x, yy, 13.31, PI, R, i);
  for (const [i, [z, yy, R]] of ([[-6.4, 6, 2.4], [-7.6, 19.8, 2.2], [6.8, 20.4, 2.9]] as const).entries()) worn(-29.31, yy, z, PI / 2, R, i + 1);
  for (const [i, [z, yy, R]] of ([[9.4, 14.4, 2.2], [2, 18.6, 2.7], [-9, 22, 1.6]] as const).entries()) worn(29.31, yy, z, -PI / 2, R, i + 3);
  // The loose end over the shelf folds back into the roll. The layers are visible from the jump.
  for (const [i, [x, w, drop]] of [[-20, 2.2, 4.5], [-16.6, 1.3, 7], [8.1, 1.5, 3.2]].entries()) {
    strip(x, 15, 13.36, PI, w, drop, i);
  }
  // Where they have eaten across the grain, broad nested crescents of the earlier turns show through.
  for (const [x, z, y, R, deep] of [[-6.5, 4.8, 2.5, 3.5, 1.68], [0, 3.9, 2.6, 3.4, 1.4], [6.4, 3, 2.6, 2.88, 1.68], [12.2, 2.1, 3.5, 3.7, 1.12]]) {
    for (const s of [-1, 1]) {
      const at = (a: number, q: number, offset: number) => web(x)(z + q * Math.cos(a), Math.max(0, y + q * Math.sin(a)), (s === 1 ? deep : 0) + s * offset);
      for (let j = 0; j < (x === -6.5 ? 3 : 1); j++) {
        const edge: P[] = [],
          q = R + 0.39 + j * 0.46,
          start = x <= 0 ? -Math.asin(y / q) : 1.05,
          finish = x <= 0 ? PI + Math.asin(y / q) : PI + 0.4,
          angle = (i: number) => mix(start, finish, i / 36);
        for (let i = 0; i <= 36; i++) {
          const a = angle(i),
            b = q + (0.075 * Math.sin(7 * a + j) + 0.09 * Math.cos(4 * a + x)) * Math.sin(i / 36 * PI),
            p = at(a, b, 0.085);
          if (i) {
            const t = angle(i - 1);
            facing(m, [edge[i - 1], p, at(a, q + 0.37, 0.045), at(t, q + 0.37, 0.045)], [x + s * 20, y, z], deco({ ...side(j), tint: [0xb8bfa3, 0x536f75, 0x98aea0][j] }));
          }
          edge.push(p);
        }
        tube(m, edge, 0.046, silver(j === 0 ? 0.17 : 0.04), { n: 5 });
      }
    }
  }
  for (const [i, [x, h]] of ([[-24, 5.4], [-7, 7], [6.6, 6]] as const).entries()) strip(x, 14.4, -9.9, 0, 1.4, h, i + 1);
  // Across the long middle of the gallery the hems survived, with loose picks hanging at the torn edge.
  for (const [a, b] of [[-22.6, -17.4], [-16.44, -9.6], [-8.64, -1.6], [-0.64, 6.6], [7.56, 14]]) {
    for (const z of [-12.98, -10.6]) {
      tube(m, [[a, 16.015, z], [b, 16.015, z]], 0.026, silver(0.07), { n: 5, caps: false });
      for (let x = a + 0.12; x < b - 0.18; x += 0.38)
        m.quad([x, 16.02, z - 0.04], [x + 0.16, 16.02, z + 0.08], [x + 0.19, 16.02, z + 0.04], [x + 0.03, 16.02, z - 0.08], deco(k.gilt));
    }
  }
  // One lantern of their own to the terraces: whoever hung it lives further up.
  c2.lamp(m, r, 20.2, 9.6, 12.2, { kind: 'post', h: 3.4, yaw: -2.2, color: 0xffcf98, reach: 17, power: 3.8, size: 2.4, tint: 0x5c6c50 });
  r.halo(19.5, 11.9, 11.7, 0xffc070, 4.4, 0.6, 0.05);
  for (const [x, yy, z] of [[-24, 7, 6], [-14, 11, 10], [4, 14, 9]]) m.lamp(x, yy, z, 0xc8e4d0, 13, 2.4);
  k.candelabra(m, r, 2.1, 1.6, 7.3, 1.35, { arms: 3, reach: 9, power: 3.7 });
  m.lamp(-7.6, 3.4, 5, 0xd5f9ff, 9, 6.7);
  m.lamp(-14.5, 3, -10.4, 0xffbf78, 7.6, 4);
  m.lamp(-1, 17, 7, 0xa9d0e4, 23, 3.8);
  m.lamp(18, 17, -3, 0xa9d0e4, 17, 2.6);
  // The hole with a cushion in it, and crumbs of the station's clock.
  k.cushion(m, -13.8, 0, -12, 1.5, { yaw: 0.4, tint: 0xf0c890 });
  for (const [x, z, a, l] of [[-11.9, -11.2, 0.7, 0.6], [-14.6, -11, 2, 0.4]]) m.at(x, 0.02, z, a, () => m.box(0, 0, 0, 0.07, 0.04, l, deco({ ...k.gilt, uv: 0.4 })));
  k.candelabra(m, r, -11.5, 0, -12.4, 1.1, { arms: 3, reach: 8, power: 2 });
  k.nook(m, r, 24, 16, -11.4, 'frames', { yaw: -0.3, s: 1.6 });
  k.candelabra(m, r, 21, 16, -12.4, 1.8, { reach: 13, power: 2 });
  // Whoever carries irons across has put a light where one comes down.
  k.candelabra(m, r, -28.5, 14, -1.3, 1.7, { reach: 12, power: 2 });
  m.lamp(-27.4, 16.4, 9, 0xffd8a0, 10, 1.8);
  k.cushion(m, -27, 14, 10.8, 1.4, { yaw: 0.5, tint: 0xf0c890 });
  for (const [x, yy, z, reach, power] of [[-15, 5, 2, 15, 1.3], [-3, 6, 3.4, 11, 1.5], [4, 6, 2.4, 11, 1.7], [10, 6, 1.6, 10, 2], [-16, 19.6, -8, 16, 1.4], [2, 19.6, -8, 16, 1.4], [24, 13, 6, 15, 1.4], [-12, 9.6, -10.6, 7, 1.2]]) m.lamp(x, yy, z, 0xbadce4, reach, power * 0.78);

  // The hem has been let down over Snell's docket. A bite through both
  // sides, just where one would put one's face to read the small print.
  const velvet = deco({ ...k.floor, tint: 0x953f43, double: true, cell: 2 }),
    braid = deco({ ...k.gilt, tint: 0xffce86, glow: 0.47 }),
    hemAt = (u: number, v: number): P => [27 + u, 17.02 + v, -11.54 + 0.08 * Math.sin(u * 7) - v * 0.04],
    edge = (i: number, bite: boolean): P => {
      const a = i * tau / 24, x = Math.cos(a), y = Math.sin(a),
        d = bite ? 0.59 + 0.045 * Math.sin(i * 7 * tau / 24) : 1 / Math.max(Math.abs(x) / 1.48, y / 2.24, -y / 0.94);
      return hemAt(x * d, y * d);
    };
  for (const s of [-1, 1]) m.bar([27 + s * 1.41, 19.26, -13.45], [27 + s * 1.41, 19.26, -11.44], 0.064, braid, 6);
  m.bar([25.36, 19.26, -11.6], [28.64, 19.26, -11.6], 0.069, braid, 8);
  for (let i = 0; i < 24; i++) {
    const a = edge(i, true), b = edge(i + 1, true);
    m.quad(a, edge(i, false), edge(i + 1, false), b, velvet);
    m.bar(a, b, 0.029, braid, 4);
    if (i % 3 === 1) m.bar(a, [a[0] + 0.04, a[1] - 0.15, a[2] + 0.04], 0.013, braid, 4);
  }
  for (let i = -12; i <= 12; i++) m.bar(hemAt(i * 0.12, -0.94), hemAt(i * 0.12, -1.01), 0.024, braid, 4);
  put(r, 'ro-page-outer', 27, 16, -12);
  for (const entry of ['start', 'ro-treadles']) r.mark('spawn.' + entry, -15.1, 0.02, 6.3, 1.76);
  r.mark('spawn.ro-1', -24.4, 16.02, -11.7, PI / 2 - 0.06);
  r.mark('spawn.ro-4', -26.8, 14.02, 2.3, PI / 2 + 0.03);
  for (const [x, yy, z] of [[4, 0, 0], [-12, 0, -4], [26, 16, -8], [3.2, 1.6, 9.8], [-4.4, 16, -11.8]]) r.mark('bristletail', x, yy, z);

};
/** The lower the terrace, the greener. */
const shadeOf = (y: number) => [0x94b478, 0xa0bc84, 0xacc490, 0xb8cc9c, 0xc4d4ac][Math.min(4, Math.floor(y / 3.2))];
