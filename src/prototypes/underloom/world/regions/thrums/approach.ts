/**
 * The end of the Toll Road. The shuttle came to rest across the great beam the road runs on, and on the beam the town has built up against her
 * side: a bridgehead of stone. The stairs climb it between two walls, an arch joins it to the yard's wall in the north, three brackets out of the
 * beam's flank carry what hangs over in the south, and the gate is a porch in it as deep as a house, with the watch's room on top.
 * Everything in the room's own metres: the beam is z -9..1 with its top at y 4, the town's deck at y 10 from x 40 on.
 */
import { c, dark, k, oak, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { handrail } from './tollwork';
import { festoon, perched, verge } from './dress';

const trim: Coat = { ...dark, solid: false },
  stone: Coat = { tex: 'stone', tint: 0xe2b98c, solid: 'stone', uv: 3, cell: 2.2 },
  old: Coat = { ...stone, tint: 0xb48c70, foot: 0.45, cell: 3 },
  cap: Coat = { tex: 'slab', tint: 0xc9a67c, solid: 'stone', cell: 2, uv: 3 },
  RED = 0x9e3e30,
  /** What the red of the road's cloth has come to where people walk, and the hem it had. */
  WORN = 0xc09a78,
  HEM = 0xc9b083,
  AMBER = 0xffa648;

/** Beside the road, not in it: a cleat bolted to the edging of the great beam for a post to stand on, and an iron round the post and back to the edging. `side`: 1 south, -1 north. */
export const EDGE = 4.62 + 0.345;
export function stirrup(m: Mason, x: number, side: number, w: number) {
  const iron = c.deco({ tex: 'iron', tint: 0x736755 }),
    z = (out: number) => -4 + side * (EDGE + out);
  m.box(x, 2.85, z(w * 0.55), w + 0.34, 0.28, w * 1.1 + 0.12, c.deco(trim));
  c.beam(m, [x, 2.9, z(w * 0.9)], [x, 2.36, z(-0.1)], w * 0.8, 0.2, c.deco(trim));
  for (const y of [3.36, 3.94]) {
    m.box(x, y, z(0.02), w + 0.62, 0.12, 0.05, iron);
    m.box(x, y, z(w / 2 + 0.02), w + 0.07, 0.12, w + 0.09, iron);
    for (const s of [-1, 1]) m.box(x + s * (w / 2 + 0.2), y + 0.03, z(0.06), 0.06, 0.06, 0.05, { ...iron, tint: 0xa89a80 });
  }
}

/* ---------- the stairs ---------- */
const FOOT: P = [26, 4.5, -4],
  HEAD: P = [37, 10, 0.3],
  STEPS = 18,
  /** From the middle of the stairs to the inner face of the wall beside them, and how thick that is. */
  HALF = 3.5,
  THICK = 0.8,
  slant = (HEAD[2] - FOOT[2]) / (HEAD[0] - FOOT[0]),
  middle = (x: number) => FOOT[2] + (x - FOOT[0]) * slant,
  climb = (x: number) => Math.min(HEAD[1], FOOT[1] + Math.max(0, (x - FOOT[0]) / (HEAD[0] - FOOT[0])) * (HEAD[1] - FOOT[1]));

/** A lantern on a wall or a pier, its foot at (x, y, z): what lights the way up. */
function lantern(m: Mason, r: ShapeKit, x: number, y: number, z: number, s = 1, lamp = 0) {
  const iron = c.deco({ tex: 'iron', tint: 0x5a4a3c });
  c.turned(m, x, y, z, [[0, 0.26 * s], [0.1 * s, 0.26 * s], [0.18 * s, 0.09 * s], [0.42 * s, 0.09 * s], [0.5 * s, 0.24 * s]], 8, iron);
  c.turned(m, x, y + 0.5 * s, z, [[0, 0.2 * s], [0.12 * s, 0.29 * s], [0.5 * s, 0.29 * s], [0.62 * s, 0.2 * s]], 8, { tex: 'plain', tint: AMBER, glow: 0.95, solid: false, cell: 99 }, { caps: false });
  c.turned(m, x, y + 1.1 * s, z, [[0, 0.38 * s], [0.08 * s, 0.38 * s], [0.34 * s, 0.1 * s], [0.5 * s, 0.05 * s]], 8, iron);
  r.halo(x, y + 0.8 * s, z, AMBER, 4 * s, 0.4, 0.1);
  m.clip(x, y, z, 0.6 * s, 1.3 * s, 0.6 * s, 'metal');
  if (lamp) m.lamp(x, y + 0.9 * s, z, AMBER, lamp, 1.5);
}

/** The top of a wall from a to b, w wide: laid in single stones, rounded where hands and weather go, no two quite level, and here and there a corner gone. */
function coping(m: Mason, a: P, b: P, w: number, o: { each?: number; h?: number; tint?: number } = {}) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
    [sx, sz] = [-(b[2] - a[2]) / long, (b[0] - a[0]) / long],
    n = Math.max(1, Math.round(long / (o.each ?? 1.15))),
    r = c.chance(m, ...a, 17),
    W = w / 2 + 0.13,
    H = o.h ?? 0.2,
    at = (t: number, u: number, v: number): P => {
      const q = c.mixP(a, b, t);
      return [q[0] + sx * u, q[1] + v, q[2] + sz * u];
    };
  // Mortar, a finger lower than the stones.
  m.quad(at(0, W - 0.08, H * 0.7), at(1, W - 0.08, H * 0.7), at(1, 0.08 - W, H * 0.7), at(0, 0.08 - W, H * 0.7), { ...cap, tint: 0x6e5a48, solid: false });
  for (let i = 0; i < n; i++) {
    const g = 0.014 / (long / n),
      [t0, t1] = [(i + g) / n, (i + 1 - g) / n],
      k = H * (0.94 + r() * 0.16),
      chip = r(),
      coat: Coat = { ...cap, tint: c.shade(o.tint ?? cap.tint!, 0.86 + r() * 0.22), cell: 9 },
      ring = (t: number, off: number): P[] => [[W, -0.02], [W, k * 0.5], [W - 0.05, k * 0.84 - off], [W - 0.17 - off, k], [0.17 - W, k], [0.05 - W, k * 0.84], [-W, k * 0.5], [-W, -0.02]].map(([u, v]) => at(t, u, v)),
      [p, q] = [ring(t0, chip < 0.16 ? 0.09 : 0), ring(t1, chip > 0.86 ? 0.1 : 0)];
    for (let j = 1; j < p.length; j++) m.quad(p[j - 1], q[j - 1], q[j], p[j], coat);
  }
}
/** What lies on a pier. */
function capstone(m: Mason, x: number, y: number, z: number, w: number, h = 0.26) {
  const R = (w / 2) * Math.SQRT2;
  c.turned(m, x, y, z, [[0, R * 0.94], [h * 0.12, R], [h * 0.55, R], [h * 0.85, R * 0.95], [h, R * 0.86]], 4, cap, { turn: Math.PI / 4, caps: 'top' });
}
/** The red cloth over a row of points: [x, y] along it. Its middle has been walked pale, its edges are bleached, and its hem was once white. `z` is where its middle runs. */
function carpet(m: Mason, pts: [x: number, y: number, nose?: boolean][], z: (x: number) => number) {
  const rows = [1.44, 1.27, 0.95, 0.6, 0.25, -0.15, -0.55, -0.95, -1.27, -1.44],
    blend = (a: number, b: number, t: number) => [16, 8, 0].reduce((s, k) => (s << 8) | Math.round(c.mix((a >> k) & 255, (b >> k) & 255, t)), 0),
    // Red where nobody treads; paler towards the middle, never twice alike, and palest where a foot comes down on an edge; and the sun has had the hems.
    hue = (x: number, u: number, nose = false) => {
      const walked = Math.max(0, 1 - ((u - 0.2 * Math.sin(x * 0.9)) / 0.95) ** 2) * (0.62 + 0.16 * Math.sin(x * 2.7 + 1) + (nose ? 0.3 : 0));
      return c.shade(blend(blend(RED, 0x8a5448, Math.max(0, Math.abs(u) - 0.9) * 2.2), WORN, Math.min(0.92, walked)), 0.95 + 0.06 * Math.sin(x * 5 + u * 3));
    };
  for (let i = 1; i < pts.length; i++) {
    const [[x0, y0, n0], [x1, y1, n1]] = [pts[i - 1], pts[i]],
      wob = (x: number, u: number) => z(x) + u * (1 + 0.018 * Math.sin(x * 2.3 + u)) + (Math.abs(u) < 1 ? 0.07 * Math.sin(x * 1.7 + u * 3) : 0);
    for (let j = 1; j < rows.length; j++) {
      const [u0, u1] = [rows[j - 1], rows[j]];
      m.quad([x0, y0, wob(x0, u0)], [x1, y1, wob(x1, u0)], [x1, y1, wob(x1, u1)], [x0, y0, wob(x0, u1)], { tex: 'roving', tint: Math.abs(u0 + u1) > 2.6 ? HEM : 0xffffff, solid: false, cell: 9, uv: 1.8 }, undefined, Math.abs(u0 + u1) > 2.6 ? undefined : { tint: [hue(x0, u0, n0), hue(x1, u0, n1), hue(x1, u1, n1), hue(x0, u1, n0)] });
    }
  }
}

function stairs(m: Mason, r: ShapeKit) {
  const X = (i: number) => c.mix(FOOT[0], HEAD[0], i / STEPS),
    Y = (i: number) => c.mix(FOOT[1], HEAD[1], (i + 0.93) / STEPS),
    run = X(1) - X(0);
  for (let i = 0; i < STEPS; i++) {
    const x = X(i + 0.5),
      worn = c.shade(cap.tint!, 0.9 + ((i * 5) % 4) * 0.06);
    m.box(x + 0.1, Y(i) - 0.75, middle(x), run + 0.2, 0.75, HALF * 2 + 0.3, { ...stone, tint: c.shade(stone.tint!, 0.74 + ((i * 3) % 4) * 0.03), uv: 2.4 }, 'ebns', { ...cap, tint: worn, cell: 1.2 });
  }
  // The town's own cloth lies down the middle of it and a little way out on to the road, to where it has frayed.
  const pts: [number, number, boolean?][] = [[FOOT[0] - 1.25, 4.6], [FOOT[0] - 0.5, 4.62], [FOOT[0] - 0.07, 4.62]];
  for (let i = 0; i < STEPS; i++) pts.push([X(i) - 0.05, Y(i) - 0.035], [X(i) - 0.012, Y(i) + 0.034, true], [X(i + 1) - 0.05, Y(i) + 0.024]);
  pts.push([HEAD[0], HEAD[1] + 0.045], [39.9, HEAD[1] + 0.045]);
  carpet(m, pts, (x) => middle(Math.min(x, HEAD[0])));
  for (let i = 0; i < 15; i++) {
    const z = middle(FOOT[0] - 1.25) + (i / 14 - 0.5) * 2.7,
      l = 0.25 + ((i * 7) % 5) * 0.11;
    c.tube(m, [[FOOT[0] - 1.2, 4.61, z], [FOOT[0] - 1.25 - l * 0.6, 4.6, z + 0.04 * ((i % 3) - 1)], [FOOT[0] - 1.25 - l, 4.585, z + 0.12 * ((i % 3) - 1)]], 0.022, c.deco({ tex: 'twist', tint: i % 4 ? RED : HEM }), { n: 4 });
  }
  // One tread has been mended, by somebody with nothing red in the house.
  {
    const i = 6,
      [x0, y, z] = [X(i), Y(i), middle(X(i)) - 0.35],
      patch: Coat = { tex: 'roving', tint: 0x7d93a0, solid: false, cell: 9, uv: 1.4 },
      line = [[-0.07, -0.25], [-0.072, -0.03], [-0.02, 0.052], [0.5, 0.043]],
      p = ([x, h]: number[], u: number): P => [x0 + x, y + h, z + u + x * 0.2];
    for (let j = 1; j < line.length; j++) m.quad(p(line[j - 1], 0.5), p(line[j], 0.5), p(line[j], -0.42), p(line[j - 1], -0.42), patch);
    for (let e = 0.03; e < 0.5; e += 0.075) for (const u of [0.5, -0.42]) m.box(x0 + e, y + 0.042, z + u + e * 0.2, 0.016, 0.014, 0.09, c.deco({ tex: 'roving', tint: 0xd8c49c }), 'b');
  }
  // The walls. Each is one piece from the foot to the porch; its outer face goes down to the beam, or to the brackets.
  for (const s of [-1, 1]) {
    const N = 6,
      A = FOOT[0] - 0.5,
      B = 36.6,
      top = (x: number) => climb(x) + 0.95,
      foot = (x: number) => (s > 0 && middle(x) + HALF + THICK > 1 ? 2.9 : 4),
      wall: Coat = { ...stone, tint: 0xd6ab80, uv: 2.6 },
      piers = [[FOOT[0] - 0.4, 0.95, 0.95, 0.55, 0.5], [29.7, 1, 1.2, 0.3, 0.72], [33.3, 1, 1.2, 0.3, 0.72]] as const;
    for (let i = 0; i < N; i++) {
      const [x0, x1] = [c.mix(A, B, i / N), c.mix(A, B, (i + 1) / N)],
        at = (x: number, y: number, out: number): P => [x, y, middle(x) + s * (HALF + out)],
        turn = <T,>(q: [T, T, T, T]): [T, T, T, T] => (s > 0 ? q : [q[1], q[0], q[3], q[2]]);
      m.quad(...turn([at(x0, foot(x0), THICK), at(x1, foot(x1), THICK), at(x1, top(x1), THICK), at(x0, top(x0), THICK)]), wall);
      m.quad(...turn([at(x1, climb(x1) - 0.6, 0), at(x0, climb(x0) - 0.6, 0), at(x0, top(x0), 0), at(x1, top(x1), 0)]), wall);
    }
    const on = (x: number): P => [x, top(x), middle(x) + s * (HALF + THICK / 2)];
    for (const [x0, x1] of [[piers[0][0] + 0.4, 29.3], [30.1, 32.9], [33.7, B]]) {
      coping(m, on(x0), on(x1), THICK);
      handrail(m, on(x0), on(x1), s);
    }
    // Piers in it, set out from the stairs, with the lamps.
    for (const [x, w, h, out, size] of piers) {
      const z = middle(x) + s * (HALF + THICK / 2 + out),
        y0 = foot(x) - (foot(x) < 4 ? 0.3 : 0),
        y1 = climb(x) + h;
      m.box(x, y0, z, w, y1 - y0, w, stone, 'b');
      capstone(m, x, y1, z, w + 0.3);
      lantern(m, r, x, y1 + 0.25, z, size, x < 28 ? 9 : 0);
    }
  }
}

/** Out of the beam's flank up to the foot of a wall that stands `out` beyond it: a quarter of an arch, `w` thick. */
function bracket(m: Mason, x: number, w: number, out: number, top: number, low: number) {
  const n = 5,
    p = (i: number): [z: number, y: number] => [1 + out * (1 - Math.cos((i / n) * Math.PI * 0.5)), low + (top - low) * Math.sin((i / n) * Math.PI * 0.5)];
  for (let i = 0; i < n; i++) {
    const [[z0, y0], [z1, y1]] = [p(i), p(i + 1)];
    m.quad([x - w / 2, y0, z0], [x + w / 2, y0, z0], [x + w / 2, y1, z1], [x - w / 2, y1, z1], old);
    m.quad([x + w / 2, y0, z0], [x + w / 2, y0, 0.9], [x + w / 2, y1, 0.9], [x + w / 2, y1, z1], old);
    m.quad([x - w / 2, y0, 0.9], [x - w / 2, y0, z0], [x - w / 2, y1, z1], [x - w / 2, y1, 0.9], old);
  }
  m.box(x, low - 0.5, 1.15, w + 0.3, 0.55, 0.5, { ...old, foot: 0 }, 'n');
}

/* ---------- the porch ---------- */
function porch(m: Mason, r: ShapeKit) {
  const [X, Z, D] = [38.4, HEAD[2], 2.965],
    slate: Coat = { tex: 'wetwood', tint: 0x4c6f78, solid: 'wood', cell: 2 };
  // What it stands on: the landing, and under that the mass of the bridgehead with its foot on the beam.
  m.box(38.3, 9.4, Z, 3.6, 0.6, 9.5, { ...stone, tint: 0xc8a07c }, 'b', { ...cap, tint: 0xc0a47c, cell: 1.2 });
  m.box(38.25, 2.9, -1.8, 3.7, 6.5, 14.2 - 0.2, old, 't');
  for (const [x, w, out, low] of [[30.2, 1.1, 1.05, 0.6], [33.4, 1.28, 2.3, 0.2], [36.9, 1.3, 4.1, -0.1], [39.4, 1.3, 4.1, -0.1]] as const) bracket(m, x, w, out, 2.95, low);
  m.at(X, 10, Z, -Math.PI / 2, () => {
    c.archway(m, 0, 0, 0, 9.6, 4.7, 4.9, 4.25, D, { ...stone, cell: 1.6 }, { ring: { ...cap, tint: 0xc8a87c }, stones: 13 });
    // Buttresses on its corners, each with a coping that sheds the rain.
    for (const s of [-1, 1]) {
      m.box(s * 4.35, -7, D / 2 + 0.5, 1.5, 10.8, 1.2, stone, 'b');
      // Where the arch springs from: a stone that sticks out, at the height one looks at from the stairs.
      m.box(s * 2.57, 1.5, D / 2 - 0.35, 0.62, 0.3, 0.95, cap, '');
      m.box(s * 2.51, 0, D / 2 - 0.35, 0.34, 0.5, 0.86, cap, 'b');
      m.quad([s * 4.35 - 0.85, 3.7, D / 2 + 1.2], [s * 4.35 + 0.85, 3.7, D / 2 + 1.2], [s * 4.35 + 0.85, 4.55, D / 2 + 0.1], [s * 4.35 - 0.85, 4.55, D / 2 + 0.1], cap);
    }
    // The watch's room: a house's gable, its foot on brackets, its one round window lit. It sits low over the arch, and the window low in it: from the bend
    // in the road, with the picture as it comes to rest by itself, nothing over y 16 to 18 is in sight.
    const F = D / 2 + 0.75,
      W = 4.5,
      Y = 4.75,
      plaster = c.deco({ tex: 'plain', tint: 0xf0dcb0, cell: 1.6 });
    m.box(0, Y, F / 2 - 0.9, W * 2, 2.2, F + 1.8, { ...plaster, solid: 'wood' }, 'bn');
    m.tri([-W, Y + 2.2, F], [W, Y + 2.2, F], [0, Y + 6.6, F], plaster);
    m.box(0, Y - 0.16, F - 0.2, W * 2 + 0.5, 0.42, 0.7, trim);
    for (const s of [-1, 1]) m.box((s * (W + 1.56)) / 2, Y + 2.05, F, W - 1.44, 0.26, 0.24, trim);
    m.box(0, Y + 3.3, F, 5.2, 0.24, 0.24, trim);
    m.box(0, Y + 3.5, F, 0.26, 2.7, 0.22, trim, 'bt');
    for (const s of [-1, 1]) {
      for (const x of [1.75, W - 0.13]) m.box(s * x, Y + 0.2, F, 0.28, x < 2 ? 3.2 : 2, 0.22, trim, 'bt');
      c.beam(m, [s * 1.9, Y + 0.3, F + 0.02], [s * (W - 0.3), Y + 2.05, F + 0.02], 0.2, 0.22, trim);
      for (const x of [2.95, 3.5]) c.beam(m, [s * x, Y - 0.9, D / 2 - 0.05], [s * x, Y - 0.05, F + 0.05], 0.3, 0.34, trim);
      const [ridge, eave]: P[] = [[0, Y + 7.1, 0.75], [s * (W + 1.05), Y + 1.75, 0.75]],
        knee: P = [s * 2.6, Y + 3.9, 0.75];
      c.beam(m, ridge, knee, F * 2 - 0.2, 0.3, slate);
      c.beam(m, knee, eave, F * 2 - 0.2, 0.3, { ...slate, tint: 0x55797f });
      for (const [p, q] of [[ridge, knee], [knee, eave]]) c.beam(m, [p[0], p[1] - 0.2, F + 0.78], [q[0], q[1] - 0.2, F + 0.78], 0.26, 0.36, trim);
    }
    const disc = (R: number, z: number, coat: Coat) => m.poly(Array.from({ length: 20 }, (_, i): P => [R * Math.cos((i * Math.PI) / 10), Y + 1.75 + R * Math.sin((i * Math.PI) / 10), z]), coat);
    disc(1.45, F + 0.05, trim);
    disc(1.24, F + 0.09, c.deco({ tex: 'plain', tint: 0xffa848, glow: 1 }));
    for (const s of [-1, 1]) {
      m.box(0.42 * s, Y + 0.58, F + 0.14, 0.1, 2.34, 0.08, trim);
      m.box(0, Y + 1.7 + 0.42 * s, F + 0.16, 2.34, 0.1, 0.08, trim);
    }
    // Under it, in the porch, a lamp as big as a barrel, and on the arch's two feet a smaller one each, at the height of a hand held up.
    const iron = c.deco({ tex: 'iron', tint: 0x5a4a3c }),
      lit: Coat = { tex: 'plain', tint: AMBER, glow: 1, solid: false, cell: 99 };
    c.tube(m, [[0, 4.25, 0.5], [0, 3.9, 0.5]], 0.05, iron, { n: 5 });
    c.turned(m, 0, 2.75, 0.5, [[0, 0.22], [0.16, 0.42], [0.84, 0.42], [1, 0.24]], 8, lit);
    c.turned(m, 0, 3.7, 0.5, [[0, 0.56], [0.1, 0.56], [0.36, 0.1]], 8, iron);
    for (const s of [-1, 1]) {
      const F2 = D / 2 + 0.52;
      c.tube(m, [[s * 3.08, 2.75, D / 2 - 0.02], [s * 3.08, 2.75, F2], [s * 3.08, 2.4, F2]], 0.04, iron, { n: 5 });
      c.turned(m, s * 3.08, 1.52, F2, [[0, 0.12], [0.1, 0.23], [0.52, 0.23], [0.62, 0.15]], 8, lit);
      c.turned(m, s * 3.08, 2.12, F2, [[0, 0.33], [0.07, 0.33], [0.3, 0.06]], 8, iron);
      // The town's cloth, one length on each buttress, down to where one can touch it.
      const n = 7,
        y = (t: number) => 3.6 - t * 3,
        z = (t: number) => D / 2 + 1.16 + 0.07 * Math.sin(t * 6 + s) + t * 0.08,
        q = (u: number, t: number, drop = 0): P => [s * 4.35 + u * (1 - t * 0.06), y(t) - drop, z(t)],
        cloth = (tint: number): Coat => ({ tex: 'roving', tint, solid: false, cell: 99, uv: 1.8 });
      c.beam(m, [s * 4.35 - 0.68, 3.62, D / 2 + 1.2], [s * 4.35 + 0.68, 3.62, D / 2 + 1.2], 0.08, 0.08, trim);
      for (let i = 0; i < n; i++)
        for (const [u0, u1, tint] of [[-0.56, -0.46, HEM], [-0.46, 0, RED], [0, 0.46, RED], [0.46, 0.56, HEM]]) {
          // It ends in two points.
          const tail = (u: number) => (i === n - 1 ? Math.abs(u) * 0.95 : 0);
          m.quad(q(u0, (i + 1) / n, tail(u0)), q(u1, (i + 1) / n, tail(u1)), q(u1, i / n), q(u0, i / n), cloth(c.shade(tint, 1.04 - i * 0.02)));
        }
      // On it what the town was before it was a town: a shuttle, and the thread through its eye.
      for (const [e, w] of [[-1, 0.3], [1, 0.3]]) m.tri([s * 4.35 - w, 2.1, z(0.5) + 0.05], [s * 4.35 + w, 2.1, z(0.5) + 0.05], [s * 4.35, 2.1 + e * 0.75, z(0.5) + 0.05], cloth(0xe6cf9c));
      for (const [e, w] of [[-1, 0.3], [1, 0.3]]) m.tri([s * 4.35 + w, 2.1, z(0.5) + 0.05], [s * 4.35 - w, 2.1, z(0.5) + 0.05], [s * 4.35, 2.1 + e * 0.75, z(0.5) + 0.05], cloth(0xe6cf9c));
      c.turned(m, s * 4.35, 2.1, z(0.5) + 0.06, [[0, 0.09], [0.01, 0.08]], 8, c.deco({ tex: 'plain', tint: 0x5c2018 }), { caps: 'top' });
      r.halo(s * 3.08, 1.85, F2, AMBER, 3.4, 0.42, 0.1);
    }
  });
  m.lamp(X - 0.5, 13.2, Z, AMBER, 11, 2.6);
  m.lamp(X - 2.4, 11.7, Z, 0xffb866, 9, 3);
  r.halo(X - 0.5, 13.3, Z, AMBER, 6, 0.5, 0.1);
  // What spills out over the last steps: from the foot of the stairs it is all one sees of the porch.
  r.halo(35.6, 10.9, Z, 0xffb45a, 7.5, 0.5, 0.05);
  r.halo(35.9, 16.5, Z, 0xffbf68, 7, 0.42, 0.08);
  // A turret on the corner that looks over the edge, for whoever has to see who is coming. It is corbelled out of the wall under it.
  const [tx, tz] = [37.5, 6];
  c.turned(m, tx, 3.6, tz, [[0, 0.5], [0.9, 1.05], [1, 1.25], [1.9, 1.5], [2, 1.75], [2.9, 1.95], [3.1, 2.1]], 12, { ...old, foot: 0 }, { caps: false });
  c.turned(m, tx, 6.7, tz, [[0, 2], [2, 1.95], [4.7, 1.95]], 12, stone, { caps: false });
  c.turned(m, tx, 11.2, tz, [[0, 2.2], [0.3, 2.2]], 12, cap, { caps: 'top' });
  c.turned(m, tx, 11.5, tz, [[0, 2.65], [0.12, 2.65], [1.3, 1.4], [2.6, 0.55], [3.5, 0.12]], 12, slate, { caps: false });
  c.turned(m, tx, 14.9, tz, [[0, 0.1], [0.5, 0.06], [0.55, 0.17], [0.75, 0.25], [0.95, 0.17], [1.03, 0.02]], 8, c.deco({ tex: 'plain', tint: 0xd8482e }));
  for (const a of [-2.5, -1.3, -0.1, 0.9])
    for (const y of [7.2, 9.6]) {
      if (y < 8 && a < -1) continue;
      m.at(tx, y, tz, a, () => {
        m.quad([-0.36, 0, 1.99], [0.36, 0, 1.99], [0.36, 1.3, 1.99], [-0.36, 1.3, 1.99], { tex: 'plain', tint: 0xffc468, glow: 0.95, solid: false, cell: 99 });
        m.box(0, -0.12, 2.02, 0.98, 0.14, 0.24, c.deco(cap));
        m.box(0, 0, 2.01, 0.07, 1.3, 0.05, trim);
      });
    }
  r.halo(tx - 1, 10.2, tz + 1, 0xffc468, 5, 0.3, 0.1);
}

/* ---------- the north wing ---------- */
/** From the porch over to the yard's wall: on the beam it stands, and over the gap it is a bridge. */
function wing(m: Mason, r: ShapeKit) {
  const [x0, x1] = [34.4, 40.1],
    X = (x0 + x1) / 2;
  m.box(X, 4, -6.9, x1 - x0, 6, 4.6, stone, 'be', { ...cap, tint: 0x9c8c60 });
  m.at(X, -0.1, -13.3, -Math.PI / 2, () => c.archway(m, 0, 0, 0, 8.4, 10.1, 5.8, 6.9, x1 - x0, { ...stone, foot: 0.5, cell: 2.6 }, { stones: 11, ring: cap }));
  for (const z of [-16.7, -9.8]) m.box(X, -0.6, z + (z < -12 ? 0.06 : 0), x1 - x0 - 0.5, 0.52, 1.1, old, 't');
  for (let z = -17.36; z < -4.6; z += 1.29) m.box(x0 + 0.1 - ((z * 7) % 1) * 0.02, 9.8, z + 0.63, 0.94, 0.32 + ((z * 3) % 1) * 0.02, 1.26, { ...cap, tint: c.shade(cap.tint!, 0.9 + (((-z * 5) | 0) % 4) * 0.05), cell: 9 }, 'b');
  m.box(x0 + 0.2, 10.1, -10.95, 0.5, 0.6, 12.8, stone, 'b');
  coping(m, [x0 + 0.2, 10.7, -17.3], [x0 + 0.2, 10.7, -4.6], 0.5);
  // The way into the town is the gate: beside it a wall as high as the porch's buttresses, the keeper's house against it, and nobody gets over.
  m.box(40.05, 10, -10.9, 0.5, 3.4, 13, stone, 'b', cap);
  m.clip(40.05, 13.4, -10.9, 0.5, 14, 13);
  // Whoever takes the toll lives on it.
  perched(m, r, 39.75, 10.12, -13.2, -Math.PI / 2, { w: 5.6, d: 3.6, h: 3.4, tint: 0xd9b47c, roof: 0xa8452f, stands: true });
  verge(m, [x0 - 0.05, 10, -5], [x0 - 0.05, 10, -17], { hang: 2.6, out: -Math.PI / 2 });
  // The yard's roof has been let grow. From the road it is a hill's edge now, and nobody could say where the boards begin.
  const lump = (x: number) => 1.25 + 0.6 * Math.sin(x * 0.43 + 1) + 0.4 * Math.sin(x * 1.13) + 0.22 * Math.sin(x * 2.9),
    moss = [0x7f8652];
  for (let x = -5.6, i = 0; x < x0; x += 0.9, i++) {
    const X1 = Math.min(x0 + 0.3, x + 0.9),
      row = (X: number): P[] => [[X, 9.5 - 0.35 * Math.abs(Math.sin(X * 1.9)), -16.69], [X, 9.9 + lump(X) * 0.45, -16.62 - 0.12 * Math.sin(X * 2.1)], [X, 10 + lump(X) * 0.86, -16.95], [X, 10 + lump(X), -17.45], [X, 10.02 + lump(X) * 0.8, -18.6]],
      [p, q] = [row(x), row(X1)];
    for (let j = 1; j < 5; j++) m.quad(p[j - 1], q[j - 1], q[j], p[j], { tex: 'roving', tint: 0xffffff, solid: false, cell: 9, uv: 2.2 }, undefined, { tint: [[x, j - 1], [X1, j - 1], [X1, j], [x, j]].map(([a, b]) => c.shade(moss[0], 0.62 + b * 0.13 + 0.12 * Math.sin(a * 1.31 + b * 2) + 0.08 * Math.sin(a * 3.7))) });
    if (i % 2) k.tufts(m, x, 9.95 + lump(x), -17.3, { n: 4, h: 0.75, r: 0.8 });
  }
  // The corner between the road, the stairs and the wing: turf, which somebody waters.
  const turf: Coat = { tex: 'roving', tint: 0x73804c, solid: 'earth', cell: 1.6, uv: 2.7 },
    side = (x: number) => middle(x) - HALF - THICK + 0.05,
    high = (x: number) => 4.55 + Math.max(0, x - 26.4) * 0.36;
  for (let x = 26; x < x0; x += 1.4) {
    const X1 = Math.min(x0 + 0.05, x + 1.4);
    m.quad([x, high(x) - 0.25, -8.95], [X1, high(X1) - 0.25, -8.95], [X1, high(X1) + 0.5, side(X1)], [x, high(x) + 0.5, side(x)], turf);
    m.quad([X1, 4, -8.95], [x, 4, -8.95], [x, high(x) - 0.25, -8.95], [X1, high(X1) - 0.25, -8.95], { ...old, cell: 3 });
  }
  for (let i = 0; i < 6; i++) k.tufts(m, 27.4 + i * 1.2, high(27.4 + i * 1.2), -8.1 + (i % 3) * 0.4, { n: 6, h: 0.6, r: 0.7 });
}

/* ---------- the toll ---------- */
/**
 * What is left of the gate across the road: a little roof before the keeper's box, for whoever had to wait, and over on the far side the post the bar
 * swings on. Between them the way is open, and over it one sees the town's gable from the bend.
 */
export function lychgate(m: Mason, r: ShapeKit, x: number): P {
  const Y = 8.5,
    [n, mid, s] = [-4 - EDGE - 0.22, -5.75, -4 + EDGE + 0.22],
    old: Coat = { ...oak, tint: 0x5e4a36 },
    shingle: Coat = { tex: 'wetwood', tint: 0x9a4a34, solid: 'wood', cell: 1.8 },
    centre = (n + mid) / 2,
    long = mid - n + 1.3;
  for (const [z, side] of [[n, -1], [mid, 1]] as const) {
    const foot = side < 0 ? 3.05 : 4.45;
    m.box(x, foot, z, 0.42, Y - foot, 0.42, old, 'b');
    if (side < 0) stirrup(m, x, side, 0.42);
    else m.box(x, foot, z, 0.7, 0.42, 0.7, { ...stone, foot: 0 }, 'b');
    c.beam(m, [x, Y - 1.1, z], [x, Y - 0.1, z - side * 0.95], 0.2, 0.24, trim);
    for (const e of [-1, 1]) c.beam(m, [x, Y - 0.85, z], [x + e * 1.05, Y + 0.1, z], 0.18, 0.2, trim);
    c.beam(m, [x - 1.35, Y + 0.18, z], [x + 1.35, Y + 0.18, z], 0.24, 0.26, trim);
    m.tri(...((side > 0 ? [[x - 1.15, Y + 0.28, z], [x + 1.15, Y + 0.28, z], [x, Y + 1.3, z]] : [[x + 1.15, Y + 0.28, z], [x - 1.15, Y + 0.28, z], [x, Y + 1.3, z]]) as [P, P, P]), c.deco({ tex: 'wetwood', tint: 0xc9a878, cell: 2 }));
  }
  c.beam(m, [x, Y, n - 0.45], [x, Y, mid + 0.45], 0.38, 0.44, old);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const p = (t: number): P => [x + e * (1.7 - 1.65 * t), Y + 0.14 + 1.45 * t + i * 0.04, centre];
      c.beam(m, p(i / 3), p((i + 1.12) / 3), long, 0.13, { ...shingle, tint: c.shade(shingle.tint!, 0.86 + i * 0.12) });
    }
  }
  c.tube(m, [[x, Y - 0.2, centre + 0.5], [x, Y - 0.6, centre + 0.5]], 0.03, c.deco({ tex: 'iron', tint: 0x5a4a3c }), { n: 4 });
  lantern(m, r, x, Y - 1.95, centre + 0.5, 0.9);
  m.lamp(x, Y - 1.2, -5.4, AMBER, 9, 1.8);
  // The bar's own post, as high as a lamp's, with a cap of the same shingles.
  m.box(x, 3.05, s, 0.46, 8.3 - 3.05, 0.46, old, 'b');
  stirrup(m, x, 1, 0.46);
  c.turned(m, x, 8.28, s, [[0, 0.62], [0.08, 0.62], [0.62, 0.05]], 4, { ...shingle, solid: false }, { turn: Math.PI / 4 } as never);
  // The bar has been swung open along the road for years, its end in a fork on the stairs' first pier.
  const [p, q]: P[] = [[x + 0.3, 5.75, 0.72], [25.28, 5.85, 0.4]];
  for (let i = 0; i < 6; i++) c.tube(m, [c.mixP(p, q, i / 6), c.mixP(p, q, (i + 1) / 6)], 0.13, { tex: 'plain', tint: i % 2 ? 0xf3e3bd : RED, solid: 'wood', cell: 99 }, { n: 7 });
  c.turned(m, x + 0.05, 5.3, 0.74, [[0, 0.3], [0.16, 0.42], [0.66, 0.42], [0.84, 0.26]], 8, { tex: 'iron', tint: 0x6a5a4a, solid: 'metal' });
  return [x, 8.1, s + 0.24];
}

export function approach(m: Mason, r: ShapeKit) {
  stairs(m, r);
  wing(m, r);
  porch(m, r);
  festoon(m, r, [21.3, 8.3, 1.2], [36.1, 13.4, HEAD[2] + 4.6], 1.6);
}
