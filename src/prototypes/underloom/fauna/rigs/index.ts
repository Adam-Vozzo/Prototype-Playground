import type { RigMaker, Species } from '../../game/types';
import { beadle } from './beadle';
import { heddle } from './heddle';
import { nib } from './nib';
import { shuttlejaw } from './shuttlejaw';
import { snips } from './snips';

/** Every animal's body. A seed gives the same individual each time: its size, dye and torn ear. */
export const rigs: Record<Species, RigMaker> = {
  nib,
  shuttlejaw,
  snips,
  heddle,
  beadle,
};
