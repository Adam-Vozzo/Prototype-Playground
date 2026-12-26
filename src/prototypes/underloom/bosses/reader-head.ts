/**
 * The Reader's head and hands. Somebody who has read for so long that one eye became a lens: brass that the skin has grown up round, and behind
 * the glass a lit eye that looks at whoever is there. The other eye hasn't been wanted for years. Skin like the edge of an old book, hair of paper
 * cut in strips, a pen behind the ear; long hands with ink in every finger, made for turning cards.
 *
 * The head's own frame: it turns where the neck comes in, at 0, chin at -0.05, crown a little over 1, the face along +z. The glass is at LENS.
 * A hand's: the wrist at y -0.34, fingers along +y, its palm to -z; what it holds lies in the plane z = 0 and begins at y 0.
 */
import * as T from 'three';
import type { Coat, P } from '../areas/mason';
import type { V3 } from '../game/types';
import type { Clay, Slow } from './treadler-head';

const { clamp, lerp, smoothstep } = T.MathUtils,
  tau = Math.PI * 2;
const skin = { tex: 'bone', cell: 99, solid: false } as const satisfies Coat,
  cloth = { tex: 'dyed', cell: 99, solid: false } as const satisfies Coat,
  metal = { tex: 'bellmetal', cell: 99, solid: false } as const satisfies Coat;
/** The great lamp hangs right over it: anything paler and the face is a second lamp. */
const SKIN = 0xa38c76,
  /** Of the hands: handled as much as the cards were, and browner. */
  HAND = 0x9a755c,
  HOLLOW = 0x4e382f,
  FLUSH = 0x96654c,
  INK = 0x1e1d30,
  PAPER = 0xb8a88c,
  BRASS = 0xd8b063,
  DARK = 0x7c5c30,
  LASH = 0x2a1c1c,
  ROBE = 0x8573a0,
  LINING = 0xb4715a;
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mixed = (a: number, b: number, k: number) => new T.Color(a).lerp(new T.Color(b), clamp(k, 0, 1)).getHex(),
  bell = (x: number, w: number) => Math.exp(-((x / w) ** 2)),
  way = (a: number, e: number) => v3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));

/* ---------- what it is modelled with: each of these can be put down after any row ---------- */
type Tint = (u: number, v: number) => number;
/** A curved sheet over u and v, 0..1 each: u to the right and v upwards, seen from outside. */
export function* sheet(c: Clay, nu: number, nv: number, coat: Coat, at: (u: number, v: number) => V3, o: { tint?: Tint; uv?: [number, number]; nor?: (u: number, v: number) => V3 } = {}): Slow {
  const e = 0.002,
    [ku, kv] = o.uv ?? [1, 1],
    l = c.lump(coat),
    first = l.pos.length / 3,
    nor =
      o.nor ??
      ((u: number, v: number) => {
        const w = clamp(v, 0.004, 0.996);
        return at(u + e, w)
          .sub(at(u - e, w))
          .cross(at(u, w + e).sub(at(u, w - e)))
          .normalize();
      });
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) c.point(l, at(i / nu, j / nv), nor(i / nu, j / nv), (i / nu) * ku, (j / nv) * kv, o.tint?.(i / nu, j / nv) ?? coat.tint ?? 0xffffff);
    yield;
  }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = first + j * (nu + 1) + i,
        q = k + nu + 1;
      l.index.push(k, k + 1, q + 1, k, q + 1, q);
    }
}
export function* egg(m: Clay, c: P | V3, r: P, coat: Coat, o: { n?: number; from?: number; to?: number; tint?: (d: V3) => number; uv?: [number, number] } = {}): Slow {
  const n = o.n ?? 10,
    [x, y, z] = c instanceof T.Vector3 ? c.toArray() : c,
    d = (u: number, v: number) => way(u * tau, lerp(o.from ?? -Math.PI / 2, o.to ?? Math.PI / 2, v));
  yield* sheet(m, n, Math.max(4, n >> 1), coat, (u, v) => d(u, v).multiply(v3(...r)).add(v3(x, y, z)), { uv: o.uv ?? [0.4, 0.2], tint: o.tint && ((u, v) => o.tint!(d(u, v))) });
}
/** Along some points, as wide as `r` says from one end (0) to the other (1), and `flat` times as thick. It lies on whatever faces `out`. */
export function* strand(m: Clay, pts: V3[], r: (t: number) => number, coat: Coat, o: { n?: number; bits?: number; flat?: number; out?: (t: number) => V3; tint?: (t: number, u: number) => number; uv?: [number, number]; round?: boolean } = {}): Slow {
  const line = new T.CatmullRomCurve3(pts),
    flat = o.flat ?? 1,
    frame = (t: number) => {
      const k = clamp(t, 0, 1),
        on = line.getTangent(k),
        s = on.clone().cross(o.out?.(k) ?? v3(0, 1, 0.01)).normalize();
      return { c: line.getPoint(k), s, q: on.cross(s) };
    };
  yield* sheet(
    m,
    o.n ?? 6,
    o.bits ?? 8,
    coat,
    (u, v) => {
      const { c, s, q } = frame(v),
        k = Math.max(0.0015, r(clamp(v, 0, 1)));
      return c.addScaledVector(s, Math.cos(u * tau) * k).addScaledVector(q, Math.sin(u * tau) * k * flat);
    },
    {
      uv: o.uv ?? [0.1, 0.3],
      tint: o.tint && ((u, v) => o.tint!(v, u)),
      // By its ways round, which will do for a thread; `round`: and by how it swells and ends, for what has a tip.
      nor: o.round
        ? undefined
        : (u, v) => {
            const { s, q } = frame(v);
            return s.multiplyScalar(Math.cos(u * tau) * flat).addScaledVector(q, Math.sin(u * tau)).normalize();
          },
    },
  );
}
/** Turned on a lathe that lies along +z: how far along, and how wide there. */
export function* turned(m: Clay, c: P, line: [number, number][], n: number, coat: Coat, o: { tint?: Tint; uv?: [number, number]; bump?: (u: number, z: number) => number; bits?: number } = {}): Slow {
  const at = (v: number) => {
    const k = clamp(v, 0, 1) * (line.length - 1),
      i = Math.min(line.length - 2, Math.floor(k));
    return [lerp(line[i][0], line[i + 1][0], k - i), lerp(line[i][1], line[i + 1][1], k - i)];
  };
  yield* sheet(
    m,
    n,
    (line.length - 1) * (o.bits ?? 1),
    coat,
    (u, v) => {
      const [z, r] = at(v),
        k = r + (o.bump?.(u, z) ?? 0);
      return v3(c[0] + Math.cos(u * tau) * k, c[1] + Math.sin(u * tau) * k, c[2] + z);
    },
    { tint: o.tint, uv: o.uv },
  );
}
const fine = (r: number) => (t: number) => r * Math.sin(Math.PI * clamp(t, 0.03, 0.97)) ** 0.7;

/* ---------- the head ---------- */
/** The middle of the glass, and how wide it is inside the brass. */
export const LENS = v3(-0.09, 0.42, 0.52);
const WIDE = 0.3;
/** The skull has grown over a little to the side that has less to carry. */
const MID = v3(0.05, 0.5, 0.02),
  SIZE = v3(0.36, 0.55, 0.37),
  /** Where it swells and gives: round (towards its left), up, how wide and how high that is, and how far. */
  FORMS = [
    [0, 0.42, 0.9, 0.24, 0.05], // the brow
    [0.82, 0.02, 0.26, 0.2, -0.12], // the eye it doesn't use lies in
    [0.85, -0.32, 0.32, 0.13, 0.07], // cheekbones
    [-0.85, -0.32, 0.32, 0.13, 0.07],
    [0.8, -0.72, 0.36, 0.2, -0.13], // and what has gone from under them
    [-0.8, -0.72, 0.36, 0.2, -0.13],
    [0, -0.75, 0.4, 0.16, 0.06], // the mouth
    [0, -1.12, 0.6, 0.18, 0.14], // chin
    [1.35, 0.3, 0.3, 0.3, -0.05], // temples
    [-1.35, 0.3, 0.3, 0.3, -0.05],
  ] as const;
function on(a: number, e: number, lift = 0): V3 {
  const d = way(a, e),
    low = smoothstep(-d.y, 0.1, 0.95);
  let k = 1;
  for (const [x, y, w, h, up] of FORMS) k += up * bell(a - x, w) * bell(e - y, h);
  return v3(d.x * (1 - 0.3 * low), d.y, d.z).multiply(SIZE).multiplyScalar(k).add(MID).addScaledVector(d, lift);
}
const round = (u: number) => (u - 0.5) * tau;

export function* headOf(m: Clay): Slow {
  yield* sheet(m, 40, 22, skin, (u, v) => on(round(u), (v - 0.5) * Math.PI), {
    uv: [2, 0.9],
    tint: (u, v) => {
      const a = round(u),
        e = (v - 0.5) * Math.PI,
        s = Math.abs(a);
      let c = mixed(SKIN, HOLLOW, 0.85 * bell(s - 0.8, 0.36) * bell(e + 0.72, 0.24) + 0.8 * bell(a - 0.82, 0.26) * bell(e - 0.04, 0.2));
      c = mixed(c, FLUSH, 0.5 * bell(s - 0.85, 0.34) * bell(e + 0.3, 0.16));
      return mixed(c, HOLLOW, 0.7 * smoothstep(-e, 1.15, 1.5) + 0.5 * bell(a + 0.24, 0.62) * bell(e + 0.12, 0.6));
    },
  });
  // A neck with two cords in it.
  yield* strand(m, [v3(0, -0.4, -0.12), v3(0.01, -0.12, -0.09), v3(0.04, 0.2, -0.04)], (t) => 0.115 + 0.03 * (2 * t - 1) ** 2, skin, { n: 12, bits: 5, out: () => v3(0, 0, 1), tint: () => mixed(SKIN, HOLLOW, 0.55), uv: [0.6, 0.5] });
  for (const s of [-1, 1]) yield* strand(m, [v3(s * 0.05, -0.36, 0.0), v3(s * 0.085, -0.12, 0.02), v3(0.04 + s * 0.15, 0.13, 0.02)], () => 0.026, skin, { n: 5, bits: 4, tint: () => mixed(SKIN, HOLLOW, 0.3) });
  yield* glasses(m);
  yield* features(m);
  for (const s of [-1, 1]) yield* ear(m, s);
  yield* cap(m);
}
/** The brass the eye turned into, and the skin that has come up round it. */
function* glasses(m: Clay): Slow {
  const { x, y, z } = LENS,
    at: P = [x, y, z];
  yield* turned(
    m,
    at,
    [[-0.3, 0.15], [-0.22, 0.2], [-0.17, 0.215], [-0.165, 0.245], [-0.11, 0.255], [-0.105, 0.29], [-0.05, 0.345], [-0.03, 0.375], [0, 0.386], [0.03, 0.375], [0.048, 0.345], [0.045, 0.312], [0.02, WIDE], [-0.03, 0.29]],
    56,
    metal,
    { uv: [2.2, 0.5], tint: (_, v) => mixed(mixed(BRASS, DARK, 0.75 * (1 - smoothstep(v, 0, 0.42))), DARK, 0.7 * smoothstep(v, 0.86, 1)), bump: (u, d) => (d > -0.167 && d < -0.108 ? 0.008 * Math.sin(u * tau * 28) : 0) },
  );
  // Three folds, each lower than the last, where it goes in.
  for (const [d, r, w, k] of [[-0.19, 0.225, 0.045, 0.1], [-0.235, 0.265, 0.05, 0.35], [-0.29, 0.31, 0.05, 0.55]])
    yield* strand(
      m,
      Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * tau,
          // On the side where there is less head, they lie further back.
          back = 0.05 * Math.max(0, -Math.cos(a)) + 0.02 * Math.sin(a * 3 + d * 40);
        return v3(x + 0.03 * (r > 0.24 ? 1 : 0) + Math.cos(a) * r * (Math.cos(a) < 0 && r > 0.24 ? 0.86 : 1), y + 0.01 + Math.sin(a) * r * 1.02, z + d - back);
      }),
      () => w,
      skin,
      { n: 7, bits: 26, out: () => v3(0, 0, 1), tint: (t) => mixed(mixed(SKIN, FLUSH, 0.4), HOLLOW, k + 0.25 * Math.sin(t * 40) ** 2), uv: [0.2, 1.4] },
    );
  // Four screws in the rim.
  for (let i = 0; i < 4; i++) yield* egg(m, [x + Math.cos(0.785 + i * 1.571) * 0.347, y + Math.sin(0.785 + i * 1.571) * 0.347, z + 0.045], [0.02, 0.02, 0.014], { ...metal, tint: DARK }, { n: 6 });
  // A second glass for very small print, on a hinge, pushed up out of the way.
  const up = v3(0.16, 0.98, 0.3),
    lean = 0.9,
    turn = (q: V3) => q.applyAxisAngle(v3(1, 0, 0), -lean).add(up);
  yield* strand(m, Array.from({ length: 13 }, (_, i) => turn(v3(Math.cos((i / 12) * tau) * 0.1, Math.sin((i / 12) * tau) * 0.1, 0))), () => 0.018, { ...metal, tint: BRASS }, { n: 6, bits: 18, out: () => turn(v3(0, 0, 1)).sub(up), uv: [0.1, 1] });
  yield* sheet(m, 14, 2, metal, (u, v) => turn(v3(Math.cos(u * tau) * 0.09 * (1 - v), Math.sin(u * tau) * 0.09 * (1 - v), 0.02 * v)), { tint: (_, v) => mixed(0x4c5a5e, 0x9fb0a8, v), uv: [0.2, 0.05] });
  yield* strand(m, [v3(0.08, 0.76, 0.5), v3(0.12, 0.85, 0.45), v3(0.155, 0.92, 0.36)], () => 0.016, { ...metal, tint: DARK }, { n: 5, bits: 4 });
}
/** Everything that has to make do with the room that is left. */
function* features(m: Clay): Slow {
  const line = (pts: [number, number][], r: number, tint: number, lift = 0.004) => strand(m, pts.map(([a, e]) => on(a, e, lift)), fine(r), skin, { bits: 6, n: 4, flat: 0.6, out: () => way(...pts[0]), tint: () => tint }),
    crease = mixed(SKIN, HOLLOW, 0.9);
  // A long nose, pushed over by the brass.
  yield* strand(m, [on(0.42, 0.18, -0.03), v3(0.205, 0.42, 0.4), v3(0.235, 0.27, 0.465), v3(0.23, 0.17, 0.47)], (t) => 0.036 + 0.018 * smoothstep(t, 0.3, 0.8) - 0.03 * smoothstep(t, 0.92, 1), skin, { n: 9, bits: 9, round: true, out: () => v3(1, 0, 0), tint: (t) => mixed(SKIN, FLUSH, 0.2 + 0.6 * smoothstep(t, 0.5, 1)), uv: [0.2, 0.3] });
  for (const s of [-1, 1]) yield* egg(m, [0.23 + s * 0.04, 0.19, 0.435], [0.03, 0.028, 0.04], skin, { n: 8, tint: () => mixed(SKIN, FLUSH, 0.6) });
  // The other eye: shut, and dry.
  yield* egg(m, on(0.82, 0.0, -0.012), [0.088, 0.062, 0.06], skin, { n: 12, tint: (d) => mixed(HOLLOW, SKIN, 0.45 + 0.6 * d.y) });
  yield* line([[0.62, -0.02], [0.72, -0.055], [0.84, -0.07], [0.96, -0.045], [1.02, -0.01]], 0.011, LASH, 0.05);
  for (const [a, e] of [[1.12, 0.09], [1.14, 0.01], [1.12, -0.07]]) yield* line([[a, e], [a + 0.08, e * 1.6 + 0.01], [a + 0.15, e * 2.1]], 0.008, crease);
  yield* line([[0.62, -0.17], [0.82, -0.23], [1.02, -0.16]], 0.013, crease);
  // An eyebrow of clippings.
  for (let i = 0; i < 9; i++) {
    const a = 0.56 + i * 0.065;
    yield* strand(m, [on(a - 0.03, 0.2, 0), on(a + 0.03, 0.29 + 0.01 * (i % 3), 0.035), on(a + 0.13, 0.33 - 0.03 * (i % 2), 0.075)], fine(0.013), skin, { n: 4, bits: 4, flat: 0.3, out: () => way(a, 0.2), tint: () => PAPER });
  }
  // A thin mouth, never quite shut: it is reading. It wets its finger to turn over, and there is ink on that.
  const lip = (e: number, lift: number) => [-1, -0.5, 0, 0.5, 1].map((k): V3 => on(0.12 + k * 0.42, e + 0.03 * k * k, lift));
  yield* strand(m, lip(-0.7, 0.006), fine(0.02), skin, { n: 5, bits: 9, out: () => way(0, -0.6), tint: (t) => mixed(FLUSH, INK, 0.2 + 0.7 * bell(t - 0.72, 0.16)) });
  yield* strand(m, lip(-0.755, 0.004), fine(0.017), skin, { n: 5, bits: 9, out: () => way(0, -0.6), tint: () => 0x241a1e });
  yield* strand(m, lip(-0.82, 0.006), fine(0.024), skin, { n: 5, bits: 9, out: () => way(0, -0.6), tint: (t) => mixed(FLUSH, INK, 0.15 + 0.8 * bell(t - 0.75, 0.2)) });
  for (const s of [-1, 1]) {
    yield* line([[s * 0.5, -0.32], [s * 0.62, -0.55], [s * 0.58, -0.8], [s * 0.5, -0.95]], 0.015, crease);
    yield* line([[s * 0.95, -0.42], [s * 1.0, -0.65], [s * 0.85, -0.9]], 0.012, crease);
  }
  // Some of it has come off on the cheek it sleeps on.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5 - (j >> 1); i++) {
      const a = 0.86 + i * 0.12 + 0.03 * Math.sin(j * 5 + i * 3),
        e = -0.36 - j * 0.085 + i * 0.012;
      yield* line([[a, e], [a + 0.04 + 0.03 * Math.abs(Math.sin(i * 4 + j * 7)), e + 0.004]], 0.009, mixed(HOLLOW, INK, 0.75 - 0.1 * i), 0.003);
    }
}
/** An ear, and in the lobe the years. Behind the left one, a pen. */
function* ear(m: Clay, s: number): Slow {
  const x = MID.x + s * 0.335,
    rim: [number, number, number][] = [[0.05, 0.38, 0.015], [0.095, 0.48, 0.025], [0.06, 0.6, 0.05], [-0.04, 0.63, 0.085], [-0.12, 0.55, 0.1], [-0.12, 0.42, 0.085], [-0.06, 0.31, 0.055], [0, 0.24, 0.035]];
  yield* egg(m, [x, 0.44, -0.01], [0.04, 0.16, 0.11], skin, { n: 12, tint: (d) => mixed(SKIN, 0x5c3e38, Math.abs(d.x)) });
  yield* strand(m, rim.map(([z, y, o]) => v3(x + s * o, y, z)), (t) => 0.029 + 0.008 * Math.sin(t * 9), skin, { bits: 16, n: 7, out: () => v3(s, 0, 0), tint: (t) => mixed(SKIN, FLUSH, 0.3 + 0.6 * Math.sin(t * Math.PI)), uv: [0.2, 0.8] });
  yield* egg(m, [x + s * 0.03, 0.22, 0], [0.033, 0.075, 0.045], skin, { n: 9, tint: () => mixed(SKIN, FLUSH, 0.5) });
  if (s < 0) return;
  const pen = [v3(x + 0.02, 0.5, 0.26), v3(x + 0.05, 0.62, 0.02), v3(x + 0.085, 0.78, -0.24), v3(x + 0.1, 0.98, -0.5)];
  yield* strand(m, pen, (t) => 0.004 + 0.008 * smoothstep(t, 0, 0.1), skin, { n: 5, bits: 8, tint: (t) => (t < 0.14 ? INK : PAPER) });
  // Its feather, with a bit out of it.
  yield* strand(m, pen.slice(1).map((q) => q.clone().add(v3(0.004, 0.012, 0))), (t) => 0.07 * Math.sin(Math.PI * clamp(0.06 + 0.88 * t, 0, 1)) ** 0.6 * (1 - 0.35 * bell(t - 0.62, 0.05)), skin, { n: 6, bits: 14, flat: 0.06, out: () => v3(1, 0.2, 0), tint: (t) => mixed(PAPER, ROBE, 0.15 + 0.6 * t * t), uv: [0.1, 1.2] });
}
/** Where the cap begins, going round: high in front, behind the ears, down on the nape. */
const brim = (a: number) => lerp(0.5, -0.12, smoothstep(Math.abs(a), 0.7, 2.6));
function* cap(m: Clay): Slow {
  const back = (e: number) => smoothstep(e, 0.3, 1.4);
  yield* sheet(
    m,
    40,
    12,
    cloth,
    (u, v) => {
      const a = round(u),
        e = lerp(brim(a), Math.PI / 2, v),
        // Too big, and soft: it has gone down at the back.
        p = on(a, e, 0.035 + 0.05 * Math.sin(v * Math.PI) + 0.011 * Math.sin(a * 8 + v * 5) * Math.sin(v * Math.PI));
      return p.add(v3(-0.015, 0.035, -0.09).multiplyScalar(back(e)));
    },
    { uv: [2, 0.7], tint: (u, v) => mixed(ROBE, 0x5c4c78, 0.35 + 0.35 * Math.sin(round(u) * 8 + v * 5) + 0.3 * (1 - v)) },
  );
  const ring = Array.from({ length: 25 }, (_, i) => ((i / 24) * tau > Math.PI ? (i / 24 - 1) * tau : (i / 24) * tau));
  yield* strand(m, ring.map((a) => on(a, brim(a), 0.03)), () => 0.04, { ...cloth, tint: LINING }, { n: 7, bits: 40, out: (t) => way(t * tau, 0), uv: [0.2, 3] });
  yield* strand(m, [v3(0.035, 1.1, -0.07), v3(0.03, 1.16, -0.1), v3(0.0, 1.2, -0.15)], (t) => 0.022 - 0.012 * t, { ...cloth, tint: LINING }, { n: 6, bits: 4 });
  // Two places it means to come back to.
  for (const [a, h, w, tilt] of [[-0.95, 0.24, 0.05, 0.25], [-1.2, 0.17, 0.045, -0.12]]) {
    const foot = on(a, brim(a), 0.05),
      side = way(a + Math.PI / 2, 0);
    yield* sheet(m, 2, 3, skin, (u, v) => foot.clone().addScaledVector(side, (u - 0.5) * 2 * w + tilt * v * h).add(v3(0, v * h, 0)).addScaledVector(way(a, 0), 0.05 * v * v), { tint: (_, v) => mixed(PAPER, INK, v > 0.5 && v < 0.7 ? 0.5 : 0), uv: [0.1, 0.2] });
  }
  // Hair: what was cut off the edges, and has curled.
  for (let i = 0; i < 22; i++) {
    const s = i % 2 ? -1 : 1,
      t = (i >> 1) / 10,
      a = s * lerp(1.95, 3.0, t),
      long = 0.62 + 0.18 * Math.sin(i * 2.7) - 0.25 * t,
      e0 = brim(a) + 0.02,
      end = on(a, e0 - long, 0.075),
      out = way(a, 0),
      r = 0.034 + 0.008 * Math.sin(i * 1.9),
      curl = Array.from({ length: 6 }, (_, k) => end.clone().addScaledVector(out, r * (1 - Math.cos(k * 1.05)) * (1 - k * 0.07)).add(v3(0, -r * Math.sin(k * 1.05) * (1 - k * 0.07), 0)));
    yield* strand(m, [on(a, e0, 0.015), on(a, e0 - long * 0.35, 0.06), on(a, e0 - long * 0.7, 0.07), ...curl], () => 0.024, skin, { n: 4, bits: 18, flat: 0.12, out: () => out, tint: (k) => mixed(PAPER, SKIN, 0.5 * Math.sin(i * 5) ** 2 + 0.3 * k), uv: [0.05, 0.6] });
  }
}

/* ---------- the eye in it: made round the middle of the glass ---------- */
/** How far the glass stands out there. */
const dome = (x: number, y: number) => 0.1 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / 0.097)) - 0.012;
/** What is lit. Round, and a little yellow towards the edge. */
export function* lightOf(m: Clay): Slow {
  const lit = { tex: 'plain', cell: 99, solid: false, glow: 0.8 } as const satisfies Coat;
  yield* sheet(m, 32, 6, lit, (u, v) => {
    const r = 0.31 * (1 - v) ** 0.8;
    return v3(Math.cos(u * tau) * r, Math.sin(u * tau) * r, dome(Math.cos(u * tau) * r, Math.sin(u * tau) * r));
  }, { nor: () => v3(0, 0, 1), tint: (_, v) => mixed(0xe2ab58, 0xfff0c4, smoothstep(v, 0, 0.4)) });
  // Tired.
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.2 * Math.sin(i * 5),
      go = (r: number, b: number) => v3(Math.cos(a + b) * r, Math.sin(a + b) * r, dome(Math.cos(a + b) * r, Math.sin(a + b) * r) + 0.002);
    yield* strand(m, [go(0.3, 0), go(0.26, 0.08), go(0.23, -0.02), go(0.195, 0.07)], (t) => 0.0055 * (1 - t), lit, { n: 3, bits: 5, flat: 0.4, out: () => v3(0, 0, 1), tint: () => 0xd08a50 });
  }
}
/** What looks: moved about under the glass by `gaze`. */
export function* irisOf(m: Clay): Slow {
  const deep = { tex: 'plain', cell: 99, solid: false, glow: 0.6 } as const satisfies Coat,
    disc = (r0: number, r1: number, z: number, n: number, rows: number, tint: Tint) =>
      sheet(m, n, rows, deep, (u, v) => {
        const r = lerp(r0, r1, v);
        return v3(Math.cos(u * tau) * r, Math.sin(u * tau) * r, z - r * r * 0.55);
      }, { nor: () => v3(0, 0, 1), tint });
  yield* disc(0.158, 0.06, 0.012, 40, 4, (u, v) => mixed(mixed(0x6e4a28, 0xb98a3e, v * 1.2 + 0.35 * Math.sin(u * tau * 20)), 0x33241e, 1 - smoothstep(v, 0, 0.2)));
  yield* disc(0.098, 0.0005, 0.016, 24, 2, () => 0x17121c);
}
/** What shines on the glass, whatever goes on behind it. */
export function* shineOf(m: Clay): Slow {
  const at = (a: number, r: number) => v3(Math.cos(a) * r, Math.sin(a) * r, dome(Math.cos(a) * r, Math.sin(a) * r) + 0.026),
    lit = { tex: 'plain', cell: 99, solid: false, tint: 0xffffff, glow: 1 } as const satisfies Coat;
  yield* strand(m, [1.75, 2.0, 2.3, 2.6, 2.85].map((a) => at(a, 0.205)), fine(0.021), lit, { n: 5, bits: 8, flat: 0.15, out: () => v3(0, 0, 1) });
  yield* strand(m, [-1.1, -0.95, -0.8].map((a) => at(a, 0.225)), fine(0.011), lit, { n: 4, bits: 4, flat: 0.15, out: () => v3(0, 0, 1) });
}
/** Where the eye in the glass is when it looks at a place (in the head's own frame), and how it lies there. */
export function gaze(o: T.Object3D, at: V3) {
  const x = at.x - LENS.x,
    y = at.y - LENS.y,
    far = Math.hypot(x, y, Math.max(0.01, at.z - LENS.z)),
    k = Math.min(0.3, 0.125 / Math.max(0.001, Math.hypot(x / far, y / far))),
    px = (x / far) * k,
    py = (y / far) * k;
  o.position.set(px, py, dome(px, py) + 0.004);
  o.quaternion.setFromUnitVectors(AHEAD, tip.set(px * 1.1, py * 1.1, 1).normalize());
}
const AHEAD = v3(0, 0, 1),
  tip = v3();

/* Two lids, that come together under the middle. They are drawn over the glass and move by their points, because it is round. */
const COLS = 18,
  ROWS = 5;
export function* lidsOf(m: Clay): Slow {
  for (const s of [1, -1])
    yield* sheet(m, COLS, ROWS, skin, (u, v) => lid(s, s > 0 ? u : 1 - u, s > 0 ? 1 - v : 1 - v, 1, v3()), {
      uv: [0.7, 0.2],
      nor: (u, v) => v3(((s > 0 ? u : 1 - u) - 0.5) * 1.1, s * (0.2 + 0.5 * v), 1).normalize(),
      tint: (u, v) => mixed(mixed(SKIN, FLUSH, 0.45), v < 0.1 ? LASH : HOLLOW, 0.95 * bell(v, 0.14) + 0.3 * Math.sin(v * 17 + u * 2) ** 2),
    });
}
/** `s`: the upper one or the lower. `v` from the rim, 0, to its edge, 1. */
function lid(s: number, u: number, v: number, shut: number, o: V3) {
  const a = (u - 0.5) * Math.PI * 0.96,
    x = Math.sin(a) * 0.302,
    top = Math.cos(a) * 0.302,
    y = lerp(s * top, top * (s > 0 ? lerp(0.74, -0.42, shut) : lerp(-0.9, -0.4, shut)), v);
  return o.set(x, y, dome(x * 0.96, y * 0.96) + 0.042 + 0.008 * Math.sin(v * Math.PI));
}
/** 0: as open as they go of themselves. 1: shut. A little under 0: they have forgotten to be tired. */
export function shutLids(node: T.Object3D, shut: number) {
  const at = (node.children[0] as T.Mesh).geometry.attributes.position as T.BufferAttribute;
  let i = 0;
  for (const s of [1, -1]) for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++, i++) at.setXYZ(i, ...lid(s, s > 0 ? c / COLS : 1 - c / COLS, 1 - r / ROWS, shut, tip).toArray());
  at.needsUpdate = true;
}

/* ---------- what the head sits in ---------- */
/** A standing collar, open in front. In the body's own frame. */
export function* collarOf(m: Clay): Slow {
  const line = (a: number): [number, number, number][] => {
    const back = (1 - Math.cos(a)) / 2,
      high = 3.12 + 0.38 * smoothstep(back, 0.02, 0.75),
      wide = 0.5 + 0.05 * back + 0.012 * Math.sin(a * 9) * back;
    return [[0.44, 2.94, 0], [0.5, 3.03, 0], [lerp(0.48, wide, 0.5), lerp(3.03, high, 0.5), 0], [wide, high, 0], [wide - 0.02, high + 0.02, 0.5], [wide - 0.045, high, 1], [lerp(0.4, wide - 0.05, 0.5), lerp(3.06, high, 0.5), 1], [0.36, 3.07, 1], [0.12, 3.1, 1]];
  };
  yield* sheet(
    m,
    44,
    8,
    cloth,
    (u, v) => {
      const a = round(u),
        k = clamp(v, 0, 1) * 8,
        i = Math.min(7, Math.floor(k)),
        l = line(a),
        r = lerp(l[i][0], l[i + 1][0], k - i);
      return v3(Math.sin(a) * r, lerp(l[i][1], l[i + 1][1], k - i), Math.cos(a) * r - 0.02);
    },
    { uv: [3, 0.9], tint: (u, v) => (v < 0.4 ? mixed(ROBE, 0x5c4c78, 0.4 + 0.3 * Math.sin(round(u) * 9)) : mixed(LINING, 0x5a302c, v < 0.6 ? 0 : 0.35 + (v - 0.6) * 1.2)) },
  );
}

/* ---------- arms and hands ---------- */
/** How far it is from the wrist to where the fingers have hold of something. */
export const PALM = 0.34;
/** From the shoulder, and from the elbow: both along +z. The second ends in a wide sleeve, a clerk's paper cuff and a wrist. */
export const upperOf = (m: Clay, long: number): Slow =>
  turned(m, [0, 0, 0], [[-0.09, 0.02], [-0.06, 0.1], [0, 0.135], [0.12, 0.125], [0.3, 0.1], [long * 0.55, 0.088], [long * 0.85, 0.082], [long, 0.09], [long + 0.06, 0.06], [long + 0.085, 0.01]], 10, cloth, { bits: 1, uv: [0.5, 1], bump: (u, z) => 0.006 * Math.sin(u * tau * 2 + z * 14), tint: (u, v) => mixed(ROBE, 0x5c4c78, 0.3 + 0.35 * Math.sin(u * tau * 2 + v * 15)) });
export function* foreOf(m: Clay, long: number): Slow {
  const end = long * 0.76;
  yield* turned(m, [0, 0, 0], [[-0.09, 0.01], [-0.06, 0.06], [0, 0.09], [0.15, 0.088], [end * 0.45, 0.1], [end * 0.75, 0.135], [end - 0.03, 0.185], [end, 0.19], [end - 0.005, 0.165], [end - 0.12, 0.09]], 24, cloth, {
    uv: [0.7, 1],
    bump: (u, z) => 0.012 * Math.max(0, z) * Math.sin(u * tau * 6),
    tint: (u, v) => (v > 0.72 ? mixed(LINING, 0x5a302c, (v - 0.72) * 3.5) : mixed(ROBE, 0x5c4c78, 0.3 + 0.35 * Math.sin(u * tau * 6))),
  });
  yield* turned(m, [0, 0, 0], [[end - 0.14, 0.062], [end + 0.06, 0.082], [end + 0.065, 0.074], [end - 0.02, 0.05]], 12, skin, { uv: [0.4, 0.2], tint: (u, v) => mixed(PAPER, INK, v < 0.9 ? 0.7 * bell(u - 0.3, 0.09) * bell(v - 0.5, 0.25) : 0.5) });
  yield* strand(m, [v3(0, 0, end - 0.15), v3(0, 0, long * 0.88), v3(0, 0, long + 0.02)], (t) => 0.045 - 0.008 * Math.sin(t * Math.PI), skin, { n: 8, bits: 4, tint: () => mixed(HAND, HOLLOW, 0.3) });
}
/** `holds`: something flat, between the fingers in front and the thumb behind. Otherwise it is spread, and would like to. The other hand is this one in a mirror. */
export function* handOf(m: Clay, holds: boolean): Slow {
  const knob = (t: number) => (0.6 + 0.4 * smoothstep(t, 0, 0.12)) * (1 + 0.2 * bell(t - 0.02, 0.09) + 0.24 * bell(t - 0.4, 0.07) + 0.16 * bell(t - 0.72, 0.055)),
    ends = (t: number) => (t > 0.9 ? Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2)) : 1),
    stain = (t: number, from: number, u: number) => mixed(mixed(HAND, FLUSH, 0.7 * bell(t - 0.4, 0.08) + 0.6 * bell(t - 0.72, 0.06)), INK, 0.92 * smoothstep(t + 0.05 * Math.sin(u * 13), from, from + 0.13)),
    finger = (pts: V3[], r: number, from: number, flip = 1) => strand(m, pts, (t) => r * (1 - 0.32 * t) * knob(t) * ends(t), skin, { n: 8, bits: 15, round: true, out: () => v3(flip, 0, 0), tint: (t, u) => stain(t, from, u), uv: [0.15, 0.5] });
  // The back of it, thin enough to see how it works.
  yield* egg(m, [0, -0.17, 0.035], [0.108, 0.17, 0.05], skin, { n: 14, tint: (d) => mixed(HAND, HOLLOW, 0.3 + 0.3 * -d.z + 0.3 * -d.y), uv: [0.6, 0.4] });
  // Round where it bends: whichever way it is turned, there is no end of a wrist to look into.
  yield* egg(m, [0, -PALM, 0], [0.05, 0.05, 0.05], skin, { n: 10, tint: () => mixed(HAND, HOLLOW, 0.3) });
  yield* strand(m, [v3(0, -0.38, 0), v3(0, -0.31, 0.01), v3(0, -0.22, 0.03)], (t) => 0.043 + 0.02 * t, skin, { n: 8, bits: 3, tint: () => mixed(HAND, HOLLOW, 0.3) });
  for (let i = 0; i < 4; i++) {
    const k = i - 1.5,
      x = k * 0.054,
      long = [0.86, 1.02, 1.06, 0.92][i],
      pts = holds
        ? [v3(x * 0.85, -0.1, 0.045), v3(x * 1.35, 0.075 * long, 0.1), v3(x * 1.7, 0.21 * long, 0.075), v3(x * 1.85, 0.31 * long, 0.028)]
        : [v3(x * 0.85, -0.1, 0.045), v3(x * 1.8, 0.1 * long, 0.075), v3(x * 2.7, 0.24 * long, 0.03), v3(x * 3, 0.31 * long, -0.07)];
    // A cord to each, over the back.
    yield* strand(m, [v3(x * 0.4, -0.29, 0.054), v3(x * 0.8, -0.16, 0.081), v3(x, -0.05, 0.072)], fine(0.009), skin, { n: 4, bits: 4, tint: () => mixed(HAND, FLUSH, 0.3) });
    yield* finger(pts, 0.034, [0.86, 0.68, 0.52, 0.58][i]);
    const [a, b] = [pts[2], pts[3]];
    yield* egg(m, holds ? [b.x, b.y - 0.022, b.z + 0.017] : [lerp(a.x, b.x, 0.85), lerp(a.y, b.y, 0.85) + 0.012, lerp(a.z, b.z, 0.85) + 0.012], [0.013, 0.022, 0.009], skin, { n: 6, tint: () => 0xa88a60 });
  }
  yield* finger(holds ? [v3(0.07, -0.25, 0.01), v3(0.135, -0.13, -0.025), v3(0.12, 0, -0.045), v3(0.075, 0.1, -0.026)] : [v3(0.07, -0.25, 0.01), v3(0.15, -0.15, -0.02), v3(0.2, -0.04, -0.06), v3(0.19, 0.05, -0.12)], 0.037, 0.55, -1);
}
