/**
 * What of the Old Kite isn't sail. That is flat, as paper and cloth on sticks are; all of this is made of something: eyes that were sewn on by
 * hand, a beak folded out of stiff waxed paper, the ball of red thread that everything is tied to, feet that hold on, bows and a key.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import type { V3 } from '../game/types';
import { bronzeMaterial } from './bronze';
import type { Ring } from './fight';
import { egg, hoop, hump, mixed, model, sheet, strand, tau, v3, type Slow } from './forms';
import type { Clay } from './treadler-head';

const { clamp, lerp, smoothstep } = T.MathUtils;
const plain = { tex: 'plain', cell: 99, solid: false } as const satisfies Coat,
  weave = { tex: 'stockinet', cell: 99, solid: false } as const satisfies Coat,
  sail = { tex: 'stormcloth', cell: 99, solid: false } as const satisfies Coat,
  paper = { tex: 'bone', cell: 99, solid: false } as const satisfies Coat,
  thread = { tex: 'twist', cell: 99, solid: false } as const satisfies Coat;
const SIDES = [1, -1] as const,
  UP = () => v3(0.01, 1, 0.01);

/** Where they are on its head, and how large: the same as the flat ones were. */
const EX = 0.62,
  EZ = 0.7,
  ER = 0.5;
/** Two of them; and the same two again underneath (`up` -1), for whoever has it overhead. */
export const eyes = (up: 1 | -1) =>
  function* (m: Clay): Slow {
    for (const s of SIDES) {
      const at = (a: number, r: number, y: number) => v3(s * EX + Math.cos(a * up) * r, up * y, EZ + Math.sin(a * up) * r),
        dome = (R: number, y: number, high: number, by = 0) => (u: number, v: number) => at(-u * tau, (1 - v) * R, y + high * Math.sqrt(Math.max(0, 1 - (1 - v) ** 2))).add(v3(0, 0, by)),
        n = up > 0 ? 1 : 0;
      // White cloth, a little full: there is wadding under it.
      yield* sheet(m, 24, 4, { ...weave, glow: 0.65 }, dome(ER, 0.02, 0.1), { uv: [1.5, 0.3], tint: (_, v) => mixed(0xb3a78e, 0xfffaf0, smoothstep(v, 0.02, 0.2)) });
      yield* sheet(m, 28, 6, plain, dome(0.315, 0.1, 0.1, 0.02), {
        tint: (u, v) => {
          const k = 1 - v;
          return mixed(mixed(mixed(0xe0a42a, 0xb8640e, smoothstep(k, 0.55, 0.9)), 0x40200c, smoothstep(k, 0.88, 1)), 0xffd860, 0.55 * hump(k - 0.62, 0.16) * (0.5 + 0.5 * Math.sin(u * tau * 14)));
        },
      });
      yield* sheet(m, 18, 4, plain, dome(0.16, 0.18, 0.07, 0.035), { tint: (_, v) => mixed(0x3a1c0a, 0x0b0c12, smoothstep(v, 0.05, 0.25)) });
      // The rim: a cord laid round, and sewn down over and over. Somebody was in a hurry towards the end.
      yield* hoop(m, v3(s * EX, up * 0.025, EZ), v3(0, 1, 0), ER, 0.036, thread, { n: 6, bits: 28 + n * 8, uv: [0.3, 7], tint: () => 0x3d4252 });
      const N = 21;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * tau + 0.05 * Math.sin(i * 5.1) + (i > 15 ? 0.06 : 0),
          lean = 0.07 + 0.05 * Math.sin(i * 3.3),
          l = 0.085 + 0.02 * Math.sin(i * 7);
        yield* strand(m, [at(a - lean, ER - l, 0.06), at(a, ER, 0.075), at(a + lean, ER + l, 0.012)], 0.0165, thread, { n: 4, bits: 4, out: UP, uv: [0.2, 0.3], tint: () => 0xf6e6b8 });
      }
    }
  };
/** The light in them. */
export const glints = (up: 1 | -1) =>
  function* (m: Clay): Slow {
    const lit = { ...plain, tint: 0xffffff, glow: 0.95 };
    for (const s of SIDES) {
      yield* egg(m, [s * EX - 0.085, up * 0.242, EZ + 0.105], [0.05, 0.022, 0.042], lit, { n: 8 });
      yield* egg(m, [s * EX + 0.1, up * 0.216, EZ - 0.06], [0.024, 0.014, 0.022], lit, { n: 6 });
    }
  };
/** Its lids, for when it sleeps: a patch folded over each, and the lashes are only what was left of the thread. */
export function* lids(m: Clay): Slow {
  for (const s of SIDES) {
    const at = (a: number, r: number, y: number) => v3(s * EX + Math.cos(a) * r, y, EZ + Math.sin(a) * r);
    yield* sheet(m, 24, 5, sail, (u, v) => at(-u * tau, (1 - v) * 0.53, 0.05 + 0.26 * Math.sqrt(Math.max(0, 1 - (1 - v) ** 2)) + 0.012 * Math.sin((1 - v) * Math.sin(u * tau) * 16)), { uv: [0.7, 0.3], tint: (u, v) => mixed(0x9db0c6, 0x6d7d94, 0.5 + 0.5 * Math.sin((1 - v) * Math.sin(-u * tau) * 16)) });
    const lash = (k: number) => v3(s * EX + k * 0.44, 0.075 + 0.22 * Math.sqrt(Math.max(0, 1 - k * k * 0.98)), EZ + 0.13 + 0.17 * (1 - k * k));
    yield* strand(m, [-1, -0.6, -0.2, 0.2, 0.6, 1].map(lash), (t) => 0.03 * (0.5 + Math.sin(t * Math.PI) * 0.6), { ...thread, tint: 0x1c1f29 }, { n: 5, bits: 12, out: UP });
    for (const k of [-0.7, -0.25, 0.2, 0.65]) yield* strand(m, [lash(k), lash(k).add(v3(k * 0.05, 0.02, 0.09)), lash(k).add(v3(k * 0.1, -0.03, 0.17))], (t) => 0.018 * (1.1 - t), { ...thread, tint: 0x1c1f29 }, { n: 4, bits: 4, out: UP });
  }
}

/** Folded: along the top there is a crease, and each half is as thick as the paper is. A hook at the end of it. */
export function* beak(m: Clay): Slow {
  const along = (t: number) => ({ y: -0.36 * t ** 2.6 + 0.02 * Math.sin(t * Math.PI), z: 1.5 + 1.8 * t - 0.05 * t ** 8 }),
    wide = (t: number) => 0.45 * Math.max(0, 1 - t ** 1.7) ** 0.75 + 0.012,
    high = (t: number) => 0.32 * Math.max(0, 1 - t ** 2.2) ** 0.8 + 0.02,
    // From the crease to the edge, round under it, and back in.
    half: [number, number, number][] = [[0, 1, 0], [0.05, 0.985, 0], [0.4, 0.8, 0], [0.78, 0.42, 0], [1, 0.04, 0], [0.98, 0.0, -0.045], [0.8, 0.12, -0.05], [0, 0.5, -0.05]],
    horn = (t: number) => mixed(mixed(mixed(0xb87422, 0xcf923a, hump(t - 0.35, 0.2)), 0x4a2614, 0.9 * smoothstep(t, 0.66, 1)), 0xffe0a4, 0.35 * hump(t - 0.6, 0.022));
  for (const s of SIDES) {
    // Every fold of it has its own light: it is paper.
    for (let i = 0; i < half.length - 1; i++) {
      const p = (t: number, j: number) => {
        const { y, z } = along(t),
          k0 = clamp(j - i, 0, 1),
          [x, k, d] = half[i].map((h, n) => lerp(h, half[i + 1][n], k0));
        return v3(s * x * wide(t), y + k * high(t) + d * (1 - 0.6 * t), z);
      };
      yield* sheet(m, 1, 22, paper, (u, v) => p(v, s > 0 ? i + 1 - u : i + u), {
        uv: (u, v) => [half[i + (s > 0 ? 1 - u : u)][0] * wide(v) * 0.8 * s + 0.4, v * 1.3],
        tint: (u, v) => {
          const j = s > 0 ? i + 1 - u : i + u;
          return i > 4 ? mixed(0x8a4a24, 0x5a2a16, v) : mixed(horn(v), j < 1.01 ? 0xffeab8 : j > 3.99 ? 0x7e4418 : j > 1.99 && j < 2.01 ? 0xe8b468 : horn(v), j < 1.01 ? 0.75 : j > 3.99 ? 0.6 : 0.25);
        },
      });
    }
    // What it breathes by: a slit, cut from inside.
    const nose = (t: number, d = 0) => v3(s * 0.6 * wide(t), along(t).y + (0.62 + d) * high(t) + 0.012, along(t).z);
    yield* strand(m, [nose(0.2), nose(0.27, 0.07), nose(0.35, 0.02)], (t) => 0.03 * Math.sin(Math.PI * clamp(t, 0.05, 0.95)), { ...plain, tint: 0x3a1a0e }, { n: 5, bits: 6, flat: 0.5, out: () => v3(s, 0.8, 0) });
    // The lower half, a little shorter, and the two don't quite shut.
    const under = (t: number, x: number, k: number) => v3(s * x * wide(t * 0.96) * 0.82, along(t * 0.9).y - 0.075 - k * 0.17 * Math.max(0, 1 - t ** 1.6) ** 0.8 - 0.03 * t, lerp(1.52, 3.02, t));
    for (const [a, b, c] of [[[0, 0], [1, 0], 0x8a3020], [[1, 0], [0.62, 0.72], 0xa06820], [[0.62, 0.72], [0, 1], 0x7a4a18]] as const)
      yield* sheet(m, 1, 14, paper, (u, v) => { const k = s > 0 ? 1 - u : u; return under(v, lerp(a[0], b[0], k), lerp(a[1], b[1], k)); }, { tint: (_, v) => mixed(c, 0x5a3018, 0.8 * smoothstep(v, 0.7, 1)), uv: [0.2, 1.1] });
    // Sewn to the sail with seven long stitches, which is all that it takes.
    for (let i = 0; i < 4; i++) {
      const x = 0.08 + i * 0.115;
      yield* strand(m, [v3(s * x, 0.015, 1.36 + i * 0.012), v3(s * x * 1.01, along(0).y + high(0) * (1 - x * 1.75) + 0.03, 1.5), v3(s * x * 1.01, along(0.06).y + high(0.06) * (1 - x * 1.75) + 0.012, 1.62)], 0.017, thread, { n: 4, bits: 6, out: UP, uv: [0.2, 0.4], tint: () => 0x3d4252 });
    }
  }
}
/** Red thread, round and round itself, over the place where the spars cross. Two ends of it are left. */
export function* ball(m: Clay): Slow {
  const c = v3(0, 0.29, 0.1),
    R = [0.44, 0.31, 0.44] as const,
    red = (k: number) => mixed(0x8c1f1a, 0xe24a34, k);
  yield* egg(m, c.toArray(), [...R], thread, { n: 18, uv: [2, 1], tint: (d) => red(0.25 + 0.4 * d.y) });
  // Four lays of it, each across the last, side by side.
  for (const [x, y, z, n] of [[1, 0.25, 0.2, 5], [0.2, 0.35, 1, 5], [0.75, 0.9, -0.6, 3], [-0.7, 0.5, -0.7, 3]]) {
    const up = v3(x, y, z).normalize(),
      s = up.clone().cross(v3(0.3, 0, 1)).normalize(),
      q = up.clone().cross(s);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 0.17,
        r = Math.sqrt(1 - off * off);
      yield* strand(m, Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * tau; return up.clone().multiplyScalar(off).addScaledVector(s, Math.cos(a) * r).addScaledVector(q, Math.sin(a) * r).multiply(v3(R[0] + 0.022, R[1] + 0.022, R[2] + 0.022)).add(c); }), 0.043, thread, { n: 5, bits: 24, closed: true, out: (t) => up.clone().multiplyScalar(0.6).add(v3(0, 0.01, 0)).addScaledVector(s, Math.cos(t * tau)).addScaledVector(q, Math.sin(t * tau)), uv: [0.3, 5], tint: (_, u) => red(0.62 + 0.3 * Math.sin(i * 2.4 + x * 5) + 0.12 * Math.sin(u * tau)) });
    }
  }
  // Down round both spars, so that one sees what it holds.
  for (const z of [-0.36, 0.56]) yield* hoop(m, v3(0, 0.05, z), v3(0, 0, 1), 0.15, 0.04, { ...thread, tint: red(0.7) }, { n: 5, bits: 14, uv: [0.3, 2] });
  for (const [x, z, l] of [[0.42, 0.28, 0.6], [0.3, -0.24, 0.45]]) yield* strand(m, [v3(x * 0.8, 0.34, z), v3(x + 0.12, 0.22, z * 1.2), v3(x + 0.2 + l * 0.4, 0.09, z * 1.5), v3(x + 0.2 + l, 0.08, z * 1.2)], (t) => 0.038 + 0.03 * smoothstep(t, 0.9, 1), thread, { n: 5, bits: 9, out: UP, uv: [0.3, 2], tint: () => red(0.8) });
}
/** Two feet, and each has hold of something that isn't there any more: three toes round it from in front and one from behind. */
export function* feet(m: Clay): Slow {
  const IRON = 0x3a3f4c,
    WORN = 0x69707e;
  for (const s of SIDES) {
    const ankle = v3(s * 0.7, -0.86, -0.36);
    yield* strand(m, [v3(s * 0.605, -0.02, -0.605), v3(s * 0.608, -0.12, -0.61), v3(s * 0.69, -0.32, -0.69), v3(s * 0.73, -0.62, -0.56), ankle], (t) => 0.13 - 0.05 * t + 0.03 * hump(t - 1, 0.12), plain, { n: 8, bits: 10, tint: (t) => mixed(IRON, WORN, 0.3 * Math.sin(t * 44) ** 2) });
    // Bound on, as everything here is.
    for (const t of [0.1, 0.18, 0.26]) yield* hoop(m, v3(s * (0.62 + t * 0.25), -0.02 - t * 0.9, -0.62 - t * 0.2), v3(s * 0.2, -1, -0.2), 0.13, 0.03, { ...thread, tint: 0xe8dcc0 }, { n: 5, bits: 14, uv: [0.3, 2] });
    yield* egg(m, ankle.toArray(), [0.13, 0.12, 0.14], { ...plain, tint: IRON }, { n: 10 });
    const toe = function* (pts: V3[], fat: number): Slow {
      yield* strand(m, pts, (t) => fat * (1 - 0.35 * t) * (1 + 0.28 * hump(t - 0.36, 0.09) + 0.24 * hump(t - 0.68, 0.07)), plain, { n: 7, bits: 14, tint: (t) => mixed(IRON, WORN, 0.75 * (hump(t - 0.36, 0.09) + hump(t - 0.68, 0.07))) });
      const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]],
        on = b.clone().sub(a).normalize(),
        inward = v3(s * 0.7, -1.2, -0.3).sub(b).normalize();
      yield* strand(m, [b.clone().addScaledVector(on, -0.04), b.clone().addScaledVector(on, 0.1).addScaledVector(inward, 0.03), b.clone().addScaledVector(on, 0.15).addScaledVector(inward, 0.13)], (t) => fat * 0.8 * (1 - t) ** 0.7, { ...plain }, { n: 6, bits: 7, tint: (t) => mixed(0x22242c, 0xa89a80, t) });
    };
    for (const j of [-1, 0, 1]) {
      const p = (out: number, y: number, z: number) => ankle.clone().add(v3(j * out, y, z));
      yield* toe([p(0.04, 0, 0.06), p(0.2, 0.02, 0.3), p(0.31, -0.2, 0.5 - 0.06 * j * j), p(0.27, -0.42, 0.42 - 0.05 * j * j)], 0.072);
    }
    yield* toe([ankle.clone().add(v3(0, 0, -0.06)), ankle.clone().add(v3(0, -0.02, -0.25)), ankle.clone().add(v3(0, -0.22, -0.34)), ankle.clone().add(v3(0, -0.4, -0.22))], 0.078);
  }
}
/** A bow out of a strip of cloth: two loops, a band round the middle, and its two ends trailing. */
export const bow = (tint: number, w: number, seed: number) =>
  function* (m: Clay): Slow {
    const dark = mixed(tint, 0x2a1420, 0.55),
      pale = mixed(tint, 0xffffff, 0.3),
      // Hemmed, and darker where it is gathered.
      dye = (x: number, v: number) => mixed(mixed(dark, tint, smoothstep(x, 0.05, 0.45)), pale, 0.6 * hump(Math.abs(v - 0.5) - 0.45, 0.05));
    for (const s of SIDES) {
      yield* sheet(m, 14, 5, weave, (u, v) => {
        const a = u * Math.PI * 2 - Math.PI,
          // Out along the front, and back behind: a loop seen from its side is a drop.
          x = (0.5 + 0.5 * Math.cos(a)) ** 0.75,
          tall = 0.11 + 0.3 * smoothstep(x, 0, 0.85),
          k = v * 2 - 1,
          z = Math.sin(a) * (0.03 + 0.12 * Math.sin(x * Math.PI * 0.8)),
          crease = 0.035 * Math.sin(k * 5 + seed + s) * (1 - x) ** 0.6;
        return v3(s * x * w, k * tall * (1 + 0.1 * Math.sin(seed * 3 + s)) + 0.06 * x * s * Math.sin(seed * 2.1) - 0.05 * x * x, z + crease);
      }, { uv: [1.2, 0.35], tint: (u, v) => dye(0.5 + 0.5 * Math.cos(u * tau - Math.PI), v) });
      yield* sheet(m, 8, 3, weave, (u, v) => {
        const k = v * 2 - 1,
          // Cut to a notch.
          t = u * (1 + 0.16 * Math.abs(k) * u);
        return v3(s * (0.05 + 0.3 * t + 0.04 * Math.sin(t * 5 + seed)) + k * 0.13 * (0.5 + t * 0.5), -0.04 - 0.12 * t * t + 0.05 * Math.sin(t * 6 + seed + s), -0.06 - 0.52 * t);
      }, { uv: [0.7, 0.25], tint: (u, v) => dye(0.1 + u, v) });
    }
    yield* egg(m, [0, 0, 0], [0.105, 0.135, 0.12], { ...weave }, { n: 10, uv: [0.5, 0.3], tint: (d) => mixed(tint, dark, 0.5 + 0.5 * Math.sin(Math.atan2(d.y, d.z) * 1 + d.x * 14)) });
  };
/** Lying down, its bow towards the string: a ring that was cast round, a turned shaft, and two teeth. */
function* key(m: Clay): Slow {
  const GOLD = 0xbe8428,
    BRIGHT = 0xe8b860,
    y = 0.14,
    worn = (k: number) => mixed(mixed(GOLD, 0x6a4214, 0.5 - k), BRIGHT, k);
  yield* hoop(m, v3(0, y, 0.75), v3(0, 1, 0), 0.4, 0.115, plain, { n: 10, bits: 34, flat: 0.95, tint: (t, u) => worn(0.35 + 0.35 * Math.sin(u * tau) + 0.2 * Math.sin(t * tau * 2)) });
  yield* strand(m, [0.36, 0, -0.35, -0.7, -1.08].map((z) => v3(0, y, z)), (t) => 0.088 + 0.055 * (hump(t - 0.05, 0.035) + hump(t - 0.17, 0.03)) + 0.03 * (hump(t - 0.24, 0.02) + hump(t - 0.96, 0.03)), plain, { n: 12, bits: 44, tint: (t, u) => worn(0.3 + 0.3 * Math.sin(u * tau) + 0.4 * (hump(t - 0.05, 0.03) + hump(t - 0.17, 0.03))) });
  yield* egg(m, [0, y, -1.09], [0.095, 0.095, 0.05], { ...plain, tint: GOLD }, { n: 10 });
  // The teeth: a slab each, with its edges rubbed off, and a ward cut in the longer one.
  const slab = function* (x0: number, x1: number, z: number, d: number): Slow {
    // Along it: closed, round the edge, and as thick as it is all the way.
    const rows: [number, number][] = [[x0, 0], [x0, 0.9], [x1 - 0.13, 1], [x1 - 0.022, 1], [x1, 0.84], [x1, 0]],
      box = (c: number) => Math.sign(c) * Math.abs(c) ** 0.3;
    yield* sheet(m, 16, 5, plain, (u, v) => {
      const i = Math.min(4, Math.floor(v * 5)),
        k = v * 5 - i,
        a = u * tau;
      return v3(lerp(rows[i][0], rows[i + 1][0], k), y + box(Math.sin(a)) * 0.082 * lerp(rows[i][1], rows[i + 1][1], k), z - box(Math.cos(a)) * d * lerp(rows[i][1], rows[i + 1][1], k));
    }, { tint: (_, v) => worn(0.15 + 0.7 * smoothstep(v, 0.6, 0.85)) });
  };
  yield* slab(0.04, 0.48, -0.92, 0.085);
  yield* slab(0.04, 0.4, -0.64, 0.085);
}
function* tied(m: Clay): Slow {
  for (const [z, r] of [[1.12, 0.17], [1.17, 0.165]]) yield* hoop(m, v3(z === 1.12 ? 0.03 : -0.04, 0.14, z), v3(1, 0, z === 1.12 ? 0.25 : -0.2), r, 0.032, { ...thread, tint: 0xe8dcc0 }, { n: 5, bits: 16, uv: [0.3, 2] });
}
export async function keyOf(ring: Pick<Ring, 'm' | 'breath'>) {
  const part = await model(ring, key),
    string = await model(ring, tied);
  part.node.traverse((o) => {
    const mesh = o as T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
    if (mesh.isMesh) mesh.material = bronzeMaterial(part.skin, null);
  });
  string.node.position.set(0, 0, 0);
  part.node.add(string.node);
  return part;
}
