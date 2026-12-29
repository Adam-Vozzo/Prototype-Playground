/**
 * The four who hold the town, as one dreams of them before one has met any: the Dyer, the Provost, the Reader and the Treadler, as tall as the
 * mist is deep, drawn like the town on the same linen. Each has a line to its gunwale in one hand and a bell in the other. A bell that has been
 * reached is let go of: down it goes, and the line after it, and the head sinks. Nobody says who they are. One meets each of them again, awake.
 *
 * Own frame of each: the town's deck at 0, its feet far under that in the white, the town along +z. The bell hangs at BELL.
 */
import * as T from 'three';
import { Clay, egg, hoop, sheet, strand, tau, v3, type Slow } from '../../bosses/clay';
import type { V3 } from '../../game/types';
import { recipe, sheet as painted } from '../../look/paint';
import type { Coat, Mason } from '../mason';
import { palettes } from '../palettes';

/** Where its bell hangs, from the middle of one: up and out over the town. */
export const BELL = new T.Vector3(0, 30, 27);
/** The hand over it, and the one with the line in it. */
const HAND = new T.Vector3(0, 36.5, 27),
  LINE = new T.Vector3(-10.5, 17, 12);
/** Linen with a soft pencil gone over it, all one way, as one fills in a shade: eight metres of a giant to a sheet. */
recipe('hatched', () =>
  painted(128, 128, (c, r) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 150; i++) {
      const x = Math.floor(r() * 128),
        y = Math.floor(r() * 128),
        n = 10 + Math.floor(r() * 26);
      c.fillStyle = `rgba(126,111,92,${(0.1 + r() * 0.22).toFixed(2)})`;
      for (let k = 0; k < n; k++) c.fillRect((x + k) % 128, (y + Math.floor(k * 1.6)) % 128, 1, 2);
    }
  }),
);
const paper = { tex: 'hatched', cell: 99, solid: false, glow: 0.78 } as const satisfies Coat;
/** What a thing is drawn with: how light it is itself, 0 the pencil and 1 the linen. It goes through as a grey, and is made linen in `shade`. */
const grey = (k: number) => new T.Color(k, k, k).getHex(),
  LIGHT = grey(0.96),
  CLOTH = grey(0.72),
  DEEP = grey(0.45),
  INK = grey(0);
const { lerp, smoothstep, clamp } = T.MathUtils;

export type Who = 'dyer' | 'provost' | 'reader' | 'treadler';

/** An arm in a sleeve, from a shoulder to a wrist, by an elbow that hangs. */
function* arm(c: Clay, from: V3, to: V3, r: number, sag: number, sleeve: number): Slow {
  const mid = from.clone().lerp(to, 0.5).add(v3(0, -sag, 0));
  yield* strand(c, [from, mid, to], (t) => r * (1 - 0.45 * t) + (sleeve ? sleeve * smoothstep(t, 0.35, 0.72) * (t < 0.74 ? 1 : 0) : 0), paper, { n: 9, bits: 14, tint: (t) => (sleeve && t < 0.73 ? CLOTH : LIGHT) });
}
/** A hand from above, its fingers bent over what it holds. */
function* hand(c: Clay, at: V3, s: number, tint: number): Slow {
  yield* egg(c, [at.x, at.y + 0.5 * s, at.z], [1.25 * s, 0.75 * s, 1.35 * s], paper, { n: 10, tint: () => tint });
  for (const x of [-0.95, -0.32, 0.32, 0.95])
    yield* strand(c, [v3(x, 0.6, 0.6), v3(x * 1.05, 0.5, 1.7), v3(x * 0.95, -0.7, 1.75), v3(x * 0.6, -1.1, 0.9)].map((p) => p.multiplyScalar(s).add(at)), 0.3 * s, paper, { n: 5, bits: 6, tint: () => tint });
  yield* strand(c, [v3(1.0, 0.4, -0.6), v3(1.7, -0.2, 0), v3(0.9, -0.9, 0.7)].map((p) => p.multiplyScalar(s).add(at)), 0.33 * s, paper, { n: 5, bits: 5, tint: () => tint });
}
/** Something that hangs: so wide at each height, `deep` times as deep, and in so many folds. */
function* gown(c: Clay, rows: [y: number, r: number][], folds: number, by: number, o: { deep?: number; tint?: number; z?: (y: number) => number } = {}): Slow {
  const at = (v: number) => {
    const k = clamp(v, 0, 1) * (rows.length - 1),
      i = Math.min(rows.length - 2, Math.floor(k)),
      f = k - i,
      s = f * f * (3 - 2 * f);
    return [lerp(rows[i][0], rows[i + 1][0], f), lerp(rows[i][1], rows[i + 1][1], s)];
  };
  yield* sheet(
    c,
    30,
    (rows.length - 1) * 3,
    paper,
    (u, v) => {
      const [y, r] = at(v),
        a = u * tau,
        k = r * (1 + by * Math.sin(a * folds + Math.sin(y * 0.2) * 0.7) * (1 - v * 0.7));
      return v3(Math.sin(a) * k, y, Math.cos(a) * k * (o.deep ?? 0.8) + (o.z?.(y) ?? 0));
    },
    { tint: () => o.tint ?? CLOTH },
  );
}
const pencil = (c: Clay, pts: V3[], r = 0.22) => strand(c, pts, (t) => r * (0.35 + 0.65 * Math.sin(Math.PI * clamp(t, 0.04, 0.96))), paper, { n: 4, bits: 12, tint: () => INK });

interface Shape {
  /** What stands still. */
  body(c: Clay): Slow;
  /** What bows, from its own neck. */
  head(c: Clay): Slow;
  neck: V3;
  shoulder: V3;
  arm: [r: number, sag: number, sleeve: number, hand: number, tint: number];
  /** How far the head goes down, radians. */
  bows: number;
}
const shapes: Record<Who, Shape> = {
  // An old badger with his shoulders come down, a cap, and an apron.
  dyer: {
    neck: v3(0, 34, 4.5),
    shoulder: v3(8, 31, 2),
    arm: [3.1, 3, 0, 1.45, CLOTH],
    bows: 0.55,
    *body(c) {
      yield* gown(c, [[-30, 15], [-8, 14], [8, 13.4], [20, 12.4], [29, 10.4], [35, 6], [37, 1]], 7, 0.03, { deep: 0.82, tint: DEEP });
      // The apron, and the strings of it.
      yield* sheet(c, 12, 8, paper, (u, v) => v3((u - 0.5) * lerp(17, 11, v), lerp(-24, 26, v), 11.9 - 3.4 * v * v - 9 * (u - 0.5) ** 2), { tint: () => LIGHT });
      for (const s of [-1, 1]) yield* pencil(c, [v3(s * 5.5, 26, 8.6), v3(s * 6.8, 31, 6), v3(s * 4, 35.5, 2)], 0.45);
      yield* pencil(c, [v3(-8.6, 6, 10), v3(0, 5, 12.4), v3(8.6, 6, 10)], 0.4);
      yield* arm(c, v3(-8, 31, 2), LINE, 3.1, 0, 0);
      yield* hand(c, LINE, 1.4, CLOTH);
    },
    *head(c) {
      yield* egg(c, [0, 3.6, 1.6], [6.4, 5.8, 6.2], paper, { n: 18, tint: () => LIGHT });
      yield* egg(c, [0, 1.6, 7.6], [2.7, 2.2, 4.4], paper, { n: 12, tint: (d) => (d.z > 0.86 ? INK : LIGHT) });
      // His two stripes, over the eyes. The one thing of a badger nobody forgets.
      for (const s of [-1, 1]) {
        yield* strand(c, [v3(s * 1.7, 2.6, 10.3), v3(s * 2.7, 4.5, 7.2), v3(s * 3.4, 7.6, 4.2), v3(s * 3.9, 8.6, 0)], (t) => 0.7 + 0.9 * Math.sin(Math.PI * Math.min(1, t * 1.1)), paper, { n: 6, bits: 10, flat: 0.4, out: () => v3(0, 0.7, 0.7), tint: () => INK });
        yield* egg(c, [s * 5.9, 6.6, 0.4], [1.5, 1.9, 1], paper, { n: 8, tint: () => DEEP });
      }
      yield* egg(c, [0, 9.2, 0.4], [6.2, 2.2, 5.8], paper, { n: 16, tint: () => CLOTH });
      yield* hoop(c, v3(0, 8.3, 0.4), v3(0, 1, 0.08), 6, 0.55, paper, { n: 5, bits: 20, tint: () => DEEP });
      for (let i = -2; i <= 2; i++) yield* strand(c, [v3(i * 1.1, 0, 6.8), v3(i * 1.4, -4, 6.6), v3(i * 0.9, -8 + Math.abs(i), 5.4)], (t) => 1 * (1 - t * 0.8), paper, { n: 5, bits: 6, tint: () => LIGHT });
    },
  },
  // A bell that is somebody: cracked, with two rivets over the crack and a cramp across it. What it holds a line with is its own rope.
  provost: {
    neck: v3(0, 44, 0),
    shoulder: v3(0, 43, 2),
    arm: [0.55, -4, 0, 0, DEEP],
    bows: 0.16,
    *body(c) {
      // The yoke it hangs from, and the two posts of that, a long way down.
      yield* strand(c, [v3(-21, 45, -1), v3(0, 47.5, -1), v3(21, 45, -1)], 1.7, paper, { n: 6, bits: 10, tint: () => DEEP });
      for (const s of [-1, 1]) yield* strand(c, [v3(s * 20.5, 47, -1), v3(s * 21.5, 10, -1), v3(s * 22.5, -34, -1)], 1.5, paper, { n: 6, bits: 6, tint: () => DEEP });
    },
    *head(c) {
      const rows: [number, number][] = [[-37, 17.6], [-35, 16.4], [-28, 13], [-18, 10.8], [-9, 9.6], [-4.5, 8], [-2, 4.4], [-1, 0.6]];
      yield* gown(c, rows, 1, 0, { deep: 1, tint: LIGHT });
      yield* egg(c, [0, -36.4, 0], [16.4, 1.2, 16.4], paper, { n: 20, tint: () => INK });
      for (const [y, r] of [[-33.4, 15.7], [-31.6, 14.9], [-9.4, 9.9], [-7.8, 9.6]] as const) yield* hoop(c, v3(0, y, 0), v3(0, 1, 0), r, 0.34, paper, { n: 4, bits: 28, tint: () => DEEP });
      // The face nobody made.
      yield* pencil(c, [v3(0.4, -36, 16.9), v3(-0.9, -30, 14.4), v3(0.8, -25, 12.9), v3(-0.5, -20, 11.7), v3(0.3, -15.6, 10.9)], 0.75);
      for (const s of [-1, 1]) yield* egg(c, [s * 3.3, -16.6, 10.6], [1.3, 1.3, 0.8], paper, { n: 10, tint: () => INK });
      yield* strand(c, [v3(-3.3, -16.6, 11), v3(0, -16.9, 11.7), v3(3.3, -16.6, 11)], 0.45, paper, { n: 5, bits: 6, tint: () => DEEP });
      yield* hoop(c, v3(0, 0.8, 0), v3(0, 0, 1), 1.9, 0.6, paper, { n: 6, bits: 14, tint: () => DEEP });
      yield* strand(c, [v3(-9.8, -8.6, 2), v3(-13, -16, 6), LINE.clone().sub(v3(0, 44, 0))], 0.8, paper, { n: 6, bits: 10, tint: () => CLOTH });
    },
  },
  // Thin as a post, six arms, a card in every hand but two, and a glass where one eye was.
  reader: {
    neck: v3(0, 39, 2),
    shoulder: v3(3.4, 35.5, 2),
    arm: [1.5, 3, 1.3, 1.05, LIGHT],
    bows: 0.6,
    *body(c) {
      yield* gown(c, [[-32, 13], [-12, 9.4], [8, 6.6], [22, 5.2], [32, 5.6], [37, 4.2], [39, 2]], 9, 0.1, { deep: 0.9 });
      yield* strand(c, [v3(-4.4, 38, -1.6), v3(-4.6, 36, 3), v3(0, 33, 5.6), v3(4.6, 36, 3), v3(4.4, 38, -1.6)], 1.1, paper, { n: 6, bits: 14, tint: () => DEEP });
      yield* pencil(c, [v3(0, 32.4, 6), v3(0.4, 10, 6.6), v3(0, -20, 11)], 0.4);
      for (const s of [-1, 1]) for (const x of [2.2, 4.1]) yield* pencil(c, [v3(s * x * 0.7, 26, 5.2), v3(s * x, 6, 6.4 - x * 0.35), v3(s * x * 1.7, -22, 10.6 - x * 0.7)], 0.24);
      for (const [s, y, to] of [[1, 31, v3(15, 40, 7)], [1, 27, v3(13.5, 22, 11)], [-1, 31, v3(-15.5, 37, 6)], [-1, 25, v3(-14.5, 8, 9)]] as const) {
        yield* arm(c, v3(s * 3.6, y, 1), to, 1.3, 2.4, 1);
        yield* hand(c, to, 0.95, LIGHT);
        // The card: a sheet with holes nobody can read from here.
        const at = to.clone().add(v3(0, 3.1, 1.3));
        for (const back of [0, 1]) yield* sheet(c, 1, 1, paper, (u, v) => at.clone().add(v3((back ? 0.5 - u : u - 0.5) * 5.4, (v - 0.5) * 7.4, (v - 0.5) * -1.4)), { tint: () => LIGHT });
        for (let i = 0; i < 7; i++) yield* egg(c, [at.x - 1.8 + (i % 3) * 1.8, at.y + 2.2 - Math.floor(i / 3) * 1.9, at.z + 0.1 - (2.2 - Math.floor(i / 3) * 1.9) * 0.19], [0.42, 0.62, 0.12], paper, { n: 6, tint: () => INK });
      }
      yield* arm(c, v3(-3.4, 35, 2), LINE, 1.5, -1, 1);
      yield* hand(c, LINE, 1.05, LIGHT);
    },
    *head(c) {
      yield* strand(c, [v3(0, -2, -0.4), v3(0, 2.6, 0.6)], 1.3, paper, { n: 8, bits: 4, tint: () => LIGHT });
      yield* egg(c, [0, 5.4, 1.2], [3.2, 4.4, 3.5], paper, { n: 16, tint: () => LIGHT });
      yield* strand(c, [v3(0, 6.6, 4.5), v3(0, 4.6, 6), v3(0, 4, 4.6)], 0.62, paper, { n: 6, bits: 6, tint: () => LIGHT });
      yield* hoop(c, v3(1.5, 6.4, 4.5), v3(0.25, 0, 1), 1.55, 0.45, paper, { n: 5, bits: 16, tint: () => INK });
      yield* egg(c, [1.5, 6.4, 4.4], [1.3, 1.3, 0.5], paper, { n: 10, tint: () => CLOTH });
      yield* pencil(c, [v3(-2.4, 6.2, 4), v3(-1.5, 5.9, 4.6), v3(-0.6, 6.2, 4.6)], 0.3);
      // Hair of paper, cut in strips.
      for (let i = 0; i < 9; i++) {
        const s = Math.sin((i / 8 - 0.5) * Math.PI);
        yield* strand(c, [v3(s * 1.4, 9.7, 0.4), v3(s * 3.7, 8, -0.8 - Math.cos(s) * 1.8), v3(s * 4.4, 3.5, -1.6 - Math.cos(s) * 2), v3(s * 4.8, -0.5 - (i % 3), -1.4 - Math.cos(s) * 2)], 0.8, paper, { n: 5, bits: 7, flat: 0.3, out: (t) => v3(s, 0.4 - t, -0.6), tint: () => (i % 2 ? CLOTH : LIGHT) });
      }
    },
  },
  // An old woman to the waist, and then a tail, and her hair goes down with it into the white.
  treadler: {
    neck: v3(0, 35, 3),
    shoulder: v3(6.6, 31, 2),
    arm: [2.1, 3.4, 0, 1.25, LIGHT],
    bows: 0.6,
    *body(c) {
      yield* gown(c, [[-32, 12.5], [-14, 12], [0, 10.6], [12, 7.4], [22, 7.6], [31, 8], [35, 3.4], [37, 2]], 3, 0.03, { deep: 0.78, tint: LIGHT });
      // The first rows of her scales, where the shawl stops.
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 9; i++) {
          const a = ((i + (j % 2) / 2) / 9 - 0.5) * 2.3,
            y = 8 - j * 5,
            r = lerp(8.6, 12.4, j / 4);
          yield* pencil(c, [v3(Math.sin(a - 0.13) * r, y, Math.cos(a - 0.13) * r * 0.8), v3(Math.sin(a) * (r + 0.7), y - 3.6, Math.cos(a) * (r + 0.7) * 0.8), v3(Math.sin(a + 0.13) * r, y, Math.cos(a + 0.13) * r * 0.8)], 0.24);
        }
      // Hair that has come forward, and goes down with the rest.
      for (const [s, x] of [[-1, 6.2], [1, 5.4], [1, 7]] as const) yield* strand(c, [v3(s * 3.4, 42, 2.4), v3(s * x * 0.86, 34, 6), v3(s * x, 18, 8.4), v3(s * x * 1.15, -2, 9.2), v3(s * x * 1.5, -30, 10)], (t) => 1.15 * (1 - 0.5 * t), paper, { n: 6, bits: 14, flat: 0.5, tint: () => DEEP });
      yield* strand(c, [v3(-7.6, 32, 0), v3(-3, 25, 7.4), v3(0, 18, 8), v3(3, 25, 7.4), v3(7.6, 32, 0)], 1.5, paper, { n: 6, bits: 14, flat: 0.6, tint: () => DEEP });
      // The end of it stands up out of the mist behind her.
      yield* strand(c, [v3(8, -34, -6), v3(20, -22, -8), v3(27, -4, -6), v3(25, 14, -3)], (t) => 6.4 * (1 - 0.82 * t), paper, { n: 12, bits: 16, tint: () => LIGHT });
      for (const s of [-1, 1]) yield* strand(c, [v3(25, 13, -3), v3(25 + s * 6, 21, -2.4), v3(25 + s * 11.5, 23, -1)], (t) => 0.7 + 3.4 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), paper, { n: 8, bits: 9, flat: 0.18, out: () => v3(0, 0, 1), tint: () => CLOTH });
      yield* arm(c, v3(-6.6, 31, 2), LINE, 2.1, 0, 0);
      yield* hand(c, LINE, 1.25, LIGHT);
    },
    *head(c) {
      yield* egg(c, [0, 4.4, 1], [4.3, 5.4, 4.5], paper, { n: 18, tint: () => LIGHT });
      for (const s of [-1, 1]) {
        // Eyes shut, a long time ago: a lid, the line under it, and the hollow round both.
        yield* egg(c, [s * 1.75, 5.2, 4.55], [1.25, 0.85, 0.75], paper, { n: 10, tint: () => DEEP });
        yield* pencil(c, [v3(s * 0.55, 4.95, 5.3), v3(s * 1.75, 4.35, 5.35), v3(s * 2.95, 4.9, 4.65)], 0.3);
        yield* pencil(c, [v3(s * 0.6, 6.5, 5.2), v3(s * 1.9, 6.9, 5), v3(s * 3.2, 6, 4.2)], 0.14);
        yield* pencil(c, [v3(s * 1.5, 3.4, 5.2), v3(s * 2.1, 2.2, 4.9), v3(s * 1.9, 1, 4.6)], 0.14);
      }
      yield* strand(c, [v3(0, 6.2, 5.1), v3(0, 4, 6.5), v3(0, 3.5, 5.3)], 0.7, paper, { n: 6, bits: 6, tint: () => LIGHT });
      yield* pencil(c, [v3(-1.3, 2, 5.05), v3(0, 1.9, 5.5), v3(1.3, 2, 5.05)], 0.22);
      for (let i = 0; i < 11; i++) {
        const s = (i / 10 - 0.5) * 2,
          back = Math.sqrt(1 - s * s * 0.8);
        yield* strand(c, [v3(s * 1.2, 9.9, 1), v3(s * 5, 7.6, 1 - back * 3.6), v3(s * 7.4, -4, 0.5 - back * 5), v3(s * 9.2, -20, -back * 6 + 1), v3(s * 10.4, -42 - (i % 3) * 5, -back * 6)], (t) => 1.9 * (1 - 0.6 * t), paper, { n: 6, bits: 14, flat: 0.5, out: () => v3(s, 0.1, -back), tint: () => (i % 2 ? DEEP : CLOTH) });
      }
    },
  },
};

/** The light it is drawn in, from the same side as the town's (linen.ts), with the greys made linen. */
function shade(c: Clay, yaw: number) {
  const sun = new T.Vector3(...palettes.dream.sunDir).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), -yaw),
    dark = new T.Color(0x9f917c),
    pale = new T.Color(0xfbf5e9),
    ink = new T.Color(0x7e6f5c),
    out = new T.Color();
  for (const l of c.lumps.values())
    for (let i = 0; i < l.pos.length; i += 3) {
      l.uv[(i / 3) * 2] = (l.pos[i] + l.pos[i + 2] * 0.8) / 8;
      l.uv[(i / 3) * 2 + 1] = l.pos[i + 1] / 8;
      const own = Math.sqrt(l.rgb[i]),
        lit = smoothstep(l.nor[i] * sun.x + l.nor[i + 1] * sun.y + l.nor[i + 2] * sun.z, -0.4, 0.85);
      out.copy(dark).lerp(pale, lit * (0.35 + 0.65 * own));
      // What is drawn hard keeps its line, lit or not.
      if (own < 0.3) out.lerp(ink, 1 - own / 0.3);
      l.rgb[i] = out.r;
      l.rgb[i + 1] = out.g;
      l.rgb[i + 2] = out.b;
    }
}

export interface Giant {
  /** The place of its hand with the line in it, in the world. */
  line: V3;
  /** From here on it holds nothing. */
  letGo(): void;
  /** Seconds since, -1 while it holds. */
  gone: number;
  update(dt: number, time: number): void;
}

/** One of them, with its bell at `bell` in the world, looking along `yaw`. */
export async function giant(m: Mason, who: Who, bell: V3, yaw: number, breath: () => Promise<void>): Promise<Giant> {
  const shape = shapes[who],
    turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw),
    foot = bell.clone().sub(BELL.clone().applyQuaternion(turn)),
    cast = async (work: (c: Clay) => Slow, at: V3) => {
      const c = new Clay();
      await c.knead(work(c), breath);
      shade(c, yaw);
      const { node } = c.cast(m);
      node.position.copy(at).applyQuaternion(turn).add(foot);
      node.quaternion.copy(turn);
      return node;
    };
  const [r, sag, sleeve, size, tint] = shape.arm,
    reach = HAND.clone().sub(shape.shoulder);
  await cast(shape.body, v3());
  const head = await cast(shape.head, shape.neck),
    limb = await cast(function* (c) {
      yield* arm(c, v3(), reach, r, sag, sleeve);
      if (size) yield* hand(c, reach, size, tint);
      // What the bell hangs by.
      yield* strand(c, [reach, reach.clone().add(v3(0, -3.2, 0)), reach.clone().add(v3(0, -6.4, 0))], 0.16, paper, { n: 4, bits: 3, tint: () => INK });
    }, shape.shoulder);
  // Solid enough that nobody flies through it, and simple: a post, with nothing of it to be seen.
  m.lathe(foot.x, foot.y - 30, foot.z, who === 'provost' ? [[0, 17], [37, 15], [52, 10], [74, 8]] : [[0, 12], [40, 9], [62, 8], [74, 5]], 8, { tex: 'plain', solid: 'cloth', cell: 99, unseen: true });
  const q = new T.Quaternion(),
    ease = (k: number) => k * k * (3 - 2 * k),
    line = LINE.clone().applyQuaternion(turn).add(foot),
    tip = (node: T.Object3D, a: number, b = 0) => node.quaternion.copy(turn).multiply(q.setFromEuler(new T.Euler(a, 0, b)));
  const seed = bell.x * 0.13 + bell.z * 0.07;
  const me: Giant = {
    line,
    gone: -1,
    letGo() {
      if (me.gone < 0) me.gone = 0;
    },
    update(dt, time) {
      if (me.gone >= 0) me.gone += dt;
      const k = me.gone < 0 ? 0 : ease(clamp(me.gone / 2.6, 0, 1)),
        breath = Math.sin(time * 0.6 + seed);
      tip(head, shape.bows * k + 0.025 * breath * (1 - k), 0.02 * Math.sin(time * 0.37 + seed));
      tip(limb, 0.95 * k + 0.012 * breath);
    },
  };
  me.update(0, 0);
  return me;
}
