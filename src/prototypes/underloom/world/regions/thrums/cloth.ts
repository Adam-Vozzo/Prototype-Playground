/** Big soft surfaces: one colour running into the next from corner to corner, and round walls taken as one piece. For rooms that are not to look like boxes. */
import { Vector3 } from 'three';
import { flat, type Side } from './air';
import { c, k, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';

/** What a place on it looks like: its colour, and how much it shines by itself. */
export type Look = [tint: number, glow: number];

/** Any surface, u from left to right and v from bottom to top as one looks at its front. */
export function skin(m: Mason, nu: number, nv: number, f: (u: number, v: number) => P, look: (u: number, v: number) => Look, coat: Coat = {}, keep?: (u: number, v: number) => boolean) {
  const e = 0.004,
    d = (a: P, b: P) => new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    dir = (u: number, v: number): P =>
      d(f(Math.max(0, u - e), v), f(Math.min(1, u + e), v))
        .cross(d(f(u, Math.max(0, v - e)), f(u, Math.min(1, v + e))))
        .normalize()
        .toArray() as P,
    at = Array.from({ length: nu + 1 }, (_, i) =>
      Array.from({ length: nv + 1 }, (_, j) => {
        const [u, v] = [i / nu, j / nv],
          [tint, glow] = look(u, v);
        return { p: f(u, v), n: dir(u, v), tint, glow };
      }),
    ),
    size = coat.uv ?? 3;
  let long = 0;
  for (let i = 0; i < nu; i++) {
    const wide = Math.max(c.dist(at[i][0].p, at[i + 1][0].p), c.dist(at[i][nv].p, at[i + 1][nv].p));
    let high = 0;
    for (let j = 0; j < nv; j++) {
      const tall = c.dist(at[i][j].p, at[i][j + 1].p),
        four = [at[i][j], at[i + 1][j], at[i + 1][j + 1], at[i][j + 1]],
        [u0, u1, v0, v1] = [long / size, (long + wide) / size, high / size, (high + tall) / size];
      high += tall;
      if (keep && !keep((i + 0.5) / nu, (j + 0.5) / nv)) continue;
      m.quad(...(four.map((q) => q.p) as [P, P, P, P]), { tex: 'roving', solid: false, cell: 99, ...coat }, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], { nor: four.map((q) => q.n), tint: four.map((q) => q.tint), glow: four.map((q) => q.glow) });
    }
    long += wide;
  }
}

/** One wall of the box, hung with something: doors left out, and a hole if there is one. x along it as `onWall` has it; `look` is asked for each corner, and told the middle of the piece it is a corner of; `out` says how far it stands into the room. */
export function hung(m: Mason, r: ShapeKit, side: Side, xs: number[], ys: number[], look: (x: number, y: number, cx: number, cy: number) => Look, o: { out?: (x: number, y: number) => number; hole?: [x0: number, x1: number, y0: number, y1: number]; coat?: Coat } = {}) {
  onWall(r, m, side, (_, doors) => {
    const open = [...doors.map((d): [number, number, number, number] => [d.x - d.w / 2, d.x + d.w / 2, d.y, d.y + d.h]), ...(o.hole ? [o.hole] : [])],
      cut = (list: number[], more: number[]) => {
        const own = more.filter((v) => v > list[0] && v < list[list.length - 1]);
        // A door's own edge stays; whatever was nearly there goes.
        return [...list.filter((v, i) => !i || i === list.length - 1 || !own.some((w) => Math.abs(w - v) < 0.3)), ...own].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 0.01);
      },
      X = cut(xs, open.flatMap((q) => [q[0], q[1]])),
      Y = cut(ys, open.flatMap((q) => [q[2], q[3]])),
      z = (x: number, y: number) => 0.05 + (open.some((q) => x > q[0] - 0.4 && x < q[1] + 0.4 && y < q[3] + 0.4 && y > q[2] - 0.4) ? 0 : (o.out?.(x, y) ?? 0));
    for (let i = 1; i < X.length; i++)
      for (let j = 1; j < Y.length; j++) {
        const [a, b, p, q] = [X[i - 1], X[i], Y[j - 1], Y[j]],
          [x, y] = [(a + b) / 2, (p + q) / 2];
        if (open.some((d) => x > d[0] && x < d[1] && y > d[2] && y < d[3])) continue;
        const four: [number, number][] = [[a, p], [b, p], [b, q], [a, q]],
          looks = four.map(([u, v]) => look(u, v, x, y));
        m.quad(...(four.map(([x, y]): P => [x, y, z(x, y)]) as [P, P, P, P]), { tex: 'roving', solid: false, cell: 99, ...o.coat }, four.map(([x, y]): [number, number] => [x / 3, y / 3]), { tint: looks.map((l) => l[0]), glow: looks.map((l) => l[1]) });
      }
  });
}
export const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/**
 * A cloth that hangs with its face to +z, from `x0` to `x1` and up to `top`; `ran`: a stitch has run in it at x, `w` wide, from y up (`run` in
 * world/kits/thrums.ts), and what lies between the two edges is left out. `out` is its folds. Solid, a hand's breadth behind its face.
 */
export function runCloth(m: Mason, r: ShapeKit, x: number, y: number, z: number, o: { x0: number; x1: number; top: number; w: number; ran: boolean; tint: (y: number) => number; coat?: Coat; glow?: number; deep?: number; out?: (x: number) => number; foot?: (x: number) => number }) {
  const h = o.top - y,
    foot = o.foot ?? (() => y),
    out = o.out ?? (() => 0),
    nv = Math.max(4, Math.round(h / 1.2)),
    panel = (a: (v: number) => number, b: (v: number) => number, wide: number) =>
      skin(m, Math.max(2, Math.round(wide / 0.3)), nv, (u, t) => {
        const X = c.mix(a(t * h), b(t * h), u);
        return [X, c.mix(foot(X), o.top, t), z + out(X)];
      }, (u, t) => {
        const X = c.mix(a(t * h), b(t * h), u);
        return [c.shade(o.tint(y + t * h), 0.9 + out(X) * 1.2), o.glow ?? 0.24];
      }, { ...o.coat });
  if (o.ran) {
    panel(() => o.x0, (v) => x - k.runEdge(o.w, h, v, -1) - 0.1, x - o.w / 2 - o.x0);
    panel((v) => x + k.runEdge(o.w, h, v, 1) + 0.1, () => o.x1, o.x1 - x - o.w / 2);
    k.run(m, r, x, y, z + 0.06, o.w, h, { tint: (v) => o.tint(y + v), deep: o.deep, cloth: o.coat });
  } else panel(() => o.x0, () => o.x1, o.x1 - o.x0);
  m.clip((o.x0 + o.x1) / 2, y, z - 0.1, o.x1 - o.x0, h - 0.05, 0.1, 'cloth');
}
/** Colours by height, or by anything else that runs. */
export const ramp = (list: [at: number, tint: number][], blend: (a: number, b: number, t: number) => number) => (v: number) => {
  const found = list.findIndex(([h]) => h >= v),
    i = found < 0 ? list.length - 1 : Math.max(1, found),
    [[a, p], [b, q]] = [list[i - 1], list[i]];
  return blend(p, q, Math.min(1, Math.max(0, (v - a) / (b - a))));
};

export interface Drum {
  /** Half as wide along x and z where `belly` says 1. */
  rx: number;
  rz: number;
  belly: (y: number) => number;
  ys: number[];
  n: number;
  look: (a: number, y: number) => Look;
  coat?: Coat;
  /** The inside of the ways through it. */
  jamb: Coat;
  /** The roll round each of them, if it isn't of the same. */
  frame?: Coat;
  /** How much wider they are in here than at the door, to each side. */
  splay?: number;
}
/** A round room in a square box: a wall that goes all the way about, with a way through it to every door. Angles from east by way of north. Gives back where things on it are. */
export function drum(m: Mason, r: ShapeKit, o: Drum) {
  const at = (a: number, y: number, off = 0): P => [Math.cos(a) * (o.rx * o.belly(y) - off), y, -Math.sin(a) * (o.rz * o.belly(y) - off)],
    tau = Math.PI * 2,
    norm = (a: number) => ((a % tau) + tau) % tau,
    ways = Object.values(r.doors)
      .filter((d) => d.face !== 'up' && d.face !== 'down')
      .map((d) => {
        const q = o.belly(d.at[1]),
          w = d.wide / 2 + 0.12 + (o.splay ?? 0),
          angle = (v: number) => (d.face === 'e' ? Math.asin(-v / (o.rz * q)) : d.face === 'w' ? Math.PI - Math.asin(-v / (o.rz * q)) : d.face === 'n' ? Math.acos(v / (o.rx * q)) : -Math.acos(v / (o.rx * q))),
          mid = d.face === 'e' || d.face === 'w' ? d.at[2] : d.at[0],
          [p, s] = [norm(angle(mid - w)), norm(angle(mid + w))],
          [lo, hi] = Math.abs(p - s) > Math.PI ? [Math.max(p, s) - tau, Math.min(p, s)] : [Math.min(p, s), Math.max(p, s)];
        return { d, lo, hi, y0: d.at[1], y1: d.at[1] + d.high + 0.1 };
      }),
    inside = (a: number, w: { lo: number; hi: number }, e = 0) => [-tau, 0, tau].some((k) => a + k > w.lo - e && a + k < w.hi + e),
    A = [...steps(0, tau, o.n).slice(0, -1).filter((a) => !ways.some((w) => inside(a, w, 0.05) && !inside(a, w, -0.05))), ...ways.flatMap((w) => [norm(w.lo), norm(w.hi)])].sort((a, b) => a - b),
    cuts = ways.flatMap((w) => [w.y0, w.y1]).filter((y) => y > o.ys[0] + 0.02),
    Y = [...o.ys.filter((y, i) => !i || i === o.ys.length - 1 || !cuts.some((q) => Math.abs(q - y) < 0.4)), ...cuts].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 0.01),
    W = (o.rx + o.rz) / 2;
  A.push(A[0] + tau);
  for (let i = 1; i < A.length; i++)
    for (let j = 1; j < Y.length; j++) {
      const [a, b, p, q] = [A[i - 1], A[i], Y[j - 1], Y[j]];
      if (ways.some((w) => inside((a + b) / 2, w) && (p + q) / 2 > w.y0 && (p + q) / 2 < w.y1)) continue;
      const four: [number, number][] = [[b, p], [a, p], [a, q], [b, q]],
        looks = four.map(([a, y]) => o.look(a, y));
      m.quad(...(four.map(([a, y]) => at(a, y)) as [P, P, P, P]), { tex: 'roving', solid: 'stone', cell: 99, ...o.coat }, four.map(([a, y]): [number, number] => [(-a * W) / 3, y / 3]), {
        nor: four.map(([a, y]): P => new Vector3(-Math.cos(a), (o.belly(y + 0.05) - o.belly(y - 0.05)) * 10 * W, Math.sin(a)).normalize().toArray() as P),
        tint: looks.map((l) => l[0]),
        glow: looks.map((l) => l[1]),
      });
    }
  const coat: Coat = { ...o.jamb, double: true, cell: 99 };
  for (const { d, lo, hi, y0, y1 } of ways) {
    const wall = (a: number, y: number): P => {
      const q = at(a, y0),
        k = (d.wide / 2 + 0.12) / (d.wide / 2 + 0.12 + (o.splay ?? 0)),
        s: P = [d.at[0] + (q[0] - d.at[0]) * k, y0, d.at[2] + (q[2] - d.at[2]) * k];
      return d.face === 'e' ? [r.w / 2 - 0.55, y, s[2]] : d.face === 'w' ? [0.55 - r.w / 2, y, s[2]] : d.face === 'n' ? [s[0], y, 0.55 - r.d / 2] : [s[0], y, r.d / 2 - 0.55];
    };
    for (const a of [lo, hi]) m.quad(at(a, y0), wall(a, y0), wall(a, y1), at(a, y1), coat);
    m.quad(at(lo, y1), at(hi, y1), wall(hi, y1), wall(lo, y1), coat);
    // Its frame, on the round: a soft roll of the same.
    c.tube(m, [at(lo, y0, 0.02), at(lo, y1, 0.02), at((lo * 2 + hi) / 3, y1, 0.02), at((lo + hi * 2) / 3, y1, 0.02), at(hi, y1, 0.02), at(hi, y0, 0.02)], 0.17, { ...(o.frame ?? o.jamb), solid: false, cell: 99 }, { n: 6 });
  }
  return at;
}
/** What stands behind it all, to touch and hardly to be seen. */
export const hidden = (tint: number): Coat => ({ ...flat(tint, 0.4), solid: 'stone' });
