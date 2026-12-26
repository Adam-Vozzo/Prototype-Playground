/**
 * Bent things in one piece, for the rooms that have no corners: a surface of any shape whose light is painted at every corner and runs smoothly
 * between them, and a limb of any thickness along a line. `cut` draws a line at one height across whatever comes through it, as straight as if ruled.
 *
 *   skin     rows of points, bottom to top, each left to right as seen from its front
 *   limb     a tube whose thickness may change along it and round it
 *   hollow   the inside of a room without corners: up its walls and over, with the doorways left open
 *   lumps    a few sines in each other's way, -1..1: always the same at the same place
 */
import { laid } from '../../../look/paint';
import { WALL, onWall, type Coat, type Kit, type Mason, type P, type Side } from './cellar';
import { spline } from '../../kits/line';

/** What a point looks like that faces `n`. `over`: it is above the cut. */
export type Dab = (p: P, n: P, over: boolean) => number | [tint: number, glow: number];
export interface SkinOptions {
  /** The last point of a row is next to its first. */
  closed?: boolean;
  /** Seen from the other side. */
  flip?: boolean;
  skip?: (i: number, j: number) => boolean;
  /** Where on its sheet a corner lies. Left out: laid on from the side it faces most. */
  uv?: (i: number, j: number) => [number, number];
  cut?: number;
  /** The sheet runs in rings round this point of the plan, so many times to a turn: a pan somebody has scoured. */
  round?: [x: number, z: number, times: number];
}
type Corner = { p: P; n: P; uv: [number, number] };
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a: P): P => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
export const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lumps = (x: number, y: number, z: number, size = 6) => {
  const k = 6.28 / size;
  return (Math.sin(x * k + 1.7 * Math.sin(z * k * 0.6 + 1)) + Math.sin(z * k * 1.13 + 1.3 * Math.sin(y * k * 0.7 + x * k * 0.3)) + Math.sin(y * k * 0.9 + 2 + Math.sin(x * k * 0.8 - z * k * 0.5))) / 3;
};

export function skin(m: Mason, rows: P[][], coat: Coat, dab: Dab, o: SkinOptions = {}) {
  const wide = rows[0].length,
    size = coat.uv ?? laid(coat.tex),
    at = (i: number, j: number) => rows[Math.max(0, Math.min(rows.length - 1, j))][o.closed ? (i + wide) % wide : Math.max(0, Math.min(wide - 1, i))],
    s = o.flip ? -1 : 1,
    nor = rows.map((row, j) =>
      row.map((_, i): P => {
        const n = unit(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))));
        return [n[0] * s, n[1] * s, n[2] * s];
      }),
    ),
    c: Coat = { cell: 99, foot: 0, ...coat };
  const lay = (q: Corner[], over: boolean) => {
    for (let k = 1; k < q.length - 1; k += 2) {
      const f = [q[0], q[k], q[k + 1], q[Math.min(k + 2, q.length - 1)]],
        d = f.map((v) => {
          const t = dab(v.p, v.n, over);
          return typeof t === 'number' ? ([t, c.glow ?? 0] as [number, number]) : t;
        });
      m.quad(f[0].p, f[1].p, f[2].p, f[3].p, c, f.map((v) => v.uv), { nor: f.map((v) => v.n), tint: d.map((v) => v[0]), glow: d.map((v) => v[1]) });
    }
  };
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < wide - (o.closed ? 0 : 1); i++) {
      if (o.skip?.(i, j)) continue;
      const ids = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as [number, number][];
      let q: Corner[] = ids.map(([a, b]) => ({ p: at(a, b), n: nor[b][o.closed ? a % wide : a], uv: o.uv?.(a, b) ?? [0, 0] }));
      if (o.flip) q = [q[1], q[0], q[3], q[2]];
      if (!o.uv) {
        const f = cross(sub(q[2].p, q[0].p), sub(q[3].p, q[1].p)).map(Math.abs);
        for (const v of q) v.uv = f[1] > f[0] && f[1] > f[2] ? [v.p[0] / size, -v.p[2] / size] : f[0] > f[2] ? [-v.p[2] / size, v.p[1] / size] : [v.p[0] / size, v.p[1] / size];
      }
      if (o.round) {
        const [cx, cz, times] = o.round;
        let first: number | null = null;
        for (const v of q) {
          let a = Math.atan2(v.p[0] - cx, v.p[2] - cz) / (Math.PI * 2);
          if (first === null) first = a;
          a -= Math.round(a - first);
          v.uv = [Math.hypot(v.p[0] - cx, v.p[2] - cz) / size + v.p[1] / size, a * times];
        }
      }
      const y = o.cut;
      if (y === undefined) {
        lay(q, true);
        continue;
      }
      // Along the line: what is under it, and what is over it.
      const low: Corner[] = [],
        high: Corner[] = [];
      q.forEach((a, k) => {
        const b = q[(k + 1) % 4],
          [u, v] = [a.p[1] - y, b.p[1] - y];
        if (u <= 0) low.push(a);
        if (u >= 0) high.push(a);
        if (u * v >= 0) return;
        const t = u / (u - v),
          mid = (g: number[], h: number[]) => g.map((w, n) => w + (h[n] - w) * t),
          e: Corner = { p: mid(a.p, b.p) as P, n: unit(mid(a.n, b.n) as P), uv: mid(a.uv, b.uv) as [number, number] };
        low.push(e);
        high.push(e);
      });
      if (low.length > 2) lay(low, false);
      if (high.length > 2) lay(high, true);
    }
}

export interface LimbOptions {
  n?: number;
  /** Rows between two of the points given. */
  fine?: number;
  cut?: number;
  /** Close its far end, its near end, or both. */
  caps?: '' | 'a' | 'b' | 'ab';
}
/** `r(t, a)`: how thick it is at t (0..1 along it) towards a (0..tau round it, 0 at its top where it lies). */
export function limb(m: Mason, pts: P[], r: (t: number, a: number) => number, coat: Coat, dab: Dab, o: LimbOptions = {}) {
  const n = o.n ?? 9,
    line = spline(pts, (pts.length - 1) * (o.fine ?? 3)),
    size = coat.uv ?? laid(coat.tex);
  let side: P = [0, 0, 0],
    v = 0;
  const vs: number[] = [],
    rows = line.map((p, i) => {
      const d = unit(sub(line[i + 1] ?? p, line[i - 1] ?? p));
      if (!i) side = Math.abs(d[1]) > 0.96 ? [1, 0, 0] : unit(cross([0, 1, 0], d));
      const k = side[0] * d[0] + side[1] * d[1] + side[2] * d[2];
      side = unit([side[0] - d[0] * k, side[1] - d[1] * k, side[2] - d[2] * k]);
      const up = cross(d, side);
      if (i) v += Math.hypot(...sub(p, line[i - 1]));
      vs.push(v / size);
      const t = i / (line.length - 1);
      return Array.from({ length: n }, (_, j): P => {
        const a = (j / n) * Math.PI * 2,
          q = r(t, a),
          [x, y] = [-Math.sin(a) * q, Math.cos(a) * q];
        return [p[0] + side[0] * x + up[0] * y, p[1] + side[1] * x + up[1] * y, p[2] + side[2] * x + up[2] * y];
      });
    }),
    round = Math.max(1, Math.round((6.28 * Math.max(r(0, 1), r(0.5, 1), r(1, 1))) / size));
  skin(m, rows, coat, dab, { closed: true, cut: o.cut, uv: (i, j) => [(i / n) * round, vs[j]] });
  const c: Coat = { cell: 99, ...coat };
  for (const [e, row, back] of [['a', rows[0], true], ['b', rows[rows.length - 1], false]] as const) {
    if (!o.caps?.includes(e)) continue;
    const t = dab(row[0], [0, back ? -1 : 1, 0], true),
      q = back ? [...row].reverse() : row;
    m.poly(q, { ...c, tint: typeof t === 'number' ? t : t[0], glow: typeof t === 'number' ? c.glow : t[1] });
  }
}

export interface HollowOptions {
  /** How round the corners are: north-west, north-east, south-east, south-west. */
  round: [number, number, number, number];
  /** Metres between two upright lines. */
  each: number;
  /** Heights of the lines round it; the last is where the roof begins. */
  ys: number[];
  /** How far it stands in from the wall. Nothing at the doorways, that is seen to. */
  off: (x: number, y: number, z: number) => number;
  /** How high the roof is. It leaves the wall upright and bends over to this. */
  crown: (x: number, z: number) => number;
  /** Rings of the roof from the wall to the middle. */
  rings: number;
  /** 0..1 for how much of the roof is there: 1 leaves out all that is nearer to the middle. */
  open?: (x: number, z: number) => boolean;
  cut?: number;
  /** As for `skin`. */
  scoured?: SkinOptions['round'];
  /** How steeply the roof leaves the wall: 0.5 is round, 1 a tent. */
  bend?: number;
}
/** `r.wall` has to be there behind it: that is where the doorways' sides are. */
export function hollow(m: Mason, r: Kit, coat: Coat, dab: Dab, o: HollowOptions) {
  const [X, Z] = [r.w / 2 - WALL, r.d / 2 - WALL],
    doors = Object.values(r.doors),
    ring: { p: [number, number]; n: [number, number]; door?: string }[] = [],
    [nw, ne, se, sw] = o.round;
  for (const [s, from, to, cx, cz, a0, R] of [
    ['n', nw, ne, X - ne, -Z + ne, Math.PI, ne],
    ['e', ne, se, X - se, Z - se, Math.PI / 2, se],
    ['s', se, sw, -X + sw, Z - sw, 0, sw],
    ['w', sw, nw, -X + nw, -Z + nw, -Math.PI / 2, nw],
  ] as [Side, number, number, number, number, number, number][]) {
    const half = s === 'n' || s === 's' ? X : Z,
      [a, b] = [-half + from, half - to],
      cuts = doors.filter((q) => q.face === s).flatMap((q) => {
        const u = onWall(s, q.at[0], q.at[2]);
        return [u - q.wide / 2, u + q.wide / 2];
      }),
      us = [a, ...cuts, b].sort((p, q) => p - q),
      put = (u: number) => {
        const [x, z] = s === 'n' ? [u, -Z] : s === 'e' ? [X, u] : s === 's' ? [-u, Z] : [-X, -u];
        ring.push({ p: [x, z], n: s === 'n' ? [0, 1] : s === 'e' ? [-1, 0] : s === 's' ? [0, -1] : [1, 0] });
      };
    us.forEach((u, i) => {
      put(u);
      const e = us[i + 1];
      if (e === undefined) return;
      const k = Math.max(1, Math.round((e - u) / o.each));
      for (let j = 1; j < k; j++) put(u + ((e - u) * j) / k);
    });
    // Round the corner to the next wall.
    const k = Math.max(1, Math.round((R * 1.57) / o.each));
    for (let j = 1; j < k; j++) {
      const t = a0 - (j / k) * (Math.PI / 2),
        d: [number, number] = [Math.sin(t), Math.cos(t)];
      ring.push({ p: [cx + d[0] * R, cz + d[1] * R], n: [-d[0], -d[1]] });
    }
  }
  const ys = [...new Set([...o.ys, ...doors.flatMap((q) => [q.at[1], q.at[1] + q.high])])].sort((a, b) => a - b).filter((y, i, all) => !i || y - all[i - 1] > 0.02),
    top = ys[ys.length - 1],
    hole = (x: number, y: number, z: number, more: number) =>
      doors.some((q) => {
        const ns = q.face === 'n' || q.face === 's',
          far = Math.abs(ns ? z - Math.sign(q.at[2]) * Z : x - Math.sign(q.at[0]) * X);
        return far < 0.4 && Math.abs(ns ? x - q.at[0] : z - q.at[2]) < q.wide / 2 + more && y > q.at[1] - more && y < q.at[1] + q.high + more;
      }),
    /** 0 at a doorway, 1 three metres from it. */
    clear = (x: number, y: number, z: number) =>
      doors.reduce((k, q) => {
        const ns = q.face === 'n' || q.face === 's',
          far = Math.abs(ns ? z - q.at[2] : x - q.at[0]);
        if (far > 6) return k;
        const u = Math.max(0, Math.abs(ns ? x - q.at[0] : z - q.at[2]) - q.wide / 2),
          v = Math.max(0, y - q.at[1] - q.high, q.at[1] - y);
        return Math.min(k, smooth(0, 3, Math.hypot(u, v)));
      }, 1),
    rows: P[][] = ys.map((y) =>
      ring.map(({ p, n }): P => {
        const q = 0.04 + o.off(p[0], y, p[1]) * clear(p[0], y, p[1]);
        return [p[0] + n[0] * q, y, p[1] + n[1] * q];
      }),
    ),
    edge = rows[rows.length - 1],
    bend = o.bend ?? 0.5;
  for (let j = 1; j <= o.rings; j++) {
    const t = 1 - (1 - j / o.rings) ** 1.25;
    rows.push(edge.map(([x, , z]): P => {
      const [a, b] = [x * (1 - t * 0.995), z * (1 - t * 0.995)];
      return [a, top + (o.crown(a, b) - top) * (1 - (1 - t) ** 2) ** bend, b];
    }));
  }
  const seg = ring.length;
  skin(m, rows, coat, dab, {
    closed: true,
    cut: o.cut,
    round: o.scoured,
    skip: (i, j) => {
      const [a, b] = [ring[i % seg].p, ring[(i + 1) % seg].p],
        [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (j < ys.length - 1) return hole(x, (ys[j] + ys[j + 1]) / 2, z, -0.01);
      const q = rows[j][i % seg],
        w = rows[j + 1][(i + 1) % seg];
      return !!o.open?.((q[0] + w[0]) / 2, (q[2] + w[2]) / 2);
    },
  });
  return rows;
}
