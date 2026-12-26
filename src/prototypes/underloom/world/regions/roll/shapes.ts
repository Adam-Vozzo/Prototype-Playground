/** Scenery of the region, by room. Runs in the worker. What every room is part of is in wound.ts. */
import type { Shapes } from '../../types';
import { heart } from './heart';
import { town } from './town';
import { west } from './west';

const shapes: Shapes = { ...west, ...town, ...heart };
export default shapes;
