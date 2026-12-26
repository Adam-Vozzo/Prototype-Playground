/**
 * What holds the stair in the Steam Lift up. It is a chimney, and in a chimney everything one stands on grows out of the wall:
 *
 *   haunch    a flight, on courses of brick that step out of the wall one over the other, with a string along both its edges
 *   landing   a grating in an iron frame. Its back lies on a course of stone in the wall, and it stands on brick consoles, each the quarter of an arch
 *   chimney   the wall itself: big stones at the foot, joints for as long as one can make them out, iron hoops, and what has run down from those
 *
 * All of it is given in the wall's own measure: u along it, seen from inside, y up, and how far it stands `out`.
 */
import { along, deco, mix, shade, type Coat, type Mason, type P, type Side } from './cellar';
import { stone } from './bones';
import type { ShapeKit } from '../../types';
import { smooth } from './skin';
import { blend, flat, steam, type Tone } from './steam';

/** Seen from below against white it would be black: the higher, the more of the steam's own light is in it. */
const up = (tint: number, y: number, k = 0): Coat => ({ ...stone, tint: blend(tint, 0xf2f5f0, 0.1 + 0.42 * smooth(4, 34, y) + k), glow: 0.16 + 0.34 * smooth(2, 30, y), foot: 0, cell: 3 });
const bare = (c: Coat): Coat => ({ ...c, solid: false, cell: 99 });

/** One course: a bar along the wall from `out0` to `out1`, its ends at `lo..hi` over the line from (u0,y0) to (u1,y1). `skip`: 't', 'b', 'f'ront, 'k' back, 'l', 'r'. */
function course(m: Mason, [u0, y0]: Q, [u1, y1]: Q, lo: number, hi: number, out0: number, out1: number, coat: Coat, skip = '') {
  const p = (e: 0 | 1, h: 0 | 1, o: 0 | 1): P => [e ? u1 : u0, (e ? y1 : y0) + (h ? hi : lo), o ? out1 : out0];
  if (!skip.includes('f')) m.quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), coat);
  if (!skip.includes('k')) m.quad(p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), coat);
  if (!skip.includes('t')) m.quad(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0), coat);
  if (!skip.includes('b')) m.quad(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1), { ...coat, tint: shade(coat.tint!, 0.86) });
  if (!skip.includes('r')) m.quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), coat);
  if (!skip.includes('l')) m.quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), coat);
}
type Q = readonly [u: number, y: number];

/** Under a flight that climbs along a wall from `a` to `b`; its treads reach `w` out. `foot`: it is brick down to the floor already, and only wants its strings. */
export function haunch(m: Mason, r: ShapeKit, side: Side, a: Q, b: Q, w: number, foot = false) {
  along(m, r, side, () => {
    const mid = (a[1] + b[1]) / 2,
      at = (d: number, e: number): [Q, Q] => {
        const k = (b[1] - a[1]) / (b[0] - a[0]);
        return [[a[0] + d, a[1] + d * k], [b[0] - e, b[1] - e * k]];
      };
    if (!foot)
      // Each course a little shorter than the one it carries, and deeper in: at the end where the jet has been one can count them.
      for (const [i, [out, hi, lo]] of ([[w - 0.5, -0.44, -0.95], [w - 1.15, -0.95, -1.5], [w - 1.85, -1.5, -2.15]] as const).entries()) course(m, ...at(0.12 + i * 0.2, 0.22 + i * 0.42), lo, hi, 0, out, { ...up(0xb2b8b2, mid - 2, -0.03 * i), cell: 5 }, 'kt');
    // A string along the edge, and one against the wall: no teeth and no slits.
    const s = bare({ ...up(0xc6cbc4, mid), tex: 'slab', cell: 5 });
    course(m, ...at(-0.03, -0.03), foot ? -0.12 : -0.56, 0.42, w - 0.1, w + 0.1, s);
    course(m, a, b, -0.5, 0.4, 0, 0.14, s, 'kblr');
  });
}
/** A grating from u0 to u1 at height y, `w` out from the wall, on a console at every one of `on`. */
export function landing(m: Mason, r: ShapeKit, side: Side, u0: number, u1: number, y: number, w: number, on: readonly number[]) {
  along(m, r, side, () => {
    const iron = deco({ tex: 'iron', tint: blend(0x6c7c78, 0xd6dcd8, 0.5 * smooth(6, 34, y)), cell: 3, glow: 0.24 }),
      mid = (u0 + u1) / 2,
      t = 0.24;
    m.quad([u0, y, w], [u1, y, w], [u1, y, 0], [u0, y, 0], { tex: 'grate', tint: 0x7c908a, solid: false, cell: 3, glow: 0.3 });
    m.clip(mid, y - t, w / 2, u1 - u0, t, w, 'metal');
    course(m, [u0, y], [u1, y], -0.3, 0.03, w - 0.12, w + 0.06, iron, 'lr');
    for (const u of [u0 + 0.07, u1 - 0.07]) course(m, [u - 0.07, y], [u + 0.07, y], -0.24, 0.03, 0, w + 0.06, iron, 'k');
    // Its back in the wall, on stone.
    course(m, [u0 - 0.25, y], [u1 + 0.25, y], -0.42, -0.015, 0, 0.36, bare({ ...up(0xc6cbc4, y), tex: 'slab' }), 'k');
    for (const u of on) console_(m, u, y - 0.24, w - 0.14);
  });
}
/** Brick, as thick as a step is wide: from the edge of what it carries, in a quarter of an arch, to a stone two and a half metres down the wall. */
function console_(m: Mason, u: number, y: number, D: number) {
  const n = 3,
    H = 2.5,
    k = 0.26,
    c = { ...up(0xb2b8b2, y - 1), cell: 99 },
    pts = Array.from({ length: n + 1 }, (_, i): Q => {
      const a = (i / n) * Math.PI * 0.5;
      return [D - (D - 0.24) * Math.sin(a), y - H + (H - 0.3) * Math.cos(a)];
    });
  for (let i = 0; i < n; i++) {
    const [[o0, y0], [o1, y1]] = [pts[i], pts[i + 1]];
    m.quad([u + k, y0, o0], [u + k, y1, o1], [u + k, y, o1], [u + k, y, o0], c);
    m.quad([u - k, y1, o1], [u - k, y0, o0], [u - k, y, o0], [u - k, y, o1], c);
    m.quad([u - k, y1, o1], [u + k, y1, o1], [u + k, y0, o0], [u - k, y0, o0], { ...c, tint: shade(c.tint!, 0.86) });
  }
  m.quad([u - k, y - 0.3, D], [u + k, y - 0.3, D], [u + k, y, D], [u - k, y, D], c);
  course(m, [u - 0.4, y - H], [u + 0.4, y - H], -0.36, 0.02, 0, 0.36, bare({ ...up(0xc6cbc4, y - 2), tex: 'slab' }), 'k');
}

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
/** The courses of 'slab', bottom to top of its four metres, and where in each of them one stone ends and the next begins. */
const COURSES: readonly (readonly [lo: number, hi: number, joints: readonly number[]])[] = [[0, 0.25, [0.117, 0.46, 0.773]], [0.25, 0.5, [0.015, 0.352, 0.57, 0.773]], [0.5, 0.77, [0.14, 0.41, 0.766]], [0.77, 1, [0.04, 0.273, 0.488, 0.76]]];
/** What one still sees of the stones round a door that is higher up than one sees stones: whole ones, course by course, fewer the further from it, and the last of them hardly there. */
function shown(m: Mason, [u0, y0]: Q, [wide, high]: Q, tone: (y: number) => number, clear: (u0: number, u1: number, y0: number, y1: number) => boolean) {
  for (let i = Math.floor((y0 - high) / 4) * 4; i < (y0 + high) / 4 + 4 * 8; i++) {
    const tile = Math.floor(i / 4),
      [lo, hi, joints] = COURSES[i - tile * 4],
      [a, b] = [(tile + lo) * 4, (tile + hi) * 4],
      v = Math.abs((a + b) / 2 - y0) / high;
    if (v >= 1) continue;
    const reach = wide * Math.sqrt(1 - v * v),
      ends = Array.from({ length: 9 }, (_, t) => joints.map((j) => (t - 4 + j) * 4)).flat();
    for (let e = 1; e < ends.length; e++) {
      const [p, q] = [ends[e - 1], ends[e]],
        far = Math.abs((p + q) / 2 - u0) / reach,
        faint = Math.max(far, v);
      // One is missing here and there, and one or two are still there where the others aren't.
      if (far > 0.72 + 0.5 * hash(i * 13 + e * 7) || !clear(p, q, a, b)) continue;
      // The outermost are only a shade in the white, each its own, with a joint's width of wall round it.
      const gone = far + 0.35 * hash(i * 5 + e * 3) > 1 || v > 0.86;
      if (gone) m.quad([p + 0.04, a + 0.04, 0.032], [q - 0.04, a + 0.04, 0.032], [q - 0.04, b - 0.04, 0.032], [p + 0.04, b - 0.04, 0.032], flat(blend(tone(a), 0xaab2ac, 0.42 - 0.24 * Math.min(1, faint) + 0.1 * hash(e + i * 3)), 0.9));
      else m.quad([p, a, 0.032], [q, a, 0.032], [q, b, 0.032], [p, b, 0.032], { tex: 'slab', solid: false, foot: 0, cell: 99, tint: tone(a), glow: 1.75 + 0.3 * faint }, [[p / 4, lo], [q / 4, lo], [q / 4, hi], [p / 4, hi]]);
    }
  }
}
/** The wall. `hoop`: how high each of them is; `stones`: up to where one could count them; `door`: a wall in which there is a door higher up than that, so that round it one sees stones once more. */
export function chimney(m: Mason, r: ShapeKit, breath: Tone, o: { stones: number; joints: number; hoop: (i: number) => number; door: Side }) {
  const big: Coat = { tex: 'slab', solid: false, foot: 0, cell: 99 },
    tone = (y: number) => breath(0, y, 0);
  for (const [n, side] of (['n', 's', 'e', 'w'] as const).entries()) {
    // The higher, the more light there is in it, until there is nothing else.
    for (const [y0, y1, glow] of [[0.02, o.hoop(0), 0.62], [o.hoop(0), o.hoop(1), 0.92], [o.hoop(1), o.stones, 1.7]] as const) steam(m, r, side, breath, { y0, y1, w: 5.7, h: 3.2, glow, on: big });
    steam(m, r, side, breath, { y0: o.stones, y1: 55.3, w: 7.8, h: 7.6, glow: 0.9 });
    const holes = Object.values(r.doors).filter((q) => q.face === side);
    along(m, r, side, (half) => {
      const line = (u0: number, u1: number, y0: number, y1: number, tint: number) => {
        if (holes.some((q) => y1 > q.at[1] - 0.1 && y0 < q.at[1] + q.high + 0.7)) return;
        m.quad([u0, y0, 0.03], [u1, y0, 0.03], [u1, y1, 0.03], [u0, y1, 0.03], flat(tint, 0.9));
      };
      for (const q of holes) {
        if (side !== o.door) continue;
        const u = side === 's' ? -q.at[0] : side === 'w' ? -q.at[2] : side === 'n' ? q.at[0] : q.at[2];
        shown(m, [u, q.at[1] + 1.4], [8.4, 5.6], tone, (a, b, lo, hi) => a >= -half && b <= half && !(b > u - q.wide / 2 && a < u + q.wide / 2 && hi > q.at[1] && lo < q.at[1] + q.high));
      }
      // Joints: every one a little fainter than the one under it, and then there is only white.
      const high = 1.78;
      for (let y = o.stones, j = 0; y < o.joints; y += high, j++) {
        const k = 0.46 * (1 - (y - o.stones) / (o.joints - o.stones)) ** 1.2 + 0.04,
          ink = blend(tone(y), 0x76878a, k);
        line(-half, half, y - 0.035, y + 0.035, ink);
        if (k > 0.16) for (let i = 0; i < 2; i++) {
          const u = -half + 2.4 + i * 10.4 + (j % 2) * 5.2 + hash(j * 7 + i + n * 31) * 3;
          if (u < half - 0.4) line(u - 0.035, u + 0.035, y, y + high, blend(tone(y), 0x76878a, k * 0.8));
        }
      }
      // What has run down from the hoops: rust in thin tongues, and wet in broad ones.
      for (let i = 0; i < 4; i++) {
        const y = o.hoop(i),
          fade = 1 - i / 5.5;
        for (let j = 0; j < 5; j++) {
          const rust = j < 3,
            a = hash(i * 17 + j * 5 + n * 3),
            b = hash(i * 29 + j * 11 + n * 13),
            u = -half + 0.9 + ((j * 0.37 + a * 0.6 + n * 0.21) % 1) * (2 * half - 1.8),
            w = rust ? 0.16 + b * 0.3 : 0.5 + b * 0.7,
            l = (rust ? 1.1 + a * 2.2 : 2.2 + b * 2) * (i ? 1 : 0.9),
            lo = y - l,
            // Two that cross mustn't lie in one plane.
            z = 0.034 + j * 0.003;
          if (holes.some((q) => Math.abs(u - (side === 's' ? -q.at[0] : side === 'w' ? -q.at[2] : q.at[0])) < q.wide / 2 + 0.6 && lo < q.at[1] + q.high + 0.7 && y > q.at[1])) continue;
          const top = blend(tone(y), rust ? 0xa8562a : 0x5f7674, (rust ? 0.78 : 0.5) * fade),
            end = tone(lo);
          m.quad([u - w * 0.18, lo, z], [u + w * 0.18, lo, z], [u + w / 2, y, z], [u - w / 2, y, z], { ...(y < o.stones + 0.1 ? big : flat(0)) }, undefined, { tint: [end, end, top, top], glow: Array(4).fill(y < o.stones + 0.1 ? (y > 12 ? 1.7 : 0.8) : 0.9) as [number, number, number, number] });
        }
      }
      // The hoops one can still touch are iron, with a clasp; those over them are only a line round the white.
      for (let i = 0; i < 8; i++) {
        const y = o.hoop(i),
          t = blend(0x6a7672, tone(y), 0.12 + 0.09 * i);
        if (i > 3) line(-half, half, y, y + 0.6, blend(tone(y), 0x5c706e, 0.62 * (1 - i / 8)));
        else {
          const c: Coat = { tex: 'iron', tint: t, solid: false, cell: 99, foot: 0, glow: 0.2 + 0.1 * i };
          course(m, [-half, y], [half, y], 0, 0.6, 0, 0.13, c, 'klr');
          course(m, [mix(-7, 7, hash(i + n * 9)), y], [mix(-7, 7, hash(i + n * 9)) + 0.5, y], -0.1, 0.7, 0, 0.26, c, 'kt');
        }
      }
    });
  }
}
