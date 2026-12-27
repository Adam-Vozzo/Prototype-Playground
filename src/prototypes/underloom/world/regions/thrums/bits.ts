/**
 * What rooms in the Thrums are put together from, so that every one of them is visibly borne by something: the bay between timbers,
 * the bundled road on its cables, the shelf on its brackets. Finer pieces are in world/kits/thrums.ts.
 */
import { Matrix4, Vector3 } from 'three';
import * as c from '../../kits/common';
import * as k from '../../kits/thrums';
import type { Coat, P } from '../../../areas/mason';
import type { Mason } from '../../../areas/mason';
import type { ShapeKit } from '../../types';
import { laced } from '../../../player/holds';

export { c, k };
export type { Coat, Mason, P, ShapeKit };
export const oak: Coat = { tex: 'wetwood', tint: 0x75644c, solid: 'wood', foot: 0.2, cell: 3 };
export const boards: Coat = { tex: 'wetwood', tint: 0x9c8a6a, solid: 'wood', foot: 0.3 };
export const dark: Coat = { tex: 'wetwood', tint: 0x40362a, solid: 'wood', cell: 4 };
type Side = 'n' | 's' | 'e' | 'w';

/** Boards of the sheet called 'plank' that have no knot in them: from where to where each lies, and where the joint across it is, in its 128 dots. */
const GRAIN = [[30, 44, 32], [73, 85, 50], [102, 113, 112], [61, 70, 32]] as const;
/**
 * A squared timber from a to b, as an adze leaves it: its edges off and worn pale, the grain along it without a joint, and at either end the
 * rings it grew by. `up` says which way its height lies, for one that stands. `end` is what colour it is where it was sawn (0 for none to be
 * seen), `cut` how wide its chamfers are. Its coat's sheet has to be 'plank'.
 */
export function baulk(m: Mason, a: P, b: P, w: number, h: number, coat: Coat, o: { end?: number; cut?: number; up?: P } = {}) {
  const [A, z] = [new Vector3(...a), new Vector3(...b).sub(new Vector3(...a))],
    long = z.length(),
    x = new Vector3(...(o.up ?? [0, 1, 0])).cross(z.normalize());
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  const [W, H, k] = [w / 2, h / 2, o.cut ?? Math.min(w, h) * 0.13],
    // No two alike, and each the same every time.
    luck = (n: number) => Math.abs(Math.sin(a[0] * 12.9 + a[1] * 78.2 + a[2] * 37.7 + n * 4.1) * 43758.5) % 1,
    ring: [number, number][] = [[-W + k, H], [W - k, H], [W, H - k], [W, k - H], [W - k, -H], [k - W, -H], [-W, k - H], [-W, H - k]],
    tint = coat.tint ?? 0xffffff,
    // As far as a board of that sheet goes without its joint; what is longer goes back along it.
    RUN = 2.6;
  m.with(new Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(A), () => {
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % 8],
        wide = Math.hypot(q[0] - p[0], q[1] - p[1]),
        [lo, hi, joint] = GRAIN[Math.floor(luck(i) * 4) % 4],
        parts = i % 2 ? 1 : Math.max(1, Math.round(wide / 0.34)),
        face = i % 2 ? { ...coat, tint: c.shade(tint, 1.2) } : coat,
        off = luck(i + 9) * Math.max(0, RUN - long),
        at = (t: number, l: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, l];
      for (let l = 0, turn = 0; l < long - 0.01; l += RUN, turn++) {
        const e = Math.min(long, l + RUN),
          v = (d: number) => (joint + 6 + ((turn % 2 ? RUN - d : d) + (turn ? 0 : off)) * 42.6) / 128;
        for (let n = 0; n < parts; n++) {
          const u = (t: number) => (lo + (hi - lo) * (i % 2 ? t * 0.3 : (n + t) % 2 ? 1 : 0)) / 128;
          m.quad(at(n / parts, e), at((n + 1) / parts, e), at((n + 1) / parts, l), at(n / parts, l), face, [[u(0), v(e - l)], [u(1), v(e - l)], [u(1), v(0)], [u(0), v(0)]]);
        }
      }
    });
    if (o.end === 0) return;
    const end = c.shade(o.end ?? c.shade(tint, 1.2), 0.9 + luck(3) * 0.2);
    for (const far of [false, true]) {
      const [hx, hy] = [(luck(far ? 5 : 6) - 0.5) * W, (luck(far ? 7 : 8) - 0.5) * H],
        at = (s: number, out: number) => (far ? [...ring].reverse() : ring).map(([p, q]): P => [p * s + hx * (1 - s), q * s + hy * (1 - s), far ? long + out : -out]),
        face: Coat = { tex: 'plain', tint: end, solid: coat.solid, cell: 99, glow: coat.glow };
      m.poly(at(1, 0), face);
      for (const [s, t, out] of [[0.74, 0.88, 0.008], [0.6, 1, 0.014], [0.24, 0.8, 0.02]] as const) m.poly(at(s, out), { ...face, tint: c.shade(end, t), solid: false });
      // And the crack every squared log gets, from its heart to the nearest side.
      const Z = far ? long + 0.026 : -0.026,
        way = luck(far ? 1 : 2) * Math.PI * 2,
        [cx, cy] = [Math.cos(way), Math.sin(way)],
        far1 = Math.min(Math.abs((W * 0.9 - hx * Math.sign(cx)) / (cx || 1e-3)), Math.abs((H * 0.9 - hy * Math.sign(cy)) / (cy || 1e-3))),
        t = Math.min(W, H) * 0.07;
      m.quad([hx, hy, Z], [hx + cx * far1 - cy * t, hy + cy * far1 + cx * t, Z], [hx + cx * far1 + cy * t, hy + cy * far1 - cx * t, Z], [hx, hy, Z], { ...face, tint: c.shade(end, 0.45), solid: false, double: true });
    }
  });
}

/** Do something in the frame of one wall: x runs along it left to right seen from inside, y up, z = 0 its inner face, +z into the room. */
export function onWall(r: ShapeKit, m: Mason, side: Side, build: (long: number, doors: { x: number; y: number; w: number; h: number }[]) => void, thick = 0.6) {
  const across = side === 'n' || side === 's',
    long = (across ? r.w : r.d) / 2 - 0.6,
    deep = (across ? r.d : r.w) / 2 - thick,
    yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side],
    doors = Object.values(r.doors)
      .filter((q) => q.face === side)
      .map((q) => ({ x: side === 'n' ? q.at[0] : side === 's' ? -q.at[0] : side === 'e' ? q.at[2] : -q.at[2], y: q.at[1], w: q.wide, h: q.high }));
  m.at(-Math.sin(yaw) * deep, 0, -Math.cos(yaw) * deep, yaw, () => build(long, doors));
}
/**
 * The frame of a bay on one wall: posts from `from` to `to` about every `every` metres, and rails across them. They keep clear of doors.
 * `skip` leaves out what would stand in the way, given x along the wall and y.
 */
export function timbers(m: Mason, r: ShapeKit, sides: string, o: { every?: number; rails?: number[]; from?: number; to?: number; w?: number; coat?: Coat; skip?: (side: Side, x: number, y: number) => boolean } = {}) {
  const w = o.w ?? 0.83,
    coat = o.coat ?? oak,
    y0 = o.from ?? 0,
    y1 = o.to ?? r.h - 0.6;
  for (const side of sides as unknown as Iterable<Side>)
    onWall(r, m, side, (long, doors) => {
      const n = Math.max(1, Math.round((2 * long) / (o.every ?? 8)));
      for (let i = 0; i <= n; i++) {
        let x = -long + w / 2 + ((2 * long - w) * i) / n;
        for (const q of doors) if (Math.abs(x - q.x) < (q.w + w) / 2 + 0.25) x = q.x + (x >= q.x && q.x + q.w / 2 + w < long ? 1 : -1) * ((q.w + w) / 2 + 0.25);
        if (Math.abs(x) > long - w / 2 + 0.01 || o.skip?.(side, x, -1)) continue;
        m.box(x, y0, 0.18, w, y1 - y0, 0.4, coat, 'bt');
      }
      for (const y of o.rails ?? []) {
        // In pieces, where doors are in the way.
        let a = -long;
        const cuts = doors.filter((q) => y + 0.5 > q.y - 0.2 && y - 0.5 < q.y + q.h + 0.2).sort((p, q) => p.x - q.x);
        for (const q of [...cuts, { x: long + 50, w: 100 }]) {
          const b = Math.min(long, q.x - q.w / 2 - 0.25);
          if (b - a > 0.8 && !o.skip?.(side, (a + b) / 2, y)) m.box((a + b) / 2, y - w * 0.4, 0.13, b - a, w * 0.8, 0.28, coat, 'ew');
          a = q.x + q.w / 2 + 0.25;
        }
      }
    });
}
/** Underside of the town, or of the room above: boards on joists, `y` the underside of the boards. */
export function lid(m: Mason, r: ShapeKit, o: { y?: number; every?: number; along?: 'x' | 'z'; h?: number; coat?: Coat; miss?: number } = {}) {
  const y = o.y ?? r.h - 0.6,
    W = r.w - 1.2,
    D = r.d - 1.2;
  r.ceiling(o.coat ?? { ...boards, tint: 0x9a8b6e, solid: 'wood' }, { y });
  const h = o.h ?? 0.8;
  if ((o.along ?? 'z') === 'z') c.joists(m, [-W / 2 + 1, y, -D / 2], [W / 2 - 1, y, -D / 2], D, dark, { every: o.every ?? 3.2, w: 0.4, h, miss: o.miss ?? 0 });
  else c.joists(m, [-W / 2, y, D / 2 - 1], [-W / 2, y, -D / 2 + 1], W, dark, { every: o.every ?? 3.2, w: 0.4, h, miss: o.miss ?? 0 });
}

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Sideways of a line at each of its points, level. */
function sides(pts: P[]): [number, number][] {
  return pts.map((_, i) => {
    const d = sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]),
      q = Math.hypot(d[0], d[2]) || 1;
    return [-d[2] / q, d[0] / q];
  });
}
export interface RoadOpts {
  /** Thickness of the bundle. */
  h?: number;
  tint?: number;
  top?: Coat;
  /** Hang it: a pair of cords every so many points up to this height, or to what a function of (x, z) and the road's own height says. */
  hung?: number | ((x: number, z: number, y: number) => number);
  /** Which of those cords one can go up: those that lead to something. They have knots in them, as every cord has that one climbs. */
  climb?: (x: number, z: number) => boolean;
  every?: number;
  /** Bands round it: one for every so many metres. */
  bands?: number;
  /** Cords seen along each edge. */
  cords?: number;
  /** A rail of rope on these sides, -1 left and 1 right of the way it runs. */
  rail?: (-1 | 1)[];
}
/**
 * A bundled road: cords as thick as a waist, lashed side by side and felted over, along `pts` (the middle of its top). It is the ground of
 * this region between one timber and the next, so both its ends should be on something.
 */
export function road(m: Mason, pts: P[], w: number, o: RoadOpts = {}) {
  const h = o.h ?? 0.9,
    tint = o.tint ?? k.hue.cord,
    top: Coat = { ...k.floor, cell: 2.5, ...o.top },
    s = sides(pts),
    L = pts.map((p, i): P => [p[0] - (s[i][0] * w) / 2, p[1], p[2] - (s[i][1] * w) / 2]),
    R = pts.map((p, i): P => [p[0] + (s[i][0] * w) / 2, p[1], p[2] + (s[i][1] * w) / 2]),
    down = (p: P, y: number): P => [p[0], p[1] - y, p[2]];
  for (let i = 1; i < pts.length; i++) {
    m.quad(R[i - 1], R[i], L[i], L[i - 1], top);
    m.quad(down(L[i - 1], h), down(L[i], h), down(R[i], h), down(R[i - 1], h), { tex: 'twist', tint: c.shade(tint, 0.5), solid: 'cloth', cell: 4 });
    // To touch, its sides are flat; to look at, they are the outer cords.
    m.quad(down(L[i - 1], h), L[i - 1], L[i], down(L[i], h), { tex: 'twist', tint: c.shade(tint, 0.55), solid: 'cloth', cell: 4 });
    m.quad(R[i - 1], down(R[i - 1], h), down(R[i], h), R[i], { tex: 'twist', tint: c.shade(tint, 0.55), solid: 'cloth', cell: 4 });
  }
  const ends: [P, P, number][] = [[L[0], R[0], 1], [L[L.length - 1], R[R.length - 1], -1]];
  for (const [a, b, way] of ends) {
    const q = way > 0 ? [a, b] : [b, a];
    m.quad(down(q[0], h), down(q[1], h), q[1], q[0], { tex: 'twist', tint: c.shade(tint, 0.6), solid: 'cloth' });
  }
  const n = o.cords ?? 2,
    q = h / (n * 1.75);
  for (const [line, out] of [[L, -1], [R, 1]] as const)
    for (let j = 0; j < n; j++) {
      const lay = line.map((p, i): P => {
        // A little longer than the road, by different amounts, so the ends are ends.
        const e = i === 0 ? -0.12 - j * 0.17 : i === line.length - 1 ? 0.1 + j * 0.2 : 0;
        return [p[0] + s[i][0] * out * q * 0.25 + s[i][1] * e, p[1] - q * 0.72 - j * q * 1.6, p[2] + s[i][1] * out * q * 0.25 - s[i][0] * e];
      });
      c.tube(m, lay, q, c.deco({ tex: 'twist', tint: c.shade(tint, 1 - j * 0.16 + (out > 0 ? 0.05 : 0)), cell: 4 }), { n: 7 });
    }
  let run = 0;
  const each = o.bands ?? 3.2;
  for (let i = 1; i < pts.length; i++) {
    const long = c.dist(pts[i - 1], pts[i]);
    for (let at = each - (run % each); at < long; at += each) {
      const t = at / long,
        [l, e] = [c.mixP(L[i - 1], L[i], t), c.mixP(R[i - 1], R[i], t)],
        X = s[i][0] * 0.14,
        Z = s[i][1] * 0.14;
      c.tube(m, [[l[0], l[1] + 0.05, l[2]], [l[0] - X * 2, l[1] - h * 0.5, l[2] - Z * 2], [l[0] + X, l[1] - h - 0.05, l[2] + Z], [e[0] - X, e[1] - h - 0.05, e[2] - Z], [e[0] + X * 2, e[1] - h * 0.5, e[2] + Z * 2], [e[0], e[1] + 0.05, e[2]], [l[0], l[1] + 0.05, l[2]]], 0.07, c.deco({ tex: 'twist', uv: 0.5, tint: k.hue.rust }), { n: 4, caps: false });
    }
    run += long;
  }
  if (o.hung !== undefined)
    for (let i = 0; i < pts.length; i += o.every ?? 2)
      for (const [line, out] of [[L, -1], [R, 1]] as const) {
        const p = line[i],
          y = typeof o.hung === 'number' ? o.hung : o.hung(p[0], p[2], p[1]);
        const at: P = [p[0] + s[i][0] * out * 0.1, p[1] - h * 0.4, p[2] + s[i][1] * out * 0.1],
          up = o.climb?.(at[0], at[2]);
        if (y > p[1] + 1) k.cord(m, at, [p[0] + s[i][0] * out * 0.5, y, p[2] + s[i][1] * out * 0.5], { r: up ? 0.1 : 0.07, tint: k.hue.old, ...(up ? { hold: 'pole', knots: 7 } : {}) });
      }
  for (const side of o.rail ?? []) {
    const line = side < 0 ? L : R;
    c.railing(m, line.map((p, i): P => [p[0] - s[i][0] * side * 0.15, p[1], p[2] - s[i][1] * side * 0.15]), { tint: 0x8c8c70, gap: 3.4 });
  }
}
/** Points along a smooth line through `pts`, about one every `each` metres: feed it to `road`. */
export function way(pts: P[], each = 2.4): P[] {
  let long = 0;
  for (let i = 1; i < pts.length; i++) long += c.dist(pts[i - 1], pts[i]);
  return c.spline(pts, Math.max(pts.length, Math.round(long / each)));
}
/**
 * A shelf let into a wall: planks on two or more joists that go into it, with a strut under each. In the frame of the wall it stands on
 * (`side`), centred at x along it, top at y, `w` wide, coming out `d`.
 */
export function shelf(m: Mason, r: ShapeKit, side: Side, x: number, y: number, w: number, d: number, o: { coat?: Coat; felt?: boolean; strut?: number } = {}) {
  onWall(r, m, side, () => {
    const coat = o.coat ?? boards;
    m.box(x, y - 0.56, d / 2, w, 0.56, d, { ...coat, foot: 0.4 }, 'n', o.felt === false ? coat : { ...k.floor, cell: 2 });
    const n = Math.max(2, Math.round(w / 3)),
      strut = o.strut ?? Math.min(d * 0.9, y - 0.8);
    for (let i = 0; i < n; i++) {
      const xx = x - w / 2 + 0.43 + ((w - 0.8) * i) / (n - 1);
      m.box(xx, y - 0.94, d / 2 + 0.15, 0.38, 0.4, d + 0.3, { ...oak, solid: false }, 'nt');
      if (strut > 0.8) c.beam(m, [xx, y - 0.92, d * 0.82], [xx, y - 0.92 - strut, 0], 0.29, 0.33, { ...oak, solid: false });
    }
  });
}
/** A floor that has nothing under it but what it is lashed to: boards on three or four long bundles. Its top at `top`; `open` as in m.box. */
export function planks(m: Mason, x: number, top: number, z: number, w: number, d: number, coat: Coat = { ...boards, cell: 2 }, o: { open?: string; top?: Coat; r?: number; tint?: number } = {}) {
  const t = 0.62,
    long = Math.max(w, d),
    wide = Math.min(w, d),
    n = Math.max(2, Math.round(wide / 2.6)),
    q = o.r ?? 0.3;
  m.box(x, top - t, z, w, t, d, { ...coat, foot: 0.4 }, o.open ?? '', o.top);
  for (let i = 0; i < n; i++) {
    const at = (wide / 2 - q - 0.12) * (n > 1 ? (i / (n - 1)) * 2 - 1 : 0),
      p = (l: number): P => (w > d ? [x + l, top - t - q * 0.7, z + at] : [x + at, top - t - q * 0.7, z + l]);
    c.tube(m, [p(-long / 2 + 0.1), p(0), p(long / 2 - 0.1)], q, c.deco({ tex: 'twist', tint: c.shade(o.tint ?? k.hue.cord, 0.72 + (i % 2) * 0.12), cell: 3 }), { n: 6 });
  }
}
/** One wall with a hole in it to look out of: x0..x1 along it (left to right from inside), y0..y1. Doors stay open as in r.wall. */
export function windowed(m: Mason, r: ShapeKit, side: Side, coat: Coat, x0: number, x1: number, y0: number, y1: number, o: { frame?: Coat; to?: number; from?: number } = {}) {
  r.wall(side, coat, { from: o.from ?? 0, to: y0 });
  r.wall(side, coat, { from: y1, to: o.to ?? r.h });
  onWall(r, m, side, (long) => {
    const L = long + 0.6;
    m.quad([-L, y0, 0], [x0, y0, 0], [x0, y1, 0], [-L, y1, 0], coat);
    m.quad([x1, y0, 0], [L, y0, 0], [L, y1, 0], [x1, y1, 0], coat);
    const f = o.frame ?? { ...oak, cell: 2 },
      z = -0.18;
    for (const x of [x0, x1]) m.box(x, y0 - 0.3, z, 0.6, y1 - y0 + 0.6, 0.8, f);
    m.box((x0 + x1) / 2, y0 - 0.45, z, x1 - x0 - 0.6, 0.45, 0.84, f, 'ew');
    m.box((x0 + x1) / 2, y1, z, x1 - x0 - 0.6, 0.45, 0.8, f, 'ew');
  });
}
/** Real stairs of a giant: open underneath, each tread on a riser between two strings. Goes up along -z of the frame, front edge at z. */
export function flight(m: Mason, x: number, y: number, z: number, w: number, n: number, rise: number, run: number, o: { inner?: -1 | 1; skip?: number[]; post?: number; coat?: Coat; runner?: number } = {}) {
  const wood = o.coat ?? boards,
    t = 0.62;
  for (let i = 0; i < n; i++) {
    if (o.skip?.includes(i)) continue;
    const top = y + (i + 1) * rise,
      zz = z - i * run;
    c.ledge(m, x, top - t, zz - run / 2 + 0.14, w, t, run + 0.28, { ...wood, foot: 0, cell: 1.6 }, { lip: 0xc8c8a8, open: 'ew' });
    m.box(x, top - rise, zz - 0.32, w, rise - t, 0.3, { ...wood, tint: c.shade(wood.tint!, 0.82), foot: 0.5, cell: 1.6 }, 'tb');
    if (o.runner) {
      // Stair carpet: over the nose of each tread and down to the next, and a rod to keep it there.
      const W = w * 0.5,
        rug: Coat = { tex: 'weave', tint: c.shade(o.runner, 0.92 + ((i * 7) % 3) * 0.07), solid: false, cell: 1.6 };
      m.box(x, top - 0.02, zz - run / 2 + 0.15, W, 0.09, run + 0.34, rug, 'b');
      m.box(x, top - t - 0.12, zz + 0.29, W, t + 0.1, 0.07, rug, 'n');
      m.box(x, top - rise, zz - 0.16, W, rise - t + 0.02, 0.08, { ...rug, tint: c.shade(o.runner, 0.6) }, 'nbt');
      m.box(x, top + 0.06, zz - run + 0.16, W + 0.5, 0.07, 0.07, c.deco({ tex: 'plain', tint: 0xd8a848, cell: 99 }));
    }
    m.card(x + (i % 2 ? 1 : -1) * w * 0.22, top - t - 0.7, zz + 0.31, 1.3, 0.75, 0, { tex: 'threads', tint: k.hue.moss, cell: 99 });
  }
  // The strings: what the treads are let into. The outer one is in the wall.
  if (o.inner) {
    const X = x + (o.inner * (w + 0.5)) / 2,
      a: P = [X, y + rise * 0.55, z - run * 0.2],
      b: P = [X, y + n * rise + rise * 0.05, z - n * run + 0.3];
    c.beam(m, a, b, 0.5, rise * 1.15, { ...oak, cell: 2.5 });
  }
}
/** A blanket slung level by its corners: what catches you. Middle of its rim at (x,y,z); sags `belly`. Corner cords go to `to`. */
export function net(m: Mason, x: number, y: number, z: number, w: number, d: number, belly: number, to: P[] = [], tint = k.hue.old, below = 'weave') {
  c.lie(m, x, z, w, d, 8, 8, (u, v) => y - belly * (1 - u * u) * (1 - v * v) - 0.25 * Math.abs(u * v), { tex: 'weave', tint, solid: 'cloth', cell: 2.5 });
  c.lie(m, x, z, w, d, 8, 8, (u, v) => y - 0.05 - belly * (1 - u * u) * (1 - v * v) - 0.25 * Math.abs(u * v), { tex: below, tint: c.shade(tint, 0.7), double: true, solid: false, cell: 4 });
  const e: P[] = [[x - w / 2, y - 0.25, z - d / 2], [x + w / 2, y - 0.25, z - d / 2], [x + w / 2, y - 0.25, z + d / 2], [x - w / 2, y - 0.25, z + d / 2]];
  to.forEach((p, i) => k.cord(m, e[i % 4], p, { r: 0.09, tint: k.hue.cord }));
}
/** A hole in the lid with the light of the town in it: an opening w x d framed in timber at height y, and lamps down the shaft of light. Leaves the mark 'shaft'. */
export function skyhole(m: Mason, r: ShapeKit, x: number, y: number, z: number, w: number, d: number, down: number, o: { power?: number; color?: number; n?: number } = {}) {
  c.daylight(m, r, x, y, z, w, d, { down, power: o.power, color: o.color, n: o.n });
  for (const s of [-1, 1]) {
    m.box(x + s * (w / 2 + 0.05), y - 0.4, z, 0.34, 0.4, d + 0.44, c.deco(oak));
    m.box(x, y - 0.36, z + s * (d / 2 + 0.05), w - 0.24, 0.34, 0.3, c.deco(oak), 'ew');
  }
}
/**
 * A fold in the wall: two pleats of thick cloth standing out from it, `gap` apart, from y0 to y1. A chimney for whoever can jump from
 * wall to wall. x along the wall on `side`. `gate`: the pleat to the left or the right (as x runs) is missing between two heights, to get off by.
 */
export function fold(m: Mason, r: ShapeKit, side: Side, x: number, y0: number, y1: number, o: { gap?: number; deep?: number; tint?: number; tall?: -1 | 1; tex?: Coat['tex']; stitch?: boolean; gate?: { s: -1 | 1; from: number; to: number } } = {}) {
  const gap = o.gap ?? 3,
    tex = o.tex ?? 'weave',
    deep = o.deep ?? 2.6,
    tint = o.tint ?? 0x8a9a7c;
  onWall(r, m, side, () => {
    const pleats = [-1, 1].flatMap((s): [number, number, number][] => (o.gate?.s === s ? [[s, y0, o.gate.from], [s, o.gate.to, y1]] : [[s, y0, y1]]));
    for (const [s, y0, Y1] of pleats) {
      // One goes on a little above the top, so that one can come down on the other and off it.
      const y1 = o.tall === s && Y1 > (o.gate?.from ?? -1) ? Y1 + 2.6 : Y1,
        X = x + s * (gap / 2 + 0.45);
      m.box(X, y0, deep / 2, 0.9, y1 - y0, deep, { tex, tint: c.shade(tint, s < 0 ? 0.92 : 1), solid: 'cloth', cell: 2.5 }, 'n');
      // The turn of the pleat, and what stitched it down.
      c.turned(m, X, y0 + 0.03, deep, [[0, 0.5], [y1 - y0 - 0.12, 0.5]], 8, { tex, tint: c.shade(tint, 1.06), solid: false, cell: 2.5 }, { caps: true });
      laced(m, x + (s * gap) / 2, y0 + 0.5, deep * 0.55, y1 - y0 - 0.9, { yaw: (-s * Math.PI) / 2 });
      if (o.stitch ?? true) for (let y = y0 + 1.4; y < y1 - 0.6; y += 2.6) c.tube(m, [[X - 0.56, y, deep * 0.7], [X, y + 0.1, deep + 0.6], [X + 0.56, y, deep * 0.7]], 0.05, c.deco({ tex: 'twist', tint: k.hue.rust }), { n: 4, caps: false });
    }
  });
}
/**
 * A curb of wound rope round a doorway at floor level, `h` high, with a ring over it (mark 'ring'). In by a line, or by jumping between the
 * two stumps in front of it; out again by the same ring, or from wall to wall inside.
 */
export function well(m: Mason, r: ShapeKit, id: string, h: number, o: { ring?: number; out?: number; tint?: number } = {}) {
  const d = r.doors[id],
    tint = o.tint ?? k.hue.old,
    out = o.out ?? 3.2,
    x = { n: d.at[0], s: -d.at[0], e: d.at[2], w: -d.at[2], up: 0, down: 0 }[d.face],
    y = d.at[1],
    coat: Coat = { tex: 'twist', tint, solid: 'cloth', cell: 4, uv: 2 };
  onWall(r, m, d.face as Side, () => {
    const w = 3.6,
      t = 0.9,
      n = Math.round(h / 0.9);
    for (const s of [-1, 1]) m.box(x + (s * (w + t)) / 2, y, out / 2, t, h, out, coat, 'bn');
    m.box(x, y, out + t / 2, w + 2 * t, h, t, coat, 'b');
    for (let i = 0; i < n; i++) {
      const yy = y + ((i + 0.5) * h) / n,
        q = (h / n) * 0.52;
      c.tube(m, [[x - w / 2 - t, yy, 0], [x - w / 2 - t, yy + 0.05, out + t * 0.6], [x - w / 2 - t * 0.6, yy + 0.05, out + t], [x + w / 2 + t * 0.6, yy - 0.04, out + t], [x + w / 2 + t, yy, out + t * 0.6], [x + w / 2 + t, yy + 0.03, 0]], q, c.deco({ tex: 'twist', tint: c.shade(tint, 0.86 + ((i * 5) % 4) * 0.08), cell: 4 }), { n: 6, caps: false });
    }
    // The turns stand out from what they are wound on, and one is stopped by the turns.
    const round: [number, number][] = [[x - w / 2 - t, 0], [x - w / 2 - t, out + t * 0.6], [x - w / 2 - t * 0.6, out + t], [x + w / 2 + t * 0.6, out + t], [x + w / 2 + t, out + t * 0.6], [x + w / 2 + t, 0]],
      thick = (h / n) * 0.52;
    for (let i = 1; i < round.length; i++) {
      const [[ax, az], [bx, bz]] = [round[i - 1], round[i]];
      m.at((ax + bx) / 2, y, (az + bz) / 2, Math.atan2(az - bz, bx - ax), () => m.clip(0, 0, 0, Math.hypot(bx - ax, bz - az) + 0.1, h, thick * 1.8, 'cloth'));
    }
    // Two stumps to go up between.
    for (const s of [-1, 1]) {
      m.box(x + s * 2.1, y, out + t + 1.4, 1, h + 0.7, 2, { ...oak, cell: 2 }, 'b');
      laced(m, x + s * 1.6, y + 0.4, out + t + 1.4, h, { yaw: (-s * Math.PI) / 2 });
      laced(m, x + s * 1.8, y + 0.4, out * 0.6, h - 0.6, { yaw: (-s * Math.PI) / 2 });
    }
  });
  const s = Math.sin(d.yaw),
    co = Math.cos(d.yaw),
    q = out + 0.4 + 0.6,
    top = y + (o.ring ?? h + 2.4);
  r.mark('ring', d.at[0] + s * q, top, d.at[2] + co * q);
}
/** Turn a list of points into marks of one name. */
export const marks = (r: ShapeKit, name: string, list: P[]) => list.forEach((p) => r.mark(name, ...p));
