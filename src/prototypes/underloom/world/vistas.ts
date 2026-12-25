/** The outside of the whole world, at its true place. Built between frames once the first room stands. */
import { Group } from 'three';
import type { Game } from '../game/types';
import type { Atlas } from './atlas';
import type { Outside } from './types';

export function* makeOutside(_game: Game, _atlas: Atlas): Generator<void, Outside> {
  return { group: new Group(), real() {}, dispose() {} };
}
