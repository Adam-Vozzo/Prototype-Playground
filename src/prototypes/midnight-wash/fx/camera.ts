import * as THREE from 'three';
import { clamp, damp } from '../core/rng';
import type { RoadFrame, SimEvent } from '../core/types';
import type { Sim } from '../sim/sim';

/** The chase camera: low, close behind, leaning into where the road goes. */
export class ChaseCamera {
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.2, 4000);
  private lag = 0; private fov = 58; private yaw = 0; private shake = 0; private t = 0;
  private f = {} as RoadFrame; private p = [0, 0, 0]; private look = [0, 0, 0];
  /** Reduced motion or the setting turns this off. */
  shakeOn = true;
  events(list: SimEvent[]): void { for (const e of list) if (e.t === 'wall' || e.t === 'bump') this.shake = Math.max(this.shake, e.power); }
  update(sim: Sim, dt: number, back: boolean): void {
    const c = sim.car; this.t += dt; c.leg.at(c.s, this.f);
    const v = c.speed / 70, portrait = this.camera.aspect < 0.8;
    this.lag = damp(this.lag, clamp(c.ax * 0.05, -0.5, 0.9), 0.25, dt); this.yaw = damp(this.yaw, c.yaw * 0.45, 0.16, dt);
    this.fov = damp(this.fov, (portrait ? 72 : 55) + v * 14 + (c.boosting ? 7 : 0), 0.25, dt); this.shake = Math.max(0, this.shake - dt / 0.3);
    const dir = back ? -1 : 1, dist = (portrait ? 6.6 : 5.6) + this.lag;
    const k = this.shakeOn ? this.shake * this.shake * 0.12 : 0;
    c.leg.place(c.s - dist * dir, c.d * 0.985 - Math.sin(this.yaw) * dist * 0.8 * dir + Math.sin(this.t * 143) * k, 1.75 + Math.cos(this.t * 178) * k, this.p);
    c.leg.place(c.s + 14 * dir, c.d * 0.8 + Math.sin(this.yaw) * 10 * dir + this.f.curv * 120, 1.0, this.look);
    this.camera.position.set(this.p[0]!, this.p[1]!, this.p[2]!); this.camera.up.set(0, 1, 0); this.camera.lookAt(this.look[0]!, this.look[1]!, this.look[2]!);
    this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld(true);
  }
}
