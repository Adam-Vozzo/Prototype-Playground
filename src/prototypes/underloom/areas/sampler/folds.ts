/**
 * The Sampler as it is dreamt, before the waking: no yard to test things in but what a sampler is made of. Its slabs are folded linen hung up
 * by its corners, its signs are worked cloth, and nothing is counted or named. What can be stood on stays exactly where it is in the yard.
 */
import type { Coat, Mason, P } from '../mason';
import { random } from '../../look/paint';
import { panelUv, type Panel } from './cloth';

const dreams = new WeakSet<Mason>();
/** Build in the dream's manner from now on. The pieces of kit.ts ask `dreaming`. */
export const dream = (m: Mason) => void dreams.add(m);
export const dreaming = (m: Mason) => dreams.has(m);

/** Mostly linen, now and then something that has been in the dye. */
const dyes = [0xfff6e8, 0xf4e8d6, 0xe8dfe4, 0xfff0da, 0xf2e6da, 0xc2d2ca, 0xfaeee0, 0xdcb0ae];
/** How the fold of one layer swells: height, how far out, which way it faces. */
const swell = [[0, -1, -0.85], [0.24, -0.12, -0.35], [0.7, 0, 0.2], [1, -0.55, 0.9]];

/** A pile of folded linen as big as a slab: (x, top, z) is the middle of its upper face. */
export function bale(m: Mason, x: number, top: number, z: number, w: number, d: number, h: number, cell = 3) {
  const r = random(Math.abs(Math.round(x * 31 + z * 17 + top * 7)) + 3),
    n = Math.max(1, Math.min(6, Math.round(h / 0.85))),
    t = h / n,
    soft = Math.min(0.5, t * 0.55, w * 0.16, d * 0.16);
  // To touch it is the slab it always was.
  m.clip(x, top - h, z, w, h, d, 'cloth');
  /** Once round it at a height, `out` metres outside the slab, the corners taken off. */
  const ring = (y: number, out: number, dx: number, dz: number): P[] => {
    const a = w / 2 + out,
      b = d / 2 + out,
      c = soft * 1.3;
    return ([[-a + c, b], [a - c, b], [a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b], [-a, -b + c], [-a, b - c]] as const).map(([p, q]): P => [x + p + dx, y, z + q + dz]);
  };
  for (let k = 0; k < n; k++) {
    const y0 = top - h + k * t,
      last = k === n - 1,
      // Nobody folds two the same size; but the top one ends where the slab does.
      short = last ? 0 : -r() * soft * 0.7,
      [dx, dz] = last ? [0, 0] : [(r() - 0.5) * soft * 0.6, (r() - 0.5) * soft * 0.6],
      coat: Coat = { tex: 'cloth', tint: dyes[Math.floor(r() * dyes.length)], uv: 1.5, cell: Math.max(4, cell), solid: false };
    for (let i = 1; i < swell.length; i++) {
      const [[f0, o0, n0], [f1, o1, n1]] = [swell[i - 1], swell[i]],
        end = last && i === swell.length - 1,
        lo = ring(y0 + f0 * t, o0 * soft + short, dx, dz),
        hi = ring(y0 + f1 * t, (end ? -0.06 : o1 * soft) + short, dx, dz);
      for (let s = 0; s < 8; s++) {
        const e = (s + 1) % 8,
          [ex, ez] = [lo[e][0] - lo[s][0], lo[e][2] - lo[s][2]],
          long = Math.hypot(ex, ez) || 1,
          nor = (up: number): P => [-ez / long, up, ex / long].map((v) => v / Math.hypot(1, up)) as P;
        m.quad(lo[s], lo[e], hi[e], hi[s], coat, undefined, { nor: [nor(n0), nor(n0), nor(n1), nor(n1)], ...folded(n0, end ? 0 : n1, coat.tint!) });
      }
    }
    if (last) break;
    // Closed on top, for whoever looks in between two.
    const lid = ring(y0 + t, swell[3][1] * soft + short, dx, dz),
      in_ = ring(y0 + t + 0.02, -soft * 2.4, 0, 0);
    for (let s = 0; s < 8; s++) m.quad(lid[s], lid[(s + 1) % 8], in_[(s + 1) % 8], in_[s], { ...coat, tint: dim(coat.tint!, 0.7), glow: 0.16 });
  }
  const lid = ring(top, -0.06, 0, 0),
    linen: Coat = { tex: 'cloth', tint: 0xfff6e8, uv: 1.5, cell, solid: false, glow: 0.18 };
  m.quad(lid[7], lid[2], lid[3], lid[6], linen);
  m.quad(lid[0], lid[1], lid[2], lid[7], linen);
  m.quad(lid[6], lid[3], lid[4], lid[5], linen);
  const under = ring(top - h, -soft, 0, 0);
  m.poly([...under].reverse(), { ...linen, tint: 0xb4abb4, cell: 9 });
  hem(m, x, top + 0.014, z, w, d, r);
}
/** A fold is darkest where it goes in under the next, and the white comes at the rest of it from everywhere. */
function folded(n0: number, n1: number, tint: number) {
  const deep = (up: number) => up < -0.6 || up > 0.6,
    two = <A>(of: (up: number) => A) => [of(n0), of(n0), of(n1), of(n1)];
  return { tint: two((up) => dim(tint, up < -0.6 ? 0.6 : deep(up) ? 0.8 : 1)), glow: two((up) => (deep(up) ? 0.16 : 0.34)) };
}
/** Folds laid over a wall that is there already: from a to b, left to right as one looks at it, `h` high. */
export function pleats(m: Mason, a: P, b: P, h: number, out: number, seed: number) {
  const r = random(seed),
    n = Math.max(1, Math.round(h / 1.1)),
    t = h / n,
    [ex, ez] = [b[0] - a[0], b[2] - a[2]],
    long = Math.hypot(ex, ez),
    [ox, oz] = [-ez / long, ex / long];
  for (let k = 0; k < n; k++) {
    const coat: Coat = { tex: 'cloth', tint: dyes[Math.floor(r() * dyes.length)], uv: 1.5, cell: 4, solid: false };
    for (let i = 1; i < swell.length; i++) {
      const p = (e: P, j: number): P => [e[0] + ox * out * (1 + swell[j][1] * 0.9), a[1] + (k + swell[j][0]) * t, e[2] + oz * out * (1 + swell[j][1] * 0.9)],
        nor = (j: number): P => [ox, swell[j][2], oz].map((v) => v / Math.hypot(1, swell[j][2])) as P,
        [lo, hi] = [i - 1, i];
      m.quad(p(a, lo), p(b, lo), p(b, hi), p(a, hi), coat, undefined, { nor: [nor(lo), nor(lo), nor(hi), nor(hi)], ...folded(swell[lo][2], swell[hi][2], coat.tint!) });
    }
  }
}
/** Running stitch round the edge, as wide as suits the cloth. */
function hem(m: Mason, x: number, y: number, z: number, w: number, d: number, r: () => number) {
  const small = Math.min(w, d),
    inset = Math.min(0.9, small * 0.12),
    long = Math.min(0.9, Math.max(0.26, small * 0.07)),
    wide = long * 0.16,
    c: Coat = { tex: 'sm-twist', tint: r() < 0.5 ? 0xa8505c : 0x6f9a92, uv: 1, cell: 9, solid: false };
  for (const [ax, az, run, across] of [[1, 0, w, d], [0, 1, d, w]])
    for (const s of [-1, 1]) {
      const n = Math.floor((run - inset * 2) / (long * 1.7)),
        off = s * (across / 2 - inset);
      for (let i = 0; i < n; i++) {
        const at = (i - (n - 1) / 2) * long * 1.7,
          p = (u: number, v: number): P => [x + ax * (at + u) + az * (off + v), y, z + az * (at + u) + ax * (off + v)];
        const q: [P, P, P, P] = [p(-long / 2, wide), p(long / 2, wide), p(long / 2, -wide), p(-long / 2, -wide)];
        if (az) q.reverse();
        m.quad(...q, c);
      }
    }
}
const dim = (c: number, k: number) => (((c >> 16) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);

/** What a pile hangs by: a thread looped through each corner and a lead weight to keep it from turning, and up into the white. */
export function slung(m: Mason, pts: P[], to: number) {
  for (const [x, y, z] of pts) {
    m.lathe(x, y - 0.02, z, [[0, 0.17], [0.07, 0.24], [0.2, 0.26], [0.34, 0.16], [0.42, 0.06]], 7, { tex: 'sm-twist', tint: 0xb8606a, uv: 0.5, cell: 9, solid: false });
    m.bar([x, y + 0.3, z], [x, to, z], 0.045, { tint: 0x4d4758, cell: 40, solid: false }, 3);
  }
}

/**
 * A sampler hung in the air to be flown past: nothing to it but cloth, sagging from three threads, and a fringe where nobody has hemmed it yet.
 * (x, y, z) is the middle of its lower edge; it is 1.4 times as tall as wide.
 */
export function worked(m: Mason, panel: Panel, x: number, y: number, z: number, w: number, yaw: number, up = 110) {
  const h = w * (92 / 66),
    [nu, nv] = [10, 8],
    uv = panelUv(panel),
    r = random(Math.round(x * 13 + z * 7) + 900),
    turn = r() * 6,
    // Hangs in three swags from its threads, and hangs straighter the further down.
    p = (u: number, v: number): P => {
      const s = u - 0.5,
        high = v ** 3;
      return [
        s * w * (1 - 0.03 * (1 - v)),
        v * h - high * 0.055 * w * Math.sin(u * Math.PI * 2) ** 2,
        (Math.sin(u * 9.4 + turn) * 0.028 * (0.35 + v * 0.9) + Math.sin(v * 3 + u * 2 + turn) * 0.05 + Math.sin(u * 21 + turn) * 0.008) * w,
      ];
    };
  m.at(x, y, z, yaw, () => {
    const cloth: Coat = { tex: 'sm-samplers', double: true, cell: 99, solid: false },
      nor = (u: number, v: number): P => {
        const [a, b, c, d] = [p(u - 0.02, v), p(u + 0.02, v), p(u, v - 0.02), p(u, v + 0.02)],
          [ax, ay, az] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          [bx, by, bz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
          q = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx],
          l = Math.hypot(...q);
        return q.map((k) => k / l) as P;
      },
      map = (u: number, v: number): [number, number] => [uv[0][0] + (uv[2][0] - uv[0][0]) * u, uv[0][1] + (uv[2][1] - uv[0][1]) * v];
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv] as const),
          [a, b, e, f] = c.map(([u, v]) => p(u, v));
        m.quad(a, b, e, f, cloth, c.map(([u, v]) => map(u, v)), { nor: c.map(([u, v]) => nor(u, v)) });
      }
    for (let i = 0; i < nu; i++) {
      const [a, b] = [p(i / nu, 0), p((i + 1) / nu, 0)],
        f = w * 0.07;
      m.quad([a[0], a[1] - f, a[2]], [b[0], b[1] - f, b[2]], [b[0], b[1] + 0.05, b[2]], [a[0], a[1] + 0.05, a[2]], { tex: 'fringe', tint: 0xe6dccb, solid: false, cell: 99 }, [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]]);
    }
    for (const u of [0, 0.5, 1]) {
      const [a, b, c] = p(u, 1);
      m.bar([a, b - 0.1, c], [a, up - y, c], 0.05, { tint: 0x4d4758, solid: false, cell: 60 }, 3);
      m.lathe(a, b - 0.12, c, [[0, 0.05], [0.1, 0.2], [0.24, 0.2], [0.36, 0.05]], 6, { tex: 'sm-twist', tint: 0xb8606a, uv: 0.5, solid: false, cell: 9 });
    }
  });
}
/** A lead weight on its thread: what keeps the long threads of such a place from drifting. */
export function weight(m: Mason, x: number, y: number, z: number, s: number, up = 110) {
  m.lathe(x, y, z, [[0, 0.5 * s], [0.12 * s, 0.62 * s], [1.1 * s, 0.4 * s], [1.3 * s, 0.24 * s], [1.36 * s, 0.1 * s], [1.6 * s, 0.1 * s]], 9, { tex: 'verdigris', tint: 0x9fb3ac, uv: 2, solid: false, cell: 4 });
  m.bar([x, y + 1.55 * s, z], [x, up, z], 0.045, { tint: 0x4d4758, solid: false, cell: 60 }, 3);
}
/** A bobbin hung up by its middle, thread and all. */
export function spool(m: Mason, x: number, y: number, z: number, s: number, dye: number, up = 110) {
  const wood: Coat = { tex: 'plank', tint: 0xb59c86, uv: 2, solid: false, cell: 4 };
  m.lathe(x, y, z, [[0, 0.95 * s], [0.18 * s, s], [0.3 * s, 0.9 * s], [0.42 * s, 0.4 * s]], 12, wood);
  m.lathe(x, y + 0.38 * s, z, [[0, 0.62 * s], [0.5 * s, 0.86 * s], [1.3 * s, 0.9 * s], [2 * s, 0.66 * s]], 12, { tex: 'sm-twist', tint: dye, uv: 0.7, solid: false, cell: 4 }, false);
  m.lathe(x, y + 2.3 * s, z, [[0, 0.4 * s], [0.12 * s, 0.9 * s], [0.24 * s, s], [0.42 * s, 0.95 * s]], 12, wood);
  m.bar([x, y + 2.7 * s, z], [x, up, z], 0.05, { tint: 0x4d4758, solid: false, cell: 60 }, 3);
}
