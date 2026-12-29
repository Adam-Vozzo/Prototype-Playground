/**
 * Every other region from outside. A wall round each closed room, with holes where its doors are, is the least there is; over it goes what the region is made of,
 * and what bears it. Nothing here may stand in a room that can be seen out of: `free` says how much air there is.
 */
import type { Atlas, PlacedRoom } from '../atlas';
import { members } from '../frame';
import { ground, LAKE, swell } from '../land';
import { byte, sheetNames, type Brush, type Mat, type P3 } from './brush';
import { edge, oak, strap } from './loom';
import { tree } from './ground';
import { kept } from '../regions/creel/kept';
import { AWAY, WIDE } from './aside';
import { mound } from './mound';
import { outlooks, stand } from './stand';

type Side = 'n' | 's' | 'e' | 'w' | 't' | 'b';
const SIDES = ['n', 's', 'e', 'w'] as const,
  YAW = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 },
  LIT = 0xffc67a;
/** What the rooms of a region are made of: walls, what is overhead, what is underneath. */
const stuff: Record<string, [wall: Mat, top: Mat, bottom: Mat]> = {
  selvage: [{ tex: 'plank', tint: 0x9c8263 }, { tex: 'plank', tint: 0xa88f70 }, { tex: 'underboards', tint: 0xa08a70 }],
  thrums: [{ tex: 'thrum', tint: 0x86985e }, { tex: 'thrum', tint: 0x9db46c }, { tex: 'thrum', tint: 0x5f7048 }],
  drifts: [{ tex: 'brick', tint: 0xb9917a, uv: 5 }, { tex: 'lint', tint: 0xeae4dc, uv: 9 }, { tex: 'brick', tint: 0x8a6f62 }],
  creel: [{ tex: 'spools', tint: 0xb89a88 }, { tex: 'plank', tint: 0xd8b492 }, { tex: 'underboards', tint: 0x86685e }],
  dye: [{ tex: 'brick', tint: 0xa9806c, uv: 5 }, { tex: 'shingle', tint: 0x9a7466 }, { tex: 'brick', tint: 0x6a5654 }],
  moth: [{ tex: 'damask', tint: 0xb9bdb6, uv: 8 }, { tex: 'turf', tint: 0x93a85c, uv: 10 }, { tex: 'damask', tint: 0x7c8076 }],
  harness: [{ tex: 'boneplaster', tint: 0xcdbfa2 }, { tex: 'greyfelt', tint: 0xb3ab9a }, { tex: 'greyfelt', tint: 0x8d8678 }],
  treadles: [{ tex: 'wetwood', tint: 0x857f6c }, { tex: 'wetwood', tint: 0x968f78 }, { tex: 'wetwood', tint: 0x5d5a4c }],
  cards: [{ tex: 'dustboard', tint: 0xcdb488 }, { tex: 'shingle', tint: 0x8c7f72 }, { tex: 'dustboard', tint: 0x9a8662 }],
  crown: [{ tex: 'plank', tint: 0x9a968a }, { tex: 'shingle', tint: 0x9aa3a6 }, { tex: 'underboards', tint: 0x8d8c80 }],
  roll: [{ tex: 'plank', tint: 0x9c7a5e }, { tex: 'plank', tint: 0xa8866a }, { tex: 'plank', tint: 0x7c5f4a }],
  reed: [{ tex: 'girder', tint: 0xb0b4b4 }, { tex: 'girder', tint: 0xc0c4c4 }, { tex: 'girder', tint: 0x8c9090 }],
};
/** Rooms that are inside something drawn elsewhere. */
const own = new Set(['selvage.town', 'roll.outer', 'roll.galleries', 'roll.rubbings', 'roll.before', 'roll.names', 'roll.office', 'roll.core']);

interface Box {
  id: string;
  r: PlacedRoom;
  lo: P3;
  hi: P3;
  open: boolean;
  /** One looks out of it, so nothing far may stand in it. */
  sees: boolean;
}
type Rect = [a0: number, a1: number, b0: number, b1: number];
/** What is left of a piece of wall when a hole is taken out of it. */
function less([x0, x1, y0, y1]: Rect, [h0, h1, k0, k1]: Rect): Rect[] {
  if (h0 >= x1 || h1 <= x0 || k0 >= y1 || k1 <= y0) return [[x0, x1, y0, y1]];
  const p: Rect[] = [],
    m0 = Math.max(x0, h0),
    m1 = Math.min(x1, h1);
  if (h0 > x0) p.push([x0, h0, y0, y1]);
  if (h1 < x1) p.push([h1, x1, y0, y1]);
  if (k0 > y0) p.push([m0, m1, y0, k0]);
  if (k1 < y1) p.push([m0, m1, k1, y1]);
  return p;
}
class Rooms {
  all: Box[];
  private atlas: Atlas;
  constructor(atlas: Atlas) {
    this.atlas = atlas;
    this.all = [...atlas.rooms].filter(([id]) => !id.startsWith('proof.')).map(([id, r]) => {
      const [x, y, z] = r.plan.at!,
        [w, h, d] = r.plan.size!;
      return { id, r, lo: [x - w / 2, y, z - d / 2], hi: [x + w / 2, y + h, z + d / 2], open: !!r.plan.open, sees: !!r.plan.open || outlooks.has(id) };
    });
  }
  /** One side of a room's box with its doors left out, in the two directions along it. */
  side(b: Box, side: Side, pad = 0.35): Rect[] {
    const level = side === 't' || side === 'b',
      a = side === 'e' || side === 'w' ? 2 : 0,
      u = level ? 2 : 1,
      o = b.r.plan.at!;
    let parts: Rect[] = [[b.lo[a], b.hi[a], b.lo[u], b.hi[u]]];
    for (const d of Object.values(this.atlas.doorways(b.id))) {
      if (d.face !== (level ? (side === 't' ? 'up' : 'down') : side)) continue;
      const h = d.wide / 2 + pad,
        c = o[a] + d.at[a],
        v = o[u] + d.at[u],
        [h0, h1, k0, k1] = level ? [c - h, c + h, v - h, v + h] : [c - h, c + h, v - 0.3, v + d.high + pad];
      parts = parts.flatMap((p) => less(p, [h0, h1, k0, k1]));
    }
    return parts;
  }
  /** Its doors on one side, in the world: where along it, and how high. A hatch: from west to east, and from north to south. */
  doors(b: Box, side: Side, pad = 0.4): Rect[] {
    const a = side === 'e' || side === 'w' ? 2 : 0,
      o = b.r.plan.at!;
    if (side === 't' || side === 'b')
      return Object.values(this.atlas.doorways(b.id))
        .filter((d) => d.face === (side === 't' ? 'up' : 'down'))
        .map(({ at: [x, , z], wide, high }) => [o[0] + x - wide / 2 - pad, o[0] + x + wide / 2 + pad, o[2] + z - high / 2 - pad, o[2] + z + high / 2 + pad]);
    return Object.values(this.atlas.doorways(b.id))
      .filter((d) => d.face === side)
      .map((d) => [o[a] + d.at[a] - d.wide / 2 - pad, o[a] + d.at[a] + d.wide / 2 + pad, o[1] + d.at[1] - 0.3, o[1] + d.at[1] + d.high + pad]);
  }
  doorsOf(b: Box) {
    return this.atlas.doorways(b.id);
  }
  /** Metres of air on that side before the nearest room, or the nearest that one looks out of. */
  free(b: Box, side: Side, only = false) {
    const ax = side === 't' || side === 'b' ? 1 : side === 'e' || side === 'w' ? 0 : 2,
      up = side === 't' || side === 'e' || side === 's',
      [u, v] = [0, 1, 2].filter((i) => i !== ax);
    let best = 60;
    for (const c of this.all) {
      if (c === b || (only && !c.sees)) continue;
      if (Math.min(b.hi[u], c.hi[u]) - Math.max(b.lo[u], c.lo[u]) < 0.1 || Math.min(b.hi[v], c.hi[v]) - Math.max(b.lo[v], c.lo[v]) < 0.1) continue;
      const gap = up ? c.lo[ax] - b.hi[ax] : b.lo[ax] - c.hi[ax];
      if (gap > -0.01) best = Math.min(best, gap);
    }
    return best;
  }
  /** The largest piece of a room's top that has air over it, or of its underside with air `below`. */
  lid(b: Box, least = 2.5, below = false): Box | null {
    let x = { ...b, lo: [...b.lo] as P3, hi: [...b.hi] as P3 };
    for (const c of this.all) {
      const gap = below ? b.lo[1] - c.hi[1] : c.lo[1] - b.hi[1],
        past = below ? c.lo[1] < b.lo[1] - 0.1 : c.hi[1] > b.hi[1] + 0.1;
      if (c === b || gap < -0.01 - (past ? 1e3 : 0) || gap > least) continue;
      if (c.hi[0] <= x.lo[0] || c.lo[0] >= x.hi[0] || c.hi[2] <= x.lo[2] || c.lo[2] >= x.hi[2]) continue;
      const cut = ([[0, 'hi', c.lo[0]], [0, 'lo', c.hi[0]], [2, 'hi', c.lo[2]], [2, 'lo', c.hi[2]]] as const).map(([i, k, v]) => {
        const y = { ...x, lo: [...x.lo] as P3, hi: [...x.hi] as P3 };
        y[k][i] = v;
        return y;
      });
      const size = (q: Box) => Math.max(0, q.hi[0] - q.lo[0]) * Math.max(0, q.hi[2] - q.lo[2]);
      x = cut.sort((p, q) => size(q) - size(p))[0];
    }
    return Math.min(x.hi[0] - x.lo[0], x.hi[2] - x.lo[2]) > 5 ? x : null;
  }
  /** Is this point inside any room? */
  filled(p: P3) {
    return this.all.some((c) => [0, 1, 2].every((i) => p[i] > c.lo[i] && p[i] < c.hi[i]));
  }
  /** Is this point inside a room with walls? Under the open sky of another a house front may be seen. */
  walled(p: P3) {
    return this.all.some((c) => !c.open && [0, 1, 2].every((i) => p[i] > c.lo[i] && p[i] < c.hi[i]));
  }
  /** Is this point inside a room one looks out of? */
  within(p: P3, pad = 0) {
    return this.all.some((c) => c.sees && [0, 1, 2].every((i) => p[i] > c.lo[i] - pad && p[i] < c.hi[i] + pad));
  }
}

/** Does a triangle go through a box? Their boxes are known to overlap already, so what is left is its own plane and the nine directions square to an edge of each. */
function meets(at: Float32Array, p: number, q: number, s: number, lo: P3, hi: P3) {
  const h = lo.map((v, k) => (hi[k] - v) / 2),
    c = [p, q, s].map((i) => lo.map((v, k) => at[i + k] - v - h[k])),
    edge = [0, 1, 2].map((i) => c[(i + 1) % 3].map((v, k) => v - c[i][k])),
    apart = (x: number, y: number, z: number) => {
      const d = c.map((v) => v[0] * x + v[1] * y + v[2] * z),
        r = h[0] * Math.abs(x) + h[1] * Math.abs(y) + h[2] * Math.abs(z);
      return Math.min(...d) > r || Math.max(...d) < -r;
    },
    [u, v] = edge;
  if (apart(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])) return false;
  return !edge.some(([x, y, z]) => apart(0, z, -y) || apart(-z, 0, x) || apart(y, -x, 0));
}
/**
 * Whatever of the land and the works stands inside a room that one looks out of is put away while that room is drawn (it goes under the name `room!`, or `region!`), and what
 * belongs to another room is taken away altogether. Triangles from the `from`th number on, up to `to`. `doorways`: only what stands in a doorway.
 */
export function* tidy(b: Brush, atlas: Atlas, of: (id: string, make?: boolean) => number, spans: [from: number, to: number][], doorways = false): Generator<void> {
  const R = new Rooms(atlas),
    rooms = R.all.filter(() => !doorways).map((c) => ({ sees: c.sees, open: c.open, lo: c.lo.map((v) => v + 0.3) as P3, hi: c.hi.map((v) => v - 0.3) as P3, own: [of(c.id, false), of(c.id + '+', false)], id: c.id, door: false })),
    hill = of(WIDE + '?'),
    /** What was put away, by its number. */
    names = new Map<number, string>();
  // And in every doorway, also of rooms one can't look out of: the long wall of a mill may run right across one.
  for (const c of R.all)
    for (const side of SIDES)
      for (const [p, q, k, l] of R.doors(c, side, 0)) {
        const ew = side === 'e' || side === 'w',
          at = side === 's' ? c.hi[2] : side === 'n' ? c.lo[2] : side === 'e' ? c.hi[0] : c.lo[0];
        rooms.push({ sees: true, open: false, lo: ew ? [at - 0.9, k + 0.5, p] : [p, k + 0.5, at - 0.9], hi: ew ? [at + 0.9, l, q] : [q, l, at + 0.9], own: [], id: c.id, door: true });
      }
  const part = new Uint8Array(b.index.n / 3);
  for (const [from, to] of b.things) part.fill(1, from / 3, to / 3);
  // The last stretch is what cutting adds.
  for (const [from, to] of [...spans, [b.index.n, Infinity]])
    for (let i = from; i < Math.min(to, b.index.n); i += 3) {
      // Splitting a face can grow the brush and replace its backing arrays.
      // Read the current ones even when revisiting the first half of a cut.
      const at = b.pos.data, misc = b.misc.data, index = b.index.data,
        [p, q, s] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3],
        mine = misc[index[i] * 4],
        x0 = Math.min(at[p], at[q], at[s]),
        x1 = Math.max(at[p], at[q], at[s]),
        y0 = Math.min(at[p + 1], at[q + 1], at[s + 1]),
        y1 = Math.max(at[p + 1], at[q + 1], at[s + 1]),
        z0 = Math.min(at[p + 2], at[q + 2], at[s + 2]),
        z1 = Math.max(at[p + 2], at[q + 2], at[s + 2]);
      // The hill turns round the rooms in mound.ts. A second cut opens the seam at the foot of the bank.
      if (mine === hill) continue;
      let met = '',
        cut = false;
      for (const { lo, hi, own, id, door, sees } of rooms) {
        // From a room without a view of its own one still sees through the next. No other room's roof may stand in it.
        if (sees ? door && mine : !mine) continue;
        if (x1 < lo[0] || x0 > hi[0] || y1 < lo[1] - 0.4 || y0 > hi[1] || z1 < lo[2] || z0 > hi[2] || (mine && own.includes(mine))) continue;
        // A post that stands on this room's roof, with its foot a hand deep in it, stays: whatever it carries would hang in the air.
        if (mine && hi[1] - y0 < 0.25 && y1 - hi[1] > 1) continue;
        // The roof of a room below, which is this one's floor, goes too. A beam under it stays, and so do that room's walls: they end where this one begins, and are one piece from top to bottom.
        if (!meets(at, p, q, s, mine && y1 - y0 < 0.5 ? [lo[0], lo[1] - 0.4, lo[2]] : lo, hi)) continue;
        // Nothing is drawn of a triangle whose corners are one.
        if (mine) {
          // A roof that somebody lives on one corner of keeps the rest: cut like the land below, until only what is under them goes.
          if (y1 - y0 < 0.5 && b.halve(i, 6)) cut = true;
          else index[i + 1] = index[i + 2] = index[i];
          break;
        }
        // In two rooms of a region at once: put away in all of them.
        met = met && met !== id ? id.split('.')[0] : id;
      }
      if (cut) {
        i -= 3;
        continue;
      }
      // A large piece of land is cut in two until only what is in the room goes. Its other half is looked at at the end.
      if (met && !part[i / 3] && b.halve(i, 11)) {
        i -= 3;
        continue;
      }
      if (met) {
        const n = of(met + '!');
        names.set(n, met);
        b.apart(i, n);
      }
      if (i % 4500 === 0) yield;
    }
  // What lost a part goes whole.
  const misc = b.misc.data, index = b.index.data;
  for (const [from, to] of b.things) {
    let met = '';
    for (let i = from; i < to; i++) {
      const n = names.get(misc[index[i] * 4]);
      if (n && n !== met) met = met ? n.split('.')[0] : n;
    }
    if (met) for (let i = from; i < to; i++) misc[index[i] * 4] = of(met + '!');
  }
}

/** Meet on the box edges. Pushing each face out on its own leaves a slit of sky at every corner. */
function plain(b: Brush, R: Rooms, x: Box, side: Side, mat: Mat) {
  const { lo, hi } = x;
  let parts = R.side(x, side, -0.05);
  // Where a yard stands on this roof the yard's own floor lies. Taken out here, the cut is a straight one; tidy would gnaw at it until it had teeth.
  if (side === 't') for (const c of R.all) if (c.sees && c !== x && Math.abs(c.lo[1] - hi[1]) < 0.5) parts = parts.flatMap((p) => less(p, [c.lo[0], c.hi[0], c.lo[2], c.hi[2]]));
  for (const [p, q, s, t] of parts) {
    if (side === 's') b.box(p, s, 0, q, t, hi[2], mat, 's');
    if (side === 'n') b.box(p, s, lo[2], q, t, 0, mat, 'n');
    if (side === 'e') b.box(0, s, p, hi[0], t, q, mat, 'e');
    if (side === 'w') b.box(lo[0], s, p, 0, t, q, mat, 'w');
    if (side === 't') b.box(p, 0, s, q, hi[1], t, mat, 't');
    if (side === 'b') b.box(p, lo[1], s, q, 0, t, mat, 'b');
  }
}
/** The Mooring stands on part of the Run. Fit the exposed boards to its
 * west edge before tidy cuts triangles, or the joint looks like a saw.
 * Under the landing the slates sit just below the real ones in foot(). */
function runRoof(b: Brush, R: Rooms, x: Box, boards: Mat) {
  const west = R.all.find(c => c.id === 'selvage.mooring')!.lo[0],
    [left, , north] = x.lo, [, y, south] = x.hi,
    slate: Mat = { tex: 'shingle', tint: 0x6c5450 },
    oak: Mat = { tex: 'blackoak', tint: 0x956e55 };
  // Leave room for the whole sash. The clear opening in the slates is
  // wider than the drop in the plan, especially along the hinge.
  for (const [p, q, s, t] of R.side(x, 't', 0.45)) {
    if (p < west) b.box(p, y - 0.42, s, Math.min(q, west), y, t, boards, 't');
    if (q > west) b.box(Math.max(p, west), y - 0.62, s, q, y - 0.34, t, slate, 't');
  }
  // An oak edge on the step and a return into the wall plate at either end.
  b.box(west - 0.44, y - 0.44, north + 0.03, west, y + 0.16, south - 0.03, oak, 'tnsew');
  for (const z of [north + 0.03, south - 0.49]) b.box(left, y - 0.42, z, west - 0.44, y + 0.16, z + 0.46, oak, 'tns');
}

/** Middle, length and yaw of an upright side, to hang things on. */
function wallOf(x: Box, side: 'n' | 's' | 'e' | 'w') {
  const ew = side === 'e' || side === 'w',
    cx = (x.lo[0] + x.hi[0]) / 2,
    cz = (x.lo[2] + x.hi[2]) / 2;
  return { x: side === 'e' ? x.hi[0] : side === 'w' ? x.lo[0] : cx, z: side === 's' ? x.hi[2] : side === 'n' ? x.lo[2] : cz, yaw: YAW[side], w: ew ? x.hi[2] - x.lo[2] : x.hi[0] - x.lo[0], h: x.hi[1] - x.lo[1] };
}
/** Is a patch of that wall clear of doors? a, y: middle along it and lower edge, in the wall's own measure. */
function clear(R: Rooms, x: Box, side: 'n' | 's' | 'e' | 'w', a: number, y: number, w: number, h: number) {
  const s = wallOf(x, side),
    ew = side === 'e' || side === 'w',
    at = (ew ? s.z : s.x) + (side === 's' || side === 'w' ? a : -a);
  return R.side(x, side, 0.8).some(([p, q, k, l]) => at - w / 2 >= p - 0.01 && at + w / 2 <= q + 0.01 && y >= k - 0.01 && y + h <= l + 0.01);
}
const shade = (hex: number, k: number) => byte(hex).reduce((s, c) => (s << 8) | Math.min(255, Math.round(c * k)), 0);

/* ---------- one way of dressing for each region ---------- */

const green = [0x8aa060, 0x74904e, 0xa9ac66, 0x668050, 0xa8925c, 0x966c4c];
/** The top of something that has lain there for generations: uneven, grown over, hanging down a little at its edges, with what people have put on it. */
function crest(b: Brush, R: Rooms, whole: Box, m: Mat, wood = false) {
  const x = R.lid(whole);
  if (!x) return;
  const air = R.free(x, 't');
  const [w, d] = [x.hi[0] - x.lo[0], x.hi[2] - x.lo[2]],
    n = Math.max(4, Math.round(w / 6) + 1),
    k = Math.max(4, Math.round(d / 6) + 1),
    bump = Math.min(1.9, air * 0.3),
    seed = b.rand() * 50,
    up = (i: number, j: number) => (i === 0 || j === 0 || i === n - 1 || j === k - 1 ? 0 : bump * (0.25 + 0.75 * Math.abs(swell(i * 7 + seed, j * 7, 9)))),
    at = (i: number, j: number): P3 => [x.lo[0] + ((i - 1) / (n - 3)) * w, 0, x.hi[2] - ((j - 1) / (k - 3)) * d];
  // One more row round it than the top has: that is the part that hangs over.
  b.net(n, k, (i, j) => {
    const [px, , pz] = at(Math.min(n - 2, Math.max(1, i)), Math.min(k - 2, Math.max(1, j))),
      ox = i === 0 ? -0.9 : i === n - 1 ? 0.9 : 0,
      oz = j === 0 ? 0.9 : j === k - 1 ? -0.9 : 0;
    return [px + ox, x.hi[1] + 0.3 + up(i, j) - (ox || oz ? 1.8 : 0), pz + oz];
  }, () => ({ ...m, tint: shade(m.tint, b.pick(0.86, 1.08)) }));
  const sees = (r: number): [number, number] => [b.pick(x.lo[0] + r, x.hi[0] - r), b.pick(x.lo[2] + r, x.hi[2] - r)],
    area = w * d;
  if (wood) {
    if (air > 9) for (let i = 0; i < Math.min(6, area / 170); i++) {
      const [px, pz] = sees(3);
      tree(b, px, x.hi[1] + 0.4, pz, Math.min(air - 1, b.pick(7, 14)));
    }
    return;
  }
  // Bundles somebody meant to come back for.
  for (let i = 0; i < Math.min(5, area / 130); i++) {
    const [px, pz] = sees(4),
      r = b.pick(0.5, 1.1),
      a = b.rand() * 3,
      l = b.pick(3, 6);
    b.tube([px - Math.cos(a) * l, x.hi[1] + r + 0.8, pz - Math.sin(a) * l], [px + Math.cos(a) * l, x.hi[1] + r + 0.8, pz + Math.sin(a) * l], r, r, 5, { tex: 'twist', tint: [0xa8764e, 0x8f6b4c, 0x93a060, 0xb08a50][i % 4], uv: 2 });
  }
  if (area < 380 || air < 9) return;
  // Allotments: a hut with its lamp lit, rows of something, a line of washing.
  const [hx, hz] = sees(6);
  b.at(hx, x.hi[1] + 0.6, hz, Math.floor(b.rand() * 4) * 1.57, () => {
    const p: Mat = { tex: 'plank', tint: 0xb09470 };
    b.box(-1.8, 0, -1.5, 1.8, 2.6, 1.5, p, 'nsew');
    b.roof(-1.8, -1.5, 1.8, 1.5, 2.6, 1.5, { tex: 'shingle', tint: 0x9a6a50 }, p, 'x', 0.4);
    b.pane(0.7, 0.9, 1.5, 0, 0.8, 1, { tex: 'window', tint: LIT, glow: 1 });
    b.light(0.7, 1.4, 2.1, 2.6, 0xffb45c, 0.8);
    for (let i = 0; i < 5; i++) b.box(3 + i * 1.5, 0, -3.2, 3.7 + i * 1.5, 0.9, 3.2, { tex: 'mossfelt', tint: [0x7f9a4c, 0xb0a04c, 0x5f8a50][i % 3] }, 'nsewt');
    for (const q of [0, 5.4]) b.tube([-3 - q, 0, 3], [-3 - q, 3, 3], 0.09, 0.09, 3, oak);
    b.rope([-3, 2.9, 3], [-8.4, 2.9, 3], 0.05, { tex: 'twist', tint: 0xc0b090 }, 0.3);
    for (let i = 0; i < 4; i++) for (const f of [0, Math.PI]) b.pane(-3.9 - i * 1.25, 1.1, 3, f, 1, 1.6, { tex: 'weave', tint: [0xe8dcc0, 0xa8402e, 0x4f7a8c, 0xc9a23c][i], thin: 1, uv: 2 }, undefined, 0);
  });
}
/** A house is a frame first: a post at each corner, a sill it stands on and a plate its roof lies on, all thicker than what they hold. */
function framed(b: Brush, R: Rooms, x: Box, m: Mat, r = 0.9) {
  const [x0, x1, z0, z1] = [x.lo[0], x.hi[0], x.lo[2], x.hi[2]],
    { room } = b;
  // Of a house that is put away nothing stays: four bare posts and a sill in mid air are worse than none.
  b.room = AWAY.includes(x.id) ? room : 0;
  for (const [px, pz] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) if (!R.within([px, (x.lo[1] + x.hi[1]) / 2, pz], r)) b.box(px - r, x.lo[1] - 1.2, pz - r, px + r, x.hi[1] + 0.6, pz + r, m, 'nsewtb');
  for (const side of SIDES) {
    if (R.free(x, side, true) < r + 0.5) continue;
    const s = wallOf(x, side);
    for (const [y, h] of [[x.lo[1] - 0.8, 1.5], [x.hi[1] - 0.9, 1.5]]) {
      if (!clear(R, x, side, 0, Math.max(x.lo[1], y), s.w * 0.98, h - 0.8)) continue;
      // On the reel gate one stands level with the end grain of this plate.
      const ends = x.id === 'creel.run' && side === 'w' && y + h > x.hi[1];
      b.at(s.x, y, s.z, s.yaw, () => b.box(-s.w / 2, 0, -0.4, s.w / 2, h, r + 0.1, m, ends ? 'nsewtb' : 'stb'));
    }
  }
  b.room = room;
}
/** A board on each corner that stands free, for the bands to run into: two houses side by side are seldom built on one level, and their bands ended in the air. */
function cornered(b: Brush, R: Rooms, x: Box, m: Mat, r = 0.46) {
  for (const px of [x.lo[0], x.hi[0]])
    for (const pz of [x.lo[2], x.hi[2]]) {
      const taken = R.all.some((c) => c !== x && c.lo[1] < x.hi[1] - 1 && c.hi[1] > x.lo[1] + 1 && px > c.lo[0] - r && px < c.hi[0] + r && pz > c.lo[2] - r && pz < c.hi[2] + r);
      if (!taken) b.box(px - r, x.lo[1] - 0.45, pz - r, px + r, x.hi[1], pz + r, m, 'nsewb');
    }
}
/** Something built of upright planks with bands round it. */
function staves(b: Brush, R: Rooms, x: Box, band: Mat = strap, every = 9, from = 3) {
  for (const side of SIDES) {
    if (R.free(x, side, true) < 0.6) continue;
    const s = wallOf(x, side);
    for (let y = x.lo[1] + from; y < x.hi[1] - 1; y += every) if (clear(R, x, side, 0, y, s.w * 0.98, 0.8)) b.at(s.x, y, s.z, s.yaw, () => b.box(-s.w / 2 - 0.3, 0, -0.1, s.w / 2 + 0.3, 0.8, 0.35, band, 'stb'));
  }
}
/** Racks: shelves that stick out, with bobbins on them by colour, and gaps where somebody has been. Here and there a board to walk on, a ladder, a lamp. */
/** From below: a floor on its joists, and the ends of thread that were tied to them. */
function under(b: Brush, R: Rooms, x: Box) {
  // Over a room close below there are joists all the same, only nothing hangs into it.
  const air = R.free(x, 'b', true);
  if (air < 1.2) return;
  const y = x.lo[1],
    joist: Mat = { tex: 'plank', tint: 0x6a5048 };
  let k = 0;
  for (let z = x.lo[2] + 2; z < x.hi[2] - 1; z += 3.4) {
    b.box(x.lo[0], y - 0.7, z - 0.22, x.hi[0], y, z + 0.22, joist, 'nsb');
    if (air < 5) continue;
    const u = x.lo[0] + 1.5 + ((k++ * 0.618) % 1) * (x.hi[0] - x.lo[0] - 3);
    b.rope([u, y - 0.6, z], [u + 0.3, y - 3 - ((k * 0.382) % 1) * 5, z], 0.12, { tex: 'twist', tint: kept(u, y, z) });
  }
}
/** The heap where it stands against a yard: it can't bulge there, for the air is the yard's, so somebody has shored it. Posts, walings, and boards between them as far up as there were boards; over them
 * the thrums press out in rolls. It sticks out no more than a hand. By its place, not by chance. */
function shored(b: Brush, R: Rooms, x: Box) {
  const post: Mat = { tex: 'blackoak', tint: 0x9a7c60 },
    waling: Mat = { tex: 'plank', tint: 0x6e5644 };
  for (const side of SIDES) {
    // Only where a yard begins at the wall or a step from it. Elsewhere the heap itself lies before it.
    if (R.free(x, side, true) > 3.5) continue;
    const s = wallOf(x, side),
      n = Math.max(2, Math.round(s.w / 5.6)),
      bay = s.w / n,
      rows = Math.max(2, Math.round(s.h / 5)),
      tall = s.h / rows,
      [ox, oz] = [Math.sin(s.yaw), Math.cos(s.yaw)],
      free = (a: number, y: number) => {
        const p: P3 = [s.x + ox * 0.5 + oz * a, y, s.z + oz * 0.5 - ox * a];
        return !R.walled(p);
      },
      on = (a: number, y: number, w: number, h: number) => clear(R, x, side, a, y, w, h) && [-0.45, 0.45].every((i) => [0.1, 0.9].every((j) => free(a + i * w, y + j * h)));
    b.at(s.x, 0, s.z, s.yaw, () => {
      for (let j = 0; j < rows; j++) {
        const y = x.lo[1] + j * tall;
        for (let i = 0; i < n; i++) {
          const a = (i + 0.5) * bay - s.w / 2;
          if (!on(a, y, bay * 0.98, tall * 0.98)) continue;
          const k = (i * 7 + j * 5 + ((i * j) % 4) * 3) % 13,
            // The boards give out towards the top, in one bay sooner than in the next.
            up = j < rows - 2 ? 1 : j === rows - 2 ? [1, 0.55, 0.8, 1, 0.35][(i * 3) % 5] : [0, 0.3, 0, 0][(i * 3) % 4];
          for (const e of i === n - 1 ? [-1, 1] : [-1]) b.box(a + (e * bay) / 2 - 0.42, y, 0, a + (e * bay) / 2 + 0.42, y + tall, 0.27, post, 'sew');
          b.box(a - bay / 2, y - 0.3, 0, a + bay / 2, y + 0.3, 0.22, waling, 'stb');
          if (j === rows - 1) b.box(a - bay / 2 - 0.42, y + tall - 0.7, 0, a + bay / 2 + 0.42, y + tall, 0.28, post, 'stbew');
          if (up) b.box(a - bay / 2 + 0.42, y + 0.3, 0, a + bay / 2 - 0.42, y + 0.3 + (tall - 0.6) * up, 0.1, { tex: 'timbered', tint: [0x8f745c, 0x7c6656, 0x9c8060, 0x86705a][k % 4] }, 'st');
          // Where there are none it comes out between the posts, one lot over the other.
          for (let r = up * (tall - 0.6) + 1; r < tall - 0.5; r += 1.25) {
            const w = bay / 2 - 0.4,
              h = y + r;
            b.quad([a - w, h - 0.75, 0.02], [a + w, h - 0.75, 0.02], [a + w, h, 0.26], [a - w, h, 0.26], { tex: 'twist', tint: [0x7a8a56, 0x8c7a50, 0x6c7f5c, 0x96694c, 0x84905c][(k + Math.round(r)) % 5], uv: 2.4 });
            b.quad([a - w, h, 0.26], [a + w, h, 0.26], [a + w, h + 0.45, 0.02], [a - w, h + 0.45, 0.02], { tex: 'twist', tint: [0x7a8a56, 0x8c7a50, 0x6c7f5c, 0x96694c, 0x84905c][(k + Math.round(r)) % 5], uv: 2.4 });
          }
          // People live in it: a window in a board here and there.
          if (up === 1 && (k === 3 || k === 8)) {
            b.box(a - 0.85, y + 1.5, 0, a + 0.85, y + 3.5, 0.16, waling, 'stbew');
            b.pane(a, y + 1.7, 0.16, 0, 1.3, 1.6, { tex: 'window', tint: LIT, glow: 0.85 }, undefined, 0.03);
            b.light(a, y + 2.5, 0.6, 2.4, 0xffc070, 0.45);
          }
        }
      }
    });
  }
}
const sling: Mat = { tex: 'weave', tint: 0x94523c, uv: 2.4 };
/** Where they go round a house, along x: between its windows, and as far out as its tray goes. The strings they hang from come down on its north and south sides. */
function slings(R: Rooms, x: Box) {
  const w = x.hi[0] - x.lo[0],
    n = Math.max(2, Math.floor((w - 1.5) / 5.4)),
    inset = Math.min(w, x.hi[2] - x.lo[2]) * 0.3 - 0.5,
    doors = [...R.doors(x, 'n', 1), ...R.doors(x, 's', 1)],
    at = Array.from({ length: n - 1 }, (_, i) => (x.lo[0] + x.hi[0]) / 2 + ((i + 1) / n - 0.5) * (w - 1.5)).filter((c) => c > x.lo[0] + inset && c < x.hi[0] - inset && !doors.some(([p, q]) => c > p && c < q));
  return at.filter((_, i) => i === 0 || i === at.length - 1 || (at.length > 4 && i === at.length >> 1));
}
/** The broad bands a house of the Harness hangs in: up both its sides from the keel, and from an iron at the eaves on a cable to the beam over it. */
function slung(b: Brush, R: Rooms, x: Box, up: number) {
  for (const side of ['n', 's'] as const) {
    if (R.free(x, side, true) < 1.6) continue;
    const z = side === 'n' ? x.lo[2] : x.hi[2],
      s = side === 'n' ? -1 : 1;
    for (const c of slings(R, x)) {
      const free = (y: number) => !R.filled([c, y, z + s * 0.6]);
      if (![0.1, 0.5, 0.9].every((k) => free(x.lo[1] + k * (x.hi[1] - x.lo[1])))) continue;
      b.box(c - 0.7, x.lo[1] - 0.4, Math.min(z, z + s * 0.6), c + 0.7, x.hi[1] - 0.6, Math.max(z, z + s * 0.6), sling, 'nsewtb');
      b.box(c - 1, x.hi[1] - 1.4, Math.min(z, z + s * 1.3), c + 1, x.hi[1] - 0.5, Math.max(z, z + s * 1.3), strap, 'nsewtb');
      if (up > x.hi[1] + 6) b.tube([c, x.hi[1] - 0.6, z + s * 1.15], [c, up, z - s], 0.26, 0.26, 4, { tex: 'twist', tint: 0x9c8868 });
    }
  }
}
/** What hangs from strings has a keel: under each of these houses its floor goes down like a boat's, ribs over dark felt, to a long tray with a lantern under it and its bell ropes let down. One stands below them more often than beside them. */
function keel(b: Brush, R: Rooms, whole: Box, felt: Mat) {
  const x = R.lid(whole, 6, true);
  if (!x || Object.values(R.doorsOf(whole)).some((q) => q.face === 'down')) return;
  const air = R.free(x, 'b'),
    [w, d] = [x.hi[0] - x.lo[0], x.hi[2] - x.lo[2]],
    y = x.lo[1],
    deep = Math.min(4.6, air - 1.2, Math.min(w, d) * 0.17);
  if (deep < 1.4) return;
  const rib: Mat = { tex: 'limewood', tint: 0xb89c72, warm: 0.5 },
    dark: Mat = { ...felt, tint: 0x6f6960, ao: 0.8 },
    k = Math.min(w, d) * 0.3,
    low = y - deep,
    // The rim, half way down and the tray: how far in, how high.
    rings: [number, number][] = [[0.15, y], [k * 0.42, y - deep * 0.7], [k, low]],
    at = ([i, h]: [number, number], u: number, v: number): P3 => [u ? x.hi[0] - i : x.lo[0] + i, h, v ? x.hi[2] - i : x.lo[2] + i];
  for (const j of [1, 2]) {
    const [p, q] = [rings[j - 1], rings[j]];
    for (const [a, c] of [[[0, 1], [1, 1]], [[1, 1], [1, 0]], [[1, 0], [0, 0]], [[0, 0], [0, 1]]]) b.quad(at(q, a[0], a[1]), at(q, c[0], c[1]), at(p, c[0], c[1]), at(p, a[0], a[1]), dark);
    // A band where the boards change their slope, and the four hips.
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) b.beam(at(p, u, v), at(q, u, v), 0.7, 0.6, rib);
  }
  b.box(x.lo[0] + k, low, x.lo[2] + k, x.hi[0] - k, low, x.hi[2] - k, { tex: 'underboards', tint: 0x8a7a64 }, 'b');
  for (const [i, h, s] of [[-0.35, y - 0.1, 0.8], [k, low - 0.1, 0.55]]) {
    // Where the keel ends at another house's wall its rim lies before that wall, not in it.
    const [x0, x1, z0, z1] = ([[0, 'lo'], [0, 'hi'], [2, 'lo'], [2, 'hi']] as const).map(([a, e]) => x[e][a] + (e === 'lo' ? 1 : -1) * (i < 0 && x[e][a] !== whole[e][a] ? s / 2 + 0.02 : i));
    for (const z of [z0, z1]) b.beam([x0, h, z], [x1, h, z], s, s, rib);
    for (const q of [x0, x1]) b.beam([q, h, z0], [q, h, z1], s, s, rib);
  }
  // Ribs from the rim to the tray, on all four sides.
  for (const [a, long] of [[0, w], [2, d]]) {
    const n = Math.max(2, Math.round((long - 2 * k) / 4.4));
    for (let i = 0; i <= n; i++)
      for (const s of [0, 1])
        for (const j of [1, 2]) {
          const c = x.lo[a] + k + ((long - 2 * k) * i) / n,
            p = ([e, h]: [number, number]): P3 => (a ? [s ? x.hi[0] - e : x.lo[0] + e, h, c] : [c, h, s ? x.hi[2] - e : x.lo[2] + e]);
          b.beam(p(rings[j - 1]), p(rings[j]), 0.4, 0.5, rib);
        }
  }
  // The slings go on under it, from one side to the other. Its lantern shines up at them: in the haze down in the town nothing dark is seen of a house a hundred metres up.
  const lit: Mat = { tex: 'twist', tint: 0xe8c490, uv: 2.4, warm: 1, glow: 0.16 };
  for (const c of slings(R, whole)) {
    if (c < x.lo[0] + k - 0.6 || c > x.hi[0] - k + 0.6) continue;
    const at = [...rings.map(([i, h]): P3 => [c, h - 0.3, x.lo[2] + i - 0.1]), ...rings.map(([i, h]): P3 => [c, h - 0.3, x.hi[2] - i + 0.1]).reverse()];
    for (let i = 1; i < at.length; i++) b.beam(at[i - 1], at[i], 1.6, 0.34, lit);
  }
  // Hatches in its tray, some with somebody up there who has a light.
  const [tw, td] = [w - 2 * k, d - 2 * k];
  for (let i = 0; i < (tw > 9 ? 4 : 0); i++) {
    const [hx, hz] = [x.lo[0] + k + tw * (i % 2 ? 0.7 : 0.3), x.lo[2] + k + td * (i < 2 ? 0.2 : 0.8)],
      on = (i * 7 + Math.round(y)) % 4 < 2;
    b.box(hx - 1.2, low - 0.16, hz - 1.2, hx + 1.2, low, hz + 1.2, rib, 'nsewb');
    b.box(hx - 0.9, low - 0.2, hz - 0.9, hx + 0.9, low - 0.16, hz + 0.9, on ? { tex: 'plain', tint: LIT, glow: 1 } : dark, 'b');
  }
  // Its lantern, and what the ringers let down.
  const [cx, cz] = [(x.lo[0] + x.hi[0]) / 2, (x.lo[2] + x.hi[2]) / 2],
    room = (h: number) => Math.min(h, air - deep - 1);
  if (room(3) < 2) return;
  // Its light is no wider than it hangs low: the boards over it would cut it off square.
  const hangs = room(3.4) - 1;
  b.tube([cx, low - hangs, cz], [cx, low, cz], 0.08, 0.08, 3, strap);
  b.box(cx - 0.5, low - hangs - 1, cz - 0.5, cx + 0.5, low - hangs, cz + 0.5, { tex: 'window', tint: LIT, glow: 0.9 }, 'nsewtb');
  b.light(cx, low - hangs - 0.5, cz, hangs + 0.4, 0xffb860, 0.7);
  for (const [u, v, l] of [[0.24, 0.3, 9], [0.7, 0.22, 6], [0.62, 0.74, 11]]) {
    const [px, pz, e] = [x.lo[0] + w * u, x.lo[2] + d * v, room(l)];
    if (R.within([px, low - e, pz], 0.5) || R.within([px, low - 1, pz], 0.5)) continue;
    b.tube([px, low - e, pz], [px, low + 0.4, pz], 0.09, 0.09, 3, { tex: 'twist', tint: 0xc9b48c });
    b.tube([px, low - e - 1.5, pz], [px, low - e, pz], 0.34, 0.2, 5, { tex: 'thrum', tint: 0xa8523a });
  }
}
function rack(b: Brush, R: Rooms, x: Box) {
  const wood: Mat = { tex: 'plank', tint: 0xc09c84 };
  for (const side of SIDES) {
    if (R.free(x, side, true) < 1.2) {
      above(b, R, x, side, wood);
      continue;
    }
    // Its dice are thrown all the same, or everything drawn after it would change.
    const other = x.id === 'creel.dowager' && side === 's';
    if (other) drawers(b, R, x);
    const s = wallOf(x, side),
      n = Math.max(1, Math.round(s.w / 7)),
      bay = s.w / n;
    for (let y = x.lo[1]; y <= x.hi[1]; y += 4) {
      const whole = clear(R, x, side, 0, Math.min(y, x.hi[1] - 0.5), s.w * 0.98, 0.4);
      if (whole && !other) b.at(s.x, y, s.z, s.yaw, () => b.box(-s.w / 2 - 0.7, -0.2, 0, s.w / 2 + 0.7, 0.2, 0.75, wood, 'stb'));
      if (y + 4 > x.hi[1] + 0.1) break;
      for (let i = 0; i < n; i++) {
        const at = (i + 0.5) * bay - s.w / 2;
        if (!clear(R, x, side, at, y, bay, 3.9)) continue;
        const none = b.rand() < 0.13;
        if (other) {
          if (none) b.rand();
          continue;
        }
        b.at(s.x, y, s.z, s.yaw, () => {
          b.pane(at, 0.2, 0.12, 0, bay, 3.6, none ? { tex: 'plank', tint: 0x5a443e, ao: 0.5 } : { tex: 'spools', tint: kept(s.x + Math.cos(s.yaw) * at, y, s.z - Math.sin(s.yaw) * at) }, undefined, 0.02);
          if (i) b.box(at - bay / 2 - 0.16, 0, 0, at - bay / 2 + 0.16, 4, 0.5, wood, 'sew');
          if (none && b.rand() < 0.3) b.light(at + 1, 1.4, 0.8, 2.6, 0xffc070, 0.8);
        });
      }
    }
    // A walk of planks on brackets half way up, with a rail, and the ladder to it.
    const y = x.lo[1] + 4 * Math.max(1, Math.floor(((x.hi[1] - x.lo[1]) / 4) * b.pick(0.3, 0.7)));
    if (R.free(x, side, true) > 4 && clear(R, x, side, 0, y - 0.5, s.w * 0.98, 3))
      b.at(s.x, y, s.z, s.yaw, () => {
        b.box(-s.w / 2 + 1, -0.1, 0.7, s.w / 2 - 1, 0.2, 2.4, { tex: 'plank', tint: 0xc0a076 }, 'nsewtb');
        b.box(-s.w / 2 + 1, 1.1, 2.3, s.w / 2 - 1, 1.25, 2.42, wood, 'nstb');
        for (let k = -s.w / 2 + 1.2; k < s.w / 2 - 1; k += 3.6) {
          b.box(k, 0.2, 2.3, k + 0.14, 1.1, 2.42, wood, 'nsew');
          b.beam([k, -2, 0.4], [k, -0.1, 2.2], 0.22, 0.22, wood);
        }
        const l = b.pick(-0.3, 0.3) * s.w;
        for (const o of [0, 0.7]) b.beam([l + o, -8, 1], [l + o, 1, 2.6], 0.14, 0.14, wood);
        for (let k = -7.5; k < 0.6; k += 0.9) b.box(l, k, 1 + ((k + 8) / 9) * 1.6 - 0.05, l + 0.7, k + 0.1, 1 + ((k + 8) / 9) * 1.6 + 0.05, wood, 'nst');
      });
  }
}
/** A side that has a neighbour part of the way: the Hoist stands against the town, and goes on forty metres over its roofs. What is free of it is a rack like the others, or it is a warehouse with
 * a hundred windows, all alike. Where the neighbour is a yard its shelves stick out no more than a hand, for the air there is the yard's. Everything here goes by its place and not by chance, or what is drawn after it would look different. */
function above(b: Brush, R: Rooms, x: Box, side: 'n' | 's' | 'e' | 'w', wood: Mat) {
  const s = wallOf(x, side),
    n = Math.max(1, Math.round(s.w / 7)),
    bay = s.w / n,
    [ox, oz] = [Math.sin(s.yaw), Math.cos(s.yaw)],
    doors = R.doors(x, side, 0.6),
    spot = (a: number, y: number): P3 => [s.x + ox * 0.9 + oz * a, y, s.z + oz * 0.9 - ox * a],
    open = (a: number, y: number) => [-0.45, 0, 0.45].every((k) => [0.2, 3.8].every((h) => !R.walled(spot(a + k * bay, y + h)))) && !doors.some(([p, q, k, l]) => {
      const c = side === 'e' || side === 'w' ? s.z - ox * a : s.x + oz * a;
      return p < c + bay / 2 && q > c - bay / 2 && k < y + 3.9 && l > y;
    });
  for (let j = 0, y = x.lo[1]; y + 4 < x.hi[1] + 0.1; j++, y += 4)
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * bay - s.w / 2;
      if (!open(a, y)) continue;
      const k = (i * 5 + j * 7 + ((i * j) % 3) * 2) % 11,
        dark = k === 3,
        deep = [0.2, 3.8].some((h) => R.filled(spot(a, y + h))) ? 0.24 : 0.75;
      b.at(s.x, y, s.z, s.yaw, () => {
        b.pane(a, 0.2, 0.12, 0, bay, 3.6, dark ? { tex: 'plank', tint: 0x5a443e, ao: 0.5 } : { tex: 'spools', tint: kept(s.x + Math.cos(s.yaw) * a, y, s.z - Math.sin(s.yaw) * a) }, undefined, 0.02);
        for (const h of [0, 4]) b.box(a - bay / 2 - 0.35, h - 0.2, 0, a + bay / 2 + 0.35, h + 0.2, deep, wood, 'stbew');
        for (const e of [-1, 1]) b.box(a + (e * bay) / 2 - 0.16, 0, 0, a + (e * bay) / 2 + 0.16, 4, deep * 0.7, wood, 'sew');
        if (!dark) return;
        // Somebody is in there, and has a light.
        if (x.id === 'creel.run' && side === 'n' && y + 4 === x.hi[1]) {
          // At the Bridge end of the roof the window shows at arm's length.
          // Set it in front of the boarding and rebate the frame into the sill.
          const frame: Mat = { tex: 'blackoak', tint: 0x80523c };
          b.pane(a, 0.38, 0.17, 0, 2.56, 2.28, { tex: 'window', tint: LIT, glow: 0.8 }, undefined, 0);
          for (const u of [-1.28, 0, 1.28]) b.box(a + u - 0.07, 0.29, 0.12, a + u + 0.07, 2.75, 0.23, frame, 'sew');
          for (const v of [0.3, 1.5, 2.66]) b.box(a - 1.46, v, 0.12, a + 1.46, v + 0.14, 0.27, frame);
          b.light(a, 1.43, 0.45, 2.4, 0xffc070, 0.48);
          return;
        }
        b.box(a - 0.5, 0.2, 0.05, a + 0.7, 2.3, 0.1, { tex: 'window', tint: LIT, glow: 0.8 }, 's');
        b.light(a + 0.1, 1.4, 0.9, 2.6, 0xffc070, 0.7);
      });
    }
}
/** The Creel's side towards the town's goods quay, right behind the great wheel (regions/selvage/quay.live.ts): drawers from top to bottom, tarred against the damp. All of it is dim, so that the wheel stands out from it, and near by there is still something to look at: knobs, a drawer left open, a crack of light where somebody is at work behind. */
function drawers(b: Brush, R: Rooms, x: Box) {
  const z = x.hi[2],
    frame: Mat = { tex: 'plank', tint: 0x4e4048 };
  for (const [p, q, k, l] of R.side(x, 's', 0.05)) {
    const n = Math.max(1, Math.round((q - p) / 2.5)),
      rows = Math.max(1, Math.round((l - k) / 1.9)),
      [w, h] = [(q - p) / n, (l - k) / rows];
    b.pane((p + q) / 2, k, z, 0, q - p, l - k, { tex: 'plank', tint: 0x2a2028 }, undefined, 0.1);
    for (let j = 0; j <= rows; j += 2) b.box(p, k + j * h - 0.14, z, q, k + j * h + 0.14, z + 0.6, frame, 'stb');
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        // By its place and not by chance, or everything drawn after it would have other chances.
        const d = (i * 7 + j * 13 + ((i * j) % 5) * 3) % 31,
          [cx, y] = [p + (i + 0.5) * w, k + j * h + 0.2],
          out = d === 4 || d === 17 ? 0.75 : 0.26 + (d % 3) * 0.05,
          tint = [0x7c6670, 0x6c5a66, 0x8a7068, 0x5e5262, 0x74625a][d % 5];
        b.box(cx - w / 2 + 0.12, y, z, cx + w / 2 - 0.12, y + h - 0.4, z + out, { tex: 'plank', tint, uv: 2 }, 'sewtb');
        b.box(cx - 0.16, y + h * 0.36, z + out, cx + 0.16, y + h * 0.36 + 0.14, z + out + 0.14, { tex: 'verdigris', tint: 0xb09a6c }, 'stew');
        if (d % 11 !== 5) continue;
        b.box(cx - w / 2 + 0.3, y + h - 0.37, z + 0.05, cx + w / 2 - 0.3, y + h - 0.29, z + 0.16, { tex: 'plain', tint: 0xffb45e, glow: 1 }, 's');
        b.light(cx, y + h - 0.3, z + 0.6, 2.4, 0xffb060, 0.3);
      }
  }
}
/** Folded cloth: every fold bulges a little and hangs over the one below. */
function folds(b: Brush, R: Rooms, x: Box) {
  const cloths = [0xd9ceb4, 0xb9c0bd, 0xcdb6a0, 0xc3b98f, 0xa9b0ba, 0xc9a08c, 0xe0d8c4],
    n = Math.max(2, Math.round((x.hi[1] - x.lo[1]) / 5.5)),
    h = (x.hi[1] - x.lo[1]) / n;
  for (const side of SIDES) {
    if (R.free(x, side, true) < 1.6) continue;
    const s = wallOf(x, side);
    for (let i = 0; i < n; i++) {
      const y = x.lo[1] + i * h;
      if (!clear(R, x, side, 0, y, s.w * 0.98, h)) continue;
      const m: Mat = { tex: 'damask', tint: cloths[Math.floor(b.rand() * cloths.length)], uv: 7 },
        o = b.pick(0.7, 1.3),
        k = s.w / 2 + 0.2;
      b.at(s.x, y, s.z, s.yaw, () => {
        b.quad([-k, 0, 0.1], [k, 0, 0.1], [k + 0.5, h * 0.42, o], [-k - 0.5, h * 0.42, o], { ...m, ao: 0.6 });
        b.quad([-k - 0.5, h * 0.42, o], [k + 0.5, h * 0.42, o], [k, h * 0.98, 0.2], [-k, h * 0.98, 0.2], m);
      });
    }
  }
}
/** Rows of windows, wherever a door leaves room for them. */
function windows(b: Brush, R: Rooms, x: Box, o: { w: number; h: number; every: number; storey: number; from?: number; tex?: Mat['tex']; lit: number; tint?: number; dark?: number; cell?: boolean; beside?: boolean; none?: boolean }) {
  for (const side of SIDES) {
    // Where another room stands against a part of it, the rest may still have some. Those are lit by their place: what is drawn after them keeps its chances.
    const part = R.free(x, side) < 1.5;
    if (part && !o.beside) continue;
    const s = wallOf(x, side),
      n = Math.max(1, Math.floor((s.w - 1.5) / o.every));
    for (let y = x.lo[1] + (o.from ?? 2); y + o.h < x.hi[1] - 0.8; y += o.storey)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n - 0.5) * (s.w - 1.5),
          lit = part ? ((i * 7 + Math.round(y) * 3) % 10) / 10 < o.lit : b.rand() < o.lit;
        if (!clear(R, x, side, a, y, o.w, o.h) || (part && [0.2, o.h - 0.2].some((h) => R.filled([s.x + Math.sin(s.yaw) * 1.4 + Math.cos(s.yaw) * a, y + h, s.z + Math.cos(s.yaw) * 1.4 - Math.sin(s.yaw) * a])))) continue;
        // Without any: the chances are taken all the same, or everything after it would look different.
        if (o.none) {
          if (lit && !part) b.rand();
          continue;
        }
        b.at(s.x, 0, s.z, s.yaw, () => b.pane(a, y, 0.08, 0, o.w, o.h, { tex: o.tex ?? 'window', tint: lit ? (o.tint ?? LIT) : (o.dark ?? 0x5c625c), glow: lit ? 0.9 : 0, ao: 0.9 }, undefined, 0.1));
        if (lit && !part && b.rand() < 0.12) b.at(s.x, 0, s.z, s.yaw, () => b.light(a, y + o.h * 0.5, 1, o.h * 0.9, 0xffb868, 0.3));
      }
  }
}
/**
 * The White Den's roof, as the Field sees it: `rise` metres from eaves to ridge, the ridge along z. An eave deep enough to throw a shadow, two louvred
 * ventilators and a cornice along the ridge, and a place where the snow has gone down off the slates. Without them it is one white sheet with a ruled edge.
 */
function snowed(b: Brush, x: Box, rise: number) {
  const { room } = b,
    [w, , n] = x.lo,
    [e, y, s] = x.hi,
    mid = (w + e) / 2,
    pitch = (rise * 2) / (e - w),
    ridge = y + rise + 0.22,
    /** On the west slope, `up` metres over it. */
    on = (d: number, z: number, up = 0): P3 => [mid - d, ridge - pitch * d + up, z],
    snow: Mat = { tex: 'lint', tint: 0xffffff, uv: 9 },
    dark: Mat = { tex: 'plain', tint: 0x4a4058 },
    slate: Mat = { tex: 'shingle', tint: 0x8d859c, uv: 6 };
  b.room = 0;
  // The eave: its underside, its thick white lip, which hangs lower here than there, and what holds it.
  const reach = (e - w) / 2 + 2.6,
    lip = Array.from({ length: 12 }, (_, i) => 0.55 + 0.45 * Math.abs(Math.sin(i * 2.3)));
  for (let i = 0; i < 11; i++) {
    const [z0, z1] = [n + 0.4 + ((s - n - 0.4) * i) / 11, n + 0.4 + ((s - n - 0.4) * (i + 1)) / 11],
      [p, q] = [on(reach, z0, 0.12), on(reach, z1, 0.12)],
      [t, u] = [on((e - w) / 2 - 1.2, z1, 0.12), on((e - w) / 2 - 1.2, z0, 0.12)],
      [f, g]: [P3, P3] = [[p[0], p[1] - lip[i], z0], [q[0], q[1] - lip[i + 1], z1]];
    b.quad(p, q, t, u, snow);
    b.quad(f, g, q, p, { ...snow, tint: 0xdcd8e8 });
    b.quad([w, y - 0.5, z0], [w, y - 0.5, z1], g, f, { ...dark, ao: 0.5 });
    // Its shadow down the wall, darkest at the top.
    b.quad([w - 0.12, y - 4.6, z0], [w - 0.12, y - 4.6, z1], [w - 0.12, y - 0.4, z1], [w - 0.12, y - 0.4, z0], { tex: 'brick', tint: 0x3e3044, uv: 5 }, null, [0.95, 0.95, 0.25, 0.25]);
  }
  for (let i = 0; i <= 10; i++) {
    const z = n + 0.9 + ((s - n - 1.6) * i) / 10;
    b.beam([w - 0.1, y - 2.9, z], [w - 2.3, y - 1.3, z], 0.34, 0.4, dark);
  }
  // Along the ridge, blown over to this side.
  const top = Array.from({ length: 16 }, (_, i) => 0.25 + 1.15 * Math.abs(Math.sin(i * 1.7 + 0.6)) * (0.4 + 0.6 * Math.abs(Math.sin(i * 0.55))));
  b.net(16, 4, (i, j) => {
    const z = n + ((s - n) * i) / 15,
      h = top[i];
    return [on(3.4 + 1.6 * h, z, 0.03), on(1.2 + 0.5 * h, z, 0.3 + h), [mid + 0.3, ridge + h, z] as P3, [mid + 2.6, ridge - pitch * 2.6 - 0.1, z] as P3][j];
  }, () => snow);
  // It had to get rid of its wet somewhere. One has lost its boards, and one leans.
  for (const [z, long, high, lean] of [[n + 11, 7, 3.4, 0], [n + 29, 5, 2.7, 0.5]]) {
    b.box(mid - 1.9, ridge - 1.6, z - long / 2, mid + 1.9, ridge + high, z + long / 2, { tex: 'plank', tint: 0x8d7480 }, 'nsew');
    for (let k = 0; k < 3; k++) b.box(mid - 2.05, ridge + 0.9 + k * 0.62, z - long / 2 + 0.5, mid - 1.88, ridge + 1.2 + k * 0.62, z + long / 2 - 0.4, dark, 'wtb');
    b.roof(mid - 1.9, z - long / 2, mid + 1.9, z + long / 2, ridge + high - 0.1, 2.1 + lean, snow, { ...dark, tint: 0x6a5c6c }, 'z', 0.3);
  }
  // Where it came down: slates, with the edge it broke off at above them.
  const gone = [[17.6, 31.4], [13.2, 32.8], [11.6, 34.6], [13.8, 36.4], [13, 38], [17.8, 39.6]],
    foot = [[21.7, 30.2], [21.8, 32.4], [21.7, 34.4], [21.8, 36.6], [21.7, 38.6], [21.8, 40.8]];
  for (let i = 0; i < 5; i++) {
    const at = ([d, z]: number[], up: number) => on(d, n + z, up);
    b.quad(at(foot[i], 0.16), at(foot[i + 1], 0.16), at(gone[i + 1], 0.16), at(gone[i], 0.16), slate);
    b.beam(at(gone[i], 0.3), at(gone[i + 1], 0.3), 0.9, 0.6, snow, true);
  }
  b.room = room;
}
/** What the White Den stands on: a low storey on the mill's roof, four metres of it, and buttresses up its front. From the Field one looks right at that line. */
function footed(b: Brush, x: Box, m: Mat) {
  const [w, y, n] = x.lo,
    [e, , s] = x.hi,
    down = y - 4,
    dark: Mat = { tex: 'brick', tint: 0x6e5a5c, uv: 5 },
    snow: Mat = { tex: 'lint', tint: 0xffffff, uv: 9 };
  b.box(w, down, n, e, y, s, m, 'nsew');
  // Up to its eaves, between the windows.
  for (const i of [-1.5, -0.5, 0.5, 1.5]) b.box(w - 0.9, down, (n + s) / 2 + i * 8.5 - 0.7, w, x.hi[1] - 0.5, (n + s) / 2 + i * 8.5 + 0.7, dark, 'nsw');
  // And what has slid off the roof lies along it.
  b.beam([w - 0.5, down + 0.35, n], [w - 0.5, down + 0.35, s], 2.2, 0.9, snow, true);
  // The mill's own wall goes on past its roof as a parapet, broken down here and there, or that roof is a white strip under the house and might be sky.
  const f = w - 20;
  // The mill and the Den share the load. Raking buttresses come down from
  // the Den's piers to the parapet and continue down the mill face.
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    const z = (n + s) / 2 + i * 8.5;
    b.box(f - 0.64, down - 32, z - 0.84, f + 0.62, down + 5.8, z + 0.84, dark, 'nswt');
    const toe = down + 5.7, head = y + 5.4;
    for (const s of [-1, 1]) {
      const a = s < 0 ? w - 0.5 : f, h = s < 0 ? head : toe,
        d = s < 0 ? f : w - 0.5, k = s < 0 ? toe : head, at = z + s * 0.68;
      b.quad([a, down, at], [d, down, at], [d, k, at], [a, h, at], dark);
    }
    b.beam([f - 0.48, toe + 0.08, z], [w - 0.36, head + 0.22, z], 1.58, 0.42, snow, true);
  }
  for (let i = 0; i < 11; i++) {
    const [p, q] = [n + ((s - n) * i) / 11, n + ((s - n) * (i + 1)) / 11],
      h = down + 5.4 - 0.7 * ((i * 5) % 3 === 1 ? 1 : 0) - 0.5 * ((i * 7) % 4 === 2 ? 1 : 0);
    b.box(f, down - 0.3, p, f + 0.8, h, q, m, 'nsew');
    b.box(f - 0.15, h, p, f + 0.95, h + 0.3, q, snow, 'nsewt');
  }
}
/** Along the Ropewalk's west side, which is what the Toll Road looks down at: a gangway on brackets, a door to it, and a ladder up between the joists. No lower than this: there the West Fray begins. */
function gangway(b: Brush, box: Box) {
  const [X, y, z0, z1, door] = [box.lo[0], -24.7, 13, 45, 31],
    wood: Mat = { tex: 'plank', tint: 0x6a5644 },
    pale: Mat = { tex: 'plank', tint: 0xb0946c };
  b.box(X - 1.7, y - 0.22, z0, X, y, z1, pale, 'wnstb');
  for (let z = z0 + 0.4; z < z1; z += 3.47) {
    b.beam([X - 1.5, y - 0.2, z], [X - 0.05, y - 1.2, z], 0.24, 0.26, wood);
    b.box(X - 1.66, y, z - 0.07, X - 1.52, y + 1.15, z + 0.07, wood, 'nsewt');
  }
  b.box(X - 1.68, y + 1.1, z0, X - 1.5, y + 1.2, z1, pale, 'nsewtb');
  b.box(X - 1.63, y + 0.55, z0, X - 1.55, y + 0.62, z1, wood, 'nsewtb');
  b.pane(X, y, door, -Math.PI / 2, 1.3, 2.3, { tex: 'plank', tint: 0x4f7470 }, undefined, 0.1);
  b.box(X - 0.55, y + 2.5, door - 0.95, X, y + 2.62, door + 0.95, wood, 'nswtb');
  b.box(X - 0.42, y + 2.02, door + 0.98, X - 0.16, y + 2.4, door + 1.24, { tex: 'plain', tint: LIT, glow: 1 }, 'nswtb');
  b.light(X - 0.4, y + 2.2, door + 1.1, 2.6, 0xffb060, 0.7);
  for (const z of [36.3, 37]) b.tube([X - 0.5, y, z], [X - 0.5, -19.8, z], 0.07, 0.07, 4, pale);
  for (let h = y + 0.4; h < -20; h += 0.62) b.tube([X - 0.5, h, 36.3], [X - 0.5, h, 37], 0.045, 0.045, 3, pale);
}
/** A pitched roof over the whole box, if nothing stands on it. `over`: its eaves. `as`: with whom it is put away. */
function lid(b: Brush, R: Rooms, x: Box, m: Mat, gable: Mat, steep = 0.3, over = 0.8, as = 0) {
  // North of the works the mill's own roof is over it already: under its ties, or none.
  const w = Math.min(x.hi[0] - x.lo[0], x.hi[2] - x.lo[2]),
    mill = x.lo[0] > -88 && x.hi[0] < 58 && x.lo[2] > -200 && x.lo[2] < -108 ? 209.8 - x.hi[1] : Infinity,
    rise = Math.min(R.free(x, 't') - 0.5, w * steep, mill);
  if (rise < 1.5) return 0;
  // Clip the slopes before triangulating. In plan a room takes a rectangle out of
  // each slope, even if only its top corner reaches the roof. Leave a board on the cut.
  const { room } = b,
    a = x.hi[0] - x.lo[0] > x.hi[2] - x.lo[2] ? 0 : 2,
    u = 2 - a,
    y = x.hi[1],
    thick = 0.22,
    ridge = y + rise + thick,
    pitch = rise * 2 / w,
    mid = x.lo[u] + w / 2,
    end = w / 2 + over,
    edge = { ...m, tint: shade(m.tint, 0.7) },
    lip = (i: P3, j: P3) => b.quad(i, [i[0], i[1] - thick, i[2]], [j[0], j[1] - thick, j[2]], j, edge);
  // From the top of the Canyon the west gable would stand between the camera
  // and the player. Its roof belongs only to the distant view of the stacks.
  b.room = as || (x.id === 'cards.canyon' ? room : 0);
  for (const s of [-1, 1]) {
    // v along the ridge, d out from it towards this eave.
    const point = (v: number, d: number, h = ridge - pitch * d): P3 => a === 0 ? [v, h, mid + s * d] : [mid + s * d, h, v];
    let parts: Rect[] = [[x.lo[a] - over, x.hi[a] + over, 0, end]];
    for (const c of R.all) {
      if (!c.sees || c.id === x.id || c.lo[1] >= ridge || c.hi[1] <= y - pitch * over || c.hi[a] <= x.lo[a] - over || c.lo[a] >= x.hi[a] + over) continue;
      const d0 = Math.max(s * ((s > 0 ? c.lo : c.hi)[u] - mid), (ridge - thick - c.hi[1]) / pitch),
        d1 = Math.min(s * ((s > 0 ? c.hi : c.lo)[u] - mid), (ridge - c.lo[1]) / pitch);
      if (d1 > 0 && d0 < end && d0 < d1) parts = parts.flatMap((p) => less(p, [c.lo[a], c.hi[a], d0, d1]));
    }
    for (const [v0, v1, d0, d1] of parts) {
      const [l, r] = (a === 0 ? s : -s) > 0 ? [v0, v1] : [v1, v0],
        p = point(l, d1), q = point(r, d1), t = point(r, d0), z = point(l, d0);
      b.quad(p, q, t, z, m);
      lip(p, q);
      lip(q, t);
      if (d0 > 0) lip(t, z);
      lip(z, p);
    }
    const v = s > 0 ? x.hi[a] : x.lo[a], d = (a === 0 ? 1 : -1) * w / 2;
    b.tri(point(v, d, y), point(v, -d, y), point(v, 0, y + rise), gable);
  }
  b.room = room;
  return rise;
}
/** What makes a gable of planks a house and not a board cut to a point: a tie across its foot, which also covers the joint, verge boards up to the ridge, corner posts, and somebody's light up there. */
function verges(b: Brush, x: Box, rise: number, m: Mat, not?: Side) {
  const wide = x.hi[0] - x.lo[0] > x.hi[2] - x.lo[2];
  for (const side of wide ? (['e', 'w'] as const) : (['n', 's'] as const)) {
    if (side === not) continue;
    const s = wallOf(x, side),
      [w, y] = [s.w / 2, x.hi[1]],
      e = 0.8,
      dip = (rise / w) * e;
    b.at(s.x, 0, s.z, s.yaw, () => {
      b.box(-w - 0.1, y - 0.35, 0, w + 0.1, y + 0.2, 0.3, m, 'sewtb');
      for (const k of [-1, 1]) {
        b.beam([k * (w + e), y - dip - 0.1, 0.55], [0, y + rise - 0.1, 0.55], 0.14, 0.6, m, true);
        b.box(k * (w - 0.2) - 0.25, y - 7, 0, k * (w - 0.2) + 0.25, y - 0.35, 0.16, m, 'sew');
      }
      b.pane(0, y + rise * 0.22, 0, 0, 1.3, 1.7, { tex: 'window', tint: LIT, glow: 0.9, ao: 0.9 });
    });
  }
}

/** The roof of the Dowager's Perch. Part of it carries the High Racks, over the largest piece left there is a roof like the others, and what remains is a yard with a kerb, right before the Thread Bridge: one looks
 * down on it from there, and it was a bare floor that stopped. */
function leads(b: Brush, R: Rooms, x: Box, slates: Mat, gable: Mat) {
  const part = R.lid(x);
  if (!part) return;
  lid(b, R, part, slates, gable, 0.24);
  const y = x.hi[1],
    wood: Mat = { tex: 'plank', tint: 0x7c5e4c },
    pale: Mat = { tex: 'plank', tint: 0xb8906c },
    [x0, x1, z0, z1] = [x.lo[0], -12, x.lo[2], part.lo[2] - 0.8];
  // Kerbs, and a rail on the two sides that are open.
  b.box(x0, y, z0, x0 + 0.5, y + 0.7, z1, wood, 'nsewt');
  b.box(x0 + 0.5, y, z0, x1, y + 0.7, z0 + 0.5, wood, 'nsewt');
  for (let q = x0 + 0.25; q <= x1; q += 3.95) b.box(q - 0.14, y + 0.7, z0 + 0.1, q + 0.14, y + 2, z0 + 0.4, wood, 'nsewt');
  b.box(x0, y + 1.9, z0 + 0.12, x1, y + 2.15, z0 + 0.38, pale, 'nsewtb');
  // Lead rolls over the joints, a hatch with a light under it, and reels somebody has rolled up here out of the way.
  for (let q = x0 + 3.2; q < x1 - 1; q += 3.2) b.box(q - 0.16, y, z0 + 0.5, q + 0.16, y + 0.14, z1, wood, 'nsewt');
  b.box(x0 + 13, y, z0 + 5, x0 + 16, y + 0.8, z0 + 8, wood, 'nsewt');
  b.box(x0 + 13.4, y + 0.8, z0 + 5.4, x0 + 15.6, y + 0.86, z0 + 7.6, { tex: 'window', tint: LIT, glow: 0.8 }, 't');
  b.light(x0 + 14.5, y + 1.4, z0 + 6.5, 3, 0xffb860, 0.6);
  for (const [u, v, r, h, tint] of [[4, 4, 1.5, 2.4, 0x9a4c38], [7.8, 3, 1.1, 1.9, 0x4f8c86], [5.2, 7.6, 1.1, 2, 0xc79a48]] as const) {
    const [cx, cz] = [x0 + u, z0 + v];
    b.lathe(cx, cz, [[y, r], [y + 0.24, r], [y + 0.24, r * 0.72], [y + h, r * 0.72], [y + h, r], [y + h + 0.24, r], [y + h + 0.25, 0.05]], 10, pale);
    b.lathe(cx, cz, [[y + 0.24, r * 0.78], [y + h * 0.5, r * 0.92], [y + h, r * 0.78]], 10, { tex: 'twist', tint, uv: 1.2 });
  }
  // A crate against the roof, with a cloth over it.
  b.box(x0 + 7, y, z1 - 2.6, x0 + 10, y + 1.7, z1 - 0.4, pale, 'nsewt');
  b.box(x0 + 6.8, y + 1.7, z1 - 2.8, x0 + 8.8, y + 1.82, z1 - 0.2, { tex: 'weave', tint: 0x6b7f86, uv: 2 }, 'nsewt');
}

/** The Harness's house right behind the Lightning Walk: in the shade of the roof, or it is the palest thing in the picture. */
const HAZED = 0xa09a90;

export function* regions(b: Brush, atlas: Atlas, of: (id: string) => number): Generator<void> {
  const R = new Rooms(atlas);
  b.reseed(23);
  let n = 0;
  for (const whole of R.all) {
    // The Low Racks have rafters, and from inside one sees the afternoon through them. From above they have the roof those carry.
    if (whole.id === 'creel.lowracks') lid(b, R, whole, { tex: 'shingle', tint: 0x9a7a5c }, { tex: 'plank', tint: 0x8f7656 }, 0.24);
    // Washing Day and the High Racks have the sky, and from in there they keep it. From the Mooring one looks down on it, and saw a frame with nothing on.
    if (whole.id === 'creel.washing' || whole.id === 'creel.highracks') lid(b, R, whole, { tex: 'shingle', tint: 0x9a7a5c }, { tex: 'plank', tint: 0x8f7656 }, 0.24, 0.8, of(whole.id + '+'));
    if (whole.open || own.has(whole.id) || !stuff[whole.r.region.id]) continue;
    // Oakum's cellar is the after cabin of a boat: no broader than she is there, and no higher than the house before it. As a whole box it stood behind the town like a barn in the sky.
    const aft = whole.id === 'selvage.cellar',
      x: Box = aft ? { ...whole, lo: [-4.6, whole.lo[1], whole.lo[2]], hi: [8.6, whole.lo[1] + 6.8, whole.hi[2]] } : whole;
    const region = x.r.region.id,
      [wall, top, bottom] = stuff[region];
    // At the bottom of the lake nobody sees it.
    if (x.hi[1] < LAKE + 1) continue;
    b.room = of(x.id);
    const brickShaft = ['treadles.windlass', 'thrums.pipe'].includes(x.id),
      tint = shade(wall.tint, b.pick(0.88, 1.06)),
      mine: Mat = brickShaft ? { tex: 'brick', tint: 0xa58a72, uv: 5 } : ['thrums.stair', 'thrums.longdrop', 'thrums.landing', 'thrums.ropewalk'].includes(x.id) ? { tex: 'plank', tint: 0x87795e } : { ...wall, tint: x.id === 'harness.cardlock' ? HAZED : tint };
    for (const s of SIDES) plain(b, R, x, s, mine);
    if (x.id === 'creel.run') runRoof(b, R, x, top);
    else plain(b, R, x, 't', top);
    plain(b, R, x, 'b', bottom);
    if (region === 'thrums') {
      if (mine.tex === 'plank' || brickShaft) staves(b, R, x, x.id === 'thrums.ropewalk' ? { tex: 'twist', tint: 0xb09a72, uv: 1.4 } : strap, x.id === 'thrums.ropewalk' ? 6 : 9);
      // It hangs under the town like a second one, twenty storeys of people who go down to work.
      if (x.id === 'thrums.ropewalk') windows(b, R, x, { w: 1.1, h: 1.8, every: 5.6, storey: 6, from: 3, lit: 0.42, dark: 0x4c5450, beside: true });
      if (x.id === 'thrums.ropewalk') gangway(b, x);
      if (mine.tex === 'thrum') shored(b, R, x);
      if (brickShaft) windows(b, R, x, { w: 1.4, h: 2.2, every: 14, storey: 14, lit: 0.6 });
    } else if (region === 'creel') {
      rack(b, R, x);
      under(b, R, x);
      framed(b, R, x, { tex: 'blackoak', tint: 0xa08668 });
      const slates: Mat = { tex: 'shingle', tint: 0x9a7a5c }, gable: Mat = { tex: 'plank', tint: 0x8f7656 };
      // Those that are put away have no eaves: they would reach into the next room, and it would be cut.
      if (AWAY.includes(x.id)) b.roof(x.lo[0] + 0.1, x.lo[2] + 0.1, x.hi[0] - 0.1, x.hi[2] - 0.1, x.hi[1] + 0.05, 6.7, slates, gable, undefined, 0);
      else lid(b, R, x, slates, gable, 0.24);
      if (x.id === 'creel.dowager') leads(b, R, x, slates, gable);
    }
    else if (region === 'moth') {
      folds(b, R, x);
      crest(b, R, x, top, true);
    }
    else if (region === 'harness') {
      windows(b, R, x, { w: 1.9, h: 6.4, every: 5.4, storey: 10.5, from: 2.4, tex: 'lancet', lit: 0.6, tint: 0xffd48c, dark: 0x6d7276, beside: true });
      const rise = lid(b, R, x, { tex: 'verdigris', tint: 0xaebdac }, wall, 0.34);
      // Looking down through the Sword-Arm one sees the whole west pitch. Each
      // pair of lancets shares a rib. The clerestory breaks the ridge against the lint.
      if (x.id === 'harness.nave' && rise) {
        const [west, y, north] = [x.lo[0], x.hi[1], x.lo[2]],
          mid = (west + x.hi[0]) / 2, high = y + rise + 0.22,
          dark: Mat = { tex: 'verdigris', tint: 0x466064 },
          brass: Mat = { tex: 'iron', tint: 0xc8a873 };
        b.beam([mid, high, north - 0.8], [mid, high, x.hi[2] + 0.8], 0.86, 0.74, brass, true);
        for (const s of [-1, 1]) {
          const e = mid + s * (mid - west + 0.8);
          b.beam([e, y - 0.36, north - 0.8], [e, y - 0.36, x.hi[2] + 0.8], 0.72, 0.9, dark, true);
          for (let z = north + 0.35; z < x.hi[2]; z += 6) b.beam([e, y - 0.2, z], [mid, high, z], 0.48, 0.52, dark, true);
          for (let z = north + 9; z < x.hi[2]; z += 18) {
            const cx = mid + s * 14, front = cx + s * 4, h = y + rise * 0.46;
            b.box(cx - 4, y + 0.22, z - 3, cx + 4, h, z + 3, dark, 'nsewt');
            b.roof(cx - 4, z - 3, cx + 4, z + 3, h, 2.8, brass, dark, 'x', 0.42);
            for (const dz of [-1.22, 1.22]) b.pane(front, h - 3.35, z + dz, s * Math.PI / 2, 1.3, 3, { tex: 'lancet', tint: LIT, glow: 0.55 }, undefined, 0.12);
          }
        }
        for (const z of [north + 23, north + 68]) {
          b.box(mid - 3, high - 2.4, z - 8, mid + 3, high + 3, z + 8, dark, 'nsewt');
          b.roof(mid - 3, z - 8, mid + 3, z + 8, high + 3, 3, dark, brass, 'z', 0.6);
          for (const side of [-1, 1]) for (let t=-6; t<=6; t+=3)
            b.pane(mid + side * 3, high + 0.28, z + t, side * Math.PI / 2, 1.65, 2.2, { tex: 'lancet', tint: LIT, glow: 0.65 }, undefined, 0.1);
        }
      }
      // The windows stand on it: a rail right through the panes was the first thing one saw of these houses.
      staves(b, R, x, { tex: 'limewood', tint: x.id === 'harness.cardlock' ? 0x86796a : 0xb39c78 }, 10.5, 1.6);
      cornered(b, R, x, { tex: 'limewood', tint: x.id === 'harness.cardlock' ? 0x86796a : 0xb39c78 });
      keel(b, R, x, bottom);
    } else if (region === 'cards') {
      windows(b, R, x, { w: 0.7, h: 0.7, every: 1.9, storey: 1.9, from: 3, tex: 'plain', lit: 0.34, tint: 0xfff0cc, dark: 0x6b5a40 });
      lid(b, R, x, top, wall, 0.3);
      staves(b, R, x, { tex: 'tally', tint: 0xe2d2aa }, 7);
    } else if (region === 'drifts') {
      // A mill up to its sills in lint: tall windows, dark ones and a few that aren't, piers between them, and its roof the whitest thing for miles.
      windows(b, R, x, { w: 3.6, h: 7.4, every: 8, storey: 12, from: 2.6, lit: 0.22, tint: 0xffb45c, dark: 0x3c3a52 });
      staves(b, R, x, { tex: 'brick', tint: 0xa07a68, uv: 5 }, 8);
      // The White Den stands right against the Thicket. Eaves that reached in there would be taken away, and metres of roof with them.
      const den = x.id === 'drifts.ermineden';
      const risen = lid(b, R, x, { tex: 'lint', tint: 0xffffff, uv: 9 }, wall, 0.42, den ? 0.2 : 0.8);
      if (den) footed(b, x, mine);
      if (den && risen) snowed(b, x, risen);
      // Snow along the slope of each gable, and the attic's three windows in it, or it is one great dark triangle.
      const [X, Z] = [x.hi[0] - x.lo[0], x.hi[2] - x.lo[2]],
        rise = Math.min(R.free(x, 't') - 0.5, Math.min(X, Z) * 0.42);
      if (rise >= 1.5) {
        const a = X > Z ? 0 : 2,
          u = 2 - a,
          c = (x.lo[u] + x.hi[u]) / 2,
          half = (x.hi[u] - x.lo[u]) / 2,
          y = x.hi[1];
        b.room = 0;
        for (const s of [-1, 1]) {
          const at = s < 0 ? x.lo[a] : x.hi[a],
            rim = den ? -0.25 : 0.55,
            p = (q: number, h: number, off: number): P3 => (a === 2 ? [q, h, at + s * off] : [at + s * off, h, q]);
          for (const e of [-1, 1]) b.beam(p(c + e * (half + (den ? 0.2 : 0.6)), y - 0.1, rim), p(c, y + rise + 0.25, rim), 1.1, 1, { tex: 'lint', tint: 0xffffff, uv: 9 });
          for (const i of [-1, 0, 1]) {
            const [w, h, off] = [half * 0.13, rise * (i ? 0.3 : 0.44), p(c + i * half * 0.3, y + rise * 0.14, 0)];
            b.pane(...off, a === 2 ? (s < 0 ? Math.PI : 0) : (s * Math.PI) / 2, w, h, i ? { tex: 'plain', tint: 0x3c3a52 } : { tex: 'plain', tint: 0xffb45c, glow: 0.8 } as Mat);
          }
        }
        b.room = of(x.id);
      }
    } else if (region === 'dye') {
      windows(b, R, x, { w: 2.8, h: 5, every: 7, storey: 10, from: 3, lit: 0.45, tint: 0xff8a4a, dark: 0xb8b9a8 });
      lid(b, R, x, top, wall, 0.32);
    } else if (region === 'selvage' || region === 'roll' || region === 'treadles') {
      staves(b, R, x, strap, 11);
      windows(b, R, whole, { w: 1.1, h: 1.6, every: 5, storey: 7, lit: 0.4, none: aft });
      if (region !== 'treadles') {
        const rise = lid(b, R, x, { tex: 'shingle', tint: 0x9a6a50 }, wall, aft ? 0.2 : 0.36);
        if (rise) verges(b, x, rise, strap, aft ? 'n' : undefined); // the cabin's north end stands in the house before it
      }
    }
    if (++n % 3 === 0) yield;
  }
  b.room = 0;
  b.room = of(WIDE + '?');
  yield* mound(b, R.all);
  b.room = 0;
  yield* standing(b, R);
  yield* hanging(b, R, of);
  yield* open(b, R, of);
}

/** What stands: the Creel's and the Cards' uprights from the ground up, and more racks between them. */
function* standing(b: Brush, R: Rooms) {
  const wood: Mat = { tex: 'plank', tint: 0xb08e7a },
    cards = R.all.filter((x) => x.r.region.id === 'creel' || x.r.region.id === 'cards');
  // Bays of rack that nobody goes into, round the rooms and against the north wall. Each stands on legs at its four corners, down to the ground.
  const taken = (lo: P3, hi: P3) => R.all.some((c) => [0, 1, 2].every((i) => lo[i] < c.hi[i] - 0.1 && hi[i] > c.lo[i] + 0.1)),
    bays: [P3, P3, number][] = [],
    tops = new Map<string, number>(),
    raise = (x: number, z: number, y: number) => tops.set(`${x},${z}`, Math.max(y, tops.get(`${x},${z}`) ?? y));
  for (let x = -72; x < 132; x += 12)
    for (let z = -192; z < -72; z += 12)
      for (let y = -120; y < 84; y += 12) {
        const back = z < -170;
        if (b.rand() > (back ? 0.34 : 0.1) * (y < -60 ? 0.5 : 1)) continue;
        const lo: P3 = [x + 0.4, y, z + 0.4],
          hi: P3 = [x + 11.6, y + 11.4, z + 11.6];
        if (taken(lo, hi)) continue;
        // Its legs are cut where one can look out, and a rack without legs is a box in the sky.
        if (R.all.some((c) => c.sees && c.lo[1] < y && x + 13 > c.lo[0] && x - 1 < c.hi[0] && z + 13 > c.lo[2] && z - 1 < c.hi[2])) continue;
        bays.push([lo, hi, b.pick(0.8, 1.05)]);
        for (const u of [x, x + 12]) for (const v of [z, z + 12]) raise(u, v, hi[1]);
      }
  // Nothing up there hangs over an empty bay: under each stand others, down to the roof of a room or into the ground. By their place, not by chance.
  const full = new Set(bays.map(([lo]) => lo.join())),
    below: [P3, P3, number][] = [];
  for (const [top, , light] of bays)
    for (let k = 1, y = top[1] - 12; y > ground(top[0] + 5.6, top[2] + 5.6) - 12 && y > LAKE - 12; k++, y -= 12) {
      const lo: P3 = [top[0], y, top[2]],
        hi: P3 = [lo[0] + 11.2, y + 12, lo[2] + 11.2];
      if (full.has(lo.join()) || taken(lo, [hi[0], y + 11.4, hi[2]])) break;
      full.add(lo.join());
      below.push([lo, hi, light * (0.96 - 0.05 * ((k * 3 + Math.round(lo[0] + lo[2]) / 12) % 4))]);
    }
  yield;
  for (let x = -72; x <= 120; x += 12)
    for (let z = -192; z <= -60; z += 12)
      for (const c of cards) if (x >= c.lo[0] - 1 && x <= c.hi[0] + 1 && z >= c.lo[2] - 1 && z <= c.hi[2] + 1) raise(x, z, c.hi[1]);
  const uprights: [number, number][] = [],
    high = new Map<string, [number, number]>();
  let n = 0;
  for (const [k, y1] of tops) {
    const [x, z] = k.split(',').map(Number);
    let y0 = Math.max(LAKE - 6, ground(x, z) - 2);
    // It is cut where one can look out: the room there has its own.
    const cut = R.all.filter((c) => c.sees && x > c.lo[0] - 1 && x < c.hi[0] + 1 && z > c.lo[2] - 1 && z < c.hi[2] + 1).sort((p, q) => p.lo[1] - q.lo[1]);
    for (const c of [...cut, null]) {
      // Its head stays a hand below that room: at the very edge tidy would cut it off aslant. Under the Thread Bridge there is no floor to carry, only air to fall through, so none stands there.
      const y = c ? Math.min(y1, c.lo[1] - 0.12) : y1;
      if (y > y0 && !(c?.id === 'creel.threadbridge' && x > c.lo[0] + 1 && x < c.hi[0] - 1 && z > c.lo[2] + 1 && z < c.hi[2] - 1)) b.box(x - 0.55, y0, z - 0.55, x + 0.55, y, z + 0.55, wood, 'nsew');
      if (y0 > 40 && y - y0 > 24) high.set(k, [y0, y]);
      if (c) y0 = c.hi[1];
    }
    uprights.push([x, z]);
    if (++n % 40 === 0) yield;
  }
  // Where they go on over a roof, up to the Cards, they are sixty metres of bare pole. So they are tied like any trestle: a girt every storey, and between two girts a brace, leaning the other way each time.
  for (const [k, [a0, a1]] of high) {
    const [x, z] = k.split(',').map(Number);
    for (const [u, v] of [[x + 12, z], [x, z + 12]]) {
      const to = high.get(`${u},${v}`);
      if (!to) continue;
      const [lo, hi] = [Math.max(a0, to[0]), Math.min(a1, to[1])],
        many = Math.round((hi - lo) / 15);
      for (let i = 0; i < many; i++) {
        const [y0, y1] = [i, i + 1].map((j) => lo + 1 + ((hi - lo - 1.6) * j) / many);
        if (taken([x - 0.4, y0, z - 0.4], [u + 0.4, y1, v + 0.4])) continue;
        b.beam([x, y1, z], [u, y1, v], 0.6, 0.8, wood);
        b.beam(i % 2 ? [x, y0, z] : [u, y0, v], i % 2 ? [u, y1, v] : [x, y1, z], 0.4, 0.5, wood);
      }
    }
  }
  yield;
  for (const [lo, hi, light] of bays) {
    // Three shelves of its own to each, in the colours kept there, and the boards stick out: it has to read as a rack from any side.
    for (let j = 0; j < 3; j++) {
      const y = lo[1] + j * 3.8;
      b.box(lo[0], y, lo[2], hi[0], y + 3.8, hi[2], { tex: 'spools', tint: shade(kept((lo[0] + hi[0]) / 2, y, (lo[2] + hi[2]) / 2), light) }, 'sew');
      if (j) b.box(lo[0] - 0.4, y - 0.2, lo[2], hi[0] + 0.4, y + 0.2, hi[2] + 0.4, wood, 'sewb');
    }
    b.box(lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], wood, 'tb');
    if (++n % 40 === 0) yield;
  }
  // Those further down nobody comes near, and there are many: a wall of thread on each side that shows, and one board round it where the next begins. The shelves are in the picture.
  for (const [lo, hi, light] of below) {
    const [x, y, z] = lo,
      m: Mat = { tex: 'spools', tint: shade(kept(x + 5.6, y + 6, z + 5.6), light) },
      sides = ([['s', x, z + 12], ['e', x + 12, z], ['w', x - 12, z]] as const).filter(([, u, v]) => !full.has([u, y, v].join()) && !taken([u, y, v], [u + 11.2, y + 11.4, v + 11.2])).map(([f]) => f).join('');
    if (!sides) continue;
    b.box(...lo, ...hi, m, sides);
    b.box(x - 0.4, hi[1] - 0.6, z, hi[0] + 0.4, hi[1] - 0.2, hi[2] + 0.4, wood, sides + 't');
    if (++n % 60 === 0) yield;
  }
  // Braces and long shelves tie them to each other and to the wall.
  for (const [x, z] of uprights) {
    if (x % 24 || z !== -180) continue;
    for (const y of [-90, -42, 6, 54]) b.beam([x, y, -201], [x, y, z + 12], 0.7, 0.9, wood);
  }
  yield;
}

/** What hangs: strings from the loom's top to the Harness, and loose ends from every joist and beam to the dark. */
function* hanging(b: Brush, R: Rooms, of: (id: string) => number) {
  // West Fray's four cables end at the room's edge. Carry them the rest of the way to the two girts.
  const cord: Mat = { tex: 'twist', tint: 0x7d8468 };
  for (const x of [-55, -44, -33, -22]) {
    b.rope([x, -28.65, 7.1], [x, -27.5, 6], 0.3, cord);
    b.rope([x, -34.6, 43.8], [x, -27.5, 86], 0.3, cord, 1.6);
  }
  const top = members.filter((m) => m.id.startsWith('top-') || m.id === 'ridge');
  for (const x of R.all.filter((c) => c.r.region.id === 'harness' && !c.open)) {
    // From its lid to the beam over it, or on up to the Crown's rafters. 
    const m = top.find((t) => t.min[1] > x.hi[1] - 6 && t.min[0] < x.hi[0] && t.max[0] > x.lo[0] && t.min[2] < x.hi[2] && t.max[2] > x.lo[2]),
      y = m ? m.min[1] : 214;
    for (const z of [x.lo[2] + 1, x.hi[2] - 1]) {
      if (z < x.lo[2] + 2) {
        b.room = of(x.id);
        slung(b, R, x, y);
        b.room = 0;
      }
      if (y > x.hi[1] + 1) b.threads([x.lo[0], x.hi[1], z], [x.hi[0], x.hi[1], z], [x.hi[0], y, z], [x.lo[0], y, z], 2.4, 0.2, 0xd9cfb8, 0.95);
    }
  }
  yield;
  // Tassels.
  const tail = (x: number, y: number, z: number, l: number) => {
    // None in front of the Stair's window: from in there one sees where they end.
    if (x > -2 && x < 64 && z > -64 && z < 44 && y - l < -40) return;
    let low = l;
    for (const c of R.all) if (x > c.lo[0] - 1 && x < c.hi[0] + 1 && z > c.lo[2] - 1 && z < c.hi[2] + 1 && c.hi[1] < y + 0.5) low = Math.min(low, y - c.hi[1]);
    if (low < 3 || R.within([x, y - 1, z], 0.5)) return;
    const r = b.pick(0.18, 0.55),
      tint = green[Math.floor(b.rand() * green.length)],
      m: Mat = { tex: 'twist', tint, uv: 1.5 },
      sway = b.pick(-1.4, 1.4),
      knot = low * b.pick(0.55, 0.8);
    b.tube([x + sway * 0.5, y - knot, z], [x, y, z], r, r, 3, m);
    b.tube([x + sway * 0.6, y - low, z + sway * 0.3], [x + sway * 0.5, y - knot, z], r * 1.9, r, 6, { tex: 'thrum', tint });
  };
  for (const m of members) {
    if (!['joist', 'beam'].includes(m.sort) || m.min[1] > 0 || m.id === 'breast') continue;
    const long = m.along === 'x' ? m.max[0] - m.min[0] : m.max[2] - m.min[2],
      count = Math.round(long / (m.sort === 'joist' ? 9 : 11));
    for (let i = 0; i < count; i++) {
      const t = (i + b.rand()) / count,
        x = m.along === 'x' ? m.min[0] + long * t : b.pick(m.min[0], m.max[0]),
        z = m.along === 'z' ? m.min[2] + long * t : b.pick(m.min[2], m.max[2]);
      if (z < -100 || z > 100) continue;
      tail(x, m.min[1], z, b.pick(14, 74));
    }
    yield;
  }
}

/** Rooms without walls, as they look from elsewhere: made from the rooms themselves by tools/underloom/anatomy/far.mjs. Each is put away when it is drawn for real. */
function* open(b: Brush, R: Rooms, of: (id: string) => number) {
  for (const box of R.all) {
    const { id, r } = box;
    if (!stand[id]) continue;
    b.room = of(id);
    const raw = atob(stand[id]),
      w = new Uint16Array(raw.length / 2),
      o = r.plan.at!;
    for (let i = 0; i < w.length; i++) w[i] = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8);
    const [corners, faces, sticks, panels, lamps] = w,
      spot = (i: number) => [0, 1, 2].map((k) => ((w[i + k] << 16) >> 16) / 100 + o[k]) as P3,
      // The top bit says that it's cloth and lets the sun through, the next that it's lit from inside. So few triangles are left of it that a pale cloth is a torn scrap of light: what isn't
      // a window keeps to the middle of the scale.
      paint = (i: number): Mat => {
        const tex = sheetNames[(w[i + 1] >> 8) & 63],
          rgb = [w[i] & 255, (w[i] >> 8) & 255, w[i + 1] & 255],
          pane = tex === 'window' || tex === 'lancet',
          k = pane ? 1 : Math.min(1, 150 / Math.max(1, rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11));
        // A lit window is lamplight, never white.
        const lit = pane && (w[i + 1] >> 14) & 1;
        return { tex, tint: lit ? LIT : rgb.reduce((s, c) => (s << 8) | Math.round(c * k), 0), thin: (w[i + 1] >> 15) * 0.25, glow: lit ? 0.7 : 0 };
      },
      round = new Map<number, P3>();
    let i = 5 + corners * 3;
    const soft = (m: Mat) => m.tex === 'lint' || m.tex === 'damask' || m.tex === 'thrum';
    for (let n = 0, j = i; n < faces; n++, j += 5) {
      if (!soft(paint(j + 3))) continue;
      const [p, q, s] = [spot(5 + w[j] * 3), spot(5 + w[j + 1] * 3), spot(5 + w[j + 2] * 3)],
        [u, v] = [q.map((c, k) => c - p[k]), s.map((c, k) => c - p[k])],
        f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const c of [w[j], w[j + 1], w[j + 2]]) round.set(c, (round.get(c) ?? [0, 0, 0]).map((o, k) => o + f[k]) as P3);
    }
    for (let n = 0; n < faces; n++, i += 5) {
      const m = paint(i + 3),
        c = [w[i], w[i + 1], w[i + 2], w[i + 2]],
        [p, q, s] = c.map((k) => spot(5 + k * 3)),
        // Cloth seen from both sides is there twice, and its two faces cancel out: a corner that faces nowhere is lit by nothing that is a number, and comes out white. Then it stays flat.
        ways = soft(m) ? c.map((k) => round.get(k)!) : [],
        faced = ways.length && ways.every((v) => Math.hypot(...v) > 1e-3);
      b.quad(p, q, s, s, m, null, undefined, faced ? ways.map((v) => v.map((x) => x / Math.hypot(...v)) as P3) : undefined);
      if (n % 120 === 119) {
        yield;
        b.room = of(id);
      }
    }
    for (let n = 0; n < sticks; n++, i += 9) b.tube(spot(i), spot(i + 3), w[i + 6] / 100, w[i + 6] / 100, 4, paint(i + 7), 0.785);
    // The outside of its walls stays when one looks at the real room from without. All but its doors: those are looked through, and the wall would stand right behind them.
    for (let n = 0; n < panels; n++, i += 9) {
      const side = 'webtns'[w[i]] as Side,
        [lo, hi, m] = [spot(i + 1), spot(i + 4), paint(i + 7)],
        a = side === 'e' || side === 'w' ? 2 : 0,
        level = side === 't' || side === 'b',
        piece = ([p, q, k, l]: Rect) => (level ? b.box(p, lo[1], k, q, hi[1], l, m, side) : a ? b.box(lo[0], k, p, hi[0], l, q, m, side) : b.box(p, k, lo[2], q, l, hi[2], m, side)),
        whole: Rect = level ? [lo[0], hi[0], lo[2], hi[2]] : [lo[a], hi[a], lo[1], hi[1]],
        doors = R.doors(box, side).filter(([p, q, k, l]) => p < whole[1] && q > whole[0] && k < whole[3] && l > whole[2]);
      // Under the town is a boat, pointed at both ends (./town.ts), not the corners of the box its room is kept in.
      if (id === 'selvage.town' && side === 'b') continue;
      b.room = of(id + '+');
      if (!doors.length) {
        b.box(...lo, ...hi, m, side);
        continue;
      }
      doors.reduce<Rect[]>((parts, d) => parts.flatMap((p) => less(p, d)), [whole]).forEach(piece);
      b.room = of(id);
      for (const [p, q, k, l] of doors) piece([Math.max(p, whole[0]), Math.min(q, whole[1]), Math.max(k, whole[2]), Math.min(l, whole[3])]);
    }
    b.room = of(id);
    for (let n = 0; n < lamps; n++, i += 6) {
      const at = spot(i),
        { tex, tint } = paint(i + 4);
      if (tex !== 'lint') b.light(...at, Math.min(4.5, w[i + 3] / 220), tint, 0.75);
      // A chimney: what comes out of it widens and leans over as it goes up.
      else for (let k = 0; k < 6; k++) b.light(at[0] + 0.1 * k * k, at[1] + 0.6 + 1.5 * k, at[2] - 0.06 * k * k, 0.7 + 0.42 * k, tint, 0.26 - 0.036 * k, 0.12 * k);
    }
    yield;
  }
  yield* crown(b, of);
  b.room = 0;
  ropeway(b);
  // A wood along the east bank's edge, thick at one end and thinning out: seen from the Wheel Field that edge is a level line right across the picture.
  for (const [z0, z1, n, h] of [[96, 142, 26, 25], [64, 92, 9, 17], [8, 46, 11, 20]])
    for (let i = 0; i < n; i++) {
      const t = (i + b.rand()) / n,
        x = 352 + b.rand() * 15,
        z = z0 + (z1 - z0) * t;
      tree(b, x, ground(x, z), z, h * (0.5 + 0.5 * Math.sin(Math.PI * (0.12 + 0.76 * t))) * b.pick(0.6, 1.12), 6, 4);
    }
  // The rag of the last row.
  b.room = 0;
}

/** The top of the loom, and what is left of the mill's roof on it: from the north wall over the cliff's edge to the Posts, with a hole in the west. Every timber ends on another one, and
 * none goes into a room (tidy would saw it off there): where the Field, the Roost and the Sword-Arm are, the slates stop at a purlin that stands on posts, and a board covers their ends. */
/** Wray's wool lift, between its two houses: from under the town (regions/selvage/woollift.ts) to the wall of Lint Gate. It stopped with two loads out on it when the wind got up. */
function ropeway(b: Brush) {
  const twist: Mat = { tex: 'twist', tint: 0xb8a078, uv: 1 },
    lint: Mat = { tex: 'twist', tint: 0xd6ccb8, uv: 0.8 },
    oak: Mat = { tex: 'blackoak', tint: 0x9a9284 },
    // Low enough in the middle to pass under the Gallery's floor, and far enough east to clear the Fringe.
    way = (k: number) => (t: number): P3 => [73.6 + k * 1.3 + 8.4 * t, -30.58 + 9.94 * t - 6.6 * 4 * t * (1 - t), -19 + 72 * t];
  for (const k of [0, 1]) {
    const at = way(k);
    for (let i = 0; i < 14; i++) b.tube(at(i / 14), at((i + 1) / 14), 0.07, 0.07, 4, twist);
    // What it has combed out of the wind.
    for (let i = 0; i < 17; i++) {
      const t = 0.03 + ((i + k * 0.4) / 17) * 0.95,
        r = 0.12 + ((i * 7 + k * 3) % 5) * 0.03,
        d = 0.005 + ((i * 3) % 4) * 0.0015;
      b.tube(at(t - d), at(t), 0.05, r, 5, lint);
      b.tube(at(t), at(t + d * 1.6), r, 0.05, 5, lint);
    }
  }
  for (const [k, t, s] of [[0, 0.2, 1.25], [1, 0.52, 1.4]] as const) {
    const [x, y, z] = way(k)(t),
      from = b.index.n;
    b.tube([x, y, z], [x, y - 1.5, z], 0.05, 0.05, 4, twist);
    b.tube([x, y - 2.3, z], [x, y - 1.4, z], s, s * 0.3, 7, lint);
    b.tube([x, y - 3.4, z], [x, y - 2.3, z], s * 0.55, s, 7, lint);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2,
        [c, d] = [Math.cos(a), Math.sin(a)];
      b.tube([x + c * s * 1.02, y - 2.3, z + d * s * 1.02], [x, y - 1.2, z], 0.04, 0.04, 3, twist);
      b.tube([x + c * s * 0.56, y - 3.4, z + d * s * 0.56], [x + c * s * 1.02, y - 2.3, z + d * s * 1.02], 0.04, 0.04, 3, twist);
    }
    b.things.push([from, b.index.n]);
  }
  // At the other end: two arms out of the gate's wall, each on its knee, and between them the axle with a wheel for each rope. All of it stays in front of the wall: what reaches into a room is put away with it.
  const from = b.index.n,
    [Y, Z] = [-21.22, 53];
  for (const x of [81.45, 83.85]) {
    b.beam([x, Y - 0.12, 53.97], [x, Y - 0.12, 52.3], 0.34, 0.42, oak, true);
    b.beam([x, Y - 2.3, 53.85], [x, Y - 0.3, 52.7], 0.24, 0.26, oak, true);
    b.beam([x, Y - 2.7, 53.88], [x, Y + 0.6, 53.88], 0.34, 0.16, oak, true, [0, 0, 1]);
  }
  b.tube([81.3, Y + 0.12, Z], [84, Y + 0.12, Z], 0.08, 0.08, 6, oak);
  for (const k of [0, 1]) {
    const x = 82 + k * 1.3;
    b.tube([x - 0.08, Y + 0.12, Z], [x + 0.08, Y + 0.12, Z], 0.5, 0.5, 12, oak);
    for (const s of [-1, 1]) b.tube([x + s * 0.08, Y + 0.12, Z], [x + s * 0.085, Y + 0.12, Z], s < 0 ? 0.001 : 0.5, s < 0 ? 0.5 : 0.001, 12, oak);
  }
  b.things.push([from, b.index.n]);
}

function* crown(b: Brush, of: (id: string) => number) {
  const slate: Mat = { tex: 'shingle', tint: 0x98a0a2, uv: 6 },
    under: Mat = { tex: 'underboards', tint: 0x9c927e, uv: 5 },
    wood: Mat = { ...oak, tint: 0xa3927c },
    shoe: Mat = { tex: 'girder', tint: 0x77726c },
    /** What is drawn here goes whole or not at all. */
    one = (draw: () => void) => {
      const from = b.index.n;
      draw();
      b.things.push([from, b.index.n]);
    },
    timber = (p: P3, q: P3, w: number, h: number, m = wood) => one(() => b.beam(p, q, w, h, m, true)),
    /** The rafters' middle line. */
    S = (x: number) => 233 - Math.abs(x + 15) * 0.289,
    TIE = 211,
    TOP = TIE + 0.8;
  b.room = 0;
  // Two long plates on the Posts and the north wall. The western one is broken off where the hole is.
  for (const [x, z0, z1] of [[-88, -202, -109.5], [-88, 6, 92], [58, -202, 92]]) timber([x, 212, z0], [x, 212, z1], 2.6, 2.4);
  // Ties across, plate to plate; or on the walls of the Loft and the Eaves; or let into the two trimmers that go round the King Post.
  const L = -12.5,
    T = 20.6,
    ties: [z: number, x0: number, x1: number][] = [
      ...[-181, -164, -147, 9, 21, 35, 49, 63, 76.5, 90].map((z): [number, number, number] => [z, -88, 58]),
      ...[-128, -110].map((z): [number, number, number] => [z, -21.9, 58]),
      ...[-92, -75].map((z): [number, number, number] => [z, -35, 58]),
      ...[-55, -34.6].map((z): [number, number, number] => [z, z < -40 ? T : L, 58]),
      ...[-18, -4].map((z): [number, number, number] => [z, L, 58]),
    ];
  for (const [z, x0, x1] of ties) {
    timber([x0, TIE, z], [x1, TIE, z], 1.3, 1.6);
    for (const x of [L, T]) if (x >= x0 && z > -100) one(() => b.box(x - 1.3, TIE - 1.15, z - 0.85, x + 1.3, TOP + 0.12, z + 0.85, shoe));
  }
  for (const x of [L, T]) timber([x, TIE - 0.1, -94], [x, TIE - 0.1, 91], 2, 2);
  yield;
  // What carries the Eaves: on the ridge beam stand shores, on those lie three trees and one along their middle, and on these its walls. The one at its south end is in the
  // Lightning Walk (regions/crown/landing.ts). In the north-east the tree has a post on the roof of the Cards' press.
  timber([-35.55, 173.4, -107.6], [-35.55, 173.4, -64.15], 1.1, 1.1);
  for (const z of [-75.4, -88, -106.6]) {
    timber([-36.4, 172.3, z], [-0.4, 172.3, z], 1.2, 1.1);
    for (const [x0, x1] of [[-42.4, -34.6], [-40.8, -19.4]]) {
      timber([x0, 148.3, z], [x1, 171.8, z], 1.2, 1.3);
      one(() => b.box(x0 - 1.7, 147.9, z - 1, x0 + 1.4, 148.6, z + 1, shoe));
    }
  }
  timber([-19, 171.2, -107.4], [-19, 171.2, -74.6], 1.1, 1.1);
  timber([-3, 152, -106.6], [-3, 171.8, -106.6], 1.1, 1.1);
  // The Harness's little house between the Ear and the Crown's stair: posts at its corners, a plate under it, and knees to both neighbours.
  const pale: Mat = { tex: 'limewood', tint: 0x86796a };
  for (const x of [7.75, 28.25]) {
    for (const z of [-87.5, -64.5]) timber([x, 159.4, z], [x, 176.2, z], 0.8, 0.9, pale);
    timber([x, 159.5, -88], [x, 159.5, -64], 0.9, 1.1, pale);
  }
  for (const x of [11, 27]) timber([x, 152.6, -87.7], [x, 159.4, -80.5], 0.8, 0.8, pale);
  for (const x of [8.4, 17]) timber([x, 152.6, -64.3], [x, 159.4, -71.5], 0.8, 0.8, pale);
  yield;

  // Slates in bays, from rafter to rafter and purlin to purlin.
  const zs = [-200, -181, -164, -147, -128, -110, -92, -75, -55, -34.6, -17.9, -4, 9, 21, 35, 49, 63, 76.5, 90],
    west = [-90, -75, -58, -37, -17.2, -15],
    east = [-15, 13, T, 36, 51, 60],
    whole = (x: number, z: number) => {
      if (z < -200 || z > 90 || x < -90 || x > 60) return false;
      if (z < -147 || z > 63) return true;
      if (x < -15) return z < -110 ? x < -37 : z > 9 && x < -17.2;
      return x > (z < -75 ? T : z < -17.9 ? 51 : 13);
    },
    bare = new Set<string>();
  for (const xs of [west, east])
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < zs.length; j++) {
        const [x0, x1, z0, z1] = [xs[i - 1], xs[i], zs[j - 1], zs[j]],
          mid: [number, number] = [(x0 + x1) / 2, (z0 + z1) / 2],
          [s0, s1] = [S(x0), S(x1)],
          w = x1 - x0;
        if (!whole(...mid)) continue;
        if (w > 5 && b.rand() < (z0 > 60 ? 0.3 : 0.1)) {
          // Gone: the laths are left.
          bare.add(`${i},${j}`);
          for (let k = 1; k < 5; k++) timber([x0 + (w * k) / 5, S(x0 + (w * k) / 5) + 0.6, z0], [x0 + (w * k) / 5, S(x0 + (w * k) / 5) + 0.6, z1], 0.3, 0.16);
        } else {
          const [u0, u1] = [x0 / 6, x1 / 6];
          one(() => b.quad([x0, s0 + 1, z1], [x1, s1 + 1, z1], [x1, s1 + 1, z0], [x0, s0 + 1, z0], slate, [[u0, z1 / 6], [u1, z1 / 6], [u1, z0 / 6], [u0, z0 / 6]]));
          one(() => b.quad([x0, s0 + 0.55, z0], [x1, s1 + 0.55, z0], [x1, s1 + 0.55, z1], [x0, s0 + 0.55, z1], under));
        }
        // The last course overhangs the bargeboard in broken lengths. Leave the
        // Field's boarded cuts flush, where the player can stand against them.
        const verge = (length: number, at: (t: number, out: number, up: number) => P3) => {
          timber(at(0, 0, 0.56), at(1, 0, 0.56), 0.44, 1.1);
          const n = Math.ceil(length / 2.8);
          for (let k = 0; k < n; k++) {
            const a = k / n, e = (k + 1) / n, reach = 0.61 + 0.33 * Math.sin(x0 + z0 * 0.7 + k * 4);
            timber(at(a, reach * 0.42, 1.04), at(e, reach * 0.42, 1.04), reach, 0.24, slate);
            if (k % 2 === 0) timber(at(a, -0.34, -0.69), at(a, 0.32, 0.76), 0.32, 0.34, shoe);
          }
        };
        for (const [z, d] of [[z0, -1], [z1, 1]]) {
          if (!whole(mid[0], z + d)) {
            if (z === -147 || z === -110) timber([x0, s0 + 0.72, z + d * 0.1], [x1, s1 + 0.72, z + d * 0.1], 0.3, 0.9);
            else verge(w, (t, o, h) => [x0 + t * w, s0 + t * (s1 - s0) + h, z + d * o]);
          }
          if (d < 0 || !whole(mid[0], z + d)) timber([x0, s0, z], [x1, s1, z], 0.7, 1);
        }
        for (const [x, d] of [[x0, -1], [x1, 1]]) {
          const on = whole(x + d * 0.5, mid[1]),
            eaves = x === -90 || x === 60;
          if (!on) {
            if (x === T || x === -37) timber([x + d * 0.1, S(x) + 0.72, z0], [x + d * 0.1, S(x) + 0.72, z1], 0.3, 0.9);
            else verge(z1 - z0, (t, o, h) => [x + d * o, S(x) + h, z0 + (z1 - z0) * t]);
          }
          if (!eaves && (d < 0 || !on) && (x !== -15 || xs === east)) timber([x, S(x) - 0.95, z0], [x, S(x) - 0.95, z1], 0.8, 0.9);
        }
      }
  yield;
  // Posts under the purlins, wherever a tie is there to stand on. Over the Cards they stand on the roofs down there.
  for (const [z, x0, x1] of ties)
    for (const x of [-75, -58, -37, -17.2, -15, 13, T, 36, 51])
      if (x >= x0 && x <= x1 && (whole(x - 0.5, z - 0.5) || whole(x + 0.5, z - 0.5) || whole(x - 0.5, z + 0.5) || whole(x + 0.5, z + 0.5)) && !(x === -15 && z > 0 && z < 60)) {
        timber([x, TOP, z], [x, S(x) - 1.35, z], 0.8, 0.8);
        if (S(x) > 219) for (const s of [-1, 1]) if (whole(x + s * 3, z - 0.5) || whole(x + s * 3, z + 0.5)) timber([x + s * 0.2, S(x) - 5, z], [x + s * 4, S(x + s * 4) - 0.4, z], 0.5, 0.5);
      }
  for (const z of [-126, -111]) {
    timber([-37, 216, z], [-37, S(-37) - 1.35, z], 0.8, 0.8);
    timber([-58, 218, z], [-58, S(-58) - 1.35, z], 1.4, 1.4);
  }
  timber([-75, TOP, -146], [-75, S(-75) - 1.3, -124], 0.7, 0.7);

  // The floor under the Field, on five beams, with the break in it; and on its three higher sides the boards that hold the roof back.
  const floor = (x0: number, z0: number, x1: number, z1: number, y: number) => one(() => b.box(x0, y - 0.65, z0, x1, y, z1, under));
  floor(-36, -147, 20.4, -97.4, 217.93);
  floor(-36, -97.4, -7, -74.3, 217.93);
  floor(1.2, -87.6, 20.4, -74.3, 217.93);
  for (const [x, z0, z1] of [[-34, -147, -74.6], [-21, -147, -74.6], [-8.4, -147, -74.6], [3, -147, -97.6], [12, -147, -97.6], [3, -87.4, -74.6], [12, -87.4, -74.6], [19.9, -147, -74.6]]) timber([x, 216.7, z0], [x, 216.7, z1], 1, 1.2);
  for (const z of [-147, -128, -110, -92, -75])
    for (const x of [-34, -21, -8.4, 3, 12, 19.9]) if (!(x < -21.5 && z > -140 && z < -100) && !(z === -92 && x > 0 && x < 19)) timber([x, TOP, z], [x, 216.2, z], 0.8, 0.8);
  // What is left of its south-east corner has shores as well, from the tie the break shows.
  for (const x of [3, 12]) timber([x, TOP, -91.8], [x, 216.4, -86.4], 0.8, 0.8);
  timber([1.4, 216.6, -86.8], [20, 216.6, -86.8], 0.9, 1.1);
  const wall = (p: P3, q: P3, h0: number, h1: number) =>
    one(() => {
      const [u, v]: P3[] = [[p[0], h0, p[2]], [q[0], h1, q[2]]];
      b.quad(p, q, v, u, under);
      b.quad(q, p, u, v, under);
    });
  wall([T - 0.1, 216.2, -74.6], [T - 0.1, 216.2, -147], S(T) + 0.6, S(T) + 0.6);
  wall([-36.7, 216.2, -147], [-36.7, 216.2, -110.2], S(-36.7) + 0.6, S(-36.7) + 0.6);
  // And the gable over the Cards' last porch, where the roof ends towards the hole.
  for (const [x0, x1, h] of [[-88, -68.2, 210.4], [-68.2, -43.8, 217.8], [-43.8, -36.7, 215.8]]) wall([x0, h, -110.1], [x1, h, -110.1], S(x0) + 0.6, S(x1) + 0.6);
  for (const [x0, x1] of [[-36.7, -15], [-15, T]]) wall([x0, 216.2, -146.8], [x1, 216.2, -146.8], S(x0) + 0.6, S(x1) + 0.6);
  yield;
  // The floor under the Roost, round the head of the King Post, and what bears it.
  for (const [x0, z0, x1, z1] of [[-2, -74, 49, -64.2], [18.2, -64.2, 49, -35.8], [-2, -35.8, 49, -18.1]]) floor(x0, z0, x1, z1, 215.94);
  for (const [x, z0] of [[-1, -35], [10, -35], [T, -75], [36, -75], [48.4, -75]]) timber([x, 214.8, z0], [x, 214.8, -18.4], 1, 1);
  for (const [z, x0] of ties) if (z > -80 && z < -15) for (const x of [-1, 10, T, 36, 48.4]) if (x >= x0 && !(x < T && z < -40)) timber([x, TOP, z], [x, 214.3, z], 0.8, 0.8);
  // The far end of the rafter that split (frame.ts) hangs from the first tie of the south.
  one(() => {
    b.tube([-56, TIE, 8.6], [-56, 196, 8.1], 0.12, 0.12, 5, shoe);
    b.box(-56.9, 195.2, 7.8, -55.1, 196.8, 8.5, shoe);
    b.box(-57, TIE - 1.05, 7.9, -55, TOP + 0.2, 10.1, shoe);
  });
  // The last ledge of it, before the Sword-Arm, and a sole for that one's legs.
  for (const x of [-0.4, 3.4, 7.2]) timber([x, TOP, -18.5], [x, 215.1, -18.5], 0.5, 0.6);
  timber([-17.4, 211.2, -16.8], [0, 211.2, -16.8], 2, 1.5);
  one(() => b.box(-17.7, 210.2, -18, -16.2, 212.05, -15.6, shoe));
  yield;
  // The walk along the ridge beam, and the Weathercock's mast in the hole, stayed to the King Post. He is copper, and larger than a barn.
  b.room = of('crown.weathercock');
  const mast: Mat = { ...oak, tint: 0x9a8a74 },
    copper: Mat = { tex: 'verdigris', tint: 0xb8d0b8 },
    [mx, mz] = [-92, -46];
  b.lathe(mx, mz, [[148, 2.6], [214, 2], [276, 1]], 8, mast);
  for (const [x, y, z] of [[-60, 216, -86], [-92, 214, 0], [-120, 150, -206]] as P3[]) b.rope([mx, 262, mz], [x, y, z], 0.3, { tex: 'twist', tint: 0x8c7d62 }, 2);
  b.at(mx, 276, mz, 0.7, () => {
    for (const s of [-1, 1]) {
      const flat = (pts: [number, number][], m: Mat, off = 0.5) => {
        const c = pts.reduce((q, p) => [q[0] + p[0] / pts.length, q[1] + p[1] / pts.length], [0, 0]);
        pts.forEach((p, i) => {
          const q = pts[(i + 1) % pts.length],
            P: P3 = [p[0], p[1], s * 0.2],
            Q: P3 = [q[0], q[1], s * 0.2],
            C: P3 = [c[0], c[1], s * off * 2.4];
          if (s > 0) b.tri(C, P, Q, m);
          else b.tri(C, Q, P, m);
        });
      };
      flat([[-7, 4], [-2.5, 1.4], [2.6, 1.6], [6, 5], [6.4, 9.6], [4.2, 9.2], [2, 6.8], [-2, 6.6]], copper, 1.1);
      flat([[-6.4, 4.4], [-2, 6.2], [-4, 9.4], [-7.4, 13], [-11.4, 13.4], [-9.6, 10.4], [-11.6, 9.2], [-8.8, 7.6], [-10.4, 5.6]], { ...copper, tint: 0xa3c2ae }, 0.4);
      flat([[4.2, 8.8], [6.5, 9], [8.6, 10.8], [6.6, 11.8], [6.8, 13.8], [5.4, 13], [4.6, 14.2], [4, 12]], { ...copper, tint: 0xc4d8bc }, 0.5);
    }
    b.beam([-9, 0, 0], [9, 0, 0], 0.5, 0.5, { tex: 'iron', tint: 0x8a8074 }, true);
    b.tube([0, -1, 0], [0, 2.4, 0], 0.5, 0.5, 5, { tex: 'iron', tint: 0x8a8074 });
  });
  b.room = 0;
  // The eastern arm has a trestle like the one next door, its feet in iron on the slates.
  one(() => {
    for (const x of [28, 45])
      for (const z of [-15, 10]) {
        b.beam([x, S(x) + 0.6, z], [36 + (x < 36 ? -1.6 : 1.6), 249.4, -12.6], 1.3, 1.3, edge, true);
        b.box(x - 1.2, S(x) + 0.4, z - 1.2, x + 1.2, S(x) + 2, z + 1.2, shoe);
      }
    b.tube([32.6, 249.6, -13.4], [39.6, 249.6, -13.4], 1.3, 1.3, 10, shoe);
  });
  yield;
}
