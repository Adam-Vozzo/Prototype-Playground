import * as THREE from 'three';
import { makeCar, makeTraffic, type CarLook, type CarModel } from './cars/cars';
import type { CarState } from './core/types';
import { ChaseCamera } from './fx/camera';
import { Fx } from './fx/fx';
import type { Game } from './game';
import { applyMood, shared } from './paint/materials';
import { moodAt } from './paint/mood';
import { Painter } from './paint/painter';
import { World } from './world/world';

/** Draws the game: owns the renderer and every visible thing. Reads the sim, never changes it. */
export class View {
  readonly scene = new THREE.Scene();
  readonly chase = new ChaseCamera();
  readonly painter: Painter;
  readonly world = new World();
  readonly fx = new Fx();
  you: CarModel; rival: CarModel | null = null;
  private rivalId = '';
  private traffic = makeTraffic();
  private p = [0, 0, 0];
  /** Tests can put the camera anywhere: called after the chase camera each frame. */
  override: ((c: THREE.PerspectiveCamera) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, private game: Game) {
    this.painter = new Painter(canvas);
    this.you = makeCar({ id: 'hachi' });
    this.scene.add(this.world.root, this.you.root, this.traffic.root, this.fx.root);
  }
  /** Swap the player's car. */
  drive(look: CarLook): void { this.scene.remove(this.you.root); this.you.dispose(); this.you = makeCar(look); this.scene.add(this.you.root); }
  /** The sim was replaced. */
  reset(): void { this.world.clear(); this.fx.clear(); }
  /** Build everything in sight at once (loading, or a test stage). */
  fill(): void { const s = this.game.sim; this.world.update(s.leg, s.car.s, s.previous, Infinity); }

  private stand(m: CarModel, c: CarState, dt: number): void {
    const f = c.leg.at(c.s); c.leg.place(c.s, c.d, 0, this.p); m.root.position.set(this.p[0]!, this.p[1]!, this.p[2]!);
    m.root.rotation.set(Math.atan(f.slope), -(f.heading + c.yaw), -f.bank, 'YXZ'); m.update(c, dt);
  }

  update(dt: number, lookBack: boolean): void {
    const sim = this.game.sim, c = sim.car;
    this.world.update(sim.leg, c.s, sim.previous);
    const spec = c.leg.spec, clock = spec.clock + (c.s / c.leg.length) * 48;
    applyMood(moodAt(clock, spec.place, spec.weather), spec.place);
    shared.uTime.value += dt; shared.uWet.value = spec.weather.wet; shared.uRain.value = spec.weather.rain;
    shared.uTunnel.value += ((c.leg.inTunnel(c.s + 8) ? 1 : 0) - shared.uTunnel.value) * Math.min(1, dt * 6);
    this.stand(this.you, c, dt);
    if (sim.rival && sim.rival.id !== this.rivalId) { if (this.rival) { this.scene.remove(this.rival.root); this.rival.dispose(); } this.rival = makeCar({ id: sim.rival.id, paint: [0.7, 0.1, 0.14], crew: sim.rival.id }); this.rivalId = sim.rival.id; this.scene.add(this.rival.root); }
    if (this.rival) { this.rival.root.visible = !!sim.rival; if (sim.rival) this.stand(this.rival, sim.rival, dt); }
    this.traffic.update(sim.traffic, dt);
    this.chase.events(sim.events); this.chase.update(sim, dt, lookBack);
    this.override?.(this.chase.camera);
    const f = c.leg.at(c.s), a = f.heading + c.yaw;
    shared.uBeamAt.value.set(this.you.root.position.x + Math.sin(a) * 2, this.you.root.position.y + 0.65, this.you.root.position.z - Math.cos(a) * 2);
    shared.uBeamDir.value.set(Math.sin(a), f.slope - 0.055, -Math.cos(a)).normalize(); shared.uBeam.value = c.flash > 0 ? 2.4 : 1;
    this.fx.update(sim, this.you, sim.rival ? this.rival : null, this.chase.camera, dt);
    this.world.frame(sim.leg, c.s);
  }
  size(w: number, h: number): void { this.painter.resize(w, h); this.chase.camera.aspect = w / h; }
  draw(): void { this.painter.render(this.scene, this.chase.camera); }
  dispose(): void { this.world.dispose(); this.fx.dispose(); this.traffic.dispose(); this.you.dispose(); this.rival?.dispose(); this.painter.dispose(); }
}
