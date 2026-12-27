/**
 * The Heap: the inside of a rag bag. Its neck is tied high above, day comes down through it on to the hollow one wakes in, the low sun stands
 * behind the cloth in the south west like a lamp behind its shade, and somebody has been through the side of it with a pair of shears.
 * One family of old cloth everywhere, and one loud thing: the red patch beside the cut, which is the way out.
 */
import { blend } from './dress';
import { c, k, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { cuff } from './meet';
import { heapAt } from './opening';

const TAU = Math.PI * 2,
  smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
/** Half its width by height: full below, drawn together at the cord, and out again above it. */
const belly: [y: number, r: number][] = [[-0.2, 10.75], [6, 11], [11, 10.9], [14.5, 10.1], [17.5, 8.5], [20, 6.3], [22, 4.3], [23.4, 2.7], [24.2, 2.1], [25.2, 2.8], [26.2, 3.8], [27.4, 4.7]];
/** Where the neck is, over the floor: over the hollow the hero wakes in. */
const NECK = [-4.2, 1.6] as const,
  TIE = 24.2,
  /** The cut ends here, under the screw of the shears. */
  CUT = 18.4,
  /** The door is a little south of the middle, and so is the foot of the cut. */
  DOOR = 0.3;
const wide = (y: number) => {
    const i = Math.max(1, belly.findIndex((q) => q[0] >= y)),
      [[a, p], [b, q]] = [belly[i - 1], belly[i]];
    return c.mix(p, q, (y - a) / (b - a));
  },
  /** Half the width of the cut: a door's below, hanging open above it, then closing. */
  cut = (y: number) => (y > CUT ? 0 : y < 3.4 ? 1.7 : (1.7 + 2.3 * Math.sin(smooth(3.4, 18.4, y) * Math.PI)) * Math.max(0, 1 - (y - 3.4) / (CUT - 3.4)) ** 0.42);
/** A point of the cloth: `u` once round, from the south lip of the cut to the north one by way of the south; `off` metres into the room. */
export function cloth(u: number, y: number, off = 0): P {
  const deep = c.mix(0.003, 0.2, smooth(13, TIE, y)),
    r0 = wide(y),
    a0 = Math.asin(Math.min(1, cut(y) / r0)),
    a = a0 + (TAU - 2 * a0) * u,
    // Nothing full of rags is round: it bulges where they push, less towards the cut and the neck.
    lump = (Math.sin(a * 3 + 0.7 + y * 0.12) * 0.022 + Math.sin(a * 5 - y * 0.31) * 0.014) * (1 - smooth(15, 21, y)) * Math.sin(Math.PI * u) ** 0.5,
    // It hangs in folds from the cord.
    r = r0 * (1 + lump + Math.cos(a * 18 + Math.sin(a * 2) * 0.7) * deep) - off,
    // Drawn over towards its neck, but never out through the wall of the room.
    s = Math.min(smooth(9, TIE, y), Math.max(0, 11.3 - r0 * (1.03 + deep)) / -NECK[0]);
  return [NECK[0] * s + Math.cos(a) * r, y, NECK[1] * s + DOOR * (1 - smooth(10, 20, y)) * Math.max(0, Math.cos(a)) + Math.sin(a) * r];
}
const ROWS = [-0.2, 1.4, 3, 4.6, 6.2, 7.8, 9.4, 11, 12.6, 14.2, 15.6, 17, 18.4, 19.6, 20.8, 21.8, 22.8, 23.6, TIE, 25.2, 26.2, 27.4],
  /** The sun itself, seen through the cloth: how far round and how high. From the hollow it stands over the way out of it. */
  DISC = { a: 2.8, y: 8.4 },
  /** Oat, dust rose, and now and then a blue that has forgotten it. */
RAGS = [0xdcc8a2, 0xcdb48e, 0xc89c90, 0xe0d0b0, 0xc08e86, 0xd2bc9a, 0xb2aeb4, 0xd3aa9c, 0xc8b08c];
/** South west, where the sun stands: round the bag as `cloth` counts (0 east, a quarter south). */
const SUNWARD = 2.32;

/** How much of the sun comes through the cloth at a place on it. All that side of it shines a little, and round the sun it shines a great deal. */
function through(u: number, y: number) {
  const [x, , z] = cloth(u, y),
    a = Math.atan2(z, x),
    off = Math.hypot(Math.atan2(Math.sin(a - DISC.a), Math.cos(a - DISC.a)) * 9.5, (y - DISC.y) * 1.15);
  return Math.max(0, Math.cos(a - SUNWARD)) * smooth(0, 9, y) * (1 - smooth(18, 23, y)) * 0.3 + 1.9 * Math.exp(-((off / 2.1) ** 2)) + 0.75 * Math.exp(-((off / 4.6) ** 2)) + 0.5 * Math.exp(-((off / 10) ** 2));
}

function bag(m: Mason, r: ShapeKit) {
  const N = 120,
    PANELS = 15,
    rnd = c.chance(m, 3, 0, 7, 11),
    row = (j: number) => ROWS[Math.min(ROWS.length - 1, j)];
  // What is outside it is daylight, wherever one gets to see any. Not solid: the light comes in through it.
  const day = (tint: number, more: Coat = {}): Coat => ({ tex: 'plain', tint, glow: 1, cell: 99, solid: false, ...more });
  // Dimmer at the foot, where the next room begins.
  r.wall('e', day(0xc8904e, { solid: 'cloth', foot: 0.5, cell: 1 }), { from: 0, to: 3.4, reveal: { tex: 'rag', tint: 0x8c7462, solid: 'cloth' } });
  r.wall('e', day(0xffd48a, { solid: 'cloth', glow: 1.35, foot: 0.4, cell: 1.2 }), { from: 3.4, to: 13 });
  r.wall('e', day(0xffd48a, { solid: 'cloth', glow: 1.35 }), { from: 13 });
  for (const s of ['n', 's', 'w'] as const) r.wall(s, day(0xe8c08a));
  r.ceiling(day(0xfff0d0));
  // What stands out there, too bright to be more than a shape: the teeth of a comb.
  for (let i = 0; i < 8; i++) {
    const [z, top] = [-4.4 + i * 1.3, 15.5 + (i % 3) * 0.8];
    m.quad([11.34, 3.1, z], [11.34, 3.1, z + 0.72], [11.34, top, z + 0.5], [11.34, top, z + 0.22], day(0xe09a4c, { foot: 0.5, cell: 1.5 }));
  }

  // Its patches: tall panels, each pieced at its own heights, all of the same washed-out family.
  type Patch = { tint: number; tex: string; thin: number; du: number; dv: number; turn: boolean };
  const patches: Patch[] = [],
    of: number[][] = [];
  for (let p = 0; p < PANELS; p++) {
    of[p] = [];
    let left = 0;
    for (let j = 0; j < ROWS.length - 1; j++) {
      if (left-- <= 0) {
        patches.push({ tint: c.shade(c.pick(rnd, RAGS), 0.92 + rnd() * 0.14), tex: 'rag', thin: 0.55 + rnd() * 0.45, du: Math.floor(rnd() * 8) / 8, dv: rnd(), turn: rnd() < 0.3 });
        left = 1 + Math.floor(rnd() * 3);
      }
      of[p][j] = patches.length - 1;
    }
  }
  // The loud one, and the one it was sewn to: beside the cut, on the south, over one's head as one walks out.
  const loud: Patch = { tint: 0xffffff, tex: 'turkey', thin: 1, du: 0.1, dv: 0.2, turn: false },
    blue: Patch = { tint: 0x4a6f9c, tex: 'rag', thin: 1, du: 0.3, dv: 0.5, turn: true };
  patches.push(loud, blue);
  for (let j = 2; j < 6; j++) of[0][j] = patches.length - 2;
  for (let j = 6; j < 8; j++) of[0][j] = patches.length - 1;

  // Twice as many courses as seams, so that light can die away across it.
  for (let h = 0; h < (ROWS.length - 1) * 2; h++)
    for (let i = 0; i < N; i++) {
      const j = (h >> 1) + 1,
        half = (ROWS[j - 1] + ROWS[j]) / 2,
        [y0, y1] = h % 2 ? [half, ROWS[j]] : [ROWS[j - 1], half],
        [u0, u1] = [i / N, (i + 1) / N],
        p = patches[of[Math.floor((i / N) * PANELS)][j - 1]],
        sun = through((u0 + u1) / 2, (y0 + y1) / 2),
        neck = smooth(19, TIE, y0) * 0.62,
        // Day gets in round the lips of the cut, and dies away along the cloth.
        lip = Math.exp(-((((Math.min(u0 + u1, 2 - u0 - u1) / 2) * TAU * 10.9) / 3) ** 2)) * smooth(1, 6, y0) * (1 - smooth(15, 20, y0)) * 0.42,
        // Two thicknesses of cloth where it is folded in on itself.
        fold = 1 - (0.5 + 0.5 * Math.cos(((u0 + u1) / 2) * TAU * 18 + Math.sin(((u0 + u1) / 2) * TAU * 2) * 0.7)) * smooth(13, 20, y0) * 0.5,
        lit = (sun * (0.35 + 0.65 * p.thin) + neck + lip) * fold,
        glow = p === loud ? 1.15 : p === blue ? 0.45 : lit,
        uv = (u: number, y: number): [number, number] => {
          const [s, t] = [u * 23 + p.du, y / 3 + p.dv];
          return p.turn ? [t, -s] : [s, t];
        };
      m.quad(cloth(u0, y0), cloth(u1, y0), cloth(u1, y1), cloth(u0, y1), { tex: p.tex, tint: p === loud || p === blue ? p.tint : c.shade(blend(p.tint, 0xffa246, Math.min(0.9, lit * 1.1)), fold), glow, solid: 'cloth', cell: 99 }, [uv(u0, y0), uv(u1, y0), uv(u1, y1), uv(u0, y1)]);
    }

  // Its seams: thread as thick as a wrist, the colour of the cloth it was meant to match. A run of it here and there, the rest has sunk in.
  const thread = c.deco({ tex: 'twist', tint: 0xb9a482 }),
    bright = c.deco({ tex: 'twist', tint: 0xf4e8cc }),
    stitch = (u: number, y: number, up: number, along: number, own: Coat, q = 0.04) => {
      const w = along / 2 / (TAU * wide(y)),
        // With the sun behind it a thread is dark, but not black.
        coat = own === bright ? own : { ...own, glow: Math.min(0.5, through(u, y) * 0.55) };
      m.bar(cloth(u - w, y - up / 2, 0.05), cloth(u + w, y + up / 2, 0.05), q, coat, 4);
    };
  for (let p = 1; p < PANELS; p++) for (let y = 1 + (p % 3) * 0.3; y < 20; y += 1.1) if ((p === 1 && y < 11.4) || Math.sin(p * 5.1 + y * 0.42) > 0.15) stitch(p / PANELS, y, 0.2, 0.5, p === 1 && y > 2.8 && y < 12.6 ? bright : thread);
  for (let p = 0; p < PANELS; p++)
    for (let j = 1; j < ROWS.length - 5; j++) {
      if (of[p][j] === of[p][j - 1]) continue;
      const near = p === 0 && j >= 2 && j <= 8;
      if (!near && rnd() < 0.45) continue;
      for (let q = 0; q < 7; q++) if (near || rnd() < 0.8) stitch((p + (q + 0.5) / 7) / PANELS, row(j), 0.42, 0.08, near ? bright : thread);
    }
  // The cloth is turned out along the cut and sewn down outside, so that nobody slips behind it on the way out.
  for (const u of [0.0001, 0.9999])
    for (const [y0, y1] of [[-0.2, 1.7], [1.7, 3.4], [3.4, 6], [6, 9], [9, 12], [12, 15.5]]) {
      const [a, b] = [cloth(u, y0), cloth(u, y1)],
        out = (p: P): P => [11.75, p[1], p[2]],
        q: [P, P, P, P] = u < 0.5 ? [a, out(a), out(b), b] : [out(a), a, b, out(b)];
      m.quad(...q, { tex: 'rag', tint: 0xb09470, glow: 0.35 + 0.3 * smooth(1, 6, y0), solid: 'cloth', double: true, cell: 99 }, [[0, y0 / 3], [0.3, y0 / 3], [0.3, y1 / 3], [0, y1 / 3]]);
    }
  // The lips of the cut, frayed.
  for (const u of [0.0001, 0.9999]) {
    c.tube(m, [0, 2, 3.4, 5, 7, 9, 11, 13, 15, 17, CUT].map((y) => cloth(u, y, 0.03)), 0.09, c.deco({ tex: 'twist', tint: 0xd9c096 }), { n: 5 });
    for (let y = 3.9; y < 16; y += 0.55) {
      const p = cloth(u, y, 0.02);
      m.bar(p, [p[0] - 0.1, p[1] - 0.35 - rnd() * 0.7, p[2] + (u < 0.5 ? -1 : 1) * (0.15 + rnd() * 0.5)], 0.022, thread, 3);
    }
  }
  // The way out is hemmed all round with what was cut away, and the lips are laced down to the hem, or it would have torn on.
  const out = r.doors['th-1'];
  onWall(r, m, 'e', () =>
    m.at(out.at[2], 0, 0.03, 0, () => {
      cuff(m, out.wide - 0.04, out.high - 0.03, 0.62, (_, y) => [blend(0xb88e64, 0xe8b878, smooth(1.2, 3.4, y)), 0.3 + 0.35 * smooth(1.2, 3.4, y)], { tex: 'rag', glow: 0.4 }, { stitch: 0xe8d8b4, fat: 0.27, n: 28, folds: 11, over: 1.4 });
      for (const s of [-1, 1])
        for (const [y, x, up] of [[3.55, 0.92, 0.18], [4.35, 0.66, 0.24], [5.2, 0.4, 0.3]]) {
          const lip = cloth(s < 0 ? 0.9999 : 0.0001, y, 0.06),
            a: P = [lip[2] - out.at[2], y, 11.4 - lip[0]],
            b: P = [s * x * (out.wide / 2), out.high + up, 0.2];
          c.tube(m, [a, c.mixP(a, b, 0.5), b], 0.045, c.deco({ tex: 'twist', tint: 0xe0cca0, glow: 0.3 }), { n: 4 });
        }
    }),
  );
  // The cord round its neck, and the two ends of it, which don't come down far enough.
  const [X, Z] = NECK,
    cord = c.deco({ tex: 'twist', tint: 0xa88468 });
  c.tube(m, c.ring(X, TIE - 0.2, Z, 1.85, { turns: 2, rise: 0.5, n: 40 }), 0.24, cord, { n: 6 });
  for (const [dx, dz, low] of [[1.6, 1.2, 16.6], [1.1, 1.9, 18.4]]) {
    c.tube(m, [[X + dx, TIE, Z + dz], [X + dx * 1.1, 21, Z + dz * 1.1], [X + dx * 0.9, low, Z + dz]], 0.16, cord, { n: 6 });
    k.fray(m, [X + dx * 0.9, low + 0.1, Z + dz], 0.9, 1.6, 0xb8977a);
  }
}

/** One blade: planted at `foot`, its cutting edge straight up to the screw, its back turned away to `side` along z. */
function blade(m: Mason, foot: P, screw: P, side: -1 | 1, o: { most?: number; past?: number; tint?: number; solid?: boolean } = {}) {
  const tint = o.tint ?? 0xe6eef2,
    steel: Coat = { tex: 'shear', tint, glow: 0.24, solid: o.solid === false ? false : 'metal', cell: 99 },
    edge: Coat = { ...steel, tint: c.shade(tint, 1.25), glow: 0.95 },
    L = c.dist(foot, screw),
    d = screw.map((v, i) => (v - foot[i]) / L),
    // Away from the way through, square to its length.
    along = side * d[2],
    out0 = [-d[0] * along, -d[1] * along, side - d[2] * along],
    ol = Math.hypot(...out0),
    out = out0.map((v) => v / ol),
    n = [d[1] * out[2] - d[2] * out[1], d[2] * out[0] - d[0] * out[2], d[0] * out[1] - d[1] * out[0]],
    at = (t: number, w: number, h: number) => [0, 1, 2].map((i) => foot[i] + d[i] * L * t + out[i] * w + n[i] * h) as unknown as P,
    most = o.most ?? 3.1,
    // From a point, bellied like a leaf, in again to the shank.
    W = (t: number) => 0.1 + most * Math.sin(Math.min(1, t / 0.8) * 1.5708) ** 0.75 * (t > 0.8 ? 1 - smooth(0.8, 1.05, t) * 0.62 : 1),
    past = o.past ?? 1.12,
    ts = Array.from({ length: 19 }, (_, i) => (i / 18) * past),
    thick = 0.16;
  for (let i = 1; i < ts.length; i++) {
    const [a, b] = [ts[i - 1], ts[i]],
      [wa, wb] = [W(a), W(b)],
      // The hollow grind: a bright bevel a hand wide along the edge, then the flat.
      [ba, bb] = [Math.min(0.5, wa * 0.3), Math.min(0.5, wb * 0.3)],
      uv = (t: number, w: number): [number, number] => [w / 2, (t * L) / 4];
    for (const s of [-1, 1]) {
      const h = s * thick,
        face = (w0: number, w1: number, w2: number, w3: number, h0: number, h1: number, coat: Coat) => {
          // w0,w1 at a from the edge out; w2,w3 at b.
          const q: [P, [number, number]][] = [[at(a, w0, h0), uv(a, w0)], [at(a, w1, h1), uv(a, w1)], [at(b, w3, h1), uv(b, w3)], [at(b, w2, h0), uv(b, w2)]];
          if (s * side < 0) q.reverse();
          if (s * side < 0) q.unshift(q.pop()!);
          m.quad(q[0][0], q[1][0], q[2][0], q[3][0], coat, [q[0][1], q[1][1], q[2][1], q[3][1]]);
        };
      face(0, ba, 0, bb, 0, h, edge);
      face(ba, wa, bb, wb, h, h * 0.8, steel);
    }
    const spine: [P, P, P, P] = side > 0 ? [at(a, wa, thick * 0.8), at(b, wb, thick * 0.8), at(b, wb, -thick * 0.8), at(a, wa, -thick * 0.8)] : [at(b, wb, thick * 0.8), at(a, wa, thick * 0.8), at(a, wa, -thick * 0.8), at(b, wb, -thick * 0.8)];
    m.quad(...spine, { ...steel, tint: c.shade(tint, 0.8) });
  }
}

const GRID = 46,
  SIDE = 22.6 / GRID;
/** The heap as it is drawn: its corners are half a metre apart, and what lies on it lies on those. */
function laid(x: number, z: number) {
  const [u, v] = [(x + 11.3) / SIDE, (z + 11.3) / SIDE],
    [i, j] = [Math.floor(u), Math.floor(v)],
    [s, t] = [u - i, v - j],
    h = (a: number, b: number) => heapAt(-11.3 + a * SIDE, -11.3 + b * SIDE),
    [nw, ne, sw, se] = [h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)];
  // Along the same diagonal as `mound` folds it.
  if (Math.abs(sw - ne) <= Math.abs(se - nw)) return s + t < 1 ? nw + (ne - nw) * s + (sw - nw) * t : se + (sw - se) * (1 - s) + (ne - se) * (1 - t);
  return s > t ? nw + (ne - nw) * s + (se - ne) * t : nw + (se - sw) * s + (sw - nw) * t;
}
/** The ones that make the first picture, put where it wants them: x, z, how long, how wide, turned, which, how high up the pile. They lead out along the trench. */
type Rag = [x: number, z: number, long: number, wide: number, turn: number, tint: number, up: number];
const LAID: Rag[] = [
  [-3.4, 1.5, 3, 2, 0.15, 0xb9b4bc, 0.02],
  [-1.7, 3.3, 2.6, 2.3, -0.5, 0xd8bf98, 0.031],
  [-4.7, 3.2, 3.2, 2.2, 0.3, 0xdcc8a4, 0.042],
  [-6, 1.9, 2.7, 2, -0.25, 0xd4968c, 0.053],
  [-7.9, 1.7, 2.3, 1.9, 0.35, 0xdcc8a4, 0.042],
  [-8.9, -0.3, 2.1, 2.2, 0.1, 0xc88e88, 0.053],
];
/** Rags thrown on the heap, clear of it hems and all, for what is under it gets no light; each lying the way the ground does and tucked in at its hem, soft in the middle. Nothing to walk on: a foot goes into them. */
function rags(m: Mason) {
  const rnd = c.chance(m, 9, 1, 4, 5),
    [NU, NV] = [8, 6];
  const all: Rag[] = [];
  for (let gz = -9.6; gz <= 9.7; gz += 1.55) for (let gx = -9.6; gx <= 9.7; gx += 1.55) all.push([gx + (rnd() - 0.5) * 1.5, gz + (rnd() - 0.5) * 1.3, 2.2 + rnd() * 1.9, 1.7 + rnd() * 1.3, rnd() * TAU, c.shade(c.pick(rnd, RAGS), 0.66 + rnd() * 0.24), 0.01 + (all.length % 11) * 0.0125]);
  for (const rag of [...all, ...LAID]) {
    const [x, z, w, h, turn, tint, up] = rag;
    const [wob, du, dv] = [rnd() * 9, rnd(), rnd()],
      flat = LAID.includes(rag);
    if (Math.hypot(x, z) > 10 - w / 2 || (!flat && LAID.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.7))) continue;
    // Laid out by the length of the cloth and not of the floor under it, or it would be stretched on every slope.
    const walk = (a: number, b: number): [number, number] => {
      let [px, pz] = [x, z];
      for (let i = 0; i < 3; i++) {
        const e = 0.25,
          sx = (heapAt(px + e, pz) - heapAt(px - e, pz)) / (2 * e),
          sz = (heapAt(px, pz + e) - heapAt(px, pz - e)) / (2 * e),
          g = Math.hypot(sx, sz) || 1,
          dx = (Math.cos(turn) * a + Math.sin(turn) * b) / 3,
          dz = (Math.cos(turn) * b - Math.sin(turn) * a) / 3,
          less = ((dx * sx + dz * sz) / g) * (1 - 1 / Math.sqrt(1 + g * g));
        px += dx - (sx / g) * less;
        pz += dz - (sz / g) * less;
      }
      return [px, pz];
    };
    const top = Array.from({ length: NV + 1 }, (_, j) =>
      Array.from({ length: NU + 1 }, (_, i): P => {
        const [u, v] = [(i / NU) * 2 - 1, (j / NV) * 2 - 1],
          // Corners pulled in: nothing torn off by hand is square.
          q = 1 - 0.13 * u * u * v * v + Math.sin(i * 2.3 + j * 1.7 + wob) * 0.025,
          [px, pz] = walk((u * w * q) / 2, (v * h * q) / 2),
          in_ = Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) * 3.2),
          // Folded where the one under it is, so that no two of them come through each other.
          fold = Math.sin(px * 1.9 + pz * 0.7 + Math.sin(pz * 1.5) * 1.4) + 0.6 * Math.sin(pz * 2.3 - px * 0.8);
        // Where one lies and gets up again they lie flat: what stands there stands on them, and not up to its knees in them.
        return [px, laid(px, pz) + up + (flat ? 0.014 + (fold + in_) * 0.01 : 0.05 + fold * 0.024 + in_ * 0.025), pz];
      }),
    );
    // Over the lip of something it would be torn to ribbons: there the heap is bare.
    if (!top.every((q, j) => q.every((p, i) => (!i || Math.abs(c.dist(p, q[i - 1]) / (w / NU) - 1) < 0.5) && (!j || Math.abs(c.dist(p, top[j - 1][i]) / (h / NV) - 1) < 0.5)))) continue;
    const uv = (a: number, b: number): [number, number] => [du + (a * w) / NU / 3, dv - (b * h) / NV / 3];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) m.quad(top[j + 1][i], top[j + 1][i + 1], top[j][i + 1], top[j][i], { tex: 'rag', tint, solid: false, cell: 99 }, [uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j), uv(i, j)]);
  }
}
/** The heap itself: strips and ends, painted from whichever side each piece of it faces, so that no slope is a smear. */
function mound(m: Mason) {
  const N = GRID,
    S = SIDE,
    at = (i: number, j: number): P => {
      const [x, z] = [-11.3 + i * S, -11.3 + j * S];
      return [x, heapAt(x, z), z];
    },
    coat: Coat = { tex: 'ragend', tint: 0x9c877c, solid: 'cloth', cell: 99 },
    tri = (a: P, b: P, d: P) => {
      const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        nx = Math.abs(uy * vz - uz * vy),
        ny = Math.abs(uz * vx - ux * vz) * 1.15,
        nz = Math.abs(ux * vy - uy * vx),
        uv = (p: P): [number, number] => (ny >= nx && ny >= nz ? [p[0] / 3, -p[2] / 3] : nx > nz ? [p[2] / 3, p[1] / 3] : [p[0] / 3, p[1] / 3]);
      m.quad(a, b, d, d, coat, [uv(a), uv(b), uv(d), uv(d)]);
    };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = -11.3 + (i + 0.5) * S,
        z = -11.3 + (j + 0.5) * S;
      if (Math.hypot(x, z) > 11.9) continue;
      const [a, b, e, g] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)];
      if (Math.abs(a[1] - e[1]) <= Math.abs(b[1] - g[1])) tri(a, b, e), tri(a, e, g);
      else tri(a, b, g), tri(b, e, g);
    }
}

/** The room itself. */
export function bagged(m: Mason, r: ShapeKit) {
  r.floor({ tex: 'ragend', tint: 0x8f7c68, solid: 'cloth', cell: 3 });
  bag(m, r);
  mound(m);
  rags(m);
  // What lies across the way: over the first thing one has to be over.
  k.cord(m, [-10.7, heapAt(-10.4, -2.6) + 0.2, -2.7], [-6.6, heapAt(-7.6, -1.9) + 0.25, -1.6], { r: 0.42, sag: 0.1, solid: true, tint: 0xb08a7c });
  // The shears stand in their cut: the point of one blade in the heap, its edge along the lip, the screw where the cut ends. The other is outside.
  const screw = cloth(0.0001, CUT + 0.3, 0.35),
    foot: P = [9.6, heapAt(9.6, -3.1) - 0.6, -3.1];
  blade(m, foot, [screw[0], screw[1], -0.35], -1, { most: 2.3 });
  c.tube(m, [[screw[0] + 0.5, screw[1], -0.6], [screw[0] - 0.5, screw[1] - 0.2, -0.6]], 0.5, { tex: 'shear', tint: 0xd8a868, solid: false }, { n: 10, caps: true });

  /* The light, in the order one would miss it. */
  // The sun, behind the cloth: a lamp for the disc and one to each side, and the heap has a sunny side.
  m.lamp(Math.cos(DISC.a) * 7.6, DISC.y, Math.sin(DISC.a) * 7.6, 0xffa85c, 24, 1.1);
  // What little the shade has of its own, cold, on the far side of the ridge.
  m.lamp(-4, 15, -7, 0xaea0dc, 22, 2.6);
  for (const [a, y, power] of [[SUNWARD - 0.75, 11.5, 0.45], [SUNWARD + 0.95, 10, 0.45]]) m.lamp(Math.cos(a) * 7.4, y, Math.sin(a) * 7.4, 0xffc286, 15, power);
  // The day through the mouth. It stands far above, so that the neck cuts it to a shaft and it lands as a pool. `far`: not for anything that moves.
  // Three of them close together, so that its edge is soft.
  for (const [x, z] of [[-3, 0.3], [-1, 0.6], [-2.1, 2.2]]) m.lamp(x, 62, z, 0xffeccc, 160, 5.5);
  // The day through the cut, along the slope.
  for (const [y, power, reach] of [[2.4, 1, 17], [6.5, 1.5, 17], [14.5, 4.2, 25]]) m.lamp(11.25, y, DOOR, 0xffe0ae, reach, power);
}
