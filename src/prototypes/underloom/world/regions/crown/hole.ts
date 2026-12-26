/** Scenery of the Crown in and round the hole in its roof: Gutter Run (spout.ts), the Lightning Walk (walk.ts), the King Post (post.ts), the Weathercock (cock.ts) and the Storm Cellar (cellar.ts). */
import type { Shapes } from '../../types';
import { cellar } from './cellar';
import { arch } from './post';
import { weathercock } from './cock';
import { gutters } from './spout';
import { walk } from './walk';

const shapes: Shapes = {
  gutters,

  walk,

  arch,

  weathercock,

  cellar,
};
export default shapes;
