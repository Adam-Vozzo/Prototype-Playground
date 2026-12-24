import type { Game } from '../game/types';

/**
 * Everything that runs on rules: elements, notions, food and sleep, commissions, pickups.
 * Called once after the hero exists. Returns the per-step update. The systems agent owns sim/.
 */
export function startSystems(_game: Game): (dt: number) => void {
  return () => {};
}
