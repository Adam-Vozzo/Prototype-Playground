import * as THREE from 'three';
import { makeCar, makeTraffic, type CarLook, type CarModel } from './cars/cars';
import { roadFrame } from './core/fractions';
import type { Leg } from './core/leg';
import type { CarState, PlaceId, TrafficCar } from './core/types';
import { weatherNow } from './core/weather';
import { ChaseCamera } from './fx/camera';
import { Fx } from './fx/fx';
import type { Game } from './game';
import { asleep, applyMood, shared } from './paint/materials';
import { Night } from './paint/mood';
import { Painter } from './paint/painter';
import { rivalById, RIVALS } from './run/rivals';
import { asLight } from './run/save';
import { makeParking, restPaints, type Parking } from './world/parking';
import { CharmsHung } from './world/charms';
import { Parcels } from './world/parcel';
import { World } from './world/world';

/** Draws the game: owns the renderer and every visible thing. Reads the sim, never changes it. */
export class View {
  readonly scene = new THREE.Scene();
  readonly chase = new ChaseCamera();
  readonly painter: Painter;
  readonly world = new World((g) => this.painter.send(g));
  readonly fx = new Fx(); readonly parcels = new Parcels(); readonly charms = new CharmsHung(); private there = (leg: Leg, s: number): boolean => this.world.there(leg, s);
  you: CarModel; rival: CarModel | null = null;
  private night = new Night();
  private heard = -1; private rivalId = ''; private mine = 'hachi';
  /** The cat from the last rest area is behind your back window. It gets down at the next one. */
  private rider = false;
  private traffic = grounded(makeTraffic()); private seen: TrafficCar[] = [];
  private p = [0, 0, 0]; private f = roadFrame();
  /** The rest area for this kind of road, made as you pull in. Shown instead of the road while `parked`. */
  private rest: Parking | null = null; private paints = restPaints(); private next: { key: string; steps: Generator<void, Parking> } | null = null; private parked = false; private parkTime = 0;
  /** Tests can put the camera anywhere: called after the chase camera each frame. */
  override: ((c: THREE.PerspectiveCamera) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, private game: Game) {
    this.painter = new Painter(canvas);
    this.you = grounded(makeCar({ id: 'hachi' }), true);
    this.scene.add(this.world.root, this.you.root, this.traffic.root, this.fx.root, this.parcels.root, this.charms.root, this.paints.sample);
  }
  /** Tests can put the cat in the back. */
  rides(on: boolean): void { this.rider = on; }
  get riding(): boolean { return this.rider; }
  /** Swap the player's car. */
  drive(look: CarLook): void { this.mine = look.id; this.scene.remove(this.you.root); this.you.dispose(); this.you = grounded(makeCar(look), true); this.scene.add(this.you.root); }
  /** The sim was replaced. */
  reset(): void { this.next = null; this.rider = false; this.night.snap(); this.world.clear(); this.fx.clear(); this.parcels.clear(); this.charms.clear(); }
  /** Build everything in sight at once (loading, or a test stage). */
  fill(): void { const s = this.game.sim; this.world.update(s.leg, s.car.s, s.previous, Infinity); }

  /** Meet everything once, before the night starts. Resolves when the shaders are made. */
  warm(): Promise<void> { this.traffic.stock(); return this.painter.warm(this.scene, this.chase.camera); }

  private stand(m: CarModel, c: CarState, dt: number): void {
    const f = c.leg.at(c.s, this.f); c.leg.place(c.s, c.d, 0, this.p); m.root.position.set(this.p[0]!, this.p[1]!, this.p[2]!);
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); // sideways on a hill, it's the doors that tilt
    m.root.rotation.set(Math.atan(f.slope * cy - f.bank * sy), -(f.heading + c.yaw), -(f.bank * cy + f.slope * sy), 'YXZ'); m.update(c, dt);
  }

  /** Pull into (or out of) the parking area. */
  park(on: boolean): void {
    if (on === this.parked) return;
    this.parked = on; this.parkTime = 0;
    // Between nights the car is at home in town; otherwise it's wherever the road has got to.
    const place = this.game.phase === 'garage' ? 'inner' : this.game.sim.leg.spec.place; if (on) this.ready(place, Infinity);
    if (this.rest) this.rest.root.visible = on;
    this.world.park(on); this.traffic.root.visible = this.fx.root.visible = this.parcels.root.visible = this.charms.root.visible = !on; if (on) shared.uBeacon.value.x = 0; if (this.rival) this.rival.root.visible = !on;
    if (on) this.rider = this.game.phase === 'parking'; // it was asleep on your bonnet. You could hardly leave it there
    if (!on) { shared.uLampOn.value = 1; this.you.root.rotation.set(0, 0, 0); this.chase.camera.clearViewOffset(); }
  }
  /** Builds the rest area you're coming to, `ms` at a time, so pulling in never waits for it. */
  private ready(place: PlaceId, ms: number): void {
    const key = `${place} ${this.mine}`; if (this.rest && `${this.rest.place} ${this.rest.beside}` === key) return;
    if (this.next?.key !== key) { this.next = { key, steps: makeParking(place, this.mine, this.paints) }; if (ms < Infinity) return; }
    const stop = performance.now() + ms;
    do { const r = this.next.steps.next(); if (!r.done) continue; if (this.rest) { this.scene.remove(this.rest.root); this.rest.dispose(); } this.rest = r.value; this.rest.root.visible = false; this.scene.add(this.rest.root); this.next = null; return; } while (performance.now() < stop);
  }
  private restArea(dt: number): void {
    const R = this.rest!, W = weatherNow(this.game.sim), spec = this.game.sim.leg.spec, c = this.game.sim.car, cam = this.chase.camera;
    applyMood(this.night.mood(this.game.clock, spec.place, W, dt), spec.place);
    shared.uTime.value += dt; shared.uWet.value = Math.max(0.5, W.wet); shared.uRain.value = 0; shared.uTunnel.value = 0; shared.uBeam.value = 0;
    this.you.root.position.copy(R.playerSpot.position); this.you.root.rotation.set(0, Math.PI - R.playerSpot.heading, 0, 'YXZ'); // backed in, as people do here, with the bonnet where you can see who's on it
    this.you.cat = this.game.phase === 'garage' ? null : 'bonnet';
    this.you.update({ ...c, s: R.playerSpot.s, d: R.playerSpot.d, speed: 0, vs: 0, vd: 0, steer: 0.3, throttle: 0, braking: false, boosting: false, slide: 0, ax: 0, ay: 0, rev: 0.12, heave: 0, scrape: 0, bite: 0, flash: 0 }, dt);
    const v = R.camera(this.parkTime += dt, cam.aspect); cam.position.copy(v.position); cam.up.set(0, 1, 0); cam.lookAt(v.look); cam.fov = v.fov;
    // On a phone the page covers the bottom: look at the same thing, higher up.
    if (cam.aspect < 0.8) cam.setViewOffset(1000 * cam.aspect, 1000, 0, 300, 1000 * cam.aspect, 1000); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    this.override?.(cam); R.update(dt);
  }

  update(dt: number, lookBack: boolean): void {
    if (this.parked) { this.restArea(dt); return; }
    // Between these two, everything that reads the sim sees this instant rather than its last step.
    const sim = this.game.sim; sim.show(); try { this.road(sim, dt, lookBack); } finally { sim.real(); }
  }
  private road(sim: Game['sim'], dt: number, lookBack: boolean): void {
    const c = sim.car;
    const idle = this.world.update(sim.leg, c.s, sim.previous), phase = this.game.phase;
    // Whenever the road ahead is finished, get on with wherever you'll stop next: the shop on this leg (well clear of the fork), or home.
    if (idle && (phase !== 'drive' || (this.game.run.shop && c.s > 100))) this.ready(phase === 'drive' ? sim.leg.spec.place : 'inner', 2);
    const spec = c.leg.spec, W = weatherNow(sim), clock = this.game.clock;
    shared.uAsleep.value = asleep(clock);
    shared.uWet.value = W.wet; shared.uRain.value = W.rain; applyMood(this.night.mood(clock, spec.place, W, dt), spec.place); // the fog reads the rain
    shared.uTime.value += dt;
    shared.uTunnel.value += ((c.leg.inTunnel(c.s + 8) ? 1 : 0) - shared.uTunnel.value) * Math.min(1, dt * 6);
    this.you.cat = this.rider ? 'shelf' : null; this.stand(this.you, c, dt);
    if (sim.rival && sim.rival.id !== this.rivalId) { if (this.rival) { this.scene.remove(this.rival.root); this.rival.dispose(); } this.rival = grounded(makeCar(rivalLook(sim.rival.id)), true); this.rivalId = sim.rival.id; this.scene.add(this.rival.root); }
    if (this.rival) { this.rival.root.visible = !!sim.rival; if (sim.rival) this.stand(this.rival, sim.rival, dt); }
    // Cars on a road that isn't drawn (the branch you didn't take, gone into the haze) would be driving through the air.
    this.seen.length = 0; for (const t of sim.traffic) if (t.leg === c.leg || this.world.there(t.leg, t.s)) this.seen.push(t);
    this.traffic.calm = this.fx.calm; this.traffic.update(this.seen, dt, this.you.root.position);
    if (sim.time !== this.heard) { this.heard = sim.time; for (const e of sim.events) if (e.t === 'knock') this.world.knock(e); } this.world.toss(dt * this.game.rate);
    this.charms.calm = this.fx.calm; this.charms.root.visible = phase === 'drive' || phase === 'reward'; this.charms.update(sim, this.you, this.there, dt * this.game.rate);
    this.parcels.calm = this.fx.calm; if (this.parcels.update(sim, this.you, this.there, dt * this.game.rate)) { this.you.thump?.(0.55); this.chase.land(); }
    this.chase.events(sim.events); this.chase.update(sim, dt, lookBack);
    this.override?.(this.chase.camera);
    const f = c.leg.at(c.s, this.f), a = f.heading + c.yaw;
    shared.uBeamAt.value.set(this.you.root.position.x + Math.sin(a) * 2, this.you.root.position.y + 0.65, this.you.root.position.z - Math.cos(a) * 2);
    shared.uBeamDir.value.set(Math.sin(a), f.slope - 0.055, -Math.cos(a)).normalize(); shared.uBeam.value = c.flash > 0 ? 2.4 : 1;
    shared.uRush.value = this.fx.calm ? Math.min(1.06, Math.max(0, (Math.abs(c.speed) - 6) / 16)) : Math.min(1, Math.max(0, (Math.abs(c.speed) - 16) / 28)); // how far passing light smears into one; with reduced motion sooner, and all of it
    shared.uBoost.value += ((c.boosting ? 1 : 0) - shared.uBoost.value) * Math.min(1, dt * (c.boosting ? 9 : 3));
    { const ch = Math.cos(f.heading), sh = Math.sin(f.heading); shared.uRoadAt.value.copy(this.you.root.position); shared.uRoadUp.value.set(f.bank * ch - sh * f.slope, 1, ch * f.slope + f.bank * sh).normalize(); }
    this.fx.update(sim, this.you, sim.rival ? this.rival : null, this.chase.camera, dt, this.game.rate);
    this.world.frame(sim.leg, c.s, this.night.at, c.speed, this.chase.camera);
  }
  size(w: number, h: number): void { this.painter.resize(w, h); shared.uTall.value = h; this.chase.camera.aspect = w / h; }
  draw(): void { this.painter.render(this.scene, this.chase.camera); }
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
  dispose(): void { this.rest?.dispose(); this.next = null; this.paints.dispose(); this.world.dispose(); this.fx.dispose(); this.parcels.dispose(); this.charms.dispose(); this.traffic.dispose(); this.you.dispose(); this.rival?.dispose(); this.painter.dispose(); }
}

/** What the wet road's mirror can do without (layer 1 is drawn in the picture only): shadows, and on your car and a rival's the glass and wheels too. */
const grounded = <T extends { root: THREE.Object3D }>(m: T, whole = false): T => { m.root.traverse((o) => { if (o instanceof THREE.Mesh && (o.renderOrder === 1 || (whole && (o.renderOrder === 5 || o instanceof THREE.InstancedMesh)))) o.layers.set(1); }); return m; };

/** A rival's own car and colours. Ids nobody knows (test stages) are left to cars/. */
const rivalLook = (id: string): CarLook => { if (!RIVALS.some((r) => r.id === id)) return { id, crew: id }; const r = rivalById(id); return { id: r.car, paint: asLight(r.paint), crew: r.crew, who: id }; };
