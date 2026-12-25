/** Scenery of the region, by room. Runs in the worker. See "How to build a room" in docs/underloom/engine.md. */
import type { Shapes } from '../../types';
import { berth } from './berth';
import { cellar } from './cellar';
import { mooring } from './mooring';
import { town } from './town';
import { undercroft } from './undercroft';

const shapes: Shapes = { town, undercroft, berth, mooring, cellar };
export default shapes;
