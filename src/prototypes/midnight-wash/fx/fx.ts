import * as THREE from 'three';
import type { CarModel } from '../cars/cars';
import type { Sim } from '../sim/sim';

/** Tyre smoke, spray, sparks, light trails, speed strokes, skid marks, rain. Reads sim.events and state; never changes them. */
export class Fx {
  readonly root = new THREE.Group();
  calm = false; // reduced motion
  update(_sim: Sim, _you: CarModel, _rival: CarModel | null, _camera: THREE.PerspectiveCamera, _dt: number): void {}
  clear(): void {}
  dispose(): void {}
}
