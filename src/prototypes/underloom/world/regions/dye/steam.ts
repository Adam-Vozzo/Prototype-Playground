/**
 * Steam, which is what the far side of every room of the works is made of: a wall that glows a little, painted from pale to dark by the room's own
 * `tone`, with what stands in it as flat shapes, the further the paler. The region gives its colour to one thing a room; steam, stone and wet timber
 * have none of their own, only what that one thing throws at them.
 */
import { along, onWall, type Coat, type Kit, type Mason, type P, type Side } from './cellar';

export const flat = (tint: number, glow = 1): Coat => ({ tex: 'plain', tint, glow, solid: false, cell: 99 });
/** Between two colours, t 0..1. */
export const blend = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return [16, 8, 0].reduce((n, s) => n | (Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s), 0);
};
/** What the steam looks like at a point of the room. */
export type Tone = (x: number, y: number, z: number) => number;

export interface SteamOptions {
  /** Along the wall, left to right as seen from inside, and up. */
  x0?: number;
  x1?: number;
  y0: number;
  y1: number;
  /** Size of a patch. */
  w?: number;
  h?: number;
  /** 0 lit like anything else .. 1 light itself; with `smooth` it may change from place to place, as the colour does. */
  glow?: number | Tone;
  /** Not bare air but this, with the steam's colour on it. */
  on?: Coat;
  /** One patch runs into the next, instead of each having a colour of its own. */
  smooth?: boolean;
}
/** The doorways in a wall, in its own measure. Whatever is painted there has to leave them open, or a door opens on paint. */
const ways = (r: Kit, side: Side) =>
  Object.values(r.doors).filter((q) => q.face === side).map((q) => {
    const u = onWall(side, q.at[0], q.at[2]);
    return [u - q.wide / 2, u + q.wide / 2, q.at[1], q.at[1] + q.high];
  });
/** One wall's worth of it, with the doorways left open. */
export function steam(m: Mason, r: Kit, side: Side, tone: Tone, o: SteamOptions) {
  const ns = side === 'n' || side === 's',
    deep = (ns ? r.d : r.w) / 2 - 0.6,
    holes = ways(r, side),
    cuts = (a: number, b: number, each: number, more: number[]) => {
      const n = Math.max(1, Math.round((b - a) / each)),
        out = more.filter((v) => v > a && v < b);
      for (let i = 0; i <= n; i++) {
        const v = a + ((b - a) * i) / n;
        if (i === 0 || i === n || out.every((q) => Math.abs(q - v) > each * 0.3)) out.push(v);
      }
      return out.sort((p, q) => p - q);
    };
  along(m, r, side, (half) => {
    const xs = cuts(o.x0 ?? -half, o.x1 ?? half, o.w ?? 2.6, holes.flatMap((q) => [q[0], q[1]])),
      ys = cuts(o.y0, o.y1, o.h ?? 0.7, holes.flatMap((q) => [q[2], q[3]]));
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < ys.length; j++) {
        const u = (xs[i - 1] + xs[i]) / 2,
          y = (ys[j - 1] + ys[j]) / 2;
        if (holes.some((q) => u > q[0] && u < q[1] && y > q[2] && y < q[3])) continue;
        const of = (f: Tone) => (u: number, y: number) => {
            const [x, z] = side === 'n' ? [u, -deep] : side === 's' ? [-u, deep] : side === 'e' ? [deep, u] : [-deep, -u];
            return f(x, y, z);
          },
          hue = of(tone),
          lit = o.glow ?? 1,
          corners = (f: (u: number, y: number) => number) => [f(xs[i - 1], ys[j - 1]), f(xs[i], ys[j - 1]), f(xs[i], ys[j]), f(xs[i - 1], ys[j])];
        m.quad([xs[i - 1], ys[j - 1], 0.02], [xs[i], ys[j - 1], 0.02], [xs[i], ys[j], 0.02], [xs[i - 1], ys[j], 0.02], { ...flat(0), ...o.on, tint: hue(u, y), glow: typeof lit === 'number' ? lit : of(lit)(u, y) }, undefined, o.smooth ? { tint: corners(hue), ...(typeof lit === 'number' ? {} : { glow: corners(of(lit)) }) } : undefined);
      }
  });
}
type Q = [x: number, y: number];
/** Shapes on that wall, in its own measure; what is painted later lies in front. `smooth`: a tint that changes does so without steps. */
export function shapes(m: Mason, r: Kit, side: Side, glow = 1, from = 0.03, smooth = false) {
  let z = from;
  const holes = ways(r, side);
  /** The same piece without the doorways in it. Every piece has upright sides: left from `a` to `d`, right from `b` to `c`. */
  const open = (a: Q, b: Q, c: Q, d: Q, lay: (a: Q, b: Q, c: Q, d: Q) => void, i = 0) => {
    const q = holes[i];
    if (!q) return lay(a, b, c, d);
    const at = (x: number, low: boolean): Q => {
        const t = (x - a[0]) / (b[0] - a[0]);
        return low ? [x, a[1] + (b[1] - a[1]) * t] : [x, d[1] + (c[1] - d[1]) * t];
      },
      next = (x0: number, x1: number, y0 = -99, y1 = 99) => {
        if (x1 - x0 < 1e-3) return;
        const [p, u, v, w] = [at(x0, true), at(x1, true), at(x1, false), at(x0, false)],
          in_ = ([x, y]: Q): Q => [x, Math.min(y1, Math.max(y0, y))],
          k = [in_(p), in_(u), in_(v), in_(w)] as const;
        if (k[3][1] - k[0][1] > 1e-3 || k[2][1] - k[1][1] > 1e-3) open(...k, lay, i + 1);
      };
    if (b[0] <= q[0] || a[0] >= q[1] || Math.max(c[1], d[1]) <= q[2] || Math.min(a[1], b[1]) >= q[3]) return open(a, b, c, d, lay, i + 1);
    const [l, h] = [Math.max(a[0], q[0]), Math.min(b[0], q[1])];
    next(a[0], l);
    next(l, h, -99, q[2]);
    next(l, h, q[3], 99);
    next(h, b[0]);
  };
  const put = (tint: number | ((x: number, y: number) => number), build: (quad: (a: Q, b: Q, c: Q, d: Q) => void) => void) =>
    along(m, r, side, (half) => {
      z += 0.005;
      const p = ([x, y]: Q): P => [Math.max(-half, Math.min(half, x)), Math.max(0.02, Math.min(r.h - 0.62, y)), z];
      build((a, b, c, d) => open(a, b, c, d, (a, b, c, d) => m.quad(p(a), p(b), p(c), p(d), { ...flat(typeof tint === 'number' ? tint : tint((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), glow), double: true }, undefined, smooth && typeof tint !== 'number' ? { tint: [a, b, c, d].map((q) => tint(...q)) } : undefined)));
    });
  return {
    /** At each x from where to where it reaches; `rows` high if its tint changes on the way up. */
    band: (at: [x: number, lo: number, hi: number][], tint: number | ((x: number, y: number) => number), rows = 99) =>
      put(tint, (quad) => {
        for (let i = 1; i < at.length; i++) {
          const [[a, p, q], [b, s, t]] = [at[i - 1], at[i]],
            n = Math.max(1, Math.round(Math.max(q - p, t - s) / rows));
          if (Math.abs(b - a) < 1e-4) continue;
          for (let k = 0; k < n; k++) {
            const [u, v] = [k / n, (k + 1) / n];
            quad([a, p + (q - p) * u], [b, s + (t - s) * u], [b, s + (t - s) * v], [a, p + (q - p) * v]);
          }
        }
      }),
    round: (x: number, y: number, w: number, h: number, tint: number, n = 20) =>
      put(tint, (quad) => {
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI];
          quad([x - Math.cos(a) * w, y - Math.sin(a) * h], [x - Math.cos(b) * w, y - Math.sin(b) * h], [x - Math.cos(b) * w, y + Math.sin(b) * h], [x - Math.cos(a) * w, y + Math.sin(a) * h]);
        }
      }),
  };
}
/**
 * The same shape as `band`, but standing `deep` out of the wall, with an underside, sides and a top: for what is near enough to walk up to. It wants
 * something under its feet, and has no doorways in it.
 */
export function relief(m: Mason, r: Kit, side: Side, at: [x: number, lo: number, hi: number][], deep: number, tint: (x: number, y: number) => number, o: { dark?: number; rows?: number } = {}) {
  along(m, r, side, (half) => {
    const X = (x: number) => Math.max(-half, Math.min(half, x)),
      put = (a: P, b: P, c: P, d: P, k: number, u: number, y: number) => m.quad(a, b, c, d, { ...flat(blend(tint(u, y), o.dark ?? 0x4a5058, k), 1), double: true });
    for (let i = 1; i < at.length; i++) {
      const [[x0, p, q], [x1, s, t]] = [at[i - 1], at[i]],
        [a, b] = [X(x0), X(x1)],
        n = Math.max(1, Math.round((Math.max(q, t) - Math.min(p, s)) / (o.rows ?? 4)));
      // Its underside, or the side of a pier; not the foot, which stands on something.
      if (at.length === 2 || p !== s || p !== at[0][1]) put([a, p, 0.02], [b, s, 0.02], [b, s, deep], [a, p, deep], a === b ? 0.42 : 0.3, a, (p + s) / 2);
      if (b - a < 1e-4) continue;
      for (let k = 0; k < n; k++) {
        const [u, v] = [k / n, (k + 1) / n];
        put([a, p + (q - p) * u, deep], [b, s + (t - s) * u, deep], [b, s + (t - s) * v, deep], [a, p + (q - p) * v, deep], 0, (a + b) / 2, (p + s) / 2 + ((q + t - p - s) / 2) * ((u + v) / 2));
      }
      put([a, q, deep], [b, t, deep], [b, t, 0.02], [a, q, 0.02], 0.12, a, q);
    }
  });
}
/** An arcade on the wall: piers `thick` wide, their middles at `at`, round arches between them, brick over them up to `top`. */
export const arcade = (at: number[], thick: number, foot: number, spring: number, top: number): [number, number, number][] => {
  const out: [number, number, number][] = [];
  at.forEach((x, i) => {
    out.push([x - thick / 2, foot, top], [x + thick / 2, foot, top]);
    const next = at[i + 1];
    if (next === undefined) return;
    const [a, b] = [x + thick / 2, next - thick / 2],
      R = (b - a) / 2;
    for (let k = 0; k <= 12; k++) {
      const t = (k / 12) * Math.PI;
      out.push([a + R - Math.cos(t) * R, spring + Math.sin(t) * R, top]);
    }
  });
  return out;
};
