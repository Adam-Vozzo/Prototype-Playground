import type { Game } from '../game/types';
import { startCommissions } from './commissions';
import { chemistry } from './elements';
import { startFate } from '../fate';
import { shards } from './goods/shards';
import { fitNotions } from './notions';
import { startRest } from './rest';

/**
 * Everything that runs on rules: elements, notions, sleep, commissions, pickups.
 * Called once after the hero exists. Returns the per-step update.
 */
export function startSystems(game: Game): (dt: number) => void {
  const matter = chemistry(game),
    bits = shards(game),
    jobs = startCommissions(game),
    feet = startRest(game),
    fate = startFate(game);
  fitNotions(game);
  return (dt) => {
    matter.step(dt);
    bits.step(dt);
    jobs(dt);
    feet(dt);
    fate(dt);
  };
}
