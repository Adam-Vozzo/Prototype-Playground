/**
 * Lint that something shoulders up from below: a furrow with soft sides, for whoever swims in it. Nothing is laid on the floor. The floor itself is taken up again,
 * corner by corner on a fine grid, with its own paint and its own light in every corner, and lifted. Where it isn't lifted it is the floor to the last pixel, so there
 * is no edge to see, and what was dug lies down again by itself.
 */
import * as T from 'three';
import type { V3 } from '../game/types';
import { worldMaterial, type Skin } from '../look/materials';

/** Metres from corner to corner. */
const CELL = 0.17;
const MOST = 2600;
/** What it is dug in. Where there is none of it, whatever there is. */
const LOOSE = 'scenery:lint';

/** Somewhere along whoever is under it. */
export interface Heap {
  at: V3;
  /** How far it is lifted in the middle, and how far out that goes. */
  high: number;
  wide: number;
  /** 0 under it .. 1 lying in it: then it is a hollow with a rim, and no back. */
  open: number;
}
interface Floor {
  y: number;
  nx: number;
  nz: number;
  u: number;
  v: number;
  r: number;
  g: number;
  b: number;
  map: T.Texture;
}
interface Corner extends Floor {
  x: number;
  z: number;
  h: number;
  want: number;
  /** Nobody ploughs evenly. */
  own: number;
  /** Beside it the lint ends, or is another kind: it has to be down there. */
  held: boolean;
  near: boolean;
  lap: number;
  id: number;
  /** West, east, north, south. */
  by: (Corner | null)[] | null;
}

/** The triangles of one floor that one can lie on, by the square metre. */
class Bed {
  private cells = new Map<number, number[]>();
  constructor(private mesh: T.Mesh) {
    const { position } = mesh.geometry.attributes,
      p = position.array,
      index = mesh.geometry.index!.array;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3],
        [ux, uy, uz, vx, vy, vz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]],
        ny = uz * vx - ux * vz,
        l = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx);
      if (!(ny > 0.4 * l)) continue;
      for (let x = Math.floor(Math.min(p[a], p[b], p[c])); x <= Math.max(p[a], p[b], p[c]); x++)
        for (let z = Math.floor(Math.min(p[a + 2], p[b + 2], p[c + 2])); z <= Math.max(p[a + 2], p[b + 2], p[c + 2]); z++) {
          const key = x * 65536 + z,
            list = this.cells.get(key);
          if (list) list.push(i);
          else this.cells.set(key, [i]);
        }
    }
  }
  /** The top of it at a place of the world, not above `most`. */
  at(x: number, z: number, least: number, most: number): Floor | null {
    const [ox, oy, oz] = [12, 13, 14].map((k) => this.mesh.matrixWorld.elements[k]);
    x -= ox;
    z -= oz;
    const list = this.cells.get(Math.floor(x) * 65536 + Math.floor(z));
    if (!list) return null;
    const { position, normal, uv, color } = this.mesh.geometry.attributes,
      p = position.array,
      index = this.mesh.geometry.index!.array;
    let best = -1,
      top = least - oy,
      [s, t] = [0, 0];
    for (const i of list) {
      const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3],
        d = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2]);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((p[b + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b]) * (z - p[c + 2])) / d,
        v = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / d;
      if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      const y = p[a + 1] * u + p[b + 1] * v + p[c + 1] * (1 - u - v);
      if (y > top && y < most - oy) (top = y), (best = i), (s = u), (t = v);
    }
    if (best < 0) return null;
    const [a, b, c] = [index[best], index[best + 1], index[best + 2]],
      of = (q: { array: ArrayLike<number>; itemSize: number }, k: number) => q.array[a * q.itemSize + k] * s + q.array[b * q.itemSize + k] * t + q.array[c * q.itemSize + k] * (1 - s - t),
      up = Math.max(0.3, of(normal, 1));
    return {
      y: top + oy, nx: of(normal, 0) / up, nz: of(normal, 2) / up, u: of(uv, 0), v: of(uv, 1), r: of(color, 0), g: of(color, 1), b: of(color, 2),
      map: (this.mesh.material as T.ShaderMaterial).uniforms.map.value as T.Texture,
    };
  }
}
/** Kept with the floor they are of, and gone with it. */
const beds = new WeakMap<T.BufferGeometry, Bed>();

const soft = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Slow noise, 0..1, the same at a place every time. */
function uneven(x: number, z: number) {
  const roll = (i: number, j: number) => {
      const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    [i, j] = [Math.floor(x), Math.floor(z)],
    [u, v] = [soft(x - i), soft(z - j)];
  return (roll(i, j) * (1 - u) + roll(i + 1, j) * u) * (1 - v) + (roll(i, j + 1) * (1 - u) + roll(i + 1, j + 1) * u) * v;
}

interface Sheet {
  mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  n: number;
  faces: number;
}
export class Ruck {
  private corners = new Map<number, Corner | null>();
  private up = new Set<Corner>();
  private sheets = new Map<T.Texture, Sheet>();
  private lies: Bed[] = [];
  private besides: Bed[] = [];
  private looked = -9;
  private was = -1;
  constructor(
    private scene: T.Object3D,
    private skin: Skin,
  ) {}

  /** `heaps`: who is under it right now, from the nose back. */
  step(time: number, heaps: Heap[]) {
    const dt = this.was < 0 ? 0 : Math.min(2, Math.max(0, time - this.was));
    this.was = time;
    for (const q of this.up) (q.want = 0), (q.near = false);
    for (const heap of heaps) this.press(heap, time);
    if (!this.up.size) return void this.sheets.forEach((s) => (s.mesh.visible = false));
    const rise = 1 - Math.exp(-dt * 12),
      drop = 1 - Math.exp(-dt * 6),
      // Behind it the lint takes its time, and in the end it lies as it lay.
      settle = Math.exp(-dt / 1.7);
    for (const q of this.up) {
      if (q.want > q.h) q.h += (q.want - q.h) * rise;
      else if (q.near) q.h += (q.want - q.h) * drop;
      else q.h = Math.max(q.want, q.h * settle - dt * 0.012);
      if (q.h < 0.0015 && !q.want) (q.h = 0), this.up.delete(q);
    }
    this.draw();
  }

  private press({ at, high, wide, open }: Heap, time: number) {
    if (high < 0.004 && open < 0.05) return;
    if (!this.floor(at.x, at.z, at.y) && time - this.looked > 0.3) this.look(at, time);
    const far = wide * 1.25,
      R = Math.ceil(far / CELL),
      [ci, cj] = [Math.round(at.x / CELL), Math.round(at.z / CELL)];
    for (let i = ci - R; i <= ci + R; i++)
      for (let j = cj - R; j <= cj + R; j++) {
        const d = Math.hypot(i * CELL - at.x, j * CELL - at.z) / wide;
        if (d > 1.25) continue;
        const q = this.corner(i, j, at.y);
        if (!q || q.held) continue;
        const back = d < 1 ? (1 - d * d) ** 2 * high : 0,
          // A rim as far out as it is wide, and between the two a little left lying, or the hollow would have an edge.
          rim = 0.13 * soft((d - 0.25) / 0.42) * soft((1.25 - d) / 0.55) + 0.022 * soft((1.25 - d) / 0.5),
          h = Math.max(back * (1 - open), rim * open) * q.own;
        q.near = true;
        if (h > q.want) q.want = h;
        if (h > 0.002 && this.up.size < MOST) this.up.add(q);
      }
  }

  /* ---------- the floor it is ---------- */

  /** The lint, even where a path is trodden on it: that lies on it like paint, and is buried when somebody comes up through it. */
  private floor(x: number, z: number, y: number) {
    return this.top(this.lies, x, z, y) ?? this.top(this.besides, x, z, y);
  }
  private top(of: Bed[], x: number, z: number, y: number) {
    let best: Floor | null = null;
    for (const bed of of) {
      const f = bed.at(x, z, Math.max(y - 0.8, best?.y ?? -Infinity), y + 0.7);
      if (f) best = f;
    }
    return best;
  }
  private look(at: V3, time: number) {
    this.looked = time;
    const found: T.Mesh[] = [],
      other: T.Mesh[] = [],
      box = new T.Box3();
    this.scene.traverse((o) => {
      if (!(o instanceof T.Mesh) || !o.name.startsWith('scenery:') || !o.geometry.index) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (box.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld).expandByScalar(1).containsPoint(at)) (o.name === LOOSE ? found : other).push(o);
    });
    const known = (list: T.Mesh[]) =>
      list.map((o) => {
        const bed = beds.get(o.geometry) ?? new Bed(o);
        beds.set(o.geometry, bed);
        return bed;
      });
    this.lies = known(found);
    this.besides = this.top(this.lies, at.x, at.z, at.y) ? [] : known(other);
    // What wasn't lint a moment ago may be now.
    for (const [key, q] of this.corners) if (!q || !this.up.has(q)) this.corners.delete(key);
    for (const q of this.up) q.by = null;
  }
  private corner(i: number, j: number, y: number, only = false): Corner | null {
    const key = i * 1048576 + j;
    let q = this.corners.get(key);
    if (q === undefined || (q && !this.up.has(q) && Math.abs(q.y - y) > 0.8)) {
      const [x, z] = [i * CELL, j * CELL],
        f = this.floor(x, z, y);
      q = f && { ...f, x, z, h: 0, want: 0, own: 0.62 + 0.38 * uneven(x * 1.7, z * 1.7) + 0.42 * uneven(x * 3.6 + 9, z * 3.6), held: false, near: false, lap: 0, id: -1, by: null };
      this.corners.set(key, q);
      if (this.corners.size > 9000) for (const [k, c] of this.corners) if (!c || !this.up.has(c)) this.corners.delete(k);
      this.corners.set(key, q);
    }
    if (q && !only && !q.by) {
      const by = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => this.corner(i + a, j + b, q!.y, true));
      q.by = by;
      q.held = by.some((e) => !e || e.map !== q!.map || Math.abs(e.y - q!.y) > 0.4);
    }
    return q;
  }

  /* ---------- how it is drawn ---------- */

  private sheet(map: T.Texture) {
    let s = this.sheets.get(map);
    if (!s) {
      const g = new T.BufferGeometry();
      for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) g.setAttribute(name, new T.BufferAttribute(new Float32Array(MOST * 1.6 * k), k).setUsage(T.DynamicDrawUsage));
      g.setIndex(new T.BufferAttribute(new Uint16Array(MOST * 1.6 * 6), 1).setUsage(T.DynamicDrawUsage));
      const mesh = new T.Mesh(g, worldMaterial(map));
      mesh.name = 'ruck';
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.sheets.set(map, (s = { mesh, n: 0, faces: 0 }));
    }
    return s;
  }
  private draw() {
    for (const s of this.sheets.values()) s.n = s.faces = 0;
    const drawn: Corner[] = [];
    /** Every square with a corner that is up, and its other corners with it, which lie on the floor: that is how it ends. */
    const squares = new Set<number>();
    for (const q of this.up) {
      const [i, j] = [Math.round(q.x / CELL), Math.round(q.z / CELL)];
      for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) squares.add((i + a) * 1048576 + (j + b));
    }
    // From where the light comes about here, but never from straight above: indoors that would leave a back with no side to it, and one has to see it coming.
    const dir = this.skin.uniforms.uKeyDir.value,
      flat = Math.hypot(dir.x, dir.z),
      [lx, lz] = flat > 0.15 ? [(dir.x / flat) * 0.8, (dir.z / flat) * 0.8] : [-0.62, 0.5],
      lit = (x: number, z: number) => (x * lx + 0.6 + z * lz) / Math.hypot(x, 1, z);
    const put = (q: Corner, s: Sheet) => {
      if (q.id >= 0) return q.id;
      const g = s.mesh.geometry.attributes,
        k = s.n++,
        [w, e, n, f] = (q.by ?? this.corner(Math.round(q.x / CELL), Math.round(q.z / CELL), q.y)!.by!).map((c) => c?.h ?? q.h),
        [sx, sz] = [(w - e) / (2 * CELL), (n - f) / (2 * CELL)],
        // Paler on the back of it, deeper in a fold. All of that ends before it does.
        fold = Math.max(-0.2, Math.min(0.5, ((w + e + n + f) / 4 - q.h) * 16)) - 0.1 * soft(q.h / 0.25),
        much = soft(q.h / 0.05),
        turn = Math.max(-0.55, Math.min(0.35, (lit(q.nx + sx * 1.8, q.nz + sz * 1.8) - lit(q.nx, q.nz)) * 1.2)),
        // What lies in the shade of it goes blue, as all lint does.
        shade = (blue: number) => 1 + ((1 + turn * (turn < 0 ? blue : 1)) * (1 - fold * blue) - 1) * much;
      (g.position as T.BufferAttribute).setXYZ(k, q.x, q.y + q.h + (q.h > 0 ? 0.002 : 0), q.z);
      const l = Math.hypot(q.nx + sx, 1, q.nz + sz);
      (g.normal as T.BufferAttribute).setXYZ(k, (q.nx + sx) / l, 1 / l, (q.nz + sz) / l);
      (g.uv as T.BufferAttribute).setXY(k, q.u, q.v);
      (g.color as T.BufferAttribute).setXYZ(k, q.r * shade(1.08), q.g * shade(1.02), q.b * shade(0.82));
      drawn.push(q);
      return (q.id = k);
    };
    for (const sq of squares) {
      const c = [this.corners.get(sq), this.corners.get(sq + 1048576), this.corners.get(sq + 1048577), this.corners.get(sq + 1)];
      if (c.some((q) => !q || q.map !== c[0]!.map)) continue;
      const s = this.sheet(c[0]!.map);
      if (s.n > MOST * 1.6 - 5) continue;
      const [a, b, e, f] = (c as Corner[]).map((q) => put(q, s)),
        index = s.mesh.geometry.index!.array,
        k = s.faces++ * 6,
        [p, q, r, t] = c as Corner[];
      // Folded along the diagonal that bends less.
      index.set(Math.abs(p.h + p.y - r.h - r.y) < Math.abs(q.h + q.y - t.h - t.y) ? [a, e, b, a, f, e] : [a, f, b, b, f, e], k);
    }
    for (const q of drawn) q.id = -1;
    for (const { mesh, n, faces } of this.sheets.values()) {
      mesh.visible = faces > 0;
      if (!faces) continue;
      const g = mesh.geometry;
      for (const a of Object.values(g.attributes) as T.BufferAttribute[]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
      g.index!.clearUpdateRanges();
      g.index!.addUpdateRange(0, faces * 6);
      g.index!.needsUpdate = true;
      g.setDrawRange(0, faces * 6);
    }
  }
  dispose() {
    for (const { mesh } of this.sheets.values()) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.sheets.clear();
    this.corners.clear();
    this.up.clear();
  }
}
