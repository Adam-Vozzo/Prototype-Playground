/**
 * The Hanging Garden: the inside of a very large teapot, and somebody's teacups hung up in it one over another, planted. The pot is blue, painted in white by hand; the day
 * comes in where the lid is off, and through the spout; the lawn is what was spilt. The lawn is quiet, and the only red in it is poppies: about the foot of the first cup, and some in the last.
 */
import { label, spreader } from './edging';
import { flat } from './air';
import { drum, ramp, steps, type Look } from './cloth';
import { blend } from './dress';
import { c, k, marks, type Coat, type Mason, type P, type ShapeKit } from './bits';

const RX = 13.3,
  RZ = 15.3,
  LIP = 29.6,
  /** Round as it was thrown: in a little at the foot, out, and in to the neck. */
  belly = (y: number) => (y < 12 ? 1 - 0.07 * ((12 - y) / 12) ** 2 : 1 - 0.36 * ((y - 12) / (LIP - 12)) ** 2),
  glaze = ramp([[0, 0x3c74cc], [6, 0x4c8cdc], [14, 0x6cacE8], [21, 0xa0d0f0], [27, 0xdceef4], [30, 0xfff8e4]], blend),
  WHITE = 0xf8fcff,
  POPPY = 0xff3c2c,
  /** Where the spout goes out: to the south-west. */
  SPOUT: [a: number, y: number] = [Math.PI * 1.17, 15.5];

/** The garden's cups, from the lowest: x, y of the foot, z, width. */
export function cup(i: number): [number, number, number, number] {
  const a = i * 0.92 + 0.5,
    q = 6.6 - (i % 2) * 0.8;
  // The smaller ones hang higher by what they are lower: from rim to rim it is the same everywhere, and no more than hands reach.
  return [Math.sin(a) * q, 0.9 + i * 2.08 + (i % 3) * 0.144, Math.cos(a) * q, 4.2 - (i % 3) * 0.2];
}
/** How far above a cup's foot its three cords are knotted together. */
export const knotted = (i: number) => {
  const [, y, , w] = cup(i);
  return Math.min(w * 0.72 + 4, 28.4 - y);
};
/** Seven further up, a cup hangs over this one again: then it is hung from that cup's foot, and not through it. */
export const under = (i: number) => (i + 7 < 11 ? i + 7 : -1);
/** Angles the two doors take up, for what is painted low. */
const ways: [number, number][] = [[4.72, 5.1], [0.2, 0.62]];

function painted(m: Mason, on: (a: number, y: number, off?: number) => P) {
  // The wall is flat between its corners, and there it stands a hand further in than the round it was drawn on.
  const at = (a: number, y: number, off = 0) => on(a, y, off + 0.08),
    paint = (glow = 0.5): Coat => flat(WHITE, glow),
    /** One stroke of a full brush: from a place to a place, thick in the middle. In metres about (a, y). */
    leaf = (a: number, y: number, x0: number, y0: number, x1: number, y1: number, w: number, tint = WHITE) => {
      const p = (x: number, h: number) => at(a - x / ((RX + RZ) / 2), y + h, 0.07),
        l = Math.hypot(x1 - x0, y1 - y0),
        [nx, ny] = [(-(y1 - y0) / l) * w, ((x1 - x0) / l) * w],
        mid = (t: number, s: number) => p(c.mix(x0, x1, t) + nx * s, c.mix(y0, y1, t) + ny * s),
        coat = { ...paint(), tint };
      // Paint stops on the china, including at the splayed mouth of a door.
      const a0 = a - x0 / ((RX + RZ) / 2), a1 = a - x1 / ((RX + RZ) / 2);
      if (y + Math.min(y0, y1) < 4.6 && ways.some(([lo, hi]) => Math.max(a0, a1) > lo - 0.08 && Math.min(a0, a1) < hi + 0.08)) return;
      m.quad(mid(0, 0), mid(0.35, -0.5), mid(0.35, 0.5), mid(0, 0), coat);
      m.quad(mid(0.35, -0.5), mid(0.72, -0.46), mid(0.72, 0.46), mid(0.35, 0.5), coat);
      m.quad(mid(0.72, -0.46), mid(1, 0), mid(1, 0), mid(0.72, 0.46), coat);
    },
    /** An aster as big as a cart. */
    aster = (a: number, y: number, R: number) => {
      for (let i = 0; i < 13; i++) {
        const t = (i / 13) * Math.PI * 2,
          [x, h] = [Math.cos(t) * R, Math.sin(t) * R];
        leaf(a, y, x * 0.3, h * 0.3, x, h, R * 0.3);
        if (i % 2) leaf(a, y, x * 0.05, h * 0.05, x * 0.27, h * 0.27, R * 0.12, 0xffe49c);
      }
    },
    /** A stem that climbs, with leaves both sides. */
    spray = (a: number, y: number, way: number, high: number) => {
      let [x, h] = [0, 0];
      for (let i = 0; i < 8; i++) {
        const X = way * (Math.sin((i + 1) * 0.55) * 2.2),
          H = ((i + 1) * high) / 8;
        leaf(a, y, x, h, X, H, 0.34);
        for (const s of [-1, 1]) leaf(a, y, X, H - high * 0.03, X + s * (1.7 - i * 0.12), H + 0.5, 0.62);
        [x, h] = [X, H];
      }
    };
  for (const [a, y, R] of [[1.9, 8.6, 3], [2.75, 5.6, 2.1], [0.55, 9.4, 2.7], [-0.66, 6.4, 2.2], [4, 6.4, 2.6], [5, 9.6, 2.2]]) aster(a, y, R);
  for (const [a, y, way, high] of [[1.62, 1, 1, 7], [2.35, 1.4, -1, 10], [0.92, 1.2, -1, 8.4], [0.06, 1, 1, 5], [-0.3, 1, -1, 9], [4.36, 1, 1, 9], [3.46, 1, -1, 9.6], [5.5, 1.2, 1, 9]]) spray(a, y, way, high);
  // And one that whoever had the brush was proud of: it flies round half the pot, and its tail goes round the rest.
  {
    const [A, Y] = [1.42, 15.6],
      p = (x: number, y: number, off: number) => at(A - x / ((RX + RZ) / 2), Y + y, off),
      /** All along a line, as wide as `w` says. */
      stroke = (pts: [number, number][], w: (t: number) => number, tint: number, off = 0.07, n = 12) => {
        const line = c.spline(pts.map(([x, y]): P => [x, y, 0]), n),
          rim = line.map((v, i): [number, number, number, number] => {
            const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]],
              l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
              h = w(i / (line.length - 1)) / 2;
            return [v[0], v[1], (-(b[1] - a[1]) / l) * h, ((b[0] - a[0]) / l) * h];
          });
        for (let i = 1; i < rim.length; i++) {
          const [[x, y, nx, ny], [X, Z, NX, NZ]] = [rim[i - 1], rim[i]];
          m.quad(p(x - nx, y - ny, off), p(X - NX, Z - NZ, off), p(X + NX, Z + NZ, off), p(x + nx, y + ny, off), flat(tint, 0.62));
        }
      },
      plume = (w: number) => (t: number) => w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.7,
      PALE = 0xa4ccf8,
      DEEP = 0x2c5cb8,
      GOLD = 0xffd070;
    // The tail first, as all the rest lies over it.
    for (const [i, [up, long, wave]] of ([[2.6, 24, 1.5], [1.3, 30, 1.9], [0, 35, 1.7], [-1.5, 28, 1.6], [-2.9, 22, 1.2]] as const).entries()) {
      const y = (t: number) => -0.4 + up * Math.min(1, t * 2.4) + Math.sin(t * 6.6 + i * 0.5) * wave * t,
        pt = (t: number): [number, number] => [2 + long * t, y(t)];
      stroke(steps(0, 1, 9).map(pt), (t) => 0.62 - t * 0.34, WHITE, 0.07 + i * 0.048, 26);
      const [ex, ey] = pt(1);
      stroke([[ex - 0.7, ey], [ex + 0.6, ey], [ex + 2.1, ey]], plume(1.9), WHITE, 0.086 + i * 0.048, 8);
      stroke([[ex - 0.1, ey], [ex + 0.6, ey], [ex + 1.5, ey]], plume(1.1), DEEP, 0.102 + i * 0.048, 6);
      stroke([[ex + 0.2, ey], [ex + 0.6, ey], [ex + 1.1, ey]], plume(0.5), GOLD, 0.118 + i * 0.048, 5);
      // Barbs, thrown back.
      for (let j = 2; j < 9; j++) {
        const [x, h] = pt(j / 9.4);
        for (const s of [-1, 1]) stroke([[x, h], [x + 0.6, h + s * 0.44], [x + 1.4, h + s * 0.62]], plume(0.3), s > 0 ? WHITE : PALE, 0.074 + i * 0.048 + j * 0.0005 + (s > 0 ? 0.002 : 0), 4);
      }
    }
    // The far wing up and the near one down and back: long feathers, and short ones over their roots.
    for (const [sx, sy, from, to, n, long] of [[0.2, 0.7, 128, 42, 9, 4.7], [0.8, -0.3, -122, -30, 9, 4.6]] as const)
      for (const [k, tint, off, w] of [[1, WHITE, 0.31, 0.86], [0.56, PALE, 0.34, 0.62]] as const)
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1),
            a = (c.mix(from, to, t) * Math.PI) / 180,
            l = long * k * (0.72 + 0.4 * Math.sin(Math.PI * (0.25 + t * 0.6))),
            bend = sy > 0 ? 0.24 : -0.24;
          stroke([[sx + t * 1.6, sy], [sx + t * 1.6 + Math.cos(a) * l * 0.55, sy + Math.sin(a) * l * 0.55], [sx + t * 1.6 + Math.cos(a - bend) * l, sy + Math.sin(a - bend) * l]], plume(w), tint, off + i * 0.001, 6);
        }
    // Body, neck and head in one go of the brush.
    stroke([[3.4, -0.5], [1.4, -0.1], [-0.8, 0.4], [-2.6, 1.3], [-3.7, 2.7], [-4.9, 3.2], [-5.6, 3]], (t) => 0.5 + 1.75 * Math.sin(Math.PI * Math.min(1, t * 1.55)) ** 1.2 * (t < 0.65 ? 1 : 0) + (t > 0.7 ? 0.3 * Math.sin((t - 0.7) * 10.4) : 0), WHITE, 0.37, 22);
    stroke([[-5.4, 3.08], [-6.1, 3], [-6.9, 2.6]], (t) => 0.44 - t * 0.4, GOLD, 0.39, 5);
    stroke([[-5.2, 3.24], [-5, 3.24], [-4.8, 3.24]], plume(0.26), DEEP, 0.4, 5);
    for (const [x, y] of [[-3, 5], [-2.2, 4.4], [-1.9, 3.6]]) stroke([[-4.8, 3.5], [(x - 4.8) / 2, y - 0.1], [x, y]], plume(0.34), GOLD, 0.35, 6);
    for (let i = 0; i < 7; i++) stroke([[-2 + i * 0.7, 1.2 - i * 0.24], [-1.7 + i * 0.7, 0.8 - i * 0.24], [-1.3 + i * 0.7, 0.7 - i * 0.24]], plume(0.2), DEEP, 0.4, 4);
  }
  // A border at the shoulder and one at the foot, scallop by scallop.
  for (const [y, n, h] of [[21, 44, 0.9], [0.4, 76, 0.42]] as const)
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2],
        d = b - a,
        coat = paint(y > 1 ? 0.8 : 0.4);
      if (y < 1 && ways.some(([lo, hi]) => b > lo - 0.05 && a < hi + 0.05)) continue;
      for (const [t0, h0, t1, h1] of [[0, 0, 0.25, 0.75], [0.25, 0.75, 0.5, 1], [0.5, 1, 0.75, 0.75], [0.75, 0.75, 1, 0]]) m.quad(at(a + d * t1, y, 0.07), at(a + d * t0, y, 0.07), at(a + d * t0, y + h0 * h, 0.07), at(a + d * t1, y + h1 * h, 0.07), coat);
      m.quad(at(b, y - 0.3, 0.07), at(a, y - 0.3, 0.07), at(a, y - 0.16, 0.07), at(b, y - 0.16, 0.07), coat);
    }
}

function poppy(m: Mason, x: number, y: number, z: number, h: number, turn: number) {
  const [X, Z] = [x + Math.sin(turn) * 0.12, z + Math.cos(turn) * 0.12];
  m.bar([x, y, z], [X, y + h, Z], 0.025, flat(0x5c9c48, 0.3), 3);
  // Five petals, every other one behind: dark where they come out, folded down the middle, and lighter at a rim that isn't even. And the black heart they keep.
  for (let i = 0; i < 5; i++) {
    const a = turn + i * 1.257,
      R = (i % 2 ? 0.86 : 1) * (0.33 + ((i * 3) % 4) * 0.012),
      at = (d: number, q: number, up: number): P => [X + Math.cos(a + d) * q, y + h - 0.05 + up, Z - Math.sin(a + d) * q],
      side = i % 2 ? 0.74 : 1,
      tone = (v: number, s: number) => c.shade(blend(0x74102c, POPPY, v), side * s);
    for (const s of [-1, 1]) {
      const low: P[] = [at(0, 0.05, 0), at(s * 0.5, 0.05, 0), at(s * 0.78, R * 0.76, 0.1), at(0, R * 0.68, 0.075)],
        high: P[] = [at(0, R * 0.68, 0.075), at(s * 0.78, R * 0.76, 0.1), at(s * 0.56, R, 0.29 - (i % 3) * 0.02), at(0, R * 0.92, 0.23)],
        v = s > 0 ? 1.08 : 0.8;
      for (const [q, tints] of [[low, [0, 0, 0.62, 0.5]], [high, [0.5, 0.62, 1, 0.9]]] as const) {
        const o = s > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2];
        m.quad(...(o.map((n) => q[n]) as [P, P, P, P]), { tex: 'plain', solid: false, cell: 99, double: true }, undefined, { tint: o.map((n) => tone(tints[n], v)), glow: o.map((n) => 0.3 + tints[n] * 0.3) });
      }
    }
  }
  c.turned(m, X, y + h - 0.02, Z, [[0, 0.09], [0.1, 0.1], [0.16, 0.04]], 6, flat(0x2c1028, 0.3), { caps: 'top', turn });
}

/** 28 x 32 x 32. In at the south, y 0; the drop to the stair at the east, y 0. Eleven cups up. */
export function garden(m: Mason, r: ShapeKit) {
  r.daylight();
  const china: Coat = { tex: 'plain', tint: 0xf4f8ff, solid: false, glow: 0.35 },
    hid: Coat = { ...flat(0x2c4c8c, 0.4), solid: 'stone' };
  for (const s of ['n', 'e', 's', 'w'] as const) r.wall(s, hid, { reveal: { ...china, solid: 'stone' } });
  r.ceiling({ ...flat(0xfff4dc, 1.2), solid: 'stone' });
  r.floor({ tex: 'roving', tint: 0xb0d4a0, solid: 'cloth', cell: 2, glow: 0.42 });
  const look = (a: number, y: number): Look => {
      // Where the day from the spout falls it is paler.
      const sun = Math.max(0, Math.cos(a - (SPOUT[0] - Math.PI))) ** 3 * Math.max(0, 1 - Math.abs(y - 7) / 9);
      return [blend(glaze(y), 0xc8e4f4, sun * 0.4), 0.3 + (y / 30) ** 2 * 0.7 + sun * 0.2];
    },
    at = drum(m, r, { rx: RX, rz: RZ, belly, ys: [0, 2, 5, 8.5, 12, 15, 18, 21, 24, 27, LIP], n: 32, look, jamb: { ...china, tint: 0x4c88d8 }, frame: china, splay: 1, coat: { tex: 'plain' } });
  painted(m, at);
  // The lip, gilt, and the lid, which somebody has pushed aside to let the day in, and never put back.
  c.tube(m, Array.from({ length: 41 }, (_, i) => at((i / 40) * Math.PI * 2, LIP - 0.2, 0.1)), 0.42, { tex: 'plain', tint: 0xffd070, solid: false, cell: 99, glow: 0.5 }, { n: 6, caps: false });
  const lid = (i: number): P => [5.4 + Math.sin((i / 20) * Math.PI * 2) * 7.4, LIP + 0.18, -5.6 + Math.cos((i / 20) * Math.PI * 2) * 7.8];
  m.poly(steps(0, 19, 19).map(lid), { ...flat(0x4c84d0, 0.4), double: true });
  c.tube(m, steps(0, 20, 20).map(lid), 0.24, { tex: 'plain', tint: 0xf4f8ff, solid: false, cell: 99, glow: 0.4 }, { n: 5, caps: false });
  // The spout: a round hole with the sun in it.
  const s = (t: number, R: number, off: number): P => at(SPOUT[0] - (Math.cos(t) * R) / 14, SPOUT[1] + Math.sin(t) * R, off);
  for (let i = 0; i < 20; i++) {
    const [p, q] = [(i / 20) * Math.PI * 2, ((i + 1) / 20) * Math.PI * 2];
    m.quad(s(p, 0, 0.1), s(p, 2.9, 0.1), s(q, 2.9, 0.1), s(q, 0, 0.1), { ...flat(0xfff0c0, 1.3), double: true });
  }
  c.tube(m, Array.from({ length: 25 }, (_, i) => s((i / 24) * Math.PI * 2, 3.05, 0.12)), 0.36, china, { n: 6, caps: false });
  r.halo(...s(0, 0, 1.4), 0xffe8b0, 11, 0.6, 0.02);
  // A hoop, let down from the lip on five cords, and every cup on it that hasn't another one over it.
  const brass: Coat = { tex: 'plain', tint: 0xffc860, solid: false, cell: 99, glow: 0.4 };
  c.tube(m, c.ring(0, 28.6, 0, 6.2, { n: 32 }), 0.16, brass, { n: 6, caps: false });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.3;
    m.bar([Math.cos(a) * 6.2, 28.6, -Math.sin(a) * 6.2], at(a, LIP, 0.3), 0.05, brass, 4);
  }
  for (let i = 0; i < 11; i++) {
    const [x, y, z] = cup(i),
      q = 6.2 / Math.hypot(x, z);
    spreader(m, x, y + knotted(i), z, i);
    if (under(i) < 0) k.cord(m, [x, y + knotted(i), z], [x * q, 28.6, z * q], { r: 0.07, tint: 0xfff0c8 });
    r.mark('cup', x, y, z);
  }
  // Long grass along the foot of it, and flowers wherever nobody treads.
  const rnd = c.chance(m, 4, 4, 1);
  for (let i = 0; i < 64; i++) {
    const [x, , z] = at(rnd() * Math.PI * 2, 0, 0.5 + rnd() ** 2 * 6);
    if ((Math.abs(x - 2.3) < 2.6 && z > 6) || (x > 7 && Math.abs(z + 5.7) < 2.6)) continue;
    m.card(x, -0.02, z, 1 + rnd() * 0.7, 0.8 + rnd() * 0.7, rnd() * 3, { tex: i % 3 ? 'tuft' : 'meadowstalk', tint: i % 3 ? 0x98c090 : 0xe8f4e4, cell: 99, sway: true, glow: 0.2 });
  }
  // All of them stand about the first cup, thickest at its foot: from the door that is the one red thing, and one goes there.
  const [fx, , fz] = cup(0);
  // The first cup has left its saucer behind. The middle has filled
  // with turf and the gilt rim is almost level with the grass.
  const lip = (i: number, q: number, h: number): P => {
    const a = Math.PI * i / 32;
    return [fx + q * Math.cos(a), h + 0.032 * Math.cos(a + 0.7), fz + q * Math.sin(a)];
  };
  const bands = [[2.45, -0.008, 0x83996c], [2.77, 0.041, 0xd4d1a6], [3.04, 0.069, 0x44669e], [3.13, 0.087, 0xf9eac8], [3.34, 0.12, 0x426398], [3.42, 0.13, 0xe9af59], [3.49, 0.117, 0xbfc7a3], [3.62, -0.05, 0x777954]];
  for (let i = 0; i < 64; i++) {
    for (let j = 1; j < bands.length; j++) {
      const [a, y] = bands[j - 1], [b, h, tint] = bands[j];
      m.quad(lip(i, a, y), lip(i + 1, a, y), lip(i + 1, b, h), lip(i, b, h), { ...china, tint, cell: 99 });
    }
    if (i % 2) {
      const mid = lip(i, 3.23, 0.136);
      m.quad(lip(i - 0.4, 3.23, 0.14), lip(i, 3.315, 0.158), lip(i + 0.4, 3.23, 0.14), lip(i, 3.14, mid[1] - 0.022), { ...china, double: true, cell: 99 });
    }
  }
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4 + rnd() * 0.5,
      q = 0.9 + (i / 17) * 1.7;
    poppy(m, fx + Math.sin(a) * q, 0, fz + Math.cos(a) * q, 0.4 + rnd() * 0.4, rnd() * 6);
  }
  label(m);
  r.mark('spawn.th-14', 2.12, 0.04, 13.25, 2.74);
  const top = cup(10);
  // The tall flowers stand clear of the lip. The empty middle still takes a landing.
  for (const [dx, dz, h] of [[0.6, 0.3, 3.42], [-0.7, -0.4, 3.78], [0.1, -0.9, 3.8], [-0.8, 0.32, 3.53], [0.91, -0.42, 3.19]])
    poppy(m, top[0] + dx, top[1] + 0.39, top[2] + dz, h, dx * 9);
  r.mark('ring', cup(0)[0], 7.4, cup(0)[2]);
  r.mark('page', top[0], top[1] + 0.8, top[2]);
  k.light(m, r, 5.2, 0, 12.6, { kind: 'post', tint: 0xe8f0ff, power: 2.4 });
  marks(r, 'nib', [[-8, 0, 8], [8, 0, -10]]);
  m.lamp(0, 27, 0, 0xfff4d8, 34, 3.4);
  m.lamp(-7, 13, 4, 0xffe8b8, 24, 2.6);
  m.lamp(1, 5, -1, 0xd8f4ff, 18, 2.4);
}
