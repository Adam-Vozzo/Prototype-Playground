// STUB(foundation): replace this file
// Owner: creature kit (assignment 8). Chunks, bonds, tile and mover collision, buoyancy.
// Signatures are ENGINE.md 2.2. The stub moves chunks by plain verlet and does nothing else.
// Node-safe.
import type { Water, Who, WorldGrid } from '../contracts';

export interface Chunk { x: number; y: number; px: number; py: number; r: number; m: number }

export function stepChunk(c: Chunk, ax: number, ay: number, drag: number): void {
  const vx = (c.x - c.px) * (1 - drag), vy = (c.y - c.py) * (1 - drag);
  c.px = c.x; c.py = c.y;
  c.x += vx + ax / 3600; c.y += vy + ay / 3600;
}

export function bond(a: Chunk, b: Chunk, rest: number, stiff: number, mode: 0 | 1 | 2 = 0): void {
  void a; void b; void rest; void stiff; void mode;
}

export function collide(c: Chunk, world: WorldGrid, who: Who, friction: number): boolean {
  void c; void world; void who; void friction;
  return false;
}

export function buoy(c: Chunk, water: Water, buoyancy: number, drag: number): number {
  void c; void water; void buoyancy; void drag;
  return 0;
}
