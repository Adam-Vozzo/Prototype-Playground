// STUB(foundation): replace this file
// Owner: creature kit (assignment 8). Foot homes, the step rule, footing.
// Signatures are ENGINE.md 2.2; the stub plants every foot on its home. Node-safe.
import type { Who, WorldGrid } from '../contracts';

export interface Foot { x: number; y: number; homeX: number; homeY: number; fromX: number; fromY: number; toX: number; toY: number; t: number; planted: boolean }

export function stepFeet(feet: Foot[], groups: Uint8Array, reach: number, vx: number, vy: number, world: WorldGrid, who: Who, stepTicks: number): number {
  void groups; void reach; void vx; void vy; void world; void who; void stepTicks;
  for (const f of feet) { f.x = f.homeX; f.y = f.homeY; f.planted = true; }
  return 1;
}
