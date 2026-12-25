/** Scenery of the Crown, by room. Runs in the worker. roof.ts is what they all stand in; hole.ts and high.ts are the rooms. */
import type { Shapes } from '../../types';
import high from './high';
import hole from './hole';

const shapes: Shapes = { ...high, ...hole };
export default shapes;
