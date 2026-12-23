import { gable, glass, railing, type RoofSpec } from '../kit';
import { ground, land, strip } from '../land';
import { Frame, hex, type Mesher, type V3 } from '../mesher';
import type { Brush, Deck, P2, Part } from '../section';
import { M } from '../shaders';

/**
 * Gladstone Park, and the shops that face it across Booth Street.
 *
 * Most of it hangs off the sandstone wall along Darling Street, so places are given as `W(s, d)`: `s` metres along the
 * wall from the corner of Eaton Street, `d` metres in from it. The hill is a five-metre LiDAR model that smooths the
 * wall away, so the bank behind it is built back up as decks, and the stairs climb through the gaps.
 */
const O: P2 = [-215.3, -18.3], U: P2 = [-0.9029, -0.4299];
const W = (s: number, d: number): P2 => [O[0] + U[0] * s + U[1] * d, O[1] + U[1] * s - U[0] * d];

const STONE = '#b0a288', PALE = '#c8bb9e', AGED = '#9d9482', IRON = '#2f4139', PIPE = '#a9aeac';
const GREEN = ['#6f8f4c', '#7f9f56', '#5f8045', '#8dab60'], LIME = ['#c3cb45', '#d2d85c', '#b0bd3f', '#a3b548'], PLUM = ['#6b4450', '#7d5260', '#59394a', '#8a5f66'];

/** How far the bank stands above the smoothed hill, going in from the wall. */
const BANK: [number, number][] = [[0, 0.95], [6, 0.95], [9, 0.6], [13, 0.2], [17, 0]];
const bank = (s: number): Deck['line'] => BANK.map(([d, up]) => [...W(s, d), up]);
/** Depth of the stairs, and the gaps in the wall: stair, the two gated flights beside the toilets, and the shelter. */
const DEEP = 3.4, GAPS = { mid: [37.7, 42.9], left: [13.6, 14.9], right: [21.9, 23.2], shelter: [67.6, 74.4] };
const band = (s0: number, s1: number): Deck => ({ p: [W(s0, 0), W(s1, 0), W(s1, DEEP), W(s0, DEEP)], line: bank((s0 + s1) / 2) });

/** A flight of steps: bottom left and right as you face it, then top left and right. */
interface Flight { a: P2; b: P2; c: P2; d: P2; n: number; up: number }
const CORNER: Flight = { a: [-212.3, -14.6], b: [-214.6, -18.1], c: [-215.2, -12.6], d: [-217.5, -16.1], n: 10, up: 0.92 };
const MID: Flight = { a: W(37.7, 0), b: W(42.9, 0), c: W(38.6, DEEP), d: W(42, DEEP), n: 9, up: 0.95 };
const WEST: Flight = { a: [-291.2, -53.8], b: [-294.9, -53.8], c: [-289.4, -48.6], d: [-292, -47.8], n: 11, up: 0.95 };
const half = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const climb = (f: Flight): Deck => ({ p: [f.a, f.b, f.d, f.c], line: [[...half(f.a, f.b), 0], [...half(f.c, f.d), f.up]] });

/** The terrace that ramps down from the west stair to Booth Street, and the lawn easing down to the Eaton Street fence. */
const RAMP: Deck = {
  p: [[-295, -53.6], [-313.4, -38.9], [-312, -36.9], [-304, -43.6], [-299, -46.9], [-291, -46.4], [-291.4, -48]],
  line: [[-291.5, -47.4, 0.88], [-299, -47.8, 0.8], [-306, -43, 0.45], [-313, -38, 0]],
};
const EASE: Deck[] = [[-14.6, -11.8, 0.85], [-11.8, -9.6, 0.62], [-9.6, -7.2, 0.4], [-7.2, -4.4, 0.18]].map(([z0, z1, up]) => ({
  p: z0 < -14 ? [[-212.3, z0], [-212, z1], [-217.2, z1], [-215.3, -12.5]] : [[-212, z0], [-211.9, z1], [-217.2, z1], [-217.2, z0]],
  line: [[-212, (z0 + z1) / 2, 0], [-217, (z0 + z1) / 2, up]],
}));

const DECKS: Deck[] = [
  climb(CORNER), climb(MID), climb(WEST), RAMP, ...EASE,
  band(0, GAPS.left[0]), band(GAPS.left[1], GAPS.right[0]), band(GAPS.right[1], GAPS.mid[0]), band(GAPS.mid[1], GAPS.shelter[0]),
  { p: [W(GAPS.shelter[1], 0), WEST.a, WEST.c, W(GAPS.shelter[1], DEEP)], line: bank(78) },
  // Everything behind that band, from the top of the corner stair round to the top of the west one.
  {
    p: [CORNER.d, W(6, DEEP), W(38.6, DEEP), W(42, DEEP), W(GAPS.shelter[1], DEEP), WEST.c, WEST.d, [-291.4, -46.7], [-288.4, -39.2], [-289.6, -36], W(74, 17), W(1, 17), [-217.2, -4.4], [-217.2, -11.8], CORNER.c],
    line: bank(40),
  },
];

/** A box of clipped foliage along a line, following the ground a metre at a time. */
function hedge(b: Brush, p: P2, q: P2, wide: number, high: number, tones: string[], o: { lift?: number; flowers?: string; dabs?: number } = {}) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.1)), t = tones.map(hex), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
  for (let k = 0; k < n; k++) {
    const x = p[0] + ux * l * ((k + 0.5) / n), z = p[1] + uz * l * ((k + 0.5) / n), y = ground(x, z) + (o.lift ?? 0), m = b.chunks.at(x, z), f = new Frame(x, y, z, ux, uz), e = l / n / 2 + 0.02;
    m.box(f, -e, -0.35, -wide / 2 + 0.06, e, high - 0.06, wide / 2 - 0.06, tones[0], M.PLAIN, `d${k ? 'l' : ''}${k < n - 1 ? 'r' : ''}`);
    const put = (u: number, v: number, w: number, nrm: V3, c = t[Math.floor(b.rand() * t.length)], size = 0.42) => b.leaves.add(...f.at(u, v, w), size * (0.75 + b.rand() * 0.5), nrm, 0.01 + b.rand() * 0.98, c);
    const count = Math.round((o.dabs ?? 6) * (wide * 0.6 + high * 1.2) * e * 2);
    for (let i = 0; i < count; i++) {
      const r = b.rand(), u = (b.rand() * 2 - 1) * e, c = o.flowers && b.rand() < 0.22 ? hex(o.flowers) : undefined;
      if (r < 0.4) put(u, high, (b.rand() - 0.5) * wide, [0, 1, 0], c, c ? 0.24 : 0.42);
      else { const s = r < 0.7 ? 1 : -1; put(u, 0.1 + b.rand() * (high - 0.1), (s * wide) / 2, [-uz * s, 0.35, ux * s], c, c ? 0.24 : 0.42); }
    }
  }
  const nx = (-uz * wide) / 2, nz = (ux * wide) / 2;
  b.solids.push({ top: ground(...half(p, q)) + (o.lift ?? 0) + high, p: [[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]] });
}

/** Coursed sandstone between two points: its foot on the street side's ground, its coping level with what it holds up. */
function retaining(b: Brush, p: P2, q: P2, tall: (x: number, z: number) => number, thick = 0.42) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.8));
  for (let k = 0; k < n; k++) {
    const at = (t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [ax, az] = at(k / n), [bx, bz] = at((k + 1) / n);
    const y0 = land(ax, az), y1 = land(bx, bz), h0 = tall(ax, az), h1 = tall(bx, bz), m = b.chunks.at(ax, az), f = Frame.wall(ax, az, bx, bz, 0), w = l / n;
    const face = (lo: number, hi: number, z0: number, z1: number, c: string, kind: number) => {
      const a = (x: number, up: number, z: number): V3 => { const t = x / w; return f.at(x, (y0 + (y1 - y0) * t) + (up >= 0 ? (h0 + (h1 - h0) * t) * up : up), z); };
      m.poly([a(0, lo, z1), a(w, lo, z1), a(w, hi, z1), a(0, hi, z1)], c, kind, [k * w * 1.4, 0, (k + 1) * w * 1.4, 0, (k + 1) * w * 1.4, (hi - lo) * h1 * 1.5, k * w * 1.4, (hi - lo) * h0 * 1.5]);
      m.poly([a(w, lo, z0), a(0, lo, z0), a(0, hi, z0), a(w, hi, z0)], c, kind);
      m.poly([a(0, hi, z1), a(w, hi, z1), a(w, hi, z0), a(0, hi, z0)], c, M.RENDER);
    };
    face(-0.3, 0.88, -thick / 2, thick / 2, AGED, M.STONE);
    face(0.88, 1, -thick / 2 - 0.05, thick / 2 + 0.07, PALE, M.RENDER);
  }
  b.segs.push([...p, ...q]);
}

/** A squat pier of rock-faced blocks with a bevelled cap. */
function pier(b: Brush, [x, z]: P2, y0: number, y1: number, r = 0.4, turn: P2 = U) {
  const m = b.chunks.at(x, z), f = new Frame(x, 0, z, turn[0], turn[1]);
  m.box(f, -r, y0 - 0.4, -r, r, y1 - 0.16, r, STONE, M.STONE, 'td');
  m.box(f, -r - 0.05, y1 - 0.16, -r - 0.05, r + 0.05, y1, r + 0.05, PALE, M.RENDER, 'd');
  b.solids.push({ top: y1, p: [f.at(-r, 0, r), f.at(r, 0, r), f.at(r, 0, -r), f.at(-r, 0, -r)].map(([u, , v]): P2 => [u, v]) });
}

/** Treads laid on the slope you walk up, stone cheeks sloping down to a pier either side, and a pipe rail. */
function flight(b: Brush, { a, b: e, c, d, n }: Flight, rail: number, posts: number) {
  const mix = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const at = (t: number, s: number) => mix(mix(a, c, t), mix(e, d, t), s), level = (t: number, s = 0.5) => ground(...at(Math.min(0.985, Math.max(0.015, t)), Math.min(0.97, Math.max(0.03, s))));
  const m = b.chunks.at(...at(0.5, 0.5));
  for (let k = 0; k < n; k++) {
    const t0 = k / n, t1 = (k + 1) / n, y0 = level(t1, 0) + 0.035, y1 = level(t1, 1) + 0.035;
    const [q0, q1, q2, q3] = ([[t0, 0, y0], [t0, 1, y1], [t1 + 0.02, 1, y1], [t1 + 0.02, 0, y0]] as const).map(([t, s, y]): V3 => { const [x, z] = at(t, s); return [x, y, z]; });
    m.poly([q0, q1, q2, q3], k % 3 ? '#d6ccb4' : '#cabfa6', M.RENDER, undefined, [0, 1, 0]);
    // A worn, pale lip over a shaded riser.
    const low = (v: V3, by: number): V3 => [v[0], v[1] - by, v[2]];
    m.poly([low(q0, 0.055), low(q1, 0.055), q1, q0], '#e4dbc4', M.PLAIN); m.poly([low(q0, 0.3), low(q1, 0.3), low(q1, 0.055), low(q0, 0.055)], '#95897a', M.RENDER);
  }
  for (const s of [0, 1]) {
    // The cheek: thick enough to sit on, a hand's height above the treads.
    const p = at(0, s), q = at(1, s), l = Math.hypot(q[0] - p[0], q[1] - p[1]), f = new Frame(p[0], 0, p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l), g0 = level(0, s), g1 = level(1, s), y0 = g0 + 0.72, y1 = g1 + 0.5, r = 0.21;
    const v = (x: number, y: number, z: number) => f.at(x, y, z);
    for (const w of [-r, r]) m.poly([v(0, g0 - 0.5, w), v(l, g0 - 0.5, w), v(l, y1, w), v(0, y0, w)], STONE, M.STONE, [0, 0, l * 1.4, 0, l * 1.4, (y1 - g0) * 1.4, 0, (y0 - g0) * 1.4]);
    m.poly([v(0, y0, r), v(l, y1, r), v(l, y1, -r), v(0, y0, -r)], PALE, M.RENDER);
    b.segs.push([...p, ...q]);
    pier(b, p, g0, g0 + 1.3, 0.42, [f.ux, f.uz]);
    pier(b, q, g1 - 0.4, g1 + 1, 0.36, [f.ux, f.uz]);
  }
  const R = (t: number, h: number): V3 => { const [x, z] = at(t, rail); return [x, level(t) + h, z]; };
  for (const t of [0.06, 0.5, 0.97]) m.rod(R(t, 0), R(t, 0.92), 0.026, 0.026, PIPE, 5);
  m.rod(R(0.06, 0.92), R(0.97, 0.92), 0.03, 0.03, PIPE, 6);
  // Little white cast posts across the top. Not solid: meeting one head-on would stop a walk up the steps.
  for (let k = 0; k < posts; k++) {
    const [x, z] = at(1.1, (k + 0.75) / (posts + 0.5)), y = ground(x, z);
    m.rod([x, y - 0.1, z], [x, y + 0.2, z], 0.14, 0.11, '#e6e9e6', 8); m.rod([x, y + 0.2, z], [x, y + 0.86, z], 0.09, 0.075, '#eef0ec', 8);
    m.rod([x, y + 0.86, z], [x, y + 0.93, z], 0.14, 0.14, '#e6e9e6', 8); m.blob([x, y + 1.02, z], [0.1, 0.1, 0.1], '#eef0ec', 1, 0, 6);
  }
}

/** The toilets: putty-coloured blockwork under a low iron gable, up on the bank with a gated flight at each end. */
function toilets(b: Brush) {
  const [x0, x1] = [15.6, 21.2], [ax, az] = W(x0, 0.95), [bx, bz] = W(x1, 0.95), m = b.chunks.at(ax, az), street = land(...W(18.4, 0)), y = street + 1, f = Frame.wall(ax, az, bx, bz, y), w = x1 - x0, dp = 4.9;
  const wall = '#beb39c', trim = '#8f8674', eave = 2.55;
  m.box(f, 0, -0.9, -dp, w, eave, 0, wall, M.BOARD, 'td');
  const s: RoofSpec = { c: '#8b877e', kind: M.IRON, trim: '#d0c7b2', wall, wallKind: M.BOARD, over: 0.35, side: 0.35 };
  gable(m, f, w, dp, eave, 0.3, s);
  for (const [x, wide] of [[1.15, 0.5], [2.7, 0.46], [4.35, 0.78]]) {
    m.box(f, x - wide / 2 - 0.05, 1.68, 0, x + wide / 2 + 0.05, 2.34, 0.04, trim, M.PLAIN, 'b');
    glass(m, f, x - wide / 2, 1.73, x + wide / 2, 2.29, 0.05);
  }
  for (const x of [0.24, w - 0.24]) m.box(f, x - 0.08, 1.2, 0, x + 0.08, 1.42, 0.03, '#8a3b34', M.PLAIN, 'b');
  m.rod(f.at(0.45, 0, 0.06), f.at(0.45, eave, 0.06), 0.035, 0.035, '#a59a83', 5);
  m.rod(f.at(1.2, eave + 0.2, -1.4), f.at(1.2, eave + 1.3, -1.4), 0.04, 0.04, '#8f9294', 5);
  b.solids.push({ top: y + eave + 0.7, p: [W(x0, 0.95), W(x1, 0.95), W(x1, 5.85), W(x0, 5.85)] });
  for (const [s0, s1] of [GAPS.left, GAPS.right]) {
    const n = 7, lo = land(...W((s0 + s1) / 2, 0)), hi = y - 0.05, g = Frame.wall(...W(s0, 0), ...W(s1, 0), 0);
    for (let k = 0; k < n; k++) m.box(g, 0, lo - 0.4, -((k + 1) * DEEP) / n - 0.02, s1 - s0, lo + ((k + 1) * (hi - lo)) / n, (-k * DEEP) / n, k % 2 ? PALE : '#cdbd9a', M.RENDER, 'bdlr');
    for (const x of [s0, s1]) {
      const p = W(x, 0), q = W(x, DEEP), wing = Frame.wall(p[0], p[1], q[0], q[1], 0);
      m.box(wing, 0, lo - 0.3, -0.12, DEEP, lo + 1.25, 0.12, AGED, M.STONE, 'd');
      pier(b, W(x + (x === s0 ? -0.36 : 0.36), 0), lo, lo + 1.55, 0.4);
    }
    // The iron gate at the top.
    railing(m, g.at(0, hi, -DEEP + 0.1), g.at(s1 - s0, hi, -DEEP + 0.1), 1.7, '#3b4147', M.BARS);
    b.segs.push([...W(s0, 0), ...W(s1, 0)]);
  }
  // Star jasmine spilling over the wall in front.
  for (let k = 0; k < 7; k++) { const [x, z] = W(15.9 + k * 0.85, 0.45), at = street + 1.32; b.leaves.clump([x, at, z], [0.6, 0.36, 0.42], 13, 0.34, [...GREEN, '#f6f3e6'].map(hex), b.rand, 0.8); }
}

/** The waiting shed cut into the bank: cream brick piers, a deep fascia with the park's name, and a bench round two sides. */
function shelter(b: Brush) {
  const [s0, s1] = GAPS.shelter, [ax, az] = W(s0 + 0.5, -0.15), [bx, bz] = W(s1, -0.15), m = b.chunks.at(ax, az), y = Math.max(land(...W(s0, 0)), land(...W(s1, 0))) + 0.05, f = Frame.wall(ax, az, bx, bz, y), w = s1 - s0 - 0.5, dp = 3.35;
  const brick = '#ded6bf', pale = '#f3eddc', top = 2.45;
  const wall = (x0: number, z0: number, x1: number, z1: number, lo = -0.5, hi = top) => m.box(f, x0, lo, z0, x1, hi, z1, brick, M.BRICK, 'td');
  // Piers either side of the opening, the west wall, and the back and east walls with their unglazed windows.
  wall(0, -0.5, 1.15, 0); wall(w - 1.15, -0.5, w, 0); wall(w - 0.24, -dp, w, -0.5);
  wall(0, -dp, w, -dp + 0.24, -0.5, 1.45); wall(0, -dp, w, -dp + 0.24, 2.15); for (const [x0, x1] of [[0, 0.9], [2.5, 3.6], [5.2, w]]) wall(x0, -dp, x1, -dp + 0.24, 1.45, 2.15);
  wall(0, -dp, 0.24, -0.5, -0.5, 1.15); wall(0, -1, 0.24, -0.5); wall(0, -dp, 0.24, -dp + 0.7);
  { const p = f.at(w / 2, 0, -0.02), q = f.at(w / 2, 0, -dp + 0.1); strip(m, p[0], p[2], q[0], q[2], w - 0.1, '#8b7f78', M.RENDER, 0.05); }
  m.box(f, -1, top, -dp - 0.2, w + 0.35, top + 0.5, 0.6, pale, M.RENDER);
  m.box(f, -1.06, top + 0.5, -dp - 0.26, w + 0.41, top + 0.6, 0.66, '#f1ecdc', M.PLAIN);
  b.signs.add(f, w * 0.62, top + 0.02, 0.604, 4.3, 0.46, 'G L A D S T O N E   P A R K', '#f3eddc', '#5d4a3b');
  const bench = '#4b443f';
  for (const [h, z] of [[0.45, 0.62], [0.72, 0.3], [0.92, 0.28]]) {
    m.box(f, 0.4, h, -dp + 0.26, w - 0.3, h + 0.07, -dp + z + (h < 0.5 ? 0 : 0.04), bench, M.PLAIN);
    m.box(f, w - 0.26 - (h < 0.5 ? 0.42 : 0.06), h, -dp + 0.3, w - 0.26, h + 0.07, -0.7, bench, M.PLAIN);
  }
  for (const x of [0.7, 2.4, 4.1, 5.6]) m.box(f, x, 0, -dp + 0.32, x + 0.06, 0.45, -dp + 0.58, bench, M.PLAIN, 'd');
  const q = (x: number, z: number): P2 => { const v = f.at(x, 0, z); return [v[0], v[2]]; };
  const lump = (x0: number, z0: number, x1: number, z1: number) => b.solids.push({ top: y + top, p: [q(x0, z1), q(x1, z1), q(x1, z0), q(x0, z0)] });
  lump(0, -0.5, 1.15, 0); lump(w - 1.15, -0.5, w, 0); lump(0, -dp, w, -dp + 0.7); lump(0, -dp, 0.24, 0); lump(w - 0.7, -dp, w, 0);
}

/** The oval name board on its post by the west stair. */
function oval(b: Brush, x: number, z: number, way: number) {
  const m = b.chunks.at(x, z), y = land(x, z), h = 3;
  m.rod([x, y - 0.1, z], [x, y + h - 0.2, z], 0.045, 0.045, '#8d8f88', 6);
  for (const s of [1, -1]) {
    const f = new Frame(x, y + h + 0.1, z, Math.cos(way) * s, Math.sin(way) * s), ring = (rx: number, ry: number, d: number): V3[] => Array.from({ length: 20 }, (_, i) => f.at(Math.cos(i * 0.3142) * rx, Math.sin(i * 0.3142) * ry, d));
    m.poly(ring(0.72, 0.42, 0.02), '#7a5a46', M.PLAIN); m.poly(ring(0.66, 0.36, 0.03), '#f1e9d2', M.PLAIN);
    b.signs.add(f, 0, 0.01, 0.04, 0.98, 0.19, 'GLADSTONE', '#f1e9d2', '#6d5140'); b.signs.add(f, 0, -0.2, 0.04, 0.5, 0.19, 'PARK', '#f1e9d2', '#6d5140');
  }
  b.discs.push([x, z, 0.08]);
}

/** A tall park lamp. */
function lamp(m: Mesher, x: number, z: number) {
  const y = ground(x, z);
  m.rod([x, y - 0.2, z], [x, y + 4.6, z], 0.07, 0.045, '#7f8a88', 7); m.rod([x, y + 4.6, z], [x, y + 4.95, z], 0.1, 0.2, '#4a5455', 8); m.rod([x, y + 4.95, z], [x, y + 5, z], 0.24, 0.24, '#4a5455', 8);
}

/** The playground under its blue sail: a frame with a slide, a climbing rock, and the council's green cabinet by the fence. */
function playground(b: Brush) {
  const at = (x: number, z: number, h: number): V3 => [x, ground(x, z) + h, z], m = b.chunks.at(-217, 6), sail = '#7fa3cc';
  const P: [number, number, number][] = [[-221, 1.6, 4.6], [-214.2, 0.8, 3.4], [-212.6, 14.8, 4.8], [-220.6, 19, 3.6]];
  for (const [x, z, h] of P) { m.rod(at(x, z, -0.2), at(x, z, h + 0.15), 0.1, 0.08, '#8f9793', 7); b.discs.push([x, z, 0.12]); }
  // The cloth sags, and its edges draw in between the posts.
  const n = 8, cloth = (u: number, v: number): V3 => {
    const pull = (t: number) => 0.13 * 4 * t * (1 - t), a = pull(v) + (1 - 2 * pull(v)) * u, c = pull(u) + (1 - 2 * pull(u)) * v, Q = P.map(([x, z, h]) => at(x, z, h));
    const mix = (k: number) => (Q[0][k] * (1 - a) + Q[1][k] * a) * (1 - c) + (Q[3][k] * (1 - a) + Q[2][k] * a) * c;
    return [mix(0), mix(1) - 0.7 * 4 * u * (1 - u) * v * (1 - v), mix(2)];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m.poly([cloth(i / n, j / n), cloth(i / n, (j + 1) / n), cloth((i + 1) / n, (j + 1) / n), cloth((i + 1) / n, j / n)], sail, M.PLAIN);
  // Frame, deck and slide.
  const f = new Frame(-217.2, ground(-217.2, 7), 7, 0.2, 0.98), yellow = '#e2b93c', red = '#b8483d';
  for (const x of [-1, 1]) for (const z of [-0.9, 0.9]) m.rod(f.at(x, 0, z), f.at(x, 2.7, z), 0.06, 0.06, yellow, 6);
  m.box(f, -1, 1.2, -0.9, 1, 1.3, 0.9, '#5f7a68', M.PLAIN); m.box(f, -1.1, 2.7, -1, 1.1, 2.78, 1, red, M.PLAIN);
  m.poly([f.at(1, 1.3, -0.35), f.at(1, 1.3, 0.35), f.at(3.3, 0.25, 0.35), f.at(3.3, 0.25, -0.35)], red, M.PLAIN);
  for (let k = 0; k < 5; k++) m.rod(f.at(-1.05 - k * 0.12, 1.25 - k * 0.26, -0.4), f.at(-1.05 - k * 0.12, 1.25 - k * 0.26, 0.4), 0.03, 0.03, yellow, 5);
  b.solids.push({ top: f.oy + 2.8, p: [f.at(-1.1, 0, 1), f.at(3.3, 0, 1), f.at(3.3, 0, -1), f.at(-1.1, 0, -1)].map(([x, , z]): P2 => [x, z]) });
  const rx = -220.4, rz = -3.2;
  m.blob([rx, ground(rx, rz) + 0.7, rz], [0.85, 0.8, 0.85], '#7fa6b8', 3, 0.3, 6); m.blob([rx + 0.35, ground(rx, rz) + 0.75, rz - 0.3], [0.62, 0.55, 0.6], '#c9694f', 8, 0.3, 5); b.discs.push([rx, rz, 0.8]);
  const c = new Frame(-214.4, ground(-214.4, -1.2), -1.2, 0, 1);
  m.box(c, -1.35, -0.2, -0.55, 1.35, 2, 0.55, '#3c5a48', M.BOARD, 'd'); m.box(c, -1.42, 2, -0.62, 1.42, 2.1, 0.62, '#34503f', M.PLAIN);
  b.solids.push({ top: c.oy + 2.1, p: [[-213.8, -2.6], [-213.8, 0.2], [-215, 0.2], [-215, -2.6]] });
}

/** One of the great figs, twice the height of anything on the bank: broad washes with few, large leaves, since there's a lot of it. */
function giant(b: Brush, x: number, z: number, r: number, top: number, tones: string[], root: P2 = [x, z], bark = '#8f8271') {
  const [bx, bz] = root, y = ground(bx, bz), m = b.chunks.at(bx, bz), t = tones.map(hex), tr = r * 0.1, clear = 3.6, half = (top - clear) / 2, mid = clear + half, fx = bx + (x - bx) * 0.25, fz = bz + (z - bz) * 0.25;
  m.rod([bx, y - 0.4, bz], [fx, y + clear + 0.8, fz], tr * 1.3, tr, bark, 8, M.RENDER);
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + b.rand() * 0.4; m.rod([bx + Math.cos(a) * tr * 2.6, y - 0.12, bz + Math.sin(a) * tr * 2.6], [bx + Math.cos(a) * tr * 0.5, y + 1.3, bz + Math.sin(a) * tr * 0.5], tr * 0.2, tr * 0.34, bark, 5, M.RENDER); }
  const lobes: [V3, V3, number][] = [[[x, y + mid + half * 0.2, z], [r * 0.74, half * 0.86, r * 0.74], 62]];
  for (let k = 0; k < 7; k++) {
    const a = k * 0.898 + b.rand() * 0.6, s = r * (0.42 + b.rand() * 0.12), up = (k % 2 ? 0.28 : -0.42) * half + (b.rand() - 0.5) * half * 0.3;
    lobes.push([[x + Math.cos(a) * (r - s), y + mid + up, z + Math.sin(a) * (r - s)], [s, Math.max(s * 0.7, half * 0.42), s], 22]);
  }
  lobes.forEach(([c, e, n], k) => {
    m.blob(c, [e[0] * 0.8, e[1] * 0.78, e[2] * 0.8], tones[0], Math.round(x * 7) + k, 0.28, k ? 6 : 8, M.HULL);
    b.leaves.clump(c, e, n, r * 0.24, t, b.rand, 0.8);
    if (k && k < 6) m.rod([fx, y + clear + 0.4, fz], [c[0] * 0.8 + x * 0.2, c[1] - e[1] * 0.35, c[2] * 0.8 + z * 0.2], tr * 0.6, tr * 0.2, bark, 5, M.RENDER);
  });
  b.discs.push([bx, bz, tr * 1.3 + 0.3]);
}

const between = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

function* build(b: Brush) {
  // The wall along Darling Street, broken by the stairs and the shelter, then round the corner into Booth Street.
  const high = (x: number, z: number) => Math.max(0.3, ground(x + U[1] * 0.4, z - U[0] * 0.4) - land(x, z)) + 0.17;
  for (const [s0, s1] of [[-0.4, 13.2], [15.3, 21.5], [23.6, 37.4], [43.2, 67.6], [74.4, 83.3]]) retaining(b, W(s0, 0), W(s1, 0), high);
  const right: P2 = [-295.2, -53.6], end: P2 = [-312.6, -39.6];
  retaining(b, right, end, (x, z) => Math.max(0.28, ground(x + 0.35, z + 0.45) - land(x, z) + 0.12));
  // A second course holds up the big hedge above the terrace.
  const inner: P2[] = [[-311.6, -36.8], [-304, -43.4], [-299, -46.7], [-291.7, -46.6]];
  for (let i = 0; i < 3; i++) retaining(b, inner[i], inner[i + 1], (x, z) => ground(x - 0.2, z - 0.4) - land(x, z) + 0.5, 0.34);

  flight(b, CORNER, 0.42, 3); flight(b, MID, 0.5, 0); flight(b, WEST, 0.12, 0);
  yield;
  const fig = ['#4f6b45', '#5f7a4c', '#74874f', '#55704a', '#86984f'];
  giant(b, -223.4, -8, 6, 14.6, ['#5f7f4a', '#7f9c5c', '#93ab62', '#a6b96f', '#76956a'], [-224.6, -6.8]);
  giant(b, -264, -7.6, 7.2, 14.4, fig, [-266, -6.6]); yield;
  giant(b, -285.6, -5.4, 6.4, 13.6, fig); giant(b, -244.4, 2.6, 6, 13.8, ['#597747', ...fig.slice(1), '#93ab62'], [-245.6, 3.4]);
  yield;
  toilets(b); shelter(b); playground(b);
  yield;
  oval(b, -300.6, -50.6, -0.7);

  // Clipped green along the top of the bank, going yellow at the stairs.
  const run = (s0: number, s1: number, d: number, wide: number, tall: number, tones: string[], o = {}) => hedge(b, W(s0, d), W(s1, d), wide, tall, tones, o);
  run(4.6, 11.6, 4.7, 1.6, 1.15, GREEN); run(3, 4.6, 4.7, 1.6, 0.95, LIME); run(11.6, 13.2, 4.1, 2, 1.45, GREEN);
  run(26, 36.4, 4.9, 1.6, 1.05, GREEN); run(36.4, 38.2, 4.3, 1.7, 0.95, LIME);
  run(44.6, 63, 5.4, 1.5, 1.1, GREEN); run(42.6, 44.6, 4.3, 1.7, 0.95, LIME); run(45.2, 55.8, 3.9, 0.9, 0.62, LIME);
  // Behind the terrace: yellow by the stair, a square of green, then plum, then low green running down Booth Street.
  hedge(b, [-289.6, -44.6], [-288.9, -39.8], 1.8, 1.2, LIME, { lift: 0.35 });
  hedge(b, [-291.2, -43.4], [-299.6, -43.6], 5.4, 1.55, GREEN, { lift: 0.35, dabs: 3.6 });
  hedge(b, [-290.6, -39.6], [-298.8, -39.6], 1.5, 1.5, PLUM); hedge(b, [-300.6, -42.4], [-304.8, -40.6], 2.4, 1.55, PLUM, { lift: 0.3 });
  hedge(b, [-305, -39.9], [-311, -35.4], 1, 0.9, GREEN, { lift: 0.2 });

  yield;
  // Flowers beside the corner stair: a drift of white, then magenta down to the pier.
  const drift = (s0: number, s1: number, d0: number, d1: number, n: number, tones: string[]) => {
    for (let i = 0; i < n; i++) {
      const [x, z] = W(s0 + b.rand() * (s1 - s0), d0 + b.rand() * (d1 - d0)), y = ground(x, z);
      b.leaves.clump([x, y + 0.14, z], [0.36, 0.2, 0.36], 6, 0.24, tones.map(hex), b.rand, 0.1);
    }
  };
  drift(1.2, 6.4, 2.2, 3.7, 26, ['#f7f5ee', '#eef0e6', '#fbf9f3', '#b9c79a']); drift(0.8, 5.4, 0.5, 2.1, 26, ['#d6307c', '#e34c92', '#c02468', '#6f8f4c']);
  // Orange and yellow tufts in the Booth Street bed, and low green cover in the rest of the bank.
  for (let i = 0; i < 26; i++) { const [x, z] = between([-297.5, -50.6], [-311, -39.9], b.rand()), y = ground(x, z); b.leaves.clump([x, y + 0.16, z], [0.32, 0.22, 0.32], 5, 0.28, ['#9fb55a', '#c9b24a', '#7f9c5c', '#d59a5a'].map(hex), b.rand, 0.3); }
  for (let i = 0; i < 30; i++) { const s = 24.5 + b.rand() * 42, [x, z] = W(s, 0.6 + b.rand() * 2.2); if (s > 37 && s < 43.6) continue; b.leaves.clump([x, ground(x, z) + 0.1, z], [0.3, 0.16, 0.3], 4, 0.26, ['#8a7a52', '#7f9c5c', '#a98a62'].map(hex), b.rand, 0.2); }
  // White-flowering shrubs heaped behind the shelter and down to the west stair.
  for (const [s, d, r, h] of [[62.6, 2, 1.5, 1.3], [65.4, 2.4, 1.6, 1.5], [66.4, 4.6, 1.9, 2.2], [69, 5, 1.8, 1.7], [72, 5, 1.7, 1.5], [75.8, 2.3, 1.6, 1.3], [78.6, 2, 1.5, 1.2], [81.2, 1.9, 1.3, 1.1]]) {
    const [x, z] = W(s, d), y = ground(x, z);
    b.chunks.at(x, z).blob([x, y + h * 0.5, z], [r * 0.82, h * 0.62, r * 0.82], '#6f8a58', Math.round(s), 0.2, 7, M.HULL);
    b.leaves.clump([x, y + h * 0.5, z], [r, h * 0.78, r], 32, 0.56, ['#7f9f5c', '#93b06a', '#6d8f54', '#a5bb7a'].map(hex), b.rand, 0.4);
    b.leaves.clump([x, y + h * 0.52, z], [r * 1.03, h * 0.82, r * 1.03], 22, 0.24, [hex('#f5f4e8')], b.rand, 0.3);
    b.discs.push([x, z, r * 0.7]);
  }
  // The red-leafed tree at the head of the corner stair: a crimson wash over the plums.
  for (const [x, z, r] of [[-223.2, -15.4, 3], [-228.4, -17.4, 2.5]]) { const y = ground(x, z); b.leaves.clump([x, y + 4.3, z], [r * 1.02, 2.5, r * 1.02], 54, 0.78, ['#a8485b', '#96394e', '#bd5f6e', '#7f3348'].map(hex), b.rand, 0.5); }

  // Tufts of what grows along the inside of the bank, lamps, and a pair of seats looking over the lawn.
  for (const [x, z] of [[-291.3, -30.4], [-254.6, -20.6], [-226.5, -9.4], [-283.4, -39.4]]) { lamp(b.chunks.at(x, z), x, z); b.discs.push([x, z, 0.12]); }
  for (const [x, z, a] of [[-241, -19.4, 1.1], [-281.6, -33.2, -2.3]]) {
    const f = new Frame(x, ground(x, z), z, Math.sin(a), -Math.cos(a)), m = b.chunks.at(x, z);
    for (let k = 0; k < 4; k++) m.box(f, -0.9, 0.43, -0.2 + k * 0.115, 0.9, 0.47, -0.11 + k * 0.115, '#a9805a', M.PLAIN);
    for (let k = 0; k < 2; k++) m.box(f, -0.9, 0.58 + k * 0.15, -0.28, 0.9, 0.68 + k * 0.15, -0.24, '#a9805a', M.PLAIN);
    for (const s of [-0.7, 0.7]) m.box(f, s - 0.04, 0, -0.26, s + 0.04, 0.8, -0.2, '#4b4f52', M.PLAIN, 'd'), m.box(f, s - 0.04, 0, 0.14, s + 0.04, 0.43, 0.2, '#4b4f52', M.PLAIN, 'd');
    b.solids.push({ top: f.oy + 0.8, p: [f.at(-0.9, 0, 0.25), f.at(0.9, 0, 0.25), f.at(0.9, 0, -0.3), f.at(-0.9, 0, -0.3)].map(([u, , v]): P2 => [u, v]) });
  }

  // The near end of the blue sports court, under the figs.
  const court = b.chunks.at(-258, 6);
  for (let x = -265.7; x < -252; x += 1.5) strip(court, x, 1.5, x, 16, 1.52, '#7fa9c6', M.RENDER, 0.03);
  for (const [ax, az, bx, bz] of [[-266, 1.7, -251.6, 1.7], [-266, 1.7, -266, 16], [-251.6, 1.7, -251.6, 16]]) strip(court, ax, az, bx, bz, 0.09, '#f1f2ee', M.MARK, 0.045);

  // Booth Street corner: the teal fascia over the shops.
  { const f = Frame.wall(-313.4, -63.3, -318.6, -64.35, land(-316, -63)), m = b.chunks.at(-316, -63); m.box(f, 1.2, 3.12, 0, 4.6, 3.6, 0.05, '#3f9aa3', M.PLAIN); }
}

const path = (p: P2, q: P2, w: number): P2[] => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (-(q[1] - p[1]) / l) * (w / 2), nz = ((q[0] - p[0]) / l) * (w / 2); return [[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]]; };

export const PARK: Part = {
  decks: DECKS,
  patches: [
    { k: 'grass', p: [W(0, 0), W(83.4, 0), [-313, -38.8], [-352, -6], [-340, 40], [-211.4, 40], [-212.2, -14.2]] },
    // Mulch on the bank and behind the hedges, and bare earth under the figs.
    { k: 'gravel', p: [W(0.4, 0.2), W(37.6, 0.2), W(37.6, 7.4), W(4, 7.4)] }, { k: 'gravel', p: [W(43, 0.2), W(67.4, 0.2), W(67.4, 6.8), W(43, 6.8)] }, { k: 'gravel', p: [W(74.5, 0.2), W(83, 0.2), W(80.4, 4), W(74.5, 4)] },
    { k: 'gravel', p: [[-295.4, -53.2], [-312.6, -39.4], [-311.8, -38.8], [-298, -49.4], [-293.4, -49.6]] }, { k: 'gravel', p: [[-291.8, -46.4], [-299, -46.5], [-311.4, -36.6], [-310, -34.8], [-298, -38.6], [-289.6, -38.6]] },
    { k: 'gravel', p: [[-280, -26], [-262, -20], [-255, -10], [-243, -3], [-240, 8], [-300, 8], [-298, -14], [-286, -12]] }, { k: 'gravel', p: [[-222, 0], [-212, 0], [-211.8, 20], [-222, 20]] },
    // Asphalt paths.
    { k: 'pave', p: path(W(40.2, 3.2), W(39.7, 19.5), 2.2) }, { k: 'pave', p: path(W(39.7, 19), [-263.6, -8], 2) },
    { k: 'pave', p: [[-292.2, -48], [-289.2, -48.8], [-284, -41.4], [-282, -38.6], [-283.6, -36.4], [-289, -36], [-288, -41.4], [-291.2, -46.6]] },
    { k: 'pave', p: path([-284.2, -38.8], [-271.4, -26], 2.7) }, { k: 'pave', p: path([-287.8, -37], [-297.6, -10], 1.8) }, { k: 'pave', p: [[-291.4, -47.9], [-298.6, -48.6], [-312.9, -38.9], [-311.8, -37.2], [-304, -43.7], [-299, -47], [-291.4, -46.9]] },
    { k: 'pave', p: [[-215.2, -12.6], [-217.5, -16.1], [-220.4, -13.6], [-218.4, -10.6]] }, { k: 'pave', p: path([-218.6, -12.4], [-228, -7], 2) }, { k: 'pave', p: path([-227.6, -7.4], [-242, 0], 1.9) },
  ],
  // Lot lines cut across the park and the shelter; the real fences are drawn here.
  open: [[[-214.4, -20], [-296, -58], [-356, -8], [-345, 60], [-213.4, 60], [-213.4, -14]], [[-309, -70], [-309, -56], [-342, -30], [-352, -34], [-352, -74]]],
  fences: [{ p: [-212.15, -13.9, -211.95, -2, -211.6, 12, -211.2, 38], h: 1.05, c: IRON, k: 'bars', base: [0.42, '#b3a68d', 'stone'], cap: IRON }],
  trees: [
    // Along Eaton Street: the big one over the corner stair, its neighbour, a pale gum by the playground.
    [-215.2, -9.8, 5, 'leafy', -216.4, -8.6], [-229.5, 0.6, 3.6, 'gum'],
    // Plums behind the hedges.
    [-223.2, -15.4, 3, 'plum'], [-228.4, -17.4, 2.5, 'plum'], [-251.4, -27.4, 2.4, 'plum'], [-258, -31.4, 2.4, 'plum'], [-263, -33.4, 2.4, 'plum'], [-281.4, -42.6, 1.9, 'plum'],
    // The spreading tree by the toilets, the magnolia, and the tall one over the shelter.
    [-237.2, -25.4, 5.1, 'plane', -235.4, -25.2], [-240.4, -22.6, 2.4, 'lime'], [-271.6, -38.4, 4.6, 'magnolia', -271.4, -37.6], [-285.4, -47.6, 4.6, 'plane', -286.2, -46.8], [-284, -45, 2.4, 'leafy'],
    // Palms: the date palm, and cabbage palms on the lawns.
    [-267.8, -30.4, 4, 'palm'], [-246.2, -19.4, 2.8, 'palm'], [-232.8, -13.4, 2.4, 'palm'], [-314.6, -23.4, 2.6, 'palm'], [-318.6, -20.8, 2.8, 'palm'], [-275.4, -34.6, 2.4, 'palm'],
    // The fig on the west lawn and a lighter crown by the court; the tallest are painted in build().
    [-274, -17.6, 7.4, 'fig'], [-253.8, -4.4, 4.4, 'leafy'],
    // Clipped balls and shrubs on the west lawn, and small ones along the bank.
    [-317.4, -32.4, 2, 'shrub'], [-321, -29.6, 1.6, 'shrub'], [-324, -27, 1.6, 'shrub'], [-303.2, -33.6, 2, 'shrub'], [-308, -28.8, 1.6, 'shrub'], [-259.2, -26.2, 1.7, 'leafy'], [-246, -25.6, 0.7, 'shrub'], [-240, -21.8, 0.7, 'shrub'], [-219.6, -9.6, 1.4, 'shrub'], [-217.2, -11.2, 1.1, 'shrub'],
  ],
  blocks: [
    // The corner of Booth Street: shops below, a long cream upper floor running up the hill.
    {
      p: [[-328.5, -63.9], [-314.6, -61.1], [-312.4, -58.5], [-330.6, -44.2]], h: 7.8, wall: 'render', wc: '#ebe3cb', rc: '#c3cfc2', trim: '#d8cfb6', storeys: 2, gf: 3.7, at: '244–248 Darling Street',
      shopEdges: [0, 1, 2], shop: '#6f736f', fronts: { 0: [[0, 0.32, '#6f736f'], [0.35, 0.64, '#e8e5da'], [0.67, 1, '#59615f']], 2: [[0.76, 1, '#6f736f']] },
    },
    { p: [[-345, -67.2], [-328.5, -63.9], [-330.6, -44.2], [-343, -33.8]], h: 7, wall: 'render', wc: '#dde2e2', rc: '#d9d8d0', trim: '#efece2', storeys: 2, gf: 3.6, at: '250–252 Darling Street', shopEdges: [0], fronts: { 0: [[0, 0.48, '#e8e5da'], [0.52, 1, '#3f4a4c']] } },
    { p: [[-345.6, -70], [-312.5, -63.4], [-310.2, -60.4], [-312.1, -59.3], [-313.1, -60.9], [-344.9, -67.3]], h: 0.28, y: 3.1, wall: 'render', wc: '#dedbd1', rc: '#d3d4cc', awning: true, shopEdges: [0] },
  ],
  places: [{ name: 'Gladstone Park', note: 'Sandstone stairs up under the fig trees', x: -211.6, z: -16.2, look: [-218, -13.4] }],
  grounds: [{ at: 'Gladstone Park', p: [[-210.6, -17.6], [-214.4, -20.6], [-296, -58], [-356, -8], [-345, 60], [-211.6, 60], [-211.6, -12]] }],
  names: [['Gladstone Park', -262, -14, 0.36]],
  build,
};
