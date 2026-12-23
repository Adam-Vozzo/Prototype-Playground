import * as THREE from 'three';
import { Mesher, type V3 } from './mesher';
import { M } from './shaders';
import { SEAM, TOWN, type Job, type P2, type Section, type Survey } from './section';
import { CENTRE, POOLS, ZEBRA } from './town';

type Road = { name: string; p: P2[] };
const FIRST = TOWN.survey.ground, BASE = FIRST.cm[(FIRST.cm.length - 1) / 2];
/** What has been put down so far. The first part of town is always there; `join` adds the rest. */
export const joined: Section[] = [TOWN];
/** The parts you can walk about in: a section counts once it's painted. */
export const walked: Section[] = [TOWN];
let roads: Road[] = TOWN.roads;

/** Back to the first part of town alone. */
export function clear() {
  joined.length = walked.length = 1;
  roads = TOWN.roads;
}
/** Adds a section's streets and slopes to the town. Its roads take over west of the seam. */
export function join(s: Section) {
  if (joined.includes(s)) return;
  joined.push(s);
  const cut = (p: P2[]) => p.flatMap((a, i): P2[] => {
    const b = p[(i + 1) % p.length], out: P2[] = a[0] >= SEAM ? [a] : [];
    if (a[0] >= SEAM !== b[0] >= SEAM) out.push([SEAM, a[1] + ((b[1] - a[1]) * (SEAM - a[0])) / (b[0] - a[0])]);
    return out;
  });
  roads = [...TOWN.roads.map((r) => ({ name: r.name, p: cut(r.p) })), ...joined.slice(1).flatMap((q) => q.roads)];
}

/** The bare hill, in metres relative to number 200, from the LiDAR grid through a quadratic B-spline. */
export function land(x: number, z: number): number {
  let G: Survey['ground'] = FIRST;
  if (x < -148) for (let i = 1; i < joined.length; i++) G = joined[i].survey.ground;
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
  for (let i = 1; i < joined.length; i++) for (const d of joined[i].decks) {
    if (!inside(d.p, x, z)) continue;
    let best = Infinity, up = 0;
    for (let k = 0; k + 1 < d.line.length; k++) {
      const [ax, az, a] = d.line[k], [bx, bz, b] = d.line[k + 1], ux = bx - ax, uz = bz - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), q = Math.hypot(x - ax - ux * t, z - az - uz * t);
      if (q < best) { best = q; up = a + (b - a) * t; }
    }
    return up;
  }
  return 0;
}
/** What you stand on: the hill, or the footpath built up over it. */
export const ground = (x: number, z: number): number => land(x, z) + (joined.length > 1 && x < -90 ? rise(x, z) : 0);

export function inside(p: [number, number][], x: number, z: number) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}
export const roadAt = (x: number, z: number) => roads.find((r) => inside(r.p, x, z));

/** Nearest place to stand something `room` metres clear of every carriageway, and wherever else `taken` says no. */
export function verge(x: number, z: number, room: number, taken: (x: number, z: number) => unknown = () => false): [number, number] {
  const clear = (u: number, v: number) => !roadAt(u, v) && !taken(u, v) && Array.from({ length: 8 }, (_, i) => i * 0.785).every((a) => !roadAt(u + Math.cos(a) * room, v + Math.sin(a) * room));
  for (let r = 0; r < 12; r += 0.25) for (let i = 0; i < (r ? 24 : 1); i++) {
    const u = x + Math.cos(i * 0.2618) * r, v = z + Math.sin(i * 0.2618) * r;
    if (clear(u, v)) return [u, v];
  }
  return [x, z];
}

export const SPAN = 280;

/** The middle of the square of ground that a section's mask covers. */
export const middle = (s: Section): P2 => (s === TOWN ? [0, 0] : [SEAM + 5 - SPAN / 2, -50]);

/** Which wash goes where: red is road, green is garden, blue is gravel, black is path. */
export function* groundMask(s: Section): Job<THREE.Texture> {
  const size = 2048;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const k = size / SPAN, [mx, mz] = middle(s), all = s === TOWN ? [TOWN] : joined;
  const shape = (p: ArrayLike<number>) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo((p[i] - mx + SPAN / 2) * k, (p[i + 1] - mz + SPAN / 2) * k);
    g.closePath();
  };
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.filter = 'blur(1.6px)'; // Safari ignores this and gets slightly crisper edges
  g.fillStyle = '#0f0';
  for (const l of s.survey.lots) {
    yield;
    shape(l);
    g.fill();
  }
  for (const q of all) for (const p of q.patches) {
    yield;
    shape(p.p.flat());
    g.fillStyle = p.k === 'gravel' ? '#00f' : p.k === 'grass' ? '#0f0' : '#000';
    g.fill();
  }
  // Shops open straight onto the footpath.
  g.fillStyle = '#000';
  for (const q of all) for (const h of q.houses) if (h.shop || h.awn || (h.special && h.special !== 'watchhouse')) {
    const [ax, az, bx, bz] = h.f, l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * 5, nz = ((bx - ax) / l) * 5;
    shape([ax, az, bx, bz, bx + nx, bz + nz, ax + nx, az + nz]);
    g.fill();
  }
  g.fillStyle = '#f00';
  for (const r of s === TOWN ? TOWN.roads : roads) {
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
const surface = (pos: number[], nor: number[], idx: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
};
const tilt = (x: number, z: number) => new THREE.Vector3(land(x - 1, z) - land(x + 1, z), 2, land(x, z - 1) - land(x, z + 1)).normalize();

/** The first part of town gives up its ground west of the seam. */
export function cede(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position'), i = g.getIndex()!, keep: number[] = [];
  for (let k = 0; k < i.count; k += 3) {
    const t = [i.getX(k), i.getX(k + 1), i.getX(k + 2)];
    if (t.every((v) => p.getX(v) > SEAM - 0.1)) keep.push(...t);
  }
  g.setIndex(keep);
}

/** Ground for a later section: the same lattice carried on past the seam, and the footpaths that stand above it. */
export function* sectionGround(s: Section): Job<THREE.BufferGeometry> {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], id = new Map<string, number>();
  const out = s.paint + 24, x0 = Math.min(...s.path.map((p) => p[0])) - out, z0 = Math.min(...s.path.map((p) => p[1])) - out, z1 = Math.max(96, Math.max(...s.path.map((p) => p[1])) + out);
  const wanted = (x: number, z: number) => away(s.path, x, z) < out || Math.hypot(x, z) < R;
  const at = (i: number, j: number) => {
    const k = `${i},${j}`, was = id.get(k);
    if (was !== undefined) return was;
    const x = -R + i * CELL, z = -R + j * CELL, v = tilt(x, z);
    id.set(k, pos.length / 3);
    pos.push(x, land(x, z), z);
    nor.push(v.x, v.y, v.z);
    return pos.length / 3 - 1;
  };
  for (let i = Math.floor((x0 + R) / CELL); i < Math.round((SEAM + R) / CELL); i++) {
    yield;
    for (let j = Math.floor((z0 + R) / CELL); j <= Math.ceil((z1 + R) / CELL); j++) {
      const x = -R + (i + 0.5) * CELL, z = -R + (j + 0.5) * CELL;
      if (!wanted(x, z)) continue;
      const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
  }
  // Raised footpaths, cut into metre squares so they follow the hill.
  for (const { p } of s.decks) {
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
        const iu = u + (mx - u) * 0.02, iv = v + (mz - v) * 0.02, n = tilt(u, v);
        pos.push(u, ground(iu, iv) + 0.02, v);
        nor.push(n.x, n.y, n.z);
      }
      for (const t of THREE.ShapeUtils.triangulateShape(q.map(([u, v]) => new THREE.Vector2(u, v)), [])) {
        const [a, b, c] = t.map((i) => q[i]), up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
        idx.push(base + t[0], base + t[up ? 1 : 2], base + t[up ? 2 : 1]);
      }
    }
  }
  return surface(pos, nor, idx);
}

export function groundGeometry(): THREE.BufferGeometry {
  const step = CELL, n = Math.ceil((R * 2) / step) + 1;
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], id = new Int32Array(n * n).fill(-1);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = -R + i * step, z = -R + j * step;
      if (Math.hypot(x, z) > R) continue;
      id[j * n + i] = pos.length / 3;
      pos.push(x, ground(x, z), z);
      const v = new THREE.Vector3(ground(x - 1, z) - ground(x + 1, z), 2, ground(x, z - 1) - ground(x, z + 1)).normalize();
      nor.push(v.x, v.y, v.z);
    }
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = id[j * n + i], b = id[j * n + i + 1], c = id[(j + 1) * n + i], d = id[(j + 1) * n + i + 1];
      if (a >= 0 && b >= 0 && c >= 0) idx.push(a, c, b);
      if (b >= 0 && c >= 0 && d >= 0) idx.push(b, c, d);
    }
  return surface(pos, nor, idx);
}

/** Lies a strip on the ground, in short pieces so it follows the slope. */
export function strip(m: Mesher, ax: number, az: number, bx: number, bz: number, w: number, c: string, kind: number, lift = 0.03) {
  const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.5));
  const px = (-(bz - az) / l) * (w / 2), pz = ((bx - ax) / l) * (w / 2);
  const at = (t: number, s: number): V3 => {
    const x = ax + (bx - ax) * t + px * s, z = az + (bz - az) * t + pz * s;
    return [x, ground(x, z) + lift, z];
  };
  for (let i = 0; i < n; i++) m.poly([at(i / n, 1), at((i + 1) / n, 1), at((i + 1) / n, -1), at(i / n, -1)], c, kind);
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
  for (const r of first ? TOWN.roads : roads)
    for (let i = 0; i < r.p.length; i++) {
      yield;
      const [ax, az] = r.p[i], [bx, bz] = r.p[(i + 1) % r.p.length];
      const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.7));
      const cut = Array.from({ length: n + 1 }, (_, k) => k / n), where = (t: number) => {
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t, px = (-(bz - az) / l) * 0.4, pz = ((bx - ax) / l) * 0.4;
        return (roadAt(x + px, z + pz) ? 1 : 0) + (roadAt(x - px, z - pz) ? 2 : 0);
      };
      // Where a kerb runs into a side street, find the corner instead of overshooting it.
      for (let k = n; k > 0; k--) {
        let a = cut[k - 1], b = cut[k];
        const from = where(a + 1e-4);
        if (from === where(b - 1e-4)) continue;
        for (let q = 0; q < 7; q++) { const t = (a + b) / 2; if (where(t) === from) a = t; else b = t; }
        if (b - cut[k - 1] > 0.02 / l && cut[k] - b > 0.02 / l) cut.splice(k, 0, b);
      }
      for (let k = 0; k + 1 < cut.length; k++) {
        const x0 = ax + (bx - ax) * cut[k], z0 = az + (bz - az) * cut[k], x1 = ax + (bx - ax) * cut[k + 1], z1 = az + (bz - az) * cut[k + 1];
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, px = -(bz - az) / l, pz = (bx - ax) / l;
        if (first ? Math.hypot(mx, mz) > 134 : mx > SEAM || away(sec.path, mx, mz) > sec.paint + 8) continue;
        const left = !!roadAt(mx + px * 0.4, mz + pz * 0.4), right = !!roadAt(mx - px * 0.4, mz - pz * 0.4);
        if (left === right) continue;
        const s = left ? -1 : 1; // kerb sits on the side that isn't road
        const P = (x: number, z: number, o: number, y: number): V3 => [x + px * o * s, land(x, z) + y, z + pz * o * s];
        const top = [P(x0, z0, 0, 0.12), P(x1, z1, 0, 0.12), P(x1, z1, 0.26, 0.12), P(x0, z0, 0.26, 0.12)];
        const face = [P(x0, z0, 0, -0.05), P(x1, z1, 0, -0.05), P(x1, z1, 0, 0.12), P(x0, z0, 0, 0.12)];
        const back = [P(x0, z0, 0.26, 0.12), P(x1, z1, 0.26, 0.12), P(x1, z1, 0.26, -0.05), P(x0, z0, 0.26, -0.05)];
        const col = (Math.floor(mx * 0.6) + Math.floor(mz * 0.6)) % 3 ? STONE : '#bfae92';
        for (const q of [top, face, back]) on(mx, mz).poly(s > 0 ? q.reverse() : q, col, M.RENDER);
      }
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
    m.poly([at(-0.36, 0.45), at(0, 1.8), at(0.36, 0.45)].map(([a, b]): V3 => [a, ground(a, b) + 0.036, b]).reverse(), PAINT, M.MARK);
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
