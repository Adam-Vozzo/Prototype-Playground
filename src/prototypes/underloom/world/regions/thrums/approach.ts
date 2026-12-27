/**
 * The end of the Toll Road. The shuttle came to rest across the great beam the road runs on, and on the beam the town has built up against her
 * side: a bridgehead of stone. The stairs climb it between two walls, an arch joins it to the yard's wall in the north, three brackets out of the
 * beam's flank carry what hangs over in the south, and the gate is a porch in it as deep as a house, with the watch's room on top.
 * Everything in the room's own metres: the beam is z -9..1 with its top at y 4, the town's deck at y 10 from x 40 on.
 */
import { c, dark, k, oak, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { festoon, perched, verge } from './dress';

const trim: Coat = { ...dark, solid: false },
  stone: Coat = { tex: 'stone', tint: 0xe2b98c, solid: 'stone', uv: 3, cell: 2.2 },
  old: Coat = { ...stone, tint: 0xb48c70, foot: 0.45, cell: 3 },
  cap: Coat = { tex: 'plain', tint: 0xb99c74, solid: 'stone', cell: 2 },
  RED = 0xc0402c,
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
  if (lamp) m.lamp(x, y + 0.9 * s, z, AMBER, lamp, 1.5);
}

function stairs(m: Mason, r: ShapeKit) {
  const X = (i: number) => c.mix(FOOT[0], HEAD[0], i / STEPS),
    run = X(1) - X(0);
  for (let i = 0; i < STEPS; i++) {
    const x = X(i + 0.5),
      z = middle(x),
      y = c.mix(FOOT[1], HEAD[1], (i + 0.93) / STEPS),
      worn = c.shade(stone.tint!, 0.92 + ((i * 5) % 4) * 0.05);
    m.box(x + 0.1, y - 0.75, z, run + 0.2, 0.75, HALF * 2 + 0.3, { ...stone, tint: c.shade(worn, 0.78), uv: 2.4 }, 'ebns', { ...cap, tint: worn, cell: 1.2 });
    // The town's own cloth down the middle of it: the same red as its flag. It goes over each edge and is tacked in each corner.
    m.box(x + 0.09, y - 0.32, z, run + 0.25, 0.345, 2.7, { tex: 'roving', tint: RED, solid: false, cell: 0.9, uv: 1.8 }, 'eb');
    for (const s of [-1, 1]) m.box(x + 0.09, y - 0.32, z + s * 1.42, run + 0.27, 0.36, 0.17, { tex: 'roving', tint: 0xf3dfae, solid: false, cell: 99 }, 'eb');
  }
  // The walls. Each is one piece from the foot to the porch; its outer face goes down to the beam, or to the brackets.
  for (const s of [-1, 1]) {
    const N = 6,
      A = FOOT[0] - 0.5,
      B = 36.6,
      top = (x: number) => climb(x) + 0.95,
      foot = (x: number) => (s > 0 && middle(x) + HALF + THICK > 1 ? 2.9 : 4),
      wall: Coat = { ...stone, tint: 0xd6ab80, uv: 2.6 };
    for (let i = 0; i < N; i++) {
      const [x0, x1] = [c.mix(A, B, i / N), c.mix(A, B, (i + 1) / N)],
        at = (x: number, y: number, out: number): P => [x, y, middle(x) + s * (HALF + out)],
        turn = <T,>(q: [T, T, T, T]): [T, T, T, T] => (s > 0 ? q : [q[1], q[0], q[3], q[2]]);
      m.quad(...turn([at(x0, foot(x0), THICK), at(x1, foot(x1), THICK), at(x1, top(x1), THICK), at(x0, top(x0), THICK)]), wall);
      m.quad(...turn([at(x1, climb(x1) - 0.6, 0), at(x0, climb(x0) - 0.6, 0), at(x0, top(x0), 0), at(x1, top(x1), 0)]), wall);
      // Coping, a hand proud of it on both sides.
      const C = (x: number, h: number, out: number) => at(x, top(x) + h, out);
      m.quad(...turn([C(x0, 0.2, THICK + 0.14), C(x1, 0.2, THICK + 0.14), C(x1, 0.2, -0.14), C(x0, 0.2, -0.14)]), cap);
      m.quad(...turn([C(x0, -0.02, THICK + 0.14), C(x1, -0.02, THICK + 0.14), C(x1, 0.2, THICK + 0.14), C(x0, 0.2, THICK + 0.14)]), cap);
      m.quad(...turn([C(x1, -0.02, -0.14), C(x0, -0.02, -0.14), C(x0, 0.2, -0.14), C(x1, 0.2, -0.14)]), cap);
    }
    // Piers in it, with the lamps.
    for (const [x, w, h] of [[FOOT[0] - 0.4, 1.1, 1.35], [29.7, 1.05, 1.35], [33.3, 1.05, 1.35]] as const) {
      const z = middle(x) + s * (HALF + THICK / 2),
        y0 = foot(x) - (foot(x) < 4 ? 0.3 : 0),
        y1 = climb(x) + h;
      m.box(x, y0, z, w, y1 - y0, w, stone, 'b');
      m.box(x, y1, z, w + 0.32, 0.24, w + 0.32, cap, '');
      m.box(x, y1 + 0.24, z, w * 0.66, 0.16, w * 0.66, cap, 'b');
      lantern(m, r, x, y1 + 0.4, z, 0.8, x < 28 ? 9 : 0);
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
  const [X, Z, D] = [38.2, HEAD[2], 3.6],
    slate: Coat = { tex: 'wetwood', tint: 0x4c6f78, solid: 'wood', cell: 2 };
  // What it stands on: the landing, and under that the mass of the bridgehead with its foot on the beam.
  m.box(38.3, 9.4, Z, 3.6, 0.6, 9.5, { ...stone, tint: 0xc8a07c }, 'b', { ...cap, tint: 0xc0a47c, cell: 1.2 });
  m.box(38.25, 2.9, -1.8, 3.7, 6.5, 14.2 - 0.2, old, 't');
  m.box(X, 10, Z, 3.7, 0.03, 2.7, { tex: 'roving', tint: RED, solid: false, cell: 1, uv: 1.8 }, 'b');
  for (const s of [-1, 1]) m.box(X, 10, Z + s * 1.42, 3.72, 0.034, 0.17, { tex: 'roving', tint: 0xf3dfae, solid: false, cell: 99 }, 'b');
  for (const [x, w, out, low] of [[30.2, 1.1, 1.05, 0.6], [33.4, 1.2, 2.3, 0.2], [36.9, 1.3, 4.1, -0.1], [39.4, 1.3, 4.1, -0.1]] as const) bracket(m, x, w, out, 2.95, low);
  m.at(X, 10, Z, -Math.PI / 2, () => {
    c.archway(m, 0, 0, 0, 9.6, 8.2, 5, 6.4, D, { ...stone, cell: 1.6 }, { ring: { ...cap, tint: 0xc8a87c }, stones: 13 });
    // Buttresses on its corners, in two lifts, each with a coping that sheds the rain.
    for (const s of [-1, 1]) {
      m.box(s * 4.35, -7, D / 2 + 0.5, 1.5, 11.6, 1.2, stone, 'b');
      m.quad([s * 4.35 - 0.85, 4.5, D / 2 + 1.2], [s * 4.35 + 0.85, 4.5, D / 2 + 1.2], [s * 4.35 + 0.85, 5.5, D / 2 + 0.3], [s * 4.35 - 0.85, 5.5, D / 2 + 0.3], cap);
      m.box(s * 4.35, 4.6, D / 2 + 0.2, 1.2, 3.6, 0.6, stone, 'bt');
      // The hem of the wall over the arch.
    }
    m.box(0, 8.1, 0.1, 10.2, 0.34, D + 0.5, cap, '');
    // The watch's room: a house's gable, its foot on brackets, its one round window lit.
    const F = D / 2 + 0.75,
      W = 4.5,
      Y = 8.44,
      plaster = c.deco({ tex: 'plain', tint: 0xf0dcb0, cell: 1.6 });
    m.box(0, Y, F / 2 - 0.9, W * 2, 2.2, F + 1.8, { ...plaster, solid: 'wood' }, 'bn');
    m.tri([-W, Y + 2.2, F], [W, Y + 2.2, F], [0, Y + 6.6, F], plaster);
    m.box(0, Y - 0.16, F - 0.2, W * 2 + 0.5, 0.42, 0.7, trim);
    m.box(0, Y + 2.05, F, W * 2 + 0.1, 0.26, 0.24, trim);
    for (const s of [-1, 1]) {
      for (const x of [1.75, W - 0.13]) m.box(s * x, Y + 0.2, F, 0.28, 2, 0.22, trim, 'bt');
      c.beam(m, [s * 1.9, Y + 0.3, F + 0.02], [s * (W - 0.3), Y + 2.05, F + 0.02], 0.2, 0.22, trim);
      for (const x of [1.5, 3.6]) c.beam(m, [s * x, Y - 1.3, D / 2 - 0.05], [s * x, Y - 0.05, F + 0.05], 0.3, 0.34, trim);
      const [ridge, eave]: P[] = [[0, Y + 7.1, 0.75], [s * (W + 1.05), Y + 1.75, 0.75]],
        knee: P = [s * 2.6, Y + 3.9, 0.75];
      c.beam(m, ridge, knee, F * 2 - 0.2, 0.3, slate);
      c.beam(m, knee, eave, F * 2 - 0.2, 0.3, { ...slate, tint: 0x55797f });
      for (const [p, q] of [[ridge, knee], [knee, eave]]) c.beam(m, [p[0], p[1] - 0.2, F + 0.78], [q[0], q[1] - 0.2, F + 0.78], 0.26, 0.36, trim);
    }
    const disc = (R: number, z: number, coat: Coat) => m.poly(Array.from({ length: 20 }, (_, i): P => [R * Math.cos((i * Math.PI) / 10), Y + 3.3 + R * Math.sin((i * Math.PI) / 10), z]), coat);
    disc(1.5, F + 0.05, trim);
    disc(1.24, F + 0.09, c.deco({ tex: 'plain', tint: 0xffa848, glow: 1 }));
    for (const s of [-1, 1]) {
      m.box(0.42 * s, Y + 2.14, F + 0.14, 0.1, 2.34, 0.08, trim);
      m.box(0, Y + 3.25 + 0.42 * s, F + 0.16, 2.34, 0.1, 0.08, trim);
    }
    // Under it, in the porch, a lamp as big as a barrel; and the town's cloth on both sides of the way in.
    c.tube(m, [[0, 6.4, 0.6], [0, 5.5, 0.6]], 0.05, c.deco({ tex: 'iron', tint: 0x5a4a3c }), { n: 5 });
    c.turned(m, 0, 4.35, 0.6, [[0, 0.22], [0.16, 0.42], [0.84, 0.42], [1, 0.24]], 8, { tex: 'plain', tint: AMBER, glow: 1, solid: false, cell: 99 });
    c.turned(m, 0, 5.3, 0.6, [[0, 0.56], [0.1, 0.56], [0.36, 0.1]], 8, c.deco({ tex: 'iron', tint: 0x5a4a3c }));
    for (const s of [-1, 1]) {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const y = (t: number) => 7.7 - t * 4.6,
          z = (t: number) => D / 2 + 0.16 + 0.12 * Math.sin(t * 5 + s);
        m.quad([s * 3.15 - 0.42, y((i + 1) / n), z((i + 1) / n)], [s * 3.15 + 0.42, y((i + 1) / n), z((i + 1) / n)], [s * 3.15 + 0.42, y(i / n), z(i / n)], [s * 3.15 - 0.42, y(i / n), z(i / n)], { tex: 'roving', tint: RED, solid: false, cell: 99, uv: 1.8 });
      }
    }
  });
  m.lamp(X - 0.6, 14.6, Z, AMBER, 11, 2.6);
  m.lamp(X - 3.4, 17, Z, AMBER, 9, 1.2);
  r.halo(X - 0.6, 14.9, Z, AMBER, 6, 0.5, 0.1);
  r.halo(35.6, 21.8, Z, 0xffbf68, 7, 0.42, 0.08);
  // A turret on the corner that looks over the edge, for whoever has to see who is coming. It is corbelled out of the wall under it.
  const [tx, tz] = [37.5, 6];
  c.turned(m, tx, 3.6, tz, [[0, 0.5], [0.9, 1.05], [1, 1.25], [1.9, 1.5], [2, 1.75], [2.9, 1.95], [3.1, 2.1]], 12, { ...old, foot: 0 }, { caps: false });
  c.turned(m, tx, 6.7, tz, [[0, 2], [3, 1.95], [6.6, 1.95]], 12, stone, { caps: false });
  c.turned(m, tx, 13.1, tz, [[0, 2.2], [0.3, 2.2]], 12, cap, { caps: 'top' });
  c.turned(m, tx, 13.4, tz, [[0, 2.65], [0.12, 2.65], [1.6, 1.5], [3.4, 0.6], [4.6, 0.12]], 12, slate, { caps: false });
  c.turned(m, tx, 17.9, tz, [[0, 0.1], [0.9, 0.06], [0.95, 0.2], [1.2, 0.3], [1.45, 0.2], [1.55, 0.02]], 8, c.deco({ tex: 'plain', tint: 0xd8482e }));
  for (const a of [-2.5, -1.3, -0.1, 0.9])
    for (const y of [7.6, 11]) {
      if (y < 8 && a < -1) continue;
      m.at(tx, y, tz, a, () => {
        m.quad([-0.36, 0, 1.99], [0.36, 0, 1.99], [0.36, 1.3, 1.99], [-0.36, 1.3, 1.99], { tex: 'plain', tint: 0xffc468, glow: 0.95, solid: false, cell: 99 });
        m.box(0, -0.12, 2.02, 0.98, 0.14, 0.24, c.deco(cap));
        m.box(0, 0, 2.01, 0.07, 1.3, 0.05, trim);
      });
    }
  r.halo(tx - 1, 11.6, tz + 1, 0xffc468, 5, 0.3, 0.1);
}

/* ---------- the north wing ---------- */
/** From the porch over to the yard's wall: on the beam it stands, and over the gap it is a bridge. */
function wing(m: Mason, r: ShapeKit) {
  const [x0, x1] = [34.4, 40.1],
    X = (x0 + x1) / 2;
  m.box(X, 4, -6.9, x1 - x0, 6, 4.6, stone, 'be', { ...cap, tint: 0x9c8c60 });
  m.at(X, -0.1, -13.3, -Math.PI / 2, () => c.archway(m, 0, 0, 0, 8.4, 10.1, 5.8, 6.9, x1 - x0, { ...stone, foot: 0.5, cell: 2.6 }, { stones: 11, ring: cap }));
  for (const z of [-16.7, -9.8]) m.box(X, -0.6, z + (z < -12 ? 0.06 : 0), x1 - x0 - 0.5, 0.52, 1.1, old, 't');
  m.box(x0 + 0.1, 9.8, -10.95, 0.94, 0.33, 12.9, cap, '');
  m.box(x0 + 0.2, 10.1, -10.95, 0.5, 0.75, 12.8, stone, 'b', cap);
  // The way into the town is the gate: beside it a wall as high as the porch's buttresses, the keeper's house against it, and nobody gets over.
  m.box(40.05, 10, -10.9, 0.5, 3.4, 13, stone, 'b', cap);
  m.clip(40.05, 13.4, -10.9, 0.5, 14, 13);
  // Whoever takes the toll lives on it.
  perched(m, r, 39.75, 10.12, -13.2, -Math.PI / 2, { w: 5.6, d: 3.6, h: 3.4, tint: 0xd9b47c, roof: 0xa8452f, stands: true });
  verge(m, [x0 - 0.05, 10, -5], [x0 - 0.05, 10, -17], { hang: 2.6, out: -Math.PI / 2 });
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
/** A roof over the road, beside the keeper's box. Under it one sees the lit stairs and nothing of what stands over them. */
export function lychgate(m: Mason, r: ShapeKit, x: number): P {
  const Y = 9.3,
    [n, s] = [-4 - EDGE - 0.22, -4 + EDGE + 0.22],
    shingle: Coat = { tex: 'wetwood', tint: 0x9a4a34, solid: 'wood', cell: 1.8 };
  for (const [z, side] of [[n, -1], [s, 1]] as const) {
    m.box(x, 3.05, z, 0.46, Y - 3.05, 0.46, { ...oak, tint: 0x5e4a36 }, 'b');
    stirrup(m, x, side, 0.46);
    c.beam(m, [x, Y - 1.9, z], [x, Y - 0.1, z - side * 1.8], 0.24, 0.28, trim);
    for (const e of [-1, 1]) c.beam(m, [x, Y - 1.1, z], [x + e * 1.35, Y + 0.1, z], 0.2, 0.22, trim);
    c.beam(m, [x - 1.75, Y + 0.2, z], [x + 1.75, Y + 0.2, z], 0.28, 0.3, trim);
    m.tri(...((side > 0 ? [[x - 1.5, Y + 0.3, z], [x + 1.5, Y + 0.3, z], [x, Y + 1.75, z]] : [[x + 1.5, Y + 0.3, z], [x - 1.5, Y + 0.3, z], [x, Y + 1.75, z]]) as [P, P, P]), c.deco({ tex: 'wetwood', tint: 0xc9a878, cell: 2 }));
  }
  c.beam(m, [x, Y, n - 0.5], [x, Y, s + 0.5], 0.42, 0.5, { ...oak, tint: 0x5e4a36 });
  for (const e of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const p = (t: number): P => [x + e * (2.15 - 2.1 * t), Y + 0.18 + 1.9 * t + i * 0.04, -4];
      c.beam(m, p(i / 3), p((i + 1.12) / 3), s - n + 1.6, 0.14, { ...shingle, tint: c.shade(shingle.tint!, 0.86 + i * 0.12) });
    }
  }
  for (const z of [-6.6, -1.4]) {
    c.tube(m, [[x, Y - 0.2, z], [x, Y - 0.75, z]], 0.03, c.deco({ tex: 'iron', tint: 0x5a4a3c }), { n: 4 });
    lantern(m, r, x, Y - 2.2, z, 0.95);
  }
  m.lamp(x, Y - 1.4, -4, AMBER, 9, 1.8);
  // The bar has been swung open along the road for years, its end in a fork on the stairs' first pier.
  const [p, q]: P[] = [[x + 0.3, 5.75, 0.72], [25, 5.95, 0.42]];
  for (let i = 0; i < 6; i++) c.tube(m, [c.mixP(p, q, i / 6), c.mixP(p, q, (i + 1) / 6)], 0.13, { tex: 'plain', tint: i % 2 ? 0xf3e3bd : RED, solid: 'wood', cell: 99 }, { n: 7 });
  c.turned(m, x + 0.05, 5.3, 0.74, [[0, 0.3], [0.16, 0.42], [0.66, 0.42], [0.84, 0.26]], 8, { tex: 'iron', tint: 0x6a5a4a, solid: 'metal' });
  return [x, Y, s + 0.3];
}

export function approach(m: Mason, r: ShapeKit) {
  stairs(m, r);
  wing(m, r);
  porch(m, r);
  festoon(m, r, [21.3, 9.4, 1.5], [36.1, 14.2, HEAD[2] + 4.6], 1.6);
}
