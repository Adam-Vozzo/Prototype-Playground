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
import { skin, smooth } from './skin';
import { blend } from './steam';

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

/** A bell of riveted iron round the steam. Where the spiral stair
 * passes through a course, the plates swell out to its brick backing.
 * The last eleven metres are the neck under the chimney light. */
export function vessel(m: Mason) {
  const n = 64;
  const at = (i: number, y: number, inset = 0): P => {
    const a = i * tau / n, x = Math.sin(a), z = Math.cos(a);
    const bulge = (direction: number, lo: number, hi: number) =>
      smooth(0.43, 0.68, direction) * smooth(lo - 3, lo, y) * smooth(hi + 3, hi, y);
    const stair = Math.max(bulge(z, 0, 6), bulge(-x, 0, 12), bulge(-z, 6, 19),
      bulge(x, 12, 25), bulge(z, 19, 31), bulge(-x, 24, 34));
    const wall = 11.23 / Math.max(Math.abs(x), Math.abs(z));
    const radius = mix(10.42 + 0.47 * Math.cos(y * 0.42) - 5.35 * smooth(34, 45, y), wall, stair) - inset;
    return [radius * x, y, radius * z];
  };
  const hole = (i: number, y: number) => (y < 6 && (i < 3 || i >= n - 3)) || (y >= 29 && y < 34 && i >= 45 && i < 51);
  const ys = Array.from({ length: 56 }, (_, j) => j);
  const metal: Coat = { tex: 'planished', solid: 'metal', cell: 99, foot: 0 };
  skin(m, ys.map(y => Array.from({ length: n }, (_, i) => at(i, y))), metal, ([x, y, z], normal) => {
    const shaft = smooth(25, 53, y), fire = smooth(10, 0, y),
      sheen = Math.max(0, -normal[0] * 0.56 + normal[2] * 0.83) ** 5,
      a = Math.atan2(x, z),
      drip = Math.sin(13 * a + 0.07 * y) * Math.sin(6 * a) * 4.5,
      stain = smooth(14, 29, y + drip) + 0.4 * Math.cos(16 * a),
      green = blend(0x0c2031, 0x19ac84, 0.18 + 0.36 * sheen + 0.36 * stain);
    return [blend(blend(green, 0xd97336, fire * 0.84), 0xffdd9e, shaft ** 2), 0.78 + shaft * 0.22];
  }, { flip: true, closed: true, skip: hole, uv: (i, j) => [i / 3, j / 3] });
  const strap = deco({ tex: 'iron', tint: 0x615656, glow: 0.54 }),
    stud = deco({ tex: 'planished', tint: 0xfeb775, glow: 0.73 });
  for (const y of [3, 8, 14, 20, 25, 34, 38, 43, 50]) for (let i = 0; i < n; i++) {
    if (hole(i, y)) continue;
    m.bar(at(i, y, 0.065), at(i + 1, y, 0.065), 0.18, strap, 6);
    if (!(i % 2)) m.bar(at(i, y, 0.18), at(i, y, 0.32), 0.11, stud, 4);
  }
  for (let i = 0; i < n; i += 8) for (let y = 0; y < 43; y++) {
    if (!hole(i, y)) m.bar(at(i, y), at(i, y + 1), 0.073, strap, 4);
  }
}

/** A dial big enough to read through steam. Its foot comes off the green
 * main. A smaller one above the stair faces one as the boiler door opens. */
export const gauges = [['e', 0, 29.9, 3.95], ['n', 3.6, 6.1, 2.03]] as const;
export function pressure(m: Mason, r: ShapeKit) {
  const iron: Coat = { tex: 'iron', tint: 0x50342c, cell: 1.4, solid: 'metal', glow: 0.18 },
    brass = deco({ ...iron, tint: 0xffad54, glow: 0.72 }),
    pipe = { ...iron, tint: 0x12b584, glow: 0.77 };
  for (const [side, u, y, R] of gauges) along(m, r, side, () => m.at(0, 0, side === 'e' ? 1.94 : 1.52, 0, () => {
    const dot = (a: number, k: number, z: number): P => [u + Math.sin(a) * R * k, y + Math.cos(a) * R * k, z];
    m.bar([u, y, -1.95], [u, y, 0.56], R, pipe, 48);
    m.bar([u, y, 0.52], [u, y, 0.65], R * 0.91, iron, 48);
    m.bar([u, y, 0.63], [u, y, 0.67], R * 0.82, deco({ tex: 'plain', tint: 0xffefbb, glow: 0.96 }), 48);
    for (let i = 0; i < 48; i++) {
      const a = i * tau / 48;
      m.bar(dot(a, 0.89, 0.65), dot(a + tau / 48, 0.89, 0.65), R * 0.039, brass, 6);
      if (i % 4 === 0) m.bar(dot(a, 0.96, 0.54), dot(a, 0.96, 0.62), 0.032 * R, brass, 6);
    }
    // The brass fan is enamelled like the tail of a peacock. A single
    // pale eye catches the light at the crown of each feather.
    const enamel = deco({ tex: 'plain', double: true });
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16, reach = 0.42 + Math.cos(2 * a) * 0.1 + (i % 2 ? 0 : 0.21);
      const quill = (t: number, s: number) => dot(a + 0.191 * s * (1 - t ** 6) + 0.115 * t,
        0.975 + reach * t, 0.19 + 0.21 * (1 - Math.abs(s)) - 0.35 * t);
      const rows = [0, 0.36, 0.58, 0.82, 0.94, 1].map(t =>
        [-1, -0.8, -0.52, 0, 0.52, 0.8, 1].map(s => quill(t, s)));
      const eye = rows[2][3];
      skin(m, rows, enamel, p => {
        if (p === eye) return [0xffdc77, 1];
        const n = Math.hypot(p[0] - u, p[1] - y) / R;
        return [blend(0x026459, 0x26ffc2, (n - 1) * 1.46 + 0.5 * p[2]), 0.98];
      });
      for (const s of [-1, 1]) for (let j = 1; j < rows.length; j++) {
        const k = s < 0 ? 0 : 6;
        m.bar(rows[j - 1][k], rows[j][k], R * 0.009, brass, 4);
      }
    }
    // Leave the sweep of the hand clear against ivory.
    for (let i = 0; i < 96; i++) {
      const a = i * tau / 96, b = a + tau / 96,
        tip = (t: number) => dot(t, 0.44 + 0.074 * Math.cos(t * 12), 0.678);
      m.quad(dot(a, 0.11, 0.678), dot(b, 0.11, 0.678), tip(b), tip(a), deco({ tint: i % 8 < 4 ? 0x17c28a : 0x099278, glow: 1 }));
    }
    for (let j = -12; j <= 12; j++) {
      const a = j * 0.18;
      m.bar(dot(a, 0.77, 0.685), dot(a, j % 3 ? 0.7 : 0.56, 0.685), R * (j % 3 ? 0.012 : 0.024), deco({ tint: j < 8 ? 0x402627 : 0xc64422, glow: 0.7 }), 5);
    }
    m.bar([u, y, 0.66], [u, y, 0.88], R * 0.13, brass, 12);
    const exit = side === 'e' ? 6.5 : 9.2;
    m.bar([u, y, 0.31], [exit, y, 0.31], 0.28, pipe, 12);
    for (let i = u + R + 0.3; i < exit; i += 1.8) m.bar([i, y, 0.31], [i + 0.15, y, 0.31], 0.35, brass, 12);
    if (side === 'e') m.bar([exit, y, 0.31], [7.3, 25.8, 2.16], 0.28, pipe, 12);
    m.lamp(u, y, 1.2, 0x1effb6, R * 2.3, 6);
  }));
  r.halo(8.98, 30, 0, 0x26ffd4, 11, 0.19, 0.23);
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
