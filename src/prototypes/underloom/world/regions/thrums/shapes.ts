/** Scenery of the Thrums: pure shapes, made in a worker. See docs/underloom/engine.md. Each file has a corner of the region. */
import type { Shapes } from '../../types';
import deep from './deep';
import east from './east';
import hub from './hub';
import opening from './opening';
import road from './road';

const shapes: Shapes = { ...opening, ...road, ...hub, ...east, ...deep };
export default shapes;
