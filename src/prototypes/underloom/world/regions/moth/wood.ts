/**
 * What every room of Mothwood is made with. Each is one piece of a giant's clothes, in a file of its own; coats.ts has the cloth.
 *
 *   land      the ground: one sheet over everything, from a height function, so that a path, a lamp and a trunk can all ask how high it is
 *   track     a trodden way, pressed into the ground, and `draped` a ground that all of them lie on
 *   hem       the red double stripe along the edge of the best sheet. It is a road: wherever it goes, there is a way through
 *   fell      a long fold that juts out over nothing: a ledge to walk
 *   thread    a red thread to climb, stitched up a face. Anybody can
 *   chimney   two faces near enough to go up between, for whoever has the ladder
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
  /** Samples across a painted cell. Keep the two original planes under them. */
  detail?: (x: number, z: number) => number;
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
      const paint = (corners: P[]) => {
        const look = o.soft && corners.map((p) => {
          const [gx, gz] = [(y(p[0] + 0.3, p[2]) - y(p[0] - 0.3, p[2])) / 0.6, (y(p[0], p[2] + 0.3) - y(p[0], p[2] - 0.3)) / 0.6],
            l = Math.hypot(gx, 1, gz);
          return { nor: [-gx / l, 1 / l, -gz / l] as P, ...o.soft!(p[0], p[2], p[1], Math.hypot(gx, gz)) };
        });
        m.quad(corners[0], corners[1], corners[2], corners[3], { cell: 99, ...coat, tint: o.dry ? coat.tint : stain(coat.tint ?? 0xffffff, wet) }, corners.map(uv), look && { nor: look.map((e) => e.nor), tint: look.map((e) => e.tint), glow: look.map((e) => e.glow ?? 0) });
      };
      const n = o.detail?.(mx, mz) ?? 1;
      if (n === 1) paint(q);
      else {
        const at = (u: number, v: number): P => {
          const mid = q[u > v ? 1 : 3];
          return q[0].map((a, k) => a + ((mid[k] - a) * Math.max(u, v) + (q[2][k] - mid[k]) * Math.min(u, v)) / n) as P;
        };
        for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) paint([at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)]);
      }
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
/** How far the face stands into the room at `x` along it (left to right seen from inside) and height `y`. */
export type Face = { side: Side; out(x: number, y: number): number };
/** Work on a face as if it were a sheet of paper: x to the right, y up, `on` gives a point of it `up` metres clear of the cloth. */
export function onFace(m: Mason, r: ShapeKit, f: Face, build: (on: (x: number, y: number, up?: number) => P) => void) {
  const across = f.side === 'n' || f.side === 's',
    away = (across ? r.d : r.w) / 2 - 0.6,
    yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[f.side];
  m.at(-Math.sin(yaw) * away, 0, -Math.cos(yaw) * away, yaw, () => build((x, y, up = 0.06) => [x, y, f.out(x, y) + up]));
}
/** Where the floor may be flat although a way comes down over it: everywhere but under the way, and there too once it is down. */
export const keep = (t: Track, x: number, z: number, to = 0) => {
  const q = t.at(x, z);
  return Math.max(smooth(t.wide / 2, t.wide / 2 + 2, q.off), smooth(1.3, 0.3, Math.abs(q.y - to)));
};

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
    // Close the two shoulders of the roll as well as the flat part of the end.
    const q: P[] = [e(i, -0.8, t), e(i, 0.8, t), e(i, 1.1, t * 0.6), e(i, 1, 0), e(i, -1, 0), e(i, -1.1, t * 0.6)];
    m.poly(s > 0 ? q : q.reverse(), { ...under, tint: shade(under.tint!, 0.9) });
  }
}
/** The red stripe on a ledge, where the ground is the ledge's own line and not a height function. */
export function stripe(m: Mason, pts: P[], side = 0, w = 0.42) {
  const t = track(pts, 1, false);
  hem(m, null, (x, z) => t.at(x, z).y, pts, { side, w });
}
/* ---------- small things, and light ---------- */
/** Camphor: white, as big as a boulder to somebody a hand high, and it smells of being kept. */
export function mothball(m: Mason, x: number, y: number, z: number, w: number) {
  const R = w / 2;
  m.lathe(x, y - R * 0.16, z, [[0, R * 0.5], [R * 0.3, R * 0.88], [R, R], [R * 1.6, R * 0.8], [R * 1.92, R * 0.36], [R * 2, 0.02]], w > 1 ? 11 : 8, { tint: 0xeef2f6, solid: w > 0.7 ? 'stone' : false, glow: 0.05, cell: 99 }, false);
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
/** Hung in the crowns: cocoons on their threads, some with somebody in. `n` of them between `low` and `high`, from the cloth overhead, which is at `roof(x, z)`. */
export function hung(m: Mason, r: ShapeKit, n: number, low: number, high: number, roof: (x: number, z: number) => number, clear: (x: number, z: number) => boolean = () => true) {
  const q = chance(m, n, low, high, 233);
  for (let i = 0, tries = 0; i < n && tries < n * 5; tries++) {
    const x = (q() - 0.5) * (r.w - 6),
      z = (q() - 0.5) * (r.d - 6);
    if (!clear(x, z)) continue;
    i++;
    const s = 0.8 + q() * 1.5,
      y = mix(low, high, q());
    const split = awake(r),
      top = roof(x, z) + 0.15;
    k.cocoon(m, i % 3 === 0 ? r : null, x, top, z, split ? s * 0.6 : s, { thread: Math.max(0.5, top - y - s), lit: i % 3 === 0 });
    if (split) wings(m, x, y + s * 0.35, z, s * 0.7, { yaw: q() * tau, open: q() });
  }
}
/** Where light comes through from: `live` stands a shaft in it. The point is where it falls. */
export const shine = (r: ShapeKit, x: number, y: number, z: number) => r.mark('shine', x, y, z);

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
  // The cloth hangs in folds and is a metre and more behind some of them: so it is one thread, from the end of each to the beginning of the next, and hangs by itself.
  const n = Math.max(1, Math.round(Math.abs(y1 - y0) / 0.8)),
    end = (i: number, side: number): P => [x + side * 0.53 * Math.cos(yaw), y0 + ((y1 - y0) * i) / n, z - side * 0.53 * Math.sin(yaw)];
  for (let i = 0; i < n; i++) m.bar(end(i, 1), end(i + 1, -1), 0.045, deco({ tex: 'twist', uv: 0.4, tint: shade(tint, 0.8) }), 4);
}
/** Something to hop on whose top is at (x,y,z): a mushroom on its stem from the ground under it. */
export function cap(m: Mason, r: ShapeKit | null, x: number, y: number, z: number, w: number, foot: number, o: { lit?: number; tint?: number } = {}) {
  const thick = w * 0.16;
  k.mushroom(m, r, x, foot, z, w, { h: Math.max(0.3, (y - foot - thick) / 0.84), flat: true, lean: 0, lit: o.lit ?? 0.8, tint: o.tint });
}
/** Post lamp standing on the ground: warm for people, cold for whatever is not. */
export const post = (m: Mason, r: ShapeKit, x: number, y: number, z: number, o: { cold?: boolean; h?: number; reach?: number; power?: number; yaw?: number } = {}) => k.lanternPost(m, r, x, y, z, { kind: 'post', reach: o.cold ? 11 : 15, power: o.cold ? 1.5 : 2.1, ...o });
/** A lamp with nothing to see: what the leaves let through. */
export const glimmer = (m: Mason, x: number, y: number, z: number, reach = 16, power = 0.8, tint = 0x9fc4ee) => m.lamp(x, y, z, tint, reach, power);
/** Two faces near enough to go up between, with what is left of their lacing: at `a` and `b` (feet), which look at each other. `whole`: where it is learnt. */
export function chimney(m: Mason, a: P, b: P, h: number, whole = false) {
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  laced(m, a[0], a[1] + 0.3, a[2], h - 0.5, { yaw, w: 0.8, whole });
  laced(m, b[0], b[1] + 0.3, b[2], h - 0.5, { yaw: yaw + Math.PI, w: 0.8, whole });
}
/** Every room here is out of doors: the sky comes in wherever the leaves let it, and what lies beyond is there to be seen. */
export function outdoors(r: ShapeKit) {
  r.outlook();
  r.daylight();
}
