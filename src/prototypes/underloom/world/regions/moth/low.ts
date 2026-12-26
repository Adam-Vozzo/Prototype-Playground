/** The east side of the wood, where one comes in: the hem, the First Fold, the mushroom beds, the market, the gully, the cup and the hole. */
import type { Shape } from '../../types';
import { garden } from './beds';
import { firstfold } from './fold';
import { hole } from './flannel';
import { farthing } from './hankie';
import { coats } from './hem';
import { gully } from './scarf';
import { market } from './skirt';

export const low: Record<string, Shape> = {
  hem: coats,

  firstfold,

  garden,

  market,

  gully,

  farthing,

  hole,
};
