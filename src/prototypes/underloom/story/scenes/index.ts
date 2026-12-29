/** Every scripted moment there is, by name. Loaded when the first room asks for one. */
import type { SceneBook } from '../scenes';
import { drifts } from './drifts';
import { ends } from './end';
import { flood } from './flood';
import { hands } from './hands';
import { moth } from './moth';
import { roll } from './roll';
import { snell } from './snell';

export { during } from './hands';
export const scenes: SceneBook = { ...moth, ...drifts, ...snell, ...hands, ...flood, ...roll, ...ends };
