/** Round the great shaft: each room has a file of its own, and this is where they are looked up. */
import type { Shapes } from '../../types';
import { bellpull } from './jars';
import { garden } from './pot';
import { westfray } from './rags';
import { weights } from './stones';
import { ropewalk } from './walk';

const shapes: Shapes = { ropewalk, weights, garden, westfray, bellpull };
export default shapes;
