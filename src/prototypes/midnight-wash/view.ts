import * as THREE from 'three';
import { carHere, fetchCar, makeCar, makeTraffic, type CarLook, type CarModel } from './cars/cars';
import { roadFrame } from './core/fractions';
import type { Leg } from './core/leg';
import type { CarState, TrafficCar } from './core/types';
import { clamp, lerp, smooth } from './core/rng';
import { weatherNow } from './core/weather';
import { sendArt } from './cars/liveries';
import { ChaseCamera } from './fx/camera';
import { Fx } from './fx/fx';
import { Hero } from './fx/hero';
import type { Game } from './game';
import { asleep, applyMood, shared } from './paint/materials';
import { Night } from './paint/mood';
import { Glows } from './paint/mesher';
import { Painter } from './paint/painter';
import { racesIn, wears } from './run/cars';
import { rivalById, RIVALS } from './run/rivals';
import { type Lot, makeParking, quadGlows, restPaints, type Parking } from './world/parking';
import { CharmsHung } from './world/charms';
import { turning } from './world/parking/sign';
import { ARRIVE, LEAVE, PARKED, Way, type Pose } from './world/parking/way';
import { Stage } from './world/shrine/stage';
import { shot } from './world/shrine/shot';
import { DOOR, T as SHOW, type Visit } from './world/shrine/visit';
import { charmSketch } from './ui/things';
import { Parcels } from './world/parcel';
import { signs } from './world/signs';
import { World } from './world/world';

/** Draws the game: owns the renderer and every visible thing. Reads the sim, never changes it. */
export class View {
  readonly scene = new THREE.Scene();
  readonly chase = new ChaseCamera();
  readonly painter: Painter;
  readonly world = new World((g) => this.painter.send(g));
  readonly fx = new Fx(); readonly parcels = new Parcels(); readonly charms = new CharmsHung(); private there = (leg: Leg, s: number): boolean => this.world.there(leg, s);
  you: CarModel; rival: CarModel | null = null;
  private night = new Night(); /** How the garage shows your car. */ hero = new Hero();
  private heard = -1; private rivalId = ''; private mine = 'hachi';
  /** The cat from the last rest area is behind your back window. It gets down at the next one. */
  private rider = false;
  private traffic = grounded(makeTraffic()); private seen: TrafficCar[] = [];
  private p = [0, 0, 0]; private f = roadFrame();
  /** The rest area for this kind of road, made as you pull in. Shown instead of the road while `parked`. */
  private way: Way | null = null; private sat = false; /** How far the page pushes your car to the right, in widths of the window. */ private aside = 0; private rest: Parking | null = null; private paints = restPaints(); private next: { key: string; steps: Generator<void, Parking> } | null = null;
  /** The shrine, kept beside the rest area while you're between nights; what moves there; and the car that comes out. */
  private shrine: Parking | null = null; private stage: Stage | null = null; /** You're there. */ private up = false; private prize: { id: string; car: CarModel; seen: number } | null = null; /** Whose engine it is that's heard. */ engine: string | null = null;
  private parked = false; private parkTime = 0;
  /** Tests can put the camera anywhere: called after the chase camera each frame. */
  override: ((c: THREE.PerspectiveCamera) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, private game: Game) {
    this.painter = new Painter(canvas); this.painter.errands.push(sendArt, (r) => signs().send(r));
    this.you = grounded(makeCar({ id: 'hachi' }), true);
    this.scene.add(this.world.root, this.you.root, this.traffic.root, this.fx.root, this.parcels.root, this.charms.root, this.paints.sample);
  }
  /** Tests can put the cat in the back. */
  rides(on: boolean): void { this.rider = on; }
  get riding(): boolean { return this.rider; }
  /** Swap the player's car. */
  drive(look: CarLook): void { const n = ++this.asked; if (carHere(look)) this.swap(look); else void fetchCar(look).then(() => { if (n === this.asked && !this.gone) this.swap(look); }); }
  private asked = 0; private gone = false;
  private swap(look: CarLook): void { this.mine = look.id; this.way = null; this.scene.remove(this.you.root); this.old.push(this.you); this.you = grounded(makeCar(look), true); this.scene.add(this.you.root); }
  /** Cars you've stepped out of. Thrown away only once the new one's been drawn: until then they keep its shaders, which would have to be made again. */
  private old: CarModel[] = [];
  private tow(): void { for (const c of this.old) c.dispose(); this.old.length = 0; }
  /** The sim was replaced. */
  reset(): void { this.next = null; this.unpost(); this.rider = false; this.night.snap(); this.world.clear(); this.fx.clear(); this.parcels.clear(); this.charms.clear(); }
  /** Build everything in sight at once (loading, or a test stage). */
  fill(): void { const s = this.game.sim; this.world.update(s.leg, s.car.s, s.previous, Infinity); }

  /** Meet everything once, before the night starts. Resolves when the shaders are made. */
  warm(): Promise<void> { this.traffic.stock(); return this.painter.warm(this.scene, this.chase.camera); }

  private stand(m: CarModel, c: CarState, dt: number): void {
    const f = c.leg.at(c.s, this.f); c.leg.place(c.s, c.d, 0, this.p); m.root.position.set(this.p[0]!, this.p[1]!, this.p[2]!);
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); // sideways on a hill, it's the doors that tilt
    m.root.rotation.set(Math.atan(f.slope * cy - f.bank * sy), -(f.heading + c.yaw), -(f.bank * cy + f.slope * sy), 'YXZ'); m.update(c, dt);
  }

  /** Your car as it's driven round the rest area, or null when it isn't; and the lever that was pulled this very frame. For the sound. */
  rolling: CarState | null = null; click: 'gear' | 'brake' | null = null;
  /** Pull into (or out of) the parking area. */
  park(on: boolean): void {
    const up = on && this.game.phase === 'shrine'; if (on === this.parked && up === this.up) return; if (this.up) this.descend(); this.up = up; this.sat = !this.game.film;
    this.parked = on; this.parkTime = 0; if (up) { this.ready('shrine', Infinity); this.set(); this.stage!.root.visible = true; }
    // Between nights the car is at home in town; otherwise it's wherever the road has got to.
    const place = this.game.phase === 'garage' ? 'inner' : this.game.sim.leg.spec.place; if (on && !up) this.ready(place, Infinity);
    if (this.rest) this.rest.root.visible = on && !up; if (this.shrine) this.shrine.root.visible = up;
    this.world.park(on); if (this.post) this.post.root.visible = !on; this.traffic.root.visible = this.fx.root.visible = this.parcels.root.visible = this.charms.root.visible = !on; if (on) shared.uBeacon.value.x = 0; if (this.rival) this.rival.root.visible = !on;
    if (on) this.rider = this.game.phase === 'parking'; // it was asleep on your bonnet. You could hardly leave it there
    if (on) this.signal(0); else { this.rolling = null; shared.uLampOn.value = 1; this.you.root.rotation.set(0, 0, 0); this.you.hop = 1; this.chase.camera.clearViewOffset(); this.chase.snap(); }
  }
  /** The sign you turn in at, on roads that have a rest area. */
  private post: { leg: Leg; root: THREE.Group } | null = null; private quad = new THREE.PlaneGeometry(2, 2);
  private signpost(leg: Leg): void {
    if (this.post && (this.post.leg !== leg || this.post.leg.spec.kind !== 'parking')) this.unpost(); if (this.post || leg.spec.kind !== 'parking') return;
    const s = turning(leg, (g) => quadGlows(this.quad, g)), root = new THREE.Group(), solid = new THREE.Mesh(s.solid, this.paints.ground), glow = new THREE.Mesh(s.glow, this.paints.lights); root.position.copy(s.at); solid.frustumCulled = glow.frustumCulled = false; glow.renderOrder = 5; root.add(solid, glow); this.scene.add(root); this.post = { leg, root };
  }
  /** What your indicator throws into the night, in time with its glass (celMaterial): the glass alone is lost beside the brake lamps. */
  private amber: THREE.Mesh | null = null;
  private signal(side: number): void {
    const on = side !== 0 && (shared.uTime.value * 1.45) % 1 < 0.52; if (this.amber) this.amber.visible = on; if (!on) return;
    if (!this.amber) { const g = new Glows(new THREE.Vector3()); g.add([0, 0, 0], [1, 0.4, 0.04], 0.5, 1); this.amber = new THREE.Mesh(quadGlows(this.quad, g), this.paints.lights); this.amber.frustumCulled = false; this.amber.renderOrder = 5; this.scene.add(this.amber); }
    const p = this.you.points.tail[side < 0 ? 0 : 1]!; this.you.spot(this.amber.position.set(p.x + side * 0.1, p.y + 0.05, p.z + 0.12), this.amber.position);
  }
  private unpost(): void { const p = this.post; this.post = null; if (p) { this.scene.remove(p.root); for (const o of p.root.children) (o as THREE.Mesh).geometry.dispose(); } }
  /** Builds the rest area you're coming to, `ms` at a time, so pulling in never waits for it. */
  private ready(place: Lot, ms: number): void {
    const up = place === 'shrine', key = up ? place : `${place} ${this.mine}`, had = up ? this.shrine : this.rest; if (had && (up || `${had.place} ${had.beside}` === key)) return;
    if (this.next?.key !== key) { this.next = { key, steps: makeParking(place, this.mine, this.paints) }; if (ms < Infinity) return; }
    const stop = performance.now() + ms;
    do { const r = this.next.steps.next(); if (!r.done) continue; if (had) { this.scene.remove(had.root); had.dispose(); } r.value.root.visible = false; this.scene.add(r.value.root); if (ms < Infinity) this.painter.soon(r.value.root); if (up) { this.shrine = r.value; this.set(); } else this.rest = r.value; this.next = null; return; } while (performance.now() < stop);
  }
  /** What moves at the shrine, its paint mixed while you're still reading something else. */
  private set(): void { if (this.stage) return; this.stage = new Stage(charmSketch(96)); this.scene.add(this.stage.root); this.stage.root.visible = false; if (!this.up) this.painter.mix(this.stage.root, this.scene, this.chase.camera); }
  /** Down from the shrine again: the prize goes, and the place itself stays until you drive. */
  private descend(): void { this.up = false; if (this.stage) this.stage.root.visible = false; if (this.prize) { this.scene.remove(this.prize.car.root); this.prize.car.dispose(); this.prize = null; } this.engine = null; this.rolling = null; shared.uLampOn.value = 1; this.chase.camera.clearViewOffset(); }
  /** Kept until you leave the game: its shaders go with it, and there'd be a stop at every rest area while they're made again. */
  private raze(): void { if (this.stage) { this.scene.remove(this.stage.root); this.stage.dispose(); this.stage = null; } }
  /** The shrine, as the visit has it this moment. */
  private atShrine(V: Visit, dt: number): void {
    const R = this.shrine!, W = weatherNow(this.game.sim), c = this.game.sim.car, cam = this.chase.camera, you = this.you, T = you.points.tyres;
    applyMood(this.night.mood(150, 'touge', W, dt), 'touge'); V.tall = cam.aspect < 1; shared.uMoonAt.value.set(V.tall ? -5 : -13, V.tall ? 19 : 20.5, 1); shared.uElectric.value *= V.lamps; shared.uTime.value += dt; shared.uWet.value = 0.62; shared.uRain.value = 0; shared.uTunnel.value = 0;
    const pose = (m: CarModel, P: Pose, on: number, brake: boolean, rev: number): CarState => {
      m.root.position.set(P.x, 0, P.z); m.root.rotation.set(0, -P.heading, 0, 'YXZ'); m.cat = null; m.blink = 0; m.power = Math.max(0.001, on);
      const s: CarState = { ...c, body: c.stats.bodyMax, /* whatever the last night did to yours */ s: R.playerSpot.s + P.x, d: P.z, speed: Math.abs(P.v), vs: P.v, vd: 0, yaw: 0, steer: P.steer / 0.42, throttle: P.v * P.ax > 0 ? 0.6 : 0, braking: brake, boosting: false, slide: 0, ax: P.ax, ay: P.ay, rev, heave: 0, scrape: 0, bite: 0, flash: 0, draft: 0 }; m.update(s, dt); return s;
    };
    const P = V.yours({ front: T[0]!.z, rear: T[2]!.z }), coming = V.part === 'in', stopping = coming && P.ax < -1, lamps = coming ? 1 : V.part === 'idle' ? 1 - smooth(0.15, 0.5, V.t) : 0, mine = pose(you, P, lamps, stopping, coming ? clamp(0.14 + Math.abs(P.v) * 0.04, 0.12, 0.8) : 0.12); let from = P;
    this.rolling = coming ? { ...mine, s: c.s, d: 0 } : null; this.engine = V.came; this.click = null;
    if (this.prize && this.prize.id !== V.prize) { this.scene.remove(this.prize.car.root); this.prize.car.dispose(); this.prize = null; }
    if (V.prize && !this.prize && carHere({ id: V.prize })) { const car = grounded(makeCar({ ...wears(V.prize, this.game.save.paint[V.prize] ?? 0), parts: [] }), true); this.prize = { id: V.prize, car, seen: 0 }; this.scene.add(car.root); }
    const Z = this.prize, out = V.prize !== null && Z?.id === V.prize;
    if (out && Z) {
      // Painted a few times behind the light before anybody's let see it, so nothing waits for it when it comes.
      if (!V.ready && ++Z.seen > 3) V.ready = true; const A = Z.car.points.tyres, Q = V.theirs({ front: A[0]!.z, rear: A[2]!.z }), s = pose(Z.car, Q, V.lit, Q.ax < -1.5 && Q.v > 0, V.rev); this.rolling = V.rev > 0 && !V.over ? { ...s, s: c.s, d: 0, throttle: V.rev > 0.3 ? 0.7 : 0.1 } : null; this.engine = Z.id; if (V.lit > 0) from = Q;
    }
    R.shine(out && V.lit > 0 ? Z!.car : you, out && V.lit > 0 ? V.lit : lamps, stopping ? 1 : 0, 0, cam.position);
    // Your headlamps as you come; then whatever's shining out of the door.
    if (coming || (V.part === 'idle' && lamps > 0)) { const x = Math.sin(from.heading), z = -Math.cos(from.heading); shared.uBeam.value = lamps * 0.5; shared.uBeamAt.value.set(from.x + x * 2, 0.65, from.z + z * 2); shared.uBeamDir.value.set(x, -0.055, z).normalize(); }
    else {
      // Out of the door, until the new one's through it. Then it stands in light from your side, or all you'd see of it would be its outline.
      const k = smooth(SHOW.burst - 0.1, SHOW.burst + 0.15, V.part === 'open' ? V.t : 0); if (k < 1) { shared.uBeam.value = V.glare * clamp(V.lift / 1.2, 0, 1) * 0.5 * (1 - k); shared.uBeamAt.value.set(0, 1.5, DOOR.z - 2.5); shared.uBeamDir.value.set(0, -0.02, 1).normalize(); }
      else { shared.uBeam.value = 0.1 * smooth(SHOW.burst + 0.15, SHOW.stop, V.t); shared.uBeamAt.value.set(cam.position.x + 3.2, 2.6, cam.position.z + 1); shared.uBeamDir.value.set(from.x, 0.6, from.z).sub(shared.uBeamAt.value).normalize(); }
    }
    this.stage!.move(V, you, out && Z ? Z.car : null, dt); shot(V, cam, shared.uTime.value, this.chase.shakeOn && !this.fx.calm ? V.shake : 0, this.fx.calm); this.override?.(cam);
    { const p = this.spot.set(0, DOOR.h * 0.5, DOOR.z).project(cam), x = p.x, y = p.y, w = this.spot.set(DOOR.w / 2, DOOR.h * 0.5, DOOR.z).project(cam).x; V.onplace((x + 1) / 2, (1 - y) / 2, w - x); }
    R.update(dt);
  }
  private spot = new THREE.Vector3();
  private restArea(dt: number): void {
    const R = this.rest!, W = weatherNow(this.game.sim), spec = this.game.sim.leg.spec, c = this.game.sim.car, cam = this.chase.camera;
    applyMood(this.night.mood(this.game.clock, spec.place, W, dt), spec.place);
    shared.uTime.value += dt; shared.uWet.value = Math.max(0.5, W.wet); shared.uRain.value = 0; shared.uTunnel.value = 0;
    // Driving in or out, if that's what we're watching; otherwise backed in, as people do here, with the bonnet where you can see who's on it.
    const F = this.game.film, t = F?.t ?? 0, you = this.you, moving = F && !F.done, P = F && (moving || F.what === 'out') ? (this.way ??= new Way({ front: you.points.tyres[0]!.z, rear: you.points.tyres[2]!.z })).at(F.what, t) : STOOD, S = R.playerSpot;
    you.root.position.set(S.position.x + P.x, 0, S.position.z + P.z); you.root.rotation.set(0, -P.heading, 0, 'YXZ');
    const slowing = Math.abs(P.v) > 0.05 && P.v * P.ax < -2, reverse = F?.what === 'in' && t > ARRIVE.turn && !F.done ? 1 : 0, lamps = !F ? 0 : F.what === 'in' ? 1 - smooth(ARRIVE.end + 0.1, ARRIVE.end + 0.45, t) : smooth(0, 0.12, t);
    const brake = slowing || (F && (F.what === 'in' ? Math.abs(t - ARRIVE.turn) < 0.14 || (t >= ARRIVE.end && t < ARRIVE.end + 0.3) : t < LEAVE.go)) ? 1 : 0, garage = this.game.phase === 'garage';
    // The cat waits for the engine to stop; and when it starts, it's off the bonnet before the car is out of the bay.
    you.hop = !F ? 1 : F.what === 'in' ? clamp((t - ARRIVE.end - 0.25) / 0.42, 0, 1) : 1 - clamp(t / 0.34, 0, 1); you.cat = garage || !you.hop ? null : 'bonnet'; you.blink = 0;
    const car: CarState = { ...c, ...(garage && { body: c.stats.bodyMax }), s: S.s + P.x, d: S.d + P.z, speed: Math.abs(P.v), vs: P.v, vd: 0, yaw: 0, steer: F ? P.steer / 0.42 : 0.3 * smooth(0, 1, this.parkTime), throttle: P.v * P.ax > 0 ? 0.6 : 0, braking: !!brake, boosting: false, slide: 0, ax: P.ax, ay: P.ay, rev: moving ? clamp(0.14 + Math.abs(P.v) * 0.042 + (P.v * P.ax > 0 ? 0.12 : 0), 0.12, 0.8) : 0.12, heave: 0, scrape: 0, bite: 0, flash: this.hero.wink, draft: 0 }; you.update(car, dt);
    this.click = F?.what === 'in' && t >= ARRIVE.turn && t - dt < ARRIVE.turn ? 'gear' : !this.sat && F?.done ? 'brake' : null; this.rolling = moving || this.click ? { ...car, s: c.s, d: 0 } : null;
    if (!this.sat && F?.done) { this.sat = true; you.thump?.(0.3); } R.shine(you, lamps, brake, reverse, cam.position);
    { const a = P.heading, x = Math.sin(a), z = -Math.cos(a); shared.uBeam.value = lamps * 0.5; shared.uBeamAt.value.set(you.root.position.x + x * 2, 0.65, you.root.position.z + z * 2); shared.uBeamDir.value.set(x, -0.055, z).normalize(); }
    // The camera waits further back, and has come to where the page wants it by the time the car's in its bay. Leaving, it turns its head after you.
    if (!F || F.over) this.parkTime += dt; const v = R.camera(this.parkTime, cam.aspect), tall = cam.aspect < 1, off = F ? (F.what === 'in' ? 1 - smooth(0.8, ARRIVE.end, t) : smooth(0, LEAVE.end + 0.5, t)) : 0; let up = cam.aspect < 0.8 ? 300 : 0, over = garage || tall ? 0 : this.aside;
    if (F && off > 0) { const to = F.what === 'in' ? (tall ? IN_TALL : IN_WIDE) : tall ? OUT_TALL : OUT_WIDE; v.position.x += to[0]! * off; v.position.y += to[1]! * off; v.position.z += to[2]! * off; v.look.x += to[3]! * off; v.look.y += to[4]! * off; v.look.z += to[5]! * off; up *= 1 - (F.what === 'in' ? 0.6 : 0.4) * off; }
    if (F && off > 0) { const k = F.what === 'in' ? (tall ? 0.95 : 0.8) * (1 - smooth(1.5, ARRIVE.end, t)) : 0.5 * off, q = you.root.position; v.look.x += (q.x - v.look.x) * k; v.look.z += (q.z - v.look.z) * k; }
    if (F) over *= F.what === 'in' ? smooth(ARRIVE.end - 0.7, ARRIVE.end + 0.3, t) : 1 - off;
    cam.position.copy(v.position); cam.up.set(0, 1, 0); cam.lookAt(v.look); cam.fov = lerp(v.fov, v.fov + 3, off);
    // On a phone the page covers the bottom: look at the same thing, higher up. In a narrow window it covers the left: further right.
    if (up || over) cam.setViewOffset(1000 * cam.aspect, 1000, -over * 1000 * cam.aspect, up, 1000 * cam.aspect, 1000); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    this.hero.frame(cam, v.look, you, dt); this.override?.(cam); R.update(dt);
  }

  update(dt: number, lookBack: boolean): void {
    if (this.parked) { const V = this.game.visit; if (this.up && V) this.atShrine(V, dt); else { this.restArea(dt); this.ready('shrine', 2); } return; }
    // Between these two, everything that reads the sim sees this instant rather than its last step.
    const sim = this.game.sim; sim.show(); try { this.road(sim, dt, lookBack); } finally { sim.real(); }
  }
  private road(sim: Game['sim'], dt: number, lookBack: boolean): void {
    const c = sim.car;
    const idle = this.world.update(sim.leg, c.s, sim.previous), phase = this.game.phase;
    // Whenever the road ahead is finished, get on with wherever you'll stop next: the shop on this leg (well clear of the fork), or home.
    if (idle && (phase !== 'drive' || (this.game.run.shop && c.s > 100))) { this.ready(phase === 'drive' ? sim.leg.spec.place : 'inner', 2); if (phase === 'title' && !this.stage) this.set(); else if (phase === 'title' && !this.next) this.ready('shrine', 2); }
    if (phase === 'drive' && this.shrine) { this.scene.remove(this.shrine.root); this.shrine.dispose(); this.shrine = null; }
    this.signpost(c.leg);
    const spec = c.leg.spec, W = weatherNow(sim), clock = this.game.clock;
    shared.uAsleep.value = asleep(clock);
    shared.uWet.value = W.wet; shared.uRain.value = W.rain; applyMood(this.night.mood(clock, spec.place, W, dt), spec.place); // the fog reads the rain
    shared.uTime.value += dt;
    shared.uTunnel.value += ((c.leg.inTunnel(c.s + 8) ? 1 : 0) - shared.uTunnel.value) * Math.min(1, dt * 6);
    this.you.cat = this.rider ? 'shelf' : null; this.you.blink = this.game.film?.blink ?? 0; this.stand(this.you, c, dt);
    this.signal(this.you.blink ?? 0);
    if (idle && phase === 'drive') this.wings();
    if (sim.rival && sim.rival.id !== this.rivalId) this.enter(sim.rival.id); const foe = sim.rival?.id === this.rivalId ? this.rival : null;
    if (this.rival) this.rival.root.visible = !!foe; if (foe) this.stand(foe, sim.rival!, dt);
    // Cars on a road that isn't drawn (the branch you didn't take, gone into the haze) would be driving through the air.
    this.seen.length = 0; for (const t of sim.traffic) if (t.leg === c.leg || this.world.there(t.leg, t.s)) this.seen.push(t);
    this.traffic.calm = this.fx.calm; this.traffic.update(this.seen, dt, this.you.root.position);
    if (sim.time !== this.heard) { this.heard = sim.time; for (const e of sim.events) if (e.t === 'knock') this.world.knock(e); } this.world.toss(dt * this.game.rate);
    this.charms.calm = this.fx.calm; this.charms.root.visible = phase === 'drive' || phase === 'reward'; this.charms.update(sim, this.you, this.there, dt * this.game.rate);
    this.parcels.calm = this.fx.calm; if (this.parcels.update(sim, this.you, this.there, dt * this.game.rate)) { this.you.thump?.(0.55); this.chase.land(); }
    this.chase.events(sim.events); this.chase.over = Math.max(0, this.you.tall - 1.42); this.chase.update(sim, dt, lookBack);
    this.override?.(this.chase.camera);
    const f = c.leg.at(c.s, this.f), a = f.heading + c.yaw;
    shared.uBeamAt.value.set(this.you.root.position.x + Math.sin(a) * 2, this.you.root.position.y + 0.65, this.you.root.position.z - Math.cos(a) * 2);
    shared.uBeamDir.value.set(Math.sin(a), f.slope - 0.055, -Math.cos(a)).normalize(); shared.uBeam.value = c.flash > 0 ? 2.4 : 1;
    shared.uRush.value = this.fx.calm ? Math.min(1.06, Math.max(0, (Math.abs(c.speed) - 6) / 16)) : Math.min(1, Math.max(0, (Math.abs(c.speed) - 16) / 28)); // how far passing light smears into one; with reduced motion sooner, and all of it
    shared.uBoost.value += ((c.boosting ? 1 : 0) - shared.uBoost.value) * Math.min(1, dt * (c.boosting ? 9 : 3));
    { const ch = Math.cos(f.heading), sh = Math.sin(f.heading); shared.uRoadAt.value.copy(this.you.root.position); shared.uRoadUp.value.set(f.bank * ch - sh * f.slope, 1, ch * f.slope + f.bank * sh).normalize(); }
    this.fx.update(sim, this.you, foe, this.chase.camera, dt, this.game.rate);
    this.world.frame(sim.leg, c.s, this.night.at, c.speed, this.chase.camera);
  }

  /** Whoever you'll meet next, dressed and waiting: fetched, built and sent to the graphics card in quiet moments, a step at a time. Made on the spot, the picture would stop for it. */
  private cast = new Map<string, Extra>();
  /** Wait for a rival's car to be fetched rather than send it in whatever there is. Not for test stages, which want somebody at once. */
  patient = true;
  /** One more step towards having someone ready. False if there's nothing to do just now. */
  private dress(id: string): boolean {
    let w = this.cast.get(id);
    if (!w) { const n: Extra = (w = { here: false, model: null, met: false }); this.cast.set(id, n); void fetchCar(rivalLook(id)).then(() => { n.here = true; }); return true; }
    if (!w.here || w.met) return false;
    if (!w.model) { w.model = grounded(makeCar(rivalLook(id)), true); this.painter.soon(w.model.root); if (w.model.art) w.model.art.slowly = this.patient; return true; }
    w.met = w.model.art?.sent !== false && this.painter.idle; return false;
  }
  /** One small thing for what comes later on the road. */
  private wings(): void {
    const sim = this.game.sim, L = sim.leg;
    for (const [id, w] of this.cast) if (id !== sim.expected && id !== sim.rival?.id && !L.next.some((n) => n.spec.rival === id)) { w.model?.dispose(); this.cast.delete(id); return; }
    for (let i = -1; i < L.next.length; i++) { const id = i < 0 ? sim.expected : L.next[i]!.spec.rival; if (id && id !== this.rivalId && this.dress(id)) return; }
    for (const n of L.next) if (sim.foresee(n)) return;
  }
  /** A rival's on the road. If its car isn't ready, it's far enough ahead to be nothing but lamps until it is. */
  private enter(id: string): void {
    if (this.patient && !this.cast.get(id)?.met) { this.dress(id); return; } const w = this.cast.get(id);
    if (this.rival) { this.scene.remove(this.rival.root); this.rival.dispose(); } this.rival = w?.model ?? grounded(makeCar(rivalLook(id)), true); if (this.rival.art) this.rival.art.slowly = false; this.cast.delete(id); this.rivalId = id; this.scene.add(this.rival.root);
  }
  private empty(): void { for (const w of this.cast.values()) w.model?.dispose(); this.cast.clear(); }

  size(w: number, h: number): void { this.aside = clamp((1 + Math.min(0.56 + 62 / w, 532 / w)) / 2 - 0.67, 0, 0.17); this.painter.resize(w, h); shared.uTall.value = h; this.chase.camera.aspect = w / h; }
  draw(): void { this.painter.render(this.scene, this.chase.camera); if (this.old.length) this.tow(); }
  /** A picture of your car as it is this moment, where it is: its dents, its paint and everything bolted to it. `w` by `h` CSS pixels. */
  shot(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas'), from = this.painter.renderer.domElement, cam = this.chase.camera, W = from.width, H = from.height, a = w / h, cw = Math.min(W, H * a), ch = cw / a, k = Math.min(1, (w * Math.min(3, devicePixelRatio || 1)) / cw);
    c.width = Math.round(cw * k); c.height = Math.round(ch * k); c.style.cssText = `width:${w}px;height:${h}px`; c.setAttribute('aria-hidden', 'true');
    const was = { p: cam.position.clone(), q: cam.quaternion.clone(), up: cam.up.clone(), fov: cam.fov, view: cam.view ? { ...cam.view } : null }, off = [this.traffic.root, this.fx.root, this.parcels.root, this.charms.root, this.rival?.root].filter((o) => o?.visible), you = this.you.root, side = this.game.sim.car.d > 0 ? -1 : 1; // from the middle of the road, where there's nothing in the way
    for (const o of off) o!.visible = false;
    you.updateMatrixWorld(true); cam.clearViewOffset(); cam.up.set(0, 1, 0).transformDirection(you.matrixWorld); cam.position.copy(you.localToWorld(new THREE.Vector3(side * 4.1, 1.35, -5.6))); cam.lookAt(you.localToWorld(new THREE.Vector3(0, this.you.tall * 0.38, -0.15)));
    cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad((18.5 * Math.max(1, this.you.tall / 1.42)) / Math.min(1, a / 2.4))) * 0.5 * (H / ch))); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const sim = this.game.sim, frame = (): void => { if (!this.parked) this.world.frame(sim.leg, sim.car.s, this.night.at, 0, cam); }; frame(); this.draw(); const x = c.getContext('2d')!; x.drawImage(from, (W - cw) / 2, (H - ch) / 2, cw, ch, 0, 0, c.width, c.height);
    // Under trees at three in the morning you'd open the lens: the darker it came out, the more of it is laid over itself.
    { const s = document.createElement('canvas'), y = s.getContext('2d')!; s.width = s.height = 8; y.drawImage(c, 0, 0, 8, 8); const d = y.getImageData(0, 0, 8, 8).data; let sum = 0; for (let i = 0; i < 256; i += 4) sum += d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11; const dark = Math.max(0, 1 - sum / 64 / 92); if (dark > 0.08) { x.globalCompositeOperation = 'screen'; x.globalAlpha = Math.min(1, dark * 1.5); x.drawImage(c, 0, 0); if (dark > 0.5) { x.globalAlpha = dark - 0.3; x.drawImage(c, 0, 0); } } }
    for (const o of off) o!.visible = true;
    cam.position.copy(was.p); cam.quaternion.copy(was.q); cam.up.copy(was.up); cam.fov = was.fov; if (was.view) cam.view = was.view; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); frame(); this.draw(); return c;
  }
  dispose(): void { this.gone = true; this.unpost(); this.amber?.geometry.dispose(); this.quad.dispose(); this.descend(); this.raze(); this.rest?.dispose(); this.shrine?.dispose(); this.next = null; this.paints.dispose(); this.world.dispose(); this.fx.dispose(); this.parcels.dispose(); this.charms.dispose(); this.traffic.dispose(); this.you.dispose(); this.tow(); this.rival?.dispose(); this.empty(); this.painter.dispose(); }
}

/** A rival who isn't on yet: whether its car's been fetched, the car, and whether the graphics card has all of it. */
interface Extra { here: boolean; model: CarModel | null; met: boolean }

/** Backed in and going nowhere. */
const STOOD: Pose = { x: 0, z: 0, heading: PARKED, v: 0, ax: 0, ay: 0, steer: 0 };
/** Where the camera starts as you come in, and ends as you go, from where the page has it: its place, then what it looks at. */
const IN_WIDE = [0.6, 0.3, 3.2, 0, -1, 0], IN_TALL = [0.4, 0.3, 0.6, 0, -0.8, 0], OUT_WIDE = [-0.4, 0.25, 1.4, 3, -0.9, 2], OUT_TALL = [-0.4, 0.3, 0.6, 3, -0.6, 2];

/** What the wet road's mirror can do without (layer 1 is drawn in the picture only): shadows, and on your car and a rival's the glass and wheels too. */
const grounded = <T extends { root: THREE.Object3D }>(m: T, whole = false): T => { m.root.traverse((o) => { if (o instanceof THREE.Mesh && (o.renderOrder === 1 || (whole && (o.renderOrder === 5 || o instanceof THREE.InstancedMesh)))) o.layers.set(1); }); return m; };

/** A rival's own car and colours. Ids nobody knows (test stages) are left to cars/. */
const rivalLook = (id: string): CarLook => { if (!RIVALS.some((r) => r.id === id)) return { id, crew: id }; return racesIn(rivalById(id)); };
