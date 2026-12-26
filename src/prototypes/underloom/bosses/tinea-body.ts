/**
 * Dam Tinea herself: a moth the size of a house, who is all fur coat. Closed and round under it, with a ruff; eyes like two wet plums, which
 * have nothing in them but the nearest lamp; feelers like combs of feathers; and wings of old cloth with dust in the weave, hemmed with fringe.
 * She is pale and has gone brown at the edges, and on each wing there is one thing that isn't either: an orange eye that never shuts.
 *
 * Twelve pieces on the joints that tinea.ts moves. Her frame: the line of her back, z forwards; the floor is LIES under it when she rests.
 */
import * as T from 'three';
import type { Coat, P } from '../areas/mason';
import type { V3 } from '../game/types';
import type { Ring } from './fight';
import { bell, egg, mixed, model, sheet, strand, tau, v3, type Clay, type Slow } from './clay';

const { clamp, lerp, smoothstep } = T.MathUtils,
  SIDES = [1, -1] as const;
/** How high the line of her back is when she lies down. */
export const LIES = 1.45;
const hair = { tex: 'roving', cell: 99, solid: false, glow: 0.22 } as const satisfies Coat,
  cloth = { tex: 'rag', cell: 99, solid: false, glow: 0.2 } as const satisfies Coat,
  bare = { tex: 'plain', cell: 99, solid: false } as const satisfies Coat,
  eyes = { tex: 'plain', cell: 99, solid: false, glow: 0.5 } as const satisfies Coat,
  coals = { tex: 'roving', cell: 99, solid: false, glow: 0.9 } as const satisfies Coat;
const PALE = 0xf6f0e4,
  WORN = 0xbfa890,
  DUSK = 0x664e48,
  SOOT = 0x241a20,
  FLAME = 0xff7a1c,
  EMBER = 0xff2a08,
  COAL = 0x7a0602,
  AMBER = 0xffb648;

/** A tuft: rooted at `p`, on something that faces `n` there, and combed towards `on`. `up`: how far it stands off. */
interface Tuft {
  p: V3;
  n: V3;
  on: V3;
  up: number;
  wide: number;
  long: number;
  root: number;
  tip: number;
  /** Not one lock but so many hairs, close together at the end. */
  fine?: number;
}
/** Chance, the same every time. */
const luck = (i: number) => ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1;
/** Each is a lock of hair, thick along its middle, that lies as it likes and ends in a point. Pale tips over dark roots are what makes it deep. */
function* tufts(c: Clay, list: Iterable<Tuft>, coat: Coat = hair): Slow {
  const l = c.lump(coat);
  let k = 0;
  for (const { p, n, on, up, wide, long, root, tip, fine } of list) {
    const first = l.pos.length / 3,
      stray = (luck(k) - 0.5) * (fine ? 0.4 : 0.7),
      sway = (luck(k + 0.3) - 0.5) * 0.5 * long,
      side = on.clone().cross(n).normalize(),
      flat = n.clone().cross(side).normalize();
    if (flat.dot(on) < 0) flat.negate();
    flat.addScaledVector(side, stray).normalize();
    side.copy(flat).cross(n).normalize();
    const rise = up * (0.8 + 0.4 * luck(k + 0.6)),
      far = long * (0.75 + 0.5 * luck(k + 0.8));
    if (fine) {
      // Where one looks closely. Each has the light of what it grows on, or every one of them would be a leaf.
      const tuft = p.clone().addScaledVector(flat, far * Math.cos(rise * 0.7)).addScaledVector(n, far * Math.sin(rise * 0.7) - 0.03);
      for (let j = 0; j < fine; j++) {
        const [a, b, e] = [luck(k * 7 + j * 1.7), luck(k * 5 + j * 2.3 + 0.4), luck(k * 3 + j * 3.1 + 0.7)],
          from = p.clone().addScaledVector(side, (a - 0.5) * wide * 1.5).addScaledVector(flat, (b - 0.5) * wide * 1.6).addScaledVector(n, -0.03),
          to = from.clone().add(tuft).sub(p).lerp(tuft, 0.35).addScaledVector(side, (e - 0.5) * wide * 1.1).sub(from).multiplyScalar(0.7 + 0.5 * b),
          // It stands up first, and bends over then.
          mid = from.clone().addScaledVector(to, 0.48).addScaledVector(n, far * 0.13),
          thick = wide * (0.11 + 0.05 * e),
          first = l.pos.length / 3,
          shade = 0.82 + 0.36 * a;
        for (const [at, half, t] of [[from, 0.8, 0], [mid, 1, 0.52]] as const)
          for (const q of [-1, 1]) c.point(l, at.clone().addScaledVector(side, q * half * thick), n.clone().addScaledVector(side, q * 0.22).addScaledVector(flat, 0.3 * t).normalize(), (k % 9) * 0.11 + a * 0.1, t * 0.5, mixed(root, tip, t * shade));
        c.point(l, from.add(to), n.clone().addScaledVector(flat, 0.4).normalize(), (k % 9) * 0.11 + a * 0.1, 0.5, mixed(root, tip, shade));
        l.index.push(first, first + 1, first + 3, first, first + 3, first + 2, first + 2, first + 3, first + 4);
      }
      if (++k % 3 === 0) yield;
      continue;
    }
    for (const [t, half] of LOCK) {
      // It rises, and hangs over.
      const at = p.clone().addScaledVector(flat, far * t * Math.cos(rise * (1 - 0.4 * t))).addScaledVector(n, far * t * Math.sin(rise * (1 - 0.45 * t)) - 0.04).addScaledVector(side, sway * t * t),
        hue = mixed(root, tip, t ** 0.7);
      for (const q of [-1, 0, 1]) c.point(l, at.clone().addScaledVector(side, (q * half * wide) / 2).addScaledVector(n, q ? 0 : half * wide * 0.3), n.clone().addScaledVector(side, q * 0.5).addScaledVector(flat, 0.3 * t).normalize(), (k % 9) * 0.11 + q * 0.03, t * 0.5, hue);
    }
    for (let i = 0; i < LOCK.length - 1; i++)
      for (let q = 0; q < 2; q++) {
        const a = first + i * 3 + q;
        l.index.push(a, a + 1, a + 4, a, a + 4, a + 3);
      }
    if (++k % 6 === 0) yield;
  }
}
/** How wide a lock is, so far along. */
const LOCK = [[0, 0.85], [0.45, 1], [1, 0.04]] as const;

/* ---------- what she is under it ---------- */
const LINE = new T.CatmullRomCurve3([v3(-5, 0.1, -0.5), v3(-4.3, 0.72, -0.42), v3(-3.2, 1.12, -0.25), v3(-2, 1.3, -0.1), v3(-0.8, 1.2, 0), v3(-0.1, 1.38, 0.12), v3(1.2, 1.5, 0.16), v3(2, 1.1, 0.06), v3(2.45, 0.45, 0)]);
/** Her side, so far along (0 at the tail, 1 at the neck) and round (0 on her back). She lies on the floor and gives. */
const round = (t: number, a: number) => {
  const { x: z, y: r, z: y } = LINE.getPoint(clamp(t, 0, 1)),
    // Six rings behind the waist.
    swell = r * (1 + 0.045 * smoothstep(-z, 0.4, 1.2) * Math.cos(z * 7));
  return v3(Math.sin(a) * swell, Math.max(-LIES + 0.05, y + Math.cos(a) * swell * 0.94), z);
};
const ringed = (z: number) => smoothstep(-z, 0.5, 1.2) * smoothstep(Math.sin(z * 7 + 1.6), 0.1, 0.9);
function* torso(c: Clay): Slow {
  // From the front to the back, and her skin last: what is hidden is then not painted first, and it is mostly her face that one sees.
  // The ruff: eight rows of it. The hindmost lie back over her shoulders, and the first stands straight up round her face.
  const ruff = function* (): Iterable<Tuft> {
    // Under her chin and up behind her ears, if she had any: what is seen when she lets her head hang.
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 40; k++) {
        const a = ((k + i * 0.5) / 40) * tau,
          n = v3(Math.sin(a), Math.cos(a), 0);
        yield { p: n.clone().multiplyScalar(0.98 - 0.14 * i).add(v3(0, 0.05, 2.02 + i * 0.12)), n, on: v3(0, 0, 1), up: 1, wide: 0.18, long: 0.62 - 0.05 * i, root: mixed(DUSK, WORN, 0.4), tip: mixed(PALE, WORN, 0.2), fine: 5 };
      }
    for (let i = 7; i >= 0; i--) {
      // Behind it is only bulk. In front, round her face, it is down.
      const fine = i > 3 ? 7 : 0,
        many = fine ? 58 : 46;
      for (let k = 0; k < many; k++) {
        const a = ((k + i * 0.5 + 0.4 * luck(k * 3 + i)) / many) * tau,
          j = i / 7,
          n = v3(Math.sin(a), Math.cos(a) * 0.95, 0),
          low = smoothstep(-n.y, 0.4, 0.9);
        // Open at the chest: that is where it is red.
        if (low > 0.55 && i < 5) continue;
        yield { p: n.clone().multiplyScalar(1.5 - 0.48 * j ** 1.4).add(v3(0, 0.08, 0.8 + j * 1.35)), n, on: v3(0, 0, i > 6 ? 1 : -1), up: lerp(0.55, 1.35, Math.min(1, j * 1.15)), wide: fine ? 0.2 : 0.22, long: (0.95 + 0.3 * Math.sin(j * Math.PI)) * (1 - 0.42 * low), root: mixed(DUSK, fine ? WORN : SOOT, 0.4), tip: mixed(PALE, 0xffffff, 0.5), fine };
      }
    }
  };
  yield* tufts(c, ruff());
  // Her coat, each row over the roots of the one behind it.
  const rows = function* (): Iterable<Tuft> {
    for (let i = 29; i >= 0; i--) {
      const t = 0.02 + (i / 29) * 0.92,
        { x: z, y: r } = LINE.getPoint(t),
        many = Math.max(5, Math.round((r * tau) / 0.17));
      for (let k = 0; k < many; k++) {
        const a = ((k + (i % 2) * 0.5 + 0.2 * Math.sin(k * 5 + i)) / many) * tau;
        // Nothing grows where she lies on it.
        if (Math.cos(a) < -0.6) continue;
        const p = round(t, a),
          chest = smoothstep(z, -0.5, 1),
          old = 0.5 + 0.5 * Math.sin(k * 2.7 + i * 1.3);
        yield { p, n: v3(Math.sin(a), Math.cos(a), 0), on: v3(0.12 * Math.sin(k * 9 + i), 0, -1), up: 0.3 + 0.26 * chest + 0.32 * smoothstep(-z, 1.5, 4) + 0.06 * Math.sin(k * 3 + i), wide: 0.15 + 0.03 * chest, long: 0.64 + 0.26 * chest, root: mixed(DUSK, SOOT, 0.1 + 0.4 * ringed(z)), tip: mixed(PALE, WORN, 0.8 * ringed(z) + 0.3 * old * (1 - ringed(z))) };
      }
    }
    // And a brush at the end of her.
    for (let i = 0; i < 44; i++) {
      const a = i * 2.4,
        n = v3(Math.sin(a), Math.cos(a), 0);
      yield { p: v3(0, -0.45, -4.85 + 0.012 * i).addScaledVector(n, 0.1 + 0.005 * i), n, on: v3(0, 0.15, -1), up: 0.15 + 0.016 * i, wide: 0.14, long: 0.7, root: mixed(DUSK, SOOT, 0.3), tip: mixed(PALE, WORN, 0.3 * (i % 3)) };
    }
  };
  yield* tufts(c, rows());
  yield* sheet(c, 22, 30, hair, (u, v) => round(v, -u * tau), {
    uv: [4, 2.4],
    tint: (u, v) => {
      const { x: z } = LINE.getPoint(v);
      return mixed(mixed(WORN, DUSK, 0.65 + 0.35 * ringed(z)), SOOT, 0.6 * smoothstep(-Math.cos(u * tau), 0.2, 1));
    },
  });
  for (const s of SIDES) for (const [z, on, far] of [[1.5, 0.9, 1.7], [0.4, 0.1, 2.2], [-0.6, -0.9, 2]]) yield* leg(c, v3(s, -0.5, z), v3(s * far, 0, z + on * 0.5), v3(s * (far + 0.25), -LIES + 0.05, z + on), s);
}
/** What is under her: dark like the rest while she lies on it. When she means it, it is what one sees of her, and it is red from inside, through the hair. */
function* belly(c: Clay): Slow {
  const heat = (u: number, v: number) => Math.sin(Math.PI * u) ** 1.7 * (0.8 + 0.2 * Math.sin(v * 41)) * smoothstep(v, 0, 0.3) * smoothstep(1 - v, 0, 0.12),
    hue = (k: number) => mixed(mixed(SOOT, COAL, k * 2.4), EMBER, (k - 0.4) * 1.5),
    at = (u: number, v: number, off: number) => {
      const t = 0.14 + 0.78 * v,
        a = Math.PI * (1.36 - 0.72 * u),
        p = round(t, a);
      p.addScaledVector(v3(Math.sin(a), Math.cos(a), 0), off);
      return p.setY(Math.max(-LIES + 0.02, p.y));
    };
  yield* sheet(c, 16, 32, coals, (u, v) => at(u, v, 0.05), { uv: [2, 3], tint: (u, v) => hue(heat(u, v)) });
  const hairs = function* (): Iterable<Tuft> {
    for (let i = 0; i < 13; i++)
      for (let k = 0; k < 13; k++) {
        const u = (k + 0.5 + (i % 2) * 0.4) / 14,
          v = 0.05 + (i / 13) * 0.93,
          a = Math.PI * (1.36 - 0.72 * u),
          h = heat(u, v);
        yield { p: at(u, v, 0.09), n: v3(Math.sin(a), Math.cos(a), 0), on: v3(0.3 * (luck(i * 13 + k) - 0.5), 0, -1), up: 0.4, wide: 0.07, long: 0.42, root: hue(h * 0.8), tip: mixed(SOOT, COAL, h * 0.5) };
      }
  };
  yield* tufts(c, hairs(), coals);
}
/** In trousers to the knee, and then hardly there; at the end of it two hooks. */
function* leg(c: Clay, hip: V3, knee: V3, foot: V3, s: number): Slow {
  const out = () => v3(0, 0.05, 1),
    shin = [knee.clone().add(v3(-s * 0.04, 0.02, 0)), knee.clone().lerp(foot, 0.3).add(v3(s * 0.12, 0.12, 0)), knee.clone().lerp(foot, 0.7).add(v3(s * 0.05, 0.05, 0)), foot.clone().add(v3(0, 0.03, 0)), foot.clone().add(v3(s * 0.3, 0, 0.08))],
    // Three bits to a foot, each with a knob at its end.
    knob = (t: number) => bell(t - 0.02, 0.05) + bell(t - 0.58, 0.02) + 0.8 * bell(t - 0.7, 0.018) + 0.6 * bell(t - 0.8, 0.016) + 0.5 * bell(t - 0.9, 0.016);
  yield* strand(c, [hip, hip.clone().lerp(knee, 0.5).add(v3(0, 0.12, 0)), knee], (t) => 0.24 - 0.13 * t, hair, { n: 8, bits: 6, out, tint: (t) => mixed(DUSK, SOOT, 0.3 + 0.5 * t), uv: [1, 0.6] });
  yield* strand(c, shin, (t) => (0.075 - 0.04 * t + 0.032 * knob(t)) * Math.min(1, 12 * (1 - t) + 0.02), hair, { n: 7, bits: 30, out, tint: (t) => mixed(SOOT, WORN, 0.75 * bell(t - 0.3, 0.1) + 0.5 * bell(t - 0.64, 0.03) + 0.4 * bell(t - 0.76, 0.025)), uv: [0.3, 0.6] });
  for (const q of SIDES) yield* strand(c, [foot.clone().add(v3(s * 0.26, 0, 0.07)), foot.clone().add(v3(s * 0.36, 0.05, 0.07 + q * 0.07)), foot.clone().add(v3(s * 0.43, -0.03, 0.07 + q * 0.1))], (t) => 0.024 * (1.02 - t), hair, { n: 4, bits: 5, out: () => v3(0, 0, 1), tint: () => SOOT, uv: [0.1, 0.1] });
  // Spurs, down the back of the shin.
  for (const t of [0.24, 0.38, 0.52]) {
    const p = knee.clone().lerp(foot, t).add(v3(s * 0.11, 0.1 - 0.06 * t, 0));
    yield* strand(c, [p, p.clone().add(v3(s * 0.12, -0.08, 0)), p.clone().add(v3(s * 0.17, -0.22, 0))], (k) => 0.024 * (1.02 - k), hair, { n: 4, bits: 4, out: () => v3(0, 0, 1), tint: () => DUSK, uv: [0.1, 0.1] });
  }
  yield* tufts(
    c,
    Array.from({ length: 24 }, (_, i): Tuft => {
      const a = i * 2.4,
        t = 0.05 + (i / 24) * 0.93,
        along = knee.clone().sub(hip).normalize(),
        side = v3(0, 0, 1),
        n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(along.clone().cross(side), Math.sin(a));
      return { p: hip.clone().lerp(knee, t).addScaledVector(n, 0.13), n, on: along, up: 0.4, wide: 0.15, long: 0.38, root: SOOT, tip: mixed(WORN, PALE, 0.2 * (i % 3)) };
    }),
  );
}

/* ---------- her head ---------- */
const EYE = [0.6, 0.04, 0.98] as const,
  R = 0.52,
  LAMPS = 3;
function* head(c: Clay): Slow {
  yield* egg(c, [0, 0, 0.66], [0.86, 0.84, 0.74], hair, { n: 24, uv: [3, 1], tint: (d) => mixed(mixed(DUSK, SOOT, 0.35 + 0.5 * smoothstep(d.z, 0, 0.8)), WORN, 0.5 * smoothstep(d.y, 0.3, 0.9)) });
  for (const s of SIDES) {
    // Dark all through, and a little red at the rim, as if there were something lit a long way behind it.
    yield* egg(c, [s * EYE[0], EYE[1], EYE[2]], [R, R * 1.04, R], bare, {
      n: 26,
      tint: (d) => {
        const rim = 1 - Math.max(0, d.x * s * 0.62 + d.z * 0.78);
        return mixed(mixed(0x06050a, 0x5a1a2c, smoothstep(rim, 0.3, 0.95)), 0x8e7ca4, 0.6 * bell(d.x - s * 0.1, 0.12) * bell(d.y - 0.76, 0.07));
      },
    });
    // What she has beside her mouth, in furs, held up like two hands that are being warmed.
    const palp = [v3(s * 0.2, -0.5, 1.2), v3(s * 0.25, -0.66, 1.4), v3(s * 0.25, -0.52, 1.62), v3(s * 0.2, -0.26, 1.7)],
      line = new T.CatmullRomCurve3(palp);
    yield* strand(c, palp, (t) => 0.075 * Math.min(1, 6 * (1 - t) + 0.05) * (1 - 0.3 * t), hair, { n: 7, bits: 12, out: () => v3(1, 0, 0), tint: () => SOOT, uv: [0.5, 0.5] });
    yield* tufts(c, Array.from({ length: 34 }, (_, i): Tuft => {
      const t = 0.03 + (i / 34) * 0.9,
        on = line.getTangent(t),
        x = v3(1, 0, 0),
        n = x.clone().multiplyScalar(Math.cos(i * 2.4)).addScaledVector(on.clone().cross(x), Math.sin(i * 2.4));
      return { p: line.getPoint(t).addScaledVector(n, 0.07), n, on, up: 0.5, wide: 0.09, long: 0.22, root: SOOT, tip: mixed(DUSK, WORN, 0.6), fine: 4 };
    }));
  }
  // A tongue she hasn't used since she grew up, rolled away.
  yield* strand(
    c,
    Array.from({ length: 22 }, (_, i) => {
      const a = (i / 21) * tau * 2.3,
        r = 0.21 * (1 - (i / 21) * 0.8);
      return v3(0.03 * (i / 21), -0.62 + Math.cos(a) * r, 1.32 + Math.sin(a) * r);
    }),
    (t) => 0.045 - 0.02 * t,
    bare,
    { n: 6, bits: 40, out: () => v3(1, 0, 0), tint: (t) => mixed(0x5a3428, 0x2c1a1a, t) },
  );
  const mane = function* (): Iterable<Tuft> {
    for (let i = 0; i < 680; i++) {
      // Evenly all round, but for where she looks out and what she would eat with.
      const y = 1 - (2 * (i + 0.5)) / 680,
        a = i * 2.39996,
        n = v3(Math.sin(a) * Math.sqrt(1 - y * y), y, Math.cos(a) * Math.sqrt(1 - y * y)),
        p = n.clone().multiply(v3(0.84, 0.82, 0.72)).add(v3(0, 0, 0.66));
      if (SIDES.some((s) => p.distanceTo(v3(s * EYE[0], EYE[1], EYE[2])) < R) || (n.z > 0.5 && Math.abs(n.x) < 0.3 && n.y < -0.3)) continue;
      // A dark face, short in the hair; between the feelers it is white, and so are her cheeks.
      const face = smoothstep(n.z, 0.15, 0.6),
        white = Math.max(smoothstep(n.y, 0.35, 0.75), smoothstep(-n.y, 0.25, 0.6) * (1 - 0.7 * face), 0.8 * smoothstep(-n.z, -0.35, 0.15)),
        on = v3(n.x * 0.5, n.y > -0.1 ? 0.8 : -0.8, -0.55);
      yield { p, n, on, up: 0.45 + 0.4 * white, wide: 0.13, long: 0.24 + 0.3 * white, root: mixed(SOOT, mixed(DUSK, WORN, 0.5), white), tip: mixed(mixed(SOOT, DUSK, 0.75), PALE, white), fine: 5 };
    }
  };
  yield* tufts(c, mane());
}
/** A feeler, from its root: a rib, and barbs to both sides of it, longest in the middle. */
function* feeler(c: Clay, s: number): Slow {
  const at = (k: number) => v3(s * (0.2 + 1.2 * k), 0.75 * Math.sin(k * 2.1), 3 * k),
    out = () => v3(0, 1, 0.05);
  yield* strand(c, Array.from({ length: 8 }, (_, i) => at(i / 7)), (t) => 0.058 * Math.min(1, 20 * (1 - t) + 0.05) * (1 - 0.7 * t), hair, { n: 6, bits: 16, out, tint: (t) => mixed(SOOT, WORN, 0.2 + 0.5 * t), uv: [0.4, 1] });
  // It comes out of the fur, not out of a hole.
  yield* tufts(c, Array.from({ length: 10 }, (_, i): Tuft => {
    const n = v3(Math.cos(i * 2.4), Math.sin(i * 2.4), 0),
      t = 0.012 * (i % 3);
    return { p: at(t).addScaledVector(n, 0.05), n, on: at(0.05).sub(at(0)), up: 0.5, wide: 0.1, long: 0.3, root: DUSK, tip: mixed(PALE, WORN, 0.3), fine: 4 };
  }));
  const N = 44;
  for (let i = 0; i < N; i++) {
    const k = 0.06 + (i / N) * 0.935,
      p = at(k),
      on = at(k + 0.01).sub(p).normalize(),
      long = 0.74 * Math.sin(Math.min(1, k * 1.12) * Math.PI) ** 0.55 * (0.94 + 0.08 * Math.sin(i * 3)) + 0.04;
    for (const q of SIDES) {
      const side = v3(q, 0, 0).addScaledVector(on, -on.x * q).normalize();
      yield* strand(c, [p, p.clone().addScaledVector(side, long * 0.5).addScaledVector(on, long * 0.12).add(v3(0, 0.07 * long, 0)), p.clone().addScaledVector(side, long * 0.95).addScaledVector(on, long * 0.42).add(v3(0, -0.1 * long, 0)), p.clone().addScaledVector(side, long * 1.08).addScaledVector(on, long * 0.72).add(v3(0, -0.24 * long, 0))], (t) => 0.021 * (1.05 - t), hair, { n: 3, bits: 5, out, tint: (t) => mixed(DUSK, PALE, t * 0.9), uv: [0.2, 0.3] });
    }
  }
}

/* ---------- wings ---------- */
/** One panel: how far out it goes, and its edges in front and behind, all the way out. `off`: where that begins, from her side. */
interface Panel {
  long: number;
  lead: [number, number][];
  trail: [number, number][];
  off: number;
}
const FORE: Panel = { long: 3.54, lead: [[0, 0.9], [1.8, 1.32], [3.54, 1.5]], trail: [[0, -1.35], [1.8, -2], [3.54, -2.35]], off: 0 },
  TIP: Panel = { long: 4.25, lead: [[0, 1.5], [1.3, 1.44], [2.5, 1.12], [3.5, 0.5], [4.05, -0.1], [4.25, -0.5]], trail: [[0, -2.35], [0.9, -2.68], [1.8, -2.72], [2.8, -2.32], [3.7, -1.62], [4.25, -0.6]], off: 3.5 },
  HIND: Panel = { long: 4.5, lead: [[0, 0.6], [1.4, 0.72], [2.6, 0.5], [3.7, -0.35], [4.3, -1.1], [4.5, -1.7]], trail: [[0, -1.75], [0.7, -2.9], [1.6, -3.6], [2.7, -3.65], [3.8, -3.1], [4.3, -2.5], [4.5, -1.8]], off: 0 };
const edge = (line: [number, number][], x: number) => {
  const beyond = line.findIndex(([p]) => p > x),
    i = beyond < 0 ? line.length - 2 : Math.max(0, beyond - 1),
    [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]],
    w = clamp((x - b[0]) / (c[0] - b[0]), 0, 1),
    m = ((c[1] - a[1]) / Math.max(0.01, c[0] - a[0])) * (c[0] - b[0]),
    q = ((d[1] - b[1]) / Math.max(0.01, d[0] - b[0])) * (c[0] - b[0]);
  // Through all of them, without a corner.
  return (2 * w ** 3 - 3 * w * w + 1) * b[1] + (w ** 3 - 2 * w * w + w) * m + (3 * w * w - 2 * w ** 3) * c[1] + (w ** 3 - w * w) * q;
};
/** On the wing: so far out, and from its back edge (0) to the front (1). It is full like a sail, and has been folded. */
const cloths = (o: Panel, s: number) => (x: number, v: number) => {
  // The hind pair hangs a little, or it would come through the other.
  const z = lerp(edge(o.trail, x), edge(o.lead, x), v),
    far = o.off + x;
  return v3(s * x, 0.16 * Math.sin(Math.PI * v) * Math.min(1, 0.4 + far * 0.3) + 0.045 * Math.sin(v * 22 + far * 0.5) * (1 - v) + 0.02 * Math.sin(far * 2.3 + v * 3) - (o === HIND ? 0.075 * x : 0), z);
};
function* panel(c: Clay, o: Panel, s: number, hind = false): Slow {
  const at = cloths(o, s),
    last = o.off > 0 || hind;
  yield* sheet(c, 24, 28, cloth, (u, v) => at(u * o.long, v), {
    uv: (u, v) => {
      const p = at(u * o.long, v);
      return [(p.x * s + o.off) / 2.2, p.z / 2.2];
    },
    tint: (u, v) => {
      const x = u * o.long,
        far = (o.off + x) / (o.off + o.long),
        rib = Math.sin(v * 22 + (o.off + x) * 0.5),
        // How near its edge that is, behind and at the end.
        rim = Math.max(1 - v * 1.25, last ? smoothstep(u, 0.5, 1) * 1.05 : 0),
        wave = rim + 0.045 * Math.sin((o.off + x) * 5.2) + 0.03 * Math.sin((o.off + x) * 8 + v * 4);
      let t = mixed(PALE, WORN, (hind ? 0.35 : 0.12) + 0.3 * far + 0.14 * rib);
      // Two dark lines that somebody drew with a shaking hand, and the hem.
      t = mixed(t, DUSK, 0.85 * bell(wave - 0.52, 0.06) + 0.6 * bell(wave - 0.7, 0.045));
      t = mixed(t, DUSK, 0.8 * smoothstep(wave, 0.8, 0.98));
      // By her side it goes under the fur.
      return mixed(t, WORN, o.off || x > 0.8 ? 0 : 0.5 * (1 - x / 0.8));
    },
  });
  // The ribs of it, sewn in.
  for (const v of last ? [0.2, 0.42, 0.63, 0.82] : [0.24, 0.5, 0.74]) yield* strand(c, Array.from({ length: 7 }, (_, i) => at((i / 6) * o.long * 0.97, v + (last ? 0.05 * (i / 6) ** 2 * (v - 0.5) : 0)).add(v3(0, 0.004, 0))), (t) => 0.028 * (1 - 0.6 * t * (last ? 1 : 0.2)) * (o === TIP ? 1 - 0.9 * smoothstep(1.15 - Math.hypot(t * o.long * 0.97 - 1.75, at(t * o.long * 0.97, v).z + 0.4), 0, 0.2) : 1), cloth, { n: 5, bits: 12, out: () => v3(0, 1, 0), tint: () => mixed(WORN, DUSK, 0.45), uv: [0.2, 1.6] });
  yield* strand(c, Array.from({ length: 9 }, (_, i) => at((i / 8) * o.long, 1)), (t) => (hind ? 0.055 * (1 - 0.75 * t) : o.off ? 0.07 * (1 - 0.8 * t) : 0.09 - 0.02 * t) * (o.off ? 1 : Math.min(1, 14 * t + 0.05)) * (last ? Math.min(1, 14 * (1 - t) + 0.05) : 1), cloth, { n: 7, bits: 18, out: () => v3(0, 1, 0), tint: (t) => mixed(PALE, WORN, o.off ? 0.4 + 0.5 * t : 0.4 * t), uv: [0.7, 1.4] });
  // And fringe.
  const fringe = function* (): Iterable<Tuft> {
    const n = Math.round(o.long / 0.1);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * o.long,
        p = at(x, 0.015),
        q = at(Math.min(o.long, x + 0.05), 0.015).sub(at(Math.max(0, x - 0.05), 0.015)).normalize(),
        on = v3(q.z * s, 0, -q.x * s);
      if (on.z > 0 && x < o.long * 0.7) on.negate();
      yield { p, n: v3(0, 1, 0), on, up: 0.03, wide: 0.13, long: 0.3, root: DUSK, tip: mixed(WORN, PALE, luck(i)) };
    }
  };
  yield* tufts(c, fringe(), cloth);
}
/** To be looked at by. It is on both sides of the cloth. */
function* spot(c: Clay, s: number): Slow {
  const on = cloths(TIP, s),
    high = (x: number, z: number) => {
      const [a, b] = [edge(TIP.trail, x), edge(TIP.lead, x)];
      return on(x, clamp((z - a) / (b - a), 0, 1)).y;
    };
  for (const up of [1, -1])
    yield* sheet(
      c,
      52,
      15,
      eyes,
      (u, v) => {
        const a = u * tau * up * s,
          r = (1 - v) * 0.86 * (1 + (1 - v) * (0.03 * Math.sin(a * 9) + 0.03 * Math.sin(a * 5 + 1))),
          x = 1.75 + Math.sin(a) * r,
          z = -0.4 + Math.cos(a) * r * 0.94;
        return v3(s * x, high(x, z) + up * (0.035 + 0.05 * bell(r, 0.35)), z);
      },
      {
        nor: () => v3(0, up, 0),
        tint: (u, v) => {
          const r = 1 - v,
            a = u * tau * up * s,
            // Hairs of colour, out from the middle.
            ray = 0.035 * Math.sin(a * 23) + 0.02 * Math.sin(a * 41 + 2);
          let t = mixed(0x120a10, FLAME, smoothstep(r + ray, 0.36, 0.42));
          t = mixed(t, AMBER, 0.85 * bell(r - 0.46, 0.09));
          t = mixed(t, 0x8c2c14, 0.8 * smoothstep(r + ray, 0.6, 0.74));
          t = mixed(t, SOOT, smoothstep(r + ray, 0.74, 0.84));
          return mixed(t, 0xffe9c8, 0.95 * bell(Math.sin(a) * r * s + 0.12, 0.07) * bell(Math.cos(a) * r - 0.15, 0.07));
        },
      },
    );
}

/* ---------- all of her ---------- */
/** Her, the size of a house, in twelve pieces and a few points of light. */
export async function bodyOf(ring: Pick<Ring, 'm' | 'breath'>, group: T.Object3D) {
  const frame = new T.Group(),
    pivot = (at: P, parent: T.Object3D = frame) => {
      const o = new T.Group();
      o.position.set(...at);
      parent.add(o);
      return o;
    },
    hang = async (work: (c: Clay) => Slow, on: T.Object3D) => {
      const q = await model(ring, work);
      q.node.position.set(0, 0, 0);
      on.add(q.node);
      return q;
    },
    body = await hang(torso, frame),
    under = await hang(belly, frame),
    neck = pivot([0, 0.02, 2.2]),
    combs: T.Group[] = [],
    wings: { s: number; fore: T.Group; tip: T.Group; hind: T.Group }[] = [],
    // Every lamp in both her eyes, in one piece: where each point of light is, is written anew for every picture.
    glints = await hang(function* (c) {
      for (let i = 0; i < LAMPS * 2; i++) yield* egg(c, [0, 0, 0], [0.034, 0.05, 0.034], { ...bare, tint: 0xffdf9c, glow: 1 }, { n: 6 });
    }, neck);
  const face = await hang(head, neck);
  for (const s of SIDES) {
    const comb = pivot([s * 0.32, 0.7, 0.8], neck),
      fore = pivot([s * 0.95, 0.95, 1]),
      tip = pivot([s * 3.5, 0, 0], fore),
      hind = pivot([s * 0.95, 0.7, -0.5]);
    await hang((c) => feeler(c, s), comb);
    // Where a wing comes between the eye and the hero, or right in front of the lens, it gives way like reeds.
    for (const q of [
      await hang((c) => panel(c, FORE, s), fore),
      await hang(function* (c) {
        yield* panel(c, TIP, s);
        yield* spot(c, s);
      }, tip),
      await hang((c) => panel(c, HIND, s, true), hind),
    ])
      q.skin.uniforms.uThin.value = 1;
    combs.push(comb);
    wings.push({ s, fore, tip, hind });
  }
  // She fills half the picture, one layer of hair over the other. So she is drawn before the room is, and her face before the rest of her: what is behind it then costs nothing.
  frame.traverse((o) => (o.renderOrder = -1));
  face.node.traverse((o) => (o.renderOrder = -2));
  group.add(frame);
  const shine = glints.node.children[0] as T.Mesh,
    light = shine.geometry.getAttribute('position') as T.BufferAttribute,
    spark = light.array.slice(0, light.array.length / (LAMPS * 2));
  light.setUsage(T.DynamicDrawUsage);
  shine.visible = shine.frustumCulled = false;
  const [at, to, by] = [v3(), v3(), v3()],
    turn = new T.Quaternion();
  return {
    frame,
    neck,
    combs,
    wings,
    skin: body.skin,
    /** What is done to her body's skin is done to all of her that is hit with it. */
    feel() {
      for (const q of [face, under]) q.skin.uniforms.uFlash.value = body.skin.uniforms.uFlash.value;
    },
    /** How red she is underneath, 0..1. */
    burn: (k: number) => void under.skin.uniforms.uTint.value.setScalar(0.16 + 1.9 * k),
    /** What her eyes have in them: these lamps, the nearest first, as they are seen from `from`. None, and there is nothing. */
    mirror(lamps: V3[], from: V3) {
      neck.getWorldQuaternion(turn).invert();
      shine.visible = lamps.length > 0;
      if (!lamps.length) return;
      for (let i = 0; i < LAMPS * 2; i++) {
        const s = SIDES[i % 2],
          k = i >> 1,
          lamp = lamps[k];
        at.set(s * EYE[0], EYE[1], EYE[2]).applyMatrix4(neck.matrixWorld);
        by.copy(from).sub(at).normalize();
        if (lamp) by.add(to.copy(lamp).sub(at).normalize());
        if (by.lengthSq() < 0.01) by.set(0, 1, 0);
        by.normalize().applyQuaternion(turn).multiplyScalar(R * 0.98).add(to.set(s * EYE[0], EYE[1], EYE[2]));
        // The nearest is the largest.
        const big = lamp ? (k ? 0.6 : 1) : 0;
        for (let j = 0; j < spark.length; j += 3) light.setXYZ((i * spark.length + j) / 3, by.x + spark[j] * big, by.y + spark[j + 1] * big, by.z + spark[j + 2] * big);
      }
      light.needsUpdate = true;
    },
  };
}
