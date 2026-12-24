import type { Game } from '../game/types';
import type { Loom } from '../game/game';

/** Lint in or out of the hero's pocket. Returns false, and takes nothing, when there isn't enough. */
export function payLint(game: Game, n: number): boolean {
  const p = game.player;
  if (p.lint + n < 0) return false;
  p.lint += n;
  game.save.lint = p.lint;
  (game as Loom).persist();
  return true;
}
