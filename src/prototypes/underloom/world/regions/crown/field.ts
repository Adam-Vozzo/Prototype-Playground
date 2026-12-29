/**
 * The Slate Field: where the Kites sleep. The slates come down from the ridge like a hill, and swell and dip; and there are pink patches on them, mended ones
 * one thinks, for as long as it takes to see that the patches have tails with bows on, and that the two at the break have their eyes shut.
 *
 *   north    the hill, up to 13.4: five asleep on it, flat; near the top in the east the nest, with the small one, and what it sings
 *   south    a shelf of lead from door to door, and a break in it, 8 m wide
 *   break    one asleep at each edge, rolled up, a back 2.6 high to walk up and leap from (with a hat that opens); they have tied their tails together
 */
import { b, beam, bears, c, chance, deco, flight, iron, k, lead, mix, ring, rod, shade, slab, slates, timber, tube, turned, type Coat, type Kit, type Mason, type P } from './roof';
import { boards } from '../../kits/joinery';
import { ring as hoop } from '../../kits/line';
import { snagged } from './snagged';
import { STAVES } from './stuff';
import { scales, spline } from './turns';

export const TIES: P[] = [[1.6, 5.4, 19.2], [2.4, 8.8, 22.8]];
const ROSE = 0xd65156,
  silk: Coat = { tex: 'rag', tint: ROSE, solid: 'cloth', cell: 99, uv: 2 },
  cane: Coat = { tex: 'limewood', tint: 0xf4d8b4, solid: false, cell: 99 },
  cord: Coat = { tex: 'twist', tint: 0xfff0e0, solid: false, uv: 0.4, cell: 99 },
  RIDGE = -7,
  TOP = 13.4;
const clamp = (v: number) => Math.min(1, Math.max(0, v)),
  ease = (v: number) => v * v * (3 - 2 * v);

/** Where the hill begins: not in a line. */
const foot = (x: number) => 13.4 + 1.6 * Math.sin(x * 0.19 + 0.6) + 0.7 * Math.sin(x * 0.47);
/** How high the slates are, anywhere. */
export function hill(x: number, z: number): number {
  const s = clamp((foot(x) - z) / (foot(x) + 12)),
    top = TOP - 0.2 * Math.abs(x - RIDGE) - 0.0016 * (x - RIDGE) ** 2;
  return top * (0.74 * s + 0.26 * s * s) + ease(clamp(s * 4)) * (0.42 * Math.sin(x * 0.42 + z * 0.13) + 0.34 * Math.sin(z * 0.5 - x * 0.16));
}

/** One, asleep on its face: a point of cloth on two canes, laid over whatever `y` says is under it. (x,z) its middle, its nose along yaw. */
function sleeper(m: Mason, x: number, z: number, yaw: number, s: number, y: (x: number, z: number) => number, o: { tint?: number; tail?: P[]; puff?: number; face?: boolean } = {}) {
  const [sn, cs] = [Math.sin(yaw), Math.cos(yaw)],
    puff = o.puff ?? 0.5,
    // a: across, -1..1; l: along, nose 1, tail -1.6
    at = (a: number, l: number, up = 0): P => {
      const [X, Z] = [a * s, l * s],
        [wx, wz] = [x + X * cs + Z * sn, z - X * sn + Z * cs],
        r = clamp(1 - Math.abs(a) - (l > 0 ? l : -l / 1.6));
      return [wx, y(wx, wz) + 0.1 + puff * Math.sqrt(r) * (1 - 0.25 * Math.cos(a * 9)) + up, wz];
    },
    N = 4,
    tint = o.tint ?? ROSE;
  // Four sails, each from the cross of its canes to an edge.
  for (const sa of [-1, 1])
    for (const sl of [1, -1])
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N - i; j++) {
          const L = sl > 0 ? 1 : -1.6,
            q = (u: number, v: number) => at((sa * u) / N, (L * v) / N),
            coat = { ...silk, tint: sa * sl > 0 ? tint : shade(tint, 1.25), glow: 0.06 },
            flip = sa * sl > 0,
            tri = (a: P, e: P, f: P) => (flip ? m.tri(a, e, f, coat) : m.tri(a, f, e, coat));
          tri(q(i, j), q(i, j + 1), q(i + 1, j));
          if (i + j < N - 1) tri(q(i + 1, j), q(i, j + 1), q(i + 1, j + 1));
        }
  const run = (p: (t: number) => P, n: number, r: number, coat: Coat) => tube(m, Array.from({ length: n + 1 }, (_, i) => p(i / n)), r, coat, { n: 3, caps: false });
  run((t) => at(0, mix(1.04, -1.62, t), 0.05), 6, 0.02 * s, cane);
  run((t) => at(mix(-1.03, 1.03, t), 0, 0.05), 6, 0.02 * s, cane);
  for (const sa of [-1, 1]) run((t) => (t < 0.5 ? at(0 + sa * t * 2, 1 - t * 2) : at(sa * (2 - t * 2), -1.6 * (t * 2 - 1))), 4, 0.012 * s, cord);
  if (o.face ?? true)
    // Shut, both of them, and lashes.
    for (const sa of [-1, 1]) {
      const eye = (t: number): P => at(sa * (0.12 + 0.17 * t), 0.5 - 0.09 * Math.sin(t * Math.PI), 0.07);
      run(eye, 4, 0.022 * s, deco({ tint: 0x4a2030 }));
      for (const t of [0.15, 0.5, 0.85]) {
        const e = eye(t),
          f = at(sa * (0.12 + 0.2 * t), 0.36 - 0.06 * Math.sin(t * Math.PI), 0.07);
        m.bar(e, f, 0.012 * s, deco({ tint: 0x4a2030 }), 3);
      }
    }
  if (o.tail) tailed(m, [at(0, -1.6), ...o.tail], s, 1.5, y);
}
/** A tail, and the bows on it. */
function tailed(m: Mason, pts: P[], s: number, every = 1.5, ground?: typeof hill) {
  const l = pts.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2]), 0),
    n = Math.max(6, Math.round(l / 1.25)),
    line = spline(pts, n).map(([x, y, z]): P => [x, ground ? ground(x, z) + 0.075 : y, z]),
    w = 0.3 + 0.06 * s;
  tube(m, line, 0.05, cord, { n: 3, caps: false });
  for (let i = 1; i < n; i += Math.max(1, Math.round((every * n) / l))) {
    const [p, q] = [line[i], line[i + 1]],
      d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1,
      [nx, nz] = [-(q[2] - p[2]) / d, (q[0] - p[0]) / d],
      tint = [0xd57570, 0xeee2ce, 0xb6898a][i % 3];
    for (const e of [-1, 1]) {
      const [a, f, g]: P[] = [[p[0], p[1] + 0.07, p[2]], [p[0] + nx * e * w * 1.25 + (nz * w) / 1.6, p[1] + 0.08, p[2] + nz * e * w * 1.25 - (nx * w) / 1.6], [p[0] + nx * e * w * 1.25 - (nz * w) / 1.6, p[1] + 0.08, p[2] + nz * e * w * 1.25 + (nx * w) / 1.6]];
      if (ground) for (const tip of [a, f, g]) tip[1] = ground(tip[0], tip[2]) + 0.09;
      m.tri(a, f, g, { ...silk, tint, solid: false, double: true, glow: 0.12 });
    }
  }
}
/** One rolled up on the lead at the edge of the break: a back like a loaf, with its folded wings along both sides and its nose on them. `dir` 1 looks east. */
function loaf(m: Mason, x: number, z: number, dir: number, tint: number) {
  const H = 2.6,
    // Along x: from a slope one walks up, to the edge it hangs over a little.
    [L0, L1, WZ] = [-6.4, 2.1, 3.3],
    top = (t: number) => H * ease(clamp(t / 0.62)) * (1 - 0.1 * ease(clamp((t - 0.8) / 0.2))),
    at = (t: number, a: number, up = 0): P => {
      const w = WZ * (0.5 + 0.5 * Math.sin(clamp(t * 1.15 + 0.12) * Math.PI) ** 0.6),
        h = top(t) * Math.max(0, 1 - Math.abs(a) ** 3.4);
      return [x + dir * mix(L0, L1, t), Math.max(0.02, h) + 0.02 + up, z + dir * a * w];
    },
    I = 14,
    A = [-1, -0.94, -0.8, -0.64, -0.45, -0.22, 0, 0.22, 0.45, 0.64, 0.8, 0.94, 1],
    face = (p: P, q: P, r: P, u: P, coat: Coat) => m.quad(p, q, r, u, coat);
  for (let i = 0; i < I; i++)
    for (let j = 0; j < A.length - 1; j++) {
      const [t0, t1] = [i / I, (i + 1) / I];
      face(at(t0, A[j + 1]), at(t1, A[j + 1]), at(t1, A[j]), at(t0, A[j]), { ...silk, tint: shade(tint, [0.73, 0.91, 1.1, 1, 0.88, 0.68][j >> 1]), glow: 0.13 });
    }
  // Its front, over the edge.
  for (let j = 0; j < A.length - 1; j++) {
    const [p, q] = [at(1, A[j]), at(1, A[j + 1])];
    face([p[0] - dir * 0.7, 0.02, p[2]], p, q, [q[0] - dir * 0.7, 0.02, q[2]], { ...silk, tint: shade(tint, 0.8), glow: 0.2, double: true });
  }
  // The wing ends turn down in front. Bind the seam right under the
  // beak, where the other sleeper sees it across the broken roof.
  for (const side of [-1, 1]) {
    const seam = (u: number, v: number): P => {
      const [a, y, b] = at(1, side * u);
      return [a + dir * (0.055 - 0.7 * v), mix(y, 0.02, v), b];
    };
    for (const v of [0.09, 0.81]) tube(m, Array.from({ length: 13 }, (_, i) => seam(i / 12, v)),
      0.054, deco({ tex: 'twist', tint: 0xffd494, glow: 0.33 }), { n: 6 });
    for (const u of [0.57, 0.72, 0.86]) {
      tube(m, [seam(u, 0.08), seam(u - 0.17, 0.48), seam(u - 0.28, 0.88)], 0.048,
        deco({ tex: 'twist', tint: 0xf59d77, glow: 0.32 }), { n: 5 });
    }
  }
  // A nose, that has slipped over the edge as noses do.
  const n0 = at(1, 0);
  for (const s of [-1, 1]) {
    m.tri(...((s * dir > 0 ? [n0, [n0[0] + dir * 1.15, n0[1] - 0.95, n0[2]], [n0[0] - dir * 0.05, n0[1] - 0.5, n0[2] + s * 1.5]] : [n0, [n0[0] - dir * 0.05, n0[1] - 0.5, n0[2] + s * 1.5], [n0[0] + dir * 1.15, n0[1] - 0.95, n0[2]]]) as [P, P, P]), { ...silk, tint: shade(tint, 1.4), solid: false, double: true, glow: 0.3 });
    m.tri([n0[0] + dir * 1.15, n0[1] - 0.95, n0[2]], [n0[0] - dir * 0.05, n0[1] - 0.5, n0[2] + s * 1.5], [n0[0] - dir * 0.3, n0[1] - 1.5, n0[2]], { ...silk, tint: shade(tint, 0.72), solid: false, double: true, glow: 0.2 });
  }
  // Its canes: down its back, and folded along its sides.
  const run = (p: (t: number) => P, n: number, r: number, coat: Coat) => tube(m, Array.from({ length: n + 1 }, (_, i) => p(i / n)), r, coat, { n: 4, caps: false });
  for (const s of [-1, 1]) {
    run((t) => at(t, s, 0.045), I, 0.052, cord);
    for (let i = 1; i < I; i++) run((t) => at((i + 0.4 * t) / I, s * 0.81, 0.046), 1, 0.024, cord);
  }
  run((t) => at(t * 0.98 + 0.02, 0, 0.03), 10, 0.1, cane);
  for (const s of [-1, 1]) {
    run((t) => at(0.06 + t * 0.9, s * (0.34 + 0.16 * Math.sin(t * Math.PI)), 0.05), 8, 0.09, cane);
    run((t) => at(0.06 + t * 0.44, s * (0.36 + 0.5 * t), 0.05), 6, 0.09, cane);
    // Quilted vanes on a folded wing. A flight of them leads
    // up the back and lets the plain high end catch the light.
    for (let i = 0; i < 5; i++) {
      const base = 0.13 + i * 0.088;
      run((u) => at(base + 0.135 * u + 0.024 * Math.sin(u * Math.PI), s * (0.045 + 0.35 * u), 0.052),
        6, 0.032, deco({ tex: 'twist', tint: 0xffbf91, glow: 0.32 }));
    }
    // Asleep: on each cheek an eye that is shut, as long as whoever walks past is tall.
    const eye = (t: number): P => at(0.6 + 0.2 * t, s * (0.66 + 0.1 * Math.sin(t * Math.PI)), 0.1);
    run(eye, 6, 0.09, deco({ tint: 0x4a2030 }));
    for (const t of [0.08, 0.36, 0.64, 0.92]) m.bar(eye(t), at(0.6 + 0.2 * (0.5 + (t - 0.5) * 1.35), s * (0.79 + 0.1 * Math.sin(t * Math.PI)), 0.12), 0.055, deco({ tint: 0x4a2030 }), 4);
  }
}

/** What the string of a very large kite was wound on. It has run out; the end of it goes to the Roost's door, and through. */
function reel(m: Mason, x: number, z: number, yaw: number) {
  const R = 1.75,
    Y = R + 0.12,
    red: Coat = { tex: 'limewood', tint: 0xad7460, solid: 'wood', cell: 99 };
  m.at(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) {
      const X = s * 1.25,
        rim = Array.from({ length: 17 }, (_, i): P => [X, Y + Math.sin((i / 8) * Math.PI) * R, Math.cos((i / 8) * Math.PI) * R]);
      tube(m, rim, 0.15, red, { n: 6, caps: false });
      for (let i = 0; i < 4; i++) {
        const a = 0.35 + (i * Math.PI) / 4;
        m.bar([X, Y - Math.sin(a) * R, -Math.cos(a) * R], [X, Y + Math.sin(a) * R, Math.cos(a) * R], 0.1, { ...red, tint: 0xd0a77c }, 5);
      }
    }
    m.bar([-1.75, Y, 0], [1.75, Y, 0], 0.17, { ...red, tint: 0xd0a77c }, 7);
    // What is left on it, thick at one end.
    for (let i = 0; i < 7; i++) m.bar([-1.1 + i * 0.32, Y, 0], [-0.82 + i * 0.32, Y, 0], 0.86 - i * 0.06, { ...cord, tint: i % 2 ? 0xe8dcc0 : 0xcabb98, solid: 'wood' }, 10);
    // A handle, for four.
    m.bar([1.75, Y, 0], [1.75, Y + 0.9, 0.5], 0.09, red, 5);
    m.bar([1.7, Y + 0.9, 0.5], [2.5, Y + 0.9, 0.5], 0.1, red, 6);
  });
}

/** A doorway between two chimneys, that lean together, with a slate across. */
function flues(m: Mason, r: Kit, id: string) {
  const q = r.doors[id];
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    const w = q.wide / 2;
    for (const s of [-1, 1]) {
      const brick: Coat = { tex: 'ruinbrick', tint: s < 0 ? 0xd0a890 : 0xb89888, solid: 'stone', cell: 3 },
        h = q.high + (s < 0 ? 2.6 : 1.7),
        x = s * (w + 0.95);
      m.box(x, 0.8, 0.8, 1.66, h - 0.8, 1.32, { ...brick, tint: 0x97827e }, 'b');
      // Flashed feet, a corbel for the cap and two irons tying each cracked stack.
      m.box(x, 0, 0.82, 1.84, 0.86, 1.54, { ...lead, tint: 0x939fa9 }, 'b');
      for (const y of [0.8, h - 0.15]) m.box(x, y, 0.82, 1.9, 0.22, 1.58, k.copper);
      for (const y of [1.4, q.high - 0.24]) {
        m.box(x, y, 0.8, 1.75, 0.16, 1.42, iron);
        for (const e of [-0.57, 0.57]) m.bar([x + e, y + 0.08, 1.49], [x + e, y + 0.08, 1.56], 0.064, k.copper, 6);
      }
      beam(m, [x, q.high - 0.15, 0.9], [s * (w - 0.45), q.high + 0.39 - s * 0.16, 0.9], 0.9, 0.26, timber);
      m.box(x, h, 0.82, 2, 0.3, 1.6, slates);
      for (const e of s < 0 ? [-0.5, 0.1, 0.62] : [-0.4, 0.4]) turned(m, x + e, h + 0.28, 0.75 + e * 0.2, [[0, 0.24], [0.5, 0.17], [0.86 + e * 0.3, 0.19], [0.94 + e * 0.3, 0.26], [0.96 + e * 0.3, 0.15], [0.7 + e * 0.3, 0.13]], 10, { tex: 'ruinbrick', tint: 0xc28e74, solid: 'stone', cell: 99 }, { caps: 'top' });
    }
    // The slate: propped, one end higher.
    beam(m, [-w - 0.6, q.high + 0.62, 1], [w + 0.7, q.high + 0.28, 1], 1.9, 0.2, { ...slates, cell: 3 });
    m.zone('shelter', 0, 0, 1, q.wide + 1, q.high + 1, 2);
    c.lamp(m, r, w + 0.2, q.high - 0.5, 1.55, { kind: 'wall', color: k.hue.glow, reach: 9, power: 1.3 });
  });
}

/** Solid inside faces of the three boarded cuts in the mill roof. The cap follows the
 * rafters outside (world/vistas/regions), climbing clear of them along the ridge. */
function verge(m: Mason) {
  const board = { ...timber, tint: 0x8b8181, cell: 2.5 },
    crest = (x: number, z: number) => Math.max(16 - Math.abs(x - RIDGE) * 0.289, hill(x, z) + 1.65);
  function side(points: [number, number][]) {
    const line = points.map(([x, z]): P => [x, crest(x, z), z]);
    line.forEach(([x, y, z], i) => {
      if (!i && z === -35.55 && line[1][0] === x) return;
      const low = Math.max(-0.02, hill(x, z) - 1.3);
      m.box(x, low, z, 0.72, y - low + 0.18, 0.72, board, 'b');
      m.box(x, y - 0.16, z, 0.79, 0.42, 0.79, iron);
      if (!i) return;
      const [u, v, w] = line[i - 1], along = u === x;
      m.at(u, 0, w, along ? -Math.PI / 2 : 0, () => {
        const length = along ? z - w : x - u;
        for (const e of [-1, 1]) {
          const a: P = [0, -0.03, e * 0.19], b: P = [length, -0.03, e * 0.19],
            c: P = [length, y, e * 0.19], d: P = [0, v, e * 0.19];
          if (e > 0) m.quad(a, b, c, d, board);
          else m.quad(b, a, d, c, board);
        }
        beam(m, [0, v, 0], [length, y, 0], 0.66, 0.28, k.copper);
        beam(m, [0, v - 0.72, 0], [length, y - 0.72, 0], 0.5, 0.35, board);
        if (Math.min(v, y) > 4 + low) beam(m, [0, v - 0.72, 0], [length, low + 0.2, 0], 0.48, 0.38, board);
      });
    });
  }
  side([-27.6, -21, -14, -7, 1, 8, 15, 21, 27.6].map((x) => [x, -35.55]));
  for (const x of [-27.6, 27.6]) side([-35.55, -29, -22, -15, -8, -0.3, ...(x > 0 ? [6, 12.3] : [])].map((z) => [x, z]));
  side([[27.6, 22.75], [27.6, 29], [27.6, 35.55]]);
  // On the low side a slater can sit astride the last timber and see the whole drop.
  for (const [a, e] of [[-28, -21.6], [-18.4, 1], [9.2, 12.9], [17.8, 27.6]]) {
    beam(m, [a, 0.28, 35.65], [e, 0.28, 35.65], 0.58, 0.58, board);
    beam(m, [a, 0.58, 35.65], [e, 0.58, 35.65], 0.63, 0.08, k.copper);
    for (let x = a + 0.36; x < e; x += 3.4) m.box(x, 0, 35.65, 0.16, 0.67, 0.68, iron);
  }
}

/** An open step for lowering a load by the last truss. At its nose there is a
 * clear shaft past the Gutters down to the mill wheel. Keep the middle bare. */
function drop(m: Mason) {
  const oak: Coat = { ...timber, tex: 'driftOak', tint: 0xc2ac90 };
  flight(m, [-20, 0, 28], [-20, 1.56, 32], 2.42, oak);
  for (const s of [-1, 1]) {
    const x = -20 + s * 1.04;
    beam(m, [x, 1.16, 31.8], [x, 1.16, 35.98], 0.36, 0.52, timber);
    beam(m, [x, 0.06, 32.1], [x, 0.98, 35.2], 0.26, 0.32, timber);
    m.box(x, 0, 32.24, 0.4, 2.34, 0.4, timber, 'b');
    m.box(x, 2.22, 32.24, 0.48, 0.2, 0.47, k.copper);
    for (let i = 0; i < 3; i++) m.box(x, 1.72 + i * 0.12, 32.24, 0.48, 0.11, 0.48, cord);
    beam(m, [x, 1.96, 32.24], [-20 + s * 1.64, 0.48, 35.52], 0.17, 0.22, timber);
  }
  for (let i = 0; i < 8; i++) {
    const w = 2.68 - 0.06 * i + Math.sin(i * 2) * 0.09;
    const z = 32.25 + i * 0.49;
    m.box(-20, 1.39, z, w, 0.17, 0.48, { ...oak, tint: i === 7 ? 0xe6c898 : shade(0xbfaa8c, 1 + 0.1 * Math.sin(i * 5)) });
    for (const e of [-1, 1]) m.bar([-20 + e * 0.94, 1.54, z], [-20 + e * 0.94, 1.58, z], 0.06, deco(iron), 6);
  }
}

/** The slaters' duckboards run out under a folded wing. */
function walk(m: Mason) {
  const line: [number, number][] = [[-27.95, 19.3], [-22, 19.3], [-17, 20.5], [-11, 23.9], [-7.4, 24.6]];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [x, z] = line[i];
    boards(m, [[a, b - 1.18], [x, z - 1.18], [x, z + 1.18], [a, b + 1.18]], 0.11, {
      coat: { ...timber, tex: 'driftOak', tint: 0xabb9c3 }, size: 4, planks: STAVES, thick: 0.12, ragged: 0.16, wide: 0.48,
      worn: { line, r: 0.96, tint: 0xffeacb },
    });
    for (const k of [-0.88, 0.88])
      for (let t = 0.24; t < x - a; t += 0.95)
        m.bar([a + t, 0.1, mix(b, z, t / (x - a)) + k], [a + t, 0.126, mix(b, z, t / (x - a)) + k], 0.042, deco({ tex: 'iron', tint: 0x6e6868 }), 5);
  }
}

/** A great sheave hung at the crook of the spar. Its last line ends at the ring. */
function sheave(m: Mason, spar: P[]) {
  const rim = { ...timber, tint: 0xbc8862, cell: 99 };
  m.at(5, 10.82, 27, Math.PI / 2, () => {
    for (const s of [-1, 1]) {
      tube(m, hoop(0, 0, 0.24 * s, 1.49, { up: true, n: 28 }), 0.16, rim, { n: 7 });
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        m.bar([0, 0, 0.24 * s], [1.48 * Math.cos(a), 1.48 * Math.sin(a), 0.24 * s], 0.09, rim);
      }
      m.bar([0, 0, s * 0.34], [0, -1.38, s * 0.12], 0.12, iron);
    }
    tube(m, hoop(0, 0, 0, 1.5, { up: true, n: 28 }), 0.19, { ...cord, solid: 'cloth' });
    m.bar([0, 0, -0.6], [0, 0, 0.6], 0.29, k.copper, 10);
  });
  for (const s of [-1, 1]) {
    const p: P = [5 + s * 0.51, 10.82, 27];
    beam(m, spar[6], p, 0.24, 0.26, rim);
  }
  const base: P = [-6, 0.3, 19];
  m.box(-6, 0, 19, 0.72, 0.48, 0.72, iron, 'b');
  b.cable(m, spar[7], base, { r: 0.08, sag: 0.3, bare: 'ab', hold: false, coat: bears.rope });
}

/** 56 x 28 x 72. */
export function field(m: Mason, r: Kit) {
  r.mark('spawn.kr-8', -24.5, 0.15, 19.3, 1.32);
  r.mark('spawn.kr-9', 15.3, 0.05, 33.3, -2.36);
  flues(m, r, 'kr-8');
  flues(m, r, 'kr-9');
  // Short courses keep the slates close to the tails laid on them.
  const X = Array.from({ length: 43 }, (_, i) => mix(-27.95, 27.95, i / 42)),
    rows = Array.from({ length: 39 }, (_, j) => X.map((x): P => {
      const z = mix(foot(x), -35.9, j / 38);
      return [x, j ? Math.max(0.04, hill(x, z)) : -0.018, z];
    }));
  scales(m, rows, { ...slates, tint: 0x9daecf, cell: 4 }, { thick: 0.26, under: false, edge: { ...slates, tint: 0x7c8598 } });
  k.ridge(m, [RIDGE, hill(RIDGE, -35) + 0.2, -35.6], [RIDGE, hill(RIDGE, -13) + 0.2, -13], 0.8, { finials: false });
  // The shelf, whole in the west; then the break; then what is left of it before the Roost's door.
  slab(m, -28, 10.4, 1, 36, 0, lead, { open: 'nsw' });
  slab(m, 9.2, 22.4, 28, 36, 0, lead, { open: 'se' });

  // The last boards under the slope show through wherever the bottom course slipped.
  slab(m, 1, 10.4, 28, 12.6, -0.02, timber, { lip: false });
  verge(m);
  drop(m);
  walk(m);
  // A patch of warmth on each side of the crossing.
  m.lamp(-4.3, 4.2, 24.5, 0xffc38a, 10, 2.4);
  m.lamp(12.6, 4.6, 27.4, 0xffd5a6, 12, 3.2);
  // Two at the break. What each lies on is the edge.
  loaf(m, -1.4, 24.6, 1, ROSE);
  loaf(m, 11.7, 28.4, -1, 0xc35458);
  tailed(m, [[-7.9, 0.1, 24.6], [-9.6, 0.08, 26.6], [-6.4, 0.08, 29.6], [-2, 0.08, 29.4], [0.8, 0.1, 30.2], [5, 0.06, 31.2], [9.4, 0.1, 32], [12.6, 0.08, 33.2], [18.4, 0.08, 33], [19.8, 0.08, 29.8], [18.2, 0.1, 28.4]], 5, 1.7);
  // The rest of them, on the hill, all with their noses down it.
  const lie = (x: number, z: number, yaw: number, q: number, tint: number, tail: [number, number][]) => sleeper(m, x, z, yaw, q, hill, { tint, tail: tail.map(([a, e]): P => [a, hill(a, e) + 0.1, e]) });
  lie(-15.6, 12.6, -0.75, 4.8, 0x928595, [[-8.6, 7.4], [-9.4, 11], [-5.6, 13.6], [-6.6, 17.4], [-10, 18.4]]);
  lie(-20.6, -1.6, 0.3, 4.2, 0x798093, [[-23, -9.6], [-20.4, -12], [-22.4, -15]]);
  lie(-9, -2.6, -0.3, 5, 0xa6969c, [[-5.6, -12.4], [-8.4, -15], [-5.4, -18]]);
  lie(1.6, 5.4, 0.2, 4.2, 0x90839a, [[-0.4, -3.4], [2.8, -5.8], [0.6, -9]]);
  lie(15, 2, -0.5, 4.8, 0x948999, [[20, -5.6], [17.4, -8.8], [20.6, -12]]);

  // For whoever has a line: a ring over the break, on a bent spar.
  ring(r, 5, 8.6, 27);
  const spar = spline([[2.4, 0.2, 17.6], ...TIES, [5, 9.4, 27]], 9);
  tube(m, spar, (t) => 0.36 - 0.2 * t, { ...timber, cell: 99 }, { n: 7 });
  // Wind pulls the two loose ends of each binding out towards the landing.
  for (const i of [3, 6]) {
    const end = (s: number) => c.mixP(spar[i], spar[i + Math.sign(s)], Math.abs(s));
    tube(m, [end(-0.29), spar[i], end(0.29)], 0.43 - i * 0.021, { ...silk, solid: false, glow: 0.35 }, { n: 9 });
    for (const s of [-1, 1]) m.bar(end(0.14 * s), end(0.22 * s), 0.45 - i * 0.021, cord, 9);
  }
  for (const z of [16.6, 17.85]) {
    beam(m, [-2, 0.07, z], [3.32, 0.07, z], 0.4, 0.32, timber);
    m.box(0.3, 0, z, 0.28, 0.32, 0.55, iron);
  }
  m.box(2.4, 0.21, 17.2, 1.6, 0.5, 1.6, { ...iron, cell: 99 });
  sheave(m, spar);
  // Chimneys that grow out of the slates, each its own way.
  const pot = (x: number, z: number, h: number, w: number, lean: number) => {
    const y = hill(x, z);
    beam(m, [x, y - 0.8, z], [x + lean, y + h, z], w, w * 0.8, { tex: 'ruinbrick', tint: 0xb89080, solid: 'stone', cell: 3 });
    for (const e of [-0.28, 0.28]) turned(m, x + lean + e * w, y + h - 0.05, z, [[0, 0.24], [0.7, 0.18], [0.8, 0.26]], 10, { tex: 'ruinbrick', tint: 0xc28267, solid: 'stone', cell: 99 }, { caps: 'top' });
  };
  pot(9.4, 8.2, 3.6, 1.5, 0.5);
  pot(-15, -9, 3.2, 1.7, -0.5);
  pot(24.6, -8, 4.4, 1.4, 0.4);
  k.nook(m, r, -24, 0, 32, 'slater', { yaw: 0.7 });
  k.nook(m, r, 25.4, 0, 27, 'bell', { yaw: 2.4 });
  // The room under this one had a skylight, and has it still.
  k.skylight(m, r, -15, 0.06, 31, 4, 4, { gone: 0 });
  m.lamp(-15, 1.6, 31, 0xffe0a0, 9, 0.9);
  r.halo(-15, 0.5, 31, 0xffe0a0, 3, 0.28);
  // Where the small one was put.
  const ny = hill(20, -25) + 0.48;
  turned(m, 20, ny, -25, [[-1.9, 1.85], [0, 1.65], [0.12, 1.8]], 18, timber, { caps: 'top' });
  k.nest(m, 20, ny, -25, 4.4, { h: 0.8 });
  m.lamp(20, ny + 3, -24, 0xffd8b0, 11, 1.4);
  r.halo(20, ny + 1.4, -25, 0xffd8c0, 3.4, 0.22);
  rod(m, r, RIDGE, hill(RIDGE, -20), -20, 8);
  // Somebody let go of it, once.
  reel(m, 21.8, 24.6, 0.5);
  // A second, much thinner string goes from the reel to the nest. Its
  // ring hangs in the slot between the lead and the first course of slate.
  // From the parent's back the thin one is the side road, the white one
  // still the way out.
  const guy: Coat = { ...cord, tint: 0xf6a29e, glow: 0.16 },
    boom = spline([[23.16, 0.24, 23.4], [23.32, 4.84, 22.4], [23.12, 8.1, 20.7], [20.6, 11.8, 16.8]], 9);
  m.box(23.16, 0.02, 23.4, 1.04, 0.43, 1.24, iron, 'b');
  tube(m, boom, t => 0.26 - 0.12 * t, { ...timber, tint: 0xb37859 }, { n: 8 });
  for (const [x, z] of [[26.6, 24.32], [17.92, 23.58]]) {
    m.box(x, 0.02, z, 0.46, 0.17, 0.51, iron, 'b');
    m.bar([x, 0.14, z], boom[6], 0.04, cord, 5);
  }
  m.bar([21.56, 1, 24.64], [20.6, 11.8, 16.8], 0.046, guy, 6);
  m.bar([20.6, 11.78, 16.8], [20.6, 10.95, 16.8], 0.11, deco(iron), 8);
  ring(r, 20.6, 10.3, 16.8, 0.66);
  // A slater's sheet to catch what slips out of his hand. Both ends
  // are nailed under the eaves, clear of the crossing by the parents.
  const sheet = Array.from({ length: 15 }, (_, j) => {
    const u = j / 14, bow = Math.sin(Math.PI * u);
    return Array.from({ length: 9 }, (_, i): P => {
      const s = (i - 4) / 4;
      return [19.89 + s * (3.75 - bow * 0.52), -0.15 - bow * (0.42 - s * s * 0.31), 22.67 - u * 10.32];
    });
  });
  scales(m, sheet, { ...silk, tint: 0x88768a, cell: 3 }, { thick: 0.05, under: false });
  for (const i of [0, 8]) tube(m, sheet.map(row => row[i]), 0.075, guy, { n: 6 });
  for (const row of [sheet[0], sheet[14]]) {
    beam(m, row[0], row[8], 0.23, 0.21, deco(timber));
    for (const [x, y, z] of row) m.bar([x, y, z], [x, 0.054, z], 0.097, deco(iron), 7);
  }
  const stringToNest = spline([[20.6, 11.8, 16.8], [21.4, 6.85, 6], [22.2, 6.7, -3],
    [21.8, 8.22, -12], [20.4, ny + 0.4, -23.7]], 27);
  tube(m, stringToNest, 0.037, guy, { n: 5 });
  for (const i of [2, 7, 13, 21]) {
    const [x, y, z] = stringToNest[i];
    for (const s of [-1, 1]) m.tri([x, y, z], [x + 0.38 * s, y + 0.08, z + 0.18 * s], [x + s * 0.33, y - 0.31, z + 0.12 * s],
      { ...silk, tint: s === 1 ? 0xffd6ac : 0xe34e52, glow: 0.23 });
  }
  // Its end lies where one lands who has come by the ring, and shows the way round the back of the sleeper: past the reel, and out by the door.
  const string: Coat = { ...cord, tint: 0xfff4dc, glow: 0.3 };
  tube(m, spline([[9.25, 0.06, 23.5], [10, 0.09, 23.7], [11.6, 0.09, 24.1], [13.4, 0.09, 23.5], [15.6, 0.09, 24.2], [17.8, 0.09, 24], [19.4, 0.09, 25], [20.4, 0.4, 25.6], [21, 1.05, 25.2]], 22), 0.1, string, { n: 5, caps: false });
  tube(m, spline([[21.2, 0.9, 25.4], [20.3, 0.12, 26.8], [20.9, 0.09, 29], [19.9, 0.09, 31.2], [17.4, 0.09, 32.7], [15.7, 0.09, 34.4], [15.2, 0.09, 35.9]], 16), 0.1, string, { n: 5, caps: false });
  snagged(m, r);
  // Slates it has shed, along the foot of the hill.
  const q = chance(m, 0, 0, 14, 61);
  for (let i = 0; i < 12; i++) {
    const x = -24 + q() * 22,
      z = foot(x) + 0.5 + q() * 2.4;
    m.at(x, 0.02 + i * 0.013, z, q() * 6, () => m.box(0, 0, 0, 0.7, 0.07, 0.5, { ...slates, tint: 0x9aa6c0, cell: 99 }, 'b'));
  }
  for (const [x, z, yaw] of [[-25, 5, 0.3], [6, -4, 2.4], [-22, 27, 1], [12, -14, 4]] as const) r.mark('kite', x, z > 14 ? 0.1 : hill(x, z) + 0.1, z, yaw);
  r.mark('chick', 20, ny + 0.65, -25);
  r.mark('lint', 22.56, hill(22.56, -22.6) + 0.1, -22.6);
  c.lamp(m, r, 1.92, 3.5, 18.9, { kind: 'wall', color: k.hue.glow, reach: 10, power: 1.5 });
}
