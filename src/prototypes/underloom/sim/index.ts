import type { Game } from '../game/types';
import { startCommissions } from './commissions';
import { chemistry } from './elements';
import { startFood } from './food';
import { shards } from './goods/shards';
import { fitNotions } from './notions';
import { startRest } from './rest';

/**
 * Everything that runs on rules: elements, notions, food and sleep, commissions, pickups.
 * Called once after the hero exists. Returns the per-step update.
 */
export function startSystems(game: Game): (dt: number) => void {
  const matter = chemistry(game),
    bits = shards(game),
    food = startFood(game),
    jobs = startCommissions(game),
    feet = startRest(game);
  fitNotions(game);
  return (dt) => {
    matter.step(dt);
    bits.step(dt);
    food(dt);
    jobs(dt);
    feet(dt);
  };
}
