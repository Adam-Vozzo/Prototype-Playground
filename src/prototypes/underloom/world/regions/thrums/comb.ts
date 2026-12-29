/**
 * Combings: the inside of a comb that broke in two. One half stands across the room, five of its teeth gone; the other has fallen over the
 * south of it and lies on the first, so that its teeth are the ceiling and its back is the way out. What it combed lies in rolls against the
 * day, and there is no wall to be seen anywhere. One loud thing: the ribbon that was tied to it, whose ends hang down beside the rope.
 */
import { Matrix4, Vector3 } from 'three';
import { skin } from './cloth';
import { ball, blend } from './dress';
import { tornPatch } from './offcuts';
import { fleece, smooth, south, tress, west } from './fleece';
import { cuff, drift, mound } from './meet';
import { c, k, onWall, shelf, type Coat, type Mason, type P, type ShapeKit } from './bits';

const TAU = Math.PI * 2;
/** One family: undyed wool, oat to rose. */
const WOOL = [0xffe0a8, 0xffcc8c, 0xf8b4a0, 0xf6c884, 0xfff0c8, 0xf0aa98];
const wool = (tint: number, more: Coat = {}): Coat => ({ tex: 'roving', tint, solid: 'cloth', cell: 99, ...more });
const horn: Coat = { tex: 'roving', tint: 0xd8a06a, solid: 'wood', cell: 99, glow: 0.06 };

type Ring = [y: number, w: number, d: number, x?: number, z?: number];
/** A stack of outlines pulled up along y: `w` and `d` across, `p` 2 for an oval up to about 8 for nearly a box. Its paint goes round it. */
export function loft(m: Mason, rings: Ring[], coat: Coat, o: { p?: number; n?: number; cap?: Coat | false; /** With no cap: one flat piece over the hole. */ plug?: Coat; foot?: boolean; along?: boolean; wob?: number; wave?: number; /** Round to the eye, not in facets. */ soft?: boolean; /** Its points as far from each other on a flat side as at a corner. */ even?: boolean; /** Its colour by ring, 0 the first and 1 the last. */ look?: (t: number, i: number) => number } = {}) {
  const [p, n] = [o.p ?? 4, o.n ?? 16],
    size = coat.uv ?? 3,
    around = (v: number, w: number) => (o.even ? v / (Math.abs(v) ** p + Math.abs(w) ** p) ** (1 / p) : Math.sign(v) * Math.abs(v) ** (2 / p)),
    at = (r: Ring, i: number): P => {
      const a = ((i % n) / n) * TAU + Math.PI / n,
        q = 1 + (o.wob ?? 0) * Math.sin(a * 3 + r[0] * 1.7);
      return [(r[3] ?? 0) + (around(Math.sin(a), Math.cos(a)) * r[1] * q) / 2, r[0] + (r !== rings[rings.length - 1] ? (o.wave ?? 0) * Math.sin(a * 2 + rings[0][0] * 2.3) : 0), (r[4] ?? 0) + (around(Math.cos(a), Math.sin(a)) * r[2] * q) / 2];
    },
    most = rings.reduce((a, b) => (b[1] + b[2] > a[1] + a[2] ? b : a)),
    round = [0];
  for (let i = 0; i < n; i++) round.push(round[i] + c.dist(at(most, i), at(most, i + 1)) / size);
  const all = o.soft ? rings.map((q) => Array.from({ length: n }, (_, i) => new Vector3(...at(q, i)))) : [],
    turned = all.map((ring, j) =>
      ring.map((_, i): P => {
        const p = ring[(i + 1) % n].clone().sub(ring[(i + n - 1) % n]),
          q = all[Math.min(all.length - 1, j + 1)][i].clone().sub(all[Math.max(0, j - 1)][i]);
        return p.cross(q).normalize().toArray() as P;
      }),
    );
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const [a, b] = [rings[j - 1], rings[j]],
        four = [[j - 1, i], [j - 1, i + 1], [j, i + 1], [j, i]],
        uv = (u: number, y: number): [number, number] => (o.along ? [y / size, u] : [u, y / size]);
      m.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), coat, [uv(round[i], a[0]), uv(round[i + 1], a[0]), uv(round[i + 1], b[0]), uv(round[i], b[0])], o.soft || o.look ? { ...(o.soft ? { nor: four.map(([j, i]) => turned[j][i % n]) } : {}), ...(o.look ? { tint: four.map(([j, i]) => o.look!(j / (rings.length - 1), i)) } : {}) } : undefined);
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
  if (o.plug) m.poly(Array.from({ length: n }, (_, i) => at(top, i)), o.plug);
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
/** Horn, as it is when one looks into it: honey, with clouds in it nearly as dark as treacle. */
const cloud = (x: number, y: number, z: number, k = 1): number => {
  const v = Math.sin(x * 1.1 + z * 0.8 + y * 0.35 + 1) * Math.sin(y * 0.62 - x * 0.5 + z * 0.3) + 0.55 * Math.sin(y * 1.45 + z * 1.2 + x * 2.1);
  return c.shade(blend(blend(0xe0a468, 0x84442c, smooth(0.2, 1.05, v) * 0.75), 0xffd48c, smooth(0.25, 1.2, -v) * 0.6), k);
};
/** A tooth: `w` by `h` where it grows, thinner to its end, which is round. `kept` less than 1 when it has been broken off. */
function tooth(m: Mason, a: P, b: P, w: number, h: number, coat: Coat, kept = 1) {
  along(m, a, b, (long) => {
    const n = Math.max(2, Math.round((long * kept) / 1.5)),
      rings = Array.from({ length: n + 1 }, (_, i): Ring => {
        const t = (i / n) * kept;
        return [t * long, w * (1 - t * 0.5), h * (1 - t * 0.62)];
      });
    if (kept === 1) rings.push([long + 0.25, w * 0.36, h * 0.24], [long + 0.4, w * 0.12, h * 0.08]);
    const [ux, uy, uz] = [0, 1, 2].map((q) => (b[q] - a[q]) / long),
      stops = rings.length - 1;
    loft(m, rings, coat, {
      p: 5, n: 12,
      look: (t, i) => {
        const l = rings[Math.round(t * stops)][0],
          side = Math.floor(i / 3) * 1.7;
        // Its corners are worn pale, and where it grows out of the back dirt has stayed.
        return cloud(a[0] + ux * l + side * 0.5, a[1] + uy * l + side, a[2] + uz * l, (i % 3 === 1 ? 1.2 : 0.96) * (l < 0.8 ? 0.72 : 1));
      },
    });
  });
}
/** Where a tooth of the standing half broke off: what stood up along its back edge when it went, and a crack down its face. One stands before it. */
function splinters(m: Mason, x: number, y: number, z: number, seed: number) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const [p, q] = [-0.7 + (i * 1.4) / n, -0.7 + ((i + 1) * 1.4) / n],
      h = 0.14 + Math.abs(Math.sin(seed * 3.1 + i * 2.3)) * 0.42,
      tip: P = [x + p + (q - p) * (0.3 + 0.4 * Math.abs(Math.sin(i + seed))), y + h, z - 0.92],
      [a, b, e]: P[] = [[x + p, y - 0.02, z - 0.7], [x + q, y - 0.02, z - 0.7], [x + (p + q) / 2, y - 0.1, z - 1.02]],
      g: Coat = { ...horn, tint: 0xffe0a8, solid: false };
    m.tri(a, b, tip, g);
    m.tri(b, e, tip, { ...g, tint: 0xc88850 });
    m.tri(e, a, tip, { ...g, tint: 0xd89c60 });
  }
  for (const f of [1, -1]) {
    const at = (t: number, w: number): P => [x + Math.sin(t * 5 + seed) * 0.14 + 0.2 * Math.sin(seed * 2.2) + w * f, y - 0.1 - t * Math.min(1.5, y - 0.6), z + f * 1.106];
    for (let i = 0; i < 4; i++) m.quad(at((i + 1) / 4, -0.045 * (1 - (i + 1) / 4)), at((i + 1) / 4, 0.045 * (1 - (i + 1) / 4)), at(i / 4, 0.045 * (1 - i / 4)), at(i / 4, -0.045 * (1 - i / 4)), { tex: 'plain', tint: 0x5c2c20, solid: false, cell: 99 });
  }
}
/** A roll of combed wool: fat, slumped where it lies, wound up from one edge, so that its ends are a spiral. */
function roll(m: Mason, a: P, b: P, R: number, tint: number, o: { ends?: string; solid?: false; sag?: number; glow?: number; /** Tied round with cord here and there, 0..1 along it, and pinched by it. */ tied?: number[]; /** What was laid in with it, in broad stripes. */ other?: number } = {}) {
  const rnd = c.chance(m, ...a, 5),
    long = c.dist(a, b),
    n = Math.max(4, Math.round(long / (o.tied ? 0.62 : 1.5))),
    [wob, phase, e] = [0.05 + rnd() * 0.05, rnd() * 9, (R * 0.3) / long],
    ts = [0, e * 0.35, e, ...Array.from({ length: n - 1 }, (_, i) => e + (1 - 2 * e) * ((i + 1) / n)), 1 - e, 1 - e * 0.35, 1],
    deep = blend(tint, 0xc87858, 0.5);
  along(m, a, b, (long) => {
    const rings = ts.map((t): Ring => {
      const waist = (o.tied ?? []).reduce((q, s) => q - 0.13 * Math.exp(-(((t - s) * long) ** 2) / 0.35), 1),
        r = R * (t === 0 || t === 1 ? 0.76 : t < e || t > 1 - e ? 0.93 : 1 + Math.sin(t * long * 0.9 + phase) * 0.035) * waist;
      return [t * long, r * 2, r * 1.94, Math.sin(t * 5 + phase) * R * wob, -(o.sag ?? 0.12) * R * 4 * t * (1 - t)];
    });
    loft(m, rings, wool(tint, { solid: o.solid ?? 'cloth', glow: o.glow ?? 0.26 }), {
      p: 2, n: 18, soft: true, cap: false, along: true,
      // The stripes wind round it as it was wound.
      look: (t, i) => (t === 0 || t === 1 ? deep : o.other ? blend(tint, o.other, smooth(-0.25, 0.25, Math.sin(ts[Math.round(t * (ts.length - 1))] * long * 1.7 + (i / 18) * TAU + phase))) : tint),
    });
    for (const s of o.tied ?? []) {
      const q = R * 0.9,
        [X, Z] = [Math.sin(s * 5 + phase) * R * wob, -(o.sag ?? 0.12) * R * 4 * s * (1 - s)];
      for (const y of [-0.13, 0.13]) c.tube(m, Array.from({ length: 19 }, (_, i): P => [X + Math.sin((i * TAU) / 18) * q, s * long + y + Math.sin((i * TAU) / 18 + y * 9) * 0.05, Z + Math.cos((i * TAU) / 18) * q * 0.97]), 0.1, { tex: 'twist', tint: 0xb0503c, solid: false, cell: 99, glow: 0.3 }, { n: 5 });
    }
    // Its ends: one long strip, wound up.
    for (const s of 'ab') {
      const [r, way] = s === 'a' ? [rings[0], -1] : [rings[rings.length - 1], 1],
        N = 40,
        q = (i: number) => (R * 0.8 * i) / N,
        at = (i: number, up: number, more = 0): P => [r[3]! + Math.sin((i / N) * TAU * 3 + phase) * (q(i) + more), r[0] + way * up, r[4]! + Math.cos((i / N) * TAU * 3 + phase) * (q(i) + more)];
      m.poly(Array.from({ length: 16 }, (_, i): P => [r[3]! + Math.sin((way * i * TAU) / 16) * R * 0.78, r[0], r[4]! + Math.cos((way * i * TAU) / 16) * R * 0.78]), { ...wool(deep, { glow: 0.12 }), solid: o.solid ?? 'cloth' });
      if ((o.ends ?? 'ab').includes(s)) for (let i = 1; i < N; i++) {
        const w = R * 0.19 * Math.min(1, i / 8),
          four: P[] = [at(i, 0.02), at(i + 1, 0.02), at(i + 1, 0.1 + R * 0.05), at(i, 0.1 + R * 0.05)],
          top: P[] = [at(i, 0.1 + R * 0.05), at(i + 1, 0.1 + R * 0.05), at(i + 1, 0.04, w), at(i, 0.04, w)];
        for (const [f, k] of [[four, 0.72], [top, 1]] as const) m.quad(f[0], f[1], f[2], f[3], { ...wool(c.shade(tint, k), { glow: 0.2 }), solid: false, double: true });
      }
    }
  });
}
/** What was combed out and folded away: thick soft layers one on the other, flat on top. x, z the middle. */
function batts(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, layers: number, tint: number, under = false, o: { /** A colour for each but the top one, from below, and what is woven into it in bands. */ own?: [plain: number, band: number][]; /** How many corners round it, 64 unless it is small or far. */ n?: number; /** Corded like a parcel, at these x. */ corded?: number[] } = {}) {
  const rnd = c.chance(m, x, y, z, 3),
    H = h / layers,
    sides: number[][] = [];
  for (let i = 0; i < layers; i++) {
    const top = i === layers - 1,
      [ww, dd, X, Z] = [w + (top ? 0 : (rnd() - 0.35) * 0.7), d + (top ? 0 : (rnd() - 0.35) * 0.7), x + (top ? 0 : (rnd() - 0.5) * 0.3), z + (top ? 0 : (rnd() - 0.5) * 0.3)],
      lo = y + i * H,
      picked = blend(tint, c.pick(rnd, WOOL), 0.5),
      [own, band] = o.own?.[i] ?? [picked, picked],
      coat = wool(own, { glow: 0.24 }),
      crease = blend(own, 0xb0584c, 0.72);
    const ring = (t: number, more: number): Ring => [lo + H * t, ww + more, dd + more, X, Z];
    if (!o.own) {
      loft(m, [ring(0, -0.7), ring(0.16, -0.16), ring(0.5, 0.1), ring(0.84, -0.1), ring(1, -0.7)], coat, { p: 5, n: 32, wob: 0.022, wave: H * 0.09, along: true, soft: true, foot: under, look: (t) => (t === 0 ? crease : t === 1 ? blend(own, 0xffffff, 0.3) : t < 0.3 ? blend(own, crease, 0.35) : own) });
      continue;
    }
    // Folded in two, so that each has a second, shallower line round it, and what it is banded with runs down both halves and doesn't quite meet.
    const at = [0, 0.1, 0.27, 0.42, 0.5, 0.58, 0.75, 0.92, 1],
      out = [-0.7, -0.2, 0.1, 0.02, -0.26, 0.02, 0.08, -0.2, -0.7],
      off = rnd() * 9;
    loft(m, at.map((t, j) => ring(t, out[j])), coat, {
      p: 5, n: o.n ?? 64, wob: 0.022, wave: H * 0.09, along: true, soft: true, even: true, foot: under || i > 0,
      // What lies under another shows no more of its top than a line.
      cap: top ? undefined : false,
      plug: top ? undefined : { ...coat, tint: crease },
      look: (t, i) => {
        const j = Math.round(t * 8),
          a = ((i + 0.5) / (o.n ?? 64)) * TAU,
          [q, v] = [Math.sin(a), Math.cos(a)],
          along = Math.abs(v) > Math.abs(q) ? (q / Math.abs(v)) * ww : (v / Math.abs(q)) * dd, // metres from the middle of its side
          s = blend(own, band, smooth(0.1, 0.45, Math.sin(along * 1.25 + off + (j > 4 ? 0.4 : 0))));
        return j === 0 ? crease : j === 4 ? blend(s, crease, 0.75) : j === 8 ? blend(s, top ? 0xffffff : crease, 0.35) : j === 1 ? blend(s, crease, 0.4) : s;
      },
    });
    sides.push([X, Z, ww / 2, dd / 2, lo + H / 2]);
  }
  // The layers are skins, and between two of them there was room for somebody. What is in the middle is solid, and so dark that a gap is a fold.
  if (layers > 1) loft(m, [[y, w - 1.24, d - 1.24, x, z], [y + h - H * 0.45, w - 1.24, d - 1.24, x, z]], wool(0x6e3228, { glow: 0.05 }), { p: 5, n: 28, even: true });
  for (const [k, at] of (o.corded ?? []).entries()) {
    const edge = ([X, Z, a, b, yy]: number[], way: number): P => [at, yy, Z + way * (b * (1 - Math.min(0.96, Math.abs((at - X) / a)) ** 5) ** 0.2 + 0.1)],
      up = sides.map((s) => edge(s, 1)),
      last = sides[sides.length - 1],
      over: P[] = [1, 0.5, 0, -0.5, -1].map((q) => [at + Math.sin(q * 3) * 0.05, y + h + 0.05, last[1] + q * (last[3] - 0.34)]),
      line: P[] = [[at, y + 0.02, up[0][2] - 0.3], [at, y + H * 0.22, up[0][2]], ...up.slice(0, -1).flatMap((p, i): P[] => [p, [at, (p[1] + up[i + 1][1]) / 2, (p[2] + up[i + 1][2]) / 2 - 0.05]]), up[up.length - 1], [at, y + h - 0.12, up[up.length - 1][2] - 0.14], ...over, edge(last, -1)];
    for (const s of [-0.09, 0.09]) c.tube(m, line.map((p, i): P => [p[0] + s + Math.sin(i * 1.9 + k + s * 9) * 0.035, p[1], p[2]]), 0.06, { tex: 'twist', tint: 0xb0503c, solid: false, cell: 99, glow: 0.3 }, { n: 5 });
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

/** The bag one came out of, from outside: as big as a hill in the gap of the wool, tied at its neck, and lit from inside at the cut. */
function sack(m: Mason, r: ShapeKit) {
  const d = r.doors['th-1'],
    foot = d.at[1] + d.high + 0.3,
    wide = (y: number) => (y > 14.2 ? 1 + (y - 14.2) * 0.62 : 7.2 * Math.sqrt(Math.max(0.02, 1 - ((y - 6) / 9.1) ** 2)) + 0.5 * smooth(12.5, 14.2, y)),
    cloth = [0xff9a3c, 0xe8583c, 0xffb23c, 0xf07c60, 0xf6a040];
  onWall(r, m, 'w', () => {
    const cx = -d.at[2],
      f = (u: number, v: number): P => {
        const y = c.mix(foot, 17.6, v),
          a = (u * 2 - 1) * 1.45;
        return [cx + Math.sin(a) * wide(y), y, 0.04 + Math.cos(a) * 0.5 * Math.min(1, wide(y) / 4) + Math.cos(a * 11) * 0.05 * smooth(9, 14, y)];
      };
    // Patched all over, and the day in there comes through each patch in its own colour. The sun is on its south side, on the left as one looks at it.
    const [NU, NV] = [30, 15],
      col = (u: number) => Math.min(5, Math.floor(u * 6)),
      row = (u: number, v: number) => Math.min(3, Math.floor(v * 3.75 + (col(u) % 2) * 0.4));
    for (let a = 0; a < 6; a++)
      for (let b = 0; b < 4; b++)
        skin(m, NU, NV, f, (u, v) => {
          const sun = Math.max(0, 0.75 - (u * 2 - 1) * 0.7) * (0.6 + v * 0.5),
            // Where it goes in behind the wool it takes the wool's colour: one sees a bit of it through the folds.
            far = smooth(0.35, 0.41, Math.abs(u - 0.5)) * (1 - smooth(0.3, 0.6, v));
          return [blend(c.shade(cloth[(a * 2 + b * 3 + (a > 2 ? 1 : 0)) % cloth.length], 0.84 + 0.16 * Math.cos(u * 32)), 0xc89878, far), c.mix(0.8 + sun * 0.45, 0.4, far)];
        }, { tex: 'rag' }, (u, v) => col(u) === a && row(u, v) === b);
    // Its seams: long stitches in pale thread across every edge of a patch.
    const out = (u: number, v: number): P => { const q = f(u, v); return [q[0], q[1], q[2] + 0.07]; },
      stitch = (p: P, q: P) => m.bar(p, q, 0.075, { tex: 'twist', tint: 0xffe8b8, solid: false, cell: 99, glow: 0.8 }, 3);
    for (let i = 0; i < NU; i++)
      for (let j = 0; j < NV; j++) {
        const [u, v] = [(i + 0.5) / NU, (j + 0.5) / NV];
        // None where the wool lies over its flanks, nor over the cut.
        if (v > 0.72 || Math.abs(u - 0.5) > (v < 0.35 ? 0.33 : 0.4)) continue;
        if (i && i !== NU / 2 && col((i - 0.5) / NU) !== col(u)) for (const k of [-0.25, 0.25]) stitch(out((i - 0.28) / NU, v + k / NV), out((i + 0.28) / NU, v + (k + 0.1) / NV));
        if (j && row(u, (j - 0.5) / NV) !== row(u, v)) stitch(out(u, (j - 0.3) / NV), out(u + 0.1 / NU, (j + 0.3) / NV));
      }
    // Down to the floor the cloth is turned back round the opening and sewn, and the wool lies on its hem.
    m.at(cx, 0, 0.03, 0, () =>
      cuff(m, d.wide - 0.04, d.high - 0.02, 1.75, (x, y) => [blend(cloth[Math.abs(Math.floor(x * 0.55 + 7.3) * 2 + Math.floor(y * 0.5) * 3) % cloth.length], 0xc89878, 0.18 + 0.5 * smooth(1.8, 3.4, Math.abs(x))), 0.5], { tex: 'rag', glow: 0.5 }, { stitch: 0xffe8b8, fat: 0.36, n: 34, folds: 15, over: 1.1 }),
    );
    // Its lower edge has a hem of its own, over that; and one goes in over a fold of it.
    c.tube(m, Array.from({ length: 17 }, (_, i): P => { const q = f(0.14 + (i / 16) * 0.72, 0); return [q[0], q[1] - 0.06 + Math.sin(i * 1.9) * 0.06, q[2] + 0.02]; }), 0.17, { tex: 'rag', tint: 0xc87048, solid: false, cell: 99, glow: 0.42 }, { n: 6 });
    c.tube(m, [-1, -0.33, 0.33, 1].map((k): P => [cx + k * (d.wide / 2 + 0.25), 0.02 + 0.02 * Math.sin(k * 7), 0.04]), 0.11, { tex: 'rag', tint: 0xb87850, solid: false, cell: 99, glow: 0.3 }, { n: 6 });
    // The cord, and the cut with the day of in there behind it. Below the roll it has been laced shut.
    c.tube(m, [-1, -0.5, 0, 0.5, 1].map((k): P => [cx + k * 1.15, 14.25 + (k * k) * 0.12, 0.32 - k * k * 0.22]), 0.2, { tex: 'twist', tint: 0x9c6c4c, solid: false, cell: 99, glow: 0.3 }, { n: 6 });
    const lip = (y: number) => 0.95 * ((13 - y) / (13 - foot)) ** 0.6;
    for (let i = 0; i < 6; i++) {
      const [a, b] = [5.6 + (7.4 * i) / 6, 5.6 + (7.4 * (i + 1)) / 6];
      m.quad([cx - lip(a), a, 0.62], [cx + lip(a), a, 0.62], [cx + lip(b), b, 0.62], [cx - lip(b), b, 0.62], { tex: 'plain', tint: 0xffd890, glow: 1.3, solid: false, cell: 99 });
      for (const q of [-1, 1]) m.bar([cx + q * lip(a), a, 0.63], [cx + q * lip(b), b, 0.63], 0.1, { tex: 'twist', tint: 0xa87850, solid: false, cell: 99, glow: 0.35 }, 4);
    }
  });
}
/** The way out: somebody's back porch, let into the wool. Its roof is borne on one side by a post that goes down through the deck to the floor, and on the other by the comb itself. */
function porch(m: Mason, r: ShapeKit) {
  const d = r.doors['th-2'],
    [cx, y, X0, X1, OUT] = [-d.at[0], d.at[1], -13.32, -5, 6.4],
    board: Coat = { tex: 'plank', tint: 0xffc488, solid: 'wood', cell: 2, glow: 0.1 },
    beam: Coat = { tex: 'wetwood', tint: 0xc08a68, solid: false, cell: 2 },
    half = d.wide / 2;
  shelf(m, r, 's', (X0 + X1) / 2, y, X1 - X0, OUT, { coat: { ...board, tint: 0xf4cc9c }, felt: false, strut: 0.1 });
  onWall(r, m, 's', () => {
    const top = y + 5,
      // The front of it: boards, and beside the door a window with a lamp behind.
      win = [X1 - 1.2, y + 1.35, 1, 1.6] as const,
      wall = (x0: number, x1: number, y0: number, y1: number) => x1 - x0 > 0.05 && y1 - y0 > 0.05 && m.box((x0 + x1) / 2, y0, 0.16, x1 - x0, y1 - y0, 0.32, board, 'nb');
    wall(X0, cx - half - 0.06, y, top);
    wall(cx - half - 0.06, cx + half + 0.06, y + d.high + 0.06, top);
    wall(cx + half + 0.06, win[0] - win[2] / 2, y, top);
    wall(win[0] + win[2] / 2, X1, y, top);
    wall(win[0] - win[2] / 2, win[0] + win[2] / 2, y, win[1]);
    wall(win[0] - win[2] / 2, win[0] + win[2] / 2, win[1] + win[3], top);
    m.quad([win[0] - win[2] / 2, win[1], 0.06], [win[0] + win[2] / 2, win[1], 0.06], [win[0] + win[2] / 2, win[1] + win[3], 0.06], [win[0] - win[2] / 2, win[1] + win[3], 0.06], { tex: 'plain', tint: 0xffc060, glow: 1.2, solid: false, cell: 99 });
    m.box(win[0], win[1], 0.24, 0.1, win[3], 0.1, beam, 'nbt');
    m.box(win[0], win[1] + win[3] * 0.55, 0.24, win[2], 0.1, 0.1, beam, 'nwe');
    m.box(win[0], win[1] - 0.17, 0.35, win[2] + 0.4, 0.16, 0.5, beam, 'n');
    for (const s of [-1, 1]) m.box(win[0] + s * (win[2] / 2 + 0.09), win[1], 0.34, 0.18, win[3], 0.1, beam, 'nb');
    m.box(win[0], win[1] + win[3], 0.36, win[2] + 0.5, 0.2, 0.2, beam, 'n');
    // The frame of the door.
    for (const s of [-1, 1]) m.box(cx + s * (half + 0.22), y, 0.36, 0.44, d.high + 0.1, 0.4, beam, 'nb');
    m.box(cx, y + d.high, 0.38, d.wide + 1.3, 0.5, 0.5, beam, 'n');
    // A gable, end on: two slopes on a ridge, boards under and shingles over.
    const [L, R, ridge, eave, F] = [X0 + 0.1, X1 + 0.75, y + 8.1, y + 4.75, 5.4],
      mid = (L + R) / 2,
      up = (x: number) => ridge - ((ridge - eave) * Math.abs(x - mid)) / ((R - L) / 2);
    m.poly([[L, eave, 0.2], [R, eave, 0.2], [mid, ridge, 0.2]], { ...board, solid: false });
    for (const s of [-1, 1]) {
      const e = s < 0 ? L : R;
      for (let i = 0; i < 6; i++) {
        const [a, b] = [c.mix(e, mid, i / 6), c.mix(e, mid, (i + 1) / 6)],
          t = 0.16,
          tile: Coat = { tex: 'plank', tint: c.shade(0xc87a58, 0.92 + ((i * 5) % 4) * 0.05), solid: 'wood', cell: 2 },
          q: [P, P, P, P] = [[a, up(a) + t, F], [b, up(b) + t * 0.2, F], [b, up(b) + t * 0.2, 0], [a, up(a) + t, 0]],
          below: [P, P, P, P] = [[a, up(a) - 0.1, 0], [b, up(b) - 0.1, 0], [b, up(b) - 0.1, F], [a, up(a) - 0.1, F]],
          nose: [P, P, P, P] = [[a, up(a) - 0.1, F], [b, up(b) - 0.1, F], [b, up(b) + t * 0.2, F], [a, up(a) + t, F]];
        for (const [w, coat] of [[q, tile], [below, { ...board, solid: false, tint: 0xd8a070 }], [nose, { ...tile, tint: 0xe0a078, solid: false }]] as [[P, P, P, P], Coat][]) s < 0 ? m.quad(w[0], w[1], w[2], w[3], coat) : m.quad(w[1], w[0], w[3], w[2], coat);
      }
      // What it lies on, back and front, and the board along its edge.
      for (const z of [F - 0.7, 0.45]) c.beam(m, [e, up(e) - 0.22, z], [mid, ridge - 0.22, z], 0.24, 0.26, beam);
      c.beam(m, [e, up(e) - 0.2, 0], [e, up(e) - 0.2, F], 0.22, 0.24, beam);
    }
    c.beam(m, [mid, ridge - 0.3, 0], [mid, ridge - 0.3, F], 0.26, 0.3, beam);
    // Across the front, from post to post.
    const z = F - 0.7,
      post = (x: number, y0: number, y1: number, w = 0.34) => m.box(x, y0, z, w, y1 - y0, w, { ...beam, solid: 'wood' }, 'b');
    c.beam(m, [L, eave - 0.12, z], [R, eave - 0.12, z], 0.3, 0.34, beam);
    c.beam(m, [mid, eave, z], [mid, ridge - 0.3, z], 0.2, 0.2, beam);
    // One side of it stands on the comb's back. The other goes to the floor.
    post(-12.42, 13.18, eave - 0.2);
    m.box(-12.42, 13.18, z, 0.7, 0.14, 0.7, beam, 'b');
    post(X1 - 0.2, y, eave - 0.2);
    for (const [x, zz] of [[X1 - 0.2, z], [X1 - 0.2, 0.5], [-10.3, OUT - 0.5]]) m.box(x, 0, zz, 0.44, y - 0.9, 0.44, { ...beam, tint: 0xa87458, solid: 'wood' }, 'bt');
    for (const [x, q, way] of [[X1 - 0.2, eave - 1.5, -1], [-12.42, eave - 1.5, 1]] as const) c.beam(m, [x, q, z], [x + way * 1.4, eave - 0.2, z], 0.16, 0.18, beam);
  });
}

/** The room itself. 28 x 24 x 40. */
export function combed(m: Mason, r: ShapeKit) {
  const out = r.doors['th-2'].at,
    rnd = c.chance(m, 1, 2, 3, 4);
  // Behind the wool, for whoever leans on it. The day is over it all, and comes down the parting.
  for (const side of ['n', 's', 'e', 'w'] as const) r.wall(side, { tex: 'plain', tint: 0xb48a78, glow: 0.4, solid: 'cloth', cell: 99 }, { reveal: { tex: 'wetwood', tint: 0xb9a084, solid: 'wood', cell: 1.5 } });
  r.ceiling({ tex: 'plain', tint: 0xffdca0, glow: 1.15, solid: false, cell: 99 });
  const swing = (list: [number, number][]) => (y: number) => {
    const i = list.findIndex((q) => q[0] > y);
    if (i <= 0) return i ? list[list.length - 1][1] : list[0][1];
    return c.mix(list[i - 1][1], list[i][1], smooth(list[i - 1][0], list[i][0], y));
  };
  // Drawn aside for the bag one came out of, and for the porch one leaves by.
  fleece(m, [
    { s: west(6.3), open: swing([[0, 2.2], [4, 3], [9, 5.6], [14, 4.2], [18.5, 0]]) },
    { s: south(out[0]), open: swing([[0, 0], [10.4, 0], [11.8, 4], [17, 4], [21, 0]]) },
  ]);
  sack(m, r);
  tornPatch(m, r);
  // The floor is a drift of it, trodden flat where people go. Narrow strips: the light comes down between the teeth in bars.
  const NX = 12,
    NZ = 94,
    [W, D] = [26.8, 38.8],
    lie = (x: number, z: number) => {
      const edge = Math.max(Math.abs(x) / 13.4, Math.abs(z) / 19.4),
        walked = Math.min(Math.hypot(x + 13, z - 6.3) - 3, 4);
      // Against the comb's back it has been trodden up into a ramp.
      const back = 0.3 * smooth(1.1, 0.05, Math.abs(Math.abs(z + 5) - 1.3)) * (Math.abs(z + 5) > 1.25 ? 1 : 0);
      return back + Math.max(0, edge - 0.8) * 4 * Math.min(1, Math.max(0, walked / 3)) + (Math.sin(x * 0.9 + z * 0.5) + Math.sin(z * 1.1 - x * 0.4)) * 0.03;
    };
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const [x0, x1, z0, z1] = [-W / 2 + (i * W) / NX, -W / 2 + ((i + 1) * W) / NX, -D / 2 + (j * D) / NZ, -D / 2 + ((j + 1) * D) / NZ],
        p = (x: number, z: number): P => [x, lie(x, z), z],
        uv = (q: P): [number, number] => [(q[2] + Math.sin(q[0] * 0.35) * 2) / 3.4, q[0] / 3.4],
        q = [p(x0, z1), p(x1, z1), p(x1, z0), p(x0, z0)];
      m.quad(q[0], q[1], q[2], q[3], wool(0xe4b799, { glow: 0.1 }), [uv(q[0]), uv(q[1]), uv(q[2]), uv(q[3])]);
    }

  /* The half that stands. */
  for (let i = 0; i < 18; i++) {
    const [p, q] = [-13.4 + (i * 26.8) / 18, -13.4 + ((i + 1) * 26.8) / 18],
      back: [number, number][] = [[0, -3.7], [0.36, -3.7], [0.5, -3.86], [0.5, -6.14], [0.36, -6.3], [0, -6.3]];
    for (let j = 1; j < back.length; j++) {
      const [[y, z], [Y, Z]] = [back[j - 1], back[j]],
        k = j === 2 || j === 4 ? 1.2 : 1;
      m.quad([p, y, z], [q, y, z], [q, Y, Z], [p, Y, Z], { ...horn, cell: 3 }, undefined, { tint: [cloud(p, y, z, k), cloud(q, y, z, k), cloud(q, Y, Z, k), cloud(p, Y, Z, k)] });
    }
  }
  const stubs = [1.1, 2.3, 3.6, 4.9, 4.9, 1.4];
  for (let i = 0; i < 14; i++) {
    const x = -12.4 + i * 1.9;
    if (i < 6) loft(m, [[0.4, 1.74, 2.2, x, -5], [stubs[i] - 0.12, 1.74, 2.2, x, -5], [stubs[i], 1.6, 2.05, x, -5]], horn, { p: 7, n: 16, cap: { ...horn, tint: 0xffd8a0 }, look: (t, j) => cloud(x + Math.floor(j / 4) * 1.3, t * stubs[i], -5 + j * 0.1, (j % 4 === 1 || j % 4 === 2 ? 1.12 : 0.96) * (t === 0 ? 0.7 : t === 1 ? 1.25 : 1)) }), splinters(m, x, stubs[i], -5, i);
    // The last one is what the other half came down on.
    else if (i === 8) tooth(m, [x, 0.4, -5], [x, 19.5, -5], 1.4, 1.5, horn, 0.26);
    else if (i === 13) tooth(m, [x, 0.4, -5], [x, 23, -5], 1.4, 1.5, horn, 0.52);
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
      m.quad([spine + x, y, e], [spine + X, Y, e], [spine + X, Y, z], [spine + x, y, z], horn, [[e / 2, u], [e / 2, v], [z / 2, v], [z / 2, u]], { tint: [cloud(x, y, e, i % 2 ? 1 : 1.16), cloud(X, Y, e, i % 2 ? 1 : 1.16), cloud(X, Y, z, i % 2 ? 1 : 1.16), cloud(x, y, z, i % 2 ? 1 : 1.16)] });
      u = v;
    });
  }
  // The last tooth broke short. A saddle on the porch takes its weight.
  m.box(10.52, 11.86, 13.08, 1.5, 0.27, 0.94, { ...horn, tex: 'plank', tint: 0x916044, solid: false });
  for (const x of [9.92, 10.92]) {
    c.beam(m, [x, 11.92, 14.35], [x, 12.21, 12.89], 0.22, 0.16, { ...horn, tex: 'plank', solid: false });
    m.bar([x, 11.98, 14.09], [x, 12.08, 14.09], 0.065, { tex: 'iron', solid: false, cell: 99 }, 7);
  }
  // Two lines cut along either side of it, and a stud between them for every tooth: it was somebody's good one.
  for (const s of [-1, 1]) {
    for (const y of [12.52, 12.86]) m.quad([spine + s * 0.856, y - 0.025, s > 0 ? 19.4 : -19.4], [spine + s * 0.856, y - 0.025, s > 0 ? -19.4 : 19.4], [spine + s * 0.856, y + 0.025, s > 0 ? -19.4 : 19.4], [spine + s * 0.856, y + 0.025, s > 0 ? 19.4 : -19.4], { tex: 'plain', tint: 0x6c3424, solid: false, cell: 6 });
    for (let z = -18.4; z < 19; z += 3.88)
      for (let j = 0; j < 6; j++) {
        const at = (q: number, R: number, o: number): P => [spine + s * (0.85 + o), 12.69 + Math.sin((q / 6) * TAU) * R, z - s * Math.cos((q / 6) * TAU) * R];
        m.quad(at(j, 0.1, 0.005), at(j + 1, 0.1, 0.005), at(j + 1, 0.05, 0.06), at(j, 0.05, 0.06), { tex: 'plain', tint: 0xe8b860, solid: false, cell: 99, glow: 0.1, double: true });
        if (j < 3) m.quad(at(j, 0.05, 0.06), at(j + 1, 0.05, 0.06), at(j + 3, 0.05, 0.06), at(j + 4, 0.05, 0.06), { tex: 'plain', tint: 0xffdc90, solid: false, cell: 99, glow: 0.1, double: true });
      }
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
  batts(m, 2.75, 0, -2, 7.7, 4.9, 6.6, 4, 0xfff0c8, false, { own: [[0xe08a70, 0xf4be80], [0xfcca84, 0xf0a488], [0xf0a898, 0xffdca0], [0xfff0c8, 0xffdca0]], corded: [4.95] });
  // Where the ribbon says up, one gets up: a blanket slid out at the corner, two folded beside it, and from those hands reach the top. The folds of the pile itself hold nobody.
  batts(m, -1.95, 0, 2.5, 2.6, 1.15, 2.5, 1, 0xf6dcb0, false, { own: [[0xf6dcb0, 0xe89c7c]], n: 32 });
  batts(m, 0.75, 0, 2.35, 3, 2.45, 2.8, 2, 0xffe8bc, false, { own: [[0xd8806c, 0xf4c490], [0xffe8bc, 0xf4b488]], n: 36 });
  batts(m, 10, 0, -4.2, 6.8, 7.6, 11, 6, 0xffe4b8, false, { own: [[0xc8806c, 0xf0b484], [0xf0c088, 0xd88c74], [0xd8988c, 0xf6d4a4], [0xf6d8a0, 0xe08c78], [0xe09478, 0xfadcac], [0xffe4b8, 0xf0a07c]], corded: [8.1], n: 44 });
  batts(m, 5.5, 4.9, -3.6, 2.2, 1.45, 3.3, 2, 0xffc8a4, false, { own: [[0xd87c68, 0xf6d0a0], [0xf0a890, 0xffe0b4]], n: 36 });

  // The teeth go down through both, and the wool has come up round them: a rim at each foot, and a low ridge from one to the next.
  for (const [x0, x1, z0, z1, top, nu, nv, tint] of [[-0.75, 6.25, -5.15, -3.1, 4.9, 30, 7, 0xfff0c8], [6.95, 13.1, -6.9, -3.1, 7.6, 26, 11, 0xffe4b8]] as const) {
    const high = (x: number, z: number) => {
      let h = 0.16 * Math.exp(-(((z + 5) / 1.3) ** 2)) * (1 + 0.5 * Math.sin(x * 2.3));
      for (let i = 6; i < 14; i++) {
        const [X, Z] = [-12.4 + i * 1.9, -5],
          far = Math.hypot(Math.max(0, Math.abs(x - X) - 0.5), Math.max(0, Math.abs(z - Z) - 0.62));
        h += (0.52 + 0.14 * Math.sin(i * 2.7 + x * 1.9)) * Math.exp(-((far / 0.42) ** 2));
      }
      const rim = Math.min(1, Math.min(x - x0, x1 - x, z1 - z, z0 < -5.5 ? z - z0 : 1) / 0.5);
      return h * smooth(0, 1, rim) - 0.02;
    };
    skin(m, nu, nv, (u, v) => [c.mix(x0, x1, u), top + high(c.mix(x0, x1, u), c.mix(z1, z0, v)), c.mix(z1, z0, v)], (u, v) => {
      const h = high(c.mix(x0, x1, u), c.mix(z1, z0, v));
      return [blend(blend(tint, 0xffffff, 0.3), 0xc88460, smooth(0.16, 0.62, h) * 0.8), 0.24];
    }, { solid: 'cloth' });
  }

  // Off the rope one steps on to this: a lock that has stayed hanging between the stumps.
  batts(m, 10.75, 11.1, 0.75, 2.3, 0.75, 2.5, 1, 0xfff0c8);
  // From below it is a twist of it, drawn down to three ends, and bound where it was tied to the stumps.
  loft(m, ([[9.9, 0.16, 0.2, 0.1], [10.15, 0.55, 0.7, 0.08], [10.42, 1.05, 1.2, 0.05], [10.68, 1.55, 1.75, 0.02], [10.92, 1.98, 2.15, 0], [11.14, 2.2, 2.36, 0], [11.34, 2.36, 2.52, 0], [11.6, 2.2, 2.4, 0]] as const).map(([y, w, d, z]): Ring => [y, w, d, 10.75, 0.75 + z]), wool(0xfff0c8, { solid: false, glow: 0.24 }), {
    p: 2.6, n: 40, soft: true, wob: 0.05, cap: false, along: true,
    look: (t, i) => blend(blend(0xfff0c8, 0xd88468, smooth(-0.2, 0.7, Math.sin((i / 40) * TAU * 5 + t * 5.5)) * 0.8), 0xb0584c, smooth(0.75, 0, t) * 0.35),
  });
  for (const [x, y, z, long, tint] of [[10.75, 10.5, 0.85, 2.1, 0xfff0c8], [10.45, 10.7, 0.5, 1.5, 0xf0b898], [11.1, 10.75, 1.1, 1.3, 0xf8dcb0]] as const) tress(m, [x, y, z], long, 0.2, tint, { lean: [Math.sin(x * 9) * 0.2, 0, 0.15], glow: 0.3 });
  for (const z of [0.1, 1.45]) c.tube(m, Array.from({ length: 15 }, (_, i): P => [10.75 + Math.sin((i / 14) * TAU) * 1.22, 11.42 + Math.cos((i / 14) * TAU) * (i > 3 && i < 11 ? 0.62 : 0.47), z + Math.sin((i / 14) * TAU + 1) * 0.06]), 0.055, { tex: 'twist', tint: 0xb0503c, solid: false, cell: 99, glow: 0.3 }, { n: 5, caps: false });
  // A little wool still snagged on the spine below the peg.
  {
    const across: [number, number][] = [[-1.05, -0.7], [-1.04, -0.1], [-0.99, 0.02], [-0.72, 0.16], [-0.36, 0.11], [0, 0.09], [0.36, 0.11], [0.72, 0.16], [0.95, 0.02], [0.98, -0.1], [0.98, -0.6]];
    const lies = (u: number, v: number): P => {
      const z = 4.4 + u * 6,
        q = v * (across.length - 1),
        i = Math.min(across.length - 2, Math.floor(q)),
        [x, y] = [c.mix(across[i][0], across[i + 1][0], q - i), c.mix(across[i][1], across[i + 1][1], q - i)],
        thin = Math.min(1, Math.min(u, 1 - u) * 6),
        ragged = i === 0 || i === across.length - 2 ? (0.5 + 0.5 * Math.sin(u * 31)) * 0.9 * Math.abs(q - (across.length - 1) / 2) ** 2 * 0.05 : 0;
      return [spine + x, 13.2 + (y < 0 ? y : y * thin) + 0.012 + Math.sin(u * 44) * 0.02 * thin - ragged, z];
    };
    // Its top carries, a hand's breadth over the horn: what stood on the horn stood in it, and the small one was gone but for its knot.
    for (const top of [true, false])
      skin(m, 22, across.length - 1, lies, (u, v) => {
        const pale = smooth(0.33, 0.09, Math.hypot(u - 0.51, (v - 0.58) * 0.76)),
          lock = 0.5 + 0.5 * Math.sin(u * 44 + v * 3);
        return [blend(blend(0xd4a280, 0x945246, lock * 0.36), 0xfff8e4, pale), 0.22 + pale * 0.48];
      }, { tex: 'roving', solid: top && 'cloth' }, (_, v) => top === (v > 0.3 && v < 0.7));
  }
  // The roll has pulled a combful of loose ends off the near edge.
  for (let i = 0; i < 13; i++) {
    const x = spine - 0.92 + i * 0.15, z = 4.05 - 0.19 * Math.cos(i * 2.5);
    c.tube(m, [[x, 13.27, 4.74], [x + 0.05, 13.25, 4.46], [x - 0.02, 13.21, z]], (t) => 0.1 - 0.085 * t,
      wool(i % 3 ? 0xdbab8a : 0xbc866d, { solid: false, glow: 0.28, cell: 99 }), { n: 4, caps: false });
  }
  // The end of the peg is over the walk. The small one hangs clear of both the fleece and the hero's head in the approach view.
  const peg: Coat = { tex: 'plank', tint: 0x72402d, solid: 'wood', cell: 2 };
  m.box(12.72, 15.96, 7.1, 2.54, 0.16, 0.18, peg);
  for (const x of [11.52, 11.86, 11.95, 13.15]) m.box(x, 15.93, 7.1, 0.07, 0.22, 0.24, { ...peg, tint: 0xc28b48, solid: false });
  m.lamp(11.18, 14.7, 7.05, 0xffdfac, 3.8, 1.15);
  // Locks that hang free: from the parting, and drawn through the teeth.
  for (const [x, y, z, long, R, tint, lx, lz] of [
    [-9.6, 22.4, -9, 11, 0.8, 0xfff0dc, -1, -0.6], [-5.2, 23, -14, 9, 0.75, 0xf6dcc0, 0.4, 0], [8.2, 22.6, -13.6, 8.2, 0.8, 0xf2d2cc, 1, 0],
    [-9.4, 22.6, 14.8, 8.5, 0.75, 0xffe2b0, -1, 1], [0.5, 22.8, 17.2, 7.5, 0.7, 0xffe6bc, 0, 0.6], [-9.9, 21.8, -1.4, 7.5, 0.6, 0xffecd0, -1.4, 0], [9.9, 22.8, 6.4, 5.4, 0.5, 0xf6dcc0, 1, 0],
  ] as const) tress(m, [x, y, z], long, R, tint, { lean: [lx, 0, lz], glow: 0.36, tie: 0xb98a5c });

  /* And what lies round the outside, in waves. */
  const low: [P, P, number, string?, Parameters<typeof roll>[5]?, number?][] = [
    // Beside the door and over it: one comes in under them.
    [[-11.9, 1.98, -2.2], [-11.8, 1.98, 3.2], 2, 'ab', { glow: 0.42 }, 0xf8a47c],
    [[-12.4, 2, 10.4], [-8.2, 1.9, 11.2], 1.9, 'b'],
    [[-12.2, 5.6, 1.2], [-12, 5.4, 11.6], 1.65, 'ab', { glow: 0.46, tied: [0.22, 0.79], other: 0xffb450 }, 0xf0805c],
    // South west, two high.
    [[-10.8, 2.4, 13.4], [-10.9, 2.4, 18.2], 2.3, 'a'],
    [[-8.2, 2.3, 16.7], [0.6, 2.2, 17], 2.3, 'b'],
    [[2.4, 1.8, 17], [11.6, 1.8, 17.2], 1.8, 'a'],
    [[-10, 6.2, 17.4], [-1.6, 5.9, 17.4], 1.95, 'b'],
    // East, under the comb's back.
    [[11.2, 1.95, 3.4], [11.2, 1.95, 12.6], 1.95, 'ab'],
    // North, behind the teeth.
    [[-11.6, 2.9, -15], [-2.4, 2.8, -14.8], 2.9, 'b'],
    [[0.6, 2.6, -15.2], [11.4, 2.6, -15], 2.7, 'a'],
    [[-8.6, 7.4, -15.8], [2.6, 7.3, -15.6], 2.3, 'ab'],
  ];
  for (const [i, [a, b, R, ends, more, own]] of low.entries()) roll(m, a, b, R, own ?? blend(WOOL[(i * 5) % WOOL.length], a[2] < -9 ? 0xf09c90 : 0xffb058, a[2] < -9 ? 0.4 : 0.45), { ends: ends ?? 'ab', ...more });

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
  // What has worked loose of the rolls lies drawn up against the foot of each, and has filled the corner under it.
  // It is deep enough to be walked up on.
  const loose = wool(0xffd69c, { glow: 0.14 });
  for (const [a, b, h, out, lean] of [
    [[-10.9, 0, 3.4], [-10.9, 0, -2.4], 0.62, 1, 0.35], [[-8, 0, 9.75], [-12.5, 0, 9.05], 0.6, 0.95, 0.35], [[0.8, 0, 15.2], [-9.4, 0, 15], 0.66, 1.1, 0.4], [[10.2, 0, 15.9], [1.8, 0, 15.7], 0.55, 0.9, 0.35],
    [[10, 0, 12.8], [10, 0, 3.2], 0.6, 1, 0.35], [[-2, 0, -12.7], [-12, 0, -12.8], 0.75, 1.2, 0.5], [[6.6, 0, 1.15], [-1, 0, 1.15], 0.4, 0.7, 0.1],
  ] as [P, P, number, number, number][]) drift(m, a, b, h, out, loose, { dark: 0xc07c58, lean, n: Math.max(6, Math.round(c.dist(a, b) / 0.85)) });
  // So have the posts of the porch sunk into it.
  for (const [x, z] of [[5.2, 14.7], [5.2, 18.9], [10.3, 13.5]]) mound(m, x, 0, z, 0.44, 0.44, 0.34, 0.6, loose, { n: 12, dark: 0xb87858 });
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

  porch(m, r);

  /* Somebody works here. */
  ball(m, -3.4, 0, 12.6, 1.5, 0xd8a49c, [1.6, 0, 9.4]);
  // The crown of this one stands a hand above the square core.
  m.clip(-3.4, 2.66, 12.6, 0.46, 0.21, 0.46, 'cloth');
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
  c.clutter(m, 12, 7.6, -7.6, -1.2, ['basket'], { tint: 0xb39460, n: 2 });
  c.clutter(m, 2.7, 4.91, -4.42, 0.69, ['sack'], { tint: 0xbc8054, n: 1, wide: 0.36 });
  k.light(m, r, -0.2, 4.9, 0.4, { kind: 'post', yaw: 2.4 });
  k.light(m, r, 7.4, 7.6, 0.4, { kind: 'post', yaw: 2.4 });
  k.light(m, r, -5.4, 0, 11.4, { kind: 'post', yaw: 4 });
  k.light(m, r, out[0] - 2.6, out[1] + 4.4, 14.7, { kind: 'hang', power: 3 });

  /* The day, from high in the south west, close together so that the edge of it is soft. */
  for (const [x, z] of [[-24, 30], [-22, 33]]) m.lamp(x, 74, z, 0xffcf8c, 170, 6.5);

  r.mark('lint', -1.6, 11.2, 9.4);
  r.mark('tangle', spine - 0.2, 13.6, 7.1);
  for (const p of [[-12.6, 0, 5], [-9.2, 0, 1], [-10.6, 0, -2.6], [-12.4, 1.1, -5], [-5.2, 4.9, -5], [0.4, 4.9, -2.8], [5.5, 6.35, -3.4], [9.2, 7.6, -0.9], [10.3, 12.6, -1.3], [10.75, 11.85, 0.6], [spine, 13.2, 4], [spine, 13.2, 14.4], [9.3, 12, 18.6]] as P[]) r.mark('farthing', ...p);
  for (const [x, y, z] of [[-9, 0, 1], [-3, 0, 8], [1, 4.9, -1], [9, 7.6, -7]]) r.mark('nib', x, y, z);
}
