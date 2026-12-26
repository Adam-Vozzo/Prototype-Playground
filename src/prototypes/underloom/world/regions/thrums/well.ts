/**
 * The Dripping Stair: the stairwell of a house for somebody twenty times her size. Papered walls that go up into daylight, one window as high
 * as the house, and a red carpet that goes to the top. The second flight climbs straight at the window and the third crosses it, so that
 * whoever is under a step when the bell has gone sees what it was for.
 */
import { Matrix4 } from 'three';
import { blend, picture } from './dress';
import { loft } from './comb';
import { c, k, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';

const RED = 0xc4503c,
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
  WIDE = 6.4;
/** The window, along the east wall from north to south and up: its foot, where its head begins to be round, and how far across it is. */
const PANE = { x: 1.6, half: 10.4, foot: 3.2, spring: 25.6 };

/** Where the wall is paper, and how much of it has gone into the light by then. */
const paper = (y: number, tint = 0xf6e6cc): Coat => {
  const t = Math.min(1, Math.max(0, (y - 17) / 18)) ** 1.3;
  // Past the head of the window it goes into the shade of the ceiling again.
  const dim = Math.min(1, Math.max(0, (y - 27) / 11));
  return { tex: 'paper', tint: blend(blend(tint, DAY, t), SHADE, dim * 0.75), glow: t * 1.1 * (1 - dim) + dim * 0.12, solid: 'stone', cell: 1.25 };
};
/** What a joiner's plane leaves along an edge, from the top down: how far out, and how far below the top. */
type Line = readonly (readonly [out: number, down: number])[];
const NOSE: Line = [[0, 0], [0.13, 0.012], [0.19, 0.06], [0.2, 0.11], [0.17, 0.17], [0.1, 0.2]],
  /** Under a nose: hollow, flat, a bead, and in again. */
  HOLLOW: Line = [[0.1, 0.2], [0.09, 0.245], [0.035, 0.275], [0.01, 0.33], [0, 0.38], [0, 0.47], [0.045, 0.5], [0.045, 0.555], [-0.02, 0.575], [-0.02, 0.62]];
/** Run along the sides of a slab whose top is at `top`: x0 to x1, z0 to z1. `sides` which of them: they meet at the corners, and end flush where there is none. */
function moulded(m: Mason, [x0, x1, z0, z1]: readonly [number, number, number, number], top: number, line: Line, coat: Coat, sides = 'nsew') {
  const out = (side: string, o: number) => (sides.includes(side) ? o : 0),
    grow = (o: number) => ({ w: x0 - out('w', o), e: x1 + out('e', o), n: z0 - out('n', o), s: z1 + out('s', o) });
  for (let i = 1; i < line.length; i++) {
    const [[a, p], [b, q]] = [line[i - 1], line[i]],
      [A, B] = [grow(a), grow(b)],
      // What lies hollow never gets washed.
      dirt = { ...coat, solid: false as const, cell: 3.3, tint: c.shade(coat.tint!, b < a - 0.02 && q > 0.2 ? 0.72 : 1) };
    for (const [k0, from, to] of [['s', 'w', 'e'], ['e', 's', 'n'], ['n', 'e', 'w'], ['w', 'n', 's']] as const) {
      if (!sides.includes(k0)) continue;
      const at = (g: typeof A, end: 'n' | 's' | 'e' | 'w', y: number): P => (k0 === 's' || k0 === 'n' ? [g[end], top - y, g[k0]] : [g[k0], top - y, g[end]]),
        v = (y: number) => y / 3;
      m.quad(at(B, from, q), at(B, to, q), at(A, to, p), at(A, from, p), dirt, [[0, v(q)], [(k0 === 's' || k0 === 'n' ? x1 - x0 : z1 - z0) / 3, v(q)], [(k0 === 's' || k0 === 'n' ? x1 - x0 : z1 - z0) / 3, v(p)], [0, v(p)]]);
    }
  }
}
const lipped = (m: Mason, on: readonly [number, number, number, number], top: number, white: Coat, sides: string, wood = tread) => {
  moulded(m, on, top, NOSE, { ...wood, tex: 'roving', tint: c.shade(wood.tint!, 0.92) }, sides);
  moulded(m, on, top, HOLLOW, white, sides);
};
/** A slab of the stair one can stand on: boards on top with a round nose, painted under that, and boards again from below. */
function slab(m: Mason, x: number, top: number, z: number, w: number, d: number, white: Coat, sides = 'nsew', wood = tread) {
  const t = 0.62,
    on = [x - w / 2, x + w / 2, z - d / 2, z + d / 2] as const;
  m.box(x, top - t, z, w, t, d, wood, 'nsewb');
  m.clip(x, top - t, z, w, t, d, 'wood');
  // Whole behind its mouldings, for when the eye comes so close that they give way to it.
  m.box(x, top - t + 0.01, z, w - 0.06, t - 0.02, d - 0.06, { ...white, tint: c.shade(white.tint!, 0.8), cell: 3.3 }, 'tb');
  lipped(m, on, top, white, sides, wood);
  const [a, b, e, f] = on;
  m.quad([a - 0.02, top - t, e - 0.02], [b + 0.02, top - t, e - 0.02], [b + 0.02, top - t, f + 0.02], [a - 0.02, top - t, f + 0.02], { ...wood, tint: c.shade(wood.tint!, 0.92), solid: false });
}
/** What holds up the end of a tread, sawn out to a pattern: flat, 0.3 thick, from the bearer at x out to `long`, along x. */
function console(m: Mason, x: number, y: number, z: number, long: number, coat: Coat) {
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
/** Round a door in a wall's frame: blocks at its feet, two boards a side with a step between them, a head with a shelf on it. */
function cased(m: Mason, d: { x: number; y: number; w: number; h: number }, coat: Coat) {
  const g: Coat = { ...coat, solid: false, foot: 0, cell: 2 },
    dim = { ...g, tint: c.shade(coat.tint!, 0.82) };
  for (const q of [-1, 1]) {
    const x = d.x + (q * d.w) / 2;
    m.box(x + q * 0.12, d.y + 0.55, 0.17, 0.2, d.h - 0.45, 0.34, dim, 'nb');
    m.box(x + q * 0.38, d.y + 0.55, 0.21, 0.34, d.h - 0.45, 0.42, g, 'nb');
    m.box(x + q * 0.6, d.y + 0.55, 0.17, 0.1, d.h - 0.45, 0.34, dim, 'nb');
    m.box(x + q * 0.34, d.y, 0.24, 0.66, 0.55, 0.48, { ...g, tint: c.shade(coat.tint!, 0.92) }, 'nb');
  }
  const top = d.y + d.h + 0.04;
  m.box(d.x, top, 0.18, d.w + 1.24, 0.12, 0.36, dim, 'n');
  m.box(d.x, top + 0.12, 0.2, d.w + 1.3, 0.36, 0.4, g, 'n');
  m.box(d.x, top + 0.48, 0.25, d.w + 1.5, 0.08, 0.5, dim, 'n');
  m.box(d.x, top + 0.56, 0.31, d.w + 1.7, 0.12, 0.62, g, 'n');
}
/**
 * One flight, with nothing between its treads but the day: thick boards on two bearers that run underneath, and the carpet over their noses.
 * Up along -z of the frame, front edge at z. What keeps one from putting a foot through is there all the same.
 */
function flight(m: Mason, x: number, y: number, z: number, w: number, n: number, skip: number[] = [], white = pale) {
  const t = 0.62;
  for (let i = 0; i < n; i++) {
    if (skip.includes(i)) continue;
    const top = y + (i + 1) * RISE,
      zz = z - i * RUN,
      deep = i < n - 1 ? RUN + 0.3 : RUN;
    // The last one lies against the landing.
    slab(m, x, top, zz - deep / 2, w, deep, white, i < n - 1 ? 'nsew' : 'sew');
    m.clip(x, top - RISE, zz - 0.4, w, RISE - t, 0.3, 'wood');
    runner(m, x, top, zz + 0.24, zz - RUN + 0.24, 0, -1);
    carpet(m, [[x, top - t - 0.03, zz + 0.25], [x, top + 0.05, zz + 0.25]], [1, 0, 0]);
  }
  for (const s of [-1, 1]) {
    const X = x + s * w * 0.3,
      low = y - t - 0.35,
      // Out of the landing below, or the floor, and into the one above.
      from = y ? -0.12 : 0.42;
    c.beam(m, [X, low + RISE * from, z - RUN * from], [X, low + (n + 0.12) * RISE, z - (n + 0.12) * RUN], 0.45, 0.7, { ...white, cell: 2.5 });
    // A bracket from it to the end of every tread.
    for (let i = 0; i < n; i++) if (!skip.includes(i)) console(m, X + s * 0.2, y + (i + 1) * RISE - t, z - i * RUN - 0.75, s * w * 0.17, white);
  }
}
/** A strip of the carpet along a line, 2.2 m wide, with its pale border. `side` is which way its width lies; `k` darker under a nose. */
function carpet(m: Mason, pts: P[], side: P, dim = 1) {
  const W = 2.2,
    at = (p: P, s: number): P => [p[0] + side[0] * s * W, p[1] + side[1] * s * W, p[2] + side[2] * s * W];
  let v = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      e = v + c.dist(a, b) / 3;
    for (const [s0, s1, t] of [[-0.5, -0.43, RED], [-0.43, -0.38, 0xf0cfa0], [-0.38, 0.38, RED], [0.38, 0.43, 0xf0cfa0], [0.43, 0.5, RED]] as const)
      m.quad(at(a, s0), at(a, s1), at(b, s1), at(b, s0), { tex: 'rag', tint: c.shade(t, dim), solid: false, cell: 1.6, glow: 0.12 * dim }, [[(s0 * W) / 3, v], [(s1 * W) / 3, v], [(s1 * W) / 3, e], [(s0 * W) / 3, e]]);
    v = e;
  }
}
/** The same lying flat, from z0 to z1 (or along x) at a height; `dx`, `dz` say which way it runs. */
function runner(m: Mason, x: number, y: number, from: number, to: number, dx: number, dz: number) {
  const h = y + 0.05;
  if (dz) carpet(m, dz < 0 ? [[x, h, from], [x, h, to]] : [[x, h, from], [x, h, to]], dz < 0 ? [1, 0, 0] : [-1, 0, 0]);
  else carpet(m, [[from, h, x], [to, h, x]], dx > 0 ? [0, 0, 1] : [0, 0, -1]);
}
/** A post at a turn of the stair, with a ball on it as big as a cart. */
function newel(m: Mason, x: number, y0: number, y1: number, z: number, w = 1, white = pale) {
  c.turned(m, x, y0, z, ([[0, 0.72], [y1 - y0 - 3.4, 0.72], [y1 - y0 - 3.1, 0.92], [y1 - y0 - 2.8, 0.55], [y1 - y0 - 1.2, 0.68], [y1 - y0 - 0.3, 0.45], [y1 - y0, 0.8]] as [number, number][]).map(([y, q]): [number, number] => [y, q * w]), 10, { ...white, cell: 3 });
  c.turned(m, x, y1, z, Array.from({ length: 8 }, (_, i): [number, number] => [w * 1.05 * (1 - Math.cos((i / 7) * Math.PI)), w * 1.05 * Math.sin((i / 7) * Math.PI) + 0.03]), 14, white, { caps: false });
}

/** Where the tall clock stands against the south wall, x in the room, and how high and how far in its pendulum hangs. */
export const CLOCK = [-1.3, 11.6, 12.9] as const;
const TAU = Math.PI * 2;

/** What catches one, and how deep it hangs at u, v from -1 to 1. Its string is painted here; what bears one is in `live`, or it would throw a shadow like a floor. */
export const NET = { y: 15.4, z: 0.6, w: 12.6, d: 12 },
  sagged = (u: number, v: number) => NET.y - 0.25 - 1.2 * (1 - u * u) * (1 - v * v);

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

/** The room itself. 28 x 40 x 28. */
export function stairwell(m: Mason, r: ShapeKit) {
  r.outlook();
  r.daylight();
  r.floor({ ...tread, tint: 0xb09890, uv: 3.8, cell: 1.1 });
  for (const s of ['n', 's', 'w'] as const) for (let y = 0; y < r.h; y++) r.wall(s, paper(y + 0.5), { from: y, to: y + 1, reveal: { ...white, cell: 1.5 } });
  r.ceiling({ tex: 'plain', tint: SHADE, glow: 0.45, solid: false, cell: 99 });
  // Coved, so that there is no line where the wall ends and the shade begins.
  for (const s of ['n', 's', 'e', 'w'] as const)
    onWall(r, m, s, (long) => {
      m.box(0, 37.5, 0.12, long * 2, 0.26, 0.24, { tex: 'plain', tint: 0xb48c70, glow: 0.4, solid: false, cell: 99 }, 'nb');
      const at = (i: number): [number, number] => [37.76 + Math.sin((i / 6) * 1.5708) * 1.66, 2.6 * (1 - Math.cos((i / 6) * 1.5708))];
      for (let i = 0; i < 6; i++) {
        const [[y0, z0], [y1, z1]] = [at(i), at(i + 1)];
        m.quad([-long, y0, z0], [long, y0, z0], [long, y1, z1], [-long, y1, z1], { tex: 'plain', tint: blend(0xa07c68, SHADE, (i + 1) / 6), glow: 0.45, solid: false, cell: 99 });
      }
    });

  /* The window. */
  const { x: X, half, foot, spring } = PANE,
    crown = spring + half;
  onWall(r, m, 'e', (long) => {
    const L = long + 0.6;
    for (let y = 0; y < 40; y++) {
      const [a, b] = [y, y + 1],
        lo = Math.max(a, foot);
      if (a < foot) m.quad([-L, a, 0], [L, a, 0], [L, Math.min(b, foot), 0], [-L, Math.min(b, foot), 0], paper(y + 0.5));
      if (b <= foot) continue;
      const w = (v: number) => (v <= spring ? half : v >= crown ? 0 : Math.sqrt(half ** 2 - (v - spring) ** 2));
      // Rounder than two metres at a time.
      for (let q = lo; q < b - 1e-3; ) {
        const e = q < spring && b <= spring ? b : Math.min(b, (Math.floor(q / 0.5 + 1e-6) + 1) * 0.5);
        m.quad([-L, q, 0], [X - w(q), q, 0], [X - w(e), e, 0], [-L, e, 0], { ...paper(y + 0.5), cell: 4 });
        m.quad([X + w(q), q, 0], [L, q, 0], [L, e, 0], [X + w(e), e, 0], { ...paper(y + 0.5), cell: 4 });
        q = e;
      }
    }
    // Its casing, proud of the wall and as deep as the wall is.
    const rim: [number, number][] = [[-half, foot], [-half, spring], ...Array.from({ length: 15 }, (_, i): [number, number] => [-Math.cos(((i + 1) / 16) * Math.PI) * half, spring + Math.sin(((i + 1) / 16) * Math.PI) * half]), [half, spring], [half, foot]];
    for (let i = 1; i < rim.length; i++) {
      const [[x0, y0], [x1, y1]] = [rim[i - 1], rim[i]],
        out = ([x, y]: [number, number]): [number, number] => (y <= spring ? [x + Math.sign(x) * 0.9, y] : [(x / half) * (half + 0.9), spring + ((y - spring) / half) * (half + 0.9)]),
        [a, b] = [out([x0, y0]), out([x1, y1])],
        f: Coat = { ...white, solid: false };
      m.quad([X + x0, y0, 0.3], [X + x1, y1, 0.3], [X + b[0], b[1], 0.3], [X + a[0], a[1], 0.3], f);
      m.quad([X + a[0], a[1], 0.3], [X + b[0], b[1], 0.3], [X + b[0], b[1], 0], [X + a[0], a[1], 0], f);
      m.quad([X + x0, y0, -0.55], [X + x1, y1, -0.55], [X + x1, y1, 0.3], [X + x0, y0, 0.3], f);
    }
    // A sill to sit on.
    m.box(X, foot - 0.5, 0.35, half * 2 + 2.2, 0.5, 1.9, white, 'n');
    // The bars. Most of its glass went the first year; what is left is up where nobody throws anything.
    const bar: Coat = { ...white, solid: false, cell: 3, tint: 0xe0d0b4 };
    for (const q of [-0.5, 0, 0.5]) m.box(X + q * half, foot, -0.3, q ? 0.42 : 0.62, spring - foot + Math.sqrt(1 - q * q) * half, 0.3, bar, 'tb');
    for (let y = foot + 4.8; y <= spring + 0.5; y += 4.84) m.box(X, y - 0.13, -0.3, half * 2, y > spring - 1 ? 0.62 : 0.4, 0.28, bar, 'ew');
    for (const a of [0.25, 0.75]) c.beam(m, [X, spring, -0.3], [X + Math.cos(a * Math.PI) * half, spring + Math.sin(a * Math.PI) * half, -0.3], 0.24, 0.24, bar);
  });

  /* Its skirting, higher than a door for the likes of her: along the floor, and up beside every flight. */
  const board: Coat = { ...white, foot: 0.35 };
  // Panels on it, a plinth at its foot that boots have been at, and a hollow under its rail.
  const dado = (x: number, half: number) => {
    panels(m, x - half + 0.03, x + half - 0.03, 0, 2.7, 0.2, white, { wide: 2.3, foot: 0.75 });
    m.box(x, 0, 0.17, half * 2 - 0.03, 0.4, 0.34, { ...white, tint: 0xb09c88, foot: 0.4, solid: false }, 'nbt');
    m.quad([x - half, 0.4, 0.34], [x + half, 0.4, 0.34], [x + half, 0.5, 0.26], [x - half, 0.5, 0.26], { ...white, solid: false });
    m.quad([x - half, 2.56, 0.262], [x + half, 2.56, 0.262], [x + half, 2.7, 0.3], [x - half, 2.7, 0.3], { ...white, tint: 0xb4a088, solid: false });
  };
  for (const s of ['n', 's', 'e', 'w'] as const)
    onWall(r, m, s, (long, doors) => {
      let a = -long;
      for (const d of [...doors.filter((q) => q.y < 3).sort((p, q) => p.x - q.x), { x: 1e3, w: 0 }]) {
        const b = Math.min(long, d.x - d.w / 2 - 0.1);
        if (b - a > 0.4 && !(s === 'e')) m.box((a + b) / 2, 0, 0.1, b - a - (s === 'w' ? 0.7 : 0), 2.7, 0.2, board, 'nb'), m.box((a + b) / 2, 2.7, 0.14, b - a - (s === 'w' ? 0.7 : 0), 0.22, 0.32, { ...board, foot: 0 }, 'nb'), dado((a + b) / 2, (b - a) / 2 - (s === 'w' ? 0.35 : 0));
        a = d.x + d.w / 2 + 0.1;
      }
      for (const d of doors) if (d.y < 0.5) cased(m, d, board);
    });
  for (const [s, y0] of [['w', 0], ['n', 8.5]] as const)
    onWall(r, m, s, () => {
      const f = (x: number, h: number, z: number): P => [x, y0 + ((x + 7) / 14) * 8.5 + h, z];
      m.quad(f(-6.6, 0.2, 0.24), f(7, 0.2, 0.24), f(7, 3, 0.24), f(-6.6, 3, 0.24), { ...board, solid: false });
      m.with(new Matrix4().set(1, 0, 0, 0, 8.5 / 14, 1, 0, y0 + 4.25, 0, 0, 1, 0, 0, 0, 0, 1), () => {
        panels(m, -6.6, 7, 0.2, 3, 0.265, white, { wide: 2.3, foot: 0.4 });
        m.quad([-6.6, 2.86, 0.327], [7, 2.86, 0.327], [7, 3, 0.34], [-6.6, 3, 0.34], { ...white, tint: 0xb4a088, solid: false });
      });
      m.quad(f(-6.6, 3, 0.34), f(7, 3, 0.34), f(7, 3.24, 0.34), f(-6.6, 3.24, 0.34), { ...board, foot: 0, solid: false });
      m.quad(f(-6.6, 3.24, 0.34), f(7, 3.24, 0.34), f(7, 3.24, 0), f(-6.6, 3.24, 0), { ...board, foot: 0, solid: false });
    });

  /* The stair. Up the west wall, along the north towards the window, up across it, and back over itself to the door. */
  flight(m, -10.2, 0, 7, WIDE, 5);
  m.at(-7, 0, -10.2, -Math.PI / 2, () => flight(m, 0, 8.5, 0, WIDE, 5, [2]));
  m.at(10.2, 0, -7, Math.PI, () => flight(m, 0, 17, 0, WIDE, 5));
  flight(m, 3.9, 25.5, 7, WIDE - 0.4, 5, [], sunlit);
  for (const [x, top, z, w, open] of [[-10.22, 8.5, -10.22, 6.44, 'e'], [10.22, 17, -10.22, 6.44, 's'], [7.12, 25.5, 10.22, 12.64, ''], [7.02, 34, -10.22, 12.84, '']] as const) {
    slab(m, x, top, z, w, 6.44, white, open);
    // On a frame of its own, panelled where one sees it, and boarded between.
    const [fw, fd] = [w - 0.3, 6.1];
    m.box(x, top - 1.5, z, fw, 0.88, fd, { ...white, tint: 0xd8c4a8, solid: false }, 'tb');
    for (const [yaw, half, far] of [[0, fw / 2, fd / 2], [Math.PI / 2, fd / 2, fw / 2], [Math.PI, fw / 2, fd / 2], [-Math.PI / 2, fd / 2, fw / 2]]) {
      // None against a wall.
      const [ex, ez] = [x + Math.sin(yaw) * far, z + Math.cos(yaw) * far];
      if (Math.max(Math.abs(ex) - 0.3 * Math.abs(Math.sin(yaw)), Math.abs(ez) - 0.3 * Math.abs(Math.cos(yaw))) > 12.7) continue;
      m.at(x, 0, z, yaw, () => panels(m, -half, half, top - 1.5, top - 0.62, far, white, { rail: 0.16, wide: 2 }));
    }
    m.box(x, top - 1.44, z, fw - 0.5, 0.1, fd - 0.5, { ...tread, tint: 0x9c8474, solid: false }, 'tnsew');
    for (const q of [-1, 1]) {
      m.box(x, top - 1.56, z + q * (fd / 2 - 0.16), fw + 0.18, 0.16, 0.5, { ...white, solid: false }, 't');
      m.box(x + q * (fw / 2 - 0.16), top - 1.555, z, 0.5, 0.16, fd - 0.9, { ...white, solid: false }, 'tns');
    }
  }
  // Where a flight comes up to only half the side of one.
  lipped(m, [0.8, 6.98, 7, 13.44], 25.5, white, 'nw');
  lipped(m, [6.92, 13.44, -13.44, -7], 34, white, 's');
  lipped(m, [0.6, 0.88, -13.44, -7], 34, white, 'sw');
  // The carpet over the landings, round each corner as far as it needs to go.
  runner(m, -10.2, 8.5, -6.9, -11.8, 0, -1);
  runner(m, -10.2, 8.51, -8.6, -6.9, 1, 0);
  runner(m, -10.2, 17, 6.9, 8.6, 1, 0);
  runner(m, 10.2, 17.01, -11.8, -6.9, 0, 1);
  runner(m, 10.2, 25.5, 6.9, 11.8, 0, 1);
  runner(m, 10.2, 25.51, 8.6, 2.3, -1, 0);
  runner(m, 3.9, 25.52, 8.6, 6.9, 0, -1);
  // Up here it goes round in front of the bed and out by the door.
  runner(m, 3.9, 34, -6.9, -9.25, 0, -1);
  runner(m, -8.15, 34.01, 2.8, 12.4, 1, 0);
  runner(m, 11.3, 34, -9.25, -13.5, 0, -1);
  // At the bottom it has come a little way out to meet one, and the rest of it is still rolled up.
  runner(m, -10.2, 0.02, 11, 7, 0, -1);
  c.tube(m, [[-11.3, 0.5, 11.3], [-10.2, 0.48, 11.3], [-9.1, 0.5, 11.3]], 0.48, { tex: 'rag', tint: RED, solid: 'cloth', cell: 99, glow: 0.12 }, { n: 12 });
  newel(m, -6.3, 0, 5.4, 8.1);
  newel(m, 7.75, 17, 21.6, -7.75, 0.8);
  newel(m, 7.05, 25.5, 29.8, 7.7, 0.62, sunlit);
  // Where a tread is gone somebody has laid a board, from the one below it on to the edge of the one above.
  c.beam(m, [-4, 11.95, -8.4], [2.1, 15.78, -8.6], 1.5, 0.24, { ...tread, tint: 0xd8b48c, cell: 1.5 });

  // Down from the door of the Ropewalk.
  const t = r.doors['th-16'].at;
  m.at(t[0], 0, t[2] - 2.6, 0, () => {
    m.box(0, 0, 1, 4, 2, 2, tread, 'b');
    m.at(0, 0, 0, Math.PI, () => c.stair(m, 0, 0, 2.4, 3.4, 2, 2.4, tread, { side: tread }));
  });

  // A week's washing between the walls. The one between the shirts was hung out as a bell and taken in as a bell: its pegs are still up.
  const line: P[] = c.sag([-13.95, 23.4, 3.4], [7.05, 23.45, 3.4], 0.9, 10);
  for (const [x, y, z] of [line[0], line[line.length - 1]]) c.turned(m, x + (x < 0 ? 0.12 : -0.02), y - 0.14, z, [[0, 0.03], [0.06, 0.14], [0.22, 0.14], [0.28, 0.03]], 8, c.deco({ tex: 'iron', tint: 0x6a625c }));
  c.tube(m, line, 0.05, c.deco({ tex: 'twist', tint: 0xd8d0b4 }), { n: 4, hold: 'cable' });
  const pegged = (x: number) => 23.42 - 0.9 * (1 - ((x + 3.45) / 10.5) ** 2);
  for (const [x, w, h, tint] of [[-10.6, 2.2, 3, 0xe8e2cc], [-7.7, 1.5, 2.2, 0xc8a090], [-5.4, 2, 3.4, 0xd9c9a0], [1.9, 2, 3.2, 0xe8e2cc], [4.6, 2.2, 2, 0x8fa0ac]] as const) {
    const y = pegged(x);
    m.quad([x - w / 2, y - h, 3.5 + (x % 1) * 0.3], [x + w / 2, y - h * 0.97, 3.4], [x + w / 2, y, 3.42], [x - w / 2, y, 3.42], { tex: 'rag', tint, solid: false, cell: 2, double: true });
    for (const s of [-1, 1]) m.box(x + s * (w / 2 - 0.1), pegged(x + s * (w / 2 - 0.1)) - 0.14, 3.42, 0.07, 0.3, 0.12, c.deco({ tex: 'plain', tint: 0xc09a62 }));
  }
  for (const x of [-3.7, 0.1]) m.box(x, pegged(x) - 0.14, 3.42, 0.07, 0.3, 0.12, c.deco({ tex: 'plain', tint: 0xe0b44e }));

  // The master's umbrella, where he left it to dry.
  m.at(8.6, 0, 11.4, 0.5, () => {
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
  for (const [x, z, yaw, lean] of [[-0.6, -4.6, 2.5, 0], [2.6, -6.8, 2.1, 0.05]])
    m.at(x, 0, z, yaw, () => {
      const rubber: Coat = { tex: 'rag', tint: 0xa8848a, solid: 'cloth', cell: 1.4, uv: 4 },
        up = lean * 6;
      loft(m, [[0, 2.5, 4.9, 0, 1.15], [0.45, 2.6, 5, 0, 1.15]], { ...rubber, tint: 0x5c4650 }, { p: 2.5, n: 14, cap: false });
      loft(m, [[0.45, 2.36, 4.7, 0, 1.15], [1.1, 2.3, 4.5, 0, 1.05], [1.7, 2.16, 3.7, 0, 0.66], [2.2, 2.04, 2.8, 0, 0.24], [3, 1.95, 2.3, 0, 0], [4.6, 2.15, 2.4, up * 0.5, 0], [6.6, 2.4, 2.6, up, 0]], rubber, { p: 2.3, n: 14, cap: { ...rubber, tint: 0x3a2c34 } });
      loft(m, [[6.1, 2.52, 2.72, up * 0.9, 0], [6.7, 2.56, 2.76, up, 0]], { ...rubber, tint: 0xf0dcc0 }, { p: 2.3, n: 14, cap: { ...rubber, tint: 0x3a2c34 } });
    });

  // The clock at the foot of the stair, and it goes. Its pendulum is in `live`.
  onWall(r, m, 's', () => {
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

  // What the household goes out in, on its pegs, past the net and up where the light is.
  onWall(r, m, 'w', () => {
    m.box(-1.6, 36.5, 0.14, 13, 0.9, 0.28, white, 'n');
    for (const x of [-6.6, -3.2, 0.2, 3.6]) c.tube(m, [[x, 36.9, 0.2], [x, 36.95, 0.9], [x, 37.25, 1.1]], 0.16, { ...white, solid: false }, { n: 6 });
    const hang = (x: number, w: number, foot: number, tint: number, sleeve: boolean) => {
      const cloth: Coat = { tex: 'rag', tint, solid: false, cell: 1.6, uv: 4 };
      loft(m, [[foot, w * 1.28, 1.3, x, 0.85], [foot + 4, w * 1.12, 1.35, x, 0.85], [foot + 8, w, 1.5, x, 0.9], [34.9, w * 1.02, 1.4, x, 0.9], [36, w * 0.82, 1.1, x, 0.85], [36.7, w * 0.3, 0.7, x, 0.85], [37.15, w * 0.26, 0.6, x, 0.9]], cloth, { p: 2.6, n: 16, wob: 0.05 });
      if (sleeve) for (const q of [-1, 1]) loft(m, [[foot + 3.6, 1.25, 1.2, x + q * w * 0.68, 1], [foot + 6, 1.35, 1.25, x + q * w * 0.66, 1], [34.6, 1.5, 1.2, x + q * w * 0.52, 0.95], [36, 0.9, 0.8, x + q * w * 0.34, 0.9]], { ...cloth, tint: c.shade(tint, 0.9) }, { p: 2.2, n: 10 });
    };
    hang(-3.2, 4.4, 24.6, 0x8c7488, true);
    hang(3.6, 2.6, 28.4, 0xb08878, false);
    // A hat, on the peg between, brim to the wall.
    c.tilted(m, 0.2, 36.4, 0.55, 0, Math.PI / 2 - 0.1, 0, () => c.turned(m, 0, 0, 0, [[0, 1.75], [0.1, 1.8], [0.2, 1.05], [1.1, 0.98], [1.5, 0.7], [1.6, 0.1]], 16, { tex: 'rag', tint: 0x6c5868, solid: false, cell: 99 }));
  });
  // Upstairs and on the landing under it the panelling goes on, and a frame goes round every door.
  for (const [s, y, a, b] of [['n', 34, 0.7, 13.4], ['e', 34, -13.05, -7.1], ['s', 25.5, -13.4, -0.9]] as const)
    onWall(r, m, s, (_, doors) => {
      let from: number = a;
      const stop = doors.filter((d) => Math.abs(d.y - y) < 1 && d.x > a && d.x < b);
      for (const d of [...stop, { x: 1e3, w: 0 }]) {
        const to = Math.min(b, d.x - d.w / 2 - 0.5);
        if (to - from > 0.4) {
          m.box((from + to) / 2, y, 0.08, to - from, 2.3, 0.16, { ...board, solid: false }, 'nb');
          panels(m, from + 0.03, to - 0.03, y, y + 2.3, 0.16, white, { wide: 1.9, foot: 0.5, rail: 0.26 });
          m.box((from + to) / 2, y + 2.3, 0.14, to - from, 0.24, 0.32, { ...board, foot: 0, solid: false }, 'n');
        }
        from = d.x + d.w / 2 + 0.5;
      }
      for (const d of stop) cased(m, d, board);
    });

  // What catches one: string, tied by somebody who has seen it needed. One can look through it.
  const string = c.deco({ tex: 'twist', tint: 0xb8ae98 });
  for (let i = 0; i <= 8; i++) {
    const u = i / 4 - 1,
      at = (a: number, b: number): P => [(a * NET.w) / 2, sagged(a, b), NET.z + (b * NET.d) / 2];
    for (const turn of [false, true]) c.tube(m, Array.from({ length: 7 }, (_, j) => (turn ? at(j / 3 - 1, u) : at(u, j / 3 - 1))), i % 8 ? 0.035 : 0.08, string, { n: 3, caps: false });
  }
  for (const [a, b] of [[[-6.3, 15.15, -5.4], [-13.95, 18.6, -5.4]], [[6.3, 15.15, -5.4], [7.4, 18.1, -7.4]], [[6.3, 15.15, 6.6], [6.7, 24.3, 7.25]], [[-6.3, 15.15, 6.6], [-8, 19, 13.95]]] as [P, P][]) {
    k.cord(m, a, b, { r: 0.07, tint: 0xb8ae98 });
    // Two to staples in the walls, one knotted through the edge of a landing, one twice round the post.
    if (b[0] === 7.4) for (const y of [17.98, 18.2]) c.tube(m, Array.from({ length: 13 }, (_, i): P => [7.75 + Math.cos((i / 12) * TAU) * 0.66, y + i * 0.01, -7.75 + Math.sin((i / 12) * TAU) * 0.66]), 0.075, string, { n: 4, caps: false });
    else c.turned(m, b[0], b[1] - 0.1, b[2], [[0, 0.03], [0.05, 0.12], [0.15, 0.12], [0.2, 0.03]], 8, Math.max(-b[0], b[2]) > 13 ? c.deco({ tex: 'iron', tint: 0x9a8c80 }) : string);
  }

  // The family, up the wall as one goes up the stair. One is out at present.
  portrait(m, r, 'w', -0.6, 8.6, 2.8, 3.6, 0xd8ccb0);
  portrait(m, r, 'n', -4.4, 15.4, 2.6, 3.4, 0xc8ccc0);
  picture(m, r, 'n', 0.4, 18.2, 2.8, 3.6);
  portrait(m, r, 'n', 4.6, 20.6, 2.4, 3.2, 0xd8c4b4);
  // And those whose turn it is to be looked at from the top.
  portrait(m, r, 's', 1.6, 28.2, 5.6, 7, 0xe0c0a8);
  portrait(m, r, 's', 8.6, 30.6, 3.2, 4.2, 0xc8bcc4);
  portrait(m, r, 's', -5.6, 30, 3.8, 4.8, 0xd8ccb0);

  // Somebody sits in the window, evenings.
  loft(m, [[foot, 0.9, 0.9, 12.7, -5.6], [foot + 0.35, 1, 1, 12.7, -5.6], [foot + 0.5, 0.8, 0.8, 12.7, -5.6]], { tex: 'rag', tint: 0xb89a9c, solid: false, cell: 99 }, { p: 5, n: 12 });
  k.light(m, r, 12.7, foot, -3.8, { kind: 'post', yaw: 3.4, h: 1.9 });

  // A lamp at every turn, on the wall: somebody still goes round with the oil.
  k.light(m, r, -6.3, 7.2, 8.1, { kind: 'post', h: 1.5, power: 3.4, reach: 13, size: 1.3, yaw: -2 });
  k.light(m, r, -13.3, 11.9, -10.4, { kind: 'wall', yaw: Math.PI / 2, power: 4, reach: 15, size: 1.4 });
  k.light(m, r, 13.3, 20, -11.4, { kind: 'wall', yaw: -Math.PI / 2, power: 3.4, reach: 13, size: 1.4 });
  k.light(m, r, 13.3, 28.6, 11.4, { kind: 'wall', yaw: -Math.PI / 2, power: 3.4, reach: 13, size: 1.4 });
  k.light(m, r, 5.6, 34, -12.4, { kind: 'post' });
  /* The day, through the window: it lays the bars of it across the paper opposite. */
  for (const [x, y, z] of [[62, 54, 7], [64, 52, 10]]) m.lamp(x, y, z, 0xffe0a8, 180, 6.5);
  // And under the third flight, along the floor to whoever has just come in.
  m.lamp(58, 27, 16, 0xffd090, 180, 8);
  m.lamp(22, 14, 1, 0xf4e6c4, 40, 1.7);

  r.mark('bed', 2.6, 34, -11.6, 0);
  r.mark('page', 9, 34, -8.6);
  r.mark('hide', -10.2, 0, -1);
  for (const p of [[-8.7, 0, -11], [-10, 0, 8], [-10, 8.5, -10], [10, 17, -10], [10, 25.5, 10], [11.3, 34, -11]] as P[]) r.mark('farthing', ...p);
  for (const [x, z] of [[6, 4], [2, 1], [9, -2]]) r.mark('nib', x, 0, z);
}
