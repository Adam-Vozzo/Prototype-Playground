/** Scenery of the Cards, by room. Runs in the worker. hall.ts is the building they all stand in; what machines go by is in pattern.ts. */
import type { Shapes } from '../../types';
import way from './way';

const shapes: Shapes = { ...way };
export default shapes;
