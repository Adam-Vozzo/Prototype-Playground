/** Every scripted moment there is, by name. Loaded when the first room asks for one. */
import type { SceneBook } from '../scenes';
import { ends } from './end';
import { hands } from './hands';
import { moth } from './moth';
import { roll } from './roll';
import { snell } from './snell';

export { during } from './hands';
export const scenes: SceneBook = { ...moth, ...snell, ...hands, ...roll, ...ends };
