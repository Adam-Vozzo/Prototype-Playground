/**
 * Wray's wool lift, on the Undercroft's east side. It is a ropeway: a cage on two ropes, that brings the fleeces along from Lint Gate, seventy metres south, and hangs here in a
 * boarded house till it is emptied. What carries it, from the top: her rail; two great timbers strapped under that, which reach out over the edge; four posts bolted to them,
 * and the house between those; and from the same two timbers the dock, where the wool lands. The ropes themselves, and what is stuck out there on them, are in world/vistas/regions.ts.
 * It is shut for the wind: canvas laced over the side the cage leaves by, and a cone hoisted, which any harbour can read (rooms.live.ts).
 */
import { boards, strap } from '../../kits/joinery';
import { beam, chance, deco, lamp, mix, shade, tube, type Coat, type Kit, type Mason, type P } from './kit';
import { iron as girder, timber as dark } from './bits';

const silver: Coat = { tex: 'washedoak', tint: 0xc6cec6, solid: 'wood', cell: 99 },
  oak: Coat = { ...dark, tint: 0xb4bab0, solid: false, cell: 5 },
  steel: Coat = { ...girder, tint: 0x8c9a98, solid: false, cell: 99 },
  rope: Coat = { tex: 'twist', tint: 0xe2c594, solid: false, cell: 99 },
  sack: Coat = { tex: 'cloth', double: true, solid: false, cell: 1.2, tint: 0xe1bc88 },
  fleece: Coat = { tex: 'plain', tint: 0xfff0cc, glow: 0.2, solid: false, cell: 99 },
  /** Its sheet is eight boards wide: where each lies. */
  STAVES = Array.from({ length: 8 }, (_, i) => [(i * 18 + 1.5) / 144, (i * 18 + 16.5) / 144] as const);
/** The door's middle; how far to each side of it the house's posts stand, and the timbers outside them; where the house begins and ends; its eaves and its ridge. */
export const at = { x: 24, z: -1, post: 2.5, side: 2.98, front: 23.72, back: 28.8, eaves: 6.1, ridge: 8.1 };

/** Single boards side by side from a to b, each from `lo` to `hi` there, `out` being the way they look. */
export function clad(m: Mason, a: P, b: P, lo: (t: number) => number, hi: (t: number) => number, out: P, o: { wide?: number; gap?: number; ragged?: number; tint?: number; thick?: number } = {}) {
  // They look along `out` whichever way round one says it.
  if ((b[2] - a[2]) * -out[0] + (b[0] - a[0]) * out[2] < 0) return clad(m, b, a, (t) => lo(1 - t), (t) => hi(1 - t), out, o);
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.round(long / (o.wide ?? 0.52))),
    r = chance(m, ...a, 17),
    gap = (o.gap ?? 0.02) / long,
    T = o.thick ?? 0.07;
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n + gap / 2, (i + 1) / n - gap / 2],
      [u0, u1] = STAVES[Math.floor(r() * 8)],
      v = r(),
      saw = (r() - 0.5) * 2 * (o.ragged ?? 0.05),
      own = shade(o.tint ?? silver.tint!, 0.82 + r() * 0.3),
      p = (t: number, y: number, k: number): P => [mix(a[0], b[0], t) + out[0] * k, y, mix(a[2], b[2], t) + out[2] * k],
      [y0, y1, y2, y3] = [lo(t0) + saw, lo(t1) + saw, hi(t1), hi(t0)],
      uv: [number, number][] = [[u0, v + y0 / 4.8], [u1, v + y1 / 4.8], [u1, v + y2 / 4.8], [u0, v + y3 / 4.8]],
      c: Coat = { ...silver, solid: false },
      // Wet at the foot, where the weather gets at it from below.
      tint = [shade(own, 0.72), shade(own, 0.72), own, own];
    if (Math.max(y2 - y1, y3 - y0) < 0.1) continue;
    m.quad(p(t0, y0, T / 2), p(t1, y1, T / 2), p(t1, y2, T / 2), p(t0, y3, T / 2), c, uv, { tint });
    m.quad(p(t1, y1, -T / 2), p(t0, y0, -T / 2), p(t0, y3, -T / 2), p(t1, y2, -T / 2), { ...c, tint: shade(own, 0.6) }, [uv[1], uv[0], uv[3], uv[2]]);
    const edge: Coat = { ...c, tint: shade(own, 0.5) };
    m.quad(p(t0, y0, -T / 2), p(t0, y0, T / 2), p(t0, y3, T / 2), p(t0, y3, -T / 2), edge);
    m.quad(p(t1, y1, T / 2), p(t1, y1, -T / 2), p(t1, y2, -T / 2), p(t1, y2, T / 2), edge);
    m.quad(p(t0, y0, -T / 2), p(t1, y1, -T / 2), p(t1, y1, T / 2), p(t0, y0, T / 2), edge);
  }
}
/** Wool as it comes: round and soft, light on its curls and dark between them. */
function fluff(m: Mason, x: number, y: number, z: number, rx: number, ry: number, rz: number, seed: number, n: number, rows: number) {
  const curl = (a: number, b: number) => Math.sin(a * 5 + Math.sin(b * 6 + seed) * 1.3) * Math.sin(b * 7 + a * 2 + seed),
    at = (i: number, j: number) => {
      const [a, b] = [(i / n) * Math.PI * 2, (j / rows) * Math.PI],
        c = curl(a, b) * Math.sin(b),
        d: P = [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)],
        k = 1 + 0.075 * c;
      return { p: [x + d[0] * rx * k, y + d[1] * ry * k, z + d[2] * rz * k] as P, d, tint: shade(0xe8d8b8, 0.86 + 0.16 * c + 0.16 * d[1]) };
    };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    m.quad(q[0].p, q[1].p, q[2].p, q[3].p, fleece, undefined, { nor: q.map((o) => o.d), tint: q.map((o) => o.tint) });
  }
}
/** Where the net's ropes run on it: rope `i` of seven, t from its neck to its foot. */
const net = ([x, y, z]: P, i: number, t: number, out = 1.1): P => {
  const R = out * Math.sin(mix(0.05, 0.92, t) * Math.PI),
    w = (i / 7) * Math.PI * 2 + t * 0.9;
  return [x + Math.cos(w) * R, mix(y + 1.15, y - 1.02, t), z + Math.sin(w) * R];
};
/**
 * A net full of fleeces: they push out between its ropes in small curls, no two alike, and between those hang locks. Every curl is lit as a piece of the whole, which is what makes it soft,
 * and is dark only where it goes down between its neighbours. No sheet on it: the paler ones are blue, and under the rail wool in blue is a boulder.
 */
function fleeces(m: Mason, at: P) {
  const r = chance(m, ...at, 5),
    wool: Coat = { ...fleece, tint: undefined },
    /** The way the whole looks at p, and how far out that is. */
    from = (p: P): [P, number] => {
      const d: P = [p[0] - at[0], (p[1] - at[1]) * 0.92, p[2] - at[2]],
        l = Math.hypot(...d) || 1;
      return [[d[0] / l, d[1] / l, d[2] / l], l];
    },
    hue = (p: P, own: number) => {
      const [n, l] = from(p);
      return shade(own, Math.min(1.06, Math.max(0.64, 0.64 + (l - 0.8) * 1.15)) * (0.93 + 0.1 * n[1]));
    },
    curl = (c: P, big: number, own: number, seed: number) => {
      const [N, R] = [9, 6],
        [out] = from(c),
        q = (i: number, j: number): P => {
          const [a, b] = [((i % N) / N) * Math.PI * 2 + seed + j * 0.23, (j / R) * Math.PI],
            k = big * (1 + 0.09 * Math.sin(b) * Math.sin(a * 2 + seed * 3 + j));
          return [c[0] + Math.cos(a) * Math.sin(b) * k, c[1] + Math.cos(b) * k * 0.86, c[2] + Math.sin(a) * Math.sin(b) * k];
        };
      for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
        const f = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)] as [P, P, P, P],
          mid = [0, 1, 2].map((k) => (f[0][k] + f[1][k] + f[2][k] + f[3][k]) / 4 - c[k]) as P;
        // Its back is in the others.
        if (mid[0] * out[0] + mid[1] * out[1] + mid[2] * out[2] < -0.4 * big) continue;
        m.quad(...f, wool, undefined, { nor: f.map((p) => { const [n] = from(p); return n.map((v, k) => v * 0.15 + ((p[k] - c[k]) / big) * 0.85) as P; }), tint: f.map((p) => hue(p, own)) });
      }
    },
    tints = [0xffeabc, 0xf4deb0, 0xfff0cc, 0xecd6a6];
  // What the curls grow out of: without it there is sky between them.
  const [N, R] = [10, 6],
    heart = (i: number, j: number): P => {
      const [a, b] = [((i % N) / N) * Math.PI * 2, (j / R) * Math.PI];
      return [at[0] + Math.cos(a) * Math.sin(b) * 0.84, at[1] + Math.cos(b) * 0.88, at[2] + Math.sin(a) * Math.sin(b) * 0.84];
    };
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
    const f = [heart(i, j), heart(i + 1, j), heart(i + 1, j + 1), heart(i, j + 1)] as [P, P, P, P];
    m.quad(...f, wool, undefined, { nor: f.map((p) => from(p)[0]), tint: f.map(() => shade(0xecd6a6, 0.66)) });
  }
  // As the seeds lie in a sunflower, so that there is no row to see.
  const many = 58,
    ropes = Array.from({ length: 7 * 13 }, (_, i) => net(at, i % 7, Math.floor(i / 7) / 12));
  for (let i = 0; i < many; i++) {
    const v = 1 - (2 * (i + 0.5)) / many,
      a = i * 2.39996 + r() * 0.3,
      w = Math.sqrt(1 - v * v),
      lie = (R: number): P => [at[0] + Math.cos(a) * w * R, at[1] + 0.02 + v * (R + 0.04), at[2] + Math.sin(a) * w * R],
      [R, big] = [0.84 + r() * 0.17, 0.2 + r() * 0.12],
      // A rope over it presses it in.
      near = Math.min(...ropes.map((q) => Math.hypot(...lie(1.08).map((c, k) => c - q[k]))));
    curl(lie(R - Math.max(0, 0.3 - near) * 0.7), big, tints[i % 4], i * 1.7);
  }
  // Locks: most of them below, where they have slipped through. Each hangs in two or three bends, and ends in a point.
  for (let i = 0; i < 26; i++) {
    const v = i < 9 ? -0.1 + r() * 0.5 : -0.45 - r() * 0.45,
      a = i * 2.39996 + 0.7,
      w = Math.sqrt(1 - v * v),
      R = 1.08,
      p: P = [at[0] + Math.cos(a) * w * R, at[1] + v * R, at[2] + Math.sin(a) * w * R],
      [long, bend] = [0.24 + r() * 0.36, r() * 6.3],
      own = tints[(i + 1) % 4],
      fat = 0.05 + r() * 0.025;
    tube(m, [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1].map((u): P => [
      p[0] + Math.cos(a) * 0.12 * Math.sin(u * 2.2) + Math.cos(bend) * 0.028 * Math.sin(u * 7),
      p[1] - long * u,
      p[2] + Math.sin(a) * 0.12 * Math.sin(u * 2.2) + Math.sin(bend) * 0.028 * Math.sin(u * 7),
    ]), (u) => fat * (1 - u) ** 0.5 + 0.004, { ...wool, tint: shade(own, 0.86) }, { n: 4, caps: false, smooth: true });
  }
}
/** A sack of wool, sewn up: fat in the middle, two ropes round it, and at one end it is coming out. */
function woolsack(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, open = 0) {
  const r = chance(m, x, y, z, 3);
  m.at(x, y, z, yaw, () => {
    const q = 0.09 * Math.min(w, d),
      row = (up: number, o: number): P[] => {
        const a = w / 2 + o, b = d / 2 + o, c = q * 1.35;
        return [[c - a, up, b], [a - c, up, b], [a, up, b - c], [a, up, c - b],
          [a - c, up, -b], [c - a, up, -b], [-a, up, c - b], [-a, up, b - c]];
      },
      rows = [row(0, -q * 0.6), row(h * 0.22, q * 0.7), row(h * 0.5, q), row(h * 0.8, q * 0.6), row(h, -q)],
      tint = shade(sack.tint!, 0.88 + r() * 0.2);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8;
      m.quad(rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i], { ...sack, tint: shade(tint, [0.62, 0.86, 1, 1.06][j]) });
    }
    m.poly(rows[4], { ...sack, tint: shade(tint, 1.12) });
    for (const s of [-0.26, 0.26]) tube(m, [...rows.map((p): P => [s * w, p[0][1], p[0][2] + 0.02]), ...[...rows].reverse().map((p): P => [s * w, p[4][1], p[4][2] - 0.02])], 0.035, deco(rope), { n: 4, caps: false });
    if (open) for (const [up, q, R] of [[0.42, -0.2, 0.24], [0.56, 0.14, 0.27], [0.32, 0.18, 0.2]]) fluff(m, (open * w) / 2, h * up, q * d, R * 0.8, R, R, q, 7, 5);
    m.clip(0, 0, 0, w, h, d, 'cloth');
  });
}

/** A gate of crossed laths in a frame, standing on (x, y, z), `w` wide and `h` high, along x. Its upright on the side `hang` is the thin one, by which it meets the other. */
function gate(m: Mason, x: number, y: number, z: number, w: number, h: number, hang: number) {
  const c: Coat = { ...oak, tint: 0x336365 },
    lath: Coat = { ...silver, solid: false, tint: 0x66968d };
  for (const s of [-1, 1]) m.box(x + (s * (w - 0.13)) / 2, y, z, s === hang ? 0.1 : 0.15, h, 0.1, c);
  for (const Y of [y, y + h * 0.42, y + h - 0.14]) m.box(x, Y, z, w - 0.24, 0.14, 0.09, c, 'ew');
  // Each lath from edge to edge of the frame, one way in front, the other way behind.
  const [a, b, step] = [w - 0.24, h - 0.1, 0.42];
  for (const s of [-1, 1]) for (let o = step * 0.6 - b; o < a; o += step) {
    // u - v = o, cut to the frame
    const [u0, u1] = [Math.max(0, o), Math.min(a, o + b)];
    if (u1 - u0 < 0.2) continue;
    const at = (u: number, k: number): P => [x + s * (u - a / 2) + s * k * 0.035, y + 0.05 + (u - o) - k * 0.035, z + s * 0.018],
      q: P[] = [at(u0, 1), at(u1, 1), at(u1, -1), at(u0, -1)],
      [v0, v1] = STAVES[Math.abs(Math.round(o * 7)) % 8],
      uv: [number, number][] = [[v0, 0], [v0, (u1 - u0) / 3], [v1, (u1 - u0) / 3], [v1, 0]];
    const c = { ...lath, tint: shade(lath.tint!, s > 0 ? 1 : 0.72) },
      back = (q: P, k: number): P => [q[0], q[1], q[2] - k];
    m.quad(q[0], q[1], q[2], q[3], c, uv);
    m.quad(back(q[1], 0.012), back(q[0], 0.012), back(q[3], 0.012), back(q[2], 0.012), c, [uv[1], uv[0], uv[3], uv[2]]);
  }
}

/** The head of the dock. Two sheaves take the weight of its outer lip.
 * Between them the old enamel sign is held up on a sprung iron bow. */
function head(m: Mason) {
  const { z, side } = at, x = 19.14;
  const blue = { ...steel, tint: 0x245556, glow: 0.38 },
    brass = { ...steel, tint: 0xedb86f, glow: 0.59 },
    ivory = { ...rope, tint: 0xffe2ad, glow: 0.45 };
  const bow = (i: number, h: number): P => {
    const a = Math.PI * (i / 32 - 0.5);
    return [x + 0.235, 2.56 + (2.51 + h) * Math.cos(a), z + side * Math.sin(a)];
  };
  for (const h of [0, 0.36])
    tube(m, Array.from({ length: 33 }, (_, i) => bow(i, h)), h ? 0.07 : 0.115, h ? brass : blue, { n: 7 });
  for (let i = 0; i < 32; i++) {
    m.quad(bow(i, 0), bow(i + 1, 0), bow(i + 1, 0.36), bow(i, 0.36), { ...blue, double: true });
    if (i % 2) m.bar(bow(i, 0), bow(i, 0.36), 0.031, brass, 5);
  }
  for (const s of [-1, 1]) {
    const axle = z + s * side, y = 2.37;
    const on = (i: number, r: number, d = 0): P => [x + d, y + Math.sin(Math.PI * i / 12) * r, axle + Math.cos(Math.PI * i / 12) * r];
    m.bar([x - 0.2, y, axle], [19.6, y, axle], 0.156, blue, 12);
    m.bar([x - 0.295, y, axle], [x - 0.25, y, axle], 0.083, blue, 7);
    m.bar([x - 0.26, y, axle], [x - 0.16, y, axle], 0.204, brass, 12);
    for (let j = 0; j < 24; j += 3) m.bar(on(j, 0.11), on(j + 0.87, 0.69), 0.056, blue, 6);
    for (const d of [-0.094, 0.094]) {
      tube(m, Array.from({ length: 25 }, (_, i) => on(i, 0.685, d)), 0.087, blue, { n: 6, caps: false });
      tube(m, Array.from({ length: 25 }, (_, i) => on(i, 0.695, d - 0.079)), 0.035, brass, { n: 5, caps: false });
    }
    for (let i = 0; i < 24; i++)
      m.quad(on(i, 0.673, -0.1), on(i, 0.673, 0.1), on(i + 1, 0.673, 0.1), on(i + 1, 0.673, -0.1), { ...blue, double: true });
    // One end goes through the cap of the bearer. The other is
    // seized to a cleat inside the post, out of the way of the sacks.
    const end = (a: number): P => [x, 0.03, axle + a * 0.75];
    tube(m, [end(1), ...Array.from({ length: 13 }, (_, i) => on(i, 0.75)), end(-1)], 0.065, ivory, { n: 7 });
    beam(m, [x, -0.24, axle - 0.85], [x, -0.24, axle + 0.85], 0.26, 0.29, blue);
    for (const a of [-1, 1]) {
      const Z = axle + a * 0.75;
      m.bar([x, -0.13, Z], [x, 0.24, Z], 0.118, blue, 10);
      for (const h of [0.19, 0.25, 0.31]) m.bar([x, h, Z], [x, h + 0.053, Z], 0.123, ivory, 8);
    }
    m.lamp(x - 0.75, y - 0.04, axle, 0xffd895, 4.35, 2.48);
  }
  beam(m, [18.72, -0.249, z - 3.39], [18.72, -0.249, z + 3.39], 0.24, 0.313, blue);
  for (let j = -6; j <= 6; j++)
    m.bar([18.59, -0.23, z + j * 0.53], [18.55, -0.23, z + j * 0.53], 0.049, brass, 6);

  // A cream bead, a deep surround and a line of light on the horn.
  m.at(x + 0.235, 3.87, z, -Math.PI / 2, () => {
    const oval = (i: number, d: number): P => [1.42 * Math.cos(i * Math.PI / 16), Math.sin(i * Math.PI / 16), d];
    for (let j = 0; j < 32; j++) {
      m.tri([0, 0, 0], oval(j, 0), oval(j + 1, 0), { ...blue, tint: 0xb4442d, glow: 0.54 });
      m.tri([0, 0, -0.1], oval(j + 1, -0.1), oval(j, -0.1), blue);
      m.quad(oval(j, 0), oval(j, -0.1), oval(j + 1, -0.1), oval(j + 1, 0), blue);
    }
    tube(m, Array.from({ length: 33 }, (_, j) => oval(j, 0)), 0.062, brass, { n: 6, caps: false });
    for (const a of [-0.58, 0.58]) m.bar([a, 0.91, -0.05], [a, 1.21, -0.05], 0.05, blue, 6);
  });
}

/** Below the dock the lift mechanism has a dark inner lining. Hang the
 * weather boards outside it from the same two stringers as the house.
 * The outer hoops close over the boards and leave the car's well clear. */
function wellBoards(m: Mason) {
  const { z } = at, a = 23.76, b = 29.23, w = 2.68;
  const beamCoat = { ...steel, tint: 0x44615d }, foot = -8.16;
  const corners: P[] = [[a, 0, z + w], [a, 0, z - w], [b, 0, z - w], [b, 0, z + w]];
  for (const X of [a, b]) beam(m, [X, -0.53, z - 2.84], [X, -0.53, z + 2.84], 0.26, 0.29, oak);
  for (let j = 0; j < 4; j++) {
    const p = corners[j], q = corners[(j + 1) % 4],
      out: P = [Math.sign(q[2] - p[2]), 0, -Math.sign(q[0] - p[0])],
      along = (t: number, y: number, lift = 0): P => [mix(p[0], q[0], t) + lift * out[0], y, mix(p[2], q[2], t) + lift * out[2]];
    clad(m, p, q, () => foot, () => -0.66, out, { wide: 0.44, tint: 0x738889, gap: 0.014, ragged: 0.1 });
    beam(m, along(0, foot), along(0, -0.39), 0.23, 0.24, oak);
    for (const h of [-0.94, -3.52, -7.81]) {
      beam(m, along(0, h, 0.09), along(1, h, 0.09), 0.14, 0.23, beamCoat);
      for (const t of [0.08, 0.92]) m.bar(along(t, h, 0.15), along(t, h, 0.24), 0.079, steel, 6);
    }
    for (const k of [0.03, 0.97]) beam(m, along(k, -1.05, 0.076), along(0.5, -3.42, 0.076), 0.11, 0.21, oak);
  }
  m.box((a + b) / 2, foot - 0.04, z, b - a, 0.11, w * 2, beamCoat);
}

export function woolLift(m: Mason, r: Kit) {
  const { z, post, side, front, back, eaves, ridge } = at,
    q = r.doors['dr-wool'],
    [n, s] = [z - side, z + side];

  // Two timbers under the rail. Behind they push up against it, at its edge an iron stirrup has them, and then they reach out.
  for (const Z of [n, s]) {
    beam(m, [8.4, 3.62, Z], [30.2, 3.62, Z], 0.56, 0.7, { ...oak, solid: 'wood' });
    for (const X of [10.5, 17.7]) {
      m.box(X, 3.24, Z, 0.34, 0.05, 0.66, steel);
      for (const k of [-1, 1]) m.box(X, 3.24, Z + k * 0.305, 0.34, 0.8, 0.05, steel);
    }
    // Up the rail's own side, with three bolts.
    m.box(18.03, 3.98, Z, 0.07, 2.9, 0.7, steel);
    for (const y of [4.6, 5.5, 6.4]) m.bar([18.05, y, Z], [18.14, y, Z], 0.11, { ...steel, tint: 0xb0bab4 }, 6);
  }

  // The dock. Two long stringers, that go on under the house; joists over them, boards over those. In front it hangs from the timbers by a post at each corner, behind on the house's.
  for (const Z of [n, s]) {
    beam(m, [18.5, -0.57, Z], [29.3, -0.57, Z], 0.28, 0.36, oak);
    m.box(19.5, -0.8, Z, 0.26, 4.08, 0.26, { ...oak, solid: 'wood' }, 'tb');
    for (const k of [-1, 1]) {
      strap(m, [19.5 + k * 0.13, -0.6, Z], [19.5 + k * 0.13, 0.3, Z], [k, 0, 0], 0.11);
      strap(m, [19.5 + k * 0.13, 2.8, Z], [19.5 + k * 0.13, 3.7, Z], [k, 0, 0], 0.11);
    }
    // A brace out to the timber, so that it doesn't swing.
    beam(m, [19.62, 1.9, Z], [21, 3.3, Z], 0.18, 0.2, oak);
  }
  for (const X of [18.95, 20.4, 21.9, 23.2, 24.6, 26.4, 28.2]) m.box(X, -0.39, z, 0.22, 0.28, side * 2 + 0.6, { ...oak, tint: 0xa0a89c });
  m.at(23.4, 0, z, -Math.PI / 2, () =>
    boards(m, [[-2.84, 0], [2.84, 0], [2.84, 4.8], [-2.84, 4.8]], 0, {
      coat: silver, planks: STAVES, size: 4.8, under: { ...oak, tint: 0x8a9286 }, wide: 0.47, thick: 0.11, gap: 0.02, ragged: 0.09,
      darks: [{ at: [-2.84, 0], to: [2.84, 0], r: 1.1, k: 0.55 }, { at: [-2, 1.5], to: [-2, 3.6], r: 1.3, k: 0.5 }],
      worn: { line: [[0, 0], [0.1, 2.4], [0, 4.8]], r: 1.2, tint: 0xe2e6dc },
    }));
  // From the logs on to it: boards across the gap, that lie on both.
  for (let i = 0; i < 5; i++) {
    const [u0, u1] = STAVES[(i * 3 + 1) % 8],
      [x0, x1] = [17.3 - [0, 0.18, 0.05, 0.24, 0.1][i], 19.3 + [0.1, 0, 0.2, 0.06, 0.16][i]],
      Z = z + (i - 2) * 0.52,
      tint = [0xb8c0b6, 0xd2dad0, 0xc0c8be, 0xccd4ca, 0xb4bcb2][i];
    for (const X of [x0 + 0.18, x1 - 0.18]) m.bar([X, 0.074, Z], [X, 0.088, Z], 0.051, { ...steel, tint: 0x625951 }, 7);
    m.quad([x0, 0.075, Z + 0.25], [x1, 0.075, Z + 0.25], [x1, 0.075, Z - 0.25], [x0, 0.075, Z - 0.25], { ...silver, tint }, [[u0, 0], [u0, 0.42], [u1, 0.42], [u1, 0]]);
    m.box((x0 + x1) / 2, 0, Z, x1 - x0, 0.074, 0.5, { ...silver, tint: shade(tint, 0.62) }, 'tb');
  }

  // The house. Its posts are bolted to the timbers' insides.
  for (const Z of [z - post, z + post]) {
    for (const X of [front, back]) {
      m.box(X, -0.86, Z, 0.4, eaves + 0.86, 0.4, { ...oak, solid: 'wood' }, 't');
      const k = Math.sign(z - Z);
      m.box(X, 3.44, Z + k * 0.215, 0.5, 0.36, 0.03, steel);
      for (const a of [-0.14, 0.14]) m.bar([X + a, 3.62, Z + k * 0.2], [X + a, 3.62, Z + k * 0.28], 0.06, { ...steel, tint: 0xb0bab4 }, 6);
    }
    beam(m, [front - 0.5, eaves + 0.1, Z], [back + 0.5, eaves + 0.1, Z], 0.34, 0.34, oak);
  }
  for (const X of [front, back]) beam(m, [X, eaves - 0.06, z - post - 0.35], [X, eaves - 0.06, z + post + 0.35], 0.3, 0.3, oak);
  const pitch = (Z: number) => mix(ridge, eaves + 0.2, Math.abs(Z - z) / (post + 0.2)),
    f0: P = [front + 0.02, 0, z - post + 0.2],
    f1: P = [front + 0.02, 0, z + post - 0.2],
    zAt = (t: number) => mix(f0[2], f1[2], t);
  // Front: a door in a frame, boards to both sides and over it.
  for (const k of [-1, 1]) {
    m.box(front - 0.03, 0, z + k * (q.wide / 2 + 0.17), 0.5, q.high, 0.34, { ...oak, solid: 'wood' }, 'b');
    clad(m, [front + 0.02, 0, z + k * (q.wide / 2 + 0.34) ], [front + 0.02, 0, z + k * (post - 0.2)], () => -0.12, () => q.high + 0.5, [-1, 0, 0]);
    m.clip(front, 0, z + k * 1.95, 0.4, 3.4, 0.9, 'wood');
  }
  m.box(front - 0.05, q.high, z, 0.56, 0.42, q.wide + 1.3, oak);
  clad(m, f1, f0, () => q.high + 0.4, (t) => pitch(zAt(1 - t)), [-1, 0, 0]);
  m.box(front - 0.05, -0.2, z, 0.66, 0.226, q.wide, { ...oak, solid: 'wood', tint: 0xd8d8cc }, 'b');
  // North and east: boards, a finger apart, down past the floor.
  clad(m, [front + 0.2, 0, z - post], [back - 0.2, 0, z - post], () => -0.95, () => eaves, [0, 0, -1], { gap: 0.05, ragged: 0.16 });
  clad(m, [back, 0, z - post + 0.2], [back, 0, z + post - 0.2], () => -0.95, (t) => pitch(mix(z - post + 0.2, z + post - 0.2, t)), [1, 0, 0], { gap: 0.05, ragged: 0.16 });
  m.clip((front + back) / 2, -0.9, z - post, back - front, 7, 0.3, 'wood');
  m.clip(back, -0.9, z, 0.3, 7, post * 2, 'wood');
  // South is where the cage goes out.
  const S = z + post,
    top = 4.35;
  beam(m, [front, top + 0.1, S], [back, top + 0.1, S], 0.24, 0.28, oak);
  // Two gates of crossed laths shut it when there is no cage in it, as they do any hoist, wind or no wind: each on its post, and they meet in the middle.
  for (const k of [-1, 1]) gate(m, (front + back) / 2 + k * 1.19, -0.3, S + 0.02, 2.3, top + 0.24, -k);
  m.clip((front + back) / 2, -0.3, S + 0.02, back - front, top + 0.3, 0.14, 'wood');
  // Over the cage a loft, where whoever greases the wheels can stand. The ropes go down through it.
  for (const Z of [z - post + 0.2, z, S - 0.25]) beam(m, [front + 0.1, 3.98, Z], [back - 0.1, 3.98, Z], 0.16, 0.14, oak);
  m.box((front + back) / 2, 4.05, z - 0.36, back - front - 0.4, 0.07, post * 2 - 1, { ...silver, tint: 0x8c968c });
  m.box((front + back) / 2, 4.05, S - 0.33, back - front - 0.4, 0.07, 0.42, { ...silver, tint: 0x9aa29a });
  // Over the canvas the two ropes come in, each over its wheel.
  for (const X of [25.6, 26.9]) {
    m.at(X, 5.2, S - 0.1, Math.PI / 2, () => {
      m.bar([0, 0, -0.07], [0, 0, 0.07], 0.52, { ...oak, tint: 0x9aa096 }, 14);
      tube(m, Array.from({ length: 15 }, (_, i): P => [Math.cos((i / 14) * Math.PI * 2) * 0.55, Math.sin((i / 14) * Math.PI * 2) * 0.55, 0]), 0.075, steel, { n: 5, caps: false });
    });
    tube(m, [[X, 5.42, S + 1.55], [X, 5.79, S - 0.05], [X, 5.2, S - 0.7], [X, 3.9, S - 0.72]], 0.06, { ...rope, tint: 0xc8ae84 }, { n: 5 });
  }
  m.bar([25.2, 5.2, S - 0.1], [27.3, 5.2, S - 0.1], 0.07, steel, 6);
  // Its roof: boards from the ridge down, and lint along the ridge, where the wind leaves it.
  for (const k of [-1, 1]) {
    const run = post + 0.75,
      low = mix(ridge + 0.14, eaves + 0.34, run / (post + 0.2)),
      cnt = 13;
    for (let i = 0; i < cnt; i++) {
      const [X0, X1] = [mix(front - 0.75, back + 0.6, i / cnt), mix(front - 0.75, back + 0.6, (i + 1) / cnt)],
        up = ((i * 7) % 3) * 0.012,
        end = run + (i % 2) * 0.012,
        [u0, u1] = STAVES[(i * 3) % 8],
        A = (X: number, t: number, d = 0): P => [X, mix(ridge + 0.14, low, t * (end / run)) + up - d, z + k * end * t],
        tint = shade(0xa8b0a8, 0.85 + ((i * 11) % 5) * 0.07),
        face = (p: P, q: P, a: P, b: P, c: Coat, uv?: [number, number][]) => (k > 0 ? m.quad(p, q, a, b, c, uv) : m.quad(q, p, b, a, c, uv && [uv[1], uv[0], uv[3], uv[2]]));
      face(A(X0, 1), A(X1, 1), A(X1, 0), A(X0, 0), { ...silver, tint }, [[u0, 0.7], [u1, 0.7], [u1, 0], [u0, 0]]);
      face(A(X0, 1, 0.08), A(X1, 1, 0.08), A(X1, 1), A(X0, 1), { ...silver, solid: false, tint: shade(tint, 0.7) });
    }
    // What they are nailed to, and what shuts their ends: a purlin half way, a board along the eaves, and one up each verge.
    const on = (X: number, t: number, d: number): P => [X, mix(ridge + 0.14, low, t) - d, z + k * run * t],
      sark: P[] = [on(front - 0.75, 0, 0.08), on(back + 0.6, 0, 0.08), on(back + 0.6, 1, 0.08), on(front - 0.75, 1, 0.08)];
    // From below one sheet, so that no sky comes through between them.
    m.quad(...((k > 0 ? sark : sark.reverse()) as [P, P, P, P]), { ...oak, tint: 0x7a8078 });
    beam(m, on(front - 0.7, 0.5, 0.17), on(back + 0.55, 0.5, 0.17), 0.18, 0.18, oak);
    beam(m, on(front - 0.78, 0.985, 0.13), on(back + 0.63, 0.985, 0.13), 0.07, 0.26, { ...oak, tint: 0x9ca49a });
    for (const X of [front - 0.76, back + 0.61]) beam(m, on(X, 0, 0.1), on(X, 1.01, 0.1), 0.07, 0.3, { ...oak, tint: 0xa8b0a4 });
  }
  beam(m, [front - 0.7, ridge - 0.06, z], [back + 0.55, ridge - 0.06, z], 0.2, 0.24, oak);
  tube(m, Array.from({ length: 9 }, (_, i): P => [mix(front - 0.7, back + 0.5, i / 8), ridge + 0.16 + 0.05 * Math.sin(i * 2.3), z]), (t) => 0.2 + 0.09 * Math.sin(t * 17), fleece, { n: 6 });

  wellBoards(m);
  head(m);
  // The cut-out sheep on the enamel oval.
  // From the reel the rail cuts off the view above four metres.
  m.at(19.359, 3.87, z, -Math.PI / 2, () => {
    const disc = (a: number, up: number, R: number, k: number, c: Coat) => m.bar([a, up, -k * 0.005], [a, up, 0.06 + k * 0.009], R, { ...c, solid: false, cell: 99 }, 12),
      white: Coat = { tex: 'plain', tint: 0xf4ecd6, glow: 0.08 },
      black: Coat = { tex: 'plain', tint: 0x261f23 };
    for (const a of [-0.42, -0.24, 0.2, 0.36]) m.bar([a, -0.3, 0.03], [a * 1.04, -0.78, 0.03], 0.075, { ...black, solid: false }, 5);
    [[-0.46, 0.02, 0.3], [-0.2, 0.17, 0.32], [0.12, 0.19, 0.33], [0.4, 0.06, 0.3], [0.2, -0.14, 0.31], [-0.22, -0.13, 0.32], [0, 0.02, 0.36]].forEach(([a, up, R], i) => disc(a, up, R, i, white));
    disc(0.76, 0.16, 0.2, 7, black);
    disc(0.86, 0.02, 0.14, 8, black);
    tube(m, Array.from({ length: 12 }, (_, i): P => [0.68 + Math.cos(i * 0.62) * (0.2 - i * 0.012), 0.22 + Math.sin(i * 0.62) * (0.2 - i * 0.012), 0.14]), 0.035, { tex: 'plain', tint: 0xffdc91, glow: 0.75, solid: false, cell: 99 }, { n: 5 });
  });

  // A jib on the corner post, with the last net of the last load still on its hook. Nobody has had a cage to put it in.
  const root: P = [front - 0.1, 4.5, z - post],
    nose: P = [21.9, 4.72, -7.6],
    netAt: P = [21.95, 1.7, -7.45];
  beam(m, root, nose, 0.24, 0.28, oak);
  beam(m, [front - 0.15, 2.5, z - post - 0.1], [mix(root[0], nose[0], 0.62), 4.42, mix(root[2], nose[2], 0.62)], 0.17, 0.2, oak);
  m.bar([netAt[0], 4.6, netAt[2]], [netAt[0], 2.95, netAt[2]], 0.045, rope, 5);
  m.bar([netAt[0], 3.05, netAt[2]], [netAt[0], 2.8, netAt[2]], 0.09, steel, 6);
  fleeces(m, netAt);
  for (let i = 0; i < 7; i++) tube(m, [0, 0.17, 0.34, 0.5, 0.67, 0.84, 1].map((t) => net(netAt, i, t)), 0.035, rope, { n: 4, caps: false });

  // What has landed: sacks against the north side, out of the way.
  woolsack(m, 21.9, 0, z - 1.95, 1.7, 0.95, 1.05, 0.05, 0);
  woolsack(m, 20.55, 0, z - 2.05, 0.95, 0.9, 0.95, 0.2, 0);
  woolsack(m, 21.6, 0.94, z - 1.95, 1.35, 0.8, 0.9, -0.12, -1);
  lamp(m, r, front - 0.32, 2.75, z + 1.95, { kind: 'wall', yaw: -Math.PI / 2, reach: 9, power: 2.95 });
}
/** The canvas when it is not needed: rolled up under the beam, and tied. */
export function furled(m: Mason) {
  const { z, post, front, back } = at,
    n = 8,
    Z = z + post + 0.24;
  tube(m, Array.from({ length: n + 1 }, (_, i): P => [mix(front + 0.25, back - 0.25, i / n), 4.42 - 0.05 * Math.sin((i / n) * Math.PI * 4), Z]), (t) => 0.17 + 0.03 * Math.sin(t * 25), { ...sack, tint: 0xe0d0a8 }, { n: 7 });
  for (const i of [1, 3, 5, 7]) tube(m, Array.from({ length: 9 }, (_, a): P => [mix(front + 0.25, back - 0.25, i / n), 4.43 + 0.24 * Math.sin((a / 8) * Math.PI * 2), Z - 0.07 + 0.32 * Math.cos((a / 8) * Math.PI * 2)]), 0.03, rope, { n: 4, caps: false });
}
/** What Wray does when it blows: canvas over the side the cage leaves by, laced to both posts, and a storm cone up where the whole Undercroft sees it. It comes down with the wind (#carder). */
export function shutForWind(m: Mason) {
  const { z, post, side, front, back } = at,
    S = z + post,
    top = 4.35,
    sheet = (u: number, v: number): P => [mix(front + 0.3, back - 0.3, u), mix(top, -0.35, v) - 0.12 * Math.sin(u * Math.PI) * (1 - v), S + 0.1 + 0.42 * Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.15) * Math.PI)];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) m.quad(sheet(i / 6, (j + 1) / 5), sheet((i + 1) / 6, (j + 1) / 5), sheet((i + 1) / 6, j / 5), sheet(i / 6, j / 5), { ...sack, tint: i % 2 ? 0xe8d8b0 : 0xdcc89c });
  for (let j = 0; j < 7; j++) for (const [X, u] of [[front + 0.12, 0], [back - 0.12, 1]] as const) m.bar([X, mix(top, -0.2, j / 6.4), S + 0.16], sheet(u, (j + 0.4) / 6.8), 0.028, deco(rope), 4);
  const X = 21.7,
    Z = z + side,
    red: Coat = { tex: 'cloth', tint: 0xc04a34, solid: false, cell: 99, double: true },
    ring = (y: number, R: number) => Array.from({ length: 11 }, (_, i): P => [X + Math.cos((i / 10) * Math.PI * 2) * R, y, Z + Math.sin((i / 10) * Math.PI * 2) * R]);
  m.bar([X, 3.27, Z], [X, 2.94, Z], 0.03, rope, 4);
  const rows = [ring(2.96, 0.03), ring(2.52, 0.24), ring(2.3, 0.33), ring(1.96, 0.5)];
  rows.slice(1).forEach((lo, j) => {
    for (let i = 0; i < 10; i++) m.quad(lo[i + 1], lo[i], rows[j][i], rows[j][i + 1], { ...red, tint: j === 1 ? 0xf0e4c8 : shade(0xc04a34, i % 2 ? 1 : 0.88) });
  });
  tube(m, ring(1.96, 0.5), 0.035, rope, { n: 4, caps: false });
}
