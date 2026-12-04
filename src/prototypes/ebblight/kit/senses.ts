// STUB(foundation): replace this file
// Owner: creature kit (assignment 8). Sight, sound, pressure, awareness, ghosts.
// Signatures are ENGINE.md 2.2; the stub senses nothing. Node-safe.
import type { SimEnv, Who, WorldGrid } from '../contracts';

export function los(world: WorldGrid, ax: number, ay: number, bx: number, by: number, who: Who): boolean {
  void world; void ax; void ay; void bx; void by; void who;
  return true;
}

export function sight(env: SimEnv, i: number, j: number, d0: number, coneCos: number, axisX: number, axisY: number): number {
  void env; void i; void j; void d0; void coneCos; void axisX; void axisY;
  return 0;
}

export function hear(env: SimEnv, i: number, range: number, out: Float32Array): number {
  void env; void i; void range; void out;
  return 0;
}

export function pressure(env: SimEnv, i: number, radius: number): number {
  void env; void i; void radius;
  return -1;
}

export interface Ghosts { id: Int16Array; x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array; a: Float32Array; n: number }

export function aware(g: Ghosts, target: number, stimulus: number, leak: number, wx: number, wy: number): number {
  void g; void target; void stimulus; void leak; void wx; void wy;
  return 0;
}
