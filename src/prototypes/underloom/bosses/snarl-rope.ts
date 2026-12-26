/**
 * What the Snarl is made of: rope of three strands, each with its yarns, wound on the bones of its model. Six great turns go over and under
 * one another and leave a hole in front, and in the hole, deep in the dark, is the loose end: the only gold there is. A seventh hangs slack
 * round its hips. Fists are the knot sailors call a monkey's fist. When it is over the same turns lie on the floor (`strewn`).
 */
import * as T from 'three';
import type { Coat, Mason } from '../areas/mason';
import type { V3 } from '../game/types';
import { bell, Clay, egg, rest, strand, v3, type Hold, type Slow } from './clay';

const { clamp, lerp, smoothstep } = T.MathUtils,
  tau = Math.PI * 2,
  UP = v3(0, 1, 0);
/** Everything in Knot Hall is warm and brown, so it is neither: old rope, blue once, and tarred. Only what ties it up is the hall's. */
export const HUE = { rope: 0x5688b0, deep: 0x0e1422, worn: 0xb4d4dc, tie: 0x94604a, twine: 0x5e3a30, gold: 0xffb629, rust: 0x5a2606, pit: 0x0c0a12 };
const yarn = { tex: 'twist', cell: 99, solid: false } as const satisfies Coat,
  bare = { tex: 'plain', cell: 99, solid: false } as const satisfies Coat;

interface Lay {
  /** How often the three strands go round one another from end to end, and rows and faces to a strand. */
  twists: number;
  rows: number;
  n?: number;
  /** How long it is, about, in metres. */
  long: number;
  /** Any direction that is never along it. */
  out: (t: number) => V3;
  tint?: number;
  /** Light and dark, by place and by which way it faces: what lies deeper is darker. */
  shade?: (t: number, n: V3) => number;
}
const pale = new T.Color(),
  dark = new T.Color(),
  tone = new T.Color();
/** Laid rope along a line, as thick as `r` says. Each strand is round and has its own edges, so the grooves between them stay sharp. */
export function* laid(c: Clay, at: (t: number) => V3, r: (t: number) => number, coat: Coat, o: Lay): Slow {
  const l = c.lump(coat),
    n = o.n ?? 4,
    first = l.pos.length / 3,
    turn = tau * o.twists,
    // Its yarns lie across the strand, about as many to a hand's breadth whatever it is thick.
    along = Math.max(1, Math.round(o.long / (r(0.5) * 2.6))),
    [T0, S, Q, W, N, P] = [v3(), v3(), v3(), v3(), v3(), v3()];
  for (let j = 0; j <= o.rows; j++) {
    const t = j / o.rows,
      C = at(t),
      R = Math.max(0.002, r(t));
    T0.copy(at(t + 0.004)).sub(at(t - 0.004)).normalize();
    S.copy(o.out(t));
    S.addScaledVector(T0, -S.dot(T0)).normalize();
    Q.crossVectors(T0, S);
    pale.set(o.tint ?? HUE.rope);
    dark.set(coat.glow ? HUE.rust : HUE.deep).lerp(pale, 0.22);
    for (let k = 0; k < 3; k++) {
      const a = turn * t + (k * tau) / 3;
      for (let i = 0; i <= n; i++) {
        const b = a + ((i / n) * 2 - 1) * 1.76;
        // Three rounds pressed together: as far out as this, and as thick as that.
        P.set(0, 0, 0).addScaledVector(S, Math.cos(a) * 0.42 * R + Math.cos(b) * 0.58 * R).addScaledVector(Q, Math.sin(a) * 0.42 * R + Math.sin(b) * 0.58 * R);
        // The strand goes round as it goes along, and so does what it looks at.
        W.crossVectors(T0, P).multiplyScalar(turn / o.long).add(T0);
        N.set(0, 0, 0).addScaledVector(S, Math.cos(b)).addScaledVector(Q, Math.sin(b));
        N.addScaledVector(W, -N.dot(W) / W.lengthSq()).normalize();
        const out = Math.cos(b - a),
          k1 = smoothstep(out, -0.35, 0.75) * (0.93 + 0.07 * Math.sin(k * 2.1 + t * 17));
        tone.copy(dark).lerp(pale, k1);
        if (out > 0.8) tone.lerp(tint2.set(HUE.worn), 0.24 * (o.tint ? 0 : 1));
        tone.multiplyScalar(o.shade?.(t, N) ?? 1);
        c.point(l, P.add(C), N, k * 0.37 + (i / n) * 0.75, t * along, tone);
      }
    }
    yield;
  }
  const w = (n + 1) * 3;
  for (let j = 0; j < o.rows; j++)
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < n; i++) {
        const p = first + j * w + k * (n + 1) + i,
          q = p + w;
        l.index.push(p, p + 1, q + 1, p, q + 1, q);
      }
}
const tint2 = new T.Color();
/** Where it was cut it has come undone: yarns, every one going its own way. */
export function* frayed(c: Clay, at: V3, on: V3, r: number, long: number, n: number, tint: number, coat: Coat = yarn): Slow {
  const s = v3(on.y, on.z, -on.x).cross(on).normalize(),
    q = on.clone().cross(s);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      d = Math.sqrt((i + 0.5) / n),
      side = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(q, Math.sin(a)),
      far = long * (0.75 + 0.25 * Math.sin(i * 5.1)),
      p = (out: number, up: number) => at.clone().addScaledVector(side, out).addScaledVector(on, up);
    yield* strand(c, [p(d * r * 0.7, -0.3 * long), p(d * r * 0.85, 0.15 * far), p(d * r * 1.5, 0.6 * far), p(d * r * (2 + 0.5 * Math.sin(i * 3)), far * (1 - 0.25 * d))], (t) => r * 0.26 * (1.05 - t), coat, { n: 4, bits: 4, out: () => side, tint: (t) => tone.set(tint).multiplyScalar(0.6 + 0.4 * t).getHex(), uv: [0.2, 0.3] });
  }
}
/** Twine, wound round it a few times so that it doesn't. */
function* whipping(c: Clay, y: number, r: number, h: number, wraps: number): Slow {
  const p = Array.from({ length: wraps * 8 + 1 }, (_, i) => v3(Math.sin((i / 8) * tau) * r, y + (h * i) / (wraps * 8), Math.cos((i / 8) * tau) * r)),
    thick = (h / wraps) * 0.56;
  yield* strand(c, p, () => thick, bare, { n: 5, bits: wraps * 8, out: () => UP, tint: () => HUE.twine });
}
/** Single fibres that stand off it. */
function* fluff(c: Clay, n: number, from: (i: number) => { p: V3; n: V3 }): Slow {
  for (let i = 0; i < n; i++) {
    const { p, n: out } = from(i),
      side = v3(Math.sin(i * 2.7), Math.cos(i * 1.9), Math.sin(i * 4.1)).multiplyScalar(0.09),
      far = 0.06 + 0.07 * Math.sin(i * 5.3) ** 2;
    yield* strand(c, [p.clone().addScaledVector(out, -0.02), p.clone().addScaledVector(out, far * 0.7).addScaledVector(side, 0.4), p.clone().addScaledVector(out, far).add(side)], (t) => 0.0075 * (1.1 - t), yarn, { n: 3, bits: 3, out: () => out, tint: () => HUE.worn, uv: [0.1, 0.1] });
  }
}

/* ---------- the turns ---------- */
/** Which way the hole is. */
const E = v3(0, 0, 1),
  /** Each great turn: how wide it goes by the hole, and on which side. */
  RINGS = [[0.46, 88], [0.42, 274], [0.4, 33], [0.47, 212], [0.44, 152], [0.41, 327]].map(([a, b]) => v3(Math.cos((b * Math.PI) / 180), Math.sin((b * Math.PI) / 180)).multiplyScalar(Math.cos(a)).addScaledVector(E, Math.sin(a))),
  /** Where two cross, the first is on top at one end and the second at the other: chosen so that each goes over, under, over. */
  OVER = [-1, -1, 1, -1, 1, 1, -1, 1, -1, -1, 1, -1, -1, 1, -1],
  CROSS = RINGS.flatMap((a, i) => RINGS.slice(i + 1).map((b, k) => ({ i, j: i + 1 + k, at: a.clone().cross(b).normalize() }))).map((x, n) => ({ ...x, s: OVER[n] })),
  THICK = 0.19,
  FLAT = 0.78;
/** Higher or lower than the rest, there. */
const lift = (i: number, d: V3) => {
  let k = 0;
  for (const x of CROSS) if (x.i === i || x.j === i) k += (x.i === i ? x.s : -x.s) * (bell(Math.acos(clamp(d.dot(x.at), -1, 1)), 0.33) - bell(Math.acos(clamp(-d.dot(x.at), -1, 1)), 0.33));
  return k * 0.15;
};
const sides = RINGS.map((n) => {
  const a = v3(0.3, 0.5, 0.8).cross(n).normalize();
  return [a, n.clone().cross(a)] as const;
});
/** The middle of turn `i`, from the middle of the knot. The last is the slack one. */
function ring(i: number, t: number): V3 {
  const a = t * tau;
  if (i > 5) return v3(Math.sin(a) * (1.03 + 0.04 * Math.sin(a * 2 + 1)), -0.47 + 0.07 * Math.sin(a + 0.6) + 0.04 * Math.sin(a * 3), Math.cos(a) * (0.98 + 0.05 * Math.sin(a * 3)));
  const [e, q] = sides[i],
    d = v3().addScaledVector(e, Math.cos(a)).addScaledVector(q, Math.sin(a));
  d.multiplyScalar(0.96 + lift(i, d) + 0.02 * Math.sin(a * 3 + i));
  d.y *= FLAT;
  return d;
}
function* turnOf(c: Clay, i: number): Slow {
  const out = (t: number) => ring(i, t).normalize();
  yield* laid(c, (t) => ring(i, t), (t) => THICK * (1 + 0.04 * Math.sin(t * tau * 2 + i)), yarn, {
    twists: 7,
    rows: 80,
    long: 6,
    out,
    // Towards the middle of it there is no light, and little where another lies on it.
    shade: (t, n) => {
      const p = ring(i, t),
        far = p.length();
      return (0.16 + 0.84 * smoothstep(p.dot(n) / far, -0.25, 0.85)) * (i > 5 ? 1 : 0.62 + 0.38 * smoothstep(far, 0.66, 0.92));
    },
  });
  yield* fluff(c, 7, (k) => {
    const p = ring(i, (k * 0.618) % 1),
      n = p.clone().normalize().addScaledVector(UP, 0.4 * Math.sin(k * 3 + i)).normalize();
    return { p: p.addScaledVector(n, THICK * 0.93), n };
  });
}
/** Where turn `i` lies when nothing holds it any more, on a floor at 0: each across the last. */
export function strewn(i: number) {
  const flat = i > 5 ? UP.clone() : v3(RINGS[i].x, RINGS[i].y / FLAT, RINGS[i].z).normalize();
  if (flat.y < 0) flat.negate();
  const lean = v3(Math.sin(i * 2.4) * 0.2, 1, Math.cos(i * 1.7) * 0.2).normalize();
  return {
    at: v3(Math.sin(i * 2.1) * 0.62, THICK * (1.15 + 0.42 * i) + (i > 5 ? 0.47 : 0), Math.cos(i * 2.1) * 0.62),
    q: new T.Quaternion().setFromUnitVectors(flat, lean),
  };
}

/* ---------- hands ---------- */
const FIST = 0.225;
/** A monkey's fist: three bands of two turns, each over one of the others and under the next. */
function* fistOf(c: Clay): Slow {
  yield* egg(c, [0, 0, 0], [0.2, 0.2, 0.2], { ...bare, tint: HUE.pit }, { n: 8 });
  for (let b = 0; b < 3; b++)
    for (const s of [-1, 1]) {
      const at = (t: number) => {
        const a = t * tau,
          r = FIST + 0.035 * Math.cos(a * 2),
          p = [Math.cos(a) * r, Math.sin(a) * r, s * 0.072];
        return v3(p[(3 - b) % 3], p[(4 - b) % 3], p[(5 - b) % 3]);
      };
      yield* laid(c, at, () => 0.076, yarn, { twists: 4, rows: 24, n: 2, long: 1.5, out: (t) => at(t).normalize(), shade: (t, n) => 0.4 + 0.6 * smoothstep(at(t).normalize().dot(n), -0.3, 0.8) });
    }
}
/** One finger, a rope's end, straight up from its knuckle; its other joint is `long` up. */
function* fingerOf(c: Clay, long: number): Slow {
  const L = long * 1.75;
  yield* laid(c, (t) => v3(0, lerp(-0.08, L, t), 0), (t) => 0.078 - 0.012 * t, yarn, { twists: 1.7, rows: 12, n: 3, long: L, out: () => E });
  yield* whipping(c, L - 0.1, 0.07, 0.07, 3);
  yield* frayed(c, v3(0, L, 0), UP, 0.055, 0.17, 7, HUE.worn);
}

/* ---------- all of it ---------- */
/** A rope that several bones in a row share: `seg` from each to the next, straight up. */
const shared = (line: number[], seg: number) => (p: V3): Hold => {
  const k = clamp(p.y / seg + 0.5, 0, line.length - 0.001),
    i = Math.floor(k),
    t = k - i;
  return [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i)], t * t * (3 - 2 * t)];
};
const SEG = 0.42,
  END = 0.34,
  gilt = { ...yarn, glow: 0.42 } as const satisfies Coat;

/** Rope, by the bones of tools/underloom/Snarl/build.py. */
export function* bodyOf(c: Clay, bones: T.Skeleton): Slow {
  const on = (name: string) => {
      const { i, from } = rest(bones, name);
      c.hang(from, () => [i, i, 0]);
    },
    core = rest(bones, 'Core');
  on('Core');
  // Dark, with a hollow in front that the end is held in.
  yield* egg(c, [0, 0, 0], [0.66, 0.6, 0.66], { ...bare, tint: HUE.pit }, { n: 14, bump: (a, e) => -0.42 * bell(Math.acos(clamp(Math.cos(a) * Math.cos(e), -1, 1)), 0.62) });
  // And more of the same in there, or one would look through the gaps at nothing. None of it goes by the hole.
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + 0.5,
      n = v3(Math.cos(a), Math.sin(a)).multiplyScalar(0.62).addScaledVector(E, 0.78),
      e = v3(0.3, 0.5, 0.8).cross(n).normalize(),
      q = n.clone().cross(e),
      at = (t: number) => v3().addScaledVector(e, Math.cos(t * tau) * 0.7).addScaledVector(q, Math.sin(t * tau) * 0.7).multiply(v3(1, FLAT, 1));
    yield* laid(c, at, () => THICK, yarn, { twists: 4, rows: 28, n: 2, long: 4.4, out: (t) => at(t).normalize(), shade: () => 0.42 });
  }
  for (let i = 0; i < 7; i++) {
    const own = rest(bones, 'C' + i).i;
    c.hang(core.from, () => [own, own, 0]);
    yield* turnOf(c, i);
  }
  // Three small ones that close over the top.
  for (let k = 0; k < 3; k++) {
    on('K' + k);
    const lean = new T.Quaternion().setFromAxisAngle(v3(1), -0.42),
      at = (t: number) => v3(Math.sin(t * tau) * 0.32, 0.03 * Math.sin(t * tau * 2 + k), Math.cos(t * tau) * 0.29).applyQuaternion(lean);
    yield* laid(c, at, () => 0.125, yarn, { twists: 2, rows: 20, n: 3, long: 2, out: (t) => at(t).normalize(), shade: (_, n) => 0.55 + 0.45 * smoothstep(n.y, -0.5, 0.7) });
  }
  for (const n of ['A', 'B']) {
    const line = Array.from({ length: 9 }, (_, i) => rest(bones, n + i).i),
      thick = (t: number) => lerp(0.158, 0.118, t);
    c.hang(rest(bones, n + 0).from, shared(line, SEG));
    yield* laid(c, (t) => v3(0, lerp(-0.12, 9 * SEG, t), 0), thick, yarn, { twists: 6, rows: 66, long: 3.9, out: () => E, shade: (t) => 0.6 + 0.4 * smoothstep(t, 0, 0.12) });
    for (const y of [2.02, 3.44]) yield* whipping(c, y, thick(y / 3.78) * 1.03, 0.16, 4);
    yield* fluff(c, 12, (i) => {
      const a = i * 2.4,
        y = 0.4 + i * 0.27,
        d = v3(Math.sin(a), 0, Math.cos(a));
      return { p: d.clone().multiplyScalar(thick(y / 3.78) * 0.92).setY(y), n: d };
    });
    on(n + 'Fist');
    yield* fistOf(c);
    for (let k = 0; k < 4; k++) {
      const one = rest(bones, `${n}F${k}A`),
        two = rest(bones, `${n}F${k}B`),
        long = v3().setFromMatrixPosition(two.from).distanceTo(v3().setFromMatrixPosition(one.from));
      c.hang(one.from, (p) => [one.i, two.i, smoothstep(p.y, long * 0.6, long * 1.4)]);
      yield* fingerOf(c, long);
    }
  }
  // What it has kept: a teacup, and a plumb bob on its string.
  c.hang(core.from, () => [core.i, core.i, 0]);
  yield* cupOf(c, 0.44, -0.2, 0.98);
  yield* strand(c, [v3(-0.76, -0.3, 0.9), v3(-0.86, -0.42, 0.98), v3(-0.86, -0.7, 0.98)], () => 0.011, bare, { n: 4, bits: 5, out: () => E, tint: () => HUE.worn });
  yield* egg(c, [-0.86, -0.79, 0.98], [0.07, 0.12, 0.07], { ...bare, tint: 0x5a606c }, { n: 10, bump: (_, e) => -0.35 * smoothstep(-e, 0, 1.5) });
}
function* cupOf(c: Clay, x: number, y: number, z: number): Slow {
  const white = { ...bare, tint: 0xb8a890 };
  yield* egg(c, [x, y, z], [0.085, 0.08, 0.085], white, { n: 14, to: () => 0.5 });
  yield* egg(c, [x, y, z], [0.075, 0.066, 0.075], { ...bare, tint: 0x3a2c2a }, { n: 12, from: () => 0.35, to: () => 0.5 });
  yield* strand(c, [v3(x + 0.07, y + 0.02, z + 0.02), v3(x + 0.13, y + 0.01, z + 0.04), v3(x + 0.12, y - 0.04, z + 0.04), v3(x + 0.05, y - 0.055, z + 0.02)], () => 0.012, white, { n: 5, bits: 8, out: () => v3(0, 0.1, 1) });
}
/** The loose end: what is held, what is coiled up inside, and what trails out behind. */
export function* goldOf(c: Clay, bones: T.Skeleton): Slow {
  const gold = { tint: HUE.gold },
    core = rest(bones, 'Core'),
    heart = rest(bones, 'Heart');
  c.hang(core.from, () => [core.i, core.i, 0]);
  // Round and round into the hole, and out of the middle of that towards whoever looks.
  const eye = (t: number) => {
    const a = t * tau * 2.6,
      r = 0.27 * (1 - t);
    return v3(Math.sin(a) * r, Math.cos(a) * r * 0.9, 0.52 + 0.3 * t * t);
  };
  yield* laid(c, eye, (t) => 0.078 - 0.012 * t, gilt, { ...gold, twists: 5, rows: 56, n: 3, long: 2.4, out: () => v3(0.02, 0.03, 1), shade: (t) => 0.62 + 0.38 * t });
  yield* frayed(c, v3(0, 0, 0.82), E, 0.05, 0.12, 7, HUE.gold, gilt);
  c.hang(heart.from, () => [heart.i, heart.i, 0]);
  const ball = (t: number) => {
    const a = t * tau * 4,
      e = lerp(-1, 1.1, t);
    return v3(Math.sin(a) * Math.cos(e) * 0.21, Math.sin(e) * 0.17, Math.cos(a) * Math.cos(e) * 0.21);
  };
  yield* egg(c, [0, 0, 0], [0.17, 0.14, 0.17], { ...gilt, tint: HUE.gold }, { n: 8 });
  yield* laid(c, ball, () => 0.075, gilt, { ...gold, twists: 5, rows: 48, n: 2, long: 4, out: (t) => ball(t).normalize() });
  const line = Array.from({ length: 8 }, (_, i) => rest(bones, 'G' + i).i);
  c.hang(rest(bones, 'G0').from, shared(line, END));
  yield* laid(c, (t) => v3(0, lerp(0, 8 * END - 0.1, t), 0), (t) => 0.08 - 0.012 * t, gilt, { ...gold, twists: 5, rows: 45, n: 3, long: 2.6, out: () => E });
  yield* frayed(c, v3(0, 8 * END - 0.1, 0), UP, 0.066, 0.34, 9, HUE.gold, gilt);
}

/** The heap it leaves: the same turns where `strewn` put them, both arms, hands that have let go, and the cup, which is whole. */
export function* heapOf(c: Clay, S: number): Slow {
  const none = (): Hold => [0, 0, 0];
  for (let i = 0; i < 7; i++) {
    const { at, q } = strewn(i);
    c.hang(new T.Matrix4().compose(at.multiplyScalar(S), q, v3(S, S, S)), none);
    yield* turnOf(c, i);
  }
  c.hang(new T.Matrix4().makeScale(S, S, S), none);
  yield* cupOf(c, 0.5, 0.08, 1.75);
  for (const s of [-1, 1]) {
    c.hang(new T.Matrix4().makeScale(S, S, S), none);
    const line = new T.CatmullRomCurve3([v3(s * 0.5, 0.75, 0.2), v3(s * 1.15, 0.45, 0.5), v3(s * 1.6, 0.15, 0.1), v3(s * 2.2, 0.13, -0.4), v3(s * 2.75, 0.13, 0.15), v3(s * 2.6, 0.13, 0.9), v3(s * 2.05, 0.13, 1.2)]);
    yield* laid(c, (t) => line.getPoint(clamp(t, 0, 1)), (t) => lerp(0.155, 0.12, t), yarn, { twists: 6, rows: 66, long: 3.9, out: () => UP });
    c.hang(new T.Matrix4().compose(v3(s * 1.78, 0.27, 1.32).multiplyScalar(S), new T.Quaternion().setFromEuler(new T.Euler(1.3, 0, s * 1.3)), v3(S, S, S)), none);
    yield* fistOf(c);
    for (let k = 0; k < 4; k++) {
      const w = [-1.12, -0.37, 0.37, 1.2][k];
      c.hang(new T.Matrix4().compose(v3(s * 1.78, 0.27, 1.32).multiplyScalar(S), new T.Quaternion().setFromEuler(new T.Euler(1.3, 0, s * 1.3)), v3(S, S, S)).multiply(new T.Matrix4().compose(v3(0.24 * Math.sin(w), 0.12, 0.13 * Math.cos(w)), new T.Quaternion().setFromEuler(new T.Euler(0.5, w, 0, 'YXZ')), v3(1, 1, 1))), none);
      yield* fingerOf(c, 0.34);
    }
  }
}

/**
 * The cords it hangs by, all in one: each is bent over a row of bones, so that what goes to the card is that and not every corner.
 * `long`: about how far each goes, so that its lay isn't stretched.
 */
export class Cords {
  readonly node: T.Group;
  private bones: T.Bone[] = [];
  private bits = 8;
  private long: number;
  private mesh: T.SkinnedMesh;
  private constructor(m: Mason, c: Clay, bones: T.Skeleton, long: number, mid: V3) {
    this.long = long;
    this.bones = bones.bones;
    const part = m.part(() => {});
    this.node = part.node;
    [this.mesh] = c.dress(part.skin, bones);
    this.mesh.frustumCulled = false;
    part.node.add(...bones.bones, this.mesh);
    m.place(part, 0, 0, 0);
    // Lit by what is round the middle of the ring.
    part.node.position.copy(mid);
    part.node.rotation.set(0, 0, 0);
  }
  static async make(m: Mason, mid: V3, n: number, r: number, long: number, tint: number, breath?: () => Promise<void>) {
    const c = new Clay(),
      bits = 8,
      bones = Array.from({ length: n * (bits + 1) }, (_, i) => {
        const b = new T.Bone();
        b.position.set(0, ((i % (bits + 1)) * long) / bits, 0);
        b.updateMatrixWorld();
        return b;
      }),
      work = function* (): Slow {
        for (let i = 0; i < n; i++) {
          c.hang(new T.Matrix4(), ({ y }) => {
            const k = clamp((y / long) * bits, 0, bits - 0.001),
              a = Math.floor(k);
            return [i * (bits + 1) + a, i * (bits + 1) + a + 1, k - a];
          });
          yield* laid(c, (t) => v3(0, t * long, 0), () => r, yarn, { twists: 14, rows: 112, n: 2, long, out: () => E, tint });
          // Seen once it has snapped.
          yield* frayed(c, v3(0, long, 0), UP, r * 0.8, 0.6, 7, tint);
        }
      };
    await c.knead(work(), breath);
    return new Cords(m, c, new T.Skeleton(bones), long, mid);
  }
  /** Cord `i`, from here to there; `sag`: metres its middle hangs below the straight line. */
  set(i: number, from: V3, to: V3, sag = 0) {
    const { bits, long } = this,
      at = (o: V3, k: number) => o.lerpVectors(from, to, k).setY(o.y - sag * 4 * k * (1 - k));
    for (let j = 0; j <= bits; j++) {
      const b = this.bones[i * (bits + 1) + j];
      at(b.position, j / bits).sub(this.node.position);
      at(a1, Math.min(1, (j + 0.5) / bits)).sub(at(a2, Math.max(0, (j - 0.5) / bits)));
      const far = a1.length();
      b.quaternion.setFromUnitVectors(UP, a1.normalize());
      b.scale.set(1, j % bits ? (far * bits) / long : (far * bits * 2) / long, 1);
    }
  }
  dispose() {
    this.node.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
  }
}
const a1 = v3(),
  a2 = v3();
