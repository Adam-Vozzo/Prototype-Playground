/**
 * What holds the stair in the Steam Lift up. It is a chimney, and in a chimney everything one stands on grows out of the wall:
 *
 *   haunch    a flight, on courses of brick that step out of the wall one over the other, with a string along both its edges
 *   landing   a grating in an iron frame. Its back lies on a course of stone in the wall, and it stands on brick consoles, each the quarter of an arch
 *   chimney   the wall itself: big stones at the foot, joints for as long as one can make them out, iron hoops, and what has run down from those
 *
 * All of it is given in the wall's own measure: u along it, seen from inside, y up, and how far it stands `out`.
 */
import { along, deco, mix, shade, tau, turned, type Coat, type Mason, type P, type Side } from './cellar';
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
// The fifth hoop crosses the door. Keep whole courses behind the last flight and
// its consoles, up to the first unbroken hoop over the lintel.
export function chimney(m: Mason, r: ShapeKit, breath: Tone, o: { hoop: (i: number) => number }) {
  const big: Coat = { tex: 'leached', solid: false, foot: 0, cell: 99 },
    tone = (y: number) => breath(0, y, 0),
    stones = o.hoop(5),
    joints = o.hoop(7);
  for (const [n, side] of (['n', 's', 'e', 'w'] as const).entries()) {
    // The higher, the more light there is in it, until there is nothing else.
    for (const [y0, y1, glow] of [[0.02, o.hoop(0), 0.34], [o.hoop(0), o.hoop(1), 0.48], [o.hoop(1), o.hoop(2), 0.66], [o.hoop(2), stones, 0.78]] as const) steam(m, r, side, breath, { y0, y1, w: 3.4, h: 2.2, glow, on: big });
    steam(m, r, side, breath, { y0: stones, y1: 55.3, w: 7.8, h: 7.6, glow: 0.9 });
    const holes = Object.values(r.doors).filter((q) => q.face === side);
    along(m, r, side, (half) => {
      const line = (u0: number, u1: number, y0: number, y1: number, tint: number, depth = 0.03) => {
        if (holes.some((q) => y1 > q.at[1] - 0.1 && y0 < q.at[1] + q.high + 0.7)) return;
        m.quad([u0, y0, depth], [u1, y0, depth], [u1, y1, depth], [u0, y1, depth], flat(tint, 0.9));
      };
      // Joints: every one a little fainter than the one under it, and then there is only white.
      const high = 1.78;
      for (let y = stones, j = 0; y < joints; y += high, j++) {
        const k = 0.46 * (1 - (y - stones) / (joints - stones)) ** 1.2 + 0.04,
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
            end = tone(lo),
            lit = y > 18 ? 0.78 : y > 12 ? 0.66 : 0.42;
          m.quad([u - w * 0.18, lo, z], [u + w * 0.18, lo, z], [u + w / 2, y, z], [u - w / 2, y, z], big, undefined, { tint: [end, end, top, top], glow: [lit, lit, lit, lit] });
        }
      }
      // The hoops one can still touch are iron, with a clasp; those over them are only a line round the white.
      for (let i = 0; i < 8; i++) {
        const y = o.hoop(i),
          t = blend(0x6a7672, tone(y), 0.12 + 0.09 * i);
        if (i > 3) line(-half, half, y, y + 0.6, blend(tone(y), 0x5c706e, 0.62 * (1 - i / 8)), 0.06);
        else {
          const c: Coat = { tex: 'iron', tint: t, solid: false, cell: 99, foot: 0, glow: 0.2 + 0.1 * i };
          course(m, [-half, y], [half, y], 0, 0.6, 0, 0.13, c, 'klr');
          course(m, [mix(-7, 7, hash(i + n * 9)), y], [mix(-7, 7, hash(i + n * 9)) + 0.5, y], -0.1, 0.7, 0, 0.26, c, 'kt');
        }
      }
    });
  }
}

/** A dial big enough to read through steam. Its foot comes off the green
 * main. A smaller one above the stair faces one as the boiler door opens. */
export const gauges = [['e', 0, 29.9, 3.95], ['n', 3.6, 6.1, 2.03]] as const;
export function pressure(m: Mason, r: ShapeKit) {
  const iron: Coat = { tex: 'iron', tint: 0x50342c, cell: 1.4, solid: 'metal', glow: 0.18 },
    brass = deco({ ...iron, tint: 0xffad54, glow: 0.72 }),
    pipe = { ...iron, tint: 0x268879, glow: 0.42 };
  for (const [side, u, y, R] of gauges) along(m, r, side, () => {
    const dot = (a: number, k: number, z: number): P => [u + Math.sin(a) * R * k, y + Math.cos(a) * R * k, z];
    m.bar([u, y, -0.03], [u, y, 0.56], R, pipe, 48);
    m.bar([u, y, 0.52], [u, y, 0.65], R * 0.91, iron, 48);
    m.bar([u, y, 0.63], [u, y, 0.67], R * 0.82, deco({ tex: 'plain', tint: 0xffdea4, glow: 0.94 }), 48);
    for (let i = 0; i < 48; i++) {
      const a = i * tau / 48;
      m.bar(dot(a, 0.89, 0.65), dot(a + tau / 48, 0.89, 0.65), R * 0.039, brass, 6);
      if (i % 4 === 0) m.bar(dot(a, 0.96, 0.54), dot(a, 0.96, 0.62), 0.032 * R, brass, 6);
    }
    for (let j = -12; j <= 12; j++) {
      const a = j * 0.18;
      m.bar(dot(a, 0.77, 0.685), dot(a, j % 3 ? 0.7 : 0.56, 0.685), R * (j % 3 ? 0.012 : 0.024), deco({ tint: j < 8 ? 0x402627 : 0xc64422, glow: 0.7 }), 5);
    }
    m.bar([u, y, 0.66], [u, y, 0.88], R * 0.13, brass, 12);
    const exit = side === 'e' ? 7.3 : 11.4;
    m.bar([u, y, 0.31], [exit, y, 0.31], 0.28, pipe, 12);
    for (let i = u + R + 0.3; i < exit; i += 1.8) m.bar([i, y, 0.31], [i + 0.15, y, 0.31], 0.35, brass, 12);
    if (side === 'e') m.bar([exit, y, 0.31], [7.3, 25.8, 4.1], 0.28, pipe, 12);
    m.lamp(u, y, 1.2, 0xffbc6c, R * 2.3, 3);
  });
  // The fire below the mesh draws the rising current in three rings.
  for (const R of [1.28, 2.36, 3.48]) {
    turned(m, 0, 0.014, 0, [[0, R + 0.1], [0.054, R + 0.05], [0.054, R - 0.05], [0, R - 0.1]], 48, brass, { caps: false });
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      turned(m, Math.sin(a) * R, 0.064, Math.cos(a) * R, [[0, 0.076], [0.036, 0.062]], 6, deco(iron));
    }
  }
  // From the foot of the first stair the feed is at eye height.
  // Lime has picked out the joints. Three drains turn down into the wall.
  along(m, r, 's', () => {
    const copper: Coat = { tex: 'stainedcopper', solid: 'metal', tint: 0xca7746, glow: 0.54 };
    m.bar([2.6, 3.24, 0.28], [11.4, 3.24, 0.28], 0.19, copper, 12);
    for (const [u, h] of [[2.6, 4.95], [6.4, 2], [10.7, 2]]) {
      m.bar([u, 3.24, 0.28], [u, h, 0.28], 0.15, copper, 12);
      m.bar([u - 0.15, 3.24, 0.28], [u + 0.15, 3.24, 0.28], 0.26, brass, 12);
      m.bar([u, h, 0], [u, h, 0.42], 0.22, copper, 12);
    }
    m.lamp(6.4, 2.65, 0.75, 0xffa04a, 4.5, 2.6);
  });
}
