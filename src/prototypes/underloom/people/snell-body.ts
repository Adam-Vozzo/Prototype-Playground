/**
 * What of Mr Snell is round, modelled over the bones of his figure (tools/underloom/Snell): the head and its two blades, neck, hands, and what he
 * wears under the coat. Hat, coat, gloves and everything he carries are the figure's own. He is one person: whoever talks and whoever fights
 * is dressed by `dressed`, from the same cloth, cut once.
 *
 *   down      feathers, pale, tidy, except at the back of the head
 *   bill      two blades, gilt worn to steel along the edge, on a brass screw with one slot
 *   hands     gilt too, steel at the ends of the fingers
 *   waistcoat old gilt: the one warm thing on him, and where to strike (`shines`)
 *   legs      two more blades: the edge is on the inside, and shut there is nothing to see
 *
 * Measured in centimetres, as in build.py, in the frame of the bone each thing hangs on.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import { bell, Clay, egg, mixed, rest, sheet, strand, v3, type Hold, type Slow } from '../bosses/clay';
import type { V3 } from '../game/types';
import { Skin } from '../look/materials';
import { recipe, sheet as sheetOf, texture } from '../look/paint';
import url from '../models/Snell.glb?url';
import { loadFigure, temper, type Figure } from './figure';

const { clamp, lerp, smoothstep } = T.MathUtils,
  tau = Math.PI * 2;
// Near white, both: the colour is laid on over them, and each has to be a thing of its own to shine by itself.
recipe('snellmetal', () =>
  sheetOf(48, 48, (c, r) => {
    c.fillStyle = '#f4f2ee';
    c.fillRect(0, 0, 48, 48);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(120,110,100,.16)' : 'rgba(255,255,255,.7)';
      c.fillRect(Math.floor(r() * 48), Math.floor(r() * 48), 1, 2 + Math.floor(r() * 9));
    }
  }),
);
recipe('snellcloth', () =>
  sheetOf(48, 48, (c) => {
    // A twill, and a sprig in it: a very small pair of scissors, or perhaps a flower.
    for (let y = 0; y < 48; y++)
      for (let x = 0; x < 48; x++) {
        c.fillStyle = (x + y) % 4 < 2 ? '#e9e2d6' : '#d2c8b8';
        c.fillRect(x, y, 1, 1);
      }
    for (const [x, y] of [[6, 7], [18, 19], [30, 31], [42, 43], [30, 7], [42, 19], [6, 31], [18, 43]]) {
      c.fillStyle = '#fffaf0';
      for (const [i, j] of [[0, 0], [-1, -1], [1, -1], [-2, -2], [2, -2], [-1, 1], [1, 1], [-1, 2], [1, 2], [0, 3]]) c.fillRect(x + i, y + j, 1, 1);
    }
  }),
);
const down = { tex: 'plain', cell: 99, solid: false } as const satisfies Coat,
  gilded = { tex: 'snellcloth', cell: 99, solid: false } as const satisfies Coat,
  metal = { tex: 'snellmetal', cell: 99, solid: false } as const satisfies Coat,
  /** The light in his eye. */
  light = { tex: 'cloth', cell: 99, solid: false, glow: 1 } as const satisfies Coat;
const SHEETS = [gilded.tex, metal.tex, light.tex] as const;
const PALE = 0xf2ecdf,
  ASH = 0xa9a59e,
  ROSY = 0xb98f86,
  DUSK = 0x6d5a5c,
  GILT = 0xd6b26c,
  WORN = 0x9c7a44,
  STEEL = 0x7d8d9c,
  DARK = 0x3a2c22,
  SHIRT = 0xf6f0e4,
  CREASE = 0xb9b0ae,
  OLD = 0xe0a83c,
  THREAD = 0xffd277,
  SHADE = 0x94641f,
  CRAVAT = 0x4c4654,
  BREECH = 0x5e5a68,
  ROSE = 0xc4766a,
  SHOE = 0x2c2730;
const both = mixed;

/** Rings from the bottom up: height, half width, half depth, and where the middle is. */
type Ring = [y: number, w: number, d: number, x?: number, z?: number];
/** The spline through them. */
function through(rings: Ring[]) {
  const n = rings.length - 1,
    at = (i: number, k: number) => rings[clamp(i, 0, n)][k] ?? 0;
  return (v: number) => {
    const s = clamp(v, 0, 1) * n,
      i = Math.min(n - 1, Math.floor(s)),
      f = s - i;
    return [0, 1, 2, 3, 4].map((k) => {
      const [a, b, c, d] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)];
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    });
  };
}
interface Lofted {
  n?: number;
  bits?: number;
  tint: (a: number, y: number, v: number) => number;
  bump?: (a: number, y: number) => number;
  uv?: [number, number];
}
/** A limb or a trunk: `a` is the way round from the front to his left. */
function* loft(c: Clay, rings: Ring[], coat: Coat, o: Lofted): Slow {
  const of = through(rings);
  yield* sheet(
    c,
    o.n ?? 14,
    o.bits ?? rings.length * 2,
    coat,
    (u, v) => {
      const [y, w, d, x, z] = of(v),
        a = (u - 0.5) * tau,
        b = o.bump?.(a, y) ?? 0;
      return v3(x + Math.sin(a) * Math.max(0.01, w + b), y, z + Math.cos(a) * Math.max(0.01, d + b));
    },
    { uv: o.uv, tint: (u, v) => o.tint((u - 0.5) * tau, of(v)[0], v) },
  );
}
/** Something round and flat, seen from `out`. */
function* disc(c: Clay, at: V3, out: V3, r: number, high: number, coat: Coat, tint: (k: number) => number, n = 14): Slow {
  const e1 = v3(0, 1, 0).addScaledVector(out, -out.y).normalize(),
    e2 = out.clone().cross(e1);
  yield* sheet(
    c,
    n,
    4,
    coat,
    (u, v) => {
      const a = u * tau,
        k = 1 - v;
      return at.clone().addScaledVector(e1, Math.cos(a) * k * r).addScaledVector(e2, Math.sin(a) * k * r).addScaledVector(out, high * Math.sqrt(1 - k ** 4));
    },
    { tint: (_, v) => tint(1 - v) },
  );
}

/* ---------- the head ---------- */

const SKULL: Ring[] = [
  [-11, 4.2, 4.6, 0, -3.6],
  [-7, 5.8, 6.8, 0, -2.4],
  [-1.6, 7.6, 9.4, 0, -1],
  [5, 8.2, 10.4, 0, -0.8],
  [10, 6.9, 8.7, 0, -1.4],
  [12.6, 4, 5, 0, -1.8],
  [13.4, 0.1, 0.1, 0, -1.9],
];
/** Lying close, each row over the next. */
const barbs = (a: number, y: number) => 0.5 + 0.5 * Math.sin(y * 2.3 + 1.1 * Math.sin(a * 9)) * Math.sin(a * 11 + y * 0.4);

function* head(c: Clay): Slow {
  yield* loft(c, SKULL, down, {
    n: 26,
    bits: 20,
    bump: (a, y) => 0.22 * barbs(a, y) + 0.5 * bell(Math.abs(a) - 1.05, 0.28) * bell(y - 10.6, 2),
    tint: (a, y) => {
      const front = bell(a, 0.9) * smoothstep(y, -8, 2) * (1 - smoothstep(y, 7, 11));
      return both(both(both(PALE, ASH, 0.55 * barbs(a, y)), ASH, 0.6 * smoothstep(-y, 3, 11)), ROSY, 0.75 * front);
    },
  });
  // The back of it has not been told how tidy the rest is.
  for (let i = 0; i < 17; i++) {
    const row = i % 3,
      a = Math.PI + (((i * 0.618) % 1) - 0.5) * 1.9,
      y = 9.6 - row * 4.4,
      long = 6.5 + ((i * 37) % 5) * 0.9,
      out = v3(Math.sin(a), 0, Math.cos(a)),
      from = v3(Math.sin(a) * 6.6, y, Math.cos(a) * 8.8 - 1);
    yield* strand(c, [from, from.clone().addScaledVector(out, 2.4).add(v3(0, -long * 0.35, 0)), from.clone().addScaledVector(out, 3.1 + (i % 4) * 0.6).add(v3(0, -long, 0))], (t) => 1.5 * Math.sin(Math.PI * (0.16 + 0.82 * t)), down, { n: 5, bits: 5, flat: 0.22, out: () => out, tint: (t) => both(PALE, ASH, 0.15 + 0.6 * t) });
  }
  for (const s of [-1, 1]) {
    const out = v3(s, 0, 0);
    // The screw he hinges on: his age is in the slot.
    yield* disc(c, v3(s * 8, 0.4, 2), out, 4.1, 0.9, metal, (k) => both(GILT, WORN, 0.25 + 0.75 * smoothstep(k, 0.7, 1)), 18);
    yield* disc(c, v3(s * 8.7, 0.4, 2), out, 3, 0.75, metal, (k) => both(0xffd98a, GILT, k), 16);
    yield* strand(c, [v3(s * 9.42, -1.7, 0.6), v3(s * 9.62, 0.4, 2), v3(s * 9.42, 2.5, 3.4)], () => 0.42, down, { n: 5, bits: 3, flat: 0.5, out: () => out, tint: () => DARK });
  }
}
/** Round the eye, in the eye's own frame: bare skin, what hangs under it, and the brow. */
const socket = (s: number) =>
  function* (c: Clay): Slow {
    const ring = (r: number, from: number, to: number, z: number) => Array.from({ length: 9 }, (_, i) => ((a) => v3(Math.cos(a) * r, Math.sin(a) * r, z - 0.05 * r * Math.cos(a) * s))(lerp(from, to, i / 8)));
    yield* strand(c, ring(3.7, 0, tau, 0.35), () => 0.75, down, { n: 6, bits: 18, flat: 0.8, out: () => v3(0, 0, 1), tint: () => both(ROSY, DUSK, 0.35) });
    for (const [r, k] of [[4.7, 0.5], [5.7, 0.36]]) yield* strand(c, ring(r, Math.PI * 1.16, Math.PI * 1.84, 0.1 - (r - 4) * 0.35), (t) => k * Math.sin(Math.PI * clamp(t, 0.06, 0.94)), down, { n: 5, bits: 9, out: () => v3(0, 0, 1), tint: () => both(ROSY, PALE, 0.3) });
    // Tired, and polite about it: highest over the bill, and low at the side.
    for (let i = 0; i < 6; i++) {
      const k = i / 5,
        x = -s * lerp(3.4, -4.4, k),
        y = 4.3 + 0.9 * Math.sin(k * 2.2) - 1.5 * k;
      yield* strand(c, [v3(x, y, 0.4), v3(x + s * 1.9, y + 0.5 - k, 1.5), v3(x + s * 3.9, y - 0.5 - 1.9 * k, 1.1)], (t) => 0.8 * Math.sin(Math.PI * (0.2 + 0.78 * t)), down, { n: 5, bits: 4, flat: 0.45, out: () => v3(0, 0, 1), tint: (t) => both(PALE, ASH, 0.1 + 0.4 * t) });
    }
  };
const eye = (s: number) =>
  function* (c: Clay): Slow {
    yield* egg(c, [0, 0, -0.7], [3.15, 3.15, 3.15], down, {
      n: 16,
      tint: (d) => {
        const off = Math.hypot(d.x, d.y);
        return d.z < 0 ? DUSK : off < 0.4 ? 0x0e0a0c : off < 0.72 ? both(0x9a6426, 0x5a3416, (off - 0.4) / 0.32) : off < 0.84 ? 0x1c1210 : 0xcdbfb2;
      },
    });
    yield* egg(c, [-s * 0.75, 0.85, 2.12], [0.42, 0.5, 0.22], light, { n: 6, tint: () => 0xffffff });
    yield* egg(c, [s * 0.8, -0.9, 2.12], [0.2, 0.2, 0.12], light, { n: 5, tint: () => 0xa8a8b8 });
  };
/** Over the eye and down to just above the middle of it; its bone brings it the rest of the way. */
function* lid(c: Clay): Slow {
  const low = 0.16;
  yield* sheet(
    c,
    12,
    6,
    down,
    (u, v) => {
      const a = (u - 0.5) * Math.PI * 1.04,
        e = lerp(low, 2.3, v),
        r = 3.55 + 0.12 * Math.sin(v * 9);
      return v3(Math.sin(a) * r, Math.cos(a) * Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r - 0.7);
    },
    { tint: (_, v) => both(both(DUSK, ROSY, smoothstep(v, 0, 0.18)), PALE, 0.5 * smoothstep(v, 0.3, 0.8)) },
  );
  yield* strand(c, Array.from({ length: 7 }, (_, i) => ((a) => v3(Math.sin(a) * 3.6, Math.cos(a) * Math.sin(low) * 3.6, Math.cos(a) * Math.cos(low) * 3.6 - 0.7))((i / 6 - 0.5) * Math.PI)), () => 0.28, down, { n: 5, bits: 9, out: () => v3(0, 1, 0), tint: () => DARK });
}

/** One of the two: flat where they meet, and thin there. `up` 1 for the upper. */
const blade = (up: 1 | -1) =>
  function* (c: Clay): Slow {
    const rings = through(
        up > 0
          ? [[-5, 8.2, 3], [3, 8.2, 6.4], [11, 5.4, 6.4], [24, 3.3, 5], [42, 2.2, 3.7], [58, 1.3, 2.2], [70, 0.16, 0.2]]
          : [[-5, 7.8, 2], [3, 7.8, 4.6], [11, 5, 4.8], [24, 2.9, 3.8], [42, 1.9, 2.8], [58, 1.1, 1.8], [70, 0.16, 0.2]],
      ),
      drop = (z: number) => -(up > 0 ? 3.6 : 3.3) * smoothstep(z, 26, 72) ** 1.35,
      // From the edge on one side, over the back, to the edge on the other.
      line = new T.CatmullRomCurve3([[0.1, 0], [0.74, 0.16], [1, 0.46], [0.66, 0.9], [0, 1.02], [-0.66, 0.9], [-1, 0.46], [-0.74, 0.16], [-0.1, 0]].map(([x, y]) => v3(x, y, 0)));
    yield* sheet(
      c,
      18,
      26,
      metal,
      (u, v) => {
        const [z, w, h] = rings(v),
          p = line.getPoint(clamp(up > 0 ? u : 1 - u, 0, 1)),
          // Cut in with a graver when he was new: three bands near the hinge.
          cut = 0.16 * Math.max(0, Math.sin((z - 12) * 1.35)) * bell(z - 15, 5) * p.y,
          // They cross, very slightly, at the end.
          past = up * 0.34 * smoothstep(z, 54, 70);
        return v3(p.x * w + past, drop(z) + up * (p.y * h - cut), z);
      },
      {
        uv: [1, 4],
        tint: (u, v) => {
          const z = lerp(-5, 70, v),
            y = line.getPoint(u).y,
            edge = 1 - smoothstep(y, 0.12 + 0.14 * smoothstep(z, 10, 66), 0.4 + 0.24 * smoothstep(z, 20, 66)),
            use = 0.5 + 0.5 * Math.sin(z * 1.7 + 3 * Math.sin(u * 9));
          return both(both(both(GILT, WORN, 0.12 + 0.3 * use * (1 - y)), DARK, 0.55 * bell(z - 15, 5) * Math.max(0, Math.sin((z - 12) * 1.35))), STEEL, Math.max(edge, 0.9 * smoothstep(z, 58, 69)));
        },
      },
    );
    if (up < 0) return;
    for (const s of [-1, 1]) yield* strand(c, [v3(s * 4.45, 3.9, 12.6), v3(s * 3.9, 3.8, 16.4), v3(s * 3.35, 3.5, 20.4)], (t) => 0.42 * Math.sin(Math.PI * clamp(t, 0.08, 0.92)), down, { n: 5, bits: 5, flat: 0.5, out: () => v3(s, 0.35, 0), tint: () => DARK });
  };

/* ---------- neck, and what he is under the coat: in the figure's own frame ---------- */

function* neck(c: Clay): Slow {
  yield* loft(
    c,
    [
      [215, 6.4, 6, 0, -2.6],
      [224, 6, 6, 0, -2.4],
      [232, 5.4, 5.6, 0, -0.4],
      [242, 4.6, 5, 0, 2.6],
      [252, 4.4, 4.8, 0, 3.6],
      [262, 5, 5.4, 0, 1.6],
    ],
    down,
    { n: 16, bits: 18, bump: (a, y) => 0.2 * barbs(a, y * 0.7), tint: (a, y) => both(PALE, ASH, 0.15 + 0.5 * barbs(a, y * 0.7)) },
  );
}
/** Where a collar would be, it hangs over whatever he has on. */
function* ruff(c: Clay): Slow {
  for (let i = 0; i < 34; i++) {
    const over = i % 2,
      a = (i / 34) * tau,
      out = v3(Math.sin(a), 0.25, Math.cos(a)).normalize(),
      r = (k: number, y: number) => v3(Math.sin(a + 0.05 * Math.sin(i * 5)) * k, y + 0.5 * Math.sin(i * 2.4), Math.cos(a) * k * 1.12 - 0.7),
      long = over ? 0 : 2.2;
    yield* strand(c, [r(4.9, 233.6), r(7.7, 230.4), r(9.1 - over * 0.2, 226 - long * 0.5), r(9.3 + over * 0.3, 222.6 - long)], (t) => 1.55 * Math.sin(Math.PI * (0.2 + 0.77 * t)), down, { n: 5, bits: 6, flat: 0.25, out: () => out, tint: (t) => both(both(PALE, ASH, over ? 0.05 : 0.5), ASH, 0.4 * t * t) });
  }
}

const TRUNK: Ring[] = [
  [128.5, 3, 3, 0, -1.8],
  [131, 10.4, 8.4, 0, -1.8],
  [138, 11.4, 9, 0, -1.6],
  [150, 10.6, 8.4, 0, -0.6],
  [166, 11.8, 9, 0, 0.2],
  [186, 14, 9.8, 0, 0.6],
  [203, 14.6, 9.2, 0, -0.4],
  [212, 13.4, 8, 0, -1.4],
  [217.5, 9.4, 6.8, 0, -2.2],
  [222, 6, 5.8, 0, -2.6],
];
/** On him, `a` round from the front, at height y, and `lift` off him. */
function on(a: number, y: number, lift = 0): V3 {
  let i = 0;
  while (i < TRUNK.length - 2 && TRUNK[i + 1][0] < y) i++;
  const [, w, d, , z] = through(TRUNK)((i + clamp((y - TRUNK[i][0]) / (TRUNK[i + 1][0] - TRUNK[i][0]), 0, 1)) / (TRUNK.length - 1));
  return v3(Math.sin(a) * (w + lift), y, Math.cos(a) * (d + lift) + z);
}
const round = (a: number) => v3(Math.sin(a), 0, Math.cos(a));
/** How far the waistcoat stands open, each way from the middle. */
const gap = (y: number) => 0.62 * smoothstep(y, 190, 217) ** 1.2 + 0.015;

function* trunk(c: Clay): Slow {
  yield* loft(c, TRUNK, down, {
    n: 22,
    bits: 24,
    uv: [2, 2],
    tint: (a, y) => (y < 147 ? both(BREECH, SHOE, 0.3 * (1 - smoothstep(y, 130, 138))) : both(SHIRT, CREASE, 0.35 + 0.3 * Math.sin(a * 12 + y))),
  });
}
function* waistcoat_(c: Clay): Slow {
  const foot = (a: number) => 143 - 8.5 * bell(Math.abs(a) - 0.2, 0.2) - 1.5 * bell(Math.abs(a) - Math.PI, 0.9),
    top = (a: number) => 217 - 11 * Math.abs(Math.sin(a)) ** 5,
    // Cloth pulls from the buttons, and lies in rings where he stoops.
    fold = (a: number, y: number) => 0.24 * Math.sin(y * 0.75 + 2.4 * Math.abs(a)) * bell(y - 164, 16) + 0.18 * Math.sin(a * 7 + y * 0.12);
  yield* sheet(
    c,
    40,
    30,
    gilded,
    (u, v) => {
      const a = (u - 0.5) * tau,
        y = lerp(foot(a), top(a), v);
      return on(a, y, 0.55 + 0.8 * fold(a, y) - 0.5 * smoothstep(v, 0.96, 1));
    },
    {
      uv: [6, 6],
      tint: (u, v) => {
        const a = (u - 0.5) * tau,
          y = lerp(foot(a), top(a), v),
          stripe = Math.round(u * 40) % 4 ? 0 : 0.22,
          dark = clamp(-fold(a, y) * 2.4, 0, 1);
        return both(OLD, SHADE, stripe + 0.35 * dark + 0.55 * bell(Math.abs(a) - Math.PI / 2, 0.24) * smoothstep(y, 170, 200) + (v < 0.03 || v > 0.97 ? 0.5 : 0));
      },
    },
  );
  // Buttoned right over left, all the way down but one.
  yield* strand(c, [136, 150, 165, 180, 192].map((y) => on(0.05, y, 0.75)), () => 0.36, gilded, { n: 5, bits: 10, flat: 0.5, out: () => v3(0, 0, 1), tint: () => SHADE });
  for (const s of [-1, 1]) {
    yield* strand(c, [189, 197, 205, 212, 217].map((y) => on(s * (gap(y) + 0.05), y, 0.95)), (t) => 1.1 + 0.9 * Math.sin(Math.PI * (0.1 + 0.8 * t)), gilded, { n: 6, bits: 12, flat: 0.28, out: (t) => round(s * lerp(0.1, 0.7, t)), tint: () => both(OLD, THREAD, 0.45) });
    for (const y of [159, 176]) yield* strand(c, [0.42, 0.6, 0.78].map((a) => on(s * a, y + (a - 0.4) * 4, 0.85)), () => 0.62, gilded, { n: 5, bits: 5, flat: 0.45, out: () => round(s * 0.6), tint: () => both(OLD, SHADE, 0.5) });
  }
}
function* front(c: Clay): Slow {
  // The shirt in the opening, and a cravat that he ties himself.
  yield* sheet(
    c,
    8,
    12,
    down,
    (u, v) => {
      const s = u * 2 - 1,
        y = lerp(190, 217.6, v);
      return on(s * gap(y), y, 0.7 + 0.1 * Math.cos(s * 9));
    },
    { uv: [0.6, 0.6], tint: (u) => both(SHIRT, CREASE, Math.abs(Math.sin(u * 14)) * 0.35) },
  );
  yield* strand(c, [on(0, 219.4, 0.8), on(0.02, 213, 1.1), on(-0.03, 205, 1), on(0.02, 196, 0.8)], (t) => 1.5 + 1.1 * Math.sin(Math.PI * clamp(t * 1.15, 0, 1)), down, { n: 7, bits: 10, flat: 0.24, out: () => v3(0, 0, 1), tint: (t) => both(CRAVAT, 0x7a6f86, 0.5 + 0.5 * Math.sin(t * 40)) });
  yield* egg(c, on(0, 216.8, 1.1).toArray() as [number, number, number], [2, 1.5, 0.9], down, { n: 8, tint: () => 0x6a6076 });
}
function* fastenings(c: Clay): Slow {
  for (let i = 0; i < 6; i++) yield* disc(c, on(0.03, 141.5 + i * 9.4, 0.85), v3(0.05, 0, 1).normalize(), 1.15, 0.5, metal, (k) => both(0xffe0a0, WORN, k * k), 8);
  yield* disc(c, on(0, 206.5, 1.4), v3(0, 0.1, 1).normalize(), 0.8, 0.4, metal, () => STEEL, 8);
}
function* strap(c: Clay): Slow {
  // The back is plain, as the backs of these are, and drawn in with a strap.
  yield* strand(c, [-0.7, -0.35, 0, 0.35, 0.7].map((a) => on(Math.PI + a, 158 - 2 * Math.abs(a), 0.85)), () => 1, gilded, { n: 5, bits: 9, flat: 0.35, out: (t) => round(Math.PI + lerp(-0.7, 0.7, t)), tint: () => SHADE });
}

/* ---------- arms: the limb runs down -y ---------- */

/** Cloth on a bent arm: folds run aslant, some one way and some the other, and die out before they are round. */
const creased = (a: number, y: number) => {
  const run = (k: number, on: number, side: number) => (1 - 1.6 * Math.abs(Math.sin(y * k + on + side * 1.3 * Math.cos(a - on)))) * bell(Math.sin((a - on * 2.3) / 2), 0.62);
  return clamp(run(0.21, 0.4, 1) + run(0.27, 2, -1) + run(0.17, 3.9, 1), -1, 1);
};
const worn = (a: number, y: number) => both(SHIRT, CREASE, clamp(0.22 - 0.8 * creased(a, y), 0, 0.85));
function* upper(c: Clay): Slow {
  yield* loft(
    c,
    [
      // Inside the sleeves of the coat, or his elbows come through.
      [-52.4, 0.2, 0.2, 0, -0.5],
      [-51, 3.2, 3.2, 0, -0.6],
      [-45, 3.9, 3.7, 0, -1.8],
      [-33, 4.1, 3.9, 0, -2.6],
      [-25, 4.3, 4.1, 0, -2.8],
      [-20.4, 3.4, 3.3, 0, -2.5],
      [-15, 4.3, 4.1, 0, -1.9],
      [-6, 4.8, 4.6, 0, -0.7],
      [1.6, 4.5, 4.3, 0, 0.2],
      [4.4, 0.2, 0.2, 0, 1],
    ],
    down,
    { n: 16, bits: 34, uv: [1, 2], bump: (a, y) => 0.3 * (creased(a, y) - 1) * smoothstep(-y, 2, 10), tint: (a, y) => both(worn(a, y), CREASE, 0.7 * bell(y + 20.4, 1.6)) },
  );
  yield* strand(c, Array.from({ length: 9 }, (_, i) => ((a) => v3(Math.sin(a) * 3.8, -20.5, Math.cos(a) * 3.7 - 2.5))((i / 8) * tau)), () => 1.05, metal, { n: 5, bits: 14, flat: 0.35, out: (t) => round(t * tau), tint: (t) => both(GILT, WORN, 0.35 + 0.3 * Math.sin(t * 60)) });
}
const fore = (s: number) =>
  function* (c: Clay): Slow {
    yield* loft(
      c,
      [
        [-43, 3, 3.1, 0, -0.4],
        [-39, 3.5, 3.4, 0, -0.7],
        [-30, 3.5, 3.4, 0, -1.7],
        [-18, 3.8, 3.7, 0, -2.3],
        [-7, 4, 3.8, 0, -1.8],
        [-0.4, 3.7, 3.7, 0, -0.5],
        [3, 0.2, 0.2, 0, 0.6],
      ],
      down,
      { n: 16, bits: 28, uv: [1, 2], bump: (a, y) => 0.28 * (creased(a + 1, y) - 1) * smoothstep(-y, 0, 8), tint: (a, y) => worn(a + 1, y) },
    );
    // The cuff: folded back once, and a link in it.
    yield* loft(c, [[-47.6, 3.35, 3.85], [-47.8, 3.75, 4.25], [-43, 3.6, 4], [-41.6, 3.2, 3.5]], down, { n: 14, bits: 6, tint: (_, y) => both(SHIRT, CREASE, y < -47.5 ? 0.4 : 0) });
    yield* disc(c, v3(s * 3.7, -44.6, 0.4), v3(s, 0, 0), 0.9, 0.5, metal, () => GILT, 8);
  };
/** His hands: gilt, and worn to steel at the ends of the fingers. He keeps them folded because of what they look like when he doesn't. */
const palm = (s: number) =>
  function* (c: Clay): Slow {
    yield* loft(c, [[-10.6, 0.2, 2.4], [-9.6, 1.15, 3.7], [-6, 1.5, 3.8], [-1, 1.45, 2.7], [1.5, 1.6, 2], [4, 1.5, 1.7]], metal, {
      n: 14,
      bits: 12,
      // Four cords to the knuckles.
      bump: (a, y) => 0.2 * bell(Math.sin(a) * s + 1, 0.8) * Math.max(0, Math.cos(Math.cos(a) * 9)) * smoothstep(-y, 1, 7),
      tint: (a, y) => both(both(GILT, WORN, 0.2 + 0.35 * Math.abs(Math.sin(Math.cos(a) * 7))), WORN, 0.6 * smoothstep(-y, -3, -1)),
    });
  };
const finger = (long: number) =>
  function* (c: Clay): Slow {
    yield* loft(c, [[-long - 0.5, 0.75, 0.8], [-long + 0.6, 1.12, 1.16], [-long * 0.5, 0.86, 0.92], [-0.6, 1.2, 1.26], [0.9, 0.3, 0.3]], metal, { n: 8, bits: 8, tint: (_, y) => both(GILT, WORN, 0.15 + 0.55 * bell(y + long * 0.5, long * 0.3)) });
  };
const tip = (long: number) =>
  function* (c: Clay): Slow {
    // The last joint is a point, with one flat side.
    yield* loft(c, [[-long - 0.8, 0.04, 0.08, 0, 0.2], [-long * 0.78, 0.36, 0.66], [-long * 0.4, 0.66, 0.92], [0, 0.98, 1.02], [0.7, 0.3, 0.3]], metal, { n: 8, bits: 8, tint: (_, y) => both(GILT, STEEL, smoothstep(-y, long * 0.12, long * 0.6)) });
  };

/* ---------- legs: one straight line to the floor, with the edges on the inside ---------- */

/** A strip of blade down the inside of a leg. Shut, they lie against each other. All one colour: seen edge on, a change of colour across it twinkles. */
function* edge(c: Clay, s: number, y0: number, y1: number, x: (y: number) => number, deep: (y: number) => number): Slow {
  yield* sheet(
    c,
    2,
    10,
    metal,
    (u, v) => {
      const k = (u * 0.6 - 0.3) * s,
        y = lerp(y1, y0, v);
      return v3(s * (x(y) - 0.35 * (1 - k * k)), y, -k * deep(y));
    },
    { uv: [0.2, 3], tint: () => 0xd5dde2 },
  );
}
const thigh = (s: number) =>
  function* (c: Clay): Slow {
    const rings: Ring[] = [[-67, 3.4, 4.6], [-65, 4.1, 5.3], [-61, 4, 5.2], [-54, 3.9, 5.2], [-34, 4.6, 6], [-8, 5.4, 7.2, s * 0.3], [3, 5.3, 6.9, s * 0.4, -0.5], [6, 3, 4, s * 0.4, -0.6]];
    yield* loft(c, rings, down, { n: 14, bits: 18, uv: [1, 3], bump: (a, y) => 0.16 * Math.sin(y * 0.5 + a * 2) * bell(y + 56, 9), tint: (a, y) => both(BREECH, both(SHOE, 0x9a94a6, Math.abs(Math.cos(a)) > 0.97 ? 1 : 0), y < -61.5 ? 0.6 : 0.12 + 0.2 * Math.abs(Math.cos(a))) });
    yield* disc(c, v3(s * 4, -63, 0.6), v3(s, 0, 0.1).normalize(), 1.2, 0.5, metal, (k) => both(0xffe0a0, WORN, k), 8);
    yield* edge(c, s, -8, -60, (y) => -(y > -34 ? lerp(4.6, 5.05, (y + 34) / 26) : lerp(3.9, 4.6, (y + 54) / 20)) + 0.25, (y) => 2.6 + (y + 60) * 0.02);
  };
const shin = (s: number) =>
  function* (c: Clay): Slow {
    yield* loft(c, [[-64, 2.1, 3.1, s * -0.2], [-54, 2, 2.9, s * -0.2], [-32, 2.7, 3.9, s * -0.1, -0.4], [-13, 3.6, 5.2, 0, -0.8], [0, 3.6, 4.8], [3, 2.4, 3.4]], down, {
      n: 18,
      bits: 16,
      uv: [1, 3],
      // Ribbed, with a clock up the side: the one vanity.
      tint: (a, y) => both(both(ROSE, 0x7e4640, Math.round((a / tau) * 18) % 2 ? 0.32 : 0), 0xf0cdb8, Math.abs(Math.sin(a) * s - 1) < 0.03 && y < -24 && Math.sin(y * 1.1) > -0.2 ? 0.6 : 0),
    });
    yield* edge(c, s, -4, -61, (y) => -(y > -13 ? 3.6 : y > -32 ? lerp(2.8, 3.6, (y + 32) / 19) : 2.2 + (y + 61) * 0.021) + 0.2, (y) => 1.5 + (y + 61) * 0.016);
  };
function* foot(c: Clay): Slow {
  const of = through([[-5.4, 0.1, 0.4], [-4.6, 1.7, 4.8], [-1, 2.9, 11], [4, 2.9, 9.2], [10, 2.6, 5.3], [17, 1.7, 3.3], [25, 0.12, 1.2]]);
  yield* sheet(
    c,
    12,
    18,
    down,
    (u, v) => {
      const [z, w, h] = of(v),
        a = lerp(0, Math.PI, u);
      return v3(Math.cos(a) * w * (0.86 + 0.14 * Math.sin(a)), -9.6 + Math.max(0, Math.sin(a)) ** 0.8 * h, z);
    },
    { tint: (u, v) => both(SHOE, 0x8a8494, 0.55 * bell(u - 0.42, 0.12) * smoothstep(v, 0.4, 0.7) + (u < 0.05 || u > 0.95 ? 0.35 : 0)) },
  );
  yield* disc(c, v3(0, -4.2, 9.4), v3(0, 0.86, 0.5).normalize(), 1.7, 0.6, metal, (k) => both(0xffe0a0, WORN, k * 0.8), 10);
}

/* ---------- putting it on him ---------- */

/** What of the figure's own model is replaced: everything that hangs on these. */
const OURS = /^(hips|chest|neck2?|head|(eye|lid|bill|arm|fore|hand|thigh|shin|foot)[LRTB]|[fg][LR]\d)$/;
const FINGERS = [[5, 4.6], [6, 5.6], [6.6, 6], [5.6, 5.2]];

interface Cut {
  /** The figure's own model without what is modelled here. */
  rest: T.BufferGeometry;
  /** The cloth by its name: the game may have been closed since, and every sheet painted anew. */
  made: { shape: T.BufferGeometry; tex?: (typeof SHEETS)[number]; map: T.Texture; glow: number }[];
}
let cut: Cut | null = null,
  cutting: Promise<void> | null = null;

const bodyOf = (fig: Figure) => fig.node.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh;

function* all(c: Clay, bones: T.Skeleton): Slow {
  const cm = new T.Matrix4().makeScale(0.01, 0.01, 0.01),
    is = (name: string) => rest(bones, name).i,
    /** Modelled in the frame of one bone, and fast to it, or to another. */
    at = (name: string, to = name) => {
      const { from } = rest(bones, name),
        i = is(to);
      c.hang(from.multiply(cm), () => [i, i, 0]);
    },
    along = (to: (y: number) => Hold) => c.hang(cm, (p) => to(p.y)),
    [hips, chest, n1, n2, top] = ['hips', 'chest', 'neck', 'neck2', 'head'].map(is),
    spine = (y: number): Hold => (y < 194 ? [hips, chest, smoothstep(y, 146, 172)] : [chest, n1, smoothstep(y, 216, 226)]);
  at('head');
  yield* head(c);
  for (const [k, s] of [['L', 1], ['R', -1]] as const) {
    at('eye' + k, 'head');
    yield* socket(s)(c);
    at('eye' + k);
    yield* eye(s)(c);
    at('lid' + k);
    yield* lid(c);
  }
  at('billT');
  yield* blade(1)(c);
  at('billB');
  yield* blade(-1)(c);
  along((y) => (y < 243 ? [n1, n2, smoothstep(y, 224, 240)] : [n2, top, smoothstep(y, 246, 256)]));
  yield* neck(c);
  at('root', 'neck');
  yield* ruff(c);
  along(spine);
  for (const work of [trunk, waistcoat_, front, fastenings, strap]) yield* work(c);
  for (const [k, s] of [['L', 1], ['R', -1]] as const) {
    for (const [bone, work] of [['arm', upper], ['fore', fore(s)], ['hand', palm(s)], ['thigh', thigh(s)], ['shin', shin(s)], ['foot', foot]] as const) {
      at(bone + k);
      yield* work(c);
    }
    for (const [i, [a, b]] of FINGERS.entries()) {
      at(`f${k}${i}`);
      yield* finger(a)(c);
      at(`g${k}${i}`);
      yield* tip(b)(c);
    }
  }
}

async function make() {
  const skin = new Skin(),
    fig = await loadFigure(url, skin, true),
    bare = bodyOf(fig),
    { index, attributes } = bare.geometry,
    { skinIndex, skinWeight } = attributes,
    names = bare.skeleton.bones.map((b) => b.name),
    ours = names.map((n) => OURS.test(n)),
    c = new Clay();
  // The bone that has most of a corner has all of its triangle.
  const mine = (v: number) => {
    let best = 0;
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(v, k) > skinWeight.getComponent(v, best)) best = k;
    return ours[skinIndex.getComponent(v, best)];
  };
  const left: number[] = [];
  for (let i = 0; i < index!.count; i += 3) if (!mine(index!.getX(i))) left.push(index!.getX(i), index!.getX(i + 1), index!.getX(i + 2));
  const kept = new T.BufferGeometry();
  for (const [n, a] of Object.entries(attributes)) kept.setAttribute(n, a);
  kept.setIndex(left);
  // A little at a time, wherever he is wanted first: somebody may be playing meanwhile.
  let from = performance.now();
  await c.knead(all(c, bare.skeleton), async () => {
    if (performance.now() - from < 2.5) return;
    await new Promise((r) => setTimeout(r));
    from = performance.now();
  });
  cut = {
    rest: kept,
    made: c.dress(skin, bare.skeleton).map((o) => {
      const u = (o.material as T.ShaderMaterial).uniforms;
      return { shape: o.geometry, tex: SHEETS.find((s) => texture(s) === u.map.value), map: u.map.value, glow: u.uGlow.value };
    }),
  };
  fig.dispose();
  skin.dispose();
}
/** Once for all of him, wherever he stands. Await it before a figure is dressed. */
export const cutOut = () =>
  (cutting ??= make().catch((e) => {
    cutting = null;
    throw e;
  }));

/** Put it on a figure that has just been loaded. */
export function dressed(fig: Figure) {
  const bare = bodyOf(fig);
  if (!cut || !bare) return;
  const skin = (bare.material as T.ShaderMaterial).userData.skin as Skin,
    on = new T.Group();
  bare.geometry = cut.rest;
  for (const { shape, tex, map, glow } of cut.made) {
    const o = new T.SkinnedMesh(shape, skin.material(tex ? texture(tex) : map, { glow }));
    o.bind(bare.skeleton, new T.Matrix4());
    o.boundingSphere = bare.boundingSphere;
    on.add(o);
  }
  temper(on, skin);
  bare.parent!.add(on);
}
/**
 * 0 to 1 each: how much the waistcoat shines by itself, and how far the gilt goes out of everything on him that cuts. Then it is blue
 * steel, and dark, because what he lifts it against is a pale sky.
 */
export function shines(skin: Skin) {
  const [gilt, blades] = ['snellcloth', 'snellmetal'].map((tex) => skin.materials.find((m) => m.uniforms.map.value === texture(tex))!.uniforms),
    own = (gilt.uTint = { value: new T.Color(1, 1, 1) }),
    cold = (blades.uTint = { value: new T.Color(1, 1, 1) });
  return (waistcoat: number, steel: number) => {
    gilt.uGlow.value = waistcoat * 0.85;
    own.value.setScalar(1 + 0.45 * waistcoat);
    cold.value.setRGB(1 - 0.72 * steel, 1 - 0.6 * steel, 1 - 0.36 * steel);
  };
}
