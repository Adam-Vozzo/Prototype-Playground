import * as T from 'three';
import { MeshBVH, type ExtendedTriangle, SAH } from 'three-mesh-bvh';
import type { Entity, SurfaceName, V3 } from './types';
import { SURFACES, surfaceNames } from './surfaces';
import { feeler } from './feeler';

export const GROUND_Y = 0.64; // steepest walkable normal, about 50 degrees

export interface RayHit {
  point: V3;
  normal: V3;
  distance: number;
  surface: SurfaceName;
  mover: Mover | null;
  /** Met from behind: the ray began inside whatever this is the skin of. */
  behind: boolean;
}
export interface MoveResult {
  grounded: boolean;
  /** Ground normal; (0,1,0) when airborne. */
  ground: V3;
  surface: SurfaceName;
  mover: Mover | null;
  /** Flattest wall touched, or null. */
  wall: V3 | null;
  wallSurface: SurfaceName;
  ceiling: boolean;
}
export interface GroundHit {
  y: number;
  normal: V3;
  surface: SurfaceName;
  mover: Mover | null;
}
export interface MoveOptions {
  /** Climb steps up to this height without jumping. */
  step?: number;
  /** Stick to ground this far below when walking off a crest. */
  snap?: number;
  ignore?: Mover;
}

/** Something you can hold, stand on or swing round: a stuck pin, a rail, a pole. */
export interface Bar {
  a: V3;
  b: V3;
  kind: 'pin' | 'pole' | 'rail' | 'cable';
  owner: Entity | null;
  /** How far it bends under weight, metres. The pin entity reads `load` to draw it. */
  load: number;
  /** A ladder and no pole: one stays on the side it is climbed from, with hands and feet on what goes across. */
  rung?: Rung;
}
export interface Rung {
  /** Level, out of the wall it is on, towards whoever climbs it. */
  face: [number, number, number];
  /** Metres along the bar from `a` to the first of them, between two, and across. */
  first: number;
  every: number;
  wide: number;
}

/** A box (optionally turned around Y) that does something to what is inside. */
export interface Zone {
  kind: 'water' | 'updraft' | 'shelter' | 'shade' | 'hurt' | 'trigger' | 'wind' | 'cold' | 'air';
  box: T.Box3;
  /** Water: surface is box.max.y. Updraft: m/s^2 up. Hurt: damage per second. Cold: 0..1, how stiff thread gets. Air: breath, under water. */
  force?: number;
  id?: string;
  /** Turned on or off by switches. */
  on?: boolean;
  /** Water: what the world looks like with your eyes under it. */
  color?: number;
  /** Water: how clear it is to look through, 0..1. In clear water things near the eye keep their own colours, and it is the room's haze that hides the far ones. */
  clear?: number;
  /** Wind, water: which way it goes and how fast, m/s. Plain numbers, because a zone may come from the worker. */
  way?: [number, number, number];
  /** Water: what has been dissolved in it. Left out, animals go by `color`. */
  dye?: 'red' | 'blue' | 'yellow';
}

/** A solid that moves: lifts, bells, doors. Move `node`, and call nothing: solids.tick() does the rest. */
export class Mover {
  node: T.Object3D;
  bvh: MeshBVH;
  matrix = new T.Matrix4();
  inverse = new T.Matrix4();
  private previous = new T.Matrix4();
  private dt = 1 / 60;
  /** World bounds, for a quick reject. */
  bounds = new T.Box3();
  private local = new T.Box3();
  solid = true;
  /** Stops bodies like any other, but the camera looks through it: a big glass. */
  clear = false;
  owner: Entity | null = null;
  surface: Uint8Array;

  /** `geo` needs positions in the node's local space. Scale must be 1. */
  constructor(node: T.Object3D, geo: T.BufferGeometry, surface: SurfaceName = 'metal') {
    this.node = node;
    const g = new T.BufferGeometry();
    g.setAttribute('position', geo.getAttribute('position').clone());
    if (geo.index) g.setIndex(geo.index.clone());
    else g.setIndex([...Array(g.getAttribute('position').count).keys()]);
    this.surface = new Uint8Array(g.getAttribute('position').count).fill(surfaceNames.indexOf(surface));
    const own = geo.getAttribute('surf');
    if (own) for (let i = 0; i < own.count; i++) this.surface[i] = own.getX(i);
    this.bvh = new MeshBVH(g);
    this.bvh.getBoundingBox(this.local);
    this.read();
    this.previous.copy(this.matrix);
  }
  private read() {
    this.node.updateWorldMatrix(true, false);
    this.matrix.copy(this.node.matrixWorld);
    this.inverse.copy(this.matrix).invert();
    this.bounds.copy(this.local).applyMatrix4(this.matrix);
  }
  tick(dt: number) {
    this.previous.copy(this.matrix);
    this.dt = Math.max(dt, 1e-4);
    this.read();
    // Further in one step than anything travels: it has been put somewhere, or its pose has jumped. Whoever stood on it isn't taken along, nor thrown.
    this.local.getCenter(tmpA).applyMatrix4(this.previous);
    if (this.local.getCenter(tmpB).applyMatrix4(this.matrix).distanceTo(tmpA) > FASTEST * this.dt) this.previous.copy(this.matrix);
  }
  /** Is this point inside its box? The box, not the skin: near enough for telling whose hide a line starts or ends under. */
  holds(p: V3): boolean {
    return this.local.distanceToPoint(tmpA.copy(p).applyMatrix4(this.inverse)) < 0.01;
  }
  /** How fast the point of the solid now at `p` is moving. */
  velocityAt(p: V3, out: V3): V3 {
    const was = tmpA.copy(p).applyMatrix4(this.inverse).applyMatrix4(this.previous);
    return out.copy(p).sub(was).divideScalar(this.dt);
  }
  /** Did a point that went from `a` to `b` this tick come through its skin, however much of that was the solid's own doing? */
  crossed(a: V3, b: V3): boolean {
    const from = tmpA.copy(a).applyMatrix4(tmpM.copy(this.previous).invert()),
      way = tmpB.copy(b).applyMatrix4(this.inverse).sub(from),
      far = way.length();
    if (far < 1e-5) return false;
    ray.origin.copy(from);
    ray.direction.copy(way.divideScalar(far));
    return !!this.bvh.raycastFirst(ray, T.DoubleSide, 0, far);
  }
  /** Take a point that was resting on the solid before this tick to where that spot is now. */
  carry(p: V3): V3 {
    return p.applyMatrix4(tmpM.copy(this.previous).invert()).applyMatrix4(this.matrix);
  }
  /** Turn of the solid around Y since last tick, radians. */
  yawStep(): number {
    const a = this.matrix.elements,
      b = this.previous.elements;
    return Math.atan2(a[8], a[10]) - Math.atan2(b[8], b[10]);
  }
}

/** Metres a second. The quickest thing that carries anybody, a boss in a charge, does under thirty. */
const FASTEST = 45;
const tmpM = new T.Matrix4(),
  tmpA = new T.Vector3(),
  tmpB = new T.Vector3(),
  onTri = new T.Vector3(),
  onSeg = new T.Vector3();
const seg = new T.Line3(),
  box = new T.Box3(),
  ray = new T.Ray();
const up = new T.Vector3(0, 1, 0);

interface Deepest {
  depth: number;
  normal: V3;
  surface: number;
  mover: Mover | null;
}

/** Everything in one place that never moves: a whole area, or one room of the world. */
export interface Chunk {
  /** `position`, `index` and `surf` (surface index per vertex), in the world's own space. */
  geometry: T.BufferGeometry;
  bvh: MeshBVH;
  surf: Uint8Array;
  bounds: T.Box3;
  /** Is there anything in it that hurts to touch? Worked out when somebody first asks. */
  sharp?: boolean;
}
/** `ready`: the tree, when a worker has already built it. */
export function makeChunk(geometry: T.BufferGeometry, ready?: MeshBVH): Chunk | null {
  // Nothing solid at all has no tree.
  if (!ready && !geometry.getAttribute('position')?.count) return null;
  // Slower to build and much quicker to ask: the light of a big room asks half a million times.
  const bvh = ready ?? new MeshBVH(geometry, { strategy: SAH, targetLeafSize: 5 }),
    bounds = bvh.getBoundingBox(new T.Box3());
  return { geometry, bvh, surf: geometry.getAttribute('surf').array as Uint8Array, bounds };
}

/** An upright side that bodies can't pass, in the world's own space, except through its holes. */
export interface Pane {
  /** Which way it faces: along x or along z, and with which sign it pushes. */
  axis: 0 | 2;
  inward: 1 | -1;
  at: number;
  /** How far behind it somebody is still pushed back. Further out is none of its business. */
  thick: number;
  u: [number, number];
  v: [number, number];
  holes: [u0: number, u1: number, v0: number, v1: number][];
}
function held(p: Pane, pos: V3, r: number, h: number, best: Deepest) {
  const off = ((p.axis === 0 ? pos.x : pos.z) - p.at) * p.inward;
  if (off >= r || off < -p.thick) return;
  const u = p.axis === 0 ? pos.z : pos.x,
    v = pos.y + h / 2;
  if (u < p.u[0] || u > p.u[1] || v < p.v[0] || v > p.v[1]) return;
  let depth = r - off,
    side = 0;
  for (const [u0, u1, v0, v1] of p.holes) {
    if (v < v0 || v > v1) continue;
    if (u >= u0 && u <= u1) return;
    // Just beside a doorway the short way out is back into it.
    const miss = u < u0 ? u0 - u : u1 - u;
    if (Math.abs(miss) < depth) {
      depth = Math.abs(miss);
      side = Math.sign(miss);
    }
  }
  if (depth <= best.depth) return;
  best.depth = depth;
  best.surface = 0;
  best.mover = null;
  if (side) best.normal.set(p.axis === 0 ? 0 : side, 0, p.axis === 0 ? side : 0);
  else best.normal.set(p.axis === 0 ? p.inward : 0, 0, p.axis === 0 ? 0 : p.inward);
}

export class Solids {
  /** While true, queries see only what doesn't walk about: for maps, which outlive the animal that stood there. */
  still = false;
  chunks: Chunk[] = [];
  /** Stops bodies and nothing else: light, eyes, thread and the camera go through (world/hull.ts). */
  panes: Pane[] = [];
  movers: Mover[] = [];
  bars = new Set<Bar>();
  zones: Zone[] = [];
  /** The first of the fixed solids; null while a place is still being put together. */
  get geometry(): T.BufferGeometry | null {
    return this.chunks[0]?.geometry ?? null;
  }

  /** An area that is loaded whole: this is all of it. */
  setStatic(geo: T.BufferGeometry) {
    for (const c of this.chunks) c.geometry.dispose();
    const c = makeChunk(geo);
    this.chunks = c ? [c] : [];
  }
  addChunk(c: Chunk) {
    this.chunks.push(c);
    return c;
  }
  removeChunk(c: Chunk) {
    this.chunks = this.chunks.filter((o) => o !== c);
    c.geometry.dispose();
  }
  clear() {
    for (const c of this.chunks) c.geometry.dispose();
    this.chunks = [];
    this.panes = [];
    this.movers = [];
    this.bars.clear();
    this.zones = [];
  }
  addMover(m: Mover) {
    this.movers.push(m);
    return m;
  }
  removeMover(m: Mover) {
    this.movers = this.movers.filter((o) => o !== m);
  }
  tick(dt: number) {
    // Whoever goes for good while their room is awake takes their back and their string along. They were handed out by the room, but are in use here, and nobody
    // would find an invisible hill afterwards.
    if (this.movers.some((m) => m.owner?.gone)) this.movers = this.movers.filter((m) => !m.owner?.gone);
    for (const b of this.bars) if (b.owner?.gone) this.bars.delete(b);
    for (const m of this.movers) m.tick(dt);
  }

  private deepest(bvh: MeshBVH, a: V3, b: V3, r: number, surf: Uint8Array, best: Deepest, mover: Mover | null) {
    seg.start.copy(a);
    seg.end.copy(b);
    box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByScalar(r);
    const index = bvh.geometry.index!;
    bvh.shapecast({
      intersectsBounds: (cell) => cell.intersectsBox(box),
      intersectsTriangle: (tri: ExtendedTriangle, i: number) => {
        const d = tri.closestPointToSegment(seg, onTri, onSeg);
        const depth = r - d;
        if (depth <= best.depth) return;
        const n = tmpB.copy(onSeg).sub(onTri);
        if (d < 1e-5) tri.getNormal(n);
        else n.divideScalar(d);
        best.depth = depth;
        best.normal.copy(n);
        best.surface = surf[index.getX(i * 3)];
        best.mover = mover;
      },
    });
  }

  private best: Deepest = { depth: 0, normal: new T.Vector3(), surface: 0, mover: null };
  /** Push a capsule out of everything, deepest contact first. Moves `pos`. False if there is no room for it. */
  private resolve(pos: V3, r: number, h: number, out: MoveResult | null, ignore?: Mover): boolean {
    const a = new T.Vector3(),
      b = new T.Vector3(),
      la = new T.Vector3(),
      lb = new T.Vector3();
    const best = this.best;
    for (let k = 0; k < 6; k++) {
      best.depth = 1e-4;
      best.mover = null;
      let hit = false;
      a.set(pos.x, pos.y + r, pos.z);
      b.set(pos.x, pos.y + Math.max(r, h - r), pos.z);
      reachBox.makeEmpty().expandByPoint(a).expandByPoint(b).expandByScalar(r);
      for (const c of this.chunks) if (c.bounds.intersectsBox(reachBox)) this.deepest(c.bvh, a, b, r, c.surf, best, null);
      for (const p of this.panes) held(p, pos, r, h, best);
      hit = best.depth > 1e-4;
      for (const m of this.movers) {
        if (!m.solid || m === ignore || (this.still && walks(m))) continue;
        if (!m.bounds.intersectsBox(reachBox)) continue;
        const before = best.depth;
        this.deepest(m.bvh, la.copy(a).applyMatrix4(m.inverse), lb.copy(b).applyMatrix4(m.inverse), r, m.surface, best, m);
        if (best.depth > before) {
          best.normal.transformDirection(m.matrix);
          hit = true;
        }
      }
      if (!hit) return true;
      const n = best.normal;
      pos.addScaledVector(n, best.depth);
      if (out) {
        if (n.y > GROUND_Y) {
          if (!out.grounded || n.y > out.ground.y) {
            out.ground.copy(n);
            out.surface = surfaceNames[best.surface];
            out.mover = best.mover;
          }
          out.grounded = true;
        } else if (n.y < -0.5) out.ceiling = true;
        else if (!out.wall || Math.abs(n.y) < Math.abs(out.wall.y)) {
          out.wall = (out.wall ?? new T.Vector3()).copy(n);
          out.wallSurface = surfaceNames[best.surface];
        }
      }
    }
    return best.depth < 0.02; // still being pushed to and fro
  }

  /** Move an upright capsule whose feet are at `pos`, sliding along what it hits. */
  move(pos: V3, delta: V3, r: number, h: number, opts: MoveOptions = {}): MoveResult {
    const res: MoveResult = {
      grounded: false,
      ground: new T.Vector3(0, 1, 0),
      surface: 'stone',
      mover: null,
      wall: null,
      wallSurface: 'stone',
      ceiling: false,
    };
    const len = delta.length();
    const n = Math.max(1, Math.ceil(len / (r * 0.55)));
    const d = tmpC.copy(delta).divideScalar(n).clone();
    for (let i = 0; i < n; i++) {
      const from = pos.clone();
      pos.add(d);
      this.resolve(pos, r, h, res, opts.ignore);
      // Walk up kerbs and stairs: straight at the riser, as winding stairs are met at a slant. Against a side wall or a rail
      // the wall can be the contact that counts, so if that fails and we were held up, try the way we were going.
      const want = Math.hypot(d.x, d.z);
      if (!opts.step || !res.wall || want < 1e-4) continue;
      const rest = Math.max(0, 1 - Math.hypot(pos.x - from.x, pos.z - from.z) / want),
        flat = Math.hypot(res.wall.x, res.wall.z) || 1;
      if (res.wall.x * d.x + res.wall.z * d.z < 0 && this.stepUp(pos, from, d, rest, res.wall.x / flat, res.wall.z / flat, r, h, opts, res)) continue;
      if (rest > 0.25) this.stepUp(pos, from, d, rest, -d.x / want, -d.z / want, r, h, opts, res);
    }
    if (!res.grounded && opts.snap) {
      const g = this.ground(pos, r, 0.05, opts.snap);
      if (g) {
        pos.y = g.y;
        res.grounded = true;
        res.ground.copy(g.normal);
        res.surface = g.surface;
        res.mover = g.mover;
      }
    }
    return res;
  }

  /** Try to stand on whatever is in the way in direction (-nx, -nz). Moves `pos` and says true if there is a step there. */
  private stepUp(pos: V3, from: V3, d: V3, rest: number, nx: number, nz: number, r: number, h: number, opts: MoveOptions, res: MoveResult) {
    const step = opts.step!;
    // From where it touched, up, on by what is left of the step, and far enough for the feelers in ground() to be over
    // the riser, however slowly it is taken.
    const t = pos.clone();
    t.y = from.y + step;
    t.x += d.x * rest - nx * r * 0.24;
    t.z += d.z * rest - nz * r * 0.24;
    this.resolve(t, r, h, null, opts.ignore);
    if ((pos.x - t.x) * nx + (pos.z - t.z) * nz <= r * 0.12) return false;
    const g = this.ground(t, r, 0.02, step + 0.1);
    if (!g || g.y - from.y <= 0.01 || g.y - from.y > step + 0.02 || g.normal.y <= 0.8) return false;
    pos.set(t.x, g.y, t.z);
    res.grounded = true;
    res.ground.copy(g.normal);
    res.surface = g.surface;
    res.mover = g.mover;
    res.wall = null;
    return true;
  }

  /** Walkable ground under a capsule's feet, between `above` and `below` its foot height. */
  ground(pos: V3, r: number, above: number, below: number): GroundHit | null {
    let best: GroundHit | null = null;
    const o = new T.Vector3();
    for (const [x, z] of probes) {
      o.set(pos.x + x * r, pos.y + above, pos.z + z * r);
      const h = this.ray(o, down, above + below);
      if (h && h.normal.y > GROUND_Y && (!best || h.point.y > best.y))
        best = { y: h.point.y, normal: h.normal, surface: h.surface, mover: h.mover };
    }
    return best;
  }

  /** For the light bake: distance to the nearest fixed surface, or -1. Moving solids don't count. `normal` gets its facing. */
  reach(from: V3, dir: V3, far: number, normal?: V3): number {
    ray.origin.copy(from);
    ray.direction.copy(dir);
    let best = -1;
    for (const c of this.chunks) {
      if (this.chunks.length > 1 && !meets(c.bounds, ray, best < 0 ? far : best)) continue;
      const d = feeler(c.bvh, from, dir, best < 0 ? far : best, false, normal);
      if (d < 0) continue;
      best = d;
      if (normal && normal.dot(dir) > 0) normal.negate();
    }
    return best;
  }
  /** The same, for who only wants to know whether anything at all is in the way. */
  shut(from: V3, dir: V3, far: number): boolean {
    ray.origin.copy(from);
    ray.direction.copy(dir);
    for (const c of this.chunks) if ((this.chunks.length < 2 || meets(c.bounds, ray, far)) && feeler(c.bvh, from, dir, far, true) >= 0) return true;
    return false;
  }
  /** First solid along a ray. `dir` must be unit length. */
  ray(from: V3, dir: V3, far: number, ignore?: Mover): RayHit | null {
    let best: RayHit | null = null;
    const cast = (bvh: MeshBVH, surf: Uint8Array, m: Mover | null) => {
      ray.origin.copy(from);
      ray.direction.copy(dir);
      if (m) {
        ray.origin.applyMatrix4(m.inverse);
        ray.direction.transformDirection(m.inverse);
      }
      const hit = bvh.raycastFirst(ray, T.DoubleSide, 0, best ? best.distance : far);
      if (!hit) return;
      const normal = hit.face!.normal.clone();
      const point = hit.point.clone();
      if (m) {
        normal.transformDirection(m.matrix);
        point.applyMatrix4(m.matrix);
      }
      const behind = normal.dot(dir) > 0;
      if (behind) normal.negate();
      best = {
        point,
        normal,
        behind,
        distance: hit.distance,
        surface: surfaceNames[surf[bvh.geometry.index!.getX(hit.faceIndex! * 3)]],
        mover: m,
      };
    };
    ray.origin.copy(from);
    ray.direction.copy(dir);
    for (const c of this.chunks) if (this.chunks.length < 2 || meets(c.bounds, ray, reachOf(best, far))) cast(c.bvh, c.surf, null);
    for (const m of this.movers) {
      if (!m.solid || m === ignore || (this.still && walks(m))) continue;
      ray.origin.copy(from);
      ray.direction.copy(dir);
      if (!meets(m.bounds, ray, reachOf(best, far))) continue;
      cast(m.bvh, m.surface, m);
    }
    return best;
  }
  /**
   * Is this point inside something solid? Solids are only skins: whoever is past one has room and could stand, hold on and climb in there. So look all round,
   * level, as posts are often open at the ends, and upwards at a slant, where one looks out of the belly of a cloth; from inside, every skin is met from
   * behind. Two of the twelve may meet something that is stuck into it, or find the way out at the ends of a drum that lies on its side.
   */
  buried(p: V3): boolean {
    let front = 0;
    for (const dir of round) {
      const h = this.ray(p, dir, 12);
      if (!h?.behind && ++front > 2) return false;
    }
    return true;
  }
  /** Through whose skin did somebody come who went from `a` to `b` this tick? Null: nobody's, 'fixed': of something that never moves. */
  crossed(a: V3, b: V3): Mover | 'fixed' | null {
    const far = a.distanceTo(b);
    if (far > 1e-5) {
      const dir = b.clone().sub(a).divideScalar(far);
      ray.origin.copy(a);
      ray.direction.copy(dir);
      for (const c of this.chunks) if ((this.chunks.length < 2 || meets(c.bounds, ray, far)) && c.bvh.raycastFirst(ray, T.DoubleSide, 0, far)) return 'fixed';
    }
    for (const m of this.movers) if (m.solid && !walks(m) && m.bounds.distanceToPoint(b) < 0.5 && m.crossed(a, b)) return m;
    return null;
  }
  /** Is there one of the sides that only bodies feel (`panes`) between here and there? Coming in through one from outside is free. */
  gated(a: V3, b: V3): boolean {
    for (const p of this.panes) {
      const [ka, kb] = p.axis === 0 ? [a.x, b.x] : [a.z, b.z],
        from = (ka - p.at) * p.inward,
        to = (kb - p.at) * p.inward;
      if (from <= 0 || to >= 0) continue;
      const k = from / (from - to),
        u = p.axis === 0 ? a.z + (b.z - a.z) * k : a.x + (b.x - a.x) * k,
        v = a.y + (b.y - a.y) * k;
      if (u < p.u[0] || u > p.u[1] || v < p.v[0] || v > p.v[1]) continue;
      if (!p.holes.some(([u0, u1, v0, v1]) => u >= u0 && u <= u1 && v >= v0 && v <= v1)) return true;
    }
    return false;
  }
  /** Ropes and rails are often tied to the middle of a post. The nearest place along one to `k` (metres from `a`) that is out in the open, with `room` for a body beside the post. */
  outside(bar: Bar, k: number, room: number): number | null {
    const L = bar.a.distanceTo(bar.b),
      at = (s: number) => spot.lerpVectors(bar.a, bar.b, L ? s / L : 0);
    if (!this.buried(at(k))) return k;
    for (let off = 0.1; off < Math.min(L, 2); off += 0.1)
      for (const s of [k + off, k - off]) if (s >= 0 && s <= L && !this.buried(at(s))) return Math.min(L, Math.max(0, s + Math.sign(s - k) * room));
    return null;
  }
  /** Distance from a point to the nearest solid, or `far` if nothing is that close. */
  distance(p: V3, far: number): number {
    let best = far;
    const q = tmpA,
      hit = nearest;
    for (const c of this.chunks) if (c.bounds.distanceToPoint(p) < best && c.bvh.closestPointToPoint(p, hit, 0, best)) best = Math.min(best, hit.distance);
    for (const m of this.movers) {
      if (!m.solid || m.bounds.distanceToPoint(p) >= best) continue;
      if (m.bvh.closestPointToPoint(q.copy(p).applyMatrix4(m.inverse), hit, 0, best)) best = Math.min(best, hit.distance);
    }
    return best;
  }
  /** How far a ball of radius `r` can go along `dir` (unit) before it touches something, up to `far`. For the camera. */
  sweep(from: V3, dir: V3, far: number, r: number): number {
    let best = far;
    const o = new T.Vector3(),
      d = new T.Vector3(),
      p = new T.Vector3(),
      end = new T.Vector3();
    const cast = (bvh: MeshBVH) => {
      seg.start.copy(o);
      seg.end.copy(end.copy(o).addScaledVector(d, best));
      box.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end).expandByScalar(r);
      bvh.shapecast({
        intersectsBounds: (cell) => cell.intersectsBox(box),
        intersectsTriangle: (tri: ExtendedTriangle) => {
          if (tri.closestPointToSegment(seg, onTri, onSeg) >= r) return;
          // Step by the free distance until the ball rests on this triangle.
          let t = 0;
          for (let i = 0; i < 32 && t < best; i++) {
            tri.closestPointToPoint(p.copy(o).addScaledVector(d, t), onTri);
            const free = p.distanceTo(onTri) - r;
            if (free < 0.002) {
              // Already touching at the start and leaving it: not in the way.
              if (t < 0.002 && onSeg.copy(p).sub(onTri).dot(d) > 0) return;
              break;
            }
            t += free;
          }
          best = Math.min(best, t);
        },
      });
    };
    o.copy(from);
    d.copy(dir);
    reachBox.makeEmpty().expandByPoint(from).expandByPoint(end.copy(from).addScaledVector(dir, far)).expandByScalar(r);
    for (const c of this.chunks) if (c.bounds.intersectsBox(reachBox)) cast(c.bvh);
    for (const m of this.movers) {
      if (!m.solid || m.clear || !m.bounds.intersectsBox(reachBox)) continue;
      o.copy(from).applyMatrix4(m.inverse);
      d.copy(dir).transformDirection(m.inverse);
      cast(m.bvh);
    }
    return best;
  }
  /** Can `a` see `b`? */
  sight(a: V3, b: V3): boolean {
    const d = b.clone().sub(a),
      len = d.length();
    if (len < 1e-3) return true;
    const far = len - 0.05,
      hit = this.ray(a, d.divideScalar(len), far);
    if (!hit) return true;
    // Nobody's own hide is in the way of their eyes, nor of anybody looking for their middle.
    const { mover } = hit;
    return !!mover && (walks(mover) || !!mover.owner?.tags.has('npc')) && (mover.holds(a) || mover.holds(b)) && !this.ray(a, d, far, mover);
  }
  /** Is there room for a capsule here? */
  fits(pos: V3, r: number, h: number): boolean {
    const p = pos.clone();
    return this.resolve(p, r * 0.96, h, null) && p.distanceToSquared(pos) < 0.0025;
  }
  /** Move a ball at `p` off whatever it touches. */
  nudge(p: V3, r: number) {
    p.y -= r;
    this.resolve(p, r, 2 * r, null);
    p.y += r;
  }
  /** Is there anything fixed within `r` of a point that hurts to touch or to be in? */
  harm(p: V3, r: number): boolean {
    for (const z of this.zones) if (z.kind === 'hurt' && z.on !== false && z.box.distanceToPoint(p) < r) return true;
    for (const c of this.chunks) {
      if (!(c.sharp ??= c.surf.some((s) => SURFACES[surfaceNames[s]]?.hurt)) || c.bounds.distanceToPoint(p) > r) continue;
      const index = c.geometry.index!;
      if (
        c.bvh.shapecast({
          intersectsBounds: (cell) => cell.distanceToPoint(p) < r,
          intersectsTriangle: (tri: ExtendedTriangle, i: number) => !!SURFACES[surfaceNames[c.surf[index.getX(i * 3)]]]?.hurt && tri.closestPointToPoint(p, onTri).distanceTo(p) < r,
        })
      )
        return true;
    }
    return false;
  }
  /** Zones of a kind containing a point. */
  zone(kind: Zone['kind'], p: V3): Zone | null {
    for (const z of this.zones) if (z.kind === kind && z.on !== false && z.box.containsPoint(p)) return z;
    return null;
  }
  /** Closest point on any bar to `p`, within `r`. */
  nearBar(p: V3, r: number, skip?: Bar | null): { bar: Bar; at: V3; t: number; d: number } | null {
    let best: { bar: Bar; at: V3; t: number; d: number } | null = null;
    for (const bar of this.bars) {
      if (bar === skip) continue;
      const ab = tmpB.copy(bar.b).sub(bar.a);
      const t = Math.min(1, Math.max(0, tmpA.copy(p).sub(bar.a).dot(ab) / Math.max(1e-6, ab.lengthSq())));
      const at = bar.a.clone().addScaledVector(ab, t),
        d = at.distanceTo(p);
      if (d < r && (!best || d < best.d)) best = { bar, at, t, d };
    }
    return best;
  }
}
const tmpC = new T.Vector3(),
  spot = new T.Vector3(),
  reachBox = new T.Box3();
const reachOf = (hit: RayHit | null, far: number) => (hit ? hit.distance : far);
/** Does the ray touch the box before it has gone `far`? */
function meets(b: T.Box3, r: T.Ray, far: number): boolean {
  let lo = 0,
    hi = far;
  for (const k of AXES) {
    const o = r.origin[k],
      v = r.direction[k];
    if (Math.abs(v) < 1e-9) {
      if (o < b.min[k] || o > b.max[k]) return false;
      continue;
    }
    const s = (b.min[k] - o) / v,
      t = (b.max[k] - o) / v;
    lo = Math.max(lo, Math.min(s, t));
    hi = Math.min(hi, Math.max(s, t));
    if (lo > hi + 1e-6) return false;
  }
  return true;
}
const AXES = ['x', 'y', 'z'] as const;
const nearest = { point: new T.Vector3(), distance: 0, faceIndex: 0 };
const down = up.clone().negate();
// Four feelers near the rim: turned 45 degrees they would miss a step met square on, so there are eight.
const probes = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4) * 0.8, Math.cos((i * Math.PI) / 4) * 0.8])];
/** Eight ways round, level, and none of them quite along a wall, and four up at a slant. */
const round = Array.from({ length: 12 }, (_, i) => new T.Vector3(Math.sin((i * Math.PI) / (i < 8 ? 4 : 2) + 0.13), i < 8 ? 0 : 1.2, Math.cos((i * Math.PI) / (i < 8 ? 4 : 2) + 0.13)).normalize());
const walks = (m: Mover) => !!m.owner?.tags.has('creature');
