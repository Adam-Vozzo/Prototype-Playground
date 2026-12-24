import * as THREE from 'three';
import { backdrop, buildings, Chunks, prints, type Label, type Solid } from './buildings';
import { away, clear, floor, ground, groundMask, heir, join, joined, share, sheet, streetworks, walked, type Floor } from './land';
import { rng, type Mesher } from './mesher';
import { doorsteps, furnish, kerbside, planting } from './props';
import { REACHES } from './reaches';
import { finish, TOWN, type Brush, type Job, type P2, type Section } from './section';
import { groundMaterial, LINES, shared, signMaterial } from './shaders';
import { Signs } from './signs';
import { Leaves, plant } from './trees';
import type { Walker } from './walker';
import { stops } from './walls';

const TABLES = import.meta.glob<{ default: Section }>('./*/index.ts');
/** Left as it is, a job runs on into the next few milliseconds; `REST` puts off what follows to the next frame. */
const REST = 1;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A stretch of town as it stands in the scene. */
interface Resident {
  sec: Section;
  /** What casts shadows, what flutters, and what only catches shadows. */
  solid: THREE.Mesh[];
  leaves: THREE.Mesh;
  flat: THREE.Mesh[];
  floor: Floor;
  /** Plain shapes filling in for neighbours until they come, by number. */
  standins: Map<number, THREE.Mesh[]>;
  sheets: THREE.Texture[];
  labels: Label[];
  solids: Solid[];
  segs: Brush['segs'];
  discs: Brush['discs'];
  tris: number;
  /** How much of it is painted, 0 to 1, from which end, and whether it's on its way out. */
  rolled: number;
  path: P2[];
  going: boolean;
}
interface Errand { done: Promise<void>; job?: Job; ok?: () => void; fail?: (e: unknown) => void }

export interface Studio {
  scene: THREE.Scene;
  world: THREE.Material;
  leafy: THREE.Material;
  /** How thickly trees are dabbed in, and how far off a stretch is fetched and let go, on the ground and in the air. */
  dense: number;
  range: { near: number; far: number; high: [near: number, far: number] };
  walker: Walker;
  /** Sends a mesh to the graphics card before it's needed. */
  warm(m: THREE.Mesh): THREE.Mesh;
  /** Something has come or gone, so shadows need casting again. */
  changed(): void;
  /** A stretch's tables have come. */
  read(s: Section): void;
}

/** The stretches of town that are about: fetched and built as you come near, a little each frame, and cleared away once they're far behind. */
export class Stretches {
  readonly residents = new Map<number, Resident>();
  private first!: Resident;
  private tables = new Map<number, Promise<Section>>();
  private coming = new Map<number, Errand>();
  /** The one somebody is waiting for. */
  private wanted?: number;
  /** For trying things out: the only ones to fetch. */
  only?: Set<number>;
  gone = false;

  constructor(private at: Studio) {
    clear();
    finish(this.raise(TOWN));
    this.first = this.residents.get(0)!;
    this.first.rolled = 1;
    this.settle();
  }

  get building() { return [...this.coming.values()].some((e) => e.job); }
  *each<K extends 'solid' | 'flat'>(k: K) { for (const r of this.residents.values()) yield* r[k]; }
  get labels() { return [...this.residents.values()].flatMap((r) => r.labels); }
  /** How far in a stretch is painted, 0 to 1. */
  about(id: string) { const r = this.residents.get(REACHES.findIndex((q) => q.id === id) + 1); return r ? 1 - (1 - r.rolled) ** 2 : 0; }

  /** A stretch's tables, which are all the map needs. */
  read(n: number): Promise<Section> {
    let t = this.tables.get(n);
    if (!t) this.tables.set(n, (t = TABLES[`./${REACHES[n - 1].id}/index.ts`]().then(({ default: s }) => { if (!this.gone) { join(s); this.at.read(s); } return s; }, (e) => { this.tables.delete(n); throw e; })));
    return t;
  }

  /** Brings a stretch into the scene. It's there, though not yet painted in, when the promise keeps. */
  bring(n: number): Promise<void> {
    const here = this.residents.get(n), was = this.coming.get(n);
    if (here) here.going = false;
    if (here) return Promise.resolve();
    if (was) return was.done;
    // The first part of town is kept when it's put away, still marked as on its way out.
    if (!n) { this.turn(this.first, this.at.walker.x, this.at.walker.z, false); this.hang(this.first); this.settle(); return Promise.resolve(); }
    const e: Errand = { done: Promise.resolve() };
    this.coming.set(n, e);
    return (e.done = this.read(n).then((s) => new Promise<void>((ok, fail) => { if (!this.gone) Object.assign(e, { ok, fail, job: this.raise(s) }); })).catch((err) => { this.coming.delete(n); throw err; }));
  }
  /** Brings a stretch in ahead of everything else, painted from end to end. */
  async hurry(n: number) {
    this.wanted = n;
    try { await this.bring(n); } finally { if (this.wanted === n) this.wanted = undefined; }
    const r = this.residents.get(n);
    if (r) { r.rolled = 1; this.trace(); }
  }

  /** Goes on building whatever is most needed, for up to so many milliseconds. */
  work(easy: number, haste: number, x: number, z: number) {
    let best: [number, Errand] | undefined, least = Infinity;
    for (const [n, e] of this.coming) {
      const d = n === this.wanted ? -1 : away(REACHES[n - 1].path, x, z);
      if (e.job && d < least) { least = d; best = [n, e]; }
    }
    if (!best) return;
    const [n, e] = best, soon = this.wanted !== undefined, until = performance.now() + (soon ? haste : easy);
    try {
      let r;
      do r = e.job!.next(); while (!r.done && (soon || r.value !== REST) && performance.now() < until);
      if (!r.done) return;
      this.coming.delete(n);
      e.ok!();
    } catch (err) { this.coming.delete(n); e.fail!(err); }
  }

  /** Sends for the stretches near a spot and lets go of those far from it. Says so if any couldn't be fetched. */
  tend(x: number, z: number, air: boolean, failed: () => void) {
    const { near, far, high } = this.at.range, [come, go] = air ? high : [near, far];
    for (let n = 0; n <= REACHES.length; n++) {
      if (this.only && !this.only.has(n)) continue;
      const d = n ? away(REACHES[n - 1].path, x, z) : Math.hypot(x, z) - 60, r = this.residents.get(n);
      if (d < come) { if (!r) { if (!this.coming.has(n)) this.bring(n).catch(failed); } else if (r.going) this.turn(r, x, z, false); }
      else if (d > go && r && !r.going) this.turn(r, x, z, true);
    }
  }
  /** Painting in starts, and washing out ends, at the end nearest to you. */
  private turn(r: Resident, x: number, z: number, going: boolean) {
    r.going = going;
    const p = r.sec.path, last = p[p.length - 1];
    r.path = Math.hypot(last[0] - x, last[1] - z) < Math.hypot(p[0][0] - x, p[0][1] - z) ? [...p].reverse() : p;
  }

  /** Paints in what has come and washes out what's going. */
  update(dt: number) {
    let moved = false;
    for (const [n, r] of this.residents) {
      const was = r.rolled;
      r.rolled = clamp(was + (r.going ? -dt : dt) / 1.6, 0, 1);
      if (r.rolled !== was) moved = true;
      if (r.going && !r.rolled) this.remove(n, r);
    }
    if (moved) this.trace();
  }
  /** Tells the shaders where the painting runs out. */
  private trace() {
    let i = 0;
    for (const { sec: { paint }, path, rolled } of this.residents.values()) {
      const e = 1 - (1 - rolled) ** 2, w = 20 + (paint - 20) * Math.min(1, e * 2.5), long = path.slice(1).map((p, k) => Math.hypot(p[0] - path[k][0], p[1] - path[k][1]));
      let left = e * long.reduce((s, l) => s + l, 0);
      for (const [k, l] of long.entries()) {
        const [ax, az] = path[k], [bx, bz] = path[k + 1], u = clamp(left / (l || 1), 0, 1), back = path.slice(0, k).some((q, j) => q[0] === bx && q[1] === bz && path[j + 1][0] === ax && path[j + 1][1] === az);
        if (i < LINES && !back && (!k || left > 0)) { shared.uPath.value[i].set(ax, az, ax + (bx - ax) * u, az + (bz - az) * u); shared.uWide.value[i++] = w; }
        left -= l;
      }
    }
    shared.uLines.value = i;
  }

  private meshes = (r: Resident) => [...r.solid, r.leaves, ...r.flat];
  private hang(r: Resident) {
    this.residents.set(r.sec.n, r);
    if (!walked.includes(r.sec)) walked.push(r.sec);
    this.at.walker.add(r.sec.n, r.solids, r.segs, r.discs);
    for (const m of this.meshes(r)) { m.visible = true; this.at.scene.add(m); }
  }
  /** After anything comes or goes: who draws which ground, who still needs standing in for, and where the paint stops. */
  private settle() {
    share(new Map([...this.residents].map(([n, r]) => [n, r.floor])));
    for (const r of this.residents.values()) for (const [n, m] of r.standins) for (const q of m) q.visible = !this.residents.has(n);
    this.trace();
    this.at.changed();
  }
  private remove(n: number, r: Resident) {
    this.residents.delete(n);
    this.at.walker.drop(n);
    walked.splice(walked.indexOf(r.sec), 1);
    for (const m of this.meshes(r)) { this.at.scene.remove(m); if (n) { m.geometry.dispose(); if (r.flat.includes(m)) (m.material as THREE.Material).dispose(); } }
    if (n) r.sheets.forEach((t) => t.dispose());
    this.settle();
  }

  /** Builds a stretch out of sight, then puts it all in place at once. */
  private *raise(sec: Section): Job {
    const { world, leafy, dense, warm, walker } = this.at, first = sec === TOWN, stand = new Map<number, Chunks>();
    const b: Brush = { chunks: new Chunks(), leaves: new Leaves(), signs: new Signs(), rand: rng(77), solids: [], segs: [], discs: [] };
    // Whatever a neighbour will draw better goes in chunks of its own, so that it can make way.
    const put = (from?: number) => (x: number, z: number): Mesher => {
      const n = first ? heir(x, z, from) : 0;
      if (n && !stand.has(n)) stand.set(n, new Chunks());
      return (n ? stand.get(n)! : b.chunks).at(x, z);
    };
    const built = yield* buildings(b.chunks, b.signs, sec);
    b.solids.push(...built.solids);
    for (const f of sec.builds) { yield; yield* f(b) ?? []; }
    const far = yield* backdrop(put(-94), sec, [...[...this.residents.values()].flatMap((r) => r.solids), ...b.solids]);
    const homes = first ? prints(TOWN) : [...b.solids.filter((s) => s.under === undefined && s.top > ground(...s.p[0]) + 2.2).map((s) => s.p), ...joined.flatMap((q) => (q === sec ? [] : prints(q).filter((p) => away(sec.path, ...p[0]) < sec.paint)))];
    yield* streetworks(put(), sec);
    b.solids.push(...far);
    b.discs.push(...(yield* plant(b.chunks, b.leaves, dense, sec)).trunks);
    if (first) furnish(b, homes, put(-108));
    else {
      yield* kerbside(b, sec, homes);
      yield* planting(b, sec);
      yield;
      doorsteps(b, sec, homes);
    }
    yield* stops(b, b.chunks);

    let tris = 0;
    const mesh = (m: Mesher) => { tris += m.triangles; return new THREE.Mesh(slim(m.geometry()), world); };
    const solid: THREE.Mesh[] = [], standins = new Map<number, THREE.Mesh[]>();
    for (const m of b.chunks.all()) { yield REST; solid.push(first ? mesh(m) : warm(mesh(m))); }
    for (const [n, c] of stand) { const m = [...c.all()].map(mesh); standins.set(n, m); solid.push(...m); }
    const ready = first ? (m: THREE.Mesh) => m : warm;
    yield REST;
    const leaves = ready(new THREE.Mesh(slim(b.leaves.geometry()), leafy));
    yield REST;
    const { geometry, atlas } = b.signs.build();
    yield REST;
    const boards = ready(new THREE.Mesh(geometry, signMaterial(spent(atlas))));
    const mask = spent(yield* groundMask(sec)), under = yield* floor(sec);
    yield REST;
    const soil = ready(new THREE.Mesh(under.geometry, groundMaterial(mask, sheet(sec))));
    soil.frustumCulled = false;
    yield REST;

    const r: Resident = { sec, solid, leaves, flat: [boards, soil], floor: under, standins, sheets: [atlas, mask], labels: [...built.labels, ...sec.marks], solids: b.solids, segs: b.segs, discs: b.discs, tris, rolled: 0, path: sec.path, going: false };
    this.turn(r, walker.x, walker.z, false);
    this.hang(r);
    if (!first) this.settle();
  }

  dispose() {
    this.gone = true;
    for (const r of new Set([this.first, ...this.residents.values()])) {
      for (const m of this.meshes(r)) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
      r.sheets.forEach((t) => t.dispose());
    }
  }
}

/** Lets go of a shape's numbers once the graphics card has them. */
function slim(g: THREE.BufferGeometry) {
  if (!g.boundingSphere) g.computeBoundingSphere();
  for (const a of [...Object.values(g.attributes), ...(g.index ? [g.index] : [])] as THREE.BufferAttribute[]) a.onUpload(function (this: { array: unknown }) { this.array = null; });
  return g;
}
/** The same for a painted sheet: phones allow only so much canvas. */
function spent<T extends THREE.Texture>(t: T) {
  t.onUpdate = () => { const c = t.image as HTMLCanvasElement; c.width = c.height = 1; t.onUpdate = null; };
  return t;
}
