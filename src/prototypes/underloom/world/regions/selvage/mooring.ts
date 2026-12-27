/**
 * Up the still heddle: two iron staves with a space between, 88 m. Things with two holes in them are made to go on two staves, and in this town one always has
 * one's button ready: so every floor is a button, threaded on like the fare of somebody very big, and wound fast underneath with washing line. No two are alike.
 * Wood by the washing, horn with the harbour-master's hut on it, pearl on top of the weather, cloth in the sun, and brass.
 * Between the staves for whoever climbs walls. By the rings outside for whoever throws a line: what is pink is an arm with a ring on it, and nothing else is.
 * Every button shuts one half of the space, so nobody falls further than the last one. Who jumps off the east side falls into the wash.
 */
import type { Coat, Mason } from '../../../areas/mason';
import type { Shape } from '../../types';
import { cable, hanger, numerals } from '../../kits/bearers';
import { beam, clutter, deco, lamp, laced, ring, tube, turned, type P } from './kit';
import { stageEdge, townGate } from './moorgate';
import { landed, painted } from './paint';
import { boards as plank, green, iron as grey, timber as dark, washing } from './bits';

/** The staves' middle, and half the space between them. */
export const STAVE = { x: 3, z: 1, gap: 1.2, thick: 1.1, deep: 7 };
/** Heights of the decks. */
export const DECKS = [0, 17, 35, 53, 71, 88];
/** Which half of the space is open at each deck: -1 north, 1 south. One climbs out through that, and steps off beside it. */
const hole = (i: number) => (i % 2 ? 1 : -1);

/** The arms with the rings on. Nothing else up here has it. */
const pink = 0xf0408c;
const boards = { ...plank, tex: 'washedoak', tint: 0xdccfb8 },
  timber = { ...dark, tex: 'washedoak', tint: 0xb8845a },
  iron = { ...grey, tex: 'reediron', tint: 0xdce6ee },
  line = { tex: 'twist', tint: 0xfff0d0, solid: 'cloth', cell: 6 } as const;

interface Button {
  /** Half its width along x, and along z. */
  r: number;
  rz?: number;
  /** 2 is round, 4 a square with its corners off. */
  square?: number;
  /** Petals round its edge. */
  petals?: number;
  coat: Coat;
  /** One colour, or several that go round. */
  tints: readonly number[];
  /** The edge, if it is of something else. */
  edge?: Coat;
  /** Height of the rim over the dish, and how wide it is. */
  rim?: number;
  wide?: number;
  thick?: number;
  /** What is cut out of the middle: half a width and half a depth, or a radius. Nothing: whole. */
  out?: [number, number] | number;
  /** A ring let into the dish, so far in from the edge and so wide, of another colour. */
  inlay?: [inset: number, wide: number, tint: number][];
  n?: number;
}
/** A button lying on its back: a dish with a rim round it. `y` is the dish. */
function button(m: Mason, x: number, y: number, z: number, o: Button) {
  const { r, rz = r, square = 2, petals = 0, rim = 0.28, wide = 1.1, thick = 0.75 } = o,
    n = o.n ?? 28,
    cut = o.out;
  const turns = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2);
  if (Array.isArray(cut)) for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) turns.push((Math.atan2(a * cut[0], b * cut[1]) + Math.PI * 2) % (Math.PI * 2));
  turns.sort((a, b) => a - b);
  /** `inset` metres in from the edge, or by the hole. */
  const at = (w: number, inset: number | null, h: number): P => {
    const [s, c] = [Math.sin(w), Math.cos(w)];
    let q: number;
    if (inset === null) q = Array.isArray(cut) ? Math.min(cut[0] / Math.max(1e-6, Math.abs(s)), cut[1] / Math.max(1e-6, Math.abs(c))) : (cut ?? 0);
    else q = (Math.abs(s / r) ** square + Math.abs(c / rz) ** square) ** (-1 / square) * (petals ? 0.955 + 0.045 * Math.cos(w * petals) : 1) - inset;
    return [x + s * q, y + h, z + c * q];
  };
  const edge = o.edge ?? { ...o.coat, tint: o.tints[0] };
  turns.forEach((a, i) => {
    const b = i + 1 < turns.length ? turns[i + 1] : turns[0] + Math.PI * 2;
    if (b - a < 1e-4) return;
    const top = { ...o.coat, tint: o.tints[i % o.tints.length] },
      strip = (i0: number | null, h0: number, i1: number | null, h1: number, c: Coat) => m.quad(at(a, i0, h0), at(b, i0, h0), at(b, i1, h1), at(a, i1, h1), c);
    let from = wide;
    for (const [inset, w, tint] of o.inlay ?? []) {
      strip(from, 0, inset, 0, top);
      strip(inset, 0, (from = inset + w), 0, { ...o.coat, tint });
    }
    strip(from, 0, null, 0, top);
    strip(wide * 0.45, rim, wide, 0, top);
    strip(0.06, rim * 0.8, wide * 0.45, rim, edge);
    strip(0, -thick * 0.55, 0.06, rim * 0.8, { ...edge, cell: 9 });
    strip(0.7, -thick, 0, -thick * 0.55, { ...edge, cell: 9 });
    strip(null, -thick, 0.7, -thick, { ...top, cell: 4 });
    if (cut) strip(null, 0, null, -thick, { ...edge, cell: 9 });
  });
}
/** Washing line wound round both staves, from y down, or round one of them. */
function shank(m: Mason, y: number, turns: number, r: number, tint: number, one = 0) {
  const { z, gap, thick, deep } = STAVE,
    x = STAVE.x + one * (gap + thick / 2),
    [a, b] = [(one ? thick / 2 : gap + thick) + r * 0.8, deep / 2 + r * 0.8],
    c = 0.35,
    round = [[a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b]],
    n = Math.round(turns * 8),
    // What of it lies against a stave nobody will ever see.
    seen = Object.create(m) as Mason;
  seen.quad = (a, b, c, d, ...rest) => {
    const [u, w] = [Math.abs((a[0] + b[0] + c[0] + d[0]) / 4 - STAVE.x), Math.abs((a[2] + b[2] + c[2] + d[2]) / 4 - z)],
      [p, q] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]],
      nx = (p[1] * q[2] - p[2] * q[1]) * Math.sign((a[0] + c[0]) / 2 - STAVE.x),
      nz = (p[0] * q[1] - p[1] * q[0]) * Math.sign((a[2] + c[2]) / 2 - z),
      own = 0.6 * Math.hypot(nx, nz, p[2] * q[0] - p[0] * q[2]);
    if (one === 0 && ((u > gap + thick && w < deep / 2 && nx < -own) || (w > deep / 2 && u > gap + 0.15 && u < gap + thick && nz < -own))) return;
    m.quad(a, b, c, d, ...rest);
  };
  tube(seen, Array.from({ length: n + 1 }, (_, i): P => [x + round[i % 8][0], y - (i / 8) * r * 2.02, z + round[i % 8][1]]), r, { ...line, tint }, { n: 5 });
}
/** Boards from a to b, level, on two spars. */
function walk(m: Mason, a: P, b: P, w: number, c: Coat = boards) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(2, Math.round(long / 0.8));
  m.at(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => {
    m.at(0, 0, 0, 0, () => m.with(m.frame.clone().identity().makeRotationX(-Math.atan2(b[1] - a[1], long)), () => {
      const l = Math.hypot(long, b[1] - a[1]);
      for (let i = 0; i < n; i++) m.box(((i * 7) % 3) * 0.05 - 0.05, -0.1, ((i + 0.5) * l) / n, w, 0.1, l / n - 0.03, { ...c, tint: [0xdccfb8, 0xcabca4, 0xe6dcc8][(i * 5) % 3], cell: 9 });
      for (const s of [-1, 1]) m.box(s * w * 0.34, -0.42, l / 2, 0.24, 0.32, l + 0.6, { ...timber, cell: 6 });
    }));
  });
}

/** Rose, straw, green and blue, running into each other all the way round. */
const PEARL = Array.from({ length: 28 }, (_, i) => {
  const c = (base: number, k: number) => Math.round(base + 20 * Math.sin((i / 28) * Math.PI * 4 + k));
  return (c(216, 0) << 16) | (c(200, 4.6) << 8) | c(226, 2.4);
});
/** What the five are made of, from below. */
const FARE: Button[] = [
  { r: 6.3, coat: { ...boards, tex: 'limewood', uv: 4, cell: 2.2 }, tints: [0xe8bc80, 0xe2b274, 0xeec690], edge: { ...boards, tex: 'limewood', tint: 0xc88f54 } },
  { r: 6.3, rz: 7.2, square: 4, coat: { ...boards, tex: 'bone', uv: 3, cell: 2.2 }, tints: [0xc87a44, 0xba6c3a, 0xd48850, 0xc07040], edge: { ...boards, tex: 'bone', uv: 3, tint: 0xf0b468 } },
  { r: 6.3, coat: { ...boards, tex: 'lint', uv: 4, cell: 2.2 }, tints: PEARL, edge: { ...boards, tex: 'lint', uv: 4, tint: 0xecdccc } },
  { r: 6.3, petals: 8, n: 40, rim: 0.34, thick: 1, coat: { tex: 'corduroy', solid: 'cloth', uv: 3, cell: 2.2 }, tints: [0x88cc9c], edge: { tex: 'corduroy', solid: 'cloth', uv: 2, tint: 0x7cc49a } },
  { r: 6.3, rim: 0.34, coat: { tex: 'bone', solid: 'metal', uv: 4, cell: 2.2 }, tints: [0xf6bc4c, 0xe8aa40, 0xffcc60], edge: { tex: 'bone', solid: 'metal', uv: 3, tint: 0xf4c868 } },
];

export const mooring: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const { x: X, z: Z, gap, thick, deep } = STAVE,
    out = gap + thick,
    stave = { ...iron, uv: 4, cell: 4 };

  // The staves: one long bright flat each, with a rubbed edge, and a seam where the smith stopped for the night.
  for (const s of [-1, 1]) {
    m.box(X + s * (gap + thick / 2), -0.6, Z, thick, 96.6, deep, stave, 'tb');
    for (const y of [11, 29, 46.5, 64.5, 82]) m.box(X + s * (gap + thick / 2), y, Z, thick + 0.1, 0.3, deep + 0.1, { ...iron, tint: 0xa8b8c4, cell: 9 });
    m.box(X + s * (gap + thick / 2), 96, Z, thick + 0.3, 0.4, deep + 0.3, { ...iron, tint: 0x8c969c, cell: 9 });
  }

  DECKS.forEach((y, i) => {
    const h = hole(i);
    if (i) {
      const b = FARE[i - 1],
        shut = { ...b.coat, tint: b.tints[0] };
      button(m, X, y, Z, { ...b, out: [out, deep / 2] });
      m.box(X, y - 0.3, Z - (h * deep) / 4, gap * 2, 0.3, deep / 2, shut);
      m.box(X, y - 0.86, Z - h * 0.14, gap * 2 - 0.02, 0.5, 0.26, timber);
      // Which one it is, as on a stair.
      for (const s of [-1, 1]) numerals(m, X + s * (out + 0.02), y + 1.5, Z + (s > 0 ? -1.1 : 1.6), (s * Math.PI) / 2, i, 2.3, 0x4a6478);
      // And a line for the next fool, coiled on its peg.
      for (const [q, t] of [[0, 0xfff0d0], [0.13, 0xf0b860]]) tube(m, ring(0, 0, 0, 0.5 - q, { n: 12 }).map(([u, , v]): P => [X + out + 0.12 + q * 0.6, y + 1.75 + v * 1.25, Z - 2.9 + u]), 0.09, { ...line, tint: t, solid: false }, { n: 5, caps: false });
      m.bar([X + out - 0.1, y + 2.3, Z - 2.9], [X + out + 0.5, y + 2.4, Z - 2.9], 0.07, { ...timber, solid: false }, 5);
      landed(m, i, y, X, Z + h * 1.8, gap);
      shank(m, y - (b.thick ?? 0.75) - 0.3, 4 + (i % 2), 0.3, [0xf0e4c8, 0xe6d2b0, 0xf4ecd8][i % 3]);
    }
    // The way on: laced on both walls as far up as the next deck.
    const next = DECKS[i + 1];
    if (!next) return;
    const z = Z + hole(i + 1) * 1.8;
    laced(m, X - gap, y + 0.3, z, next - y - 0.8, { yaw: Math.PI / 2 });
    laced(m, X + gap, y + 0.3, z, next - y - 0.8, { yaw: -Math.PI / 2 });
    painted(m, i, y, next, X, Z, gap, out, z);
    // And outside, for whoever has a line: three rings on arms, and beyond each of the first two a small button to come down on and look for
    // the next. First north, then south, then in over the edge of the next deck.
    const side = X + 8;
    for (const [k, x, z, way] of [[0.28, side, 1, -1], [0.66, side, 1.2, 1], [1 + 1.4 / (next - y), side - 1.1, 1.2, 0]] as const) {
      const at: P = [x, y + (next - y) * k, z];
      // Not to stand on: whoever came down on one was left on a stick with nothing under them.
      // A painted spar and its brace, each in an iron shoe on the stave; where they meet a collar, and one on the end.
      const stick: Coat = { tex: 'washedoak', tint: pink, glow: 0.35, solid: false, cell: 6 },
        root = X + out,
        // It ends short of the ring: whoever is drawn up to that goes on past it, and an iron reaches the rest of the way to the cord.
        tip = x - 0.7,
        up = (u: number) => at[1] + 1.15 - (0.16 * (u - root)) / (tip - root),
        knee = root + 2.8;
      tube(m, [[root + 0.05, up(root), z], [tip, up(tip), z]], (t) => 0.15 - 0.05 * t, stick, { n: 8, caps: false });
      tube(m, [[root + 0.05, at[1] - 0.6, z], [knee, up(knee) - 0.1, z]], 0.1, stick, { n: 7, caps: false });
      tube(m, [[tip - 0.05, up(tip), z], [x - 0.07, up(tip) + 0.03, z]], 0.022, { ...iron, solid: false }, { n: 4, caps: false });
      tube(m, ring(x, up(tip) + 0.03, z, 0.075, { n: 6 }), 0.02, { ...iron, solid: false }, { n: 4, caps: false });
      shoe(m, root, up(root), z, 0.17, 0);
      shoe(m, root, at[1] - 0.6, z, 0.12, Math.atan2(up(knee) + 0.5 - at[1], 2.8));
      for (const [u, k] of [[knee - 0.12, 0.17], [knee + 0.14, 0.17], [tip - 0.04, 0.13]] as const) m.bar([u - 0.05, up(u), z], [u + 0.05, up(u), z], k, { ...iron, solid: false, cell: 9 }, 8);
      m.box(knee, up(knee) - 0.27, z, 0.34, 0.2, 0.05, { ...iron, solid: false, cell: 9 });
      // A rag hung over the end of it, with two tails (the third one's by the stave and short, for there one comes in under the arm): that is how one knows it from below, and which way the wind is.
      const [u0, u1, long] = way ? [tip - 0.92, tip - 0.14, 1] : [root + 0.72, root + 1.4, 0.5],
        mid = (u0 + u1) / 2,
        rag: Coat = { tex: 'cloth', tint: pink, glow: 0.45, double: true, sway: true, solid: false, cell: 9 },
        lap = (u: number, down: number): P => [u, up(u) - 0.09 - down * long, z + 0.02];
      m.quad(lap(u0, 0.75), lap(u1, 0.75), lap(u1, 0), lap(u0, 0), rag, [[0, 0.6], [0.6, 0.6], [0.6, 0], [0, 0]]);
      m.quad(lap(u0, 1.3), lap(u0 + 0.09, 1.26), lap(mid, 0.75), lap(u0, 0.75), rag, [[0, 1], [0.07, 0.97], [0.3, 0.6], [0, 0.6]]);
      m.quad(lap(u1 - 0.09, 1.26), lap(u1, 1.3), lap(u1, 0.75), lap(mid, 0.75), rag, [[0.53, 0.97], [0.6, 1], [0.6, 0.6], [0.3, 0.6]]);
      for (const u of [u0 + 0.06, u1 - 0.06]) m.bar([u - 0.035, up(u), z], [u + 0.035, up(u), z], 0.15, { ...line, solid: false }, 8);
      r.mark('ring', ...at);
      if (way) nest(m, side + 0.5, at[1] - 1.7, 1 + way * 3.6, i * 2 + (way > 0 ? 1 : 0));
    }
  });

  foot(m, r);

  // Out to the Harness: a plank walk off the brass, slung from two arms on the staves' heads.
  const [a, b]: [P, P] = [[6.5, 88.3, 5.4], [12.9, 88.02, 17.2]];
  for (const x of [8.5, 11.7]) {
    beam(m, [X + out - 0.3, 95.4, 4], [x, 95.5, 12], 0.4, 0.5, { ...iron, solid: false });
    beam(m, [X + out - 0.3, 91.6, 4], [x, 95.3, 12], 0.26, 0.32, { ...iron, solid: false });
    hanger(m, [x, 95.8, 12], [x, 88, 12], { hold: false });
  }
  walk(m, a, b, 2.8);
  walk(m, [13.3, 88.03, 15.2], [13.3, 88.03, 17.95], 3.3);
  for (const s of [-1, 1]) {
    const off = (p: P, y: number): P => [p[0] + s * 1.3, p[1] + y, p[2] - s * 0.7];
    for (const t of [0.18, 0.5, 0.82]) {
      const p: P = [a[0] + (b[0] - a[0]) * t, 88.1, a[2] + (b[2] - a[2]) * t];
      m.bar(off(p, -0.3), off(p, 1), 0.07, { ...timber, solid: false }, 5);
    }
    tube(m, [0.18, 0.34, 0.5, 0.66, 0.82].map((t, i): P => off([a[0] + (b[0] - a[0]) * t, 88.1, a[2] + (b[2] - a[2]) * t], i % 2 ? 0.8 : 0.95)), 0.05, { ...line, solid: false }, { n: 4, caps: false });
  }
  stageEdge(m, r);

  // First lift: washing. It gets the best wind in the valley, when there is one. From the foot one goes up beside it.
  const white = [0xfff6e6, 0xf6e8d0, 0xffffff, 0xf2d8cc, 0xfdf2dc, 0xe8e4d6, 0xfff8ec];
  for (const x of [-1.4, 7.4]) m.bar([x, 17, 4.6], [x, 21, 4.8], 0.12, { ...timber, solid: false }, 6);
  washing(m, [-1.4, 20.8, 4.8], [7.4, 20.8, 4.8], white, 1.9);

  // Second: the harbour-master's hut, no bigger than he needed.
  m.at(X - 4.3, DECKS[2], Z - 2.6, 0, () => {
    const wall = { ...plank, tint: green, foot: 0.3 };
    m.box(0, 0, -1.7, 3.4, 2.7, 0.12, wall, 'b');
    m.box(-1.64, 0, 0, 0.12, 2.68, 3.26, wall, 'b');
    m.box(1.64, 0, -1.03, 0.12, 2.68, 1.2, wall, 'b');
    m.box(-1.02, 0, 1.7, 1.4, 2.7, 0.12, wall, 'b');
    beam(m, [-0.94, 2.75, 0], [0.1, 3.5, 0], 4.2, 0.1, { tex: 'shingle', tint: 0xf0e0c4, solid: 'wood', cell: 3 });
    beam(m, [1.94, 2.75, 0], [0, 3.5, 0], 4.2, 0.1, { tex: 'shingle', tint: 0xe2ceac, solid: 'wood', cell: 3 });
    m.box(-0.9, 0.8, -1.2, 1.3, 0.08, 0.8, { ...boards, tint: 0xb0946e });
    m.zone('shelter', 0, 0, 0, 3.4, 2.7, 3.4);
  });
  // What came off the line, and what holds it on: a peg as they are over there, where the linen is.
  m.at(X - 3.4, 17, Z + 0.4, -Math.PI / 2, () => {
    for (const s of [-1, 1]) beam(m, [s * 0.34, 0, 1.3], [s * 0.2, 4.4, 0.95], 0.34, 0.3, { ...boards, tint: 0xf4dcb0, cell: 9 });
    tube(m, ring(0, 0, 0, 0.34, { n: 10 }).map(([u, , v]): P => [u * 1.5, 2.9 + v * 0.5, 1.06]), 0.09, { ...iron, solid: false }, { n: 5, caps: false });
  });
  lamp(m, r, X - 4.3, DECKS[2] + 3, Z - 2.4, { drop: 0.7, reach: 10, power: 2 });
  r.mark('page', X - 3.4, DECKS[2] + 1.3, Z + 0.4);

  // Under the third, the weather. It hangs about here, two hundred metres over the sill, and goes nowhere, like everything else. It is quite small.
  r.mist(X, 41.5, Z, 25, 8, 25, 0xfbf6ee, 0.085);
  // Somebody lets a bucket down into it. It is soft water, and nobody has paid for it.
  const [bx, by, bz]: P = [X - 6.9, DECKS[3], Z + 1.2];
  for (const s of [-1, 1]) m.bar([X - 4.7, by, bz + s * 1.1], [bx, by + 2.5, bz], 0.11, { ...timber, solid: false }, 6);
  m.bar([X - 3.6, by, bz], [bx, by + 2.5, bz], 0.09, { ...timber, solid: false }, 6);
  m.bar([bx, by + 2.5, bz], [bx, by - 5.6, bz], 0.045, { ...line, solid: false }, 4);
  turned(m, bx, by - 6.6, bz, [[0, 0.42], [0.95, 0.62], [0.95, 0.52], [0.7, 0.5], [0.7, 0]], 11, { ...boards, tint: green, solid: false });
  turned(m, X - 4.4, by, Z - 1.5, [[0, 0.62], [0.6, 0.78], [1.2, 0.66], [1.2, 0.56], [1.05, 0.55], [1.05, 0]], 12, { ...boards, tint: 0xe8c088, solid: 'wood' });
  // Up on the brass a needle leans, with the thread still in it. Whoever sewed this on will be back.
  const eye: P = [X - out - 0.3, 94.2, Z + 0.6];
  m.bar([X - 5, 88, Z + 1.6], [X - out - 0.62, 92.8, Z + 0.78], 0.04, { ...iron, solid: false }, 6, 0.15);
  tube(m, [[X - out - 0.62, 92.7, Z + 0.78], [X - out - 0.72, 93.4, Z + 0.9], [X - out - 0.3, 94.3, Z + 0.62], [X - out - 0.2, 93.6, Z + 0.5], [X - out - 0.6, 92.7, Z + 0.76]], 0.09, { ...iron, solid: false }, { n: 5, caps: false });
  tube(m, [[X - 5.2, 88.1, Z - 2.6], [X - 4.6, 88.1, Z - 1.2], [X - 4.9, 88.4, Z - 0.2], [X - 3.4, 91.4, Z + 0.3], [eye[0] - 0.2, eye[1] - 0.6, eye[2] + 0.1], [X - 3.1, 91, Z + 1.7], [X - 3.7, 88.1, Z + 2.4], [X - 5, 88.1, Z + 3]], 0.08, { ...line, solid: false }, { n: 5 });
  m.zone('wind', 0, 56, 0, 36, 13, 36, { way: [-3.2, 0, 0.6] });
  // On the fourth, a bench in the sun, and nobody on it.
  m.box(X - 4.4, DECKS[4] + 0.42, Z + 1, 0.6, 0.1, 3, { ...boards, tint: 0xf4e6cc });
  for (const s of [-1.2, 1.2]) m.box(X - 4.4, DECKS[4], Z + 1 + s, 0.5, 0.42, 0.12, deco(timber), 'tb');
  r.mark('bench', X - 4.4, DECKS[4] + 0.52, Z + 1, -Math.PI / 2);

  for (const i of [1, 3, 4]) lamp(m, r, X + 2.9, DECKS[i], Z - 3.9, { kind: 'post', h: 2.6, yaw: 0, reach: 11, power: 1.3 });
  r.mark('spawn.top', 8.5, 88.35, 9, Math.PI);
  r.mark('spawn.hut', X + 4, DECKS[2] + 0.1, Z, -Math.PI / 2);
};

/** What a pole `r` thick stands in, where it comes out of a stave's outer face at x: a plate with four bolts and a collar, which looks up by `lean`. */
function shoe(m: Mason, x: number, y: number, z: number, r: number, lean: number) {
  const c: Coat = { ...iron, tint: 0x7c8890, solid: false, cell: 99 },
    [w, h] = [r * 4, r * 5];
  m.box(x + 0.045, y - h / 2, z, 0.09, h, w, c, 'w');
  m.bar([x + 0.05, y, z], [x + 0.05 + Math.cos(lean) * r * 2.4, y + Math.sin(lean) * r * 2.4, z], r * 1.35, c, 8);
  for (const u of [-1, 1]) for (const v of [-1, 1]) m.box(x + 0.105, y + v * (h / 2 - 0.07) - 0.035, z + u * (w / 2 - 0.07), 0.05, 0.07, 0.07, { ...c, tint: 0xb4bec4 }, 'wtb');
}
/** A small one out on two arms, to come down on, sewn on with a cross. */
function nest(m: Mason, x: number, y: number, z: number, n: number) {
  const { x: X, z: Z, gap, thick } = STAVE,
    root = X + gap + thick - 0.1,
    tint = [0xf6e2c0, 0xc8886a, 0xf2f0e6, 0x9cc4a8, 0xe8bc80][n % 5];
  button(m, x, y, z, { r: 1.85, rim: 0.32, wide: 0.6, thick: 0.4, n: 16, coat: { ...boards, tex: 'bone', uv: 2, cell: 9 }, tints: [tint] });
  for (const s of [-1, 1]) tube(m, [[x - 0.5, y - 0.1, z - s * 0.5], [x - 0.3, y + 0.06, z - s * 0.3], [x + 0.3, y + 0.06, z + s * 0.3], [x + 0.5, y - 0.1, z + s * 0.5]], 0.07, { ...line, solid: false }, { n: 5, caps: false });
  for (const s of [-1, 1]) {
    const q = Math.max(Z - 3.2, Math.min(Z + 3.2, z + s * 0.8));
    beam(m, [root, y - 0.5, q], [x + 0.8, y - 0.5, z + s * 0.8], 0.18, 0.2, { ...timber, cell: 9 });
    beam(m, [root, y - 2.9, q], [x - 0.9, y - 0.6, z + s * 0.8], 0.14, 0.16, deco(timber));
    // Each let into a pocket of iron.
    for (const [Y, k] of [[y - 0.5, 0.36], [y - 2.86, 0.3]]) m.box(root + 0.19, Y - k * 0.7, q, 0.18, k * 1.4, k, { ...iron, tint: 0x7c8890, solid: false, cell: 99 }, 'w');
  }
}

/** The foot: a big one that the staves stand in, one by the door from the town, one with a hole in it that nobody dug, and the wash. */
function foot(m: Mason, r: Parameters<Shape>[1]) {
  const { x: X, z: Z, gap, thick, deep } = STAVE,
    out = gap + thick,
    [hx, , hz] = r.doors['cr-behind'].at,
    big = 9,
    pale: Coat = { ...boards, uv: 4, cell: 2.2 };
  button(m, X, 0, Z, { r: big, rim: 0.32, wide: 1.4, thick: 0.55, n: 36, out: [out, deep / 2], coat: pale, tints: [0xf0e2ca, 0xe6d6bc, 0xf6ecd8], inlay: [[2, 0.5, 0x7cb898], [2.7, 0.22, 0xe09860]], edge: { ...pale, tint: 0xc8ae8c } });
  m.box(X, -0.3, Z, gap * 2, 0.3, deep, { ...pale, tint: 0xe6d6bc });
  // By the door.
  const door: P = [13, 0, 13.7];
  button(m, ...door, { r: 3.5, rim: 0.16, wide: 0.8, thick: 0.45, n: 22, coat: { ...boards, tex: 'bone', uv: 3, cell: 2.2 }, tints: [0xd88c68, 0xe49c78, 0xcc7e5c] });
  walk(m, [14.3, 0.26, 16.4], [14.3, 0.03, 17.95], 2.7);
  townGate(m, r, door[0], door[2], 3.5);
  walk(m, [8.0, 0.36, 7.3], [11.3, 0.32, 11.5], 2.4);
  // Round the hole. Warm air comes up it, and somebody else's light with it.
  button(m, hx, 0, hz, { r: 4.1, wide: 0.9, thick: 0.45, n: 24, out: 1.7, coat: { ...boards, tex: 'corduroy', uv: 3, cell: 2 }, tints: [0xf0b8a4], edge: { ...boards, tex: 'corduroy', uv: 2, tint: 0xe0987e } });
  tube(m, ring(hx, 0.08, hz, 1.86, { n: 20 }), 0.17, line, { n: 6, caps: false });
  walk(m, [X - big * 0.7, 0.36, Z + big * 0.62], [hx + 2.9, 0.32, hz - 2.4], 2.2);
  m.lamp(hx, -0.6, hz, 0xffb060, 9, 1.8);
  r.halo(hx, 0.1, hz, 0xffb060, 4.4, 0.4, 0.15);
  r.mark('hole', hx, 0, hz);
  // The two small ones hang on by a thread, as buttons do, each from the mast its washing goes up from.
  for (const [from, to] of [[[X - out, 26, Z - 1], [hx - 3.4, 5.4, hz + 0.6]], [[X + out, 26, Z + 3], [10.2, 5.8, 15.4]]] as [P, P][]) cable(m, from, to, { r: 0.09, sag: 0.5, hold: false, tint: 0xf0e4c8 });

  // Everybody who was on board tied her up, each with their own bit of washing line. For the look of the thing.
  const tied = [0xfff0d0, 0xe89068, 0x8cd4a4, 0xffe0a0, 0xc49cd0, 0xfff0d0, 0xf0b860, 0x80c4c0, 0xf8c0b0];
  tied.forEach((t, i) => shank(m, 2 + i * 0.5 + (i % 3) * 0.14, 1 + (i % 2), 0.08 + (i % 3) * 0.03, t, i % 3 ? 1 : -1));

  // The hawser she would be tied up with, if she had anywhere to go, lies in turns round the foot of both staves: two on the floor and one on
  // top. It keeps whoever stands there an arm's length off, and leaves the camera somewhere to be. Not where the lacing starts: that one climbs.
  const heavy = (pts: P[], i: number) => tube(m, pts, 0.33, { ...line, tint: [0xd8c4a0, 0xc8b48e, 0xe6d4b0][i], solid: 'cloth', cell: 4 }, { n: 7 }),
    lace = Z + hole(1) * 1.8;
  for (const s of [-1, 1]) for (const [i, [off, y]] of ([[0.33, 0.32], [0.98, 0.32], [0.64, 0.8]] as const).entries()) {
    const face = X + s * (out + off),
      end = deep / 2 + off,
      c = 0.3 + off * 0.4,
      root = X + s * (gap + 0.1 + i * 0.07);
    heavy([[root, y, Z - end], [face - s * c, y, Z - end], [face, y, Z - end + c], [face, y, Z + end - c], [face - s * c, y, Z + end], [root, y, Z + end]], i);
    // Inside there is only room for one, and low enough for the camera to look over it.
    if (i) continue;
    for (const [a, b] of [[Z - deep / 2 + 0.1, lace - 1], [lace + 1, Z + deep / 2 - 0.1]]) if (b - a > 0.7) heavy([[X + s * (gap - 0.33), y, a], [X + s * (gap - 0.33), y, b]], i);
  }

  // The wash: a basket the size of a room. It stands where one comes down.
  const wash: P = [15.1, 0, -0.6],
    wicker: Coat = { tex: 'twist', tint: 0xd8a868, solid: 'wood', uv: 1.2, cell: 3 };
  turned(m, wash[0], -0.5, wash[2], [[0, 2.2], [0.9, 2.5], [1.7, 2.66]], 18, wicker, { caps: 'bottom' });
  turned(m, wash[0], -0.5, wash[2], [[0.8, 2.36], [1.7, 2.5]], 18, { ...wicker, tint: 0xa87c4c }, { inner: true, caps: false });
  tube(m, ring(wash[0], 1.2, wash[2], 2.6, { n: 22 }), 0.13, { ...wicker, solid: false }, { n: 6, caps: false });
  const linen = (h: number): Coat => ({ tex: 'cloth', tint: [0xfffaf0, 0xf6e6d4, 0xf0d4c8][h], solid: 'cloth', uv: 2, cell: 2 });
  turned(m, wash[0], 0, wash[2], [[0.55, 2.44], [0.95, 2], [1.12, 1.1], [1.18, 0.02]], 14, linen(0), { caps: false });
  for (const [i, [dx, dz, s]] of ([[-1.1, 0.7, 0.9], [0.9, 1, 1.05], [0.6, -1.1, 1], [-0.9, -1, 0.8]] as const).entries()) turned(m, wash[0] + dx, 0.8, wash[2] + dz, [[0, s], [0.28, s * 0.8], [0.42, s * 0.3], [0.44, 0.02]], 9, linen(i % 3), { caps: false });
  for (const s of [-1, 1]) beam(m, [X + big - 1.2, -0.5, Z - 1.6 + s * 1.2], [wash[0] + 1.6, -0.5, wash[2] + s * 1.2], 0.3, 0.34, timber);

  // The town's lines go up from here with the sheets on, to the underside of the first floor.
  const sheets = [0xffffff, 0xfdf0dc, 0xf4dcd0, 0xfff8ec, 0xf2e8d4, 0xffffff];
  m.bar([10.2, 0.2, 15.4], [10.2, 5.6, 15.4], 0.13, { ...timber, solid: 'wood' }, 6);
  washing(m, [10.2, 5.4, 15.4], [5.4, 16.3, 5.9], sheets, 2.3);
  m.bar([hx - 3.4, 0.2, hz + 0.6], [hx - 3.4, 5.4, hz + 0.6], 0.13, { ...timber, solid: 'wood' }, 6);
  washing(m, [hx - 3.4, 5.1, hz + 0.6], [-0.6, 16.3, 5.6], sheets.slice().reverse(), 2.3);

  clutter(m, X + 4.2, 0, Z - 5, -1.2, ['basket', 'basket'], {});
  // And the mangle, with a sheet half through it, and two heaps that are next.
  m.at(-1.9, 0, 5, 0.9, () => {
    for (const s of [-1, 1]) {
      m.box(s * 1.2, 0.2, 0, 0.2, 1.9, 0.34, { ...boards, tint: green, cell: 9 });
      m.box(s * 1.2, 0, 0, 0.26, 0.2, 1.5, { ...boards, tint: green, cell: 9 });
    }
    m.box(0, 2.1, 0, 2.8, 0.16, 0.44, { ...boards, tint: green, cell: 9 });
    for (const y of [1.05, 1.53]) m.bar([-1.1, y, 0], [1.1, y, 0], 0.235, { ...boards, tint: 0xf0dcb8, cell: 9 }, 9);
    tube(m, ring(0, 0, 0, 0.62, { n: 14 }).map(([u, , v]): P => [1.48, 1.53 + v, u]), 0.06, { ...iron, solid: false }, { n: 5, caps: false });
    for (const a of [0, 1, 2]) m.bar([1.48, 1.53 + Math.cos(a * 2.1) * 0.6, Math.sin(a * 2.1) * 0.6], [1.48, 1.53, 0], 0.04, { ...iron, solid: false }, 4);
    m.bar([1.2, 1.53, 0], [1.6, 1.53, 0], 0.07, { ...iron, solid: false }, 5);
    const wet: Coat = { tex: 'lint', tint: 0xfff4e4, solid: false, double: true, uv: 2, cell: 9 },
      way: [number, number][] = [[0.5, -1.7], [0.95, -1.1], [1.28, -0.35], [1.29, 0.3], [0.98, 0.7], [0.4, 0.95], [0.12, 1.3], [0.06, 2.1]];
    for (let i = 0; i + 1 < way.length; i++) m.quad([0.9, ...way[i]], [-0.9, ...way[i]], [-0.9, ...way[i + 1]], [0.9, ...way[i + 1]], wet);
    turned(m, 0, 0, -1.25, [[0, 0.62], [0.3, 0.74], [0.62, 0.78], [0.62, 0.68], [0.5, 0.6], [0.66, 0.02]], 11, { tex: 'twist', tint: 0xd8a868, solid: 'wood', uv: 0.8 }, { caps: false });
    // What has been through it already, all round it, so that nobody has their back to the rollers.
    for (const [x, z, s, t] of [[-0.85, -0.95, 0.72, 0xf0d4c8], [0.95, -0.95, 0.66, 0xfff4e4], [1.95, 0.15, 0.62, 0xfffaf0], [0, 1.05, 0.95, 0xfff4e4]] as const)
      turned(m, x, 0, z, [[0, s], [0.4, s * 0.94], [0.66, s * 0.6], [0.78, 0.02]], 9, { tex: 'lint', tint: t, solid: 'cloth', uv: 1.5 }, { caps: false });
  });
  m.small(() => {
    for (const [x, z, s, t] of [[0.6, 7.7, 0.62, 0xf0b8a4], [1.7, 8.3, 0.48, 0x9cd0b4]] as const) turned(m, x, 0, z, [[0, s], [s * 0.35, s * 0.96], [s * 0.7, s * 0.6], [s * 0.85, 0.02]], 9, { tex: 'lint', tint: t, solid: false, uv: 1.5 }, { caps: false });
  });
  lamp(m, r, 11, 0.02, 12, { kind: 'post', h: 3, yaw: -1, reach: 12, power: 1.6 });
  lamp(m, r, hx + 2.6, 0.02, hz + 1.6, { kind: 'post', h: 3, yaw: -1.4, reach: 12, power: 1.2 });
}
