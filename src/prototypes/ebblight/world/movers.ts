// Movers: the machine parts that move with the Heart (crosshead, flap, clack, flywheel spokes) and
// the doors the sim steps (contracts `Movers`; RULINGS R13; WORLD.md 2.3).
// Owner: world data (assignment 2); round 2: the movers builder (WD4). Node-safe.
//
// Round 1 and the architect's pass of round 2: the list is empty and `step` only runs every
// Mover.update(clock), so every door still changes through `WorldGrid.setDoor` alone (debug).
// The movers builder fills in the rules of rounds/round-2-interfaces.md section 7: a door prop
// with `timed=clack` (r22's `clack22`) is open while `clock.tide.knocked` is false and shut for the
// rest of the cycle; a door prop with `opens-from=<side>` (r22's `flap22`) opens for good on a
// 'push' event from that side. `WorldGrid.doors` lists every door id.
import type { Mover, Movers, SimEnv, WorldGrid } from '../contracts';

export function createMovers(world: WorldGrid): Movers {
  const list: Mover[] = world.movers;
  return {
    list,
    step(env: SimEnv): void {
      for (let i = 0; i < list.length; i++) list[i].update(env.clock);
    },
  };
}
