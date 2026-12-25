/**
 * What every room of Mothwood is part of: one hillside of linen, folded and stacked on terraces against the west slope until it was
 * a slope itself, and then trees. Rooms ask the same questions here in world metres, so a fold that goes out of one comes into the next.
 *
 *   cliffs    the sides: the stacked cloths themselves, each with its rounded fold, drawn in round a room's doors
 *   land      the ground: one sheet over everything, from a height function, so that a path, a lamp and a trunk can all ask how high it is
 *   track     a trodden way, pressed into the ground
 *   hem       the red double stripe along the edge of the best sheet. It is the road: wherever it goes, there is a way through
 *   fell      a long fold that juts out over nothing: a ledge to walk
 *   tree      a trunk of gathered cloth with a crown of lace
 *   leaves    the canopy over a whole room, with holes, and stars of daylight in them
 *   thread    a red thread to climb, stitched up a face. Anybody can
 */
import type { Coat, Mason, P } from '../../../areas/mason';
import * as c from '../../kits/common';
import * as k from '../../kits/moth';
import { laced } from '../../../player/holds';
import type { ShapeKit } from '../../types';

export { c, k, laced };
export type { Coat, Mason, P, ShapeKit };
export const { mix, mixP, shade, dist, tau, tube, deco, chance, spline } = c;

type Side = 'n' | 's' | 'e' | 'w';
/** Linen by lamplight and by what falls through the leaves: pale, or nobody could find the way. */
export const pale: Coat = { tex: 'damask', tint: 0xb6c3d8, solid: 'cloth', foot: 0 };
export const trod: Coat = { tex: 'damask', tint: 0xdbe3ee, solid: 'cloth', foot: 0 };
export const steep: Coat = { tex: 'damask', tint: 0x8292ae, solid: 'cloth', foot: 0 };
export const behind: Coat = { tex: 'damask', tint: 0x4c5a76, solid: 'cloth', cell: 9, foot: 0 };
const cloths = [0x93a4c0, 0x7f90ae, 0x8f8aa8, 0x86a0a8, 0xa3b1c8, 0x7a88a4];
export const red = 0xb03a32;
/** Tinea is awake, every case has split, and the wood glows. */
export const awake = (r: ShapeKit) => r.flag('#tinea');

export const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Slow unevenness about -1..1. Takes room space, looks in world space. */
export const swell = (r: ShapeKit) => {
  const [X, , Z] = r.plan.at!;
  return (x: number, z: number, size = 11) => {
    const a = (x + X) / size,
      b = (z + Z) / size;
    return (Math.sin(a * 1.9 + Math.sin(b * 1.3) * 1.4) + Math.sin(b * 2.3 + Math.sin(a * 0.9 + 2) * 1.7) + 0.5 * Math.sin((a + b) * 3.7)) / 2.5;
  };
};
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return s - Math.floor(s);
};

/* ---------- ways and ground ---------- */
export interface Track {
  pts: P[];
  wide: number;
  at(x: number, z: number): { off: number; y: number };
}
export function track(pts: P[], wide = 2.6, round = true): Track {
  const fine = round && pts.length > 2 ? spline(pts, pts.length * 5) : pts;
  return {
    pts: fine,
    wide,
    at(x, z) {
      let off = Infinity,
        y = 0;
      for (let i = 1; i < fine.length; i++) {
        const [a, b] = [fine[i - 1], fine[i]],
          dx = b[0] - a[0],
          dz = b[2] - a[2],
          l = dx * dx + dz * dz,
          t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / l)) : 0,
          q = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t);
        if (q < off) (off = q), (y = mix(a[1], b[1], t));
      }
      return { off, y };
    },
  };
}
export type Ground = (x: number, z: number) => number;
/** A ground that all ways lie on: between them it leans from the nearest to the next, and `lift` adds what the cloth does by itself. */
export function draped(ways: Track[], lift: Ground = () => 0, soft = 3): Ground {
  return (x, z) => {
    let sum = 0,
      w = 0,
      near = Infinity,
      ny = 0;
    for (const t of ways) {
      const q = t.at(x, z),
        off = Math.max(0, q.off - t.wide / 2);
      if (off < near) (near = off), (ny = q.y);
      const k = 1 / (off + 0.05) ** 2;
      sum += q.y * k;
      w += k;
    }
    return mix(ny, Math.max(0, sum / w + lift(x, z)), smooth(0, soft, near));
  };
}
export interface LandOptions {
  step?: number;
  x?: [number, number];
  z?: [number, number];
  coat?: (x: number, z: number, y: number, lean: number) => Coat | null;
  ways?: Track[];
}
/** One sheet. A quad a cell, folded along its shorter diagonal; steep cells darker, trodden ones pale. */
export function land(m: Mason, r: ShapeKit, y: Ground, o: LandOptions = {}) {
  const [x0, x1] = o.x ?? [-r.w / 2 + 0.55, r.w / 2 - 0.55],
    [z0, z1] = o.z ?? [-r.d / 2 + 0.55, r.d / 2 - 0.55],
    s = o.step ?? 1.6,
    nx = Math.max(1, Math.round((x1 - x0) / s)),
    nz = Math.max(1, Math.round((z1 - z0) / s)),
    rows: P[][] = Array.from({ length: nz + 1 }, (_, j) =>
      Array.from({ length: nx + 1 }, (_, i): P => {
        const x = mix(x0, x1, i / nx),
          z = mix(z0, z1, j / nz);
        return [x, y(x, z), z];
      }),
    );
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = rows[j + 1][i],
        b = rows[j + 1][i + 1],
        e = rows[j][i + 1],
        g = rows[j][i],
        mx = (a[0] + b[0]) / 2,
        mz = (a[2] + g[2]) / 2,
        my = (a[1] + b[1] + e[1] + g[1]) / 4,
        lean = Math.max(Math.abs(a[1] - e[1]), Math.abs(b[1] - g[1])) / Math.hypot(s, s),
        coat = o.coat ? o.coat(mx, mz, my, lean) : o.ways?.some((w) => w.at(mx, mz).off < w.wide * 0.55) ? trod : lean > 0.7 ? steep : pale;
      if (!coat) continue;
      const q: P[] = Math.abs(a[1] - e[1]) <= Math.abs(b[1] - g[1]) ? [a, b, e, g] : [b, e, g, a];
      // Mapped from above, or along the face where it is steep, so the weave never smears.
      const uv = (p: P): [number, number] => (lean > 1.1 ? [(p[0] + p[2]) / 4, p[1] / 4] : [p[0] / 4, -p[2] / 4]);
      m.quad(q[0], q[1], q[2], q[3], { cell: 99, ...coat }, q.map(uv));
    }
}
/** The red double stripe, laid along a line `side` metres to the left of a way (negative: right). */
export function hem(m: Mason, r: ShapeKit | null, y: Ground, pts: P[], o: { side?: number; w?: number; tint?: number; up?: number } = {}) {
  const side = o.side ?? 0,
    up = o.up ?? 0.05,
    long: P[] = [];
  // It goes out by the door; the next room has the rest of it.
  if (r) pts = pts.filter((p) => Math.abs(p[0]) < r.w / 2 - 0.4 && Math.abs(p[2]) < r.d / 2 - 0.4);
  // Close enough together to lie on the ground whatever it does.
  for (let i = 1; i < pts.length; i++) {
    const n = Math.max(1, Math.round(dist(pts[i - 1], pts[i]) / 0.8));
    for (let j = i === 1 ? 0 : 1; j <= n; j++) long.push(mixP(pts[i - 1], pts[i], j / n));
  }
  for (const [at, w] of [[0, o.w ?? 0.42], [(o.w ?? 0.42) * 1.35, (o.w ?? 0.42) * 0.36]] as const) {
    const edge = long.map((p, i) => {
      const a = long[Math.max(0, i - 1)],
        b = long[Math.min(long.length - 1, i + 1)],
        q = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
        [sx, sz] = [(b[2] - a[2]) / q, -(b[0] - a[0]) / q],
        e = (k: number): P => {
          const x = p[0] + sx * k,
            z = p[2] + sz * k;
          return [x, y(x, z) + up, z];
        };
      return [e(side + at - w / 2), e(side + at + w / 2)];
    });
    for (let i = 1; i < edge.length; i++) m.quad(edge[i - 1][1], edge[i - 1][0], edge[i][0], edge[i][1], { ...deco({ tex: 'twist', uv: 1.2, tint: o.tint ?? red, double: true }), cell: 99 });
  }
}

/* ---------- the sides ---------- */
/** Where one stacked cloth ends and the next begins, in world metres, the same for the whole hillside. */
const layers = (() => {
  const out = [-166];
  for (let i = 0; out[out.length - 1] < -20; i++) out.push(out[out.length - 1] + 2.1 + noise(i) * 2.3);
  return out;
})();
export interface CliffOptions {
  /** How far up: default to the top. A function of metres along the wall, left to right seen from inside. */
  to?: number;
  /** How far the folds stick out. */
  deep?: number;
  /** Nothing is drawn below this ground. */
  over?: Ground;
  tints?: readonly number[];
  /** Sheer: nothing to stand on or catch hold of without a stitch. */
  sheer?: boolean;
  every?: number;
}
export function cliff(m: Mason, r: ShapeKit, side: Side, o: CliffOptions = {}) {
  const Y = r.plan.at![1],
    top = Math.min(r.h, o.to ?? r.h),
    across = side === 'n' || side === 's',
    half = (across ? r.w : r.d) / 2,
    away = (across ? r.d : r.w) / 2 - 0.6,
    yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side],
    deep = o.deep ?? 0.8,
    doors = Object.values(r.doors)
      .filter((q) => q.face === side)
      .map((q) => ({ x: side === 'n' ? q.at[0] : side === 's' ? -q.at[0] : side === 'e' ? q.at[2] : -q.at[2], y: q.at[1], w: q.wide / 2, h: q.high })),
    grid = (from: number, to: number, every: number, more: number[]) => {
      const n = Math.max(1, Math.round((to - from) / every)),
        all = [...more.filter((v) => v > from && v < to), ...Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n)).filter((v) => !more.some((q) => Math.abs(q - v) < every * 0.35))];
      return all.concat(all.includes(from) ? [] : [from], all.includes(to) ? [] : [to]).sort((a, b) => a - b);
    },
    xs = grid(-half, half, o.every ?? 2.8, doors.flatMap((q) => [q.x - q.w, q.x + q.w])),
    ys: { y: number; nose: number; n: number }[] = [];
  layers.forEach((l, i) => {
    const a = l - Y,
      t = (layers[i + 1] ?? l + 3) - l;
    // A crevice, the belly of the fold, its shoulder.
    for (const [s, nose] of [[0, 0], [0.16, 0.8], [0.5, 1], [0.84, 0.84]]) if (a + t * s > 0.01 && a + t * s < top - 0.01) ys.push({ y: a + t * s, nose, n: i });
  });
  for (const y of [0, top, ...doors.flatMap((q) => [q.y, q.y + q.h])]) {
    if (y < 0 || y > top) continue;
    const near = ys.find((q) => Math.abs(q.y - y) < 0.3);
    if (near) near.y = y;
    else ys.push({ y, nose: 0.5, n: Math.max(0, layers.findIndex((l) => l - Y > y) - 1) });
  }
  ys.sort((a, b) => a.y - b.y);
  const seed = side.charCodeAt(0) + Y,
    out = (x: number, q: { y: number; nose: number; n: number }) => {
      let free = 1;
      for (const d of doors) free = Math.min(free, smooth(0, 1.7, Math.hypot(Math.max(0, Math.abs(x - d.x) - d.w), Math.max(0, d.y - q.y, q.y - d.y - d.h))));
      const own = 0.35 + 0.65 * noise(q.n * 3.1 + seed) * (0.75 + 0.25 * Math.sin(x * 0.31 + q.n * 2.3)) + 0.12 * Math.sin(x * 1.1 + q.n);
      return free * deep * (0.1 + (o.sheer ? 0.25 : 0.9) * q.nose * own);
    },
    tints = o.tints ?? cloths;
  r.wall(side, behind, { to: top });
  m.at(-Math.sin(yaw) * away, 0, -Math.cos(yaw) * away, yaw, () => {
    const room = (x: number): [number, number] => (side === 'n' ? [x, -away + 1] : side === 's' ? [-x, away - 1] : side === 'e' ? [away - 1, x] : [-away + 1, -x]);
    for (let i = 1; i < xs.length; i++) {
      const [x0, x1] = [xs[i - 1], xs[i]],
        low = o.over ? o.over(...room((x0 + x1) / 2)) - 1.6 : -1;
      for (let j = 1; j < ys.length; j++) {
        const [a, b] = [ys[j - 1], ys[j]],
          my = (a.y + b.y) / 2;
        if (b.y < low || doors.some((d) => x0 >= d.x - d.w - 0.01 && x1 <= d.x + d.w + 0.01 && my > d.y && my < d.y + d.h)) continue;
        const tint = shade(tints[Math.floor(noise(a.n * 7.3 + seed) * tints.length)], (a.nose < 0.1 ? 0.5 : b.nose < 0.1 ? 1.14 : 0.94) * (0.95 + 0.1 * noise(i + a.n * 13)));
        m.quad([x0, a.y, out(x0, a)], [x1, a.y, out(x1, a)], [x1, b.y, out(x1, b)], [x0, b.y, out(x0, b)], { tex: 'damask', tint, solid: 'cloth', cell: 99 }, [[x0 / 4, a.y / 4], [x1 / 4, a.y / 4], [x1 / 4, b.y / 4], [x0 / 4, b.y / 4]]);
      }
    }
  });
}
export const cliffs = (m: Mason, r: ShapeKit, o: CliffOptions = {}, sides = 'nsew') => {
  for (const s of sides) cliff(m, r, s as Side, o);
};

/* ---------- what stands in it ---------- */
/** A long fold jutting out over nothing: `pts` run along the middle of its top. */
export function fell(m: Mason, pts: P[], wide: number, o: { thick?: number; tint?: number; coat?: Coat } = {}) {
  const t = o.thick ?? 1.1,
    top = o.coat ?? { ...pale, tint: 0xc3cede },
    under: Coat = { ...steep, tint: o.tint ?? 0x7486a4, cell: 5 },
    side = pts.map((_, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        q = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      return [-(b[2] - a[2]) / q, (b[0] - a[0]) / q];
    }),
    e = (i: number, k: number, d: number): P => [pts[i][0] + side[i][0] * k * wide * 0.5, pts[i][1] - d, pts[i][2] + side[i][1] * k * wide * 0.5];
  for (let i = 1; i < pts.length; i++) {
    m.quad(e(i - 1, 1, 0), e(i, 1, 0), e(i, -1, 0), e(i - 1, -1, 0), { ...top, cell: 2.4 });
    m.quad(e(i - 1, -0.8, t), e(i, -0.8, t), e(i, 0.8, t), e(i - 1, 0.8, t), { ...under, tint: shade(under.tint!, 0.6) });
    for (const s of [1, -1]) {
      const strip = (k0: number, d0: number, k1: number, d1: number, f: number) => {
        const [a, b, g, h] = [e(i - 1, s * k0, d0), e(i, s * k0, d0), e(i, s * k1, d1), e(i - 1, s * k1, d1)];
        if (s > 0) m.quad(a, b, g, h, { ...under, tint: shade(under.tint!, f) });
        else m.quad(b, a, h, g, { ...under, tint: shade(under.tint!, f) });
      };
      strip(0.8, t, 1.1, t * 0.6, 0.75);
      strip(1.1, t * 0.6, 1, 0, 1.15);
    }
  }
  for (const [i, s] of [[0, 1], [pts.length - 1, -1]] as const) {
    const q: P[] = [e(i, -0.8, t), e(i, 0.8, t), e(i, 1, 0), e(i, -1, 0)];
    m.poly(s > 0 ? q : q.reverse(), { ...under, tint: shade(under.tint!, 0.9) });
  }
}
/** The red stripe on a ledge, where the ground is the ledge's own line and not a height function. */
export function stripe(m: Mason, pts: P[], side = 0, w = 0.42) {
  const t = track(pts, 1, false);
  hem(m, null, (x, z) => t.at(x, z).y, pts, { side, w });
}
/** Trunk and crown: `h` to the crown's middle. Roots at (x,y,z). */
export function tree(m: Mason, r: ShapeKit, x: number, y: number, z: number, thick: number, h: number, o: { crown?: number; tint?: number; lean?: P; lace?: number; solid?: boolean } = {}) {
  const lean = o.lean ?? [0, 0, 0],
    foot = Math.max(0, y - 0.4);
  x = inside(x, r.w - thick * 2.2);
  z = inside(z, r.d - thick * 2.2);
  k.trunk(m, x, foot, z, thick, y + h - foot, { tint: o.tint, lean, top: 1.5, flare: 1.9 });
  if (o.crown !== 0) crown(m, r, x + lean[0], y + h - 0.6, z + lean[2], o.crown ?? thick * 3.4, { tint: o.lace });
}
const inside = (v: number, size: number) => Math.max(0.35 - size / 2, Math.min(size / 2 - 0.35, v));
/** Lace on its boughs: a wavy parasol, eaten through. Middle at (x,y,z). */
export function crown(m: Mason, r: ShapeKit, x: number, y: number, z: number, wide: number, o: { tint?: number; solid?: boolean } = {}) {
  const q = chance(m, x, y, z, 211),
    n = wide > 11 ? 14 : 10,
    turn = q() * tau,
    R = Array.from({ length: n }, () => (wide / 2) * (0.78 + q() * 0.34)),
    dip = Array.from({ length: n }, () => q()),
    at = (i: number, k: number): P => {
      const a = turn + (i / n) * tau,
        w = R[i % n] * k;
      return [inside(x + Math.sin(a) * w, r.w), Math.min(r.h - 0.3, y + wide * 0.075 * (1 - k * k * 1.6) + (dip[i % n] - 0.5) * wide * 0.07 * k), inside(z + Math.cos(a) * w, r.d)];
    },
    uv = (p: P): [number, number] => [(p[0] - x) / 5.5, (p[2] - z) / 5.5];
  for (let i = 0; i < n; i++)
    for (const [a, b] of [[0.06, 0.5], [0.5, 0.84], [0.84, 1.04]]) {
      const v = [at(i, b), at(i + 1, b), at(i + 1, a), at(i, a)],
        whole = b < 0.6 ? q() < 0.7 : q() < 0.3;
      m.quad(v[0], v[1], v[2], v[3], { tex: whole ? 'damask' : 'eaten', tint: shade(o.tint ?? 0x51617f, 0.8 + q() * 0.4), solid: o.solid ? 'cloth' : false, double: true, cell: 99, glow: 0.06 }, v.map(uv));
    }
}
/** Over a whole room, tier by tier. What is left open shows the sky; `y` is about where the lowest hang. */
export function leaves(m: Mason, r: ShapeKit, y: number, o: { n?: number; wide?: number; clear?: (x: number, z: number) => boolean; rise?: number; tint?: number } = {}) {
  const wide = o.wide ?? 12,
    nx = Math.max(2, Math.round(r.w / (wide * 0.66))),
    nz = Math.max(2, Math.round(r.d / (wide * 0.66))),
    q = chance(m, y, nx, nz, 223);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const s = wide * (0.8 + q() * 0.35),
        x = ((i + 0.5) / nx - 0.5) * r.w + (q() - 0.5) * wide * 0.3,
        z = ((j + 0.5) / nz - 0.5) * r.d + (q() - 0.5) * wide * 0.3,
        lift = q() * (o.rise ?? 3),
        X = Math.max(-r.w / 2 + s * 0.54, Math.min(r.w / 2 - s * 0.54, x)),
        Z = Math.max(-r.d / 2 + s * 0.54, Math.min(r.d / 2 - s * 0.54, z));
      if (o.clear?.(X, Z)) continue;
      crown(m, r, X, Math.min(r.h - s * 0.12, y + lift), Z, s, { tint: o.tint });
    }
}
/** Red thread, stitched up a face that looks along `yaw`: a ladder for anybody. */
export function thread(m: Mason, x: number, y0: number, y1: number, z: number, yaw: number) {
  k.stitches(m, [x, y0, z], [x, y1, z], yaw, { w: 1.1, every: 0.8, r: 0.09, tint: red, loose: 0.1 });
}
/** Something to hop on whose top is at (x,y,z): a mushroom on its stem from the ground under it. */
export function cap(m: Mason, r: ShapeKit | null, x: number, y: number, z: number, w: number, foot: number, o: { lit?: number; tint?: number } = {}) {
  const thick = w * 0.16;
  k.mushroom(m, r, x, foot, z, w, { h: Math.max(0.3, (y - foot - thick) / 0.84), flat: true, lean: 0, lit: o.lit ?? 0.8, tint: o.tint });
}
/** A pile of folded cloth whose top is at (x,y,z), standing on `foot`, its fold toward `yaw`. */
export function pile(m: Mason, x: number, y: number, z: number, w: number, d: number, foot: number, o: { yaw?: number; tints?: readonly number[] } = {}) {
  const a = o.yaw ?? 0;
  k.stack(m, x + (Math.sin(a) * d) / 2, foot, z + (Math.cos(a) * d) / 2, w, y - foot, d, { yaw: a, tints: o.tints ?? [0xb4c2d8, 0xa2b1cc, 0xaaa6c0, 0xc6d0e0] });
}
/** Post lamp standing on the ground: warm for people, cold for whatever is not. */
export const post = (m: Mason, r: ShapeKit, x: number, y: number, z: number, o: { cold?: boolean; h?: number; reach?: number; power?: number; yaw?: number } = {}) => k.lanternPost(m, r, x, y, z, { kind: 'post', reach: o.cold ? 11 : 15, power: o.cold ? 1.5 : 2.1, ...o });
/** A lamp with nothing to see: what the leaves let through. */
export const glimmer = (m: Mason, x: number, y: number, z: number, reach = 16, power = 0.8, tint = 0x9fc4ee) => m.lamp(x, y, z, tint, reach, power);
/** One sheet standing on edge: a slab to climb, or to be stopped by. Foot middle at (x,y,z), `w` along its face, which looks along `yaw`. */
export function sheet(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; thick?: number; tint?: number } = {}) {
  const t = o.thick ?? 1,
    tint = o.tint ?? 0xb4c2dc;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0, 0, w, h, t, { tex: 'damask', tint, solid: 'cloth', cell: 3 }, '', { tex: 'damask', tint: 0xd4dcea, solid: 'cloth', cell: 2 });
    // Folded over at the top, so that it has an edge to be seen by.
    m.box(0, h - 0.5, 0, w + 0.12, 0.56, t + 0.16, { tex: 'damask', tint: shade(tint, 1.16), solid: false, cell: 99 }, 'b');
  });
}
/** Two faces near enough to go up between, both laced: at `a` and `b` (feet), which look at each other. */
export function chimney(m: Mason, a: P, b: P, h: number) {
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  laced(m, a[0], a[1] + 0.3, a[2], h - 0.5, { yaw, w: 0.8 });
  laced(m, b[0], b[1] + 0.3, b[2], h - 0.5, { yaw: yaw + Math.PI, w: 0.8 });
}
/** Every room here is out of doors: the sky comes in wherever the leaves let it, and what lies beyond is there to be seen. */
export function outdoors(r: ShapeKit) {
  r.outlook();
  r.daylight();
}
