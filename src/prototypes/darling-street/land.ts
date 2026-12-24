import * as THREE from 'three';
import { Mesher, type V3 } from './mesher';
import { M } from './shaders';
import { REACHES } from './reaches';
import { TOWN, type Deck, type Job, type P2, type Section, type Survey } from './section';
import { CENTRE, POOLS, ZEBRA } from './town';

type Road = { name: string; p: P2[] };
type Boxed<T> = T & { box: [x0: number, z0: number, x1: number, z1: number] };
const boxed = <T extends { p: P2[] }>(t: T): Boxed<T> => {
  const xs = t.p.map((q) => q[0]), zs = t.p.map((q) => q[1]);
  return { ...t, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
};
const within = <T extends { p: P2[] }>({ p, box: [x0, z0, x1, z1] }: Boxed<T>, x: number, z: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && inside(p, x, z);

/** Whether a spot is inside any of these shapes. Quicker than asking each in turn. */
export function among(shapes: P2[][]) {
  const all = shapes.map((p) => boxed({ p }));
  return (x: number, z: number, but?: P2[]) => all.some((b) => b.p !== but && within(b, x, z));
}

const FIRST = TOWN.survey.ground, BASE = FIRST.cm[(FIRST.cm.length - 1) / 2];
const CLAIMS = REACHES.map((r) => boxed({ p: r.claim }));
/** Whose ground a spot is: a stretch's number, or 0 for the first part of town. */
export const owner = (x: number, z: number) => CLAIMS.findIndex((c) => within(c, x, z)) + 1;
/** The stretch that will draw a spot better than the first part of town does, or 0. The west starts a little way inside it, at `from`. */
export const heir = (x: number, z: number, from = -200) => owner(x, z) || (x < from && away(REACHES[0].path, x, z) < 78 ? 1 : 0);

/** Every stretch whose tables have been read. The first part of town is always there; `join` adds the rest. */
export const joined: Section[] = [TOWN];
/** The stretches you can walk about in: one counts once it's painted. */
export const walked: Section[] = [TOWN];
const known: { roads: Boxed<Road>[]; decks: Boxed<Deck>[] }[] = [];
const learn = (s: Section) => { known[s.n] = { roads: s.roads.map(boxed), decks: s.decks.map(boxed) }; };
learn(TOWN);

/** Back to the first part of town alone. */
export function clear() {
  joined.length = walked.length = known.length = 1;
}
/** Adds a stretch's streets and slopes to the town. */
export function join(s: Section) {
  if (joined.includes(s)) return;
  joined.push(s);
  learn(s);
}

/** The bare hill, in metres relative to number 200, from the LiDAR grid through a quadratic B-spline. The stretches' grids agree wherever they overlap. */
export function land(x: number, z: number): number {
  let G: Survey['ground'] = FIRST, least = Infinity;
  for (const { survey: { ground: g } } of joined) {
    const u = (x - g.x) / g.step, v = (z - g.z) / g.step, over = Math.max(1 - u, u - g.nx + 2, 1 - v, v - g.nz + 2);
    if (over < least) { least = over; G = g; }
    if (over <= 0) break;
  }
  const cm = (i: number, j: number) => G.cm[Math.min(Math.max(j, 0), G.nz - 1) * G.nx + Math.min(Math.max(i, 0), G.nx - 1)];
  const u = (x - G.x) / G.step, v = (z - G.z) / G.step;
  const i = Math.round(u), j = Math.round(v), a = u - i, b = v - j;
  const wx = [0.5 * (0.5 - a) ** 2, 0.75 - a * a, 0.5 * (0.5 + a) ** 2], wz = [0.5 * (0.5 - b) ** 2, 0.75 - b * b, 0.5 * (0.5 + b) ** 2];
  let h = 0;
  for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) h += wx[p] * wz[q] * cm(i + p - 1, j + q - 1);
  return (h - BASE) / 100;
}

/** How far a raised footpath stands above the hill here. */
function rise(x: number, z: number): number {
  for (const k of known) for (const d of k?.decks ?? []) {
    if (!within(d, x, z)) continue;
    let best = Infinity, up = 0;
    for (let k = 0; k + 1 < d.line.length; k++) {
      const [ax, az, a] = d.line[k], [bx, bz, b] = d.line[k + 1], ux = bx - ax, uz = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), q = Math.hypot(x - ax - ux * t, z - az - uz * t);
      if (q < best) { best = q; up = a + (b - a) * t; }
    }
    return d.level ? up - land(x, z) : up;
  }
  return 0;
}
/** What you stand on: the hill, or the footpath built up over it. */
export const ground = (x: number, z: number): number => land(x, z) + rise(x, z);

export function inside(p: [number, number][], x: number, z: number) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}
/** The road at a spot, as whoever owns the ground has it; until they're here, as anyone else does. */
export function roadAt(x: number, z: number): Road | undefined {
  const mine = known[owner(x, z)];
  if (mine) return mine.roads.find((r) => within(r, x, z));
  for (const k of known) { const r = k?.roads.find((q) => within(q, x, z)); if (r) return r; }
  return undefined;
}

/** Nearest place to stand something `room` metres clear of every carriageway, and wherever else `taken` says no. */
export function verge(x: number, z: number, room: number, taken: (x: number, z: number) => unknown = () => false): [number, number] {
  const clear = (u: number, v: number) => !roadAt(u, v) && !taken(u, v) && Array.from({ length: 8 }, (_, i) => i * 0.785).every((a) => !roadAt(u + Math.cos(a) * room, v + Math.sin(a) * room));
  for (let r = 0; r < 12; r += 0.25) for (let i = 0; i < (r ? 24 : 1); i++) {
    const u = x + Math.cos(i * 0.2618) * r, v = z + Math.sin(i * 0.2618) * r;
    if (clear(u, v)) return [u, v];
  }
  return [x, z];
}

/** The rectangle of ground a section's mask covers: its middle, then how wide and deep. */
export function sheet(s: Section): [x: number, z: number, w: number, d: number] {
  if (s === TOWN) return [0, 0, 280, 280];
  const { box } = CLAIMS[s.n - 1], out = s.paint + 6, side = (k: 0 | 1, sign: 1 | -1) => sign * Math.min(Math.max(...s.path.map((p) => p[k] * sign)) + out, box[k + (sign > 0 ? 2 : 0)] * sign + 14);
  const x0 = side(0, -1), z0 = side(1, -1), x1 = side(0, 1), z1 = side(1, 1);
  return [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
}

/** Which wash goes where: red is road, green is garden, blue is gravel, black is path. */
export function* groundMask(s: Section): Job<THREE.Texture> {
  const [mx, mz, w, d] = sheet(s), k = Math.min(7.3, 3072 / Math.max(w, d));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(d * k);
  const g = c.getContext('2d')!;
  const shape = (p: ArrayLike<number>) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo((p[i] - mx + w / 2) * k, (p[i + 1] - mz + d / 2) * k);
    g.closePath();
  };
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.filter = 'blur(1.6px)'; // Safari ignores this and gets slightly crisper edges
  g.fillStyle = '#0f0';
  for (const l of s.survey.lots) {
    yield;
    shape(l);
    g.fill();
  }
  for (const p of s.patches) {
    yield;
    shape(p.p.flat());
    g.fillStyle = p.k === 'gravel' ? '#00f' : p.k === 'grass' ? '#0f0' : '#000';
    g.fill();
  }
  // Shops open straight onto the footpath.
  g.fillStyle = '#000';
  for (const h of s.houses) if (h.shop || h.awn || (h.special && h.special !== 'watchhouse')) {
    const [ax, az, bx, bz] = h.f, l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * 5, nz = ((bx - ax) / l) * 5;
    shape([ax, az, bx, bz, bx + nx, bz + nz, ax + nx, az + nz]);
    g.fill();
  }
  g.fillStyle = '#f00';
  for (const r of s.roads) {
    yield;
    shape(r.p.flat());
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

const CELL = 1.45, R = 152;
const UP = new THREE.Vector3(0, 1, 0);
const tilt = (x: number, z: number) => new THREE.Vector3(land(x - 1, z) - land(x + 1, z), 2, land(x, z - 1) - land(x, z + 1)).normalize();
/** Whether a stretch's ground reaches a spot. */
const spans = (n: number, x: number, z: number) => (n ? away(REACHES[n - 1].path, x, z) < REACHES[n - 1].paint + 24 : Math.hypot(x, z) < R - 1);

/** The ground under a stretch. One lattice runs through the whole town, so any square of it can be drawn by whichever stretch is about. */
export interface Floor {
  geometry: THREE.BufferGeometry;
  /** Six corners to a square; then who else could draw it, a bit for each, and in the top four who owns it. */
  squares: Uint32Array;
  who: Uint16Array;
  /** Footpaths that stand above the lattice. */
  raised: number[];
}
export function* floor(s: Section): Job<Floor> {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], who: number[] = [], raised: number[] = [], id = new Map<number, number>();
  const out = s.n ? s.paint + 24 : R, line = (v: number) => Math.floor((v + R) / CELL), edge = (k: 0 | 1, sign: 1 | -1) => line(sign * Math.max(...s.path.map((p) => p[k] * sign)) + sign * out);
  const at = (i: number, j: number) => {
    const k = i * 10000 + j, was = id.get(k);
    if (was !== undefined) return was;
    const x = -R + i * CELL, z = -R + j * CELL, v = tilt(x, z);
    id.set(k, pos.length / 3);
    pos.push(x, land(x, z), z);
    nor.push(v.x, v.y, v.z);
    return pos.length / 3 - 1;
  };
  for (let i = edge(0, -1), i1 = edge(0, 1), j0 = edge(1, -1), j1 = edge(1, 1); i <= i1; i++) {
    yield;
    for (let j = j0; j <= j1; j++) {
      const x = -R + (i + 0.5) * CELL, z = -R + (j + 0.5) * CELL;
      if (!spans(s.n, x, z)) continue;
      const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
      let bits = owner(x, z) << 12;
      for (let n = 0; n <= REACHES.length; n++) if (spans(n, x, z)) bits |= 1 << n;
      who.push(bits);
    }
  }
  // Raised footpaths, cut into metre squares so they follow the hill.
  for (const { p, level } of s.decks) {
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x++) for (let z = (yield, Math.floor(Math.min(...zs))); z < Math.max(...zs); z++) {
      let q = p;
      for (const [k, w, sign] of [[0, x, 1], [0, x + 1, -1], [1, z, 1], [1, z + 1, -1]] as const) q = q.flatMap((a, i): P2[] => {
        const b = q[(i + 1) % q.length], da = (a[k] - w) * sign, db = (b[k] - w) * sign, t = da / (da - db);
        return [...(da >= 0 ? [a] : []), ...(da >= 0 !== db >= 0 ? [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as P2] : [])];
      });
      if (q.length < 3) continue;
      const base = pos.length / 3, mx = q.reduce((t, v) => t + v[0], 0) / q.length, mz = q.reduce((t, v) => t + v[1], 0) / q.length;
      for (const [u, v] of q) {
        // Just inside the edge, where the height is the footpath's and not the road's.
        const iu = u + (mx - u) * 0.02, iv = v + (mz - v) * 0.02, n = level ? UP : tilt(u, v);
        pos.push(u, ground(iu, iv) + 0.02, v);
        nor.push(n.x, n.y, n.z);
      }
      for (const t of THREE.ShapeUtils.triangulateShape(q.map(([u, v]) => new THREE.Vector2(u, v)), [])) {
        const [a, b, c] = t.map((i) => q[i]), up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
        raised.push(base + t[0], base + t[up ? 1 : 2], base + t[up ? 2 : 1]);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(idx.length + raised.length), 1).setUsage(THREE.DynamicDrawUsage));
  return { geometry, squares: Uint32Array.from(idx), who: Uint16Array.from(who), raised };
}

/** Shares the ground out: each square goes to its owner, or while they're away to the first who has it. */
export function share(floors: Map<number, Floor>) {
  let about = 0;
  for (const n of floors.keys()) about |= 1 << n;
  for (const [n, { geometry, squares, who, raised }] of floors) {
    const index = geometry.getIndex()!, to = index.array as Uint32Array;
    let k = 0;
    for (let i = 0; i < who.length; i++) {
      const can = who[i] & about, own = 1 << (who[i] >> 12);
      if ((can & own || can & -can) !== 1 << n) continue;
      for (let q = 0; q < 6; q++) to[k++] = squares[i * 6 + q];
    }
    to.set(raised, k);
    geometry.setDrawRange(0, k + raised.length);
    index.needsUpdate = true;
  }
}

/** Height of the ground as it's drawn: flat between the corners of the lattice, each square split from its near right corner to its far left. */
function drawn(x: number, z: number) {
  const u = (x + R) / CELL, v = (z + R) / CELL, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, L = (p: number, q: number) => land(-R + p * CELL, -R + q * CELL);
  const B = L(i + 1, j), C = L(i, j + 1);
  return a + b < 1 ? B * a + C * b + L(i, j) * (1 - a - b) : B * (1 - b) + C * (1 - a) + L(i + 1, j + 1) * (a + b - 1);
}
/** Keeps what's on one side of a line, where `side` is positive. */
const clip = (p: P2[], side: (q: P2) => number) => p.flatMap((a, i): P2[] => {
  const b = p[(i + 1) % p.length], da = side(a), db = side(b), t = da / (da - db);
  return [...(da >= 0 ? [a] : []), ...(da >= 0 !== db >= 0 ? [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as P2] : [])];
});
const big = (p: P2[]) => Math.abs(p.reduce((s, [x, z], i) => { const q = p[(i + 1) % p.length]; return s + x * q[1] - q[0] * z; }, 0)) > 1e-4;
/** Lays a flat shape with no dents on the ground, folded wherever the ground is, so that it's `lift` above it all over. Measures its pattern in metres along `way`, and in `across`es the other way. */
export function lay(m: Mesher, p: P2[], c: string, kind: number, lift = 0.03, way: P2 = [1, 0], across = 1) {
  const turn = p.reduce((s, [x, z], i) => { const q = p[(i + 1) % p.length]; return s + x * q[1] - q[0] * z; }, 0), [ox, oz] = p[0];
  const put = (q: P2[], y: (x: number, z: number) => number) => {
    if (q.length < 3 || !big(q)) return;
    const o = turn > 0 ? [...q].reverse() : q;
    m.poly(o.map(([x, z]): V3 => [x, y(x, z) + lift, z]), c, kind, o.flatMap(([x, z]) => [(x - ox) * way[0] + (z - oz) * way[1], ((z - oz) * way[0] - (x - ox) * way[1]) / across]));
  };
  const mid: P2 = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  if (rise(...mid)) {
    // Raised footpaths are drawn in metre squares, a little over their true height.
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z < Math.max(...zs); z++)
      put([(q: P2) => q[0] - x, (q: P2) => x + 1 - q[0], (q: P2) => q[1] - z, (q: P2) => z + 1 - q[1]].reduce(clip, p), (u, v) => ground(u, v) + 0.02);
    return;
  }
  const L = (i: number, j: number) => land(-R + i * CELL, -R + j * CELL);
  /** Squares i0 to i1 and j0 to j1, cut in two until each piece is as good as flat. */
  const split = (q: P2[], i0: number, j0: number, i1: number, j1: number) => {
    if (q.length < 3) return;
    const h = L(i0, j0), du = (L(i1, j0) - h) / (i1 - i0), dv = (L(i0, j1) - h) / (j1 - j0);
    let flat = true;
    for (let i = i0; flat && i <= i1; i++) for (let j = j0; flat && j <= j1; j++) flat = Math.abs(L(i, j) - h - du * (i - i0) - dv * (j - j0)) < 0.004;
    if (flat) return put(q, drawn);
    if (i1 - i0 > 1 && i1 - i0 >= j1 - j0) { const k = (i0 + i1) >> 1, x = -R + k * CELL; split(clip(q, (a) => x - a[0]), i0, j0, k, j1); split(clip(q, (a) => a[0] - x), k, j0, i1, j1); }
    else if (j1 - j0 > 1) { const k = (j0 + j1) >> 1, z = -R + k * CELL; split(clip(q, (a) => z - a[1]), i0, j0, i1, k); split(clip(q, (a) => a[1] - z), i0, k, i1, j1); }
    else { const over = (a: P2) => (a[0] + a[1] + 2 * R) / CELL - i0 - j0 - 1; put(clip(q, (a) => -over(a)), drawn); put(clip(q, over), drawn); }
  };
  const cell = (k: 0 | 1, f: (...v: number[]) => number) => (f(...p.map((q) => q[k])) + R) / CELL;
  split(p, Math.floor(cell(0, Math.min)), Math.floor(cell(1, Math.min)), Math.ceil(cell(0, Math.max) + 1e-6), Math.ceil(cell(1, Math.max) + 1e-6));
}
/** Lays a strip on the ground from one spot to another. */
export function strip(m: Mesher, ax: number, az: number, bx: number, bz: number, w: number, c: string, kind: number, lift = 0.03) {
  const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, px = -uz * (w / 2), pz = ux * (w / 2);
  // In lengths, so that one that steps onto a raised footpath does so near its edge.
  const n = Math.max(1, Math.round(l / 3)), at = (k: number, s: number): P2 => [ax + ((bx - ax) * k) / n + px * s, az + ((bz - az) * k) / n + pz * s];
  for (let i = 0; i < n; i++) lay(m, [at(i, 1), at(i + 1, 1), at(i + 1, -1), at(i, -1)], c, kind, lift, [ux, uz], kind === M.MARK ? w : 1);
}

/** Metres from a line of points. */
export function away(path: P2[], x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i + 1 < path.length; i++) best = Math.min(best, Math.hypot(...near(path[i], path[i + 1], x, z)));
  return best;
}
/** From the nearest point of a segment to here. */
function near([ax, az]: P2, [bx, bz]: P2, x: number, z: number): P2 {
  const ux = bx - ax, uz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
  return [x - ax - ux * t, z - az - uz * t];
}
/** The nearest point of a line of points. */
export function onto(path: P2[], x: number, z: number): P2 {
  let best = Infinity, out: P2 = path[0];
  for (let i = 0; i + 1 < path.length; i++) {
    const [dx, dz] = near(path[i], path[i + 1], x, z), d = Math.hypot(dx, dz);
    if (d < best) { best = d; out = [x - dx, z - dz]; }
  }
  return out;
}
/** The nearest point on any of several lines. */
export const nearest = (lines: P2[][], x: number, z: number): P2 => lines.map((l) => onto(l, x, z)).reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a));
/** How far past the edge of the walkable town a point is; 0 or less is inside. */
export const beyond = (x: number, z: number) => Math.min(...walked.map((s) => away(s.path, x, z) - s.walk));
/** Brings a point back to the edge of the walkable town. */
export function confine(x: number, z: number): P2 {
  if (beyond(x, z) <= 0) return [x, z];
  let best = Infinity, out: P2 = [x, z];
  for (const s of walked) {
    const [px, pz] = onto(s.path, x, z), d = Math.hypot(x - px, z - pz), over = d - s.walk;
    if (over < best) { best = over; out = [px + ((x - px) / d) * s.walk, pz + ((z - pz) / d) * s.walk]; }
  }
  return out;
}

const PAINT = '#f3f0e6', STONE = '#cdbfa4';

/** Sandstone kerbs, lane paint, the zebra crossing and backyard pools. */
export function* streetworks(on: (x: number, z: number) => Mesher, sec: Section): Job {
  const first = sec === TOWN;
  /** A length of kerb along the road's edge: both ends, and which way the footpath is. */
  const kerbs: { a: P2; b: P2; n: P2 }[] = [];
  for (const r of sec.roads)
    for (let i = 0; i < r.p.length; i++) {
      yield;
      const [ax, az] = r.p[i], [bx, bz] = r.p[(i + 1) % r.p.length];
      const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.7));
      if (l < 0.05) continue;
      const cut = Array.from({ length: n + 1 }, (_, k) => k / n), where = (t: number) => {
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t, px = (-(bz - az) / l) * 0.4, pz = ((bx - ax) / l) * 0.4;
        return (roadAt(x + px, z + pz) ? 1 : 0) + (roadAt(x - px, z - pz) ? 2 : 0);
      };
      // Where a kerb runs into a side street, find the corner instead of overshooting it.
      for (let k = n; k > 0; k--) {
        let a = cut[k - 1], b = cut[k];
        const from = where(a + 1e-4);
        if (from === where(b - 1e-4)) continue;
        for (let q = 0; q < 9; q++) { const t = (a + b) / 2; if (where(t) === from) a = t; else b = t; }
        if (b - cut[k - 1] > 0.02 / l && cut[k] - b > 0.02 / l) cut.splice(k, 0, b);
      }
      for (let k = 0; k + 1 < cut.length; k++) {
        const at = (t: number): P2 => [ax + (bx - ax) * t, az + (bz - az) * t], [mx, mz] = at((cut[k] + cut[k + 1]) / 2), px = -(bz - az) / l, pz = (bx - ax) / l;
        const left = !!roadAt(mx + px * 0.4, mz + pz * 0.4), right = !!roadAt(mx - px * 0.4, mz - pz * 0.4);
        if (left !== right) kerbs.push({ a: at(cut[k]), b: at(cut[k + 1]), n: left ? [-px, -pz] : [px, pz] });
      }
    }
  const ends = new Map<string, { k: number; p: P2 }[]>(), key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
  kerbs.forEach(({ a, b }, k) => { for (const p of [a, b]) { const q = key(...p); ends.set(q, [...(ends.get(q) ?? []), { k, p }]); } });
  /** The kerb that carries on from an end of this one. Where two roads were drawn over each other they can miss by the width of a hand. */
  const mate = (k: number, [x, z]: P2) => {
    let best = 0.5, out: { k: number; p: P2 } | undefined;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const e of ends.get(key(x + i, z + j)) ?? []) {
      const d = Math.hypot(e.p[0] - x, e.p[1] - z);
      if (e.k !== k && d < best) { best = d; out = e; }
    }
    return out;
  };
  for (const [k, { a, b, n }] of kerbs.entries()) {
    if (!(k % 24)) yield;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (first ? Math.hypot(mx, mz) > 134 : owner(mx, mz) !== sec.n || away(sec.path, mx, mz) > sec.paint + 8) continue;
    // Both kerbs at a corner meet on the line that halves it.
    const end = (p: P2) => {
      const o = mate(k, p), q = o && kerbs[o.k].n, dot = q ? n[0] * q[0] + n[1] * q[1] : -1;
      if (!o || !q || dot < -0.6) return { p, out: [p[0] + n[0] * 0.26, p[1] + n[1] * 0.26] as P2, open: true };
      const j: P2 = [(p[0] + o.p[0]) / 2, (p[1] + o.p[1]) / 2], s = 0.26 / (1 + dot);
      return { p: j, out: [j[0] + (n[0] + q[0]) * s, j[1] + (n[1] + q[1]) * s] as P2, open: false };
    };
    const A = end(a), B = end(b), m = on(mx, mz), P = ([x, z]: P2, y: number): V3 => [x, drawn(x, z) + y, z], ahead = (b[0] - a[0]) * n[1] - (b[1] - a[1]) * n[0] < 0;
    const col = (Math.floor(mx * 0.6) + Math.floor(mz * 0.6)) % 3 ? STONE : '#c4b498', top = col === STONE ? 0.12 : 0.128, face = (q: V3[]) => m.poly(ahead ? q : q.reverse(), col, M.RENDER);
    face([P(A.p, top), P(B.p, top), P(B.out, top), P(A.out, top)]);
    face([P(A.p, -0.05), P(B.p, -0.05), P(B.p, top), P(A.p, top)]);
    face([P(A.out, top), P(B.out, top), P(B.out, -0.05), P(A.out, -0.05)]);
    if (A.open) face([P(A.out, -0.05), P(A.p, -0.05), P(A.p, top), P(A.out, top)]);
    if (B.open) face([P(B.p, -0.05), P(B.out, -0.05), P(B.out, top), P(B.p, top)]);
  }
  yield;
  for (const [ax, az, bx, bz, w, c] of sec.slabs) strip(on(ax, az), ax, az, bx, bz, w, c, M.RENDER, 0.022);
  // A bicycle painted in each lane, standing upright to whoever rides up to it.
  for (const [x, z, way] of sec.bikes) {
    yield;
    const m = on(x, z), c = Math.cos(way), s = Math.sin(way), at = (u: number, v: number): [number, number] => [x + v * c - u * s, z + v * s + u * c];
    const bar = (a: [number, number], b: [number, number], w = 0.09) => strip(m, ...at(...a), ...at(...b), w, PAINT, M.MARK, 0.034);
    for (const u of [-0.36, 0.36]) for (let k = 0; k < 10; k++) bar([u + Math.cos(k * 0.628) * 0.24, -0.4 + Math.sin(k * 0.628) * 0.44], [u + Math.cos((k + 1) * 0.628) * 0.24, -0.4 + Math.sin((k + 1) * 0.628) * 0.44]);
    bar([-0.36, -0.4], [-0.16, 0.42]); bar([-0.16, 0.42], [0.22, 0.42]); bar([0.36, -0.4], [0.2, 0.72]); bar([0, -0.4], [0.22, 0.42]); bar([-0.36, -0.4], [0, -0.4]); bar([0, -0.4], [-0.2, 0.6]);
    bar([0.08, 0.76], [0.3, 0.72], 0.13); bar([-0.3, 0.62], [-0.08, 0.62], 0.13);
  }
  for (const [x, z, way] of sec.arrows) {
    const m = on(x, z), c = Math.cos(way), s = Math.sin(way), at = (u: number, v: number): [number, number] => [x + v * c - u * s, z + v * s + u * c];
    strip(m, ...at(0, -1.7), ...at(0, 0.5), 0.16, PAINT, M.MARK, 0.034);
    lay(m, [at(-0.36, 0.45), at(0, 1.8), at(0.36, 0.45)], PAINT, M.MARK, 0.04);
  }
  // Beds that step out from the kerb on each corner of the crossing, inside a sandstone edge.
  for (const { p } of sec.beds) {
    yield;
    const m = on(...p[0]), y = Math.max(...p.map(([x, z]) => ground(x, z))), cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length;
    const ring = (inset: number, h: number) => p.map(([x, z]): V3 => { const l = Math.hypot(cx - x, cz - z); return [x + ((cx - x) / l) * inset, y + h, z + ((cz - z) / l) * inset]; });
    const low = ring(0, -0.4), rim = ring(0, 0.17), lip = ring(0.24, 0.17);
    m.poly(ring(0.22, 0.12), '#7d6a54', M.RENDER);
    p.forEach((_, i) => { const k = (i + 1) % p.length; m.poly([low[i], low[k], rim[k], rim[i]], STONE, M.RENDER); m.poly([rim[i], rim[k], lip[k], lip[i]], '#dccfb4', M.RENDER); });
  }
  if (first) crossing(on(1, -25));
}

/** The markings on the first part of town's streets, and its backyard pools. */
function crossing(m: Mesher) {
  // Darling Street's centre line: a three-metre dash every twelve, solid on the run up to the crossing.
  const mid = (x: number) => {
    const i = Math.max(1, CENTRE.findIndex(([q]) => q > x)), [ax, az] = CENTRE[i - 1], [bx, bz] = CENTRE[i];
    return az + ((bz - az) * (x - ax)) / (bx - ax);
  };
  const line = (x0: number, x1: number) => strip(m, x0, mid(x0), x1, mid(x1), 0.14, PAINT, M.MARK, 0.034);
  for (let x = -27; x > -116; x -= 12.1) line(x, x + 3);
  for (let x = 20.5; x < 115; x += 11.8) line(x, x + 2.9);
  line(-14.5, 3.9); line(13.2, 16.8);
  // Seven zebra bars run along the street.
  const { x0, x1, z0, z1 } = ZEBRA;
  for (let k = 0; k < 7; k++) strip(m, 6.9, -29.32 + k * 1.193, 10.6, -29.44 + k * 1.193, 0.62, PAINT, M.MARK);
  // Piano keys, long and short, on the ramps either side.
  for (const [x, way] of [[x0, 1], [x1, -1]]) {
    strip(m, x, z0 + 0.4, x, z1 - 0.2, 0.2, PAINT, M.MARK, 0.036);
    for (let z = z0 + 0.6, k = 0; z < z1 - 0.2; z += 0.52, k++) strip(m, x, z, x + way * (k % 2 ? 0.8 : 1.55), z - 0.03, 0.24, PAINT, M.MARK, 0.036);
  }
  // Give-way lines at the side streets.
  for (const [ax, az, bx, bz] of [[-46.2, -16.4, -42.4, -16.6], [18.7, 23.4, 18.9, 27]]) strip(m, ax, az, bx, bz, 0.2, PAINT, M.MARK);
  // The double line that bends round into Queens Place.
  for (const o of [0, 0.24]) { strip(m, -86.1 + o, -34.8 - o, -83.45 + o, -32.1, 0.1, PAINT, M.MARK); strip(m, -83.45 + o, -32.1, -83.5 + o, -28.7, 0.1, PAINT, M.MARK); }
  for (const p of POOLS) {
    const y = Math.max(...p.p.map(([x, z]) => ground(x, z))) + 0.12;
    m.poly([...p.p].reverse().map(([x, z]): V3 => [x, y, z]), p.c, M.WATER);
    p.p.forEach(([ax, az], i) => {
      const [bx, bz] = p.p[(i + 1) % p.p.length];
      strip(m, ax, az, bx, bz, 0.7, '#e2d4b8', M.RENDER, 0.16);
    });
  }
}
