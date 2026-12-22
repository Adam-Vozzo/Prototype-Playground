/** Every place in the world. Order does not matter. */
import type { PlaceSpec } from '../types';
import { dial } from './dial';
import { midnight } from './midnight';
import { well } from './well';

export const PLACES: PlaceSpec[] = [dial, ...midnight, well];
