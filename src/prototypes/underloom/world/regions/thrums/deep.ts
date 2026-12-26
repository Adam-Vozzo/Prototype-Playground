/** What is under it all: the Long Drop, the Drowned Landing, the Pipe. */
import type { Shapes } from '../../types';
import { longdrop } from './drop';
import { landing } from './landing';
import { runoff } from './runoff';

const shapes: Shapes = {
  /* 36 x 88 x 36. Straight down: see drop.ts. */
  longdrop,

  /* 40 x 32 x 32. What the Ropewalk looks down into: see landing.ts. */
  landing,

  /* 48 x 12 x 16. A culvert, stained red over blue over yellow: see runoff.ts. */
  pipe: runoff,
};
export default shapes;
