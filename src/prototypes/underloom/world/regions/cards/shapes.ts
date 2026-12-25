/** Scenery of the Cards, by room. Runs in the worker. hall.ts is the building they all stand in; what machines go by is in pattern.ts. */
import type { Shapes } from '../../types';
import end from './end';
import round from './drum';
import way from './way';
import works from './works';

const shapes: Shapes = { ...way, ...round, ...works, ...end };
export default shapes;
