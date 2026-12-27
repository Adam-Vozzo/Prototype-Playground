/**
 * Rooms that aren't boxes. A room is hollowed out of the solid, step by step, and what comes later has the last word:
 *
 *   const h = new Hollow(m, r, { wall: plaster, floor: slab, roof: plaster });
 *   h.space({ line: bent([[-18, -9, 6], [12, -16, 14], [17, 12, 9], [-14, 15, 12]]), floor: 0, roof: (x, z, d) => 9 + vault(d, 7, 5) });
 *   h.space({ line: oval(4, 2, 9), floor: 7, roof: 22 });                  // a tower over it: the two are one hollow, and what is left of the upper floor is a gallery
 *   h.mass({ line: bent([[-3, -2, 1], [3, -2, 1], [0, 4, 1]]), from: -1, to: 30 }); // left standing: an island, a pillar, a terrace
 *   h.way({ path: [[-8, 0, 3], [0, 0, 0], [8, 0, 4]], wide: 3, high: 3.4 });  // and driven through again: a tunnel, a bend, a throat
 *   h.mouths();                                                            // from every doorway of the plan to the nearest open space
 *   h.done();                                                              // only now is anything built
 *
 * - Everything is in the room's own space, metres. Whatever is made joins what it touches, at any height: each surface is cut where another
 *   piece has opened or filled the place. No seams to line up, and nothing to leave out by hand.
 * - A **line** is a closed outline from above: `bent` (corners, each with the radius of its curve; none: a sharp one), `oval`, `curve` (through points).
 * - A space's **wall** is a profile from bottom to top, [how far in from the line, height]: lean, bulge, step, close to a tent. `bulge` adds to that
 *   from place to place along the line, for ribs, folds and buttresses. The **roof** and the **floor** are a height, or a height for every place
 *   (x, z, and d, how far it is from the wall): `vault(d, ...)` makes a vault that follows any outline round its bends.
 * - Texture lies in metres along the outline and up the wall, and closes on itself without a seam.
 * - Keep a metre between a space and the box. The mouth of a door has the exact opening at the door, and any other shape at its far end.
 * - Hard steps in the ground are a `mass` (terrace) or a `band` with `step` (stairs along any path), not a jump in `floor`.
 */
import type { Coat, Mason, P } from '../areas/mason';
import { laid } from '../look/paint';
import type { Doorway, ShapeKit } from './types';

export type P2 = [x: number, z: number];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)),
  mix = (a: number, b: number, k: number) => a + (b - a) * k,
  smooth = (k: number) => ((k = clamp(k, 0, 1)), k * k * (3 - 2 * k)),
  unit = ([x, y, z]: P): P => {
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  },
  /** How far a chord may miss the curve, and how long a piece may be. */
  MISS = 0.05,
  CELL = 1.9,
  /** Two surfaces that meet go this far into one another, so that no light gets between them. */
  LAP = 0.012,
  /** A wall goes on this far behind the floor and the roof it meets. */
  BEHIND = 0.05,
  /** The same as kit.ts: how deep a doorway is on our side, and how much its sill stands over the floor. */
  THICK = 0.6,
  SILL = 0.012;

/* ---------- outlines ---------- */

interface Dot {
  x: number;
  z: number;
  /** Metres along the line. */
  s: number;
  /** Inwards, as long as it takes for every edge to move in by one metre. */
  mx: number;
  mz: number;
  /** A corner one is meant to see, or a point of a curve. */
  sharp: boolean;
}
/** A closed outline, clockwise on a map with north up: the wall runs to the right for whoever stands inside. */
export class Line {
  dots: Dot[] = [];
  long = 0;
  lo: P2 = [Infinity, Infinity];
  hi: P2 = [-Infinity, -Infinity];
  private flat: Float64Array;
  constructor(pts: { x: number; z: number; sharp?: boolean }[]) {
    let area = 0;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      area += a.x * b.z - b.x * a.z;
    });
    const way = area < 0 ? [...pts].reverse() : pts,
      cut: { x: number; z: number; sharp: boolean }[] = [];
    way.forEach((a, i) => {
      const b = way[(i + 1) % way.length],
        l = Math.hypot(b.x - a.x, b.z - a.z);
      if (l < 1e-4) return;
      const n = Math.max(1, Math.ceil(l / CELL - 0.05));
      for (let k = 0; k < n; k++) cut.push({ x: mix(a.x, b.x, k / n), z: mix(a.z, b.z, k / n), sharp: !k && !!a.sharp });
    });
    cut.forEach((p, i) => {
      const a = cut[(i + cut.length - 1) % cut.length],
        b = cut[(i + 1) % cut.length],
        [l0, l1] = [Math.hypot(p.x - a.x, p.z - a.z), Math.hypot(b.x - p.x, b.z - p.z)],
        [ax, az, bx, bz] = [-(p.z - a.z) / l0, (p.x - a.x) / l0, -(b.z - p.z) / l1, (b.x - p.x) / l1],
        q = 1 / Math.max(0.3, 1 + ax * bx + az * bz);
      this.dots.push({ x: p.x, z: p.z, s: this.long, mx: (ax + bx) * q, mz: (az + bz) * q, sharp: p.sharp });
      this.long += l1;
      this.lo = [Math.min(this.lo[0], p.x), Math.min(this.lo[1], p.z)];
      this.hi = [Math.max(this.hi[0], p.x), Math.max(this.hi[1], p.z)];
    });
    this.flat = new Float64Array(
      this.dots.flatMap((a, i) => {
        const b = this.dots[(i + 1) % this.dots.length],
          [ex, ez] = [b.x - a.x, b.z - a.z];
        return [a.x, a.z, ex, ez, ex * ex + ez * ez];
      }),
    );
  }
  /** How far inside (negative: outside) a place is, after which dot that was measured, and how many metres along from there. */
  near(x: number, z: number): { d: number; i: number; along: number } {
    let best = Infinity,
      at = 0,
      odd = false;
    const { flat } = this;
    // Asked some hundred thousand times for a room, so plain numbers in a row: x, z, and the way to the next with its square.
    for (let i = 0, j = 0; j < flat.length; i++, j += 5) {
      const px = x - flat[j],
        pz = z - flat[j + 1],
        ex = flat[j + 2],
        ez = flat[j + 3];
      let k = (px * ex + pz * ez) / flat[j + 4];
      k = k < 0 ? 0 : k > 1 ? 1 : k;
      const dx = px - k * ex,
        dz = pz - k * ez,
        q = dx * dx + dz * dz;
      if (q < best) {
        best = q;
        at = i;
      }
      if (pz < 0 !== pz - ez < 0 && px < (pz / ez) * ex) odd = !odd;
    }
    best = Math.sqrt(best);
    const j = at * 5;
    return { d: odd ? best : -best, i: at, along: ((x - flat[j]) * flat[j + 2] + (z - flat[j + 1]) * flat[j + 3]) / Math.sqrt(flat[j + 4]) };
  }
  /** Between a dot and the next: how long it is, and by how much its two ends move along it for every metre inwards. */
  edge(i: number): [long: number, from: number, to: number] {
    const [a, b] = [this.dots[i], this.dots[(i + 1) % this.dots.length]],
      long = Math.hypot(b.x - a.x, b.z - a.z),
      [ex, ez] = [(b.x - a.x) / long, (b.z - a.z) / long];
    return [long, a.mx * ex + a.mz * ez, b.mx * ex + b.mz * ez];
  }
  /** The place `s` metres along it, `inn` metres in, and which way is in. */
  at(s: number, inn = 0): { x: number; z: number; nx: number; nz: number } {
    s = ((s % this.long) + this.long) % this.long;
    let i = this.dots.length - 1;
    while (i > 0 && this.dots[i].s > s) i--;
    const a = this.dots[i],
      b = this.dots[(i + 1) % this.dots.length],
      l = Math.hypot(b.x - a.x, b.z - a.z),
      k = (s - a.s) / l,
      [nx, nz] = [-(b.z - a.z) / l, (b.x - a.x) / l];
    return { x: mix(a.x, b.x, k) + nx * inn, z: mix(a.z, b.z, k) + nz * inn, nx, nz };
  }
}
/** Corners, each with the radius its turn is taken with: [x, z] is sharp, [x, z, 12] a curve as large as a room. */
export function bent(corners: ([number, number] | [number, number, number])[]): Line {
  const out: { x: number; z: number; sharp?: boolean }[] = [],
    n = corners.length;
  corners.forEach(([x, z, r = 0], i) => {
    const [ax, az] = corners[(i + n - 1) % n],
      [bx, bz] = corners[(i + 1) % n],
      [la, lb] = [Math.hypot(ax - x, az - z), Math.hypot(bx - x, bz - z)],
      [ux, uz, vx, vz] = [(ax - x) / la, (az - z) / la, (bx - x) / lb, (bz - z) / lb],
      half = Math.acos(clamp(ux * vx + uz * vz, -1, 1)) / 2;
    if (!r || half > 1.56) return void out.push({ x, z, sharp: half < 1.35 });
    // Not further along an edge than its middle, or two curves would fight for it.
    const t = Math.min(r / Math.tan(half), la * 0.499, lb * 0.499),
      R = t * Math.tan(half),
      c = Math.hypot(t, R),
      m = Math.hypot(ux + vx, uz + vz),
      [cx, cz] = [x + ((ux + vx) / m) * c, z + ((uz + vz) / m) * c],
      a0 = Math.atan2(z + uz * t - cz, x + ux * t - cx),
      turn = Math.PI - 2 * half,
      a1 = Math.atan2(z + vz * t - cz, x + vx * t - cx),
      sign = Math.sin(a1 - a0) >= 0 ? 1 : -1,
      k = Math.max(1, Math.ceil(turn / Math.min(0.5, 2 * Math.acos(Math.max(0, 1 - MISS / R)), CELL / R)));
    for (let j = 0; j <= k; j++) out.push({ x: cx + Math.cos(a0 + (sign * turn * j) / k) * R, z: cz + Math.sin(a0 + (sign * turn * j) / k) * R });
  });
  return new Line(out);
}
/** Round, or longer one way than the other, and turned. */
export function oval(x: number, z: number, rx: number, rz = rx, yaw = 0): Line {
  const R = Math.max(rx, rz),
    n = Math.max(8, Math.ceil((Math.PI * 2) / Math.min(0.5, 2 * Math.acos(1 - MISS / R), CELL / R))),
    [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return new Line(
    Array.from({ length: n }, (_, i) => {
      const [a, b] = [Math.cos((i / n) * Math.PI * 2) * rx, Math.sin((i / n) * Math.PI * 2) * rz];
      return { x: x + a * c + b * s, z: z - a * s + b * c };
    }),
  );
}
/** One soft line through all these points, and back to the first. */
export function curve(pts: P2[]): Line {
  return new Line(through(pts.map(([x, z]): P => [x, 0, z]), true).map(([x, , z]) => ({ x, z })));
}
/** Points close enough together to be a curve, through all of these. */
export function through(pts: P[], closed = false): P[] {
  const n = pts.length,
    out: P[] = [];
  if (n < 3) closed = false;
  const of = (i: number): P => (closed ? pts[(i + n) % n] : i < 0 ? [0, 1, 2].map((k) => 2 * pts[0][k] - pts[1][k]) as P : i >= n ? ([0, 1, 2].map((k) => 2 * pts[n - 1][k] - pts[n - 2][k]) as P) : pts[i]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [of(i - 1), of(i), of(i + 1), of(i + 2)],
      span = (p: P, q: P) => Math.max(1e-3, Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]))),
      [t1, t2, t3] = [span(a, b), span(b, c), span(c, d)],
      k = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / 0.9));
    for (let j = 0; j < k; j++) {
      const t = j / k,
        p = [0, 1, 2].map((q) => {
          const m1 = t2 * ((b[q] - a[q]) / t1 - (c[q] - a[q]) / (t1 + t2) + (c[q] - b[q]) / t2),
            m2 = t2 * ((c[q] - b[q]) / t2 - (d[q] - b[q]) / (t2 + t3) + (d[q] - c[q]) / t3);
          return (2 * t ** 3 - 3 * t * t + 1) * b[q] + (t ** 3 - 2 * t * t + t) * m1 + (3 * t * t - 2 * t ** 3) * c[q] + (t ** 3 - t * t) * m2;
        });
      out.push(p as P);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
/** How much higher a roof is `d` metres from the wall: it has risen by `up` after `over` metres, round like a barrel or (`sharp`) up to a ridge like a tent. */
export const vault = (d: number, over: number, up: number, sharp = false) => {
  const k = clamp(d / over, 0, 1);
  return up * (sharp ? k : Math.sqrt(1 - (1 - k) ** 2));
};

/* ---------- what two rooms share ---------- */

/** The outline of an opening as it is seen by whoever comes into this room by it. The plan has it as seen from a to b. */
const outlined = (q: Doorway, room: string): P2[] => (q.plan.b === room ? q.plan.outline! : q.plan.outline!.map(([x, y]): P2 => [-x, y]).reverse());
/**
 * What goes through an opening belongs to both rooms: a rope, a runner, a drift, a stain. It is said once, in the opening's own space, and both rooms say it:
 * x to the right for whoever walks from a to b, y up from the sill, z metres beyond the opening, less than 0 in a and more in b.
 */
export function half(r: ShapeKit, id: string) {
  const q = r.doors[id],
    [ix, iz] = ({ n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0], up: [0, 0], down: [0, 0] } as const)[q.face],
    side: 1 | -1 = q.plan.b === r.id ? 1 : -1,
    [dx, dz] = [ix * side, iz * side],
    at = ([x, y, z]: P): P => [q.at[0] - dz * x + dx * z, q.at[1] + y, q.at[2] + dx * x + dz * z];
  return {
    side,
    /** From the opening's space into this room's. */
    at,
    /** As much of a line as lies in this room, in its own space. The two halves meet in the opening. */
    mine(path: P[]): P[] {
      const out: P[] = [];
      path.forEach((p, i) => {
        const was = path[i - 1];
        if (was && was[2] * p[2] < 0) out.push(at(lerp(was, p, was[2] / (was[2] - p[2]))));
        if (p[2] * side >= 0) out.push(at(p));
      });
      return out;
    },
  };
}
/** An `outline` in the wall of a room that is a box: what is left of the oblong the wall leaves open, and the sides of the hole. It widens by `flare` towards the room. */
export function rim(m: Mason, r: ShapeKit, id: string, coat: Coat, o: { deep?: number; flare?: number } = {}) {
  const q = r.doors[id],
    { deep = THICK + 0.02, flare = 0.12 } = o,
    line = across(outlined(q, r.id), 22),
    [w, h] = [q.wide / 2, q.high],
    ring = (k: number, z: number): P[] => line.map(([x, y]) => [x * (w + k), y * (h + k), z]),
    [back, front] = [ring(0, 0), ring(flare, deep)],
    // Out to where the wall is sure to be.
    far = line.map(([x, y]): P => {
      const s = Math.max(Math.abs(x) / 1.18, Math.abs(y) / 1.12, 1e-3);
      return [(x / s) * (w + flare), Math.max(0, (y / s) * (h + flare)), deep];
    });
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    // Whoever comes in looks along +z, with the left at +x.
    const turn = (p: P): P => [-p[0], p[1], p[2]];
    for (let i = 1; i < line.length; i++) {
      m.quad(turn(back[i - 1]), turn(front[i - 1]), turn(front[i]), turn(back[i]), coat);
      m.quad(turn(front[i - 1]), turn(far[i - 1]), turn(far[i]), turn(front[i]), coat);
    }
  });
}

/* ---------- pieces ---------- */

type Height = number | ((x: number, z: number, d: number) => number);
type Looks = (p: P, n: P) => number | [tint: number, glow: number];
export interface Coats {
  wall?: Coat;
  floor?: Coat;
  roof?: Coat;
}
interface Dressed {
  /** What it is made of, where that isn't what the whole room is made of. */
  coat?: Coats;
  /** Colour from place to place, and how much it shines by itself. */
  look?: Looks;
}
export interface SpaceOptions extends Dressed {
  line: Line;
  /** Left out: where the wall begins and ends. Only what isn't open already gets one, so a tower over a room leaves a gallery round it. false: none at all. */
  floor?: Height | false;
  roof?: Height | false;
  /** [how far in, height], from the bottom up. Left out: upright from floor to roof. */
  wall?: [inn: number, y: number][];
  /** More of it, `s` metres along the line (which is `long`: a whole number of waves has to fit) at height `y`. */
  bulge?: (s: number, y: number, long: number) => number;
  /** Size of the pieces of a floor or a roof that isn't flat. Default 1.9. */
  cell?: number;
}
export interface MassOptions extends Dressed {
  line: Line;
  from?: number;
  /** Its top. */
  to: Height;
  /** Its side as a profile: in is towards its own middle. */
  wall?: [inn: number, y: number][];
  bulge?: SpaceOptions['bulge'];
  cell?: number;
}
/** What a way looks like across: from the left foot over the top to the right one, in half widths and heights. */
export type Section = 'arch' | 'box' | 'tent' | 'round' | P2[];
export interface WayOptions extends Dressed {
  /** Along the middle of its floor. It is made one soft line. */
  path: P[];
  wide: number | [number, number];
  high: number | [number, number];
  section?: Section | [Section, Section];
  /** No floor of its own. */
  bare?: boolean;
  /** It begins at a door: that end is open. */
  door?: boolean;
}
export interface BandOptions {
  path: P[];
  wide: number | ((t: number) => number);
  thick?: number;
  coat: Coat;
  side?: Coat;
  under?: Coat;
  /** Stairs instead of a slope: how high a step is at the most. */
  step?: number;
  /** Go straight from point to point. */
  straight?: boolean;
}

interface Corner {
  p: P;
  n: P;
  t: P2;
}
interface Face {
  c: [Corner, Corner, Corner, Corner];
  coat: Coat;
  look?: Looks;
  /** How dark it is there: the foot of a wall. */
  shade?: (p: P) => number;
}
interface Piece {
  open: boolean;
  /** More than 0 inside, about as many metres as it is to its side. */
  field(x: number, y: number, z: number): number;
  lo: P;
  hi: P;
  faces: Face[];
}

type Bulge = (s: number, y: number) => number;
type Profile = [inn: number, y: number][];
type Inn = (at: { i: number; along: number }, y: number) => number;

/** The heights of a floor or a roof as they are built: known at the corners of a grid, and straight in between. */
class Lay {
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  cell: number;
  lo = Infinity;
  hi = -Infinity;
  private of: (x: number, z: number) => number;
  private flat: number | null;
  private ys: Float64Array;
  constructor(line: Line, h: Height, wall: Profile, cell = CELL) {
    const pad = Math.max(0, ...wall.map(([i]) => -i)) + 0.6;
    this.flat = typeof h === 'number' ? h : null;
    this.of = typeof h === 'number' ? () => h : (x, z) => h(x, z, Math.max(0, line.near(x, z).d));
    this.cell = cell;
    [this.x0, this.z0] = [line.lo[0] - pad, line.lo[1] - pad];
    this.nx = Math.ceil((line.hi[0] + pad - this.x0) / cell);
    this.nz = Math.ceil((line.hi[1] + pad - this.z0) / cell);
    this.ys = new Float64Array((this.nx + 1) * (this.nz + 1));
    for (let k = 0; k <= this.nz; k++)
      for (let i = 0; i <= this.nx; i++) {
        const y = this.of(this.x0 + i * cell, this.z0 + k * cell);
        this.ys[k * (this.nx + 1) + i] = y;
        this.lo = Math.min(this.lo, y);
        this.hi = Math.max(this.hi, y);
      }
  }
  at(i: number, k: number) {
    return this.ys[k * (this.nx + 1) + i];
  }
  get level() {
    return this.flat !== null;
  }
  height(x: number, z: number) {
    if (this.flat !== null) return this.flat;
    const u = clamp((x - this.x0) / this.cell, 0, this.nx - 1e-6),
      v = clamp((z - this.z0) / this.cell, 0, this.nz - 1e-6),
      [i, k] = [Math.floor(u), Math.floor(v)];
    // Folded from corner to corner, as it is drawn.
    const [e, f, sw, ne] = [u - i, v - k, this.at(i, k + 1), this.at(i + 1, k)];
    if (e + f > 1) {
      const se = this.at(i + 1, k + 1);
      return se + (1 - e) * (sw - se) + (1 - f) * (ne - se);
    }
    const nw = this.at(i, k);
    return nw + e * (ne - nw) + f * (sw - nw);
  }
  slope(i: number, k: number): P2 {
    if (this.flat !== null) return [0, 0];
    const [x, z, e] = [this.x0 + i * this.cell, this.z0 + k * this.cell, 0.3];
    return [(this.of(x + e, z) - this.of(x - e, z)) / (2 * e), (this.of(x, z + e) - this.of(x, z - e)) / (2 * e)];
  }
}

export class Hollow {
  private pieces: Piece[] = [];
  private loose: Face[] = [];
  private m: Mason;
  private r: ShapeKit;
  private coats: Coats;
  private look?: Looks;
  constructor(m: Mason, r: ShapeKit, coats: Coats, look?: Looks) {
    this.m = m;
    this.r = r;
    this.coats = coats;
    this.look = look;
  }

  /** Is it open there, by what has been said so far? Metres to the nearest side, less than 0 in the solid. */
  open(x: number, y: number, z: number) {
    return sum(this.pieces, x, y, z);
  }

  /** A room, a tower, a pit, a bay: an outline from floor to roof. */
  space(o: SpaceOptions) {
    const { line } = o,
      floor = o.floor === undefined ? (o.wall?.[0][1] ?? 0) : o.floor,
      roof = o.roof === undefined ? (o.wall?.[o.wall.length - 1][1] ?? this.r.h - 1) : o.roof,
      fixed = typeof floor === 'number' && typeof roof === 'number' ? [floor, roof] : null,
      wall = o.wall ?? (fixed ? [[0, fixed[0]], [0, fixed[1]]] : this.span(line, floor, roof)),
      bulge = closed(line, wall, o.bulge),
      inn = profile(line, wall, bulge),
      [y0, y1] = [wall[0][1], wall[wall.length - 1][1]],
      low = new Lay(line, floor === false ? y0 - 0.15 : floor, wall, o.cell),
      high = new Lay(line, roof === false ? y1 + 0.15 : roof, wall, o.cell),
      piece: Piece = {
        open: true,
        field: (x, y, z) => {
          const flat = Math.min(low.level ? y - low.lo : 1, high.level ? high.hi - y : 1);
          if (flat < 0) return flat;
          const n = line.near(x, z);
          return Math.min(n.d - inn(n, y), y - low.height(x, z), high.height(x, z) - y);
        },
        ...this.bounds(line, wall, low, high),
        faces: [],
      },
      coats = this.dress(o),
      // What of the wall is under the floor or over the roof nobody sees.
      past = (p: P) => Math.max(low.height(p[0], p[2]) - p[1], p[1] - high.height(p[0], p[2])) - BEHIND - 0.001;
    this.wall(piece, line, this.reach(line, wall, inn, floor === false ? null : low, roof === false ? null : high), bulge, coats, 1, low.level && high.level ? null : past, (p) => (floor === false ? -999 : low.height(p[0], p[2])));
    if (floor !== false) this.sheet(piece, line, low, inn, coats.floor, coats.look, true);
    if (roof !== false) this.sheet(piece, line, high, inn, coats.roof, coats.look, false);
    this.pieces.push(piece);
    return this;
  }

  /** Something solid left standing: an island one goes round, a pillar, a terrace to climb on. */
  mass(o: MassOptions) {
    const { line, to } = o,
      from = o.from ?? 0,
      top = typeof to === 'number' ? to : Math.max(...this.span(line, from, to).map(([, y]) => y)),
      wall = o.wall ?? [[0, from], [0, top]],
      bulge = closed(line, wall, o.bulge),
      inn = profile(line, wall, bulge),
      high = new Lay(line, to, wall, o.cell),
      piece: Piece = {
        open: false,
        field: (x, y, z) => {
          const flat = Math.min(y - wall[0][1], high.hi - y);
          if (flat < 0) return flat;
          const n = line.near(x, z);
          return Math.min(n.d - inn(n, y), y - wall[0][1], high.height(x, z) - y);
        },
        ...this.bounds(line, wall, null, high),
        faces: [],
      },
      coats = this.dress(o);
    this.wall(piece, line, this.reach(line, wall, inn, null, high), bulge, coats, -1, (p) => p[1] - high.height(p[0], p[2]) - 0.004, () => wall[0][1]);
    this.sheet(piece, line, high, inn, coats.floor, coats.look, true);
    this.pieces.push(piece);
    return this;
  }

  /** A passage along a path: through what is solid, or from one space to the next. */
  way(o: WayOptions) {
    const pts = through(o.path),
      ends = <V>(v: V | [V, V], pair: boolean): [V, V] => (pair ? (v as [V, V]) : [v as V, v as V]),
      [w0, w1] = ends(o.wide, Array.isArray(o.wide)),
      [h0, h1] = ends(o.high, Array.isArray(o.high)),
      two = Array.isArray(o.section) && (typeof o.section[0] === 'string' || Array.isArray((o.section[0] as P2[])[0])),
      // As many points as the larger end of it needs to be round.
      fine = Math.max(14, Math.min(60, Math.ceil(Math.max(w0 + 2 * h0, w1 + 2 * h1) / CELL))),
      [s0, s1] = ends<Section>((o.section ?? 'arch') as Section | [Section, Section], two).map((q) => across(q, fine)),
      long = [0];
    for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
    const all = long[long.length - 1],
      // Which way is right, seen along it, and as far as it takes for both pieces that meet there to be as wide as they should.
      right = pts.map((_, i): P2 => {
        const side = (k: number): P2 => {
            const [a, b] = [pts[clamp(k, 0, pts.length - 2)], pts[clamp(k, 0, pts.length - 2) + 1]],
              l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
            return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
          },
          [a, b] = [side(i - 1), side(i)],
          q = 1 / Math.max(0.5, 1 + a[0] * b[0] + a[1] * b[1]);
        return [(a[0] + b[0]) * q, (a[1] + b[1]) * q];
      }),
      cut = (k: number) => {
        const t = smooth(k),
          [w, h] = [mix(w0, w1, t) / 2, mix(h0, h1, t)];
        return s0.map(([a, b], j): P2 => [mix(a, s1[j][0], t) * w, mix(b, s1[j][1], t) * h]);
      },
      cuts = pts.map((_, i) => cut(long[i] / all)),
      piece: Piece = {
        open: true,
        // Exactly what is built: between two cuts everything goes straight from one to the other.
        field: (x, y, z) => {
          let best = Infinity,
            at = 0,
            k = 0,
            off = Infinity;
          for (let i = 1; i < pts.length; i++) {
            const [a, b, q, w] = [pts[i - 1], pts[i], right[i - 1], right[i]],
              s = (x - a[0]) * q[1] - (z - a[2]) * q[0],
              t = (b[0] - x) * w[1] - (b[2] - z) * w[0];
            off = Math.min(off, Math.hypot(x - a[0], z - a[2]), Math.hypot(x - b[0], z - b[2]));
            const u = s / (s + t || 1);
            if (u < 0 || u > 1 || s + t < 0) continue;
            const d = Math.hypot(x - mix(a[0], b[0], u), z - mix(a[2], b[2], u));
            if (d < best) [best, at, k] = [d, i, u];
          }
          if (!at) return -Math.max(0.01, off - Math.max(w0, w1) / 2);
          const [a, b, q, w] = [pts[at - 1], pts[at], right[at - 1], right[at]],
            [rx, rz] = [mix(q[0], w[0], k), mix(q[1], w[1], k)],
            side = ((x - mix(a[0], b[0], k)) * rx + (z - mix(a[2], b[2], k)) * rz) / (rx * rx + rz * rz);
          const gone = mix(long[at - 1], long[at], k),
            end = Math.min(o.door ? 99 : gone, all - gone);
          return Math.min(end, ringed(cuts[at - 1].map(([u, v], j): P2 => [mix(u, cuts[at][j][0], k), mix(v, cuts[at][j][1], k)]), side, y - mix(a[1], b[1], k)));
        },
        lo: [Infinity, Infinity, Infinity],
        hi: [-Infinity, -Infinity, -Infinity],
        faces: [],
      },
      coats = this.dress(o),
      size = scale(coats.wall),
      place = (i: number, j: number): P => [pts[i][0] + right[i][0] * cuts[i][j][0], pts[i][1] + cuts[i][j][1], pts[i][2] + right[i][1] * cuts[i][j][0]],
      n = s0.length,
      grid = pts.map((_, i) => s0.map((_, j) => place(i, j))),
      nor = (i: number, j: number): P => {
        const [a, b] = [grid[Math.max(0, i - 1)][j], grid[Math.min(pts.length - 1, i + 1)][j]],
          [c, d] = [grid[i][Math.max(0, j - 1)], grid[i][Math.min(n - 1, j + 1)]];
        return unit(cross(sub(b, a), sub(d, c)));
      };
    for (const row of grid) for (const p of row) widen(piece, p);
    let up = 0;
    for (let j = 1; j < n; j++) {
      const mid = pts.length >> 1,
        high = Math.hypot(...sub(grid[mid][j], grid[mid][j - 1]));
      for (let i = 1; i < pts.length; i++) {
        const four = ([[i - 1, j - 1], [i, j - 1], [i, j], [i - 1, j]] as const).map(([a, b]): Corner => ({ p: grid[a][b], n: nor(a, b), t: [long[a] / size, (up + (b === j ? high : 0)) / size] }));
        piece.faces.push({ c: four as Face['c'], coat: j > n * 0.3 && j < n * 0.7 ? coats.roof : coats.wall, look: coats.look });
      }
      up += high;
    }
    if (!o.bare) {
      const s = scale(coats.floor);
      // Its walls go on a little under the floor.
      for (const [j, turn] of [[0, 0], [n - 1, 1]])
        for (let i = 1; i < pts.length; i++) {
          const at = (a: number, y: number): Corner => ({ p: lift(grid[a][j], y), n: nor(a, j), t: [long[a] / size, ((j ? up : 0) - y * (turn ? -1 : 1)) / size] }),
            four: Face['c'] = [at(i - 1, -BEHIND), at(i, -BEHIND), at(i, 0), at(i - 1, 0)];
          piece.faces.push({ c: turn ? [four[1], four[0], four[3], four[2]] : four, coat: coats.wall, look: coats.look });
        }
      for (let i = 1; i < pts.length; i++) {
        const w = Math.max(Math.abs(cuts[i][0][0]), Math.abs(cuts[i - 1][0][0])) * 2,
          k = Math.max(1, Math.ceil(w / CELL));
        for (let q = 0; q < k; q++) {
          const at = (a: number, u: number): Corner => {
            const p = lerp(grid[a][0], grid[a][n - 1], u),
              [b, c] = [pts[Math.max(0, a - 1)], pts[Math.min(pts.length - 1, a + 1)]];
            return { p, n: unit(cross([right[a][0], 0, right[a][1]], sub(c, b))), t: [p[0] / s, -p[2] / s] };
          };
          piece.faces.push({ c: [at(i - 1, q / k), at(i - 1, (q + 1) / k), at(i, (q + 1) / k), at(i, q / k)], coat: coats.floor, look: coats.look });
        }
      }
    }
    // Its ends, where they stop in the solid and not in the open. The end at a door stays open.
    for (const i of o.door ? [pts.length - 1] : [0, pts.length - 1]) {
      const g = grid[i],
        turn = i ? 1 : -1,
        [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]],
        nn = unit([(a[0] - b[0]) * turn, 0, (a[2] - b[2]) * turn]),
        at = (p: P): Corner => ({ p, n: nn, t: [(turn * (p[0] * right[i][0] + p[2] * right[i][1])) / size, p[1] / size] });
      for (let j = 0; j < n / 2 - 1; j++) {
        const [l0, r0, r1, l1] = [g[j], g[n - 1 - j], g[n - 2 - j], g[j + 1]].map(at),
          k = Math.max(1, Math.ceil(Math.max(Math.hypot(...sub(r0.p, l0.p)), Math.hypot(...sub(r1.p, l1.p))) / CELL)),
          on = (a: Corner, b: Corner, u: number): Corner => at(lerp(a.p, b.p, u));
        for (let q = 0; q < k; q++) {
          const four: Face['c'] = [on(l0, r0, q / k), on(l0, r0, (q + 1) / k), on(l1, r1, (q + 1) / k), on(l1, r1, q / k)];
          piece.faces.push({ c: turn > 0 ? four : [four[1], four[0], four[3], four[2]], coat: coats.wall, look: coats.look });
        }
      }
    }
    this.pieces.push(piece);
    return this;
  }

  /**
   * From a doorway into the hollow. At the door it is exactly the opening the plan wants, and from there it bends, widens and changes to whatever
   * is asked for. Without `to` it goes straight in until there is room. Doors in the floor or the roof get a shaft.
   */
  mouth(id: string, o: Partial<WayOptions> & { to?: P; via?: P[]; reveal?: Coat } = {}) {
    const q = this.r.doors[id];
    if (!q) throw new Error(`no door ${id} in ${this.r.id}. It has: ${Object.keys(this.r.doors).join(', ')}`);
    const coats = this.dress(o),
      shape = q.plan.outline;
    if (q.face === 'up' || q.face === 'down') return this.shaft(q, o);
    const [ix, iz] = ({ n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] } as const)[q.face],
      y = q.at[1] + SILL,
      go = (d: number): P => [q.at[0] + ix * d, y, q.at[2] + iz * d],
      // To the right for whoever walks in.
      [rx, rz] = [-iz, ix],
      jamb = (d: number, side: number, h: number): P => [q.at[0] + ix * d + rx * side * (q.wide / 2), h, q.at[2] + iz * d + rz * side * (q.wide / 2)],
      [y0, y1] = [y, q.at[1] + q.high],
      coat = o.reveal ?? coats.wall,
      half = q.wide / 2,
      frame: Piece = {
        open: true,
        field: (x, h, z) => {
          const [a, b] = [(x - q.at[0]) * ix + (z - q.at[2]) * iz, (x - q.at[0]) * rx + (z - q.at[2]) * rz];
          return Math.min(a + 0.01, THICK - a, half - Math.abs(b), h - y0, y1 - h);
        },
        lo: [Infinity, Infinity, Infinity],
        hi: [-Infinity, -Infinity, -Infinity],
        faces: [],
      },
      flat = (a: P, b: P, c: P, d: P, coat: Coat, level = false) => {
        const n = unit(cross(sub(b, a), sub(d, a))),
          s = scale(coat),
          wide = Math.hypot(...sub(b, a)),
          t = (p: P, u: number): P2 => (level ? [p[0] / s, -p[2] / s] : [u / s, p[1] / s]);
        for (const p of [a, b, c, d]) widen(frame, p);
        frame.faces.push({ c: [{ p: a, n, t: t(a, 0) }, { p: b, n, t: t(b, wide) }, { p: c, n, t: t(c, wide) }, { p: d, n, t: t(d, 0) }], coat, look: coats.look });
      },
      deep = THICK;
    flat(jamb(0, -1, y0), jamb(deep, -1, y0), jamb(deep, -1, y1), jamb(0, -1, y1), coat);
    flat(jamb(deep, 1, y0), jamb(0, 1, y0), jamb(0, 1, y1), jamb(deep, 1, y1), coat);
    flat(jamb(0, -1, y1), jamb(deep, -1, y1), jamb(deep, 1, y1), jamb(0, 1, y1), coat, true);
    flat(jamb(0, -1, y0), jamb(0, 1, y0), jamb(deep, 1, y0), jamb(deep, -1, y0), o.reveal ?? coats.floor, true);
    let to = o.to;
    if (!to) {
      let d = 1.2;
      const [w, h] = [(Array.isArray(o.wide) ? o.wide[1] : (o.wide ?? q.wide * 1.5)) * 0.42, Math.min(2.4, Array.isArray(o.high) ? o.high[1] : (o.high ?? q.high))],
        free = (side: number) => {
          const [x, y, z] = go(d);
          return this.open(x + rx * side, y + 0.4, z + rz * side) > 0 && this.open(x + rx * side, y + h, z + rz * side) > 0;
        };
      while (d < 60 && !(free(-w) && free(0) && free(w))) d += 0.2;
      if (d >= 60) throw new Error(`the mouth of ${id} finds no open space: give it a \`to\``);
      to = go(d + 0.3);
    }
    if (!shape) this.pieces.push(frame);
    // Straight on for a step, so that nobody meets a wall in the door.
    const from = shape ? 0 : deep,
      first = o.via || o.to ? [go(from), go(from + 0.7)] : [go(from)];
    return this.way({
      wide: [q.wide, Array.isArray(o.wide) ? o.wide[1] : (o.wide ?? q.wide * 1.5)],
      high: [q.high - SILL, Array.isArray(o.high) ? o.high[1] : (o.high ?? q.high * 1.35)],
      section: [shape ? outlined(q, this.r.id) : 'box', (Array.isArray(o.section) && typeof o.section[0] === 'string' ? o.section[1] : (o.section ?? 'arch')) as Section],
      path: [...first, ...(o.via ?? []), to],
      coat: o.coat,
      look: o.look,
      bare: o.bare,
      door: true,
    });
  }
  /** One for every door that has none yet. */
  mouths(o: Partial<WayOptions> & { reveal?: Coat; but?: string[] } = {}) {
    for (const id of Object.keys(this.r.doors)) if (!o.but?.includes(id)) this.mouth(id, o);
    return this;
  }
  private shaft(q: Doorway, o: Dressed & { to?: P; wide?: WayOptions['wide'] }) {
    const down = q.face === 'down',
      [x, y, z] = q.at,
      step = down ? 0.2 : -0.2,
      line = bent([[x - q.wide / 2, z - q.high / 2], [x + q.wide / 2, z - q.high / 2], [x + q.wide / 2, z + q.high / 2], [x - q.wide / 2, z + q.high / 2]]);
    let end = o.to?.[1] ?? y + step * 2;
    while (!o.to && this.open(x, end, z) < 0.1) if (Math.abs((end += step) - y) > 60) throw new Error(`the shaft of ${q.id} finds no open space ${down ? 'over' : 'under'} it`);
    // Who comes by it: out of the roof one falls, out of the floor one steps to a side where there is ground.
    if (!down) this.r.mark(`spawn.${q.id}`, x, y - 1.7, z, q.yaw);
    else {
      const [i, k] = [q.wide / 2 + 1, q.high / 2 + 1],
        free = [[i, 0], [-i, 0], [0, k], [0, -k]].find(([a, b]) => this.open(x + a, end + 1, z + b) > 0.4);
      if (free) this.r.mark(`spawn.${q.id}`, x + free[0], end + 0.1, z + free[1], q.yaw);
    }
    const flare = -(((Array.isArray(o.wide) ? o.wide[1] : (o.wide ?? q.wide)) - q.wide) / 2),
      far = end + step;
    return this.space({ line, floor: down ? false : Math.min(far, y - 0.7), roof: down ? Math.max(far, y + 0.7) : false, wall: down ? [[0, y], [0, Math.min(far, y + 0.6)], [flare, Math.max(far, y + 0.7)]] : [[flare, Math.min(far, y - 0.7)], [0, Math.max(far, y - 0.6)], [0, y]], coat: o.coat, look: o.look });
  }

  /** A slope, a bridge, a stair along any path, with its sides and its underside. It hides nothing and opens nothing: it lies in the hollow. */
  band(o: BandOptions) {
    const pts = o.straight ? o.path : through(o.path),
      long = [0],
      thick = o.thick ?? 0.4;
    for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
    const all = long[long.length - 1],
      at = (l: number): { p: P; r: P2 } => {
        let i = 1;
        while (i < pts.length - 1 && long[i] < l) i++;
        const k = clamp((l - long[i - 1]) / (long[i] - long[i - 1] || 1), 0, 1),
          p = lerp(pts[i - 1], pts[i], k),
          dir = (a: P, b: P): P2 => {
            const q = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
            return [-(b[2] - a[2]) / q, (b[0] - a[0]) / q];
          },
          a = dir(pts[Math.max(0, i - 2)], pts[i]),
          b = dir(pts[i - 1], pts[Math.min(pts.length - 1, i + 1)]),
          [x, z] = [mix(a[0], b[0], k), mix(a[1], b[1], k)],
          q = Math.hypot(x, z) || 1;
        return { p, r: [x / q, z / q] };
      },
      rise = Math.abs(pts[pts.length - 1][1] - pts[0][1]),
      n = o.step ? Math.max(1, Math.ceil(rise / o.step)) : Math.max(1, Math.ceil(all / 1.2)),
      wide = (k: number) => (typeof o.wide === 'number' ? o.wide : o.wide(k)) / 2,
      side = o.side ?? o.coat,
      under = o.under ?? side,
      ts = scale(o.coat),
      ss = scale(side);
    const put = (a: P, b: P, c: P, d: P, coat: Coat, t: P2[], soft?: P[]) => {
      const flat = unit(cross(sub(b, a), sub(Math.hypot(...sub(d, a)) > 1e-3 ? d : c, a)));
      this.loose.push({ c: [a, b, c, d].map((p, i) => ({ p, n: soft?.[i] ?? flat, t: t[i] })) as Face['c'], coat });
    };
    for (let i = 0; i < n; i++) {
      const [l0, l1] = [(all * i) / n, (all * (i + 1)) / n],
        [A, B] = [at(l0), at(l1)],
        climb = pts[pts.length - 1][1] >= pts[0][1],
        // A step is as high as its far end if it goes up, so that one never sinks into the next.
        ya = o.step ? (climb ? B.p[1] : A.p[1]) : A.p[1],
        yb = o.step ? ya : B.p[1],
        [wa, wb] = [wide(l0 / all), wide(l1 / all)],
        e = (q: typeof A, w: number, y: number): P => [q.p[0] + q.r[0] * w, y, q.p[2] + q.r[1] * w],
        [al, ar, bl, br] = [e(A, -wa, ya), e(A, wa, ya), e(B, -wb, yb), e(B, wb, yb)],
        dn = (p: P, y: number): P => [p[0], y, p[2]],
        [ua, ub] = [A.p[1] - thick, B.p[1] - thick],
        flat = (p: P): P2 => [p[0] / ts, -p[2] / ts];
      put(al, ar, br, bl, o.coat, [al, ar, br, bl].map(flat));
      put(dn(ar, ua), dn(al, ua), dn(bl, ub), dn(br, ub), under, [ar, al, bl, br].map(flat));
      const v = (p: P): number => p[1] / ss;
      put(dn(al, ua), al, bl, dn(bl, ub), side, [[l0 / ss, ua / ss], [l0 / ss, v(al)], [l1 / ss, v(bl)], [l1 / ss, ub / ss]]);
      put(ar, dn(ar, ua), dn(br, ub), br, side, [[l0 / ss, v(ar)], [l0 / ss, ua / ss], [l1 / ss, ub / ss], [l1 / ss, v(br)]]);
      if (o.step) {
        // Its front, or the back of the one before.
        const low = climb ? A.p[1] - (i ? 0 : thick) : B.p[1] - (i === n - 1 ? thick : 0),
          w = [0, (wa * 2) / ss];
        if (climb) put(dn(ar, low), dn(al, low), al, ar, side, [[w[1], low / ss], [w[0], low / ss], [w[0], v(al)], [w[1], v(ar)]]);
        else put(dn(bl, low), dn(br, low), br, bl, side, [[w[0], low / ss], [w[1], low / ss], [w[1], v(br)], [w[0], v(bl)]]);
      }
    }
    if (!o.step) {
      const [A, B] = [at(0), at(all)],
        [wa, wb] = [wide(0), wide(1)],
        e = (q: typeof A, w: number, y: number): P => [q.p[0] + q.r[0] * w, q.p[1] - y, q.p[2] + q.r[1] * w];
      put(e(A, wa, thick), e(A, -wa, thick), e(A, -wa, 0), e(A, wa, 0), side, [[0, 0], [(wa * 2) / ss, 0], [(wa * 2) / ss, thick / ss], [0, thick / ss]]);
      put(e(B, -wb, thick), e(B, wb, thick), e(B, wb, 0), e(B, -wb, 0), side, [[0, 0], [(wb * 2) / ss, 0], [(wb * 2) / ss, thick / ss], [0, thick / ss]]);
    }
    return this;
  }

  /** Cut everything to what can be seen of it, and hand it to the Mason. */
  done() {
    this.pieces.forEach((q, i) => {
      for (const f of q.faces) {
        // Most pieces are nowhere near.
        const lo = [0, 1, 2].map((k) => Math.min(...f.c.map((c) => c.p[k])) - 0.6),
          hi = [0, 1, 2].map((k) => Math.max(...f.c.map((c) => c.p[k])) + 0.6),
          by = (o: Piece) => o.lo.every((v, k) => v < hi[k]) && o.hi.every((v, k) => v > lo[k]),
          before = this.pieces.slice(0, i).filter(by),
          after = this.pieces.slice(i + 1).filter(by),
          was = (p: P, n: P, e: number) => sum(before, p[0] + n[0] * e, p[1] + n[1] * e, p[2] + n[2] * e);
        // More than 0: something else has the place. Where two lie in one plane the earlier one is drawn.
        this.cut(f, (p, n) => {
          const e = 0.004;
          let g = was(p, n, e) * (q.open ? 1 : -1);
          for (const o of after) {
            const k = o.open ? -e : e;
            g = Math.max(g, inside(o, p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k));
          }
          if (g <= 0 || g > LAP) return g;
          // On the edge. Two floors in one plane meet there, anything else goes a little further.
          return q.open && was(p, n, 0.003) > 0 && was(p, n, -0.003) < 0 ? g : g - LAP;
        });
      }
    });
    // What of a band is in the solid nobody sees.
    for (const f of this.loose) this.cut(f, (p) => -this.open(...p) - 0.12);
    this.pieces = [];
    this.loose = [];
  }

  /* ---------- how it is done ---------- */

  private dress(o: Dressed) {
    const wall = o.coat?.wall ?? this.coats.wall ?? {},
      floor = o.coat?.floor ?? this.coats.floor ?? wall,
      roof = o.coat?.roof ?? this.coats.roof ?? wall;
    return { wall, floor, roof, look: o.look ?? this.look };
  }
  /** Lowest and highest a wall has to go for a floor and a roof that aren't level. */
  private span(line: Line, floor: Height | false, roof: Height | false): [number, number][] {
    const all = (h: Height | false, up: number) => {
      if (h === false) return up;
      if (typeof h === 'number') return h;
      return line.dots.reduce((v, q) => (up > 0 ? Math.max(v, h(q.x, q.z, 0)) : Math.min(v, h(q.x, q.z, 0))), up > 0 ? -Infinity : Infinity);
    };
    return [[0, all(floor, -1)], [0, all(roof, 1)]];
  }
  /** The wall as it is drawn: a little way on behind the floor and the roof, and as far as the highest place of a roof that isn't level. */
  private reach(line: Line, wall: Profile, inn: Inn, low: Lay | null, high: Lay | null): Profile {
    const [[i0, y0], [i1, y1]] = [wall[0], wall[wall.length - 1]],
      end = (h: Lay | null, y: number, up: 1 | -1) =>
        !h
          ? y
          : up * (h.level ? BEHIND : 0.3) +
            line.dots.reduce((v, p, i) => {
              const q = line.dots[(i + 1) % line.dots.length];
              // Between two dots a roof may well be higher than over both.
              for (const k of h.level ? [0] : [0, 0.25, 0.5, 0.75]) {
                const a = inn({ i, along: k * line.edge(i)[0] }, y);
                v = up * Math.max(up * v, up * h.height(mix(p.x + p.mx * a, q.x + q.mx * a, k), mix(p.z + p.mz * a, q.z + q.mz * a, k)));
              }
              return v;
            }, y),
      [a, b] = [end(low, y0, -1), end(high, y1, 1)];
    return [...(a < y0 ? [[i0, a] as [number, number]] : []), ...wall, ...(b > y1 ? [[i1, b] as [number, number]] : [])];
  }
  private bounds(line: Line, wall: Profile, low: Lay | null, high: Lay | null) {
    const out = Math.max(0, ...wall.map(([i]) => -i)) + 0.5,
      ys = wall.map(([, y]) => y);
    return { lo: [line.lo[0] - out, Math.min(...ys, low?.lo ?? Infinity) - 0.2, line.lo[1] - out] as P, hi: [line.hi[0] + out, Math.max(...ys, high?.hi ?? -Infinity) + 0.2, line.hi[1] + out] as P };
  }

  private wall(piece: Piece, line: Line, wall: Profile, bulge: Bulge | undefined, coats: ReturnType<Hollow['dress']>, face: 1 | -1, past: ((p: P) => number) | null, ground: (p: P) => number) {
    const { dots } = line,
      n = dots.length,
      size0 = scale(coats.wall),
      // As many whole tiles as go round it.
      size = line.long / Math.max(1, Math.round(line.long / size0)),
      foot = coats.wall.foot,
      shade = foot ? (p: P) => 1 - foot * (1 - clamp((p[1] - ground(p)) / 2.4, 0, 1)) ** 2 : undefined,
      rows: { i: number; y: number; v: number; a: P2; b: P2 }[] = [];
    // In pieces that take the light, and with an edge wherever the profile has one.
    let v = 0;
    const dir = (k: number): P2 => {
        const [[i0, y0], [i1, y1]] = [wall[k], wall[k + 1]],
          l = Math.hypot(i1 - i0, y1 - y0) || 1;
        return [(i1 - i0) / l, (y1 - y0) / l];
      },
      soft = (k: number, own: P2): P2 => {
        if (k <= 0 || k >= wall.length - 1) return own;
        const [a, b] = [dir(k - 1), dir(k)];
        return a[0] * b[0] + a[1] * b[1] > 0.8 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : own;
      };
    for (const { k, t, i, y, l } of rowed(wall)) {
      const d = dir(k),
        [a, b] = [soft(k, d), soft(k + 1, d)],
        way = (t: number): P2 => [mix(a[0], b[0], t), mix(a[1], b[1], t)],
        whole = Math.hypot(wall[k + 1][0] - wall[k][0], wall[k + 1][1] - wall[k][1]);
      rows.push({ i, y, v, a: way(t), b: way(t + l / whole) });
      v += l;
    }
    const [ie, ye] = wall[wall.length - 1];
    rows.push({ i: ie, y: ye, v, a: [0, 1], b: [0, 1] });
    const corner = (k: number, j: number, edge: number, up: P2): Corner => {
        const q = dots[k % n],
          row = rows[j],
          s = k === n ? line.long : q.s,
          i = row.i + (bulge?.(s, row.y) ?? 0),
          // Which way the wall looks here: along its own edge at a corner, between the two on a curve.
          e = dots[edge],
          f = dots[(edge + 1) % n],
          l = Math.hypot(f.x - e.x, f.z - e.z),
          m = Math.hypot(q.mx, q.mz);
        let [nx, nz] = q.sharp ? [-(f.z - e.z) / l, (f.x - e.x) / l] : [q.mx / m, q.mz / m];
        let slope = up[0] / Math.max(0.02, up[1]);
        if (Math.abs(up[1]) < 0.02) slope = Math.sign(up[0]) * 50;
        if (bulge) {
          const h = 0.15,
            along = (bulge(s + h, row.y) - bulge(s - h, row.y)) / (2 * h);
          slope += (bulge(s, row.y + h) - bulge(s, row.y - h)) / (2 * h);
          [nx, nz] = [nx - nz * along, nz + nx * along];
        }
        const w = unit([nx, -slope, nz]);
        return { p: [q.x + q.mx * i, row.y, q.z + q.mz * i], n: face > 0 ? w : unit([-w[0], slope * Math.hypot(w[0], w[2]), -w[2]]), t: [(face * s) / size, row.v / size0] };
      };
    for (let j = 0; j < rows.length - 1; j++)
      for (let k = 0; k < n; k++) {
        const { a, b } = rows[j],
          [p, q, c, d] = [corner(k, j, k, a), corner(k + 1, j, k, a), corner(k + 1, j + 1, k, b), corner(k, j + 1, k, b)];
        const four: Face['c'] = face > 0 ? [p, q, c, d] : [p, d, c, q];
        for (const part of past ? clipped(four, past) : [four]) piece.faces.push({ c: part, coat: coats.wall, look: coats.look, shade });
      }
  }

  /** A floor (`up`) or a roof, cut to the outline it lies in. */
  private sheet(piece: Piece, line: Line, h: Lay, inn: Inn, coat: Coat, look: Looks | undefined, up: boolean) {
    const size = scale(coat),
      out = (p: P) => {
        const n = line.near(p[0], p[2]);
        return inn(n, p[1]) - n.d - 0.004;
      },
      at = (i: number, k: number): Corner => {
        const [x, z] = [h.x0 + i * h.cell, h.z0 + k * h.cell],
          [dx, dz] = h.slope(i, k);
        return { p: [x, h.at(i, k), z], n: unit(up ? [-dx, 1, -dz] : [dx, -1, dz]), t: [x / size, (up ? -z : z) / size] };
      };
    for (let i = 0; i < h.nx; i++)
      for (let k = 0; k < h.nz; k++) {
        const [a, b, c, d] = [at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)];
        for (const part of clipped(up ? [a, b, c, d] : [a, d, c, b], out)) piece.faces.push({ c: part, coat, look });
      }
  }

  private cut(f: Face, hidden: (p: P, n: P) => number) {
    for (const part of clipped(f.c, hidden)) this.put(f, part);
  }
  private put(f: Face, c: Face['c']) {
    const coat = { ...f.coat, foot: undefined, cell: 99 },
      soft: { nor: P[]; tint?: number[]; glow?: number[] } = { nor: c.map((q) => q.n) };
    if (f.look) {
      const all = c.map((q) => f.look!(q.p, q.n));
      soft.tint = all.map((v) => (typeof v === 'number' ? v : v[0]));
      soft.glow = all.map((v) => (typeof v === 'number' ? (coat.glow ?? 0) : v[1]));
    }
    if (f.shade) soft.tint = c.map((q, i) => darker(soft.tint?.[i] ?? coat.tint ?? 0xffffff, f.shade!(q.p)));
    this.m.quad(c[0].p, c[1].p, c[2].p, c[3].p, coat, c.map((q) => q.t), soft);
  }
}

/* ---------- arithmetic ---------- */

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  lerp = (a: P, b: P, k: number): P => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)],
  darker = (tint: number, k: number) => [16, 8, 0].reduce((v, b) => v | (Math.round(((tint >> b) & 255) * k ** 0.45) << b), 0),
  lift = (p: P, y: number): P => [p[0], p[1] + y, p[2]],
  scale = (c: Coat) => c.uv ?? laid(c.tex),
  widen = (q: Piece, p: P) => {
    for (let k = 0; k < 3; k++) {
      q.lo[k] = Math.min(q.lo[k], p[k] - 0.1);
      q.hi[k] = Math.max(q.hi[k], p[k] + 0.1);
    }
  };
/** A piece's field, or roughly how far off it is for whatever is nowhere near. */
function inside(q: Piece, x: number, y: number, z: number) {
  const far = Math.max(q.lo[0] - x, x - q.hi[0], q.lo[1] - y, y - q.hi[1], q.lo[2] - z, z - q.hi[2]);
  return far > 0 ? -far - 0.1 : q.field(x, y, z);
}
/** What all of them come to, the later ones over the earlier. */
function sum(pieces: Piece[], x: number, y: number, z: number) {
  let s = -99;
  for (const q of pieces) {
    const f = inside(q, x, y, z);
    s = q.open ? Math.max(s, f) : Math.min(s, -f);
  }
  return s;
}
/** The bulge as it can be built: the same at both ends of the line, and nothing new above or below the wall. */
function closed(line: Line, wall: Profile, bulge: SpaceOptions['bulge']): Bulge | undefined {
  const [lo, hi] = [wall[0][1], wall[wall.length - 1][1]];
  return bulge && ((s, y) => bulge(s >= line.long ? s - line.long : s < 0 ? s + line.long : s, clamp(y, lo, hi), line.long));
}
/** The heights at which a wall is cut into pieces. */
function* rowed(wall: Profile): Generator<{ k: number; t: number; i: number; y: number; l: number }> {
  for (let k = 0; k < wall.length - 1; k++) {
    const [[i0, y0], [i1, y1]] = [wall[k], wall[k + 1]],
      l = Math.hypot(i1 - i0, y1 - y0);
    if (l < 1e-4) continue;
    const n = Math.max(1, Math.ceil(l / CELL - 0.05));
    for (let j = 0; j < n; j++) yield { k, t: j / n, i: mix(i0, i1, j / n), y: mix(y0, y1, j / n), l: l / n };
  }
}
/** How far in a wall is, at any place of it, as it is built: between two dots and between two rows it is straight, whatever the bulge does there. */
function profile(line: Line, wall: Profile, bulge: Bulge | undefined): Inn {
  const rows: { i: number; y: number }[] = [...rowed(wall)],
    [i1, y1] = wall[wall.length - 1],
    n = line.dots.length;
  rows.push({ i: i1, y: y1 });
  const more = bulge && rows.map((q) => line.dots.map((d) => q.i + bulge(d.s, q.y))),
    edges = line.dots.map((_, i) => line.edge(i));
  return ({ i: dot, along }, y) => {
    let j = 1;
    while (j < rows.length - 1 && rows[j].y < y) j++;
    const [a, b] = [rows[j - 1], rows[j]],
      t = b.y === a.y ? 1 : clamp((y - a.y) / (b.y - a.y), 0, 1),
      next = (dot + 1) % n;
    if (!more) return mix(a.i, b.i, t);
    // The four corners of the piece of wall that is there: how far in, and how far along. It is folded from its foot on the left to its top on
    // the right, as it is drawn, and on either side of the fold a plane goes through three of them.
    const [p, q, c, d] = [more[j - 1][dot], more[j - 1][next], more[j][next], more[j][dot]],
      [long, from, to] = edges[dot],
      [P, Q, C, D] = [from * p, long + to * q, long + to * c, from * d],
      k = (along - P - t * (C - Q)) / Math.max(1e-3, Q - P);
    if (k >= t) return p + Math.min(k, 1) * (q - p) + t * (c - q);
    const o = (along - P - t * (D - P)) / Math.max(1e-3, C - D);
    return p + t * (d - p) + clamp(o, 0, t) * (c - d);
  };
}
/** Every section has as many points as every other, evenly along it, so that any can turn into any. */
function across(s: Section, N = 14): P2[] {
  const
    round = (k: number, from: number): P2[] => Array.from({ length: k + 1 }, (_, i) => [-Math.cos((i / k) * Math.PI), from + (1 - from) * Math.sin((i / k) * Math.PI)]),
    line: P2[] = typeof s !== 'string' ? s : s === 'box' ? [[-1, 0], [-1, 1], [1, 1], [1, 0]] : s === 'tent' ? [[-1, 0], [-0.72, 0.42], [0, 1], [0.72, 0.42], [1, 0]] : s === 'round' ? [[-0.62, 0], [-0.9, 0.22], [-1, 0.5], ...round(12, 0.5).slice(1, -1), [1, 0.5], [0.9, 0.22], [0.62, 0]] : [[-1, 0], ...round(16, 0.52), [1, 0]],
    long = [0];
  // The corners of a box have to be points of it, or the opening of a door would lose them.
  if (s === 'box') {
    const k = Math.round((N + 1) / 3),
      t = N + 2 - 2 * (k + 1);
    return Array.from({ length: k + 1 }, (_, i): P2 => [-1, i / k]).concat(Array.from({ length: t }, (_, i): P2 => [-1 + (2 * (i + 1)) / (t + 1), 1]), Array.from({ length: k + 1 }, (_, i): P2 => [1, 1 - i / k]));
  }
  for (let i = 1; i < line.length; i++) long.push(long[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return Array.from({ length: N + 2 }, (_, j) => {
    const l = (long[long.length - 1] * j) / (N + 1);
    let i = 1;
    while (i < line.length - 1 && long[i] < l) i++;
    const k = clamp((l - long[i - 1]) / (long[i] - long[i - 1]), 0, 1);
    return [mix(line[i - 1][0], line[i][0], k), mix(line[i - 1][1], line[i][1], k)];
  });
}
/** Metres inside a section, whose floor closes it. */
function ringed(ring: P2[], a: number, b: number) {
  let best = Infinity,
    odd = false;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [ax, ay] = ring[i],
      [bx, by] = ring[(i + 1) % n],
      ex = bx - ax,
      ey = by - ay,
      k = clamp(((a - ax) * ex + (b - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1);
    best = Math.min(best, Math.hypot(a - ax - k * ex, b - ay - k * ey));
    if (ay > b !== by > b && a < ax + ((b - ay) / ey) * ex) odd = !odd;
  }
  return odd ? best : -best;
}
/**
 * What is left of a face where `g` is not more than 0: whole, gone, or cut along the line where it changes. That line is followed to a few
 * millimetres, corners and all; along its own sides the face gets no point its neighbour hasn't, or light would come through between them.
 */
function clipped(c: Face['c'], g: (p: P, n: P) => number): Face['c'][] {
  type Dot2 = { u: number; v: number; g: number };
  const blend = (u: number, v: number): Corner => {
      if ((u === 0 || u === 1) && (v === 0 || v === 1)) return c[v ? (u ? 2 : 3) : u ? 1 : 0];
      // As the card draws it: two triangles, with the fold from the first corner to the third.
      const w = [1 - Math.max(u, v), Math.max(0, u - v), Math.min(u, v), Math.max(0, v - u)],
        f = (k: 'p' | 'n' | 't', i: number) => c[0][k][i] * w[0] + c[1][k][i] * w[1] + c[2][k][i] * w[2] + c[3][k][i] * w[3];
      return { p: [f('p', 0), f('p', 1), f('p', 2)], n: unit([f('n', 0), f('n', 1), f('n', 2)]), t: [f('t', 0), f('t', 1)] };
    },
    of = (u: number, v: number) => {
      const q = blend(u, v);
      return g(q.p, q.n);
    },
    far = (a: number, b: number) => Math.hypot(...sub(c[a].p, c[b].p)),
    [U, V] = [Math.max(far(0, 1), far(2, 3), 1e-3), Math.max(far(0, 3), far(1, 2), 1e-3)],
    size = Math.max(U, V),
    few = [of(0.5, 0.5), ...c.map((q) => g(q.p, q.n))];
  // Far enough from any edge for the whole face.
  if (few.every((v) => v < -size * 0.8)) return [c];
  if (few.every((v) => v > size * 0.8)) return [];
  const up = unit(cross(sub(c[1].p, c[0].p), sub(c[2].p, c[0].p))),
    out3 = sub(c[3].p, c[0].p),
    // Not flat: the halves are cut one by one, or a piece might lie across the fold.
    folded = c[3] !== c[2] && Math.abs(out3[0] * up[0] + out3[1] * up[1] + out3[2] * up[2]) > 0.002,
    look = (step: number) => {
      const [mu, mv] = [Math.max(1, Math.ceil(U / step)), Math.max(1, Math.ceil(V / step))],
        [nu, nv] = folded ? [Math.max(mu, mv), Math.max(mu, mv)] : [mu, mv],
        at: Dot2[][] = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => ({ u: i / nu, v: j / nv, g: of(i / nu, j / nv) }))),
        all = at.flat();
      return { nu, nv, at, near: Math.min(...all.map((q) => Math.abs(q.g))), kept: all.every((q) => q.g <= 0), gone: all.every((q) => q.g > 0) };
    };
  // Once over it lightly; where there is a cut, or might be the tip of one, with care.
  let seen = look(0.6);
  if (seen.kept !== seen.gone && seen.near > 0.45) return seen.kept ? [c] : [];
  seen = look(0.2);
  if (seen.kept) return [c];
  if (seen.gone) return [];
  const { nu, nv, at } = seen;
  return (folded ? [1, -1] : [0]).flatMap((half) => pared(half));

  function pared(half: number): Face['c'][] {
    // Every little square gives the outline of what it keeps. What two of them share cancels out, and the outline of the whole is left.
    const edges = new Map<string, { a: Dot2; b: Dot2; times: number }>(),
      key = (a: Dot2) => `${Math.round(a.u * 1e6)},${Math.round(a.v * 1e6)}`,
      cross2 = (o: Dot2, a: Dot2, b: Dot2) => ((a.u - o.u) * (b.v - o.v) - (a.v - o.v) * (b.u - o.u)) * U * V,
      cuts = new Map<string, Dot2>(),
      crossing = (a: Dot2, b: Dot2): Dot2 => {
        const name = [key(a), key(b)].sort().join('|');
        let q = cuts.get(name);
        if (!q) {
          let [lo, hi] = a.g <= 0 ? [a, b] : [b, a];
          for (let s = 0; s < 9; s++) {
            const [u, v] = [(lo.u + hi.u) / 2, (lo.v + hi.v) / 2],
              m = { u, v, g: of(u, v) };
            if (m.g <= 0) lo = m;
            else hi = m;
          }
          cuts.set(name, (q = { ...lo, g: 0 }));
        }
        return q;
      },
      /** The line between two points of the cut, with as many more as it takes. The kept side is on its left. */
      follow = (a: Dot2, b: Dot2, deep: number): Dot2[] => {
        const [du, dv] = [(b.u - a.u) * U, (b.v - a.v) * V],
          l = Math.hypot(du, dv);
        if (deep > 4 || l < 0.04) return [b];
        const [lu, lv] = [-dv / l / U, du / l / V],
          [mu, mv] = [(a.u + b.u) / 2, (a.v + b.v) / 2],
          go = (t: number): Dot2 => ({ u: mu + lu * t, v: mv + lv * t, g: 0 }),
          kept = of(mu, mv) <= 0,
          sign = kept ? -1 : 1;
        let [x, y] = [0, 0];
        for (const t of [0.004, 0.12 * l, 0.3 * l, 0.55 * l]) {
          const q = go(t * sign);
          if (q.u < 0 || q.u > 1 || q.v < 0 || q.v > 1 || (q.u - q.v) * half < 0) return [b];
          if (of(q.u, q.v) <= 0 !== kept) {
            y = t;
            break;
          }
          x = t;
        }
        if (!y || y <= 0.004) return [b];
        for (let s = 0; s < 6; s++) {
          const t = (x + y) / 2,
            q = go(t * sign);
          if (of(q.u, q.v) <= 0 === kept) x = t;
          else y = t;
        }
        const m = go((kept ? x : y) * sign);
        return [...follow(a, m, deep + 1), ...follow(m, b, deep + 1)];
      };
    const whole = (i: number, j: number) =>
      i >= 0 && j >= 0 && i < nu && j < nv && (!half || (i - j) * half > 0) && at[i][j].g <= 0 && at[i + 1][j].g <= 0 && at[i][j + 1].g <= 0 && at[i + 1][j + 1].g <= 0;
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        if ((i - j) * half < 0) continue;
        const all = [at[i][j], at[i + 1][j], at[i + 1][j + 1], at[i][j + 1]],
          four = half && i === j ? all.filter((_, k) => k !== (half > 0 ? 3 : 1)) : all,
          poly: { q: Dot2; cut: boolean }[] = [];
        four.forEach((a, k) => {
          const b = four[(k + 1) % four.length];
          if (a.g <= 0) poly.push({ q: a, cut: false });
          if (a.g <= 0 !== b.g <= 0) poly.push({ q: crossing(a, b), cut: a.g <= 0 });
        });
        const inner = whole(i, j);
        poly.forEach(({ q: a, cut }, k) => {
          // Between two whole ones there is no line, and most of them are.
          if (inner && whole(i + [0, 1, 0, -1][k], j + [-1, 0, 1, 0][k])) return;
          const b = poly[(k + 1) % poly.length].q;
          let from = a;
          for (const to of cut ? follow(a, b, 0) : [b]) {
            const [x, y] = [key(from), key(to)];
            if (x === y) continue;
            // The same piece of line can come twice, where a cut runs into a corner.
            const back = edges.get(y + '|' + x),
              same = edges.get(x + '|' + y);
            if (back && !--back.times) edges.delete(y + '|' + x);
            if (same) same.times++;
            else if (!back) edges.set(x + '|' + y, { a: from, b: to, times: 1 });
            from = to;
          }
        });
      }
    const next = new Map<string, Dot2[]>();
    for (const { a, b, times } of edges.values()) next.set(key(a), [...(next.get(key(a)) ?? []), ...Array<Dot2>(times).fill(b)]);
    const loops: Dot2[][] = [];
    for (const start of [...next.keys()]) {
      while (next.get(start)?.length) {
        const loop: Dot2[] = [];
        let k = start;
        do {
          const e = next.get(k)?.pop();
          if (!e) break;
          loop.push(e);
          k = key(e);
        } while (k !== start);
        // Only where it turns, by more than a few millimetres. A corner of the face itself is a corner of its neighbours as well and stays.
        const all = loop.length,
          stays = loop.map(() => true),
          off = (q: Dot2, a: Dot2, b: Dot2) => Math.abs(cross2(a, q, b)) / Math.max(1e-6, Math.hypot((a.u - b.u) * U, (a.v - b.v) * V)),
          beside = (i: number, d: number) => {
            let k = (i + d + all) % all;
            while (!stays[k] && k !== i) k = (k + d + all) % all;
            return k;
          };
        for (const least of [1e-5, 0.002, 0.003])
          loop.forEach((q, i) => {
            if (!stays[i] || ((q.u === 0 || q.u === 1) && (q.v === 0 || q.v === 1))) return;
            const [a, b] = [beside(i, -1), beside(i, 1)];
            if (a === b) return;
            for (let k = (a + 1) % all; k !== b; k = (k + 1) % all) if (off(loop[k], loop[a], loop[b]) > least) return;
            stays[i] = false;
          });
        const turns = loop.filter((_, i) => stays[i]);
        if (turns.length > 2) loops.push(turns);
      }
    }
    const area = (l: Dot2[]) => l.reduce((v, a, i) => v + a.u * l[(i + 1) % l.length].v - a.v * l[(i + 1) % l.length].u, 0),
      outer = loops.filter((l) => area(l) > 0);
    // A hole is joined to what is round it by a cut there and back, the shortest that crosses nothing. One no larger than a hand is filled:
    // that is two floors a millimetre apart.
    const holes = loops.filter((l) => area(l) * U * V < -0.08),
      apart = (a: Dot2, b: Dot2, p: Dot2, q: Dot2) => cross2(a, b, p) * cross2(a, b, q) >= 0 || cross2(p, q, a) * cross2(p, q, b) >= 0;
    while (holes.length) {
      const sides = [...outer, ...holes].flatMap((l) => l.map((a, i): [Dot2, Dot2] => [a, l[(i + 1) % l.length]])),
        tries: { q: number; hole: Dot2[]; l: Dot2[]; i: number; j: number }[] = [];
      for (const hole of holes) for (const l of outer) l.forEach((a, i) => hole.forEach((b, j) => tries.push({ q: Math.hypot((a.u - b.u) * U, (a.v - b.v) * V), hole, l, i, j })));
      tries.sort((a, b) => a.q - b.q);
      const best = tries.find(({ hole, l, i, j }) => sides.every(([p, q]) => apart(l[i], hole[j], p, q))) ?? tries[0];
      if (!best) break;
      const { hole, l, i, j } = best;
      l.splice(i + 1, 0, ...hole.slice(j), ...hole.slice(0, j + 1), l[i]);
      holes.splice(holes.indexOf(hole), 1);
    }
    const out: Face['c'][] = [];
    for (const loop of outer) {
      const tris: [Dot2, Dot2, Dot2][] = [],
        left = [...loop],
        holds = (a: Dot2, b: Dot2, d: Dot2, q: Dot2) => q !== a && q !== b && q !== d && cross2(a, b, q) > 1e-9 && cross2(b, d, q) > 1e-9 && cross2(d, a, q) > 1e-9;
      while (left.length > 2) {
        let best = -1,
          good = -Infinity;
        for (let i = 0; i < left.length; i++) {
          const [a, b, d] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]],
            x = cross2(a, b, d);
          if (x <= 1e-9 || left.some((q) => holds(a, b, d, q))) continue;
          // The best of the ears is the one least like a splinter.
          const long = Math.max(Math.hypot((a.u - b.u) * U, (a.v - b.v) * V), Math.hypot((b.u - d.u) * U, (b.v - d.v) * V), Math.hypot((a.u - d.u) * U, (a.v - d.v) * V)),
            worth = x / (long * long);
          if (worth > good) [good, best] = [worth, i];
        }
        if (best < 0) break;
        tris.push([left[(best + left.length - 1) % left.length], left[best], left[(best + 1) % left.length]]);
        left.splice(best, 1);
      }
      // Two and two make a quad, if they lie so.
      while (tris.length) {
        const [a, b, d] = tris.shift()!,
          k = tris.findIndex((t) => t.includes(a) && t.includes(d) && !t.includes(b)),
          e = k < 0 ? null : tris[k].find((q) => q !== a && q !== d)!;
        if (e && cross2(b, d, e) > 1e-9 && cross2(e, a, b) > 1e-9) {
          tris.splice(k, 1);
          out.push([a, b, d, e].map((q) => blend(q.u, q.v)) as Face['c']);
        } else {
          const [x, y, z] = [a, b, d].map((q) => blend(q.u, q.v));
          out.push([x, y, z, z]);
        }
      }
    }
    return out;
  }
}
