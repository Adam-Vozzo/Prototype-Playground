import * as THREE from 'three';
import { roadFrame } from '../core/fractions';
import { LAMPS, type Leg } from '../core/leg';
import { clamp, Rng, smooth } from '../core/rng';
import { looseOf } from '../core/loose';
import type { PlaceId, SimEvent } from '../core/types';
import { glowMaterial, shared, worldMaterial } from '../paint/materials';
import { Glows, Mesher } from '../paint/mesher';
import type { PlaceMix } from '../paint/mood';
import { CHUNK, type ChunkCtx } from './chunk';
import { PLACES } from './places';
import { citySigns } from './places/inner-signs';
import { BayLive } from './places/bayshore-live';
import { CoastLive } from './places/coast-live';
import { roadJobs } from './road';
import { lampEnd, lampJoin } from './road/lamps';
import { BLOOM, FADE, Lights } from './road/lights';
import { Standing } from './road/loose';
import { Oncoming } from './road/oncoming';
import { Sight, survey, type Hull } from './road/sight';
import { Shoreline } from './shore';
import { disposeSigns, signs } from './signs';
import { Sky } from './sky';

const BEHIND = 130;
/** How much of the road after a mountain leg is built while you're still up there. */
const HOLD = 160;
/** Milliseconds a frame may spend building. */
const SLICE = 3;
/** About half a night's metres: the tarmac's pattern is counted from there, where a phone's numbers are finest. */
const MIDWAY = 16000;
/** `gone`: when it began to sink back into the paper; Infinity while it's wanted. */
interface Built { key: string; leg: Leg; from: number; root: THREE.Group; hulls: Hull[]; place: PlaceId; gone: number; /** Posts and boards a car can send flying. */ loose: Standing | null; dispose(): void }
interface Job { key: string; ctx: ChunkCtx; steps: (() => void)[]; origin: THREE.Vector3; inside: Mesher; fresh: boolean; geos: THREE.BufferGeometry[] }
/** What an attribute holds once the graphics card has it. */
const GONE = new Float32Array(0);

/** Keeps the road ahead built and the road behind thrown away, a few milliseconds at a time. */
export class World {
  readonly root = new THREE.Group();
  private built = new Map<string, Built>();
  /** The same ones in the same order, for going through them every frame. */
  private row: Built[] = [];
  private job: Job | null = null;
  private want: { key: string; leg: Leg; from: number; twin: -1 | 0 | 1 }[] = [];
  private parked = false;
  /** How much the air already belongs to each place. */
  private at: PlaceMix | null = null;
  private eye = new THREE.Vector3(); private here = roadFrame();
  private lastLeg: Leg | null = null; private lastS = -1;
  private paint = worldMaterial();
  private glow = glowMaterial();
  private sky = new Sky();
  private oncoming = new Oncoming();
  private quad = new THREE.PlaneGeometry(2, 2);
  private lights = new Lights(this.quad, this.glow);
  private sight = new Sight();
  /** Where the land that's built comes to an end. */
  private shore = new Shoreline(); private cut = true;
  /** The coast's train and lighthouse. */
  private coast = new CoastLive(this.paint, this.glow, this.quad);
  /** The bay's airliners. */
  private bay = new BayLive(this.paint, this.glow, this.quad);
  /** Emptied meshers and the index they're sorted with, kept for the next stretch. */
  private spare: Mesher[] = []; private spareIn: Mesher[] = []; private order = new Uint32Array(1 << 16);
  /** `send` gives a geometry's newest attributes to the graphics card at once; its arrays are used again straight after. */
  constructor(private send: (g: THREE.BufferGeometry) => void) { signs(); citySigns(); this.root.add(this.sky.root, this.oncoming.root, this.coast.root, this.bay.root, this.lights.mesh);
    // The train runs below the road: it can't be seen in it.
    this.coast.root.traverse((o) => o.layers.set(1));
  }

  /** Build what's missing around (leg, s). Call every frame; `budget` Infinity finishes everything now (loading, or a test stage). True when there was nothing to do. */
  update(leg: Leg, s: number, previous: Leg | null, budget = 1): boolean {
    if (budget === Infinity) this.cut = true;
    const step = Math.floor(s / 10);
    if (leg !== this.lastLeg || step !== this.lastS || budget === Infinity) { this.lastLeg = leg; this.lastS = step; this.plan(leg, s, previous, budget === Infinity); }
    const all = budget === Infinity, stop = performance.now() + SLICE; let idle = true;
    do {
      if (!this.job) {
        const next = this.missing();
        if (!next) return idle;
        this.job = this.start(next.key, next.leg, next.from, next.twin, !all);
      }
      idle = false; this.job.steps.shift()!();
      if (!this.job.steps.length) this.job = null;
    } while (all || performance.now() < stop);
    return false;
  }

  private missing(): World['want'][number] | undefined { for (let i = 0; i < this.want.length; i++) if (!this.built.has(this.want[i]!.key)) return this.want[i]; return undefined; }

  /** Nobody can tell this one's there: out of the picture, or all but dissolved in the air. */
  private lost(b: Built): boolean {
    const m = b.root.children[0]; if (!m?.visible) return true;
    const far = this.at ? 1 - this.at[b.place] : 0;
    return Math.exp(-Math.max(0, this.eye.distanceTo(b.root.position) - CHUNK * 0.6) * shared.uHazeDensity.value * (1 + 1.7 * far)) < 0.09;
  }

  private plan(leg: Leg, s: number, previous: Leg | null, now: boolean): void {
    // Thick air hides the distance, so there's less to build.
    const ahead = clamp(2.6 / shared.uHazeDensity.value, 640, 1280), want: World['want'] = [];
    const add = (l: Leg, a: number, b: number): void => {
      for (let f = Math.max(0, Math.floor(a / CHUNK) * CHUNK); f < Math.min(l.length, b); f += CHUNK) {
        // Its end depends on what follows, which isn't known until you're on it.
        if (l !== leg && !l.next.length && l.at(l.length).half > l.half + 0.5 && f > l.length - 800) break;
        want.push({ key: `${l.spec.id}:${f}`, leg: l, from: f, twin: l.offset ? (l.offset < 0 ? 1 : -1) : 0 });
      }
    };
    add(leg, s - BEHIND, s + ahead);
    // The branch you didn't take stays until it's out of sight or the air has it. Nothing new is built there once you're past the split.
    if (previous && leg.twin && s < 1100) {
      const n = want.length; add(leg.twin, 0, 800);
      for (let i = want.length - 1; i >= n; i--) { const b = this.built.get(want[i]!.key); if (b ? s > 200 && this.lost(b) : !now && s > 40) want.splice(i, 1); }
    }
    if (previous && s < BEHIND) add(previous, previous.length + s - BEHIND, previous.length);
    const over = s + ahead - leg.length;
    // Two roads at once: the far end of each is haze. From up on the pass only the road itself goes on: a town standing behind the cedars would give the mountain away, so it comes as the trees thin out.
    if (over > 0) for (const n of leg.next) add(n, 0, Math.min(over, leg.spec.place === 'touge' && n.spec.place !== 'touge' ? HOLD + (800 - HOLD) * (1 - smooth(30, 200, leg.length - s)) : 800));
    this.want = want;
    const keep = new Set(want.map((w) => w.key));
    for (const [k, b] of this.built) {
      if (keep.has(k)) { if (b.gone < Infinity) { b.gone = Infinity; this.lights.fade(k, Infinity); } }
      else if (now || this.parked || this.lost(b)) this.drop(k, b);
      else if (b.gone === Infinity) { b.gone = shared.uTime.value; this.lights.fade(k, b.gone); } // still in view: let it sink into the paper
    }
    if (this.job && !keep.has(this.job.key)) this.abandon();
  }

  private drop(k: string, b: Built): void { this.root.remove(b.root); b.dispose(); this.lights.remove(k); this.built.delete(k); this.row.splice(this.row.indexOf(b), 1); }

  private abandon(): void { const j = this.job; if (!j) return; this.job = null; for (const g of j.geos) g.dispose(); this.tidy(j); }
  private tidy(j: Job): void { this.spare.push(j.ctx.solid); this.spareIn.push(j.inside); }
  private start(key: string, leg: Leg, from: number, twin: -1 | 0 | 1, fresh: boolean): Job {
    const to = Math.min(leg.length, from + CHUNK), at = leg.at((from + to) / 2), origin = new THREE.Vector3(at.x, at.y, at.z);
    const ctx: ChunkCtx = { leg, from, to, twin, rng: new Rng(leg.spec.seed).fork(`chunk${from}`), solid: this.spare.pop()?.reset(origin) ?? new Mesher(origin), glows: new Glows(origin) }, inside = this.spareIn.pop()?.reset(origin) ?? new Mesher(origin);
    const job: Job = { key, ctx, origin, inside, fresh, steps: [], geos: [] };
    const more = (g: Generator<void, void>): void => { if (!g.next().done) job.steps.unshift(() => more(g)); };
    job.steps = [...roadJobs(ctx, inside).map((f) => () => { const g = f(); if (g) more(g); }), () => { const g = PLACES[leg.spec.place](ctx); if (g) more(g); }, () => more(this.finish(job))];
    return job;
  }

  /** Turns what the builders drew into something that can be drawn, a little at a time: sort it, then send it to the graphics card one attribute after another. */
  private *finish(job: Job): Generator<void, void> {
    const { ctx, inside, origin, geos } = job, meshes: THREE.Mesh[] = [], hulls: Hull[] = [], mirrored: number[] = [], turn = ctx.leg.at((ctx.from + ctx.to) / 2).heading;
    for (const m of [ctx.solid, inside]) if (!m.empty) {
      const parts = m.views(), n = parts.position.count, geo = new THREE.BufferGeometry(); if (n > this.order.length) this.order = new Uint32Array(n * 2);
      const index = this.order.subarray(0, n), found = yield* survey(parts, index, origin, turn);
      geo.boundingSphere = found.hull.ball; geos.push(geo); hulls.push(found.hull); mirrored.push(found.mirrored);
      for (const [name, a] of Object.entries(parts)) { yield; geo.setAttribute(name, a); this.send(geo); a.array = GONE; }
      yield; const order = new THREE.BufferAttribute(index, 1); geo.setIndex(order); this.send(geo); order.array = GONE;
      const mesh = new THREE.Mesh(geo, this.paint); mesh.frustumCulled = false; mesh.name = m === inside ? 'inside' : ''; meshes.push(mesh);
    }
    // All of a leg's loose things go with its second stretch, where most of them stand.
    let loose: Standing | null = null; if (ctx.from === CHUNK && looseOf(ctx.leg).length) { yield; loose = new Standing(ctx.leg, origin, ctx.glows); geos.push(loose.geo); }
    yield; this.place(job, meshes, hulls, mirrored, loose); this.tidy(job);
  }

  private place({ key, ctx, origin, fresh, geos }: Job, meshes: THREE.Mesh[], hulls: Hull[], mirrored: number[], loose: Standing | null): void {
    const root = new THREE.Group(), leg = ctx.leg, born = fresh ? shared.uTime.value : -1e9, l = LAMPS[leg.spec.place];
    root.position.copy(origin);
    // Each stretch is lit by its own lamps, whatever road the car is on: the shared uniforms are swapped round its draw and put back.
    const lamps = new THREE.Vector4(l.gap, l.d, l.h, l.both ? 1 : 0), was = { lamps: new THREE.Vector4(), half: 0, tunnel: 0, density: 0, end: 0, on: 0, from: 0, join: new THREE.Vector3(), route: new THREE.Vector3(), haze: new THREE.Vector3() }, last = lampEnd(leg), me: Built = { key, leg, from: ctx.from, root, hulls, place: leg.spec.place, gone: Infinity, loose, dispose: () => { for (const g of geos) g.dispose(); } };
    const own = (mesh: THREE.Mesh, tunnel: number, mirrored: number): void => {
      mesh.onBeforeRender = (_r, _s, _c, geo, material) => {
        geo.setDrawRange(0, shared.uMirror.value > 1.5 ? mirrored : Infinity);
        was.lamps.copy(shared.uLamps.value); was.half = shared.uHalf.value; was.tunnel = shared.uTunnel.value; was.end = shared.uLampEnd.value; was.on = shared.uLampOn.value; shared.uLampOn.value = 1; was.from = shared.uLampFrom.value; was.join.copy(shared.uLampJoin.value); lampJoin(leg); was.route.copy(shared.uRoute.value); shared.uRoute.value.set(leg.start - MIDWAY, leg.shift, leg.length);
        shared.uLamps.value.copy(lamps); shared.uHalf.value = leg.half; shared.uTunnel.value = tunnel; shared.uLampEnd.value = tunnel ? 1e9 : last; this.shore.set(leg, this.lastLeg); shared.uBorn.value = clamp((shared.uTime.value - born) / BLOOM, 0, 1) * (1 - clamp((shared.uTime.value - me.gone) / FADE, 0, 1));
        // A place you haven't reached yet sinks into the far backdrop of the one you're in, and clears as its own air takes over.
        const far = this.at ? 1 - this.at[leg.spec.place] : 0, d = shared.uHazeDensity, h = shared.uHaze.value; was.density = d.value; was.haze.copy(h);
        d.value *= 1 + 1.7 * far; h.lerp(shared.uFar.value, 0.3 * far);
        (material as THREE.ShaderMaterial).uniformsNeedUpdate = true;
      };
      mesh.onAfterRender = () => { shared.uSink.value.set(1e9, 1, 0, -1e9); shared.uLamps.value.copy(was.lamps); shared.uHalf.value = was.half; shared.uTunnel.value = was.tunnel; shared.uBorn.value = 1; shared.uLampEnd.value = was.end; shared.uLampOn.value = was.on; shared.uLampFrom.value = was.from; shared.uLampJoin.value.copy(was.join); shared.uRoute.value.copy(was.route); shared.uHazeDensity.value = was.density; shared.uHaze.value.copy(was.haze); };
    };
    meshes.forEach((m, i) => { own(m, m.name === 'inside' ? 1 : 0, mirrored[i]!); root.add(m); });
    if (loose) { const m = new THREE.Mesh(loose.geo, this.paint); m.frustumCulled = false; own(m, 0, Infinity); root.add(m); }
    this.lights.add(key, ctx.glows, leg.spec.place, born);
    root.visible = !this.parked; this.root.add(root); root.updateMatrixWorld(true);
    this.built.set(key, me); this.row.push(me);
  }

  /** Per frame, before drawing. */
  frame(leg: Leg, s: number, at: PlaceMix, speed: number, camera: THREE.PerspectiveCamera): void {
    // A car's lamps are its own road's, and near a join what both roads share, so the change of place never shows on it.
    shared.uLampEnd.value = lampEnd(leg); shared.uLampOn.value = 1; lampJoin(leg);
    for (let i = 0; i < this.row.length; i++) { const b = this.row[i]!; if (b.gone < Infinity && (shared.uTime.value - b.gone > FADE || !b.root.children[0]?.visible)) { this.drop(b.key, b); i--; } }
    this.shore.frame(this.row, CHUNK, leg, s, at, this.cut); this.cut = false; for (let i = 0; i < this.row.length; i++) { const b = this.row[i]!; this.lights.dim(b.key, this.shore.light(b.leg, b.from + CHUNK / 2)); }
    this.at = at; this.eye.copy(camera.position); this.sight.look(camera); for (let n = 0; n < this.row.length; n++) { const b = this.row[n]!; for (let i = 0; i < b.hulls.length; i++) this.sight.sort(b.root.children[i] as THREE.Mesh, b.hulls[i]!); }
    this.sky.frame(leg, s, at); this.oncoming.frame(leg, s); this.coast.frame(leg, s, speed); this.bay.frame(leg, s, speed); shared.uHalf.value = leg.at(s, this.here).half;
    this.lights.frame(camera.position, at, this.moving);
  }
  private moving = (base: THREE.Vector3, at: Float32Array, color: Float32Array, size: Float32Array): number => this.oncoming.lights(base, at, color, size);
  /** Something light was run into: send it flying. */
  knock(e: Extract<SimEvent, { t: 'knock' }>): void { const key = `${e.leg.spec.id}:${CHUNK}`; this.built.get(key)?.loose?.hit(e, (first, n) => this.lights.douse(key, first, n)); }
  /** Move whatever is still in the air. */
  toss(dt: number): void { for (let i = 0; i < this.row.length; i++) this.row[i]!.loose?.step(dt); }
  /** Is that stretch of road there to be seen? */
  there(leg: Leg, s: number): boolean { for (let i = 0; i < this.row.length; i++) { const b = this.row[i]!; if (b.leg === leg && b.from <= s && s < b.from + CHUNK && b.gone === Infinity) return this.shore.dry(leg, s); } return false; }
  /** Put the road away and leave the sky, while something else (the rest area) stands in its place. */
  park(on: boolean): void { this.parked = on; for (const b of this.built.values()) b.root.visible = !on; this.oncoming.root.visible = this.lights.mesh.visible = !on; this.coast.root.visible = !on; if (on) this.bay.clear(); this.sky.snap(); }
  /** Forget everything, for a new night. */
  clear(): void { this.sky.snap(); this.shore.clear(); this.coast.clear(); this.bay.clear(); for (const b of this.built.values()) { this.root.remove(b.root); b.dispose(); } this.built.clear(); this.row.length = 0; this.lights.clear(); this.abandon(); this.want = []; this.lastLeg = null; }
  dispose(): void { this.clear(); this.sky.dispose(); this.oncoming.dispose(); this.coast.dispose(); this.bay.dispose(); this.lights.dispose(); this.quad.dispose(); disposeSigns(); }
}
