/**
 * What Master Murrey is made of: an old badger, dyed so often that nobody has seen his stripes for years. A broad black face with two wet eyes in it, a beard one
 * could wring out, a cap of felt with a rag of each of his three good colours in the brim, shoulders that have come down, and hands with a ring round
 * the arm for every vat they were ever in. In the middle of him his shirt, the one thing that never took: that is where to strike.
 *
 * Everything on him is painted twice, wet and dry (`Dyed.two`), and `Steeping` goes from the one to the other while the room drains: from the cap downwards,
 * and as the black leaves him the stripes come up. What stands in the vat has always the colour that is in it.
 *
 * Frames: the body's 0 is 0.9 m over the floor, inside the vat; the head turns where the neck comes in, face along +z; a lid's and an eye's own middle;
 * an arm lies along +z from its joint; a hand holds a pole that goes through it along y, and its wrist is at z = WRIST.
 */
import * as T from 'three';
import type { Coat, Mason } from '../areas/mason';
import type { V3 } from '../game/types';
import { calm } from '../look/air';
import { bell, Clay, egg, mixed, sheet, strand, v3, way, type Slow } from './clay';

const { clamp, lerp, smoothstep } = T.MathUtils,
  tau = Math.PI * 2;
const cloth = { tex: 'dyed', cell: 99, solid: false } as const satisfies Coat,
  fur = { tex: 'roving', cell: 99, solid: false } as const satisfies Coat,
  felt = { tex: 'felt', cell: 99, solid: false } as const satisfies Coat;
/** Wet, and dry. */
type Pair = readonly [number, number];
const COAT: Pair = [0x2a2430, 0x55505a],
  FOLD: Pair = [0x15121a, 0x38343d],
  APRON: Pair = [0x65526a, 0x8f8488],
  HEM: Pair = [0x836e88, 0xa89c9c],
  BLACK: Pair = [0x3b3340, 0x46404a],
  STRIPE: Pair = [0x5a4e5e, 0xeee6d8],
  DEEP: Pair = [0x17131b, 0x2a252d],
  BEARD: Pair = [0x62566a, 0xe8e1d6],
  TIP: Pair = [0x2c2532, 0xa8a19c],
  CAP: Pair = [0x43344c, 0x6d5f6c],
  ROLL: Pair = [0x5e4a66, 0x8a7a84],
  HAND: Pair = [0x2d2730, 0x3c363e],
  LINEN = 0xcfc6b8;
const both = (a: Pair, b: Pair, k: number): Pair => [mixed(a[0], b[0], k), mixed(a[1], b[1], k)];

/** Clay that remembers what each point is going to look like when it is dry, and how much it takes on of whatever he stands in. */
export class Dyed extends Clay {
  readonly notes: { dry: number[]; soak: number[]; at: number[] }[] = [];
  private known = new Map<unknown, (typeof this.notes)[number]>();
  private next: { dry: number; soak: number } | null = null;
  private c = new T.Color();
  /** For a `tint`: gives back the wet one. */
  two([wet, dry]: Pair, soak = 0) {
    this.next = { dry, soak };
    return wet;
  }
  override point(...a: Parameters<Clay['point']>) {
    super.point(...a);
    const [l, p, , , , tint] = a;
    let n = this.known.get(l);
    if (!n) this.known.set(l, (n = { dry: [], soak: [], at: [] })), this.notes.push(n);
    const c = this.c.set(this.next?.dry ?? tint);
    n.dry.push(c.r, c.g, c.b);
    n.soak.push(this.next?.soak ?? 0);
    n.at.push(p.x, p.y, p.z);
    this.next = null;
  }
}

/** Him, steeped, and how he comes out of it. */
export class Steeping {
  private all: { own: T.BufferAttribute; wet: Float32Array; dry: Float32Array; soak: number[]; when: Float32Array }[] = [];
  private skins: { value: number }[] = [];
  private last = '';
  private c = new T.Color();
  /** `when`: how far through it a point's turn comes, 0 to 1. */
  add(part: { node: T.Object3D; skin: { uniforms: { uWet: { value: number } } } }, clay: Dyed, when: (p: V3) => number, wet = 0) {
    const p = v3();
    part.node.children.forEach((o, i) => {
      const { dry, soak, at } = clay.notes[i],
        own = (o as T.Mesh).geometry.attributes.color as T.BufferAttribute;
      own.setUsage(T.DynamicDrawUsage);
      this.all.push({ own, wet: (own.array as Float32Array).slice(), dry: new Float32Array(dry), soak, when: Float32Array.from(soak, (_, k) => clamp(when(p.set(at[k * 3], at[k * 3 + 1], at[k * 3 + 2])), 0, 1)) });
    });
    if (wet) this.skins.push(Object.assign(part.skin.uniforms.uWet, { value: wet, full: wet }) as { value: number });
  }
  /** In this colour, and so far dry: 0 as he stands in it, 1 when it has all run off him. */
  paint(colour: T.Color, k: number) {
    const key = colour.getHexString() + k.toFixed(3);
    if (key === this.last) return;
    this.last = key;
    // Dye on black cloth is darker than dye in a tub.
    const c = this.c.copy(colour).multiplyScalar(0.62);
    for (const { own, wet, dry, soak, when } of this.all) {
      const to = own.array as Float32Array;
      for (let i = 0, j = 0; i < soak.length; i++, j += 3) {
        // Whoever would rather see less move sees him go pale all over, and slowly.
        const t = calm ? k : clamp((k * 1.3 - when[i]) / 0.3, 0, 1),
          d = t * t * (3 - 2 * t),
          s = soak[i];
        to[j] = lerp(lerp(wet[j], c.r, s), dry[j], d);
        to[j + 1] = lerp(lerp(wet[j + 1], c.g, s), dry[j + 1], d);
        to[j + 2] = lerp(lerp(wet[j + 2], c.b, s), dry[j + 2], d);
      }
      own.needsUpdate = true;
    }
    for (const u of this.skins as { value: number; full: number }[]) u.value = u.full * (1 - k);
  }
}

/* ---------- the body ---------- */
/** Height, how wide, how deep, and how far forward. */
const TRUNK = [
  [-0.55, 0.84, 0.82, 0],
  [0, 0.82, 0.8, 0],
  [0.45, 0.78, 0.78, 0.03],
  [0.85, 0.72, 0.7, 0.05],
  [1.15, 0.69, 0.6, 0.04],
  [1.38, 0.69, 0.51, 0.01],
  [1.55, 0.6, 0.43, -0.01],
  [1.67, 0.45, 0.36, -0.02],
  [1.78, 0.3, 0.28, -0.02],
  [1.9, 0.24, 0.24, 0],
];
const along = new T.CatmullRomCurve3(TRUNK.map(([, x, z, f]) => v3(x, z, f)));
/** A point of him: round from the front towards his left, and so high. */
function trunk(a: number, y: number, lift = 0): V3 {
  let i = 0;
  while (i < TRUNK.length - 2 && TRUNK[i + 1][0] < y) i++;
  const k = clamp((y - TRUNK[i][0]) / (TRUNK[i + 1][0] - TRUNK[i][0]), 0, 1),
    q = along.getPoint((i + k) / (TRUNK.length - 1)),
    low = 1 - smoothstep(y, 0.9, 1.5),
    fold = 0.02 * low * Math.sin(a * 9 + y * 2.2) + 0.012 * Math.sin(a * 4 - y * 5),
    // Under the dye it draws in: when he leans out, his hem mustn't come through the bottom of the vat.
    hem = lerp(0.42, 1, smoothstep(y, -0.44, -0.02));
  return v3(Math.sin(a) * (q.x + fold + lift) * hem, y, (Math.cos(a) * (q.y + fold + lift) + q.z) * hem);
}
const round = (u: number) => (u - 0.5) * tau;
/** How far up it has crept: cloth drinks. */
const crept = (a: number, y: number) => 1 - smoothstep(y + 0.09 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 13), 0.42, 0.98);

export function* trunkOf(m: Dyed): Slow {
  yield* sheet(m, 44, 24, cloth, (u, v) => trunk(round(u), lerp(-0.42, 1.9, v)), {
    uv: [3, 1.6],
    tint: (u, v) => {
      const a = round(u),
        y = lerp(-0.42, 1.9, v);
      return m.two(both(COAT, FOLD, 0.5 - 0.5 * Math.sin(a * 9 + y * 2.2)), 0.85 * crept(a, y));
    },
  });
  // The apron. Its bib has slipped, as they do.
  const top = (s: number) => 1.08 + 0.14 * Math.abs(s) ** 2 + 0.02 * Math.sin(s * 5),
    wide = (y: number) => lerp(1.5, 0.66, smoothstep(y, 0.5, 1.02));
  yield* sheet(
    m,
    26,
    12,
    cloth,
    (u, v) => {
      const s = u * 2 - 1,
        y = lerp(-0.36, top(s), v);
      return trunk(s * wide(y), y, 0.035 + 0.012 * Math.sin(s * 8 + y));
    },
    {
      uv: [1.6, 1],
      tint: (u, v) => {
        const s = u * 2 - 1,
          y = lerp(-0.36, top(s), v);
        return m.two(both(both(APRON, COAT, 0.35 + 0.35 * Math.sin(s * 8 + y)), HEM, v > 0.95 || Math.abs(s) > 0.95 ? 1 : 0), 0.9 * crept(s * 1.4, y));
      },
    },
  );
  // Its hem, turned over, and the strap round his neck that it hangs from.
  yield* strand(m, [-1, -0.5, 0, 0.5, 1].map((s) => trunk(s * 0.66, top(s), 0.045)), () => 0.032, cloth, { n: 6, bits: 14, out: () => v3(0, 0, 1), tint: () => m.two(HEM), uv: [0.2, 1] });
  for (const s of [-1, 1])
    yield* strand(m, [trunk(s * 0.62, 1.14, 0.05), trunk(s * 0.54, 1.32, 0.065), trunk(s * 0.6, 1.5, 0.07), trunk(s * 0.85, 1.66, 0.06), trunk(s * 1.6, 1.74, 0.03)], (t) => 0.075 - 0.015 * t, cloth, { n: 6, bits: 12, flat: 0.3, out: (t) => way(s * lerp(0.6, 1.3, t), 0.6 * t), tint: () => m.two(HEM), uv: [0.2, 1.2] });
  // The edges of the coat, thick with everything that dried on them.
  for (const s of [-1, 1])
    yield* strand(m, [trunk(s * 0.34, 0.9, 0.02), trunk(s * 0.42, 1.15, 0.035), trunk(s * 0.64, 1.42, 0.045), trunk(s * 1.05, 1.62, 0.055)], (t) => 0.05 + 0.02 * Math.sin(t * Math.PI), cloth, { n: 6, bits: 10, flat: 0.5, out: () => way(s * 0.6, 0.1), tint: () => m.two(both(COAT, FOLD, 0.35)), uv: [0.3, 1] });
}

/** The shirt: a breast of it, where the coat won't close any more, and a collar. The one white thing in the room, whichever room it is. */
export function* shirtOf(m: Dyed, glow: number): Slow {
  const linen = { ...cloth, tex: 'roving', glow } as const satisfies Coat;
  const open = (y: number) => 0.3 + 0.36 * smoothstep(y, 0.95, 1.6);
  yield* sheet(
    m,
    20,
    10,
    linen,
    (u, v) => {
      const s = u * 2 - 1,
        y = lerp(0.9, 1.74, v);
      return trunk(s * open(y), y, 0.02 * smoothstep(y, 0.94, 1.1) + 0.006 * Math.sin(s * 12));
    },
    {
      uv: [0.8, 0.8],
      tint: (u, v) => {
        const s = u * 2 - 1,
          stain = 1 - smoothstep(v + 0.05 * Math.sin(s * 7) + 0.03 * Math.sin(s * 17), 0.1, 0.26);
        let c = mixed(LINEN, 0x8c8078, 0.5 * bell(Math.sin(s * 8), 0.35));
        // It isn't quite true that it never took.
        for (const [x, y, r, dye] of [[-0.75, 0.62, 0.05, 0x9c3a48], [0.8, 0.7, 0.06, 0x5068a0], [0.62, 0.5, 0.045, 0xb8923c], [-0.55, 0.46, 0.04, 0x5068a0]]) c = mixed(c, dye, 0.8 * bell(Math.hypot((s - x) * 0.45, v - y), r));
        return m.two([c, c], 0.6 * stain);
      },
    },
  );
  for (let i = 0; i < 2; i++) yield* egg(m, trunk(0.05, 1.2 + i * 0.17, 0.035).toArray() as [number, number, number], [0.034, 0.034, 0.016], linen, { n: 8, tint: () => 0x4a3c48 });
  // Two points of a collar, turned down over the coat.
  const line = (a: number): [number, number][] => {
    const front = bell(a, 0.62);
    return [[0.29, 1.68], [0.31, 1.84], [0.325, 1.92], [0.36, 1.925], [0.42 + 0.03 * front, 1.83], [0.47 + 0.05 * front, 1.74 - 0.17 * front]];
  };
  yield* sheet(
    m,
    30,
    5,
    linen,
    (u, v) => {
      const a = lerp(0.2, tau - 0.2, u),
        k = clamp(v, 0, 1) * 5,
        i = Math.min(4, Math.floor(k)),
        l = line(a > Math.PI ? a - tau : a),
        r = lerp(l[i][0], l[i + 1][0], k - i);
      return v3(Math.sin(a) * r, lerp(l[i][1], l[i + 1][1], k - i), Math.cos(a) * r - 0.02);
    },
    { uv: [1.4, 0.4], tint: (_, v) => mixed(LINEN, 0x8c8078, v > 0.97 ? 0.7 : v < 0.3 ? 0.5 : 0) },
  );
}

/* ---------- the head ---------- */
/** Where the left eye is; the other is its mirror. */
export const EYE = v3(0.163, 0.36, 0.3);
const MID = v3(0, 0.36, 0),
  SIZE = v3(0.4, 0.37, 0.37),
  /** Where it swells and gives: round, up, how wide and how high that is, and how far. */
  FORMS = [
    [0, -0.42, 0.42, 0.34, 0.44], // the muzzle
    [0, 0.42, 0.5, 0.24, 0.05], // the brow
    [0.47, 0.0, 0.2, 0.17, -0.17], // where the eyes lie
    [-0.47, 0.0, 0.2, 0.17, -0.17],
    [1.0, -0.5, 0.4, 0.32, 0.12], // jowls
    [-1.0, -0.5, 0.4, 0.32, 0.12],
  ] as const;
function on(a: number, e: number, lift = 0): V3 {
  const d = way(a, e);
  let k = 1;
  for (const [x, y, w, h, up] of FORMS) k += up * bell(a - x, w) * bell(e - y, h);
  return d.clone().multiply(SIZE).multiplyScalar(k).add(MID).addScaledVector(d, lift);
}
/** White from the nose over the crown, and along each cheek: a badger's, if one could see it. */
function pelt(a: number, e: number): Pair {
  const s = Math.abs(a),
    up = clamp((e + 0.55) / 1.3, 0, 1),
    blaze = 1 - smoothstep(s, 0.1 + 0.07 * up, 0.19 + 0.1 * up),
    cheek = bell(e + 0.42 + 0.1 * (s - 1), 0.17) * smoothstep(s, 0.5, 0.8) * (1 - smoothstep(s, 1.7, 2.2));
  const c = both(BLACK, STRIPE, Math.max(e > -0.5 ? blaze : 0, cheek));
  return both(c, DEEP, 0.85 * bell(s - 0.45, 0.22) * bell(e, 0.2) + 0.7 * smoothstep(-e, 0.75, 1.2));
}
/** Goes thin to its end, and is never quite straight. */
const lock = (r: number) => (t: number) => r * (0.75 + 0.5 * Math.sin(Math.min(1, t * 1.5) * Math.PI) * 0.6) * (1 - t ** 2.4);

export function* headOf(m: Dyed): Slow {
  yield* strand(m, [v3(0, -0.24, -0.04), v3(0, 0.0, -0.03), v3(0, 0.2, 0)], () => 0.21, fur, { n: 12, bits: 4, out: () => v3(0, 0, 1), tint: () => m.two(DEEP) });
  yield* sheet(m, 38, 22, fur, (u, v) => on(round(u), (v - 0.5) * Math.PI), { uv: [2.2, 1.2], tint: (u, v) => m.two(pelt(round(u), (v - 0.5) * Math.PI)) });
  // A nose, always wet, and what goes down from it.
  yield* egg(m, [0, 0.235, 0.535], [0.075, 0.052, 0.05], fur, { n: 14, bump: (a, e) => 0.12 * bell(e - 0.5, 0.5) - 0.3 * bell(Math.abs(a) - 0.75, 0.22) * bell(e + 0.35, 0.3), tint: (d) => m.two([mixed(0x120f15, 0xb09cae, 0.75 * bell(d.y - 0.72, 0.2) * bell(d.x + 0.25, 0.4)), mixed(0x1a161b, 0x6a6068, 0.8 * bell(d.y - 0.75, 0.25))]) });
  yield* strand(m, [v3(0, 0.2, 0.555), v3(0, 0.14, 0.54), v3(0, 0.09, 0.5)], () => 0.012, fur, { n: 4, bits: 3, tint: () => m.two(DEEP) });
  for (const s of [-1, 1]) yield* side(m, s);
  yield* beard(m);
  yield* cap(m);
}
function* side(m: Dyed, s: number): Slow {
  // An ear like a small spoon, pale round the edge.
  yield* egg(m, [s * 0.385, 0.42, -0.03], [0.055, 0.115, 0.095], fur, { n: 10, tint: (d) => m.two(both(BLACK, both(STRIPE, DEEP, d.z * s > 0.1 ? 0.2 : 0), smoothstep(Math.abs(d.y) + Math.abs(d.z), 0.75, 1.2))) });
  yield* egg(m, [s * 0.418, 0.41, -0.005], [0.034, 0.07, 0.055], fur, { n: 10, tint: () => m.two(DEEP) });
  // Bags, two under each eye: it is years since he slept lying down.
  for (const [low, r, k] of [[0.105, 0.022, 0.5], [0.15, 0.018, 0.25]])
    yield* strand(m, [-0.085, -0.045, 0, 0.05, 0.1].map((x, i) => v3(s * (EYE.x + x), EYE.y - low + [0.035, 0.008, -0.004, 0.0, 0.03][i], EYE.z + 0.062 - 0.35 * Math.abs(x + 0.02) - (low - 0.1) * 0.1)), (t) => r * Math.sin(Math.PI * clamp(t, 0.08, 0.92)), fur, { n: 6, bits: 8, out: () => v3(0, 0, 1), tint: () => m.two(both(BLACK, STRIPE, k)) });
  // And along the lower lid, what hasn't run over yet.
  yield* strand(m, [-1, -0.5, 0, 0.5, 1].map((k) => v3(s * EYE.x + k * 0.072, EYE.y - 0.05 - 0.014 * (1 - k * k), EYE.z + 0.05 + 0.026 * (1 - k * k))), (t) => 0.012 * Math.sin(Math.PI * clamp(t, 0.1, 0.9)), fur, { n: 5, bits: 8, out: () => v3(0, 0, 1), tint: () => m.two([0xe0b8b4, 0xc8b0aa]) });
  // Eyebrows that go up in the middle. There is nothing he can do about that.
  for (let i = 0; i < 10; i++) {
    const t = i / 9,
      from = v3(s * lerp(0.055, 0.27, t), lerp(0.505, 0.445, t) + 0.012 * Math.sin(i * 2.3), lerp(0.385, 0.305, t)),
      out = v3(s * lerp(0.02, 0.09, t), lerp(0.05, -0.012, t), lerp(0.045, 0.05, t));
    yield* strand(m, [from, from.clone().addScaledVector(out, 0.6).add(v3(0, 0.012, 0.01)), from.clone().add(out)], lock(0.023), fur, { n: 4, bits: 3, flat: 0.6, out: () => v3(0, 0.3, 1), tint: (k) => m.two(both(BEARD, TIP, 0.55 - 0.4 * k)) });
  }
  // Moustache: down on both sides, and wet at the ends.
  for (let i = 0; i < 6; i++) {
    const w = 0.12 + i * 0.03,
      y = 0.02 - i * 0.022 + 0.014 * Math.sin(i * 4);
    yield* strand(m, [v3(s * 0.02, 0.165 - i * 0.012, 0.545 - i * 0.004), v3(s * (0.05 + w * 0.35), 0.15 - i * 0.02, 0.535 - i * 0.02), v3(s * w, y + 0.03, 0.475 - i * 0.025), v3(s * (w + 0.02), y - 0.09, 0.44 - i * 0.02)], lock(0.034), fur, { n: 5, bits: 6, flat: 0.7, out: () => v3(s * 0.3, 0, 1), tint: (k) => m.two(both(BEARD, TIP, 0.35 * (i % 2) + 0.5 * k)), uv: [0.2, 0.5] });
  }
}
/** Heavy with water: it hangs in ropes that end in points. */
function* beard(m: Dyed): Slow {
  yield* egg(m, [0, -0.02, 0.27], [0.27, 0.26, 0.17], fur, { n: 18, bump: (a) => 0.05 * Math.sin(a * 11), uv: [1.2, 0.8], tint: (d) => m.two(both(BEARD, TIP, 0.5 - 0.5 * d.y + 0.25 * Math.sin(Math.atan2(d.x, d.z) * 11))) });
  for (const [n, r0, y0, long, thick] of [[11, 1, -0.02, 0.4, 0.06], [9, 0.84, 0.05, 0.62, 0.056]] as const)
    for (let i = 0; i < n; i++) {
      const s = (i / (n - 1)) * 2 - 1,
        q = 0.5 + 0.5 * Math.sin(i * 5.1 + n),
        x = s * 0.25 * r0,
        z = 0.27 + 0.17 * Math.sqrt(Math.max(0.05, 1 - s * s * 0.9)) * (n < 11 ? 1.12 : 1),
        end = y0 - long * (1 - 0.5 * s * s) * (0.86 + 0.2 * q);
      yield* strand(m, [v3(x, y0 + 0.09, z - 0.03), v3(x * 1.05, lerp(y0, end, 0.35), z + 0.02), v3(x * 0.8 + 0.02 * Math.sin(i * 3), lerp(y0, end, 0.72), z + 0.045), v3(x * 0.52, end, z + 0.035 + 0.03 * q)], lock(thick), fur, { n: 5, bits: 7, flat: 0.7, out: () => way(s * 0.9, 0), tint: (t) => m.two(both(BEARD, TIP, 0.75 * t + 0.3 * (q - 0.5))), uv: [0.25, 0.6] });
    }
}
/** Where the cap begins, going round: a little back, and down behind. */
const brim = (a: number) => lerp(0.42, 0.12, smoothstep(Math.abs(a), 0.6, 2.6));
function* cap(m: Dyed): Slow {
  yield* sheet(
    m,
    36,
    12,
    felt,
    (u, v) => {
      const a = round(u),
        e = lerp(brim(a), Math.PI / 2, v),
        d = way(a, e),
        full = Math.sin(clamp(v * 1.25, 0, 1) * Math.PI) * 0.06,
        // Felt keeps the shape of whatever it was last put down on.
        dent = 0.1 * bell(d.x - 0.25, 0.28) * bell(d.z - 0.1, 0.4) * smoothstep(v, 0.45, 0.9);
      return v3(d.x * (0.425 + full), 0.36 + d.y * (0.53 + full * 0.5) - dent, d.z * (0.405 + full)).add(v3(-0.05, -0.02, -0.09).multiplyScalar(smoothstep(v, 0.3, 1)));
    },
    { uv: [2, 1], tint: (_, v) => m.two(both(both(CAP, FOLD, 0.45 * (1 - smoothstep(v, 0, 0.25))), ROLL, 0.35 * bell(v - 0.62, 0.05) + 0.3 * bell(v - 0.4, 0.04))) },
  );
  const ring = (a: number, up = 0) => {
    const d = way(a, brim(a));
    return v3(d.x * 0.45, 0.36 + d.y * 0.5 + up, d.z * 0.435);
  };
  yield* strand(m, Array.from({ length: 25 }, (_, i) => ring((i / 24) * tau > Math.PI ? (i / 24 - 1) * tau : (i / 24) * tau, 0.008 * Math.sin(i * 2.1))), (t) => 0.05 + 0.006 * Math.sin(t * 40), felt, { n: 7, bits: 36, out: (t) => way(t * tau, 0), tint: (t) => m.two(both(ROLL, CAP, 0.4 + 0.4 * Math.sin(t * 31))), uv: [0.3, 3] });
  // A rag of each of the three good ones. They stay: he made them.
  for (const [i, c] of [0xb8283a, 0x3f6cc0, 0xdca630].entries()) {
    const a = -0.86 - i * 0.26,
      foot = ring(a, 0.02).addScaledVector(way(a, 0), 0.045),
      long = 0.17 - 0.02 * i;
    yield* strand(m, [foot.clone().addScaledVector(way(a, 0), -0.05).add(v3(0, 0.06, 0)), foot.clone().add(v3(0, 0.03, 0)), foot.clone().addScaledVector(way(a, 0), 0.025).add(v3(0, -long * 0.45, 0)), foot.clone().addScaledVector(way(a, 0), 0.02).add(v3(0.012 * i, -long, 0))], (t) => 0.05 * (1 - 0.2 * t), felt, { n: 4, bits: 4, flat: 0.25, out: () => way(a, 0), tint: () => mixed(c, 0x3a3038, 0.18) });
  }
}

/** One eye, round its own middle. All of it is lit; what isn't pale is only dark. */
export function* eyeOf(m: Clay): Slow {
  const lit = { tex: 'plain', cell: 99, solid: false, glow: 0.78 } as const satisfies Coat,
    R = 0.096,
    dot = (r: number, out: number, tint: (u: number, v: number) => number, n = 16, x = 0, y = 0): Slow => sheet(m, n, 2, lit, (u, v) => {
      const p = v3(x + Math.cos(u * tau) * r * (1 - v * 0.998), y + Math.sin(u * tau) * r * (1 - v * 0.998), 0);
      return p.setZ(Math.sqrt(Math.max(0, R * R - p.x * p.x - p.y * p.y)) + out);
    }, { nor: () => v3(0, 0, 1), tint });
  yield* egg(m, [0, 0, 0], [R, R, R], lit, { n: 16, tint: (d) => mixed(0x241c22, 0xfaf3e2, smoothstep(d.z, 0.3, 0.6)) });
  yield* dot(0.041, 0.002, (u, v) => mixed(0x9a6a34, 0xe0b060, v * 1.4 + 0.25 * Math.sin(u * tau * 9)));
  yield* dot(0.02, 0.004, () => 0x140f14);
  // It stands full.
  yield* dot(0.015, 0.007, () => 0xffffff, 8, -0.024, 0.028);
  yield* dot(0.008, 0.007, () => 0xffffff, 6, 0.02, -0.022);
}
/** Both upper lids, on one hinge that goes through both eyes. They hang lower on the outside. */
export function* lidsOf(m: Dyed): Slow {
  for (const s of [-1, 1])
    yield* sheet(
      m,
      14,
      7,
      fur,
      (u, v) => {
        const a = (u - 0.5) * 2.5,
          edge = 0.42 - 0.3 * s * Math.sin(a) + 0.25 * (1 - Math.cos(a)),
          f = lerp(edge, 2.5, v),
          r = 0.107 + 0.006 * bell(v, 0.08);
        return v3(s * EYE.x + Math.sin(a) * r, Math.cos(a) * Math.sin(f) * r, Math.cos(a) * Math.cos(f) * r);
      },
      { uv: [0.3, 0.3], tint: (_, v) => m.two(both(both(BLACK, STRIPE, 0.45), DEEP, v < 0.08 ? 1 : 0.5 * v)) },
    );
}

/* ---------- arms and hands ---------- */
export const WRIST = 0.24;
/** Upper arm: a sleeve, `long` from shoulder to elbow. */
export function* upperOf(m: Dyed, long: number): Slow {
  yield* tube(m, [[-0.2, 0.01], [-0.16, 0.12], [-0.06, 0.2], [0.08, 0.215], [0.3, 0.19], [long * 0.6, 0.165], [long * 0.9, 0.17], [long + 0.04, 0.16], [long + 0.12, 0.09], [long + 0.15, 0.01]], 14, cloth, (u, z) => 0.012 * Math.sin(u * tau * 3 + z * 9), (u, z) => m.two(both(COAT, FOLD, 0.5 + 0.45 * Math.sin(u * tau * 3 + z * 9))));
}
/** Forearm: the sleeve rolled up on it, and from there down the rings, one for every vat he was called away from. */
export function* foreOf(m: Dyed, long: number): Slow {
  yield* tube(m, [[-0.13, 0.01], [-0.1, 0.1], [0, 0.165], [0.1, 0.185], [0.17, 0.215], [0.22, 0.21], [0.25, 0.185], [0.22, 0.14]], 14, cloth, (u, z) => 0.008 * Math.sin(u * tau * 4 + z * 20), (u, z) => m.two(z > 0.14 ? ROLL : both(COAT, FOLD, 0.5 + 0.4 * Math.sin(u * tau * 4 + z * 9))));
  const ring = (z: number): Pair => {
    const t = (z - 0.2) / (long - 0.2);
    let c: Pair = both(BLACK, HAND, smoothstep(t, 0.2, 0.9));
    for (const [at, w, dye] of [[0.2, 0.05, 0x8e2a38], [0.36, 0.035, 0xa88430], [0.5, 0.045, 0x34508c], [0.66, 0.03, 0x7a2434], [0.78, 0.02, 0x3a4a80]]) c = both(c, [dye, mixed(dye, 0x8a7c80, 0.35)], 0.85 * bell(t - at, w));
    return c;
  };
  yield* tube(m, [[0.18, 0.13], [0.26, 0.14], [0.4, 0.142], [long * 0.55, 0.135], [long * 0.7, 0.12], [long * 0.85, 0.1], [long * 0.95, 0.09], [long, 0.088], [long + 0.05, 0.05], [long + 0.07, 0.005]], 14, fur, (u, z) => 0.008 * Math.sin(u * tau * 2 + z * 5), (_, z) => m.two(ring(z)), 3);
}
function* tube(m: Dyed, line: [number, number][], n: number, coat: Coat, bump: (u: number, z: number) => number, tint: (u: number, z: number) => number, bits = 2): Slow {
  const at = (v: number) => {
    const k = clamp(v, 0, 1) * (line.length - 1),
      i = Math.min(line.length - 2, Math.floor(k));
    return [lerp(line[i][0], line[i + 1][0], k - i), lerp(line[i][1], line[i + 1][1], k - i)];
  };
  yield* sheet(
    m,
    n,
    (line.length - 1) * bits,
    coat,
    (u, v) => {
      const [z, r] = at(v),
        k = r + bump(u, z) * Math.min(1, r / 0.1);
      return v3(Math.cos(u * tau) * k, Math.sin(u * tau) * k, z);
    },
    { uv: [0.8, 0.8], tint: (u, v) => tint(u, at(v)[0]) },
  );
}
/** A digger's hand round a pole. The other one is this one in a mirror. */
export function* handOf(m: Dyed): Slow {
  const joint = (t: number) => (1 + 0.16 * bell(t - 0.36, 0.09) + 0.14 * bell(t - 0.68, 0.08)) * (t > 0.88 ? Math.sqrt(Math.max(0.01, 1 - ((t - 0.88) / 0.12) ** 2)) : 1),
    bent = (y: number, from: number, to: number, r: number, lift = 0): V3[] => Array.from({ length: 6 }, (_, i) => {
      const a = lerp(from, to, i / 5);
      return v3(Math.sin(a) * r, y + (lift * i) / 5, Math.cos(a) * r);
    }),
    pale: Pair = [0x584a56, 0x6c6268];
  yield* egg(m, [0.03, 0, 0.15], [0.115, 0.17, 0.085], fur, { n: 14, tint: (d) => m.two(both(HAND, pale, 0.35 * Math.max(0, d.x))) });
  yield* egg(m, [0, 0, WRIST], [0.095, 0.1, 0.095], fur, { n: 12, tint: () => m.two(HAND) });
  for (let i = 0; i < 4; i++) {
    const y = 0.118 - i * 0.079,
      r = [0.044, 0.047, 0.046, 0.04][i],
      line = bent(y, 0.6, 4.1 + [0, 0.25, 0.2, -0.1][i], 0.122, 0.012 * (1.5 - i));
    yield* strand(m, line, (t) => r * (1 - 0.2 * t) * joint(t), fur, { n: 8, bits: 14, round: true, out: () => v3(0, 1, 0), tint: (t) => m.two(both(HAND, pale, 0.8 * bell(t - 0.36, 0.08) + 0.6 * bell(t - 0.68, 0.07))) });
    // Short, blunt and clean: the only part that ever was.
    const [p, q] = [line[4], line[5]],
      tip = q.clone().add(q.clone().sub(p).normalize().multiplyScalar(0.018)).multiply(v3(1.12, 1, 1.12));
    yield* egg(m, [tip.x, q.y, tip.z], [0.022, 0.026, 0.022], fur, { n: 7, tint: () => m.two([0x9c8a88, 0xa89c94]) });
  }
  const thumb = [v3(-0.03, 0.03, 0.17), v3(-0.115, 0.08, 0.09), v3(-0.13, 0.135, -0.01), v3(-0.07, 0.17, -0.105)];
  yield* strand(m, thumb, (t) => 0.052 * (1 - 0.15 * t) * joint(t), fur, { n: 8, bits: 10, round: true, out: () => v3(0, 1, 0), tint: (t) => m.two(both(HAND, pale, 0.7 * bell(t - 0.55, 0.1))) });
  yield* egg(m, [-0.06, 0.178, -0.13], [0.028, 0.026, 0.026], fur, { n: 7, tint: () => m.two([0x9c8a88, 0xa89c94]) });
}

export interface Him {
  body: ReturnType<Mason['part']>;
  shirt: ReturnType<Mason['part']>;
  head: ReturnType<Mason['part']>;
  lids: ReturnType<Mason['part']>;
  eyes: ReturnType<Mason['part']>[];
  arms: { one: ReturnType<Mason['part']>; two: ReturnType<Mason['part']>; hand: ReturnType<Mason['part']> }[];
  steeping: Steeping;
}
/** How long his two arm bones are, joint to joint. */
export const ARM = [1, 0.98] as const;
export async function him(m: Mason, breath?: () => Promise<void>): Promise<Him> {
  const steeping = new Steeping(),
    made = async (work: (c: Dyed) => Slow) => {
      const c = new Dyed();
      await c.knead(work(c), breath);
      return c;
    },
    set = async (c: Dyed, when: (p: V3) => number, wet = 0) => {
      const part = c.cast(m);
      steeping.add(part, c, when, wet);
      await breath?.();
      return part;
    };
  // From the top of his cap, 0, to the hem in the vat, 1.
  const down = (y: number) => clamp((2.8 - y) / 2.7, 0, 1),
    head = await set(await made(headOf), (p) => down(p.y + 1.86), 0.42),
    lids = await set(await made(lidsOf), () => down(2.2), 0.3),
    eye = await made(eyeOf),
    eyes = [eye.cast(m), eye.cast(m)],
    body = await set(await made(trunkOf), (p) => down(p.y), 0.35),
    shirt = await set(await made((c) => shirtOf(c, 0.25)), (p) => down(p.y)),
    upper = await made((c) => upperOf(c, ARM[0])),
    fore = await made((c) => foreOf(c, ARM[1])),
    hand = await made(handOf),
    arms = [];
  for (let i = 0; i < 2; i++)
    arms.push({
      one: await set(upper, (p) => 0.35 + 0.15 * p.z, 0.35),
      two: await set(fore, (p) => 0.5 + 0.2 * p.z, 0.45),
      hand: await set(hand, () => 0.75, 0.5),
    });
  arms[1].hand.node.scale.x = -1;
  return { body, shirt, head, lids, eyes, arms, steeping };
}
