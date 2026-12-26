/**
 * Old Pike himself: nine metres. A head of bare bone, worn and mended and hung with other people's hooks; behind the gill covers a body nearly as black
 * as the bottom of his pool; fins of skin, torn between their spines. The one loud thing about him is inside: when he opens his mouth he is red
 * to the gills, and that is where to strike.
 *
 * The head's own frame: it begins at z 0 behind the eyes and goes out along +z, the jaws hang from the same place. The body lies along -z from there and
 * is bent afterwards along `line`, so whatever is modelled at -z s goes wherever his back is s metres behind his head.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import type { V3 } from '../game/types';
import { Glows } from '../look/glow';
import { clamp, damp, type Ring } from './fight';
import { hump, mixed, model, sheet, strand, tau, v3, type Slow } from './forms';
import type { Clay } from './clay';

const { lerp, smoothstep } = T.MathUtils;
const bone = { tex: 'bone', cell: 99, solid: false } as const satisfies Coat,
  hide = { tex: 'bone', cell: 99, solid: false } as const satisfies Coat,
  plain = { tex: 'plain', cell: 99, solid: false } as const satisfies Coat,
  flesh = { tex: 'plain', cell: 99, solid: false, glow: 0.85 } as const satisfies Coat,
  lit = { tex: 'plain', cell: 99, solid: false, glow: 0.55 } as const satisfies Coat;
const BONE = 0xf2e8cc,
  STAIN = 0x8e8058,
  SEAM = 0x3a3224,
  BACK = 0x141a16,
  FLANK = 0x2e3626,
  SPOT = 0x8c9468,
  BELLY = 0xb4aa88,
  SCAR = 0x9a9680,
  SPINE = 0xc8bc98,
  WEB = 0x4a4030,
  HEM = 0x8a7a58,
  RED = 0xe80a00,
  DEEP = 0x6c0200;
/** Joints of its back, and how far between them. */
export const N = 9,
  SEG = 0.9;
/** Places along his back that are worked out for each picture: so many to a metre, and as far as his tail goes. */
const FINE = 30,
  PLACES = 9 * FINE;
const SIDES = [1, -1] as const;
/** Always the same roughness. */
const rough = (a: number, b: number) => 0.5 + 0.25 * Math.sin(a * 3.7 + 2.1 * Math.sin(b * 2.9)) + 0.25 * Math.sin(b * 5.3 + 1.7 * Math.sin(a * 4.1));
/** A line of numbers, and what is between them. */
const along = (table: readonly (readonly number[])[], x: number) => {
  let i = 0;
  while (i < table.length - 2 && x > table[i + 1][0]) i++;
  const k = clamp((x - table[i][0]) / (table[i + 1][0] - table[i][0]));
  return table[i].map((q, n) => lerp(q, table[i + 1][n], n ? k * k * (3 - 2 * k) * 0.5 + k * 0.5 : k));
};

/* ---------- the head ---------- */
/** Along a jaw: how wide, how high. The top one is flat, the bottom one longer. */
const BILL = [[-0.05, 0.57, 0.56], [0.5, 0.52, 0.42], [1.2, 0.4, 0.24], [1.9, 0.36, 0.15], [2.12, 0.27, 0.1], [2.2, 0.16, 0.05]];
const LONG = { 1: 1, '-1': 1.08 } as const;
/** Where his eyes are, and the way each looks. The left one has been finished with for years. */
const EYE = (s: number) => v3(s * 0.385, 0.28, 0.45),
  LOOK = (s: number) => v3(s * 0.8, 0.28, 0.53).normalize();
/** The bone of a jaw: its plates, its pits, and a rim for the teeth to stand in. */
const jawOf = (up: 1 | -1) =>
  function* (m: Clay): Slow {
    const at = (u: number, v: number) => {
        const t = (up > 0 ? u : 1 - u) * Math.PI,
          z = lerp(-0.05, 2.2, v ** 0.9),
          [, w, h] = along(BILL, z),
          c = Math.cos(t),
          s = Math.sin(t),
          shut = v > 0.94 ? Math.sqrt(Math.max(0, 1 - ((v - 0.94) / 0.06) ** 2)) : 1,
          p = v3(c * w, up * s * h, z * LONG[up]);
        // Worn hollow between the ridges; a keel down the middle of the top, and a brow over each eye.
        let out = 0.03 * (rough(c * 3, z * 2.2) - 0.5) - 0.03 * hump(Math.abs(c) - 0.5, 0.16) * smoothstep(z, 0.6, 1.1);
        if (up > 0) {
          out += 0.05 * hump(c, 0.13) * smoothstep(z, -0.05, 0.5) * (1 - smoothstep(z, 1.3, 2));
          for (const e of SIDES) {
            const d = p.distanceTo(EYE(e));
            out -= 0.13 * hump(d, 0.15);
            // The brow comes down over the front of the eye. He has never been pleased.
            out += 0.13 * hump(p.x - e * 0.32, 0.12) * hump(z - 0.5, 0.26) * smoothstep(p.y, 0.3, 0.42);
          }
        }
        const rim = hump(s, 0.12) * 0.035;
        return p.add(v3(c * (out + rim), up * s * out, 0)).multiply(v3(shut, shut, 1));
      },
      seams = [0.28, 0.86, 1.46];
    yield* sheet(m, 28, 34, bone, at, {
      uv: [0.9, 1.2],
      tint: (u, v) => {
        const p = at(u, v),
          z = p.z,
          side = Math.abs(Math.cos(u * Math.PI));
        let k = 0.75 * rough(p.x * 4 + 7, z * 3.1) * (up > 0 ? 0.8 : 1) - 0.1;
        // Between the plates, and a crack that has been open since a boat.
        for (const [i, q] of seams.entries()) k += 0.9 * hump(z - q - 0.1 * Math.sin(p.x * 9 + i), 0.022);
        k += 0.5 * hump(side - 0.98, 0.05);
        let c = mixed(BONE, STAIN, k);
        if (up > 0) {
          for (const e of SIDES) c = mixed(c, 0x16120e, 1.1 * hump(p.distanceTo(EYE(e)), 0.17));
          c = mixed(c, SEAM, hump(p.x + 0.12 - 0.32 * (z - 0.9) + 0.03 * Math.sin(z * 23), 0.016) * (z > 0.62 && z < 1.75 ? 1 : 0));
        }
        return mixed(c, FLANK, 1 - smoothstep(v, 0, 0.1));
      },
    });
  };
/** Teeth: long ones, short ones, and where some were. None stands quite like the next. */
const teethOf = (up: 1 | -1) =>
  function* (m: Clay): Slow {
    for (const s of SIDES)
      for (let i = 0; i < 10; i++) {
        const z = 0.42 + i * 0.185,
          [, w] = along(BILL, z),
          r = rough(i * 1.9 + s, up * 3 + i);
        if ((up > 0 && s > 0 && i === 4) || (up < 0 && s < 0 && (i === 6 || i === 2))) continue;
        const long = (i % 3 === 1 ? 0.34 : 0.17) * (0.8 + 0.5 * r),
          x = s * w * 0.97,
          lean = 0.06 + 0.07 * r,
          root = v3(x, up * 0.03, z * LONG[up]);
        yield* strand(m, [root, v3(x + s * 0.035, -up * long * 0.5, root.z + lean * 0.3), v3(x - s * 0.01, -up * long, root.z - lean)], (t) => 0.043 * (1 - t) ** 0.7 + 0.004, plain, { n: 5, bits: 5, tint: (t) => mixed(0x8a7440, 0xfff8e2, 0.2 + 1.3 * t) });
      }
  };
/** What one sees when he opens it. On the top half it is ribbed like a boat, on the bottom one lies a tongue. */
const mouthOf = (up: 1 | -1) =>
  function* (m: Clay): Slow {
    yield* sheet(m, 14, 24, flesh, (u, v) => {
      const x = (up > 0 ? 1 - u : u) * 2 - 1,
        z = lerp(0, 2.16, v),
        // Round in front, as the bone is.
        shut = v > 0.86 ? Math.sqrt(Math.max(0, 1 - ((v - 0.86) / 0.14) ** 2)) : 1,
        [, w, h] = along(BILL, z);
      return v3(x * w * 0.95 * shut, up * (0.015 + 0.55 * h * (1 - x * x) - 0.018 * Math.sin(z * 26) * (1 - x * x)), z * LONG[up]);
    }, { tint: (u, v) => mixed(mixed(DEEP, RED, v * 1.7 + 0.1), 0xff3a10, (0.5 + 0.5 * Math.sin(v * 2.12 * 26)) * 0.35 * hump(u - 0.5, 0.3)) });
    if (up < 0) yield* strand(m, [v3(0, -0.12, 0.1), v3(0, -0.1, 0.8), v3(0.02, -0.06, 1.35), v3(0.03, -0.1, 1.6)], (t) => 0.2 * (1 - 0.6 * t) * Math.min(1, 4 * (1 - t) + 0.1), flesh, { n: 8, bits: 10, flat: 0.35, tint: (t) => mixed(DEEP, 0xff4a1c, 0.2 + t) });
  };
/** And down there it goes on. */
function* throatOf(m: Clay): Slow {
  yield* sheet(m, 20, 10, flesh, (u, v) => {
    const a = -u * tau,
      r = lerp(0.54, 0.1, v ** 1.4) * (1 + 0.08 * Math.sin(a * 6) * v);
    return v3(Math.sin(a) * r, Math.cos(a) * r * 0.98, 0.04 - 1.5 * v);
  }, { tint: (u, v) => mixed(mixed(RED, DEEP, v * 1.5), 0x240404, v * 1.5 - 0.6 + 0.2 * Math.sin(u * tau * 6)) });
}
function* eyesOf(m: Clay): Slow {
  for (const s of SIDES) {
    const turn = new T.Quaternion().setFromUnitVectors(v3(0, 0, 1), LOOK(s)),
      out = (u: number, v: number) => {
        const e = (0.5 - v) * Math.PI;
        return v3(Math.cos(u * tau) * Math.cos(e), Math.sin(u * tau) * Math.cos(e), -Math.sin(e)).applyQuaternion(turn);
      };
    yield* sheet(m, 20, 14, lit, (u, v) => out(u, v).multiplyScalar(0.1).add(EYE(s)), {
      nor: out,
      tint: (_, v) => (s < 0 ? mixed(0xb8c4bc, 0x6c7870, (1 - v) * 2) : 1 - v < 0.11 ? 0x030403 : mixed(0xc8d070, 0x1c2414, smoothstep(1 - v, 0.16, 0.36))),
    });
    // A lid of bone, lower towards the nose.
    const slope = v3(-s * 0.35, 0.86, 0.36).normalize(),
      over = new T.Quaternion().setFromUnitVectors(v3(0, 0, 1), slope);
    yield* sheet(m, 20, 7, bone, (u, v) => {
      const e = lerp(0.16, Math.PI / 2, v) + 0.05 * Math.sin(u * tau * 3) * (1 - v);
      return v3(Math.cos(u * tau) * Math.cos(e), Math.sin(u * tau) * Math.cos(e), Math.sin(e)).applyQuaternion(over).multiplyScalar(0.125).add(EYE(s));
    }, { uv: [0.3, 0.1], tint: (_, v) => mixed(SEAM, mixed(BONE, STAIN, 0.4), smoothstep(v, 0, 0.35)) });
  }
}
/** Three hooks that didn't hold him, with what was left of the line, and the scar of a fourth right over the dead eye. */
function* hooksOf(m: Clay): Slow {
  const wireOf = (pts: V3[], r: number, tint: number) => strand(m, pts, r, { ...plain, tint }, { n: 5, bits: 14 });
  for (const [x, z, d] of [[0.47, 1.02, 1], [-0.4, 1.5, -1], [-0.5, 0.86, -1]]) {
    const p = v3(x, 0.03, z);
    yield* wireOf([v3(0, 0.12, 0), v3(d * 0.09, 0.1, 0.02), v3(d * 0.12, -0.06, 0.02), v3(d * 0.05, -0.15, 0), v3(-d * 0.01, -0.06, 0)].map((q) => q.add(p)), 0.013, 0x2a2622);
    yield* wireOf([v3(d * 0.09, 0.1, 0.02), v3(d * 0.16, 0.0, -0.1), v3(d * 0.15, -0.16, -0.26), v3(d * 0.2, -0.3 - 0.1 * z, -0.36)].map((q) => q.add(p)), 0.007, 0xe8e2cc);
  }
  yield* strand(m, [v3(-0.2, 0.57, 0.16), v3(-0.34, 0.47, 0.36), v3(-0.46, 0.35, 0.56), v3(-0.47, 0.2, 0.82), v3(-0.44, 0.1, 1.04)], (t) => 0.022 * Math.sin(Math.PI * clamp(t, 0.05, 0.95)) + 0.004, { ...plain, tint: 0xffeedd }, { n: 5, bits: 14, flat: 0.6 });
}

/* ---------- the body ---------- */
const ROWS = [[0, 0.56, 0.56], [0.9, 0.7, 0.74], [2.2, 0.8, 0.88], [3.6, 0.76, 0.82], [5, 0.54, 0.58], [6.2, 0.28, 0.36], [7, 0.13, 0.26]];
/** How far back the gill covers go, by how high up. */
const gill = (a: number) => 0.92 + 0.22 * Math.sin(Math.abs(a)) - 0.55 * hump(Math.abs(a) - Math.PI, 0.9);
/** Round him from the top (0) to the belly (±π), so far behind the head. */
function hull(a: number, s: number, lift = 0) {
  const [, w, h] = along(ROWS, s),
    c = Math.cos(a),
    edge = gill(a) - s;
  // The gill covers stand out over what is behind them; his ribs show, and his back has a ridge of knuckles.
  let out = lift + 0.07 * smoothstep(s, 0.1, 0.6) * smoothstep(edge, 0, 0.04) - 0.05 * hump(edge + 0.06, 0.07);
  out += 0.016 * Math.sin((s + 0.25 * Math.abs(a)) * 15) * hump(Math.abs(a) - 1.7, 0.6) * smoothstep(s, 1.3, 1.8) * (1 - smoothstep(s, 4, 5.2));
  out += 0.055 * hump(a, 0.16) * (0.55 + 0.45 * Math.cos(s * 17)) * smoothstep(s, 1, 1.5) * (1 - smoothstep(s, 5.8, 6.8));
  return v3(Math.sin(a) * (w + out), c * (h + out), -s);
}
function* trunkOf(m: Clay): Slow {
  // Rings close together as far as the ribs go, and further apart down the tail.
  const back = (v: number) => 7 * (0.72 * v + 0.28 * v * v);
  yield* sheet(m, 40, 50, hide, (u, v) => hull((0.5 - u) * tau, back(v)), {
    uv: [2.4, 3.4],
    tint: (u, v) => {
      const a = (0.5 - u) * tau,
        s = back(v),
        d = Math.abs(a),
        edge = gill(a) - s,
        // Pale marks in slanting rows, as every pike has; most of his have run together.
        row = s * 2.6 + d * 1.5,
        mark = smoothstep(Math.sin(row * 2.1 + 0.6 * Math.sin(d * 4)) * Math.sin(d * 5.2 + Math.floor((row * 2.1) / Math.PI) * 1.9) + 0.25 * rough(s * 2, a * 3), 0.42, 0.7);
      let c = mixed(BACK, FLANK, smoothstep(d, 0.4, 1.5) + 0.3 * (rough(s * 1.3, a * 2) - 0.5));
      c = mixed(c, SPOT, mark * hump(d - 1.35, 0.62) * 0.8);
      c = mixed(c, BELLY, smoothstep(d + 0.2 * Math.sin(s * 3), 2.05, 2.55));
      if (edge > 0) c = mixed(mixed(BONE, STAIN, 0.9 * rough(a * 3, s * 5) + 0.3 * Math.sin(edge * 40) ** 2), BACK, 0.85 * hump(a, 0.45) + 0.35 * (1 - smoothstep(s, 0, 0.35)));
      // Behind them it is dark.
      return mixed(c, 0x060606, hump(edge + 0.05, 0.05));
    },
  });
  // Somebody's propeller, once.
  for (let i = 0; i < 4; i++)
    yield* strand(m, Array.from({ length: 7 }, (_, k) => hull(0.75 + k * 0.17, 2.1 + i * 0.42 + k * 0.09, 0.004)), (t) => 0.03 * Math.sin(Math.PI * clamp(t, 0.04, 0.96)) + 0.003, { ...hide, tint: SCAR }, { n: 5, bits: 12, flat: 0.5 });
}
/** A fin: spines out of him along `root`, each to its own point, and between them skin that has seen a good deal. `torn`: which panes are ripped, and how far. */
function* finOf(m: Clay, root: V3[], tips: V3[], torn: Record<number, number> = {}): Slow {
  const n = root.length - 1;
  for (let i = 0; i <= n; i++) {
    const [a, b] = [root[i], tips[i]],
      mid = a.clone().lerp(b, 0.5).add(v3(0, 0, 0.05));
    yield* strand(m, [a, mid, a.clone().lerp(b, 1.07)], (t) => 0.034 * (1 - t) + 0.006, { ...hide, tint: SPINE }, { n: 5, bits: 6, tint: (t) => mixed(0x6a6048, SPINE, t * 1.6) });
  }
  for (let i = 0; i < n; i++) {
    const rip = torn[i] ?? 0;
    yield* sheet(m, 6, 6, plain, (u, v) => {
      // It hangs between them, in further the further it is from either; where it is torn, right down.
      const out = v * (1 - 0.2 * Math.sin(u * Math.PI) - rip * hump(u - 0.45, 0.2) - 0.04 * Math.sin(u * 19 + i));
      return root[i].clone().lerp(tips[i], out).lerp(root[i + 1].clone().lerp(tips[i + 1], out), u);
    }, { tint: (u, v) => mixed(mixed(BACK, WEB, v * 1.8), HEM, smoothstep(v, 0.55, 1) * (0.7 + 0.3 * Math.sin(u * 9 + i * 2))) });
  }
}
function* finsOf(m: Clay): Slow {
  const between = (pts: V3[], n: number) => {
    const line = new T.CatmullRomCurve3(pts);
    return Array.from({ length: n }, (_, i) => line.getPoint(i / (n - 1)));
  };
  yield* finOf(m, between([v3(0, 0.52, -4.7), v3(0, 0.42, -5.4), v3(0, 0.3, -6.15)], 8), between([v3(0, 0.95, -5.05), v3(0, 1.38, -5.5), v3(0, 1.28, -6), v3(0, 0.66, -6.4)], 8), { 2: 0.55, 5: 0.3 });
  yield* finOf(m, between([v3(0, -0.44, -4.9), v3(0, -0.36, -5.5), v3(0, -0.28, -6.15)], 7), between([v3(0, -0.8, -5.2), v3(0, -1.08, -5.6), v3(0, -1, -6.05), v3(0, -0.55, -6.4)], 7), { 3: 0.4 });
  yield* finOf(m, between([v3(0, 0.25, -6.75), v3(0, 0, -7), v3(0, -0.25, -6.75)], 11), [v3(0, 1.12, -8.3), v3(0, 0.88, -8.2), v3(0, 0.62, -8.02), v3(0, 0.4, -7.86), v3(0, 0.18, -7.72), v3(0, 0, -7.64), v3(0, -0.2, -7.72), v3(0, -0.42, -7.86), v3(0, -0.62, -8), v3(0, -0.86, -8.2), v3(0, -1.07, -8.3)], { 1: 0.5, 6: 0.35, 8: 0.65 });
  for (const s of SIDES) {
    yield* finOf(m, between([v3(s * 0.56, -0.4, -0.62), v3(s * 0.62, -0.42, -1.05)], 6), between([v3(s * 1.28, -0.7, -1.02), v3(s * 1.34, -0.76, -1.25), v3(s * 1.1, -0.78, -1.62)], 6), s > 0 ? { 3: 0.5 } : { 1: 0.4 });
    yield* finOf(m, between([v3(s * 0.55, -0.5, -3.45), v3(s * 0.52, -0.52, -3.9)], 5), between([v3(s * 1.12, -0.9, -3.85), v3(s * 1.1, -0.96, -4.15), v3(s * 0.86, -0.94, -4.4)], 5), s < 0 ? { 2: 0.55 } : {});
  }
}

/** What there is to be seen of him in the murk, when that is all there is: an eye, his gills, and a string of air. Red says strike here, or mind yourself: the gills are only red before a blow. */
const BEADS = 30,
  SLOWS = 2.2,
  PALE = new T.Color(0xd4e4a0),
  ANGRY = new T.Color(0xff1206),
  SLITS = SIDES.flatMap((s) => [0.95, 1.4, 1.85].map((a) => hull(s * a, gill(a) + 0.03, 0.2)));

const put = (to: Float32Array, e: number, a: V3, b: V3, k: number) => {
  to[e] = a.x + (b.x - a.x) * k;
  to[e + 1] = a.y + (b.y - a.y) * k;
  to[e + 2] = a.z + (b.z - a.z) * k;
};

/** All of it: a head with jaws, and a body that goes where the head has been. Made while somebody is on the way there, so a little at a time. */
export async function him(ring: Pick<Ring, 'm' | 'breath'>, group: T.Object3D) {
  const head = new T.Group(),
    jaw = [new T.Group(), new T.Group()],
    hang = async (on: T.Object3D, ...work: ((c: Clay) => Slow)[]) => {
      const q = await model(ring, function* (c) {
        for (const w of work) yield* w(c);
      });
      q.node.position.set(0, 0, 0);
      on.add(q.node);
      return q;
    };
  head.add(...jaw);
  head.rotation.order = 'YXZ';
  const upper = await hang(jaw[0], jawOf(1), teethOf(1), hooksOf),
    lower = await hang(jaw[1], jawOf(-1), teethOf(-1)),
    eyes = await hang(jaw[0], eyesOf),
    red = [await hang(jaw[0], mouthOf(1)), await hang(jaw[1], mouthOf(-1)), await hang(head, throatOf)],
    // The skin in the corners of his mouth: stretched when it opens.
    cheek = await hang(head, function* (c) {
      for (const s of SIDES) yield* sheet(c, 8, 8, plain, (u, v) => v3(s * 0.5, (v - 0.5) * 0.02, u * 0.7), { tint: (u, v) => mixed(mixed(0x5a2418, FLANK, Math.abs(v - 0.5) * 2.4), 0x2a100c, 0.5 * Math.sin(u * 22) ** 2) });
    }),
    body = await hang(new T.Group(), trunkOf, finsOf),
    /** None of this is dimmed by mist, as nothing that shines by itself is. One draw. First what of the light in his throat gets out into the water. */
    signs = new Glows(),
    [throat] = [signs.add(v3(), 0xff1a08, 3.4, 0, 0)],
    looks = SIDES.map((s) => signs.add(v3(), s > 0 ? 0xe6f08c : 0x8fb8ac, s > 0 ? 0.8 : 0.6, 0, 0)),
    slits = SLITS.map(() => signs.add(v3(), 0xff1206, 1.05, 0, 0)),
    beads = Array.from({ length: BEADS }, (_, i) => ({ at: v3(0, -1e3), way: v3(), age: 9, n: signs.add(v3(0, -1e3), 0xcfeee6, 0.3 + 0.16 * Math.abs(Math.sin(i * 7.3)), 0, 0) }));
  signs.show(new T.Group());
  body.node.removeFromParent();
  group.add(head, signs.mesh);
  ring.m.group.add(body.node);
  const parts = [upper, lower, eyes, ...red, cheek, body];
  for (const q of [upper, lower, body, cheek]) [q.skin.uniforms.uRim.value, q.skin.uniforms.uLift.value] = [0.5, 1.4];
  const geos = (o: T.Object3D) => o.children.map((c) => ((c.frustumCulled = false), (c as T.Mesh).geometry)),
    rest = geos(body.node).map((geo) => {
      const at = (geo.attributes.position.array as Float32Array).slice(),
        nor = (geo.attributes.normal.array as Float32Array).slice(),
        /** Which of `frame` it is bent by. */
        which = new Uint16Array(at.length / 3);
      for (let i = 0; i < which.length; i++) {
        which[i] = clamp(Math.round(-at[i * 3 + 2] * FINE), 0, PLACES - 1);
        // From here on, how far it is off that place.
        at[i * 3 + 2] += which[i] / FINE;
      }
      return { geo, at, nor, which };
    }),
    /** For every place along his back: where it is, and which way left, up and on are there. */
    frame = new Float32Array(PLACES * 12),
    cheeks = geos(cheek.node)[0],
    P = Array.from({ length: N + 1 }, () => new T.Vector3()),
    line = Array.from({ length: N + 1 }, () => ({ at: new T.Vector3(), on: new T.Vector3(), left: new T.Vector3(), up: new T.Vector3() })),
    a = new T.Vector3(),
    b = new T.Vector3(),
    now = { open: 0, roll: 0, red: 0 },
    /** How far each jaw is turned from shut. */
    gape = [0, 0],
    spots = signs.mesh.geometry.getAttribute('aAt') as T.InstancedBufferAttribute,
    inks = signs.mesh.geometry.getAttribute('aInk') as T.InstancedBufferAttribute,
    ink = new T.Color(),
    /** Where something that was modelled on his back is now. Only after `line` is. */
    onHim = (p: V3, to: V3) => {
      const s = clamp(-p.z / SEG, 0, N - 1e-3),
        l = line[Math.floor(s)],
        o = line[Math.floor(s) + 1],
        k = s % 1;
      return to.lerpVectors(l.at, o.at, k).addScaledVector(l.left, p.x).addScaledVector(l.up, p.y);
    };
  let fresh = true,
    wag = 0,
    breath = 0,
    angry = 0,
    bead = 0,
    stretched = [-1, -1];
  const stretch = () => {
    if (Math.abs(gape[0] - stretched[0]) + Math.abs(gape[1] - stretched[1]) < 0.004) return;
    stretched = [...gape];
    const p = cheeks.attributes.position as T.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const s = i < p.count / 2 ? 1 : -1,
        k = i % (p.count / 2),
        u = (k % 9) / 8,
        v = Math.floor(k / 9) / 8,
        turn = lerp(-gape[0], gape[1], v),
        far = u * 0.95 * (1 - 0.45 * Math.sin(v * Math.PI)),
        [, w] = along(BILL, far);
      p.setXYZ(i, s * (w * 0.96 - 0.05 * Math.sin(v * Math.PI)), -Math.sin(turn) * far, Math.cos(turn) * far);
    }
    p.needsUpdate = true;
    cheeks.computeVertexNormals();
  };
  return {
    head,
    upper,
    P,
    now,
    fresh: () => void (fresh = true),
    /** `at`: the back of its head. `sway`: metres its tail goes to and fro; `beat`: how fast; `red`: how much more than usual there is to be seen in its throat. `floor`: what its chin can't go through. `hid`: how little there is to be seen of it, 0..1; `tells`: how near it is to a blow; `off`: how far the eye is that looks at it; `unseen`: none of it is in the picture; `blows`: where it blows its bubbles to, instead of letting them go up. */
    step(dt: number, at: V3, yaw: number, pitch: number, want: { open?: number; roll?: number; sway?: number; beat?: number; curl?: number; red?: number; floor?: number; hid?: number; tells?: number; off?: number; unseen?: boolean; blows?: V3 }, quick: number) {
      const d = damp(quick, dt);
      now.open += ((want.open ?? 0) - now.open) * d;
      now.roll += ((want.roll ?? 0) - now.roll) * damp(5, dt);
      now.red += (clamp(now.open * 1.6) * (1 + (want.red ?? 0)) - now.red) * damp(14, dt);
      wag += dt * (want.beat ?? 3);
      head.position.copy(at);
      head.rotation.set(-pitch, yaw, now.roll);
      // Where there is no room below for the lower jaw, the upper one goes up by that much more: he opens as wide as ever.
      const room = Math.asin(clamp((at.y - (want.floor ?? -99) - 0.16) / 2.5)) + pitch;
      gape[1] = Math.min(now.open * 0.62, Math.max(now.open * 0.2, room));
      gape[0] = now.open * 1.12 - gape[1];
      jaw[0].rotation.x = -gape[0];
      jaw[1].rotation.x = gape[1];
      head.updateMatrixWorld(true);
      stretch();
      for (const q of red) q.skin.uniforms.uTint.value.setScalar(0.1 + 0.95 * now.red);
      for (const q of parts) if (q !== upper) q.skin.uniforms.uFlash.value = upper.skin.uniforms.uFlash.value;
      a.set(0, -0.05, 0.75).applyMatrix4(head.matrixWorld);
      spots.setXYZ(throat, a.x, a.y, a.z);
      // The body goes where the head has been.
      P[0].copy(at);
      const dirX = Math.sin(yaw),
        dirZ = Math.cos(yaw);
      for (let i = 1; i <= N; i++) {
        if (fresh) P[i].copy(P[i - 1]).add(a.set(-dirX * SEG, 0, -dirZ * SEG));
        a.copy(P[i]).sub(P[i - 1]);
        // A neck doesn't bend all at once, and the further back the freer.
        a.normalize().lerp(b.set(-dirX, -pitch * 0.5, -dirZ), i === 1 ? 0.7 : 0.12 / i);
        if (want.curl) a.add(b.set(dirZ, 0, -dirX).multiplyScalar(want.curl * 0.09 * (i / N)));
        P[i].copy(P[i - 1]).addScaledVector(a.normalize(), SEG);
      }
      fresh = false;
      const sway = want.sway ?? 0.35;
      for (let i = 0; i <= N; i++) {
        const l = line[i],
          to = P[Math.max(0, i - 1)],
          fro = P[Math.min(N, i + 1)];
        l.on.copy(to).sub(fro).normalize();
        l.left.set(l.on.z, 0, -l.on.x).normalize();
        l.up.crossVectors(l.on, l.left);
        l.at.copy(P[i]).addScaledVector(l.left, Math.sin(wag - i * 0.62) * sway * (i / N) ** 1.4);
        if (now.roll) l.left.applyAxisAngle(l.on, now.roll * (1 - (i / N) * 0.5)), l.up.applyAxisAngle(l.on, now.roll * (1 - (i / N) * 0.5));
      }
      const hid = want.hid ?? 0,
        tells = want.tells ?? 0,
        // The further off, the more it takes to be seen.
        off = smoothstep(want.off ?? 0, 3, 13),
        far = 0.35 + 1.75 * off;
      signs.level(throat, (0.42 + 0.5 * hid) * now.red);
      for (const [i, n] of looks.entries()) {
        a.copy(EYE(SIDES[i])).addScaledVector(LOOK(SIDES[i]), 0.16).applyMatrix4(jaw[0].matrixWorld);
        spots.setXYZW(n, a.x, a.y, a.z, 0.28 + 0.3 * off);
        signs.level(n, hid * far * (0.7 + 0.8 * tells) * (i ? 0.5 : 1));
      }
      // It breathes, and quicker before a blow.
      breath += dt * (1.8 + 9 * tells);
      angry += ((tells > 0 ? 1 : 0) - angry) * damp(tells > 0 ? 14 : 5, dt);
      ink.lerpColors(PALE, ANGRY, angry);
      for (const [i, n] of slits.entries()) {
        onHim(SLITS[i], a);
        spots.setXYZW(n, a.x, a.y, a.z, 0.38 + 0.36 * off);
        inks.setXYZ(n, ink.r, ink.g, ink.b);
        // Pale, they are less than the eye, or one couldn't say which end is which.
        signs.level(n, hid * far * lerp(0.2, 0.6 + 1.1 * tells, angry) * (0.8 + 0.2 * Math.sin(breath - (i % 3) * 0.7)));
      }
      // Out of the corner of its mouth, up, and left behind where it has been.
      if ((bead -= dt * hid * (want.blows ? 20 : 5 + 9 * tells)) < 0 && hid > 0.05) {
        bead = 1;
        const old = beads.reduce((o, q) => (q.age > o.age ? q : o));
        old.age = 0;
        old.at.set(0.35 * Math.sin(wag * 5), 0.25, 0.9).applyMatrix4(head.matrixWorld);
        old.way.set(0, 1.2, 0);
        // As far as that and no further: the water takes it out of them.
        if (want.blows) old.way.copy(want.blows).sub(old.at).add(b.set(0.7 * Math.sin(wag * 11), 0.3, 0.7 * Math.cos(wag * 13))).multiplyScalar(SLOWS);
      }
      for (const [i, b] of beads.entries()) {
        if (b.age > 3) continue;
        b.age += dt;
        b.way.multiplyScalar(1 - damp(SLOWS, dt));
        b.way.y += (1.1 + 0.05 * (i % 7)) * damp(SLOWS, dt);
        b.at.addScaledVector(b.way, dt);
        spots.setXYZ(b.n, b.at.x + 0.09 * Math.sin(b.age * 5 + i), b.at.y, b.at.z + 0.09 * Math.cos(b.age * 4 + i));
        signs.level(b.n, hid * 0.45 * far * smoothstep(b.age, 0, 0.15) * (1 - smoothstep(b.age, 1.4, 2.6)));
      }
      spots.needsUpdate = inks.needsUpdate = true;
      signs.mesh.visible = hid > 0.02 || now.red > 0.02;
      // Whoever can't see it doesn't need it bent.
      if (want.unseen) return;
      for (let n = 0; n < PLACES; n++) {
        const s = n / FINE / SEG,
          j = Math.min(N - 1, Math.floor(s)),
          k = Math.min(1, s - j),
          over = Math.max(0, s - N) * SEG,
          l = line[j],
          o = line[j + 1],
          e = n * 12;
        put(frame, e, l.at, o.at, k);
        put(frame, e + 3, l.left, o.left, k);
        put(frame, e + 6, l.up, o.up, k);
        put(frame, e + 9, l.on, o.on, k);
        for (let i = 0; i < 3; i++) frame[e + i] -= frame[e + 9 + i] * over;
      }
      for (const { geo, at: from, nor, which } of rest) {
        const p = geo.attributes.position.array as Float32Array,
          q = geo.attributes.normal.array as Float32Array;
        for (let i = 0; i < which.length; i++) {
          const f = which[i] * 12,
            e = i * 3,
            x = from[e],
            y = from[e + 1],
            z = from[e + 2],
            nx = nor[e],
            ny = nor[e + 1],
            nz = nor[e + 2];
          const lx = frame[f + 3],
            ly = frame[f + 4],
            lz = frame[f + 5],
            ux = frame[f + 6],
            uy = frame[f + 7],
            uz = frame[f + 8];
          p[e] = frame[f] + lx * x + ux * y + frame[f + 9] * z;
          p[e + 1] = frame[f + 1] + ly * x + uy * y + frame[f + 10] * z;
          p[e + 2] = frame[f + 2] + lz * x + uz * y + frame[f + 11] * z;
          q[e] = lx * nx + ux * ny + frame[f + 9] * nz;
          q[e + 1] = ly * nx + uy * ny + frame[f + 10] * nz;
          q[e + 2] = lz * nx + uz * ny + frame[f + 11] * nz;
        }
        geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
      }
    },
    dispose() {
      for (const o of [head, signs.mesh, body.node]) o.removeFromParent();
      signs.mesh.geometry.dispose();
      for (const q of parts) for (const g of geos(q.node)) g.dispose();
    },
  };
}
