/**
 * What holds the world up: the frame of the loom that stands in the valley (world/land.ts), once, in world metres. Found by script so that every piece
 * goes between or through the 156 rooms without standing in a doorway (tools/underloom/anatomy/make.mjs checks it and writes
 * docs/underloom/anatomy.md). A Post is the same Post in every room it touches because every room gets its piece from here.
 *
 * In a shape nothing needs to be done: `frame(m, r)` runs after it by itself. To build against the frame, ask `here(r)` what passes
 * through and where, `overhead(r, x, z)` what there is to tie a cord to, `underfoot(r, x, z)` what there is to stand on.
 *
 * Data in, data out: nothing here may import more than types, as Node, the worker and the page all read it.
 */
import type { Coat, Mason } from '../areas/mason';
import type { P3, ShapeKit } from './types';

/* ---------- where it stands ---------- */

/** The gorge between cliff, banks and the Roll, from the rock of the river's bed up. The mill's walls were at these, where there are any left: the north one still stands. */
export const gorge = { min: [-260, -252, -204] as P3, max: [310, 212, 212] as P3 };
/** The lake, before the Treadler lifts her tail, and after. */
export const WATER = -137,
  LOW = -148;
/** What is painted on the Posts: metres above the river's bed, to the nearest ten. Selvage's square is 236 up. */
export const numeral = (y: number) => Math.round((y + 250) / 10) * 10;

/* ---------- the frame ---------- */

export type Sort = 'post' | 'beam' | 'joist' | 'roller';
export interface Member {
  id: string;
  /** What people call it. */
  name: string;
  sort: Sort;
  /** Its lowest and highest corner. */
  min: P3;
  max: P3;
  /** The way its grain runs: x east, y up, z south. */
  along: 'x' | 'y' | 'z';
  /** What it rests on. */
  on: string;
  /** Round, turned about `along`. */
  round?: boolean;
  /** Only the outside draws it (world/vistas.ts): the rooms in it are made of it, and make their own piece. */
  far?: boolean;
}
export const POST = 12;
/** The four Posts stand at these: x and z of their middles. */
export const WEST = -92,
  EAST = 62,
  NORTH = 4,
  SOUTH = 88;
const H = POST / 2,
  /** Between the Posts' faces. */
  X0 = WEST + H,
  X1 = EAST - H;
const post = (id: string, name: string, x: number, z: number): Member => ({
  id,
  name,
  sort: 'post',
  min: [x - H, gorge.min[1], z - H],
  max: [x + H, 228, z + H],
  along: 'y',
  on: 'the floor of the pit',
});
const beam = (id: string, name: string, min: P3, max: P3, along: 'x' | 'z', on: string, more: Partial<Member> = {}): Member => ({ id, name, sort: 'beam', min, max, along, on, ...more });

export const members: Member[] = [
  post('post-nw', 'the north-west Post', WEST, NORTH),
  post('post-ne', 'the north-east Post', EAST, NORTH),
  post('post-sw', 'the south-west Post', WEST, SOUTH),
  post('post-se', 'the south-east Post', EAST, SOUTH),
  // Two rails the length of the gorge, let into the Posts: from the mill's north wall and the cliff behind it, over the breast beam, to two brick piers in the shallows.
  beam('rail-w', 'the west rail', [WEST - 4, -32, gorge.min[2]], [WEST + 4, -24, gorge.max[2]], 'z', 'the two west Posts, the north wall and a brick pier in the south'),
  beam('rail-e', 'the east rail', [EAST - 4, -32, gorge.min[2]], [EAST + 4, -24, gorge.max[2]], 'z', 'the two east Posts, the north wall and a brick pier in the south'),
  // Girts across, over the rails: the first carries the Toll Road, the town and the plumb-bob.
  beam('girt-n', 'the toll beam', [X0, -28, NORTH - 5], [X1, -20, NORTH + 5], 'x', 'the two north Posts'),
  beam('girt-s', 'the south girt', [X0, -28, SOUTH - 4], [X1, -20, SOUTH + 4], 'x', 'the two south Posts'),
  beam('sill', 'the sill', [WEST + 4, -28, -56], [EAST - 4, -20, -52], 'x', 'the two rails'),
  // Joists under Selvage, on the sill and the girts.
  ...[-20, -12, -4, 4, 12, 20].map(
    (x, i): Member => ({ id: `joist-${i + 1}`, name: `Selvage's ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][i]} joist from the west`, sort: 'joist', min: [x - 1.2, -20, -54], max: [x + 1.2, -16, SOUTH], along: 'z', on: 'the sill, the toll beam and the south girt' }),
  ),
  beam('whiproll', 'the whip roll', [X0, 55, -48], [X1, 59, -44], 'x', 'the uprights of the Creel', { round: true, sort: 'roller' }),
  // The top of the loom. Everything in the Harness hangs from these and from the trusses over them.
  beam('top-n', 'the north top beam', [X0, 138, NORTH - 4], [X1, 148, NORTH + 4], 'x', 'the two north Posts'),
  beam('top-s', 'the south top beam', [X0, 138, SOUTH - 4], [X1, 148, SOUTH + 4], 'x', 'the two south Posts'),
  beam('top-w', 'the west top beam', [WEST - 4, 138, NORTH + H], [WEST + 4, 148, SOUTH - H], 'z', 'the two west Posts'),
  beam('top-e', 'the east top beam', [EAST - 4, 138, NORTH + H], [EAST + 4, 148, SOUTH - H], 'z', 'the two east Posts'),
  beam('ridge', 'the ridge beam', [-48, 138, -110], [-40, 148, SOUTH - 4], 'z', "the Cards' last pier and both top beams"),
  // What turns.
  beam('axle', 'the axle', [X0, -191, SOUTH - 3], [X1, -185, SOUTH + 3], 'x', 'iron shoes on the two south Posts', { round: true, sort: 'roller' }),
  beam('breast', 'the breast beam', [WEST - 6, -24, 192], [EAST + 6, -8, 208], 'x', 'the south ends of the two rails', { round: true, sort: 'roller' }),
  beam('roll', 'the Roll', [X0, -153, 65], [-2, -51, 167], 'x', 'iron cheeks on the two south Posts', { round: true, sort: 'roller', far: true }),
];
export const memberOf = (id: string) => members.find((m) => m.id === id)!;

type Line = [z: number, y: number][];
/** The threads, north to south, as z and height. Between the west and east Posts' inner faces: 142 m wide. No room makes them; the outside does. */
export const warp = {
  x: [X0, X1] as const,
  /** From the whip roll to the heddles, one sheet. */
  sheet: [[-46, 59], [44, 47]] as Line,
  /** From the heddles on, two: the shed is the air between them. They meet at the last row. */
  upper: [[44, 47], [84, 47.5], [160, 2]] as Line,
  lower: [[44, 47], [76, 30], [86, 19.6], [126, 19.4], [160, 2]] as Line,
};
/** From the last row over the breast beam and down to the back of the Roll. */
export const cloth = { x: [X0, X1] as const, fall: [[160, 2], [196, -7.4], [204, -8.4], [208, -16], [180, -80], [167, -102]] as Line };
/** The reed at rest: how wide, how high, and where it hangs. It swings from the loom's top on two arms. */
export const comb = { x: [-106, 134] as const, y: [56, 150] as const, z: 141, teeth: [84, 148] as const };
/** Middle line of each sword arm, from its pivot on the slates down to the comb. 6 m wide, 3 m thick. */
export const arms: P3[][] = [
  [[-8, 250, -14], [-9, 226, 40], [-10, 208, 66], [-14, 172, 94], [-19, 138, 115], [-20, 100, 136], [-20, 56, 141]],
  [[36, 250, -14], [37, 226, 40], [38, 208, 66], [42, 172, 94], [47, 138, 115], [48, 100, 136], [48, 56, 141]],
];

/* ---------- one great thing for each region ---------- */

/** Something that runs through at least four rooms of its region, at one place in the world: whoever has seen it in two rooms knows how they lie. The Thrums have the toll beam, the Treadles the axle, the Reed its arms, the Drifts their wind main (regions/drifts). */
export interface Great {
  id: string;
  region: string;
  /** What people call it. */
  name: string;
  /** World metres, from end to end. */
  path: P3[];
  /** Half its thickness; for a strip, half its width. */
  r: number;
  tex: string;
  tint: number;
  /** A strip of cards on two cords; otherwise round. */
  strip?: boolean;
  /** Metres between the bands round it, and how much thicker they are. */
  band?: [every: number, r: number, tex: string, tint: number];
  solid: 'wood' | 'metal' | 'cloth' | false;
}
export const greats: Great[] = [
  { id: 'tie', region: 'creel', name: 'the long tie, an iron rod that holds the west racks to the cliff', path: [[-37, 17.3, -204], [-37, 17.3, -50.4]], r: 0.34, tex: 'girder', tint: 0x9a8a76, band: [12, 0.62, 'girder', 0x7c6c5c], solid: 'metal' },
  { id: 'curtain', region: 'moth', name: 'the curtain pole, with its rings', path: [[-252, -66, 27], [-60.4, -66, 27]], r: 0.42, tex: 'limewood', tint: 0xc8ab80, band: [6, 0.66, 'verdigris', 0xb8c8b0], solid: 'wood' },
  { id: 'string', region: 'harness', name: 'the long string, felted, thick as a tree', path: [[69, 214, -39], [69, 58, -39]], r: 0.5, tex: 'twist', tint: 0xd9cfb8, band: [8, 0.62, 'greyfelt', 0xa8a090], solid: 'wood' },
  { id: 'drain', region: 'dye', name: 'the main drain, cast iron, with three colours running out of its joints', path: [[222, -133.6, 10.6], [194, -134.4, 10.6], [147, -138.2, 10.6], [98, -141, 10.6], [92, -156.4, 10.6], [64, -157.4, 10.6]], r: 1.1, tex: 'iron', tint: 0x7a6e6a, band: [5, 1.36, 'girder', 0x6c5f5a], solid: 'metal' },
  { id: 'rafter', region: 'crown', name: 'the split rafter, bound with rope where it went', path: [[-31, 209, -127.6], [-56, 196, 7.6]], r: 0.62, tex: 'blackoak', tint: 0x9a8c7a, band: [9, 0.78, 'twist', 0xa89a78], solid: 'wood' },
  { id: 'chain', region: 'cards', name: 'the chain of cards', path: [[-30, 194, -152], [-40, 168, -137], [-40, 127, -128], [-20, 122, -124], [14, 117.4, -119.4], [48, 112, -119.4], [68, 107, -119.4]], r: 0.8, tex: 'tally', tint: 0xf0e2c0, strip: true, solid: 'wood' },
];
/** The part of a stretch that is inside a box, or null. */
export function within(a: P3, b: P3, lo: P3, hi: P3): [P3, P3] | null {
  let t0 = 0,
    t1 = 1;
  for (const i of [0, 1, 2]) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) {
      if (a[i] < lo[i] || a[i] > hi[i]) return null;
      continue;
    }
    const p = (lo[i] - a[i]) / d,
      q = (hi[i] - a[i]) / d;
    t0 = Math.max(t0, Math.min(p, q));
    t1 = Math.min(t1, Math.max(p, q));
  }
  const at = (t: number) => a.map((v, i) => v + (b[i] - v) * t) as P3;
  return t1 - t0 > 1e-6 ? [at(t0), at(t1)] : null;
}
/** The stretches of the great things that pass through a room, in its own space, with how far along the thing each begins. */
export function great(r: Where): { g: Great; a: P3; b: P3; from: number }[] {
  const o = r.plan.at!,
    [w, h, d] = r.plan.size!,
    out: { g: Great; a: P3; b: P3; from: number }[] = [];
  for (const g of greats) {
    let run = 0;
    for (let i = 1; i < g.path.length; i++) {
      const [p, q] = [g.path[i - 1], g.path[i]],
        c = within(p, q, [o[0] - w / 2, o[1], o[2] - d / 2], [o[0] + w / 2, o[1] + h, o[2] + d / 2]);
      if (c && Math.hypot(...c[1].map((v, k) => v - c[0][k])) > 0.4) out.push({ g, a: c[0].map((v, k) => v - o[k]) as P3, b: c[1].map((v, k) => v - o[k]) as P3, from: run + Math.hypot(...c[0].map((v, k) => v - p[k])) });
      run += Math.hypot(...q.map((v, k) => v - p[k]));
    }
  }
  return out;
}

/* ---------- what a room has of it ---------- */

type Where = Pick<ShapeKit, 'plan'>;
/** A member's piece inside one room, in the room's own space. */
export interface Piece {
  id: string;
  name: string;
  sort: Sort;
  min: P3;
  max: P3;
  along: 'x' | 'y' | 'z';
  round: boolean;
  /** Where the member goes on outside the box: any of 'n','s','e','w','t','b'. */
  open: string;
  on: string;
}
const AX = { x: 0, y: 1, z: 2 } as const;
/** The members that pass through a room's box by more than `least` metres, cut to it, largest first. */
export function here(r: Where, least = 0.25): Piece[] {
  const o = r.plan.at!,
    [w, h, d] = r.plan.size!,
    lo: P3 = [o[0] - w / 2, o[1], o[2] - d / 2],
    hi: P3 = [o[0] + w / 2, o[1] + h, o[2] + d / 2],
    out: Piece[] = [];
  for (const m of members) {
    if (m.far) continue;
    const a = m.min.map((v, i) => Math.max(v, lo[i])) as P3,
      b = m.max.map((v, i) => Math.min(v, hi[i])) as P3;
    if (b.some((v, i) => v - a[i] < least)) continue;
    const open = [m.min[2] < lo[2] && 'n', m.max[2] > hi[2] && 's', m.max[0] > hi[0] && 'e', m.min[0] < lo[0] && 'w', m.max[1] > hi[1] && 't', m.min[1] < lo[1] && 'b'].filter(Boolean).join('');
    out.push({ id: m.id, name: m.name, sort: m.sort, min: a.map((v, i) => v - o[i]) as P3, max: b.map((v, i) => v - o[i]) as P3, along: m.along, round: !!m.round, open, on: m.on });
  }
  const size = (p: Piece) => p.max.reduce((n, v, i) => n * (v - p.min[i]), 1);
  return out.sort((p, q) => size(q) - size(p));
}
export interface Hold {
  id: string;
  name: string;
  /** Room space: the underside of what is overhead, the top of what is underfoot. */
  y: number;
}
const covers = (m: Member, x: number, z: number, slack: number) => !m.far && m.sort !== 'post' && x > m.min[0] - slack && x < m.max[0] + slack && z > m.min[2] - slack && z < m.max[2] + slack;
/** The first member over a point of the room, also far above its box: what a cord there is tied to. Null: nothing within `slack` metres sideways. */
export function overhead(r: Where, x: number, z: number, y = 0, slack = 0): Hold | null {
  const [ox, oy, oz] = r.plan.at!;
  let best: Member | null = null;
  for (const m of members) if (covers(m, ox + x, oz + z, slack) && m.min[1] >= oy + y - 0.01 && (!best || m.min[1] < best.min[1])) best = m;
  return best && { id: best.id, name: best.name, y: best.min[1] - oy };
}
/** The first member under a point of the room, also far below its box: what a leg there stands on. */
export function underfoot(r: Where, x: number, z: number, y = 0, slack = 0): Hold | null {
  const [ox, oy, oz] = r.plan.at!;
  let best: Member | null = null;
  for (const m of members) if (covers(m, ox + x, oz + z, slack) && m.max[1] <= oy + y + 0.01 && (!best || m.max[1] > best.max[1])) best = m;
  return best && { id: best.id, name: best.name, y: best.max[1] - oy };
}

/* ---------- building it ---------- */

const oak: Coat = { tex: 'blackoak', tint: 0x8a7b6c, solid: 'wood', cell: 3 },
  edge: Coat = { ...oak, tint: 0xa8957f },
  iron: Coat = { tex: 'girder', tint: 0x77726c, solid: 'metal', cell: 3 },
  white: Coat = { tex: 'numeral', tint: 0xf2eddf, solid: false, cell: 3 };
/** Corners are cut by this much. */
export const CHAMFER = 0.9;
/** Metres one sheet of oak covers. The grain hangs on the world, not on the room, so that it goes on next door. */
const GRAIN = 4;
type Q = [number, number];
const done = new WeakSet<object>();

/**
 * Puts every member that passes through this room into it, cut to its box, with collision. The engine calls it after every shape; call
 * it earlier yourself if you want it there while you build. A second call does nothing.
 */
export function frame(m: Mason, r: ShapeKit, numeralTint = white.tint): void {
  if (done.has(r)) return;
  done.add(r);
  for (const p of here(r)) solid(m, r.plan.at!, p, { ...white, tint: numeralTint });
  for (const p of great(r)) long(m, p, r.plan.size!);
}
/** A stretch of a great thing. Its bands sit at whole steps along the thing itself, so that they go on next door; one that would stand further out of the room than the thing itself does is left off. */
function long(m: Mason, { g, a, b, from }: { g: Great; a: P3; b: P3; from: number }, [w, h, d]: readonly number[]) {
  const v = b.map((q, i) => q - a[i]) as P3,
    l = Math.hypot(...v),
    at = (t: number, s = 0): P3 => [a[0] + (v[0] / l) * t + side[0] * s, a[1] + (v[1] / l) * t, a[2] + (v[2] / l) * t + side[2] * s],
    flat = Math.hypot(v[0], v[2]),
    // Sideways, level.
    side: P3 = flat > 0.1 * l ? [-v[2] / flat, 0, v[0] / flat] : [0, 0, 1],
    coat: Coat = { tex: g.tex, tint: g.tint, solid: g.solid } as Coat;
  if (g.strip) {
    // Cards, one after another, laced at both edges.
    const step = 1.15;
    for (let k = Math.ceil(from / step) * step - from; k + step * 0.9 < l; k += step) {
      const c = [at(k, -g.r), at(k + step * 0.9, -g.r), at(k + step * 0.9, g.r), at(k, g.r)];
      m.quad(c[0], c[1], c[2], c[3], coat);
      m.quad(c[3], c[2], c[1], c[0], { ...coat, solid: false });
    }
    for (const s of [-0.82, 0.82]) m.bar(at(0, g.r * s), at(l, g.r * s), 0.07, { tex: 'twist', tint: 0xa8926c, solid: false } as Coat, 4);
    return;
  }
  // The great string continues through four floors. Bury its cut face
  // just below each floor instead of laying it flush with the tiles.
  m.bar(at(0), at(g.id === 'string' && b[1] === 0 ? l + 0.04 : l), g.r, coat, 8);
  if (!g.band) return;
  const [every, r, tex, tint] = g.band;
  const out = ([x, y, z]: P3) => Math.max(Math.abs(x) - w / 2 + r * Math.hypot(v[1], v[2]) / l, Math.abs(z) - d / 2 + r * Math.hypot(v[0], v[1]) / l, Math.abs(y - h / 2) - h / 2 + r * Math.hypot(v[0], v[2]) / l);
  for (let k = Math.ceil(from / every) * every - from; k < l; k += every) if (k > 0.5 && k < l - 0.5 && out(at(k)) < g.r) m.bar(at(k - 0.28), at(k + 0.28), r, { tex, tint, solid: false } as Coat, 8);
}
/** A member's piece: its outline turned about the way it runs, its straps, and a Post's numbers. */
function solid(m: Mason, o: P3, p: Piece, numbers: Coat) {
  const whole = memberOf(p.id),
    a = AX[p.along],
    // The two ways across it, and whether (u, v, along) is left-handed: that decides which way round a face is seen from outside.
    [u, v] = [0, 1, 2].filter((i) => i !== a) as Q,
    flip = (u + 1) % 3 !== v,
    lo = whole.min.map((q, i) => q - o[i]) as P3,
    hi = whole.max.map((q, i) => q - o[i]) as P3,
    pmin: Q = [p.min[u], p.min[v]],
    pmax: Q = [p.max[u], p.max[v]];
  const at = (q: Q, k: number): P3 => {
    const w: P3 = [0, 0, 0];
    w[u] = q[0];
    w[v] = q[1];
    w[a] = k;
    return w;
  };
  // The outline of the whole member, anticlockwise; `out` makes it that much fatter, for iron round it.
  const outline = (out: number): Q[] => {
    if (whole.round) {
      const cu = (lo[u] + hi[u]) / 2,
        cv = (lo[v] + hi[v]) / 2,
        R = (hi[u] - lo[u]) / 2 + out;
      return Array.from({ length: 12 }, (_, i): Q => [cu + R * Math.cos((i / 12) * Math.PI * 2), cv + R * Math.sin((i / 12) * Math.PI * 2)]);
    }
    const c = Math.min(CHAMFER, (hi[u] - lo[u]) * 0.14, (hi[v] - lo[v]) * 0.14),
      [x0, x1, y0, y1] = [lo[u] - out, hi[u] + out, lo[v] - out, hi[v] + out];
    return [
      [x0 + c, y0],
      [x1 - c, y0],
      [x1, y0 + c],
      [x1, y1 - c],
      [x1 - c, y1],
      [x0 + c, y1],
      [x0, y1 - c],
      [x0, y0 + c],
    ];
  };
  const skin = (ring: Q[], k0: number, k1: number, coat: (i: number) => Coat, tex: (s: number, k: number) => Q) => {
    let s0 = 0;
    ring.forEach((P, i) => {
      const R = ring[(i + 1) % ring.length],
        cut = clip(P, R, pmin, pmax);
      if (cut) {
        const [A, B] = cut,
          sa = s0 + Math.hypot(A[0] - P[0], A[1] - P[1]),
          sb = s0 + Math.hypot(B[0] - P[0], B[1] - P[1]),
          c: [P3, P3, P3, P3] = [at(A, k0), at(B, k0), at(B, k1), at(A, k1)],
          t = [tex(sa, k0), tex(sb, k0), tex(sb, k1), tex(sa, k1)];
        if (flip) m.quad(c[1], c[0], c[3], c[2], coat(i), [t[1], t[0], t[3], t[2]]);
        else m.quad(...c, coat(i), t);
      }
      s0 += Math.hypot(R[0] - P[0], R[1] - P[1]);
    });
  };
  const ring = outline(0);
  skin(
    ring,
    p.min[a],
    p.max[a],
    (i) => (!whole.round && i % 2 ? edge : oak),
    (s, k) => [s / GRAIN, (k + o[a]) / GRAIN],
  );
  // Ends that stop inside the room.
  for (const top of [false, true]) {
    const k = top ? p.max[a] : p.min[a];
    if (Math.abs((top ? hi : lo)[a] - k) > 1e-3) continue;
    const pts = ring.map((q) => at([Math.min(pmax[0], Math.max(pmin[0], q[0])), Math.min(pmax[1], Math.max(pmin[1], q[1]))], k));
    m.poly(top === flip ? pts.reverse() : pts, oak);
  }
  if (whole.sort === 'joist') return;
  // Iron every ten metres, half way between two numerals on a Post.
  const from = p.min[a] + o[a],
    to = p.max[a] + o[a],
    tall = whole.sort === 'post' ? 1.6 : 1.2,
    fat = outline(0.16);
  for (let k = Math.ceil((from - 5.6) / 10) * 10 + 5; k < to + 0.6; k += 10) {
    const k0 = Math.max(p.min[a], k - tall / 2 - o[a]),
      k1 = Math.min(p.max[a], k + tall / 2 - o[a]);
    if (k1 - k0 < 0.3) continue;
    skin(
      fat,
      k0,
      k1,
      () => iron,
      (s, q) => [s / 2, (q + o[a] - k) / tall + 0.5],
    );
    // How thick it is, seen from above and below.
    ring.forEach((P, i) => {
      const j = (i + 1) % ring.length,
        A = clip(P, ring[j], pmin, pmax),
        B = clip(fat[i], fat[j], pmin, pmax);
      if (A && B)
        for (const top of [false, true]) {
          const q = top ? k1 : k0,
            pts = [at(A[0], q), at(B[0], q), at(B[1], q), at(A[1], q)];
          m.poly(top === flip ? pts.reverse() : pts, { ...iron, solid: false });
        }
    });
  }
  if (whole.sort !== 'post') return;
  // Numbers, on every face that is in the room for their whole width.
  const wide = 2.6,
    high = 4.4;
  for (let y = Math.ceil((from - 2) / 10) * 10; y < to; y += 10) {
    const n = String(numeral(y)),
      b = y - o[1] - high / 2;
    if (b < p.min[1] + 0.1 || b + high > p.max[1] - 0.1) continue;
    for (const [x, z, yaw] of [
      [0, 1, 0],
      [1, 0, Math.PI / 2],
      [0, -1, Math.PI],
      [-1, 0, -Math.PI / 2],
    ]) {
      const k = x ? 0 : 2,
        w = x ? 2 : 0,
        plane = x + z > 0 ? hi[k] : lo[k],
        mid = (lo[w] + hi[w]) / 2,
        span = (n.length * wide) / 2 + 0.2;
      if (plane > p.max[k] + 1e-3 || plane < p.min[k] - 1e-3 || mid - span < p.min[w] || mid + span > p.max[w]) continue;
      m.at(x ? plane : mid, b, x ? mid : plane, yaw, () => {
        for (let i = 0; i < n.length; i++) {
          const d = +n[i] / 10,
            c = (i - (n.length - 1) / 2) * wide,
            e = wide * 0.46;
          m.quad([c - e, 0, 0.03], [c + e, 0, 0.03], [c + e, high, 0.03], [c - e, high, 0.03], numbers, [
            [d, 0],
            [d + 0.1, 0],
            [d + 0.1, 1],
            [d, 1],
          ]);
        }
      });
    }
  }
}
/** The part of a stretch PQ inside a rectangle. */
function clip(P: Q, R: Q, lo: Q, hi: Q): [Q, Q] | null {
  let t0 = 0,
    t1 = 1;
  for (const i of [0, 1] as const) {
    const d = R[i] - P[i];
    if (Math.abs(d) < 1e-9) {
      if (P[i] < lo[i] - 1e-6 || P[i] > hi[i] + 1e-6) return null;
      continue;
    }
    const a = (lo[i] - P[i]) / d,
      b = (hi[i] - P[i]) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  if (t1 - t0 < 1e-3) return null;
  const f = (t: number): Q => [P[0] + (R[0] - P[0]) * t, P[1] + (R[1] - P[1]) * t];
  return [f(t0), f(t1)];
}
