/**
 * What the hands painted on the staves of the Mooring, hanging on a line with a pot between their knees, as people paint barges: a vine that goes up
 * the way one climbs, and on it at every lift something else. Flowers by the washing, fish by the harbour-master, birds in the weather, suns by the
 * bench, stars under the brass. Beside it the metres, so that one knows.
 * All of it is flat on the iron, three centimetres off it.
 */
import { ShapeUtils, Vector2 } from 'three';
import type { Coat, Mason } from '../../../areas/mason';
import { numerals } from '../../kits/bearers';
import type { P } from './kit';

type Dot = readonly [number, number];
const [cream, ochre, coral, teal, leaf, ink] = [0xfff0d4, 0xf2b040, 0xe8805c, 0x3fa096, 0x6cb27c, 0x3c5468];
const paint = (tint: number): Coat => ({ tex: 'bone', tint, uv: 1.6, solid: false, cell: 9 });

/** In a frame with the wall behind it: x to the right, y up, z off the wall. */
class Brush {
  constructor(
    readonly m: Mason,
    readonly x = 0,
    readonly y = 0,
    readonly s = 1,
    readonly turn = 0,
  ) {}
  shape(dots: readonly Dot[], tint: number, layer = 0) {
    const [c, s] = [Math.cos(this.turn) * this.s, Math.sin(this.turn) * this.s],
      pts = dots.map(([u, v]): P => [this.x + u * c - v * s, this.y + u * s + v * c, 0.045 + layer * 0.015]);
    // Corner by corner: birds aren't convex.
    const flat = dots.map(([u, v]) => new Vector2(u, v));
    if (ShapeUtils.area(flat) < 0) {
      flat.reverse();
      pts.reverse();
    }
    for (const [i, j, k] of ShapeUtils.triangulateShape(flat, [])) this.m.tri(pts[i], pts[j], pts[k], paint(tint));
  }
  round(u: number, v: number, r: number, n: number, tint: number, layer = 0, squash = 1) {
    this.shape(Array.from({ length: n }, (_, i): Dot => [u + Math.cos((i / n) * Math.PI * 2) * r, v + Math.sin((i / n) * Math.PI * 2) * r * squash]), tint, layer);
  }
  /** `n` of the same thing round the middle. */
  rays(n: number, dots: readonly Dot[], tints: number[], layer = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        [c, s] = [Math.cos(a), Math.sin(a)];
      this.shape(dots.map(([u, v]): Dot => [u * c - v * s, u * s + v * c]), tints[i % tints.length], layer);
    }
  }
}
type Motif = (b: Brush, k: number) => void;
const flower: Motif = (b, k) => {
    b.rays(6, [[-0.06, 0.12], [0.06, 0.12], [0.185, 0.34], [0.11, 0.5], [-0.11, 0.5], [-0.185, 0.34]], k % 2 ? [cream, 0xf6dcc0] : [coral, 0xf09a74]);
    b.round(0, 0, 0.17, 7, ochre, 1);
  },
  fish: Motif = (b, k) => {
    const [skin, fin] = k % 2 ? [ochre, coral] : [teal, ochre];
    b.shape([[0.5, 0], [0.26, 0.2], [-0.05, 0.23], [-0.34, 0.06], [-0.34, -0.06], [-0.05, -0.23], [0.26, -0.2]], skin);
    b.shape([[-0.3, 0], [-0.56, 0.24], [-0.48, 0], [-0.56, -0.24]], fin, 1);
    for (const u of [0.12, -0.04, -0.18]) b.shape([[u, -0.17], [u + 0.05, 0], [u, 0.17], [u - 0.05, 0.15], [u, 0], [u - 0.05, -0.15]], cream, 1);
    b.round(0.32, 0.05, 0.045, 5, ink, 1);
  },
  bird: Motif = (b, k) => {
    b.shape([[0.42, 0.18], [0.24, 0.28], [0, 0.12], [-0.4, -0.02], [-0.6, -0.16], [-0.2, -0.18], [0.16, -0.08], [0.36, 0.08]], cream);
    b.shape([[0.1, 0.1], [-0.1, 0.52], [-0.42, 0.6], [-0.26, 0.3], [-0.24, 0.02]], k % 2 ? coral : teal, 1);
    b.shape([[0.41, 0.2], [0.56, 0.12], [0.39, 0.12]], ochre, 1);
    b.round(0.28, 0.17, 0.035, 5, ink, 1);
  },
  sun: Motif = (b) => {
    b.rays(10, [[-0.08, 0.3], [0.08, 0.3], [0, 0.56]], [ochre, coral]);
    b.round(0, 0, 0.27, 10, ochre);
    b.round(0, 0, 0.18, 8, cream, 1);
  },
  star: Motif = (b, k) => {
    if (k % 3 === 2) return b.shape([[0.1, 0.5], [-0.22, 0.38], [-0.4, 0], [-0.22, -0.38], [0.1, -0.5], [-0.1, -0.2], [-0.16, 0], [-0.1, 0.2]], cream);
    b.rays(8, [[-0.062, 0.15], [0.062, 0.15], [0, 0.56]], [ochre, cream]);
    b.round(0, 0, 0.18, 8, coral, 1);
    b.round(0, 0, 0.07, 6, cream, 2);
  };
const EACH: Motif[] = [flower, fish, bird, sun, star];

/** The vine from y0 to y1 in the frame, with things of size `s` on it, `gap` metres apart. */
function vine(m: Mason, y0: number, y1: number, s: number, gap: number, kind: Motif, seed: number) {
  const n = Math.round((y1 - y0) / (0.42 * s)),
    at = (i: number): Dot => [Math.sin(i * 0.72 + seed) * 0.16 * s, y0 + ((y1 - y0) * i) / n],
    w = 0.028 * s;
  const every = Math.max(4, Math.round(gap / (0.42 * s)));
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    m.quad([a[0] - w, a[1], 0.03], [a[0] + w, a[1], 0.03], [b[0] + w, b[1], 0.03], [b[0] - w, b[1], 0.03], paint(leaf));
    if (i % every === 2) {
      const k = (i - 2) / every;
      kind(new Brush(m, a[0], a[1], s, k % 2 ? 0.12 : -0.12), k);
    } else if (i % every !== 1 && i % every !== 3 && (i * 7 + seed * 3) % 11) {
      // A leaf, left and right by turns. Here and there one has come off.
      const side = i % 2 ? 1 : -1;
      new Brush(m, a[0], a[1], s, side * -0.9).shape([[0, 0.02], [0.1, 0.16], [0.07, 0.34], [0, 0.44], [-0.07, 0.34], [-0.1, 0.16]], (i * 5) % 3 ? leaf : teal);
    }
  }
}
/** The metres, up from the foot. Between two numbers there are three things, a metre and a half apart: whoever climbs has their nose at the wall and sees two metres of it. */
function metres(m: Mason, y0: number, y1: number, base: number, s: number, kind: Motif) {
  for (let y = Math.ceil(y0 + base); y < y1 + base; y++) {
    if (y % 5 === 3) continue;
    const five = y % 5 === 0,
      w = (five ? 0.34 : 0.18) * s;
    m.quad([-w, y - base - 0.035 * s, 0.03], [w, y - base - 0.035 * s, 0.03], [w, y - base + 0.035 * s, 0.03], [-w, y - base + 0.035 * s, 0.03], paint(five ? cream : ochre));
    if (five) numerals(m, 0, y - base + 0.08 * s, 0, 0, y, 0.62 * s, cream);
  }
  for (let k = Math.ceil((y0 + base) / 1.5); k * 1.5 < y1 + base; k++) {
    // Counted in tens of half metres, so that it never sits on a number.
    const y = k * 1.5;
    if (y % 5 > 0.9 && y % 5 < 4.6) kind(new Brush(m, 0, y - base, 0.68 * s, k % 2 ? 0.2 : -0.2), k);
  }
}

/** Over the hole one comes up through, deck `i`: there the rungs change sides, and for three metres one has the bare wall before one. */
export function landed(m: Mason, i: number, y: number, X: number, z: number, inner: number) {
  for (const s of [-1, 1])
    m.at(X + s * inner, y, z, (-s * Math.PI) / 2, () => {
      for (const [k, h] of [1.25, 2.85].entries()) EACH[(i + 4 + k) % EACH.length](new Brush(m, (k ? 0.25 : -0.2) * s, h, 1.15 - k * 0.2, k ? 0.15 : -0.15), k + i);
    });
}

/** One lift: from the floor of deck `i` at `y0` to under the next at `y1`. The lacing is at z `lace`; `inner` and `outer` are the faces' x to the west and to the east. */
export function painted(m: Mason, i: number, y0: number, y1: number, X: number, Z: number, inner: number, outer: number, lace: number) {
  const kind = EACH[i % EACH.length],
    mid = Math.sign(Z - lace),
    high = y1 - y0;
  for (const s of [-1, 1]) {
    // Inside, small, on both hands of whoever climbs. The frame's x runs along -z on the one wall and along z on the other.
    m.at(X + s * inner, y0, lace + mid * 1.05, (-s * Math.PI) / 2, () => vine(m, i ? 0.4 : 0.9, high - 1, 0.92, 1.9, kind, i + (s > 0 ? 2 : 0)));
    m.at(X + s * inner, y0, lace - mid * 0.95, (-s * Math.PI) / 2, () => metres(m, i ? 0.4 : 0.9, high - 1, y0, 1, kind));
  }
  // At the foot, on the west side, a place gone bright from knuckles. It is hollow there, see `knocked`.
  if (!i)
    m.at(X - outer, 0, Z, -Math.PI / 2, () => {
      const b = new Brush(m, 0, 1, 1);
      b.round(0, 0, 0.44, 12, 0x8c7450);
      b.round(0.02, 0.01, 0.37, 11, 0x84807a, 1);
      for (const [u, v, r] of [[-0.12, 0.1, 0.08], [0.1, 0.14, 0.07], [0.02, -0.08, 0.1], [0.2, -0.06, 0.05]]) b.round(u, v, r, 7, 0xaaa498, 2, 0.8);
    });
  // Outside, large, for whoever goes by the rings, and for everybody in the town who looks up.
  m.at(X + outer, y0, Z + 2.55, Math.PI / 2, () => vine(m, i ? 0.6 : 7.4, high - 3.6, 1.7, 3.9, kind, i + 4));
  m.at(X - outer, y0, Z - 1.5, -Math.PI / 2, () => vine(m, i ? 4.4 : 7.4, high - 3.6, 1.7, 3.9, kind, i + 5));
}
