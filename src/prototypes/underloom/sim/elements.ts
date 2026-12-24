import type { Element, Entity, Game, V3 } from '../game/types';

/** STAND-IN. The one way anything gets wet, hot, charged or snared. The systems agent owns sim/. */
export function applyElement(target: Entity, element: Element, amount: number, _game: Game, _from: Entity | null = null) {
  if (target.matter) target.matter[element] = Math.min(1, target.matter[element] + amount);
}
/** The same to everything in reach of a point, falling off with distance. */
export function splash(game: Game, at: V3, radius: number, element: Element, amount: number, from: Entity | null = null) {
  for (const e of game.things.near(at, radius)) applyElement(e, element, amount, game, from);
}
