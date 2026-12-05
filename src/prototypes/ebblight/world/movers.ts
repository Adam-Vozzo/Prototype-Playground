// Movers: the machine parts that move with the Heart (crosshead, flap, clack, flywheel spokes).
// Owner: world data (assignment 2). Round 2 (ENGINE.md section 7); in round 1 the list is empty
// and every door changes collision through `WorldGrid.setDoor` alone. Node-safe.
import type { Mover, WorldDef } from '../contracts';

export function createMovers(def: WorldDef): Mover[] {
  void def;
  return [];
}
