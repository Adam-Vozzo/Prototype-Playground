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
export const pale: Coat = { tex: 'damask', tint: 0xcfdaeb, solid: 'cloth', foot: 0 };
export const trod: Coat = { tex: 'damask', tint: 0xf2f6fc, solid: 'cloth', foot: 0 };
export const steep: Coat = { tex: 'damask', tint: 0xb4c2da, solid: 'cloth', foot: 0 };
export const behind: Coat = { tex: 'damask', tint: 0x4c5a76, solid: 'cloth', cell: 9, foot: 0 };
const cloths = [0xc4d2ea, 0xaebcd8, 0xcbbcdc, 0xaed0cc, 0xdce4f2, 0xa6b4d2, 0xd8c6cc];
/** Best linen that has lain in the wet: green in the hollows, a little rose where it is dry. `n` 0..1. */
const stain = (tint: number, n: number) => {
  const [a, b] = n < 0.5 ? [0x8fd0b4, (0.5 - n) * 0.8] : [0xe8b8d0, (n - 0.5) * 0.55],
    ch = (s: number) => Math.round(mix((tint >> s) & 255, (a >> s) & 255, b)) << s;
  return ch(16) | ch(8) | ch(0);
};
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
  /** Metres of its texture, and whether it is all one colour: the wet has got into the old linen, but not into wool. */
  uv?: number;
  dry?: boolean;
  /** Colour and glow at a point: then it is drawn as one soft thing, and `coat` only says what it is made of. */
  soft?: (x: number, z: number, y: number, lean: number) => { tint: number; glow?: number };
}
/** One sheet. A quad a cell, folded along its shorter diagonal; steep cells darker, trodden ones pale. */
export function land(m: Mason, r: ShapeKit, y: Ground, o: LandOptions = {}) {
  const [x0, x1] = o.x ?? [-r.w / 2 + 0.55, r.w / 2 - 0.55],
    [z0, z1] = o.z ?? [-r.d / 2 + 0.55, r.d / 2 - 0.55],
    s = o.step ?? 1.6,
    wide = o.uv ?? 4,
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
      const uv = (p: P): [number, number] => (lean > 1.1 ? [(p[0] + p[2]) / wide, p[1] / wide] : [p[0] / wide, -p[2] / wide]);
      const wet = coat === trod ? 0.5 : 0.5 + 0.5 * Math.sin(mx * 0.23 + Math.sin(mz * 0.31) * 1.7) * Math.cos(mz * 0.19 + 1);
      const look = o.soft && q.map((p) => {
        const [gx, gz] = [(y(p[0] + 0.3, p[2]) - y(p[0] - 0.3, p[2])) / 0.6, (y(p[0], p[2] + 0.3) - y(p[0], p[2] - 0.3)) / 0.6],
          l = Math.hypot(gx, 1, gz);
        return { nor: [-gx / l, 1 / l, -gz / l] as P, ...o.soft!(p[0], p[2], p[1], Math.hypot(gx, gz)) };
      });
      m.quad(q[0], q[1], q[2], q[3], { cell: 99, ...coat, tint: o.dry ? coat.tint : stain(coat.tint ?? 0xffffff, wet) }, q.map(uv), look && { nor: look.map((e) => e.nor), tint: look.map((e) => e.tint), glow: look.map((e) => e.glow ?? 0) });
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
  /** The whole side comes and goes by this much, slowly, away from doors: no two metres of a wood are in one plane. */
  bay?: number;
}
/** How far the face stands into the room at `x` along it (left to right seen from inside) and height `y`. */
export type Face = { side: Side; out(x: number, y: number): number };
export function cliff(m: Mason, r: ShapeKit, side: Side, o: CliffOptions = {}): Face {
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
    ends = o.to !== undefined && o.to < r.h ? 1 : 0,
    // Where it stops short of the leaves its top edge is no ruler's work.
    brim = (x: number, y: number) => (ends && y > top - 0.05 ? y + 1.5 * Math.sin(x * 0.37 + seed) * Math.sin(x * 0.11 + 1) - 0.6 : y),
    out = (x: number, q: { y: number; nose: number; n: number }) => {
      let free = 1,
        far = 99;
      for (const d of doors) far = Math.min(far, Math.hypot(Math.max(0, Math.abs(x - d.x) - d.w), Math.max(0, d.y - q.y, q.y - d.y - d.h)));
      free = smooth(0, 1.7, far);
      const bay = (o.bay ?? 0) * smooth(1, 7, far) * smooth(top, top - 9, q.y) * (0.5 + 0.5 * Math.sin(x * 0.21 + seed * 1.3 + Math.sin(q.y * 0.13 + seed) * 1.2));
      const own = 0.35 + 0.65 * noise(q.n * 3.1 + seed) * (0.75 + 0.25 * Math.sin(x * 0.31 + q.n * 2.3)) + 0.12 * Math.sin(x * 1.1 + q.n);
      return bay + free * deep * (0.1 + (o.sheer ? 0.25 : 0.9) * q.nose * own);
    },
    tints = o.tints ?? cloths;
  r.wall(side, behind, { to: top - ends * 2 });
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
        m.quad([x0, a.y, out(x0, a)], [x1, a.y, out(x1, a)], [x1, brim(x1, b.y), out(x1, b)], [x0, brim(x0, b.y), out(x0, b)], { tex: 'damask', tint, solid: 'cloth', cell: 99 }, [[x0 / 4, a.y / 4], [x1 / 4, a.y / 4], [x1 / 4, b.y / 4], [x0 / 4, b.y / 4]]);
      }
    }
  });
  return {
    side,
    out(x, y) {
      const j = Math.max(1, ys.findIndex((q) => q.y >= y)),
        [a, b] = [ys[j - 1], ys[j] ?? ys[j - 1]],
        i = Math.max(1, xs.findIndex((q) => q >= x)),
        [x0, x1] = [xs[i - 1], xs[i]],
        u = Math.max(0, Math.min(1, (x - x0) / (x1 - x0))),
        v = b.y > a.y ? Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y))) : 0;
      // As it was built: flat between one column and the next.
      return mix(mix(out(x0, a), out(x1, a), u), mix(out(x0, b), out(x1, b), u), v);
    },
  };
}
/** Work on a face as if it were a sheet of paper: x to the right, y up, `on` gives a point of it `up` metres clear of the cloth. */
export function onFace(m: Mason, r: ShapeKit, f: Face, build: (on: (x: number, y: number, up?: number) => P) => void) {
  const across = f.side === 'n' || f.side === 's',
    away = (across ? r.d : r.w) / 2 - 0.6,
    yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[f.side];
  m.at(-Math.sin(yaw) * away, 0, -Math.cos(yaw) * away, yaw, () => build((x, y, up = 0.06) => [x, y, f.out(x, y) + up]));
}
export const cliffs = (m: Mason, r: ShapeKit, o: CliffOptions = {}, sides = 'nsew') => [...sides].map((s) => cliff(m, r, s as Side, o));
/** Where the floor may be flat although a way comes down over it: everywhere but under the way, and there too once it is down. */
export const keep = (t: Track, x: number, z: number, to = 0) => {
  const q = t.at(x, z);
  return Math.max(smooth(t.wide / 2, t.wide / 2 + 2, q.off), smooth(1.3, 0.3, Math.abs(q.y - to)));
};

/**
 * What a side of the wood is hung with: cloths come down over the edge of a layer and eaten through, shelves of mushroom out of reach,
 * a cold light in a fold, and enough of a glow at its foot to see that it goes on.
 */
export function clad(m: Mason, r: ShapeKit, faces: Face[], y: Ground, o: { warm?: boolean; top?: number; thin?: number; free?: (x: number, z: number) => boolean } = {}) {
  for (const f of faces) {
    const across = f.side === 'n' || f.side === 's',
      wide = across ? r.w : r.d,
      away = (across ? r.d : r.w) / 2 - 0.6,
      sign = f.side === 'n' || f.side === 'e' ? 1 : -1,
      q = chance(m, wide, away, f.side.charCodeAt(0), 257),
      doors = Object.values(r.doors).filter((d) => d.face === f.side).map((d) => ({ x: sign * (across ? d.at[0] : d.at[2]), y: d.at[1] })),
      room = (x: number, yy: number, out: number): P => (across ? [sign * x, yy, (f.side === 'n' ? -1 : 1) * (away - out)] : [(f.side === 'w' ? -1 : 1) * (away - out), yy, sign * x]),
      foot = (x: number) => Math.max(0, ...[1.4, 3, 5].map((out) => y(room(x, 0, out)[0], room(x, 0, out)[2]))),
      clear = (x: number, a: number, b: number, w2: number) => doors.every((d) => Math.abs(d.x - x) > w2 + 2.6 || a > d.y + 6.4 || b < d.y - 1.4) && o.free?.(room(x, 0, 2)[0], room(x, 0, 2)[2]) !== false,
      top = Math.min(o.top ?? 99, r.h - 3);
    const some = (every: number) => Math.round((wide / every) * (o.thin ?? 1));
    onFace(m, r, f, () => {
      for (let i = 0, n = some(8.5); i < n; i++) {
        const w = 2.2 + q() * 3,
          x = ((i + 0.2 + q() * 0.6) / n - 0.5) * (wide - 6),
          low = foot(x) + 2.8,
          y1 = Math.min(top, low + 3 + q() * (top - low) * 0.8),
          y0 = Math.max(low, y1 - 3 - q() * 8);
        if (y1 - y0 < 2 || !clear(x, y0, y1, w / 2)) continue;
        const nx = 7,
          ny = 3,
          deep = Math.max(...[-1, 0, 1].flatMap((a) => [0, 0.33, 0.66, 1].map((b) => f.out(x + (a * w) / 2, mix(y0, y1, b))))) + 0.12,
          lace = q() < 0.55,
          coat: Coat = { ...deco({ tex: lace ? 'eaten' : 'damask', tint: shade(o.warm ? 0xe8dcd4 : 0xdce6f6, 0.8 + q() * 0.3), double: true }), cell: 99, glow: lace ? 0.05 : 0.02 },
          at = (a: number, b: number): P => {
            const u = a / nx,
              v = b / ny;
            return [x + (u - 0.5) * w * mix(1, 0.62, v), mix(y0 + Math.abs(Math.sin(u * 7 + i)) * 0.9, y1, v), deep + 0.14 + (0.05 + 0.2 * (1 - v)) * Math.cos(a * Math.PI) + (1 - v) * 0.2];
          };
        for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) m.quad(at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1), coat);
      }
      for (let i = 0, n = some(11); i < n; i++) {
        const x = ((i + 0.15 + q() * 0.7) / n - 0.5) * (wide - 5),
          low = foot(x) + 4.6 + q() * 5;
        for (let j = 0; j < 3; j++) {
          const X = x + (j - 1) * (0.9 + q() * 0.5),
            Y1 = low + j * 0.7 + q() * 0.4,
            s = 0.45 + q() * 0.7;
          if (Y1 < top && clear(X, Y1, Y1, 1)) k.bracketCap(m, null, X, Y1, f.out(X, Y1) - 0.1, s, { lit: 0.9 });
        }
      }
    });
    for (let i = 0, n = some(6); i < n; i++) {
      const x = ((i + q()) / n - 0.5) * (wide - 3),
        yy = foot(x) + 1 + q() * q() * 9,
        p = room(x, yy, f.out(x, yy) + 0.25);
      if (yy < top && clear(x, yy, yy, 0)) r.halo(p[0], p[1], p[2], q() < 0.3 || o.warm ? k.hue.gill : k.hue.cold, 0.5 + q() * 0.5, 0.5, 0.5);
    }
    for (let i = 0, n = Math.max(1, Math.round(wide / 24)); i < n; i++) {
      const p = room(((i + 0.5) / n - 0.5) * wide, 0, 3.4);
      glimmer(m, p[0], y(p[0], p[2]) + 4.4, p[2], 13, o.warm ? 0.8 : 1, o.warm ? 0xf0bf90 : 0xa8c8f0);
    }
  }
}
/** Stars of daylight, fallen through the lace and lying on whatever there is: drawn out towards the north-east, as the low sun does it. */
export function coins(m: Mason, y: Ground, x: number, z: number, wide: number, n: number) {
  const q = chance(m, x, z, n, 263);
  for (let i = 0; i < n; i++) {
    const s = 0.25 + q() ** 2 * 1.3,
      lift = q() * 0.05,
      [X, Z] = [x + (q() + q() - 1) * wide, z + (q() + q() - 1) * wide],
      at = (a: number, b: number): P => {
        const px = X + (a * 0.73 + b * 1.02) * s,
          pz = Z + (a * 0.68 - b * 1.09) * s;
        return [px, y(px, pz) + 0.03 + lift, pz];
      };
    m.quad(at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5), { tex: 'suncoin', tint: 0x9db8d8, glow: 0.45, solid: false, cell: 99 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}
/**
 * What still hangs on the curtain pole that goes through four of the rooms (world/frame.ts draws it): old gold, pushed together, and eaten
 * from the bottom up. `top` is the pole's middle.
 */
export function curtain(m: Mason, x0: number, x1: number, z: number, top: number, bottom: number, o: { tint?: number } = {}) {
  const q = chance(m, x0, z, top, 269),
    n = Math.round((x1 - x0) / 0.62),
    ys = [0, 0.3, 0.62, 1],
    tint = o.tint ?? 0xd8b878,
    end = Array.from({ length: n + 1 }, () => q() * 0.3),
    at = (i: number, j: number): P => {
      const v = Math.min(ys[j], 1 - end[i] * (j === 3 ? 1 : 0));
      return [mix(x0, x1, i / n) + Math.sin(i * 1.9 + j) * 0.1, mix(top - 0.95, bottom, v), z + (i % 2 ? 0.34 : -0.34) * (0.7 + v * 0.7)];
    };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 3; j++) m.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), { tex: j === 2 || q() < 0.25 ? 'eaten' : 'damask', tint: shade(tint, (i % 2 ? 0.86 : 1.08) - j * 0.08), double: true, solid: false, cell: 99, glow: 0.03 });
  for (let i = 0; i <= n; i += 2) {
    const [x, y] = at(i, 0);
    m.at(x, top - 0.1, z, Math.PI / 2, () => tube(m, Array.from({ length: 11 }, (_, a): P => [Math.sin((a / 10) * tau) * 0.92, Math.cos((a / 10) * tau) * 0.92, 0]), () => 0.07, { tex: 'verdigris', tint: 0xc8d8c0, solid: false, cell: 99 }, { n: 4, caps: false }));
    void y;
  }
}
/** Lamps on a string from one tree to the next, with a sag in it. */
export function strand(m: Mason, r: ShapeKit, a: P, b: P, n: number, tints: readonly number[] = [0xffc070, 0xff9a58, 0xffdc98]) {
  const at = (t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t) - Math.sin(t * Math.PI) * Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.13, mix(a[2], b[2], t)];
  for (let i = 0; i < n * 2; i++) m.bar(at(i / n / 2), at((i + 1) / n / 2), 0.025, { tint: 0x2a2430, solid: false, cell: 99 }, 4);
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n),
      t = tints[i % tints.length];
    m.lathe(p[0], p[1] - 0.52, p[2], [[0, 0.1], [0.14, 0.23], [0.36, 0.21], [0.48, 0.07]], 7, { tint: t, glow: 0.95, solid: false, cell: 99 });
    if (i % 2 === 0) r.halo(p[0], p[1] - 0.3, p[2], t, 1.5, 0.45, 0.3);
  }
  const p = at(0.5);
  m.lamp(p[0], p[1] - 1.6, p[2], 0xffb468, 17, 2.6);
}

/* ---------- what stands in it ---------- */
/** A long fold jutting out over nothing: `pts` run along the middle of its top. */
export function fell(m: Mason, pts: P[], wide: number, o: { thick?: number; tint?: number; coat?: Coat; under?: Coat } = {}) {
  const t = o.thick ?? 1.1,
    top = o.coat ?? { ...pale, tint: 0xc3cede },
    under: Coat = o.under ?? { ...steep, tint: o.tint ?? 0x7486a4, cell: 5 },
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
  const q = chance(m, x, 0, z, 227),
    tint = o.tint ?? [0xc6d4ec, 0xb8cade, 0xcfc2e0, 0xb8d4cc][Math.floor(q() * 4)],
    top = y + h;
  k.trunk(m, x, foot, z, thick, top - foot, { tint, lean, top: 1.35, flare: 1.9, n: Math.max(6, Math.min(9, Math.round(4 + thick))) });
  // Boughs: twists of the same cloth, going up and out into the lace.
  const n = o.crown === 0 ? 0 : thick > 1.8 ? 5 : 3,
    reach = (o.crown ?? thick * 3.4) * 0.42,
    turn = q() * tau;
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * tau + (q() - 0.5) * 0.7,
      low = top - reach * (0.75 + q() * 0.7),
      s = thick * 0.3,
      at = (k2: number, yy: number): P => [inside(x + lean[0] + Math.sin(a) * k2, r.w), yy, inside(z + lean[2] + Math.cos(a) * k2, r.d)];
    tube(m, spline([at(s, low), at(s + reach * 0.22, low + reach * 0.3), at(reach * 0.75, top - 0.9), at(reach, top - 0.3)], 6), (t) => thick * 0.15 * (1 - t * 0.72), { tex: 'damask', tint: shade(tint, 0.86), solid: false, cell: 99 }, { n: 6, caps: false });
  }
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
/* ---------- small things, and light ---------- */
/** Camphor: white, as big as a boulder to somebody a hand high, and it smells of being kept. */
export function mothball(m: Mason, x: number, y: number, z: number, w: number) {
  const R = w / 2;
  m.lathe(x, y - R * 0.16, z, [[0, R * 0.5], [R * 0.3, R * 0.88], [R, R], [R * 1.6, R * 0.8], [R * 1.92, R * 0.36], [R * 2, 0.02]], w > 1 ? 11 : 8, { tint: 0xeef2f6, solid: w > 0.7 ? 'stone' : false, glow: 0.05, cell: 99 }, false);
}
/** What has been left on the ground of a linen wood, off the ways: buttons, camphor, mushrooms, a fold somebody never put back. */
export function litter(m: Mason, r: ShapeKit, y: Ground, ways: Track[], n: number, o: { free?: (x: number, z: number) => boolean; seed?: number; bare?: boolean } = {}) {
  const q = chance(m, r.w, n, r.d, 229 + (o.seed ?? 0));
  for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
    const x = (q() - 0.5) * (r.w - 4),
      z = (q() - 0.5) * (r.d - 4),
      off = Math.min(...ways.map((w) => w.at(x, z).off - w.wide / 2));
    if (off < 0.9 || o.free?.(x, z) === false) continue;
    const h = y(x, z),
      lean = Math.abs(y(x + 0.6, z) - y(x - 0.6, z)) + Math.abs(y(x, z + 0.6) - y(x, z - 0.6));
    if (lean > 1.5) continue;
    i++;
    const kind = q();
    if (kind < (o.bare ? 0.44 : 0.2)) mothball(m, x, h, z, 0.5 + q() * q() * 1.7);
    else if (kind < 0.44) k.button(m, x, h - 0.03, z, 0.5 + q() * 1.5, { tilt: q() < 0.4 ? 0.7 + q() * 0.6 : 0.05, yaw: q() * tau, tint: [0xcabfa6, 0x9aa4b4, 0xa88a74, 0xb98a7c][Math.floor(q() * 4)], thread: undefined });
    else if (kind < 0.8) for (let j = 0; j < 2; j++) k.mushroom(m, null, x + (q() - 0.5) * 1.4, y(x, z) - 0.05, z + (q() - 0.5) * 1.4, 0.2 + q() * 0.5, { solid: false, lit: 0.85 });
    else pile(m, x, h + 0.5 + q() * 0.7, z, 1.3 + q() * 1.2, 1.1 + q() * 0.8, Math.max(0, h - 0.4), { yaw: q() * tau });
  }
}
/** Four white wings at rest, `open` from folded (0) to flat (1). The body looks out along +z. */
export function wings(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; open?: number; tint?: number } = {}) {
  const lift = (1 - (o.open ?? 0.5)) * 1.35,
    skin: Coat = { tex: 'silk', tint: o.tint ?? 0xffffff, solid: false, glow: 0.34, uv: s * 1.4, cell: 99 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const side of [-1, 1]) {
      const at = (u: number, v: number): P => [side * u * s * Math.cos(lift), u * s * Math.sin(lift) + 0.02, v * s];
      // Both faces, by hand: a two-sided cloth would be a drawing more in every room.
      for (const q of [[at(0.03, -0.05), at(0.72, 0.5), at(1, 0.36), at(0.62, -0.16)], [at(0.03, -0.2), at(0.62, -0.18), at(0.7, -0.6), at(0.2, -0.62)]]) m.quad(q[0], q[1], q[2], q[3], skin), m.quad(q[3], q[2], q[1], q[0], skin);
    }
    m.lathe(0, 0, 0, [[0, s * 0.05], [s * 0.1, s * 0.09], [s * 0.2, s * 0.02]], 6, { tint: 0xf2ecd8, solid: false, cell: 99 });
  });
}
/** A case stood up on the ground. Once she is awake it has split, there is light in it, and nobody. */
export function cased(m: Mason, r: ShapeKit, x: number, y: number, z: number, h: number, tint?: number) {
  if (!awake(r)) return k.grubCase(m, r, x, y, z, h, { lit: true, tint });
  const q = chance(m, x, y, z, 251);
  k.grubCase(m, null, x, y, z, h * 0.55, {});
  k.grubCase(m, null, x + h * 0.42, y, z + h * 0.16, h * 0.42, { lie: true, yaw: q() * tau });
  r.halo(x, y + h * 0.6, z, 0xf2f2d0, h * 0.8, 0.4, 0.3);
  wings(m, x, y + h * 0.56, z, h * 0.3, { yaw: q() * tau, open: 0.7 });
}
/** Hung in the crowns: cocoons on their threads, some with somebody in. `n` of them between `low` and `high`. */
export function hung(m: Mason, r: ShapeKit, n: number, low: number, high: number, clear: (x: number, z: number) => boolean = () => true) {
  const q = chance(m, n, low, high, 233);
  for (let i = 0, tries = 0; i < n && tries < n * 5; tries++) {
    const x = (q() - 0.5) * (r.w - 6),
      z = (q() - 0.5) * (r.d - 6);
    if (!clear(x, z)) continue;
    i++;
    const s = 0.8 + q() * 1.5,
      y = mix(low, high, q());
    const split = awake(r);
    k.cocoon(m, i % 3 === 0 ? r : null, x, high + 2, z, split ? s * 0.6 : s, { thread: Math.max(0.5, high + 2 - y - s), lit: i % 3 === 0 });
    if (split) wings(m, x, y + s * 0.35, z, s * 0.7, { yaw: q() * tau, open: q() });
  }
}
/** Web from one trunk to the next, and what the air has left on it. */
export const web = (m: Mason, a: P, b: P, h: number) => k.silk(m, a, b, h, { tint: 0xdfeaf4 });
/** Where light comes through from: `live` stands a shaft in it. The point is where it falls. */
export const shine = (r: ShapeKit, x: number, y: number, z: number) => r.mark('shine', x, y, z);

/** People as they were woven, to be cut out of a hanging: a cell is 0.42 m, the last row stands on the floor. */
const guests = [
  ['...11....', '..1111...', '..1111...', '...11....', '.111111..', '11111111.', '1.1111.11', '..1111...', '..1111...', '.111111..', '.111111..', '1111111..', '11111111.'],
  ['...111...', '...111...', '..11111..', '...111...', '..11111..', '.1111111.', '.1.111.1.', '.1.111.1.', '...111...', '..11.11..', '..11.11..', '..11.11..', '..11.11..'],
  ['..1.1.1..', '..11111..', '...111...', '..11111..', '...111...', '.1111111.', '111111111', '1.11111.1', '..11111..', '.1111111.', '.1111111.', '111111111', '111111111'],
  ['.........', '.........', '....11...', '...1111..', '....11...', '...1111..', '..111111.', '..1.11.1.', '...1111..', '...1111..', '..111111.', '..111111.', '..111111.'],
];
/**
 * A hanging woven with a room full of people, and the people eaten out of it: walk through whichever you like. From (x0,z) to (x1,z),
 * `h` high, `who` a guest for each gap, left to right.
 */
export function tapestry(m: Mason, x0: number, x1: number, z: number, h: number, who: number[], o: { tint?: number; y?: number } = {}) {
  const s = 0.42,
    nx = Math.round((x1 - x0) / s),
    ny = Math.round(h / s),
    base = o.tint ?? 0x5c4a74,
    gap = nx / who.length,
    q = chance(m, x0, z, nx, 241),
    crumbs = new Set(Array.from({ length: Math.round(nx * ny * 0.02) }, () => Math.floor(q() * nx * ny))),
    open = (i: number, j: number) => {
      const n = Math.floor(i / gap),
        g = guests[who[n]],
        c1 = Math.floor(i - n * gap - (gap - 9) / 2);
      return g?.[12 - j]?.[c1] === '1' || crumbs.has(j * nx + i);
    },
    // Hem, a floor of squares, a wall with windows in it, a border.
    dye = (i: number, j: number) => {
      if (j >= ny - 2 || j === 0) return red;
      if (j >= ny - 4) return shade(base, 1.25);
      if (j > 14 && j < ny - 6 && (i + 3) % 12 < 5) return (i + 3) % 12 === 2 || j % 5 === 0 ? shade(base, 0.62) : 0xb8c4d8;
      if (j < 4) return (i + j) % 4 < 2 ? shade(base, 0.7) : shade(base, 1.12);
      return base;
    };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; ) {
      if (open(i, j)) {
        i++;
        continue;
      }
      const t = dye(i, j);
      let e = i + 1;
      while (e < nx && !open(e, j) && dye(e, j) === t) e++;
      const wave = (k2: number) => z + Math.sin(k2 * 0.33 + x0) * 0.22,
        y = (o.y ?? 0) + j * s;
      m.quad([x0 + i * s, y, wave(i)], [x0 + e * s, y, wave(e)], [x0 + e * s, y + s, wave(e)], [x0 + i * s, y + s, wave(i)], { tint: t, double: true, solid: 'cloth', cell: 99 });
      i = e;
    }
  m.bar([x0 - 0.5, (o.y ?? 0) + ny * s + 0.1, z], [x1 + 0.5, (o.y ?? 0) + ny * s + 0.1, z], 0.13, { ...k.bears.iron, tex: 'iron' }, 7);
}

const font: Record<string, string[]> = {
  B: ['1111.', '1...1', '1...1', '1111.', '1...1', '1...1', '1111.'],
  E: ['11111', '1....', '1....', '1111.', '1....', '1....', '11111'],
  S: ['.1111', '1....', '1....', '.111.', '....1', '....1', '1111.'],
  T: ['11111', '..1..', '..1..', '..1..', '..1..', '..1..', '..1..'],
  1: ['..1..', '.11..', '..1..', '..1..', '..1..', '..1..', '.111.'],
  2: ['.111.', '1...1', '....1', '...1.', '..1..', '.1...', '11111'],
};
/** Marking thread: words in cross-stitch on a face, each cross `s` metres, starting at the top left (x,y). */
export function marking(m: Mason, r: ShapeKit, f: Face, text: string, x: number, y: number, s: number, tint = red, glow = 0.16) {
  onFace(m, r, f, () => {
    const q = chance(m, x, y, s, 239);
    [...text].forEach((ch, n) =>
      font[ch]?.forEach((row, j) =>
        [...row].forEach((c1, i) => {
          if (c1 !== '1' || q() < 0.05) return;
          const X = x + (n * 6 + i) * s,
            Yy = y - j * s,
            e = s * 0.44,
            // Pulled tight over whatever the cloth does under it.
            deep = Math.max(...[-1, 0, 1].flatMap((u) => [-1, -0.5, 0, 0.5, 1].map((v) => f.out(X + u * e, Yy + v * e))));
          for (const k2 of [1, -1]) {
            // One arm lies over the other, and in by its ends.
            const up2 = k2 > 0 ? 0.1 : 0.16,
              t = s * 0.2;
            const a: P = [X - e, Yy - e * k2, deep + up2],
              b: P = [X + e, Yy + e * k2, deep + up2],
              px = -k2 * t * 0.7,
              py = t * 0.7;
            m.quad([a[0] - px, a[1] - py, a[2]], [b[0] - px, b[1] - py, b[2]], [b[0] + px, b[1] + py, b[2]], [a[0] + px, a[1] + py, a[2]], { ...deco({ tex: 'twist', uv: 0.8, tint: shade(tint, k2 > 0 ? 0.86 : 1.12), double: true }), cell: 99, glow });
          }
        }),
      ),
    );
  });
}
/** Red thread, stitched up a face that looks along `yaw`: a ladder for anybody. */
export function thread(m: Mason, x: number, y0: number, y1: number, z: number, yaw: number, tint = red) {
  k.stitches(m, [x, y0, z], [x, y1, z], yaw, { w: 1.1, every: 0.8, r: 0.09, tint, loose: 0.1 });
}
/** Something to hop on whose top is at (x,y,z): a mushroom on its stem from the ground under it. */
export function cap(m: Mason, r: ShapeKit | null, x: number, y: number, z: number, w: number, foot: number, o: { lit?: number; tint?: number } = {}) {
  const thick = w * 0.16;
  k.mushroom(m, r, x, foot, z, w, { h: Math.max(0.3, (y - foot - thick) / 0.84), flat: true, lean: 0, lit: o.lit ?? 0.8, tint: o.tint });
}
/** A pile of folded cloth whose top is at (x,y,z), standing on `foot`, its fold toward `yaw`. */
export function pile(m: Mason, x: number, y: number, z: number, w: number, d: number, foot: number, o: { yaw?: number; tints?: readonly number[]; tex?: string } = {}) {
  const a = o.yaw ?? 0;
  k.stack(m, x + (Math.sin(a) * d) / 2, foot, z + (Math.cos(a) * d) / 2, w, y - foot, d, { yaw: a, tints: o.tints ?? [0xc6d4ea, 0xb4cac8, 0xc4bad6, 0xdce4f0], tex: o.tex });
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
