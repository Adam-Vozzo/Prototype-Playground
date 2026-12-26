/**
 * Combings: the inside of a comb that broke in two. One half stands across the room, five of its teeth gone; the other has fallen over the
 * south of it and lies on the first, so that its teeth are the ceiling and its back is the way out. What it combed lies in rolls against the
 * day, and there is no wall to be seen anywhere. One loud thing: the ribbon that was tied to it, whose ends hang down beside the rope.
 */
import { Matrix4, Vector3 } from 'three';
import { ball, blend } from './dress';
import { c, k, onWall, shelf, type Coat, type Mason, type P, type ShapeKit } from './bits';

const TAU = Math.PI * 2;
/** One family: undyed wool, oat to rose. */
const WOOL = [0xfff4e4, 0xfbe8d4, 0xf8e0d8, 0xf4e2cc, 0xffffff, 0xf0d8d6];
const wool = (tint: number, more: Coat = {}): Coat => ({ tex: 'roving', tint, solid: 'cloth', cell: 99, ...more });
const horn: Coat = { tex: 'roving', tint: 0xd8a06a, solid: 'wood', cell: 99, glow: 0.06 };

type Ring = [y: number, w: number, d: number, x?: number, z?: number];
/** A stack of outlines pulled up along y: `w` and `d` across, `p` 2 for an oval up to about 8 for nearly a box. Its paint goes round it. */
export function loft(m: Mason, rings: Ring[], coat: Coat, o: { p?: number; n?: number; cap?: Coat | false; foot?: boolean; along?: boolean; wob?: number; wave?: number } = {}) {
  const [p, n] = [o.p ?? 4, o.n ?? 16],
    size = coat.uv ?? 3,
    around = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / p),
    at = (r: Ring, i: number): P => {
      const a = ((i % n) / n) * TAU + Math.PI / n,
        q = 1 + (o.wob ?? 0) * Math.sin(a * 3 + r[0] * 1.7);
      return [(r[3] ?? 0) + (around(Math.sin(a)) * r[1] * q) / 2, r[0] + (r !== rings[rings.length - 1] ? (o.wave ?? 0) * Math.sin(a * 2 + rings[0][0] * 2.3) : 0), (r[4] ?? 0) + (around(Math.cos(a)) * r[2] * q) / 2];
    },
    most = rings.reduce((a, b) => (b[1] + b[2] > a[1] + a[2] ? b : a)),
    round = [0];
  for (let i = 0; i < n; i++) round.push(round[i] + c.dist(at(most, i), at(most, i + 1)) / size);
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const [a, b] = [rings[j - 1], rings[j]],
        uv = (u: number, y: number): [number, number] => (o.along ? [y / size, u] : [u, y / size]);
      m.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), coat, [uv(round[i], a[0]), uv(round[i + 1], a[0]), uv(round[i + 1], b[0]), uv(round[i], b[0])]);
    }
  const lid = o.cap === false ? null : (o.cap ?? coat),
    top = rings[rings.length - 1];
  if (lid) {
    // Two rings and a middle, so that light can lie on it.
    const inner: Ring = [top[0], top[1] * 0.55, top[2] * 0.55, top[3], top[4]],
      flat = (q: P): [number, number] => [q[0] / size, -q[2] / size],
      mid: P = [top[3] ?? 0, top[0], top[4] ?? 0];
    for (let i = 0; i < n; i++) {
      const [a, b, e, g] = [at(top, i), at(top, i + 1), at(inner, i + 1), at(inner, i)];
      m.quad(a, b, e, g, lid, [flat(a), flat(b), flat(e), flat(g)]);
      m.quad(g, e, mid, mid, lid, [flat(g), flat(e), flat(mid), flat(mid)]);
    }
  }
  if (o.foot) m.poly(Array.from({ length: n }, (_, i) => at(rings[0], n - i)), coat);
}
/** Work along a line instead: y runs from a to b, z is up as far as it can be. */
function along(m: Mason, a: P, b: P, build: (long: number) => void) {
  const y = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    long = y.length();
  y.normalize();
  const up = Math.abs(y.y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0),
    x = y.clone().cross(up).normalize(),
    z = x.clone().cross(y);
  m.with(new Matrix4().makeBasis(x, y, z).setPosition(...a), () => build(long));
}
/** A tooth: `w` by `h` where it grows, thinner to its end, which is round. `kept` less than 1 when it has been broken off. */
function tooth(m: Mason, a: P, b: P, w: number, h: number, coat: Coat, kept = 1) {
  along(m, a, b, (long) => {
    const n = Math.max(2, Math.round((long * kept) / 2.2)),
      rings = Array.from({ length: n + 1 }, (_, i): Ring => {
        const t = (i / n) * kept;
        return [t * long, w * (1 - t * 0.5), h * (1 - t * 0.62)];
      });
    if (kept === 1) rings.push([long + 0.25, w * 0.36, h * 0.24], [long + 0.4, w * 0.12, h * 0.08]);
    loft(m, rings, coat, { p: 5, n: 12 });
  });
}
/** A roll of combed wool: fat, slumped where it lies, wound up from one edge, so that its ends are a spiral. */
function roll(m: Mason, a: P, b: P, R: number, tint: number, o: { ends?: string; solid?: false; sag?: number } = {}) {
  const rnd = c.chance(m, ...a, 5),
    // Against the day, not through it. Its ends come in first: pushed back point by point they would fold over each other, and smear.
    keep = R * 1.12,
    inside = (p: P): P => [Math.max(keep - 13.38, Math.min(13.38 - keep, p[0])), p[1], Math.max(keep - 19.38, Math.min(19.38 - keep, p[2]))];
  [a, b] = [inside(a), inside(b)];
  const long = c.dist(a, b),
    n = Math.max(3, Math.round(long / 1.7)),
    [wob, phase] = [0.12 + rnd() * 0.12, rnd() * 9],
    pts: P[] = [],
    rad: number[] = [],
    put = (t: number, r: number) => {
      const p = c.mixP(a, b, t),
        s = Math.sin(t * 5 + phase) * R * wob * 0.6;
      p[1] -= (o.sag ?? 0.12) * R * 4 * t * (1 - t);
      Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? (p[2] += s) : (p[0] += s);
      pts.push(inside(p)), rad.push(r);
    },
    e = (R * 0.22) / long;
  put(0, R * 0.8);
  put(e, R * 0.96);
  for (let i = 1; i < n; i++) put(e + (1 - 2 * e) * (i / n), R * (1 + Math.sin(i * 1.9 + phase) * 0.05));
  put(1 - e, R * 0.96);
  put(1, R * 0.8);
  c.tube(m, pts, (t) => rad[Math.round(t * (pts.length - 1))], wool(tint, { solid: o.solid ?? 'cloth' }), { n: 14 });
  for (const s of o.ends ?? 'ab') {
    const [end, next] = s === 'a' ? [pts[0], pts[1]] : [pts[pts.length - 1], pts[pts.length - 2]];
    along(m, end, [end[0] * 2 - next[0], end[1] * 2 - next[1], end[2] * 2 - next[2]], () =>
      c.tube(m, Array.from({ length: 34 }, (_, i): P => {
        const t = i / 33,
          q = R * 0.78 * (1 - t * 0.9);
        return [Math.sin(t * TAU * 2.6 + phase) * q, 0.02 + t * R * 0.1, Math.cos(t * TAU * 2.6 + phase) * q];
      }), R * 0.085, { ...wool(c.shade(tint, 0.86)), solid: false }, { n: 5 }),
    );
  }
}
/** What was combed out and folded away: thick soft layers one on the other, flat on top. x, z the middle. */
function batts(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, layers: number, tint: number) {
  const rnd = c.chance(m, x, y, z, 3),
    H = h / layers;
  for (let i = 0; i < layers; i++) {
    const top = i === layers - 1,
      [ww, dd, X, Z] = [w + (top ? 0 : (rnd() - 0.35) * 0.7), d + (top ? 0 : (rnd() - 0.35) * 0.7), x + (top ? 0 : (rnd() - 0.5) * 0.3), z + (top ? 0 : (rnd() - 0.5) * 0.3)],
      lo = y + i * H,
      coat = wool(blend(tint, c.pick(rnd, WOOL), 0.5));
    loft(m, [[lo, ww - 0.7, dd - 0.7, X, Z], [lo + H * 0.16, ww - 0.16, dd - 0.16, X, Z], [lo + H * 0.5, ww + 0.1, dd + 0.1, X, Z], [lo + H * 0.84, ww - 0.1, dd - 0.1, X, Z], [lo + H, ww - 0.7, dd - 0.7, X, Z]], coat, { p: 5, n: 32, wob: 0.022, wave: H * 0.09, along: true });
  }
}
/** Ribbon along a line, `w` wide, with a pale edge down both sides. `side` is which way its width lies. */
function ribbon(m: Mason, pts: P[], w: number, side: P, tint: number, edge: number) {
  const at = (p: P, s: number): P => [p[0] + side[0] * s * w, p[1] + side[1] * s * w, p[2] + side[2] * s * w];
  let v = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      e = v + c.dist(a, b) / 3;
    for (const [s0, s1, t] of [[-0.5, -0.4, tint], [-0.4, -0.27, edge], [-0.27, 0.27, tint], [0.27, 0.4, edge], [0.4, 0.5, tint]] as const)
      m.quad(at(a, s0), at(a, s1), at(b, s1), at(b, s0), { tex: 'rag', tint: t, solid: false, double: true, cell: 99, glow: 0.42 }, [[(s0 * w) / 3, v], [(s1 * w) / 3, v], [(s1 * w) / 3, e], [(s0 * w) / 3, e]]);
    v = e;
  }
}

/** The short end of the ribbon, from where it is tied (`TIED`, in the room) down. */
export const TIED: P = [10.4, 14.95, -1.3];
export function tail(m: Mason) {
  ribbon(m, Array.from({ length: 9 }, (_, i): P => [Math.sin(i * 0.9) * 0.2, -i * 0.42, i * 0.13]), 1.05, [0.25, 0, 0.95], 0x2f74c0, 0xfff1d4);
}

/** The room itself. 28 x 24 x 40. */
export function combed(m: Mason, r: ShapeKit) {
  const out = r.doors['th-2'].at,
    rnd = c.chance(m, 1, 2, 3, 4);
  // Day in the wool dust, wherever one looks past things: not a wall, and nobody gets through it.
  // It is gold where the sun stands, in the south, and goes to rose behind the comb.
  const haze = (x: number, y: number, z: number): Coat => {
    const sun = Math.exp(-((Math.hypot(x + 5, (y - 9) * 1.3, (z - 19) * 0.8) / 15) ** 2)),
      low = Math.min(1, Math.max(0, y / 14)) ** 0.7,
      cool = Math.min(1, Math.max(0, (4 - z) / 24));
    return { tex: 'plain', tint: blend(blend(blend(0xa87860, 0xeeb070, low), 0xc49c90, cool * 0.8), 0xffc468, sun), glow: 1 + sun * 0.15, solid: 'cloth', cell: 99 };
  };
  for (const side of ['n', 's', 'e', 'w'] as const) {
    const to = (u: number): [number, number] => (side === 'n' ? [u, -19.4] : side === 's' ? [-u, 19.4] : side === 'e' ? [13.4, u] : [-13.4, -u]),
      mid = to(side === 'w' ? -6.3 : side === 's' ? -9.3 : 0);
    // What is left round the doors is plain; over the rest of it the colour changes by the metre.
    for (let y = 0; y < r.h; y += 2) r.wall(side, haze(mid[0], y + 1, mid[1]), { from: y, to: y + 2, reveal: { tex: 'wetwood', tint: 0xb9a084, solid: 'wood', cell: 1.5 } });
    onWall(r, m, side, (long, doors) => {
      const n = Math.round((long * 2) / 1.2),
        w = (long * 2) / n;
      for (let i = 0; i < n; i++)
        for (let y = 0; y < 23.4; y += 1.2) {
          const u = -long + i * w;
          if (doors.some((d) => u + w > d.x - d.w / 2 && u < d.x + d.w / 2 && y + 1.2 > d.y && y < d.y + d.h)) continue;
          const [x, z] = to(u + w / 2);
          m.quad([u, y, 0.02], [u + w, y, 0.02], [u + w, y + 1.2, 0.02], [u, y + 1.2, 0.02], { ...haze(x, y + 0.6, z), solid: false });
        }
    });
  }
  r.ceiling({ ...haze(0, 24, 4), solid: false });

  /* What stands out there, too deep in it to be more than a shape. */
  // In courses, each as wide as `span` says there, so that no door is painted over.
  let behind = 0.04;
  const shape = (side: 'n' | 's' | 'e' | 'w', y0: number, y1: number, span: (y: number) => [number, number], tint: number) =>
    onWall(r, m, side, (long, doors) => {
      const n = Math.max(1, Math.round((y1 - y0) / 0.7)),
        deep = (behind += 0.006),
        at = (i: number) => y0 + ((y1 - y0) * i) / n,
        inside = (v: number) => Math.min(long, Math.max(-long, v));
      for (let i = 0; i < n; i++) {
        const [a, b] = [at(i), at(i + 1)],
          [p, q] = [span(a).map(inside), span(b).map(inside)],
          put = (l0: number, r0: number, l1: number, r1: number) => r0 - l0 + r1 - l1 > 0.02 && m.quad([l0, a, deep], [r0, a, deep], [r1, b, deep], [l1, b, deep], { tex: 'plain', tint, glow: 1, solid: false, cell: 99 }),
          d = doors.find((d) => b > d.y && a < d.y + d.h + 0.1 && p[0] < d.x + d.w / 2 && p[1] > d.x - d.w / 2);
        if (!d) put(p[0], p[1], q[0], q[1]);
        else {
          const [l, e] = [d.x - d.w / 2 - 0.02, d.x + d.w / 2 + 0.02];
          put(Math.min(p[0], l), l, Math.min(q[0], l), l);
          put(e, Math.max(p[1], e), e, Math.max(q[1], e));
        }
      }
    });
  const steady = (a: number, b: number) => (): [number, number] => [a, b],
    round = (x: number, y: number, w: number, h: number) => (v: number): [number, number] => {
      const q = Math.sqrt(Math.max(0, 1 - ((v - y) / h) ** 2)) * w;
      return [x - q, x + q];
    };
  // Hills of wool, and more hills.
  for (const [side, x, w, h, tint] of [['n', -8, 9, 13, 0xb48a80], ['n', 2, 10, 16.5, 0xae847c], ['n', 11, 7, 12, 0xb88e80], ['e', -12, 9, 12, 0xc09070], ['e', 3, 11, 10.6, 0xcc9664], ['e', 14, 8, 13, 0xd49a60], ['w', 13, 9, 11, 0xba8c78]] as const) shape(side, 0, h, round(x, 0, w, h), tint);
  // More of it behind the comb's back, higher than one walks there.
  shape('e', 0, 21, round(-10, 2, 10, 19), 0xba8c6c);
  shape('e', 0, 17.5, round(-1, 2, 7, 15.5), 0xb08264);
  // Somebody's chest of drawers, beside the way out.
  shape('e', 0, 18.4, steady(3.6, 16.6), 0xc08a5c);
  shape('e', 18.4, 19.2, steady(3, 17.2), 0xa87450);
  for (const y of [1.2, 5.4, 9.6, 13.8]) {
    shape('e', y, y + 3.7, steady(4.4, 15.8), 0xb07c54);
    for (const z of [7.2, 13]) shape('e', y + 1.5, y + 2.2, steady(z - 0.35, z + 0.35), 0xf0c890);
  }
  // What light there is lies along the top of every drawer, and somebody's things stand on the lid.
  for (const y of [1.2, 5.4, 9.6, 13.8]) {
    shape('e', y + 3.45, y + 3.7, steady(4.4, 15.8), 0xd8a474);
    shape('e', y, y + 0.3, steady(4.4, 15.8), 0x966448);
  }
  shape('e', 18.6, 23, round(6.6, 21.2, 1.75, 2.1), 0xa87450);
  shape('e', 19.4, 23, round(6.6, 21.2, 1.4, 1.75), 0xf0c890);
  shape('e', 19.2, 20.9, (y) => [10.2 - (y > 20.4 ? 0.2 : 0.62), 10.2 + (y > 20.4 ? 0.2 : 0.62)], 0xa87450);
  shape('e', 19.2, 19.7, steady(12, 15.6), 0xa87450);
  shape('e', 19.7, 20.3, steady(12.1, 14.4), 0x966448);
  // The house the way out is a door of, with somebody in.
  shape('s', 0, 17.4, steady(-20, -1), 0xd89a5c);
  shape('s', 17.4, 21.6, (y) => [-20, -((y - 17.4) / 4.2) * 3.4], 0xc88a54);
  shape('s', 19, 23.3, steady(-5.6, -4), 0xc08050);
  for (const [x, y] of [[-3.4, 14.4], [-3.4, 10], [-6, 16.2], [-12.4, 14.4], [-3.4, 6]]) shape('s', y, y + 1.1, steady(x - 0.35, x + 0.35), 0xfff0c4);
  // The bag one came out of, tied at the neck.
  const bag = 0xc48a5e;
  shape('w', 0, 14, round(-6.3, 5.6, 9.6, 8.7), bag);
  shape('w', 13.4, 15.2, (y) => [-6.3 - 3.6 + (y - 13.4) * 1.5, -6.3 + 3.6 - (y - 13.4) * 1.5], bag);
  shape('w', 15.2, 17.6, (y) => [-6.3 - 0.9 - (y - 15.2) * 0.8, -6.3 + 0.9 + (y - 15.2) * 0.8], bag);
  shape('w', 14.9, 15.5, steady(-7.5, -5.1), 0xa8744e);
  // Its folds, and the cut one walked out by.
  for (const s of [-1, -0.5, 0.5, 1]) shape('w', 2, 14.6, (y) => [-6.3 + s * Math.sqrt(1 - ((y - 5.6) / 9.6) ** 2) * 7 - 0.12, -6.3 + s * Math.sqrt(1 - ((y - 5.6) / 9.6) ** 2) * 7 + 0.12], 0xb67e56);
  shape('w', 3.6, 12.4, (y) => [-6.3 - 0.8 * ((12.4 - y) / 8.8) ** 0.6, -6.3 + 0.8 * ((12.4 - y) / 8.8) ** 0.6], 0xffcc80);

  // Behind the comb's back a cord from wall to wall, with what was combed hung over it to air.
  const line = c.sag([13.05, 18.4, -19.2], [13.22, 18, 9], 0.9, 28);
  c.tube(m, line, 0.05, c.deco({ tex: 'twist', tint: 0xc89c74 }), { n: 4 });
  for (const [i, long, fat] of [[2, 3.4, 0.34], [4, 2.5, 0.28], [6, 3.7, 0.36], [9, 2.9, 0.32], [11, 3.5, 0.35], [14, 2.3, 0.28], [16, 3.2, 0.34], [17, 2.4, 0.3], [20, 3.6, 0.36], [22, 2.6, 0.3], [23, 3.2, 0.34], [25, 2.2, 0.28], [27, 3, 0.32]]) {
    const [x, y, z] = line[i],
      tint = c.pick(rnd, WOOL),
      N = 8;
    // Seven locks, over the cord, tied in under it, then each as it falls.
    for (let q = 0; q < 7; q++) {
      const o = (q - 3) / 3,
        fall = long * (0.72 + rnd() * 0.34),
        turn = rnd() * 9,
        deep = ((q % 2) - 0.5) * fat * 0.5;
      c.tube(m, Array.from({ length: N + 1 }, (_, j): P => {
        const t = j / N,
          out = t < 0.12 ? 0.35 : 0.35 + Math.sin(Math.min(1, (t - 0.12) * 1.5) * Math.PI * 0.62) * 0.75;
        return [x - 0.02 + deep * out + Math.sin(t * 5 + turn) * 0.03, y + 0.12 - t * fall, z + o * fat * out + Math.sin(t * 6 + turn) * 0.05];
      }), (t) => fat * (0.2 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.8) * 0.26) * (t > 0.86 ? Math.max(0.12, (1 - t) / 0.14) : 1), wool(c.shade(tint, q % 2 ? 0.86 : 1), { solid: false, glow: 0.08 }), { n: 6 });
    }
    c.tube(m, c.ring(x - 0.02, y - 0.24, z, fat * 0.42, { turns: 2, rise: 0.12, n: 16 }), 0.045, c.deco({ tex: 'twist', tint: 0xb98a5c }), { n: 4 });
  }

  // The floor is a drift of it, trodden flat where people go. Narrow strips: the light comes down between the teeth in bars.
  const NX = 14,
    NZ = 118,
    [W, D] = [26.8, 38.8],
    lie = (x: number, z: number) => {
      const edge = Math.max(Math.abs(x) / 13.4, Math.abs(z) / 19.4),
        walked = Math.min(Math.hypot(x + 13, z - 6.3) - 3, 4);
      return Math.max(0, edge - 0.8) * 4 * Math.min(1, Math.max(0, walked / 3)) + (Math.sin(x * 0.9 + z * 0.5) + Math.sin(z * 1.1 - x * 0.4)) * 0.03;
    };
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const [x0, x1, z0, z1] = [-W / 2 + (i * W) / NX, -W / 2 + ((i + 1) * W) / NX, -D / 2 + (j * D) / NZ, -D / 2 + ((j + 1) * D) / NZ],
        p = (x: number, z: number): P => [x, lie(x, z), z],
        uv = (q: P): [number, number] => [(q[2] + Math.sin(q[0] * 0.35) * 2) / 3.4, q[0] / 3.4],
        q = [p(x0, z1), p(x1, z1), p(x1, z0), p(x0, z0)];
      m.quad(q[0], q[1], q[2], q[3], wool(0xfdeeda), [uv(q[0]), uv(q[1]), uv(q[2]), uv(q[3])]);
    }

  /* The half that stands. */
  m.box(0, 0, -5, 26.8, 0.5, 2.6, { ...horn, cell: 2 }, 'bew');
  const stubs = [1.1, 2.3, 3.6, 4.9, 4.9, 1.4];
  for (let i = 0; i < 14; i++) {
    const x = -12.4 + i * 1.9;
    if (i < 6) loft(m, [[0.4, 1.74, 2.2, x, -5], [stubs[i] - 0.12, 1.74, 2.2, x, -5], [stubs[i], 1.6, 2.05, x, -5]], { ...horn, tint: c.shade(horn.tint!, 1.12) }, { p: 7, n: 16 });
    // The last one is what the other half came down on.
    else if (i === 13) loft(m, [[0.4, 1.4, 1.5, x, -5], [12.15, 1.1, 1.1, x, -5]], horn, { p: 5, n: 12 });
    else tooth(m, [x, 0.4, -5], [x + Math.sin(i * 2.1) * 0.25, 19.5 + Math.sin(i) * 0.8, -5], 1.4, 1.5, horn);
  }
  /* The half that fell: its back along the east, its teeth out over the room. */
  const spine = 12.1;
  for (let z = -19.4; z < 19.3; z += 1.94) {
    const e = Math.min(19.4, z + 1.94),
      sec: [number, number][] = [[-0.85, 12.95], [-0.62, 13.2], [0.62, 13.2], [0.85, 12.95], [0.85, 12.4], [0.6, 12.1], [-0.6, 12.1], [-0.85, 12.4]];
    let u = 0;
    sec.forEach(([x, y], i) => {
      const [X, Y] = sec[(i + 1) % sec.length],
        v = u + Math.hypot(X - x, Y - y) / 2;
      m.quad([spine + x, y, e], [spine + X, Y, e], [spine + X, Y, z], [spine + x, y, z], { ...horn, tint: c.shade(horn.tint!, 1.05) }, [[e / 2, u], [e / 2, v], [z / 2, v], [z / 2, u]]);
      u = v;
    });
  }
  // Where one climbs up to it, and where one falls past it, they are gone.
  const far = [-17.4, -15.5, -13.6, -11.7, -9.8, -7.9, -6.1, -4.2, -2.3, -0.4, 1.7, 5.5, 7.4, 9.4, 11.3, 13];
  for (const [i, z] of far.entries()) {
    const rest = z === 9.4,
      gone = z > -5 && z < 1.6;
    const [a, b]: [P, P] = [[spine - 0.7, 12.72, z], [-2.4 + Math.sin(i * 1.7) * 0.9 - (rest ? 1.2 : 0), rest ? 10.6 : 10 + Math.sin(i * 2.3) * 0.4, z + Math.sin(i * 1.3) * 0.4]];
    tooth(m, a, b, rest ? 1.25 : 0.86, rest ? 0.9 : 0.95, { ...horn, tint: c.shade(horn.tint!, 0.95 + (i % 3) * 0.08) }, gone ? 0.07 + (i % 2) * 0.04 : z === 13 ? 0.12 : 1);
  }

  /* What it combed out, caught on it: two shelves of it, and a step between. */
  batts(m, 2.75, 0, -2, 7.7, 4.9, 6.6, 4, 0xffffff);
  batts(m, 10, 0, -4.2, 6.8, 7.6, 11, 6, 0xfff0e6);
  batts(m, 5.5, 4.9, -3.6, 2.2, 1.45, 3.3, 1, 0xf4d4cc);

  /* And what lies round the outside, in waves. */
  const low: [P, P, number, string?][] = [
    // Beside the door and over it: one comes in under them.
    [[-12.5, 1.98, -2.2], [-12.4, 1.98, 3.2], 2, 'a'],
    [[-12.6, 2, 10.4], [-8.2, 1.9, 11.2], 1.9, 'b'],
    [[-12.4, 5.6, 1.2], [-12.2, 5.4, 11.6], 1.65, 'a'],
    // South west, three high.
    [[-11.4, 2.4, 13.6], [-11.8, 2.4, 19], 2.3, 'a'],
    [[-8.6, 2.3, 16.8], [0.6, 2.2, 17.2], 2.3],
    [[2.2, 1.8, 17.4], [12.8, 1.8, 17.6], 1.8, 'a'],
    [[-12.6, 6.5, 13.4], [-12.6, 6.7, 19], 1.8, 'a'],
    [[-10.4, 6.3, 18], [-1, 6, 18], 1.95, 'b'],
    [[0.4, 5, 18], [13, 5.1, 18.1], 1.7, 'a'],
    [[-12.8, 10, 18.4], [1.2, 9.4, 18.3], 1.75, 'b'],
    [[2.8, 8.4, 18.3], [13, 8.5, 18.4], 1.75, 'a'],
    // East, under the comb's back.
    [[11.3, 1.95, 3.4], [11.3, 1.95, 14.6], 1.95, 'a'],
    [[12.6, 4.8, 8.8], [12.6, 4.8, 15.6], 1.2, 'a'],
    // North, behind the teeth: hills of it.
    [[-13, 3, -16.4], [-1.6, 2.9, -16], 3, 'b'],
    [[0.2, 2.7, -16.6], [13, 2.7, -16.4], 2.8, 'a'],
    [[-10.6, 7.8, -17.6], [3.4, 7.7, -17.4], 2.5],
    [[5.2, 7.4, -17.6], [13.2, 7.4, -17.5], 2.2, 'a'],
    [[-13, 12, -18], [-4, 11.8, -18], 2, 'b'],
    [[-12.4, 1.8, -7.6], [-12.3, 1.8, -13], 1.7, 'a'],
    [[-12.9, 5, -8.8], [-12.9, 5, -15], 1.6, 'a'],
  ];
  for (const [i, [a, b, R, ends]] of low.entries()) roll(m, a, b, R, c.shade(WOOL[(i * 5) % WOOL.length], 0.94 + rnd() * 0.08), { ends: ends ?? 'ab' });

  // It has no edge anywhere: hairs stand off every rim of it.
  const fluff = (a: P, b: P, h = 0.7, each = 1.1) => {
    const n = Math.max(1, Math.round(c.dist(a, b) / each)),
      yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const p = c.mixP(a, b, (i + 0.5) / n),
        q = 0.75 + rnd() * 0.5;
      m.card(p[0], p[1] - 0.06, p[2], h * 2.6 * q, h * q, yaw + (rnd() - 0.5) * 0.5, { tex: 'fluff', tint: 0xfff0dc, cell: 99, glow: 0.75 });
    }
  };
  for (const [a, b, R] of low) {
    // On its back, which hangs through a little between its ends.
    const mid = c.mixP(a, b, 0.5),
      up = (p: P, sag: number): P => [p[0], p[1] + R * (0.9 - sag), p[2]];
    fluff(up(a, 0.06), up(mid, 0.16), 0.4 + R * 0.1, 1.5);
    fluff(up(mid, 0.16), up(b, 0.06), 0.4 + R * 0.1, 1.5);
  }
  for (const [x, y, z, w, d] of [[2.75, 4.86, -2, 7.4, 6.3], [10, 7.56, -4.2, 6.5, 10.7]]) {
    fluff([x - w / 2, y, z + d / 2 - 0.3], [x + w / 2 - 0.4, y, z + d / 2 - 0.3], 0.45);
    fluff([x - w / 2 + 0.3, y, z - d / 2], [x - w / 2 + 0.3, y, z + d / 2], 0.45);
  }
  for (const [a, b] of [[[-1.6, 0, 1.6], [6.8, 0, 1.7]], [[-9.8, 0, 9.1], [-8, 0, 10]], [[-9.2, 0, 14.2], [4, 0, 14.8]], [[10.3, 0, 2.6], [10.3, 0, 14]], [[-10.6, 0, -2], [-10.6, 0, 3]]] as [P, P][]) fluff(a, b, 0.4, 1.3);
  // Four hairs of whoever it belonged to.
  for (const [a, b, e] of [[[-0.9, 3, -5.9], [3.4, 12.2, -4.1], [9, 9, -5.9]], [[2.8, 14, -5.9], [6, 9.4, -4], [13, 15, -5.8]], [[7, 12.8, 5.8], [3.6, 9.7, 7.6], [0.4, 10.6, 11.4]], [[4.6, 12.4, -13.8], [1.8, 9.6, -9], [5.6, 11.9, -7]]] as [P, P, P][]) c.tube(m, c.spline([a, b, e], 14), 0.035, { tex: 'plain', tint: 0xc05a2c, solid: false, cell: 99, glow: 0.3 }, { n: 3 });

  /* The way up: a hat pin, stuck in the wool as in a cushion and leaning on what is left of a tooth; a rope from it, and what was tied there once. */
  const pin: Coat = { tex: 'plain', tint: 0xe6dcd6, solid: false, cell: 99 };
  c.tube(m, [[12.5, 6.4, -5.8], [10, 15.4, -1.4], [9.4, 17.56, -0.34]], 0.13, pin, { n: 6 });
  c.turned(m, 9.25, 17.3, -0.1, Array.from({ length: 7 }, (_, i): [number, number] => [0.8 * (1 - Math.cos((i / 6) * Math.PI)), 0.8 * Math.sin((i / 6) * Math.PI) + 0.02]), 12, { ...pin, tint: 0xf6e8e4, glow: 0.35 }, { caps: false });
  k.cord(m, [10, 15.4, -1.4], [10, 7.7, -1.4], { r: 0.12, hold: 'pole', knots: 5, ends: [false, true], tint: 0xc9a27c });
  const [B, cream] = [0x2f74c0, 0xfff1d4],
    [X, Y, Z] = [9.72, 15.1, -1.6];
  for (const s of [-1, 1]) {
    ribbon(m, Array.from({ length: 13 }, (_, i): P => {
      const t = i / 12,
        q = Math.sin(t * Math.PI);
      return [X + 0.1, Y + Math.sin(t * TAU) * -0.95 + q * 0.5, Z + s * (0.15 + q ** 0.8 * (s < 0 ? 2.9 : 2.5))];
    }), 1.1, [1, 0, 0], B, cream);
  }
  // Both hang behind the rope as one comes to it, or whoever climbs would be hidden.
  // One end is short, and never quite still: that is `tail`, in `live`. The other has come down all the way one goes up, and lies on the floor there.
  ribbon(m, [...c.spline([[X + 0.2, Y - 0.2, Z - 0.3], [X + 1.05, Y - 1.8, Z - 0.2], [X + 1.1, 9.8, Z + 0.3], [X + 0.6, 7.95, Z + 0.7], [X - 0.6, 7.72, Z + 1.2], [7.4, 7.72, -0.1], [6.6, 7.4, 0], [6.35, 6.3, 0.05], [6.1, 5.2, 0.1], [5.2, 4.98, 0.1], [3.6, 4.98, 0.05]], 34)], 1.05, [0.1, 0, 0.99], B, cream);
  ribbon(m, c.spline([[4, 4.99, -0.3], [3.6, 5, 0.4], [3.4, 4.75, 1.2], [3.3, 3.6, 1.62], [3.1, 2, 1.6], [2.9, 0.6, 1.7], [2.4, 0.12, 2.9], [1.6, 0.1, 4.4]], 24), 1.05, [0.99, 0, 0.12], B, cream);
  loft(m, [[Y - 0.6, 0.5, 0.7, X, Z], [Y - 0.3, 0.95, 1.1, X, Z], [Y + 0.3, 0.95, 1.1, X, Z], [Y + 0.6, 0.5, 0.7, X, Z]], { tex: 'rag', tint: 0x3f86d0, solid: false, double: true, cell: 99, glow: 0.5 }, { p: 3, n: 10 });

  /* The way out: a door in somebody's house, and one can't see the house for wool. */
  shelf(m, r, 's', -out[0] + 0.4, out[1], 8.2, 6.4, { coat: { tex: 'wetwood', tint: 0xb89a78, solid: 'wood', cell: 2 }, felt: false });
  onWall(r, m, 's', (_, doors) => {
    const d = doors.find((q) => q.y > 5)!,
      wood: Coat = { tex: 'wetwood', tint: 0xa88868, solid: false, cell: 2 };
    for (const s of [-1, 1]) m.box(d.x + s * (d.w / 2 + 0.4), d.y, 0.15, 0.8, d.h + 0.2, 0.5, wood, 'nb');
    m.box(d.x, d.y + d.h + 0.1, 0.2, d.w + 2.2, 0.7, 0.7, wood, 'n');
    // Its eaves, out over whoever stands there: dark against the pale of the house, on three brackets.
    const dark: Coat = { ...wood, tint: 0x6e5444, double: true },
      [y, l, e] = [d.y + d.h + 2.6, Math.max(-13.3, d.x - 6.5), Math.min(13.3, d.x + 6.5)];
    m.quad([l, y - 1.2, 3.6], [e, y - 1.2, 3.6], [e, y + 0.9, 0], [l, y + 0.9, 0], dark);
    m.quad([l, y - 1.45, 3.6], [e, y - 1.45, 3.6], [e, y - 1.2, 3.6], [l, y - 1.2, 3.6], { ...dark, tint: 0x8a6a54 });
    m.quad([l, y - 1.45, 3.6], [l, y + 0.6, 0], [e, y + 0.6, 0], [e, y - 1.45, 3.6], { ...dark, tint: 0x5a4438 });
    for (const x of [l + 0.6, d.x - d.w / 2 - 1.3, d.x + d.w / 2 + 1.3, e - 0.6]) c.beam(m, [x, y - 2.4, 0.1], [x, y - 1.1, 3], 0.26, 0.3, dark);
  });

  /* Somebody works here. */
  ball(m, -3.4, 0, 12.6, 1.5, 0xd8a49c, [1.6, 0, 9.4]);
  ball(m, -0.9, 0, 13.8, 0.9, 0xb9b4a0);
  ball(m, -5.6, 0, 13.8, 1, 0xe9d3a8);
  ball(m, 4.9, 4.9, 0.2, 0.55, 0xb7b0bc);
  // A chair, a basket, a lamp: as big as whoever it is, beside what they are winding from.
  m.hand(-6.4, 0.05, 11.9, 2.5, () => {
    const wood: Coat = { tex: 'wetwood', tint: 0x9a6a50, solid: false, cell: 99 };
    for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) m.box(x, 0, z, 0.08, z < 0 ? 1.5 : 0.6, 0.08, wood);
    m.box(0, 0.56, 0, 0.76, 0.09, 0.74, wood);
    for (const y of [0.9, 1.15, 1.38]) m.box(0, y, -0.3, 0.6, 0.12, 0.05, wood);
  });
  m.clip(-6.4, 0, 11.9, 0.7, 0.6, 0.7, 'wood');
  c.clutter(m, -7.6, 0, 11, 0.6, ['basket'], { tint: 0xc8a070, n: 1, wide: 0.5 });
  c.clutter(m, 12, 7.6, -7.6, -1.2, ['basket', 'sack'], { tint: 0xb39460, n: 3 });
  k.light(m, r, -0.2, 4.9, 0.4, { kind: 'post', yaw: 2.4 });
  k.light(m, r, 7.4, 7.6, 0.4, { kind: 'post', yaw: 2.4 });
  k.light(m, r, -5.4, 0, 11.4, { kind: 'post', yaw: 4 });
  k.light(m, r, out[0] - 3.2, out[1], 18, { kind: 'post', power: 3 });

  /* The day, from high in the south west, close together so that the edge of it is soft. */
  for (const [x, z] of [[-24, 30], [-22, 33]]) m.lamp(x, 74, z, 0xffcf8c, 170, 6.5);

  r.mark('lint', -1.6, 11.2, 9.4);
  r.mark('tangle', spine, 13.2, 7.4);
  for (const p of [[-12.6, 0, 5], [-6.7, 5, -5], [3.4, 5, -1.4], [10, 7.6, -5], [9.3, 12, 18.6]] as P[]) r.mark('farthing', ...p);
  for (const [x, y, z] of [[-9, 0, 1], [-3, 0, 8], [1, 4.9, -1], [9, 7.6, -7]]) r.mark('nib', x, y, z);
}
