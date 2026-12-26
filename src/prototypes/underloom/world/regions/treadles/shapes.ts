/** Scenery of the Treadles, by room. Runs in the worker. Built in parts: bed.ts is what they all stand in, the others are its rooms. */
import type { Shapes } from '../../types';
import deep from './deep';
import pools from './pools';
import shore from './shore';
import street from './street';

const shapes: Shapes = { ...shore, ...deep, ...street, ...pools };
export default shapes;
