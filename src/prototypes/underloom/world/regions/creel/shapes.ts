/** Scenery of the Creel, by room. Runs in the worker. See "How to build a room" in docs/underloom/engine.md. */
import type { Shapes } from '../../types';
import high from './high';
import low from './low';
import west from './west';

const shapes: Shapes = { ...low, ...high, ...west };
export default shapes;
