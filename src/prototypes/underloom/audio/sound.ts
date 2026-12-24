import type { Game, Sound } from '../game/types';

/** STAND-IN: silence. The audio agent owns audio/. */
export function makeSound(_game: Game): Sound {
  return { play() {}, layer() {}, tension() {}, area() {}, update() {}, muted: false, dispose() {} };
}
