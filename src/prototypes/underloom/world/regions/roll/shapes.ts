/** Scenery of the region, by room. Runs in the worker. What every room is part of is in wound.ts. */
import type { Shapes } from '../../types';
import { core } from './core';
import { rubbings } from './dance';
import { galleries } from './galleries';
import { heart } from './heart';
import { names } from './names';
import { office } from './office';
import { presser } from './presser';
import { town } from './town';
import { west } from './west';

const shapes: Shapes = { ...west, ...town, ...heart, galleries, rubbings, presser, names, office, core };
export default shapes;
