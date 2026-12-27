/**
 * Where animals can go.
 *
 * The collision triangles are sliced into a grid of columns; every up-facing surface with headroom becomes a node, so
 * bridges, cellars and rooftops all get their own floors. Links between nodes (walk, hop, climb) are worked out with
 * rays the first time somebody needs them, and the rest are filled in a few per frame.
 * Searches run on a budget: ask for a Path, keep moving, and it turns 'ready' a frame or three later.
 */
import * as T from 'three';
import type { V3 } from '../game/types';
import { GROUND_Y, type Chunk, type Mover, type Solids } from '../game/solids';
import { surfaceNames } from '../game/surfaces';

/** What a kind of animal can fit through and get over. Metres. */
export interface Body {
  radius: number;
  height: number;
  /** Walks up steps of this height. */
  step: number;
  /** Jumps: how high, how far, and how deep it will let itself fall. */
  up: number;
  across: number;
  drop: number;
  climb: boolean;
  /** Deepest water it will walk into. */
  wade: number;
}
export type LinkKind = 'walk' | 'hop' | 'climb';
export interface Climb {
  foot: V3;
  lip: V3;
  normal: V3;
}
interface Link {
  to: number;
  kind: LinkKind;
  cost: number;
  /** Walk: the tallest single step on the way. Hop: height gained. */
  rise: number;
  across: number;
  climb?: Climb;
}
interface Node {
  x: number;
  y: number;
  z: number;
  column: number;
  head: number;
  depth: number;
  hurts: boolean;
  /** Free space around it at knee height, known once expanded. */
  room: number;
  links: Link[] | null;
  climbs: Link[] | null;
  /** Rises each time somebody gets stuck here, so the next path goes round. */
  worn: number;
}
export interface Waypoint {
  at: V3;
  kind: LinkKind;
  climb?: Climb;
  node: number;
}
export interface Avoid {
  at: V3;
  radius: number;
  /** Extra cost at the centre, in metres of detour. */
  weight: number;
}
export interface Path {
  state: 'waiting' | 'ready' | 'none';
  /** False when the goal could not be reached and this only goes as near as it can. */
  whole: boolean;
  points: Waypoint[];
  goal: V3;
}
interface Job {
  path: Path;
  body: Body;
  avoid: Avoid[];
  start: number;
  end: number;
  begun: boolean;
  best: number;
  bestH: number;
  opened: number;
}

const DIRS: [number, number][] = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
];
const KNEE = 0.55;
const STEP = 0.45; // rises above this need a jump from most animals
const FAR_UP = 2.4;
const FAR_DOWN = 9;
const FAR_ACROSS = 5;
const UNITS = 700; // work per frame: a known node costs 1, a new one 20
const down = new T.Vector3(0, -1, 0);
const a = new T.Vector3();
const b = new T.Vector3();
const dir = new T.Vector3();
const sideways = new T.Ray();

export class Nav {
  nodes: Node[] = [];
  /** Undersides with clear air below: places to hang from. */
  hooks: { at: V3; air: number }[] = [];
  cell: number;
  /** The fixed solids it was cut from: one area's, or one room's. */
  chunk: Chunk | null;
  /** Places a search looks at before it settles for the nearest it has found. */
  most = 2600;
  private solids: Solids;
  private box: T.Box3;
  private nx: number;
  private nz: number;
  private columns: number[][];
  private jobs: Job[] = [];
  private g = new Float32Array(0);
  private from = new Int32Array(0);
  private via: (Link | null)[] = [];
  private stamp = new Uint32Array(0);
  private shut = new Uint32Array(0);
  private run = 0;
  private heap: number[] = [];
  private rank = new Float32Array(0);
  private warm = 0;
  private sizes = new Map<Body, Map<Node, boolean>>();

  /** `now` false: nothing is known until `build` has been run through. `cell`: a finer net than an animal needs. */
  constructor(solids: Solids, bounds: T.Box3, chunk: Chunk | null = solids.chunks[0] ?? null, now = true, cell = 0) {
    this.solids = solids;
    this.chunk = chunk;
    this.box = bounds.clone();
    const size = bounds.getSize(a);
    this.cell = cell || Math.min(1.25, Math.max(0.8, Math.sqrt((size.x * size.z) / 26000)));
    this.nx = Math.max(1, Math.ceil(size.x / this.cell));
    this.nz = Math.max(1, Math.ceil(size.z / this.cell));
    this.columns = Array.from({ length: this.nx * this.nz }, () => []);
    if (now) for (const _ of this.build());
  }
  /** Yields every so often, for whoever has other things to do. */
  *build(): Generator<void, void> {
    yield* this.slice();
    const n = this.nodes.length;
    this.g = new Float32Array(n);
    this.rank = new Float32Array(n);
    this.from = new Int32Array(n);
    this.via = new Array<Link | null>(n).fill(null);
    this.stamp = new Uint32Array(n);
    this.shut = new Uint32Array(n);
  }

  /** Cut every triangle into the columns it covers, then keep the up-facing cuts that have air above them. */
  private *slice(): Generator<void, void> {
    const geo = this.chunk?.geometry;
    if (!geo) return;
    const pos = geo.getAttribute('position'),
      surf = geo.getAttribute('surf'),
      index = geo.index!,
      cell = this.cell,
      // A little off the round numbers builders like, so column centres don't run along edges.
      ox = this.box.min.x + cell * 0.5 + 0.013,
      oz = this.box.min.z + cell * 0.5 + 0.017;
    const cuts: { y: number; ny: number; surf: number }[][] = this.columns.map(() => []);
    const p = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
    const spikes = surfaceNames.indexOf('spikes');
    // By the clock, not by the piece: one big floor covers as many columns as five hundred steps of a stair.
    let since = performance.now();
    const long = () => performance.now() - since > 2;
    for (let t = 0; t < index.count; t += 3) {
      if (t % 48 === 45 && long()) {
        yield;
        since = performance.now();
      }
      for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(pos, index.getX(t + k));
      const [A, B, C] = p;
      const ux = B.x - A.x,
        uz = B.z - A.z,
        vx = C.x - A.x,
        vz = C.z - A.z,
        det = ux * vz - uz * vx;
      if (Math.abs(det) < 1e-6) continue; // upright
      a.copy(B).sub(A).cross(b.copy(C).sub(A)).normalize();
      const ny = a.y;
      const x0 = Math.max(0, Math.ceil((Math.min(A.x, B.x, C.x) - ox) / cell)),
        x1 = Math.min(this.nx - 1, Math.floor((Math.max(A.x, B.x, C.x) - ox) / cell)),
        z0 = Math.max(0, Math.ceil((Math.min(A.z, B.z, C.z) - oz) / cell)),
        z1 = Math.min(this.nz - 1, Math.floor((Math.max(A.z, B.z, C.z) - oz) / cell));
      for (let j = z0; j <= z1; j++) {
        if (x1 - x0 > 24 && long()) {
          yield;
          since = performance.now();
        }
        for (let i = x0; i <= x1; i++) {
          const px = ox + i * cell - A.x,
            pz = oz + j * cell - A.z,
            u = (px * vz - pz * vx) / det,
            v = (ux * pz - uz * px) / det;
          if (u < -1e-5 || v < -1e-5 || u + v > 1 + 1e-5) continue;
          cuts[j * this.nx + i].push({ y: A.y + u * (B.y - A.y) + v * (C.y - A.y), ny, surf: surf.getX(index.getX(t)) });
        }
      }
    }
    const { min, max } = this.box;
    for (let c = 0; c < cuts.length; c++) {
      if (c % 8 === 7 && long()) {
        yield;
        since = performance.now();
      }
      const list = cuts[c].sort((m, n) => n.y - m.y); // top down
      const x = ox + (c % this.nx) * cell,
        z = oz + ((c / this.nx) | 0) * cell;
      for (let k = 0; k < list.length; k++) {
        const cut = list[k];
        if (cut.y < min.y - 0.5 || cut.y > max.y) continue;
        // The next thing above decides whether this is open floor or the inside of something.
        let above: (typeof list)[number] | null = null;
        for (let q = k - 1; q >= 0; q--) {
          if (list[q].y <= cut.y + 0.05) continue;
          // A cable or pipe overhead whose skin faces inwards is not a roof with us inside it.
          if (list[q].ny > 0 && q > 0 && list[q - 1].ny < 0 && list[q - 1].y - list[q].y < 0.7) {
            q--;
            continue;
          }
          above = list[q];
          break;
        }
        if (cut.ny > GROUND_Y) {
          if (k > 0 && list[k - 1].y - cut.y < 0.05 && list[k - 1].ny > GROUND_Y) continue;
          if (above && above.ny > 0 && this.within(x, cut.y + Math.min(0.5, (above.y - cut.y) / 2), z)) continue;
          const head = above ? above.y - cut.y : 60;
          if (head < 0.45) continue;
          a.set(x, cut.y + 0.1, z);
          const water = this.solids.zone('water', a);
          this.columns[c].push(this.nodes.length);
          this.nodes.push({
            x,
            y: cut.y,
            z,
            column: c,
            head,
            depth: water ? water.box.max.y - cut.y : 0,
            hurts: cut.surf === spikes || !!this.solids.zone('hurt', a),
            room: -1,
            links: null,
            climbs: null,
            worn: 0,
          });
        } else if (cut.ny < -0.7) {
          let below = -Infinity;
          for (let q = k + 1; q < list.length; q++)
            if (list[q].y < cut.y - 0.05) {
              below = list[q].y;
              break;
            }
          const air = Math.min(40, cut.y - below);
          if (air > 2.6 && air < 30 && (!above || above.ny > 0)) this.hooks.push({ at: new T.Vector3(x, cut.y, z), air });
        }
      }
    }
  }

  /** Inside something solid? From in there, most ways out are through the back of a wall. A sheet overhead has no walls. */
  /** The ground as it is when no animal is standing in the way of it: what is found out here is remembered. */
  private ray(from: V3, dir: V3, far: number) {
    this.solids.still = true;
    const hit = this.solids.ray(from, dir, far);
    this.solids.still = false;
    return hit;
  }
  private fits(at: V3, radius: number, height: number) {
    this.solids.still = true;
    const ok = this.solids.fits(at, radius, height);
    this.solids.still = false;
    return ok;
  }
  private within(x: number, y: number, z: number) {
    const tree = this.chunk?.bvh;
    let backs = 0;
    for (let d = 0; d < 8; d += 2) {
      sideways.origin.set(x, y, z);
      sideways.direction.set(DIRS[d][0], 0, DIRS[d][1]).normalize();
      const hit = tree?.raycastFirst(sideways, T.DoubleSide, 0, 60);
      if (hit && hit.face!.normal.dot(sideways.direction) > 0) backs++;
    }
    return backs >= 3;
  }
  private column(x: number, z: number) {
    const i = Math.floor((x - this.box.min.x) / this.cell),
      j = Math.floor((z - this.box.min.z) / this.cell);
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }
  /**
   * The floor an animal at `p` is standing on or falling towards; -1 if there is none near.
   * Prefers a node with nothing between it and `p`, so a thin wall doesn't count as near.
   */
  nearest(p: V3, body?: Body, below = 4): number {
    const ci = Math.floor((p.x - this.box.min.x) / this.cell),
      cj = Math.floor((p.z - this.box.min.z) / this.cell);
    const found: { id: number; s: number }[] = [];
    for (let ring = 0; ring <= 3 && !(ring > 1 && found.length); ring++)
      for (let j = cj - ring; j <= cj + ring; j++)
        for (let i = ci - ring; i <= ci + ring; i++) {
          if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring) continue;
          if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue;
          for (const id of this.columns[j * this.nx + i]) {
            const n = this.nodes[id],
              dy = p.y - n.y;
            if (dy < -1.3 || dy > below) continue;
            if (body && !this.allows(n, body)) continue;
            found.push({ id, s: Math.hypot(n.x - p.x, n.z - p.z) + (dy < 0 ? -dy * 2.5 : dy * 0.8) });
          }
        }
    if (!found.length) return -1;
    found.sort((m, n) => m.s - n.s);
    for (let k = 0; k < Math.min(4, found.length); k++) {
      const n = this.nodes[found[k].id];
      if (this.clear(p.x, Math.max(p.y, n.y) + 0.3, p.z, n.x, n.y + 0.3, n.z)) return found[k].id;
    }
    return found[0].id;
  }
  /** `wet`: it is already in too deep, so deep water is a way out and not a wall. */
  private allows(n: Node, body: Body, wet = false) {
    return n.head >= body.height && (wet || n.depth <= body.wade) && !n.hurts && (n.room < 0 || n.room >= Math.min(body.radius, 1.4) * 0.8) && this.roomy(n, body);
  }
  /** Rails and beams at chest height slip past the rays along the floor. Wide bodies are tried for size, once a node. */
  private roomy(n: Node, body: Body) {
    if (body.radius < 0.7) return true;
    let known = this.sizes.get(body);
    if (!known) this.sizes.set(body, (known = new Map()));
    let fits = known.get(n);
    if (fits === undefined)
      known.set(n, (fits = this.fits(a.set(n.x, n.y + 0.35, n.z), body.radius, Math.max(2.4, body.radius * 2))));
    return fits;
  }
  point(id: number, out = new T.Vector3()) {
    const n = this.nodes[id];
    return out.set(n.x, n.y, n.z);
  }

  /** Floor nearest in height to `y` in a column, within reach. */
  private floor(c: number, y: number, reach: number) {
    let best = -1,
      d = reach;
    for (const id of this.columns[c]) {
      const e = Math.abs(this.nodes[id].y - y);
      if (e <= d) {
        d = e;
        best = id;
      }
    }
    return best;
  }
  private step(c: number, d: number, k: number) {
    const i = (c % this.nx) + DIRS[d][0] * k,
      j = ((c / this.nx) | 0) + DIRS[d][1] * k;
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }
  private clear(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    a.set(ax, ay, az);
    dir.set(bx - ax, by - ay, bz - az);
    const len = dir.length();
    return len < 0.01 || !this.ray(a, dir.divideScalar(len), len);
  }

  /** Work out everything reachable on foot or by a jump from one node. */
  private expand(id: number) {
    const n = this.nodes[id],
      out: Link[] = [];
    let room = 2.2;
    for (let d = 0; d < 8; d++) {
      const c = this.step(n.column, d, 1);
      const len = this.cell * (d & 1 ? Math.SQRT2 : 1);
      const to = c < 0 ? -1 : this.floor(c, n.y, 1.25 * len);
      const m = to < 0 ? null : this.nodes[to];
      a.set(n.x, n.y + KNEE, n.z);
      // Look along the slope, not along the level, or stairs would read as walls.
      if (m) dir.set(m.x - n.x, m.y - n.y, m.z - n.z).normalize();
      else dir.set(DIRS[d][0], 0, DIRS[d][1]).normalize();
      const hit = this.ray(a, dir, 2.2);
      const wall = hit && Math.abs(hit.normal.y) < 0.6 ? hit.distance : Infinity;
      if (wall < room) room = wall;
      let walks = false;
      if (m && (!hit || hit.distance > len)) {
        const rise = this.rise(n, m);
        if (rise >= 0) {
          walks = rise <= STEP;
          out.push({ to, kind: 'walk', cost: m.y > n.y ? len + (m.y - n.y) : len, rise, across: len });
        }
      }
      if (!walks) this.hops(n, d, wall, out);
    }
    n.room = room;
    n.links = out;
  }
  /** Tallest step between two neighbouring floors, or -1 if there is a hole or a cliff between them. */
  private rise(n: Node, m: Node) {
    const parts = Math.abs(m.y - n.y) > 0.25 ? 4 : 2,
      top = Math.max(n.y, m.y) + 0.7;
    let y = n.y,
      most = 0;
    for (let k = 1; k <= parts; k++) {
      let h = m.y;
      if (k < parts) {
        const t = k / parts;
        a.set(n.x + (m.x - n.x) * t, top, n.z + (m.z - n.z) * t);
        const g = this.ray(a, down, top - Math.min(n.y, m.y) + 0.9);
        if (!g) return -1;
        h = g.point.y;
      }
      if (y - h > 0.8) return -1;
      if (h - y > most) most = h - y;
      y = h;
    }
    return most;
  }
  private hops(n: Node, d: number, wall: number, out: Link[]) {
    let level = false,
      below = false;
    const len = this.cell * (d & 1 ? Math.SQRT2 : 1);
    for (let k = 1; k * len <= FAR_ACROSS + 0.2 && !(level && below); k++) {
      const c = this.step(n.column, d, k);
      if (c < 0) return;
      for (const id of this.columns[c]) {
        const m = this.nodes[id],
          dy = m.y - n.y,
          across = k * len;
        if (dy > FAR_UP || dy < -FAR_DOWN) continue;
        if (dy > -1.2 ? level : below || across > 3.4) continue;
        if (wall < across && dy < 0.3) continue;
        const peak = Math.max(n.y, m.y) + 0.95,
          t = dy > 0.4 ? 0.22 : dy < -1.2 ? 0.75 : 0.5,
          mx = n.x + (m.x - n.x) * t,
          mz = n.z + (m.z - n.z) * t;
        if (!this.clear(n.x, n.y + KNEE, n.z, mx, peak, mz) || !this.clear(mx, peak, mz, m.x, m.y + 0.45, m.z)) continue;
        if (dy > -1.2) level = true;
        else below = true;
        out.push({ to: id, kind: 'hop', cost: across * 1.5 + Math.abs(dy) * 0.6 + 1.5, rise: dy, across });
      }
    }
  }
  /** Walls to go up or down from here. Only asked for by things that climb. */
  private scale(id: number) {
    const n = this.nodes[id],
      out: Link[] = [];
    const seen = new Set<number>();
    for (let d = 0; d < 8; d++)
      for (let k = 1; k <= 3; k++) {
        const c = this.step(n.column, d, k);
        if (c < 0) break;
        for (const to of this.columns[c]) {
          const m = this.nodes[to],
            dy = m.y - n.y;
          if (Math.abs(dy) < 1.2 || Math.abs(dy) > 15 || seen.has(to)) continue;
          const climb = dy > 0 ? this.face(n, m) : this.face(m, n);
          if (!climb) continue;
          seen.add(to);
          out.push({ to, kind: 'climb', cost: Math.abs(dy) * 1.5 + 3, rise: dy, across: k * this.cell, climb });
        }
      }
    n.climbs = out;
  }
  /** One unbroken wall from a low floor to a high one, with room to go over the top? */
  private face(lo: Node, hi: Node): Climb | null {
    if (hi.head < 1) return null;
    a.set(lo.x, lo.y + 0.5, lo.z);
    dir.set(hi.x - lo.x, 0, hi.z - lo.z).normalize();
    const hit = this.ray(a, dir, this.cell * 3);
    if (!hit || hit.mover || Math.abs(hit.normal.y) > 0.3) return null;
    if (hit.surface === 'glass' || hit.surface === 'spikes') return null;
    const normal = new T.Vector3(hit.normal.x, 0, hit.normal.z).normalize();
    if (normal.dot(dir) > -0.6) return null;
    const { x, z } = hit.point;
    const ox = x + normal.x * 0.6,
      oz = z + normal.z * 0.6;
    if (!this.clear(ox, lo.y + 0.5, oz, ox, hi.y + 0.8, oz)) return null;
    if (!this.clear(ox, hi.y + 0.6, oz, x - normal.x * 0.8, hi.y + 0.6, z - normal.z * 0.8)) return null;
    dir.copy(normal).negate();
    for (let y = lo.y + 1.2; y < hi.y - 0.15; y += 1.1) {
      a.set(ox, y, oz);
      const w = this.ray(a, dir, 1.1);
      if (!w || Math.abs(w.distance - 0.6) > 0.35 || Math.abs(w.normal.y) > 0.4) return null;
    }
    // The lip has to belong to the floor we want, not to a window sill on the way.
    a.set(x - normal.x * 0.4, hi.y + 0.6, z - normal.z * 0.4);
    const top = this.ray(a, down, 1);
    if (!top || Math.abs(top.point.y - hi.y) > 0.35) return null;
    return { foot: new T.Vector3(ox, lo.y, oz), lip: new T.Vector3(x, hi.y, z), normal };
  }

  /** Queue a search. `points` is empty until the state changes. */
  find(start: V3, goal: V3, body: Body, avoid: Avoid[] = []): Path {
    const path: Path = { state: 'waiting', whole: false, points: [], goal: goal.clone() };
    const s = this.nearest(start, undefined, 6),
      e = this.nearest(goal, body, 8);
    if (s < 0 || e < 0) path.state = 'none';
    else this.jobs.push({ path, body, avoid, start: s, end: e, begun: false, best: s, bestH: Infinity, opened: 0 });
    return path;
  }
  drop(path: Path | null) {
    if (!path || path.state !== 'waiting') return;
    path.state = 'none';
    this.jobs = this.jobs.filter((j) => j.path !== path);
  }
  /** Do this frame's share of searching and exploring. `share`: how much that is, for whoever has less time than the animals. */
  tick(until = Infinity, share = UNITS) {
    let units = share;
    while (units > 0 && this.jobs.length) units = this.search(this.jobs[0], units);
    for (; units > share * 0.4 && this.warm < this.nodes.length && performance.now() < until; this.warm++)
      if (!this.nodes[this.warm].links) {
        this.expand(this.warm);
        units -= 20;
      }
  }
  /** 0..1 of the area explored. */
  get known() {
    return this.nodes.length ? this.warm / this.nodes.length : 1;
  }

  private search(job: Job, units: number): number {
    const { nodes, g, from, via, stamp, shut, heap, rank } = this;
    const goal = nodes[job.end],
      { body } = job;
    const guess = (n: Node) => Math.hypot(n.x - goal.x, (n.y - goal.y) * 1.2, n.z - goal.z);
    const wet = nodes[job.start].depth > body.wade;
    if (!job.begun) {
      job.begun = true;
      this.run++;
      heap.length = 0;
      g[job.start] = 0;
      from[job.start] = -1;
      via[job.start] = null;
      stamp[job.start] = this.run;
      rank[job.start] = 0;
      heap.push(job.start);
    }
    const run = this.run;
    while (heap.length) {
      if (units <= 0) return 0;
      const id = this.pop();
      if (shut[id] === run) continue;
      shut[id] = run;
      const n = nodes[id];
      job.opened++;
      units--;
      const h = guess(n);
      if (h < job.bestH) {
        job.bestH = h;
        job.best = id;
      }
      if (id === job.end || job.opened > this.most) break;
      if (!n.links) {
        this.expand(id);
        units -= 20;
      }
      if (body.climb && !n.climbs) {
        this.scale(id);
        units -= 8;
      }
      // Too tight for this body: a dead end, unless it is where we already stand.
      if (id !== job.start && !this.allows(n, body, wet)) continue;
      for (const list of body.climb ? [n.links!, n.climbs!] : [n.links!])
        for (const l of list) {
          if (l.kind === 'walk' ? l.rise > body.step : l.kind === 'hop' && (l.rise > body.up || -l.rise > body.drop || l.across > body.across)) continue;
          if (shut[l.to] === run) continue;
          const m = nodes[l.to];
          if (!this.allows(m, body, wet)) continue;
          let cost = g[id] + l.cost + m.worn + (m.depth > 0.3 ? 2 : 0) + (m.depth > body.wade ? 4 : 0) + (m.room >= 0 && m.room < 1 ? 0.6 : 0);
          for (const v of job.avoid) {
            const d = Math.hypot(m.x - v.at.x, (m.y - v.at.y) * 0.7, m.z - v.at.z);
            if (d < v.radius) cost += v.weight * (1 - d / v.radius);
          }
          if (stamp[l.to] === run && g[l.to] <= cost) continue;
          stamp[l.to] = run;
          g[l.to] = cost;
          from[l.to] = id;
          via[l.to] = l;
          rank[l.to] = cost + guess(m);
          this.push(l.to);
        }
    }
    this.jobs.shift();
    this.finish(job);
    return units;
  }
  private finish(job: Job) {
    const { path, body } = job,
      whole = this.shut[job.end] === this.run;
    const chain: Waypoint[] = [];
    for (let id = whole ? job.end : job.best; id >= 0; id = this.from[id]) {
      const l = this.via[id];
      chain.push({ at: this.point(id), kind: l?.kind ?? 'walk', climb: l?.climb, node: id });
    }
    chain.reverse();
    path.whole = whole;
    // Pull the string: skip walking points that can be reached in a straight line.
    const out: Waypoint[] = [];
    let i = 0;
    while (i < chain.length - 1) {
      let next = i + 1;
      if (chain[next].kind === 'walk') {
        let last = next;
        while (last < chain.length - 1 && last < i + 14 && chain[last + 1].kind === 'walk') last++;
        for (let j = last; j > i + 1; j--)
          if (this.straight(chain[i].node, chain[j].node, body)) {
            next = j;
            break;
          }
      }
      out.push(chain[next]);
      i = next;
    }
    if (whole && (!out.length || out[out.length - 1].kind === 'walk')) {
      // End on the exact spot, not the middle of the cell, when it is on the same floor.
      const g = this.nodes[job.end];
      if (Math.hypot(path.goal.x - g.x, path.goal.z - g.z) < this.cell * 1.1 && Math.abs(path.goal.y - g.y) < 0.7)
        out.push({ at: path.goal.clone().setY(g.y), kind: 'walk', node: job.end });
    }
    path.points = out;
    path.state = 'ready';
  }
  /** Can a body walk from one node to the other in a line, on floors we know? */
  straight(from: number, to: number, body: Body): boolean {
    const n = this.nodes[from],
      m = this.nodes[to];
    const len = Math.hypot(m.x - n.x, m.z - n.z),
      steps = Math.ceil(len / (this.cell * 0.45));
    let at = from;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps,
        c = this.column(n.x + (m.x - n.x) * t, n.z + (m.z - n.z) * t);
      if (c < 0) return false;
      const cur = this.nodes[at];
      if (c === cur.column) continue;
      if (!cur.links) return false;
      const l = cur.links.find((o) => o.kind === 'walk' && this.nodes[o.to].column === c);
      if (!l || l.rise > body.step) return false;
      const e = this.nodes[l.to];
      if (e.room < Math.max(0.5, body.radius) || !this.allows(e, body) || e.worn > 0) return false;
      at = l.to;
    }
    return at === to;
  }

  /** Stroll along links from `p` for about `far` metres; always ends somewhere reachable. */
  stroll(p: V3, far: number, body: Body, rand: () => number, home?: T.Box3 | null): V3 | null {
    let id = this.nearest(p, body);
    const wet = id < 0;
    if (wet) id = this.nearest(p, undefined, 6);
    if (id < 0) return null;
    const angle = rand() * Math.PI * 2,
      hx = Math.sin(angle),
      hz = Math.cos(angle);
    for (let k = 0; k < far / this.cell; k++) {
      const n = this.nodes[id];
      if (!n.links) this.expand(id);
      let best = -1,
        score = -Infinity;
      for (const l of n.links!) {
        if (l.kind !== 'walk' || l.rise > body.step) continue;
        const m = this.nodes[l.to];
        if (!this.allows(m, body, wet) || (m.depth > 0.3 && n.depth <= m.depth)) continue;
        if (home && !home.containsPoint(b.set(m.x, m.y + 0.2, m.z))) continue;
        const s = ((m.x - n.x) * hx + (m.z - n.z) * hz) / l.across + rand() * 0.9 - m.worn;
        if (s > score) {
          score = s;
          best = l.to;
        }
      }
      if (best < 0) break;
      id = best;
    }
    return this.point(id);
  }
  /** Any node a body may stand on inside a box; for finding haunts and homes. With `near`, the closest of several. */
  any(body: Body, rand: () => number, home?: T.Box3 | null, test?: (p: V3) => boolean, near?: V3): V3 | null {
    let best: V3 | null = null,
      left = near ? 10 : 1;
    for (let k = 0; k < (near ? 200 : 40) && left && this.nodes.length; k++) {
      const id = (rand() * this.nodes.length) | 0,
        n = this.nodes[id];
      if (!this.allows(n, body) || n.depth > 0) continue;
      if (home && !home.containsPoint(b.set(n.x, n.y + 0.2, n.z))) continue;
      if (!n.links) this.expand(id);
      if (n.links!.length < 3 || !this.allows(n, body)) continue;
      const p = this.point(id);
      if (test && !test(p)) continue;
      left--;
      if (!near || !best || p.distanceToSquared(near) < best.distanceToSquared(near)) best = p;
    }
    return best;
  }
  /** Best place to run to: far from the danger, near enough, out of its sight if possible. */
  refuge(p: V3, threat: V3, body: Body, rand: () => number, home?: T.Box3 | null): V3 | null {
    let best: V3 | null = null,
      score = -Infinity;
    for (let k = 0; k < 7; k++) {
      const q = this.stroll(p, 6 + rand() * 9, body, rand, home);
      if (!q) continue;
      const gain = q.distanceTo(threat) - p.distanceTo(threat);
      // Running past the thing you're running from is worse than running a short way.
      const past = dir.copy(q).sub(p).normalize().dot(b.copy(threat).sub(p).normalize());
      const s = gain - Math.max(0, past) * 8 + (this.clear(threat.x, threat.y + 0.8, threat.z, q.x, q.y + 0.4, q.z) ? 0 : 5);
      if (s > score) {
        score = s;
        best = q;
      }
    }
    return best;
  }
  /** Somebody got stuck here. */
  wear(id: number) {
    if (id >= 0) this.nodes[id].worn = Math.min(12, this.nodes[id].worn + 3);
  }

  /* ---- a small binary heap on rank[] ---- */
  private push(id: number) {
    const { heap, rank } = this;
    let i = heap.length;
    heap.push(id);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (rank[heap[p]] <= rank[id]) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = id;
  }
  private pop() {
    const { heap, rank } = this,
      top = heap[0],
      last = heap.pop()!;
    const n = heap.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= n) break;
        if (c + 1 < n && rank[heap[c + 1]] < rank[heap[c]]) c++;
        if (rank[heap[c]] >= rank[last]) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = last;
    }
    return top;
  }
}

/** Bend a wanted flight direction round whatever is in the way. Changes and returns `want` (unit). */
export function steer(solids: Solids, at: V3, want: V3, look: number, ignore?: Mover): V3 {
  const hit = solids.ray(at, want, look, ignore);
  if (!hit) return want;
  // Slide along the surface, a little away from it, and favour the way that is open.
  const near = 1 - hit.distance / look;
  a.copy(want).addScaledVector(hit.normal, -want.dot(hit.normal));
  if (a.lengthSq() < 0.05) Math.abs(hit.normal.y) > 0.7 ? a.set(want.z + 0.2, 0, 0.2 - want.x) : a.set(-hit.normal.z, 0.6, hit.normal.x);
  a.normalize().addScaledVector(hit.normal, 0.25 + near * 0.8).normalize();
  if (!solids.ray(at, a, look * 0.7, ignore)) return want.lerp(a, 0.4 + near * 0.6).normalize();
  b.set(-a.x, 0.4, -a.z).addScaledVector(hit.normal, 0.5).normalize();
  if (!solids.ray(at, b, look * 0.7, ignore)) return want.copy(b);
  // Boxed in: straight back off it, and up if there is an up.
  return want.set(hit.normal.x, hit.normal.y < -0.5 ? -0.8 : 0.8, hit.normal.z).normalize();
}
