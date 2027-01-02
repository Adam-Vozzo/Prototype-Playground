import * as THREE from 'three';
import type { CarModel } from '../cars/cars';

/** Your car where a page wants it: how far across and down the glass its middle is, and how much of the width it fills, all 0–1. */
export interface HeroSpot { x: number; y: number; size: number }

/** In the garage the camera can come over to your car. It starts from wherever the rest area would have it, and goes back there. */
export class Hero {
  want: HeroSpot | null = null;
  /** Something's closed in front of the picture: nobody needs it painted. */
  covered = false;
  /** More than 0 while its headlamps flash hello. */
  wink = 0;
  private at: HeroSpot = { x: 0.5, y: 0.5, size: 0.6 }; private k = 0; private age = 9; private t = 0;
  private p = new THREE.Vector3(); private look = new THREE.Vector3();
  /** Shown for the first time: low and close, then back to where you can see all of it. Without `move`, straight there. */
  reveal(move: boolean): void { this.age = move ? 0 : 9; this.k = 1; this.t = 0; if (this.want) this.at = { ...this.want }; }

  /** After the camera has been put where the rest area wants it. */
  frame(cam: THREE.PerspectiveCamera, looking: THREE.Vector3, car: CarModel, dt: number): void {
    const w = this.want; this.t += dt; this.age += dt; this.wink = (this.age > 0.62 && this.age < 0.74) || (this.age > 0.9 && this.age < 1.3) ? 1 : 0;
    this.k += ((w ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 7)); if (this.k < 0.002) { this.k = 0; return; }
    const A = this.at; if (w) { const e = this.k < 0.05 ? 1 : 1 - Math.exp(-dt * 5); A.x += (w.x - A.x) * e; A.y += (w.y - A.y) * e; A.size += (w.size - A.size) * e; }
    const tall = cam.aspect < 0.8, was = tall ? 0.3 : 0, k = this.k, u = Math.min(1, this.age / 2.2), in_ = (1 - u) ** 4, lens = tall ? 46 : 36;
    // Four and a bit metres of car, seen three quarters on, filling `size` of the glass.
    const far = (4 / (A.size * 2 * Math.tan(THREE.MathUtils.degToRad(lens / 2)) * cam.aspect)) * (1 - 0.46 * in_), turn = 0.72 + Math.sin(this.t * 0.11) * 0.045 + 0.62 * in_, up = Math.max(0.45, 1.5 + Math.sin(this.t * 0.083) * 0.06 - 1.1 * in_);
    car.root.localToWorld(this.p.set(Math.sin(turn) * far, up, -Math.cos(turn) * far)); car.root.localToWorld(this.look.set(0, car.tall * 0.42, 0));
    cam.position.lerp(this.p, k); this.look.lerp(looking, 1 - k); cam.lookAt(this.look); cam.fov += (lens - cam.fov) * k;
    cam.setViewOffset(1000 * cam.aspect, 1000, (0.5 - A.x) * 1000 * cam.aspect * k, (was * (1 - k) + (0.5 - A.y) * k) * 1000, 1000 * cam.aspect, 1000); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
}
