/**
 * The Dripping Stair: the stairwell of a house for somebody twenty times her size. Papered walls that go up into daylight, flat where the window is
 * and round everywhere else; a stair that goes up along them once and a third, round an open well that lies towards the glass; and a red runner that has
 * slid down off its third flight, since somebody took the rods, and stands on its edge on the landing below. docs/underloom/score/thrums.md, 3.
 *
 * Along the stair everything is said in `t`, metres walked up it from the foot, and `q`, metres from the edge of the well.
 */
import { Hollow, bent, half, through, type P2 } from '../../hollow';
import { hawser } from './knot';
import { blend, picture } from './dress';
import { loft } from './comb';
import { steps } from './cloth';
import { c, k, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';

const RED = 0xc4503c,
  CREAM = 0xf0cfa0,
  DAY = 0xf2cc8c,
  /** What the day doesn't get to: the ceiling, and the undersides of the last flight. */
  SHADE = 0x7c5c54,
  /** Painted wood: what frames, skirtings and newels are. */
  white: Coat = { tex: 'roving', tint: 0xf2e2c8, solid: 'wood', cell: 2 },
  pale = white,
  /** The same in the full sun by the top of the window, where white would be only glare. */
  sunlit: Coat = { ...white, tint: 0x94807a },
  tread: Coat = { tex: 'plank', tint: 0xc0a48c, solid: 'wood', cell: 1.6 },
  RISE = 1.7,
  RUN = 2.8,
  /** Treads in a flight; the last is the edge of the landing. */
  N = 5,
  THICK = 0.62,
  /** How wide the runner is, and what it is woven of from border to border. */
  WIDE = 2.9,
  WEAVE: [from: number, to: number, tint: number][] = [[0, 0.07, RED], [0.07, 0.12, CREAM], [0.12, 0.88, RED], [0.88, 0.93, CREAM], [0.93, 1, RED]],
  /** Where the sheet called 'plank' has its joints, of its 128 dots. */
  JOINTS = [0, 15, 28, 45, 59, 71, 87, 100, 115, 128];
/** The window, along the east wall from north to south and up: its foot, where its head begins to be round, and how far across it is. */
const PANE = { x: 1.2, half: 9, foot: 3.2, spring: 25.6 };

/* ---------- the plan ---------- */

const EAST = 12.3,
  R = 13.05,
  arc = (x: number, z: number, r: number, n: number) => Array.from({ length: n + 1 }, (_, i): [number, number] => [x - Math.sin((i / n) * Math.PI) * r, z + Math.cos((i / n) * Math.PI) * r]),
  /** The walls. In the north east they are cut short: the way to th-3 goes round behind there. */
  WALL = bent([...arc(0, 0, R, 24), [4.2, -R, 7], [EAST, -9, 1.2], [EAST, R, 2.2]]),
  /** The well, off the middle: seven metres of landing in the west, four of stair in front of the glass. */
  WELL = bent([...arc(0.8, 0.8, 6.6, 16), [4.4, -5.8, 5], [8.1, -3.4, 3], [8.1, 7.4, 3.5]]);
/** A place on the stair: the edge of the well there, which way is out to the wall, and how far. */
interface Cut {
  t: number;
  x: number;
  z: number;
  ox: number;
  oz: number;
  wide: number;
}
/** All the way up, a step every few centimetres. It begins in front of the window and goes north. */
const WAY: Cut[] = (() => {
  const out: Cut[] = [],
    q = WELL.near(8.1, 4.6),
    from = WELL.dots[q.i].s + q.along;
  let t = 0,
    last: P2 | null = null;
  for (let s = 0; s < WELL.long * 1.6; s += 0.1) {
    const p = WELL.at(from - s);
    // Softly round its corners: which way is out, taken over a few metres.
    let [ox, oz] = [0, 0];
    for (let i = -8; i <= 8; i++) {
      const a = WELL.at(from - s + i * 0.25);
      ox -= a.nx;
      oz -= a.nz;
    }
    const l = Math.hypot(ox, oz);
    [ox, oz] = [ox / l, oz / l];
    let wide = 0;
    for (let i = 0; i < 40; i++) {
      const { d } = WALL.near(p.x + ox * wide, p.z + oz * wide);
      if (d < 0.004) break;
      wide += d;
    }
    const mid: P2 = [p.x + (ox * wide) / 2, p.z + (oz * wide) / 2];
    if (last) t += Math.hypot(mid[0] - last[0], mid[1] - last[1]);
    last = mid;
    out.push({ t, x: p.x, z: p.z, ox, oz, wide });
  }
  return out;
})();
const cutAt = (t: number): Cut => {
  let [a, b] = [0, WAY.length - 1];
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (WAY[m].t <= t) a = m;
    else b = m;
  }
  // Before the foot of it things go on as they were heading.
  const [p, q] = t < 0 ? [WAY[0], WAY[10]] : [WAY[a], WAY[b]],
    f = (t - p.t) / (q.t - p.t || 1),
    on = (u: number, v: number) => u + (v - u) * f;
  return { t, x: on(p.x, q.x), z: on(p.z, q.z), ox: on(p.ox, q.ox), oz: on(p.oz, q.oz), wide: on(p.wide, q.wide) };
};
/** `t` metres up the stair, `q` metres from the well (less than 0: from the wall; 'mid': the middle), at a height. */
export const up = (t: number, q: number | 'mid', y: number): P => {
  const e = cutAt(t),
    d = q === 'mid' ? e.wide / 2 : q < 0 ? e.wide + q : q;
  return [e.x + e.ox * d, y, e.z + e.oz * d];
};
/** Where each flight begins, and the landing at its head. */
const FLIGHTS = [
    { t: 0, y: 0 },
    { t: 19, y: 8.5 },
    { t: 41.5, y: 17 },
    { t: 62.2, y: 25.5 },
  ],
  LANDINGS = FLIGHTS.map(({ t, y }, i) => ({ t0: t + (N - 1) * RUN - 0.15, t1: FLIGHTS[i + 1]?.t ?? 90, y: y + N * RISE }));

/** Where the wall is paper, and how much of it has gone into the light by then. */
const papered = (y: number, tint = 0xf6e6cc): [number, number] => {
  const t = Math.min(1, Math.max(0, (y - 17) / 18)) ** 1.3;
  // Past the head of the window it goes into the shade of the ceiling again.
  const dim = Math.min(1, Math.max(0, (y - 27) / 11));
  return [blend(blend(tint, DAY, t), SHADE, dim * 0.75), t * 1.1 * (1 - dim) + dim * 0.12];
};

/* ---------- what the stair is made of ---------- */

type Four = [P, P, P, P];
/** A quad that looks towards a direction, whichever way round its corners were given. */
function seen(m: Mason, [a, b, d, e]: Four, to: P, coat: Coat, uv?: [number, number][]) {
  const u = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
    v = [e[0] - b[0], e[1] - b[1], e[2] - b[2]],
    n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * to[0] + n[1] * to[1] + n[2] * to[2] >= 0) m.quad(a, b, d, e, coat, uv);
  else m.quad(b, a, e, d, coat, uv && [uv[1], uv[0], uv[3], uv[2]]);
}
/** Which way is up the stair, there. */
const ahead = (t: number, s = 1): P => {
  const [a, b] = [up(t - 0.05, 'mid', 0), up(t + 0.05, 'mid', 0)];
  return [(b[0] - a[0]) * s, 0, (b[2] - a[2]) * s];
};
/** What a joiner's plane leaves along an edge, from the top down: how far out, and how far below the top. */
type Line = readonly (readonly [out: number, down: number])[];
const NOSE: Line = [[0, 0], [0.13, 0.012], [0.19, 0.06], [0.2, 0.11], [0.17, 0.17], [0.1, 0.2]],
  /** Under a nose: hollow, flat, a bead, and in again. */
  HOLLOW: Line = [[0.1, 0.2], [0.09, 0.245], [0.035, 0.275], [0.01, 0.33], [0, 0.38], [0, 0.47], [0.045, 0.5], [0.045, 0.555], [-0.02, 0.575], [-0.02, 0.62]];
/** Under a landing: a frame to stand on, a hollow, a flat board, a lip, and back up behind it. */
const FRAME: Line = [[-0.02, 0.62], [-0.3, 0.65], [-0.3, 0.74], [-0.24, 0.78], [-0.24, 1.3], [-0.15, 1.35], [-0.15, 1.5], [-0.42, 1.52], [-0.42, 0.62]],
  /** On top of a skirting, and at its foot. */
  RAIL: Line = [[0, 0], [0.32, 0], [0.36, 0.04], [0.36, 0.11], [0.27, 0.17], [0.22, 0.25]],
  PLINTH: Line = [[0.16, 0], [0.24, 0.05], [0.29, 0.12], [0.29, 0.42]];
/** A moulding along a path that lies level: `out(i)` is the way it faces on the piece before point i. It meets itself at the corners. */
function sweep(m: Mason, path: P[], out: (i: number) => [x: number, z: number], line: Line, coat: Coat) {
  const n = path.map((_, i) => out(Math.max(1, i))),
    // At a corner, half way between the two, and longer.
    way = path.map((_, i): [number, number] => {
      const [a, b] = [n[i], n[Math.min(path.length - 1, i + 1)]],
        k = 1 + a[0] * b[0] + a[1] * b[1];
      return k < 0.2 ? a : [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
    }),
    put = (i: number, [o, d]: Line[number]): P => [path[i][0] + way[i][0] * o, path[i][1] - d, path[i][2] + way[i][1] * o];
  let long = 0;
  for (let i = 1; i < path.length; i++) {
    const e = long + c.dist(path[i - 1], path[i]);
    let v = 0;
    for (let j = 1; j < line.length; j++) {
      const [p, q] = [line[j - 1], line[j]],
        [o, d] = [q[0] - p[0], q[1] - p[1]],
        w = v + Math.hypot(o, d);
      // What lies hollow never gets washed.
      seen(m, [put(i - 1, q), put(i, q), put(i, p), put(i - 1, p)], [n[i][0] * d, o, n[i][1] * d], { ...coat, solid: false, cell: 3.3, tint: c.shade(coat.tint!, o < -0.02 && q[1] > 0.2 ? 0.76 : 1) }, [[long / 3, w / 3], [e / 3, w / 3], [e / 3, v / 3], [long / 3, v / 3]]);
      v = w;
    }
    long = e;
  }
}
/** Round what lies over the well between t0 and t1: from the wall along its front, along the well, and back to the wall. */
function round(m: Mason, t0: number, t1: number, y: number, lines: [Line, Coat][]) {
  const n = Math.max(1, Math.ceil((t1 - t0) / 0.7)),
    path = [up(t0, -0.01, y), ...Array.from({ length: n + 1 }, (_, i) => up(t0 + ((t1 - t0) * i) / n, 0, y)), up(t1, -0.01, y)],
    [a, b] = [ahead(t0, -1), ahead(t1)],
    out = (i: number): [number, number] => {
      const [p, q] = [path[i - 1], path[i]],
        l = Math.hypot(q[0] - p[0], q[2] - p[2]),
        o: [number, number] = [(q[2] - p[2]) / l, (p[0] - q[0]) / l],
        e = cutAt(t0 + ((t1 - t0) * (i - 1.5)) / n),
        to = i === 1 ? a : i === path.length - 1 ? b : [-e.ox, 0, -e.oz];
      return o[0] * to[0] + o[1] * to[2] < 0 ? [-o[0], -o[1]] : o;
    };
  for (const [line, coat] of lines) sweep(m, path, out, line, coat);
}
/**
 * Boards from the edge of the well to the wall, from t0 to t1, each cut as a wedge where the stair turns, as a joiner cuts them, and a moulding round them.
 * One board is one board of the sheet: its joints run with it, and nothing has to fit.
 */
function deck(m: Mason, t0: number, t1: number, y: number, coat: Coat, frame = false) {
  const lo = y - THICK,
    out = (t: number, y: number) => up(t, cutAt(t).wide + 0.15, y),
    mid = cutAt((t0 + t1) / 2).wide / 2,
    long = c.dist(up(t0, mid, 0), up((t0 + t1) / 2, mid, 0)) + c.dist(up((t0 + t1) / 2, mid, 0), up(t1, mid, 0)),
    n = Math.max(1, Math.round((long * 1.15) / 0.62)),
    under = c.shade(tread.tint!, 0.9),
    luck = (i: number) => Math.abs(Math.sin(t0 * 7.3 + y * 1.7 + i * 12.9) * 4375.85) % 1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n],
      e = cutAt(a),
      j = Math.floor(luck(i) * 9) % 9,
      [u0, u1] = [JOINTS[j] / 128, JOINTS[j + 1] / 128],
      [v0, v1] = [luck(i + 50), luck(i + 50) + e.wide / 5];
    seen(m, [up(a, 0, y), out(a, y), out(b, y), up(b, 0, y)], [0, 1, 0], { ...tread, tint: c.shade(tread.tint!, 0.94 + luck(i + 90) * 0.1) }, [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]);
    seen(m, [up(a, 0, lo), out(a, lo), out(b, lo), up(b, 0, lo)], [0, -1, 0], { ...tread, tint: under, cell: 3.3 }, [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]);
    seen(m, [up(a, 0.04, lo), up(b, 0.04, lo), up(b, 0.04, y), up(a, 0.04, y)], [-e.ox, 0, -e.oz], coat);
  }
  for (const [t, s] of [[t0, -1], [t1, 1]]) seen(m, [up(t - s * 0.04, 0, lo), out(t - s * 0.04, lo), out(t - s * 0.04, y), up(t - s * 0.04, 0, y)], ahead(t, s), coat);
  round(m, t0, t1, y, [[NOSE, { ...tread, tex: 'roving', tint: c.shade(tread.tint!, 0.92) }], [HOLLOW, coat], ...(frame ? [[FRAME, coat] as [Line, Coat]] : [])]);
}
/** The runner between rows. `both`: it stands free, and one can lean on it. */
function runner(m: Mason, rows: c.Row[], o: { both?: boolean; to?: P; glow?: (i: number) => number } = {}) {
  c.strip(m, rows, WEAVE.map(([a, b, tint]) => [a, b, { tex: 'rag', tint, solid: o.both ? 'cloth' : false, cell: 1.6, glow: 0.12, double: o.both }]), o);
}
/** The runner has a line of its own up the stair: the middle of it, but it takes the corners more gently than the walls do. */
const LANE = WAY.map((e) => {
    let [x, z, n] = [0, 0, 0];
    for (const f of WAY) {
      const k = 1 - ((f.t - e.t) / 3.6) ** 2;
      if (k <= 0) continue;
      x += (f.x + (f.ox * f.wide) / 2) * k;
      z += (f.z + (f.oz * f.wide) / 2) * k;
      n += k;
    }
    return (x / n - e.x) * e.ox + (z / n - e.z) * e.oz;
  }),
  lane = (t: number) => {
    const i = Math.max(1, WAY.findIndex((e) => e.t >= t)),
      [p, q] = [WAY[i - 1], WAY[i]];
    return t <= 0 ? LANE[0] : LANE[i - 1] + (LANE[i] - LANE[i - 1]) * ((t - p.t) / (q.t - p.t || 1));
  },
  /** Across it as the treads lie, and so a little wider where it runs aslant over one: its edges stay even. */
  row = (t: number, y: number): c.Row => {
    const e = cutAt(t),
      [a, b] = [up(t - 0.3, lane(t - 0.3), 0), up(t + 0.3, lane(t + 0.3), 0)],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]),
      half = WIDE / 2 / Math.max(0.75, Math.abs((b[0] - a[0]) * e.oz - (b[2] - a[2]) * e.ox) / l);
    return [up(t, lane(t) - half, y), up(t, lane(t) + half, y)];
  },
  rows = (t0: number, t1: number, y: number) => {
    const n = Math.max(1, Math.ceil(Math.abs(t1 - t0) / 0.45));
    return Array.from({ length: n + 1 }, (_, i) => row(t0 + ((t1 - t0) * i) / n, y));
  };
/** What holds up the end of a tread, sawn out to a pattern: flat, 0.3 thick, from the bearer at x out to `long`, along x. */
function bracket(m: Mason, x: number, y: number, z: number, long: number, coat: Coat) {
  const s = Math.sign(long),
    l = Math.abs(long),
    // Down from its outer end, in two hollows with a nose between them.
    edge: [number, number][] = [[1, 0], [1, 0.1], [0.94, 0.17], [0.8, 0.2], [0.66, 0.27], [0.58, 0.4], [0.5, 0.44], [0.4, 0.45], [0.28, 0.52], [0.16, 0.7], [0.08, 0.92], [0, 1]],
    at = ([u, v]: readonly [number, number], q: number): P => [x + s * u * l, y - v * 0.85, z + q * 0.13],
    c0: Coat = { ...coat, solid: false, cell: 2 };
  for (let i = 1; i < edge.length; i++) {
    const [p, q] = [edge[i - 1], edge[i]];
    for (const f of [-1, 1]) {
      const four = [at([p[0], 0], f), at(p, f), at(q, f), at([q[0], 0], f)] as const;
      if (f * s > 0) m.quad(four[0], four[3], four[2], four[1], c0);
      else m.quad(...four, c0);
    }
    if (s > 0) m.quad(at(p, 1), at(q, 1), at(q, -1), at(p, -1), { ...c0, tint: c.shade(coat.tint!, 0.86) });
    else m.quad(at(p, -1), at(q, -1), at(q, 1), at(p, 1), { ...c0, tint: c.shade(coat.tint!, 0.86) });
  }
}
/**
 * Panelling on a wall, in its own frame: x0 to x1 and y0 to y1 on what stands at z. Rails, stiles, and in every opening a field that is
 * raised in the middle. Nothing one could knock against.
 */
function panels(m: Mason, x0: number, x1: number, y0: number, y1: number, z: number, coat: Coat, o: { wide?: number; rail?: number; foot?: number } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / (o.wide ?? 2.1))),
    step = (x1 - x0) / n,
    b = o.rail ?? 0.3,
    low = y0 + (o.foot ?? b),
    high = y1 - b,
    g: Coat = { ...coat, solid: false, foot: 0, cell: 1.6 },
    [sunk, lit, worn] = [c.shade(coat.tint!, 0.62), c.shade(coat.tint!, 1.04), c.shade(coat.tint!, 0.84)],
    front = (a: number, p: number, e: number, q: number, k: Coat) => m.quad([a, p, z + 0.06], [e, p, z + 0.06], [e, q, z + 0.06], [a, q, z + 0.06], k);
  front(x0, y0, x1, low, { ...g, tint: worn });
  front(x0, high, x1, y1, g);
  for (let i = 0; i <= n; i++) {
    const mid = x0 + i * step;
    front(Math.max(x0, mid - b / 2), low, Math.min(x1, mid + b / 2), high, g);
  }
  for (const [x, s] of [[x0, -1], [x1, 1]]) m.quad([x, y0, z + (s > 0 ? 0.06 : 0)], [x, y0, z + (s > 0 ? 0 : 0.06)], [x, y1, z + (s > 0 ? 0 : 0.06)], [x, y1, z + (s > 0 ? 0.06 : 0)], g);
  for (let i = 0; i < n; i++) {
    const [a, e] = [x0 + i * step + b / 2, x0 + (i + 1) * step - b / 2],
      ring = (q: number, h: number): P[] => [[a + q, low + q, z + h], [e - q, low + q, z + h], [e - q, high - q, z + h], [a + q, high - q, z + h]],
      // Its four edges: in from the frame, along the ground, and up to the field.
      steps: [number, number, number][] = [[0, 0.06, 1], [0.05, 0.005, 0.62], [0.09, 0.005, 1], [0.24, 0.05, 1]];
    for (let j = 1; j < steps.length; j++) {
      const [p, q] = [ring(steps[j - 1][0], steps[j - 1][1]), ring(steps[j][0], steps[j][1])];
      for (let f = 0; f < 4; f++) {
        const f1 = (f + 1) % 4;
        // The upper edges are in the shade of the frame, the lower ones catch the light and the dust.
        m.quad(p[f], p[f1], q[f1], q[f], { ...g, cell: 3, tint: j === 2 ? sunk : j === 1 ? c.shade(coat.tint!, f === 2 ? 0.7 : 0.82) : f === 0 ? c.shade(coat.tint!, 0.78) : f === 2 ? lit : c.shade(coat.tint!, 0.92) });
      }
    }
    const f = ring(0.24, 0.05);
    m.quad(f[0], f[1], f[2], f[3], { ...g, tint: c.shade(coat.tint!, 0.97) });
  }
}
/** One flight, with nothing between its treads but the day: thick boards on two bearers that run underneath, and the runner over their noses. */
function flight(m: Mason, i: number, o: { skip?: number[]; bare?: boolean; coat?: Coat } = {}) {
  const { t, y } = FLIGHTS[i],
    coat = o.coat ?? white,
    // The bearer towards the well. Where one looks past it at the window from the landing below it keeps back.
    near = o.bare ? 0.42 : 0.24;
  for (let j = 0; j < N; j++) {
    if (o.skip?.includes(j)) continue;
    const top = y + (j + 1) * RISE,
      [a, b] = [t + j * RUN - 0.15, t + (j + 1) * RUN],
      e = cutAt(a),
      [p, q] = [up(a + 0.2, 0.1, top - RISE), up(a + 0.2, -0.1, top - RISE)],
      mid = c.mixP(p, q, 0.5);
    if (j < N - 1) deck(m, a, b + 0.15, top, coat);
    // What keeps one from putting a foot through is there all the same.
    m.at(mid[0], mid[1], mid[2], Math.atan2(-e.oz, e.ox), () => m.clip(0, 0, 0, c.dist(p, q), RISE - THICK, 0.24, 'wood'));
    if (o.bare) {
      // The eyes the rods went through.
      for (const s of [-1, 1]) {
        const [x, h, z] = up(a - 0.02, lane(a) + (s * WIDE) / 2, top - 0.42);
        c.turned(m, x, h, z, [[0, 0.05], [0.05, 0.14], [0.14, 0.14], [0.2, 0.05]], 7, c.deco({ tex: 'iron', tint: 0xc09a50 }));
      }
      continue;
    }
    // Over the nose, and down in front of it.
    const front = ahead(a, -0.24 / Math.hypot(...ahead(a))),
      [l, r] = row(a, top + 0.05).map((p): P => [p[0] + front[0], p[1], p[2] + front[2]]) as c.Row,
      drop = (p: P): P => [p[0], top - THICK - 0.03, p[2]];
    if (j < N - 1) runner(m, [[l, r], ...rows(a, b, top + 0.05)]);
    runner(m, [[drop(l), drop(r)], [l, r]], { to: front });
  }
  for (let j = 0; j < N; j++) {
    if (o.skip?.includes(j)) continue;
    // A bracket from the bearer to the end of every tread.
    const t1 = t + j * RUN + 0.9,
      e = cutAt(t1),
      [x, h, z] = up(t1, e.wide * near - 0.2, y + (j + 1) * RISE - THICK);
    m.at(x, h, z, Math.atan2(e.oz, -e.ox), () => bracket(m, 0, 0, 0, e.wide * near - 0.25, coat));
  }
  for (const s of [near, 0.76]) {
    const at = (j: number) => up(t + j * RUN, cutAt(t + j * RUN).wide * s, y + j * RISE - THICK - 0.35);
    for (let j = 0; j < N; j++) c.beam(m, at(i || j ? j : 0.75), at(j + 1), 0.45, 0.7, { ...coat, cell: 2.5 });
  }
}
/** Wainscot along the wall, from t0 to t1, standing on a height: panels where it runs straight enough, plain boards round the corners, a plinth and a rail. */
function wainscot(m: Mason, t0: number, t1: number, y: number, h: number, open: (x: number, z: number) => boolean) {
  const s: number[] = [];
  for (let t = t0; t <= t1 + 0.01; t += 0.5) {
    const [x, , z] = up(t, 'mid', 0),
      e = cutAt(t),
      q = WALL.near(x + (e.ox * e.wide) / 2, z + (e.oz * e.wide) / 2),
      at = WALL.dots[q.i].s + q.along,
      was = s.at(-1) ?? at;
    // The same way round as the stair, over the place where the wall begins.
    s.push(was + ((((at - was) % WALL.long) + WALL.long * 1.5) % WALL.long) - WALL.long / 2);
  }
  const [from, to] = [Math.min(s[0], s.at(-1)!), Math.max(s[0], s.at(-1)!)],
    n = Math.max(1, Math.round((to - from) / 2.2)),
    step = (to - from) / n,
    board: Coat = { ...white, solid: false },
    turned = (a: number, b: number) => {
      const [p, q] = [WALL.at(a), WALL.at(b)];
      return p.nx * q.nx + p.nz * q.nz;
    };
  let run: number[] = [];
  const done = () => {
    if (run.length > 1) {
      const at = (h: number) => run.map((s): P => ((p) => [p.x, h, p.z])(WALL.at(s))),
        out = (i: number): [number, number] => ((p) => [p.nx, p.nz])(WALL.at((run[i - 1] + run[i]) / 2));
      sweep(m, at(y + h + 0.25), out, RAIL, board);
      sweep(m, at(y + 0.42), out, PLINTH, { ...board, tint: c.shade(white.tint!, 0.86) });
    }
    run = [];
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + step * i, from + step * (i + 1)],
      free = [0, 0.25, 0.5, 0.75, 1].every((f) => ((p) => !open(p.x - p.nx * 0.4, p.z - p.nz * 0.4))(WALL.at(a + step * f)));
    if (!free) {
      // As near to an opening as there is a wall: plain boards up to its casing.
      for (let k = 0; k < 4; k++) {
        const [u, v] = [a + (step * k) / 4, a + (step * (k + 1)) / 4];
        if (![0, 0.5, 1].every((f) => ((p) => !open(p.x - p.nx * 0.4, p.z - p.nz * 0.4))(WALL.at(u + (v - u) * f)))) {
          done();
          continue;
        }
        if (!run.length) run.push(u);
        run.push(v);
        const [p, q] = [WALL.at(u), WALL.at(v)],
          put = (e: typeof p, h: number): P => [e.x + e.nx * 0.18, h, e.z + e.nz * 0.18];
        seen(m, [put(p, y), put(q, y), put(q, y + h), put(p, y + h)], [p.nx, 0, p.nz], { ...board, tint: c.shade(white.tint!, 0.94) });
      }
      continue;
    }
    if (!run.length) run.push(a);
    for (let k = 1; k <= 4; k++) run.push(a + (step * k) / 4);
    if (turned(a, b) > 0.93 && turned(a, (a + b) / 2) > 0.97) {
      const [p, q] = [WALL.at(a), WALL.at(b)],
        w = Math.hypot(q.x - p.x, q.z - p.z);
      m.at((p.x + q.x) / 2, 0, (p.z + q.z) / 2, Math.atan2(p.nx + q.nx, p.nz + q.nz), () => panels(m, -w / 2, w / 2, y, y + h, 0.16, white, { wide: 2.2, foot: 0.62, rail: 0.28 }));
    } else
      for (let k = 0; k < 4; k++) {
        const [p, q] = [WALL.at(a + (step * k) / 4), WALL.at(a + (step * (k + 1)) / 4)],
          put = (e: typeof p, h: number): P => [e.x + e.nx * 0.22, h, e.z + e.nz * 0.22];
        seen(m, [put(p, y), put(q, y), put(q, y + h), put(p, y + h)], [p.nx, 0, p.nz], board);
      }
  }
  done();
}
/**
 * Round a way through the wall, whatever shape it has where it comes out: a casing, painted like the wainscot that runs up to it, on two blocks; and across
 * its foot a sill over the ends of both floors, trodden pale in the middle. (x, z) is near its middle, y its floor. One that is `up` in the wall has
 * no blocks to stand on: a board like a window's carries it, with an apron under that.
 */
function casing(m: Mason, x: number, y: number, z: number, open: (x: number, y: number, z: number) => boolean, up = false) {
  const near = WALL.near(x, z),
    mid = WALL.dots[near.i].s + near.along,
    hole = (s: number, h: number) => ((p) => open(p.x - p.nx * 0.12, y + h, p.z - p.nz * 0.12))(WALL.at(s)),
    N = 26,
    foot = 0.12,
    // From its middle outwards as far as it is open.
    rim = Array.from({ length: N + 1 }, (_, i): [s: number, h: number] => {
      const a = Math.PI * (1 - i / N),
        [dx, dy] = [Math.cos(a), Math.sin(a)];
      let [lo, hi] = [0, 6];
      for (let k = 0; k < 14; k++) {
        const q = (lo + hi) / 2;
        if (hole(mid + dx * q, foot + 1.2 * Math.min(1, dy * 4) + dy * q)) lo = q;
        else hi = q;
      }
      return [mid + dx * lo, foot + 1.2 * Math.min(1, dy * 4) + dy * lo];
    });
  rim[0][1] = rim[N][1] = 0;
  rim[0][0] = rim[1][0];
  rim[N][0] = rim[N - 1][0];
  const line: [out: number, off: number][] = [[-0.03, -0.12], [-0.03, 0.2], [0.05, 0.27], [0.32, 0.27], [0.4, 0.34], [0.52, 0.34], [0.56, 0.02]],
    out = rim.map((_, i): [number, number] => {
      const [a, b] = [rim[Math.max(0, i - 1)], rim[Math.min(N, i + 1)]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    }),
    put = (i: number, [o, d]: [number, number]): P => ((p): P => [p.x + p.nx * d, y + rim[i][1] + out[i][1] * o, p.z + p.nz * d])(WALL.at(rim[i][0] + out[i][0] * o)),
    n = WALL.at(mid),
    coat: Coat = { ...white, solid: false, cell: 3.3 };
  let long = 0;
  for (let i = 1; i <= N; i++) {
    const e = long + Math.hypot(rim[i][0] - rim[i - 1][0], rim[i][1] - rim[i - 1][1]);
    for (let j = 1; j < line.length; j++) {
      const [p, q] = [line[j - 1], line[j]],
        [g, w] = [q[1] - p[1], p[0] - q[0]];
      // The way each strip of it faces: away from the hole, or into it, and into the room.
      const f = [-out[i][0] * g, -out[i][1] * g];
      const r = [-n.nz, n.nx];
      const right = ((a, b) => Math.sign((b.x - a.x) * r[0] + (b.z - a.z) * r[1]) || 1)(WALL.at(mid - 0.2), WALL.at(mid + 0.2));
      seen(m, [put(i - 1, p), put(i, p), put(i, q), put(i - 1, q)], [f[0] * r[0] * right - n.nx * w, f[1], f[0] * r[1] * right - n.nz * w], { ...coat, tint: c.shade(white.tint!, j === 1 ? 0.62 : j === 4 ? 0.8 : 1) }, [[long / 3, j / 8], [e / 3, j / 8], [e / 3, (j + 1) / 8], [long / 3, (j + 1) / 8]]);
    }
    long = e;
  }
  if (up) {
    const [a, b] = [Math.min(rim[0][0], rim[N][0]) - 0.78, Math.max(rim[0][0], rim[N][0]) + 0.78],
      at = (k: number, d: number, h: number): P => ((p): P => [p.x + p.nx * d, y + h, p.z + p.nz * d])(WALL.at(c.mix(a, b, k / 8))),
      board: [d: number, h: number, shade: number, in_: number][] = [[-0.12, 0.03, 1, 0], [0.58, 0.03, 1.04, 0], [0.64, -0.05, 1, 0], [0.58, -0.17, 0.9, 0], [0.24, -0.19, 0.5, 0], [0.2, -0.62, 0.86, 0.02], [0.02, -0.7, 0.6, 0.02]];
    for (let k = 0; k < 8; k++)
      for (let j = 1; j < board.length; j++) {
        const [[d0, h0], [d1, h1, shade]] = [board[j - 1], board[j]];
        seen(m, [at(k, d0, h0), at(k + 1, d0, h0), at(k + 1, d1, h1), at(k, d1, h1)], [n.nx * (h0 - h1), d1 - d0, n.nz * (h0 - h1)], { ...coat, tint: c.shade(white.tint!, shade) });
      }
    for (const k of [0, 8]) {
      const e = WALL.at(k ? b : a),
        q = WALL.at(k ? b - 0.2 : a + 0.2),
        to: P = [e.x - q.x, 0, e.z - q.z];
      seen(m, [at(k, -0.05, 0.03), at(k, 0.58, 0.03), at(k, 0.58, -0.17), at(k, -0.05, -0.17)], to, { ...coat, tint: c.shade(white.tint!, 0.9) });
      seen(m, [at(k, -0.05, -0.17), at(k, 0.24, -0.19), at(k, 0.2, -0.62), at(k, -0.05, -0.62)], to, { ...coat, tint: c.shade(white.tint!, 0.8) });
    }
    return;
  }
  for (const [s, side] of [[rim[0][0], Math.sign(rim[0][0] - rim[N][0])], [rim[N][0], Math.sign(rim[N][0] - rim[0][0])]]) {
    const p = WALL.at(s + side * 0.27);
    m.at(p.x, y, p.z, Math.atan2(p.nx, p.nz), () => m.box(0, 0, 0.14, 0.68, 0.62, 0.52, { ...coat, tint: c.shade(white.tint!, 0.9), foot: 0.4 }, 'b'));
  }
  // The sill, in the two curves of the wall.
  const K = 10,
    [s0, s1] = [rim[0][0], rim[N][0]],
    at = (k: number, d: number, h: number): P => ((p): P => [p.x + p.nx * d, y + h, p.z + p.nz * d])(WALL.at(c.mix(s0, s1, k / K))),
    worn = (k: number) => c.shade(0xb09a88, 0.6 + 0.42 * Math.sin((k / K) * Math.PI));
  for (let k = 0; k < K; k++)
    for (const [d0, h0, d1, h1] of [[-0.42, 0.005, -0.34, 0.05], [-0.34, 0.05, 0.3, 0.05], [0.3, 0.05, 0.4, 0.005]] as const) {
      const four: Four = [at(k, d1, h1), at(k + 1, d1, h1), at(k + 1, d0, h0), at(k, d0, h0)];
      seen(m, four, [0, 1, 0], { ...tread, solid: false, cell: 99, tint: worn(k + 0.5) }, [[0.24 + d1 * 0.16, k * 0.14], [0.24 + d1 * 0.16, (k + 1) * 0.14], [0.24 + d0 * 0.16, (k + 1) * 0.14], [0.24 + d0 * 0.16, k * 0.14]]);
    }
}
/** Something on the wall, at the place of it nearest to x, z: x runs along it, y up, z out into the room. `kit` is for what asks for a wall by its name: 'n'. */
function onPaper(m: Mason, x: number, z: number, build: (kit: ShapeKit) => void, off = 0) {
  const n = WALL.near(x, z),
    q = WALL.at(WALL.dots[n.i].s + n.along);
  m.at(q.x + q.nx * off, 0, q.z + q.nz * off, Math.atan2(q.nx, q.nz), () => build({ w: 99, d: 1.2, doors: {} } as unknown as ShapeKit));
}

/** A post at a turn of the stair, with a ball on it as big as a cart. */
function newel(m: Mason, x: number, y0: number, y1: number, z: number, w = 1, white = pale) {
  c.turned(m, x, y0, z, ([[0, 0.72], [y1 - y0 - 3.4, 0.72], [y1 - y0 - 3.1, 0.92], [y1 - y0 - 2.8, 0.55], [y1 - y0 - 1.2, 0.68], [y1 - y0 - 0.3, 0.45], [y1 - y0, 0.8]] as [number, number][]).map(([y, q]): [number, number] => [y, q * w]), 10, { ...white, cell: 3 });
  c.turned(m, x, y1, z, Array.from({ length: 8 }, (_, i): [number, number] => [w * 1.05 * (1 - Math.cos((i / 7) * Math.PI)), w * 1.05 * Math.sin((i / 7) * Math.PI) + 0.03]), 14, white, { caps: false });
}

/** Where the tall clock stands against the south wall, x in the room, and how high and how far in its pendulum hangs. */
export const CLOCK = [-1.3, 11.6, 12.5] as const;
const TAU = Math.PI * 2;

/** What catches one, and how deep it hangs at u, v from -1 to 1. Its string is painted here; what bears one is in `live`, or it would throw a shadow like a floor. */
export const NET = { x: 1.1, y: 15.4, z: 0.8, w: 12.4, d: 12 },
  /** As round as the well is. */
  netted = (u: number, v: number): P => [NET.x + (u * Math.sqrt(1 - (v * v) / 2) * NET.w) / 2, NET.y - 0.25 - 1.2 * (1 - u * u) * (1 - v * v), NET.z + (v * Math.sqrt(1 - (u * u) / 2) * NET.d) / 2];

/** One of the family, cut out of dark paper, on a light ground in a gilt frame: x and y are the middle of its foot on the wall. */
function portrait(m: Mason, r: ShapeKit, side: 'n' | 's' | 'w', x: number, y: number, w: number, h: number, tint: number) {
  picture(m, r, side, x, y, w, h, 'plain', tint);
  const turn = Math.sin(x * 3) > 0 ? 1 : -1,
    ink: Coat = { tex: 'plain', tint: blend(0x5c4450, tint, 0.12), solid: false, double: true, cell: 99 },
    // From the breast up over the back of the head, down the brow, nose and chin, in parts of the width and height.
    line: [number, number][] = [[-0.4, 0.04], [-0.38, 0.2], [-0.16, 0.34], [-0.14, 0.44], [-0.25, 0.56], [-0.25, 0.72], [-0.14, 0.84], [0.03, 0.87], [0.15, 0.8], [0.18, 0.68], [0.17, 0.62], [0.25, 0.54], [0.17, 0.52], [0.18, 0.46], [0.13, 0.41], [0.03, 0.41], [0.05, 0.33], [0.27, 0.22], [0.32, 0.04]];
  onWall(r, m, side, () => {
    const at = ([a, b]: [number, number]): P => [x + a * w * turn, y + b * h, 0.21];
    // In two halves, so that every slice of it lies inside the line.
    const [neck, head]: [P, P] = [at([-0.02, 0.16]), at([-0.02, 0.62])];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [at(line[i - 1]), at(line[i])],
        mid = i <= 3 || i >= 16 ? neck : head;
      m.quad(mid, a, b, mid, ink);
    }
    m.quad(neck, at(line[line.length - 1]), at(line[0]), neck, ink);
    m.quad(neck, at(line[3]), head, at(line[15]), ink);
  });
}

/* ---------- th-3 ---------- */

/** The runner on its way through, and the rope: in the opening's own space (hollow.ts, `half`), and each of the two rooms builds its half. */
const THROUGH: P2[] = [[-2.85, -5.6], [-3.1, -4.1], [-2.05, -2.5], [-0.95, -1.75], [-0.2, -0.9], [0.15, 0.1], [0.25, 1.6], [0.5, 3.6], [0.9, 5.4], [0.7, 7]],
  CLEAT: P = [-24, 3.2, -16.2],
  POST: P = [-3.1, 2.9, -8.6],
  ROPE = 0xf0c090;
export function towed(m: Mason, r: ShapeKit) {
  const h = half(r, 'th-3'),
    slack = r.flag('#snarl'),
    [o, f] = [h.at([0, 0, 0]), h.at([0, 0, 1])],
    // How far beyond the opening something is, and how much it belongs to neither room: there it has a light of its own, the same from both.
    beyond = (p: P) => (p[0] - o[0]) * (f[0] - o[0]) + (p[2] - o[2]) * (f[2] - o[2]),
    between = (z: number) => Math.exp(-((z / 2.4) ** 2)),
    top = LANDINGS[3],
    laid = THROUGH.map(([x, z]) => h.at([x, 0.07, z])),
    all = c
      .beside(h.side > 0 ? laid.slice(2) : [...[-0.1, 0.8, 1.8].map((t) => up(top.t0 + t, lane(top.t0 + t), top.y + 0.07)), h.at([-1.9, 0.07, -7.6]), ...laid.slice(0, 8)], WIDE)
      // Narrower where it had to go through.
      .map(([a, b]): c.Row => ((k) => [c.mixP(a, b, k), c.mixP(b, a, k)])(0.06 * Math.exp(-((beyond(c.mixP(a, b, 0.5)) / 1.6) ** 2)))),
    // As far as the opening, and to it exactly.
    here = all.flatMap(([a, b], i): c.Row[] => {
      const z = beyond(c.mixP(a, b, 0.5)) * h.side,
        was = all[i - 1],
        w = was && beyond(c.mixP(...was, 0.5)) * h.side,
        cut = was && w * z < 0 ? ([c.mixP(was[0], a, w / (w - z)), c.mixP(was[1], b, w / (w - z))] as c.Row) : null;
      return [...(cut ? [cut] : []), ...(z >= 0 ? [[a, b] as c.Row] : [])];
    });
  runner(m, here, { glow: (i) => 0.12 + 0.4 * between(beyond(c.mixP(...here[i], 0.5))) });
  if (h.side > 0) {
    // Its end, in threads.
    const [a, b] = here[here.length - 1],
      f = h.side * (r.doors['th-3'].face === 's' ? -1 : 1);
    for (let i = 0; i < 17; i++) {
      const p = c.mixP(a, b, (i + 0.5) / 17),
        s = Math.sin(i * 5.3);
      c.tube(m, [p, [p[0] + s * 0.12, 0.06, p[2] + f * 0.5], [p[0] + s * 0.4, 0.05, p[2] + f * (0.9 + Math.abs(s) * 0.7)]], 0.045, c.deco({ tex: 'twist', tint: i % 5 === 1 ? CREAM : RED }), { n: 4 });
    }
  }
  // It lies in a notch of the hole, always at the one place and in the one direction: after the Snarl the two rooms aren't made again at the same moment,
  // and a slack half has to go on where a tight one ends.
  const notch: P[] = [[-1.45, 1.5, -0.4], [-1.42, 1.48, 0], [-1.42, 1.5, 0.4]],
    line: P[] = slack
      ? [POST, [-3.4, 1, -8], [-3.5, 0.3, -6.8], [-3, 0.26, -5.4], [-1.8, 0.26, -3.4], [-1.55, 0.5, -1.7], ...notch, [-1.5, 0.5, 1.7], [-1.5, 0.26, 3.2], [-0.8, 0.26, 5], [-1.9, 0.26, 7.2], [-2.2, 0.74, 8.7], [-2.2, 0.74, 11.3], [-1.85, 0.3, 12.6]]
      : // Behind the great post in there, which it bears on (knot.ts lashes it), over everybody's head.
        [POST, [-2.3, 1.8, -2.6], ...notch, [-1.7, 2.78, 6], [-2.08, 3.5, 8.8], [-2.12, 3.68, 11.2], [-1.85, 3.7, 12.8]],
    // As fine as its strands are laid, or they would lie flat.
    fine = (pts: P[]) => pts.flatMap((p, i) => (i ? steps(0, 1, Math.max(1, Math.ceil(c.dist(pts[i - 1], p) / 0.3))).slice(1).map((q) => c.mixP(pts[i - 1], p, q)) : [p])),
    own = h.mine(fine(through(line)));
  // Both rooms lay it from the hole on, so that its strands meet there: seen from the other side they are a third of a turn less half a turn further round.
  if (h.side < 0) own.reverse();
  hawser(m, own, 0.24, ROPE, { lay: 2.6, turn: h.side < 0 ? Math.PI / 3 : 0, own: (i) => between(beyond(own[i])) });
  if (h.side > 0) return;

  // Once round the newel, and over the well to its cleat, with a week's washing on it.
  const [n, w] = [h.at(POST), h.at(CLEAT)],
    over = c.sag(n, w, 1.1, 14),
    [dx, dz] = [w[0] - n[0], w[2] - n[2]],
    long = Math.hypot(dx, dz);
  hawser(m, fine(over), 0.24, ROPE, { lay: 2.6 });
  for (const y of [-0.24, 0.24]) c.tube(m, c.ring(n[0], n[1] + y, n[2], 0.72, { n: 18 }), 0.22, c.deco({ tex: 'twist', tint: ROPE }), { n: 6, caps: false });
  m.at(n[0], 0, n[2], Math.atan2(-dz, dx), () => {
    const pegged = (x: number) => {
        const f = (x / long) * (over.length - 1),
          i = Math.min(over.length - 2, Math.floor(f));
        return over[i][1] + (over[i + 1][1] - over[i][1]) * (f - i) - 0.2;
      },
      peg = (x: number, tint: number) => m.box(x, pegged(x) - 0.1, 0, 0.09, 0.6, 0.16, c.deco({ tex: 'plain', tint }));
    for (const [x, wide, high, tint] of [[8.8, 2.4, 3.2, 0xe8e2cc], [11.3, 1.6, 2.3, 0xc8a090], [13.5, 2.2, 3.6, 0xd9c9a0], [18.6, 2.4, 2.4, 0x8fa0ac], [20.9, 1.5, 2.8, 0xe8e2cc]] as const) {
      const y = pegged(x);
      m.quad([x - wide / 2, y - high, 0.1], [x + wide / 2, y - high * 0.97, 0], [x + wide / 2, y, 0], [x - wide / 2, y, 0], { tex: 'rag', tint, solid: false, cell: 2, double: true });
      for (const s of [-1, 1]) peg(x + s * (wide / 2 - 0.1), 0xc09a62);
    }
    // The one between them was hung out as a bell and taken in as a bell: its pegs are still up.
    for (const x of [15.2, 16.9]) peg(x, 0xe0b44e);
  });
  onPaper(m, w[0], w[2], () => {
    m.box(0, w[1] - 0.9, 0.2, 0.9, 1.5, 0.4, white, 'n');
    c.tube(m, [[0, w[1] - 0.7, 0.3], [0, w[1] - 0.6, 0.8], [0, w[1] + 0.1, 0.95]], 0.2, { ...white, solid: false }, { n: 7 });
  });
}

/**
 * What they went to bed by. It was put down here one night, half way, and nobody came back for it: a pan with a ring to carry it by, and the end of a candle that
 * has run down over everything. Where its flame was somebody has stood a lamp.
 */
function candle(m: Mason, r: ShapeKit, x: number, y: number, z: number) {
  const brass: Coat = { tex: 'plain', tint: 0xb08648, solid: 'metal', cell: 3, glow: 0.06 },
    wax: Coat = { tex: 'plain', tint: 0xcdb48c, solid: 'stone', cell: 3 };
  m.at(x, y, z, 0, () => {
    c.turned(m, 0, 0, 0, [[0, 1.2], [0.08, 1.36], [0.3, 1.58], [0.42, 1.66], [0.48, 1.62], [0.42, 1.52], [0.2, 1.3], [0.16, 0.7]], 28, brass, { caps: false });
    c.turned(m, 0, 0.14, 0, [[0, 0.92], [0.1, 0.78], [0.18, 0.56], [0.62, 0.54], [0.7, 0.64], [0.78, 0.64], [0.8, 0.5]], 22, brass, { caps: false });
    // The ring, and the plate for a thumb.
    m.at(1.5, 0.52, 0.55, -0.35, () => c.tube(m, c.ring(0.62, 0, 0, 0.58, { up: true, n: 20 }), 0.1, { ...brass, solid: false }, { n: 8, caps: false }));
    // The candle leans a little; it burnt on one side.
    c.turned(m, 0, 0.8, 0, [[0, 0.46], [0.5, 0.47], [1.1, 0.45], [1.42, 0.47], [1.5, 0.44], [1.44, 0.36], [1.38, 0.05]], 18, wax, { caps: false });
    for (const [a, from, to, w] of [[0.4, 2.26, 0.92, 0.12], [1.1, 2.24, 1.5, 0.09], [2.3, 2.26, 1.1, 0.11], [3.6, 2.25, 0.24, 0.15], [4.1, 2.26, 1.36, 0.1], [5.2, 2.24, 0.98, 0.11]]) {
      const [s, q] = [Math.sin(a), Math.cos(a)],
        out = to < 0.9 ? 0.72 : 0.47;
      c.tube(m, c.spline([[s * 0.4, from, q * 0.4], [s * 0.48, from - 0.12, q * 0.48], [s * 0.48, (from + Math.max(to, 0.95)) / 2, q * 0.48], [s * out, to, q * out]], 10), (t) => w * (0.7 + 0.5 * t), { ...wax, solid: false }, { n: 7 });
    }
    c.turned(m, Math.sin(3.6) * 0.92, 0.2, Math.cos(3.6) * 0.92, [[0, 0.44], [0.08, 0.36], [0.12, 0.1]], 14, { ...wax, solid: false }, { caps: false });
  });
  k.light(m, r, x, y + 2.18, z, { kind: 'post', h: 1.5, power: 3, reach: 14, yaw: 0.6 });
}
/** The room itself. 28 x 40 x 28. */
export function stairwell(m: Mason, r: ShapeKit) {
  r.outlook();
  r.daylight();
  const { x: X, half: H, foot, spring } = PANE,
    h = new Hollow(m, r, { wall: { tex: 'paper', solid: 'stone' }, floor: { ...tread, tint: 0xb09890, uv: 3.8 }, roof: { tex: 'plain', tint: SHADE, glow: 0.45, solid: false } });
  /* The hall. Coved, so that there is no line where the wall ends and the shade begins. */
  h.space({
    line: WALL,
    floor: 0,
    wall: [[0, 0], [0, 37.6], [0.3, 38.2], [1, 38.9], [2.4, 39.3]],
    roof: 39.3,
    look: (p, n) => (n[1] > 0.9 ? [0xb09890, 0] : n[1] < -0.95 ? [SHADE, 0.45] : p[1] > 37.7 ? [blend(0xa07c68, SHADE, Math.min(1, (p[1] - 37.6) / 1.7)), 0.45] : papered(p[1])),
  });
  /* The window, as deep as the wall is thick, with a sill to sit on. */
  const tall = spring + H - foot,
    round = Array.from({ length: 17 }, (_, i): P2 => [-Math.cos((i / 16) * Math.PI), (spring - foot + Math.sin((i / 16) * Math.PI) * H) / tall]);
  h.way({ path: [[14.02, foot, X], [EAST - 0.3, foot, X]], wide: H * 2, high: tall, section: [[-1, 0], ...round, [1, 0]], door: true, coat: { wall: white, floor: white, roof: white } });
  h.mouth('th-2', { via: [[-8.5, 0, -11.6]], to: [-7.45, 0, -9.7], wide: 4.2, high: 4.4, coat: { floor: tread } });
  // Round the corner behind the wall, to the hole the rope has made.
  h.mouth('th-3', { via: [[10.6, 34, -12.1]], to: [6.6, 34, -9.6], wide: 4.4, high: 4.6, section: [[-1, 0], [-1, 0.34], [-0.9, 0.62], [-0.55, 0.9], [0, 1], [0.5, 0.92], [0.86, 0.66], [1, 0.3], [1, 0]], coat: { floor: tread } });
  h.mouth('th-15', { wide: 3.4, high: 3.6 });
  h.mouth('th-16', { wide: 3 });
  const open = (y: number) => (x: number, z: number) => h.open(x, y, z) > 0;
  // And round the one that begins above its foot.
  wainscot(m, 0, 64.2, 0, 2.7, (x, z) => h.open(x, 1, z) > 0 || h.open(x, 2.5, z) > 0);
  LANDINGS.forEach(({ t0, t1, y }, i) => i && wainscot(m, t0 + RUN, t1, y, 2.3, open(y + 1)));
  const through = (x: number, y: number, z: number) => h.open(x, y, z) > 0;
  casing(m, -7.5, 0, -10.2, through);
  for (const id of ['th-15', 'th-16']) casing(m, r.doors[id].at[0], r.doors[id].at[1], r.doors[id].at[2], through, true);
  h.done();

  // Its casing, proud of the wall, and the bars. Most of its glass went the first year; what is left is up where nobody throws anything.
  m.at(13.4, 0, 0, -Math.PI / 2, () => {
    const rim: [number, number][] = [[-H, foot], [-H, spring], ...Array.from({ length: 15 }, (_, i): [number, number] => [-Math.cos(((i + 1) / 16) * Math.PI) * H, spring + Math.sin(((i + 1) / 16) * Math.PI) * H]), [H, spring], [H, foot]],
      wall = 13.4 - EAST,
      f: Coat = { ...white, solid: false };
    for (let i = 1; i < rim.length; i++) {
      const [[x0, y0], [x1, y1]] = [rim[i - 1], rim[i]],
        out = ([x, y]: [number, number]): [number, number] => (y <= spring ? [x + Math.sign(x) * 0.6, y] : [(x / H) * (H + 0.6), spring + ((y - spring) / H) * (H + 0.6)]),
        [a, b] = [out([x0, y0]), out([x1, y1])];
      m.quad([X + x0, y0, wall + 0.3], [X + x1, y1, wall + 0.3], [X + b[0], b[1], wall + 0.3], [X + a[0], a[1], wall + 0.3], f);
      m.quad([X + a[0], a[1], wall + 0.3], [X + b[0], b[1], wall + 0.3], [X + b[0], b[1], wall - 0.05], [X + a[0], a[1], wall - 0.05], f);
      m.quad([X + x0, y0, wall], [X + x1, y1, wall], [X + x1, y1, wall + 0.3], [X + x0, y0, wall + 0.3], f);
    }
    m.box(X, foot - 0.5, wall + 0.2, H * 2 + 1.2, 0.51, 0.9, white, 'n');
    const bar: Coat = { ...white, solid: false, cell: 3, tint: 0xe0d0b4 };
    for (const q of [-0.5, 0, 0.5]) m.box(X + q * H, foot, -0.3, q ? 0.42 : 0.62, spring - foot + Math.sqrt(1 - q * q) * H, 0.3, bar, 'tb');
    for (let y = foot + 4.8; y <= spring + 0.5; y += 4.84) m.box(X, y - 0.13, -0.3, H * 2, y > spring - 1 ? 0.62 : 0.4, 0.28, bar, 'ew');
    for (const a of [0.25, 0.75]) c.beam(m, [X, spring, -0.3], [X + Math.cos(a * Math.PI) * H, spring + Math.sin(a * Math.PI) * H, -0.3], 0.24, 0.24, bar);
  });

  /* The stair: up along the glass, round the back of the hall, down in the south to where one sees it all, and once more across the light. */
  flight(m, 0);
  flight(m, 1, { skip: [2] });
  flight(m, 2, { bare: true });
  flight(m, 3, { coat: sunlit });
  LANDINGS.forEach(({ t0, t1, y }, i) => {
    const coat = i > 2 ? sunlit : white;
    // The last one lies a hair over the floor that comes in from th-3.
    deck(m, t0, t1 + (i < 3 ? 0.15 : 0), i < 3 ? y : y + 0.02, coat, true);
  });
  // The runner over the landings. On the broad one it is something else.
  runner(m, rows(LANDINGS[0].t0, LANDINGS[0].t1, LANDINGS[0].y + 0.05));
  runner(m, rows(LANDINGS[1].t0, LANDINGS[1].t0 + 2.2, LANDINGS[1].y + 0.05));
  runner(m, rows(LANDINGS[2].t0 + 5.2, LANDINGS[2].t1, LANDINGS[2].y + 0.05));
  const top = LANDINGS[3];
  towed(m, r);
  // At the bottom it has come a little way out to meet one, and the rest of it is still rolled up.
  runner(m, rows(-3.4, 0, 0.03));
  {
    const [a, b] = row(-3.7, 0.5);
    c.tube(m, [a, c.mixP(a, b, 0.5), b], 0.5, { tex: 'rag', tint: RED, solid: 'cloth', cell: 99, glow: 0.12 }, { n: 14 });
  }
  /* What slid down off the third flight: it stands on its edge on the landing, in folds, and one goes round behind it. */
  {
    const { t0, y } = LANDINGS[1],
      at = (t: number, q: number): P => up(t0 + 2.8 + t, q, y),
      line = c.spline([at(5.6, 0.7), at(4.2, 0.45), at(2.4, 0.5), at(0.9, 0.9), at(0.1, 2.1), at(0.5, 3.4), at(2, 4), at(3.6, 3.7), at(4.3, 3.1), at(4, 2.5)], 44);
    runner(
      m,
      line.map((p, n): [P, P] => {
        const [a, b] = [line[Math.max(0, n - 1)], line[Math.min(line.length - 1, n + 1)]],
          i = n * 0.42,
          l = Math.hypot(b[0] - a[0], b[2] - a[2]),
          lean = Math.sin(i * 0.55) * 0.28;
        return [[p[0], y, p[2]], [p[0] - ((b[2] - a[2]) / l) * lean, y + 3.05 + Math.sin(i * 0.9) * 0.12, p[2] + ((b[0] - a[0]) / l) * lean]];
      }),
      { both: true },
    );
  }
  const post = (t: number, q: number, y0: number, y1: number, w: number, coat = white) => ((p) => newel(m, p[0], y0, y1, p[2], w, coat))(up(t, q, 0));
  post(-0.6, 0.05, 0, 5.4, 0.9);
  post(61.7, 0.3, 25.5, 29.8, 0.62, sunlit);
  const [px, , pz] = half(r, 'th-3').at(POST);
  newel(m, px, top.y, top.y + 4.4, pz, 0.62, sunlit);
  // Where a tread is gone somebody has laid a board, from the one below it on to the edge of the one above.
  const gap = FLIGHTS[1];
  c.beam(m, up(gap.t + 1.45 * RUN, 2.6, gap.y + 2 * RISE + 0.06), up(gap.t + 3 * RUN + 0.35, 2.6, gap.y + 4 * RISE + 0.1), 1.6, 0.24, { ...tread, tint: 0xd8b48c, cell: 1.5 });

  // Down from the door of the Ropewalk.
  const t = r.doors['th-16'].at;
  m.at(t[0], 0, t[2] - 2.6, 0, () => {
    m.box(0, 0, 1, 4, 2, 2, tread, 'b');
    m.at(0, 0, 0, Math.PI, () => c.stair(m, 0, 0, 2.4, 3.4, 2, 2.4, tread, { side: tread }));
  });

  // The master's umbrella, where he left it to dry.
  m.at(1.9, 0, 11, 0.5, () => {
    c.turned(m, 0, 0, 0, [[0, 1.5], [0.3, 1.62], [3.6, 1.5], [3.9, 1.66], [4.1, 1.5]], 14, { ...white, tint: 0xb8a4a0, cell: 2 }, { caps: 'bottom' });
    m.clip(0, 0, 0, 2.6, 4, 2.6, 'wood');
    c.tilted(m, -0.4, 0.4, 0, 0, 0, -0.11, () => {
      const cloth: Coat = { tex: 'rag', tint: 0x6c7488, solid: false, cell: 99 };
      c.turned(m, 0, 0, 0, [[0, 0.08], [1.6, 0.14], [1.7, 0.42], [4, 0.86], [7.6, 1.12], [9.4, 0.95], [9.9, 0.4], [10.2, 0.2]], 12, cloth, { caps: false });
      c.tube(m, [[0, 5.6, 0], [0.02, 5.9, 0]], 1.13, { ...cloth, tint: 0x4c5468 }, { n: 12, caps: false });
      c.tube(m, [[0, 10, 0], [0, 13, 0], ...Array.from({ length: 8 }, (_, i): P => [1 - Math.cos((i / 7) * Math.PI) * 1, 13 + Math.sin((i / 7) * Math.PI) * 1, 0]), [2, 12.4, 0]], 0.2, { tex: 'plank', tint: 0xb08058, solid: false, cell: 99 }, { n: 8 });
    });
  });

  // And his boots, where he stepped out of them.
  for (const [x, z, yaw, lean] of [[-8.4, -3.4, 0.5, 0], [-2.4, -7.6, 1.1, 0.05]])
    m.at(x, 0, z, yaw, () => {
      const rubber: Coat = { tex: 'rag', tint: 0xa8848a, solid: 'cloth', cell: 1.4, uv: 4 },
        up = lean * 6;
      loft(m, [[0, 2.5, 4.9, 0, 1.15], [0.45, 2.6, 5, 0, 1.15]], { ...rubber, tint: 0x5c4650 }, { p: 2.5, n: 14, cap: false });
      loft(m, [[0.45, 2.36, 4.7, 0, 1.15], [1.1, 2.3, 4.5, 0, 1.05], [1.7, 2.16, 3.7, 0, 0.66], [2.2, 2.04, 2.8, 0, 0.24], [3, 1.95, 2.3, 0, 0], [4.6, 2.15, 2.4, up * 0.5, 0], [6.6, 2.4, 2.6, up, 0]], rubber, { p: 2.3, n: 14, cap: { ...rubber, tint: 0x3a2c34 } });
      loft(m, [[6.1, 2.52, 2.72, up * 0.9, 0], [6.7, 2.56, 2.76, up, 0]], { ...rubber, tint: 0xf0dcc0 }, { p: 2.3, n: 14, cap: { ...rubber, tint: 0x3a2c34 } });
    });

  // The clock at the foot of the stair, and it goes. Its pendulum is in `live`.
  m.at(0, 0, 13, Math.PI, () => {
    const wood: Coat = { tex: 'plank', tint: 0xa87a68, solid: 'wood', cell: 2 },
      pale: Coat = { ...wood, tint: 0xc89c80, solid: false },
      x = -CLOCK[0];
    m.box(x, 0, 1.15, 4.8, 2.9, 2.3, { ...wood, foot: 0.4 }, 'nb');
    // (Its ledges are stood on, so they are there to the foot as well as to the eye.)
    const ledge: Coat = { ...pale, solid: 'wood' };
    m.box(x, 2.9, 1.1, 5.1, 0.35, 2.5, ledge, 'n');
    m.quad([x - 1.8, 3.2, 0.12], [x + 1.8, 3.2, 0.12], [x + 1.8, 12.4, 0.12], [x - 1.8, 12.4, 0.12], { ...wood, tint: 0x50383c, solid: false });
    for (const q of [-1, 1]) m.box(x + q * 1.55, 3.25, 0.95, 0.7, 9.1, 1.9, wood, 'ntb');
    m.box(x, 11.5, 0.95, 2.4, 0.85, 1.9, wood, 'new');
    m.clip(x, 3.2, 1, 2.4, 8.4, 1.4, 'wood');
    m.box(x, 12.3, 1.15, 4.9, 0.4, 2.5, ledge, 'n');
    m.box(x, 12.7, 1.1, 4.3, 4.7, 2.2, wood, 'nb');
    m.box(x, 17.4, 1.2, 5, 0.45, 2.6, ledge, 'n');
    for (const q of [-1, 1]) c.beam(m, [x + q * 2.45, 18, 1.1], [x + q * 0.3, 19.3, 1.1], 1.9, 0.5, ledge);
    c.turned(m, x, 18.6, 1.1, [[0, 0.3], [0.5, 0.36], [0.7, 0.6], [1.2, 0.68], [1.7, 0.4], [1.9, 0.1]], 10, { ...ledge, tint: 0xd8b070 });
    // Its face. It is always the same time here, whatever the pendulum says.
    const ring = (R: number, z: number, tint: number, glow = 0) => {
      for (let i = 0; i < 24; i++) {
        const [a, b] = [(i / 24) * TAU, ((i + 1) / 24) * TAU];
        m.quad([x, 15.05, z], [x + Math.cos(a) * R, 15.05 + Math.sin(a) * R, z], [x + Math.cos(b) * R, 15.05 + Math.sin(b) * R, z], [x, 15.05, z], { tex: 'plain', tint, glow, solid: false, cell: 99 });
      }
    };
    ring(1.9, 2.22, 0xb88c50);
    ring(1.72, 2.25, 0xfff0d0, 0.35);
    const ink: Coat = { tex: 'plain', tint: 0x4a3440, solid: false, cell: 99 },
      hand = (a: number, from: number, to: number, w: number, z: number) => {
        const [s0, c0] = [Math.sin(a), Math.cos(a)],
          at = (l: number, q: number): P => [x + s0 * l + c0 * q, 15.05 + c0 * l - s0 * q, z];
        m.quad(at(from, -w), at(from, w), at(to, w * 0.6), at(to, -w * 0.6), { ...ink, double: true });
      };
    for (let i = 0; i < 12; i++) hand((i / 12) * TAU, 1.28, i % 3 ? 1.5 : 1.62, i % 3 ? 0.05 : 0.09, 2.28);
    hand(2.6, -0.3, 1.2, 0.09, 2.31);
    hand(5.5, -0.25, 0.8, 0.13, 2.33);
  });

  // What the household goes out in, on its pegs, up where the light is.
  const hang = (px: number, pz: number, w: number, foot: number, tint: number, sleeve: boolean) =>
    onPaper(m, px, pz, () => {
      const cloth: Coat = { tex: 'rag', tint, solid: false, cell: 1.6, uv: 4 };
      m.box(0, 36.5, 0.24, 4.6, 0.9, 0.3, white, 'n');
      for (const x of [-1.5, 0, 1.5]) c.tube(m, [[x, 36.9, 0.3], [x, 36.95, 1], [x, 37.25, 1.2]], 0.16, { ...white, solid: false }, { n: 6 });
      loft(m, [[foot, w * 1.28, 1.3, 0, 0.95], [foot + 4, w * 1.12, 1.35, 0, 0.95], [foot + 8, w, 1.5, 0, 1], [34.9, w * 1.02, 1.4, 0, 1], [36, w * 0.82, 1.1, 0, 0.95], [36.7, w * 0.3, 0.7, 0, 0.95], [37.15, w * 0.26, 0.6, 0, 1]], cloth, { p: 2.6, n: 16, wob: 0.05 });
      if (sleeve) for (const q of [-1, 1]) loft(m, [[foot + 3.6, 1.25, 1.2, q * w * 0.68, 1.1], [foot + 6, 1.35, 1.25, q * w * 0.66, 1.1], [34.6, 1.5, 1.2, q * w * 0.52, 1.05], [36, 0.9, 0.8, q * w * 0.34, 1]], { ...cloth, tint: c.shade(tint, 0.9) }, { p: 2.2, n: 10 });
      // A hat, on the peg beside it, brim to the wall.
      else c.tilted(m, 2.6, 36.4, 0.65, 0, Math.PI / 2 - 0.1, 0, () => c.turned(m, 0, 0, 0, [[0, 1.75], [0.1, 1.8], [0.2, 1.05], [1.1, 0.98], [1.5, 0.7], [1.6, 0.1]], 16, { tex: 'rag', tint: 0x6c5868, solid: false, cell: 99 }));
    });
  hang(-12, 5, 4.4, 24.6, 0x8c7488, true);
  hang(-13, -3.4, 2.6, 28.4, 0xb08878, false);

  // What catches one: string, tied by somebody who has seen it needed. One can look through it.
  const string = c.deco({ tex: 'twist', tint: 0xb8ae98 });
  for (let i = 0; i <= 8; i++) {
    const u = i / 4 - 1;
    for (const turn of [false, true]) c.tube(m, Array.from({ length: 9 }, (_, j) => (turn ? netted(j / 4 - 1, u) : netted(u, j / 4 - 1))), i % 8 ? 0.035 : 0.08, string, { n: 3, caps: false });
  }
  // Two to the edge of the stair, two to staples beside the window.
  for (const [u, v, to] of [[-1, -1, up(FLIGHTS[1].t + 12.4, 0.05, 16.6)], [-1, 1, up(LANDINGS[1].t1 + 4, 0.05, 19.4)], [1, -1, [12.1, 21, -8.4]], [1, 1, [12.1, 21, 10.9]]] as [number, number, P][]) k.cord(m, netted(u, v), to, { r: 0.07, tint: 0xb8ae98 });

  // The family, up the wall as one goes up the stair, and those whose turn it is to be looked at from across the well. One is out at present.
  onPaper(m, 1, -13, (w) => portrait(m, w, 'n', 0, 14.6, 2.8, 3.6, 0xd8ccb0), 0.1);
  onPaper(m, -4, -12.4, (w) => portrait(m, w, 'n', 0, 17.6, 2.6, 3.4, 0xc8ccc0), 0.1);
  onPaper(m, -8, -10.2, (w) => picture(m, w, 'n', 0, 20, 2.8, 3.6), 0.1);
  onPaper(m, 1.6, 13, (w) => portrait(m, w, 'n', 0, 29.6, 5, 6.4, 0xe0c0a8), 0.15);
  onPaper(m, -4.2, 12.4, (w) => portrait(m, w, 'n', 0, 30.4, 3.4, 4.4, 0xd8ccb0), 0.1);
  onPaper(m, 7.4, 13, (w) => portrait(m, w, 'n', 0, 30.6, 3.2, 4.2, 0xc8bcc4), 0.1);

  // Somebody sits in the window, evenings.
  loft(m, [[foot, 0.9, 0.9, 12.7, -4.6], [foot + 0.24, 1, 1, 12.7, -4.6], [foot + 0.34, 0.8, 0.8, 12.7, -4.6]], { tex: 'rag', tint: 0xb89a9c, solid: 'cloth', cell: 99 }, { p: 5, n: 12 });
  k.light(m, r, 12.8, foot, -6, { kind: 'post', yaw: 3.4, h: 1.9 });

  // A lamp at every turn: somebody still goes round with the oil.
  for (const [t, y, power] of [[15.5, 8.5, 4], [37, 17, 4]]) {
    const e = cutAt(t),
      [x, , z] = up(t, -0.1, y);
    k.light(m, r, x, y + 3.2, z, { kind: 'wall', yaw: Math.atan2(-e.ox, -e.oz), power, reach: 14, size: 1.4 });
  }
  candle(m, r, ...up(56.4, -2.1, 25.5));
  k.light(m, r, 9.9, 34, -8.6, { kind: 'post', power: 3, reach: 11, yaw: 2.4 });
  // Beside either of the two north doors, so that both can be found from the far landing.
  k.light(m, r, -5.4, 0, -10.3, { kind: 'post', power: 4, reach: 13, size: 1.3, yaw: -2 });
  m.lamp(-8.4, 3, -12, 0xffd08a, 9, 2);
  m.lamp(10.4, 37, -11.6, 0xffd08a, 9, 2);
  /* The day, through the window: it lays the bars of it across the paper opposite. */
  for (const [x, y, z] of [[62, 54, 7], [64, 52, 10]]) m.lamp(x, y, z, 0xffe0a8, 180, 6.5);
  // And under the last flight, along the floor to whoever has just come in.
  m.lamp(58, 27, 16, 0xffd090, 180, 8);
  m.lamp(22, 14, 1, 0xf4e6c4, 40, 1.7);

  r.mark('bed', 2.6, 34, -11.6, 0);
  r.mark('page', ...up(88.4, 3, 34));
  r.mark('hide', -10.2, 0, 0);
  for (const p of [[-7.4, 0, -9.6], up(-4, 'mid', 0), up(16, 'mid', 8.5), up(39.5, 'mid', 17), up(59, 'mid', 25.5), up(77, 'mid', 34)] as P[]) r.mark('farthing', ...p);
  for (const [x, z] of [[4, 6], [1, 1], [-2, 4]]) r.mark('nib', x, 0, z);
}
