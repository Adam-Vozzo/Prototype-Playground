/**
 * The Slate Field: where the Kites sleep. The slates come down from the ridge like a hill, and swell and dip; and there are pink patches on them, mended ones
 * one thinks, for as long as it takes to see that the patches have tails with bows on, and that the two at the break have their eyes shut.
 *
 *   north    the hill, up to 13.4: five asleep on it, flat; near the top in the east the nest, with the small one, and what it sings
 *   south    a shelf of lead from door to door, and a break in it, 8 m wide
 *   break    one asleep at each edge, rolled up, a back 2.6 high to walk up and leap from (with a hat that opens); they have tied their tails together
 */
import { b, beam, bears, c, chance, deco, iron, k, lead, mix, ring, rod, slab, slates, timber, tube, turned, type Coat, type Kit, type Mason, type P } from './roof';
import { scales, spline } from './turns';

const ROSE = 0xff7fa6,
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
            coat = { ...silk, tint: sa * sl > 0 ? tint : 0xffb3c4, glow: 0.3 },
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
  if (o.tail) tailed(m, [at(0, -1.6), ...o.tail], s);
}
/** A tail, and the bows on it. */
function tailed(m: Mason, pts: P[], s: number, every = 1.5) {
  const l = pts.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2]), 0),
    n = Math.max(6, Math.round(l / 1.25)),
    line = spline(pts, n),
    w = 0.3 + 0.06 * s;
  tube(m, line, 0.05, cord, { n: 3, caps: false });
  for (let i = 1; i < n; i += Math.max(1, Math.round((every * n) / l))) {
    const [p, q] = [line[i], line[i + 1]],
      d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1,
      [nx, nz] = [-(q[2] - p[2]) / d, (q[0] - p[0]) / d],
      tint = [0xff6f98, 0xfff2e4, 0xffa9bd][i % 3];
    for (const e of [-1, 1]) {
      const [a, f, g]: P[] = [[p[0], p[1] + 0.07, p[2]], [p[0] + nx * e * w * 1.25 + (nz * w) / 1.6, p[1] + 0.08, p[2] + nz * e * w * 1.25 - (nx * w) / 1.6], [p[0] + nx * e * w * 1.25 - (nz * w) / 1.6, p[1] + 0.08, p[2] + nz * e * w * 1.25 + (nx * w) / 1.6]];
      m.tri(a, f, g, { ...silk, tint, solid: false, double: true, glow: 0.4 });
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
    I = 9,
    A = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1],
    face = (p: P, q: P, r: P, u: P, coat: Coat) => m.quad(p, q, r, u, coat);
  for (let i = 0; i < I; i++)
    for (let j = 0; j < A.length - 1; j++) {
      const [t0, t1] = [i / I, (i + 1) / I];
      face(at(t0, A[j + 1]), at(t1, A[j + 1]), at(t1, A[j]), at(t0, A[j]), { ...silk, tint: (i + j) % 2 ? tint : (j % 2 ? 0xffa4b8 : 0xff8cac), glow: 0.3 });
    }
  // Its front, over the edge.
  for (let j = 0; j < A.length - 1; j++) {
    const [p, q] = [at(1, A[j]), at(1, A[j + 1])];
    face([p[0] - dir * 0.7, 0.02, p[2]], p, q, [q[0] - dir * 0.7, 0.02, q[2]], { ...silk, tint: 0xf0668e, glow: 0.2, double: true });
  }
  // A nose, that has slipped over the edge as noses do.
  const n0 = at(1, 0);
  for (const s of [-1, 1]) {
    m.tri(...((s * dir > 0 ? [n0, [n0[0] + dir * 1.15, n0[1] - 0.95, n0[2]], [n0[0] - dir * 0.05, n0[1] - 0.5, n0[2] + s * 1.5]] : [n0, [n0[0] - dir * 0.05, n0[1] - 0.5, n0[2] + s * 1.5], [n0[0] + dir * 1.15, n0[1] - 0.95, n0[2]]]) as [P, P, P]), { ...silk, tint: 0xffb3c4, solid: false, double: true, glow: 0.3 });
    m.tri([n0[0] + dir * 1.15, n0[1] - 0.95, n0[2]], [n0[0] - dir * 0.05, n0[1] - 0.5, n0[2] + s * 1.5], [n0[0] - dir * 0.3, n0[1] - 1.5, n0[2]], { ...silk, tint: 0xe0587e, solid: false, double: true, glow: 0.2 });
  }
  // Its canes: down its back, and folded along its sides.
  const run = (p: (t: number) => P, n: number, r: number, coat: Coat) => tube(m, Array.from({ length: n + 1 }, (_, i) => p(i / n)), r, coat, { n: 4, caps: false });
  run((t) => at(t * 0.98 + 0.02, 0, 0.03), 10, 0.1, cane);
  for (const s of [-1, 1]) {
    run((t) => at(0.06 + t * 0.9, s * (0.34 + 0.16 * Math.sin(t * Math.PI)), 0.05), 8, 0.09, cane);
    run((t) => at(0.06 + t * 0.44, s * (0.36 + 0.5 * t), 0.05), 6, 0.09, cane);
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
    red: Coat = { tex: 'limewood', tint: 0xf09078, solid: 'wood', cell: 99 };
  m.at(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) {
      const X = s * 1.25,
        rim = Array.from({ length: 17 }, (_, i): P => [X, Y + Math.sin((i / 8) * Math.PI) * R, Math.cos((i / 8) * Math.PI) * R]);
      tube(m, rim, 0.15, red, { n: 6, caps: false });
      for (let i = 0; i < 4; i++) {
        const a = 0.35 + (i * Math.PI) / 4;
        m.bar([X, Y - Math.sin(a) * R, -Math.cos(a) * R], [X, Y + Math.sin(a) * R, Math.cos(a) * R], 0.1, { ...red, tint: 0xf0b088 }, 5);
      }
    }
    m.bar([-1.75, Y, 0], [1.75, Y, 0], 0.17, { ...red, tint: 0xf0b088 }, 7);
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
      m.box(x, 0, 0.75, 1.7, h, 1.36, brick, 'b');
      m.box(x, h, 0.75, 2, 0.3, 1.5, { ...brick, tint: 0x8c7468, cell: 99 });
      for (const e of s < 0 ? [-0.5, 0.1, 0.62] : [-0.4, 0.4]) turned(m, x + e, h + 0.28, 0.75 + e * 0.2, [[0, 0.24], [0.5, 0.17], [0.86 + e * 0.3, 0.19], [0.94 + e * 0.3, 0.26]], 6, { tex: 'ruinbrick', tint: 0xe8a27c, solid: false, cell: 99 }, { caps: 'top' });
    }
    // The slate: propped, one end higher.
    beam(m, [-w - 0.6, q.high + 0.62, 0.8], [w + 0.7, q.high + 0.28, 0.8], 1.9, 0.2, { ...slates, cell: 3 });
    m.zone('shelter', 0, 0, 1, q.wide + 1, q.high + 1, 2);
    c.lamp(m, r, w + 0.2, q.high - 0.5, 1.5, { kind: 'wall', color: k.hue.glow, reach: 9, power: 1.3 });
  });
}

/** 56 x 28 x 72. */
export function field(m: Mason, r: Kit) {
  flues(m, r, 'kr-8');
  flues(m, r, 'kr-9');
  // The hill.
  const X = [-27.95, -24, -20, -16, -12, -9, -5, -1, 3, 7, 12, 17, 22.5, 28],
    S = [0, 0.14, 0.3, 0.48, 0.66, 0.84, 1],
    s: Coat = { ...slates, tint: 0xd4e0ff, cell: 4 },
    rows = [...S.map((t) => X.map((x): P => { const z = mix(foot(x), -12, t); return [x, Math.max(t ? 0.1 : 0, hill(x, z)) - (t ? 0 : 0.06), z]; })), ...[-20, -28, -35.9].map((z) => X.map((x): P => [x, hill(x, z), z]))];
  scales(m, rows, s, { thick: 0.5, under: false, edge: { ...slates, tint: 0x7c8598 } });
  k.ridge(m, [RIDGE, hill(RIDGE, -35) + 0.2, -35.6], [RIDGE, hill(RIDGE, -13) + 0.2, -13], 0.8);
  // The shelf, whole in the west; then the break; then what is left of it before the Roost's door.
  slab(m, -28, 10.4, 1, 36, 0, lead, { open: 'nsw' });
  slab(m, 9.2, 22.4, 28, 36, 0, lead, { open: 'se' });

  // Two at the break. What each lies on is the edge.
  loaf(m, -1.4, 24.6, 1, 0xff7fa6);
  loaf(m, 11.7, 28.4, -1, 0xff93ae);
  tailed(m, [[-7.9, 0.1, 24.6], [-9.6, 0.08, 26.6], [-6.4, 0.08, 29.6], [-2, 0.08, 29.4], [0.8, 0.1, 30.2], [5, -0.9, 31.2], [9.4, 0.1, 32], [12.6, 0.08, 33.2], [18.4, 0.08, 33], [19.8, 0.08, 29.8], [18.2, 0.1, 28.4]], 5, 1.7);
  // The rest of them, on the hill, all with their noses down it.
  const lie = (x: number, z: number, yaw: number, q: number, tint: number, tail: [number, number][]) => sleeper(m, x, z, yaw, q, hill, { tint, tail: tail.map(([a, e]): P => [a, hill(a, e) + 0.1, e]) });
  lie(-15.6, 12.6, -0.75, 4.8, 0xff7fa6, [[-8.6, 7.4], [-9.4, 11], [-5.6, 13.6], [-6.6, 17.4], [-10, 18.4]]);
  lie(-20.6, -1.6, 0.3, 4.2, 0xf86f98, [[-23, -9.6], [-20.4, -12], [-22.4, -15]]);
  lie(-9, -2.6, -0.3, 5, 0xff95b0, [[-5.6, -12.4], [-8.4, -15], [-5.4, -18]]);
  lie(1.6, 5.4, 0.2, 4.2, 0xf86f98, [[-0.4, -3.4], [2.8, -5.8], [0.6, -9]]);
  lie(15, 2, -0.5, 4.8, 0xff86a8, [[20, -5.6], [17.4, -8.8], [20.6, -12]]);

  // For whoever has a line: a ring over the break, on a bent spar.
  ring(r, 5, 8.6, 27);
  const spar = spline([[2.4, 0.2, 17.6], [1.6, 5.4, 19.2], [2.4, 8.8, 22.8], [5, 9.4, 27]], 9);
  tube(m, spar, (t) => 0.36 - 0.2 * t, { ...timber, cell: 99 }, { n: 7 });
  m.box(2.4, 0, 17.2, 1.6, 0.5, 1.6, { ...iron, cell: 99 }, 'b');
  b.cable(m, spar[7], [-6, 0.2, 19], { r: 0.06, sag: 0.3, bare: 'ab', hold: false, coat: bears.rope });
  // Chimneys that grow out of the slates, each its own way.
  const pot = (x: number, z: number, h: number, w: number, lean: number) => {
    const y = hill(x, z);
    beam(m, [x, y - 0.8, z], [x + lean, y + h, z], w, w * 0.8, { tex: 'ruinbrick', tint: 0xb89080, solid: 'stone', cell: 3 });
    for (const e of [-0.28, 0.28]) turned(m, x + lean + e * w, y + h - 0.05, z, [[0, 0.24], [0.7, 0.18], [0.8, 0.26]], 6, { tex: 'ruinbrick', tint: 0xe8a27c, solid: false, cell: 99 }, { caps: 'top' });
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
  const ny = hill(20, -25) - 0.35;
  k.nest(m, 20, ny, -25, 4.4, { h: 0.8 });
  m.lamp(20, ny + 3, -24, 0xffd8b0, 11, 1.4);
  r.halo(20, ny + 1.4, -25, 0xffd8c0, 3.4, 0.22);
  rod(m, r, RIDGE, hill(RIDGE, -20), -20, 8);
  // Somebody let go of it, once.
  reel(m, 21.8, 24.6, 0.5);
  // Its end lies where one lands who has come by the ring, and shows the way round the back of the sleeper: past the reel, and out by the door.
  const string: Coat = { ...cord, tint: 0xfff4dc, glow: 0.3 };
  tube(m, spline([[9.7, -0.9, 23.5], [10, 0.09, 23.7], [11.6, 0.09, 24.1], [13.4, 0.09, 23.5], [15.6, 0.09, 24.2], [17.8, 0.09, 24], [19.4, 0.09, 25], [20.4, 0.4, 25.6], [21, 1.05, 25.2]], 22), 0.1, string, { n: 5, caps: false });
  tube(m, spline([[21.2, 0.9, 25.4], [20.3, 0.12, 26.8], [20.9, 0.09, 29], [19.9, 0.09, 31.2], [17.4, 0.09, 32.7], [15.7, 0.09, 34.4], [15.2, 0.09, 35.9]], 16), 0.1, string, { n: 5, caps: false });
  // Slates it has shed, along the foot of the hill.
  const q = chance(m, 0, 0, 14, 61);
  for (let i = 0; i < 12; i++) {
    const x = -24 + q() * 22,
      z = foot(x) + 0.5 + q() * 2.4;
    m.at(x, 0.02 + i * 0.013, z, q() * 6, () => m.box(0, 0, 0, 0.7, 0.07, 0.5, { ...slates, tint: 0x9aa6c0, cell: 99 }, 'b'));
  }
  for (const [x, z, yaw] of [[-25, 5, 0.3], [6, -4, 2.4], [-22, 27, 1], [12, -14, 4]] as const) r.mark('kite', x, z > 14 ? 0.1 : hill(x, z) + 0.1, z, yaw);
  r.mark('chick', 20, ny + 0.65, -25);
  r.mark('lint', 24.6, hill(24.6, -30) + 0.1, -30);
  m.lamp(0, 14, 20, 0xe0e8f0, 34, 0.6);
}
