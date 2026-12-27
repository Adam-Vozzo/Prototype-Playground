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
  WEAVE: [from: number, to: number, tint: number][] = [[0, 0.07, RED], [0.07, 0.12, CREAM], [0.12, 0.88, RED], [0.88, 0.93, CREAM], [0.93, 1, RED]];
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
/** Boards from the edge of the well to the wall, from t0 to t1. */
function deck(m: Mason, t0: number, t1: number, y: number, coat: Coat) {
  const n = Math.max(1, Math.ceil((t1 - t0) / 1.3)),
    inn = (t: number, y: number) => up(t, 0, y),
    out = (t: number, y: number) => up(t, cutAt(t).wide + 0.15, y),
    lo = y - THICK;
  for (let i = 0; i < n; i++) {
    const [a, b] = [t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n],
      e = cutAt(a),
      four: Four = [inn(a, y), out(a, y), out(b, y), inn(b, y)],
      // The boards run across, from the well to the wall, and are broader there.
      lay: [number, number][] = [[0, a / 2.6], [e.wide / 2.6, a / 2.6], [e.wide / 2.6, b / 2.6], [0, b / 2.6]];
    seen(m, four, [0, 1, 0], tread, lay);
    seen(m, [inn(a, lo), out(a, lo), out(b, lo), inn(b, lo)], [0, -1, 0], coat);
    seen(m, [inn(a, lo), inn(b, lo), inn(b, y), inn(a, y)], [-e.ox, 0, -e.oz], coat);
  }
  for (const [t, s] of [[t0, -1], [t1, 1]]) seen(m, [inn(t, lo), out(t, lo), out(t, y), inn(t, y)], ahead(t, s), coat);
}
/** Rows from the left border to the right one, and the runner between them. `both`: it stands free, and one can lean on it. */
function runner(m: Mason, rows: [P, P][], o: { both?: boolean; to?: P } = {}) {
  let v = 0;
  for (let i = 1; i < rows.length; i++) {
    const [[a0, a1], [b0, b1]] = [rows[i - 1], rows[i]],
      e = v + (c.dist(a0, b0) + c.dist(a1, b1)) / 6;
    for (const [s0, s1, tint] of WEAVE) {
      const coat: Coat = { tex: 'rag', tint, solid: o.both ? 'cloth' : false, cell: 1.6, glow: 0.12, double: o.both },
        uv: [number, number][] = [[(s0 * WIDE) / 3, v], [(s1 * WIDE) / 3, v], [(s1 * WIDE) / 3, e], [(s0 * WIDE) / 3, e]];
      seen(m, [c.mixP(a0, a1, s0), c.mixP(a0, a1, s1), c.mixP(b0, b1, s1), c.mixP(b0, b1, s0)], o.to ?? [0, 1, 0], coat, uv);
    }
    v = e;
  }
}
const row = (t: number, y: number): [P, P] => {
    const { wide } = cutAt(t);
    return [up(t, wide / 2 - WIDE / 2, y), up(t, wide / 2 + WIDE / 2, y)];
  },
  rows = (t0: number, t1: number, y: number) => {
    const n = Math.max(1, Math.ceil(Math.abs(t1 - t0) / 1.2));
    return Array.from({ length: n + 1 }, (_, i) => row(t0 + ((t1 - t0) * i) / n, y));
  };
/** One flight, with nothing between its treads but the day: thick boards on two bearers that run underneath, and the runner over their noses. */
function flight(m: Mason, i: number, o: { skip?: number[]; bare?: boolean; coat?: Coat } = {}) {
  const { t, y } = FLIGHTS[i],
    coat = o.coat ?? white;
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
        const [x, h, z] = up(a - 0.06, e.wide / 2 + (s * WIDE) / 2, top - 0.4);
        c.turned(m, x, h, z, [[0, 0.05], [0.05, 0.14], [0.14, 0.14], [0.2, 0.05]], 7, c.deco({ tex: 'iron', tint: 0xc09a50 }));
      }
      continue;
    }
    if (j < N - 1) runner(m, rows(a - 0.03, b, top + 0.05));
    const [l, r] = row(a - 0.03, top + 0.05),
      drop = (p: P): P => [p[0], top - THICK - 0.03, p[2]];
    runner(m, [[drop(l), drop(r)], [l, r]], { to: ahead(a, -1) });
  }
  for (const s of [0.24, 0.76]) {
    const at = (j: number) => up(t + j * RUN, cutAt(t + j * RUN).wide * s, y + j * RISE - THICK - 0.35);
    for (let j = 0; j < N; j++) c.beam(m, at(i || j ? j : 0.75), at(j + 1), 0.45, 0.7, { ...coat, cell: 2.5 });
  }
}
/** A board along the wall, from t0 to t1, standing on a height: skirtings, and the panelling of the landings. */
function skirting(m: Mason, t0: number, t1: number, y: number, h: number, open: (x: number, z: number) => boolean) {
  const n = Math.ceil((t1 - t0) / 1.1),
    board: Coat = { ...white, foot: 0.35, solid: false },
    lip: Coat = { ...board, foot: 0 },
    w = (t: number, d: number, y: number) => up(t, cutAt(t).wide - d, y);
  for (let i = 0; i < n; i++) {
    const [a, b] = [t0 + ((t1 - t0) * i) / n, t0 + ((t1 - t0) * (i + 1)) / n],
      e = cutAt((a + b) / 2),
      to: P = [-e.ox, 0, -e.oz];
    if ([a, (a + b) / 2, b].some((t) => ((p) => open(p[0], p[2]))(up(t, cutAt(t).wide + 0.4, y)))) continue;
    seen(m, [w(a, 0.2, y), w(b, 0.2, y), w(b, 0.2, y + h), w(a, 0.2, y + h)], to, board);
    seen(m, [w(a, 0.32, y + h), w(b, 0.32, y + h), w(b, 0.32, y + h + 0.24), w(a, 0.32, y + h + 0.24)], to, lip);
    seen(m, [w(a, 0.32, y + h + 0.24), w(b, 0.32, y + h + 0.24), w(b, 0, y + h + 0.24), w(a, 0, y + h + 0.24)], [0, 1, 0], lip);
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
const THROUGH: P2[] = [[-4.6, -4.4], [-2.6, -3.3], [-0.7, -2.1], [0.1, -0.9], [0.1, 0], [0.1, 1.6], [0.5, 3.6], [0.9, 5.4], [0.7, 7]],
  CLEAT: P = [-24, 3.2, -16.2],
  POST: P = [-3.1, 2.9, -8.6],
  ROPE = 0xf0c090;
export function towed(m: Mason, r: ShapeKit) {
  const h = half(r, 'th-3'),
    slack = r.flag('#snarl'),
    mid = through(THROUGH.map(([x, z]): P => [x, 0.07, z])),
    lay = mid.map((p, i): [P, P] => {
      const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]),
        // Narrower where it had to go through.
        w = (WIDE / 2) * (1 - 0.12 * Math.exp(-((p[2] / 1.6) ** 2))),
        [sx, sz] = [((b[2] - a[2]) / l) * w, (-(b[0] - a[0]) / l) * w];
      return [[p[0] - sx, p[1], p[2] - sz], [p[0] + sx, p[1], p[2] + sz]];
    }),
    // Whole rows only: the opening itself is one of them.
    here = lay.filter((_, i) => mid[i][2] * h.side >= -1e-6).map(([a, b]): [P, P] => [h.at(a), h.at(b)]);
  runner(m, here);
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
  const line: P[] = slack
      ? [POST, [-3.4, 0.3, -7.4], [-3, 0.26, -5.6], [-1.6, 0.26, -4], [-1.5, 0.26, -2], [-1.3, 0.26, 0], [-1.5, 0.26, 2], [-0.7, 0.26, 4.6], [-1.9, 0.26, 7], [-1.2, 0.26, 9.5], [-1.85, 0.3, 12.6]]
      : [POST, [-2.3, 1.8, -2.6], [-1.42, 1.5, 0], [-1.62, 1.75, 6.4], [-1.85, 2.4, 12.8]],
    // As fine as its strands are laid, or they would lie flat.
    fine = (pts: P[]) => pts.flatMap((p, i) => (i ? steps(0, 1, Math.max(1, Math.ceil(c.dist(pts[i - 1], p) / 0.3))).slice(1).map((q) => c.mixP(pts[i - 1], p, q)) : [p]));
  hawser(m, h.mine(fine(slack ? through(line) : line)), 0.24, ROPE, { lay: 2.6 });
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

/** Where on the way to the opening the runner comes in from: its first row there, in this room. */
const towedFrom = (r: ShapeKit, y: number): [P, P][] => {
  const h = half(r, 'th-3'),
    [a, b] = THROUGH,
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [sx, sz] = [((b[1] - a[1]) / l) * (WIDE / 2), (-(b[0] - a[0]) / l) * (WIDE / 2)],
    [p, q] = [h.at([a[0] - sx, 0, a[1] - sz]), h.at([a[0] + sx, 0, a[1] + sz])];
  return [[[p[0], y + 0.05, p[2]], [q[0], y + 0.05, q[2]]]];
};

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
  h.mouth('th-2', { via: [[-8.5, 0, -11.6]], to: [-6.6, 0, -7.6], wide: 4.2, high: 4.4, coat: { floor: tread } });
  // Round the corner behind the wall, to the hole the rope has made.
  h.mouth('th-3', { via: [[10.6, 34, -12.1]], to: [6.6, 34, -9.6], wide: 4.4, high: 4.6, section: [[-1, 0], [-1, 0.34], [-0.9, 0.62], [-0.55, 0.9], [0, 1], [0.5, 0.92], [0.86, 0.66], [1, 0.3], [1, 0]], coat: { floor: tread } });
  h.mouth('th-15', { wide: 3.4, high: 3.6 });
  h.mouth('th-16', { wide: 3 });
  const open = (y: number) => (x: number, z: number) => h.open(x, y, z) > 0;
  skirting(m, 0, 64.2, 0, 2.7, open(1));
  LANDINGS.forEach(({ t0, t1, y }, i) => i && skirting(m, t0 + RUN, t1, y, 2.3, open(y + 1)));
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
    deck(m, t0, t1 + (i < 3 ? 0.15 : 0), i < 3 ? y : y + 0.02, coat);
    // What bears it, all along the edge of the well.
    for (let t = t0; t < t1 - 0.01; t += 1.3) c.beam(m, up(t, 0.3, y - THICK - 0.4), up(Math.min(t1, t + 1.3), 0.3, y - THICK - 0.4), 0.4, 0.8, { ...coat, solid: false });
  });
  // The runner over the landings. On the broad one it is something else.
  runner(m, rows(LANDINGS[0].t0, LANDINGS[0].t1, LANDINGS[0].y + 0.05));
  runner(m, rows(LANDINGS[1].t0, LANDINGS[1].t0 + 2.2, LANDINGS[1].y + 0.05));
  runner(m, rows(LANDINGS[2].t0 + 5.2, LANDINGS[2].t1, LANDINGS[2].y + 0.05));
  const top = LANDINGS[3];
  runner(m, [...rows(top.t0, top.t0 + 1.4, top.y + 0.05), ...towedFrom(r, top.y)]);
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
      line = through([at(5.6, 0.7), at(4.2, 0.45), at(2.4, 0.5), at(0.9, 0.9), at(0.1, 2.1), at(0.5, 3.4), at(2, 4), at(3.6, 3.7), at(4.1, 2.9), at(3.1, 2.4), at(1.8, 2.6)]);
    runner(
      m,
      line.map((p, i): [P, P] => {
        const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]],
          l = Math.hypot(b[0] - a[0], b[2] - a[2]),
          lean = Math.sin(i * 0.55) * 0.28;
        return [[p[0], y, p[2]], [p[0] - ((b[2] - a[2]) / l) * lean, y + 3.05 + Math.sin(i * 0.9) * 0.12, p[2] + ((b[0] - a[0]) / l) * lean]];
      }),
      { both: true },
    );
  }
  const post = (t: number, q: number, y0: number, y1: number, w: number, coat = white) => ((p) => newel(m, p[0], y0, y1, p[2], w, coat))(up(t, q, 0));
  post(-0.6, 0.05, 0, 5.4, 0.9);
  post(40.9, 0.3, 17, 21.6, 0.75);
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
    m.box(x, 2.9, 1.1, 5.1, 0.35, 2.5, pale, 'n');
    m.quad([x - 1.8, 3.2, 0.12], [x + 1.8, 3.2, 0.12], [x + 1.8, 12.4, 0.12], [x - 1.8, 12.4, 0.12], { ...wood, tint: 0x50383c, solid: false });
    for (const q of [-1, 1]) m.box(x + q * 1.55, 3.25, 0.95, 0.7, 9.1, 1.9, wood, 'ntb');
    m.box(x, 11.5, 0.95, 2.4, 0.85, 1.9, wood, 'new');
    m.clip(x, 3.2, 1, 2.4, 8.4, 1.4, 'wood');
    m.box(x, 12.3, 1.15, 4.9, 0.4, 2.5, pale, 'n');
    m.box(x, 12.7, 1.1, 4.3, 4.7, 2.2, wood, 'nb');
    m.box(x, 17.4, 1.2, 5, 0.45, 2.6, pale, 'n');
    for (const q of [-1, 1]) c.beam(m, [x + q * 2.45, 18, 1.1], [x + q * 0.3, 19.3, 1.1], 1.9, 0.5, pale);
    c.turned(m, x, 18.6, 1.1, [[0, 0.3], [0.5, 0.36], [0.7, 0.6], [1.2, 0.68], [1.7, 0.4], [1.9, 0.1]], 10, { ...pale, tint: 0xd8b070 });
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
  loft(m, [[foot, 0.9, 0.9, 12.7, -4.6], [foot + 0.35, 1, 1, 12.7, -4.6], [foot + 0.5, 0.8, 0.8, 12.7, -4.6]], { tex: 'rag', tint: 0xb89a9c, solid: false, cell: 99 }, { p: 5, n: 12 });
  k.light(m, r, 12.8, foot, -6, { kind: 'post', yaw: 3.4, h: 1.9 });

  // A lamp at every turn: somebody still goes round with the oil.
  for (const [t, y, power] of [[15.5, 8.5, 4], [37, 17, 4], [58.5, 25.5, 3.4]]) {
    const e = cutAt(t),
      [x, , z] = up(t, -0.1, y);
    k.light(m, r, x, y + 3.2, z, { kind: 'wall', yaw: Math.atan2(-e.ox, -e.oz), power, reach: 14, size: 1.4 });
  }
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
