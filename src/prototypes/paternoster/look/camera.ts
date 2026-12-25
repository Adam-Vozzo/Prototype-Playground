/** A high three-quarter camera that looks ahead, leans toward fights, and takes kicks and shakes. */
import * as THREE from 'three';
import { ease } from '../core/math';
import type { Stage } from './stage';

export const CAM = { pitch: 0.92, dist: 21, ahead: 1.5, follow: 0.16 };

export class CamRig {
  /** What we're looking at, without shake. */
  readonly focus = new THREE.Vector3();
  /** Extra zoom: 1 normal, below 1 closer. */
  zoom = 1;
  zoomGoal = 1;
  /** Radians above the floor. Only the title leaves the usual angle. */
  pitch: number = CAM.pitch;
  pitchGoal: number = CAM.pitch;
  /** Pull toward a point (a boss, a fight), 0–1. */
  readonly lean = { x: 0, z: 0, k: 0 };
  /** False for reduced motion or the Screen shake setting. */
  shakeOn = true;
  private shake = 0;
  private kx = 0;
  private kz = 0;
  private t = 0;
  private ax = 0;
  private az = 0;

  constructor(private stage: Stage) {}

  /** power 0–1, (dx, dz) the way the blow went. The strongest wins, never the sum. */
  impact(power: number, dx = 0, dz = 0): void {
    this.shake = Math.max(this.shake, Math.min(1, power));
    if (Math.abs(power) > 0.05) {
      this.kx = dx * 0.4 * power;
      this.kz = dz * 0.4 * power;
    }
  }

  snap(x: number, y: number, z: number): void {
    this.focus.set(x, y, z);
    this.ax = this.az = 0;
  }

  update(dt: number, x: number, y: number, z: number, vx: number, vz: number): void {
    this.t += dt;
    this.ax = ease(this.ax, vx * 0.22, 0.5, dt);
    this.az = ease(this.az, vz * 0.22, 0.5, dt);
    const gx = x + this.ax + (this.lean.x - x) * this.lean.k;
    const gz = z + this.az - 0.6 + (this.lean.z - z) * this.lean.k;
    this.focus.x = ease(this.focus.x, gx, CAM.follow, dt);
    this.focus.z = ease(this.focus.z, gz, CAM.follow, dt);
    this.focus.y = ease(this.focus.y, y, 0.25, dt);
    this.zoom = ease(this.zoom, this.zoomGoal, 0.4, dt);
    this.pitch = ease(this.pitch, this.pitchGoal, 0.4, dt);
    this.shake = Math.max(0, this.shake - dt / 0.3);
    const settle = Math.exp(-dt / 0.06);
    this.kx *= settle;
    this.kz *= settle;
    this.apply(x, y, z);
  }

  private apply(hx: number, hy: number, hz: number): void {
    const cam = this.stage.camera;
    const on = this.shakeOn ? 1 : 0;
    const s = 0.22 * this.shake * this.shake * on;
    const ox = this.kx * on + s * Math.sin(this.t * 143);
    const oz = this.kz * on + s * Math.cos(this.t * 178);
    const d = CAM.dist * this.zoom;
    // on an upright phone the thumbs cover the bottom of the picture, so the Fitter stands a little higher in it
    const fx = this.focus.x + ox;
    const fz = this.focus.z + oz + (cam.aspect < 0.8 ? 1.3 : 0);
    cam.position.set(fx, this.focus.y + Math.sin(this.pitch) * d, fz + Math.cos(this.pitch) * d);
    cam.lookAt(fx, this.focus.y + 0.7, fz);
    cam.updateMatrixWorld();
    const w = this.stage.world;
    w.uFocus.value.set(hx, hy, hz);
    const v = new THREE.Vector3(hx, hy + 0.9, hz).project(cam);
    w.uHole.value.set((v.x * 0.5 + 0.5) * this.stage.width, (v.y * 0.5 + 0.5) * this.stage.height, Math.min(this.stage.width, this.stage.height) * 0.2, v.z * 0.5 + 0.5 - 0.0006);
  }

  /** Where a screen point (0–1, y down) meets the floor at height y. */
  ground(sx: number, sy: number, y: number): { x: number; z: number } {
    const cam = this.stage.camera;
    const v = new THREE.Vector3(sx * 2 - 1, 1 - sy * 2, 0.5).unproject(cam).sub(cam.position);
    const k = (y - cam.position.y) / v.y;
    return { x: cam.position.x + v.x * k, z: cam.position.z + v.z * k };
  }
}
