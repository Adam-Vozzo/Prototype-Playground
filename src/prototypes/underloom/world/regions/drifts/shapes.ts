/** Scenery of the Drifts, by room. Runs in the worker. Built in parts: mill.ts is what they all stand in, the others are its rooms. */
import type { Shapes } from '../../types';
import arrival from './arrival';
import back from './back';
import east from './east';
import west from './west';
import works from './works';

const shapes: Shapes = { ...arrival, ...west, ...east, ...works, ...back };
export default shapes;
