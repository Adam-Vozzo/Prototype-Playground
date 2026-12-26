/** The east side: the Warrens, Jaw Run, the Fringe, the Snips' Gallery. Each has a file of its own. */
import type { Shapes } from '../../types';
import { fringe } from './fringe';
import { gallery } from './gallery';
import { jawrun } from './larder';
import { warrens } from './quilt';

const shapes: Shapes = { warrens, fringe, jawrun, gallery };
export default shapes;
