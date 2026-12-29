/**
 * The quiet cloth of Mothwood: a giant's clothes, one plain weave to a garment, so that one patterned lining is loud. Near things show how they
 * are woven and sewn; far ones are a shape in the haze.
 *
 *   skin     a surface with corners that know which way the whole of it faces, so that it is cloth and not tiles
 *   eaten    a sheet with real holes in it, their edges cut along a line and not along the cells
 *   drapes   one side of a room, hung from top to bottom in deep folds, parted at its doors
 *   gather   a trunk: cloth drawn together into a column, that opens again under the roof of a room
 *   coat     somebody's, on its hanger: collar, lapels, sleeves, half belt, pockets, and buttons as big as plates
 *   nibble   a hole no bigger than a fist, with light in it
 *   stitching  running stitches along a way, and the ones that have come out
 */
import * as T from 'three';
import { c, mix, smooth, type Coat, type Face, type Ground, type Mason, type P, type ShapeKit } from './wood';

const tau = Math.PI * 2;
/** Which way a surface faces at (u, v): u to the right, v up, seen from its front. */
export const facing = (at: (u: number, v: number) => P, u: number, v: number, e: number, flip = false): P => {
  const [a, b, g, h] = [at(u - e, v), at(u + e, v), at(u, v - e), at(u, v + e)],
    [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    [X, Y, Z] = [h[0] - g[0], h[1] - g[1], h[2] - g[2]],
    n: P = [y * Z - z * Y, z * X - x * Z, x * Y - y * X],
    l = (Math.hypot(...n) || 1) * (flip ? -1 : 1);
  return [n[0] / l, n[1] / l, n[2] / l];
};
export interface SkinOptions {
  tint?: (u: number, v: number) => number;
  glow?: (u: number, v: number) => number;
  uv?: (u: number, v: number) => [number, number];
  /** Seen from the other side: u runs to the left. */
  flip?: boolean;
  /** How far apart to feel for the slope, in u and v. */
  feel?: number;
  /** On pleats and bends that change at a row, take the slope between the actual rows. */
  sampled?: boolean;
}
/** A piece of cloth over a grid of (u, v), as smooth as what it is drawn from. */
export function skin(m: Mason, at: (u: number, v: number) => P, us: number[], vs: number[], paint: Coat, o: SkinOptions = {}) {
  const uv = o.uv ?? ((u: number, v: number): [number, number] => [u, v]),
    pts = vs.map((v) => us.map((u) => ({
      p: at(u, v), n: o.sampled ? null : facing(at, u, v, o.feel ?? 0.01, o.flip),
      t: o.tint?.(u, v) ?? paint.tint ?? 0xffffff, g: o.glow?.(u, v) ?? paint.glow ?? 0, uv: uv(u, v),
    }))),
    grid = (i: number, j: number) => pts[Math.max(0, Math.min(vs.length - 1, j))][Math.max(0, Math.min(us.length - 1, i))].p;
  if (o.sampled) pts.forEach((row, j) => row.forEach((p, i) => (p.n = facing(grid, i, j, 1, o.flip))));
  for (let j = 1; j < vs.length; j++)
    for (let i = 1; i < us.length; i++) {
      const q = [pts[j - 1][i - 1], pts[j - 1][i], pts[j][i], pts[j][i - 1]];
      if (o.flip) (q[0] = pts[j - 1][i]), (q[1] = pts[j - 1][i - 1]), (q[2] = pts[j][i - 1]), (q[3] = pts[j][i]);
      const nor = q.map((e) => e.n!);
      if (o.sampled) {
        // At an actual crease the far side mustn't light this one. The two corners on
        // the diagonal belong to both triangles, so split the angle between them.
        const [a, b, c, d] = q.map((e) => new T.Vector3(...e.p)),
          left = T.Triangle.getNormal(a, b, c, new T.Vector3()),
          right = T.Triangle.getNormal(a, c, d, new T.Vector3());
        nor.forEach((v, k) => {
          const n = new T.Vector3(...v);
          if ((k !== 3 && n.dot(left) < 0) || (k !== 1 && n.dot(right) < 0))
            nor[k] = (k === 1 ? left : k === 3 ? right : left.clone().add(right).normalize()).toArray();
        });
      }
      m.quad(q[0].p, q[1].p, q[2].p, q[3].p, { cell: 99, ...paint }, q.map((e) => e.uv), { nor, tint: q.map((e) => e.t), glow: q.map((e) => e.g) });
    }
}
/** The same small crescent picked out in pearl silk on either side of the
 * high way home. Its tips go into the quilting. */
export function crescent(m: Mason, at: (along: number, up: number) => P) {
  const seam = steps(-1, 1, 1 / 12).map((v) => at(0.46 - 0.78 * Math.sqrt(1 - v * v), 0.89 * v));
  c.tube(m, seam, (t) => 0.04 + 0.27 * Math.sin(t * Math.PI) ** 1.4, c.deco({ tex: 'twist', uv: 0.65, tint: 0xe0edff, glow: 0.67 }), { n: 10 });
}
/** What has caught in the nap of the cuffs and comes away with you.
 * A little cream head split into three lobes, and the last grains on it. */
export function puffball(m: Mason, [x, y, z]: P, s: number) {
  const down = c.deco({ tex: 'roving', glow: 0.48 });
  for (const [u, v, h, w] of [[0, 0, 0.4, 0.46], [-0.31, 0.14, 0.58, 0.29], [0.25, 0.24, 0.33, 0.26]]) {
    const X = x + u * s, Z = z + v * s;
    m.lathe(X, y, Z, [[-0.09, 0.12], [h * 0.55, w], [h, w * 0.93], [h + w * 0.6, 0.04]].map(([a, b]) => [a * s, b * s]), 7, { ...down, tint: u ? 0xf1c787 : 0xffedbf });
    m.bar([X, y + h * s, Z], [X + u * s, y + (h + w) * s, Z], s * 0.052, { ...down, tint: 0xffefe2 }, 4);
  }
}
export type Hole = { u: number; v: number; r: number };
/** What it is all made of. */
export const WOOL = 'roving' as const;
const wool = (tint: number, more: Coat = {}): Coat => ({ tex: WOOL, tint, solid: 'cloth', cell: 99, ...more });
/** One colour to another, `t` 0..1. */
export const blend = (a: number, b: number, t: number) => {
  const q = Math.max(0, Math.min(1, t));
  return [16, 8, 0].reduce((v, s) => v | (Math.round(mix((a >> s) & 255, (b >> s) & 255, q)) << s), 0);
};
/** How far a point is outside the nearest hole, in the units of the holes. No hole that something has eaten is round. */
export function outside(holes: readonly Hole[], u: number, v: number) {
  let far = 99;
  for (const [i, h] of holes.entries()) {
    const a = Math.atan2(v - h.v, u - h.u),
      ragged = 1 + 0.2 * Math.sin(a * 3 + i * 2.1) + 0.13 * Math.sin(a * 5 + i * 4.7) + 0.09 * Math.sin(a * 9 + i);
    far = Math.min(far, Math.hypot(u - h.u, v - h.v) - h.r * ragged);
  }
  return far;
}
/** A grid of cloth, `at` its corners; where `keep` is below nought there is none. Seen from the side on which u goes right and v up. */
export function eaten(m: Mason, us: number[], vs: number[], at: (u: number, v: number) => P, keep: (u: number, v: number) => number, coat: (u: number, v: number, near: number, v0: number, v1: number) => Coat | null, uv: (u: number, v: number) => [number, number] = (u, v) => [u / 3, v / 3], soft?: { tint: (u: number, v: number) => number; glow: (u: number, v: number) => number }) {
  type C = [u: number, v: number, k: number];
  const rows = vs.map((v) => us.map((u): C => [u, v, keep(u, v)]));
  for (let j = 1; j < vs.length; j++)
    for (let i = 1; i < us.length; i++) {
      const q = [rows[j - 1][i - 1], rows[j - 1][i], rows[j][i], rows[j][i - 1]];
      if (q.every((p) => p[2] <= 0)) continue;
      const near = (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4,
        paint = coat((us[i - 1] + us[i]) / 2, (vs[j - 1] + vs[j]) / 2, near, vs[j - 1], vs[j]);
      if (!paint) continue;
      let ring = q;
      if (q.some((p) => p[2] <= 0)) {
        ring = [];
        q.forEach((a, n) => {
          const b = q[(n + 1) % 4];
          if (a[2] > 0) ring.push(a);
          if (a[2] > 0 !== b[2] > 0) {
            const t = a[2] / (a[2] - b[2]);
            ring.push([mix(a[0], b[0], t), mix(a[1], b[1], t), 0]);
          }
        });
      }
      for (let n = 1; n < ring.length - 1; n += 2) {
        const f = [ring[0], ring[n], ring[n + 1], ring[Math.min(n + 2, ring.length - 1)]];
        m.quad(at(f[0][0], f[0][1]), at(f[1][0], f[1][1]), at(f[2][0], f[2][1]), at(f[3][0], f[3][1]), paint, f.map((p) => uv(p[0], p[1])), { nor: f.map((p) => facing(at, p[0], p[1], 0.12)), ...(soft && { tint: f.map((p) => soft.tint(p[0], p[1])), glow: f.map((p) => soft.glow(p[0], p[1])) }) });
      }
    }
}
/** A ground that is asked for the same corners again and again, and works each of them out once. */
export const once = (f: Ground): Ground => {
  const known = new Map<number, number>();
  return (x, z) => {
    const key = Math.round(x * 500) * 200003 + Math.round(z * 500);
    let y = known.get(key);
    if (y === undefined) known.set(key, (y = f(x, z)));
    return y;
  };
};
export const steps = (a: number, b: number, every: number) => {
  const n = Math.max(1, Math.round((b - a) / every));
  return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
};

type Side = 'n' | 's' | 'e' | 'w';
export interface Drapes {
  top: number;
  /** Colour by how far along (left to right, seen from inside) and how high. */
  tint: (x: number, y: number) => number;
  /** How much it shines by itself, with the day behind it. */
  glow?: (x: number, y: number) => number;
  /** Its weave, and metres of that. */
  tex?: Coat['tex'];
  uv?: number;
  over?: Ground;
  deep?: number;
  holes?: Hole[];
  /** What is behind it, for whoever looks through a hole. Left out: nothing is. */
  behind?: Coat;
  every?: number;
  rows?: number;
  /** Nibbled right through here and there, by day: [x, y, size]. */
  nibbles?: [number, number, number][];
  /** Quilted instead of hung: a diamond this wide, stuffed `deep`, with the seams of the weave `quilting` in its seams. */
  quilt?: number;
  /** Any other shape cut out of it: how far a point (along, up) is from the edge of that, less than 0 where it is gone. */
  keep?: (x: number, y: number) => number;
  /** Its corners rounded off by this much, and its top drawn in by as much. */
  round?: number;
  /** Doors at which something else is hung: no rolls beside those. */
  own?: string[];
  /** How far it swings in and out under its folds: half a metre, unless something has to fit in front of it. */
  swing?: number;
  /** Draw in the folds near the foot so there is no space for a body behind them. */
  drawnIn?: number;
}
/** How far a quilt stands out at a point of it: 0 where its seams cross. */
export const puff = (x: number, y: number, wide: number) => {
  const near = (v: number) => Math.abs(v - Math.round(v)) * 2;
  return Math.min(1, near((x + y) / wide) * near((x - y) / wide) * 1.6) ** 0.55;
};
/** Returns its face, for whoever wants to work on it: how far it stands out at a point, metres along (left to right) and up. */
export function drapes(m: Mason, r: ShapeKit, side: Side, o: Drapes): Face {
  const across = side === 'n' || side === 's',
    half = (across ? r.w : r.d) / 2,
    away = (across ? r.d : r.w) / 2 - 0.6,
    yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side],
    deep = o.deep ?? 0.5,
    seed = side.charCodeAt(0),
    doors = Object.entries(r.doors)
      .filter(([, q]) => q.face === side)
      .map(([id, q]) => ({ own: o.own?.includes(id), x: side === 'n' ? q.at[0] : side === 's' ? -q.at[0] : side === 'e' ? q.at[2] : -q.at[2], y: q.at[1], w: q.wide / 2 + 0.05, h: q.high })),
    room = (x: number): [number, number] => (side === 'n' ? [x, -away + 1] : side === 's' ? [-x, away - 1] : side === 'e' ? [away - 1, x] : [-away + 1, -x]),
    free = (x: number, y: number) => {
      let f = 99;
      for (const d of doors) f = Math.min(f, Math.hypot(Math.max(0, Math.abs(x - d.x) - d.w), Math.max(0, d.y - 0.2 - y, y - d.y - d.h)));
      return smooth(0, 1.9, f);
    },
    // Folds of no even width: 0 in the valley, 1 on the ridge.
    fold = (x: number, y: number) => {
      if (o.quilt) return puff(x, y, o.quilt);
      const s = x * 2.1 + Math.sin(x * 0.43 + seed) * 2.2 + Math.sin(y * 0.09 + x * 0.2) * 0.5;
      return 0.5 + 0.42 * Math.sin(s) + 0.14 * Math.sin(s * 2 + 1);
    },
    out = (x: number, y: number) => {
      // A slow swing under them, and more of both the further down it hangs.
      const f = free(x, y),
        low = 1 - y / o.top,
        R = o.round ?? 0,
        bend = (v: number) => R * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, Math.min(1, v / R + 1)) ** 2)));
      if (o.quilt) return f * (deep * fold(x, y) + Math.min(R * 0.3, bend(Math.abs(x) - half + 0.6)) + bend(y - o.top)) + 0.06;
      const pull = o.drawnIn === undefined ? 1 : mix(o.drawnIn, 1, smooth(10, 16, y));
      return f * pull * (deep * (0.45 + 0.55 * low) * fold(x, y) + (o.swing ?? 0.5) * (0.5 + 0.5 * Math.sin(x * 0.31 + seed * 1.7)) * (0.4 + low)) + 0.06;
    },
    xs = [...new Set([...steps(-half, half, o.every ?? 0.62).filter((x) => !doors.some((d) => Math.abs(Math.abs(x - d.x) - d.w) < 0.3)), ...doors.flatMap((d) => [d.x - d.w, d.x + d.w])])].sort((a, b) => a - b),
    ys = [...new Set([...steps(-0.2, o.top, o.rows ?? 4).filter((y) => !doors.some((d) => Math.abs(y - d.y) < 0.8 || Math.abs(y - d.y - d.h) < 0.8)), ...doors.flatMap((d) => [d.y, d.y + d.h])])].filter((y) => y >= -0.2 && y <= o.top).sort((a, b) => a - b),
    shut = (x: number, y: number) => doors.some((d) => Math.abs(x - d.x) < d.w && y > d.y && y < d.y + d.h);
  if (o.behind) r.wall(side, o.behind, { to: o.top, reveal: wool(c.shade(o.tint(0, 8), 1.1), { cell: 2 }) });
  m.at(-Math.sin(yaw) * away, 0, -Math.cos(yaw) * away, yaw, () => {
    // Between the cloth and the wall there is nothing one could stand in: not from the room, and not sideways out of a doorway either.
    if (!o.keep) {
      const cuts = [...new Set([-half, half, ...doors.flatMap((d) => [d.x - d.w, d.x + d.w])])].sort((a, b) => a - b);
      for (let i = 1; i < cuts.length; i++) {
        const [a, b] = [cuts[i - 1], cuts[i]],
          open = doors.filter((d) => Math.abs((a + b) / 2 - d.x) < d.w).sort((p, q) => p.y - q.y);
        let foot = 0;
        for (const [y0, y1] of [...open.map((d) => [d.y - 0.02, d.y + d.h + 0.02]), [o.top, o.top]]) {
          if (y0 - foot > 0.1) m.clip((a + b) / 2, foot, -0.31, b - a, y0 - foot, 0.56, 'cloth');
          foot = y1;
        }
      }
    }
    const at = (x: number, y: number): P => [x, y, out(x, y)];
    const wide = o.uv ?? 3;
    eaten(
      m,
      xs,
      ys,
      at,
      (x, y) => Math.min(o.keep?.(x, y) ?? 9, o.holes ? outside(o.holes, x, y) : 9),
      (x, y) => (shut(x, y) || (o.over && y < o.over(...room(x)) - 2.2) ? null : wool(0xffffff, { tex: o.tex ?? WOOL })),
      // Along the cloth, not along the wall: it was woven flat and then hung.
      (x, y) => (o.quilt ? [x / o.quilt, y / o.quilt] : [(x * 1.25) / wide, y / wide]),
      // Deep in a fold it is dark, on the back of one it isn't.
      { tint: (x, y) => c.shade(o.tint(x, y), 0.72 + 0.42 * fold(x, y)), glow: (x, y) => (o.glow?.(x, y) ?? 0) * (0.8 + 0.3 * fold(x, y)) },
    );
    for (const d of doors) {
      if (d.own) continue;
      // Drawn aside, and it hangs over: a roll of it down either side.
      const foot = Math.max(-0.2, d.y - 1.6);
      for (const s of [-1, 1]) {
        const X = (y: number) => d.x + s * (d.w + 0.28 + 0.5 * smooth(d.y + d.h * 0.45, d.y + d.h + 1.6, y) * 0.4 + 0.3 * smooth(d.y + 1.6, d.y - 0.6, y));
        for (const [e, w] of [[-0.13, 0.2], [0.23, 0.27]]) {
          const pts = [foot, d.y + 0.9, d.y + d.h * 0.45, d.y + d.h * 0.8, d.y + d.h + 1.2].map((y): P => [X(y) + s * e, y, 0.4 + w * 0.5]);
          c.tube(m, c.spline(pts, 6), (t) => w * (0.8 + 0.7 * (1 - Math.sin(Math.min(1, t * 1.15) * Math.PI)) ** 1.5), wool(c.shade(o.tint(d.x + s * d.w, d.y + 2), 0.9 + w), { tex: o.tex ?? WOOL, uv: wide, glow: 0.05 }), { n: 6, caps: false });
        }
      }
    }
    for (const [i, [x, y, s]] of (o.nibbles ?? []).entries()) if (!shut(x, y)) nibble(m, (a, b, up) => { const p = at(x + a, y + b); return [p[0], p[1], p[2] + up]; }, s, i);
  });
  return { side, out };
}
/** A small hole and the day in it, `s` metres from the middle to the edge. `on` gives a point of the cloth, right and up from its middle and clear of it. */
export function nibble(m: Mason, on: (x: number, y: number, up: number) => P, s: number, n = 0, tint = 0xfff4e6) {
  const N = 8;
  // Worn thin round it first, then through.
  for (const [q, up, coat] of [[1.55, 0.05, { tex: WOOL, tint: 0xe6d8ee, glow: 0.75 }], [1, 0.07, { tex: 'plain', tint, glow: 1.7 }]] as [number, number, Coat][]) {
    const rim = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * tau,
        w = s * q * (0.86 + 0.2 * Math.sin(a * 2 + n * 1.7) + 0.1 * Math.sin(a * 3 + n * 2.9));
      return on(Math.cos(a) * w * 0.85, Math.sin(a) * w, up);
    });
    for (let i = 0; i < N; i += 2) m.quad(on(0, 0, up), rim[i], rim[i + 1], rim[(i + 2) % N], { solid: false, cell: 99, ...coat });
  }
}

/**
 * Cloth that hangs where one says and not along a side of the room: `pts` [x, z] is its line on the ground. Folds as deep as `deep`; `draw` moves a
 * point of it, by how far along (0..1) and how high (0..1) it is, for one that is drawn aside or falls back to a wall.
 */
export function curtain(m: Mason, pts: [number, number][], o: { foot: Ground; top: Ground; draw?: (u: number, v: number, z: number) => [number, number]; tint: (v: number, fold: number, u: number) => number; glow?: (v: number, fold: number) => number; deep?: number; flip?: boolean; tex?: Coat['tex']; uv?: number; every?: number; vs?: number[] }): (u: number, v: number) => P {
  const line = c.spline(pts.map(([x, z]): P => [x, 0, z]), pts.length * 8),
    s = [0];
  for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]));
  const long = s[s.length - 1],
    on = (u: number): [number, number, number, number] => {
      const d = Math.max(0, Math.min(1, u)) * long,
        i = Math.max(1, Math.min(line.length - 1, s.findIndex((e) => e >= d - 1e-6))),
        [a, b] = [line[i - 1], line[i]],
        l = s[i] - s[i - 1] || 1,
        t = (d - s[i - 1]) / l;
      return [mix(a[0], b[0], t), mix(a[2], b[2], t), (b[0] - a[0]) / l, (b[2] - a[2]) / l];
    },
    fold = (u: number) => 0.5 + 0.5 * Math.sin(u * long * 2.2 + Math.sin(u * long * 0.5 + pts[0][0]) * 1.4),
    wide = o.uv ?? 3,
    at = (u: number, v: number): P => {
      const [x, z, dx, dz] = on(u),
        ends = smooth(0, 0.08, u) * smooth(1, 0.92, u),
        out = (o.deep ?? 0.5) * (1.1 - 0.5 * v) * (fold(u) - 0.5) * ends * (o.flip ? -1 : 1),
        [ox, oz] = o.draw?.(u, v, z) ?? [0, 0],
        [X, Z] = [x + dz * out + ox, z - dx * out + oz];
      return [X, mix(o.foot(x, z), o.top(x, z), v), Z];
    };
  skin(m, at, steps(0, 1, (o.every ?? 0.55) / long), o.vs ?? [0, 0.15, 0.35, 0.6, 0.8, 1], wool(0xffffff, { tex: o.tex ?? WOOL }), {
    feel: 0.004,
    flip: o.flip,
    uv: (u, v) => [(u * long) / wide, (v * (o.top(...on(0.5).slice(0, 2) as [number, number]) - o.foot(...on(0.5).slice(0, 2) as [number, number]))) / wide],
    tint: (u, v) => o.tint(v, fold(u), u),
    glow: (u, v) => o.glow?.(v, fold(u)) ?? 0,
  });
  return at;
}
/**
 * The edge of such a curtain where it stands beside a doorway: rolled in on itself from the top down, thicker the lower, and at its foot it lies over
 * and runs out along the ground, away from the opening. `u` is where it goes down, `off` the way into the room and `side` the way out of the opening.
 */
export function rolled(m: Mason, at: (u: number, v: number) => P, u: number, ground: Ground, o: { into: number; side: number; thick: number; tint: (v: number) => number; glow: (v: number) => number }) {
  const all = steps(0, 1, 0.05).map((v) => at(u, v)),
    down = all.filter((p) => p[1] > ground(p[0], p[2]) + 0.55).reverse(),
    [x, , z] = down[down.length - 1],
    n = down.length,
    foot = ([[0, 0.14, 0.3], [0.12, 0.4, 0.2], [0.5, 0.75, 0.13], [1.05, 1.05, 0.06], [1.7, 1.25, -0.08], [2.3, 1.35, -0.26]] as P[]).map(([a, b, up]): P => { const [X, Z] = [x + a * o.side, z + b * o.into]; return [X, ground(X, Z) + up, Z]; }),
    pts = [...down, ...foot],
    top = down[0][1],
    low = down[n - 1][1];
  const ring = (i: number, a: number): P => {
    const p = pts[i],
      [e, f] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]],
      d = new T.Vector3(f[0] - e[0], f[1] - e[1], f[2] - e[2]).normalize(),
      // Round it, starting from the same side all the way down.
      s = new T.Vector3(0, 0, o.into).addScaledVector(d, -d.z * o.into).normalize(),
      t = d.clone().cross(s),
      R = o.thick * (i < n ? 0.62 + 0.38 * smooth(0, n - 1, i) : mix(1.1, 0.5, (i - n) / 5)) * (1 + 0.1 * Math.sin(a * 3 + i * 0.7)),
      A = a * tau;
    return [p[0] + (s.x * Math.cos(A) + t.x * Math.sin(A)) * R, p[1] + (s.y * Math.cos(A) + t.y * Math.sin(A)) * R, p[2] + (s.z * Math.cos(A) + t.z * Math.sin(A)) * R];
  };
  skin(m, (i, a) => {
    const k = Math.max(0, Math.min(pts.length - 2, Math.floor(i)));
    return c.mixP(ring(k, a), ring(k + 1, a), i - k);
  }, pts.map((_, i) => i), steps(0, 1, 1 / 8), wool(0xffffff, { solid: 'cloth' }), {
    flip: true,
    feel: 0.004,
    uv: (i, a) => [a * 0.6, i * 0.14],
    tint: (i, a) => c.shade(o.tint(smooth(low, top, pts[Math.round(i)][1])), 0.92 + 0.16 * Math.cos(a * tau)),
    glow: (i) => o.glow(smooth(low, top, pts[Math.round(i)][1])),
  });
}
/** The ground going on over a door's sill as far as the next room's, and a little up both jambs, so that nothing there ends in a corner. */
export function doorstep(m: Mason, x: number, y: number, half: number, from: number, to: number, ground: Ground, paint: Coat, o: { uv: number; tint: (x: number, z: number) => number }) {
  skin(m, (u, v) => {
    const [X, Z] = [x + u, mix(from, to, v)];
    return [X, mix(Math.max(ground(X, Z), y) + 0.02, y + 0.03, smooth(0, 0.6, v)) - 0.06 * smooth(0.15, 0, v) + 0.42 * smooth(half - 0.7, half + 0.1, Math.abs(u)) ** 2, Z];
  }, steps(-half - 0.1, half + 0.1, 0.35), steps(0, 1, 0.25), { ...paint, cell: 99, solid: false }, { flip: from < to, feel: 0.01, uv: (u, v) => [(x + u) / o.uv, -mix(from, to, v) / o.uv], tint: (u, v) => o.tint(x + u, mix(from, to, v)) });
}

/** Cloth drawn together: a flare at its foot, a waist, and out again as wide as `crown` at y1. */
export function gather(m: Mason, x: number, y0: number, z: number, y1: number, waist: number, o: { sampled?: boolean; crown?: number; tint: (t: number) => number; glow?: (t: number) => number; lobes?: number; lean?: [number, number]; foot?: number; tex?: Coat['tex']; uv?: number; over?: Ground }) {
  const q = c.chance(m, x, y0, z, 311),
    lobes = o.lobes ?? (waist > 1 ? 9 : 6),
    fine = 3,
    seg = lobes * fine,
    crown = o.crown ?? waist * 4,
    foot = o.foot ?? 2.1,
    turn = q() * tau,
    twist = (q() - 0.5) * 0.8,
    amp = Array.from({ length: lobes }, () => 0.7 + q() * 0.6),
    H = y1 - y0,
    ts = waist > 1 ? [0, 0.04, 0.1, 0.19, 0.34, 0.5, 0.65, 0.77, 0.86, 0.94, 1] : [0, 0.06, 0.16, 0.4, 0.64, 0.8, 0.92, 1],
    rad = (t: number) => waist * (1 + (foot - 1) * Math.max(0, 1 - (t * H) / (waist * 3.4)) ** 2.2) + (crown - waist) * smooth(0.55, 1.06, t) ** 1.7,
    at = (i: number, t: number): P => {
      const a = (i / seg) * tau + turn + twist * t,
        lobe = Math.cos((i / fine) * tau),
        n = Math.floor(((i + fine / 2) % seg) / fine),
        w = rad(t) * (1 + lobe * 0.17 * amp[n] * (1 - 0.35 * smooth(0.7, 1, t)));
      const [X, Z] = [x + Math.sin(a) * w + (o.lean?.[0] ?? 0) * Math.sin(t * Math.PI), z + Math.cos(a) * w + (o.lean?.[1] ?? 0) * Math.sin(t * Math.PI)];
      // Its foot lies on the ground all round, whichever way that slopes.
      return [X, y0 + t * H + (o.over ? (o.over(X, Z) - 0.35 - y0) * Math.max(0, 1 - (t * H) / 5) : 0), Z];
    },
    wide = o.uv ?? 3,
    round = Math.max(1, Math.round((tau * waist) / wide));
  skin(m, at, Array.from({ length: seg + 1 }, (_, i) => i), ts, wool(0xffffff, { tex: o.tex ?? WOOL }), {
    sampled: o.sampled,
    feel: 0.02,
    tint: (i, t) => c.shade(o.tint(t), 0.86 + 0.24 * Math.cos((i / fine) * tau)),
    glow: (_, t) => o.glow?.(t) ?? 0,
    uv: (i, t) => [(i / seg) * round, (t * H) / wide],
  });
}

export interface CoatOptions {
  /** Which way its front looks. */
  yaw: number;
  tint: number;
  /** Its weave, and metres of that. */
  tex: Coat['tex'];
  uv?: number;
  lining: Coat;
  /** What its collar, belt and flaps are: the same cloth, a little lighter or darker. */
  trim?: number;
  /** Who wore it: 1 is twelve metres of somebody. */
  size?: number;
  /** Half its width at the hem. */
  wide?: number;
  /** Half its opening at the hem. A shut one is buttoned from the chest down. */
  open?: number;
  /** Half the vent at its back, at the hem. */
  vent?: number;
  /** How high its half belt sits, 0..1. */
  belt?: number;
  over?: Ground;
  /** Light through it, by height 0..1 and how far round 0 (front edge) .. 1 (back seam). */
  thin?: (t: number, a: number) => number;
  nibbles?: number;
  sway?: number;
  /** One sleeve hangs to the ground: which (1 left, -1 right, as one looks at its back), and where its cuff has come to lie. */
  drag?: { s: 1 | -1; to: P };
  /** Somebody looks out of a pocket: which side. */
  pocket?: 1 | -1;
  /** This button is missing, counted from below. */
  lost?: number;
  /** Let down on a cord, this far under where it would hang. */
  drop?: number;
}
/** A button, `n` the way it faces: a rim, a face let into it, and holes if it is to be looked at. */
export function plate(m: Mason, p: P, n: P, R: number, o: { tint?: number; holes?: boolean; thick?: number; tex?: Coat['tex'] } = {}) {
  const N = o.holes === false ? 7 : 10,
    l = Math.hypot(n[0], n[2]) || 1,
    [rx, rz] = [n[2] / l, -n[0] / l],
    u: P = [n[1] * rz, n[2] * rx - n[0] * rz, -n[1] * rx],
    thick = o.thick ?? R * 0.26,
    on = (x: number, y: number, z: number): P => [p[0] + rx * x + u[0] * y + n[0] * z, p[1] + u[1] * y + n[1] * z, p[2] + rz * x + u[2] * y + n[2] * z],
    ring = (r: number, z: number) => Array.from({ length: N + 1 }, (_, i) => on(Math.cos((i / N) * tau) * r, Math.sin((i / N) * tau) * r, z)),
    horn = c.deco({ tex: o.tex ?? 'buttonhorn', tint: o.tint ?? 0xc8b8a0, uv: 1 }),
    rows = [ring(R, 0), ring(R * 0.9, thick), ring(R * 0.7, thick * 0.66)];
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) m.quad(rows[j - 1][i], rows[j - 1][i + 1], rows[j][i + 1], rows[j][i], { ...horn, tint: c.shade(horn.tint!, [1, 0.6][j - 1]) });
  m.poly(rows[2].slice(0, N), horn);
  if (o.holes !== false)
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [x, y, s] = [a * R * 0.2, b * R * 0.2, R * 0.1];
      m.quad(on(x - s, y - s, thick * 0.7), on(x + s, y - s, thick * 0.7), on(x + s, y + s, thick * 0.7), on(x - s, y + s, thick * 0.7), { ...horn, tint: 0x2a2430 });
    }
}
/** A pipe of cloth along points, `r` thick by how far along it is. */
function pipe(m: Mason, pts: P[], r: (t: number) => number, n: number, paint: Coat, o: { inside?: boolean; tint?: (t: number) => number; uv?: number } = {}) {
  const N = pts.length - 1,
    // One direction carried along, so that the weave doesn't twist.
    side: P[] = [];
  let s: P = [1, 0, 0];
  for (let i = 0; i <= N; i++) {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(N, i + 1)]],
      d: P = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d) || 1,
      k = (s[0] * d[0] + s[1] * d[1] + s[2] * d[2]) / (l * l),
      q: P = [s[0] - d[0] * k, s[1] - d[1] * k, s[2] - d[2] * k],
      w = Math.hypot(...q) || 1;
    side.push((s = [q[0] / w, q[1] / w, q[2] / w]));
  }
  const long = pts.reduce((v, p, i) => (i ? v + c.dist(p, pts[i - 1]) : 0), 0),
    at = (u: number, t: number): P => {
      const k = Math.max(0, Math.min(N, t * N)),
        i = Math.min(N - 1, Math.floor(k)),
        p = c.mixP(pts[i], pts[i + 1], k - i),
        d = c.mixP(pts[Math.max(0, i - 1)], pts[Math.min(N, i + 2)], 0),
        e = pts[Math.min(N, i + 2)],
        f: P = [e[0] - d[0], e[1] - d[1], e[2] - d[2]],
        l = Math.hypot(...f) || 1,
        x = c.mixP(side[i], side[i + 1], k - i),
        y: P = [(f[1] * x[2] - f[2] * x[1]) / l, (f[2] * x[0] - f[0] * x[2]) / l, (f[0] * x[1] - f[1] * x[0]) / l],
        [cs, sn, w] = [Math.cos(u * tau), Math.sin(u * tau), r(t)];
      return [p[0] + (x[0] * cs + y[0] * sn) * w, p[1] + (x[1] * cs + y[1] * sn) * w, p[2] + (x[2] * cs + y[2] * sn) * w];
    },
    wide = o.uv ?? 3,
    round = Math.max(1, Math.round((tau * r(0.5)) / wide));
  skin(m, at, steps(0, 1, 1 / n), steps(0, 1, 1 / N), paint, { flip: o.inside, sampled: true, tint: o.tint && ((_, t) => o.tint!(t)), uv: (u, t) => [u * round, (t * long) / wide] });
}
/** Somebody's who was small: knitted, with button eyes, and long looked for. It looks out along +z. */
function toy(m: Mason, s: number) {
  const wool: Coat = c.deco({ tex: 'heather', tint: 0xe6c4a8, uv: 2, glow: 0.22 });
  m.lathe(0, -0.7 * s, 0, [[0, 0.5 * s], [0.5 * s, 0.62 * s], [0.9 * s, 0.6 * s], [1.2 * s, 0.42 * s], [1.36 * s, 0.05 * s]], 9, wool, false);
  for (const k of [-1, 1]) {
    plate(m, [k * 0.52 * s, 0.55 * s, 0], [k * 0.2, 0.05, 0.97], 0.36 * s, { tint: 0xe6c4a8, holes: false, tex: 'heather', thick: 0.12 * s });
    plate(m, [k * 0.24 * s, 0.1 * s, 0.54 * s], [k * 0.3, 0.1, 0.95], 0.13 * s, { tint: 0x241c26, holes: false });
    // Where its eye catches the light.
    m.quad([k * 0.24 * s, 0.13 * s, 0.6 * s], [(k * 0.24 + 0.05) * s, 0.13 * s, 0.6 * s], [(k * 0.24 + 0.05) * s, 0.18 * s, 0.6 * s], [k * 0.24 * s, 0.18 * s, 0.6 * s], c.deco({ tex: 'buttonhorn', tint: 0xffffff, glow: 0.9 }));
    // A paw over the edge.
    m.lathe(k * 0.52 * s, -0.68 * s, 0.42 * s, [[0, 0.12 * s], [0.14 * s, 0.19 * s], [0.3 * s, 0.05 * s]], 6, wool, false);
  }
  plate(m, [0, -0.12 * s, 0.6 * s], [0, 0.1, 0.99], 0.09 * s, { tint: 0x6a3440, holes: false });
}
/** Between the points of a line [t, value], evenly bent. */
const along = (pts: [number, number][]) => (t: number) => {
  let i = 1;
  while (i < pts.length - 1 && pts[i][0] < t) i++;
  return mix(pts[i - 1][1], pts[i][1], smooth(0, 1, (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])));
};
/** On a hanger over a pole at (x, y1, z), its hem at y0. */
export function coat(m: Mason, x: number, y0: number, z: number, y1: number, o: CoatOptions) {
  const q = c.chance(m, x, y0, z, 313),
    k = o.size ?? 1,
    H = y1 - 2.1 - (o.drop ?? 0) - y0,
    W0 = o.wide ?? 3.1 * k,
    open = o.open ?? 1.9,
    shutUp = open < 0.6,
    waist = o.belt ?? 0.6,
    slit = 0.32,
    trim = o.trim ?? c.shade(o.tint, 1.3),
    size = o.uv ?? 2.6,
    [sn, cs] = [Math.sin(o.yaw), Math.cos(o.yaw)],
    put = (a: number, y: number, b: number): P => {
      // It has swung a little, and stayed so.
      const lean = (o.sway ?? 0) * (1 - (y - y0) / H);
      return [x + a * cs + (b + lean) * sn, y, z - a * sn + (b + lean) * cs];
    },
    // Hem, waist, chest, shoulder, neck.
    wide = along([[0, W0], [0.58, 2 * k], [0.82, 2.2 * k], [1, 2.42 * k], [1.03, 1.9 * k], [1.08, 0.72 * k]]),
    deep = along([[0, W0 * 0.6], [0.58, 0.86 * k], [0.8, 1.02 * k], [1, 0.66 * k], [1.08, 0.58 * k]]),
    front = (h: number, t = Math.max(0, h)) => (shutUp ? mix(open, 0.05, smooth(0, 0.5, t)) + 0.55 * k * smooth(0.6, 1.02, t) : mix(open, 0.42, Math.min(1, t / 0.9) ** 0.75)),
    back = (t: number) => (t < slit ? (o.vent ?? 0) * (1 - Math.max(0, t) / slit) ** 0.3 : 0),
    ts = [0, 0.09, 0.24, 0.4, 0.55, 0.7, 0.85, 0.95, 1, 1.03, 1.08],
    N = 8,
    turn = q() * tau,
    cloth = (tint: number, more: Coat = {}): Coat => ({ tex: o.tex, tint, solid: 'cloth', cell: 99, ...more });
  // Where on it: `s` its side, a from the front edge (0) round to the back seam (1), t from the hem to the shoulder.
  const at = (s: number, a: number, t: number, off = 0): P => {
      const [w, d] = [wide(t), deep(t)],
        a0 = Math.asin(Math.min(0.96, front(t) / w)),
        a1 = Math.PI - Math.asin(Math.min(0.96, back(t) / w)),
        r = mix(a0, a1, a),
        // It hangs in flutes from the waist down, and lies flat over the chest.
        fold = 1 + 0.13 * Math.sin(a * 17 + turn) * smooth(0.62, 0.05, t),
        p = put(s * Math.sin(r) * (w * fold + off), y0 + t * H, Math.cos(r) * (d * fold + off));
      // Over rising ground it is held up, or the hill would come up through it.
      if (o.over && t < 0.5) p[1] = Math.max(p[1], o.over(p[0], p[2]) + 0.22 + t * H * 0.6);
      return p;
    },
    out = (s: number, a: number, t: number): P => facing((u, v) => at(s, u, v), a, t, 0.01, s < 0),
    // Metres round it, near enough, so that the weave runs true from the collar to the hem.
    round = (a: number, t: number) => a * (wide(t) + deep(t)) * 1.45,
    /** A piece sewn on: corners in metres from a point of it, right and up. */
    patch = (s: number, a: number, t: number, us: number[], vs: number[], off: (u: number, v: number) => number, paint: Coat) => {
      const per = round(1, t);
      skin(m, (u, v) => at(s, a + u / per, t + v / H, off(u, v)), us, vs, { cell: 99, solid: false, ...paint }, { flip: s < 0, feel: 0.05, uv: (u, v) => [u / size, v / size] });
    },
    /** Running stitches from one point of it to another, `side` of which there is a little of. */
    sewn = (s: number, a: [number, number], b: [number, number], every = 0.55, up = 0.05) => {
      const [p, e] = [at(s, ...a), at(s, ...b)],
        n = Math.max(1, Math.round(c.dist(p, e) / every)),
        flat = Math.abs(b[1] - a[1]) * H < c.dist(p, e) * 0.5;
      for (let i = 0; i < n; i++) {
        const on = (f: number, w: number) => at(s, mix(a[0], b[0], f) + (flat ? 0 : w / round(1, a[1])), mix(a[1], b[1], f) + (flat ? w / H : 0), up),
          [f, g] = [(i + 0.2) / n, (i + 0.78) / n],
          c4 = flat ? [on(f, -0.045), on(g, -0.045), on(g, 0.045), on(f, 0.045)] : [on(f, -0.045), on(f, 0.045), on(g, 0.045), on(g, -0.045)];
        if (s < 0) c4.reverse();
        m.quad(c4[0], c4[1], c4[2], c4[3], c.deco({ tex: 'twist', tint: 0xd8cce0, uv: 1, glow: 0.12 }));
      }
    };
  for (const s of [-1, 1]) {
    const glow = (a: number, t: number) => o.thin?.(t, a) ?? 0;
    skin(m, (a, t) => at(s, a, t), steps(0, 1, 1 / N), ts, cloth(o.tint), {
      flip: s < 0,
      tint: (a, t) => c.shade(o.tint, (0.9 + 0.2 * Math.sin(a * 17 + turn) * smooth(0.62, 0.05, t)) * mix(0.86, 1.06, smooth(0, 0.9, t))),
      glow: (a, t) => glow(a, t) * 0.4,
      uv: (a, t) => [(s * round(a, t)) / size, (t * H) / size],
    });
    skin(m, (a, t) => at(s, a, t, -0.08), steps(0, 1, 1 / 6), ts.filter((_, i) => i !== 1 && i !== 9), { ...o.lining, solid: false }, { flip: s > 0, glow: (a, t) => (o.lining.glow ?? 0) + glow(a, t), uv: (a, t) => [a * 2.4 * s, (t * H) / 3] });
    // Its hem, turned up and sewn; and down the front the same.
    skin(m, (a, v) => at(s, a, v / H, 0.05), steps(0, 1, 1 / N), [0, 0.42], cloth(c.shade(trim, 0.94), { solid: false }), { flip: s < 0, uv: (a, v) => [(s * round(a, 0)) / size, v / size] });
    for (let i = 0; i < 3; i++) sewn(s, [i / 3, 0.56 / H], [(i + 1) / 3, 0.56 / H]);
    sewn(s, [0.045, 0.08], [0.045, 0.3]);
    sewn(s, [0.045, 0.3], [0.045, 0.56]);

    // Its tails buttoned back either side of the vent, so that one sees what it is lined with.
    if ((o.vent ?? 0) > 1) {
      const tail = (t: number) => (1.7 * k * (1 - Math.max(0, t) / slit)) / round(1, 0);
      skin(m, (u, t) => at(s, 1 - (1 - u) * tail(t), t, 0.12 + 0.1 * Math.sin(u * 3)), [0, 0.5, 1], [0, slit * 0.4, slit * 0.75, slit * 0.97].map((t) => t + 0.004), { ...o.lining, solid: false, cell: 99 }, { flip: s < 0, sampled: true, uv: (u, t) => [u * 0.6, (t * H) / 3] });
      plate(m, at(s, 1 - tail(0.04) * 0.9, 0.05, 0.2), out(s, 1 - tail(0.04) * 0.9, 0.05), 0.26 * k, { holes: false });
    }

    // The front turned back over the chest, cut to a point, and the collar over it.
    const from = shutUp ? 0.62 : 0.52,
      lap = along([[from, 0.02], [mix(from, 0.88, 0.5), 0.8 * k], [0.88, 1.5 * k]]);
    skin(m, (u, t) => at(s, (u * lap(t)) / round(1, t), t, 0.1 + 0.16 * Math.sin(u * 2.6)), [0, 0.5, 1], [from, mix(from, 0.88, 0.35), mix(from, 0.88, 0.7), 0.88], cloth(trim, { solid: false }), { flip: s < 0, sampled: true, uv: (u, t) => [(u * lap(t)) / size, (t * H) / size] });
    if (o.lining.tex === 'paper') skin(m, (u, t) => at(s, (lap(t) * 1.02 + u) / round(1, t), t, 0.08), [0, 0.12], [mix(from, 0.88, 0.2), mix(from, 0.88, 0.6), 0.88], { ...o.lining, solid: false, cell: 99 }, { flip: s < 0, uv: (u, t) => [u, t * 4] });
    const wing = along([[0.885, 1.35 * k], [0.93, 1.5 * k], [1.02, 1.1 * k], [1.08, 0.9 * k]]);
    skin(m, (u, t) => at(s, mix(0.02, wing(t) / round(1, Math.min(t, 0.98)), u), t, 0.2 + 0.1 * u), [0, 0.5, 1], [0.885, 0.94, 1.01, 1.075], cloth(c.shade(trim, 0.82), { solid: false }), { flip: s < 0, sampled: true, uv: (u, t) => [(u * 1.4) / size, (t * H) / size] });

    // Sleeves, set in at the shoulder. One has been pulled down as far as it goes.
    const sh = y0 + H,
      mine = o.drag?.s === s ? o.drag.to : null,
      top: P[] = [put(s * 1.95 * k, sh - 0.35 * k, 0), put(s * 2.55 * k, sh - 0.75 * k, 0.02), put(s * 2.95 * k, sh - 2 * k, 0.12)],
      pts = c.spline(mine ? [...top, c.mixP(put(s * 3.2 * k, sh - 4.6 * k, 0.3), mine, 0.15), c.mixP([mine[0], mine[1] + 2.6, mine[2]], put(s * 3.2 * k, sh - 4.6 * k, 0.3), 0.25), [mine[0] - (mine[0] - x) * 0.06, mine[1] + 0.85, mine[2] - (mine[2] - z) * 0.06], [mine[0] + (mine[0] - x) * 0.22, mine[1] + 0.62, mine[2] + (mine[2] - z) * 0.22]] : [...top, put(s * 3.2 * k, sh - 4.2 * k, 0.35), put(s * 3.26 * k, sh - 6.4 * k, 0.75)], mine ? 15 : 9),
      thick = (t: number) => k * mix(0.8, 0.66, smooth(0.1, 0.8, t)) * Math.min(1, 0.45 + t * 5) * (1 + (mine ? 0.07 : 0.035) * Math.sin(t * (mine ? 44 : 26))),
      end = pts.length - 1,
      cuff = [c.mixP(pts[end], pts[end - 1], 0.95), c.mixP(pts[end], pts[end - 1], 0.45), pts[end]];
    pipe(m, pts, thick, 9, cloth(c.shade(o.tint, 0.96), { solid: mine ? 'cloth' : false }), { uv: size, tint: (t) => c.shade(o.tint, mix(1.06, 0.84, t)) });
    pipe(m, cuff, () => 0.78 * k, 9, cloth(trim, { solid: mine ? 'cloth' : false }), { uv: size });
    // One can see up it.
    pipe(m, [cuff[2], cuff[1], cuff[0]], (t) => k * mix(0.77, 0.4, t), 9, { ...o.lining, solid: false, cell: 99 }, { inside: true });
    {
      const [a, b] = [cuff[1], put(0, cuff[1][1], 0)],
        l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1,
        n: P = mine ? [0, 0.96, 0.28] : [(a[0] - b[0]) / l, 0, (a[2] - b[2]) / l];
      plate(m, [a[0] + n[0] * 0.77 * k, a[1] + n[1] * 0.77 * k, a[2] + n[2] * 0.77 * k], n, 0.26 * k, { holes: false });
    }

    // Behind: half a belt, with a button at its end; half way round, a pocket with a flap.
    const belt = 0.55 * k;
    patch(s, 1, waist, [-1.7 * k, -0.85 * k, 0], [-belt / 2, belt / 2], () => 0.14, cloth(trim));
    plate(m, at(s, 1 - (1.35 * k) / round(1, waist), waist, 0.16), out(s, 1 - (1.35 * k) / round(1, waist), waist), 0.42 * k);
    sewn(s, [0.985, waist + 0.04], [0.985, 0.95], 0.7);
    const pa = 0.3,
      pt = shutUp ? 0.3 : 0.4,
      pw = 0.95 * k;
    if (o.pocket === s) {
      const sag = (u: number, v: number) => 0.08 + 0.75 * k * smooth(-1.7 * k, 0, v) * Math.cos(Math.min(1, Math.abs(u) / (pw * 1.15)) * 1.5);
      patch(s, pa, pt, [-pw * 1.15, -pw * 0.5, pw * 0.5, pw * 1.15], [-1.75 * k, -1.1 * k, -0.5 * k, 0], sag, cloth(c.shade(o.tint, 1.12)));
      patch(s, pa, pt, [-pw * 1.17, -pw * 0.5, pw * 0.5, pw * 1.17], [-0.34 * k, 0.04], (u, v) => sag(u, v) + 0.05, cloth(trim));
      const p = at(s, pa, pt + 0.12 / H, 0.36 * k),
        n = out(s, pa, pt);
      m.at(p[0], p[1] + 0.5 * k, p[2], Math.atan2(n[0], n[2]), () => toy(m, 0.95 * k));
    } else {
      patch(s, pa, pt, [-pw, 0, pw], [-1.7 * k, 0], () => 0.05, cloth(c.shade(o.tint, 1.1)));
      patch(s, pa, pt, [-pw * 1.1, 0, pw * 1.1], [-0.55 * k, 0.2 * k], (_, v) => 0.2 - v * 0.12, cloth(trim));
      plate(m, at(s, pa, pt - (0.3 * k) / H, 0.24), out(s, pa, pt), 0.24 * k, { holes: false });
    }
    // Buttons as big as plates down one front, and down the other the holes for them.
    for (let i = 0; i < 4; i++) {
      const t = shutUp ? 0.1 + i * 0.155 : 0.1 + i * 0.13,
        a = (0.42 * k) / round(1, t);
      if (s > 0) {
        if (o.lost === i) c.tube(m, [at(s, a, t, 0.02), at(s, a, t - 0.04, 0.2), at(s, a + 0.02, t - 0.1, 0.12)], 0.045, c.deco({ tex: 'twist', tint: 0xd8cce0, uv: 1 }), { n: 4 });
        else plate(m, at(s, a, t, 0.05), out(s, a, t), 0.46 * k);
      } else if (!shutUp) sewn(s, [a * 0.6, t], [a * 2, t], 0.3);
    }
    for (let i = 0; i < (o.nibbles ?? 0); i++) {
      const [a, t] = [0.4 + q() * 0.55, 0.14 + q() * 0.7],
        h = q() * 9;
      nibble(m, (u, v, up) => at(s, a + (s * u) / round(1, t), t + v / H, up), (0.12 + q() * q() * 0.2) * k, h);
    }
  }
  // Its collar goes round behind and falls over the shoulders.
  const nape = y0 + H * 1.08 + 0.42 * k;
  skin(
    m,
    (u, v) => {
      const a = mix(0.95, tau - 0.95, u),
        [sa, ca] = [Math.sin(a), Math.cos(a)],
        low = (0.55 + 0.75 * ca * ca * (ca < 0 ? 1 : 0.6)) * k,
        r = v < 1 ? mix(1.42, 0.92, v) : 0.92 - 0.12 * (v - 1);
      return put(sa * r * k * 1.02, v < 1 ? mix(nape - low, nape, Math.max(0, v) ** 0.7) : nape - (v - 1) * 0.6 * k, ca * r * k * 0.86);
    },
    steps(0, 1, 1 / 10),
    [0, 0.45, 0.85, 1, 2],
    cloth(c.shade(trim, 0.82), { solid: false }),
    { feel: 0.02, uv: (u, v) => [(u * 5) / size, v / size] },
  );
  // The hanger, and its hook over the pole.
  const y = y0 + H + 0.35 * k,
    iron = c.deco({ tex: 'girder', tint: 0x8a90a4 }),
    up = y + 0.4 * k,
    R = 0.56;
  if (o.drop) {
    // The hanger on a cord, and the cord over the pole.
    c.tube(m, [put(0, up - 0.3, 0), put(0, up + 0.5, 0)], 0.09, iron, { n: 5 });
    c.tube(m, c.spline([put(0, up + 0.3, 0.02), put(0.06, mix(up, y1, 0.5), 0.05), put(0, y1 - 0.3, 0.5), put(0, y1 + 0.6, 0), put(0, y1 - 0.3, -0.5), put(-0.04, y1 - 1.4, -0.06)], 12), 0.1, c.deco({ tex: 'twist', tint: 0xd8cce0, uv: 1 }), { n: 5 });
  } else c.tube(m, c.spline([put(0, up - 0.2, 0), put(0, y1 - R - 0.35, 0), put(0, y1 - R, 0.1), put(0, y1 - 0.1, R), put(0, y1 + R, 0.05), put(0, y1 + 0.05, -R), put(0, y1 - 0.35, -R * 0.8)], 12), 0.09, iron, { n: 5 });
}
/**
 * A ground as `land` lays it: flat from one corner of its net to the next. What lies on the ground has to lie on this and not on the hill the net was
 * drawn over, or it sinks in here and hangs there.
 */
export function laid(r: ShapeKit, y: Ground, o: { step: number; x?: [number, number]; z?: [number, number] }): Ground {
  const [x0, x1] = o.x ?? [-r.w / 2 + 0.55, r.w / 2 - 0.55],
    [z0, z1] = o.z ?? [-r.d / 2 + 0.55, r.d / 2 - 0.55],
    nx = Math.max(1, Math.round((x1 - x0) / o.step)),
    nz = Math.max(1, Math.round((z1 - z0) / o.step)),
    f = once(y);
  return (x, z) => {
    const u = Math.max(0, Math.min(nx - 1e-6, ((x - x0) / (x1 - x0)) * nx)),
      v = Math.max(0, Math.min(nz - 1e-6, ((z - z0) / (z1 - z0)) * nz)),
      [i, j] = [Math.floor(u), Math.floor(v)],
      [s, t] = [u - i, v - j],
      h = (a: number, b: number) => f(x0 + ((x1 - x0) * (i + a)) / nx, z0 + ((z1 - z0) * (j + b)) / nz),
      [a, b, e, g] = [h(0, 1), h(1, 1), h(1, 0), h(0, 0)];
    if (Math.abs(a - e) <= Math.abs(b - g)) return s + t <= 1 ? g + (e - g) * s + (a - g) * t : b + (a - b) * (1 - s) + (e - b) * (1 - t);
    return s >= t ? g + (e - g) * s + (b - e) * t : g + (a - g) * t + (b - a) * s;
  };
}
/**
 * A ribbon sewn down along a line: one long stitch after the other, all alike, each coming up out of a hole a needle has made and going down into the
 * next. `y` is the ground as it is laid. Where one has come out it stands up in a loop.
 */
export function stitching(m: Mason, y: Ground, pts: P[], o: { side: number; tint: number; wide?: number; every?: number; glow?: number; hole?: number; loose?: number[]; cloth?: number | ((x: number, z: number) => number); free?: (x: number, z: number) => boolean }) {
  const long: { p: P; d: P; s: number }[] = [];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      n = Math.max(1, Math.round(l / 0.2));
    for (let j = 0; j < n; j++) long.push({ p: c.mixP(a, b, j / n), d: [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l], s: s + (l * j) / n });
    s += l;
  }
  // Round a corner it turns by and by, or a stitch there would be torn in two.
  const turn = long.map((_, i): P => {
    const [a, b] = [long[Math.max(0, i - 5)].p, long[Math.min(long.length - 1, i + 5)].p],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    return [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l];
  });
  long.forEach((e, i) => (e.d = turn[i]));
  const at = (d: number, up: number, more = 0): P => {
      let i = long.findIndex((e) => e.s >= d);
      if (i < 0) i = long.length - 1;
      const [q, w] = [long[i], long[Math.max(0, i - 1)]],
        t = i ? (d - w.s) / (q.s - w.s || 1) : 0,
        on = c.mixP(w.p, q.p, t),
        to = c.mixP(w.d, q.d, t),
        [X, Z] = [on[0] + to[2] * (o.side + more), on[2] - to[0] * (o.side + more)];
      return [X, y(X, Z) + up, Z];
    },
    half = (o.wide ?? 0.36) / 2,
    // As many as go in, and the length made to fit: no odd bit left over at the end.
    n = Math.max(1, Math.round((s - 0.4) / (o.every ?? 2.2))),
    step = (s - 0.4) / n,
    gone = (d: number) => o.free && !o.free(...((p) => [p[0], p[2]] as [number, number])(at(d, 0))),
    thread = c.deco({ tex: 'twist', uv: 0.8, tint: o.tint }),
    band: Coat = { tex: WOOL, tint: o.tint, solid: false, cell: 99 },
    hole: Coat = { tex: 'plain', tint: o.hole ?? 0x0c0810, solid: false, cell: 99 },
    N = 12,
    R = Math.max(0.13, half * 0.9);
  for (let k = 0; k < n; k++) {
    const a = 0.2 + k * step,
      from = a + 0.28,
      to = a + step - 0.28;
    if (gone(from) || gone(to) || gone((from + to) / 2)) continue;
    // Two holes, punched: round, and the cloth has puckered up round each where the thread pulls at it.
    for (const d of [from, to]) {
      const rim = (i: number, w: number, up: number): P => at(d + Math.cos((i / N) * Math.PI * 2) * R * w, up, Math.sin((i / N) * Math.PI * 2) * R * w),
        mid = at(d, 0),
        cloth = typeof o.cloth === 'function' ? o.cloth(mid[0], mid[2]) : o.cloth;
      for (let i = 0; i < N; i += 2) m.quad(at(d, 0.03), rim(i, 1.06, 0.03), rim(i + 1, 1.06, 0.03), rim(i + 2, 1.06, 0.03), hole);
      if (cloth !== undefined)
        for (let i = 0; i < N; i++) {
          const out = (j: number) => (j % 2 ? 2 : 1.65),
            up = (j: number) => (j % 2 ? 0.095 : 0.075),
            t = (j: number) => c.shade(cloth, j % 2 ? 1.14 : 0.9);
          m.quad(rim(i, out(i), 0.004), rim(i, 1, up(i)), rim(i + 1, 1, up(i + 1)), rim(i + 1, out(i + 1), 0.004), { ...band, tint: cloth, double: true }, [[i / 4, 0], [i / 4, 0.12], [(i + 1) / 4, 0.12], [(i + 1) / 4, 0]], { nor: [0, 1, 2, 3].map(() => [0, 1, 0] as P), tint: [cloth, t(i), t(i + 1), cloth], glow: [0.02, 0.03, 0.03, 0.02] });
        }
    }
    if (o.loose?.some((l) => Math.abs(l - (from + to) / 2) < step / 2)) {
      const h = 1.7;
      c.tube(m, c.spline([at(from, -0.1), at(from - 0.05, h * 0.55, 0.1), at(c.mix(from, to, 0.35), h, 0.3), at(c.mix(from, to, 0.75), h * 0.7, 0.3), at(to + 0.05, h * 0.35, 0.1), at(to, -0.1)], 12), half * 0.45, thread, { n: 5, caps: false });
      continue;
    }
    const cuts = [from, from + R * 0.6, from + R * 1.15, ...steps(from + R * 2.2, to - R * 2.2, 0.3), to - R * 1.15, to - R * 0.6, to],
      row = cuts.map((d) => {
        const e = Math.min(d - from, to - d),
          // Drawn together, over the rim and in.
          w = half * (0.45 + 0.55 * smooth(0, R * 2.4, e)),
          up = e < 0.01 ? 0.034 : e < R ? 0.09 : e < R * 1.6 ? 0.12 : 0.045;
        return [at(d, up, -w), at(d, up + (e < 0.01 ? 0.004 : 0.05), 0), at(d, up, w)];
      });
    for (let i = 1; i < row.length; i++)
      for (const e of [0, 1]) {
        const [p, q, u, v] = [row[i - 1][e + 1], row[i - 1][e], row[i][e], row[i][e + 1]],
          V = [cuts[i - 1] * 1.2, cuts[i] * 1.2];
        m.quad(p, q, u, v, band, [[e * 0.4 + 0.4, V[0]], [e * 0.4, V[0]], [e * 0.4, V[1]], [e * 0.4 + 0.4, V[1]]], { nor: [0, 1, 2, 3].map(() => [0, 1, 0] as P), tint: [1, 0, 0, 1].map((c2) => c.shade(o.tint, e === c2 ? 0.86 : 1)), glow: [0, 1, 2, 3].map(() => o.glow ?? 0.05) });
      }
  }
}
